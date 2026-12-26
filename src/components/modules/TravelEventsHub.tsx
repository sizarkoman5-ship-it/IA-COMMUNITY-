import { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  ExternalLink,
  FilePlus2,
  Loader2,
  MapPin,
  MessageSquare,
  Plane,
  Search,
} from 'lucide-react';
import {
  GlobalEventItem,
  GroundedSource,
  TravelGuide,
} from '../../types/workspace';
import { aiClient } from '../../services/aiClient';
import { STUDIO_ASSETS } from '../../data/assets';
import { AppImage } from '../AppImage';

interface TravelEventsHubProps {
  onSaveAsDoc: (title: string, content: string) => void;
  onAskCopilot: (prompt: string) => void;
  onContextUpdate?: (summary: string) => void;
}

const POPULAR_DESTINATIONS = [
  'اليابان - طوكيو',
  'إيطاليا - روما وساحل أمالفي',
  'المملكة العربية السعودية - العلا',
  'المغرب - مراكش وفاس',
  'تركيا - إسطنبول',
  'سويسرا - إنترلاكن',
  'ماليزيا - كوالالمبور',
  'مصر - القاهرة والأقصر',
];

const EVENT_CITIES = [
  'أهم مدن العالم',
  'دبي',
  'الرياض',
  'لندن',
  'باريس',
  'طوكيو',
  'إسطنبول',
  'نيويورك',
  'الدوحة',
];

const EVENT_CATEGORIES = [
  { id: 'all', label: 'جميع المناسبات' },
  { id: 'cultural', label: 'ثقافية وفنية' },
  { id: 'sports', label: 'بطولات رياضية' },
  { id: 'religious', label: 'مناسبات دينية وتراثية' },
  { id: 'business', label: 'معارض ومؤتمرات' },
  { id: 'music', label: 'موسيقى وحفلات' },
];

