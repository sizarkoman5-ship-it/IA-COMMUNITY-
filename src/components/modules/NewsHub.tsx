import { useCallback, useEffect, useState } from 'react';
import {
  ExternalLink,
  FilePlus2,
  Loader2,
  MessageSquare,
  RefreshCw,
  Search,
} from 'lucide-react';
import {
  GroundedSource,
  NewsArticle,
  NewsCategoryId,
} from '../../types/workspace';
import { aiClient } from '../../services/aiClient';
import { STUDIO_ASSETS } from '../../data/assets';
import { AppImage } from '../AppImage';

interface NewsHubProps {
  onSaveAsDoc: (title: string, content: string) => void;
  onAskCopilot: (prompt: string) => void;
  onContextUpdate?: (summary: string) => void;
}

interface CachedNewsPayload {
  briefing: string;
  articles: NewsArticle[];
  sources: GroundedSource[];
  updatedAt: string;
}

const CATEGORIES: Array<{ id: NewsCategoryId; label: string }> = [
  { id: 'all', label: 'الكل' },
  { id: 'politics', label: 'السياسة' },
  { id: 'sports', label: 'كرة القدم والرياضة' },
  { id: 'world', label: 'العالم' },
  { id: 'culture', label: 'الثقافة والفنون' },
  { id: 'religion', label: 'الشؤون الدينية' },
  { id: 'economy', label: 'الاقتصاد' },
  { id: 'tech', label: 'التقنية' },
  { id: 'health', label: 'الصحة' },
  { id: 'science', label: 'العلوم' },
];

