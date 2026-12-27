# Contoh Terisi — Paket SEO Landing ELBAR v3.84

Contoh pemakaian `TEMPLATE-SPEC-PLAN-CLOSEOUT.md` dari
paket yang sudah jalan (27 Des 2026), ditulis ulang
sesudahnya dari catatan paket itu. Paket berikutnya
menyalin template kosongnya ke `docs/paket/`, bukan
berkas contoh ini.

---

# Paket: SEO landing ELBAR — v3.84

- Tanggal: 2026-12-27
- Kata Fayhsa: "Naikkan ratingnya ya bisa" 08.41 WIB,
  lalu "Oke kamu kerjain ya biar terindeks" 08.44 WIB;
  push atas kata "Push" 08.44 WIB; restart atas kata
  "Ok restart" 08.47 WIB.
- Tingkat risiko: standar — permukaan publik dan route
  baru, tetapi tidak menyentuh data klien, hak akses
  petugas, status, atau angka internal.
- Keadaan: live, terbukti v3.84 di kedua instance.

## Spec

- **Tujuan:** landing `elbar.my.id` bisa ditemukan mesin
  pencari dan pratinjau tautannya tampil benar.
- **Masalah sekarang:** belum muncul di pencarian;
  tidak ada `robots.txt`/`sitemap.xml` (kedua jalur itu
  malah redirect ke subdomain petugas), tidak ada
  canonical/Open Graph/favicon tertaut/data terstruktur;
  isi dirender JavaScript sehingga perayap tanpa JS
  melihat halaman nyaris kosong.
- **Lingkup masuk:** meta + canonical + Open Graph/
  Twitter + JSON-LD organisasi pemerintah + noscript
  ringkasan kontak di `public/landing.html`;
  `/robots.txt` dan `/sitemap.xml` per host di
  `server.js`.
- **Lingkup keluar:** isi CMS, tampilan landing, menu
  Login Petugas, saklar statistik agregat, render server
  penuh isi CMS (paket terpisah bila Fayhsa mau),
  pendaftaran Search Console (akun Fayhsa/Admin TU).
- **Aturan yang tidak boleh berubah:** ADR 0012 landing
  publik tanpa nama Monalisa; host petugas tidak ikut
  terindeks; API publik tanpa data klien.
- **Kriteria penerimaan:**
  - [x] `robots.txt` host publik: Allow `/`, Disallow
    `/api/`, menunjuk sitemap resmi.
  - [x] `sitemap.xml` host publik berisi satu URL resmi;
    host petugas 404 / Disallow semua.
  - [x] `/login` publik tetap redirect petugas.
  - [x] Meta/JSON-LD sah, tanpa nama aplikasi internal.
- **Keputusan menunggu Fayhsa:** tidak ada untuk kode;
  Search Console + submit sitemap di tangan Fayhsa.
- **Preview:** tidak perlu, bukan perubahan visual.

## Plan

- **Berkas disentuh:** `public/landing.html`,
  `server.js`, `public/app.js` (versi), `AGENTS.md`,
  `AGENTS-arsip-riwayat.md`, `tools/test-v384.mjs`.
- **Langkah:** audit dulu → meta/JSON-LD/noscript →
  route robots/sitemap per host + allowlist host publik
  → test → naikkan versi.
- **Test pembukti:** `tools/test-v384.mjs` di sandbox;
  regresi `tools/test-v382.mjs`.
- **Database:** tidak disentuh.
- **Aset biner:** tidak ada; logo ELBAR yang sudah ada
  dipakai untuk Open Graph.
- **Cara mundur:** kembalikan dua berkas kode; landing
  lama tetap jalan, hanya SEO-nya hilang.
- **Risiko terbesar:** route publik baru membuka jalur
  petugas — ditahan dengan allowlist host + test host
  petugas tertutup.

## Review

- Tahap 1 — kepatuhan spec: lolos; lingkup CMS/tampilan
  tidak berubah, nama internal tidak masuk meta.
- Tahap 2 — kualitas & keamanan: lolos dengan catatan;
  pembaca halaman otomatis dari luar sempat ditolak 403
  gerbang depan, perlu dicek di Search Console apakah
  perayap Google lolos.
- Peninjau: implementer, dua lintasan (contoh ini ditulis
  ulang sesudah paket jalan).

## Closeout

- **Hasil:** SEO teknis landing aktif; fondasi indeks
  siap, peringkat tidak dikarang angkanya.
- **Versi:** v3.84.
- **Test:** `test-v384.mjs` 15/15 lulus; regresi
  `test-v382.mjs` 24 lulus, 1 gagal hanya assert nomor
  versi lama.
- **Keadaan persisnya:**
  - Selesai lokal: ya, 27 Des 2026 pagi.
  - Ter-push: ya, atas kata Fayhsa, commit tercatat di
    catatan sinkronisasi.
  - Live: utama 3001 dan migrasi 3002 sama-sama
    menjawab v3.84 sesudah restart atas kata Fayhsa;
    `robots.txt`/`sitemap.xml` publik terbaca dari
    internet.
  - Terlihat di perangkat Fayhsa: sitemap terkirim dari
    Search Console-nya; indeks Google belum muncul saat
    dicek, menunggu perayapan.
- **Belum terverifikasi / masih terbuka:** halaman
  benar-benar terindeks dan peringkatnya; render server
  isi CMS belum dikerjakan.
- **Langkah berikut:** pantau Search Console (status
  sitemap, pengindeksan, performa); keputusan render
  server penuh di Fayhsa.
