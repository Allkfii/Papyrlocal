export type CvLanguage = "en" | "id";

export type CvSectionKey =
  | "header"
  | "summary"
  | "education"
  | "experience"
  | "projects"
  | "skills"
  | "certifications"
  | "awards";

export interface CvHeader {
  fullName: string;
  headline: string;
  location: string;
  phone: string;
  email: string;
  linkedin: string;
  github: string;
  portfolio: string;
}

export interface CvEducation {
  id: string;
  degree: string;
  institution: string;
  location: string;
  startDate: string;
  endDate: string;
  bullets: string[];
}

export interface CvExperience {
  id: string;
  role: string;
  organization: string;
  location: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  bullets: string[];
}

export interface CvProject {
  id: string;
  name: string;
  techStack: string;
  date: string;
  link: string;
  bullets: string[];
}

export interface CvSkill {
  id: string;
  category: string;
  items: string;
}

export interface CvCredential {
  id: string;
  title: string;
  issuer: string;
  detail: string;
}

export interface CvData {
  header: CvHeader;
  summary: string;
  education: CvEducation[];
  experience: CvExperience[];
  projects: CvProject[];
  skills: CvSkill[];
  certifications: CvCredential[];
  awards: CvCredential[];
}

export interface CvDocument {
  id: string;
  title: string;
  updatedAt: string;
  cvLang: CvLanguage;
  data: CvData;
}

export interface WorkspaceState {
  activeId: string;
  documents: CvDocument[];
}

export type AuditSeverity = "high" | "med" | "info";

export interface AuditIssue {
  id: string;
  section: CvSectionKey;
  sev: AuditSeverity;
  msg: string;
}

export interface AuditMetrics {
  words: number;
  bullets: number;
  activeRoles: number;
}

export interface AuditResult {
  score: number;
  issues: AuditIssue[];
  metrics: AuditMetrics;
}
