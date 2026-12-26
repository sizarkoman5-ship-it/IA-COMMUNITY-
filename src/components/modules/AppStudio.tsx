import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Loader2,
  Monitor,
  RefreshCw,
  Smartphone,
  Tablet,
  Wand2,
} from 'lucide-react';
import { AppData, WorkspaceProject } from '../../types/workspace';
import { aiClient } from '../../services/aiClient';

interface AppStudioProps {
  project: WorkspaceProject;
  onChange: (data: AppData) => void;
  onRename: (title: string) => void;
}

const VIEWPORT_WIDTHS: Record<AppData['viewport'], string> = {
  desktop: 'w-full',
  tablet: 'w-[768px] max-w-full',
  mobile: 'w-[390px] max-w-full',
};

export function AppStudio({ project, onChange, onRename }: AppStudioProps) {
  const data = project.appData!;
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const handleGenerate = async () => {
    if (!data.prompt.trim()) return;
    setError('');
    setGenerating(true);
    try {
      const res = await aiClient.appCode({
        prompt: data.prompt,
        currentCode: data.code,
      });
      if (res.code) {
        onChange({ ...data, code: res.code });
        setReloadKey((k) => k + 1);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر توليد كود التطبيق.');
    } finally {
      setGenerating(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([data.code], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.title || 'app'}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex h-full flex-col">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3 dark:border-slate-800 dark:bg-[#121826]">
        <input
          type="text"
          value={project.title}
          onChange={(e) => onRename(e.target.value)}
          aria-label="عنوان التطبيق"
          className="font-display min-w-[160px] max-w-sm rounded-md bg-transparent px-1.5 py-1 text-sm font-semibold text-slate-900 hover:bg-slate-100 focus:bg-slate-100 focus:outline-none dark:text-slate-100 dark:hover:bg-slate-800"
        />

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
            {[
              { id: 'desktop', icon: Monitor, label: 'حاسوب' },
              { id: 'tablet', icon: Tablet, label: 'لوحي' },
              { id: 'mobile', icon: Smartphone, label: 'جوال' },
            ].map((v) => {
              const Icon = v.icon;
              return (
                <button
                  key={v.id}
                  type="button"
                  title={v.label}
                  onClick={() => onChange({ ...data, viewport: v.id as AppData['viewport'] })}
                  className={`rounded-md p-1.5 transition-colors ${
                    data.viewport === v.id
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            title="تحديث المعاينة"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(data.code).catch(() => {});
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1500);
            }}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 whitespace-nowrap shrink-0"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'تم النسخ' : 'نسخ الكود'}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            تصدير HTML
          </button>
        </div>
      </div>

      {/* AI Prompt bar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50/70 px-5 py-2.5 dark:border-slate-800 dark:bg-[#0D131F]">
        <input
          type="text"
          value={data.prompt}
          onChange={(e) => onChange({ ...data, prompt: e.target.value })}
          onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
          placeholder="صف التطبيق أو التعديل الذي تريده (مثال: أضف حاسبة ميزانية شهرية مع رسم بياني)..."
          className="min-w-[220px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        />
        <button
          type="button"
          disabled={generating}
          onClick={handleGenerate}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-700 whitespace-nowrap shrink-0"
        >
          {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
          {generating ? 'جارٍ البرمجة...' : 'بناء / تحديث بالذكاء الاصطناعي'}
        </button>
      </div>

      {error && (
        <div className="border-b border-red-200 bg-red-50 px-5 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Split Code Editor + Live Preview */}
      <div className="grid flex-1 min-h-0 lg:grid-cols-2">
        <div className="flex min-h-[380px] flex-col border-l border-slate-200 bg-[#0F172A] dark:border-slate-800">
          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2 text-xs text-slate-400">
            <span className="font-mono">index.html</span>
            <span className="tabular-nums">{data.code.split('\n').length} سطر</span>
          </div>
          <textarea
            dir="ltr"
            spellCheck={false}
            value={data.code}
            onChange={(e) => onChange({ ...data, code: e.target.value })}
            className="font-mono w-full flex-1 resize-none bg-transparent p-4 text-xs leading-6 text-slate-200 focus:outline-none"
          />
        </div>

        <div className="flex min-h-[380px] flex-col items-center justify-center overflow-auto bg-slate-100 p-4 dark:bg-[#0B0F17]">
          <div
            className={`${VIEWPORT_WIDTHS[data.viewport]} h-full min-h-[360px] overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm transition-all dark:border-slate-700`}
          >
            <iframe
              key={reloadKey}
              title="معاينة التطبيق"
              srcDoc={data.code}
              sandbox="allow-scripts allow-forms allow-modals"
              className="h-full w-full border-0 bg-white"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
