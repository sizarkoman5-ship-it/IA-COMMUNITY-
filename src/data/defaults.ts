import { ModuleMeta, ProjectModuleId, WorkspaceProject } from '../types/workspace';
import { STUDIO_ASSETS } from './assets';

export const MODULES: ModuleMeta[] = [
  {
    id: 'dashboard',
    label: 'لوحة التحكم',
    shortLabel: 'الرئيسية',
    description: 'نظرة شاملة على مشاريعك ووصول سريع إلى جميع الأدوات.',
  },
  {
    id: 'news',
    label: 'الأخبار الحصرية',
    shortLabel: 'الأخبار',
    description: 'تغطية مباشرة في السياسة، كرة القدم، العالم، الثقافة، الشؤون الدينية وكافة الميادين.',
  },
  {
    id: 'travel',
    label: 'الرحلات والمناسبات',
    shortLabel: 'الرحلات والمناسبات',
    description: 'أدلة سفر وبرامج رحلات لمختلف الدول وأبرز المناسبات في مدن العالم.',
  },
  {
    id: 'docs',
    label: 'المستندات والنصوص',
    shortLabel: 'المستندات',
    description: 'محرر نصوص ذكي للتلخيص، إعادة الصياغة، وتحويل الصيغ.',
  },
  {
    id: 'image',
    label: 'استوديو الصور',
    shortLabel: 'الصور',
    description: 'توليد تكوينات بصرية بالذكاء الاصطناعي مع رسم وتعديل مباشر.',
  },
  {
    id: 'video',
    label: 'المونتاج والفيديو',
    shortLabel: 'المونتاج',
    description: 'قص، دمج، إضافة مؤثرات ونصوص، وتصدير مقاطع الفيديو.',
  },
  {
    id: 'app',
    label: 'تطوير التطبيقات',
    shortLabel: 'التطبيقات',
    description: 'كتابة الأكواد وبناء الواجهات مع معاينة تفاعلية حية.',
  },
  {
    id: 'music',
    label: 'تأليف الأغاني',
    shortLabel: 'الموسيقى',
    description: 'إنشاء الكلمات والألحان وتسلسل الإيقاع وتصدير الصوت.',
  },
  {
    id: 'web',
    label: 'بناء المواقع',
    shortLabel: 'المواقع',
    description: 'تصميم وإدارة مواقع تفاعلية باستخدام القوالب المرنة.',
  },
  {
    id: 'game',
    label: 'تطوير الألعاب',
    shortLabel: 'الألعاب',
    description: 'محرك مبسط لتصميم وبرمجة وتحريك الألعاب ثنائية الأبعاد.',
  },
];

