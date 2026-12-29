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
  isActive: boolean;
  onToggle: () => void;
  onFocusSection: () => void;
  children: ReactNode;
}

export function SectionAccordion({
  id,
  title,
  count,
  issueCount = 0,
  isOpen,
  isActive,
  onToggle,
  onFocusSection,
  children
}: SectionAccordionProps) {
  return (
    <section
      id={`section-${id}`}
      data-section-key={id}
      onFocusCapture={onFocusSection}
      className={`scroll-mt-28 border-b border-slate-200 bg-white transition-colors lg:scroll-mt-24 ${
        isActive ? "border-l-2 border-l-blue-700" : "border-l-2 border-l-transparent"
      }`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-700"
      >
        <div className="flex min-w-0 items-center gap-2">
          <CaretDown
            size={14}
            weight="bold"
            className={`shrink-0 text-slate-500 transition-transform duration-150 ${
              isOpen ? "rotate-0" : "-rotate-90"
            }`}
          />
          <span className="truncate text-[13.5px] font-bold text-slate-900">{title}</span>
          {typeof count === "number" && (
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-slate-700">
              {count}
            </span>
          )}
        </div>
        {issueCount > 0 && (
          <span className="shrink-0 rounded bg-amber-100 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-amber-900">
            {issueCount} catatan
          </span>
        )}
      </button>
      {isOpen && <div className="space-y-4 border-t border-slate-100 px-4 pb-4 pt-3">{children}</div>}
    </section>
  );
}

interface ItemCardShellProps {
  itemId: string;
  label: string;
  index: number;
  total: number;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onDelete: () => void;
  children: ReactNode;
}

export function ItemCardShell({
  itemId,
  label,
  index,
  total,
  onMoveUp,
  onMoveDown,
  onDelete,
  children
}: ItemCardShellProps) {
  return (
    <div
      data-item-id={itemId}
      className="space-y-2.5 border-l-2 border-slate-200 pl-3.5 pt-1 pb-2"
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
        <span className="truncate text-[12px] font-bold text-slate-800">{label}</span>
        <div className="flex shrink-0 items-center">
          <div className="flex items-center gap-1">
            {onMoveUp && (
              <button
                type="button"
                onClick={onMoveUp}
                disabled={index === 0}
                title="Pindah ke atas"
                aria-label="Pindah ke atas"
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 disabled:cursor-not-allowed disabled:opacity-35 sm:h-7 sm:w-7"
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
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 disabled:cursor-not-allowed disabled:opacity-35 sm:h-7 sm:w-7"
              >
                <ArrowDown size={13} weight="bold" />
              </button>
            )}
          </div>
          <div className="ml-2.5 border-l border-slate-200 pl-2.5">
            <button
              type="button"
              onClick={onDelete}
              title="Hapus entri"
              aria-label="Hapus entri"
              className="inline-flex h-10 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-[11.5px] font-semibold text-red-700 transition-colors hover:border-red-300 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 sm:h-7 sm:px-2"
            >
              <Trash size={13} weight="bold" />
              <span>Hapus</span>
            </button>
          </div>
        </div>
      </div>
      {children}
    </div>
  );
}

interface BulletListEditorProps {
  bullets: string[];
  onChange: (nextBullets: string[], removedNonEmptyBullet?: string) => void;
  getBulletError?: (bullet: string) => string | undefined;
}

export function BulletListEditor({ bullets, onChange, getBulletError }: BulletListEditorProps) {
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
    <div className="space-y-2 pt-1">
      <div className="flex items-center justify-between">
        <span className="text-[11.5px] font-semibold text-slate-700">Poin Pencapaian / Detail</span>
        <span className="text-[11px] text-slate-500">Awali kata kerja aktif</span>
      </div>
      {bullets.map((bTxt, bi) => {
        const err = getBulletError?.(bTxt);
        return (
          <div key={bi} className="space-y-1">
            <div className="flex items-start gap-1.5">
              <textarea
                rows={2}
                value={bTxt}
                aria-invalid={Boolean(err)}
                placeholder="Contoh: Membangun antarmuka React responsif, memangkas waktu muat 35%."
                onChange={e => updateAt(bi, e.target.value)}
                className={`${INPUT_BASE_CLASS} min-h-[44px] flex-1 resize-y text-[12.5px] ${
                  err
                    ? "border-amber-400 focus:border-amber-600 focus:ring-amber-600/15"
                    : "border-slate-300 focus:border-blue-700 focus:ring-blue-700/15"
                }`}
              />
              <div className="flex shrink-0 items-start gap-1">
                {bullets.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => moveAt(bi, -1)}
                      disabled={bi === 0}
                      title="Naikkan poin"
                      aria-label="Naikkan poin"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 disabled:cursor-not-allowed disabled:opacity-35 sm:h-8 sm:w-8"
                    >
                      <ArrowUp size={12} weight="bold" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveAt(bi, 1)}
                      disabled={bi >= bullets.length - 1}
                      title="Turunkan poin"
                      aria-label="Turunkan poin"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 disabled:cursor-not-allowed disabled:opacity-35 sm:h-8 sm:w-8"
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
                  className="ml-1 inline-flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 bg-white text-red-700 transition-colors hover:border-red-300 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 sm:h-8 sm:w-8"
                >
                  <Trash size={13} weight="bold" />
                </button>
              </div>
            </div>
            {err && <span className="block text-[11px] font-medium text-amber-800">{err}</span>}
          </div>
        );
      })}
      <button
        type="button"
        onClick={() => onChange([...bullets, ""])}
        className="tactile-btn inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[11.5px] font-semibold text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
      >
        <Plus size={12} weight="bold" />
        <span>Tambah Poin</span>
      </button>
    </div>
  );
}
