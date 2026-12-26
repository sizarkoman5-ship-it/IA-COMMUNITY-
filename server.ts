import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

const MODEL_TEXT = 'gemini-helium';

function handleAiError(res: express.Response, err: unknown, fallbackLabel: string) {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`[AI Error] ${fallbackLabel}:`, message);

  if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED') || !process.env.GEMINI_API_KEY) {
    return res.status(400).json({
      error: 'يرجى التحقق من مفتاح API في لوحة الإعدادات (Settings > Secrets).',
      detail: message,
    });
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    return res.status(429).json({
      error: 'تم تجاوز حد الاستخدام الحالي مؤقتاً، يرجى المحاولة بعد قليل.',
      detail: message,
    });
  }
  return res.status(500).json({
    error: `تعذر تنفيذ طلب الذكاء الاصطناعي (${fallbackLabel}). يرجى المحاولة مرة أخرى.`,
    detail: message,
  });
}

function safeParseJson<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(trimmed.slice(start, end + 1)) as T;
      } catch {
        return fallback;
      }
    }
    return fallback;
  }
}

function stripCodeFence(text: string): string {
  const trimmed = text.trim();
  const fenceMatch = trimmed.match(/^```[a-zA-Z]*\n([\s\S]*?)```$/);
  return fenceMatch ? fenceMatch[1].trim() : trimmed;
}

const MODULE_LABELS: Record<string, string> = {
  dashboard: 'لوحة التحكم الرئيسية',
  news: 'واجهة الأخبار الحصرية والشاملة',
  travel: 'واجهة الرحلات والمناسبات العالمية',
  docs: 'وحدة إنشاء وتحرير الملفات',
  image: 'وحدة توليد وتعديل الصور',
  video: 'وحدة المونتاج وصناعة الفيديو',
  app: 'وحدة تطوير التطبيقات',
  music: 'وحدة صناعة وتأليف الأغاني',
  web: 'وحدة بناء المواقع',
  game: 'وحدة تطوير الألعاب',
};

function extractGroundedSources(interaction: { steps?: Array<{ type?: string; content?: Array<{ type?: string; annotations?: Array<{ type?: string; url?: string; title?: string }> }> }> }): Array<{ url: string; title?: string }> {
  const map = new Map<string, { url: string; title?: string }>();
  for (const step of interaction.steps ?? []) {
    if (step.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block.type === 'text') {
          for (const ann of block.annotations ?? []) {
            if (ann.type === 'url_citation' && ann.url && !map.has(ann.url)) {
              map.set(ann.url, { url: ann.url, title: ann.title });
            }
          }
        }
      }
    }
  }
  return Array.from(map.values()).slice(0, 10);
}

