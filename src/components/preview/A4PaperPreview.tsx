import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CvData, CvLanguage } from "../../types/cv";
import { CV_SECTION_TITLES } from "../../lib/cv/defaults";

interface A4PaperPreviewProps {
  cv: CvData;
  cvLang: CvLanguage;
  zoomMode: "fit" | number;
  onPageCountChange: (pages: number) => void;
}

const A4_WIDTH_PX = 793.7;
const A4_HEIGHT_PX = 1122.5;

export function A4PaperPreview({
  cv,
  cvLang,
  zoomMode,
  onPageCountChange
}: A4PaperPreviewProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  const [fitScale, setFitScale] = useState(1);
  const [paperHeightPx, setPaperHeightPx] = useState(A4_HEIGHT_PX);
  const [pages, setPages] = useState(1);

  const labels = CV_SECTION_TITLES[cvLang];
  const h = cv.header;
  const contact1 = [h.location, h.phone, h.email].filter(v => v && v.trim()).join("  |  ");
  const contact2 = [h.linkedin, h.github, h.portfolio].filter(v => v && v.trim()).join("  |  ");

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof ResizeObserver === "undefined") return;

    const updateFit = () => {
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
    const hPx = el.scrollHeight;
    setPaperHeightPx(hPx);
    const nextPages = Math.max(1, Math.ceil((hPx - 12) / A4_HEIGHT_PX));
    setPages(nextPages);
    onPageCountChange(nextPages);
  }, [cv, cvLang, onPageCountChange]);

  const activeScale = zoomMode === "fit" ? fitScale : zoomMode;
  const scaledWidth = A4_WIDTH_PX * activeScale;
  const scaledHeight = paperHeightPx * activeScale;

  return (
    <div
      ref={stageRef}
      className="print-paper-stage flex w-full justify-center overflow-x-auto pb-6"
    >
      <div
        className="print-paper-scaler relative shrink-0"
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
          <div className="cv-name">{h.fullName || "NAMA LENGKAP"}</div>
          {h.headline.trim() && <div className="cv-headline">{h.headline}</div>}
          {contact1 && <div className="cv-contact">{contact1}</div>}
          {contact2 && <div className="cv-contact-links">{contact2}</div>}

          {cv.summary.trim() && (
            <>
              <div className="cv-sec-title">{labels.summary}</div>
              <p className="cv-summary">{cv.summary}</p>
            </>
          )}

          {cv.education.length > 0 && (
            <>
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
            </>
          )}

          {cv.experience.length > 0 && (
            <>
              <div className="cv-sec-title">{labels.experience}</div>
              {cv.experience.map(ex => {
                const org = [ex.organization, ex.location].filter(Boolean).join(", ");
                const endTxt = ex.isCurrent ? "Present" : ex.endDate;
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
            </>
          )}

          {cv.projects.length > 0 && (
            <>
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
            </>
          )}

          {cv.skills.length > 0 && (
            <>
              <div className="cv-sec-title">{labels.skills}</div>
              {cv.skills.map(sk => {
                if (!sk.category && !sk.items) return null;
                return (
                  <div key={sk.id} className="cv-skill-row">
                    <span className="cv-skill-cat">{sk.category}:</span> {sk.items}
                  </div>
                );
              })}
            </>
          )}

          {cv.certifications.length > 0 && (
            <>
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
            </>
          )}

          {cv.awards.length > 0 && (
            <>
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
            </>
          )}

          {pages > 1 && (
            <div className="page-break-guide no-print">
              <span>Batas Halaman 1 (A4)</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
