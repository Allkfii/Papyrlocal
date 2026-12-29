import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle,
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
  Translate,
  WarningOctagon,
  WifiSlash
} from "@phosphor-icons/react";
import type { CvData, CvLanguage, CvSectionKey, WorkspaceState } from "./types/cv";
import { deriveCvTitle, getDefaultCv, getEmptyCv, normalizeCvData } from "./lib/cv/defaults";
import {
  LEGACY_PREFS_KEY,
  LEGACY_STORAGE_KEY,
  PREFS_KEY,
  STORAGE_KEY,
  WORKSPACE_KEY,
  cloneCvData,
  loadStudioPrefs,
  loadWorkspaceState,
  makeDocument,
  normalizeWorkspaceState,
  safeFileBase,
  saveStudioPrefs,
  saveWorkspaceState
} from "./lib/cv/storage";
import { runAudit } from "./lib/ats/auditor";
import { buildDocxBytes } from "./lib/docx/builder";
import { extractDocxLines, mapLinesToCv } from "./lib/docx/importer";
import { triggerBlobDownload } from "./lib/utils/download";
import { TopToolbar, type DesktopLayoutMode } from "./components/layout/TopToolbar";
import { DocumentSwitcher } from "./components/layout/DocumentSwitcher";
import { EditorPane } from "./components/editor/EditorPane";
import { AuditPanel } from "./components/preview/AuditPanel";
import { A4PaperPreview } from "./components/preview/A4PaperPreview";

type MobileTab = "editor" | "preview" | "audit";

