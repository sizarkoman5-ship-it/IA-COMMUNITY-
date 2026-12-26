import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Download,
  Loader2,
  Pause,
  Play,
  Plus,
  Scissors,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import { VideoClip, VideoData, WorkspaceProject } from '../../types/workspace';
import { aiClient } from '../../services/aiClient';
import { STUDIO_ASSETS } from '../../data/assets';

interface VideoStudioProps {
  project: WorkspaceProject;
  onChange: (data: VideoData) => void;
  onRename: (title: string) => void;
}

const FILTER_MAP: Record<VideoData['filter'], { label: string; css: string }> = {
  none: { label: 'أصلي', css: 'none' },
  cinematic: { label: 'سينمائي', css: 'contrast(1.12) saturate(0.88) brightness(0.96)' },
  warm: { label: 'دافئ', css: 'sepia(0.24) saturate(1.15) contrast(1.05)' },
  cool: { label: 'بارد', css: 'hue-rotate(12deg) saturate(0.9) contrast(1.08)' },
  mono: { label: 'أبيض وأسود', css: 'grayscale(1) contrast(1.15)' },
  vivid: { label: 'حيوي', css: 'saturate(1.38) contrast(1.08)' },
};

export function VideoStudio({ project, onChange, onRename }: VideoStudioProps) {
  const data = project.videoData!;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgCacheRef = useRef<Record<string, HTMLImageElement>>({});
  const [selectedId, setSelectedId] = useState<string>(data.clips[0]?.id || '');
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [error, setError] = useState('');

  const totalDuration = useMemo(
    () =>
      Math.max(
        1,
        data.clips.reduce((acc, c) => acc + Math.max(0.5, c.trimEnd - c.trimStart), 0)
      ),
    [data.clips]
  );

  const selectedClip = data.clips.find((c) => c.id === selectedId) || data.clips[0];

  // Preload image clip sources
  useEffect(() => {
    data.clips.forEach((clip) => {
      if (clip.sourceType === 'image' && !imgCacheRef.current[clip.sourceUrl]) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = clip.sourceUrl;
        imgCacheRef.current[clip.sourceUrl] = img;
      }
    });
  }, [data.clips]);

  // Helper to locate active clip for a given timeline timestamp
  const getClipAtTime = (t: number) => {
    let cursor = 0;
    for (let i = 0; i < data.clips.length; i++) {
      const c = data.clips[i];
      const len = Math.max(0.5, c.trimEnd - c.trimStart);
      if (t <= cursor + len || i === data.clips.length - 1) {
        return { clip: c, localT: Math.max(0, t - cursor), len, index: i };
      }
      cursor += len;
    }
    return null;
  };

  // Render preview frame on Canvas
  const renderFrame = (t: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const active = getClipAtTime(t);
    if (!active) {
      ctx.restore();
      return;
    }
    const { clip, localT, len } = active;
    const progress = Math.min(1, localT / Math.max(0.5, len));
    const filterCss = FILTER_MAP[data.filter]?.css || 'none';
    ctx.filter = filterCss;

    const img = imgCacheRef.current[clip.sourceUrl];
    if (img && img.complete && img.naturalWidth > 0) {
      // Gentle Ken Burns motion
      const zoom = 1 + progress * 0.06;
      const scale = Math.max(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight) * zoom;
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      let dx = (canvas.width - dw) / 2;
      let dy = (canvas.height - dh) / 2;
      if (clip.transition === 'slide' && localT < 0.45) {
        dx += (1 - localT / 0.45) * 60;
      }
      if (clip.transition === 'fade' && localT < 0.45) {
        ctx.globalAlpha = localT / 0.45;
      }
      ctx.drawImage(img, dx, dy, dw, dh);
    }

    ctx.filter = 'none';
    ctx.globalAlpha = 1;

    // Subtle bottom contrast scrim + Arabic text overlay
    if (clip.overlayText.trim()) {
      const grad = ctx.createLinearGradient(0, canvas.height - 150, 0, canvas.height);
      grad.addColorStop(0, 'rgba(15, 23, 42, 0)');
      grad.addColorStop(1, 'rgba(15, 23, 42, 0.82)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, canvas.height - 150, canvas.width, 150);

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 32px "Alexandria", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(clip.overlayText, canvas.width / 2, canvas.height - 46);
    }

    ctx.restore();
  };

  useEffect(() => {
    renderFrame(currentTime);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTime, data]);

  // Playback loop
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= totalDuration) {
          setPlaying(false);
          return 0;
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, totalDuration]);

  const updateClip = (id: string, patch: Partial<VideoClip>) => {
    onChange({
      ...data,
      clips: data.clips.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    });
  };

  const handleAddClip = () => {
    const newClip: VideoClip = {
      id: `clip-${Date.now()}`,
      title: `مشهد ${data.clips.length + 1}`,
      sourceType: 'image',
      sourceUrl: STUDIO_ASSETS.webHero,
      overlayText: 'مشهد جديد',
      durationSec: 4,
      trimStart: 0,
      trimEnd: 4,
      transition: 'fade',
    };
    onChange({ ...data, clips: [...data.clips, newClip] });
    setSelectedId(newClip.id);
  };

  const handleSplitSelected = () => {
    if (!selectedClip) return;
    const len = selectedClip.trimEnd - selectedClip.trimStart;
    if (len < 1.5) return;
    const mid = Number((selectedClip.trimStart + len / 2).toFixed(1));
    const idx = data.clips.findIndex((c) => c.id === selectedClip.id);
    const first: VideoClip = { ...selectedClip, trimEnd: mid };
    const second: VideoClip = {
      ...selectedClip,
      id: `clip-${Date.now()}`,
      title: `${selectedClip.title} (2)`,
      trimStart: mid,
    };
    const next = [...data.clips];
    next.splice(idx, 1, first, second);
    onChange({ ...data, clips: next });
    setSelectedId(second.id);
  };

  const handleMoveClip = (id: string, dir: -1 | 1) => {
    const idx = data.clips.findIndex((c) => c.id === id);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= data.clips.length) return;
    const next = [...data.clips];
    [next[idx], next[target]] = [next[target], next[idx]];
    onChange({ ...data, clips: next });
  };

  const handleDeleteClip = (id: string) => {
    if (data.clips.length <= 1) return;
    const next = data.clips.filter((c) => c.id !== id);
    onChange({ ...data, clips: next });
    setSelectedId(next[0].id);
    setCurrentTime(0);
  };

  const handleUploadMedia = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const isImage = file.type.startsWith('image/');
    if (isImage) {
      const clip: VideoClip = {
        id: `clip-${Date.now()}`,
        title: file.name.replace(/\.[^.]+$/, ''),
        sourceType: 'image',
        sourceUrl: url,
        overlayText: '',
        durationSec: 4,
        trimStart: 0,
        trimEnd: 4,
        transition: 'fade',
      };
      onChange({ ...data, clips: [...data.clips, clip] });
      setSelectedId(clip.id);
    } else {
      setError('تم اختيار ملف فيديو. حالياً يدعم المونتاج الفوري الصور والمشاهد المتحركة والتصدير WebM.');
    }
  };

  const handleGenerateAiPlan = async () => {
    if (!data.topic.trim()) return;
    setError('');
    setAiLoading(true);
    try {
      const plan = await aiClient.videoPlan({
        topic: data.topic,
        durationSec: Math.round(totalDuration),
        mood: FILTER_MAP[data.filter].label,
      });
      const assetCycle = [
        STUDIO_ASSETS.videoFrame,
        STUDIO_ASSETS.imageSample,
        STUDIO_ASSETS.heroBanner,
        STUDIO_ASSETS.webHero,
      ];
      const nextClips: VideoClip[] =
        plan.scenes && plan.scenes.length > 0
          ? plan.scenes.map((sc, i) => ({
              id: `clip-ai-${Date.now()}-${i}`,
              title: sc.title,
              sourceType: 'image',
              sourceUrl: assetCycle[i % assetCycle.length],
              overlayText: sc.overlayText,
              durationSec: Math.max(2, sc.durationSec || 3),
              trimStart: 0,
              trimEnd: Math.max(2, sc.durationSec || 3),
              transition: i === 0 ? 'fade' : i % 2 === 0 ? 'slide' : 'fade',
            }))
          : data.clips;
      onChange({
        ...data,
        voiceover: plan.voiceover || data.voiceover,
        filter: plan.suggestedFilter || data.filter,
        clips: nextClips,
      });
      setSelectedId(nextClips[0]?.id || '');
      setCurrentTime(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إنشاء خطة المونتاج.');
    } finally {
      setAiLoading(false);
    }
  };

  // Real browser MediaRecorder WebM export
  const handleExportVideo = () => {
    const canvas = canvasRef.current;
    if (!canvas || exporting || typeof MediaRecorder === 'undefined') {
      setError('المتصفح الحالي لا يدعم التصدير المباشر بصيغة WebM.');
      return;
    }
    setError('');
    setPlaying(false);
    setExporting(true);

    const stream = canvas.captureStream(30);
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${project.title || 'video'}.webm`;
      a.click();
      URL.revokeObjectURL(url);
      setExporting(false);
      setCurrentTime(0);
    };

    recorder.start();
    let t = 0;
    const stepMs = 33;
    const interval = window.setInterval(() => {
      renderFrame(t);
      setCurrentTime(t);
      t += stepMs / 1000;
      if (t >= totalDuration) {
        window.clearInterval(interval);
        recorder.stop();
      }
    }, stepMs);
  };

  return (
    <div className="flex h-full flex-col">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3 dark:border-slate-800 dark:bg-[#121826]">
        <input
          type="text"
          value={project.title}
          onChange={(e) => onRename(e.target.value)}
          aria-label="عنوان الفيديو"
          className="font-display min-w-[160px] max-w-sm rounded-md bg-transparent px-1.5 py-1 text-sm font-semibold text-slate-900 hover:bg-slate-100 focus:bg-slate-100 focus:outline-none dark:text-slate-100 dark:hover:bg-slate-800"
        />

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {currentTime.toFixed(1)} / {totalDuration.toFixed(1)} ث
          </span>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0">
            <Upload className="h-3.5 w-3.5" />
            إضافة صورة
            <input type="file" accept="image/*" onChange={handleUploadMedia} className="hidden" />
          </label>
          <button
            type="button"
            disabled={exporting}
            onClick={handleExportVideo}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {exporting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            {exporting ? 'جارٍ التصدير...' : 'تصدير WebM'}
          </button>
        </div>
      </div>

      {error && (
        <div className="border-b border-red-200 bg-red-50 px-5 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Main split: Preview + Clip Inspector */}
      <div className="grid flex-1 min-h-0 lg:grid-cols-[1fr_320px]">
        {/* Preview Stage */}
        <div className="flex flex-col bg-slate-100 dark:bg-[#0B0F17]">
          <div className="flex flex-1 items-center justify-center p-5">
            <canvas
              ref={canvasRef}
              width={864}
              height={486}
              className="aspect-video max-h-[46vh] w-full max-w-3xl rounded-lg border border-slate-300 bg-slate-900 shadow-sm dark:border-slate-700"
            />
          </div>

          {/* Transport controls */}
          <div className="flex items-center gap-3 border-t border-slate-200 bg-white px-5 py-2.5 dark:border-slate-800 dark:bg-[#121826]">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-900 text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700"
              aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل'}
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>
            <input
              type="range"
              min={0}
              max={totalDuration}
              step={0.1}
              value={currentTime}
              onChange={(e) => {
                setPlaying(false);
                setCurrentTime(Number(e.target.value));
              }}
              className="flex-1 accent-blue-600"
              aria-label="مؤشر الوقت"
            />
            <button
              type="button"
              onClick={handleSplitSelected}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Scissors className="h-3.5 w-3.5" />
              قص المشهد
            </button>
            <button
              type="button"
              onClick={handleAddClip}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              مشهد
            </button>
          </div>

          {/* Timeline Strip */}
          <div className="overflow-x-auto border-t border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0D131F]">
            <div className="flex items-stretch gap-2.5">
              {data.clips.map((clip, idx) => {
                const len = Math.max(0.5, clip.trimEnd - clip.trimStart);
                const selected = clip.id === selectedClip?.id;
                return (
                  <div
                    key={clip.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedId(clip.id)}
                    onKeyDown={(e) => e.key === 'Enter' && setSelectedId(clip.id)}
                    style={{ minWidth: `${Math.max(150, len * 36)}px` }}
                    className={`flex cursor-pointer flex-col overflow-hidden rounded-lg border bg-white transition-colors dark:bg-[#121826] ${
                      selected
                        ? 'border-blue-600 ring-1 ring-blue-600'
                        : 'border-slate-200 hover:border-slate-400 dark:border-slate-700'
                    }`}
                  >
                    <div className="relative h-14 w-full overflow-hidden bg-slate-900">
                      <img
                        src={clip.sourceUrl}
                        alt={clip.title}
                        className="h-full w-full object-cover opacity-85"
                        style={{ filter: FILTER_MAP[data.filter].css }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-[11px]">
                      <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                        {idx + 1}. {clip.title}
                      </span>
                      <span className="shrink-0 font-mono text-slate-500 tabular-nums">
                        {len.toFixed(1)}s
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Inspector Panel */}
        <div className="space-y-5 overflow-y-auto border-r border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0F1522]">
          {/* AI Storyboard Generator */}
          <div className="space-y-2.5">
            <label className="block text-xs font-semibold text-slate-900 dark:text-slate-100">
              توليد سيناريو ومشاهد بالذكاء الاصطناعي
            </label>
            <textarea
              rows={2}
              value={data.topic}
              onChange={(e) => onChange({ ...data, topic: e.target.value })}
              placeholder="مثال: إعلان قصير لإطلاق تطبيق لإدارة الوقت..."
              className="w-full rounded-lg border border-slate-300 bg-slate-50 p-2.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              disabled={aiLoading}
              onClick={handleGenerateAiPlan}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-700"
            >
              {aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
              {aiLoading ? 'جارٍ إعداد الخطة...' : 'توليد المشاهد والتعليق'}
            </button>
          </div>

          {/* Global Color Grading */}
          <div className="space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              تأثير الألوان العام
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(Object.keys(FILTER_MAP) as Array<VideoData['filter']>).map((fk) => (
                <button
                  key={fk}
                  type="button"
                  onClick={() => onChange({ ...data, filter: fk })}
                  className={`rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                    data.filter === fk
                      ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-300'
                      : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {FILTER_MAP[fk].label}
                </button>
              ))}
            </div>
          </div>

          {/* Selected Clip Editor */}
          {selectedClip && (
            <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  إعدادات المشهد المحدد
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleMoveClip(selectedClip.id, -1)}
                    title="تقديم"
                    className="rounded p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveClip(selectedClip.id, 1)}
                    title="تأخير"
                    className="rounded p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteClip(selectedClip.id)}
                    title="حذف"
                    className="rounded p-1 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <input
                type="text"
                value={selectedClip.title}
                onChange={(e) => updateClip(selectedClip.id, { title: e.target.value })}
                placeholder="اسم المشهد"
                className="w-full rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              <input
                type="text"
                value={selectedClip.overlayText}
                onChange={(e) => updateClip(selectedClip.id, { overlayText: e.target.value })}
                placeholder="النص الظاهر على الفيديو"
                className="w-full rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />

              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                  <span>مدة المشهد</span>
                  <span>{(selectedClip.trimEnd - selectedClip.trimStart).toFixed(1)} ث</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={0.5}
                  value={Math.max(1, selectedClip.trimEnd - selectedClip.trimStart)}
                  onChange={(e) => {
                    const dur = Number(e.target.value);
                    updateClip(selectedClip.id, {
                      durationSec: dur,
                      trimStart: 0,
                      trimEnd: dur,
                    });
                  }}
                  className="w-full accent-blue-600"
                />
              </div>

              <select
                value={selectedClip.transition}
                onChange={(e) =>
                  updateClip(selectedClip.id, {
                    transition: e.target.value as VideoClip['transition'],
                  })
                }
                aria-label="الانتقال"
                className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="none">بدون انتقال</option>
                <option value="fade">تلاشي سلس (Fade)</option>
                <option value="slide">انزلاق جانبي (Slide)</option>
              </select>
            </div>
          )}

          {/* Voiceover script */}
          <div className="space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <label className="block text-xs font-semibold text-slate-900 dark:text-slate-100">
              نص التعليق الصوتي
            </label>
            <textarea
              rows={4}
              value={data.voiceover}
              onChange={(e) => onChange({ ...data, voiceover: e.target.value })}
              placeholder="اكتب نص السرد الصوتي هنا..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs leading-relaxed text-slate-800 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
