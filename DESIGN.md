---
name: Papyrlocal
description: Your documents, your device. Free and open source.
colors:
  cobalt-ink: "#1d4ed8"
  cobalt-press: "#1e40af"
  studio-ground: "#f1f3f6"
  drafting-well: "#e5e8ed"
  paper-white: "#ffffff"
  seam-hairline: "#d7dce4"
  ink-primary: "#0f172a"
  ink-secondary: "#475569"
  status-pass: "#047857"
  status-warn: "#b45309"
  status-danger: "#b91c1c"
  a4-ink: "#000000"
  a4-muted: "#444444"
  a4-rule: "#cccccc"
  guide-amber-bg: "#fef3c7"
  guide-amber-border: "#fcd34d"
  guide-amber-line: "#d97706"
  guide-amber-ink: "#92400e"
typography:
  title:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "0.906rem"
    fontWeight: 700
    lineHeight: 1.25
  section-heading:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "0.844rem"
    fontWeight: 700
    lineHeight: 1.35
  body:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.5
  control:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1.35
  label:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "11.5px"
    fontWeight: 600
    lineHeight: 1.35
  caption:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "11px"
    fontWeight: 500
    lineHeight: 1.35
  micro:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "10.5px"
    fontWeight: 600
    lineHeight: 1.25
  guide:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "10px"
    fontWeight: 600
    lineHeight: 1.2
  a4-document:
    fontFamily: "Calibri, Segoe UI, Arial, sans-serif"
    fontSize: "9.5pt"
    fontWeight: 400
    lineHeight: 1.18
rounded:
  paper: "1px"
  tether: "2px"
  badge: "3px"
  control: "6px"
  panel: "8px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
components:
  button-primary:
    backgroundColor: "{colors.cobalt-ink}"
    textColor: "{colors.paper-white}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "34px"
  button-secondary:
    backgroundColor: "{colors.paper-white}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.control}"
    padding: "0 10px"
    height: "34px"
---

# Design System: Papyrlocal

## Overview

**Creative North Star: "Daylight Tactile Workbench & Tethered A4 Proof"**

Papyrlocal is designed for focused document work (`Operate` mode). Rather than floating nested SaaS cards over a bright canvas, the studio separates an aluminum-stone drafting well (`#e5e8ed`) from a clean white editor rail (`#ffffff`) using crisp 1px hairline seams (`#d7dce4`), reserving pure paper elevation strictly for the live A4 CV proof.

**Key Characteristics:**
- Flat hairline-divided editor bands with left border accents instead of nested boxes.
- Single cobalt accent (`#1d4ed8`) for primary actions, active navigation, and live two-way tether indicators.
- Tactile physical button push (`translateY(1px)` on active) and deliberate spatial isolation before destructive controls.
- Strict separation between studio chrome (`.no-print`) and authentic black-on-white A4 typography (`Calibri`, `9.5pt`).

## Colors

The palette uses cool matte aluminum-stone neutrals paired with a single cobalt action color and semantic ATS feedback tones.

### Primary
- **Cobalt Ink** (`#1d4ed8`, hover `#1e40af`): Primary `.docx` export action, active section rail highlight, active section pill, and tethered A4 left bracket indicator.

### Neutral
- **Studio Ground** (`#f1f3f6`): Outer application backdrop.
- **Drafting Well** (`#e5e8ed`): Matte preview stage background that contrasts against pure white A4 paper.
- **Paper White** (`#ffffff`): Top console, editor rail, inputs, and the A4 document surface.
- **Seam Hairline** (`#d7dce4`): 1px structural dividers across toolbar, sections, and entry rails.
- **Ink Primary** (`#0f172a`) & **Ink Secondary** (`#475569`): High-contrast text hierarchy across controls and field labels.

### Named Rules
**The Print Isolation Rule.** Studio highlight colors (`#1d4ed8`, `#fef3c7`) and drafting backgrounds never enter `@media print`. Only pure `#000000` ink on `#ffffff` prints.

## Typography

**Studio UI:** System workhorse stack (`system-ui, -apple-system, Segoe UI, Roboto, sans-serif`) for zero network latency and immediate native legibility.
**A4 Proof Document:** `Calibri, Segoe UI, Arial, sans-serif` at `9.5pt` body (`16pt` name, `10.5pt` uppercase section headings) matching the OpenXML `.docx` exporter.

- Tabular numerals (`tabular-nums`) are enforced on ATS scores, word/bullet counters, zoom percentage, and page count badges.

## Layout

- **Desktop (`>= 1024px`):** Single-row `56px` (`h-14`) top console above a `44% / 56%` CSS Grid split (`max-w-[1680px]`), switchable between `Editor`, `Split`, and `Pratinjau` modes.
- **Mobile (`< 1024px`):** `56px` top console + compact Multi-CV/status sub-bar + sticky 3-tab switcher (`Editor | Pratinjau A4 | Audit`).
- **Sticky Section Rail:** `Navigasi Seksi` stays pinned at the top of the editor scroll pane with `IntersectionObserver` scroll-spy and `scroll-mt-28 lg:scroll-mt-24` jump targets.

## Elevation & Depth

Surfaces remain flat at rest and communicate hierarchy via 1px hairline borders. The single physical shadow (`0 1px 2px rgba(15, 23, 42, 0.08), 0 14px 36px -12px rgba(15, 23, 42, 0.18)`) belongs exclusively to `.cv-paper` so the A4 sheet reads as a physical page resting on the drafting well.

## Shapes

- **Panel & Dialogs:** `8px` (`rounded-lg`)
- **Inputs, Keycaps, & Section Pills:** `6px` (`rounded-md`)
- **Document Proof:** Crisp `1px` sheet corner (`border-radius: 1px`)

## Components

- **Top Instrument Console:** Single-line `56px` bar containing the Papyrlocal lockup logo image (`public/logo-papyrlocal.png`, never rendered as plain text), Multi-CV `DocumentSwitcher`, desktop mode switch, `Impor`, `.docx`, `PDF`, and keyboard-accessible `⋯` menu (`role="menu"`).
- **Document Switcher (`DocumentSwitcher`):** Popover folio for switching, creating (blank or sample), duplicating, inline-renaming, and deleting local CVs with Undo.
- **Tethered A4 Proof (`A4PaperPreview`):** `ResizeObserver`-measured A4 canvas with screen-only two-way section click tethers and accurate multi-page print break guides (`12.7mm + k * 271.6mm`).
- **Editor Entry Rails (`ItemCardShell` & `BulletListEditor`):** Flat `border-l-2` grouped entries with `40px` mobile touch targets and separated outline delete buttons.

## Do's and Don'ts

### Do:
- **Do** render the "Papyrlocal" brand name using the official logo image (`public/logo-papyrlocal.png`) in the header, footer, and brand placements, keeping plain text only for subtitles and explanatory copy.
- **Do** keep destructive actions (`Kosongkan`, `Hapus`) separated with explicit borders/dividers and backed by multi-step Undo (`Urungkan`).
- **Do** strip all screen-only `.cv-tether-block` and `.drafting-well` styling inside `@media print` and enforce `transform: none !important` on `.cv-paper`.

### Don't:
- **Don't** wrap editor entries in nested rounded grey cards inside white accordion cards.
- **Don't** add decorative repeating gradients or multi-color marketing accents to the drafting well.
