# AGENTS-arsip-riwayat.md — Arsip Riwayat Definisi Versi Monalisa

Arsip riwayat lengkap definisi tiap versi Monalisa (dipindah utuh
dari AGENTS.md pada perapihan 19 Des 2026, tanpa menghapus satu
baris pun). AGENTS.md kini hanya berisi aturan hidup ringkas;
file ini adalah catatan sejarah keputusan per versi — baca bila
butuh alasan/rincian versi tertentu. Definisi versi baru
ditambahkan di akhir file ini (sebelum bagian "Sebelum push"),
dan aturan hidupnya diringkas ke AGENTS.md bila mengubah aturan.

---
# AGENTS.md — Monalisa (Bapas Kelas I Jakarta Barat)

Kartu pengenal proyek ini. Baca file ini dulu sebelum mengerjakan apa pun di repo ini.
Bahasa kerja: Bahasa Indonesia. Pemilik: Fayhsa (PK, Bapas Jakarta Barat).

## Apa ini
MONALISA (Monitoring Evaluasi Kinerja Pelayanan Publik Bapas Jakarta Barat) — sistem terpadu Bapas Kelas I Jakarta Barat
(kepanjangan resmi, koreksi Fayhsa 14 Des 2026 22:33 WIB; tampil
persis di login, footer, dan cetak) dengan DUA ALUR (v1.22):
(A) Litmas: Litmas → Registrasi Klien → Penjamin → Layanan Bimbingan → PK bekerja
(surat tugas + bukti) → Anev → Sidang TPP → kirim Srikandi = Litmas selesai;
(B) Klien Aktif: registrasi berdasarkan SK reintegrasi / penetapan hakim →
penjamin → orientasi → pembimbingan berjalan → pengakhiran. Upload hasil
Srikandi adalah jembatan dari (A) ke (B), bukan penutup Litmas.
Bukan demo: aplikasi sungguhan yang dipakai kerja sehari-hari.
v1.25: aturan noreg sebagai batas keaktifan + Bebas Murni dilipat ke Berakhir
(lihat definisi di bawah); kartu Beranda bisa diklik (drill-down ke tabel +
filter yang sama); jadwal Wajib Lapor bulanan turunan dari tanggal mulai
pembimbingan (tampilan saja, tidak menulis baris jadwal).
v1.26: logo Kemenimipas asli (Kepmen M.IP-17.UM.01.01/2024) di blok
.auth-ministry halaman login + ganti password — ditanam base64 (bukan file
PNG, karena push menolak biner); logo Monalisa tetap di tempat lain.
Data Perlu Perbaikan mengikuti akun login: PK hanya melihat baris yang
menjadi bagiannya (lihat butir 8).
v1.26.1: footer selalu di bawah — .app-main min-height:100vh +
.app-foot margin-top:auto (kolom flex), dan .auth-left min-height:100vh
untuk halaman login (login-foot sudah margin-top:auto). Tanpa ini footer
naik ke tengah halaman saat isi pendek: baris grid .app-shell hanya
setinggi konten, dan di HP sidebar fixed tidak lagi menopang tinggi baris.
v1.26.2: latar login bergerak — foto hero dipindah dari .auth-right ke
.auth-right::after lalu dianimasikan Ken Burns pelan (zoom 1→1.1 +
geser diagonal, 40 detik bolak-balik, transform saja supaya halus);
gradasi ::before dan teks tetap diam di atasnya; prefers-reduced-motion
mematikan gerakannya; di HP panel kanan memang disembunyikan.
v1.27: gaya Stripe ke seluruh menu (acuan preview Beranda yang
disetujui Fayhsa + design-md Stripe; branding navy+emas tetap, aksen
tunggal emas, tanpa font/CDN baru). Token: canvas #FFFFFF, soft
#F6F9FC, hairline #E3E8EE, kartu putih radius 12px + shadow
`rgba(0,55,112,.08) 0 1px 3px`, tombol pill emas, angka tabular,
judul 600 + tracking negatif, sidebar navy solid 228px. Teks
keterangan dipendekkan/dihapus (subjudul, hint, title) dengan aturan
"bila ragu, pertahankan" — semua perubahan teks tercatat di
`tools/CATATAN-v127-teks.md` (203 baris; 5 temuan verifier F1–F5
diperbaiki sebelum sinkron: 2 tombol danger solid jadi soft,
definisi klasifikasi Tinggi, 7 tugas kelompok, prosedur transisi
satu/dua langkah, klausa "siap di-review" dipulihkan). Library
disesuaikan: Chart.js (font 12, grid #E3E8EE, bar radius 6),
donut 128px + warna keaktifan emas-navy-abu, Leaflet (panel/legenda
saja — vendor tidak disentuh), fuse.js (kotak saran), day.js
(format tetap). Tanpa perubahan API/skema/data/perilaku; server.js
dan index.html tidak disentuh; kutipan login tidak disentuh.
v1.27.1: cetak hanya tabel/dokumen (aturan Fayhsa 12 Des 2026 05:17
WIB, disetujui dibangun 10:25 WIB) — semua tombol cetak kini lewat
helper `cetakDokumenHTML`/`cetakDariElemen` (app.js): dokumen disalin
ke `#printRoot`, `body.print-doc-mode` menyembunyikan seluruh aplikasi
saat print, `@page` A4, thead berulang, baris tidak terpotong; Profil
360 "Cetak Laporan" men-generate dokumen laporan klien dari data layar
(`cetakLaporanKlien`, tanpa API baru); Ctrl+P manual menyembunyikan
tombol/filter/pagination. Teks internal di hasil cetak dihapus
("MONALISA v1.6", "MONALISA v1.11" di surat tugas, path PUT di surat
pernyataan — butir 7). Tanpa ubah API/skema/data/matriks; sprint tetap
cakupan v1.30. Butir kedua v1.27.1 (disetujui Fayhsa 12 Des 2026
10:32 WIB): tombol "Tolak Pendaftaran" + dropdown status checklist +
textarea alasan di Profil 360 hanya untuk KASUBSI_REGISTRASI/KEPALA/
KASI/ADMIN_TU (`canReg` di checklistSectionHTML, selaras gerbang API
penolakan); peran lain termasuk PK melihat checklist read-only.
Uji: tools/test-v1271.mjs.

v1.28: pembimbingan hanya dari Litmas Diversi/PB/CB/CMB (aturan
Fayhsa 12 Des 2026 04:15 WIB, SEMENTARA, Opsi A) — gerbang noreg v1.25
tetap (ASS/PIB/PINDAH tetap terdaftar), yang dipersempit program
kedudukan Aktif: episode pembimbingan = PB/CB/CMB, atau DIVERSI
tertaut registrasi B1 SELESAI berdasar hukum (satu daftar
PROGRAM_PEMBIMBINGAN_V128 di server.js — ubah di situ bila Fayhsa
menambah jenis). Cabang B1 terdaftar juga harus tertaut kedudukan
PB/CB/CMB/DIVERSI. Tahap turunan kedudukan tidak berubah (ASIMILASI
tetap PASCA sebagai tahap, hanya tidak membuat klien Aktif).
REVISI v1.28 (koreksi Fayhsa 12 Des 2026 14:23 + 14:37 WIB, sebelum
push): Asimilasi/Pengawasan/Mutasi adalah Litmas integrasi yang
kliennya belum tentu didaftarkan ke Bapas — Berakhir pembimbingan
hanya klien yang pernah di-assign layanan pembimbingan (terdaftar +
pernah episode PB/CB/CMB/Diversi); belum pernah dibimbing + ekspirasi
lewat (+Litmas Selesai) = Bebas Murni, selain itu Belum aktif
("Litmasnya integrasi aja di Bapas Barat tapi belum terdaftar di
pembimbingan"). PENAJAMAN 14:40 WIB: Belum aktif/Bebas Murni khusus
Litmas reintegrasi — non-reintegrasi (Pembinaan Awal, Sidang, Mutasi,
Asesmen, Perawatan LPAS, dst.) tidak masuk layanan bimbingan, tampil
kategori 'Layanan Litmas saja' (pengawasan = layanan tersendiri).
ASUMSI menunggu konfirmasi Fayhsa: reintegrasi = PB/CB/CMB/ASIMILASI
(termasuk varian pihak ketiga); Diversi ikut jalur pembimbingan.
Terdaftar (5.300) dan rincian Litmas terdaftar vs Litmas-only tidak
berubah. Angka DB terintegrasi acuan 12 Des 2026: Aktif 2.057,
Berakhir 3.952 (= 2.942 pembimbingan-berakhir + 1.010 Bebas Murni),
Belum Aktif 1.392, Layanan Litmas saja 2.290 (total 9.691).
Rekonsiliasi revisi+penajaman di DB yang sudah v1.25 = 63 baris
(55 Pembimbingan->Selesai + 4 ->Litmas + 4 ->Registrasi; apply live
persetujuan terpisah). Uji: tools/test-v128.mjs (REF_DATE tetap,
kunci delta vs pra-revisi + penajaman).
v1.30: pengingat WhatsApp via Fonnte + generate sprint (Surat Perintah)
Litmas — penunjukan PK di POST /api/tugas membuat sprint DRAFT
(surat_perintah, nomor WP.10.PAS.8/PK.07.01/….. urutan dikosongkan,
coexist dengan surat tugas ST) dan mengirim pesan template Fayhsa ke
users.no_telp PK; alih tugas mengirim ke PK baru; sapu harian 07:00
mengirim pengingat deadline H-3/H-1/lewat H+1 hari kerja. Token dari
.env (FONNTE_TOKEN; sejak v1.32 token admin di aplikasi mengalahkan
.env) — tanpa token pengiriman tercatat DILEWATI di
pengingat_log dan tugas tetap terbentuk. Sprint diterima PK in-app
(halaman cetak 2 halaman + Bukti SPD 2 rangkap); tautan localhost tidak
pernah dikirim ke WhatsApp (tautan manual litmas.sprint_url opsional).
Tanggal 2/3 masa pidana (litmas.tgl_duapertiga) diisi manual dari surat
Lapas — DILARANG dihitung otomatis. Uji: tools/test-v130.mjs.
v1.32: Ruang Admin Fonnte (menu grup Administrasi) — Admin TU mengisi/
mengganti/menghapus token perangkat di aplikasi; token tersimpan
server-side di tabel pengaturan DB dan MENGALAHKAN FONNTE_TOKEN .env
(.env jadi cadangan; tanpa keduanya perilaku v1.30 tetap: DILEWATI +
lencana belum aktif). Token tidak pernah dikirim utuh ke browser
(hanya •••• + maks 4 karakter terakhir), tidak masuk log/chat/git;
simpan/hapus teraudit di aktivitas (siapa/kapan, tanpa nilai token).
Karena token ikut di DB, backup DB harus dijaga seperti .env — jangan
dibagikan. KEPALA hanya melihat status/log/riwayat (read-only, tanpa
mutasi/kirim); peran lain menu tersembunyi + API 403. Status
perangkat/kuota via POST api.fonnte.com/device (terverifikasi
docs.fonnte.com 12 Des 2026; respons daftar-putih, cache 60 detik;
endpoint get-devices token akun TIDAK dipakai karena responsnya memuat
token perangkat). Pesan uji Admin TU tercatat pengingat_log jenis UJI
(TERKIRIM/GAGAL/DILEWATI; teks uji tersimpan di kolom pesan supaya bisa
dikirim ulang — pesan penunjukan/deadline tetap dirender ulang, tidak
disimpan). Log lengkap terbaru dulu + filter status/jenis + pagination;
kirim ulang dari ruang ini hanya ADMIN_TU (endpoint lama Monitoring
tetap Registrasi saja, tidak dilonggarkan). Tanpa dependensi baru;
alur penunjukan/sprint/deadline tidak berubah selain sumber token;
angka dashboard tidak berubah. Uji: tools/test-v132.mjs.
v1.16: deadline hari kerja memperhitungkan libur nasional + cuti
bersama SKB 2026–2027 (51 tanggal di hari-libur-skb-2026-2027.json;
keputusan Fayhsa 12 Des 2026 19:44 WIB: cuti bersama = hari
non-kerja). Server membaca JSON saat start dan menyajikan daftar
tanggal yang sama ke browser lewat /hari-libur-skb.js sebelum app.js,
jadi tambahHariKerja server dan cermin browser identik; sisaHariKerja
server juga melewati libur, sehingga sapu pengingat deadline
H-3/H-1/lewat konsisten. Deadline yang sudah tersimpan TIDAK dihitung
ulang otomatis — hanya perhitungan baru/revisi eksplisit memakai
kalender libur. Tahun di luar 2026–2027 hanya melewati Sabtu/Minggu
sampai tabel SKB berikutnya ditambahkan. Uji: tools/test-v116.mjs.
v1.33: menu Laporan & Statistik khusus PK hanya kebutuhan PK yang
login (aturan Fayhsa 12 Des 2026 14:13 WIB) — semua angka/grafik PK
hanya caseload-nya (scoping server-side klienScope; kelompokJumlah
PK/Kasi/Kasubsi hanya kelompok yang terkait klien dalam scope-nya
lewat kelompok_info_klien, Kepala/Admin TU tetap semua kelompok).
perKecamatan memuat baris sintetis terakhir 'Tanpa kecamatan' (id
null) bila ada klien scope tanpa kecamatan, supaya grafik + tabel
rekonsiliasi persis ke total scope.
Untuk PK tidak tampil dan tidak dikirim server: rekap per PK, Buku
Register, Penutupan Buku Register + Dasar Hukum, rekap per seksi,
tabel rekap per kecamatan (GET buku-register/penutupan/dasar-hukum
403 untuk PK; POST penutupan tetap Kepala/Admin). Pejabat/Registrasi/
Admin TU tetap melihat menu lengkap. Grafik batang Klien per
Kecamatan dan Klien per Program untuk semua peran = stacked Aktif
(emas) vs Berakhir (navy) satu batang dua warna (helper
stackedBarsHTML; panjang batang = Aktif+Berakhir, Belum aktif &
Litmas saja di luar segmen — tabel rekap tetap menunjukkan Jumlah
keseluruhan). Respons /api/laporan membawa cakupan
(caseload/seksi/global); cetak mengikuti peran (PK versi caseload
tanpa Seksi/tabel Per Kecamatan). Definisi keaktifan & angka
dashboard tidak berubah. Uji: tools/test-v133.mjs.

v1.34: pilihan Litmas Pasca-Ajudikasi di wizard + Ubah Assign Layanan
(kasus Fayhsa 12 Des 2026: assign terlanjur Pembimbingan padahal
harusnya Litmas PB, tidak bisa diubah, tanpa sprint/pengingat;
matriks disetujui 13 Des 2026). Daftar jenis layanan wizard
(LAYANAN_PER_TAHAP/LAYANAN_PROGRAM di server.js + cermin public/app.js)
mengikuti Matriks Layanan Pemasyarakatan KUHP 2023 per tahap:
Pasca-Ajudikasi kini memuat Litmas PB/CB/CMB/Asimilasi/CMK/Mutasi/
Pembinaan Awal/Grasi/Perubahan Pidana/Pembinaan LPKA di samping
Pembimbingan/Pengawasan/Program Integrasi/Pidana Pengawasan/Pidana
Kerja Sosial/After Care; Litmas Perawatan LPAS di Pra-Ajudikasi
(tabel jenis_litmas: PERAWATAN_LPAS=PRA, PEMBINAAN_LPKA=PASCA).
Litmas spesifik (LITMAS_SPESIFIK_V134) kode jenis_litmas-nya dipaksa
sama dengan program; assign Litmas membuat baris litmas Masuk +
deadline hari kerja melewati libur SKB (v1.16), kedudukan berjenis
nama layanannya ('Litmas PB' dsb.) dan status tersimpan klien
'Litmas' — kedudukan Litmas BUKAN episode pembimbingan
(episodePembimbinganSQL/JS + rekonsiliasi-status.mjs mengecualikan
jenis 'Litmas%'; data lama tidak punya jenis itu, angka dashboard
tidak berubah). Penunjukan PK sesudahnya (POST /api/tugas
ber-litmas_id) memicu sprint DRAFT + pengingat WhatsApp seperti
biasa (v1.30). Jenis matriks tanpa kode program Monalisa (Litmas RJ,
CDK) belum ditambahkan — menunggu keputusan Fayhsa.
Ubah Assign Layanan: PUT /api/klien/:id/layanan/:kedudukanId khusus
Bagian Registrasi (matriks registrasi 'ubah' + OPERATOR_REGISTRASI;
peran lama KEPALA/KASI/KASUBSI_REGISTRASI/ADMIN_TU; PK 403 + tombol
tidak tampil), tombol di Profil 360, detail Registrasi, dan wizard
langkah Assign Layanan. Hanya assign yang BELUM berjalan: kedudukan
Aktif bukan riwayat impor (tanpa legacy_json/no_register_lama),
belum ada tugas/surat tugas/sprint/pengingat/bukti, alur masih tahap
awal, Litmas tertaut masih Masuk, registrasi tertaut belum
PK_DITUGASKAN/SELESAI. Kedudukan yang sama diperbarui di tempat
(id + tautan registrasi utuh); baris Litmas dibuat/diperbarui, atau
dihapus bila beralih ke bukan Litmas (nomor + jenisnya tercatat di
audit, bukan hilang diam-diam); jadwal pengenalan + baris kerja
sosial yang belum berjalan mengikuti jenis baru; tgl_akhir masa lama
dibersihkan saat beralih Litmas<->bukan Litmas; semua perubahan
tercatat aktivitas + alur_event LAYANAN_UBAH. Sesudah alur berjalan
perubahan ditolak 409 dengan arahan assign layanan baru, riwayat
lama utuh. Uji: tools/test-v134.mjs.
Arsip data salah input (persetujuan Fayhsa 13 Des 2026 01:42 WIB,
digabung paket ini): soft-delete yang bisa dipulihkan untuk klien,
penjamin, Litmas, dan assign layanan/kedudukan — KHUSUS ADMIN_TU
(menu Arsip Data + tombol Arsipkan di Profil 360 dengan konfirmasi
beralasan; peran lain tombol tidak tampil + API 403). Endpoint
GET /api/arsip (daftar + ringkasan per jenis, filter jenis/cari),
POST /api/arsip/:jenis/:id, POST /api/arsip/:jenis/:id/pulihkan
(jenis: klien/penjamin/litmas/layanan); kolom arsip_pada/arsip_oleh/
arsip_alasan di keempat tabel (migrasi v1.34 idempotent, aman DB
legacy TEXT). Data terarsip disaring di SERVER, bukan hanya UI:
klienScope (daftar/pencarian saran nama/dashboard/drill-down/
laporan v1.33/peta/agenda/buku register/caseload), turunan v1.28
(episode/jalur/bebas murni/terdaftar B1 mengecualikan kedudukan +
Litmas terarsip; rekonsiliasi-status.mjs sama, berpenjaga kolom),
daftar Litmas/tugas/alur/monitoring/antre registrasi, Profil 360
(kedudukan/Litmas/penjamin/tugas terarsip disembunyikan; klien
terarsip hanya bisa dibuka Admin TU berpenanda + tombol Pulihkan,
peran lain 404), sapu pengingat deadline. Riwayat alur + aktivitas
tetap utuh untuk audit; arsip/pulih tercatat aktivitas + alur_event
ARSIP/PULIH_ARSIP (siapa, kapan, apa, alasan). Mengarsipkan assign
Aktif menyinkronkan ulang status/program klien dari assign aktif
tersisa (tanpa assign aktif: status mengikuti keaktifan turunan —
assign Pembimbingan terlanjur terarsip bersih, klien tidak lagi
terdaftar pembimbingan karenanya); memulihkan assign Aktif
menjadikannya assign aktif lagi (assign Aktif lain ditutup).
Mengarsipkan penjamin Aktif membersihkan sinkron penjamin klien
(atau ke penjamin aktif pengganti); memulihkannya mengaktifkannya
lagi. Data terarsip tidak bisa ditunjuk PK/di-assign/diubah sebelum
dipulihkan (409 berpesan jelas); jalur tulis yang query langsung
tanpa getKlienFor/alurUntukUser (bukti alur, jadwal sidang, anev +
diskusi, sidang/finalisasi/peserta sidang, ubah jadwal/progres kerja
sosial, registrasi, ubah tugas, sprint, kirim ulang pengingat,
dokumen) menjawab 404 untuk non-Admin TU bila klien/kedudukan/
Litmasnya terarsip — Admin TU tetap bisa menambah bukti alur untuk
audit; impor/perbaikan tidak menempel ke klien/Litmas terarsip. Angka dashboard data normal tidak
berubah (kolom baru NULL untuk semua baris lama).

v1.35: Paket Perapihan UI (permintaan Fayhsa 13 Des 2026) — toolbar
pencarian+filter ringkas di semua menu bertabel (19 toolbar +
Referensi/Arsip/Manajemen User/log Admin Fonnte): pencarian menonjol,
2 filter utama sejajar (HP 2 kolom), sisanya di "Filter lanjutan"
berpenanda jumlah aktif, chip filter aktif + Reset filter; perilaku/
parameter/angka filter tidak berubah. Dropdown panjang (≥8 opsi: PK,
jenis Litmas/layanan, kecamatan/kelurahan, referensi, penjamin, dsb.)
menjadi bisa diketik (searchable-select, panah/Enter/Esc, tanpa
dependensi baru; elemen select asli tetap sumber nilai; pengecualian
hanya picker klien — dropdown PK Tetapkan PK dan pencarian Litmas
ajkSel/pbLSel ikut searchable). Pencarian klien di form
(klienPickerHTML, semua pemakainya) jadi saran langsung saat mengetik
(nama/no registrasi, 1 klik pilih; hasil eksak + saran-nama, TAPI
saran berpenanda lewat_litmas disaring dari picker untuk semua peran
supaya picker konsisten caseload /api/klien — klien luar caseload
yang hanya ditunjuk lewat Litmas tidak muncul di form; Daftar Klien
tetap menampilkannya berpenanda "via Litmas", endpoint tidak diubah);
wizard registrasi
menampilkan peringatan klien mirip saat mengetik nama. Teks keterangan
dipangkas lagi (37 teks, tercatat tools/CATATAN-v135-teks.md; 3 pesan
error berdetail internal diganti umum — butir 7). Murni public/app.js
+ public/style.css; server/skema/API tidak disentuh; kutipan login
utuh; cetak tetap tabel/dokumen saja. Uji: tools/test-v135.mjs.

v1.36: nomor register klien standar registrasi resmi (keputusan
Fayhsa 13 Des 2026 07:18–07:21 WIB, format screenshot pedoman) —
NNNN/KODE/BULAN_ROMAWI/TAHUN (contoh 0001/AN/II/2025, 0002/AB/I/2026,
0003/DW/IX/2027); urutan 4 digit SATU gabungan semua kategori per
tahun registrasi, reset tiap tahun (2027 mulai 0001); DW Klien
Dewasa, AN Klien Anak, AB Klien Anak di bawah 12 Tahun. Generator
atomik (tabel penghitung nomor_register_urut per tahun + lanjut
sesudah nomor resmi terbesar yang sudah ada di no_registrasi/
no_register_lama termasuk hasil impor dan baris terarsip; urutan
tidak dipakai ulang sesudah arsip) hanya untuk registrasi baru tanpa
nomor lewat POST /api/klien (wizard + tambah klien), diterbitkan di
dalam transaksi simpan; nomor kiriman petugas dihormati apa adanya.
Bulan/tahun nomor dari tgl_daftar bila terisi valid, selain itu hari
registrasi. Kode AB hanya bila terbukti di bawah 12 tahun: kategori
Anak + usia <12 dari tgl_lahir pada tanggal registrasi, atau Anak +
program ANAK_DI_BAWAH_12 bila tgl_lahir kosong (buku ikut ANAK_LT12);
tgl_lahir kosong tanpa penanda itu = AN (tidak menebak), usia terbukti
≥12 = AN walau programnya ANAK_DI_BAWAH_12; selain Anak = DW. Nomor
resmi disimpan di klien.no_registrasi dan tampil lewat noRegTampil
(Daftar Klien, Profil 360, cetak, pencarian nomor resmi ketemu);
pengingat WhatsApp + sprint menambah baris No. Register Klien hanya
bila nomor resminya ada (format lama utuh); toast registrasi
menyebut nomornya. Klien lama tidak diubah massal (nomor lama/REG-
tetap tampil); impor CSV + perbaikan data lama menghormati nomor dari
file dan baris tanpa nomor tetap REG- (generator tidak membakar
urutan resmi untuk data lama). Nomor resmi BUKAN penanda pembimbingan:
aturan noreg v1.25/v1.28 tetap membaca no_register_lama berkode
PB/CB/CMB/ASS/PIB/PINDAH, klien Litmas-saja bernomor resmi tetap
Belum aktif/Layanan Litmas saja, angka dashboard tidak berubah.
Uji: tools/test-v136.mjs.

v1.37: integrasi sprint Google Docs lewat backend Apps Script milik
Fayhsa (rancangan 13 Des 2026 08:27 WIB; backend + panduan deploy di
~/workspace/apps-script-sprint/, di luar repo) — saat PK ditunjuk/
dialihkan (titik picuPengingatPenunjukan), Monalisa POST data sprint
minimal (15 placeholder format-sprint + email_pk + no_hp_pk +
request_id stabil per tugas+PK) ke Web App Apps Script; backend
menyalin template ber-placeholder (alamat template diset di backend),
mengisi, membagikan ke email Google PK, mengirim WhatsApp link draft
dari backend (Fonnte di Script Properties, opsional), dan
mengembalikan URL + DOCX base64 di jawaban permintaan yang sama
karena Monalisa lokal tidak bisa dijangkau callback cloud —
penyesuaian teknis yang dipertahankan; endpoint callback ber-token
POST /api/sprint/callback tetap disediakan untuk kelengkapan bila
Monalisa kelak terjangkau. Sukses: URL ke litmas.sprint_url + DOCX
sebagai dokumen klien jenis 'Sprint Litmas' (uploads pola existing).
Idempoten: satu request_id hanya satu baris TERKIRIM di
sprint_integrasi_log (index unik parsial) + cache backend 6 jam, jadi
penunjukan ulang/alih bolak-balik/callback susulan tidak dobel
dokumen. Kegagalan/timeout/belum diatur/email PK kosong TIDAK
menggagalkan penunjukan, tercatat di Log Draft Sprint, sprint lokal
v1.30 tetap cadangan; Admin TU bisa kirim ulang dari log.
users.email_google (Manajemen User, validasi email, diisi Admin TU).
Pengaturan URL + token rahasia di tabel pengaturan (kunci
apps_script_url/apps_script_token), kartu 'Draft Sprint Google Docs'
+ Log Draft Sprint di menu Admin Fonnte mengikuti pola v1.32: kelola
hanya ADMIN_TU, KEPALA lihat status/log, peran lain 403; token tampil
tersamar, audit perubahan tanpa nilai, backup DB dijaga seperti kata
sandi. Data klien yang keluar hanya field sprint. Editor Word gratis
(mammoth.js + TipTap vendor lokal) DIUJI lalu DISKIP sesuai keputusan
Fayhsa 08:27: konversi DOCX sprint contoh menghilangkan kop header,
perataan judul/tanda tangan, garis bawah, dan pemisah halaman
(bukti tools/CATATAN-v137-editor.md) — PK mengedit di Google Docs
(backend membagikan dokumen sebagai editor secara bawaan; SHARE_ROLE
viewer hanya bila sengaja diisi), DOCX tetap tersimpan di Monalisa;
tanpa dependensi baru. Perbaikan verifikasi v1.37: URL hasil backend
yang mengandung token rahasia ditolak di lib dan field callback
(url/docx_nama diredaksi, wa hanya nilai dikenal) sehingga token utuh
tidak tersimpan/terbaca di sprint_url/dokumen/log; deteksi/redaksi
sadar-decode berlapis (bersihkanToken/mengandungToken di lib, dipakai
hasil backend, callback, simpanHasilSprint, catatLogSprint, tampilan
log baris lama, dan tautan sprint manual) menangkap juga bentuk
ter-encode (mis. %23) dan double-encoded token di URL maupun nama
dokumen, tanpa merusak '%' sah pada nama/tautan normal; callback wajib
request_id (400 kosong) dan tugas/PK yang ditunjuk harus ada (400);
Litmas/klien terarsip dilewati (log DILEWATI) di jalur penunjukan/
kirim ulang maupun callback, data terarsip tidak dikirim ke Google;
baris TERKIRIM tanpa dokumen_id boleh dikirim ulang khusus mengambil
DOCX-nya (baris yang sama dilengkapi). Uji:
tools/test-v137.mjs (mock Apps Script server lokal) +
apps-script-sprint/test-mock.mjs (stub layanan Google).

v1.38: Paket Perbaikan Profil 360 + versi di login (temuan uji Fayhsa
13 Des 2026 09:56–09:57 WIB). (1) Keputusan Fayhsa 13 Des 2026
10:26 WIB pilihan (a): 'Tahap Akhir (selesai) — YYYY-MM-DD' yang
sudah lewat = tgl_akhir TURUNAN untuk kedudukan episode pembimbingan
Aktif tanpa tgl_akhir yang kandidatnya tunggal dan tanpa kedudukan
PASCA lain yang lebih baru dari tanggal tahap (riwayat PASCA lama
yang selesai sebelum tanggal tahap bukan penghalang; pola
'3/4-selesai' tidak ikut) — klien Berakhir di SEMUA hitungan
(klienAktifSQL bersama Beranda/Laporan/drill-down/caseload/wajib
lapor; cermin JS Profil 360/daftar klien; tools/
rekonsiliasi-status.mjs; pemakai SQL wajib COALESCE(...,0)=0, bukan
NOT, karena tahap_bimbingan NULL membuat predikat NULL). Baris DB
tidak ditulis ulang. DB terintegrasi 13 Des 2026: 199 dari 200
tertutup turunan (Aktif 2.055→1.856, Berakhir 3.955→4.154 =
pembimbingan 3.143 + Bebas Murni 1.011, total tetap 9.691); 1 yang
ambigu (ada PASCA lebih baru) tetap Aktif dan masuk Data Perlu
Perbaikan jenis baru KEDUDUKAN (seed idempotent saat start,
migrateV138 memperluas CHECK perbaikan_data; Terapkan menutup
kedudukan dengan tanggal akhir yang dikonfirmasi petugas).
Kedudukan tersimpan Aktif yang tgl_akhir-nya sudah lewat (17 di DB
terintegrasi; hitungannya sudah Berakhir sebelum v1.38) kini badge
Profil 360-nya Berakhir turunan (status_turunan). (2) Layout baris kedudukan di HP: badge
masuk baris judul yang melipat, tombol Tutup Kedudukan/Arsipkan/
Ubah Assign di wadah aksi sendiri yang turun jadi baris penuh di
HP — teks tidak terjepit vertikal, badge tidak menimpa tombol.
(3) Penjamin kosong tampil sebagai keadaan kosong yang jelas
(kotak penjamin-kosong) di Ringkasan Penjamin tahap Litmas, bagian
Penjamin (termasuk ada riwayat tapi tidak ada yang aktif), dan
cetak laporan — bukan deretan '-'; data sebagian tetap tampil apa
adanya, termasuk penjamin Litmas tanpa nama (Ringkasan/cetak
memilih Litmas ber-field penjamin apa pun lewat penjaminLitmasDari:
37 klien DB terintegrasi ber-KTP/KK/alamat/pernyataan tanpa nama +
8 hanya hubungan/tempat-tgl-lahir/telp; teks kosong hanya bila
benar-benar tidak ada data penjamin). Cermin rekonsiliasi butir 1
menyaring arsip_pada di subkueri PASCA-lebih-baru sama seperti
server. (4) Checklist verifikasi + tolak pendaftaran di Profil 360
hanya tampil fase registrasi awal untuk peran apa pun (gerbang fase
faseRegistrasiAwal sebelum gerbang peran canReg v1.27.1; fase lewat
= keaktifan aktif/berakhir, status Selesai/Ditolak, noreg lama
berkode pembimbingan, atau registrasi terakhir TERDAFTAR ke atas;
status tersimpan 'Pembimbingan' saja tidak cukup karena klien baru
wizard Pasca-Ajudikasi langsung bercermin begitu) dan API POST
checklist/penolakan menolak 409 di luar fase itu (cermin
faseRegistrasiAwalKlien di server.js). Checklist read-only di
Detail Registrasi tidak berubah. (5) Nomor versi aplikasi tampil
di halaman login + ganti password dari satu sumber APP_VERSION di
public/app.js (naikkan hanya di situ tiap rilis) — hanya nomor
versi, pengecualian sadar dari butir 7 atas keputusan Fayhsa.
Uji: tools/test-v138.mjs.

v1.39: Notif WhatsApp satu pesan — penunjukan + link draft sprint
(keputusan Fayhsa 13 Des 2026 10:50–10:51 WIB pilihan (a)). Orkestrator
picuPenunjukanSatuPesan menggantikan pasangan pemicu lama di kedua
handler tugas (POST penunjukan + PUT alih tugas): tepat SATU WhatsApp
dari Monalisa berisi notif penunjukan + link draft surat perintah,
terkirim sesudah link diterima dari backend draft sprint (v1.37).
Integrasi terkonfigurasi (url+token ada): WhatsApp TUNGGU
prosesSprintAppsScript selesai — batas tunggu = timeout backend
60 detik — baru pesan dirender dari baris litmas+pk segar (sprint_url
baru ikut di baris tautan template yang sama, redaksi tidak diubah)
dan dikirim lewat kirimDanCatatPengingat; backend sukses/gagal/
timeout/email PK kosong/sudah dibuat/melempar, WhatsApp tetap
terkirim sesudahnya (link manual lama bila ada, selain itu teks menu
Tugas Saya). Integrasi tidak terkonfigurasi = perilaku lama persis:
WhatsApp langsung tanpa menunggu, log sprint DILEWATI tetap tercatat.
Handler tugas tetap menjawab segera (fire-and-forget; yang ditahan
hanya WhatsApp-nya). Kejadian penunjukan/alih untuk tugas yang sama
mengantre berurutan di memori per tugas (promise chain, dibersihkan
sesudah kosong; kegagalan satu kejadian tidak mengunci berikutnya) —
alih sah berurutan selagi kejadian sebelumnya masih menunggu backend
TIDAK dibuang: tiap kejadian menghasilkan tepat satu WhatsApp + satu
pengingat_log + satu sprint_integrasi_log, urutan WhatsApp = urutan
kejadian; pemicu dobel persis berurutan (jenis+PK sama dengan
kejadian terakhir yang masih antre/berjalan) tetap satu kejadian,
dedupe PENUNJUKAN tetap, dan alih balik ke PK yang draft-nya sudah
dibuat = DILEWATI sudah dibuat + WhatsApp ber-link draft PK penerima
sendiri. Khusus alih tugas, link yang ikut adalah link draft milik
PK penerima: sprint_url dari baris sprint_integrasi_log TERKIRIM
ber-request_id tugas+PK penerima (bukan litmas.sprint_url terkini,
yang merupakan link penulis terakhir/PK sebelumnya) — berlaku untuk
kejadian yang sukses, DILEWATI sudah dibuat, maupun integrasi belum
diatur. Bila baris TERKIRIM PK penerima tidak ada, sprint_url
tersimpan hanya ikut bila bukan milik baris TERKIRIM PK lain (link
manual Registrasi tetap ikut) — backend gagal/email kosong tidak
mengirim link hasil integrasi atas nama PK lama ke PK baru;
penunjukan awal tidak berubah. Batasan sadar: antrean hanya di
memori, jadi restart
server selagi kejadian masih antre/menunggu backend (jendela tunggu
maks 60 detik per kejadian, antrean panjang bisa lebih) menghilangkan
WhatsApp kejadian yang belum diproses — baris pengingat_log DAN
sprint_integrasi_log kejadian itu juga belum tertulis, jadi tidak ada
barisnya untuk kirim ulang dari Monitoring/Admin Fonnte/log sprint;
pemulihan manual dengan mengalihkan tugas ke PK lain lalu kembali ke
PK tujuan (membentuk WhatsApp + log + permintaan draft baru) atau
menghubungi PK di luar sistem. Log: tepat satu pengingat_log per
penunjukan/alih, sprint_integrasi_log seperti v1.37, kirim ulang
pengingat memakai sprint_url tersimpan.
Token Fonnte hanya di Monalisa — backend tidak perlu FONNTE_TOKEN
lagi untuk notif ini (WA dari backend v1.37 tidak lagi jadi jalur
notif penunjukan; field wa hasil backend tetap dicatat apa adanya).
Tangkapan pesan mock khusus uji (FONNTE_MOCK_CAPTURE_FILE, hanya
NODE_ENV=test) di lib/fonnte.js; produksi nol berubah.
Uji: tools/test-v139.mjs (mock backend + mock Fonnte).

v1.29: Impor Pendampingan (dibangun sesudah v1.39, APP_VERSION
v1.40 — versi tampil tidak mundur; rancangan
rancangan-impor-pendampingan.md, keputusan bawaan menunggu
konfirmasi Fayhsa) — Pendampingan anak layanan TERSENDIRI (tabel
pendampingan + menu sesudah Litmas + tab Profil 360), bukan
dilipat ke Litmas; jenis memakai kode referensi PENDAMPINGAN_ANAK
yang sudah ada. Status heuristik: Selesai bila HASIL terisi,
Berjalan bila kosong. Skrip tools/impor-pendampingan.mjs:
dry-run default (laporan + file tinjauan kelompok cocok-nama-saja
di data/, jangan disebar/commit), --apply backup + satu transaksi
+ idempoten no_register UNIQUE, tidak mengubah baris lama;
kelompok (b) 34 baris/17 anak TIDAK digabung otomatis dan tidak
diimpor tanpa file keputusan (gabung/buat_baru/lewati per anak) —
tanpa keputusan 645 dari 679 baris masuk, 34 ditahan; 58 anak
baru jadi klien Anak jenis_penyerahan PENDAMPINGAN, no_registrasi
pola REG- (bukan nomor resmi v1.36), no_register_lama NULL,
status tersimpan Registrasi = Belum aktif (cabang pendampingan-only
di klienBelumAktifJalurSQL + cermin rekonsiliasi: ada pendampingan
DAN tidak ada Litmas — klien lama ber-Litmas tidak berpindah
partisi karena baris pendampingan menempel; bebas murni tetap
hanya jalur Litmas reintegrasi, jadi klien lama yang mendapat
baris pendampingan tidak berubah klasifikasi Berakhirnya).
PK tak cocok (termasuk 2 varian ejaan) pk_id NULL, dilaporkan,
tidak digabung otomatis. Nama file berita acara dicatat namanya
saja; kolom NO. SK disimpan apa adanya, TIDAK jadi dasar hukum.
Jenis penyerahan dipecah (§2.5): LITMAS + PENDAMPINGAN mengganti
LITMAS_PENDAMPINGAN (total 5 opsi; existing -> LITMAS lewat
rebuild tabel aman DB legacy di migrateV129, DB legacy tanpa
CHECK cukup UPDATE nilai); keduanya tetap tanpa sidik jari;
registrasi.jenis_masuk menerima PERMINTAAN_PENDAMPINGAN
(catatRegistrasiCepat). Hak akses modul pendampingan: lihat pola
litmas/lihat (PK hanya pk_id-nya dia atau klien caseload-nya,
saring server; PK tertunjuk pendampingan boleh buka Profil 360),
buat hanya Registrasi (matriks bawaan langsung Registrasi saja,
PK 403) + tambah manual UI minimal. Pendampingan ikut arsip
Admin TU (pola v1.34). Beranda/Monitoring tidak diubah. Impor
DB live persetujuan terpisah; jalankan server sekali sesudah pull
(migrasi) sebelum --apply. Uji: tools/test-v129.mjs.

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
7. **Jangan bocorkan detail internal lewat tampilan (aturan tetap, 11 Des 2026).** Teks yang terlihat pengguna (footer, halaman login, pesan error, halaman tentang/bantuan, tooltip) tidak boleh menyebut nama teknologi/stack, versi library/server, path file, pesan error teknis mentah, atau info infrastruktur — semua itu bisa jadi petunjuk bagi orang iseng (alasan footer dipendekkan: kata 'SQLite' memberi petunjuk penyimpanan). Pesan error ke pengguna harus umum dan ramah; detail teknis hanya ke log server. Aturan ini berlaku untuk semua versi berikutnya.
8. **Data Perlu Perbaikan mengikuti akun login (v1.26).** PK hanya
   melihat baris yang (a) `data_json.pk`-nya sama dengan namanya, ATAU
   (b) namanya sama dengan nama klien dalam caseload-nya, ATAU
   (c) `no_register`-nya sama dengan `no_register_lama`/`no_registrasi`
   klien dalam caseload-nya (perbandingan LOWER+TRIM; satu predikat
   `perbaikanScopeWhere` di semua endpoint baca + hitungan dashboard).
   Peran lain tetap melihat semua. `pk_kosong` di ringkasan tetap
   global. Matriks hak tidak berubah (PK tetap hanya lihat). Kartu
   dashboard perbaikan tampil lagi untuk PK dengan total scope-nya.

## Parameter hukum (jangan ubah tanpa diminta)
- KUHP baru UU 1/2023 dan KUHAP baru UU 20/2025 (berlaku 2 Jan 2026); UU 22/2022
  untuk PB/CB/CMB/Asimilasi. Tenggat Litmas: 7 hari kerja (dewasa) / 3 hari kerja (anak).
- Satu klien = satu nomor register seumur hidup; usulan baru = alur baru di bawah klien sama.
- Surat tugas diterbitkan otomatis bernomor (mis. ST-2026-001) begitu PK ditunjuk.
- Sidang TPP dinyatakan Selesai begitu keputusan sidang ada; baru sesudah itu laporan
  dikirim via Srikandi — dan Litmas selesai di titik kirim itu (v1.22, Q6). Finalisasi
  laporan dinyatakan SELESAI bila laporan sudah dikirim via Srikandi DAN hasil Srikandi
  (PDF bertandatangan Kepala) sudah di-upload + nomor surat keluar terisi; status itu
  membuka registrasi klien aktif (jembatan), bukan menutup Litmas.
- Tahap kedudukan hukum (PRA/AJUDIKASI/PASCA_AJUDIKASI) dihitung OTOMATIS dari keadaan
  (registrasi klien aktif + dasar hukum / program / keputusan sidang) — tidak ada
  input tahap manual di UI maupun API (v1.22, §2.5). Klien aktif
  (v1.25, dipersempit v1.28) = TERDAFTAR pembimbingan —
  `no_register_lama` berkode PB/CB/CMB/ASS/PIB/PINDAH, atau registrasi
  B1 SELESAI berdasar hukum tertaut kedudukan PB/CB/CMB/DIVERSI — DAN
  punya kedudukan episode pembimbingan yang aktif (program PB/CB/CMB,
  atau DIVERSI tertaut B1; aturan Fayhsa 12 Des 2026: pembimbingan
  hanya dari Litmas Diversi/PB/CB/CMB, sementara) dan pembimbingan
  berjalan (tgl_akhir belum lewat).
  Kedudukan PASCA pada klien Litmas-saja adalah artefak sintesis integrasi,
  bukan bukti pendaftaran (tidak membuat klien aktif/berakhir). Terkirim Srikandi
  = selesai; TIDAK ADA label/penghitung "Menunggu registrasi" (Q1).
- Litmas lalu (tahun `tgl_permintaan` < 2027) tetap ditampilkan tapi DIANGGAP
  SUDAH SELESAI — aturan turunan di tampilan/hitungan (kartu 'Litmas berjalan'
  tidak menghitungnya); status baris di DB tidak diubah. Litmas tanpa
  `tgl_permintaan` tetap dihitung menurut statusnya.
- Label tampilan klien aktif adalah "Sedang dalam Pembimbingan" (Daftar Klien +
  Profil 360); hitungan agregat memakai tiga kategori Aktif/Berakhir/Belum Aktif.
  Model tiga keadaan per klien (v1.25, diputuskan Fayhsa 11 Des 2026 21:25 WIB;
  REVISI v1.28 koreksi Fayhsa 12 Des 2026 14:23/14:37 WIB):
  AKTIF (Sedang dalam Pembimbingan) / BELUM AKTIF (belum pernah di-assign
  layanan pembimbingan — label 'Belum aktif'; termasuk Litmas integrasi
  Asimilasi/Pengawasan/Mutasi dan Litmas-only yang ekspirasi pidananya masih
  jalan atau tanpa data ekspirasi) / BERAKHIR (pernah pembimbingan lalu
  berakhir, ATAU bebas murni — belum pernah pembimbingan + Litmas Selesai +
  masa pidana sudah lewat; Bebas Murni DILIPAT ke Berakhir, BUKAN keadaan
  keempat, tapi sub-hitungannya tetap ditampilkan terpisah). Angka DB
  terintegrasi acuan 12 Des 2026: Aktif 2.057 / Berakhir 3.952
  (= 2.942 pembimbingan-berakhir + 1.010 bebas murni) / Belum Aktif 1.392 /
  Layanan Litmas saja 2.290 (non-reintegrasi, di luar klasifikasi
  pembimbingan — penajaman Fayhsa 14:40 WIB, asumsi reintegrasi =
  PB/CB/CMB/ASIMILASI + Diversi menunggu konfirmasi).
  'Belum aktif' adalah nama umum keadaan tanpa dasar hukum — BUKAN label
  peralihan pasca-Srikandi (Q1 tetap: tanpa penghitung/lencana khusus
  untuk subset itu).
- Pemisahan Dewasa vs Anak (v1.22, klarifikasi 09:16 WIB): lencana kategori
  per baris — Dewasa biru, Anak ungu — di Daftar Klien dan tabel Litmas;
  ringkasan per kategori di Beranda (`perKategori` di /api/dashboard:
  total + aktif vs berakhir per kategori, definisi aktif v1.25 incl. Q7)
  dan strip ringkasan di atas kedua tabel (dihitung dari filter yang
  sama, bukan angka global). Filter: Daftar Klien + kecamatan & PK
  (filter PK disembunyikan untuk peran PK — scope sudah membatasi);
  tabel Litmas + kategori, kecamatan & jenis Litmas. Tabel lain
  (Sidang, Penjamin, Izin, dll.) di luar v1.22 — diusulkan v1.23.
- Nomor registrasi yang ditampilkan adalah nomor lama (`no_register_lama`)
  bila ada, bila kosong pakai nomor baru (`no_registrasi`) — satu helper
  `noRegTampil` di semua tempat (v1.22, 09:08 WIB). Lencana CONTOH hanya
  bila `is_contoh` benar-benar 1/'1'/true — TEXT '0' di data impor bukan
  contoh (bug keluarga TEXT-vs-INTEGER, v1.20.1).
- Footer "MONALISA • Monitoring Evaluasi Kinerja Pelayanan Publik
  Bapas Jakarta Barat" (kepanjangan resmi koreksi Fayhsa 14 Des 2026
  22:33 WIB, menggantikan footer pendek 09:12 WIB; nama instansi
  mengikuti konfigurasi instansi); satu sumber teks; badge user di topbar bisa diklik → dropdown
  Profil & Logout (09:12 WIB).
- Pembuatan Litmas baru HANYA oleh Registrasi — fungsi OPERATOR_REGISTRASI
  + peran pengelola registrasi (ADMIN_TU, KASUBSI_REGISTRASI, KEPALA,
  KASI); PK tidak membuat Litmas, melainkan ditunjuk lewat `pk_id` dan
  Litmas itu muncul otomatis sebagai tugas di akunnya (v1.22, klarifikasi
  08:41 WIB). PK pemilik tetap bisa memperbarui/mengerjakan Litmas-nya.
  Gerbang API di POST /api/litmas; tombol '+ Tambah Litmas' disembunyikan
  untuk selain Registrasi. CATATAN: matriks Hak Akses 'litmas/buat' masih
  memberi buat=1 ke PK/Kasubsi Bimkemas/Bimker — penolakan 403 penuh baru
  berlaku setelah ADMIN_TU mengubah matriks lewat menu Hak Akses (bukan
  lewat kode); nilai yang dibutuhkan tercatat di CATATAN-PENGUJIAN.md.

## Definisi v1.31 — Menu Anev (APP_VERSION v1.41)

- Anev (analisis dan evaluasi Litmas sebelum Sidang TPP) hanya dilakukan
  PK aktif berjabatan fungsional **PK Muda / PK Madya**. PK Pertama tidak
  boleh, PK Utama dilewati/tidak masuk pool, dan pejabat struktural
  (Kepala/Kasi/Kasubsi) bukan verifikator — mereka hanya memantau progres
  lewat tab Semua antrean (baca saja) dan Monitoring. Admin TU juga baca
  saja untuk anev. Fungsi tugas lama `ANEV` dipensiunkan oleh migrasi
  v1.31 (dinonaktifkan, pemegang dibersihkan); kelayakan pemeriksa murni
  dari `users.jabatan_fungsional`, yang juga dibawa `pub()`.
- Alur: PK penulis memilih pemeriksa dari pool, pemeriksa
  **mengklaim/menerima** (kolom `anev_penugasan.diterima_pada`; putusan
  ditolak sebelum diterima), memeriksa, lalu memutuskan
  LAYAK_SIDANG/PERLU_PERBAIKAN. Pemeriksa pool juga boleh mengambil
  langsung Litmas Selesai yang belum ditugaskan dari tab Menunggu
  pemeriksa. Hasil **mutlak pemeriksa**: tidak ada override
  Kepala/Kasi/pejabat lain/penulis/Admin TU, dan LAYAK tidak bisa
  diubah/diklaim/diputuskan ulang.
- Ganti pemeriksa hanya sebelum diterima dan sebelum putusan
  PERLU_PERBAIKAN. Sesudah PERLU_PERBAIKAN revisi wajib kembali ke anev
  yang sama; sesudah diterima pemeriksa tidak bisa diganti. LAYAK
  menyelesaikan penugasan dan memasukkan alur ke antrean Sidang TPP;
  gerbang Sidang TPP tetap mewajibkan LAYAK terakhir untuk Litmas 2027+.
- Perilaku disengaja: penulis boleh menunjuk pemeriksa sebelum Litmas
  Selesai (perencanaan), tetapi klaim antrean bebas dan putusan wajib
  Litmas Selesai. Daftar calon pool terlihat oleh penulis, pool
  Muda/Madya, dan pejabat/Admin TU untuk monitoring; yang menunjuk
  tetap hanya penulis.
- Mutlak tidak bisa diakali edit Litmas: sesudah penugasan diterima
  ATAU ada putusan anev, `PUT /api/litmas/:id` yang mengubah tahun
  jangkar `no_permintaan` atau `pk_id` penulis dikunci — penulis,
  pejabat, dan peran non-Admin-TU ditolak 403. Koreksi sah hanya
  ADMIN_TU dengan `alasan_koreksi` (atau `alasan_koreksi_noreg` /
  `alasan_koreksi_pk`), tercatat di `litmas_revisi`, aktivitas, dan
  pesan sistem chat. Edit noreg tanpa mengubah tahun tetap mengikuti
  hak existing.
- Semua PK boleh tugas Anak+Dewasa, begitu juga anev — tanpa batas
  seksi/kategori. Yang tetap: jenjang pemeriksa minimal sederajat
  penulis, dan penulis tidak boleh memeriksa Litmas-nya sendiri.
  Pemeriksa yang ditugaskan, atau pool yang sah mengklaim Litmas belum
  ditugaskan, boleh membaca detail Litmas lintas caseload
  (`GET /api/litmas/:id`); PK lain tetap 403 dan akses tulis Litmas
  penulis tidak dilonggarkan. Sesudah ada penugasan aktif, pool lain
  bukan lagi sah klaim untuk detail/putusan.
- Menu khusus **Anev** (modul matriks `anev`, lihat saja; aksi tulis
  diatur gerbang jabatan/penugasan): tab Ditugaskan ke saya + Menunggu
  pemeriksa (pool), Litmas saya (PK), Semua antrean baca saja
  (pejabat/Admin TU, Kasi/Kasubsi sesuai kategori seksi). Percakapan
  anev–PK memakai chat diskusi v1.12: penulis + pemeriksa menulis,
  pejabat/Admin TU membaca saja, PK lain ditolak.
- Bingkai 2027: jangkar tahun = tahun noreg Litmas
  (`litmas.no_permintaan`), satu definisi JS+SQL: `LIT-YYYY...` atau
  segmen akhir `.../YYYY` / `.../YYYY-N` s.d. `.../YYYY-NNNN`
  (mis. `908/Lit.PB/01/I/2027-9` = 2027); di luar pola itu tahun tidak
  terbaca. Litmas noreg ≤2026 — termasuk noreg tanpa
  tahun terbaca — **dianggap lulus anev** secara turunan
  tampilan/hitungan tanpa ubah data massal, tidak masuk antrean Anev,
  assign/klaim/putusan baru ditolak, dan gerbang Sidang TPP terbuka.
  Antrean Anev, kartu Beranda, Agenda, dan progress Monitoring hanya
  kasus 2027 ke atas. Penugasan aktif lama ke bukan-pool atau Litmas
  ≤2026 dibatalkan migrasi v1.31 dengan pesan sistem chat.
- Monitoring memuat progress anev per PK (menunggu pemeriksa,
  diperiksa, perlu perbaikan, lolos bulan ini, memeriksa), ringkasan
  per kategori + beban pemeriksa pool, dan penolakan pendaftaran bulan
  berjalan (registrasi DITOLAK sebagai sumber utama, ditambah klien
  Ditolak tanpa registrasi DITOLAK agar tidak dobel). Perbandingan id
  Monitoring memakai `Number()` supaya id legacy TEXT `'X.0'` tetap
  cocok. Pipeline tahap alur historis tidak diubah definisinya oleh
  v1.31.
- Uji: `node tools/test-v131.mjs` (fixture Litmas 2027 hanya di sandbox
  DB uji; migrasi + dashboard DB terintegrasi sebelum impor
  pendampingan: total 9.691, Aktif 1.856, Berakhir 4.154 termasuk Bebas
  Murni 1.011, Belum aktif 1.391, Litmas saja 2.290, menunggu anev 0 —
  angka tidak berubah oleh v1.31).

## Definisi v1.42 — Nomor standar + Tugas Saya + penjamin (APP_VERSION v1.42)
Keputusan Fayhsa 13 Des 2026 malam. Empat isi paket:
- **Nomor permintaan Litmas pola standar existing**
  `URUT/Lit.KODE/TANGGAL/BULAN_ROMAWI/TAHUN` (cth
  `426/Lit.PB/08/XII/2026`) menggantikan nomor otomatis lama
  `LIT-YYYY-NNN` di SEMUA jalur auto-generate: assign/ubah assign
  layanan, tambah Litmas tanpa nomor (`POST /api/litmas` — nomor di
  form tidak lagi wajib), impor Litmas CSV tanpa nomor, dan Terapkan
  perbaikan Litmas tanpa nomor. Urutan SATU gabungan semua jenis per
  tahun, lanjut sesudah nomor pola standar terbesar tahun itu di data
  (`litmas.no_permintaan` + `klien.no_register_litmas_lama`, termasuk
  baris terarsip — nomor terbit tidak dipakai ulang), atomik
  anti-duplikat/anti-bakar urutan seperti generator noreg klien v1.36
  (tabel `nomor_litmas_urut`, diterbitkan di dalam transaksi
  penyimpanan barisnya; satu baris impor Litmas = satu transaksi).
  Tanggal/bulan romawi/tahun dari `tgl_permintaan` yang valid
  (tanggal mustahil ditolak), selain itu tanggal registrasi.
  Nomor yang diisi petugas/dari file dihormati apa adanya; nomor
  `LIT-` lama di data tidak diubah dan jangkar tahun noreg bingkai
  2027 tetap membacanya (nomor baru berakhir `.../YYYY`).
- **Kode nomor per jenis dari pola nyata buku register** (query
  `no_permintaan` per `jenis_litmas` di DB terintegrasi): PB
  `Lit.PB`, CB `Lit.CB`, CMB `Lit.CMB`, Asimilasi `Lit.Ass` (pola
  dominan nyata, bukan `Lit.Asms`), Mutasi `Lit.Mutasi`, Pembinaan
  Awal `Lit.AWAL`, Sidang/Peradilan Anak `Lit.PA`, Diversi `Lit.Div`,
  Perawatan LPAS `Lit.Perawatan`, Perubahan Pidana `Lit.PERPID`,
  Antar-Bapas `Lit.PINDAH`; anak memakai akhiran `.An` mengikuti
  pola nyata (`Lit.PB.An`, `Lit.CB.An`, `Lit.Awal.An`,
  `Lit.Mutasi.An`, `Lit.Perawatan.An`). Jenis tanpa pola nyata
  memakai `Lit.<KODE>` (cth CMK `Lit.CMK`, Grasi `Lit.GRASI`,
  Asesmen `Lit.Asesmen`, Anak <12 `Lit.12TH`, Saksi/Korban
  `Lit.Saksi`). Placeholder contoh UI memakai pola standar.
- **Nomor register klien resmi v1.36 di semua jalur petugas.**
  Audit `INSERT INTO klien`: wizard/tambah klien (`POST /api/klien`)
  sudah resmi sejak v1.36; assign layanan, tambah Litmas,
  pendampingan manual, dan tugas/penunjukan mewajibkan klien yang
  sudah ada (tidak membuat klien). Jalur yang tadinya bocor `REG-`
  adalah tiga Terapkan Data Perlu Perbaikan yang membuat klien baru
  (KLIEN tanpa nomor/nomor bentrok, LITMAS, SIDANG_TPP) — kini
  memakai generator resmi `NNNN/KODE/BULAN_ROMAWI/TAHUN` di dalam
  transaksi penerapan; nomor bawaan yang belum dipakai tetap
  dihormati. Tanggal nomor: KLIEN dari `tgl_daftar`, LITMAS dari
  `tgl_diterima`/`tgl_permintaan`, SIDANG_TPP dari `tgl_sidang`
  (yang valid; selain itu hari penerapan). Ini mengubah perilaku
  lama v1.36 (perbaikan data lama tetap `REG-`). Impor CSV
  klien/Litmas/Sidang TPP dan skrip impor pendampingan tetap
  menghormati file — baris tanpa nomor tetap `REG-`. Klien lama
  tidak diubah.
- **Menu Tugas Saya rapi**: filter status tidak melebar penuh
  (toolbar khusus di atas pola v1.35), satu baris tugas bersih
  (pola baris kedudukan v1.38) dengan badge status di judul, meta
  klien + deadline, dan tombol (Lihat/Generate Sprint, badge Sprint,
  Mulai/Selesai, Alur, Bukti) sejajar kanan; di HP tombol turun
  jadi baris penuh. Perilaku/handler/endpoint tombol tidak berubah.
  Keterangan tugas tidak mengulang nama klien + nomor register:
  deskripsi otomatis wizard baru tanpa awalan itu, dan awalan lama
  `Tugas untuk <nama> (<nomor>):` dibersihkan khusus tampilan
  (data tersimpan tidak diubah).
- **Kelurahan + kecamatan penjamin**: kolom `penjamin.kelurahan` +
  `penjamin.kecamatan` (migrasi idempoten v1.42 + `db/schema.sql`),
  data lama kosong (NULL, tidak di-backfill dari alamat). Isian di
  form penjamin wizard registrasi + Profil 360 (tambah dan Ubah
  penjamin; saran datalist referensi, tetap teks bebas), tampil di
  Profil 360 (kolom Kelurahan/Kecamatan + alamat), daftar penjamin
  wizard/detail registrasi, dan cetak laporan bila terisi. Alamat
  utuh tetap tampil dan terkirim. Payload sprint Apps Script kini
  17 placeholder: `kelurahan_penjamin` + `kecamatan_penjamin`
  (kunci persis pemetaan backend Fayhsa) dari penjamin aktif;
  sprint lokal menambahkan `Kelurahan ..., Kecamatan ...` sesudah
  alamat utuh bila terisi. Template WhatsApp Fonnte tidak diubah.
- `jalankanTransaksi` kini reentrant (pemanggilan bersarang ikut
  transaksi luar) supaya generator nomor di dalam transaksi
  assign/perbaikan tidak gagal BEGIN kedua.
- Uji: `node tools/test-v142.mjs` (48 lulus; dashboard DB
  terintegrasi sebelum data uji: total 9.691, Aktif 1.856, Berakhir
  4.154, Belum aktif 1.391, Litmas saja 2.290 — tidak berubah oleh
  v1.42; urutan pola standar terbesar 2026 di DB acuan = 417).
  Suite lama disesuaikan hanya pada kunci yang memang berubah:
  APP_VERSION v1.42 (v129/v131/v138/v139), placeholder sprint 17
  (v137), titik pakai generator resmi (v136).

## Definisi v1.43 — Performa Beranda + Litmas (APP_VERSION v1.43)
Temuan audit F13 (13 Des 2026): Beranda memuat
dashboard+laporan+agenda berurutan, filter status Litmas
terpaginasi sangat lambat, Buku Register tanpa pagination
memindai per baris di DB terintegrasi; di HP jauh lebih lambat.
Terukur ulang bersih (median 5×, Admin global): Beranda
4,12 → 0,46 dtk (muat dingin pertama ±1,07 dtk), dashboard
1,74 → 0,14, laporan 1,33 → 0,13, agenda 1,05 → 0,18, Litmas
status Masuk 10,44 → 0,005, status Selesai >300 (satu kali
melewati batas ukur 300 dtk) → 0,023, filter tahun 2026
0,117 → 0,011, Buku Register terpaginasi 0,070 → 0,010 dan
tanpa pagination 8,21 → 0,64, Daftar Klien terpaginasi
0,052 → 0,017, Peta 3,43 → 0,22, Monitoring 0,42 → 0,11;
ukuran respons tidak berubah. Paket ini murni performa — TIDAK mengubah satu pun
angka/hasil/definisi (partisi v1.25/v1.28, tahap-akhir v1.38,
bingkai 2027 anev v1.31, arsip v1.34, caseload PK server-side):
- **Partisi keaktifan satu query** (`sqlBarisPartisiKlien` +
  `barisPartisiKlien` + `ringkasPartisi`): flag primitif tiap
  klien (terdaftar/episode aktif/episode pernah/Litmas
  reintegrasi/pendampingan-saja/residivis) dihitung SEKALI,
  kategori aktif/berakhir (pembimbingan-berakhir + bebas
  murni)/belum_aktif/litmas_saja/terverifikasi diturunkan dari
  flag itu dengan definisi yang sama persis. Dashboard, Laporan
  (perKecamatan/perProgram/perPK/perSeksi), Agenda (H-7, wajib
  lapor, transisi), dan Peta (65 wilayah) mengagregat dari
  baris partisi scope yang sama — predikat turunan berat tidak
  lagi diulang ±20× per endpoint. Beban PK dashboard tetap
  GLOBAL seperti sebelumnya (partisi global). `litmasRincianScope`
  satu GROUP BY flag terdaftar.
- **Cache partisi per scope** (kunci where+params scope +
  tanggal, TTL 2 detik) supaya trio Beranda
  dashboard+laporan+agenda berbagi satu hitungan; setiap
  permintaan tulis membuang cache sebelum handler jalan, jadi
  angka sesudah mutasi tidak pernah basi. Perubahan langsung ke
  berkas data di luar aplikasi terikat TTL itu.
- **Filter status Litmas**: join `/api/litmas` ditulis
  `k.id=l.klien_id` (pencarian rowid klien; afinitas numerik
  menyamakan ejaan teks 'X'/'X.0' — hasil terverifikasi sama
  10.865 baris), menggantikan join IN dua ejaan yang memindai
  klien per baris Litmas (EXPLAIN lama: SEARCH litmas status +
  SCAN klien). Bentuk IN tetap dipakai subkueri per klien, di
  sana indeks klien_id yang bekerja.
- **N+1 dihilangkan**: Buku Register keaktifan massal dari flag
  partisi (`keaktifanMassal`, dulu 5 query/baris); Daftar Klien
  `tambahKeaktifan` massal per potongan id (kedudukan/Litmas/
  pendampingan/B1 sekali ambil, hasil sama persis termasuk
  `kedudukan_aktif`, jatuh kembali ke per-baris bila gagal);
  transisi tahap Beranda/Agenda `hitungTahapMassal` +
  himpunan transisi SELESAI (dulu 3 query per klien aktif,
  Agenda mengulang hitungTahap dua kali).
- **`butuhPerhatianAlur`** menyaring kandidat di SQL (superset
  persis empat syaratnya: deadline lewat / tahap anev-pelaksanaan
  noreg ≥2027 / antrean TPP) lalu syarat JS yang sama menilai
  ulang — tidak lagi memuat 10.865 alur BERJALAN.
- **Indeks komposit `migrateV143`** (status Litmas, predikat
  turunan per klien, registrasi kedudukan B1, alur/anev, Buku
  Register, agenda, ekspresi tahun noreg untuk antrean anev
  2027): idempoten, hanya dibuat sesudah tabel+kolom dipastikan
  ada (pelajaran v1.13), karena itu TIDAK di `db/schema.sql`
  (schema jalan sebelum migrasi kolom). Tanpa indeks
  `arsip_pada` tersendiri (peringatan v1.34). Setelan baca per
  koneksi (cache halaman/temp/mmap) tidak mengubah berkas data.
- Uji: `node tools/test-v143.mjs` (kesetaraan dashboard acuan
  9.691/1.856/4.154 termasuk Bebas Murni 1.011/1.391/2.290,
  laporan+peta rekonsiliasi, filter status Masuk/Selesai
  jumlah+isi = query acuan IN dua ejaan, Buku/Daftar Klien
  tanpa pagination distribusi = dashboard, caseload PK,
  cache tidak basi sesudah mutasi, ambang waktu longgar).
  Suite lama disesuaikan hanya kunci APP_VERSION v1.43
  (v129/v131/v138/v142).

## Definisi v1.44 — Referensi Tindak Pidana dua lapis (APP_VERSION v1.44)
Keputusan Fayhsa 13 Des 2026 atas audit referensi tindak pidana
(KUHP lama/baru + UU khusus): (a) dua lapis **Aktif 2026+** vs
**Historis** (+ NONAKTIF salah catat), (b) UU khusus Tier 1
pasal-level dilengkapi, (c) penyesuaian data klien langsung lewat
skrip dry-run + backup, angka dilaporkan sebelum apply live.
- **Skema** `ref_tindak_pidana` diperluas migrasi idempoten:
  `nama_baku`, `dasar_hukum` (KUHP_LAMA/KUHP_BARU/UU_KHUSUS), `ayat`,
  `status` (AKTIF/HISTORIS/NONAKTIF), `berlaku_mulai`,
  `berlaku_selesai`, `padanan_id`. Baris terhubung klien tidak dihapus
  fisik; pasal historis klien tidak ditulis ulang ke nomor baru —
  padanan dicatat terpisah. Baris di luar seed: KUHP lama = HISTORIS
  (termasuk Buku III), sisanya AKTIF sampai seed menyatakan lain.
- **Seed berversi** `tools/seed-ref-tindak-pidana.json` (472 baris)
  diterapkan `migrateV144` tiap start secara idempoten, cocok kunci
  alami dasar_hukum+undang_undang+pasal+ayat (generik tanpa pasal
  dibedakan perkara), log tambah/ubah/nonaktif. Isi: KUHP baru AKTIF
  151 (termasuk bolong 391-394, 406-410, 414, 416-423, 521, 593,
  600-608, 307), KUHP lama terkonversi 93 berpadanan HISTORIS,
  UU khusus AKTIF berpasal Tier 1 82 baris (Narkotika, Anak, TPPO,
  PMI, ITE, Pornografi, KDRT, TPKS, Lalin, Kesehatan, Bea Meterai,
  Keimigrasian, Psikotropika, Tipikor/Terorisme sisa), UU khusus
  HISTORIS pindah KUHP per UU 1/2026 (Tipikor->603-606, TPPU->607/608,
  Narkotika 112/113/117/118/122/123->609/610 sedangkan 111/114/127
  tetap UU 35/2009 AKTIF, Anak 81 ayat (1)->473 ayat (4), Senjata
  Darurat 12/1951->306/307, TPPO 2->455, ITE/Pornografi/Keimigrasian/
  Mata Uang/Pangan sebagian), Tier 2 generik 1 baris/UU induk
  terkonsolidasi (label jo.), salah catat NONAKTIF (termasuk
  "Pengeroyokan Pasal 170 KUHP 2023" — yang benar 262; pemalsuan
  surat 391/394; Laka Lantas UU 29/2009 — yang benar UU 22/2009;
  UU dicabut HISTORIS/NONAKTIF). Ground-truth: 363->477, 170->262.
  Upsert label lama migrateV18 dimatikan sesudah seed v1.44 terpasang
  (kalau tidak, baris label lama tersisip ulang tiap start).
  Aturan bersama server + skrip di `lib/ref-tindak-pidana.js`.
- **`tindak_pidana` dirapikan** di migrasi yang sama: 33 nama
  duplikat digabung, FK klien/Litmas di-remap ke id kanonis
  (CAST id legacy TEXT), seed Pengeroyokan 170->262 (bukan 469),
  pasal_lama/pasal_baru diisi hanya bila jelas dari referensi.
- **Form/autocomplete** (`untuk_form=1`): bawaan hanya AKTIF; ketik
  nomor pasal lama tetap menemukan baris HISTORIS berlabel historis +
  padanannya; NONAKTIF tidak ditawarkan; UU khusus tampil
  pasal-level. Menu Data Referensi melihat semua lapis + filter
  lapis. Profil 360 menampilkan pasal historis apa adanya + padanan
  berlaku bila ada. Resolusi impor/form mengabaikan baris NONAKTIF.
- **Filter tahun Litmas berjangkar tahun noreg** (`tahunLitmas`/
  `tahunLitmasSQL`, satu definisi JS+SQL): tahun `no_permintaan`;
  tanpa tahun noreg terbaca fallback `tgl_diterima` lalu
  `tgl_permintaan`; tanpa ketiganya tahun tidak terbaca. Berlaku di
  filter tahun daftar Litmas, daftar tahun, dan aturan Litmas lalu
  dianggap selesai — Litmas 2026 tanpa tgl_permintaan kini ikut lalu
  (litmasJalan DB terintegrasi 9 -> 0; angka klien dashboard tidak
  berubah). 66/Lit.CB/08/VII/2025 (tgl_permintaan salah ketik 2027)
  masuk tahun 2025.
- **Skrip penyesuaian** `tools/penyesuaian-tindak-pidana.mjs`:
  dry-run bawaan tanpa menulis berkas asal (bekerja di salinan
  sementara ber-seed v1.44) melaporkan angka per kategori; nama
  kosong terisi dari pasal tak ambigu, nama/pasal/referensi
  diperbaiki hanya yang jelas (konteks pasal + referensi + nama),
  ambigu ditahan berdaftar contoh terbatas, pasal historis tidak
  ditulis ulang. Koreksi tanggal mustahil Litmas hanya bila
  tgl_permintaan sesudah tgl_diterima + tahun beda tahun noreg +
  bulan cocok segmen romawi noreg (66/Lit.CB/08/VII/2025:
  2027-07-03 -> 2025-07-03). `--apply`: backup berkas dulu, seed +
  rapikan + penyesuaian satu transaksi, idempoten. Apply live
  persetujuan terpisah sesudah angka dry-run dilaporkan.
- Uji: `node tools/test-v144.mjs` (seed counts, kunci alami unik,
  padanan ground-truth, form aktif saja, filter tahun noreg, skrip
  dry-run tak menulis + apply salinan idempoten; dashboard DB
  terintegrasi 9.691/1.856/4.154/1.391/2.290 tidak berubah).
  Suite lama disesuaikan hanya kunci APP_VERSION v1.44
  (v129/v131/v138/v139/v142/v143) + fixture tahun v143 (jangkar
  noreg).

## Definisi v1.45 — Perbaikan Data per kategori + deadline bertahap (APP_VERSION v1.45)
Keputusan Fayhsa 13 Des 2026 malam atas audit data: (1) daftar
perbaikan per kategori masuk menu Data Perlu Perbaikan supaya bisa
dicicil petugas sesuai caseload; (2) paket perbaikan data bertahap
untuk yang bisa diisi otomatis, termasuk deadline Litmas kosong
diisi mengikuti tanggal penyelesaian.
- **Kategori turunan, tanpa tabel antrean manual**: baris muncul
  selama datanya kosong dan hilang sendiri begitu dilengkapi lewat
  jalur existing (Profil 360/ubah data, Tetapkan PK, detail Litmas)
  — tidak ada jalur edit bebas baru dan tidak ada status antrean
  yang ditutup manual. API baca saja
  `GET /api/perbaikan/kategori` (ringkasan) +
  `GET /api/perbaikan/kategori/:kode` (daftar terpaginasi + cari
  nama/no register), gerbang matriks `perbaikan/lihat` yang sama.
  Scope mengikuti pola Data Perlu Perbaikan v1.26: PK hanya
  caseload-nya (`k.pk_id` akun login), peran lain semua — baris
  tanpa PK terlihat manajer/Admin TU. Klien/Litmas terarsip v1.34
  dikecualikan. Satu klien satu baris per kategori, kecuali PK
  kosong memuat baris klien DAN baris Litmas; klien yang sama boleh
  muncul di beberapa kategori.
- **Definisi kategori** (angka DB terintegrasi acuan, Admin global):
  `PK_KOSONG` klien tanpa PK 969 + Litmas tanpa PK 1.235 = 2.204
  baris (baris Litmas tanpa PK yang kliennya caseload seorang PK
  terlihat PK itu; baris klien tanpa PK hanya non-PK).
  `EKSPIRASI_KOSONG` 758 klien: jalur pembimbingan/reintegrasi
  (v1.28) yang ekspirasi Litmas mana pun kosong DAN tanggal akhir
  kedudukan mana pun kosong DAN tanggal akhir klien kosong —
  bukan 2.973 baris Litmas audit (semua jenis, per baris); klien
  Litmas saja non-reintegrasi tidak masuk. `PENJAMIN_KOSONG` 759
  klien: yang seharusnya berpenjamin (jalur pembimbingan/
  reintegrasi atau pendampingan saja) tanpa penjamin Aktif —
  bukan 2.390 semua klien tanpa penjamin. `KECAMATAN_KOSONG`
  2.205 klien dan `TGL_LAHIR_KOSONG` 1.852 klien: semua klien
  (wilayah kerja dan identitas dasar berlaku semua layanan),
  sama dengan angka audit.
- **Menu**: kartu per kategori (jumlah + keterangan, PK kosong
  berincian klien/Litmas) di atas baris impor manual existing;
  klik kategori membuka daftarnya (cari + pagination) dengan aksi
  Profil 360, Detail Litmas untuk baris Litmas, dan Tetapkan PK
  (jalur existing `PUT /api/klien/:id/pk`, peran yang sama) untuk
  baris klien tanpa PK. Tanpa detail internal di teks pengguna.
  Angka dashboard/partisi tidak berubah (9.691/1.856/4.154/1.391/
  2.290); lencana menu tetap baris manual MENUNGGU.
- **Skrip `tools/perbaikan-data-bertahap.mjs`** (dry-run bawaan
  read-only, `--db` wajib, `--json` untuk mesin): deadline Litmas
  kosong diisi PERTAMA dari tanggal surat keluar finalisasi
  Srikandi (`finalisasi_laporan.tgl_kirim_srikandi`, tertaut
  langsung `litmas_id` atau lewat sidang yang sama), kalau tidak
  ada baru tanggal Sidang TPP terkait (`sidang_klien` ->
  `sidang_tpp.tanggal`) — urutan koreksi Fayhsa, jangan dibalik.
  Sumber yang sama beberapa tanggal sah: paling awal. Tanggal
  harus kalender sah (YYYY-MM-DD atau DD/MM/YYYY, disimpan
  YYYY-MM-DD). Deadline sudah terisi tidak disentuh; Litmas
  2027+ tidak disentuh (jangkar tahun noreg; noreg tanpa tahun
  terbaca dijaga tahun tgl_diterima/tgl_permintaan); Litmas
  terarsip dilewati. Laporan per sumber + tetap kosong.
  `--apply`: backup berkas dulu, satu transaksi, idempoten.
  DB terintegrasi acuan (finalisasi 0 baris di snapshot): dry-run
  deadline kosong 10.865, dari finalisasi 0, dari Sidang TPP
  3.266, tetap kosong 7.599 — di DB live yang finalisasi surat
  keluarnya sudah terimpor, sebagian 3.266 itu berpindah ke
  sumber finalisasi. Apply live persetujuan terpisah sesudah
  angka dry-run DB live dilaporkan.
- Uji: `node tools/test-v145.mjs` (definisi + angka kategori DB
  terintegrasi, scope PK, Tetapkan PK menghilangkan baris,
  dashboard tidak berubah, skrip dry-run tanpa tulis + apply
  salinan idempoten + fixture prioritas finalisasi/2027/tanggal
  tidak sah). Suite lama disesuaikan hanya kunci APP_VERSION
  v1.45 (v129/v131/v138/v139/v142/v143/v144).

## Definisi v1.46 — Multi-Bapas: config instansi (APP_VERSION v1.46)
Keputusan Fayhsa 12 Des 2026: Monalisa bisa dikopi ke Bapas lain tanpa
migrasi susah — clone repo yang sama, data lokal tiap Bapas, update
git pull. Paket ini murni identitas instansi; definisi/angka/hak akses
tidak berubah (dashboard DB terintegrasi tetap 9.691/1.856/4.154/
1.391/2.290).
- **Satu sumber config instansi**: `config-instansi.json` lokal di root
  (masuk .gitignore, TIDAK ter-push; contoh `config-instansi.contoh.json`
  boleh di repo), dibaca `lib/config-instansi.js` saat start. Dipilih
  file, bukan tabel pengaturan, karena config dibutuhkan sebelum
  database/seed pertama dan sebelum login (kop/footer), dan pola
  salinnya clone + file lokal. Rahasia (token Fonnte/Apps Script)
  tetap tabel pengaturan v1.32/v1.37. Tanpa file config = bawaan
  Jakarta Barat persis perilaku lama (nama, alamat Jl. Palmerah Barat
  V No. 12, telepon 021-5483734, kode surat WP.10.PAS.8, footer
  "MONALISA • Bapas Kelas I Jakarta Barat", 8 kecamatan/56 kelurahan).
  Field salah/kosong jatuh ke bawaan per-field, kecuali yang memang
  boleh dikosongkan (logo, GeoJSON, website/email, nama kepala,
  telepon, kanwil). Isi config: nama/nama_panjang/nama_singkat, kota,
  provinsi, kode_wilayah, alamat/alamat_kop/alamat_surat_tugas,
  telepon, website, email, kanwil, kode_surat, nama_kepala, kota_ttd,
  logo, geojson_kecamatan/kelurahan, peta_pusat, seed_contoh,
  penerbit_dasar_hukum, kecamatan[{nama,lat,lng,kelurahan[]}].
- **Semua teks terlihat pengguna membaca config**: server menyajikan
  `window.INSTANSI` lewat `/config-instansi.js` (pola hari-libur-skb)
  sebelum app.js dan mengisi placeholder identitas di index.html
  (judul/loading/login/sidebar/footer); app.js memakai `INST.*` untuk
  kop cetak, subjudul dokumen, contoh isian (PN/Rutan/kecamatan
  mengikuti kota/wilayah config), peta, dan pesan uji WhatsApp.
  Server memakai config untuk kop sprint lokal (termasuk kanwil,
  website/email, nama kepala, kota tanda tangan), kop surat tugas,
  nomor sprint (`<kode_surat>/PK.07.01/…..` di generateSprint; default
  kolom tabel generik), pesan uji WhatsApp, tempat sidang hasil impor,
  provinsi/kota bawaan impor, segmen kode register lama, daftar
  penerbit dasar hukum + pesan validasinya, dan template CSV contoh.
  Template WhatsApp penunjukan/deadline tidak menyebut nama Bapas
  (tidak diubah); payload Apps Script tetap 17 placeholder Fayhsa —
  kop Google Docs ada di template dokumen milik tiap Bapas.
- **Wilayah dari config**: hanya bila file config ada, provinsi/kota/
  kecamatan/kelurahan config ditambahkan idempoten menurut nama saat
  start (`seedWilayahInstansi`); tanpa config jalur seed.sql + migrasi
  kelurahan lama persis seperti sebelumnya (id wilayah/GeoJSON tidak
  bergeser). Data lama tidak dihapus/diubah — nilai tersimpan tetap
  tampil walau tidak ada di daftar config; form/filter/datalist
  mengikuti referensi hasil seed config. Seed kelurahan lama, daftar
  UPT/APH bawaan, dan berkas penerbit repo dilewati untuk Bapas baru
  supaya wilayah instansi asal tidak ikut terbawa.
- **Database Bapas baru**: `seed_contoh:false` = database kosong +
  referensi umum (tindak pidana/jenis program/jenis Litmas) + wilayah
  config + satu akun Admin TU pertama (admin/admin123, wajib ganti
  password); Admin TU membuat akun pegawai/NIP dan melengkapi
  referensi setempat. Impor CSV pola existing tidak berubah.
- **Peta opsional per instansi**: jalur GeoJSON + titik tengah
  kecamatan/pusat peta dari config (centroid dicocokkan menurut nama
  kecamatan). Tanpa berkas GeoJSON (null) menu Peta tampil nonaktif
  rapi dengan pesan sopan — panel ringkasan + tabel per
  kecamatan/kelurahan tetap tampil, bukan error/blank. Bawaan tetap
  memuat GeoJSON existing. Logo config mengganti logo login/sidebar;
  kosong = logo bawaan.
- Panduan pasang Bapas baru di README ("Memasang Monalisa di Bapas
  lain"): clone, salin contoh config, DB kosong otomatis, Admin TU
  pertama, impor CSV, update git pull, data lokal tiap Bapas, jangan
  push config/DB/token. Sisa hardcode yang disengaja: komentar kode,
  seed wilayah bawaan di lib/config-instansi.js + migrasi kelurahan
  lama (khusus jalur tanpa config), dan data CONTOH berlabel.
- Uji: `node tools/test-v146.mjs` (tanpa config = teks/kop/footer/
  nomor Jakarta Barat persis; instance kedua "Bapas Kelas II Contoh"
  config beda + DB kosong segar membuktikan nama/kop/wilayah/footer/
  nomor berganti tanpa ubah kode dan peta nonaktif rapi; dashboard DB
  terintegrasi acuan tidak berubah). Suite lama disesuaikan hanya
  kunci APP_VERSION v1.46.


## Definisi v1.47 — Kunci Peran/Alur (APP_VERSION v1.47)
Paket audit menyeluruh 13 Des 2026 (temuan kritis 1–5 + keamanan),
keputusan Fayhsa 13–14 Des 2026. Aturan bisnis lain tidak berubah
(status turunan, anev v1.31, nomor v1.36/v1.42, config v1.46 utuh;
dashboard DB terintegrasi identik sebelum/sesudah).

- **Aturan inti = lantai server, bukan hanya matriks**
  (`ATURAN_INTI_MATRIKS_V147` + gerbang `requireRegistrasi`/
  `requireAdminTuSaja`/`bolehPutuskanSidang` di server.js): matriks
  bawaan disesuaikan, baris matriks lama yang melanggar aturan inti
  diperbaiki idempoten saat start (`migrateV147`, hanya sel yang
  melanggar — perubahan sah Admin TU di luar aturan inti tidak
  ditimpa), dan Admin TU pun tidak bisa membuka aturan inti lewat
  menu Hak Akses/Fungsi (PUT ditolak 400). Matriks yang lebih ketat
  dari Admin TU tetap dihormati sesudah lantai inti.
- **Seluruh registrasi hanya Bagian Registrasi**: Kasubsi Registrasi
  ikut bisa input; pemegang fungsi OPERATOR_REGISTRASI adalah Bagian
  Registrasi apa pun perannya; Admin TU pengecualian sistem (kelola
  aplikasi/koreksi). Kepala/Kasi/Kasubsi Bimkemas/Bimker/PK tanpa
  fungsi operator hanya melihat — berlaku buat/ubah registrasi,
  klien, Litmas, pendampingan, penjamin, assign/ubah assign layanan,
  kedudukan, checklist, penolakan, pelimpahan, tetapkan/penunjukan/
  alih PK Litmas, impor CSV klien/Litmas, dan menerapkan Data Perlu
  Perbaikan. Pengakhiran tetap keputusan pejabat existing
  (Kepala/Kasi/Kasubsi Registrasi/Admin TU), bukan input registrasi.
- **Menu Litmas hanya tampil**: tombol "+ Tambah Litmas" dihapus dari
  menu Litmas dan Profil 360 (termasuk empty state + modal tambah);
  Litmas lahir dari wizard registrasi (assign layanan + penunjukan
  PK). Diskusi anev memakai hak litmas/lihat + `bolehDiskusiAnev`,
  bukan litmas/buat.
- **Perbarui Litmas = catat pelaksanaan** (`PUT /api/litmas/:id`):
  hanya PK penulis atau Bagian Registrasi/Admin TU; field yang boleh
  status (transisi Masuk→Diproses→Selesai, mundur Selesai→Diproses
  untuk revisi anev), rekomendasi, kelengkapan, Pasal 54, penggalian,
  catatan pelaksanaan. Field data yang berubah (pk_id, nomor, jenis,
  tanggal, penjamin, dst.) ditolak utuh 403. Bukti diunggah lewat
  `POST /api/litmas/:id/bukti-pelaksanaan` (surat tugas bertanda
  tangan dan/atau foto bukti, PDF/JPG/PNG maks 10MB; dokumen tertaut
  Litmas + bukti_pelaksanaan alur). **Status Selesai hanya bila bukti
  pelaksanaan sudah tercatat** (termasuk Sprint Bertandatangan
  existing). Ubah data hanya `PUT /api/litmas/:id/revisi` bergerbang
  Registrasi/Admin TU, tetap tunduk kunci anev v1.31 (tahun jangkar/
  pk_id sesudah penugasan diterima/putusan hanya Admin TU beralasan).
  UI: modal Perbarui = form pelaksanaan + upload bukti; tombol
  Revisi Data terpisah hanya tampil untuk Bagian Registrasi/Admin TU.
- **Celah minor v1.47 ditutup** (temuan verifier independen):
  `POST /api/litmas` langsung `status:'Selesai'` ditolak 400
  (Litmas baru belum mungkin punya bukti pelaksanaan; buat
  Masuk/Diproses lalu Selesai lewat Perbarui berbukti).
  Reaktivasi kedudukan PB/CB/CMB Selesai→Aktif lewat
  `PUT /api/klien/:id/kedudukan/:kid` wajib tautan dasar hukum/SK
  sah (`registrasi_id` kiriman atau registrasi berdasar hukum yang
  sudah tertaut kedudukan itu, pola ubah assign) — tanpa itu 400;
  kedudukan Litmas PB dan ubah tgl_akhir kedudukan yang sudah
  Aktif tidak berubah. `POST /api/klien/:id/dokumen` bergerbang
  peran: hanya Bagian Registrasi (termasuk Operator Registrasi),
  Admin TU, dan PK pemilik caseload/ditunjuk Litmas/Pendampingan
  (living documents Profil 360 tetap jalan); Kepala/Kasi/Kasubsi
  non-Registrasi 403. Jenis dokumen bukti pelaksanaan Litmas
  (Surat Tugas Bertandatangan/Foto Bukti Pelaksanaan/Sprint
  Bertandatangan, satu daftar `JENIS_DOKUMEN_BUKTI_LITMAS_V147`)
  ditolak 403 di endpoint dokumen umum untuk peran mana pun —
  bukti hanya lahir lewat Perbarui Litmas/unggah sprint resmi.
- **Keputusan Sidang TPP bergerbang**: dicatat hanya pejabat
  berwenang (Kepala/Kasi/Kasubsi Bimkemas, definisi existing) atau
  pemegang fungsi OPERATOR_TPP; PK penulis/pemilik kasus tidak bisa
  memutuskan sidang kliennya sendiri (termasuk bila memegang fungsi
  Operator TPP) apalagi klien PK lain. Admin TU/Kasubsi Registrasi/
  Bimker tidak mencatat keputusan; mengubah status sidang juga hanya
  pejabat/Operator TPP (Admin TU metadata jadwal/berita acara).
  Mengajukan peserta: PK pemilik, pejabat, Operator TPP, Admin TU.
  Impor sidang-tpp: pejabat/Operator TPP/Admin TU. Baca sidang +
  finalisasi ber-scope: PK hanya sidang peserta caseload-nya
  (peserta lain tersaring, sidang lain 404), kecuali Operator TPP;
  peran lain sesuai aturan existing. Finalisasi tetap aturan v1.13.
- **Kepala hanya melihat user/Admin TU**: daftar user + fungsi user
  boleh dilihat; buat/ubah/reset password/nonaktifkan user, matriks
  hak akses, dan fungsi hanya Admin TU (lantai server + matriks
  users Kepala [lihat saja] + tombol UI hanya Admin TU).
- **Transisi registrasi berurutan**: DITERIMA→VERIFIKASI_DOKUMEN→
  TERDAFTAR→PENJAMIN→LAYANAN→PK_DITUGASKAN→SELESAI, dengan
  TERDAFTAR→LAYANAN bila penjamin selesai/dilewati beralasan
  (wizard existing); DITOLAK dari tahap aktif mana pun beralasan;
  tahap sama idempoten; terminal tidak berubah. Prasyarat: tahap
  TERDAFTAR ke atas butuh klien terikat, LAYANAN butuh penjamin atau
  lewati beralasan, PK_DITUGASKAN/SELESAI butuh layanan/PK tertaut.
  Registrasi cepat tambah klien manual berjalan tahap demi tahap dan
  berhenti di prasyarat yang belum terpenuhi.
- **Assign pembimbingan wajib dasar hukum/SK tertaut**: layanan
  Pembimbingan/Program Integrasi (PB/CB/CMB/Asimilasi) hanya bisa
  di-assign (termasuk ubah assign dan kedudukan PB/CB/CMB langsung)
  dengan `registrasi_id` milik klien ini yang sudah memuat dasar
  hukum jenis+nomor; wizard assign mengirim `registrasi_id` dan
  server menautkan kedudukan+klien ke registrasi itu. Litmas
  (termasuk Litmas PB) tidak butuh dasar hukum. Anev sebelum Litmas
  Selesai tetap aturan v1.31, tidak diubah.
- **Error + password**: error-handler global menjawab pesan umum
  Bahasa Indonesia tanpa stack/path/detail internal (detail hanya log
  server), termasuk JSON rusak dan upload salah jenis/ukuran.
  `must_change_password` ditegakkan server: sebelum ganti password
  hanya ganti password/logout/me yang boleh; API lain 403 berpenanda
  `must_change_password`. Suite regresi memakai helper login yang
  mengganti password seed di sandbox.
- Uji: `node tools/test-v147.mjs` (probe peran/IDOR HTTP sandbox:
  PK keputusan sidang sendiri/PK lain, PK/Kepala buat Litmas +
  registrasi, Kepala reset/buat/demosi Admin, Perbarui tanpa bukti,
  ganti pk_id diam-diam, lompat transisi, assign tanpa SK, stack
  trace tidak bocor, must_change, migrasi matriks lama, jalur sah,
  dashboard salinan terintegrasi). Suite lama disesuaikan hanya
  kunci APP_VERSION v1.47 + helper login must_change, kecuali v131
  (Selesai berbukti + edit data lewat revisi) dan v142 (placeholder
  modal Tambah Litmas yang dihapus).

## Definisi v1.48 — Rapikan Wizard Registrasi (APP_VERSION v1.48)
Keputusan Fayhsa 14 Des 2026 dari simulasi HP. Aturan v1.47 tetap
(registrasi hanya Bagian Registrasi/Kasubsi Registrasi/Operator
Registrasi + Admin TU pengecualian sistem, assign pembimbingan wajib
dasar hukum/SK tertaut `registrasi_id`, menu Litmas tampil saja,
Kepala baca-saja user); dashboard DB terintegrasi tidak berubah.
- **Wizard 4 langkah**: Data Klien → Penjamin → Assign Layanan →
  Penunjukan PK & Tugas. Langkah penerimaan tersendiri dihapus;
  isian penerimaan (jenis masuk, jenis penyerahan, pemohon/asal,
  tanggal diterima, petugas penerima, lokasi serah terima, catatan,
  dasar hukum SK/putusan, checklist verifikasi, tombol Tolak Berkas)
  tampil dan tersimpan pas di langkah Assign Layanan, sebelum assign
  (checklist boleh disimpan selama registrasi berjalan — gerbang fase
  v1.38 di luar itu tetap). Baris registrasi dibuat saat Data Klien
  disimpan, jadi antrean tetap jalan dan registrasi baru langsung
  masuk Data Klien. Data penerimaan lama tetap tersimpan/terbaca di
  Detail Registrasi; tanpa migrasi/hapus data.
- **Klien sudah ada**: awal langkah Data Klien ada pilihan jelas
  "Klien baru" vs "Klien sudah ada" (picker pencarian existing);
  memilih klien lama mengikat registrasi ke klien itu (endpoint ikat
  existing, gerbang Bagian Registrasi/Admin TU, klien terarsip
  ditolak 409), ringkasan nama/nomor register/kategori/status tampil,
  lanjut Penjamin → Assign Layanan untuk layanan/kedudukan baru.
  Satu klien satu nomor register — tidak ada klien/nomor baru; jalur
  duplikat NIK 409 tetap dan kini lanjut ke Penjamin. Ikatan klien
  tidak bisa dipindahkan sesudah registrasi SELESAI/DITOLAK atau
  sesudah ada kedudukan/layanan/tugas tertaut (409); ikat pertama
  kali dan idempoten klien yang sama tetap jalan.
- **Penjamin existing**: langkah Penjamin menampilkan penjamin klien
  itu (aktif + riwayat) untuk dipilih/dipakai lagi ("Pakai penjamin
  ini" mengaktifkannya untuk perkara ini lewat PUT penjamin existing)
  plus form "Penjamin baru". Penjamin boleh beda tiap perkara;
  riwayat disimpan — yang lama menjadi Tidak Aktif, tidak
  dihapus/ditimpa, baik saat memilih existing maupun menambah baru.
  Klien baru tetap form baru. Gerbang Bagian Registrasi/Admin TU.
- **Tahap otomatis/turunan**: klien terikat = TERDAFTAR, penjamin
  ada/dipilih/dilewati beralasan = PENJAMIN, layanan ter-assign =
  LAYANAN, PK ditugaskan = PK_DITUGASKAN, penutup wizard = SELESAI,
  DITOLAK beralasan dari tahap aktif. Handler ikat klien/penjamin/
  assign/tugas menyinkronkan tahap tersimpan (tidak pernah mundur,
  terminal tidak disentuh); GET antrean/detail menampilkan tahap
  turunan (`tahapTurunanRegistrasi`, tidak mundur dari tersimpan).
  Registrasi lama DITERIMA/VERIFIKASI_DOKUMEN dipetakan tampil
  DITERIMA dan lanjut wizard dari Data Klien (Penjamin bila klien
  sudah terikat); baris lama tidak ditulis ulang massal, hitungan
  antrean/dashboard menggabungkan VERIFIKASI_DOKUMEN ke DITERIMA.
- **Tidak ada ubah tahap manual**: dropdown "Ubah tahap" Detail
  Registrasi dihapus, Detail menampilkan tahap saat ini (turunan) +
  tombol Tolak Berkas beralasan untuk Bagian Registrasi/Admin TU.
  `PUT /api/registrasi/:id/tahap` hanya menerima DITOLAK beralasan,
  tahap yang sudah tercapai menurut fakta (idempoten jalur wizard),
  PENJAMIN dengan lewati-penjamin beralasan, SELESAI sesudah PK
  ditugaskan, dan VERIFIKASI_DOKUMEN lama sebagai no-op; lompatan
  manual lain ditolak 400.
- **Identitas samakan CSV + alamat kelurahan otomatis** (tambahan
  Fayhsa 14 Des 2026 dari screenshot Penjamin): isian identitas klien
  dan penjamin wizard mengikuti kolom identitas CSV Litmas/
  Pembimbingan existing — klien: nama, JK, agama, tempat/tgl lahir,
  pendidikan, pekerjaan, minat dan bakat (kolom baru
  `klien.minat_bakat`), alamat jalan + kelurahan, no HP (NIK/
  kewarganegaraan/kategori tetap); penjamin: nama, hubungan, agama
  (baru `penjamin.agama`), tempat/tgl lahir, pendidikan (baru
  `penjamin.pendidikan_terakhir`), pekerjaan, alamat jalan +
  kelurahan, no HP (+ KTP/KK/pernyataan existing). Usia turunan tgl
  lahir; nomor register/status/PK/tahap turunan sistem; kolom
  perkara/pidana CSV (pasal, vonis, ekspirasi, putusan, dsb.) urusan
  langkah perkara/assign/dasar hukum, bukan identitas. Alamat cukup
  pilih kelurahan + alamat jalan: kecamatan/kota/provinsi keluar
  otomatis dari referensi wilayah (form klien wizard registrasi +
  tambah klien manual, dan penjamin; server menurunkan ulang supaya
  konsisten, nilai lama tersimpan tetap tampil). Daftar penjamin
  existing menampilkan nama + hubungan/alamat/kelurahan/kecamatan/
  no HP/status/agama/pendidikan/pekerjaan. Blok jenis penyerahan/
  lokasi, cap sidik jari, tahapan SLA + tanggal manual, dan catatan
  penjamin tahap Litmas tidak tampil di bagian Penjamin/Alamat &
  Penjamin — penyerahan/lokasi di Assign Layanan; tanggal tahapan
  (terima/daftar/tunjuk PK/pengenalan) dicatat otomatis server dari
  kejadian wizard, data existing tetap terbaca di Profil/Detail.
- **Dropdown bisa-diketik tidak ketimpa kartu**: kartu beranimasi
  membentuk konteks tumpuk sendiri sehingga daftar pilihan di kartu
  lama kalah dari kartu berikutnya; CSS mengangkat kartu/wadah
  wizard/toolbar yang sedang membuka dropdown/saran klien
  (`:has(.ss-wrap.terbuka)` z-index 90) tanpa mengubah perilaku.
- Uji: `node tools/test-v148.mjs` (statis wizard 4 langkah + tanpa
  dropdown ubah tahap + CSS dropdown; alur API klien baru dan klien
  existing, penjamin existing/baru riwayat utuh, tahap otomatis,
  registrasi lama VERIFIKASI_DOKUMEN lanjut, penolakan beralasan,
  PK/Kepala ditolak, assign pembimbingan tanpa dasar hukum ditolak,
  dashboard salinan DB terintegrasi). Suite lama disesuaikan hanya
  kunci APP_VERSION v1.48; cek v1.47 "LAYANAN sesudah penjamin"
  superseded definisi tahap v1.48 (penjamin = PENJAMIN).

## Definisi v1.49 — Layanan Satu Pintu (APP_VERSION v1.49)
Beres-beres tumpang tindih tahap 1 dari audit 14 Des 2026 + model
Fayhsa: satu klien terdaftar bisa di-assign layanan berkali-kali
(mis. anak Pendampingan Diversi + Litmas Diversi berjalan
sekaligus), semua layanan terpantau Monitoring, status layanan
turunan otomatis dari aktivitas — tidak diubah manual seenaknya PK.
Aturan v1.47/v1.48 tetap (registrasi/assign hanya Bagian Registrasi
+ Admin TU pengecualian sistem, Kepala baca-saja, PK caseload-nya,
keputusan hukum tetap manusia); dashboard DB terintegrasi tidak
berubah (total 9.691, Aktif 1.856, Berakhir 4.155, Belum aktif
1.390, Litmas saja 2.290); data 2026 ke bawah tidak di-backfill.
- **Satu pintu lahir layanan**: Litmas, Pendampingan, Pengawasan,
  After Care, dan Kerja Sosial hanya lahir dari Assign Layanan
  wizard Registrasi. Tombol tambah manual menu Pendampingan/
  Pengawasan/After Care dihapus (diganti tombol Assign Layanan
  wizard untuk Bagian Registrasi); `POST /api/pendampingan`,
  `POST /api/pengawasan`, `POST /api/kerja-sosial`, dan
  `POST /api/klien/:id/after-care` ditolak 400 dengan arahan wizard
  — menu tetap untuk lihat/pantau/catatan pelaksanaan.
  `POST /api/litmas` langsung (jalur kolom kaya lama) diarahkan ke
  episode assign yang sama: server membuat kedudukan Litmas
  (jenis dari jenis_litmas, mis. Litmas PB) + Litmas + deadline +
  alur tertaut kedudukan, bukan Litmas yatim; gerbang Registrasi
  dan bukti Selesai tetap.
- **Tambah Kedudukan = riwayat/koreksi saja**: Profil 360 tombolnya
  "Catat Riwayat Kedudukan", hanya Bagian Registrasi/Admin TU,
  status wajib Selesai, wajib tanggal mulai + akhir + alasan
  riwayat/koreksi; jenis/program "Litmas ..." teks bebas dan status
  Aktif ditolak 400 diarahkan Assign Layanan. Riwayat tidak
  mengaktifkan/menutup layanan lain dan tidak mengubah cermin
  klien. Ubah kedudukan: status terbatas Aktif/Selesai/Dicabut/
  Dipindah, menutup wajib tanggal akhir, reaktivasi pembimbingan
  PB/CB/CMB tetap wajib tautan dasar hukum/SK sah (v1.47), dan
  mengaktifkan satu layanan tidak lagi menutup layanan Aktif lain.
- **Multi-layanan + catatan kerja tertaut**: assign layanan baru
  tidak menutup kedudukan Aktif lain; pemakaian ulang hanya episode
  yang sama persis (program+tahap+jenis kedudukan). Assign membuat
  catatan menu kerja terkait tertaut `kedudukan_id` (kolom baru
  idempoten di pendampingan/pengawasan/kerja_sosial lewat migrasi
  v1.49, after_care sudah punya; baris lama NULL historis, tanpa
  backfill/tebakan) — Pendampingan (termasuk Diversi per instansi:
  Kepolisian/Kejaksaan/Pengadilan), Pidana Pengawasan (jenis
  pengawasan dipilih di wizard), Pidana Kerja Sosial (total jam
  8–240 wajib), After Care (No. SK Kepala + tanggal akhir maks
  6 bulan wajib); assign ulang episode sama tidak menggandakan
  kedudukan/Litmas/catatan/alur/jadwal pengenalan, baris kerja lama
  belum tertaut yang masih berjalan ditautkan bukan digandakan.
  Ubah Assign (sebelum berjalan, beralasan) menyinkronkan catatan
  kerja: catatan lama belum berjalan dibersihkan, catatan jenis
  baru dibuat. Jadwal pengenalan pembimbingan tetap berjenis
  jadwal "Pendampingan" (constraint jadwal lama) dengan keterangan
  pengenalan — penggantian nama jenis jadwal ditunda.
- **Dropdown satu pilihan per layanan nyata**: Pasca-Ajudikasi
  "Pembimbingan PB/CB/CMB/Asimilasi" (sudah SK, dibimbing) beda
  jelas dari "Litmas PB/..." (penelitian usulan); "Pembimbingan"
  generik, "Pengawasan" polos, dan "Program Integrasi ..." keluar
  dari dropdown server+UI. Label lama tetap diterima server sebagai
  alias dan dipetakan ke nama kanonik (Pengawasan -> Pidana
  Pengawasan, Program Integrasi PB -> Pembimbingan PB, dst) supaya
  kiriman lama tidak pecah; gerbang dasar hukum pembimbingan
  mengenali nama kanonik + alias.
- **Status layanan turunan aktivitas**: Pendampingan Selesai dari
  hasil pelaksanaan terisi (`PUT /api/pendampingan/:id` catat
  pelaksanaan oleh PK pemilik/caseload atau Bagian Registrasi;
  Kepala baca-saja); Pengawasan Selesai dari 5 langkah selesai
  (langkah terakhir otomatis menutup, tombol Selesaikan manual
  dihapus); Kerja Sosial Selesai dari jam selesai mencapai total;
  After Care Selesai dari tanggal akhir lewat (tombol Selesaikan
  manual dihapus); Litmas dari pelaksanaan berbukti (v1.47).
  Kiriman status manual yang bertentangan dengan turunan ditolak
  400 di semua endpoint itu.
- **Monitoring Layanan Terpantau**: `GET /api/monitoring` memuat
  `layanan {ringkasan, daftar}` — episode assign nyata (bukan
  riwayat impor: legacy_json/no_register_lama kosong), scope peran
  sama (PK caseload/layanan PK-nya), status turunan per layanan
  (Menunggu pelaksanaan/Berjalan/Selesai) + rincian aktivitas
  (nomor Litmas/deadline, langkah pengawasan x/5, jam kerja sosial,
  SK After Care); kartu "Layanan Terpantau" di menu Monitoring.
  Subjudul menu Litmas menjadi "Daftar Litmas".
- **Bug start simulasi diperbaiki**: `kedalamanTransaksi` (transaksi
  reentrant) kini dideklarasikan sebelum migrasi start jalan,
  sehingga backfill alur migrasi v1.11 tidak lagi gagal
  "Cannot access ... before initialization" pada DB segar simulasi;
  pengingat WA nonaktif tanpa token tetap perilaku wajar.
- Perbaikan verifier independen v1.49: POST manual pendampingan/
  pengawasan ditolak 400 berarahan untuk semua peran (gerbang
  matriks/registrasi tidak lagi menjawab 403 duluan); Kepala tidak
  bisa mencatat langkah/catatan pengawasan (baca-saja, selaras
  pendampingan/kerja sosial); riwayat kedudukan manual berpenanda
  `legacy_json.riwayat_manual` sehingga tidak ikut Layanan
  Terpantau Monitoring, tidak bisa di-Ubah Assign, dan tidak bisa
  diaktifkan jadi layanan berjalan melewati Assign Layanan
  (pengecualian reaktivasi pembimbingan PB/CB/CMB ber-SK sah
  v1.47; penanda riwayat dibersihkan sesudah lolos gerbang SK).
- Uji: `node tools/test-v149.mjs` 55 lulus 0 gagal (start DB segar
  tanpa pesan dilewati/error migrasi, anak Pendampingan Diversi +
  Litmas Diversi sekaligus, assign ulang anti-dobel, jalur manual
  ditolak, Tambah Kedudukan riwayat saja, POST Litmas diarahkan,
  catatan kerja + status turunan tiap layanan, alias lama, ubah
  assign, gerbang PK/Kepala, dashboard salinan DB terintegrasi
  persis acuan). Regresi: v148 82/0, v147 105/0, v131 100/0,
  v145 44/0 — suite lama disesuaikan hanya kunci APP_VERSION dan
  fixture yang superseded v1.49 (kedudukan Litmas PB fixture lewat
  Assign Layanan, riwayat fixture beralasan).

## Definisi v1.50 — Penunjukan PK + Penjamin + Checklist Satu Pintu (APP_VERSION v1.50)
Beres-beres tumpang tindih tahap 2 (audit
`audit-tumpang-tindih-monalisa-2026-12-14.md` temuan 5, 6, 8).
Gerbang v1.47/v1.49 utuh: registrasi/assign/penunjukan hanya
Bagian Registrasi + Admin TU, Kepala baca-saja, layanan satu
pintu Assign Layanan, status turunan. Tanpa backfill data 2026 ke
bawah; dashboard DB terintegrasi acuan tidak berubah (total
9.691, Aktif 1.856, Berakhir 4.155, Belum aktif 1.390, Litmas
saja 2.290; drift ekspirasi harian wajar).

### 1. Penunjukan PK satu pintu (temuan 5)
- PK dipilih SEKALI, hanya di langkah Penunjukan PK & Tugas
  wizard Registrasi. Pilihan PK opsional di Assign Layanan
  dihapus; `pk_id` kiriman Assign Layanan / POST Litmas /
  Ubah Assign diabaikan (episode lahir tanpa PK).
- Satu fungsi penunjukan resmi (`penunjukanPkResmi`) menulis
  konsisten klien (+`tgl_tunjuk_pk`), Litmas, kedudukan, tugas,
  alur, surat tugas/surat perintah DRAFT, dan catatan layanan
  (pendampingan/pengawasan/after care) terkait, lalu membuat
  tugas + draft sprint + pengingat WA satu pesan untuk PK yang
  sama. Surat TERBIT tidak ditulis ulang (bukti historis).
- Penunjukan ulang episode yang sama memakai ulang tugas
  berjalan (alih di tempat, tidak menggandakan tugas).
- Deadline tugas layanan diturunkan dari Litmas terkait
  (mengalahkan isian bebas); deadline Litmas berubah lewat
  Revisi ikut menggerakkan tugas berjalan + surat DRAFT.
- Jalur lama ditolak berarahan, bukan diam-diam ubah `pk_id`:
  PUT `/api/klien/:id/pk` (Tetapkan PK) 400 berarahan wizard
  Penunjukan PK/alih tugas resmi (gerbang Registrasi duluan,
  PK/Kepala tetap 403); tombol UI menjadi "Penunjukan PK"
  membuka wizard. Revisi Data Litmas ganti PK 400 berarahan
  alih tugas resmi; koreksi Admin TU beralasan tercatat
  disinkronkan lewat penunjukan resmi (kunci anev v1.31 utuh).
- Tugas manual tanpa tautan layanan = ad-hoc non-layanan
  (`tugas_pk.sifat_tugas='AD_HOC'`, label "Ad-hoc
  (non-layanan)"): tidak mengubah PK klien/Litmas/kedudukan,
  tidak menerbitkan surat/sprint/WA. Tugas ber-tautan
  litmas/kedudukan/registrasi = Penunjukan PK resmi
  (`sifat_tugas='LAYANAN'`), hanya Bagian Registrasi/Admin TU;
  `LAYANAN` tanpa tautan ditolak 400 berarahan wizard. Baris
  lama tanpa `sifat_tugas` diturunkan dari tautannya.
- Alih tugas resmi satu jalur (wajib alasan, tugas SELESAI
  tidak bisa dialihkan) memperbarui semua salinan termasuk
  kedudukan/surat/catatan; tugas ad-hoc hanya ganti pelaksana
  tugas itu. Istilah seragam "Penunjukan PK" di UI.

### 2. Penjamin satu sumber (temuan 6)
- Tabel `penjamin` (aktif per klien/perkara, riwayat lama
  Tidak Aktif utuh) satu-satunya sumber kebenaran. Migrasi
  idempoten `migrateV150()` menambah `litmas.penjamin_id`,
  `kedudukan_hukum.penjamin_id`, `tugas_pk.sifat_tugas`,
  `registrasi_checklist.registrasi_id` (+ indeks); baris lama
  NULL historis, tanpa backfill massal.
- Assign Layanan / POST Litmas menautkan episode ke penjamin
  terpilih (`penjamin_id` tervalidasi milik klien) atau
  penjamin aktif; isian penjamin bebas kiriman lama menjadi
  baris tabel penjamin Aktif. Salinan `klien.penjamin_*` dan
  `litmas.penjamin_*` berhenti ditulis untuk data baru;
  salinan lama tetap terbaca sebagai arsip (`penjamin_arsip`),
  Profil 360 menurunkan `penjamin_nama/hubungan/hp` dari
  penjamin aktif.
- Cetakan Profil, ringkasan penjamin, sprint, dan pengingat
  membaca penjamin tertaut episode (`penjaminUntukLitmas`),
  salinan lama hanya cadangan arsip terakhir.
- Penjamin aktif berganti (tambah/aktifkan/arsip-pulih):
  tautan episode yang masih berjalan mengikuti penjamin aktif
  baru; episode selesai tertaut tetap menunjuk penjamin
  perkaranya.
- Blok penjamin Revisi Data Litmas jadi pemilih penjamin
  aktif/riwayat klien itu; memilih riwayat menjadikannya
  aktif perkara itu (lama Tidak Aktif). Isian penjamin bebas
  di Revisi ditolak 400 berarahan pemilih. Gerbang UI bagian
  Penjamin Profil disamakan server (Bagian Registrasi/Admin
  TU; Kepala/Kasi baca-saja).

### 3. Checklist + tolak berkas satu jalur Registrasi (temuan 8)
- Checklist verifikasi hanya selama registrasi berjalan dan
  terikat `registrasi_id`; di luar itu 409 berarahan wizard
  Registrasi. Wizard mengirim `registrasi_id`.
- Profil 360 checklist read-only + tautan ke Registrasi
  (registrasi berjalan bila ada, selain itu wizard); tidak ada
  dropdown status/textarea/Tolak Pendaftaran di Profil.
  Gerbang UI sama dengan server.
- Satu status penolakan beralasan: Tolak Berkas di Registrasi
  (`tolakRegistrasiResmi`) menggerakkan registrasi
  DITOLAK + alasan + tanggal + alur, dan menandai klien
  `Ditolak` hanya bila belum pernah registrasi SELESAI lain,
  belum terdaftar pembimbingan, dan belum Selesai — klien lama
  yang perkara barunya ditolak tidak ikut ditandai. POST
  penolakan klien dialihkan ke registrasi berjalan; tanpa
  registrasi berjalan 409 berarahan (tidak ada penolakan
  klien terpisah yang bertengkar).

- Uji: `node tools/test-v150.mjs` 51 lulus 0 gagal, regresi
  v149 56/0, v148 82/0, v147 108/0; dashboard salinan DB
  terintegrasi persis acuan di semua suite. Suite lama
  disesuaikan hanya kunci APP_VERSION dan fixture superseded
  v1.50 (Penunjukan PK resmi sesudah assign/Litmas dibuat).
- Perbaikan verifier independen v1.50 (probe mandiri 42/0 di luar
  suite): `pk_id` kiriman POST `/api/klien` diabaikan (klien/
  kedudukan awal lahir tanpa PK, `tgl_tunjuk_pk` hanya dari
  penunjukan resmi); checklist `registrasi_id` belum terikat klien
  ditolak 409; POST penolakan ber-`registrasi_id` eksplisit hanya
  menolak registrasi berjalan itu (salah sasaran 409, bukan
  menolak registrasi berjalan lain); Revisi `penjamin_id` kosong =
  tidak mengubah tautan (tidak memutus sepihak Litmas/kedudukan);
  Ubah Assign `penjamin_id` klien lain ditolak 400 di depan;
  ganti penjamin aktif tidak menggerakkan kedudukan episode Litmas
  yang Litmas-nya sudah Selesai.

## Definisi v1.51 — Hapus Tolak Berkas + Checklist + Pernyataan Penjamin (APP_VERSION v1.51)
Keputusan Fayhsa 14 Des 2026: "Gak usah ada tolak berkas deh ya,
penolakan diluar sistem aja" + verifikasi dokumen dan pernyataan
penjamin juga tidak usah. Gerbang v1.47/v1.49/v1.50 utuh (registrasi/
assign/penunjukan hanya Bagian Registrasi + Admin TU, Kepala
baca-saja, layanan satu pintu, Penunjukan PK satu pintu, penjamin
satu sumber); dashboard DB terintegrasi acuan tidak berubah.
- **Tolak Berkas dihapus**: tombol/modal di wizard + Detail
  Registrasi + Profil 360, kolom Batas Tolak antrean, dan ringkasan
  penolakan Monitoring dihapus dari UI. `POST /api/klien/:id/penolakan`
  dan `PUT /api/registrasi/:id/tahap` ber-`tahap:'DITOLAK'` ditutup
  400 berarahan "Penolakan berkas dilakukan di luar sistem dan tidak
  dicatat di Monalisa" (gerbang peran tetap: yang tak berwenang 403).
  Status Ditolak juga tidak bisa dibuat baru lewat POST/Perbarui/
  Revisi Litmas. Registrasi DITOLAK + alasan lama tetap terbaca
  historis (label/filter/detail, alasan berlabel riwayat) dan tidak
  berubah oleh permintaan penolakan baru.
- **Checklist verifikasi dokumen dihapus**: isian checklist wizard
  Assign Layanan + fungsi simpan checklist dihapus; Assign Layanan
  isian penyerahannya hanya empat — jenis penyerahan, pemohon,
  tanggal diterima, lokasi serah terima (jenis masuk diturunkan dari
  jenis penyerahan; blok dasar hukum SK/penetapan tetap tampil untuk
  SK PB/Penetapan-Putusan Hakim karena gerbang assign pembimbingan
  v1.47). `POST /api/klien/:id/checklist` ditutup 400 berarahan
  (gerbang Registrasi tetap 403 untuk yang tak berwenang); checklist
  lama hanya tampil sebagai riwayat di Profil 360/Detail Registrasi
  bila barisnya memang ada. Checklist dokumen Izin Luar Negeri dan
  Usulan Pencabutan BUKAN checklist verifikasi registrasi — tetap ada.
- **Pernyataan penjamin dihapus dari UI/alur**: checkbox surat
  pernyataan kesanggupan penjamin di form penjamin dihapus dan tidak
  dikirim; server mengabaikan `surat_pernyataan_kesanggupan`/file
  kiriman pada buat/ubah penjamin dan tidak membuatnya baru lewat
  jalur penjamin bebas/impor. Data lama tetap terbaca berlabel
  riwayat (Profil 360, detail Litmas, cetak) hanya bila memang ada.
  Pernyataan kesanggupan klien/orientasi bukan pernyataan penjamin —
  tidak diubah paket ini.
- Tanpa migrasi/hapus data; kolom lama (`alasan_penolakan`,
  `tgl_penolakan`, `registrasi_checklist`,
  `penjamin.surat_pernyataan_kesanggupan`) tetap ada untuk riwayat.
- Uji: `node tools/test-v151.mjs`; regresi v150/v149/v148/v147
  disesuaikan hanya kunci APP_VERSION dan fixture yang superseded
  v1.51 (tolak/checklist yang kini ditutup).

## Definisi v1.52 — Status Turunan + Wajib Lapor + Sidang Satu Jalur (APP_VERSION v1.52)
Beres-beres tumpang tindih tahap 3 (audit 14 Des 2026 temuan 7, 9,
10). Gerbang v1.47/v1.49/v1.50/v1.51 utuh (registrasi/assign/
penunjukan hanya Bagian Registrasi + Admin TU, Kepala baca-saja,
layanan satu pintu, Penunjukan PK satu pintu, penjamin satu sumber,
Tolak Berkas/checklist verifikasi/pernyataan penjamin tetap
dihapus); dashboard DB terintegrasi acuan tidak berubah; data 2026
ke bawah tidak ditandai/backfill massal.
- **Status turunan aktivitas**: cermin status berhenti ditulis —
  `klien.status` hanya penanda terminal pengakhiran manusia,
  tahap kedudukan/registrasi/alur proyeksi turunan saat dibaca
  (kolom lama tidak dihapus), status sidang turunan keputusan
  peserta. Satu pemilik kebenaran: kedudukan untuk keaktifan,
  finalisasi per peserta untuk terkirim Srikandi, aktivitas
  berbukti untuk Litmas/tugas. Label keaktifan seragam empat:
  **Sedang Dibimbing / Belum Dibimbing / Berakhir / Litmas Saja**
  (badge, filter, daftar klien, peta, laporan). "Selesai" selalu
  berobjek (Litmas Selesai, Tugas Selesai, Sidang Selesai, Alur
  Selesai, Registrasi Selesai, Finalisasi Selesai, Pembimbingan
  Berakhir). Tugas Selesai Litmas = Litmas Selesai dan sebaliknya,
  aturan v1.47 tidak dilemahkan: wajib bukti surat tugas
  bertanda tangan/foto bukti/sprint bertandatangan. Ubah status
  manual ditutup/diarahkan aktivitas; koreksi Admin TU/penutupan
  kedudukan wajib alasan tercatat.
- **Wajib lapor satu daftar**: turunan bulanan berjangkar
  `tgl_mulai` tampil di satu daftar **Jadwal Pembimbingan**
  (Pembimbingan + Profil + Beranda) bersama jadwal manual, tanpa
  dobel klien+bulan. Satu definisi "berikutnya" = tanggal turunan
  pertama yang belum tercatat hasilnya (definisi manual terakhir
  + 1 bulan dihapus, termasuk fallback Agenda). Hasil turunan
  dicatat Hadir/Tidak Hadir tertaut tanggal turunannya
  (`jadwal.tanggal_wajib_lapor_turunan`); membuat jadwal manual
  dobel bulan yang sama ditolak berarahan catat hasil. Riwayat
  kehadiran manual lama dipertahankan apa adanya.
- **Sidang TPP satu jalur**: peserta Litmas hanya dari Antrean
  Sidang TPP resmi ber-anev (lolos anev wajib; bingkai 2027:
  Litmas noreg <=2026 dianggap lulus turunan, tidak diproyeksikan
  massal ke antrean). Buat Sidang manual hanya **Sidang Gabungan /
  Sidang Izin / Sidang Pencabutan** berlabel itu
  (`sidang_tpp.jenis_sidang`); Ajukan Klien memilih dari antrean.
  Peserta dobel ditolak. Status sidang turunan keputusan peserta,
  tidak diubah manual siapa pun. Keputusan tetap gerbang v1.47
  (Kepala/Kasi/Kasubsi Bimkemas/OPERATOR_TPP, PK ditolak termasuk
  PK penulis). **Finalisasi per peserta**: satu surat
  (`finalisasi_laporan`) memuat banyak peserta eksplisit
  (`finalisasi_peserta`); peserta yang tidak dipilih tidak ikut
  dianggap terkirim; peserta susulan masuk surat yang sama,
  nomor surat tidak digandakan.
- Migrasi idempoten `migrateV152`: kolom `sidang_tpp.jenis_sidang`,
  `jadwal.tanggal_wajib_lapor_turunan`, tabel `finalisasi_peserta`
  + indeks. Baris lama NULL historis; surat lama tanpa peserta
  eksplisit tetap terbaca sebagai finalisasi peserta pertamanya.
- Uji: `node tools/test-v152.mjs`; regresi v151..v147 disesuaikan
  hanya kunci APP_VERSION dan fixture yang superseded v1.52
  (sidang manual bebas, ubah status sidang manual, tutup kedudukan
  tanpa alasan, tugas Litmas selesai tanpa bukti).
- Perbaikan verifier independen v1.52 (probe mandiri 96/0 di luar
  suite): label keaktifan tidak menimpa status lain — status user
  tetap "Aktif" dan filter Pengawasan tetap nilai "Aktif" (status
  tersimpan pengawasan); nomor surat keluar finalisasi yang sudah
  tercatat terkirim untuk peserta sebelumnya tidak ditimpa kiriman
  peserta susulan bernomor lain (400; koreksi hanya Admin TU
  beralasan tercatat).

## Definisi v1.53 — Sprint/WA/Dokumen Satu Jalur + Referensi Bersih (APP_VERSION v1.53)

Beres-beres tumpang tindih tahap 4 (audit 14 Des 2026 temuan 11–14) +
keluhan scroll Fayhsa 14 Des 2026 17:36 WIB. Tanpa backfill massal
data 2026 ke bawah; pembersihan baris lama hanya lewat migrasi
idempoten saat start.

1. **Sprint satu jalur.** Draft Google Docs jalur utama Surat
   Perintah (Sprint); halaman sprint lokal selalu berlabel
   "Sprint Lokal (Cadangan)". Input tautan sprint manual di wizard
   Assign Layanan, Ubah Assign, dan Revisi Litmas dihapus; server
   menolak `sprint_url` manual baru/berubah (400 berarahan jalur
   resmi), tautan lama tersimpan tetap terbaca historis dan tetap
   ikut fallback pesan WA lama; kiriman form yang sama persis dengan
   tautan lama diteruskan agar form lama tidak pecah. Satu
   penunjukan = satu dokumen tugas resmi: penunjukan Litmas
   dokumennya Surat Perintah (Sprint) dan Surat Tugas ST tidak
   diterbitkan dobel; layanan non-Litmas tetap Surat Tugas ST; ST
   lama tetap terbaca sebagai riwayat. Tahap alur SURAT_TUGAS untuk
   Litmas ditandai keberadaan sprint (cermin JS + SQL).
2. **Pengingat WA satu pintu.** Satu fungsi kirim
   (`kirimDanCatatPengingat`), satu log `pengingat_log`; kirim ulang
   menambah baris percobaan baru (`kirim_ulang_dari_id`), riwayat
   lama tidak ditimpa. Pesan uji Admin TU lewat inti yang sama.
   **Token Fonnte hanya ada di Monalisa** — backend Google Apps
   Script tidak bisa dan tidak boleh mengirim WA kedua: server tidak
   mengirim nomor HP PK ke backend, payload selalu `no_hp_pk:''`
   dan `kirim_wa:false`. Pengingat hanya saat penunjukan PK
   (+alih tugas resmi) dan sapu deadline yang sudah ada, bukan saat
   assign layanan.
3. **Dokumen/bukti satu pintu.** Satu fungsi simpan dokumen untuk
   Profil 360, Perbarui Litmas, finalisasi Srikandi, scan TTD
   sprint, draft sprint, dan bukti pelaksanaan layanan. Jenis
   dokumen dari daftar referensi tertutup (umum: Surat Permintaan
   Litmas, Putusan Pengadilan, KTP, Surat Penjamin, Foto Klien
   (3 posisi), Sidik Jari (Daktiloskopi), Dokumen Penerimaan Klien,
   Dokumen Lain; jalur khusus hanya lahir dari jalurnya). Jenis
   teks bebas ditolak; jenis jalur khusus lewat dokumen umum
   ditolak berarahan. Hapus dokumen mengecek rujukan (bukti
   pelaksanaan, finalisasi, dasar hukum registrasi, TTD sprint,
   log integrasi sprint, bukti Litmas): dokumen yang dirujuk tidak
   bisa dihapus (409 menyebut rujukannya), untuk peran mana pun.
4. **Referensi bersih.** Tindak pidana satu tabel satu endpoint:
   `ref_tindak_pidana` lewat `/api/ref/tindak-pidana`; endpoint
   generik lama `/api/ref/tindak_pidana` ditutup berarahan dan tab
   dropdown lama dihapus; tabel nama lama dibekukan baca-saja untuk
   riwayat dan resolusi tidak lagi membuat baris nama baru di sana;
   pembaca perkara mengutamakan referensi pasal. **Pasal 114
   UU No. 35 Tahun 2009 hanya Narkotika**: migrasi idempoten
   `migrateV153` menonaktifkan baris 114/UU 35/2009 bukan Narkotika
   dan duplikatnya, memindah klien/Litmas tertaut ke baris Narkotika
   kanonis, meluruskan kategori teks Pemalsuan/Penipuan/Kesusilaan/
   Mata Uang dan tautan nama lama yang salah; guard POST/PUT
   menolak baris 114 UU 35/2009 bukan Narkotika; form tidak
   menawarkan baris NONAKTIF. Jenis Litmas satu tabel referensi
   resmi `jenis_litmas` (kode/nama/hari kerja/tahap/kategori,
   tab Jenis Litmas) — daftar layanan Litmas wizard dibaca dari
   referensi itu dengan fallback daftar baku bila tabel kosong;
   `ref_jenis_litmas` dibekukan baca-saja sebagai riwayat kode
   register lama (tulis ditutup berarahan).
5. **Scroll navigasi.** Navigasi `show()` ke menu baru scroll ke
   atas seketika (instant, menimpa `scroll-behavior:smooth` yang
   membuat scroll lama kalah oleh render async); kembali dari
   detail ke daftar memulihkan posisi scroll daftar itu. Berlaku
   semua menu/navigasi dalam aplikasi, bukan hanya klik sidebar.

- Perbaikan verifier independen v1.53 (probe mandiri di luar
  suite): hapus dokumen mengikuti gerbang unggah (Kepala/Kasi/
  Kasubsi lain tidak bisa menghapus dokumen tak-dirujuk);
  normalisasi ejaan "Pasal 114"/"114 ayat …" di guard referensi +
  migrasi supaya baris 114 UU 35/2009 bukan Narkotika tidak lolos
  lewat ejaan; pulihkan scroll daftar mengulang sampai 3 detik
  untuk render async lambat di HP.

Gerbang peran v1.47–v1.52 utuh. Bukti: `tools/test-v153.mjs`
44 lulus 0 gagal + regresi v147 108, v148 81, v149 56, v150 51,
v151 41, v152 69 — semua 0 gagal; dashboard salinan DB
terintegrasi tidak berubah (total 9.691, Sedang Dibimbing 1.856,
Berakhir 4.155, Belum Dibimbing 1.390, Litmas Saja 2.290).

## Definisi v1.54 — Kamus Istilah + Sisa Tumpang Tindih (APP_VERSION v1.54)

Beres-beres tumpang tindih tahap akhir (audit 14 Des 2026 temuan
15–18). Gerbang v1.47–v1.53 utuh (Kepala baca-saja, registrasi/
assign/penunjukan hanya Bagian Registrasi dan Admin TU, Tolak
Berkas/checklist verifikasi/pernyataan penjamin tetap tertutup,
status turunan, layanan satu pintu, penunjukan satu pintu);
dashboard DB terintegrasi acuan tidak berubah; tanpa detail
internal di teks yang terlihat pengguna.

1. **Kamus istilah tunggal** diterapkan sekaligus ke menu, judul
   halaman, tombol, badge, filter, laporan, dan cetak — hanya
   label tampil + pesan, nilai/kode tersimpan tidak diubah.
   Nama menu = judul halaman (Daftar Klien, Pendampingan Anak,
   Anev — Pemeriksaan Litmas, Kelompok Layanan Bimbingan
   Integrasi, Fase Pembimbingan & Penilaian Ulang, Admin Fonnte
   & Draft Sprint, Referensi, Monitoring, Litmas, Sidang TPP,
   Pembimbingan). Kata kerja seragam: **Tambah / Ubah / Catat
   Pelaksanaan / Akhiri Kedudukan** (Perbarui Litmas menjadi
   Catat Pelaksanaan Litmas, Revisi Data menjadi Ubah Data
   Litmas, Buat menjadi Tambah, Tutup Kedudukan menjadi Akhiri
   Kedudukan, Hentikan menjadi Akhiri Pengawasan). **Layanan**
   yang di-assign, **Program** PB/CB/CMB, **Kedudukan Hukum**
   adalah riwayatnya, **Tahap** hanya Pra-Ajudikasi/Ajudikasi/
   Pasca-Ajudikasi (langkah registrasi dan fase pembimbingan
   memakai namanya sendiri). **Registrasi / Nomor Registrasi /
   Nomor Permintaan Litmas / Buku Registrasi** seragam (tidak ada
   Pendaftaran/Register campur). **Pengiriman Srikandi** dengan
   tombol **Catat Sudah Dikirim via Srikandi** (Monalisa hanya
   mencatat). Hasil anev **Layak Sidang / Perlu Perbaikan
   Litmas**. **Jabatan Struktural** beda dari **Jenjang PK**,
   **Seksi** ditulis lengkap, **Unit Kerja** beda dari Bagian
   Registrasi sebagai unit kewenangan, **Hak Akses** (matriks
   menu per peran) beda tegas dari **Fungsi Tugas** (tugas
   tambahan per user), kewenangan disebut persis "Bagian
   Registrasi dan Admin TU". **Tenggat / Beban Kasus /
   Kunjungan Rumah / Antrean** menggantikan Deadline/Caseload/
   Home Visit/Queue (nilai jadwal tersimpan tidak diubah, hanya
   label tampilnya). Label cetak menyebut cakupan (Cetak Laporan
   Klien Ini, Cetak Laporan Bulanan (Semua Klien), Cetak Surat
   Pernyataan Kesanggupan Klien Ini satu nama). **Profil Klien
   360** satu nama.
2. **Tugas vs alur vs kedudukan satu episode layanan** (temuan
   15): kedudukan = episode layanan, tugas = pekerjaan di
   dalamnya, alur = proyeksi turunan episode saat dibaca
   (tahapAlurTurunan/statusAlurTurunan + cermin SQL-nya).
   Handler berhenti menulis tahap/status/tautan alur manual:
   satu-satunya penulis baris/tautan alur adalah
   pastikanAlurEpisode/tautkanAlurEpisode (ubah tautan hanya
   Ubah Assign beralasan), episode sama tidak digandakan, baris
   baru lahir dengan tahap/status hasil turunan fakta. Kolom
   lama tidak dihapus; pembaca massal (Monitoring/dashboard/
   antrean) menyaring status turunan, bukan kolom tersimpan.
   Hitungan Monitoring dibandingkan sebelum/sesudah pada
   salinan DB terintegrasi.
3. **Klien lahir satu jalur atomik** (temuan 16): satu fungsi
   internal `buatKlienInternal` dipakai wizard Registrasi,
   POST /api/klien, endpoint wizard atomik, dan Data Perlu
   Perbaikan (historis dipertahankan); impor CSV tetap jalurnya
   sendiri. Wizard satu transaksi idempoten per registrasi:
   `POST /api/registrasi/wizard-atomik` (registrasi + klien +
   penjamin + Assign Layanan + Penunjukan PK + Registrasi
   Selesai dalam satu transaksi, kunci_idempoten migrasi
   v1.54; gagal tengah rollback penuh, diulang hasil sama
   tanpa dobel) dan langkah wizard existing idempoten per
   registrasi (klien lahir terikat registrasi atomik, assign
   transaksional idempoten episode sama, penjamin aktif sama
   tidak digandakan, penutup wizard
   `POST /api/registrasi/:id/selesaikan-wizard` atomik
   idempoten). Nomor registrasi satu penerbit atomik
   (terbitkanNomorRegisterResmi) aturan sama semua jalur baru;
   nomor lama alias baca-saja tidak ditulis ulang.
4. **Sisa kecil** (temuan 18): form tambah/ubah user satu modal
   yang sama (field + simpan satu sumber); pengakhiran satu
   nama satu pintu — **Akhiri Pembimbingan** untuk pembimbingan,
   **Akhiri Kedudukan** khusus riwayat kedudukan; field
   penggalian yang dulu dibuang diam-diam dihapus dari form
   Ubah Data Litmas (penggalian dicatat lewat Catat Pelaksanaan
   Litmas); layanan Litmas tidak lagi minta Jenis Litmas dua
   tingkat — jenis Litmas diturunkan dari nama layanan dan
   kiriman yang tidak selaras ditolak berarahan.

- Uji: `node tools/test-v154.mjs`; regresi v147–v153 disesuaikan
  hanya kunci APP_VERSION dan label kamus yang superseded v1.54.

## Definisi v1.55 — Dropdown Seragam + Mandatory Seragam + Field CSV + Field Otomatis (APP_VERSION v1.55)

Keputusan Fayhsa 14 Des 2026 21:03–21:11 WIB, satu paket:
(1) tampilan semua dropdown disamakan; (2) mandatory field
disamakan dan KITA yang menentukan field wajib per form
(berdasarkan dampak ke aktivitas/status turunan/laporan),
ditegakkan di tampilan DAN server untuk data baru; (3) field form
per layanan diaudit terhadap CSV Litmas + CSV klien (patokan
utama) + matriks layanan — kolom CSV yang belum ada di form
ditambah (field + simpan + tampil Profil Klien 360), field form
yang tidak ada di CSV dipertanyakan, tidak dihapus sepihak;
(4) database disesuaikan CSV: kolom yang belum ada ditambah
migrasi idempoten + db/schema.sql, kolom baru NULL historis, data
lama tidak dihapus/ditulis ulang massal; (5) field yang bisa
otomatis dibuat auto (tampil read-only/terisi sendiri), yang
sumbernya surat tetap manual (tahapan usulan/2-3 masa pidana).
Gerbang v1.47–v1.54 utuh; tanpa detail internal di teks terlihat
pengguna.

1. **Audit varian** (public/app.js + public/style.css +
   public/index.html): select biasa (129 titik, panah bawaan peramban,
   radius 6), dropdown bisa-diketik (panah gambar sendiri, hover
   #F6F9FC), picker klien/Litmas (hover saran #FBF3D9, tombol Cari
   pill tidak sejajar kontrol), isian saran datalist (tanpa penanda
   panah), dropdown badge user (jarak 8px, bayangan + padding item
   beda, panah teks ▾, fokus outline beda), filter toolbar (select
   toolbar/referensi lebar beda, checkbox filter radius 8 vs 10 +
   latar beda, tombol Filter lanjutan pill berpanah teks ▾/▴).
   Tidak ada mode gelap di aplikasi.
2. **Satu gaya dasar bersama**: token `--dd-*` di `:root`
   public/style.css (tinggi 42px, radius kontrol 10px, garis
   #CBD5E1, panah chevron navy yang sama, fokus garis navy + ring
   emas, daftar radius 12px + bayangan yang sama, item radius 8px
   padding 9px 10px huruf 14px, hover/aktif #FBF3D9, terpilih tebal
   navy + garis emas kiri) + kelas bersama `dd-kontrol`/`dd-list`/
   `dd-item`/`dd-kosong`/`dd-panah`/`dd-wrap` di markup komponen
   (bisa-diketik, picker klien/Litmas, badge user, tombol Filter
   lanjutan); selektor elemen menjangkau semua select biasa dan
   isian saran `input[list]` di form mana pun (termasuk picker
   PK/penjamin yang berupa select). Kontrol form lain (teks, cari,
   tanggal) ikut tinggi+radius yang sama supaya sejajar dalam satu
   baris form/toolbar. Panah teks ▾/▴ diganti panah bersama yang
   berputar mengikuti `aria-expanded`. Skema terang dikunci
   (`color-scheme:light`) supaya daftar bawaan peramban (select,
   datalist) ikut terang dan seragam. Daftar opsi bawaan peramban
   untuk select/datalist tidak bisa digaya dari CSS — yang disamakan
   adalah kontrolnya; daftar buatan aplikasi (bisa-diketik, saran
   klien, badge user) satu kotak + satu item yang sama persis.
3. **Responsif HP** (≤640px): tinggi kontrol 44px, huruf kontrol
   16px (tidak zoom saat fokus), daftar opsi menempel di bawah
   kontrolnya (kiri-kanan mengikuti kontrol, tidak melebihi layar,
   tinggi maks min(264px, 55dvh), gulir di dalam daftar), wadah yang
   membuka daftar diangkat di atas kartu sesudahnya (pola v1.48,
   kini juga modal + toolbar referensi), badge user tidak melebihi
   lebar layar. Cetak tetap tabel/dokumen saja (semua daftar
   dropdown disembunyikan saat cetak).
4. **Mandatory seragam**: satu tanda bintang `.req`, satu legenda
   "* wajib diisi" per form/modal/wizard, satu validator sebelum
   simpan (highlight `.invalid` + pesan `.field-err` per field +
   toast seragam "<Label> wajib diisi/dipilih." + fokus field
   pertama) berlaku wizard registrasi, semua modal, form menu,
   login, ganti password. Scope validator anti-salah-blokir:
   tombol Lanjut wizard yang langkahnya punya tombol simpan
   sendiri (Penjamin/Assign) tidak memvalidasi form berikutnya;
   field tersembunyi/disabled dilewati; kewajiban kondisional
   "(wajib bila …)" tanpa bintang mutlak. Server menolak data
   baru yang kosong field wajibnya dengan 400 pesan seragam
   "Isian wajib belum lengkap: …" + `wajib_kurang`; data
   lama/impor tidak ditolak retroaktif (ubah data hanya dilarang
   mengosongkan field inti yang sudah tercatat). Daftar mandatory
   per form dilaporkan ke Fayhsa untuk dikoreksi.
5. **Field CSV**: form Litmas disamakan kolom CSV Litmas, form
   klien/pembimbingan kolom CSV klien. Kolom baru — litmas:
   no_surat_masuk, tgl_registrasi, no_surat_permintaan,
   no_surat_pelimpahan, tgl_surat_pelimpahan, uu, perkara_utama;
   klien: no_register_lapas_rutan, uu, perkara_utama, denda,
   subsider_pidana, uang_pengganti, subsider_uang_pengganti,
   remisi_bulan, remisi_hari, status_perkara_tambahan,
   perkara_tambahan_1/2 + no/tgl putusan, vonis, denda, subsider,
   uang pengganti, subsider uang pengganti per perkara tambahan;
   registrasi: no_surat_masuk, tgl_surat_masuk. Usia/tahun/
   kategori usia turunan (tidak disimpan); Awal/Akhir Bimbingan
   duplikat CSV tidak ditambah. Field tampil di Profil Klien 360.
6. **Field otomatis** tampil read-only/terisi sendiri: nomor
   registrasi klien + nomor register Litmas, tenggat Litmas dari
   hari kerja (libur SKB) berjangkar tanggal diterima penyerahan,
   umur dari tanggal lahir (klien + penjamin), kategori
   Anak/Dewasa mengikuti umur, kecamatan/kota/provinsi dari
   kelurahan, tindak pidana + kategori dari pasal, status/alur/
   tahap turunan, tanggal tahapan penerimaan tercatat otomatis,
   tanggal mulai assign (kosong = hari assign), wajib lapor
   turunan, nomor surat tugas/sprint. Manual dari surat: tahapan
   usulan penahanan/1-3/1-2/2-3/ekspirasi, nomor/tanggal surat
   pemohon/pelimpahan, dasar hukum SK/penetapan.
7. **Pengawasan form tersendiri** (keputusan Fayhsa 14 Des 2026
   21:32 WIB): tidak digabung Assign Layanan — wizard tidak lagi
   menawarkan Pidana Pengawasan dan assign Pengawasan ditolak
   berarahan ke menu Pengawasan. Menu/form Pengawasan mandiri:
   klien terdaftar + program yang diawasi (PB/CB/CMB/Diversi/
   Asimilasi/Pidana Pengawasan/Kerja Sosial/After Care/Lainnya) +
   jenis pengawasan + PK pengawas + periode mulai–akhir + hasil
   pengawasan (kolom pengawasan.program + pengawasan.tgl_akhir,
   migrasi idempoten). Laporan pengawasan tersendiri di Laporan &
   Statistik (ringkasan per program/jenis/status + tabel + cetak;
   cetak per pengawasan tetap ada). Tetap terpantau Monitoring
   (pengawasan tanpa kedudukan assign ikut daftar layanan) dan
   status turunan 5 langkah. Data pengawasan lama tetap terbaca.
   Pencatatan oleh PK pengawas/Bagian Registrasi/Kasubsi
   Bimbingan Klien/Admin TU; Kepala baca-saja.
8. `APP_VERSION` v1.54 → v1.55, satu sumber di public/app.js.
9. **Efek tampilan pantas kantor** (tambahan Fayhsa 14 Des 2026
   malam, dari video @galat.code): loading logo Monalisa di
   skeleton menu — mark segi enam denyut/putar halus + cincin
   progress berputar + bilah progress (CSS transform/opacity saja,
   logo berkas sama dengan sidebar/login); angka dashboard
   count-up sekali saja per elemen saat tampil (format ribuan
   id-ID); kartu angka/hero dashboard hover lift halus
   (translateY -2px, hanya perangkat hover mouse/trackpad);
   logo login + loading logo diberi particle portrait (usul
   Fayhsa particle portrait/dither explosion — disepakati
   particle portrait): maks 220 partikel berkumpul membentuk
   mark Monalisa ±900ms di atas logo biasa, sampling logo di
   kanvas kecil 56x56, DPR maks 1,5, berhenti total + canvas
   dibuang sesudahnya, fallback logo biasa bila sampling/canvas
   gagal, tidak menahan loading/login nyata.
   `prefers-reduced-motion` mematikan animasi loading/hover dan
   count-up langsung angka akhir. Tanpa ubah fungsi/data; cetak
   menyembunyikan panel loading.
- Uji: `node tools/test-v155.mjs` (dropdown bersama, mandatory
  UI + server 400 seragam, kolom CSV tersimpan/terbaca, field
  auto, data lama tidak retroaktif, efek tampilan); regresi
  v147–v154.

## Definisi v1.56 — Monitoring Sinkron Tugas + Data Perbaikan Berperan + Form Identitas Bapas (APP_VERSION v1.56)

Keputusan Fayhsa 14 Des 2026 21:59 WIB + tambahan malam yang sama.
Gerbang v1.47–v1.55 utuh (Kepala baca-saja; registrasi/assign/
penunjukan hanya Bagian Registrasi dan Admin TU; layanan satu
pintu kecuali Pengawasan form tersendiri; status turunan; Tolak
Berkas/checklist/pernyataan penjamin tertutup; kamus v1.54;
mandatory v1.55); dashboard DB terintegrasi acuan tidak berubah
(total 9.691, Sedang Dibimbing 1.856, Berakhir 4.155, Belum
Dibimbing 1.390, Litmas Saja 2.290); tanpa detail internal di
teks terlihat pengguna.

1. **Data Perlu Perbaikan berperan.** Kategori PK kosong +
   kartu/notice "PK kosong (data impor)" + statistik Klien/Litmas
   tanpa PK di Beranda + filter PK kosong Daftar Klien/Litmas
   hanya untuk peran berwenang menindaklanjuti penunjukan PK:
   Admin TU, Bagian Registrasi (Kasubsi Registrasi + pemegang
   fungsi Operator Registrasi), pejabat Kepala/Kasi/Kasubsi lain
   sesuai matriks existing (Kepala tetap baca-saja). Ditegakkan
   server (`bolehLihatPkKosong`): API kategori PK biasa tidak
   memuat PK_KOSONG, daftar PK_KOSONG 403, `pk_kosong` ringkasan
   dan `pkKosong` dashboard null — bukan hanya disembunyikan UI.
   PK biasa hanya kategori beban kasusnya sendiri yang bisa ia
   kerjakan (ekspirasi/penjamin/kecamatan/tanggal lahir kosong,
   scope caseload v1.45/v1.26 utuh).
2. **Monitoring sinkron tugas terdaftar.** Pipeline per tahap,
   selesai bulan ini, beban per PK (alur aktif/menunggu sidang/
   selesai/Litmas tenggat-lewat), alur butuh perhatian (juga
   Beranda/Agenda), Daftar Alur Kasus Monitoring
   (`/api/alur?terdaftar=1`), Antrean Sidang TPP, dan kartu
   menunggu jadwal Beranda hanya menghitung episode layanan
   yang benar-benar ter-assign DAN punya tugas/penunjukan nyata
   (`alurBertugasTerdaftarSQL`: tugas_pk tertaut alur/kedudukan/
   Litmas episode itu; tugas ad-hoc non-layanan tidak membuat
   alur tampil). Layanan Terpantau sama: episode bertugas
   tertaut, kecuali Pengawasan form tersendiri ber-PK pengawas
   (penunjukan nyata v1.55) tetap terpantau. Assign yang belum
   ditunjuk PK-nya belum masuk Monitoring. Proyeksi massal data
   historis impor tidak lagi membanjiri Monitoring; data
   historis tetap tampil di menu Litmas/Daftar Klien/Profil
   Klien 360 dan angka dashboard acuan tidak berubah. Tahap
   pipeline tetap tahap turunan existing (Usulan Masuk s.d.
   Pengiriman Srikandi, Alur Selesai terpisah bulan ini), kini
   hanya atas episode bertugas; PK hanya beban kasusnya.
   DB terintegrasi acuan (0 tugas): pipeline 10.865 → 0,
   beban PK aktif 9.476 → 0, Layanan Terpantau 0 → 0.
3. **Form penjamin identitas saja.** Tidak ada field permohonan/
   surat kesiapan penjamin di wizard/modal penjamin (sudah
   bersih sejak v1.51; v1.56 menegaskan): server mengabaikan
   kiriman field itu (`bersihkanPayloadPenjamin`) dan tidak
   menulis kolom surat pernyataan untuk data baru di semua
   jalur (tambah/ubah penjamin, penjamin bebas Litmas, impor);
   mandatory tetap nama + hubungan; data lama terbaca riwayat.
4. **Audit field luar-Bapas.** Field urusan instansi lain yang
   bukan kebutuhan kerja Bapas dihapus dari form Data Klien
   wizard dan tidak ditulis server untuk data baru
   (`FIELD_KLIEN_DILUAR_BAPAS_V156`, jalur historis/impor tetap
   riwayat): no laporan polisi (kepolisian), instansi penahan
   (penahanan; asal UPT pemohon tetap), nomor register
   Lapas/Rutan (register internal Lapas/Rutan), remisi
   bulan/hari (administrasi Lapas; Bapas memakai tanggal
   tahapan/ekspirasi), nomor+tanggal surat eksekusi
   (kejaksaan), denda/subsider/uang pengganti/subsider uang
   pengganti + rincian finansial/putusan/vonis perkara
   tambahan 1–2 (finansial putusan), identitas aparat/tuntutan/
   barang bukti (penyidik/penuntut). Pendampingan: nama
   penyidik/jaksa/hakim + file penetapan tidak ditulis data
   baru. Yang DIPERTAHANKAN meski dari instansi lain karena
   rujukan kerja Bapas: pemohon + nomor/tanggal surat masuk/
   permintaan/pelimpahan, dasar hukum SK/penetapan/putusan,
   pasal/tindak pidana/UU/perkara utama, vonis/lama pidana +
   nomor/tanggal putusan (masa pidana & dasar Litmas), tanggal
   tahapan usulan ditahan/1-3/1-2/2-3/ekspirasi, asal UPT,
   nama+status perkara tambahan (risiko/residivis), penjamin
   identitas, asal permintaan + nomor SK/penetapan
   pendampingan, Bapas asal/tujuan antar-Bapas, kelengkapan
   berkas + penilaian mutu Litmas. Form Assign Layanan,
   Litmas, Pengawasan tidak ada yang dihapus — isinya kerja
   Bapas/rujukan di atas. Data lama semua field terhapus tetap
   terbaca riwayat (Profil Klien 360 berlabel riwayat bila
   memang ada); kolom tidak dihapus, tanpa migrasi.
5. `APP_VERSION` v1.55 → v1.56, satu sumber di public/app.js.
- Uji: `node tools/test-v156.mjs`; regresi v147–v155 disesuaikan
  hanya kunci APP_VERSION dan fixture yang superseded v1.56
  (kategori PK kosong untuk PK, layanan Monitoring belum
  bertugas, field CSV luar-Bapas di form klien).

## Definisi v1.57 — Field Perkara Dipakai (APP_VERSION v1.57)

Koreksi Fayhsa 14 Des 2026 22:28 WIB atas v1.56: nomor register
Lapas/Rutan DIPAKAI, denda/subsider DIPAKAI, rincian perkara
tambahan DIPAKAI kalau lebih dari satu perkara. Gerbang
v1.47–v1.56 utuh; dashboard DB terintegrasi acuan tidak berubah
(total 9.691, Sedang Dibimbing 1.856, Berakhir 4.155, Belum
Dibimbing 1.390, Litmas Saja 2.290); tanpa detail internal di
teks terlihat pengguna; tanpa migrasi (kolom v1.55 sudah ada).

1. **Tiga kelompok field kembali** ke form Data Klien/perkara
   wizard registrasi, simpan server, dan tampil Profil Klien 360
   (+ cetak laporan bila terisi): (a) `no_register_lapas_rutan`;
   (b) `denda`, `subsider_pidana`, `uang_pengganti`,
   `subsider_uang_pengganti`; (c) rincian perkara tambahan 1–2
   (nomor/tanggal putusan, vonis, denda, subsider, uang
   pengganti, subsider uang pengganti per perkara) melengkapi
   status + nama perkara tambahan yang sudah dipertahankan
   v1.56. Server: ketiga kelompok keluar dari daftar strip
   (`FIELD_KLIEN_DILUAR_BAPAS_V157`); POST /api/klien dan wizard
   atomik menyimpan lewat `buatKlienInternal` yang sama.
2. **Perkara tambahan kondisional**: di wizard rincian tampil di
   blok "Perkara lain" yang hanya terbuka bila dicentang
   (perkara lebih dari satu); di modal Ubah Data Perkara blok
   rincian tampil bila centang "Ada perkara tambahan" dipilih
   atau data tambahan sudah terisi. Form perkara tunggal tidak
   dibanjiri field tambahan. Semua field opsional (bukan
   mandatory v1.55).
3. **Modal Ubah Data Perkara** baru di Profil Klien 360 (tombol
   di bagian Perkara, hanya Bagian Registrasi/Admin TU) +
   `PUT /api/klien/:id/perkara` bergerbang sama: hanya field
   perkara kelompok di atas + status/nama perkara tambahan
   (`FIELD_PERKARA_KLIEN_V157`); kunci tak dikirim tidak diubah,
   nilai kosong mengosongkan, field lain diabaikan, klien
   terarsip ditolak 409, perubahan tercatat aktivitas. Sebelum
   v1.57 tidak ada modal/PUT ubah data klien umum.
4. **Field luar-Bapas lain tetap hilang** untuk data baru (form
   + strip server): no laporan polisi, instansi penahan, remisi
   bulan/hari, nomor+tanggal surat eksekusi, identitas
   aparat/tuntutan/barang bukti; pendampingan nama
   penyidik/jaksa/hakim + file penetapan tetap tidak ditulis.
   Data lama semua field tetap terbaca riwayat; kolom tidak
   dihapus.
5. **Kepanjangan resmi** (koreksi Fayhsa 14 Des 2026 22:33 WIB):
   MONALISA = Monitoring Evaluasi Kinerja Pelayanan Publik
   Bapas Jakarta Barat — disamakan persis di subtitle login +
   ganti password, footer, dan baris cetak dokumen (nama
   instansi mengikuti konfigurasi instansi, bawaan persis
   "Bapas Jakarta Barat"); tidak ada menu Tentang dan tidak
   ada varian kepanjangan lama di aplikasi. Subtitle lama
   "Sistem Pembimbingan Klien Pemasyarakatan" diganti.
6. `APP_VERSION` v1.56 → v1.57, satu sumber di public/app.js.
- Uji: `node tools/test-v157.mjs`; regresi v147–v156 disesuaikan
  hanya kunci APP_VERSION dan fixture yang superseded v1.57
  (field perkara dipakai kembali di form/simpan).

## Definisi v1.58 — Monitoring Satu Episode (APP_VERSION v1.58)

Bug screenshot Fayhsa 14 Des 2026 23:01 WIB: satu tugas Litmas PB
klien Ajeng, tapi Beban per PK "Alur Aktif" = 2 dan Daftar Alur
Kasus 2 baris (usulan Litmas tahap Assign Layanan ber-surat tugas
+ usulan PB tahap Pelaksanaan PK ber-sprint), Layanan Terpantau
benar 1. Gerbang v1.47–v1.57 utuh; dashboard keaktifan tidak
berubah; tanpa detail internal di teks terlihat pengguna; baris
data lama tidak dihapus/ditulis ulang massal.

1. **Satu episode layanan bertugas = satu wakil alur.**
   Episode yang sama bisa terwakili dua baris `alur_kasus`
   (registrasi + kedudukan/Litmas). Proyeksi/hitungan memilih
   satu wakil (`alurWakilEpisodeSQL`/`episodeSamaAlurSQL`):
   tahap aktivitas terjauh (Pelaksanaan PK mengalahkan Assign
   Layanan), lalu tautan terlengkap (Litmas > kedudukan >
   registrasi), lalu baris terbaru. Kunci episode sama:
   kedudukan/Litmas yang sama, baris registrasi tanpa Litmas
   sendiri yang registrasinya sudah punya kedudukan/Litmas
   bertugas, atau jembatan tugas tertaut / `registrasi.kedudukan_id`.
   Multi-layanan klien yang sama (kedudukan/Litmas berbeda, mis.
   Pendampingan Diversi + Litmas Diversi) tetap dua episode.
2. **Konsisten di semua permukaan Monitoring**: Beban per PK
   (aktif/menunggu sidang/selesai bulan — mengikuti PK tugas
   episode, sinkron Tugas Saya), pipeline tahap, selesai bulan
   ini, butuh perhatian (Monitoring/Beranda/Agenda), Daftar
   Alur Kasus (`/api/alur?terdaftar=1`), Antrean Sidang TPP,
   kartu menunggu jadwal Beranda, dan Layanan Terpantau
   (kedudukan ganda episode Litmas/Pengawasan yang sama satu
   baris; tugas tertaut registrasi/alur ikut memetakan episode;
   Pengawasan form tersendiri ber-PK tetap terpantau satu).
   Wakil menampilkan surat tugas + Litmas/sprint episode yang
   sama dari baris pasangannya tanpa menggandakan. Data
   historis tanpa tugas tetap tidak masuk Monitoring (v1.56);
   riwayat alur per klien di Profil Klien 360 tetap lengkap.
3. **Penulisan ke depan diluruskan** (aman, idempoten): assign
   layanan membawa `registrasi_id` ke alur episode; penunjukan
   yang hanya membawa registrasi/kedudukan episode Litmas
   dilengkapi Litmas episodenya (sprint lahir, Surat Tugas
   tidak terbit dobel) — layanan lain di bawah registrasi yang
   sama tidak ketempelan Litmas sebelahnya; tugas penunjukan
   registrasi episode yang sama dipakai ulang, bukan tugas baru.
   Migrasi `migrateV158` hanya indeks tautan episode
   (idempoten, berpenjaga kolom).
4. **Pipeline tahap = tahap turunan wakil.** Alias hasil turunan
   tidak boleh bernama `tahap`: `GROUP BY tahap` mengelompokkan
   kolom tahap tersimpan, bukan turunannya, sehingga pipeline
   bisa berbeda dari Daftar Alur (alias `tahap_turunan`).
5. **Gerbang terdaftar pembimbingan aktif** (aturan Fayhsa
   14 Des 2026): klien yang belum terdaftar layanan pembimbingan
   BELUM BISA dilakukan pengawasan, pencabutan, Bimker, program
   pembimbingan/pengawasan apa pun, izin luar kota/luar negeri,
   dan sejenisnya. Aksi baru itu hanya untuk klien Sedang
   Dibimbing (terdaftar berdasar hukum SK reintegrasi/penetapan
   hakim + episode pembimbingan berjalan, definisi v1.28/v1.52);
   selain itu server menolak 409 berarahan registrasi
   pembimbingan dulu. Jalur yang digerbang: form Pengawasan
   tersendiri, usulan pencabutan + pelanggaran + pemanggilan +
   pengakhiran alasan Cabut, Bimker (asesmen/program/penempatan
   kerja), izin luar kota/luar negeri, jadwal Wajib
   Lapor/Kunjungan Rumah/Konseling, catatan bimbingan (kecuali
   jadwal Pendampingan/Sidang), evaluasi, orientasi, rencana
   program, kontrak bimbingan, transisi tahap, program
   pengakhiran, klasifikasi risiko tanpa Litmas, dan info klien
   Kelompok Layanan. Litmas dan Pendampingan TIDAK ikut gerbang
   (layanan sebelum/selain pembimbingan; klasifikasi tertaut
   Litmas = penilaian Litmas); assign Pembimbingan adalah jalur
   registrasinya sendiri (gerbang dasar hukum v1.47); assign
   After Care (SK Kepala) dan Pidana Kerja Sosial (penetapan)
   berdasar hukumnya sendiri, tidak digerbang aktif. Data
   historis tetap terbaca; catatan yang sudah ada tetap bisa
   dilengkapi/ditutup — gerbang untuk aksi baru.
6. **Picker konteks terdaftar**: pencarian/picker klien untuk
   pengawasan/pencabutan/Bimker/izin/program
   pembimbingan-pengawasan TIDAK menampilkan klien Litmas saja
   maupun yang sudah Berakhir — hanya Sedang Dibimbing, disaring
   server (`konteks=terdaftar_pembimbingan` di `/api/klien` dan
   `/api/klien/saran-nama`, scope caseload/seksi tetap; klien
   aktif tetap tampil walau ada registrasi episode lain berjalan).
   Picker Litmas/Pendampingan/registrasi tanpa konteks, tidak
   berubah. UI picker konteks berpenjelasan; tombol Profil 360
   untuk aksi pembimbingan disembunyikan/berpenjelasan bagi
   klien belum Sedang Dibimbing.
7. `APP_VERSION` v1.57 → v1.58, satu sumber di public/app.js.
- Uji: `node tools/test-v158.mjs` (kasus Ajeng: wizard registrasi
  + assign Litmas PB + Penunjukan PK, baris alur pasangan lama
  ber-surat tugas tetap beban/Daftar Alur/Layanan/Tugas Saya = 1
  tahap terjauh; pipeline sinkron Daftar Alur; multi-layanan = 2;
  historis tanpa tugas = 0; Pengawasan klien aktif = 1; Antrean
  TPP = 1; klien Litmas saja ditolak 409 pengawasan/pencabutan/
  Bimker/izin/program pembimbingan, Sedang Dibimbing lolos;
  picker pengawasan memuat Sedang Dibimbing, tanpa Litmas saja
  dan Berakhir, scope PK tetap); regresi v147–v157 disesuaikan
  hanya kunci APP_VERSION dan fixture yang tersupersede gerbang.

## Definisi v1.59 — Foto Klien + Riwayat Nomor HP (APP_VERSION v1.59)

Keputusan Fayhsa 15 Des 2026. Gerbang v1.47–v1.58 utuh; dashboard
keaktifan tidak berubah (acuan DB terintegrasi total 9.691, Sedang
Dibimbing 1.856, Berakhir 4.155, Belum Dibimbing 1.390, Litmas Saja
2.290 — drift ekspirasi harian 1 boleh); tanpa detail internal di
teks terlihat pengguna.

1. **Foto klien oleh PK yang ditugaskan.** PK boleh
   mengunggah/mengganti/menghapus foto klien yang ditugaskan padanya:
   episode Litmas, Pendampingan, atau Pembimbingan (kedudukan episode
   pembimbingan v1.28) ber-`pk_id` user login; caseload
   `klien.pk_id` ikut (pola penunjukan satu pintu v1.50). Scope
   ditegakkan server (`POST/DELETE /api/klien/:id/foto`): PK lain
   403. Bagian Registrasi (Kasubsi Registrasi/Operator Registrasi)
   dan Admin TU tetap bisa atas semua klien; Kepala/Kasi/Kasubsi
   lain hanya melihat (403 untuk unggah/hapus). Berkas gambar saja
   JPG/PNG/WebP maks 5 MB, tanda awal berkas diperiksa (bukan hanya
   label kiriman); tersimpan sebagai dokumen jenis existing
   'Foto Klien (3 posisi)' satu pintu v1.53, penunjuk terbaru
   `klien.foto_dokumen_id` (migrasi idempoten `migrateV159`).
   Ganti foto: yang tampil terbaru, foto lama tetap tercatat di tab
   Dokumen; hapus foto melepas tampilan dan menghapus berkas+baris
   dokumennya bila tidak dirujuk jalur lain. Unggahan Foto Klien
   berbentuk gambar lewat tab Dokumen umum ikut menjadi foto tampil.
   Foto tampil di Profil Klien 360 (kepala profil + tombol
   Unggah/Ganti/Hapus Foto bagi yang berwenang) dan Daftar Klien
   (thumbnail; belum ada foto = avatar inisial). Penyajian foto
   (`GET /api/klien/:id/foto`) mengikuti scope baca klien + PK
   episode yang ditugaskan; API Profil 360 membawa `foto`/`foto_url`
   + bendera `boleh_upload_foto`, daftar klien membawa `foto_url`.
2. **Riwayat nomor HP pada Pembimbingan.** PK penanggung jawab
   pembimbingan aktif boleh memperbarui nomor HP kliennya
   (`PUT /api/klien/:id/no-hp`) tanpa menghapus nomor lama: tabel
   `riwayat_no_hp_klien` (migrasi idempoten; nomor yang sudah ada
   dari impor/CSV/data lama menjadi riwayat awal berlabel
   'Data awal', nomor impor sesudah migrasi terbaca sebagai riwayat
   awal dan barisnya dibuat saat pertama diperbarui). Nomor aktif
   terbaru tetap di `klien.no_hp` dan tampil di Profil 360
   (berlabel Nomor aktif, nomor lama terbaca sebagai riwayat
   berlabel Nomor lama + sumbernya) dan Daftar Klien. Hanya konteks
   pembimbingan aktif: klien Sedang Dibimbing (v1.28/v1.52) DAN PK
   penanggung jawabnya (episode pembimbingan berjalan ber-`pk_id`
   dia atau caseload-nya), atau Bagian Registrasi/Admin TU untuk
   klien yang sedang dibimbing itu. PK lain 403; klien Litmas saja
   atau Berakhir ditolak 409 untuk jalur ini (termasuk Registrasi —
   pembaruan nomor lewat jalur ini khusus pembimbingan aktif).
   Nomor wajib 8–15 angka (boleh diawali +); nomor sama dengan yang
   aktif tidak membuat baris riwayat dobel. API Profil 360 membawa
   `riwayat_no_hp` + bendera `boleh_update_no_hp`; tombol Perbarui
   Nomor HP + modalnya hanya tampil bagi yang berwenang.
3. **Registrasi satu episode** (bug screenshot Fayhsa menu
   Registrasi: Ajeng tampil 3 baris — Penjamin + 2 Registrasi
   Selesai — padahal satu episode). Baris lama tidak dihapus;
   daftar Registrasi memilih SATU wakil episode
   (`dedupeRegistrasiEpisodeV159`, pola Monitoring v1.58): tahap
   turunan aktivitas terjauh, tautan terlengkap, baris terbaru;
   wakil membawa `episode_registrasi_ids` + `jumlah_baris_episode`.
   Episode sama = klien sama + kedudukan/finalisasi/dasar hukum
   sama, dijembatani alur episode sama v1.58/tugas sama, atau sisa
   wizard belum-layanan (kedudukan kosong, tahap ≤ Penjamin)
   berjenis masuk + tanggal diterima sama dengan episode yang
   sudah lebih jauh hari itu. Multi-layanan sah berkedudukan
   berbeda dan episode baru berjenis/tanggal berbeda tetap baris
   masing-masing. Kartu tahap menu Registrasi menghitung dari
   daftar wakil itu, kartu antrean Beranda memakai proyeksi yang
   sama di server, Profil 360 `registrasi_terkait` satu wakil, dan
   sisa registrasi episode selesai tidak lagi menyembunyikan klien
   dari Daftar Klien. Penulisan ke depan tidak dobel per episode:
   wizard UI mengirim `kunci_idempoten` per sesi, buat registrasi
   ber-klien dikenal memakai baris belum-layanan episode yang sama
   (klien + jenis masuk + tanggal diterima), assign layanan ke
   kedudukan yang sudah dimiliki registrasi lain menutup baris
   duplikat SELESAI dan melaporkan wakilnya, dan
   selesaikan-wizard baris duplikat mengembalikan hasil wakil
   tanpa tugas baru.
4. **Satu Litmas berjalan per klien** (aturan Fayhsa tambahan
   v1.59): Litmas yang belum selesai tidak bisa assign layanan
   Litmas baru untuk klien yang sama. Berjalan = status
   Masuk/Diproses dan bukan Litmas lalu (<2027) yang dianggap
   selesai, kecuali Litmas lalu yang benar-benar bertugas
   terdaftar (PK sudah ditunjuk) tetap berjalan; historis impor
   tanpa tugas tidak menghalangi. Gerbang server di assign layanan wizard
   (`assignLayananInternal`), tambah Litmas langsung
   (`POST /api/litmas`), dan ubah assign yang membuat Litmas baru:
   ditolak 409 berarahan selesaikan Litmas berjalan dulu dengan
   menyebut nomor Litmas berjalannya. Assign ulang episode yang
   sama persis (kedudukan + Litmas tertaut yang sama, dipakai
   ulang) bukan Litmas baru dan tetap jalan; mengoreksi Litmas
   yang sama lewat ubah assign tetap boleh. Layanan lain
   (Pendampingan/Pembimbingan/dst.) tidak terhalang. UI wizard
   langkah Assign Layanan menampilkan peringatan bernomor Litmas
   berjalan, menonaktifkan tombol Assign untuk pilihan Litmas,
   dan menolak di handler-nya; pilihan layanan lain tetap aktif.
5. **Navigasi riwayat browser** (temuan Fayhsa v1.59): tiap pindah
   menu/detail lewat `show()` masuk history browser
   (`pushState` + hash `#/view/id`), Back/Forward browser kembali
   ke halaman aplikasi sebelumnya tanpa keluar aplikasi; scroll
   halaman yang ditinggalkan disimpan pada entri history-nya
   (`replaceState`) dan dipulihkan saat kembali, `scrollRestoration`
   manual — aturan scroll v1.53 utuh (menu baru ke atas, balik
   detail posisi daftar pulih). Kembali ke wizard tidak
   mengosongkan isian (`fresh` tidak disimpan). Muat ulang membuka
   halaman dari hash bila dikenal.
6. **Screenshot Registrasi Fayhsa**: kartu tahap + ringkasan menu
   Registrasi dihitung dari daftar dedupe episode yang sama
   (tahap turunan aktivitas terjauh — Penjamin/Layanan/PK
   Ditugaskan sinkron daftar, ringkasan tidak dobel); baris
   Ditolak pelimpahan lama tanpa nama klien tidak tampil di
   daftar biasa, tampil sebagai riwayat bila dicari atau filter
   tahap Ditolak dipilih; tabel Registrasi responsif HP (kolom
   No/Jenis Masuk/Petugas disembunyikan ≤720px, tidak kepotong
   kanan).
7. **Session aman** (prioritas Fayhsa v1.59): idle timeout
   **30 menit** — aktivitas API memperpanjang (cap
   `terakhirAktif` di session + cookie rolling, httpOnly,
   sameSite lax, cookie maks 12 jam; idle ditegakkan server), lewat itu session dihancurkan
   server dan wajib login ulang (`sesi_habis`); batas bisa diatur
   `MONALISA_SESSION_IDLE_MS`. Login menerbitkan session baru
   (regenerate), logout menghancurkan session + menghapus cookie.
   Back browser selama session aktif tidak meminta login lagi;
   `popstate` mengecek `/api/me` dulu dan respons 401 di tengah
   jalan membersihkan layar ke login, jadi Back sesudah
   logout/timeout tidak menampilkan data. Cache: semua respons
   `/api` (termasuk foto klien) `Cache-Control: no-store`,
   halaman utama no-store, berkas statis no-cache. Hash routing
   hanya kunci menu/id (`#/view/id`), tanpa data sensitif di URL.
   Timer idle UI 30 menit cermin server.
8. Tahap registrasi turunan mengikuti aktivitas episode sesudah
   barisnya dibuat: kedudukan klien yang lahir sesudahnya =
   Layanan, tugas PK yang lahir sesudahnya = Selesai (sisa wizard
   Penjamin Ajeng tidak lagi tertinggal di antrean; episode baru
   sesudah tugas lama tidak ikut naik). Antrean tidak menampilkan
   episode yang sudah selesai registrasi.
9. **Animasi logo brand loading/login** (contoh
   preview-animasi-logo-brand disetujui Fayhsa): particle portrait
   diganti logo brand asli masuk (scale+blur→jelas) + napas/glow
   emas berdenyut + sapuan cahaya (shine bermask logo) berulang
   jelas sebagai reveal loop + bilah progress; tanpa
   cincin/lingkaran putih, tanpa canvas, murni CSS ringan HP;
   reduced-motion = logo statis, shine disembunyikan.
10. `APP_VERSION` v1.58 → v1.59, satu sumber di public/app.js.
- Uji: `node tools/test-v159.mjs` (PK ditugaskan unggah foto episode
  Litmas/Pendampingan/Pembimbingan sukses, PK lain + Kepala 403,
  foto tampil API Profil 360 + daftar + berkas tersaji, ganti/hapus
  foto, berkas bukan gambar ditolak; update HP pembimbingan
  menyimpan riwayat lama+baru berlabel, nomor aktif terbaru tampil,
  PK lain 403, Litmas saja + Berakhir ditolak, nomor awal impor
  jadi riwayat; reproduksi Ajeng Registrasi 3 baris satu episode
  menjadi 1 baris Selesai di daftar + kartu antrean sinkron,
  multi-layanan tetap 2, penulisan duplikat episode tidak
  menambah baris/tugas; assign Litmas baru saat Litmas berjalan
  ditolak 409 bernomor Litmas berjalan, Pendampingan/Pembimbingan
  tetap lolos, sesudah Litmas selesai assign Litmas baru lolos);
  regresi v147–v158 disesuaikan hanya kunci
  APP_VERSION.

## Definisi v1.60 — Animasi Logo Brand Loading/Login (APP_VERSION v1.60)

Keputusan Fayhsa 15 Des 2026: animasi loading/login persis contoh
`preview-animasi-logo-brand` yang disetujui; koreksi sesudahnya
membatalkan varian oval — logo TIDAK oval. Gerbang v1.47–v1.59
utuh; tanpa perubahan API/skema/data/perilaku selain tampilan
loading/login di bawah; tanpa detail internal di teks terlihat
pengguna.

1. **Logo brand putih segi enam transparan.** Overlay loading awal
   (sebelum login) dan logo halaman login + ganti password memakai
   logo putih M segi enam transparan persis contoh
   (`public/logo-mark-putih.svg`: PNG tertanam di contoh diekstrak
   apa adanya, tidak digambar ulang, di-inline data URI di SVG
   teks agar repo tetap tanpa biner, pola `logo-mark.svg`).
   `logo-oval.svg` dihapus dan tidak dipakai di mana pun. Karena
   siluetnya putih transparan, kepala login/ganti password menjadi
   panel navy radial yang sama dengan latar contoh/overlay supaya
   logo + teks terbaca; tanpa oval/lingkaran/kotak putih tambahan.
2. **Animasi persis contoh, reveal loop ketara, ringan HP.** Latar
   navy radial; logo masuk scale+blur overshoot (1,6 detik) lalu
   bernapas, glow emas `drop-shadow`, sapuan cahaya berulang jelas
   bermask siluet logo yang sama (`.logo-shine-brand`, sapu
   ±1,5 detik + jeda, loop 2,8 detik), partikel emas melayang di
   canvas overlay (maks 46 titik seperti contoh, lebih sedikit di
   layar sempit, berhenti total saat overlay hilang), teks
   MONALISA + kepanjangan "Monitoring Evaluasi Kinerja Pelayanan
   Publik Bapas Jakarta Barat" naik bertahap, bilah progress, dan
   teks "Memuat aplikasi...". Aturan animasi loading/login disekat
   kelas/keyframes sendiri (`loadingLogoMasuk/Napas/Sapu/Naik/
   BarGeser`) supaya dashboard tidak ikut berubah. Failsafe
   overlay 5 detik dan `hideLoadingOverlay()` tetap. Logo instansi
   khusus dari config tidak diberi shine bermask brand.
   `prefers-reduced-motion`: logo statis, tanpa partikel/shine.
3. **Particle dashboard + sidebar dipertahankan persis**
   (penegasan Fayhsa): particle/skeleton sesudah masuk aplikasi
   seperti di dashboard tidak diubah — `skeleton()` tetap
   `logo-mark.svg` + `.logo-shine` bermask `logo-mark.svg` +
   bilah progress, animasi `logoMasuk/logoGlow/logoSapu` dashboard
   utuh — dan logo dashboard/sidebar tetap `logo-mark-light.svg`.
   Yang diganti hanya loading/login.
4. `APP_VERSION` tetap v1.60 (penyesuaian sebelum push), satu
   sumber di public/app.js.
- Uji: `node tools/test-v160.mjs` (aset putih identik PNG contoh,
  overlay/login logo putih tanpa oval, animasi/partikel/teks/
  progress persis contoh, shine loop + reduced-motion statis,
  skeleton dashboard + sidebar tidak berubah, server menyajikan
  halaman + logo-mark-putih.svg dan logo-oval.svg tidak ada);
  regresi v158/v159.

## Definisi v1.61 — Monitoring Pipeline Seragam (APP_VERSION v1.61)

Permintaan Fayhsa 15 Des 2026 01:59 WIB: pipeline per tahap
Monitoring (layanan bertugas yang berjalan), Grafik Monitoring,
Daftar Alur Kasus, dan pipeline Beranda memakai urutan/label
tahap yang sama persis.
Gerbang v1.47–v1.60 utuh (Monitoring sinkron tugas v1.56, satu
episode v1.58, beban per PK/Layanan Terpantau/Antrean TPP tidak
berubah); dashboard keaktifan tidak berubah; tanpa detail internal
di teks terlihat pengguna; tanpa migrasi.

1. **9 tahap persis, satu pemetaan.** Pipeline Monitoring, Grafik
   Monitoring, label + filter Daftar Alur Kasus (dan langkah tahap
   detail alur) hanya memuat: 1 Usulan Masuk, 2 Registrasi,
   3 Pelaksanaan PK, 4 Litmas Selesai Draft, 5 Anev, 6 Antrean
   Sidang TPP, 7 Sidang TPP, 8 Litmas Final Pengiriman Srikandi,
   9 Alur Selesai (`TAHAP_MONITORING_V161` server + cermin UI).
   Tahap turunan lama dipetakan satu pintu
   (`PETA_TAHAP_MONITORING_V161`): Penjamin → Registrasi (bagian
   proses registrasi); Assign Layanan dan Surat Tugas pada episode
   bertugas terdaftar → Pelaksanaan PK (PK sudah ditunjuk);
   Litmas Selesai → Litmas Selesai Draft; Perlu Perbaikan → Anev
   (hasil anev, revisi kembali ke pemeriksa yang sama);
   Pengiriman Srikandi → Litmas Final Pengiriman Srikandi.
   Ditolak bukan tahap pipeline (tidak dipetakan). Tahap turunan
   internal dan riwayat alur Profil Klien 360 tidak ditulis ulang;
   baris alur membawa `tahap_monitoring` + labelnya.
2. **Satu sumber hitungan.** `GET /api/monitoring` mengembalikan
   pipeline 9 tahap di `perTahap` (episode bertugas terdaftar,
   satu wakil episode, scope peran seperti v1.56/v1.58; Alur
   Selesai tahap terakhir = selesai bulan ini, definisi v1.56
   dipertahankan). UI pipeline dan Grafik Monitoring (batang
   kasus per tahap + donat distribusi) memakai array yang sama
   dari respons yang sama — grafik tidak memuat ulang data dan
   tidak menghitung ulang dari endpoint lain. Kasus per tahap
   grafik sama persis pipeline. Beranda ("Alur Proses Bisnis —
   Pipeline Monitoring") memakai `perTahap` dari
   `/api/monitoring` yang sama (scope peran sama), render 9 tahap
   persis, tetap tampil saat data besar (>500 klien; `bigData`
   hanya mengatur donut keaktifan) — hitungan tahap terpisah
   7 tahap lama dari daftar klien di Beranda dihapus (stepper
   keaktifan Profil Klien 360 bukan hitungan Beranda, tidak
   diubah); monitoring gagal dimuat = 9 label berangka '—',
   bukan hitungan sumber lain.
3. **Daftar Alur Kasus konsisten.** Cakupan `?terdaftar=1` sama
   persis pipeline: alur berjalan + Alur Selesai bulan ini
   (Ditolak dan selesai bulan sebelumnya hanya riwayat Profil
   Klien 360), label tahap 9 tahap, filter tahap menerima 9 kode
   Monitoring (kode lama terpetakan dinormalkan dulu), sehingga
   jumlah per tahap daftar dalam scope yang sama sama dengan
   pipeline. Contoh Fayhsa: satu episode Ajeng Pelaksanaan PK = 1,
   delapan tahap lain 0 di pipeline, grafik, daftar, dan Beranda.
   Status turunan SELESAI menormalkan `tahap_monitoring` ke
   SELESAI di proyeksi (`proyeksiAlur`) dan filter SQL daftar
   (`tahapMonitoringSQL`, cermin proyeksi; filter status daftar
   juga status turunan): baris bertugas status tersimpan SELESAI
   + tahap tersimpan PELAKSANAAN + updated bulan ini terhitung
   Alur Selesai di pipeline DAN berlabel/terfilter Alur Selesai
   di daftar, bukan Pelaksanaan PK. Label daftar/detail alur/
   Profil memakai `tahap_monitoring` proyeksi (Ditolak fallback
   tahapnya).
4. `APP_VERSION` v1.60 → v1.61, satu sumber di public/app.js.
- Uji: `node tools/test-v161.mjs` (urutan/label 9 tahap persis di
  API + UI, grafik memakai array pipeline yang sama, Beranda satu
  sumber `perTahap` Monitoring tanpa hitungan 7 tahap lama dan
  tidak disembunyikan data besar, Ajeng Pelaksanaan PK=1 tahap
  lain 0, pemetaan tahap lama, daftar alur label/filter konsisten
  pipeline, SELESAI tersimpan tahap PELAKSANAAN = Alur Selesai di
  pipeline/daftar/filter, scope PK perTahap = daftar, data besar
  >500 klien pipeline tetap 9 tahap, historis tanpa tugas 0);
  regresi v156/v158/v159/v160 disesuaikan hanya kunci APP_VERSION
  dan ekspektasi tahap yang tersupersede pemetaan v1.61.

## Definisi v1.62 — Particle Portrait Loading Dashboard (APP_VERSION v1.62)

Permintaan Fayhsa 15 Des 2026 02:19 WIB ("Particle portrait buat
logo Monalisa pas loading", screenshot skeleton Beranda: kartu
putih logo M biru + MONALISA + Memuat data… + bilah progress),
diklarifikasi 02:20 WIB: pakai gaya particle portrait sebelumnya
yang keren persis untuk loading Beranda/dalam aplikasi — bukan
efek baru yang beda. Gerbang v1.47–v1.61 utuh; tanpa perubahan
API/skema/data/perilaku selain tampilan loading di bawah; tanpa
detail internal di teks terlihat pengguna. Butir 3 v1.60
("particle/skeleton dashboard dipertahankan persis") tersupersede
khusus skeleton dashboard oleh definisi ini.

1. **Gaya v1.55 persis di skeleton dalam aplikasi.** Di atas logo
   skeleton existing (`skeleton()`: `logo-mark.svg` +
   `.logo-shine` + MONALISA + Memuat data… + bilah progress,
   wadah `.loading-logo-mark` 56px) dipasang particle portrait
   yang sama dengan v1.55: sampling piksel `logo-mark.svg` yang
   sama pada kanvas kecil 56x56 (langkah 2, alpha > 90), diacak
   lalu dibatasi **maks 220 partikel**, warna bergiliran navy
   `#0B1F3A` / biru logo `#133C7E` / emas `#C9A227`, partikel
   kotak 1,6–3,4px datang dari jarak acak 24–54px berkumpul
   membentuk mark segi enam+M dengan easeOutCubic selama
   **±900ms**, memudar di seperempat akhir, lalu **berhenti
   total sesudah selesai** (`cancelAnimationFrame` + canvas
   `.particle-canvas` dibuang). Ringan di HP: DPR dibatasi 1,5,
   canvas 2D sekali jalan tanpa library baru, tidak menahan
   loading nyata — logo biasa di bawahnya tetap tampil selama
   animasi, sesudah partikel selesai logo + shine + progress
   existing yang meneruskan selama data belum termuat.
2. **Berhenti bersih, tanpa bocor.** Pemicu
   `requestAnimationFrame(pasangParticleLogo)` dari `skeleton()`
   sesudah skeleton masuk dokumen; penanda `dataset.partikel`
   mencegah dobel pada wadah yang sama. Sampling selesai sesudah
   skeleton lepas dari dokumen = tidak mulai; elemen lepas di
   tengah animasi (data termuat/pindah menu) =
   `wadah.isConnected` menghentikan animasi + canvas dibuang,
   jadi pindah menu berkali-kali tidak menumpuk animasi.
3. **Fallback utuh.** `prefers-reduced-motion`: tanpa partikel,
   logo statis existing (canvas juga disembunyikan CSS).
   Sampling/canvas gagal (gambar gagal dimuat, konteks 2D kosong,
   titik < 24, error sampling): logo statis existing tetap
   tampil tanpa error. Cetak menyembunyikan canvas partikel.
4. **Loading/login awal v1.60 + sidebar tidak diubah.** Overlay
   logo putih + partikel emas melayang + shine brand + teks naik,
   logo login/ganti password, dan logo sidebar
   `logo-mark-light.svg` persis v1.60; cakupan particle portrait
   v1.62 hanya `.loading-logo-mark` skeleton, logo login sengaja
   tidak ikut (beda dari cakupan v1.55).
5. `APP_VERSION` v1.61 → v1.62, satu sumber di public/app.js.
- Uji: `node tools/test-v162.mjs` (sintaks + versi, skeleton
  memicu particle portrait + fallback img/shine/progress utuh,
  parameter v1.55 persis maks 220/±900ms/sampling 56x56/DPR 1,5/
  warna/easeOutCubic, berhenti sesudah selesai + saat lepas
  dokumen tanpa bocor, reduced-motion + fallback gagal, loading/
  login v1.60 + sidebar utuh, server menyajikan halaman + aset);
  regresi v158/v159/v160/v161 disesuaikan hanya kunci
  APP_VERSION dan ekspektasi skeleton v1.60 yang tersupersede
  particle portrait ini.

## Definisi v1.63 — Referensi Konsisten + Berperan (APP_VERSION v1.63)

Keputusan Fayhsa 15 Des 2026 02:45 WIB (screenshot menu Referensi):
tampilan kurang enak dan tidak sesuai aplikasi; user PK tidak perlu
melihat Referensi; ubah tampilan konsisten dengan aplikasi.
Gerbang v1.47–v1.62 utuh; tanpa perubahan skema/data/angka dashboard;
tanpa detail internal di teks terlihat pengguna.

1. **Referensi berperan, lantai server.** Menu Referensi hanya
   Admin TU (kelola penuh: tambah/ubah/hapus semua tab) + pejabat
   (Kepala/Kasi/Kasubsi) dan Registrasi (Kasubsi Registrasi +
   pemegang fungsi Operator Registrasi) baca-saja tanpa tombol
   kelola. Kepala tetap hanya melihat (v1.47), tidak bisa kelola.
   PK biasa: menu tidak tampil di navigasi (termasuk alamat langsung
   berpesan sopan) DAN server menolak 403 endpoint daftar/kelola
   Referensi (`GET/POST/PUT/DELETE /api/ref/*` termasuk meta).
   Aturan inti matriks `referensi` (lihat pejabat+Admin TU,
   buat/ubah/hapus hanya Admin TU) memperbaiki baris matriks lama
   idempoten saat start dan tidak bisa dibuka lewat menu Hak Akses;
   hak fungsi Referensi tidak pernah buat/ubah dan lihat hanya
   Pejabat/Operator Registrasi; hak efektif `/api/hak-akses/saya`
   dilantai sama. Matriks yang lebih ketat tetap dihormati.
2. **Dropdown form PK tetap jalan.** Baca pilihan form dipisah ke
   `GET /api/ref-form/*` (semua user login): wilayah, jenis Litmas,
   tindak pidana (selalu perilaku form: Aktif, Historis hanya bila
   nomor pasal lama diketik persis), UPT/APH, pendidikan, pekerjaan,
   hubungan, penerbit dasar hukum, mitra, program, alasan
   pencabutan. `loadRefs`, jenis Litmas, dan autocomplete pasal
   memakai jalur form; menu Referensi memakai jalur daftar/kelola.
3. **Tampilan konsisten aplikasi.** Kartu navy/emas gaya existing,
   chip Kelola/Lihat saja, tab kelompok pill (aktif navy + garis
   emas, jelas), panel tab aktif saja dimuat (lazy, tidak lagi
   memuat semua tab sekaligus), cari/filter/tambah satu baris bila
   muat, tabel scroll horizontal terkendali di HP tidak kepotong
   kanan, tab di HP satu baris geser per kelompok. Teks penjelasan
   per tab dihapus (clean UI); label tab kode lama dipendekkan
   "Kode Litmas Lama" (tetap riwayat baca-saja untuk semua peran).
4. `APP_VERSION` v1.62 → v1.63, satu sumber di public/app.js.
- Uji: `node tools/test-v163.mjs` (PK menu tidak tampil + 403
  daftar/kelola/meta + dropdown form tetap jalan; Admin TU kelola
  tambah/ubah/hapus jalan; Kepala/Kasi/Kasubsi Registrasi baca-saja
  ditolak ubah; matriks/fungsi lama yang melanggar diperbaiki;
  tampilan tab/toolbar/tabel HP); regresi v158–v162 disesuaikan
  hanya kunci APP_VERSION dan ekspektasi yang tersupersede v1.63.

## Definisi v1.64 — Profil Saya: Foto + Data Kontak (APP_VERSION v1.64)

Permintaan Fayhsa 15 Des 2026: user login bisa upload foto profil dan
mengubah data dirinya yang bisa berubah sewaktu-waktu (nomor HP,
email, dan sejenisnya). Tambahan Fayhsa 15 Des 2026 17:25 WIB di
paket yang sama: tugas ad-hoc non-layanan ditutup (butir 7).
Gerbang v1.47–v1.63 utuh selain butir 7 yang menutup ad-hoc v1.50;
dashboard tidak berubah; tanpa detail internal di teks terlihat
pengguna.

1. **Menu Profil Saya** dari dropdown badge user (Profil, pola
   v1.22): modal Profil Saya memuat foto profil, data kepegawaian
   baca-saja, form Data Kontak Saya, dan Ganti Password existing.
   Foto tampil di badge topbar + sidebar + Profil Saya; belum ada
   foto = avatar inisial seperti sebelumnya.
2. **Foto profil sendiri.** Unggah/ganti/hapus lewat
   `POST/DELETE /api/profil/foto`, disajikan `GET /api/profil/foto`
   hanya untuk akun login (tidak ada endpoint foto user lain).
   JPG/PNG/WebP maks 5 MB (tepat 5 MB diterima, lebih ditolak),
   tanda awal berkas diperiksa (pola foto
   klien v1.59). Berkas di `uploads/` pola existing; kolom
   `users.foto_path`/`foto_mime`/`foto_diubah_pada` (migrasi
   idempoten `migrateV164` + `db/schema.sql`); `foto_url` di
   `/api/me` + `/api/profil` berpenanda versi supaya badge langsung
   berganti. Ganti foto menghapus berkas lama, hapus foto melepas
   kolom + berkas (tidak ada riwayat dokumen foto profil).
3. **Data kontak boleh diubah sendiri** lewat `GET/PUT /api/profil`
   (hanya akun login, tanpa parameter id user lain; id orang lain
   ditolak): nomor HP `users.no_telp` (pola v1.59 8–15 angka boleh
   diawali +, dinormalisasi seperti Manajemen User sehingga
   pengingat WhatsApp langsung memakai nomor baru), email umum
   `users.email` (kolom baru, beda dari `email_google` draft sprint
   v1.37 yang juga boleh diubah sendiri), dan alamat domisili
   `users.alamat` (kolom baru). Email divalidasi formatnya; field
   boleh dikosongkan; isian tidak dikenal ditolak.
4. **Data kepegawaian tidak bisa diubah sendiri**: nama resmi, NIP,
   peran, seksi, jabatan, jabatan fungsional, pangkat/golongan,
   bagian, username, dan status aktif tampil baca-saja dan tetap
   dikelola Admin TU lewat Manajemen User (yang tidak berubah,
   daftar user kini ikut membawa email/alamat terkini); server
   menolak 400 bila field itu dikirim berubah ke endpoint profil.
5. **Audit**: perubahan kontak/foto tercatat di aktivitas (siapa,
   kapan, field yang berubah) tanpa nilai kontaknya.
6. `APP_VERSION` v1.63 → v1.64, satu sumber di public/app.js.
7. **Tugas ad-hoc non-layanan ditutup** (tambahan Fayhsa 15 Des 2026
   17:25 WIB, menutup jalur ad-hoc v1.50): tugas hanya lahir dari
   layanan terdaftar — assign layanan + penunjukan PK wizard
   Registrasi. Tombol/modal/form "+ Tugas Ad-hoc" di menu Tugas PK
   dihapus; server menolak `POST /api/tugas` tanpa tautan
   layanan/episode terdaftar untuk semua peran termasuk Kepala dan
   Admin TU, berarahan wizard. `registrasi_id` saja bukan layanan:
   tanpa litmas/kedudukan kiriman, registrasi wajib sudah terikat
   klien tugas itu dan sudah punya kedudukan (assign layanan
   tercatat) — registrasi belum terikat klien / belum assign
   ditolak; wizard selesaikan tetap jalan sesudah assign layanan.
   Kepala baca-saja mutlak di Tugas PK: matriks `tugas-pk`
   Kepala/Kasi/Kasubsi lain lihat saja (aturan inti, baris matriks/
   fungsi lama yang melanggar diperbaiki saat start, tidak bisa
   dibuka lewat menu Hak Akses/fungsi), tombol Alihkan hanya tugas
   layanan untuk Bagian Registrasi/Admin TU, alih penunjukan resmi
   tetap hanya Bagian Registrasi/Admin TU. Data tugas ad-hoc lama
   TIDAK dihapus massal: tetap tampil berlabel "Ad-hoc
   (non-layanan, riwayat)" di Tugas PK/Tugas Saya/Profil Klien 360,
   tidak bisa dibuat baru dan tidak bisa dialihkan lagi; PK pemilik
   tetap bisa menandai status tugas lamanya selesai.
- Uji: `node tools/test-v164.mjs` (login user, unggah foto valid
  tampil di API/badge + berkas tersaji, berkas bukan gambar dan
  >5 MB ditolak, ganti/hapus foto, ubah HP/email/email Google/
  alamat tersimpan + terbaca `/api/me`, email/HP tidak valid
  ditolak, percobaan ubah peran/NIP/jabatan/nama ditolak dan tidak
  berubah, profil/foto orang lain tidak bisa diakses, Admin TU
  tetap kelola user seperti semula, migrasi kolom di DB lama;
  Kepala/Admin TU/Registrasi buat tugas ad-hoc ditolak, form/menu
  ad-hoc hilang, penunjukan dari layanan terdaftar tetap jalan,
  tugas ad-hoc lama tampil riwayat dan tidak bisa dialihkan);
  regresi v158–v163 disesuaikan hanya kunci APP_VERSION.

## Definisi v1.65 — Tugas Saya Khusus PK + Crop Foto Profil (APP_VERSION v1.65)

Permintaan Fayhsa 15 Des 2026 18:55 WIB: sembunyikan menu Tugas
Saya untuk pejabat (Kepala/Kasi/Kasubsi), khusus PK saja; pejabat
lewat Tugas PK. Tambahan paket yang sama: foto profil bisa
diatur/digeser di tengah lingkaran bila gambar lebar/besar.
Gerbang v1.47–v1.64 utuh; tanpa perubahan skema/data; tanpa detail
internal di teks terlihat pengguna.

1. **Tugas Saya khusus PK, lantai server + UI.** Menu Tugas Saya
   hanya peran PK; pejabat dan Admin TU melihat tugas lewat menu
   Tugas PK. Aturan inti matriks `tugas-saya` (lihat/buat/ubah
   hanya PK, hapus tidak untuk siapa pun) memperbaiki baris
   matriks lama idempoten saat start dan tidak bisa dibuka lewat
   menu Hak Akses. Fungsi PEJABAT tidak lagi memberi lihat modul
   ini; hak fungsi `tugas-saya` hanya TUGAS_PK (fungsi lain
   ditolak di menu Fungsi Tugas dan dicabut migrasi); hak efektif
   dilantai sama. Matriks PK yang lebih ketat tetap dihormati.
2. **Endpoint tugas tidak melemah.** Penunjukan/alih resmi tetap
   hanya Bagian Registrasi/Admin TU (Kepala baca-saja mutlak,
   v1.64), pejabat tetap melihat semua tugas lewat Tugas PK, PK
   tetap hanya tugasnya. Status tugas hanya diubah PK pemiliknya
   lewat Tugas Saya — non-PK yang mencoba jalur status ditolak
   403 berarahan Tugas PK.
3. **UI lantai khusus PK.** Navigasi Tugas Saya tidak tampil untuk
   non-PK walau matriks lama memberi, alamat langsung
   `#/tugas-saya` untuk non-PK diarahkan sopan ke Beranda, tombol
   "Lihat Tugas Saya" hanya untuk PK.
4. **Editor crop foto profil.** Unggah/ganti foto di Profil Saya
   membuka editor sebelum simpan: pratinjau lingkaran, gambar
   digeser dengan sentuh/mouse (tombol panah juga bisa), slider
   zoom 100–300%, tombol Tengah; geser dijepit supaya lingkaran
   selalu tertutup gambar. Simpan mengunggah hasil crop persegi
   512×512 (canvas, JPEG) ke endpoint foto existing; Batal/X/
   Escape tidak mengunggah apa pun, foto lama utuh. Asal
   JPG/PNG/WebP maks 15 MB, hasil maks 5 MB (batas server tetap);
   orientasi foto HP dihormati; ringan di HP, tanpa library.
   Badge/sidebar/Profil Saya menampilkan hasil crop seperti
   sebelumnya.
5. `APP_VERSION` v1.64 → v1.65, satu sumber di public/app.js.
- Uji: `node tools/test-v165.mjs` (pejabat/Admin TU hak efektif
  Tugas Saya mati + Tugas PK lihat, PK tetap, matriks/fungsi lama
  melanggar diperbaiki + membuka ditolak, Kepala tulis/status
  403, penunjukan/alih Registrasi tetap jalan, UI nav/alamat
  langsung/tombol khusus PK, editor crop statis); Playwright HP
  login PK/Kepala/Kasi/Kasubsi + crop gambar lebar geser/zoom/
  simpan/badge + batal; regresi v158–v164 disesuaikan hanya kunci
  APP_VERSION.

## Definisi v1.66 — Alur Pelaksanaan Tugas PK + Anev Revisi (APP_VERSION v1.66)

Keputusan Fayhsa 15 Des 2026 19:22 WIB (+ tambahan riwayat diskusi
permanen). Gerbang v1.47–v1.65 utuh; tanpa detail internal di teks
terlihat pengguna. Gerbang baru berlaku alur tugas Litmas terdaftar
berjalan noreg >=2027; Litmas noreg <=2026 dianggap lulus anev dan
tidak dikunci (living documents seperti sebelumnya). Noreg yang
tahunnya tidak terbaca tetap kena gerbang bila ada tugas PK
terdaftar belum selesai/alur BERJALAN tertaut (tidak bisa bypass
karena no_permintaan aneh); data lama historis tanpa tugas/alur
berjalan tetap tidak dikunci.

1. **Mulai + rencana tanggal.** Klik Mulai tugas Litmas alur baru:
   PK memilih rencana tanggal pelaksanaan
   (`tugas_pk.rencana_tanggal_pelaksanaan`, migrasi idempotent
   v1.66). Server mewajibkan tanggal valid dan tidak sebelum hari
   ini (rencana adalah rencana ke depan; pelaksanaan yang sudah
   lewat dicatat lewat bukti, bukan rencana mundur). Rencana bisa
   diperbarui selama DIPROSES. Status turunan berubah Pelaksanaan
   PK (tugas DIPROSES + Litmas Diproses; pipeline Monitoring 9
   tahap sinkron). Tugas non-Litmas/Litmas <=2026 tidak dikunci.
2. **Tidak bisa Selesai begitu saja.** Wajib foto pelaksanaan tugas
   (JPG/PNG) + surat tugas dari Srikandi (PDF sungguhan, penanda
   %PDF- dicek server) lewat bukti pelaksanaan. Barcode QR yang
   tertanam sebagai gambar di PDF didekode lokal
   (`lib/baca-barcode-pdf.js`: ekstrak gambar XObject + zlib
   bawaan Node + jsQR vendor `lib/jsqr.js` Apache-2.0, lisensi
   `lib/jsqr.LICENSE`; tanpa dependensi biner/jaringan, jalan di
   HP Termux + komputer Windows). Nomor surat + penanda tanda
   tangan elektronik dibaca dari teks PDF (pdf-parse existing).
   Label surat tugas = deskripsi + tanggal surat disimpan
   (`dokumen.keterangan_baca`: `deskripsi_surat`, `tanggal_surat`,
   `label_surat`, `sumber_label`, `barcode_qr_terbaca`,
   `tautan_verifikasi`) + ditampilkan di langkah tugas/checklist
   dan tab Dokumen Profil Klien: dari isi barcode bila memuat
   deskripsi/tanggal, selain itu dari teks surat (perihal +
   tanggal kop "Tanggal <tgl> Perihal <deskripsi> Kepada:" gaya
   Srikandi; barcode Srikandi umumnya hanya tautan verifikasi,
   disimpan sebagai `tautan_verifikasi`). Gambar JPEG
   (DCTDecode) dan barcode satu dimensi tidak didekode; bila
   barcode/label tidak terbaca dicatat jujur "tidak terbaca",
   tidak dikarang, unggahan tetap diterima — validasi keras
   hanya format PDF + foto. Format semua field bukti + draft
   dibuktikan magic bytes isi file (PDF %PDF-, JPG, PNG, DOCX
   ZIP, DOC OLE) sesuai mimetype/ekstensi — file palsu ditolak.
3. **Draft + pilih Anev.** Baru lanjut unggah laporan Litmas draft
   (`POST /api/litmas/:id/laporan-draft`, PDF/DOC/DOCX, hanya PK
   penulis); tanpa foto+surat Srikandi ditolak server. Saat unggah
   pertama PK memilih pemeriksa Anev (pool PK Muda/Madya, jenjang
   >= penulis, bukan diri sendiri, lintas seksi boleh — v1.31);
   Litmas menjadi Selesai Draft, status laporan sedang diperiksa
   Anev, tahap Monitoring Anev. Jalur lama ditutup: assign/klaim
   anev dan tulis diskusi hanya sesudah draft terunggah/
   pemeriksaan dimulai. Putusan Anev hanya atas draft
   aktif terunggah; Catat Pelaksanaan Selesai manual alur baru
   ditolak tanpa foto+surat+draft.
4. **Revisi satu file aktif.** Anev mengunduh laporan versi aktif
   terbaru (tombol unduh menu Anev + detail Litmas; pemeriksa
   lintas caseload boleh unduh dokumen Litmas yang diskusinya
   boleh ia baca, PK lain 403), memeriksa, putusan Layak/Perlu
   Perbaikan (catatan wajib bila perbaikan, mutlak, versi yang
   diperiksa tercatat `anev_litmas.versi_diperiksa`). PK mengunggah
   revisi menggantikan file aktif sebelumnya — satu file aktif
   saja, baris + file lama dihapus, versi naik otomatis
   (`dokumen.versi`) dan tercatat permanen di ruang diskusi
   anev-PK (versi 1,2,3… + siapa/kapan). Revisi hanya sesudah
   putusan Perlu Perbaikan (satu revisi per putusan, versi
   diperiksa dibandingkan), bukan mengganti draft yang sedang
   diperiksa sebelum putusan. Revisi kembali ke
   pemeriksa yang sama; tugas Litmas utama yang berjalan adalah
   wadah revisi (tidak ada tugas perbaikan dobel alur baru).
5. **Layak -> Sidang TPP.** Layak Sidang menutup tugas PK otomatis
   (tugas Selesai sesudah lolos Anev, bukan saat draft diunggah)
   dan membuka antrean/jadwal Sidang TPP existing; sebelum Layak
   pendaftaran sidang ditolak gerbang existing. Manual Tugas
   Selesai alur baru ditolak tanpa kelengkapan + Layak.
5b. **Jadwal + pendaftaran Sidang TPP.** Operator Sidang TPP
   (fungsi OPERATOR_TPP, Admin TU cadangan operator) membuat jadwal
   sidang (jenis wajib valid Litmas/Gabungan/Izin/Pencabutan;
   tanggal + waktu + tempat/ruang wajib server untuk semua jenis,
   keterangan opsional) — pejabat baca/monitoring, Kepala
   baca-saja, PK tidak membuat jadwal. PK mendaftarkan Litmas lulus
   anev caseload sendiri ke jadwal pilihan dengan form selaras CSV
   Sidang TPP existing (jenis_usulan, asal_permohonan, rekomendasi,
   deskripsi_usulan, kelengkapan; bawaan dari Litmas); satu Litmas
   satu pendaftaran. Pendaftaran tutup otomatis turunan waktu
   server saat waktu sidang tiba; operator bisa tutup manual
   sebelum waktu atau buka lagi sesudah tutup manual/otomatis
   (tercatat siapa/kapan/catatan, buka lagi mengalahkan tutup
   otomatis sampai ditutup lagi; sidang Selesai tidak dibuka lagi).
   Terdaftar = tahap Monitoring Antrean Sidang TPP -> Sidang TPP.
5c. **Keputusan + laporan Sidang TPP.** Selesai sidang, Operator
   TPP mencatat keputusan per peserta terdaftar jadwal itu sesuai
   hasil sidang (keputusan manusia sidang, operator mencatat,
   sistem tidak memutuskan), hanya sesudah waktu sidang tiba;
   PK penulis/pemilik kasus tidak bisa mencatat keputusan
   kliennya sendiri walau memegang fungsi Operator TPP (operator
   lain yang mencatat; pesan error menyebut Operator TPP):
   keputusan existing
   Disetujui/Ditolak/Ditunda/Perlu Perbaikan/Diajukan, catatan/
   alasan (wajib Ditolak/Perlu Perbaikan), tanggal keputusan,
   tindak lanjut; tercatat siapa mencatat. Pejabat/PK hanya
   membaca. Status turunan Monitoring/finalisasi lanjut seperti
   existing. Laporan hasil Sidang TPP per jadwal (daftar peserta +
   keputusan per peserta + ringkasan) dan per peserta bisa dicetak
   (dokumen saja, kop Bapas existing) / diunduh, hanya operator,
   pejabat berwenang, dan PK peserta terkait (scope seksi/caseload
   disaring; PK lain ditolak).
6. **Diskusi permanen.** Riwayat diskusi anev-PK per Litmas tidak
   hilang sesudah Layak/Sidang/alur selesai. Baca: PK penulis +
   anev pemeriksa (termasuk penugasan selesai/pernah memutuskan) +
   pejabat berwenang scope-nya (Kepala/Kasi/Kasubsi) + Admin TU
   baca; PK lain ditolak server. Tulis hanya penulis + pemeriksa
   aktif selama pemeriksaan berjalan; sesudah Layak/masuk sidang
   riwayat baca-saja untuk semua. Kepala baca-saja mutlak,
   pejabat baca progres Monitoring/Tugas PK.
7. **UI.** Tugas Saya: checklist 6 langkah turunan server per
   tugas Litmas (Mulai+rencana, foto, surat Srikandi + hasil baca,
   draft+pemeriksa, Layak, Sidang), modal Mulai berform tanggal,
   modal Langkah Tugas (unggah bukti, unggah draft/revisi + pilih
   Anev, unduh versi aktif, diskusi, daftar sidang bila Layak).
   Tugas PK pejabat menampilkan tahap + rencana + versi draft
   baca-saja. Menu Anev menampilkan versi draft + unduh laporan.
   HP responsif.
8. `APP_VERSION` v1.65 → v1.66, satu sumber di public/app.js.
- Uji: `node tools/test-v166.mjs` (mulai tanpa/past/invalid
  rencana ditolak, selesai tanpa bukti ditolak, foto+PDF surat
  termasuk nomor terbaca, barcode QR tertanam didekode (tautan
  verifikasi + label dari teks kop surat; label dari isi barcode
  bila memuatnya; tampil checklist + tersimpan di dokumen) +
  barcode tidak terbaca jujur, celah verifikasi A–E (keputusan
  penulis-operator + sebelum waktu sidang ditolak, magic bytes
  foto semua field + draft PDF/DOCX/DOC, assign/klaim/diskusi
  sebelum draft + revisi sebelum Perlu Perbaikan ditolak, noreg
  aneh bertugas tetap gerbang vs 2026 tidak dikunci, jadwal semua
  jenis wajib waktu/tempat/jenis valid), draft
  tanpa bukti/pemeriksa ditolak, pilih anev pool/jenjang/diri
  sendiri, anev unduh + perlu perbaikan beralasan, revisi
  mengganti file+versi diskusi, layak menutup tugas + daftar
  sidang, sebelum layak sidang ditolak, scope PK lain/pejabat/
  Kepala, diskusi permanen baca sesudah layak/sidang + tulis
  ditutup, Monitoring pipeline sinkron, Litmas <=2026 tidak
  dikunci); Playwright HP alur penuh + screenshot; regresi
  v158–v165 disesuaikan hanya kunci APP_VERSION dan fixture
  Mulai/Selesai Litmas 2027 yang memang berubah gerbangnya.

## Definisi v1.67 — Bukti Pelaksanaan Satu Pintu (APP_VERSION v1.67)

Keluhan Fayhsa 15 Des 2026 20:44 WIB: bukti pelaksanaan bisa
diunggah dari banyak tempat (menu Litmas Catat Pelaksanaan, detail
alur/Monitoring, Tugas Saya) dan terasa tidak tersimpan saat
diunggah. Akar masalah hasil reproduksi: (1) modal bukti alur
menyimpan file sebagai dokumen generik "Bukti Pelaksanaan" yang
tidak dihitung checklist foto/surat Srikandi v1.66 — unggahan
"sukses" tapi langkah tetap kosong dan draft tetap terkunci;
(2) form Catat Pelaksanaan mengunggah file lalu mengubah status —
bila perubahan status ditolak gerbang draft, pesan gagal tampil
padahal file sudah tersimpan, dan form tidak pernah menampilkan
bukti yang sudah ada sehingga terlihat tidak tersimpan; (3) field
surat tugas bertanda tangan tidak memenuhi langkah surat Srikandi.
Gerbang v1.47–v1.66 utuh; tanpa perubahan skema/data lama; tanpa
detail internal di teks terlihat pengguna.

1. **Satu pintu unggah = Tugas Saya.** Foto pelaksanaan + PDF surat
   tugas Srikandi (+ catatan opsional) hanya diunggah dari Langkah
   Tugas di Tugas Saya oleh PK penulis sesudah Mulai. Server
   menegakkan: endpoint bukti pelaksanaan menolak non-penulis
   (termasuk Bagian Registrasi/pejabat/Admin TU) dan menolak alur
   baru yang tugasnya belum DIPROSES, berarahan ke Tugas Saya;
   field surat tugas bertanda tangan ditolak untuk alur baru
   (yang dihitung PDF Srikandi). Litmas <=2026 tidak dikunci
   gerbang DIPROSES (data lama), tetap hanya PK penulis.
2. **Pintu kedua ditutup.** POST bukti alur ditolak server berarahan
   Tugas Saya; bukti alur lama tetap tampil riwayat (GET/detail
   alur), tidak dihapus. Form Catat Pelaksanaan tidak lagi punya
   input file — hanya status/rekomendasi/penggalian/catatan.
3. **Tempat lain baca-saja satu sumber.** Menu Litmas (detail +
   Catat Pelaksanaan), detail alur/Monitoring, dan Profil Klien
   360 (baris Litmas + tab Dokumen) menampilkan status/bukti yang
   sama dari status pelaksanaan turunan (foto, surat Srikandi +
   label, draft) plus arahan/tombol ke Tugas Saya untuk PK
   penulis. Tidak ada form unggah bukti terpisah di tempat-tempat
   itu; tombol Bukti alur di Tugas Saya non-langkah dihapus.
4. **Tersimpan terbukti, gagal jujur.** Unggah di Langkah Tugas
   hanya dinyatakan sukses bila respons server membuktikan foto/
   surat tercatat di checklist; sesudah unggah checklist dimuat
   ulang dari server dan bukti tampil kembali di Tugas Saya,
   Litmas/alur/Profil 360, dan tab Dokumen. Gagal unggah = pesan
   jelas bahwa bukti tidak tersimpan, tidak pura-pura sukses.
5. `APP_VERSION` v1.66 → v1.67, satu sumber di public/app.js.
- Uji: `node tools/test-v167.mjs` (reproduksi akar bug pintu alur/
  Catat Pelaksanaan ditutup, unggah Langkah Tugas tersimpan di
  file+DB dan tampil sesudah muat ulang checklist/Profil 360/tab
  Dokumen/alur, non-penulis/Registrasi/pejabat ditolak, belum
  Mulai ditolak, surat bertanda tangan alur baru ditolak, POST
  alur bukti ditolak + riwayat lama tetap tampil, gagal format
  tidak tersimpan, UI statis satu pintu); Playwright HP unggah
  bukti Tugas Saya tersimpan+tampil lagi + Litmas/alur tanpa
  unggah terpisah; regresi v158–v166 disesuaikan hanya kunci
  APP_VERSION.

## Definisi v1.68 — Dropdown Seragam Berisi (APP_VERSION v1.68)

Keluhan Fayhsa 15 Des 2026 21:06 WIB (screenshot Wizard Registrasi
HP): dropdown tidak seragam seperti Agama (select asli), dropdown
lain tidak ada list-nya — Pekerjaan/Pendidikan tampil placeholder
kosong. Audit semua dropdown (135 `<select>`, 17 input datalist
referensi + datalist inline pegawai/pelanggaran/unsur/pasal, picker
klien/Litmas, searchable-select >=8 opsi v1.35, gaya satu token
v1.55). Akar list kosong: (1) input+datalist native di HP tidak
menampilkan daftar saat diketuk — baru menyarankan sesudah mengetik
dengan gaya bawaan peramban, jadi terlihat kosong berplaceholder;
(2) `loadRefs` lama 17 permintaan berurutan dan menu sudah bisa
diklik sebelum selesai — wizard/form yang dibuka duluan dirender
dari REFS kosong (select hanya placeholder, datalist belum dibuat)
dan tidak diisi ulang sesudah referensi tiba; (3) endpoint
`/api/ref-form/*` tanpa page/limit terpotong LIMIT 500, referensi
UPT/APH 649 baris kehilangan ekornya diam-diam. Gerbang
v1.47–v1.67 utuh; tanpa perubahan skema/data; tanpa detail internal
di teks terlihat pengguna.

1. **Dropdown saran satu gaya.** Semua `input[list]` (Pekerjaan,
   Pendidikan, Hubungan, Kelurahan penjamin, Pemohon/Asal UPT-APH,
   Bapas asal/tujuan, pangkat/jabatan/unit pegawai, jenis
   pelanggaran, unsur kelompok, pasal tindak pidana, ubah data)
   dibungkus panel daftar yang sama dengan select bisa-diketik
   (token `--dd-*` v1.55, item sama): ketuk langsung membuka
   seluruh daftar, mengetik menyaring, panah/Enter/Escape jalan,
   panel membuka ke atas bila ruang bawah sempit dan wadah terbuka
   diangkat di atas kartu/modal sesudahnya di HP. Isian bebas tetap
   boleh — nilai lama di luar daftar tidak hilang; nilai terkirim
   sama persis. Daftar dibaca ulang tiap panel dibuka; bila belum
   termuat, panel memuat referensi lalu menggambar ulang tanpa
   menutup form.
2. **Referensi termuat sebelum form.** `loadRefs` paralel satu
   janji bersama (`pastikanRefForm`): semua `/api/ref-form/*`
   (wilayah, lapas/rutan, program, mitra, tindak pidana, UPT/APH,
   pendidikan 42, pekerjaan 130, hubungan, jenis Litmas, penerbit,
   alasan pencabutan) + daftar PK + jenis Litmas jalan bersamaan,
   kunci yang gagal dicoba lagi pada panggilan berikutnya (tidak
   kosong selamanya). Wizard Registrasi menunggu referensi sebelum
   dirender; modal memicu muat di latar. Berlaku semua peran
   termasuk PK (jalur form v1.63, menu Referensi tetap tertutup PK).
   Batas potong endpoint form dinaikkan 500 → 5000 supaya daftar
   dropdown utuh (UPT/APH 649 tampil semua, panel menampilkan 80
   pertama + catatan ketik untuk menyaring).
3. **List langsung satu sumber.** Agama satu daftar
   (`AGAMA_LIST`/`agamaOptions`) untuk wizard klien, penjamin, dan
   ubah data Perbaikan — nilai agama lama di luar daftar tetap
   terpilih. Ubah data: Pekerjaan/Pendidikan/Hubungan/Pemohon/UPT
   asal jadi dropdown saran referensi yang sama (bukan teks polos).
   `opt()`/`opsiNamaRef()` (kelurahan, mitra, PK, penerbit):
   nilai lama yang tidak ada di daftar tetap tampil terpilih;
   daftar penerbit kosong berlabel jujur, bukan placeholder diam.
   Placeholder saran seragam "Pilih / ketik …".
4. **Searchable select dipertahankan.** Select >=8 opsi tetap bisa
   diketik (v1.35), kini panelnya ikut membuka ke atas, batas tampil
   80 + catatan jumlah, `aria-expanded` sinkron saat ditutup dari
   luar. Select yang diisi async dari data (antrean sidang, calon
   anev, pelanggaran terkait, tahun) tetap placeholder jujur
   "Memuat…/— Pilih —" sampai datanya tiba, lalu ikut searchable
   bila >=8 opsi.
5. **Pasal & Asal Lapas/Rutan termasuk.** Dropdown Pasal (tindak
   pidana) panel saran yang sama: ketuk langsung berisi daftar
   referensi, ketik nomor pasal atau nama tindak pidana menyaring,
   pilih mengisi pasal + tautan referensi. Asal Lapas/Rutan daftar
   khusus UPT pemasyarakatan (Lapas/Rutan/LPKA dari referensi
   UPT/APH yang sama, bukan seluruh APH) di wizard dan ubah data;
   Pemohon tetap daftar UPT/APH penuh.
6. **Satu field perkara.** Keluhan lanjutan Fayhsa: perkara dan
   tindak pidana kenapa dua, pasal juga dua field. Audit: wizard
   Data Klien dan form Litmas punya empat isian satu hal — Tindak
   pidana (otomatis), Pasal, Perkara utama, UU/KUHP; Profil 360/
   cetak/pendampingan menampilkan empat baris; ubah data Perbaikan
   tiga field teks; modal Ubah Data Perkara malah tanpa field
   pasal. Kini satu field **Pasal & tindak pidana** per konteks
   (wizard, Litmas, Ubah Data Perkara, Perbaikan): satu dropdown
   referensi, tindak pidana/UU/kategori turunan server dari baris
   terpilih. Pemetaan lama → tunggal: `pasal` + `ref_tindak_pidana_id`
   = field tunggal; `tindak_pidana_id`/`kategori_tindak_pidana`/`uu`
   turunan referensi; `perkara_utama` (perkara utama/juncto CSV)
   tidak lagi diisi form baru tetapi nilai lama tetap tersimpan,
   tampil berlabel "(data lama/juncto)" di Profil/cetak/pendampingan
   dan sebagai catatan lama di form, tidak ditimpa simpan form
   (field tidak dikirim). Backfill migrasi v1.68 menautkan
   `ref_tindak_pidana_id` yang kosong dari pasal/UU/nama perkara
   lama yang cocok persis; teks lama tidak diubah, yang ambigu
   dibiarkan. Kolom lama tidak dihapus. Referensi master tindak
   pidana tetap memuat perkara/tindak_pidana/nama_baku sebagai
   kolom pencarian/label historis (bukan field form klien).
7. **Tanggal tahapan pidana lengkap berlabel benar.** Set yang
   sama di wizard Data Klien, Assign Layanan, Ubah Assign, form
   Litmas, dan Profil 360: **Mulai Ditahan, 1/3 Masa Pidana,
   1/2 Masa Pidana, 2/3 Masa Pidana (manual dari surat Lapas),
   Ekspirasi (tanggal akhir)**. Tanggal mulai/akhir ambigu di
   wizard Data Klien diganti set ini (ekspirasi = `tgl_akhir`,
   tahapan tersimpan di kedudukan; periode pembimbingan tetap
   tanggal mulai layanan di Assign). 2/3 MANUAL dari surat Lapas,
   dilarang dihitung otomatis di mana pun; tahapan lain mengikuti
   aturan existing (manual dari surat, urutan divalidasi server),
   tidak ada hitungan baru. Nilai lama tetap tampil; kosong tidak
   menghapus tahapan lama.
8. **Penunjukan PK di langkah Assign Layanan saja.** Wizard
   registrasi tiga langkah: Data Klien → Penjamin → Assign
   Layanan + Penunjukan PK; langkah Penunjukan PK terpisah
   dihapus. Pilih PK/jenis tugas/deskripsi/tenggat ada di langkah
   Assign; tombol utama assign + penunjukan + selesai satu klik
   (PK wajib dipilih sebelum assign), tombol kedua assign saja
   untuk menambah layanan lain lalu selesai dari langkah yang
   sama. Sprint/WA pengingat tetap terpicu satu kali dari
   penunjukan itu (satu pintu v1.50: data/tugas/sprint/WA orang
   sama), gerbang Registrasi tetap, tahap turunan registrasi
   (LAYANAN → PK_DITUGASKAN → SELESAI) tidak berubah.
9. **Dokumen usulan wajib saat Assign Layanan.** Mandatory UI +
   server untuk assign baru: tanpa lampiran assign ditolak pesan
   jelas. Berkas (PDF/JPG/PNG maks 10 MB, pola dokumen existing)
   diunggah satu pintu sebagai jenis khusus Dokumen Usulan,
   tersimpan di dokumen klien, tertaut episode (kedudukan +
   Litmas bila ada), tampil di tab Dokumen Profil Klien 360 dan
   baris episode Riwayat Kedudukan; satu dokumen satu episode.
   Assign lama/historis, ubah assign, dan impor tidak dikunci
   mundur. Helper test lama v158–v167 mengunggah usulan contoh
   sebelum assign; bukti penolakan tanpa lampiran di test-v168.
10. **Penjamin wajib klien dulu, satu penjamin aktif.** Penjamin
    hanya bisa didaftarkan sesudah klien dipilih/terdaftar:
    gerbang UI (wizard, Profil Klien 360) dan server (API menolak
    penjamin tanpa klien sah berpesan jelas). Klien yang sudah
    punya penjamin bisa ditambah penjamin, tetapi satu saja yang
    aktif: penjamin baru/dipilih jadi aktif, yang lama jadi
    riwayat Tidak Aktif (tidak dihapus), ditegakkan atomik di
    semua jalur tambah/pilih penjamin lama; label Aktif vs
    Tidak Aktif (riwayat) jelas di Profil Klien 360 dan wizard.
11. **Tab wizard bebas diklik.** Tab Klien, Penjamin, Layanan
    bisa diklik bolak-balik tanpa terkunci urutan/isian
    sebelumnya; isian belum tersimpan tidak hilang saat pindah
    tab. Validasi ditegakkan saat simpan/assign — termasuk
    penjamin wajib klien dipilih dan dokumen usulan wajib saat
    assign: tab boleh dibuka dan isian disiapkan, simpan yang
    ditolak berarahan bila syarat belum terpenuhi.
12. `APP_VERSION` v1.67 → v1.68, satu sumber di public/app.js.
- Uji: `node tools/test-v168.mjs` (statis komponen saran/paralel/
  agama satu sumber/nilai lama, sandbox: ref-form PK+Registrasi
  pendidikan 42/pekerjaan 130/hubungan/UPT-APH 649 utuh/penerbit/
  wilayah/mitra/program/jenis Litmas berisi, menu Referensi PK
  tetap 403); Playwright HP 390x844 wizard Pekerjaan/Pendidikan
  ketuk berisi + pilih + ketik saring, penjamin, panel tidak
  ketimpa kartu, screenshot v168-*.png (termasuk Pasal berisi, Asal Lapas/Rutan,
tahapan pidana); bukti satu field perkara + data lama utuh +
backfill + tahapan tersimpan; regresi v158–v167
  disesuaikan hanya kunci APP_VERSION.

### Penyesuaian v1.68 — Perkara & program hanya di Assign Layanan (Fayhsa 15 Des 2026 21:40 WIB, APP_VERSION tetap v1.68)

- **Satu field satu tempat.** Semua field perkara/program — lama
  pidana, perkara lain (+rincian perkara tambahan 1–2), Pasal &
  tindak pidana (satu field v1.68, tindak/UU/kategori otomatis),
  jenis program, asal UPT (Lapas/Rutan), vonis pidana, nomor +
  tanggal putusan, no register Lapas/Rutan, denda, subsider pidana,
  uang pengganti, subsider uang pengganti, Mulai Ditahan, 1/3, 1/2,
  2/3 (manual surat Lapas), Ekspirasi — HANYA di langkah Assign
  Layanan wizard. Data Klien tinggal identitas + alamat (residivis/
  riwayat medis tetap identitas). Perkara utama/UU lama tetap data
  lama terbaca (catatan lama), tidak jadi field baru.
- **Jenis program turunan jenis layanan** di Assign (ditampilkan,
  bukan pilihan kedua yang bisa tidak selaras); jam + mitra kerja
  sosial dan masa + jenis pengawasan kondisional programnya di
  langkah yang sama. Klien baru wizard lahir tanpa program
  (`jenis_program=''`, kolom lama NOT NULL) dan tanpa kedudukan
  bayangan — episode + program lahir sekali di Assign
  (`aktifkanKedudukan` menyelaraskan `klien.jenis_program`). Jalur
  historis/impor/perbaikan yang mengirim program tidak berubah.
  Penjamin wajib mengikuti jenis layanan terpilih/program klien lama.
- **Di dalam Assign tidak ada field dobel** (audit Fayhsa lanjutan):
  Pemohon satu-satunya di Penyerahan Berkas (Pemohon Litmas +
  Asal permintaan dobel dihapus; pemohon yang sama mengisi
  pemohon Litmas + asal permintaan pendampingan di server); nomor/
  tanggal surat masuk, surat permintaan, dan surat pelimpahan
  masing-masing sekali (field surat permintaan/pelimpahan yang
  nyasar di modal Ubah Assign — termasuk referensi `jenis` tak
  terdefinisi yang membuat modal itu gagal dibuka — dipindah ke
  Assign). Tanggal mulai layanan ≠ Mulai Ditahan; Ekspirasi ≠
  tanggal akhir After Care (kondisional); nomor dasar hukum
  (SK/penetapan, kondisional) ≠ nomor putusan perkara.
- **Simpan satu tempat, prefill data lama.** Assign/Ubah Assign
  menyimpan field perkara ke kolom klien yang sama lewat
  `simpanPerkaraKlien` (kunci tidak dikirim = data lama utuh; kosong
  sengaja = dikosongkan; perkara_utama lama tidak ditimpa);
  ekspirasi juga ke `klien.tgl_akhir`, tahapan ke kedudukan episode.
  Form Assign terisi prefill dari data klien lama + tahapan
  kedudukan terakhir, jadi klien lama yang di-assign layanan baru
  tidak kehilangan perkara. Modal Ubah Data Perkara Profil 360
  memakai set yang sama untuk koreksi (termasuk lama pidana/asal/
  vonis/putusan/perkara lain). Mandatory/dokumen usulan wajib/
  penunjukan PK di Assign tidak berubah; 2/3 tetap manual.
- Uji: `tools/test-v168.mjs` diperluas (statis Data Klien bersih +
  Assign tanpa dobel, sandbox klien tanpa program → assign perkara
  lengkap tersimpan → assign berikutnya tanpa kunci perkara tidak
  menghapus data lama); Playwright HP `test-v168b-hp.mjs`
  (Data Klien tanpa perkara, Assign lengkap label/id unik + assign
  + penunjukan tersimpan, prefill klien lama, screenshot v168b-*.png);
  regresi v158–v167.

## Definisi v1.69 — Hubungan Penjamin Bersih (APP_VERSION v1.69)

Keluhan Fayhsa 15 Des 2026 22:01 WIB: daftar hubungan penjamin
dobel dan terlalu banyak — referensi Hubungan Penjamin 49 baris,
mis. 'Anak Kandung' vs 'Anak Kandung Klien'. Audit seed +
pemakaian agregat DB terintegrasi: yang dominan Ibu Kandung, Ayah
Kandung, Saudara Kandung, Istri, Kakak/Adik Kandung, Anak Kandung,
Sepupu, Paman, Bibi; varian sufiks 'Klien'/'Anak', sinonim
Tante=Bibi, sepupu/ipar bertingkat, dan label PK/Yayasan/Pengacara
juga benar-benar dipakai. Gerbang v1.47–v1.68 utuh; tanpa detail
internal di teks terlihat pengguna.

1. **Satu label satu makna, 33 label kanonis.** Suami, Istri, Ayah,
   Ibu, Orang Tua, Ayah Tiri, Ibu Tiri, Ayah Angkat, Ibu Angkat,
   Anak Kandung, Anak Tiri, Kakak, Adik, Saudara Kandung, Saudara
   Tiri, Kakek, Nenek, Cucu, Paman, Bibi, Keponakan, Sepupu,
   Mertua, Menantu, Ipar, Wali, Tetangga, Teman, Keluarga Lainnya,
   Pihak Yayasan, Pengacara, Pembimbing Kemasyarakatan, Lainnya —
   urutan tampil ini (`ref_hubungan.urutan`, seed
   `db/ref-hubungan.json` sama persis, seed segar hanya daftar
   bersih). Label yang maknanya memang beda dipertahankan (tiri/
   angkat vs kandung, Kakak/Adik vs Saudara Kandung generik,
   Keponakan, Pihak Yayasan, Pengacara, Pembimbing
   Kemasyarakatan).
2. **Pemetaan gabung varian → kanonis.** Sufiks 'Klien'/'Anak'
   dibuang (Anak Kandung Klien/Anak/Anak Klien → Anak Kandung;
   Ibu/Ayah Kandung (Klien), Ibu/Ayah Anak → Ibu/Ayah; Istri/
   Suami Klien → Istri/Suami; Nenek Anak/Kandung → Nenek);
   Kakak/Adik Kandung → Kakak/Adik; Saudara → Saudara Kandung;
   Tante → Bibi; Kakak/Adik/Saudara Sepupu → Sepupu; Kakak/Adik/
   Saudara Ipar (+ saudara istri/suami) → Ipar; Ibu/Ayah Mertua →
   Mertua; Anak Menantu → Menantu; Keluarga → Keluarga Lainnya;
   Ketua/Pengelola/Penanggung Jawab Yayasan → Pihak Yayasan;
   PK/PK Bapas dsb. → Pembimbing Kemasyarakatan; typo ejaan
   dikenal (isteri, sepupuh, adik kandungg, dsb.) ikut kanonis.
   Satu peta `PETA_VARIAN_HUBUNGAN_V169` dipakai migrasi, impor/
   perbaikan (`VARIAN_REF.hubungan`), dan simpan penjamin.
3. **Migrasi idempoten saat start** (`migrateV169`, satu
   transaksi): label kanonis dilengkapi + urutan diset, teks
   hubungan tersimpan (`penjamin.hubungan`,
   `klien.penjamin_hubungan`, `litmas.penjamin_hubungan`)
   dipindah ke label kanonis, baris referensi varian digabung/
   dihapus dari daftar. Baris penjamin tidak pernah dihapus;
   baris referensi buatan Admin TU di luar peta varian tidak
   disentuh; nilai teks di luar peta (mis. pekerjaan yang nyasar
   ke kolom hubungan) tidak diubah — tetap terbaca apa adanya.
   Start ulang tidak mengubah apa-apa lagi (idempoten).
4. **Dropdown ringkas semua form.** Wizard penjamin, tambah/
   ubah penjamin Profil 360, dan ubah data Perbaikan memakai
   daftar bersih yang sama (`dl-hubungan` dari referensi,
   urutan kanonis); nilai lama di luar daftar tetap tampil
   terbaca di field-nya (isian bebas v1.68 utuh). Varian dikenal
   yang diketik manual disimpan sebagai label kanonis
   (`kanonisHubunganPenjamin` di simpan penjamin + jalur
   penjamin klien/Litmas), dan Admin TU tidak bisa menambah
   baris referensi varian yang sudah digabung (ditolak berarahan
   ke label kanonisnya).
5. **NIK penjamin 16 digit** (tambahan Fayhsa 15 Des 2026
   22:04 WIB): field No KTP penjamin (wizard + tambah/ubah
   Profil 360, satu form `penjaminFormHTML`) hanya menerima
   angka maks 16 digit saat diketik (`inputmode=numeric`,
   `maxlength=16`, saring non-angka); server menolak No KTP
   terisi yang bukan tepat 16 digit angka di tambah/ubah
   penjamin dan jalur Litmas ber-penjamin langsung. Kosong
   tetap boleh. NIK lama yang tidak valid tetap tampil terbaca
   dan tidak mengunci form: ubah field lain dengan NIK lama
   yang sama persis tetap diterima, impor/perbaikan data lama
   tidak ditolak retroaktif.
6. **Kartu Litmas Profil 360 rapi di HP** (tambahan Fayhsa
   15 Des 2026 22:17 WIB, screenshot tab Litmas): teks terjepit
   satu kata per baris + tombol menimpa nomor Litmas karena
   wadah tombol menyita lebar baris. Pola baris kedudukan v1.38:
   nomor+badge di judul yang melipat (`litmas-judul`), isi
   `flex:1 1 260px`, tombol wadah aksi sendiri (`litmas-aksi`);
   di HP (≤640px) kartu jadi kolom — isi lebar penuh, tombol
   baris penuh di bawahnya, tidak menimpa nomor.
7. `APP_VERSION` v1.68 → v1.69, satu sumber di public/app.js.
- Uji: `node tools/test-v169.mjs` (statis daftar/peta/seed,
  sandbox segar 33 label berurutan tanpa duplikat untuk
  Registrasi+PK, simpan penjamin varian → kanonis, nilai luar
  daftar utuh, tolak referensi varian, migrasi DB lama buatan
  49 baris + teks varian → bersih + idempoten restart);
  salinan DB terintegrasi sebelum/sesudah dihitung agregat;
  Playwright HP `test-v169-hp.mjs` dropdown hubungan wizard
  ringkas tanpa duplikat + kartu Litmas Profil 360 (teks
  mengalir, tombol tidak menimpa nomor, screenshot v169-*.png); regresi v158–v168 disesuaikan hanya
  kunci APP_VERSION (+ hitungan hubungan v168).

## Definisi v1.70 — Pengingat H-7 Hari Kerja (APP_VERSION v1.70)

Keputusan Fayhsa 16 Des 2026: pengingat H-7 pengakhiran masa
bimbingan yang jatuh Sabtu/Minggu/libur nasional/cuti bersama
DIMAJUKAN ke hari kerja sebelumnya. Contoh: klien berakhir
31 Des 2026–3 Jan 2027, H-7 kalender jatuh 24–27 Des 2026
(24 cuti bersama, 25 Natal, 26–27 akhir pekan) → pengingat
Rabu 23 Des 2026. Gerbang v1.47–v1.69 utuh; tanpa perubahan
skema/data; tanpa detail internal di teks terlihat pengguna.

1. **Satu helper bersama.** `tanggalPengingatH7(tgl_akhir)` di
   server.js dan cerminnya di public/app.js: H-7 kalender dari
   tanggal akhir, lalu mundur terus sampai hari kerja menurut
   kalender libur SKB existing (hari-libur-skb-2026-2027.json /
   /hari-libur-skb.js, pola v1.16 tambahHariKerja/sisaHariKerja;
   cuti bersama = non-kerja). H-7 yang sudah hari kerja tidak
   berubah. Tanggal tidak sah → kosong/null. Hanya tanggal
   pengingat yang berubah — tanggal akhir/ekspirasi itu sendiri
   dan deadline Litmas tidak diubah.
2. **Semua permukaan H-7 pengakhiran satu tanggal yang sama**
   (audit pemakai hitungan tgl_akhir-7: hanya tiga permukaan ini;
   sapu pengingat WhatsApp hanya tenggat Litmas H-3/H-1/lewat,
   tidak ada jalur H-7 pengakhiran, jadi tidak berubah):
   Profil Klien 360 (bagian Pengakhiran, berlabel "dimajukan ke
   hari kerja sebelumnya" bila memang dimajukan; helper lama
   kurangHariKalender dihapus), Agenda (item Pengingat
   Pengakhiran (H-7) bertanggal pengingat hasil penyesuaian,
   judul menyebut jatuh tempo + dimajukan bila berlaku; hanya
   klien aktif turunan seperti sebelumnya), dan Beranda
   (daftar klien mendekati akhir bimbingan menampilkan
   Pengingat H-7 dari server `tgl_pengingat_h7`; hitungan
   `pengakhiranH7` = pengingat H-7 hasil penyesuaian sudah
   jatuh tempo dan masa bimbingan belum berakhir — setara
   jendela lama tgl_akhir [hari ini, hari ini+7] sebelum
   penyesuaian hari kerja, sehingga hitungan muncul tepat pada
   tanggal pengingat yang sama dengan Agenda/Profil 360).
   Cetak laporan klien hanya memuat periode pembimbingan,
   bukan tanggal H-7, jadi tidak berubah.
3. `APP_VERSION` v1.69 → v1.70, satu sumber di public/app.js.
- Uji: `node tools/test-v170.mjs` (contoh 31 Des 2026–3 Jan 2027
  → 23 Des 2026, H-7 hari kerja biasa tidak berubah, H-7
  Sabtu/Minggu biasa dimajukan Jumat, H-7 libur tunggal
  dimajukan, tanggal tidak sah kosong, cermin browser = server
  = Agenda = Beranda untuk klien contoh yang sama, hitungan
  Beranda pengingat jatuh tempo, tanggal akhir tidak berubah);
  Playwright HP Profil 360/Agenda/Beranda klien contoh berakhir
  31 Des 2026 menampilkan pengingat 23 Des 2026, screenshot
  v170-*.png; regresi v158–v169 disesuaikan hanya kunci
  APP_VERSION.

## Definisi v1.71 — Tombol Unggah Bukti Pelaksanaan Jelas (APP_VERSION v1.71)

Keluhan Fayhsa 16 Des 2026 14:31 WIB: "Kok gak ada field upload
bukti pelaksanaan pk?" Akar hasil reproduksi Playwright HP
(salinan uji, Litmas 2027 sah + Litmas 2026): alur sah 2027
benar — sesudah Mulai + rencana tanggal modal Langkah Tugas
terbuka otomatis dan field foto (`#mLangkahFoto`) + surat
Srikandi (`#mLangkahSurat`) tampil terjangkau. Yang hilang/
sulit ditemukan: (1) tugas Litmas 2027 yang belum Mulai hanya
bertombol "▶ Mulai" tanpa menyebut bukti, jadi field unggah
tidak terlihat sebelum Mulai; (2) tugas Litmas 2026 ke bawah
— hampir semua tugas nyata sebelum produksi 2027 — tidak
punya tombol/field bukti sama sekali di Tugas Saya (hanya
"✓ Tugas Selesai"), padahal server sejak v1.67 menerima
unggahan bukti PK penulis untuk Litmas <=2026 tanpa kunci
DIPROSES; pintu satu-satunya itu memang belum ada di UI;
(3) tombol alur 2027 sesudah Mulai hanya berlabel "Langkah
Tugas" tanpa kata bukti pelaksanaan. Gerbang v1.47–v1.70
utuh; tanpa perubahan server/skema/data; satu pintu unggah
tetap Tugas Saya oleh PK penulis (v1.67), tempat lain
baca-saja.

1. **Tombol bernama bukti di tiap tugas Litmas belum selesai.**
   Tugas Saya: Litmas 2027 ke atas sesudah Mulai bertombol
   utama "📎 Unggah Bukti Pelaksanaan" (sebelumnya "Langkah
   Tugas"); sebelum Mulai tombolnya "▶ Mulai + Unggah Bukti
   Pelaksanaan" (Mulai + rencana tanggal dulu, lalu modal
   bukti terbuka otomatis seperti v1.66). Litmas 2026 ke
   bawah (BARU/DIPROSES) kini juga bertombol "📎 Unggah Bukti
   Pelaksanaan" membuka modal yang sama dalam bentuk
   bukti-saja: field foto JPG/PNG + PDF surat tugas Srikandi
   + catatan, status foto/surat yang sudah ada, tanpa seksi
   draft/Anev/diskusi (Litmas <=2026 dianggap lulus anev,
   v1.66) dan tanpa kunci Mulai. Tugas non-Litmas dan tugas
   Selesai tidak bertombol bukti. Judul modal "Unggah Bukti
   Pelaksanaan — Langkah Tugas …".
2. **Arahan menyebut nama tombolnya.** Petunjuk bawah Tugas
   Saya, bukti baca-saja Litmas/alur, dan baris Litmas Profil
   Klien 360 menyebut "tombol 📎 Unggah Bukti Pelaksanaan"
   supaya field-nya ketemu dari tempat mana pun PK mulai.
3. `APP_VERSION` v1.70 → v1.71, satu sumber di public/app.js.
- Uji: `node tools/test-v171.mjs` (UI statis tombol/modal
  bukti dua cabang alur, satu fetch bukti-pelaksanaan tetap,
  unggah bukti Litmas 2026 oleh penulis tersimpan + tampil
  checklist, non-penulis ditolak, Litmas 2027 belum Mulai
  tetap ditolak server, sesudah Mulai+rencana unggah
  tersimpan); Playwright HP alur penuh Mulai → field tampil
  → unggah foto+PDF → tersimpan tampil reload + tombol bukti
  Litmas 2026, screenshot v171-*.png; regresi v158–v170
  disesuaikan hanya kunci APP_VERSION.

### Penyesuaian v1.71 — Jabatan PK Jenjang Lengkap (APP_VERSION tetap v1.71)

Fayhsa 16 Des 2026 15:16 WIB: nama Fayhsa, pangkat/golongan
Penata Tingkat I (III/d), jabatan tertulis "Pembimbing
Kemasyarakatan" mestinya Pembimbing Kemasyarakatan Ahli Muda;
NIP kosong/tidak diketahui — tidak dikarang. Disesuaikan untuk
SEMUA PK, konsisten profil, daftar user, sprint (surat perintah),
dan pool anev. Kode jenjang + eligibility anev tidak berubah;
tanpa detail internal di teks terlihat pengguna.

1. **Label kanonis satu sumber** server (`JABATAN_LABEL`) +
   frontend (`JABATAN_LABEL_FE`): PK_PERTAMA=Pembimbing
   Kemasyarakatan Ahli Pertama, PK_MUDA=…Ahli Muda,
   PK_MADYA=…Ahli Madya, PK_UTAMA=…Ahli Utama.
   `REF_JABATAN_PEGAWAI` opsi PK bentuk Ahli lengkap; teks terlihat
   jabatan PK Muda/Madya (pool/pesan/form anev, matriks) menjadi
   Ahli Muda/Ahli Madya.
2. **Jenjang efektif satu helper server** (`jenjangEfektifPK`,
   dipakai `peringkatJabatan`, `pub()`/Profil Saya, `/api/users`,
   sprint lokal/SPD, placeholder Apps Script `jabatan_pk`
   (JabatanPK), surat tugas cetak, calon/pool/beban anev,
   Monitoring perPK `jabatan_label`): jabatan_fungsional valid >
   varian teks jabatan lama (Pembimbing Kemasyarakatan [Ahli]
   Pertama/Muda/Madya/Utama, PK [Ahli] …) > pangkat/golongan
   (III/a–III/b Ahli Pertama, III/c–III/d Ahli Muda, IV/a–IV/c
   Ahli Madya, IV/d–IV/e Ahli Utama) > bawaan Ahli Pertama.
   Profil Saya satu baris Jabatan label lengkap (tanpa dobel
   Jabatan fungsional+Jabatan sama); daftar user kolom Jabatan
   label lengkap PK (pencarian kena), tanpa label jenjang dobel
   di kolom peran.
3. **Migrasi idempoten saat start** (`migrateV171`): semua peran
   PK jabatan_fungsional diisi jenjang efektif + `users.jabatan`
   dikanonisasi label lengkapnya; khusus akun seed
   username fayhsa + nama Fayhsa + peran PK HANYA bila data lama/
   generik (jabatan_fungsional kosong + pangkat kosong/III/d +
   jabatan kosong/generik/Ahli Muda lama) pangkat/golongan
   Penata Tingkat I (III/d), PK_MUDA, jabatan Ahli Muda — NIP
   tidak disentuh. Bila jabatan_fungsional valid lain/pangkat
   golongan lain (mis. naik Ahli Madya IV/a) jenjang efektif
   dihormati, tidak dikembalikan. Non-PK tidak diubah. Seed segar sama (Fayhsa
   III/d Ahli Muda NIP kosong; pk_anak contoh Ahli Pertama tanpa
   pangkat/NIP karangan).
4. **Create/update user**: peran PK selalu tersimpan jenjang
   efektif + jabatan label lengkap (jenjang terpilih/teks
   jabatan/pangkat/bawaan), walau form generik/lama; non-PK
   jabatan_fungsional null + jabatan teks apa adanya. Form user
   opsi jenjang label lengkap, nilai jabatan PK tampil kanonis,
   hint jabatan PK otomatis mengikuti jenjang.
5. **Tombol tugas rapi + satu tombol sprint** (screenshot Fayhsa
   16 Des 2026, permukaan Tugas Saya/sprint): label 'Sprint Lokal
   (Cadangan)', 'Tambah Sprint Lokal (Cadangan)', badge 'Lokal
   (Cadangan)'/'Google Docs', dan 'Buka Draft Sprint' dihapus dari
   permukaan tugas/Litmas/alur/monitoring/pengingat — link draft
   cukup SATU tombol 'Surat Perintah (Sprint) DRAFT' (TERBIT bila
   sudah terbit) membuka draft bila ada, bila tidak ada halaman
   sprint existing tanpa label cadangan; Upload Scan TTD
   Registrasi/Admin TU tetap bila DRAFT. Tombol '✓ Tugas Selesai'
   manual hanya untuk tugas non-Litmas DIPROSES di Tugas Saya;
   tugas Litmas tanpa tombol selesai manual — penyelesaian
   mengikuti urutan berjenjang langkah tugas (Litmas 2026 ke
   bawah lewat Catat Pelaksanaan), status selesai tetap turunan
   langkah/Litmas existing (gerbang server tidak dilonggarkan).
   Aksi tugas di HP grid dua kolom (aksi utama lebar penuh).
6. `APP_VERSION` tetap v1.71, satu sumber di public/app.js.
7. **Mode Simulasi** (Fayhsa 16 Des 2026): saklar hanya env saat
   server start `MONALISA_MODE_SIMULASI=1`; default mati = produksi
   persis (Litmas ≤2026 dianggap lulus anev/selesai turunan, data
   historis tidak terkunci massal). ON: `anevDianggapLulus` false,
   `alurBaru` true semua tahun — Mulai+rencana, bukti foto+surat
   Srikandi, draft+pilih anev, revisi, Layak baru daftar Sidang
   TPP berlaku juga Litmas ≤2026; antrean Anev/MENUNGGU_ANEV,
   pengingat, tahap turunan JS+SQL, Litmas berjalan/dianggap
   selesai, antrean TPP konsisten tanpa gerbang tahun (termasuk
   migrasi v1.31 tidak membatalkan penugasan anev ≤2026 saat ON).
   Banner jelas sesudah login "Mode Simulasi — alur penuh Anev +
   Sidang TPP untuk semua tahun"; flag `mode_simulasi` di
   `pub()`/`/api/me`; teks UI ≤2026 menyesuaikan flag. Aktifkan:
   Termux `MONALISA_MODE_SIMULASI=1 node server.js`; PowerShell
   `$env:MONALISA_MODE_SIMULASI="1"; node server.js` (matikan:
   start ulang tanpa env itu).
- Uji: `node tools/test-v171.mjs` diperluas (seed Fayhsa profil
  III/d Ahli Muda NIP kosong, create/update PK tiap jenjang +
  derivasi pangkat/teks lama, daftar user label, placeholder
  JabatanPK `dataPlaceholderSprint`→`jabatan_pk` eksplisit untuk
  Fayhsa Ahli Muda + jenjang lain/derivasi pangkat lewat mock
  Apps Script lokal + sprint lokal/SPD, calon anev label Ahli
  Muda/Madya, migrasi DB lama generik/pangkat + Fayhsa generik
  → kanonis sesudah restart sandbox sama; statis label terlarang
  sprint/tombol Tugas Selesai tidak tampil + satu tombol sprint);
  Playwright HP 390×844 Tugas Saya screenshot v171-tugas-saya-hp.png;
  regresi v166–v170.

## Definisi v1.72 — Daftar Anev Bisa Dipilih (APP_VERSION v1.72)

Keluhan Fayhsa 16 Des 2026: "anevnya belum ada yang bisa dipilih"
saat Litmas 2026 Mode Simulasi unggah draft. Akar hasil reproduksi
Mode Simulasi (`MONALISA_MODE_SIMULASI=1`, Litmas 2026): endpoint
calon benar menurut aturan, tetapi pool-nya memang kosong untuk
penulis Fayhsa — seed contoh hanya Fayhsa (Ahli Muda, dikecualikan
karena penulis tidak boleh memeriksa sendiri) + pk_anak (Ahli
Pertama, di bawah jenjang penulis), jadi `calon: []` dan dropdown
hanya placeholder. Penulis pk_anak bisa memilih Fayhsa. Di DB
nyata keadaan sama bila Fayhsa satu-satunya Ahli Muda/Madya yang
terdata (PK lain jenjangnya belum terisi = bawaan Ahli Pertama).
Aturan anev TIDAK dilonggarkan: pool tetap Ahli Muda/Madya,
jenjang pemeriksa >= penulis, bukan diri sendiri, hasil mutlak.

1. **Akun pemeriksa contoh khusus simulasi**
   (`AKUN_ANEV_CONTOH_V172`): `anev_muda` = Pemeriksa Anev Ahli
   Muda (CONTOH), `anev_madya` + `anev_madya2` = Pemeriksa Anev
   Ahli Madya (CONTOH) (Madya kedua supaya penulis Ahli Madya pun
   punya calon sesama Madya), password awal `anev123` wajib ganti
   saat login
   pertama, tanpa NIP/pangkat karangan. Seed segar memuat keduanya;
   `migrateV172` saat start Mode Simulasi memastikan ketiganya ada
   + aktif + jenjang benar di DB yang sudah ada (password yang
   sudah diganti tidak direset), sehingga penulis Ahli
   Pertama/Muda/Madya selalu punya calon dan alur bisa dilanjut
   login sebagai pemeriksa contoh untuk klaim/putusan. Start
   TANPA Mode Simulasi menonaktifkan akun contoh itu (tidak masuk
   pool produksi, tidak bisa login) — pool produksi hanya PK
   sungguhan yang jenjangnya diisi Admin TU di Manajemen User.
2. **Pool dari jenjang efektif** (helper v1.71): `adalahPemeriksaAnev`,
   `calonAnevUntukLitmas`, dan beban pemeriksa Monitoring membaca
   jenjang efektif (jabatan_fungsional valid > teks jabatan >
   pangkat/golongan), bukan kolom `jabatan_fungsional` mentah saja,
   jadi PK Ahli Muda/Madya yang kolomnya belum terisi tetapi
   pangkat/teks jabatannya jelas tidak hilang dari pool.
3. **Dropdown kosong menjelaskan sebabnya**: endpoint
   `GET /api/litmas/:id/anev/calon` menambah `penulis_jabatan_label`
   + `jumlah_pool_anev`; dropdown Langkah Tugas dan kotak pilih
   pemeriksa detail Litmas menampilkan pesan kosong yang jelas
   (tidak ada Ahli Muda/Madya aktif setingkat/di atas penulis
   selain penulis sendiri + arahan Admin TU/Mode Simulasi), bukan
   placeholder bisu.
4. `APP_VERSION` v1.71 → v1.72, satu sumber di public/app.js.
- Uji: `node tools/test-v172.mjs` (reproduksi calon kosong penulis
  Ahli Muda sebelum perbaikan dicatat; Mode Simulasi Litmas 2026
  calon memuat anev_muda+anev_madya+anev_madya2 untuk penulis Fayhsa, penulis
  Ahli Madya contoh hanya calon sesama Madya (anev_madya2), penulis Ahli Pertama
  calon Muda+Madya, unggah draft memilih anev_madya tersimpan +
  penugasan, pemeriksa contoh login klaim+putusan Layak, pool
  jenjang efektif dari pangkat tanpa jabatan_fungsional, start
  tanpa simulasi akun contoh nonaktif + tidak bisa login + tidak
  di pool, pesan kosong UI); Playwright HP 390×844 Mode Simulasi
  dropdown pilih anev Langkah Tugas Litmas 2026 terisi +
  screenshot v172-*.png; regresi v158–v171 disesuaikan hanya
  kunci APP_VERSION.

## Definisi v1.73 — Tampilan Clean Registrasi Klien + Penjamin + Litmas (APP_VERSION v1.73)

Keluhan Fayhsa 16 Des 2026 20:20 WIB: tampilan dibuat clean,
masih ada pembaruan status/progress untuk ubah posisi, modal
numpuk terlihat penuh dengan penjelasan terlalu panjang.
Fokus paket ini TIGA hal (koreksi Fayhsa): (1) registrasi
klien, (2) penjamin, (3) Litmas termasuk progresnya —
Wizard Registrasi tab Data Klien + Penjamin + Assign
Layanan Litmas/Penunjukan PK, form/modal penjamin di mana
pun tampil, Tugas Saya/Langkah Tugas, modal bukti/draft/
anev, menu Litmas, alur/Monitoring, Profil 360 bagian
Litmas/penjamin. Form penjamin bertab Identitas / Alamat &
Kontak (wizard + modal Profil, ID field tetap), langkah
Penjamin wizard bertab Penjamin Ada / Penjamin Baru, tabel
penjamin Profil 360 diringkas (Wilayah + Kontak gabungan);
tab bersarang aman (modalTab hanya panel wrap-nya). Layanan
lain (Pendampingan/Pembimbingan/Pengawasan/Bimker/dll.) tidak
diubah permukaannya; komponen bersama (modal, kartu, wizard)
yang dipakai Litmas dirapatkan dan tidak merusak layanan lain.
Tanpa Playwright atas arahan Fayhsa: bukti test otomatis +
cek cepat render.

1. **Status Litmas murni turunan aktivitas.** Dropdown
   "Status Litmas" (Masuk/Diproses/Selesai) di modal Catat
   Pelaksanaan DIHAPUS — status tampil badge "(otomatis)".
   Server mode pelaksanaan menolak kiriman status yang
   berbeda (400 berarahan aktivitas; nilai sama form lama
   diabaikan). Masuk → Diproses lewat Mulai tugas (atau
   unggah bukti pertama Litmas ≤2026); → Selesai lewat
   unggah draft (2027/simulasi, existing) atau foto + surat
   Srikandi lengkap untuk Litmas ≤2026 (BARU: otomatis saat
   unggah bukti maupun saat Catat Pelaksanaan bila bukti
   sudah lengkap, tugas Litmas ikut SELESAI). Koreksi salah
   status tetap hanya Admin TU beralasan lewat jalur revisi
   (existing, tanpa kontrol UI baru). Jalur sah manual yang
   dipertahankan apa adanya: hasil Anev, keputusan Sidang
   TPP per peserta, finalisasi Srikandi, Mulai tugas —
   semuanya pencatatan aktivitas/keputusan, bukan ubah
   posisi. Kontrol "Ubah Status" layanan lain di luar fokus
   (Bimker, pelimpahan, usulan pencabutan) tidak disentuh
   paket ini — antrean clean berikutnya.
2. **Modal satu tugas (tab, satu seksi tampil).** Langkah
   Tugas: tab 1. Bukti / 2. Draft & Anev (tab awal mengikuti
   kelengkapan bukti); Catat Pelaksanaan: Hasil / Penggalian
   / Bukti; detail Litmas: Ringkasan / Anev & Diskusi /
   Penggalian & Riwayat. Field seksi tersembunyi tetap di
   DOM (nilai tidak hilang saat pindah tab/simpan). Kepala
   dan kaki modal sticky, isi digulir; di HP modal hampir
   penuh dengan tombol kaki lebar. Satu modalRoot existing:
   tidak ada tumpukan modal di atas modal pada fokus ini.
3. **Clean + teks pendek.** Kartu/spasi dirapatkan, hint
   lebih kecil; ±50 teks penjelasan panjang fokus
   Litmas/wizard/monitoring/anev/sidang dipangkas jadi
   label + hint pendek tanpa menghilangkan mandatory/
   gerbang/label surat. Wizard Assign bernomor seksi
   1 Penyerahan → 2 Assign → 3 Perkara → 4 Dokumen →
   5 Penunjukan PK, kaki wizard sticky. Tanpa ubah logika
   bisnis lain, gerbang server, role, skema, atau data.
4. `APP_VERSION` v1.72 → v1.73, satu sumber di public/app.js.
- Uji: `node tools/test-v173.mjs` (statis dropdown status
  hilang + tab modal + wizard bernomor; server sandbox:
  PUT status manual Litmas 2026 & 2027 ditolak 400, Catat
  Pelaksanaan tanpa status tersimpan, foto saja Diproses
  otomatis, foto+surat Selesai otomatis + tugas SELESAI,
  cek cepat halaman utama/modal root ter-render); regresi
  v166–v172 disesuaikan hanya kunci APP_VERSION + kunci
  perilaku yang memang berubah (v167 kiriman status, v171
  hint penyelesaian Litmas ≤2026).

## Definisi v1.74 — Surat Perintah (Sprint) Link Google Docs (APP_VERSION v1.74)

Keluhan Fayhsa 16 Des 2026: tombol "Surat Perintah (Sprint)
TERBIT" di Tugas Saya bukan link Google Docs. Akar masalah:
tombol tunggal v1.71 sudah ber-link bila `litmas.sprint_url`
terisi, tetapi URL draft bisa hanya tersimpan di
`sprint_integrasi_log` (hasil duplikat balapan callback/
permintaan yang dulu hanya tercatat di log) dan kiriman
PUT Litmas `sprint_url` kosong menghapus URL tersimpan —
pada kedua keadaan itu tombol TERBIT/DRAFT membuka halaman
sprint lokal walau draft Google Docs-nya ada.
Perbaikan tanpa ubah skema/logika bisnis lain:
1. `sprintView` (satu sumber semua permukaan: Tugas Saya,
   Profil 360, detail Litmas, alur/Monitoring, pengingat):
   URL = `litmas.sprint_url`, bila kosong URL log integrasi
   terakhir (TERKIRIM didahulukan) untuk Litmas itu, token
   diredaksi seperti tampilan log. Data lama tidak diubah
   massal; URL tidak pernah dikarang.
2. Hasil duplikat (proses Apps Script + callback) kini
   menulis URL ke `litmas.sprint_url` bila masih kosong.
3. PUT Litmas `sprint_url` kosong/null = tidak mengubah
   (isi manual baru tetap ditolak v1.30/v1.51).
4. Tetap SATU tombol "Surat Perintah (Sprint) DRAFT/TERBIT":
   ada URL draft → membuka Google Docs tab baru; belum ada
   → halaman sprint existing apa adanya. Tanpa Sprint Lokal
   (Cadangan), tanpa tombol Google Docs terpisah, tanpa link
   Buka Draft Sprint (link log Admin disamakan labelnya
   "Surat Perintah (Sprint)"; kartu pengaturan Admin tetap
   menyebut Draft Sprint Google Docs karena itu menu
   pengaturan integrasi, bukan tombol tugas). Jabatan PK
   jenjang lengkap v1.71 tidak disentuh. Tanpa Playwright.
5. **Alur penuh normal semua tahun untuk episode tugas
   aktif** (keputusan Fayhsa 16 Des 2026: "buat normal
   alurnya terlepas aturan sebelum 2027"; temuan lanjutan:
   Alur Kasus tertahan Usulan Masuk padahal tugas selesai +
   bukti lengkap, dan pintu draft hilang sesudah bukti
   lengkap). Episode aktif = Litmas tertaut tugas PK
   penunjukan dan belum terkirim Srikandi
   (`litmasEpisodeAktifV174` + cermin SQL
   `episodeAktifLitmasSQL`, satu predikat di
   `anevDianggapLulus`/`litmasDianggapSelesai`/antrean
   anev/tahap alur/dashboard): bukti lengkap BUKAN akhir —
   lanjut draft + pilih anev → Layak → Sidang TPP →
   Pengiriman Srikandi, tanpa Mode Simulasi. Tugas yang
   terlanjur SELESAI sebelum draft ada tetap bisa lanjut
   dari Tugas Saya (tombol Unggah Draft Litmas tampil
   selama draft belum ada; unggah bukti/draft
   mengembalikan tugas DIPROSES secara turunan, tanpa
   ubah posisi manual/tombol Selesai manual). Tahap Alur
   Kasus turunan aktivitas terjauh yang sama di
   Monitoring/Grafik/Daftar Alur/Beranda (cabang historis
   tahap tersimpan hanya untuk pasif). **Historis pasif**
   (impor lama tanpa tugas tertaut, atau sudah terkirim
   Srikandi) tetap dianggap lulus anev/selesai turunan —
   tidak terkunci massal, tidak wajib anev/TPP mundur,
   data lama tidak diubah. Mode Simulasi tidak lagi
   syarat draft/anev/TPP; banner + akun pemeriksa contoh
   simulasi dipertahankan (tetap nonaktif di produksi,
   tidak masuk pool produksi).
- Uji: `node tools/test-v174.mjs` (statis satu tombol +
  label terlarang hilang; server sandbox: belum ada draft
  url null jujur, URL hanya di log + scan TTD → TERBIT
  ber-url Google Docs di Tugas Saya + detail Litmas, PUT
  kosong tidak menghapus URL, callback duplikat menulis
  URL ke Litmas; Litmas 2026 episode aktif tanpa simulasi
  bukti lengkap → BUKTI_LENGKAP belum Selesai, tugas
  terlanjur SELESAI + alur tersimpan Usulan Masuk →
  Daftar Alur/Monitoring Litmas Selesai Draft, calon
  anev tersedia, draft + anev berhasil → tahap Anev,
  tugas kembali DIPROSES; historis pasif 2025 tanpa
  tugas dianggap selesai/lulus dan draft tidak
  dipaksakan); regresi v161 + v166–v173 disesuaikan
  hanya kunci APP_VERSION + perilaku yang memang
  berubah atas keputusan alur penuh ini.

## Definisi v1.75 — Hapus Cetak Surat Pernyataan Kesanggupan Klien (APP_VERSION v1.75)

Permintaan Fayhsa 16 Des 2026: cetak Surat Pernyataan
Kesanggupan Klien dihilangkan di semua menu/permukaan, dan
(screenshot susulan) seksi Pelimpahan/Pengakhiran/Surat
Pernyataan di Profil Klien 360 hanya untuk klien bimbingan
aktif — klien masih Litmas, belum aktif bimbingannya, seksi
itu disembunyikan.
Audit grep permukaan cetak: hanya dua tombol, keduanya di
Profil Klien 360 — tombol kepala profil dan tombol di seksi
Surat Pernyataan Kesanggupan Klien (Lampiran IV SE 208) tab
Ringkasan; tidak ada menu cetak, modal, maupun endpoint
cetak khusus (cetak lama murni klien dari data profil lewat
helper generik `cetakDokumenHTML`).
1. Kedua tombol "Cetak Surat Pernyataan Kesanggupan Klien
   Ini" dihapus, fungsi `cetakPernyataan` (isi dokumen
   Lampiran IV) dihapus, dan wadah print yatim
   `#pernyataanPrint` di render Profil 360 dihapus. Tidak
   ada endpoint yang ditutup karena memang tidak ada;
   helper cetak generik dan Cetak Laporan Klien Ini tetap.
2. **Seksi pembimbingan hanya Sedang Dibimbing.**
   `pelimpahanSectionHTML`/`pengakhiranSectionHTML`/
   `pernyataanSectionHTML` (tab Ringkasan Profil 360)
   mengembalikan kosong bila `klienSedangDibimbingUI(k)`
   salah (`k.keaktifan !== 'aktif'`, definisi turunan yang
   sama dengan lencana Sedang Dibimbing) — jadi klien
   Belum Dibimbing/Litmas Saja tidak melihat seksi
   Pelimpahan Pembimbingan, Pengakhiran, maupun status
   Surat Pernyataan; klien Berakhir juga tidak (aturan
   "hanya bimbingan aktif" apa adanya, riwayat
   pelimpahan/pengakhiran tidak lagi tampil di seksi ini
   sesudah berakhir). Gerbang di fungsi seksinya sendiri,
   bukan hanya titik panggil, supaya permukaan lain yang
   memakai fungsi itu ikut aturan yang sama. Endpoint
   pelimpahan/pengakhiran/tahapan tidak diubah (ini aturan
   tampilan seksi, bukan penutupan API).
3. Yang BUKAN cetak tidak disentuh: seksi status pernyataan
   untuk klien Sedang Dibimbing (checkbox ditandatangani +
   tanggal + Simpan Status Pernyataan lewat
   `PUT /api/klien/:id/tahapan` bersama), kolom
   `klien.pernyataan_kesanggupan(_tgl)`, checkbox orientasi,
   dan label riwayat pernyataan penjamin (termasuk di Cetak
   Laporan) tetap apa adanya — data lama tidak
   dihapus/diubah, tanpa migrasi.
4. `APP_VERSION` v1.74 → v1.75, satu sumber di public/app.js.
- Uji: `node tools/test-v175.mjs` (statis: tidak ada
  cetakPernyataan/Cetak Surat Pernyataan/pernyataanPrint di
  app.js+index.html+server.js, ketiga seksi bergerbang
  Sedang Dibimbing, orientasi + Cetak Laporan tetap; render
  fungsi seksi hasil ekstrak: belum_aktif/litmas_saja/
  berakhir = kosong, aktif = tampil tanpa tombol cetak
  pernyataan; server sandbox: app.js tersaji tanpa
  permukaan cetak itu, buat klien + simpan status pernyataan
  tetap tersimpan/terbaca); regresi v1271 disesuaikan kunci
  cetak pernyataan yang memang dihapus, v158–v174 hanya
  kunci APP_VERSION. Tanpa Playwright.

## Definisi v1.76 — Teks Anev Selaras Alur Penuh + Riwayat Anev + Tugas Saya Tabel (APP_VERSION v1.76)

Keluhan Fayhsa 16 Des 2026 21:20 WIB: menu Anev masih
menulis "Litmas ≤2026 dianggap lulus" padahal keputusan
20:44 WIB (v1.74) alur penuh normal semua tahun untuk
episode tugas aktif. Akar: teks permukaan lama bingkai
2027 tidak ikut dibetulkan saat logika v1.74 berubah.
Susulan 21:22 WIB (screenshot Tugas Saya penuh): daftar
Tugas Saya dibuat tabel ringkas.
1. **Audit + betulkan teks sejenis** di Anev, Litmas
   (daftar/detail/Profil 360), Beranda, Catat Pelaksanaan,
   Sidang TPP/Antrean, Monitoring: tidak ada lagi teks
   pengguna "≤2026/2026 ke bawah dianggap lulus/selesai",
   "2027 ke atas", atau "sebelum 2027". Bunyi baru selaras
   v1.74: episode tugas aktif semua tahun wajib
   bukti→draft+Anev→Layak→Sidang TPP→Srikandi; yang
   dianggap lulus/selesai hanya **historis pasif** (tanpa
   tugas tertaut/sudah terkirim Srikandi) — badge
   "Litmas historis", "Layak Sidang ✓ (historis)".
   Filter tahun Litmas tetap awal 2027 (perilaku lama),
   teksnya kini jujur: episode aktif tahun lain tetap
   berjalan, ganti filter untuk melihatnya. Logika
   v1.74 tidak diubah; pesan error server sudah berbunyi
   historis-pasif sejak v1.74 dan dipertahankan.
2. **Riwayat Anev (history tindakan pemeriksa)** tanpa
   tabel baru, satu sumber server `riwayatAnevLitmas` +
   `riwayatAnevUntukUser` dari data existing:
   klaim (mengambil sendiri) / terima (dipilih penulis)
   dari `anev_penugasan.diterima_pada`, putusan Layak
   Sidang + Perlu Perbaikan beserta catatan revisi
   pemeriksa dan versi draft dari `anev_litmas`, revisi
   draft penulis sesudah Perlu Perbaikan dari pesan
   sistem `diskusi_anev` permanen. Urut terbaru dulu
   (seri waktu diurut tahap siklus), tampil tanggal-jam,
   nama pemeriksa, tindakan, catatan/versi bila ada.
   Tampil di tab **Riwayat Anev** menu Anev (200
   terakhir, bisa dicetak) dan timeline Riwayat Anev di
   detail Litmas tab Anev & Diskusi; endpoint
   `GET /api/anev/riwayat` + field `riwayat_anev` di
   detail Litmas dan `GET /api/litmas/:id/anev`.
   Scope server: PK hanya tindakan pemeriksa dirinya,
   Kepala/Admin TU semua, Kasi/Kasubsi kategori seksinya
   (selaras Semua antrean); PK lain tidak menerima
   riwayat anev orang lain. Penulis tetap melihat
   riwayat Litmas-nya di detail seperti sebelumnya.
   Chat diskusi bebas tidak diduplikasi ke riwayat —
   tetap di ruang diskusi detail Litmas.
3. **Tugas Saya tabel ringkas**: kolom Klien |
   Litmas/Tugas | Tenggat (badge lewat/hari ini) |
   Status/Tahap (badge + label tahap ringkas) | Aksi
   (sprint, Mulai/Unggah Bukti/Unggah Draft berlabel
   penuh v1.71, Daftar Sidang TPP, Detail). Checklist
   rinci, deskripsi, sifat tugas, pengingat pindah ke
   modal Detail Tugas (jalan ke Profil 360/Alur/Langkah
   Tugas/Mulai dari sana); checklist tetap juga di modal
   Langkah Tugas. HP (≤640px): kolom Litmas + Tenggat
   digabung ke sel Klien/Status, `table-layout:fixed`
   lebar % — tabel tidak melebar keluar layar, tombol
   aksi bertumpuk lebar penuh. Tanpa ubah endpoint,
   gerbang, atau alur tugas.
4. **Migrasi v1.31 diperbaiki** (log komputer Fayhsa
   "Migrasi v1.31 dilewati: syntax error near \")\""):
   akar = kurung tutup berlebih satu di akhir subquery
   `NOT EXISTS (tugas_pk ...)` pada query pembatalan
   penugasan warisan (sisa edit pengecualian episode
   aktif v1.74) — SQLite menolaknya tiap start di DB
   mana pun, jadi pembatalan warisan tidak pernah jalan
   (kolom `diterima_pada`/fungsi ANEV/seed sebelum query
   itu tetap jalan). Kini keputusan pembatalan diambil
   di JS dari baris terbaca: tahan tabel/kolom DB lama
   belum ada (dibuat/ditambah), pool jenjang efektif
   sederhana (kolom > teks jabatan > pangkat; helper
   utama belum bisa dipanggil saat migrasi jalan),
   episode tugas aktif semua tahun dipertahankan,
   idempoten (sudah DIBATALKAN tidak dipesani lagi).
5. `APP_VERSION` v1.75 → v1.76, satu sumber di
   public/app.js. Tanpa Playwright (dihentikan Fayhsa).
6. **Perbaikan detail Sidang TPP** (keluhan 16 Des 2026
   malam, jadwal Rabu 16 Des 2026 peserta caseload Ahmad
   Saipulloh): menu/detail menampilkan "Gagal memuat
   sidang: Sidang tidak ditemukan". Akar: daftar jadwal
   Antrean (`/api/sidang/jadwal`) menampilkan semua jadwal
   + tombol Detail ke semua PK, tetapi detail
   (`GET /api/sidang/:id`) 404 untuk PK non-Operator yang
   belum punya peserta caseload pada jadwal itu (jadwal
   kosong atau peserta PK lain). Kini detail jadwal
   terbuka untuk PK yang melihat jadwalnya; scope tetap
   di isi: peserta, peserta finalisasi Srikandi, dan
   berita acara hanya caseload PK yang membuka (tanpa
   peserta caseload: finalisasi null, berita acara
   disembunyikan, laporan tetap 403, daftar menu Sidang
   tetap hanya caseload). `jumlah_peserta` = total
   peserta jadwal, `items` = yang boleh dilihat.
   Caseload peserta juga diakui dari tugas Litmas
   tertaut, dan id legacy TEXT 'X.0' dicocokkan dua
   ejaan di scope daftar/detail/finalisasi/laporan.
   Sidang yang benar-benar tidak ada tetap 404.
   Tambahan Fayhsa malam yang sama: PK tidak bisa
   mendaftarkan Sidang TPP. Akar kedua: antrean hanya
   mengikuti `pk_id` baris alur (kasus Layak hilang dari
   antrean PK penulis bila pk_id alur kosong/basi dan
   pk_id klien kosong) dan pendaftaran peserta hanya
   mengakui pk_id Litmas/klien (403 walau tugas Litmas
   itu PK yang mendaftar). Kini caseload antrean +
   pendaftaran = penulis Litmas, PK tugas tertaut, PK
   alur, atau PK klien; antrean membawa `pk_id_efektif`
   + `boleh_daftar` dari server dan tombol Daftarkan
   mengikutinya. Jadwal yang pendaftarannya sudah tutup
   (termasuk tutup otomatis waktu sidang tiba) diberi
   keterangan jujur di antrean — Operator TPP membuka
   lagi dari Detail jadwal bila penambahan peserta
   memungkinkan; PK lain tetap 403 mendaftarkan kasus
   orang lain, satu Litmas satu pendaftaran tetap.
   Uji regresi di test-v176 (jadwal 2026-12-16 + peserta
   contoh caseload Ahmad + peserta via tugas + PK tanpa
   peserta; pendaftaran normal + pk_id alur kosong +
   pk_id Litmas/klien kosong via tugas); ekspektasi 404
   lama test-v147 superseded.
- Uji: `node tools/test-v176.mjs` (statis teks lama
  hilang di app.js + teks baru + tabel Tugas Saya +
  checklist hanya modal; render tabel hasil ekstrak;
  server sandbox alur 2026 aktif: draft+pilih pemeriksa
  → terima → Perlu Perbaikan ber-catatan → revisi draft
  v2 → Layak, riwayat pemeriksa/pejabat/Admin lengkap
  terbaru-dulu, PK lain kosong, detail Litmas sama);
  skenario salinan DB lama migrasi v1.31: tanpa
  diterima_pada + warisan Kepala/PK Pertama dibatalkan,
  pool episode aktif 2026 + 2027 dipertahankan, restart
  kedua idempoten tanpa pesan dobel; detail Sidang TPP
  16 Des 2026 terbuka tersaring caseload); regresi v173 +
  v174 + v175 disesuaikan hanya kunci APP_VERSION.

## Definisi v1.77 — Klasifikasi Folder Upload + Sidang TPP (Peserta Otomatis, Kirim Srikandi Tugas Saya, Hasil per Peserta) + Selesai Sesudah Upload Laporan Srikandi + Aksi Berikutnya Tugas Saya (APP_VERSION v1.77)

Permintaan Fayhsa 16 Des 2026: "folder upload di
klasifikasikan ya", ditambah form Daftarkan Peserta Sidang
TPP: jenis usulan dan asal permohonan otomatis dari data
registrasi, PK tidak mengisi lagi; yang diisi PK hanya
field CSV Sidang TPP yang tidak ada di data registrasi;
Pengiriman Srikandi adalah action tugas PK (satu pintu di
Tugas Saya, menu Sidang TPP status saja); menu Sidang TPP
menampilkan hasil sidang tiap peserta + pintu Submit
Keputusan Operator TPP per peserta; tahapan jangan Selesai
sebelum PK upload laporan dari Srikandi; Tugas Saya
menampilkan action PK selanjutnya per tugas. Audit semua jalur upload: bukti
pelaksanaan (foto + surat tugas Srikandi + surat tugas
bertanda tangan jalur lama), laporan Litmas draft, dokumen
usulan assign layanan, dokumen umum Profil 360 (8 jenis),
foto klien, foto profil pengguna, scan TTD sprint, DOCX
draft sprint Google (callback/jawaban backend), dan PDF
finalisasi Srikandi — semuanya baris `dokumen` (path di
`dokumen.nama_file`) kecuali foto profil
(`users.foto_path`); impor CSV klien/Litmas/sidang TPP
tetap memory, tidak menulis berkas. Jenis `Bukti
Pelaksanaan` tidak punya penulis aktif (pintu alur ditutup
v1.67) tapi slug-nya tetap disiapkan.
1. **Struktur klasifikasi berkas baru**:
   `uploads/klien/<klien_id>/<slug-jenis>/<berkas>` untuk
   semua dokumen dan
   `uploads/pengguna/<user_id>/foto-profil/<berkas>` untuk
   foto profil. Path relatif (pemisah `/`) itu yang
   disimpan di DB. Folder memakai id saja, bukan nama
   klien/pengguna (data sensitif; nama berubah dan bisa
   bertabrakan). Slug tetap per jenis referensi tertutup
   v1.53 (17 jenis: surat-permintaan-litmas,
   putusan-pengadilan, ktp, surat-penjamin, foto-klien,
   sidik-jari, dokumen-penerimaan-klien, dokumen-lain,
   surat-tugas-bertandatangan, foto-bukti-pelaksanaan,
   sprint-bertandatangan, surat-tugas-srikandi,
   sprint-litmas, laporan-sidang-tpp-srikandi,
   bukti-pelaksanaan, laporan-litmas-draft,
   dokumen-usulan). Tidak difolderkan per
   layanan/kedudukan/Litmas: dokumen usulan diunggah
   sebelum episode assign ada, dan satu klien satu folder
   membuat seluruh berkasnya mudah dicari/dibackup;
   tautan episode tetap di DB (`litmas_id`/`kedudukan_id`).
   Id legacy TEXT `123.0` difolderkan sebagai `123`.
2. **Alur simpan**: keenam multer disk menulis dulu ke
   `uploads/_sementara/` (multer jalan sebelum handler
   memvalidasi peran/klien/jenis — jenis dokumen umum
   bahkan baru terbaca sesudah file), lalu
   `simpanDokumenSatuPintu` (satu pintu v1.53) memindah
   berkas ke folder klasifikasi sesudah validasi handler
   lolos dan menyimpan path relatifnya; foto profil
   dipindah handler-nya, DOCX sprint ditulis langsung ke
   foldernya. Unggahan ditolak dihapus dari `_sementara`
   seperti sebelumnya; sisa `_sementara` (server mati di
   tengah unggah) tidak dirujuk DB dan boleh dihapus.
   Nama berkas unik cap waktu + acak + nama asli
   dibersihkan (pola foto profil/klien ber-id dipertahankan),
   jadi nama sama tidak bertabrakan.
3. **Berkas lama tidak dipindah.** Path lama nama polos di
   akar `uploads/` tetap dihormati resolver satu pintu
   `pathUploadsAmanV177` untuk unduh dokumen, foto klien,
   foto profil, dan semua hapus berkas (dokumen, draft
   lama, foto klien/profil, DOCX sprint gagal) — tanpa
   migrasi massal yang berisiko menggeser berkas yang
   sedang dirujuk. Resolver menolak path absolut, segmen
   kosong/`.`/`..`, dan backslash, sehingga nama kiriman
   maupun nilai DB tidak bisa keluar dari `uploads/`
   (sebelumnya unduh/hapus memakai `nama_file` mentah).
   Scope akses unduh/foto tidak berubah sama sekali.
4. **Backup/restore + git**: tidak ada fitur backup di
   aplikasi; backup = salin folder `uploads/` (termasuk
   subfolder klasifikasi + berkas lama di akar) bersama
   database, restore = kembalikan keduanya — path relatif
   membuat pasangan itu portabel antar perangkat.
   `.gitignore` `uploads/*` + `!uploads/.gitkeep` tetap
   berlaku dan menutup subfolder klasifikasi (terbukti
   `git check-ignore` di uji). Tanpa perubahan skema;
   `APP_VERSION` v1.76 → v1.77 satu sumber.
5. **Peserta Sidang TPP dari registrasi.** Audit field form
   pendaftaran peserta (kedua modal: Antrean + detail
   jadwal) vs data registrasi/assign: `jenis_usulan` ada
   di registrasi sebagai program assign
   (`litmas.jenis_litmas`), `asal_permohonan` ada sebagai
   pemohon assign (`litmas.pemohon`, cadangan
   `registrasi.pemohon` tertaut alur episode untuk data
   lama) — keduanya kini tampil baca-saja berlabel
   "(otomatis dari registrasi)", tidak dikirim form, dan
   server (`formPesertaSidangV177`, dipakai ketiga pintu:
   `POST /api/sidang/:id/klien`,
   `POST /api/alur/:id/jadwal-sidang` cabang jadwal
   pilihan, dan cabang Operator membuat jadwal baru)
   mengambilnya dari registrasi serta mengabaikan kiriman
   form yang mencoba menimpanya. Yang tetap diisi PK:
   `deskripsi_usulan` (belum ada di data mana pun) dan
   `rekomendasi` + `kelengkapan` (hasil Litmas PK, terisi
   awal dari Litmas, boleh disesuaikan untuk sidang;
   kosong = nilai Litmas). Gerbang pendaftaran/scope/
   antrean tidak berubah.
6. **Kirim Srikandi satu pintu Tugas Saya.** Action
   finalisasi (simpan nomor/perihal, upload PDF
   bertandatangan, catat kirim, catat ditandatangani,
   catat selesai) hanya dari tombol "✉ Kirim Srikandi" +
   modal Tugas Saya PK pemilik tugas (peserta tugas itu
   sendiri); `statusPelaksanaanLitmas.pengiriman_srikandi`
   membawa keputusan/catatan/status/boleh_kirim per
   Litmas dan checklist langkah ketujuh. Kartu menu
   Sidang TPP menjadi "Status Pengiriman Srikandi" saja
   (badge, tanggal kirim, nomor, perihal, unduh PDF,
   status per peserta) tanpa tombol action kirim.
   Gerbang server tidak berubah: keputusan ada + Sidang
   Selesai, PK penulis/caseload (PK lain 403), SELESAI
   mensyaratkan terkirim + PDF + nomor surat keluar.
7. **Hasil sidang per peserta + Submit Keputusan.**
   Tabel peserta detail Sidang TPP: kolom Hasil Sidang
   (badge keputusan / "Belum diputus", tanggal, tindak
   lanjut) + Catatan Keputusan per peserta. Tombol
   Operator TPP "Submit Keputusan" (belum diputus) /
   "Ubah Keputusan" (sudah) per peserta; keputusan tetap
   dicatat Operator TPP sesuai sidang manusia sesudah
   waktu sidang, PK biasa dan PK penulis kliennya sendiri
   ditolak server, catatan wajib Ditolak/Perlu
   Perbaikan — gerbang lama dipertahankan.
8. **Selesai hanya sesudah upload laporan final
   Srikandi.** Episode bertugas PK: bukti lengkap, draft,
   anev berjalan, Layak Anev (tidak lagi menutup tugas),
   antrean/terdaftar TPP, sidang diputuskan, dan catat
   kirim (alur ke FINALISASI) semuanya BELUM Selesai.
   Titik Selesai = PDF laporan final Srikandi ter-upload
   sebagai dokumen finalisasi: peserta terpilih Litmas
   Selesai, tugas PK SELESAI, alur SELESAI. Turunan satu
   sumber `statusLitmasTurunanV177`/
   `laporanFinalTeruploadV177` (+ cermin SQL) dipakai
   Tugas Saya (status + litmas_status), daftar/detail/
   filter Litmas, Profil 360, Monitoring (pipeline +
   status layanan), Alur, dashboard Litmas berjalan;
   status tersimpan 'Selesai' dari draft (gerbang
   internal anev) tampil 'Diproses' sampai upload final,
   tanpa ubah data massal. Tugas manual SELESAI sebelum
   upload final ditolak dengan arahan Kirim Srikandi.
   Historis pasif (tanpa tugas tertaut) yang sudah
   terkirim Srikandi tetap Selesai, Litmas lalu pasif
   tetap dianggap selesai seperti sebelumnya.
9. **Aksi PK berikutnya di Tugas Saya.**
   `pelaksanaan.aksi_berikutnya` {kode,label,penjelasan}
   turunan tahap aktivitas: MULAI, UNGGAH_BUKTI,
   UNGGAH_DRAFT, PILIH_ANEV, MENUNGGU_ANEV,
   UNGGAH_REVISI, DAFTAR_SIDANG, MENUNGGU_KEPUTUSAN,
   KIRIM_SRIKANDI, UPLOAD_LAPORAN_SRIKANDI, SELESAI —
   tampil "Berikutnya: …" di kolom Status/Tahap tabel
   Tugas Saya dan "Langkah berikutnya" di Detail +
   checklist, konsisten aturan Selesai butir 8.
- Uji: `node tools/test-v177.mjs` (statis slug 17 jenis +
  6 destination sementara + resolver + gitignore;
  server sandbox: dokumen usulan, bukti foto+surat
  Srikandi, draft, dokumen umum KTP, foto klien, foto
  profil, scan TTD sprint, DOCX callback, finalisasi —
  masing-masing terbukti di folder slug-nya di DB + disk;
  unduh pemeriksa utuh, PK lain 403, Kepala unggah
  ditolak tanpa berkas tertinggal; dokumen + foto profil
  lama path polos tetap terbaca; traversal nama kiriman
  tetap di foldernya, traversal path tersimpan ditolak
  unduh/foto dan hapus tidak menyentuh berkas luar
  uploads; hapus terklasifikasi bersih, `_sementara`
  kosong, akar uploads bersih; peserta sidang: daftar
  tanpa jenis/asal berhasil bernilai PB/Lapas dari
  registrasi, kiriman penimpa GRASI/tempat palsu diabaikan
  server tetap CB/Rutan registrasi, deskripsi+kelengkapan
  PK tersimpan; hasil sidang per peserta + Submit
  Keputusan Operator, PK biasa/penulis 403; action kirim
  dari Tugas Saya berhasil, PK bukan pemilik 403, status
  per peserta di menu Sidang benar; tiap tahap mulai/
  bukti/draft/anev/Layak/daftar sidang/diputuskan/catat
  kirim terbukti belum Selesai + aksi berikutnya benar
  konsisten Tugas Saya/Litmas/Monitoring/Alur, manual
  SELESAI ditolak, sesudah upload laporan final Selesai
  konsisten, historis pasif terkirim tetap Selesai)
  79 lulus; regresi v173 18, v174 29, v175 33, v176 70,
  v166 100 (kunci checklist 7 + label Submit Keputusan),
  v167 29, v168 76, v159 68 lulus; v164 76 lulus 2
  gagal bawaan baseline v1.76 (form tugas ad-hoc +
  Admin TU jabatan/pangkat, terverifikasi sama di repo
  utama). Kunci APP_VERSION v158–v176 disesuaikan.
  Tanpa Playwright.

## Definisi v1.78 — Klik Menu Selalu Scroll Paling Atas (APP_VERSION v1.78)

Permintaan Fayhsa 16 Des 2026: tiap menu diklik, kontennya di
posisi scroll paling atas. Audit pintu navigasi: sidebar
(`bangunNav`, semua menu), topbar (hanya chip pengguna → modal
Profil/Logout, bukan navigasi halaman), kartu drill-down Beranda
+ tombol ke menu lain + buka detail (semua lewat `show()`),
tombol "← Kembali" detail → daftar (11 pintu: Profil 360,
Sidang TPP, Registrasi, Alur Kasus, Izin, Kelompok), dan
Back/Forward browser (`popstate` v1.59). Tab dalam halaman
(Profil 360, Anev, Referensi, Arsip), langkah wizard, pagination,
dan modal tidak mengganti halaman — tidak ikut scroll halaman.
Kontainer penggulir halaman adalah window (`.app-main` tidak
overflow); sidebar `.side-nav` menggulir sendiri dan tidak
disentuh.
1. **Akar masalah**: pengelola scroll v1.53 memulihkan posisi
   lama untuk SEMUA `show()` ke layar yang sudah ada di tumpukan
   `NAV_STACK`, jadi klik menu yang pernah dibuka (mis. Beranda
   sesudah Klien/Litmas) mendarat di posisi scroll lama menu itu,
   bukan di atas — klik menu pertama memang ke atas, klik
   berikutnya tidak.
2. **Tiga jenis navigasi dibedakan di `show()`**: (a) klik menu
   sidebar (`opts.menu`, ditandai satu pintu di `bangunNav`) dan
   navigasi maju baru apa pun (drill-down, tombol ke menu lain,
   buka detail, refresh sesudah mutasi) selalu scroll paling atas
   seketika (`behavior:'instant'` menimpa `scroll-behavior:
   smooth`), termasuk menu yang sedang aktif; klik menu menjadi
   akar tumpukan baru (`NAV_STACK` dikosongkan). (b) Tombol
   "← Kembali" (`opts.kembali`, 11 pintu di atas) memulihkan
   posisi daftar seperti v1.53. (c) Back/Forward browser
   (`opts.dariHistory` + `scrollY` entri history) memulihkan
   posisi halaman yang ditinggalkan seperti v1.59 —
   `scrollRestoration` tetap manual dan klik menu tetap mencatat
   entri history baru, jadi Back sesudah klik menu kembali ke
   halaman sebelumnya beserta posisinya.
3. `scrollKeAtasInstant` menolkan window + `documentElement` +
   `body` + kontainer `.app-main`/`main` (jaga-jaga bila kontainer
   itu yang menggulir), dan ditegaskan sekali lagi sesudah simpul
   konten diganti skeleton supaya perubahan tinggi konten tidak
   menyisakan posisi lama; pemulihan kembali/history tidak
   disentuh. Tanpa perubahan logika bisnis/role/skema/API;
   `APP_VERSION` v1.77 → v1.78 satu sumber.
4. **Submit Keputusan Sidang TPP jelas per peserta** (screenshot
   Fayhsa 16 Des 2026 malam: peserta Belum diputus hanya ada
   Laporan Peserta). Akar: tombol memang hanya untuk Operator
   TPP (fungsi `OPERATOR_TPP`)/Admin TU, bukan PK penulis, dan
   sesudah waktu sidang — tetapi baris peserta tidak menjelaskan
   apa pun. Kini satu definisi server `gerbangKeputusanSidang`
   dipakai PUT keputusan + field `boleh_putuskan`/
   `keterangan_keputusan`/`keputusan_dicatat_nama` detail sidang;
   UI mengikuti field server itu, akun tak berhak melihat
   keterangan siapa yang submit (penulis: Operator lain) dan
   hasil + dicatat siapa/kapan sesudah diputuskan; detail sidang
   menyegarkan fungsi tugas supaya operator yang baru diberi
   fungsi Admin TU langsung melihat tombol tanpa login ulang.
   Admin TU juga boleh Submit/Ubah Keputusan seperti Operator
   TPP (tercatat siapa yang submit); keamanan tidak
   dilonggarkan (penulis-operator maupun penulis-Admin TU tetap
   403 untuk kliennya sendiri, Kepala baca-saja, keputusan
   manusia).
5. **Menu Sidang TPP tanpa Pengiriman Srikandi sama sekali**
   (Fayhsa 16 Des 2026 malam): kartu Status Pengiriman Srikandi
   di detail + kolom Pengiriman Srikandi di daftar dihapus
   total; action + status kirim Srikandi hanya di Tugas Saya
   PK pemilik (butir 6 v1.77 dipertegas, bukan status saja).
- Uji: `node tools/test-v178.mjs` (perilaku `show()` asli di VM
  stub DOM tanpa Playwright: klik menu berurutan + menu lama +
  menu aktif selalu atas, navigasi maju ke layar pernah dilewati
  atas, tombol Kembali pulih 800, Back pulih 800 + Forward pulih
  450 dari entri history; statis pintu sidebar/kembali/modal/tab; server sandbox Submit Keputusan operator/penulis-operator/non-operator/Kepala + keterangan per peserta + menu Sidang tanpa Srikandi, Tugas Saya tetap action/status Srikandi)
  — hasil persis di laporan paket; regresi v173–v177 + kunci
  APP_VERSION v158–v177 disesuaikan.

## Definisi v1.79 — Menu Sidang TPP Satu Bertab Antrean | Jadwal & Hasil (APP_VERSION v1.79)

Permintaan Fayhsa 16 Des 2026: menu "Sidang TPP" dan "Antrean
Sidang TPP" digabung jadi SATU menu sidebar "Sidang TPP" bertab
"Antrean | Jadwal & Hasil". Hash lama menu antrean persisnya
`#/antrian-tpp` (ejaan antrian di kode, bukan antrean).
1. **Isi tab = isi menu lama, tidak dikurangi.** Tab **Antrean**
   (tab pertama, dibuka saat menu diklik) = isi menu Antrean lama:
   Litmas Layak anev yang belum didaftarkan ke jadwal (tabel Kasus
   Layak Sidang + pilih jadwal + Daftarkan), termasuk tabel Jadwal
   Sidang TPP ringkas untuk memilih jadwal dan Tutup/Buka
   pendaftaran Operator. Tab **Jadwal & Hasil** = isi menu Sidang
   TPP lama: daftar jadwal (cari + filter status), kartu pengingat
   jumlah antrean (tombolnya kini membuka tab Antrean), dan detail
   jadwal berisi peserta terdaftar + Hasil Sidang + Catatan
   Keputusan per peserta. Tombol Buat Jadwal Sidang TPP Operator
   ada di kepala menu gabungan, tampil di kedua tab seperti dulu
   ada di kedua menu. Detail jadwal tombol kembalinya "← Kembali
   ke Jadwal & Hasil" (`show('sidang','jadwal',{kembali:true})`,
   posisi daftar pulih v1.53/v1.78 seperti sebelumnya).
2. **Menu antrean terpisah dihapus dari sidebar**; satu-satunya
   pintu sidebar adalah `sidang`. Alamat: `#/sidang/antrean`,
   `#/sidang/jadwal`, detail tetap `#/sidang/<id>`. Alamat lama
   `#/antrian-tpp` (termasuk entri Back/Forward lama dan tautan
   lama `show('antrian-tpp')`) tetap jalan: dinormalisasi di
   `show()` menjadi tab Antrean. Tautan dalam aplikasi diarahkan
   ke tab yang sesuai konteksnya (Tugas Saya/Monitoring/Beranda
   antrean → tab Antrean; Beranda/Agenda daftar sidang → tab
   Jadwal & Hasil). Klik tab dalam halaman tidak memaksa scroll
   (pola tab Anev/Profil v1.78) dan memperbarui hash + entri
   history kini di tempat, jadi muat ulang/Back tetap di tab itu;
   klik menu sidebar tetap scroll paling atas (v1.78).
3. **Role/permission tidak berubah.** Visibilitas tab persis
   visibilitas menu lamanya: tab Antrean mengikuti daftar peran
   menu Antrean lama (semua peran — menu itu memang bukan modul
   matriks), tab Jadwal & Hasil mengikuti lihat efektif modul
   `sidang` (matriks + fungsi, persis menu Sidang TPP lama); menu gabungan tampil bila salah satu tab tampil, tab
   yang tidak boleh dilihat tidak dirender, dan permintaan tab
   yang tidak boleh dilihat jatuh ke tab lain yang boleh. Detail
   jadwal tetap bisa dibuka dari tab Antrean seperti sebelumnya.
   Gerbang server tidak disentuh/dilemahkan: `/api/antrian-tpp`
   tetap matriks `sidang`/lihat + fungsi OPERATOR_TPP (jadi bila
   Admin TU mematikan lihat `sidang` suatu peran, tab Antrean
   tetap tampil seperti menu Antrean lama tetapi isinya ditolak
   server persis seperti sebelumnya), Submit Keputusan Operator
   TPP/Admin TU + keterangan per peserta (v1.78) tetap, dan menu
   Sidang TPP tetap tanpa Pengiriman Srikandi sama sekali
   (v1.78) — action/status kirim hanya di Tugas Saya PK pemilik.
   Teks modul `sidang` di menu Hak Akses disesuaikan menyebut
   kedua tab. Tanpa perubahan skema/API/data/angka;
   `APP_VERSION` v1.78 → v1.79 satu sumber.
- Uji: `node tools/test-v179.mjs` (statis satu menu sidebar +
  tab urutan Antrean|Jadwal & Hasil + alias hash lama + tautan
  konteks + tanpa Srikandi di menu Sidang; perilaku `show()`/
  `navItems()`/`renderSidang()` asli di VM stub DOM tanpa
  Playwright: klik menu → tab Antrean scroll atas, alias
  antrian-tpp → tab Antrean, tab jadwal, detail id, klik tab
  tanpa scroll + hash diperbarui, kembali detail → tab Jadwal
  posisi pulih, visibilitas tab per peran/matriks; server
  sandbox: endpoint antrean + jadwal ringkas tab Antrean jalan,
  daftar/detail sidang + Submit Keputusan operator tetap, PK
  penulis/Kepala ditolak, matriks sidang lihat mati →
  /api/antrian-tpp PK biasa 403 seperti sebelumnya + operator
  tetap lolos lewat fungsi + hak efektif Admin TU mati) — hasil persis di
  laporan paket; regresi v173–v178 + kunci APP_VERSION
  v158–v178 disesuaikan. Tanpa Playwright.

## Definisi v1.80 — Profil Klien 360 Bersih + Risiko Peserta Sidang TPP (APP_VERSION v1.80)

Temuan screenshot Profil Klien 360 Fayhsa 16 Des 2026 malam
(klien Litmas PB belum dibimbing: PK tampil '-', nomor REG-
mentah, Buku Registrasi + No. urut, Periode kosong, info
Langkah Penerimaan SLA, Jenis penyerahan/Lokasi serah terima,
Program & Pembimbingan, keterangan Riwayat Kedudukan Hukum,
kedudukan Litmas berlabel Aktif, tombol Akhiri Kedudukan, dan
Tugas PK terkait berstatus Selesai sebelum final Srikandi).
1. **PK Profil 360 tampil.** Akar: detail klien tidak membawa
   `pk_nama` (baris klien mentah) sehingga header selalu '-'
   bila `klien.pk_id` kosong padahal PK penugas/penulis ada.
   Kini `klienDetail` mengakui berurutan PK klien, PK tugas
   tertaut terbaru, penulis Litmas terbaru, PK alur terbaru,
   PK kedudukan terbaru (caseload v1.76) sebagai `pk_nama` +
   `pk_id_efektif`; header, Program & Pembimbingan, dan cetak
   membaca nama yang sama.
2. **Nomor registrasi standar tampil.** Satu helper
   `noRegTampil` (UI) + cermin `noRegTampilServer`: nomor
   standar resmi `NNNN/KODE/BULAN_ROMAWI/TAHUN` tampil bila
   ada di kolom mana pun, sesudahnya nomor lama, nomor `REG-`
   mentah hanya bila memang hanya itu yang ada (jujur, tidak
   menutupi nomor standar/lama). Data tidak diubah.
3. **Tampilan bersih Profil 360 (+ cetak laporan).** Tulisan
   'Buku Registrasi: …' + 'No. urut …' di header dihapus
   (menu Buku Registrasi laporan tetap, data tetap);
   info Langkah Penerimaan (SLA …) dihapus; Jenis
   penyerahan + Lokasi serah terima tidak ditampilkan
   (isian wizard registrasi tetap); keterangan di bawah
   judul Riwayat Kedudukan Hukum dihapus; Checklist
   Verifikasi Surat tidak ditampilkan di mana pun (Profil
   360 + Detail Registrasi, data lama tetap di DB).
4. **Periode + Program & Pembimbingan hanya Sedang
   Dibimbing.** Chip Periode header, baris Periode
   pembimbingan, dan seksi Program & Pembimbingan (Profil +
   cetak) hanya untuk klien `keaktifan='aktif'`; masih
   Litmas/belum aktif tidak menampilkan Periode kosong.
   Tahapan pidana tetap tampil berlabel sendiri bila ada,
   catatan klien tetap tampil.
5. **Risiko dipilih saat mendaftarkan Sidang TPP.** Kedua
   modal Daftarkan Peserta (tab Antrean + detail jadwal)
   menambah pilihan Tingkat risiko Rendah/Sedang/Tinggi,
   terisi awal dari risiko klien saat ini (antrean membawa
   `klien_asesmen_risiko`). Server ketiga pintu pendaftaran
   (`POST /api/sidang/:id/klien`, alur jadwal pilihan, alur
   jadwal baru Operator) memvalidasi (nilai lain 400, tanpa
   membuat jadwal yatim), menyimpan ke kolom baru
   `sidang_klien.tingkat_risiko` (migrasi v1.80 idempoten +
   `db/schema.sql`; baris lama NULL) dan memperbarui
   `klien.asesmen_risiko` supaya badge Profil 360/Daftar
   Klien ikut; tanpa pilihan risiko lama utuh. Badge risiko
   peserta tampil di tabel peserta detail sidang. Detail
   klien: risiko kosong di klien dibaca dari peserta sidang
   terakhir / klasifikasi risiko terakhir — risiko lama
   tetap terbaca.
6. **Kedudukan Litmas = progres Litmas, bukan Aktif.**
   Kedudukan episode Litmas berstatus tersimpan Aktif
   dilabeli progres Litmas tertaut satu sumber server
   `labelProgresLitmasV180` (tahap Monitoring 9 tahap:
   Pelaksanaan PK/Anev/Antrean Sidang TPP/Sidang TPP/…,
   cadangan tahap pelaksanaan Litmas) sebagai
   `status_label_turunan`; layanan non-Litmas klien belum
   aktif berlabel Berjalan, klien Sedang Dibimbing tetap
   Aktif/Sedang Dibimbing. Tombol Akhiri Kedudukan hanya
   tampil untuk klien Sedang Dibimbing.
7. **Tugas PK terkait = progres Litmas.** Tugas ber-Litmas
   di Profil 360 menampilkan badge progres yang sama
   (`status_tampilan`/`progres_litmas_label` dari server),
   bukan Selesai sebelum laporan final Srikandi ter-upload
   (konsisten v1.77; Selesai = Alur Selesai sesudah upload
   final/historis pasif terkirim). Tugas tanpa Litmas tetap
   status tugasnya.
8. **Bukti Pelaksanaan PK bersih (Alur Kasus/Profil/detail).**
   Tulisan 'Bukti dari Tugas Saya, tampil baca-saja di sini'
   dan sejenisnya, arahan 'Unggah dari Tugas Saya…', dan
   tombol 'Ke Tugas Saya → Langkah Tugas' dihapus dari kartu
   Bukti Pelaksanaan PK Alur Kasus, tab Litmas + tab Dokumen
   Profil 360, detail Litmas, dan Catat Pelaksanaan (unggah
   tetap satu pintu Tugas Saya, gerbang server tidak
   berubah). Nama file mentah bukti tidak ditampilkan di
   tempat-tempat itu (termasuk timeline bukti Alur, checklist
   langkah, label 'sudah ada' Langkah Tugas, dan laporan
   draft tab Anev) — cukup label jenis + ✓/belum ada +
   Unduh (+ label surat/versi draft bila ada). Nama unduhan
   server (`namaUnduhanDokumenV180`, endpoint download
   dokumen): 'Foto Pelaksanaan Tugas / Surat Tugas /
   Laporan Litmas Draft - <nomor Litmas terdaftar> -
   <tanggal unggah><ekstensi asli>', mis. 'Foto Pelaksanaan
   Tugas - 1801-Lit.PB-10-XII-2026 - 2026-12-16.jpg'
   (karakter tak aman nama file jadi '-'; cadangan nomor
   register klien lalu id dokumen; dokumen jenis lain nama
   aslinya tetap).
9. **Tombol Antrean Sidang TPP di Monitoring dihapus**
   (Fayhsa 16 Des 2026 malam) — header Monitoring tinggal
   Muat ulang; antrean tetap di menu Sidang TPP tab Antrean.
10. **Rencana tanggal pelaksanaan diisi PK sendiri**
    (Fayhsa 16 Des 2026 malam) — modal Mulai Tugas field
    tanggalnya kosong (tidak terisi otomatis hari ini),
    wajib diisi PK (required + penjaga submit + server
    menolak Mulai alur baru tanpa rencana, aturan v1.66).
11. **Tombol Unduh di checklist + field 'sudah ada'**
    (Fayhsa 16 Des 2026 malam) — nama file bukti/draft di
    checklist langkah tugas dan field 'sudah ada' Langkah
    Tugas diganti tombol ⬇ Unduh (server checklist membawa
    `unduh_url` foto/surat/draft; nama unduhan rapi butir 8),
    tanpa nama file mentah.
12. **Draft aktif + history Anev + detail Litmas bersih**
    (Fayhsa 16 Des 2026 malam) — nama file draft aktif tidak
    ditampilkan (label versi + tombol Unduh + pemeriksa;
    pesan sistem diskusi Anev tanpa nama file mentah).
    Revisi draft tanpa memilih anev lagi tetap kembali ke
    pemeriksa sebelumnya yang dipilih: penugasan aktif tidak
    dibuat ulang, history diskusi/riwayat Anev pemeriksa itu
    tetap utuh (ganti pemeriksa sesudah Perlu Perbaikan
    tetap ditolak server). Blok Bukti Pelaksanaan di detail
    Litmas dihapus seluruhnya (bukti tetap di Alur Kasus +
    Profil ringkas; tab Bukti Catat Pelaksanaan menyusul
    dihapus butir 14).
13. **Diskusi Anev + timeline draft tanpa nama file**
    (Fayhsa 16 Des 2026 malam) — baris draft di Diskusi
    Anev cukup 'Laporan Litmas draft: versi N ⬇ Unduh
    laporan'; pesan sistem lama yang masih memuat nama file
    dalam kurung dibersihkan saat tampil, dan timeline
    riwayat Anev tetap membaca format pesan lama maupun
    baru (event revisi draft tidak hilang).
14. **Tombol + modal Catat Pelaksanaan Litmas + Riwayat
    Revisi teknis dihapus** (Fayhsa 16 Des 2026 malam,
    screenshot modal Catat Pelaksanaan ber-tab
    Hasil/Penggalian/Bukti berisi blok baca-saja ber-nama
    file mentah + arahan unggah + tombol Ke Tugas Saya:
    "berarti ini juga gak usah dong", lalu tombolnya
    sekalian dihilangkan) — tombol Catat Pelaksanaan
    (Litmas) hilang dari tab Litmas Profil 360, daftar
    Litmas, dan footer detail Litmas; modal + handler
    yatimnya dibersihkan (tidak ada pintu yatim), hint
    penggalian di Ubah Data Litmas ikut dihapus. Endpoint
    simpan pelaksanaan `PUT /api/litmas/:id` di server
    tetap utuh (jalur lain/Tugas Saya tidak putus) dan
    Hasil Penggalian tetap tampil; nama file mentah tidak
    tampil di permukaan terkait (bukti tetap satu pintu
    unggah Tugas Saya, tampil ringkas label/✓/Unduh di
    Alur Kasus + Profil). Catat Pelaksanaan Pendampingan
    (layanan lain) tidak ikut dihapus. Tab
    Penggalian & Riwayat detail Litmas tidak lagi
    menampilkan "Riwayat Revisi (living document)" teknis
    (perubahan field mentah + diubah oleh id); Hasil
    Penggalian Data tetap, baris `litmas_revisi` di DB/API
    tetap utuh untuk audit — hanya tampilan dihapus.
15. **Modal Detail Tugas tanpa tombol** (Fayhsa 16 Des 2026
    malam) — semua tombol di modal Detail Tugas dihilangkan
    (sprint di badan + Tutup/Profil Klien 360/Alur/Langkah
    Tugas/Mulai di footer; footer kosong), tinggal close
    (×) bawaan modal. Nama file di checklist Detail Tugas
    diganti tombol ⬇ Unduh (nama file mentah tidak tampil,
    konsisten butir 11). Aksi tugas tetap lewat tombol di
    tabel Tugas Saya (Mulai/Unggah Bukti/Draft/Sprint/
    Detail tetap di sana).
16. **Animasi loading tiap klik menu** (Fayhsa 16 Des 2026
    malam) — kartu particle portrait logo MONALISA + "Memuat
    data…" + bilah progress seperti dashboard tampil tiap menu
    diklik/pindah menu. Akar: `skeleton()` sudah dipasang semua
    menu, tetapi menu berdata cepat selesai render sebelum
    frame pertama terlukis sehingga animasi tak pernah terlihat
    (dashboard terlihat hanya karena muatnya lebih lama). Kini
    pembungkus `show()` menampilkan overlay kartu yang sama
    (`#menuLoading`, satu pintu), konten render paralel di
    bawahnya, hilang saat siap dengan durasi minimum 650ms;
    `pointer-events:none`, maks 8 detik, token urutan anti
    klik beruntun, particle hanya di kartu overlay (tidak
    dobel skeleton), tidak tampil selama loading awal/login
    belum hilang, render ulang menu sama/tab tanpa overlay,
    `prefers-reduced-motion` tanpa durasi minimum + particle/
    shine mati. Murni `public/app.js` + `public/style.css`.
- Antrean nanti (Fayhsa 16 Des 2026 malam): Orientasi &
  Kartu Pembimbingan bisa dibuat dokumen cetaknya — belum
  dibangun di v1.80; tombol Cetak Kartu Pembimbingan yang
  sudah ada tidak dihapus.
- `APP_VERSION` v1.79 → v1.80 satu sumber. Tanpa Playwright.
- Uji: `node tools/test-v180.mjs` — hasil persis di laporan
  paket; regresi relevan + kunci APP_VERSION test lama
  disesuaikan.

## Definisi v1.81 — Kartu Loading Menu di Atas Konten (APP_VERSION v1.81)

Keluhan Fayhsa 16 Des 2026 malam: kartu loading particle
MONALISA saat klik menu (v1.80 butir 16) posisinya di tengah
layar; maunya di atas konten seperti loading dashboard.
1. **Akar masalah**: overlay `#menuLoading` v1.80 adalah
   `position:fixed;inset:0;display:grid;place-items:center`
   berlatar terang tembus pandang sepenuh layar dengan kartu
   selebar maks 420px di tengah vertikal+horizontal layar,
   sedangkan kartu skeleton dashboard adalah kartu selebar
   konten di puncak `main` (di bawah topbar, padding main
   30px/28px desktop, 16px di HP ≤900px).
2. **Posisi baru persis skeleton dashboard**: overlay tidak
   lagi sepenuh layar dan tanpa latar dim; kartunya menempel
   di bagian atas area konten, selebar konten `main`.
   `posisikanLoadingMenu` (app.js) mengukur tiap menu diklik:
   `top` = dasar topbar sticky + padding atas main, `left` =
   tepi kiri main + padding kiri, `width` = lebar main
   dikurangi padding kiri+kanan — jadi persis tempat + lebar
   kartu skeleton dashboard di desktop maupun HP, termasuk
   bila tinggi topbar berubah. Diukur ulang satu frame
   sesudah tampil (sesudah scroll direset ke atas v1.78).
   Tetap `position:fixed` supaya kartu terlihat di atas
   konten walau navigasi datang dari posisi tergulir
   (kembali/history). Cadangan CSS bila pengukuran gagal:
   desktop `top:100px;left:256px` (sidebar 228 + padding 28)
   lebar maks 1124px (1180 − 56), HP ≤900px `top:86px;
   left:16px` selebar layar − 32px.
3. **Skeleton seragam semua menu** (tambahan Fayhsa 16 Des
   2026 malam dari screenshot): tiap menu diklik tampil
   kartu particle di atas + skeleton di bawahnya seperti
   dashboard. Isi overlay = `skeleton(3, true)` satu sumber
   dengan skeleton dashboard (kartu particle + 3 kartu
   skeleton), jadi skeleton tetap terlihat selama durasi
   minimum walau menu cepat selesai render di bawahnya;
   latar overlay hanya seluas tumpukan itu sewarna latar
   halaman. Semua cabang menu/detail di `showIsi` (termasuk
   Profil 360) memakai `skeleton(3)` yang sama — tidak ada
   lagi `skeleton(2)` yang berbeda dari dashboard.
4. **Perilaku v1.80 utuh**: animasi particle portrait +
   shine + bilah progress yang sama, durasi minimum 650ms,
   maks 8 detik, `pointer-events:none` (tidak menghalangi
   klik/scroll), token urutan anti klik beruntun, particle
   hanya di kartu overlay (tidak dobel skeleton), tidak
   tampil selama loading awal/login, render ulang menu
   sama/tab tanpa overlay, `prefers-reduced-motion` tanpa
   durasi minimum + particle/shine/transisi mati, cetak
   disembunyikan. Murni `public/app.js` + `public/style.css`;
   tanpa perubahan server/skema/API/role/data/angka.
   `APP_VERSION` v1.80 → v1.81 satu sumber. Tanpa Playwright.
- Uji: `node tools/test-v181.mjs` — hasil persis di laporan
  paket; regresi v178–v180 + kunci APP_VERSION test lama
  disesuaikan (termasuk kunci CSS overlay v1.80 di
  test-v180 yang memang berubah posisi).

### Penyesuaian v1.81 — Berita Acara Sidang Khusus Operator + Absensi/Tanggapan PK + Rekap Cetak (APP_VERSION tetap v1.81)

Screenshot Fayhsa 16 Des 2026 malam: textarea Berita Acara
Sidang ("Ringkasan jalannya sidang, daftar hadir, dan
keputusan yang diambil…"). Aturan Fayhsa: berita acara
khusus Operator Sidang TPP yang menulis/mengedit; PK hanya
bisa memberi tanggapan, bukan mengedit berita acara.
Tambahan Fayhsa: tanggapan PK direkap Operator dan bisa
dicetak; canvas tanda tangan PK disimpan; rekap tabel
absensi peserta Sidang TPP seluruh PK berisi tanggapan +
TTD; Hadir membuat tanggapan + TTD canvas, Tidak Hadir
menulis alasan tanpa tanggapan/TTD.
1. **Akar masalah**: gerbang edit berita acara sebenarnya
   sudah Operator TPP/Admin TU sejak v1.66 (PUT
   `/api/sidang/:id` + UI readonly), tetapi PK tetap melihat
   textarea yang tampak bisa diedit tanpa penjelasan, dan
   belum ada absensi/tanggapan/tanda tangan PK sama sekali.
2. **Pilihan Admin TU**: tetap boleh menulis/mengedit berita
   acara seperti Operator TPP — existing code memang
   mengizinkan Admin TU mengelola sidang (jadwal v1.66,
   keputusan v1.78 Admin TU cadangan operator), jadi
   konsisten; teks UI/server menyebut "Operator Sidang
   TPP/Admin TU". PK pemegang fungsi Operator tetap bisa
   mengedit sebagai operator.
3. **Absensi + tanggapan + TTD PK**: tabel baru
   `sidang_tpp_tanggapan_pk` (migrasi v1.81 idempoten +
   `db/schema.sql`), satu baris per PK per sidang (berita
   acara per sidang, bukan per klien), upsert lewat
   `PUT /api/sidang/:id/tanggapan-pk`. Hanya PK
   peserta/penulis caseload pada jadwal itu
   (pesertaSidangMilikPk: Litmas/klien pk_id dia atau tugas
   Litmas tertaut dia) yang mengisi barisnya sendiri; PK
   bukan peserta, Operator bukan peserta, Admin TU, dan
   pejabat/Kepala ditolak 403 server (baca-saja/rekap).
   **Hadir wajib tanggapan + tanda tangan canvas** (PNG
   data URL tervalidasi magic bytes + batas ukuran,
   tersimpan dan digambar kembali di canvas); **Tidak
   Hadir wajib alasan, tanggapan/TTD dikosongkan server**
   walau ikut terkirim. Isian serba kosong menghapus baris
   sendiri; maks 5000 karakter; tercatat aktivitas.
4. **Rekap Operator + cetak**: detail sidang membawa
   `rekap_absensi_pk` = tabel absensi SELURUH PK peserta
   jadwal itu (unik per PK dari Litmas/klien/tugas peserta,
   termasuk yang **Belum mengisi**) berisi kehadiran,
   tanggapan/alasan, tanda tangan, waktu isi — tampil di
   kartu Berita Acara untuk Operator/Admin TU/pejabat/
   Kepala, dan dicetak/diunduh lewat
   `GET /api/sidang/:id/rekap-absensi-pk` (dokumen kop
   Bapas A4 landscape, tombol Cetak Rekap Absensi; PK
   peserta hanya barisnya sendiri, PK bukan peserta 403).
5. **Tampilan + scope baca**: field server
   `boleh_ubah_berita_acara`/`boleh_tanggapan_pk`/
   `tanggapan_pk`/`kehadiran_saya`/`tanggapan_saya`/
   `alasan_tidak_hadir_saya`/`tanda_tangan_saya` (satu
   definisi gerbang dengan PUT). Operator/Admin TU:
   textarea + Simpan Berita Acara + rekap. PK peserta:
   berita acara teks baca-saja (bukan textarea) + form
   Kehadiran Hadir/Tidak Hadir (Hadir: tanggapan + canvas
   TTD jari/mouse + Hapus Tanda Tangan; Tidak Hadir:
   alasan) tersimpan dan tampil kembali. Pejabat/Kepala:
   baca-saja + rekap. PK non-Operator hanya melihat
   barisnya sendiri; PK bukan peserta berita acara +
   absensi tetap tersembunyi seperti sebelumnya. Laporan
   Sidang memuat absensi/tanggapan tersaring scope yang
   sama. Tanpa Playwright.
- Uji: `node tools/test-v181.mjs` diperbarui (statis +
  server sandbox: operator/Admin TU edit berita acara,
  PK peserta/pejabat/Kepala/PK lain ditolak edit, Hadir
  wajib tanggapan+TTD canvas PNG sah, Tidak Hadir wajib
  alasan tanpa tanggapan/TTD tersimpan, rekap seluruh PK
  termasuk Belum mengisi + cetak/unduh Operator/Kepala,
  scope PK peserta/bukan peserta, restart DB) — hasil
  persis di laporan paket; regresi Sidang TPP terkait.

## Definisi v1.82 — Ubah Data dari List Registrasi (APP_VERSION v1.82)

Permintaan Fayhsa 17 Des 2026: tombol **Ubah Data** di list menu
Registrasi (bukan Daftar Klien umum), khusus Bagian Registrasi,
membuka Wizard Registrasi terisi data klien/penjamin/layanan.
1. **Akar masalah**: wizard hanya bisa dibuka untuk melanjutkan
   registrasi belum selesai; tab Data Klien klien terikat hanya
   ringkasan baca-saja dan identitas klien terdaftar tidak punya
   jalur ubah sama sekali (hanya perkara/penjamin/assign yang bisa
   diubah, tersebar di Profil 360). Registrasi yang sudah SELESAI
   tidak bisa dibetulkan datanya dari list Registrasi.
2. **Tombol + mode ubah**: tombol `Ubah Data` di tabel list
   Registrasi untuk baris yang sudah terikat klien (termasuk tahap
   SELESAI), hanya tampil untuk Bagian Registrasi (Kasubsi
   Registrasi/Operator Registrasi) + Admin TU
   (`bisaBagianRegistrasi`); Kepala/Kasi/Kasubsi lain/PK biasa
   tidak melihatnya dan server tetap menolak (lantai
   `requireRegistrasi` di semua jalur simpan). Klik membuka wizard
   yang sama dalam `REGW.modeUbah` terisi detail klien segar +
   penjamin + layanan registrasi itu; tab Data Klien/Penjamin/
   Assign Layanan bebas diklik, simpan per tab. `Lanjutkan`
   (registrasi belum selesai) tetap mode normal.
3. **Data Klien**: form wizard yang sama (`regWizKlienFormHTML`
   satu sumber klien baru + mode ubah) terisi identitas tersimpan;
   simpan lewat `PUT /api/klien/:id` baru — satu-satunya pintu
   ubah identitas, whitelist field form Data Klien saja. Nomor
   registrasi/nomor lama/status/program/PK/perkara tidak bisa
   diubah dari sini (kiriman diabaikan), jadi tidak ada klien
   duplikat dan nomor registrasi tidak pernah berubah; NIK
   bentrok klien lain 409, klien terarsip 409, nama kosong 400,
   kelurahan menurunkan kecamatan/kota/provinsi seperti pembuatan
   klien, nomor HP berubah menyimpan nomor lama ke riwayat
   (pola v1.59). Perkara tetap lewat Assign/Ubah Assign + modal
   Ubah Data Perkara existing.
4. **Penjamin**: daftar penjamin yang sama + tombol `Ubah` per
   penjamin (modal + `PUT /api/klien/:id/penjamin/:pid` existing,
   refresh kembali ke wizard), tambah penjamin baru dan pakai
   penjamin riwayat tetap jalur existing; satu penjamin aktif.
5. **Assign Layanan**: penyerahan berkas (jenis penyerahan/
   pemohon/tanggal/dasar hukum) bisa diubah dan disimpan lewat
   `PUT /api/registrasi/:id` existing; layanan ter-assign tampil
   dengan tombol `Ubah Assign Layanan` existing (hanya selama
   alur belum berjalan, server 409 sesudah PK ditunjuk/surat
   terbit/riwayat lama). Mode ubah SENGAJA tanpa form assign
   baru/dokumen usulan/penunjukan PK, supaya mengubah data tidak
   membuat episode/tugas/WhatsApp duplikat — tambah layanan baru
   tetap lewat Lanjutkan/Registrasi Baru.
6. Tanpa perubahan skema/matriks/angka; `APP_VERSION` v1.82 satu
   sumber. Tanpa Playwright.
- Uji: `node tools/test-v182.mjs` — hasil persis di laporan
  paket; regresi wizard/peran/ubah assign terkait + kunci
  APP_VERSION test lama disesuaikan.

## Definisi v1.83 — Badge Tugas PK = Progres Litmas di Semua Permukaan (APP_VERSION v1.83)

Screenshot Fayhsa 17 Des 2026: kartu Tugas PK "Laksanakan
Litmas PB, PK Ahmad Saipulloh, Tenggat 22 Des 2026" ber-badge
"Tugas Selesai" padahal Litmas belum final Srikandi (laporan
final belum ter-upload) — melanggar aturan v1.77 (Selesai hanya
sesudah PDF laporan final Srikandi ter-upload) dan tidak
konsisten dengan Tugas PK terkait Profil 360 v1.80 yang sudah
berlabel progres Litmas.
1. **Akar masalah**: kartu itu adalah kartu Tugas PK di Detail
   Registrasi. Server `klienDetail` sudah membawa
   `progres_litmas_label`/`status_tampilan` sejak v1.80, tetapi
   render Detail Registrasi mengabaikannya dan membaca status
   tugas tersimpan mentah (`tugasStatusBadge(t.status)`).
   Permukaan lain yang sama: tabel Tugas Saya, modal Detail
   Tugas, dan tabel Tugas PK pejabat (badge status tersimpan,
   walau `GET /api/tugas` sudah menurunkan SELESAI→DIPROSES
   untuk tugas ber-`litmas_id`); kedudukan episode Litmas di
   Detail Registrasi + daftar layanan wizard juga masih
   berlabel status tersimpan "Aktif", bukan progres Litmas
   seperti Profil 360. Beranda/dashboard pejabat bersih
   (hanya tugas BARU + badge urgensi, tanpa badge status).
2. **Satu sumber server** `tampilanTugasV183` +
   `litmasUntukTugasV183`: Litmas episode tugas dikenali dari
   tautan langsung `litmas_id`, atau episode yang sama lewat
   alur kedudukan/registrasi tugas itu (tugas lama bisa hanya
   membawa kedudukan/registrasi; layanan lain di bawah
   registrasi yang sama tidak ketempelan Litmas sebelahnya),
   atau kedudukan episode Litmas seprogram terbaru klien.
   Label = progres Litmas `labelProgresLitmasV180` (tahap
   Monitoring: Pelaksanaan PK/Anev/Antrean Sidang TPP/Sidang
   TPP/Litmas Final Pengiriman Srikandi/…); "Alur Selesai"
   hanya sesudah PDF laporan final Srikandi ter-upload
   (`laporanFinalTeruploadV177`), dan status turunan tugas
   SELESAI tersimpan sebelum itu tampil DIPROSES. Dipakai
   `klienDetail` (Profil 360 + Detail Registrasi),
   `GET /api/tugas` (Tugas Saya + Tugas PK pejabat; membawa
   `progres_litmas_label`/`status_tampilan`/`status_turunan`/
   `status_tersimpan`/`litmas_episode_id`, pelaksanaan +
   nomor/status Litmas dari episode yang sama), dan
   `GET /api/tugas/:id`.
3. **Satu pintu badge UI** `tugasBadgeHTML(t)`: ada
   `progres_litmas_label` → badge progres itu (info, hijau
   hanya Alur Selesai); tugas tanpa Litmas tetap badge status
   tugas (Tugas Baru/Diproses/Selesai). Dipakai kartu Tugas PK
   Detail Registrasi, tabel Tugas Saya, modal Detail Tugas,
   tabel Tugas PK pejabat, dan Tugas PK terkait Profil 360 —
   tidak ada lagi permukaan membaca `tugasStatusBadge(t.status)`
   mentah. Baris tahap/pelaksanaan di bawah badge tidak
   mengulang label progres yang sama; "Selesai <tanggal>"
   hanya tampil sesudah Alur Selesai (atau tugas non-Litmas
   selesai). Kedudukan di Detail Registrasi + daftar layanan
   wizard (mode normal + Ubah Data v1.82) memakai
   `labelStatusKedudukan` yang sama dengan Profil 360.
   Tambahan Fayhsa 17 Des 2026 (Layanan/Kedudukan Litmas PB
   masih berlabel Aktif): kedudukan episode Litmas berstatus
   tersimpan Aktif TIDAK PERNAH berlabel "Aktif" di permukaan
   mana pun — termasuk klien ber-keaktifan aktif. Server
   `labelKedudukanLitmasV183` memastikan
   `status_label_turunan` tidak kosong (Litmas lewat alur
   kedudukan/tugas kedudukan/alur registrasi kedudukan ini/
   seprogram terbaru, label `progresLitmasV183` bergerbang
   final v1.77, cadangan "Pelaksanaan PK" bila baris Litmas
   tidak ada), dan `labelStatusKedudukan` UI mengembalikan
   label progres/cadangan itu sebelum cabang keaktifan aktif.
4. **Nomor registrasi standar semua permukaan** (tambahan
   Fayhsa 17 Des 2026): nomor tampil selalu format standar
   `NNNN/KODE/BULAN_ROMAWI/TAHUN` bila nomor resminya ada;
   nomor lama asli berkode (PB/CB/dsb.) tetap apa adanya; REG
   lama dipetakan ke format standar khusus tampilan
   (`petakanRegLamaV183` server + cermin `petakanRegLamaUI`):
   urut = digit sesudah `REG-YYYY-` (nol depan dibuang, minimal
   4 digit, digit utuh dipertahankan anti-tabrakan), kode
   DW/AN/AB dari kategori (AB hanya terbukti <12 tahun/program
   ANAK_DI_BAWAH_12 pola v1.36), bulan romawi dari tgl_daftar
   (cadangan created_at klien, lalu Januari), tahun dari nomor
   REG — cth REG-2026-053490 Dewasa daftar Des 2026 tampil
   53490/DW/XII/2026. Server melengkapi `no_registrasi_tampil`
   di semua respons API (satu pintu middleware, sumber
   kategori/tanggal dari baris klien pemilik nomor) dan
   `noRegTampil` UI memakainya, jadi nomor sama di Beranda,
   Daftar Klien, Profil 360, Registrasi/wizard, Litmas, Tugas
   Saya/Tugas PK, Monitoring/Alur, Buku Register, Izin/
   Pengawasan/Pendampingan, Data Perlu Perbaikan, cetak, dan
   WhatsApp penunjukan. Data lama TIDAK diubah: nilai
   tersimpan, ekspor/impor, dan pencarian nomor REG/lama tetap
   membaca nilai asli; pencarian nomor hasil pemetaan di
   Daftar Klien ikut menemukan kliennya. Nomor terpetakan
   adalah label tampilan, bukan nomor resmi terbit generator
   v1.36.
5. **Menu Registrasi: kartu statistik + filter pencarian**
   (tambahan Fayhsa 17 Des 2026): di bawah kartu langkah, tiga
   kartu statistik dari baris daftar yang sama (scope server):
   Kategori Klien (Dewasa/Anak/tanpa kategori-belum terikat),
   Penjamin (ada penjamin aktif/belum ada/dilewati), dan Jenis
   Layanan (rincian per jenis ter-assign + Belum assign).
   Baris rincian kartu bisa diklik jadi filter (klik lagi
   melepas). Toolbar menambah filter Kategori Klien, Penjamin,
   dan Jenis Layanan di samping langkah/jenis masuk; kotak cari
   mencari klien (nama + nomor asli/terpetakan), penjamin
   (nama/hubungan), dan layanan (jenis/program) sekaligus.
   Server `GET /api/registrasi` membawa `klien_kategori`,
   `penjamin_nama/hubungan/status`, `layanan_jenis/program`
   (kedudukan registrasi, cadangan alur episode) per baris dan
   menerima query `kategori/penjamin/layanan/q` dengan definisi
   yang sama; sel Klien tabel menampilkan kategori + layanan +
   penjamin. Scope peran tidak berubah.
6. Tanpa perubahan skema/matriks/angka dan tanpa mengubah
   data/status tersimpan apa pun (murni label turunan saat
   dibaca; filter status Tugas Saya/Tugas PK tetap membaca
   status tersimpan, badge-nya yang turunan). Posisi/alur
   tidak diubah manual. `APP_VERSION` v1.82 → v1.83 satu
   sumber. Tanpa Playwright.
- Uji: `node tools/test-v183.mjs` — hasil persis di laporan
  paket; regresi v177/v180/v182 + kunci APP_VERSION test lama
  disesuaikan.

## Definisi v1.84 — Preview File Dulu, Baru Download (APP_VERSION v1.84)

Aturan Fayhsa 17 Des 2026: SEMUA file yang bisa diunduh harus
preview dulu pakai modal, baru kalau mau download klik tombol
Download di modal itu.
1. **Satu pintu preview** `bukaPreviewFile` + `tombolPreviewHTML`
   (public/app.js): klik file/tombol Unduh membuka modal preview —
   PDF tampil iframe, gambar tampil img, halaman HTML laporan/
   rekap/sprint lokal/surat tugas tampil iframe tersandbox
   (tombol cetak di dalamnya tetap jalan), DOCX/DOC/CSV/format
   lain tampil keterangan "Pratinjau tidak tersedia untuk format
   …" + tombol Download. File diambil dari endpoint unduh
   EXISTING yang bergerbang sama (scope akses server tidak
   berubah, tidak ada jalur publik baru) dan ditampilkan dari
   salinan memori browser; tombol **Download** di modal yang
   benar-benar mengunduh, nama file dari header server (format
   rapi yang sudah disepakati, mis. `Foto Pelaksanaan Tugas -
   <nomor Litmas> - <tanggal>.jpg`, `Surat Tugas - …`,
   `Laporan Litmas Draft - …`) atau nama cadangan permukaan
   pemanggil untuk halaman HTML tanpa header unduh. Nama file
   mentah tidak ditampilkan di mana pun (daftar dokumen Profil
   360, dokumen usulan, pemilih dokumen B1, judul/meta modal).
2. **Nama unduhan rapi semua jenis dokumen** (server
   `namaUnduhanDokumenV180` diperluas): label jenis + nomor
   Litmas/register + tanggal unggah + ekstensi — dokumen umum,
   dokumen usulan, dokumen penerimaan klien, PDF final Srikandi,
   DOCX sprint, dan scan TTD sprint tidak lagi bernama file
   mentah. Kunci test-v180 "dokumen umum tetap nama aslinya"
   disesuaikan ke aturan ini.
3. **Permukaan diaudit/diubah (22 titik)**: dokumen Profil 360
   semua jenis (bukti pelaksanaan foto/surat Srikandi/draft,
   dokumen usulan, dasar hukum, final Srikandi, Sprint Litmas
   DOCX, Sprint Bertandatangan, foto klien), dokumen usulan per
   kedudukan, dokumen penerimaan klien (kedudukan + Detail
   Registrasi), bukti baca-saja Alur Kasus, draft di detail
   Litmas/diskusi Anev + antrean Anev, checklist Langkah Tugas,
   Langkah Tugas (foto/surat/draft), PDF final Srikandi di modal
   Kirim Srikandi (tombol baru "Lihat PDF Final Srikandi"),
   laporan Sidang TPP (cetak + unduh + peserta), rekap absensi
   (cetak + unduh), template CSV impor klien, sprint lokal,
   surat tugas cetak Alur Kasus, foto klien besar Profil 360 +
   foto Profil Saya (klik foto = preview). Jaring pengaman klik
   `POLA_UNDUH_V184`: tautan unduh `/api/...` lama yang lolos
   dari permukaan mana pun tetap masuk preview, tidak langsung
   mengunduh/membuka tab file. Ekspor CSV selain template impor
   tidak ada di aplikasi; template Litmas/Sidang TPP hanya
   endpoint (tanpa tombol UI) dan ikut pola jaring pengaman.
4. **KECUALI draft sprint Google Docs** (tambahan Fayhsa 17 Des
   2026): tombol Surat Perintah (Sprint) yang ber-URL Google
   Docs tetap langsung membuka Google Docs di tab baru — mesti
   akun Google PK itu sendiri — TIDAK masuk modal preview;
   begitu juga tautan sprint di log Admin Sprint. Sprint lokal
   (tanpa URL Google Docs) masuk preview. Cetak dalam aplikasi
   (`window.print`, dialog cetak = pratinjau) tidak berubah.
5. **Modal tidak menumpuk**: preview menggantikan isi modal yang
   sedang terbuka (node DOM modal sebelumnya disimpan utuh,
   isian form tidak hilang), Tutup/X/backdrop mengembalikan
   modal sebelumnya; tanpa modal sebelumnya Tutup menutup modal.
   Satu modal preview saja — preview dari preview mengganti isi.
   HP rapi: modal preview maks 920px, frame/gambar maks 62dvh
   di HP, tombol kaki melipat penuh.
6. Tanpa perubahan skema/matriks/angka/scope; `APP_VERSION`
   v1.83 → v1.84 satu sumber. Tanpa Playwright.
- Uji: `node tools/test-v184.mjs` — hasil persis di laporan
  paket; kunci APP_VERSION test lama + kunci nama unduhan
  dokumen umum test-v180 disesuaikan.

## Definisi v1.85 — Nomor Sprint Tanpa Tahun + Nomor Reg Litmas Ber-Tahun (APP_VERSION v1.85)

Dua arahan Fayhsa 17 Des 2026: "Nomor WP.10.PAS.8/PK.07.01/XXX
(sprint ga pake tahun)" lalu koreksi "WP.10.PAS.8/PK.07.01/XXX/2026
dibuat nomor reg Litmas, di-update PK setelah selesai Srikandi
di akhir". Interpretasi yang dibangun: dua nomor mirip, beda
fungsi — jangan dicampur.
1. **Nomor sprint/surat perintah TANPA tahun**:
   `WP.10.PAS.8/PK.07.01/XXX`, XXX urutan dikosongkan `…..`
   untuk diisi tangan belakangan (keputusan lama 12 Des 2026,
   bukan penomoran otomatis, bukan literal XXX). Generator
   existing (`nomorSprint` config instansi) memang sudah begitu;
   v1.85 mengunci satu sumber urutan kosong
   (`NOMOR_URUT_SPRINT_KOSONG`) untuk sprint lokal, payload
   placeholder `nomor_urut` Google Docs, dan fallback backend,
   plus normalisasi tampilan: nomor sprint lama yang telanjur
   tersimpan ber-tahun (bentuk nomor reg) tampil tanpa tahun di
   detail Litmas (`sprintView`), cetak sprint lokal + Bukti SPD,
   judul event alur sprint, dan detail aktivitas Sprint terbit —
   urutan dipertahankan, data tersimpan tidak diubah massal.
   Draft sprint lama ber-tahun yang dipakai ulang penunjukan
   baru diluruskan nomornya (draft saja; TERBIT tidak diubah).
   Pola normalisasi wajib segmen urutan di antara PK.07.01 dan
   tahun, jadi SE PAS-1736.PK.07.01/2026 tidak tersentuh.
   Template Google Docs milik Fayhsa di luar Monalisa: baris
   nomornya harus `WP.10.PAS.8/PK.07.01/{{nomor_urut}}` tanpa
   segmen tahun literal — Monalisa tidak bisa menghapus teks
   literal template.
2. **Nomor reg Litmas BER-TAHUN**:
   `WP.10.PAS.8/PK.07.01/XXX/2026`, kolom baru
   `litmas.no_registrasi_litmas` (migrasi v1.85 idempoten +
   `db/schema.sql`, baris lama NULL). Beda dari `no_permintaan`
   (nomor permintaan/register awal existing): nomor lama tidak
   ditimpa dan tetap terbaca/dicari. Satu pintu tulis:
   `PUT /api/tugas/:id/nomor-reg-litmas` sebagai action PK di
   Tugas Saya ("Update Nomor Registrasi Litmas"), hanya PK
   pemilik tugas (Admin TU boleh koreksi lewat pintu sama), PK
   lain 403, dan hanya sesudah laporan final Srikandi
   ter-upload (titik Selesai v1.77) — sebelumnya 409 dan tombol
   tidak tampil. PK mengisi urutan angka; tahun diturunkan
   server dari tanggal upload laporan final (cadangan tanggal
   kirim, lalu tahun berjalan), tidak di-hardcode. Kiriman
   nomor utuh juga diterima asal pola persis
   `<kode_surat>/PK.07.01/<urutan angka>/<tahun 4 digit>`;
   format salah 400 bercontoh, nomor bentrok Litmas lain 409.
   Koreksi sesudah terisi lewat tombol yang sama ("Ubah No. Reg
   Litmas"), tercatat aktivitas + event alur.
3. **Selesai tidak terkunci nomor reg**: sesudah final Srikandi
   tahap/badge tetap Selesai/Alur Selesai; `aksi_berikutnya`
   menjadi Update Nomor Registrasi Litmas sampai nomor terisi,
   checklist Langkah Tugas menambah butir nomor reg. Bila
   Fayhsa kelak mau nomor ini wajib sebelum benar-benar
   selesai, itu keputusan baru — v1.85 tidak mengunci diam-diam.
4. **Tampil konsisten sesudah diisi**: nomor reg final tampil
   di daftar Litmas + cetaknya, detail Litmas, kartu Litmas
   Profil 360 + cetak laporan klien, dan menjadi nomor Litmas
   tampil (`nomorLitmasTampil`: reg final bila ada, selain itu
   `no_permintaan`) di Tugas Saya, Daftar Alur Kasus/Monitoring
   (`litmas_no`), dan detail Alur. Pencarian Litmas menemukan
   nomor permintaan maupun nomor reg final. WhatsApp
   penunjukan tidak memuat nomor sprint/reg (hanya tautan
   draft), surat tugas ST-YYYY non-Litmas dan nomor surat
   perintah tim pengawasan manual tidak disentuh.
5. Tanpa perubahan matriks/angka/status tersimpan; jabatan PK
   jenjang lengkap, tombol Surat Perintah (Sprint) Google Docs,
   dan preview file v1.84 tidak disentuh. `APP_VERSION`
   v1.84 → v1.85 satu sumber. Tanpa Playwright.
- Uji: `node tools/test-v185.mjs` — hasil persis di laporan
  paket; regresi v184/v183 + sprint terkait (v130/v137/v146)
  dan kunci APP_VERSION test lama v158–v184 disesuaikan.

## Definisi v1.86 — Ganti Klien / Batalkan Registrasi Salah Pilih (APP_VERSION v1.86)

Pertanyaan Fayhsa 17 Des 2026: "gimana kalo salah pilih klien
ketika mau di register layanan? jadi kliennya diganti aja, atau
di batalkan untuk register ini" (screenshot list Registrasi
tahap Penjamin: Lanjutkan/Ubah Data/Lihat). Dua jalan keluar
dibangun, khusus Bagian Registrasi (Kasubsi Registrasi/Operator
Registrasi) + Admin TU, tombol di list + detail Registrasi,
gerbang server `requireRegistrasi` — Kepala/Kasi/Kasubsi
lain/PK tombol tidak tampil + API 403.
1. **Akar masalah**: ganti klien lewat PUT registrasi memang
   sudah boleh sebelum penjamin, tetapi begitu penjamin terisi
   (tahap Penjamin di screenshot) ditolak 409 tanpa jalan
   keluar; batalkan registrasi belum ada sama sekali (DITOLAK
   dihapus v1.51 karena penolakan berkas di luar sistem).
2. **Batas aman bersama** (`galatBelumSelesaiV186`): hanya
   registrasi belum selesai dan belum assign layanan — belum
   ada kedudukan tertaut (registrasi.kedudukan_id/alur episode
   berkedudukan/ber-Litmas) dan belum ada tugas PK (jadi belum
   ada surat tugas/sprint/WhatsApp). Sudah assign/selesai:
   ditolak 409 berarahan Ubah Assign Layanan (selama belum
   berjalan) atau arsip salah input Admin TU existing —
   riwayat episode tidak dipindah orang/dihilangkan.
3. **Ganti Klien** (`POST /api/registrasi/:id/ganti-klien`):
   klien yang benar dipilih dari klien existing atau dibuat
   baru lewat form Data Klien wizard yang sama (nomor resmi
   diterbitkan biasa). Data penyerahan (jenis masuk/pemohon/
   tanggal/surat/dasar hukum/penjamin dilewati) hidup di baris
   registrasi, otomatis mengikuti. Penjamin + dokumen usulan
   yang lahir selama registrasi ini ikut pindah ke klien yang
   benar; penjamin lama klien salah pilih yang hanya dipilih
   ulang tidak dipindah (riwayat utuh, klien benar memilih/
   mendaftar penjaminnya di wizard), penjamin aktif klien
   benar tidak diturunkan diam-diam (yang pindah masuk
   riwayat, bisa dipilih lagi), dan penjamin aktif lama klien
   salah pilih yang dulu dinonaktifkan isian episode ini
   diaktifkan kembali. Klien salah pilih tidak dihapus/
   diarsipkan, hanya lepas dari registrasi ini. Alur episode
   yang sama diikat ulang (bukan alur/episode/tugas/WhatsApp
   baru) + event GANTI_KLIEN + aktivitas di kedua klien.
   Registrasi jembatan finalisasi Srikandi tidak bisa ganti
   klien (terikat klien asal Litmas-nya) — batalkan lalu buat
   registrasi baru.
4. **Batalkan Registrasi** (`POST /api/registrasi/:id/batalkan`):
   alasan wajib, penanda terminal manusia di kolom baru
   `registrasi.dibatalkan_pada/dibatalkan_oleh/alasan_pembatalan`
   (migrasi v1.86 idempoten + `db/schema.sql`; tahap turunan
   `DIBATALKAN`, bukan nilai tahap tersimpan baru supaya CHECK
   DB lama utuh). Tampil di list ber-badge Dibatalkan + filter
   langkah + hitungan ringkasan, detail menampilkan alasan/
   pembatal/tanggal; tidak bisa dilanjutkan (PUT registrasi/
   tahap, selesaikan-wizard, wizard atomik kunci lama, ikat
   klien baru, assign layanan, dan penunjukan PK atas
   registrasi itu semua 409), tidak masuk antrean Beranda,
   dan tidak melebur jadi wakil episode aktif di dedupe
   v1.59. Data tidak dihapus (audit aktivitas + event
   REGISTRASI_DIBATALKAN), klien/penjamin tetap utuh.
5. **Cek nama klien lama** (tambahan Fayhsa 17 Des 2026):
   saat nama klien baru diketik di wizard (termasuk form klien
   baru modal Ganti Klien), nama sama/mirip yang pernah ada
   ditandai penanda berisi detail kasus/perkara sebelumnya
   (perkara utama/tindak pidana/pasal, kedudukan + Litmas
   sebelumnya), tanggal pembimbingan yang lalu, status klien
   (keaktifan turunan + status tersimpan), nama PK, dan jenis
   bimbingan/program (tambahan Fayhsa 17 Des 2026)
   (`GET /api/klien/cek-nama-lama`, khusus Bagian Registrasi +
   Admin TU — peran lain 403 dan tetap saran nama umum tanpa
   detail). Registrasi memilih **Pakai klien lama ini**
   (perkara baru di bawah klien sama) atau **Orang berbeda —
   tetap buat klien baru**; tidak ada gabung otomatis,
   keputusan Registrasi. Klien terarsip tidak ditandai.
6. Tanpa perubahan matriks/angka keaktifan; `APP_VERSION`
   v1.85 → v1.86 satu sumber. Tanpa Playwright.
- Uji: `node tools/test-v186.mjs` — hasil persis di laporan
  paket; regresi v182/v183/v185 + kunci APP_VERSION test lama
  disesuaikan.

## Definisi v1.87 — Audit Log Admin + Hapus Kartu Statistik Registrasi (APP_VERSION v1.87)

Permintaan Fayhsa 17 Des 2026: "buatin menu audit log dong di
admin buat tracing perubahan yang terjadi semua usernya";
tambahan hari yang sama: kartu statistik Kategori Klien /
Penjamin / Jenis Layanan di menu Registrasi tidak usah
ditampilkan.
1. **Pencatatan terpusat satu pintu**: tabel baru `audit_log`
   (migrasi v1.87 idempoten + `db/schema.sql`; waktu, user
   id+nama+peran snapshot, aksi, modul, id+label entitas,
   detail ringkas, IP/user-agent). Middleware menangkap setiap
   mutasi POST/PUT/PATCH/DELETE yang SUKSES (2xx) sesudah login
   untuk semua user/modul (klasifikasi modul/aksi dari jalur:
   Buat/Ubah/Hapus/Arsipkan/Pulihkan/Batalkan/dll; label entitas
   dari klien/Litmas/registrasi/tugas/sidang/user terkait).
   Login sukses, login gagal (tanpa password, tanpa identitas
   yang diketik), dan logout dicatat eksplisit. GET tidak
   dicatat (termasuk unduh/pratinjau dokumen v1.84 — endpointnya
   sama, mencatatnya menyesatkan); mutasi ditolak (4xx/5xx)
   tidak dicatat kecuali login gagal; callback luar tanpa login
   tidak dicatat. Kegagalan menulis audit tidak menggagalkan
   permintaan utama. Audit mulai tercatat sejak v1.87;
   aktivitas lama per klien tidak dimigrasi/digabung massal dan
   tetap tampil seperti sebelumnya.
2. **Nilai sensitif tidak pernah masuk log**: password, token,
   NIK/NIP, nomor HP, email, alamat, tanggal lahir, tanda
   tangan, dan isi/nama file dihilangkan dari detail (ganti
   password/reset/token dicatat kejadiannya saja; profil kontak
   dicatat nama field-nya saja); teks bebas panjang
   (catatan/pesan/isi) hanya panjangnya. Detail = field yang
   dikirim + nilai barunya dibatasi panjang (hook generik tidak
   punya foto sebelum, jadi bukan lama -> baru).
3. **Menu Audit Log grup Administrasi, hanya ADMIN_TU**:
   bukan modul matriks hak akses (tidak bisa diberikan ke peran
   lain); Kepala/Kasi/Kasubsi/PK menu tidak tampil, hash
   `#/audit-log` diarahkan Beranda, API 403. Halaman: kartu
   Hari Ini / 7 Hari Terakhir / User Aktif / Total Catatan,
   filter pencarian + user + modul + aksi + rentang tanggal,
   tabel Waktu | User | Aksi | Modul | Entitas | Detail,
   klik baris = modal detail (termasuk IP/perangkat),
   pagination server-side 50/halaman, Ekspor CSV hasil filter
   (maks 5.000 baris, lewat preview v1.84, nama
   `Audit Log - <tanggal>.csv`) + Cetak tabel saja. Endpoint
   `GET /api/audit-log` + `/api/audit-log/ekspor` khusus admin,
   filter/pagination server-side, parameter divalidasi.
   Tidak ada penghapusan otomatis/retensi — menunggu keputusan
   Fayhsa; jumlah baris tampil di kartu Total Catatan.
4. **Kartu statistik Registrasi dihapus**: kartu Kategori
   Klien / Penjamin / Jenis Layanan (v1.83) tidak lagi tampil
   di menu Registrasi (`regStatistikHTML`/`regFilterStatistik`
   dihapus). Filter dropdown kategori/penjamin/layanan +
   pencarian teks tetap jalan persis; `regStatistik()` hanya
   untuk opsi dropdown layanan. Kartu langkah registrasi tidak
   disentuh.
5. Tanpa perubahan status turunan/alur/matriks/angka;
   `APP_VERSION` v1.86 → v1.87 satu sumber. Tanpa Playwright.
- Uji: `node tools/test-v187.mjs` — hasil persis di laporan
  paket; regresi v180–v186 + kunci APP_VERSION test lama
  v158–v186 dan assert kartu v183 disesuaikan.

## Definisi v1.88 — Mode Gelap/Terang + Profil Saya Admin TU (APP_VERSION v1.88)

Permintaan Fayhsa 17 Des 2026: toggle mode gelap dan terang;
tambahan paket yang sama: fitur Profil Saya berlaku juga buat
Admin TU.
1. **Toggle tema** tombol matahari/bulan di topbar (dekat badge
   user) dan pojok halaman login/ganti password, `aria-pressed` +
   label jelas, ukuran sentuh 40px (HP + desktop). Pilihan
   tersimpan per perangkat/browser di `localStorage`
   (`monalisa-tema`); belum pernah memilih = ikut preferensi sistem
   (`prefers-color-scheme`, termasuk perubahan sistem selagi
   aplikasi terbuka), sekali user memilih pilihan user menang.
   Tema awal dipasang script kecil di `<head>` index.html sebelum
   CSS dimuat (tanpa kedip salah tema); `color-scheme` + meta
   `theme-color` mengikuti. Transisi tema halus dan mati pada
   `prefers-reduced-motion`.
2. **Mode gelap** lapisan token + permukaan di akhir
   `public/style.css` (`html[data-tema="gelap"]`): latar, kartu,
   tabel, modal, form/input/dropdown (termasuk panah), sidebar,
   topbar, badge, tombol, teks muted, border, skeleton/loading,
   chat, pipeline/wizard, peta (panel/kontrol; ubin peta tetap),
   dan grafik (donut/bar CSS + Chart.js teks/grid/batang navy
   disesuaikan, termasuk grafik yang sudah tergambar saat toggle).
   Brand navy + emas dipertahankan, logo tidak diubah bentuk/
   warna dasarnya dan tetap terlihat di kedua mode. Mode terang
   tidak berubah dari v1.87. **Cetak selalu terang** apa pun tema
   layar (token + permukaan + badge dikembalikan terang di
   `@media print`, tombol toggle tidak tercetak). Murni tampilan:
   tanpa perubahan API/skema/data/matriks/sesi; keamanan role
   server, idle 30 menit, dan cache no-store tidak disentuh.
3. **Profil Saya untuk Admin TU.** Pemeriksaan kode: endpoint
   `/api/profil` + foto sejak v1.64 hanya `requireAuth` tanpa
   gerbang peran/matriks dan dropdown badge user tanpa syarat
   peran, jadi Admin TU sebenarnya sudah bisa — hanya belum
   teruji khusus Admin TU dan teksnya menyuruh "hubungi Admin TU"
   ke dirinya sendiri. v1.88 menegaskan + mengunci dengan test:
   Admin TU membuka Profil Saya, unggah/ganti/hapus foto (editor
   geser+zoom yang sama), dan mengubah nomor HP/email/email
   Google/alamat domisili dirinya; catatan Profil Saya dan pesan
   penolakan server untuk Admin TU mengarah ke Manajemen User.
   Batas tetap untuk semua peran: field kepegawaian (nama/NIP/
   peran/seksi/jabatan/pangkat/bagian/username/aktif) ditolak
   server di jalur Profil Saya — Admin TU mengubah data dirinya
   yang terkunci lewat Manajemen User existing, pengelolaan user
   lain tidak berubah, dan user lain tidak bisa mengubah profil
   Admin TU lewat jalur Profil Saya (tanpa parameter id; id orang
   lain ditolak). Baris sendiri di Manajemen User kini menampilkan
   foto profil sendiri. Perilaku peran lain tidak berubah.
4. `APP_VERSION` v1.87 → v1.88 satu sumber. Tanpa Playwright.
- Uji: `node tools/test-v188.mjs` — hasil persis di laporan
  paket; regresi relevan + kunci APP_VERSION test lama
  v158–v187 disesuaikan.

## Definisi v1.89 — Percepatan Loading Beranda + Menu (APP_VERSION v1.89)

Keluhan Fayhsa 17 Des 2026: loading dashboard (Beranda) dan menu
lain terasa lama. Terukur di salinan DB terintegrasi (9.691 klien,
10.865 Litmas/alur, Admin global, median): dashboard 13,5 dtk,
Monitoring 80,9 dtk, Agenda 13,3 dtk — Beranda memuat
dashboard+laporan+monitoring+agenda berurutan sehingga totalnya
±107 dtk sebelum tampil penuh. Akar masalah terbukti:
`butuhPerhatianAlur` ±12,1 dtk (hasil 0 baris) dan hitungan perPK
Monitoring ±66,7 dtk (60 PK x 3 query), karena predikat tahap/
status turunan + wakil episode dievaluasi ulang untuk SELURUH
alur historis (10.865 baris) di tiap query, padahal pipeline/
butuh perhatian/perPK hanya menghitung episode bertugas terdaftar
(v1.56). Ditambah: tidak ada kompresi gzip (aset awal ±1,6 MB
mentah), library grafik ±206 KB dimuat di halaman awal padahal
hanya dipakai Monitoring, Beranda menunggu 17 permintaan
referensi form + 4 endpoint berurutan, dan overlay loading menu
menahan menu cepat minimum 650ms (v1.80/v1.81).
1. **Fakta alur bertugas sekali hitung** (`barisAlurBertugasV189`):
   baris bertugas disaring sekali lewat CTE MATERIALIZED (saringan
   bertugas jalan dulu), tahap/status turunan dihitung sekali per
   baris dengan SQL yang sama persis, wakil + arsip sama, lalu
   di-cache 15 detik (dibuang setiap mutasi HTTP, pola cache
   partisi v1.43) dan dipakai bersama dashboard (menunggu jadwal +
   butuh perhatian), Monitoring (pipeline, selesai bulan ini,
   aktif/menunggu sidang/selesai per PK), dan Agenda (butuh
   perhatian). Scope peran + PK-episode cermin JS persis
   `alurScopeWhere` + `pkEpisodeAlurSQL`. Daftar Alur terdaftar +
   Antrean TPP memakai CTE bertugas yang sama. Definisi tahap/
   status/wakil/arsip/scope dan semua angka tidak berubah —
   dibuktikan setara query lama di test-v189 (fixture bertugas +
   DB terintegrasi). Cache partisi keaktifan TTL 2 -> 15 detik
   (mutasi membuang cache dan kunci memuat PRAGMA data_version,
   jadi perubahan langsung ke berkas data saat server jalan —
   mis. skrip impor — juga langsung terlihat, tidak menunggu TTL).
2. **Hitungan menunggu finalisasi** dashboard/agenda tanpa join
   peserta ganda + DISTINCT (cukup EXISTS peserta dalam scope);
   `CAST(sidang_id AS INTEGER)` + indeks ekspresi v1.89 supaya
   kolom TEXT warisan impor tidak memindai `sidang_klien` per
   sidang (id ejaan 'X.0' kini cocok, konsisten pola id di seluruh
   sistem). Migrasi indeks v1.89 idempoten berpenjaga kolom
   (dokumen Litmas/klien+jenis, pengingat per tugas, sprint per
   Litmas, finalisasi peserta Litmas+status, tugas PK+status,
   ekspresi sidang_klien) + cermin `db/schema.sql`; tanpa ubah
   data/kolom.
3. **Gzip** respons teks/json/js/css/svg >= 1 KB bila browser
   menerima (zlib bawaan, tanpa dependensi baru; dipasang sesudah
   session supaya header sempat dipasang), hasil aset statis
   di-cache per isi. Unduhan attachment, foto/PDF, range, 204/304
   tidak disentuh; Cache-Control existing tidak berubah
   (no-cache statis, no-store API utuh). Aset awal ±1,6 MB ->
   ±0,55 MB terkirim; JSON dashboard 70 KB -> 9,5 KB, agenda 124 KB -> 12,7 KB.
4. **Muat awal lebih ringan**: library grafik dimuat malas saat
   Monitoring pertama dibuka (pola Leaflet; gagal muat = pesan
   kosong existing, tabel tetap bisa dipakai); hak akses + fungsi
   dimuat paralel; referensi form dimuat di latar (Beranda tidak
   menunggu 17 permintaan — form tetap menunggu
   `pastikanRefForm()` v1.68); empat sumber Beranda dimuat paralel
   dengan penanganan gagal per sumber persis sebelumnya (pipeline
   tetap satu sumber /api/monitoring v1.61).
5. **Overlay loading menu tetap** (kartu particle + skeleton
   seragam tiap klik menu, permintaan Fayhsa v1.80/v1.81 tidak
   dihapus): durasi minimum 650 -> 300ms supaya animasi tetap
   terlihat mulai tetapi menu yang datanya sudah siap tidak
   ditahan lebih lama dari perlu; maks 8 detik, pointer-events
   none, token anti klik beruntun, dan reduced-motion tanpa
   minimum tetap utuh. Mode gelap/terang v1.88 tidak disentuh.
6. Terukur sesudah (DB + cara ukur sama): dashboard 13,5 dtk ->
   ±0,19 dtk, Monitoring 80,9 dtk -> ±0,07 dtk, Agenda 13,3 dtk
   -> ±0,15 dtk, empat endpoint Beranda ±0,51 dtk total; dashboard
   jeda 2,3 dtk antar panggilan ±0,17 dtk (cache 15 detik kena). Angka dashboard/
   Monitoring/Agenda sama persis sebelum-sesudah.
- `APP_VERSION` v1.88 -> v1.89 satu sumber. Tanpa Playwright.
- Uji: `node tools/test-v189.mjs` — hasil persis di laporan
  paket; regresi relevan + kunci APP_VERSION test lama
  v158–v188 dan kunci durasi overlay v180/v181 disesuaikan.

## Definisi v1.90 — Login Layout v8 Gedung Full Layar (APP_VERSION v1.90)

Permintaan Fayhsa 17 Des 2026: pasang login v8 persis preview
`preview-login-layout-v8` ke aplikasi. Gedung full layar pan dari
kata MIGRASI pas di tepi kiri layar ke ujung kanan tulisan fasad di
tengah layar (tahan, kembali, ulang; kecepatan adaptif 26-60 dtk
satu arah, ayunan + napas zoom halus, reduced-motion diam di
tengah), cahaya siang/malam mengikuti toggle gelap/terang v1.88
(filter gedung + lapisan grade/matahari/leak vs malam/lampu, fade
1,4 dtk tidak dipotong transisi tema), bar atas kementerian +
toggle, kutipan PASTI tetap kiri bawah, kartu kaca kanan berisi
logo M asli (`logo-mark-putih.svg`, byte sama dengan preview),
form login asli NIP/password (termasuk lupa password -> Admin TU,
mata password, pesan error, tombol Masuk Aplikasi berpanah),
catatan NIP/username, kaki Aplikasi Internal + nama instansi +
versi. Ganti password memakai shell v8 yang sama. Elemen khusus
preview tidak dipasang: badge "CONTOH PREVIEW", kontrol sapuan
Putar lagi/Pelan/Normal, label shot, bilah progres, teks form
contoh nonaktif — pan jalan otomatis kecepatan normal. Foto
gedung dikeluarkan dari data URI CSS lama menjadi berkas
`public/gedung-login.jpg` (byte identik, 164.122 byte, 1374x656)
supaya bisa di-cache dan CSS menyusut ±219 KB; layout auth lama
(panel kiri + panel kanan Ken Burns, kepala login panel navy +
shine `pasangLogoBrand`, salinan footer `.login-foot`) dibuang,
overlay loading + logo sidebar tidak berubah. Toggle tema v1.88
tetap (kunci `monalisa-tema`, bawaan sistem, tersimpan per
perangkat). Tanpa ubah server/skema/data/peran/sesi.
- `APP_VERSION` v1.89 -> v1.90 satu sumber, tampil di kaki kartu
  login + ganti password. Tanpa Playwright.
- Uji: `node tools/test-v190.mjs` — hasil persis di laporan
  paket; regresi relevan + kunci APP_VERSION test lama
  v158-v189 dan kunci login lama v126/v138/v159/v160/v162/v188
  disesuaikan ke layout v8.

## Definisi v1.91 — Alih PK Klien Pembimbingan Aktif (APP_VERSION v1.91)

Pertanyaan Fayhsa 17 Des 2026: klien pembimbingan aktif yang
PK-nya pindah kantor/alasan lain harus digantikan PK lain — di
mana settingnya. Keadaan existing: alih resmi hanya per tugas
berjalan di menu Tugas PK (`PUT /api/tugas/:id`, satu pintu
`penunjukanPkResmi`), jadi klien aktif historis tanpa tugas
berjalan tidak punya pintu alih dan Profil Klien 360 tidak
menampilkannya.
1. **Satu pintu jelas di Profil Klien 360**: tombol emas
   **Alihkan ke PK Lain** (PK kosong: **Tetapkan PK
   Pembimbingan**) di kepala profil, hanya tampil bila server
   menandai `boleh_alih_pk` (Bagian Registrasi/Admin TU + klien
   Sedang Dibimbing + tidak terarsip). Modal menampilkan PK saat
   ini, pilihan PK pengganti aktif (PK sekarang tidak ikut
   pilihan), dan alasan bebas wajib diisi. Menu Tugas PK memberi
   petunjuk satu baris ke pintu ini; alih per tugas berjalan di
   Tugas PK tetap ada untuk episode lain (bukan pintu paralel —
   keduanya memakai `penunjukanPkResmi` yang sama).
2. **Endpoint `POST /api/klien/:id/alih-pk`** (`pk_id` +
   `alasan_alih`, alasan bebas maks 500 karakter, berlaku hari
   itu juga — pola existing tidak memakai tanggal berlaku
   terpisah). Kewenangan sama persis alih tugas existing: hanya
   Bagian Registrasi (Kasubsi Registrasi/Operator Registrasi) +
   Admin TU; Kepala/Kasi/Kasubsi lain dan PK termasuk PK pemilik
   ditolak 403 di server. PK pengganti wajib PK aktif dan tidak
   boleh sama dengan PK sekarang (400; aturan PK-sama yang sama
   kini juga ditegakkan di alih tugas Tugas PK, yang sebelumnya
   menjadi penunjukan ulang). Klien bukan Sedang Dibimbing
   (Litmas saja/Belum Dibimbing/Berakhir, definisi turunan yang
   sama dengan badge) ditolak 409 berarahan; klien terarsip 409.
3. **Efek konsisten satu transaksi**: caseload (`klien.pk_id`),
   kedudukan episode pembimbingan aktif, tugas layanan berjalan
   ber-PK lama/tertaut episode aktif (termasuk tugas Litmas
   berjalan terkait klien ini — tugas ber-PK lain tidak direbut,
   tugas ad-hoc/selesai dan Litmas historis pasif adalah riwayat
   yang tidak ditulis ulang), Litmas berjalan ber-PK lama tanpa
   tugas, alur yang masih berjalan (+ event `ALIH_PK`), dan
   catatan layanan aktif (pendampingan Berjalan, pengawasan/
   after care Aktif) pindah ke PK baru. Episode aktif tanpa tugas
   berjalan mendapat tugas penunjukan baru (surat tugas DRAFT
   baru, tenggat mengikuti akhir pembimbingan) supaya PK baru
   melihatnya di Tugas Saya. Tugas kedua atas Litmas yang sama
   hanya mengikuti salinan PK-nya — tidak ada tugas/surat/
   WhatsApp dobel. WhatsApp + sprint mengikuti jalur existing:
   hanya episode Litmas berjalan yang ikut pindah (tepat satu
   pesan ke PK baru); alih pembimbingan murni tidak mengirim
   WhatsApp baru.
4. **Riwayat + audit**: satu baris aktivitas `Alih PK
   Pembimbingan` (PK lama -> PK baru, alasan, tanggal, oleh
   siapa) tampil di blok Riwayat Alih PK tab Ringkasan Profil 360
   + Timeline (riwayat alih tugas lama ikut terbaca); audit log
   v1.87 mencatat mutasinya sebagai aksi Alih PK modul Tugas PK
   (PK pengganti + alasan terbaca, nilai sensitif tetap tidak
   masuk log). Tanpa perubahan skema/matriks/status turunan/
   angka keaktifan — yang berpindah hanya penanggung jawabnya,
   jadi hitungan per PK (Beranda/Monitoring/Laporan) mengikuti
   caseload baru.
- `APP_VERSION` v1.90 -> v1.91 satu sumber. Tanpa Playwright.
- Uji: `node tools/test-v191.mjs` — hasil persis di laporan
  paket; regresi relevan + kunci APP_VERSION test lama
  v158-v190 disesuaikan.

## Definisi v1.92 — Hasil/Penggalian di Langkah Tugas (Tidak Mandatory) + Dokumen Cetak Orientasi & Kartu Pembimbingan (APP_VERSION v1.92)

Keputusan Fayhsa 17 Des 2026 09:13 WIB: "kalo mau diinput dari
satu pintu di langkah tugas pk aja, itu juga kuatir si pk males
isi ya, gapapa di munculin tapi gak mandatory ya, oke lanjut
dokumen cetak dan kartu bimbingan nanti kulihat di bagian klien
yang aktif pembimbingan".
1. **Akar/keadaan existing**: field Hasil/Penggalian (kelengkapan,
   rekomendasi PK, Pasal 54, wawancara penjamin/masyarakat/
   pemerintah setempat/lain-lain) + endpoint simpan pelaksanaan
   `PUT /api/litmas/:id` masih hidup, tetapi pintu inputnya
   (modal Catat Pelaksanaan) dihapus v1.80 sehingga tidak ada
   tempat mengisinya; data lama tetap tampil baca-saja di tab
   Penggalian & Riwayat detail Litmas + Profil 360. Tombol Cetak
   Kartu Pembimbingan existing client-side hanya bila orientasi
   tercatat dan tanpa gerbang Sedang Dibimbing di server;
   dokumen Orientasi cetak belum ada (antrean 16 Des 22:55).
2. **Satu pintu Langkah Tugas, tidak mandatory**: tab
   "Hasil/Penggalian (opsional)" di modal Langkah Tugas Tugas
   Saya PK penulis (alur baru maupun Litmas lama), terisi data
   tersimpan, simpan lewat `PUT /api/tugas/:id/hasil-penggalian`.
   Boleh kosong, boleh parsial (field tidak dikirim tidak
   diubah, dikirim kosong dikosongkan), boleh dilewati — tidak
   ada gerbang bukti/draft/anev/TPP/Srikandi/Selesai yang
   membaca field ini dan status/alur Litmas tidak disentuh
   pintu ini. Kelengkapan hanya Lengkap/Belum Lengkap/kosong.
   Hanya PK pemilik tugas (Admin TU boleh koreksi lewat pintu
   sama); PK lain/pejabat 403 server, isian hanya dikirim
   server ke pemilik/Admin TU di daftar/detail tugas.
   Perubahan tercatat `litmas_revisi` + aktivitas (nama field,
   bukan isi) + audit log (isi penggalian tidak masuk audit).
   Tombol/modal Catat Pelaksanaan Litmas TIDAK dihidupkan lagi
   di Profil 360/daftar Litmas/detail Litmas; permukaan itu
   tetap baca-saja, nama file mentah tidak tampil.
3. **Dokumen cetak Orientasi & Kartu Pembimbingan**: tombol
   Cetak Dokumen Orientasi + Cetak Kartu Pembimbingan di seksi
   Orientasi Profil Klien 360 HANYA klien Sedang Dibimbing,
   membuka preview modal v1.84 dari
   `GET /api/klien/:id/dokumen-pembimbingan?jenis=orientasi|kartu`
   (dokumen HTML berkop Bapas, cetak/unduh hanya dokumennya,
   nama unduhan rapi). Server menolak 409 klien Litmas saja/
   Belum Dibimbing/Berakhir/terarsip dan 403 PK bukan
   penanggung jawab pembimbingan klien itu (PK hanya caseload
   sendiri; pejabat sesuai seksi, Kepala/Admin TU semua).
   Isi dari data existing: identitas klien, nomor registrasi
   tampil, program + periode episode pembimbingan aktif, PK,
   penjamin aktif, orientasi tercatat (tanggal/materi/
   pernyataan/nomor kartu — belum tercatat tampil apa adanya,
   tidak dikarang), materi hak/kewajiban/larangan/sanksi
   Standar Bimbingan 2016 (dokumen orientasi), jadwal wajib
   lapor turunan bulanan mendatang + jadwal manual mendatang
   bila ada (dokumen orientasi), dan garis tanda tangan
   klien/saksi penjamin/PK + mengetahui Kepala Bapas. Kartu
   Pembimbingan otomatis dari wajib lapor (tambahan Fayhsa
   17 Des 2026 09:15 WIB): baris kartu (tanggal, kehadiran,
   catatan, tanda tangan PK) ter-generate dari jadwal turunan
   bulanan berjangkar tanggal mulai + catatan wajib lapor
   tercatat (dedupe per bulan, catatan menang; rentang 6 bulan
   ke belakang s.d. 12 bulan ke depan), bukan isian manual
   kosong dan bukan jadwal di luar aturan turunan existing;
   belum ada catatan kehadiran = jadwal turunan tampil dengan
   kolom kehadiran/catatan/TTD kosong untuk dicetak, tanggal
   mulai kosong + tanpa catatan = keterangan jujur belum bisa
   ter-generate. Catat/Ubah Orientasi existing
   tetap; tombolnya hanya tampil klien Sedang Dibimbing.
4. Tanpa perubahan skema/matriks/status turunan/angka;
   `APP_VERSION` v1.91 -> v1.92 satu sumber. Tanpa Playwright.
- Uji: `node tools/test-v192.mjs` — hasil persis di laporan
  paket; regresi v180/v191 + kunci APP_VERSION test lama
  v158-v191 disesuaikan.

## Definisi v1.93 — Arsip Otomatis Klien Berakhir + Beranda Tanpa Arsip (APP_VERSION v1.93)

Keputusan Fayhsa 17 Des 2026: "Klien yang berakhir bimbingan
diarsipkan aja ya", ditambah di tengah paket: "info dashboard
tidak terlihat banyak — arsip berakhir keluar hitungan aktif
dashboard."
1. **Arsip murni turunan, bukan salah input**: klien berstatus
   turunan Berakhir (pernah dibimbing lalu berakhir, ATAU Bebas
   Murni sebagai sub-hitungan di dalamnya) otomatis berlabel
   "Berakhir — Arsip" (`arsip_berakhir` turunan keaktifan yang
   sama, tanpa kolom/tombol manual baru, tanpa ubah/hapus data
   massal, audit log tidak mencatat arsip turunan). BEDA dari
   arsip salah input v1.34 (`arsip_pada`, soft-delete khusus
   ADMIN_TU bisa pulih) — yang itu tidak berubah dan tidak
   dicampur: arsip Berakhir adalah keadaan normal, riwayatnya
   tetap utuh dan terbaca (Profil 360, kedudukan, Litmas,
   penjamin, dokumen, timeline, Buku Registrasi, pencarian,
   saran nama, cek nama klien lama/residivis).
2. **Daftar kerja bersih**: Daftar Klien default hanya klien
   berjalan (Sedang Dibimbing + Belum Dibimbing + Litmas Saja,
   tanpa arsip) ditegakkan server dari partisi keaktifan scope
   yang sama dengan Beranda/Laporan. Arsip ditemukan lewat
   filter "Arsip Berakhir" (`?keaktifan=arsip`, alias lama
   `berakhir` tetap jalan), "Semua termasuk arsip"
   (`?keaktifan=semua`), dan pencarian nama/no registrasi
   (termasuk picker episode baru). Badge "Berakhir — Arsip"
   (+ Bebas Murni bila bebas murni) tampil di daftar arsip,
   kepala Profil 360 (+ pemberitahuan arsip otomatis), picker,
   Buku Registrasi, dan cetak laporan klien; klien berjalan
   tidak berlabel arsip. Scope peran tidak berubah: PK hanya
   arsip caseload-nya, Kepala baca-saja, tidak ada tombol
   arsip/pulihkan manual baru untuk arsip Berakhir.
3. **Hidup lagi alami**: episode/layanan baru yang sah untuk
   klien yang sama (perkara baru/residivis lewat Registrasi)
   membuat status turunannya bukan Berakhir lagi — label arsip
   hilang otomatis dan klien kembali ke daftar berjalan, tanpa
   tombol pulihkan. Gerbang picker/form existing tidak berubah:
   form pembimbingan-pengawasan tetap hanya Sedang Dibimbing,
   arsip tidak membuka layanan untuk klien berakhir dan tidak
   menutup Registrasi membuat episode baru klien lama.
4. **Beranda tanpa arsip di hitungan aktif**: kartu utama
   Beranda kini "Klien berjalan" (Sedang + Belum + Litmas Saja)
   dengan rincian berjalan; "Arsip Berakhir: N (termasuk Bebas
   Murni: M) • Total termasuk arsip: T" tampil kecil terpisah
   dan bisa diklik ke filter arsip. Dewasa vs Anak angka besar
   = berjalan per kategori (arsip + total kecil terpisah),
   donat keaktifan + grafik program Beranda hanya klien
   berjalan, Rincian Litmas Beranda hanya Litmas klien berjalan.
   Kartu aktif lain hanya pekerjaan berjalan: jadwal hari ini
   manual, pengingat pengakhiran H-7 (hanya Sedang Dibimbing),
   izin/pengawasan aktif, verifikasi pencabutan, dan klien
   tanpa PK mengeluarkan klien arsip Berakhir; Agenda
   (jadwal/akhir bimbingan/batas lapor diri/verifikasi
   pencabutan) sama. Tenggat Litmas, antrean registrasi,
   tugas baru, pipeline Monitoring (termasuk tahap Alur
   Selesai), dan sidang yang episodenya benar-benar berjalan
   tetap tampil — itu pekerjaan berjalan, bukan arsip.
   `totalKlien`/`klienBerakhir` tetap dikirim apa adanya +
   field baru `klienBerjalan`/`klienArsipBerakhir` satu sumber
   partisi yang sama.
5. **Sengaja tetap historis**: Laporan & Statistik (total,
   keaktifan, per program/kecamatan/PK, rincian Litmas, cetak)
   tetap menghitung arsip Berakhir berlabel "Berakhir — Arsip"
   supaya rekonsiliasi historis tidak berubah; Peta wilayah
   sama (total termasuk arsip berlabel jelas); Monitoring,
   Registrasi, Tugas PK, menu modul (izin/pengawasan/dll.)
   tidak disaring arsip — yang berubah hanya daftar kerja
   default Klien + hitungan aktif Beranda/Agenda di atas.
   Tanpa perubahan skema/matriks/status turunan; angka
   historis tidak berubah hanya karena label arsip.
   `APP_VERSION` v1.92 -> v1.93 satu sumber. Tanpa Playwright.
- Uji: `node tools/test-v193.mjs` — hasil persis di laporan
  paket; regresi v192 + kunci APP_VERSION test lama
  v158-v192 disesuaikan.

## Definisi v1.94 — Audit Tumpang Tindih: Label Satu Pintu (APP_VERSION v1.94)
Audit keseluruhan permintaan Fayhsa 17 Des 2026 18:42 WIB
("audit-audit lagi ya, pelan-pelan kalo ada yang tumpang tindih
tombol dimana aja ada satu tujuan atau isian yang double di menu
yang beda kasi tau ya, audit keseluruhan dan kembangkan pelan2
menyeluruh ya"). Laporan lengkap temuan bernomor + daftar
keputusan: `~/workspace/audit-tumpang-tindih-monalisa-2026-12-17.md`
(di luar repo). Paket v1.94 hanya perbaikan aman tanpa mengubah
aturan bisnis/role/alur; temuan yang butuh keputusan Fayhsa
(menghapus menu/fitur, mengubah alur) TIDAK dikerjakan.
1. **Satu pintu wizard, satu nama.** Tombol membuka Wizard
   Registrasi kosong (`registrasi-wizard {fresh:true}`) tadinya
   berlabel empat nama untuk tujuan yang sama persis: "+ Registrasi
   Klien" (Beranda, Daftar Klien), "+ Registrasi Baru" (Registrasi),
   "Assign Layanan (Wizard Registrasi)"/"Assign Layanan"
   (Pendampingan Anak, Pembimbingan/After Care, tab Pendampingan
   Profil 360), dan "Penunjukan PK" (baris Daftar Klien + baris
   Data Perlu Perbaikan — menyesatkan: membuka wizard kosong, bukan
   menunjuk PK klien baris itu). Semua kini "+ Registrasi Baru"
   dengan title yang sama ("Wizard Registrasi: data klien,
   penjamin, assign layanan, penunjukan PK"). Perilaku/gerbang
   peran tidak berubah; konteks klien baris tetap tidak terbawa
   (perbaikan konteks = keputusan terpisah di laporan audit).
2. **Satu modal Catat Pelanggaran.** Modal kembar
   `openPelanggaranModal` (Profil 360) dan
   `openPelanggaranAddModal` (menu Pelanggaran & Pencabutan) —
   isian/endpoint/validasi sama, beda hanya pilih klien vs klien
   tetap — disatukan jadi `openPelanggaranModal(kid, asal)` +
   `submitPelanggaran(kid, asal)`; sesudah simpan kembali ke
   permukaan asal seperti sebelumnya.
3. **Satu daftar field perkara.** Daftar field modal Ubah Data
   Perkara (`FIELD_PERKARA_MODAL_V157` +
   `FIELD_PERKARA_TAMBAHAN_MODAL_V157`) tadinya daftar kembar
   manual dari daftar Assign Layanan
   (`FIELD_PERKARA_*_LAYANAN_V168`); kini diturunkan (`map`) dari
   daftar Assign itu, bentuk [field, label, tipe, contoh] sama
   persis. Pintu koreksi Profil 360 tetap ada (keputusan
   menghapusnya = daftar keputusan audit).
4. **Label status/istilah seragam.** Filter status Tugas Saya +
   Tugas PK tidak lagi menampilkan kode mentah BARU/DIPROSES/
   SELESAI (label "Tugas Baru/Diproses/Selesai", nilai filter
   tetap); toast status tugas sama. Sisa istilah "klien aktif"
   pada tampilan (tooltip Peta, peringatan beban PK di Laporan &
   Monitoring) menjadi "klien Sedang Dibimbing" selaras label
   keaktifan lain; istilah alur "registrasi klien aktif (B1)"
   tidak diubah. Status pengiriman Srikandi di tab Litmas
   Profil 360 tidak lagi kode mentah (SELESAI/MENUNGGU_TTD) —
   memakai `finalisasiBadge` yang sama dengan modal Tugas Saya.
   Dua tombol "🖨 Cetak Laporan Pengawasan" yang isinya beda
   dibedakan labelnya: "Cetak Rekap Pengawasan" (Laporan &
   Statistik) vs "Cetak Laporan Pengawasan Klien Ini" (detail
   Pengawasan); cetak ILN tetap. Tombol "Monitoring" di
   Bimbingan Kerja menjadi "Monitoring Penempatan" supaya tidak
   tertukar menu Monitoring.
Tanpa perubahan server/skema/API/matriks/data; murni
`public/app.js`. `APP_VERSION` v1.93 -> v1.94 satu sumber.
Tanpa Playwright.
- Uji: `node tools/test-v194.mjs` — hasil persis di laporan
  paket; regresi v193/v192/v191 + kunci APP_VERSION test lama
  v158-v193 disesuaikan, kunci label wizard test-v148
  disesuaikan ke "+ Registrasi Baru".

## Definisi v1.95 — Pengakhiran Satu Pintu + Risiko Satu Sumber Sidang TPP (APP_VERSION v1.95)
Keputusan Fayhsa 17 Des 2026 18:50–18:51 WIB atas temuan audit
tumpang tindih A3 + B5 (`~/workspace/audit-tumpang-tindih-monalisa-2026-12-17.md`):
pengakhiran satu pintu bernama "Akhiri Pembimbingan", dan risiko
klien ikut isian PK pas daftar Sidang TPP saja (usulan klasifikasi
Profil 360 sebagai sumber badge ditolak Fayhsa).
1. **Pengakhiran satu pintu.** Tombol/modal "Akhiri Kedudukan" per
   baris kedudukan di Profil 360 dihapus dari seluruh permukaan;
   satu-satunya pintu adalah seksi Pengakhiran "Akhiri
   Pembimbingan" (`POST /api/klien/:id/pengakhiran`), hanya klien
   Sedang Dibimbing (semua alasan; dulu Selesai/Meninggal/Pindah
   boleh klien apa pun) dan hanya peran existing v1.47
   (Kepala/Kasi/Kasubsi Registrasi/Admin TU — tombol UI kini
   mengikuti gerbang yang sama, PK/Operator Registrasi tidak
   melihatnya). Alasan gabungan kedua pintu lama: Selesai
   (masa berakhir) / Cabut (dicabut) / Meninggal / Pindah
   (dipindah) + catatan/alasan rinci yang kini tersimpan di
   `klien.catatan_pengakhiran` (migrasi v1.95 idempoten, baris
   lama NULL; tadinya hanya log aktivitas). Pengakhiran menutup
   semua kedudukan Aktif dengan status mengikuti alasan
   (Cabut→Dicabut, Pindah→Dipindah, Selesai/Meninggal→Selesai)
   dan `tgl_akhir` = tanggal pengakhiran, tercatat aktivitas +
   audit log; status turunan Berakhir → label "Berakhir — Arsip"
   otomatis v1.93 tetap bekerja, riwayat utuh.
2. **Endpoint kedudukan lama diarahkan, tidak dimatikan.**
   `PUT /api/klien/:id/kedudukan/:kid` menolak 409 menutup
   kedudukan Aktif episode pembimbingan / klien Sedang Dibimbing
   (arahan ke "Akhiri Pembimbingan"), supaya tidak ada jalan
   belakang mengakhiri pembimbingan tanpa pengakhiran resmi.
   Endpoint tetap hidup untuk koreksi riwayat yang sudah tertutup
   (Selesai↔Dicabut/Dipindah beralasan Registrasi), ubah
   `tgl_akhir`, dan reaktivasi PB/CB/CMB ber-SK sah — data
   historis tidak rusak dan tidak diubah massal.
3. **Risiko satu sumber: isian daftar Sidang TPP.** Nilai tingkat
   risiko yang dipilih PK saat mendaftarkan peserta Sidang TPP
   (ketiga pintu pendaftaran existing v1.80) menjadi sumber
   kebenaran badge Daftar Klien + Profil 360 lewat
   `klien.asesmen_risiko`; tanpa pilihan, nilai tersimpan
   terakhir tetap tampil sampai pendaftaran sidang baru
   memperbaruinya. Bawaan 'Rendah' wizard dihapus: klien baru
   registrasi tidak membawa `asesmen_risiko` kiriman (server
   mengosongkan jalur non-historis) dan tampil "Risiko Belum
   dinilai" (badge + Profil 360 + cetak) sampai dinilai di
   sidang. Nilai lama tersimpan (termasuk hasil impor/perbaikan
   historis) tidak dihapus/ditimpa massal.
4. **Input risiko lain bukan sumber badge.** Klasifikasi Fase/
   Profil 360 tetap riwayat re-assessment transisi tahap,
   terisi awal dari risiko Sidang TPP terakhir
   (`asesmen_risiko` di respons `/tahap`), dan tidak menulis
   balik badge (cadangan klasifikasi di detail klien dihapus).
   Form Pengawasan tidak lagi punya isian "Risiko saat ini":
   `risiko_saat` adalah snapshot otomatis badge Sidang TPP
   terakhir saat pengawasan dibuat (form tersendiri + catatan
   assign layanan; kiriman `risiko_saat` diabaikan), riwayat
   pengawasan lama utuh.
`APP_VERSION` v1.94 -> v1.95 satu sumber. Tanpa Playwright.
- Uji: `node tools/test-v195.mjs` — hasil persis di laporan
  paket; regresi v194/v193/v192/v191 + kunci APP_VERSION test
  lama disesuaikan, kunci label "Akhiri Kedudukan" test lama
  (v154/v180) disesuaikan ke satu pintu v1.95.

## Definisi v1.96 — Statistik Bulan Ini dari Tanggal Bisnis Asli (APP_VERSION v1.96)
Temuan Fayhsa 17 Des 2026: "Klien baru bulan ini 229, Litmas masuk
bulan ini 0, Litmas selesai bulan ini 0 — terkesan banyak bener
bulan ini, padahal ada tanggal register yang di file csv dan itu
bukan bulan ini ya". Penyebabnya hitungan bulan memakai tanggal
impor (`klien.created_at`) dan tanggal permintaan Litmas, bukan
tanggal bisnisnya.
1. **Satu definisi tanggal bisnis** (helper `*V196` di server.js):
   klien baru/registrasi bulan ini dari tanggal register asli —
   `tgl_daftar` (CSV/wizard) -> `tgl_terima` -> bulan/tahun yang
   terkode di nomor register lama/resmi (`PB.D/777/XII/2026`,
   `0001/DW/XII/2026`) -> `registrasi.tgl_diterima` terawal ->
   Litmas/Pendampingan terawal. Litmas masuk bulan ini dari
   `tgl_diterima` -> `tgl_registrasi` -> `tgl_permintaan` ->
   bulan/tahun nomor permintaan. Litmas selesai bulan ini dari
   tanggal kirim Srikandi finalisasi (peserta, lalu laporan tanpa
   peserta) -> event alur `SELESAI` -> `tugas_pk.tgl_selesai`;
   klien selesai bulan ini dari `tgl_pengakhiran`, selain itu
   `tgl_akhir` masa bimbingan. Nomor impor `REG-YYYY-...` sengaja
   tidak dibaca sebagai tanggal register (tahunnya tahun impor).
2. **Tanpa tanggal bisnis = tidak dihitung bulan mana pun.**
   `created_at`/`updated_at` (tanggal impor/sentuhan terakhir)
   tidak pernah jadi cadangan; yang kosong/tidak terbaca
   dilaporkan terpisah (`klienBaruTanpaTanggalRegister`,
   `litmasMasukTanpaTanggal`, `litmasSelesaiTanpaTanggal`) dan
   terlihat di teks definisi Laporan. Litmas historis Selesai
   tanpa tanggal kirim Srikandi tercatat memang tidak masuk
   hitungan selesai bulan mana pun — bukan dikarang dari tanggal
   permintaan/impornya.
3. **Sweep permukaan periode yang sama**: Laporan & Statistik
   (klien baru/registrasi, Litmas masuk/selesai, klien selesai —
   sumber angka yang juga dimuat Beranda), Monitoring (Alur
   Selesai bulan ini di pipeline + kolom Selesai bln ini per PK,
   dari tanggal selesai bisnis alur: kirim Srikandi/event
   SELESAI/tugas/kedudukan/pengakhiran) + saringan Daftar Alur
   Kasus terdaftar yang sama, dan Buku Registrasi (filter
   dari/sampai = periode tanggal register asli; penutupan
   tahunan GET+POST menghitung tahun register asli, termasuk
   tahun terkode nomor register). Yang sudah benar tidak diubah:
   sidang/pelanggaran/anev bulan ini (tanggal sidang/kejadian/
   periksa), Agenda (tanggal bisnis), grafik per program/
   kecamatan (tanpa periode), audit/pengingat log (waktu
   aktivitas nyata memang `created_at`).
4. **Scope/arsip tetap**: PK hanya caseload sendiri (klienScope
   yang sama), arsip Berakhir v1.93 tetap keluar hitungan aktif
   Beranda dan Laporan tetap historis; murni turunan hitungan,
   tanpa ubah data massal/skema/matriks. Data input aplikasi
   2027 tetap terhitung bulan berjalan karena tanggal bisnisnya
   terisi saat input (`tgl_daftar`/`tgl_diterima`/
   `tgl_kirim_srikandi` hari itu).
`APP_VERSION` v1.95 -> v1.96 satu sumber. Tanpa Playwright.
- Uji: `node tools/test-v196.mjs` — hasil persis di laporan
  paket; regresi v195/v193/v192/v191 + kunci APP_VERSION test
  lama disesuaikan.

- **Ringkasan Profil 360 clean (v1.96, tambahan Fayhsa):** tab Ringkasan hanya
  info penting terisi — field kosong hilang (bukan deretan `-`), blok dobel
  dilipat (Data Migrasi masuk Perkara/Tahapan/kepala profil), Periode +
  Program hanya klien Sedang Dibimbing (kepala profil, ringkasan, dan cetak
  Laporan Klien sama), badge `Berakhir — Arsip`, risiko `Belum dinilai`
  mengikuti isian daftar Sidang TPP, `Akhiri Pembimbingan` satu pintu,
  Orientasi & Kartu Pembimbingan hanya Sedang Dibimbing, tanpa teks panjang
  dan tanpa nama file mentah (label dokumen + Unduh/pratinjau). Penjamin
  ringkas nama/hubungan/telp/alamat; data sebagian tetap terlihat.
- **Ringkasan alur Litmas clean (v1.96, tambahan Fayhsa):** Monitoring
  pipeline/daftar Alur Kasus, detail Alur Kasus, tab Litmas Profil 360,
  daftar Litmas, dan detail Litmas satu sumber tahap pipeline 9 tahap
  (`progres_litmas_label` server dari `labelProgresLitmasTampilV196` +
  `ALUR_TAHAP_LIST` frontend; stepper detail Litmas bukan lagi 6 tahap
  lama). Label progres manusiawi, tidak pernah `Selesai` sebelum laporan
  final Srikandi ter-upload (historis pasif = `Alur Selesai` + badge
  Litmas historis), tanpa badge kode mentah dobel, tanpa nama file mentah,
  teks penjelasan panjang dipangkas, kolom daftar alur = Tenggat Litmas
  (bukan tanggal sentuhan terakhir).

## Definisi v1.97 — Pengakhiran Juga oleh PK Penanggung Jawab (APP_VERSION v1.97)
Keputusan Fayhsa 18 Des 2026 06:54 WIB: "Pengakhiran bisa juga
dilakukan pk ya" — gerbang satu pintu "Akhiri Pembimbingan"
v1.95 diperluas, bukan pintu baru.
1. **PK penanggung jawab boleh mengakhiri caseload sendiri.**
   `POST /api/klien/:id/pengakhiran` kini satu gerbang server
   `bolehPengakhiranV197`: peran existing v1.47/v1.95
   (Kepala/Kasi/Kasubsi Registrasi/Admin TU, Kasi/Kasubsi tetap
   se-seksi) DITAMBAH PK penanggung jawab klien itu. Definisi
   penanggung jawab sama persis Alih PK v1.91
   (`pkPembimbinganV191`: PK episode pembimbingan aktif,
   cadangan caseload `klien.pk_id`) — `klien.pk_id` kosong tapi
   episode aktif ber-PK tertangani, episode tanpa PK jatuh ke
   caseload. PK lain ditolak 403 di server, termasuk PK yang
   hanya ditunjuk di Litmas/Pendampingan klien itu (akses baca
   Profil 360 bukan hak mengakhiri).
2. **Kepala tidak dilonggarkan.** Hak Kepala pada endpoint ini
   adalah hak existing sejak v1.47 ("pengakhiran tetap
   keputusan pejabat existing (Kepala/Kasi/Kasubsi
   Registrasi/Admin TU)") dan dipertahankan apa adanya di
   v1.97; tidak ada hak baru untuk Kepala — di luar
   pengakhiran ini Kepala tetap baca-saja.
3. **Syarat v1.95 tetap utuh.** Hanya klien Sedang Dibimbing
   (PK penanggung jawab klien belum dibimbing menerima 409,
   bukan 403), alasan Selesai/Cabut/Meninggal/Pindah + catatan
   (Meninggal wajib catatan), semua kedudukan Aktif tertutup
   mengikuti alasan, label turunan "Berakhir — Arsip" v1.93,
   aktivitas + audit log mencatat siapa yang mengakhiri.
4. **UI selaras server.** Detail klien membawa bendera
   `boleh_pengakhiran` dari gerbang yang sama; tombol/modal
   "Akhiri Pembimbingan" di Profil 360 tampil untuk PK
   penanggung jawab klien Sedang Dibimbing dan tidak tampil
   untuk PK lain. PK penanggung jawab episode kini juga bisa
   membuka Profil 360 kliennya (`getKlienFor`) walau belum
   caseload/tanpa Litmas tertaut, supaya tombol itu terlihat.
   Teks cakupan modul Klien di matriks hak akses disesuaikan
   menyebut aturan khusus ini; nilai matriks tidak diubah
   (tetap hanya Admin TU yang mengubah matriks).
`APP_VERSION` v1.96 -> v1.97 satu sumber. Tanpa Playwright.
- Uji: `node tools/test-v197.mjs` — hasil persis di laporan
  paket; regresi v196/v195/v193 + kunci APP_VERSION test lama
  disesuaikan, ekspektasi v195 "PK 403" disesuaikan menjadi
  "PK lain bukan penanggung jawab 403".

## Definisi v1.98 — Data Perlu Perbaikan Klien Berakhir Terarsip Otomatis (APP_VERSION v1.98)
Keputusan Fayhsa 18 Des 2026 07:19 WIB: "Yang perlu perbaikan
kalo dah berakhir di arsipkan aja sayang".
1. **Arsip murni turunan, sama sumber v1.93**: baris Data Perlu
   Perbaikan milik klien berstatus turunan Berakhir (termasuk
   Bebas Murni, label "Berakhir — Arsip") otomatis terarsip —
   tanpa kolom/tombol arsip manual, tanpa hapus/ubah data
   massal, beda dari arsip salah input v1.34. Baris manual
   (`perbaikan_data`) ditautkan ke klien secara presisi
   (klien_id/kedudukan_id, nomor register klien, nomor Litmas,
   atau nama + tanggal lahir persis, berjenjang kuat-ke-lemah;
   nama saja tidak cukup).
   Tautan ambigu (ada klien berjalan dan Berakhir) atau tanpa
   tautan klien = tetap antrean aktif, tidak disembunyikan.
   Kategori turunan v1.45 (PK/ekspirasi/penjamin/kecamatan/
   tanggal lahir kosong) mengikuti partisi yang sama.
2. **Keluar antrean aktif + semua hitungan aktif**: daftar
   default menu Data Perlu Perbaikan, kartu kategori, ringkasan
   per jenis, badge sidebar, kartu Beranda (termasuk PK kosong
   klien/Litmas) hanya antrean aktif; jumlah arsip dilaporkan
   terpisah berlabel Arsip Berakhir, tidak tercampur. Tidak ada
   permukaan Laporan yang menampilkan antrean perbaikan, jadi
   tidak ada angka historis laporan yang diubah paket ini.
3. **Tetap ditemukan**: filter menu "Arsip Berakhir" /
   "Semua termasuk arsip" (`?arsip=arsip|semua`, alias
   keaktifan) untuk baris manual + kategori, badge
   "Berakhir — Arsip" pada barisnya, dan pencarian nama/nomor
   tanpa filter arsip menemukan semua termasuk arsip. Riwayat
   DIPERBAIKI/DITOLAK tidak dihapus dan ikut partisi yang sama.
4. **Hidup lagi alami + baca-saja selama Berakhir**: episode
   baru sah membuat klien bukan Berakhir lagi -> barisnya
   kembali antrean aktif otomatis tanpa tombol pulihkan.
   PK bisa membuka filter arsip dan melihat baris arsip
   klien Berakhir caseload-nya sendiri (filter tidak
   disembunyikan dari akun PK; PK lain tidak bisa melihat
   arsip caseload orang lain, ditegakkan server). Selama
   terarsip baris manual hanya bisa dilihat: edit/
   Terapkan/Tolak ditolak server 409 berarahan jelas (form
   detail nonaktif, tombol aksi tidak tampil). Scope tetap:
   PK hanya baris caseload-nya termasuk arsipnya (v1.26/v1.45),
   filter arsip tidak membuka data di luar scope, matriks hak
   tidak diubah.
`APP_VERSION` v1.97 -> v1.98 satu sumber. Tanpa Playwright.
- Uji: `node tools/test-v198.mjs` — hasil persis di laporan
  paket; regresi v193/v197 + kunci APP_VERSION test lama
  v158-v197 disesuaikan. Angka kategori/ringkasan DB
  terintegrasi lama (v1.45/v1.56) kini angka antrean aktif
  tanpa arsip Berakhir; total termasuk arsip lewat
  `?arsip=semua`.

## Definisi v1.99 — Layer Sidebar HP di Atas Konten (APP_VERSION v1.99)
Temuan Fayhsa 18 Des 2026 11:23 WIB (screenshot HP menu Fase
Pembimbingan & Penilaian Ulang `#/tahap`): sidebar terbuka tetapi
kartu konten + dropdown pencarian klien menutupi menu sidebar.
Akar masalah: wadah dropdown konten diangkat ke z-index 90/95
(v1.48/v1.68) dan loading menu 95, sedangkan sidebar HP lama 40 +
scrim 35.
1. **Skala layer satu urutan** (lebar ≤900px): konten + semua
   dropdown/picker/select kustom konten (pencarian klien
   `.klien-saran`, bisa-diketik `.ss-list`, panel saran `.dd-list`,
   wadah kartu/toolbar/wizard/ref-toolbar yang membuka dropdown
   maks 95) + loading menu (95) + topbar (30; dropdown badge user
   terkurung di konteks topbar) < scrim sidebar (96) < sidebar HP
   terbuka (97) < modal sejati (100) < toast (200) < overlay
   loading awal (9999). Klik scrim menutup sidebar dan klik menu
   menutup sidebar (perilaku existing `toggleSidebar(false)` di
   scrim + `showIsi`, dikunci test v1.99).
2. **Keputusan modal**: modal sejati tetap DI ATAS sidebar —
   modal yang dibuka dari konten tetap bisa diakses dan
   backdrop-nya menutupi sidebar+scrim sekaligus (tidak dobel
   gelap bertumpuk). Sidebar tidak bisa dibuka selagi modal
   terbuka (hamburger di bawah backdrop modal) dan modal tidak
   bisa dibuka dari konten selagi sidebar terbuka (konten di
   bawah scrim), jadi keduanya tidak berebut. Toast tetap di atas
   modal/sidebar (pemberitahuan sesaat, hilang sendiri).
   Dropdown bawaan peramban (select/datalist native) adalah UI
   peramban di luar jangkauan CSS dan tertutup saat hamburger
   disentuh — di luar skala ini.
3. **Sweep permukaan sejenis**: kotak peta kini konteks tumpuk
   sendiri (`position:relative` + `z-index:0`) supaya panel peta
   vendor (z-index 400–1000) tidak bocor menutupi sidebar/modal;
   sidebar HP tertutup `visibility:hidden` sesudah transisi geser
   (bayangan/klik tidak bocor ke tepi konten, terbuka langsung
   terlihat); scrim ikut disembunyikan saat cetak seperti sidebar.
   Desktop (>900px) tidak berubah: sidebar kolom tetap 40,
   dropdown konten di kolom main tidak menimpa kolom sidebar.
   Tanpa ubah API/skema/data/perilaku selain layer.
`APP_VERSION` v1.98 -> v1.99 satu sumber. Tanpa Playwright.
- Uji: `node tools/test-v199.mjs` — hasil persis di laporan
  paket; regresi relevan + kunci APP_VERSION test lama
  disesuaikan.

## Definisi v2.00 — Label "Aktif Bimbingan" + "Belum Aktif Bimbingan" (APP_VERSION v2.00)
Dua label tampilan keadaan klien diganti seragam supaya simetris
(keputusan Fayhsa 18 Des 2026): yang sebelumnya "Sedang Dibimbing"
menjadi **Aktif Bimbingan**, dan yang sebelumnya "Belum Dibimbing"
menjadi **Belum Aktif Bimbingan** — di semua permukaan terlihat
pengguna: Beranda (kartu + per kategori + legenda donut + batang
stacked), filter/tooltip/badge Daftar Klien, Profil 360 (badge +
cetak Laporan Klien + seksi pembimbingan/orientasi), Wilayah/Peta
(kartu, tooltip poligon, tabel kecamatan/kelurahan, teks
penjelasan), Buku Registrasi, Laporan & Statistik (baris + hint +
header tabel + ringkasan keaktifan + cetak), picker konteks
terdaftar + cek nama lama (lewat `keaktifan_label` server), Tugas
PK/Monitoring (beban PK, alih PK), Izin, dan pesan error/toast
server+UI yang menyebut keadaan itu. Frasa turunan label yang sama
ikut diluruskan: "klien yang sedang dibimbing" dan "klien yang
sedang dalam pembimbingan" menjadi "klien Aktif Bimbingan";
"Sedang dalam Pembimbingan" tidak dipakai lagi sebagai label.
Monitoring pipeline tahap tidak menampilkan label ini langsung,
dan semuanya mengalir dari label yang sama
(`LABEL_KEAKTIFAN_V152` di server + cermin tampilan app.js).
Makna/status turunan/hitungan TIDAK berubah: Aktif Bimbingan =
terdaftar pembimbingan (SK reintegrasi/penetapan hakim) dan
pembimbingan berjalan; Belum Aktif Bimbingan = klien Litmas
reintegrasi (PB/CB/CMB/Asimilasi) yang belum terdaftar
pembimbingan di Bapas; nilai internal/enum API tetap `aktif` dan
`belum_aktif`, yang berubah hanya label tampilan (termasuk kunci
warna donut `KEAKTIFAN_WARNA` dan kunci legenda `byKeaktifan` yang
memang adalah label tampil; identifier internal lama seperti
`klienSedangDibimbing`/`klienSedangDibimbingUI` dipertahankan —
bukan teks terlihat pengguna). Sisa frasa lama yang bukan label
klien sekalian diluruskan maknanya: pengingat WhatsApp "belum
aktif" dan "Peta wilayah belum tersedia". Penyebutan label lama di
bagian riwayat AGENTS.md sebelum v2.00 adalah catatan sejarah;
definisi aktif memakai istilah baru ini.
`APP_VERSION` v1.99 -> v2.00 satu sumber. Tanpa Playwright.
- Uji: `node tools/test-v200.mjs` — hasil persis di laporan
  paket; regresi relevan + kunci APP_VERSION/label test lama
  disesuaikan.

## Definisi v2.01 — Animasi Gulir Ringan Kartu (APP_VERSION v2.01)
Kartu konten (`.card`/`.stat` di dalam `#appView`) yang masih di
bawah layar saat render muncul halus — fade + naik kecil 14px,
0,45 detik, hanya `opacity`/`transform` — saat digulir masuk
layar, sekali tampil tidak berulang. Mekanisme:
`IntersectionObserver` (`rootMargin` bawah -8%, `threshold`
0,05; kartu sebaris muncul berurutan jeda maks 4×45ms), tanpa
pendengar scroll dan tanpa library baru, dipanggil dari
`rapikanUI()` (MutationObserver existing) sehingga render menu,
tab, filter, dan tambahan async tercakup; kartu yang sudah
diproses ditandai `dataset.gulirV201` dan dilewati. Kartu yang
sudah terlihat saat render tidak disentuh (animasi masuk
`anim-in-*` existing tetap jalan, tidak dobel); kartu di bawah
layar dicopot `anim-in-*`-nya dan diberi `.gulir-siap` sampai
masuk layar (atau sudah terlewati di atas layar karena pulih
posisi scroll/lompat jauh), lalu kelas dilepas sesudah transisi
supaya hover kartu kembali seperti semula. Kartu di dalam kartu,
kartu loading/skeleton, modal, dropdown, sidebar, topbar, dan
login di luar cakupan (pemindaian hanya `#appView`).
`prefers-reduced-motion` = tanpa animasi sama sekali (JS tidak
menyiapkan apa pun, CSS memaksa tampil, dan pengaktifan di
tengah sesi langsung menampilkan kartu yang menunggu). Konten
tidak boleh hilang: tanpa JS/`IntersectionObserver` atau bila
observer gagal, tidak ada kartu yang disembunyikan (keadaan siap
dibersihkan), dan cetak selalu menampilkan kartu apa adanya
(`@media print` memaksa opacity/transform normal) termasuk kartu
yang belum sempat digulir. Murni tampilan: tanpa ubah
API/skema/data/perilaku selain animasi ini.
`APP_VERSION` v2.00 -> v2.01 satu sumber. Tanpa Playwright.
- Uji: `node tools/test-v201.mjs` — hasil persis di laporan
  paket; regresi relevan + kunci APP_VERSION test lama
  disesuaikan.

## Definisi v2.02 — Animasi Masuk Login + Pan Gedung Dipercepat (APP_VERSION v2.02)
Preview animasi login yang disetujui Fayhsa dipasang ke shell
`.auth-v8` existing (login + ganti password), dengan dua koreksi
persis Fayhsa: (1) transisi login TIDAK usah — overlay "Selamat
datang di MONALISA" sesudah Masuk dan transisi sesudah login TIDAK
dipasang, alur login/sesi/redirect persis existing; (2) gerakan
gedung dipercepat lagi. Yang dipasang dari preview: urutan masuk
bertahap (bar atas kementerian + toggle turun, eyebrow naik,
kutipan PASTI dari kabur jadi jelas + garis emas kutipan tumbuh,
kartu kaca masuk miring halus, logo pop + cincin segi enam emas
digambar mengelilingi chip logo, judul/tagline/garis pemisah
emas tumbuh, isian + tombol naik bergiliran, kilau tombol sekali
di akhir urutan, catatan + kaki kartu menyusul), partikel cahaya
halus melayang (12 titik, HP 7), isian fokus berbingkai emas +
ikon ikut emas, tombol terangkat saat disentuh (panah bergeser,
kilau menyapu, tekan sedikit mengecil), mata password mengecil
saat ditekan, toggle tema berputar kecil saat disentuh, dan
goyang halus kartu saat login gagal (pesan error persis existing;
sesudah goyang animasi masuk tidak terulang). Elemen khusus
preview lain tidak dipasang: badge preview, kontrol sapuan,
label shot, bilah progres, toast contoh, tombol muat contoh.
Layout v8 v1.90 dipertahankan persis: gedung full layar
`public/gedung-login.jpg`, pan mulai pas kata MIGRASI di tepi
kiri -> ujung kanan tulisan fasad di tengah -> tahan -> kembali,
cahaya ikut toggle gelap blue-hour/terang siang, kutipan PASTI
utuh, bar atas kementerian, logo M segi enam asli, form
NIP/password + mata password + Lupa password + versi di kaki
kartu. Hanya kecepatan pan yang berubah: durasi adaptif satu
arah dari 26-60 dtk (jarak/(lebar layar x 0,016)) menjadi
14-32 dtk (jarak/(lebar layar x 0,032), kira-kira dua kali
lebih cepat; jeda tahan di ujung tetap 2,6 dtk, easeInOutSine +
ayunan/napas zoom sama). Animasi ringan transform/opacity saja
(blur kutipan sesaat 1,1 dtk), tanpa library/dependensi baru,
`prefers-reduced-motion` mematikan semua animasi + transisi auth
dan menyembunyikan partikel (pan gedung tetap diam di tengah).
Murni tampilan: tanpa ubah server/API/skema/data/peran/sesi,
login asli (NIP/password, error, session, redirect) tidak
berubah perilakunya.
`APP_VERSION` v2.01 -> v2.02 satu sumber. Tanpa Playwright.
- Uji: `node tools/test-v202.mjs` — hasil persis di laporan
  paket; regresi relevan + kunci APP_VERSION test lama dan
  rumus durasi pan test-v190 disesuaikan.

## Definisi v2.03 — Logo Tanpa Cincin + Animasi Loop + Loading & Urutan Masuk Diperlambat (APP_VERSION v2.03)
Koreksi Fayhsa atas animasi login v2.02: logo asli dibiarkan apa
adanya TANPA bentuk/cincin segi enam tambahan — cincin segi enam
emas yang digambar mengelilingi chip logo (SVG `.cincin-logo` +
animasi `gambarSegiV202`) dihapus dari kedua shell `.auth-v8`
(login + ganti password); logo M asli (`logo-mark-putih.svg` di
chip kartu v8) tidak diganti bentuknya. Animasi logo tetap ada
dan kini berulang halus: pop masuk sekali (`logoPopV202`,
diperlambat jadi 1,15 dtk, jeda 1,1 dtk), lalu logo bernapas
halus terus-menerus (`logoNapasV203`: scale 1 -> 1,045 + naik
2px, 2,6 dtk ease-in-out `infinite alternate`, mulai 2,25 dtk
persis sesudah pop selesai; logo tidak pernah hilang/mengedip).
Animasi terakhir tombol Masuk — kilau menyapu — juga di-loop
terus, bukan sekali: `kilauTombolV203` siklus 3,4 dtk mulai
3,1 dtk (tetap penutup urutan masuk), sapuan transform
selesai di 38% siklus (~1,3 dtk) lalu jeda diam sampai siklus
berikutnya, `ease-in-out infinite`; kilau hover lama dibuang
(kilau kini selalu menyapu berkala, tombol terangkat + panah
bergeser saat disentuh tetap). Berlaku tombol utama kedua shell
(Masuk Aplikasi + Simpan Password Baru, shell sama seperti
v2.02). Urutan masuk login sekalian diperlambat secukupnya
atas permintaan Fayhsa supaya animasinya kelihatan: tiap tahap
v2.02 dilonggarkan kira-kira 1,4x (bar atas 1,1 dtk, kutipan
kabur->jelas 1,6 dtk, kartu kaca 1,5 dtk, logo pop 1,15 dtk,
isian/tombol naik 0,9 dtk bergiliran jeda 1,95-2,71 dtk,
catatan/kaki menyusul 2,7/2,85 dtk, total urutan +-3,8 dtk).
Tidak menghalangi input lama-lama: isian NIP mulai tampil
+-2,1 dtk dan animasi hanya opacity/transform tanpa mematikan
pointer-events, jadi isian/tombol tetap bisa diklik/diketik
selama animasi berjalan. Animasi loading awal sebelum login
juga diperlambat supaya kelihatan penuh: logo brand masuk
1,6 -> 2,3 dtk + napas 4,2 dtk, teks MONALISA/kepanjangan/
bilah progress/"Memuat aplikasi..." naik 1,4 dtk bergiliran
(jeda 0,85-1,65 dtk), sapuan cahaya logo 3,6 dtk, bilah
progress geser 1,7 dtk, dan overlay tampil minimum 3,4 dtk
menutupi satu siklus animasi penuh (logo masuk 2,3 dtk, teks
terakhir selesai 3,05 dtk, sapuan cahaya pertama selesai
menyapu +-3,24 dtk)
(`LOADING_MIN_V203` di app.js; hide yang dipanggil lebih awal
karena sesi/dashboard sudah siap ditunda sampai minimum itu,
failsafe paksa hilang tetap 5 dtk, jadi tidak terasa macet).
Selama overlay awal tampil, animasi masuk login ditahan
(`body.loading-awal`, animation-play-state paused) dan baru
jalan begitu overlay hilang, supaya urutan masuk login tidak
habis di belakang overlay. Loading sesudah login (overlay
loading menu/skeleton dalam aplikasi) juga dibuat agak lama
seperti loading sebelum login: durasi minimum
`MENU_LOADING_MIN_MS` 300 -> 2.000ms menutupi satu siklus
animasi penuh (particle portrait 900 -> 1.400ms, logo skeleton
masuk 1,1 -> 1,5 dtk, sapuan logo pertama selesai +-1,93 dtk
dari siklus 2,6 dtk jeda 0,5 dtk, bilah progress satu siklus
1,6 dtk, glow logo 3 dtk); konten tetap render
paralel di bawah overlay dan overlay pointer-events none,
maksimum tetap 8 dtk. `prefers-reduced-motion`: loading awal
statis tanpa tampil minimum, loading menu tanpa durasi minimum
+ particle/shine mati (aturan existing), sama seperti loop
logo/kilau login di atas. Sisanya persis v2.02/v1.90: gedung
cinematic full layar + pan MIGRASI, kutipan PASTI utuh,
partikel, goyang kartu login gagal, TANPA overlay/transisi
"Selamat datang" sesudah Masuk, alur login/sesi/redirect tidak
berubah. `prefers-reduced-motion` mematikan semuanya termasuk
kedua loop (aturan blanket `.auth-v8` v2.02: animasi + transisi
mati, partikel disembunyikan, logo + tombol diam apa adanya).
Murni tampilan: tanpa ubah server/API/skema/data/peran/sesi,
tanpa library/dependensi baru.
`APP_VERSION` v2.02 -> v2.03 satu sumber. Tanpa Playwright.
- Uji: `node tools/test-v203.mjs` — hasil persis di laporan
  paket; regresi relevan + kunci APP_VERSION dan ekspektasi
  cincin/kilau/waktu urutan masuk test lama (v160/v162/v190/v202)
  disesuaikan.

## Definisi v2.04 — Animasi Form Login Diputar Sesudah Loading Hilang (APP_VERSION v2.04)
Perbaikan keluhan Fayhsa 18 Des 2026 21:14 WIB sesudah pull
v2.03: "login formnya gak ada animasinya kek di contoh".
Akar masalah di kode v2.02/v2.03: animasi urutan masuk
terpasang pada elemen `.auth-v8` sejak cat pertama dan hanya
ditahan dengan `animation-play-state:paused`
(`body.loading-awal`) selama overlay loading awal tampil.
Begitu overlay mulai hilang, kelas penahan dilepas bersamaan
dengan fade overlay 600ms, jadi awal urutan (bar atas, awal
kartu) berjalan tertutup overlay yang memudar; dan bila sesi
masih aktif, login disembunyikan lalu urutan masuk habis
diam-diam selagi di dalam aplikasi, sehingga login yang
ditampilkan lagi (sesi berakhir) tampil tanpa animasi sama
sekali — animasi sekali jalan tidak pernah diputar ulang.
Perbaikan: urutan masuk digerbang kelas `.anim-masuk-jalan`
— semua aturan animasi masuk/loop auth (bar atas turun,
kutipan PASTI kabur->jelas + garis emas, kartu kaca masuk
miring, logo pop + napas loop, judul/garis emas, isian +
tombol naik bergiliran, kilau tombol loop, catatan/kaki,
partikel) hanya berlaku di bawah kelas itu, yang baru
dipasang `putarAnimasiMasukAuthV204()` di app.js SESUDAH
overlay loading awal hilang total (fade 650ms selesai),
sehingga seluruh urutan +-3,8 dtk terlihat penuh sesudah
loading, tidak terhalang. Selama menunggu, shell
`.anim-masuk-siap` (di index.html kedua shell) menyembunyikan
bar atas/kutipan/kartu + pointer-events mati, gedung tetap
terlihat selagi overlay memudar; animasi dasar fadeUp v1.90
pada `.kiri`/`.kartu` dibuang supaya tidak ada animasi lain
yang berjalan di belakang overlay. Urutan diputar ULANG dari
awal (lepas kelas + reflow + pasang lagi, goyang/
tanpa-anim-masuk dibersihkan) tiap login ditampilkan lagi
sesudah sesi berakhir dan tiap ganti password ditampilkan
sesudah overlay hilang; bila login tersembunyi saat overlay
hilang (sesi aktif) tidak ada yang diputar diam-diam.
Amplitudo gerak dinaikkan sedikit dari preview supaya jelas
di HP (turun 22px, naik 26px, kartu 42px + scale .95 +
rotateX 6deg); waktu/urutan persis v2.03. Sisanya persis
v2.03/v2.02/v1.90: gedung cinematic full layar pan MIGRASI
tepi kiri -> ujung kanan -> kembali + cahaya ikut toggle,
kutipan PASTI utuh, logo asli tanpa cincin/bentuk tambahan +
napas loop, kilau tombol loop, loading awal minimum 3,4 dtk
+ failsafe 5 dtk, loading sesudah login minimum 2 dtk,
TANPA overlay/transisi "Selamat datang", form asli
NIP/password + mata + Lupa password + versi, isian tetap
bisa diklik selama animasi (opacity/transform saja).
`prefers-reduced-motion` mematikan semuanya dan
`.anim-masuk-siap` tidak menyembunyikan apa pun.
Murni tampilan: tanpa ubah server/API/skema/data/peran/sesi,
tanpa library/dependensi baru.
`APP_VERSION` v2.03 -> v2.04 satu sumber. Tanpa Playwright.
- Uji: `node tools/test-v204.mjs` — hasil persis di laporan
  paket; regresi relevan + kunci APP_VERSION dan ekspektasi
  gerbang animasi test lama (v202/v203) disesuaikan.

### Penyesuaian v2.04 — Skeleton Sehalaman Konten + Siluet Section per Menu (APP_VERSION tetap v2.04)
Keluhan Fayhsa 18 Des 2026 21:20 WIB: "Efek skeletonnya ada
yang gak menyeluruh si halaman konten", ditambah "skeleton
disesuaikan section halamannya juga". Akar masalah: skeleton
v1.81 hanya kartu logo particle + 3 kartu pendek (3 garis per
kartu) di puncak konten — overlay `#menuLoading` tingginya
hanya seluas tumpukan itu, jadi sisa halaman di bawahnya
kosong (footer naik saat skeleton inline) atau konten baru
yang render paralel bocor terlihat di bawah skeleton selama
durasi minimum 2 detik (v2.03), lalu layout melompat saat
overlay hilang; polanya pun generik sama untuk semua menu.
Perbaikan satu sumber di `skeleton()` (public/app.js) +
public/style.css, tanpa ubah server/API/skema/data/peran:
1. **Menyeluruh sehalaman konten**: overlay menutup seluruh
   kolom konten `.app-main` (padding main + footer ikut
   tertutup) dari bawah topbar sampai bawah layar
   (`bottom:0`, latar buram `var(--bg)`, `overflow:hidden`;
   `posisikanLoadingMenu` mengukur kolom konten + topbar,
   cadangan CSS sidebar 228/topbar ±70 desktop, HP selebar
   layar/topbar ±66). Sidebar + topbar tetap terlihat,
   `pointer-events:none`, z-index 95 (di bawah scrim/sidebar
   HP 96/97 v1.99, modal 100, toast 200), token klik
   beruntun, minimum 2.000ms/maks 8 detik, dan tidak tampil
   selama loading awal/login — semua persis v1.80–v2.03.
   Skeleton inline (render ulang menu sama + dashboard
   pertama) wadahnya `.skeleton-halaman` setinggi area
   konten (`min-height:100dvh-196px`, HP `-150px`) dengan
   section pengisi terakhir memanjang mengisi sisa tinggi,
   jadi halaman tidak kolaps dan footer tidak naik.
2. **Siluet mengikuti section halaman tujuan**
   (`SKELETON_JENIS_MENU` + `skeletonJenisMenu(view, arg)`,
   dipakai overlay dari `show()` dan skeleton inline semua
   cabang `showIsi` + Profil 360 + detail Sidang TPP;
   permukaan detail registrasi/alur/izin/kelompok/sidang
   memakai siluet detail): Beranda = 4 kartu statistik +
   grafik donut/batang + pipeline + 2 daftar; Monitoring/
   Alur/Laporan = statistik + pipeline + grafik + tabel;
   Peta = toolbar + bidang peta besar + legenda chip +
   daftar/tabel; Wizard Registrasi = stepper + form 2 kolom
   + tombol kaki; Profil 360 = kepala avatar/judul/chip +
   tab + rincian + daftar; detail = kepala + rincian +
   daftar/timeline + tabel; Anev/Sidang TPP/Bimbingan
   Kerja/Fungsi Tugas = tab + toolbar + tabel; Klien/
   Perbaikan/Litmas/Tahap/Arsip/Audit Log = statistik +
   toolbar + tabel + pager; Registrasi/Pendampingan/Izin/
   Kelompok/Pelanggaran/User/Tugas PK = toolbar + tabel +
   pager; Tugas Saya = toolbar + daftar tugas; Pembimbingan/
   Pengawasan/Agenda = statistik + daftar berkelompok;
   Referensi/Admin Fonnte = panel form/rincian + tabel log;
   Hak Akses = matriks baris × kotak centang. Bahasa visual
   seragam: bahan `.skeleton` yang sama (shimmer, gradasi
   mode gelap v1.88, `prefers-reduced-motion` mematikan
   shimmer/particle/transisi + tanpa durasi minimum, cetak
   menyembunyikan overlay + skeleton inline), lebar
   persen/flex + grid runtuh di HP ≤900px (statistik 2
   kolom, dua kolom/form jadi 1 kolom) tanpa overflow.
   Kartu skeleton dilewati animasi gulir v2.01
   (`kartu-skeleton`) supaya tidak ada siluet tersembunyi
   menunggu gulir.
3. **Sweep layer semua menu + dropdown Profil/Logout**
   (tambahan Fayhsa 18 Des 2026 21:23 WIB: "cek posisi menu
   Profil dan Logout jangan ketindih" + "menu juga dicek
   jangan ketindih"): temuan — topbar lama z-index 30
   mengurung dropdown badge user (z-index 60 di dalamnya)
   di bawah kartu/dropdown konten terbuka (90/95) dan
   skeleton loading menu (95), jadi Profil/Logout bisa
   ketindih di semua menu. Topbar naik ke z-index 96
   (setier scrim sidebar HP 96 dan sesudah scrim di DOM):
   skala berlaku kini konten/dropdown konten/skeleton
   (maks 95) < topbar + dropdown user (96) = scrim (96) <
   sidebar HP terbuka (97) < modal sejati (100) < toast
   (200) < overlay loading awal (9999); sidebar desktop
   (40, kolom sendiri), panel peta terkurung konteksnya
   (z-index 0, vendor 400–1000 di dalam), dropdown di modal
   terkurung modal-root (100), thead tabel/wizard-foot/
   modal-head-foot di dalam konteksnya masing-masing.
   Dropdown user tetap kanan-atas (`right:0`, min 180px,
   maks `100vw-24px`; nama user disembunyikan di HP ≤640px)
   dan tertutup klik luar/Escape/klik menu sidebar seperti
   sebelumnya; toast (teks saja) kini `pointer-events:none`
   supaya terbaca tanpa menghalangi klik tombol di
   bawahnya. Tanpa ubah perilaku menu/role.
4. **Amplitudo animasi gulir dikuatkan** (tambahan Fayhsa
   18 Des 2026 21:24 WIB: "animasi scroll kurang kelihatan,
   kuatkan amplitudonya tetap ringan"): kartu v2.01 naik
   14px -> 36px + scale .97, durasi .45 -> .7 detik, jeda
   urutan sebaris 45 -> 70ms (maks 4), pemicu
   IntersectionObserver `rootMargin` bawah -8% -> -12%
   (bergerak sesudah kartu lebih masuk layar), bersih kelas
   900 -> 1.250ms. Tetap opacity/transform saja, tanpa
   library/pendengar scroll, sekali tampil, kartu
   loading/skeleton/modal/dropdown/sidebar/login di luar
   cakupan, `prefers-reduced-motion` tanpa animasi, dan
   kegagalan observer tidak menyembunyikan konten. Animasi
   login/loading v2.02–v2.04
   (gedung, kutipan PASTI, gerbang `.anim-masuk-jalan`,
   minimum loading awal 3,4 dtk/sesudah login 2 dtk) tidak
   disentuh. Tanpa Playwright.
- Uji: `node tools/test-v204.mjs` diperluas (inventaris
  pemetaan 31 permukaan menu/detail, siluet per jenis,
  overlay sehalaman, geometri unit, gelap/reduced-motion/
  cetak/HP) — hasil persis di laporan paket; kunci skeleton
  lama test-v181 disesuaikan ke perilaku baru ini.

## Definisi v2.05 — Skeleton Hilang Tepat Saat Data Tampil (APP_VERSION v2.05)
Keluhan Fayhsa 18 Des 2026 malam sesudah v2.04: beberapa
halaman/section data aslinya sudah muncul tetapi skeleton di
atasnya masih loading/tumpang tindih; kasus screenshot-nya
menu Peta Sebaran Klien — skeleton masih tampil di atas,
sementara tabel Jumlah per kecamatan sudah muncul di bawahnya.
Kasus kedua menu Agenda & Pengingat — skeleton masih tampil
di atas, data wajib lapor sudah muncul di bawahnya
(`renderAgenda` kembali sesudah kerangka, `loadAgendaList`
mengisi data cepat, overlay ditahan minimum).
Akar masalah: (1) overlay skeleton menu ditahan durasi
minimum 2.000ms (v2.03) sesudah render selesai; (2) overlay
baru dilepas saat seluruh render async selesai
(`show()` finally), padahal banyak halaman merender kerangka
+ data section pertama lebih dulu lalu melanjutkan async —
Peta menunggu Leaflet/GeoJSON sesudah panel + tabel
kecamatan tampil, Monitoring menunggu library grafik +
daftar alur, Profil 360/Laporan/Admin Fonnte/Bimker/
Pembimbingan/Pengawasan/tab daftar menunggu section-nya;
(3) section bertahap itu hanya berplaceholder teks
"Memuat…" dan overlay memudar (transisi opacity) di atas
data. Perbaikan satu aturan di public/app.js + style.css,
tanpa ubah server/API/skema/data/peran/submenu:
1. **Overlay hilang di frame yang sama saat data tampil.**
   Gerbang `pantauKontenSiapV205` (MutationObserver): begitu
   isi `#appView` baru (navSeq berganti) bukan lagi
   `.skeleton-halaman` — kerangka + data pertama sudah
   render — overlay hilang seketika, tidak menunggu sisa
   async dan tidak ditahan durasi minimum (minimum menu
   v2.03 dihapus; maks 8 detik + token klik beruntun tetap).
   Render selesai (`selesaiLoadingMenu`) juga langsung
   menyembunyikan. Sembunyi = tanpa fade + isi skeleton
   dibuang dari dokumen; geometri ditegaskan sampai bawah
   layar (`bottom:0`) dan diukur ulang saat resize.
   Skeleton tetap menyeluruh sehalaman + siluet section per
   menu (v2.04) selama data belum siap; loading awal +
   animasi login v2.02–v2.04, layer Profil/Logout/menu
   v2.04, animasi gulir, mode gelap/cetak/reduced-motion
   tidak berubah.
2. **Skeleton per section untuk data bertahap**
   (`skeletonSection(jenis)`: daftar/tabel/panel/peta/
   grafik, bahan `.skeleton` yang sama, bukan
   `.skeleton-halaman` jadi tidak menahan overlay): semua
   placeholder "Memuat…" section diganti siluet section-nya
   — Profil 360 (orientasi/tahap/timeline), Laporan
   (laporan/pengawasan/dasar hukum/buku/penutupan),
   Monitoring (daftar alur + 3 kotak grafik), Peta (bidang
   peta saja; dibuang tepat sebelum Leaflet mengambil alih
   atau saat gagal, tabel kecamatan tidak ditindih),
   Admin Fonnte (status/sprint/log), Bimker (asesmen/
   program/penempatan/rekap mitra), Pembimbingan (jadwal/
   evaluasi), Pengawasan (tim/After Care/daftar), Klien/
   Litmas/Pendampingan/Sidang/Izin/Tahap/Pelanggaran/
   Agenda/Tugas PK/Perbaikan/Referensi, kartu antrean
   Sidang, rekap Pelanggaran, ringkasan/kategori Perbaikan,
   daftar Kelompok, pengingat gagal Monitoring, diskusi/
   calon pemeriksa anev, matriks Tahap (yang bisa kosong/
   gagal membersihkan skeletonnya). Sweep menyeluruh
   (penegasan Fayhsa): 36 permukaan diperiksa (31 menu
   `SKELETON_JENIS_MENU` + 5 detail registrasi/alur/izin/
   kelompok/sidang) — 20 menu datanya tampil bertahap
   sesudah kerangka, sisanya menunggu data dulu baru
   kerangka; semuanya tadinya bisa ditindih overlay
   minimum 2 detik, kini satu aturan yang sama. Loader
   section
   mengganti `innerHTML` wadahnya begitu data tiba, jadi
   skeleton section itu hilang bersamaan data aslinya dan
   section yang belum tiba tetap skeleton.
3. **Footer sidebar menempel di bawah** (tambahan Fayhsa,
   screenshot Monitoring sidebar HP: tombol Keluar tidak pas,
   harus scroll ke bawah lagi): akar masalah tinggi sidebar
   `100vh` di HP melebihi layar terlihat (bar browser) dan
   daftar menu tidak bisa menyusut (`min-height` otomatis),
   jadi footer Profil/Keluar terdorong di bawah viewport.
   Kini sidebar `height:100dvh` + `max-height:100dvh`
   (desktop sticky + HP fixed), brand + footer `flex:none`,
   daftar menu `flex:1;min-height:0;overflow-y:auto` scroll
   di tengah dengan ruang bawah 18px (menu terakhir tidak
   tertutup), footer margin bawah + `safe-area-inset-bottom`.
   Layer sidebar HP 97/scrim 96/modal 100 + dropdown
   Profil/Logout topbar 96 tidak berubah.
`APP_VERSION` v2.04 -> v2.05 satu sumber. Tanpa Playwright.
- Uji: `node tools/test-v205.mjs` (termasuk skenario bernama
  Peta + data section tiba bertahap) — hasil persis di
  laporan paket; kunci minimum overlay test lama
  (v180/v181/v189/v203/v204) disesuaikan ke perilaku ini.

## Definisi v2.06 — Loading Awal Dipindah ke Sesudah Login (APP_VERSION v2.06)
Permintaan Fayhsa 19 Des 2026 08:05 WIB: "Loading awal pas
buka page di pindah ke loading setelah login aja deh".
Overlay loading beranimasi penuh v1.60/v2.03 (logo brand
putih masuk + glow + sapuan cahaya reveal loop + partikel
emas + teks naik bertahap + bilah progress, tampil minimum
3,4 dtk satu siklus penuh, failsafe 5 detik) TIDAK lagi
tampil saat membuka halaman sebelum login: elemen
`#loadingOverlay` mulai `.gone` di index.html dan
`body.loading-awal` dihapus, jadi form login tampil
langsung/secepatnya — gedung cinematic v8 + urutan masuk
v2.02–v2.04 diputar `putarAnimasiMasukAuthV204()` begitu
cek sesi (`/api/me`) memastikan belum login, tanpa menunggu
loading apa pun (isian tetap bisa diklik selama animasi).
Cek sesi yang menggantung >2 detik tidak menahan form:
failsafe memutar urutan masuk login, dan bila sesi ternyata
aktif `start()` tetap mengambil alih. Overlay baru diputar
dari awal `tampilkanLoadingSetelahLoginV206()` di `start()`
— satu pintu untuk login berhasil, ganti password selesai,
dan sesi masih aktif saat buka page — lalu hilang sesudah
minimum 3,4 dtk DAN aplikasi siap (`hideLoadingOverlay()`
di akhir `start()`, memudar 650ms di atas aplikasi;
failsafe 5 detik tetap memaksa hilang). Sesi aktif saat
buka page: kartu login tidak pernah diputar (tidak
berkedip; hanya gedung sesaat selagi cek sesi lokal
berjalan), langsung overlay setelah login lalu aplikasi —
loading tidak muncul dua kali. Wajib ganti password
(login maupun sesi aktif) menampilkan shell ganti password
tanpa overlay; overlay baru tampil sesudah password diganti
dan masuk aplikasi. Sesi berakhir selagi overlay tampil:
overlay hilang paksa seketika (`hideLoadingOverlay(true)`,
tanpa minimum/fade) dan urutan masuk login diputar ulang;
`start()` yang masih berjalan tidak menghidupkan lagi
aplikasi di belakang login (penjaga `if (!ME) return;`).
Selama overlay tampil `LOADING_HIDDEN` false sehingga
overlay skeleton menu v2.05 tidak dobel di dashboard
pertama; sesudah overlay hilang navigasi menu memakai
skeleton hilang-saat-data-tampil v2.05 seperti biasa.
Tambahan Fayhsa 19 Des 2026 (screenshot Profil 360 sesudah
Simpan Status Pernyataan): skeleton section nyangkut di
tengah halaman sebelum Timeline. Akar masalah:
`setProfileTab('ringkasan')` me-render ulang tab Ringkasan
(skeleton Orientasi + Tahap + Timeline) tetapi hanya memuat
ulang Timeline, jadi skeleton Orientasi + Tahap tidak pernah
diganti data; loader section juga menangkap elemen sebelum
`await`, sehingga re-render di tengah (ganti tab / simpan
lalu profil dimuat ulang) membuat hasil loader tertulis ke
simpul lama yang sudah lepas dan skeleton baru nyangkut.
Perbaikan: satu pintu `muatSectionProfil360V206(id)` memuat
ketiga section, dipakai `profil()` dan
`setProfileTab('ringkasan')` (kedua situs render Profil);
ketiga loader menulis ke elemen terkini sesudah `await` dan
berhenti bila klien yang tampil sudah berganti. Sweep pola
sama: tab Sidang TPP dan Referensi sudah me-render +
memuat ulang loader-nya, tab modal hanya toggle tampil,
permukaan daftar lain me-render skeleton + loader dalam
fungsi yang sama — tidak ada situs sejenis lain. Tambahan
Fayhsa berikutnya di paket yang sama: seksi "Pernyataan
Kesanggupan Klien" di Profil 360 dihilangkan sama sekali
(situs render + `pernyataanSectionHTML` + `savePernyataan`
dihapus bersih, tanpa skeleton/divider/placeholder kosong;
seksi Pengakhiran langsung diikuti Orientasi) — melengkapi
v1.75 yang dulu hanya menghapus cetaknya. Data tersimpan
lama TIDAK dihapus: kolom `klien.pernyataan_kesanggupan`
(+ tanggal), endpoint generik PUT tahapan, dan sinkronisasi
dari pencatatan Orientasi tetap ada di server tanpa
perubahan; yang tersisa di tampilan hanya label berbeda
konteks — baris/checkbox "Pernyataan kesanggupan" di seksi
+ modal Orientasi (materi orientasi) dan pernyataan
penjamin (dokumen kesiapan penjamin) — bukan seksi yang
dihapus.
`prefers-reduced-motion`: tanpa partikel, overlay statis
tanpa tampil minimum (hilang begitu aplikasi siap), urutan
masuk login mati + form tidak tersembunyi — persis
sebelumnya. Sisanya tidak berubah: gedung cinematic pan
MIGRASI + cahaya ikut toggle, kutipan PASTI, logo asli
tanpa bentuk tambahan + napas loop, kilau tombol loop,
TANPA transisi/overlay selamat datang, form NIP/password
asli, skeleton per section + footer sidebar HP menempel
v2.05, submenu sidebar tetap ditunda. Murni tampilan:
tanpa ubah server/API/skema/data/peran/sesi, tanpa
library/dependensi baru. Definisi loading awal sebelum
login di bagian v1.60/v1.80/v1.81/v1.99/v2.03–v2.05 adalah
catatan sejarah dan digantikan definisi ini.
`APP_VERSION` v2.05 -> v2.06 satu sumber. Tanpa Playwright.
- Uji: `node tools/test-v206.mjs` — hasil persis di laporan
  paket; regresi relevan + kunci APP_VERSION dan kunci
  loading awal test lama (v160/v162/v180/v202/v203/v204/
  v205) disesuaikan ke perilaku ini.

## Definisi v2.07 — Stuck Loading Awal Mustahil: Jalur Lepas di Semua Jalur Boot (APP_VERSION v2.07)
Laporan Fayhsa 19 Des 2026 pagi sesudah v2.06 ter-push:
stuck di loading awal. Akar masalah di kode v2.06 (bukan
satu titik, melainkan gerbang tanpa jalur lepas): (1) form
login mulai digerbang `.anim-masuk-siap` (opacity 0 +
pointer-events none) dan HANYA app.js yang melepasnya —
padahal app.js script terakhir sesudah dayjs/papaparse/
config/hari-libur dan boot cek sesi ada di baris ~9.300,
jadi script apa pun yang lambat/gagal dimuat/galatan
sebelum boot (atau campuran cache versi lama-baru)
meninggalkan gedung saja tanpa form selamanya; failsafe
2 detik v2.06 pun hidup di dalam app.js yang sama.
(2) `api()` tanpa timeout: fetch menggantung menahan cek
sesi boot, tombol login disabled "Memeriksa…", ganti
password, dan start() tanpa batas. (3) Overlay sesudah
login: failsafe 5 detik dipasang SESUDAH
mulaiPartikelLoading(), jadi galat partikel = failsafe
tidak pernah terpasang = overlay menahan selamanya;
start() tanpa try/finally, galat di tengah melewati
hideLoadingOverlay() akhir. (4) Race boot vs login
manual: form tampil oleh failsafe 2 detik, pengguna login,
lalu hasil cek sesi lama menimpa ME dan memanggil start()
kedua kali (atau menampilkan login di belakang aplikasi).
(5) Timer fade overlay 650ms tanpa token bisa
menyembunyikan overlay yang baru diputar lagi;
sesiBerakhirKeLogin() early-return bila ME kosong walau
overlay/shell masih tampil; logout menggantung menunggu
fetch.
Perbaikan — keputusan Fayhsa v2.06 dipertahankan persis
(loading awal tetap dipindah ke sesudah login, form login
langsung tampil beranimasi, loading penuh sesudah
login/ganti password/sesi aktif minimum 3,4 dtk, gedung
cinematic + kutipan PASTI + logo loop + kilau tombol loop,
tanpa transisi selamat datang, skeleton v2.05, seksi
Pernyataan Kesanggupan tetap hilang), ditambah jalur
lepas berlapis supaya stuck mustahil: failsafe inline di
index.html SEBELUM vendor/app.js melepas gerbang +
memutar urutan masuk sesudah 3 detik bila app.js belum
mengambil alih (tidak mengganggu sesi aktif/ganti
password/aplikasi yang sudah tampil); CSS
lepasGerbangAuthV207 melepas gerbang sendiri sesudah
4 detik walau JS mati total, dan lepasOverlayV207
melepas overlay sesudah 9 detik walau timer JS mati
(jalur normal 3,4/5 detik tetap lebih dulu, fade normal
tidak ditimpa). api() berbatas waktu (bawaan 30 detik,
auth 15 detik, cek sesi boot 10 detik) dengan pesan
"Koneksi ke server terlalu lama — coba lagi."; token
AUTH_SEQ_V207 membatalkan hasil cek sesi boot yang kalah
cepat dari login/ganti password/logout/sesi berakhir;
start() try/catch/finally (overlay selalu dilepas, galat
dilaporkan toast, ME kosong kembali ke login); failsafe
overlay dipasang sebelum partikel + partikel try/catch;
putarAnimasiMasukAuthV204 selalu melepas gerbang walau
galat di tengah; fade overlay bertoken LOADING_SEQ_V207;
sesiBerakhirKeLogin hanya berhenti bila sudah di login
bersih, selain itu selalu melepas overlay/shell/ganti
password; logout maks menunggu 3 detik lalu reload;
respons login/cek sesi tanpa user tidak masuk start().
Sweep jalur boot: belum login, sesi aktif, sesi habis,
API gagal/lambat/menggantung, wajib ganti password,
logout — semuanya berakhir di form login terlihat atau
aplikasi terlihat, tidak ada overlay/gerbang yang
menahan selamanya. Murni tampilan + ketahanan klien:
tanpa ubah server/API/skema/data/peran/sesi, tanpa
library/dependensi baru.
`APP_VERSION` v2.06 -> v2.07 satu sumber. Tanpa Playwright.
- Uji: `node tools/test-v207.mjs` — hasil persis di laporan
  paket; regresi relevan + kunci APP_VERSION dan kunci
  boot test lama (v204/v206) disesuaikan ke perilaku ini.

## Definisi v2.08 — Spesimen Tanda Tangan Profil + Loading Awal Benar-Benar Hilang (APP_VERSION v2.08)
Permintaan Fayhsa 19 Des 2026 08:42 WIB: "Buat spesimen ttd
aja dulu di profil pk sekarang pake canvas, itu nanti bisa
dipake buat semua dokumen yang dihasilkan di monalisa terus
spesimen ttd pk ditempel di posisi ttd pk didokumen, jadi
seperti ttd di sidang tpp gak usah lagi kan..." + tambahan
pagi yang sama: loading awal "Memuat aplikasi…" masih tampil/
stuck sesudah v2.07, harus benar-benar tidak tampil sebelum
login, hanya sesudah login.
- **Spesimen di Profil Saya** (semua akun login, fokus PK;
  pejabat ikut bisa supaya posisi tanda tangan atas nama
  mereka tidak terhalang): canvas gambar jari+mouse
  transparan, Bersihkan, Simpan Spesimen, Hapus Spesimen,
  pratinjau spesimen tersimpan; ganti = gambar baru + simpan.
  Hasil dipangkas ke kotak goresan + bantalan di browser,
  disimpan PNG transparan server-side per pengguna
  (`users.spesimen_ttd_path`/`spesimen_ttd_diubah_pada`,
  migrasi idempoten `migrateV208` + `db/schema.sql`; berkas
  `uploads/pengguna/<user_id>/spesimen-ttd/`, pola foto profil
  v1.64/v1.77 — backup DB + uploads bersama). Endpoint tanpa
  parameter id pengguna lain (`PUT/GET/DELETE
  /api/profil/spesimen-ttd`): hanya pemilik yang
  menyimpan/mengganti/menghapus/melihat pratinjaunya;
  spesimen orang lain tidak pernah disajikan lewat endpoint
  profil, hanya tertempel server-side di dokumen resmi yang
  berhak dilihat pembacanya. PNG divalidasi server (magic +
  dimensi IHDR wajar + maks 300KB). Audit log + aktivitas
  mencatat simpan/ganti/hapus TANPA isi gambar. Field
  spesimen terlindungi di `PUT /api/profil` (tidak bisa
  diubah lewat jalur kontak).
- **Tertempel di semua dokumen berposisi tanda tangan PK**:
  Orientasi & Kartu Pembimbingan (posisi PK; baris wajib
  lapor kartu yang SUDAH tercatat — baris mendatang sengaja
  kosong, tidak ditandatangani di muka; saksi PK bernama
  orang lain tidak ditempeli spesimen PK), rekap absensi +
  Berita Acara/laporan hasil Sidang TPP (PK Hadir; posisi
  Operator Sidang TPP bila yang mencetak pemegang fungsi
  Operator), surat tugas cetak (posisi PK), dan dokumen
  cetak generik `cetakV16` (pengawasan/izin/pemanggilan/
  usulan pencabutan/BAP/catatan bimbingan/kunjungan rumah/
  rekap pengawasan — spesimen akun yang mencetak bila ia PK,
  nama ikut tercetak). Belum punya spesimen = ruang kosong +
  nama/titik-titik seperti semula, tidak dikarang. Posisi
  Kepala (sprint/surat tugas/cetakV16) dan pejabat pengesah
  SPD tidak ditempeli: nama Kepala dari config instansi,
  bukan akun login tertentu — menunggu keputusan Fayhsa bila
  mau. Dokumen tabel/rekap tanpa posisi tanda tangan (buku
  register, laporan bulanan, daftar Litmas, audit log,
  laporan klien Profil 360) tidak berubah.
- **Tanda tangan Sidang TPP tidak usah lagi**: absensi PK
  Hadir cukup tanggapan, canvas per sidang dihapus dari UI
  dan kewajiban server; teks UI/cetak yang menyebut wajib
  tanda tangan diperbarui. Tanda tangan canvas lama tetap
  tersimpan dan tampil apa adanya bila ada (mengubah
  tanggapan/beralih Tidak Hadir tidak menghapusnya; Tidak
  Hadir tidak menampilkannya), kiriman tanda tangan lama
  yang sah tetap diterima demi kompatibilitas, yang tidak
  sah diabaikan.
- **Fondasi surat penerimaan Google** (rencana saja, template
  Fayhsa belum siap — notif/surat penerimaan TIDAK dibangun
  sekarang): backend mengambil PNG transparan spesimen lewat
  satu helper `spesimenTtdPngBufferV208(userId)` (path aman,
  magic PNG diperiksa ulang) untuk ditempel di posisi tanda
  tangan PK surat penerimaan nanti.
- **Loading awal benar-benar hilang**: akar "masih stuck di
  loading awal sesudah v2.07" di kode adalah boot sesi masih
  aktif ikut lewat `start()` dan memutar overlay minimum
  3,4 dtk tiap buka/refresh halaman — dari sisi pengguna
  persis loading awal, dan di HP (server + browser satu
  perangkat) terasa stuck; failsafe v2.07 melepasnya, tetapi
  overlay-nya sendiri memang tampil. Kini `start(dariLogin)`:
  overlay HANYA sesudah aksi login/ganti password eksplisit
  di halaman itu; boot sesi aktif langsung masuk aplikasi
  tanpa overlay, sebelum login overlay tidak pernah tampil.
  Penjaga inline mandiri di index.html (tidak bergantung
  app.js, jadi campuran cache versi lama tidak bisa menahan
  layar): overlay tampil selagi form login tampil + aplikasi
  belum tampil langsung disembunyikan dan gerbang form
  dilepas; overlay tampil terus >6 detik dipaksa hilang.
  Failsafe CSS overlay 9 -> 6 detik. URL `app.js`/`style.css`
  di index berversi cap ubah berkas dari server, jadi index
  baru tidak berpasangan dengan aset cache versi lama
  sesudah pull. Keputusan v2.06/v2.07 lain utuh: form login
  langsung tampil beranimasi, loading penuh minimum 3,4 dtk
  sesudah login eksplisit, failsafe 5 detik, gerbang auth
  lepas 3 detik inline/4 detik CSS, api() berbatas waktu.
  Bila di perangkat masih tampil sesudah pull v2.08 +
  restart + hard refresh, yang berjalan bukan kode ini
  (instance/folder lain atau pull belum masuk) — cek nomor
  versi di halaman login harus v2.08.
- `APP_VERSION` v2.07 -> v2.08 satu sumber. Tanpa Playwright,
  tanpa dependensi baru.
- Uji: `node tools/test-v208.mjs` — hasil persis di laporan
  paket; regresi relevan (v181 absensi, v192 dokumen
  pembimbingan, v207 loading, v164 profil) + kunci
  APP_VERSION test lama disesuaikan.

## Definisi v2.09 — Stuck Loading Sesudah v2.06: Akar + Overlay Mustahil Tampil Sebelum Login (APP_VERSION v2.09)
Fayhsa 19 Des 2026 08:52 + 08:54 + 09:02 WIB (keputusan final:
buka page langsung form login, tanpa loading awal sama sekali;
gerbang animasi form maks 0,8 detik): sesudah v2.08 masih stuck
di loading awal; v2.05 ke bawah oke (loading awal tampil lalu
masuk login), regresi masuk di v2.06 saat loading dipindah ke
sesudah login. Perbandingan boot v2.05 vs v2.06 dari salinan
uji: v2.05 overlay tampil dari markup dan `initLoadingOverlay()`
memasang failsafe 5 detik begitu app.js jalan, overlay hilang
SEBELUM login/dashboard; v2.06 overlay mulai `.gone` lalu
diputar ulang di `start()` menutupi peralihan login→dashboard
(minimum 3,4 dtk, failsafe baru dipasang di dalam
`tampilkanLoadingSetelahLoginV206()` sesudah partikel), dan
boot sesi aktif ikut memutarnya tiap buka halaman (v2.08
menghapus yang terakhir). Di HP satu perangkat overlay kini
hidup tepat saat server + render dashboard paling berat,
sehingga terasa stuck; failsafe berlapis v2.07/v2.08 tidak
menjawab bila yang tersaji di perangkat campuran versi lama
(cache/instance lain). Keputusan v2.06 Fayhsa dipertahankan
(loading hanya sesudah login), akarnya yang ditutup:
- **Overlay mustahil tampil sebelum login, termasuk campuran
  versi**: markup mulai `hidden` + `style="display:none"` +
  `.gone`; hanya app.js v2.09 yang melepasnya, sesudah aksi
  login/ganti password eksplisit, dengan cap `data-sengaja`
  (waktu tampil) dipasang sebelum ditampilkan. app.js lama
  yang hanya melepas `.gone` tidak bisa menampilkannya.
  `<noscript>` memaksa overlay hilang + form login terlihat
  tanpa JavaScript; foto gedung gagal muat disembunyikan
  (latar navy `.panggung` tetap), tidak menahan apa pun.
- **Penjaga inline berbasis cap sengaja** (sebelum vendor,
  tanpa app.js): overlay hanya sah bila ber-cap segar <6 detik
  DAN aplikasi tampil DAN form login hilang; selain itu
  dipaksa hilang (kelas + hidden + display inline) + gerbang
  form dilepas, diperiksa tiap 250ms + `pageshow` persisted
  (bfcache). Failsafe gerbang form 2 detik. CSS lepas overlay
  6 detik tetap, termasuk di reduced-motion.
- **Keadaan overlay berbasis DOM**: `tampilkan…`/`hide…`
  membaca DOM, bukan hanya bendera `LOADING_HIDDEN`, jadi
  bendera tak sinkron sesudah penjaga/bfcache tidak membuat
  overlay tampil tanpa jalur lepas; hide memulihkan
  hidden + display inline sesudah fade. Minimum 3,4 dtk +
  failsafe app.js 5 detik + animasi logo/kilau/gedung/kutipan
  PASTI tidak berubah; boot sesi aktif tetap langsung masuk
  tanpa overlay (v2.08); skeleton v2.05 + spesimen TTD v2.08
  utuh; Pernyataan Kesanggupan tetap hilang.
- **Anti-campuran versi menyeluruh**: server memberi cap
  ubah berkas ke SEMUA aset halaman awal (style, app, vendor
  dayjs/papaparse/fuse, config, hari libur, gedung, logo,
  favicon), index `no-store` + Pragma/Expires, aset
  html/js/css statis `no-store`, fallback alamat tak dikenal
  memakai penyaji index yang sama (sebelumnya berkas mentah
  tanpa cap). Versi aplikasi dicetak server dari APP_VERSION
  di disk pada login DAN overlay, jadi screenshot layar
  nyangkut menunjukkan versi yang benar-benar tersaji.
- Pan gedung tidak lagi rAF 60x/detik selagi auth tersembunyi
  (cek berkala 500ms) dan kegagalannya tidak menahan boot.
- Uji: `node tools/test-v209.mjs` (statis + vm penjaga
  campuran versi/bfcache + vm tampil/hide tak sinkron +
  server sandbox: header, cap semua aset, versi tercetak,
  fallback, sesi aktif/belum login, gedung 404 tidak menahan
  halaman). Batas jujur: bila perangkat masih menjalankan
  instance/folder lama yang belum ter-pull, kode baru tidak
  bisa memperbaikinya dari jauh — versi tercetak di
  login/overlay adalah buktinya; revert ke boot v2.05 hanya
  bila Fayhsa memutuskan mengorbankan loading-sesudah-login.

## Definisi v2.10 — Loading Awal Dihapus: Langsung Form Login, Overlay Lahir Sesudah Masuk (APP_VERSION v2.10)
Fayhsa 19 Des 2026 09:10 WIB sesudah v2.09 ter-push:
"Loadingnya masih muncul di awal page". Diagnosis kode v2.09:
overlay memang mulai hidden, tetapi form login masih
digerbang `.anim-masuk-siap` (bar/kutipan/kartu opacity 0 +
tidak bisa diklik) sampai app.js/cek sesi/failsafe 0,8 detik
melepasnya — cat pertama adalah gedung gelap tanpa form,
persis terasa loading awal, makin lama bila script lambat di
HP; elemen overlay juga masih ada di markup awal sehingga
campuran versi/bfcache masih punya sesuatu untuk
dihidupkan. Perbaikan sempit boot/login/loading saja:
- **Elemen overlay dihapus dari markup awal.** Overlay
  beranimasi (logo asli + shine loop + partikel + minimum
  3,4 dtk + failsafe 5 dtk + lepas CSS 6 dtk) dibuat dinamis
  `buatOverlayLoadingV210()` hanya dari
  `tampilkanLoadingSetelahLoginV206()` sesudah aksi
  Masuk/ganti password eksplisit (`start(true)`), lalu
  dibuang dari dokumen sesudah fade/paksa — bukan
  disembunyikan. Sebelum login mustahil tampil, termasuk
  kilasan sebelum CSS/JS termuat, tanpa JS, campuran versi
  lama, dan bfcache (pageshow persisted membuang sisa
  overlay). Boot sesi aktif tidak membuat overlay sama
  sekali; logout/sesi berakhir kembali ke form tanpa
  loading awal.
- **Gerbang form dihapus.** `loginView` mulai
  `anim-masuk-jalan` di markup: urutan masuk (gedung
  cinematic pan MIGRASI, kutipan PASTI, logo loop, kilau
  tombol Masuk loop) jalan dari cat pertama murni CSS,
  isian bisa diklik selama animasi, tanpa menunggu JS.
  Refresh sesi aktif tidak berkedip form lewat penanda
  perangkat `monalisa-sesi` (dipasang sesudah login, dihapus
  logout/sesi berakhir): hanya bila penanda ada form
  disembunyikan sesaat selagi cek sesi, dilepas app.js
  begitu sesi dipastikan atau failsafe inline 0,8 detik
  (urutan masuk diputar ulang saat itu). Penjaga overlay
  inline v2.09 diganti failsafe kecil ini. Versi tercetak
  server kini di kaki kartu login; overlay dinamis mencetak
  APP_VERSION yang sama.
- Skeleton menu v2.05, footer sidebar HP, spesimen TTD
  v2.08, label Aktif/Belum Aktif Bimbingan, fitur/role/API/
  skema/data tidak berubah; Pernyataan Kesanggupan tetap
  hilang; prefers-reduced-motion dihormati.
- Uji: `node tools/test-v210.mjs` (statis markup/CSS awal
  tanpa overlay+tanpa gerbang, vm overlay dinamis
  lahir/dibuang + failsafe inline/bfcache, server sandbox
  halaman tersaji tanpa elemen loading + versi v2.10).
  Batas jujur: belum cek visual HP Fayhsa; versi v2.10 di
  kaki kartu login adalah bukti perangkat sudah pull +
  restart + hard refresh versi ini.

## Definisi v2.11 — Loading Awal dari Versi Lama Tidak Bisa Menahan Form Login (APP_VERSION v2.11)
Fayhsa 19 Des 2026 09:27 WIB sesudah pull v2.10: layar biru
logo MONALISA "Memuat aplikasi..." tanpa nomor versi terlihat,
stuck, tidak pernah sampai form login. Alur yang diminta
persis: masuk login page dengan animasi transisi, sesudah
login loading page, lalu aplikasi. Diagnosis jujur: overlay
v2.10 dibuat dinamis hanya sesudah Masuk eksplisit dan selalu
mencetak APP_VERSION, dan markup awal v2.10 tidak punya
elemen overlay sama sekali — jadi layar tanpa versi itu
bukan v2.10 utuh, melainkan overlay markup versi lama
(nomor versi di overlay baru ada sejak v2.09; CSS lepas
sendiri baru sejak v2.07) yang tersaji lewat salah satu
jalur campuran: index/CSS lama berpasangan app.js baru
(boot belum login v2.10 tidak pernah membuang elemen overlay
asing yang sudah ada di markup lama — celah nyata yang
ditemukan di audit ini), index baru berpasangan app.js/CSS
lama, tab/bfcache snapshot lama, cache lama utuh, atau
instance lama masih memegang port/folder lain sehingga
server baru gagal start dan browser tetap dilayani kode
lama. Tidak ada service worker/manifest/PWA di repo.
Perbaikan sempit boot/login/loading saja, berlapis supaya
campuran apa pun sembuh sendiri dan loading awal mustahil
tampil sebelum aksi Masuk eksplisit:
- **Penjaga inline <head>** (sebelum CSS + semua script):
  overlay apa pun yang muncul tanpa submit form login/ganti
  password eksplisit di halaman itu langsung dibuang
  (MutationObserver + interval 200ms 60 detik pertama +
  pageshow bfcache), gerbang form lama `.anim-masuk-siap`
  dilepas, form yang tersembunyi di belakang overlay asing
  ditampilkan lagi, penyembunyian penanda sesi dibatasi
  total 0,8 detik sejak <head>.
- **CSS**: hanya overlay berlabel
  `.overlay-sesudah-login-v211` (dibuat app.js sesudah Masuk)
  yang boleh tampil; elemen overlay markup lama tanpa label
  itu `display:none` bahkan sebelum JavaScript jalan.
  Nomor versi overlay + kaki login dibuat lebih terbaca.
- **app.js**: begitu jalan, overlay/gerbang asing dibuang
  sebelum apa pun; boot belum login membuang lagi overlay
  yang muncul selagi cek sesi; elemen asing tidak dipakai
  ulang saat overlay sah dibuat (selalu segar + versi
  tercetak); bendera Masuk eksplisit direset saat login
  gagal/ganti password wajib/logout/sesi berakhir/overlay
  selesai, supaya penjaga aktif lagi di form login.
- **Server**: cap aset halaman awal dari hash isi berkas
  (bukan mtime yang bisa sama untuk isi beda), versi
  tercetak server di kaki login + atribut
  `data-versi-aplikasi`, log start menyebut versi yang
  benar-benar jalan, dan port yang masih dipegang instance
  lama menghasilkan pesan terang bahwa versi ini TIDAK
  jalan dan browser masih dilayani instance lama.
Keputusan Fayhsa utuh: langsung login page beranimasi
(gedung cinematic pan MIGRASI, kutipan PASTI utuh, logo asli
tanpa bentuk tambahan di-loop, kilau tombol Masuk di-loop,
tanpa transisi selamat datang), loading beranimasi minimum
3,4 dtk hanya sesudah login/ganti password eksplisit, lalu
aplikasi; skeleton menu v2.05 + spesimen TTD v2.08 utuh;
Pernyataan Kesanggupan tetap hilang; fitur/role/API/skema/
data tidak berubah. Batas jujur: bila perangkat menyajikan
versi lama UTUH (instance/folder lama yang belum ter-pull,
tab snapshot lama yang tidak pernah memuat ulang), kode
v2.11 tidak berjalan di sana dan tidak bisa memperbaikinya
dari jauh — buktinya overlay tanpa nomor versi / kaki login
bukan v2.11; obatnya stop instance lama, pull di folder
yang sama dengan yang dijalankan, restart (log harus
menyebut v2.11), tutup tab lama + hard refresh.
`APP_VERSION` v2.10 -> v2.11 satu sumber. Tanpa Playwright,
tanpa dependensi baru.
- Uji: `node tools/test-v211.mjs` (statis + vm campuran
  versi: overlay asing dibuang penjaga/app.js/CSS, overlay
  sah sesudah Masuk tampil + versi + dibuang sesudahnya,
  bfcache, server sandbox cap hash isi berubah saat isi
  berubah, versi tercetak, login/sesi/logout, port dipakai
  instance lain = pesan terang + exit). Hasil persis di
  laporan paket; regresi relevan + kunci APP_VERSION test
  lama disesuaikan.

## Definisi v2.12 — Animasi Login Terlihat Penuh: Timeline Dibekukan Selama Penanda Sesi (APP_VERSION v2.12)
Fayhsa 19 Des 2026 sesudah v2.11: animasi login contoh/
preview tidak muncul. Diagnosis berbasis kode (preview
`preview-login-monalisa-animasi` vs implementasi): urutan
preview (bar atas turun, kutipan PASTI kabur jadi jelas +
garis emas, kartu kaca miring tipis, logo pop, isian/tombol
naik bergiliran, kilau tombol, partikel, goyang saat gagal)
sudah ada di CSS sejak v2.02-v2.03, tetapi tiga jalur
membuatnya bermain sebelum terlihat: (1) penanda perangkat
`monalisa-sesi` (terpasang sesudah login sebelumnya, hanya
dihapus logout/sesi berakhir) menyembunyikan bar/kutipan/
kartu `opacity:0` selagi cek sesi, sementara timeline
animasi tetap jalan sejak cat pertama karena kelas
`anim-masuk-jalan` ada di markup; timer <head> 0,8 detik
melepas penanda TANPA memutar ulang, dan timer inline bawah
0,8 detik yang dulu bertugas memutar ulang kalah balapan
(kelas sudah lepas saat ia memeriksa, cabang putar ulangnya
mati); boot juga hanya memutar ulang bila penanda masih ada
saat cek sesi menjawab, jadi cek sesi lambat (HP/Termux/
tunnel) = animasi habis di balik penyembunyian, form tampil
diam. (2) app.js lambat termuat / tab dipulihkan bfcache:
animasi markup selesai sebelum pengguna melihat, pageshow
hanya memutar ulang bila penanda masih ada. (3) Urutan
terlalu lambat mulai: isian baru mulai tampil +-2 detik,
kilau pertama 3,1 detik, amplitudo kecil di HP.
Perbaikan tanpa timer/failsafe/gerbang baru, boot
disederhanakan:
- **CSS**: selama `html.sesi-mungkin-aktif`, seluruh
  timeline animasi auth dibekukan di titik awal
  (`animation-play-state:paused`; kelas dipasang <head>
  sebelum CSS, beku sebelum cat pertama). Penanda lepas
  (cek sesi belum login / batas 0,8 detik existing) =
  urutan masuk bermain penuh dari awal di depan mata.
  Refresh sesi aktif tetap langsung aplikasi tanpa kedip
  form dan tanpa overlay. Urutan dimulai lebih awal dan
  amplitudo dinaikkan (bar 0 dtk, kartu 0,3, kutipan PASTI
  0,55 kabur 10px jadi jelas, logo pop 0,85 lalu napas loop
  logo asli tanpa bentuk tambahan, isian/tombol bergiliran
  1,55-2,03, kaki 2,45 selesai +-3,3 dtk, kilau tombol loop
  mulai 2,4 dtk, partikel lebih besar/terang); isian tetap
  bisa diklik/diketik selama animasi.
- **app.js**: boot memastikan belum login memutar ulang
  urutan masuk (`putarUlangAnimasiLoginBootV212`) kecuali
  pengguna sudah mengetik/fokus selagi cek sesi lambat —
  cek sesi lambat/gagal tetap form usable, tidak memudar di
  tengah ketikan.
- **index.html**: timer inline bawah 0,8 detik duplikat yang
  kalah balapan dihapus; bfcache pageshow memutar ulang
  urutan masuk setiap form login yang tampil (Back/Forward),
  sisa overlay tetap dibuang.
Keputusan Fayhsa utuh: buka page belum login langsung form
beranimasi seperti preview tanpa loading awal dan tanpa
transisi selamat datang; loading minimum 3,4 dtk hanya
sesudah Masuk/ganti password eksplisit lalu aplikasi;
gedung cinematic pan MIGRASI, kutipan PASTI utuh, form
NIP/password asli, versi di kaki kartu; skeleton menu +
spesimen TTD utuh; fitur/role/API/skema/data tidak berubah.
prefers-reduced-motion tetap mematikan animasi (persis
preview). Batas jujur: belum tercek di HP Fayhsa; campuran
versi lama utuh/instance lama tetap hanya sembuh dengan
pull folder yang dijalankan + restart + tutup tab lama.
`APP_VERSION` v2.11 -> v2.12 satu sumber. Tanpa Playwright,
tanpa dependensi baru.
- Uji: `node tools/test-v212.mjs` (urutan render terparse
  dari CSS: delay/durasi/urutan/total 3-4 dtk + loop logo/
  kilau/partikel; vm boot putar ulang vs sudah mengetik,
  bfcache, overlay sesudah Masuk sekali lalu dibuang,
  server sandbox versi/login/sesi/logout). Hasil persis di
  laporan paket; regresi v211/v210/v205/v202/v203 + kunci
  test lama disesuaikan.

## Definisi v2.13 — Beranda: Dua Tabel Berpaginasi 10 Baris (APP_VERSION v2.13)
Fayhsa 19 Des 2026 sesudah v2.12: section Beranda "Litmas
mendekati tenggat" dan "Jadwal hari ini" panjang sampai bawah.
Keduanya kini TABEL 10 baris per halaman, paginasi masing-masing
independen (state `DASH_PAGER.tenggat`/`jadwal` terpisah; tombol
Sebelumnya/Berikutnya + "Menampilkan X–Y dari N" + "Hal a / b";
ganti halaman hanya menggambar ulang section itu, tanpa muat
ulang data dan tanpa menyentuh section lain). Data segar
(renderDashboard) mereset kedua halaman ke 1; halaman dijepit
bila data menyusut. Keadaan kosong tetap emptyState existing
tanpa tabel/pager; total <= 10 tanpa pager. Kolom tenggat:
Klien (+no permintaan +badge kategori) | Jenis Litmas
(+status • pemohon) | Tenggat | Sisa (badge existing). Kolom
jadwal: Jadwal (+keterangan) | Klien | Status (badge Turunan +
tombol Hadir/Tidak Hadir existing + badge status). Data, urutan,
dan saring peran persis existing; satu-satunya ubahan server:
`LIMIT 10` lama pada query litmasTenggat dilepas (WHERE/urutan/
scope sama) supaya pager bisa jalan dan badge judul = total
sebenarnya (sebelumnya terpotong diam-diam di 10). HP: teks
tabel membungkus (`overflow-wrap:anywhere`), pager membungkus,
tidak melebar keluar kartu. `APP_VERSION` v2.12 -> v2.13 satu
sumber. Tanpa Playwright, tanpa dependensi baru, tanpa skema.
Tambahan Fayhsa 19 Des 2026 (paket sama): animasi login dibuat
PERSIS file preview kirimannya (`index__12.html`) — timeline +
amplitudo preview dipulihkan dari perlambatan/pembesaran
v2.02-v2.12 (bar .05, kartu 1,05/.4 miring 30px/.965/4deg,
kutipan blur 7px, logo pop .85/.75, isian 1,36-1,72, catatan
1,86, kaki 1,96 selesai 2,61 dtk, partikel ukuran preview,
bar memuat tombol saat Memeriksa) — dengan koreksinya: pan
gedung TETAP CEPAT 14-32 dtk satu arah kecepatan v2.02
(`jarak/(lebar layar x 0,032)` dijepit 14-32; keputusan Fayhsa
19 Des 2026, TIDAK ikut melambat ke 26-60 dtk file preview),
tanpa transisi selamat
datang (overlay masuk preview tidak dipasang), logo asli tanpa
cincin/bentuk tambahan lalu napas di-loop sesudah pop, kilau
tombol terakhir di-loop mulai 2,1 dtk. Kontrol sapuan/badge
preview tidak dipasang. Aturan boot v2.10-v2.12 tetap: tanpa
loading awal, timeline beku selama penanda sesi, putar ulang
boot/bfcache kecuali sudah mengetik, overlay hanya sesudah
Masuk eksplisit. Ganti password anak form 6/7 meneruskan
langkah preview (1,8/1,88 dtk).
- Uji: `node tools/test-v213.mjs` (vm helper paginasi data
  sintetis 25/23 baris: 10 per halaman, independen, jepit,
  kosong, <=10 tanpa pager, urutan + aksi existing utuh;
  statis versi/definisi/query server/CSS + timeline login
  persis preview + tiga koreksi). Hasil persis di laporan
  paket; regresi relevan + kunci APP_VERSION test lama
  disesuaikan. Batas jujur: belum tercek visual di HP Fayhsa.

## Definisi v2.14 — Animasi Login Terlihat Saat Halaman Benar-Benar Terlihat + Kilau Tombol Loop Jelas (APP_VERSION v2.14)
Fayhsa 19 Des 2026 sesudah v2.13: animasi login belum
kelihatan dan animasi tombol belum loop. Perbandingan baris
demi baris CSS/JS login v2.13 vs preview `index__12.html`:
timeline masuk repo sudah persis preview (bar .05, kartu
1,05/.4, logo pop .85/.75 lalu napas loop, isian 1,36-1,72,
catatan 1,86, kaki 1,96 selesai 2,61 detik, kelas
`anim-masuk-jalan` ada di markup, selektor cocok DOM, CSS
valid) — bukan CSS yang kurang. Akar di perangkat nyata:
(1) urutan masuk jalan sejak cat pertama, padahal halaman
hampir selalu dimuat selagi pengguna masih di aplikasi lain
(Termux sesudah restart/pull, tab lama, layar terkunci),
jadi 2,6 detik urutan selesai sebelum halaman terlihat;
putar ulang yang ada hanya boot (sesudah cek sesi) dan
bfcache. (2) Putar ulang boot v2.12 menahan diri bila isian
terisi — di HP isian NIP/password terisi autofill begitu
halaman dibuka, jadi putar ulang hampir tidak pernah jalan.
(3) Kilau tombol memang `infinite`, tetapi siklus lama
3,4 detik: sapuan redup (alpha .35, ease-in-out) hanya
+-1,3 detik lalu jeda gelap +-1,8 detik — di HP terasa
tidak loop. Perbaikan tanpa timer/failsafe/gerbang baru,
tanpa loading awal, form tidak pernah disembunyikan, isian
bisa diklik selama animasi, reduced-motion tetap mematikan:
- **index.html** (skrip inline bawah existing): ketikan asli
  di isian login ditandai `beforeinput`/`keydown`
  (`__monalisaLoginDiketikV214`; autofill tidak menandainya);
  `visibilitychange` kembali terlihat sesudah tersembunyi
  >=0,5 detik (termasuk halaman dimuat di latar) memutar
  ulang urutan masuk bila form login yang tampil dan belum
  mengetik asli/fokus. Di dalam aplikasi/ganti password
  diam (penjaga `tampilkanLogin` existing).
- **app.js**: putar ulang boot hanya ditahan ketikan asli/
  fokus, bukan isi autofill. `APP_VERSION` v2.13 -> v2.14.
- **style.css**: kilau tombol siklus 2,2 detik mulai 2,1
  detik (sapuan 1,1 detik persis durasi preview + jeda
  1,1 detik), gradien lebih terang putih .55 + emas .7,
  tetap loop tanpa henti; timeline/amplitudo preview,
  pan gedung cepat 14-32 detik, kutipan PASTI, logo asli
  loop, tanpa transisi selamat datang — semua utuh.
Batas jujur: bila "Hapus animasi"/penghemat baterai HP
menyalakan prefers-reduced-motion, animasi memang mati
(persis preview) — cek visual Fayhsa menyertakan itu.
Tanpa Playwright, tanpa dependensi baru, fitur lain tidak
disentuh.
- Uji: `node tools/test-v214.mjs` (statis timeline/kilau
  terparse + vm skrip inline: kembali-terlihat memutar
  ulang, ketikan asli/fokus/aplikasi tampil menahan,
  autofill boot tetap memutar ulang; tanpa timer/gerbang
  baru). Hasil persis di laporan paket; regresi
  v213/v212/v211/v210/v205 + kunci versi test lama
  disesuaikan (semantik autofill test-v212 diperbarui).

## Definisi v2.15 — Animasi Login Variatif (APP_VERSION v2.15)
Fayhsa 19 Des 2026 menyetujui preview animasi login variatif
(`preview-login-monalisa-variatif/index.html`) untuk dipasang ke
aplikasi. Terpasang persis isinya, disesuaikan ke form asli:
gembok password hidup (lengkung tergambar saat masuk, membuka
miring -19deg saat fokus, -32deg + emas saat mata menampilkan
isi, mengintip sesekali saat diam, lubang membesar saat terisi,
badan berdenyut tiap ketikan, bergetar merah saat submit
kosong/gagal, mengunci rapat selama tombol Memeriksa/loading
sesudah Masuk); kunci emas tombol Masuk (masuk berputar,
bergoyang sesekali loop, berputar membuka kunci saat memuat;
kilau tetap loop jelas siklus 2,2 dtk mulai 2,1 dtk v2.14,
panah bernapas, ripple klik); kunci kecil Lupa password
berputar hover/fokus + garis emas; mata berkedip sesekali,
pupil melirik, emas + balik saat isi tampil; ikon orang NIP
kepala mengangguk fokus/ketik + mengintip saat diam, centang
emas tergambar di kanan kolom begitu NIP >= 4 karakter;
perisai keamanan di catatan bawah form (teks resmi tidak
diubah) centang tergambar berulang halus; bintang kecil
berkilau + titik berdenyut di eyebrow (isi kutipan PASTI
utuh); toggle tema sinar matahari berputar pelan mode gelap,
bulan bergoyang mode terang, ikon berputar sekali saat diklik;
urutan masuk variatif antar elemen (bar dari kiri, toggle
berputar masuk, eyebrow mekar, kutipan miring kabur->jelas,
kartu perspektif, logo pop lalu melayang loop, judul geser,
label dari kiri/field dari kanan/tombol memantul, catatan +
kaki menyusul), aurora + sapuan cahaya + partikel miring
halus, tilt kaca tipis desktop. Submit kosong kini ditahan di
tampilan (penanda merah + goyang + fokus, tanpa kirim, isi
tidak dihapus); login gagal gembok bergetar merah; selama
Memeriksa ikon tombol tidak hilang (teks span diganti, bukan
innerHTML). Shell ganti password disapu ikon/animasi yang sama.
Aturan Fayhsa utuh: logo M segi enam asli TANPA chip/cincin/
bentuk tambahan (chip lama dihapus) melayang loop, kutipan
PASTI utuh, pan gedung cinematic MIGRASI tepi kiri -> ujung
kanan tulisan -> kembali TETAP CEPAT 14-32 dtk satu arah
(bukan 26-60 preview), cahaya ikut toggle gelap blue-hour/
terang siang, TANPA transisi/overlay Selamat datang, TANPA
loading awal (buka page langsung form beranimasi; loading
hanya sesudah Masuk/ganti password eksplisit; refresh sesi
aktif langsung aplikasi tanpa kedip form/overlay), penjaga
boot v2.09-v2.14 utuh (overlay asing dibuang, timeline beku
selama penanda sesi, putar ulang kembali terlihat >=0,5 dtk
bila belum mengetik asli, autofill tidak menahan putar ulang),
form NIP/password + mata + Lupa password berfungsi, perilaku
login asli tidak berubah, versi v2.15 di kaki kartu login,
prefers-reduced-motion mematikan animasi, ringan
transform/opacity saja, HP tidak overflow, tanpa
library/CDN baru, tanpa ubah server/API/skema/data/peran.
`APP_VERSION` v2.14 -> v2.15 satu sumber di `public/app.js`.
Tanpa Playwright.
- Uji: `node tools/test-v215.mjs` (statis markup/CSS/JS +
  vm pasangAnimasiLoginV215/togglePw/login kosong-gagal-memuat
  + penjaga boot/kilau/pan/kutipan/reduced-motion). Hasil
  persis di laporan paket; regresi v214/v213/v212/v211/v210/
  v205 + kunci versi/timeline test lama disesuaikan. Batas
  jujur: belum tercek visual di HP Fayhsa.

## Definisi v2.16 — Penyembuh Tampilan Login Variatif (APP_VERSION v2.16)
Screenshot HP Fayhsa 19 Des 2026 sesudah pull v2.15: kaki
kartu tertulis v2.15 tetapi tampilan login belum berubah
seperti preview variatif yang disetujui — ikon orang NIP +
gembok password masih lama statis, tombol "Masuk Aplikasi"
hanya panah lama tanpa kunci emas, "Lupa password?" tanpa
kunci kecil, logo M masih di dalam chip/kotak membulat,
isian autofill kuning. Fayhsa bertanya apa ada overlay
login form lain. Diagnosis dari kode nyata: TIDAK ada form
login duplikat/overlay form lain di markup/app.js dan
app.js tidak pernah me-render ulang form login — satu-
satunya form adalah #formLogin di index.html (shell kedua
ganti password). Markup v2.15 di repo memang memuat ikon
baru dan logo tanpa chip. Nomor versi kaki kartu dicetak
server dari APP_VERSION app.js di disk, jadi hanya
membuktikan app.js baru; index.html/style.css yang
ter-render bisa tetap lama (pull tidak utuh di perangkat /
campuran cache), persis gejala screenshot. Dua cacat nyata
di kode v2.15 ikut ditemukan: (1) centang emas NIP kalah
specificity .auth-v8 .field>svg (0,2,1) atas .cek-nip
(0,2,0) sehingga left/opacity/transform-nya tertimpa;
(2) belum ada aturan autofill, jadi isian terisi otomatis
kuning bawaan browser.
Perbaikan v2.16: app.js memeriksa DOM login yang benar-
benar ter-render saat boot (pastikanLoginVariatifV216,
sebelum pasangAnimasiLoginV215) dan menaikkan markup lama
di tempat — kunci emas tombol + span teks + panah, kunci
kecil Lupa password, ikon orang berkepala + centang NIP +
id field, gembok ber-bagian + pupil mata (login + ganti
password), perisai catatan, titik/bintang eyebrow,
aurora/sapu panggung, logo dilepas dari chip pembungkus
lama + kelas logo-asli; markup yang sudah baru tidak
diubah, penyembuh idempoten dan kegagalannya tidak
mengganggu login. Bila style.css ter-render belum memuat
penanda ikon-kunci + autofill (CSS lama), CSS kritis
disuntik sekali (ukuran/warna ikon, logo tanpa chip,
centang kanan, autofill anti-kuning, loop kunci/logo/
gembok/mata/bintang, reduced-motion mati). style.css
sendiri diperbaiki: autofill mengikuti kartu kaca dua
tema (bayangan inset, teks tema, caret emas), selector
centang .field>svg.cek-nip menang specificity, pop fokus
tidak menimpa centang, logo eksplisit tanpa latar/
bingkai/bentuk tambahan. Server memperingatkan di log
start bila index.html/style.css di disk masih versi lama
(pull tampilan tidak utuh) — hanya log server, tanpa teks
internal ke pengguna selain nomor versi login. Aturan
Fayhsa utuh: tanpa loading awal (loading hanya sesudah
Masuk eksplisit +-3,4 dtk), tanpa transisi selamat
datang, logo M asli tanpa chip/cincin/bentuk tambahan
melayang loop, kilau tombol Masuk loop siklus 2,2 dtk,
pan gedung cepat 14-32 dtk mulai kata MIGRASI, kutipan
PASTI utuh, form NIP/password asli, penjaga boot
v2.09-v2.14 utuh (overlay asing dibuang, putar ulang saat
kembali terlihat, autofill tidak menahan animasi),
prefers-reduced-motion dihormati, isian bisa diklik
selama animasi, login + ganti password disapu sama,
tanpa library/CDN/dependensi baru, tanpa ubah API/skema/
data/peran. `APP_VERSION` v2.15 -> v2.16 satu sumber di
`public/app.js`. Tanpa Playwright.
- Uji: `node tools/test-v216.mjs` (markup ter-render
  terparse: form tunggal, ikon baru di dalam form yang
  tampil, logo tanpa chip; vm penyembuh melawan DOM
  markup lama + markup baru + idempoten; autofill/
  specificity/kilau/pan/reduced-motion/penjaga boot).
  Hasil persis di laporan paket; regresi v215/v214/v213/
  v205 + kunci versi test lama disesuaikan. Batas jujur:
  belum tercek visual di HP Fayhsa; bila pull di perangkat
  tetap tidak utuh, penyembuh menaikkan tampilan dari
  app.js baru tetapi pull utuh + restart + hard refresh
  tetap jalan bersihnya.

## Definisi v2.17 — Tombol Masuk Tidak Memanjang (APP_VERSION v2.17)
- Diagnosis screenshot Fayhsa 19 Des 2026 (tombol Masuk
  Aplikasi memanjang ke bawah saat klik/login gagal, area
  biru besar di bawah password sesudah error, tampilan
  belum sesuai preview variatif): ripple klik v2.15 adalah
  span sebesar +-2,2x lebar tombol. Pada CSS utuh ia
  absolut, tetapi pada campuran CSS lama (style.css belum
  memuat aturan .ripple, CSS kritis penyembuh v2.16 pun
  belum memuatnya) span itu jadi item flex statis di dalam
  tombol flex sehingga tingginya menentukan tinggi tombol.
  Tinggi tombol juga belum dikunci, jadi anak apa pun yang
  membesar ikut memanjangkan tombol.
- Perbaikan berlapis, login + ganti password disapu sama:
  (1) .auth-v8 .primary tinggi dikunci 50px
  (height=min-height=max-height, flex:none, anak flex:none,
  teks nowrap, gradasi persis preview #1B4A80);
  (2) ripple dibuat dengan gaya inline absolut +
  pointer-events none (di luar alur layout apa pun versi
  CSS ter-render), ripple lama dibuang sebelum yang baru,
  semua ripple dibuang saat login/ganti password selesai
  (berhasil/gagal/kosong) dan sisa ripple dibuang
  penyembuh saat boot; (3) CSS kritis penyembuh dilengkapi
  layout tombol tetap + ripple absolut + memuat + salah +
  ikon field/mata, dan penanda CSS-baru kini juga menuntut
  .ripple + max-height 50px (style v2.16 tetap dapat CSS
  kritis); penyembuh membangun ulang tombol yang ikon/
  teks/panahnya belum lengkap; (4) ganti password kini
  sama seperti login: tombol memuat nonaktif + teks
  Menyimpan, gembok mengunci, kosong/tidak sama/gagal =
  penanda salah + goyang kartu, teks dipulihkan di finally;
  tilt kaca kedua kartu; selector animasi masuk tombol
  ganti password diperbaiki (.auth-v8#changePwView, dulu
  keturunan yang tidak pernah cocok).
- Samakan persis preview (Fayhsa 19 Des 2026, animasi
  belum sama contoh): blok CSS final v2.17 menegaskan
  deklarasi preview apa adanya untuk login + ganti
  password (filter gedung gelap, malam, toggle, kutipan,
  kartu/hover, pemisah, lupa button, field/fokus/mata,
  tombol hover -2px/active .985, versi, urutan masuk
  lengkap termasuk panggung memudar 1,1 dtk dan naikHalus
  16px dengan delay persis, aurora/sapu/partikel 14 titik
  persis markup preview, HP partikel ke-10+ disembunyikan),
  pan gedung persis mode Cepat preview (tahan 1,8 dtk,
  durasi jarak/(lebar*0,045) dijepit 14-20 dtk, napas zoom
  0,02), mata password fokus kembali ke isian, goyang
  melepas tilt dulu, NIP inputmode numeric + form
  novalidate. Elemen khusus preview (badge PREVIEW,
  kontrol sapuan, label shot, progres, toast contoh)
  tetap tidak dipasang.
- Aturan Fayhsa utuh: logo asli tanpa chip/cincin/bentuk
  tambahan melayang loop, kutipan PASTI utuh, pan gedung
  cepat 14-32 dtk satu arah, tanpa loading awal, tanpa
  transisi selamat datang, loading hanya sesudah Masuk/
  ganti password eksplisit, kilau tombol loop 2,2 dtk,
  animasi variatif v2.15, penjaga boot v2.09-v2.14 utuh,
  prefers-reduced-motion dihormati, isian bisa diklik
  selama animasi, tanpa library/CDN/dependensi baru,
  tanpa ubah API/skema/data/peran. `APP_VERSION` v2.16 ->
  v2.17 satu sumber di `public/app.js`. Tanpa Playwright.
- Uji: `node tools/test-v217.mjs` (tinggi tetap + ripple
  inline/kritis + vm penyembuh CSS lama & baru + sweep
  ganti password + aturan paten) + regresi v216/v215/
  v214/v213/v205 + server salinan uji start + login gagal
  API. Hasil persis di laporan paket. Batas jujur: belum
  tercek visual di HP Fayhsa; ceknya kaki kartu v2.17,
  klik Masuk dengan password salah = tombol tetap 50px,
  tidak ada area biru memanjang sesudah error.

## Definisi v2.18
- Canvas spesimen tanda tangan Profil Saya susah dipakai di
  HP sentuh: halaman/modal ikut scroll saat jari menggambar
  (laporan Fayhsa 19 Des 2026). Akar: touch-action:none
  sejak v2.08 hanya ada di style.css — campuran CSS lama/
  cache (pelajaran v2.16) membuat browser mengambil alih
  geseran jari jadi scroll dan pointercancel memutus
  goresan; tidak ada pengaman touch preventDefault, modal
  tanpa overscroll-behavior, scroll modal tidak dikunci.
- Perbaikan berlapis, tidak tergantung versi CSS ter-render:
  pembungkus .spesimen-wrap + canvas membawa style inline
  touch-action:none + overscroll-behavior:none (+ user-
  select/touch-callout none) dan JS menegaskannya lagi saat
  canvas dipasang; touchstart/touchmove/gesturestart
  preventDefault {passive:false}; pointerdown/move/up/
  cancel {passive:false} + preventDefault + setPointerCapture/
  releasePointerCapture; satu pointer aktif (jari kedua tidak
  melompatkan garis); titik coalesced untuk goresan mulus;
  koordinat dari getBoundingClientRect tiap event (benar
  walau ter-scroll/zoom) dijepit ke kotak canvas; scroll
  modal dikunci selama satu goresan (kelas
  spesimen-menggambar + overflowY hidden inline) lalu posisi
  scroll dipulihkan; .modal overscroll-behavior:contain,
  .modal-root none, contextmenu canvas dicegah.
- Sapuan pola sama: seret crop foto profil (.crop-lingkaran)
  mendapat inline touch-action/overscroll + JS yang sama +
  touch preventDefault passive:false. Canvas lain bukan
  permukaan gambar (grafik, partikel pointer-events:none)
  dan canvas per sidang TPP sudah dihapus v2.08 — tidak ada
  pintu baru.
- Aturan spesimen tidak berubah: PNG transparan per user,
  hanya pemilik simpan/ganti/hapus/lihat (gerbang server
  /api/profil/spesimen-ttd), audit tanpa isi gambar,
  tertempel di dokumen seperti sebelumnya. Tanpa ubah
  API/skema/data/peran/dependensi. `APP_VERSION` v2.17 ->
  v2.18 satu sumber di `public/app.js`. Tanpa Playwright.
- Uji: `node tools/test-v218.mjs` (touch-action inline/CSS/
  JS, preventDefault passive:false, pointer capture, kunci
  scroll + overscroll, koordinat rect, sapuan crop, fitur
  spesimen utuh, simulasi handler canvas di vm) + regresi
  v217/v216/v215/v205. Hasil persis di laporan paket. Batas
  jujur: belum tercek sentuh fisik di HP Fayhsa; ceknya kaki
  kartu v2.18, gambar TTD pakai jari di Profil Saya =
  halaman/modal diam, goresan mengikuti jari sampai lepas.

## Definisi v2.19
- Agenda & Pengingat menampilkan "Menunggu Upload Laporan
  Bertandatangan" untuk sidang data lalu (screenshot Fayhsa
  19 Des 2026 18:01-18:03 WIB: Sidang TPP-2026-11-19-85,
  17 peserta, "Tanpa klien terkait", status Lewat) padahal di
  Tugas Saya tidak muncul dan detail Sidang TPP tidak punya
  pintu upload — pengingat yang tidak bisa diselesaikan di
  mana pun. Akar: MENUNGGU_FINALISASI_SQL menghitung peserta
  diputuskan yang finalisasinya belum SELESAI tanpa syarat
  tugas tertaut; dipakai Agenda (item level sidang, klien null)
  dan hitungan Beranda.
- Satu definisi menunggu finalisasi per peserta
  (menungguFinalisasiPesertaSQL) untuk Agenda + Beranda:
  peserta diputuskan, finalisasi belum SELESAI, DAN Litmas-nya
  punya tugas_pk tertaut (episode aktif, helper
  litmasPunyaTugasSQL). Historis pasif tanpa tugas tertaut
  dianggap selesai turunan: tidak masuk Agenda, tidak dihitung
  Beranda. Tanpa ubah/hapus data massal, tanpa pintu upload
  baru di Sidang TPP, gerbang finalisasi existing tidak diubah.
- Item Agenda finalisasi per peserta/klien dalam scope
  pengguna (scopeMenungguFinalisasiV219): nama klien tampil,
  judul menyebut sidang + penyelesaiannya di Tugas Saya. PK
  hanya peserta yang tugasnya milik dia (klik ke Tugas Saya,
  pintu Pengiriman Srikandi sebenarnya); peran non-PK sesuai
  scope existing (Kasi/Kasubsi per kategori, Kepala/Admin TU
  semua), klik ke detail Sidang TPP baca-saja, judul menyebut
  PK pemilik tugas. Filter PK Agenda menyaring pemilik tugas.
  Batas Agenda 30 hari lalu untuk item ini dihapus supaya
  pekerjaan bertugas belum selesai tidak hilang selagi Beranda
  masih menghitungnya.
- Beranda: hitungan per peserta/laporan (nama field
  sidangMenungguFinalisasi dipertahankan), label "Laporan
  menunggu pengiriman Srikandi"; kartu PK tombolnya ke Tugas
  Saya, kartu pejabat tetap Buka Sidang. Sapuan: definisi lama
  hanya dipakai Agenda + Beranda; Monitoring tahap FINALISASI
  sudah khusus alur bertugas terdaftar, tidak berubah.
  `APP_VERSION` v2.18 -> v2.19 satu sumber di `public/app.js`.
  Tanpa Playwright, tanpa skema/dependensi baru.
- Uji: `node tools/test-v219.mjs` (historis pasif tanpa tugas
  tidak masuk Agenda/hitungan, peserta bertugas muncul per
  klien + hitungan naik, finalisasi SELESAI menghilangkan
  item, scope PK lain tidak melihat caseload PK pemilik,
  klik PK/pejabat) + regresi v218/v217/v189. Hasil persis di
  laporan paket. Batas jujur: belum tercek visual di HP
  Fayhsa; ceknya kaki kartu v2.19, Agenda tidak lagi
  menampilkan sidang data lalu tanpa tugas, peserta bertugas
  tetap muncul dan klik PK ke Tugas Saya.

- Bagian status turunan + crop foto klien (paket v2.19 yang sama):
- Laporan Fayhsa 19 Des 2026: Profil Klien 360 Riwayat
  Kedudukan Hukum menampilkan "Pembimbingan — PB — Pembebasan
  Bersyarat" badge "Berjalan" padahal hasil Sidang TPP peserta
  itu Ditolak. Kata Fayhsa: kalau hasil sidang ditolak,
  pembimbingannya bukan berjalan tapi tidak aktif; kalau Litmas
  disetujui tapi baru Litmas saja dan belum didaftarkan sebagai
  klien pembimbingan, statusnya belum aktif. Tambahannya:
  "berlaku ke semua".
- Akar: (1) badge kedudukan di app.js jatuh ke "Berjalan" untuk
  setiap kedudukan berstatus tersimpan Aktif milik klien yang
  keaktifannya bukan aktif; (2) turunan server tidak membaca
  keputusan Sidang TPP sama sekali — noreg lama berkode
  PB/CB/CMB + kedudukan episode Aktif bertanggal membuat klien
  Aktif Bimbingan walau usulan terkait Ditolak; (3) Monitoring
  melabeli layanan pembimbingan Aktif "Berjalan" tanpa cek
  penolakan/registrasi.
- Aturan turunan satu sumber server
  (episodeDitolakV219SQL/episodePembimbinganSahSQL, cermin JS
  episodeDitolakV219/labelKedudukanPembimbinganV219; app.js
  hanya menampilkan label server): berlaku SEMUA klien/episode
  (data baru maupun historis/impor), semua program
  pembimbingan, Anak dan Dewasa, semua peran yang melihat,
  semua tahun — tanpa pengecualian per menu/peran/tahun,
  tanpa ubah/hapus data historis massal (murni turunan).
  Terkait = peserta Sidang TPP klien yang sama berprogram sama
  (jenis_usulan/jenis Litmas = program kedudukan) atau tertaut
  alur episode yang sama; keputusan izin/pencabutan berjenis
  lain tidak menyentuh pembimbingan berjalan. Ditolak terkait
  = episode tidak Berjalan, tidak Aktif Bimbingan, tidak
  pernah-dibimbing (sendirian), badge "Tidak Aktif", status
  klien Belum Aktif Bimbingan (atau Bebas Murni/Berakhir bila
  ekspirasi lewat menurut aturan existing). Litmas disetujui
  (anev Layak/Sidang TPP Disetujui) tanpa registrasi
  pembimbingan ber-SK reintegrasi/penetapan hakim = Belum Aktif
  Bimbingan, badge kedudukan "Belum Aktif". Klien terdaftar sah
  (noreg lama berkode pembimbingan data lama, atau registrasi
  SELESAI berdasar hukum tertaut kedudukan) yang masa
  bimbingannya belum berakhir tetap Aktif Bimbingan/Berjalan —
  tanpa penolakan terkait tidak ada yang berubah. Penolakan
  hanya menonaktifkan episode terkait: Disetujui terkait
  sesudah penolakan atau registrasi pembimbingan sah
  ber-SK/penetapan sesudah penolakan (dasar hukum tertaut
  kedudukan episode itu) menghidupkan episode lagi, episode
  baru sah sesudah penolakan lama bisa aktif lagi;
  residivis/arsip/Bebas Murni turunan existing tidak rusak
  (episode ditolak bukan "aktif lagi" residivis ganda).
- Sapuan satu sumber: Profil Klien 360 (badge status, Riwayat
  Kedudukan Hukum, Orientasi/Kartu + Periode/Program hanya
  Aktif), Daftar Klien + filter/badge, Beranda hitungan,
  Monitoring (status layanan Tidak Aktif/Belum Aktif) +
  Laporan & Statistik, Agenda & Pengingat (wajib lapor turunan
  tidak lahir dari pembimbingan ditolak/belum terdaftar),
  picker konteks terdaftar_pembimbingan (pembimbingan/
  pengawasan/izin/bimker hanya Aktif), Data Perlu Perbaikan
  arsip Berakhir, Alih PK/Akhiri Pembimbingan + gerbang server
  lain (klienAktifSQL/klienKeaktifan/partisi/tambahKeaktifan
  yang sama), cek nama lama. Riwayat historis tetap terbaca,
  tidak dilabeli Berjalan/Aktif bila ditolak/belum terdaftar.
- Tambahan Fayhsa paket yang sama: "unggah foto klien bisa
  diatur seperti foto profil crop geser zoom". Editor crop
  foto profil v1.65 digeneralisasi jadi satu komponen
  bukaEditorCropFoto ber-target (profil/klien) — semua pintu
  unggah foto klien (satu-satunya pintu avatar: Profil Klien
  360; wizard registrasi tidak punya unggah foto klien;
  dokumen "Foto Klien (3 posisi)" di tab Dokumen tetap berkas
  dokumen utuh, bukan avatar) lewat editor yang sama: geser
  jari+mouse+panah, zoom slider, pratinjau lingkaran, hasil
  persegi 512×512 ke endpoint existing /api/klien/:id/foto
  (tersimpan terklasifikasi uploads/klien/<id>/, nama generik,
  nama file mentah tidak tampil), batal/X/Escape tidak
  menimpa foto lama, seret tidak menggeser modal (touch-action
  none inline + preventDefault passive:false + gesturestart +
  kunci scroll modal selama seretan, pola v2.18), zoom tidak
  memicu zoom halaman. Hak existing utuh: PK hanya klien
  caseload/tugasnya, Bagian Registrasi/Admin TU, Kepala hanya
  melihat — ditegakkan server, ganti/hapus mengikuti hak yang
  sama; avatar tampil konsisten Profil 360/daftar.
- `APP_VERSION` v2.18 -> v2.19 satu sumber di `public/app.js`;
  kunci versi test lama disesuaikan. Tanpa Playwright, tanpa
  skema/dependensi baru. Uji: `node tools/test-v219-status-crop.mjs`
  (fixture anonim lintas program PB/CB/CMB + Anak/Dewasa:
  ditolak+kedudukan impor, disetujui belum registrasi,
  terdaftar sah aktif, episode baru sesudah penolakan,
  berakhir/Bebas Murni; picker/agenda wajib lapor/gerbang
  server; editor crop foto klien satu komponen + hak server
  tidak berubah + batal tidak menimpa) + regresi v218/v205/
  v200. Hasil persis di laporan
  paket. Batas jujur: belum tercek visual di HP Fayhsa;
  ceknya kaki kartu v2.19, Profil 360 kasus ditolak tidak
  Berjalan, Litmas disetujui belum terdaftar = Belum Aktif
  Bimbingan, klien aktif sah tetap Aktif Bimbingan.

## Definisi v2.20

Permintaan Fayhsa 19 Des 2026 23:42 WIB: "Alur proses bisnis
di user pk dihilangkan aja dari dashboard".

- Seksi yang dihilangkan persis kartu Beranda "Alur Proses
  Bisnis — Pipeline Monitoring" (chip "Usulan Masuk → Alur
  Selesai", sembilan tahap pipeline dari `/api/monitoring`,
  v1.61) di `renderDashboard` `public/app.js`. Kartu itu tidak
  punya klik/drill-down/listener sendiri.
- Definisi PK = definisi dashboard existing (v1.20):
  `isPK = ME.peran === 'PK'`. Kepala/Kasi/Kasubsi/Admin TU
  adalah nilai peran tersendiri sehingga tetap melihat kartu
  persis seperti sebelumnya (data, hitungan, tampilan);
  PK ber-fungsi tambahan (Operator TPP/Registrasi) tetap
  dashboard PK — sama seperti cakupan "beban kasus Anda" dan
  kartu perhatian existing yang juga memakai definisi ini.
- Untuk PK kartu tidak dirender sama sekali (bukan
  disembunyikan): tidak ada label/chip/legend tahapnya di
  Beranda PK, tidak ada lubang/kartu kosong, siluet pipeline
  di skeleton Beranda juga tidak tampil untuk PK, dan
  Beranda PK tidak lagi memuat `/api/monitoring` (di Beranda
  data itu hanya untuk kartu tersebut). Bagian Beranda PK
  lain utuh: kartu statistik, rincian Litmas, peta,
  perhatian saya, perbaikan, fungsi, grafik keaktifan/program,
  Litmas mendekati tenggat (paginasi), Jadwal hari ini,
  Agenda minggu ini, akhir bimbingan.
- API/hitungan bersama tidak diubah: `/api/monitoring` dan
  menu Monitoring (Pipeline Alur Litmas + grafik) tetap persis
  untuk semua peran termasuk PK; saringan caseload PK di
  server tidak dilonggarkan. Tanpa skema/dependensi baru.
- `APP_VERSION` v2.19 -> v2.20 satu sumber di `public/app.js`;
  kunci versi test lama disesuaikan. Tanpa Playwright. Uji:
  `node tools/test-v220.mjs` (render Beranda PK vs
  pejabat/Admin, skeleton, bagian lain tetap ada, Monitoring
  utuh) + regresi v219/v219-status-crop/v218/v205. Hasil
  persis di laporan paket. Batas jujur: belum tercek visual
  di HP Fayhsa; ceknya kaki kartu v2.20, login PK dashboard
  tanpa Alur Proses Bisnis dan bagian lain rapi, login
  pejabat/Admin kartu tetap tampil.


## Definisi v2.21

Permintaan Fayhsa 19 Des 2026: "Fungsi saya juga ilangin aja
dari dashboard pk".

- Seksi yang dihilangkan persis kartu Beranda "Fungsi saya"
  (chip fungsi yang dipegang user, keterangan "Hak fungsi
  digabung dengan hak peran.", tombol Kelola Fungsi Tugas
  khusus Admin TU; v1.10) dari `dashboardFungsiHTML()` di
  `public/app.js`, pola sama v2.20.
- Definisi PK sama v2.20: peran persis `ME.peran === 'PK'`
  (definisi dashboard existing). PK ber-fungsi tambahan
  (Operator TPP/Registrasi dll.) tetap dashboard PK dan
  kartunya tidak tampil; Kepala/Kasi/Kasubsi/Admin TU/
  Registrasi/Operator ber-peran non-PK tetap melihat kartu
  itu persis seperti sebelumnya (chip + keterangan sama).
- Untuk PK kartu tidak dirender sama sekali (bukan
  disembunyikan CSS): tidak ada label/chip/keterangan fungsi
  di Beranda PK, tidak ada lubang/kartu kosong, skeleton
  Beranda tidak memuat siluet kartu fungsi (sebelumnya pun
  tidak ada siluet khusus fungsi; skeleton PK tetap tanpa
  pipeline v2.20). Bagian Beranda PK lain utuh.
- Hanya tampilan Beranda: `FUNGSI_SAYA` tetap dimuat dari
  `/api/fungsi/saya` (hak fungsi PK tetap berlaku di menu
  lain), API/skema/hak akses/menu Fungsi Tugas + Atur Fungsi
  tidak diubah. Tanpa dependensi baru.
- `APP_VERSION` v2.20 -> v2.21 satu sumber di `public/app.js`;
  kunci versi test lama disesuaikan. Tanpa Playwright. Uji:
  `node tools/test-v221.mjs` (render Beranda PK ber-fungsi vs
  pejabat/Admin ber-fungsi, skeleton, bagian lain tetap ada,
  hak fungsi tetap terbaca) + regresi v220/v219/v218/v205.
  Hasil persis di laporan paket. Batas jujur: belum tercek
  visual di HP Fayhsa; ceknya kaki kartu v2.21, login PK
  dashboard tanpa Fungsi saya dan tanpa Alur Proses Bisnis,
  login pejabat/Admin kartu Fungsi saya tetap tampil.

## Definisi v2.22

Permintaan Fayhsa 19 Des 2026 23:58 WIB: "Tiap awal tahun nomor
urut klien dimulai dari satu ya, terus nanti nomornya harus urut
berdasarkan tipe klien".

- Nomor register klien tetap format resmi
  `NNNN/KODE/BULAN_ROMAWI/TAHUN` (DW Dewasa, AN Anak, AB Anak
  terbukti <12 tahun — aturan kode existing tidak berubah), tetapi
  urutannya kini PER TIPE klien: DW, AN, dan AB masing-masing urut
  sendiri-sendiri dan tiap tipe mulai dari 1 tiap awal tahun
  registrasi. Contoh: Dewasa pertama 2027 = `0001/DW/I/2027`,
  Anak pertama 2027 = `0001/AN/I/2027`, Dewasa kedua =
  `0002/DW/...`, Anak kedua = `0002/AN/...`. Ini menggantikan
  urutan satu gabungan semua kategori v1.36. Bulan Romawi + tahun
  mengikuti tanggal registrasi bisnis existing per pintu
  (tgl_daftar wizard/buat klien/ganti klien; Terapkan perbaikan
  tanggal bisnis barisnya), bukan tanggal impor; reset saat tahun
  registrasi berganti.
- Satu penerbit `terbitkanNomorRegisterResmi` untuk semua pintu
  yang menerbitkan nomor resmi: wizard Registrasi, buat klien
  baru, dan ganti klien lewat `buatKlienInternal`; Terapkan Data
  Perlu Perbaikan (klien/Litmas/Sidang TPP) langsung ke generator
  yang sama. Tidak ada pintu yang menghitung urutan sendiri.
  Impor CSV tetap jalurnya: nomor dari file dihormati, baris tanpa
  nomor tetap REG- dan tidak membakar urutan resmi. Nomor kiriman
  petugas/manual tetap dihormati apa adanya.
- Penghitung atomik per (tahun, kode) — upsert satu pernyataan
  dalam transaksi penyimpanan, sinkron tanpa await, dua registrasi
  bersamaan tipe+tahun sama tidak bisa berbagi urutan; gagal
  simpan tidak membakar urutan. Generator melanjutkan sesudah
  nomor resmi terbesar TIPE SAMA tahun sama yang sudah tercatat
  (no_registrasi/no_register_lama, termasuk manual/impor/
  terarsip) supaya nomor tipe itu tidak diterbitkan ulang; nomor
  tipe lain tidak menaikkan urutan tipe ini.
- Migrasi DB lama `migrateV222`: tabel penghitung gabungan lama
  (satu baris per tahun) dibangun ulang menjadi per (tahun, kode),
  dibenihi nomor resmi terbesar per tipe+tahun yang sudah
  tercatat. Nomor yang sudah terbit/data historis TIDAK diubah
  massal dan tidak diterbitkan ulang; lantai gabungan lama tidak
  diterapkan ke semua tipe (tipe pertama tahun baru tetap mulai
  0001). Idempoten (bentuk baru tidak disentuh), aman DB fresh
  maupun DB lama; nomor Litmas/sprint/buku registrasi tidak
  berubah (urutan gabungan nomor permintaan Litmas tetap).
- Tampilan nomor format sama di semua permukaan (nomor tampil
  existing); tidak ada teks aturan urutan gabungan untuk nomor
  klien yang tersisa di AGENTS/tampilan.
- `APP_VERSION` v2.21 -> v2.22 satu sumber di `public/app.js`;
  kunci versi test lama disesuaikan, ekspektasi urutan test v1.36
  disesuaikan ke per tipe. Tanpa Playwright. Uji:
  `node tools/test-v222.mjs` (DW/AN/AB pertama tahun baru sama-sama
  0001, kedua masing-masing 0002, reset tahun berikutnya, bulan
  Romawi, format, konkurensi campuran DW+AN, manual/historis tidak
  menaikkan tipe lain + tidak berubah, wizard+ganti klien generator
  sama, upgrade penghitung gabungan lama + restart idempoten)
  + regresi v221/v220/v219/v205. Hasil persis di laporan paket.
  Batas jujur: belum tercek visual di HP Fayhsa; ceknya kaki kartu
  v2.22, registrasi Dewasa + Anak awal tahun berikutnya
  masing-masing mulai 0001 sesuai tipenya.

## Definisi v2.23

Permintaan Fayhsa 20 Des 2026: "Jadwal wajib lapor kalo jatuhnya
hari libur sabtu minggu dan libur nasional atau cuti bersama di
geser ke hari berikutnya ya".

- Jadwal wajib lapor TURUNAN bulanan berjangkar `tgl_mulai` yang
  tanggal aslinya jatuh Sabtu/Minggu/libur nasional/cuti bersama
  digeser MAJU ke hari kerja berikutnya, berantai (mis. Sabtu
  15 Agu 2026 -> Minggu -> Senin 17 Agu libur nasional -> Selasa
  18 Agu; Kamis 24 Des 2026 cuti bersama -> Jumat Natal ->
  akhir pekan -> Senin 28 Des). Satu sumber: helper hari kerja
  existing `adalahHariKerja` + tabel SKB
  `hari-libur-skb-2026-2027.json` (v1.16, cuti bersama =
  non-kerja; tahun di luar tabel hanya melewati Sabtu/Minggu) —
  tidak ada daftar libur kedua. Arahnya berlawanan dengan
  pengingat H-7 pengakhiran yang dimajukan ke hari kerja
  sebelumnya (tidak berubah); deadline Litmas tidak berubah.
- Satu definisi kejadian `kejadianTurunanWajlap` untuk semua
  permukaan yang menurunkan jadwal wajib lapor: Agenda &
  Pengingat, Beranda/Jadwal hari ini + hitungannya,
  Pembimbingan (`/api/jadwal-semua`), Profil 360, wajib lapor
  berikutnya/modal tambah jadwal, Kartu Pembimbingan +
  Orientasi cetak. Rentang tanggal menilai tanggal sesudah
  geser; keterangan/judul menyebut tanggal asli yang digeser.
- Identitas kejadian tetap bulan tanggal ASLI berjangkar walau
  geseran menyeberang bulan (Minggu 31 Mei 2026 -> Senin 1 Jun
  libur Pancasila -> Selasa 2 Jun): dedupe manual/catatan dan
  belum-tercatat memakai bulan asli, hasil tercatat tertaut
  tanggal asli (`tanggal_wajib_lapor_turunan`), dan jangkar
  bulan berikutnya tidak ikut bergeser (30 Jun tetap kejadian
  Juni tersendiri). Kiriman hasil boleh tanggal jadwal sesudah
  geser atau tanggal asli; server menormalkan tautannya.
- Tanggal yang sudah tercatat (hasil Hadir/Tidak Hadir, jadwal
  manual) tidak diubah dan tidak digeser mundur/maju oleh
  aturan ini; kartu cetak menampilkan tanggal aktual tercatat
  apa adanya. Jadwal manual Terjadwal dobel pada bulan/tanggal
  kejadian turunan tetap ditolak berarahan catat hasil, dengan
  tanggal jadwal sesudah geser pada pesannya.
- Batas akhir masa: kejadian bertanggal asli sesudah
  `tgl_akhir` tidak lahir (aturan lama); bila tanggal asli
  masih dalam masa tetapi hari kerja berikutnya baru jatuh
  sesudah `tgl_akhir`, kejadian itu tidak dijadwalkan — tidak
  ada wajib lapor sesudah masa bimbingan berakhir dan tidak
  dimundurkan melawan aturan geser ke berikutnya. Tanpa
  migrasi/skema baru; data historis tidak diubah massal.
- `APP_VERSION` v2.22 -> v2.23 satu sumber di `public/app.js`;
  kunci versi test lama disesuaikan. Tanpa Playwright. Uji:
  `node tools/test-v223.mjs` (Sabtu/Minggu/libur nasional/cuti
  bersama/berantai, hari kerja biasa tidak geser, lintas bulan
  + dedupe/tercatat, batas tgl_akhir, permukaan
  Agenda/Beranda/Pembimbingan/Profil/kartu-orientasi, tercatat
  tidak berubah, H-7 + deadline Litmas tidak berubah) + regresi
  v222/v221/v220/v205. Hasil persis di laporan paket. Batas
  jujur: belum tercek visual di HP Fayhsa; ceknya kaki kartu
  v2.23, klien berjangkar tanggal libur tampil di hari kerja
  berikutnya di Agenda/Beranda/Profil 360/Kartu dengan catatan
  tanggal aslinya.

## Definisi v2.24

Permintaan Fayhsa 20 Des 2026 00:20 WIB: "terkait wajib lapor,
jadwal wajib lapor berikutnya berdasarkan wajib lapor terakhir
ya, kalo gada data wajib lapor terakhir ya dibuat berdasarkan
tanggal register klien itu, terus bisa dibuatkan fitur reminder
ke nomor hp klien untuk wajib lapor, kalo nomornya belum ada
lanjut isi nomor hp klien tsb ke pk, atau kasih pilihan untuk
di kirimkan ke penjamin, sesuaikan kalimat reminder untuk ke
klien dan penjamin ya".

- Dasar rantai jadwal wajib lapor turunan berubah dari jangkar
  tunggal `tgl_mulai` (v2.23) menjadi berjenjang: (1) ada
  kehadiran wajib lapor tercatat (jadwal Wajib Lapor status
  Hadir) → berikutnya = Hadir terakhir + 1 bulan dan bulan
  sesudahnya berantai dari tanggal itu; (2) belum ada Hadir →
  berjangkar tanggal register bisnis klien berpresisi hari
  (definisi v1.96: `tgl_daftar` → `tgl_terima` → registrasi
  `tgl_diterima` terawal → Litmas masuk terawal → Pendampingan
  terawal; bulan/tahun nomor register saja tidak cukup jadi
  jangkar hari, tanggal impor/`created_at` tidak pernah
  dipakai); (3) register pun kosong → jangkar lama `tgl_mulai`.
  Kejadian sebelum `tgl_mulai` tidak dilahirkan. Geser hari
  libur v2.23 (Sabtu/Minggu/libur nasional/cuti bersama →
  hari kerja berikutnya berantai, satu tabel SKB), identitas
  bulan tanggal asli, dedupe manual/catatan, tautan hasil, dan
  batas `tgl_akhir` (geseran melewati akhir masa = tidak
  dijadwalkan) berlaku persis seperti v2.23 untuk rantai baru
  ini. Tercatat/manual tidak diubah massal.
- Satu definisi kejadian `kejadianTurunanWajlap` + dasar
  `dasarWajlapKlien`/`dasarWajlapMassal` untuk semua permukaan:
  Agenda & Pengingat (judul menyebut dasar), Beranda/Jadwal
  hari ini + hitungannya, Pembimbingan (`/api/jadwal-semua`),
  Profil 360, wajib lapor berikutnya/modal tambah jadwal,
  Kartu Pembimbingan + Orientasi cetak (teks dasar sama).
  Berikutnya dasar tercatat yang sudah lewat dan belum
  tertutup manual/catatan tetap jatuh tempo (pengingat
  menyebut sudah lewat), tidak dilompati ke bulan sesudahnya;
  dasar register/mulai berikutnya = kejadian pertama mulai
  hari ini yang belum tertutup. Tidak Hadir tidak menutup
  kejadian (laporan belum terjadi), sama dengan dedupe Agenda.
- Pengingat WhatsApp wajib lapor: satu pintu aksi di Profil
  360 tab Jadwal & Bimbingan (tempat jadwal berikutnya +
  nomor HP/penjamin klien ini; Agenda/Pembimbingan tetap
  daftar tanpa tombol dobel). Pilihan penerima nomor HP klien
  atau penjamin aktif; kalimat berbeda penerima — ke klien
  menyapa klien, ke penjamin menyapa penjamin + menyebut
  klien yang dijamin + meminta mengingatkan/mendampingi;
  keduanya memuat nama klien, tanggal wajib lapor berikutnya
  (+ catatan geseran bila digeser, kalimat sudah-lewat bila
  lewat), tempat Bapas dari config instansi, dan nama PK
  penanggung jawab. Kirim lewat fungsi + log Fonnte existing
  server-side (jenis log `WAJIB_LAPOR`, migrasi `migrateV224`
  membangun ulang `pengingat_log` + kolom `klien_id`, baris
  lama utuh, idempoten); token tetap tersamar hanya Admin TU,
  WA penunjukan PK tidak berubah. Gagal/belum aktif dilaporkan
  jujur (`ok:false` + status/alasan), tidak pura-pura
  terkirim; tercatat di log pengingat + aktivitas klien +
  audit tanpa nomor HP, dan nomor klien/penjamin tidak
  disimpan di log (kirim ulang dari Profil 360, bukan daftar
  log Admin/Registrasi).
- Nomor HP klien kosong: form isi nomor di modal pengingat
  yang sama, tersimpan lewat `PUT /api/klien/:id/no-hp`
  existing (nomor lama jadi riwayat, nomor baru aktif), lalu
  pengingat langsung dikirim. Penjamin belum ada/nomornya
  kosong: keadaan jujur + arahan pintu penjamin existing
  (tambah/ubah penjamin Bagian Registrasi di seksi Penjamin
  Profil 360; tombolnya tampil hanya untuk yang berwenang),
  nomor tidak dikarang dan hak penjamin tidak dilonggarkan.
- Hak akses server sama pola update nomor HP existing: hanya
  PK penanggung jawab pembimbingan klien Aktif Bimbingan ini
  atau Bagian Registrasi/Admin TU yang bisa kirim pengingat/
  isi nomor; Kepala baca-saja (403), PK lain 403, klien belum/
  tidak lagi Aktif Bimbingan 409.
- Tambahan Fayhsa 20 Des 2026 00:29 WIB: nomor HP penjamin
  harus kelihatan di profil klien. Ringkasan Profil 360, seksi
  Penjamin (kolom "No HP Penjamin"), dan cetak laporan kini
  membaca satu sumber penjamin aktif (`penjaminProfilDari`:
  penjamin aktif menang atas tertaut Litmas lama; data
  sebagian Litmas hanya cadangan bila belum ada penjamin
  aktif). Nomor kosong tampil jujur "Belum ada nomor" + jalan
  isi lewat Ubah Penjamin existing untuk Bagian
  Registrasi/Admin TU, selain itu arahan meminta Bagian
  Registrasi; nomor tidak dikarang. Hak baca tidak berubah:
  saringan profil server existing (PK caseload sendiri +
  pejabat berwenang melihat, PK lain 403).
- Tambahan Fayhsa 20 Des 2026 00:30 WIB: "ringkasan profil
  klien dibagusin user friendly section warna ikon" + "yang
  rapih ya". Tab Ringkasan Profil 360 menjadi section kartu
  sejajar (Identitas navy, Penjamin emas, Perkara violet,
  Program & Pembimbingan hijau, Tahapan Pidana biru) dengan
  ikon inline SVG existing/baru sekeluarga, aksen tipis +
  chip ikon lembut, spacing konsisten (gap/padding 16, HP
  12 satu kolom), teks tidak sesak, gelap/terang memakai
  token tema + aksen gelap per section, cetak tetap terang.
  Hanya presentasi: data/API, status turunan + label
  Aktif/Belum Aktif Bimbingan, dan hak akses tidak berubah;
  Program/Periode hanya Aktif Bimbingan, section tahap yang
  tidak berlaku tidak dirender; tanpa library/CDN baru, tanpa
  nama file mentah.
- Tambahan Fayhsa 20 Des 2026 00:35 WIB: "cetak laporan
  klien foto ikut dicetak". Cetak Laporan Klien (Profil 360),
  Kartu Pembimbingan, Dokumen Orientasi, Catatan Hasil
  Bimbingan, dan Laporan Hasil Kunjungan Rumah kini
  menyertakan foto klien proporsional (96-104px, object-fit
  cover, bingkai emas) di kop/identitas; belum ada foto =
  placeholder inisial + "Belum ada foto", tidak dikarang,
  nama file mentah tidak tampil, cetak selalu terang dan
  blok identitas tidak terpotong halaman. Kartu/Orientasi
  server menempelkan foto data URL (mime gambar saja, jalur
  uploads aman existing) supaya tampil juga sesudah unduh.
  Surat resmi (pemanggilan/izin/BAP/penghentian) tetap tanpa
  foto. Hak akses cetak existing tidak berubah (PK caseload
  sendiri, Kepala baca-saja, PK lain 403).
- `APP_VERSION` v2.23 -> v2.24 satu sumber di `public/app.js`;
  kunci versi test lama disesuaikan. Tanpa Playwright. Uji:
  `node tools/test-v224.mjs` (berikutnya dari Hadir terakhir
  +1 bulan, fallback tanggal register lalu tgl_mulai, geser
  libur tetap, batas tgl_akhir, permukaan
  Agenda/Beranda/Pembimbingan/Profil/kartu konsisten,
  pengingat ke klien + penjamin kalimat beda mock Fonnte,
  nomor kosong → isi → kirim, penjamin kosong jujur, gagal
  kirim jujur, PK lain/Kepala ditolak, audit/log tanpa nomor,
  nomor penjamin tampil untuk yang berhak + kosong jujur +
  foto cetak ada/placeholder/layout utuh +
  PK lain 403, Ringkasan section/ikon/aksen + tahap tidak
  berlaku tidak tampil + gelap/terang/HP markup, migrasi log
  lama) + regresi v223/v222/v221/v220/v205. Hasil
  persis di laporan paket. Batas jujur: belum tercek visual di
  HP Fayhsa dan belum kirim WA asli; ceknya kaki kartu v2.24,
  Profil 360 tab Jadwal klien Aktif Bimbingan → Kirim
  Pengingat Wajib Lapor, tab Ringkasan section rapih +
  nomor HP penjamin, gelap/terang dan HP/desktop.

## Definisi v2.25

Permintaan Fayhsa: isian nomor HP langsung format sesuai
saat paste dari WhatsApp dll.

- Format kanonis satu bentuk tersimpan: `62xxxxxxxxxx`
  digit saja, awalan 62, digit berikutnya 8, total 10-15
  digit (bentuk existing `users.no_telp` + target Fonnte).
  `klien.no_hp` dan `penjamin.no_telp` yang dulu mentah
  kini disatukan ke kanonis saat disimpan. Satu helper
  `normalisasiNoTelp` (`lib/fonnte.js`) diperluas +
  cermin persis `normalisasiNoTelpV225` di `public/app.js`:
  menerima +62 812-3456-7890, 62812..., 0812 3456 7890,
  0812-3456-7890, (+62) 812..., +62 (812)..., spasi/titik/
  strip/kurung, awalan 62 tanpa +, 0 di depan, dan tautan
  `wa.me/62812...` termasuk `https://wa.me/...` dengan
  query (segmen nomor saja yang diambil, sisa tautan
  dibuang). Teks yang bukan nomor utuh (kalimat berisi
  nomor, alamat) tidak ditebak.
- Browser: SATU handler delegasi global paste+input+blur
  untuk input bertanda `data-no-hp`; nilai langsung
  kanonis bila utuh nomor valid, tidak valid dibiarkan
  apa adanya. Permukaan: Profil Saya `mProfilNoTelp`,
  Perbarui Nomor HP klien `hpBaruKlien`, pengingat wajib
  lapor `wajlapHpKlien`, Admin Fonnte `afUjiNomor`,
  Manajemen User `uNoTelp`, Wizard Registrasi `wHp`, form
  penjamin `penjaminFormHTML` (`wPjTelp` + `mPjTelp`),
  Data Perlu Perbaikan `pf_no_hp` (tipe tel), kontak
  anggota kelompok `mAngKontak` (hanya bila utuh nomor
  valid; alamat/teks lain utuh).
- Pengaman server simpan kanonis (valid -> kanonis, tidak
  valid tidak dikarang): `buatKlienInternal` (nomor klien
  + penjamin kiriman), Ubah Data identitas, PUT
  `/klien/:id/no-hp` (fallback validasi lama 8-15 angka
  untuk nomor di luar pola seluler; nomor sama beda format
  = tidak berubah, riwayat utuh), tambah/ubah penjamin
  lewat `bersihkanPayloadPenjamin`, penjamin kiriman
  Litmas, Profil Saya (pra-regex lama dilepas agar wa.me
  diterima, penolakan nomor tidak valid tetap), Manajemen
  User, uji Fonnte, pengingat wajib lapor (target
  kanonis dari nomor tersimpan format apa pun), Data
  Perlu Perbaikan (edit baris + terapkan), kontak anggota
  kelompok. Riwayat nomor lama tampil utuh; nomor sama
  beda format tidak lahir sebagai riwayat duplikat.
- Batas: nomor tidak valid (mis. telepon kantor 021...)
  tidak dikarang — Profil/User/uji Fonnte tetap menolak,
  klien/penjamin simpan apa adanya. Data lama tidak
  diubah massal (hanya dirapikan saat disimpan ulang
  lewat jalur di atas), impor CSV tidak diubah, hak akses
  tidak dilonggarkan, tanpa dependensi baru.
- `APP_VERSION` v2.24 -> v2.25 satu sumber di
  `public/app.js`; kunci versi test lama disesuaikan.
  Tanpa Playwright. Uji: `node tools/test-v225.mjs`
  (varian paste client+server, permukaan lengkap, simpan
  kanonis tiap jalur, tidak valid tidak dikarang, hak
  akses, Fonnte mock tanpa WA asli) + regresi v224+v205.
  Hasil persis di laporan paket. Batas jujur: belum
  tercek visual di HP Fayhsa dan belum kirim WA asli;
  ceknya kaki kartu v2.25, paste tautan wa.me/+62
  berformat di Profil Saya + Wizard + penjamin langsung
  jadi 62..., nomor 021... tetap apa adanya/ditolak
  sesuai jalurnya.

## Definisi v2.26

Permintaan Fayhsa 20 Des 2026: landing page ELBAR
(elbar.my.id) menampilkan grafik angka layanan dinamis
dari data agregat Monalisa di PC.

- Endpoint baru `GET /api/publik/statistik`: satu-satunya
  endpoint data tanpa login. HANYA angka total agregat —
  klien (total, berjalan, Aktif Bimbingan, Belum Aktif
  Bimbingan, Berakhir, sub Bebas Murni, Litmas saja),
  layanan berjalan per jenis (Litmas, Pendampingan,
  Pembimbingan, Kerja Sosial, After Care, Pengawasan),
  Litmas berjalan + total/selesai tahun berjalan, dan
  cap waktu. Tanpa nama, NIP, nomor register, alamat,
  atau data pribadi apa pun.
- Definisi hitung existing yang sama: partisi
  `ringkasPartisi(barisPartisiKlien)` global seperti
  Beranda, `litmasJalan` Beranda, status Litmas turunan
  v1.77 + tahun Litmas existing, dan
  `layananTerpantauMonitoring` global (status Berjalan/
  Menunggu pelaksanaan) seperti Monitoring. Tidak ada
  definisi hitung baru.
- CORS hanya origin `elbar.my.id` dan `www.elbar.my.id`
  (http/https), cache publik 60 detik. Hak akses semua
  endpoint lain tidak berubah; tidak ada dependensi baru,
  tidak ada perubahan skema/data.
- `APP_VERSION` v2.25 -> v2.26; kunci versi test lama
  disesuaikan. Tanpa Playwright. Uji:
  `node tools/test-v226.mjs` + regresi v225. Batas
  jujur: belum tercek di PC/landing page Fayhsa; ceknya
  kaki kartu v2.26 lalu buka
  `https://monalisa.elbar.my.id/api/publik/statistik`
  tanpa login — harus JSON angka saja, dan grafik
  landing page membaca angka yang sama dengan Beranda.

## Definisi v2.27

Perbaikan statistik publik sesudah live di PC Fayhsa
20 Des 2026: endpoint menjawab angka klien benar
(total 9749, Aktif 1827, Belum Aktif 1452, Berakhir
4180, Bebas Murni 1016, Litmas tahun ini 828/selesai
710) tetapi `layanan_berjalan` keenamnya 0 dan landing
page pratinjau muse.ai menampilkan "Data layanan
sedang tidak tersedia".

- Penyebab nol layanan: v2.26 mengambil ringkasan
  `layananTerpantauMonitoring`, yang menurut definisi
  Monitoring v1.56 hanya menghitung episode bertugas
  nyata non-historis (kedudukan `legacy_json`/
  `no_register_lama` tersaring, wajib `tugas_pk`
  tertaut). Data historis impor hampir semua tanpa
  tugas tertaut, jadi 0 — benar untuk Monitoring,
  menyesatkan untuk grafik publik. Bukan bug query.
  `litmas.berjalan` 0 juga definisi Beranda: Litmas
  pasif pra-2027 dianggap selesai turunan, belum ada
  episode bertugas berjalan.
- `layanan_berjalan` kini layanan aktif turunan dari
  catatan layanannya: Pembimbingan = Aktif Bimbingan
  partisi Beranda, Litmas = `litmasJalan` Beranda,
  Pendampingan = hasil belum terisi, Pengawasan =
  status Aktif + 5 langkah belum semua Selesai, Kerja
  Sosial = jam selesai < total jam, After Care =
  tanggal akhir belum lewat; klien arsip Berakhir
  tidak dihitung. Tanpa ubah data/definisi permukaan
  lain.
- CORS endpoint ini dibuka origin mana pun (`*`)
  khusus endpoint agregat publik tanpa login ini,
  agar landing page elbar.my.id dan link pratinjau
  muse.ai sama-sama bisa membaca. Endpoint lain
  tetap butuh login, tanpa CORS longgar.
- `APP_VERSION` v2.26 -> v2.27; kunci versi test lama
  disesuaikan. Tanpa Playwright, tanpa dependensi/
  skema baru. Uji: `node tools/test-v227.mjs` +
  regresi v226. Cek sesudah pull+restart: kaki kartu
  v2.27, grafik landing page terisi (Pembimbingan =
  Aktif Bimbingan), Litmas berjalan bisa tetap 0
  sampai ada episode bertugas berjalan.

## Definisi v2.28 — Laporan Harian publik di landing page ELBAR (20 Des 2026)
- Fayhsa meminta laporan seperti LAPORAN HARIAN BAPAS
  WhatsApp dibuatkan di landing page ELBAR, dinamis dari
  Monalisa. Dipakai endpoint existing
  `GET /api/publik/statistik` (satu alamat untuk landing
  page), ditambah field `laporan_harian`; field lama
  tidak berubah. HANYA angka agregat — nama pengakhiran
  di laporan WA TIDAK tampil publik, cukup jumlahnya;
  tanpa nama klien/PK/NIP/register apa pun.
- Isi: tanggal hari ini + jam data Asia/Jakarta; klien
  aktif Dewasa/Anak per tindak pidana
  (Terorisme/Narkotika/Korupsi/Umum-lainnya dari nama
  tindak pidana/perkara utama) + Laki-laki/Perempuan +
  total; Litmas akumulasi tahun berjalan per jenis
  Dewasa (PB, CB, CMB, Perawatan, Awal, Asimilasi Kerja
  Sosial, Pindah Lapas, Perubahan Pidana, CMK, Remisi,
  Grasi, Bimbingan Lanjutan, Pindah Bimbingan) dan Anak
  (PN, Diversi, PB, CB, CMB, Awal, Pindah Lapas,
  Perubahan Pidana, CMK, Perawatan, Saksi, <12 Tahun)
  permintaan/penyelesaian + total + tertunda; harian
  hari ini: wajib lapor, pendampingan Anak per tahap +
  berhasil diversi per tingkat, pengakhiran, penerimaan,
  pengawasan, pelanggaran syarat umum/khusus, pengajuan
  izin keluar negeri, Sidang TPP (Dewasa/Anak).
- Definisi: klien aktif = Aktif Bimbingan partisi
  existing (terdekat format laporan harian; total bisa
  beda dari hitungan manual WA 1.552 vs endpoint 1.827
  pada 20 Des 2026 karena turunan Monalisa memasukkan
  episode historis sah terdaftar berjalan — tidak
  dipaksa sama). Litmas = kohort tahun bisnis berjalan,
  penyelesaian = status turunan Selesai kohort itu,
  tertunda = selisihnya. Pemetaan kode jenis existing
  (termasuk kode lama berimbuhan .D/.An): Asimilasi/
  ASS/pihak-3 -> Asimilasi Kerja Sosial, Mutasi ->
  Pindah Lapas, PINDAH -> Pindah Bimbingan, BIMB/
  Pembimbingan -> Bimbingan Lanjutan, SIDANG/
  Peradilan Anak -> PN, SAKSI_KORBAN -> Saksi,
  ANAK_DI_BAWAH_12/12TH -> <12 Tahun; Remisi belum ada
  kode jenisnya di data, tampil 0. Jenis tak terpetakan
  tetap masuk total permintaan/penyelesaian.
- Harian dari tanggal bisnis catatan existing (bukan
  impor/created_at): wajib lapor = jadwal Hadir hari
  ini; pendampingan = tgl_pendampingan (cadangan
  tgl_registrasi), tahap dari jenis, berhasil diversi =
  jenis diversi + hasil memuat "berhasil"; pengakhiran
  = tgl_pengakhiran; penerimaan = tgl_daftar (cadangan
  tgl_terima); pengawasan = ada langkah bertanggal hari
  ini; pelanggaran = tanggal hari ini, syarat umum
  eksplisit/tindak pidana baru, syarat khusus eksplisit
  (tak terklasifikasi tidak dihitung keduanya); izin =
  LUAR_NEGERI tgl_permohonan; Sidang TPP = peserta
  sidang bertanggal hari ini. Yang belum bersumber
  tampil 0 apa adanya.
- Field `infografis` persis gambar Laporan Harian
  Fayhsa 20 Des 2026: pegawai total/pejabat struktural
  (Kepala/Kasi/Kasubsi)/JFT (PK/jabatan fungsional)/JFU
  (sisanya) dari user aktif; Pembimbingan harian
  Anak/Dewasa (Penerimaan, Bimbingan = catatan
  bimbingan hari ini, Bimbingan Online = jadwal
  berketerangan online/daring hari ini, Pelimpahan =
  surat penghadapan/pelimpahan hari ini, Pengakhiran,
  Bimbingan Lanjut = After Care mulai hari ini);
  Pengawasan Anak/Dewasa; Pendampingan Dewasa/Anak per
  Kepolisian/Kejaksaan/Pengadilan; Data Klien Anak
  aktif per kedudukan (Diversi, Latihan Kerja,
  Penetapan Anak <12th, CB, PB, CMB, Pidana Bersyarat,
  AKOT) dan Dewasa (Pidana Bersyarat, Asimilasi, CMB,
  CB, PB, Kerja Sosial, Pindah Bimbingan) dari
  kedudukan aktif terbaru per klien Aktif Bimbingan;
  Anggaran alokasi/penyerapan dari config-instansi
  lokal (`anggaran_alokasi`/`anggaran_penyerapan`,
  bawaan 0 — belum ada sumbernya di Monalisa, Admin
  mengisi file config, angka gambar tidak di-hardcode);
  Litmas Anak/Dewasa termasuk Assessment (ASESMEN).
- CORS `*` khusus endpoint publik ini saja; endpoint
  lain tetap 401. `APP_VERSION` v2.27 -> v2.28; kunci
  versi test lama disesuaikan. Tanpa Playwright, tanpa
  dependensi/skema baru. Uji: `node tools/test-v228.mjs`
  + regresi v227. Cek sesudah pull+restart: kaki kartu
  v2.28, landing page menampilkan Laporan Harian dengan
  angka hari ini.

## Definisi v2.29 — Upgrade animasi login premium (20 Des 2026)

- Fayhsa: "login form animasi di upgrade kali ya" lalu
  memilih "Upgrade langsung yang paling bagus menurutmu"
  (tanpa preview dulu atas pilihannya sendiri).
- Blok CSS final v2.29 di style.css menang atas lapisan
  v2.15/v2.17, login + ganti password sama: urutan masuk
  dipercepat (kartu 0,12 dtk, logo 0,3 dtk, field bergilir
  0,74-0,98 dtk, kaki 1,1 dtk — form penuh terlihat
  < 1,2 dtk, sebelumnya ~2,9 dtk); cahaya hidup ber-loop
  ringan (napas matahari/lampu, aurora 13/16 dtk, sapuan
  9 dtk, partikel existing, kilau tepi emas kartu
  berdenyut, logo asli berpendar + melayang, garis kutipan
  berpendar, gradien tombol mengalir 7 dtk, ikon field
  menyala emas saat fokus tanpa field bergeser).
- Tombol Masuk tidak berubah ukuran/posisi saat hover/
  klik/loading: transform hover/active v2.17 dicabut,
  tinggi tetap dikunci 50px, aturan sama di CSS kritis
  penyembuh app.js untuk campuran cache lama.
- Paten login/loading utuh: tanpa loading awal/gerbang
  animasi, form tampil + bisa dipakai sejak cat pertama
  (input tidak menunggu animasi), satu salinan form,
  logo asli tanpa chip/cincin, foto gedung + pan cepat
  existing, kutipan PASTI utuh, kilau tombol loop 2,2 dtk
  (mulai 1,25 dtk), autofill tidak kuning dua tema,
  gelap/terang benar, prefers-reduced-motion mematikan
  semua animasi baru, loading hanya sesudah Masuk
  eksplisit, autentikasi/RBAC/session tidak disentuh.
- `APP_VERSION` v2.28 -> v2.29; kunci versi test lama
  disesuaikan. Tanpa Playwright, tanpa dependensi/skema
  baru, tanpa aset biner baru. Uji: `node
  tools/test-v229.mjs` + regresi v228. Cek sesudah
  pull+restart+hard refresh: kaki kartu v2.29, form
  langsung bisa diketik, animasi masuk selesai < 1,2 dtk,
  tombol diam saat hover/klik, cahaya/logo hidup.

## Definisi v2.30 — Email otomatis Resend domain elbar.my.id (20 Des 2026)

- Fayhsa: Monalisa kirim email otomatis pakai domainnya
  `elbar.my.id`, jalur Resend, "Buatkan paket email
  Monalisanya sekarang".
- Modul baru `lib/email-resend.js` (fetch bawaan Node, tanpa
  dependensi baru, timeout 15 dtk, tidak pernah melempar):
  POST `https://api.resend.com/emails` Bearer API key;
  mock khusus uji `RESEND_MOCK_MODE` + tangkapan
  `RESEND_MOCK_CAPTURE_FILE` (API key tidak ikut ditulis).
- Pengaturan hanya Admin TU (kartu Email Otomatis di menu
  Admin Fonnte; Kepala/peran lain 403 di semua API
  `/api/admin-email*`): API key server-side tabel pengaturan
  kunci `resend_api_key`, tampil tersamar `••••` + maks 4
  karakter terakhir, tidak pernah utuh di UI/log/audit
  (respons layanan diredaksi sebelum dipotong/disimpan);
  alamat pengirim bawaan `monalisa@elbar.my.id`, nama
  pengirim bawaan Monalisa Bapas Jakarta Barat, saklar
  aktif/nonaktif (bawaan aktif sesudah API key diisi);
  tombol Kirim Email Uji ke alamat isian, hasil jujur;
  log `email_log` (jenis/tujuan/subjek/status/alasan).
- Pemakaian pertama: penunjukan/alih PK — email mendampingi
  WhatsApp di titik pemicu yang sama sesudah tautan sprint
  final (kirimPengingatPenunjukanSegar), ringkasan tugas
  (nomor permintaan, register klien, nama klien, jenis
  Litmas, asal surat, tenggat) + tautan sprint bila ada;
  tanpa alamat/telp penjamin, agama, perkara, pidana;
  tidak ke klien/penjamin. Tujuan email umum PK, cadangan
  email Google. Dedupe penunjukan awal per tugas+PK.
- Tanpa API key / saklar mati / PK tanpa email: DILEWATI
  tercatat, penunjukan + WhatsApp tetap sukses; kegagalan
  Resend GAGAL tercatat, tidak menggagalkan alur utama.
- `APP_VERSION` v2.29 -> v2.30; kunci versi test lama
  disesuaikan. Tanpa Playwright, tanpa dependensi baru;
  tabel baru `email_log` dibuat idempoten saat start.
  Uji: `node tools/test-v230.mjs` (Resend mock lokal, tanpa
  email asli) + regresi penunjukan. Cek sesudah pull+
  restart: kaki kartu v2.30, Admin TU isi API key Resend
  (domain elbar.my.id terverifikasi di Resend dulu) di kartu
  Email Otomatis, Kirim Email Uji sampai, lalu penunjukan PK
  berikutnya menerima WhatsApp + email.

## Definisi v2.31 — Kritik & Saran dari para user (20 Des 2026)

- Fayhsa minta fitur kritik dan saran dari para user, model
  disetujui: menu Kritik & Saran semua peran, lampiran
  screenshot, status + tanggapan, pengelolaan Admin TU.
  Koreksi notifikasi Fayhsa: Admin TIDAK menerima email
  maupun WhatsApp untuk masukan baru; hanya pengirim yang
  menerima email + WhatsApp saat status berubah/ada tanggapan;
  Admin hanya melihat masukan di aplikasi, dengan lencana
  jumlah status Baru di menu Kelola Kritik & Saran.
- Form: kategori (Tampilan, Kecepatan, Fitur, Data, Lainnya),
  menu terkait (daftar menu Monalisa), isi 5–2000 karakter,
  pilihan anonim, lampiran 1–3 gambar JPG/PNG/WebP maks
  5 MB/berkas (tanda awal berkas diperiksa, pratinjau + hapus
  pilihan sebelum kirim, kompres browser maks sisi 1600px,
  pengingat jangan lampirkan data klien). Berkas di
  `uploads/kritik-saran/<id>/` nama aman; nama asli tidak
  disimpan/ditampilkan (label Lampiran N + pratinjau modal).
- Masukan Saya: status Baru/Dibaca/Ditindaklanjuti/Selesai +
  tanggapan pengelola + lampiran sendiri; tidak ada endpoint
  edit/hapus untuk pengirim. Anonim: `pengirim_nama/peran`
  null di respons admin, badge Anonim; pengirim tetap
  melihat masukannya sendiri.
- Pengelola hanya ADMIN_TU: `GET /api/kritik-saran/admin`
  (saring kategori/menu/status + paginasi + ringkasan bulan
  ini/belum dibaca/kategori terbanyak/total),
  `PUT /api/kritik-saran/admin/:id` (status + tanggapan).
  Peran lain 403 server-side termasuk Kepala; lampiran
  `GET /api/kritik-saran/lampiran/:id` hanya pengirim +
  Admin TU, no-store.
- Notifikasi pengirim saja: email Resend v2.30 (jenis
  `KRITIK_SARAN_TANGGAPAN` di email_log, ke email umum
  cadangan email Google) + WhatsApp Fonnte (log
  `kritik_saran_wa_log`, nomor HP pengirim) saat status/
  tanggapan benar-benar berubah; tanpa email/nomor/key/token
  tercatat DILEWATI, gagal tercatat GAGAL, alur tidak gagal.
  Masukan baru nol notifikasi ke siapa pun.
- Tabel baru idempoten `kritik_saran`,
  `kritik_saran_lampiran`, `kritik_saran_wa_log`; audit
  modul Kritik & Saran tanpa isi masukan/tanggapan.
- `APP_VERSION` v2.30 -> v2.31; kunci versi test lama
  disesuaikan. Tanpa Playwright, tanpa dependensi baru.
  Uji: `node tools/test-v231.mjs` (Resend + Fonnte mock
  lokal, tanpa email/WA asli) + regresi v2.30. Cek sesudah
  pull+restart: kaki kartu v2.31, menu Kritik & Saran di
  semua akun, kirim masukan anonim berlampiran, Admin TU
  menanggapi di Kelola Kritik & Saran, pengirim menerima
  email + WhatsApp.

## Definisi v2.32 — Admin hanya mengelola Kritik & Saran
Koreksi Fayhsa 20 Des 2026: akun ADMIN_TU tidak melihat menu/
form Kritik & Saran pengirim (lantai navItems mengalahkan
matriks lama, alamat hash langsung diarahkan Beranda, render
pengirim menolak Admin) dan server menolak POST
`/api/kritik-saran` serta GET `/api/kritik-saran/saya` dari
ADMIN_TU dengan 403. Admin tetap melihat Kelola Kritik &
Saran + lencana Baru dan bisa saring/status/tanggapan.
Peran lain tetap bisa kirim + Masukan Saya, tidak bisa
mengelola. `APP_VERSION` v2.31 -> v2.32; kunci versi test
lama disesuaikan. Uji: `node tools/test-v232.mjs` + regresi
v2.31. Cek sesudah pull+restart: kaki kartu v2.32, akun
Admin TU tanpa menu Kritik & Saran pengirim, akun PK tetap
bisa kirim.

## Definisi v2.33 — Semua PK sama, tanpa beda Anak/Dewasa
Aturan Fayhsa 20 Des 2026: semua PK tidak ada beda, bisa
melaksanakan tugas untuk Anak dan Dewasa, tidak dibedakan
PK Anak/PK Dewasa. Sapuan seluruh aplikasi: picker
penunjukan PK Wizard Registrasi tidak lagi disaring seksi
klien (sebelumnya BKA/BKD) dan labelnya jenjang, teks
penunjukan tidak menyebut PK seksi Anak/Dewasa, picker
Alih PK + laporan per PK + calon anev tanpa label seksi,
filter PK daftar klien semua PK, `/api/pk-list` dan payload
per-PK/calon anev tanpa field seksi, Profil Saya/header/
Beranda/manajemen user tidak menampilkan seksi untuk PK,
akun PK dibuat/diubah tersimpan seksi UMUM, akun contoh
"PK Anak" menjadi "PK Contoh" (username seed pk_contoh,
nama contoh lama diganti tampilannya saja). Struktur Seksi ditegaskan: Kasi BKD dan Kasi BKA
masing-masing membawahi Kasubsi Registrasi, Kasubsi
Bimbingan Kemasyarakatan (label lama Kasubsi Bimbingan
Klien dibetulkan), dan Kasubsi Bimbingan Kerja; kategori
klien Anak/Dewasa
tetap sebagai klien/layanan. Field lama `users.seksi` PK
tidak dihapus: riwayat, berhenti dipakai membatasi/
menampilkan. `APP_VERSION` v2.32 -> v2.33; kunci versi test
lama disesuaikan. Uji: `node tools/test-v233.mjs` + regresi
v2.32. Cek sesudah pull+restart: kaki kartu v2.33, picker
penunjukan menampilkan semua PK untuk klien Anak maupun
Dewasa tanpa label seksi.

## Definisi v2.34 — Label Kasubsi/Kasi jelas Anak/Dewasa
Aturan Fayhsa 20 Des 2026: peran Kasubsi harus jelas
seksi-nya — Kasubsi Registrasi Anak, Kasubsi Bimbingan
Kemasyarakatan Anak, Kasubsi Bimbingan Kerja Anak,
Kasubsi Registrasi Dewasa, Kasubsi Bimbingan
Kemasyarakatan Dewasa, Kasubsi Bimbingan Kerja Dewasa;
Kasi tampil lengkap Kasi Bimbingan Klien Anak (BKA) /
Kasi Bimbingan Klien Dewasa (BKD). Satu helper
server `labelPeranSeksi(peran, seksi)` (BKA=Anak,
BKD=Dewasa, label generik matriks/picker tampil
Anak/Dewasa) dipakai payload akun login, daftar user,
calon anev, audit log + ekspor (seksi dari users), dan
matriks hak akses; UI PERAN_INFO/HAK_PERAN_SINGKAT,
header, Beranda, Profil, placeholder, dan deskripsi
peran disapu sama. Kode peran/data tidak berubah; PK
tetap tanpa seksi (v2.33). `APP_VERSION` v2.33 -> v2.34;
kunci versi test lama disesuaikan. Uji:
`node tools/test-v234.mjs` + regresi v2.33. Cek sesudah
pull+restart: kaki kartu v2.34, akun Kasubsi/Kasi
menampilkan label Anak/Dewasa sesuai seksinya di header
dan Manajemen User.

## Definisi v2.35 — Peran Tambahan pembantu Kasubsi
Aturan Fayhsa 20 Des 2026: pegawai siapa pun yang membantu
tugas masing-masing Kasubsi bisa di-set perannya selain
tugas utamanya. Setiap user punya peran utama + peran
tambahan 0..n (tabel `user_peran_tambahan` idempoten, data
lama utuh) yang diatur hanya ADMIN_TU di Manajemen User
(tombol Atur Peran Tambahan, pilihan Kasubsi Registrasi/
Bimbingan Kemasyarakatan/Bimbingan Kerja Anak/Dewasa +
Operator TPP, label v2.34). Hak akses gabungan peran utama
+ tambahan ditegakkan server-side: matriks hak akses
(`bolehAkses` + `/api/hak-akses/saya`, modul users/hak-akses
tidak pernah dari tambahan), gerbang Bagian Registrasi,
Referensi, keputusan Sidang TPP, pengakhiran, pengawasan,
finalisasi, PK kosong, fungsi operator setara, scope klien
caseload + seksi yang dibantu; menu/tombol UI mengikuti
gabungan (`can()`), header/Profil/Manajemen User
menampilkan "Tugas tambahan: ...". Batasan keras: peran
tambahan tidak pernah ADMIN_TU/Kepala/Kasi/PK (ditolak
server) — Kelola Kritik & Saran, kelola user/hak akses
tetap Admin TU utama, PK tidak membuka akun Admin, anev
tidak memeriksa sendiri, penulis tidak mencatat keputusan
TPP kliennya. Perubahan tercatat audit modul Peran
Tambahan. `APP_VERSION` v2.34 -> v2.35; kunci versi test
lama disesuaikan. Uji: `node tools/test-v235.mjs` +
regresi v2.34. Cek sesudah pull+restart: kaki kartu v2.35,
Admin TU mengatur peran tambahan PK (mis. Kasubsi
Registrasi Anak), menu Registrasi terbuka di akun PK itu
dan headernya menyebut Tugas tambahan.
Tambahan atas pertanyaan Fayhsa "Usernya kamu gak tambahin?
Buat contoh": user CONTOH struktur pejabat dilengkapi di
seed — Kasi Bimbingan Klien Anak (BKA) (`kasi_bka`) +
Kasubsi Registrasi Anak (`kasubsi_reg_anak`), Bimbingan
Kemasyarakatan Anak/Dewasa (`kasubsi_bimkemas_anak/dewasa`),
Bimbingan Kerja Anak/Dewasa (`kasubsi_bimker_anak/dewasa`)
melengkapi Kasi BKD + Kasubsi Registrasi Dewasa + PK Contoh
yang sudah ada; PK Contoh diberi tugas tambahan Kasubsi
Registrasi Anak dan Kasubsi Bimbingan Kemasyarakatan Dewasa
contoh diberi tugas tambahan Operator TPP. Nama bertanda
(CONTOH), tanpa NIP, password pola akun contoh existing
(nama peran + 123, wajib ganti). Seed segar aktif seperti
akun contoh lain; DB existing ditambah sekali (penanda
`seed_contoh_v235`, hanya username belum ada, user asli
tidak ditimpa, peran tambahan contoh hanya untuk akun
bertanda (CONTOH)) dalam keadaan nonaktif di luar Mode
Simulasi (pola v1.72) supaya login berpassword contoh tidak
terbuka di produksi — Admin TU mengaktifkan dari Manajemen
User. Bapas baru `seed_contoh:false` dilewati. Uji
test-v235 diperluas: akun contoh + label + peran tambahan
di seed segar, login PK Contoh/Kasubsi contoh melihat Tugas
tambahan, dan jalur DB existing (penanda dihapus + akun
contoh dihapus = DB lama) menambah sekali nonaktif tanpa
menimpa user asli berusername sama.

## Definisi v2.36 — Sinkronisasi Manajemen User × Hak Akses × fungsi
Audit atas pertanyaan Fayhsa 20 Des 2026 apakah Manajemen User,
Hak Akses, dan fungsi sudah sinkron. Temuan yang diperbaiki:
(1) tujuh menu selama ini di luar matriks (Peta Sebaran Klien,
Fungsi Tugas, Admin Fonnte & Draft Sprint, Arsip Data, Audit
Log, Kritik & Saran, Kelola Kritik & Saran) kini baris matriks
dengan bawaan = gerbang endpoint existing + lantai aturan inti
(Fungsi/Arsip/Audit/Kelola Kritik hanya Admin TU utama, Admin
Fonnte lihat Kepala/Admin + kelola Admin, Kritik & Saran semua
peran selain Admin) — tidak bisa dibuka matriks, fungsi, atau
peran tambahan; hak efektif /api/hak-akses/saya dan menu UI
memakai lantai yang sama. (2) Peran tambahan Operator TPP
sebelumnya tidak muncul di hak efektif walau endpoint Sidang
menerimanya — fungsiHak kini menggabungkan hak fungsi operator
dari peran tambahan (Registrasi/Bimkemas/Bimker/TPP), dan
requireMatrixOrFungsi mengakui kesetaraan itu. (3) Kasi/Kasubsi
bisa tersimpan ber-seksi UMUM (label generik, scope kabur) —
buat/ubah peran-seksi pejabat kini wajib Anak (BKA)/Dewasa
(BKD) di server + form; Kepala/Admin/PK tersimpan UMUM; ubah
parsial akun lama UMUM (aktif/nonaktif) tidak diblokir.
(4) Label modul matriks disamakan label menu (Daftar Klien,
Pendampingan Anak, Anev — Pemeriksaan Litmas, Fase
Pembimbingan & Penilaian Ulang, Kelompok Layanan Bimbingan
Integrasi, Referensi) dan label peran UI (Manajemen User +
kepala kolom matriks) = label generik server. (5) Halaman Hak
Akses menampilkan pilihan Peran Tambahan + aturan gabungannya
(GET /api/hak-akses membawa peran_tambahan). Aturan bisnis
yang sudah disetujui tidak diubah. Uji test-v236: tiap peran
utama + tiap peran tambahan menu=matriks=endpoint, label
identik, modul terkunci tidak terbuka peran tambahan.

## Definisi v2.37 — Operator Persuratan (20 Des 2026 sore)
Tambahan Fayhsa: Surat Keluar TU banyak jenis/klasifikasi
(keuangan, kepegawaian, umum, dll) — seluruh klasifikasi PDF
Permen Imipas 8/2026 dimuat sebagai pilihan yang bisa dicari
(230 kode ter-seed db/ref-klasifikasi-surat.json, kelompok per
bidang), nomor WP.10.PAS.8/<kode terpilih>/XXX/tahun, urutan
per klasifikasi+buku tidak lompat.
Fayhsa: Operator TU terkait persuratan. Buku Surat Keluar
dicatat operator untuk laporan siap kirim Srikandi (nomor,
tanggal surat, tanggal dicatat, perihal, tujuan, PIC); PK
meminta nomor surat keluar sesudah Sidang TPP selesai,
operator menerima + mencatat nomornya, PK mendapat notifikasi
di sistem untuk finalisasi laporan Litmas. Buku Surat
Perintah dibuka untuk semua yang ingin nomor surat perintah,
dicatat user itu sendiri untuk dikirim ke Srikandi; tiap user
hanya melihat nomornya sendiri, nomor lain tidak bisa, tetapi
urutan tidak boleh lompat (nomor otomatis urutan, perihal,
tanggal surat, tanggal dibuat, PIC). Keputusan Fayhsa: buku
surat keluar dilihat operator saja dulu, nanti bisa di-set
Admin untuk user lain; notifikasi cukup di sistem; format
penomoran mengikuti lampirannya di WhatsApp (PDF Lampiran II
Permen Imipas 8/2026 Sistem Klasifikasi Keamanan dan Akses
Arsip Dinamis Kemenimipas) — PDF itu klasifikasi keamanan/
akses arsip, tidak memuat pola penomoran surat, tetapi memuat
kode klasifikasi PK 07 Pembimbingan Kemasyarakatan (07.01
Penelitian Kemasyarakatan, 07.02 Pendampingan, 07.03
Pembimbingan, 07.04 Pengawasan, 07.05 Pertimbangan); pola
nomor PERSIS dari Fayhsa: kedua buku berkode
WP.10.PAS.8/PK.07.01 — Surat Perintah (sprint)
WP.10.PAS.8/PK.07.01/XXX tanpa tahun (urutan jalan terus
lintas tahun), Surat Keluar Litmas WP.10.PAS.8/PK.07.01/XXX/2026
ber-tahun di akhir (urutan per tahun).
Dibangun: fungsi + peran tambahan Operator Persuratan, modul
matriks surat-keluar (bawaan operator/Admin, Admin bisa
membuka) + surat-perintah (semua peran, nomor sendiri saja),
tabel buku_surat_keluar/permintaan_nomor_surat/
buku_surat_perintah/notifikasi_sistem idempoten, nomor atomik
transaksi per buku per tahun, batal tetap tercatat, antrean
operator ber-lencana, notifikasi sistem ke PK, nomor menempel
di Tugas Saya/finalisasi, nomor surat perintah mengisi draft
sprint yang masih kosong. Fondasi jenis surat (tambahan
Fayhsa: nanti mungkin ada surat pengawasan, pendampingan,
pemanggilan klien, dan lainnya): tabel jenis_surat bisa
ditambah Admin/operator tanpa ubah kode (kode klasifikasi +
ber-tahun per jenis), urutan per jenis+buku tidak lompat;
alur pengawasan/pendampingan/pemanggilan tidak dibangun
sekarang. Uji test-v237.

## Definisi v2.38 — animasi login dihaluskan (20 Des 2026)
Fayhsa: pergerakan animasi login patah-patah, tidak halus
seperti loading sesudah login. Akar mahalnya lapisan v2.29:
loop menganimasikan properti paint (filter drop-shadow logo,
background-position gradien tombol, box-shadow garis
kutipan + titik eyebrow, blur kutipan masuk) bersamaan
dengan aurora 62vmax mix-blend screen, sapuan mix-blend,
partikel banyak, dan kartu backdrop-filter blur 18px yang
ikut bergerak — repaint besar tiap frame di HP.
Perbaikan blok CSS final Auth v2.38 menang atas
v2.15/v2.17/v2.29: semua animasi login hanya transform +
opacity (GPU/compositor), will-change hanya elemen yang
bergerak, mix-blend lapisan bergerak dicabut, aurora
44vmax, partikel maks 6 (HP 4), blur kaca kartu 10px +
bayangan statis tidak ditransisikan, easing masuk satu
kurva cubic-bezier(.22,.61,.21,1), urutan masuk form penuh
selesai <= 1,2 dtk (delay+durasi tiap anak form) dan
langsung bisa diketik, tombol Masuk tetap diam saat
hover/klik/loading (tinggi dikunci 50px), logo asli
ber-loop transform saja, kilau tombol loop 2,2 dtk tetap.
Paten utuh: tanpa overlay/gerbang/loading awal, satu form,
autofill tidak kuning, pan gedung cepat existing, kutipan
PASTI utuh, reduced-motion mematikan semuanya. Aturan
login lain tidak berubah. Uji test-v238 + regresi v229.

## Definisi v2.39 — Klasifikasi Surat Perintah lengkap (20 Des 2026)
Keluhan Fayhsa: jenis dan klasifikasi Surat Perintah kok cuma
satu. Buku Surat Perintah diperluas seperti Surat Keluar:
seluruh 230 klasifikasi Lampiran II Permen Imipas 8/2026 dari
db/ref-klasifikasi-surat.json ter-seed idempoten ke jenis_surat
buku PERINTAH (INSERT OR IGNORE per buku+kode/nama; DB lama
terisi saat start, restart tidak menduplikat, jenis manual lama
berkode sama tidak ditimpa) sebagai pilihan yang bisa dicari
ketik kode/nama/bidang (kotak cari di form Ambil Nomor +
GET /api/jenis-surat?q=). Format Surat Perintah tetap TANPA
tahun untuk klasifikasi apa pun: WP.10.PAS.8/<kode>/XXX;
jenis PERINTAH lama ber-tahun dinormalkan tanpa tahun dan
Kelola Jenis memaksa tanpa tahun untuk buku PERINTAH. Urutan
per klasifikasi buku perintah tidak lompat (transaksi, nomor
batal tetap tercatat), tiap user hanya melihat nomornya
sendiri. Bawaan tanpa pilihan tetap Litmas PK.07.01 'Surat
Perintah' dan draft sprint Litmas hanya diisi nomor PK.07.01.
Kelola Jenis mencakup kedua buku. Uji test-v239 + regresi v237.

## Definisi v2.40 — Tombol Ambil Nomor Sprint di Tugas Saya (20 Des 2026)
Fayhsa meminta tombol Ambil Nomor Sprint di Tugas Saya: sesudah
notifikasi penunjukan tugas Litmas, PK sekali klik mengambil
nomor Surat Perintah tertaut tugasnya tanpa memilih manual di
Buku Surat Perintah. Tombol tampil di aksi tugas Litmas PK
bila nomor draft sprint masih kosong (…..); klik membuka modal
singkat (perihal terisi bawaan "Surat Perintah pelaksanaan
Litmas — <klien>", tanggal surat hari ini bisa diubah,
klasifikasi PK.07.01) lalu mengambil nomor lewat endpoint buku
surat perintah existing dengan litmas_id tugas itu. Sesudah
berhasil nomor tampil sebagai lencana "Sprint: <nomor>" di
tugas, tombol hilang, draft sprint terisi. Satu tugas Litmas
satu nomor sprint PK.07.01 dari buku: POST /api/surat-perintah
ber-litmas_id PK.07.01 yang sudah punya catatan TERCATAT
mengembalikan nomor yang sama (sudah_ada) di dalam transaksi,
tidak membakar nomor baru — berlaku tombol Tugas Saya maupun
buku manual. Hanya PK pemilik tugas (403 PK lain, validasi
server existing). Buku Surat Perintah manual tidak berubah,
termasuk pilihan Tugas Litmas khusus PK (usulan field selalu
tampil dibatalkan Fayhsa: biar khusus PK saja). Uji test-v240 +
regresi v239/v237.

## Definisi v2.41 — Perbaikan form Buku Surat Perintah DB lama (20 Des 2026)
Fayhsa melaporkan di perangkatnya v2.40 form Buku Surat Perintah
klasifikasinya kosong dan tautan Tugas Litmas tidak ada
pilihannya. Reproduksi sandbox DB lama v2.37 (jenis_surat KELUAR
lengkap + PERINTAH hanya PK.07.01 + duplikat kode jenis manual
lama): pembuatan indeks unik (buku, kode) gagal dan membatalkan
SELURUH blok seed, sehingga 230 klasifikasi PERINTAH tidak pernah
terisi; label nama/bidang rusak tidak diperbaiki; pilihan Tugas
Litmas hanya dari halaman pertama /api/tugas dan hanya
tugas.litmas_id langsung, sehingga tugas tautan episode
(kedudukan/registrasi -> alur_kasus) tidak tampil dan ambil nomor
tertautnya ditolak. Perbaikan: tiap langkah seed try sendiri,
seed berdasarkan keberadaan (buku, kode) + perbaiki label rusak
dari referensi (aktif dimatikan Admin dihormati), daftar jenis
satu kode satu pilihan berlabel tidak kosong, form menampilkan
pesan jujur bila klasifikasi kosong/pencarian tanpa hasil dan
bila PK tidak punya tugas Litmas berjalan. GET
/api/surat-perintah mengirim tugas_litmas khusus PK: semua tugas
Litmas berjalan milik PK itu (episode-aware, dedupe per Litmas,
selesai turunan tidak ditawarkan); validasi POST mengakui tautan
episode yang sama. Khusus PK untuk tautan Litmas tetap keputusan
Fayhsa; non-PK tidak menerima pilihan. Cek live PC (read-only) sesudahnya: kedua instance jenis_surat
KELUAR 230 aktif + PERINTAH 230 aktif (seed sebenarnya terisi),
tugas_pk ber-Litmas instance utama 0 dan migrasi 1 — jadi kosong
di layar Fayhsa adalah cache app.js lama/render select dan memang
belum ada tugas Litmas PK di instance utama. Karena itu v2.41
juga mengunci cache-busting aset (app.js/style.css ber-cap hash
isi + no-store, index no-store) dengan test, menandai pilihan
bawaan PK.07.01 terpilih eksplisit, dan menampilkan hitungan
klasifikasi tersedia di form. Uji test-v241 skenario upgrade DB
lama + regresi v240/v239.

## Definisi v2.42 — Performa interaksi
Keluhan Fayhsa 20 Des 2026: interaksi aplikasi agak lemot, seperti
mengisi field login dan pencarian. Akar yang ditemukan: denyut
ketik login memaksa reflow (`void offsetWidth`) tiap ketikan;
debounce pencarian 400ms terasa menunggu; cari klasifikasi di
Kelola Jenis memanggil server tiap ketikan tanpa debounce;
saring 230 opsi menghitung ulang label kecil tiap ketikan;
dropdown searchable membangun ulang opsi + listener per baris
tiap ketikan (render 80); MutationObserver `rapikanUI` menyapu
seluruh dokumen (semua select/input/toolbar + tandaiWajib) tiap
mutasi DOM; pencarian klien mengosongkan tabel jadi skeleton dan
respons basi bisa menimpa hasil baru. Perbaikan: login tanpa
reflow paksa (kelas ditambah sekali), debounce bawaan 250ms +
picker 180ms, jenis surat dimuat sekali lalu disaring lokal
(cache dibatalkan saat tambah jenis), label klasifikasi dihitung
sekali dan `hidden` hanya diubah bila berubah, render pilihan
maks 50 dengan cache opsi + delegasi listener, rapikanUI
inkremental hanya akar yang baru masuk DOM, tabel klien lama
tetap tampil saat mencari + penanda urutan membuang respons
basi. Uji test-v242 (termasuk simulasi 12 ketikan = 1
permintaan) + regresi v241/v240. Tambahan Fayhsa: animasi
login dikurangi — aurora/partikel/sapuan dimatikan, loop
matahari/lampu/kilau tepi/titik/pemisah/kunci berhenti,
kilau tombol sekali saja, blur kartu 6px, pan gedung maks
~30fps dan berhenti selagi mengetik; tersisa gerakan masuk
singkat halus + logo asli melayang pelan, tampilan tetap
elegan dari gedung + gradien statis.

## Definisi v2.43 — Penulisan persuratan sesuai surat dinas
Fayhsa 20 Des 2026: "Tulisnya sesuaikan surat dinas ya", ditegaskan
PK.07.01 itu klasifikasi (Litmas), bukan jenis surat; jenis suratnya
Surat Perintah / Surat Keluar. Sapuan istilah seluruh permukaan
persuratan (menu, form, tombol, label, pemberitahuan, pesan): Buku
Surat Keluar/Perintah -> Buku Register Surat Keluar/Perintah, PIC ->
Penanggung Jawab, draft sprint/Sprint -> konsep Surat Perintah/Surat
Perintah, Minta Nomor Surat -> Permohonan Nomor Surat Keluar,
Keluarkan Nomor -> Terbitkan Nomor, notifikasi -> pemberitahuan,
Tanggal Dicatat/Dibuat -> Tanggal Pencatatan, Tujuan -> Tujuan Surat,
cth: -> Contoh:, Upload Scan TTD -> Unggah Pindaian Tanda Tangan,
token -> kode akses rahasia. Label dipisah tegas: "Jenis Surat" =
Surat Perintah/Surat Keluar, "Klasifikasi" = kode + nama klasifikasi
arsip (PK.07.01 Penelitian Kemasyarakatan, KU keuangan, dst); kartu
Jenis Surat menjadi Klasifikasi Surat dan kolom Jenis menjadi
Klasifikasi. Format nomor, aturan urutan tanpa terlewat, dan fungsi
tidak berubah. Uji test-v243 menyapu istilah lama tidak baku.

## Definisi v2.44 — Kode klasifikasi dan jenis surat disesuaikan
Fayhsa 20 Des 2026: "Kode klasifikasi dan jenisnya disesuaikan ya".
db/ref-klasifikasi-surat.json diverifikasi baris demi baris terhadap
PDF Lampiran II Permen Imipas 8/2026 (53 halaman, tabel Akses Arsip):
387 kode klasifikasi resmi. Ekstrak lama 230 kode ternyata tidak
lengkap — 159 kode hilang (termasuk seluruh bidang SM Sumber Daya
Manusia Imigrasi dan Pemasyarakatan dan PS Pusat Strategi Kebijakan,
PR.03, SA.12-SA.16, TI.02.01 yang kodenya terpotong di PDF, OT.04),
75 nama dikoreksi (nama tertukar antarbaris, sisa subbutir, label
rusak), 164 grup/bidang dikoreksi (OT resmi Organisasi dan Tata
Laksana), dan 4 kode salah KS.03.01/KS.04.01/KS.05.01/KS.06.01 yang
resmi KS.03/KS.04/KS.05/KS.06. PK.07 grup Pembimbingan
Kemasyarakatan: 07.01 Penelitian Kemasyarakatan, 07.02 Pendampingan
Klien Pemasyarakatan dan Upaya Keadilan Restoratif Pemasyarakatan,
07.03 Pembimbingan Klien Pemasyarakatan, 07.04 Pengawasan Klien
Pemasyarakatan, 07.05 Pertimbangan Pemasyarakatan Pembimbingan
Klien Pemasyarakatan. Jenis Surat tetap Surat Perintah dan Surat
Keluar, terpisah dari Klasifikasi di label dan data. Seed upgrade
memperbarui nama/bidang/grup resmi di DB lama kedua buku (termasuk
label lama Litmas/Surat Perintah pada PK.07.01) tanpa menghidupkan
pilihan yang dinonaktifkan Admin dan tanpa menghapus baris; kode
salah sisa seed lama dinonaktifkan, kode buatan Admin tidak
disentuh. Kolom grup ditambah untuk pencarian. Format nomor dan
urutan tanpa terlewat tidak berubah. Uji test-v244.


## Definisi v2.45 — Transisi masuk tanpa kedip
Fayhsa 20 Des 2026: sesudah form login masuk aplikasi, loadingnya
ada flick/kedip. Akar: (1) start() tidak menunggu show() tampilan
awal — finally langsung menjadwalkan overlay hilang sesudah
minimum 3,4 dtk, jadi bila data Beranda tiba sesudah itu overlay
memudar membuka skeleton inline, lalu skeleton diganti data (kedip
dua tahap); (2) panggung overlay mulai tak terlihat (logo opacity
0 + blur 2,3 dtk, teks menunggu .85-1,65 dtk) sehingga sesudah form
hilang layar sempat navy kosong, dan logo overlay belum tentu
termuat; (3) failsafe 5 dtk yang jatuh di tengah fade membuang
overlay seketika; (4) animasi masuk kartu/count-up Beranda bisa
masih berjalan saat overlay memudar. Perbaikan: tampilan awal
ditunggu selesai render di balik overlay, jeda tenang sampai
animasi kartu/count-up selesai (maks mulai+4,3 dtk, fade selesai
sebelum failsafe), fade tidak dipotong failsafe, tepat satu
overlay (duplikat id dibuang), logo overlay di-preload + fetch
priority, panggung loading langsung terlihat sejak cat pertama,
latar html mengikuti tema. Minimum 3,4 dtk, failsafe 5 dtk,
tanpa loading awal, dan skeleton hilang saat data tampil tetap.
Uji test-v245.

## Definisi v2.46 — Satu form login, masuk halus
Fayhsa 20 Des 2026: form login seperti muncul dua kali, buat yang
halus. Akar: form tampil beranimasi sejak cat pertama, lalu boot
cek sesi belum login memutar ulang urutan masuk
(putarUlangAnimasiLoginBootV212) sehingga form memudar dan
muncul lagi; kembali terlihat dari tab lain juga memutar ulang.
Perbaikan: putar ulang hanya bila form sempat disembunyikan
penanda sesi (belum pernah terlihat, bendera head
__monalisaLoginTersembunyiV246) dan sekali saja; visibilitychange
tidak memutar ulang (bfcache pageshow tetap). Duplikat markup
login campuran cache lama dibuang saat boot (satuFormLoginV246:
satu #loginView/kartu/#formLogin/tombol Masuk, yang pertama
dipertahankan). Gerakan masuk dilembutkan: kartu naik pelan
translate3d+opacity tanpa putar/skala, isi form berurutan tipis,
tombol Masuk diam tanpa animasi masuk sendiri, kilau tombol selow 2,8 dtk sekali saja opacity maks .35 (Fayhsa: flash dibuat selow/pelan saja). Uji test-v246.

## Definisi v2.47 — Login Username atau NIP
Fayhsa 20 Des 2026: "Login jangan dikunci pake nomor aja dong kan
bisa aja admin yang mau logon". Login tidak dikunci NIP/nomor:
semua akun bisa masuk dengan Username ATAU NIP (bila NIP terisi),
termasuk Admin TU yang mungkin tidak punya NIP. Label field
"Username / NIP", subjudul + placeholder + catatan + pesan
kesalahan menyesuaikan, keyboard angka (inputmode numeric)
dihapus, tidak ada validasi angka saja. Server mencari NIP dulu
lalu Username; password wajib dan rate limit tetap. Uji
test-v247.

## Definisi v2.48 — Skeleton tidak abadi
Fayhsa 20 Des 2026: di menu Data Perbaikan, di atas tulisan
"Baris impor manual", skeleton jalan terus kalau pertama
di-load. Akarnya wadah daftar kategori (#perbKategoriList)
dipasangi skeleton sejak render, padahal belum ada kategori
dipilih sehingga loadPerbaikanKategoriList berhenti di awal
dan tidak pernah menggantinya. Perbaikan: tanpa kategori
wadah menampilkan petunjuk "Pilih kategori di atas untuk
melihat daftar barisnya", loader tanpa kode membersihkan
skeleton, kategori lama yang masih terpilih tetap dimuat saat
menu dibuka lagi. Sapu pola sama: skeletonSection kini bercap
waktu mulai dan penjaga global (mulaiPenjagaSkeletonV248)
mengganti skeleton inline yang bertahan >12 detik dengan
pesan jujur "Data belum termuat. Muat ulang menu ini" di
semua menu — tidak ada skeleton abadi; data/kosong/gagal
tetap mengganti skeleton seperti sebelumnya. Uji test-v248.

## Definisi v2.49 — Pan gedung login bergerak lagi
Fayhsa 20 Des 2026: gedung di login page tidak muter. Akarnya
penjaga performa v2.42 berhenti selama field login berfokus,
padahal field otomatis berfokus/autofill sehingga pan beku
selamanya. Perbaikan: pan hanya berhenti sesaat (<700ms)
sesudah event input benar-benar mengetik, digambar maks
~30fps, satu layer transform, reduced-motion diam di tengah.
Berkas gedung-login.jpg termuat (onerror menyembunyikan img);
bila tidak ada panggung gradien navy-emas elegan tanpa kedip.
Aurora/partikel/sapuan berat tetap mati. Uji test-v249.

## Definisi v2.50 — Pin point + tooltip Peta Sebaran
Fayhsa 20 Des 2026: Peta Sebaran Klien pakai pin point dan
tooltip, dibuat menarik animasi, warna, dan fontnya. Pin tetes
navy/emas (skala warna choropleth existing) di titik tengah
kecamatan/kelurahan berisi angka Aktif Bimbingan, ukuran mengikuti
jumlah, jatuh masuk berurutan (jeda 70ms), cincin denyut pelan,
hover membesar, klik drill-down seperti poligon. Tooltip kartu
navy gradien bertepi emas, font aplikasi angka tabular: nama
wilayah, Aktif Bimbingan besar, total/Belum Aktif/Berakhir —
Arsip, program teratas, petunjuk klik — agregat wilayah saja,
tanpa nama/alamat persis klien, hak akses server tidak berubah.
Fallback tanpa GeoJSON memakai pin yang sama. Reduced-motion
diam. Uji test-v250.

## Definisi v2.51 — Pin Peta Sebaran di tengah area
Fayhsa 20 Des 2026: pin point tidak di tengah area. Akarnya pin
ditaruh di tengah kotak pembatas poligon (getBounds().getCenter())
— meleset untuk wilayah miring/cekung. Perbaikan: titik pin =
centroid luas poligon (shoelace) wilayahnya; cincin luar berbobot
+, lubang -, multi-poligon dan gabungan poligon kelurahan
sekecamatan tertimbang luas, arah putaran cincin tidak
diasumsikan, poligon degenerat jatuh ke rata-rata titik unik.
Berlaku kecamatan + kelurahan; fallback tanpa GeoJSON memakai
pin yang sama dari titik tengah config. Ujung tetes pin persis di
titik tengahnya (tinggi ikon + jangkar = d/2 + d/√2, sebelumnya
d+14 tetap membuat ujung melayang di atas titik). Uji test-v251.

## Definisi v2.52 — Warna hidup + tooltip bergantian Peta Sebaran
Fayhsa 20 Des 2026: warnanya yang menarik, tooltip muncul bergantian
kalau tidak disentuh/diam, munculnya yang menarik. Skala warna
choropleth diperhidup krem→emas terang→emas→perunggu→biru baja→navy
(6 tingkat, kontras angka pin dijaga), poligon lebih pekat, pin
bergradien kilau + cincin emas, legenda mengikuti skala yang sama.
Saat peta diam 4 detik (tanpa hover/ketuk/geser/roda/tombol),
tooltip wilayah muncul bergantian satu per satu tiap 3,2 detik:
pin aktif membesar berpendar emas, tooltip masuk memantul halus
(margin + skala isi, transform wadah Leaflet tidak diganggu).
Aktivitas pengguna apa pun menghentikan rotasi seketika (tooltip
pin yang sedang di-hover pengguna tidak ditutup dari bawah
kursornya), sesudah diam lagi rotasi lanjut sendiri; timer dibuang
saat layer diganti/peta dihancurkan. Reduced-motion: tanpa rotasi
otomatis dan animasi tooltip mati. Pin tetap centroid v2.51, isi
tooltip agregat wilayah saja. Uji test-v252.

## Definisi v2.53 — Tanpa kedip logo sesudah loading
Fayhsa 20 Des 2026: masih ada blink logo loading pas masuk
dashboard setelah loading. Akarnya dua: (1) LOADING_HIDDEN dibalik
true di awal fade overlay, jadi show/navigasi di tengah fade
mengira loading selesai dan bisa memasang overlay menu/skeleton
berlogo kedua; (2) bila failsafe 5 dtk membuka Beranda yang
datanya belum tiba, skeleton Beranda memasang kartu logo loading
kedua persis sesudah logo overlay memudar. Perbaikan: bendera
tetap false sampai overlay benar-benar dibuang (700ms sesudah
fade .65 dtk, sekali buang bertoken); skeleton tanpa kartu
logo/particle selama elemen overlay sesudah login masih ada di
dokumen; animasi logo/teks/bilah/sapuan overlay dibekukan selagi
fade; logo sidebar logo-mark-light.svg di-preload +
fetchpriority tinggi. Minimum 3,4 dtk, failsafe, satu overlay,
satu form login, dan Beranda ditunggu di balik overlay (v2.45/
v2.46) tidak berubah. Uji test-v253.

## Definisi v2.54 — Pin + tooltip Peta Sebaran dikecilkan
Fayhsa 20 Des 2026: pin point dan tooltip kegedean, petanya
ketutupan tooltip. Kepala pin 34-52px menjadi 24-34px (angka pin
font mengikuti jumlah digit agar muat), denyut/hover/pin aktif
rotasi diperkecil proporsional; tooltip min 196/maks 248px menjadi
ringkas 168px (maks 184px/62vw di HP) dengan padding/font diperkecil
tetap terbaca, offset tooltip mengikuti pin kecil. Isi tooltip
agregat, rotasi saat diam, warna hidup, dan centroid v2.51 tidak
berubah. Uji test-v254.

## Definisi v2.55 — Nama PK di Ringkasan Profil 360 + kartu dirapikan
Fayhsa 21 Des 2026 (screenshot Profil Klien 360 Ringkasan): nama PK
tidak tampil, kartu Identitas/Perkara/Penjamin dirapikan lagi. Kartu
PK Penanggung Jawab selalu tampil di Ringkasan berisi nama PK efektif
existing + jenjang lengkap labelJabatanPK (server pk_penanggung_jawab),
belum ada PK keterangan jujur. Kartu sejajar satu ritme, label-nilai
konsisten (128px), teks panjang overflow-wrap break-word tanpa patah
tengah nomor putusan/alamat, HP <=420px satu kolom, gelap/terang token
tema. Hak akses tidak berubah. Uji test-v255.

## Definisi v2.56 — Tingkat keamanan Surat Keluar SR/R/T/B
Fayhsa 21 Des 2026: huruf T (Terbatas) khusus surat keluar, lalu
diputuskan tingkat keamanan Surat Keluar bisa dipilih operator:
SR Sangat Rahasia, R Rahasia, T Terbatas, B Biasa. Format
WP.10.PAS.8/<SR|R|T|B>/<kode klasifikasi>/XXX/tahun (contoh
WP.10.PAS.8/T/PK.07.01/1212/2026). Bawaan T untuk klasifikasi
klien/Litmas (PK.07.01 dst), B klasifikasi lain; pilihan di form
Pencatatan Surat Keluar (mengikuti klasifikasi terpilih) dan
antrean permohonan nomor (bawaan T), tersimpan tingkat_keamanan
di catatan buku + tampil di tabel register, pilihan tidak
dikenal ditolak server. Tingkat tidak memisahkan antrean urutan,
nomor lama tidak diubah. Surat Perintah tetap tanpa huruf
keamanan dan tanpa tahun. Uji test-v256.


## Definisi v2.57 — Beranda tampil sekali sudah diam, tanpa blink/flick
Fayhsa 21 Des 2026: blink/flick loading setelah masuk dashboard
masih ada, minta dicek. Audit transisi login -> loading ->
Beranda v2.56 menemukan sumber kedip tersisa: failsafe 5 dtk
yang jatuh selagi tampilan awal masih render memudar membuka
skeleton lalu skeleton diganti data; lencana sidebar tiba
belakangan sesudah fade; foto avatar/logo shell dan font bisa
berganti sesudah fade; overlay dibuang timer tetap 700ms bisa
memotong fade di frame lambat; shimmer skeleton berkedip bila
terpaksa terbuka. Perbaikan: failsafe bertanda menunda
pelepasan selama render awal berjalan (batas keras
mulai+10 dtk); jeda tenang menunggu badge/font/gambar shell
dibatasi mulai+4,3 dtk; overlay dibuang pada transitionend
opacity (cadangan 900ms); shimmer skeleton diam selama
transisi. Paten v2.45/v2.46/v2.53 tetap. Uji test-v257.

## Definisi v2.58 — Status Kritik & Saran mengikuti alur otomatis
Fayhsa 21 Des 2026: status Kritik & Saran mengikuti alur
otomatis, bukan dipilih manual Admin. Baru -> Dibaca otomatis
karena Admin membuka pesan kritik/sarannya (kartu Baru belum
menampilkan isi, tombol Buka Masukan) -> Ditindaklanjuti
sesudah Admin menanggapi dengan balasan dan lampiran yang
terkirim ke user pengirim (lampiran tanggapan maks 3
gambar/PDF 5 MB, nama file mentah tidak tampil, lampiran
user + tanggapan bisa tempel screenshot clipboard Ctrl+V
berpratinjau) -> Selesai
ketika user pengirim konfirmasi selesai di akunnya (tombol
Konfirmasi Selesai di Masukan Saya). Status turunan murni dari
penanda tahap (dibaca_pada/tanggapan/selesai_pada), tidak bisa
loncat: tanggapan sebelum dibuka ditolak, konfirmasi sebelum
ditanggapi ditolak, kiriman status manual ditolak server.
Email/WA ke pengirim tiap status/tanggapan berubah tetap;
Admin hanya menerima di aplikasi, tidak bisa kirim masukan,
Kelola hanya ADMIN_TU. Baris lama di-backfill penandanya dari
status tersimpan. Uji test-v258.

## Definisi v2.59 — Kompresi gambar server-side
Fayhsa 21 Des 2026: semua hasil lampiran gambar/foto disimpan
di server dikompres. Semua unggahan gambar/foto baru
dikompres server sebelum disimpan (satu helper
kompresBerkasGambarV259 + kompresBufferPngV259): lampiran
Kritik & Saran user + tanggapan Admin maks sisi 1600, foto
bukti pelaksanaan/dokumen gambar/scan sprint 1920, foto
klien/profil 1024, spesimen + absensi tanda tangan PNG
1000x500. Kualitas JPEG/WebP 82, PNG palet, orientasi EXIF
diluruskan, metadata dibuang, format tetap sama; hasil hanya
dipakai bila lebih kecil, gagal kompres berkas asli tetap
tersimpan. PDF/dokumen/CSV tidak diubah, lampiran lama tidak
diubah massal. Dependensi baru sharp (prebuilt Windows/Linux,
tanpa build step; npm install sekali sesudah pull di tiap
instance, server tetap jalan tanpa sharp dengan kompresi
dilewati + peringatan log). Uji test-v259.

## Definisi v2.60 — Label nama badge user + Admin tanpa spesimen
Fayhsa 21 Des 2026: badge user sebelah kanan belum ada label
namanya; Admin tidak usah ada spesimen tanda tangan di profil.
Nama user tampil di sebelah avatar kanan atas (topbar),
terbaca, nama panjang elipsis dengan title nama utuh dan
aria-label menu pengguna bernama; layar sempit (HP) nama
tetap tampil ringkas maks 96px, tidak lagi disembunyikan CSS
(aturan lama v1.19). Bagian Spesimen Tanda Tangan di Profil
Saya disembunyikan untuk ADMIN_TU saja; peran lain tetap
melihat dan memakai spesimen seperti sebelumnya. Uji
test-v260.

## Definisi v2.61 — Transisi login/loading/dashboard dihaluskan
Fayhsa 21 Des 2026: ada user bilang transisi login form,
loading, dan dashboard kurang halus. Audit: pan gedung dikunci
~30fps dan berhenti/mulai mendadak saat mengetik, timeline masuk
login kepanjangan dengan easing berbeda-beda, blur kaca kartu
memaksa repaint di atas gedung bergerak, partikel loading
full-canvas gerak per frame (kecepatan beda di 60/120Hz), logo
loading overshoot, fade overlay dan kartu Beranda beda kurva.
Perbaikan: satu kurva easing seluruh rangkaian, timeline login
dipadatkan form penuh <1,2 dtk sekali, blur dikurangi, pan
gedung tiap frame rAF berbasis dt dengan damping saat mengetik,
partikel lebih sedikit berbasis dt satu fill per frame, logo
loading tanpa overshoot, kartu Beranda seirama. Hanya
transform/opacity, will-change seperlunya, reduced-motion
diam. Paten tetap: loading hanya sesudah login minimum 3,4
dtk, tanpa blink/flick v2.57, tombol Masuk diam. Uji
test-v261.

## Definisi v2.62 — Ruang chat Kritik & Saran dua arah
Fayhsa 21 Des 2026: kalau Kritik & Saran belum selesai, user
dan Admin bisa memberi tanggapan terus sampai user konfirmasi
selesai — jadikan ruang chat saja. Utas balasan tersimpan urut
(kritik_saran_balasan, lampiran menempel per balasan, tanggapan
Admin lama dipindah jadi balasan pertama); tampilan ruang chat
gelembung Admin vs pengirim, kolom kirim di bawah, lampiran
gambar/PDF maks 3x5 MB + paste screenshot Ctrl+V di dalam chat,
bukan form tanggapan terpisah. Daftar masukan tetap ringkas: ruang chat muncul ketika tanggapan/masukan dibuka (Admin Buka Masukan = Dibaca lalu chat tampil; sesudah itu tombol Buka Tanggapan/Ruang Chat; user membuka chat di Masukan Saya). Status turunan v2.58 tetap:
Baru -> Dibaca saat Admin membuka -> Ditindaklanjuti sesudah
balasan Admin pertama -> Selesai hanya konfirmasi pengirim;
balasan pengirim tidak memundurkan status; sesudah Selesai
ruang chat terbuka sebagai riwayat read-only saja (history +
lampiran, tanpa kolom kirim, kirim baru 409). Notifikasi
kritik WhatsApp saja tanpa email (Fayhsa; email penunjukan PK
tidak berubah): balasan Admin menotifikasi pengirim WA; balasan pengirim memberi lencana balasan
belum dibaca untuk Admin di dalam aplikasi (Admin tetap tanpa
email/WA masukan baru), turun saat Admin membuka utas. Anonim
tetap tanpa identitas pengirim di sisi Admin. Uji test-v262.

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


## Definisi v2.63 — Field login diam saat klik Masuk (21 Des 2026)

Fayhsa: bug kecil, ketika tombol login pertama kali diklik ada
transisi field username dan password sehingga field terlihat
hilang sesaat; harusnya tidak usah. Perbaikan: login() menandai
#loginView .masuk-diklik-v263 sebelum permintaan login, blok CSS
v2.63 mematikan animasi masuk + transisi anak form/field/input
dan mengunci opacity 1, transform none, visibility visible —
field tetap diam terlihat sampai loading sesudah login mengambil
alih. Paten v2.61 transisi halus, form sekali, tombol diam,
loading sesudah login, tanpa blink tetap.

## Definisi v2.64 — Efek tampilan preview (21 Des 2026)

Fayhsa menyetujui preview efek tampilan dari video Mado Labs
("Oke boleh pasang"). Enam efek yang cocok dipasang di dalam
aplikasi saja (#appView), login/loading tidak disentuh:
(1) spotlight card — cahaya emas mengikuti kursor di kartu
statistik Beranda (.dash-hero .stat::before + variabel
--spot-x/y-v264 dari satu pointermove pasif khusus pointer
halus, digabung rAF); (2) hover feedback — tombol
primary/gold/ghost/danger terangkat 1px dan baris tabel
beraksen garis emas kiri, hanya (hover:hover) pointer halus,
transform/warna saja tanpa geser layout; (3) sticky header
tabel daftar panjang (thead .table-wrap existing v1.9) +
bayangan tipis dan garis emas selagi panel tergulir
(.tabel-gulir-v264 dari pendengar scroll pasif capture);
(4) tombol back-to-top bulat navy-emas muncul sesudah scroll
>600px di dalam aplikasi, sembunyi sebelum login dan saat
modal/sidebar HP terbuka, z-index 90 di bawah dropdown
konten/scrim/sidebar/modal/toast, klik kembali ke atas halus
(reduced-motion: seketika); (5) smooth scrolling existing;
(6) scroll reveal ringan existing v2.01/v2.61 (kartu di bawah
layar fade+naik sekali, konten tidak pernah tertinggal
tersembunyi). Magnetic button, tilt card, custom cursor, dan
dropdown menu baru tidak dipasang (salah klik, ganggu baca
angka, tidak jalan di HP, menu existing sudah cukup). Tanpa
library baru, gelap/terang ikut token tema, cetak tanpa efek,
prefers-reduced-motion mematikan gerak + smooth scroll.
Uji test-v264.

## Definisi v2.65 — Tooltip Peta Sebaran di samping pin + garis penghubung (21 Des 2026)

Fayhsa: tooltip pin point Peta Sebaran terlalu dekat dan besar
jadi menutupi area peta; posisinya digeser sebelah kanan atau
kiri sesuai area yang di-pin, pakai garis penghubung dari pin
point ke tooltip yang tidak menutupi area map di tengah, dan
tooltipnya disederhanakan. Perbaikan: direction 'auto' Leaflet
(pin di paruh kiri peta -> tooltip di kanan pin, paruh kanan ->
di kiri, offset x 32px simetris kedua sisi, tengah tooltip
sejajar kepala pin), garis penghubung emas 20px + titik ujung
di kepala pin lewat pseudo-element CSS ::after/::before
(panah segitiga bawaan diganti titik; pointer-events none,
hilang bersama tooltip) — dipilih CSS murni, tanpa elemen/
library baru, karena Leaflet sudah menempelkan kelas arah
(leaflet-tooltip-right/left) pada kotak tooltip. Berlaku
konsisten tooltip pin, hover poligon kecamatan/kelurahan
(sticky mengikuti kursor, garis menunjuk titik kursor), dan
rotasi tooltip saat peta diam v2.52. Isi disederhanakan: nama
wilayah + tingkat, angka Aktif Bimbingan, satu baris kecil
Total/Belum Aktif/Berakhir, satu baris program teratas; eyebrow,
grid tiga kolom, chip program, dan hint klik dibuang; tetap
agregat wilayah saja. Kotak +-146px (sebelumnya 168px), HP maks
calc(50vw - 46px) supaya kotak + garis tidak keluar peta; pin
dekat tepi atas/bawah kotak digeser masuk peta dengan posisi
garis menyesuaikan (--peta-tt-garis-v265) tetap menunjuk kepala
pin. Balloon bouncing (tambahan Fayhsa malam yang sama):
tooltip tampil sebagai balloon bergerak bouncing — masuk
memantul ringan dari sisi pin (overshoot margin kecil + skala
isi dari sisi pin) lalu mengambang naik-turun sangat pelan
+-3px selama tampil seperti balon tertambat garis
penghubungnya, garis/titik ikut kotak dan tetap menyambung ke
kepala pin, amplitudo kecil tidak menutupi tengah peta/
mengganggu pin lain; ketuk pin di HP bouncing yang sama.
Bentuknya tetap kotak halus (koreksi Fayhsa): kartu kecil
bersudut membulat lembut, bukan balon bulat/oval — yang
bouncing hanya geraknya, garis penghubung ke sisi kotak.
Reduced-motion tanpa bouncing sama sekali, gelap/terang kartu
navy-emas existing, cetak tanpa tooltip. Login/loading tidak
disentuh.
Uji test-v265.

## Definisi v2.66 — Tooltip Peta Sebaran di pinggir frame peta (21 Des 2026)

Fayhsa: "Sekalain aja tooltipnya di pinggir frame mapnya" —
sesudah v2.65 live, tooltip kotak halus di samping pin masih
melayang di area peta; sekalian dipindah menempel di pinggir
frame peta. Perbaikan: tooltip Leaflet terikat latlng diganti
overlay sendiri di dalam kontainer peta (kotak + garis SVG),
posisi dihitung dari koordinat layar pin/kursor terhadap
ukuran kontainer — sisi frame berlawanan pin (pin paruh kiri
-> tooltip pinggir kanan frame, paruh kanan -> pinggir kiri),
vertikal kira-kira sejajar pin dijaga di dalam frame, jadi
area peta di sekitar pin tidak tertutup sama sekali. Garis
penghubung emas tipis agak transparan berputus halus + titik
di kepala pin, pointer-events none, hilang bersama kotak.
Berlaku konsisten hover/ketuk/fokus pin, hover poligon
(kotak di pinggir frame berlawanan kursor, garis mengikuti
titik kursor), dan rotasi tooltip saat peta diam v2.52.
Peta digeser/zoom/resize selagi tooltip tampil: posisi
dihitung ulang lewat rAF, kotak tetap di pinggir frame,
garis tetap menunjuk pin; pin/kursor keluar frame kotak +
garis disembunyikan (tidak menggantung aneh), tampil lagi
bila titiknya kembali masuk. Bentuk tetap kotak halus radius
12px, isi ringkas v2.65 (nama wilayah + tingkat, Aktif
Bimbingan, satu baris Total/Belum Aktif/Berakhir, program
teratas, agregat saja), balloon bouncing tetap (masuk
memantul ringan dari sisi frame + mengambang pelan +-3px),
HP lebar kotak dibatasi 44vw supaya tidak menutupi seluruh
peta, reduced-motion tanpa bouncing, gelap/terang kartu
navy-emas existing, cetak tanpa tooltip. Login/loading
tidak disentuh.
Uji test-v266.

## Definisi v2.67 — Garis penghubung tooltip peta berbelok halus (21 Des 2026)

Fayhsa: "Garis penghubungnya dibuat belokan satu atau dua kali
menuju tooltip dong biar terkesan gak kaku dan gak memotong
area lain, dibuat halus animasi penghubungnya" — sesudah v2.66
live, garis emas lurus diagonal dari pin ke kotak di pinggir
frame terasa kaku memotong wilayah lain. Perbaikan: garis SVG
<line> lurus diganti <path> kurva S dua belokan (Bezier kubik,
petaGarisKurvaV267): keluar kepala pin mendatar, melengkung
lembut di tengah, masuk sisi kotak mendatar rapi; titik kontrol
sejajar ujung masing-masing, jarak lengkung mengikuti jarak
pin-kotak (45%, maks 180px) dan dijaga tidak melewati ujung
seberang pada layar sempit/HP. Animasi penghubung halus: saat
tooltip muncul garis digambar mengalir dari pin ke tooltip
(draw-in stroke-dashoffset 0,55 dtk sekali per tooltip baru),
lalu putus-putus emasnya mengalir pelan searah pin -> tooltip
selama tampil (kelas .alir, dashoffset 9 -> 0 berulang);
tooltip baru/sembunyi membatalkan draw-in lama (token), hover
poligon mengikuti kursor tanpa draw-in ulang. Berlaku konsisten
hover/ketuk/fokus pin, hover poligon, dan rotasi saat peta diam
v2.52; peta digeser/zoom/resize kurva dihitung ulang tetap
berbelok menunjuk pin, pin keluar frame kotak + garis sembunyi
seperti v2.66. Bentuk kotak halus, isi ringkas, balloon bouncing
dan posisi pinggir frame v2.66 tidak berubah; garis tetap tipis
agak transparan + titik di kepala pin, pointer-events none.
Reduced-motion garis berbelok statis tanpa draw-in/aliran,
gelap/terang terbaca, cetak tanpa tooltip/garis. Login/loading
tidak disentuh.
Uji test-v267.

## Definisi v2.68 — Sorotan garis cahaya wilayah + tempo tooltip santai (21 Des 2026)

Fayhsa: "Area map yang di soror pake efek garis cahaya gitu
dong mengelilingi area, terus waktu tooltip muncul jangan
terlalu cepat" + "Waktu prpindahannya juga jangan buruburu" —
sesudah v2.67 live, wilayah yang disorot belum menonjol dan
tempo tooltip terasa buru-buru. Perbaikan sorotan: wilayah
aktif (hover/ketuk/fokus pin, hover poligon, giliran rotasi
diam) batas luar areanya dilingkungi garis cahaya emas yang
mengalir menyusuri keliling wilayah (overlay poligon batas
luar GeoJSON kecamatan/kelurahan, tidak interaktif, dash
bergerak + glow drop-shadow, menyala/memudar berangsur) dan
poligon wilayahnya bertepi emas berpendar lembut bertransisi
halus (sekecamatan = semua poligon kelurahannya); wilayah
lain tidak digelapkan, sorotan lama memudar bersih saat
pindah/hilang bersama tooltip, fallback tanpa GeoJSON tanpa
garis cahaya. Perbaikan tempo (lama -> baru): hover tampil
seketika -> menunggu 220ms (menyapu kursor tidak berkedip,
fokus keyboard tetap langsung), animasi masuk kotak
0,5 -> 0,85 dtk, ayunan balon 2,6 -> 3,4 dtk, draw-in garis
0,55 -> 0,95 dtk, aliran putus-putus 0,9 -> 1,6 dtk, pergi
hilang seketika -> memudar 0,45 dtk; rotasi diam menunggu
4 -> 6 dtk, tiap tooltip tampil 3,2 -> 5,2 dtk, pindah
seketika -> memudar + bernafas 0,9 dtk sebelum wilayah
berikutnya. Sentuh/geser/hover tetap menghentikan rotasi
seketika, hover pindah wilayah tidak terasa lag. Bentuk
kotak halus, isi ringkas, posisi pinggir frame, dan garis
kurva S v2.65-v2.67 tidak berubah. Reduced-motion garis
cahaya statis tanpa aliran dan tanpa animasi tempo,
gelap/terang terbaca, cetak tanpa tooltip/sorotan.
Login/loading tidak disentuh.
Uji test-v268.

## Definisi v2.69 — Asesmen PK RRI/Kriminogenik/ISPN terpasang di Monalisa (22 Des 2026)

Fayhsa mengirim blanko Litmas PB 2026 (RRI + Kebutuhan
Kriminogenik + ISPN + lembar persetujuan) dan master ISPN
(rumus penormaan + nilai 66 jenis tindak pidana, pilihan
kosong 0), menyetujui preview form, lalu: klien dipilih dari
data registrasi, foto otomatis nyambung Profil Klien,
asesmen dipilih untuk layanan yang terdaftar dan terintegrasi
risiko klien, dokumen print PDF A4 persis contoh berkop logo
Kemenimipas + warna tabel konsisten + nama/spesimen PK di
posisi petugas asesmen + tanda tangan klien modal layar penuh
tanpa hasil asesmen terlihat, "Ok di pasang di monalisa ya".
Pemasangan: `lib/asesmen-v269.js` satu sumber definisi +
hitung server (RRI A 10 soal kategori 0-6/7-11/12-15/16-17,
B/C/D ceklis; Kriminogenik 29 nomor/30 entri 7 faktor + B.1
+ B.2; ISPN 31 indikator 4 dimensi, penormaan dimensi x0,25,
total dimensi ((jumlah-4,17)/5,13)x0,5, lama ((bulan-68)/43)
x0,15, sisa ((bulan-35)/53)x0,2, tindak pidana ((jumlah
nilai-0,79)/0,22)x0,15, nilai final (total x10)+50,
rekomendasi Minimum/Medium/Maksimum/Super Maksimum, contoh
kosong 36,86 MINIMUM). Tabel baru `asesmen_klien` (migrasi
idempoten) menempel klien + kedudukan layanan terdaftar
(+ litmas/tugas bila dari Langkah Tugas), jawaban + demografi
+ hasil turunan + tanda tangan klien tersimpan, riwayat per
layanan tidak ditimpa. Endpoint definisi, daftar/simpan/ubah
asesmen per klien, tanda tangan klien, dokumen A4 per
instrumen/semua. Hanya PK caseload menulis (server menolak
PK lain/pejabat), pejabat membaca sesuai scope. Risiko
klien turunan asesmen lengkap terakhir (utama RRI, cadangan
ISPN lengkap), badge Rendah/Sedang/Tinggi dengan rincian
Sangat Tinggi/Super Maksimum tetap tampil; tanpa asesmen
lengkap nilai lama utuh. Foto klien Profil 360 dua arah,
spesimen PK Profil Saya, modal tanda tangan klien layar
penuh bersih skor. Logo Kemenimipas asli dari kop blanko
Fayhsa di `public/logo-kemenimipas.png` (biner, kirim
terpisah ke PC seperti foto gedung; fallback kop teks).
Login/loading tidak disentuh.
Uji test-v269.

## Definisi v2.70

Fayhsa 22 Des 2026 01:14 WIB: "Pada saat pelaksanaan tugas
tambahkan foto wawancara dengan klien dengan koordinatnya, foto
penjamin dengan koordinat, foto rt / rw atau perwakilan wilayah
dengan koordinat juga". Tiga foto pelaksanaan berkoordinat di
Tugas Saya → Langkah Tugas: Foto Wawancara Klien (utama, wajib
lanjut tahap — foto lama Foto Bukti Pelaksanaan tetap sah,
tugas lama tidak macet), Foto Penjamin dan Foto RT/RW
Perwakilan Wilayah (diminta, tampil checklist, tidak
menghalangi draft/anev). Koordinat per foto dari GPS perangkat
PK (tombol + otomatis saat foto dipilih, kamera langsung di
HP), cadangan EXIF GPS JPEG dibaca server kode sendiri sebelum
kompresi v2.59, atau manual; tersimpan lintang/bujur + sumber
GPS/EXIF/manual + waktu + akurasi (kolom dokumen, migrasi
idempoten, lama NULL terbaca). Tanpa koordinat diterima
tercatat jujur "koordinat tidak tercatat"; invalid ditolak.
Koreksi manual PK penulis lewat Langkah Tugas. Tampil
koordinat + waktu + tautan peta di Langkah Tugas/checklist/
Profil 360/Alur baca-saja peran berwenang; tidak masuk
WA/email/endpoint publik/audit (field koordinat sensitif di
audit, aktivitas tanpa nilai). Satu pintu upload, PK penulis
saja server, folder terklasifikasi, login/loading tidak
disentuh. Uji test-v270.

## Definisi v2.71

Koreksi Fayhsa 22 Des 2026 01:26 WIB: "Untuk form asesmen saat
pilih layanan terdaftar contoh [klien] pilihannya adalah cb
aktif, padahal klien tersebut masih litmas belum aktif program
cb, maka harusnya layanannya adalah litmas cb dong ya
pilihannya". Akar masalah: label pilihan layanan asesmen v2.69
dibangun dari program + status tersimpan kedudukan ("CB •
Aktif"), padahal episode Litmas memang tersimpan berstatus
Aktif dengan jenis "Litmas CB" — status tersimpan bukan status
program. Perbaikan: satu helper label turunan server
(asesmenLabelLayananV271) untuk pilihan layanan form asesmen
(Profil 360 tab Asesmen + Langkah Tugas), riwayat/detail
asesmen (layanan_label), dokumen hasil A4 (baris Layanan di
identitas), dan log aktivitas simpan. Episode berjenis Litmas
berlabel jenisnya (Litmas CB/PB/CMB); kedudukan program
pembimbingan (PB/CB/CMB/Diversi) berlabel "<program> Aktif"
hanya bila episode itu membuat klien Aktif Bimbingan menurut
definisi turunan existing (terdaftar ber-SK/penetapan +
kedudukanAktifBaru, ditolak Sidang TPP = Litmas <program> •
Tidak Aktif); belum aktif berlabel Litmas <program>; selesai/
berakhir berlabel program + statusnya. Layanan lain
(Pendampingan/Pengawasan/dst) label jenis + status seperti
sebelumnya. Permukaan lain (Profil 360 kedudukan, picker)
sudah memakai jenis + label status turunan v2.19, tidak ada
label keliru yang sama. Asesmen tetap menempel episode yang
sama (id tidak berubah, tanpa migrasi); label riwayat murni
turunan tahap episode sekarang — bila episode kemudian aktif
program, label riwayat mengikuti tahap terbaru secara jujur,
riwayat tidak dipindah. Aturan status turunan Aktif/Belum
Aktif Bimbingan tidak berubah. Sapuan semua kombinasi tahap
dikunci test (Litmas CB/PB/CMB/Diversi, Aktif PB/CB/CMB,
Berakhir, Ditolak, Pendampingan/Kerja Sosial/After Care/
Pengawasan). Tambahan Fayhsa 01:28 WIB: tombol Asesmen di
Tugas PK ketika pelaksanaan — tampil di baris tugas DIPROSES
Tugas Saya + panel Bukti Langkah Tugas, membuka form asesmen
yang sama dengan konteks klien + layanan terdaftar tugas
(kedudukan/litmas/tugas) terbawa otomatis; hanya PK penulis
caseload yang mengisi (server). Login/loading tidak disentuh.
Uji test-v271.

## Definisi v2.72

Keluhan Fayhsa 22 Des 2026 01:42 WIB: "File download asesmen
kok html ya bukan pdf?", lalu "Kalo gak print pdf langsung",
lalu koreksi arah 01:45 WIB: "Gapapa previewnya html kan masih
bisa diubah, kalo langsung dibuat pdf bukannya makan tempat
penyimpanan?". Pratinjau dokumen asesmen tetap HTML A4 (isi
mengikuti asesmen terakhir, masih bisa diubah), tetapi unduhan
sekarang berkas PDF sungguhan (application/pdf, nama
asesmen-<instrumen>-<id>.pdf) dan di modal pratinjau ada tombol
Cetak yang membuka dialog cetak peramban langsung dari dokumen
A4 bersih (@page A4 margin 16mm, bisa Simpan sebagai PDF) +
tombol Unduh PDF. PDF dibuat LOKAL sesaat saat diminta di
memori server (PDFKit, JS murni, lib/pdf-asesmen-v272.js) dan
langsung dikirim sebagai unduhan — TIDAK disimpan di disk/
server, tidak ada penumpukan berkas PDF di PC, data klien tidak
ke layanan luar. Satu model dokumen server
(asesmenModelDokumenV272) untuk pratinjau HTML dan PDF supaya
isi tidak dobel: kop logo Kemenimipas, RAHASIA, warna tabel
konsisten, centang jawaban (di PDF digambar vektor, Helvetica
tidak punya glyph-nya), total/kategori/tabel acuan, foto klien
(dikonversi/dikecilkan sharp bila ada), spesimen PK + tanda
tangan klien di posisinya, label layanan tahap v2.71.
Dependensi baru pdfkit di package.json — sesudah pull jalankan
npm install sekali di tiap instance (pola sharp v2.59); belum
terpasang = unduhan PDF menjawab jujur 503 + mengarahkan tombol
Cetak, pratinjau/cetak tetap jalan, tidak ada berkas rusak.
Keterangan "PDF dibuat saat itu juga dan tidak disimpan di
server" tampil di modal pratinjau. Unduhan HTML dokumen lain
(laporan/rekap Sidang TPP) tidak diubah. Login/loading tidak
disentuh. Uji test-v272.

## Definisi v2.73

Fayhsa 22 Des 2026 02:09 WIB bertanya "Jadi alurnya asesmen di
simpan dulu ya baru ttd klien?", asisten menawarkan tanda
tangan dulu baru simpan sekalian biar sekali jalan di depan
klien, Fayhsa menjawab "Iya gitu aja" (02:12 WIB). Tombol
Tanda Tangan Klien kini aktif sejak form asesmen baru dibuka
begitu klien + layanan terdaftar dipilih (sebelumnya nonaktif
sampai asesmen disimpan pertama kali); modal layar penuh
tetap hanya nama klien + pernyataan persetujuan + canvas jari
+ Hapus/Selesai, skor tidak terlihat sama sekali. Tanda
tangan yang diambil sebelum simpan ditahan di form
(ttdPending) dengan indikator "sudah diambil ✓ — tersimpan
bersamaan saat Simpan Asesmen ditekan (belum tersimpan sampai
saat itu)" dan tombol Hapus Tanda Tangan Klien; saat Simpan
ditekan gambar ikut terkirim (ttd_klien_data_url). Server
memvalidasi PNG (magic + ukuran, helper
asesmenValidasiTtdKlienV273 dipakai juga endpoint ttd-klien
lama) SEBELUM menulis apa pun, lalu menyimpan asesmen +
tanda tangan + segarkan risiko dalam satu transaksi
(jalankanTransaksi) — tanda tangan tidak valid = 400 dan
tidak ada asesmen yang tersimpan, gagal simpan tidak
meninggalkan tanda tangan yatim. PUT asesmen tersimpan juga
menerima ttd_klien_data_url/ttd_klien_hapus. Alur lama tetap:
asesmen tersimpan bisa tanda tangan ulang/ganti lewat modal
(endpoint ttd-klien langsung) dan hapus (DELETE). Keputusan
jawaban diubah sesudah klien tanda tangan: tanda tangan
tetap tersimpan dan tidak dikosongkan diam-diam — tanda
tangan itu persetujuan diwawancarai, bukan persetujuan hasil
skor yang memang tidak dilihat klien — form menampilkan
catatan jujur "jawaban diubah sesudah klien tanda tangan"
+ anjuran minta tanda tangan ulang bila perubahannya besar.
Canvas kosong kini ditolak di form sebelum Selesai. Nama
klien di modal diambil dari data registrasi form (bukan hanya
CUR_KLIEN) supaya benar juga dari Langkah Tugas. Hanya PK
caseload (server), audit/aktivitas tanpa isi gambar.
Login/loading tidak disentuh. Uji test-v273.

## Definisi v2.74

Fayhsa 22 Des 2026 02:16 WIB: "Dokumen asesmennya dibuat
terpisah aja". Dokumen gabungan "Dokumen A4" (instrumen=semua:
RRI + Kriminogenik + persetujuan + ISPN satu dokumen) dihapus
dari seluruh permukaan asesmen — baris riwayat tab Asesmen
Profil 360 (sebelumnya hanya tombol gabungan), baris dokumen
form asesmen, dan baris dokumen sesudah simpan. Yang ada hanya
empat dokumen terpisah per instrumen: RRI, Kebutuhan
Kriminogenik, ISPN, dan Lembar Persetujuan, lewat satu helper
tombolDokumenAsesmenTerpisahV274; masing-masing pratinjau HTML
A4 sendiri dengan tombol Cetak + Unduh PDF sendiri (pola
v2.72, PDF dibuat sesaat di memori tidak disimpan di server,
nama berkas asesmen-<instrumen>-<id>.pdf) dan judul pratinjau/
dokumen menyebut instrumennya. Tiap dokumen tetap lengkap
berdiri sendiri dari model dokumen yang sama, masing-masing
memakai kop surat sendiri yang lengkap (Fayhsa: "Masing-masing
pake kop ya") di pratinjau HTML, cetak, dan PDF: kop Bapas
Kelas I Jakarta Barat berlogo Kemenimipas asli + label
RAHASIA, identitas klien + label layanan
tahap benar (v2.71) + foto, tabel instrumen itu saja,
total/kategori/tabel acuan, spesimen PK + tanda tangan klien
di posisinya; Lembar Persetujuan tetap dokumen sendiri.
Endpoint GET /api/asesmen/:id/dokumen menutup pintu gabungan
di server: instrumen wajib salah satu rri/kriminogenik/ispn/
persetujuan; instrumen=semua, tanpa instrumen, atau tidak
dikenal ditolak 400 jujur ("Dokumen asesmen dibuat terpisah
per instrumen...") sesudah gerbang hak akses existing, jadi
PK bukan caseload tetap 403. Model dokumen tidak lagi punya
cabang gabungan. Isi/rumus asesmen, alur tanda tangan v2.73,
dan risiko klien tidak berubah. Logo Kemenimipas di kop
diperbesar atas kata Fayhsa ("Terus logo imipasnya di gedein
lagi dong"): pratinjau/cetak 72px menjadi 104px, PDF 58pt
menjadi 84pt (sekitar 29,6mm) dan diratakan tengah terhadap
teks kop bertingkat; aset asli 208x208px tetap tajam di A4.
Login/loading tidak disentuh. Uji test-v274.

## Definisi v2.75

Fayhsa 22 Des 2026 02:19 WIB: "Jadi sebelum klien ttd
tunjukkan dulu form consentnya baru ttd dia". Modal Tanda
Tangan Klien asesmen (sebelumnya langsung nama + pernyataan
singkat + canvas) menjadi dua langkah dalam modal layar
penuh yang sama. Langkah 1 — form consent: isi lembar
persetujuan lengkap yang akan ditandatangani klien (judul
LEMBAR PERSETUJUAN (INFORMED CONSENT), identitas klien dari
data registrasi — nama, tanggal lahir, jenis kelamin, nomor
register, status pidana, lokasi menjalani pidana — teks
persetujuan empat butir, penutup sadar/tanpa paksaan,
Jakarta + tanggal pelaksanaan dari isian form, nama petugas
PK), huruf besar terbaca nyaman di HP dan isi bisa digulir,
tanpa hasil/skor asesmen sama sekali; tombol "Saya sudah
membaca — Lanjut Tanda Tangan" dan Batal. Langkah 2 — tanda
tangan: canvas jari seperti sebelumnya + Hapus/Selesai,
tombol "Baca lagi persetujuan" kembali ke langkah 1 tanpa
menghilangkan coretan; canvas kosong tetap ditolak. Teks
consent satu sumber: konstanta CONSENT_ASESMEN di
lib/asesmen-v269.js dikirim server lewat
GET /api/asesmen/definisi untuk modal dan dipakai model
dokumen Lembar Persetujuan (pratinjau/cetak/PDF) — yang
dibaca klien persis yang tercetak, tidak ada dua teks yang
bisa drift; teks ringkas lama di modal dihapus. Alur simpan
v2.73 tidak berubah: tanda tangan sebelum simpan ditahan di
form dan ikut tersimpan sekali Simpan Asesmen (satu
transaksi, tidak ada ttd yatim), tanda tangan ulang/ganti
sesudah simpan juga melewati langkah consent dulu, catatan
jujur jawaban diubah sesudah ttd tetap ada, hanya PK
caseload (server). Login/loading tidak disentuh. Uji
test-v275.

## Definisi v2.76

Fayhsa 22 Des 2026 06:21 WIB mengutip blok identitas dokumen
asesmen (identitas klien, layanan, tujuan, tanggal, petugas,
catatan PENTING pedoman, judul penormaan ISPN) dan mengarahkan:
bagian itu dan foto tidak perlu pada ISPN dan surat pernyataan
persetujuan; untuk RRI dan Kriminogenik blok itu khusus halaman
pertama tanpa bagian lain, bagian lain mulai halaman kedua dan
seterusnya, foto di tengah di bawah kotak RAHASIA dengan jarak,
jangan terlalu mepet. Model dokumen kini menandai
halamanIdentitas hanya untuk rri/kriminogenik; identitas dan
penting null untuk ispn/persetujuan. Pratinjau HTML memakai
.halaman-identitas page-break-after + .foto-tengah margin
30px auto 26px; PDF menggambar foto terpusat 22pt di bawah
RAHASIA, identitas di bawah foto, PENTING, lalu addPage.
Demografi ISPN dan identitas consent tetap. Login/loading
tidak disentuh. Uji test-v276.

## Definisi v2.77

Fayhsa 22 Des 2026 06:21 WIB: "Tabel hasil asesmen di profil
dirapikan ya biar enak dilihat". Riwayat asesmen tab Asesmen
Profil Klien 360 yang sebelumnya daftar baris longgar menjadi
tabel rapi (table-wrap existing, header menempel, HP gulir
mendatar): Tanggal, Layanan berlabel tahap v2.71, RRI
skor + badge kategori, Kriminogenik total + badge kategori,
ISPN nilai final + badge rekomendasi (instrumen belum lengkap
menampilkan jumlah terjawab, tidak dikarang lengkap), Petugas,
TTD Klien Sudah/Belum, dan kolom Dokumen berisi Buka/Ubah atau
Lihat + empat tombol dokumen terpisah v2.74. Hasil dibaca dari
hasil_json yang sudah dikirim API asesmen klien; tidak ada
endpoint/data baru, hak akses tidak berubah. Login/loading
tidak disentuh. Uji test-v277.

## Definisi v2.78

Fayhsa 22 Des 2026 06:21 WIB: "Kemudian buatkan menu khusus
untuk asesmen seperti yang udah kamu buat yang tidak ada
kaitannya dengan klien terdaftar ya, jadi isinya manual deh,
tapi data pk tetap terisi otomatis, dan isian lain yang bisa
terisi otomatis dari data isian seperti umur setelah isi
tanggal lahir dan lainnya, ini tersimpan di tabel menu
asesmen tanpa klien terdaftar". Menu Asesmen Manual (grup
Litmas & Sidang) + modul matriks asesmen-manual: PK buat/ubah/
hapus hanya miliknya, pejabat/Admin TU lihat semua, lantai
server buat/ubah/hapus hanya PK. Tabel baru asesmen_manual
(migrasi idempoten) terpisah dari asesmen_klien: identitas_json
manual (nama wajib), jawaban/demografi/hasil sama seperti
asesmen terdaftar, foto_data_url hasil crop, tanda tangan
klien. Tidak ada klien_id/kedudukan_id, risiko klien tidak
disentuh. Form memakai tab instrumen yang sama
(asesmenTabsHTMLV278) dengan form terdaftar; identitas manual
di atasnya, petugas otomatis (nama, jenjang labelJabatanPK,
spesimen Profil Saya), umur turunan tanggal lahir terhadap
tanggal pelaksanaan (tampil langsung + di daftar/API),
skor/kategori/penormaan server. Foto manual unggah JPG/PNG/
WebP, geser jari/mouse + zoom slider di kotak 3:4, hasil crop
600x800 JPEG tersimpan menempel asesmen manual untuk halaman
identitas RRI/Kriminogenik; ISPN/Persetujuan tetap tanpa foto
(v2.76). Consent dulu sebelum ttd (v2.75) dengan identitas
manual terbaru, ttd sebelum simpan ikut sekali simpan dalam
satu transaksi (v2.73), ttd ulang/hapus endpoint manual.
Daftar riwayat tabel rapi pola v2.77 + cari nama/nomor/layanan/
petugas + hapus milik sendiri berkonfirmasi. Dokumen terpisah
per instrumen berkop logo, Cetak + Unduh PDF sesaat di memori
tidak disimpan, nama asesmen-manual-<instrumen>-<id>.pdf;
model dokumen yang sama ber-opsi manual (foto unggahan, label
layanan manual, jabatan petugas). Audit modul Asesmen Manual
tanpa nama/identitas/jawaban/foto/tanda tangan. Login/loading
tidak disentuh. Uji test-v278.

## Definisi v2.79

Verifikasi 2 Langkah sebagai pilihan di Profil Saya (Fayhsa
22 Des 2026: "Kasi pilihan aja di menu profil untuk verifikasi
2 langkah ya di monalisa", sesudah membahas Clerk — layanan
login luar dinilai tidak cocok untuk Monalisa lokal, dipilih
2FA lokal). Seksi Verifikasi 2 Langkah di modal Profil Saya
semua peran: belum aktif = penjelasan + tombol Aktifkan
(anjuran khusus Admin TU/Kepala Bapas tampil, tidak ada
paksaan peran mana pun); penyiapan menampilkan QR (encoder QR
lokal mode byte ECC M di lib/totp-v279.js, terverifikasi
terbaca jsQR vendor) + kunci manual SEKALI, aktivasi wajib
satu kode TOTP benar, lalu 8 kode cadangan sekali pakai
tampil sekali (server hanya menyimpan hash SHA-256-nya).
Aktif = status + sisa kode cadangan + form matikan wajib
password + kode saat ini (authenticator/kode cadangan).
Tabel baru user_2fa (migrasi idempoten): rahasia base32
server-side database lokal, aktif, hash kode cadangan,
counter terakhir (anti pakai ulang dalam jendela ±1 langkah),
hitungan gagal + kunci 5 menit sesudah 5 kode salah.
Login: tanpa 2FA persis seperti sebelumnya; ber-2FA sesudah
Username/NIP + password benar masuk sesi setengah jalan
pending2faUserId TANPA userId (requireAuth menolak semua API,
kedaluwarsa 5 menit), langkah kode tampil di kartu login yang
sama (form tidak muncul dua kali, loading hanya sesudah kode
benar, tombol Batal kembali ke login), kode cadangan yang
terpakai memberi tahu sisanya. Wajib ganti password tetap
sesudah 2FA tuntas; idle timeout 30 menit tidak berubah.
Admin TU mereset 2FA pengguna dari Manajemen User (badge
"2FA aktif" + tombol Reset 2FA berkonfirmasi, lantai
requireAdminTuSaja) untuk yang kehilangan HP; sesudah reset
login password saja dan aktivasi ulang sendiri. Audit:
aktivasi/mati/reset/login ber-2FA/login gagal kode tercatat
tanpa rahasia, kode, kode cadangan, atau password (cabang
audit khusus + field rahasia/cadangan sensitif). Tanpa
dependensi baru (crypto bawaan Node), tanpa layanan luar.
Uji test-v279.

## Definisi v2.80

Daftar Klien tidak lagi menghilangkan klien karena registrasi
baru (bug nyata 22 Des 2026, klien lama Litmas CB selesai tidak
muncul saat dicari): registrasi yang sudah DIBATALKAN
(dibatalkan_pada terisi, tahap bisa masih DITERIMA) tidak pernah
menyembunyikan klien dari Daftar Klien, dan pencarian nama/nomor
(?q=) tetap menemukan klien yang sedang di antrean registrasi
aktif. Daftar default tanpa pencarian tetap menyembunyikan
antrean registrasi aktif seperti semula (diurus menu
Registrasi); ?antrean=1 tetap hanya antrean aktif belum
dibatalkan. Sapuan pola sama: antrean Beranda + daftar
Registrasi sudah memakai registrasiTampil (dibatalkan = tahap
DIBATALKAN), picker konteks terdaftar tidak menyaring antrean.
Uji test-v280.

## Definisi v2.81

Label jenis penyerahan "SK PB" diganti "Reintegrasi" di semua
permukaan (form Wizard Registrasi/Assign Layanan, daftar,
detail, timeline, dasar hukum) karena reintegrasi bisa CB, PB,
CMB, atau Asimilasi (Fayhsa 22 Des 2026). Nilai tersimpan
SK_PB tidak diubah, data lama tetap terbaca. Uji test-v281.

## Definisi v2.82

Jenis dasar hukum tidak tumpang tindih: cukup "Reintegrasi"
saja (nilai lama SK_REINTEGRASI tetap terbaca). Penerbit
"Kementerian Hukum" diganti "Kementerian Imigrasi dan
Pemasyarakatan" termasuk migrasi data lama. Field Nomor
register Litmas, Nomor/Tanggal surat permintaan, dan
Nomor/Tanggal surat pelimpahan di Assign Layanan terisi
otomatis dari Litmas terakhir klien (Fayhsa 22 Des 2026).
Uji test-v282.

## Definisi v2.83

Login muat satu layar tanpa scrollbar (screenshot Fayhsa
22 Des 2026: kartu login ada scroll, tombol Masuk di tepi
bawah, kaki versi tidak terlihat). Akar: kartu dibatasi
max-height calc(100dvh - 196px) + overflow-y:auto padahal
isi kartu +-570px, di laptop 720px jatahnya cuma 524px.
Padding panggung dan jarak kartu dipadatkan bertingkat
mengikuti tinggi layar (<=760/600/480px desktop, HP
<=860px + <=700/600px), jatah kartu diperbesar, semua
elemen wajib tetap tampil (logo, field, tombol 50px,
catatan, kaki versi), scroll hanya jaring pengaman layar
sangat pendek tanpa scrollbar terlihat. Paten login utuh:
form sekali <1,2 dtk, gedung pan, tombol diam, field diam
saat klik v2.63, transisi halus v2.61, tanpa blink.
Uji test-v283.

## Definisi v2.84

Perbaikan dokumen hasil asesmen RRI (Fayhsa 22 Des 2026,
contoh asesmen-rri-1.pdf): logo Kemenimipas dinaikkan
sedikit; catatan PENTING di tengah; indentasi blok
identitas dimajukan supaya label dan titik dua sejajar;
akar tabel B/C/D keluar margin kanan adalah lebar sel span
dihitung dari indeks sel, diganti posisi kolom kumulatif
(garis tabel persis dalam margin); halaman isi RRI font
lebih kecil + margin atas/bawah hasil instrumen 34pt +
blok tanda tangan dipadatkan, total 3 halaman dan tanda
tangan petugas + klien tidak terpisah di halaman 4.
Instrumen lain tidak diubah ukurannya. Uji test-v284
(render PDF RRI sungguhan: 3 halaman, kanan maks tabel
dalam margin).

## Definisi v2.85

Dokumen RRI: Bagian B/C/D dan tanda tangan di halaman 3 saja
(Fayhsa 22 Des 2026). Susunan tetap 3 halaman: halaman 1
identitas, halaman 2 Bagian A + nilai total/kategori/tabel
acuan, halaman 3 Bagian B + C + D + tanda tangan petugas dan
klien. Pemisah halaman tegas (blok halaman-baru) sebelum
Bagian B di model dokumen, dirender PDF dan pratinjau HTML;
ukuran rapat v2.84 membuat B/C/D + tanda tangan muat satu
halaman. Instrumen lain tidak berubah. Uji test-v285 (render
PDF RRI sungguhan: 3 halaman, Bagian B tidak di halaman 2,
B/C/D + tanda tangan di halaman 3).

## Definisi v2.86

Susunan halaman dokumen Asesmen Kebutuhan Kriminogenik
(Fayhsa 22 Des 2026): halaman 1 identitas, halaman 2
Keluarga dan Pernikahan + Pendidikan dan Pekerjaan,
halaman 3 Penggunaan Narkotika, Obat-obatan Terlarang, dan
Konsumsi Alkohol + Hubungan Sosial, halaman 4 Waktu
Luang/Rekreasi + Manajemen Keuangan + Sikap
Anti-Sosial/Pandangan terhadap Tindak Kriminal sampai hasil
(total nilai keseluruhan + kategori), halaman 5 Tabel Acuan
Nilai Kategori Tingkat Kebutuhan Kriminogenik, halaman 6
Bagian B.1: Pertimbangan Tindak Pidana Tertentu, halaman 7
Bagian B.2: Pertimbangan Lain/Faktor Kebutuhan Tambahan +
tanda tangan petugas dan klien. Pemisah halaman tegas (blok
halaman-baru) di model dokumen, dirender PDF dan pratinjau
HTML; Kriminogenik memakai ukuran rapat seperti RRI v2.84
supaya tiap kelompok muat halamannya. RRI/ISPN tidak
berubah. Uji test-v286 (render PDF Kriminogenik sungguhan:
7 halaman, isi per halaman 3-7 sesuai susunan).

## Definisi v2.87

Dokumen ISPN (Fayhsa 22 Des 2026): kotak RAHASIA dihapus dari
dokumen ISPN saja (model tanpaRahasia, PDF + pratinjau HTML;
RRI/Kriminogenik/Persetujuan tetap ber-RAHASIA). Susunan 4
halaman: halaman 1 kop + data demografi bersih existing,
halaman 2 Variabel I. Dimensi Risiko — Dimensi Risiko
Keamanan (security) + Dimensi Risiko Keselamatan (safety),
halaman 3 Dimensi Risiko Stabilitas (stability) + Dimensi
Risiko Kemasyarakatan (society), halaman 4 Pembobotan
Dimensi Risiko sampai tanda tangan petugas dan klien
(termasuk Variabel II-IV, Penormaan Akhir, Rekomendasi,
Kesimpulan). Pemisah halaman tegas (blok halaman-baru) di
model dokumen; ISPN memakai ukuran rapat seperti RRI supaya
tiap kelompok muat halamannya. Uji test-v287 (render PDF
ISPN sungguhan: 4 halaman, isi per halaman, tanpa RAHASIA).

## Definisi v2.88

Dokumen Lembar Persetujuan (Informed Consent) asesmen
(Fayhsa 22 Des 2026): kotak RAHASIA dihilangkan dari lembar
persetujuan (model tanpaRahasia kini ISPN + Persetujuan),
dan tulisan "LEMBAR PERSETUJUAN (INFORMED CONSENT)" warna
hitam tanpa blok warna gelap di belakangnya (model
judulPolosV288, dirender PDF dan pratinjau HTML). Berlaku
lembar persetujuan saja; RRI/Kriminogenik tetap ber-RAHASIA
dengan judul berblok gelap seperti sekarang. Uji test-v288
(render PDF persetujuan sungguhan: tanpa RAHASIA, judul ada,
tanpa isian navy blok judul).

## Definisi v2.89

Profil Klien 360 dirapikan jadi user friendly, professional,
dan tertata (Fayhsa 22 Des 2026 18:38 WIB: "profil klien 360
di rapihin lagi dong dibuat bagus ya, jadi keliatan user
friendly professional dan tertata rapi dengan layout foto nama
dan keterangan lain terlihat menarik dan menonjol, garis antar
bagian tabel tab tombol, warna font dan ikon, dan responsives
pastinya"). Kepala profil: kartu beraksen garis navy-emas,
foto klien besar 116px berbingkai emas (crop + pratinjau +
fallback inisial existing), eyebrow Profil Klien 360, nama
31px jelas + badge residivis/contoh, badge Aktif/Belum Aktif
Bimbingan + risiko + periode, grid keterangan kunci No
Registrasi/Kategori/PK Penanggung Jawab (+jabatan)/Layanan
Berjalan, aksi utama (Alih PK/Cetak/Arsip) sejajar min 44px,
panel Alur proses berbingkai. Tab Ringkasan/Litmas/
Pendampingan Anak/Jadwal & Bimbingan/Asesmen/Dokumen/Timeline
berwadah pill berikon SVG seragam + lencana hitungan, tab aktif
navy beraksen emas, role tab + aria-selected. Seluruh isi tab
disapu satu bahasa visual: judul berpisah garis, divider
beraksen emas, baris daftar berhover lembut, kartu Ringkasan
Identitas/Penjamin/Perkara/PK Penanggung Jawab/Program/
Tahapan label-nilai bergaris putus halus, tabel penjamin +
hasil asesmen header canvas-soft menempel, garis konsisten,
baris selang-seling + hover emas lembut, gulir mendatar di HP,
keadaan kosong berbingkai putus, timeline dan form dokumen
seirama. Gaya dilingkupi kelas .p360-* di akhir style.css
(layar lain tidak berubah), navy-emas + token tema existing,
mode gelap/terang, cetak terang, responsif desktop/tablet/HP
(keterangan 4/2/1 kolom, foto+nama tetap menonjol, tombol HP
besar), tanpa library/efek berat baru. Hanya presentasi:
data/API, label status turunan, hak akses, alur, dan
login/loading tidak disentuh. Uji test-v289.

## Definisi v2.90

Audit dan hilangkan info dobel di Profil Klien 360 (Fayhsa
22 Des 2026 18:50 WIB: "Jangan ada info yang double ya"),
menyusul perapihan v2.89 yang grid keterangan kuncinya
mengulang info kartu Ringkasan. Prinsip: tiap info tampil
sekali per tampilan di tempat paling tepat — kepala profil
untuk identitas + status ringkas, kartu/tab untuk rincian;
konteks antar-tab dan rincian per episode/tugas/asesmen
bukan dobel. Dibuang: eyebrow Profil Klien 360 (dobel judul
halaman), baris Residivis kartu Identitas (badge kepala),
kartu PK Penanggung Jawab Ringkasan (grid kepala, kosong =
"Belum ada PK tercatat"), kartu Penjamin ringkas grid
Ringkasan (satu pintu section Penjamin; pernyataan diterima
pindah ke tabel, data sebagian Litmas tampil di section
bila belum ada baris penjamin), program/periode/PK/risiko
kartu Program & Pembimbingan (tinggal masa pengawasan),
tahapan pidana + tahap bimbingan kartu Tahapan Pidana
(tinggal Catatan; tahapan per episode di Riwayat Kedudukan,
tahap di section Tahap Bimbingan), periode + risiko section
Tahap Bimbingan, badge Aktif + Aktif Bimbingan ganda, no. SK
lama berulang tiap baris kedudukan (sekali di kartu Perkara),
notice residivis ganda, label Berakhir — Arsip berulang di
notice, "Langkah saat ini" stepper, tombol + Tambah Jadwal
dobel keadaan kosong. Label kategori tindak pidana
diperjelas. Tidak ada info hilang, data/API/aturan bisnis/
hak akses/login tidak berubah, tampilan v2.89 tetap.
Uji test-v290.

## Definisi v2.91

Foto klien di sebelah kanan kepala Profil Klien 360, lebih
besar, dalam gradasi setengah lingkaran oval berbayangan
menggelap kanan bawah (Fayhsa 22 Des 2026 19:36 WIB: "Foto
klien sebelah kanan aja tuh, banyak space jadi bisa dibuat
lebih besar fotonya dan gunakan gradasi setengah lingkaran
berbentuk oval yang didalamnya terdapat foto klien dan
berikan bayangan menggelap di kanan bawah pada lingkaran").
Identitas mengisi sisi kiri: nama + badge status/risiko/
periode, grid keterangan kunci 2x2 (4 kolom layar sangat
lebar), aksi Alih PK/Cetak/Arsip sebaris di bawah keterangan.
Foto 152x184px desktop (dari 116px) berbentuk oval di dalam
oval gradasi navy-emas .p360-foto-oval, bingkai emas mengikuti
oval, bayangan jatuh kanan bawah + gradasi penggelap kanan
bawah oval; tombol Ganti/Hapus Foto di bawah oval. Crop
geser-zoom, pratinjau klik, fallback inisial, panel alur,
tujuh tab, dan info sekali v2.90 utuh. Responsif: 132x160px
tablet, 112x136px <=860px, HP foto 104x126px tetap di kanan
menumpuk di bawah identitas dengan tombol foto di sampingnya,
92x112px HP sempit; mode gelap gradasi/bayangan disesuaikan,
cetak terang oval berbingkai emas tanpa bayangan. CSS saja,
tanpa library baru; data/API/aturan bisnis/hak akses/login
tidak berubah. Uji test-v291.

## Definisi v2.92

Bingkai foto Profil Klien 360 model ID card disesuaikan
Monalisa + posisi mobile sama desktop + tombol foto sesudah
klik (Fayhsa 22 Des 2026 20:02 WIB, referensi gambar ID card
dua sisi foto bulat besar dalam lengkung warna bercincin
tebal: "Model bingkai fotonya dibuat menarik gitu dan
disesuaikan di monalisa ya, tanpa embel2 hanya bingkai dan
foto, terus yang sekarang kalo tampilan mobile fotonya jadi
dibawah tombol cetak gak kayak versi dekstop posisinya, terus
untuk tombol hapus dan ganti foto adanya setelah foto di
klik ya"). Foto bulat besar 168px desktop tetap di kanan,
dalam cincin tebal gradasi navy-emas .p360-foto-bingkai +
lengkung gradasi menyapu dari atas ala ID card (navy-emas
Monalisa, bukan oranye referensi), bayangan halus kanan
bawah, tanpa dekorasi lain — hanya bingkai dan foto.
Fallback inisial dalam bingkai sama, crop geser-zoom existing
tetap jalan. Tombol Ganti/Unggah + Hapus Foto tidak lagi
permanen di kepala profil: klik foto membuka tampilan foto
(pratinjau existing bukaPreviewFile diperluas opsi fotoKlien;
belum ada foto = modal inisial berbingkai sama + keterangan
"Belum ada foto klien.") dan tombol foto hanya di dalamnya,
hanya untuk yang berhak (boleh_upload_foto dari server; yang
tidak berhak hanya pratinjau + Download), hapus menutup modal
lalu profil dimuat ulang. Mobile <=640px grid sama seperti
desktop: kembali/nama/status di kiri, foto kanan sejajar
diperkecil 104px (88px <=420px), grid keterangan 2 kolom +
tombol aksi melebar di bawahnya — foto tidak lagi jatuh di
bawah tombol cetak. Tablet 144px/120px, gelap gradasi +
bayangan disesuaikan, cetak terang berbingkai emas tanpa
bayangan/lengkung. Info sekali v2.90, panel alur, tujuh tab
utuh; data/API/aturan bisnis/hak akses/login tidak berubah,
tanpa library baru. Uji test-v292.

## Definisi v2.93

Penghilang background foto klien otomatis bergradasi Monalisa
(Fayhsa 22 Des 2026 20:21 WIB: "Yaah mungkin gradasi warna
sesuai monalisa aja", menjawab tawaran background foto klien
otomatis dihilangkan saat unggah diganti gradasi warna sesuai
Monalisa dengan pratinjau hasil sebelum disimpan dan pilihan
pakai foto asli bila hasil jelek, diproses lokal di server PC
tanpa mengirim foto klien ke layanan luar mana pun). Model
segmentasi orang MODNet (Apache-2.0, berkas model.onnx penuh
25,9 MB — varian quantized 6,6 MB terbukti rusak di uji,
tidak dipakai) jalan offline di server lewat onnxruntime-web
1.31.1 (WASM satu utas, optionalDependencies; inferensi
sekitar 3 detik di uji, sesi dimuat sekali lalu di-cache,
antrean satu per satu). Model biner tidak ikut push teks:
ditaruh sekali di folder model/modnet.onnx di PC (diabaikan
git) atau path env MONALISA_MODEL_BACKGROUND; selama model/
paket belum terpasang endpoint menjawab jujur belum-aktif dan
unggah foto asli tetap jalan persis seperti sebelumnya.
Alur: sesudah crop geser-zoom existing, hasil crop dikirim ke
POST /api/klien/:id/foto/pratinjau-background (gerbang hak
sama unggah foto klien, tidak menyimpan apa pun), server
menghilangkan background dan menempel orang di atas gradasi
navy-emas Monalisa (lib/hapus-background-v293.js, satu
sumber); pratinjau banding asli vs hasil di modal yang sama,
pemakai memilih "Pakai hasil ini" atau "Pakai foto asli"
atau Kembali mengatur crop, yang dipilih diunggah lewat
endpoint foto existing (satu sumber Profil 360/asesmen/kartu,
kompresi v2.59 tetap berlaku). Semua pintu foto klien lewat
editor crop yang sama (Profil 360 klik foto, tab Asesmen)
otomatis tersapu; Asesmen Manual tombol Hapus Background +
panel banding inline di form (modal tunggal, isian tidak
hilang) lewat POST /api/asesmen-manual/foto/pratinjau-background
hanya PK. Foto profil pegawai TIDAK diubah (target profil
editor yang sama tetap foto asli — yang diminta Fayhsa foto
klien). Orang tidak terdeteksi jelas (rata matte di luar
0,03-0,97) / gagal proses dijawab jujur, foto asli tetap bisa
disimpan, tidak ada unggahan hilang. Foto lama tidak diubah
massal. Uji test-v293.

## Definisi v2.94

Login ringan + gradasi oval dihapus (Fayhsa 22 Des 2026
20:24 WIB: "Di versi 292 loginnya berat benr deh terus
gradasi bentuk oval dihilangin aja"). Diagnosis terukur:
layar login memuat index +-88 KB + style.css +-238 KB
(render-blocking) + app.js +-1,19 MB (gzip +-310 KB) +
vendor, tiga preload logo (logo-mark + logo-mark-light
masing-masing 88 KB mentah/+-65 KB gzip berisi PNG tertanam
787x927 padahal tampil maks 56px, logo putih 22 KB),
favicon 88 KB PNG yang sama, foto gedung 164 KB; semua
no-store sehingga terunduh ulang tiap buka; pan gedung
digambar tiap frame 60fps untuk dua layar auth sekaligus.
Perbaikan: PNG tertanam logo-mark/logo-mark-light/favicon/
logo diperkecil ke lebar 256 palet (88 KB -> +-5 KB per
berkas, logo asli sama), preload hanya logo putih layar
login, script vendor/config-instansi/hari-libur/app.js
defer berurutan tetap, foto gedung decoding async +
fetchpriority high, pan gedung maks +-30fps (paten v2.49)
dan hanya img layar auth yang terlihat. Muatan login
+-819 KB -> +-627 KB gzip (-23%); sisa terbesar app.js
utuh (tidak dipecah — risiko alur login/sesi). Paten login
utuh: kutipan PASTI, form sekali penuh <1,2 dtk, tombol
Masuk diam, gedung pan berhenti sesaat saat mengetik
(damping v2.61), transisi form-loading-Beranda satu kurva,
loading hanya sesudah login, sesi idle 30 menit, 2FA
v2.79, login Username/NIP. Gradasi oval v2.91: blok CSS
.p360-foto-oval dihapus bersih seluruhnya (termasuk gelap/
mobile/cetak) + komentar sisa app.js; kelas itu sudah
tidak dipakai markup sejak bingkai ID card v2.92, jadi
yang berubah kode mati hilang, bukan tampilan — aturan
layout kepala Profil 360 yang masih dipakai dipertahankan
ramping (identitas kiri, foto kanan sejajar, grid
keterangan 2 kolom/4 kolom layar lebar, aksi sebaris,
gap bertingkat), bingkai cincin + lengkung ID card v2.92
dan gradasi background foto hasil v2.93 tetap, info sekali
v2.90 tetap. Data/API/aturan bisnis/hak akses tidak
berubah. Uji test-v294.

## Definisi v2.95

Lengkung oval gradasi di atas foto Profil Klien 360
dihapus (Fayhsa 22 Des 2026 21:15 WIB: "Tuh diatas
fotonya masih ada ovalnya sih" + screenshot HP).
Koreksi atas v2.94: oval yang dimaksud Fayhsa sejak
"gradasi bentuk oval dihilangin aja" (20:24 WIB) adalah
bentuk oval gradasi navy-emas besar menyapu dari atas
foto klien di screenshot — lengkung pseudo-element
::before bingkai ID card v2.92 (inset -30% -16% auto
-38%, tinggi 82%, gradasi 138deg navy-emas) — sedangkan
v2.94 hanya menghapus blok .p360-foto-oval v2.91 yang
sudah tidak dipakai markup sejak v2.92 (kode mati,
tampilan tidak berubah), sehingga oval terlihat itu
masih ada di v2.94 live. Perbaikan v2.95: aturan
.p360-foto-bingkai::before dihapus seluruhnya (utama,
varian gelap, dan penonaktif cetaknya), komentar blok
v2.92 diperbarui, padding pembungkus foto yang semula
menampung lengkung dirampingkan (desktop/tablet/HP/
cetak). Yang tinggal bersih hanya bingkai cincin tebal
gradasi navy-emas mengelilingi foto bulat + foto (fallback
inisial dalam bingkai sama), sesuai kata Fayhsa "tanpa
embel2 hanya bingkai dan foto". Tidak berubah: foto kanan
sejajar identitas di HP seperti screenshot, nama/badge/
grid keterangan/tombol Cetak, klik foto tombol
Ganti/Hapus di pratinjau, background foto gradasi v2.93,
login ringan v2.94, info sekali v2.90, data/API/aturan
bisnis/hak akses. Uji test-v295.

## Definisi v2.96

Hapus background foto klien diperbaiki di Windows
(Fayhsa 22 Des 2026 21:21 WIB melaporkan pesan persis
"Background gagal dihilangkan. Foto asli tetap bisa
disimpan. Pilih foto asli untuk disimpan, atau kembali
mengatur posisi foto." — cabang kode 'gagal' v2.93).
Log service tidak bisa dibaca: NSSM kedua instance
(Monalisa + MonalisaMigrasi) tidak punya AppStdout/
AppStderr sehingga output console Node hilang, tidak ada
berkas .log di folder instance. Error direproduksi
manual via SSH di PC dengan foto samaran 512x512:
gagal 89 ms sebelum inferensi, console.warn persis
"v2.93: hapus background gagal: no available backend
found. ERR: [wasm] Error [ERR_UNSUPPORTED_ESM_URL_SCHEME]:
Only URLs with a scheme in: file, data, and node are
supported by the default ESM loader. On Windows, absolute
paths must be valid file:// URLs. Received protocol 'd:'".
Penyebab: lib/hapus-background-v293.js mengisi
ort.env.wasm.wasmPaths dengan path Windows mentah
D:\Muse\Monalisa\node_modules\onnxruntime-web\dist\;
loader ESM Node menafsirkannya URL berprotokol 'd:' dan
backend WASM gagal dimuat saat InferenceSession.create.
Di Linux uji lokal path mentah jalan, jadi cacat khusus
Windows ini lolos uji v2.93. Model dan paket di PC
terbukti lengkap kedua instance (model/modnet.onnx
25.888.640 byte, onnxruntime-web 1.31.1, Node v24.6.0);
sharp SVG gradasi + composite di PC terbukti jalan.
Perbaikan v2.96: wasmPaths = pathToFileURL(dist +
path.sep).href, model dibaca fs.readFileSync sebagai
Buffer (bukan path string), kegagalan dicatat stack
penuh. Alur crop -> banding asli vs gradasi -> pilihan
simpan, pesan jujur belum-aktif/tidak-terdeteksi/gagal,
foto asli selalu bisa disimpan: tidak berubah. Uji
test-v296 (inferensi nyata foto samaran + kasus
wasmPaths file://).

## Definisi v2.97

Stamp logo Monalisa transparan pada foto klien hasil proses
background (Fayhsa 22 Des 2026 21:38 WIB: "Bukan maksudnya
setelah foto di proses kasi stamp gitu atau bayangan logo
monalisa yang transparant tapi foto masih tampak jelas ya"
— menjawab pertanyaan branding logo Monalisa; yang dimaksud
stamp pada foto hasil proses, bukan kop dokumen resmi).
Keputusan penempatan: bayangan logo besar di BELAKANG orang,
bukan stamp kecil di pojok menimpa foto — logo putih asli
public/logo-mark-putih.svg (aset asli v1.60, tidak digambar
ulang) dirender selebar 72% sisi terpendek foto, alpha 16%,
tengah agak ke atas di belakang kepala/bahu, urutan lapisan
gradasi navy-emas -> stamp -> orang di
lib/hapus-background-v293.js (lapisanStampV297). Wajah dan
foto tidak tertutup sama sekali sehingga tetap tampak jelas
di bingkai cincin Profil 360 ukuran kecil maupun cetak
dokumen asesmen/kartu/orientasi (satu sumber foto sama);
bayangan segi enam M terbaca di latar sekeliling orang.
Semua pintu hasil proses tersapu karena satu helper
jawabPratinjauBackgroundV293: Profil 360 klik foto
Ganti/Unggah, tab Asesmen Ganti Foto Klien, Asesmen Manual
Hapus Background; pratinjau banding asli vs hasil
menampilkan hasil akhir ber-stamp persis yang tersimpan,
label kedua pintu "Background gradasi + stamp logo
Monalisa", pesan simpan hasil menyebut stamp. Foto asli
pilihan petugas tetap tanpa stamp (blob asli existing),
foto lama tidak diubah massal, foto profil pegawai tidak
disentuh. Logo gagal dibaca tidak menggagalkan proses:
hasil gradasi tanpa stamp dikembalikan + console.warn log.
Lokal penuh, gagal proses jujur v2.96, kompresi v2.59,
data/API/hak akses/login tidak berubah. Uji test-v297
(stamp terukur alpha/ukuran/posisi, inferensi nyata foto
samaran: bayangan logo lebih terang dari gradasi polos di
latar atas kepala, wajah tengah tetap utuh, sandbox
v2.97 + kedua endpoint pratinjau 401 tanpa login).

## Definisi v2.98

Cetak Laporan Klien Profil 360 dirapikan jadi dokumen A4
professional (Fayhsa 22 Des 2026 21:55 WIB: "Kita rapihin
ini yuk" + PDF hasil cetak tombol Cetak Laporan Klien Ini;
screenshot/PDF-nya ground truth). Cacat cetakan lama dialog
peramban: kepala/kaki bawaan peramban ikut tercetak (judul
+ URL profil aplikasi di atas, "1 of 2" + tanggal/jam di
bawah — alamat aplikasi tersebar di cetakan), kop hanya
teks tanpa logo Kemenimipas asli/garis kop, foto kecil
berlabel, lebar kolom label tabel tidak konsisten antar
bagian, judul Litmas tertinggal di kaki halaman 1 sedang
tabelnya di halaman 2, tabel Litmas/Jadwal sempit
patah-patah, keterangan jadwal turunan berulang panjang
tiap baris, catatan kaki dobel dua paragraf seisi, "Pasal
No." menggantung bila nomor pasal kosong. Sekarang pola
dokumen asesmen v2.72: tombol Cetak Laporan Klien Ini
membuka pratinjau HTML A4 dari SATU model dokumen server
(laporanKlienModelV298) berkop resmi logo Kemenimipas asli
+ garis kop navy-emas, kepala foto klien menonjol (hasil
background gradasi + stamp bila ada; belum ada foto =
placeholder inisial) + nama + badge status/risiko + grid
keterangan kunci No Registrasi/Kategori/PK Penanggung
Jawab/Layanan Berjalan seperti kepala Profil 360, info
tidak dobel dengan isi (Identitas tanpa Nama, Program
hanya periode); bagian Identitas/Program & Pembimbingan/
Perkara/Penjamin judul beraksen emas, tabel label-nilai
satu lebar label konsisten 168px/pt, baris kosong tidak
dicetak, "Pasal No." dibersihkan tampil apa adanya;
tabel Litmas/Jadwal kolom lega berasio tetap, keterangan
turunan diringkas sekali sebagai catatan awal bagian
(per baris tinggal keterangan khususnya, mis. geseran hari
libur), judul bagian tidak yatim (pindah bersama isi
pertamanya), catatan kaki SATU saja, kaki halaman buatan
aplikasi (Dicetak dari MONALISA + tanggal, Halaman X dari
Y) tanpa URL/kepala peramban. Unduh PDF = PDF sungguhan
dibuat lokal sesaat di memori (lib/pdf-laporan-klien-
v298.js PDFKit pola v2.72, tidak disimpan, data klien
tidak ke layanan luar); pdfkit belum terpasang = 503 jujur
+ arahkan Cetak. Hak akses sama persis membuka Profil 360
(getKlienFor, PK hanya caseload-nya), data/API/aturan
bisnis tidak berubah, dokumen asesmen paten tidak
disentuh. Sapuan cetak sejenis: catatan kaki generik
cetakDokumenHTML tidak lagi dobel bila dokumennya sudah
punya catatan seisi, CSS print label dua kolom konsisten
+ judul tidak yatim; sisa interpolasi model.rapatV284 yang
nyasar di lima template cetak server non-asesmen (Rekap
Absensi + Laporan Sidang TPP, sprint, surat tugas, dokumen
pembimbingan orientasi/kartu — endpoint-nya ReferenceError)
dihapus, yang sah hanya dokumen asesmen. Temuan belum
diubah: unduhan Laporan/Rekap Sidang TPP dan Dokumen
Orientasi/Kartu Pembimbingan masih berkas HTML (pratinjau +
cetak peramban jalan lagi sesudah perbaikan di atas, belum
PDF sungguhan pola v2.72). Uji test-v298 (model/PDF data
samaran: kop logo, kepala, label konsisten, judul tidak
yatim, catatan sekali, tanpa URL, sandbox hak akses
Admin/PK caseload/PK lain 403/tanpa login 401).

## Definisi v2.99

Pos-el kop surat diganti jadi bapas.jakbar@kemenimipas.go.id
(Fayhsa 22 Des 2026 22:26 WIB: "pos elnya aja yang di ganti
ya" — hanya pos-el, laman bapasjakbar.kemenkumham.go.id
tetap). Sebelumnya kop memakai bapasbarat.dki@gmail.com:
bawaan lib/config-instansi.js plus teks tertanam di kop
asesmen pratinjau HTML (server.js asesmenDokumenHTMLV269)
dan PDF asesmen (lib/pdf-asesmen-v272.js). Sekarang satu
sumber config instansi: bawaan email =
bapas.jakbar@kemenimipas.go.id; Laporan Klien v2.98 dan
sprint/surat tugas sudah membaca INSTANSI.email; kop
asesmen membawa laman (INSTANSI.website tanpa skema) +
posel (INSTANSI.email) lewat model.kop
asesmenModelDokumenV272, dirender pratinjau HTML dan PDF
dari model yang sama (baris kosong bila config
mengosongkannya). Nol sisa bapasbarat.dki@gmail.com di
permukaan kop mana pun (cetakan generik app.js tidak
memuat pos-el). Email otomatis Resend
monalisa@elbar.my.id dan email pegawai/PK tidak diubah.
Catatan: config-instansi.json lokal di PC bisa menimpa
bawaan per-field; bila berkas itu di PC memuat email lama,
kop tetap menampilkan nilai lokal sampai diubah lewat SSH
atas kata Fayhsa — paket ini tidak mengubah berkas PC.
Uji test-v299 (config bawaan + gabung config lokal,
sapuan nol gmail lama, laman tetap, sandbox pratinjau
Laporan Klien + config publik ber-pos-el baru, login
tidak disentuh).

## Definisi v3.00

Dua permintaan Fayhsa 22 Des 2026 malam digabung satu paket.
(1) 22:44 WIB: "versi aplikasinya juga di munculin setlah
login ya" — nomor versi satu sumber APP_VERSION (public/
app.js, kini v3.00) tampil permanen sesudah login: kaki
sidebar di bawah tombol Keluar (.side-versi, desktop +
drawer HP sama) dan kaki halaman .app-foot (.foot-versi),
kecil halus bahasa desain Monalisa (sidebar navy-emas sama
gelap/terang, kaki halaman token tema, cetak tersembunyi
aturan print existing). Semua permukaan [data-app-version]
diisi satu tempat di app.js; kaki kartu login/ganti
password + overlay loading sesudah login tetap persis.
Hanya nomor versi, tanpa detail internal (pengecualian
sadar Fayhsa sejak login, kini diperluas sesudah login).
(2) 22:43 WIB: "ohya pendampingan itu bukan hanya untuk
anak ya nantinya untuk dewasa juga", 22:44 WIB "bangun
sekarang aja deh" — Pendampingan untuk Anak dan Dewasa.
Pemeriksaan: assign layanan pendampingan (Pendampingan
Kepolisian/Kejaksaan/Pengadilan + Diversi, wizard
Registrasi) dan daftar/detail menu Pendampingan memang
tidak pernah terkunci kategori klien di server/UI; yang
anak-saja adalah label dan statistik. Yang diubah: label
menu sidebar + judul halaman + kartu menu + tab Profil 360
+ modul matriks Hak Akses jadi "Pendampingan", deskripsi
"Pendampingan anak dan dewasa di Kepolisian, Kejaksaan,
Pengadilan, dan Diversi", placeholder cari "nama klien",
kolom tabel Nama Klien + badge Kategori Anak/Dewasa,
filter kategori Anak/Dewasa di toolbar menu (server
GET /api/pendampingan?kategori= menyaring k.kategori,
nilai lain diabaikan), label kelompok referensi
PENDAMPINGAN_ANAK tampil "Pendampingan" (kode lama tetap).
Seed jenis_litmas PENDAMPINGAN nama "Pendampingan"
kategori Umum; migrateV300 label idempoten DB lama (nama
'Pendampingan Anak' persis -> 'Pendampingan' + kategori
Umum; nama_litmas referensi berakhiran
'(Pendampingan Anak)' -> '(Pendampingan)'). Statistik
publik laporan harian: pendampingan_anak kini benar-benar
hanya klien Anak, field baru pendampingan_dewasa bentuk
sama (per_tahap + berhasil_diversi + total) untuk Dewasa;
infografis pendampingan sudah per kategori sejak v2.28.
Hak akses/peran sama (buat pendampingan hanya Registrasi/
Admin TU lewat Assign Layanan, PK hanya caseload sendiri,
semua PK anak/dewasa), data pendampingan anak existing
tidak berubah, alur anak utuh. Diversi secara substansi
tetap anak; sistem tidak mengunci pilihan layanannya.
Uji test-v300 (versi sesudah login desktop+HP satu sumber,
login/loading utuh, label Pendampingan nol anak-saja di
permukaan, sandbox assign pendampingan klien Dewasa +
Anak existing utuh + filter kategori + statistik per
kategori).

## Definisi v3.01

Keputusan Fayhsa 22 Des 2026 malam (23:16 WIB, "kepala aja
deh"): Kepala Bapas bisa mereset verifikasi 2 langkah akun
Admin TU yang terkunci (HP authenticator rusak + kode
cadangan habis), supaya Admin TU tidak terkunci permanen
karena tidak ada Admin lain yang bisa meresetnya. Cakupan
dipilih paling sempit yang menyelesaikan masalah: Kepala
HANYA akun Admin TU (user lain tetap direset Admin TU
seperti v2.79), tombol Reset 2FA di Manajemen User Kepala
hanya muncul di baris Admin TU ber-2FA aktif, dan Kepala
tidak ikut bisa tambah/ubah user, reset password, peran
tambahan, atau hak akses (gerbang requireAdminTuSaja tetap,
matriks users ubah tetap Admin TU; pengecualian lantai hanya
endpoint POST /api/users/:id/reset-2fa). Reset diri sendiri
lewat jalur ini ditolak untuk semua peran — sesi yang dicuri
tidak boleh mematikan 2FA pemiliknya; matikan sendiri tetap
Profil Saya wajib password + kode, Admin TU terkunci
direset Kepala, Kepala terkunci direset Admin TU. Audit
tercatat pelaku + target tanpa rahasia/kode. Profil Saya
Admin TU yang kode cadangannya habis kini diarahkan minta
Kepala Bapas. Uji test-v301 bagian (f): Kepala reset Admin
TU berhasil + login password saja, Kepala reset PK/diri
sendiri 403 baris utuh, PK 403, kelola user lain oleh Kepala
semua 403, Admin TU reset user lain tetap jalan, Admin TU
reset diri sendiri 403, audit pelaku Kepala + Admin tanpa
rahasia.

Keputusan Fayhsa 22 Des 2026 malam (23:00 WIB): registrasi
klien LAMA dengan penjamin LAMA yang belum di-assign layanan
dan belum ditunjuk PK-nya "mending gak usah disimpan" —
kecuali klien BARU dan penjamin BARU. Janji asisten yang
dibangun persis: wizard klien lama + penjamin lama baru
menulis registrasi saat Assign Layanan + Penunjukan PK
selesai; wizard klien baru/penjamin baru tetap menyimpan per
tab seperti sebelumnya (data baru jangan hilang, antrean bisa
dilanjutkan). Sebelumnya memilih klien lama di tab Data
Klien langsung melahirkan baris registrasi/antrean dan
memilih penjamin lama langsung mengaktifkannya di server,
jadi wizard yang ditinggal meninggalkan antrean hantu dan
mengubah penjamin aktif klien lama. Sekarang (public/app.js):
keadaan tunda-simpan regWizTundaSimpan (wizard baru, klien
existing dipilih, belum ada baris registrasi, bukan mode
Ubah/lanjutkan) — memilih klien lama (termasuk beralih dari
NIK duplikat), memilih penjamin lama ("Pakai penjamin ini"),
dan melewati penjamin beralasan hanya dicatat lokal di REGW;
judul wizard "(belum tersimpan)", pemberitahuan di tab Data
Klien/Penjamin/Assign, tombol "Assign saja" disembunyikan di
jalur ini (layanan berikutnya lewat Registrasi Baru sesudah
selesai). Penulisan sekali jalan atomik saat tombol Assign
Layanan + Penunjukan PK & Selesaikan: validasi penyerahan
lokal, unggah dokumen usulan wajib (satu pintu existing),
lalu POST /api/registrasi/wizard-atomik satu transaksi
(registrasi + ikatan klien lama + penjamin lama terpilih
diaktifkan / alasan lewati + Assign Layanan + Penunjukan PK
+ SELESAI, kunci idempoten sesi wizard); gagal di tengah
rollback penuh. Server (server.js): gerbang wizard-atomik
menolak kiriman klien lama + penjamin lama yang tidak
lengkap (tanpa layanan + penunjukan) dengan arahan, dan
penyerahan berkas (jenis_penyerahan/lokasi_serah_terima)
ikut tertulis dalam transaksi yang sama dengan validasi +
tempat simpan sama seperti PUT registrasi (field klien +
wajib sidik jari turunan), karena jalur tunda tidak melewati
PUT itu. Pengecualian data baru: klien baru tetap tersimpan
per tab (urutan dibalik — klien lahir dulu, baru baris
registrasi antrean terikat padanya — supaya NIK duplikat 409
tidak meninggalkan baris registrasi kosong; klik ganda
dijaga, antrean yang belum lahir karena koneksi putus
dilengkapi saat lanjut); penjamin baru untuk klien lama
ditulis dulu lalu baris registrasi menyusul, jadi penjamin
yang ditolak validasi tidak meninggalkan antrean kosong dan
penjamin yang tersimpan langsung masuk antrean yang bisa
dilanjutkan. Validasi existing tetap ditegakkan server
(dokumen usulan wajib, dasar hukum, Litmas berjalan, satu
penjamin aktif); peran tetap hanya Bagian Registrasi/Kasubsi
Registrasi + Admin TU yang input (requireRegistrasi di semua
pintu, PK ditolak server). Registrasi/antrean lama yang
sudah ada di database tidak dihapus/diubah massal; antrean
Registrasi, pencarian Daftar Klien (v2.80), Monitoring, dan
hitungan Beranda membaca baris yang sama seperti sebelumnya
— tidak ada antrean hantu baru dari wizard yang ditinggal
dan tidak ada pintu simpan kedua (registrasi B1 dari
Pengiriman Srikandi adalah registrasi klien aktif yang
disengaja, bukan wizard, tidak disentuh).
Uji test-v301 (statik jalur tunda tanpa penulisan di tab
Data Klien/Penjamin, sandbox: wizard lama+lama parsial
ditolak server nol baris + data lama utuh, penyelesaian
atomik sekali jalan + idempoten + dokumen usulan wajib
rollback, klien baru dan penjamin baru tetap tersimpan/
antrean, PK ditolak 403).

## Definisi v3.02

Foto Asesmen Manual seperti foto Profil Klien + form
asesmen desktop lebih lebar + Lupa password di bawah
Password (Fayhsa 22 Des 2026 malam: 23:26 WIB "untuk
asesmen manual terkait foto fiturnya seperti foto pada
profil klien ya klik di kotak fotonya untuk ganti foto
upload foto dan lainnya ya"; 23:28 WIB "oke untuk lebar
form asesmen manual di lebarin lagi ya untuk ukuran
desktop pkurang lebar, tapi tetap responsif untuk ukuran
hp disesuaikan"; 23:30 WIB "lupa password di form login
letaknya di bawah password dong, kalo di tab indexnya ke
lupa password mulu soalnya kalo pas lagi isi user dan
password"). Sebelumnya kotak foto manual punya tombol
terpisah di bawahnya (Unggah Foto, slider Zoom + Tengah,
Hapus Background + panel banding inline v2.93) dan modal
form asesmen selebar modal biasa 600px; Lupa password di
baris label Password sehingga Tab dari Username/NIP
lompat ke Lupa password sebelum field Password.
Sekarang (public/app.js + public/style.css +
public/index.html): kotak foto manual bersih tanpa
embel-embel, klik membuka pratinjau (form asesmen
disimpan utuh node DOM-nya, isian tidak hilang) berisi
Unggah Foto bila belum ada / Ganti Foto + Hapus Foto +
Download bila sudah ada, tombol foto hanya yang berhak
mengisi (boleh_isi server), yang hanya melihat pratinjau
+ Download. Unggah/ganti memakai editor crop bersama
bukaEditorCropFoto target manual rasio 3:4 (600x800,
geser + zoom + Tengah + tombol panah, anti-scroll HP
sama), sesudah crop banding Foto asli vs Background
gradasi + stamp logo Monalisa lewat endpoint pratinjau
manual existing (hanya PK, proses lokal server v2.93/
v2.96/v2.97 sama): Pakai hasil ini / Pakai foto asli
(bersih tanpa stamp) / Kembali mengatur crop tanpa
kehilangan zoom/geser; model belum aktif/gagal jujur
seperti foto klien. Pilihan/hapus foto masuk form dan
tersimpan ke tabel asesmen_manual saat Simpan Asesmen
Manual — tidak terhubung klien terdaftar, tidak mengubah
risiko siapa pun; X/Escape/backdrop saat pratinjau/crop/
banding kembali ke form utuh. Fungsi/panel foto manual
lama dihapus, tidak ada editor kedua. Modal form
asesmen manual dan terdaftar (satu kelas .asesmen-form,
openModal opsi lebarAsesmen) max-width 1120px desktop,
HP max-width layar tanpa overflow horizontal; kelas
lebar dilepas di modal lain/pratinjau dokumen dan pulih
bersama form. Lupa password pindah ke bawah kotak
field Password sebelum tombol Masuk, rata kanan,
tabindex -1: Tab mengalir Username/NIP -> Password ->
Masuk tanpa tersangkut Lupa password; klik tetap toast
hubungi Admin TU, kunci kecil + garis emas hover tetap,
paten login utuh (kutipan PASTI, form sekali <1,2 dtk,
tombol Masuk diam, gedung pan, transisi satu kurva,
loading hanya sesudah login, sesi idle 30 menit, 2FA,
Username/NIP). Data/API/hak akses tidak berubah.
Uji test-v302 (statik klik kotak/pratinjau/crop/banding/
tombol lama hilang, lebar desktop + HP, urutan markup +
tab Lupa password, sandbox: app.js/index/style terlayani
v3.02, login PK, pratinjau background manual gerbang PK,
simpan asesmen manual berfoto + hapus foto tersimpan,
pejabat lihat saja).

## Definisi v3.03

Pembaca surat usulan/SK clue klik-pakai (Fayhsa 22 Des
2026 23:44 WIB: "ini kita coba bangun ya", mengutip
rencana yang ia tunda malam yang sama dengan "Nanti
aja... Kamu ingetin aja yah"). Model yang diterima:
dokumen usulan/SK yang diunggah di Assign Layanan
dibaca lokal di PC, hasil bacaan jadi clue di samping
field berkaitan, petugas klik untuk memakai, tidak
langsung mengisi dan tidak menimpa isian yang sudah
ada — bacaan bisa salah, mata petugas tetap
memutuskan. Contoh format dari Fayhsa: SK PB berteks
(lampiran berisi hampir semua field Assign Layanan)
dan surat permintaan Litmas Lapas font terkunci
(ekstraksi teks rusak, harus dibaca sebagai gambar
lewat OCR lokal). Dua jalur di
lib/baca-surat-usulan-v303.js: (1) PDF berteks —
ekstraksi pdf-parse existing, kualitas teks dinilai,
pemetaan label lampiran SK (blok label a..m + blok
nilai a..m, nomor/tanggal SK, tanggal pelaksanaan,
masa percobaan, asal Lapas, Bapas tujuan) dan label
surat permintaan (nomor/tanggal surat, kop pengirim
jadi asal+pemohon, nama, no register, tempat/tanggal
lahir, agama, alamat, ditahan sejak, perkara/pasal,
putusan, pidana+denda/subider, ekspirasi setelah
remisi, 2/3 masa pidana); tanggal Indonesia
diparse jujur (tidak yakin = tidak ada clue), denda/
uang pengganti dipisah dari subsidernya, pasal
dibersihkan jadi "Tindak — Pasal N (UU x/y)". (2)
Font terkunci/scan/foto — halaman dirender lokal
pdfjs-dist + @napi-rs/canvas (maks 4 halaman, skala
2,5) lalu OCR tesseract.js Bahasa Indonesia model
model/ocr/ind.traineddata.gz (sekitar 0,6 MB, di
luar GitHub pola model/modnet.onnx v2.93; langPath
lokal + cacheMethod none, tidak ada unduhan saat
jalan). Paket OCR optionalDependencies
(tesseract.js, pdfjs-dist, @napi-rs/canvas, total
node_modules sekitar 98 MB di PC); paket/model belum
terpasang = jalur OCR jujur belum-aktif, gagal baca
jujur, alur assign manual tetap jalan dan dokumen
tetap bisa dilampirkan. Proses berantre satu per
satu hanya saat dokumen dipilih. Endpoint POST
/api/registrasi/baca-dokumen-usulan gerbang sama
Assign Layanan (Bagian Registrasi/Admin TU);
berkas sementara dihapus sesudah dibaca, hasil
bacaan tidak disimpan di database/audit (endpoint
dikecualikan audit generik) dan tidak masuk
WA/email/publik. UI langkah Assign Layanan: memilih
dokumen langsung membaca, panel ringkas hasil +
clue info (nama/program/agama/umur/tempat-tanggal
lahir/alamat/remisi/bebas awal/masa percobaan/Bapas
tujuan) dan chip "Dari surat: ... [Pakai]" di
samping tiap field tujuan (dasar hukum nomor/
tanggal, pemohon, nomor/tanggal surat permintaan,
asal, pasal, lama pidana, vonis, nomor/tanggal
putusan, no register, denda/subider, uang
pengganti/subidernya, mulai ditahan, 2/3,
ekspirasi, tanggal mulai layanan); klik Pakai
mengisi field + cermin keadaan wizard, chip berubah
Terpakai, clue kurang yakin (jalur OCR/pisahan)
ditandai "periksa lagi". Assign baru membersihkan
clue. Login tidak disentuh.
Uji test-v303 (statik endpoint/gerbang/audit/UI
clue klik-pakai/CSS, unit parser SK + surat
permintaan samaran + tanggal + kualitas teks,
sandbox: login Admin/PK, PDF berteks samaran
terbaca clue terpetakan, PK ditolak 403, tanpa login
401, PDF font terkunci samaran + foto dijawab jujur
belum-aktif/gagal tanpa clue karangan, audit tanpa
nilai bacaan).

## Definisi v3.04

Dokumen + tabel asesmen dirapikan (Fayhsa 22 Des 2026
23:48–23:53 WIB). (1) Warna kategori RRI/Kriminogenik
dibedakan: Rendah hijau, Sedang kuning tua, Tinggi
oranye tua, Sangat Tinggi merah tua — header tabel
acuan warna kuat teks putih, sel acuan latar lembut,
total per faktor Kriminogenik mengikuti kategorinya,
total keseluruhan + baris kategori mengikuti warna
kategori hasil klien itu; berlaku pratinjau HTML dan
PDF dari model yang sama (sel membawa warnaLatar/
warnaTeks), susunan/jumlah halaman paten v2.84–v2.88
tidak berubah (RRI 3, Kriminogenik 7, ISPN 4).
(2) Tindak Pidana di blok identitas RRI/Kriminogenik
dan demografi ISPN ditulis lengkap pasal + nama tindak
pidana (referensi/perkara utama/demografi berhuruf);
angka nilai tindak pidana ISPN tidak pernah tampil
sebagai tindak pidana (keluhan "Tindak Pidana: 40"),
pasal angka saja ditulis "Pasal N", kosong strip.
(3) Label layanan asesmen cukup nama layanannya tanpa
tempelan tanggal mulai/sejak di semua permukaan
asesmen: blok identitas dokumen, kolom Layanan tabel
tab Asesmen Profil 360, tabel Asesmen Manual, picker
layanan; tanggal mulai tetap tersimpan dan tampil di
permukaan periode. (4) Tulisan PENTING persis pedoman
versi 02 Tahun 2021 di bagian bawah halaman pertama
RRI/Kriminogenik, rata tengah, bukan footer berulang;
ISPN + Lembar Persetujuan tetap bersih. (5) Tombol
kolom Dokumen tabel asesmen Profil 360 + Asesmen
Manual berikon dokumen SVG + warna aksen per
instrumen (RRI navy, Kriminogenik hijau, ISPN emas,
Lembar Persetujuan ungu), Buka/Ubah/Lihat/Hapus ikut
berikon, label terbaca, gelap/terang, HP membungkus
rapi; fungsi tombol tidak berubah.

## Definisi v3.05

Pakai klien lama di wizard registrasi langsung terpilih
(Fayhsa 23 Des 2026 00:24 WIB: "nama klien lama ketika di
klik nama yang sudah ada lanjut ke penjamin kliennya belum
terpilih, jadi harus cari lagi deh di klien yang sudah ada,
agak repot"). Penyebab: pakaiKlienLamaWizard hanya beralih
mode lalu mengisi picker #wKlienAdaSel/#wKlienAdaQ sesudah
refreshRegWizard() yang async — elemen picker belum
ter-render saat diisi, state wizard (klienId/klien/penjamin)
tidak pernah terisi, tab Penjamin tidak membawa apa-apa.
Perbaikan satu pintu: regWizPilihKlienLama(id) dipakai
picker Klien sudah ada (regWizNext1), beralih dari NIK
duplikat (regWizUseDupKlien), dan tombol "Pakai klien lama
ini" di saran nama — memuat data klien, mengeset
klienId/klien/mode ada/klienLama, memuat penjamin +
kedudukan lama, membuang pilihan penjamin/lewati milik
klien sebelumnya, klik beruntun pilihan terakhir menang
(muatan basi tidak menimpa). Sekali klik "Pakai klien lama
ini" langsung lanjut tab Penjamin: penjamin aktif lama
tampil terpilih/terdaftar tinggal periksa; klien lama
tanpa penjamin aktif tampil jujur kosong/siap isi penjamin
baru, toast menyebutnya. Hanya membaca (GET): aturan
tunda-simpan v3.01 utuh — berlabel "(belum tersimpan)",
keluar sebelum Assign Layanan + Penunjukan PK tidak
meninggalkan antrean dan penjamin aktif lama tidak
berubah, klien baru/penjamin baru tetap tersimpan per tab.
Isian wizard lain yang sudah diketik (draft per tab,
pemohon, form layanan) tidak hilang; ganti pilihan ke
klien lama lain memperbarui penjamin yang terbawa. Modal
Ganti Klien disapu: tombol yang sama mengisi picker lewat
pilihKlienSaran (helper picker existing) + alasan yang
sudah diketik dipertahankan, tinggal klik Ganti Klien
untuk konfirmasi tercatat (tidak jalan sendiri). Aturan
registrasi lain, login, dan modal umum tidak disentuh.

## Definisi v3.06

Konsistensi UI/UX seluruh halaman (Fayhsa 23 Des 2026
08:27 WIB: "di form atau di konten tiap menu ada field
textbox atau dropdown atau lainnya, masih banyak yang aku
lihat itu jarak antar field itu masih ada yang terlalu
mepet entah di bawah atas kanan kiri dan ada beberapa tab
yang ketika di klik itu perubahannya menyeluruh loadingnya
satu page konten itu, jadi ketika di klik tab satu semua
pagenya ikut kayak refresh loading gitu, coba cek
konsistensi ui dan uxnya dong yang rapih dan professional
ya di seluruh halaman"). Audit seluruh permukaan: 15
permukaan bertab/pseudo-tab (5 .tabs halaman, 5 definisi
modal-tab, wizard 3 langkah, chip Arsip, kartu tahap
Registrasi, 2 toggle mode), 6 di antaranya me-render ulang
seluruh page saat ganti tab (Fungsi Tugas sampai skeleton
satu page, Anev/Arsip refetch sebelum umpan balik, Profil
360/Sidang/Wizard membangun ulang shell + animasi masuk);
jarak field digerakkan satu margin label global 10/5px,
form-grid row-gap 0, token --sp-* praktis mati (hanya
--sp-3 hidup), .modal-actions/.form/.row dipakai tanpa
aturan CSS, label .chk/.hak-cb/.role-card ikut margin label
sehingga tidak sejajar, hint mewarisi margin p, field
pertama modal berjarak ganda. Perbaikan: (1) sistem token
jarak bersama di akhir style.css (label->field 6px, antar
field 14px + kolom 16px, hint/error 6px, seksi 22px, aksi
16px, tombol 10px; login .auth-v8 tidak disentuh, paten
login/loading/enam efek/peta/foto Profil 360/dokumen
asesmen/pembaca surat utuh), form-grid/grid-2/grid-3/
toolbar/btn-row/modal/kartu/tabs satu ritme, HP satu kolom
jarak sama; (2) klik tab hanya mengganti panel di Profil
360 (#tabBody), Sidang TPP (#sidangTabIsi), Anev
(#anevList dari data termuat, nol refetch), Fungsi Tugas
(#fungsiPanel dari FUNGSI_ALL + draft centang belum
tersimpan per fungsi), Wizard Registrasi (badan + stepper
+ kaki, toggle mode klien sama), chip/cari Arsip
(#arsipList), filter/cari/pager Audit Log (#auditTabel,
fokus cari utuh) + Kelola Kritik (#ksAdminList, aksi chat
panel saja), toggle Ganti Klien (#gkIsi, alasan utuh);
Referensi/modal-tab/kartu tahap Registrasi yang sudah
panel-saja dipertahankan + aria-selected tab aktif jelas.
Skeleton hanya di panel yang berubah. Tanpa perubahan
aturan bisnis/role/alur/data.

## Definisi v3.07

Tab menu adaptif konsisten (Fayhsa 23 Des 2026 12:13 WIB
"Dipake buat tab menu aja bisa diprofil klien atau
referensi ya atau yang lain yang bisa di gunakan adaptif
menunya rapi dan konsisten", disetujui "Oke" 12:15 WIB,
dari video Spencer "The menu that adapts" — menu
navigasi berubah bentuk sidebar penuh/rel ikon/dock +
10 tema batu permata; yang diambil hanya pola adaptif
dan kerapian/konsistensinya, bukan tema warna dan bukan
mengganti sidebar utama). Satu komponen .tab-adaptif
pill navy-emas di akhir style.css menyapu semua
permukaan bertab: Profil Klien 360 (tujuh tab berikon +
hitungan; desktop penuh berlabel, HP ikon saja dan
hanya label + hitungan tab aktif terbaca melebar halus),
Referensi (tab kelompok data satu gaya sama, membungkus
desktop/gulir HP), Sidang TPP Antrean | Jadwal & Hasil,
Anev, Fungsi Tugas, modal-tab Langkah Tugas/Asesmen/
detail Litmas/Penjamin/Identitas-Alamat (HP gulir snap,
tombol tidak sempit/tumpang tindih), langkah Wizard
Registrasi label aktif saja di HP. Label tab dibungkus
span .tab-label/.p360-tab-label + aria-label/title,
tetap di DOM sehingga tanpa CSS isi tidak hilang.
Transisi background/warna/padding/label halus,
prefers-reduced-motion mematikan, gelap/terang token
tema, cetak tanpa wadah tab, klik tab tetap hanya
mengganti panel (v3.06) dan jarak field rata tetap.
Fungsi, hak akses, isi tiap tab, sidebar, dan login
tidak berubah.

## Definisi v3.08

Tab adaptif konsisten penuh + transisi lebih halus +
warna pastel + ikon semua tab (Fayhsa 23 Des 2026
12:47 WIB: "tab yang lain kok gak konsisten seperti
yang di profil klien ya? ada efek transisi gitu, terus
buat lebih halus lagi ya, warnanya pilih yang pastel ya
sesuaikan", lalu "tambah ikonnya"). Semua permukaan
bertab berperilaku persis Profil Klien 360 v3.07:
Profil Klien 360, Referensi (ikon per kelompok data),
Sidang TPP, Anev, Fungsi Tugas (ikon per fungsi),
modal-tab Langkah Tugas/Asesmen/detail Litmas/
Penjamin/Identitas-Alamat (ikon per tab dari pemanggil
modalTabsHTML), langkah Wizard Registrasi (ikon di
titik langkah). Ikon garis tipis satu gaya
(tabIkonHTML, ikon baru camera/history/pin), label
tetap terbaca desktop + aria-label/title; HP semua tab
menyusut jadi ikon, hanya label + hitungan tab aktif
terbaca dan melebar, tab aktif digulir terlihat halus
(tabAdaptifKeAktif, hormati reduced-motion). Warna
pastel turunan navy-emas: wadah #EDF2F9, hover
#DFEAF7, aktif gradasi #E4EDF9→#CFE1F5 berteks navy +
garis emas + bayangan lembut, hitungan pastel emas
#F7EFD2/emas saat aktif; gelap pastel navy dalam
(#12263F/#2A4E7E) berteks terang. Transisi aktif/
label/hitungan/ikon satu kurva cubic-bezier(.22,1,.36,1)
.38s, panel masuk .3s kurva sama; klik tab tetap hanya
mengganti panel (v3.06), jarak field rata tetap.
Fungsi, hak akses, isi tiap tab, sidebar, login, kop
dokumen, warna kategori asesmen tidak berubah;
prefers-reduced-motion mematikan, cetak tanpa wadah tab.

## Definisi v3.09

Referensi Lapas dan Rutan dihapus, satu pintu UPT & APH
(Fayhsa 23 Des 2026 13:10 WIB: "Referensi lapas dan
rutan gak usah lagi dong, kan ada di upt aph"). Tab
Lapas/Rutan hilang dari menu Referensi (REF_BARU_CFG,
grup Wilayah & Umum, REF_IKON), form tidak lagi memuat
referensi lama lapas/rutan (REF_FORM_LAMA), dan endpoint
generik /api/ref/lapas|rutan + /api/ref-form/lapas|rutan
ditutup berarahan 400 ke tab UPT & APH (pola tindak
pidana v1.53). Dropdown Asal Lapas/Rutan dan pemohon
tetap dari ref_upt_aph (filter jenis LAPAS/RUTAN/LPKA,
seed 649 baris: 333 Lapas, 164 Rutan, 33 LPKA).
Tabel lama lapas/rutan beserta isinya TIDAK dihapus
massal — dibiarkan utuh di database, hanya tidak
ditampilkan/dipakai lagi; seed contoh lama tetap di
db/seed.sql untuk riwayat. Hak akses Referensi dan
isi tab lain tidak berubah.

## Definisi v3.10

AI lokal "Sempurnakan dengan AI" khusus PK (Fayhsa 23 Des
2026 sore: pelaksanaan pekerjaan PK diisi di field sebagai
draft hasil pekerjaan lalu disempurnakan AI kalimatnya yang
professional sesuai laporan PK Bapas; "mesti ada settingan
di admin gak untuk AI?"; "AI Lokal ya"; "pake model di
lokal"; "buat pk aja"; Google API AI Studio ditolak untuk
data caseload — "Lokal aja deh"; uji tiga putaran Qwen3-8B
di PC disetujui "Ok"). Tombol khusus akun PK (gerbang
server) di field Hasil/Penggalian Litmas Langkah Tugas,
catatan pelaksanaan tugas, hasil pendampingan, deskripsi
usulan Sidang TPP, catatan bimbingan, hasil pengawasan,
dan laporan pelaksanaan izin; field Rekomendasi sengaja
tanpa tombol. Satu perilaku: hasil tampil berdampingan
dengan tulisan asli, PK pakai/ubah/buang, tulisan asli
tidak ditimpa, penilaian tetap PK, indikator progres jujur
±50 detik. Server AI lokal lib/ai-lokal-v310.js: llama.cpp
hanya 127.0.0.1, cache RAM mati, konteks 2048, satu slot
antrean satu permintaan, batas panjang isian (bawaan 2000
karakter) + batas waktu, gagal jujur tulisan utuh, model
dimuat + dipanaskan saat dibutuhkan dan dilepas sesudah
20 menit tidak dipakai. Prompt v3 uji putaran ketiga
dikunci di kode (few-shot frasa rawan "selama di lapas",
aturan padat, suhu 0,1, mode berpikir mati), tidak diatur
Admin/user. Pemeriksa frasa terlarang menandai "periksa
lagi" (frasa tambahan, mengakui dari bilang, WIB, istilah
layanan tertukar, pendampingan hilang, angka tidak
terbawa dengan konversi jam dikenali, hari ini hilang,
dikelola dari punya, kesanggupan dari janji), bukan
penolakan. Pengaturan Admin TU (kartu halaman Admin):
saklar hidup/mati, status model terpasang/siap/sibuk,
batas panjang isian, catatan pemakaian ai_log siapa-kapan
tanpa isi teks; teks draft tidak keluar PC, tidak masuk
WA/email/publik/audit. Runtime + model biner folder model/
di luar GitHub (model/llama/llama-server(.exe) +
model/qwen3-8b-q4_k_m.gguf, atau env MONALISA_AI_EXE/
MONALISA_AI_MODEL); belum terpasang = jujur belum aktif.
Chatbot Mona (pojok kanan bawah, balon chat, ramah sopan)
belum dibangun di paket ini, menyusul. Login, sidebar,
tab pastel v3.08, alur tugas tidak berubah.

## Definisi v3.11

Perbaikan timeout "Sempurnakan dengan AI" (laporan Fayhsa
23 Des 2026 18:37 WIB dari perangkatnya: "Koneksi ke server
terlalu lama — coba lagi."). Akar masalah: helper api()
public/app.js berbatas bawaan 30 detik dan panggilan
/api/ai/sempurnakan tidak memberi timeoutMs khusus, padahal
proses AI lokal ±50 detik per paragraf (pemakaian pertama
±2,5 menit dengan muat + pemanasan) dan batas proses server
5 menit — browser membatalkan di 30 detik. Perbaikan:
panggilan sempurnakan memakai timeoutMs 360000 (6 menit, di
atas batas server 300000); indikator progres jujur tetap,
pesan gagal lain tetap jujur, tulisan asli PK tetap utuh.
Sapuan proses lama lain: pembaca surat OCR dan hapus
background foto memakai fetch langsung tanpa batas api()
30 detik, jadi tidak ikut terdampak dan tidak diubah.
Permintaan yang dibatalkan browser dulu meninggalkan proses
AI berjalan terus di server sampai selesai dan menahan
antrean satu permintaan; sekarang pembatalan menjalar —
res close di endpoint membatalkan pekerjaan (batal saat
antre dilewati tanpa menyentuh model, panggilan model ikut
terputus, pemanasan yang batal tidak menduplikat proses
llama-server), tercatat ai_log DIBATALKAN tanpa isi, dan
permintaan berikutnya langsung jalan (teruji sandbox server
AI tiruan lambat 6 detik: batal di tengah, berikutnya
selesai jauh di bawah sisa lambatnya, antrean kembali
kosong). Hak akses PK saja, prompt terkunci, pemeriksa
frasa, pengaturan Admin TU, login/sidebar/tab tidak berubah.

## Definisi v3.12

Pilihan penyedia AI di Admin TU untuk Sempurnakan Kalimat
(Fayhsa 23 Des 2026 19:05 WIB: "Kasih pilihan juga deh
untuk gunakan google api untuk ai dari google ai studio,
untuk digunakan sempurnakan kalimat, jadi di admin kasih
pilihan untuk ai lokal atau google api ya"). Bawaan tetap
AI Lokal (Qwen3-8B di PC, teks tidak keluar); pilihan
Google API Gemini (lib/ai-google-v312.js, model bawaan
gemini-2.5-flash kelas Flash, Admin bisa mengganti nama
model) hanya aktif bila Admin TU memasukkan API key sendiri
di kartu Admin (server-side tabel pengaturan, tampil
tersamar, tidak pernah utuh lagi, tidak masuk
GitHub/audit/log/chat — sekeluarga token Fonnte) dan
mengonfirmasi sadar peringatan yang tampil saat memilih
Google: kalimat draft PK dikirim ke server Google, tingkat
gratis dipakai Google untuk pengembangan dan boleh
ditinjau manusia sehingga tidak untuk data klien asli,
tingkat berbayar tidak dipakai pengembangan tetapi data
tetap keluar kantor. Tanpa API key pilihan Google ditolak
jujur; beralih ke Google tanpa konfirmasi ditolak server;
API key dihapus saat penyedia Google = penyedia kembali
AI Lokal. Perilaku tombol PK tidak berubah: khusus PK
(server), prompt v3 terkunci yang sama untuk kedua
penyedia, pemeriksa frasa terlarang menandai hasil, hasil
berdampingan pakai/ubah/buang, tulisan asli tidak ditimpa,
batas tunggu browser 6 menit cukup untuk keduanya,
indikator progres menyesuaikan penyedia (lokal ±50 detik,
Google beberapa detik), gagal kuota/key salah/jaringan
dijawab jujur per kelasnya tanpa membocorkan key. ai_log
mencatat penyedia (lokal/google) tanpa isi teks; audit
tanpa nilai sensitif/API key. Saklar hidup/mati + batas
panjang isian tetap di Admin TU. Chatbot Mona belum
dibangun; pilihan penyedia ini hanya Sempurnakan Kalimat.

## Definisi v3.13

Halaman Admin dirapikan per section atas kata Fayhsa
23 Des 2026 19:10 WIB ("Menu admin kartu admin tu di
rapihin ya jadi panjang gitu dan kasih section yang jelas
untuk tiap settingan"), menumpuk di atas v3.12 yang belum
di-push. Kartu pengaturan Admin TU yang semula satu kolom
panjang (Status/Token/Pesan Uji WhatsApp, Konsep Surat
Perintah + riwayatnya, Email Otomatis, AI Sempurnakan
Kalimat, Log Pengiriman, Riwayat Perubahan Token) kini
dikelompokkan dalam section berjudul + penjelasan satu
baris: Komunikasi, Dokumen, AI (hanya tampil untuk Admin
TU), Catatan & Riwayat. Kartu sekeluarga berdampingan
grid dua kolom di desktop dan bertumpuk rapi di HP;
di dalam tiap kartu settingan dikelompokkan berlabel
Status/Isian/Saklar & simpan/Catatan. Aksen pastel
turunan navy-emas sekeluarga tab v3.08, gelap/terang
token tema, cetak tanpa hiasan section. Hanya penataan
tampilan: fungsi, hak akses (Kepala melihat status/log,
kelola hanya Admin TU), endpoint, token/API key tetap
tersamar, peringatan + konfirmasi Google API v3.12 utuh,
menu lain/sidebar/login tidak berubah.

## Definisi v3.14

Perbaikan kegagalan pilihan AI Google atas laporan Fayhsa
23 Des 2026 19:32 WIB ("HTTP 502 pilihan ai google").
Diagnosis baca-saja di PC: pengaturan Google tersimpan
(penyedia google, model gemini-2.5-flash, API key format
baru AQ. 53 karakter tersamar) dan ai_log mencatat empat
kegagalan Google 19:31-19:32 WIB berdurasi 82-183 ms
(penolakan cepat dari Google, bukan jaringan — PC terbukti
tembus ke generativelanguage.googleapis.com). Akar masalah:
model bawaan v3.12 gemini-2.5-flash sudah pensiun
1 Des 2026; proyek/key baru ditolak 404 "no longer
available to new users", dan kode lama menggabungkan
400/401/403/404 jadi satu pesan "API key/model ditolak"
serta ai_log hanya mencatat GAGAL sehingga kelasnya tidak
terbaca. Perbaikan: model bawaan gemini-3.8-flash (kelas
Flash yang masih hidup, ada tingkat gratisnya), nama model
pensiun tersimpan (gemini-2.5-flash/pro) dinormalkan
otomatis ke penggantinya di konfigurasi efektif + tampilan
Admin sehingga database live sembuh tanpa Admin mengubah
apa pun, batas keluaran dilegakan (token berpikir Gemini
3.x ikut terhitung), kelas gagal Google dibedakan dari
status HTTP + kode alasan whitelist (kuota 429, model 404,
key 401/API_KEY_INVALID, izin 403, permintaan 400) dengan
pesan jujur per kelas untuk PK dan status ai_log
GAGAL_GOOGLE_KUOTA/MODEL/KEY/IZIN/PERMINTAAN, log server
hanya kelas+status+alasan+model tanpa key/isi respons.
Prompt terkunci, pemeriksa frasa, hasil berdampingan,
khusus PK, bawaan tetap AI Lokal, chatbot Mona tetap lokal
dan belum dibangun.

## Definisi v3.15

Perbaikan lanjutan kegagalan pilihan AI Google atas laporan
Fayhsa 23 Des 2026 21:58 WIB ("Soalnya yang sekarang masih
HTTP 502") sesudah v3.14 live, disertai contoh kode Google
AI Studio memakai interactions.create + model
gemini-4-hydrogen. Diagnosis baca-saja PC: pengaturan
Google tersimpan di instance migrasi 3002 (penyedia google,
model gemini-3.8-flash, API key 53 karakter tersamar),
ai_log lima kegagalan Google 21:50-21:58 WIB permukaan
Catatan bimbingan berstatus GAGAL polos berdurasi 453 ms-
73 detik — kelas google-gagal (jaringan/5xx/hasil kosong),
BUKAN kuota/model/key/izin/permintaan yang sudah dibedakan
v3.14, dan v3.14 terbukti yang berjalan di kedua instance.
Jalur lama generateContent masih mengirim temperature
(parameter sampling yang dihapus Gemini 3+) dan giliran
model contoh (prefilled model turns yang dilarang migrasi
Gemini 3+). Perbaikan: jalur Google pindah ke Interactions
API POST /v1beta/interactions dengan store=false (permintaan
tidak disimpan server Google), model bawaan
gemini-4-hydrogen, nama lama tersimpan
gemini-2.5-flash/pro dan gemini-3.8-flash dinormalkan
otomatis ke bawaan (bentuk models/... dari contoh AI Studio
diterima), system_instruction dari prompt v3 terkunci,
contoh few-shot dilebur satu masukan teks, TANPA tools
pencarian dan TANPA thinking tinggi (thinking_level low),
hasil dibaca dari output_text/langkah model_output,
kegagalan sementara jaringan/5xx dicoba ulang sekali, kelas
gagal sisa dibedakan google-sibuk/jaringan/kosong dengan
status ai_log GAGAL_GOOGLE_SIBUK/JARINGAN/KOSONG + pesan
jujur per kelas tanpa membocorkan key/isi respons. Prompt
terkunci, pemeriksa frasa, hasil berdampingan, khusus PK,
bawaan tetap AI Lokal, chatbot Mona tetap lokal dan belum
dibangun. Uji server Google tiruan lokal, tanpa API key
asli.

## Definisi v3.16

Model cadangan Google saat model utama sibuk, atas laporan
Fayhsa 23 Des 2026 22:15 WIB ("Masih sama") sesudah v3.15
live. Diagnosis baca-saja PC instance migrasi 3002:
pengaturan Google penyedia google, model tersimpan sudah
gemini-4-hydrogen (diubah Fayhsa 22:11 WIB), API key 53
karakter tersamar; ai_log lima kegagalan sesudah v3.15 live
22:09-22:15 WIB permukaan Catatan bimbingan berstatus
GAGAL_GOOGLE_SIBUK berdurasi ±1,8 detik termasuk retry
sekali — HTTP 5xx cepat berulang, BUKAN kuota/model/key/
izin/permintaan. Bentuk permintaan Interactions sudah sesuai
dokumentasi (model polos, system_instruction, input teks,
store=false, thinking_level low didukung hydrogen) dan auth
key lolos: permintaan tanpa key dari PC yang sama dijawab
403 dan key samaran 401 sebagaimana mestinya. Yang terbukti
dari laporan pemakai lain (Nov dan 22 Des 2026): model
gemini-4-hydrogen tingkat gratis berulang kena 503 "high
demand" sedangkan key berbayar langsung jalan — kapasitas
tingkat gratis Google, bukan bentuk permintaan kita, dan
bukan key/proyek/kuota Fayhsa. Perbaikan: model utama sibuk
(5xx) sesudah retry sekali -> coba model cadangan Google
gemini-3.8-flash lalu gemini-3.5-flash-lite (tingkat gratis
yang sama, prompt v3 terkunci + pemeriksa frasa sama, tanpa
tools pencarian); kelas lain (kuota/key/izin/model/
permintaan/jaringan/kosong) tidak diganti model dan dijawab
jujur seperti sebelumnya. Model yang benar-benar dipakai
tercatat di ai_log kolom model baru (database lama
dimigrasi), tampil di catatan pemakaian Admin, dan PK diberi
catatan jujur bila model cadangan yang menjawab; pesan sibuk
menyebut model cadangan juga sibuk. Bawaan tetap AI Lokal,
chatbot Mona tetap lokal dan belum dibangun. Uji server
Google tiruan lokal, tanpa API key asli; ketersediaan
cadangan untuk proyek Fayhsa belum terbukti sampai dicoba
sendiri dengan kalimat samaran sesudah live.

## Definisi v3.17

Model utama Google jadi gemini-4-carbon langsung, atas
kata Fayhsa 23 Des 2026 22:25 WIB "Carbon aja langsung"
sesudah membagikan contoh resmi Google AI Studio
(Python/Java/JavaScript) yang memakai gemini-4-carbon lewat
Interactions API. Menumpuk di atas v3.16 (model cadangan
saat utama sibuk) yang belum di-push saat keputusan ini
diambil; v3.15 live dengan utama gemini-4-hydrogen yang
terbukti sibuk tingkat gratis (lima GAGAL_GOOGLE_SIBUK
22:09-22:15 WIB). Perubahan: model bawaan Google
gemini-4-carbon; normalisasi nama tersimpan diperluas —
gemini-4-hydrogen, gemini-3.8-flash, dan
gemini-2.5-flash/pro yang tersimpan dinormalkan otomatis
ke carbon (bentuk models/gemini-4-carbon dari contoh AI
Studio diterima), database live sembuh tanpa Admin
mengubah apa pun sesudah live. Model cadangan saat carbon
sibuk tetap urutan v3.16 kelas Flash ringan
gemini-3.8-flash lalu gemini-3.5-flash-lite; hydrogen
sengaja tidak jadi cadangan karena kapasitas tingkat
gratisnya yang terbukti penuh. Kelas gagal lain tidak
diganti model dan dijawab jujur seperti sebelumnya; model
yang dipakai tercatat ai_log + tampil Admin + catatan
jujur panel PK bila cadangan yang menjawab. Hint model
kartu Admin menyebut carbon. Prompt v3 terkunci +
pemeriksa frasa + hasil berdampingan + khusus PK +
store=false + tanpa tools pencarian tidak berubah;
bawaan penyedia tetap AI Lokal, chatbot Mona tetap lokal
dan belum dibangun. Uji server Google tiruan lokal, tanpa
API key asli; ketersediaan carbon untuk proyek Fayhsa
dibuktikan sendiri dengan kalimat samaran sesudah live.

## Definisi v3.18

Model utama Google jadi gemini-helium, atas keputusan
Fayhsa 23 Des 2026 22:43 WIB ("Helium dan flash 3.8")
sesudah temuan resmi Google (pricing docs dicek malam itu):
gemini-4-carbon dan gemini-4-neon tidak tersedia di tingkat
gratis (berbayar saja), sedangkan gemini-helium,
gemini-4-hydrogen, dan kelas Flash/Flash-Lite ada tingkat
gratisnya; hydrogen kapasitas gratisnya terbukti penuh
(lima GAGAL_GOOGLE_SIBUK 22:09-22:15 WIB). Perubahan: model
bawaan Google gemini-helium; cadangan saat helium sibuk
(5xx sesudah retry sekali) gemini-3.8-flash lalu
gemini-3.5-flash-lite sebagai jaring terakhir, semua ada
tingkat gratisnya, hydrogen tetap tidak jadi cadangan;
kelas gagal lain tidak diganti model dan dijawab jujur
seperti sebelumnya; model yang dipakai tercatat ai_log +
tampil Admin + catatan jujur panel PK bila cadangan yang
menjawab. Normalisasi nama warisan tersimpan
gemini-4-hydrogen/3.8-flash/2.5-flash/pro kini ke helium
(database live tersimpan hydrogen sembuh tanpa Admin
mengubah apa pun); nama gemini-4-carbon tersimpan tidak
dinormalkan karena kolom model Admin bisa diketik bebas —
carbon tersimpan diperlakukan pilihan sadar Admin untuk
akun berbayar dan dihormati apa adanya. Hint model kartu
Admin menyebut helium bawaan tingkat gratis dan satu
kalimat jujur carbon/neon hanya berbayar. Prompt v3
terkunci + pemeriksa frasa + hasil berdampingan + khusus
PK + store=false + tanpa tools pencarian tidak berubah;
bawaan penyedia tetap AI Lokal, chatbot Mona tetap lokal
dan belum dibangun. Uji server Google tiruan lokal, tanpa
API key asli; ketersediaan helium untuk proyek Fayhsa
dibuktikan sendiri dengan kalimat samaran sesudah live.

## Definisi v3.19

Chatbot Mona dibangun, atas perintah Fayhsa 23 Des 2026
22:54 WIB ("Malam ini aja") mengikuti rancangan bentuknya
18:01 WIB, penegasan 19:06 WIB "Untuk chatbotnya tetep
pake ai lokal yah", arahan penenang 22:57 WIB, dan arahan
akurasi 22:58 WIB ("pastikan jawabannya akurat"): tombol
bulat pojok kanan bawah mengikuti halaman (di dalam
appShell, hanya sesudah login), klik membuka jendela
chat, minimize jadi tombol lagi dan dimunculkan kembali
tanpa kehilangan percakapan (state hanya di memori
halaman, isi chat tidak disimpan database/audit/WA/email/
publik — audit mutasi chatbot-mona pun tanpa isi), balon
chat pertanyaan user di kanan dan jawaban Mona di kiri
beravatar logo Monalisa asli + nama Mona, bahasa sangat
ramah dan sopan seperti perempuan, sapaan pembuka +
tombol pertanyaan cepat, HP menyesuaikan layar, z-index
90 di bawah modal (100), gelap/terang ikut token tema,
ikon SVG. Mona HANYA AI lokal Qwen3-8B/llama.cpp
127.0.0.1 yang sama dan antrean satu permintaan yang sama
dengan Sempurnakan Kalimat (tidak ada llama-server
kedua); pilihan Google API v3.12 tidak pernah menyentuh
Mona. Saklar AI Admin TU yang sama mengatur Mona: saklar
mati/model belum terpasang = Mona menjawab jujur sedang
tidak tersedia. Keamanan data + akurasi: AI tidak membaca
database bebas — server mengambilkan fakta dengan
penyaring yang sama dengan menu existing (klienScope: PK
caseload sendiri + seksi peran tambahan yang dibantu,
Kasi/Kasubsi kategorinya, Kepala/Admin TU semua; Litmas
PK ditambah yang ditunjuk ke dia seperti Tugas
Saya/Profil 360), angka wajib hitungan server, prompt
Mona terkunci di lib/chatbot-mona-v319.js (hanya fakta
server giliran itu persis apa adanya, dilarang menambah/
membulatkan/mengubah/menyimpulkan nama/angka/tanggal/
status, dilarang nasihat hukum/keputusan PB-CB-CMB,
gaya sabar-menunggu tanpa menyebut lama waktu), keluaran
model diverifikasi server sebelum tampil (angka/nama
berhuruf kapital/frasa status di luar fakta = dibuang,
jawaban susunan server yang pasti benar yang tampil;
user tidak pernah menerima karangan). Data kosong
dijawab jujur tidak ada data untuk hak akses user itu;
nama klien ambigu dalam hak akses = Mona menyebutkan
pilihan yang ditemukan server dan meminta memilih, satu
nama jelas dijawab khusus klien itu dari fakta server;
tanggal bisnis Monalisa (PC Asia/Jakarta) dan tenggat
aturan hari kerja/cuti bersama existing, bukan hitungan
model; jawaban menyebut dasar ringkas per hari ini.
Lingkup awal: Litmas mendekati/melewati tenggat, klien
wajib lapor hari ini + besok (manual + turunan existing),
ringkasan beban (Aktif Bimbingan, Litmas berjalan, tugas
berikutnya PK), pengakhiran terdekat/H-7, sapaan/bantuan;
pertanyaan cepat + bantuan + penolakan di luar lingkup
dijawab server langsung, pertanyaan bebas dalam lingkup
disusun model lokal dari fakta server. Karena jawaban
model lokal lama (±50 detik, pemakaian pertama ±2,5
menit): pertanyaan bebas yang belum terjawab sesudah
jeda singkat dibalas balon penenang ramah bervariasi +
indikator titik mengetik beranimasi halus, penenang
menyusul jujur bila menunggu lama tanpa progres palsu/
hitung mundur; pertanyaan cepat server-langsung tanpa
penenang; selama menunggu user bisa minimize dan pindah
menu, jawaban tetap masuk percakapan dan tombol Mona
memberi tanda halus jawaban baru (tanpa bunyi/pop-up,
layar tidak dikunci); gagal/timeout Mona minta maaf
sopan + tombol Coba lagi. Batas tunggu browser 6 menit
pola v3.11, pembatalan browser menjalar. Endpoint
POST /api/chatbot-mona wajib login; ai_log permukaan
'chatbot-mona' penyedia lokal tanpa isi chat. Uji server
AI lokal tiruan + database samaran dua PK (kebocoran
antar-PK, karangan angka/nama model, data kosong, nama
ambigu), tanpa API key asli dan tanpa panggilan keluar
selain 127.0.0.1 tiruan.

## Definisi v3.20

Carousel berita positif pemasyarakatan di halaman login
(Fayhsa 23 Des 2026 23:27 WIB: quotes login diganti link
positif terkait pemasyarakatan dari berita Google/Detik/
Kompas/KompasTV/DetikNews bergantian kayak slide/carousel;
23:29 WIB: kutipan PASTI ikut sebagai slide pertama, bangun
malam ini juga). Slide pertama SELALU kutipan PASTI existing
persis apa adanya di login + ganti password; slide berikutnya
berita positif pemasyarakatan judul teks saja + nama media +
tanggal, tautan membuka berita di tab baru rel noopener,
bergantian halus ±6 detik transisi opacity/transform saja,
indikator titik kecil bisa diklik, berhenti berganti saat
kursor/sentuh/fokus di carousel atau user mengetik di form
auth lalu lanjut lagi, tinggi area carousel stabil (slide
bertumpuk satu sel grid, judul panjang dipotong rapi 3
baris) sehingga form login tidak bergeser/berkedip, HP
menyesuaikan tanpa menutupi form, gelap/terang terbaca di
atas foto gedung dengan bayangan teks existing, cetak tidak
menampilkan carousel, prefers-reduced-motion slide diam
(titik tetap bisa diklik). Berita diambil server Monalisa
berkala di latar (saat start dijeda 30 detik + tiap 6 jam,
timeout 12 detik per sumber, User-Agent jujur, satu ambil
berkala bukan per pengunjung, tidak memblokir start/request
login) dari RSS publik penerbit: DetikNews
(news.detik.com/rss), Detik (rss.detik.com/index.php/
detikcom), Kompas (kompas.com/getrss/nasional + regional +
megapolitan), Antara (antaranews.com/rss/terkini.xml), dan
Google News RSS pencarian kata kunci balai pemasyarakatan/
griya abhipraya/klien pemasyarakatan/pembimbing
kemasyarakatan (media lokal + situs Bapas ikut terangkat,
nama media dari elemen source, ekor judul " - Media"
dibuang); bukan scraping halaman, tanpa paywall/login,
tanpa dependensi npm baru (fetch bawaan Node + parsing RSS
ringan lib/berita-login-v320.js, tanpa gambar media, tanpa
HTML mentah sumber, tanpa pelacak pihak ketiga). Saringan
positif ketat eksplisit di kode: judul/ringkasan wajib kata
pemasyarakatan (pemasyarakatan/Bapas/balai pemasyarakatan/
pembimbing kemasyarakatan/griya abhipraya/klien
pemasyarakatan/reintegrasi; warga binaan hanya berbarengan
pembinaan/pembimbingan) DAN kata positif/kegiatan
(pembimbingan/pendampingan/pelatihan/keterampilan/
kewirausahaan/panen/bakti sosial/bersih-bersih/prestasi/
penghargaan/kesempatan kedua/kemandirian/dll.); daftar kata
tolak eksplisit (kabur/melarikan diri/pungli/gratifikasi/
korupsi/kekerasan/tewas/bunuh/cabul/pelecehan/razia/sidak/
barang terlarang/kerusuhan/bentrok/protes/demo/ditangkap/
tersangka/terdakwa/vonis/hukuman mati/dll.) menolak apa pun
kata positifnya; narkoba/sabu/ganja dll. ditolak kecuali
konteks rehabilitasi positif jelas (rehabilitasi +
pendampingan/pemulihan). Dedupe judul mirip (kemunculan
pertama menang, tautan langsung penerbit di atas agregator),
urut terbaru, maks tampil 8, buang lebih tua dari 30 hari
dan tanpa tanggal sah. Cache daftar berita berkas
data/cache-berita-login-v320.json di luar GitHub (bukan data
klien, disaring ulang saat dibaca); hasil ambil kosong tidak
menimpa cache lama. Endpoint publik GET
/api/publik/berita-login tanpa login hanya mengembalikan
judul/media/tanggal/tautan + diperbarui_pada, tanpa data
Monalisa apa pun dan tanpa detail internal, Cache-Control
public max-age=300 pengecualian sadar isi publik (halaman/API
sensitif tetap no-store). Judul/media dari luar di-escape
saat render (textContent/esc), tautan hanya http/https.
Gagal ambil/internet mati/daftar kosong = carousel hanya
slide kutipan PASTI, tampilan persis sebelum v3.20, login
tidak pernah kosong/rusak/terlambat gara-gara berita.
Ketersediaan berita positif Detik/Kompas tidak dijamin tiap
hari; carousel terisi dari sumber yang lolos saringan. Uji
sumber RSS tiruan lokal + sandbox server (saringan
positif/kasus/non-pemasyarakatan, dedupe/umur/jumlah,
endpoint tanpa login hanya empat field, cache kosong aman),
tanpa internet asli.

## Definisi v3.21

Perluasan + perapihan chatbot Mona (Fayhsa 23 Des 2026
23:34-23:45 WIB). Lingkup baru: daftar klien
berjalan/Aktif Bimbingan user (nama + nomor registrasi +
kategori/program ringkas, total disebut, tampil maks 15
nama, sisanya diarahkan ke Daftar Klien), Litmas berjalan
user (nama + jenis + tenggat), klien anak vs dewasa user
(angka + rincian ringkas), wajib lapor minggu ini (nama +
tanggal, aturan geser libur existing); semua fakta server
sesuai hak akses existing, uji kebocoran antar-PK dua arah
termasuk lingkup baru. Default jawaban: pertanyaan bebas
diketik user dijawab AI lokal (penenang + verifikasi
anti-karangan v3.19 penuh), tombol pertanyaan cepat
dijawab format data server langsung tanpa model/penenang,
sapaan/penolakan luar lingkup server langsung; model tidak
tersedia/saklar mati untuk lingkup data = jujur sedang
tidak tersedia + format data server cadangan. Jawaban
daftar (klien berjalan, Litmas berjalan/tenggat, wajib
lapor, pengakhiran, anak-dewasa) dirender tabel manis di
balon Mona (kepala navy-emas pastel, sudut membulat
selaras chatbox, baris selang-seling lembut, HP tidak
melebar keluar jendela, gelap/terang jelas) untuk tombol
cepat dan jawaban AI bebas; isi sel persis data server
ter-escape, model hanya pengantar/penutup. Logo tombol +
avatar lebih terang di atas lingkaran krem emas pucat
(logo asli, tidak digambar ulang); transisi
minimize/memunculkan halus menyusut/membesar dari arah
tombol ±300ms opacity+transform, prefers-reduced-motion
dihormati; chatbox/balon/kolom ketik/tombol cepat/tabel
lebih membulat lembut. Percakapan tersimpan sementara
hanya di browser perangkat itu (sessionStorage berkunci
per user login, maks 60 pesan), refresh tidak
menghilangkan, tidak masuk database/audit/server, hilang
saat logout/sesi berakhir. APP_VERSION v3.21.

## Definisi v3.22

Slide login manual Instagram Bapas (Fayhsa 23 Des 2026
23:50-23:52 WIB: berita dari IG Bapas Jakarta Barat;
manual dulu, jalur otomatis API resmi nanti). Kartu Admin
TU "Slide Login — Instagram Bapas" di section baru
Tampilan Login halaman Admin: tempel tautan postingan/
reel Instagram + judul singkat wajib maks 160 karakter
(kepanjangan ditolak) + tanggal postingan boleh kosong
(= tanggal input, masa depan ditolak); daftar bisa
naik/turun urutan, nonaktifkan/aktifkan, hapus. Hanya
ADMIN_TU mengelola, Kepala/PK/peran lain 403 server.
Validasi lib/slide-login-v322.js: hanya https
instagram.com/www.instagram.com /p/|/reel/|/reels/|/tv/
<kode> (boleh berawalan akun), domain lain/http/
javascript:/data:/profil ditolak, tautan dinormalkan
kanonis tanpa query pelacak. Urutan carousel login +
ganti password: kutipan PASTI pertama selalu, slide
manual aktif urutan Admin, lalu berita RSS v3.20; total
maks 12 slide termasuk kutipan, manual publik maks 8,
berita mengisi sisa. Tampil judul teks + label Instagram
Bapas Jakarta Barat + tanggal, klik tab baru noopener,
tanpa gambar Instagram, judul di-escape. Simpan tabel
kecil slide_login_manual (bukan data klien); audit/
aktivitas siapa menambah/mengurutkan/mengaktifkan/
menghapus tanpa judul/tautan. Endpoint publik
berita-login: slide_manual aktif + berita, hanya
judul/label/tanggal/tautan, tanpa data Monalisa;
nonaktif/terhapus tidak tampil. Kosong = persis v3.20/
kutipan saja, login tidak rusak. API otomatis Instagram
dan scraping tidak dibangun. APP_VERSION v3.22.

## Definisi v3.23

Tema warna Preview Chatbot Mona diterapkan menyeluruh ke
Monalisa (Fayhsa 24 Des 2026 00:30 WIB). Token persis
preview menjadi variabel pusat public/style.css terang +
gelap, alias variabel lama menunjuk token baru; sidebar
gradasi navy item aktif inset emas, kartu radius 18-20,
ikon pastel radius 13, pill pastel, tombol primer gradasi
135deg, bayangan navy lembut, emas aksen saja. Sapuan:
sidebar/header/kartu statistik/tab adaptif v3.08/tabel/
form-dropdown/tombol/badge-tag/modal/toast/login selaras.
Mode gelap/terang per perangkat tetap pengendali, semantik
status + kategori asesmen terpisah, cetak/PDF resmi + logo
asli tidak ditema ulang, jarak v3.06 + tab tanpa refresh +
login ringan utuh. Font preview sekalian dipasang lokal
(Fayhsa 24 Des 2026 00:33 WIB, dilipat ke v3.23 sebelum
push): Plus Jakarta Sans variable wght 200-800 subset
latin woff2 52.456 byte dari repo resmi google/fonts
ofl/plusjakartasans (OFL 1.1, public/fonts/OFL.txt),
@font-face lokal font-display:swap tanpa preload,
--font utama + login, tanpa Google Fonts/CDN, cetak/PDF
resmi tetap --font sistem. Berkas biner font tidak ikut
push snapshot teks (UTF-8 saja) — penempatan terpisah ke
kedua folder PC sesudah pull, fallback system-ui sampai
berkas ada di PC. APP_VERSION v3.23.

## Definisi v3.24

Preview gambar slide login Instagram bergradasi transparan
(Fayhsa 24 Des 2026 00:36 WIB). Slide Instagram carousel
login/ganti password jadi kartu preview: gambar postingan
memenuhi kartu radius 18, gradasi navy transparan memudar
kiri->kanan + bawah->atas tema v3.23, judul/label/tanggal
terbaca di atasnya, seluruh kartu klik membuka postingan
tab baru noopener. Server mengunduh og:image publik
postingan sekali saat Admin menambah slide (slide lama
latar belakang, jeda coba lagi sejam), validasi host ketat
anti-SSRF (instagram.com; gambar *.cdninstagram.com/
*.fbcdn.net; redirect + ukuran + waktu dibatasi),
dikecilkan maks 720px JPEG sharp, simpan lokal
data/cache-slide-login/slide-<id>.jpg di luar GitHub,
hapus slide menghapus berkas. Login hanya memuat gambar
lokal kecil lazy, tanpa hotlink CDN/pelacak; endpoint
publik gambar hanya slide aktif, thumbnail Admin semua
slide. Gagal ambil = preview cadangan gedung-login.jpg +
gradasi sama, login tidak rusak/terlambat, kutipan/berita
utuh. Lib lib/preview-slide-login-v324.js, test
tools/test-v324.mjs. APP_VERSION v3.24.

## Definisi v3.25

Submenu Admin lima panel (Fayhsa 24 Des 2026 00:44 WIB:
"Menu dan submenu Admin disamakan persis di desktop dan
HP: Komunikasi, Dokumen, AI, Tampilan Login, Catatan &
Riwayat. Klik satu submenu, yang tampil hanya settingan
itu, tidak gulir halaman panjang lagi..."). Halaman Admin
admin-fonnte yang sejak v3.13 section-nya bertumpuk satu
halaman panjang kini tab adaptif v3.08 berikon (desktop
label penuh, HP ikon + label aktif melebar, tema v3.23)
dengan lima panel; klik submenu hanya mengganti panel
(gantiSubmenuAdmin, panel lain hidden tetap di DOM, isian/
draft utuh, tanpa show()/refresh page, submenu terpilih
bertahan sesudah simpan). Tiap panel ringkasan status
singkat chip di atasnya dari data existing yang dimuat
kartu-kartunya (WhatsApp/token/email aktif-tidak, konsep
Surat Perintah aktif/belum, penyedia AI terpilih + fitur,
slide aktif dari total + urutan carousel, perubahan token
tercatat), jujur memuat/kosong. Isi berkelompok visual
(.admin-kelompok) supaya kartu Fonnte dan konsep Surat
Perintah tidak menumpuk, tanpa memecah rangkaian terkait:
token WhatsApp + status pengingat + kirim pesan uji + log
pengiriman tetap satu rangkaian Komunikasi, konsep Surat
Perintah bersama riwayatnya di Dokumen, AI satu kelompok,
slide login bersama keterangan carousel berita, riwayat
perubahan token di Catatan & Riwayat. Fungsi/endpoint/hak
akses tidak berubah: kelola khusus Admin TU server-side,
Kepala tetap melihat status/log (submenu AI/Tampilan
Login tidak tampil), Mona/AI Sempurnakan/slide v3.24/
tema-font v3.23 utuh. Test tools/test-v325.mjs.
APP_VERSION v3.25.

## Definisi v3.26

Preview slide Instagram login sesuai link + cadangan manual
(Fayhsa 24 Des 2026 00:58 WIB, screenshot postingan "Tolak
Gratifikasi" bapasjakbar: preview sesuai link). Slide id1
dibuat sebelum v3.24 live sehingga cache preview kosong di
kedua PC dan jeda coba-lagi sejam v3.24 menahan pemulihan;
crop poster dari screenshot Fayhsa ditaruh parent ke
data/cache-slide-login/slide-1.jpg PC migrasi sebagai
pemulihan segera (mekanisme berkas lama dihormati, tidak
ditimpa). v3.26: slide tanpa berkas unduhan dicoba segera
saat server start/Admin dibuka/carousel dimuat (jeda latar
30 detik, anti-dobel), header peramban wajar, fallback
halaman embed publik /p/<kode>/embed/ bila halaman utama
menolak/tanpa og:image, host ketat anti-SSRF + batas
ukuran/waktu v3.24 tetap. Kegagalan dicatat jujur
(preview_alasan/preview_dicoba_pada) dan tampil di kartu
Admin (status ada/belum + sumber + alasan singkat) dengan
tombol "Ambil ulang preview" khusus Admin TU memaksa
sekarang. Pengambilan otomatis dari link jalan utama; pintu cadangan terakhir: unggah gambar preview
manual per slide JPG/PNG/WebP maks 5 MB dikecilkan maks
720px JPEG lokal, ganti/hapus, mengalahkan unduhan.
Berkas cache: slide-<id>-manual.jpg > slide-<id>-unduhan.jpg
> slide-<id>.jpg lama/efektif; hapus slide membersihkan
ketiganya. Login ringan, gradasi transparan v3.24, fungsi
lain tidak berubah. Lib lib/preview-slide-login-v324.js
diperluas, test tools/test-v326.mjs. APP_VERSION v3.26.

## Definisi v3.27

Menu Admin + kartu satu kolom (Fayhsa 24 Des 2026 01:08 WIB:
"menu admin fonnte dan surat perinta diubah lah namanya,
terus buatkan sub menu sesuai isinya, terus layout kartunya
jangan berantakan gitu disusun satusatu aja ke bawah gak
usah dibuat ada dua kolom gitu ya"). Nama menu sidebar,
judul halaman (subjudul lima submenu), label modul Hak
Akses, dan pesan error menjadi "Admin" saja; id/route
admin-fonnte, endpoint, dan hak akses (kelola Admin TU,
Kepala lihat status/log) tidak berubah, label lama nol
sisa di public/app.js + server.js. Lima submenu v3.25
sesuai isinya tetap persis desktop + HP, klik hanya panel
itu, rangkaian terkait satu submenu. Layout kartu semua
submenu Admin satu-satu ke bawah satu kolom penuh (blok
v3.27 di akhir public/style.css menimpa grid dua kolom
v3.13 khusus .admin-panel, termasuk grid bersarang konsep
Surat Perintah), jarak ritme v3.06, lebar maks 920px.
Hanya halaman Admin. Test tools/test-v327.mjs.
APP_VERSION v3.27.

## Definisi v3.28

Menu cepat chatbot Mona bisa disembunyikan dan dimunculkan
(Fayhsa 24 Des 2026 01:10 WIB: "menu cepat di chat bot
bisa di sembunyikan dan di munculkan ya biar kolom
chatnya gak kekecilan keliatannya"). Tombol toggle kecil
"Menu cepat" ber-chevron (aria-expanded, aria-controls
monaCepat) di atas chip pertanyaan cepat; disembunyikan =
chip runtuh (max-height/opacity, tabIndex -1, aria-hidden)
dan area pesan flex:1 membesar memakai ruangnya tanpa
celah kosong, dimunculkan kembali seperti semula.
Transisi halus ringan, prefers-reduced-motion tanpa
transisi. Pilihan diingat per perangkat localStorage
monalisa-mona-menu-cepat ('1'/'0'), diterapkan saat panel
dipasang, tidak reset tiap buka/minimize/pindah halaman.
Desktop + HP, terang + gelap token tema, kolom ketik +
tombol kirim tetap di bawah tidak tertutup, minimize dan
fungsi chat/AI lokal tidak berubah. Markup
public/index.html, logika public/app.js, gaya blok v3.28
akhir public/style.css. Test tools/test-v328.mjs.
APP_VERSION v3.28. Tambahan paket yang sama: nama menu
Admin (v3.27) menjadi "Admin API" di semua permukaan
(sidebar, judul halaman, label modul Hak Akses, pesan
error menu Admin API, aria-label Submenu Admin API);
id/route admin-fonnte dan hak akses tidak berubah.

## Definisi v3.29

Sapuan tema audit + chatbot Mona persis preview (Fayhsa
24 Des 2026 01:17 WIB: "Bereskan semua sayang, tema +
Mona persis preview", sesudah audit baca-saja tema/font/
tab seluruh halaman + desain chatbot lawan
preview-chatbot-mona; 01:17 WIB dokumen PDF siap cetak
tidak usah, sudah sesuai — print/PDF resmi + logo asli
tidak disentuh). A. Tema: consent asesmen layar aplikasi
mode gelap .consent-isi var(--surface)+color var(--ink),
.consent-kv-baris span var(--muted) (tidak lagi putih di
atas putih); navy grafik/peta/theme-color lama
#0B1F3A/#12315E menjadi token preview #16305c/#0f2347,
tooltip peta gradasi token, #FFD75E menjadi emas cerah
#e7c65a; kartu perhatian Beranda, chip filter aktif, dan
role-card terpilih dari kuning pucat lama menjadi
gold-soft + border gold (gelap sehat); radius alert/ok/
notice 14px, kepala Profil 360 20px, keterangan/pipeline
16px; CSS kritis login app.js nilai token preview
(tombol Masuk gradasi 135deg navy-soft ke navy-deep,
autofill, ikon emas cerah); --border didefinisikan alias
var(--line). Status semantik tetap terpisah. B. Mona
persis preview-chatbot-mona/index.html, fungsi AI lokal/
data asli/toggle menu cepat v3.28 tetap: avatar foto
assets/mona.webp disalin public/mona.webp (22.046 byte,
biner tidak ikut push teks, parent menempatkan ke kedua
PC; belum ada = inisial M lingkaran navy jujur, bukan
gambar rusak) launcher 48px/header 52px/mini balon 30px
border emas cerah; launcher pill gradasi 135deg label
"Tanya Mona / Siap membantu Bapak/Ibu", titik online
hijau #2fa866, badge merah hanya jawaban baru; teaser
sapaan sekali tampil, ditutup/dibuka tidak tampil lagi
per perangkat (localStorage
monalisa-mona-teaser-ditutup), hilang sendiri 14 detik;
panel 392px maks 620px radius 24 (HP 22), latar chat-bg
#eef3fa gelap #0e1c33 pola titik pastel-2 22px, header
gradasi 135deg status "Online — siap membantu
Bapak/Ibu" + minimize dan tutup x 38px; balon radius 18
sudut 5 padding 11/15 lh 1,62 maks 78%, Mona putih gelap
#1a2c4e, pengguna solid #1d3d70 gelap #2a4d8f teks putih
tanpa avatar pengguna (v3.21 dihapus mengikuti preview),
animasi fade-up; chip putih border pastel-2 1,5px teks
navy-soft gelap emas cerah padding 8/14, toggle menu
cepat v3.28 diselaraskan; input/kirim 48px, placeholder
"Ketik pertanyaan Bapak/Ibu di sini…", kirim ikon pesawat
terisi putih nonaktif saat kosong, kaki panel "Mona
membantu seputar penggunaan Monalisa ya, Bapak/Ibu.";
minimize minibar putih avatar 40 + "Mona / Ketuk untuk
melanjutkan obrolan" + chevron, tutup x kembali launcher,
Escape minimize. Desktop + HP terang + gelap,
prefers-reduced-motion dihormati. Test
tools/test-v329.mjs. APP_VERSION v3.29. Tambahan paket
yang sama (Fayhsa 24 Des 2026 01:19 WIB + screenshot:
"gambar di preview instagram gak penuh nih"): gambar
preview Instagram kartu slide login + ganti password
tampil PENUH tidak terpotong/ter-zoom — poster potret
object-fit contain di sisi kanan kartu lanskap, ruang
kosong diisi latar buram dari gambar yang sama (cover +
blur + gelap navy, diskalakan supaya tepi buram tidak
bocor) sehingga kartu tetap penuh rapi; gradasi
transparan + judul/label/tanggal tetap terbaca di kiri,
seluruh kartu klik tetap membuka Instagram, cadangan
foto gedung bila preview gagal. Desktop + HP.
Caption postingan ikut tampil (Fayhsa 24 Des 2026
01:21 WIB: "Munculkan caption-nya sekalian sayang"):
saat preview diambil dari link, caption diambil dari
og:description halaman/embed publik yang sama, awalan
jumlah like/komentar + nama akun + tanggal dibersihkan,
disimpan kolom caption slide_login_manual maks 600
karakter, tampil cuplikan maks 2 baris terpotong rapi
di bawah judul di atas gradasi (desktop + HP); slide
lama tanpa caption dicoba lengkapi saat ambil ulang
preview/Admin dibuka/carousel dimuat; Admin TU bisa
lihat/edit caption per slide di kartu Tampilan Login
(PUT caption, kosong = dihapus), edit Admin tidak
tertulis ulang pengambilan latar (ambil ulang paksa
memperbarui); tanpa caption jujur tampil seperti
sebelumnya. Contoh caption Tolak Gratifikasi berawalan
"Bapas Kelas I Jakarta Barat berkomitmen mewujudkan
pelayanan publik yang bersih, transparan, dan
berintegritas."
Penyesuaian Fayhsa 24 Des 2026 01:22 WIB: "di
sesuaikan aja gambarnya kalo portrait posisikan di
seblah kanan" — gambar potret rata kanan kartu
(object-position right center, contain penuh), teks
judul+caption+label di kiri di atas gradasi navy
memudar ke kanan; gambar lanskap tetap penuh; latar
buram pengisi tetap bila perlu.
Penyesuaian Fayhsa 24 Des 2026 01:23 WIB: "kalo
landscpe bisa lebih lebar ke kiri kan tetep mentok di
kanan" — gambar selalu mentok rata kanan setinggi
kartu; potret sempit di kanan, lanskap melebar lebih
ke kiri mengikuti lebar alaminya (height 100%, width
auto, max-width kartu, contain penuh tidak terpotong),
teks judul/caption kiri di atas gradasi menyesuaikan.

## Definisi v3.30

Mona maksimal (Fayhsa 24 Des 2026 01:30 WIB: "chtbotnya
belum maksimal nih" + kalimat cadangan frontend persis).
Diagnosis: kalimat cadangan itu hanya dari catch frontend
kirimMonaV319 saat api() melempar (timeout browser 6 menit/
sambungan/HTTP gagal) — endpoint server selalu menjawab
JSON untuk di-luar-lingkup/model gagal. Penyebab paling
mungkin: model lokal dingin pada pertanyaan bebas pertama
— antrean menunggu pastikanSiap (muat llama-server maks
180 detik + pemanasan maks 300 detik) lalu jawaban maks
300 detik, tanpa batas keseluruhan, sehingga melewati
batas browser 360 detik dan frontend membatalkan; antrean
Sempurnakan Kalimat di depan juga menunggu tanpa batas.
Selain itu lingkup lama tidak mengenali pertanyaan cara
pakai (registrasi/Litmas/sprint/asesmen/Admin API/Sidang
TPP/anev/kritik = di luar lingkup) dan "siapa PK klien X"
jatuh ke daftar klien berjalan.
Perbaikan: (1) panduan cara pakai 9 topik terkunci di
lib/chatbot-mona-v319.js (panduan-registrasi/litmas/
sprint/asesmen/admin-api/wajlap/sidang-tpp/anev/kritik)
+ klien-spesifik dijawab server langsung seketika tanpa
model, tetap terjawab saat saklar AI mati/model belum
terpasang; jawaban klien spesifik menyebut nama PK
penanggung jawab dari data server ber-hak-akses (kosong =
jujur belum tercatat, ambigu diminta memilih, tidak
ditemukan untuk hak akses itu dijawab jujur). (2) Data
dijawab fakta server seketika; model lokal hanya
menyusun kalimat bila keadaan siap + antrean kosong,
batas 45 detik, verifikasi karangan tetap, gagal =
jawaban server. (3) Pemanasan latar: server start (saklar
aktif) + panel Mona dibuka (POST /api/chatbot-mona/
panaskan, auth, tanpa data). (4) Frontend batas 90 detik,
sebab gagal dibedakan (terlalu lama/sesi berakhir/
sambungan terputus), Coba lagi mengulang pertanyaan
terakhir persis tanpa duplikat balon pengguna, penenang
menyesuaikan. Mona tetap AI lokal saja (tidak Google),
PK hanya caseload, tidak mengarang data. Test
tools/test-v330.mjs. APP_VERSION v3.30.
Pertanyaan persis Fayhsa "wajib lapor hari ini mona"
terklasifikasi wajlap fokus hari ini dan wajib lolos
uji: daftar klien wajib lapor hari ini sesuai hak akses
+ status Terjadwal/Sudah hadir (jam tidak tercatat di
jadwal), jujur bila tidak ada, tanpa menunggu model;
varian siapa wajib lapor hari ini/besok/minggu ini sama.


## Definisi v3.31

Admin API submenu beneran, kartu konsisten, overflow
dibereskan (Fayhsa 24 Des 2026 01:32 WIB: "terus kok menu
admin api submenu pake tab ya ? udah gitu kartu tiap menu
gak konsisten gak sama kayak di menu komunikasi, terus
halaman layanan google api backend melebihi kotak
kartunya"). Submenu Admin API tidak lagi tab adaptif
v3.25: daftar submenu vertikal di kiri panel desktop
(Komunikasi/Dokumen/AI/Tampilan Login/Catatan & Riwayat,
ikon + label + ringkasan status singkat dari pemuat yang
sama lewat afTulisRingkas/AF_NAV_RINGKAS), klik hanya isi
submenu itu tampil di kanan, panel lain tetap di DOM
tersembunyi sehingga draft tidak hilang, pilihan terakhir
diingat per perangkat (localStorage
monalisa-admin-submenu, aria-current page); HP daftar
submenu jadi baris gulir rapi di atas isi, tetap satu isi
tampil. Kartu tiap submenu disapu satu gaya seperti
Komunikasi (kelas admin-kartu pada 11 kartu: WhatsApp
status/token/uji/log, email, konsep Surat Perintah +
riwayat + riwayat pengaturan, AI, slide login, riwayat
token — kepala judul + penjelasan singkat, isi, tombol
aksi, padding 22/24 radius 20, jarak ritme field), susun
satu-satu ke bawah satu kolom (v3.27 tetap). Overflow:
kotak Google API (admin-google-box) dan nilai panjang
(URL layanan konsep Surat Perintah, model/API key
tersamar Google, status) membungkus overflow-wrap
anywhere di dalam kartu, kv 170px minmax(0,1fr) (HP satu
kolom), input/textarea/select dan tombol maks selebar
kartu, tabel/pre/log overflow-x auto sendiri, list-row
membungkus; desktop + HP terang + gelap. Fungsi/
endpoint/hak Admin TU + Kepala lihat status tidak
berubah. Test tools/test-v331.mjs. APP_VERSION v3.31.

## Definisi v3.32

Preview Instagram full di belakang teks bergradasi
transparan, layout menyesuaikan orientasi (Fayhsa
24 Des 2026 01:39 WIB: "untuk preview gambar di belakang
teks dengan gradasi transparan bisa full gambarnya mau
portrait atau landscape. jadi full gambarnya tapi tetap
menyesuaikan layout dan ukuran ya jangan menutupi").
Slide Instagram login + ganti password: gambar preview
tampil FULL utuh tidak terpotong (object-fit contain
memenuhi kartu) di belakang teks, potret maupun lanskap;
gradasi transparan navy di atas gambar — kiri pekat
(.96) untuk judul/caption/label, memudar ke kanan
(.06) memperlihatkan gambar, ditambah penggelapan
bawah; lanskap gradasi kiri .94 memudar lebih cepat.
Orientasi dideteksi JS dari rasio natural gambar
(potret <0,92, kotak, lanskap >1,08; data-orientasi +
--rasio-gambar + --lebar-gambar), termasuk gambar cache
dan cadangan gedung. Layout/ukuran menyesuaikan: tinggi
kartu dihitung dari lebar kartu dibagi rasio dibatasi
wajar (potret min 248 maks 312 desktop, 224-264 HP;
lanskap min 184 maks 260, HP 168-228), potret gambar
mentok kanan setinggi kartu teks kiri maks 58% (HP 66%),
lanskap gambar selebar kartu teks maks 74% (HP 88%).
Lapisan tegas latar buram (z0, opacity .5, hanya pengisi
ruang kosong) < gambar (z1) < gradasi (z2) < teks (z3,
bayangan teks) < dot carousel (z4 di bawah area, tidak
tertutup). Tinggi area carousel mengikuti slide aktif
dengan transisi height .65s (kutipan/Instagram/berita
tidak melompat kasar), resize menyesuaikan lagi,
prefers-reduced-motion tanpa transisi. Klik tetap
membuka Instagram tab baru noopener, caption cuplikan
maks 2 baris tetap, desktop + HP. Tambahan Fayhsa
01:41 WIB: alamat layanan URL Apps Script panjang dan
baris Kode Akses Rahasia kartu konsep Surat Perintah
masih melewati kotak kartu di perangkatnya walau v3.31
— diperbaiki khusus (kelas admin-kartu-sprint overflow
hidden, admin-kv-panjang minmax(120px,170px)
minmax(0,1fr) HP satu kolom, dd alamat + kode akses
admin-nilai-panjang overflow-wrap anywhere, input
alamat/kode admin-input-panjang selebar kartu
box-sizing min-width 0), disapu field panjang lain
Admin API (token WhatsApp, API key Google/Resend +
baris statusnya). Nilai asli tidak ditulis di
test/log/laporan. Test
tools/test-v332.mjs. APP_VERSION v3.32.

## Definisi v3.33

Submenu AI dan Tampilan Login Admin API dipecah kartu
section terpisah seperti Komunikasi (Fayhsa 24 Des 2026
01:44 WIB: "sub menu ai dan tampilan login kartunya belum
di pisah seperti di submenu komunikasi nih, gak rapi
jadinya, dibuat section gitu kartunya gak cuma satu").
AI yang semula satu kartu menjadi empat kartu admin-kartu
satu kolom ke bawah: Penyedia AI (status penyedia/AI
Lokal/Google API, pilihan radio lokal/Google, kotak
Google berisi peringatan + API key tersamar + model +
konfirmasi + hapus key), Sempurnakan Kalimat PK (status
saklar/batas, saklar fitur, batas panjang isian, tombol
Simpan Pengaturan AI yang tetap menyimpan pilihan
penyedia kartu sebelumnya — id field tidak berubah),
Chatbot Mona (status AI Lokal, saklar mengikuti saklar
fitur AI tanpa kontrol dobel, sumber jawaban data hak
akses), dan Aktivitas AI (catatan pemakaian terakhir
tanpa isi teks). Tampilan Login yang semula satu kartu
menjadi tiga kartu: Urutan & Status Carousel Login
(urutan kutipan PASTI → slide Instagram aktif → berita,
hitungan slide aktif, keterangan preview otomatis/manual
cadangan), Tambah Slide Instagram (tautan/judul/tanggal
+ tombol Tambah), dan Daftar Slide, Preview & Caption
(daftar urutan tampil, status preview per slide, caption,
ambil ulang, gambar manual, naik/turun, aktif/nonaktif,
hapus); keterangan urutan carousel lama di panel pindah
ke kartu status, tidak dobel. Label kelompok submenu
menyebut section-nya. Dokumen (konsep Surat Perintah +
riwayat + riwayat pengaturan) dan Catatan & Riwayat
(riwayat token) dicek sudah terpisah/konsisten seperti
Komunikasi, tidak diubah. Ringkasan status submenu,
draft tidak hilang pindah submenu (panel tetap di DOM),
overflow v3.31/v3.32, desktop + HP terang + gelap, dan
hak Admin TU/Kepala (AI + Tampilan Login khusus Admin
TU) tidak berubah; tidak ada fungsi hilang/dobel.
Test tools/test-v333.mjs. APP_VERSION v3.33.

## Definisi v3.34 — titik carousel login rapi di bawah slide

Fayhsa 24 Des 2026 01:48 WIB mengirim screenshot titik
carousel login tumpang tindih teks slide (judul berita/
tanggal), bentuk pill kuning dan lingkaran berantakan di
atas teks: "titik carousel atau slidenya kok gini deh".
Indikator carousel login + ganti password diperbaiki
menjadi satu baris bersih di bawah area slide dalam
aliran normal (flex column, posisi statis, bukan absolut/
menimpa teks/gambar/gradasi), tombol dot di-reset dari
gaya tombol umum (appearance/padding/min-height/font
nol), ukuran seragam 8px, aktif pill emas 24px, tidak
aktif titik pastel/abu, jarak rata 8px, bisa diklik
pindah slide dengan aria-label + aria-current. Tinggi
area carousel v3.32 tetap menyesuaikan slide aktif tanpa
lompat dan diukur ulang sesudah font termuat supaya teks
yang membesar tidak tertimpa dot. Fokus desktop (di HP sudah
benar kata Fayhsa, tampilan HP tidak diubah), terang +
gelap, prefers-reduced-motion tanpa transisi dot. Sapuan
indikator carousel lain: hanya carousel login ini yang
memakai dot indikator. Test tools/test-v334.mjs.
APP_VERSION v3.34.

## Definisi v3.35 — Mona paham rentang pengakhiran + sanjungan

Fayhsa 24 Des 2026 02:08 WIB bertanya ke Mona "kamu bisa
cek juga gak klien aku yang berakhir tahun besok ?" tetapi
Mona hanya menjawab rentang 30 hari, lalu koreksi "bukan
tahun 2027 maksudnya" dijawab di luar cakupan. Intent
pengakhiran Mona diperbaiki: paham "berakhir tahun
besok/tahun depan", "berakhir tahun 2027" (tahun tertentu),
"berakhir tahun ini", bulan tertentu (nama bulan dengan/
tanpa tahun, bulan ini/depan), rentang 30/90 hari (dan
n bulan), tanpa rentang = pengakhiran terdekat 30 hari
seperti sebelumnya. Jawaban dari data server sesuai hak
akses (PK caseload sendiri): jumlah + daftar nama +
tanggal berakhir dalam rentang itu urut tanggal, tampil
maks 15 + sisa disebut, jujur bila tidak ada, pemberitahuan
H-7 tetap disebut bila sudah jatuh tempo. Koreksi lanjutan
dalam sesi panel yang sama ("bukan tahun 2027 maksudnya")
dipahami sebagai koreksi rentang pertanyaan pengakhiran
sebelumnya — riwayat pertanyaan pengguna sesi panel (teks
saja maks 6, tidak disimpan server) dikirim frontend;
tanpa riwayat pun "tahun 2027" + berakhir/klien cukup
dikenali. Tambahan Fayhsa 02:09 WIB "kalimat sanjungan
dari user juga gak di respon ama mona": sanjungan/pujian/
terima kasih/sapaan hangat ("kamu pinter deh", "makasih
mona", "bagus banget", "hebat", "cantik", "keren")
dijawab ramah sopan seperti perempuan dengan variasi wajar
tidak berlebihan lalu menawarkan bantuan berikutnya, tidak
jatuh ke di luar cakupan. Mona tetap AI lokal/data server
v3.30, tidak mengarang. Test tools/test-v335.mjs.
Batasan wajar (Fayhsa 02:10 WIB "kasih batasan yang
wajar lah"): sanjungan sopan hangat secukupnya, tidak
genit/berlebihan/romantis, tidak mengaku manusia/
perasaan, tetap asisten kerja Bapas; pertanyaan pribadi/
romantis/rayuan diarahkan halus kembali ke bantuan
Monalisa; data hanya sesuai hak akses, nasihat/keputusan
hukum tetap petugas/pejabat, tidak mengarang — tertulis
di prompt terkunci + jawaban server. Setiap pertanyaan data pengguna dijawab detail dari
data server sesuai hak akses, jangan menyerah: klien
berjalan/aktif/berakhir rentang apa pun, wajib lapor,
tenggat Litmas, beban, anak/dewasa, PK klien, status
layanan, jadwal Sidang TPP pengguna, tugas pengguna —
rincian nama/tanggal/status/jumlah; ambigu ditanya balik
spesifik nama/rentang, bukan ditolak; tidak ada dijawab
jujur + rentang yang dicek. Sapaan menyesuaikan pengguna login (Fayhsa 02:11 WIB):
laki-laki "Bapak", perempuan "Ibu" dari jenis kelamin
pegawai tercatat (kolom users.jenis_kelamin, diisi Admin
TU di Manajemen User); tidak tercatat sapa nama saja,
tidak menebak — sapu sapaan/header/launcher/kaki panel/
jawaban server/panduan/batasan, nol "Bapak/Ibu" generik
untuk yang diketahui. Wawasan Mona diperluas (Fayhsa
02:12 WIB "dilatih ainya biar luas ya wawasannya"):
pengetahuan umum Bapas/pemasyarakatan/PK (Litmas,
pendampingan, pembimbingan, pengawasan, reintegrasi
PB/CB/CMB/asimilasi, Sidang TPP, anev, asesmen
RRI/kriminogenik/ISPN, wajib lapor, registrasi,
persuratan/sprint, KUHP/KUHAP baru garis besar) panduan
server terkunci + prompt model lokal, sinonim/singkatan
dikenali luas; tidak mengarang pasal/keputusan, hukum
spesifik diarahkan petugas/pejabat + sumber resmi.
APP_VERSION v3.35.

## Definisi v3.36 — Admin API desktop sama seperti HP, submenu di atas

Fayhsa 24 Des 2026 02:15 WIB screenshot desktop Admin API:
chip ringkasan submenu vertikal kiri patah kata
(WhatsAp/p, Riw/aya/t, Car/ous/el) dan panel kanan
kepotong; "kok gini sih yang di desktop, samain ama yang
di hp aja deh" + "di hp posisinya di atas". Admin API
desktop disamakan HP: daftar submenu di ATAS isi sebagai
baris rapi (bukan vertikal kiri), isi submenu di bawahnya
selebar panel tidak kepotong, chip ringkasan status
membungkus kata utuh tidak patah tengah kata
(overflow-wrap/word-break normal pada label + chip),
kartu section satu kolom konsisten, overflow URL/kode
v3.32 tetap. HP tidak diubah tampilannya (baris gulir,
ringkasan tersembunyi seperti sebelumnya). Pilihan submenu
diingat per perangkat, draft antar-submenu tetap, hak
Admin TU/Kepala tetap. Test tools/test-v336.mjs.
APP_VERSION v3.36.

## Definisi v3.37 — Sempurnakan Kalimat AI lokal tidak 502 lagi

Fayhsa 24 Des 2026 02:19 WIB: fitur rapikan teks AI lokal
status 502 padahal sudah dipilih AI lokal di Admin. Parent
cek PC: model qwen3-8b-q4_k_m.gguf + folder llama ada di
kedua instance, proses llama tidak jalan saat dicek.
Penyebab paling mungkin bertumpuk: batas panggilan model
server 45 detik di bawah waktu model hangat ±50 detik;
browser menyerah 90 detik saat model dingin (muat +
pemanasan + jawab) lalu pemanasan yang dibatalkan membuat
percobaan berikutnya menembak server belum sehat; dua
instance berebut port AI 18081 yang sama; spawn gagal
stderr ditelan stdio ignore. Perbaikan: batas model 150
detik + browser 6 menit, pemanasan saat server start dan
status fitur dicek, proses belum sehat ditunggu, gagal
start spawn ulang sekali + stderr ke log server,
sambungan putus coba ulang sekali, antrean maks 5 jujur
bila penuh, port AI mengikuti port aplikasi
(3001->18081, 3002->18082), gagal lokal pesan bahasa
pengguna bukan 502, pilihan lokal dihormati persis tidak
dialihkan Google, Mona tetap lokal. Test
tools/test-v337.mjs (mock spawn/fetch lokal).
APP_VERSION v3.37.

## Definisi v3.38 — Infografis rasio beban khas Monalisa

Fayhsa 24 Des 2026 02:26 WIB peringatan rasio beban
kasus PK 1:10 daftar 52 PK tembok nama, 02:28
"enaknya dibuat tampilan info grafis gitu ya" +
"tampilannya yang unik" + "semua pk ?". Peringatan di
Beranda dan Laporan diganti infografis khas Monalisa:
ikon timbangan, lencana angka besar (jumlah PK
melebihi rasio, terberat, rata-rata, standar 10),
grafik batang horizontal gradasi navy-emas membulat
10 PK terberat klien Aktif Bimbingan dengan garis
emas putus-putus berlabel standar 10, bagian
bisa-dibuka menampilkan SEMUA PK melebihi rasio urut
terberat berbatang mini (jumlah total disebut jelas),
catatan peringatan bukan pembatas keras tetap. Data
sumber + hak akses sama, ringan tanpa library grafik,
aria ringkasan, desktop/HP/tablet terang/gelap.
Test tools/test-v338.mjs (data karangan).
APP_VERSION v3.38.

## Definisi v3.39 — Infografis rasio beban beranimasi unik

Fayhsa 24 Des 2026 02:30 WIB: "ada grafik yang lebih
menarik gak dengan animasi dan data yang akurat dan
tampilannya unik dengan animasi". Infografis v3.38
ditingkatkan di atasnya, data persis sumber yang sama:
batang gradasi navy-emas tumbuh dari garis standar 10 ke
nilai asli berurutan halus saat tampil/terlihat
(IntersectionObserver sekali), angka lencana menghitung
naik ke nilai persis (rata-rata satu desimal, tidak
dibulatkan menyesatkan), garis emas putus-putus standar
muncul berlabel legenda, hover/ketuk/fokus batang
menonjol + tooltip nama/jumlah/selisih dari standar,
peringkat teratas beraksen bintang emas, bagian semua PK
batang mini ikut beranimasi saat dibuka. Ringan tanpa
library berat, tidak menghalangi baca,
prefers-reduced-motion/tanpa JS langsung nilai akhir,
desktop/HP/tablet terang/gelap, aria-label tetap.
Test tools/test-v339.mjs (data karangan).
APP_VERSION v3.39.

## Definisi v3.40 — Mona klien spesifik bernama + sapaan

Fayhsa 24 Des 2026 02:34 WIB contoh Mona: "halo mona
sayang" dijawab terima kasih sanjungan; pertanyaan klien
bernama kapan berakhirnya dijawab generik tidak ada yang
berakhir 30 hari. Perbaikan: nama klien disebut +
berakhir/status/PK/wajib lapor/program/kedudukan =
lingkup klien-spesifik dijawab data klien itu sesuai hak
akses (nama, tanggal berakhir persis atau jujur belum
tercatat, status Aktif/Belum Aktif/Berakhir, PK penanggung
jawab, wajib lapor berikutnya, layanan/kedudukan);
ambigu nama mirip diminta memilih, tidak ditemukan
dijawab jujur menyebut nama yang dicari, bukan generik
rentang. Rentang pengakhiran tahun/bulan/hari tanpa nama
tetap generik v3.35. Sapaan halo/hai/selamat pagi/siang/
sore/malam/assalamualaikum dijawab sapaan balik ramah +
tawaran bantuan; "sayang" batasan wajar sopan hangat
tidak genit. Sapaan Bapak/Ibu/nama v3.35 tetap.
Dua kategori (Fayhsa 02:37 WIB): terkait Monalisa
dijawab detail jangan nyerah (intent data/menu/cara
pakai diantisipasi seluasnya, termasuk penjamin, izin,
arsip/laporan, akun/password/hak akses); di luar itu
diayun mengikuti alur sebentar ramah agak gaul dikit
sopan kantor (cuaca/makanan/hobi/curhat ringan/
bercanda) lalu diarahkan kembali ke Monalisa, tidak
kaku menolak di luar cakupan dan tidak mengaku tahu
data langsung. Sensitif/hukum/keputusan batasan
wajar tetap, bahasa keseluruhan tidak kaku.
Model AI lokal siaga terus dipanaskan (Fayhsa 02:42
WIB): llama-server tidak dilepas idle selama saklar AI
aktif, dipanaskan saat server start, watchdog 60 detik
+ proses mati dinyalakan lagi otomatis sesudah jeda,
satu proses per instance port masing-masing.
Test tools/test-v340.mjs (nama karangan).
APP_VERSION v3.40.

## Definisi v3.41 — Notifikasi + bunyi jawaban Mona

Fayhsa 24 Des 2026 02:47 WIB: "di chatbot kalo ada
jawaban dari mona dibuat notifnya di chatbotnya dong,
terus ada suaranya ya"; tambahan: dari pengguna kirim
pesan juga ada suaranya, bunyi kirim pendek berbeda nada
dari bunyi jawaban Mona, saklar bisu yang sama
mengendalikan keduanya. Jawaban Mona masuk: badge angka
launcher/minibar bila panel tertutup/minimize (dibersihkan
saat panel dibuka), balon baru ditandai outline emas
halus + tombol "↓ Jawaban baru" gulir ke bawah bila panel
terbuka tapi pengguna sedang gulir ke atas (jawaban tidak
menarik paksa; gulir sendiri ke bawah menghilangkan
tanda), bunyi dua nada lembut naik sekali Web Audio
tanpa berkas eksternal. Bunyi kirim satu nada pendek
lebih rendah. Saklar bisu header panel (aria-pressed)
diingat per perangkat localStorage monalisa-mona-bisu.
Bunyi hanya sesudah interaksi pengguna (autoplay),
tidak untuk sapaan awal/teaser/penenang/mengetik.
Reduced-motion: tanpa animasi tanda, gulir langsung.
Desktop/HP/tablet terang/gelap token tema.
Test tools/test-v341.mjs. APP_VERSION v3.41.

## Definisi v3.42 — Mona nama klien disebut langsung dijawab

Fayhsa 24 Des 2026 02:54 WIB menilai percakapan Mona:
"kamu tau <nama> bin <nama> gak ?" dijawab ayun generik
luar Monalisa; "cek klien <nama> bin <nama> dong" dijawab
tanya balik menu 1-7. Sebab: pola nama v3.40 mensyaratkan
kata berakhir/status/PK dan batas akhir nama tidak memuat
partikel dong/gak, jadi nama ber-bin tanpa kata data lolos
ke ayun/data-ambigu. Perbaikan: menyebut nama klien saja
sudah spesifik (bin/binti, si X, kamu tau/kenal X gak, cek/
lihat/info klien X dong, X itu siapa, klien X), klasifikasi
spesifik sebelum panduan/bantuan/data-ambigu/ayun, dijawab
data klien itu sesuai hak akses ringkas detail (nama,
status Aktif/Belum Aktif/Berakhir, kedudukan/program, PK
penanggung jawab, tanggal berakhir persis, wajib lapor
berikutnya, Litmas berjalan bila ada). Pencocokan nama
server longgar cerdas di dalam scope hak akses (PK caseload
sendiri): urutan kata bebas, bin/binti opsional di
pertanyaan maupun data, singkatan/awalan kata dan inisial
dikenali, semua kata yang disebut harus cocok, skor
terbaik saja — ambigu nama mirip diminta memilih
nama-namanya, tidak ditemukan jujur menyebut nama dicari
+ saran periksa ejaan, tidak bocor caseload lain. Tanya
balik menu hanya bila benar-benar tidak ada nama/rentang/
topik; penilaian/keputusan hukum tetap bukan urusan Mona.
Tambahan Fayhsa 02:55 WIB: terkait data boleh lama asal
akhirnya ada jawaban detail, jangan menyerah/timeout
generik — penenang sopan agak gaul akrab berganti-ganti
("Sebentar ya, lagi aku cek datanya…", "Ditunggu bentar,
lagi aku tarik datanya") berkala selama menunggu, batas
tunggu browser diperpanjang 90 detik menjadi 6 menit
(batas model menyusun kalimat 45 menjadi 120 detik),
gagal pun dijawab jujur sebabnya + tombol Coba lagi
mengulang pertanyaan yang sama persis. Mona pakai
kamu/aku: kata ganti Mona aku, pengguna kamu, tetap
sopan akrab agak gaul; sapaan Bapak/Ibu/nama di awal
boleh tetap, sesudahnya kamu/aku, saya/Bapak/Ibu
berulang disapu dari jawaban/penenang/panduan/sapaan
awal/prompt (satu transformasi terapkanSapaan, nama menu
Tugas Saya/Profil Saya/Masukan Saya utuh).
Contoh Fayhsa 02:58 WIB: "halo mona sayang" memunculkan
penenang cek data lalu sapaan mengulang nama/jabatan tiap
kalimat — diperbaiki: sapaan/obrolan ringan tidak
memunculkan penenang (penenang hanya pertanyaan data),
aku/kamu konsisten tanpa saya, sapaan cukup sekali hangat
akrab. Kata Fayhsa 03:00 WIB "masukkan data biar Mona
terlatih": bekal contoh percakapan + panduan tanya-jawab
Monalisa (few-shot sapaan, cek klien bernama, rentang
berakhir, wajib lapor, tenggat, di luar topik diayun,
sanjungan, batasan) ditambah ke arahan/prompt Mona,
contoh nama karangan tanpa data klien asli. Ini bekal
contoh di arahan, BUKAN latih ulang model — model lokal
tetap Qwen3-8B yang sama, fakta tetap dari server.
Test tools/test-v342.mjs (nama karangan ber-bin/binti).
APP_VERSION v3.42.

## Definisi v3.43 — submenu Admin API judul + ikon saja

Fayhsa 24 Des 2026 03:14 WIB screenshot Admin API
desktop: kartu submenu Komunikasi/Dokumen/AI/Tampilan
Login/Catatan berisi chip info berantakan terpotong
kanan. Kata Fayhsa: "jelek bener nih menunya gak usah
ada tambahan info di tab, judulnya aja ama ikon dan
transisi yang seperti di hp".

Submenu Admin API desktop + HP hanya judul + ikon,
tanpa chip/ringkasan info di tab (markup
admin-submenu-ringkas/afNavRingkas dibuang;
afTulisRingkas hanya mengisi ringkasan status di panel
isi bawah, isi kartu section tidak berubah). Transisi
tab adaptif seperti HP pastel navy-emas: aktif melebar
halus (flex-grow + label max-width/opacity, ikon
membesar, garis emas bawah), tidak aktif ringkas —
desktop semua ikon+label muat satu baris tanpa
terpotong (item fleksibel min-width 0, label elipsis
bila sempit), HP/tablet sempit tidak aktif ikon saja
dan label aktif melebar. Klik hanya panel berganti
tanpa refresh, panel lain tetap di DOM, pilihan
diingat localStorage, Kepala tetap tanpa
AI/Tampilan Login, reduced-motion tanpa transisi,
cetak submenu sembunyi. Sapu pola sama: chip info tab
hanya ada di Admin API.
Test tools/test-v343.mjs. APP_VERSION v3.43.

## Definisi v3.44 — Mona H-7 daftar + PK, ambigu tanpa nomor register

Fayhsa 24 Des 2026 03:17 WIB: "wow yang h-7 siapa aja
pknya ?" dijawab Mona ambigu nama mirip ber-"H." lengkap
nomor register mentah. Sebab: token "h" dari H-7 cocok
dua kali ke nama ber-bin dan lingkup generik dibajak
pencocokan nama. Perbaikan: H-7/H-3/H-1/H+7 dan
"h minus 7" = klien berakhir dalam rentang hari itu,
dijawab daftar nama + tanggal berakhir + PK-nya siapa
(tabel berkolom PK); sweep seminggu lagi, 7 hari ke
depan, bulan ini/depan, tahun ini/depan; wow/sanjungan
pembuka tidak mengalihkan intent data; lingkup generik
tidak dibajak nama kecuali nama disebut; token satu
huruf/angka bukan nama dan kata nama sama dihitung
sekali. Nama ambigu cukup nama + pembeda wajar
(kategori/program/PK), nomor register mentah tidak
ditampilkan. Konteks tenggat Litmas H-3 tetap tenggat.
Pertanyaan data daftar dibuat tabel di balon Mona
(Fayhsa 03:17 WIB): tabel rapi tema Mona, kolom
menyesuaikan intent (berakhir: nama/tanggal berakhir/PK;
wajib lapor: nama/tanggal/status; tenggat: nama/
tenggat/keterangan), kepala jelas menempel, jumlah
total disebut (tampil teratas bila dibatasi), gulir
samping di HP; jawaban tunggal/ngobrol tetap teks biasa.
Test tools/test-v344.mjs (nama karangan). APP_VERSION v3.44.

## Definisi v3.45 — Ingatan Mona per pengguna + konteks lanjutan

Fayhsa 24 Des 2026 03:19-03:20 WIB: memori chat Mona
kurang, "yah di atur lah biar lebih jago si mona ini".
Riwayat panel tersimpan per pengguna di perangkat itu
saja: localStorage berkunci id/username pengguna, maks
30 pesan, teks dipotong 600, tabel daftar tidak ikut
disimpan supaya data sensitif tidak berlebih, migrasi
sekali dari sessionStorage v3.21 pengguna itu, tombol
hapus obrolan (konfirmasi) di kepala panel mengosongkan
riwayat + konteks. Akun lain di perangkat sama tidak
membaca riwayat pengguna ini; riwayat tidak masuk
database/audit dan tidak dikirim ke Google (Mona tetap
AI lokal). Konteks intent terakhir (rentang, nama
klien, daftar terakhir, kategori Anak/Dewasa) dipakai
pertanyaan lanjutan pendek — "pknya siapa?" (daftar sama
+ kolom PK), "yang tahun depan?" (intent sama rentang
baru), "terus yang anak?" (daftar sama disaring
kategori), "dia kapan wajib lapornya?" (klien bernama
terakhir) — dan koreksi pengguna dipahami ("bukan tahun
2027 maksudnya tahun 2028" = tahun terakhir yang
dimaksud, koreksi kategori). Pertanyaan data utuh yang
menyebut kategori juga disaring kategorinya. Server
hanya menerima konteks perlu (12 pesan terakhir dua
sisi, teks dipotong, tanpa tabel) dan tidak
menyimpannya; hak akses data tetap disaring server
seperti biasa. Sapaan bila riwayat ada melanjutkan
obrolan, tidak mengulang perkenalan dari nol; panel
dibuka dengan riwayat langsung menampilkan riwayatnya.
Test tools/test-v345.mjs (nama karangan). APP_VERSION v3.45.

## Definisi v3.46 — Mona hari libur + penjamin klien bernama

Fayhsa 24 Des 2026 03:34 WIB menyetujui lingkup hari
libur Mona sesudah penjelasan hitungan Mona sudah memakai
kalender kerja Monalisa tetapi pertanyaan libur langsung
belum dijawab; 03:35-03:36 WIB "Pake dong" untuk penjamin
klien disebut namanya termasuk alamat (nama penjamin
aktif + hubungan + alamat + nomor HP). Lingkup hari-libur
menjawab hari ini/besok/lusa/tanggal disebut libur atau
hari kerja (jenis Sabtu/Minggu/libur nasional/cuti
bersama + keterangan persis JSON), libur/cuti bersama
terdekat berikutnya sesudah hari ini + berapa hari lagi,
daftar libur/cuti bersama bulan ini/bulan disebut/tahun
disebut sebagai tabel manis Tanggal/Hari/Jenis/Keterangan,
cuti bersama berikutnya/daftarnya, dan hari kerja
berikutnya ("masuk lagi kapan") — semua dari
hari-libur-skb-2026-2027.json satu sumber existing
(SKB 2026 + SKB 2027, cuti bersama = non-kerja), rincian
dibaca server dari JSON yang sama tanpa tabel kedua.
Tahun di luar 2026-2027 dijawab jujur belum tercatat
(Sabtu/Minggu tetap dijawab, libur nasional/cuti bersama
tidak dikarang); jawaban menyentuh Idul Fitri/Idul
Adha/awal Ramadan ber-catatan singkat bisa bergeser
sidang isbat; nomor SKB/detail internal tidak disebut.
Pertanyaan bebas AI lokal dari fakta server + penenang +
verifikasi anti-karangan (tanggal/keterangan karangan
dibuang, jawaban+tabel server tampil), tombol cepat
"Libur terdekat" format data server langsung tanpa model,
saklar mati/model tidak tersedia jujur + data cadangan,
lanjutan konteks v3.45 ("yang Januari?" sesudah daftar
Desember) nyambung, sapaan/bantuan menyebut kemampuan
libur. Tabrakan dijaga: "cuti bersyarat" bukan cuti
bersama, "wajib lapor besok siapa" tetap wajib lapor.
Lingkup penjamin-klien menjawab penjamin AKTIF klien
bernama (nama + hubungan + alamat jalan/kelurahan/
kecamatan tercatat + nomor HP, tabel detail Keterangan/
Isi persis data server) dengan penyaring hak akses yang
sama persis klien spesifik (PK caseload sendiri, peran
lain sesuai hak existing); ambigu = pilihan + nomor
registrasi tanpa alamat/nomor sebelum jelas, di luar hak
akses jujur tidak ditemukan tanpa membocorkan keberadaan,
penjamin/field kosong jujur belum tercatat + arahan
Profil Klien/Wizard Registrasi. Klasifikasi penjamin +
nama = data (AI lokal + penenang + verifikasi; alamat/
nomor karangan dibuang), panduan umum penjamin tetap
pertanyaan cara tanpa nama, lanjutan "penjaminnya
siapa?"/"alamatnya?" nyambung konteks. Jawaban penjamin
beralamat/nomor HP ditandai sensitif: tidak disimpan
riwayat browser v3.45 (placeholder saja, tabel tidak ikut
disimpan), tidak masuk database/audit/ai_log isi chat,
tidak dikirim Google. Test tools/test-v346.mjs (nama/
alamat/nomor samaran, kebocoran antar-PK dua arah).
APP_VERSION v3.46.

## Definisi v3.47 — Mona pertanyaan data tidak tertelan panduan

Laporan Fayhsa 24 Des 2026 09:10 WIB (screenshot akun
Ahmad Saipulloh): "klien aktif bimbingan yang berakhir
tahun depan siapa aja?" dijawab Mona panduan umum
pembimbingan, padahal harusnya daftar klien Aktif
Bimbingan berakhir tahun depan (2027) caseload penanya.
Akar masalah terverifikasi di v3.46:
klasifikasikanMonaV319 frasa itu = panduan-pembimbingan
(sama varian tahun 2027), sebab aturan panduan-
pembimbingan memicu pada frasa "klien aktif bimbingan"
+ pola /(apa|arti|jelaskan|beda|perbedaan)/ tanpa batas
kata sehingga "siapa" ikut memicu, dan aturan panduan
berjalan sebelum aturan pengakhiran. Perbaikan sapu
menyeluruh, bukan satu frasa: (1) pemicu "apa" wajib
berbatas kata (\bapa\b) di semua aturan panduan/bantuan
yang memakai pola itu (kuhp, reintegrasi, pengawasan,
pendampingan, pembimbingan, persuratan, asesmen,
penjamin, izin, arsip, bantuan) — "siapa" tidak lagi
memicu panduan mana pun; (2) penjaga negatif penanda
data (siapa/daftar/berapa/berakhir/pengakhiran/
tahun/berjalan/belum/jadwal; "kapan" bukan penanda
supaya "KUHP baru berlaku kapan" tetap panduan) pada aturan panduan luas
pola panduan-wajlap existing, sehingga pertanyaan data
jatuh ke lingkup datanya: pengakhiran (berakhir tahun
depan/2027/2028/bulan depan, rentang
rentangPengakhiranMonaV335 existing memahami tahun
depan/ini/lalu), klien-berjalan ("klien aktif bimbingan
siapa aja"), data-ambigu tanya balik spesifik untuk
layanan tanpa lingkup daftar khusus (pendampingan/
pengawasan/asesmen/penjamin siapa saja, asesmen klien
siapa saja yang belum — bukan daftar klien berjalan
yang tidak ditanyakan); (3) kata layanan (pembimbingan/
bimbingan/pengawasan/pendampingan/asesmen/persuratan/
reintegrasi/diversi/anev) bukan nama klien, sehingga
"klien pembimbingan berakhir 2028 siapa" daftar
pengakhiran bukan klien-spesifik. Panduan murni tetap
panduan server langsung tanpa model: "pembimbingan itu
apa", "apa itu klien aktif bimbingan", "jelaskan
pembimbingan", "beda pendampingan dan pembimbingan
apa", "pengawasan itu apa", "penjamin itu apa", "cuti
bersyarat itu apa" panduan-reintegrasi. Sapaan panduan
diperiksa konsisten gender tercatat + aku-kamu v3.42
(Bapak/Ibu sesuai jenis kelamin tercatat, belum tercatat
nama saja, tidak "Bapak/Ibu"); penutup panduan
"... ya, Bapak/Ibu." yang sesudah sapaan awal terbaca
"ya, kamu" di screenshot menjadi "ya.", isi panduan
tidak berubah. Konteks lanjutan v3.45 utuh: sesudah
daftar pengakhiran 2027, "yang tahun 2028?" pengakhiran
rentang baru. Hak akses data existing (PK caseload
sendiri), tabel manis existing, Mona tetap AI lokal.
Test tools/test-v347.mjs (kasus persis Fayhsa + sapuan
frasa + sandbox dua PK). APP_VERSION v3.47.

## Definisi v3.48 — CMS landing page publik + API publik + menu publik

Fayhsa 24 Des 2026 09:32 WIB: isi landing page diatur di
user Admin (berita, pejabat foto+nama, kegiatan Bimker
dan lain-lain yang bukan data klien, "kayak cms lah"),
Hubungi Kami (lokasi kantor, nomor layanan, media sosial,
dan lainnya), halaman lebih kaya informasi dan menarik,
html sekaligus API-nya; 09:33 WIB: kalau landing page
terlalu panjang buatkan menu. Preview gabungan landing
ELBAR lama + fitur publik (Space
preview-landing-page-publik-bapas-jakarta-barat) jadi arah
tampilannya; kode akses pantau Litmas lewat WhatsApp
penjamin tetap paket tersendiri belum dibangun.

CMS submenu keenam Landing Page di Admin API (ikon globe
+ judul saja v3.43, desktop + HP sama, kartu satu kolom
admin-kartu): kelola hanya ADMIN_TU ditegakkan server,
Kepala hanya ringkasan status (berita/pejabat aktif +
pengunjung) seperti pola Admin API existing, peran lain
403. Berita/kegiatan: judul maks 180, isi ringkas maks
2000, kategori Kegiatan Bimker/Kegiatan Bimkemas/
Pengumuman/Berita, tanggal tidak masa depan (kosong =
hari ini), tautan opsional http/https utuh saja, foto
unggahan JPG/PNG/WebP maks 5 MB magic bytes + dikecilkan
lokal maks 1280px JPEG data/landing-foto/ (tanpa sharp
berkas asli), aktif/nonaktif, naik/turun urut, ubah,
hapus (foto ikut terhapus). Pejabat: nama maks 120,
jabatan maks 160, foto maks 720px, urut/aktif/ubah/hapus
sama. Hubungi Kami: alamat, telepon layanan, WhatsApp
layanan, pos-el (format divalidasi), jam layanan, tautan
peta, Instagram/Facebook/YouTube/TikTok/X — semua tautan
http/https atau kosong, javascript:/data:/relatif
ditolak; bawaan alamat/telepon/pos-el/jam dari config
instansi, WhatsApp + media sosial kosong sampai Admin TU
mengisi. Sambutan judul maks 180 + isi maks 2000 bawaan
profil singkat instansi. Saklar statistik agregat
bawaan MATI. Penyimpanan tabel landing_berita,
landing_pejabat, landing_kunjungan + pengaturan
landing_kontak/landing_sambutan/landing_statistik_tampil
(bukan data klien); audit/aktivitas id saja tanpa
judul/nama/isi. Validasi murni lib/landing-v348.js.

API publik GET /api/publik/landing tanpa login, cache
publik 60 detik: instansi + 8 kecamatan, sambutan,
kontak, berita aktif maks 24, pejabat aktif maks 30,
slide Instagram aktif v3.22, berita pemasyarakatan
tersaring v3.20 maks 8, kunjungan agregat, pantau_litmas
tersedia:false + keterangan segera hadir jujur.
Statistik agregat hanya bila saklar Admin TU menyala
(bawaan mati karena definisi angka Monalisa belum
disamakan laporan WA resmi; jangan tampil sebagai resmi
sebelum itu) dan itu pun total Aktif Bimbingan + Litmas
selesai tahun berjalan definisi sama /api/publik/statistik
v2.27, tanpa nama/data pribadi. Foto publik
/api/publik/landing/<berita|pejabat>/<id>/foto hanya
yang aktif; Admin TU melihat semua lewat
/api/admin-landing/.../foto.

Halaman publik GET /landing menyajikan public/landing.html
dari Monalisa sendiri + menghitung satu kunjungan
agregat hari itu (landing_kunjungan per hari saja, tanpa
IP/identitas/pelacak pihak ketiga; aplikasi internal
tidak terhitung). Model menu pilihan: satu halaman
ber-menu tempel (sticky) Beranda/Profil/Layanan/Berita &
Kegiatan/Pejabat/Statistik/Hubungi Kami/Login Monalisa
menggulir halus ke bagiannya, bagian aktif ditandai
IntersectionObserver, HP tombol Menu membuka daftar —
ringan dan tidak membingungkan keluarga dibanding bagian
bergantian yang menyembunyikan isi. Tema navy-emas gaya
baru v3.23, font Plus Jakarta Sans lokal, peta SVG
8 kecamatan menyala bergantian, garis alur Litmas
menggambar saat digulir, enam kartu layanan tilt 3D
ringan mengikuti kursor desktop, carousel berita CMS +
slide Instagram + berita pemasyarakatan berhenti saat
disentuh/fokus, saringan kategori berita, pejabat CMS
(foto atau inisial), statistik pengunjung angka berjalan
+ agregat bila dinyalakan, Hubungi Kami lengkap +
tombol peta/WhatsApp/media sosial, pantau Litmas segera
hadir tanpa isian kode palsu, gelap/terang per perangkat,
prefers-reduced-motion dihormati, HP tanpa overflow,
render textContent. Tombol Login Monalisa ke / existing.
Test tools/test-v348.mjs. APP_VERSION v3.48.

## Definisi v3.49 — Root elbar.my.id jadi landing + seed CMS siapkerjabapas.id + Mona pencabutan

Arahan Fayhsa 24 Des 2026 pagi: route Published
application elbar.my.id dan www.elbar.my.id sudah
ditambahkan ke tunnel (HTTP localhost:3001), landing
mau dilihat langsung di elbar.my.id; isi awal CMS
diambil dari siapkerjabapas.id (alamat No.12 dikunci
Fayhsa, pos-el sesuai dokumen PDF/kop resmi); laporan
09:39 WIB akun Ahmad Saipulloh "ada yang pencabutan
belum klien saya?" dijawab ringkasan caseload, bukan
pencabutan.

Root jadi landing pola Host persis (lib/landing-v349.js
hostPublikLandingV349): GET / untuk Host elbar.my.id/
www yang belum login menyajikan public/landing.html
v3.48 + menghitung satu kunjungan publik; sesi petugas
masih aktif tetap masuk aplikasi; Host lain (subdomain
aplikasi dev/monalisa, localhost, IP) perilakunya tidak
berubah sama sekali (belum login = halaman login).
Dipilih membedakan Host persis daftar root/www karena
route itu memang baru ditambahkan untuk landing,
sedangkan alamat internal petugas tidak boleh berubah.
Landing khusus pelayanan publik (penegasan Fayhsa
24 Des 2026 10:15-10:16 WIB: "loginnya jangan di page
ya di menu aja", "landing page khusus untuk pelayanan
publik aja", koreksi "gak usah bawa monalisa"): tidak
ada nama, kepanjangan, logo/monogram Monalisa, butir
menu Login, tombol login, atau ajakan petugas di
halaman landing; identitas murni Bapas Kelas I Jakarta
Barat/ELBAR Elang Barat (profil, layanan, berita &
kegiatan, pejabat, statistik, hubungi kami, pantau
Litmas segera hadir tanpa menyebut Monalisa). Petugas
masuk aplikasi lewat alamat internalnya sendiri
seperti sekarang, bukan dari landing; rute /login
tetap ada sebagai halaman login existing tetapi tidak
ditautkan dari landing. Statistik pengunjung hanya
kunjungan landing publik (/landing + root Host
publik); login dan aplikasi internal tidak terhitung.
Cache/no-store pola existing dijaga; landing/API
publik tetap tanpa data klien.

Seed awal CMS sekali + idempoten saat server start
(seedAwalLandingV349, penanda pengaturan
landing_seed_v349): tiap bagian hanya diisi bila tabel
masih kosong/kontak belum pernah diatur, sesudah
penanda terpasang seed tidak pernah jalan lagi, jadi
ubahan Admin TU (termasuk mengosongkan lagi) tidak
pernah ditimpa. Isi dari siapkerjabapas.id yang sudah
dibaca dan dikunci Fayhsa: 13 pejabat nama+jabatan
saja TANPA NIP/pangkat (Kepala Bapas Raden Mas Kristyo
Nugroho sampai Kepala Urusan Keuangan Yekti Galih
Selowati, urut Kepala/Kasi/Kasubbag TU/Kasubsi/Kepala
Urusan); Hubungi Kami Jalan Palmerah Barat V No.12,
Palmerah, Jakarta Barat 11480, telepon (021) 5483734,
WhatsApp 0851-8334-3040, pos-el
bapas.jakbar@kemenimipas.go.id, jam Senin-Kamis
08.00-16.00 dan Jumat 08.00-16.30 WIB, tautan peta,
Instagram/Facebook/TikTok/Twitter Bapas Jakarta Barat
(YouTube di situs tautannya placeholder rusak, sengaja
tidak di-seed); 6 berita Kegiatan Bimker pelatihan
terbaru (Tata Boga II, Barbershop III, Satpam IV,
pembukaan+penutupan 1-18 Des 2026) judul+tanggal
persis, isi ringkas netral tanpa mengarang detail.
Seed melewati validasi CMS v3.48 yang sama; Admin TU
tetap bisa mengubah/menghapus semuanya sesudahnya.
Seed berjalan di kedua instance saat start bila kosong.

Mona lingkup pencabutan (lib/chatbot-mona-v319.js +
faktaMonaV319): "ada yang pencabutan belum klien
saya?", "klien saya yang dicabut siapa aja",
"pencabutan tahun ini siapa saja", "yang belum
dicabut siapa", "klien berakhir tapi belum diakhiri
siapa aja" dijawab daftar tabel Klien/Berakhir/PK/
Status sesuai hak akses penanya persis menu (PK
caseload sendiri, Kasi/Kasubsi seksinya, Kepala/Admin
TU semua): kelompok Dicabut dari pengakhiran satu
pintu alasan Cabut existing (klien.alasan_pengakhiran,
saring tahun pengakhiran bila tahun disebut),
kelompok Lewat masa bimbingan, belum diakhiri dari
klien pernah pembimbingan (turunan partisi existing)
yang tgl_akhir-nya sudah lewat hari ini dan
pengakhiran satu pintunya belum tercatat (alasan/
tanggal pengakhiran kosong, status belum Selesai),
urut paling baru lewat dulu. Kosong dijawab jujur; sapaan gender +
aku-kamu konsisten; konteks lanjutan daftar dijaga;
kebocoran antar-PK tertutup dua arah termasuk fakta
model. Panduan murni "pencabutan itu apa"/"cara
pencabutan gimana" tetap panduan-pencabutan server
langsung. Status baru tidak dikarang dan keputusan
pencabutan/pengakhiran tetap pejabat berwenang.
Test tools/test-v349.mjs. APP_VERSION v3.49.

## Definisi v3.50 — Peta landing data API + foto pejabat

Arahan Fayhsa 24 Des 2026 10:26-10:27 WIB: "Itu
mapnya nanti di sesuain datanya pake api monalisa",
"Foto pejabat semua ditampilkan", "Iya dari mana aja
lah ambil dari siapkerja juga boleh". Konteks: landing
elbar.my.id khusus pelayanan publik Bapas Kelas I
Jakarta Barat/ELBAR tanpa Monalisa, tanpa Siap Kerja
Bapas, tanpa login (v3.49); CMS Admin TU submenu
Landing Page (v3.48); seed 13 pejabat + Hubungi Kami +
6 kegiatan Bimker live (v3.49).

Peta landing memakai data API: GET /api/publik/landing
memuat peta {tampil_angka, keterangan, kecamatan:
[{nama, aktif_bimbingan}]} — agregat Aktif Bimbingan
per 8 kecamatan wilayah kerja (Palmerah, Kebon Jeruk,
Tambora, Kembangan, Grogol Petamburan, Cengkareng,
Taman Sari, Kalideres) dari baris partisi scope global
yang sama dengan peta sebaran internal (flag aktif =
Aktif Bimbingan turunan, lib/landing-v350.js
agregatPetaPublikV350). HANYA angka agregat: tanpa
nama, alamat, nomor, atau data pribadi klien; klien
aktif tanpa kecamatan tidak dikarang wilayahnya.
Keputusan saklar: peta mengikuti saklar statistik
agregat Admin TU v3.48 yang bawaannya MATI — saklar
mati peta tampil wilayah tanpa angka (aktif_bimbingan
null, hitungan tidak dilakukan sama sekali) karena
definisi angka belum disamakan laporan resmi; Admin TU
menyalakan saklar, pin angka navy-emas + tooltip
agregat "Kecamatan X — N klien Aktif Bimbingan" tampil
di peta SVG landing dan catatan peta menjelaskan
agregatnya. Bukan angka contoh.

Foto pejabat: diekstrak dari file landing kiriman
Fayhsa (index__15.html, foto resmi tertanam ber-alt
nama pejabat) — 10 dari 13 pejabat seed v3.49 ketemu
(Kepala Bapas, 2 Kasi, Kasubbag TU, 6 Kasubsi);
3 Kepala Urusan (Fabry Farisi Punandio, Aep Suargana,
Yekti Galih Selowati) tidak ada fotonya di file itu
maupun halaman publik siapkerjabapas.id/profil pejabat
yang bisa dibaca, tampil inisial seperti sebelumnya
sampai Admin TU mengunggah lewat CMS. Berkas foto
biner TIDAK ikut push teks (pola aset biner existing
gedung-login/logo/font): hasil ekstrak dipasang
terpisah ke data/landing-foto/seed-v350/ di kedua
instance PC sesudah push atas kata Fayhsa, nama berkas
01-...jpg sampai 10-...jpg persis daftar
FOTO_PEJABAT_SEED_V350. Seed server
(seedFotoPejabatLandingV350) menghubungkan foto ke
baris pejabat seed bernama persis yang belum berfoto,
cek magic bytes + maks 5 MB, tersimpan pola CMS
existing data/landing-foto/pejabat-<id>.jpg dan tampil
di bagian Pejabat landing + API publik. Idempoten per
pejabat: penanda pengaturan landing_foto_v350_* hanya
terpasang sesudah foto terhubung atau pejabat sudah
berfoto unggahan Admin TU, jadi berkas yang belum
dipasang tidak mengunci seed (pasang + restart =
terhubung) dan foto yang diganti/dihapus Admin TU
sesudahnya tidak pernah ditimpa atau dihidupkan lagi.
Landing tetap bersih tanpa Monalisa, tanpa Siap Kerja,
tanpa login. Test tools/test-v350.mjs. APP_VERSION
v3.50.

## Definisi v3.51 — Menu Login Petugas landing + Mona identitas/nama pendek/nama mirip

Arahan Fayhsa 24 Des 2026 10:55 WIB: butir menu
"Login Petugas" di ujung menu, oke. Laporan screenshot
10:51 WIB (akun Ahmad Saipulloh): "coba kasi tau aku
identitas yasin hambali" dijawab obrolan mengambang
padahal "klien yasin hambali" sesudahnya benar
klien-spesifik; "rafa putra" saja mengambang, "rafa
putera" tidak ditemukan, "coba cek klien rafa putra
aditya" benar. Koreksi Fayhsa: chatbot mendeteksi nama
yang hampir mirip di data caseload user.

Landing publik: butir menu Login Petugas di ujung menu
navigasi publik (desktop + menu HP) menaut halaman
login petugas existing /login, hanya di menu — tidak
ada tombol login di badan halaman/hero. Landing tetap
tanpa nama/logo Monalisa, tanpa Siap Kerja, khusus
pelayanan publik selain butir menu itu (mengoreksi
"tanpa tautan login sama sekali" v3.49/v3.50).

Mona identitas/nama pendek: frasa identitas/profil/
data klien/info + nama orang dan pembuka "kasi/kasih/
beri tau/tahu aku" = klien-spesifik bernama lingkup
existing (nama, kategori, PK, status, wajib lapor
berikutnya, tanggal berakhir, layanan/kedudukan;
tanpa NIK/alamat/nomor yang tidak termasuk lingkup
itu, penjamin tetap lingkup penjamin v3.46). Pesan
nama pendek polos 2-4 kata inti (bin/binti + nama
sesudahnya boleh, total maks 6 kata) dicoba
klien-spesifik dalam hak akses; sapaan, pertanyaan
panduan, kata layanan, dan sanjungan tidak ditelan
(daftar kata bukan-nama diperluas v3.51). Konteks
lanjutan sesudah nama pendek/identitas nyambung
("pknya siapa?", "penjaminnya siapa?").

Nama hampir mirip hanya di caseload/hak akses penanya
persis menu (penyaringan kandidatNamaMonaV319 tidak
berubah): ejaan beda satu huruf/satu sisipan
("putera" menemukan Rafa Putra Aditya), nama
sebagian/nama depan saja, nama tengah hilang, urutan
kata bebas, bin/binti tidak disebut. Ambang ketat:
kedua kata minimal 4 huruf, jarak edit maksimal 1,
skor kata mirip di bawah persis/awalan sehingga nama
persis selalu menang, dan kata mirip wajib didampingi
kata jangkar persis/awalan kecuali pencarian satu
kata panjang — nama lain tidak ikut tertarik. Satu
kandidat mirip dijawab kliennya dengan catatan jujur
ejaan yang disebut sedikit beda dan nama mirip yang
ditemukan di caseload penanya (termasuk jalur
penjamin); beberapa kandidat mirip tampil pilihan
nama mirip + nomor registrasi + kategori/program/PK
untuk dipilih (mengoreksi v3.44 khusus ambigu nama
mirip); tidak ketemu dijawab jujur tidak ditemukan
untuk hak akses itu + saran periksa ejaan/sebut nama
lengkap. Nama mirip caseload PK lain tidak pernah
tampil atau bocor, teruji dua arah. Sapaan gender
tercatat + aku-kamu konsisten, penenang data tetap
(identitas/profil ikut penenang frontend).

Koreksi pengalihan Fayhsa 24 Des 2026 10:57 WIB:
kalimat template lama ("Hehe, siap, ... aku ikuti
dulu obrolannya. Aku memang paling jago ...") kaku dan
tidak mengikuti percakapan sebelumnya — dihapus dari
semua jalur. Jawaban obrolan bebas sekarang nyambung
konteks obrolan terakhir dari ingatan v3.45: topik
atau nama klien yang baru dibahas disebut, alurnya
dilanjutkan sebentar dengan bahasa aku-kamu akrab
natural, nama penanya tidak diulang di tiap jawaban,
tanpa klaim sombong/kaku, baru diarahkan balik ke
data/menu secara halus. Lanjutan ambigu sesudah
membahas klien tertentu ("terus gimana?", "dia
gimana?", "lanjutannya?") ditafsirkan ke klien/topik
itu dulu sebelum pengalihan umum. Test
tools/test-v351.mjs. APP_VERSION v3.51.

## Definisi v3.52 — Tautan Login Petugas landing ke monalisa.elbar.my.id

Arahan Fayhsa 24 Des 2026 11:14 WIB: menu Login
Petugas landing publik elbar.my.id jangan ke /login
alamat sama, ke https://monalisa.elbar.my.id/.
Butir menu Login Petugas di ujung menu navigasi publik
(desktop + menu HP) menaut persis alamat itu, tepat
satu tautan, hanya di menu — tidak ada tombol login
di badan halaman/hero. Landing tetap khusus pelayanan
publik tanpa nama/logo Monalisa di badan halaman
(alamat tautan itu sendiri pilihan Fayhsa) dan tanpa
Siap Kerja. Rute /login existing tidak dihapus.

Arahan susulan Fayhsa 24 Des 2026 11:14 WIB: "Peta
sebaran klien pake json map dong di landing". Peta
landing digambar dari GeoJSON lokal
public/geojson/jakarta-barat-kecamatan-landing.geojson:
batas sungguhan 8 kecamatan Jakarta Barat (Palmerah,
Kebon Jeruk, Tambora, Kembangan, Grogol Petamburan,
Cengkareng, Taman Sari, Kalideres), geometri Badan
Informasi Geospasial (BIG) BATASWILAYAH edisi
2026-06-12 melalui wilayah-id (dhanyyudi/wilayah-id,
MIT), disederhanakan Douglas-Peucker + 5 desimal
menjadi berkas ringan, atribusi BIG di berkas dan
catatan peta, batas indikatif bukan dasar hukum, nama
Palmerah disesuaikan penyebutan Monalisa (sumber Pal
Merah). Digambar SVG lokal tanpa CDN/peta pihak
ketiga/pelacak saat runtime; pin/angka agregat Aktif
Bimbingan per kecamatan dari API v3.50, saklar
statistik Admin TU tetap berlaku (mati = wilayah tanpa
angka, hitungan tidak dilakukan), ketuk kecamatan
menampilkan nama + agregat bila saklar nyala. Hanya
agregat, tanpa nama/alamat klien.
Test tools/test-v352.mjs. APP_VERSION v3.52.

## Definisi v3.53 — Landing peta bebas kotak bergradasi + ikon ELBAR

Arahan Fayhsa 24 Des 2026 11:27-11:28 WIB: tulisan
catatan peta "Angka pada pin: klien Aktif Bimbingan
per kecamatan (agregat saja, tanpa nama dan alamat
klien). Batas wilayah: Badan Informasi Geospasial
(BIG), indikatif." dihilangkan dari landing publik
(atribusi BIG tetap di berkas GeoJSON, lisensi);
"petanya gak usah pake kotak gitu" — peta GeoJSON
tanpa kotak/kartu berbingkai, menyatu latar halaman;
"dibuat melebar aja dengan gradasi warna" — peta
melebar memenuhi lebar bagian halamannya,
kecamatan gradasi warna navy-emas gaya baru, label +
pin angka saklar statistik tetap terbaca, ketuk
kecamatan tetap, HP tidak overflow; "terus ikon
elbar di munculin ya" — logo ELBAR resmi asli
(maskot elang berseragam PASTI BISA, diekstrak dari
file kiriman Fayhsa index__15.html, tidak digambar
ulang) tampil di menu + hero landing sebagai
public/logo-elbar.webp, biner dipasang terpisah ke
kedua instance PC seperti foto pejabat v3.50.
Landing tetap tanpa Monalisa/Siap Kerja, menu Login
Petugas ke https://monalisa.elbar.my.id/.
Test tools/test-v353.mjs. APP_VERSION v3.53.

## Definisi v3.54 — Logo ELBAR landing bergradasi

Arahan Fayhsa 24 Des 2026 11:28 WIB: "pake gradasi
gitu ya logo elbarnya". Logo ELBAR resmi di menu +
hero landing publik diberi bingkai/cincin gradasi
conic navy-emas gaya baru dengan cahaya lembut di
belakangnya; cincin hero berputar sangat pelan dan
prefers-reduced-motion dihormati. Gambar logo
aslinya (maskot elang berseragam PASTI BISA) utuh
persis — tidak diubah, dipotong, atau digambar
ulang; gradasi hanya perlakuan bingkai/latar di
sekelilingnya, menu + hero konsisten, gelap/terang
terbaca, HP tidak overflow. Paket ini menyerap
v3.53 yang belum push (peta melebar gradasi tanpa
kotak, catatan peta hilang, ikon ELBAR tampil);
definisi v3.53 tetap tercatat di atas. Berkas biner
public/logo-elbar.webp (sumber
~/workspace/logo-elbar-v353.webp) tetap dipasang
terpisah ke public/ kedua instance PC sesudah push,
lalu restart. Sisanya tidak berubah: menu Login
Petugas ke https://monalisa.elbar.my.id/, landing
bersih Monalisa/Siap Kerja.
Test tools/test-v354.mjs. APP_VERSION v3.54.

## Definisi v3.55 — Foto kegiatan Bimker landing bergradasi di kotaknya

Arahan Fayhsa 24 Des 2026 11:34 WIB mengutip enam
kartu Kegiatan Bimker seed v3.49 (Penutupan/
Pembukaan Pelatihan Tata Boga Angkatan II 18/15 Des
2026, Barbershop Angkatan III 11/8 Des 2026, Satpam
Angkatan IV 4/1 Des 2026): "ini pakein foto dengan
gradasi ya di kotaknya". Foto diambil dari file
landing kiriman Fayhsa index__15.html (foto kegiatan
resmi tertanam di sana). Tidak ada foto persis acara
pembukaan/penutupan angkatan itu di sumber yang bisa
dibaca, jadi yang dipakai foto kegiatan sejenis dari
file yang sama: peserta tata boga menyiapkan adonan
soft cookies untuk dua kartu Tata Boga, peserta
barber praktik pangkas rambut untuk dua kartu
Barbershop, foto gedung resmi kementerian untuk dua
kartu Satpam (foto pelatihan satpam tidak ada di
file kiriman maupun halaman publik siapkerjabapas.id
yang bisa dibaca); potongan kiri/kanan dibedakan
supaya pembukaan dan penutupan tidak identik. Enam
berkas hasil ekstrak di
~/workspace/foto-bimker-landing-v355/ (01-06 jpg,
total 572 KB) dipasang terpisah ke
data/landing-foto/seed-v355/ kedua instance PC
sesudah push, lalu restart; seed server
(lib/landing-v355.js + seedFotoBeritaLandingV355)
menghubungkan per berita berjudul persis sekali +
idempoten pola foto pejabat v3.50, ubahan/hapusan
Admin TU tidak ditimpa/dihidupkan lagi. Kartu Berita
& Kegiatan landing bertepi gradasi navy-emas gaya
baru, foto berlapisan gradasi transparan + garis
gradasi emas di bawah foto, label kategori
bergradasi, kartu tanpa foto tampil blok gradasi,
carousel berita gradasi diperkaya + garis bawah
gradasi; teks terbaca gelap/terang, HP tidak
overflow, reduced-motion dihormati. Sisanya tidak
berubah: peta gradasi tanpa kotak, logo ELBAR
bergradasi, menu Login Petugas ke
https://monalisa.elbar.my.id/, landing bersih
Monalisa/Siap Kerja.
Test tools/test-v355.mjs. APP_VERSION v3.55.

## Definisi v3.56 — Alamat login publik elbar.my.id/login ditutup

Arahan Fayhsa 24 Des 2026 15:20 WIB:
"https://elbar.my.id/login alamatnya jangan pake ini
lagi ya... Tadi saya buka masih bisa nih". Host
publik elbar.my.id/www khusus pelayanan publik:
penjaga allowlist di server.js
(JALUR_PUBLIK_LANDING_V356) hanya melewatkan landing
(/, /landing, /landing.html) + aset landing sendiri
(logo-elbar.webp, favicon.svg, GeoJSON peta, font
Plus Jakarta Sans) + API publik /api/publik/*
(landing CMS aktif, foto publik, slide/berita login,
statistik agregat). Jalur petugas lain yang
sebelumnya ikut terbuka dari root publik ditutup:
GET/HEAD /login, /index.html, aset aplikasi statis
(app.js, style.css, vendor, config-instansi.js,
hari-libur-skb.js) dan alamat tak dikenal yang jatuh
ke fallback index (termasuk halaman ganti password
di dalam aplikasi) diarahkan 302 ke
https://monalisa.elbar.my.id/ — dipilih redirect ke
alamat aplikasi petugas, bukan root landing, supaya
petugas yang telanjur membuka alamat lama langsung
sampai login yang benar seperti menu Login Petugas
v3.52; API petugas di Host publik (POST /api/login,
2FA, logout, ganti password, dan /api/* non-publik
lainnya) dijawab 404 umum "Tidak ditemukan". Root
Host publik selalu landing walau sesi petugas masih
aktif (mengoreksi v3.49). Host aplikasi internal
(monalisa.elbar.my.id, dev, localhost) tidak berubah
sama sekali: /login tetap halaman login,
carousel/ganti password/sesi utuh. Landing + menu
Login Petugas utuh, bersih Monalisa/Siap Kerja.
Test tools/test-v356.mjs. APP_VERSION v3.56.
## Definisi v3.57 — Refaktor UI/UX landing publik palet logo Elang Barat

Arahan Fayhsa 24 Des 2026 15:50 WIB: "Coba landing
pagenya di refaktor ui dan uxnya lebih professional
lagi ya warnanya ambil dari logo elang barat itu,
fitur dan tampilannya dibuat lebih unik dan menarik
ya dari mulai header konten sampai footer". Paket ini
menyerap v3.56 yang belum push (definisi v3.56 tetap
di atas). Refaktor tampilan saja: isi, fitur, CMS
Admin TU, dan API publik tidak berubah perilakunya.

Palet diambil dari sampel piksel logo ELBAR asli
(public/logo-elbar.webp): navy cincin #002050
(dipakai #00264d/#001a36/#0d4076), emas "BISA"
#e8b860 (cerah #f6cf7d, tua #a97a24), merah perisai
WBK #701010 (aksen #8f1620, dipakai hemat), abu
seragam #5b6572. Variabel --elbar-* di
public/landing.html; variabel lama --navy/--emas
menunjuk palet itu supaya seluruh permukaan konsisten
(header, hero, tombol, gradasi logo, peta GeoJSON,
kartu berita/pejabat/statistik, footer). Logo asli
utuh, tidak diubah warnanya, tidak digambar ulang.

Header profesional: pita atas resmi (ELBAR + nilai
BerAkhlak/Inovatif/Semangat/Andal), menu tempel
bertepi emas dengan penanda bagian aktif garis bawah
dan bayangan saat menggulir, menu HP ringkas, butir
Login Petugas tetap di ujung menu menaut
https://monalisa.elbar.my.id/, tautan lewati ke isi
dan fokus terlihat untuk aksesibilitas. Hero motif
sinar matahari di belakang elang pada logo jadi
tekstur, judul dengan sorot emas, chip ringkasan
(8 kecamatan, 6 layanan, PASTI BISA), peta GeoJSON
gradasi palet logo melebar tanpa kotak tetap, pin
angka mengikuti saklar statistik. Konten: kicker
tiap bagian, kartu layanan bernomor 01-06 dengan
ikon navy-emas dan garis gradasi saat hover, pantau
Litmas segera hadir jujur tetap, kartu berita hover
angkat + foto zoom, pejabat pertama (Kepala Bapas)
kartu menonjol navy di desktop, statistik bertepi
gradasi merah-emas, hubungi kami + media sosial
hover merah perisai. Footer profesional tiga kolom
(merek ELBAR + jelajahi + hubungi kami), hak cipta
instansi tahun berjalan, tombol kembali ke atas.
Gelap/terang terbaca, kontras teks dijaga, HP tidak
overflow, animasi ringan, prefers-reduced-motion
dihormati, tanpa dependensi/CDN baru, font lokal
existing. Landing tetap khusus pelayanan publik
tanpa Monalisa, tanpa Siap Kerja; /login Host publik
tetap diarahkan ke alamat petugas (v3.56).
Test tools/test-v357.mjs. APP_VERSION v3.57.

## Definisi v3.58 — Pola interaktif 21st.dev landing ELBAR, responsive wajib

Arahan Fayhsa 24 Des 2026 15:55-15:56 WIB: cari di
21st.dev yang cocok buat landing page ELBAR,
interaktif dan stylish professional, "Pastinya mesti
responsive ya". Pola yang disampaikan ke Fayhsa
diterapkan; komponen aslinya React/Tailwind tidak
dipasang apa adanya — dibangun ulang ringan vanilla
di public/landing.html, tanpa React/Tailwind/CDN/
dependensi baru. Palet logo Elang Barat v3.57 tetap,
isi/CMS/API/saklar statistik/pantau segera hadir/
menu Login Petugas/bersih Monalisa-Siap Kerja tidak
berubah perilaku; /login Host publik tetap diarahkan
v3.56.

Enam pola: (1) hero gradasi mengikuti kursor +
partikel melayang halus, motif sinar logo + peta
GeoJSON gradasi melebar tanpa kotak tetap; (2) kartu
spotlight mengikuti kursor untuk layanan dan berita
& kegiatan; (3) bento grid enam layanan petak tidak
seragam; (4) angka statistik menghitung naik saat
terlihat (pengunjung + agregat saklar); (5) marquee
berjalan nilai PASTI BISA + delapan kecamatan;
(6) footer wordmark ELBAR besar gradasi.

Responsive wajib: HP kecil, HP besar, tablet, dan
desktop tidak overflow mendatar; menu HP ringkas;
bento runtuh rapi dua lalu satu kolom; marquee tidak
memotong teks penting; partikel/spotlight mati atau
sangat ringan di sentuh (hanya penunjuk halus
ber-hover); tipografi cair; sasaran ketuk cukup
besar. Gelap/terang terbaca, prefers-reduced-motion
dihormati (marquee/partikel/angka berhenti), cepat
di HP jaringan pas-pasan.
Test tools/test-v358.mjs. APP_VERSION v3.58.

## Definisi v3.59

Kontras tombol kuning/emas landing diperbaiki
(Fayhsa 24 Des 2026 16:28 WIB: "Warnanya gak
dirubah itu tombol kuning tulisannya ga
keliatan"). Akar masalah ditemukan di
public/landing.html: aturan umum tema gelap
`html[data-tema="gelap"] a{color:var(--emas-cerah)}`
lebih spesifik daripada `.tombol-emas` dan
`.lewati`, sehingga di tema gelap (termasuk
mengikuti perangkat) tulisan tombol emas menjadi
emas-cerah di atas gradasi emas — kontras
±1,2:1, praktis tidak kelihatan. Tombol yang
kena: hero "Lihat Layanan" dan "Buka di Peta"
(keduanya .tombol-emas), tautan lewati ke isi;
menu Login Petugas selamat karena selektornya
lebih spesifik, tetapi ikut dikunci eksplisit.

Sapuan seluruh permukaan landing dalam blok CSS
v3.59 di akhir landing.html: semua tombol emas
(tombol-emas, menu-login, lewati, lencana pantau
Segera Hadir) bertulisan navy gelap palet logo
--elbar-navy-deep di tema terang dan gelap
(kontras ±9,5:1 terhadap emas #e8b860), hover
lebih cerah tetap navy, cincin fokus tombol emas
navy dengan halo emas-cerah supaya terlihat di
atas emas. Tombol navy/garis bertulisan putih di
kedua tema (Hubungi Kami .tombol-garis, media
sosial, tautan carousel, saringan kategori
aktif), merek + menu + tautan footer + kontak
di tema gelap dikembalikan ke warna rancangannya
(putih/terang di atas navy, bukan emas umum),
label kategori bertulisan navy gelap, titik
carousel aktif memakai emas logo asli, tombol
kembali ke atas hover emas bertulisan navy.

Palet logo Elang Barat v3.57, pola interaktif +
responsive v3.58, isi/CMS/API/saklar
statistik/pantau segera hadir/menu Login
Petugas ke https://monalisa.elbar.my.id/ dan
bersih Monalisa-Siap Kerja tidak berubah; /login
Host publik tetap diarahkan v3.56. Tanpa
dependensi baru, server.js tidak disentuh.
Sekalian tampilan HP diperkuat atas laporan
Fayhsa 24 Des 2026 16:29 WIB ("Di hp keliatan
masih sama aja keknya"): pola v3.58 di HP memang
banyak yang mati/datar (spotlight + partikel mati
di sentuh, bento runtuh satu kolom polos, kartu
pejabat pertama hanya menonjol di desktop,
wordmark kecil). Blok @media(max-width:640px)
v3.59: hero logo ELBAR gradasi lebih besar di
tengah, judul/paragraf rata tengah, chip emas
menyala, marquee huruf + bantalan lebih besar
bertepi emas atas-bawah, bento satu kolom
beraksen gradasi statis (radial emas sudut kartu
+ aksen kiri emas/merah bergantian + nomor
besar; kartu layanan pertama navy penuh
bertulisan putih), kartu berita beraksen atas
emas, kartu pejabat pertama navy juga di HP,
angka statistik lebih besar, wordmark footer
ELBAR clamp 22vw menonjol, menu Login Petugas HP
rata tengah bertulisan navy. Tetap responsive,
ringan, tanpa dependensi, reduced-motion
dihormati. Kemungkinan cache HP lama tetap perlu
hard refresh sesudah push.
Test tools/test-v359.mjs. APP_VERSION v3.59.

## Definisi v3.60

Bagian Pejabat landing model Unit Kerja
siapkerjabapas.id, desain versi Monalisa/ELBAR,
semua foto muncul (Fayhsa 24 Des 2026 16:47 WIB:
"https://www.siapkerjabapas.id/profil/unit-kerja
buat juga kek gini modelnya designnya versi
monalisa, itu semua foto muncul deh"). Halaman
sumber itu Google Sites ber-embed spreadsheet
pejabat: 13 pejabat berlevel Kepala Bapas/Kepala
Seksi/Kepala Sub Bagian/Kepala Subseksi/Kepala
Urusan, foto semua ada. NIP/pangkat di sumber
sengaja tidak diambil/ditampilkan — publik hanya
nama + jabatan + foto (aturan lama sejak seed
v3.49).

Model berjenjang di public/landing.html: jenjang 1
Kepala Bapas menonjol di atas (kartu navy gradasi
palet logo Elang Barat, foto potret besar,
lencana emas "Kepala Bapas", jabatan emas-cerah),
jenjang 2 baris Kepala Seksi + Kepala Sub Bagian
Tata Usaha (3 kartu), jenjang 3 Kepala Subseksi +
Kepala Urusan (9 kartu), tiap jenjang berlabel
kicker berhuruf kapital bergaris gradasi emas di
kiri-kanan dan garis penghubung gradasi
emas-merah antar jenjang rasa bagan organisasi.
Jenjang diturunkan dari jabatan CMS existing
(lib/landing-v360.js jenjangPejabatV360 dicerminkan
persis di landing.html: ^kepala bapas = 1,
^kepala seksi/sub bagian = 2, selain itu 3 supaya
jabatan CMS di luar pola tetap tampil); urutan CMS
di dalam jenjang tetap, CMS Admin TU tetap
mengatur nama/jabatan/foto/urutan/aktif. Kartu
ber-spotlight mengikuti kursor (sentuh: aksen
gradasi statis), foto potret 3/4 berbingkai emas,
aturan kartu-pertama lama v3.57/v3.59 dinetralkan
di dalam jenjang (yang menonjol jenjang Kepala
Bapas, bukan kartu pertama tiap baris). Responsive
HP/tablet/desktop (jenjang 2 runtuh 2 lalu 1
kolom, jenjang 3 runtuh 2 kolom dan 1 kolom di HP
sangat kecil, kartu Kepala Bapas bertumpuk rata
tengah di HP), gelap/terang terbaca,
prefers-reduced-motion dihormati, tanpa
dependensi/CDN baru.

Semua foto muncul: 13 foto Unit Kerja
(lib/landing-v360.js FOTO_PEJABAT_SEED_V360, nama
persis seed v3.49) termasuk tiga Kepala Urusan
Fabry Farisi Punandio, Aep Suargana, Yekti Galih
Selowati yang sejak v3.50 tampil inisial. Berkas
biner tidak ikut push teks: dipasang terpisah ke
data/landing-foto/seed-v360/ kedua instance PC
sesudah push atas kata Fayhsa, seed server
seedFotoPejabatLandingV360 menghubungkan per
pejabat sekali + idempoten (penanda pengaturan
landing_foto_v360_* hanya sesudah terhubung atau
keadaan Admin TU; berkas belum dipasang tidak
mengunci seed). Pejabat belum berfoto dihubungkan;
foto seed lama v3.50 diganti foto Unit Kerja hanya
bila isi berkas kini persis sama dengan berkas
seed-v350 sumbernya (masih seed lama); foto yang
diganti Admin TU (isi beda, atau berfoto tanpa
penanda v3.50) tidak ditimpa, foto seed lama yang
dihapus Admin TU tidak dihidupkan lagi. Validasi
magic bytes + maks 5 MB pola seed existing, berkas
tujuan pola CMS data/landing-foto/pejabat-<id>.jpg.

Sisanya tidak berubah: hero gradasi kursor +
partikel, peta GeoJSON gradasi tanpa kotak, bento
layanan, marquee, angka menghitung naik, footer
wordmark ELBAR, tombol emas bertulisan navy
kontras v3.59, menu Login Petugas ke
https://monalisa.elbar.my.id/, landing bersih
Monalisa/Siap Kerja, /login Host publik diarahkan
v3.56, isi/CMS/API/saklar statistik/pantau segera
hadir tidak berubah perilaku.
Test tools/test-v360.mjs. APP_VERSION v3.60.

## Definisi v3.61

Landing ELBAR model desain siapkerjabapas.id, objek
pelayanan publik saja (Fayhsa 24 Des 2026 16:54 WIB
"Dibuat aja kayak siapkerjabapas.id ya", 16:58 WIB
"Gak usah, desain dan yang perlu aja objeknya kan
pelayanan publik, siap kerjanya gak usah dibawa").
Menyerap v3.60 yang belum push (Pejabat berjenjang
Unit Kerja, 13 foto); definisi v3.60 tetap di atas.

Model sumber: Google Sites ber-menu Beranda/Profil/
Unit Kerja/Siap Kerja Bapas/Mitra Bapas/Pelatihan
Kerja/Lowongan Kerja/Pemberi Kerja/Bursa Kerja
Bapas/Pojok Wirausaha/Hubungi Kami, beranda
ber-embed spreadsheet pengumuman bergambar, statistik
klien bekerja 583 + berwirausaha 100, sektor
pekerjaan klien, pelatihan kerja berfoto. Yang
diambil model desain + objek perlu pelayanan publik;
nama/program Siap Kerja tidak dibawa, termasuk
gambar pengumuman sumber yang berlogo program itu
sengaja tidak dipakai (pengumuman seed teks netral
tanpa foto). Lowongan/pemberi/bursa kerja tidak
dibawa sebagai menu tersendiri — objeknya pelayanan
publik Bapas, bukan portal lowongan.

Struktur landing: menu Beranda/Profil/Unit Kerja/
Layanan/Pelatihan & Kegiatan/Mitra/Statistik/
Hubungi Kami + Login Petugas ujung ke
https://monalisa.elbar.my.id/; pengumuman menonjol
sesudah hero/marquee, profil, Unit Kerja berjenjang
v3.60, bento layanan, Pelatihan & Kegiatan
(carousel + kartu berfoto gradasi + saringan
kategori existing), mitra, statistik, hubungi kami,
footer wordmark. Statistik keberhasilan reintegrasi
agregat angka menghitung naik (awal bekerja 583,
berwirausaha 100 dari situs resmi Bapas sendiri)
+ sektor pekerjaan agregat 42 sektor grafik batang
gradasi 10 terbanyak. Angka itu diatur CMS Admin TU
dan terpisah dari saklar agregat Monalisa v3.48
yang bawaannya tetap mati sampai definisi disamakan
laporan resmi; Admin TU bisa mengubah/mematikan
angka keberhasilan + sektor kapan saja.

CMS: kartu Admin TU Pengumuman, Keberhasilan,
Sektor & Mitra (lib/landing-v361.js validasi murni,
PUT /api/admin-landing/objek hanya ADMIN_TU, audit
tanpa isi, pengaturan landing_objek_v361). Seed
sekali + idempoten penanda landing_seed_v361:
objek hanya bila belum diatur, 11 pelatihan kerja
2026 (judul/tanggal/tempat/penyelenggara dari situs
resmi) jadi berita Kegiatan Bimker hanya judul yang
belum ada; ubahan/hapusan Admin TU tidak ditimpa/
dihidupkan lagi. Foto 11 pelatihan berkas biner
tidak ikut push teks: dipasang terpisah ke
data/landing-foto/seed-v361/ kedua instance PC
sesudah push atas kata Fayhsa, seed foto idempoten
pola v3.55 (penanda landing_foto_v361_*; berkas
belum dipasang tidak mengunci; foto Admin TU tidak
ditimpa). Mitra seed kosong jujur — nama mitra
tidak dikarang, Admin TU mengisi lewat CMS, halaman
publik menampilkan keterangan sedang diperbarui.

Hanya agregat publik: nama klien/peserta/nomor
registrasi/PK dari spreadsheet sumber mana pun tidak
diambil, NIP/pangkat pejabat tetap tidak tampil.
Desain palet logo Elang Barat v3.57 + pola
interaktif v3.58 + kontras tombol emas v3.59,
responsive wajib HP/tablet/desktop (menu menyusut
di layar sedang, pengumuman/mitra/keberhasilan
runtuh satu kolom di HP, sektor tidak overflow),
gelap/terang terbaca, prefers-reduced-motion
dihormati, tanpa dependensi/CDN baru. Landing
bersih nama Monalisa dan Siap Kerja di badan
halaman, /login Host publik tetap diarahkan v3.56,
pantau Litmas segera hadir jujur tetap.
Test tools/test-v361.mjs. APP_VERSION v3.61.

## Definisi v3.62

Landing ELBAR terang, light and clear (Fayhsa
24 Des 2026 18:08 WIB: "Webnya bikin yang terang
gitu light and clear"). Tampilan saja; isi, CMS,
API, dan perilaku landing v3.61 tidak berubah.

Bawaan terang untuk semua pengunjung: markup
data-tema="terang", meta theme-color putih, script
awal di kepala halaman hanya menerapkan pilihan
gelap yang tersimpan di kunci baru
elbar-landing-tema-v362; tema gelap perangkat
(prefers-color-scheme) tidak lagi diikuti dan
pilihan gelap lama sebelum v3.62 (kunci
elbar-landing-tema) tidak terbawa, jadi kesan
pertama semua pengunjung terang. Saklar Tema tetap
ada: yang memilih gelap sendiri sesudah v3.62
mendapat tema gelap seperti sebelumnya dan
pilihannya tersimpan di kunci baru.

Blok CSS v3.62 di akhir gaya landing, hanya tema
terang (html[data-tema="terang"]): variabel latar
#f5f8fc, permukaan putih, teks navy #12263f,
muted #46586e; pita atas + menu putih jernih
bertulisan navy (Login Petugas tetap emas
bertulisan navy v3.59), hero terang putih-biru
muda bermotif sinar logo + partikel emas, chip
putih bertepi emas, tombol garis navy di putih,
marquee emas muda, pengumuman + pantau putih
beraksen emas/merah, carousel foto memudar di
balik lapisan putih bertulisan navy, statistik
putih berangka navy, kartu Kepala Bapas putih
berbingkai emas berjabatan merah, kartu layanan
pertama HP ikut terang, sosmed putih, footer
putih-biru muda + wordmark gradasi logo. Aksen
emas + merah perisai hemat, logo asli utuh.

Peta GeoJSON gradasi per tema: pastel biru-emas
berlabel navy berhalo putih di terang
(PALET_PETA_TERANG_V362, opacity .92), navy-emas
pekat existing di gelap; warnaiPetaPublik
mewarnai ulang stop gradasi saat saklar Tema
diklik, pin navy berangka putih di terang.
Kontras teks terang terhitung aman (navy di latar
terang belasan banding satu, muted di putih
7,3:1, emas-tua gelap sorot di hero 5,1:1, merah
perisai di putih 9,1:1, navy di emas 9,5:1
v3.59). Pola interaktif v3.58, responsive wajib
HP/tablet/desktop, prefers-reduced-motion,
tanpa dependensi/CDN baru. Landing bersih nama
Monalisa dan Siap Kerja, menu Login Petugas
tetap, /login Host publik tetap diarahkan v3.56.
Test tools/test-v362.mjs. APP_VERSION v3.62.

## Definisi v3.63

Fondasi Monalisa Mobile tahap 1 (Fayhsa 24 Des 2026
20:36 WIB: "Oke mulain aja"; rencana
rencana-monalisa-mobile-react-native-expo.md).
Keputusan Fayhsa: React Native + Expo, iOS dan
Android, tidak ke Play Store dulu, pengguna PK
dulu, simulasi Expo Go di HP Fayhsa, keamanan
alternatif nomor 1 — login Monalisa sendiri
diperkuat, tanpa Cloudflare Access, tanpa
Tailscale di HP PK.

Server: API /api/mobile/v1/ di Monalisa existing
(lib/mobile-v363.js helper token murni, tanpa
dependensi baru). Login Username/NIP + password
bcrypt existing; akun berverifikasi 2 langkah
masuk sesi setengah lewat token pending 5 menit
tersimpan hash (mobile_pending_2fa), kode diperiksa
duaFaPeriksaKodeV279 yang sama dengan web
(termasuk kode cadangan + kunci 5 gagal).
Sesudah tuntas terbit token akses 15 menit +
refresh token 30 hari berputar (refresh lama
langsung mati), server hanya menyimpan hash
SHA-256 per perangkat di mobile_sesi (nama
perangkat, platform, terakhir aktif, dicabut_pada);
logout mencabut sesi perangkat itu. Rate limit
login mobile 10 gagal per IP+identitas per
15 menit. Audit eksplisit modul Mobile tanpa
token/kode/password; middleware audit generik
melewati jalur mobile supaya tidak dobel dan
token tidak pernah tercatat.

Endpoint baca PK: GET profil ringkas (tanpa
NIP/kontak/alamat), GET tugas (Tugas Saya:
penyaring pk_id sendiri, klien/Litmas/kedudukan
terarsip tidak tampil, status turunan
tampilanTugasV183 persis web, field ringkas tanpa
hasil penggalian/penjamin/alamat), GET ringkasan
(tugas berjalan/baru/diproses, deadline lewat,
deadline 7 hari, 5 deadline terdekat). Peran
non-PK ditolak 403 jujur tahap ini (termasuk
Admin TU/Kepala), wajib ganti password tetap
lewat web, Host publik elbar.my.id tetap 404
untuk API mobile (penjaga v3.56).

Aplikasi Expo pertama di project terpisah
monalisa-mobile (di luar repo server): layar
Login Username/NIP+password+kode 2 langkah bila
diminta, alamat server bisa diatur (bawaan alamat
aplikasi petugas), token di secure store, kunci
biometrik membuka aplikasi sesudah login pertama,
Beranda PK ringkasan beban/deadline, Tugas Saya
daftar dari API, desain navy-emas terang jernih,
teks Indonesia. Notifikasi push belum tahap ini
(tidak jalan di Expo Go). Test
tools/test-v363.mjs. APP_VERSION v3.63.

## Definisi v3.64

Monalisa Mobile tahap 2 bagian server (Fayhsa 24 Des 2026
21:12 WIB: "Oke lengkapi sekarang aplikasinya ya"; Android
dulu, PK dulu, login diperkuat tanpa Cloudflare Access —
keputusan tahap 1 v3.63 tetap). Aplikasi Expo dibangun
paralel persis kontrak API ini.

Endpoint baru di belakang token PK v3.63
(requireMobilePkV363), Host publik tetap 404 (penjaga
v3.56), audit eksplisit modul Mobile tanpa token/isi
chat/nilai koordinat/catatan pelaksanaan/kata pencarian
daftar klien:

1. GET /api/mobile/v1/tugas/:id — detail tugas caseload
   sendiri (field daftar v3.63 + langkah checklist satu
   sumber statusPelaksanaanLitmas untuk Litmas / langkah
   turunan sederhana non-Litmas, daftar bukti foto tercatat,
   berikutnya aksi Langkah Tugas). Tugas PK lain/terarsip
   404.
2. POST /api/mobile/v1/tugas/:id/bukti — unggah foto bukti
   lapangan multipart field foto + jenis_bukti opsional
   (jenis foto existing v2.70 saja: Foto Wawancara Klien
   bawaan Litmas, Foto Penjamin, Foto RT/RW Perwakilan
   Wilayah, Foto Bukti Pelaksanaan, Bukti Pelaksanaan
   bawaan non-Litmas; tidak dikenal ditolak),
   catatan_pelaksanaan, latitude/longitude/akurasi,
   diambil_pada ISO, client_upload_id idempotensi antre
   offline (tabel mobile_upload_bukti unik per user;
   kirim ulang id sama = bukti existing dikembalikan
   sudah_ada, tidak dobel; id sama tugas lain 409).
   Satu pintu Langkah Tugas yang sama dengan web: hanya
   PK pemilik tugas (Litmas hanya PK penulisnya, gerbang
   web persis), dokumen satu pintu simpanDokumenSatuPintu,
   folder uploads terklasifikasi, kompresi gambar v2.59,
   foto JPG/PNG sungguhan (magic bytes), koordinat pola
   v2.70 (GPS aplikasi divalidasi rentang, cadangan EXIF
   foto, kosong diterima jujur koordinat tidak tercatat,
   tidak dikarang; nilai koordinat tidak masuk audit/
   aktivitas). Unggah bukti adalah Langkah Tugas di HP:
   tugas BARU ikut dimulai (BARU -> DIPROSES) karena
   aplikasi tahap ini belum punya pintu Mulai tersendiri;
   gerbang web tidak dilonggarkan, bukti lengkap bukan
   selesai manual (alur baru SELESAI terlanjur kembali
   DIPROSES v1.74). Respons bukti + detail tugas terbaru.
3. GET /api/mobile/v1/klien/:id — profil klien ringkas
   caseload PK (ditunjuk lewat klien/tugas/Litmas/
   kedudukan/pendampingan; selain itu 404): nama, nomor
   registrasi tampil, kategori, status turunan
   keaktifanLabelV152, program episode terakhir,
   wajib lapor berikut turunan v2.24 khusus Aktif
   Bimbingan, tanggal akhir, penjamin aktif
   nama/hubungan/nomor HP. Tanpa alamat lengkap/NIK/
   data berlebih.
4. POST /api/mobile/v1/mona {pertanyaan, riwayat
   [{peran,teks}]} — mesin Mona existing persis (handler
   web prosesChatbotMonaV319 satu mesin, hak akses
   penanya PK caseload, AI lokal antrean sama,
   anti-karangan, isi chat tidak disimpan
   database/audit; ai_log status saja pola existing),
   dinormalkan {jawaban, tabel:{kolom,baris}|null,
   sensitif}. Batas pertanyaan 1000 karakter, riwayat
   maks 12, rate 30 pertanyaan per 5 menit per user.

5. GET /api/mobile/v1/klien?cari=<nama> — Daftar Klien
   mobile (tambahan Fayhsa 24 Des 2026 21:21 WIB, diserap
   ke paket v3.64 yang sama, versi tidak naik): hanya
   caseload PK penanya (predikat caseload yang sama dengan
   profil klien butir 3: ditunjuk lewat klien/tugas/
   Litmas/kedudukan/pendampingan; antar-PK tertutup) yang
   masih berjalan — Aktif Bimbingan + Belum Aktif
   Bimbingan/Litmas Saja turunan existing; Berakhir —
   Arsip (termasuk Bebas Murni) dan klien terarsip salah
   input tidak tampil. Respons {ok, klien:[{id, nama,
   no_registrasi tampil, kategori, status_label turunan
   keaktifanLabelV152, program episode terakhir, wajib
   lapor berikut turunan v2.24 khusus Aktif Bimbingan,
   tgl_akhir}]} tanpa alamat/NIK/HP klien/penjamin.
   cari menyaring nama + nomor registrasi tidak peka
   huruf (pola LIKE di-escape), urutan Aktif Bimbingan
   dulu lalu Belum Aktif/Litmas Saja, nama A–Z, batas
   100. Tanpa token 401, Host publik 404, audit jumlah
   tampil saja (kata pencarian tidak dicatat).

6. Persuratan/wajib lapor/H-7 (tambahan Fayhsa 24 Des
   2026 21:22 WIB "Surat perintah dan lainnya?", paket
   v3.64 sama): detail tugas tambah sprint:{nomor,
   tautan_draft}|null satu sumber sprintView web (nomor
   kosong tampil null, tautan draft Google Docs existing
   saja tidak dikarang); POST tugas/:id/ambil-nomor-sprint
   jalur Ambil Nomor Sprint Tugas Saya web persis (Buku
   Surat Perintah PK.07.01 tertaut Litmas, atomik, klik
   ulang nomor sama sudah_ada, hanya PK pemilik tugas,
   antar-PK 404, draft belum ada tautan null + pesan
   jujur); GET surat-perintah hanya pic_id penanya +
   POST surat-perintah/ambil {perihal} karena web
   mengizinkan semua user ambil sendiri (matriks
   surat-perintah, klasifikasi bawaan PK.07.01, tanpa
   tautan Litmas; klik ulang jalur umum menerbitkan
   nomor baru persis buku manual web — batas jujur,
   aplikasi nonaktifkan tombol selama proses); GET
   wajib-lapor?rentang=hari-ini|minggu-ini caseload
   sendiri manual Terjadwal + turunan existing geser
   libur dedupe; GET pengakhiran-h7 caseload Aktif
   Bimbingan aturan H-7 Beranda existing.
7. Anev/chat/Sidang TPP (tambahan Fayhsa 24 Des 2026
   21:23 WIB "Iya daftar sidang tpp anev chat sampai
   layak sidang", membalik batas Anev/TPP tetap web;
   registrasi/admin tetap web): detail tugas tambah
   anev:{status_label,pemeriksa_nama,hasil_label,
   boleh_pilih_pemeriksa,boleh_kirim_draft,boleh_chat,
   chat_readonly}|null; GET anev/pemeriksa?tugas_id=
   pool calonAnevUntukLitmas existing (PK Muda+Madya,
   jenjang minimal sederajat penulis, tidak memeriksa
   sendiri); POST tugas/:id/anev/kirim-draft multipart
   pemeriksa_id + file draft (PDF/DOC/DOCX maks 10MB
   magic bytes + gerbang foto wawancara/surat Srikandi
   persis web, file wajib — draft existing tanpa file
   ditolak 400 persis web, revisi Perlu Perbaikan ke
   pemeriksa sama, pemeriksa beda/sendiri/jenjang bawah
   ditolak) -> {ok,anev,tugas}; GET/POST
   tugas/:id/anev/chat hanya penulis + pemeriksa tugas
   itu (PK ketiga 404), pesan sistem tampil Sistem,
   maks 2000, read-only sesudah Layak/sidang 409, isi
   chat tidak diaudit; GET sidang-tpp jadwal mendatang
   + pendaftaran_saya caseload (keputusan Operator
   tampil, belum diputuskan jujur); POST
   sidang-tpp/:jadwal_id/daftar {tugas_id,deskripsi,
   rekomendasi,kelengkapan,risiko} hanya Litmas Layak
   Anev caseload sendiri dalam antrean resmi, jenis/
   asal otomatis registrasi (kiriman diabaikan), dobel/
   pendaftaran tertutup/risiko tidak sah ditolak.
   Klaim/putusan Anev + keputusan Sidang TPP tetap
   manusia/web, tidak dibangun di mobile.
8. Finalisasi Litmas (tambahan Fayhsa 24 Des 2026
   21:24 WIB "Sampai finalisasi litmas ya"): detail
   tugas tambah finalisasi:{boleh_upload_srikandi,
   status_label,nomor_registrasi_litmas,
   boleh_update_nomor}|null; POST tugas/:id/srikandi
   multipart laporan_final PDF maks 10MB hanya PK
   pemilik tugas caseload sesudah peserta Sidang TPP
   diputuskan (sebelumnya 409, antar-PK 404, sudah
   ter-upload 409), satu pintu dokumen Laporan Hasil
   Sidang TPP (Srikandi) + finalisasi peserta eksplisit
   + Litmas/tugas/alur Selesai turunan persis web ->
   {ok,tugas}; POST tugas/:id/nomor-registrasi-litmas
   {nomor} hanya sesudah final (sebelumnya 409),
   validasi format + bentrok persis web -> {ok,tugas}.
9. Catat laporan wajib lapor dari HP (tambahan Fayhsa
   24 Des 2026 21:25 WIB "Nanti bisa buat laporan wajib
   lapor juga ya di hp"): GET wajib-lapor item tambah
   sudah_dicatat; POST klien/:id/wajib-lapor multipart
   tanggal (bawaan hari ini) + catatan + foto opsional
   -> {ok,wajib_lapor_berikut,catatan:{id,tanggal,
   catatan}} hanya klien Aktif Bimbingan caseload PK
   penanya (antar-PK 404, bukan Aktif 409). Pola web
   persis: jadwal Wajib Lapor Hadir tertaut tanggal
   turunan asli + catatan bimbingan tertaut jadwal itu;
   dobel bulan/tanggal sama memperbarui baris hasil +
   catatan yang ada, bukan baris dobel; jadwal berikut
   turunan existing geser libur. Web tidak punya foto
   wajib lapor tersendiri — foto opsional disimpan
   dokumen Foto Bukti Pelaksanaan klien ini. Isi
   catatan tidak diaudit.

Helper murni lib/mobile-v364.js, tanpa dependensi baru.
Test tools/test-v364.mjs. APP_VERSION v3.64.

## Definisi v3.65

Satu proses AI lokal bersama dua instance (Fayhsa
24 Des 2026 21:46 WIB memilih "Satu" dari tiga
pilihan perbaikan RAM). Terukur malam itu: RAM PC
20 GB bebas ±555 MB, dua llama-server 7.070 MB +
4.951 MB (utama port AI 18081, migrasi 18082 sejak
v3.37), login API mobile 16-60 detik.

lib/ai-lokal-v310.js: port AI bawaan bersama 18081
untuk semua instance (env MONALISA_AI_PORT tetap
memindah port bersama itu); instance yang menemukan
server bersama sudah sehat mengadopsinya tanpa spawn
dan tanpa membayar pemanasan lagi; balapan start
bersamaan: yang kalah berebut port menunggu sehatnya
server bersama, bukan gagal; pemanasan hanya oleh
pemilik proses. Watchdog siaga 60 detik existing:
proses bersama mati dinyalakan lagi tepat satu oleh
pemiliknya, pengadopsi memeriksa kesehatan sungguhan
dan mengambil alih menyalakan bila pemilik berhenti.
Saklar AI mati di satu instance hanya berhenti
memanaskan/menyalakan dari instance itu, proses
bersama tidak dimatikan dan instance lain tetap
memakai model yang sama. Antrean maks 5 per instance
+ satu slot model existing, Mona + Sempurnakan
Kalimat tetap AI lokal antrean yang sama, gagal
lokal 503 jujur tidak dialihkan Google. Status AI
melaporkan port_bersama + pemilik_proses.

Sesudah push+pull+restart kedua instance: proses
AI tinggal satu, RAM bebas diukur ulang di PC.
Test tools/test-v365.mjs (llama tiruan dua instance:
satu spawn, saklar mati tidak mengganggu, respawn
tepat satu). APP_VERSION v3.65.

## Definisi v3.66

Profil mobile foto + seksi (Fayhsa 24 Des 2026
22:21 WIB "Iya", sesudah laporan tab Profil mobile
foto/seksi belum dikirim API). profilMobile
menambah seksi + seksi_label dari data existing:
users.seksi BKA/BKD, cadangan seksi peran tambahan
Kasubsi; label Seksi Bimbingan Klien Anak (BKA) /
Seksi Bimbingan Klien Dewasa (BKD); tanpa catatan
seksi null jujur, PK tidak dikarang seksinya.
ada_foto + foto_url jalur mobile terautentikasi.
GET /api/mobile/v1/profil/foto di belakang token PK
v3.63 menyajikan hanya foto profil pemilik token
(users.foto_path existing, pathUploadsAmanV177,
mime jpeg/png/webp whitelist, Cache-Control
no-store, 404 jujur belum ada foto), bukan publik,
tanpa nama berkas mentah, tanpa NIP/kontak/alamat.
Helper lib/mobile-v366.js. Aplikasi Monalisa Mobile
tab Profil + kepala aplikasi menampilkan foto asli
bila ada, inisial bila belum; foto dimuat dengan
header Authorization token akses, tidak disimpan
permanen di HP. Test tools/test-v366.mjs (foto/
seksi milik sendiri, tanpa token 401, antar-pengguna
tidak bocor). APP_VERSION v3.66.

## Definisi v3.67

API mobile ringan (Fayhsa 24 Des 2026 23:03 WIB
kecepatan mobile, 23:07 WIB menu Klien berat
menampilkan data, 23:08 WIB API perlu perbaikan,
23:09 WIB foto profil belum termuat, 23:11 WIB
Tailscale mati tetap tidak bisa menjangkau server,
23:12 WIB riwayat chat Mona hilang tiap login lagi).
Sebab menu Klien: query daftar 100 baris status turunan
+ kedudukan/wajib lapor per baris melewati batas waktu
aplikasi 20 detik di caseload besar, bukan Tailscale.
Daftar klien mobile berpaginasi limit/offset bawaan 30
maks 100 + total + ada_berikutnya, urutan existing
(Aktif dulu, nama), caseload sendiri; kedudukan
terbaru sehalaman satu query batch. GET
/api/mobile/v1/awal menggabung profil ringkas +
ringkasan Beranda satu panggilan (ringkasanMobile satu
sumber endpoint ringkasan existing). Kompresi gzip
existing v1.89 sudah mencakup JSON API mobile >=1 KB
bila Accept-Encoding gzip, tanpa dependensi baru.
Indeks ekspresi CAST(klien_id/pk_id AS INTEGER)
caseload mobile idempoten berpenjaga kolom, tanpa
mengubah data. Helper lib/mobile-v367.js.
Aplikasi Monalisa Mobile: muat Beranda bertahap
(cache ringkasan terakhir tampil duluan, tugas/wajib
lapor/H-7 latar, GET/refresh tidak dobel), tab Klien
FlatList berjendela render awal 8 kartu + gulir
paginasi 30, cache hasil terakhir siap tampil duluan,
pencarian di server (model Fayhsa 23:15 WIB: semua
proses/hitungan/status turunan di server, HP hanya
menerima JSON ringkas siap tampil; konsisten klien,
tugas, ringkasan, wajib lapor), kartu ringan inisial
tanpa foto
massal, batas daftar 45 detik pesan batas waktu vs
jaringan dibedakan; tombol utama oval selebar field
teks; animasi SVG gelombang navy-emas login
(react-native-svg, reduced-motion dihormati); foto
profil diunduh blob terautentikasi jadi data URI
(header Authorization Image tidak selalu jalan di
Expo Go Android), inisial hanya bila belum ada foto
atau gagal jujur; riwayat chat Mona AsyncStorage per
pengguna maks 30 pesan + konteks intent terakhir
ringkas, jawaban sensitif penjamin dan tabel tidak
disimpan, tombol Hapus obrolan, terhapus saat Keluar.
Test tools/test-v367.mjs (paginasi/total/caseload,
awal gabungan, gzip, indeks). APP_VERSION v3.67.

## Definisi v3.68

Login tidak memblokir + animasi login mobile (Fayhsa
25 Des 2026 00:52 WIB login mobile tidak konek
terukur 30 detik dari luar, aplikasi menyerah batas
20 detik "Tidak bisa menjangkau server" walau alamat
benar https://monalisa.elbar.my.id dan web 1,6
detik; 01:01 WIB gelombang bawah form login ada
warna tiba-tiba berubah minta looping dihaluskan,
sesudah login logo bouncing membesar lalu bergerak
mengecil menuju logo aplikasi + kedipan terakhir).
Sebab: bcrypt.compareSync memblokir proses utama,
satu login lambat menahan semua permintaan lain.
Pemeriksaan + hash password login web/mobile,
matikan verifikasi 2 langkah, ganti password, buat
user, reset password Admin TU jalan di pool worker
thread lib/password-v368.js + password-worker-v368.js
(2 worker, antre maks 20, penuh tolak cepat 503
jujur), cost bcrypt tetap 10 tidak dilemahkan; akun
tidak dikenal/nonaktif diperiksa ke hash dummy cost
sama supaya waktu jawab tidak membocorkan akun ada.
bcrypt sinkron hanya di worker + seed awal. Rate
limit login existing tetap. Aplikasi Monalisa
Mobile: batas waktu login 45 detik + penenang;
gelombang SVG bawah form login gradasi/opacity
berputar mulus sambungan loop tidak terlihat tanpa
pergantian warna mendadak, terang+gelap,
reduced-motion diam; sesudah login berhasil logo
Monalisa bouncing membesar lalu bergerak mengecil
menuju lokasi logo kepala Beranda seolah mendarat,
kedipan logo sekali terakhir, Beranda termuat di
belakang tidak ditahan, ketuk melewati,
reduced-motion langsung masuk tanpa animasi.
Test tools/test-v368.mjs. APP_VERSION v3.68.

## Definisi v3.69

Penenang Mona dari AI lokal (Fayhsa 25 Des 2026 01:40 WIB:
"Penenangnya dari ai lokal ya bukan jawaban kaku").
Selama Mona menyusun jawaban pertanyaan bebas, kalimat
penenang sopan gaul akrab dihasilkan AI lokal yang sama
(antrean existing, prompt terkunci
lib/penenang-mona-v369.js, suhu 0,85 seed berganti, maks
48 token, batas 8 detik, tanpa coba ulang), nyambung
pertanyaan/topik terakhir, bervariasi; pemeriksa menolak
angka/tanggal, nama diri selain istilah, janji hasil,
tautan, dan kalimat kepanjangan. Endpoint
POST /api/chatbot-mona/penenang (web, requireAuth) dan
POST /api/mobile/v1/mona/penenang (mobile PK) satu handler
prosesPenenangMonaV369; klien meminta penenang sebelum
jawaban utama supaya tidak antre di belakang jawaban itu
sendiri. Hanya lingkup yang disusun model (klien-berjalan,
litmas-berjalan, hari-libur, penjamin-klien) yang ditahan
sebentar; lingkup server-seketika dilewati (penenang null)
supaya jawaban instan tidak melambat. Model sibuk/dingin/
saklar mati/gagal/ditolak pemeriksa/batas panggilan =
cadangan kalimat bervariasi jujur dari server; sambungan
gagal di web = cadangan template berganti-ganti existing;
penenang menyusul menunggu lama tetap cadangan
berganti-ganti. Mobile: balon menunggu menampilkan
penenang AI menggantikan kalimat kaku yang sama. Isi chat
tidak disimpan; ai_log permukaan 'chatbot-mona-penenang'
status BERHASIL/CADANGAN_* tanpa isi. Test
tools/test-v369.mjs. APP_VERSION v3.69.

## Definisi v3.70

Mona natural (Fayhsa 25 Des 2026 02:14 WIB + screenshot:
balasan sapaan Mona masih baku tidak natural, contoh
"pknya siapa?" tidak perlu kalau PK yang login karena
caseload-nya sendiri). Sapaan, sanjungan, batasan, dan
pengalihan luar Monalisa dijawab AI lokal yang sama lewat
jawabanObrolanNaturalV370 (antrean existing, prompt
terkunci lib/obrolan-mona-v370.js, suhu 0,9 seed berganti,
maks 160 token, batas 20 detik, tanpa coba ulang),
aku-kamu sopan gaul akrab bervariasi, sapaan Bapak/Ibu/
nama tercatat, contoh lanjutan sesuai peran (PK:
deadline/wajib lapor/klien berakhir caseload sendiri;
pejabat/Admin TU boleh "pknya siapa?"), tidak menyebut
ingatan/perangkat/mekanisme internal. Pemeriksa
periksaObrolanV370 menolak angka, nama karangan, tautan,
mekanisme internal, janji/keputusan, contoh tidak sesuai
peran, dan kepanjangan. Model sibuk/dingin/saklar mati/
gagal/ditolak = cadangan kalimat bervariasi natural
sesuai peran (cadanganObrolanV370; jawabanSapaanMonaV340
menjadi cadangan sapaan). Sapuan template baku: isi
panduan cara pakai tetap terkunci server persis, pembuka
"Baik, Bapak/Ibu." diganti pembuka natural bervariasi;
penolakan hukum tetap server berbahasa natural
bervariasi + contoh sesuai peran; sapaan awal web
(monaSapaanV319) dan mobile (SAPAAN_MONA) natural contoh
sesuai peran. Emot hangat secukupnya + semangat buat petugas
(Fayhsa 02:20-02:21 WIB): prompt+cacadangan obrolan/
penenang ber-emot sopan akrab hangat gaul tidak genit
(pemeriksa menolak emot genit/berlebihan), jawaban
data/tabel rapi profesional emot+semangat hanya di
pembuka/penutup, tidak di isi tabel/angka. Tabel Mona
dua kolom (Fayhsa 02:17 WIB):
header + sel kolom 1 rata kiri, kolom 2 rata kanan di
web (kelas mona-tabel-dua) dan mobile (TabelMona);
tabel >2 kolom tetap rata kiri + gulir samping terbaca
HP. Aturan data/hak akses/anti-karangan Mona
tidak berubah; isi chat tidak disimpan, ai_log permukaan
'chatbot-mona' tanpa isi. Test tools/test-v370.mjs.
APP_VERSION v3.70.

## Definisi v3.71

Serapan perubahan tertunda sesudah v3.70 live (Fayhsa
25 Des 2026). Header tabel Mona dua kolom web
(04:30 WIB screenshot: sel kolom 2 sudah rata kanan,
headernya belum): aturan public/style.css diperkuat
selektor table.mona-tabel.mona-tabel-dua thead
th:nth-child(1)/tbody td:nth-child(1) rata kiri lebar
58% dan nth-child(2) rata kanan lebar 42%, header +
sel sama, konsisten mobile. Pengantar/penutup Mona
mobile (07:02 WIB screenshot: daftar teks + tabel
kosong di mobile): endpoint POST /api/mobile/v1/mona
meneruskan pengantar + penutup persis pola web bila
ada tabel (null bila tidak), jawaban penuh tetap ada,
supaya aplikasi menampilkan pengantar + tabel +
penutup tanpa daftar teks dobel. Daftar Klien mobile
Aktif Bimbingan saja (09:05-09:17 WIB: Mona klien
aktif 31, daftar termuat 30/60/119 membingungkan;
Fayhsa: yang dimuat klien Aktif Bimbingan saja, cari
cara request ringan): GET /api/mobile/v1/klien
menyaring caseload PK penanya dan klienAktifSQL
(predikat status turunan yang sama dengan hitungan
klien aktif Mona), Belum Aktif/Litmas Saja/Berakhir —
Arsip/terarsip tidak tampil tidak terhitung,
pencarian nama/nomor hanya di dalam klien aktif,
total dari query hitung saringan yang sama dan
respons membawa total + total_aktif sama untuk label
"menampilkan X dari total klien Aktif Bimbingan",
paginasi 30/halaman + ada_berikutnya tetap, proses
di server hasil JSON ringkas siap tampil, tanpa
alamat/NIK/HP. Kontras submenu Admin API mode gelap (Fayhsa 09:18
WIB tulisan submenu tidak kelihatan kalau dark mode):
sebab --navy tidak berubah di gelap sehingga item
aktif/hover berteks navy tenggelam di pastel gelap;
blok gelap public/style.css: daftar pastel garis
line, item ink-2, hover pastel-2 teks emas cerah,
aktif gradasi pastel-2/pastel teks ink garis
#33507c, ikon aktif + fokus emas cerah. Sapuan tab
sejenis: tab adaptif, p360, modal-tabs, tabs/ref-tabs
sudah beraturan gelap terbaca (aktif ink/putih,
hover emas), tidak diubah. Terang tidak berubah,
desktop + HP satu blok. Test tools/test-v371.mjs.
APP_VERSION v3.71.

## Definisi v3.72

Foto klien Profil Klien Monalisa Mobile + ikon
submenu Admin API mode gelap (Fayhsa 25 Des 2026).
Foto klien mobile (09:21 WIB: foto klien di profil
klien mobile apps belum kelihatan): sebab endpoint
detail klien mobile belum mengirim penanda foto dan
belum ada jalur foto terautentikasi mobile (jalur
web sesi cookie tidak bisa dipakai token mobile).
GET /api/mobile/v1/klien/:id mengirim ada_foto +
foto_url berversi dokumen dari sumber yang sama
Profil 360 web (klien.foto_dokumen_id lewat
fotoKlienViewV159); endpoint baru GET
/api/mobile/v1/klien/:id/foto token mobile, hanya
caseload PK penanya (predikat sama detail, klien PK
lain 404), mime gambar saja (jpeg/png/webp, selain
itu jpeg), Cache-Control no-store, tanpa nama
berkas mentah, pathUploadsAmanV177; belum ada foto
atau berkas hilang 404 jujur, aplikasi menampilkan
inisial. Aplikasi mobile (sudah tersalin PC Expo
Go, di luar paket server ini) mengunduh blob
terautentikasi jadi data URI pola foto profil
sendiri, cache per foto_url berversi. Ikon submenu
Admin API mode gelap (09:25 WIB: ikonnya tidak
kelihatan di dark mode, sesudah v3.71 tulisan
terbaca): sebab .admin-submenu-ikon dasar berwarna
navy (v3.31) dan blok gelap v3.71 hanya
mengemas-cerahkan ikon aktif, ikon non-aktif navy
tenggelam di pastel gelap. Blok v3.72
public/style.css: semua ikon submenu gelap emas
cerah (non-aktif/hover/aktif), sapuan ikon tab
adaptif gelap eksplisit emas (sebelumnya non-aktif
mewarisi teks biru muda), p360 sudah emas sejak
v2.89, modal-tabs tanpa ikon. Terang tidak berubah,
desktop + HP satu blok. Test tools/test-v372.mjs.
APP_VERSION v3.72.

## Definisi v3.73

Foto kartu Daftar Klien Monalisa Mobile (Fayhsa
25 Des 2026 10:02 WIB: di daftar klien fotonya
juga muncul dong di mobile). Melanjutkan foto
Profil Klien mobile v3.72 ke daftar: GET
/api/mobile/v1/klien (Aktif Bimbingan saja
caseload PK penanya, paginasi 30/halaman v3.67+
v3.71) sekarang memilih k.foto_dokumen_id dan
mengirim per kartu ada_foto + foto_url berversi
dokumen (/api/mobile/v1/klien/:id/foto?v=<dokumen_id>),
jalur terautentikasi token mobile yang sama dengan
Profil Klien mobile; berkas foto tidak ikut JSON
daftar, tanpa alamat/NIK/HP tambahan. Penanda
hanya bila baris dokumen foto memang milik klien
itu (satu sumber Profil 360 web
klien.foto_dokumen_id, dicek satu query batch
sehalaman dokFotoSah id:klien_id), supaya kartu
tidak menjanjikan foto yang endpoint-nya 404;
belum ada foto atau dokumen bukan miliknya =
ada_foto false, foto_url null, aplikasi
menampilkan inisial. Pencarian, total/total_aktif,
dan saringan Aktif Bimbingan tidak berubah.
Aplikasi mobile (sudah tersalin PC Expo Go, di
luar paket server ini) menampilkan foto lingkaran
cincin emas 44px di kartu, hanya mengunduh foto
kartu yang sedang tampil di jendela FlatList
(render awal 8, berjendela) terautentikasi blob
jadi data URI, cache per foto_url berversi
dibatasi 80 entri, token berputar segarkan sekali.
Test tools/test-v373.mjs. APP_VERSION v3.73.

## Definisi v3.74

Judul cetak menu Profil Klien diganti Profil Klien
(Fayhsa 25 Des 2026 10:35 WIB: "Laporan Klien di
cetak menu profil klien ganti judulnya jadi Profil
Klien ya di PDFnya juga"). Sapuan semua permukaan
cetakan Profil 360 v2.98: tombol Profil 360
"Cetak Profil Klien Ini" (public/app.js), judul
pratinjau bukaPreviewFile "Profil Klien — <nama>",
nama berkas unduhan saran aplikasi
profil-klien-<noreg>.pdf, judul model server
laporanKlienModelV298 "Profil Klien — <nama>"
(judul dokumen HTML <title>), judul besar
pratinjau HTML "PROFIL KLIEN" (server.js
laporanKlienHTMLV298), judul besar PDF
"PROFIL KLIEN" + metadata Title cadangan
"Profil Klien" (lib/pdf-laporan-klien-v298.js),
Content-Disposition unduhan PDF server
profil-klien-<noreg>.pdf. Isi dokumen, kop,
bagian, catatan kaki, hak akses getKlienFor, dan
endpoint internal /api/klien/:id/laporan-klien
tidak berubah; nama fungsi/berkas kode internal
tetap. Test tools/test-v374.mjs. APP_VERSION v3.74.

## Definisi v3.75

Catatan Hasil Bimbingan otomatis bentuk PDF
(Fayhsa 25 Des 2026 13:36 WIB contoh format
docx, 13:38 WIB kop sesuaikan kop Monalisa
existing asesmen/Profil Klien pos-el
bapas.jakbar@kemenimipas.go.id dan Kepala
Kepala Bapas sekarang Raden Mas Kristyo
Nugroho dari config instansi, bukan nama contoh
lama). Model server catatanBimbinganModelV375 +
pratinjau HTML A4 catatanBimbinganHTMLV375 +
PDF lib/pdf-catatan-bimbingan-v375.js sesaat di
memori, endpoint GET
/api/catatan-bimbingan/:id/cetak (?format=pdf
unduhan catatan-hasil-bimbingan-<noreg>-<tanggal>.pdf),
hak akses caseload getKlienFor. Isi otomatis dari
catatan_bimbingan tercatat: status/jenis bimbingan
label program penuh, nomor registrasi, bimbingan
ke turunan urutan catatan klien, PK pencatat
created_by + spesimen, tanggal/jam created_at,
tempat Ruang Bimbingan + alamat kantor config,
A Materi keterangan jadwal khusus (kosong Belum
tercatat), B Saran isi catatan, C Dokumentasi
foto Foto Bukti Pelaksanaan tanggal sama bila ada
(kosong jujur), Mengetahui Kepala nama_kepala +
logo tanda tangan elektronik KEMENIMIPAS persis
gambar Fayhsa 13:40 WIB (perisai gembok emas,
latar hitam dibersihkan transparan, tertanam
base64 lib/logo-ttd-elektronik-kepala-v375.js
ikut paket teks; sapuan cetakV16 Mengetahui
Kepala lewat /logo-ttd-elektronik-kepala.png
login), placeholder ${ttd_pengirim} persis di
tengah blok tanda tangan pratinjau+PDF untuk
barcode Srikandi (13:41), PK spesimen PK
pencatat created_by Profil Saya (13:42, kosong
jujur belum ada). Form wajib lapor web
(openWajibLaporModal + POST
/api/klien/:id/wajib-lapor multipart) dan mobile
(LayarCatatWajibLapor + antrean offline) sama
persis field contoh: tanggal/jam pelaksanaan,
materi bimbingan, saran/catatan, tempat, alamat
kegiatan, foto dokumentasi; server simpan
catatan_bimbingan kolom materi_bimbingan,
jam_pelaksanaan, tempat_bimbingan,
alamat_kegiatan, foto_dokumen_id (migrasi
migrateV375 + schema, data lama utuh), dokumen
membaca field form (fallback lama keterangan
jadwal/created_at/tempat-alamat config/foto
tanggal sama). Tombol Cetak
Catatan Hasil Bimbingan per catatan tercatat di
tab Jadwal & Bimbingan Profil Klien
(klienDetail catatan_bimbingan). Fayhsa 13:46
WIB: dokumen satu halaman A4 saja, ukuran font
Saran disesuaikan otomatis supaya tidak lebih
satu halaman — PDF merencanakan tata letak,
font B. Saran 10,5 turun bertahap sampai 6,5pt,
bila masih belum muat foto dokumentasi/materi/
tabel/kop ikut diringkas bertahap, tanpa halaman
kedua dan tanpa memotong isi; pratinjau HTML
cetak A4 ringkas dengan font saran bertingkat
menurut beban isian. Isian Saran form wajib
lapor memakai penyempurna kalimat AI lokal:
web aiTombolHTML hanyaLokal (server
/api/ai/sempurnakan hanya_lokal memaksa lokal,
tidak dialihkan Google), mobile tombol
Sempurnakan dengan AI Lokal + hasil berdampingan
pakai/ubah/buang lewat POST
/api/mobile/v1/ai/sempurnakan khusus PK token
mobile, ai_log permukaan Saran wajib lapor
mobile penyedia lokal tanpa isi teks. Fayhsa
13:55 WIB: label footer tidak dicetak —
pratinjau + PDF tanpa garis kaki, label Dicetak
dari MONALISA, dan nomor halaman. Contoh PDF
data karangan satu halaman di
your_files/contoh-catatan-hasil-bimbingan/.
Test tools/test-v375.mjs. APP_VERSION v3.75.

## Definisi v3.76

Jadwal & Bimbingan Profil Klien Monalisa Mobile
(Fayhsa 25 Des 2026 14:10 WIB screenshot Profil
Klien mobile baru ada Penjamin, 17:04 WIB
"Gimana?"). Profil Klien mobile di bawah Penjamin
ada bagian Jadwal & Bimbingan pola tab Jadwal &
Bimbingan Profil 360 web: tabel hasil wajib lapor /
catatan bimbingan tercatat klien itu (kepala
Tanggal | Materi & Saran | Cetak; baris tanggal
ringkas/jam/status jadwal, materi, saran maks 3
baris, tempat, PK pencatat, penanda foto
dokumentasi), tombol Catat Wajib Lapor (hanya
Aktif Bimbingan) membuka LayarCatatWajibLapor form
baru v3.75 yang sama dari profil (dari_profil,
Kembali menutup form dan Profil Klien termuat
ulang tabelnya segar; label tombol hasil/antre
Kembali ke Profil Klien), tombol Cetak per
catatan mengunduh PDF Catatan Hasil Bimbingan
terautentikasi token mobile ke cache aplikasi
(src/api.js unduhPdfCatatanBimbingan,
File.downloadFileAsync berheader Authorization,
401 segarkan sesi sekali) lalu membuka pratinjau
berkas perangkat (File.preview application/pdf).
Server: GET /api/mobile/v1/klien/:id menambah
klien.aktif_bimbingan + jadwal_bimbingan (24
catatan_bimbingan terakhir klien itu urut tanggal
turun: id, tanggal, jam, materi, saran, tempat,
alamat kegiatan, ada_foto_dokumentasi, pk_nama,
jadwal_jenis/status; berkas foto tidak ikut JSON)
+ jadwal_bimbingan_total, caseload PK penanya
predikat existing, label menampilkan sekian
terakhir dari total bila lebih. Endpoint baru GET
/api/mobile/v1/catatan-bimbingan/:id/cetak token
mobile requireMobilePkV363: PDF sama persis
dokumen web v3.75 (catatanBimbinganModelV375 +
lib/pdf-catatan-bimbingan-v375, satu halaman A4,
kop, logo tanda tangan elektronik Kepala,
placeholder Srikandi, spesimen PK), hanya
caseload PK penanya (catatan klien PK lain 404),
no-store, nama berkas
catatan-hasil-bimbingan-<noreg>-<tanggal>.pdf.
Server lama belum mengirim jadwal_bimbingan =
aplikasi menampilkan belum bisa dimuat jujur,
bukan kosong karangan. Test tools/test-v376.mjs.
APP_VERSION v3.76.

## Definisi v3.77 — Mona jadwal wajib lapor klien bernama

Screenshot Fayhsa 25 Des 2026 17:32 WIB: "Kapan jadwal
wajib lapor awal purwadi?" dijawab daftar wajib lapor
hari ini dan lanjutan "Jadi jadwal wajib lapor
berikutnya tanggal berapa?" mengulang daftar yang sama.
Sebab: nama di akhir sesudah frasa jadwal wajib lapor
tidak dikenali namaDicariMonaV340, jatuh lingkup wajlap
generik, konteks nama terakhir kosong. Perbaikan
lib/chatbot-mona-v319.js: pola nama sesudah
(kapan) jadwal/wajib lapor (berikutnya) + kata
jadwal/minggu bukan nama (hari/besok/minggu/
berikutnya/tanggal menggugurkan daftar generik tetap
wajlap/wajlap-minggu); konteksMonaV345 lanjutan
wajib lapor berikutnya/tanggal berapa/kapan memakai
nama klien terakhir = klien-spesifik, dijawab
jawabanKlienSpesifikMonaV319 server (wajib lapor
berikutnya tanggal turunan existing) dalam hak akses
penanya, ambigu/tidak ditemukan pola existing.
Test tools/test-v377.mjs. APP_VERSION v3.77.

## Definisi v3.78 — Surat Perintah PDF langsung generik

Fayhsa 25 Des 2026 17:47-17:50 WIB: surat perintah di
mobile konsepnya apa; kalau sudah bisa menentukan tanggal
pelaksanaan tugas dan nomor surat perintahnya tidak perlu
backend Google, hasilnya generate langsung PDF; surat
perintah berbeda-beda (pendampingan, pengawasan, limpah
litmas, lainnya) jadi Fayhsa hanya menentukan seperti apa
sprint tersebut, tidak buat template satu-satu; juga
klien anak (Litmas anak, pendampingan anak, diversi,
sidang pengadilan anak, limpah anak). Dibangun satu mesin
generik lib/pdf-surat-perintah-v378.js: definisi 10 jenis
(LITMAS PK.07.01, PENDAMPINGAN PK.07.02, PENGAWASAN
PK.07.04, LIMPAH_LITMAS PK.07.01, LITMAS_ANAK PK.07.01,
PENDAMPINGAN_ANAK PK.07.02, DIVERSI PK.07.02,
SIDANG_PENGADILAN_ANAK PK.07.02, LIMPAH_ANAK PK.07.01,
LAINNYA klasifikasi pilihan form) ber-redaksi bawaan
Menimbang/Dasar/Untuk (anak berdasar UU 11/2012 SPPA)
yang terisi di form dan bisa diubah. Form Buku Surat
Perintah web + Surat Perintah Saya mobile sama: jenis,
tanggal pelaksanaan, tempat, menimbang, dasar, untuk,
perihal; tersimpan kolom baru buku_surat_perintah
(jenis_sprint, menimbang, dasar, untuk,
tanggal_pelaksanaan, tempat; migrasi idempoten), nomor
atomik existing ambilNomorBukuPerintahV237 per klasifikasi
jenis. Dokumen: kop Monalisa logo Kemenimipas, SURAT
PERINTAH + nomor, KEPALA instansi, Menimbang, Dasar,
MEMERINTAHKAN Kepada PK (nama, NIP, pangkat/golongan,
jabatan jenjang lengkap labelJabatanPK), Untuk + tanggal/
tempat pelaksanaan + integritas + anti suap/gratifikasi +
lapor Kepala, satu halaman A4 font isi menyesuaikan
otomatis, logo tanda tangan elektronik Kepala persis
gambar Fayhsa, placeholder ${ttd_pengirim} di tengah
blok tanda tangan, nama Kepala sekarang
(INSTANSI.nama_kepala), footer tidak dicetak. Endpoint
GET /api/surat-perintah/:id/cetak (pratinjau HTML +
?format=pdf) dan GET /api/mobile/v1/surat-perintah/:id/
cetak?format=pdf, hanya nomor atas nama sendiri, batal
tidak bisa dicetak, no-store. GET buku web/mobile
mengirim daftar jenis_sprint ber-redaksi bawaan. Jalur
draft Google Docs penunjukan existing tidak dihapus.
Picker tugas (Fayhsa 17:52 WIB): sprint memilih tugas
yang ditugaskan ke PK itu — tugasSprintPkV378 hanya tugas
berjalan caseload sendiri, jenis sprint diturunkan dari
layanan/kategori (anak: diversi/sidang/pendampingan/
limpah/litmas anak), data form terisi dari tugas (perihal
+ nama klien, dasar surat permintaan Litmas, untuk +
klien dimaksud, tempat pemohon), tugas pembimbingan
klien (pembimbingan/program integrasi tanpa Litmas
berjalan) dikecualikan dari picker dan ditolak server
bila dikirim, tugas_id tersimpan di buku, litmas_id
mengikuti tugas. Gerbang penugasan (Fayhsa 17:54 WIB):
gerbangTugasSprintV378 menolak POST web+mobile tanpa
tugas tertaut ditugaskan ke PK itu sebelum nomor diambil
(nomor tidak terbakar), pesan jujur; pilihan tanpa
tugas/nomor saja dihapus dari form web+mobile.
Test tools/test-v378.mjs.
APP_VERSION v3.78.

## Definisi v3.79 — PK ambil nomor saja tanpa tugas

Fayhsa 25 Des 2026 18:55 WIB: PK juga dibuka untuk yang
tidak ada tugas. Menu Surat Perintah web + Surat Perintah
Saya mobile PK sekarang dua cara: (1) dari tugas yang
ditugaskan (picker existing, pembimbingan dikecualikan)
menghasilkan Surat Perintah ber-PDF generik v3.78;
(2) Ambil Nomor Saja seperti selain PK — form perihal,
deskripsi kegiatan, tanggal pelaksanaan, tempat
pelaksanaan, atas nama/unit peminta, tercatat di Buku
Surat Perintah (cara NOMOR_SAJA, badge Nomor saja,
bisa_cetak false, endpoint cetak web+mobile menolak
jujur), tanpa tautan tugas dan tanpa PDF. Server:
POST /api/surat-perintah menerima cara NOMOR_SAJA dari
peran apa pun yang berhak buat (selain PK tetap jalur
ini), POST /api/mobile/v1/surat-perintah/ambil menerima
cara NOMOR_SAJA token PK; validasi isian wajib sebelum
nomor diambil (kurang = ditolak, nomor tidak terbakar),
urutan atomik per klasifikasi sama, batal tetap tercatat
tidak dipakai ulang. Gerbang penugasan
gerbangTugasSprintV378 hanya untuk sprint ber-PDF:
tanpa cara nomor saja dan tanpa tugas tertaut tetap
ditolak. GET buku web+mobile bisa_nomor_saja untuk yang
berhak buat; baris mobile membawa cara/deskripsi/
unit_peminta. Test tools/test-v379.mjs.
APP_VERSION v3.79.

## Definisi v3.80 — Klien 360 3D interaktif mobile

Fayhsa 25 Des 2026 19:30-20:35 WIB: preview 3D
interaktif Klien 360 dibuat di mobile apps, sesuaikan
gaya mobile, tema warna font sesuaikan gaya mobile.
Profil Klien Monalisa Mobile: foto klien di tengah bola
orbit navy-emas, enam simpul penting saja (Status &
Proses, Penjamin, Perkara & Layanan, Wajib Lapor, PK,
Dokumen), status + langkah berikutnya besar di atas,
seret memutar 360 derajat dengan inersia, klik simpul
berputar ke depan + panel detail ringkas, tema
terang-gelap navy-emas font Plus Jakarta Sans mengikuti
mobile existing, ringan canvas/View tanpa mesin 3D
berat, reduced-motion dihormati. Server GET
/api/mobile/v1/klien/:id menambah klien_360 JSON
ringkas diproses server caseload PK penanya (klien PK
lain tetap 404), tanpa alamat lengkap/NIK/isi dokumen.
Test tools/test-v380.mjs.
APP_VERSION v3.80.

## Definisi v3.81 — Landing NET, coretan, Lottie

Fayhsa 25 Des 2026 19:44 WIB meminta UI/UX landing
ditingkatkan memakai Vanta.js NET hero warna brand,
Rough Notation highlight kata penting judul, Lottie
section fitur loop pelan, tips pilih satu buat hero
jangan semua sekaligus (kebanyakan efek = AI slop
baru); preview dibuat, lalu 20:37 WIB Fayhsa
meminta diterapkan ke landing page disesuaikan
temanya, mode gelap dan terang. Diterapkan ringan:
hero satu efek NET titik-garis canvas lokal
navy-emas menggantikan partikel + cahaya kursor
v3.58 (Vanta asli butuh Three.js 608 KB, berat
untuk hero publik HP; visual NET setara tanpa CDN),
coretan tangan SVG lokal pada kata kembali +
terbuka tergambar sekali, satu Lottie cincin emas
berputar pelan + centang di kepala Layanan dengan
player lokal public/vendor/lottie_light.min.js
dimuat malas (IntersectionObserver rootMargin
320px), pause di luar layar, warna centang dibuat
ulang ikut tema. NET berhenti di luar layar/tab
tersembunyi, jumlah titik mengikuti lebar (HP lebih
sedikit), DPR maks 1.5, reduced-motion statis.
Terang bawaan v3.62 + gelap pilihan tetap, warna
NET/coretan ikut tema. Isi CMS, menu Login Petugas
ke monalisa.elbar.my.id, statistik agregat mati,
API publik tidak berubah; allowlist Host publik
v3.56 menambah /vendor/lottie_light.min.js saja.
Marquee nilai + kecamatan di bawah hero/peta
dihilangkan atas arahan Fayhsa 25 Des 2026
20:39 WIB. Test tools/test-v381.mjs.
APP_VERSION v3.81.

## Definisi v3.82 — Landing lengkap, peta berjalan

Fayhsa 25 Des 2026 20:46 WIB melaporkan landing
tidak lengkap: foto, infografis, foto kegiatan,
feed berita, dan 20:47 foto pejabat tidak tampil;
meminta landing yang lengkap dimaksimalkan sesuai
kreativitas, lalu peta berjalan sendiri dengan info
datanya. Diagnosis: API publik live sehat (berita
17 berfoto, pejabat 13 berfoto, keberhasilan
583+100, sektor 42, kabar pemasyarakatan 8, kontak
lengkap; semua endpoint foto 200), tetapi fungsi
angkaBerjalan hilang dari landing.html sehingga
render berhenti di statistik keberhasilan sebelum
carousel, grid berita/kegiatan, pejabat, statistik
pengunjung, dan kontak digambar. Perbaikan:
angkaBerjalan dipulihkan (menghitung naik saat
terlihat, reduced-motion langsung), render per
bagian terisolasi amanBagian, placeholder memuat,
foto gagal jatuh ke inisial/gradasi, reveal
fallback 3 detik, feed Kabar Pemasyarakatan 8
berita, infografis donut keberhasilan + legenda
+ sektor terbanyak, peta bergilir menyorot 8
kecamatan tiap 3,2 detik dengan panel info
wilayah/layanan/kontak (ketuk/hover menjeda,
reduced-motion diam); angka agregat peta dan
statistik Monalisa hanya tampil bila saklar
statistik Admin TU menyala lewat API, selain itu
tanpa angka. Catatan diagnosis: API live saat
dicek mengirim tampil_angka dan statistik,
artinya saklar di live sedang menyala; paket ini
tidak mengubah saklar/data. Terang bawaan +
gelap pilihan, responsive ringan, isi CMS/menu
Login Petugas tidak berubah. Test
tools/test-v382.mjs (simulasi DOM render penuh +
sandbox Host publik). APP_VERSION v3.82.

## Definisi v3.83 — Monitoring Progres Litmas

Fayhsa 25 Des 2026 21:40 WIB meminta monitoring
progres khusus Litmas dibuatkan, lalu menegaskan
menu tersendiri tidak usah dikaitkan sama profil
dulu; 21:41 Litmas 2026 belum selesai tetap masuk
monitoring sampai selesai, bawaan berjalan semua
tahun belum selesai, filter tahun tersedia.
Dibangun menu Monitoring Progres Litmas web
(grup Litmas & Sidang, modul matriks
monitoring-litmas semua peran lihat) + pintu
Beranda dan layar tersendiri mobile. Satu fungsi
server monitoringProgresLitmasV383 dipakai web
GET /api/monitoring-litmas dan mobile
GET /api/mobile/v1/monitoring-litmas: pipeline
9 tahap angka persis /api/monitoring Beranda
(baris alur bertugas, pemetaan tahap, selesai
bulan ini, scope peran sama), daftar per Litmas
berjalan semua tahun + selesai bulan ini
(selesai lama tampil bila filter tahun/tahap
Selesai dipilih), PK efektif, tenggat + sisa
hari, umur tahap, macet + alasan (ambang
butuhPerhatianAlur + diam >7 hari), filter
tahun/jenis/PK/tahap/macet/cari, paginasi.
Scope: PK caseload sendiri, Kasi/Kasubsi
seksinya, Kepala/Admin TU seluruh Bapas.
Web tabel navy-emas terang/gelap responsive,
pipeline ketuk menyaring; mobile pipeline +
chip filter + kartu gaya aplikasi. Test
tools/test-v383.mjs. APP_VERSION v3.83.
Arahan 21:44 WIB: auto update dari interaksi
action user terintegrasi prosesnya, status
turunan aktivitas, segarkan berkala tanpa muat
ulang — web interval 30 detik (filter + posisi
gulir dipertahankan, berhenti saat menu
ditinggalkan/tab disembunyikan), mobile interval
30 detik diam-diam selama layar terbuka, cap
diperbarui_pada dari server tampil.
Arahan 21:45 WIB: peran selain PK jelas awal
sampai akhir (Registrasi, Kasubsi, Kasi, Kepala,
anev, Operator TPP) siapa bertanggung jawab
tahap sekarang dan berikutnya per baris +
rantai peran; surat keluar jangan lupa: tahap
nomor surat keluar Operator Persuratan sesudah
Sidang TPP sebelum Srikandi, status + nomor
dari buku/permintaan tertaut Litmas.

## Definisi v3.84
SEO landing ELBAR naikkan rating (Fayhsa 27 Des 2026
08:41 WIB): canonical https://elbar.my.id/, meta robots
index-follow, Open Graph + Twitter card berlogo ELBAR,
favicon tertaut, data terstruktur GovernmentOrganization
(alamat/telepon/pos-el/jam layanan/8 kecamatan/sameAs
sosial resmi), noscript berisi ringkasan + kontak untuk
perayap tanpa JavaScript. Server: /robots.txt host publik
Allow + Sitemap (API dilarang), host petugas Disallow
semua; /sitemap.xml host publik satu URL resmi, host lain
404; kedua jalur masuk allowlist Host publik v3.56
(sebelumnya robots/sitemap jatuh ke redirect petugas).
Isi CMS, tampilan, menu Login Petugas, statistik agregat
tidak berubah. Test tools/test-v384.mjs. APP_VERSION v3.84.

## Definisi v3.85 — Modul status + kalender satu sumber

Matt Pocock nomor 2 tahap 1 bertahap (Fayhsa 27 Des
2026 12:33 WIB "Kerjain aja", sesudah audit
improve-codebase-architecture + disiplin Superpowers
ringan ADR 0014): modul dalam murni
`lib/status-kalender.js` tanpa dependensi menjadi satu
sumber label/partisi keaktifan (aktif > pernah/bebas
murni Berakhir > jalur Belum Aktif > Litmas Saja),
daftar program pasca/ajudikasi/pembimbingan/jalur,
kode noreg pembimbingan, episode pembimbingan murni
(fakta B1 Diversi dari server), tahap dari program,
dan kalender kerja (validasi ISO ketat, hari kerja,
tambah/sisa hari kerja, geser wajib lapor maju,
pengingat H-7 dimajukan, hari kerja berikutnya).
Server require modul itu; browser menerima berkas
yang sama lewat /hari-libur-skb.js bersama daftar
libur SKB JSON (cap aset index dari isi modul + JSON,
sebelumnya cap 0), pembungkus app.js mempertahankan
'' untuk tanggal tidak sah; Mona memakai kalender
modul dengan tahun tercatat wajib. Predikat SQL
status tetap di server (index/DB) membaca konstanta
+ partisi modul di empat jalur (klienKeaktifan,
lengkapiPartisi, tambahKeaktifan per baris + massal).
Aturan status/deadline/data/skema/tampilan tidak
berubah. Spec/plan/review/closeout
docs/paket/v3.85-modul-status-kalender.md. Test
tools/test-v385.mjs. APP_VERSION v3.85.

## Definisi v3.86 — Assign Layanan lampiran pertama tahap 1

Keputusan Fayhsa 27 Des 2026 17.37 WIB "Tidak bisa
simpan sampai lengkap" atas konsep Assign Layanan
lampiran pertama 26 Des 2026: Assign Layanan tidak
dapat disimpan/ditugaskan sampai lampiran wajib
kelompok layanannya lengkap, tanpa antrean registrasi
setengah jadi dari Assign Layanan. Matriks murni
`lib/assign-layanan-lampiran.js` (Litmas Anak surat
permintaan APH/pengadilan; Litmas Pasca surat usulan
Lapas/Rutan/LPKA; Pembimbingan SK reintegrasi/
penetapan; Pendampingan surat permintaan; Kerja
Sosial + Pengawasan putusan/penetapan hakim; After
Care SK Kepala Bapas). Unggahan baru wajib jenis
layanan, server mencatat `dokumen.kelompok_lampiran`
(migrasi idempoten nullable); gerbang server assign +
wizard-atomik menolak lampiran kurang/kelompok lain
menyebut lampiran yang kurang sebelum episode/
Litmas/tugas/antrean ditulis. Dokumen generik
pra-v3.86 belum tertaut diterima sekali (transisi);
historis tertaut tidak dikunci mundur. Ubah assign
berpindah kelompok wajib lampiran kelompok baru.
Klien/penjamin baru tetap tersimpan per tab (v3.01),
lama+lama tetap atomik. UI wizard lampiran berlabel
kelompok tepat sesudah jenis layanan sebelum field
perkara/program; field surat/tahapan/perkara disaring
per kelompok dan yang tersembunyi tidak dikirim;
2/3 tetap manual surat Lapas; penjamin Pembimbingan
mengikuti penjamin aktif Litmas; clue v3.03 utuh.
Gerbang menu Pengawasan tersendiri paket berikut.
Spec/plan/review/closeout
docs/paket/v3.86-assign-layanan-lampiran-pertama.md.
Test tools/test-v386.mjs. APP_VERSION v3.86.

## Definisi v3.87 — Landing panel kecamatan, toggle tema, dedupe

Arahan Fayhsa 27 Des 2026 17.43-17.44 WIB: panel peta
landing yang memuat daftar layanan dan baris kontak
telepon/WhatsApp/jam layanan — baris kontak itu
dihilangkan, panel hanya info klien per kecamatan dan
rapi; tombol tema di luar menu menjadi toggle
gelap/terang; info landing jangan dobel di tiap
bagian. Rincian kelurahan yang semula diminta
dibatalkan Fayhsa 27 Des 2026 18.06 WIB ("Batalkan
rincian kelurahan, cukup kecamatan") demi keamanan
angka kecil, jadi API publik tidak menambah agregat/
rincian kelurahan sama sekali: peta.kecamatan[] hanya
nama + aktif_bimbingan agregat Aktif Bimbingan
(lib/landing-v350.js, partisi satu sumber) hanya bila
saklar statistik Admin TU menyala; saklar mati angka
tidak dihitung/dikirim. Tanpa nama/alamat/nomor klien.
Panel peta tanpa daftar layanan/kontak, tour + jeda
interaksi existing tetap. Toggle tema di luar daftar
menu selalu terlihat desktop+HP, aria-pressed, bawaan
terang light and clear, pilihan tersimpan per
perangkat; Login Petugas tetap butir ujung menu.
Sapuan dedupe: hero/profil/footer tidak mengulang
layanan/kontak/wilayah/motto, kontak hanya Hubungi
Kami, layanan hanya Layanan. CMS, pejabat, berita,
mitra, statistik keberhasilan/sektor, Pantau Litmas
segera hadir, SEO v3.84 tidak berubah.
Spec/plan/review/closeout
docs/paket/v3.87-landing-peta-kelurahan-tema.md.
Test tools/test-v387.mjs. APP_VERSION v3.87.

## Definisi v3.88 — Pembimbingan Latihan Kerja Anak

Case Fayhsa 28 Des 2026: anak putusan PN penjara LPKA
selesai bebas murni + pidana pengganti denda
Pelatihan Kerja 4 bulan di Bapas Kelas I Jakarta
Barat (UU SPPA 71(1)c/71(3)/78, 3 bulan–1 tahun);
keputusan Fayhsa lama latihan dihitung sejak
diregistrasikan di Bapas. Layanan Pasca-Ajudikasi
"Pembimbingan Latihan Kerja Anak" program
LATIHAN_KERJA khusus klien Anak (Dewasa ditolak
server 400), kelompok lampiran wajib baru
latihan_kerja_anak (putusan pengadilan pidana
pelatihan kerja) di lib/assign-layanan-lampiran.js
dengan gerbang v3.86 utuh (tanpa lampiran benar
tidak bisa simpan, nol episode/tugas; Ubah Assign
berpindah ke/dari kelompok ini ikut gerbang).
Field assign wizard + validasi server: nomor/
tanggal putusan, pengadilan, pasal, lama bulan
bilangan 3–12, tempat pelaksanaan bawaan nama
instansi config (bisa mitra/BLK), bidang
keterampilan, tanggal registrasi/mulai bawaan hari
assign bisa dikoreksi Registrasi, tanggal selesai
turunan server mulai + lama bulan kalender tampil
UI. Nomor/tanggal putusan + pasal kolom perkara
existing, dasar hukum registrasi Putusan Hakim,
lama/tempat/bidang/pengadilan kolom episode baru
nullable idempoten; penjamin pola existing,
penunjukan PK Assign Layanan, tugas PK lahir.
Status turunan satu sumber lib/status-kalender.js
(LATIHAN_KERJA program pasca + pembimbingan):
selama masa latihan belum berakhir Aktif Bimbingan
label "Aktif Bimbingan — Latihan Kerja" Profil/
Daftar/Beranda/Mona, tidak tertelan Bebas Murni/
Berakhir walau tanpa SK reintegrasi; H-7
pengakhiran pola pembimbingan lain; sesudah
tanggal selesai + pengakhiran satu pintu Berakhir
— Arsip (terlambat tetap bisa dicatat). Sesi/
absensi/progres/tidak hadir/evaluasi akhir catatan
jenis baru minimal di catatan_bimbingan
(jenis/kehadiran/kedudukan, migrasi idempoten),
dicatat Profil tab Jadwal & Bimbingan terpisah
rantai wajib lapor; tanpa menu baru, tanpa Sidang
TPP. Tugas latihan bisa dipilih PK di picker Surat
Perintah (jenis generik Lainnya PK.07.03). Mona
hitungan/label partisi satu sumber, hak akses
tidak berubah. Spec/plan/review/closeout
docs/paket/v3.88-pembimbingan-latihan-kerja-anak.md.
Test tools/test-v388.mjs. APP_VERSION v3.88.
Belum push/live saat definisi ini ditulis.

## Definisi v3.89 — Sesi idle web 4 jam

Keputusan Fayhsa 28 Des 2026: sesi idle Monalisa web
diperpanjang 30 menit menjadi 4 jam (aktivitas
memperpanjang, cookie mutlak tetap 12 jam, logout/cache/
hak akses/mobile tidak berubah). Dokumen paket
docs/paket/v3.89-sesi-idle-4-jam.md. Test
tools/test-v389.mjs. APP_VERSION v3.89.

## Definisi v3.90 — Pintu Ubah Data semua klien

Kata Fayhsa 28 Des 2026 20:34 WIB. Menu Registrasi hanya
baris antrean wizard; klien lama impor tanpa baris
registrasi tidak muncul/dicari. Panel Ubah Data Klien di
menu Registrasi mencari nama/no register/no register lama
ke semua klien (lama/historis/Berakhir, kecuali arsip
salah input) server-side berpaginasi
(GET /api/registrasi/cari-klien-ubah), hanya Bagian
Registrasi (requireRegistrasi; PK/Kepala/Kasi/Kasubsi lain
ditolak), scope seksi Kasubsi mengikuti antrean existing.
Klik hasil membuka wizard mode Ubah Data per klien tanpa
membuat baris registrasi/episode/tugas; tanpa registrasi
tab Assign tanpa penyerahan berkas, Ubah Assign existing
+ gerbang lampiran v3.86 utuh. Dokumen paket
docs/paket/v3.90-ubah-data-semua-klien.md. Test
tools/test-v390.mjs. APP_VERSION v3.90.

Gabungan 28 Des 2026 20:51-20:53 WIB ("Beresin sekalian
ya"): scope kategori satu sumber kategoriScopeUser
ditegakkan semua jalur tulis Ubah Data/registrasi
(identitas/perkara/penjamin/assign/ubah assign/dokumen
usulan/penyerahan/lewati penjamin/selesaikan/batalkan/
ganti klien/registrasi/klien baru/wizard atomik/Litmas/
revisi/kedudukan/alih PK/pelimpahan) + baca antrean
registrasi/daftar tugas; BKA Anak/BKD Dewasa termasuk
peran tambahan, Admin TU + Operator fungsi semua
kategori, luar seksi 403 data utuh. Pekerjaan terakhir
klien + nomor HP penjamin metode Perbarui Nomor HP:
riwayat_pekerjaan_klien + riwayat_no_hp_penjamin
migrasi idempoten seed Data awal, aktif nilai sekarang,
pencatat+waktu, sama tidak dobel, HP kanonis 62, hak PK
penanggung jawab caseload + Bagian Registrasi scope
kategori Aktif Bimbingan, Ubah Data ikut riwayat.
Test v390 88/88 (termasuk review penutup: finalisasi campuran, perbaikan arah seksi lain, ganti klien dokumen dasar hukum, ikat finalisasi klien baru). Belum push.

## Definisi v3.91 — pilihan penyedia WhatsApp + tab Admin API

Fayhsa 28 Des 2026 21:34 WIB: Admin API Komunikasi pilihan
Fonnte (bawaan) vs Gateway Sendiri, API gateway dibuat
(POST /send existing + GET /api/status-koneksi kunci API),
tab Admin API desktop tulisan dirapikan terbaca terang+gelap
aktif navy teks putih. Kunci gateway server-side tersamar,
gagal jujur tanpa fallback diam-diam. Dokumen
docs/paket/v3.91-penyedia-whatsapp-gateway.md, test
tools/test-v391.mjs. Belum push (di atas v3.90).

## Definisi v3.92 — scope kategori lanjutan

Perbaikan review penutup sesudah v3.90+v3.91 live,
dijadikan paket atas kata Fayhsa 28 Des 2026 22:01 WIB:
scope kategori gabungan hak PK ber-peran tambahan,
sidang/finalisasi/absensi/Data Perlu Perbaikan/Mona,
fail-closed seksi tidak sah, Operator TPP semua alur.


## Definisi v3.93 — Assign Layanan unggah dulu tanpa dobel

Fayhsa 28 Des 2026 22:45-22:49 WIB: judul Assign Layanan
sesuai jenis layanan; sebelum semua inputan unggah lampiran
dulu dibaca isinya, judul sesuai usulan, field mengikuti
alur usulan; data klien/penjamin sudah diisi tidak diisi
lagi; jangan ada dobel isian atau yang mirip. Deteksi
kelompok/jenis dari isi surat aturan pola lokal, tidak yakin
menampilkan pilihan, koreksi manual tetap bisa, gerbang
lampiran v3.86 utuh. Audit field: lama pidana digabung
vonis, satu nomor/tanggal surat masuk untuk permintaan/
pelimpahan/dasar hukum/SK After Care, jenis penyerahan
turunan jenis layanan, ringkasan klien/penjamin baca-saja.
Tambahan 22:57 WIB: lampiran lebih dari satu, satu usulan
dokumen terpisah surat usulan utama + lampiran pendukung
(SK + daftar nama, surat permintaan + putusan), maks 5
berkas tiap maks 10 MB, peran dipilih petugas, daftar
berlabel peran + ukuran + hapus, bacaan gabungan utama
dulu pendukung melengkapi clue, gerbang wajib surat utama
kelompok benar pendukung tidak menggantikan, tertaut
episode sama atomik, peran tersimpan
dokumen.peran_lampiran. Test v3.93 59/59.
Dokumen docs/paket/v3.93-judul-assign-layanan.md, test
tools/test-v393.mjs 46/46. Belum push.

## v3.94 — satu Assign Layanan bisa lebih dari satu pasal

Fayhsa 28 Des 2026 23:05 WIB; contoh wajib 23:06 WIB
narkotika + pencucian uang (TPPU) beda UU satu usulan
Litmas. Daftar pasal jo. Assign + Ubah Assign
(tambah/hapus maks 10, autocomplete referensi per
pasal), pasal pertama utama untuk kategori turunan +
teks kompatibilitas lama (dinyatakan hint UI), simpan
JSON daftar_pasal_json episode + cermin Litmas/
Pendampingan (migrasi idempoten + schema fresh), data
lama satu pasal utuh, tampil gabungan jo. tanpa dobel
Profil/Monitoring/Sidang TPP/asesmen, kategori tiap
pasal tidak tertelan. Clue surat rantai jo. beda UU
mengisi daftar tanpa menimpa isian petugas; clue
pendukung melengkapi daftar utama. Anti-dobel +
gerbang lampiran v3.93 utuh. Lib murni
lib/pasal-majemuk-v394.js. Test v3.94 35/35, dokumen
docs/paket/v3.94-pasal-majemuk.md. Belum push.

## v3.95 — registrasi anak data belum lengkap

Fayhsa 29 Des 2026 00:53 WIB: usulan anak kepolisian
data klien/penjamin belum lengkap menghambat registrasi,
register minta data ke PK padahal harusnya ke kepolisian
pemohon. Anak simpan data minimal (nama + kategori +
surat usulan wajib lampiran gerbang v3.86 utuh + pemohon
+ pasal/dugaan ditegakkan server khusus Anak), field
lain tidak menghalangi simpan/assign/penunjukan PK/
pekerjaan PK, penanda "Data Belum Lengkap — dilengkapi
Bagian Registrasi dari pemohon (kepolisian)" turunan
murni 10 field wajib-lengkap (klien nama/tgl lahir/
jenis kelamin/alamat/kelurahan-kecamatan/pasal-dugaan,
penjamin aktif nama/hubungan/no HP/alamat; lib
lib/data-anak-belum-lengkap-v395.js, tanpa kolom status
manual), jenis kelamin anak belum diketahui kosong
jujur, penjamin anak boleh dilewati/nama saja. Daftar
kelengkapan panel menu Registrasi scope seksi Anak/
Kepala/Admin TU/Operator Registrasi (Dewasa + PK biasa
403) + badge Monitoring penanggung jawab Bagian
Registrasi bukan PK. Gerbang belakang server anev
LAYAK + daftar Sidang TPP web/mobile ditolak menyebut
kurangnya + arahan Ubah Data, PERLU_PERBAIKAN tetap
boleh, Dewasa tidak berubah. Melengkapi Ubah Data v3.90
existing. Test v3.95 52/52, dokumen
docs/paket/v3.95-registrasi-anak-belum-lengkap.md.
Belum push.

## v3.96 — success screen pilihan Fayhsa

Fayhsa 29 Des 2026 01:26 WIB memilih B/C/D/E dari
preview success screen video Choma Dhova Dev: B ring
burst kalem Litmas selesai finalisasi Srikandi, C
toast tenang wajib lapor tercatat, D kartu tiket
Surat Perintah terbit nomor + Unduh PDF, E lembar
aksi berikut sesudah upload bukti/dokumen. A order
tracker tidak dipilih, tidak dipasang. Navy-emas logo
asli, ringan, bisa ditutup, tidak menghalangi, gerak
dikurangi dihormati, web + mobile. Hanya sesudah
server membuktikan berhasil; gagal/antre offline
tetap galat/kabar existing; Ambil Nomor Saja tetap
toast tanpa PDF. Test v3.96 28/28, dokumen
docs/paket/v3.96-success-screen.md. Belum push.

## v3.97 — satu tombol selesai + tenggat hanya Litmas + tugas otomatis

Screenshot Fayhsa 29 Des 2026 06:51 WIB dua tombol
selesai mirip dobel + tenggat terbaca 01/08/2027;
keputusan 06:54 WIB tenggat hanya Litmas, layanan
lain ikut jadwal layanannya; tambahan 06:55 WIB
jenis + deskripsi otomatis di Tugas Saya. Kaki
wizard satu tombol emas adaptif belum/sudah assign
(tunda-simpan sekali jalan), tombol navy badan
dihapus, Assign saja ghost tetap, mode Ubah Klien
satu tombol simpan. Register cukup pilih PK: input
Jenis/Deskripsi tugas dihapus, server membuat jenis
mengikuti layanan + deskripsi ringkas tampil Tugas
Saya web+mobile, catatan khusus PK pemilik sendiri
(catatan_pk). Tenggat Litmas Anak 3/Dewasa 7 hari
kerja dari diterima; Pembimbingan ekspirasi + wajib
lapor, Pengawasan periode + laporan, Pendampingan
jadwal pemeriksaan/sidang, Latihan Kerja masa
putusan, Kerja Sosial/After Care masa program —
ringkasan baca-saja, tanpa +7. Deadline generik
lama non-Litmas tidak tampil resmi Tugas Saya/
Monitoring/Mona/mobile/pengingat. Test v3.97 56/56,
dokumen docs/paket/v3.97-satu-tombol-selesai-wizard.md.
Belum push.

## v3.98 — kartu lampiran + ubah tahap registrasi

Screenshot Fayhsa 29 Des 2026 07:46 WIB nama berkas
vertikal bertumpuk select; kartu grid ellipsis +
tooltip, HP select baris sendiri, wizard+Ubah Assign
satu komponen, Profil berlabel. Tombol Ubah Data
Klien/Penjamin di ringkasan Assign, draft/lampiran/
PK utuh, simpan lalu kembali Assign, klien lama+baru
sama, scope kategori tetap. Test v3.98 18/18,
dokumen docs/paket/v3.98-kartu-lampiran-ubah-registrasi.md.
Lokal belum push.

## v3.99 — hapus teks cap sidik jari

Fayhsa 29 Des 2026 07:49 WIB: teks "Tidak cap
sidik jari (sesuai standar)." dihilangkan. Info
sidik jari/foto penyerahan wizard hanya tampil
bila wajib (putusan/SK PB/pelimpahan); tidak
wajib kosong + elemen disembunyikan. Sapu teks
sejenis: hanya satu kemunculan UI. Test v3.99
7/7, dokumen
docs/paket/v3.99-hapus-teks-cap-sidik-jari.md.
Lokal belum push.

## v4.00 — dua surat tugas Litmas bukan limpahan

Fayhsa 29 Des 2026 08:27 WIB. Keperluan Surat
Perintah Litmas Kunjungan Klien + Kunjungan
Penjamin nomor/tanggal sendiri terbit terpisah;
limpahan satu penjamin, kunjungan klien ditolak
server; penanda data existing, ambigu PK koreksi.
Kolom keperluan_sprint, idempoten per keperluan.
Bukti Tugas Saya terpisah, limpahan foto
penjamin wajib. Web + mobile. Test v4.00 29/29,
dokumen docs/paket/v4.00-dua-surat-tugas-litmas.md.
Lokal belum push.

## v4.01 — modal bukti ringkas + perencanaan view saja

Fayhsa 29 Des 2026 08:32 WIB. Modal Unggah Bukti
judul singkat, label pendek konsisten, grid
sejajar, bantuan satu baris, HP satu kolom,
koordinat manual terlipat. Perencanaan & Surat
Perintah sudah diisi + bernomor tampil view saja
web+mobile, server tolak ubah 409, sama persis
idempoten, keperluan belum bernomor tetap bisa.
Test v4.01 22/22, dokumen
docs/paket/v4.01-modal-bukti-perencanaan-view.md.
Lokal belum push.

## v4.03 — perencanaan otomatis registrasi + checkpoint per layanan

Fayhsa 29 Des 2026 08:56 WIB. Perencanaan &
Surat Perintah dari tugas hanya Keperluan +
Tanggal Pelaksanaan; isi lain otomatis dari
registrasi server-side, ringkasan baca-saja,
field manual hilang web+mobile, Ambil Nomor
Saja tetap manual, view-only bernomor tetap.
Checkpoint per layanan: Litmas berhenti
Terkirim Srikandi, Pembimbingan wajib lapor +
pengakhiran, lain sesuai layanan. Test v4.03
23/23, dokumen
docs/paket/v4.03-perencanaan-otomatis-registrasi.md.
Lokal belum push.

v4.04 Tugas Saya jangka pendek + menu Klien Bimbingan caseload Pembimbingan, wajib lapor jatuh tempo tetap Tugas Saya. Test v4.04 15/15, dokumen docs/paket/v4.04-tugas-saya-jangka-pendek-klien-bimbingan.md. Lokal belum push.

v4.05 standar UI Monalisa (skill monalisa_ui_standard + docs/standar-ui-monalisa.md, referensi GOV.UK/Carbon/Stripe diadaptasi) + Detail Tugas kepala ringkas, timeline checkpoint vertikal, aksi kaki sticky. Test v4.05 32/32, dokumen docs/paket/v4.05-standar-ui-detail-tugas.md. Lokal belum push.

v4.06 Surat Perintah yang sudah dibuat tidak dibuat lagi: bernomor = Lihat + Unduh PDF view saja di Tugas Saya/Buku/mobile, server idempoten keras satu nomor per tugas+keperluan + indeks unik parsial. Test v4.06 18/18, dokumen docs/paket/v4.06-surat-perintah-tidak-dibuat-lagi.md. Lokal belum push.

## v4.07 — Tabel Tugas Saya rapi (29 Des 2026)

Screenshot Fayhsa 09:15 WIB. Detail: docs/paket/v4.07-tabel-tugas-saya-rapi.md. Test 15/15, lokal belum push antre sesudah v4.06.

## v4.08 — Tombol Aksi kipas ke kiri (29 Des 2026)

Preview tiga gaya, Fayhsa memilih B kipas ke kiri +
ukuran menyesuaikan tabel. Detail:
docs/paket/v4.08-tombol-aksi-kipas-kiri.md.
Test 14/14, lokal belum push.

## v4.09 — Bukti Detail Tugas rapi (29 Des 2026)

Fayhsa 09:25 WIB: bagian Bukti Detail Tugas penuh kalimat
panjang, tanggal mentah, koordinat mentah, perihal
Srikandi dobel. Koreksi: baris Surat Srikandi maksudnya
Laporan Final Srikandi di-upload PK — label itu, nomor
terbaca + tanggal upload + Unduh, barcode catatan kecil,
tidak tertukar Surat Tugas Srikandi awal. Kepala status
ringkas, chip keperluan, checklist timeline label pendek
+ tanggal Indonesia + badge, detail teknis terlipat,
server terstruktur tanggal/meta/detail. Detail:
docs/paket/v4.09-bukti-detail-tugas-rapi.md.
Test 17/17, lokal belum push.

## v4.12 — Checkpoint Detail Tugas Litmas benar (29 Des 2026)

Screenshot Fayhsa 09:43 WIB: Litmas PB checkpoint terbaca
Pembimbingan (Wajib Lapor/Pengakhiran), Assign tanpa
tanggal, tahap Litmas hilang. Sebab program PB kedudukan
mengalahkan jenis Litmas. Klasifikasi satu sumber +
konteks eksplisit semua permukaan, Assign & Penunjukan PK
satu checkpoint, Anev belum diterima = berikut Menunggu
Anev. Detail: docs/paket/v4.12-checkpoint-detail-tugas-litmas.md.
Test 33/33, lokal belum push antre sesudah v4.11.
- v4.13 lokal 29 Des 2026: Surat Perintah di sistem, Draft/KONSEP Google dihapus kipas+permukaan, penunjukan tanpa backend Google, WA/email link Monalisa tanpa lampiran draft. Belum push.

## v4.14 — Dua surat + dua upload Srikandi (29 Des 2026)

Screenshot Fayhsa 10:11 WIB: Litmas bukan limpahan
surat tugas baru satu, harusnya dua, upload Srikandi
juga dua. Kipas per keperluan Buat/Lihat, modal
Perencanaan status dua keperluan, modal bukti dua
field, server jenis per keperluan idempoten, checklist
dua baris. Tambahan 10:13–10:15 WIB: checklist Nomor
surat keluar operator umum dulu baru Laporan final
Srikandi; antrean otomatis sesudah keputusan, nomor +
tanggal dari Buku Surat Keluar existing, PK tidak isi
manual, gerbang final 409. Detail:
docs/paket/v4.14-dua-surat-srikandi.md. Lokal belum push.

- v4.18 bukti dua tahap klien/penjamin (Fayhsa 29 Des 2026 10:38 WIB): lihat docs/paket/v4.18-bukti-dua-tahap.md.

## v4.42 — Kartu Registrasi + Data Anak bawah (29 Des 2026)

Screenshot Fayhsa 20:13 WIB kartu tahap semua 0 (antrean cakupan hanya baris terminal) + Data Anak Belum Lengkap (200) tanpa paginasi/pencarian di atas. Diagnosis: kartu hanya registrasi aktif per tahap cakupan, VERIFIKASI lama belum masuk Diterima, angka awal placeholder 0. Perbaikan hitungan/keterangan, panel anak pindah paling bawah sesudah daftar registrasi, tabel + pencarian + paginasi server. Test v4.42 14/14. Lokal belum push.

## v4.43 — Panel Data Anak tanpa paragraf penjelasan (29 Des 2026)

Fayhsa 20:22 WIB: teks penjelasan "Data Belum Lengkap — dilengkapi Bagian Registrasi dari pemohon (kepolisian). Fokus registrasi 2027 ke depan; ... anev Layak + pendaftaran Sidang TPP registrasi 2027+ menunggu lengkap." dihilangkan saja. Paragraf itu dihapus dari panel Data Anak Belum Lengkap; tidak ada teks sama persis di tempat lain (label/badge/notice Ubah Data + wizard tetap, bukan teks yang sama). Panel tinggal judul + pencarian/paginasi/tabel v4.42 paling bawah sesudah daftar registrasi. Aturan di baliknya (kelengkapan, penanggung jawab Bagian Registrasi, fokus 2027, gerbang anev Layak + Sidang TPP) tidak diubah. Test tools/test-v443.mjs. Lokal belum push.

## v4.44 — Tabel Registrasi rapi + kartu statistik sesuai isi (29 Des 2026)

Screenshot Fayhsa 20:24 WIB tabel Filter Registrasi tulisan belum rapi: kolom Klien sempit nama+layanan+penjamin numpuk, kepala PETUGAS PENEF kepotong, No Registrasi mepet Jenis Masuk, tombol Ubah Data/Lihat oval bertumpuk. Sebab: table-layout fixed tanpa lebar kolom, 9 kolom sama rata. Perbaikan colgroup seimbang (No 4/Tgl 9/Klien 23/NoReg 13/Jenis 10/Tahap 11/PK 10/Petugas 9/Aksi 11), kepala wrap utuh, nama + meta layanan/penjamin baris kecil terpisah, nomor register nowrap tabular, aksi flex sejajar nowrap; HP kartu v4.32 tetap. Fayhsa 20:26 WIB kartu statistik disesuaikan isi registrasi: kartu dinamis dari meta dasar scope yang sama dengan tabel — Total selalu tampil, status (Berjalan/Selesai/Ditolak/Dibatalkan), kategori (Dewasa/Anak/Tanpa), dan Belum Ada PK hanya tampil bila ada isinya, tahap berjalan jadi chip hanya tahap berisi; klik menyaring tabel klik lagi melepas; lib/registrasi-filter-v439 meta menambah kategori/penjamin/belum_pk (belum PK hanya registrasi berjalan). Test tools/test-v444.mjs 24/24. Lokal belum push.

## v4.45 — Mandatori registrasi Dewasa (29 Des 2026)

Daftar Fayhsa 20:35 WIB: klien Dewasa wajib nama lengkap, NIK 16 digit, tempat + tanggal lahir (umur otomatis), jenis kelamin, kewarganegaraan, agama, pekerjaan terakhir, pendidikan terakhir, minat dan bakat, kategori mengikuti umur, residivis tanda R, kelurahan (kecamatan/kota/provinsi otomatis), alamat jalan. Penjamin Dewasa wajib nama, hubungan, agama, tempat + tanggal lahir (umur otomatis), pendidikan, pekerjaan, alamat jalan, kelurahan (kecamatan otomatis), No HP format benar, No KTP 16 digit. Satu sumber lib/mandatori-dewasa-v445.js; gerbang server registrasi klien baru non-historis + Ubah Data hasil gabungan + penjamin baru/ubah identitas, pesan menyebut field kurang (wajib_kurang), tampilan tanda * + validasi sebelum kirim, jenis kelamin Dewasa tidak dikarang L. Anak tetap v3.95/v4.40; data lama/historis/impor tidak dikunci retroaktif untuk dibuka, ubah status penjamin saja tidak digerbang. Test tools/test-v445.mjs. Lokal belum push.

## v4.46 — Label dokumen Assign dinamis + Tanggal Registrasi (29 Des 2026)

Fayhsa 20:41-20:44 WIB: (1) field gabungan Assign Layanan/wizard "Nomor surat masuk / SK / putusan" + tanggalnya menjadi label dinamis per jenis terpilih — Litmas Nomor/Tanggal Surat Masuk; Pembimbingan pasca-ajudikasi Dewasa Nomor/Tanggal SK; bimbingan Anak pasca-ajudikasi (termasuk Latihan Kerja Anak) Nomor/Tanggal Putusan; Pendampingan Nomor/Tanggal Surat Permintaan Pendampingan; Kerja Sosial/Pengawasan Nomor/Tanggal Putusan; After Care Nomor/Tanggal SK Kepala Bapas; pelimpahan antar-Bapas Nomor/Tanggal Surat Pelimpahan. Satu sumber lib/label-dokumen-assign-v446.js, cermin app.js (mode Ubah label dari layanan terakhir/jenis penyerahan tersimpan). (2) Chip pembaca dokumen (dasar_hukum_nomor/tanggal, no/tgl surat permintaan, target wNoSuratMasuk/wTglSuratMasuk) berlabel mengikuti jenis terpilih di wizard + Ubah Assign + toast Pakai; label bawaan lib Nomor/Tanggal SK dan Nomor/Tanggal Surat Masuk; klik-Pakai tetap ke field benar, bacaan tidak menimpa isian tanpa klik. (3) Lokasi Serah Terima dihilangkan dari form (select + notice Pos Bapas + kiriman payload wizard/atomik/klien); kolom klien.lokasi_serah_terima + validasi server tetap, data lama terbaca dan tidak tertimpa karena form tidak mengirimnya. (4) Tulisan info sidik jari/foto v3.99 dihilangkan seluruhnya dari form; aturan turunan wajib sidik jari server tetap. (5) "Tanggal mulai layanan / pembimbingan" dan "Tanggal registrasi / mulai latihan kerja" menjadi Tanggal Registrasi (wizard semua jenis, Ubah Assign, label chip lib tgl_mulai_layanan). Nilai tersimpan (no_surat_masuk/tgl_surat_masuk/dasar hukum/tgl_mulai) tidak berubah. Test tools/test-v446.mjs 36/36; kunci versi test v4.00-v4.45 naik ke v4.46, assertion label lama v3.99 disesuaikan. Lokal belum push.

## v4.47 — Logo login tema terang navy (29 Des 2026)

Fayhsa 20:57 WIB: logo Monalisa di form login kalau tema terang warnanya jadi navy. Logo asli putih (logo-mark-putih.svg) di kartu login/ganti password diberi filter navy token --navy (#0B1F3A) khusus html[data-tema="terang"] .auth-v8 .kartu .logo-asli; tema gelap tetap putih seperti sekarang, logo sidebar/loading/cek sesi tidak disentuh, login lain tidak diubah. Test tools/test-v447.mjs. Lokal belum push.

## v4.48 — Paket 1 audit UI/UX: kontras + tipografi (29 Des 2026)

Audit keseluruhan unslop + UI/UX Pro Max v4.47, Fayhsa 21:23 WIB
memilih Paket 1. Tipografi permukaan kerja dikunci satu tangga
token --fs-12/13/15/17/20/26/34: 294 deklarasi font-size lama
(25+ ukuran, setengah piksel 11,5/12,5/13,5/14,5) dipetakan ke
tangga terdekat, relatif em/rem menjadi 13, inline JS kerja
20/22 menjadi --fs-20, dropdown 15/13. Pengecualian: login
.auth-v8, loading/cek sesi, dokumen/cetak A4 (.print-*/@media
print), tooltip+pin peta, inisial avatar, glif ikon — bukan
tipografi kerja, tidak disentuh. Kontras: --muted terang
#4F637D, --faint #52657F, --gold-text #7A5C00; gelap --muted
#A3B4CD, --faint #93A9C4, --gold-text #E7C65A; token status
*-text emerald/amber/red/sky/violet terang+gelap. Semua
dihitung WCAG AA >=4,5:1 terhadap permukaan terang
putih/surface/bg/pastel/pastel-2/gold-soft/status-soft dan
gelap bg/surface/surface-2/pastel/pastel-2/gold-soft/status-soft
(min terang 4,68:1, min gelap 4,80:1). Emas identitas --gold
#C9A227 tetap latar/garis/aksen; teks emas kecil (gold-text,
linklike, eyebrow Profil 360, nama Mona, hitungan tab referensi,
ikon tab Profil 360 aktif, label berikut lembar aksi) memakai
--gold-text. Placeholder kerja + hitungan tab opacity 1.
Login dikembalikan token lama di scope .auth-v8 dan cetak di
@media print supaya tidak berubah; logo v4.47 tetap.
Test tools/test-v448.mjs 39/39 (termasuk hitung rasio);
kunci versi test v4.00-v4.47 naik ke v4.48. Lokal belum push.

## v4.49 — Paket 2 audit UI/UX: badge tunggal per baris (29 Des 2026)

Audit keseluruhan unslop + UI/UX Pro Max v4.47 temuan 2:
253 badge + 109 chip, baris memuat kategori + status +
tahap + penanda sekaligus, terpadat Registrasi/Litmas/
Tugas Saya. Fayhsa memilih Paket 2 sesudah Paket 1 v4.48.
Perbaikan: badge pill hanya status utama baris/kartu
(tahap registrasi, progres Litmas, status tugas, status
anev di menu Anev, keaktifan klien) + peringatan tenggat
lewat/hari ini/mendesak. Keterangan lain jadi teks meta
kecil .meta-penanda (fs-12, semibold, warna token
*-text AA v4.48 terang+gelap, tanpa latar pill):
kategori Anak/Dewasa (kategoriBadge), risiko
(risikoBadge), residivis R + Aktif lagi, Bebas Murni,
Data Belum Lengkap, kelengkapan Litmas, Litmas historis,
anev di daftar Litmas (anevMetaHTML; detail tetap badge),
ad-hoc + label wajib lapor Tugas Saya, tenggat normal/
tanpa tenggat, hitungan Dewasa/Anak per filter, data
kurang anak (satu baris teks •), Klien lama, nama
sama/mirip, jenis pengawasan, keperluan/Nomor saja
persuratan, wajib ganti password/2FA, wajib/opsional
izin, Turunan jadwal Beranda, chip hitungan kepala
kartu/toolbar (Klien Bimbingan, Tugas Saya, Profil,
Referensi, Monitoring) dan detail-chip Detail Tugas.
Badge keaktifan dobel di sel nama Daftar Klien dihapus,
kolom Keaktifan satu-satunya. Informasi tidak ada yang
hilang; login + dokumen/cetak A4 tidak disentuh.
Test tools/test-v449.mjs; kunci versi test lama naik
ke v4.49. Lokal belum push.

## v4.50 — Paket 3 audit UI/UX: sentuh HP >=42px (29 Des 2026)

Audit keseluruhan unslop + UI/UX Pro Max v4.47 temuan 5:
target sentuh web HP 32-46px belum seragam (tombol kecil
32px, tombol utama/ghost 40px, tab/modal-tabs, pager,
kipas aksi 36-38px, tombol ikon Mona/toast/tema 28-40px),
standar >=42px. Fayhsa memilih Paket 3 sesudah Paket 2
v4.49. Perbaikan satu blok CSS akhir public/style.css
@media screen and (max-width:860px) scope
#appView/.modal/#toastRoot: tombol umum + btnlike, tab
semua varian + side-nav drawer, pager + filter toolbar,
item dropdown ss/dd/saran klien, kipas aksi (tombol +
lingkaran 42x42), lembar aksi, kaki modal, field
input/select/textarea, pilihan asesmen, label
centang/radio (kotak 22px), range, tombol ikon
tema/Mona/tutup toast 42x42, titik wizard area sentuh
diperluas ::after inset -8px, summary + role=button —
semua min-height 42px. Desktop tidak berubah (tombol
dasar tetap 40px, .sm 32px di luar media), login
.auth-v8 + cetak A4 tidak disentuh. APP_VERSION v4.50,
kunci versi test v4.00-v4.49 naik ke v4.50.
Test tools/test-v450.mjs. Lokal belum push.

## v4.52 — Paket 4 audit UI/UX: permukaan kerja datar (29 Des 2026)

Audit unslop + UI/UX Pro Max v4.47 temuan 3-4:
gradasi/glow di tabel/form/Admin dan kicker uppercase
18 tempat. Fayhsa memilih Paket 4 sesudah Paket 3
v4.50; nomor v4.51 sudah dipakai paket Alur Kasus
dari kanal lain, jadi paket ini v4.52. Satu blok CSS
akhir public/style.css: kepala tabel pastel solid,
kartu Admin/form/modal datar hairline tanpa bayangan,
tab aktif + bar laporan + balon chat/Mona navy solid,
backdrop modal tanpa blur, kartu perhatian gold-soft
solid. Kicker section-label/ringkas/Admin/Profil 360/
side-nav/kepala tabel/label kartu HP/lembar aksi jadi
sentence case letter-spacing .01em. Identitas
navy-emas tetap; login/Beranda/success screen/dokumen
A4 tidak disentuh. APP_VERSION v4.52, kunci versi
test v4.00-v4.50 naik ke v4.52 (test v4.51 paket
Alur Kasus tidak diubah isinya selain kunci versi).
Test tools/test-v452.mjs. Lokal belum push.

## v4.53 — Paket 5 audit UI/UX: hint satu kalimat + istilah tombol satu (29 Des 2026)

Audit unslop + UI/UX Pro Max v4.47 temuan 6 dan 8:
180 hint sebagian dua kalimat dan istilah tombol belum
satu (Simpan/Simpan Perubahan/Simpan perubahan,
Reset filter vs Reset pencarian, Lihat/Ubah/Detail
campur). Fayhsa memilih Paket 5 sesudah Paket 4 v4.52.

Hint: 78 hint dua kalimat lebih dipadatkan menjadi
satu kalimat di public/app.js (Assign/Registrasi,
wajib lapor, Admin AI/email/landing, Hak Akses,
Laporan definisi, Sidang TPP/pengawasan/pemanggilan,
asesmen, impor/perbaikan), makna wajib/peringatan
hukum dipertahankan (mis. pasal utama jo., tenggat
historis tidak dihitung ulang, wajib memastikan
alasan ketidakpatuhan PAS-05, gerbang data anak,
nomor surat keluar sebelum final Srikandi, token/API
key dijaga seperti kata sandi). Sisa titik di hint
hanya singkatan (mis./jo.) dan catatan dinamis data.

Istilah tombol satu pola permukaan kerja:
Simpan Perubahan hanya edit data tersimpan (termasuk
form edit program/penempatan/pelaksanaan/status/
transisi/user/referensi yang sebelumnya Simpan polos,
landing Simpan perubahan jadi Simpan Perubahan);
Simpan/Simpan <Objek> untuk data baru/umum (catatan
latihan jadi Simpan Catatan). Reset filter satu
istilah untuk reset saringan dan pencarian (panel
Data Anak, empty state). Batal keluar form tanpa
simpan (form monitoring + checklist pencabutan yang
sebelumnya Tutup), Tutup menutup detail/pratinjau/
langkah, Batalkan membatalkan nomor/registrasi
tercatat. Detail untuk rincian baris/modal
(Pendampingan, Registrasi), Lihat untuk dokumen/
halaman; tombol Cetak PDF di Buku Surat Perintah
yang sebenarnya membuka pratinjau menjadi Lihat
Surat Perintah, Unduh PDF untuk unduh berkas, Cetak
untuk cetak langsung. Pola huruf disamakan:
+ Tambah Pasal/Layanan Lain/Pemanggilan, Hapus/
Ganti/Unggah Foto, Hapus Gambar Manual, Hapus API
Key, Simpan Caption, Reset Password, ← Kembali,
Hapus tanpa emoji. Standar UI docs/standar-ui-
monalisa.md diperbarui (hint + istilah tombol).
Login .auth-v8 dan dokumen/cetak A4 tidak disentuh;
tidak ada perubahan server/logika/data.
APP_VERSION v4.53, kunci versi test v4.00-v4.52 naik
ke v4.53, test v4.42/v4.43 menyesuaikan istilah
Reset filter. Test tools/test-v453.mjs.
Lokal belum push.

## v4.54 — Tab aktif terbaca + kartu statistik bergradasi

Fayhsa 29 Des 2026 22:24-22:28 WIB: tab Admin API aktif
labelnya ada tetapi warna font tidak sesuai latar jadi
tidak terbaca dan pill memanjang; sempurnakan semua tab
tipe seperti itu, yang penting kelihatan jelas. Kartu
Pengawasan & Izin tanpa gradasi tidak keren, sempurnakan
disesuaikan tema terang dan gelap.
Sebab: blok datar v4.52 mengganti latar tab aktif jadi
navy/surface tanpa warna font (tab adaptif font navy di
atas navy, submenu Admin font putih di atas surface).
Perbaikan satu blok CSS akhir v4.54: semua tab adaptif/
tabs/ref/modal/Admin lebar mengikuti isi flex 0 1 auto,
label+ikon aktif putih di atas navy (tema gelap biru
#1E4A75) kontras AA dihitung test, ikon emas, hitungan
emas-navy, hover pastel. Kartu statistik/ringkasan .stat
+ attention-card gradasi halus putih-pastel-gold-soft
terang dan surface-pastel-emas gelap tema gelap, teks
ink/muted kontras; tabel/form tetap datar hairline
v4.52, login + cetak A4 tidak disentuh (cetak stat
putih). APP_VERSION v4.54, kunci versi test v4.00-v4.53
naik ke v4.54, test v4.52 bloknya dibatasi sebelum
v4.54. Test tools/test-v454.mjs. Lokal belum push.
