import {
  ArrowsInLineVertical,
  ArrowsOutLineVertical,
  Plus,
  WarningCircle,
  WarningOctagon
} from "@phosphor-icons/react";
import type { AuditIssue, CvCredential, CvData, CvLanguage, CvSectionKey } from "../../types/cv";
import { CV_SECTION_TITLES, EDITOR_SECTION_META, uid } from "../../lib/cv/defaults";
import {
  BulletListEditor,
  FieldInput,
  FieldTextarea,
  ItemCardShell,
  SectionAccordion
} from "./FieldControls";

interface EditorPaneProps {
  cv: CvData;
  cvLang: CvLanguage;
  activeSection: CvSectionKey;
  saveError: boolean;
  hasTemplatePlaceholder: boolean;
  onChange: (next: CvData) => void;
  onChangeWithUndo: (next: CvData, undoMessage: string) => void;
  onClearAll: () => void;
  openSections: Record<CvSectionKey, boolean>;
  onToggleSection: (key: CvSectionKey) => void;
  onSetAllSections: (open: boolean) => void;
  onJumpToSection: (key: CvSectionKey) => void;
  issues: AuditIssue[];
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
    <div className="space-y-1 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-2 text-[12px] text-amber-900">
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
  cv,
  cvLang,
  activeSection,
  saveError,
  hasTemplatePlaceholder,
  onChange,
  onChangeWithUndo,
  onClearAll,
  openSections,
  onToggleSection,
  onSetAllSections,
  onJumpToSection,
  issues
}: EditorPaneProps) {
  const sectionTitles = CV_SECTION_TITLES[cvLang];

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
      title: sectionTitles.certifications,
      itemLabel: "Sertifikasi",
      addLabel: "Tambah Sertifikasi"
    },
    {
      key: "awards",
      title: sectionTitles.awards,
      itemLabel: "Penghargaan",
      addLabel: "Tambah Penghargaan"
    }
  ];

  return (
    <div className="flex flex-col gap-3 p-3 sm:p-4">
      {saveError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12px] font-medium text-red-900"
        >
          <WarningOctagon size={16} weight="fill" className="mt-0.5 shrink-0 text-red-700" />
          <span>
            Gagal menyimpan ke penyimpanan lokal browser (kuota penuh atau diblokir). Unduh
            cadangan <strong>.json</strong> agar perubahan Anda tidak hilang.
          </span>
        </div>
      )}

      {hasTemplatePlaceholder && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-200 bg-blue-50/80 px-3 py-2 text-[12px] text-blue-950">
          <span>
            <strong>Data contoh aktif.</strong> Langsung ubah kolom di bawah atau mulai dari
            lembar kosong.
          </span>
          <button
            type="button"
            onClick={onClearAll}
            className="shrink-0 rounded-md border border-blue-300 bg-white px-2.5 py-1 text-[11.5px] font-semibold text-blue-800 transition-colors hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
          >
            Kosongkan &amp; Mulai Baru
          </button>
        </div>
      )}

      {/* Quick Section Jump Bar */}
      <div className="rounded-lg border border-slate-200 bg-white p-2 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:sticky lg:top-0 lg:z-10">
        <div className="mb-1.5 flex items-center justify-between px-1">
          <span className="text-[11px] font-bold tracking-wide text-slate-500 uppercase">
            Navigasi Seksi
          </span>
          <button
            type="button"
            onClick={() => onSetAllSections(!anyOpen)}
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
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
                className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11.5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${
                  isActive
                    ? "border-blue-300 bg-blue-50 text-blue-800"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <span>{meta.shortLabel}</span>
                {typeof count === "number" && (
                  <span className="tabular-nums text-[10.5px] text-slate-500">{count}</span>
                )}
                {hasWarn && (
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-amber-600"
                    aria-label="Ada catatan ATS"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. Header & Kontak */}
      <SectionAccordion
        id="header"
        title="Header & Kontak"
        isOpen={openSections.header}
        issueCount={issuesBySection.header.filter(i => i.sev !== "info").length}
        onToggle={() => onToggleSection("header")}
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
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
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
            label="Portofolio / Behance"
            value={cv.header.portfolio}
            placeholder="portfolio-anda.com"
            onChange={v => updateHeader("portfolio", v)}
          />
        </div>
      </SectionAccordion>

      {/* 2. Professional Summary */}
      <SectionAccordion
        id="summary"
        title={sectionTitles.summary}
        isOpen={openSections.summary}
        issueCount={issuesBySection.summary.filter(i => i.sev !== "info").length}
        onToggle={() => onToggleSection("summary")}
      >
        <SectionIssueNote items={issuesBySection.summary} />
        <FieldTextarea
          label="Ringkasan (3 sampai 4 kalimat fokus)"
          value={cv.summary}
          rows={4}
          placeholder="Tuliskan latar belakang singkat, keahlian utama, dan hasil terukur yang relevan dengan target posisi."
          onChange={v => onChange({ ...cv, summary: v })}
        />
      </SectionAccordion>

      {/* 3. Education */}
      <SectionAccordion
        id="education"
        title={sectionTitles.education}
        count={cv.education.length}
        isOpen={openSections.education}
        issueCount={issuesBySection.education.filter(i => i.sev !== "info").length}
        onToggle={() => onToggleSection("education")}
      >
        <SectionIssueNote items={issuesBySection.education} />
        {cv.education.length === 0 && (
          <p className="rounded-md border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-[12.5px] text-slate-600">
            Belum ada riwayat pendidikan. Tambahkan pendidikan terakhir atau yang sedang ditempuh.
          </p>
        )}
        {cv.education.map((ed, idx) => (
          <ItemCardShell
            key={ed.id}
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
                  onChange({ ...cv, education: updateInArray(cv.education, idx, { location: v }) })
                }
              />
              <FieldInput
                label="Mulai (contoh: Aug 2024)"
                value={ed.startDate}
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
                onChange={v =>
                  onChange({ ...cv, education: updateInArray(cv.education, idx, { endDate: v }) })
                }
              />
            </div>
            <BulletListEditor
              bullets={ed.bullets}
              onChange={(bullets, removed) => {
                const next = { ...cv, education: updateInArray(cv.education, idx, { bullets }) };
                if (removed) onChangeWithUndo(next, "Poin pendidikan dihapus.");
                else onChange(next);
              }}
            />
          </ItemCardShell>
        ))}
        <button
          type="button"
          onClick={() =>
            onChange({
              ...cv,
              education: [
                ...cv.education,
                {
                  id: uid(),
                  degree: "",
                  institution: "",
                  location: "",
                  startDate: "",
                  endDate: "",
                  bullets: [""]
                }
              ]
            })
          }
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-[12px] font-semibold text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 active:scale-[0.98]"
        >
          <Plus size={13} weight="bold" />
          <span>Tambah Pendidikan</span>
        </button>
      </SectionAccordion>

      {/* 4. Experience & Leadership */}
      <SectionAccordion
        id="experience"
        title={sectionTitles.experience}
        count={cv.experience.length}
        isOpen={openSections.experience}
        issueCount={issuesBySection.experience.filter(i => i.sev !== "info").length}
        onToggle={() => onToggleSection("experience")}
      >
        <SectionIssueNote items={issuesBySection.experience} />
        {cv.experience.length === 0 && (
          <p className="rounded-md border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-[12.5px] text-slate-600">
            Belum ada pengalaman kerja, magang, atau organisasi. Susun dari yang terbaru ke terlama.
          </p>
        )}
        {cv.experience.map((ex, idx) => (
          <ItemCardShell
            key={ex.id}
            label={`Pengalaman #${idx + 1}${ex.role ? ` — ${ex.role}` : ""}`}
            index={idx}
            total={cv.experience.length}
            onMoveUp={() => onChange({ ...cv, experience: moveInArray(cv.experience, idx, -1) })}
            onMoveDown={() => onChange({ ...cv, experience: moveInArray(cv.experience, idx, 1) })}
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
                onChange({ ...cv, experience: updateInArray(cv.experience, idx, { role: v }) })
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
                onChange={v =>
                  onChange({
                    ...cv,
                    experience: updateInArray(cv.experience, idx, { startDate: v })
                  })
                }
              />
              <FieldInput
                label="Selesai (contoh: Dec 2026)"
                value={ex.isCurrent ? (cvLang === "id" ? "Sekarang" : "Present") : ex.endDate}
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
              <span>
                {cvLang === "id"
                  ? "Masih aktif saat ini (Sekarang)"
                  : "Masih aktif saat ini (Present)"}
              </span>
            </label>
            <BulletListEditor
              bullets={ex.bullets}
              onChange={(bullets, removed) => {
                const next = { ...cv, experience: updateInArray(cv.experience, idx, { bullets }) };
                if (removed) onChangeWithUndo(next, "Poin pengalaman dihapus.");
                else onChange(next);
              }}
            />
          </ItemCardShell>
        ))}
        <button
          type="button"
          onClick={() =>
            onChange({
              ...cv,
              experience: [
                {
                  id: uid(),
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
            })
          }
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-[12px] font-semibold text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 active:scale-[0.98]"
        >
          <Plus size={13} weight="bold" />
          <span>Tambah Pengalaman</span>
        </button>
      </SectionAccordion>

      {/* 5. Selected Projects */}
      <SectionAccordion
        id="projects"
        title={sectionTitles.projects}
        count={cv.projects.length}
        isOpen={openSections.projects}
        issueCount={issuesBySection.projects.filter(i => i.sev !== "info").length}
        onToggle={() => onToggleSection("projects")}
      >
        <SectionIssueNote items={issuesBySection.projects} />
        {cv.projects.length === 0 && (
          <p className="rounded-md border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-[12.5px] text-slate-600">
            Tambahkan proyek unggulan beserta tech stack dan dampak terukurnya.
          </p>
        )}
        {cv.projects.map((pr, idx) => (
          <ItemCardShell
            key={pr.id}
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
                label="Tech Stack / Tools"
                value={pr.techStack}
                onChange={v =>
                  onChange({ ...cv, projects: updateInArray(cv.projects, idx, { techStack: v }) })
                }
              />
              <FieldInput
                label="Bulan Tahun (contoh: Dec 2026)"
                value={pr.date}
                onChange={v =>
                  onChange({ ...cv, projects: updateInArray(cv.projects, idx, { date: v }) })
                }
              />
            </div>
            <FieldInput
              label="Tautan GitHub / Live / Behance"
              value={pr.link}
              onChange={v =>
                onChange({ ...cv, projects: updateInArray(cv.projects, idx, { link: v }) })
              }
            />
            <BulletListEditor
              bullets={pr.bullets}
              onChange={(bullets, removed) => {
                const next = { ...cv, projects: updateInArray(cv.projects, idx, { bullets }) };
                if (removed) onChangeWithUndo(next, "Poin proyek dihapus.");
                else onChange(next);
              }}
            />
          </ItemCardShell>
        ))}
        <button
          type="button"
          onClick={() =>
            onChange({
              ...cv,
              projects: [
                ...cv.projects,
                { id: uid(), name: "", techStack: "", date: "", link: "", bullets: [""] }
              ]
            })
          }
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-[12px] font-semibold text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 active:scale-[0.98]"
        >
          <Plus size={13} weight="bold" />
          <span>Tambah Proyek</span>
        </button>
      </SectionAccordion>

      {/* 6. Skills */}
      <SectionAccordion
        id="skills"
        title={sectionTitles.skills}
        count={cv.skills.length}
        isOpen={openSections.skills}
        issueCount={issuesBySection.skills.filter(i => i.sev !== "info").length}
        onToggle={() => onToggleSection("skills")}
      >
        <SectionIssueNote items={issuesBySection.skills} />
        {cv.skills.length === 0 && (
          <p className="rounded-md border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-[12.5px] text-slate-600">
            Kelompokkan skill per kategori (contoh: Software Development, Design &amp; Tooling,
            Languages).
          </p>
        )}
        {cv.skills.map((sk, idx) => (
          <ItemCardShell
            key={sk.id}
            label={`Kategori #${idx + 1}${sk.category ? ` — ${sk.category}` : ""}`}
            index={idx}
            total={cv.skills.length}
            onMoveUp={() => onChange({ ...cv, skills: moveInArray(cv.skills, idx, -1) })}
            onMoveDown={() => onChange({ ...cv, skills: moveInArray(cv.skills, idx, 1) })}
            onDelete={() =>
              onChangeWithUndo(
                { ...cv, skills: removeInArray(cv.skills, idx) },
                `Kategori skill "${sk.category || `#${idx + 1}`}" dihapus.`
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
        ))}
        <button
          type="button"
          onClick={() =>
            onChange({
              ...cv,
              skills: [...cv.skills, { id: uid(), category: "", items: "" }]
            })
          }
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-[12px] font-semibold text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 active:scale-[0.98]"
        >
          <Plus size={13} weight="bold" />
          <span>Tambah Kategori Skill</span>
        </button>
      </SectionAccordion>

      {/* 7 & 8. Certifications & Awards */}
      {credentialConfigs.map(cfg => {
        const items: CvCredential[] = cv[cfg.key];
        return (
          <SectionAccordion
            key={cfg.key}
            id={cfg.key}
            title={cfg.title}
            count={items.length}
            isOpen={openSections[cfg.key]}
            issueCount={issuesBySection[cfg.key].filter(i => i.sev !== "info").length}
            onToggle={() => onToggleSection(cfg.key)}
          >
            {items.length === 0 && (
              <p className="rounded-md border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-[12.5px] text-slate-600">
                Belum ada entri {cfg.itemLabel.toLowerCase()}.
              </p>
            )}
            {items.map((it, idx) => (
              <ItemCardShell
                key={it.id}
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
            ))}
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...cv,
                  [cfg.key]: [...items, { id: uid(), title: "", issuer: "", detail: "" }]
                })
              }
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-[12px] font-semibold text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 active:scale-[0.98]"
            >
              <Plus size={13} weight="bold" />
              <span>{cfg.addLabel}</span>
            </button>
          </SectionAccordion>
        );
      })}

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-1 pt-3 pb-2 text-[11.5px] text-slate-600">
        <span>
          <strong className="font-semibold text-slate-800">Papyrlocal</strong> — Your documents,
          your device. Free and open source.
        </span>
        <a
          href="https://github.com/Allkfii/Papyrlocal"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-blue-700 hover:underline"
        >
          GitHub
        </a>
      </footer>
    </div>
  );
}
