import { CaretDown, CheckCircle, Info, Warning, WarningOctagon } from "@phosphor-icons/react";
import type { AuditResult, CvSectionKey } from "../../types/cv";

interface AuditPanelProps {
  audit: AuditResult;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onJumpToSection: (section: CvSectionKey) => void;
}

export function AuditPanel({
  audit,
  isExpanded,
  onToggleExpand,
  onJumpToSection
}: AuditPanelProps) {
  const highOrMedCount = audit.issues.filter(i => i.sev !== "info").length;

  const scoreTone =
    audit.score >= 85
      ? {
          pill: "bg-emerald-100 text-emerald-900 border-emerald-300",
          bar: "bg-emerald-600",
          label: "Siap ATS"
        }
      : audit.score >= 65
        ? {
            pill: "bg-amber-100 text-amber-950 border-amber-300",
            bar: "bg-amber-600",
            label: "Perlu Perbaikan"
          }
        : {
            pill: "bg-red-100 text-red-950 border-red-300",
            bar: "bg-red-600",
            label: "Perlu Perhatian"
          };

  return (
    <div className="no-print w-full max-w-[210mm] rounded-lg border border-slate-300/90 bg-white">
      <button
        type="button"
        onClick={onToggleExpand}
        aria-expanded={isExpanded}
        className="flex w-full flex-wrap items-center justify-between gap-2.5 rounded-lg px-3.5 py-2.5 text-left transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
      >
        <div className="flex items-center gap-2">
          <CaretDown
            size={14}
            weight="bold"
            className={`text-slate-500 transition-transform duration-150 ${
              isExpanded ? "rotate-0" : "-rotate-90"
            }`}
          />
          <span className="text-[13px] font-bold text-slate-900">Audit Kesiapan ATS</span>
          <span
            className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-bold tabular-nums ${scoreTone.pill}`}
          >
            Skor {audit.score}/100 · {scoreTone.label}
          </span>
        </div>

        <div className="flex items-center gap-3 text-[11.5px] font-medium tabular-nums text-slate-600">
          <span>{audit.metrics.words} kata</span>
          <span>{audit.metrics.bullets} poin</span>
          <span>{highOrMedCount === 0 ? "0 masalah" : `${highOrMedCount} temuan`}</span>
        </div>
      </button>

      {isExpanded && (
        <div className="space-y-2.5 border-t border-slate-200 px-3.5 py-3">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all duration-200 ${scoreTone.bar}`}
              style={{ width: `${audit.score}%` }}
            />
          </div>

          {audit.issues.length === 0 ? (
            <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-[12.5px] font-medium text-emerald-950">
              <CheckCircle size={16} weight="fill" className="shrink-0 text-emerald-700" />
              <span>
                Semua aturan dasar ATS terpenuhi. Tidak ditemukan pelanggaran urutan kronologis,
                format bulan, maupun konsistensi metrik.
              </span>
            </div>
          ) : (
            <ul className="space-y-1.5">
              {audit.issues.map(issue => {
                const badge =
                  issue.sev === "high"
                    ? {
                        cls: "bg-red-50 text-red-950 border-red-200",
                        tag: "KRITIS",
                        icon: (
                          <WarningOctagon size={15} weight="fill" className="shrink-0 text-red-700" />
                        )
                      }
                    : issue.sev === "med"
                      ? {
                          cls: "bg-amber-50 text-amber-950 border-amber-200",
                          tag: "PERINGATAN",
                          icon: <Warning size={15} weight="fill" className="shrink-0 text-amber-700" />
                        }
                      : {
                          cls: "bg-slate-50 text-slate-800 border-slate-200",
                          tag: "SARAN",
                          icon: <Info size={15} weight="fill" className="shrink-0 text-blue-700" />
                        };

                return (
                  <li key={issue.id}>
                    <button
                      type="button"
                      onClick={() => onJumpToSection(issue.section)}
                      aria-label={`Buka seksi ${issue.section}: ${issue.msg}`}
                      className={`flex w-full items-start justify-between gap-2.5 rounded-md border px-2.5 py-2 text-left text-[12px] transition-colors hover:brightness-97 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${badge.cls}`}
                    >
                      <span className="flex items-start gap-2">
                        <span className="mt-0.5">{badge.icon}</span>
                        <span>
                          <strong className="font-bold">[{badge.tag}]</strong> {issue.msg}
                        </span>
                      </span>
                      <span className="shrink-0 text-[11px] font-semibold underline decoration-current/40 underline-offset-2">
                        Buka
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