export function NewsHub({ onSaveAsDoc, onAskCopilot, onContextUpdate }: NewsHubProps) {
  const [category, setCategory] = useState<NewsCategoryId>('all');
  const [queryInput, setQueryInput] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [cache, setCache] = useState<Record<string, CachedNewsPayload>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const cacheKey = `${category}::${activeQuery}`;
  const current = cache[cacheKey];

  const loadNews = useCallback(
    async (cat: NewsCategoryId, q: string, force = false) => {
      const key = `${cat}::${q}`;
      if (!force && cache[key]) {
        onContextUpdate?.(
          `تغطية الأخبار الحالية (${CATEGORIES.find((c) => c.id === cat)?.label || ''}): ${cache[key].articles
            .slice(0, 3)
            .map((a) => a.title)
            .join(' | ')}`
        );
        return;
      }
      setError('');
      setLoading(true);
      try {
        const res = await aiClient.news({ category: cat, query: q || undefined });
        setCache((prev) => ({ ...prev, [key]: res }));
        onContextUpdate?.(
          `تغطية الأخبار الحالية (${CATEGORIES.find((c) => c.id === cat)?.label || ''}): ${res.articles
            .slice(0, 3)
            .map((a) => a.title)
            .join(' | ')}`
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : 'تعذر جلب آخر الأخبار حالياً.');
      } finally {
        setLoading(false);
      }
    },
    [cache, onContextUpdate]
  );

  useEffect(() => {
    loadNews(category, activeQuery, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, activeQuery]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = queryInput.trim();
    if (cleaned === activeQuery) {
      loadNews(category, cleaned, true);
    } else {
      setActiveQuery(cleaned);
    }
  };

  const leadArticle = current?.articles?.[0];
  const restArticles = current?.articles?.slice(1) ?? [];
  const heroPhoto =
    category === 'sports' ? STUDIO_ASSETS.newsFootball : STUDIO_ASSETS.newsLeadGlobal;

  const handleSaveArticle = (article: NewsArticle) => {
    const body = `# ${article.title}\n\n${article.category} · ${article.region} · ${article.publishedHint} · ${article.sourceName}\n\n## الملخص\n${article.summary}\n\n## الخلاصة\n${article.keyPoint}`;
    onSaveAsDoc(article.title, body);
  };

  return (
    <div className="mx-auto max-w-[1200px] space-y-6 p-6 lg:p-8">
      {/* Header & Search */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            غرفة الأخبار الحصرية والشاملة
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            متابعة مباشرة وموثّقة بالمصادر في السياسة، كرة القدم، العالم، الثقافة، الشؤون الدينية وكافة التخصصات.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={handleSearch} className="flex items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="ابحث عن خبر أو موضوع محدد..."
                className="w-56 rounded-lg border border-slate-300 bg-white py-2 pr-9 pl-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#121826] dark:text-slate-100"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              بحث مباشر
            </button>
          </form>
          <button
            type="button"
            disabled={loading}
            onClick={() => loadNews(category, activeQuery, true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-[#121826] dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            تحديث
          </button>
        </div>
      </div>

      {/* Category Switcher (functional segmented tabs) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setCategory(cat.id);
                setActiveQuery('');
                setQueryInput('');
              }}
              className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-slate-900 text-white dark:bg-blue-600 dark:text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-400 dark:border-slate-800 dark:bg-[#121826] dark:text-slate-300 dark:hover:border-slate-600'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Loading skeleton */}
      {loading && !current && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-[#121826]">
            <div className="h-4 w-1/3 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-7 w-4/5 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-3.5 w-full animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-3.5 w-5/6 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            <div className="flex items-center gap-2 pt-3 text-xs text-slate-500">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
              جارٍ جلب أحدث الأخبار الموثقة عبر البحث المباشر...
            </div>
          </div>
          <div className="h-56 animate-pulse rounded-xl bg-slate-200 lg:col-span-5 dark:bg-slate-800" />
        </div>
      )}

      {/* Lead Story Split */}
      {leadArticle && (
        <section className="grid items-stretch gap-6 lg:grid-cols-12">
          <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-[#121826]">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-blue-600 dark:text-blue-400">
                  {leadArticle.category}
                </span>
                <span aria-hidden="true">·</span>
                <span>{leadArticle.region}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{leadArticle.publishedHint}</span>
                <span aria-hidden="true">·</span>
                <span>{leadArticle.sourceName}</span>
              </div>
              <h2 className="font-display text-xl font-bold leading-snug text-slate-900 sm:text-2xl dark:text-slate-100 [text-wrap:balance]">
                {leadArticle.title}
              </h2>
              <p className="text-sm leading-7 text-slate-600 dark:text-slate-300">
                {leadArticle.summary}
              </p>
              {leadArticle.keyPoint && (
                <p className="border-t border-slate-100 pt-3 text-xs font-medium text-slate-700 dark:border-slate-800 dark:text-slate-300">
                  الخلاصة: {leadArticle.keyPoint}
                </p>
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
              <button
                type="button"
                onClick={() => handleSaveArticle(leadArticle)}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <FilePlus2 className="h-3.5 w-3.5" />
                حفظ كمستند
              </button>
              <button
                type="button"
                onClick={() =>
                  onAskCopilot(
                    `حلّل هذا الخبر باختصار وقدّم أهم تداعياته: «${leadArticle.title}»`
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                تحليل مع المساعد
              </button>
            </div>
          </article>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
            <AppImage
              src={heroPhoto}
              alt={leadArticle.title}
              className="h-56 w-full object-cover lg:h-full"
            />
          </div>
        </section>
      )}

      {/* Editorial Briefing Line */}
      {current?.briefing && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-3.5 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-[#0F1522] dark:text-slate-300">
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            موجز النشرة:{' '}
          </span>
          {current.briefing}
          {current.updatedAt && (
            <span className="mr-2 text-xs text-slate-500 tabular-nums dark:text-slate-400">
              · آخر تحديث{' '}
              {new Date(current.updatedAt).toLocaleTimeString('ar-SA', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          )}
        </div>
      )}

      {/* Rest of Articles Grid */}
      {restArticles.length > 0 && (
        <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {restArticles.map((article, idx) => (
            <article
              key={`${article.title}-${idx}`}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-400 dark:border-slate-800 dark:bg-[#121826] dark:hover:border-slate-600"
            >
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-blue-600 dark:text-blue-400">
                    {article.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{article.region}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{article.publishedHint}</span>
                </div>
                <h3 className="font-display text-base font-semibold leading-snug text-slate-900 dark:text-slate-100">
                  {article.title}
                </h3>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {article.summary}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] dark:border-slate-800">
                <span className="truncate text-slate-500 dark:text-slate-400">
                  {article.sourceName}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleSaveArticle(article)}
                    title="حفظ كمستند"
                    className="rounded px-2 py-1 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    حفظ
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onAskCopilot(
                        `اشرح لي تفاصيل وتداعيات هذا الخبر: «${article.title}»`
                      )
                    }
                    className="rounded px-2 py-1 font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/40"
                  >
                    تحليل
                  </button>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}

      {/* Grounded Source Links */}
      {current?.sources && current.sources.length > 0 && (
        <section className="border-t border-slate-200 pt-5 dark:border-slate-800">
          <h3 className="font-display mb-3 text-xs font-semibold text-slate-600 dark:text-slate-400">
            المصادر المرجعية المعتمدة
          </h3>
          <div className="flex flex-wrap gap-2">
            {current.sources.map((src) => (
              <a
                key={src.url}
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 transition-colors hover:border-blue-400 hover:text-blue-700 dark:border-slate-800 dark:bg-[#121826] dark:text-slate-300 dark:hover:border-blue-600"
              >
                <span className="max-w-[220px] truncate">
                  {src.title || src.url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]}
                </span>
                <ExternalLink className="h-3 w-3 shrink-0" />
              </a>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