const app = express();
app.use(express.json({ limit: '4mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, hasKey: Boolean(process.env.GEMINI_API_KEY) });
});

// 1. Central AI Copilot (context-aware across all 7 modules + dashboard)
app.post('/api/ai/copilot', async (req, res) => {
  try {
    const { module = 'dashboard', message = '', contextSummary = '', history = [] } = req.body ?? {};
    const cleanMessage = String(message).trim();
    if (!cleanMessage) {
      return res.status(400).json({ error: 'يرجى كتابة سؤالك أو طلبك أولاً.' });
    }

    const moduleLabel = MODULE_LABELS[String(module)] ?? MODULE_LABELS.dashboard;
    const recentHistory = Array.isArray(history)
      ? history
          .slice(-6)
          .map((h: { role?: string; content?: string }) =>
            `${h.role === 'user' ? 'المستخدم' : 'المساعد'}: ${String(h.content ?? '').slice(0, 600)}`
          )
          .join('\n')
      : '';

    const systemInstruction = `أنت "مساعد مدار"، مساعد ذكي مركزي مدمج داخل محطة عمل إبداعية عربية متكاملة تضم 7 وحدات: المستندات، الصور، المونتاج، التطبيقات، الموسيقى، المواقع، والألعاب.
الوحدة النشطة حالياً: ${moduleLabel} (${module}).
أجب دائماً باللغة العربية الواضحة والمختصرة والعملية (إلا إذا طلب المستخدم لغة أخرى أو كان هناك كود برمجي).
عندما يطلب المستخدم إنشاء أو تعديل محتوى يمكن تطبيقه مباشرة في الوحدة النشطة، ضع النتيجة الجاهزة داخل كائن "suggestedAction" حتى يضغط المستخدم زراً واحداً لتطبيقها فوراً!
أنواع suggestedAction المسموحة فقط:
- "replace_doc" (لوحدة docs: استبدال نص المستند)
- "append_doc" (لوحدة docs: إضافة فقرة أو تلخيص للمستند)
- "set_image_prompt" (لوحدة image: تحديث وصف الصورة المقترح)
- "set_video_plan" (لوحدة video: إضافة نص تعليق أو خطة مونتاج)
- "set_app_code" (لوحدة app: كود HTML كامل ومتكامل قابل للتشغيل)
- "set_song_lyrics" (لوحدة music: كلمات أغنية منسقة)
- "set_web_copy" (لوحدة web: تحديث عنوان ووصف القسم الرئيسي للموقع بصيغة "العنوان|||الوصف")
- "set_game_code" (لوحدة game: كود HTML كامل للعبة 2D Canvas قابلة للعب)
- "none" (إذا كان الرد نصيحة أو إجابة عامة فقط بدون تعديل مباشر)
اجعل quickFollowups مصفوفة من 2 إلى 3 اقتراحات قصيرة ومفيدة للمتابعة.`;

    const interaction = await ai.interactions.create({
      model: MODEL_TEXT,
      system_instruction: systemInstruction,
      input: `${contextSummary ? `سياق المشروع الحالي:\n${String(contextSummary).slice(0, 1800)}\n\n` : ''}${recentHistory ? `المحادثة السابقة:\n${recentHistory}\n\n` : ''}طلب المستخدم الآن: ${cleanMessage}`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reply: { type: 'string', description: 'الرد المباشر والمفيد للمستخدم باللغة العربية.' },
            actionType: {
              type: 'string',
              enum: [
                'none',
                'replace_doc',
                'append_doc',
                'set_image_prompt',
                'set_video_plan',
                'set_app_code',
                'set_song_lyrics',
                'set_web_copy',
                'set_game_code',
              ],
            },
            actionLabel: { type: 'string', description: 'نص الزر المختصر بالعربية مثل: تطبيق في المستند' },
            actionPayload: { type: 'string', description: 'المحتوى الجاهز للتطبيق المباشر في الوحدة النشطة، أو نص فارغ إذا كان actionType هو none' },
            quickFollowups: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: ['reply', 'actionType', 'actionLabel', 'actionPayload', 'quickFollowups'],
        },
      },
    });

    const parsed = safeParseJson<{
      reply: string;
      actionType: string;
      actionLabel: string;
      actionPayload: string;
      quickFollowups: string[];
    }>(interaction.output_text, {
      reply: interaction.output_text || 'إليك اقتراحي بناءً على سياق مشروعك الحالي.',
      actionType: 'none',
      actionLabel: '',
      actionPayload: '',
      quickFollowups: ['اقترح تحسيناً إضافياً', 'قدّم نسخة مختصرة'],
    });

    res.json({
      reply: parsed.reply,
      suggestedAction:
        parsed.actionType && parsed.actionType !== 'none' && parsed.actionPayload?.trim()
          ? {
              type: parsed.actionType,
              label: parsed.actionLabel || 'تطبيق في الاستوديو',
              payload: parsed.actionPayload,
            }
          : null,
      quickFollowups: Array.isArray(parsed.quickFollowups) ? parsed.quickFollowups.slice(0, 3) : [],
    });
  } catch (err) {
    handleAiError(res, err, 'copilot');
  }
});

