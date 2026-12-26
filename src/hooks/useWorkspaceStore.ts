import { useCallback, useEffect, useRef, useState } from 'react';
import { ProjectModuleId, WorkspaceProject } from '../types/workspace';
import { createBlankProject, createInitialProjects } from '../data/defaults';

const STORAGE_KEY = 'madar_workspace_v1';

function loadProjectsFromStorage(): WorkspaceProject[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialProjects();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    return createInitialProjects();
  } catch {
    return createInitialProjects();
  }
}

export function useWorkspaceStore() {
  const [projects, setProjects] = useState<WorkspaceProject[]>(() => loadProjectsFromStorage());
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');
  const [lastSavedAt, setLastSavedAt] = useState<Date>(() => new Date());
  const timerRef = useRef<number | null>(null);
  const firstRender = useRef(true);

  // Automatic debounced persistence to localStorage
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    setSaveState('saving');
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
        setLastSavedAt(new Date());
      } catch (err) {
        console.error('Failed to auto-save workspace:', err);
      } finally {
        setSaveState('saved');
      }
    }, 650);

    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [projects]);

  const updateProject = useCallback(
    (projectId: string, updater: (prev: WorkspaceProject) => WorkspaceProject) => {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId
            ? { ...updater(p), updatedAt: new Date().toISOString() }
            : p
        )
      );
    },
    []
  );

  const createProject = useCallback((module: ProjectModuleId, title: string) => {
    const newProj = createBlankProject(module, title.trim() || 'مشروع جديد');
    setProjects((prev) => [newProj, ...prev]);
    return newProj;
  }, []);

  const duplicateProject = useCallback((projectId: string) => {
    let created: WorkspaceProject | null = null;
    setProjects((prev) => {
      const target = prev.find((p) => p.id === projectId);
      if (!target) return prev;
      created = {
        ...JSON.parse(JSON.stringify(target)),
        id: `proj-${target.module}-${Date.now()}`,
        title: `${target.title} (نسخة)`,
        updatedAt: new Date().toISOString(),
      };
      return [created!, ...prev];
    });
    return created;
  }, []);

  const deleteProject = useCallback((projectId: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
  }, []);

  const exportBackup = useCallback(() => {
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), projects }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `madar-workspace-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [projects]);

  const importBackup = useCallback((file: File): Promise<number> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          const list = Array.isArray(parsed) ? parsed : parsed?.projects;
          if (!Array.isArray(list) || list.length === 0) {
            return reject(new Error('ملف النسخة الاحتياطية غير صالح.'));
          }
          setProjects(list);
          resolve(list.length);
        } catch {
          reject(new Error('تعذر قراءة ملف JSON.'));
        }
      };
      reader.onerror = () => reject(new Error('تعذر فتح الملف.'));
      reader.readAsText(file);
    });
  }, []);

  return {
    projects,
    saveState,
    lastSavedAt,
    updateProject,
    createProject,
    duplicateProject,
    deleteProject,
    exportBackup,
    importBackup,
  };
}
