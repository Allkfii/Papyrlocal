import { describe, expect, it } from "vitest";
import { getDefaultCv } from "../cv/defaults";
import { buildDocxBytes } from "./builder";
import { extractDocxLines, mapLinesToCv } from "./importer";
import { buildZipStore, crc32, readZipEntryText } from "./zip";

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const buf = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buf).set(bytes);
  return buf;
}

describe("ZIP & OpenXML .docx engine", () => {
  it("computes standard CRC32 values", () => {
    const bytes = new TextEncoder().encode("123456789");
    expect(crc32(bytes)).toBe(0xcbf43926);
  });

  it("packages and reads UTF-8 files from a STORE ZIP archive", async () => {
    const zipBytes = buildZipStore([
      { name: "hello.txt", content: "Halo ATS CV Builder — Lokal!" }
    ]);
    const text = await readZipEntryText(toArrayBuffer(zipBytes), "hello.txt");
    expect(text).toBe("Halo ATS CV Builder — Lokal!");
  });

  it("builds a valid .docx and round-trips core sections via extractDocxLines and mapLinesToCv", async () => {
    const sample = getDefaultCv();
    const docxBytes = buildDocxBytes(sample, "en");
    const ab = toArrayBuffer(docxBytes);

    const docXml = await readZipEntryText(ab, "word/document.xml");
    expect(docXml).toContain("<w:document");
    expect(docXml).toContain("NAMA LENGKAP ANDA");

    const lines = await extractDocxLines(ab);
    expect(lines[0]).toBe(sample.header.fullName);

    const imported = mapLinesToCv(lines);
    expect(imported.header.fullName).toBe(sample.header.fullName);
    expect(imported.header.email).toBe(sample.header.email);
    expect(imported.header.phone).toBe(sample.header.phone);
    expect(imported.header.linkedin).toBe(sample.header.linkedin);
    expect(imported.summary).toBe(sample.summary);
    expect(imported.education).toHaveLength(sample.education.length);
    expect(imported.experience).toHaveLength(sample.experience.length);
    expect(imported.experience[0]?.isCurrent).toBe(true);
    expect(imported.projects).toHaveLength(sample.projects.length);
    expect(imported.skills).toHaveLength(sample.skills.length);
    expect(imported.certifications).toHaveLength(sample.certifications.length);
    expect(imported.awards).toHaveLength(sample.awards.length);
  });
});