// 2. Docs Studio AI
app.post('/api/ai/docs', async (req, res) => {
  try {
    const { action = 'summarize', text = '', customInstruction = '' } = req.body ?? {};
    const cleanText = String(text).trim();
    if (!cleanText) {
      return res.status(400).json({ error: 'يرجى كتابة أو لصق النص أولاً.' });
    }

    const prompts: Record<string, string> = {
      summarize: 'لخّص النص التالي بدقة في فقرة موجزة ثم نقاط رئيسية واضحة باللغة العربية.',
      rewrite_pro: 'أعد صياغة النص التالي بأسلوب عربي احترافي رصين ومناسب للتقارير والأعمال مع الحفاظ على المعنى.',
      rewrite_simple: 'أعد صياغة النص التالي بأسلوب بسيط وواضح وسلس يناسب جميع القراء.',
      expand: 'طوّر النص التالي ووسّع أفكاره بتفاصيل عملية وأمثلة منظمة مع عناوين فرعية.',
      bullet_points: 'حوّل النص التالي إلى قائمة نقطية منظمة ومرتبة حسب الأولوية بصيغة Markdown.',
      translate_en: 'Translate the following text accurately and naturally into professional English.',
      translate_ar: 'ترجم النص التالي ترجمة عربية احترافية دقيقة وسلسة.',
      convert_markdown: 'حوّل النص التالي إلى مستند Markdown منسق باحترافية (عناوين، قوائم، إبراز النقاط المهمة).',
      convert_html: 'حوّل النص التالي إلى كود HTML دلالي ونظيف ومنسق RTL (بدون وسوم html/head، فقط قسم content منسق).',
      convert_json: 'استخرج هيكل النص التالي وحوّله إلى كائن JSON منظم وواضح بمفاتيح مفهومة.',
      custom: String(customInstruction || 'حسّن النص التالي.').trim(),
    };

    const taskPrompt = prompts[String(action)] || prompts.custom;

    const interaction = await ai.interactions.create({
      model: MODEL_TEXT,
      system_instruction: 'أنت محرر نصوص وخبير صياغة وترجمة وتحويل مستندات. أعد النتيجة النهائية مباشرة بدون مقدمات أو تعليقات جانبية.',
      input: `${taskPrompt}\n\nالنص:\n${cleanText.slice(0, 12000)}`,
      store: false,
    });

    const result = stripCodeFence(interaction.output_text || '');
    res.json({ result });
  } catch (err) {
    handleAiError(res, err, 'docs');
  }
});

// 3. Image Studio AI (Generates high-craft editable SVG vector artwork + palette + refined prompt)
app.post('/api/ai/image-svg', async (req, res) => {
  try {
    const { prompt = '', style = 'minimal_editorial', aspect = '4:3' } = req.body ?? {};
    const cleanPrompt = String(prompt).trim();
    if (!cleanPrompt) {
      return res.status(400).json({ error: 'يرجى وصف الصورة أو المشهد الذي تريد تصميمه.' });
    }

    const [w, h] = aspect === '16:9' ? [1280, 720] : aspect === '1:1' ? [900, 900] : [1000, 750];

    const interaction = await ai.interactions.create({
      model: MODEL_TEXT,
      system_instruction: `You are a master vector illustrator and graphic designer. Generate a crisp, refined, gallery-quality SVG artwork matching the user's Arabic or English prompt.
Rules:
- Use exact viewBox="0 0 ${w} ${h}" and xmlns="http://www.w3.org/2000/svg".
- Use sophisticated gradients (<defs><linearGradient>/<radialGradient>), clean layered geometric shapes, organic Bezier paths, atmospheric depth, soft shadows, and harmonious colors.
- Do NOT embed external images, scripts, or foreignObject tags.
- Style preset: ${String(style)}.
Return JSON with:
- "svg": complete valid <svg ...>...</svg> markup
- "refinedPrompt": enhanced Arabic art direction description
- "palette": array of 5 hex color codes used in the artwork.`,
      input: `Create an artistic SVG composition for: "${cleanPrompt}"`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            svg: { type: 'string' },
            refinedPrompt: { type: 'string' },
            palette: { type: 'array', items: { type: 'string' } },
          },
          required: ['svg', 'refinedPrompt', 'palette'],
        },
      },
    });

    const parsed = safeParseJson<{ svg: string; refinedPrompt: string; palette: string[] }>(
      interaction.output_text,
      { svg: '', refinedPrompt: cleanPrompt, palette: ['#0F172A', '#2563EB', '#64748B', '#CBD5E1', '#F8FAFC'] }
    );

    if (!parsed.svg || !parsed.svg.includes('<svg')) {
      return res.status(500).json({ error: 'تعذر توليد التكوين البصري، يرجى تعديل الوصف والمحاولة مجدداً.' });
    }

    // Sanitize: strip any script or event handlers just in case
    const safeSvg = parsed.svg
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/\son[a-z]+\s*=\s*"[^"]*"/gi, '')
      .replace(/\son[a-z]+\s*=\s*'[^']*'/gi, '');

    res.json({
      svg: safeSvg,
      refinedPrompt: parsed.refinedPrompt,
      palette: Array.isArray(parsed.palette) ? parsed.palette.slice(0, 6) : [],
    });
  } catch (err) {
    handleAiError(res, err, 'image-svg');
  }
});

