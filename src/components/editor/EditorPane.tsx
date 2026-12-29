import { useEffect, useRef, type RefObject } from "react";
import {
  ArrowsInLineVertical,
  ArrowsOutLineVertical,
  Plus,
  WarningCircle,
  WarningOctagon
} from "@phosphor-icons/react";
import type { AuditIssue, CvCredential, CvData, CvSectionKey } from "../../types/cv";
import { EDITOR_SECTION_META, uid } from "../../lib/cv/defaults";
import {
  BulletListEditor,
  FieldInput,
  FieldTextarea,
  ItemCardShell,
  SectionAccordion
} from "./FieldControls";

interface EditorPaneProps {
  scrollRootRef: RefObject<HTMLDivElement | null>;
  cv: CvData;
  activeSection: CvSectionKey;
  saveError: boolean;
  hasTemplatePlaceholder: boolean;
  onActivateSection: (key: CvSectionKey) => void;
  onChange: (next: CvData) => void;
  onChangeWithUndo: (next: CvData, undoMessage: string) => void;
  onClearAll: () => void;
  openSections: Record<CvSectionKey, boolean>;
  onToggleSection: (key: CvSectionKey) => void;
  onSetAllSections: (open: boolean) => void;
  onJumpToSection: (key: CvSectionKey) => void;
  issues: AuditIssue[];
}

const BAD_MONTH_TEST =
  /\b(January|February|March|April|June|July|August|September|October|November|December|Sept)\b/i;
const PASSIVE_BULLET_TEST =
  /^(Selected as|Honored chosen|Responsible for|Helped with|Was part of)/i;

function getDateError(val: string): string | undefined {
  return BAD_MONTH_TEST.test(val) ? "Gunakan singkatan bulan 3 huruf (Jan–Dec)." : undefined;
}

function getBulletError(val: string): string | undefined {
  return PASSIVE_BULLET_TEST.test(val.trim())
    ? "Awali dengan kata kerja aktif berdampak (Built, Led, Grew)."
    : undefined;
}

function moveInArray<T>(arr: T[], idx: number, dir: -1 | 1): T[] {
  const target = idx + dir;
  if (target < 0 || target >= arr.length) return arr;
  const copy = [...arr];
  const tmp = copy[idx];
  copy[idx] = copy[target];
  copy[target] = tmp;
  return copy;
}

function updateInArray<T>(arr: T[], idx: number, patch: Partial<T>): T[] {
  return arr.map((item, i) => (i === idx ? { ...item, ...patch } : item));
}

function removeInArray<T>(arr: T[], idx: number): T[] {
  return arr.filter((_, i) => i !== idx);
}

function SectionIssueNote({ items }: { items: AuditIssue[] }) {
  const actionable = items.filter(i => i.sev !== "info");
  if (actionable.length === 0) return null;
  return (
    <div className="space-y-1 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-950">
      {actionable.map(issue => (
        <div key={issue.id} className="flex items-start gap-1.5">
          <WarningCircle size={14} weight="fill" className="mt-0.5 shrink-0 text-amber-700" />
          <span>{issue.msg}</span>
        </div>
      ))}
    </div>
  );
}

