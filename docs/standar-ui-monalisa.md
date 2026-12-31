# Standar UI Monalisa

Standar halaman, form, dan modal Monalisa (Monitoring
Evaluasi Kinerja Pelayanan Publik Bapas Kelas I Jakarta
Barat). Dibuat 29 Desember 2026 atas kata Fayhsa:
"Detail Tugas masih kurang rapih... kita gak punya
standar skill untuk halaman atau form atau modal gitu
ya?" Skill pendamping untuk agen:
`~/workspace/custom-skills/monalisa_ui_standard/SKILL.md`.
Dokumen ini yang berlaku bila keduanya berbeda.

## Sumber referensi (diadaptasi, bukan disalin)

- **GOV.UK Design System** (design-system.service.gov.uk)
  — form layanan publik: label di atas field, pendek,
  sentence case; hint satu kalimat; satu tombol utama
  per halaman; pesan error dekat field menyebut cara
  memperbaiki; prinsip "ask once" (tanya sekali, data
  yang sudah diberikan tidak ditanya lagi).
- **IBM Carbon Design System** (carbondesignsystem.com)
  — UI data padat enterprise: grid dan spasi konsisten,
  komponen tabel/modal berstruktur tetap, hierarki
  visual lewat bobot dan jarak, bukan dekorasi.
- **Stripe Dashboard / design language** — spacing grid
  kelipatan 4px, hierarki tipe terbatas, kartu bersih
  garis hairline, angka dan status mudah dipindai.

Adaptasi ke Monalisa: warna navy-emas Bapas, Plus
Jakarta Sans lokal, bahasa Indonesia petugas, layar HP
satu kolom. Merek, aset, dan teks contoh ketiga sumber
tidak disalin.

## 1. Prinsip

1. Satu pekerjaan, satu pintu, **satu tombol utama**
   per layar/modal. Dua tombol mirip = cacat; gabung
   jadi satu label adaptif mengikuti keadaan
   (pelajaran v3.97 dua tombol selesai wizard).
2. **Tanya sekali.** Data registrasi tidak diisi ulang
   di Assign/Perencanaan/Tugas; tampil ringkasan
   baca-saja satu sumber (v3.93 anti-dobel isian,
   v4.03 perencanaan otomatis dari registrasi).
3. **Info sekali tampil** per tampilan, di tempat
   paling tepat. Daftar = info penentu saja; rincian,
   checklist, dan riwayat di Detail (v4.01/v4.02).
4. Yang bisa otomatis, otomatis; yang turunan tampil
   baca-saja; status tidak pernah diatur manual.
5. Jujur kosong: tanggal/data belum ada tampil "—"
   atau kalimat kosong, tidak dikarang.
6. Screenshot perangkat Fayhsa adalah ground truth;
   "kode benar" belum berarti "layar benar".

## 2. Token visual

