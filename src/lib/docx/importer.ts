import type { CvCredential, CvData } from "../../types/cv";
import { getEmptyCv, uid } from "../cv/defaults";
import { readZipEntryText } from "./zip";

function collectParagraphText(p: Element): string {
  let out = "";
  const walk = (node: Node) => {
    if (node.nodeType === 1) {
      const el = node as Element;
      const local = el.localName || el.tagName.replace(/^.*:/, "");
      if (local === "tab") {
        out += "\t";
        return;
      }
      if (local === "br") {
        out += " ";
        return;
      }
      if (local === "t") {
        out += el.textContent || "";
        return;
      }
    }
    for (let i = 0; i < node.childNodes.length; i++) {
      walk(node.childNodes[i]);
    }
  };
  walk(p);
  return out.trim();
}

export async function extractDocxLines(arrayBuffer: ArrayBuffer): Promise<string[]> {
  const xmlStr = await readZipEntryText(arrayBuffer, "word/document.xml");
  const xmlDoc = new DOMParser().parseFromString(xmlStr, "application/xml");
  const ps = Array.from(xmlDoc.getElementsByTagName("w:p"));
  return ps.map(collectParagraphText).filter(line => line.length > 0);
}

type SectionTarget =
  | ""
  | "summary"
  | "education"
  | "experience"
  | "projects"
  | "skills"
  | "certifications"
  | "awards";

function detectSectionHeading(line: string): SectionTarget | null {
  const u = line.trim().toUpperCase();
  if (/^((PROFESSIONAL\s+)?SUMMARY|RINGKASAN(\s+PROFESIONAL)?)$/.test(u)) return "summary";
  if (/^(EDUCATION|PENDIDIKAN)$/.test(u)) return "education";
  if (/^(EXPERIENCE(\s*&\s*LEADERSHIP)?|WORK\s+EXPERIENCE|PENGALAMAN(\s*&\s*KEPEMIMPINAN)?)$/.test(u)) {
    return "experience";
  }
  if (/^((SELECTED\s+)?PROJECTS|PROYEK(\s+PILIHAN)?)$/.test(u)) return "projects";
  if (/^(SKILLS|KEAHLIAN)$/.test(u)) return "skills";
  if (/^(CERTIFICATIONS(\s*&\s*LICENSES)?|SERTIFIKASI(\s*&\s*LISENSI)?)$/.test(u)) return "certifications";
  if (/^(AWARDS(\s*&\s*SCHOLARSHIPS)?|PENGHARGAAN(\s*&\s*BEASISWA)?)$/.test(u)) return "awards";
  return null;
}

function splitOrgAndLocation(raw: string): { org: string; location: string } {
  const idx = raw.lastIndexOf(",");
  if (idx === -1) return { org: raw.trim(), location: "" };
  return {
    org: raw.slice(0, idx).trim(),
    location: raw.slice(idx + 1).trim()
  };
}

function splitDateRange(raw: string): { startDate: string; endDate: string } {
  const parts = raw.split(/\s+[-–]\s+/);
  if (parts.length >= 2) {
    return { startDate: parts[0].trim(), endDate: parts.slice(1).join(" - ").trim() };
  }
  return { startDate: raw.trim(), endDate: "" };
}

function parseEntryLine(line: string): { leftBold: string; leftMuted: string; rightDate: string } {
  const [leftRaw, rightRaw = ""] = line.split("\t");
  const pipeParts = leftRaw.split("|").map(s => s.trim()).filter(Boolean);
  return {
    leftBold: pipeParts[0] || leftRaw.trim(),
    leftMuted: pipeParts.slice(1).join(" | "),
    rightDate: rightRaw.trim()
  };
}

function parseCredentialBullet(line: string): CvCredential {
  const clean = line.replace(/^[•\-*]\s*/, "").trim();
  const m = clean.match(/^([^(]+?)(?:\s*\(([^)]+)\))?(?::\s*(.+))?$/);
  if (!m) {
    return { id: uid(), title: clean, issuer: "", detail: "" };
  }
  return {
    id: uid(),
    title: (m[1] || "").trim(),
    issuer: (m[2] || "").trim(),
    detail: (m[3] || "").trim()
  };
}

function looksLikeContactLine(line: string): boolean {
  return /@|linkedin\.com|github\.com|https?:\/\/|(\+|\b0)\d[\d\s-]{7,15}\d|(^|\s|\|)[\w.-]+\.(com|id|dev|io|org|net|co)\b/i.test(
    line
  );
}