export const DEFAULT_APP_CODE = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>مخطط المهام اليومي</title>
  <style>
    * { box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif; }
    body { margin: 0; padding: 24px; background: #f8fafc; color: #0f172a; }
    .container { max-width: 560px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 24px; }
    h1 { font-size: 20px; margin: 0 0 6px; }
    p.sub { color: #64748b; font-size: 13px; margin: 0 0 18px; }
    .row { display: flex; gap: 8px; margin-bottom: 18px; }
    input { flex: 1; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 14px; }
    button { padding: 10px 16px; border: none; border-radius: 8px; background: #2563eb; color: #fff; font-weight: 600; cursor: pointer; }
    button:hover { background: #1d4ed8; }
    ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 8px; }
    li { display: flex; align-items: center; justify-content: space-between; padding: 10px 12px; border: 1px solid #e2e8f0; border-radius: 8px; font-size: 14px; }
    li.done span { text-decoration: line-through; color: #94a3b8; }
    .actions { display: flex; gap: 6px; }
    .ghost { background: #f1f5f9; color: #334155; padding: 6px 10px; font-size: 12px; }
    .danger { background: #fee2e2; color: #b91c1c; padding: 6px 10px; font-size: 12px; }
    .stats { margin-top: 16px; font-size: 12px; color: #64748b; display: flex; justify-content: space-between; }
  </style>
</head>
<body>
  <div class="container">
    <h1>مخطط المهام اليومي</h1>
    <p class="sub">نظم أولوياتك وتابع إنجازك بسهولة.</p>
    <div class="row">
      <input id="taskInput" type="text" placeholder="أضف مهمة جديدة..." />
      <button onclick="addTask()">إضافة</button>
    </div>
    <ul id="list"></ul>
    <div class="stats">
      <span id="countText">0 مهام</span>
      <span id="doneText">0 مكتملة</span>
    </div>
  </div>
  <script>
    let tasks = [
      { id: 1, title: 'مراجعة مسودة العرض التقديمي', done: true },
      { id: 2, title: 'تجهيز أصول التصميم النهائية', done: false }
    ];
    function render() {
      const list = document.getElementById('list');
      list.innerHTML = tasks.map(t => \`
        <li class="\${t.done ? 'done' : ''}">
          <span>\${t.title}</span>
          <div class="actions">
            <button class="ghost" onclick="toggle(\${t.id})">\${t.done ? 'تراجع' : 'إنجاز'}</button>
            <button class="danger" onclick="removeTask(\${t.id})">حذف</button>
          </div>
        </li>
      \`).join('');
      document.getElementById('countText').textContent = tasks.length + ' مهام';
      document.getElementById('doneText').textContent = tasks.filter(t => t.done).length + ' مكتملة';
    }
    function addTask() {
      const input = document.getElementById('taskInput');
      const v = input.value.trim();
      if (!v) return;
      tasks.unshift({ id: Date.now(), title: v, done: false });
      input.value = '';
      render();
    }
    function toggle(id) { tasks = tasks.map(t => t.id === id ? { ...t, done: !t.done } : t); render(); }
    function removeTask(id) { tasks = tasks.filter(t => t.id !== id); render(); }
    document.getElementById('taskInput').addEventListener('keydown', e => { if (e.key === 'Enter') addTask(); });
    render();
  </script>
</body>
</html>`;

export const DEFAULT_GAME_CODE = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>حارس المدار</title>
  <style>
    * { box-sizing: border-box; font-family: system-ui, sans-serif; user-select: none; }
    body { margin: 0; overflow: hidden; background: #0b1220; color: #f8fafc; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; }
    .hud { position: fixed; top: 14px; inset-inline: 18px; display: flex; justify-content: space-between; align-items: center; font-size: 14px; z-index: 10; pointer-events: none; }
    .hud strong { font-variant-numeric: tabular-nums; color: #60a5fa; }
    canvas { display: block; border-radius: 12px; border: 1px solid #1e293b; background: #0f172a; touch-action: none; max-width: 96vw; max-height: 82vh; }
    .overlay { position: fixed; inset: 0; background: rgba(11, 18, 32, 0.78); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; z-index: 20; text-align: center; padding: 20px; }
    .overlay h2 { margin: 0; font-size: 26px; }
    .overlay p { margin: 0; color: #cbd5e1; font-size: 14px; max-width: 320px; line-height: 1.6; }
    button { pointer-events: auto; background: #2563eb; color: #fff; border: none; border-radius: 8px; padding: 10px 24px; font-size: 15px; font-weight: 600; cursor: pointer; }
    button:hover { background: #1d4ed8; }
  </style>
</head>
<body>
  <div class="hud">
    <div>النقاط: <strong id="score">0</strong></div>
    <div>الأرواح: <strong id="lives">3</strong></div>
    <div>المستوى: <strong id="level">1</strong></div>
  </div>
  <canvas id="game" width="760" height="480"></canvas>
  <div class="overlay" id="overlay">
    <h2>حارس المدار</h2>
    <p>التقط الشهب الزرقاء المضيئة وتجنب الكتل الحمراء باستخدام الأسهم أو الفأرة / اللمس.</p>
    <button id="startBtn">ابدأ اللعب</button>
  </div>
  <script>
    const canvas = document.getElementById('game');
    const ctx = canvas.getContext('2d');
    const overlay = document.getElementById('overlay');
    const scoreEl = document.getElementById('score');
    const livesEl = document.getElementById('lives');
    const levelEl = document.getElementById('level');
    let running = false, score = 0, lives = 3, level = 1;
    let player = { x: canvas.width / 2 - 42, y: canvas.height - 34, w: 84, h: 14, speed: 7 };
    let items = [], keys = {}, spawnTimer = 0, animId = null;

    function resetGame() {
      score = 0; lives = 3; level = 1; items = []; spawnTimer = 0;
      player.x = canvas.width / 2 - player.w / 2;
      updateHud();
    }
    function updateHud() {
      scoreEl.textContent = score;
      livesEl.textContent = lives;
      levelEl.textContent = level;
    }
    function start() {
      resetGame();
      running = true;
      overlay.style.display = 'none';
      if (animId) cancelAnimationFrame(animId);
      loop();
    }
    function gameOver() {
      running = false;
      overlay.innerHTML = '<h2>انتهت الجولة</h2><p>حققت ' + score + ' نقطة في المستوى ' + level + '.</p><button id="retryBtn">إعادة اللعب</button>';
      overlay.style.display = 'flex';
      document.getElementById('retryBtn').onclick = start;
    }
    function loop() {
      if (!running) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Subtle starfield grid
      ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
      for (let i = 0; i < 24; i++) {
        ctx.fillRect((i * 97 + score * 2) % canvas.width, (i * 53) % canvas.height, 2, 2);
      }

      if (keys['ArrowLeft'] || keys['a']) player.x -= player.speed;
      if (keys['ArrowRight'] || keys['d']) player.x += player.speed;
      player.x = Math.max(8, Math.min(canvas.width - player.w - 8, player.x));

      spawnTimer++;
      const spawnRate = Math.max(18, 42 - level * 3);
      if (spawnTimer >= spawnRate) {
        spawnTimer = 0;
        const isDanger = Math.random() < Math.min(0.45, 0.24 + level * 0.03);
        items.push({
          x: 24 + Math.random() * (canvas.width - 48),
          y: -16,
          r: isDanger ? 11 : 9,
          vy: 2.6 + level * 0.45 + Math.random() * 1.4,
          danger: isDanger
        });
      }

      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.y += it.vy;

        ctx.beginPath();
        ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2);
        ctx.fillStyle = it.danger ? '#ef4444' : '#3b82f6';
        ctx.fill();
        ctx.closePath();

        // Collision with player paddle
        if (
          it.y + it.r >= player.y &&
          it.y - it.r <= player.y + player.h &&
          it.x >= player.x - 4 &&
          it.x <= player.x + player.w + 4
        ) {
          if (it.danger) {
            lives--;
          } else {
            score += 10;
            level = 1 + Math.floor(score / 80);
          }
          items.splice(i, 1);
          updateHud();
          if (lives <= 0) return gameOver();
          continue;
        }
        if (it.y > canvas.height + 24) items.splice(i, 1);
      }

      // Draw player shield
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.roundRect(player.x, player.y, player.w, player.h, 7);
      ctx.fill();
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(player.x + 14, player.y + 4, player.w - 28, 3);

      animId = requestAnimationFrame(loop);
    }

    document.getElementById('startBtn').onclick = start;
    window.addEventListener('keydown', e => { keys[e.key] = true; });
    window.addEventListener('keyup', e => { keys[e.key] = false; });
    function movePointer(clientX) {
      const rect = canvas.getBoundingClientRect();
      const scale = canvas.width / rect.width;
      const x = (clientX - rect.left) * scale;
      player.x = Math.max(8, Math.min(canvas.width - player.w - 8, x - player.w / 2));
    }
    canvas.addEventListener('mousemove', e => { if (running) movePointer(e.clientX); });
    canvas.addEventListener('touchmove', e => { if (running && e.touches[0]) { e.preventDefault(); movePointer(e.touches[0].clientX); } }, { passive: false });
  </script>
</body>
</html>`;

export function createInitialProjects(): WorkspaceProject[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'proj-doc-1',
      title: 'خطة إطلاق المنتج الإبداعي',
      module: 'docs',
      updatedAt: now,
      docData: {
        format: 'markdown',
        outputPreview: '',
        content: `# خطة إطلاق منصة مدار

## الرؤية العامة
تهدف منصة **مدار** إلى جمع أدوات الكتابة والتصميم والمونتاج والبرمجة والموسيقى والمواقع والألعاب ضمن محطة عمل موحدة تدعم الإبداع اليومي بسرعة وبساطة.

## المحاور الأساسية للمرحلة الأولى
1. توحيد تجربة التنقل بين جميع الاستوديوهات بدون تشتيت.
2. دمج مساعد ذكي مركزي يفهم سياق المشروع المفتوح ويقترح تعديلات فورية.
3. تفعيل الحفظ التلقائي المستمر والنسخ الاحتياطي السريع للمشاريع.

## الخطوات التالية
- مراجعة مسودة الهوية البصرية واعتماد نماذج القوالب.
- اختبار تصدير الملفات بصيغ متعددة (Markdown، HTML، PNG، WebM، WAV).
- إطلاق النسخة التجريبية لفرق التصميم وصنّاع المحتوى.`,
      },
    },
    {
      id: 'proj-image-1',
      title: 'جناح الصحراء المعماري',
      module: 'image',
      updatedAt: now,
      imageData: {
        prompt: 'جناح معماري بسيط من الحجر الجيري وسط الصحراء عند الغروب مع بركة انعكاس وسماء زرقاء صافية',
        style: 'minimal_editorial',
        aspect: '4:3',
        palette: ['#0F172A', '#2563EB', '#D6C7AE', '#64748B', '#F8FAFC'],
        brightness: 100,
        contrast: 105,
        saturation: 100,
        grayscale: 0,
        sepia: 0,
        backgroundUrl: STUDIO_ASSETS.imageSample,
        lastSvg: '',
      },
    },
    {
      id: 'proj-video-1',
      title: 'مقدمة فيلم الطريق الساحلي',
      module: 'video',
      updatedAt: now,
      videoData: {
        topic: 'مقطع تعريفي سينمائي عن رحلة مسائية عبر الطريق الساحلي',
        voiceover: 'عندما يهدأ النهار، تبدأ الحكايات الحقيقية على امتداد الساحل الأزرق. كل منعطف يفتح مشهداً جديداً من الضوء والهدوء.',
        filter: 'cinematic',
        clips: [
          {
            id: 'clip-1',
            title: 'المشهد الافتتاحي',
            sourceType: 'image',
            sourceUrl: STUDIO_ASSETS.videoFrame,
            overlayText: 'رحلة على امتداد الساحل',
            durationSec: 4,
            trimStart: 0,
            trimEnd: 4,
            transition: 'fade',
          },
          {
            id: 'clip-2',
            title: 'الهدوء المعماري',
            sourceType: 'image',
            sourceUrl: STUDIO_ASSETS.imageSample,
            overlayText: 'الضوء والظل والبساطة',
            durationSec: 4,
            trimStart: 0,
            trimEnd: 4,
            transition: 'slide',
          },
          {
            id: 'clip-3',
            title: 'الخاتمة',
            sourceType: 'image',
            sourceUrl: STUDIO_ASSETS.heroBanner,
            overlayText: 'مساحة عملك الموحدة',
            durationSec: 3,
            trimStart: 0,
            trimEnd: 3,
            transition: 'fade',
          },
        ],
      },
    },
    {
      id: 'proj-app-1',
      title: 'مخطط المهام اليومي',
      module: 'app',
      updatedAt: now,
      appData: {
        prompt: 'تطبيق بسيط لتنظيم المهام اليومية مع إمكانية الإضافة والإنجاز والحذف',
        code: DEFAULT_APP_CODE,
        viewport: 'desktop',
      },
    },
    {
      id: 'proj-music-1',
      title: 'أصداء المساء',
      module: 'music',
      updatedAt: now,
      musicData: {
        prompt: 'مقطوعة إلكترونية هادئة بطابع ليلي عربي عصري',
        genre: 'إلكتروني هادئ',
        bpm: 102,
        scale: 'minor',
        chords: ['Am', 'F', 'C', 'G'],
        lyrics: `[المقطع الأول]
يمرّ المساءُ بهدوءِ المدى
وتحملُ ريحُ السكونِ الصّدى
على وترِ الضوءِ نكتبُ حلماً
ونبدأُ درباً جديداً غدا

[اللازمة]
في مدارِ الفكرِ نرسمُ صوتنا
نجمعُ الألحانَ في لحظتِنا
كلّ نغمةٍ تحكي قصةَ خطوةٍ
تشرقُ اليومَ في مساحتِنا`,
        kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
        snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
        hat: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0],
        melody: [0, -1, 2, 4, -1, 3, 2, 0, 4, -1, 5, 4, 2, -1, 1, 0],
        bass: [0, -1, -1, 0, 3, -1, -1, 3, 2, -1, -1, 2, 4, -1, 4, -1],
      },
    },
    {
      id: 'proj-web-1',
      title: 'موقع استوديو سكون للقهوة',
      module: 'web',
      updatedAt: now,
      webData: {
        brandName: 'سكون',
        copyrightName: 'krisiangaming99',
        accentColor: '#2563EB',
        heroTitle: 'أدوات تحضير قهوة مختصة بتصميم معماري هادئ',
        heroSubtitle: 'نصمم أواني وغلايات دقيقة تساعدك على ضبط الحرارة والتدفق في كل صباح ببساطة متناهية.',
        ctaText: 'استكشف المجموعة',
        heroImage: STUDIO_ASSETS.webHero,
        featuresTitle: 'لماذا يختار المحترفون سكون؟',
        features: [
          { id: 'f1', title: 'تحكم دقيق بالتدفق', desc: 'فوهة مصممة هندسياً تمنحك صباً ثابتاً ومتوازناً.' },
          { id: 'f2', title: 'خامات طبيعية متينة', desc: 'فولاذ غير لامع وخزف مصنوع يدوياً يحافظ على الحرارة.' },
          { id: 'f3', title: 'حضور بصري بسيط', desc: 'تنسجم القطع بهدوء مع أي مطبخ أو مساحة عمل حديثة.' },
        ],
        quoteText: 'غيّرت غلاية سكون روتيني الصباحي بالكامل. الدقة في الصب والملمس الهادئ يجعلان كل كوب تجربة متقنة.',
        quoteAuthor: 'طارق العتيبي — مؤسس محمصة أثر',
        ctaBannerTitle: 'ارتقِ بتفاصيل قهوتك اليومية اليوم',
        sections: [
          { id: 's1', type: 'hero', visible: true },
          { id: 's2', type: 'features', visible: true },
          { id: 's3', type: 'testimonial', visible: true },
          { id: 's4', type: 'cta', visible: true },
          { id: 's5', type: 'footer', visible: true },
        ],
      },
    },
    {
      id: 'proj-game-1',
      title: 'حارس المدار',
      module: 'game',
      updatedAt: now,
      gameData: {
        prompt: 'لعبة أركيد ثنائية الأبعاد لالتقاط الشهب الزرقاء وتفادي الكتل الحمراء',
        code: DEFAULT_GAME_CODE,
        difficulty: 'normal',
      },
    },
  ];
}

export function createBlankProject(module: ProjectModuleId, title: string): WorkspaceProject {
  const id = `proj-${module}-${Date.now()}`;
  const updatedAt = new Date().toISOString();
  switch (module) {
    case 'docs':
      return { id, title, module, updatedAt, docData: { content: `# ${title}\n\nابدأ الكتابة هنا أو اطلب من المساعد الذكي صياغة المسودة الأولى.`, format: 'markdown', outputPreview: '' } };
    case 'image':
      return { id, title, module, updatedAt, imageData: { prompt: '', style: 'minimal_editorial', aspect: '4:3', palette: ['#0F172A', '#2563EB', '#64748B', '#CBD5E1', '#F8FAFC'], brightness: 100, contrast: 100, saturation: 100, grayscale: 0, sepia: 0, backgroundUrl: STUDIO_ASSETS.imageSample, lastSvg: '' } };
    case 'video':
      return { id, title, module, updatedAt, videoData: { topic: title, voiceover: '', filter: 'none', clips: [{ id: `clip-${Date.now()}`, title: 'المشهد الأول', sourceType: 'image', sourceUrl: STUDIO_ASSETS.videoFrame, overlayText: title, durationSec: 4, trimStart: 0, trimEnd: 4, transition: 'fade' }] } };
    case 'app':
      return { id, title, module, updatedAt, appData: { prompt: title, code: DEFAULT_APP_CODE, viewport: 'desktop' } };
    case 'music':
      return { id, title, module, updatedAt, musicData: { prompt: title, genre: 'بופ هادئ', bpm: 105, scale: 'minor', chords: ['Am', 'F', 'C', 'G'], lyrics: '', kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], hat: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0], melody: [0, -1, 2, -1, 4, -1, 2, -1, 3, -1, 2, -1, 0, -1, -1, -1], bass: [0, -1, -1, -1, 3, -1, -1, -1, 2, -1, -1, -1, 4, -1, -1, -1] } };
    case 'web':
      return { id, title, module, updatedAt, webData: { brandName: title, copyrightName: 'krisiangaming99', accentColor: '#2563EB', heroTitle: `أهلاً بك في ${title}`, heroSubtitle: 'قدّم منتجك أو خدمتك بوضوح وتصميم حديث قابل للتخصيص السريع.', ctaText: 'ابدأ الآن', heroImage: STUDIO_ASSETS.webHero, featuresTitle: 'المزايا الرئيسية', features: [{ id: 'f1', title: 'سرعة الإنجاز', desc: 'قوالب جاهزة توفر ساعات من العمل.' }, { id: 'f2', title: 'تصميم متجاوب', desc: 'تجربة مثالية على الحاسوب والجوال.' }, { id: 'f3', title: 'سهولة التعديل', desc: 'غيّر النصوص والألوان وشاهد النتيجة فوراً.' }], quoteText: 'منصة عملية وواضحة ساعدتنا على إطلاق موقعنا في وقت قياسي.', quoteAuthor: 'سارة الحربي — مديرة منتج', ctaBannerTitle: 'جاهز لإطلاق موقعك الجديد؟', sections: [{ id: 's1', type: 'hero', visible: true }, { id: 's2', type: 'features', visible: true }, { id: 's3', type: 'testimonial', visible: true }, { id: 's4', type: 'cta', visible: true }, { id: 's5', type: 'footer', visible: true }] } };
    case 'game':
      return { id, title, module, updatedAt, gameData: { prompt: title, code: DEFAULT_GAME_CODE, difficulty: 'normal' } };
  }
}

export const MODULE_QUICK_PROMPTS: Record<string, string[]> = {
  dashboard: [
    'اقترح خطة يومية لإنتاج محتوى متكامل',
    'ما أفضل وحدة أبدأ بها لتصميم مشروع جديد؟',
    'ساعدني في كتابة فكرة حملة رقمية مترابطة',
  ],
  news: [
    'لخّص لي أبرز تطورات كرة القدم اليوم',
    'ما أهم الأحداث السياسية والاقتصادية الجارية عالمياً؟',
    'حوّل أبرز أخبار الثقافة إلى نص نشرة قصيرة',
  ],
  travel: [
    'اقترح وجهة سفر مناسبة لرحلة عائلية من 5 أيام',
    'ما أفضل المناسبات الثقافية والرياضية في أوروبا قريباً؟',
    'أعد لي قائمة تجهيزات ذكية لرحلة دولية',
  ],
  docs: [
    'لخّص النص الحالي في 3 نقاط رئيسية',
    'أعد صياغة المستند بأسلوب احترافي أكثر',
    'أضف خاتمة تنفيذية واضحة للمستند',
  ],
  image: [
    'اقترح وصفاً سينمائياً أدق للصورة الحالية',
    'اقترح لوحة ألوان هادئة ومتناسقة للتصميم',
    'كيف أحسن التكوين البصري والإضاءة؟',
  ],
  video: [
    'اقترح نص تعليق صوتي جذاب لهذا المقطع',
    'ما أفضل ترتيب للقطات وانتقالات المونتاج؟',
    'اقترح عناوين مختصرة تظهر فوق المشاهد',
  ],
  app: [
    'أضف ميزة البحث وتصفية العناصر إلى التطبيق',
    'حسّن التصميم وأضف وضعاً ليلياً للتطبيق',
    'أنشئ تطبيق آلة حاسبة أنيقة تعمل فوراً',
  ],
  music: [
    'اكتب مقطع كورال حماسي ومتناغم للأغنية',
    'اقترح تآلفات موسيقية مناسبة لهذا المزاج',
    'عدّل الإيقاع واقترح سرعة BPM مثالية',
  ],
  web: [
    'اقترح عنواناً رئيسياً أقوى ووصفاً مختصراً للموقع',
    'اكتب نصاً مقنعاً لزر الدعوة للإجراء',
    'كيف أحسّن تجربة المستخدم في الصفحة الرئيسية؟',
  ],
  game: [
    'أضف نظام مستويات متصاعدة وتأثيرات بصرية للعبة',
    'اقترح لعبة أركيد جديدة بسيطة وممتعة',
    'كيف أوازن صعوبة اللعبة لجعلها أكثر تشويقاً؟',
  ],
};
