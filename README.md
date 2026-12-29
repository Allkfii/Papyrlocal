# Papyrlocal

> Your documents, your device. Free and open source.

**Papyrlocal** adalah studio penyusun CV ramah ATS yang berjalan 100% di sisi klien (tanpa server, tanpa pelacakan, dan mendukung mode offline PWA). Dirancang untuk menyusun CV ramah Applicant Tracking System (ATS), memeriksa kesiapan ATS secara real-time, melihat pratinjau ukuran kertas A4 yang presisi, serta mengekspor file `.docx` (OpenXML murni) dan PDF vektor.

- **Website Live:** https://allkfii.github.io/Papyrlocal/
- **Repositori:** https://github.com/Allkfii/Papyrlocal
- **Lisensi:** [MIT License](LICENSE)

## Fitur Utama

- **100% Lokal & Offline (PWA):** Data tersimpan otomatis di `localStorage` browser (`papyrlocal-workspace-v1`, dengan migrasi otomatis dari `papyrlocal-cv-v1` dan `ats-cv-builder-local-v1`), lengkap dengan Service Worker agar tetap dapat dibuka tanpa koneksi internet setelah kunjungan pertama.
- **Multi-CV Folio Lokal:** Buat, duplikat, ganti nama, beralih antar-versi CV (misalnya versi Developer vs Desainer), atau hapus dengan tombol **Urungkan** langsung di perangkat Anda.
- **Editor Terstruktur 8 Seksi:** Header & Kontak, Professional Summary, Education, Experience & Leadership, Selected Projects, Skills, Certifications & Licenses, serta Awards & Scholarships — dilengkapi navigasi seksi cepat dan tombol naik/turun urutan.
- **Audit Kesiapan ATS Deterministik:** Memeriksa kelengkapan kontak, urutan kronologis terbalik pada pengalaman aktif, konsistensi format bulan (singkatan 3 huruf), kalimat pasif pada bullet, hingga verifikasi hitungan persentase metrik.
- **Pratinjau A4 Real-Time:** Skala otomatis (`Fit Width`) atau zoom manual, dukungan label judul seksi CV `EN` / `ID`, dan indikator batas halaman 1 A4.
- **Impor & Ekspor Murni Client-Side:**
  - Ekspor `.docx` langsung dari OpenXML ZIP builder tanpa pustaka eksternal atau backend.
  - Ekspor PDF vektor bersih melalui dialog cetak browser (`@media print` A4).
  - Cadangan dan pemulihan data `.json`, serta impor awal dari file `.docx`.

## Menjalankan Secara Lokal

Prasyarat: **Node.js 20+** dan **npm**.

```bash
npm install
npm run dev
```

Buka URL lokal yang ditampilkan oleh Vite di browser.

## Pengujian & Build Produksi

```bash
npm run typecheck   # Pemeriksaan tipe TypeScript
npm test            # Menjalankan unit test Vitest
npm run build       # Menghasilkan bundle statis siap deploy di folder dist/
npm run preview     # Pratinjau hasil build produksi secara lokal
```

## Deploy ke Hosting Statis

Konfigurasi Vite menggunakan `base: "./"` dan dilengkapi workflow [deploy.yml](.github/workflows/deploy.yml) untuk auto-test, build, dan deploy otomatis ke **GitHub Pages** setiap kali ada `push` ke branch `main`. Isi folder `dist/` juga kompatibel langsung untuk **Vercel**, **Netlify**, atau **Cloudflare Pages**.
