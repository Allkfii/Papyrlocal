import type {
  CvCredential,
  CvData,
  CvEducation,
  CvExperience,
  CvLanguage,
  CvProject,
  CvSectionKey,
  CvSkill
} from "../../types/cv";

export function uid(): string {
  return "id_" + Math.random().toString(36).slice(2, 10);
}

export const CV_SECTION_TITLES: Record<CvLanguage, Record<Exclude<CvSectionKey, "header">, string>> = {
  en: {
    summary: "Professional Summary",
    education: "Education",
    experience: "Experience & Leadership",
    projects: "Selected Projects",
    skills: "Skills",
    certifications: "Certifications & Licenses",
    awards: "Awards & Scholarships"
  },
  id: {
    summary: "Ringkasan Profesional",
    education: "Pendidikan",
    experience: "Pengalaman & Kepemimpinan",
    projects: "Proyek Pilihan",
    skills: "Keahlian",
    certifications: "Sertifikasi & Lisensi",
    awards: "Penghargaan & Beasiswa"
  }
};

export const EDITOR_SECTION_META: ReadonlyArray<{
  key: CvSectionKey;
  shortLabel: string;
  title: string;
}> = [
  { key: "header", shortLabel: "Header", title: "Header & Kontak" },
  { key: "summary", shortLabel: "Ringkasan", title: "Ringkasan Profesional" },
  { key: "education", shortLabel: "Pendidikan", title: "Pendidikan" },
  { key: "experience", shortLabel: "Pengalaman", title: "Pengalaman & Kepemimpinan" },
  { key: "projects", shortLabel: "Proyek", title: "Proyek Pilihan" },
  { key: "skills", shortLabel: "Keahlian", title: "Keahlian" },
  { key: "certifications", shortLabel: "Sertifikasi", title: "Sertifikasi & Lisensi" },
  { key: "awards", shortLabel: "Penghargaan", title: "Penghargaan & Beasiswa" }
];

export function deriveCvTitle(cv: CvData): string {
  const headline = cv.header.headline.trim();
  const fullName = cv.header.fullName.trim();
  if (fullName && fullName !== "NAMA LENGKAP ANDA") {
    return headline ? `${fullName} — ${headline.split("|")[0].trim()}` : fullName;
  }
  return "CV Utama";
}

export function getDefaultCv(): CvData {
  return {
    header: {
      fullName: "NAMA LENGKAP ANDA",
      headline: "Fullstack Developer  |  UI/UX Designer",
      location: "Kota, Indonesia",
      phone: "+62 812 3456 7890",
      email: "nama.anda@email.com",
      linkedin: "linkedin.com/in/username",
      github: "github.com/username",
      portfolio: "portfolio-anda.com"
    },
    summary:
      "Software developer and multidisciplinary designer pursuing a bachelor's degree in Computer Engineering. Experienced in building web applications, REST APIs, and design systems with measurable delivery outcomes.",
    education: [
      {
        id: uid(),
        degree: "B.A.Sc. in Multimedia Graphics Engineering Technology",
        institution: "Nama Politeknik atau Universitas",
        location: "Medan",
        startDate: "Aug 2024",
        endDate: "Expected Jul 2028",
        bullets: [
          "Cumulative GPA 3.85/4.00; relevant coursework in Web Engineering, Database Systems, and UI/UX Design."
        ]
      }
    ],
    experience: [
      {
        id: uid(),
        role: "Frontend & UI/UX Developer",
        organization: "Nama Studio atau Perusahaan",
        location: "Medan",
        startDate: "Jan 2026",
        endDate: "Present",
        isCurrent: true,
        bullets: [
          "Built responsive web interfaces using React and TypeScript, reducing page load time by 35%.",
          "Designed reusable Figma component libraries adopted across 4 client web projects."
        ]
      },
      {
        id: uid(),
        role: "Public Relations Staff",
        organization: "Nama Organisasi Kampus",
        location: "Medan",
        startDate: "Sep 2025",
        endDate: "Dec 2025",
        isCurrent: false,
        bullets: [
          "Grew official Instagram audience by 50% (from 400 to 600 followers) through structured content calendars."
        ]
      }
    ],
    projects: [
      {
        id: uid(),
        name: "Papyrlocal — Offline ATS CV Studio",
        techStack: "TypeScript, React, OpenXML, Client-Side Web App",
        date: "Dec 2026",
        link: "github.com/username/papyrlocal",
        bullets: [
          "Engineered a zero-server CV generator producing ATS-compliant .docx and vector PDF files locally."
        ]
      }
    ],
    skills: [
      {
        id: uid(),
        category: "Software Development",
        items: "TypeScript, JavaScript, React, Node.js, Python, SQL, PostgreSQL, REST API"
      },
      {
        id: uid(),
        category: "Design & Tooling",
        items: "Figma, Adobe Photoshop, Adobe Illustrator, Git, GitHub, VS Code"
      },
      {
        id: uid(),
        category: "Languages",
        items: "Indonesian (Native), English (Professional Working, B2)"
      }
    ],
    certifications: [
      {
        id: uid(),
        title: "Junior Graphic Designer",
        issuer: "BNSP Indonesia",
        detail: "Issued May 2024; valid through May 2027."
      }
    ],
    awards: [
      {
        id: uid(),
        title: "Merit Scholarship Awardee",
        issuer: "Nama Lembaga",
        detail: "Awarded Jun 2026 for academic performance and community impact."
      }
    ]
  };
}

