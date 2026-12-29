import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CvData, CvLanguage, CvSectionKey } from "../../types/cv";
import { CV_SECTION_TITLES } from "../../lib/cv/defaults";

interface A4PaperPreviewProps {
  cv: CvData;
  cvLang: CvLanguage;
  zoomMode: "fit" | number;
  activeSection: CvSectionKey;
  onSelectSection: (section: CvSectionKey) => void;
  onPageCountChange: (pages: number) => void;
}

const PX_PER_MM = 96 / 25.4;
const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;
const MARGIN_Y_MM = 12.7;
const PRINTABLE_HEIGHT_MM = A4_HEIGHT_MM - MARGIN_Y_MM * 2; // 271.6mm

const A4_WIDTH_PX = A4_WIDTH_MM * PX_PER_MM; // ~793.7px
const A4_HEIGHT_PX = A4_HEIGHT_MM * PX_PER_MM; // ~1122.5px
const MARGIN_Y_TOTAL_PX = MARGIN_Y_MM * 2 * PX_PER_MM; // ~96px
const PRINTABLE_HEIGHT_PX = PRINTABLE_HEIGHT_MM * PX_PER_MM; // ~1026.5px

export function computeA4PageCount(paperScrollHeightPx: number): number {
  if (!paperScrollHeightPx || paperScrollHeightPx <= A4_HEIGHT_PX + 2) {
    return 1;
  }
  const contentHeightPx = Math.max(0, paperScrollHeightPx - MARGIN_Y_TOTAL_PX);
  return Math.max(1, Math.ceil((contentHeightPx - 2) / PRINTABLE_HEIGHT_PX));
}

