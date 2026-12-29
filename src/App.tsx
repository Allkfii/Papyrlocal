import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle,
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
  Translate,
  WarningOctagon,
  WifiSlash
} from "@phosphor-icons/react";
import type { CvData, CvLanguage, CvSectionKey } from "./types/cv";
import { getDefaultCv, getEmptyCv, normalizeCvData } from "./lib/cv/defaults";
import {
  LEGACY_PREFS_KEY,
  LEGACY_STORAGE_KEY,
  PREFS_KEY,
  STORAGE_KEY,
  loadCvState,
  loadStudioPrefs,
  safeFileBase,
  saveCvState,
  saveStudioPrefs
} from "./lib/cv/storage";
import { runAudit } from "./lib/ats/auditor";
import { buildDocxBytes } from "./lib/docx/builder";
import { extractDocxLines, mapLinesToCv } from "./lib/docx/importer";
import { triggerBlobDownload } from "./lib/utils/download";
import { TopToolbar, type DesktopLayoutMode } from "./components/layout/TopToolbar";
import { EditorPane } from "./components/editor/EditorPane";
import { AuditPanel } from "./components/preview/AuditPanel";
import { A4PaperPreview } from "./components/preview/A4PaperPreview";

type MobileTab = "editor" | "preview" | "audit";

interface ToastState {
  message: string;
  undoSnapshot?: CvData;
}

const INITIAL_OPEN_SECTIONS: Record<CvSectionKey, boolean> = {
  header: true,
  summary: true,
  education: false,
  experience: false,
  projects: false,
  skills: false,
  certifications: false,
  awards: false
};

