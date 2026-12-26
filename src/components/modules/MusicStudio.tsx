import { useEffect, useRef, useState } from 'react';
import { Download, Loader2, Play, Square, Trash2, Wand2 } from 'lucide-react';
import { MusicData, WorkspaceProject } from '../../types/workspace';
import { aiClient } from '../../services/aiClient';
import { STUDIO_ASSETS } from '../../data/assets';
import { AppImage } from '../AppImage';

interface MusicStudioProps {
  project: WorkspaceProject;
  onChange: (data: MusicData) => void;
  onRename: (title: string) => void;
}

const SCALES: Record<MusicData['scale'], number[]> = {
  minor: [220, 246.94, 261.63, 293.66, 329.63, 349.23, 392.0, 440],
  major: [261.63, 293.66, 329.63, 349.23, 392.0, 440, 493.88, 523.25],
  hijaz: [220, 233.08, 277.18, 293.66, 329.63, 349.23, 415.3, 440],
  pentatonic: [261.63, 293.66, 329.63, 392.0, 440, 523.25, 587.33, 659.25],
};

function encodeWav(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const format = 1;
  const bitDepth = 16;
  const length = buffer.length * numChannels * 2 + 44;
  const arrayBuffer = new ArrayBuffer(length);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, length - 8, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, format, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, (sampleRate * numChannels * bitDepth) / 8, true);
  view.setUint16(32, (numChannels * bitDepth) / 8, true);
  view.setUint16(34, bitDepth, true);
  writeStr(36, 'data');
  view.setUint32(40, buffer.length * numChannels * 2, true);

  let offset = 44;
  for (let i = 0; i < buffer.length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

function scheduleStep(
  ctx: BaseAudioContext,
  time: number,
  step: number,
  data: MusicData
) {
  const scaleFreqs = SCALES[data.scale] || SCALES.minor;

  // Kick
  if (data.kick[step]) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.16);
    gain.gain.setValueAtTime(0.6, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);
    osc.connect(gain).connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.24);
  }

  // Snare (short bandpass noise + tone)
  if (data.snare[step]) {
    const bufferSize = ctx.sampleRate * 0.12;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const out = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) out[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1100;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.26, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
    noise.connect(filter).connect(gain).connect(ctx.destination);
    noise.start(time);
  }

  // Hi-Hat
  if (data.hat[step]) {
    const bufferSize = ctx.sampleRate * 0.05;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const out = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) out[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6000;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.11, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
    noise.connect(filter).connect(gain).connect(ctx.destination);
    noise.start(time);
  }

  // Melody Synth
  const mNote = data.melody[step];
  if (typeof mNote === 'number' && mNote >= 0) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(scaleFreqs[mNote % scaleFreqs.length], time);
    gain.gain.setValueAtTime(0.2, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.24);
    osc.connect(gain).connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.26);
  }

  // Bass
  const bNote = data.bass[step];
  if (typeof bNote === 'number' && bNote >= 0) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 380;
    osc.frequency.setValueAtTime(scaleFreqs[bNote % scaleFreqs.length] / 2, time);
    gain.gain.setValueAtTime(0.22, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.3);
    osc.connect(filter).connect(gain).connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.32);
  }
}