export function A4PaperPreview({
  cv,
  cvLang,
  zoomMode,
  activeSection,
  onSelectSection,
  onPageCountChange
}: A4PaperPreviewProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  const [fitScale, setFitScale] = useState(1);
  const [paperHeightPx, setPaperHeightPx] = useState(A4_HEIGHT_PX);
  const [pages, setPages] = useState(1);

  const labels = CV_SECTION_TITLES[cvLang];
  const presentLabel = cvLang === "id" ? "Sekarang" : "Present";
  const h = cv.header;
  const contact1 = [h.location, h.phone, h.email].filter(v => v && v.trim()).join("  |  ");
  const contact2 = [h.linkedin, h.github, h.portfolio].filter(v => v && v.trim()).join("  |  ");

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof ResizeObserver === "undefined") return;

    const updateFit = () => {
      if (!stage.clientWidth) return;
      const available = Math.max(240, stage.clientWidth - 8);
      setFitScale(Math.min(1, available / A4_WIDTH_PX));
    };

    updateFit();
    const ro = new ResizeObserver(updateFit);
    ro.observe(stage);
    return () => ro.disconnect();
  }, []);

  useLayoutEffect(() => {
    const el = paperRef.current;
    if (!el) return;

    const measure = () => {
      const hPx = el.scrollHeight;
      if (!hPx) return;
      setPaperHeightPx(hPx);
      const nextPages = computeA4PageCount(hPx);
      setPages(nextPages);
      onPageCountChange(nextPages);
    };

    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [cv, cvLang, onPageCountChange]);

  const activeScale = zoomMode === "fit" ? fitScale : zoomMode;
  const scaledWidth = A4_WIDTH_PX * activeScale;
  const scaledHeight = paperHeightPx * activeScale;

  return (
    <div ref={stageRef} className="print-paper-stage w-full overflow-x-auto pb-6">
      <div
        className="print-paper-scaler relative mx-auto"
        style={{
          width: `${scaledWidth}px`,
          height: `${scaledHeight}px`
        }}
      >
        <div
          ref={paperRef}
          className="cv-paper"
          style={{
            transform: `scale(${activeScale})`,
            transformOrigin: "top left"
          }}
        >
          <div
            className="cv-tether-block"
            data-tethered={activeSection === "header"}
            onClick={() => onSelectSection("header")}
            title="Klik untuk mengedit Header & Kontak"
          >
            <div className="cv-name">{h.fullName || "NAMA LENGKAP"}</div>
            {h.headline.trim() && <div className="cv-headline">{h.headline}</div>}
            {contact1 && <div className="cv-contact">{contact1}</div>}
            {contact2 && <div className="cv-contact-links">{contact2}</div>}
          </div>

          {cv.summary.trim() && (
            <div
              className="cv-tether-block"
              data-tethered={activeSection === "summary"}
              onClick={() => onSelectSection("summary")}
              title="Klik untuk mengedit Ringkasan Profesional"
            >
              <div className="cv-sec-title">{labels.summary}</div>
              <p className="cv-summary">{cv.summary}</p>
            </div>
          )}

          {cv.education.length > 0 && (
            <div
              className="cv-tether-block"
              data-tethered={activeSection === "education"}
              onClick={() => onSelectSection("education")}
              title="Klik untuk mengedit Pendidikan"
            >
              <div className="cv-sec-title">{labels.education}</div>
              {cv.education.map(ed => {
                const org = [ed.institution, ed.location].filter(Boolean).join(", ");
                const dt = [ed.startDate, ed.endDate].filter(Boolean).join(" - ");
                const nonEmptyBullets = ed.bullets.filter(b => b.trim());
                return (
                  <div key={ed.id} className="cv-entry">
                    <div className="cv-entry-head">
                      <div className="cv-entry-left">
                        <span className="cv-entry-role">{ed.degree}</span>
                        {org && <span className="cv-entry-org"> | {org}</span>}
                      </div>
                      <div className="cv-entry-date">{dt}</div>
                    </div>
                    {nonEmptyBullets.length > 0 && (
                      <ul className="cv-bullets">
                        {nonEmptyBullets.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {cv.experience.length > 0 && (
            <div
              className="cv-tether-block"
              data-tethered={activeSection === "experience"}
              onClick={() => onSelectSection("experience")}
              title="Klik untuk mengedit Pengalaman & Kepemimpinan"
            >
              <div className="cv-sec-title">{labels.experience}</div>
              {cv.experience.map(ex => {
                const org = [ex.organization, ex.location].filter(Boolean).join(", ");
                const endTxt = ex.isCurrent ? presentLabel : ex.endDate;
                const dt = [ex.startDate, endTxt].filter(Boolean).join(" - ");
                const nonEmptyBullets = ex.bullets.filter(b => b.trim());
                return (
                  <div key={ex.id} className="cv-entry">
                    <div className="cv-entry-head">
                      <div className="cv-entry-left">
                        <span className="cv-entry-role">{ex.role}</span>
                        {org && <span className="cv-entry-org"> | {org}</span>}
                      </div>
                      <div className="cv-entry-date">{dt}</div>
                    </div>
                    {nonEmptyBullets.length > 0 && (
                      <ul className="cv-bullets">
                        {nonEmptyBullets.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {cv.projects.length > 0 && (
            <div
              className="cv-tether-block"
              data-tethered={activeSection === "projects"}
              onClick={() => onSelectSection("projects")}
              title="Klik untuk mengedit Proyek Pilihan"
            >
              <div className="cv-sec-title">{labels.projects}</div>
              {cv.projects.map(pr => {
                const meta = [pr.techStack, pr.link].filter(Boolean).join(" | ");
                const nonEmptyBullets = pr.bullets.filter(b => b.trim());
                return (
                  <div key={pr.id} className="cv-entry">
                    <div className="cv-entry-head">
                      <div className="cv-entry-left">
                        <span className="cv-entry-role">{pr.name}</span>
                        {meta && <span className="cv-entry-org"> | {meta}</span>}
                      </div>
                      <div className="cv-entry-date">{pr.date}</div>
                    </div>
                    {nonEmptyBullets.length > 0 && (
                      <ul className="cv-bullets">
                        {nonEmptyBullets.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {cv.skills.length > 0 && (
            <div
              className="cv-tether-block"
              data-tethered={activeSection === "skills"}
              onClick={() => onSelectSection("skills")}
              title="Klik untuk mengedit Keahlian"
            >
              <div className="cv-sec-title">{labels.skills}</div>
              {cv.skills.map(sk => {
                if (!sk.category && !sk.items) return null;
                return (
                  <div key={sk.id} className="cv-skill-row">
                    <span className="cv-skill-cat">{sk.category}:</span> {sk.items}
                  </div>
                );
              })}
            </div>
          )}

          {cv.certifications.length > 0 && (
            <div
              className="cv-tether-block"
              data-tethered={activeSection === "certifications"}
              onClick={() => onSelectSection("certifications")}
              title="Klik untuk mengedit Sertifikasi & Lisensi"
            >
              <div className="cv-sec-title">{labels.certifications}</div>
              <ul className="cv-bullets">
                {cv.certifications.map(c => (
                  <li key={c.id}>
                    <strong>{c.title}</strong>
                    {c.issuer ? ` (${c.issuer})` : ""}
                    {c.detail ? `: ${c.detail}` : ""}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {cv.awards.length > 0 && (
            <div
              className="cv-tether-block"
              data-tethered={activeSection === "awards"}
              onClick={() => onSelectSection("awards")}
              title="Klik untuk mengedit Penghargaan & Beasiswa"
            >
              <div className="cv-sec-title">{labels.awards}</div>
              <ul className="cv-bullets">
                {cv.awards.map(a => (
                  <li key={a.id}>
                    <strong>{a.title}</strong>
                    {a.issuer ? ` (${a.issuer})` : ""}
                    {a.detail ? `: ${a.detail}` : ""}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {Array.from({ length: Math.max(0, pages - 1) }, (_, idx) => {
            const pageNum = idx + 1;
            const guideTopMm = MARGIN_Y_MM + pageNum * PRINTABLE_HEIGHT_MM;
            return (
              <div
                key={pageNum}
                className="page-break-guide no-print"
                style={{ top: `${guideTopMm.toFixed(1)}mm` }}
              >
                <span>Batas Halaman {pageNum} (A4)</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
