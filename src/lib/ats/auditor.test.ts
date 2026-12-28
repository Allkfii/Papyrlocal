import { describe, expect, it } from "vitest";
import { getDefaultCv, getEmptyCv, normalizeCvData, uid } from "../cv/defaults";
import { runAudit } from "./auditor";

describe("runAudit", () => {
  it("scores the default sample CV at 100 with zero issues", () => {
    const res = runAudit(getDefaultCv());
    expect(res.score).toBe(100);
    expect(res.issues).toHaveLength(0);
    expect(res.metrics.words).toBeGreaterThan(50);
  });

  it("flags empty name, invalid email, missing + phone, and developer with zero projects", () => {
    const cv = getEmptyCv();
    cv.header.headline = "Software Engineer";
    cv.header.email = "invalid-email";
    cv.header.phone = "081234567890";

    const res = runAudit(cv);
    expect(res.score).toBe(55); // 100 - 15 (name) - 10 (email) - 5 (phone) - 15 (projects)
    expect(res.issues.some(i => i.section === "header" && i.sev === "high")).toBe(true);
    expect(res.issues.some(i => i.section === "projects" && i.sev === "high")).toBe(true);
  });

  it("detects reverse-chronological ordering errors in active roles", () => {
    const cv = getDefaultCv();
    cv.experience = [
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

    const res = runAudit(cv);
    expect(res.issues.some(i => i.section === "experience" && i.sev === "high")).toBe(true);
  });

  it("flags full month names, passive bullet starters, and growth percentage math errors", () => {
    const cv = getDefaultCv();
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
