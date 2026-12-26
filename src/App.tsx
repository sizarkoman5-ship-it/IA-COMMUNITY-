import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Code2,
  Compass,
  Download,
  FileText,
  Film,
  Gamepad2,
  Globe,
  Image as ImageIcon,
  LayoutGrid,
  Menu,
  MessageSquare,
  Moon,
  Music,
  Newspaper,
  Plus,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import {
  CopilotAction,
  CopilotMessage,
  ModuleId,
  ProjectModuleId,
  WorkspaceProject,
} from './types/workspace';
import { MODULES } from './data/defaults';
import { useWorkspaceStore } from './hooks/useWorkspaceStore';
import { aiClient } from './services/aiClient';
import { CopilotDrawer } from './components/CopilotDrawer';
import { DashboardView } from './components/modules/DashboardView';
import { DocsStudio } from './components/modules/DocsStudio';
import { ImageStudio } from './components/modules/ImageStudio';
import { VideoStudio } from './components/modules/VideoStudio';
import { AppStudio } from './components/modules/AppStudio';
import { MusicStudio } from './components/modules/MusicStudio';
import { WebStudio } from './components/modules/WebStudio';
import { GameStudio } from './components/modules/GameStudio';
import { NewsHub } from './components/modules/NewsHub';
import { TravelEventsHub } from './components/modules/TravelEventsHub';

const NAV_ICONS: Record<ModuleId, typeof LayoutGrid> = {
  dashboard: LayoutGrid,
  news: Newspaper,
  travel: Compass,
  docs: FileText,
  image: ImageIcon,
  video: Film,
  app: Code2,
  music: Music,
  web: Globe,
  game: Gamepad2,
};

function buildContextSummary(
  module: ModuleId,
  project: WorkspaceProject | null,
  liveContext: string
): string {
  if (module === 'news') {
    return liveContext || 'المستخدم يتصفح واجهة الأخبار الحصرية والشاملة.';
  }
  if (module === 'travel') {
    return liveContext || 'المستخدم يتصفح واجهة الرحلات والمناسبات العالمية.';
  }
  if (module === 'dashboard' || !project) {
    return 'المستخدم حالياً في لوحة التحكم الرئيسية.';
  }
  switch (module) {
    case 'docs':
      return `عنوان المستند: ${project.title}\nالمحتوى الحالي:\n${(project.docData?.content || '').slice(0, 1200)}`;
    case 'image':
      return `عنوان التصميم: ${project.title}\nالوصف الحالي: ${project.imageData?.prompt || ''}\nالنمط: ${project.imageData?.style || ''}`;
    case 'video':
      return `عنوان الفيديو: ${project.title}\nالموضوع: ${project.videoData?.topic || ''}\nعدد المشاهد: ${project.videoData?.clips.length || 0}\nالتعليق الصوتي: ${(project.videoData?.voiceover || '').slice(0, 500)}`;
    case 'app':
      return `عنوان التطبيق: ${project.title}\nالوصف: ${project.appData?.prompt || ''}\nمقتطف من الكود:\n${(project.appData?.code || '').slice(0, 900)}`;
    case 'music':
      return `عنوان الأغنية: ${project.title}\nBPM: ${project.musicData?.bpm}\nالمقام: ${project.musicData?.scale}\nالكلمات:\n${(project.musicData?.lyrics || '').slice(0, 600)}`;
    case 'web':
      return `اسم العلامة: ${project.webData?.brandName || project.title}\nالعنوان الرئيسي: ${project.webData?.heroTitle || ''}\nالوصف: ${project.webData?.heroSubtitle || ''}`;
    case 'game':
      return `عنوان اللعبة: ${project.title}\nالفكرة: ${project.gameData?.prompt || ''}\nمقتطف الكود:\n${(project.gameData?.code || '').slice(0, 800)}`;
    default:
      return '';
  }
}

