# AGENTS.md — Monalisa (Bapas Kelas I Jakarta Barat)

Kartu pengenal proyek ini. Baca file ini dulu sebelum mengerjakan apa pun di repo ini.
Bahasa kerja: Bahasa Indonesia. Pemilik: Fayhsa (PK, Bapas Jakarta Barat).

## Apa ini
MONALISA — sistem terpadu Bapas Kelas I Jakarta Barat: Litmas → Registrasi Klien →
Penjamin → Layanan Bimbingan → PK bekerja (surat tugas + bukti) → Anev → Sidang TPP →
Finalisasi Srikandi. Bukan demo: aplikasi sungguhan yang dipakai kerja sehari-hari.

## Stack & cara jalan
- Node.js ≥ 22 LTS (wajib — pakai `node:sqlite` bawaan), Express, SQLite lokal.
- Database: `data/monalisa.db` — SATU-SATUNYA sumber kebenaran. Jangan buat database kedua.
- Jalankan: `npm install` (hanya saat dependensi berubah) lalu `npm start` (port 3000).
  Migrasi database jalan otomatis saat server start. Jangan edit skema dengan tangan.
- File utama: `server.js` (API + logika), `public/` (UI), `db/` (skema + data referensi),
  `uploads/` (dokumen yang di-upload user).
- Env: `SESSION_SECRET` (wajib, teks acak panjang), `PORT=3000`.

## Aturan keras — jangan dilanggar
1. **Jangan pernah commit/push:** `.env`, `data/*.db`, `uploads/*`, file data klien
   (CSV/SQL dump), dan file SQL pegawai (berisi NIP). Semuanya sudah di `.gitignore`.
2. **Data klien itu sensitif.** Hanya pakai data yang diberikan untuk tugas itu.
   Jangan menyebar, mencontohkan dengan data asli, atau mengirimnya ke layanan luar.
3. **Monalisa hanya menggantikan kerja administratif/teknis.** Penilaian Litmas tetap
   dibuat PK manusia; keputusan PB/CB/CMB dan hasil Sidang TPP tetap diputuskan dan
   ditandatangani pejabat berwenang. Sistem tidak boleh mengambil keputusan hukum itu.
4. **Jangan buka port 3000 langsung ke internet.** Akses jarak jauh hanya lewat
   Cloudflare Tunnel (URL sementara, mati saat jendela PowerShell ditutup).
5. **Login pakai NIP** (sejak v1.13). NIP menggantikan username; password tetap.
   Akun seed lama masih bisa login pakai username sampai Admin TU mengisi NIP-nya.
6. **PK hanya melihat caseload miliknya sendiri** (filter di server, bukan cuma di layar).
   Hanya ADMIN_TU yang boleh mengubah matriks Hak Akses (menu Hak Akses).

## Parameter hukum (jangan ubah tanpa diminta)
- KUHP baru UU 1/2023 dan KUHAP baru UU 20/2025 (berlaku 2 Jan 2026); UU 22/2022
  untuk PB/CB/CMB/Asimilasi. Tenggat Litmas: 7 hari kerja (dewasa) / 3 hari kerja (anak).
- Satu klien = satu nomor register seumur hidup; usulan baru = alur baru di bawah klien sama.
- Surat tugas diterbitkan otomatis bernomor (mis. ST-2026-001) begitu PK ditunjuk.
- Finalisasi selesai hanya bila laporan sudah dikirim via Srikandi DAN hasil Srikandi
  (PDF bertandatangan Kepala) sudah di-upload ke Monalisa.

## Sebelum push perubahan skema/migrasi
Uji dulu jalur upgrade database LAMA (bukan cuma database fresh): salin `data/monalisa.db`
versi lama, jalankan server, pastikan migrasi sukses dan data lama utuh. Pelajaran dari
v1.13: index yang dibuat sebelum kolomnya ada membuat server lama crash saat start.
Push ke GitHub (`fayhsa-github/MonalisaXMuse`, branch `main`) HANYA atas persetujuan
eksplisit Fayhsa untuk push itu — "lanjut" umum bukan izin push.

## Gaya
- UI Bahasa Indonesia, warna navy `#0B1F3A` + emas `#C9A227`.
- Kalau ragu antara dua penafsiran, tanya dulu sebelum mengubah perilaku sistem.
  Jawaban singkat dulu, hasil kerja setelahnya.