// 4. Video Studio AI (Storyboard, transitions, voiceover script, pacing)
app.post('/api/ai/video-plan', async (req, res) => {
  try {
    const { topic = '', durationSec = 15, mood = 'سينمائي هادئ' } = req.body ?? {};
    const cleanTopic = String(topic).trim();
    if (!cleanTopic) {
      return res.status(400).json({ error: 'يرجى وصف فكرة الفيديو أولاً.' });
    }

    const interaction = await ai.interactions.create({
      model: MODEL_TEXT,
      system_instruction: 'أنت مخرج ومونتير فيديو محترف. أنشئ خطة مونتاج عربية منظمة وقابلة للتطبيق فوراً مع نص تعليق صوتي وعناوين مشاهد وتوصيات ألوان وانتقالات.',
      input: `فكرة الفيديو: ${cleanTopic}\nالمدة المستهدفة: ${Number(durationSec) || 15} ثانية\nالطابع البصري: ${String(mood)}`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            voiceover: { type: 'string' },
            suggestedFilter: { type: 'string', enum: ['none', 'cinematic', 'warm', 'cool', 'mono', 'vivid'] },
            scenes: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  overlayText: { type: 'string' },
                  durationSec: { type: 'number' },
                  transition: { type: 'string' },
                  directionNote: { type: 'string' },
                },
                required: ['title', 'overlayText', 'durationSec', 'transition', 'directionNote'],
              },
            },
          },
          required: ['title', 'voiceover', 'suggestedFilter', 'scenes'],
        },
      },
    });

    const plan = safeParseJson(interaction.output_text, {
      title: cleanTopic,
      voiceover: '',
      suggestedFilter: 'cinematic',
      scenes: [],
    });

    res.json(plan);
  } catch (err) {
    handleAiError(res, err, 'video-plan');
  }
});

// 5. App Builder Studio AI
app.post('/api/ai/app-code', async (req, res) => {
  try {
    const { prompt = '', currentCode = '' } = req.body ?? {};
    const cleanPrompt = String(prompt).trim();
    if (!cleanPrompt) {
      return res.status(400).json({ error: 'يرجى وصف التطبيق أو التعديل المطلوب.' });
    }

    const interaction = await ai.interactions.create({
      model: MODEL_TEXT,
      system_instruction: `You are a senior frontend engineer. Return ONLY a complete, self-contained, single-file HTML5 document (with <!DOCTYPE html>, <html lang="ar" dir="rtl">, inline <style>, and inline <script>) implementing the requested Arabic interactive web app.
Design guidelines: clean modern studio UI, crisp typography (system-ui, sans-serif), responsive layout, real working JavaScript state & interactivity, zero external CDN dependencies required. Do NOT wrap output in markdown fences or explanation.`,
      input: currentCode
        ? `Update/enhance this existing HTML app according to the request.\nRequest: ${cleanPrompt}\n\nCurrent Code:\n${String(currentCode).slice(0, 12000)}`
        : `Build a complete interactive Arabic web app for: ${cleanPrompt}`,
      store: false,
    });

    const code = stripCodeFence(interaction.output_text || '');
    res.json({ code });
  } catch (err) {
    handleAiError(res, err, 'app-code');
  }
});

