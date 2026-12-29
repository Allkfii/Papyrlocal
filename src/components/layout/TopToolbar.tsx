import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import {
  ArrowCounterClockwise,
  DotsThreeVertical,
  DownloadSimple,
  Eraser,
  FileArrowDown,
  FilePdf,
  FolderOpen,
  WifiSlash
} from "@phosphor-icons/react";

export type DesktopLayoutMode = "split" | "editor" | "preview";

interface TopToolbarProps {
  layoutMode: DesktopLayoutMode;
  onLayoutModeChange: (mode: DesktopLayoutMode) => void;
  isOffline: boolean;
  onImportFile: (file: File) => void;
  onExportJson: () => void;
  onExportDocx: () => void;
  onExportPdf: () => void;
  onLoadSample: () => void;
  onClearAll: () => void;
}

export function TopToolbar({
  layoutMode,
  onLayoutModeChange,
  isOffline,
  onImportFile,
  onExportJson,
  onExportDocx,
  onExportPdf,
  onLoadSample,
  onClearAll
}: TopToolbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuListRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    const rafId = requestAnimationFrame(() => {
      const firstItem = menuListRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]');
      firstItem?.focus();
    });

    const handlePointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const handleMenuKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(
      menuListRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? []
    ).filter(el => el.offsetParent !== null);
    if (items.length === 0) return;

    const currentIdx = items.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      items[(currentIdx + 1) % items.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      items[(currentIdx - 1 + items.length) % items.length]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      items[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      items[items.length - 1]?.focus();
    }
  };

  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-[1680px] items-center justify-between gap-2 px-3 sm:px-4">
        {/* Brand */}
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-slate-900 text-white shadow-xs">
            <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" aria-hidden="true">
              <path
                fill="currentColor"
                d="M6 2h8l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm7 1.5V8h4.5L13 3.5zM7.5 11h9v1.6h-9V11zm0 3.2h9v1.6h-9v-1.6zm0 3.2h6v1.6h-6v-1.6z"
              />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-[14.5px] font-bold leading-tight tracking-tight text-slate-900">
                Papyrlocal
              </h1>
              <span
                className={`hidden items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold sm:inline-flex ${
                  isOffline
                    ? "border-amber-200 bg-amber-50 text-amber-800"
                    : "border-emerald-200 bg-emerald-50 text-emerald-800"
                }`}
                title="Seluruh pemrosesan dokumen berjalan 100% lokal di perangkat Anda."
              >
                {isOffline && <WifiSlash size={11} weight="bold" />}
                <span>{isOffline ? "Offline Lokal" : "100% Lokal"}</span>
              </span>
            </div>
            <p className="hidden truncate text-[11px] font-medium leading-tight text-slate-600 sm:block">
              Your documents, your device. Free and open source.
            </p>
          </div>
        </div>

        {/* Desktop Layout Mode Switch */}
        <div
          role="group"
          aria-label="Mode tampilan desktop"
          className="hidden items-center rounded-md border border-slate-200 bg-slate-100 p-0.5 lg:inline-flex"
        >
          {(
            [
              ["editor", "Editor"],
              ["split", "Split"],
              ["preview", "Pratinjau"]
            ] as const
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => onLayoutModeChange(mode)}
              className={`whitespace-nowrap rounded px-2.5 py-1 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${
                layoutMode === mode
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.docx,application/json,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="hidden"
            onChange={e => {
              const file = e.target.files?.[0];
              if (file) onImportFile(file);
              e.target.value = "";
            }}
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Impor cadangan .json atau dokumen .docx"
            className="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-md border border-slate-300 bg-white px-2 text-[12px] font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 active:scale-[0.98] sm:h-8.5 sm:gap-1.5 sm:px-2.5"
          >
            <FolderOpen size={14} weight="bold" className="text-slate-600" />
            <span>Impor</span>
          </button>

          <button
            type="button"
            onClick={onExportJson}
            title="Unduh cadangan data .json"
            className="hidden h-8.5 items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-2.5 text-[12px] font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 active:scale-[0.98] md:inline-flex"
          >
            <FileArrowDown size={14} weight="bold" className="text-slate-600" />
            <span>JSON</span>
          </button>

          <button
            type="button"
            onClick={onExportDocx}
            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-md bg-blue-700 px-2.5 text-[12px] font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-1 active:scale-[0.98] sm:h-8.5 sm:px-3"
          >
            <DownloadSimple size={14} weight="bold" />
            <span>.docx</span>
          </button>

          <button
            type="button"
            onClick={onExportPdf}
            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-md bg-slate-900 px-2.5 text-[12px] font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-1 active:scale-[0.98] sm:h-8.5 sm:px-3"
          >
            <FilePdf size={14} weight="bold" />
            <span>PDF</span>
          </button>

          {/* Overflow actions */}
          <div ref={menuRef} className="relative">
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMenuOpen(prev => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label="Opsi data lainnya"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 sm:h-8.5 sm:w-8.5"
            >
              <DotsThreeVertical size={16} weight="bold" />
            </button>

            {menuOpen && (
              <div
                ref={menuListRef}
                role="menu"
                onKeyDown={handleMenuKeyDown}
                className="fixed right-3 top-14 z-50 w-52 rounded-lg border border-slate-200 bg-white p-1.5 shadow-lg sm:right-4"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onExportJson();
                    setMenuOpen(false);
                    menuButtonRef.current?.focus();
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-[12.5px] font-medium text-slate-800 hover:bg-slate-100 focus-visible:bg-slate-100 focus-visible:outline-none md:hidden"
                >
                  <FileArrowDown size={15} weight="bold" className="text-slate-600" />
                  <span>Cadangan .json</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onLoadSample();
                    setMenuOpen(false);
                    menuButtonRef.current?.focus();
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-[12.5px] font-medium text-slate-800 hover:bg-slate-100 focus-visible:bg-slate-100 focus-visible:outline-none"
                >
                  <ArrowCounterClockwise size={15} weight="bold" className="text-slate-600" />
                  <span>Muat Contoh CV</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onClearAll();
                    setMenuOpen(false);
                    menuButtonRef.current?.focus();
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-[12.5px] font-medium text-red-700 hover:bg-red-50 focus-visible:bg-red-50 focus-visible:outline-none"
                >
                  <Eraser size={15} weight="bold" />
                  <span>Kosongkan Semua</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