export default function App() {
  const {
    projects,
    saveState,
    lastSavedAt,
    updateProject,
    createProject,
    duplicateProject,
    deleteProject,
    exportBackup,
    importBackup,
  } = useWorkspaceStore();

  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [activeProjectIds, setActiveProjectIds] = useState<Partial<Record<ProjectModuleId, string>>>({});
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [copilotOpen, setCopilotOpen] = useState(true);
  const [copilotLoading, setCopilotLoading] = useState(false);
  const [copilotMessages, setCopilotMessages] = useState<CopilotMessage[]>([]);
  const [liveContext, setLiveContext] = useState('');
  const [notice, setNotice] = useState('');
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem('madar_theme') === 'dark';
    } catch {
      return false;
    }
  });
  const importInputRef = useRef<HTMLInputElement | null>(null);

  // Sync Tailwind v4 .dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('madar_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  // Ctrl+K / Cmd+K shortcut to toggle Central AI Copilot
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCopilotOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Collapse Copilot by default on compact mobile screens
  useEffect(() => {
    if (window.innerWidth < 1024) {
      setCopilotOpen(false);
    }
  }, []);

  const showNotice = useCallback((msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(''), 2600);
  }, []);

  const isProjectModule = (m: ModuleId): m is ProjectModuleId =>
    m !== 'dashboard' && m !== 'news' && m !== 'travel';

  const activeProject = useMemo(() => {
    if (!isProjectModule(activeModule)) return null;
    const selectedId = activeProjectIds[activeModule];
    const found = selectedId
      ? projects.find((p) => p.id === selectedId && p.module === activeModule)
      : null;
    return found || projects.find((p) => p.module === activeModule) || null;
  }, [activeModule, activeProjectIds, projects]);

  const moduleProjects = useMemo(() => {
    if (!isProjectModule(activeModule)) return [];
    return projects.filter((p) => p.module === activeModule);
  }, [activeModule, projects]);

  const openModule = (mod: ModuleId) => {
    setActiveModule(mod);
    setSidebarOpen(false);
  };

  const openProject = (proj: WorkspaceProject) => {
    setActiveProjectIds((prev) => ({ ...prev, [proj.module]: proj.id }));
    setActiveModule(proj.module);
    setSidebarOpen(false);
  };

  const handleCreateAndOpen = (mod: ProjectModuleId, title: string) => {
    const created = createProject(mod, title);
    setActiveProjectIds((prev) => ({ ...prev, [mod]: created.id }));
    setActiveModule(mod);
    setSidebarOpen(false);
    showNotice(`تم إنشاء «${created.title}»`);
  };

  const handleDeleteProject = (projectId: string) => {
    deleteProject(projectId);
    showNotice('تم حذف المشروع');
  };

  const handleDuplicateProject = (projectId: string) => {
    const created = duplicateProject(projectId);
    if (created) showNotice('تم إنشاء نسخة من المشروع');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const count = await importBackup(file);
      showNotice(`تم استيراد ${count} مشروعاً بنجاح`);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'تعذر استيراد الملف');
    } finally {
      e.target.value = '';
    }
  };

  // Central AI Copilot message handler
  const handleSendCopilot = async (text: string) => {
    setCopilotOpen(true);
    const userMsg: CopilotMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
      module: activeModule,
      timestamp: new Date().toISOString(),
    };
    setCopilotMessages((prev) => [...prev, userMsg]);
    setCopilotLoading(true);

    try {
      const res = await aiClient.copilot({
        module: activeModule,
        message: text,
        contextSummary: buildContextSummary(activeModule, activeProject, liveContext),
        history: copilotMessages.slice(-6).map((m) => ({
          role: m.role,
          content: m.content,
        })),
      });

      const assistantMsg: CopilotMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        module: activeModule,
        timestamp: new Date().toISOString(),
        suggestedAction: res.suggestedAction,
        quickFollowups: res.quickFollowups,
      };
      setCopilotMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setCopilotMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          content: err instanceof Error ? err.message : 'تعذر الاتصال بالمساعد الذكي.',
          module: activeModule,
          timestamp: new Date().toISOString(),
          isError: true,
        },
      ]);
    } finally {
      setCopilotLoading(false);
    }
  };

  // One-click Apply action from Central AI Copilot into the active studio
  const handleApplyCopilotAction = (messageId: string, action: CopilotAction) => {
    const ensureTarget = (mod: ProjectModuleId): WorkspaceProject => {
      if (activeProject && activeProject.module === mod) return activeProject;
      const existing = projects.find((p) => p.module === mod);
      if (existing) {
        setActiveProjectIds((prev) => ({ ...prev, [mod]: existing.id }));
        setActiveModule(mod);
        return existing;
      }
      const created = createProject(mod, 'مشروع من المساعد الذكي');
      setActiveProjectIds((prev) => ({ ...prev, [mod]: created.id }));
      setActiveModule(mod);
      return created;
    };

    switch (action.type) {
      case 'replace_doc': {
        const target = ensureTarget('docs');
        updateProject(target.id, (p) => ({
          ...p,
          docData: { ...(p.docData || { format: 'markdown', outputPreview: '', content: '' }), content: action.payload },
        }));
        break;
      }
      case 'append_doc': {
        const target = ensureTarget('docs');
        updateProject(target.id, (p) => ({
          ...p,
          docData: {
            ...(p.docData || { format: 'markdown', outputPreview: '', content: '' }),
            content: `${p.docData?.content || ''}\n\n${action.payload}`.trim(),
          },
        }));
        break;
      }
      case 'set_image_prompt': {
        const target = ensureTarget('image');
        updateProject(target.id, (p) => ({
          ...p,
          imageData: { ...p.imageData!, prompt: action.payload },
        }));
        break;
      }
      case 'set_video_plan': {
        const target = ensureTarget('video');
        updateProject(target.id, (p) => ({
          ...p,
          videoData: { ...p.videoData!, voiceover: action.payload },
        }));
        break;
      }
      case 'set_app_code': {
        const target = ensureTarget('app');
        updateProject(target.id, (p) => ({
          ...p,
          appData: { ...p.appData!, code: action.payload },
        }));
        break;
      }
      case 'set_song_lyrics': {
        const target = ensureTarget('music');
        updateProject(target.id, (p) => ({
          ...p,
          musicData: { ...p.musicData!, lyrics: action.payload },
        }));
        break;
      }
      case 'set_web_copy': {
        const target = ensureTarget('web');
        const [title, subtitle] = action.payload.split('|||');
        updateProject(target.id, (p) => ({
          ...p,
          webData: {
            ...p.webData!,
            heroTitle: (title || '').trim() || p.webData!.heroTitle,
            heroSubtitle: (subtitle || '').trim() || p.webData!.heroSubtitle,
          },
        }));
        break;
      }
      case 'set_game_code': {
        const target = ensureTarget('game');
        updateProject(target.id, (p) => ({
          ...p,
          gameData: { ...p.gameData!, code: action.payload },
        }));
        break;
      }
    }

    setCopilotMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, applied: true } : m))
    );
    showNotice('تم تطبيق اقتراح المساعد في الاستوديو');
  };

  const activeModuleMeta = MODULES.find((m) => m.id === activeModule) ?? MODULES[0];

  const handleSaveAsDoc = (title: string, content: string) => {
    const created = createProject('docs', title);
    updateProject(created.id, (p) => ({
      ...p,
      docData: { format: 'markdown', outputPreview: '', content },
    }));
    setActiveProjectIds((prev) => ({ ...prev, docs: created.id }));
    showNotice(`تم حفظ «${title}» في المستندات`);
  };

  const renderActiveStudio = () => {
    if (activeModule === 'dashboard') {
      return (
        <DashboardView
          projects={projects}
          onOpenModule={openModule}
          onOpenProject={openProject}
          onCreateProject={handleCreateAndOpen}
          onDuplicateProject={handleDuplicateProject}
          onDeleteProject={handleDeleteProject}
          onAskCopilot={handleSendCopilot}
        />
      );
    }

    if (activeModule === 'news') {
      return (
        <NewsHub
          onSaveAsDoc={handleSaveAsDoc}
          onAskCopilot={handleSendCopilot}
          onContextUpdate={setLiveContext}
        />
      );
    }

    if (activeModule === 'travel') {
      return (
        <TravelEventsHub
          onSaveAsDoc={handleSaveAsDoc}
          onAskCopilot={handleSendCopilot}
          onContextUpdate={setLiveContext}
        />
      );
    }

    if (!isProjectModule(activeModule)) return null;

    if (!activeProject) {
      return (
        <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            لا يوجد مشروع مفتوح في {activeModuleMeta.shortLabel}
          </h2>
          <p className="max-w-sm text-sm text-slate-500 dark:text-slate-400">
            أنشئ مشروعاً جديداً للبدء مباشرة مع الحفظ التلقائي والمساعد الذكي.
          </p>
          <button
            type="button"
            onClick={() => handleCreateAndOpen(activeModule, `مشروع ${activeModuleMeta.shortLabel}`)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            إنشاء مشروع جديد
          </button>
        </div>
      );
    }

    const onRename = (title: string) =>
      updateProject(activeProject.id, (p) => ({ ...p, title }));

    switch (activeModule) {
      case 'docs':
        return (
          <DocsStudio
            project={activeProject}
            onRename={onRename}
            onChange={(docData) => updateProject(activeProject.id, (p) => ({ ...p, docData }))}
          />
        );
      case 'image':
        return (
          <ImageStudio
            project={activeProject}
            onRename={onRename}
            onChange={(imageData) => updateProject(activeProject.id, (p) => ({ ...p, imageData }))}
          />
        );
      case 'video':
        return (
          <VideoStudio
            project={activeProject}
            onRename={onRename}
            onChange={(videoData) => updateProject(activeProject.id, (p) => ({ ...p, videoData }))}
          />
        );
      case 'app':
        return (
          <AppStudio
            project={activeProject}
            onRename={onRename}
            onChange={(appData) => updateProject(activeProject.id, (p) => ({ ...p, appData }))}
          />
        );
      case 'music':
        return (
          <MusicStudio
            project={activeProject}
            onRename={onRename}
            onChange={(musicData) => updateProject(activeProject.id, (p) => ({ ...p, musicData }))}
          />
        );
      case 'web':
        return (
          <WebStudio
            project={activeProject}
            onRename={onRename}
            onChange={(webData) => updateProject(activeProject.id, (p) => ({ ...p, webData }))}
          />
        );
      case 'game':
        return (
          <GameStudio
            project={activeProject}
            onRename={onRename}
            onChange={(gameData) => updateProject(activeProject.id, (p) => ({ ...p, gameData }))}
          />
        );
    }
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50 text-slate-900 dark:bg-[#0B0F17] dark:text-slate-100">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Right Navigation Sidebar (RTL start) */}
      <aside
        className={`fixed inset-y-0 right-0 z-40 flex w-[248px] shrink-0 flex-col border-l border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 dark:border-slate-800 dark:bg-[#0F1522] ${
          sidebarOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Brand Zone */}
        <div className="flex h-14 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800">
          <button
            type="button"
            onClick={() => openModule('dashboard')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 dark:text-slate-100"
          >
            مدار
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-md p-1 text-slate-500 lg:hidden"
            aria-label="إغلاق القائمة"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="وحدات محطة العمل">
          {MODULES.map((mod) => {
            const Icon = NAV_ICONS[mod.id];
            const active = activeModule === mod.id;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => openModule(mod.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{mod.label}</span>
              </button>
            );
          })}

          {/* Quick project switcher for active module */}
          {isProjectModule(activeModule) && (
            <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div className="mb-2 flex items-center justify-between px-2">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  مشاريع {activeModuleMeta.shortLabel}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleCreateAndOpen(activeModule, `مشروع ${activeModuleMeta.shortLabel} ${moduleProjects.length + 1}`)
                  }
                  title="إنشاء مشروع جديد"
                  className="rounded p-0.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600 dark:hover:bg-slate-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="space-y-0.5">
                {moduleProjects.map((proj) => (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => openProject(proj)}
                    className={`w-full truncate rounded-md px-2.5 py-1.5 text-right text-xs transition-colors ${
                      activeProject?.id === proj.id
                        ? 'bg-slate-100 font-medium text-slate-900 dark:bg-slate-800 dark:text-slate-100'
                        : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    {proj.title}
                  </button>
                ))}
              </div>
            </div>
          )}
        </nav>

        {/* Backup / Sync Footer */}
        <div className="space-y-2 border-t border-slate-200 p-3 dark:border-slate-800">
          <div className="flex items-center gap-1.5 px-2 text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
            <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>
              {saveState === 'saving'
                ? 'جارٍ الحفظ التلقائي...'
                : `محفوظ تلقائياً · ${lastSavedAt.toLocaleTimeString('ar-SA', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}`}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={exportBackup}
              className="inline-flex items-center justify-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Download className="h-3 w-3" />
              نسخة
            </button>
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Upload className="h-3 w-3" />
              استيراد
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              className="hidden"
            />
          </div>
          <p className="px-2 pt-1 text-center text-[11px] text-slate-400 tabular-nums dark:text-slate-500">
            © {new Date().getFullYear()} krisiangaming99
          </p>
        </div>
      </aside>

      {/* Center Column (Top Header + Main Studio Viewport) */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean Top Header Bar */}
        <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 lg:px-6 dark:border-slate-800 dark:bg-[#0F1522]">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="فتح القائمة"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="font-display font-semibold text-slate-900 whitespace-nowrap shrink-0 dark:text-slate-100">
                {activeModuleMeta.shortLabel}
              </span>
              {activeProject && (
                <>
                  <span className="text-slate-300 dark:text-slate-700">/</span>
                  <span className="truncate text-slate-500 dark:text-slate-400">
                    {activeProject.title}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {notice && (
              <span className="hidden text-xs font-medium text-emerald-700 sm:inline dark:text-emerald-400">
                {notice}
              </span>
            )}
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              title={darkMode ? 'الوضع الفاتح' : 'الوضع الداكن'}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setCopilotOpen((o) => !o)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                copilotOpen
                  ? 'bg-slate-900 text-white dark:bg-blue-600'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              مساعد مدار
            </button>
          </div>
        </header>

        {/* Active Studio Viewport */}
        <main className="min-h-0 flex-1 overflow-y-auto">
          {renderActiveStudio()}
        </main>
      </div>

      {/* Central AI Copilot Docked Drawer (available across every studio) */}
      <CopilotDrawer
        open={copilotOpen}
        onClose={() => setCopilotOpen(false)}
        activeModule={activeModule}
        activeProjectTitle={activeProject?.title || ''}
        messages={copilotMessages}
        loading={copilotLoading}
        onSend={handleSendCopilot}
        onApplyAction={handleApplyCopilotAction}
        onClearHistory={() => setCopilotMessages([])}
      />
    </div>
  );
}
