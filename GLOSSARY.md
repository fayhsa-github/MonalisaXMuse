# GLOSSARY.md — Istilah Monalisa

Glosarium ringkas bahasa domain Monalisa (Bapas Kelas I Jakarta
Barat). Tujuannya satu: istilah yang sama berarti sama di semua
menu, hitungan, laporan, dan percakapan — tidak ditafsirkan
beda-beda oleh orang atau agen berikutnya.

- Sumber aturan lengkap: `AGENTS.md` (aturan hidup).
- Alasan + riwayat keputusan: `docs/adr/` dan
  `AGENTS-arsip-riwayat.md`.
- Bila glosarium ini berbeda dari `AGENTS.md`, yang berlaku
  `AGENTS.md`; glosariumnya yang diperbaiki.
- Terakhir disusun: 27 Desember 2026, dari `AGENTS.md` v3.84.

## Sistem & batasnya

- **Monalisa** — Monitoring Evaluasi Kinerja Pelayanan Publik
  Bapas Jakarta Barat. Sistem terpadu dua alur: (A) Litmas
  sampai terkirim Srikandi, (B) klien aktif pembimbingan
  sampai pengakhiran. Upload hasil Srikandi adalah jembatan
  (A)→(B), bukan penutup Litmas.
- **Batas Monalisa** — hanya menggantikan kerja
  administratif/teknis Kasubsi: pencatatan, alur, pengingat,
  template, tracking. Penilaian Litmas tetap PK manusia;
  keputusan PB/CB/CMB dan Sidang TPP tetap pejabat berwenang
  yang memutuskan dan menandatangani. Sistem tidak mengambil
  keputusan hukum.
- **ELBAR** — Elang Barat; nama publik landing pelayanan
  Bapas di `elbar.my.id`. Landing khusus pelayanan publik:
  tanpa nama/logo Monalisa di badan halaman, pintu petugas
  hanya menu Login Petugas.
- **Satu pekerjaan, satu pintu** — tiap pekerjaan hanya bisa
  dilakukan dari satu tempat resmi (registrasi hanya Wizard
  Registrasi, bukti hanya Tugas Saya, pengakhiran hanya
  "Akhiri Pembimbingan"). Menu lain hanya menampilkan.
- **Satu sumber** — angka/status yang sama dihitung sekali di
  server dan dibaca semua permukaan (Beranda, daftar, Profil
  360, laporan, Mona), supaya tidak ada dua angka berbeda
  untuk hal yang sama.
- **Status turunan** — status klien/episode dihitung murni
  dari aktivitas dan tanggal bisnis; berubah otomatis, tidak
  pernah diisi/diubah manual.
- **Caseload** — daftar klien yang menjadi tanggung jawab
  seorang PK. PK hanya melihat caseload miliknya, disaring di
  server, bukan cuma disembunyikan di layar.
- **Instance utama / migrasi** — dua salinan Monalisa berjalan
  di PC Fayhsa (utama port 3001, migrasi port 3002). Satu
  database utama adalah sumber kebenaran; jangan mengisi data
  asli di dua tempat.
- **Paket kecil yang bisa di-pull** — perubahan dikirim
  sebagai versi kecil teruji yang mudah ditarik ke PC, bukan
  bongkar besar sekaligus.

## Klien, perkara, layanan

- **Klien** — orang yang dilayani Bapas. Satu klien = satu
  nomor register seumur hidup; usulan baru = alur/episode
  baru di bawah klien yang sama, bukan klien baru.
- **Nomor register (noreg)** — `NNNN/KODE/BULAN_ROMAWI/TAHUN`;
  kode DW (Dewasa), AN (Anak), AB (hanya terbukti <12 tahun).
  Urutan per tipe, mulai dari 1 tiap awal tahun registrasi.
  Nomor tampil = nomor lama bila ada, selain itu nomor baru.
- **Kedudukan** — kedudukan hukum klien pada satu perkara/
  program (mis. PB, CB, CMB, Diversi). Satu klien bisa punya
  beberapa kedudukan; nama+tanggal lahir sama dengan program/
  tanggal beda = orang sama, perkara beda.
- **Episode** — satu rangkaian layanan berjalan untuk satu
  kedudukan. Satu episode = satu baris = satu beban kerja.
- **Tahap kedudukan** — PRA / AJUDIKASI / PASCA, turunan
  otomatis, tanpa input manual.
- **Layanan** — enam jenis pekerjaan terdaftar: Litmas,
  Pendampingan, Pembimbingan, Kerja Sosial, After Care,
  Pengawasan. Tugas hanya lahir dari layanan terdaftar;
  tidak ada tugas ad-hoc.
- **Sidang TPP** — proses yang ditempelkan ke layanan/izin,
  **bukan** layanan tersendiri. Operator TPP membuat jadwal,
  PK mendaftar, keputusan per peserta dicatat Operator sesuai
  sidang manusia; penulis Litmas tidak mencatat kliennya
  sendiri.
- **Penjamin** — pihak yang menjamin klien pada satu perkara.
  Boleh berbeda tiap perkara; satu penjamin aktif per
  kedudukan, penjamin lama disimpan sebagai riwayat
  Tidak Aktif, tidak ditimpa.
