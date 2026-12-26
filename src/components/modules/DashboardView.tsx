import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Code2,
  Copy,
  FileText,
  Film,
  Gamepad2,
  Globe,
  Image as ImageIcon,
  MessageSquare,
  Music,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { ModuleId, ProjectModuleId, WorkspaceProject } from '../../types/workspace';
import { MODULES } from '../../data/defaults';
import { STUDIO_ASSETS } from '../../data/assets';
import { AppImage } from '../AppImage';

interface DashboardViewProps {
  projects: WorkspaceProject[];
  onOpenModule: (module: ModuleId) => void;
  onOpenProject: (project: WorkspaceProject) => void;
  onCreateProject: (module: ProjectModuleId, title: string) => void;
  onDuplicateProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
  onAskCopilot: (prompt: string) => void;
}

const MODULE_ICONS: Record<ProjectModuleId, typeof FileText> = {
  docs: FileText,
  image: ImageIcon,
  video: Film,
  app: Code2,
  music: Music,
  web: Globe,
  game: Gamepad2,
};

export function DashboardView({
  projects,
  onOpenModule,
  onOpenProject,
  onCreateProject,
  onDuplicateProject,
  onDeleteProject,
  onAskCopilot,
}: DashboardViewProps) {
  const [search, setSearch] = useState('');
  const [filterModule, setFilterModule] = useState<'all' | ProjectModuleId>('all');
  const [quickCopilotText, setQuickCopilotText] = useState('');
  const [creatingModule, setCreatingModule] = useState<ProjectModuleId | null>(null);
  const [newTitle, setNewTitle] = useState('');

  const filteredProjects = useMemo(() => {
    return projects
      .filter((p) => (filterModule === 'all' ? true : p.module === filterModule))
      .filter((p) =>
        search.trim() ? p.title.toLowerCase().includes(search.trim().toLowerCase()) : true
      )
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [projects, filterModule, search]);

  const moduleList = MODULES.filter(
    (m): m is typeof m & { id: ProjectModuleId } =>
      m.id !== 'dashboard' && m.id !== 'news' && m.id !== 'travel'
  );

  const handleQuickAsk = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickCopilotText.trim()) return;
    onAskCopilot(quickCopilotText.trim());
    setQuickCopilotText('');
  };

  const handleConfirmCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!creatingModule) return;
    onCreateProject(creatingModule, newTitle.trim() || 'مشروع جديد');
    setCreatingModule(null);
    setNewTitle('');
  };

  return (
    <div className="mx-auto max-w-[1200px] space-y-8 p-6 lg:p-8">
      {/* Hero section: balanced 2-column split */}
      <section className="grid items-stretch gap-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7 lg:p-8 dark:border-slate-800 dark:bg-[#121826]">
          <div className="space-y-4">
            <h1 className="font-display text-2xl font-bold leading-tight text-slate-900 sm:text-3xl lg:text-4xl dark:text-slate-100 [text-wrap:balance]">
              محطة عملك الإبداعية الموحدة
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-400">
              انتقل بسلاسة بين كتابة المستندات، تصميم الصور، مونتاج الفيديو، برمجة التطبيقات،
              تأليف الأغاني، بناء المواقع، وتطوير الألعاب مع حفظ تلقائي ومساعد ذكي يرافقك في كل خطوة.
            </p>
          </div>

          <form onSubmit={handleQuickAsk} className="mt-6 space-y-2.5">
            <label
              htmlFor="dashboard-copilot-input"
              className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              <MessageSquare className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              اسأل مساعد مدار مباشرة
            </label>
            <div className="flex gap-2">
              <input
                id="dashboard-copilot-input"
                type="text"
                value={quickCopilotText}
                onChange={(e) => setQuickCopilotText(e.target.value)}
                placeholder="مثال: اقترح خطة لإطلاق بودكاست أسبوعي مع هوية بصرية..."
                className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-500"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
              >
                إرسال
                <ArrowLeft className="h-4 w-4" />
              </button>
            </div>
          </form>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <AppImage
            src={STUDIO_ASSETS.heroBanner}
            alt="مساحة عمل إبداعية موحدة"
            className="h-56 w-full object-cover lg:h-full"
          />
        </div>
      </section>

      {/* Featured Global Live Channels: Exclusive News + Travel & Events */}
      <section className="grid gap-4 md:grid-cols-2">
        <button
          type="button"
          onClick={() => onOpenModule('news')}
          className="group grid overflow-hidden rounded-xl border border-slate-200 bg-white text-right transition-colors hover:border-blue-400 sm:grid-cols-[160px_1fr] dark:border-slate-800 dark:bg-[#121826] dark:hover:border-blue-600"
        >
          <AppImage
            src={STUDIO_ASSETS.newsLeadGlobal}
            alt="الأخبار الحصرية"
            className="h-36 w-full object-cover sm:h-full"
          />
          <div className="flex flex-col justify-between p-5">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-blue-400">
                الأخبار الحصرية والشاملة
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                سياسة · كرة القدم · عالم · ثقافة · شؤون دينية · اقتصاد · تقنية وعلوم بتغطية حية موثقة.
              </p>
            </div>
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400">
              تصفح الأخبار الآن
              <ArrowLeft className="h-3.5 w-3.5" />
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenModule('travel')}
          className="group grid overflow-hidden rounded-xl border border-slate-200 bg-white text-right transition-colors hover:border-blue-400 sm:grid-cols-[160px_1fr] dark:border-slate-800 dark:bg-[#121826] dark:hover:border-blue-600"
        >
          <AppImage
            src={STUDIO_ASSETS.travelDestination}
            alt="الرحلات والمناسبات العالمية"
            className="h-36 w-full object-cover sm:h-full"
          />
          <div className="flex flex-col justify-between p-5">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-blue-400">
                الرحلات والمناسبات العالمية
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                خطط رحلاتك إلى أي دولة واستكشف أبرز المهرجانات والفعاليات في مدن العالم.
              </p>
            </div>
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400">
              استكشف الوجهات والمناسبات
              <ArrowLeft className="h-3.5 w-3.5" />
            </span>
          </div>
        </button>
      </section>

      {/* 7 Studios Grid */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              الاستوديوهات المتكاملة
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              سبع وحدات مترابطة تبدأ بالعمل فوراً وتحتفظ بآخر تعديلاتك تلقائياً.
            </p>
          </div>
          <span className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {projects.length} مشاريع محفوظة
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {moduleList.map((mod, idx) => {
            const Icon = MODULE_ICONS[mod.id];
            const count = projects.filter((p) => p.module === mod.id).length;
            return (
              <div
                key={mod.id}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-blue-400 dark:border-slate-800 dark:bg-[#121826] dark:hover:border-blue-600"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Icon className="h-5 w-5 text-slate-700 transition-colors group-hover:text-blue-600 dark:text-slate-300 dark:group-hover:text-blue-400" />
                    <span className="font-mono text-xs text-slate-400 tabular-nums">
                      0{idx + 1}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {mod.label}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {mod.description}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => onOpenModule(mod.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 transition-colors hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 whitespace-nowrap shrink-0"
                  >
                    فتح الوحدة
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCreatingModule(mod.id);
                      setNewTitle('');
                    }}
                    className="inline-flex items-center gap-1 text-xs text-slate-500 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    جديد ({count})
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Inline project creation bar */}
      {creatingModule && (
        <form
          onSubmit={handleConfirmCreate}
          className="flex flex-wrap items-center gap-3 rounded-xl border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-900/60 dark:bg-blue-950/30"
        >
          <span className="text-xs font-medium text-blue-900 dark:text-blue-200 whitespace-nowrap shrink-0">
            مشروع جديد في {MODULES.find((m) => m.id === creatingModule)?.shortLabel}:
          </span>
          <input
            type="text"
            autoFocus
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="أدخل عنوان المشروع..."
            className="min-w-[200px] flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
          <button
            type="submit"
            className="rounded-md bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            إنشاء وفتح
          </button>
          <button
            type="button"
            onClick={() => setCreatingModule(null)}
            className="rounded-md px-3 py-2 text-xs font-medium text-slate-600 hover:bg-white/70 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            إلغاء
          </button>
        </form>
      )}

      {/* Recent Projects Table */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            المشاريع الأخيرة
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="بحث في المشاريع..."
                className="w-48 rounded-lg border border-slate-200 bg-white py-1.5 pr-9 pl-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#121826] dark:text-slate-100"
              />
            </div>
            <select
              value={filterModule}
              onChange={(e) => setFilterModule(e.target.value as 'all' | ProjectModuleId)}
              aria-label="تصفية حسب الوحدة"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#121826] dark:text-slate-200"
            >
              <option value="all">جميع الوحدات</option>
              {moduleList.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.shortLabel}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#121826]">
          {filteredProjects.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              لا توجد مشاريع مطابقة لخيار البحث الحالي.
            </div>
          ) : (
            <table className="w-full text-right text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="px-5 py-3">اسم المشروع</th>
                  <th className="px-5 py-3">الوحدة</th>
                  <th className="px-5 py-3">آخر تعديل</th>
                  <th className="px-5 py-3 text-left">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {filteredProjects.map((proj) => {
                  const modMeta = MODULES.find((m) => m.id === proj.module);
                  const Icon = MODULE_ICONS[proj.module];
                  return (
                    <tr
                      key={proj.id}
                      className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-3">
                        <button
                          type="button"
                          onClick={() => onOpenProject(proj)}
                          className="flex items-center gap-2.5 text-right font-medium text-slate-900 hover:text-blue-600 dark:text-slate-100 dark:hover:text-blue-400"
                        >
                          <Icon className="h-4 w-4 shrink-0 text-slate-400" />
                          <span>{proj.title}</span>
                        </button>
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-600 dark:text-slate-400">
                        {modMeta?.shortLabel}
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                        {new Date(proj.updatedAt).toLocaleDateString('ar-SA', {
                          month: 'short',
                          day: 'numeric',
                        })}{' '}
                        ·{' '}
                        {new Date(proj.updatedAt).toLocaleTimeString('ar-SA', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenProject(proj)}
                            className="rounded-md px-2.5 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/40 whitespace-nowrap shrink-0"
                          >
                            فتح
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicateProject(proj.id)}
                            title="نسخ المشروع"
                            className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteProject(proj.id)}
                            title="حذف المشروع"
                            className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
