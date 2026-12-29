import type { AuditIssue, AuditResult, CvData, CvSectionKey } from "../../types/cv";

const MONTH_MAP: Record<string, number> = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  oct: 10,
  nov: 11,
  dec: 12
};

const ACTIVE_DATE_REGEX = /present|sekarang|saat ini/i;

export function parseMonthYear(str: string): number | null {
  if (!str) return null;
  if (ACTIVE_DATE_REGEX.test(str)) return 999912;
  const m = str.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{4})\b/i);
  if (!m) return null;
  const mo = MONTH_MAP[m[1].slice(0, 3).toLowerCase()] || 1;
  return parseInt(m[2], 10) * 100 + mo;
}

const BAD_MONTH_REGEX = /\b(January|February|March|April|June|July|August|September|October|November|December|Sept)\b/gi;
const PASSIVE_BULLET_REGEX = /^(Selected as|Honored chosen|Responsible for|Helped with|Was part of)/i;
const GROWTH_METRIC_REGEX = /(\d+(?:\.\d+)?)\s*%[^0-9]{0,40}from\s+([\d,]+)\s+to\s+([\d,]+)/i;

const PLACEHOLDER_MARKERS: ReadonlyArray<{ section: CvSectionKey; pattern: RegExp }> = [
  {
    section: "header",
    pattern: /NAMA LENGKAP ANDA|nama\.anda@email\.com|Kota, Indonesia|linkedin\.com\/in\/username|github\.com\/username|portfolio-anda\.com/i
  },
  { section: "education", pattern: /Nama Politeknik atau Universitas/i },
  { section: "experience", pattern: /Nama Studio atau Perusahaan|Nama Organisasi Kampus/i },
  { section: "awards", pattern: /Nama Lembaga/i }
];

function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).length;
}

function findPlaceholderSection(cv: CvData): CvSectionKey | null {
  const textBySection: Record<CvSectionKey, string> = {
    header: [
      cv.header.fullName,
      cv.header.location,
      cv.header.email,
      cv.header.linkedin,
      cv.header.github,
      cv.header.portfolio
    ].join(" "),
    summary: cv.summary,
    education: cv.education.map(e => e.institution).join(" "),
    experience: cv.experience.map(e => e.organization).join(" "),
    projects: cv.projects.map(p => [p.name, p.link].join(" ")).join(" "),
    skills: "",
    certifications: cv.certifications.map(c => c.issuer).join(" "),
    awards: cv.awards.map(a => a.issuer).join(" ")
  };

  for (const marker of PLACEHOLDER_MARKERS) {
    if (marker.pattern.test(textBySection[marker.section])) {
      return marker.section;
    }
  }
  return null;
}