interface ToastState {
  message: string;
  canUndo: boolean;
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
  const [workspace, setWorkspace] = useState<WorkspaceState>(() => loadWorkspaceState());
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
  const [saveLabel, setSaveLabel] = useState("Tersimpan lokal di perangkat.");
  const [toast, setToast] = useState<ToastState | null>(null);
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== "undefined" ? !navigator.onLine : false
  );

  const editorScrollRef = useRef<HTMLDivElement>(null);
  const undoStackRef = useRef<WorkspaceState[]>([]);
  const toastTimerRef = useRef<number | undefined>(undefined);

  const activeDoc = useMemo(
    () => workspace.documents.find(d => d.id === workspace.activeId) ?? workspace.documents[0],
    [workspace]
  );
  const cv = activeDoc.data;
  const cvLang = activeDoc.cvLang;

  const audit = useMemo(() => runAudit(cv), [cv]);
  const hasTemplatePlaceholder = useMemo(
    () => audit.issues.some(i => i.msg.includes("template placeholder")),
    [audit.issues]
  );

  const showToast = useCallback((message: string, canUndo = false) => {
    setToast({ message, canUndo });
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, canUndo ? 6500 : 3500);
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

  const commitWorkspace = useCallback(
    (next: WorkspaceState, pushUndoMessage?: string) => {
      if (pushUndoMessage) {
        undoStackRef.current = [...undoStackRef.current.slice(-9), workspace];
      }
      setWorkspace(next);
      const res = saveWorkspaceState(next);
      setSaveOk(res.ok);
      if (res.ok) {
        setSaveLabel(`Tersimpan pukul ${res.timeLabel}`);
        if (pushUndoMessage) showToast(pushUndoMessage, true);
      } else {
        setSaveLabel("Gagal menyimpan ke penyimpanan browser.");
        showToast("Penyimpanan browser penuh atau diblokir. Unduh cadangan .json.");
      }
    },
    [workspace, showToast]
  );

  const handleUndo = useCallback(() => {
    const prev = undoStackRef.current.pop();
    if (!prev) return;
    setWorkspace(prev);
    const res = saveWorkspaceState(prev);
    setSaveOk(res.ok);
    setSaveLabel(res.ok ? `Perubahan diurungkan (${res.timeLabel})` : "Gagal menyimpan.");
    setToast(null);
  }, []);

  // Cross-tab synchronization across WORKSPACE_KEY, STORAGE_KEY, and PREFS_KEY
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === WORKSPACE_KEY && e.newValue) {
        try {
          const parsedWs = normalizeWorkspaceState(JSON.parse(e.newValue));
          if (parsedWs) {
            setWorkspace(parsedWs);
            setSaveOk(true);
            setSaveLabel("Disinkronkan dari tab lain.");
          }
        } catch {
          // Ignore malformed storage payload.
        }
      } else if ((e.key === STORAGE_KEY || e.key === LEGACY_STORAGE_KEY) && e.newValue) {
        try {
          const parsedCv = normalizeCvData(JSON.parse(e.newValue));
          if (parsedCv) {
            setWorkspace(prev => ({
              ...prev,
              documents: prev.documents.map(doc =>
                doc.id === prev.activeId
                  ? { ...doc, data: parsedCv, updatedAt: new Date().toISOString() }
                  : doc
              )
            }));
            setSaveOk(true);
            setSaveLabel("Disinkronkan dari tab lain.");
          }
        } catch {
          // Ignore malformed storage payload.
        }
      } else if ((e.key === PREFS_KEY || e.key === LEGACY_PREFS_KEY) && e.newValue) {
        setPrefs(loadStudioPrefs());
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Ctrl+S local save shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        const res = saveWorkspaceState(workspace);
        setSaveOk(res.ok);
        if (res.ok) {
          setSaveLabel(`Tersimpan pukul ${res.timeLabel}`);
          showToast("Seluruh dokumen tersimpan lokal di perangkat.");
        } else {
          setSaveLabel("Gagal menyimpan ke penyimpanan browser.");
          showToast("Penyimpanan penuh atau diblokir. Unduh cadangan .json.");
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [workspace, showToast]);

  const updateActiveCv = useCallback(
    (nextData: CvData, undoMessage?: string) => {
      const nextWorkspace: WorkspaceState = {
        ...workspace,
        documents: workspace.documents.map(doc =>
          doc.id === activeDoc.id
            ? { ...doc, data: nextData, updatedAt: new Date().toISOString() }
            : doc
        )
      };
      commitWorkspace(nextWorkspace, undoMessage);
    },
    [workspace, activeDoc.id, commitWorkspace]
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

  const handleToggleCvLang = useCallback(() => {
    const nextLang: CvLanguage = cvLang === "en" ? "id" : "en";
    updatePrefs({ cvLang: nextLang });
    const nextWorkspace: WorkspaceState = {
      ...workspace,
      documents: workspace.documents.map(doc =>
        doc.id === activeDoc.id
          ? { ...doc, cvLang: nextLang, updatedAt: new Date().toISOString() }
          : doc
      )
    };
    commitWorkspace(nextWorkspace);
  }, [cvLang, workspace, activeDoc.id, updatePrefs, commitWorkspace]);

  // Multi-CV actions
  const handleSelectDoc = useCallback(
    (id: string) => {
      if (id === workspace.activeId) return;
      commitWorkspace({ ...workspace, activeId: id });
    },
    [workspace, commitWorkspace]
  );

  const handleCreateBlankDoc = useCallback(() => {
    const nextDoc = makeDocument(`CV Baru ${workspace.documents.length + 1}`, getEmptyCv(), cvLang);
    commitWorkspace({
      activeId: nextDoc.id,
      documents: [...workspace.documents, nextDoc]
    });
    showToast(`Dokumen "${nextDoc.title}" dibuat.`);
  }, [workspace.documents, cvLang, commitWorkspace, showToast]);

  const handleCreateSampleDoc = useCallback(() => {
    const nextDoc = makeDocument(
      `Contoh CV ${workspace.documents.length + 1}`,
      getDefaultCv(),
      cvLang
    );
    commitWorkspace({
      activeId: nextDoc.id,
      documents: [...workspace.documents, nextDoc]
    });
    showToast(`Dokumen "${nextDoc.title}" dibuat dari contoh.`);
  }, [workspace.documents, cvLang, commitWorkspace, showToast]);

  const handleDuplicateDoc = useCallback(
    (id: string) => {
      const source = workspace.documents.find(d => d.id === id);
      if (!source) return;
      const copy = makeDocument(`${source.title} (Salinan)`, cloneCvData(source.data), source.cvLang);
      commitWorkspace({
        activeId: copy.id,
        documents: [...workspace.documents, copy]
      });
      showToast(`"${copy.title}" siap disesuaikan.`);
    },
    [workspace.documents, commitWorkspace, showToast]
  );

  const handleRenameDoc = useCallback(
    (id: string, title: string) => {
      const clean = title.trim();
      if (!clean) return;
      commitWorkspace({
        ...workspace,
        documents: workspace.documents.map(d =>
          d.id === id ? { ...d, title: clean, updatedAt: new Date().toISOString() } : d
        )
      });
    },
    [workspace, commitWorkspace]
  );

  const handleDeleteDoc = useCallback(
    (id: string) => {
      if (workspace.documents.length <= 1) return;
      const target = workspace.documents.find(d => d.id === id);
      const remaining = workspace.documents.filter(d => d.id !== id);
      const nextActive = workspace.activeId === id ? remaining[0].id : workspace.activeId;
      commitWorkspace(
        { activeId: nextActive, documents: remaining },
        `Dokumen "${target?.title ?? "CV"}" dihapus.`
      );
    },
    [workspace, commitWorkspace]
  );

  // Section navigation & tether handlers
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

  // Export & Import actions
  const handleExportDocx = useCallback(() => {
    const bytes = buildDocxBytes(cv, cvLang);
    const fileName = `${safeFileBase(cv.header.fullName)}.docx`;
    triggerBlobDownload(
      bytes,
      fileName,
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );
    showToast(`Berhasil mengunduh ${fileName}`);
  }, [cv, cvLang, showToast]);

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

  const handleSaveNow = useCallback(() => {
    const res = saveWorkspaceState(workspace);
    setSaveOk(res.ok);
    if (res.ok) {
      setSaveLabel(`Tersimpan pukul ${res.timeLabel}`);
      showToast("Semua dokumen tersimpan lokal.");
    } else {
      setSaveLabel("Gagal menyimpan ke penyimpanan browser.");
      showToast("Penyimpanan browser penuh atau diblokir.");
    }
  }, [workspace, showToast]);

  const handleLoadSample = useCallback(() => {
    updateActiveCv(getDefaultCv(), "Data contoh dimuat ke CV aktif.");
  }, [updateActiveCv]);

  const handleClearAll = useCallback(() => {
    updateActiveCv(getEmptyCv(), "Seluruh kolom CV aktif dikosongkan.");
  }, [updateActiveCv]);

  const handleImportFile = useCallback(
    async (file: File) => {
      try {
        const lower = file.name.toLowerCase();
        if (lower.endsWith(".json")) {
          const rawJson = JSON.parse(await file.text()) as unknown;
          const importedWs = normalizeWorkspaceState(rawJson);
          if (importedWs) {
            commitWorkspace(importedWs, "Workspace .json berhasil dimuat lokal.");
            return;
          }
          const parsedCv = normalizeCvData(rawJson);
          if (!parsedCv) {
            throw new Error("Struktur JSON tidak sesuai skema Papyrlocal.");
          }
          const nextTitle =
            activeDoc.title === "CV Utama" ? deriveCvTitle(parsedCv) : activeDoc.title;
          const nextWs: WorkspaceState = {
            ...workspace,
            documents: workspace.documents.map(doc =>
              doc.id === activeDoc.id
                ? { ...doc, title: nextTitle, data: parsedCv, updatedAt: new Date().toISOString() }
                : doc
            )
          };
          commitWorkspace(nextWs, "Cadangan .json berhasil dimuat lokal.");
        } else if (lower.endsWith(".docx")) {
          const lines = await extractDocxLines(await file.arrayBuffer());
          const mapped = mapLinesToCv(lines);
          updateActiveCv(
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
    [workspace, activeDoc.id, activeDoc.title, commitWorkspace, updateActiveCv, showToast]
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
    <div className="print-root flex min-h-[100dvh] flex-col bg-[#f1f3f6] text-slate-900">
      <TopToolbar
        layoutMode={layoutMode}
        onLayoutModeChange={setLayoutMode}
        isOffline={isOffline}
        documents={workspace.documents}
        activeDocId={activeDoc.id}
        onSelectDoc={handleSelectDoc}
        onCreateBlankDoc={handleCreateBlankDoc}
        onCreateSampleDoc={handleCreateSampleDoc}
        onDuplicateDoc={handleDuplicateDoc}
        onRenameDoc={handleRenameDoc}
        onDeleteDoc={handleDeleteDoc}
        onImportFile={handleImportFile}
        onSaveNow={handleSaveNow}
        onExportJson={handleExportJson}
        onExportDocx={handleExportDocx}
        onExportPdf={handleExportPdf}
        onLoadSample={handleLoadSample}
        onClearAll={handleClearAll}
      />

      {/* Mobile Document Switcher & Tagline Strip */}
      <div className="no-print flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-1.5 sm:hidden">
        <DocumentSwitcher
          documents={workspace.documents}
          activeId={activeDoc.id}
          onSelect={handleSelectDoc}
          onCreateBlank={handleCreateBlankDoc}
          onCreateSample={handleCreateSampleDoc}
          onDuplicate={handleDuplicateDoc}
          onRename={handleRenameDoc}
          onDelete={handleDeleteDoc}
        />
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded border px-2 py-0.5 text-[10.5px] font-semibold ${
            isOffline
              ? "border-amber-300 bg-amber-50 text-amber-900"
              : "border-emerald-300 bg-emerald-50 text-emerald-900"
          }`}
        >
          {isOffline && <WifiSlash size={10} weight="bold" />}
          <span>{isOffline ? "Offline" : "100% Lokal"}</span>
        </span>
      </div>

      {/* Mobile / Tablet View Tabs */}
      <nav
        aria-label="Navigasi tampilan mobile"
        className="no-print sticky top-14 z-20 grid grid-cols-3 border-b border-slate-300/80 bg-white lg:hidden"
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
        {/* Editor Rail */}
        <div
          ref={editorScrollRef}
          className={`no-print border-slate-300/80 bg-white lg:h-full lg:overflow-y-auto lg:border-r ${
            mobileTab === "editor" ? "block" : "hidden"
          } ${showEditorDesktop ? "lg:block" : "lg:hidden"}`}
        >
          <EditorPane
            scrollRootRef={editorScrollRef}
            cv={cv}
            activeSection={activeSection}
            saveError={!saveOk}
            hasTemplatePlaceholder={hasTemplatePlaceholder}
            onActivateSection={setActiveSection}
            onChange={next => updateActiveCv(next)}
            onChangeWithUndo={(next, msg) => updateActiveCv(next, msg)}
            onClearAll={handleClearAll}
            openSections={openSections}
            onToggleSection={handleToggleSection}
            onSetAllSections={handleSetAllSections}
            onJumpToSection={handleJumpToSection}
            issues={audit.issues}
          />
        </div>

        {/* Drafting Well: Preview & Audit */}
        <div
          className={`print-preview-pane drafting-well flex flex-col items-center gap-3 p-3 sm:p-4 lg:h-full lg:overflow-y-auto print:block ${
            mobileTab === "editor" ? "hidden" : "flex"
          } ${showPreviewDesktop ? "lg:flex" : "lg:hidden"}`}
        >
          {/* Instrument Status & Controls Bar */}
          <div className="no-print flex w-full max-w-[210mm] flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-300/90 bg-white px-3 py-2 text-[12px]">
            <div className={`flex min-w-0 items-center gap-1.5 ${saveOk ? "text-slate-600" : "text-red-700"}`}>
              {saveOk ? (
                <CheckCircle size={15} weight="fill" className="shrink-0 text-emerald-600" />
              ) : (
                <WarningOctagon size={15} weight="fill" className="shrink-0 text-red-700" />
              )}
              <span className="truncate font-medium">{saveLabel}</span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={handleToggleCvLang}
                title="Ubah bahasa judul seksi CV (EN / ID)"
                className="tactile-btn inline-flex h-8 items-center gap-1 rounded-md border border-slate-300 bg-slate-50 px-2 text-[11.5px] font-semibold text-slate-800 transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
              >
                <Translate size={13} weight="bold" />
                <span>CV: {cvLang.toUpperCase()}</span>
              </button>

              <div className="inline-flex h-8 items-center rounded-md border border-slate-300 bg-slate-50">
                <button
                  type="button"
                  onClick={() => stepZoom(-0.1)}
                  aria-label="Perkecil pratinjau"
                  className="inline-flex h-full items-center px-2 text-slate-700 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
                >
                  <MagnifyingGlassMinus size={13} weight="bold" />
                </button>
                <button
                  type="button"
                  onClick={() => updatePrefs({ zoomMode: "fit" })}
                  title="Reset skala ke Fit Width"
                  className="h-full border-x border-slate-300 px-2 text-[11.5px] font-semibold tabular-nums text-slate-800 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
                >
                  {zoomPercentLabel}
                </button>
                <button
                  type="button"
                  onClick={() => stepZoom(0.1)}
                  aria-label="Perbesar pratinjau"
                  className="inline-flex h-full items-center px-2 text-slate-700 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
                >
                  <MagnifyingGlassPlus size={13} weight="bold" />
                </button>
              </div>

              <span
                className={`rounded border px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                  pageCount === 1
                    ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                    : "border-amber-300 bg-amber-50 text-amber-950"
                }`}
              >
                {pageCount === 1 ? "1 Halaman A4" : `${pageCount} Halaman A4`}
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

          {/* Tethered A4 Proof */}
          <div
            className={`w-full print:block ${
              mobileTab === "audit" ? "hidden lg:block" : "block"
            }`}
          >
            <A4PaperPreview
              cv={cv}
              cvLang={cvLang}
              zoomMode={prefs.zoomMode}
              activeSection={activeSection}
              onSelectSection={handleJumpToSection}
              onPageCountChange={setPageCount}
            />
          </div>
        </div>
      </main>

      {/* Non-blocking Toast + Multi-Step Undo */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-4 right-4 z-50 flex max-w-sm items-center gap-3 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-[12.5px] font-medium text-white shadow-xl"
        >
          <span>{toast.message}</span>
          {toast.canUndo && (
            <button
              type="button"
              onClick={handleUndo}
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