// 6. Music Studio AI (Lyrics + Chord progression + BPM + 16-step sequencer pattern)
app.post('/api/ai/music-compose', async (req, res) => {
  try {
    const { prompt = '', genre = 'بופ إلكتروني عربي', bpm = 105 } = req.body ?? {};
    const cleanPrompt = String(prompt).trim();
    if (!cleanPrompt) {
      return res.status(400).json({ error: 'يرجى وصف موضوع الأغنية أو المزاج الموسيقي.' });
    }

    const interaction = await ai.interactions.create({
      model: MODEL_TEXT,
      system_instruction: `أنت ملحن وكاتب أغاني محترف. أنشئ أغنية متكاملة تشمل عنواناً، كلمات عربية متوازنة (مقطع + لازمة + كوبليه)، سرعة إيقاع BPM مقترحة، تسلسل تآلفات موسيقية (4 chords مثل Am - F - C - G)، ونمط إيقاعي ولحني من 16 خطوة (0 أو 1 للطبول، ورقم نغمة من 0 إلى 7 للحن حيث -1 يعني سكتة).`,
      input: `فكرة الأغنية: ${cleanPrompt}\nالأسلوب الموسيقي: ${String(genre)}\nالسرعة المقترحة: ${Number(bpm) || 105} BPM`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            bpm: { type: 'number' },
            scale: { type: 'string', enum: ['minor', 'major', 'hijaz', 'pentatonic'] },
            chords: { type: 'array', items: { type: 'string' } },
            lyrics: { type: 'string' },
            kick: { type: 'array', items: { type: 'number' } },
            snare: { type: 'array', items: { type: 'number' } },
            hat: { type: 'array', items: { type: 'number' } },
            melody: { type: 'array', items: { type: 'number' } },
            bass: { type: 'array', items: { type: 'number' } },
          },
          required: ['title', 'bpm', 'scale', 'chords', 'lyrics', 'kick', 'snare', 'hat', 'melody', 'bass'],
        },
      },
    });

    const song = safeParseJson(interaction.output_text, {
      title: cleanPrompt,
      bpm: Number(bpm) || 105,
      scale: 'minor',
      chords: ['Am', 'F', 'C', 'G'],
      lyrics: '',
      kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      hat: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1],
      melody: [0, -1, 2, 4, -1, 3, 2, 0, 4, -1, 5, 4, 2, -1, 1, 0],
      bass: [0, -1, -1, 0, 3, -1, -1, 3, 2, -1, -1, 2, 4, -1, 4, -1],
    });

    res.json(song);
  } catch (err) {
    handleAiError(res, err, 'music-compose');
  }
});

// 7. Website Builder AI
app.post('/api/ai/website', async (req, res) => {
  try {
    const { prompt = '', brandName = 'مشروعي' } = req.body ?? {};
    const cleanPrompt = String(prompt).trim();
    if (!cleanPrompt) {
      return res.status(400).json({ error: 'يرجى وصف الموقع الإلكتروني المطلوب.' });
    }

    const interaction = await ai.interactions.create({
      model: MODEL_TEXT,
      system_instruction: 'أنت مصمم مواقع وكاتب محتوى تسويقي عربي محترف. أنشئ محتوى متكامل لصفحة هبوط احترافية باللغة العربية: اسم العلامة، العنوان الرئيسي، الوصف، زر الدعوة للإجراء، 3 ميزات رئيسية، باقتي أسعار، وتوصية عميل واقعية.',
      input: `اسم العلامة: ${String(brandName)}\nوصف الموقع: ${cleanPrompt}`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            brandName: { type: 'string' },
            heroTitle: { type: 'string' },
            heroSubtitle: { type: 'string' },
            ctaText: { type: 'string' },
            featuresTitle: { type: 'string' },
            features: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  desc: { type: 'string' },
                },
                required: ['title', 'desc'],
              },
            },
            quoteText: { type: 'string' },
            quoteAuthor: { type: 'string' },
            ctaBannerTitle: { type: 'string' },
            accentColor: { type: 'string' },
          },
          required: ['brandName', 'heroTitle', 'heroSubtitle', 'ctaText', 'featuresTitle', 'features', 'quoteText', 'quoteAuthor', 'ctaBannerTitle', 'accentColor'],
        },
      },
    });

    const data = safeParseJson(interaction.output_text, null);
    res.json(data);
  } catch (err) {
    handleAiError(res, err, 'website');
  }
});

