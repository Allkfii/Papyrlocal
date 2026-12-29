import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { App } from "./App";
import { computeA4PageCount } from "./components/preview/A4PaperPreview";
import { getDefaultCv } from "./lib/cv/defaults";
import { STORAGE_KEY, WORKSPACE_KEY } from "./lib/cv/storage";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("App UI integration", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    localStorage.clear();
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it("renders redesigned workbench UI, live A4 preview, and persists to workspace + legacy storage", () => {
    act(() => {
      root.render(<App />);
    });

    const logoImgs = container.querySelectorAll<HTMLImageElement>('img[alt="Papyrlocal"]');
    expect(logoImgs.length).toBeGreaterThanOrEqual(2);
    expect(logoImgs[0]?.getAttribute("src")).toContain("logo-papyrlocal.png");
    expect(container.querySelector("h1")?.textContent?.trim()).toBe("");
    expect(container.textContent).toContain("Your documents, your device. Free and open source.");
    expect(container.textContent).toContain("Audit Kesiapan ATS");
    expect(container.textContent).toContain("Skor 80/100");
    expect(container.querySelector(".cv-name")?.textContent).toBe("NAMA LENGKAP ANDA");

    const nameInput = container.querySelector<HTMLInputElement>('input[placeholder="NAMA LENGKAP ANDA"]');
    expect(nameInput).not.toBeNull();

    act(() => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
      setter?.call(nameInput, "BUDI SANTOSO");
      nameInput?.dispatchEvent(new Event("input", { bubbles: true }));
    });

    expect(container.querySelector(".cv-name")?.textContent).toBe("BUDI SANTOSO");
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    expect(saved.header?.fullName).toBe("BUDI SANTOSO");

    const savedWs = JSON.parse(localStorage.getItem(WORKSPACE_KEY) || "{}");
    expect(savedWs.documents?.[0]?.data?.header?.fullName).toBe("BUDI SANTOSO");
  });

  it("switches CV heading language and Present/Sekarang label between EN and ID", () => {
    act(() => {
      root.render(<App />);
    });

    expect(container.textContent).toContain("Professional Summary");
    expect(container.textContent).toContain("Jan 2026 - Present");

    const langBtn = Array.from(container.querySelectorAll("button")).find(b =>
      b.textContent?.includes("CV: EN")
    );
    expect(langBtn).toBeDefined();

    act(() => {
      langBtn?.click();
    });

    expect(container.textContent).toContain("Ringkasan Profesional");
    expect(container.textContent).toContain("Jan 2026 - Sekarang");
    expect(container.textContent).toContain("CV: ID");
  });

  it("supports Multi-CV Folio creation, duplication, deletion with Undo, and two-way A4 tether", () => {
    act(() => {
      root.render(<App />);
    });

    // Open Document Switcher dialog
    const switcherBtn = container.querySelector<HTMLButtonElement>(
      'button[title="Kelola dan ganti dokumen CV lokal"]'
    );
    expect(switcherBtn).not.toBeNull();

    act(() => {
      switcherBtn?.click();
    });

    // Create a blank CV
    const newBlankBtn = Array.from(container.querySelectorAll("button")).find(b =>
      b.textContent?.includes("CV Kosong")
    );
    expect(newBlankBtn).toBeDefined();

    act(() => {
      newBlankBtn?.click();
    });

    expect(container.querySelector(".cv-name")?.textContent).toBe("NAMA LENGKAP");

    // Re-open switcher and delete the newly created CV, then Undo
    act(() => {
      switcherBtn?.click();
    });
    const deleteDocBtn = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Hapus CV Baru 2"]'
    );
    expect(deleteDocBtn).not.toBeNull();
    act(() => {
      deleteDocBtn?.click();
    });

    expect(container.textContent).toContain("Urungkan");
    const undoBtn = Array.from(container.querySelectorAll("button")).find(b =>
      b.textContent?.includes("Urungkan")
    );
    act(() => {
      undoBtn?.click();
    });

    expect(container.querySelector(".cv-name")?.textContent).toBe("NAMA LENGKAP");

    // Switch back to CV Utama and test clicking A4 Education section (two-way tether)
    const firstDocBtn = Array.from(
      container.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')
    ).find(b => b.textContent?.includes("CV Utama"));
    act(() => {
      firstDocBtn?.click();
    });

    const eduTether = container.querySelector<HTMLDivElement>(
      '.cv-tether-block[title="Klik untuk mengedit Pendidikan"]'
    );
    expect(eduTether).not.toBeNull();
    act(() => {
      eduTether?.click();
    });

    const eduSection = container.querySelector('#section-education');
    expect(eduSection?.getAttribute("data-section-key")).toBe("education");
    expect(container.querySelector('#section-education button[aria-expanded="true"]')).not.toBeNull();
  });

  it("supports Undo when deleting an item card and syncs edits across tabs via storage event", () => {
    act(() => {
      root.render(<App />);
    });

    const eduSectionBtn = container.querySelector<HTMLButtonElement>("#section-education > button");
    act(() => {
      eduSectionBtn?.click();
    });

    const deleteBtn = container.querySelector<HTMLButtonElement>(
      '#section-education button[aria-label="Hapus entri"]'
    );
    expect(deleteBtn).not.toBeNull();

    act(() => {
      deleteBtn?.click();
    });

    expect(container.textContent).toContain("Urungkan");
    const undoBtn = Array.from(container.querySelectorAll("button")).find(b =>
      b.textContent?.includes("Urungkan")
    );
    act(() => {
      undoBtn?.click();
    });

    expect(container.textContent).toContain("Nama Politeknik atau Universitas");

    const remoteCv = getDefaultCv();
    remoteCv.header.fullName = "SITI RAHMA";
    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: STORAGE_KEY,
          newValue: JSON.stringify(remoteCv)
        })
      );
    });

    expect(container.querySelector(".cv-name")?.textContent).toBe("SITI RAHMA");
  });

  it("computes A4 page count accurately at page boundaries", () => {
    expect(computeA4PageCount(1122)).toBe(1);
    expect(computeA4PageCount(1135)).toBe(2);
    expect(computeA4PageCount(2148)).toBe(2);
    expect(computeA4PageCount(2165)).toBe(3);
  });
});