export function mapLinesToCv(lines: string[]): CvData {
  const next = getEmptyCv();
  if (lines.length === 0) return next;

  next.header.fullName = lines[0] || "";
  let bodyStartIdx = 1;

  if (lines[1] && !detectSectionHeading(lines[1]) && !looksLikeContactLine(lines[1])) {
    next.header.headline = lines[1];
    bodyStartIdx = 2;
  }

  const headerLines: string[] = [];
  for (let i = bodyStartIdx; i < lines.length; i++) {
    if (detectSectionHeading(lines[i])) {
      bodyStartIdx = i;
      break;
    }
    headerLines.push(lines[i]);
    if (i === lines.length - 1) bodyStartIdx = lines.length;
  }

  const headerBlob = headerLines.join("\n");
  const emailM = headerBlob.match(/[\w.+-]+@[\w-]+\.[\w.-]+/);
  if (emailM) next.header.email = emailM[0];
  const phoneM = headerBlob.match(/\+?\d[\d\s-]{7,16}\d/);
  if (phoneM) next.header.phone = phoneM[0].trim();
  const liM = headerBlob.match(/linkedin\.com\/in\/[^\s|]+/i);
  if (liM) next.header.linkedin = liM[0];
  const ghM = headerBlob.match(/github\.com\/[^\s|]+/i);
  if (ghM) next.header.github = ghM[0];

  // Extract location and portfolio from pipe-delimited header lines
  headerLines.forEach(hl => {
    hl.split("|")
      .map(part => part.trim())
      .filter(Boolean)
      .forEach(part => {
        if (part.includes("@")) return;
        if (/^\+?\d[\d\s-]{7,16}\d$/.test(part)) return;
        if (/linkedin\.com\/in\//i.test(part)) return;
        if (/github\.com\//i.test(part)) return;
        if (/\.[a-z]{2,}/i.test(part) && !next.header.portfolio) {
          next.header.portfolio = part;
        } else if (!next.header.location) {
          next.header.location = part;
        }
      });
  });

  let curSec: SectionTarget = "";
  lines.slice(bodyStartIdx).forEach(line => {
    const heading = detectSectionHeading(line);
    if (heading) {
      curSec = heading;
      return;
    }

    const trimmed = line.trim();
    const isBullet = /^[•\-*]/.test(trimmed);

    if (curSec === "summary") {
      next.summary = next.summary ? `${next.summary} ${trimmed}` : trimmed;
    } else if (curSec === "skills" && trimmed.includes(":")) {
      const idx = trimmed.indexOf(":");
      next.skills.push({
        id: uid(),
        category: trimmed.slice(0, idx).trim(),
        items: trimmed.slice(idx + 1).trim()
      });
    } else if (curSec === "experience") {
      if (isBullet && next.experience.length) {
        next.experience[next.experience.length - 1].bullets.push(trimmed.replace(/^[•\-*]\s*/, ""));
      } else {
        const { leftBold, leftMuted, rightDate } = parseEntryLine(trimmed);
        const { org, location } = splitOrgAndLocation(leftMuted);
        const { startDate, endDate } = splitDateRange(rightDate);
        const isCurrent = /present|sekarang|saat ini/i.test(rightDate || trimmed);
        next.experience.push({
          id: uid(),
          role: leftBold,
          organization: org,
          location,
          startDate,
          endDate: isCurrent ? "Present" : endDate,
          isCurrent,
          bullets: []
        });
      }
    } else if (curSec === "education") {
      if (isBullet && next.education.length) {
        next.education[next.education.length - 1].bullets.push(trimmed.replace(/^[•\-*]\s*/, ""));
      } else {
        const { leftBold, leftMuted, rightDate } = parseEntryLine(trimmed);
        const { org, location } = splitOrgAndLocation(leftMuted);
        const { startDate, endDate } = splitDateRange(rightDate);
        next.education.push({
          id: uid(),
          degree: leftBold,
          institution: org,
          location,
          startDate,
          endDate,
          bullets: []
        });
      }
    } else if (curSec === "projects") {
      if (isBullet && next.projects.length) {
        next.projects[next.projects.length - 1].bullets.push(trimmed.replace(/^[•\-*]\s*/, ""));
      } else {
        const { leftBold, leftMuted, rightDate } = parseEntryLine(trimmed);
        const metaParts = leftMuted.split("|").map(s => s.trim()).filter(Boolean);
        let link = "";
        const techParts: string[] = [];
        metaParts.forEach(part => {
          if (!link && /(github\.com|gitlab\.com|https?:\/\/|\.[a-z]{2,}\/)/i.test(part)) {
            link = part;
          } else {
            techParts.push(part);
          }
        });
        next.projects.push({
          id: uid(),
          name: leftBold,
          techStack: techParts.join(" | "),
          date: rightDate,
          link,
          bullets: []
        });
      }
    } else if (curSec === "certifications") {
      next.certifications.push(parseCredentialBullet(trimmed));
    } else if (curSec === "awards") {
      next.awards.push(parseCredentialBullet(trimmed));
    }
  });

  return next;
}
