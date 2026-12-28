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

export function parseMonthYear(str: string): number | null {
  if (!str) return null;
  if (/present|sekarang|saat ini/i.test(str)) return 999912;
  const m = str.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{4})\b/i);
  if (!m) return null;
  const mo = MONTH_MAP[m[1].slice(0, 3).toLowerCase()] || 1;
  return parseInt(m[2], 10) * 100 + mo;
}

const BAD_MONTH_REGEX = /\b(January|February|March|April|June|July|August|September|October|November|December|Sept)\b/gi;
const PASSIVE_BULLET_REGEX = /^(Selected as|Honored chosen|Responsible for|Helped with|Was part of)/i;
const GROWTH_METRIC_REGEX = /(\d+(?:\.\d+)?)\s*%[^0-9]{0,40}from\s+([\d,]+)\s+to\s+([\d,]+)/i;

function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).length;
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

  if (!cv.header.fullName.trim()) {
    addIssue("header", "high", "Nama lengkap di Header masih kosong.", 15);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cv.header.email.trim())) {
    addIssue("header", "high", "Format email di Header tidak valid.", 10);
  }
  if (cv.header.phone.trim() && !cv.header.phone.trim().startsWith("+")) {
    addIssue(
      "header",
      "med",
      "Nomor telepon sebaiknya memakai kode negara internasional (contoh: +62).",
      5
    );
  }
  if (/developer|engineer|programmer/i.test(cv.header.headline) && cv.projects.length === 0) {
    addIssue(
      "projects",
      "high",
      "Headline menyebut Developer/Engineer tetapi seksi Selected Projects masih kosong.",
      15
    );
  }

  // Reverse-chronological order check
  let seenCompleted = false;
  let prevStart = 999999;
  cv.experience.forEach((exp, idx) => {
    const active = exp.isCurrent || /present/i.test(exp.endDate);
    if (active && seenCompleted) {
      addIssue(
        "experience",
        "high",
        `Pengalaman #${idx + 1} (${exp.role || "tanpa judul"}) berstatus aktif tetapi berada di bawah pengalaman selesai.`,
        10
      );
    }
    if (!active) seenCompleted = true;
    const stVal = parseMonthYear(exp.startDate);
    if (active && stVal && prevStart !== 999999 && stVal > prevStart) {
      addIssue(
        "experience",
        "med",
        `Urutan kronologis terbalik pada pengalaman #${idx + 1} (${exp.startDate}) lebih baru daripada entri di atasnya.`,
        8
      );
    }
    if (active && stVal) prevStart = stVal;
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

  // Gentle advisory hints (zero penalty)
  if (!cv.summary.trim()) {
    addIssue(
      "summary",
      "info",
      "Professional Summary belum diisi. Tambahkan 2–4 kalimat ringkas yang merangkum target peran dan dampak utama."
    );
  }
  if (cv.skills.length === 0) {
    addIssue(
      "skills",
      "info",
      "Seksi Skills masih kosong. Tambahkan kata kunci teknis atau alat yang relevan agar mudah dipindai ATS."
    );
  }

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
  const activeRoles = cv.experience.filter(e => e.isCurrent || /present/i.test(e.endDate)).length;

  return {
    score: Math.max(0, score),
    issues,
    metrics: { words, bullets, activeRoles }
  };
}
