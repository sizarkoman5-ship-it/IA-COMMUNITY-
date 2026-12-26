import { useState } from 'react';
import { Download, Loader2, Play, RefreshCw, Wand2 } from 'lucide-react';
import { GameData, WorkspaceProject } from '../../types/workspace';
import { aiClient } from '../../services/aiClient';

interface GameStudioProps {
  project: WorkspaceProject;
  onChange: (data: GameData) => void;
  onRename: (title: string) => void;
}

export function GameStudio({ project, onChange, onRename }: GameStudioProps) {
  const data = project.gameData!;
  const [tab, setTab] = useState<'play' | 'code'>('play');
  const [reloadKey, setReloadKey] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const handleGenerateGame = async () => {
    if (!data.prompt.trim()) return;
    setError('');
    setGenerating(true);
    try {
      const res = await aiClient.gameCode({
        prompt: data.prompt,
        currentCode: data.code,
      });
      if (res.code) {
        onChange({ ...data, code: res.code });
        setReloadKey((k) => k + 1);
        setTab('play');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر بناء اللعبة.');
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadGame = () => {
    const blob = new Blob([data.code], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.title || 'game'}.html`;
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
          aria-label="عنوان اللعبة"
          className="font-display min-w-[160px] max-w-sm rounded-md bg-transparent px-1.5 py-1 text-sm font-semibold text-slate-900 hover:bg-slate-100 focus:bg-slate-100 focus:outline-none dark:text-slate-100 dark:hover:bg-slate-800"
        />

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setTab('play')}
              className={`inline-flex items-center gap-1 rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap shrink-0 ${
                tab === 'play'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Play className="h-3.5 w-3.5" />
              تشغيل اللعبة
            </button>
            <button
              type="button"
              onClick={() => setTab('code')}
              className={`rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap shrink-0 ${
                tab === 'code'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              تعديل الكود
            </button>
          </div>
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            إعادة تشغيل
          </button>
          <button
            type="button"
            onClick={handleDownloadGame}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            تصدير HTML
          </button>
        </div>
      </div>

      {/* AI Game Design Bar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50/70 px-5 py-2.5 dark:border-slate-800 dark:bg-[#0D131F]">
        <input
          type="text"
          value={data.prompt}
          onChange={(e) => onChange({ ...data, prompt: e.target.value })}
          onKeyDown={(e) => e.key === 'Enter' && handleGenerateGame()}
          placeholder="صف فكرة اللعبة أو التعديل (مثال: لعبة تكسير الطوب بكرة مضيئة ومستويات متعددة)..."
          className="min-w-[220px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        />
        <button
          type="button"
          disabled={generating}
          onClick={handleGenerateGame}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-700 whitespace-nowrap shrink-0"
        >
          {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
          {generating ? 'جارٍ التوليد...' : 'توليد / تعديل اللعبة'}
        </button>
      </div>

      {error && (
        <div className="border-b border-red-200 bg-red-50 px-5 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Stage or Code Editor */}
      {tab === 'play' ? (
        <div className="flex flex-1 flex-col items-center justify-center bg-[#0B1220] p-4">
          <div className="h-full min-h-[460px] w-full max-w-4xl overflow-hidden rounded-xl border border-slate-800 bg-[#0B1220] shadow-lg">
            <iframe
              key={reloadKey}
              title="تشغيل اللعبة"
              srcDoc={data.code}
              sandbox="allow-scripts allow-pointer-lock"
              className="h-full w-full border-0"
            />
          </div>
          <p className="mt-2.5 text-xs text-slate-400">
            التحكم بالأسهم / WASD أو بتحريك الفأرة واللمس داخل مساحة اللعبة.
          </p>
        </div>
      ) : (
        <div className="flex flex-1 min-h-0 flex-col bg-[#0F172A]">
          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2 text-xs text-slate-400">
            <span className="font-mono">game.html</span>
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
      )}
    </div>
  );
}