export function EditorPane({
  scrollRootRef,
  cv,
  activeSection,
  saveError,
  hasTemplatePlaceholder,
  onActivateSection,
  onChange,
  onChangeWithUndo,
  onClearAll,
  openSections,
  onToggleSection,
  onSetAllSections,
  onJumpToSection,
  issues
}: EditorPaneProps) {
  const pendingFocusIdRef = useRef<string | null>(null);

  useEffect(() => {
    const id = pendingFocusIdRef.current;
    if (!id) return;
    pendingFocusIdRef.current = null;
    requestAnimationFrame(() => {
      const card = document.querySelector(`[data-item-id="${id}"]`);
      const field = card?.querySelector<HTMLInputElement | HTMLTextAreaElement>("input, textarea");
      field?.focus();
    });
  });

  // Scroll-spy keeps Navigasi Seksi synchronized when user scrolls manually
  useEffect(() => {
    const root = scrollRootRef.current;
    if (!root || typeof IntersectionObserver === "undefined") return;

    const sections = Array.from(root.querySelectorAll<HTMLElement>("[data-section-key]"));
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      entries => {
        const visible = entries
          .filter(e => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        const topEntry = visible[0];
        const key = topEntry?.target.getAttribute("data-section-key") as CvSectionKey | null;
        if (key) onActivateSection(key);
      },
      {
        root,
        rootMargin: "-15% 0px -70% 0px",
        threshold: 0
      }
    );

    sections.forEach(sec => observer.observe(sec));
    return () => observer.disconnect();
  }, [scrollRootRef, onActivateSection]);

  const issuesBySection = EDITOR_SECTION_META.reduce<Record<CvSectionKey, AuditIssue[]>>(
    (acc, meta) => {
      acc[meta.key] = issues.filter(i => i.section === meta.key);
      return acc;
    },
    {
      header: [],
      summary: [],
      education: [],
      experience: [],
      projects: [],
      skills: [],
      certifications: [],
      awards: []
    }
  );

  const anyOpen = Object.values(openSections).some(Boolean);

  const getCount = (key: CvSectionKey): number | undefined => {
    switch (key) {
      case "education":
        return cv.education.length;
      case "experience":
        return cv.experience.length;
      case "projects":
        return cv.projects.length;
      case "skills":
        return cv.skills.length;
      case "certifications":
        return cv.certifications.length;
      case "awards":
        return cv.awards.length;
      default:
        return undefined;
    }
  };

  const updateHeader = (field: keyof CvData["header"], value: string) => {
    onChange({
      ...cv,
      header: { ...cv.header, [field]: value }
    });
  };

  const nameError = !cv.header.fullName.trim() ? "Nama lengkap wajib diisi." : undefined;
  const emailError =
    cv.header.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cv.header.email.trim())
      ? "Format email tidak valid."
      : !cv.header.email.trim()
        ? "Email wajib diisi."
        : undefined;
  const phoneError =
    cv.header.phone.trim() && !cv.header.phone.trim().startsWith("+")
      ? "Sebaiknya awali dengan kode negara (contoh: +62)."
      : undefined;

  const credentialConfigs: Array<{
    key: "certifications" | "awards";
    title: string;
    itemLabel: string;
    addLabel: string;
  }> = [
    {
      key: "certifications",
      title: "Sertifikasi & Lisensi",
      itemLabel: "Sertifikasi",
      addLabel: "Tambah Sertifikasi"
    },
    {
      key: "awards",
      title: "Penghargaan & Beasiswa",
      itemLabel: "Penghargaan",
      addLabel: "Tambah Penghargaan"
    }
  ];

  return (
    <div className="flex flex-col">
      {/* Sticky Instrument Section Navigator */}
      <div className="sticky top-0 z-10 border-b border-slate-300/80 bg-[#f6f7f9]/95 px-3 py-2.5 backdrop-blur-xs sm:px-4">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[11px] font-bold tracking-wide text-slate-600 uppercase">
            Navigasi Seksi
          </span>
          <button
            type="button"
            onClick={() => onSetAllSections(!anyOpen)}
            className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold text-slate-700 transition-colors hover:bg-slate-200/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
          >
            {anyOpen ? (
              <>
                <ArrowsInLineVertical size={12} weight="bold" />
                <span>Tutup Semua</span>
              </>
            ) : (
              <>
                <ArrowsOutLineVertical size={12} weight="bold" />
                <span>Buka Semua</span>
              </>
            )}
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {EDITOR_SECTION_META.map(meta => {
            const count = getCount(meta.key);
            const hasWarn = issuesBySection[meta.key].some(i => i.sev !== "info");
            const isActive = activeSection === meta.key;
            return (
              <button
                key={meta.key}
                type="button"
                onClick={() => onJumpToSection(meta.key)}
                className={`tactile-btn inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11.5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${
                  isActive
                    ? "border-blue-700 bg-blue-700 text-white"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                <span>{meta.shortLabel}</span>
                {typeof count === "number" && (
                  <span
                    className={`tabular-nums text-[10.5px] ${
                      isActive ? "text-blue-100" : "text-slate-500"
                    }`}
                  >
                    {count}
                  </span>
                )}
                {hasWarn && (
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isActive ? "bg-amber-300" : "bg-amber-600"
                    }`}
                    aria-label="Ada catatan ATS"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Notices */}
      {saveError && (
        <div
          role="alert"
          className="flex items-start gap-2 border-b border-red-200 bg-red-50 px-4 py-2.5 text-[12px] font-medium text-red-900"
        >
          <WarningOctagon size={16} weight="fill" className="mt-0.5 shrink-0 text-red-700" />
          <span>
            Gagal menyimpan ke penyimpanan lokal browser (kuota penuh atau diblokir). Unduh
            cadangan <strong>.json</strong> agar perubahan Anda tidak hilang.
          </span>
        </div>
      )}

      {hasTemplatePlaceholder && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-200 bg-blue-50 px-4 py-2.5 text-[12px] text-blue-950">
          <span>
            <strong>Data contoh aktif.</strong> Langsung ubah kolom di bawah atau mulai dari
            lembar kosong.
          </span>
          <button
            type="button"
            onClick={onClearAll}
            className="tactile-btn shrink-0 rounded-md border border-blue-300 bg-white px-2.5 py-1 text-[11.5px] font-semibold text-blue-800 transition-colors hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
          >
            Kosongkan &amp; Mulai Baru
          </button>
        </div>
      )}

      {/* 1. Header & Kontak */}
      <SectionAccordion
        id="header"
        title="Header & Kontak"
        isOpen={openSections.header}
        isActive={activeSection === "header"}
        issueCount={issuesBySection.header.filter(i => i.sev !== "info").length}
        onToggle={() => onToggleSection("header")}
        onFocusSection={() => onActivateSection("header")}
      >
        <SectionIssueNote items={issuesBySection.header} />
        <FieldInput
          label="Nama Lengkap"
          value={cv.header.fullName}
          placeholder="NAMA LENGKAP ANDA"
          error={nameError}
          onChange={v => updateHeader("fullName", v)}
        />
        <FieldInput
          label="Headline / Posisi"
          value={cv.header.headline}
          placeholder="Fullstack Developer  |  UI/UX Designer"
          onChange={v => updateHeader("headline", v)}
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FieldInput
            label="Kota, Negara"
            value={cv.header.location}
            placeholder="Jakarta, Indonesia"
            onChange={v => updateHeader("location", v)}
          />
          <FieldInput
            label="Nomor Telepon (+62...)"
            type="tel"
            value={cv.header.phone}
            placeholder="+62 812 3456 7890"
            error={phoneError}
            onChange={v => updateHeader("phone", v)}
          />
          <FieldInput
            label="Email"
            type="email"
            value={cv.header.email}
            placeholder="nama.anda@email.com"
            error={emailError}
            onChange={v => updateHeader("email", v)}
          />
          <FieldInput
            label="LinkedIn (tanpa https://)"
            value={cv.header.linkedin}
            placeholder="linkedin.com/in/username"
            onChange={v => updateHeader("linkedin", v)}
          />
          <FieldInput
            label="GitHub"
            value={cv.header.github}
            placeholder="github.com/username"
            onChange={v => updateHeader("github", v)}
          />
          <FieldInput
            label="Portofolio / Situs"
            value={cv.header.portfolio}
            placeholder="portfolio-anda.com"
            onChange={v => updateHeader("portfolio", v)}
          />
        </div>
      </SectionAccordion>

      {/* 2. Ringkasan Profesional */}
      <SectionAccordion
        id="summary"
        title="Ringkasan Profesional"
        isOpen={openSections.summary}
        isActive={activeSection === "summary"}
        issueCount={issuesBySection.summary.filter(i => i.sev !== "info").length}
        onToggle={() => onToggleSection("summary")}
        onFocusSection={() => onActivateSection("summary")}
      >
        <SectionIssueNote items={issuesBySection.summary} />
        <FieldTextarea
          label="Ringkasan (2 sampai 4 kalimat fokus)"
          value={cv.summary}
          rows={4}
          placeholder="Tuliskan latar belakang singkat, keahlian utama, dan hasil terukur yang relevan dengan target posisi."
          onChange={v => onChange({ ...cv, summary: v })}
        />
      </SectionAccordion>

      {/* 3. Pendidikan */}
      <SectionAccordion
        id="education"
        title="Pendidikan"
        count={cv.education.length}
        isOpen={openSections.education}
        isActive={activeSection === "education"}
        issueCount={issuesBySection.education.filter(i => i.sev !== "info").length}
        onToggle={() => onToggleSection("education")}
        onFocusSection={() => onActivateSection("education")}
      >
        <SectionIssueNote items={issuesBySection.education} />
        {cv.education.length === 0 && (
          <p className="rounded-md border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-[12.5px] text-slate-600">
            Belum ada riwayat pendidikan. Tambahkan pendidikan terakhir atau yang sedang ditempuh.
          </p>
        )}
        <div className="divide-y divide-slate-200">
          {cv.education.map((ed, idx) => (
            <div key={ed.id} className={idx > 0 ? "pt-3" : ""}>
              <ItemCardShell
                itemId={ed.id}
                label={`Pendidikan #${idx + 1}${ed.degree ? ` — ${ed.degree}` : ""}`}
                index={idx}
                total={cv.education.length}
                onMoveUp={() => onChange({ ...cv, education: moveInArray(cv.education, idx, -1) })}
                onMoveDown={() => onChange({ ...cv, education: moveInArray(cv.education, idx, 1) })}
                onDelete={() =>
                  onChangeWithUndo(
                    { ...cv, education: removeInArray(cv.education, idx) },
                    `Pendidikan "${ed.degree || `#${idx + 1}`}" dihapus.`
                  )
                }
              >
                <FieldInput
                  label="Gelar / Program Studi"
                  value={ed.degree}
                  placeholder="S.Kom. Teknik Informatika"
                  onChange={v =>
                    onChange({ ...cv, education: updateInArray(cv.education, idx, { degree: v }) })
                  }
                />
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <FieldInput
                    label="Institusi"
                    value={ed.institution}
                    onChange={v =>
                      onChange({
                        ...cv,
                        education: updateInArray(cv.education, idx, { institution: v })
                      })
                    }
                  />
                  <FieldInput
                    label="Kota"
                    value={ed.location}
                    onChange={v =>
                      onChange({
                        ...cv,
                        education: updateInArray(cv.education, idx, { location: v })
                      })
                    }
                  />
                  <FieldInput
                    label="Mulai (contoh: Aug 2024)"
                    value={ed.startDate}
                    error={getDateError(ed.startDate)}
                    onChange={v =>
                      onChange({
                        ...cv,
                        education: updateInArray(cv.education, idx, { startDate: v })
                      })
                    }
                  />
                  <FieldInput
                    label="Selesai (contoh: Expected Jul 2028)"
                    value={ed.endDate}
                    error={getDateError(ed.endDate)}
                    onChange={v =>
                      onChange({
                        ...cv,
                        education: updateInArray(cv.education, idx, { endDate: v })
                      })
                    }
                  />
                </div>
                <BulletListEditor
                  bullets={ed.bullets}
                  onChange={(bullets, removed) => {
                    const next = {
                      ...cv,
                      education: updateInArray(cv.education, idx, { bullets })
                    };
                    if (removed) onChangeWithUndo(next, "Poin pendidikan dihapus.");
                    else onChange(next);
                  }}
                />
              </ItemCardShell>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            const id = uid();
            pendingFocusIdRef.current = id;
            onChange({
              ...cv,
              education: [
                ...cv.education,
                {
                  id,
                  degree: "",
                  institution: "",
                  location: "",
                  startDate: "",
                  endDate: "",
                  bullets: [""]
                }
              ]
            });
          }}
          className="tactile-btn inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-[12px] font-semibold text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
        >
          <Plus size={13} weight="bold" />
          <span>Tambah Pendidikan</span>
        </button>
      </SectionAccordion>

      {/* 4. Pengalaman & Kepemimpinan */}
      <SectionAccordion
        id="experience"
        title="Pengalaman & Kepemimpinan"
        count={cv.experience.length}
        isOpen={openSections.experience}
        isActive={activeSection === "experience"}
        issueCount={issuesBySection.experience.filter(i => i.sev !== "info").length}
        onToggle={() => onToggleSection("experience")}
        onFocusSection={() => onActivateSection("experience")}
      >
        <SectionIssueNote items={issuesBySection.experience} />
        {cv.experience.length === 0 && (
          <p className="rounded-md border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-[12.5px] text-slate-600">
            Belum ada pengalaman kerja, magang, atau organisasi. Susun dari yang terbaru ke terlama.
          </p>
        )}
        <div className="divide-y divide-slate-200">
          {cv.experience.map((ex, idx) => (
            <div key={ex.id} className={idx > 0 ? "pt-3" : ""}>
              <ItemCardShell
                itemId={ex.id}
                label={`Pengalaman #${idx + 1}${ex.role ? ` — ${ex.role}` : ""}`}
                index={idx}
                total={cv.experience.length}
                onMoveUp={() =>
                  onChange({ ...cv, experience: moveInArray(cv.experience, idx, -1) })
                }
                onMoveDown={() =>
                  onChange({ ...cv, experience: moveInArray(cv.experience, idx, 1) })
                }
                onDelete={() =>
                  onChangeWithUndo(
                    { ...cv, experience: removeInArray(cv.experience, idx) },
                    `Pengalaman "${ex.role || `#${idx + 1}`}" dihapus.`
                  )
                }
              >
                <FieldInput
                  label="Jabatan / Peran"
                  value={ex.role}
                  onChange={v =>
                    onChange({
                      ...cv,
                      experience: updateInArray(cv.experience, idx, { role: v })
                    })
                  }
                />
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <FieldInput
                    label="Organisasi / Perusahaan"
                    value={ex.organization}
                    onChange={v =>
                      onChange({
                        ...cv,
                        experience: updateInArray(cv.experience, idx, { organization: v })
                      })
                    }
                  />
                  <FieldInput
                    label="Lokasi"
                    value={ex.location}
                    onChange={v =>
                      onChange({
                        ...cv,
                        experience: updateInArray(cv.experience, idx, { location: v })
                      })
                    }
                  />
                  <FieldInput
                    label="Mulai (contoh: Jan 2026)"
                    value={ex.startDate}
                    error={getDateError(ex.startDate)}
                    onChange={v =>
                      onChange({
                        ...cv,
                        experience: updateInArray(cv.experience, idx, { startDate: v })
                      })
                    }
                  />
                  <FieldInput
                    label="Selesai (contoh: Dec 2026)"
                    value={ex.isCurrent ? "Present" : ex.endDate}
                    error={getDateError(ex.endDate)}
                    onChange={v =>
                      onChange({
                        ...cv,
                        experience: updateInArray(cv.experience, idx, {
                          endDate: v,
                          isCurrent: /present|sekarang|saat ini/i.test(v)
                        })
                      })
                    }
                  />
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 text-[12px] font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={ex.isCurrent}
                    onChange={e => {
                      const checked = e.target.checked;
                      onChange({
                        ...cv,
                        experience: updateInArray(cv.experience, idx, {
                          isCurrent: checked,
                          endDate: checked
                            ? "Present"
                            : /^(present|sekarang|saat ini)$/i.test(ex.endDate)
                              ? ""
                              : ex.endDate
                        })
                      });
                    }}
                    className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
                  />
                  <span>Masih aktif saat ini</span>
                </label>
                <BulletListEditor
                  bullets={ex.bullets}
                  getBulletError={getBulletError}
                  onChange={(bullets, removed) => {
                    const next = {
                      ...cv,
                      experience: updateInArray(cv.experience, idx, { bullets })
                    };
                    if (removed) onChangeWithUndo(next, "Poin pengalaman dihapus.");
                    else onChange(next);
                  }}
                />
              </ItemCardShell>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            const id = uid();
            pendingFocusIdRef.current = id;
            onChange({
              ...cv,
              experience: [
                {
                  id,
                  role: "",
                  organization: "",
                  location: "",
                  startDate: "",
                  endDate: "Present",
                  isCurrent: true,
                  bullets: [""]
                },
                ...cv.experience
              ]
            });
          }}
          className="tactile-btn inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-[12px] font-semibold text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
        >
          <Plus size={13} weight="bold" />
          <span>Tambah Pengalaman</span>
        </button>
      </SectionAccordion>

      {/* 5. Proyek Pilihan */}
      <SectionAccordion
        id="projects"
        title="Proyek Pilihan"
        count={cv.projects.length}
        isOpen={openSections.projects}
        isActive={activeSection === "projects"}
        issueCount={issuesBySection.projects.filter(i => i.sev !== "info").length}
        onToggle={() => onToggleSection("projects")}
        onFocusSection={() => onActivateSection("projects")}
      >
        <SectionIssueNote items={issuesBySection.projects} />
        {cv.projects.length === 0 && (
          <p className="rounded-md border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-[12.5px] text-slate-600">
            Tambahkan proyek unggulan beserta teknologi dan dampak terukurnya.
          </p>
        )}
        <div className="divide-y divide-slate-200">
          {cv.projects.map((pr, idx) => (
            <div key={pr.id} className={idx > 0 ? "pt-3" : ""}>
              <ItemCardShell
                itemId={pr.id}
                label={`Proyek #${idx + 1}${pr.name ? ` — ${pr.name}` : ""}`}
                index={idx}
                total={cv.projects.length}
                onMoveUp={() => onChange({ ...cv, projects: moveInArray(cv.projects, idx, -1) })}
                onMoveDown={() => onChange({ ...cv, projects: moveInArray(cv.projects, idx, 1) })}
                onDelete={() =>
                  onChangeWithUndo(
                    { ...cv, projects: removeInArray(cv.projects, idx) },
                    `Proyek "${pr.name || `#${idx + 1}`}" dihapus.`
                  )
                }
              >
                <FieldInput
                  label="Nama Proyek"
                  value={pr.name}
                  onChange={v =>
                    onChange({ ...cv, projects: updateInArray(cv.projects, idx, { name: v }) })
                  }
                />
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <FieldInput
                    label="Teknologi / Perangkat"
                    value={pr.techStack}
                    onChange={v =>
                      onChange({
                        ...cv,
                        projects: updateInArray(cv.projects, idx, { techStack: v })
                      })
                    }
                  />
                  <FieldInput
                    label="Bulan Tahun (contoh: Dec 2026)"
                    value={pr.date}
                    error={getDateError(pr.date)}
                    onChange={v =>
                      onChange({ ...cv, projects: updateInArray(cv.projects, idx, { date: v }) })
                    }
                  />
                </div>
                <FieldInput
                  label="Tautan GitHub / Demo / Portofolio"
                  value={pr.link}
                  onChange={v =>
                    onChange({ ...cv, projects: updateInArray(cv.projects, idx, { link: v }) })
                  }
                />
                <BulletListEditor
                  bullets={pr.bullets}
                  getBulletError={getBulletError}
                  onChange={(bullets, removed) => {
                    const next = {
                      ...cv,
                      projects: updateInArray(cv.projects, idx, { bullets })
                    };
                    if (removed) onChangeWithUndo(next, "Poin proyek dihapus.");
                    else onChange(next);
                  }}
                />
              </ItemCardShell>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            const id = uid();
            pendingFocusIdRef.current = id;
            onChange({
              ...cv,
              projects: [
                ...cv.projects,
                { id, name: "", techStack: "", date: "", link: "", bullets: [""] }
              ]
            });
          }}
          className="tactile-btn inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-[12px] font-semibold text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
        >
          <Plus size={13} weight="bold" />
          <span>Tambah Proyek</span>
        </button>
      </SectionAccordion>

      {/* 6. Keahlian */}
      <SectionAccordion
        id="skills"
        title="Keahlian"
        count={cv.skills.length}
        isOpen={openSections.skills}
        isActive={activeSection === "skills"}
        issueCount={issuesBySection.skills.filter(i => i.sev !== "info").length}
        onToggle={() => onToggleSection("skills")}
        onFocusSection={() => onActivateSection("skills")}
      >
        <SectionIssueNote items={issuesBySection.skills} />
        {cv.skills.length === 0 && (
          <p className="rounded-md border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-[12.5px] text-slate-600">
            Kelompokkan keahlian per kategori (contoh: Pengembangan Perangkat Lunak, Desain, Bahasa).
          </p>
        )}
        <div className="divide-y divide-slate-200">
          {cv.skills.map((sk, idx) => (
            <div key={sk.id} className={idx > 0 ? "pt-3" : ""}>
              <ItemCardShell
                itemId={sk.id}
                label={`Kategori #${idx + 1}${sk.category ? ` — ${sk.category}` : ""}`}
                index={idx}
                total={cv.skills.length}
                onMoveUp={() => onChange({ ...cv, skills: moveInArray(cv.skills, idx, -1) })}
                onMoveDown={() => onChange({ ...cv, skills: moveInArray(cv.skills, idx, 1) })}
                onDelete={() =>
                  onChangeWithUndo(
                    { ...cv, skills: removeInArray(cv.skills, idx) },
                    `Kategori keahlian "${sk.category || `#${idx + 1}`}" dihapus.`
                  )
                }
              >
                <FieldInput
                  label="Nama Kategori"
                  value={sk.category}
                  onChange={v =>
                    onChange({ ...cv, skills: updateInArray(cv.skills, idx, { category: v }) })
                  }
                />
                <FieldTextarea
                  label="Daftar Keahlian (pisahkan koma)"
                  value={sk.items}
                  rows={2}
                  onChange={v =>
                    onChange({ ...cv, skills: updateInArray(cv.skills, idx, { items: v }) })
                  }
                />
              </ItemCardShell>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            const id = uid();
            pendingFocusIdRef.current = id;
            onChange({
              ...cv,
              skills: [...cv.skills, { id, category: "", items: "" }]
            });
          }}
          className="tactile-btn inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-[12px] font-semibold text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
        >
          <Plus size={13} weight="bold" />
          <span>Tambah Kategori Keahlian</span>
        </button>
      </SectionAccordion>

      {/* 7 & 8. Sertifikasi & Penghargaan */}
      {credentialConfigs.map(cfg => {
        const items: CvCredential[] = cv[cfg.key];
        return (
          <SectionAccordion
            key={cfg.key}
            id={cfg.key}
            title={cfg.title}
            count={items.length}
            isOpen={openSections[cfg.key]}
            isActive={activeSection === cfg.key}
            issueCount={issuesBySection[cfg.key].filter(i => i.sev !== "info").length}
            onToggle={() => onToggleSection(cfg.key)}
            onFocusSection={() => onActivateSection(cfg.key)}
          >
            {items.length === 0 && (
              <p className="rounded-md border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-[12.5px] text-slate-600">
                Belum ada entri {cfg.itemLabel.toLowerCase()}.
              </p>
            )}
            <div className="divide-y divide-slate-200">
              {items.map((it, idx) => (
                <div key={it.id} className={idx > 0 ? "pt-3" : ""}>
                  <ItemCardShell
                    itemId={it.id}
                    label={`${cfg.itemLabel} #${idx + 1}${it.title ? ` — ${it.title}` : ""}`}
                    index={idx}
                    total={items.length}
                    onMoveUp={() =>
                      onChange({ ...cv, [cfg.key]: moveInArray(items, idx, -1) })
                    }
                    onMoveDown={() =>
                      onChange({ ...cv, [cfg.key]: moveInArray(items, idx, 1) })
                    }
                    onDelete={() =>
                      onChangeWithUndo(
                        { ...cv, [cfg.key]: removeInArray(items, idx) },
                        `${cfg.itemLabel} "${it.title || `#${idx + 1}`}" dihapus.`
                      )
                    }
                  >
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <FieldInput
                        label="Judul"
                        value={it.title}
                        onChange={v =>
                          onChange({
                            ...cv,
                            [cfg.key]: updateInArray(items, idx, { title: v })
                          })
                        }
                      />
                      <FieldInput
                        label="Penerbit / Lembaga"
                        value={it.issuer}
                        onChange={v =>
                          onChange({
                            ...cv,
                            [cfg.key]: updateInArray(items, idx, { issuer: v })
                          })
                        }
                      />
                    </div>
                    <FieldInput
                      label="Keterangan / Tahun / ID"
                      value={it.detail}
                      onChange={v =>
                        onChange({
                          ...cv,
                          [cfg.key]: updateInArray(items, idx, { detail: v })
                        })
                      }
                    />
                  </ItemCardShell>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                const id = uid();
                pendingFocusIdRef.current = id;
                onChange({
                  ...cv,
                  [cfg.key]: [...items, { id, title: "", issuer: "", detail: "" }]
                });
              }}
              className="tactile-btn inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-[12px] font-semibold text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
            >
              <Plus size={13} weight="bold" />
              <span>{cfg.addLabel}</span>
            </button>
          </SectionAccordion>
        );
      })}

      <footer className="flex flex-wrap items-center justify-between gap-2 bg-[#f6f7f9] px-4 py-3 text-[11.5px] text-slate-600">
        <div className="flex flex-wrap items-center gap-2">
          <img
            src="./logo-papyrlocal.png"
            alt="Papyrlocal"
            width={51}
            height={22}
            className="h-[22px] w-auto select-none object-contain"
          />
          <span>Your documents, your device. Free and open source.</span>
        </div>
        <a
          href="https://github.com/Allkfii/Papyrlocal"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-blue-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
        >
          MIT · GitHub
        </a>
      </footer>
    </div>
  );
}