// 8. Game Dev Studio AI
app.post('/api/ai/game-code', async (req, res) => {
  try {
    const { prompt = '', currentCode = '' } = req.body ?? {};
    const cleanPrompt = String(prompt).trim();
    if (!cleanPrompt) {
      return res.status(400).json({ error: 'يرجى وصف اللعبة أو التعديل المطلوب.' });
    }

    const interaction = await ai.interactions.create({
      model: MODEL_TEXT,
      system_instruction: `You are an expert 2D HTML5 Canvas game developer. Return ONLY a complete, self-contained single-file HTML5 document (<!DOCTYPE html>, <html lang="ar" dir="rtl">) with a smooth, responsive, immediately playable 2D Canvas game.
Requirements:
- Arabic UI labels (النقاط, المستوى, إعادة اللعب, ابدأ).
- Works with BOTH keyboard arrows/WASD AND mouse/touch drag/click controls.
- Crisp modern colors, smooth 60fps requestAnimationFrame loop, collision detection, score tracking, game over screen with restart button.
- Canvas fits cleanly inside the viewport (no scrollbars).
- Do NOT wrap output in markdown fences or explanation.`,
      input: currentCode
        ? `Modify/improve this HTML5 Canvas game according to: ${cleanPrompt}\n\nExisting Code:\n${String(currentCode).slice(0, 12000)}`
        : `Create a fun, polished playable 2D HTML5 Canvas game for: ${cleanPrompt}`,
      store: false,
    });

    const code = stripCodeFence(interaction.output_text || '');
    res.json({ code });
  } catch (err) {
    handleAiError(res, err, 'game-code');
  }
});

// 9. Exclusive Multi-Domain News (Google Search Grounded)
const NEWS_CATEGORY_LABELS: Record<string, string> = {
  all: 'جميع الميادين (سياسة، كرة قدم ورياضة، عالم، اقتصاد، ثقافة، شؤون دينية، تقنية، علوم وصحة)',
  politics: 'الأخبار السياسية والدبلوماسية والعلاقات الدولية',
  sports: 'أخبار كرة القدم والبطولات العالمية والعربية والرياضة',
  world: 'الأخبار العالمية والأحداث الدولية العاجلة',
  culture: 'الثقافة والفنون والآداب والمهرجانات والسينما',
  religion: 'الشؤون الدينية والإسلامية والمناسبات الدينية حول العالم',
  economy: 'الاقتصاد والأسواق العالمية والأعمال والطاقة',
  tech: 'التقنية والذكاء الاصطناعي والابتكار الرقمي',
  health: 'الصحة والطب والاكتشافات الطبية',
  science: 'العلوم والفضاء والبيئة والمناخ',
};

