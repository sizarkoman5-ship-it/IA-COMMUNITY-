import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Eye,
  EyeOff,
  Loader2,
  Monitor,
  Smartphone,
  Wand2,
} from 'lucide-react';
import { WebData, WebSectionConfig, WorkspaceProject } from '../../types/workspace';
import { aiClient } from '../../services/aiClient';
import { STUDIO_ASSETS } from '../../data/assets';

interface WebStudioProps {
  project: WorkspaceProject;
  onChange: (data: WebData) => void;
  onRename: (title: string) => void;
}

const SECTION_LABELS: Record<WebSectionConfig['type'], string> = {
  hero: 'القسم الرئيسي (Hero)',
  features: 'المزايا الرئيسية',
  showcase: 'معرض الأعمال',
  testimonial: 'شهادة عميل',
  cta: 'دعوة للإجراء',
  footer: 'تذييل الصفحة',
};

function generateWebsiteHtml(data: WebData): string {
  const sectionsHtml = data.sections
    .filter((s) => s.visible)
    .map((s) => {
      switch (s.type) {
        case 'hero':
          return `<section style="max-width:1120px;margin:0 auto;padding:64px 24px;display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:40px;align-items:center;">
  <div>
    <h1 style="font-size:40px;line-height:1.25;margin:0 0 16px;color:#0f172a;">${data.heroTitle}</h1>
    <p style="font-size:16px;line-height:1.8;color:#475569;margin:0 0 28px;">${data.heroSubtitle}</p>
    <a href="#cta" style="display:inline-block;background:${data.accentColor};color:#fff;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:600;">${data.ctaText}</a>
  </div>
  <div><img src="${data.heroImage}" alt="${data.brandName}" style="width:100%;border-radius:14px;object-fit:cover;max-height:420px;"></div>
</section>`;
        case 'features':
          return `<section style="background:#f8fafc;border-top:1px solid #e2e8f0;border-bottom:1px solid #e2e8f0;padding:64px 24px;">
  <div style="max-width:1120px;margin:0 auto;">
    <h2 style="font-size:28px;margin:0 0 32px;color:#0f172a;">${data.featuresTitle}</h2>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:24px;">
      ${data.features.map((f) => `<div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:24px;"><h3 style="margin:0 0 8px;font-size:18px;color:#0f172a;">${f.title}</h3><p style="margin:0;color:#475569;line-height:1.7;font-size:14px;">${f.desc}</p></div>`).join('')}
    </div>
  </div>
</section>`;
        case 'testimonial':
          return `<section style="max-width:860px;margin:0 auto;padding:64px 24px;text-align:center;">
  <blockquote style="font-size:22px;line-height:1.8;color:#0f172a;margin:0 0 16px;">«${data.quoteText}»</blockquote>
  <div style="font-size:14px;color:#64748b;">${data.quoteAuthor}</div>
</section>`;
        case 'cta':
          return `<section id="cta" style="max-width:1120px;margin:0 auto 64px;padding:0 24px;">
  <div style="background:${data.accentColor};color:#fff;border-radius:16px;padding:48px 32px;text-align:center;">
    <h2 style="margin:0 0 20px;font-size:28px;">${data.ctaBannerTitle}</h2>
    <a href="#" style="display:inline-block;background:#fff;color:#0f172a;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:600;">${data.ctaText}</a>
  </div>
</section>`;
        case 'footer': {
          const owner = (data.copyrightName || 'krisiangaming99').trim();
          return `<footer style="border-top:1px solid #e2e8f0;padding:28px 24px;text-align:center;color:#64748b;font-size:13px;">© ${new Date().getFullYear()} ${owner}. جميع الحقوق محفوظة.</footer>`;
        }
        default:
          return '';
      }
    })
    .join('\n');

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${data.brandName}</title>
</head>
<body style="margin:0;font-family:system-ui,-apple-system,sans-serif;background:#ffffff;color:#0f172a;">
  <header style="max-width:1120px;margin:0 auto;padding:20px 24px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #f1f5f9;">
    <strong style="font-size:20px;">${data.brandName}</strong>
    <a href="#cta" style="background:${data.accentColor};color:#fff;padding:8px 18px;border-radius:6px;text-decoration:none;font-size:13px;font-weight:600;">${data.ctaText}</a>
  </header>
  ${sectionsHtml}
</body>
</html>`;
}

export function WebStudio({ project, onChange, onRename }: WebStudioProps) {
  const data = project.webData!;
  const [aiPrompt, setAiPrompt] = useState('');
  const [generating, setGenerating] = useState(false);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [error, setError] = useState('');

  const handleGenerate = async () => {
    if (!aiPrompt.trim()) return;
    setError('');
    setGenerating(true);
    try {
      const res = await aiClient.website({
        prompt: aiPrompt,
        brandName: data.brandName,
      });
      if (res) {
        onChange({
          ...data,
          brandName: res.brandName || data.brandName,
          heroTitle: res.heroTitle || data.heroTitle,
          heroSubtitle: res.heroSubtitle || data.heroSubtitle,
          ctaText: res.ctaText || data.ctaText,
          featuresTitle: res.featuresTitle || data.featuresTitle,
          features:
            Array.isArray(res.features) && res.features.length > 0
              ? res.features.map((f, i) => ({ id: `f-${i}`, title: f.title, desc: f.desc }))
              : data.features,
          quoteText: res.quoteText || data.quoteText,
          quoteAuthor: res.quoteAuthor || data.quoteAuthor,
          ctaBannerTitle: res.ctaBannerTitle || data.ctaBannerTitle,
          accentColor: res.accentColor?.startsWith('#') ? res.accentColor : data.accentColor,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر توليد محتوى الموقع.');
    } finally {
      setGenerating(false);
    }
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= data.sections.length) return;
    const next = [...data.sections];
    [next[idx], next[target]] = [next[target], next[idx]];
    onChange({ ...data, sections: next });
  };

  const toggleSection = (id: string) => {
    onChange({
      ...data,
      sections: data.sections.map((s) => (s.id === id ? { ...s, visible: !s.visible } : s)),
    });
  };

  const handleExportHtml = () => {
    const html = generateWebsiteHtml(data);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${data.brandName || 'website'}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const ACCENTS = ['#2563EB', '#0F172A', '#059669', '#D97706', '#DC2626'];

  return (
    <div className="flex h-full flex-col">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3 dark:border-slate-800 dark:bg-[#121826]">
        <input
          type="text"
          value={project.title}
          onChange={(e) => onRename(e.target.value)}
          aria-label="عنوان الموقع"
          className="font-display min-w-[160px] max-w-sm rounded-md bg-transparent px-1.5 py-1 text-sm font-semibold text-slate-900 hover:bg-slate-100 focus:bg-slate-100 focus:outline-none dark:text-slate-100 dark:hover:bg-slate-800"
        />

        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setPreviewMode('desktop')}
              title="عرض حاسوب"
              className={`rounded-md p-1.5 ${
                previewMode === 'desktop'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                  : 'text-slate-500'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode('mobile')}
              title="عرض جوال"
              className={`rounded-md p-1.5 ${
                previewMode === 'mobile'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                  : 'text-slate-500'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
            </button>
          </div>
          <button
            type="button"
            onClick={handleExportHtml}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            تصدير الموقع HTML
          </button>
        </div>
      </div>

      <div className="grid flex-1 min-h-0 lg:grid-cols-[320px_1fr]">
        {/* Builder Controls */}
        <div className="space-y-5 overflow-y-auto border-l border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0F1522]">
          <div className="space-y-2.5">
            <label className="block text-xs font-semibold text-slate-900 dark:text-slate-100">
              إنشاء قالب موقع بالذكاء الاصطناعي
            </label>
            <textarea
              rows={2}
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="مثال: موقع لشركة استشارات هندسية حديثة في الرياض..."
              className="w-full rounded-lg border border-slate-300 bg-slate-50 p-2.5 text-xs focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              disabled={generating}
              onClick={handleGenerate}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-700"
            >
              {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
              {generating ? 'جارٍ التصميم...' : 'تعبئة المحتوى تلقائياً'}
            </button>
            {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
          </div>

          {/* Core Content */}
          <div className="space-y-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              الهوية والنصوص الرئيسية
            </div>
            <input
              type="text"
              value={data.brandName}
              onChange={(e) => onChange({ ...data, brandName: e.target.value })}
              placeholder="اسم العلامة"
              className="w-full rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <input
              type="text"
              value={data.heroTitle}
              onChange={(e) => onChange({ ...data, heroTitle: e.target.value })}
              placeholder="العنوان الرئيسي"
              className="w-full rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <textarea
              rows={2}
              value={data.heroSubtitle}
              onChange={(e) => onChange({ ...data, heroSubtitle: e.target.value })}
              placeholder="الوصف الفرعي"
              className="w-full rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <input
              type="text"
              value={data.ctaText}
              onChange={(e) => onChange({ ...data, ctaText: e.target.value })}
              placeholder="نص الزر"
              className="w-full rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <input
              type="text"
              value={data.copyrightName ?? 'krisiangaming99'}
              onChange={(e) => onChange({ ...data, copyrightName: e.target.value })}
              placeholder="الاسم في حقوق النشر"
              className="w-full rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <div className="flex items-center gap-2 pt-1">
              <span className="text-[11px] text-slate-500">اللون الرئيسي:</span>
              {ACCENTS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`لون ${hex}`}
                  onClick={() => onChange({ ...data, accentColor: hex })}
                  className={`h-5 w-5 rounded-full ${
                    data.accentColor === hex ? 'ring-2 ring-slate-400 ring-offset-1' : ''
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
            <div className="flex gap-1.5 pt-1">
              {[STUDIO_ASSETS.webHero, STUDIO_ASSETS.heroBanner, STUDIO_ASSETS.imageSample].map((img) => (
                <button
                  key={img}
                  type="button"
                  onClick={() => onChange({ ...data, heroImage: img })}
                  className={`h-10 flex-1 overflow-hidden rounded border ${
                    data.heroImage === img ? 'border-blue-600' : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <img src={img} alt="خيار صورة" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          {/* Section Manager */}
          <div className="space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              ترتيب وإظهار الأقسام
            </div>
            <div className="space-y-1.5">
              {data.sections.map((sec, idx) => (
                <div
                  key={sec.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                >
                  <span className={sec.visible ? 'text-slate-800 dark:text-slate-200' : 'text-slate-400 line-through'}>
                    {SECTION_LABELS[sec.type]}
                  </span>
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => moveSection(idx, -1)}
                      className="rounded p-1 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800"
                      title="تحريك لأعلى"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSection(idx, 1)}
                      className="rounded p-1 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800"
                      title="تحريك لأسفل"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSection(sec.id)}
                      className="rounded p-1 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800"
                      title={sec.visible ? 'إخفاء' : 'إظهار'}
                    >
                      {sec.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Live Website Preview */}
        <div className="flex items-start justify-center overflow-auto bg-slate-100 p-6 dark:bg-[#0B0F17]">
          <div
            className={`${
              previewMode === 'mobile' ? 'w-[390px]' : 'w-full max-w-[1040px]'
            } overflow-hidden rounded-xl border border-slate-300 bg-white text-slate-900 shadow-sm transition-all`}
          >
            {/* Preview Header */}
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <span className="font-display text-base font-bold text-slate-900">
                {data.brandName}
              </span>
              <span
                className="rounded-md px-3.5 py-1.5 text-xs font-medium text-white"
                style={{ backgroundColor: data.accentColor }}
              >
                {data.ctaText}
              </span>
            </div>

            {data.sections
              .filter((s) => s.visible)
              .map((sec) => {
                if (sec.type === 'hero') {
                  return (
                    <div
                      key={sec.id}
                      className={`grid items-center gap-8 px-6 py-12 ${
                        previewMode === 'desktop' ? 'md:grid-cols-2' : 'grid-cols-1'
                      }`}
                    >
                      <div className="space-y-4">
                        <h1 className="font-display text-2xl font-bold leading-snug text-slate-900 md:text-3xl">
                          {data.heroTitle}
                        </h1>
                        <p className="text-sm leading-relaxed text-slate-600">
                          {data.heroSubtitle}
                        </p>
                        <button
                          type="button"
                          className="rounded-lg px-5 py-2.5 text-xs font-semibold text-white"
                          style={{ backgroundColor: data.accentColor }}
                        >
                          {data.ctaText}
                        </button>
                      </div>
                      <img
                        src={data.heroImage}
                        alt={data.brandName}
                        className="h-64 w-full rounded-xl object-cover"
                      />
                    </div>
                  );
                }
                if (sec.type === 'features') {
                  return (
                    <div key={sec.id} className="border-y border-slate-100 bg-slate-50 px-6 py-12">
                      <h2 className="font-display mb-6 text-xl font-semibold text-slate-900">
                        {data.featuresTitle}
                      </h2>
                      <div
                        className={`grid gap-4 ${
                          previewMode === 'desktop' ? 'md:grid-cols-3' : 'grid-cols-1'
                        }`}
                      >
                        {data.features.map((f) => (
                          <div key={f.id} className="rounded-lg border border-slate-200 bg-white p-5">
                            <h3 className="font-display text-sm font-semibold text-slate-900">
                              {f.title}
                            </h3>
                            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                              {f.desc}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }
                if (sec.type === 'testimonial') {
                  return (
                    <div key={sec.id} className="px-6 py-12 text-center">
                      <blockquote className="mx-auto max-w-2xl text-lg font-medium leading-relaxed text-slate-800">
                        «{data.quoteText}»
                      </blockquote>
                      <div className="mt-3 text-xs text-slate-500">{data.quoteAuthor}</div>
                    </div>
                  );
                }
                if (sec.type === 'cta') {
                  return (
                    <div key={sec.id} className="px-6 pb-12">
                      <div
                        className="rounded-xl px-6 py-10 text-center text-white"
                        style={{ backgroundColor: data.accentColor }}
                      >
                        <h2 className="font-display text-xl font-bold">{data.ctaBannerTitle}</h2>
                        <button
                          type="button"
                          className="mt-4 rounded-lg bg-white px-6 py-2 text-xs font-semibold text-slate-900"
                        >
                          {data.ctaText}
                        </button>
                      </div>
                    </div>
                  );
                }
                if (sec.type === 'footer') {
                  return (
                    <div
                      key={sec.id}
                      className="border-t border-slate-100 px-6 py-6 text-center text-xs text-slate-500"
                    >
                      © {new Date().getFullYear()} {(data.copyrightName || 'krisiangaming99').trim()}. جميع الحقوق محفوظة.
                    </div>
                  );
                }
                return null;
              })}
          </div>
        </div>
      </div>
    </div>
  );
}