export function getEmptyCv(): CvData {
  return {
    header: {
      fullName: "",
      headline: "",
      location: "",
      phone: "",
      email: "",
      linkedin: "",
      github: "",
      portfolio: ""
    },
    summary: "",
    education: [],
    experience: [],
    projects: [],
    skills: [],
    certifications: [],
    awards: []
  };
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map(item => (typeof item === "string" ? item : String(item ?? "")));
}

function normalizeEducation(raw: unknown): CvEducation {
  const item = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    id: asString(item.id) || uid(),
    degree: asString(item.degree),
    institution: asString(item.institution),
    location: asString(item.location),
    startDate: asString(item.startDate),
    endDate: asString(item.endDate),
    bullets: asStringArray(item.bullets)
  };
}

function normalizeExperience(raw: unknown): CvExperience {
  const item = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const isCurrent = Boolean(item.isCurrent);
  return {
    id: asString(item.id) || uid(),
    role: asString(item.role),
    organization: asString(item.organization),
    location: asString(item.location),
    startDate: asString(item.startDate),
    endDate: isCurrent ? "Present" : asString(item.endDate),
    isCurrent,
    bullets: asStringArray(item.bullets)
  };
}

function normalizeProject(raw: unknown): CvProject {
  const item = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    id: asString(item.id) || uid(),
    name: asString(item.name),
    techStack: asString(item.techStack),
    date: asString(item.date),
    link: asString(item.link),
    bullets: asStringArray(item.bullets)
  };
}

function normalizeSkill(raw: unknown): CvSkill {
  const item = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    id: asString(item.id) || uid(),
    category: asString(item.category),
    items: asString(item.items)
  };
}

function normalizeCredential(raw: unknown): CvCredential {
  const item = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    id: asString(item.id) || uid(),
    title: asString(item.title),
    issuer: asString(item.issuer),
    detail: asString(item.detail)
  };
}

export function normalizeCvData(raw: unknown): CvData | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (!obj.header || typeof obj.header !== "object") return null;
  if (!Array.isArray(obj.experience)) return null;

  const h = obj.header as Record<string, unknown>;
  return {
    header: {
      fullName: asString(h.fullName),
      headline: asString(h.headline),
      location: asString(h.location),
      phone: asString(h.phone),
      email: asString(h.email),
      linkedin: asString(h.linkedin),
      github: asString(h.github),
      portfolio: asString(h.portfolio)
    },
    summary: asString(obj.summary),
    education: Array.isArray(obj.education) ? obj.education.map(normalizeEducation) : [],
    experience: obj.experience.map(normalizeExperience),
    projects: Array.isArray(obj.projects) ? obj.projects.map(normalizeProject) : [],
    skills: Array.isArray(obj.skills) ? obj.skills.map(normalizeSkill) : [],
    certifications: Array.isArray(obj.certifications)
      ? obj.certifications.map(normalizeCredential)
      : [],
    awards: Array.isArray(obj.awards) ? obj.awards.map(normalizeCredential) : []
  };
}