export function MusicStudio({ project, onChange, onRename }: MusicStudioProps) {
  const data = project.musicData!;
  const [playing, setPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState(-1);
  const [composing, setComposing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const audioCtxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const dataRef = useRef(data);
  dataRef.current = data;

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      audioCtxRef.current?.close().catch(() => {});
    };
  }, []);

  const togglePlay = () => {
    if (playing) {
      if (timerRef.current) window.clearInterval(timerRef.current);
      setPlaying(false);
      setCurrentStep(-1);
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') ctx.resume();

    let step = 0;
    const stepMs = (60 / Math.max(60, data.bpm) / 4) * 1000;
    setPlaying(true);

    const tick = () => {
      scheduleStep(ctx, ctx.currentTime + 0.01, step, dataRef.current);
      setCurrentStep(step);
      step = (step + 1) % 16;
    };
    tick();
    timerRef.current = window.setInterval(tick, stepMs);
  };

  // Restart interval when BPM changes during playback
  useEffect(() => {
    if (!playing || !audioCtxRef.current) return;
    if (timerRef.current) window.clearInterval(timerRef.current);
    const ctx = audioCtxRef.current;
    let step = Math.max(0, currentStep);
    const stepMs = (60 / Math.max(60, data.bpm) / 4) * 1000;
    timerRef.current = window.setInterval(() => {
      scheduleStep(ctx, ctx.currentTime + 0.01, step, dataRef.current);
      setCurrentStep(step);
      step = (step + 1) % 16;
    }, stepMs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.bpm]);

  const toggleDrumStep = (track: 'kick' | 'snare' | 'hat', idx: number) => {
    const next = [...data[track]];
    next[idx] = next[idx] ? 0 : 1;
    onChange({ ...data, [track]: next });
  };

  const cycleNoteStep = (track: 'melody' | 'bass', idx: number) => {
    const next = [...data[track]];
    const curr = next[idx];
    next[idx] = curr >= 6 ? -1 : curr < 0 ? 0 : curr + 1;
    onChange({ ...data, [track]: next });
  };

  const handleClearPattern = () => {
    const zeros = Array(16).fill(0);
    const rests = Array(16).fill(-1);
    onChange({ ...data, kick: zeros, snare: zeros, hat: zeros, melody: rests, bass: rests });
  };

  const handleAiCompose = async () => {
    if (!data.prompt.trim()) return;
    setError('');
    setComposing(true);
    try {
      const song = await aiClient.musicCompose({
        prompt: data.prompt,
        genre: data.genre,
        bpm: data.bpm,
      });
      onRename(song.title || project.title);
      onChange({
        ...data,
        bpm: Math.min(180, Math.max(65, song.bpm || data.bpm)),
        scale: song.scale || data.scale,
        chords: Array.isArray(song.chords) && song.chords.length > 0 ? song.chords : data.chords,
        lyrics: song.lyrics || data.lyrics,
        kick: song.kick?.length === 16 ? song.kick : data.kick,
        snare: song.snare?.length === 16 ? song.snare : data.snare,
        hat: song.hat?.length === 16 ? song.hat : data.hat,
        melody: song.melody?.length === 16 ? song.melody : data.melody,
        bass: song.bass?.length === 16 ? song.bass : data.bass,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تأليف المقطوعة.');
    } finally {
      setComposing(false);
    }
  };

  const handleExportWav = async () => {
    setExporting(true);
    try {
      const stepDur = 60 / Math.max(60, data.bpm) / 4;
      const loops = 2;
      const totalSec = stepDur * 16 * loops + 0.5;
      const sampleRate = 44100;
      const offline = new OfflineAudioContext(1, Math.ceil(sampleRate * totalSec), sampleRate);
      for (let l = 0; l < loops; l++) {
        for (let s = 0; s < 16; s++) {
          scheduleStep(offline, (l * 16 + s) * stepDur, s, data);
        }
      }
      const rendered = await offline.startRendering();
      const wavBlob = encodeWav(rendered);
      const url = URL.createObjectURL(wavBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${project.title || 'song'}.wav`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تصدير الملف الصوتي.');
    } finally {
      setExporting(false);
    }
  };

  const NOTE_LABELS = ['دو', 'ري', 'مي', 'فا', 'صول', 'لا', 'سي', 'دو+'];

  return (
    <div className="flex h-full flex-col">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3 dark:border-slate-800 dark:bg-[#121826]">
        <input
          type="text"
          value={project.title}
          onChange={(e) => onRename(e.target.value)}
          aria-label="عنوان الأغنية"
          className="font-display min-w-[160px] max-w-sm rounded-md bg-transparent px-1.5 py-1 text-sm font-semibold text-slate-900 hover:bg-slate-100 focus:bg-slate-100 focus:outline-none dark:text-slate-100 dark:hover:bg-slate-800"
        />

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={togglePlay}
            className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            {playing ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? 'إيقاف' : 'تشغيل الإيقاع'}
          </button>
          <button
            type="button"
            onClick={handleClearPattern}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 whitespace-nowrap shrink-0"
          >
            <Trash2 className="h-3.5 w-3.5" />
            مسح النمط
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={handleExportWav}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            تصدير WAV
          </button>
        </div>
      </div>

      {error && (
        <div className="border-b border-red-200 bg-red-50 px-5 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="grid flex-1 min-h-0 overflow-y-auto lg:grid-cols-[1fr_340px]">
        {/* Sequencer & Controls */}
        <div className="space-y-6 p-6">
          {/* Header artwork + AI compose */}
          <div className="grid gap-5 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-[112px_1fr] dark:border-slate-800 dark:bg-[#121826]">
            <AppImage
              src={STUDIO_ASSETS.musicCover}
              alt="غلاف المقطوعة"
              className="h-28 w-28 rounded-lg object-cover"
            />
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  تأليف الكلمات واللحن بالذكاء الاصطناعي
                </span>
                <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  <span>{data.bpm} BPM</span>
                  <span aria-hidden="true">·</span>
                  <span>{data.chords.join(' - ')}</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={data.prompt}
                  onChange={(e) => onChange({ ...data, prompt: e.target.value })}
                  placeholder="مثال: أغنية تفاؤل عن الصباح بأسلوب بوب عربي هادئ..."
                  className="min-w-[180px] flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  disabled={composing}
                  onClick={handleAiCompose}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  {composing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
                  {composing ? 'جارٍ التأليف...' : 'تأليف'}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                  <span>السرعة</span>
                  <input
                    type="range"
                    min={65}
                    max={175}
                    value={data.bpm}
                    onChange={(e) => onChange({ ...data, bpm: Number(e.target.value) })}
                    className="w-28 accent-blue-600"
                  />
                  <span className="font-mono tabular-nums">{data.bpm}</span>
                </label>
                <select
                  value={data.scale}
                  onChange={(e) => onChange({ ...data, scale: e.target.value as MusicData['scale'] })}
                  aria-label="المقام الموسيقي"
                  className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <option value="minor">مقام نهاوند / Minor</option>
                  <option value="major">مقام عجم / Major</option>
                  <option value="hijaz">مقام حجاز / Hijaz</option>
                  <option value="pentatonic">خماسي / Pentatonic</option>
                </select>
              </div>
            </div>
          </div>

          {/* 16-Step Sequencer Grid */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121826]">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                موزع الإيقاع واللحن (16 خطوة)
              </h3>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                انقر لتفعيل الإيقاع أو تغيير النغمة
              </span>
            </div>

            <div className="min-w-[640px] space-y-2" dir="ltr">
              {(['kick', 'snare', 'hat'] as const).map((track) => {
                const label = track === 'kick' ? 'Kick' : track === 'snare' ? 'Snare' : 'Hi-Hat';
                return (
                  <div key={track} className="grid grid-cols-[64px_repeat(16,1fr)] items-center gap-1.5">
                    <span className="font-mono text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {label}
                    </span>
                    {data[track].map((val, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => toggleDrumStep(track, idx)}
                        className={`h-8 rounded-md border text-[10px] transition-colors ${
                          val
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : idx % 4 === 0
                              ? 'border-slate-300 bg-slate-100 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800'
                              : 'border-slate-200 bg-slate-50 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900'
                        } ${currentStep === idx ? 'ring-2 ring-amber-500 ring-offset-1 dark:ring-offset-[#121826]' : ''}`}
                      />
                    ))}
                  </div>
                );
              })}

              {(['melody', 'bass'] as const).map((track) => {
                const label = track === 'melody' ? 'Melody' : 'Bass';
                return (
                  <div key={track} className="grid grid-cols-[64px_repeat(16,1fr)] items-center gap-1.5">
                    <span className="font-mono text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {label}
                    </span>
                    {data[track].map((val, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => cycleNoteStep(track, idx)}
                        className={`h-8 rounded-md border text-[10px] font-medium transition-colors ${
                          val >= 0
                            ? track === 'melody'
                              ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-200 dark:bg-slate-200 dark:text-slate-900'
                              : 'border-slate-600 bg-slate-600 text-white dark:border-slate-400 dark:bg-slate-400 dark:text-slate-950'
                            : 'border-slate-200 bg-slate-50 text-slate-400 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900'
                        } ${currentStep === idx ? 'ring-2 ring-amber-500 ring-offset-1 dark:ring-offset-[#121826]' : ''}`}
                      >
                        {val >= 0 ? NOTE_LABELS[val % NOTE_LABELS.length] : '·'}
                      </button>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Lyrics Panel */}
        <div className="flex flex-col border-r border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0F1522]">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              كلمات الأغنية
            </h3>
            <span className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
              {data.lyrics.trim() ? data.lyrics.trim().split('\n').length : 0} سطر
            </span>
          </div>
          <textarea
            value={data.lyrics}
            onChange={(e) => onChange({ ...data, lyrics: e.target.value })}
            placeholder="اكتب كلمات الأغنية أو اضغط تأليف لإنشاء الكلمات مع اللحن..."
            className="w-full flex-1 min-h-[280px] resize-none rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-8 text-slate-800 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
      </div>
    </div>
  );
}
