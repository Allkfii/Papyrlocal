import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { App } from "./App";
import { STORAGE_KEY } from "./lib/cv/storage";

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

  it("renders studio UI, live A4 preview, and updates localStorage & preview on input", () => {
    act(() => {
      root.render(<App />);
    });

    expect(container.textContent).toContain("Papyrlocal");
    expect(container.textContent).toContain("Your documents, your device. Free and open source.");
    expect(container.textContent).toContain("Audit Kesiapan ATS");
    expect(container.textContent).toContain("Skor 100/100");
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
  });

  it("switches CV heading language between EN and ID", () => {
    act(() => {
      root.render(<App />);
    });

    expect(container.textContent).toContain("Professional Summary");
    const langBtn = Array.from(container.querySelectorAll("button")).find(b =>
      b.textContent?.includes("CV: EN")
    );
    expect(langBtn).toBeDefined();

    act(() => {
      langBtn?.click();
    });

    expect(container.textContent).toContain("Ringkasan Profesional");
    expect(container.textContent).toContain("CV: ID");
  });
});