export function App() {
  const [cv, setCv] = useState<CvData>(() => loadCvState());
  const [prefs, setPrefs] = useState(() => loadStudioPrefs());
  const [layoutMode, setLayoutMode] = useState<DesktopLayoutMode>("split");
  const [mobileTab, setMobileTab] = useState<MobileTab>("editor");
  const [activeSection, setActiveSection] = useState<CvSectionKey>("header");
  const [openSections, setOpenSections] = useState<Record<CvSectionKey, boolean>>(
    INITIAL_OPEN_SECTIONS
  );
  const [auditExpanded, setAuditExpanded] = useState(true);
  const [pageCount, setPageCount] = useState(1);
  const [saveOk, setSaveOk] = useState(true);
  const [saveLabel, setSaveLabel] = useState("Tersimpan otomatis di browser.");
  const [toast, setToast] = useState<ToastState | null>(null);
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== "undefined" ? !navigator.onLine : false
  );
  const toastTimerRef = useRef<number | undefined>(undefined);

  const audit = useMemo(() => runAudit(cv), [cv]);
  const hasTemplatePlaceholder = useMemo(
    () => audit.issues.some(i => i.msg.includes("template placeholder")),
    [audit.issues]
  );

  const showToast = useCallback((message: string, undoSnapshot?: CvData) => {
    setToast({ message, undoSnapshot });
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, undoSnapshot ? 6500 : 3500);
  }, []);

  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  // Cross-tab synchronization so edits in one browser tab don't get silently overwritten
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if ((e.key === STORAGE_KEY || e.key === LEGACY_STORAGE_KEY) && e.newValue) {
        try {
          const parsed = normalizeCvData(JSON.parse(e.newValue));
          if (parsed) {
            setCv(parsed);
            setSaveOk(true);
            setSaveLabel("Disinkronkan dari tab lain.");
          }
        } catch {
          // Ignore invalid JSON from external storage writes.
        }
      } else if ((e.key === PREFS_KEY || e.key === LEGACY_PREFS_KEY) && e.newValue) {
        setPrefs(loadStudioPrefs());
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const updateCv = useCallback(
    (next: CvData) => {
      setCv(next);
      const res = saveCvState(next);
      setSaveOk(res.ok);
      if (res.ok) {
        setSaveLabel(`Tersimpan lokal pukul ${res.timeLabel}`);
      } else {
        setSaveLabel("Gagal menyimpan ke penyimpanan browser.");
        showToast("Penyimpanan browser penuh atau diblokir. Unduh cadangan .json.");
      }
    },
    [showToast]
  );

  const updateCvWithUndo = useCallback(
    (next: CvData, message: string) => {
      const snapshot = cv;
      updateCv(next);
      showToast(message, snapshot);
    },
    [cv, updateCv, showToast]
  );

  const updatePrefs = useCallback(
    (patch: Partial<{ cvLang: CvLanguage; zoomMode: "fit" | number }>) => {
      setPrefs(prev => {
        const next = { ...prev, ...patch };
        saveStudioPrefs(next);
        return next;
      });
    },
    []
  );

  const handleToggleSection = useCallback((key: CvSectionKey) => {
    setActiveSection(key);
    setOpenSections(prev => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const handleSetAllSections = useCallback((open: boolean) => {
    setOpenSections({
      header: open,
      summary: open,
      education: open,
      experience: open,
      projects: open,
      skills: open,
      certifications: open,
      awards: open
    });
  }, []);

  const handleJumpToSection = useCallback((key: CvSectionKey) => {
    setActiveSection(key);
    setOpenSections(prev => ({ ...prev, [key]: true }));
    setMobileTab("editor");
    setLayoutMode(prev => (prev === "preview" ? "split" : prev));
    requestAnimationFrame(() => {
      const target = document.getElementById(`section-${key}`);
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, []);

  const handleExportDocx = useCallback(() => {
    const bytes = buildDocxBytes(cv, prefs.cvLang);
    const fileName = `${safeFileBase(cv.header.fullName)}.docx`;
    triggerBlobDownload(
      bytes,
      fileName,
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );
    showToast(`Berhasil mengunduh ${fileName}`);
  }, [cv, prefs.cvLang, showToast]);

  const handleExportJson = useCallback(() => {
    const bytes = new TextEncoder().encode(JSON.stringify(cv, null, 2));
    const fileName = `${safeFileBase(cv.header.fullName)}_Backup.json`;
    triggerBlobDownload(bytes, fileName, "application/json");
    showToast(`Cadangan ${fileName} diunduh.`);
  }, [cv, showToast]);

  const handleExportPdf = useCallback(() => {
    const prevTitle = document.title;
    document.title = safeFileBase(cv.header.fullName);
    window.print();
    window.setTimeout(() => {
      document.title = prevTitle;
    }, 500);
  }, [cv.header.fullName]);

  const handleLoadSample = useCallback(() => {
    updateCvWithUndo(getDefaultCv(), "Data contoh CV dimuat ulang.");
  }, [updateCvWithUndo]);

  const handleClearAll = useCallback(() => {
    updateCvWithUndo(getEmptyCv(), "Semua kolom dikosongkan.");
  }, [updateCvWithUndo]);

  const handleImportFile = useCallback(
    async (file: File) => {
      try {
        const lower = file.name.toLowerCase();
        if (lower.endsWith(".json")) {
          const parsed = normalizeCvData(JSON.parse(await file.text()));
          if (!parsed) {
            throw new Error("Struktur JSON tidak sesuai skema Papyrlocal.");
          }
          updateCvWithUndo(parsed, "Cadangan .json berhasil dimuat lokal.");
        } else if (lower.endsWith(".docx")) {
          const lines = await extractDocxLines(await file.arrayBuffer());
          const mapped = mapLinesToCv(lines);
          updateCvWithUndo(
            mapped,
            `Berhasil membaca ${lines.length} baris .docx secara lokal. Rapikan kolom bila perlu.`
          );
        } else {
          throw new Error("Pilih file berformat .json atau .docx.");
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Terjadi kesalahan saat membaca file.";
        showToast("Gagal impor: " + msg);
      }
    },
    [updateCvWithUndo, showToast]
  );

  const zoomPercentLabel =
    prefs.zoomMode === "fit" ? "Fit" : `${Math.round(prefs.zoomMode * 100)}%`;

  const stepZoom = (delta: number) => {
    const base = prefs.zoomMode === "fit" ? 1 : prefs.zoomMode;
    const clamped = Math.min(1.4, Math.max(0.5, Math.round((base + delta) * 10) / 10));
    updatePrefs({ zoomMode: clamped });
  };

  const showEditorDesktop = layoutMode !== "preview";
  const showPreviewDesktop = layoutMode !== "editor";

  const workspaceGridClass =
    layoutMode === "split"
      ? "lg:grid lg:grid-cols-[minmax(380px,44%)_minmax(0,56%)]"
      : "lg:grid lg:grid-cols-1";

  return (
    <div className="print-root flex min-h-[100dvh] flex-col bg-[#f4f6f9] text-slate-900">
      <TopToolbar
        layoutMode={layoutMode}
        onLayoutModeChange={setLayoutMode}
        isOffline={isOffline}
        onImportFile={handleImportFile}
        onExportJson={handleExportJson}
        onExportDocx={handleExportDocx}
        onExportPdf={handleExportPdf}
        onLoadSample={handleLoadSample}
        onClearAll={handleClearAll}
      />

      {/* Mobile Tagline & Offline Strip */}
      <div className="no-print flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-medium text-slate-600 sm:hidden">
        <span className="truncate">Your documents, your device. Free and open source.</span>
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${
            isOffline
              ? "border-amber-200 bg-amber-50 text-amber-800"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          {isOffline && <WifiSlash size={10} weight="bold" />}
          <span>{isOffline ? "Offline" : "100% Lokal"}</span>
        </span>
      </div>

      {/* Mobile / Tablet View Tabs */}
      <nav
        aria-label="Navigasi tampilan mobile"
        className="no-print sticky top-14 z-20 grid grid-cols-3 border-b border-slate-200 bg-white lg:hidden"
      >
        {(
          [
            ["editor", "Editor"],
            ["preview", "Pratinjau A4"],
            ["audit", `Audit (${audit.score})`]
          ] as const
        ).map(([tabKey, label]) => (
          <button
            key={tabKey}
            type="button"
            onClick={() => setMobileTab(tabKey)}
            className={`border-b-2 py-2.5 text-[12.5px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-700 ${
              mobileTab === tabKey
                ? "border-blue-700 text-blue-700"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {/* Main Studio Workspace */}
      <main
        className={`mx-auto w-full max-w-[1680px] flex-1 ${workspaceGridClass} lg:h-[calc(100dvh-3.5rem)] lg:overflow-hidden`}
      >
        {/* Editor Pane */}
        <div
          className={`no-print border-slate-200 bg-[#f7f8fa] lg:h-full lg:overflow-y-auto lg:border-r ${
            mobileTab === "editor" ? "block" : "hidden"
          } ${showEditorDesktop ? "lg:block" : "lg:hidden"}`}
        >
          <EditorPane
            cv={cv}
            cvLang={prefs.cvLang}
            activeSection={activeSection}
            saveError={!saveOk}
            hasTemplatePlaceholder={hasTemplatePlaceholder}
            onChange={updateCv}
            onChangeWithUndo={updateCvWithUndo}
            onClearAll={handleClearAll}
            openSections={openSections}
            onToggleSection={handleToggleSection}
            onSetAllSections={handleSetAllSections}
            onJumpToSection={handleJumpToSection}
            issues={audit.issues}
          />
        </div>

        {/* Preview & ATS Audit Pane */}
        <div
          className={`print-preview-pane flex flex-col items-center gap-3 bg-[#e7ebf0] p-3 sm:p-4 lg:h-full lg:overflow-y-auto print:block ${
            mobileTab === "editor" ? "hidden" : "flex"
          } ${showPreviewDesktop ? "lg:flex" : "lg:hidden"}`}
        >
          {/* Status & Preview Controls Bar */}
          <div className="no-print flex w-full max-w-[210mm] flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[12px] shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className={`flex items-center gap-2 ${saveOk ? "text-slate-600" : "text-red-700"}`}>
              {saveOk ? (
                <CheckCircle size={15} weight="fill" className="shrink-0 text-emerald-600" />
              ) : (
                <WarningOctagon size={15} weight="fill" className="shrink-0 text-red-700" />
              )}
              <span className="truncate font-medium">{saveLabel}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Language Switch for CV Headings */}
              <button
                type="button"
                onClick={() => updatePrefs({ cvLang: prefs.cvLang === "en" ? "id" : "en" })}
                title="Ubah bahasa judul seksi CV (EN / ID)"
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11.5px] font-semibold text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
              >
                <Translate size={13} weight="bold" />
                <span>CV: {prefs.cvLang.toUpperCase()}</span>
              </button>

              {/* Zoom Controls (Available on Mobile & Desktop) */}
              <div className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50">
                <button
                  type="button"
                  onClick={() => stepZoom(-0.1)}
                  aria-label="Perkecil pratinjau"
                  className="px-2 py-1 text-slate-600 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
                >
                  <MagnifyingGlassMinus size={13} weight="bold" />
                </button>
                <button
                  type="button"
                  onClick={() => updatePrefs({ zoomMode: "fit" })}
                  title="Reset skala ke Fit Width"
                  className="border-x border-slate-200 px-2 py-1 text-[11.5px] font-semibold tabular-nums text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
                >
                  {zoomPercentLabel}
                </button>
                <button
                  type="button"
                  onClick={() => stepZoom(0.1)}
                  aria-label="Perbesar pratinjau"
                  className="px-2 py-1 text-slate-600 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
                >
                  <MagnifyingGlassPlus size={13} weight="bold" />
                </button>
              </div>

              {/* Page Fit Pill */}
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${
                  pageCount === 1
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-900"
                }`}
              >
                {pageCount === 1 ? "Muat 1 Halaman A4" : `Estimasi ${pageCount} Halaman A4`}
              </span>
            </div>
          </div>

          {/* Audit Panel */}
          <div className={`w-full max-w-[210mm] ${mobileTab === "preview" ? "hidden lg:block" : "block"}`}>
            <AuditPanel
              audit={audit}
              isExpanded={mobileTab === "audit" ? true : auditExpanded}
              onToggleExpand={() => setAuditExpanded(prev => !prev)}
              onJumpToSection={handleJumpToSection}
            />
          </div>

          {/* Live A4 Paper */}
          <div
            className={`w-full print:block ${
              mobileTab === "audit" ? "hidden lg:block" : "block"
            }`}
          >
            <A4PaperPreview
              cv={cv}
              cvLang={prefs.cvLang}
              zoomMode={prefs.zoomMode}
              onPageCountChange={setPageCount}
            />
          </div>
        </div>
      </main>

      {/* Non-blocking Toast + Optional Undo */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-4 right-4 z-50 flex max-w-sm items-center gap-3 rounded-lg bg-slate-900 px-3.5 py-2.5 text-[12.5px] font-medium text-white shadow-lg"
        >
          <span>{toast.message}</span>
          {toast.undoSnapshot && (
            <button
              type="button"
              onClick={() => {
                if (toast.undoSnapshot) updateCv(toast.undoSnapshot);
                setToast(null);
              }}
              className="shrink-0 rounded bg-blue-600 px-2.5 py-1 text-[11.5px] font-bold text-white hover:bg-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Urungkan
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default App;
