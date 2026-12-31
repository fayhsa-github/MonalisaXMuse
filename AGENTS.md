# AGENTS.md — Monalisa (Bapas Kelas I Jakarta Barat)

Kartu pengenal proyek ini. Baca file ini dulu sebelum mengerjakan
apa pun di repo ini. Bahasa kerja: Bahasa Indonesia.
Pemilik: Fayhsa (PK, Bapas Jakarta Barat).
File ini hanya berisi **aturan hidup** yang berlaku sekarang.
Riwayat definisi tiap versi (alasan + rincian keputusan lama)
ada di `AGENTS-arsip-riwayat.md` — buka bila butuh detail versi
tertentu. Definisi versi baru ditambahkan ke arsip itu, dan
aturan hidupnya diringkas ke sini bila mengubah aturan.
Istilah domain ringkas ada di `GLOSSARY.md`; keputusan besar
yang sudah final beserta alasannya ada di `docs/adr/`
(baca keduanya sebelum mengusulkan perubahan aturan).
Disiplin per paket (spec/plan/closeout satu halaman,
checklist bukti selesai, review dua tahap paket berisiko)
ada di `docs/disiplin-paket/`; dokumen paket terisi
disimpan di `docs/paket/` (ADR 0014).

## Apa ini

MONALISA (Monitoring Evaluasi Kinerja Pelayanan Publik Bapas
Jakarta Barat) — sistem terpadu Bapas Kelas I Jakarta Barat
dengan DUA ALUR: (A) Litmas: Litmas → Registrasi Klien →
Penjamin → Layanan → PK bekerja (surat tugas + bukti) → Anev →
Sidang TPP → kirim Srikandi = Litmas selesai; (B) Klien Aktif:
registrasi berdasarkan SK reintegrasi / penetapan hakim →
penjamin → orientasi → pembimbingan berjalan → pengakhiran.
Upload hasil Srikandi adalah jembatan (A)→(B), bukan penutup
Litmas. Bukan demo: aplikasi sungguhan untuk kerja sehari-hari.
Monalisa hanya menggantikan kerja administratif/teknis Kasubsi
(pencatatan, alur, pengingat, template, tracking); penilaian
Litmas tetap PK manusia, keputusan PB/CB/CMB dan Sidang TPP
tetap pejabat berwenang yang memutuskan + menandatangani.

## Stack & cara jalan

- Node.js ≥ 22 LTS (wajib — `node:sqlite` bawaan), Express,
  SQLite lokal. Tanpa dependensi baru tanpa persetujuan.
- Database `data/monalisa.db` — SATU-SATUNYA sumber kebenaran,
  satu perangkat utama (HP atau komputer). Jangan buat database
  kedua; simulasi memakai instance + database terpisah.
- Jalan: `npm install` (hanya saat dependensi berubah) lalu
  `npm start` (port 3000). Migrasi jalan otomatis saat start;
  jangan edit skema dengan tangan.
- File utama: `server.js` (API + logika), `public/` (UI),
  `db/` (skema + referensi), `uploads/` (dokumen user).
- Env: `SESSION_SECRET` (wajib, teks acak panjang), `PORT=3000`.

## Aturan keras — jangan dilanggar

1. **Jangan pernah commit/push:** `.env`, `data/*.db`,
   `uploads/*`, file data klien (CSV/SQL dump), file SQL pegawai
   (berisi NIP). Sudah di `.gitignore`. Aset biner yang dirujuk
   kode (mis. foto gedung login) tidak ikut push teks — kirim
   terpisah + perintah penempatan persis, jangan klaim visual
   beres sebelum terlihat di perangkat Fayhsa.
2. **Data klien sensitif.** Hanya data yang diberikan untuk
   tugas itu; jangan menyebar, mencontohkan dengan data asli,
   atau mengirim ke layanan luar. Backup DB = rahasia (memuat
   token Fonnte + token Apps Script).
3. **Sistem tidak mengambil keputusan hukum** (lihat di atas).
4. **Jangan buka port 3000 langsung ke internet.** Akses jauh
   hanya tunnel sementara (Cloudflare/ngrok dari Termux):
   tautannya pintu publik ke data klien — jangan disebar,
   matikan sesudah selesai, token dimasukkan Fayhsa sendiri di
   perangkatnya, tidak pernah lewat chat.
5. **Login Username atau NIP** (v2.47, Fayhsa: jangan dikunci
   nomor saja — Admin TU bisa tidak punya NIP). Semua akun bisa
   memakai Username ATAU NIP bila terisi; label field
   "Username / NIP", tanpa keyboard angka/validasi nomor.
   Password + rate limit tetap.
   Jangan minta/terima password, token, atau NIP pegawai di chat.
6. **PK hanya melihat caseload miliknya** (saring di server,
   bukan cuma layar). Hanya ADMIN_TU mengubah matriks Hak Akses.
   Kepala baca-saja (termasuk kelola user), kecuali hak
   pengakhiran lama yang dipertahankan apa adanya dan
   mereset verifikasi 2 langkah akun Admin TU yang terkunci
   (v3.01, hanya itu).
7. **Jangan bocorkan detail internal lewat tampilan.** Teks
   terlihat pengguna tidak menyebut stack, versi library/server,
   path, error teknis mentah, atau info infrastruktur. Error ke
   pengguna umum + ramah; detail hanya log server. Satu-satunya
   pengecualian: nomor versi aplikasi di login/overlay dan
   sesudah login (kaki sidebar + kaki halaman, v3.00).
8. **Data Perlu Perbaikan mengikuti akun login.** PK hanya baris
   caseload-nya (satu predikat `perbaikanScopeWhere`); baris
   klien Berakhir terarsip otomatis turunan (keluar antrean +
   hitungan aktif, tetap ditemukan lewat filter Arsip/Semua +
   pencarian, baca-saja selama Berakhir, hidup lagi bila klien
   kembali). PK melihat arsip caseload sendiri; Kepala baca-saja.

## Parameter hukum (jangan ubah tanpa diminta)

- KUHP UU 1/2023 + KUHAP UU 20/2025 (berlaku 2 Jan 2026);
  UU 22/2022 untuk PB/CB/CMB/Asimilasi. Tenggat Litmas 7 hari
  kerja (dewasa) / 3 hari kerja (anak); cuti bersama = hari
  non-kerja; deadline tersimpan tidak dihitung ulang otomatis.
- Satu klien = satu nomor register seumur hidup; usulan baru =
  alur baru di bawah klien sama. Pengecualian v4.70 (Fayhsa
  30 Des 2026 12:16 WIB): klien Berakhir masuk lagi usulan
  Litmas dibuat klien baru nomor register baru dari data lama
  (tautan klien_sebelumnya_id, lama utuh); belum Berakhir
  tetap episode baru di klien sama. Nomor register resmi
  `NNNN/KODE/BULAN_ROMAWI/TAHUN` (DW Dewasa, AN Anak, AB hanya
  terbukti <12 tahun), urutan per tipe klien (DW/AN/AB urut
  sendiri-sendiri), tiap tipe mulai dari 1 tiap awal tahun
  registrasi (v2.22; bulan/tahun dari tanggal registrasi bisnis,
  nomor terbit/historis tidak diubah, generator melanjutkan
  sesudah nomor terbesar tipe sama tahun sama).
  Nomor tampil = nomor lama bila ada, selain itu nomor baru
  (`noRegTampil`). Nomor permintaan Litmas pola standar
  `URUT/Lit.KODE/TANGGAL/BULAN_ROMAWI/TAHUN`; nomor registrasi
  Litmas `WP.10.PAS.8/PK.07.01/XXX/TAHUN` di-update PK di Tugas
  Saya sesudah Sidang TPP diputuskan, sebelum laporan
  final Srikandi (urutan v4.14: nomor dulu, baru final).
- Tanggal 2/3 masa pidana manual dari surat Lapas — dilarang
  dihitung otomatis. Fakta surat sumber tetap manual; yang bisa
  otomatis, otomatiskan. Field wajib ditandai + ditegakkan di
  tampilan dan server.
- Tahap kedudukan (PRA/AJUDIKASI/PASCA) turunan otomatis, tanpa
  input manual. Status klien murni turunan, berubah otomatis,
  tidak pernah diatur manual PK.

## Status klien (turunan)

- **Aktif Bimbingan**: terdaftar pembimbingan (noreg lama
  berkode PB/CB/CMB/ASS/PIB/PINDAH, atau registrasi B1 SELESAI
  berdasar hukum tertaut kedudukan PB/CB/CMB/DIVERSI) DAN
  episode pembimbingan aktif berjalan. Pembimbingan hanya dari
  Litmas Diversi/PB/CB/CMB.
- **Belum Aktif Bimbingan**: Litmas reintegrasi
  (PB/CB/CMB/Asimilasi) belum pernah di-assign pembimbingan,
  ekspirasi belum lewat. Litmas disetujui (anev Layak/Sidang TPP
  Disetujui) tapi belum didaftarkan pembimbingan berdasar
  SK reintegrasi/penetapan hakim tetap Belum Aktif Bimbingan.
- **Ditolak Sidang TPP = tidak aktif (v2.19, berlaku semua)**:
  hasil Sidang TPP Ditolak untuk usulan terkait membuat episode
  pembimbingan itu tidak Berjalan dan tidak Aktif Bimbingan —
  semua klien/episode (baru + historis/impor), semua program,
  Anak/Dewasa, semua peran/tahun, tanpa pengecualian per
  menu/peran/tahun dan tanpa ubah/hapus data historis massal
  (murni turunan satu sumber server). Baris kedudukan impor
  berstatus Aktif/bertanggal mulai dan noreg lama berkode
  PB/CB/CMB tidak mengalahkan penolakan terkait; badge
  kedudukan pembimbingan: Aktif hanya episode sah terdaftar
  berjalan, ditolak = "Tidak Aktif", belum terdaftar =
  "Belum Aktif" (tidak pernah "Berjalan"). Penolakan hanya
  menonaktifkan episode terkait, bukan klien seumur hidup:
  Disetujui terkait sesudahnya atau registrasi pembimbingan sah
  ber-SK/penetapan sesudah penolakan menghidupkan episode lagi;
  klien terdaftar sah yang masa bimbingannya belum berakhir
  tetap Aktif Bimbingan. Semua permukaan/hitungan (Profil 360,
  Daftar Klien, Beranda, Monitoring/Laporan/Statistik, Agenda/
  wajib lapor turunan, picker pembimbingan/pengawasan/izin/
  bimker, Data Perlu Perbaikan arsip, Alih PK/Akhiri
  Pembimbingan, Orientasi/Kartu, gerbang server) membaca
  turunan yang sama. **Berakhir**: pernah pembimbingan lalu
  berakhir, atau Bebas Murni (belum pernah dibimbing + Litmas
  Selesai + ekspirasi lewat; sub-hitungan tetap terlihat di
  dalam Berakhir). Litmas non-reintegrasi = Layanan Litmas saja
  / pengawasan tersendiri, di luar hitungan tiga kategori.
  Label lama "Sedang/Belum Dibimbing" tidak dipakai lagi.
- Daftar Klien (v2.80): klien di antrean registrasi aktif
  disembunyikan dari daftar default, tapi pencarian nama/nomor
  tetap menemukannya; registrasi DIBATALKAN tidak pernah
  menyembunyikan klien.
- Jenis penyerahan reintegrasi berlabel "Reintegrasi" (v2.81,
  mencakup CB/PB/CMB/Asimilasi; nilai tersimpan SK_PB tetap).
- Dasar hukum satu "Reintegrasi" saja, penerbit Kementerian
  Imigrasi dan Pemasyarakatan, field surat Assign mengikuti
  data Litmas terakhir klien (v2.82).
- Klien Berakhir = "Berakhir — Arsip" turunan: Beranda/Daftar
  Klien fokus yang berjalan, arsip tetap ditemukan pencarian +
  filter, deteksi klien lama/residivis tetap menemukan arsip
  utuh. Residivis dari riwayat kedudukan (berakhir lalu aktif
  lagi), ditampilkan penanda lama + status ganda terpisah.
- Alur penuh Litmas berlaku semua tahun untuk episode bertugas:
  bukti → draft + pilih anev → Layak → Sidang TPP → upload
  laporan final Srikandi, baru Selesai. Historis pasif (tanpa
  tugas tertaut / sudah terkirim Srikandi) dianggap selesai
  turunan, tanpa anev/TPP mundur, tanpa ubah data massal.
  Terkirim Srikandi = selesai; tidak ada label "Menunggu
  registrasi". Statistik periode memakai tanggal bisnis asli,
  tidak pernah tanggal impor/`created_at`.

## Satu pekerjaan, satu pintu

- Registrasi hanya lewat Wizard Registrasi (Data Klien →
  Penjamin → Assign Layanan berisi field perkara/program +
  dokumen usulan + Penunjukan PK dalam langkah yang sama).
  Klien lama + penjamin lama yang belum di-assign layanan dan
  belum ditunjuk PK tidak disimpan (v3.01, Fayhsa 22 Des 2026
  malam: "mending gak usah disimpan"): memilih klien lama,
  memilih penjamin lama, dan melewati penjamin hanya dicatat
  lokal di wizard; registrasi baru tertulis sekali jalan
  atomik (wizard-atomik, gerbang server menolak kiriman
  lama+lama parsial) saat Assign Layanan + Penunjukan PK
  selesai, tanpa tombol Assign saja di jalur itu.
  Meninggalkan wizard sebelum itu tidak meninggalkan antrean
  dan tidak menyentuh data klien/penjamin lama. Klien baru /
  penjamin baru tetap tersimpan per tab (antrean bisa
  dilanjutkan); begitu data baru dibuat penundaan berakhir.
  Registrasi/antrean lama yang sudah ada tidak dihapus/diubah
  massal; mode Ubah/lanjutkan antrean existing seperti biasa.
  Memilih klien lama satu pintu (v3.05, laporan Fayhsa
  23 Des 2026 00:24 WIB): picker Klien sudah ada, beralih dari
  NIK duplikat, dan tombol "Pakai klien lama ini" di saran
  nama sama-sama mengeset state wizard + memuat penjamin lama
  (regWizPilihKlienLama, hanya membaca) — sekali klik klien
  terpilih sungguhan, tab Penjamin langsung menampilkan
  penjamin aktif lamanya tinggal periksa (tidak ada penjamin
  aktif = jujur kosong/siap isi baru), tanpa mencari dua kali
  dan tanpa menulis registrasi/antrean; isian wizard lain
  tidak hilang, ganti pilihan ke klien lama lain memperbarui
  penjamin yang terbawa. Di modal Ganti Klien tombol yang
  sama mengisi picker + mempertahankan alasan, tinggal klik
  Ganti Klien untuk konfirmasi tercatat.
  Pintu Ubah Data semua klien (v3.90, Fayhsa 28 Des 2026):
  panel Ubah Data Klien di menu Registrasi mencari nama/no
  register/no register lama ke semua klien (lama/historis/
  Berakhir, kecuali arsip salah input) server-side
  berpaginasi, hanya Bagian Registrasi (gerbang
  requireRegistrasi; PK/Kepala/Kasi/Kasubsi lain ditolak),
  scope kategori satu sumber kategoriScopeUser (peran
  utama + peran tambahan Kasubsi; BKA Anak, BKD Dewasa),
  detail wizard lewat endpoint Bagian Registrasi yang
  sama. Klik hasil membuka wizard mode Ubah Data
  per klien (Data Klien/Penjamin/Assign Layanan) tanpa
  membuat baris registrasi/episode/tugas; tanpa registrasi
  tab Assign tanpa penyerahan berkas, Ubah Assign existing
  + gerbang lampiran v3.86 utuh, tambah layanan baru tetap
  Registrasi Baru/Lanjutkan.
  Scope kategori Anak/Dewasa terpisah semua jalur tulis
  Ubah Data/registrasi + baca antrean registrasi/daftar
  tugas (v3.90 gabungan, Fayhsa 28 Des 2026 20:51-20:53
  WIB): satu sumber kategoriScopeUser server-side, BKA
  Anak/BKD Dewasa termasuk peran tambahan, Admin TU +
  Operator Registrasi fungsi semua kategori, luar seksi
  403 data utuh, kategori tidak bisa dipindah seksi oleh
  petugas berseksi. Pekerjaan terakhir klien
  (klien.pekerjaan, label Pekerjaan Terakhir) + nomor HP
  penjamin diperbarui metode Perbarui Nomor HP: tombol di
  Profil Klien, nilai lama riwayat tersimpan
  (riwayat_pekerjaan_klien/riwayat_no_hp_penjamin),
  aktif nilai sekarang, pencatat+waktu, sama tidak
  dobel, kanonisasi HP 62; hak PK penanggung jawab
  caseload + Bagian Registrasi scope kategori, Aktif
  Bimbingan; Ubah Data existing ikut mencatat riwayat.
  Scope kategori lanjutan (v3.92, Fayhsa 28 Des 2026):
  gabungan hak PK ber-peran tambahan Kasubsi di alur/
  registrasi/tugas/sidang/finalisasi/absensi/Data Perlu
  Perbaikan/Mona tersaring kategori seksinya; finalisasi
  per peran pejabatnya, seksi tambahan tidak sah
  fail-closed, Operator TPP semua alur.
  Menu Klien daftar biasa; menu Litmas hanya tampil. Penambahan
  Litmas hanya Registrasi (gerbang server); PK ditunjuk lalu
  Litmas muncul sebagai tugas di akunnya. PK tidak bisa menolak
  pendaftaran di aplikasi (Tolak Berkas dihapus — penolakan di
  luar sistem); tidak ada checklist verifikasi dokumen dan
  tidak ada pernyataan penjamin/Kesanggupan Klien.
- Layanan: Litmas, Pendampingan, Pembimbingan, Kerja Sosial,
  After Care, Pengawasan. Sidang TPP proses, bukan layanan.
  Satu episode = satu baris = satu beban; satu Litmas berjalan
  per klien. Klien belum terdaftar pembimbingan hanya menerima
  Pendampingan + Litmas. Pendampingan menu tersendiri, jenis
  penyerahan LITMAS vs PENDAMPINGAN dibedakan.
- Assign Layanan unggah lampiran dulu sebelum semua inputan
  (v3.93, Fayhsa 28 Des 2026): lampiran dibaca lokal, kelompok
  + jenis layanan terdeteksi dari isi surat, judul + field
  mengikuti usulan, koreksi manual tetap bisa, deteksi tidak
  yakin menampilkan pilihan (tidak dikarang). Tanpa dobel
  isian: satu nomor/tanggal surat masuk untuk permintaan/
  pelimpahan/dasar hukum/SK After Care, vonis satu field
  (lama pidana mengikuti), jenis penyerahan turunan jenis
  layanan (pelimpahan penanda khusus), identitas klien/
  penjamin ringkasan baca-saja dari tabnya.
- Satu Assign Layanan bisa lebih dari satu pasal
  (v3.94, Fayhsa 28 Des 2026 23:05 WIB): daftar pasal
  jo. Assign + Ubah Assign, tambah/hapus, tiap pasal
  autocomplete referensi sendiri (beda UU/tindak pidana
  sah, mis. Narkotika jo. TPPU satu Litmas), urutan
  daftar = urutan tampil jo. Pasal pertama = pasal
  utama (kategori turunan + teks pasal lama mengikuti
  pasal utama, dinyatakan di hint UI); pasal lain tampil
  gabungan jo. dengan UU/kategori sendiri di Profil/
  Monitoring/Sidang TPP/asesmen tanpa dobel. Simpan JSON
  daftar_pasal_json episode (+ cermin Litmas/
  Pendampingan, migrasi idempoten), data lama satu pasal
  terbaca utuh. Clue surat rantai jo. beda UU mengisi
  daftar tanpa menimpa isian petugas.
- Registrasi anak data belum lengkap (v3.95, Fayhsa
  29 Des 2026 00:53 WIB): anak dari kepolisian bisa
  diregistrasi data minimal — nama anak + kategori Anak
  + surat usulan wajib lampiran (gerbang v3.86 utuh) +
  pemohon + pasal/dugaan (ditegakkan server khusus Anak
  pada Assign; pasal klien lama sah). Field lain belum
  ada tidak menghalangi simpan/assign/penunjukan PK/
  pekerjaan PK; penanda "Data Belum Lengkap — dilengkapi
  Bagian Registrasi dari pemohon (kepolisian)" turunan
  murni dari kekosongan 10 field wajib-lengkap (klien:
  nama, tgl lahir, jenis kelamin, alamat, kelurahan/
  kecamatan, pasal/dugaan; penjamin aktif: nama,
  hubungan, no HP, alamat; satu sumber
  lib/data-anak-belum-lengkap-v395.js, tanpa kolom status
  manual), hilang otomatis saat lengkap. Jenis kelamin
  anak belum diketahui kosong jujur; penjamin anak boleh
  dilewati beralasan program apa pun / disimpan nama
  saja. Kekurangan = daftar kelengkapan Bagian
  Registrasi (panel menu Registrasi, scope seksi Anak/
  Kepala/Admin TU/Operator Registrasi, seksi Dewasa +
  PK biasa 403) + badge Monitoring penanggung jawab
  register bukan PK. Gerbang belakang server: anev
  LAYAK + pendaftaran Sidang TPP (web+mobile) ditolak
  menyebut kurangnya + arahan Ubah Data; PERLU_PERBAIKAN
  tetap boleh; Dewasa tidak berubah sama sekali.
  Melengkapi lewat Ubah Data v3.90 existing.
  Mandatori Dewasa (v4.45, Fayhsa 29 Des 2026
  20:35 WIB): registrasi baru + Ubah Data klien
  Dewasa wajib nama, NIK 16 digit, tempat/tanggal
  lahir, jenis kelamin, kewarganegaraan, agama,
  pekerjaan terakhir, pendidikan terakhir, minat
  dan bakat, kelurahan, alamat jalan; penjamin
  Dewasa wajib nama, hubungan, agama, tempat/
  tanggal lahir, pendidikan, pekerjaan, alamat
  jalan, kelurahan, No HP format benar, No KTP
  16 digit (lib/mandatori-dewasa-v445.js, gerbang
  server + tanda wajib tampilan, pesan menyebut
  field kurang). Anak tetap v3.95/v4.40; data lama
  tidak dikunci retroaktif untuk dibuka.
  Fokus 2027 (v4.40, Fayhsa 29 Des 2026 19:38 WIB):
  penanda/panel/badge + gerbang anev Layak/Sidang TPP
  hanya episode registrasi 2027 ke depan (tahun per
  episode; panel/Profil tahun registrasi terbaru);
  sebelum 2027 tidak difokuskan + tanpa gerbang, tetapi
  kekurangan tetap terhitung dan dimunculkan bila
  dicari di Registrasi → Ubah Data Klien, tetap bisa
  diubah di sana. Satu sumber
  lib/data-anak-fokus-2027-v440.js.
- Success screen pilihan Fayhsa (v3.96, 29 Des 2026
  01:26 WIB dari preview video Choma Dhova Dev):
  B ring burst kalem Litmas selesai finalisasi
  Srikandi, C toast tenang wajib lapor tercatat,
  D kartu tiket Surat Perintah terbit nomor + Unduh
  PDF, E lembar aksi berikut sesudah upload
  bukti/dokumen (bukan berbagi). A order tracker
  TIDAK dipilih, tidak dipasang. Navy-emas logo asli,
  ringan, bisa ditutup, toast tidak menghalangi,
  gerak dikurangi dihormati, web + mobile momen yang
  ada. Hanya sesudah server membuktikan berhasil;
  gagal/antre offline tetap galat/kabar existing.
  Ambil Nomor Saja tanpa PDF tetap toast. Test
  tools/test-v396.mjs.
- Satu tombol selesai Wizard Registrasi (v3.97,
  screenshot + keputusan Fayhsa 29 Des 2026
  06:51-06:55 WIB): langkah Assign + Penunjukan PK
  hanya tombol emas kaki wizard adaptif belum/sudah
  assign (tunda-simpan sekali jalan), tombol selesai
  badan langkah dilarang dobel, Assign saja ghost,
  Kembali tetap, mode Ubah Klien satu tombol simpan.
  Register cukup pilih PK: input Jenis + Deskripsi
  tugas dihapus, server membuat jenis mengikuti
  layanan + deskripsi ringkas layanan/klien/jadwal
  langsung tampil Tugas Saya PK web+mobile;
  catatan khusus ditulis PK pemilik sendiri di
  Tugas Saya (catatan_pk), bukan register, tidak
  menimpa deskripsi otomatis. Tenggat hanya Litmas
  (Anak 3/Dewasa 7 hari kerja dari diterima);
  layanan lain tanpa tenggat buatan +7, mengikuti
  jadwal layanannya (Pembimbingan ekspirasi + wajib
  lapor, Pengawasan periode + laporan, Pendampingan
  jadwal pemeriksaan/sidang, Latihan Kerja masa
  putusan, Kerja Sosial/After Care masa program)
  tampil ringkasan baca-saja. Deadline generik lama
  non-Litmas tidak ditampilkan sebagai tenggat
  resmi di Tugas Saya/Monitoring/Mona/mobile/
  pengingat. Test tools/test-v397.mjs.
- Tugas selesai otomatis + laporan pendampingan sistem
  (v4.68, Fayhsa 30 Des 2026 11:42-11:46 WIB): tidak ada
  tombol Selesai tugas web/mobile, server menolak SELESAI
  manual sebelum action penutup alurnya tercatat
  (satu definisi lib/tugas-selesai-otomatis-v468.js:
  Pendampingan laporan digenerate sistem, Litmas final
  Srikandi, Pengawasan lima langkah, Kerja Sosial jam
  penuh, After Care masa lewat, Latihan Kerja evaluasi
  akhir, Pembimbingan pengakhiran). Laporan pendampingan
  diisi PK pemilik langsung di sistem (form Tugas Saya
  web+mobile, identitas otomatis, I Waktu/Tempat
  Pemeriksaan, II Hasil Pemeriksaan, III Tindak Lanjut),
  digenerate PDF persis contoh bernomor Buku Surat Keluar
  PK.07.02 — tanpa upload manual, tanpa Srikandi/anev/TPP;
  draft bisa dilanjutkan, generate final terkunci +
  tugas/catatan pendampingan Selesai otomatis. Hasil
  tercatat/dokumen lama historis tetap menutup. Test
  tools/test-v468.mjs.
  Templat + format standar laporan pendampingan dan
  Generate nomor register per jenis (v4.69, Fayhsa
  30 Des 2026 11:53-12:02 WIB): form web+mobile + PDF
  mengikuti format standar SKHK Pendampingan/Sidang TPP
  (PAS-218.PK.01.04.03 TH 2019) per tahap — Kepolisian
  pemeriksaan awal (A Waktu/Tempat, B Hasil pemeriksaan),
  Kejaksaan pelimpahan perkara, Pengadilan persidangan
  (B Peserta Sidang Hakim/JPU/PK/Penasihat Hukum,
  C Hasil Sidang), Diversi (B Peserta, C Hasil
  Kesepakatan); Tindak Lanjut bagian tambahan Monalisa
  sesudah bagian standar. Templat Hasil + Tindak Lanjut
  16 kalimat mengikuti tahap (Kepolisian termasuk anak
  <12 tahun, tindak lanjutnya PK menyusun Litmas untuk
  diversi/pengadilan; Kejaksaan; Pengadilan tahapan
  sidang dakwaan/saksi-anak/tuntutan/pembelaan-
  rekomendasi/putusan/ditunda; Diversi termasuk
  pelaksanaan kesepakatan; Lainnya), satu sumber
  lib/templat-laporan-pendampingan-v469.js (templat +
  peta format) dikirim server ke web+mobile+PDF. Pakai
  Templat mengisi kedua field sekaligus, teks bisa
  diedit, tulisan PK tidak ditimpa. Modal keputusan
  Sidang TPP ada Pakai Templat Keputusan format standar
  hasil Sidang TPP. Registrasi semua jenis layanan
  (Pendampingan/Litmas/lainnya) field Nomor Register
  [jenis] + tombol Generate di sampingnya (wizard + Ubah
  Assign): nomor server per jenis layanan + tahun
  URUT/KODE/TANGGAL/BULAN_ROMAWI/TAHUN kode unik per
  jenis, reservasi atomik tidak dobel/tidak dipakai
  ulang, klik berulang tidak membakar, ganti jenis
  kosong lagi, manual dobel ditolak, kosong terbit
  otomatis saat simpan, assign ulang mempertahankan,
  tersimpan kedudukan.no_register_layanan sama persis
  litmas.no_permintaan/pendampingan.no_register; urutan
  Litmas per jenis Litmas. Templat tidak mengambil
  keputusan hukum. Test tools/test-v469.mjs.
- Referensi KUHP 2023 ayat/huruf/deskripsi + OCR tidak
  memblokir + modal Pelaksanaan Pendampingan + nomor
  pendampingan standar (v4.70, Fayhsa 30 Des 2026
  12:10-12:23 WIB): 140 rincian ayat/huruf/deskripsi
  lib/ref-pasal-kuhp2023-v470.js idempoten, Assign bisa
  cari/pilih per ayat/huruf/deskripsi, jo. mempertahankan
  ayat/huruf; OCR beda kelompok hanya peringatan, simpan
  jalan jenis petugas berlaku; tugas pendampingan SELESAI
  manual tanpa action penutup dipulihkan DIPROSES,
  pendampingan tanpa asesmen, satu tombol Pelaksanaan
  Pendampingan membuka modal unggah bukti -> form laporan
  -> generate (draft boleh sebelum bukti, generate wajib
  bukti, nomor metode Buku Surat Keluar PK.07.02, tanpa
  Sidang TPP/anev/Srikandi, selesai otomatis); nomor
  registrasi Pendampingan standar PEND.POL.A/KJ.A/PN.A/
  DIV.*.A (Dewasa .D belum terkonfirmasi contoh).
  ALUR_TAHAP_AWAL didefinisikan (500 Ubah Assign lama).
  Test tools/test-v470.mjs.
- Mobile thumbnail bukti + chip jenis bukti rapi
  (v4.71, Fayhsa 30 Des 2026 17:26 WIB): chip jenis
  bukti Tambah Bukti Foto flex sama rata satu baris
  di dalam kartu (tidak keluar layar); kartu Bukti
  Pelaksanaan thumbnail foto 64x64; server bukti
  mobile thumbnail_url gambar saja, endpoint
  thumbnail token PK pemilik tugas + dokumen bukti
  tugas itu, diperkecil 240x240 cache private.
  Test tools/test-v471.mjs.
- Mobile Detail Tugas + lampiran + chat anev realtime
  (v4.73, Fayhsa 30 Des 2026 19:26-19:28 WIB): draft
  Surat Perintah hilang Mobile, lokasi bukti klik map,
  bukti lengkap tanpa Tambah Bukti (belum lengkap tidak
  mandatori), Langkah Tugas + Checkpoint collapse/expand,
  lampiran chat anev unggah/unduh Mobile gerbang chat;
  chat anev-PK realtime websocket ringan /ws/chat-anev
  tanpa dependensi baru (web cookie sesi, Mobile Bearer,
  gerbang baca persis chat, kirim tetap HTTP, siaran
  pesan baru ke pembuka chat Litmas itu), gagal/putus
  fallback polling 20 detik web+Mobile.
  Test tools/test-v473.mjs.
- Bukti ke korban Litmas (v4.89, Fayhsa 31 Des 2026
  11:01 WIB): tambahan slot Foto Korban di bukti
  pelaksanaan tugas Litmas saja (web Langkah Tugas tahap
  Penjamin + Mobile chip Foto korban), TIDAK mandatori —
  tampil checklist/tahap sebagai diminta, tidak masuk
  kekurangan, tidak menghalangi draft/anev/TPP/Srikandi,
  limpahan juga opsional. Berkoordinat pola foto lain,
  jenis dokumen jalur khusus bukti Litmas. Mobile bukti
  wajib lengkap tetap bisa tambah Foto Korban saja.
  Test tools/test-v489.mjs.
- Daftar Klien rapi (v4.90, Fayhsa 31 Des 2026 11:47
  WIB): satu klien satu baris, kolom/filter **Layanan**
  (bukan Program); label layanan satu sumber
  lib/daftar-klien-v490.js (Daftar + Profil + Mobile):
  belum aktif = Litmas Reintegrasi PB/CB/CMB/Asimilasi
  dan/atau Pendampingan, Litmas Sidang Pengadilan/
  Diversi disebut lengkap, aktif = Pembimbingan
  PB/CB/CMB/Diversi/Latihan Kerja Anak. Pembimbingan
  tanpa tanggal berakhir TIDAK Aktif Bimbingan dan
  tidak tampil di klien berjalan (turunan satu sumber
  SQL+JS+partisi; pernah dibimbing = Berakhir — Arsip).
  Belum Aktif/Berakhir: interaksi pembimbingan (jadwal,
  wajib lapor, catatan, pengakhiran, barcode/pengingat)
  tidak muncul di Profil dan ditolak server; riwayat
  tetap terbaca, Litmas/Pendampingan berjalan tetap
  dikerjakan dari Tugas Saya.
  Test tools/test-v490.mjs.
- Sapu tampilan semua halaman (v5.34, Fayhsa
  31 Des 2026 18:58 WIB): keterangan layar panjang
  dipangkas maks satu kalimat pendek (50 teks >140
  karakter jadi <=120, dokumen cetak tidak disentuh);
  padding kartu/modal dan jarak antar objek satu
  token kelipatan 4px blok akhir style.css
  (--pad-kartu/--pad-modal/--jarak-objek/bagian/baris),
  HP padding 16px, cetak/login tidak disentuh.
  Test tools/test-v534.mjs.
- Paket A fondasi aman tahap 1 (v5.33, Fayhsa
  31 Des 2026 18:35 WIB): login web rate-limit sama
  Mobile (10 gagal/IP+identitas/15 menit lalu 429,
  berhasil membersihkan); rahasia sesi tanpa fallback
  hardcoded (SESSION_SECRET env >=32, kosong = acak
  sementara per proses + kabar log); cookie Secure
  auto + trust proxy loopback saja; header keamanan
  dasar (nosniff/frame/referrer/permissions kamera+
  lokasi sendiri, CSP belum); `npm test` runner resmi
  sejak v5.00 lingkungan anak disanitasi; pin versi/
  penanda bundle persis di test lama dilarang (cek
  format); manifest snapshot rilis
  tools/manifest-rilis.mjs tanpa rahasia/data.
  Test tools/test-v533.mjs.
- Paket E monolit (v5.32, Fayhsa 31 Des 2026
  18:29 WIB): pecah monolit per domain TANPA ubah
  perilaku, satu domain murni per tahap ke lib/
  (tanpa database/express/env di lib), nama fungsi
  server tetap, bukti test perilaku lama persis +
  regresi + boot sandbox. Tahap 1: jenjang PK
  (lib/jenjang-pk-v532.js) + klasifikasi uploads
  (lib/uploads-klasifikasi-v532.js); peta domain +
  urutan berikutnya di docs/paket/
  v5.32-paket-e-monolit.md. Test tools/test-v532.mjs.
- Paket D tampilan (v5.31, Fayhsa 31 Des 2026
  18:21 WIB): token dibekukan blok akhir style.css
  (--sentuh 44px, --fokus, --garis-input, radius),
  hex/inline baru dilarang dijaga test; kontras
  non-teks fokus+garis input >=3:1 terang/gelap;
  tombol/tab/icon-btn/input web min 44px; label-for
  + th scope otomatis semua permukaan
  (aksesibilitasV531); Mobile TOKEN_V531
  spasi/radius/tipe/sentuh 48 + garis isian kontras.
  Test tools/test-v531.mjs.
- Paket C tutup bypass (v5.30, Fayhsa 31 Des 2026
  17:42 WIB): hasil Pendampingan teks saja tidak menutup
  alur (transisi kosong->terisi tanpa laporan FINAL
  ditolak, historis tetap Selesai); bukti Litmas
  terkunci sesudah Layak Anev (Foto Korban opsional boleh
  menyusul) dan semua terkunci sesudah Sidang
  TPP/final Srikandi, loop Perlu Perbaikan membuka lagi,
  web+Mobile+koordinat satu helper; revisi Anev wajib
  draft versi lebih baru; langkah Pengawasan wajib
  dokumen output + tanggal sah; jam Kerja Sosial
  monoton naik wajib tanggal+catatan sesi; tanggal akhir
  After Care terkunci dari assign; evaluasi akhir
  Latihan Kerja di akhir masa + ada sesi + satu per
  episode; pembimbingan lewat tanggal akhir tetap bisa
  diakhiri; batal nomor wajib alasan dan nomor tercetak
  final Srikandi tidak bisa dibatalkan; penerbitan nomor
  BEGIN IMMEDIATE + klaim permintaan atomik.
  Test tools/test-v530.mjs.
- Nomor sprint per keperluan (v5.29, Fayhsa 31 Des 2026
  17:15-17:19 WIB): nomor sprint tugas diambil otomatis
  saat **Generate PDF** dari Tugas Saya/Detail Tugas
  Mobile per keperluan — langsung ada, tetap berurut per
  klasifikasi, tersimpan satu nomor per (tugas/Litmas,
  keperluan), Generate PDF yang sama mengembalikan nomor
  tersimpan itu tanpa mengambil urut lagi. Dewasa:
  Kunjungan Penjamin + Kunjungan Klien (Lapas/Rutan);
  Anak: Kunjungan Kepolisian + Kunjungan Orang Tua +
  Kunjungan Korban; limpahan Dewasa Penjamin saja, Anak
  Orang Tua saja; keperluan silang kategori ditolak
  server; nomor lama Anak berkode Dewasa alias
  Kepolisian/Orang Tua. PK tidak mengambil sprint tugas
  manual di menu Surat Perintah (web menu hanya Ambil
  Nomor Saja tanpa tugas + register, server menolak
  MENU_SURAT_PERINTAH bertugas 409, Mobile tanpa tombol
  Ambil Nomor Sprint). Test tools/test-v529.mjs.
- Surat Perintah depan dashboard hilang (v5.28, Fayhsa
  31 Des 2026 17:14 WIB): Beranda Mobile tanpa kartu pintu
  "Surat Perintah Saya"; Surat Perintah dilihat dari Detail
  Tugas (v5.27), kartu Sidang TPP/Monitoring/Wajib Lapor/H-7
  tetap. Test tools/test-v528.mjs.
- Surat Perintah Mobile bisa dilihat lagi (v5.27, Fayhsa
  31 Des 2026 16:52 WIB): Surat Perintah terbit selalu bisa
  dilihat lagi dari Detail Tugas Mobile, termasuk sesudah
  tugas selesai — server mengirim sprint_terbit (baris Buku
  Surat Perintah TERCATAT bukan NOMOR_SAJA tertaut tugas/
  Litmas) + sprint ber-id/bisa_cetak di detail tugas mobile,
  kartu Surat Perintah menampilkan tiap nomor terbit +
  keperluan + tombol Lihat Surat Perintah (unduh + preview
  PDF) tanpa lipatan Perencanaan; Ambil Nomor hanya bila
  belum ada terbit. Cetak PDF mobile boleh pic sendiri atau
  PK pemilik tugas tertaut surat itu (walau diambilkan
  operator); PK lain 404, BATAL/NOMOR_SAJA tetap ditolak.
  Tiket sukses ambil nomor membaca data.surat.
  Test tools/test-v527.mjs.
- Daftar Alur Kasus hilang (v5.24, Fayhsa
  31 Des 2026 16:15 WIB): tab Monitoring Dashboard tanpa
  kartu/tabel Daftar Alur Kasus (cari/filter langkah/pager
  ikut dibuang, kode loadMonitoringList + state MON hilang);
  isi lain tetap (ringkasan, Alur butuh perhatian, Progress
  Anev, Beban per PK, Layanan Terpantau). Server /api/alur
  tetap untuk Profil Klien + Detail Alur; menu Monitoring
  Progres Litmas tetap. Test tools/test-v524.mjs.
- Cara membaca peta hilang (v5.23, Fayhsa
  31 Des 2026 16:16 WIB): tab Peta Sebaran Dashboard
  tanpa kartu penjelasan "Cara membaca peta"; panel
  rincian wilayah selebar penuh. Peta, legenda, tabel
  kecamatan/kelurahan tetap. Test tools/test-v523.mjs.
- Pipeline + Grafik Monitoring hilang (v5.22, Fayhsa
  31 Des 2026 16:14 WIB): tab Monitoring Dashboard tanpa
  kartu Pipeline Alur Litmas dan tanpa Grafik Monitoring
  (kasus per tahap/distribusi/beban PK); kode Chart.js
  Monitoring dibuang seluruhnya, skeleton tab siluet daftar.
  Isi lain tetap (ringkasan, Alur butuh perhatian, Progress
  Anev, tabel Beban per PK, Layanan Terpantau, Daftar Alur
  Kasus); server perTahap + pipeline menu Monitoring
  Progres Litmas tetap. Test tools/test-v522.mjs.
- Tugas selesai tombol Detail langsung (v5.19, Fayhsa
  31 Des 2026 16:00 WIB): baris Tugas Saya yang tugasnya
  sudah selesai tombolnya langsung **Detail**, tanpa menu
  Aksi yang isinya cuma Detail. Pengecualian Litmas
  diputuskan + bernomor surat keluar tetapi PDF final
  belum terunggah: menu Aksi tetap tampil berisi Kirim
  Srikandi + Detail (v5.15).
  Test tools/test-v519.mjs.
- Label Detail Tugas (v5.18, Fayhsa 31 Des 2026
  16:00 WIB): kepala Detail Tugas tanpa label jenis
  tugas; nomor dibedakan tegas **No. Register Klien**,
  **No. Register Litmas** (episode Litmas), dan
  **Nomor Surat Keluar** (nomor WP.10.PAS.8/... adalah
  nomor surat, bukan nomor register Litmas). Tugas
  selesai meta **Selesai** berisi tanggal selesai
  (kirim Srikandi/tanggal selesai/checkpoint terakhir),
  bukan "Berikutnya: Selesai" tanpa tanggal.
  Test tools/test-v518.mjs.
- Detail Tugas profesional (v5.17, Fayhsa 31 Des 2026
  15:56 WIB): kepala eyebrow jenis tugas + nama + badge,
  meta berlabel (No. Register / No. Litmas / Tenggat /
  Berikutnya atau Keadaan selesai), bar progres tahap +
  hitungan tahap selesai di atas timeline checkpoint,
  ringkasan hanya yang bermakna (catatan/pengingat kosong
  atau tugas selesai tidak dimunculkan), bagian Bukti
  menampilkan Laporan Final Srikandi + Lihat PDF bila
  checklist kosong tetapi dokumen final terunggah (kosong
  jujur "Belum ada bukti terunggah"). Aksi kaki mengikuti
  keadaan satu definisi detailTugasKeadaanV517: selesai =
  Lihat PDF Final Srikandi / Lihat Laporan Pendampingan /
  Tutup, tidak pernah Unggah Bukti; belum selesai seperti
  biasa. Test tools/test-v517.mjs.
- Sidang TPP selesai tutup pendaftaran sendiri (v5.16,
  Fayhsa 31 Des 2026 15:53 WIB): status sidang turunan
  Selesai (semua peserta diputuskan) menutup pendaftaran
  otomatis mengalahkan buka manual operator, label
  "Pendaftaran tutup — sidang sudah selesai", tanpa
  tombol tutup dan tombol Buka Lagi hilang. Buka lagi
  sebelum waktu sidang berlaku sampai waktu sidang tiba
  lalu tutup otomatis; buka lagi sesudah waktu sidang
  (susulan operator) terbuka sampai ditutup operator
  atau sidang selesai. Satu sumber pendaftaranSidang
  server untuk web/Mobile/alur. Test tools/test-v516.mjs.
- Pilihan Kirim Srikandi tidak boleh tertelan tahap
  (v5.15, Fayhsa 31 Des 2026 15:42 WIB): peserta
  diputuskan final tahap server FINALISASI (Perlu
  Perbaikan bukan finalisasi, loop v5.12); menu Aksi
  Tugas Saya mengecek pengiriman Srikandi sebelum
  aturan menunggu keputusan, jadi diputuskan +
  bernomor + dokumen final belum terunggah selalu
  menawarkan Kirim Srikandi + Detail walau tahap
  terbaca SIDANG_TPP. Modal pilihan PDF bertandatangan
  hilang hanya bila dokumen final peserta itu sudah
  terunggah, bukan karena status SELESAI saja.
  Test tools/test-v515.mjs.
- Tombol Aksi Tugas Saya pill teks biasa (v5.14,
  Fayhsa 31 Des 2026 15:41 WIB): menu Aksi Tugas Saya
  daftar vertikal pill teks polos tanpa lingkaran/ikon
  kipas (desktop menempel tombol, HP lembar bawah pill
  penuh); langkah berikutnya emas, nonaktif redup.
  Klien Bimbingan tetap kipas. Test tools/test-v514.mjs.
- Tombol info Nomor surat keluar hilang dari kipas
  Tugas Saya (v5.11, Fayhsa 31 Des 2026 15:23 WIB):
  kipas tahap final bernomor tinggal Kirim Srikandi +
  Detail; nomor terbaca di kolom Litmas/Tugas,
  pemberitahuan, dan modal Kirim Srikandi.
  Test tools/test-v511.mjs.
- Modal Unggah Bukti ringkas (v5.10, Fayhsa
  31 Des 2026 15:14 WIB): tanpa baris nama/Litmas/
  status dan tanpa hint dua tahap/Diminta di modal;
  tahap bukti yang sudah Selesai tampil daftar
  tersimpan saja (label + Unduh + Peta), form unggah/
  GPS/koordinat manual/koreksi/catatan terlipat di
  "Ganti berkas". Tahap belum selesai form seperti
  biasa; tombol Asesmen dobel di tahap Penjamin
  dihapus (tab Asesmen tetap). Test tools/test-v510.mjs.
- Modal Kirim Srikandi ringkas teks (v5.09, Fayhsa
  31 Des 2026 15:07 WIB): modal tidak penuh teks —
  tanpa baris Litmas/hasil sidang, tanpa perihal,
  tanpa penjelasan; tinggal nomor surat keluar +
  pilihan PDF bertandatangan + hint satu frasa
  ("Maks 10 MB, PDF saja." / "Menunggu nomor surat
  keluar operator."). Sudah terunggah cukup
  "Sudah terunggah • tanggal" + Lihat PDF.
  Test tools/test-v509.mjs.
- Kirim Srikandi satu langkah (v5.08, Fayhsa 31 Des 2026
  15:07 WIB): modal Kirim Srikandi hanya menampilkan
  nomor/perihal otomatis Buku Surat Keluar + unggah PDF
  bertandatangan; satu tombol Unggah PDF & Selesaikan.
  Unggahan server langsung mencatat peserta SELESAI +
  tanggal kirim hari ini (surat bersama SELESAI bila
  semua peserta diputuskan selesai), Litmas/tugas
  selesai. Tanpa checklist dan tanpa tombol Catat
  Dikirim / Sudah Ditandatangani / Catat Selesai
  terpisah. Nomor surat keluar operator tetap wajib
  sebelum unggah. Test tools/test-v508.mjs.
- Modal Kirim Srikandi tidak boleh bergantung baris
  daftar ringkas saja (v5.07, Fayhsa 31 Des 2026 15:06
  WIB): payload ringkas Tugas Saya membawa semua field
  pengiriman_srikandi yang dipakai modal (sidang_id,
  sidang_klien_id, no_sidang, keputusan, perihal,
  boleh_kirim/selesai, dst.) dan modal mengambil detail
  tugas segar saat dibuka; upload/update tanpa sidang_id
  berhenti pesan jujur, tidak memanggil endpoint
  undefined ("Sidang tidak ditemukan"). Nomor surat
  keluar + perihal tidak diisi lagi di modal Kirim
  Srikandi: tampil teks saja, perihal satu sumber Buku
  Surat Keluar operator (finalisasi/upload mengambilnya
  otomatis). Test tools/test-v507.mjs.
- Tombol kipas Tugas Saya mengikuti status progres
  (v5.06, Fayhsa 31 Des 2026 15:02 WIB): tahap lanjut
  Litmas (Antrean Sidang TPP / Sidang TPP / Finalisasi)
  tidak memunculkan tombol tahap lama (Surat Perintah,
  Unggah Bukti, Asesmen) — antrean TPP hanya Daftar
  Sidang TPP + Detail, sidang menunggu keputusan dan
  final belum bernomor hanya Detail, final bernomor
  Kirim Srikandi + Detail (v5.11). Tahap awal
  tetap sprint + bukti + asesmen; non-Litmas tidak
  berubah. Test tools/test-v506.mjs.
- Tombol menunggu nomor surat keluar hilang dari kipas
  Tugas Saya (v5.05, Fayhsa 31 Des 2026 14:58 WIB):
  sesudah keputusan Sidang TPP dan sebelum nomor surat
  keluar diterbitkan operator, kipas aksi Tugas Saya
  tidak memunculkan tombol nonaktif Menunggu Nomor Surat
  Keluar. PK cukup melihat status Berikutnya di kolom
  Status dan pemberitahuan saat nomor terbit; Kirim
  Srikandi tetap hanya sesudah nomor, nomor terbit tetap
  tampil di kipas. Test tools/test-v505.mjs.
- Isian Sidang TPP tersimpan otomatis (v5.04, Fayhsa
  31 Des 2026 14:48 WIB): modal Isian TPP peserta yang
  belum diputuskan menyimpan snapshot isian (otomatis dari
  registrasi/proses/asesmen + manual PK) saat dibuka dan
  setiap isian diubah (debounce, status "Tersimpan
  otomatis" + jam, flush saat modal ditutup), tanpa tombol
  Simpan; kosong eksplisit mengosongkan, simpan otomatis
  tidak membanjiri audit log. Peserta sudah diputuskan
  tetap simpan manual + konfirmasi Kasi; penampil selain
  PK pemilik/Operator hanya lihat (boleh_ubah_isian
  server). Pendaftaran peserta memang sudah men-snapshot
  isian_json otomatis sejak v4.38. Test tools/test-v504.mjs.
- Mobile Daftar Sidang TPP sudah peserta (v5.03, Fayhsa
  31 Des 2026 14:44 WIB): Litmas yang sudah jadi peserta
  Sidang TPP tidak ditawari Daftar lagi — tombol Daftar
  mengikuti boleh_daftar_tpp server (anev Layak DAN belum
  peserta), form Mobile menampilkan status terdaftar
  (jadwal + keputusan), POST daftar dobel ditolak 409
  berkode SUDAH_PESERTA_TPP + pendaftaran existing.
  Test tools/test-v503.mjs.
- Ubah Assign Layanan koreksi sejenis (v5.02, Fayhsa
  31 Des 2026 14:32 WIB): memperbaiki data assign yang
  jenis + programnya sama (nomor register, pemohon,
  tanggal tahapan pidana, perkara) boleh disimpan walau
  PK sudah ditunjuk / alur berjalan / Litmas antre Sidang
  TPP; yang ditolak 409 sesudah berjalan hanya mengganti
  jenis layanan. Koreksi sejenis tidak membersihkan
  artefak berjalan dan tidak menggeser tahap alur.
  Test tools/test-v502.mjs.
- Detail Tugas Mobile ringkas (v5.01, Fayhsa
  31 Des 2026 14:24 WIB): teks rincian di bawah label
  dihilangkan supaya tidak terlihat penuh — bawah nama
  klien (jenis tugas/kategori/nomor/tenggat/deskripsi),
  label + rincian bawah nomor Surat Perintah, ringkasan
  perencanaan terbit/belum, penjelasan Anev/finalisasi/
  pendampingan, rincian bawah label Langkah/Checkpoint,
  catatan/waktu bukti, Diminta tahap bukti, penjelasan
  Tambah Bukti. Yang tinggal label, nilai penting
  (nomor, pemeriksa, Kurang, lokasi), form, dan tombol.
  Test tools/test-v501.mjs.
- TPP dropdown + Kriminogenik sesudah RRI (v5.00,
  Fayhsa 31 Des 2026 14:12 WIB): field Daftar Sidang
  TPP pilihan pasti jadi dropdown web+Mobile (RRI +
  Kriminogenik Rendah/Sedang/Tinggi/Sangat Tinggi, ISPN
  Minimum/Medium/Maksimum/Super Maksimum, Residivisme
  Ya/Tidak, jenis kelamin, kategori, jenis usulan,
  kelengkapan); field Risiko bebas bawah Mobile
  dihapus, Kriminogenik sesudah Hasil Risiko (RRI)
  sebelum ISPN web+Mobile, tingkat risiko badge
  diturunkan dari RRI manual. Test tools/test-v500.mjs.
- Dashboard satu pintu (v4.97, Fayhsa 31 Des 2026
  13:19 WIB): Beranda bertab **Ringkasan / Monitoring /
  Peta Sebaran**; menu Monitoring + Peta Sebaran terpisah
  dihapus (Monitoring Progres Litmas tetap menu sendiri),
  alamat/tautan lama `#/monitoring` + `#/peta` masuk tab
  Dashboard yang sama. Ringkasan sederhana hanya memuat
  `/api/dashboard` (kartu inti, perhatian, tenggat/jadwal,
  akhir bimbingan; tanpa pipeline/donut/program/agenda/
  pintasan dobel), panel Monitoring/Peta dimuat malas saat
  tab dibuka. Hak tab + endpoint mengikuti modul
  Monitoring/Peta masing-masing (matriks menu null);
  Fungsional Umum polos tanpa tab keduanya.
  Test tools/test-v497.mjs.
- Modal dari kipas aksi tampil di atas kipas (v4.96,
  Fayhsa 31 Des 2026 12:55 WIB): openModal +
  bukaPreviewFile menutup kipas aksi dulu, modal-root
  z-index di atas lapisan kipas; penangkap klik
  pratinjau menghentikan propagasi sehingga penutup
  kipas di tombol tidak jalan. Kegagalan async
  membuka modal berkabar toast, tidak diam.
  Test tools/test-v496.mjs.
- Komentar kode jangan ditulis di dalam template HTML
  (v4.94, Fayhsa 31 Des 2026 12:34 WIB): teksnya jadi isi
  halaman dan tampil berulang per baris tabel. Komentar
  selalu di luar template literal. Test tools/test-v494.mjs.
- Kartu Beranda PK sederhana (v4.91, Fayhsa 31 Des 2026
  11:52 WIB): Beranda PK tiga kartu saja Litmas berjalan
  (sub mendekati tenggat/belum Srikandi), Pendampingan
  berjalan (Kepolisian/Kejaksaan/Pengadilan), Klien Aktif
  Bimbingan (sub jadwal hari ini + berakhir 30 hari);
  klik membuka menu/filter terkait. Non-PK empat kartu
  inti sejak v4.97 tanpa arsip/residivis. Dashboard server
  `pendampinganBerjalan` scope + status turunan persis
  menu Pendampingan. Test tools/test-v491.mjs.
- Alur Proses Klien ujung Berakhir Bimbingan (v4.93,
  Fayhsa 31 Des 2026 12:32 WIB): tahap Profil Klien
  Registrasi -> Program Aktif -> Bimbingan -> **Berakhir
  Bimbingan** (bukan Pembimbingan). Aktif Bimbingan:
  Bimbingan berjalan + keterangan Aktif Bimbingan, ujung
  Berakhir Bimbingan menunggu; Berakhir: semua selesai +
  keterangan Berakhir — Arsip; belum aktif: ujung menunggu
  + Belum Aktif Bimbingan. Satu sumber
  lib/alur-proses-klien-v428.js + fallback stepper sama.
  Test tools/test-v493.mjs.
- Rumah tiap daftar (v4.92, Fayhsa 31 Des 2026 11:55
  WIB): **Daftar Klien hanya klien Aktif Bimbingan dan
  Berakhir** (bawaan Aktif Bimbingan, Berakhir lewat
  filter; konteks server `?daftar=1` termasuk pencarian
  + saran nama, nilai lama belum_aktif/litmas_saja/
  semua tidak membuka himpunan lain; picker Registrasi/
  episode baru/cek nama lama tanpa konteks tidak
  berubah). **Litmas daftar semua Litmas** (bawaan
  semua tahun + semua status, filter tetap ada).
  **Pendampingan daftar klien pendampingan** dan
  **Pengawasan daftar klien yang dilakukan pengawasan**:
  satu klien satu baris (`?per_klien=1`), wakil episode
  terakhir yang cocok filter + jumlah episode/berjalan
  + status ringkas; detail episode terakhir tetap
  dibuka dari barisnya, riwayat lengkap di Profil.
  Tanpa `per_klien` daftar episode lama tetap untuk
  pemanggil lain. Pengawasan dapat dicari nama/nomor.
  Test tools/test-v492.mjs.
- Nomor surat keluar Litmas sesudah keputusan Sidang TPP
  (v4.95, Fayhsa 31 Des 2026 12:36 WIB): nomor dibuat/
  diterbitkan operator dan pemberitahuan PK hanya sesudah
  keputusan Sidang TPP Litmas itu tercatat (keputusan
  baris sidang terakhir Disetujui/Ditolak/Perlu
  Perbaikan). Antrean lama sebelum keputusan tidak
  tampil di Buku Register Surat Keluar + badge, endpoint
  terbitkan menolak 409 tanpa membakar nomor,
  pemberitahuan lama ditahan tampil + badge sampai
  keputusan tercatat. Test tools/test-v495.mjs.
- Download Catatan Hasil Bimbingan + nama fungsi unik
  (v4.72, Fayhsa 30 Des 2026 19:10 WIB): sebab "Klien
  tidak ditemukan" nama fungsi cetakCatatanBimbingan
  dobel, versi lama (klienId) menimpa v3.75 (catatanId)
  sehingga id catatan terkirim sebagai id klien; kini
  cetakCatatanHasilBimbinganV375. Sapuan dobel sekelas:
  openAsesmenKemandirianModal, migrateV181RefUpt
  (upsert ref UPT kini benar-benar jalan, idempoten).
  app.js/server.js tanpa nama fungsi dobel, dijaga test.
  Test tools/test-v472.mjs.
- Kartu lampiran Assign + ubah tahap registrasi
  (v3.98, screenshot Fayhsa 29 Des 2026 07:46 WIB):
  daftar lampiran wizard/Ubah Assign kartu baris
  grid ikon+info+select peran+Hapus, label peran +
  ukuran menonjol, nama berkas mentah kecil satu
  baris ellipsis + tooltip, HP select baris sendiri,
  tidak tumpang tindih; Profil berlabel peran.
  Ringkasan klien/penjamin Assign/Penunjukan ada
  tombol Ubah Data Klien/Penjamin: draft Assign +
  lampiran + PK terpilih utuh, form klien lama+baru
  sama, tombol Ubah penjamin selalu di wizard,
  simpan PUT existing (nomor register tetap, scope
  kategori server tetap) lalu kembali Assign.
  Test tools/test-v398.mjs.
- Info sidik jari/foto penyerahan (v3.99, Fayhsa
  29 Des 2026 07:49 WIB; tulisan info dihilangkan
  v4.46): tanpa teks "Tidak cap sidik jari (sesuai
  standar)" dan tanpa tulisan info sidik jari/foto di
  form; aturan turunan server tetap. Validasi wajib
  lampiran Assign mengakui daftar lampiran terunggah
  ber-peran UTAMA (REGW.lampiranUsulan/
  UBAH_ASSIGN.lampiran), bukan input file kosong
  sesudah render ulang; pendukung saja tetap ditolak,
  kelompok salah disebut sebabnya. Test
  tools/test-v399.mjs.
- Label dokumen Assign dinamis + Tanggal Registrasi
  (v4.46, Fayhsa 29 Des 2026 20:41-20:44 WIB): field
  gabungan "Nomor/Tanggal surat masuk / SK / putusan"
  diganti label per jenis terpilih — Litmas Nomor/
  Tanggal Surat Masuk, Pembimbingan pasca-ajudikasi
  Dewasa Nomor/Tanggal SK, bimbingan Anak pasca-
  ajudikasi (termasuk Latihan Kerja Anak) Nomor/
  Tanggal Putusan, Pendampingan Surat Permintaan
  Pendampingan, Kerja Sosial/Pengawasan Putusan,
  After Care SK Kepala Bapas, pelimpahan Surat
  Pelimpahan (lib/label-dokumen-assign-v446.js, cermin
  app.js; chip pembaca dokumen + Ubah Assign mengikuti
  jenis, klik-Pakai ke field yang sama, tidak menimpa
  isian). Lokasi Serah Terima dihilangkan dari form
  (kolom + data lama server tetap terbaca, form tidak
  mengirimnya sehingga tidak tertimpa). "Tanggal mulai
  layanan/pembimbingan" menjadi Tanggal Registrasi
  (wizard semua jenis termasuk Latihan Kerja, Ubah
  Assign, chip/lib pembaca dokumen). Nilai tersimpan
  tidak berubah. Test tools/test-v446.mjs.
- Dua surat tugas Litmas (v4.00, Fayhsa 29 Des 2026
  08:27 WIB): bukan limpahan dua keperluan Surat
  Perintah Kunjungan Klien (Lapas/Rutan/Kepolisian
  asal usulan) + Kunjungan Penjamin (rumah
  penjamin), nomor + tanggal pelaksanaan sendiri,
  terbit terpisah, idempoten per keperluan;
  limpahan satu Kunjungan Penjamin (kunjungan
  klien ditolak server). Penanda limpahan data
  existing saja; ambigu (pemohon kosong) PK
  mengoreksi keperluan sebelum terbit. Bukti
  Tugas Saya terpisah klien/penjamin; limpahan
  foto penjamin wajib, foto klien tidak.
  Web + mobile sama. Test tools/test-v400.mjs.
- Modal bukti ringkas + perencanaan view saja
  (v4.01, Fayhsa 29 Des 2026 08:32 WIB): modal
  Langkah Tugas judul "Unggah Bukti", tanpa
  checklist rinci (tetap di Detail), bantuan satu
  baris, label pendek konsisten (Foto klien/
  penjamin/RT-RW, Surat tugas Srikandi, Catatan),
  wajib bertanda *, field grid dua kolom sejajar
  jarak konsisten, HP satu kolom; koordinat
  manual terlipat, GPS satu tombol. Tab Draft/
  Asesmen ikut ringkas. Perencanaan & Surat
  Perintah yang sudah diisi + nomor terbit tampil
  view saja web+mobile (baca-saja, tanpa simpan/
  ubah, hanya Unduh PDF; keperluan belum bernomor
  tetap bisa diisi); server menolak ubah isi
  sesudah terbit 409, kiriman sama idempoten,
  perencanaan kosong boleh diisi sekali lalu
  terkunci, non-Litmas satu nomor per tugas.
  Test tools/test-v401.mjs.
- Field perkara/program hanya di Assign Layanan, sekali, tidak
  dobel di Data Klien. Penjamin identitas saja, boleh beda tiap
  perkara, riwayat disimpan (lama Tidak Aktif, tidak ditimpa);
  satu penjamin aktif. Nama+tanggal lahir sama, program/tanggal
  beda = orang sama, perkara beda: satu klien, dua kedudukan.
- Bukti pelaksanaan satu pintu: Tugas Saya → Langkah Tugas
  (foto + PDF surat tugas Srikandi wajib; barcode/QR dibaca,
  tak terbaca dicatat jujur + tetap diterima). Litmas/Monitoring/
  Profil 360 hanya menampilkan bukti sama. Mulai wajib tanggal
  rencana pelaksanaan. Hasil/Penggalian di Langkah Tugas,
  tampil tapi tidak mandatory.
- Pengakhiran satu pintu "Akhiri Pembimbingan" (hanya Aktif
  Bimbingan; alasan Selesai/Cabut/Meninggal/Pindah + catatan),
  oleh pejabat berwenang dan PK penanggung jawab caseload-nya.
  Alih PK klien aktif dari Profil 360 (Registrasi/Admin TU,
  alasan wajib, riwayat + audit utuh). Arsip data salah input
  khusus ADMIN_TU, bisa dipulihkan, disaring di server.
- Semua tombol cetak mencetak tabel/dokumen hasil saja, bukan
  halaman. Nama file mentah tidak tampil: label + Unduh,
  pratinjau modal dulu (pengecualian draft sprint Google Docs).

## Peran & akses

- Menu Tugas Saya khusus PK; pejabat melihat Tugas PK. Tidak ada
  tugas ad-hoc — tugas hanya dari layanan terdaftar.
- Audit menu PK pejabat + operator (v4.86, Fayhsa 31 Des 2026
  02:38 WIB): menu khusus pekerjaan PK (Tugas Saya, Klien
  Bimbingan, Anev, Asesmen Manual) hanya peran utama PK
  (Admin TU tetap lihat Anev/Asesmen Manual); pejabat
  Kepala/Kasi/semua Kasubsi dan operator (Fungsional Umum/
  fungsi/peran tambahan) tidak melihatnya walau matriks/
  fungsi lama memberi — lantai nav + alamat langsung +
  matriks aturan inti + fungsi + hak efektif + endpoint.
  Kasubsi/operator Registrasi saja juga tanpa menu domain
  Bimkemas/Bimker (Pembimbingan, Izin, Pengawasan, Fase,
  Kelompok, Bimker, Pelanggaran); Bimkemas/Bimker tetap
  domainnya, PK ber-peran tambahan tetap menu PK, progres
  anev pejabat lewat Monitoring Litmas.
  Test tools/test-v486.mjs.
- **Semua PK sama, tanpa beda Anak/Dewasa (v2.33)**: PK tidak
  digolongkan PK Anak/PK Dewasa dan tidak dibatasi seksi
  BKA/BKD — penunjukan/alih PK, pool anev, filter, dan laporan
  per PK berlaku lintas kategori klien; yang membedakan PK
  hanya jenjang (Pertama/Muda/Madya) + caseload-nya. Yang
  dibedakan Anak/Dewasa adalah struktur Seksi: Kasi BKD
  (Bimbingan Klien Dewasa) dan Kasi BKA (Bimbingan Klien
  Anak), masing-masing membawahi Kasubsi Registrasi,
  Kasubsi Bimbingan Kemasyarakatan, dan Kasubsi Bimbingan
  Kerja seksinya. Label pejabat struktural selalu jelas
  seksinya (v2.34): Kasi Bimbingan Klien Anak (BKA) /
  Kasi Bimbingan Klien Dewasa (BKD) dan
  keenam Kasubsi — Kasubsi Registrasi Anak, Kasubsi
  Bimbingan Kemasyarakatan Anak, Kasubsi Bimbingan Kerja
  Anak, Kasubsi Registrasi Dewasa, Kasubsi Bimbingan
  Kemasyarakatan Dewasa, Kasubsi Bimbingan Kerja Dewasa —
  di header/profil/Beranda/Manajemen User/deskripsi peran/
  pesan error/laporan/API (satu helper labelPeranSeksi,
  BKA=Anak, BKD=Dewasa; label generik tampil Anak/Dewasa);
  klien Anak/Dewasa tetap dibedakan sebagai
  klien/layanan. Field lama
  `users.seksi` pada PK adalah riwayat: tidak ditampilkan,
  tidak dipakai menyaring/membatasi PK, akun PK baru/diubah
  tersimpan UMUM.
- **Peran Tambahan pembantu Kasubsi (v2.35)**: pegawai siapa
  pun yang membantu tugas masing-masing Kasubsi bisa di-set
  peran tambahannya selain tugas utama — hanya ADMIN_TU yang
  mengatur (Manajemen User → Atur Peran Tambahan), 0..n per
  user, pilihan hanya Kasubsi Registrasi/Bimbingan
  Kemasyarakatan/Bimbingan Kerja Anak/Dewasa (label v2.34) +
  Operator TPP + Operator Persuratan (v2.37). Hak akses = gabungan peran utama + tambahan
  ditegakkan server (matriks, gerbang Registrasi/Referensi/
  Sidang/pengakhiran/pengawasan, scope klien seksi yang
  dibantu, menu tampil sesuai gabungan); header/Profil/
  Manajemen User menampilkan "Tugas tambahan: ...".
  Batasan keras: peran tambahan TIDAK PERNAH Admin TU,
  Kepala, Kasi, atau PK — Kelola Kritik & Saran, kelola
  user/hak akses tetap hanya Admin TU utama, PK tidak bisa
  membuka akun Admin, anev tetap tidak memeriksa sendiri,
  penulis Litmas tetap tidak mencatat keputusan TPP
  kliennya. Perubahan tercatat audit (modul Peran Tambahan).
  User CONTOH struktur pejabat + peran tambahan (tambahan
  v2.35): seed segar berisi Kasi BKA/BKD + keenam Kasubsi
  Anak/Dewasa berlabel jelas, PK Contoh bertugas tambahan
  Kasubsi Registrasi Anak, Kasubsi Bimbingan Kemasyarakatan
  Dewasa contoh bertugas tambahan Operator TPP (nama
  bertanda (CONTOH), tanpa NIP karangan, password pola akun
  contoh existing wajib ganti). DB existing: yang kurang
  ditambah SEKALI (penanda pengaturan, username belum ada
  saja, user asli tidak ditimpa) dalam keadaan nonaktif di
  luar Mode Simulasi — Admin TU mengaktifkan bila mau login
  contoh; contoh yang diubah/dihapus Admin tidak dihidupkan
  lagi oleh seed.
- **Sinkronisasi Manajemen User × Hak Akses × fungsi (v2.36)**:
  setiap menu adalah baris matriks Hak Akses (termasuk Peta,
  Fungsi Tugas, Admin, Arsip Data, Audit Log, Kritik &
  Saran, Kelola Kritik & Saran) dengan label modul = label
  menu dan label peran UI = label generik server; lantai
  aturan inti = gerbang endpoint (Fungsi/Arsip/Audit/Kelola
  Kritik hanya Admin TU utama, Admin lihat
  Kepala/Admin + kelola Admin, Kritik & Saran semua peran
  selain Admin) tidak bisa dibuka matriks/fungsi/peran
  tambahan. Hak efektif gabungan peran utama + tambahan +
  fungsi operator setara peran tambahan (termasuk Operator
  TPP) satu definisi untuk menu, tombol, dan endpoint.
  Kasi/Kasubsi wajib seksi Anak (BKA)/Dewasa (BKD) saat
  dibuat/diubah peran-seksinya; Kepala/Admin/PK UMUM.
- **Operator Persuratan (v2.37)**: Operator TU = operator
  persuratan — fungsi OPERATOR_PERSURATAN (tugas utama pegawai TU
  di-set Admin lewat Fungsi Tugas) atau peran tambahan pilihan
  baru Operator Persuratan (pola v2.35; batas keras peran
  tambahan tetap). Dua buku nomor, URUTAN TIDAK BOLEH LOMPAT
  (tegas Fayhsa): nomor ditentukan sistem satu antrean per buku
  per tahun di dalam transaksi, tidak diketik, tidak dobel
  walau bersamaan, nomor batal tetap tercatat BATAL tidak
  dipakai ulang. Format PERSIS Fayhsa: kedua buku berkode
  `<kode_surat>/PK.07.01` — Surat Perintah (sprint)
  `WP.10.PAS.8/PK.07.01/XXX` TANPA tahun (urutan jalan terus
  lintas tahun), Surat Keluar Litmas
  `WP.10.PAS.8/PK.07.01/XXX/2026` ber-tahun di akhir (urutan
  per tahun). PDF Lampiran II Permen Imipas 8/2026 adalah
  klasifikasi keamanan/akses arsip (PK 07.01 Litmas), bukan
  pola penomoran; format Fayhsa yang berlaku. Buku Surat Keluar (nomor, tanggal surat, tanggal
  dicatat, perihal, tujuan, PIC, status) hanya operator/Admin.
  Surat Keluar bukan hanya teknis: SELURUH klasifikasi arsip
  Lampiran II Permen Imipas 8/2026 (387 kode terverifikasi v2.44:
  PR Perencanaan, KU Keuangan, OT Organisasi dan Tata Laksana,
  SA SDM Aparatur/kepegawaian, PB BMN, KS Kerja Sama, HK Hukum,
  UM Umum, PW Pengawasan, TI, PK Pemasyarakatan teknis,
  GR Keimigrasian, SM SDM Imigrasi dan Pemasyarakatan,
  PS Pusat Strategi Kebijakan) ter-seed dari
  db/ref-klasifikasi-surat.json sebagai pilihan klasifikasi yang
  BISA DICARI (ketik kode/nama/bidang, mis. "keuangan",
  "kepegawaian", "UM.01"); nomor mengikuti kode terpilih
  WP.10.PAS.8/<kode>/XXX/tahun, urutan per klasifikasi+buku
  tidak lompat. Jenis surat bisa ditambah Admin/operator tanpa
  ubah kode (fondasi pengawasan/pendampingan/pemanggilan).
  dulu — modul matriks surat-keluar bawaan tertutup, Admin bisa
  membuka ke peran lain lewat Hak Akses. Sesudah keputusan
  Sidang TPP tercatat, antrean Nomor surat keluar untuk
  operator umum dibuat otomatis (satu antrean aktif per
  Litmas, tanpa tombol/isi manual PK) → operator umum
  mencatat nomor di Buku Surat Keluar → notifikasi DI SISTEM
  saja ke PK (tanpa WA/email), nomor + tanggal tercatat
  menempel otomatis di checklist/finalisasi, baru laporan
  final Srikandi boleh kirim/upload. Buku Surat Perintah: semua user mengambil
  nomor sendiri + mencatat (perihal, tanggal surat, tanggal
  dibuat, PIC), tiap user hanya melihat nomornya sendiri
  (server-side); nomor PK.07.01 mengisi draft sprint Litmas-nya
  bila masih kosong. Jenis/klasifikasi Surat Perintah TIDAK cuma
  satu (v2.39, keluhan Fayhsa): seluruh klasifikasi arsip
  yang sama ter-seed idempoten ke buku PERINTAH sebagai pilihan
  yang bisa dicari (kode/nama/bidang), format selalu TANPA tahun
  WP.10.PAS.8/<kode klasifikasi>/XXX, urutan per klasifikasi
  tidak lompat, bawaan tanpa pilihan tetap Litmas PK.07.01 dan
  draft sprint Litmas tetap PK.07.01 (nomor klasifikasi lain
  tidak mengisinya). Kelola Jenis mencakup kedua buku; jenis
  PERINTAH baru/diubah selalu tersimpan tanpa tahun. Field
  Pilihan Tugas Litmas di form Ambil Nomor Surat Perintah
  khusus PK pemilik tugas (Fayhsa: biar begitu saja). Tombol
  Ambil Nomor Sprint di Tugas Saya (v2.40): sesudah notifikasi
  penunjukan, PK sekali klik mengambil nomor Surat Perintah
  PK.07.01 tertaut tugas Litmas-nya lewat modal singkat
  (perihal bawaan dari tugas, tanggal surat hari ini bisa
  diubah) tanpa memilih manual di buku; tombol tampil hanya
  bila nomor draft sprint masih kosong (…..), sesudah terisi
  berubah menampilkan nomornya dan draft sprint terisi. Satu
  tugas Litmas satu nomor sprint dari buku: ambil ulang
  mengembalikan nomor yang sudah ada (sudah_ada), tidak
  membakar nomor baru. Hanya PK pemilik tugas, server
  memvalidasi; buku manual tetap jalan seperti sebelumnya.
  Perbaikan form Buku Surat Perintah (v2.41, laporan Fayhsa
  klasifikasi kosong + tautan Litmas tanpa pilihan di DB lama):
  seed klasifikasi tidak boleh gugur satu blok — kegagalan
  indeks unik duplikat kode lama/kolom tidak membatalkan
  pengisian klasifikasi kedua buku; seed per (buku, kode),
  label nama/bidang rusak diperbaiki dari referensi, aktif
  dimatikan Admin dihormati, daftar form satu kode satu pilihan
  berlabel tidak kosong, daftar kosong/pencarian tanpa hasil
  tampil pesan jujur. Pilihan Tugas Litmas khusus PK diisi
  server dari SEMUA tugas Litmas berjalan milik PK itu
  (termasuk tautan episode kedudukan/registrasi, bukan halaman
  pertama /api/tugas); kosong = keterangan jujur, nomor tetap
  bisa diambil tanpa tautan. Validasi ambil nomor tertaut
  mengakui tautan episode yang sama. Cek live PC 20 Des 2026:
  kedua instance sebenarnya klasifikasi aktif tiap buku dan
  instance utama belum ada tugas Litmas PK — kosong di layar
  adalah cache/render lama + memang belum ada tugas; aset
  app.js/style.css ber-cap hash isi + no-store (v2.08/v2.09)
  dikunci test agar cache lama tidak berpasangan index baru,
  pilihan bawaan PK.07.01 terpilih eksplisit, dan hitungan
  klasifikasi tampil di form. Audit persuratan hanya nomor/klasifikasi/
  status — perihal/tujuan tidak masuk audit.
- **Performa interaksi (v2.42, keluhan Fayhsa field login +
  pencarian lemot)**: mengetik tidak boleh memicu reflow paksa
  (tanpa `void offsetWidth` per ketikan di login), debounce
  pencarian bawaan 250ms (picker klien 180ms) dan ketikan
  beruntun menyatu jadi satu permintaan, daftar yang sudah
  termuat disaring lokal dari cache (klasifikasi surat dimuat
  sekali), render pilihan dropdown maks 50 baris dengan opsi
  ter-cache + satu listener delegasi, `rapikanUI` inkremental
  hanya akar DOM baru (bukan sapu seluruh halaman tiap mutasi),
  pencarian daftar tidak mengosongkan tabel lama dan respons
  basi diabaikan. Animasi login dikurangi nyata:
  aurora/partikel/sapuan mati, loop kilau/cahaya berhenti,
  tersisa gerakan masuk singkat + logo asli; pan gedung
  berhenti saat mengetik. Aturan bisnis tidak berubah.
- **Penulisan persuratan sesuai kaidah surat dinas (v2.43,
  Fayhsa: "Tulisnya sesuaikan surat dinas ya")**: istilah resmi
  di seluruh permukaan persuratan — Buku Register Surat
  Keluar/Surat Perintah, Penanggung Jawab (bukan PIC), konsep
  Surat Perintah (bukan draft sprint), pemberitahuan (bukan
  notifikasi), permohonan/terbitkan nomor, Tanggal Surat/
  Tanggal Pencatatan, Tujuan Surat, Contoh: (bukan cth:).
  **Jenis Surat** = Surat Perintah / Surat Keluar;
  **Klasifikasi** = kode + nama klasifikasi arsip (PK.07.01
  Penelitian Kemasyarakatan, KU keuangan, dst) — label tidak
  boleh menyebut klasifikasi sebagai jenis atau sebaliknya.
  Format nomor, urutan tanpa terlewat, dan fungsi tidak berubah.
  **Kode klasifikasi disesuaikan sumber resmi (v2.44, Fayhsa:
  "Kode klasifikasi dan jenisnya disesuaikan ya")**:
  db/ref-klasifikasi-surat.json diverifikasi baris demi baris
  terhadap PDF Lampiran II Permen Imipas 8/2026 — 387 kode
  (ekstrak lama 230 tidak lengkap: 159 kode hilang termasuk
  bidang SM/PS, 75 nama dikoreksi, kode salah KS.03.01/04.01/
  05.01/06.01 resmi KS.03/04/05/06). PK.07 grup Pembimbingan
  Kemasyarakatan: 07.01 Penelitian Kemasyarakatan, 07.02
  Pendampingan Klien + Keadilan Restoratif, 07.03 Pembimbingan
  Klien, 07.04 Pengawasan Klien, 07.05 Pertimbangan
  Pembimbingan Klien. Seed upgrade memperbarui nama/bidang/grup
  resmi di DB lama (label 'Litmas'/'Surat Perintah' pada
  PK.07.01 menjadi Penelitian Kemasyarakatan di kedua buku)
  tanpa menghidupkan pilihan nonaktif Admin, tanpa menghapus
  baris; kode salah sisa seed lama dinonaktifkan, kode buatan
  Admin tidak disentuh. Jenis Surat tetap Surat Perintah /
  Surat Keluar, terpisah dari Klasifikasi.
- **Tingkat keamanan Surat Keluar (v2.56, keputusan Fayhsa)**:
  huruf tingkat keamanan khusus Surat Keluar, dipilih operator:
  SR Sangat Rahasia, R Rahasia, T Terbatas, B Biasa. Format
  `WP.10.PAS.8/<SR|R|T|B>/<kode klasifikasi>/XXX/tahun`
  (contoh `WP.10.PAS.8/T/PK.07.01/1212/2026`). Bawaan T untuk
  klasifikasi klien/Litmas (PK.07.01 dst, kode PK.), B untuk
  klasifikasi lain; pilihan tampil di form Pencatatan Surat
  Keluar dan antrean permohonan nomor, tersimpan di catatan
  buku (`tingkat_keamanan`), pilihan tidak dikenal ditolak.
  Tingkat tidak memisahkan antrean urutan (tetap per
  klasifikasi+buku+tahun, tidak lompat/dobel), nomor lama yang
  sudah terbit tidak diubah. Surat Perintah tetap
  `WP.10.PAS.8/<kode>/XXX` tanpa huruf keamanan dan tanpa tahun.
- **Beranda PK tanpa Alur Proses Bisnis (v2.20)**: kartu
  "Alur Proses Bisnis — Pipeline Monitoring" tidak ditampilkan
  di dashboard user PK (peran persis `PK`, definisi dashboard
  existing; PK ber-fungsi tambahan tetap dashboard PK) —
  termasuk siluet skeleton-nya, tanpa lubang/kartu kosong, dan
  Beranda PK tidak memuat `/api/monitoring` untuk kartu itu.
  Peran lain (Kepala/Kasi/Kasubsi, Admin TU, Registrasi,
  Operator ber-peran non-PK) tetap melihatnya persis seperti
  sebelumnya; menu Monitoring tidak berubah untuk siapa pun.
- **Beranda PK tanpa Fungsi Saya (v2.21)**: kartu "Fungsi saya"
  (chip fungsi yang dipegang) tidak ditampilkan di dashboard
  user PK (peran persis `PK`, definisi sama v2.20; PK
  ber-fungsi tambahan tetap dashboard PK) — tidak dirender
  sama sekali, tanpa lubang/kartu kosong, skeleton Beranda
  tidak memuat siluetnya. Hanya tampilan Beranda: fungsi/hak
  PK (mis. Operator) tetap berlaku, `FUNGSI_SAYA` tetap dimuat,
  API/hak akses/menu Fungsi Tugas tidak berubah. Peran lain
  tetap melihat kartu itu persis seperti sebelumnya.
- Web Push petugas (v4.83, Fayhsa 31 Des 2026 01:52 WIB,
  video Nucho): HP petugas bunyi walau web ditutup, tanpa
  Play Store/APK/dependensi baru (VAPID + aes128gcm manual
  lib/web-push-v483.js, service worker public/sw.js tanpa
  cache data, manifest standalone untuk iPhone Layar
  Utama). Aktifkan/matikan per perangkat hanya lewat tombol
  Profil Saya (izin sesudah klik), khusus petugas login;
  klien/landing/kiosk tidak menerima. Pemicu awal: pesan
  chat anev baru ke pihak lain (penulis<->pemeriksa) +
  bukti wajib lapor kiosk menunggu validasi ke PK.
  Isi notifikasi SELALU umum tanpa nama/data klien/isi
  chat (lewat layanan push browser di luar PC); ketuk
  membuka Monalisa, sesi login yang memeriksa. Kunci VAPID
  env VAPID_PUBLIC_KEY/VAPID_PRIVATE_KEY atau dibuat sekali
  disimpan pengaturan (rahasia, backup DB rahasia);
  langganan mati 404/410 dibersihkan; gagal push tidak
  menggagalkan alur, WhatsApp tetap jalur cadangan.
  Test tools/test-v483.mjs.
- Efek animasi Mobile (v4.85, Fayhsa 31 Des 2026 02:32
  WIB, lanjutan v4.84): yang cocok saja — easing pegas
  satu rasa persis token web (EASE_STANDAR_V485 +
  EASE_PEGAS_V485, Muncul easing standar), angka
  bergulir per digit KartuAngka Beranda
  (AngkaBergulir, aria angka utuh), SaklarPegas
  menggantikan Switch biometrik (thumb meluncur,
  nyala emas + thumb navy centang emas, kontras
  terang/gelap), TombolSalin jadi centang nomor sprint
  Detail Tugas + daftar Surat Perintah (Clipboard
  bawaan react-native, tanpa dependensi baru), chevron
  section Langkah/Checkpoint berputar pegas + rincian
  Muncul. Aurora/kaca landing+kiosk saja; dnd kit
  tetap dilewati. Reduced-motion dihormati.
  Test tools/test-v485.mjs.
- Efek 9 library animasi native (v4.84, Fayhsa 31 Des 2026
  02:09 WIB, video Salah Prompt, urutan rekomendasi):
  Monalisa vanilla, TANPA library/dependensi baru, efek
  ditiru native. (1) Token easing satu sumber
  --ease-standar-v484 cubic-bezier(.22,1,.36,1) +
  --ease-pegas-v484 cubic-bezier(.34,1.56,.64,1) untuk
  masuk/modal/toast/gulir; Animate UI: tombol terasa
  ditekan, tab halus, checkbox custom centang membal
  (gelap: emas + centang navy, kontras dijaga).
  (2) NumberFlow odometer per digit kartu statistik
  data-count (animateCounters, aria-label angka utuh,
  reduced-motion angka langsung) + salin jadi centang
  (tombolSalinV484/salinTeksV484, clipboard + cadangan,
  gagal toast jujur) terpasang nomor Register Surat
  Perintah. (3) Pegas kipas aksi + hover kartu statistik.
  dnd kit dilewati (risiko urutan data resmi); Liquid
  Glass/React Bits/affectUI belum dipasang. Warna/tulisan/
  ikon efek wajib kontras terang+gelap (Fayhsa 02:11 WIB).
  Test tools/test-v484.mjs.
- Menu Anev Mobile (v4.82, Fayhsa 31 Des 2026 00:40 WIB):
  tab Anev Mobile antrean Ditugaskan ke Saya + Menunggu
  Pemeriksa (pool Muda/Madya) + Litmas Saya (penulis),
  klaim/terima, baca/unduh draft, chat + unggah/unduh
  lampiran, putusan Layak/Perlu Perbaikan berkonfirmasi;
  server /api/mobile/v1/anev/antrean|klaim|putusan memakai
  handler + gerbang yang sama persis web. Riwayat versi
  draft dipertahankan web+Mobile: dokumen awal tetap ada,
  revisi versi berikutnya, alur/detail dokumen terakhir
  saja, versi lama hanya riwayat lampiran chat anev.
  Test tools/test-v482.mjs.
- Anev hanya PK Muda/Madya (PK Pertama tidak, PK Utama dilewati,
  pejabat/Admin TU memantau baca-saja). Penulis memilih pemeriksa
  (semua PK boleh Anak+Dewasa; jenjang minimal sederajat; tidak
  memeriksa sendiri), pemeriksa mengklaim/menerima lalu
  memutuskan LAYAK/PERLU_PERBAIKAN — mutlak pemeriksa, tanpa
  override; revisi kembali ke anev yang sama. Riwayat + chat
  anev–PK permanen, hanya penulis + pemeriksa + pejabat berwenang.
- Sidang TPP: Operator TPP membuat jadwal, PK mendaftar Litmas
  lolos anev (risiko dipilih PK saat daftar sidang — sumber
  risiko klien satu-satunya; klien baru "Risiko Belum dinilai").
  Keputusan per peserta dicatat Operator/Admin sesudah jam
  sidang dari hasil manusia; penulis perkara tidak mencatat
  keputusan kliennya sendiri. Absensi Hadir (tanggapan + tanda
  tangan canvas) / Tidak Hadir (alasan). Pengiriman Srikandi
  aksi PK di Tugas Saya, bukan menu Sidang TPP.
- Menunggu finalisasi (Agenda + Beranda, satu definisi per
  peserta, v2.19): hanya peserta diputuskan yang Litmas-nya
  punya tugas tertaut (episode aktif) dan finalisasinya belum
  SELESAI. Historis pasif tanpa tugas tertaut dianggap selesai
  turunan — tidak diingatkan, tidak dihitung, tidak wajib
  finalisasi mundur, tanpa pintu upload baru di Sidang TPP.
  Item Agenda per peserta/klien dalam scope pengguna (PK hanya
  tugas miliknya; pejabat/Admin sesuai scope existing); klik PK
  pemilik tugas ke Tugas Saya, peran lain ke detail Sidang TPP
  baca-saja. Hitungan Beranda per peserta/laporan, tombol PK ke
  Tugas Saya, tombol pejabat ke Sidang.
- Profil Saya: user mengubah foto sendiri (crop drag/zoom);
  unggah/ganti foto klien memakai editor crop yang sama persis
  (satu komponen bukaEditorCropFoto, geser+zoom+pratinjau
  lingkaran, batal tidak menimpa, seret tidak menggeser modal —
  v2.19), hak foto klien existing tidak dilonggarkan (PK
  caseload/tugas Litmas/Pendampingan/Pembimbingan atau Bagian
  Registrasi/Admin TU, ditegakkan server);
  kontak, dan spesimen tanda tangan canvas transparan; nama/
  NIP/role/jabatan Admin TU. **Admin tanpa spesimen (v2.60,
  Fayhsa)**: bagian Spesimen Tanda Tangan tidak tampil di
  Profil Saya ADMIN_TU; peran lain tetap. **Label nama badge
  user (v2.60)**: nama user tampil di sebelah avatar kanan
  atas (topbar), terbaca, nama panjang elipsis + title nama
  utuh, layar sempit tetap tampil ringkas (tidak
  disembunyikan). Spesimen tertempel di posisi tanda
  tangan PK pada dokumen hasil Monalisa; absensi Sidang TPP
  tanpa canvas per sidang untuk yang sudah berspesimen.
  Canvas spesimen (dan seret crop foto) TIDAK BOLEH membuat
  halaman/modal ikut scroll saat digambar jari di HP (v2.18):
  touch-action:none inline + CSS + JS (tidak tergantung versi
  CSS ter-render), touchstart/touchmove preventDefault
  passive:false, pointer capture, scroll modal dikunci selama
  satu goresan, overscroll tidak merambat.
- **Verifikasi 2 Langkah pilihan Profil Saya (v2.79, Fayhsa:
  "Kasi pilihan aja di menu profil untuk verifikasi 2 langkah
  ya di monalisa")**: PILIHAN tiap pengguna di Profil Saya,
  tidak dipaksa peran mana pun (anjuran tampil untuk Admin TU/
  Kepala). Metode lokal tanpa layanan luar: kode aplikasi
  authenticator (TOTP HMAC-SHA1, lib/totp-v279.js + encoder QR
  lokal, tanpa dependensi baru) + 8 kode cadangan sekali pakai
  ter-hash tampil sekali saat aktivasi. Rahasia di tabel
  user_2fa database lokal, tampil sekali saat penyiapan (QR +
  kunci manual), sesudah aktif tidak pernah tampil lagi dan
  tidak masuk log/audit/chat. Aktivasi wajib satu kode benar;
  matikan wajib password + kode saat ini. Login tanpa 2FA
  persis seperti sebelumnya; ber-2FA sesudah password benar
  masuk sesi setengah jalan (tanpa userId, tidak bisa API apa
  pun, 5 menit) lalu kode 6 digit/kode cadangan di kartu login
  yang sama; kode tidak bisa dipakai ulang (counter terakhir),
  5 kode salah = kunci 5 menit. Admin TU bisa reset 2FA
  pengguna lain (Manajemen User, audit tanpa rahasia) —
  sesudahnya login password saja + aktivasi ulang sendiri.
  Kepala Bapas bisa mereset 2FA KHUSUS akun Admin TU yang
  terkunci (v3.01, Fayhsa: "kepala aja deh"; tombol hanya di
  baris Admin TU ber-2FA aktif) tanpa ikut bisa mengelola
  user/hak akses lain; user lain tetap direset Admin TU.
  Reset 2FA diri sendiri lewat Manajemen User ditolak untuk
  semua peran (matikan sendiri lewat Profil Saya wajib
  password + kode; Admin TU terkunci direset Kepala, Kepala
  terkunci direset Admin TU). Idle timeout 4 jam (v3.89, keputusan Fayhsa 28 Des 2026).
- Navigasi Back/Forward + alamat per menu, peran ditegakkan
  server, sesi idle 4 jam berakhir memaksa login ulang (v3.89),
  cache tidak menyimpan data sensitif sesudah logout. Klik menu
  mulai dari atas; kembali dari detail memulihkan scroll daftar.

## Sprint, WhatsApp, dokumen

- **Surat Perintah PDF langsung satu mesin generik (v3.78,
  Fayhsa 25 Des 2026 17:49-17:50 WIB)**: tanggal pelaksanaan
  + nomor sprint ditentukan di Monalisa, dokumen generate
  langsung PDF berkop tanpa backend Google Docs. Jenis:
  Litmas, Pendampingan, Pengawasan, Limpah Litmas, Lainnya,
  dan klien anak (Litmas Anak, Pendampingan Anak, Diversi,
  Sidang Pengadilan Anak, Limpah Anak) — satu definisi jenis
  lib/pdf-surat-perintah-v378.js (klasifikasi arsip +
  redaksi bawaan Menimbang/Dasar/Untuk), Fayhsa menentukan
  isi sprint di form Buku Surat Perintah web/mobile
  (jenis, menimbang, dasar, untuk, tanggal pelaksanaan,
  tempat; tersimpan di buku_surat_perintah), nomor atomik
  existing per klasifikasi, memerintahkan PK jenjang
  lengkap, satu halaman A4 font menyesuaikan, logo tanda
  tangan elektronik Kepala + placeholder ${ttd_pengirim}
  di tengah, Kepala sekarang, footer tidak dicetak.
  Sprint memilih tugas yang ditugaskan ke PK itu (picker
  tugas caseload sendiri Litmas/Pendampingan/Pengawasan/
  Limpah/Anak, data form terisi dari tugas, tugas_id
  tersimpan, server menolak tugas PK lain); tugas
  pembimbingan klien dikecualikan, tidak pakai sprint ini.
  Belum ada penugasan belum bisa buat Surat Perintah dan
  ambil nomornya: gerbang server web+mobile menolak tanpa
  tugas tertaut ditugaskan ke PK itu, nomor tidak terbakar.
  Ada penugasan, PK menentukan tanggal pelaksanaan di form
  sprint untuk catatan pelaksanaan: tersimpan, tampil di
  Buku Surat Perintah web+mobile, masuk PDF. Di menu
  Tugas Saya ada tombol Perencanaan & Surat Perintah per
  tugas web+mobile (form tanggal pelaksanaan + jenis +
  isi, generate PDF langsung), tidak perlu Google backend
  pelaksanaan.
  Cetak hanya nomor atas nama sendiri (web pratinjau +
  Unduh PDF, mobile unduh PDF token). Jalur draft Google
  Docs penunjukan lama tidak dihapus. Isi Pendampingan/
  Pengawasan disesuaikan jenisnya dan indentasi penomoran
  Menimbang/Dasar/Untuk rapi hanging indent semua jenis
  (Fayhsa 25 Des 2026 18:07 WIB). Ambil nomor saja selain
  PK (Fayhsa 18:02 WIB): pegawai selain PK mengambil nomor
  Surat Perintah tanpa generate PDF, pencatatan Buku Surat
  Perintah wajib lengkap diisi pengguna itu (klasifikasi,
  perihal, deskripsi kegiatan, tanggal pelaksanaan, tempat,
  atas nama/unit peminta), urutan atomik sama, batal tetap
  tercatat tidak dipakai ulang, tanpa tautan tugas klien,
  tombol Cetak tidak tampil dan endpoint cetak menolak
  jujur. PK juga dibuka ambil nomor saja untuk yang tidak
  ada tugas (v3.79, Fayhsa 25 Des 2026 18:55 WIB): di menu
  Surat Perintah web+mobile PK memilih cara — dari tugas
  yang ditugaskan menghasilkan Surat Perintah ber-PDF,
  atau Ambil Nomor Saja (cara NOMOR_SAJA eksplisit) mengisi
  perihal, deskripsi, tanggal pelaksanaan, tempat, atas
  nama/unit peminta, tercatat di Buku Surat Perintah
  tanpa PDF dan tanpa tautan tugas. Gerbang penugasan
  hanya untuk sprint ber-PDF; tanpa cara nomor saja dan
  tanpa tugas tetap ditolak, nomor tidak terbakar.
- Klien 360 3D interaktif di Profil Klien Monalisa
  Mobile (v3.80, Fayhsa 25 Des 2026 19:30-20:35 WIB):
  foto klien di tengah bola orbit, enam simpul penting
  saja (Status & Proses, Penjamin, Perkara & Layanan,
  Wajib Lapor, PK, Dokumen), status + langkah berikutnya
  besar langsung terbaca, seret memutar 360 derajat,
  klik simpul detail ringkas, tema warna font mengikuti
  gaya mobile navy-emas terang-gelap Plus Jakarta Sans.
  Data JSON ringkas klien_360 dari server caseload PK
  penanya, tanpa alamat lengkap/NIK/isi dokumen.
- Landing ELBAR NET + coretan + Lottie (v3.81,
  Fayhsa 25 Des 2026 20:37 WIB dari preview):
  hero SATU efek saja NET titik-garis canvas lokal
  navy-emas (pengganti partikel + cahaya kursor,
  tanpa Three.js/Vanta berat, tanpa CDN, berhenti
  di luar layar, titik lebih sedikit di HP),
  coretan tangan kata penting judul (kembali,
  terbuka) tergambar sekali saat muncul, satu
  animasi Lottie cincin emas + centang loop pelan
  di Layanan (player lokal vendor/lottie_light.min.js
  dimuat malas saat Layanan mendekat, berhenti di
  luar layar, ikut allowlist Host publik). Terang
  bawaan + gelap pilihan, warna NET/coretan/centang
  ikut tema, reduced-motion dihormati. Isi CMS,
  menu Login Petugas, statistik agregat mati tidak
  berubah. Marquee nilai + kecamatan di bawah
  hero/peta dihilangkan (Fayhsa 25 Des 2026
  20:39 WIB).
- Landing ELBAR lengkap + peta berjalan (v3.82,
  Fayhsa 25 Des 2026 20:46-20:48 WIB): foto
  pejabat Unit Kerja, foto pelatihan/kegiatan,
  infografis keberhasilan (donut bekerja vs
  berwirausaha + total + sektor terbanyak),
  statistik, feed Kabar Pemasyarakatan, mitra,
  dan kontak semua tampil dari API publik;
  render per bagian terisolasi (satu bagian gagal
  tidak mengosongkan bagian lain), placeholder
  memuat, foto gagal jatuh ke inisial/gradasi,
  reveal tidak boleh menyembunyikan isi. Sebab
  kosong v3.81: fungsi angkaBerjalan hilang
  sehingga render berhenti sebelum berita/foto/
  infografis/kontak. Peta 8 kecamatan berjalan
  sendiri bergilir menyorot + panel info wilayah/
  layanan/kontak, ketuk menjeda; angka agregat
  hanya bila saklar statistik Admin TU menyala
  (API tampil_angka), selain itu tanpa angka.
  Terang bawaan + gelap pilihan, responsive ringan.
- Modul status + kalender kerja satu sumber (v3.85,
  Matt Pocock nomor 2 tahap 1, Fayhsa 27 Des 2026
  12:33 WIB "Kerjain aja"): `lib/status-kalender.js`
  murni tanpa dependensi adalah pemilik label/partisi
  keaktifan, daftar program pasca/ajudikasi/
  pembimbingan/jalur + kode noreg, dan seluruh
  hitungan hari kerja (tambah, sisa, geser wajib
  lapor maju, H-7 dimajukan, hari kerja berikutnya).
  Berkas yang sama dipakai server (require), browser
  (disajikan server lewat /hari-libur-skb.js bersama
  daftar libur SKB, cap aset dari isi modul + JSON),
  dan Mona (tahun tercatat wajib: di luar tabel SKB
  jujur belum bisa memastikan; deadline server tahun
  luar tabel tetap Sabtu/Minggu saja). Predikat SQL
  status tetap di server demi index DB, membaca
  konstanta + partisi modul; aturan status/deadline
  tidak berubah, tanggal tidak sah jujur null (browser
  ''), tenggat tersimpan tidak dihitung ulang.
  Tahap berikut hanya saat menyentuh alur terkait,
  bukan bongkar total. Test tools/test-v385.mjs.
- Assign Layanan lampiran pertama tahap 1 (v3.86,
  Fayhsa 27 Des 2026 17.37 WIB "Tidak bisa simpan
  sampai lengkap"): assign tidak disimpan/ditugaskan
  sampai lampiran wajib kelompok layanannya lengkap
  (matriks `lib/assign-layanan-lampiran.js`: Litmas
  Anak surat permintaan APH/pengadilan, Litmas Pasca
  surat usulan Lapas/Rutan/LPKA, Pembimbingan SK
  reintegrasi/penetapan, Pendampingan surat
  permintaan, Kerja Sosial/Pengawasan putusan hakim,
  After Care SK Kepala Bapas), tanpa antrean setengah
  jadi dari Assign Layanan. Gerbang server assign +
  wizard-atomik menolak lampiran kurang/kelompok lain
  menyebut lampirannya sebelum episode/Litmas/tugas
  ditulis; unggahan baru mencatat
  `dokumen.kelompok_lampiran`, generik pra-v3.86 belum
  tertaut diterima sekali, historis tidak dikunci.
  Klien/penjamin baru tetap per tab, lama+lama atomik.
  UI lampiran berlabel kelompok sesudah jenis layanan
  sebelum perkara/program; field disaring per
  kelompok, tersembunyi tidak dikirim, 2/3 manual.
  Prinsip Fayhsa 27 Des 2026 17.40 WIB: "Kewajiban
  kasubsie atau operator register harus tuntas
  dikerjakan dan lengkap" — kelengkapan registrasi
  kewajiban Kasubsi Registrasi/operator register
  sampai tuntas, tidak dilempar setengah jadi ke
  PK/menu berikutnya; pesan kekurangan menyebut
  lampiran yang kurang dan berhenti di Registrasi.
  Gerbang menu Pengawasan tersendiri paket berikut.
  Test tools/test-v386.mjs.
- Pembimbingan Latihan Kerja Anak (v3.88, case
  Fayhsa 28 Des 2026): layanan Pasca-Ajudikasi program
  `LATIHAN_KERJA` khusus Anak (Dewasa ditolak server),
  pelatihan kerja pengganti denda UU SPPA
  71(1)c/71(3)/78 lama 3–12 bulan dihitung sejak
  diregistrasikan di Bapas (keputusan Fayhsa; tanggal
  selesai turunan server registrasi + lama, tampil UI,
  tidak diinput manual). Lampiran wajib kelompok
  `latihan_kerja_anak` (putusan pengadilan pidana
  pelatihan kerja) gerbang v3.86 utuh termasuk Ubah
  Assign berpindah kelompok; dasar hukum registrasi
  Putusan Hakim dari field assign (nomor/tanggal/
  pengadilan/pasal), bukan SK reintegrasi. Field:
  pengadilan, lama, tempat pelaksanaan (bawaan nama
  instansi config, bisa mitra/BLK), bidang
  keterampilan, tanggal registrasi/mulai (bawaan hari
  assign, bisa dikoreksi Registrasi). Status satu
  sumber lib/status-kalender.js: episode latihan
  terdaftar masa belum berakhir = Aktif Bimbingan
  label "Aktif Bimbingan — Latihan Kerja" Profil/
  Daftar/Beranda/Mona, tidak tertelan Bebas Murni
  walau penjara selesai; H-7 dari tgl_akhir; sesudah
  selesai + Akhiri Pembimbingan = Berakhir — Arsip
  (pengakhiran terlambat tetap satu pintu). Sesi/
  absensi/progres/tidak hadir/evaluasi akhir catatan
  jenis baru di catatan_bimbingan, dicatat Profil tab
  Jadwal & Bimbingan, terpisah rantai wajib lapor;
  tanpa menu baru, tanpa Sidang TPP. Tugas PK lahir
  penunjukan biasa dan bisa dipilih Surat Perintah
  (jenis generik Lainnya). Test tools/test-v388.mjs.
- Landing panel kecamatan + toggle tema + dedupe
  (v3.87, Fayhsa 27 Des 2026 17.43-17.44 WIB; rincian
  kelurahan dibatalkan Fayhsa 18.06 WIB demi keamanan
  angka kecil): panel peta hero hanya info klien Aktif
  Bimbingan per kecamatan terpilih (agregat API publik
  hanya bila saklar statistik Admin TU menyala; mati
  tanpa angka; API tidak mengirim rincian kelurahan
  sama sekali; tanpa identitas klien), daftar layanan
  dan baris kontak di panel peta dihapus. Toggle tema di luar daftar
  menu selalu terlihat desktop+HP (aria-pressed,
  bawaan terang, pilihan tersimpan), Login Petugas
  tetap butir ujung menu. Info landing tidak dobel
  antar-bagian: layanan hanya bagian Layanan, kontak
  hanya Hubungi Kami, wilayah/jumlah klien hanya
  peta/statistik. CMS/SEO v3.84 tidak berubah.
  Test tools/test-v387.mjs.
- SEO landing ELBAR (v3.84, Fayhsa 27 Des 2026
  08:41 WIB "Naikkan ratingnya ya"): canonical
  https://elbar.my.id/, robots index-follow, Open
  Graph/Twitter berlogo ELBAR, favicon, data
  terstruktur GovernmentOrganization, noscript
  ringkasan+kontak; /robots.txt + /sitemap.xml host
  publik terbaca mesin pencari (API dilarang), host
  petugas Disallow semua + sitemap 404. Isi CMS/
  tampilan/Login Petugas tidak berubah.
- Monitoring Progres Litmas menu tersendiri (v3.83,
  Fayhsa 25 Des 2026 21:40-21:41 WIB): menu sendiri
  web (Litmas & Sidang) + pintu Beranda mobile,
  tidak dikaitkan ke Profil Klien. Pipeline 9 tahap
  usulan, registrasi, pelaksanaan, draft, anev,
  antrean/Sidang TPP, Srikandi, selesai — angka satu
  sumber pipeline Beranda/Monitoring (baris alur
  bertugas + pemetaan + selesai bulan ini sama).
  Bawaan berjalan SEMUA tahun belum selesai: Litmas
  2026 belum selesai tetap masuk monitoring sampai
  selesai; filter tahun/jenis/PK/tahap (+ macet,
  cari) tersedia. Per Litmas: PK, tenggat, sisa
  hari, umur tahap, tahap macet + alasannya (lewat
  tenggat, anev belum ditugaskan >3 hari, antrean
  TPP >7 hari, perlu perbaikan >7 hari, diam di
  tahap >7 hari). Hak akses server: PK caseload
  sendiri, Kasi/Kasubsi seksinya Anak/Dewasa,
  Kepala/Admin TU seluruh Bapas; modul matriks
  monitoring-litmas semua peran lihat. Tabel manis
  navy-emas terang/gelap responsive web, kartu
  mobile gaya aplikasi. Auto update (21:44 WIB):
  status turunan aktivitas terintegrasi proses —
  action user (bukti/draft/anev/TPP/Srikandi)
  langsung mengubah tahap turunan server; layar
  web+mobile menyegarkan berkala 30 detik tanpa
  muat ulang (filter/posisi gulir dipertahankan,
  berhenti saat menu ditinggalkan/tab sembunyi),
  cap waktu terbaru tampil. Peran selain PK jelas
  dari awal sampai selesai (21:45 WIB): tiap baris
  penanggung jawab tahap sekarang + berikutnya
  (Registrasi/Kasubsi Registrasi seksi, PK, anev
  pemeriksa bernama, Operator TPP, Kepala/Kasi
  memimpin Sidang TPP, Operator umum,
  PK Srikandi) + rantai peran di layar; pengawasan
  Kasubsi/Kasi/Kepala. Surat keluar di monitoring:
  sesudah Sidang TPP sebelum Srikandi tahap nomor
  surat keluar operator umum — status
  BELUM_DIMINTA/MENUNGGU_OPERATOR/SUDAH_ADA +
  nomornya dari buku_surat_keluar/
  permintaan_nomor_surat tertaut Litmas; FINALISASI
  tanpa nomor penanggungnya operator umum,
  bernomor PK upload Srikandi.
- Penunjukan PK menerbitkan sprint (Surat Perintah) draft +
  tepat SATU WhatsApp berisi notif + link draft Google Docs
  (backend Apps Script Fayhsa; template 15 placeholder final,
  jabatan PK jenjang lengkap, nomor sprint tanpa tahun urutan
  dikosongkan isi tangan). Pengingat hanya saat penunjukan PK,
  tidak saat assign layanan. Backend gagal/email kosong:
  WhatsApp tetap terkirim tanpa link, penunjukan tidak gagal.
  Token Fonnte server-side, tampil tersamar, hanya Admin TU
  mengelola; Kepala melihat status/log. Penyedia WhatsApp
  pilihan Admin TU (v3.91, Fayhsa 28 Des 2026): Fonnte bawaan
  atau Gateway Sendiri (alamat + kunci API server-side tampil
  tersamar, Uji Koneksi + pesan uji mengikuti pilihan); gagal
  gateway tercatat jujur, tidak berpindah sendiri ke Fonnte.
  Cadangan otomatis ke Gateway lokal (saklar Admin TU, bawaan
  menyala bila gateway terkonfigurasi): pilihan Fonnte terputus/
  gagal koneksi sebelum terkirim pindah sekali ke Gateway,
  log+audit penyedia aktual/alasan, kartu Admin badge sedang
  cadangan, anti dobel (diterima Fonnte tidak dikirim ulang),
  Fonnte pulih kembali Fonnte, saklar mati gagal jujur.
- Pengingat H-7 pengakhiran yang jatuh akhir pekan/libur/cuti
  bersama dimajukan ke hari kerja sebelumnya, sama di Profil
  360/Agenda/Beranda.
- **Jadwal wajib lapor berikutnya dari terakhir tercatat
  (v2.24) + geser hari kerja berikutnya (v2.23)**: berikutnya =
  tanggal kehadiran wajib lapor tercatat terakhir (status Hadir)
  + 1 bulan, bulan sesudahnya berantai dari tanggal itu; belum
  ada Hadir tercatat = berjangkar tanggal register bisnis klien
  berpresisi hari (definisi v1.96: tgl_daftar → tgl_terima →
  registrasi/Litmas/Pendampingan terawal; bulan nomor register
  saja tidak jadi jangkar, tanggal impor/`created_at` tidak
  pernah dipakai); register pun kosong = jangkar lama
  `tgl_mulai`. Tanggal turunan yang jatuh Sabtu/Minggu/libur
  nasional/cuti bersama digeser MAJU berantai ke hari kerja
  berikutnya (tabel SKB satu sumber, helper hari kerja
  existing) — beda arah dari H-7 di atas, deadline Litmas tidak
  berubah. Satu definisi kejadian untuk semua permukaan
  (Agenda & Pengingat, Beranda/Jadwal hari ini + hitungan,
  Pembimbingan, Profil 360, wajib lapor berikutnya/modal,
  Kartu Pembimbingan/Orientasi cetak, hitungan/belum tercatat);
  keterangan menyebut dasarnya (tercatat/register/mulai) +
  tanggal asli yang digeser. Identitas kejadian = bulan tanggal
  asli rantai walau geseran menyeberang bulan (dedupe/tercatat
  per bulan asli, tautan hasil tersimpan tanggal asli, dasar
  bulan berikutnya tidak ikut bergeser); kejadian sebelum
  `tgl_mulai` tidak dilahirkan. Berikutnya dasar tercatat yang
  sudah lewat dan belum tertutup tetap jatuh tempo (tidak
  dilompati). Tanggal manual/tercatat kehadiran tidak diubah
  dan tidak digeser. Bila hari kerja berikutnya baru jatuh
  sesudah `tgl_akhir`, kejadian itu tidak dijadwalkan (tidak ada
  wajib lapor sesudah masa berakhir, tidak dimundurkan).
- **Pengingat WhatsApp wajib lapor (v2.24)**: satu pintu aksi di
  Profil 360 tab Jadwal & Bimbingan; kirim ke nomor HP klien
  atau penjamin aktif dengan kalimat berbeda penerima (penjamin
  disapa + diminta mengingatkan/mendampingi klien yang
  dijamin), isi nama klien + tanggal berikutnya + tempat Bapas
  (config instansi) + nama PK penanggung jawab, lewat Fonnte
  existing server-side (token tersamar hanya Admin TU). Nomor
  klien kosong diisi di modal yang sama lewat jalur nomor HP
  existing (riwayat nomor lama tersimpan) lalu dikirim; nomor
  penjamin kosong/penjamin belum ada dijawab jujur + diarahkan
  ke pintu penjamin existing (Bagian Registrasi), nomor tidak
  dikarang. Gerbang server sama update nomor HP: PK penanggung
  jawab klien Aktif Bimbingan atau Bagian Registrasi/Admin TU;
  Kepala baca-saja, PK lain 403. Gagal kirim dilaporkan jujur
  (tidak pura-pura terkirim); tercatat di log pengingat +
  aktivitas + audit tanpa nomor HP (nomor klien/penjamin tidak
  disimpan di log, kirim ulang dari Profil 360).
- **Nomor HP penjamin aktif kelihatan di Profil 360 (v2.24,
  satu pintu seksi Penjamin sejak v2.90)**:
  seksi Penjamin dan cetak laporan membaca satu
  sumber penjamin aktif (tertaut Litmas lama tidak menutupi
  yang aktif; data sebagian Litmas hanya cadangan bila belum
  ada penjamin aktif). Nomor kosong tampil jujur "Belum ada
  nomor" + jalan isi lewat Ubah Penjamin existing (Bagian
  Registrasi/Admin TU); yang lain diarahkan meminta Bagian
  Registrasi. Hak baca mengikuti saringan profil server
  existing (PK caseload sendiri + pejabat berwenang; PK lain
  tetap tidak bisa membuka profil), tidak dilonggarkan.
- **PK Penanggung Jawab selalu tampil di Profil 360 (v2.55;
  sejak v2.89 di grid keterangan kunci kepala profil, kartu
  dobel Ringkasan dibuang v2.90)**: nama PK efektif (klien/
  tugas/Litmas/alur/kedudukan, definisi existing) + jenjang
  lengkap satu sumber labelJabatanPK tampil sekali di kepala
  profil; belum ada PK = "Belum ada PK tercatat", tidak
  dikarang. Kartu Identitas/Perkara sejajar satu ritme,
  label-nilai konsisten, teks panjang membungkus wajar tanpa
  patah di tengah nomor/alamat, HP sempit satu kolom,
  gelap/terang token tema. Hak akses profil tidak berubah.
- **Ringkasan Profil 360 rapih user friendly (v2.24)**:
  section kartu sejajar (Identitas, Perkara, Program &
  Pembimbingan berisi masa pengawasan saja sejak v2.90,
  Catatan) dengan ikon inline
  SVG + aksen warna secukupnya per section, spacing satu
  ritme, HP satu kolom, gelap/terang sama rapihnya, brand
  navy + emas. Hanya presentasi: data/API, label status
  turunan, dan hak akses tidak berubah; Program/Periode hanya
  Aktif Bimbingan dan section tahap yang tidak berlaku tidak
  dirender. Tanpa library/CDN baru.
- **Profil Klien 360 user friendly & professional (v2.89,
  Fayhsa 22 Des 2026: dirapikan lagi dibuat bagus, layout foto/
  nama/keterangan menarik dan menonjol, garis antar bagian/
  tabel/tab/tombol, warna/font/ikon konsisten, responsif)**:
  kepala profil beraksen navy-emas dengan foto besar berbingkai
  emas (crop + fallback inisial existing), nama besar jelas,
  badge status/risiko/periode, dan grid keterangan kunci (No
  Registrasi, Kategori, PK Penanggung Jawab + jabatan, Layanan
  Berjalan dari kedudukan aktif/program existing); aksi utama
  sejajar mudah diketuk; alur proses dalam panel berbingkai.
  Tab semua permukaan profil (Ringkasan/Litmas/Pendampingan/
  Jadwal/Asesmen/Dokumen/Timeline) berwadah pill berikon seragam
  + hitungan, tab aktif navy beraksen emas. Isi tab satu ritme:
  judul berpisah garis, baris daftar berhover lembut, kartu
  Ringkasan label-nilai bergaris halus, tabel (termasuk hasil
  asesmen + penjamin) header jelas menempel, garis konsisten,
  baris selang-seling lembut, gulir mendatar di HP. Seluruh gaya
  dilingkupi kelas .p360-* di akhir style.css supaya layar lain
  tidak berubah; navy-emas + token tema, gelap/terang per
  perangkat, cetak terang, HP satu kolom tombol besar, tablet/
  desktop kartu sejajar. Hanya presentasi: data/API, label
  status turunan, hak akses, alur, dan login/loading sama persis;
  tanpa library/efek berat baru.
- **Tanpa info dobel di Profil Klien 360 (v2.90, Fayhsa:
  "Jangan ada info yang double ya")**: tiap info tampil sekali
  per tampilan di tempat paling tepat — kepala profil untuk
  identitas + status ringkas (nama, badge residivis/status/
  risiko/periode, grid No Registrasi/Kategori/PK Penanggung
  Jawab/Layanan Berjalan), kartu/tab untuk rincian. Yang
  dibuang: eyebrow dobel judul halaman, baris Residivis kartu
  Identitas (badge kepala), kartu PK Penanggung Jawab +
  kartu Penjamin ringkas di grid Ringkasan (penjamin satu
  pintu section Penjamin, termasuk data sebagian Litmas +
  pernyataan diterima), isi kartu Program yang mengulang
  program/periode/PK/risiko kepala (tinggal masa pengawasan),
  tahapan pidana + tahap bimbingan kartu Tahapan (ada di
  Riwayat Kedudukan per episode + section Tahap Bimbingan;
  kartu tinggal Catatan), periode + risiko section Tahap
  Bimbingan, badge ganda + no. SK berulang + notice residivis
  ganda di Riwayat Kedudukan, label Berakhir-Arsip berulang
  di notice, "Langkah saat ini" dobel langkah aktif stepper,
  tombol + Tambah Jadwal dobel di keadaan kosong tab Jadwal.
  Konteks antar-tab (kepala tetap saat pindah tab, PK/periode
  per episode/tugas/asesmen) bukan dobel dan tetap. Tidak ada
  info yang hilang; data/API/hak akses/login tidak berubah.
- **Foto klien kanan beroval gradasi di Profil 360 (v2.91,
  gradasi ovalnya DIHAPUS v2.94 — lihat di bawah;
  Fayhsa 22 Des 2026 19:36 WIB: foto sebelah kanan saja, ruang
  kosong untuk foto lebih besar, gradasi setengah lingkaran
  berbentuk oval berisi foto, bayangan menggelap kanan bawah
  lingkaran)**: kepala Profil 360 identitas kiri (nama, badge,
  grid keterangan kunci 2x2, aksi utama sebaris di bawahnya),
  foto klien besar 152x184px desktop di kanan di dalam oval
  gradasi navy-emas (.p360-foto-oval) berbingkai emas mengikuti
  bentuk oval, bayangan lembut + penggelapan kanan bawah oval;
  tombol Ganti/Hapus Foto di bawah oval. Crop geser-zoom,
  pratinjau klik, fallback inisial, badge/grid/aksi/panel alur/
  tujuh tab dan aturan info sekali v2.90 utuh. Tablet/HP foto
  mengecil bertahap, HP foto tetap kanan menumpuk rapi di bawah
  identitas, tombol mudah diketuk, gelap/terang sama bagusnya,
  cetak terang tanpa bayangan. CSS saja di akhir style.css,
  tanpa library/efek berat; data/API/hak akses/login tidak
  berubah.
- **Bingkai foto ID card + mobile sama desktop + tombol foto
  sesudah klik (v2.92, Fayhsa 22 Des 2026 20:02 WIB: model
  bingkai foto referensi ID card dibuat menarik disesuaikan
  Monalisa, tanpa embel-embel hanya bingkai dan foto; mobile
  foto tidak di bawah tombol cetak, posisinya seperti desktop;
  tombol Hapus dan Ganti Foto hanya sesudah foto diklik)**:
  menggantikan bingkai oval + tombol permanen v2.91. Foto
  klien bulat besar 168px desktop di kanan dalam cincin tebal
  gradasi navy-emas (.p360-foto-bingkai), bayangan halus
  kanan bawah, bersih tanpa dekorasi lain (lengkung oval
  gradasi menyapu dari atas ala ID card yang semula ada
  DIHAPUS v2.95 — lihat di bawah); fallback inisial dalam bingkai sama, crop geser-zoom
  existing tetap. Kepala profil tanpa tombol foto permanen:
  klik foto membuka tampilan foto (pratinjau existing
  diperluas; belum ada foto = inisial + keterangan jujur) dan
  di dalamnya tombol Ganti/Unggah Foto + Hapus Foto hanya
  untuk yang berhak (boleh_upload_foto server), yang tidak
  berhak hanya pratinjau. Mobile <=640px posisi sama seperti
  desktop: foto kanan sejajar identitas (kembali/nama/status
  di kiri, foto diperkecil bertahap 104px/88px), grid
  keterangan + tombol aksi melebar di bawahnya. Gelap/terang
  sama bagusnya, cetak terang berbingkai emas tanpa bayangan.
  Data/API/hak akses/login tidak berubah.
- **Background foto klien otomatis gradasi Monalisa (v2.93,
  Fayhsa 22 Des 2026: "gradasi warna sesuai monalisa aja")**:
  sesudah crop geser-zoom, background foto klien dihilangkan
  otomatis LOKAL di server (model MODNet offline folder
  model/modnet.onnx + onnxruntime-web optionalDependencies;
  foto tidak pernah ke layanan luar) diganti gradasi
  navy-emas Monalisa, pratinjau banding asli vs hasil dipilih
  pemakai ("Pakai hasil ini"/"Pakai foto asli"/Kembali),
  yang dipilih tersimpan satu sumber lewat endpoint foto
  existing (kompresi v2.59 tetap). Semua pintu foto klien
  (Profil 360, tab Asesmen) + Asesmen Manual (sejak v3.02
  klik kotak foto seperti Profil Klien, hanya PK) tersapu; foto profil pegawai tetap asli. Model/
  paket belum terpasang di PC = jujur belum-aktif, foto asli
  langsung tersimpan; gagal/tidak terdeteksi jujur tampil,
  foto asli tetap bisa disimpan. Foto lama tidak diubah
  massal.
- **Login ringan + gradasi oval dihapus (v2.94, Fayhsa
  22 Des 2026 20:24 WIB: "Di versi 292 loginnya berat benr
  deh terus gradasi bentuk oval dihilangin aja")**: beban
  layar login diringankan terukur tanpa mengubah paten
  login/loading — PNG tertanam logo-mark/logo-mark-light/
  favicon/logo diperkecil 787x927 -> lebar 256 (88 KB ->
  +-5 KB per berkas, gambar logo asli sama, tampil maks
  56px), preload hanya logo putih layar login (logo
  sidebar/overlay tidak lagi berebut bandwidth form),
  script vendor/config/hari-libur/app.js defer (urutan
  tetap, form cat pertama tidak menunggu parse 1,2 MB
  app.js), foto gedung decoding async, pan gedung digambar
  maks +-30fps (paten v2.49) dan hanya layar auth yang
  terlihat. Total muatan login +-819 KB -> +-627 KB gzip.
  Kutipan PASTI, form sekali <1,2 dtk, tombol Masuk diam,
  gedung pan + berhenti sesaat saat mengetik, transisi satu
  kurva, sesi/2FA/login Username-NIP tidak berubah. Blok
  gradasi oval v2.91 dihapus bersih dari style.css +
  komentar sisa app.js (kelasnya sudah tidak dipakai markup
  sejak v2.92); layout kepala Profil 360 (identitas kiri,
  foto kanan, grid keterangan, aksi sebaris, mobile sama
  desktop), bingkai ID card v2.92, dan gradasi background
  foto v2.93 tetap. Data/API/hak akses tidak berubah.
- **Lengkung oval di atas foto dihapus (v2.95, Fayhsa
  22 Des 2026 21:15 WIB: "Tuh diatas fotonya masih ada
  ovalnya sih" + screenshot HP)**: koreksi v2.94 — oval yang
  dimaksud Fayhsa sejak "gradasi bentuk oval dihilangin aja"
  adalah lengkung/sapu gradasi oval navy-emas di atas foto
  klien (pseudo-element ::before bingkai ID card v2.92),
  bukan blok oval v2.91 yang sudah tidak dipakai markup.
  Lengkung itu dihapus seluruhnya (kepala Profil 360 desktop
  + HP, modal inisial/pratinjau foto, gelap/terang, cetak)
  dan ruang padding pembungkus foto yang semula menampung
  lengkung dirampingkan; yang tinggal bersih hanya bingkai
  cincin tebal navy-emas mengelilingi foto bulat + foto,
  tanpa embel-embel. Foto kanan sejajar identitas di HP,
  klik foto tombol Ganti/Hapus di pratinjau, background foto
  gradasi v2.93, login ringan v2.94, info sekali v2.90
  tetap. Data/API/hak akses tidak berubah.
- **Hapus background foto diperbaiki di Windows (v2.96,
  Fayhsa 22 Des 2026 21:21 WIB: "Background gagal
  dihilangkan. Foto asli tetap bisa disimpan.")**:
  penyebab terbukti reproduksi di PC — ort.env.wasm.wasmPaths
  diisi path Windows mentah (D:\\...) ditafsir loader ESM
  Node sebagai URL berprotokol 'd:' sehingga backend WASM
  gagal dimuat (ERR_UNSUPPORTED_ESM_URL_SCHEME) saat
  InferenceSession.create; di Linux path mentah kebetulan
  jalan sehingga uji lokal lolos. Perbaikan: wasmPaths
  bentuk URL file:// (pathToFileURL), model dibaca sebagai
  Buffer bukan path string, kegagalan dicatat stack penuh
  di log server. Model/paket di PC sudah lengkap (modnet
  25.888.640 byte, onnxruntime-web 1.31.1, Node v24.6.0);
  log NSSM kedua service belum menulis stdout/stderr ke
  berkas (tanpa AppStdout/AppStderr) — error console hilang,
  perlu dikonfigurasi terpisah atas kata Fayhsa. Alur
  banding/pilihan simpan v2.93 dan pesan jujur
  belum-aktif/tidak-terdeteksi/gagal tidak berubah.
- **Stamp logo Monalisa transparan di hasil proses foto
  (v2.97, Fayhsa 22 Des 2026 21:38 WIB: "setelah foto di
  proses kasi stamp gitu atau bayangan logo monalisa yang
  transparant tapi foto masih tampak jelas ya")**: foto klien
  hasil hapus background bergradasi navy-emas (v2.93) diberi
  bayangan logo Monalisa asli (public/logo-mark-putih.svg,
  aset asli tidak digambar ulang) besar di tengah DI BELAKANG
  orang di atas gradasi — lebar 72% sisi terpendek foto,
  kepekatan alpha 16%, agak ke atas di belakang kepala/bahu —
  jadi wajah dan foto tidak tertutup sama sekali dan tetap
  tampak jelas, bayangan logo terbaca di latar sekeliling
  orang (termasuk ukuran kecil Profil 360 dan cetak dokumen
  asesmen/kartu/orientasi, satu sumber foto yang sama).
  Berlaku semua pintu hasil proses yang sama (Profil 360,
  tab Asesmen, Asesmen Manual — satu helper pratinjau server);
  pratinjau banding menampilkan hasil akhir ber-stamp persis
  yang tersimpan dan labelnya menyebut stamp. Foto asli
  pilihan petugas tetap tanpa stamp, foto lama tidak diubah
  massal, foto profil pegawai tidak disentuh. Logo gagal
  dibaca = hasil gradasi tanpa stamp tetap dikembalikan +
  dicatat log, proses tidak gagal karenanya. Lokal penuh,
  pesan jujur v2.93/v2.96 dan kompresi v2.59 tetap.
- **Cetak Profil Klien rapi A4 + PDF sungguhan (v2.98,
  Fayhsa 22 Des 2026 21:55 WIB: "Kita rapihin ini yuk")**:
  tombol Cetak Profil Klien Ini Profil 360 membuka
  pratinjau HTML A4 berkop logo Kemenimipas asli + garis
  kop, kepala foto/nama/badge status-risiko/grid keterangan
  kunci seperti Profil 360 (info tidak dobel dengan isi),
  bagian Identitas/Program/Perkara/Penjamin label satu
  lebar konsisten, tabel Litmas/Jadwal kolom lega,
  keterangan turunan diringkas sekali, judul bagian tidak
  yatim, catatan kaki satu saja, "Pasal No." tidak
  menggantung; Unduh PDF sungguhan sesaat di memori pola
  v2.72 (tidak disimpan, tanpa kepala/kaki/URL peramban,
  nomor halaman + tanggal cetak buatan aplikasi). Hak
  akses sama membuka Profil 360. Catatan kaki generik
  cetakDokumenHTML tidak dobel; unduhan Laporan/Rekap
  Sidang TPP + Orientasi/Kartu masih HTML (temuan v2.98,
  belum PDF sungguhan).
- **Pos-el kop surat bapas.jakbar@kemenimipas.go.id (v2.99,
  Fayhsa 22 Des 2026 22:26 WIB: "pos elnya aja yang di ganti
  ya")**: pos-el kop instansi satu sumber config instansi
  (lib/config-instansi.js bawaan
  bapas.jakbar@kemenimipas.go.id, menggantikan
  bapasbarat.dki@gmail.com; laman
  bapasjakbar.kemenkumham.go.id TETAP). Semua permukaan kop
  membaca config yang sama: Cetak Profil Klien v2.98, sprint/surat
  tugas, dan kop asesmen (pratinjau HTML + PDF — laman/pos-el
  tertanam lama di server.js + lib/pdf-asesmen-v272.js diganti
  model.kop dari config). Nol sisa gmail lama di kop mana pun.
  Email otomatis Resend monalisa@elbar.my.id dan email
  pegawai/PK tidak berubah. Config lokal PC
  config-instansi.json tetap bisa menimpa per-field — bila di
  PC memuat email lama, nilai itu yang tampil sampai diubah
  atas kata Fayhsa.
- **Versi tampil sesudah login + Pendampingan anak dan dewasa
  (v3.00, Fayhsa 22 Des 2026 22:44 WIB: "versi aplikasinya
  juga di munculin setlah login ya"; 22:43 WIB pendampingan
  "bukan hanya untuk anak ya nantinya untuk dewasa juga",
  dibangun sekarang)**: nomor versi satu sumber APP_VERSION
  tampil permanen sesudah login di kaki sidebar di bawah
  tombol Keluar (desktop + drawer HP, "MONALISA vX.XX" kecil
  halus navy-emas) dan kaki halaman .app-foot; kaki kartu
  login/ganti password + overlay loading tetap. Hanya nomor
  versi, tanpa detail internal. Pendampingan untuk Anak DAN
  Dewasa: label menu/judul/halaman/modul matriks
  "Pendampingan" (bukan Pendampingan Anak), deskripsi
  mencakup anak dan dewasa, placeholder cari nama klien,
  kolom tabel Nama Klien + badge Kategori, filter kategori
  Anak/Dewasa di menu Pendampingan (server menyaring
  k.kategori). Assign Layanan pendampingan (Kepolisian/
  Kejaksaan/Pengadilan + Diversi) memang tidak terkunci
  kategori — klien dewasa bisa didaftarkan sama seperti
  anak, catatan menu Pendampingan lahir sama, hak
  akses/peran tidak berubah (buat hanya Registrasi/Admin
  TU, PK caseload sendiri, semua PK anak/dewasa). Seed
  jenis_litmas PENDAMPINGAN nama "Pendampingan" kategori
  Umum; migrasi label idempoten untuk DB lama (nama lama
  persis saja, nama_litmas referensi kelompok
  PENDAMPINGAN_ANAK berakhiran "(Pendampingan Anak)" ->
  "(Pendampingan)", kode kelompok lama tetap terbaca).
  Data pendampingan anak existing tidak berubah. Statistik
  publik harian: pendampingan_anak kini hanya anak,
  pendampingan_dewasa bentuk sama untuk dewasa (infografis
  sudah per kategori). Diversi tetap urusan anak secara
  substansi — pilihan layanannya tidak dikunci sistem.
- **Foto klien ikut dicetak (v2.24)**: dokumen cetak laporan
  klien (Cetak Profil Klien Profil 360, Kartu Pembimbingan,
  Dokumen Orientasi, Catatan Hasil Bimbingan, Laporan Hasil
  Kunjungan Rumah) menyertakan foto klien proporsional di
  kop/identitas; belum ada foto = placeholder inisial +
  "Belum ada foto", foto tidak dikarang, nama file mentah
  tidak tampil, cetak selalu terang. Dokumen server
  menempelkan foto sebagai data URL agar tetap tampil saat
  diunduh. Surat resmi (pemanggilan/izin/BAP/penghentian)
  tetap tanpa foto. Hak akses cetak existing tidak berubah.
- **Nomor HP paste langsung kanonis (v2.25)**: bentuk
  tersimpan satu: `62xxxxxxxxxx` digit saja (awalan 62,
  digit berikutnya 8, total 10-15 digit), satu helper
  `normalisasiNoTelp` server + cermin persis browser.
  Paste/ketik/blur di isian bertanda `data-no-hp` (Profil
  Saya, Perbarui Nomor HP klien, pengingat wajib lapor,
  Admin, Manajemen User, Wizard Registrasi, form
  penjamin, Data Perlu Perbaikan `pf_no_hp`, kontak anggota
  kelompok) langsung merapikan +62 berformat, 08..., dan
  tautan `wa.me/...` (termasuk https + query) ke kanonis.
  Server menyimpan kanonis di semua jalur simpan itu
  (termasuk buat klien, Ubah Data identitas, penjamin
  tambah/ubah/kiriman Litmas); nomor tidak valid (mis.
  021...) tidak dikarang — Profil/User/uji Fonnte tetap
  menolak, klien/penjamin simpan apa adanya, kontak anggota
  hanya dirapikan bila utuh nomor valid. Nomor sama beda
  format bukan nomor baru (riwayat lama utuh, tidak
  duplikat). Data lama tidak diubah massal, impor CSV
  tidak diubah, hak akses tidak dilonggarkan.

- **Statistik publik agregat (v2.27)**: `GET
  /api/publik/statistik` satu-satunya endpoint data tanpa
  login, khusus grafik landing page ELBAR. Hanya angka
  total agregat (klien per status turunan, layanan aktif
  turunan per jenis, Litmas berjalan + tahun berjalan)
  — tanpa nama/NIP/nomor register/alamat/data pribadi
  apa pun. **Laporan Harian publik (v2.28)** di endpoint
  yang sama (field `laporan_harian`, format laporan WA
  Bapas): tanggal + jam data Asia/Jakarta, klien Aktif
  Bimbingan Dewasa/Anak per tindak pidana
  (Terorisme/Narkotika/Korupsi/Umum) + Laki-laki/Perempuan,
  Litmas akumulasi tahun berjalan per jenis
  permintaan/penyelesaian/tertunda, dan harian hari ini
  (wajib lapor Hadir, pendampingan Anak + berhasil diversi,
  pengakhiran jumlah saja, penerimaan, pengawasan,
  pelanggaran syarat umum/khusus, izin keluar negeri,
  peserta Sidang TPP) dari tanggal bisnis catatan existing
  — nama pengakhiran/klien/PK tidak pernah tampil publik,
  yang belum bersumber tampil 0 apa adanya. Field
  `infografis` mengikuti gambar Laporan Harian Fayhsa:
  pegawai (struktural/JFT/JFU dari user aktif),
  pembimbingan harian, pengawasan, pendampingan per
  tahap, data klien aktif per kedudukan, anggaran dari
  `anggaran_alokasi`/`anggaran_penyerapan` di
  config-instansi lokal (bawaan 0, diisi Admin). Layanan aktif turunan dari catatan layanannya
  (Pembimbingan = Aktif Bimbingan partisi, Litmas =
  litmasJalan Beranda, Pendampingan hasil belum terisi,
  Pengawasan Aktif + langkah belum tuntas, Kerja Sosial
  jam belum penuh, After Care belum lewat; klien Berakhir
  tidak dihitung), BUKAN ringkasan Monitoring bertugas
  yang mengosongkan data historis. Karena agregat publik
  tanpa login, CORS origin mana pun (`*`) khusus endpoint
  ini saja, cache 60 detik; endpoint lain tetap butuh
  login tanpa CORS longgar.

- **Email otomatis Resend (v2.30)**: Monalisa mengirim email
  dari domain Fayhsa (`monalisa@elbar.my.id` bawaan, nama
  pengirim bawaan Monalisa Bapas Jakarta Barat) lewat Resend.
  Pengaturan hanya Admin TU di kartu Email Otomatis menu Admin
  Fonnte: API key server-side di tabel pengaturan, tampil
  tersamar seperti token Fonnte (tidak pernah utuh di UI/log/
  audit), alamat + nama pengirim, saklar aktif/nonaktif
  (bawaan aktif sesudah API key diisi), tombol Kirim Email Uji
  + log pengiriman. Pemakaian pertama: email penunjukan/alih
  PK mendampingi WhatsApp di titik pemicu yang sama (ringkasan
  tugas + tautan sprint bila ada; tanpa alamat/telp penjamin,
  agama, perkara, pidana; tidak ke klien/penjamin), ke email
  umum PK (cadangan email Google). Tanpa API key / saklar mati /
  PK tanpa email: tercatat DILEWATI di email_log, penunjukan +
  WhatsApp tetap jalan, kegagalan email tidak menggagalkan
  alur utama. Backup DB memuat API key = rahasia.
- **Kritik & Saran user (v2.31, koreksi v2.32)**: menu Kritik &
  Saran semua peran login SELAIN Admin TU — Admin hanya
  mengelola, tidak bisa kirim masukan (menu/form pengirim
  tidak tampil untuk Admin, POST + Masukan Saya 403 di server) (kategori Tampilan/Kecepatan/Fitur/Data/Lainnya,
  menu terkait, isi, pilihan anonim, lampiran 1–3 screenshot
  JPG/PNG/WebP maks 5 MB/berkas berpratinjau + kompres browser,
  pengingat jangan lampirkan data klien). Masukan Saya
  berstatus Baru/Dibaca/Ditindaklanjuti/Selesai + tanggapan
  pengelola; masukan tidak bisa diedit/dihapus pengirim.
  Anonim: nama pengirim disembunyikan dari pengelola (API +
  tampilan), pengirim tetap melihat masukannya sendiri.
  Pengelolaan hanya ADMIN_TU (menu Kelola Kritik & Saran:
  saring kategori/menu/status, ringkasan bulan ini/belum
  dibaca/kategori terbanyak). **Status mengikuti alur otomatis,
  tidak dipilih manual (v2.58)**: Baru -> Dibaca otomatis saat
  Admin membuka pesan (kartu Baru belum menampilkan isi) ->
  Ditindaklanjuti sesudah tanggapan + lampiran tanggapan
  (maks 3 gambar/PDF 5 MB, nama mentah tidak tampil, bisa
  tempel screenshot clipboard Ctrl+V — juga lampiran masukan
  user) terkirim
  ke pengirim -> Selesai saat pengirim konfirmasi selesai di
  Masukan Saya; tidak bisa loncat tahap, status turunan dari
  penanda tahap. **Ruang chat dua arah (v2.62, Fayhsa:
  jadikan ruang chat saja)**: selama belum Selesai, pengirim
  dan Admin membalas terus-menerus di ruang chat dalam masukan
  (gelembung Admin vs pengirim urut waktu, kolom kirim di
  bawah, lampiran gambar/PDF maks 3x5 MB + paste Ctrl+V di
  dalam chat, bukan form tanggapan terpisah; daftar masukan tetap ringkas, ruang chat muncul ketika tanggapan/masukan dibuka — Admin membuka masukan = Dibaca + chat tampil, user membuka tanggapan/chat di Masukan Saya); balasan user
  tidak memundurkan status, balasan Admin pertama =
  Ditindaklanjuti, sesudah Selesai ruang chat hanya riwayat read-only
  (history + lampiran bisa dilihat kedua sisi, tanpa kolom
  kirim; kirim baru ditolak server). Balasan Admin menotifikasi pengirim WhatsApp saja (tanpa email, Fayhsa; email penunjukan PK tidak berubah);
  balasan pengirim memberi lencana balasan belum dibaca di
  menu Kelola (dalam aplikasi saja, Admin tetap tanpa
  email/WA masukan baru). Anonim tetap tersembunyi dari Admin
  di seluruh utas; tanggapan lama menjadi balasan pertama;
  peran lain 403 di server, lampiran hanya pengirim + Admin
  TU, nama file mentah tidak tampil. Notifikasi WhatsApp Fonnte saja (v2.62, tanpa email)
  HANYA ke pengirim saat status/tanggapan berubah — Admin tidak menerima notifikasi masukan baru
  (penandanya lencana jumlah Baru di menu Kelola, di dalam
  aplikasi saja);
  kegagalan/dilewati tercatat (email_log + kritik_saran_wa_log)
  dan tidak menggagalkan alur. Audit tanpa isi masukan.
- **Kompresi gambar server-side (v2.59, Fayhsa: semua hasil
  lampiran gambar/foto disimpan di server dikompres)**: semua
  unggahan gambar/foto BARU dikompres di server sebelum
  disimpan — lampiran Kritik & Saran user + tanggapan Admin
  (maks sisi 1600), foto bukti pelaksanaan + dokumen/scan
  gambar (1920), foto klien/profil (1024), spesimen + absensi
  tanda tangan PNG (1000x500). Sisi terpanjang dibatasi,
  kualitas JPEG/WebP 82, PNG palet, orientasi EXIF diluruskan,
  metadata dibuang, format tetap sama (mime/ekstensi tidak
  berubah); hasil hanya dipakai bila lebih kecil, gagal
  kompres = berkas asli tetap tersimpan. PDF/dokumen/CSV
  tidak diubah; lampiran lama tidak diubah massal. Pustaka
  sharp (prebuilt, tanpa build step) — sesudah pull jalankan
  `npm install` sekali di tiap instance; tanpa sharp server
  tetap jalan, kompresi dilewati + peringatan log.

## Tampilan & loading

- UI Bahasa Indonesia, navy `#0B1F3A` + emas `#C9A227`, gaya
  clean: tanpa kontrol status manual, satu modal satu pekerjaan,
  tabel hanya kolom penting, informasi hanya di tahap yang
  relevan, teks keterangan pendek. Sapu semua layar untuk
  perbaikan yang sama — Fayhsa tidak mengulang per menu.
- Login: gedung cinematic full layar (pan MIGRASI tetap cepat
  14-32 dtk satu arah, kecepatan v2.02 — jangan kembalikan ke
  26-60 dtk preview), kutipan
  PASTI utuh sebagai slide pertama carousel berita v3.20,
  logo asli tanpa chip/cincin/bentuk tambahan
  melayang loop, kilau tombol Masuk loop siklus 2,2 dtk,
  animasi variatif v2.15 (gembok password hidup, kunci emas
  tombol + kunci kecil Lupa password, mata berkedip/pupil
  melirik, ikon orang + centang emas NIP, perisai catatan,
  bintang eyebrow, sinar/bulan toggle, urutan masuk variatif,
  aurora/sapuan/partikel miring, ripple + tilt tipis desktop),
  tanpa transisi selamat datang, animasi form terlihat penuh
  sesudah gerbang dilepas. Toggle
  gelap/terang tersimpan per perangkat; cetak selalu terang.
  v2.16: tidak ada form login duplikat/overlay form lain —
  versi kaki kartu hanya membuktikan app.js baru, bukan
  markup/CSS ter-render ikut baru (pull tidak utuh/campuran
  cache = tampilan lama di bawah versi baru, screenshot
  Fayhsa 19 Des 2026); app.js menyembuhkan DOM login yang
  benar-benar ter-render (kunci emas/kecil, orang+centang,
  gembok, perisai, bintang, logo lepas chip) + CSS kritis
  bila style.css lama, autofill tidak kuning dua tema,
  centang NIP menang specificity, log start server
  memperingatkan pull tampilan tidak utuh. v2.17: tombol
  Masuk/Simpan tinggi dikunci 50px, ripple klik absolut
  inline + CSS kritis (tidak pernah jadi item layout tombol
  pada campuran CSS lama — akar tombol memanjang biru
  sesudah klik/login gagal), ripple dibuang saat
  login/ganti password selesai, ganti password sama-sama
  memuat/salah/goyang/tilt, selector animasi tombol ganti
  password diperbaiki; animasi/deklarasi login+ganti
  password persis preview variatif (blok CSS final v2.17,
  partikel 14 titik, pan mode Cepat preview 14-20 dtk)
  selain koreksi paten di atas. v2.29 upgrade animasi
  premium atas pilihan Fayhsa "yang paling bagus
  menurutmu": urutan masuk dipercepat (form penuh terlihat
  < 1,2 dtk), cahaya hidup ber-loop (napas matahari/lampu,
  aurora/sapuan/partikel, kilau tepi kartu, logo berpendar,
  gradien tombol mengalir, ikon field emas saat fokus),
  tombol Masuk tidak berubah ukuran/posisi saat hover/
  klik/loading (transform hover/active dicabut, tinggi
  tetap dikunci 50px, juga di CSS kritis penyembuh).
  v2.38 animasi login dihaluskan (keluhan Fayhsa gerak
  patah-patah): semua animasi login hanya transform +
  opacity (tanpa filter/box-shadow/background-position/
  blur beranimasi, tanpa mix-blend lapisan bergerak,
  aurora/partikel dikurangi, blur kaca kartu diturunkan),
  will-change seperlunya, easing masuk satu kurva, form
  penuh selesai <= 1,2 dtk, tombol Masuk tetap diam,
  logo asli ber-loop transform saja.
  Semua paten di atas tetap: tanpa loading awal/gerbang,
  form bisa dipakai sejak cat pertama, satu form, logo
  asli, autofill tidak kuning, reduced-motion mati.
- **Loading awal dihapus; loading hanya sesudah login
  eksplisit** (keputusan final Fayhsa 19 Des 2026): buka page
  langsung form login tampil beranimasi sejak cat pertama —
  tidak ada elemen overlay/loading di markup awal dan tidak
  ada gerbang yang menyembunyikan form menunggu JS/cek sesi.
  Overlay beranimasi dibuat dinamis app.js hanya sesudah
  Masuk/ganti password (minimum 3,4 dtk, failsafe 5 dtk,
  dibuang dari dokumen sesudah hilang). Boot/refresh sesi
  aktif langsung masuk aplikasi tanpa overlay dan tanpa
  kedip form/login+gedung (v4.26: penanda perangkat `monalisa-sesi`
  menyembunyikan seluruh shell login termasuk gedung selagi
  cek sesi, layar netral logo singkat, failsafe 12 detik;
  penanda dihapus saat logout/sesi berakhir). Selama penanda
  aktif timeline animasi masuk DIBEKUKAN CSS
  (`animation-play-state:paused`, v2.12) supaya urutan masuk
  tidak bermain di balik penyembunyian itu; boot belum login
  memutar ulang urutan masuk kecuali pengguna sudah mengetik
  ASLI (bendera beforeinput/keydown v2.14 — isi autofill
  BUKAN mengetik dan tidak menahan putar ulang), bfcache
  Back/Forward memutarnya ulang, dan halaman yang kembali
  terlihat sesudah tersembunyi >=0,5 detik (pindah aplikasi/
  tab/layar terkunci, v2.14) memutarnya ulang bila form login
  yang tampil dan belum mengetik/fokus — tanpa timer/gerbang
  baru yang menahan form. Kilau tombol Masuk loop siklus
  2,2 detik (sapuan 1,1 detik persis preview + jeda 1,1 detik,
  kilau terang; v2.14) mulai 2,1 detik. Aset halaman
  awal berversi cap hash isi + no-store; versi tercetak
  server di kaki kartu login + overlay sesudah login.
  Campuran versi lama (cache/tab/instance lama) sembuh
  sendiri: penjaga inline <head> membuang overlay apa pun
  tanpa aksi Masuk eksplisit, CSS hanya menampilkan overlay
  berlabel sesudah-login, app.js membuang overlay/gerbang
  asing saat boot; overlay tanpa nomor versi = bukan versi
  ini (versi overlay ada sejak v2.09). Log start server
  menyebut versi; port dipakai instance lama = pesan terang
  bahwa versi baru TIDAK jalan.
- **Transisi masuk tanpa kedip (v2.45, Fayhsa: sesudah form
  login masuk aplikasi loadingnya ada flick)**: tepat satu
  overlay loading sesudah login (duplikat id markup lama
  dibuang), logo overlay di-preload selagi form login tampil
  dan panggung loading langsung terlihat sejak cat pertama
  (tanpa fase opacity 0/blur/jeda teks yang membuat layar
  navy kosong sesudah form hilang). Tampilan awal (Beranda/
  hash) DITUNGGU selesai render di balik overlay sebelum
  overlay dilepas — overlay tidak memudar membuka skeleton
  inline lalu skeleton diganti data; animasi masuk kartu +
  count-up selesai di balik overlay (jeda tenang maks
  mulai+4,3 dtk), fade tidak dipotong failsafe 5 dtk, dan
  failsafe tetap melepas overlay walau render belum selesai
  (tidak pernah menahan aplikasi). Latar html mengikuti
  tema aplikasi. Aturan loading awal dihapus, minimum 3,4
  dtk, dan skeleton hilang saat data tampil tetap berlaku.
- **Tanpa kedip logo sesudah loading (v2.53, Fayhsa: masih ada
  blink logo loading pas masuk dashboard setelah loading)**:
  selama overlay sesudah login masih ada di dokumen (termasuk
  selagi memudar dan bila failsafe membuka Beranda yang datanya
  belum tiba), skeleton tidak memasang kartu logo/particle
  kedua dan overlay menu tidak dipasang — `LOADING_HIDDEN`
  tetap false sampai overlay benar-benar dibuang, bukan dibalik
  di awal fade. Animasi logo/teks/bilah overlay dibekukan
  selagi fade .65 dtk, overlay dibuang sekali sesudahnya
  membuka Beranda yang sudah diam. Logo sidebar di-preload.
- **Beranda tampil sekali sudah diam (v2.57, Fayhsa: blink/flick
  loading setelah masuk dashboard masih ada)**: failsafe 5 dtk
  tidak memudar membuka skeleton selagi tampilan awal masih
  render — pelepasannya ditunda selama render awal berjalan
  dengan batas keras mulai+10 dtk (overlay tidak pernah menahan
  selamanya). Jeda tenang transisi juga menunggu lencana
  sidebar, font, dan gambar shell (logo/avatar) selesai di
  balik overlay (dibatasi mulai+4,3 dtk). Overlay dibuang saat
  fade benar-benar selesai (transitionend opacity, cadangan
  900ms), bukan timer tetap yang memotong fade di frame lambat.
  Shimmer skeleton diam selama transisi masuk.
- **Transisi login/loading/dashboard halus (v2.61, Fayhsa: ada
  user bilang kurang halus)**: satu kurva easing untuk seluruh
  rangkaian form muncul -> tombol Masuk -> loading -> Beranda
  terbuka; timeline masuk login dipadatkan (form penuh <1,2 dtk,
  sekali), blur kaca kartu dikurangi agar pan gedung di
  belakangnya ringan di HP, pan gedung digambar tiap frame rAF
  (60fps, waktu fase berbasis dt) dan berhenti sesaat saat
  mengetik dengan damping (melambat/bangkit berangsur, tidak
  menyentak), partikel loading lebih sedikit + gerak berbasis
  dt + satu fill per frame, logo loading tanpa overshoot,
  fade overlay dan kartu Beranda memakai kurva yang sama.
  Hanya transform/opacity, will-change seperlunya,
  reduced-motion diam. Semua paten tetap: form sekali <1,2
  dtk, loading hanya sesudah login minimum 3,4 dtk, tanpa
  blink/flick v2.57, gedung berhenti sesaat saat mengetik,
  tombol Masuk diam.
- **Field login diam saat klik Masuk (v2.63, Fayhsa: klik pertama
  field username/password terlihat hilang sesaat)**: begitu Masuk
  diklik, animasi masuk + transisi field dimatikan
  (.masuk-diklik-v263) dan field terkunci terlihat penuh diam
  sampai loading sesudah login mengambil alih.
- **Login muat satu layar tanpa scrollbar (v2.83, screenshot
  Fayhsa 22 Des 2026: kartu login ada scroll, kaki versi
  terpotong)**: padding panggung + jarak kartu dipadatkan
  bertingkat mengikuti tinggi layar (laptop umum + HP),
  jatah tinggi kartu diperbesar dari calc(100dvh - 196px);
  logo, field, tombol 50px, catatan, dan kaki versi selalu
  tampil utuh tanpa scroll halaman/kartu. Scroll kartu hanya
  jaring pengaman layar sangat pendek, tanpa scrollbar
  terlihat; kutipan PASTI hanya disembunyikan di layar
  sangat pendek (<=480px desktop / <=600px HP).
- **Dokumen RRI rapat (v2.84, Fayhsa 22 Des 2026 dari contoh
  PDF RRI)**: logo Kemenimipas dinaikkan sedikit, catatan
  PENTING di tengah, indentasi blok identitas dimajukan
  (titik dua sejajar), lebar sel span tabel dari posisi kolom
  kumulatif (baris Jumlah B/C/D tidak keluar margin kanan),
  halaman isi RRI font lebih kecil + margin atas/bawah 34pt
  supaya tanda tangan petugas + klien satu halaman dengan
  akhir instrumen (total 3 halaman). Instrumen lain tetap
  ukuran semula; pratinjau HTML mengikuti (body.rapat-rri).
  Susunan halaman RRI (v2.85, Fayhsa): halaman 1 identitas,
  halaman 2 Bagian A + hasil, halaman 3 Bagian B/C/D +
  tanda tangan petugas dan klien saja (pemisah halaman tegas
  sebelum Bagian B di PDF + pratinjau HTML).
  Susunan halaman Kriminogenik (v2.86, Fayhsa): halaman 1
  identitas, halaman 2 Keluarga dan Pernikahan + Pendidikan
  dan Pekerjaan, halaman 3 Penggunaan Narkotika/Obat-obatan
  Terlarang/Konsumsi Alkohol + Hubungan Sosial, halaman 4
  Waktu Luang/Rekreasi + Manajemen Keuangan + Sikap
  Anti-Sosial/Pandangan terhadap Tindak Kriminal sampai hasil
  (total + kategori), halaman 5 Tabel Acuan Nilai Kategori
  Tingkat Kebutuhan Kriminogenik, halaman 6 Bagian B.1,
  halaman 7 Bagian B.2 + tanda tangan petugas dan klien
  (pemisah halaman tegas + ukuran rapat seperti RRI).
  Lembar Persetujuan (v2.88, Fayhsa): kotak RAHASIA
  dihilangkan dan tulisan LEMBAR PERSETUJUAN (INFORMED
  CONSENT) warna hitam tanpa blok warna gelap, di PDF dan
  pratinjau HTML; RRI/Kriminogenik tetap seperti sekarang.
  Susunan halaman ISPN (v2.87, Fayhsa): kotak RAHASIA dihapus
  dari dokumen ISPN (RRI/Kriminogenik tetap);
  halaman 1 kop + data demografi bersih, halaman 2 Variabel
  I. Dimensi Risiko Keamanan (security) + Keselamatan
  (safety), halaman 3 Stabilitas (stability) + Kemasyarakatan
  (society), halaman 4 Pembobotan Dimensi Risiko sampai
  tanda tangan (pemisah halaman tegas + ukuran rapat).
- **Konsistensi UI/UX seluruh halaman (v3.06, Fayhsa
  23 Des 2026 08:27 WIB: jarak antar field masih ada yang
  terlalu mepet atas/bawah/kanan/kiri dan klik tab terasa
  me-refresh satu page)**: satu ritme token jarak untuk
  semua form/menu/modal (blok v3.06 di akhir style.css;
  login .auth-v8 tidak disentuh) — label->field 6px, antar
  field 14px vertikal + 16px kolom form-grid (row-gap bukan
  0 lagi), field->hint/error 6px, antar seksi 22px, field
  terakhir->baris aksi 16px, antar tombol 10px; label yang
  adalah kontrol (chk/hak-cb/role-card/ghost/asesmen-opt)
  tanpa margin label supaya sejajar field sebelahnya;
  .modal-actions/.form/.row punya aturan; HP form-grid satu
  kolom jarak sama, padding kartu/modal mengecil. Klik tab
  HANYA mengganti isi panel tab itu di semua permukaan
  (Profil 360, Sidang TPP, Anev, Fungsi Tugas, Referensi,
  modal-tab, langkah + toggle mode Wizard Registrasi,
  chip Arsip, filter/pager Audit Log + Kelola Kritik,
  toggle Ganti Klien): kepala/sidebar/judul halaman diam,
  skeleton/loading hanya di panel yang berubah dan hilang
  saat data tampil, scroll + fokus + isian/draft (termasuk
  centang Fungsi belum tersimpan per fungsi dan alasan
  Ganti Klien) dipertahankan, tab aktif jelas
  (active + aria-selected). Render ulang satu page hanya
  untuk pindah menu/muat awal/sesudah mutasi yang memang
  mengubah shell. Aturan bisnis/role/alur/data tidak berubah.
- **Tab menu adaptif konsisten penuh + pastel + ikon
  (v3.07–v3.08, Fayhsa 23 Des 2026, pola video "The menu
  that adapts"; v3.08: "tab yang lain kok gak konsisten
  seperti yang di profil klien ya? ada efek transisi
  gitu, terus buat lebih halus lagi ya, warnanya pilih
  yang pastel ya sesuaikan" + "tambah ikonnya")**: satu
  komponen tab (.tab-adaptif di akhir style.css) untuk
  semua permukaan bertab di dalam halaman — Profil Klien
  360, Referensi, Sidang TPP (Antrean | Jadwal & Hasil),
  Anev, Fungsi Tugas, modal-tab (Langkah Tugas, Asesmen
  RRI/Kriminogenik/ISPN, detail Litmas, Penjamin,
  Identitas/Alamat), langkah Wizard Registrasi berikon —
  BUKAN mengganti sidebar utama dan BUKAN tema
  warna-warni; login tidak disentuh. SEMUA tab berperilaku
  persis Profil Klien: ikon garis tipis sesuai isi
  (tabIkonHTML satu gaya), desktop label penuh, HP
  menyusut jadi ikon dan hanya label + hitungan tab aktif
  terbaca melebar (wadah gulir mendatar snap, tab aktif
  digulir terlihat halus, label tetap di DOM +
  aria-label/title). Warna pastel turunan navy-emas
  (wadah biru sangat muda, tab aktif pastel biru berteks
  navy + garis emas, hitungan pastel emas; gelap pastel
  navy lebih dalam berteks terang), transisi perpindahan
  aktif/label/warna satu kurva lembut lebih halus, klik
  tab tetap hanya mengganti panel tanpa refresh halaman
  (v3.06), jarak field rata tetap. Fungsi/hak akses/isi
  tiap tab, sidebar, kop dokumen, warna kategori
  asesmen tidak berubah; prefers-reduced-motion
  mematikan transisi, cetak tanpa wadah tab.
- **Referensi Lapas/Rutan satu pintu UPT & APH (v3.09,
  Fayhsa 23 Des 2026: "Referensi lapas dan rutan gak usah
  lagi dong, kan ada di upt aph")**: tidak ada tab/kelompok
  Referensi Lapas dan Rutan tersendiri; daftar Lapas,
  Rutan, LPKA, Bapas, dan APH hanya di tab UPT & APH,
  dropdown Asal Lapas/Rutan + pemohon mengambil dari situ
  (filter jenis). Endpoint generik lama lapas/rutan
  ditutup berarahan ke UPT & APH. Tabel lama lapas/rutan
  tidak dihapus massal, hanya tidak ditampilkan/dipakai.
- **AI Sempurnakan Kalimat khusus PK (v3.10, Fayhsa
  23 Des 2026: model di lokal, buat PK saja, ada pengaturan
  di Admin TU; pilihan penyedia Google API v3.12)**:
  tombol "Sempurnakan dengan AI" hanya akun PK (server
  menolak peran lain) di field draft hasil pekerjaan PK
  (Hasil/Penggalian Litmas, catatan pelaksanaan tugas,
  hasil pendampingan, deskripsi usulan Sidang TPP, catatan
  bimbingan, hasil pengawasan, laporan pelaksanaan izin;
  field Rekomendasi tidak diberi tombol). Model bahasa
  Qwen3-8B jalan lokal di PC lewat llama.cpp hanya
  127.0.0.1 (lib/ai-lokal-v310.js, cache RAM mati, konteks
  2048, satu slot antrean, pemanasan saat dimuat, dilepas
  sesudah 20 menit tidak dipakai); teks draft tidak keluar
  PC, tidak masuk WA/email/publik, tidak disimpan di
  database/audit — ai_log hanya siapa-kapan-permukaan-
  status tanpa isi. Prompt v3 uji tiga putaran DIKUNCI di
  kode (istilah layanan tidak tertukar, dilarang menambah
  fakta/frasa, subjek/angka persis, tanpa kesimpulan
  hukum/rekomendasi), tidak bisa diubah Admin/user.
  Pemeriksa frasa terlarang menandai hasil "periksa lagi"
  (termasuk konversi jam dikenali, pola dikelola/kesanggupan),
  bukan menolak; hasil tampil berdampingan dengan tulisan
  asli, PK memilih pakai/ubah/buang, tulisan asli tidak
  pernah ditimpa, penilaian tetap PK. Admin TU pegang
  saklar hidup/mati + batas panjang isian + status model +
  catatan pemakaian (kartu di halaman Admin). **Pilihan
  penyedia (v3.12, Fayhsa 23 Des 2026 19:05 WIB)**: AI Lokal
  BAWAAN (teks tidak keluar PC) atau Google API Gemini dari
  Google AI Studio — hanya aktif bila Admin TU memasukkan
  API key sendiri (server-side, tampil tersamar, tidak masuk
  GitHub/audit/log/chat) DAN mengonfirmasi peringatan bahwa
  kalimat draft PK dikirim ke server Google (tingkat gratis
  dipakai pengembangan + boleh ditinjau manusia, tidak
  untuk data klien asli; berbayar tidak dipakai pengembangan
  tetapi data tetap keluar kantor); tanpa key pilihan Google
  ditolak jujur, key dihapus saat Google = kembali lokal.
  Model Gemini bawaan gemini-helium bisa diganti Admin
  (v3.18, Fayhsa 23 Des 2026 22:43 WIB "Helium dan flash
  3.8" sesudah temuan resmi Google malam itu: carbon dan
  neon hanya berbayar, tidak ada tingkat gratisnya, helium
  dan 3.8-flash ada tingkat gratisnya; utama helium,
  cadangan saat sibuk gemini-3.8-flash lalu
  gemini-3.5-flash-lite; nama warisan tersimpan
  gemini-4-hydrogen/3.8-flash/2.5-flash/pro dinormalkan ke
  helium, sedangkan carbon tersimpan diperlakukan pilihan
  sadar Admin untuk akun berbayar dan dihormati. Sebelumnya
  v3.17 Fayhsa 22:25 WIB "Carbon aja langsung" menjadikan
  carbon utama)
  (v3.14, laporan Fayhsa 23 Des 2026 19:32 WIB "HTTP 502
  pilihan ai google": bawaan lama gemini-2.5-flash pensiun
  1 Des 2026, proyek/key baru ditolak 404; v3.15, laporan
  Fayhsa 23 Des 2026 21:58 WIB masih HTTP 502 sesudah
  v3.14 — ai_log lima kegagalan 21:50-21:58 WIB berstatus
  GAGAL polos kelas google-gagal, bukan kuota/model/key/
  izin/permintaan — jalur Google pindah ke Interactions API
  store=false tanpa tools pencarian, tanpa thinking tinggi,
  tanpa temperature/giliran model contoh, thinking low,
  kegagalan sementara jaringan/5xx dicoba ulang sekali;
  nama model lama tersimpan gemini-2.5-flash/pro,
  gemini-3.8-flash, DAN gemini-4-hydrogen dinormalkan
  otomatis ke bawaan;
  v3.16, laporan Fayhsa 23 Des 2026 22:15 WIB "Masih sama"
  sesudah v3.15 — ai_log lima GAGAL_GOOGLE_SIBUK 5xx cepat
  berulang, kapasitas tingkat gratis hydrogen, bukan bentuk
  permintaan/key/kuota — model utama sibuk sesudah retry
  sekali dicoba model cadangan Google gemini-3.8-flash lalu
  gemini-3.5-flash-lite, kelas lain tidak diganti model,
  model yang dipakai tercatat ai_log + tampil Admin + PK
  diberi catatan jujur bila cadangan yang menjawab).
  Gagal Google dibedakan kelasnya (kuota/model tidak
  tersedia/key ditolak/belum diizinkan/permintaan ditolak/
  server sibuk/jaringan/hasil kosong) di pesan pengguna +
  ai_log (GAGAL_GOOGLE_*), tanpa membocorkan key/isi
  respons.
  Prompt terkunci + pemeriksa frasa + hasil berdampingan
  sama untuk kedua penyedia; ai_log mencatat penyedia tanpa
  isi; gagal kuota/key/jaringan dijawab jujur tanpa key.
  Runtime +
  model biner di folder model/ di luar GitHub; belum
  terpasang = tombol jujur belum aktif, pekerjaan PK tetap
  jalan. Batas waktu browser panggilan sempurnakan:
  batas browser 6 menit, di atas batas proses
  server 5 menit (v3.11, laporan Fayhsa 23 Des 2026 18:37 WIB
  "Koneksi ke server terlalu lama" — bawaan api() 30 detik
  membatalkan proses ±50 detik/pertama ±2,5 menit); browser
  putus/menutup di tengah membatalkan pekerjaan AI di server
  (antre dilewati, panggilan model terputus) supaya antrean
  satu permintaan tidak tertahan sisa yang batal.
  **AI lokal nyala sendiri + error jujur (v3.37, Fayhsa
  24 Des 2026 02:19 WIB status 502 padahal AI lokal dipilih
  di Admin)**: batas panggilan model 150 detik (model hangat
  ±50 detik, batas lama 45 detik membatalkan hasil hampir
  jadi), browser menunggu 6 menit; model dipanaskan saat
  server start + status fitur dicek/dibuka; proses ada tapi
  belum sehat ditunggu sehatnya, gagal start di-spawn ulang
  sekali + stderr dicatat log server, sambungan putus
  dicoba ulang sekali sesudah menyalakan lagi; antrean
  maks 5, penuh dijawab jujur; gagal lokal = pesan bahasa pengguna
  (model sedang disiapkan/antrean penuh/hasil kosong),
  bukan 502 mentah, dan pilihan lokal Admin tidak pernah
  diam-diam dialihkan ke Google. Mona tetap lokal.
  **Infografis rasio beban khas Monalisa (v3.38, Fayhsa
  24 Des 2026 02:28 WIB)**: peringatan rasio 1:10 bukan
  tembok nama — lencana angka besar (jumlah PK melebihi
  rasio/terberat/rata-rata/standar 10), batang gradasi
  navy-emas membulat 10 terberat + garis emas putus-putus
  penanda standar 10, bagian bisa-dibuka menampilkan
  SEMUA PK melebihi rasio urut terberat berbatang mini,
  catatan peringatan bukan pembatas keras tetap.
  **Infografis beban beranimasi (v3.39, Fayhsa 24 Des 2026
  02:30 WIB)**: batang tumbuh dari garis standar 10 ke nilai
  asli berurutan saat terlihat, angka lencana menghitung naik
  ke nilai persis sumber (rata-rata satu desimal, tidak
  dibulatkan menyesatkan), garis emas standar muncul
  berlabel, hover/ketuk/fokus batang menonjol + tooltip
  nama/jumlah/selisih dari standar, peringkat teratas
  beraksen bintang emas, batang mini semua PK beranimasi
  saat dibuka; ringan tanpa library, reduced-motion/tanpa
  JS langsung nilai akhir, aria tetap.
- **Chatbot Mona AI lokal saja (v3.19, Fayhsa 23 Des 2026
  rancangan 18:01 WIB, penegasan 19:06 WIB "chatbotnya
  tetep pake ai lokal", perintah bangun 22:54 WIB, penenang
  22:57 WIB, akurasi 22:58 WIB)**: tombol bulat pojok kanan
  bawah mengikuti halaman (hanya sesudah login), jendela
  chat bisa di-minimize tanpa kehilangan percakapan (state
  memori halaman saja, isi chat tidak disimpan database/
  audit/WA/email/publik), balon user kanan + Mona kiri
  beravatar logo asli + nama Mona, bahasa sangat ramah
  sopan seperti perempuan, sapaan + pertanyaan cepat, HP
  responsif, z-index di bawah modal. Mona HANYA AI lokal
  yang sama + antrean yang sama dengan Sempurnakan Kalimat;
  pilihan Google tidak pernah menyentuh Mona; saklar AI
  Admin TU mati/model belum terpasang = Mona jujur tidak
  tersedia. AI tidak membaca database bebas: server
  mengambilkan fakta dengan penyaring menu existing (PK
  caseload sendiri + seksi peran tambahan, Kasi/Kasubsi
  kategorinya, Kepala/Admin TU semua; Litmas PK termasuk
  yang ditunjuk ke dia), angka hitungan server, prompt
  terkunci (lib/chatbot-mona-v319.js: hanya fakta server
  persis, dilarang menambah/membulatkan/menyimpulkan nama/
  angka/tanggal/status, dilarang nasihat hukum/keputusan
  PB-CB-CMB), keluaran model diverifikasi server (angka/
  nama/frasa status di luar fakta = jawaban susunan server
  dipakai, user tidak menerima karangan). Data kosong
  jujur tidak ada data untuk hak akses itu; nama ambigu
  diminta memilih dari pilihan server, satu nama jelas
  dijawab khusus dari fakta server; tanggal bisnis
  Monalisa + tenggat hari kerja/cuti existing; jawaban
  menyebut dasar ringkas per hari ini. Lingkup: tenggat
  Litmas, wajib lapor hari ini+besok, ringkasan beban,
  pengakhiran/H-7, bantuan; cepat/bantuan/di-luar-lingkup
  dijawab server langsung, bebas dalam lingkup disusun
  model lokal dari fakta server. Karena model lokal lama
  (±50 detik, pertama ±2,5 menit), pertanyaan bebas yang
  belum terjawab sesudah jeda singkat dibalas balon
  penenang bervariasi + indikator titik mengetik, penenang
  menyusul jujur bila menunggu lama (tanpa hitung mundur
  palsu); pertanyaan cepat server-langsung tanpa penenang;
  selama menunggu boleh minimize/pindah menu, jawaban
  masuk percakapan + tanda halus jawaban baru di tombol
  Mona; gagal = minta maaf + tombol Coba lagi. ai_log
  permukaan 'chatbot-mona' tanpa isi; audit mutasi
  chatbot-mona tanpa isi chat.
- **Perluasan + perapihan Mona (v3.21, Fayhsa 23 Des 2026
  23:34 WIB "klien berjalan seluruhnya siapa aja" harus
  dijawab Mona, 23:38 WIB logo terlalu gelap + transisi
  minimize tidak halus + chatbox jangan terlalu kotak,
  23:43 WIB default jawaban by AI + tombol cepat by format
  data + tabel manis, 23:45 WIB percakapan tersimpan
  sementara di browser)**: lingkup Mona bertambah daftar
  klien berjalan/Aktif Bimbingan (nama + no. registrasi +
  kategori/program, total disebut, tampil maks 15 nama,
  sisanya diarahkan Daftar Klien), Litmas berjalan (nama +
  jenis + tenggat), klien anak vs dewasa (angka), wajib
  lapor minggu ini (nama + tanggal, geser libur existing);
  fakta server ber-hak-akses yang sama (PK caseload sendiri,
  Kasi/Kasubsi seksinya, Kepala/Admin agregat), kebocoran
  antar-PK teruji dua arah termasuk lingkup baru. Default:
  pertanyaan bebas diketik user dijawab AI lokal (penenang +
  verifikasi anti-karangan v3.19 penuh), tombol pertanyaan
  cepat dijawab format data server langsung tanpa model/
  penenang, sapaan + penolakan luar lingkup server langsung;
  model tidak tersedia/saklar mati untuk lingkup data =
  jujur sedang tidak tersedia + format data server cadangan
  supaya user tetap dapat jawaban. Jawaban daftar dirender
  tabel manis di balon Mona (kepala navy-emas pastel, sudut
  membulat selaras chatbox, baris selang-seling lembut, HP
  tidak melebar keluar jendela, gelap/terang jelas) untuk
  tombol cepat DAN jawaban AI bebas; isi sel persis data
  server ter-escape (textContent), model hanya pengantar/
  penutup, tidak menulis isi tabel. Logo tombol + avatar
  lebih terang (logo asli di atas lingkaran krem emas pucat,
  tidak digambar ulang); minimize/memunculkan transisi
  halus menyusut/membesar lembut dari arah tombol
  opacity+transform ±300ms, hormati prefers-reduced-motion;
  jendela/balon/kolom ketik/tombol cepat/tabel lebih
  membulat lembut selaras, tetap rapi profesional.
  Percakapan tersimpan sementara HANYA di browser perangkat
  itu (localStorage berkunci per pengguna (v3.45), maks 60
  pesan): refresh tidak menghilangkan, akun lain di
  perangkat sama tidak membaca percakapan sebelumnya, tidak
  masuk database/audit/WA/email/publik/server, hilang saat
  logout/sesi berakhir. Avatar balon pertanyaan user =
  foto profil user login dari jalur Profil Saya existing
  (tanpa jalur publik baru), belum ada/gagal dimuat =
  inisial nama lingkaran pastel navy-emas; avatar Mona
  tetap logo lebih terang.
- **Carousel berita positif login (v3.20, Fayhsa 23 Des 2026
  23:27 WIB kutipan diganti tautan berita positif
  pemasyarakatan dari Google/Detik/Kompas/KompasTV/DetikNews
  bergantian seperti slide, 23:29 WIB
  kutipan PASTI tetap slide pertama)**: slide pertama SELALU
  kutipan PASTI persis
  apa adanya; slide berikutnya berita positif pemasyarakatan
  (judul teks saja + nama media + tanggal, tautan tab baru
  noopener, tanpa gambar/pelacak pihak ketiga), berganti
  ±6 detik transisi opacity/transform halus, indikator titik
  bisa diklik, berhenti berganti saat kursor/sentuh/fokus di
  carousel atau user mengetik di form auth, lanjut sesudahnya;
  tinggi area stabil (slide bertumpuk satu sel grid, judul
  maks 3 baris), form login tidak bergeser/berkedip, HP +
  gelap/terang terbaca di atas gedung, cetak sembunyi,
  reduced-motion slide diam. Login + ganti password sama.
  Berita diambil SERVER berkala (start dijeda 30 detik + tiap
  6 jam, latar, timeout pendek, gagal diam-diam log sebaris)
  dari RSS publik penerbit (DetikNews/Detik, Kompas
  nasional/regional/megapolitan, Antara) + Google News RSS
  kata kunci pemasyarakatan (media lokal/situs Bapas ikut
  terangkat, nama media dari <source>); bukan scraping, tanpa
  paywall/login, satu ambil berkala bukan per pengunjung.
  Saringan KETAT di lib/berita-login-v320.js: wajib kata
  pemasyarakatan + kata positif/kegiatan, daftar kata tolak
  eksplisit (kabur/pungli/korupsi/kekerasan/tewas/cabul/
  razia/kerusuhan/tersangka/vonis dll. ditolak apa pun kata
  positifnya; narkoba hanya lolos konteks rehabilitasi
  positif jelas), dedupe judul mirip (tautan penerbit menang
  atas agregator), urut terbaru, maks 8, buang >30 hari.
  Cache berkas data/cache-berita-login-v320.json di luar
  GitHub (bukan data klien); hasil kosong tidak menimpa cache
  lama. Endpoint publik GET /api/publik/berita-login tanpa
  login hanya judul/media/tanggal/tautan + diperbarui_pada,
  tanpa data Monalisa/detail internal, Cache-Control publik
  300 detik pengecualian sadar (API sensitif tetap no-store).
  Judul/media luar di-escape saat render, tautan hanya
  http/https. Gagal ambil/internet mati/daftar kosong =
  carousel hanya kutipan, tampilan persis sebelum v3.20,
  login tidak pernah kosong/rusak/terlambat gara-gara berita.
  Ketersediaan berita positif Detik/Kompas tidak dijamin tiap
  hari; carousel terisi dari sumber yang lolos saringan.
- **Slide login manual Instagram Bapas (v3.22, Fayhsa 23 Des
  2026 23:50 WIB berita dari IG Bapas Jakarta Barat bisa?,
  23:52 WIB "bangung yang manual dulu, yang resmi nanti")**:
  kartu Admin TU "Slide Login — Instagram Bapas" di section
  baru **Tampilan Login** halaman Admin (satu pintu, hanya
  Admin TU; Kepala/PK/peran lain ditolak server 403): Admin
  menempel tautan postingan/reel Instagram + judul singkat
  (wajib, maks 160 karakter, kepanjangan ditolak) + tanggal
  postingan (boleh kosong = tanggal input, masa depan
  ditolak), daftar slide bisa naik/turun urutan,
  nonaktifkan/aktifkan tanpa hapus, dan hapus. Validasi
  server ketat di lib/slide-login-v322.js: hanya
  https://www.instagram.com|instagram.com /p/|/reel/|/reels/|
  /tv/<kode> (boleh berawalan nama akun), domain lain/http/
  javascript:/data:/tautan profil ditolak, tautan
  dinormalkan kanonis tanpa query pelacak. Urutan slide
  carousel login + ganti password: kutipan PASTI pertama
  (selalu), slide manual aktif sesuai urutan Admin, lalu
  berita RSS v3.20; total maks 12 slide termasuk kutipan,
  slide manual publik maks 8, berita mengisi sisa tempat.
  Slide tampil judul + label "Instagram Bapas Jakarta
  Barat" + tanggal, klik membuka postingan tab baru
  noopener, judul di-escape; preview gambarnya v3.24.
  Penyimpanan tabel kecil slide_login_manual (bukan data
  klien); audit/aktivitas mencatat siapa
  menambah/mengurutkan/mengaktifkan/menghapus tanpa
  judul/tautan. Endpoint publik berita-login diperluas:
  slide_manual aktif + berita, hanya judul/label/tanggal/
  tautan, tanpa data Monalisa; slide nonaktif/terhapus tidak
  tampil publik. Tidak ada slide manual = carousel persis
  v3.20; berita kosong + ada slide manual = kutipan + slide
  manual; keduanya kosong = kutipan saja; login tidak
  pernah rusak/terlambat. Jalur otomatis API resmi
  API otomatis Instagram TIDAK dibangun (menyusul nanti).
- **Tema warna Preview Chatbot Mona di seluruh Monalisa
  (v3.23, Fayhsa 24 Des 2026 00:30 WIB: "color themenya
  bagus nih, bisa diterapkan di monalisa juga dong?")**:
  token persis preview jadi variabel pusat style.css
  (terang navy #16305c/deep #0f2347/soft #24457c, emas
  #c9a227/cerah #e7c65a, pastel #e9f1fc/#d7e6f9, bg
  #f2f5fa, surface #ffffff/#f7fafd, ink #1b2a44, muted
  #5d6f8a, line #dde6f2; gelap bg #0b1526, surface
  #13223c/#16283f, ink #eaf0fa, muted #a3b4cd, line
  #24365a, pastel #1a2c4e/#223863) + alias variabel lama
  (--gold-soft preview dipetakan --gold-2 karena nama lama
  berarti latar emas muda). Karakter preview menyeluruh:
  sidebar gradasi vertikal navy, item aktif putih 12% +
  inset emas 3px, kartu radius 18-20 border line, ikon
  kotak pastel radius 13, tag pill pastel, tombol primer
  gradasi 135deg navy-soft->deep, bayangan navy lembut,
  emas hanya aksen (teks emas kecil digelapkan demi
  kontras). Mode gelap/terang per perangkat tetap
  pengendali; warna semantik status + kategori asesmen
  tetap terpisah; dokumen cetak/PDF resmi + logo asli
  tidak ditema ulang (print mengembalikan token terang);
  ritme jarak v3.06, tab tanpa refresh, login ringan/
  animasi/form sekali utuh. Font preview sekalian lokal
  (Fayhsa 24 Des 2026 00:33 WIB): Plus Jakarta Sans
  variable wght 200-800 subset latin woff2 52 KB dari
  repo resmi google/fonts (OFL 1.1, lisensi
  public/fonts/OFL.txt) di-host sendiri
  public/fonts/PlusJakartaSans-latin-wght.woff2,
  @font-face font-display:swap tanpa preload (form login
  cat pertama fallback system-ui, tidak terblokir),
  --font utama + login memakainya, TANPA Google Fonts/CDN
  eksternal; cetak/PDF resmi mengembalikan --font sistem.
  Berkas font biner TIDAK ikut push snapshot teks (rute
  itu UTF-8 saja): ditempatkan terpisah ke kedua folder
  PC sesudah pull; sebelum berkas ada di PC tampilan
  memakai fallback system-ui, jangan klaim font live.
  Hanya presentasi: aturan bisnis/role/data tidak berubah.
- **Preview gambar slide Instagram login (v3.24, Fayhsa
  24 Des 2026 00:36 WIB: "link instagram yang di login page
  bisa di preview gitu gak? jadi keliatan gambarnya, tapi
  dibuat gradasi transparan gitu ya")**: slide Instagram di
  carousel login + ganti password jadi kartu preview —
  gambar postingan memenuhi kartu, lapisan gradasi navy
  transparan memudar (kiri pekat ke kanan bening + bawah
  menggelap) menyatu tema v3.23, judul/label/tanggal di atas
  gradasi tetap terbaca, seluruh kartu klik membuka
  postingan tab baru noopener seperti semula. Gambar diambil
  server SEKALI saat Admin menambah slide (slide lama
  menyusul di latar, coba lagi paling cepat sejam): meta
  og:image publik postingan yang ditautkan Admin, diunduh
  dengan validasi host ketat (halaman instagram.com, gambar
  *.cdninstagram.com/*.fbcdn.net, redirect divalidasi, batas
  ukuran/waktu), dikecilkan maks 720px JPEG, disimpan lokal
  data/cache-slide-login/slide-<id>.jpg (di luar GitHub,
  terhapus saat slide dihapus). Browser login hanya memuat
  gambar lokal kecil itu lazy — TANPA hotlink CDN Instagram
  (kedaluwarsa) dan tanpa pelacak pihak ketiga; endpoint
  publik gambar hanya slide aktif, Admin TU bisa melihat
  preview semua slide di kartu Admin (thumbnail daftar).
  Gagal ambil (Instagram menolak/internet mati) = slide
  tetap tampil preview cadangan foto gedung login yang
  sudah termuat + gradasi sama; kutipan PASTI/berita RSS,
  form sekali <1,2 dtk, gedung pan, dan login ringan utuh.
  Tidak ada gambar baru yang perlu ditempatkan terpisah:
  preview lahir di PC dari tautan Admin sendiri.
- **Preview slide Instagram sesuai link + cadangan manual
  (v3.26, Fayhsa 24 Des 2026 00:58 WIB menunjukkan
  postingan "Tolak Gratifikasi" — preview harus sesuai
  link itu)**: slide lama tanpa berkas unduhan dicoba
  SEGERA saat server start, halaman Admin dibuka, dan
  carousel login dimuat (jeda latar hanya 30 detik, tidak
  didobel), bukan menunggu sejam. Pengambilan diperkuat:
  header peramban wajar tanpa cookie/login, halaman utama
  gagal/tanpa og:image = halaman embed publik postingan
  yang sama (/p/<kode>/embed/, og:image lalu img CDN),
  host ketat anti-SSRF + batas ukuran/waktu v3.24 tetap.
  Hasil dicatat jujur (preview_alasan/preview_dicoba_pada):
  kartu Admin menampilkan status preview ada/belum +
  sumbernya + alasan gagal singkat, dengan tombol "Ambil
  ulang preview" khusus Admin TU yang memaksa sekarang.
  Pengambilan otomatis dari link adalah jalan utama; pintu cadangan terakhir: Admin TU unggah gambar preview
  manual per slide (JPG/PNG/WebP maks 5 MB, dikecilkan
  maks 720px JPEG lokal), bisa diganti/dihapus, dan
  MENGALAHKAN hasil unduhan. Berkas cache tiga varian:
  slide-<id>-manual.jpg > slide-<id>-unduhan.jpg >
  slide-<id>.jpg berkas lama/efektif warisan v3.24
  (termasuk pemulihan yang ditaruh langsung di PC — tidak
  pernah ditimpa unduhan); hapus slide membersihkan
  ketiganya, hapus manual kembali ke unduhan/lama.
  Endpoint publik tetap hanya slide aktif + gambar lokal
  lazy, gradasi transparan + login ringan v3.24 utuh,
  kelola khusus Admin TU server-side.
- **Submenu Admin lima panel (v3.25, Fayhsa 24 Des 2026
  00:44 WIB; menggantikan section bertumpuk v3.13)**:
  halaman Admin (admin-fonnte) ber-submenu persis desktop +
  HP — Komunikasi, Dokumen, AI, Tampilan Login, Catatan &
  Riwayat — tab adaptif v3.08 berikon, klik satu submenu
  hanya panel settingan itu yang tampil (panel-saja v3.06,
  tanpa refresh/gulir halaman panjang; panel lain tetap di
  DOM tersembunyi, isian tidak hilang, submenu terpilih
  bertahan sesudah simpan yang me-render ulang halaman).
  Tiap panel ber-ringkas status singkat di atasnya dari data
  existing (Komunikasi: WhatsApp/token/email aktif-tidak;
  Dokumen: konsep Surat Perintah aktif/belum diatur; AI:
  penyedia terpilih + fitur aktif; Tampilan Login: jumlah
  slide aktif + urutan carousel; Catatan: perubahan token
  tercatat — jujur kosong/memuat). Layout dalam berkelompok
  visual (kartu Fonnte + konsep Surat Perintah tidak
  menumpuk) TAPI rangkaian terkait tidak dipecah ke submenu
  lain: token WhatsApp + status pengingat + pesan uji + log
  pengiriman satu rangkaian di Komunikasi (log pindah dari
  Catatan v3.13), konsep Surat Perintah + riwayatnya di
  Dokumen, settingan AI satu kelompok, slide login +
  keterangan carousel berita di Tampilan Login, riwayat
  perubahan token di Catatan & Riwayat. Hanya penataan:
  fungsi, endpoint, hak akses (kelola hanya Admin TU;
  Kepala melihat status/log Komunikasi/Dokumen/Catatan,
  submenu AI/Tampilan Login tidak tampil baginya), token/
  API key tersamar, peringatan + konfirmasi Google, Mona,
  AI Sempurnakan, slide login v3.24, tema/font v3.23 utuh.
- **Menu Admin + kartu satu kolom (v3.27, Fayhsa 24 Des 2026
  01:08 WIB: "menu admin fonnte dan surat perinta diubah lah
  namanya, terus buatkan sub menu sesuai isinya, terus layout
  kartunya jangan berantakan gitu disusun satusatu aja ke
  bawah gak usah dibuat ada dua kolom gitu ya")**: nama menu
  sidebar, judul halaman, dan label modul Hak Akses menjadi
  "Admin" saja (id/route admin-fonnte dan hak akses tidak
  berubah; label lama Admin dan Konsep Surat Perintah
  nol sisa di permukaan). Lima submenu v3.25 sesuai isinya
  tetap (Komunikasi/Dokumen/AI/Tampilan Login/Catatan &
  Riwayat, klik hanya panel itu, rangkaian terkait tidak
  dipecah). Kartu di semua submenu Admin disusun satu-satu
  ke bawah SATU kolom penuh desktop + HP (grid dua kolom
  v3.13 ditimpa blok v3.27 khusus .admin-panel, termasuk
  grid bersarang konsep Surat Perintah), jarak antar kartu
  ritme jarak field v3.06, lebar baca maks 920px sejajar
  tab submenu supaya tidak melar. Hanya halaman Admin;
  halaman lain, fungsi, endpoint, hak Admin TU/Kepala
  tidak berubah.
- **Menu cepat Mona bisa disembunyikan (v3.28, Fayhsa
  24 Des 2026 01:10 WIB: "menu cepat di chat bot bisa di
  sembunyikan dan di munculkan ya biar kolom chatnya gak
  kekecilan keliatannya")**: tombol toggle kecil "Menu
  cepat" ber-chevron (aria-expanded/aria-controls) di atas
  chip pertanyaan cepat panel Mona; disembunyikan = area
  pesan membesar memakai ruangnya tanpa celah kosong,
  dimunculkan kembali seperti semula, transisi halus
  ringan hormati prefers-reduced-motion, pilihan diingat
  per perangkat (localStorage monalisa-mona-menu-cepat).
  Nama menu Admin (v3.27) menjadi "Admin API" di semua
  permukaan (sidebar, judul halaman, label modul Hak
  Akses, pesan error, aria submenu); id/route/hak tidak
  berubah
  tidak reset tiap buka panel/pindah halaman. Desktop +
  HP, terang + gelap, tidak menutupi kolom ketik/kirim,
  minimize + fungsi chat/AI lokal tidak berubah.
- **Sapuan tema + Mona persis preview (v3.29, Fayhsa
  24 Des 2026 01:17 WIB: "Bereskan semua sayang, tema +
  Mona persis preview"; dokumen PDF siap cetak tidak
  disentuh, sudah sesuai)**: sisa hardcode lama disamakan
  token preview v3.23 — consent asesmen layar aplikasi
  mode gelap terbaca (surface/ink/muted), navy grafik/
  peta/theme-color #16305c/#0f2347 + emas cerah #e7c65a,
  kartu perhatian/chip filter/role-card terpilih
  gold-soft + border gold, radius alert 14/kepala Profil
  360 20/keterangan-pipeline 16, CSS kritis login token
  preview, --border alias --line. Chatbot Mona desain
  persis preview-chatbot-mona: avatar foto Mona
  (public/mona.webp biner ditempatkan terpisah ke PC,
  belum ada = inisial M lingkaran navy), launcher "Tanya
  Mona / Siap membantu Bapak/Ibu" titik online hijau +
  badge merah jawaban baru, teaser sapaan sekali tampil
  tutup permanen per perangkat (localStorage
  monalisa-mona-teaser-ditutup), panel 392 maks 620
  radius 24 (HP 22) chat-bg berpola titik, header status
  Online + minimize dan tutup x, balon radius 18 sudut
  5 padding 11/15 lh 1,62 maks 78% pengguna solid
  #1d3d70 tanpa avatar pengguna, chip putih pastel-2
  (toggle menu cepat v3.28 tetap), input/kirim 48px
  placeholder + kaki panel preview, minimize minibar
  putih "Ketuk untuk melanjutkan obrolan", tutup kembali
  launcher, Escape minimize. Fungsi AI lokal/data asli/
  hak akses tidak berubah; print/PDF + logo asli
  dikecualikan, status semantik terpisah. Preview
  Instagram slide login/ganti password tampil penuh
  tidak terpotong (object-fit contain, latar buram
  gambar yang sama + gradasi transparan, judul terbaca,
  klik tetap ke Instagram). Caption postingan ikut
  tampil cuplikan maks 2 baris di bawah judul (dari
  og:description halaman/embed yang sama, awalan
  like/akun dibersihkan, simpan maks 600; slide lama
  dilengkapi saat ambil ulang/Admin dibuka; Admin bisa
  lihat/edit caption di kartu Tampilan Login, edit tidak
  tertimpa latar; tanpa caption tampil seperti semula).
- **Mona maksimal, tidak jatuh ke cadangan generik (v3.30,
  Fayhsa 24 Des 2026 01:30 WIB: chatbot belum maksimal,
  menjawab kalimat cadangan frontend)**: diagnosis —
  kalimat itu hanya keluar dari catch frontend saat
  permintaan gagal/timeout; pertanyaan pertama saat model
  dingin menunggu muat model + pemanasan + jawaban
  sekaligus (batas model 5 menit di atas antrean tanpa
  batas keseluruhan) sampai melewati batas browser
  6 menit, dan pertanyaan cara pakai (registrasi, Litmas,
  sprint, asesmen, Admin API, Sidang TPP, anev, kritik)
  belum dikenali lingkup. Perbaikan: panduan cara pakai
  9 topik + klien spesifik ("siapa PK klien X", termasuk
  nama PK dari data server) dijawab server langsung
  seketika tanpa model; data dijawab fakta server
  seketika, model lokal hanya menyusun kalimat bila
  sudah hangat + antrean kosong dengan batas 45 detik,
  gagal/timeout/karangan = jawaban server; model
  dipanaskan di latar saat server start + panel Mona
  dibuka (POST /api/chatbot-mona/panaskan); batas browser
  Mona 90 detik, sebab gagal dibedakan jujur (terlalu
  lama/sesi berakhir/sambungan terputus), Coba lagi
  mengulang pertanyaan terakhir persis tanpa duplikat
  balon pengguna. Mona tetap AI lokal saja, data sesuai
  hak akses (PK caseload sendiri), tidak mengarang.
  balon pengguna. Pertanyaan persis Fayhsa "wajib lapor
  hari ini mona" (+ varian besok/minggu ini) dijawab
  daftar hari itu dari data hak akses + status
  Terjadwal/Sudah hadir, fokus hari sesuai pertanyaan.
- **Mona paham rentang pengakhiran + sanjungan (v3.35,
  Fayhsa 24 Des 2026 02:08-02:09 WIB)**: intent
  pengakhiran paham tahun besok/depan, tahun tertentu
  (2027), tahun ini, bulan tertentu, 30/90 hari; tanpa
  rentang = terdekat 30 hari. Jawab jumlah + daftar nama
  + tanggal berakhir urut tanggal sesuai hak akses (PK
  caseload sendiri), maks 15 + sisa disebut, jujur kosong.
  Koreksi lanjutan sesi panel yang sama ("bukan tahun
  2027 maksudnya") dipahami dari riwayat pertanyaan sesi
  itu (teks saja, tidak disimpan); tanpa riwayat pun
  tahun + berakhir/klien dikenali. Sanjungan/pujian/
  terima kasih dijawab ramah sopan bervariasi wajar +
  tawaran bantuan berikutnya, tidak di luar cakupan.
  Batasan wajar: sopan hangat secukupnya, tidak genit/
  berlebihan/romantis, tidak mengaku manusia/perasaan,
  tetap asisten kerja Bapas; pribadi/romantis/rayuan
  diarahkan halus ke bantuan Monalisa; data hanya hak
  akses, keputusan hukum petugas/pejabat, tidak mengarang.
  Data pengguna dijawab detail jangan menyerah (klien
  berjalan/aktif/berakhir, wajib lapor, tenggat, beban,
  anak/dewasa, PK/status layanan klien, Sidang TPP,
  tugas pengguna); ambigu tanya balik nama/rentang.
  Sapaan Bapak/Ibu/nama sesuai jenis kelamin pegawai
  tercatat (Admin TU isi di Manajemen User), tidak
  menebak; wawasan Bapas/pemasyarakatan/PK luas panduan
  terkunci + prompt, tanpa karang pasal/keputusan.
- **Mona klien spesifik bernama + sapaan (v3.40, Fayhsa
  24 Des 2026 02:34 WIB)**: pertanyaan menyebut nama klien
  (kapan berakhir, status, PK-nya siapa, wajib lapor kapan,
  program/kedudukan) dijawab data klien itu sesuai hak akses
  — nama, tanggal berakhir persis (belum tercatat dijawab
  jujur), status Aktif/Belum Aktif/Berakhir, PK penanggung
  jawab; kata berakhir + nama = spesifik, bukan rentang
  generik 30 hari (rentang tahun/bulan tetap generik).
  Nama mirip ambigu diminta memilih; tidak ditemukan di hak
  akses dijawab jujur menyebut nama yang dicari. Sapaan
  halo/hai/selamat pagi dijawab sapaan balik ramah + tawaran
  bantuan, bukan terima kasih; panggilan "sayang" dijawab
  batasan wajar sopan hangat tidak genit. Sapaan pengguna
  Bapak/Ibu/nama sesuai jenis kelamin tercatat (v3.35).
  Dua kategori (Fayhsa 02:37 WIB): terkait Monalisa
  (data klien/Litmas/layanan/menu/cara pakai/Bapas)
  dijawab detail akurat jangan nyerah, intent diantisipasi
  seluasnya; di luar itu diayun mengikuti alur sebentar
  ramah agak gaul dikit sopan kantor lalu diarahkan
  kembali ke Monalisa, jangan kaku menolak di luar
  cakupan. Sensitif/hukum/keputusan batasan wajar tetap.
  Model AI lokal siaga terus dipanaskan (Fayhsa 02:42
  WIB): tidak dilepas idle selama saklar AI aktif,
  dipanaskan saat server start, watchdog berkala +
  proses mati dinyalakan lagi otomatis. **Satu proses
  AI lokal bersama dua instance (v3.65, Fayhsa 24 Des
  2026 21:46 WIB memilih "Satu")**: utama 3001 +
  migrasi 3002 memakai satu llama-server di port
  bersama 18081 (env MONALISA_AI_PORT memindah untuk
  keduanya), bukan satu proses per instance v3.37 yang
  memakan RAM model dua kali; instance yang menemukan
  server bersama sehat mengadopsi tanpa spawn/pemanasan
  ulang, pemilik proses yang memanaskan, proses bersama
  mati dinyalakan lagi tepat satu (pengadopsi mengambil
  alih bila pemilik berhenti), saklar AI mati di satu
  instance tidak mematikan model instance lain, antrean
  maks 5 per instance existing, satu slot model.
- **Admin API submenu judul + ikon saja (v3.43, Fayhsa
  24 Des 2026 03:14 WIB screenshot desktop chip info tab
  berantakan terpotong kanan)**: tab submenu Admin API
  desktop + HP hanya judul + ikon, tanpa chip/info
  tambahan di tab (ringkasan status tetap di panel isi
  bawah); transisi tab adaptif seperti HP — aktif
  melebar halus pastel navy-emas ikon+label, tidak aktif
  ringkas (HP ikon saja), semua submenu muat tanpa
  terpotong, klik hanya panel berganti tanpa refresh,
  pilihan diingat, isi kartu section tidak berubah.
- **Mona nama klien disebut langsung dijawab (v3.42,
  Fayhsa 24 Des 2026 02:54 WIB)**: pertanyaan menyebut
  nama klien (termasuk bin/binti, "si X", "kamu tau X
  gak", "cek klien X dong", "X itu siapa") langsung
  dijawab data klien itu sesuai hak akses ringkas detail
  (nama, status, kedudukan/program, PK, tanggal berakhir,
  wajib lapor berikutnya, Litmas berjalan bila ada),
  bukan ayun generik/tanya balik menu. Pencocokan nama
  longgar cerdas (urutan kata bebas, bin/binti opsional,
  singkatan/awalan) di dalam scope hak akses saja;
  ambigu nama mirip diminta memilih nama-namanya, tidak
  ditemukan jujur menyebut nama dicari + saran ejaan.
  Tanya balik menu hanya bila benar-benar tidak ada
  nama/rentang/topik.
  Pertanyaan data boleh lama asal akhirnya ada jawaban
  detail (Fayhsa 02:55 WIB): penenang sopan agak gaul
  akrab berganti-ganti selama menunggu, batas tunggu
  diperpanjang wajar (browser 6 menit), gagal pun jujur
  + Coba lagi mengulang pertanyaan sama. Mona pakai
  aku/kamu: sapaan Bapak/Ibu/nama di awal boleh tetap,
  sesudahnya kamu/aku, sapu saya/Bapak/Ibu berulang di
  jawaban/penenang/panduan (nama menu Tugas Saya dsb
  utuh).
- **Mona H-7 dijawab daftar + PK (v3.44, Fayhsa
  24 Des 2026 03:17 WIB)**: H-7/H-3/H-1/H+7 dan
  "h minus 7" = klien berakhir dalam rentang hari itu,
  dijawab daftar nama + tanggal berakhir + PK-nya siapa
  (seminggu lagi/7 hari ke depan/bulan ini-depan/tahun
  ini-depan sama); kata wow/sanjungan pembuka tidak
  mengalihkan intent data, lingkup generik tidak dibajak
  pencocokan nama kecuali nama disebut, token satu
  huruf/angka bukan nama. Nama ambigu cukup nama +
  pembeda wajar (kategori/program/PK), nomor register
  mentah tidak ditampilkan.
  Pertanyaan data daftar (H-7, wajib lapor, tenggat,
  berakhir) dijawab tabel rapi tema Mona di balon —
  kolom menyesuaikan intent, kepala jelas, jumlah total
  disebut, gulir samping di HP; jawaban tunggal/ngobrol
  tetap teks biasa.
  Sapaan/obrolan ringan tidak memunculkan penenang cek
  data (penenang hanya pertanyaan data), nama/jabatan
  pengguna tidak diulang tiap kalimat. Bekal contoh
  percakapan + panduan tanya-jawab Monalisa (few-shot
  sapaan, cek klien bernama, rentang berakhir, wajib
  lapor, tenggat, luar topik diayun, sanjungan, batasan;
  contoh nama karangan, tanpa data klien asli) masuk
  arahan Mona — bekal contoh, bukan latih ulang model.
- **Ingatan Mona (v3.45, Fayhsa 24 Des 2026
  03:19-03:20 WIB)**: riwayat panel tersimpan per pengguna
  di perangkat itu saja (localStorage berkunci pengguna,
  maks 30 pesan, teks dipotong, tabel daftar tidak ikut
  disimpan, tombol hapus obrolan di kepala panel; akun
  lain di perangkat sama tidak membacanya, tidak masuk
  database/audit, tidak ke Google). Konteks intent
  terakhir (rentang, nama klien, daftar terakhir,
  kategori) dipakai pertanyaan lanjutan pendek
  ("pknya siapa?", "yang tahun depan?", "terus yang
  anak?", "dia kapan wajib lapornya?") dan koreksi
  pengguna dipahami; server hanya menerima konteks perlu
  (12 pesan terakhir) tanpa menyimpannya, hak akses data
  tetap disaring server. Sapaan dengan riwayat ada
  melanjutkan obrolan, tidak mengulang dari nol.
- **Mona hari libur + penjamin klien (v3.46, Fayhsa
  24 Des 2026 03:34 WIB lingkup libur, 03:35-03:36 WIB
  penjamin "Pake dong")**: Mona menjawab hari ini/besok/
  tanggal disebut libur atau hari kerja (jenis + keterangan
  persis kalender), libur/cuti bersama terdekat berikutnya,
  daftar libur/cuti bersama bulan/tahun disebut (tabel
  Tanggal/Hari/Jenis/Keterangan), dan hari kerja berikutnya
  — dari kalender SKB 2026-2027 satu sumber existing yang
  sama dengan hitungan tenggat/wajib lapor/H-7 (Sabtu/
  Minggu + libur nasional + cuti bersama = non-kerja,
  tanpa tabel kedua). Tahun di luar tabel dijawab jujur
  belum tercatat (Sabtu/Minggu tetap dijawab), tanggal
  Idul Fitri/Idul Adha/awal Ramadan ber-catatan bisa
  bergeser sidang isbat. Tombol cepat "Libur terdekat"
  format data server; pertanyaan bebas AI lokal + penenang
  + verifikasi anti-karangan; lanjutan konteks ("yang
  Januari?") nyambung. "Cuti bersyarat" klien bukan cuti
  bersama, "wajib lapor besok siapa" tetap wajib lapor.
  Penjamin klien disebut namanya ("penjamin si X siapa",
  alamat/nomor HP penjamin X, lanjutan "penjaminnya
  siapa?"/"alamatnya?") dijawab penjamin AKTIF klien itu
  (nama + hubungan + alamat tercatat + nomor HP, tabel
  detail server) hanya dalam hak akses penanya yang sama
  dengan klien spesifik (PK caseload sendiri); ambigu =
  pilihan + nomor registrasi tanpa alamat/nomor, di luar
  hak akses jujur tidak ditemukan tanpa membocorkan,
  penjamin kosong/field kosong jujur belum tercatat +
  arahan Profil Klien/Wizard Registrasi. Panduan umum
  penjamin tetap pertanyaan cara tanpa nama. Jawaban
  penjamin beralamat/nomor HP TIDAK disimpan riwayat
  browser (placeholder saja), tidak masuk database/audit/
  ai_log isi chat, tidak ke Google (Mona tetap lokal).
- **Mona pertanyaan data tidak tertelan panduan (v3.47,
  laporan Fayhsa 24 Des 2026 09:10 WIB: "klien aktif
  bimbingan yang berakhir tahun depan siapa aja?" dijawab
  panduan pembimbingan)**: akar masalah kata pemicu
  panduan "apa" tanpa batas kata ikut menangkap "siapa"
  dan aturan panduan berjalan sebelum lingkup data.
  Perbaikan menyeluruh: pemicu "apa" panduan/bantuan
  wajib berbatas kata (\bapa\b) di semua aturan panduan
  (kuhp/reintegrasi/pengawasan/pendampingan/pembimbingan/
  persuratan/asesmen/penjamin/izin/arsip/bantuan),
  pertanyaan berpenanda data (siapa/daftar/berapa/
  berakhir/pengakhiran/tahun/berjalan/belum/jadwal;
  "kapan" bukan penanda, "KUHP baru berlaku kapan"
  tetap panduan) +
  topik layanan masuk lingkup datanya (pengakhiran
  rentang tahun depan/tertentu/bulan depan,
  klien-berjalan, data-ambigu untuk layanan tanpa
  lingkup daftar khusus), kata layanan bukan nama klien
  ("klien pembimbingan berakhir 2028 siapa" = daftar
  pengakhiran, bukan spesifik). Panduan murni ("pembimbingan
  itu apa", "apa itu klien aktif bimbingan", "jelaskan
  pembimbingan", "beda pendampingan dan pembimbingan
  apa") tetap panduan server langsung. Sapaan panduan
  konsisten gender tercatat + aku-kamu, penutup
  "... ya, Bapak/Ibu." menjadi "ya." (tidak lagi
  "ya, kamu"). Konteks lanjutan v3.45 utuh ("yang tahun
  2028?" sesudah daftar pengakhiran 2027).
- **CMS landing page publik + API publik + menu publik
  (v3.48, Fayhsa 24 Des 2026 09:32 WIB isi landing diatur
  Admin "kayak cms lah" + Hubungi Kami + html dan API-nya;
  09:33 WIB landing jangan terlalu panjang, buatkan menu)**:
  submenu keenam **Landing Page** di Admin API (tab ikon +
  judul saja v3.43, desktop + HP sama) — kelola hanya
  ADMIN_TU server-side, Kepala hanya ringkasan status
  (pola Admin API existing), peran lain ditolak. Isi CMS
  bukan data klien: berita/kegiatan (judul, isi ringkas,
  kategori Kegiatan Bimker/Kegiatan Bimkemas/Pengumuman/
  Berita, tanggal, foto unggahan terkompresi, tautan
  opsional, aktif/nonaktif, urut), pejabat (nama, jabatan,
  foto, urut, aktif/nonaktif), Hubungi Kami (alamat/lokasi
  kantor, nomor layanan, WhatsApp layanan, pos-el, jam
  layanan, tautan peta, Instagram/Facebook/YouTube/TikTok/X),
  sambutan/profil singkat. Validasi server lib/landing-v348.js:
  teks dibatasi, tautan hanya http/https utuh
  (javascript:/data:/relatif ditolak), tanggal tidak masa
  depan, unggahan JPG/PNG/WebP maks 5 MB dicek magic bytes
  + dikecilkan lokal (berita 1280px, pejabat 720px, JPEG;
  berkas data/landing-foto/ di luar GitHub), audit id saja
  tanpa judul/nama/isi. Bawaan Hubungi Kami dari config
  instansi (alamat/telepon/pos-el resmi), media sosial
  kosong sampai Admin TU mengisi (tidak dikarang).
  **API publik** GET /api/publik/landing tanpa login hanya
  isi CMS aktif + slide Instagram aktif v3.22 + berita
  pemasyarakatan tersaring v3.20 + hitungan pengunjung
  agregat, cache publik 60 detik; foto publik hanya yang
  aktif. Statistik agregat klien (Aktif Bimbingan + Litmas
  selesai tahun ini, definisi sama endpoint statistik
  v2.27) **bawaan MATI**, saklar Admin TU — dinyalakan
  hanya sesudah definisi angka disamakan laporan resmi.
  **Halaman publik** GET /landing (public/landing.html,
  disajikan Monalisa sendiri) ber-menu tempel Beranda/
  Profil/Layanan/Berita & Kegiatan/Pejabat/Statistik/
  Hubungi Kami/Login Monalisa yang menggulir ke bagiannya
  (satu halaman ber-menu, bukan guliran tanpa arah; HP
  tombol Menu membuka daftar, bagian aktif ditandai),
  tema navy-emas gaya baru v3.23 + font lokal, peta SVG
  8 kecamatan menyala bergantian, garis alur Litmas
  menggambar saat digulir, enam kartu layanan tilt 3D
  ringan, carousel berita CMS + Instagram, pejabat CMS,
  Hubungi Kami lengkap, gelap/terang per perangkat,
  reduced-motion dihormati, render textContent (isi CMS
  di-escape). Statistik pengunjung hari ini/bulan ini/
  total dihitung server sendiri agregat per hari halaman
  publik saja (tabel landing_kunjungan, tanpa IP/
  identitas, kunjungan aplikasi internal tidak terhitung).
  Pantau Litmas berkode akses BELUM dibangun (paket
  tersendiri, kode lewat WhatsApp penjamin): halaman
  publik menyebut segera hadir apa adanya, tanpa isian
  kode yang menjanjikan palsu. Tanpa data klien di
  halaman/API publik, tanpa dependensi baru.
- **Root elbar.my.id jadi landing + seed CMS + Mona
  pencabutan (v3.49, Fayhsa 24 Des 2026 pagi: route
  Published application elbar.my.id + www ditambahkan ke
  tunnel, landing dilihat langsung di elbar.my.id; isi
  awal dari siapkerjabapas.id; laporan 09:39 WIB "ada yang
  pencabutan belum klien saya?" dijawab ringkasan
  caseload)**: GET / hanya untuk Host publik persis
  elbar.my.id/www yang BELUM login menampilkan landing
  publik (lib/landing-v349.js hostPublikLandingV349);
  petugas sudah login (sesi aktif) tetap masuk aplikasi
  (sejak v3.56 root Host publik selalu landing),
  Host lain (subdomain dev/monalisa, localhost) tidak
  berubah — belum login tetap halaman login. Landing
  khusus pelayanan publik (Fayhsa 24 Des 2026 10:15-10:16
  WIB: login jangan di page, landing khusus pelayanan
  publik, "gak usah bawa monalisa"): tanpa nama/logo/
  kepanjangan Monalisa dan tanpa tautan login sama
  sekali, identitas Bapas Jakarta Barat/ELBAR saja;
  petugas masuk lewat alamat internalnya sendiri. Statistik pengunjung
  hanya kunjungan landing (/landing + root Host publik),
  login/aplikasi internal tidak terhitung. Seed awal CMS
  sekali + idempoten saat server start (penanda
  pengaturan landing_seed_v349, tiap bagian hanya bila
  kosong/belum diatur, ubahan Admin TU tidak pernah
  ditimpa): 13 pejabat siapkerjabapas.id nama+jabatan saja
  tanpa NIP/pangkat, Hubungi Kami alamat Jalan Palmerah
  Barat V No.12 (dikunci Fayhsa) + telepon (021) 5483734 +
  WhatsApp 0851-8334-3040 + pos-el kop resmi
  bapas.jakbar@kemenimipas.go.id (bukan Gmail situs) + jam
  layanan + peta + Instagram/Facebook/TikTok/Twitter
  (YouTube situs placeholder rusak, tidak di-seed), 6
  kegiatan Bimker pelatihan terbaru judul+tanggal persis.
  Mona lingkup **pencabutan**: klien scope penanya yang
  pembimbingannya dicabut (pengakhiran satu pintu alasan
  Cabut existing, saring tahun bila disebut) + klien
  pernah pembimbingan lewat tanggal berakhir yang
  pengakhirannya belum tercatat, tabel
  Klien/Berakhir/PK/Status, kosong jujur, kebocoran
  antar-PK tertutup; panduan murni "pencabutan itu apa"
  tetap panduan-pencabutan. Keputusan pencabutan tetap
  pejabat berwenang.
- **Peta landing data API + foto pejabat (v3.50, Fayhsa
  24 Des 2026 10:26-10:27 WIB: map disesuaikan datanya
  pakai API, foto pejabat semua ditampilkan, ambil dari
  mana saja/siapkerja boleh)**: API publik landing
  memuat peta agregat Aktif Bimbingan per 8 kecamatan
  dari partisi scope global yang sama dengan peta
  sebaran internal (lib/landing-v350.js), HANYA angka
  agregat tanpa nama/alamat/nomor klien; mengikuti
  saklar statistik Admin TU v3.48 bawaan MATI — mati =
  peta wilayah tanpa angka dan hitungan tidak dilakukan,
  menyala = pin angka + tooltip agregat di landing.
  Foto pejabat seed dari file landing kiriman Fayhsa
  (10 dari 13; tiga Kepala Urusan Fabry/Aep/Yekti tidak
  ada fotonya di sumber yang bisa dibaca, tampil
  inisial sampai Admin TU unggah lewat CMS): berkas
  biner tidak ikut push, dipasang terpisah ke
  data/landing-foto/seed-v350/ kedua instance PC,
  seed server menghubungkan per pejabat sekali +
  idempoten (penanda per pejabat hanya sesudah
  terhubung/sudah berfoto Admin TU; berkas belum
  dipasang tidak mengunci, ubahan/hapusan Admin TU
  tidak ditimpa/dihidupkan lagi). Landing tetap khusus
  pelayanan publik tanpa Monalisa, tanpa Siap Kerja,
  tanpa login.
- **Menu Login Petugas landing + Mona identitas/nama
  pendek/nama mirip (v3.51, Fayhsa 24 Des 2026 10:55 WIB
  butir menu "Login Petugas" di ujung menu oke; laporan
  10:51 WIB "coba kasi tau aku identitas yasin hambali"
  dan "rafa putra" saja dijawab mengambang; nama hampir
  mirip dideteksi di data caseload user)**: landing
  publik elbar.my.id tetap khusus pelayanan publik tanpa
  nama/logo Monalisa dan tanpa Siap Kerja, satu-satunya
  pengecualian butir menu **Login Petugas** di ujung menu
  navigasi publik (desktop + menu HP) menaut
  https://monalisa.elbar.my.id/ (v3.52, Fayhsa 24 Des
  2026 11:14 WIB; sebelumnya /login alamat sama) —
  tidak ada tombol login di badan halaman/
  hero. Mona: frasa identitas/profil/data klien/info +
  nama orang = klien-spesifik bernama lingkup existing
  (nama, kategori, PK, status, wajib lapor, berakhir,
  layanan; tanpa NIK/alamat/nomor di luar lingkup itu,
  penjamin tetap lingkup penjamin v3.46); pesan nama
  pendek polos 2-4 kata inti (bin/binti boleh) dicoba
  klien-spesifik dalam hak akses, sapaan/panduan/layanan/
  sanjungan tidak ditelan. Nama hampir mirip dideteksi
  hanya di caseload/hak akses penanya persis menu:
  ejaan beda satu huruf/sisipan ("putera" -> "putra"),
  nama sebagian/depan saja, nama tengah hilang, urutan
  kata bebas, bin/binti tidak disebut; ambang ketat
  (kata minimal 4 huruf, jarak edit maks 1, kata mirip
  wajib jangkar persis/awalan kecuali pencarian satu
  kata panjang, skor mirip di bawah persis/awalan).
  Satu yang mirip dijawab kliennya + catatan jujur ejaan
  beda dan nama mirip yang ditemukan; beberapa yang
  mirip = pilihan nama + nomor registrasi + pembeda
  wajar (mengoreksi v3.44 khusus ambigu nama mirip);
  tidak ketemu jujur + saran ejaan/nama lengkap. Nama
  mirip caseload PK lain tidak pernah tampil/bocor.
  Sapaan gender + aku-kamu, konteks lanjutan, penenang
  data tetap. Jawaban pengalihan obrolan bebas nyambung
  konteks terakhir (koreksi Fayhsa 24 Des 2026 10:57
  WIB kalimat lama kaku tidak mengikuti percakapan):
  template lama dihapus semua jalur, topik/nama yang
  baru dibahas disebut, alur dilanjutkan sebentar
  aku-kamu akrab natural, nama penanya tidak diulang,
  tanpa klaim sombong/kaku, baru diarahkan halus balik
  ke data/menu; lanjutan ambigu sesudah klien tertentu
  ("terus gimana?") ditafsirkan ke klien itu dulu.
- **Tautan Login Petugas landing ke alamat aplikasi
  petugas (v3.52, Fayhsa 24 Des 2026 11:14 WIB)**:
  butir menu Login Petugas di ujung menu landing publik
  elbar.my.id (desktop + menu HP) menaut persis
  https://monalisa.elbar.my.id/, bukan /login alamat
  sama. Tetap hanya di menu; badan halaman landing
  tanpa nama/logo Monalisa (alamat tautan itu sendiri
  pilihan Fayhsa) dan tanpa Siap Kerja. Rute /login
  existing tidak dihapus di Host aplikasi; di Host
  publik ditutup sejak v3.56.
- **Landing peta bebas kotak bergradasi + ikon ELBAR
  (v3.53, Fayhsa 24 Des 2026 11:27-11:28 WIB)**:
  catatan peta "Angka pada pin: ... Batas wilayah:
  Badan Informasi Geospasial (BIG), indikatif."
  dihapus dari tampilan landing (atribusi BIG tetap di
  berkas GeoJSON); peta GeoJSON landing tanpa
  kotak/kartu berbingkai, melebar memenuhi lebar
  bagian halaman, kecamatan gradasi warna navy-emas
  gaya baru, label + pin angka saklar statistik +
  ketuk kecamatan tetap. Ikon/logo ELBAR resmi
  (maskot elang berseragam PASTI BISA, asli dari file
  kiriman Fayhsa, tidak digambar ulang) tampil di
  menu + hero landing; berkas public/logo-elbar.webp
  biner dipasang terpisah ke PC seperti foto pejabat
  v3.50. Landing tetap tanpa Monalisa/Siap Kerja,
  menu Login Petugas ke https://monalisa.elbar.my.id/.
- **Logo ELBAR landing bergradasi (v3.54, Fayhsa
  24 Des 2026 11:28 WIB: "pake gradasi gitu ya logo
  elbarnya")**: logo ELBAR resmi di menu + hero
  landing diberi bingkai/cincin gradasi conic
  navy-emas gaya baru + cahaya lembut di belakangnya
  (hero berputar sangat pelan, reduced-motion
  dihormati); gambar logo aslinya utuh persis, tidak
  diubah/dipotong/digambar ulang. Menyerap v3.53
  yang belum push. Berkas biner
  public/logo-elbar.webp tetap dipasang terpisah ke
  kedua instance PC sesudah push. Sisanya tidak
  berubah: peta gradasi tanpa kotak, tanpa catatan
  peta, menu Login Petugas, bersih Monalisa/Siap
  Kerja.
- **Foto kegiatan Bimker landing bergradasi di kotaknya
  (v3.55, Fayhsa 24 Des 2026 11:34 WIB mengutip enam
  kartu Kegiatan Bimker seed: "ini pakein foto dengan
  gradasi ya di kotaknya")**: enam berita Bimker seed
  v3.49 berfoto dari file landing kiriman Fayhsa
  (foto kegiatan sejenis — tata boga, barber, gedung
  resmi untuk Satpam yang fotonya tidak ada di sumber
  yang bisa dibaca; bukan foto persis acaranya, Admin
  TU bisa mengganti lewat CMS), berkas biner dipasang
  terpisah ke data/landing-foto/seed-v355/ kedua
  instance PC, seed server menghubungkan per berita
  sekali + idempoten (penanda per berita hanya sesudah
  terhubung/sudah berfoto Admin TU; ubahan/hapusan
  Admin TU tidak ditimpa/dihidupkan lagi). Kartu
  Berita & Kegiatan landing bertepi gradasi navy-emas,
  foto berlapisan gradasi transparan + garis emas di
  bawahnya, kartu tanpa foto bergradasi, carousel
  konsisten; teks terbaca gelap/terang, HP tidak
  overflow, reduced-motion dihormati. Sisanya tidak
  berubah: peta gradasi tanpa kotak, logo ELBAR
  bergradasi, menu Login Petugas, bersih
  Monalisa/Siap Kerja.
- **Alamat login publik ditutup (v3.56, Fayhsa 24 Des
  2026 15:20 WIB: "https://elbar.my.id/login alamatnya
  jangan pake ini lagi ya... Tadi saya buka masih bisa
  nih")**: Host publik elbar.my.id/www khusus
  pelayanan publik — yang lewat hanya landing + asetnya
  sendiri (logo ELBAR, GeoJSON peta, font) + API publik
  /api/publik/* (isi CMS aktif/agregat). /login,
  /index.html, aset aplikasi statis, alamat tak dikenal
  (fallback index, termasuk ganti password di dalam
  aplikasi) di Host publik diarahkan 302 ke
  https://monalisa.elbar.my.id/; API petugas (login/
  2FA/logout/ganti password/dll) di Host publik dijawab
  404 umum. Root Host publik selalu landing walau sesi
  petugas aktif. Host aplikasi internal
  (monalisa/dev/localhost) tidak berubah: /login tetap
  halaman login, carousel/ganti password/sesi utuh.
  Menu Login Petugas landing tetap satu-satunya pintu
  petugas dari landing.
- **Refaktor UI/UX landing publik palet logo Elang
  Barat (v3.57, Fayhsa 24 Des 2026 15:50 WIB:
  "landing pagenya di refaktor ui dan uxnya lebih
  professional lagi ya warnanya ambil dari logo elang
  barat itu, fitur dan tampilannya dibuat lebih unik
  dan menarik ya dari mulai header konten sampai
  footer")**: tampilan saja, isi/fitur/CMS/API tidak
  berubah perilakunya, menyerap v3.56 yang belum push.
  Palet landing dari sampel piksel logo ELBAR asli:
  navy cincin #002050/#00264d, emas "BISA" #e8b860,
  merah perisai WBK #701010/#8f1620 (aksen hemat),
  abu seragam; variabel --elbar-* di landing.html,
  variabel lama --navy/--emas menunjuk palet itu.
  Header: pita atas resmi + menu tempel bertepi emas,
  penanda aktif garis bawah, bayangan saat menggulir,
  menu HP ringkas, Login Petugas tetap di ujung menu
  ke https://monalisa.elbar.my.id/. Hero motif sinar
  matahari logo + chip ringkasan, peta GeoJSON
  gradasi palet logo melebar tanpa kotak tetap.
  Konten: kicker tiap bagian, kartu layanan bernomor,
  pejabat pertama (Kepala) menonjol, kartu berita
  hover angkat + foto zoom, statistik bertepi
  gradasi merah-emas, pantau Litmas segera hadir
  jujur tetap, saklar statistik tetap. Footer
  profesional tiga kolom (merek + jelajahi + hubungi
  kami) + hak cipta + tombol kembali ke atas, tautan
  lewati ke isi, fokus terlihat. Logo asli utuh tidak
  diubah/digambar ulang, gelap/terang terbaca, HP
  tidak overflow, reduced-motion dihormati, tanpa
  dependensi/CDN baru. Landing tetap khusus pelayanan
  publik tanpa Monalisa, tanpa Siap Kerja; /login
  Host publik tetap diarahkan v3.56.
- **Pola interaktif 21st.dev landing ELBAR, responsive
  wajib (v3.58, Fayhsa 24 Des 2026 15:55-15:56 WIB:
  cari di 21st.dev yang cocok buat landing ELBAR,
  interaktif stylish professional, "Pastinya mesti
  responsive ya")**: pola komponen 21st.dev (aslinya
  React/Tailwind) dibangun ulang ringan vanilla di
  public/landing.html, tanpa React/Tailwind/CDN/
  dependensi baru, palet logo Elang Barat v3.57 tetap.
  Enam pola: hero gradasi mengikuti kursor + partikel
  melayang halus (motif sinar logo + peta GeoJSON
  gradasi melebar tanpa kotak tetap), kartu spotlight
  mengikuti kursor (layanan + berita & kegiatan),
  bento grid enam layanan petak tidak seragam, angka
  statistik menghitung naik saat terlihat (pengunjung
  + agregat saklar), marquee nilai PASTI BISA +
  delapan kecamatan, footer wordmark ELBAR besar
  gradasi. Responsive wajib HP kecil/HP besar/tablet/
  desktop: tidak overflow mendatar, menu HP ringkas,
  bento runtuh dua lalu satu kolom, marquee tidak
  memotong teks penting, partikel/spotlight mati di
  sentuh, tipografi cair, sasaran ketuk cukup besar.
  Gelap/terang terbaca, prefers-reduced-motion
  dihormati (marquee/partikel/angka berhenti),
  cepat di HP. Isi/CMS/API/saklar statistik/pantau
  segera hadir/menu Login Petugas/bersih
  Monalisa-Siap Kerja tidak berubah perilaku.
- **Kontras tombol kuning/emas landing (v3.59,
  Fayhsa 24 Des 2026 16:28 WIB: "Warnanya gak
  dirubah itu tombol kuning tulisannya ga
  keliatan")**: akar masalah aturan tautan tema
  gelap berwarna emas-cerah menimpa tulisan tombol
  emas (emas di atas emas, kontras ±1,2:1). Aturan
  hidup: tulisan di atas emas/kuning landing selalu
  navy gelap palet logo Elang Barat (kontras
  ±9,5:1) di tema terang DAN gelap — tombol hero
  Lihat Layanan, Buka di Peta, menu Login Petugas,
  tautan lewati ke isi, lencana pantau Segera
  Hadir; tombol navy bertulisan putih (Hubungi
  Kami garis, media sosial, carousel, saringan
  aktif), hover/fokus tetap terbaca dan cincin
  fokus tombol emas navy terlihat. Sapuan seluruh
  permukaan landing, bukan satu tombol. Palet
  logo, pola interaktif + responsive v3.58,
  isi/CMS/API/menu Login Petugas/bersih
  Monalisa-Siap Kerja tidak berubah. Tampilan HP
  landing diperkuat sekalian (Fayhsa 24 Des 2026
  16:29 WIB di HP masih sama saja): hero HP logo
  gradasi besar di tengah + chip emas menyala,
  bento satu kolom beraksen gradasi statis
  pengganti spotlight sentuh (kartu layanan
  pertama navy penuh, aksen kiri emas/merah
  bergantian, nomor besar), marquee lebih besar,
  kartu pejabat pertama navy juga di HP, angka
  statistik + wordmark footer ELBAR menonjol;
  tetap responsive ringan + reduced-motion.
- **Pejabat landing model Unit Kerja, semua foto
  muncul (v3.60, Fayhsa 24 Des 2026 16:47 WIB:
  halaman Unit Kerja siapkerjabapas.id "buat juga
  kek gini modelnya designnya versi monalisa, itu
  semua foto muncul deh")**: bagian Pejabat landing
  berjenjang seperti model Unit Kerja — Kepala
  Bapas menonjol di atas (kartu navy gradasi +
  lencana), baris Kepala Seksi + Kepala Sub Bagian
  Tata Usaha, lalu Kepala Subseksi + Kepala Urusan,
  berlabel jenjang + garis penghubung gradasi;
  jenjang diturunkan dari jabatan CMS existing
  (lib/landing-v360.js jenjangPejabatV360, cermin di
  landing.html; jabatan di luar pola masuk jenjang
  terakhir), CMS Admin TU tetap mengatur
  nama/jabatan/foto/urutan. Desain palet logo
  Elang Barat + gradasi + spotlight v3.57-v3.59,
  foto potret berbingkai emas, responsive
  HP/tablet/desktop, gelap/terang, reduced-motion.
  Semua 13 pejabat seed berfoto dari halaman Unit
  Kerja (termasuk tiga Kepala Urusan Fabry/Aep/
  Yekti yang sejak v3.50 inisial): berkas biner
  dipasang terpisah ke data/landing-foto/seed-v360/
  kedua instance PC, seed server menghubungkan per
  pejabat sekali + idempoten (penanda
  landing_foto_v360_*; foto seed lama v3.50 boleh
  diganti foto Unit Kerja bila isi berkasnya persis
  seed lama, foto yang diganti/dihapus Admin TU
  tidak ditimpa/dihidupkan lagi, berkas belum
  dipasang tidak mengunci). Publik hanya nama +
  jabatan + foto — NIP/pangkat sumber Unit Kerja
  sengaja tidak diambil/ditampilkan. Sisanya tidak
  berubah: hero/peta/bento/marquee/angka/footer
  wordmark, tombol emas kontras, menu Login
  Petugas, bersih Monalisa/Siap Kerja, /login Host
  publik diarahkan.
- **Landing model desain siapkerjabapas.id, objek
  pelayanan publik saja (v3.61, Fayhsa 24 Des 2026
  16:54-16:58 WIB: "Dibuat aja kayak
  siapkerjabapas.id ya" lalu "desain dan yang perlu
  aja objeknya kan pelayanan publik, siap kerjanya
  gak usah dibawa")**: menyerap v3.60 yang belum push.
  Model + objek perlu situs resmi diambil, nama/
  program Siap Kerja TIDAK dibawa (keputusan lama
  tetap; gambar pengumuman sumber berlogo program itu
  sengaja tidak dipakai). Menu landing Beranda/Profil/
  Unit Kerja/Layanan/Pelatihan & Kegiatan/Mitra/
  Statistik/Hubungi Kami + Login Petugas ujung;
  bagian Pejabat berjenjang v3.60 jadi Unit Kerja,
  berita/kegiatan jadi Pelatihan & Kegiatan.
  Pengumuman menonjol sesudah hero, statistik
  keberhasilan reintegrasi agregat (awal klien
  bekerja 583 + berwirausaha 100 dari situs resmi)
  angka menghitung naik + sektor pekerjaan agregat
  grafik batang gradasi (10 terbanyak), pelatihan
  kerja 2026 berfoto gradasi (11 pelatihan seed
  berita Kegiatan Bimker, foto berkas biner dipasang
  terpisah ke data/landing-foto/seed-v361/ kedua
  instance PC, seed idempoten pola v3.55), mitra
  kosong jujur sampai Admin TU mengisi (nama mitra
  tidak dikarang). Objek baru diatur CMS Admin TU
  kartu Pengumuman, Keberhasilan, Sektor & Mitra
  (PUT /api/admin-landing/objek, pengaturan
  landing_objek_v361, seed sekali penanda
  landing_seed_v361 tidak menimpa ubahan Admin TU);
  angka keberhasilan/sektor TERPISAH dari saklar
  agregat Monalisa v3.48 (bawaan mati tetap, definisi
  belum disamakan laporan resmi) dan bisa
  diubah/dimatikan Admin TU. Hanya agregat — nama
  klien/peserta/nomor registrasi/PK sumber tidak
  pernah diambil, NIP/pangkat tetap tidak tampil.
  Palet logo Elang Barat + pola interaktif v3.58 +
  kontras tombol v3.59 + responsive wajib
  HP/tablet/desktop, gelap/terang, reduced-motion.
  Landing bersih Monalisa/Siap Kerja, /login Host
  publik diarahkan v3.56.
- **Landing terang, light and clear (v3.62, Fayhsa
  24 Des 2026 18:08 WIB: "Webnya bikin yang terang
  gitu light and clear")**: bawaan terang untuk
  semua pengunjung — landing tidak mengikuti tema
  gelap perangkat dan pilihan gelap lama sebelum
  v3.62 tidak terbawa (kunci simpan tema baru
  elbar-landing-tema-v362, data-tema="terang" di
  markup + script awal anti-kedip gelap); saklar
  Tema tetap ada untuk yang memilih gelap sendiri
  sesudah v3.62 dan pilihan itu tersimpan. Blok CSS
  v3.62 hanya tema terang: permukaan besar navy
  (pita atas, menu, hero motif sinar logo, marquee,
  pengumuman, pantau, carousel, statistik, kartu
  Kepala Bapas, kartu layanan pertama HP, footer)
  diterangkan putih/biru sangat muda, teks navy
  gelap terbaca, kartu putih bertepi lembut, aksen
  emas + merah perisai hemat; peta GeoJSON gradasi
  pastel berlabel navy di terang, palet navy-emas
  pekat di gelap (warnaiPetaPublik mengikuti
  saklar). Kontras tombol emas v3.59, pola
  interaktif v3.58, responsive HP/tablet/desktop,
  reduced-motion tetap. Isi/CMS/API/menu Login
  Petugas/bersih Monalisa-Siap Kerja tidak berubah,
  /login Host publik diarahkan v3.56.
- **Jadwal & Bimbingan Profil Klien mobile (v3.76,
  Fayhsa 25 Des 2026 14:10 WIB screenshot profil
  mobile, 17:04 WIB)**: Profil Klien Monalisa Mobile
  di bawah Penjamin ada bagian Jadwal & Bimbingan:
  tabel hasil wajib lapor/catatan bimbingan tercatat
  klien itu (tanggal/jam/status, materi, saran,
  tempat, PK, penanda foto dokumentasi), tombol
  Catat Wajib Lapor membuka form wajib lapor baru
  yang sama (hanya Aktif Bimbingan, kembali ke
  Profil Klien tabel termuat ulang), tombol Cetak
  per catatan mengunduh PDF Catatan Hasil Bimbingan
  terautentikasi ke cache lalu membuka pratinjau
  berkas perangkat. Server: detail klien mobile
  mengirim jadwal_bimbingan 24 catatan terakhir +
  jadwal_bimbingan_total + aktif_bimbingan (JSON
  ringkas, caseload PK penanya), endpoint GET
  /api/mobile/v1/catatan-bimbingan/:id/cetak PDF
  sama persis dokumen web v3.75, token mobile,
  catatan klien PK lain 404, no-store. Server lama
  belum mengirim tabelnya = aplikasi jujur belum
  bisa dimuat, tidak mengarang kosong.
- **Catatan Hasil Bimbingan PDF (v3.75, Fayhsa 25
  Des 2026 13:36 contoh format, 13:38 kop + Kepala
  sesuaikan Monalisa sekarang)**: dokumen otomatis
  dari catatan bimbingan/wajib lapor tercatat, pola
  contoh: kop Monalisa existing (asesmen/Profil
  Klien, pos-el config instansi), judul CATATAN
  HASIL BIMBINGAN, Status Klien di tengah tepat di
  bawah judul (13:52), 10 baris (nama,
  nomor registrasi, jenis kelamin, agama, jenis
  bimbingan, bimbingan ke turunan urutan catatan,
  PK pencatat, tanggal/jam, tempat Ruang Bimbingan,
  alamat kantor), A Materi Bimbingan (keterangan
  jadwal khusus; kosong Belum tercatat), B Saran
  (isi catatan), C Dokumentasi (foto wajib lapor
  tanggal sama bila ada; kosong jujur), Mengetahui
  Kepala (INSTANSI.nama_kepala sekarang) bertanda
  tangan logo elektronik KEMENIMIPAS persis gambar
  Fayhsa 13:40 WIB, dikecilkan lagi 13:53 WIB
  (165px/40px pratinjau, 165pt/40pt PDF) dan logo
  Kemenimipas kop dibesarkan lagi 13:53 WIB
  (76px pratinjau, 74pt PDF) (latar transparan, tertanam
  lib/logo-ttd-elektronik-kepala-v375.js; dokumen
  berkop pola Mengetahui Kepala cetakV16 sama),
  placeholder ${ttd_pengirim} persis di tengah blok
  tanda tangan untuk barcode Srikandi (13:41), PK
  spesimen PK pencatat Profil Saya (kosong jujur
  belum ada). Form wajib lapor web + mobile sama
  persis field contoh (tanggal/jam, materi,
  saran/catatan, tempat, alamat kegiatan, foto
  dokumentasi tertaut foto_dokumen_id; kolom
  catatan_bimbingan baru migrasi v3.75), dokumen
  membaca field form itu. Dokumen SATU halaman A4
  saja (13:46): tata letak PDF dihitung dulu, font
  B. Saran turun bertahap 10,5-6,5pt sampai muat,
  saran sangat panjang barulah foto/materi/tabel
  ikut diringkas, isi tidak dipotong, pratinjau
  cetak ringkas font saran bertingkat sama. Isian
  Saran form wajib lapor web + mobile memakai
  penyempurna kalimat AI LOKAL khusus PK (tombol
  Sempurnakan dengan AI Lokal, hasil berdampingan
  pakai/ubah/buang, asli tidak ditimpa, tidak
  dialihkan ke Google; mobile POST
  /api/mobile/v1/ai/sempurnakan). Label footer
  tidak dicetak (13:55): pratinjau + PDF tanpa garis
  kaki, label Dicetak dari MONALISA, dan nomor
  halaman. Pratinjau A4
  Cetak + PDF sungguhan, tombol per catatan di tab
  Jadwal & Bimbingan Profil Klien, hak akses
  caseload getKlienFor.
- **Judul cetak Profil Klien (v3.74, Fayhsa 25 Des
  2026 10:35 WIB: "Laporan Klien di cetak menu
  profil klien ganti judulnya jadi Profil Klien ya
  di PDFnya juga")**: cetakan Profil 360 yang
  sebelumnya berjudul Laporan Klien kini Profil
  Klien di semua permukaan — tombol Cetak Profil
  Klien Ini, judul pratinjau "Profil Klien — <nama>",
  judul dokumen pratinjau HTML + PDF "PROFIL KLIEN",
  judul model/metadata PDF, nama berkas unduhan
  profil-klien-<noreg>.pdf (saran aplikasi +
  Content-Disposition server sama). Isi, kop, hak
  akses, dan endpoint internal tidak berubah.
- **Foto daftar klien mobile (v3.73, Fayhsa 25 Des
  2026 10:02 WIB)**: kartu Daftar Klien Monalisa
  Mobile (Aktif Bimbingan saja, paginasi 30) ikut
  menampilkan foto klien satu sumber Profil 360 web
  (klien.foto_dokumen_id): GET /api/mobile/v1/klien
  mengirim ada_foto + foto_url berversi dokumen per
  kartu, jalur terautentikasi yang sama dengan Profil
  Klien mobile (/api/mobile/v1/klien/:id/foto?v=…),
  berkas foto tidak ikut JSON daftar. Penanda hanya
  bila baris dokumen foto memang milik klien itu
  (satu query batch sehalaman, kartu tidak
  menjanjikan foto yang endpoint-nya 404); belum ada
  foto ada_foto false + foto_url null, aplikasi
  menampilkan inisial. Aplikasi hanya mengunduh foto
  kartu yang sedang tampil (FlatList berjendela),
  cache per foto_url berversi.
- **Foto klien mobile + ikon submenu gelap (v3.72,
  Fayhsa 25 Des 2026 09:21 + 09:25 WIB)**: Profil
  Klien Monalisa Mobile menampilkan foto klien satu
  sumber Profil 360 web (klien.foto_dokumen_id):
  detail mobile mengirim ada_foto + foto_url
  berversi dokumen, endpoint GET
  /api/mobile/v1/klien/:id/foto token mobile hanya
  caseload PK penanya (PK lain 404), mime gambar
  saja, no-store, tanpa nama berkas mentah; belum
  ada foto 404 jujur, aplikasi menampilkan inisial.
  Ikon submenu Admin API mode gelap semua emas
  cerah (non-aktif/hover/aktif; v3.71 hanya ikon
  aktif, non-aktif navy tenggelam di pastel gelap);
  sapuan ikon tab adaptif gelap eksplisit emas,
  p360 sudah emas. Terang tidak berubah.
- **Serapan tertunda Mona + daftar klien mobile
  (v3.71, Fayhsa 25 Des 2026 04:30-09:17 WIB)**:
  header tabel Mona dua kolom web eksplisit rata kanan
  persis selnya (kolom 1 rata kiri 58%, kolom 2 rata
  kanan 42%, selektor thead/tbody nth-child di
  public/style.css). Jawaban daftar Mona mobile
  meneruskan pengantar + tabel + penutup persis pola
  web (endpoint /api/mobile/v1/mona), daftar teks tidak
  dobel dengan tabel. Daftar Klien mobile hanya
  caseload PK penanya yang Aktif Bimbingan
  (klienAktifSQL, predikat sama hitungan klien aktif
  Mona); Belum Aktif/Litmas Saja/Berakhir tidak tampil
  tidak terhitung, pencarian hanya di dalam klien
  aktif, total + total_aktif dari saringan yang sama,
  paginasi 30/halaman tetap, proses di server JSON
  ringkas. Submenu Admin API mode gelap (09:18 WIB
  tulisan tidak kelihatan): item aktif teks ink di
  pastel gelap, hover + ikon aktif emas cerah, pola
  sama tab adaptif/p360 gelap; terang/desktop/HP
  tidak berubah.
- **Mona jadwal wajib lapor klien bernama (v3.77,
  screenshot Fayhsa 25 Des 2026 17:32 WIB "Kapan jadwal
  wajib lapor awal purwadi?" dijawab daftar hari ini,
  lanjutan "Jadi jadwal wajib lapor berikutnya tanggal
  berapa?" diulang daftarnya)**: nama sesudah frasa
  jadwal/wajib lapor dikenali klien spesifik (kata
  hari/besok/minggu/berikutnya/tanggal menggugurkan
  daftar generik), lanjutan jadwal berikutnya memakai
  nama klien terakhir dari konteks, dijawab tanggal
  wajib lapor berikutnya klien itu dari server dalam
  hak akses penanya, bukan daftar hari ini.
- **Mona natural (v3.70, Fayhsa 25 Des 2026 02:14 WIB
  balasan sapaan masih baku + contoh "pknya siapa?" tidak
  perlu untuk PK)**: sapaan/sanjungan/batasan/pengalihan
  luar Monalisa dijawab AI lokal yang sama (prompt
  terkunci lib/obrolan-mona-v370.js, suhu bervariasi,
  batas pendek, pemeriksa menolak angka/nama karangan,
  mekanisme internal, dan contoh tidak sesuai peran),
  aku-kamu sopan gaul akrab bervariasi, sapaan Bapak/Ibu/
  nama tercatat, tidak menyebut ingatan/perangkat.
  Contoh lanjutan sesuai peran: PK deadline/wajib lapor/
  klien berakhir caseload sendiri, pejabat/Admin boleh
  "pknya siapa?". Model sibuk/dingin/saklar mati/gagal/
  ditolak = cadangan kalimat bervariasi natural sesuai
  peran. Isi panduan cara pakai tetap terkunci server,
  pembukanya bervariasi; penolakan hukum tetap server
  berbahasa natural bervariasi. Sapaan awal web + mobile
  natural contoh sesuai peran. Emot hangat secukupnya + semangat buat petugas
  (02:20-02:21 WIB): sapaan/obrolan/penenang/pengalihan
  ber-emot sopan akrab hangat gaul tidak genit, data/
  tabel rapi emot+semangat hanya pembuka/penutup.
  Tabel Mona dua kolom
  (02:17 WIB): header + sel kolom 1 rata kiri, kolom 2
  rata kanan, web + mobile; >2 kolom gulir samping.
  Aturan data/hak akses/
  anti-karangan Mona tidak berubah.
- **Penenang Mona dari AI lokal (v3.69, Fayhsa 25 Des 2026
  01:40 WIB "penenangnya dari ai lokal ya bukan jawaban
  kaku")**: selama Mona menyusun jawaban pertanyaan bebas,
  kalimat penenang pertama dihasilkan AI lokal yang sama
  (antrean existing, prompt terkunci
  lib/penenang-mona-v369.js, suhu bervariasi, token sedikit,
  batas pendek 8 detik), nyambung pertanyaan/topik
  terakhir, sopan gaul akrab aku-kamu + sapaan tercatat,
  pemeriksa menolak angka/nama/janji hasil/kepanjangan.
  Klien web + mobile meminta penenang sebelum jawaban utama
  (endpoint /api/chatbot-mona/penenang +
  /api/mobile/v1/mona/penenang, satu handler) supaya tidak
  antre di belakang jawaban itu sendiri; hanya lingkup
  yang disusun model (klien/litmas berjalan, hari libur,
  penjamin) yang ditahan sebentar, lingkup server-seketika
  langsung lewat tanpa penenang. Model sibuk/dingin/saklar
  mati/gagal/ditolak pemeriksa = cadangan kalimat
  bervariasi jujur; penenang menyusul menunggu lama tetap
  cadangan berganti-ganti. Isi chat tidak disimpan, ai_log
  permukaan 'chatbot-mona-penenang' tanpa isi.
- **Login tidak memblokir (v3.68, Fayhsa 25 Des 2026
  00:52 WIB login mobile 30 detik, aplikasi menyerah
  batas 20 detik)**: pemeriksaan + hash password
  (login web/mobile, matikan 2FA, ganti password, buat
  user, reset password) jalan di pool worker thread
  lib/password-v368.js (2 worker, antre maks 20 tolak
  cepat 503 jujur), cost bcrypt tetap 10; akun tidak
  dikenal/nonaktif diperiksa ke hash dummy cost sama.
  bcrypt sinkron hanya di worker + seed awal. Rate
  limit existing tetap. Aplikasi: batas login 45 detik
  + penenang; gelombang SVG login looping mulus tanpa
  pergantian warna mendadak; sesudah login logo
  bouncing membesar lalu mengecil menuju logo kepala
  Beranda + kedipan sekali, ketuk melewati,
  reduced-motion langsung masuk.
- **API mobile ringan (v3.67, Fayhsa 24 Des 2026
  23:08-23:11 WIB menu Klien berat, Tailscale mati tetap
  gagal)**: daftar klien mobile berpaginasi limit/offset
  (bawaan 30, maks 100) + total + ada_berikutnya, urutan
  existing, caseload sendiri; kedudukan terbaru sehalaman
  satu query. GET /api/mobile/v1/awal = profil ringkas +
  ringkasan satu panggilan. Kompresi gzip existing v1.89
  berlaku JSON API mobile >=1 KB bila klien menerima gzip.
  Indeks ekspresi CAST caseload mobile (klien/tugas/litmas/
  kedudukan/pendampingan) idempoten tanpa mengubah data.
  Aplikasi: FlatList berjendela + gulir paginasi, cache hasil terakhir siap tampil, pencarian di server
  (semua proses di server, HP hanya JSON ringkas),
  batas daftar 45 detik
  pesan batas waktu vs jaringan dibedakan; foto profil
  diunduh blob terautentikasi (header Image Expo Go
  Android tidak selalu jalan); riwayat chat Mona tersimpan
  per pengguna maks 30, sensitif/tabel tidak disimpan,
  hapus saat Keluar.
- **Profil mobile foto + seksi (v3.66, Fayhsa 24 Des
  2026 22:21 WIB "Iya")**: profilMobile menambah seksi +
  seksi_label (Seksi Bimbingan Klien Anak (BKA)/Dewasa
  (BKD) dari users.seksi existing, cadangan peran
  tambahan Kasubsi; tanpa catatan seksi null jujur, PK
  tidak dikarang seksinya) + ada_foto/foto_url jalur
  mobile; GET /api/mobile/v1/profil/foto token PK
  menyajikan hanya foto profil pemilik token
  (pathUploadsAmanV177, mime whitelist, no-store, bukan
  publik, tanpa nama berkas mentah, tanpa
  NIP/kontak/alamat). Aplikasi tab Profil + kepala
  menampilkan foto asli bila ada, inisial bila belum.
- **Monalisa Mobile tahap 2 server (v3.64, Fayhsa
  24 Des 2026 21:12 WIB "Oke lengkapi sekarang
  aplikasinya ya")**: di atas token PK v3.63, endpoint
  /api/mobile/v1/: detail tugas caseload
  sendiri (langkah checklist satu sumber Langkah Tugas
  web + bukti tercatat + aksi berikutnya, antar-PK 404),
  unggah bukti foto lapangan satu pintu Langkah Tugas
  (jenis foto existing v2.70, koordinat GPS/EXIF/jujur
  tidak tercatat, kompresi v2.59, folder terklasifikasi,
  client_upload_id idempoten antre offline tidak dobel,
  tugas BARU ikut dimulai DIPROSES, Litmas hanya PK
  penulis), daftar klien caseload berjalan + cari nama/
  nomor (tambahan 21:21 WIB: Aktif Bimbingan dulu lalu
  Belum Aktif/Litmas Saja, Berakhir — Arsip tidak tampil,
  maks 100, tanpa alamat/NIK/HP, kata cari tidak diaudit),
  profil klien ringkas caseload + penjamin
  aktif (tanpa alamat lengkap/NIK, antar-PK 404),
  persuratan/wajib lapor/H-7 (tambahan 21:22 WIB: sprint
  di detail tugas + Ambil Nomor Sprint atomik klik ulang
  nomor sama, Buku Surat Perintah milik sendiri daftar +
  ambil sendiri persis web — klik ulang jalur umum
  menerbitkan nomor baru, aplikasi nonaktifkan tombol;
  wajib lapor turunan geser libur + pengakhiran H-7
  caseload), Anev/chat/Sidang TPP sampai Layak Sidang
  (tambahan 21:23 WIB membalik batas web: pool pemeriksa
  PK Muda+Madya jenjang minimal sederajat tidak memeriksa
  sendiri, kirim draft PDF/DOC/DOCX gerbang bukti persis
  web, revisi Perlu Perbaikan ke pemeriksa sama, chat
  penulis-pemeriksa permanen read-only sesudah
  Layak/sidang, PK ketiga 404; jadwal + daftar Sidang
  TPP hanya Litmas Layak caseload, jenis/asal otomatis,
  dobel/tertutup ditolak), finalisasi Litmas (tambahan
  21:24 WIB: upload laporan final Srikandi sesudah
  peserta diputuskan + Nomor surat keluar operator umum
  tercatat -> tugas Selesai turunan; mobile hanya menampilkan
  nomor/tanggal surat keluar, tanpa isian manual PK),
  catat laporan wajib lapor
  dari HP (tambahan 21:25 WIB: klien Aktif Bimbingan
  caseload, jadwal Hadir tertaut turunan + catatan
  bimbingan pola web, dobel bulan/tanggal memperbarui
  baris hasil bukan dobel, foto opsional bukti
  pelaksanaan, jadwal berikut turunan geser libur,
  sudah_dicatat di daftar wajib lapor). Klaim/putusan
  Anev, keputusan Sidang TPP, registrasi/admin tetap
  manusia/web. Mona
  mobile satu mesin handler web (hak akses caseload,
  AI lokal antrean sama, anti-karangan, isi chat tidak
  disimpan, tabel dinormalkan, rate + batas panjang).
  Audit eksplisit tanpa token/isi chat/koordinat/
  catatan; Host publik tetap 404. Android dulu, PK
  dulu, tanpa Cloudflare Access tetap.
- **Monalisa Mobile fondasi tahap 1 (v3.63, Fayhsa
  24 Des 2026 20:36 WIB "Oke mulain aja")**: project
  terpisah React Native + Expo (iOS+Android, tanpa
  Play Store dulu, pengguna PK dulu, simulasi Expo Go
  di HP Fayhsa); server menambah API /api/mobile/v1/
  (login Username/NIP+password bcrypt existing,
  verifikasi 2 langkah existing dihormati lewat token
  pending 5 menit, token akses 15 menit + refresh
  berputar 30 hari tersimpan hash per perangkat di
  mobile_sesi, logout mencabut sesi perangkat,
  rate limit login mobile, audit tanpa token/kode).
  Endpoint baca PK: profil ringkas, Tugas Saya
  (penyaring pk_id sendiri + status turunan
  tampilanTugasV183 persis web), ringkasan
  beban/deadline; peran non-PK ditolak jujur tahap
  ini, wajib ganti password tetap lewat web.
  Keamanan alternatif nomor 1 Fayhsa: login Monalisa
  sendiri diperkuat, TANPA Cloudflare Access, tanpa
  Tailscale di HP PK; token di HP hanya secure store
  + kunci biometrik aplikasi. Mobile klien ke
  server+database yang sama, bukan database kedua.
- **Notifikasi + bunyi Mona (v3.41, Fayhsa 24 Des 2026
  02:47 WIB)**: jawaban Mona masuk = badge angka di
  launcher/minibar bila panel tertutup/minimize, balon
  baru ditandai halus + tombol "Jawaban baru" gulir ke
  bawah bila panel terbuka tapi pengguna gulir ke atas
  (tidak menarik paksa), bunyi halus sekali Web Audio
  tanpa berkas eksternal; bunyi kirim pesan pengguna nada
  pendek berbeda, satu saklar bisu di header panel
  mengendalikan keduanya diingat per perangkat
  (localStorage monalisa-mona-bisu). Bunyi hanya sesudah
  interaksi pengguna, tidak untuk sapaan awal/teaser/
  penenang; reduced-motion dihormati, desktop/HP/tablet
  terang/gelap.
- **Admin API submenu beneran + kartu konsisten + anti
  overflow (v3.31, Fayhsa 24 Des 2026 01:32 WIB: submenu
  kok pakai tab, kartu tiap menu tidak konsisten tidak
  sama kayak Komunikasi, layanan Google API melebihi
  kotak kartunya)**: submenu Admin API bukan tab — daftar
  submenu baris rapi di ATAS isi desktop + HP (v3.36,
  Fayhsa 24 Des 2026 02:15 WIB desktop disamakan HP;
  sebelumnya vertikal kiri desktop chip patah kata +
  panel kanan kepotong), ikon + label + chip ringkasan
  membungkus kata utuh, isi di bawahnya selebar panel,
  klik hanya isi submenu itu, panel lain tetap di DOM
  (draft tidak hilang), pilihan terakhir diingat per
  perangkat (localStorage monalisa-admin-submenu), tetap
  satu isi tampil. Semua kartu Admin API
  satu gaya seperti Komunikasi (kelas admin-kartu: kepala
  judul + penjelasan, isi, tombol aksi; padding/radius/
  bayangan/jarak sama) disusun satu-satu ke bawah satu
  kolom di semua submenu. Isi panjang tidak melebihi
  kotak kartu: URL layanan Google/model/API key tersamar/
  status membungkus (overflow-wrap anywhere, kv
  minmax(0,1fr)), tabel/pre/log gulir mendatar sendiri
  di dalam kartu, input/tombol maks selebar kartu,
  desktop + HP terang + gelap. Fungsi/endpoint/hak
  Admin TU + Kepala lihat status tidak berubah.
- **Preview Instagram full di belakang teks (v3.32,
  Fayhsa 24 Des 2026 01:39 WIB)**: gambar slide Instagram
  login/ganti password tampil FULL utuh tidak terpotong
  (contain memenuhi kartu) di belakang teks, potret maupun
  lanskap, gradasi transparan navy di atas gambar (kiri
  pekat untuk judul/caption/label, memudar ke kanan
  memperlihatkan gambar, penggelapan bawah). Orientasi
  dideteksi dari rasio gambar asli (data-orientasi
  potret/kotak/lanskap); layout/ukuran kartu menyesuaikan
  — potret lebih tinggi gambar mentok kanan teks kiri,
  lanskap selebar kartu teks kiri — tinggi dibatasi wajar
  (maks 312 desktop/264 HP) dan tinggi area carousel
  mengikuti slide aktif dengan transisi halus, tidak
  melompat kasar. Teks selalu lapisan teratas terbaca,
  dot carousel di bawah area tidak tertutup gambar;
  latar buram hanya pengisi ruang kosong lebih redup.
  Klik tetap membuka Instagram, caption cuplikan maks
  2 baris tetap, desktop + HP, reduced-motion dihormati.
  Alamat layanan + baris Kode Akses Rahasia kartu konsep
  Surat Perintah tidak melewati kotak kartu (aturan
  khusus admin-kartu-sprint/admin-kv-panjang/
  admin-nilai-panjang/admin-input-panjang: URL panjang
  dan status kode akses membungkus overflow-wrap
  anywhere, input selebar kartu; disapu token WA dan
  API key Google/Resend).
- **Kartu section AI + Tampilan Login Admin API (v3.33,
  Fayhsa 24 Des 2026 01:44 WIB)**: submenu AI dan
  Tampilan Login tidak lagi satu kartu besar — dipecah
  kartu-kartu section terpisah satu gaya admin-kartu
  seperti Komunikasi, satu kolom ke bawah. AI: Penyedia
  AI (status + pilihan lokal/Google + kotak Google),
  Sempurnakan Kalimat PK (saklar/batas/simpan, tetap
  menyimpan pilihan penyedia), Chatbot Mona (AI Lokal,
  saklar mengikuti saklar fitur AI tanpa kontrol dobel),
  Aktivitas AI (catatan pemakaian tanpa isi teks).
  Tampilan Login: Urutan & Status Carousel Login,
  Tambah Slide Instagram, Daftar Slide, Preview &
  Caption. Dokumen/Catatan & Riwayat sudah terpisah
  konsisten. Ringkasan status, draft antar-submenu,
  overflow, dan hak Admin TU/Kepala tidak berubah.
- **Titik carousel login rapi di bawah slide (v3.34,
  Fayhsa 24 Des 2026 01:48 WIB: "titik carousel atau
  slidenya kok gini deh")**: indikator carousel login +
  ganti password satu baris bersih di bawah area slide
  dalam aliran normal, tidak menimpa teks/gambar/gradasi;
  dot di-reset dari gaya tombol umum, ukuran seragam 8px,
  aktif pill emas 24px, tidak aktif titik pastel/abu,
  jarak rata, bisa diklik pindah slide + aria-label/
  aria-current, tinggi carousel v3.32 menyesuaikan tanpa
  lompat (ukur ulang sesudah font termuat), fokus desktop
  (di HP sudah benar, tidak diubah), terang + gelap,
  reduced-motion dihormati.
- **Efek tampilan preview (v2.64, Fayhsa menyetujui preview
  efek dari video Mado Labs: "Oke boleh pasang")**: enam efek
  ringan di dalam aplikasi saja, login/loading tidak disentuh
  — spotlight card cahaya emas mengikuti kursor di kartu
  statistik Beranda (.dash-hero .stat, pointer halus saja),
  hover feedback tombol + baris tabel #appView (transform/
  warna, tanpa geser layout), sticky header tabel daftar
  panjang (.table-wrap thead existing + bayangan tipis saat
  panel digulir, .tabel-gulir-v264), tombol back-to-top bulat
  navy-emas sesudah scroll jauh (z-index 90, di bawah scrim/
  sidebar HP/modal/toast; sembunyi saat modal/sidebar terbuka
  dan sebelum login), smooth scrolling existing, scroll
  reveal ringan existing v2.01/v2.61. Magnetic button, tilt
  card, custom cursor, dropdown menu baru TIDAK dipasang.
  Tanpa library baru, animasi transform/opacity saja,
  pendengar scroll/pointer pasif + rAF (tidak memperlambat
  ketik), HP tanpa hover tetap wajar, gelap/terang ikut token
  tema, cetak tanpa efek, prefers-reduced-motion mematikan
  gerak + smooth scroll. Konten tidak pernah disembunyikan
  efek: gagal pasang = tampilan apa adanya.
- **Satu form login, masuk halus (v2.46, Fayhsa: form seperti
  muncul dua kali + buat yang halus)**: tepat satu #loginView/
  kartu/#formLogin/tombol Masuk sejak cat pertama — duplikat
  markup campuran cache lama dibuang saat boot. Form yang sudah
  tampil sejak cat pertama TIDAK diputar ulang animasi masuknya
  sesudah cek sesi (putar ulang = muncul dua kali); putar ulang
  hanya bila form sempat disembunyikan penanda sesi dan belum
  pernah terlihat, sekali saja. Kembali terlihat dari tab lain
  tidak memutar ulang. Gerakan masuk lembut satu kurva
  transform/opacity (kartu naik pelan tanpa putar/skala
  melompat), tombol Masuk diam, kilau tombol selow 2,8 dtk sekali saja lembut (tidak menyilaukan).
- **Pan gedung login bergerak (v2.49, Fayhsa: gedungnya tidak
  muter)**: pan gedung halus ringan maks ~30fps hanya berhenti
  sesaat sesudah benar-benar mengetik (event input), TIDAK
  selama field berfokus/autofill (penjaga fokus membekukan
  gedung selamanya). Reduced-motion diam di tengah; berkas
  gedung tidak ada = gradien navy-emas tanpa kedip;
  aurora/partikel berat tetap mati (v2.42).
- **Peta Sebaran pin point + tooltip (v2.50, Fayhsa)**: pin tetes
  navy/emas di titik tengah kecamatan/kelurahan (centroid luas
  poligon wilayah — v2.51, bukan tengah kotak pembatas/rata-rata
  titik sudut; lubang mengurangi, multi-poligon dan gabungan
  kelurahan sekecamatan tertimbang luas, ujung pin persis di
  titik tengahnya, fallback tanpa GeoJSON pin yang sama) berisi angka Aktif
  Bimbingan (makin besar/gelap = makin banyak), jatuh masuk
  berurutan halus + denyut pelan + hover membesar, tooltip kartu
  navy bertepi emas berisi agregat wilayah saja (nama wilayah,
  Aktif Bimbingan, total, Belum Aktif, Berakhir — Arsip, program
  teratas) — tidak pernah nama/alamat persis klien; data tetap
  tersaring server per peran, poligon + drill-down + tabel tetap.
  Gerakan transform/opacity ringan, reduced-motion diam.
  Warna hidup + tooltip bergantian (v2.52, Fayhsa): skala warna
  krem→emas→perunggu→biru baja→navy kontras terbaca; bila peta diam
  (tanpa hover/ketuk/geser 4 detik) tooltip wilayah muncul
  bergantian satu per satu tiap 3,2 detik dengan animasi masuk
  memantul halus + pin aktif membesar berpendar emas, berhenti
  seketika saat pengguna menyentuh/menggeser/hover dan lanjut lagi
  sesudah diam; reduced-motion tanpa rotasi otomatis. Pin dan
  tooltip ringkas (v2.54, Fayhsa: kegedean, peta ketutupan): kepala
  pin 24-34px, tooltip +-168px (HP maks 62vw), angka pin mengikuti
  jumlah digit — tidak menutupi wilayah/pin lain. Tooltip di
  pinggir frame + garis penghubung (v2.66, Fayhsa: sekalian
  tooltipnya di pinggir frame mapnya; menggantikan posisi
  samping pin v2.65): kotak tooltip menempel tepi dalam frame
  peta sisi berlawanan pin (pin paruh kiri -> pinggir kanan,
  paruh kanan -> pinggir kiri), vertikal kira-kira sejajar pin
  dijaga di dalam frame, dengan garis penghubung emas tipis +
  titik ujung ke kepala pin (overlay kontainer peta + garis
  SVG, tidak menangkap klik, hilang bersama kotak); peta
  digeser/zoom selagi tampil kotak tetap di pinggir frame dan
  garis tetap menunjuk pin, pin keluar frame kotak + garis
  disembunyikan. Berlaku sama untuk tooltip pin
  (hover/ketuk/fokus), hover poligon (garis ke titik kursor),
  dan rotasi saat peta diam. Isi ringkas: nama wilayah +
  tingkat, Aktif Bimbingan, satu baris Total/Belum
  Aktif/Berakhir, satu baris program teratas — tanpa
  eyebrow/grid/hint klik, tetap agregat saja. Kotak +-146px,
  HP dibatasi lebarnya supaya tidak menutupi seluruh peta.
  Balloon bouncing (Fayhsa): masuk memantul ringan dari sisi
  frame lalu mengambang naik-turun sangat pelan +-3px selama
  tampil seperti balon tertambat garisnya; bentuk tetap kotak
  halus bersudut membulat lembut, bukan balon bulat/oval —
  yang bouncing hanya geraknya. Garis penghubung berbelok
  halus (v2.67, Fayhsa: belokan satu atau dua kali biar tidak
  kaku dan tidak memotong area lain, animasi penghubungnya
  halus): kurva S dua belokan keluar pin mendatar, melengkung
  lembut di tengah, masuk sisi kotak mendatar — bukan garis
  lurus diagonal; saat muncul garis digambar mengalir pin ->
  tooltip lalu putus-putusnya mengalir pelan searah itu selama
  tampil, berlaku pin/poligon/rotasi diam, geser/zoom kurva
  dihitung ulang tetap menunjuk pin. Sorotan garis cahaya
  wilayah + tempo santai (v2.68, Fayhsa: area yang disorot
  pake efek garis cahaya mengelilingi area, tooltip muncul
  jangan terlalu cepat, perpindahannya juga jangan buru-buru):
  wilayah aktif (hover/ketuk pin, hover poligon, rotasi diam)
  batas luarnya dilingkungi garis cahaya emas mengalir
  menyusuri keliling area + poligonnya bertepi emas berpendar
  lembut, menyala/memudar berangsur saat pindah area, wilayah
  lain tidak digelapkan, overlay batas luar saja (ringan HP),
  hilang bersih bersama tooltip. Tempo seluruhnya santai:
  hover menunggu 220ms sebelum tooltip + sorotan tampil
  (fokus keyboard langsung), animasi masuk kotak 0,85 dtk,
  draw-in garis 0,95 dtk, aliran 1,6 dtk, pergi memudar
  0,45 dtk; rotasi diam menunggu 6 dtk, tiap tooltip tampil
  5,2 dtk lalu memudar + bernafas 0,9 dtk sebelum wilayah
  berikutnya (dulu 4 dtk/3,2 dtk/pindah seketika). Sentuh/
  geser tetap menghentikan rotasi seketika. Reduced-motion
  tanpa bouncing, tanpa animasi garis, dan garis cahaya
  statis tanpa aliran; cetak tanpa tooltip/sorotan.
- **Asesmen PK (v2.69, Fayhsa 22 Des 2026: "Ok di pasang di
  monalisa ya")**: form RRI + Kebutuhan Kriminogenik + ISPN
  persis blanko Litmas PB 2026 + master ISPN (rumus penormaan
  dan nilai tindak pidana dari master, contoh kosong nilai
  final 36,86 MINIMUM). Pintu masuk tab Asesmen Profil 360 +
  tab Asesmen Langkah Tugas; klien dari data registrasi
  (identitas otomatis), asesmen dipilih untuk layanan klien
  yang terdaftar (episode kedudukan) dan riwayatnya menempel
  layanan itu tidak ditimpa. Hanya PK caseload mengisi
  (server), pejabat membaca sesuai scope. Skor dihitung
  server dari jawaban (`lib/asesmen-v269.js` satu sumber
  definisi). Risiko klien satu sumber turunan asesmen lengkap
  terakhir: utama kategori RRI, cadangan rekomendasi ISPN
  bila RRI belum lengkap; badge Rendah/Sedang/Tinggi (Sangat
  Tinggi/Super Maksimum masuk Tinggi, rincian asli tetap di
  Profil 360 + dokumen); tanpa asesmen lengkap nilai lama
  utuh, data lama tidak diubah massal. Foto klien satu sumber
  Profil 360 dua arah (ganti dari form = ganti foto profil,
  crop geser/zoom existing), spesimen TTD PK Profil Saya
  tertempel posisi Petugas Asesmen, tanda tangan klien modal
  layar penuh hanya nama + pernyataan + canvas (skor tidak
  terlihat) tertempel posisi klien. Dokumen hasil A4 berkop
  logo Kemenimipas asli (`public/logo-kemenimipas.png` aset
  biner kirim terpisah seperti foto gedung, fallback kop teks
  rapi), warna tabel konsisten, RAHASIA, pratinjau modal dulu.
- **Foto pelaksanaan berkoordinat (v2.70, Fayhsa 22 Des 2026:
  foto wawancara klien, foto penjamin, foto RT/RW atau
  perwakilan wilayah, masing-masing dengan koordinatnya)**:
  tiga foto di Tugas Saya → Langkah Tugas (satu pintu upload
  tetap), jenis dokumen Foto Wawancara Klien / Foto Penjamin /
  Foto RT/RW Perwakilan Wilayah, folder upload terklasifikasi,
  kompresi v2.59. Foto wawancara klien = foto pelaksanaan
  utama wajib lanjut tahap (foto lama Foto Bukti Pelaksanaan
  tetap sah memenuhi gerbang, tugas lama tidak macet); foto
  penjamin + RT/RW diminta dan tampil di checklist tetapi
  tidak menghalangi draft/anev. Koordinat per foto: GPS
  perangkat PK saat unggah (tombol Ambil koordinat GPS +
  otomatis saat foto dipilih), cadangan EXIF GPS JPEG dibaca
  server sebelum kompresi, atau manual; tersimpan lintang/
  bujur + sumber (GPS/EXIF/manual) + waktu + akurasi di
  dokumen. Tanpa koordinat foto tetap diterima tercatat jujur
  "koordinat tidak tercatat"; koordinat invalid (separuh/di
  luar bumi/0,0) ditolak. PK penulis bisa mengoreksi/
  mengosongkan koordinat foto terunggah (manual). Koordinat +
  waktu + tautan peta tampil di Langkah Tugas, checklist,
  Profil 360/Alur baca-saja untuk peran berwenang; koordinat
  data lokasi sensitif — tidak masuk WA/email/endpoint
  publik/audit/aktivitas (nilai tidak dicatat).
- **Label layanan asesmen mengikuti tahap episode (v2.71,
  koreksi Fayhsa 22 Des 2026: klien masih Litmas CB tampil
  pilihan "CB Aktif")**: pilihan layanan terdaftar di form
  asesmen (Profil 360 + Langkah Tugas), riwayat/detail
  asesmen, dan dokumen hasil A4 memakai label turunan tahap
  episode yang sedang berjalan — episode Litmas atau program
  pembimbingan yang belum Aktif Bimbingan (belum terdaftar
  ber-SK reintegrasi/penetapan hakim) berlabel "Litmas
  <program>" (Litmas CB/PB/CMB), label "<program> Aktif"
  hanya episode yang benar-benar membuat klien Aktif
  Bimbingan (definisi turunan existing, status tersimpan
  kedudukan tidak menentukan label). Asesmen tetap menempel
  episode yang sama; label riwayat turunan tahap episode
  sekarang (episode kemudian aktif program = label riwayat
  ikut tahap terbaru), riwayat tidak dipindah/ditulis ulang.
  Di Tugas PK saat pelaksanaan (tugas DIPROSES) ada tombol
  Asesmen di baris tugas + panel Bukti Langkah Tugas yang
  membuka form yang sama dengan konteks klien/layanan tugas
  terbawa (Fayhsa 22 Des 2026: diperiksa lagi semua kliennya +
  tombol asesmen saat pelaksanaan).
- **Dokumen asesmen PDF sesaat + cetak langsung (v2.72,
  Fayhsa: unduhan kok HTML bukan PDF; preview HTML tidak
  apa-apa masih bisa diubah, PDF jangan makan penyimpanan)**:
  pratinjau dokumen asesmen tetap HTML A4 dari model dokumen
  yang sama (asesmenModelDokumenV272, isi mengikuti asesmen
  terakhir), modal pratinjau ber-tombol Cetak (dialog cetak
  peramban dari dokumen A4 bersih, @page A4 16mm) + Unduh PDF.
  Unduhan berkas PDF sungguhan dibuat lokal sesaat di memori
  server (PDFKit lib/pdf-asesmen-v272.js) dan langsung
  dikirim — TIDAK disimpan di disk/server, tidak menumpuk di
  PC, data klien tidak ke layanan luar; keterangan itu tampil
  di modal. pdfkit dependensi package.json: sesudah pull
  npm install sekali tiap instance (pola sharp v2.59); belum
  terpasang = 503 jujur + arahkan Cetak, pratinjau tetap jalan.
- **Tanda tangan klien asesmen sebelum simpan (v2.73, Fayhsa
  22 Des 2026: asesmen disimpan dulu baru ttd klien? "Iya gitu
  aja" untuk tanda tangan dulu baru simpan sekalian)**: tombol
  Tanda Tangan Klien aktif sejak form asesmen baru dibuka
  begitu klien + layanan terdaftar dipilih, sebelum simpan
  pertama; modal layar penuh tetap hanya nama + pernyataan +
  canvas (skor tidak terlihat). Tanda tangan ditahan di form
  (indikator "sudah diambil ✓ — tersimpan bersamaan saat
  Simpan Asesmen ditekan", bisa dihapus sebelum simpan) lalu
  ikut terkirim sekali simpan; server memvalidasi PNG sebelum
  menulis dan menyimpan asesmen + tanda tangan dalam satu
  transaksi — tanda tangan tidak valid/gagal simpan = tidak
  ada yang tersimpan, tidak ada tanda tangan yatim. Asesmen
  yang sudah tersimpan tetap bisa tanda tangan ulang/ganti/
  hapus seperti sebelumnya. Jawaban diubah sesudah klien tanda
  tangan: tanda tangan TIDAK dikosongkan diam-diam, form
  memberi catatan jujur + anjuran tanda tangan ulang bila
  perubahannya besar (tanda tangan = persetujuan wawancara,
  bukan persetujuan skor yang tidak dilihat klien). Canvas
  kosong ditolak di form. Hanya PK caseload (server), isi
  gambar tidak masuk audit/log.
- **Dokumen asesmen terpisah per instrumen (v2.74, Fayhsa
  22 Des 2026: "Dokumen asesmennya dibuat terpisah aja")**:
  tidak ada lagi dokumen gabungan "Dokumen A4" (instrumen=
  semua) di permukaan mana pun — riwayat tab Asesmen Profil
  360, form asesmen, dan sesudah simpan hanya menampilkan
  empat dokumen terpisah: RRI, Kebutuhan Kriminogenik, ISPN,
  Lembar Persetujuan, masing-masing pratinjau HTML A4 sendiri
  ber-tombol Cetak + Unduh PDF sendiri (pola v2.72, PDF sesaat
  di memori tidak disimpan, nama asesmen-<instrumen>-<id>.pdf).
  Tiap dokumen lengkap berdiri sendiri masing-masing berkop
  sendiri (Fayhsa: "Masing-masing pake kop ya"): kop Bapas
  berlogo Kemenimipas asli yang diperbesar (pratinjau/cetak
  104px, PDF 84pt/~29,6mm, Fayhsa: "logo imipasnya di gedein
  lagi dong") + RAHASIA, identitas + label layanan tahap +
  foto, tabel
  instrumen itu saja, total/kategori, spesimen PK + tanda
  tangan klien di posisinya. Endpoint dokumen menolak jujur
  (400) instrumen=semua/tanpa instrumen/tidak dikenal —
  pintu gabungan ditutup di server, bukan cuma tombolnya
  hilang. Isi/rumus asesmen, alur tanda tangan v2.73, dan
  risiko tidak berubah.
- **Form consent dulu sebelum klien tanda tangan asesmen
  (v2.75, Fayhsa 22 Des 2026: "sebelum klien ttd tunjukkan
  dulu form consentnya baru ttd dia")**: modal Tanda Tangan
  Klien dua langkah dalam modal layar penuh yang sama —
  langkah 1 klien membaca form consent lengkap (lembar
  persetujuan: identitas klien dari data registrasi, nama
  petugas PK, tanggal pelaksanaan; huruf besar terbaca di
  HP, isi bisa digulir) lalu tombol "Saya sudah membaca —
  Lanjut Tanda Tangan" (atau Batal); langkah 2 canvas jari
  + Hapus/Selesai dengan tombol kembali membaca persetujuan
  (coretan tidak hilang). Hasil/skor asesmen tidak terlihat
  di kedua langkah; canvas kosong tetap ditolak. Teks
  consent satu sumber `CONSENT_ASESMEN` di
  lib/asesmen-v269.js, dikirim lewat GET /api/asesmen/definisi
  dan dipakai model dokumen Lembar Persetujuan — yang dibaca
  klien persis yang tercetak, tidak ada dua teks yang drift.
  Alur simpan v2.73 tidak berubah (ttd sebelum simpan ditahan
  di form ikut sekali simpan; ttd ulang sesudah simpan juga
  melewati consent dulu; catatan jawaban diubah sesudah ttd
  tetap ada).
- **Dokumen asesmen: halaman identitas RRI/Kriminogenik,
  ISPN/Persetujuan bersih (v2.76, Fayhsa 22 Des 2026)**: blok
  identitas pembuka + foto + catatan PENTING hanya di halaman
  pertama dokumen RRI dan Kebutuhan Kriminogenik, tanpa bagian
  lain di halaman itu; isi instrumen mulai halaman kedua
  (pratinjau HTML, cetak, dan PDF sama). Foto klien di tengah
  di bawah kotak RAHASIA dengan jarak, tidak mepet. Dokumen
  ISPN dan Lembar Persetujuan tidak memakai blok identitas
  pembuka dan tidak memakai foto (kop tetap, RAHASIA dihapus ISPN v2.87 + Persetujuan v2.88; data
  demografi ISPN dan identitas di dalam consent tetap ada).
- **Tabel hasil asesmen Profil 360 (v2.77, Fayhsa: tabel hasil
  asesmen di profil dirapikan biar enak dilihat)**: riwayat
  asesmen tab Asesmen Profil Klien 360 tampil sebagai tabel
  rapi satu baris per asesmen — Tanggal, Layanan (label tahap
  v2.71), RRI skor/kategori, Kriminogenik total/kategori, ISPN
  nilai final/rekomendasi (belum lengkap tampil terjawabnya),
  Petugas, TTD Klien, dan tombol Buka + dokumen terpisah.
  HP gulir mendatar dalam wadah tabel, gelap/terang token tema.
- **Menu Asesmen Manual (v2.78, Fayhsa: menu khusus asesmen
  yang tidak ada kaitannya dengan klien terdaftar, isian
  manual)**: menu Asesmen Manual untuk PK — identitas diketik
  manual (nama wajib, nomor register, tempat/tanggal lahir,
  jenis kelamin, pendidikan, pekerjaan, tindak pidana, lokasi
  pidana, layanan), data PK otomatis dari akun login (nama,
  jenjang lengkap, spesimen tanda tangan tertempel dokumen),
  umur otomatis dari tanggal lahir, skor/kategori RRI +
  Kriminogenik + penormaan ISPN otomatis server. Foto manual
  untuk dokumen RRI/Kriminogenik seperti foto Profil Klien
  (v3.02 di bawah). Tanda
  tangan klien lewat consent dulu (v2.75), bisa sebelum simpan
  ikut sekali simpan (v2.73). Tersimpan di tabel tersendiri
  asesmen_manual: tidak menempel klien/layanan, tidak
  mengubah risiko klien mana pun. PK hanya melihat/mengubah/
  menghapus miliknya; pejabat/Admin TU melihat semua
  (matriks asesmen-manual + lantai server buat/ubah/hapus
  hanya PK pemilik). Daftar riwayat bisa dicari; dokumen
  terpisah per instrumen berkop + Cetak/Unduh PDF sesaat pola
  v2.72/v2.74/v2.76. Audit tanpa identitas/jawaban/foto/ttd.
- **Foto Asesmen Manual seperti Profil Klien + form asesmen
  lebar + Lupa password di bawah Password (v3.02, Fayhsa
  22 Des 2026 23:26/23:28/23:30 WIB)**: kotak foto Asesmen
  Manual bersih tanpa tombol terpisah di bawahnya; klik
  kotak membuka pratinjau berisi Unggah Foto (belum ada) /
  Ganti Foto + Hapus Foto (sudah ada) hanya yang berhak
  mengisi, yang hanya melihat pratinjau + Download. Crop
  geser-zoom rasio 3:4 + banding Foto asli vs Background
  gradasi + stamp logo Monalisa memakai editor/helper foto
  klien yang sama (endpoint pratinjau manual existing,
  hanya PK), Kembali mengatur crop tanpa kehilangan
  zoom/geser, foto asli pilihan petugas bersih tanpa
  stamp; pilihan/hapus masuk form dan tersimpan saat
  Simpan Asesmen Manual, isian form tidak hilang selama
  pratinjau/crop/banding (X/Escape kembali ke form).
  Modal form asesmen manual DAN terdaftar dilebarkan
  desktop (1120px), HP menyesuaikan layar tanpa overflow
  horizontal. Lupa password login di bawah field Password
  sebelum tombol Masuk, tabindex -1: Tab mengalir
  Username/NIP -> Password -> Masuk tanpa tersangkut;
  klik tetap toast hubungi Admin TU, paten login lain utuh.
- **Pembaca surat usulan/SK clue klik-pakai (v3.03, Fayhsa
  22 Des 2026 23:44 WIB: "ini kita coba bangun ya")**:
  dokumen usulan yang wajib diunggah di Assign Layanan
  dibaca LOKAL di server (data klien tidak ke layanan
  luar) dan hasil bacaan menjadi clue kecil di samping
  field yang berkaitan + panel ringkas; petugas mengklik
  Pakai untuk mengisi, bacaan tidak pernah langsung
  mengisi dan tidak menimpa isian petugas tanpa klik
  (bacaan mesin bisa salah, mata petugas memutuskan;
  clue kurang yakin ditandai "periksa lagi"). Dua jalur:
  PDF berteks dibaca langsung (pdf-parse existing,
  pemetaan label SK lampiran + surat permintaan Litmas di
  lib/baca-surat-usulan-v303.js); PDF font terkunci/scan/
  foto dirender lokal (pdfjs-dist + @napi-rs/canvas) lalu
  OCR Bahasa Indonesia lokal (tesseract.js, model
  model/ocr/ind.traineddata.gz di PC di luar GitHub,
  pola model background v2.93). Paket OCR
  optionalDependencies; paket/model belum terpasang =
  jujur belum-aktif dan assign manual tetap jalan.
  Proses berantre satu per satu, hanya saat dokumen
  dipilih. Hak sama Assign Layanan (Bagian Registrasi/
  Admin TU, endpoint POST /api/registrasi/
  baca-dokumen-usulan); hasil bacaan tidak disimpan di
  database/audit dan tidak masuk WA/email/publik.
- **Dokumen + tabel asesmen rapi (v3.04, Fayhsa 22 Des 2026
  23:48–23:53 WIB)**: warna kategori RRI/Kriminogenik
  dibedakan (Rendah hijau, Sedang kuning tua, Tinggi oranye
  tua, Sangat Tinggi merah tua) di header + sel tabel acuan,
  total per faktor, total keseluruhan, dan baris kategori
  mengikuti warna kategori hasil; pratinjau HTML + PDF satu
  model, jumlah halaman paten tidak berubah. Tindak Pidana
  blok identitas/demografi ditulis lengkap pasal + nama,
  angka nilai ISPN tidak pernah tampil di situ, kosong
  strip. Label layanan asesmen cukup nama layanan tanpa
  tanggal mulai/sejak di dokumen, kolom Layanan tabel
  Profil 360 + Asesmen Manual, dan picker (tanggal mulai
  tetap di permukaan periode). PENTING pedoman versi 02
  Tahun 2021 di bawah halaman pertama RRI/Kriminogenik
  rata tengah, bukan footer; ISPN/Persetujuan bersih.
  Tombol kolom Dokumen kedua tabel asesmen berikon dokumen
  + warna aksen per instrumen, Buka/Ubah/Lihat/Hapus
  berikon, gelap/terang + HP rapi, fungsi tidak berubah.
- **Skeleton tidak abadi (v2.48, Fayhsa: skeleton Data
  Perbaikan di atas "Baris impor manual" jalan terus saat
  pertama dimuat)**: skeleton hanya untuk data yang benar-benar
  sedang dimuat — wadah yang loader-nya belum jalan (mis. daftar
  kategori perbaikan sebelum kategori dipilih) menampilkan
  petunjuk jujur, bukan skeleton. Begitu data/kosong/gagal
  tampil skeleton diganti di frame yang sama; pengaman terakhir
  penjaga global mengganti skeleton inline >12 detik dengan
  pesan jujur muat ulang, di semua menu.
- Skeleton per section mengikuti bentuk halamannya dan hilang
  seketika data tampil — tidak pernah loading di atas data yang
  sudah muncul. Sidebar HP di atas kartu/dropdown, footer
  Profil/Keluar menempel terlihat. Animasi gulir ringan, hormati
  prefers-reduced-motion. Visual baru: tunjukkan preview dulu,
  pasang persis yang disetujui — kecuali Fayhsa bilang buat
  langsung. Efek yang tidak terlihat = cacat.
- Footer "MONALISA • Monitoring Evaluasi Kinerja Pelayanan
  Publik Bapas Jakarta Barat" (nama instansi dari config);
  badge user bisa diklik → Profil & Logout. Logo Kemenimipas
  asli di login/ganti password tertanam base64.

## Data, impor, multi-Bapas

- Impor data lama: dry-run dulu, laporkan hitungan, backup,
  apply sekali sesudah Fayhsa menyetujui angka; berhenti bila
  tidak cocok. Nomor dari file dihormati; baris tanpa nomor
  tidak membakar urutan resmi. PK tak cocok dilaporkan, tidak
  digabung otomatis.
- Multi-Bapas: satu file config lokal (tidak di-push) membawa
  identitas instansi; tanpa config = Jakarta Barat persis
  sekarang. Bapas baru clone, isi config, database kosong,
  data tetap lokal. Jangan tanam "Jakarta Barat" di fitur baru
  bila bisa dihindari.
- Audit log Admin TU mencatat siapa mengubah apa, tanpa nilai
  sensitif. Upload terklasifikasi per klien/user; berkas lama
  tetap terbaca.

## Pengujian & push

- Disiplin paket Superpowers ringan (Fayhsa 27 Des 2026,
  ADR 0014): satu berkas spec/plan/closeout per paket di
  `docs/paket/` dari template `docs/disiplin-paket/`;
  checklist bukti selesai sebelum bilang beres/live;
  review dua tahap (kepatuhan spec, lalu kualitas &
  keamanan) wajib untuk paket berisiko (hak akses, data/
  migrasi, status turunan, angka, deadline/kalender,
  nomor resmi, notifikasi keluar, AI data klien,
  keamanan, push/deploy), paket ringan cukup spec ringkas
  + review mandiri. Selesai lokal ≠ ter-push ≠ live ≠
  terlihat di perangkat Fayhsa, selalu dibedakan.
- Tanpa Playwright (dihentikan Fayhsa 16 Des 2026). Bukti =
  test otomatis `tools/test-vXXX.mjs` di salinan uji terpisah
  (bukan produksi) + cek cepat; cek perangkat Fayhsa yang
  menentukan. Paket kecil yang bisa di-pull; naikkan
  `APP_VERSION` di `public/app.js` tiap rilis + sesuaikan kunci
  versi test lama + definisi versi di arsip riwayat.
- Uji jalur upgrade database LAMA (salinan DB lama, migrasi
  sukses, data utuh), bukan cuma database fresh. Pelajaran
  v1.13: index sebelum kolomnya ada membuat server crash.
- Push/pull/apply data live masing-masing butuh kata Fayhsa
  sendiri. Paket selesai terverifikasi menunggu, tidak di-push
  sebelum ia bilang. Tutup tiap push dengan pull + restart +
  hard refresh + satu cek visual persis (versi/menu/angka).
  Screenshot Fayhsa adalah kebenaran perangkatnya; bila beda
  dari kode, diagnosis folder/instance/versi yang melayaninya
  sebelum menyatakan perilaku kode.
- Kalau ragu antara dua penafsiran, tanya dulu sebelum mengubah
  perilaku sistem. Jawaban singkat dulu, hasil kerja setelahnya.
- Checkpoint tanggal tahap + Detail rapi (v4.02,
  Fayhsa 29 Des 2026 08:36 WIB): tiap status/tahap
  ada checkpoint tanggal turunan aktivitas
  sebenarnya (registrasi, assign, penunjukan,
  bukti, draft, anev, Layak, TPP, Srikandi, wajib
  lapor terakhir, pengakhiran), format Indonesia,
  belum tercapai kosong jujur, satu sumber server
  lib/checkpoint-tahap-v402.js web+mobile sama.
  Daftar ringkas hanya checkpoint terakhir;
  rincian penuh di Detail (Detail Tugas ber-bagian
  Ringkasan/Checkpoint tahap/Bukti/Aksi, label
  pendek, HP satu kolom, tombol aksi sekali tidak
  dobel). Modal Unggah Bukti fokus unggah saja.
  Test tools/test-v402.mjs.
- Perencanaan otomatis + checkpoint per layanan
  (v4.03, Fayhsa 29 Des 2026 08:56 WIB):
  Perencanaan & Surat Perintah dari tugas PK hanya
  memilih Keperluan Surat Perintah + Tanggal
  Pelaksanaan; jenis/perihal/tempat/menimbang/
  dasar/untuk otomatis mengikuti registrasi
  (server isiOtomatisRencanaV403, kiriman manual
  diabaikan), tampil ringkasan baca-saja layanan/
  klien/jenis Litmas/pemohon/perihal/tempat.
  Non-Litmas hanya tanggal. Ambil Nomor Saja tanpa
  tugas tetap manual. View-only bernomor v4.01
  tetap. Checkpoint per layanan: Litmas berhenti
  Terkirim Srikandi (tanpa Wajib Lapor Terakhir/
  Pengakhiran), Pembimbingan wajib lapor +
  pengakhiran, layanan lain sesuai layanannya;
  Detail/Monitoring/Profil/mobile satu sumber.
  Test tools/test-v403.mjs.
- **Tugas Saya jangka pendek / Klien Bimbingan** (v4.04): Tugas Saya hanya Litmas, Pendampingan, Pengawasan per periode, Latihan Kerja, Kerja Sosial/After Care; Pembimbingan caseload lama di menu **Klien Bimbingan** khusus PK caseload sendiri Aktif Bimbingan (wajib lapor berikut, H-7, Catatan Hasil Bimbingan, riwayat). Wajib lapor jatuh tempo ≤7 hari tetap muncul Tugas Saya/Beranda, selesai dicatat hilang. Data tidak dipindah. Test tools/test-v404.mjs.
- Standar UI + Detail Tugas pola baku (v4.05,
  Fayhsa 29 Des 2026 09:08 WIB): halaman/form/modal
  mengikuti docs/standar-ui-monalisa.md + skill
  monalisa_ui_standard (referensi adaptasi GOV.UK/
  IBM Carbon/Stripe, tanpa salin merek): satu tombol
  utama, tanya sekali, info sekali, label pendek
  sentence case, hint maks satu baris, error dekat
  field, HP satu kolom, token navy-emas Plus Jakarta
  Sans spasi 4px, larangan dobel info/isi/tombol
  mirip, nama berkas mentah, modal bertumpuk.
  Detail Tugas: kepala ringkas nama+badge+chip
  tenggat/berikutnya, timeline checkpoint vertikal
  bertanggal (berikutnya emas), Bukti, aksi kaki
  sticky satu utama. Test tools/test-v405.mjs.
- **Surat Perintah tidak dibuat lagi** (v4.06, Fayhsa 29 Des 2026 09:12 WIB): keperluan/tugas sudah bernomor tombol Buat/Terbitkan/Ambil hilang di Tugas Saya, Buku Surat Perintah, dan mobile — diganti Lihat Surat Perintah + Unduh PDF view saja, isi kosong pun. Server idempoten keras satu nomor per tugas+keperluan dan Litmas+keperluan (`cariSprintTerbitV406`), klik ulang/race nomor sama; indeks unik parsial v4.06 pagar database (data lama dobel = indeks dilewati tercatat log, server jalan). Dua keperluan Litmas bukan limpahan tetap dua nomor, limpahan satu, BATAL boleh pengganti, Ambil Nomor Saja tanpa tugas tetap manual. Test tools/test-v406.mjs.
- **Tabel Tugas Saya rapi** (v4.07, Fayhsa 29 Des 2026 09:15 WIB screenshot): tanpa scroll horizontal, kolom proporsi tetap, nama klien kiri navy, meta kecil, deskripsi/catatan di Detail saja, tenggat sekali, kolom Aksi satu tombol utama sesuai tahap + Detail + menu titik tiga (Perencanaan, Lihat Surat Perintah, Asesmen, konsep), chip nomor Surat Perintah utuh wrap, pengantar satu baris, HP kartu bertumpuk berlabel. Monitoring/Klien Bimbingan/Tugas PK pola sama. Test tools/test-v407.mjs.
- **Tombol Aksi kipas ke kiri** (v4.08, Fayhsa 29 Des 2026 09:24 WIB memilih gaya B preview): kolom Aksi Tugas Saya satu tombol Aksi, klik memecah lingkaran kipas ke kiri lima aksi (Surat Perintah KONSEP, Perencanaan & Surat Perintah, Unggah Bukti Pelaksanaan, Asesmen, Detail), langkah berikutnya emas, sudah bernomor Lihat Surat Perintah, ukuran menyesuaikan tabel (lingkaran 40/38px, label pill utuh, radius dibatasi layar), klik luar/Esc tutup, keyboard panah. Klien Bimbingan pola sama; Monitoring tanpa kolom Aksi tidak dipaksakan. Test tools/test-v408.mjs.
- **Bukti Detail Tugas rapi** (v4.09, Fayhsa 29 Des 2026 09:25 WIB + koreksi label): kepala status ringkas + chip rencana/pemeriksa, langkah berikutnya satu baris, surat tugas chip per keperluan, checklist timeline label pendek + tanggal Indonesia + badge Selesai/Belum, Unduh/Peta tombol kecil, detail teknis (koordinat mentah/perihal/barcode/catatan Anev) terlipat; server checklist terstruktur tanggal/meta/detail, tanpa tanggal mentah/perihal dobel. **Surat Tugas Srikandi** (awal) beda baris dari **Laporan Final Srikandi** (di-upload PK sesudah sidang: nomor terbaca + tanggal upload + Unduh). Test tools/test-v409.mjs.
- **Kartu HP Tugas Saya** (v4.10, screenshot Fayhsa 29 Des 2026 09:35 WIB): HP tabel jadi kartu grid dua kolom penuh lebar (klien/litmas/aksi selebar kartu, tenggat-status berdampingan), lebar kolom desktop tidak ikut, nama klien token --ink kontras terang/gelap, label data-label, tombol Aksi pill nowrap tidak pecah; Monitoring/Klien Bimbingan pola sama. Test tools/test-v410.mjs.
- **Kipas HP dalam layar** (v4.11, screenshot Fayhsa 29 Des 2026 09:42 WIB): HP tombol Aksi rata kanan bawah kartu, kipas membuka kiri-atas di dalam viewport label utuh (geometri murni fanGeometriV411, tepi item dijepit 8px; ruang kiri kurang busur atas/kanan), desktop tetap kipas kiri kolom kanan; kartu HP grid minmax(0,1fr) dua kolom seimbang melebar penuh. Test tools/test-v411.mjs.
- **Checkpoint Litmas benar** (v4.12, screenshot Fayhsa 29 Des 2026 09:43 WIB): episode Litmas PB/CB/CMB kedudukannya berprogram PB/CB/CMB, klasifikasi checkpoint satu sumber klasifikasiCheckpointV412 (konteks episode eksplisit > jenis Litmas > program) supaya tidak terbaca Pembimbingan; konteks Litmas eksplisit Tugas/Detail alur/Monitoring+Beranda/Profil/mobile, riwayat Pembimbingan tertaut Litmas lama tetap Pembimbingan. Assign Layanan + Penunjukan PK satu checkpoint **Assign & Penunjukan PK** tanggal penunjukan/assign sebenarnya. Litmas: Registrasi, Assign & Penunjukan PK, Bukti, Draft, Anev, Layak, Sidang TPP, Terkirim Srikandi. Pemeriksa belum menerima = Anev tahap berikut emas Menunggu Anev. Test tools/test-v412.mjs.
- **Surat Perintah di sistem, tanpa draft Google** (v4.13, Fayhsa 29 Des 2026 10:05 WIB): Draft/KONSEP Surat Perintah Google dihapus dari kipas aksi dan semua permukaan (sprintButtonsHTML kosong, Admin kartu Surat Perintah di Sistem + Riwayat Draft Lama baca-saja tanpa tautan/kirim ulang, endpoint kirim ulang 410); penunjukan/alih PK tidak membuat draft backend Google lagi (template satu format tidak dipakai jalur ini). Notifikasi WA/email penunjukan tanpa lampiran/tautan draft, berisi link login https://monalisa.elbar.my.id/ + arahan buat Surat Perintah dari Tugas Saya, Perencanaan & Surat Perintah, nomor otomatis Buku Surat Perintah. Data draft lama historis tersimpan, tidak ditampilkan. Test tools/test-v413.mjs.
- **Dua surat + dua upload Srikandi + Nomor surat keluar operator umum** (v4.14, Fayhsa 29 Des 2026 10:11–10:15 WIB): kipas aksi menampilkan keperluan Litmas masing-masing (bernomor Lihat, belum Buat), modal Perencanaan chip status dua keperluan + bawaan belum bernomor; modal Unggah Bukti dua field Surat tugas Srikandi Kunjungan Klien/Penjamin (limpahan satu Penjamin), server jenis dokumen per keperluan idempoten, berkas lama diklaim keperluan cocok nomor/pertama kosong, checklist Detail dua baris, gerbang bukan limpahan dua surat. Urutan checklist sesudah Sidang TPP: **Nomor surat keluar** dulu, baru **Laporan final Srikandi**; nomor otomatis dari Buku Surat Keluar existing yang dicatat operator umum (antrean otomatis sesudah keputusan, checklist menunggu operator umum, nomor + tanggal tercatat terisi otomatis), bukan isian manual PK; gerbang server kirim/upload final 409 sebelum nomor tercatat. Test tools/test-v414.mjs.
- **Ikon kipas kontras + Klien Bimbingan kipas kanan** (v4.15, screenshot Fayhsa 29 Des 2026 10:21 WIB): ikon lingkaran kipas SVG currentColor 21px terang di navy/gelap di emas + border emas terbaca tema terang/gelap (emoji/glyph lama tidak kelihatan di gelap); Klien Bimbingan kolom Aksi pindah kiri, kipas menyebar ke kanan label di kanan lingkaran dalam viewport tidak menimpa header Catatan Terakhir, HP Aksi kiri bawah kartu kipas kanan; Tugas Saya tetap kipas ke kiri. Test tools/test-v415.mjs.
- **Mobile lembar aksi bawah + kartu rata atas** (v4.16, screenshot Fayhsa 29 Des 2026 10:24 WIB): HP <=640px tombol Aksi membuka lembar aksi bawah (baris lingkaran ikon + label horizontal wrap kata, langkah berikut emas, Tutup, safe-area, bisa digulir enam aksi) menggantikan kipas yang label panjangnya huruf bertumpuk vertikal; desktop tetap kipas kiri/kanan label wrap kata. Kartu HP grid rata atas, Tenggat/Status sejajar, tombol Aksi utuh dalam kartu. Test tools/test-v416.mjs.
- **Bukti tersimpan diakui + kipas satu tombol Surat Perintah** (v4.17, screenshot Fayhsa 29 Des 2026 10:36 WIB): input foto/surat modal Unggah Bukti yang dokumennya sudah tersimpan berpenanda data-tersimpan, validasi wajib global mengakuinya (input kosong bukan wajib belum diisi), label pendek data-label-wajib, status tersimpan/Unduh/koordinat baris sendiri, pesan error manusiawi di dalam kartu field bukan kolom grid sebelah, kartu dua kolom rata atas; simpan tanpa unggah ulang lolos bila bukti tersimpan. Kipas aksi satu tombol **Buat/Lihat Surat Perintah** saja, keperluan dipilih di modal sebagai kartu (bukan limpahan dua Kunjungan Klien/Penjamin, limpahan satu Penjamin); keperluan sudah bernomor kartu nomor + Lihat/Unduh terkunci tidak dibuat lagi, belum bernomor bisa Buat, bawaan modal yang belum bernomor. Test tools/test-v417.mjs.
- **Bukti dua tahap** (v4.18, Fayhsa 29 Des 2026 10:38 WIB): bukan limpahan bukti Tahap Kunjungan Klien (foto klien + surat tugas Srikandi kunjungan klien) dan Tahap Kunjungan Penjamin (foto penjamin, RT/RW, surat tugas Srikandi kunjungan penjamin, catatan), limpahan satu Tahap Penjamin; status per tahap satu sumber lib/bukti-dua-tahap-v418.js, modal unggah per tahap, gerbang draft = semua tahap selesai menurut item wajib (foto penjamin bukan limpahan + RT/RW diminta tidak menghalangi), Detail chip tahap, mobile kartu tahap + pilihan jenis foto. Test tools/test-v418.mjs.
- **Modal Perencanaan ringkas + status keperluan benar** (v4.19, screenshot Fayhsa 29 Des 2026 10:54 WIB): status keperluan Surat Perintah satu sumber lib/status-keperluan-sprint-v419.js dari semua baris Buku Surat Perintah tertaut tugas dan/atau Litmas; baris lama tanpa keperluan_sprint diklaim keperluan belum terisi (petunjuk teks menang, selain itu Kunjungan Klien dulu) supaya yang sudah bernomor tidak tampil Belum dibuat/dibuat lagi. Modal Perencanaan satu pilihan kartu keperluan saja (klik/keyboard), tanpa select dobel/hint panjang; ringkasan ringkas jenis/pemohon + tempat; sudah bernomor Lihat/Unduh terkunci, belum bernomor tanggal + Ambil Nomor. Test tools/test-v419.mjs.
- **Toast Perencanaan per keperluan + kartu HP satu permukaan** (v4.20, screenshot Fayhsa 29 Des 2026 11:00 WIB): klaim baris lama jalur Ambil Nomor memakai pemetaan status modal v4.19 + daftar keperluan tugas (limpahan satu Penjamin), toast terkunci hanya keperluan terpilih bernomor, keperluan belum bernomor Ambil Nomor jalan; kartu HP Tugas Saya satu permukaan (bingkai halaman/table-wrap dilepas HP), Tenggat/Status satu baris sejajar atas, Aksi kaki kartu selebar kartu berbingkai sama tombol kanan, audit paket C bagian kartu. Test tools/test-v420.mjs.
- **Sprint Litmas dibedakan + lampiran bukti** (v4.21, contoh Fayhsa 29 Des 2026 11:06 WIB): isi Untuk Kunjungan Klien = WBP bernama klien di instansi asal, Kunjungan Penjamin = penjamin beralamat + pemerintah setempat (satu sumber untukKeperluanLitmasV421, dipakai Ambil Nomor + cetak baris lama); tiap PDF keperluan 2 halaman + Bukti Pelaksanaan Perjalanan Dinas Dalam Kota. Test tools/test-v421.mjs.
- **Alur Kasus sinkron episode** (v4.22, screenshot Fayhsa 29 Des 2026 11:14 WIB): baris alur registrasi lama belum tertaut Litmas/kedudukan/PK tidak boleh tampil Usulan Masuk/PK kosong/checkpoint berhenti/surat-bukti kosong/timeline hanya usulan padahal episode Litmas berjalan. Resolver satu sumber episodeAlurV422 (saudara episode, registrasi.kedudukan_id, tugas tertaut, kedudukan Litmas seprogram, Litmas berjalan bertugas tunggal sejak registrasi) dipakai alurView, detail, hak akses, scope daftar PK, daftar Monitoring; detail surat perintah dua keperluan + bukti dua tahap + timeline aktivitas checkpoint. Multi-episode tidak digabung. Test tools/test-v422.mjs.

- **Bukti Detail thumbnail** (v4.23, screenshot Fayhsa 29 Des 2026 11:19 WIB): chip tahap/surat satu baris ringkas tanpa dobel checklist; foto bukti thumbnail kecil klik pratinjau besar + unduh, thumbnail server ?thumb=1 gerbang hak akses sama endpoint unduh dokumen (sharp 160px); checklist rata tanggal/badge/Unduh/Peta sejajar, HP kanan sejajar isi. Test tools/test-v423.mjs.
- **Kepala Bukti hilang + pratinjau DOCX** (v4.24, Fayhsa 29 Des 2026 11:28 WIB): bagian Bukti Detail Tugas langsung checklist thumbnail tanpa teks kepala status/rencana/pemeriksa/chip/Berikutnya (info tahap di kepala Detail + checkpoint); draft Litmas DOCX klik pratinjau isi + Download asli, konversi lokal server lib/docx-preview-v424.js tanpa dependensi/kirim keluar, gerbang hak akses persis unduh dokumen, HTML sandbox no-store. Test tools/test-v424.mjs.
- **Modal Asesmen rapi otomatis tugas** (v4.25, Fayhsa 29 Des 2026 11:33 WIB): foto klien tengah keterangan bawahnya + Ganti/Hapus Foto seperti Profil Klien (kembali ke form asesmen), layanan/tanggal/tempat/tujuan otomatis sesuai tugas satu sumber server asesmenOtomatisV425 tampil ringkasan baca-saja tanpa input manual dobel (pilih layanan hanya tanpa konteks), judul singkat, skor chip, tab berlabel HP. Test tools/test-v425.mjs.
- **Refresh tanpa login+gedung** (v4.26, Fayhsa 29 Des 2026 11:35 WIB): refresh sesi aktif layar netral logo+penanda memuat singkat selagi cek /api/me, seluruh shell login termasuk gedung sembunyi; login bergedung hanya sesi benar habis/belum login. Test tools/test-v426.mjs.
- **Asesmen satu per layanan + per instrumen** (v4.27, Fayhsa 29 Des 2026 11:47–11:50 WIB): satu episode layanan satu asesmen, daftar satu terbaru, dobel lama tidak dihapus (riwayat perubahan snapshot), simpan ulang memperbarui baris sama server tidak buat dobel, tombol baru hanya layanan belum asesmen. Simpan + finalisasi RRI/Kriminogenik/ISPN sendiri-sendiri per tab (final instrumen terkunci view saja 409, dokumen tetap, instrumen lain jalan). TTD klien sekali per layanan dipakai tiga instrumen, hanya tampil di Lembar Persetujuan/consent, dokumen instrumen hanya TTD petugas tanpa kolom klien. Test tools/test-v427.mjs.
- **Alur Proses Klien penanda aktif/belum** (v4.28, Fayhsa 29 Des 2026 11:56-11:57 WIB): Alur proses klien di Profil hanya Registrasi -> Program Aktif -> Bimbingan -> Pembimbingan, turunan satu sumber keaktifan server, keterangan Aktif/Belum Aktif Bimbingan/Berakhir — Arsip. Litmas/Rekomendasi/Sidang TPP tidak di alur ini (bisa >1 usulan), tiap Litmas hanya di Alur Litmas/Monitoring + tab Litmas. Test tools/test-v428.mjs.
- **Nomor Register Litmas satu istilah** (v4.29, Fayhsa 29 Des 2026 12:01-12:02 WIB): kolom pertama menu Litmas = Nomor Register Litmas (bukan nomor permintaan); satu istilah di pencarian/detail/cetak/Anev/Sidang/form/mobile. Kolom Pemohon ringkas pemohonLitmasHTML: instansi, nomor permintaan pemohon, tanggal permintaan, keterangan lain (surat masuk/pelimpahan/diterima/antar-Bapas). Nomor surat pemohon tetap data asal di detail + tetap ketemu pencarian. Kolom DB no_permintaan nama internal tidak diubah. Test tools/test-v429.mjs.
- **Toast tersimpan/gagal/peringatan/info kontras** (v4.30, Fayhsa 29 Des 2026 12:05 WIB): simpan berhasil toast pojok kanan bawah judul jelas **Tersimpan** + rincian, gagal merah **Gagal menyimpan/Belum berhasil** + alasan, peringatan emas gelap **Perhatian**, info navy **Informasi**; semua warna teks putih kontras jelas terang+gelap (sukses hijau-navy-emas, gagal merah). Satu pintu toast/toastTersimpan/toastGagalSimpan/toastPeringatan/toastInfo, sapu simpan utama + jalur sunyi penerimaan/password. Badan toast pointer-events none tidak menutup tombol (hanya tombol tutup bisa diklik), HP modal terbuka naik di atas kaki modal, hilang otomatis (sukses/info 4,5 dtk, gagal/peringatan 7 dtk), aria status/alert. Test tools/test-v430.mjs.
- **Tabel Bukti Pelaksanaan Sprint rapi** (v4.31, screenshot Fayhsa 29 Des 2026 12:18 WIB): lampiran Bukti Pelaksanaan Perjalanan Dinas Dalam Kota PDF + cetak HTML tabel satu kesatuan kepala satu baris lima kolom (keterangan pengesah di dalam sel kepala, tanpa baris pemisah kosong), satu pelaksana satu baris isi lima sel sejajar cukup ruang TTD + stempel, tanpa baris 2 kosong/kolom pejabat menggantung. Test tools/test-v431.mjs.
- **Kartu HP Klien Bimbingan** (v4.32, screenshot Fayhsa 29 Des 2026 12:20 WIB): HP header tabel kartu (tabel-rapi) hilang, kartu langsung tampil, Aksi menyatu kaki kartu; desktop header tetap. Test tools/test-v432.mjs.
- **Web HP sama desktop** (v4.33, Fayhsa 29 Des 2026 12:21 WIB): browser HP hanya responsif satu kolom/kartu baris/drawer/lembar aksi, bahasa visual persis desktop (token, warna teks, radius kartu/modal/tabel, tombol, chip, tab terang+gelap); mobile apps Expo memang beda tidak disamakan. Test tools/test-v433.mjs.
- **Pratinjau DOCX printout A4** (v4.34, Fayhsa 29 Des 2026 13:18 WIB): view DOCX lembar putih A4 latar gelap seperti penampil PDF; konverter lokal membaca sectPr ukuran+margin, header/footer kop berulang, styles.xml font/judul, rata/spasi/indent, numbering, tabel grid/gabung sel/arsir, gambar extent; pisah halaman = lembar baru. Modal toolbar zoom pas lebar/100%, Cetak A4, Download asli; sandbox tanpa skrip, gerbang hak akses unduh sama. Test tools/test-v434.mjs.
- **Pratinjau DOCX rapi gabungan** (v4.35, Fayhsa 29 Des 2026 13:24 WIB): tabel lebar v4.34 masih pecah, urutan tampil semua lokal tanpa kirim keluar — 1) LibreOffice headless PC DOCX→PDF printout bila terpasang (profil sekali pakai, temp dibersihkan, antre 1, batas waktu/ukuran, proksi buntu, cache memori kecil), 2) docx-preview (Apache-2.0) + JSZip (MIT) vendor lokal browser dimuat malas, altChunk/komentar mati, DOM dibersihkan unsur aktif/tautan/gambar/gaya eksternal, 3) HTML v4.34. mammoth ditolak (semantik, format tabel dibuang). Tanpa dependensi npm baru; LibreOffice tidak ikut repo, belum terpasang di PC = jalur docx-preview jalan. Test tools/test-v435.mjs.
- **Konversi DOCX tools GitHub tanpa LibreOffice GUI**
  (v4.36, Fayhsa 29 Des 2026 13:54 WIB): jalur
  LibreOffice v4.35 dilepas; pratinjau DOCX urutan
  1) PDF printout Reamkit (GitHub alex-krassavin/
  reamkit, MIT) murni JavaScript lokal server vendor
  satu berkas + font Tinos subset Latin lokal
  (callerFontProvider, fetch jaringan tidak pernah
  dipakai, dokumen tidak keluar/disimpan, batas
  ukuran/ZIP/zip-bomb, antre 1, cache memori kecil),
  2) docx-preview vendor lokal browser, 3) HTML
  v4.34. officegen (membuat, bukan konversi),
  docx2pdf (wajib Word GUI), Pandoc (struktur, gaya
  dibuang), ONLYOFFICE (server Docker besar) ditolak.
  Tanpa dependensi npm baru/aplikasi GUI di PC.
  Test tools/test-v436.mjs.
- **Lampiran usulan opsional** (v4.37, Fayhsa 29 Des 2026 17:36 WIB): upload dokumen usulan Assign Layanan tidak mandatory; tahapan input pilih tahap + jenis layanan/usulan dulu, isian berikutnya menyesuaikan jenis itu, lampiran opsional bisa menyusul (bila dilampirkan tetap divalidasi kepemilikan/kelompok). Field wajib per jenis dan gerbang anev/TPP kelengkapan tetap. Test tools/test-v437.mjs.
- **Isian Sidang TPP + laporan bulanan** (v4.38, Fayhsa 29 Des 2026 18:53 WIB): 26 isian per usulan (definisi lib/sidang-tpp-v438.js) untuk laporan bulanan Operator TPP; otomatis dari registrasi/Litmas/penjamin episode/kedudukan/asesmen satu layanan tampil deskripsi baca-saja, yang kosong + rekomendasi/deskripsi diisi PK, snapshot sidang_klien.isian_json semua pintu daftar termasuk mobile, peserta lama dihitung ulang saat dibaca, tanggal 2/3 surat Lapas tidak dihitung otomatis. Tabel peserta kolom Rekomendasi + tombol Isian TPP + badge Isian kurang. Laporan bulanan tab Jadwal & Hasil pilih bulan cetak HTML + Ekspor CSV scope peran. Keputusan/isian sudah diputuskan bisa diubah per usulan hanya dengan konfirmasi Kasi sesuai kategori (Anak BKA, Dewasa BKD) tercatat nama + catatan, server menolak tanpa konfirmasi. Test tools/test-v438.mjs.
- **Isian daftar Sidang TPP wajib lengkap** (v4.61, Fayhsa 29 Des 2026 23:03-23:04 WIB): peserta hanya bisa didaftarkan bila 26 isian lengkap; yang otomatis terisi dari registrasi/Litmas/penjamin/kedudukan/asesmen/jadwal dihitung lengkap dan tidak diisi lagi, PK hanya melengkapi yang belum otomatis + Rekomendasi + Deskripsi Usulan. Satu hitungan server `isianDaftarSidangV461` menggerbang semua pintu daftar (web antrean/detail jadwal, alur jadwal lama/baru sebelum jadwal dibuat, mobile) dan insert peserta sendiri; kurang ditolak 400 menyebut label field + `isian_kurang`/`wajib_kurang`, tanpa peserta/jadwal setengah tertulis. UI web/mobile menandai wajib (*), field kosong merah/aria-invalid dan menyebut labelnya; mobile menerima `field_isian` + `isian_otomatis` per tugas dan hanya menampilkan input belum otomatis. Test tools/test-v461.mjs.
- **Filter + paginasi Registrasi** (v4.39, Fayhsa 29 Des 2026 18:59 WIB): menu Registrasi filter pencarian/kategori/status turunan tahap/tahap/PK/tahun diterima/jenis masuk/penjamin/layanan + Reset, penyaringan + paginasi server-side satu sumber lib/registrasi-filter-v439.js sesudah scope peran/kategori, opsi PK/tahun/layanan + hitungan kartu dari meta dasar scope, per halaman 10/20/50/100 bawaan 20, Sebelumnya/Berikutnya + Menampilkan a–b dari total, ganti filter kembali halaman 1, kolom PK tampil. Web HP sama gaya desktop responsif (toolbar dua kolom, tabel kartu Aksi kaki, pager bertumpuk); mobile Expo tidak berubah. Test tools/test-v439.mjs.
- **Data Registrasi tampil di tabel filter** (v4.41, Fayhsa 29 Des 2026 19:39 WIB): scope antrean Registrasi PK membaca PK episode (klien/kedudukan tertaut/alur episode/tugas registrasi), bukan hanya klien.pk_id yang bisa kosong/PK lain; scope kategori seksi tetap + registrasi PK sendiri lintas kategori + belum terikat klien. Masuk menu Registrasi dari navigasi filter bawaan semua (filter lama tidak nyangkut), kembali dari detail/Back mempertahankan filter. Keterangan scope tampil di bawah Filter Registrasi. Test tools/test-v441.mjs.
- **Kartu Registrasi + Data Anak bawah** (v4.42, Fayhsa 29 Des 2026 20:13 WIB): kartu tahap menghitung registrasi aktif per tahap dalam cakupan akun (VERIFIKASI_DOKUMEN lama masuk Diterima), angka asli tampil langsung, keterangan menyebut yang dihitung + aktif/selesai/ditolak/dibatalkan/total cakupan; klien lama tanpa antrean lewat Ubah Data. Panel Data Anak Belum Lengkap paling bawah sesudah daftar registrasi, tabel standar (Klien/No Register/Layanan/Pemohon/Data Kurang badge/Aksi Ubah Data), pencarian server nama/no register/pemohon/layanan/kurang + paginasi 10/20/50/100, HP kartu Aksi kaki. Test tools/test-v442.mjs.
- **Tabel + kartu statistik Registrasi sesuai isi** (v4.44, Fayhsa 29 Des 2026 20:24–20:26 WIB): tabel Filter Registrasi lebar kolom seimbang colgroup (Klien terlebar 23%), kepala kolom utuh wrap wajar, nama + meta layanan/penjamin baris kecil, nomor register utuh nowrap, aksi sejajar; desktop tabel, HP kartu Aksi kaki tetap. Kartu statistik mengikuti isi registrasi cakupan dari meta dasar yang sama dengan tabel (lib kategori/penjamin/belum_pk): Total selalu, status/kategori/Belum Ada PK hanya tampil bila ada isinya, tahap berjalan sebagai chip berisi saja; klik kartu/chip menyaring, klik lagi melepas. Test tools/test-v444.mjs.
- **Panel Data Anak tanpa paragraf penjelasan** (v4.43, Fayhsa 29 Des 2026 20:22 WIB): teks penjelasan di bawah judul Data Anak Belum Lengkap dihapus; panel tinggal judul + pencarian/paginasi/tabel v4.42 paling bawah. Aturan kelengkapan/penanggung jawab/gerbang anev-TPP tidak berubah, label/badge/notice Ubah Data tetap. Test tools/test-v443.mjs.
- **Logo login tema terang navy** (v4.47, Fayhsa 29 Des 2026 20:57 WIB): logo asli putih di kartu form login/ganti password hanya di tema terang diwarnai navy token --navy lewat filter CSS; tema gelap tetap putih, logo sidebar/loading/cek sesi tidak berubah, tidak digambar ulang. Test tools/test-v447.mjs.
- **Kontras AA + tipografi satu tangga** (v4.48, Paket 1 audit UI/UX unslop + UI/UX Pro Max, Fayhsa 29 Des 2026 21:23 WIB): permukaan kerja hanya tangga ukuran token --fs-12/13/15/17/20/26/34 (294 deklarasi lama dipetakan terdekat, setengah piksel hilang; dropdown 15/13, alias h2/h3/stat ikut tangga). Pengecualian bukan tipografi kerja: login, loading/cek sesi, dokumen/cetak A4, tooltip+pin peta, inisial avatar, glif ikon. Token teks kecil --muted/--faint/--gold-text + status *-text terang+gelap lulus WCAG AA >=4,5:1 di permukaan putih/surface/bg/pastel/soft dan padanan gelapnya (dihitung test, min terang 4,68:1 sky-text, min gelap 4,80:1 faint); emas identitas --gold tetap latar/garis/aksen, teks emas kecil memakai --gold-text (#7A5C00 terang/#E7C65A gelap), placeholder + hitungan tab tanpa opacity pelemah. Login (selain logo v4.47) dan cetak dikembalikan token lama, tidak berubah. Test tools/test-v448.mjs.
- **Badge tunggal per baris/kartu** (v4.49, Paket 2 audit UI/UX unslop + UI/UX Pro Max, Fayhsa 29 Des 2026 memilih paket 2): badge pill hanya status utama baris/kartu (+ peringatan tenggat lewat/hari ini); kategori Anak/Dewasa, risiko, residivis R/Aktif lagi, Data Belum Lengkap, kelengkapan, Litmas historis, anev di daftar Litmas, ad-hoc/wajib-lapor di Tugas Saya, hitungan chip kepala kartu/toolbar, dan penanda sekunder lain menjadi teks meta kecil `.meta-penanda` berwarna token *-text AA v4.48 tanpa latar pill — informasi tidak hilang. Sapu Registrasi, Litmas, Tugas Saya, Klien Bimbingan, Anev, Daftar Klien/Profil 360, Beranda, persuratan, Manajemen User; badge keaktifan dobel di nama Daftar Klien dihapus (kolom Keaktifan yang utama). Login + dokumen/cetak A4 tidak disentuh. Test tools/test-v449.mjs.
- **Sentuh HP seragam >=42px** (v4.50, Paket 3 audit UI/UX, Fayhsa 29 Des 2026 memilih paket 3): audit menemukan target sentuh web HP 32-46px belum seragam; satu blok CSS akhir @media screen <=860px menyapu tombol/tab/aksi/pager/filter/modal/kipas aksi/item dropdown/field/label centang-radio/tombol ikon permukaan kerja (#appView/.modal/#toastRoot) menjadi tinggi sentuh minimal 42px, lingkaran kipas HP 42px, titik wizard area sentuh diperluas ::after. Desktop di luar media itu tidak berubah/tidak membengkak; login .auth-v8 + cetak A4 tidak disentuh. Test tools/test-v450.mjs.
- **Sinkron Alur Kasus** (v4.51, screenshot Fayhsa 29 Des 2026 22:02-22:03 WIB, semua registrasi/layanan/kategori/tahun episode lama-baru): baris alur registrasi belum tertaut Litmas/kedudukan/PK dijembatani resolver episode (kandidat Litmas bertugas dipersempit jendela registrasi, tunggal saja, multi-episode tidak digabung; PK dari tugas episode); tahap turunan + cermin SQL Monitoring membaca fakta tugas/registrasi dan tidak mundur dari checkpoint tercapai; layanan episode dari jenis usulan/jenis masuk bila tautan belum lengkap (Litmas checkpoint 8 + Surat Perintah per keperluan, bukan non-Litmas); timeline tanpa kode mentah/dobel, bukti satu sumber Tugas Saya/Monitoring. Satu sumber lib/alur-kasus-sinkron-v451.js. Test tools/test-v451.mjs.
- **Permukaan kerja datar** (v4.52, Paket 4 audit UI/UX): gradasi/glow hanya login/Beranda/success screen + kartu statistik/ringkasan (v4.54); tabel/form/Admin/menu kerja warna solid navy-emas + hairline tanpa glow/backdrop blur, kicker uppercase jadi label sentence case. Login/Beranda/success/dokumen A4 tidak disentuh. Catatan: v4.51 dipakai paket Alur Kasus kanal lain, paket ini v4.52. Test tools/test-v452.mjs.
- **Tab aktif terbaca + kartu statistik bergradasi** (v4.54, Fayhsa 29 Des 2026 22:24-22:28 WIB): semua tab tipe adaptif/Admin/modal/Profil/ref lebar mengikuti isi (bukan pill memanjang flex), label+ikon tab aktif putih di atas navy (gelap biru #1E4A75) kontras AA terang+gelap, ikon emas, hitungan emas-navy; blok datar v4.52 tidak boleh mengganti latar tab tanpa warna fontnya. Kartu statistik/ringkasan .stat + attention-card gradasi halus navy-emas disesuaikan tema terang/gelap teks ink/muted kontras; tabel/form tetap datar hairline v4.52, login/A4 tidak disentuh. Test tools/test-v454.mjs.
- **Hint satu kalimat + istilah tombol satu** (v4.53, Paket 5 audit UI/UX): 78 hint dua kalimat lebih (dari 180 hint) dipadatkan jadi satu kalimat tanpa menghilangkan makna wajib/peringatan hukum; hint baru maks satu kalimat. Istilah tombol permukaan kerja satu pola: **Simpan Perubahan** hanya edit data tersimpan, **Simpan**/**Simpan <Objek>** untuk baru/umum; **Reset filter** satu-satunya istilah reset saringan/pencarian; **Batal** keluar form tanpa simpan, **Tutup** menutup detail/pratinjau/langkah, **Batalkan** membatalkan nomor/registrasi tercatat; **Detail** rincian baris/modal, **Lihat** dokumen/halaman; **Lihat Surat Perintah** pratinjau, **Unduh PDF** unduh berkas, **Cetak** cetak langsung; **+ Tambah <Objek>**, **Hapus/Ganti/Unggah Foto**, **Reset Password**, **← Kembali** huruf/pola konsisten. Login .auth-v8 + dokumen/cetak A4 tidak disentuh. Test tools/test-v453.mjs.
- **Info PK Sidang TPP** (v4.55, Fayhsa 29 Des 2026 22:36-22:37 WIB): kolom Nama PK (nama + jenjang lengkap + jumlah peserta/antrean per PK) di tabel Jadwal Sidang TPP tab Antrean, Kasus Layak Sidang, Jadwal & Hasil, dan Peserta terdaftar detail — desktop tabel, HP kartu berlabel Nama PK. Chip ringkasan + filter PK awalnya ada, **dihapus v4.60** (Fayhsa 29 Des 2026 23:00 WIB: tampilan filter tidak usah) — dropdown Semua PK + chip nama PK antrean/jadwal/peserta hilang, kolom Nama PK tetap; server pk_id jadwal tetap untuk pemanggil lain. Test tools/test-v460.mjs. PK peserta satu definisi server (penulis Litmas > PK tugas terakhir > PK klien), ringkasan mengikuti scope peserta (Operator/Admin semua, PK caseload sendiri, kategori seksi). Test tools/test-v455.mjs.
- **Info PK semua jadwal/agenda** (v4.56, Fayhsa 29 Des 2026 22:28 WIB): tiap baris jadwal/agenda tampil PK penanggung jawab (nama + jenjang lengkap, belum ada PK disebut apa adanya) — Beranda Litmas mendekati tenggat/Jadwal hari ini/Agenda minggu ini/akhir bimbingan, menu Agenda & Pengingat semua jenis (tenggat Litmas, jadwal, wajib lapor turunan, Sidang TPP daftar PK peserta, akhir/H-7, batas lapor diri, verifikasi pencabutan, transisi, laporan bulanan, investigasi, anev, finalisasi, alur), Jadwal Pembimbingan + Profil Klien 360 tab Jadwal. Sumber penugasan sama (PK Litmas > PK klien; sidang PK peserta), scope peran tidak berubah. Test tools/test-v456.mjs.
- **Peran Fungsional Umum bukan pejabat bukan PK** (v4.57 label Pegawai, diganti Fungsional Umum v4.58 Fayhsa 29 Des 2026 22:45 WIB; kode internal tetap PEGAWAI agar migrasi aman, Fayhsa 29 Des 2026 22:42-22:44 WIB): peran dasar PEGAWAI untuk TU/operator/arsip/umum, Admin TU membuat akunnya; bawaan hanya Beranda, Surat Perintah nomor sendiri, Kritik & Saran, scope klien fail-closed tanpa fungsi (tidak pernah seluruh Bapas hanya karena bukan PK, Persuratan saja tidak membuka klien/peserta sidang). Hak kerja dari Admin TU dan cabut langsung tertutup: Peran Tambahan Operator Persuratan (Buku Surat Keluar terbit/batal nomor + antrean), bantu Kasubsi Registrasi Anak/Dewasa per seksi (scope kategori seksinya), Operator TPP (antrean + Jadwal & Hasil Sidang TPP), atau Fungsi Tugas operator setara. Batas keras peran tambahan tidak pernah Admin/Kepala/Kasi/PK dan Arsip Data salah input tetap Admin TU. Migrasi CHECK users/hak_akses + seed matriks minimal. Test tools/test-v457.mjs. **Di bawah Kasubsi atasan** (v4.59, Fayhsa 29 Des 2026 22:46 WIB): Admin TU wajib memilih Kasubsi atasan langsung (orangnya, Registrasi/Bimkemas/Bimker Anak/Dewasa) untuk akun Fungsional Umum (`users.atasan_kasubsi_id`, migrasi idempoten, lama NULL = belum diatur fail-closed); seksi akun + scope kategori data mengikuti atasan bila hak kerja ada (atasan saja tidak membuka klien), peran tambahan pembantu Kasubsi tidak boleh beda seksi atasan, Kasubsi ber bawahan tidak bisa nonaktif/ganti peran sebelum bawahan dipindah, label tampil "Fungsional Umum di bawah Kasubsi …" + nama atasan di Manajemen User/Profil Saya. Test tools/test-v459.mjs.
- **Isian Sidang TPP per jenis + proses selain Litmas** (v4.62, Fayhsa 29 Des 2026 23:06-23:07 WIB): isian daftar dibedakan Litmas (26 v4.38), Izin Keluar Negeri (inti+lama/ekspirasi/RRI/ISPN/kriminogenik+negara tujuan/alasan/berangkat/kembali/alamat selama izin, tanpa ditahan/1/2/2/3), Pencabutan (inti+lama/ekspirasi/RRI/ISPN/kriminogenik+alasan/pelanggaran/tanggal pelanggaran), Diversi (inti+residivisme/kriminogenik+kesepakatan/pihak korban/tanggal kejadian, tanpa lama/ekspirasi/RRI/ISPN), Pengadilan Anak (inti+residivisme/ISPN/kriminogenik+pengadilan/nomor perkara/tanggal sidang pengadilan), Lainnya (inti 16). Definisi satu sumber lib/sidang-tpp-jenis-v462.js; jenis dari pilihan form sah > jenis jadwal > jenis usulan/Litmas, wajib lengkap per jenis (otomatis dihitung lengkap v4.61), snapshot jenis_daftar_tpp, peserta lama turunan, isian izin otomatis dari permohonan izin LUAR_NEGERI terakhir. Proses selain Litmas (izin keluar negeri/pencabutan/lainnya seed jenis proses episode yang sama, label tanpa Litmas; diversi/pengadilan anak sudah ada) alur persis Litmas: registrasi episode → penunjukan PK/tugas → bukti dua tahap → draft+pilih anev → Layak → antrean → daftar isian per jenis → keputusan → nomor surat keluar → Srikandi, tanpa mesin dobel. UI web pilihan Jenis daftar mengganti field wajib, mobile label/jumlah dinamis. Laporan bulanan kolom Jenis Daftar + gabungan 26+14 field. Test tools/test-v462.mjs.
- **Klien lama menerima layanan baru** (v4.63, Fayhsa 29 Des 2026 23:12 WIB): klien migrasi/historis/Berakhir data belum lengkap tetap bisa diproses menerima layanan baru semua jenis (Litmas, Pendampingan, Pembimbingan, Pidana Pengawasan, Pidana Kerja Sosial, After Care, Latihan Kerja Anak) sebagai episode registrasi baru di klien sama; riwayat lama apa adanya tidak dipaksa alur baru dan tidak ditimpa — kedudukan riwayat/migrasi (legacy_json/no_register_lama) atau masa berjalan sudah lewat tidak dipakai ulang assign (episode baru baris sendiri, pakai ulang hanya episode berjalan yang sama), status tersimpan Selesai hidup lagi jadi Registrasi saat episode baru lahir (riwayat pengakhiran tidak dihapus, turunan Aktif Bimbingan + gerbang pengawasan/izin/bimker tidak terkunci status lama). Pidana Pengawasan pilihan Assign Layanan Pasca-Ajudikasi wizard (jenis + masa 1–36 bulan turunan tanggal akhir episode, catatan pengawasan berprogram+periode, tugas dari penunjukan); menu Pengawasan menjalankan/memantau episode + pengawasan program Aktif Bimbingan. Mandatori Dewasa tidak menghalangi klien/penjamin lama, Litmas pasif lama tidak menghalangi Litmas baru. Test tools/test-v463.mjs.
- **Alur Kasus persis menu Litmas + satu modul sumber episode** (v4.64, Fayhsa 29 Des 2026 23:27–23:31 WIB): episode Litmas yang sama tampil sama persis di Alur Kasus, menu Litmas, Detail Tugas, Monitoring, Beranda, Mona, mobile — nama klien benar (bukan penjamin), PK penunjuk, tahap label progres menu Litmas, checkpoint tanggal sama Detail Tugas (Registrasi = registrasi asal episode paling awal semua tautan, bukti saudara milik Litmas episode), surat/bukti/timeline episode. Baris alur registrasi salah ikat klien penjamin/belum tertaut dijembatani tautan kuat kedudukan/Litmas/registrasi walau klien beda (jembatan tugas lemah tetap klien sama, multi-episode tidak digabung); tautan otoritatif assign/penunjukan/wizard mengoreksi ikatan salah lama. Keputusan murni episode SATU MODUL lib/alur-episode-v464.js (tahap Monitoring 9 + pemetaan, cermin SQL dibangkitkan dari peta sama, label progres, checkpoint v4.02 satu pintu, tenggat tugas, hari kerja Litmas, badge risiko, hitung per tahap pipeline) — tidak dihitung ulang di permukaan lain; status klien/kalender tetap lib/status-kalender.js, caseload/scope satu predikat server. Data lama dibaca apa adanya: tahap turunan sejauh bukti ada, checkpoint kosong jujur tidak dikarang, episode baru alur penuh. Test tools/test-v464.mjs.
- **Paginasi server + payload ringkas daftar** (v4.65, Fayhsa 29 Des 2026 23:50 WIB, perbaikan load urutan 1): daftar Klien/Litmas/Tugas/Alur mode `?ringkas=1` selalu berpaginasi server (Klien 50, lain 20, limit maks 100) payload whitelist field tabel+aksi saja (lib/paginasi-ringkas-v465.js; tanpa legacy_json/NIK/alamat/checklist rinci/hasil penggalian), rincian penuh dimuat saat detail dibuka per id; tanpa ringkas perilaku lama utuh untuk picker/mobile. UI Daftar Klien/menu Litmas/Daftar Alur Monitoring/Tugas Saya/Tugas PK memakai ringkas; Tugas Saya+PK berpaginasi, status/pencarian disaring server, hitungan status dari server; lingkup Tugas Saya disaring SQL sebelum perkayaan; peta Surat Perintah hanya tugas halaman. Ukur sandbox 2.000 episode: empat daftar 98-290 ms, 12-43 KB (lama 0,4-13,6 dtk, 1,3-13,2 MB). Test tools/test-v465.mjs.
- **Mona typo bimbingan + sapaan ringkas** (v4.66, Fayhsa 29 Des 2026 23:53–23:54 WIB): typo wajar kata bimbingan (bimhigannya/bimhingan/pembimhigan) dinormalisasi sebelum klasifikasi Mona; "bimhigannya?"/"bimbingannya?" dijawab data klien Aktif Bimbingan caseload penanya, klien bernama "sudah aktif belum bimhigannya" dijawab status Aktif/Belum Aktif/Berakhir klien itu dalam scope hak akses/caseload (nama mirip PK lain tidak bocor, ambigu diminta memilih), panduan murni dan pengakhiran tetap lingkupnya. Sapaan awal web + jawaban bantuan Mona ringkas (sapa + mau cek apa + dua contoh pendek sesuai peran), tidak lagi daftar kemampuan panjang. Test tools/test-v466.mjs.
- **Asesmen mandatori semua per instrumen** (v4.67, Fayhsa 29 Des 2026: "asesmen isiannya mandatory semua ya, kalo gak diisi gak bisa di simpan", "simpan dan finalisasi tiap bagian asesmen ya, jangan sekaligus", isi PDF sesuai form, ttd PK kanan bawah): semua isian manual RRI (Bagian A/B/C/D), Kriminogenik (30 soal + B.1/B.2), ISPN (demografi, lama/sisa pidana, tindak pidana 1 dari daftar master, 31 indikator, catatan PK tiap dimensi — tulis "Tidak ada" bila memang tidak ada) wajib lengkap sebelum instrumen itu bisa disimpan/difinalisasi; penegakan UI (tanda *, yang kurang disebut + disorot) DAN server (`lib/asesmen-mandatori-v467.js` satu sumber label, penolakan 400 `isian_kurang` label manusiawi), isian otomatis/terhitung (skor/kategori/identitas registrasi/layanan-tanggal-tempat-tujuan tugas/umur/data PK) bukan isian manual. Simpan + finalisasi terpisah per instrumen di asesmen terdaftar DAN Asesmen Manual (paritas form sama; manual identitas + tanggal/tujuan/lokasi juga wajib, status final `asesmen_manual_instrumen_status`), kiriman tanpa instrumen ditolak server jangan sekaligus, instrumen final terkunci view saja (manual berinstrumen final tidak bisa dihapus), instrumen lain tidak tertimpa/terkunci. Finalisasi menyimpan isian terbaru form dulu satu transaksi atomik lalu mengunci; masih kosong ditolak menyebut yang kurang, tidak terkunci, data lama utuh, isian form tidak hilang. Data lama belum lengkap tidak dihapus, tetap bisa dibuka, simpan/finalisasi berikutnya wajib lengkap. Consent + TTD klien sekali per layanan dan risiko satu sumber (RRI utama, ISPN cadangan) tidak berubah. Dokumen/PDF per instrumen sesuai isian form (centang/skor/kategori/demografi/catatan), ttd PK nama + spesimen di kanan bawah tiap dokumen instrumen (Lembar Persetujuan klien kiri, PK kanan). Test tools/test-v467.mjs.
- **Mobile Detail Tugas + lampiran chat anev** (v4.73, Fayhsa 30 Des 2026 19:26 WIB): draft Surat Perintah tidak dimunculkan lagi di Mobile (Detail Tugas + daftar Surat Perintah, PDF sistem saja); lokasi bukti pelaksanaan berkoordinat bisa diklik membuka map (geo:, cadangan Google Maps); tahap bukti semua selesai = Tambah Bukti Foto hilang + kabar lengkap, belum lengkap tetap ada keterangan tidak wajib/tidak mandatori; Langkah Tugas + Checkpoint Tahap collapse/expand bawaan tertutup berhitungan selesai/total; chat anev Mobile menampilkan Lampiran (draft Litmas terunggah + lampiran chat jenis `Lampiran Chat Anev`) tombol Unduh + tombol attach unggah PDF/DOC/DOCX/JPG/PNG maks 10MB selama chat boleh tulis, server gerbang penulis+pemeriksa (PK lain 404), read-only unggah ditolak unduh tetap boleh. Test tools/test-v473.mjs.
- **Wajib lapor kiosk lobby** (v4.74, Fayhsa 30 Des 2026 20:11-20:39 WIB): pintu `monalisa.elbar.my.id/wajiblapor` tanpa login cukup scan barcode QR sekali pakai (token acak 128-bit hash saja tersimpan, terikat klien+jadwal, berlaku s.d. sehari sesudah jadwal, sesi 10 menit, batas scan gagal); barcode di-generate hanya PK penanggung jawab klien Aktif Bimbingan dari Profil Klien web (unduh PNG) dan Mobile PK (QR tampil), generate baru membatalkan lama. Idle = layar informasi+aturan wajib lapor motion graphic tanpa suara logo Monalisa+Kemenimipas; scan sah tampil biodata+jadwal (tanpa NIK/alamat), photo box kamera timer 10 detik ulangi sampai oke, selesai terima kasih + barcode hangus, foto jenis `Foto Wajib Lapor Kiosk` satu pintu. Bukti antrean validasi Beranda PK (endpoint Mobile sama), validasi form wajib lapor = jadwal Hadir dedupe bulan + Catatan Hasil Bimbingan berfoto kiosk, tolak wajib alasan jadwal belum terpenuhi. Rekapitulasi `/wajiblapor/rekapitulasi` petugas login dipilih per tanggal (foto, nama klien, waktu, nama PK, status) scope klienScope fail-closed. QR encoder lokal lib/qr-kiosk-v474.js tanpa dependensi baru. Test tools/test-v474.mjs. Validasi kiosk juga di Mobile PK (v4.75): antrean Beranda berfoto + layar validasi form wajib lapor/tolak beralasan, foto jalur token PK penanggung jawab `/api/mobile/v1/wajiblapor/:id/foto`. Test tools/test-v475.mjs. UI/UX kiosk satu layar (v4.76, Fayhsa 30 Des 2026 21:11 WIB): halaman /wajiblapor satu page 100dvh tanpa scroll semua tahap, responsive clamp + breakpoint HP/layar pendek, idle motion graphic logo Monalisa+Kemenimipas, tombol Mulai Wajib Lapor besar berkilau, kamera preview sudut emas + garis pindai + pil status + progres Pindai/Cocokkan/Foto/Selesai, photo box cermin countdown angka+bilah 10 detik+kilat; logika v4.74 utuh. Test tools/test-v476.mjs.
- **Nomor HP kiosk + notifikasi WA lokal** (v4.77, Fayhsa 30 Des 2026 21:28 WIB): layar biodata scan barcode kartu Nomor HP tersamar + form isi (belum ada)/ubah (berubah) dalam sesi kiosk sah, validasi HP Indonesia kanonis, riwayat sumber `Wajib lapor kiosk` atas nama PK. Sesudah foto tersimpan notifikasi API WhatsApp lokal/Gateway Sendiri gambar+caption terima kasih+tanggal/waktu kedatangan; penerima 2026 nomor PK penanggung jawab bukan klien, mulai 2027-01-01 nomor HP klien; gagal kirim tidak menggagalkan wajib lapor, tercatat aktivitas tanpa nomor. Test tools/test-v477.mjs.
- **Menu Surat Perintah terkunci + format sprint Litmas** (v4.78, Fayhsa 30 Des 2026 21:42-21:47 WIB): klien/episode yang sprint-nya sudah dibuat dari tugas tidak bisa dibuat lagi lewat menu Surat Perintah web+Mobile (picker nonaktif berlabel, server 409 sumber `MENU_SURAT_PERINTAH` keperluan apa pun, nomor tidak terbakar); keperluan berikutnya lewat Tugas Saya, Ambil Nomor Saja tanpa tugas tetap boleh. Format sprint Kunjungan Penjamin + Kunjungan Klien ke Lapas/Rutan persis dua lampiran Fayhsa halaman 1-2: kop alamat+Telepon : + website/Pos-el, garis hitam, SURAT PERINTAH garis bawah, Menimbang a-b, Dasar a-c (c = surat pemohon nomor surat permintaan/masuk/pelimpahan + tanggal surat + Perihal Permintaan Permohonan Pembuatan Litmas <usulan> untuk Narapidana a.n nama klien tebal, bukan nomor register Litmas), Kepada Nama/NIP/Pangkat / Golongan/Jabatan jenjang lengkap, Untuk 1 sub a Penjamin bernama … Beralamat …; serta b Pemerintah Setempat (penjamin) atau WBP bernama klien yang bersangkutan tanpa tempat (klien), butir 2-6 persis (tanggal pelaksanaan, integritas, SUAP/GRATIFIKASI, SPAK-SPKP, lapor Kepala), kota/tanggal + Kepala, logo ttd elektronik + `${ttd_pengirim}` kiri; halaman 2 Bukti Pelaksanaan judul dua baris instansi, Nomor/Tanggal pelaksanaan, tabel 7 kolom kepala abu-abu dua tingkat (Pejabat / Petugas yang mengesahkan: Nama/Jabatan/Tanda Tangan dan Stempel), satu baris pelaksana tinggi; renderer sprint lama menu Litmas sama. Data jangan salah: penjamin tertaut episode Litmas/kedudukan satu sumber alamat + Kelurahan/Kecamatan tanpa dobel (salinan lama cadangan saja), petugas Kepada + Pelaksana SPD = PK pelaksana tugas/Litmas nama/NIP/pangkat/jabatan jenjang lengkap bukan pembuat nomor/data contoh. Test tools/test-v478.mjs.
- **Numbering sprint Menimbang/Dasar huruf semua jenis** (v4.79, Fayhsa 30 Des 2026 22:07 WIB "numberingnya belum pake huruf"): Menimbang+Dasar selalu a. b. c. persis lampiran di PDF (`lib/pdf-surat-perintah-v378.js`) + cetak HTML (`suratPerintahHTMLV378`), semua jenis sprint termasuk generik tanpa keperluan kunjungan dan baris lama keperluan kosong (v4.78 huruf hanya kunjungan klien/penjamin); Untuk tetap angka 1. 2. 3. sub a) b); awalan penomoran lama/ketikan a./b)/1./2. di isi Menimbang/Dasar dibuang saat model dibangun agar tidak dobel; sprint sudah bernomor data/nomor tidak berubah, render ulang tampil huruf. Test tools/test-v479.mjs.
- **Tabel halaman 2 sprint persis lampiran semua jenis** (v4.80, Fayhsa 30 Des 2026 22:12-22:15 WIB): halaman 2 Bukti Pelaksanaan Perjalanan Dinas Dalam Kota semua sprint (termasuk generik/lama keperluan kosong, model selalu membawa buktiPelaksanaan) persis lampiran terukur PDF: judul dua baris instansi y=51pt, Nomor/Tanggal, tabel x=57,5pt lebar 474pt kolom 24/151,5/38,5/54,5/71,5/58,5/75,5pt, kepala abu-abu #D9D9D9 dua tingkat 15+29,5pt (Pejabat / Petugas yang mengesahkan: Nama/Jabatan/Tanda Tangan dan Stempel) + strip putih tipis bawah sel rowspan, baris isi 352pt; PDF lib/pdf-surat-perintah-v378.js + cetak HTML satu helper buktiSpdHTMLV480 semua permukaan (Surat Perintah, sprint lama Litmas, salinan Catatan Bimbingan); data Pelaksana SPD = PK pelaksana tugas/Litmas nama/NIP/jabatan jenjang lengkap bukan pembuat nomor/data contoh; numbering huruf v4.79 tetap. Test tools/test-v480.mjs.
- **Chat Anev Mobile permintaan gagal** (v4.81, screenshot Fayhsa 31 Des 2026 00:30 WIB): pesan generik "Permintaan gagal" hanya dari respons tanpa field error (gerbang tunnel 502/503/504 HTML saat server sesaat tak terjangkau/proses mati; error Monalisa sendiri selalu JSON berpesan). Mobile ambilChatAnev coba ulang otomatis maks 3x galat sesaat (jaringan/500/502/503/504, jeda 1,5+3 dtk; 401/403/404/409 tidak diulang), pesanGalatStatus 502/503/504 jujur server belum terjangkau sesaat, penyegaran websocket/polling muat(diam) tidak menimpa chat tampil dengan kotak galat; server handler upgrade websocket + pembaca frame klien dijaga try/catch agar tidak menjatuhkan proses (gagal = socket tutup, klien polling). Gerbang chat penulis+pemeriksa tidak berubah. Test tools/test-v481.mjs.
- **Kop semua surat persis lampiran nota dinas email** (v4.87, Fayhsa 31 Des 2026 09:22 WIB): satu sumber lib/kop-surat-v487.js `kopBarisSuratV487` + `kopSuratHTMLV487` — logo Kemenimipas kiri, KEMENTERIAN IMIGRASI DAN PEMASYARAKATAN REPUBLIK INDONESIA / DIREKTORAT JENDERAL PEMASYARAKATAN / KANTOR WILAYAH DAERAH KHUSUS JAKARTA / BALAI PEMASYARAKATAN KELAS I JAKARTA BARAT (terbesar) / Jalan Palmerah Barat V No. 12 Palmerah, Jakarta Barat, 11480 / Telepon : 021-5483734 / Pos-el : bapas.jakbar@kemenimipas.go.id, garis ganda hitam; tanpa website/laman, tanpa faksimile (kop sprint v4.78 alamat+Telepon sebaris + website;Pos-el dan kop asesmen faksimile+laman diganti). Data dari config instansi (alamat_kop bawaan persis lampiran + kode pos). Dipakai model Profil Klien, Catatan Hasil Bimbingan, Surat Perintah, Laporan Pendampingan, Dokumen Asesmen HTML+PDF, cetak sprint Litmas lama, dokumen HTML server (rekap absensi/TPP, surat tugas, standar bimbingan), cetak generik app.js (pemanggilan/izin/BAP/penghentian/laporan) + Laporan Bulanan; garis kop semua lib PDF ganda hitam. Sprint bernomor data tidak berubah, render ulang kop baru. Test tools/test-v487.mjs.
- **Urutan nomor per kode klasifikasi lengkap** (v4.88, Fayhsa 31 Des 2026 10:34 WIB): tiap kode klasifikasi 3 tingkat urutan nomornya sendiri (PK.07.01 sendiri, SA.02.03 sendiri), berlaku semua klasifikasi kedua buku (Surat Keluar per tahun, Surat Perintah lintas tahun, termasuk laporan pendampingan PK.07.02 + antrean nomor Litmas); kode 2 tingkat resmi (KS.03 dst) urut kodenya sendiri dan sah ditambah/diubah. Kunci urutan kode klasifikasi, bukan jenis_id (lib/urut-nomor-klasifikasi-v488.js): baris jenis duplikat berkode sama, kode jenis pernah diubah, klasifikasi baris lama kosong/rusak tidak memecah urutan — nomor terbit ikut terbaca, batal tidak dipakai ulang, tingkat keamanan tidak memisah urutan. Daftar klasifikasi membawa urut_berikutnya per kode, form kedua buku menampilkannya. Test tools/test-v488.mjs.
- **Mobile Daftar Sidang TPP rapi + perkara otomatis** (v4.98, Fayhsa 31 Des 2026 13:52 WIB): tulisan isian otomatis tidak dimunculkan sebagai daftar teks lepas di Mobile, cukup satu kotak ringkasan hitungan otomatis + form field belum otomatis bertanda *; perkara isian Sidang TPP otomatis dari perkara utama/tindak pidana tertaut/kategori tindak pidana klien digabung pasal tanpa dobel, satu sumber server web+Mobile. Test tools/test-v498.mjs.
- **Mobile Daftar TPP perkara sembunyi + risiko urut** (v4.99, Fayhsa 31 Des 2026 13:56 WIB): field Perkara tidak dimunculkan di form Mobile Daftar Sidang TPP (otomatis dari registrasi; belum terbaca = kotak peringatan lengkapi di Assign Layanan, bukan form ketik ulang, gerbang kelengkapan tetap); field hasil risiko belum otomatis tampil berurutan Hasil Risiko (RRI) → Kriminogenik → Skor ISPN pada posisi risiko pertama, urutan kolom laporan bulanan tidak berubah. Test tools/test-v499.mjs.
- **Paket 1 kritis alur audit** (v5.12, Fayhsa 31 Des 2026 15:24 WIB): Srikandi Mobile tidak 500 (perihal dari Litmas tugas, peserta langsung SELESAI satu langkah sama web); satu Litmas berjalan tetap menghalangi Litmas baru sesudah draft/anev/TPP sampai PDF final Srikandi ter-upload (status turunan, UI status_tampilan); finalisasi sebagian peserta tidak menimpa nomor/perihal/dokumen surat bersama peserta lain; Sidang TPP Ditunda boleh daftar ulang, Perlu Perbaikan wajib revisi draft + anev Layak sesudah sidang itu sebelum daftar ulang (web+Mobile); pipeline Monitoring 9 tahap hanya episode Litmas, non-Litmas tidak menggelembungkan Pelaksanaan. Test tools/test-v512.mjs.
- **Paket 2 satu sumber status audit** (v5.13, Fayhsa 31 Des 2026 15:38 WIB "lanjut"): status tugas BARU/DIPROSES/SELESAI satu definisi murni lib/status-sumber-v513.js — tampilan, filter, hitungan, urutan Tugas Saya (status tersimpan disinkronkan ke turunan untuk lingkup daftar sebelum SQL membaca), Mona tugas berikutnya, urutan Mobile sama; predikat Litmas berjalan satu teks SQL untuk Beranda, statistik publik, menu Litmas berjalan=1, Mona beban+daftar (draft selesai menunggu anev/TPP/Srikandi tetap berjalan, gerbang satu Litmas varian lalu-bertugas predikat sama); checkpoint penutup layanan non-Litmas = action penutup v4.68 (Laporan Pendampingan/Pengawasan Selesai/Jam Kerja Sosial Penuh/Masa After Care Berakhir/Evaluasi Akhir) tanggal aktivitas sebenarnya. Test tools/test-v513.mjs.
- **Tugas Saya profesional premium tiap peran** (v5.20, Fayhsa 31 Des 2026 16:02 WIB): satu pola alur awal sampai akhir `polaAlurTugasV520` untuk semua layanan jangka pendek — Litmas Pelaksanaan→Draft & Anev→Sidang TPP→Srikandi, Pendampingan Pelaksanaan→Laporan→Selesai, Pengawasan Periode→Langkah→Selesai, layanan lain Mulai→Pelaksanaan→Selesai; Pendampingan/Pengawasan/tugas lain mengikuti pola yang sama (chip layanan, pill fase, Berikutnya, strip alur Detail), tanpa pola tampilan sendiri. PK mengerjakan langkah berikutnya di Tugas Saya; pejabat/Admin TU memantau fase sama di Tugas PK tanpa aksi PK; Registrasi dapat mengalihkan; operator tetap tanpa menu PK. Kepala navy-emas + ringkasan Baru/Diproses/Selesai + filter segmented. Test tools/test-v520.mjs.
- **Pemberitahuan Tugas Saya hilang sesudah dibaca/selesai** (v5.21, Fayhsa 31 Des 2026 16:09 WIB "pemberitahuan di tugas saya itu gak ilang sampe kapan ?"): panel Pemberitahuan di Tugas Saya hanya berisi pemberitahuan belum dibaca yang tindak lanjutnya belum selesai (satu sumber server `notifikasiTampilRowsV521` untuk panel + badge menu, jumlah badge = jumlah baris panel); sudah dibaca langsung hilang (tombol Tandai dibaca per baris + Tandai Semua Dibaca, riwayat tetap tersimpan tidak dihapus), pemberitahuan nomor surat keluar hilang sendiri begitu PDF final Srikandi Litmas itu terunggah walau belum ditandai dibaca, gerbang v4.95 (ditahan sebelum keputusan Sidang TPP) tetap; duplikat persis jenis+judul+isi digabung satu baris berjumlah ×N dan pemberitahuan sama yang belum dibaca tidak ditumpuk lagi saat dibuat. Nomor surat keluar tetap terbaca di tugas/modal Kirim Srikandi sesudah pemberitahuan hilang. Test tools/test-v521.mjs.
- **Garis lightning peta redup** (v5.25, Fayhsa 31 Des 2026 16:19 WIB): garis putus-putus kuning terang batas wilayah sorotan Peta Sebaran diganti dua lapis di fitur GeoJSON wilayah yang ditunjuk — garis dasar emas redup utuh (#C9A84C opacity 0,38) + segmen kilat lightning pendek (#F2D98C, dash 34/190) mengalir menyusuri batas GeoJSON itu sendiri, pendaran lembut dimmer; garis penghubung tooltip pola sama (dasar redup utuh + kilat pin→tooltip, putus-putus hilang); tepi poligon sorotan ikut redup; reduced-motion kilat hilang dasar statis tetap, cetak tanpa sorotan. Test tools/test-v525.mjs.
- **Tooltip peta balloon tips mencuat dari area** (v5.26, Fayhsa 31 Des 2026 16:21 WIB): kotak info Peta Sebaran tidak lagi menempel pinggir frame v2.66, melainkan keluar di kanan/kiri titik area yang ditunjuk (kepala pin/kursor poligon/fokus/rotasi, celah 22px; sisi muat dipilih `petaTooltipLetakV526`, berbalik bila tidak muat, layar sempit sisi terluas + kotak di dalam frame) dengan ekor balloon tips menunjuk + sejajar titik itu (`--peta-tt-ekor-y-v526`); masuk bouncing keluar dari ekor (origin ekor, scale 0,3 -> 1,07 -> menetap) lalu mengambang pelan, garis lightning redup v5.25 menyambung titik -> ekor; reduced-motion statis, cetak tanpa tooltip. Test tools/test-v526.mjs.