export function runAudit(cv: CvData): AuditResult {
  const issues: AuditIssue[] = [];
  let score = 100;
  let seq = 0;
  const addIssue = (section: CvSectionKey, sev: AuditIssue["sev"], msg: string, penalty = 0) => {
    seq += 1;
    issues.push({ id: `audit_${seq}`, section, sev, msg });
    score -= penalty;
  };

  const placeholderSec = findPlaceholderSection(cv);
  if (placeholderSec) {
    addIssue(
      placeholderSec,
      "high",
      "Masih terdapat teks contoh bawaan (template placeholder) yang perlu diganti dengan data asli Anda.",
      20
    );
  }

  if (!cv.header.fullName.trim()) {
    addIssue("header", "high", "Nama lengkap di Header masih kosong.", 15);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cv.header.email.trim())) {
    addIssue("header", "high", "Format email di Header tidak valid atau kosong.", 10);
  }
  if (!cv.header.phone.trim()) {
    addIssue("header", "med", "Nomor telepon di Header masih kosong.", 5);
  } else if (!cv.header.phone.trim().startsWith("+")) {
    addIssue(
      "header",
      "med",
      "Nomor telepon sebaiknya memakai kode negara internasional (contoh: +62).",
      5
    );
  }

  if (!cv.summary.trim()) {
    addIssue(
      "summary",
      "med",
      "Professional Summary belum diisi. Tambahkan 2–4 kalimat ringkas mengenai target peran dan dampak utama.",
      10
    );
  }

  if (cv.education.length === 0) {
    addIssue("education", "high", "Seksi Education masih kosong.", 15);
  }

  if (cv.experience.length === 0) {
    addIssue("experience", "high", "Seksi Experience & Leadership masih kosong.", 20);
  }

  if (/developer|engineer|programmer/i.test(cv.header.headline) && cv.projects.length === 0) {
    addIssue(
      "projects",
      "high",
      "Headline menyebut Developer/Engineer tetapi seksi Selected Projects masih kosong.",
      15
    );
  }

  if (cv.skills.length === 0) {
    addIssue(
      "skills",
      "med",
      "Seksi Skills masih kosong. Tambahkan kata kunci teknis atau alat yang relevan agar mudah dipindai ATS.",
      10
    );
  }

  // Reverse-chronological order check across both active and completed roles
  let seenCompleted = false;
  let prevActiveStart = 999999;
  let prevCompletedEnd = 999999;
  let prevCompletedStart = 999999;

  cv.experience.forEach((exp, idx) => {
    const active = exp.isCurrent || ACTIVE_DATE_REGEX.test(exp.endDate);
    const stVal = parseMonthYear(exp.startDate);
    const endVal = active ? 999912 : parseMonthYear(exp.endDate);

    if (active && seenCompleted) {
      addIssue(
        "experience",
        "high",
        `Pengalaman #${idx + 1} (${exp.role || "tanpa judul"}) berstatus aktif tetapi berada di bawah pengalaman selesai.`,
        10
      );
    }

    if (active) {
      if (stVal !== null && prevActiveStart !== 999999 && stVal > prevActiveStart) {
        addIssue(
          "experience",
          "med",
          `Urutan kronologis terbalik pada pengalaman aktif #${idx + 1} (${exp.startDate}) lebih baru daripada entri di atasnya.`,
          8
        );
      }
      if (stVal !== null) prevActiveStart = Math.min(prevActiveStart, stVal);
    } else {
      if (seenCompleted) {
        const outOfOrderByEnd =
          endVal !== null && prevCompletedEnd !== 999999 && endVal > prevCompletedEnd;
        const tiedEndButNewerStart =
          (endVal === null || prevCompletedEnd === 999999 || endVal === prevCompletedEnd) &&
          stVal !== null &&
          prevCompletedStart !== 999999 &&
          stVal > prevCompletedStart;
        if (outOfOrderByEnd || tiedEndButNewerStart) {
          addIssue(
            "experience",
            "med",
            `Urutan kronologis terbalik pada pengalaman #${idx + 1} (${exp.role || "tanpa judul"}) lebih baru daripada entri di atasnya.`,
            8
          );
        }
      }
      seenCompleted = true;
      if (endVal !== null) prevCompletedEnd = endVal;
      if (stVal !== null) prevCompletedStart = stVal;
    }
  });

  // Month format consistency check
  const dateSources: Array<{ section: CvSectionKey; text: string }> = [
    { section: "education", text: cv.education.flatMap(e => [e.startDate, e.endDate]).join(" ") },
    { section: "experience", text: cv.experience.flatMap(e => [e.startDate, e.endDate]).join(" ") },
    { section: "projects", text: cv.projects.map(p => p.date).join(" ") }
  ];
  const badMonthsFound = new Set<string>();
  let firstBadMonthSection: CvSectionKey = "experience";
  for (const src of dateSources) {
    const matches = src.text.match(BAD_MONTH_REGEX);
    if (matches && matches.length > 0) {
      if (badMonthsFound.size === 0) firstBadMonthSection = src.section;
      matches.forEach(m => badMonthsFound.add(m));
    }
  }
  if (badMonthsFound.size > 0) {
    addIssue(
      firstBadMonthSection,
      "med",
      `Format bulan tidak seragam (${[...badMonthsFound].join(", ")}). Gunakan singkatan 3 huruf (Jan s.d. Dec).`,
      6
    );
  }

  // Passive phrase and growth math check across bullets
  const allBullets: Array<{ section: CvSectionKey; ctx: string; text: string }> = [
    ...cv.experience.flatMap(e =>
      e.bullets
        .filter(b => b.trim())
        .map(b => ({ section: "experience" as const, ctx: e.role || "Experience", text: b }))
    ),
    ...cv.projects.flatMap(p =>
      p.bullets
        .filter(b => b.trim())
        .map(b => ({ section: "projects" as const, ctx: p.name || "Project", text: b }))
    )
  ];

  if ((cv.experience.length > 0 || cv.projects.length > 0) && allBullets.length === 0) {
    addIssue(
      cv.experience.length > 0 ? "experience" : "projects",
      "med",
      "Pengalaman atau proyek belum memiliki poin pencapaian terukur.",
      10
    );
  }

  allBullets.forEach(item => {
    if (PASSIVE_BULLET_REGEX.test(item.text.trim())) {
      addIssue(
        item.section,
        "med",
        `Poin pasif di "${item.ctx}": awali dengan kata kerja aktif berdampak (Built, Led, Designed, Grew).`,
        5
      );
    }
    const mGrowth = item.text.match(GROWTH_METRIC_REGEX);
    if (mGrowth) {
      const claimed = parseFloat(mGrowth[1]);
      const startN = parseFloat(mGrowth[2].replace(/,/g, ""));
      const endN = parseFloat(mGrowth[3].replace(/,/g, ""));
      if (startN > 0) {
        const actual = ((endN - startN) / startN) * 100;
        if (Math.abs(claimed - actual) > 3) {
          addIssue(
            item.section,
            "high",
            `Selisih hitung metrik di "${item.ctx}": ${startN} ke ${endN} adalah ${actual.toFixed(1)}%, bukan ${claimed}%.`,
            10
          );
        }
      }
    }
  });

  const allTextParts = [
    cv.header.fullName,
    cv.header.headline,
    cv.summary,
    ...cv.education.flatMap(e => [e.degree, e.institution, ...e.bullets]),
    ...cv.experience.flatMap(e => [e.role, e.organization, ...e.bullets]),
    ...cv.projects.flatMap(p => [p.name, p.techStack, ...p.bullets]),
    ...cv.skills.flatMap(s => [s.category, s.items]),
    ...cv.certifications.flatMap(c => [c.title, c.issuer, c.detail]),
    ...cv.awards.flatMap(a => [a.title, a.issuer, a.detail])
  ];

  const words = countWords(allTextParts.join(" "));
  const eduBullets = cv.education.reduce((acc, e) => acc + e.bullets.filter(b => b.trim()).length, 0);
  const bullets = allBullets.length + eduBullets;
  const activeRoles = cv.experience.filter(e => e.isCurrent || ACTIVE_DATE_REGEX.test(e.endDate)).length;

  return {
    score: Math.max(0, score),
    issues,
    metrics: { words, bullets, activeRoles }
  };
}
