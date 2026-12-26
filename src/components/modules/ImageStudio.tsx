import { useEffect, useRef, useState } from 'react';
import {
  Circle,
  Download,
  Eraser,
  Loader2,
  Minus,
  Pencil,
  RotateCcw,
  Square,
  Type,
  Upload,
  Wand2,
} from 'lucide-react';
import { ImageData, WorkspaceProject } from '../../types/workspace';
import { aiClient } from '../../services/aiClient';
import { STUDIO_ASSETS } from '../../data/assets';

interface ImageStudioProps {
  project: WorkspaceProject;
  onChange: (data: ImageData) => void;
  onRename: (title: string) => void;
}

type ToolType = 'brush' | 'eraser' | 'rect' | 'circle' | 'line' | 'text';

const PALETTE_SWATCHES = ['#0F172A', '#2563EB', '#DC2626', '#16A34A', '#D97706', '#FFFFFF'];

export function ImageStudio({ project, onChange, onRename }: ImageStudioProps) {
  const data = project.imageData!;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const [tool, setTool] = useState<ToolType>('brush');
  const [color, setColor] = useState('#2563EB');
  const [brushSize, setBrushSize] = useState(5);
  const [stampText, setStampText] = useState('مدار');
  const [drawing, setDrawing] = useState(false);
  const [startPt, setStartPt] = useState<{ x: number; y: number } | null>(null);
  const [snapshot, setSnapshot] = useState<ImageData | null>(null);
  const historyRef = useRef<string[]>([]);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const dims =
    data.aspect === '16:9'
      ? { w: 960, h: 540 }
      : data.aspect === '1:1'
        ? { w: 720, h: 720 }
        : { w: 880, h: 660 };

  const filterCss = `brightness(${data.brightness}%) contrast(${data.contrast}%) saturate(${data.saturation}%) grayscale(${data.grayscale}%) sepia(${data.sepia}%)`;

  const paintBaseImage = (src: string, isSvgText = false) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      bgImgRef.current = img;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const scale = Math.max(canvas.width / img.width, canvas.height / img.height);
      const nw = img.width * scale;
      const nh = img.height * scale;
      ctx.drawImage(img, (canvas.width - nw) / 2, (canvas.height - nh) / 2, nw, nh);
      historyRef.current = [canvas.toDataURL('image/png')];
    };
    if (isSvgText) {
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(src)}`;
    } else {
      img.src = src;
    }
  };

  useEffect(() => {
    if (data.lastSvg) {
      paintBaseImage(data.lastSvg, true);
    } else if (data.backgroundUrl) {
      paintBaseImage(data.backgroundUrl, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id, data.aspect]);

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const pushHistory = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    historyRef.current.push(canvas.toDataURL('image/png'));
    if (historyRef.current.length > 20) historyRef.current.shift();
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    if (!canvas || historyRef.current.length <= 1) return;
    historyRef.current.pop();
    const prev = historyRef.current[historyRef.current.length - 1];
    const img = new Image();
    img.onload = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
    };
    img.src = prev;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pt = getCoords(e);

    if (tool === 'text') {
      ctx.fillStyle = color;
      ctx.font = `700 ${Math.max(18, brushSize * 6)}px "Alexandria", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(stampText || 'مدار', pt.x, pt.y);
      pushHistory();
      return;
    }

    canvas.setPointerCapture(e.pointerId);
    setDrawing(true);
    setStartPt(pt);

    if (tool === 'brush' || tool === 'eraser') {
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      ctx.strokeStyle = tool === 'eraser' ? '#ffffff' : color;
      ctx.lineWidth = tool === 'eraser' ? brushSize * 2.5 : brushSize;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    } else {
      // Save canvas pixels for live shape preview
      setSnapshot(null);
      const dataUrl = canvas.toDataURL('image/png');
      const img = new Image();
      img.onload = () => {
        bgImgRef.current = img;
      };
      img.src = dataUrl;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing || !startPt) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pt = getCoords(e);

    if (tool === 'brush' || tool === 'eraser') {
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    } else if (bgImgRef.current) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bgImgRef.current, 0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = color;
      ctx.lineWidth = brushSize;
      ctx.beginPath();
      if (tool === 'rect') {
        ctx.strokeRect(startPt.x, startPt.y, pt.x - startPt.x, pt.y - startPt.y);
      } else if (tool === 'circle') {
        const r = Math.hypot(pt.x - startPt.x, pt.y - startPt.y);
        ctx.arc(startPt.x, startPt.y, r, 0, Math.PI * 2);
        ctx.stroke();
      } else if (tool === 'line') {
        ctx.moveTo(startPt.x, startPt.y);
        ctx.lineTo(pt.x, pt.y);
        ctx.stroke();
      }
    }
  };

  const handlePointerUp = () => {
    if (!drawing) return;
    setDrawing(false);
    setStartPt(null);
    pushHistory();
  };

  const handleGenerateAi = async () => {
    if (!data.prompt.trim()) {
      setError('اكتب وصفاً للصورة أو التصميم الذي تريد توليده.');
      return;
    }
    setError('');
    setGenerating(true);
    try {
      const res = await aiClient.imageSvg({
        prompt: data.prompt,
        style: data.style,
        aspect: data.aspect,
      });
      onChange({
        ...data,
        lastSvg: res.svg,
        palette: res.palette.length > 0 ? res.palette : data.palette,
      });
      paintBaseImage(res.svg, true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر توليد التصميم.');
    } finally {
      setGenerating(false);
    }
  };

  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result);
      onChange({ ...data, lastSvg: '', backgroundUrl: url });
      paintBaseImage(url, false);
    };
    reader.readAsDataURL(file);
  };

  const handleExportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height;
    const octx = out.getContext('2d');
    if (!octx) return;
    octx.filter = filterCss;
    octx.drawImage(canvas, 0, 0);
    const a = document.createElement('a');
    a.href = out.toDataURL('image/png');
    a.download = `${project.title || 'design'}.png`;
    a.click();
  };

  const handleResetFilters = () => {
    onChange({
      ...data,
      brightness: 100,
      contrast: 100,
      saturation: 100,
      grayscale: 0,
      sepia: 0,
    });
  };

  void snapshot;

  return (
    <div className="flex h-full flex-col">
      {/* Top toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3 dark:border-slate-800 dark:bg-[#121826]">
        <input
          type="text"
          value={project.title}
          onChange={(e) => onRename(e.target.value)}
          aria-label="عنوان التصميم"
          className="font-display min-w-[160px] max-w-sm rounded-md bg-transparent px-1.5 py-1 text-sm font-semibold text-slate-900 hover:bg-slate-100 focus:bg-slate-100 focus:outline-none dark:text-slate-100 dark:hover:bg-slate-800"
        />

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleUndo}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            تراجع
          </button>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0">
            <Upload className="h-3.5 w-3.5" />
            رفع صورة
            <input type="file" accept="image/*" onChange={handleUploadImage} className="hidden" />
          </label>
          <button
            type="button"
            onClick={handleExportPng}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            تصدير PNG
          </button>
        </div>
      </div>

      <div className="grid flex-1 min-h-0 lg:grid-cols-[310px_1fr]">
        {/* Controls Sidebar */}
        <div className="space-y-5 overflow-y-auto border-l border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0F1522]">
          {/* AI Generation */}
          <div className="space-y-2.5">
            <label className="block text-xs font-semibold text-slate-900 dark:text-slate-100">
              توليد تكوين بصري بالذكاء الاصطناعي
            </label>
            <textarea
              rows={3}
              value={data.prompt}
              onChange={(e) => onChange({ ...data, prompt: e.target.value })}
              placeholder="مثال: منظر معماري هادئ لجسر فوق البحر عند الغروب بتدرجات أزرق ورمادي..."
              className="w-full rounded-lg border border-slate-300 bg-slate-50 p-2.5 text-xs leading-relaxed text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={data.style}
                onChange={(e) => onChange({ ...data, style: e.target.value })}
                aria-label="النمط البصري"
                className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="minimal_editorial">بسيط تحريري</option>
                <option value="geometric_bauhaus">هندسي حديث</option>
                <option value="architectural_landscape">مشهد معماري</option>
                <option value="abstract_gradient">تجريدي متدرج</option>
              </select>
              <select
                value={data.aspect}
                onChange={(e) =>
                  onChange({ ...data, aspect: e.target.value as '4:3' | '16:9' | '1:1' })
                }
                aria-label="الأبعاد"
                className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="4:3">4:3 قياسي</option>
                <option value="16:9">16:9 عريض</option>
                <option value="1:1">1:1 مربع</option>
              </select>
            </div>
            <button
              type="button"
              disabled={generating}
              onClick={handleGenerateAi}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-700"
            >
              {generating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Wand2 className="h-4 w-4" />
              )}
              {generating ? 'جارٍ التصميم...' : 'توليد رسم متجهي للوحة'}
            </button>
            {error && (
              <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
            )}
          </div>

          {/* Drawing Tools */}
          <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              أدوات الرسم المباشر
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'brush', label: 'فرشاة', icon: Pencil },
                { id: 'eraser', label: 'ممحاة', icon: Eraser },
                { id: 'rect', label: 'مستطيل', icon: Square },
                { id: 'circle', label: 'دائرة', icon: Circle },
                { id: 'line', label: 'خط', icon: Minus },
                { id: 'text', label: 'نص', icon: Type },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTool(t.id as ToolType)}
                    className={`flex items-center justify-center gap-1 rounded-md border px-2 py-2 text-[11px] font-medium transition-colors ${
                      tool === t.id
                        ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            {tool === 'text' && (
              <input
                type="text"
                value={stampText}
                onChange={(e) => setStampText(e.target.value)}
                placeholder="النص المراد إضافته بالنقر"
                className="w-full rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            )}

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {PALETTE_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`لون ${hex}`}
                    onClick={() => setColor(hex)}
                    className={`h-6 w-6 rounded-full border ${
                      color === hex ? 'ring-2 ring-blue-600 ring-offset-1' : 'border-slate-300 dark:border-slate-600'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                aria-label="اختيار لون مخصص"
                className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs text-slate-500 tabular-nums dark:text-slate-400">
                <span>حجم الأداة</span>
                <span>{brushSize} px</span>
              </div>
              <input
                type="range"
                min={1}
                max={24}
                value={brushSize}
                onChange={(e) => setBrushSize(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
            </div>
          </div>

          {/* Color Adjustments */}
          <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                تعديلات الإضاءة والألوان
              </span>
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-[11px] text-blue-600 hover:underline dark:text-blue-400"
              >
                إعادة الضبط
              </button>
            </div>
            {[
              { key: 'brightness', label: 'السطوع', min: 40, max: 180 },
              { key: 'contrast', label: 'التباين', min: 40, max: 180 },
              { key: 'saturation', label: 'التشبع', min: 0, max: 200 },
              { key: 'grayscale', label: 'رمادي', min: 0, max: 100 },
              { key: 'sepia', label: 'دافئ (Sepia)', min: 0, max: 100 },
            ].map((f) => {
              const val = data[f.key as keyof ImageData] as number;
              return (
                <div key={f.key} className="space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                    <span>{f.label}</span>
                    <span>{val}%</span>
                  </div>
                  <input
                    type="range"
                    min={f.min}
                    max={f.max}
                    value={val}
                    onChange={(e) =>
                      onChange({ ...data, [f.key]: Number(e.target.value) })
                    }
                    className="w-full accent-blue-600"
                  />
                </div>
              );
            })}
          </div>

          {/* Quick studio templates */}
          <div className="space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              خلفيات جاهزة للبدء
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'معماري', src: STUDIO_ASSETS.imageSample },
                { label: 'ساحلي', src: STUDIO_ASSETS.videoFrame },
                { label: 'منتجات', src: STUDIO_ASSETS.webHero },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    onChange({ ...data, lastSvg: '', backgroundUrl: preset.src });
                    paintBaseImage(preset.src, false);
                  }}
                  className="overflow-hidden rounded-md border border-slate-200 transition-colors hover:border-blue-500 dark:border-slate-700"
                >
                  <img src={preset.src} alt={preset.label} className="h-12 w-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Canvas Stage */}
        <div className="flex flex-1 flex-col items-center justify-center overflow-auto bg-slate-100 p-6 dark:bg-[#0B0F17]">
          <canvas
            ref={canvasRef}
            width={dims.w}
            height={dims.h}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="max-h-[68vh] max-w-full cursor-crosshair rounded-lg border border-slate-300 bg-white shadow-sm dark:border-slate-700"
            style={{ filter: filterCss }}
          />
          <div className="mt-3 flex items-center gap-3 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            <span>
              {dims.w} × {dims.h} px
            </span>
            <span aria-hidden="true">·</span>
            <span>ارسم مباشرة أو أضف نصوصاً فوق الصورة</span>
          </div>
        </div>
      </div>
    </div>
  );
}
