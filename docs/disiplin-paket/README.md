# Disiplin Paket Monalisa — Superpowers Ringan

Cara kerja per paket yang disetujui Fayhsa 27 Des 2026
("Oke nih"), hasil audit Superpowers pilihan nomor 1:
template satu halaman untuk spec/plan/closeout, checklist
bukti selesai, dan review dua tahap hanya untuk paket
berisiko. Paket kecil tetap cepat; proses tidak boleh
memperlambat pekerjaan yang risikonya rendah.

Ini adaptasi selektif, bukan pemasangan Superpowers
mentah-mentah: tidak ada kewajiban worktree/branch,
brainstorming panjang, atau plan berhalaman-halaman untuk
perbaikan kecil. Aturan hidup tetap `AGENTS.md`, istilah
tetap `GLOSSARY.md`, keputusan final tetap `docs/adr/`.
Bila dokumen ini berbeda dari ketiganya, ketiganya yang
berlaku dan dokumen ini yang diperbaiki.

## Isi folder ini

- `TEMPLATE-SPEC-PLAN-CLOSEOUT.md` — satu berkas per
  paket: spec sebelum mulai, plan sebelum menyentuh kode,
  closeout sesudah terverifikasi.
- `CHECKLIST-BUKTI-SELESAI.md` — gerbang sebelum boleh
  bilang "beres" / "live".
- `REVIEW-DUA-TAHAP.md` — review kepatuhan spec lalu
  review kualitas, wajib untuk paket berisiko.
- `CONTOH-v384-seo-landing.md` — contoh terisi dari paket
  yang sudah jalan, supaya formatnya kebayang.

Dokumen paket yang sudah diisi disimpan di `docs/paket/`
dengan nama `vX.YZ-nama-singkat.md` (atau
`YYYY-MM-DD-nama-singkat.md` untuk pekerjaan tanpa naik
versi, mis. dokumen). Isinya tidak boleh memuat data
klien, NIP, token, kata sandi, atau alamat internal yang
tidak perlu — sama seperti aturan repo lainnya.

## Tiga tingkat risiko

Tentukan tingkatnya di awal, tulis di spec. Ragu antara
dua tingkat: ambil yang lebih tinggi.

### 1. Ringan

Teks, dokumen, label, CSS kecil tanpa perubahan perilaku,
preview yang belum dipasang.

- Spec cukup 5 baris di dokumen paket (tujuan, lingkup,
  yang tidak berubah, cara cek, risiko).
- Bukti: cek sintaks/tautan + lihat hasil akhirnya.
- Review: mandiri memakai checklist.
- Contoh: Glosarium + ADR, perbaikan kata di landing.

### 2. Standar

Fitur/menu/API baru atau berubah yang tidak menyentuh
daftar berisiko di bawah.

- Spec + plan + closeout lengkap satu halaman.
- Test otomatis paket itu + regresi inti yang terkait.
- Review dua tahap dianjurkan; boleh satu agen dua
  lintasan terpisah (baca ulang diff dari nol), dinyatakan
  jujur di closeout.
- Visual baru: preview dulu, tunggu verdict Fayhsa,
  pasang persis yang disetujui (ADR 0013).

### 3. Berisiko — review dua tahap wajib

Menyentuh salah satu saja sudah berisiko:

- hak akses / peran / caseload / sesi / keamanan;
- data: skema, migrasi, impor, penyesuaian, penghapusan;
- status turunan klien, angka/hitungan yang tampil di
  lebih dari satu permukaan;
- deadline, kalender kerja, wajib lapor, pengakhiran;
- nomor resmi persuratan (surat perintah, surat keluar);
- notifikasi keluar (WhatsApp/email) dan isinya;
- AI/Mona yang membaca atau menyusun data klien;
- push/pull/restart/deploy dan perubahan instance live.

Syaratnya:

- Spec + plan ditulis **sebelum** kode diubah, termasuk
  kriteria penerimaan yang bisa diuji dan risiko data.
- Bug dan perubahan aturan: test perilaku yang gagal dulu
  sebelum perbaikan (TDD ringan), bukan hanya assert
  keberadaan string.
- Review dua tahap oleh peninjau yang bukan implementer
  bila memungkinkan; bila tidak, dua lintasan terpisah
  dan keterbatasannya ditulis di closeout.
- Data live tetap gerbang tersendiri: dry-run, angka
  dilaporkan, backup, apply sesudah Fayhsa menyetujui
  angka (ADR 0007). Spec paket tidak menggantikan kata
  persetujuan itu.
- Push tetap gerbang tersendiri atas kata Fayhsa.
  Closeout lokal yang lolos bukan izin push.

## Alur satu paket

1. **Spec** — tujuan, masalah, lingkup masuk/keluar,
   aturan yang tidak boleh berubah (sebut ADR/Glosarium
   yang relevan), kriteria penerimaan, tingkat risiko,
   keputusan yang masih menunggu Fayhsa.
2. **Plan** — berkas yang disentuh, langkah kecil
   berurutan, test yang akan membuktikan, jalur upgrade
   database lama bila menyentuh skema, aset biner yang
   tidak ikut push teks, cara mundur (rollback) bila
   gagal.
3. **Kerjakan** — paket kecil yang bisa di-pull, satu
   pekerjaan satu pintu, sapu permukaan sejenis (menu
   lain, mobile, tema gelap/terang) untuk cacat yang sama
   sebelum melapor.
4. **Review** — sesuai tingkat risiko di atas.
5. **Closeout** — hasil persisnya: versi, test lulus
   berapa dari berapa, regresi, yang belum terverifikasi,
   yang masih terbuka. Pisahkan tegas tiga keadaan:
   selesai lokal ≠ ter-push ≠ live di instance.
6. **Push/live** — hanya atas kata Fayhsa; sesudahnya
   pull + restart kedua instance + cek versi per instance
   + satu cek visual persis, lalu kabari segera
   (ADR 0007). Screenshot Fayhsa adalah kebenaran
   perangkat; efek yang tidak terlihat adalah cacat.

## Yang sengaja tidak diadopsi

- Worktree/branch finishing ala Superpowers: alur repo
  ini sinkronisasi snapshot + persetujuan push Fayhsa;
  memaksakan branch sekarang membingungkan sumber
  kebenaran (repo lokal, GitHub, dua instance PC).
- Brainstorming/plan wajib untuk perbaikan kecil tingkat
  ringan.
- Agen paralel menyentuh berkas yang sama
  (`server.js`, `public/app.js`): kepemilikan berkas
  dipisah jelas atau integrasinya berurutan.
- Playwright (dihentikan Fayhsa 16 Des 2026, ADR 0013).

## Hubungan dengan audit lain

- Nomor 2 audit Superpowers (test/TDD + runner inti) dan
  nomor 2 audit Matt Pocock (modul status & kalender satu
  sumber) belum dikerjakan; disiplin ini menyiapkan
  tempatnya: kriteria penerimaan dan test perilaku ditulis
  di spec tiap paket mulai sekarang.
