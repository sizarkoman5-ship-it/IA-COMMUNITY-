import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  FileText,
  Languages,
  ListChecks,
  Loader2,
  Wand2,
} from 'lucide-react';
import { DocData, WorkspaceProject } from '../../types/workspace';
import { aiClient } from '../../services/aiClient';

interface DocsStudioProps {
  project: WorkspaceProject;
  onChange: (data: DocData) => void;
  onRename: (title: string) => void;
}

function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function DocsStudio({ project, onChange, onRename }: DocsStudioProps) {
  const data = project.docData!;
  const [viewMode, setViewMode] = useState<'write' | 'split' | 'output'>('split');
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const stats = useMemo(() => {
    const trimmed = data.content.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const chars = data.content.length;
    const readMin = Math.max(1, Math.ceil(words / 200));
    return { words, chars, readMin };
  }, [data.content]);

  const runAiAction = async (action: string, label: string) => {
    setError('');
    setLoadingAction(label);
    try {
      const res = await aiClient.docs({ action, text: data.content });
      onChange({ ...data, outputPreview: res.result });
      setViewMode('split');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر معالجة النص.');
    } finally {
      setLoadingAction(null);
    }
  };

  const handleApplyOutput = () => {
    if (!data.outputPreview.trim()) return;
    onChange({ ...data, content: data.outputPreview, outputPreview: '' });
  };

  const handleExport = (ext: 'md' | 'txt' | 'html' | 'json') => {
    const source = data.outputPreview.trim() || data.content;
    const safeName = project.title.replace(/[^\u0600-\u06FFa-zA-Z0-9_-]/g, '_') || 'document';
    if (ext === 'html') {
      const html = `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${project.title}</title><style>body{font-family:system-ui,sans-serif;max-width:760px;margin:40px auto;padding:0 20px;line-height:1.8;color:#0f172a;white-space:pre-wrap;}</style></head><body>${source.replace(/</g, '&lt;')}</body></html>`;
      downloadTextFile(`${safeName}.html`, html, 'text/html;charset=utf-8');
    } else if (ext === 'json') {
      const json = JSON.stringify(
        {
          title: project.title,
          updatedAt: project.updatedAt,
          wordCount: stats.words,
          content: source,
        },
        null,
        2
      );
      downloadTextFile(`${safeName}.json`, json, 'application/json;charset=utf-8');
    } else {
      downloadTextFile(`${safeName}.${ext}`, source);
    }
  };

  const aiButtons = [
    { id: 'summarize', label: 'تلخيص ذكي', icon: ListChecks },
    { id: 'rewrite_pro', label: 'صياغة احترافية', icon: Wand2 },
    { id: 'expand', label: 'توسيع الأفكار', icon: FileText },
    { id: 'bullet_points', label: 'تحويل لنقاط', icon: ListChecks },
    { id: 'translate_en', label: 'ترجمة للإنجليزية', icon: Languages },
    { id: 'translate_ar', label: 'ترجمة للعربية', icon: Languages },
    { id: 'convert_markdown', label: 'تنسيق Markdown', icon: FileCode2 },
    { id: 'convert_html', label: 'تحويل إلى HTML', icon: FileCode2 },
    { id: 'convert_json', label: 'تحويل إلى JSON', icon: FileCode2 },
  ];

  return (
    <div className="flex h-full flex-col">
      {/* Studio toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3 dark:border-slate-800 dark:bg-[#121826]">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <input
            type="text"
            value={project.title}
            onChange={(e) => onRename(e.target.value)}
            aria-label="عنوان المستند"
            className="font-display min-w-[160px] max-w-sm rounded-md bg-transparent px-1.5 py-1 text-sm font-semibold text-slate-900 hover:bg-slate-100 focus:bg-slate-100 focus:outline-none dark:text-slate-100 dark:hover:bg-slate-800 dark:focus:bg-slate-800"
          />
          <div className="hidden items-center gap-2 text-xs text-slate-500 tabular-nums md:flex dark:text-slate-400">
            <span>{stats.words} كلمة</span>
            <span aria-hidden="true">·</span>
            <span>{stats.chars} حرفاً</span>
            <span aria-hidden="true">·</span>
            <span>قراءة {stats.readMin} د</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
            {[
              { id: 'write', label: 'تحرير' },
              { id: 'split', label: 'مقسم' },
              { id: 'output', label: 'المخرجات' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id as 'write' | 'split' | 'output')}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === tab.id
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            {(['md', 'html', 'json', 'txt'] as const).map((ext) => (
              <button
                key={ext}
                type="button"
                onClick={() => handleExport(ext)}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <Download className="h-3 w-3" />
                {ext.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* AI Action bar */}
      <div className="flex items-center gap-2 overflow-x-auto border-b border-slate-200 bg-slate-50/70 px-5 py-2.5 dark:border-slate-800 dark:bg-[#0D131F]">
        {aiButtons.map((btn) => {
          const Icon = btn.icon;
          const busy = loadingAction === btn.label;
          return (
            <button
              key={btn.id}
              type="button"
              disabled={loadingAction !== null || !data.content.trim()}
              onClick={() => runAiAction(btn.id, btn.label)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-blue-400 hover:text-blue-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-600 dark:hover:text-blue-300 whitespace-nowrap shrink-0"
            >
              {busy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
              ) : (
                <Icon className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
              )}
              {btn.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="border-b border-red-200 bg-red-50 px-5 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Editor & Output Workspace */}
      <div
        className={`grid flex-1 min-h-0 ${
          viewMode === 'split' ? 'lg:grid-cols-2' : 'grid-cols-1'
        }`}
      >
        {viewMode !== 'output' && (
          <div className="flex min-h-[380px] flex-col border-l border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0F1522]">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-2 text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
              <span>مسودة المستند</span>
              <span>حفظ تلقائي</span>
            </div>
            <textarea
              value={data.content}
              onChange={(e) => onChange({ ...data, content: e.target.value })}
              placeholder="ابدأ الكتابة هنا أو استخدم أدوات الذكاء الاصطناعي في الشريط العلوي..."
              className="w-full flex-1 resize-none bg-transparent p-6 text-[15px] leading-8 text-slate-800 focus:outline-none dark:text-slate-100"
            />
          </div>
        )}

        {viewMode !== 'write' && (
          <div className="flex min-h-[380px] flex-col bg-slate-50 dark:bg-[#0B0F17]">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 px-5 py-2 dark:border-slate-800/80">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {loadingAction ? `جارٍ تنفيذ: ${loadingAction}...` : 'نتيجة الذكاء الاصطناعي والتحويل'}
              </span>
              {data.outputPreview && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleApplyOutput}
                    className="rounded-md bg-blue-600 px-3 py-1 text-[11px] font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
                  >
                    اعتماد بدلاً من المسودة
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(data.outputPreview).catch(() => {});
                      setCopied(true);
                      window.setTimeout(() => setCopied(false), 1500);
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                  >
                    {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copied ? 'تم النسخ' : 'نسخ'}
                  </button>
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {loadingAction ? (
                <div className="space-y-3">
                  <div className="h-3 w-2/3 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-3 w-full animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-3 w-5/6 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                </div>
              ) : data.outputPreview ? (
                <pre className="whitespace-pre-wrap font-sans text-sm leading-8 text-slate-800 dark:text-slate-200">
                  {data.outputPreview}
                </pre>
              ) : (
                <div className="flex h-full flex-col items-center justify-center py-16 text-center text-slate-500 dark:text-slate-400">
                  <FileText className="mb-3 h-7 w-7 stroke-[1.5] text-slate-400" />
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    لا توجد مخرجات بعد
                  </p>
                  <p className="mt-1 max-w-xs text-xs leading-relaxed">
                    اختر إجراءً مثل «تلخيص ذكي» أو «تحويل إلى JSON» من الأعلى، أو اطلب من المساعد
                    الذكي تعديل المستند مباشرة.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