app.post('/api/ai/news', async (req, res) => {
  try {
    const { category = 'all', query = '' } = req.body ?? {};
    const categoryLabel = NEWS_CATEGORY_LABELS[String(category)] || NEWS_CATEGORY_LABELS.all;
    const cleanQuery = String(query || '').trim();
    const todayStr = new Date().toISOString().slice(0, 10);

    const prompt = cleanQuery
      ? `ابحث عبر Google Search عن أحدث الأخبار الحصرية والموثوقة بتاريخ قريب من ${todayStr} حول الموضوع التالي: "${cleanQuery}" (ضمن تصنيف: ${categoryLabel}). قدّم 6 أخبار حقيقية متنوعة بالعربية مع ملخص واضح ونقطة جوهرية لكل خبر.`
      : `ابحث عبر Google Search عن أحدث الأخبار الحصرية والعاجلة بتاريخ قريب من ${todayStr} في مجال: ${categoryLabel}. قدّم 6 إلى 8 أخبار حقيقية وموثوقة باللغة العربية تغطي أبرز التطورات الجارية الآن.`;

    const interaction = await ai.interactions.create({
      model: MODEL_TEXT,
      system_instruction: `أنت رئيس تحرير غرفة أخبار عربية دولية شاملة. استخدم أداة البحث (Google Search) للتحقق من أحدث الأخبار الفعلية فقط، ولا تختلق أبداً أي خبر أو تاريخ.
أعد النتيجة بصيغة JSON فقط بهذا الهيكل:
{
  "briefing": "ملخص تحريري قصير لأبرز اتجاهات الأخبار الآن (جملتان)",
  "articles": [
    {
      "title": "عنوان الخبر الدقيق",
      "summary": "ملخص وافٍ من 2 إلى 3 جمل واضحة",
      "category": "السياسة أو كرة القدم أو العالم أو الثقافة أو الشؤون الدينية أو الاقتصاد أو التقنية أو العلوم أو الصحة",
      "region": "المنطقة أو الدولة",
      "publishedHint": "تاريخ أو توقيت الخبر التقريبي",
      "sourceName": "اسم المصدر الإعلامي",
      "keyPoint": "خلاصة أو دلالة الخبر في سطر واحد"
    }
  ]
}`,
      input: prompt,
      tools: [{ type: 'google_search' }],
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            briefing: { type: 'string' },
            articles: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  summary: { type: 'string' },
                  category: { type: 'string' },
                  region: { type: 'string' },
                  publishedHint: { type: 'string' },
                  sourceName: { type: 'string' },
                  keyPoint: { type: 'string' },
                },
                required: ['title', 'summary', 'category', 'region', 'publishedHint', 'sourceName', 'keyPoint'],
              },
            },
          },
          required: ['briefing', 'articles'],
        },
      },
    });

    const parsed = safeParseJson<{ briefing: string; articles: unknown[] }>(
      interaction.output_text,
      { briefing: '', articles: [] }
    );
    const sources = extractGroundedSources(interaction as unknown as { steps?: Array<{ type?: string; content?: Array<{ type?: string; annotations?: Array<{ type?: string; url?: string; title?: string }> }> }> });

    res.json({
      briefing: parsed.briefing || '',
      articles: Array.isArray(parsed.articles) ? parsed.articles : [],
      sources,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleAiError(res, err, 'news');
  }
});