- **Residivis** — klien yang pernah berakhir lalu aktif lagi,
  diturunkan dari riwayat kedudukan; ditampilkan sebagai
  penanda lama + status ganda terpisah, bukan label manual.
- **Profil 360** — halaman satu klien utuh (identitas,
  penjamin, perkara & layanan, wajib lapor, PK, dokumen,
  asesmen) dalam tab berikon; satu profil untuk semua
  layanan klien itu.

## Status klien

- **Aktif Bimbingan** — terdaftar pembimbingan berdasarkan
  SK reintegrasi/penetapan hakim **dan** masa bimbingan belum
  berakhir, episode pembimbingan berjalan. Termasuk anak
  latihan kerja berdasar putusan pengadilan selama masa
  latihannya belum berakhir (label "Aktif Bimbingan —
  Latihan Kerja").
- **Pembimbingan Latihan Kerja Anak** — layanan
  pasca-ajudikasi program `LATIHAN_KERJA` untuk anak yang
  wajib menjalani pelatihan kerja pengganti denda
  (UU SPPA 71(1)c/71(3)/78, lama 3–12 bulan) sesudah
  penjara LPKA selesai. Dasar hukumnya putusan
  pengadilan (lampiran wajib kelompok
  `latihan_kerja_anak`), bukan SK reintegrasi; lama
  dihitung sejak diregistrasikan di Bapas (keputusan
  Fayhsa), tanggal selesai turunan registrasi + lama.
  Selama masa latihan belum berakhir statusnya Aktif
  Bimbingan berlabel tampil "Aktif Bimbingan — Latihan
  Kerja" (satu sumber `lib/status-kalender.js`), tidak
  tertelan Bebas Murni. Sesi/absensi/progres/evaluasi
  akhir dicatat di Profil tab Jadwal & Bimbingan;
  tanpa Sidang TPP (eksekusi putusan, bukan usulan);
  penutupan lewat Akhiri Pembimbingan.
- **Belum Aktif Bimbingan** — Litmas reintegrasi belum pernah
  di-assign pembimbingan dan ekspirasi belum lewat. Litmas
  yang sudah disetujui tetapi belum terdaftar ber-SK/
  penetapan tetap Belum Aktif Bimbingan.
- **Tidak Aktif** — badge episode yang usulannya Ditolak
  Sidang TPP. Penolakan hanya menonaktifkan episode terkait,
  bukan klien seumur hidup; persetujuan/registrasi sah
  sesudahnya menghidupkan episode lagi.
- **Berakhir — Arsip** — pernah pembimbingan lalu berakhir,
  atau Bebas Murni. Daftar bawaan fokus yang berjalan;
  arsip tetap ditemukan lewat pencarian + filter.
- **Bebas Murni** — belum pernah dibimbing, Litmas Selesai,
  ekspirasi lewat. Sub-hitungan di dalam Berakhir.
- **Reintegrasi** — satu label jenis penyerahan/dasar hukum
  untuk CB/PB/CMB/Asimilasi; penerbit Kementerian Imigrasi
  dan Pemasyarakatan.

## Alur Litmas

- **Litmas** — Penelitian Kemasyarakatan oleh PK. Tenggat
  7 hari kerja (dewasa) / 3 hari kerja (anak); cuti bersama
  = hari non-kerja.
- **Nomor Register Litmas** — nomor register episode Litmas
  (kolom pertama menu Litmas, v4.29); bukan nomor
  permintaan pemohon. Nomor surat pemohon adalah data
  asal, tampil di kolom Pemohon/detail.
- **Usulan Litmas** — permintaan Litmas masuk; dokumen
  usulannya wajib diunggah di Assign Layanan.
- **Wizard Registrasi** — satu-satunya pintu registrasi:
  Data Klien → Penjamin → Assign Layanan (field perkara/
  program + dokumen usulan + Penunjukan PK dalam langkah
  yang sama). Hanya Bagian Registrasi yang menginput.
- **Ubah Data Klien** — panel di menu Registrasi (v3.90)
  mencari semua klien termasuk klien lama tanpa baris
  registrasi, lalu membuka wizard mode Ubah Data per klien
  tanpa membuat antrean/episode/tugas baru. Hanya Bagian
  Registrasi.
- **Scope kategori** — batas Anak (BKA) / Dewasa (BKD)
  satu sumber `kategoriScopeUser`: jalur tulis Ubah
  Data/registrasi + baca antrean/tugas hanya kategori
  seksinya termasuk peran tambahan; Admin TU + Operator
  Registrasi fungsi semua kategori (v3.90); lanjutan
  alur/sidang/finalisasi/absensi/perbaikan/Mona (v3.92).
- **Pekerjaan Terakhir** — pekerjaan klien sekarang
  (`klien.pekerjaan`); diperbarui tombol Perbarui di
  Profil, pekerjaan lama tersimpan riwayat berpencatat
  (v3.90). Nomor HP penjamin sama metodenya.
- **Assign Layanan** — langkah menetapkan layanan: unggah
  lampiran usulan dulu (boleh lebih dari satu: surat usulan
  utama + lampiran pendukung terpisah, peran dipilih
  petugas, maks 5 berkas), dibaca gabungan isinya, judul +
  field mengikuti usulan terdeteksi (v3.93), gerbang wajib
  surat utama kelompok benar, semua field perkara/program
  sekali tanpa dobel isian, dan penunjukan PK mengikuti
  disposisi hardcopy.
- **Tugas Saya** — menu khusus PK berisi tugas dari layanan
  terdaftar yang ditunjuk kepadanya. Pejabat melihatnya
  sebagai Tugas PK.
- **Langkah Tugas** — tahapan kerja PK di dalam satu tugas;
  satu-satunya pintu upload bukti pelaksanaan (foto + PDF
  surat tugas Srikandi wajib).
- **Anev** — analisis dan evaluasi draft Litmas oleh PK
  pemeriksa dari pool PK Muda/Madya, jenjang minimal
  sederajat, tidak memeriksa sendiri. Penulis memilih
  pemeriksa, anev mengklaim, keputusan LAYAK /
  PERLU_PERBAIKAN mutlak milik anev, revisi kembali ke anev
  yang sama. Chat room anev–PK permanen, PK lain tidak bisa
  membaca.
- **Layak** — keputusan anev bahwa draft siap diajukan ke
  Sidang TPP.
- **Srikandi** — sistem persuratan resmi tempat laporan final
  Litmas di-upload; upload final Srikandi = Litmas Selesai.
  Sebelumnya checklist **Nomor surat keluar** harus tercatat
  oleh operator umum di Buku Surat Keluar (v4.14).
- **Nomor surat keluar** — nomor laporan Litmas dari Buku
  Surat Keluar existing, dicatat operator umum (fungsi
  Operator Persuratan/Admin TU), bukan isian manual PK.
  Sesudah Sidang TPP diputuskan antreannya otomatis;
  checklist menunggu operator umum, lalu nomor + tanggal
  tercatat terisi otomatis sebelum Laporan final Srikandi.
- **Historis pasif** — Litmas lama tanpa tugas tertaut atau
  sudah terkirim Srikandi; dianggap selesai turunan, tanpa
  anev/TPP mundur, tanpa ubah data massal.
- **Monitoring Progres Litmas** — menu memantau pipeline
  9 tahap Litmas berjalan beserta penanggung jawab tahap
  sekarang dan berikutnya (termasuk selain PK).

## Pembimbingan & proses di dalamnya

- **Pembimbingan** — layanan membimbing klien Aktif
  Bimbingan; hanya dari Litmas Diversi/PB/CB/CMB.
- **Wajib lapor** — kewajiban klien melapor berkala (bawaan
  bulanan); jatuh hari libur digeser ke hari kerja berikut.
  Hasilnya dicatat sebagai Catatan Hasil Bimbingan.
- **Catatan Hasil Bimbingan** — PDF satu halaman A4 otomatis
  dari catatan wajib lapor (materi, saran, dokumentasi foto),
  rumahnya di Profil Klien tab Jadwal & Bimbingan.
- **Pengakhiran** — menutup pembimbingan lewat satu pintu
  "Akhiri Pembimbingan" (alasan Selesai/Cabut/Meninggal/
  Pindah + catatan), oleh pejabat berwenang dan PK
  penanggung jawab caseload-nya. H-7 pengakhiran yang jatuh
  libur dimajukan ke hari kerja sebelumnya.
- **Alih PK** — memindahkan klien aktif ke PK lain dari
  Profil 360 (Registrasi/Admin TU, alasan wajib, riwayat +
  audit utuh).
- **Pengawasan** — layanan mengawasi klien (jenis Berkala/
  Insidentil/Berbasis Risiko/Terpadu); di-assign di Assign
  Layanan, menu Pengawasan hanya menjalankan/memantau.
- **Pendampingan** — layanan mendampingi klien (termasuk
  anak/diversi/sidang pengadilan), menu tersendiri; klien
  belum terdaftar pembimbingan hanya menerima Pendampingan
  + Litmas. Ditutup **Laporan Pendampingan** yang diisi PK
  di sistem + digenerate PDF-nya (v4.68, tanpa upload
  manual/Srikandi/tombol Selesai — generate = selesai
  otomatis). Formnya ber-templat kalimat Hasil + Tindak
  Lanjut per tahap kepolisian/kejaksaan/pengadilan
  (tahapan sidang) yang bisa diedit PK (v4.69).
- **Pelaksanaan Pendampingan** (v4.70) — satu tombol/modal
  Tugas Saya berisi unggah bukti -> isi form laporan ->
  generate laporan; nomor metode Buku Surat Keluar, tanpa
  Sidang TPP/asesmen; generate = selesai otomatis.
- **Klien baru dari data lama** (v4.70) — klien Berakhir
  masuk Litmas lagi dibuat klien baru nomor register baru
  terisi data lama, tertaut klien_sebelumnya_id.
- **Referensi ayat/huruf** (v4.70) — rincian pasal KUHP
  2023 per ayat + huruf + deskripsi perbuatan, bisa
  dicari/dipilih di Assign Layanan.
- **Tugas selesai otomatis** (v4.68) — status tugas turunan
  action penutup alur layanannya, tidak pernah dinyatakan
  Selesai manual.

## Peran

- **PK (Pembimbing Kemasyarakatan)** — petugas yang
  mengerjakan Litmas/pembimbingan. Semua PK sama, tanpa
  golongan PK Anak/PK Dewasa; yang membedakan hanya jenjang
  (Pertama/Muda/Madya) + caseload.
- **BKA / BKD** — Seksi Bimbingan Klien Anak / Dewasa.
  Masing-masing membawahi Kasubsi Registrasi, Kasubsi
  Bimbingan Kemasyarakatan, Kasubsi Bimbingan Kerja.
  Label pejabat struktural selalu menyebut seksinya.
- **Admin TU (ADMIN_TU)** — satu-satunya yang mengubah
  matriks Hak Akses dan mengelola user. Kepala baca-saja,
  kecuali reset verifikasi 2 langkah akun Admin TU.
- **Peran Tambahan** — pegawai mana pun yang di-set Admin TU
  membantu Kasubsi (Registrasi/Bimkemas/Bimker Anak/Dewasa)
  atau menjadi Operator TPP; hak digabung server-side,
  tampil "Tugas tambahan: …", dicabut langsung tertutup.
  Tidak pernah Admin/Kepala/Kasi/PK.
- **Operator TPP** — membuat jadwal Sidang TPP dan mencatat
  keputusan peserta sesuai sidang manusia.
- **Isian Sidang TPP** — 26 field per usulan untuk laporan
  bulanan Operator TPP (v4.38): otomatis dari registrasi/
  Litmas/asesmen tampil deskripsi, sisanya PK mengisi;
  snapshot per usulan. **Wajib lengkap untuk daftar (v4.61)**:
  yang otomatis terisi dihitung lengkap dan tidak diisi lagi,
  PK hanya isi yang belum otomatis + rekomendasi/deskripsi;
  kurang tidak bisa didaftarkan, server menyebut fieldnya.
  **Per jenis (v4.62)**: Litmas 26, Izin Keluar Negeri,
  Pencabutan, Diversi, Pengadilan Anak, Lainnya (inti 16)
  field wajibnya masing-masing; proses selain Litmas alur
  bukti-draft-anev-Layak-daftar-keputusan sama seperti Litmas.
  Perubahan sesudah diputuskan wajib konfirmasi Kasi sesuai
  kategori klien (BKA/BKD).
- **Info PK Sidang TPP** — kolom Nama PK + jenjang lengkap +
  jumlah peserta/antrean per PK di tabel jadwal, antrean,
  dan daftar peserta Sidang TPP (v4.55); tampilan filter PK
  (dropdown Semua PK + chip nama PK) dihapus v4.60, kolom tetap;
  PK peserta = penulis Litmas/PK tugas terakhir/PK klien.
- **Filter Registrasi** — penyaringan menu Registrasi
  (v4.39): pencarian, kategori, status turunan tahap
  (Berjalan/Selesai/Ditolak/Dibatalkan), tahap, PK,
  tahun diterima, jenis masuk, penjamin, layanan;
  server-side + paginasi per halaman.
  Masuk menu filter bawaan semua; scope PK episode
  (klien/kedudukan/alur/tugas) sejak v4.41.
- **Operator umum (Operator Persuratan)** — mencatat Nomor
  surat keluar di Buku Surat Keluar dari antrean otomatis
  sesudah Sidang TPP diputuskan, sebelum laporan final
  Srikandi; PK tidak meminta/mengisi nomor manual.
- **Matriks Hak Akses** — tabel menu × peran yang menentukan
  siapa boleh membuka apa; ditegakkan server-side, hanya
  diubah Admin TU.

## Persuratan

- **Surat Perintah** — surat tugas PK; PDF langsung satu
  halaman A4 dari satu mesin generik 10 jenis (Litmas,
  Pendampingan, Pengawasan, Limpah, Lainnya + varian Anak/
  Diversi/Sidang Pengadilan Anak). PK wajib memilih tugas
  yang ditugaskan kepadanya; pembimbingan dikecualikan.
- **Ambil Nomor Saja** — mengambil nomor Surat Perintah tanpa
  PDF, untuk semua pegawai termasuk PK tanpa tugas; wajib
  perihal/deskripsi/tanggal+tempat pelaksanaan dulu, tercatat
  di Buku Surat Perintah ber-badge "Nomor saja", nomor batal
  tidak dipakai ulang.
- **Buku Surat Perintah / Buku Surat Keluar** — register
  nomor surat yang sudah terbit. Surat keluar berformat
  `WP.10.PAS.8/<SR|R|T|B>/<kode>/XXX/tahun`; huruf keamanan
  dipilih operator, tidak memisahkan urutan.
- **Klasifikasi** — kode arsip surat (mis. Litmas PK.07.01);
  terpisah dari Jenis Surat. 387 kode Permen Imipas 8/2026
  bisa dicari.
- **Placeholder `${ttd_pengirim}`** — penanda persis di tengah
  blok tanda tangan tempat barcode Srikandi ditempel.

## Asesmen & AI

- **RRI / Kebutuhan Kriminogenik / ISPN** — tiga instrumen
  asesmen PK untuk layanan terdaftar; hasil menempel pada
  layanan itu dan terintegrasi ke risiko klien. Skor
  dihitung server, dokumen A4 persis blanko per instrumen.
- **Risiko satu sumber** — tingkat risiko klien dibaca dari
  satu tempat: utama RRI, cadangan ISPN, dipakai prefill
  Sidang TPP.
- **Asesmen Manual** — asesmen tanpa kaitan klien terdaftar;
  tidak mengubah risiko klien, PK hanya melihat miliknya.
- **Mona** — chatbot di dalam Monalisa. Data jawabannya selalu
  dari server sesuai hak akses penanya persis menu; model AI
  hanya menyusun obrolan. Pertanyaan hukum tidak dijawab.
- **AI Sempurnakan Kalimat** — tombol khusus PK merapikan
  kalimat field hasil/catatan; hasil berdampingan
  pakai/ubah/buang, asli tidak ditimpa, penilaian tetap PK.
- **AI Lokal** — model Qwen3-8B + llama.cpp di PC, hanya
  127.0.0.1, siaga selama saklar aktif. Gagal harus jujur
  (503), tidak dialihkan diam-diam ke Google. Google API
  adalah pilihan Admin TU; tingkat gratisnya tidak untuk
  data klien asli.

## Data & cara kerja

- **Dry-run** — menjalankan penyesuaian/impor data dalam mode
  hitung-saja: angka dilaporkan, backup dibuat, apply hanya
  sesudah Fayhsa menyetujui angka.
- **Tanggal bisnis** — tanggal kejadian sebenarnya (registrasi,
  pelaksanaan, keputusan), bukan tanggal impor/`created_at`.
  Statistik periode memakai tanggal bisnis.
- **Tanggal 2/3** — tanggal masa pidana dari surat Lapas;
  selalu manual, dilarang dihitung otomatis.
- **Kalender kerja** — satu sumber hari libur SKB 2026–2027:
  Sabtu/Minggu, libur nasional, cuti bersama = non-kerja,
  dipakai deadline, wajib lapor, dan pengakhiran.
- **Data Perlu Perbaikan** — antrean baris data yang perlu
  dibenahi, mengikuti akun login (PK hanya caseload-nya);
  baris Berakhir terarsip otomatis turunan.
- **Kritik & Saran** — kiriman semua peran ke Admin TU;
  status turunan Baru → Dibaca → Ditindaklanjuti → Selesai
  hanya saat pengirim konfirmasi, tidak bisa loncat.
- **Audit log** — catatan siapa mengubah apa untuk Admin TU,
  tanpa nilai sensitif.
- **Push** — mengirim paket versi ke GitHub; hanya atas kata
  eksplisit Fayhsa, lalu sekalian pull + restart kedua
  instance + cek versi + kabari segera.

- **Gateway Sendiri** — Gateway WhatsApp Bapas di PC (Baileys) sebagai penyedia pengiriman pilihan Admin TU di Admin API > Komunikasi, alternatif Fonnte (v3.91).
- **Cadangan otomatis ke Gateway lokal** — saklar Admin TU: pilihan Fonnte terputus/gagal koneksi sebelum terkirim, kiriman pindah sekali ke Gateway Sendiri dan tercatat cadangan; Fonnte pulih kembali Fonnte (v3.91).

- **Daftar pasal (jo.)** — daftar pasal satu episode Assign Layanan (v3.94): bisa lebih dari satu pasal beda UU/tindak pidana (mis. Narkotika jo. TPPU), urutan tampil jo.; **pasal utama** = pasal pertama, kategori turunan + teks pasal lama mengikutinya, pasal lain tampil dengan UU/kategorinya sendiri.

- **Data Anak Belum Lengkap** — penanda turunan (v3.95) untuk klien Anak yang field wajib-lengkapnya (nama, tanggal lahir, jenis kelamin, alamat, kelurahan/kecamatan, pasal/dugaan; penjamin aktif: nama, hubungan, no HP, alamat) belum terisi dari pemohon kepolisian; registrasi/assign/penunjukan PK/pekerjaan PK tetap jalan, kelengkapannya pekerjaan **Bagian Registrasi** dari pemohon lewat Ubah Data, anev Layak + pendaftaran Sidang TPP menunggu lengkap; hilang otomatis saat lengkap, tanpa status manual. **Fokus 2027 (v4.40)**: penanda + gerbang hanya episode registrasi 2027 ke depan; sebelum 2027 tidak difokuskan/tanpa gerbang, tetapi tetap dimunculkan bila dicari di Registrasi → Ubah Data Klien dan tetap bisa diubah di sana.
- **Daftar Kelengkapan Registrasi Anak** — panel Data Anak Belum Lengkap di menu Registrasi (v3.95, fokus registrasi 2027+ sejak v4.40): anak berjalan registrasi 2027 ke depan yang datanya belum lengkap + daftar kurangnya + pemohon sumber data, hanya seksi Anak/Kepala/Admin TU/Operator Registrasi.

- **Success screen** — layar/kartu berhasil pilihan Fayhsa (v3.96): ring burst kalem Litmas selesai Srikandi, toast tenang wajib lapor, kartu tiket Surat Perintah terbit, lembar aksi berikut sesudah upload; order tracker tidak dipilih. Hanya sesudah server membuktikan berhasil.
- **Tombol selesai wizard** — satu tombol emas di kaki Wizard Registrasi langkah Assign + Penunjukan PK (v3.97), label mengikuti keadaan belum/sudah assign; tidak ada tombol selesai kedua di badan langkah. **Penunjukan PK**: register cukup pilih PK, jenis + deskripsi tugas otomatis mengikuti layanan langsung tampil di Tugas Saya PK, catatan khusus ditulis PK pemilik sendiri. **Tenggat hanya Litmas** (Anak 3/Dewasa 7 hari kerja dari diterima); layanan lain mengikuti **jadwal layanan** (ekspirasi + wajib lapor, periode pengawasan + laporan, jadwal pemeriksaan/sidang, masa putusan, masa program), tanpa tenggat buatan.
- **Kartu lampiran Assign** — baris lampiran usulan wizard/Ubah Assign (v3.98): label Surat Usulan/Lampiran Pendukung + ukuran, nama berkas ellipsis + tooltip, select peran + Hapus tidak tumpang tindih. **Ubah tahap registrasi**: tombol Ubah Data Klien/Penjamin di ringkasan Assign, simpan lalu kembali Assign tanpa kehilangan lampiran/isian/PK.
- **Info sidik jari penyerahan** — keterangan di langkah Penyerahan Berkas wizard (v3.99): hanya tampil bila wajib sidik jari & foto (putusan hakim/SK PB/pelimpahan); bila tidak wajib kosong/tidak tampil.
- **Keperluan surat tugas Litmas** — Kunjungan Klien + Kunjungan Penjamin (v4.00): Litmas bukan limpahan dua Surat Perintah terpisah nomor/tanggal sendiri, limpahan satu Kunjungan Penjamin; ambigu asal usulan PK mengoreksi keperluan sebelum terbit. Bukti klien/penjamin terpisah di Tugas Saya.
- **Modal Unggah Bukti** — modal Langkah Tugas ringkas (v4.01): judul singkat, label pendek, field grid sejajar, bantuan satu baris, HP satu kolom; checklist rinci di Detail Tugas. **Perencanaan view saja** — Perencanaan & Surat Perintah yang sudah diisi dan bernomor hanya bisa dilihat + Unduh PDF, server menolak ubah (409).
- **Checkpoint tahap** — tanggal tiap status/tahap turunan aktivitas sebenarnya (v4.02): Registrasi, Assign & Penunjukan PK (satu checkpoint, v4.12), Bukti pelaksanaan, Draft Litmas, Anev, Layak Sidang TPP, Sidang TPP, Terkirim Srikandi, Wajib lapor terakhir, Pengakhiran; belum tercapai kosong jujur. Daftar ringkas hanya **checkpoint terakhir**, rincian penuh di Detail. **Detail Tugas** ber-bagian Ringkasan/Checkpoint tahap/Bukti/Aksi, HP satu kolom, tombol aksi sekali.
- **Bukti Detail Tugas** (v4.09): kepala status ringkas, chip surat tugas per keperluan, checklist timeline label pendek + tanggal Indonesia + badge, detail teknis terlipat. **Surat Tugas Srikandi** = surat awal bukti pelaksanaan; **Laporan Final Srikandi** = laporan final di-upload PK sesudah sidang (nomor terbaca + tanggal upload + Unduh) — dua berkas berbeda, tidak tertukar.

- **Perencanaan otomatis registrasi** — Perencanaan & Surat Perintah dari tugas (v4.03): PK hanya memilih **Keperluan Surat Perintah** + **Tanggal Pelaksanaan**; jenis, perihal, tempat kunjungan, menimbang, dasar, untuk otomatis mengikuti registrasi, tampil ringkasan baca-saja. **Checkpoint per layanan**: Litmas berhenti **Terkirim Srikandi**, Pembimbingan sampai wajib lapor terakhir + pengakhiran, layanan lain checkpoint sesuai layanannya.

- **Klien Bimbingan** — menu caseload Pembimbingan PK sendiri (v4.04); Tugas Saya hanya tugas jangka pendek, wajib lapor jatuh tempo tetap muncul di Tugas Saya.
- **Standar UI Monalisa** — aturan halaman/form/modal (v4.05): satu tombol utama, tanya sekali, label pendek, hint satu baris, HP satu kolom, token navy-emas; dokumen `docs/standar-ui-monalisa.md`. **Timeline checkpoint** — checkpoint tahap vertikal bertanggal di Detail, tahap berikutnya bertitik emas.
- **Sudah bernomor** — keadaan keperluan/tugas yang Surat Perintahnya sudah terbit (v4.06): hanya Lihat + Unduh PDF, tidak dibuat lagi agar nomor tidak dobel.
- **Menu titik tiga** — tempat aksi lain di baris tabel (v4.07): satu tombol utama + Detail tampil, sisanya di menu ⋯ agar kolom Aksi tidak bertumpuk.
- **Tombol Aksi kipas** — satu tombol Aksi di kolom Aksi tabel (v4.08, gaya B pilihan Fayhsa): klik memecah lingkaran membuka kipas berisi aksi baris itu, langkah berikutnya emas, label utuh di pill. Tugas Saya kipas ke kiri label kiri lingkaran; Klien Bimbingan Aksi di kiri kipas ke kanan label kanan lingkaran (v4.15). Ikon lingkaran SVG currentColor kontras dua tema. Di HP kipas diganti lembar aksi bawah label horizontal (v4.16).
- **Kartu HP** (v4.10): baris tabel di HP tampil kartu grid dua kolom penuh lebar berlabel data-label, nama token ink, tombol Aksi pill utuh. Di HP tombol Aksi rata kanan bawah kartu dan **kipas membuka kiri-atas di dalam layar** label utuh (v4.11); desktop kipas ke kiri kolom kanan.

- **Assign & Penunjukan PK** (v4.12): satu checkpoint gabungan Assign Layanan + Penunjukan PK karena satu wizard registrasi; tanggalnya penunjukan yang menyelesaikan wizard (atau assign bila penunjukan belum tercatat). Episode Litmas PB/CB/CMB berprogram reintegrasi tetap checkpoint Litmas, bukan Pembimbingan; pemeriksa Anev belum menerima tampil tahap berikut **Menunggu Anev**.
- **Surat Perintah di sistem** (v4.13): Surat Perintah dibuat PK di Monalisa (Tugas Saya, Perencanaan & Surat Perintah, nomor otomatis Buku Surat Perintah); draft/KONSEP Google dipensiunkan, notifikasi penunjukan berisi link login Monalisa tanpa lampiran draft.
- **Surat tugas Srikandi per keperluan** (v4.14): upload PDF surat tugas Srikandi dua berkas Kunjungan Klien + Kunjungan Penjamin untuk Litmas bukan limpahan, satu Penjamin untuk limpahan; checklist Detail dua baris; kipas satu tombol Buat/Lihat Surat Perintah, keperluan dipilih di modal sebagai kartu (v4.17). Checklist sesudah Sidang TPP: **Nomor surat keluar** operator umum dulu, baru **Laporan final Srikandi**.

- **Bukti tersimpan** (v4.17): foto/surat bukti pelaksanaan yang sudah ada di server diakui validasi modal Unggah Bukti (penanda data-tersimpan), tidak dituntut unggah ulang; label pendek, status tersimpan baris sendiri.
- **Tahap bukti** (v4.18): bukti pelaksanaan Litmas bukan limpahan dua tahap Kunjungan Klien + Kunjungan Penjamin, limpahan satu tahap Penjamin; status Selesai/Belum per tahap, gerbang draft sesudah semua tahap selesai.

- **Status keperluan Surat Perintah** (v4.19): keadaan bernomor/belum tiap keperluan Kunjungan Klien/Penjamin dibaca dari semua baris Buku Surat Perintah tertaut tugas/Litmas; baris lama tanpa keperluan diklaim keperluan pertama yang belum terisi. Klaim yang sama dipakai jalur Ambil Nomor (v4.20) supaya toast terkunci hanya keperluan terpilih bernomor.
- **Kartu HP satu permukaan** (v4.20): kartu tugas HP tanpa bingkai kartu halaman/table-wrap di sekelilingnya, Tenggat/Status sejajar atas, Aksi kaki kartu menyatu berbingkai sama.
- **Surat Perintah per keperluan + Bukti Pelaksanaan** (v4.21): isi Untuk Kunjungan Klien (WBP di instansi asal) beda Kunjungan Penjamin (penjamin beralamat + pemerintah setempat) persis contoh Fayhsa; tiap PDF 2 halaman dilampiri Bukti Pelaksanaan Perjalanan Dinas Dalam Kota bernomor sama.
- **Episode Alur Kasus** (v4.22): satu usulan/layanan beserta registrasi, kedudukan, Litmas, tugas, dan PK-nya sebagai satu kesatuan baca; baris alur lama yang tautannya belum lengkap dijembatani resolver episodeAlurV422 dari fakta tertaut, tanpa menggabungkan episode berbeda dan tanpa mengubah data lama.

- **Thumbnail bukti** (v4.23): gambar kecil foto pelaksanaan di checklist Detail Tugas; klik pratinjau besar + unduh, aksesnya gerbang dokumen yang sama.
- **Pratinjau DOCX** (v4.24): isi draft Litmas DOCX ditampilkan di modal pratinjau hasil konversi lokal server, berkas asli tetap bisa diunduh; bagian Bukti Detail tanpa teks kepala, langsung checklist.
- **Asesmen otomatis tugas** (v4.25): layanan/tanggal/tempat/tujuan asesmen klien terdaftar turunan episode/tugas Litmas, bukan isian manual PK; foto klien di tengah modal keterangan di bawahnya.
- **Layar netral cek sesi** (v4.26): logo+penanda memuat singkat saat refresh selagi sesi dicek; bukan halaman login, tanpa gedung.

- **Asesmen satu layanan** (v4.27): satu episode layanan satu asesmen RRI/Kriminogenik/ISPN; simpan/final tiap instrumen sendiri-sendiri, final terkunci view saja; TTD klien sekali per layanan hanya di Lembar Persetujuan/consent, bukan dokumen instrumen.
- **Alur Proses Klien** (v4.28): penanda klien sudah aktif/belum di Bapas di Profil Klien — Registrasi → Program Aktif → Bimbingan → Pembimbingan turunan keaktifan satu sumber; Litmas/Rekomendasi/Sidang TPP hanya di Alur Litmas karena bisa lebih dari satu usulan.
- **Toast Monalisa** (v4.30): notifikasi pojok kanan bawah satu pintu — **Tersimpan** hijau-navy-emas, **Gagal menyimpan/Belum berhasil** merah beralasan, **Perhatian** emas gelap, **Informasi** navy; teks putih kontras terang+gelap, tidak menutup tombol, hilang otomatis.
- **Bukti Pelaksanaan Sprint** (v4.31): lampiran halaman kedua PDF Surat Perintah per keperluan, tabel satu kesatuan satu pelaksana satu baris (Hari/Tanggal/pengesah diisi saat pelaksanaan, cukup ruang TTD + stempel), cetak HTML sama.
- **Kartu HP tabel** (v4.32): baris tabel di HP jadi kartu tanpa header tabel di atasnya, label per sel, Aksi di kaki kartu menyatu.
- **Web HP** (v4.33): Monalisa di browser HP, tampilan sama desktop hanya responsif; beda dari Monalisa Mobile (aplikasi Expo).
- **Pratinjau DOCX printout** (v4.34): view DOCX lembar putih A4 berkop seperti hasil cetak (ukuran/margin/font/tabel dari dokumen), zoom + Cetak + Download asli, konversi lokal aman.
- **Pratinjau DOCX rapi** (v4.35): urutan tampil DOCX semua lokal — PDF LibreOffice headless PC bila terpasang, lalu docx-preview vendor lokal di browser, terakhir HTML v4.34; tabel lebar tidak pecah, dokumen tidak dikirim keluar.
- **Konversi DOCX Reamkit** (v4.36): pratinjau DOCX
  jadi PDF printout oleh Reamkit (tools GitHub murni
  JavaScript, MIT) lokal server + font Tinos lokal,
  tanpa LibreOffice GUI/Word dan tanpa kirim dokumen
  keluar; gagal jatuh ke docx-preview browser.
- **Lampiran usulan opsional** (v4.37): dokumen usulan Assign Layanan tidak wajib diunggah untuk menyimpan; jenis layanan dipilih dulu dan isian mengikuti jenisnya, lampiran bisa menyusul.
- **Sinkron Alur Kasus** (v4.51): tahap, checkpoint, PK, surat, bukti, dan timeline Alur Kasus membaca satu sumber episode yang sama dengan Monitoring/Tugas Saya untuk semua registrasi/layanan/kategori/tahun lama-baru; baris registrasi belum tertaut dijembatani resolver, tahap tidak mundur dari checkpoint, timeline tanpa kode mentah.
- **Fungsional Umum** (v4.57, label diganti v4.58; kode internal PEGAWAI): peran dasar bukan pejabat dan bukan PK
  (TU/operator/arsip/umum), berada di bawah Kasubsi atasan
  langsung pilihan Admin TU (v4.59; seksi dan scope data
  mengikuti atasan); bawaan minimal, hak kerja lewat
  Peran Tambahan Operator Persuratan/bantu Kasubsi Registrasi
  per seksi/Operator TPP atau Fungsi Tugas dari Admin TU.
- **Klien lama layanan baru** (v4.63): klien migrasi/historis/Berakhir menerima layanan baru sebagai episode registrasi baru di klien sama, semua layanan termasuk Pidana Pengawasan lewat wizard; riwayat lama utuh tidak ditimpa/dipaksa alur baru, status Selesai hidup lagi mengikuti episode baru.
- **Satu modul sumber episode** (v4.64): keputusan murni alur episode (tahap Monitoring + pemetaan, label progres Litmas, checkpoint, tenggat, hari kerja Litmas, badge risiko, hitungan per tahap) hanya di `lib/alur-episode-v464.js`, dipakai Alur Kasus, menu Litmas, Detail Tugas, Monitoring, Beranda, Mona, dan mobile lewat field API server; permukaan lain tidak menghitung ulang.
- **Payload ringkas daftar** (v4.65): mode `?ringkas=1` daftar Klien/Litmas/Tugas/Alur — berpaginasi server, hanya field tabel+aksi (`lib/paginasi-ringkas-v465.js`); rincian penuh dimuat saat detail dibuka per id.
- **Typo bimbingan Mona** (v4.66): ejaan bimhigannya dan sejenisnya diluruskan Mona jadi bimbingannya sebelum klasifikasi; tanpa nama = data Aktif Bimbingan caseload penanya, dengan nama klien = status bimbingan klien itu dalam scope hak akses.
- **Templat + format standar laporan pendampingan** (v4.69): kalimat Hasil + Tindak Lanjut per tahap (Kepolisian/Kejaksaan/Pengadilan tahapan sidang/Diversi) dan judul/bagian laporan mengikuti SKHK Pendampingan (PAS-218.PK.01.04.03 TH 2019), satu sumber `lib/templat-laporan-pendampingan-v469.js` untuk form web+mobile dan PDF; teks bisa diedit PK, tidak menimpa tulisan yang sudah ada.
- **Nomor register layanan per jenis** (v4.69): nomor register episode layanan (Pendampingan/Litmas/lainnya) diterbitkan server per jenis layanan + tahun lewat tombol Generate di samping field registrasi, format URUT/KODE/TANGGAL/BULAN_ROMAWI/TAHUN, tidak dobel; tersimpan di `kedudukan_hukum.no_register_layanan`.
- **Barcode wajib lapor kiosk** (v4.74): QR sekali pakai token acak yang dibuat PK penanggung jawab dari Profil Klien (web unduh PNG, Mobile tampil QR) untuk wajib lapor klien di kiosk lobby `/wajiblapor` tanpa login; sesudah foto photo box tersimpan barcode hangus dan bukti menunggu validasi PK menjadi Catatan Hasil Bimbingan.
