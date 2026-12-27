# Template Spec / Plan / Closeout — Satu Paket Monalisa

Salin berkas ini ke `docs/paket/vX.YZ-nama-singkat.md`
(atau `docs/paket/YYYY-MM-DD-nama-singkat.md` bila tanpa
naik versi), lalu isi. Satu paket = satu berkas = satu
halaman. Paket tingkat ringan cukup mengisi bagian Spec
ringkas + Closeout; paket standar dan berisiko mengisi
semuanya. Penjelasan tingkat risiko ada di `README.md`
folder ini.

Jangan isi data klien, NIP, token, kata sandi, atau nilai
rahasia apa pun di dokumen paket.

---

# Paket: <nama singkat> — vX.YZ

- Tanggal: <YYYY-MM-DD>
- Kata Fayhsa: <kutipan persis + jam, mis. "Oke push deh"
  26 Des 2026 23.56 WIB; atau "belum, menunggu">
- Tingkat risiko: ringan / standar / berisiko
  (alasan satu baris)
- Keadaan: spec / dikerjakan / selesai lokal /
  ter-push / live <instance + versi terbukti>

## Spec (sebelum mulai)

- **Tujuan:** <hasil yang dirasakan pengguna, satu-dua
  kalimat>
- **Masalah sekarang:** <yang salah/kurang, dengan bukti:
  screenshot, angka, atau perilaku teramati — bukan
  dugaan>
- **Lingkup masuk:** <yang dikerjakan paket ini>
- **Lingkup keluar:** <yang sengaja tidak dikerjakan,
  supaya tidak melebar diam-diam>
- **Aturan yang tidak boleh berubah:** <ADR/Glosarium/
  aturan AGENTS.md yang relevan, mis. ADR 0002 status
  turunan, ADR 0005 caseload, satu pintu registrasi>
- **Kriteria penerimaan** (bisa diuji, bukan "terlihat
  bagus"):
  - [ ] <perilaku/angka/tampilan persis yang harus benar>
  - [ ] <permukaan sejenis yang ikut disapu: menu lain,
    mobile, gelap/terang, HP/desktop>
- **Keputusan menunggu Fayhsa:** <pilihan + rekomendasi;
  kosongkan bila tidak ada>
- **Preview:** <tautan/lokasi preview + verdict Fayhsa,
  untuk visual baru; "tidak perlu" untuk non-visual>

## Plan (sebelum menyentuh kode)

- **Berkas disentuh:** <daftar; tandai berkas bersama
  seperti `server.js`/`public/app.js`>
- **Langkah:** <kecil, berurutan, masing-masing bisa
  dicek>
  1. <...>
  2. <...>
- **Test pembukti:** <`tools/test-vXYZ.mjs` baru + regresi
  inti terkait; untuk bug/aturan: test perilaku gagal
  dulu sebelum perbaikan>
- **Database:** <tidak disentuh / skema berubah → uji
  upgrade salinan DB lama + data utuh; data live →
  dry-run + angka + backup, apply atas persetujuan
  Fayhsa>
- **Aset biner:** <tidak ada / daftar berkas yang tidak
  ikut push teks + perintah penempatan persis di PC>
- **Cara mundur:** <bila gagal di tengah: berkas apa
  dikembalikan, versi apa tetap jalan, data apa tidak
  berubah>
- **Risiko terbesar paket ini:** <satu-dua hal + cara
  menahannya>

## Review (paket berisiko wajib; standar dianjurkan)

Lihat `REVIEW-DUA-TAHAP.md`.

- Tahap 1 — kepatuhan spec: <lolos / lolos dengan catatan
  / kembali; temuan + tindak lanjutnya>
- Tahap 2 — kualitas & keamanan: <idem>
- Peninjau: <bukan implementer / implementer dua lintasan
  terpisah — nyatakan jujur>

## Closeout (sesudah terverifikasi)

- **Hasil:** <yang benar-benar berubah, sebut berkas/
  menu/permukaan>
- **Versi:** <APP_VERSION baru atau "tidak naik, dokumen
  saja">
- **Test:** <nama berkas, lulus X/Y; regresi apa, lulus
  X/Y; kegagalan lama yang bukan dari paket ini disebut
  apa adanya>
- **Bukti lain:** <cek sintaks, cek tautan, pemindaian
  data sensitif, hash berkas PC, dsb.>
- **Keadaan persisnya** (jangan dicampur):
  - Selesai lokal: <ya/tidak + kapan>
  - Ter-push: <commit / belum — menunggu kata Fayhsa>
  - Live: <instance utama 3001 versi apa terbukti,
    migrasi 3002 versi apa terbukti / belum restart>
  - Terlihat di perangkat Fayhsa: <sudah + screenshot/
    verdict / belum — cek visual persisnya apa>
- **Belum terverifikasi / masih terbuka:** <jujur, jangan
  dikubur>
- **Langkah berikut:** <satu langkah konkret + siapa yang
  memutuskan>