export function TravelEventsHub({
  onSaveAsDoc,
  onAskCopilot,
  onContextUpdate,
}: TravelEventsHubProps) {
  const [mode, setMode] = useState<'trip' | 'events'>('trip');

  // Trip state
  const [destInput, setDestInput] = useState('اليابان - طوكيو');
  const [activeDest, setActiveDest] = useState('اليابان - طوكيو');
  const [durationDays, setDurationDays] = useState(5);
  const [budget, setBudget] = useState('متوسط');
  const [tripResult, setTripResult] = useState<{
    guide: TravelGuide | null;
    sources: GroundedSource[];
  } | null>(null);

  // Events state
  const [eventCityInput, setEventCityInput] = useState('أهم مدن العالم');
  const [activeEventCity, setActiveEventCity] = useState('أهم مدن العالم');
  const [eventCategory, setEventCategory] = useState('all');
  const [eventsResult, setEventsResult] = useState<{
    headline: string;
    events: GlobalEventItem[];
    sources: GroundedSource[];
  } | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchTrip = useCallback(
    async (dest: string, days: number, bgt: string) => {
      setError('');
      setLoading(true);
      try {
        const res = await aiClient.travelEvents({
          mode: 'trip',
          destination: dest,
          durationDays: days,
          budget: bgt,
        });
        setTripResult({ guide: res.guide || null, sources: res.sources || [] });
        onContextUpdate?.(`دليل رحلة إلى: ${res.guide?.destination || dest} لمدة ${days} أيام بميزانية ${bgt}`);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'تعذر تحميل دليل الرحلة.');
      } finally {
        setLoading(false);
      }
    },
    [onContextUpdate]
  );

  const fetchEvents = useCallback(
    async (city: string, cat: string) => {
      setError('');
      setLoading(true);
      try {
        const res = await aiClient.travelEvents({
          mode: 'events',
          destination: city,
          eventCategory: cat,
        });
        setEventsResult({
          headline: res.headline || '',
          events: res.events || [],
          sources: res.sources || [],
        });
        onContextUpdate?.(`مناسبات عالمية في: ${city} (${res.events?.length || 0} مناسبة)`);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'تعذر جلب المناسبات العالمية.');
      } finally {
        setLoading(false);
      }
    },
    [onContextUpdate]
  );

  useEffect(() => {
    if (mode === 'trip' && !tripResult) {
      fetchTrip(activeDest, durationDays, budget);
    } else if (mode === 'events' && !eventsResult) {
      fetchEvents(activeEventCity, eventCategory);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const handleTripSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = destInput.trim() || activeDest;
    setActiveDest(target);
    fetchTrip(target, durationDays, budget);
  };

  const handleEventsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = eventCityInput.trim() || 'أهم مدن العالم';
    setActiveEventCity(target);
    fetchEvents(target, eventCategory);
  };

  const handleSaveTrip = () => {
    if (!tripResult?.guide) return;
    const g = tripResult.guide;
    const doc = `# دليل رحلة إلى ${g.destination}\n\n${g.overview}\n\n- أفضل موسم: ${g.bestSeason}\n- الميزانية المتوقعة: ${g.estimatedBudget}\n- نصائح التأشيرة والتنقل: ${g.visaAndTips}\n\n## أبرز المعالم\n${g.highlights.map((h) => `- ${h}`).join('\n')}\n\n## أشهر الأطباق المحلية\n${g.localFood.map((f) => `- ${f}`).join('\n')}\n\n## البرنامج اليومي\n${g.itinerary.map((d) => `### اليوم ${d.day}: ${d.title}\n${d.activities.map((a) => `- ${a}`).join('\n')}`).join('\n\n')}`;
    onSaveAsDoc(`رحلة ${g.destination}`, doc);
  };

  const handleSaveEvent = (ev: GlobalEventItem) => {
    const doc = `# ${ev.title}\n\n${ev.city}، ${ev.country} · ${ev.dateRange} · ${ev.category}\nالموقع: ${ev.venue}\n\n${ev.description}`;
    onSaveAsDoc(ev.title, doc);
  };

  return (
    <div className="mx-auto max-w-[1200px] space-y-6 p-6 lg:p-8">
      {/* Header & Mode Switch */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            الرحلات والمناسبات العالمية
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            خطّط رحلتك لأي دولة حول العالم واستكشف أبرز المهرجانات والفعاليات الجارية في مدن العالم.
          </p>
        </div>

        <div className="flex items-center rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setMode('trip')}
            className={`inline-flex items-center gap-1.5 rounded-md px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              mode === 'trip'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <Plane className="h-3.5 w-3.5" />
            برامج الرحلات
          </button>
          <button
            type="button"
            onClick={() => setMode('events')}
            className={`inline-flex items-center gap-1.5 rounded-md px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              mode === 'events'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            مناسبات مدن العالم
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {/* === MODE 1: TRAVEL / TRIPS === */}
      {mode === 'trip' && (
        <div className="space-y-6">
          {/* Trip planner controls */}
          <form
            onSubmit={handleTripSubmit}
            className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 md:grid-cols-[1fr_140px_140px_auto] dark:border-slate-800 dark:bg-[#121826]"
          >
            <div className="relative">
              <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={destInput}
                onChange={(e) => setDestInput(e.target.value)}
                placeholder="أدخل اسم الدولة أو المدينة..."
                className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pr-9 pl-3 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
            <select
              value={durationDays}
              onChange={(e) => setDurationDays(Number(e.target.value))}
              aria-label="عدد الأيام"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              {[3, 4, 5, 6, 7, 10].map((d) => (
                <option key={d} value={d}>
                  {d} أيام
                </option>
              ))}
            </select>
            <select
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              aria-label="الميزانية"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="اقتصادي">اقتصادي</option>
              <option value="متوسط">متوسط</option>
              <option value="فاخر">فاخر</option>
            </select>
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-blue-600 px-5 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {loading ? 'جارٍ التخطيط...' : 'تخطيط الرحلة'}
            </button>
          </form>

          {/* Popular Destinations */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {POPULAR_DESTINATIONS.map((dest) => (
              <button
                key={dest}
                type="button"
                onClick={() => {
                  setDestInput(dest);
                  setActiveDest(dest);
                  fetchTrip(dest, durationDays, budget);
                }}
                className={`rounded-md px-3 py-1.5 text-xs transition-colors whitespace-nowrap shrink-0 ${
                  activeDest === dest
                    ? 'bg-slate-900 text-white dark:bg-blue-600'
                    : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-400 dark:border-slate-800 dark:bg-[#121826] dark:text-slate-300'
                }`}
              >
                {dest}
              </button>
            ))}
          </div>

          {/* Loading state */}
          {loading && (
            <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600 dark:border-slate-800 dark:bg-[#121826] dark:text-slate-300">
              <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
              جارٍ إعداد دليل السفر والبرنامج اليومي المحدّث إلى {destInput}...
            </div>
          )}

          {/* Trip Guide Output */}
          {tripResult?.guide && !loading && (
            <div className="space-y-6">
              <section className="grid items-stretch gap-6 lg:grid-cols-12">
                <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-[#121826]">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-xs text-blue-600 dark:text-blue-400">
                      <MapPin className="h-3.5 w-3.5" />
                      <span>دليل رحلة {durationDays} أيام · {budget}</span>
                    </div>
                    <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
                      {tripResult.guide.destination}
                    </h2>
                    <p className="text-sm leading-7 text-slate-600 dark:text-slate-300">
                      {tripResult.guide.overview}
                    </p>
                  </div>

                  <div className="mt-5 grid gap-3 border-t border-slate-100 pt-4 text-xs sm:grid-cols-2 dark:border-slate-800">
                    <div>
                      <span className="block text-slate-500 dark:text-slate-400">أفضل وقت للزيارة</span>
                      <span className="mt-0.5 block font-medium text-slate-900 dark:text-slate-100">
                        {tripResult.guide.bestSeason}
                      </span>
                    </div>
                    <div>
                      <span className="block text-slate-500 dark:text-slate-400">الميزانية التقديرية</span>
                      <span className="mt-0.5 block font-medium text-slate-900 tabular-nums dark:text-slate-100">
                        {tripResult.guide.estimatedBudget}
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleSaveTrip}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 whitespace-nowrap shrink-0"
                    >
                      <FilePlus2 className="h-3.5 w-3.5" />
                      حفظ البرنامج كمستند
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onAskCopilot(
                          `اقترح نصائح إضافية وفنادق مناسبة لرحلتي إلى ${tripResult.guide?.destination} بميزانية ${budget}`
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      استشارة المساعد
                    </button>
                  </div>
                </div>

                <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
                  <AppImage
                    src={STUDIO_ASSETS.travelDestination}
                    alt={tripResult.guide.destination}
                    className="h-56 w-full object-cover lg:h-full"
                  />
                </div>
              </section>

              {/* Highlights, Local Food & Tips */}
              <section className="grid gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121826]">
                  <h3 className="font-display mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    أبرز المعالم
                  </h3>
                  <ul className="space-y-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {tripResult.guide.highlights.map((item) => (
                      <li key={item}>· {item}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121826]">
                  <h3 className="font-display mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    تجارب الطعام المحلي
                  </h3>
                  <ul className="space-y-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {tripResult.guide.localFood.map((item) => (
                      <li key={item}>· {item}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121826]">
                  <h3 className="font-display mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    التأشيرة والتنقل
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {tripResult.guide.visaAndTips}
                  </p>
                </div>
              </section>

              {/* Day-by-Day Itinerary */}
              <section className="space-y-3">
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                  البرنامج اليومي المقترح
                </h3>
                <div className="grid gap-4 md:grid-cols-2">
                  {tripResult.guide.itinerary.map((day) => (
                    <div
                      key={day.day}
                      className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121826]"
                    >
                      <div className="mb-2 flex items-center gap-2 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                        <span className="font-semibold text-blue-600 dark:text-blue-400">
                          اليوم 0{day.day}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {day.title}
                        </span>
                      </div>
                      <ul className="space-y-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {day.activities.map((act, i) => (
                          <li key={i}>· {act}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>

              {tripResult.sources.length > 0 && (
                <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
                  {tripResult.sources.map((src) => (
                    <a
                      key={src.url}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 hover:border-blue-400 dark:border-slate-800 dark:bg-[#121826] dark:text-slate-300"
                    >
                      <span className="max-w-[200px] truncate">
                        {src.title || src.url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]}
                      </span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* === MODE 2: GLOBAL CITY EVENTS === */}
      {mode === 'events' && (
        <div className="space-y-6">
          <form
            onSubmit={handleEventsSubmit}
            className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 md:grid-cols-[1fr_200px_auto] dark:border-slate-800 dark:bg-[#121826]"
          >
            <div className="relative">
              <MapPin className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={eventCityInput}
                onChange={(e) => setEventCityInput(e.target.value)}
                placeholder="اختر مدينة أو دولة (أو اكتب أهم مدن العالم)..."
                className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pr-9 pl-3 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
            <select
              value={eventCategory}
              onChange={(e) => {
                setEventCategory(e.target.value);
                fetchEvents(activeEventCity, e.target.value);
              }}
              aria-label="نوع المناسبة"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              {EVENT_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-blue-600 px-5 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {loading ? 'جارٍ البحث...' : 'استكشاف المناسبات'}
            </button>
          </form>

          {/* City quick chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {EVENT_CITIES.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => {
                  setEventCityInput(city);
                  setActiveEventCity(city);
                  fetchEvents(city, eventCategory);
                }}
                className={`rounded-md px-3 py-1.5 text-xs transition-colors whitespace-nowrap shrink-0 ${
                  activeEventCity === city
                    ? 'bg-slate-900 text-white dark:bg-blue-600'
                    : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-400 dark:border-slate-800 dark:bg-[#121826] dark:text-slate-300'
                }`}
              >
                {city}
              </button>
            ))}
          </div>

          {loading && (
            <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600 dark:border-slate-800 dark:bg-[#121826] dark:text-slate-300">
              <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
              جارٍ جلب أبرز المناسبات والفعاليات العالمية...
            </div>
          )}

          {eventsResult && !loading && (
            <div className="space-y-6">
              <div className="grid items-stretch gap-5 rounded-xl border border-slate-200 bg-white p-5 md:grid-cols-[1fr_280px] dark:border-slate-800 dark:bg-[#121826]">
                <div className="flex flex-col justify-center space-y-2">
                  <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                    أجندة العالم · {activeEventCity}
                  </span>
                  <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                    أبرز الفعاليات والمناسبات الدولية
                  </h2>
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {eventsResult.headline}
                  </p>
                </div>
                <AppImage
                  src={STUDIO_ASSETS.travelFestival}
                  alt="مهرجان ثقافي عالمي"
                  className="h-40 w-full rounded-lg object-cover md:h-full"
                />
              </div>

              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {eventsResult.events.map((ev, idx) => (
                  <article
                    key={`${ev.title}-${idx}`}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-400 dark:border-slate-800 dark:bg-[#121826]"
                  >
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-blue-600 dark:text-blue-400">
                          {ev.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{ev.city}، {ev.country}</span>
                      </div>
                      <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                        {ev.title}
                      </h3>
                      <div className="text-xs font-medium text-slate-700 tabular-nums dark:text-slate-300">
                        {ev.dateRange} · {ev.venue}
                      </div>
                      <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        {ev.description}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-end gap-1 border-t border-slate-100 pt-3 text-[11px] dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => handleSaveEvent(ev)}
                        className="rounded px-2.5 py-1 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        حفظ
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onAskCopilot(
                            `ساعدني في التخطيط لحضور فعالية «${ev.title}» في ${ev.city} (${ev.dateRange})`
                          )
                        }
                        className="rounded px-2.5 py-1 font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/40"
                      >
                        خطة حضور
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              {eventsResult.sources.length > 0 && (
                <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
                  {eventsResult.sources.map((src) => (
                    <a
                      key={src.url}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 hover:border-blue-400 dark:border-slate-800 dark:bg-[#121826] dark:text-slate-300"
                    >
                      <span className="max-w-[200px] truncate">
                        {src.title || src.url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]}
                      </span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
