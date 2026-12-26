import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  MessageSquare,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { CopilotAction, CopilotMessage, ModuleId } from '../types/workspace';
import { MODULES, MODULE_QUICK_PROMPTS } from '../data/defaults';

interface CopilotDrawerProps {
  open: boolean;
  onClose: () => void;
  activeModule: ModuleId;
  activeProjectTitle: string;
  messages: CopilotMessage[];
  loading: boolean;
  onSend: (text: string) => void;
  onApplyAction: (messageId: string, action: CopilotAction) => void;
  onClearHistory: () => void;
}

export function CopilotDrawer({
  open,
  onClose,
  activeModule,
  activeProjectTitle,
  messages,
  loading,
  onSend,
  onApplyAction,
  onClearHistory,
}: CopilotDrawerProps) {
  const [input, setInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const moduleMeta = MODULES.find((m) => m.id === activeModule) ?? MODULES[0];
  const quickPrompts = MODULE_QUICK_PROMPTS[activeModule] ?? MODULE_QUICK_PROMPTS.dashboard;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, loading, open]);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 120);
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = input.trim();
    if (!text || loading) return;
    setInput('');
    onSend(text);
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <aside
      aria-label="المساعد الذكي المركزي"
      className="fixed inset-y-0 left-0 z-40 flex w-full max-w-[380px] flex-col border-r border-slate-200 bg-white shadow-xl lg:static lg:z-auto lg:w-[360px] lg:shadow-none dark:border-slate-800 dark:bg-[#0F1522]"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
            <h2 className="font-display truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
              مساعد مدار
            </h2>
          </div>
          <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
            {moduleMeta.shortLabel}
            {activeProjectTitle ? ` · ${activeProjectTitle}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              title="مسح المحادثة"
              className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            title="إغلاق المساعد"
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Messages area */}
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {messages.length === 0 ? (
          <div className="space-y-5 pt-2">
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                كيف أساعدك الآن؟
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                أقرأ سياق {moduleMeta.label} تلقائياً ويمكنني صياغة النصوص، اقتراح أوصاف الصور،
                تحسين الأكواد، كتابة كلمات الأغاني، أو تقديم خطة مونتاج فورية.
              </p>
            </div>
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                اقتراحات سريعة لهذه الوحدة
              </div>
              <div className="space-y-2">
                {quickPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => onSend(prompt)}
                    className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-right text-xs text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50/60 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:border-blue-700 dark:hover:bg-blue-950/40 dark:hover:text-slate-100"
                  >
                    <span className="leading-snug">{prompt}</span>
                    <ArrowLeft className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`space-y-2 ${msg.role === 'user' ? 'flex flex-col items-start' : ''}`}
            >
              <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <span>{msg.role === 'user' ? 'أنت' : 'مساعد مدار'}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {new Date(msg.timestamp).toLocaleTimeString('ar-SA', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
              <div
                className={`w-full rounded-lg px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : msg.isError
                      ? 'border border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300'
                      : 'border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-200'
                }`}
              >
                {msg.content}
              </div>

              {msg.role === 'assistant' && !msg.isError && (
                <div className="flex flex-wrap items-center gap-2">
                  {msg.suggestedAction && (
                    <button
                      type="button"
                      disabled={msg.applied}
                      onClick={() => onApplyAction(msg.id, msg.suggestedAction!)}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        msg.applied
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : 'bg-blue-600 text-white hover:bg-blue-700'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      {msg.applied ? 'تم التطبيق' : msg.suggestedAction.label}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleCopy(msg.id, msg.suggestedAction?.payload || msg.content)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    {copiedId === msg.id ? (
                      <>
                        <Check className="h-3 w-3" />
                        تم النسخ
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        نسخ
                      </>
                    )}
                  </button>
                </div>
              )}

              {msg.role === 'assistant' && msg.quickFollowups && msg.quickFollowups.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {msg.quickFollowups.map((follow) => (
                    <button
                      key={follow}
                      type="button"
                      disabled={loading}
                      onClick={() => onSend(follow)}
                      className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-600 transition-colors hover:border-blue-300 hover:text-blue-700 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400 dark:hover:border-blue-700 dark:hover:text-blue-300"
                    >
                      {follow}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))
        )}

        {loading && (
          <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
            <div className="h-2.5 w-2/3 animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
            <div className="h-2.5 w-full animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
            <div className="h-2.5 w-4/5 animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Quick context suggestions strip when chat already has messages */}
      {messages.length > 0 && (
        <div className="flex gap-1.5 overflow-x-auto border-t border-slate-100 px-3 py-2 dark:border-slate-800/80">
          {quickPrompts.slice(0, 2).map((q) => (
            <button
              key={q}
              type="button"
              disabled={loading}
              onClick={() => onSend(q)}
              className="whitespace-nowrap shrink-0 rounded-md bg-slate-100 px-2.5 py-1 text-[11px] text-slate-600 transition-colors hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Input form */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-slate-200 p-3 dark:border-slate-800"
      >
        <div className="flex items-end gap-2 rounded-lg border border-slate-300 bg-white p-2 focus-within:border-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:focus-within:border-blue-500">
          <textarea
            ref={inputRef}
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            placeholder={`اسأل عن ${moduleMeta.shortLabel} أو اطلب تعديلاً فورياً...`}
            className="w-full resize-none bg-transparent text-xs leading-relaxed text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            aria-label="إرسال"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-blue-600 text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300 dark:disabled:bg-slate-700"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500">
          <span>Enter للإرسال · Shift+Enter لسطر جديد</span>
          <span className="font-mono">Ctrl+K</span>
        </div>
      </form>
    </aside>
  );
}