| Peran | Token |
|---|---|
| Navy utama | `--navy #0B1F3A`, turunan `--navy-2..4` |
| Emas aksen/utama | `--gold #C9A227` latar/garis/aksen; teks emas kecil `--gold-text` (#7A5C00 terang, #E7C65A gelap) |
| Tinta / redup | `--ink` / `--muted` / `--faint` (teks kecil AA ≥4,5:1 terang+gelap, v4.48) |
| Latar / kartu / garis | `--canvas-soft` / `--card` / `--hairline` |
| Status | `--emerald` beres, `--amber` perhatian, `--red` bahaya/lewat, `--sky` info, `--violet` khusus; latar `-soft`, teks kecil token `*-text` AA |
| Font | Plus Jakarta Sans lokal (`--font`), tanpa CDN |
| Spasi | kelipatan 4px: `--sp-1..6` = 8/12/16/20/24/32 |
| Radius | kartu 12–14px, field 10px, tombol pill |
| Bayangan | `--shadow-sm/--shadow/--shadow-lg` saja |

- Selalu variabel CSS, tidak hardcode putih/hitam
  untuk permukaan netral, supaya tema terang/gelap
  per perangkat ikut (modal, kaki modal, kartu).
- Hierarki tipe satu tangga (v4.48): permukaan kerja
  hanya token `--fs-12/13/15/17/20/26/34`
  (meta 12, kecil/label/tabel 13, isi 15, subjudul 17,
  judul kartu/angka menengah 20, judul halaman 26,
  angka statistik 34). Tanpa setengah piksel dan tanpa
  ukuran sekali pakai; bedakan dengan bobot + warna
  sebelum memakai tangga berikutnya. Pengecualian:
  login, loading, dokumen/cetak A4, tooltip/pin peta,
  inisial avatar, glif ikon.
- Kontras teks kecil (v4.48): `--muted`, `--faint`,
  `--gold-text`, dan status `*-text` wajib WCAG AA
  ≥4,5:1 di permukaan terang dan gelap; emas identitas
  `--gold` tidak dipakai sebagai teks kecil di latar
  terang. Placeholder dan hitungan tab tidak
  dilemahkan opacity.
- Logo/aset asli hanya dianimasikan/diberi bingkai,
  tidak digambar ulang atau diganti warnanya.

## 3. Halaman

- Urutan: judul → maksud satu kalimat (bila perlu) →
  filter/aksi utama → isi → keterangan kaki seperlunya.
- Tabel desktop ringkas: kolom penentu saja
  (siapa, apa, kapan, status, aksi). Rincian tidak
  dijejalkan ke sel; sediakan tombol Detail.
- HP: kolom penting digabung ke sel utama, tabel
  tidak melebar keluar layar, aksi tetap terjangkau
  jempol (≥42px), tidak ada gulir horizontal.
- **Web HP = desktop responsif (v4.33):** browser HP
  bahasa visual persis desktop (token, warna teks,
  radius, tombol, modal, kartu, tabel, chip, tab
  terang+gelap), hanya susunan satu kolom/kartu
  baris/drawer/lembar aksi. Mobile apps Expo memang
  beda, tidak disamakan ke web.
- Keadaan kosong: ikon + satu kalimat + langkah
  berikutnya. Skeleton tidak menutupi data yang
  sudah tampil; loading hanya sesudah aksi dimulai.

## 4. Form

- **Label di atas field**, pendek (≤4 kata), sentence
  case, bahasa petugas; istilah resmi untuk
  persuratan (Jenis Surat ≠ Klasifikasi).
- Wajib ditandai `*` merah sesudah label dan
  ditegakkan di tampilan + server.
- **Hint maks satu baris/satu kalimat** (v4.53: 78
  hint dua kalimat lebih dari 180 hint dipadatkan),
  hanya bila mengubah cara mengisi (format, batas,
  sumber data) atau menyebut kewajiban/peringatan
  yang tidak boleh hilang. Dua fakta dalam satu hint
  digabung titik koma/kurung, bukan kalimat kedua.
  Paragraf bantuan = form perlu disederhanakan.
- Grid dua kolom desktop sejajar, jarak konsisten;
  **HP satu kolom**. Kelompok field berjudul bagian.
- Field otomatis/turunan: ringkasan baca-saja
  berlabel, bukan input nonaktif. Field yang tidak
  relevan disembunyikan dan tidak dikirim.
- Unggah berkas: label peran + batas format/ukuran
  satu baris; daftar terunggah kartu baris (ikon,
  label peran + ukuran, nama satu baris ellipsis +
  tooltip, aksi Hapus), tidak tumpang tindih (v3.98).
  Nama berkas mentah tidak mendominasi tampilan.
- **Error dekat field**: sebut yang kurang + cara
  memperbaiki ("Lampiran sudah terunggah, tapi surat
  utamanya terbaca X, sedangkan jenis layanan butuh
  Y"), bukan "data tidak valid". Validasi mengakui
  keadaan sebenarnya (daftar terunggah), bukan
  kontrol kosong sesudah render ulang (v3.99).
- Satu tombol simpan utama di kaki form/wizard;
  Kembali/Batal ghost; aksi samping ghost berlabel
  beda jelas. Sesudah bernomor/terbit, form menjadi
  view saja + Unduh (v4.01), server menolak ubah.

## 5. Modal

- Judul singkat ≤5 kata ("Unggah Bukti", "Detail
  Tugas"). Konteks satu baris ringkas di bawah judul
  (nama klien • nomor • tahap), tidak diulang di badan.
- Badan ber-bagian berjudul `.section-label`:
  Ringkasan → isi utama → rincian. Satu bagian satu
  topik; jangan dinding teks.
- **Kaki modal sticky** (sudah bawaan `.modal-foot`):
  aksi utama kanan, sekunder/ghost kiri, bahaya
  terpisah; di HP tombol melebar ≥42px. Aksi tidak
  dobel di badan dan kaki.
- **Modal tidak bertumpuk.** Aksi lanjutan mengganti
  isi modal yang sama atau menutup dulu; pratinjau
  berkas kembali ke modal sebelumnya.
- Fokus satu pekerjaan: modal unggah hanya unggah,
  rincian/checklist di Detail (v4.01). Tab di modal
  hanya bila tahapnya memang berurutan dan labelnya
  pendek bernomor.
- Tutup selalu bisa: ×, Escape, klik latar; Escape
  hanya menutup lapisan teratas (success screen
  tidak ikut menutup modal di bawahnya, v3.96).

## 6. Tombol, badge, kartu

- **Utama:** emas pill, satu per layar/modal, label
  kata kerja + objek. **Sekunder:** ghost bergaris.
  **Bahaya:** merah, hanya hapus/batalkan merusak,
  selalu konfirmasi menyebut akibatnya.
- Label tombol tidak mirip satu sama lain dalam satu
  layar; bila dua aksi terasa sama, itu satu aksi.
- **Istilah tombol satu pola (v4.53):** **Simpan
  Perubahan** hanya edit data tersimpan; **Simpan** /
  **Simpan <Objek>** data baru/umum. **Reset filter**
  satu istilah reset saringan+pencarian. **Batal**
  keluar form tanpa simpan; **Tutup** menutup
  detail/pratinjau/langkah; **Batalkan** membatalkan
  nomor/registrasi tercatat. **Detail** rincian
  baris/modal; **Lihat** dokumen/halaman (**Lihat
  Surat Perintah** = pratinjau). **Unduh PDF** unduh
  berkas; **Cetak** cetak langsung. Tambah baris/item
  **+ Tambah <Objek>**; huruf objek konsisten
  (**Hapus/Ganti/Unggah Foto**, **Reset Password**,
  **← Kembali**), tanpa emoji pada Hapus/Simpan.
- **Sentuh HP ≥42px (v4.50):** web HP browser (≤860px)
  semua target sentuh permukaan kerja — tombol, tab,
  aksi baris/kartu, pager, filter, kaki/tab modal,
  kipas/lembar aksi, item dropdown, field, label
  centang/radio, tombol ikon — tinggi sentuh minimal
  42px satu blok CSS akhir; desktop tidak membengkak,
  login + cetak A4 tidak disentuh.
- **Tab aktif + kartu statistik (v4.54):** semua tab
  adaptif/Admin/modal/Profil/ref lebar mengikuti isi;
  label+ikon aktif putih di atas navy (gelap biru)
  kontras AA terang+gelap, ikon emas. Kartu
  statistik/ringkasan gradasi halus navy-emas per
  tema; tabel/form tetap datar hairline.
- **Permukaan kerja datar (v4.52):** gradasi/glow
  hanya login, Beranda, success screen, dan kartu
  statistik/ringkasan (v4.54); tabel,
  form, Admin, dan menu kerja memakai warna solid
  navy-emas + garis hairline tanpa glow/backdrop
  blur. Kicker uppercase permukaan kerja menjadi
  label sentence case (section-label, label Admin,
  kepala ringkasan, eyebrow Profil 360, kepala tabel,
  label kartu HP); dokumen A4 tidak disentuh.
- **Badge (v4.49):** satu badge status utama per
  baris/kartu; kategori, risiko, tahap, penanda, dan
  hitungan menjadi teks meta kecil `.meta-penanda`
  berwarna token `*-text` AA tanpa latar pill;
  tenggat lewat/hari ini badge peringatan terpisah
  boleh. Warna badge dari token status + latar `-soft`.
- **Kartu:** satu topik, judul kecil, isi, aksi di
  kaki; garis hairline + radius 12–14px; kartu di
  dalam kartu hanya untuk field unggah/kelompok
  yang memang terpisah.
- **Kolom Aksi tabel (v4.08, gaya B pilihan Fayhsa):**
  satu tombol **Aksi** ringkas; klik memecah lingkaran
  **kipas ke kiri** (kolom Aksi di tepi kanan) berisi
  aksi baris itu, lingkaran 40px desktop/42px HP (v4.50), label pill
  utuh di kiri lingkaran, langkah berikutnya emas,
  radius dibatasi layar. Di HP tombol Aksi rata kanan
  bawah kartu dan kipas membuka **kiri-atas di dalam
  viewport** (label utuh, tepi item dijepit 8px; ruang
  kiri kurang busur atas/kanan) — v4.11. Ikon lingkaran
  kipas SVG `currentColor` terang di navy / gelap di
  emas + border emas, terbaca dua tema (v4.15).
  Klien Bimbingan kolom Aksi di kiri, kipas menyebar
  **ke kanan** label di kanan lingkaran (v4.15);
  Tugas Saya tetap kipas ke kiri. Klik luar/Esc menutup,
  keyboard panah berpindah. Tabel tanpa kolom Aksi
  (baris klik) tidak dipaksakan. **HP (<=640px) kipas
  diganti lembar aksi bawah** (v4.16): baris lingkaran
  + label horizontal wrap kata (tidak pernah huruf
  bertumpuk), langkah berikutnya emas, Tutup,
  safe-area, bisa digulir; kartu HP rata atas dan
  tombol Aksi utuh dalam kartu.

## 7. Checkpoint / timeline tahap

- Rincian tahap tampil **timeline vertikal**: titik
  + garis penghubung, label tahap, tanggal format
  Indonesia ringkas ("29 Des 2026").
- Selesai: centang hijau + tanggal tegas. Berjalan/
  berikutnya: titik emas menonjol. Belum tercapai:
  redup, tanggal "—" jujur.
- Checkpoint per layanan: Litmas berhenti Terkirim
  Srikandi; wajib lapor + pengakhiran hanya
  Pembimbingan (v4.03). Satu sumber server.
- Di daftar/Monitoring cukup checkpoint terakhir
  (label + tanggal); timeline penuh hanya di Detail.

## 8. Detail (pola baku, contoh Detail Tugas v4.05)

1. **Kepala ringkas:** nama/subjek besar, badge
   status, chip tenggat/jadwal, langkah berikutnya
   satu baris. Tidak mengulang judul modal.
2. **Ringkasan:** pasangan label–nilai pendek
   (label ≤2 kata), hanya fakta penentu; deskripsi
   dan catatan bila ada.
3. **Timeline checkpoint** vertikal bertanggal.
4. **Bukti/isi (v4.09):** kepala status ringkas +
   langkah berikutnya satu baris, chip per keperluan,
   checklist timeline label pendek + tanggal Indonesia
   + badge Selesai/Belum, Unduh/Peta tombol kecil,
   tanpa nama berkas mentah, tanggal mentah, koordinat
   mentah, atau perihal panjang di baris utama —
   detail teknis terlipat. Berkas mirip berlabel beda
   jelas (Surat Tugas Srikandi awal vs Laporan Final
   Srikandi upload PK), info tidak dobel antarbaris.
5. **Aksi tetap di kaki sticky:** satu utama +
   sekunder; tidak ada tombol aksi di badan.

## 9. Larangan

- Dobel info, dobel isian, tombol mirip/dobel.
- Label panjang, hint berparagraf, dinding teks.
- Nama berkas mentah tampil dominan; teks vertikal
  bertumpuk (flex tanpa `min-width:0`/ellipsis).
- Modal bertumpuk; daftar penuh rincian Detail.
- Warna/ukuran sekali pakai di luar token; CDN
  font/ikon; logo digambar ulang.
- Detail internal (stack, path, error mentah) di
  teks pengguna; pengecualian nomor versi aplikasi.
- Mengklaim selesai sebelum cek perangkat Fayhsa.

- **Sapu semua halaman (v5.34):** keterangan layar
  maks satu kalimat pendek; padding kartu/modal dan
  jarak objek token `--pad-*`/`--jarak-*` kelipatan
  4px, HP 16px; dokumen cetak tidak dipangkas.
- **Paket D (v5.31):** token akhir `--sentuh:44px`,
  `--fokus`, `--garis-input`, radius; hex/inline baru
  dilarang; fokus + garis input kontras non-teks
  ≥3:1 terang/gelap; tombol/tab/icon/input web
  min 44px; label terhubung `for`, `th scope="col"`
  otomatis; Mobile `TOKEN_V531`.

## 10. Verifikasi tiap paket UI

- Test statis paket: pola yang disentuh (satu tombol
  utama, label pendek, HP satu kolom, token,
  timeline) + regresi paket terkait.
- Sapu permukaan saudara: web + mobile, daftar +
  Detail, modal sejenis, terang + gelap.
- Preview render lokal bila bisa; laporan menyebut
  cek perangkat persis yang harus Fayhsa lihat.
