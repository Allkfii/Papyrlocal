# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

1. **Pelamar kerja, mahasiswa, dan profesional muda** yang menyusun atau merapikan CV ramah ATS dengan cepat di desktop maupun ponsel.
2. **Developer dan desainer** yang menyesuaikan beberapa versi CV teknis maupun portofolio untuk berbagai lowongan.
3. **Pengguna yang mengutamakan privasi**, mencari editor CV offline-first tanpa login, akun, atau pengiriman data ke server.

## Product Purpose

**Papyrlocal** (*"Your documents, your device. Free and open source."*) adalah studio penyusun CV ramah Applicant Tracking System (ATS) yang berjalan sepenuhnya di sisi klien dalam browser, memungkinkan pengguna mengelola beberapa dokumen CV secara lokal, mengaudit kesiapan ATS secara deterministik, melihat pratinjau A4 real-time, serta mengekspor file `.docx` (OpenXML murni) dan PDF vektor.

## Positioning

- **100% Lokal & Offline (Zero Server):** Seluruh data tersimpan di `localStorage` perangkat pengguna dan tetap berjalan tanpa internet melalui PWA Service Worker; tidak ada pelacakan, analitik pihak ketiga, atau backend.
- **Ekspor OpenXML Murni + PDF Vektor Lokal:** Menghasilkan file `.docx` valid (ZIP STORE + XML 1.0 tersanitasi) langsung di browser serta PDF vektor presisi melalui aturan `@media print` A4.
- **Audit ATS Deterministik & Transparan:** Menilai kelengkapan seksi, mendeteksi teks placeholder bawaan, memverifikasi urutan kronologis terbalik (peran aktif & selesai), konsistensi singkatan bulan, kalimat pasif, dan validitas hitungan persentase metrik tanpa AI halusinasi.

## Operating Context

- Digunakan langsung di workspace studio (mode `Operate`) pada desktop (split/fokus editor/pratinjau) dan ponsel (navigasi tab cepat + kontrol zoom sentuh).
- Mendukung manajemen multi-dokumen CV lokal (buat baru, duplikasi, ganti nama, beralih, hapus dengan Undo) serta migrasi otomatis dari kunci penyimpanan lama (`papyrlocal-cv-v1` dan `ats-cv-builder-local-v1`).
- Mendukung impor `.json` (cadangan penuh) dan `.docx` lokal serta ekspor `.docx`, `.json`, dan PDF vektor dalam pilihan bahasa judul seksi CV (`EN` dan `ID`), sementara antarmuka studio diseragamkan dalam Bahasa Indonesia yang jelas dan konsisten.

## Capabilities and Constraints

- **Stack wajib dipertahankan:** Vite + React 19 + TypeScript strict mode + Tailwind CSS v4 + `@phosphor-icons/react` + Vitest (`jsdom`).
- **Kendala teknis & privasi:** Nol permintaan jaringan untuk data dokumen; pertahankan kompatibilitas migrasi dari kunci `localStorage` lama (`papyrlocal-cv-v1` dan `ats-cv-builder-local-v1`); pertahankan dukungan cetak `@media print` A4 `9.5pt` dari mode/tab mana pun; pertahankan lisensi **MIT** (`LICENSE`).
- **Keseimbangan UI Studio:** Antarmuka studio diseragamkan ke Bahasa Indonesia yang konsisten (termasuk judul seksi/placeholder panduan), sementara dokumen CV tetap mendukung toggle bahasa output `CV: EN` / `CV: ID`.

## Brand Commitments

- **Nama:** Papyrlocal
- **Tagline:** Your documents, your device. Free and open source.
- **Lisensi:** MIT License (`https://github.com/Allkfii/Papyrlocal`)
- **Ikon & Aset:** Menggunakan logo resmi Papyrlocal (ikon burung & kipas papirus serta lockup `Papyrlocal`: `public/logo-papyrlocal.png`, `public/favicon.png`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`). Setiap tampilan nama merek "Papyrlocal" di UI (header maupun bagian lain selain subjudul/teks penjelasan) wajib menggunakan gambar logo, bukan teks biasa.

## Evidence on Hand

- Repositori publik `Allkfii/Papyrlocal` dan deploy GitHub Pages di `https://allkfii.github.io/Papyrlocal/`.
- Suite unit test Vitest (`src/lib/ats/auditor.test.ts`, `src/lib/docx/docx.test.ts`, `src/App.test.tsx`) dan generator PWA offline (`vite.config.ts`).
- Catatan: Data contoh bawaan (`getDefaultCv()`) bersifat sintetis/placeholder dan secara eksplisit ditandai sebagai *"Data contoh aktif"* di UI serta dikenali oleh auditor ATS.

## Product Principles

1. **Perangkat Pengguna adalah Satu-satunya Sumber Kebenaran:** Tidak ada akun, cloud lock-in, atau kebocoran data dokumen.
2. **Alat Menghilang ke Dalam Tugas:** Setiap piksel di studio melayani penulisan CV, pembacaan pratinjau A4, dan perbaikan audit tanpa hiasan pemasaran berlebih.
3. **Pemulihan Kesalahan Tanpa Rasa Takut:** Aksi destruktif (hapus dokumen, hapus kartu, hapus bullet, impor, reset) selalu dapat diurungkan.
4. **Satu Langkah dari Temuan ke Perbaikan:** Setiap peringatan audit atau validasi menunjuk tepat ke input/seksi terkait.

## Accessibility & Inclusion

- Navigasi keyboard penuh (termasuk menu `role="menu"`, fokus otomatis item baru, dan `focus-visible` yang jelas).
- Target sentuh ergonomis di layar mobile, kontras WCAG AA minimum, serta keterhubungan error inline melalui `aria-invalid` dan `aria-describedby`.
