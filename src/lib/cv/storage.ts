import type { CvData, CvLanguage } from "../../types/cv";
import { getDefaultCv, normalizeCvData } from "./defaults";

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

export function loadStudioPrefs(): StudioPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY) ?? localStorage.getItem(LEGACY_PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<StudioPrefs>;
    const cvLang: CvLanguage = parsed.cvLang === "id" ? "id" : "en";
    const zoomMode: "fit" | number =
      parsed.zoomMode === "fit" || (typeof parsed.zoomMode === "number" && parsed.zoomMode >= 0.5 && parsed.zoomMode <= 1.5)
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

export function safeFileBase(fullName: string): string {
  const clean = (fullName || "CV_ATS")
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
  return "CV_" + (clean || "ATS");
}
