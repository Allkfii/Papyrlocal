import type { CvData, CvLanguage } from "../../types/cv";
import { CV_SECTION_TITLES } from "../cv/defaults";
import { buildZipStore } from "./zip";

export function escXml(s: string): string {
  // Strip XML 1.0 illegal control characters (e.g. U+000B vertical tab) before escaping.
  return String(s || "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\uFFFE\uFFFF]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function runXml(text: string, szHalfPt = 19, bold = false, color = "000000"): string {
  return `<w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>${
    bold ? "<w:b/>" : ""
  }<w:color w:val="${color}"/><w:sz w:val="${szHalfPt}"/><w:szCs w:val="${szHalfPt}"/></w:rPr><w:t xml:space="preserve">${escXml(
    text
  )}</w:t></w:r>`;
}

export function buildDocxBytes(cv: CvData, lang: CvLanguage = "en"): Uint8Array {
  const labels = CV_SECTION_TITLES[lang];

  const pSec = (title: string) =>
    `<w:p><w:pPr><w:keepNext/><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="2" w:color="000000"/></w:pBdr><w:spacing w:before="180" w:after="70" w:line="252" w:lineRule="auto"/></w:pPr>${runXml(
      title.toUpperCase(),
      21,
      true,
      "000000"
    )}</w:p>`;

  const pHead = (leftBold: string, leftMuted: string, rightDate: string) =>
    `<w:p><w:pPr><w:keepNext/><w:tabs><w:tab w:val="right" w:pos="10206"/></w:tabs><w:spacing w:before="90" w:after="30" w:line="264" w:lineRule="auto"/></w:pPr>${runXml(
      leftBold,
      20,
      true,
      "000000"
    )}${leftMuted ? runXml("  |  " + leftMuted, 19, false, "444444") : ""}<w:r><w:tab/></w:r>${runXml(
      rightDate,
      19,
      false,
      "000000"
    )}</w:p>`;

  const pBullet = (txt: string) =>
    `<w:p><w:pPr><w:spacing w:before="0" w:after="30" w:line="276" w:lineRule="auto"/><w:ind w:left="255" w:hanging="170"/></w:pPr>${runXml(
      "•  ",
      19,
      false,
      "000000"
    )}${runXml(txt, 19, false, "000000")}</w:p>`;

  let body = "";
  const h = cv.header;
  body += `<w:p><w:pPr><w:spacing w:before="0" w:after="30" w:line="240" w:lineRule="auto"/></w:pPr>${runXml(
    h.fullName || "NAMA LENGKAP",
    32,
    true,
    "000000"
  )}</w:p>`;
  if (h.headline.trim()) {
    body += `<w:p><w:pPr><w:spacing w:before="0" w:after="50" w:line="252" w:lineRule="auto"/></w:pPr>${runXml(
      h.headline,
      20,
      false,
      "444444"
    )}</w:p>`;
  }

  const c1 = [h.location, h.phone, h.email].filter(v => v && v.trim()).join("  |  ");
  if (c1) {
    body += `<w:p><w:pPr><w:spacing w:before="0" w:after="30" w:line="252" w:lineRule="auto"/></w:pPr>${runXml(
      c1,
      18,
      false,
      "000000"
    )}</w:p>`;
  }

  const c2 = [h.linkedin, h.github, h.portfolio].filter(v => v && v.trim()).join("  |  ");
  if (c2) {
    body += `<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="4" w:space="3" w:color="CCCCCC"/></w:pBdr><w:spacing w:before="0" w:after="80" w:line="252" w:lineRule="auto"/></w:pPr>${runXml(
      c2,
      18,
      false,
      "000000"
    )}</w:p>`;
  }

  if (cv.summary && cv.summary.trim()) {
    body += pSec(labels.summary);
    body += `<w:p><w:pPr><w:spacing w:before="0" w:after="40" w:line="276" w:lineRule="auto"/></w:pPr>${runXml(
      cv.summary,
      19,
      false,
      "000000"
    )}</w:p>`;
  }

  if (cv.education.length) {
    body += pSec(labels.education);
    cv.education.forEach(ed => {
      const org = [ed.institution, ed.location].filter(Boolean).join(", ");
      const dt = [ed.startDate, ed.endDate].filter(Boolean).join(" - ");
      body += pHead(ed.degree, org, dt);
      ed.bullets.filter(b => b.trim()).forEach(b => {
        body += pBullet(b);
      });
    });
  }

  if (cv.experience.length) {
    const presentLabel = lang === "id" ? "Sekarang" : "Present";
    body += pSec(labels.experience);
    cv.experience.forEach(ex => {
      const org = [ex.organization, ex.location].filter(Boolean).join(", ");
      const dt = [ex.startDate, ex.isCurrent ? presentLabel : ex.endDate].filter(Boolean).join(" - ");
      body += pHead(ex.role, org, dt);
      ex.bullets.filter(b => b.trim()).forEach(b => {
        body += pBullet(b);
      });
    });
  }

  if (cv.projects.length) {
    body += pSec(labels.projects);
    cv.projects.forEach(pr => {
      const meta = [pr.techStack, pr.link].filter(Boolean).join(" | ");
      body += pHead(pr.name, meta, pr.date);
      pr.bullets.filter(b => b.trim()).forEach(b => {
        body += pBullet(b);
      });
    });
  }

  if (cv.skills.length) {
    body += pSec(labels.skills);
    cv.skills.forEach(sk => {
      if (!sk.category && !sk.items) return;
      body += `<w:p><w:pPr><w:spacing w:before="0" w:after="40" w:line="276" w:lineRule="auto"/></w:pPr>${runXml(
        sk.category + ": ",
        19,
        true,
        "000000"
      )}${runXml(sk.items, 19, false, "000000")}</w:p>`;
    });
  }

  const credGroups: Array<[string, typeof cv.certifications]> = [
    [labels.certifications, cv.certifications],
    [labels.awards, cv.awards]
  ];
  credGroups.forEach(([title, arr]) => {
    if (!arr.length) return;
    body += pSec(title);
    arr.forEach(it => {
      const tail = (it.issuer ? ` (${it.issuer})` : "") + (it.detail ? `: ${it.detail}` : "");
      body += `<w:p><w:pPr><w:spacing w:before="0" w:after="30" w:line="276" w:lineRule="auto"/><w:ind w:left="255" w:hanging="170"/></w:pPr>${runXml(
        "•  ",
        19,
        false,
        "000000"
      )}${runXml(it.title, 19, true, "000000")}${runXml(tail, 19, false, "000000")}</w:p>`;
    });
  });

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
    ${body}
    <w:sectPr>
      <w:footerReference w:type="default" r:id="rIdFooter1"/>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="720" w:right="850" w:bottom="720" w:left="850" w:header="425" w:footer="425" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`;

  const pageWord = lang === "id" ? "Halaman" : "Page";
  const ofWord = lang === "id" ? "dari" : "of";

  const footerXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:p>
    <w:pPr><w:jc w:val="right"/></w:pPr>
    ${runXml((h.fullName || "CV") + `  |  ${pageWord} `, 16, false, "444444")}
    <w:r><w:fldChar w:fldCharType="begin"/></w:r>
    <w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r>
    <w:r><w:fldChar w:fldCharType="separate"/></w:r>
    ${runXml("1", 16, false, "444444")}
    <w:r><w:fldChar w:fldCharType="end"/></w:r>
    ${runXml(` ${ofWord} `, 16, false, "444444")}
    <w:r><w:fldChar w:fldCharType="begin"/></w:r>
    <w:r><w:instrText xml:space="preserve"> NUMPAGES </w:instrText></w:r>
    <w:r><w:fldChar w:fldCharType="separate"/></w:r>
    ${runXml("1", 16, false, "444444")}
    <w:r><w:fldChar w:fldCharType="end"/></w:r>
  </w:p>
</w:ftr>`;

  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-officedocument.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>
  <Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>
</Types>`;

  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rIdFooter1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>
  <Relationship Id="rIdSettings1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>
</Relationships>`;

  const settingsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:updateFields w:val="true"/>
</w:settings>`;

  return buildZipStore([
    { name: "[Content_Types].xml", content: contentTypes },
    { name: "_rels/.rels", content: rootRels },
    { name: "word/_rels/document.xml.rels", content: docRels },
    { name: "word/document.xml", content: documentXml },
    { name: "word/footer1.xml", content: footerXml },
    { name: "word/settings.xml", content: settingsXml }
  ]);
}
