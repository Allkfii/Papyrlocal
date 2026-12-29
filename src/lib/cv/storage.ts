import type { CvData, CvDocument, CvLanguage, WorkspaceState } from "../../types/cv";
import { deriveCvTitle, getDefaultCv, normalizeCvData, uid } from "./defaults";

export const WORKSPACE_KEY = "papyrlocal-workspace-v1";
export const STORAGE_KEY = "papyrlocal-cv-v1";
export const LEGACY_STORAGE_KEY = "ats-cv-builder-local-v1";
export const PREFS_KEY = "papyrlocal-prefs-v1";
export const LEGACY_PREFS_KEY = "ats-cv-builder-prefs-v1";

export interface StudioPrefs {
  cvLang: CvLanguage;
  zoomMode: "fit" | number;
}

const DEFAULT_PREFS: StudioPrefs = {
  cvLang: "en",
  zoomMode: "fit"
};

export function loadStudioPrefs(): StudioPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY) ?? localStorage.getItem(LEGACY_PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<StudioPrefs>;
    const cvLang: CvLanguage = parsed.cvLang === "id" ? "id" : "en";
    const zoomMode: "fit" | number =
      parsed.zoomMode === "fit" ||
      (typeof parsed.zoomMode === "number" && parsed.zoomMode >= 0.5 && parsed.zoomMode <= 1.5)
        ? parsed.zoomMode
        : "fit";
    return { cvLang, zoomMode };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function saveStudioPrefs(prefs: StudioPrefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Non-critical preference persistence error.
  }
}

export function loadCvState(): CvData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return getDefaultCv();
    const normalized = normalizeCvData(JSON.parse(raw));
    if (normalized) return normalized;
  } catch {
    // Ignore corrupt localStorage payload and fall back to sample CV.
  }
  return getDefaultCv();
}

export function normalizeWorkspaceState(raw: unknown): WorkspaceState | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.documents) || obj.documents.length === 0) return null;

  const docs: CvDocument[] = [];
  for (const entry of obj.documents) {
    if (!entry || typeof entry !== "object") continue;
    const item = entry as Record<string, unknown>;
    const data = normalizeCvData(item.data);
    if (!data) continue;
    docs.push({
      id: typeof item.id === "string" && item.id.trim() ? item.id : uid(),
      title: typeof item.title === "string" && item.title.trim() ? item.title.trim() : "CV Tanpa Judul",
      updatedAt:
        typeof item.updatedAt === "string" && item.updatedAt.trim()
          ? item.updatedAt
          : new Date().toISOString(),
      cvLang: item.cvLang === "id" ? "id" : "en",
      data
    });
  }

  if (docs.length === 0) return null;
  const activeId =
    typeof obj.activeId === "string" && docs.some(d => d.id === obj.activeId)
      ? obj.activeId
      : docs[0].id;

  return { activeId, documents: docs };
}

export function loadWorkspaceState(): WorkspaceState {
  try {
    const rawWs = localStorage.getItem(WORKSPACE_KEY);
    if (rawWs) {
      const normalized = normalizeWorkspaceState(JSON.parse(rawWs));
      if (normalized) return normalized;
    }
  } catch {
    // Fall back to migrating legacy single-CV storage.
  }

  const migratedData = loadCvState();
  const prefs = loadStudioPrefs();
  const firstDoc: CvDocument = {
    id: "doc_primary",
    title: deriveCvTitle(migratedData),
    updatedAt: new Date().toISOString(),
    cvLang: prefs.cvLang,
    data: migratedData
  };
  return { activeId: firstDoc.id, documents: [firstDoc] };
}

export function saveWorkspaceState(workspace: WorkspaceState): { ok: boolean; timeLabel: string } {
  try {
    localStorage.setItem(WORKSPACE_KEY, JSON.stringify(workspace));
    const activeDoc =
      workspace.documents.find(d => d.id === workspace.activeId) ?? workspace.documents[0];
    if (activeDoc) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(activeDoc.data));
    }
    const timeLabel = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
    return { ok: true, timeLabel };
  } catch {
    return { ok: false, timeLabel: "" };
  }
}

export function saveCvState(cv: CvData): { ok: boolean; timeLabel: string } {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cv));
    const timeLabel = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
    return { ok: true, timeLabel };
  } catch {
    return { ok: false, timeLabel: "" };
  }
}

export function cloneCvData(cv: CvData): CvData {
  return JSON.parse(JSON.stringify(cv)) as CvData;
}

export function makeDocument(
  title: string,
  data: CvData,
  cvLang: CvLanguage = "en"
): CvDocument {
  return {
    id: uid(),
    title: title.trim() || "CV Baru",
    updatedAt: new Date().toISOString(),
    cvLang,
    data: cloneCvData(data)
  };
}

export function safeFileBase(fullName: string): string {
  const clean = (fullName || "CV_ATS")
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
  return "CV_" + (clean || "ATS");
}
