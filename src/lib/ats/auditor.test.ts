import { describe, expect, it } from "vitest";
import type { CvData } from "../../types/cv";
import { getDefaultCv, getEmptyCv, normalizeCvData, uid } from "../cv/defaults";
import { runAudit } from "./auditor";

function makeRealCompleteCv(): CvData {
  return {
    header: {
      fullName: "BUDI SANTOSO",
      headline: "Fullstack Developer  |  UI/UX Designer",
      location: "Jakarta, Indonesia",
      phone: "+62 812 9988 7766",
      email: "budi.santoso@example.org",
      linkedin: "linkedin.com/in/budisantoso",
      github: "github.com/budisantoso",
      portfolio: "budisantoso.dev"
    },
    summary:
      "Software engineer with 3 years of experience shipping accessible React applications and backend REST APIs.",
    education: [
      {
        id: uid(),
        degree: "B.Sc. in Computer Science",
        institution: "Universitas Indonesia",
        location: "Depok",
        startDate: "Aug 2020",
        endDate: "Jul 2024",
        bullets: ["GPA 3.88/4.00; Dean's List recipient."]
      }
    ],
    experience: [
      {
        id: uid(),
        role: "Frontend Engineer",
        organization: "PT Karya Digital",
        location: "Jakarta",
        startDate: "Jan 2025",
        endDate: "Present",
        isCurrent: true,
        bullets: ["Built modular React design system used across 5 web products."]
      },
      {
        id: uid(),
        role: "Junior Web Developer",
        organization: "Studio Nusantara",
        location: "Bandung",
        startDate: "Aug 2024",
        endDate: "Dec 2024",
        isCurrent: false,
        bullets: ["Reduced checkout latency by 30% using query caching."]
      }
    ],
    projects: [
      {
        id: uid(),
        name: "Papyrlocal Studio",
        techStack: "TypeScript, React, OpenXML",
        date: "Dec 2026",
        link: "github.com/budisantoso/papyrlocal",
        bullets: ["Engineered zero-server document editor with deterministic ATS auditing."]
      }
    ],
    skills: [
      { id: uid(), category: "Engineering", items: "TypeScript, React, Node.js, PostgreSQL" }
    ],
    certifications: [],
    awards: []
  };
}

describe("runAudit", () => {
  it("scores a complete non-placeholder CV at 100 with zero issues", () => {
    const res = runAudit(makeRealCompleteCv());
    expect(res.score).toBe(100);
    expect(res.issues).toHaveLength(0);
    expect(res.metrics.words).toBeGreaterThan(50);
  });

  it("warns on default template placeholders so raw sample data is not rated Siap ATS", () => {
    const res = runAudit(getDefaultCv());
    expect(res.score).toBe(80);
    expect(res.issues.some(i => i.msg.includes("template placeholder"))).toBe(true);
  });

  it("gives a genuinely low score for empty CV and name+email-only CV", () => {
    const emptyRes = runAudit(getEmptyCv());
    expect(emptyRes.score).toBeLessThan(30);

    const minimal = getEmptyCv();
    minimal.header.fullName = "Budi Santoso";
    minimal.header.email = "budi@example.org";
    const minimalRes = runAudit(minimal);
    expect(minimalRes.score).toBeLessThan(50);
  });

  it("flags empty name, invalid email, missing + phone, and developer with zero projects", () => {
    const cv = makeRealCompleteCv();
    cv.header.fullName = "";
    cv.header.headline = "Software Engineer";
    cv.header.email = "invalid-email";
    cv.header.phone = "081234567890";
    cv.projects = [];

    const res = runAudit(cv);
    expect(res.issues.some(i => i.section === "header" && i.sev === "high")).toBe(true);
    expect(res.issues.some(i => i.section === "projects" && i.sev === "high")).toBe(true);
  });

  it("detects reverse-chronological ordering errors in both active and completed roles", () => {
    const cv1 = makeRealCompleteCv();
    cv1.experience = [
      {
        id: uid(),
        role: "Past Role",
        organization: "Org A",
        location: "Jakarta",
        startDate: "Jan 2025",
        endDate: "Dec 2025",
        isCurrent: false,
        bullets: ["Built internal tools."]
      },
      {
        id: uid(),
        role: "Current Role",
        organization: "Org B",
        location: "Jakarta",
        startDate: "Jan 2026",
        endDate: "Present",
        isCurrent: true,
        bullets: ["Led frontend architecture."]
      }
    ];
    expect(runAudit(cv1).issues.some(i => i.section === "experience" && i.sev === "high")).toBe(true);

    const cv2 = makeRealCompleteCv();
    cv2.experience = [
      {
        id: uid(),
        role: "Older Completed Role",
        organization: "Org A",
        location: "Jakarta",
        startDate: "Jan 2023",
        endDate: "Dec 2023",
        isCurrent: false,
        bullets: ["Maintained legacy portal."]
      },
      {
        id: uid(),
        role: "Newer Completed Role",
        organization: "Org B",
        location: "Jakarta",
        startDate: "Jan 2024",
        endDate: "Dec 2024",
        isCurrent: false,
        bullets: ["Shipped v2 dashboard."]
      }
    ];
    expect(runAudit(cv2).issues.some(i => i.msg.includes("Urutan kronologis terbalik"))).toBe(true);
  });

  it("flags full month names, passive bullet starters, and growth percentage math errors", () => {
    const cv = makeRealCompleteCv();
    cv.experience = [
      {
        id: uid(),
        role: "Growth Specialist",
        organization: "Org C",
        location: "Bandung",
        startDate: "September 2025",
        endDate: "Present",
        isCurrent: true,
        bullets: [
          "Responsible for social campaigns.",
          "Grew followers by 90% from 400 to 600 within Q4."
        ]
      }
    ];

    const res = runAudit(cv);
    expect(res.issues.some(i => i.msg.includes("September"))).toBe(true);
    expect(res.issues.some(i => i.msg.includes("Poin pasif"))).toBe(true);
    expect(res.issues.some(i => i.msg.includes("Selisih hitung metrik"))).toBe(true);
  });
});

describe("normalizeCvData", () => {
  it("returns null for invalid payloads and normalizes missing optional arrays", () => {
    expect(normalizeCvData(null)).toBeNull();
    expect(normalizeCvData({ header: {} })).toBeNull();

    const normalized = normalizeCvData({
      header: { fullName: "Budi" },
      experience: []
    });
    expect(normalized).not.toBeNull();
    expect(normalized?.header.fullName).toBe("Budi");
    expect(normalized?.projects).toEqual([]);
    expect(normalized?.skills).toEqual([]);
  });
});
