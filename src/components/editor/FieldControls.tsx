import { useId, type ReactNode } from "react";
import { ArrowDown, ArrowUp, CaretDown, Plus, Trash } from "@phosphor-icons/react";

const INPUT_BASE_CLASS =
  "w-full rounded-md border bg-white px-2.5 py-1.5 text-[13px] text-slate-900 placeholder:text-slate-500 transition-colors focus:outline-none focus:ring-2";

interface FieldInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: "text" | "email" | "tel";
  error?: string;
}

export function FieldInput({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  error
}: FieldInputProps) {
  const errId = useId();
  return (
    <label className="block space-y-1">
      <span className="block text-[11.5px] font-semibold text-slate-700">{label}</span>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errId : undefined}
        onChange={e => onChange(e.target.value)}
        className={`${INPUT_BASE_CLASS} ${
          error
            ? "border-red-400 focus:border-red-600 focus:ring-red-600/15"
            : "border-slate-300 focus:border-blue-700 focus:ring-blue-700/15"
        }`}
      />
      {error && (
        <span id={errId} className="block text-[11px] font-medium text-red-700">
          {error}
        </span>
      )}
    </label>
  );
}

interface FieldTextareaProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  error?: string;
}

export function FieldTextarea({
  label,
  value,
  onChange,
  placeholder,
  rows = 3,
  error
}: FieldTextareaProps) {
  const errId = useId();
  return (
    <label className="block space-y-1">
      <span className="block text-[11.5px] font-semibold text-slate-700">{label}</span>
      <textarea
        rows={rows}
        value={value}
        placeholder={placeholder}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errId : undefined}
        onChange={e => onChange(e.target.value)}
        className={`${INPUT_BASE_CLASS} min-h-[68px] resize-y leading-relaxed ${
          error
            ? "border-red-400 focus:border-red-600 focus:ring-red-600/15"
            : "border-slate-300 focus:border-blue-700 focus:ring-blue-700/15"
        }`}
      />
      {error && (
        <span id={errId} className="block text-[11px] font-medium text-red-700">
          {error}
        </span>
      )}
    </label>
  );
}

interface SectionAccordionProps {
  id: string;
  title: string;
  count?: number;
  issueCount?: number;
  isOpen: boolean;
  onToggle: () => void;
  children: ReactNode;
}

export function SectionAccordion({
  id,
  title,
  count,
  issueCount = 0,
  isOpen,
  onToggle,
  children
}: SectionAccordionProps) {
  return (
    <section
      id={`section-${id}`}
      className="scroll-mt-28 rounded-lg border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] lg:scroll-mt-24"
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-3 rounded-lg px-3.5 py-2.5 text-left transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
      >
        <div className="flex min-w-0 items-center gap-2">
          <CaretDown
            size={15}
            weight="bold"
            className={`shrink-0 text-slate-500 transition-transform duration-150 ${
              isOpen ? "rotate-0" : "-rotate-90"
            }`}
          />
          <span className="truncate text-[13.5px] font-bold text-slate-900">{title}</span>
          {typeof count === "number" && (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-slate-700">
              {count}
            </span>
          )}
        </div>
        {issueCount > 0 && (
          <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-amber-800">
            {issueCount} catatan
          </span>
        )}
      </button>
      {isOpen && <div className="space-y-3 border-t border-slate-200 p-3.5">{children}</div>}
    </section>
  );
}

interface ItemCardShellProps {
  label: string;
  index: number;
  total: number;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onDelete: () => void;
  children: ReactNode;
}

export function ItemCardShell({
  label,
  index,
  total,
  onMoveUp,
  onMoveDown,
  onDelete,
  children
}: ItemCardShellProps) {
  return (
    <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50/75 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-[12px] font-bold text-slate-800">{label}</span>
        <div className="flex items-center gap-1">
          {onMoveUp && (
            <button
              type="button"
              onClick={onMoveUp}
              disabled={index === 0}
              title="Pindah ke atas"
              aria-label="Pindah ke atas"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 disabled:cursor-not-allowed disabled:opacity-40 sm:h-7 sm:w-7"
            >
              <ArrowUp size={13} weight="bold" />
            </button>
          )}
          {onMoveDown && (
            <button
              type="button"
              onClick={onMoveDown}
              disabled={index >= total - 1}
              title="Pindah ke bawah"
              aria-label="Pindah ke bawah"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 disabled:cursor-not-allowed disabled:opacity-40 sm:h-7 sm:w-7"
            >
              <ArrowDown size={13} weight="bold" />
            </button>
          )}
          <button
            type="button"
            onClick={onDelete}
            title="Hapus entri"
            aria-label="Hapus entri"
            className="ml-1 inline-flex h-9 items-center gap-1 rounded-md border border-red-200 bg-white px-2.5 text-[11.5px] font-semibold text-red-700 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 sm:h-7 sm:px-2"
          >
            <Trash size={13} weight="bold" />
            <span>Hapus</span>
          </button>
        </div>
      </div>
      {children}
    </div>
  );
}

interface BulletListEditorProps {
  bullets: string[];
  onChange: (nextBullets: string[], removedNonEmptyBullet?: string) => void;
}

export function BulletListEditor({ bullets, onChange }: BulletListEditorProps) {
  const updateAt = (idx: number, val: string) => {
    const next = [...bullets];
    next[idx] = val;
    onChange(next);
  };

  const moveAt = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= bullets.length) return;
    const next = [...bullets];
    const tmp = next[idx];
    next[idx] = next[target];
    next[target] = tmp;
    onChange(next);
  };

  const removeAt = (idx: number) => {
    const targetVal = bullets[idx] ?? "";
    onChange(
      bullets.filter((_, i) => i !== idx),
      targetVal.trim() ? targetVal : undefined
    );
  };

  return (
    <div className="space-y-1.5 pt-1">
      <div className="flex items-center justify-between">
        <span className="text-[11.5px] font-semibold text-slate-700">Poin Dampak / Detail</span>
        <span className="text-[11px] text-slate-500">Awali dengan kata kerja aktif</span>
      </div>
      {bullets.map((bTxt, bi) => (
        <div key={bi} className="flex items-start gap-1.5">
          <textarea
            rows={2}
            value={bTxt}
            placeholder="Contoh: Built responsive UI in React, reducing load time by 35%."
            onChange={e => updateAt(bi, e.target.value)}
            className={`${INPUT_BASE_CLASS} min-h-[44px] flex-1 resize-y border-slate-300 text-[12.5px] focus:border-blue-700 focus:ring-blue-700/15`}
          />
          <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
            {bullets.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => moveAt(bi, -1)}
                  disabled={bi === 0}
                  title="Naikkan poin"
                  aria-label="Naikkan poin"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowUp size={12} weight="bold" />
                </button>
                <button
                  type="button"
                  onClick={() => moveAt(bi, 1)}
                  disabled={bi >= bullets.length - 1}
                  title="Turunkan poin"
                  aria-label="Turunkan poin"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowDown size={12} weight="bold" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => removeAt(bi)}
              title="Hapus poin"
              aria-label="Hapus poin"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-red-200 bg-white text-red-700 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
            >
              <Trash size={13} weight="bold" />
            </button>
          </div>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...bullets, ""])}
        className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[11.5px] font-semibold text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 active:scale-[0.98]"
      >
        <Plus size={12} weight="bold" />
        <span>Tambah Poin</span>
      </button>
    </div>
  );
}
