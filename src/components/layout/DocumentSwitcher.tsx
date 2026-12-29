import { useEffect, useRef, useState } from "react";
import {
  CaretDown,
  Check,
  Copy,
  FilePlus,
  Files,
  PencilSimple,
  Trash
} from "@phosphor-icons/react";
import type { CvDocument } from "../../types/cv";

interface DocumentSwitcherProps {
  documents: CvDocument[];
  activeId: string;
  onSelect: (id: string) => void;
  onCreateBlank: () => void;
  onCreateSample: () => void;
  onDuplicate: (id: string) => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
}

export function DocumentSwitcher({
  documents,
  activeId,
  onSelect,
  onCreateBlank,
  onCreateSample,
  onDuplicate,
  onRename,
  onDelete
}: DocumentSwitcherProps) {
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);

  const activeDoc = documents.find(d => d.id === activeId) ?? documents[0];

  useEffect(() => {
    if (!open) {
      setEditingId(null);
      return;
    }
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (editingId) {
          setEditingId(null);
        } else {
          setOpen(false);
          triggerRef.current?.focus();
        }
      }
    };
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, editingId]);

  useEffect(() => {
    if (editingId) {
      requestAnimationFrame(() => {
        renameInputRef.current?.focus();
        renameInputRef.current?.select();
      });
    }
  }, [editingId]);

  const commitRename = () => {
    if (editingId && draftTitle.trim()) {
      onRename(editingId, draftTitle.trim());
    }
    setEditingId(null);
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(prev => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
        title="Kelola dan ganti dokumen CV lokal"
        className="tactile-btn inline-flex h-8.5 max-w-[200px] items-center gap-1.5 rounded-md border border-slate-300 bg-slate-50 px-2.5 text-[12px] font-semibold text-slate-800 transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
      >
        <Files size={14} weight="bold" className="shrink-0 text-blue-700" />
        <span className="truncate">{activeDoc?.title ?? "CV Utama"}</span>
        <span className="rounded bg-slate-200/80 px-1.5 py-0.2 text-[10.5px] font-bold tabular-nums text-slate-700">
          {documents.length}
        </span>
        <CaretDown
          size={12}
          weight="bold"
          className={`shrink-0 text-slate-500 transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Daftar dokumen CV lokal"
          className="fixed left-3 right-3 top-[6.25rem] z-50 rounded-lg border border-slate-300 bg-white shadow-xl sm:absolute sm:left-0 sm:right-auto sm:top-full sm:mt-1.5 sm:w-80"
        >
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3 py-2">
            <div>
              <p className="text-[12px] font-bold text-slate-900">Folio Dokumen Lokal</p>
              <p className="text-[10.5px] text-slate-600">
                Tersimpan di perangkat ini ({documents.length} CV)
              </p>
            </div>
          </div>

          <ul className="max-h-64 divide-y divide-slate-100 overflow-y-auto p-1.5">
            {documents.map(doc => {
              const isActive = doc.id === activeId;
              const isEditing = editingId === doc.id;
              return (
                <li
                  key={doc.id}
                  className={`flex items-center justify-between gap-2 rounded-md px-2 py-1.5 transition-colors ${
                    isActive ? "bg-blue-50/80" : "hover:bg-slate-50"
                  }`}
                >
                  {isEditing ? (
                    <form
                      className="flex flex-1 items-center gap-1.5"
                      onSubmit={e => {
                        e.preventDefault();
                        commitRename();
                      }}
                    >
                      <input
                        ref={renameInputRef}
                        type="text"
                        value={draftTitle}
                        onChange={e => setDraftTitle(e.target.value)}
                        onBlur={commitRename}
                        aria-label="Nama dokumen baru"
                        className="w-full rounded border border-blue-600 bg-white px-2 py-1 text-[12px] font-medium text-slate-900 focus:outline-none"
                      />
                      <button
                        type="submit"
                        aria-label="Simpan nama dokumen"
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded bg-blue-700 text-white hover:bg-blue-800"
                      >
                        <Check size={13} weight="bold" />
                      </button>
                    </form>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onSelect(doc.id);
                          setOpen(false);
                        }}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
                      >
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${
                            isActive ? "bg-blue-700" : "bg-slate-300"
                          }`}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[12.5px] font-semibold text-slate-900">
                            {doc.title}
                          </div>
                          <div className="text-[10.5px] tabular-nums text-slate-500">
                            {doc.cvLang.toUpperCase()} ·{" "}
                            {doc.data.experience.length} pengalaman ·{" "}
                            {doc.data.projects.length} proyek
                          </div>
                        </div>
                      </button>

                      <div className="flex shrink-0 items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(doc.id);
                            setDraftTitle(doc.title);
                          }}
                          title="Ganti nama CV"
                          aria-label={`Ganti nama ${doc.title}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
                        >
                          <PencilSimple size={13} weight="bold" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicate(doc.id)}
                          title="Duplikat CV"
                          aria-label={`Duplikat ${doc.title}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
                        >
                          <Copy size={13} weight="bold" />
                        </button>
                        {documents.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDelete(doc.id)}
                            title="Hapus CV"
                            aria-label={`Hapus ${doc.title}`}
                            className="ml-1 inline-flex h-7 w-7 items-center justify-center rounded text-red-700 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                          >
                            <Trash size={13} weight="bold" />
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="grid grid-cols-2 gap-1.5 border-t border-slate-200 bg-slate-50 p-2">
            <button
              type="button"
              onClick={() => {
                onCreateBlank();
                setOpen(false);
              }}
              className="tactile-btn inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[11.5px] font-semibold text-slate-800 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
            >
              <FilePlus size={13} weight="bold" className="text-blue-700" />
              <span>CV Kosong</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onCreateSample();
                setOpen(false);
              }}
              className="tactile-btn inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[11.5px] font-semibold text-slate-800 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
            >
              <Files size={13} weight="bold" className="text-slate-600" />
              <span>Dari Contoh</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