// 10. Global Travel Guides & Worldwide City Events (Google Search Grounded)
app.post('/api/ai/travel-events', async (req, res) => {
  try {
    const {
      mode = 'trip',
      destination = 'اليابان - طوكيو',
      eventCategory = 'all',
      durationDays = 5,
      budget = 'متوسط',
    } = req.body ?? {};
    const cleanDest = String(destination || 'مدن العالم').trim();
    const todayStr = new Date().toISOString().slice(0, 10);

    if (mode === 'events') {
      const catMap: Record<string, string> = {
        all: 'جميع المناسبات (مهرجانات ثقافية، بطولات رياضية، معارض فنية وتقنية، حفلات، ومناسبات دينية)',
        cultural: 'المهرجانات الثقافية والفنية والسينمائية',
        sports: 'البطولات والمباريات الرياضية العالمية',
        religious: 'المناسبات الدينية والاحتفالات التراثية',
        business: 'المؤتمرات والمعارض الدولية',
        music: 'الحفلات والمهرجانات الموسيقية',
      };
      const catLabel = catMap[String(eventCategory)] || catMap.all;

      const interaction = await ai.interactions.create({
        model: MODEL_TEXT,
        system_instruction: `أنت مرشد فعاليات ومناسبات عالمية محترف. استخدم Google Search لإيجاد أهم المناسبات والفعاليات الحقيقية القادمة أو الجارية حول تاريخ ${todayStr} في الوجهة المطلوبة أو أشهر مدن العالم.
أعد JSON بهذا الهيكل الدقيق:
{
  "headline": "وصف قصير لقائمة المناسبات",
  "events": [
    {
      "title": "اسم المناسبة أو المهرجان",
      "city": "المدينة",
      "country": "الدولة",
      "dateRange": "التاريخ أو الشهر المتوقع",
      "category": "ثقافية أو رياضية أو دينية أو معارض أو موسيقية",
      "venue": "المكان أو الساحة الشهيرة",
      "description": "وصف مختصر ومشوق في جملتين"
    }
  ]
}`,
        input: `ابحث عن أبرز المناسبات والفعاليات في: "${cleanDest}" ضمن التصنيف: ${catLabel}. قدّم 6 مناسبات حقيقية متنوعة مع تفاصيل التواريخ والأماكن.`,
        tools: [{ type: 'google_search' }],
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              headline: { type: 'string' },
              events: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    city: { type: 'string' },
                    country: { type: 'string' },
                    dateRange: { type: 'string' },
                    category: { type: 'string' },
                    venue: { type: 'string' },
                    description: { type: 'string' },
                  },
                  required: ['title', 'city', 'country', 'dateRange', 'category', 'venue', 'description'],
                },
              },
            },
            required: ['headline', 'events'],
          },
        },
      });

      const parsed = safeParseJson<{ headline: string; events: unknown[] }>(
        interaction.output_text,
        { headline: '', events: [] }
      );
      const sources = extractGroundedSources(interaction as unknown as { steps?: Array<{ type?: string; content?: Array<{ type?: string; annotations?: Array<{ type?: string; url?: string; title?: string }> }> }> });

      return res.json({
        mode: 'events',
        headline: parsed.headline || '',
        events: Array.isArray(parsed.events) ? parsed.events : [],
        sources,
        updatedAt: new Date().toISOString(),
      });
    }

    // mode === 'trip'
    const days = Math.min(10, Math.max(2, Number(durationDays) || 5));
    const interaction = await ai.interactions.create({
      model: MODEL_TEXT,
      system_instruction: `أنت خبير تخطيط رحلات سياحية دولية محترف. استخدم Google Search لتقديم دليل سفر دقيق ومحدّث لـ "${cleanDest}" مع برنامج رحلة من ${days} أيام بميزانية "${String(budget)}".
أعد JSON بهذا الهيكل الدقيق:
{
  "destination": "اسم الدولة / المدينة",
  "overview": "نبذة شيقة ودقيقة عن الوجهة في جملتين أو ثلاث",
  "bestSeason": "أفضل وقت للزيارة والطقس المتوقع",
  "estimatedBudget": "تقدير الميزانية اليومية أو الإجمالية",
  "visaAndTips": "نصائح التأشيرة والتنقل والعملة والسلامة",
  "highlights": ["أهم معلم 1", "أهم معلم 2", "أهم معلم 3", "أهم معلم 4"],
  "localFood": ["طبق مشهور 1", "طبق مشهور 2", "طبق مشهور 3"],
  "itinerary": [
    {
      "day": 1,
      "title": "عنوان اليوم",
      "activities": ["نشاط صباحي", "نشاط ظهري", "نشاط مسائي"]
    }
  ]
}`,
      input: `خطط رحلة متكاملة إلى: "${cleanDest}" لمدة ${days} أيام بميزانية: ${String(budget)}.`,
      tools: [{ type: 'google_search' }],
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            destination: { type: 'string' },
            overview: { type: 'string' },
            bestSeason: { type: 'string' },
            estimatedBudget: { type: 'string' },
            visaAndTips: { type: 'string' },
            highlights: { type: 'array', items: { type: 'string' } },
            localFood: { type: 'array', items: { type: 'string' } },
            itinerary: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  day: { type: 'number' },
                  title: { type: 'string' },
                  activities: { type: 'array', items: { type: 'string' } },
                },
                required: ['day', 'title', 'activities'],
              },
            },
          },
          required: ['destination', 'overview', 'bestSeason', 'estimatedBudget', 'visaAndTips', 'highlights', 'localFood', 'itinerary'],
        },
      },
    });

    const guide = safeParseJson(interaction.output_text, null);
    const sources = extractGroundedSources(interaction as unknown as { steps?: Array<{ type?: string; content?: Array<{ type?: string; annotations?: Array<{ type?: string; url?: string; title?: string }> }> }> });

    res.json({
      mode: 'trip',
      guide,
      sources,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleAiError(res, err, 'travel-events');
  }
});

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Madar workspace server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
