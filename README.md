# MONALISA — Monitoring Evaluasi Kinerja Pelayanan Publik Bapas Jakarta Barat

**MONALISA** (Monitoring Evaluasi Kinerja Pelayanan Publik Bapas Jakarta Barat) adalah sistem terpadu Balai Pemasyarakatan (Bapas) Kelas I Jakarta Barat:
Litmas → Registrasi Klien → Rencana Bimbingan → Wajib Lapor / Home Visit / Konseling →
Pengawasan & Pelanggaran → Kerja Sosial / Program Kerja → Penutupan.

Satu **database terpusat (SQLite, file lokal)**, bisa diakses dari HP / laptop / komputer mana saja
di jaringan yang sama atau lewat internet setelah dipublish. Beda user, beda tampilan dan beda data.

## Dasar hukum

- UU No. 22 Tahun 2022 tentang Pemasyarakatan
- UU No. 11 Tahun 2012 tentang Sistem Peradilan Pidana Anak (SPPA)
- **KUHP baru — UU No. 1 Tahun 2023, berlaku 2 Januari 2026:**
  - Pidana pokok Pasal 65 (penjara, tutupan, pengawasan, denda, kerja sosial)
  - Pidana Pengawasan Pasal 75–77 — ancaman maks. 5 tahun, masa pengawasan maks. 36 bulan
  - Pidana Kerja Sosial Pasal 85 — **8 sampai 240 jam**, maks. 8 jam/hari, perlu persetujuan terdakwa
  - Pertimbangan pemidanaan Pasal 54 (di Litmas)
- **KUHAP baru — UU No. 20 Tahun 2025, berlaku 2 Januari 2026:**
  Keadilan Restoratif, Pengakuan Bersalah, Diversi Anak
- Wilayah kerja: 8 kecamatan Jakarta Barat — Palmerah, Kebon Jeruk, Tambora, Kembangan,
  Grogol Petamburan, Cengkareng, Taman Sari, Kalideres.

## Kenapa tidak bisa dites di Spaces? (penjelasan untuk Fayhsa)

Versi sebelumnya tinggal di **Spaces / artifact**: itu halaman demo yang datanya tidak tersimpan
di database sungguhan dan tidak punya login multi-user. Karena itu tidak bisa dites sungguhan,
tidak bisa dipindah, dan tidak bisa dipakai rame-rame.

**MONALISA versi ini beda:** ini aplikasi sungguhan (Node.js + SQLite) yang filenya ada di
komputer Anda, datanya di `data/monalisa.db`, dan bisa dipindah, di-backup, di-push ke GitHub,
lalu dipublish ke internet. Itulah yang dibangun di folder ini.

## Cara kerja user & peran (RBAC)

| Peran | Yang bisa diakses |
|---|---|
| Kepala Bapas | Semua data Anak & Dewasa, semua modul, kelola user, persetujuan |
| Kasi BKD / BKA | Semua data di seksinya saja (BKD = Dewasa, BKA = Anak) |
| Kasubsi Registrasi Anak/Dewasa | Registrasi klien, penunjukan PK, referensi seksinya |
| Kasubsi Bimbingan Kemasyarakatan Anak/Dewasa | Litmas, jadwal, konseling, pengawasan, pelanggaran seksinya |
| Kasubsi Bimbingan Kerja Anak/Dewasa | Program kerja & kerja sosial, mitra seksinya |
| PK | **Hanya caseload miliknya sendiri** (filter di server, bukan cuma di layar) |
| Admin TU | Kelola user, referensi, administrasi, **dan satu-satunya yang boleh mengubah Hak Akses** |

Sejak v1.7, aturan peran di atas tidak lagi tertanam di kode — tersimpan di tabel
`hak_akses` (menu **Hak Akses**, hanya Admin TU) dan bisa diubah dari layar:
20 modul × 7 peran × Lihat/Buat/Ubah/Hapus. Perubahan berlaku segera. Aturan
bawaan sama persis dengan tabel di atas (hasil audit); tombol "Kembalikan ke
bawaan" mengembalikan aturan awal. Data scope tidak berubah: PK tetap hanya
caseload sendiri, Kasi/Kasubsi tetap hanya seksinya.

Akun awal (wajib ganti password saat login pertama):

| Username | Password | Peran |
|---|---|---|
| `admin` | `admin123` | Admin TU |
| `kepala` | `kepala123` | Kepala Bapas |
| `kasi_bkd` | `kasi123` | Kasi Bimbingan Klien Dewasa (BKD) (CONTOH) |
| `kasi_bka` | `kasi123` | Kasi Bimbingan Klien Anak (BKA) (CONTOH) |
| `kasubsi_reg` | `reg123` | Kasubsi Registrasi Dewasa (CONTOH) |
| `kasubsi_reg_anak` | `reg123` | Kasubsi Registrasi Anak (CONTOH) |
| `kasubsi_bimkemas_anak` | `bimkemas123` | Kasubsi Bimbingan Kemasyarakatan Anak (CONTOH) |
| `kasubsi_bimkemas_dewasa` | `bimkemas123` | Kasubsi Bimbingan Kemasyarakatan Dewasa (CONTOH) + tugas tambahan Operator TPP |
| `kasubsi_bimker_anak` | `bimker123` | Kasubsi Bimbingan Kerja Anak (CONTOH) |
| `kasubsi_bimker_dewasa` | `bimker123` | Kasubsi Bimbingan Kerja Dewasa (CONTOH) |
| `fayhsa` | `fayhsa123` | PK (Fayhsa) |
| `pk_contoh` | `pk123` | PK Contoh (CONTOH) + tugas tambahan Kasubsi Registrasi Anak |

> ⚠️ Segera ganti semua password awal setelah instalasi, terutama `admin`.
> Akun contoh struktur pejabat/peran tambahan (v2.35) di database yang sudah
> berjalan ditambahkan sekali dalam keadaan **nonaktif** (di luar Mode
> Simulasi) — aktifkan dari Manajemen User bila mau login sebagai contoh,
> lalu ganti passwordnya.
> Sejak v1.13 login memakai **NIP** — akun awal di atas belum punya NIP, jadi login
> sementara masih memakai Username di atas (fallback masa transisi) sampai Admin TU
> mengisi NIP tiap pegawai di Manajemen User. User baru wajib punya NIP.
> Data klien yang sudah terisi adalah **CONTOH** (bertanda CONTOH) untuk tes — bukan data asli.

## Instalasi di komputer pribadi

### 1. Windows
1. Install **Node.js 22 LTS** dari https://nodejs.org — centang “Add to PATH”.
2. Install **Git** dari https://git-scm.com/download/win.
3. Buka **PowerShell**, lalu:
```powershell
cd C:\Users\NamaAnda\Documents
git clone <URL-repo-Anda> monalisa
cd monalisa
npm install
npm start
```
4. Buka browser: **http://localhost:3000** — login `admin` / `admin123`.

### 2. Mac
1. Install Node.js 22 LTS dari https://nodejs.org dan Git (biasanya sudah ada; cek `git --version`).
2. Di Terminal:
```bash
cd ~/Documents
git clone <URL-repo-Anda> monalisa
cd monalisa
npm install
npm start
```
3. Buka **http://localhost:3000**.

### 3. Linux
```bash
sudo apt install nodejs npm git   # atau pakai Node 22 dari nodejs.org
git clone <URL-repo-Anda> monalisa
cd monalisa && npm install && npm start
```

Tidak perlu install database server: SQLite sudah termasuk lewat `node:sqlite` bawaan Node 22+,
datanya tersimpan di file `data/monalisa.db`.

## Memasang Monalisa di Bapas lain (Multi-Bapas, v1.46)

Satu kode yang sama bisa dipakai Bapas lain tanpa mengubah program dan
tanpa migrasi susah. Identitas instansi (nama Bapas, alamat, telepon,
kode surat, wilayah kecamatan/kelurahan, logo, berkas peta) dibaca dari
satu file config lokal. **Tanpa file config, Monalisa berperilaku persis
seperti Bapas Kelas I Jakarta Barat** — instalasi yang sudah berjalan
tidak perlu mengubah apa pun.

Langkah Bapas baru:

1. **Clone repo** yang sama, lalu install seperti biasa:
   ```bash
   git clone <URL-repo> monalisa
   cd monalisa
   npm install
   ```
2. **Buat config instansi** dari contoh, lalu sesuaikan isinya:
   ```bash
   cp config-instansi.contoh.json config-instansi.json
   ```
   Isi minimal: `nama`, `nama_panjang`, `nama_singkat`, `kota`,
   `provinsi`, `alamat`, `alamat_kop`, `telepon`, `kanwil`,
   `kode_surat` (mis. `WP.10.PAS.8` pola kode surat instansi Anda),
   `nama_kepala`, `kota_ttd`, dan `kecamatan` (daftar wilayah kerja
   beserta `kelurahan` di bawahnya; `lat`/`lng` titik tengah kecamatan
   boleh dikosongkan). Field yang tidak diisi memakai bawaan per-field.
   `seed_contoh: false` membuat database mulai **kosong + referensi
   umum saja** (tanpa klien contoh dan tanpa wilayah instansi asal).
   `geojson_kecamatan`/`geojson_kelurahan`: jalur berkas batas wilayah
   di folder `public/` bila punya; kosongkan (`null`) bila belum punya —
   menu Peta tampil nonaktif dengan pesan sopan dan tabel angka wilayah
   tetap tampil. Bila berkas peta dibuat, `id` kecamatan/kelurahan di
   dalamnya harus sama dengan urutan config (database kosong memberi id
   berurutan mengikuti config) dan `kecamatan_id` kelurahan menunjuk id
   kecamatan induknya. `logo`: nama berkas logo di folder `public/`
   bila ingin mengganti logo bawaan; kosongkan bila tidak.
3. **Jalankan pertama kali** (`npm start`). Database kosong dibuat
   otomatis: wilayah dari config, referensi umum (jenis Litmas, tindak
   pidana, program), dan **satu akun Admin TU pertama**
   (`admin` / `admin123`, wajib ganti password saat login pertama).
   Admin TU lalu membuat akun pegawai + mengisi NIP lewat menu
   Manajemen User, dan melengkapi Data Referensi (UPT/APH setempat,
   mitra, dsb.).
4. **Impor data lama** bila ada, memakai pola impor CSV yang sudah ada
   (menu Impor: unduh template klien/Litmas/Sidang TPP, isi, unggah).
   Kecamatan/kelurahan pada CSV dicocokkan ke daftar config; nilai lama
   yang tidak ada di daftar tetap tersimpan dan tampil apa adanya.
5. **Update** berikutnya cukup `git pull` lalu restart — config, database,
   dan unggahan lokal tidak tertimpa karena tidak ikut di repo.

Catatan penting:

- **Data tiap Bapas lokal di perangkatnya sendiri.** Repo yang sama,
  database masing-masing; tidak ada database bersama antar-Bapas.
- **Jangan push** `config-instansi.json`, `data/*.db`, isi `uploads/`,
  `.env`, dan token apa pun (Fonnte/Apps Script diatur Admin TU di
  aplikasi, tersimpan server-side). Semuanya sudah ditutup `.gitignore`
  untuk config/database/unggahan; backup database dijaga seperti kata
  sandi karena memuat token.
- Mengganti config sesudah data berjalan: nama/kop/footer/nomor surat
  baru berlaku untuk tampilan dan surat berikutnya; kecamatan/kelurahan
  config yang baru ditambahkan ke referensi, yang lama tidak dihapus
  (data klien lama tetap tampil). Nomor surat lama tidak ditulis ulang.
- Kop surat pada draft Google Docs (integrasi sprint) ada di template
  dokumen milik instansi Anda sendiri — salin template-nya dan sesuaikan
  kop di sana; data yang dikirim Monalisa tidak berubah.

## Cara menjalankan terus di komputer pribadi

**Pilihan A — PM2 (disarankan, Windows/Mac/Linux):**
```bash
npm install -g pm2
pm2 start server.js --name monalisa
pm2 save
pm2 startup   # ikuti perintah yang ditampilkan agar jalan saat komputer nyala
```

**Pilihan B — Docker:**
```bash
cp .env.example .env   # isi SESSION_SECRET dengan teks acak yang panjang
docker compose up -d
```
Data tetap tersimpan karena folder `data/` dan `uploads/` di-mount sebagai volume.

**Pilihan C — Autostart sederhana (Windows):** buat shortcut `npm start` di folder Startup,
atau jalankan lewat Task Scheduler saat logon.

## Push ke GitHub

```bash
cd monalisa
git init
git add .
git commit -m "MONALISA v1.0 — Bapas Jakarta Barat"
git branch -M main
git remote add origin https://github.com/USERNAME/monalisa.git
git push -u origin main
```

> Jangan pernah commit file `.env`, `data/monalisa.db`, atau isi `uploads/` —
> semuanya sudah ada di `.gitignore`. Jangan push password atau token apa pun.
> Repo ini **tidak** di-push otomatis oleh siapa pun; Anda yang menjalankan perintah di atas.

## Publish ke internet

### Pilihan 1 — Railway / Render (paling mudah, tanpa server sendiri)
1. Push kode ke GitHub (lihat atas).
2. Di Railway/Render: **New Project → Deploy from GitHub → pilih repo monalisa**.
3. Set environment variable: `SESSION_SECRET` (teks acak panjang), `PORT=3000`.
4. **Penting — SQLite di hosting serverless bisa hilang saat redeploy.**
   Di Railway: tambahkan **Volume** dan mount ke `/app/data` dan `/app/uploads`.
   Di Render: tambahkan **Persistent Disk** ke `/app/data` dan `/app/uploads`.
5. Backup berkala: unduh file `data/monalisa.db` dari volume/disk tersebut (lihat Backup).

### Pilihan 2 — VPS + Cloudflare Tunnel (lebih terkontrol)
1. Sewa VPS (Ubuntu), install Node 20 + PM2 + Git, clone repo, `npm install`, `pm2 start server.js`.
2. Install `cloudflared`, jalankan `cloudflared tunnel --url http://localhost:3000`
   — Anda dapat URL publik tanpa membuka port / setting domain.
3. Pasang HTTPS (Cloudflare memberi HTTPS otomatis) dan batasi akses bila perlu
   (mis. hanya email kantor / IP kantor via Cloudflare Access).

### Keamanan sebelum publish
- Ganti semua password awal dan `SESSION_SECRET`.
- Jangan publish dengan akun `admin/admin123`.
- Aktifkan HTTPS (Railway/Render/Cloudflare sudah menyediakannya).
- Backup `data/monalisa.db` secara berkala — lihat bawah.
- Data klien adalah data sensitif: hanya petugas berwenang yang boleh punya akun.

## Backup & restore database lokal

**Backup (cukup salin 2 hal ini):**
```bash
# Hentikan dulu servernya (Ctrl+C), lalu:
cp data/monalisa.db "backup/monalisa-2026-12-01.db"
cp -r uploads "backup/uploads-2026-12-01"
# Atau di Windows: copy lewat File Explorer.
```
Simpan salinan di flashdisk / Google Drive kantor, jangan di folder yang sama.

**Restore:**
```bash
# Hentikan server, lalu timpa file lama dengan file backup:
cp backup/monalisa-2026-12-01.db data/monalisa.db
cp -r backup/uploads-2026-12-01/* uploads/
npm start
```

**Reset ke data contoh awal:** hapus `data/monalisa.db` lalu `npm start` — seed otomatis dibuat ulang.

## Fitur

1. **Login + RBAC** — username/password (bcrypt), session, filter caseload PK di server.
2. **Manajemen User** — tambah/edit/nonaktifkan user, ganti peran & seksi, reset password
   (hanya Kepala Bapas & Admin TU).
3. **Manajemen Referensi** — Provinsi, Kota/Kabupaten, Kecamatan, Kelurahan, Lapas, Rutan,
   Tindak Pidana (pasal KUHP lama & baru), Jenis Program, Mitra Kerja Sosial.
   Form registrasi & Litmas memakai dropdown dari referensi ini.
4. **Registrasi Klien & Litmas** — identitas, alamat wilayah, penjamin, perkara, jenis program
   (PB/CB/CMB/Asimilasi/Diversi/Pidana Pengawasan/Pidana Kerja Sosial), penunjukan PK,
   asesmen risiko, jalur KUHAP, pertimbangan Pasal 54.
5. **Upload Dokumen** — surat permintaan Litmas, putusan, KTP, surat penjamin, dll
   (PDF/JPG/PNG, maks 10MB) di `uploads/`, bisa unduh & hapus per klien.
6. **Profil Klien 360** — data diri, penjamin, dokumen, Litmas, jadwal, pelanggaran,
   program kerja & kerja sosial (progres jam + validasi), Timeline/History Aktivitas lengkap,
   tombol **Cetak Laporan Klien** (print-friendly, simpan sebagai PDF lewat browser).
7. **Dashboard per peran** — deadline Litmas, jadwal hari ini, klien hampir selesai.
8. **Validasi KUHP baru** — kerja sosial ditolak bila di luar 8–240 jam (Pasal 85),
   pengawasan ditolak bila > 36 bulan (Pasal 76), dengan pesan yang menyebut pasal.
9. **Registrasi terpisah (v1.4)** — antrean registrasi (Diterima → Verifikasi → Terdaftar →
   Penjamin → Layanan → PK Ditugaskan → Selesai/Ditolak), wizard 5 langkah, penjamin,
   tugas PK (PK hanya lihat tugasnya sendiri).
10. **Migrasi data (v1.5)** — impor CSV klien / Litmas / Sidang TPP (POST
    `/api/import/klien`, `/litmas`, `/sidang-tpp`) dengan penautan nama + tgl lahir,
    6 tabel referensi (tindak pidana, UPT/APH, pendidikan, pekerjaan, hubungan,
    kode Litmas) + endpoint CRUD `/api/ref/*`.
11. **Pengawasan & Pembimbingan — PAS-05/2026 (v1.6)** — menu baru di sidebar:
    - **Izin Luar Kota/Negeri** — alur berjenjang (luar kota: permohonan → verifikasi PK →
      TPP Bapas → SK Kepala Bapas; **luar negeri: sama, di Bapas saja — disederhanakan
      v1.13 atas keputusan Fayhsa 2 Des 2026, menyimpang dari alur 18 langkah PAS-05/2026**,
      seperti penyederhanaan jenjang TPP v1.6 revisi; rekomendasi Kejaksaan + bebas cekal
      Imigrasi tetap sebagai dokumen wajib, bukan langkah alur; SK diterbitkan Kepala Bapas),
      checklist dokumen per jenis, pengawasan pelaksanaan (tiket + laporan), pembatalan bila melanggar.
    - **Pengawasan** — jenis Berkala / Insidentil / Berbasis Risiko / Terpadu + prosedur
      5 langkah (persiapan → lapangan → pencatatan & evaluasi → pelaporan & tindak lanjut
      → monitoring) + dokumen output (rencana, berita acara kunjungan, catatan hasil,
      laporan pengawasan, laporan monitoring).
    - **Tahap & Re-assessment** — mesin tahap 1/4–3/4 (berdasarkan tgl_mulai–tgl_akhir,
      **tahap yang tampil selalu tahap kalender — v1.13**); pergantian tahap wajib
      Litmas/re-assessment + klasifikasi risiko baru (riwayat, bukan timpa) + Sidang TPP;
      hasil TPP yang disetujui tercatat sebagai **riwayat transisi** (ditampilkan sebagai
      info "Disetujui TPP: …", tidak menimpa tahap kalender); tahap akhir: matriks program pengakhiran.
    - **Kelompok Layanan Bimbingan Integrasi** — anggota (Lurah, Babinsa, Babinkamtibmas,
      tokoh masyarakat/agama), rapat berkala, info keberadaan klien berjenjang
      kelurahan → kecamatan → kota. Saat ini **belum dibentuk di Jakbar — data mulai kosong**.
    - **Penindakan bertingkat** — Surat Pemanggilan 1/2/3, verifikasi alasan maks 7 hari
      kerja (muncul di Agenda), checklist dokumen per alasan, jenjang usulan pencabutan
      HANYA di Bapas (TPP Bapas → Diputuskan; revisi 2 Des 2026 — tanpa Kanwil/Ditjenpas),
      status "Penghentian bimbingan — tetap diawasi" (Pasal 141 ayat 6), flag DPO +
      pengembalian paksa.
    - **Anev Litmas — gerbang Sidang TPP** (revisi 2 Des 2026) — laporan Litmas wajib
      diperiksa melalui Anev (analisis dan evaluasi) oleh Kepala/Kasi/Kasubsi sebelum
      diajukan ke Sidang TPP; PK penulis tidak boleh memeriksa Litmas-nya sendiri;
      hasil PERLU_PERBAIKAN mengembalikan Litmas ke PK sebagai tugas perbaikan.
    - **Finalisasi Laporan pasca-TPP + Srikandi** (revisi 2 Des 2026, **diperketat v1.13**) —
      setelah Sidang TPP diputuskan (hasil apa pun: disetujui maupun ditolak), laporan difinalisasi
      dan dikirim via Srikandi (pengiriman dilakukan di aplikasi Srikandi; Monalisa hanya
      mencatat tanggal kirim), lalu PDF bertandatangan Kepala diunggah kembali — nomor
      surat keluar + perihal dibaca otomatis dari halaman pertama PDF (pdf-parse,
      pure-JS; gagal baca → isi manual). Sidang hanya bisa SELESAI bila finalisasi
      sudah SELESAI — dan finalisasi hanya bisa SELESAI bila **dua-duanya** terpenuhi:
      (a) laporan tercatat terkirim via Srikandi, (b) PDF hasil Srikandi sudah di-upload +
      nomor surat keluar terisi (upload saja tidak lagi otomatis menyelesaikan). Perlu `npm install` setelah pull (dependensi
      baru `pdf-parse`).
    - **Tim Pengawasan Kerja Sosial** — investigasi maks 7 hari → Sidang TPP Bapas →
      rekomendasi ke Jaksa (ulangi kerja sosial / penjara pengganti / denda pengganti).
    - **Orientasi & Kartu Pembimbingan** — hak (10), kewajiban (6), larangan (5), sanksi
      di Profil 360 + cetak kartu pembimbingan (`KB-YYYY-NNN`); **After Care** maks 6 bulan
      + SK Kepala Bapas; **Wajib Lapor bulanan** sebagai default (frekuensi baku Jakbar).
    - **Template cetak lampiran PAS-05/2026** — BAP (18 pertanyaan), laporan home visit
      (2 varian), laporan ringkas evaluasi (5 varian), surat pemanggilan 1/2/3, surat
      penghentian (5 varian), surat usulan pencabutan (5 varian), catatan hasil bimbingan,
      surat permohonan izin + laporan pengawasan ILN.
    - Dasar hukum bertambah: SOP PAS-08/11/12.OT.02.02/2026 (izin luar negeri) +
      Standar Bimbingan Klien Pemasyarakatan 2016 (judul + tahun saja, tanpa nomor —
      atas permintaan Fayhsa).
12. **Matriks Hak Akses (v1.7)** — aturan peran yang tadinya tertanam di kode kini
    tersimpan di tabel `hak_akses` (20 modul × 7 peran × Lihat/Buat/Ubah/Hapus),
    di-seed dari audit perilaku lama sehingga hari pertama tidak ada yang berubah.
    Menu sidebar dirender dari matriks; endpoint tulis utama ditegakkan lewat
    `requireMatrix()` (fallback ke daftar peran lama bila baris matriks tidak ada).
    Menu baru **Hak Akses** (hanya Admin TU) berisi tabel matriks dengan centang
    L/B/U/H per sel, tombol Simpan (konfirmasi bila ada pencabutan akses),
    "Kembalikan ke bawaan", dan penjelasan cakupan tiap modul. Yang boleh
    mengubah hak akses HANYA Admin TU (Kepala pun tidak); Admin TU tidak bisa
    mencabut aksesnya sendiri hingga terkunci dan tidak bisa memberikan modul
    Hak Akses ke peran lain. **Manajemen User** dirapikan: cari + filter peran/
    seksi, lencana peran berwarna, ubah user (kartu pilihan peran dengan
    penjelasan), aktif/nonaktifkan (tidak bisa menonaktifkan diri sendiri atau
    satu-satunya Admin TU aktif), reset password. **Data Referensi**: 6 tabel
    dalam tab (jumlah isi di label tab), cari + filter, tambah/ubah/hapus,
    validasi duplikat case-insensitive; datalist/autocomplete di form lain
    tetap jalan.
13. **Data Perlu Perbaikan (v1.9)** — 519 baris impor yang tidak bisa diputuskan
    mesin (nama sama tanpa tgl lahir, nama kosong, atau no register Litmas tidak
    ditemukan) ditampung di tabel `perbaikan_data` (jenis KLIEN/LITMAS/SIDANG_TPP,
    status MENUNGGU/DIPERBAIKI/DITOLAK, alasan spesifik per baris, `data_json`
    berisi seluruh baris terkonversi + `legacy_json`, `sumber` = file asal + no
    urut/baris sumber). Menu sidebar **Data Perlu Perbaikan** (badge jumlah
    MENUNGGU) + kartu di Beranda. Di halaman ini staff bisa: melihat alasan
    (kotak menonjol), mengedit field kunci (nama, tgl lahir, pasal, no register,
    dsb — nilai lama yang tidak ada di daftar opsi dipertahankan), **Terapkan ke
    Data** (KLIEN: buat klien baru atau tambah kedudukan ke klien yang sudah ada;
    LITMAS: tautkan ke klien yang cocok/dipilih atau buat klien baru — deadline
    historis tidak dihitung ulang; SIDANG_TPP: tautkan ke Litmas via no register
    atau tandai `litmas_tidak_ditemukan`), atau **Tolak** (alasan wajib).
    Data yang belum lengkap ditolak server dengan pesan field yang kurang (400).
    Hak akses modul `perbaikan` (matriks kini 21 modul): Kepala/Kasi/Kasubsi
    Registrasi/Admin TU lihat+buat+ubah+hapus; Kasubsi Bimkemas/Bimker
    lihat+ubah (boleh edit & tolak, tidak boleh terapkan); PK lihat saja.
    **PK kosong** — klien/Litmas impor yang `pk_id`-nya NULL bisa difilter di
    Daftar Klien & Litmas (centang "PK kosong") dan di halaman ini (kartu
    "PK Kosong" + tautan ke daftar yang sudah terfilter); per baris ada tombol
    **Tetapkan PK** (pilih PK aktif sesuai seksi: BKA→Anak, BKD→Dewasa,
    UMUM→keduanya; `PUT /api/klien/:id/pk`). Nama PK historis tetap dibiarkan
    kosong — tidak ada akun user yang dibuat untuk nama PK lama.
    **Polish tampilan (v1.9)** — sidebar: state aktif emas lebih jelas + badge
    angka + scrollbar rapi; semua tabel: header menempel saat scroll
    (`position: sticky`), wadah tabel bisa di-scroll vertikal (maks 560px) &
    horizontal, zebra + hover halus, kolom aksi tidak terpotong; pagination
    dalam kotak rapi; Data Referensi: tab aktif jelas (latar emas muda),
    baris cari + filter + tombol Tambah sejajar, state kosong menampilkan pesan
    yang baik (bukan tabel kosong).
14. **Fungsi Tugas (v1.10)** — hak akses dibedakan per TUGAS/FUNGSI, bukan
    hanya per jabatan: Tugas PK, Anev, Operator TPP, Operator Registrasi,
    Operator Bimkemas, Operator Bimker, dan Pejabat (Kepala + Kasi + Kasubsi).
    Satu pegawai boleh memegang **lebih dari satu fungsi** — hak efektif =
    gabungan (union) matriks peran + semua fungsi yang dipegang; fungsi hanya
    **menambah** izin, tidak pernah mencabut. Pejabat dan Tugas PK **otomatis
    dari jabatan** (tidak bisa di-assign/cabut manual); 5 fungsi lain di-assign
    oleh Admin TU di Manajemen User → **Atur Fungsi** (centang beberapa
    sekaligus — mis. PK + Operator, atau PK + Anev untuk memverifikasi laporan
    PK lain; larangan memeriksa Litmas sendiri tetap berlaku). Menu **Fungsi
    Tugas** (Admin TU saja): daftar 7 fungsi + editor hak per modul (Lihat /
    Submit / Edit / Hapus — "Submit" = mengajukan/mengirim dalam alur;
    **Hapus tidak bisa diberikan lewat fungsi**, hanya Kepala/Kasi/Admin TU
    lewat matriks Hak Akses; modul Manajemen User & Hak Akses juga tidak bisa
    diberikan lewat fungsi) + tombol **Kembalikan ke bawaan**. Beranda
    menampilkan baris chip **Fungsi saya** untuk user yang login. Contoh yang
    dibuka fungsi: PK pemegang Operator Registrasi bisa membuka menu Registrasi
    (membuat antrean, penjamin, layanan, menunjuk PK) walau peran PK tidak
    bisa; PK pemegang Anev bisa memeriksa Litmas PK lain (tetap 400 untuk
    Litmasnya sendiri); PK tanpa fungsi Anev tetap 403 di anev.
15. **Logo MONALISA (v1.10.1; diganti logo brand baru di v1.18.1)** — logo brand resmi (huruf M di dalam segi enam, satu warna biru `#133C7E`, dari Brand Overview MONALISA) disisipkan sebagai data URI base64 PNG di dalam SVG, karena snapshot GitHub hanya menerima file teks. File: `public/logo-mark.svg` (mark biru untuk latar terang), `public/logo-mark-light.svg` (mark di atas cakram putih + cincin emas `#C9A227` untuk latar gelap), `public/logo.svg` (lockup lengkap + tulisan MONALISA & BAPAS KELAS I JAKARTA BARAT), `public/favicon.svg` (favicon tab browser). Logo tampil di halaman login, halaman ganti password, dan sidebar (varian terang).
16. **Halaman login ala referensi Kemimipas (v1.10.2; login NIP sejak v1.13)** — layar login
    dua panel: kiri putih (logo MONALISA di kotak abu-abu muda, judul
    MONALISA, kartu "Login Pegawai" berisi NIP + Password dengan ikon,
    tombol lihat password, tautan "Lupa password?" — menampilkan pesan
    hubungi Admin TU — tombol navy "Masuk Aplikasi", dan keterangan
    Aplikasi Internal / Bapas Kelas I Jakarta Barat), kanan foto Gedung
    Kementerian Imigrasi dan Pemasyarakatan (foto disisipkan langsung
    di `public/style.css` sebagai data URI base64 — karena GitHub
    snapshot hanya menerima file teks, file JPG terpisah dihapus dari
    repo; salinan aslinya tersimpan di luar repo. Sumber foto: situs
    Inspektorat Jenderal Kemenimipas, itjen.kemenimipas.go.id) dengan
    header Kementerian Imigrasi dan Pemasyarakatan RI + kutipan PASTI
    di bawah. Login memakai **NIP** (v1.13): kolom `users.nip` (unik),
    NIP wajib untuk user baru; selama NIP pegawai lama belum diisi
    Admin, login Username lama tetap bisa dipakai (fallback masa
    transisi) supaya tidak ada yang terkunci. Halaman ganti password
    memakai tata letak yang sama. Di layar kecil (≤860px) panel foto disembunyikan.

17. **Alur Otomatis + Monitoring Real-Time (v1.11)** — satu usulan/layanan =
    satu **alur kasus** yang terbentuk OTOMATIS (bukan manual): usulan masuk
    (registrasi) → registrasi klien → penjamin → assign layanan sesuai tahapan
    → **surat tugas diterbitkan otomatis** (nomor `ST-YYYY-NNNN`, status DRAFT —
    template resmi menyusul dari Kepala Bapas; cetak dari detail alur) → PK
    klik "Mulai" = bukti PK sedang melaksanakan (bukti MULAI_KERJA otomatis) →
    upload dokumen bukti / catatan kemajuan di tiap tahap → Litmas Selesai =
    bukti Litmas dikirim → **anev** (pemeriksa dipilih manual: PK di atas /
    setingkat penulis — Pertama→Muda, Muda→Muda/Madya, Madya→Madya; struktural
    Kepala/Kasi/Kasubsi tanpa cek jenjang; jabatan fungsional PK diisi di
    Manajemen User, kosong = PK Pertama; bila ditugaskan, hanya pemeriksa itu
    — atau Kepala/Kasi — yang boleh memutuskan; PERLU_PERBAIKAN mengembalikan
    alur ke Pelaksanaan + tugas perbaikan untuk PK) → lolos anev = masuk
    **Antrean Sidang TPP** (tanggal sidang ditentukan PK pemilik kasus,
    atau Operator TPP / Kepala / Kasi / Kasubsi Bimkemas) → keputusan sidang
    dicatat → **finalisasi laporan via Srikandi** → upload PDF bertandatangan
    + nomor surat keluar → alur SELESAI. Setiap langkah tercatat di
    **timeline alur** (siapa, kapan, apa, bukti apa). Menu **Monitoring**
    (Kepala/Kasi/Kasubsi/Admin TU; PK hanya caseload-nya): pipeline per tahap,
    beban per PK (alur aktif, Litmas ≤7 hari / lewat deadline, menunggu anev,
    menunggu sidang, selesai bulan ini), alur yang **butuh perhatian**
    (Litmas melewati deadline; anev belum ditugaskan > 3 hari; antrean TPP
    > 7 hari; PERLU_PERBAIKAN tidak dikerjakan > 7 hari — ambang ini asumsi
    dan bisa dikoreksi), dan daftar alur (filter tahap/PK/cari). **Profil 360**
    mendapat seksi **Timeline Alur** (semua alur klien + event-nya). Beranda
    mendapat kartu "Menunggu Jadwal Sidang" + "Alur Butuh Perhatian"; Agenda
    mendapat pengingat yang sama. **Usulan berikutnya** untuk klien lama =
    alur BARU di bawah nomor register yang sama (satu klien = satu nomor
    register seumur hidup, PAS-147/2025). Data lama di-backfill otomatis saat
    start (`migrateV111()`: satu alur per Litmas lama, tahap diturunkan dari
    kondisi Litmas/sidang/anev/finalisasi saat ini; tanpa backfill surat
    tugas — surat tugas hanya untuk penugasan PK baru). Modul matriks baru:
    `alur` + `monitoring` (kini 23 modul). Tidak ada dependensi baru — setelah
    pull cukup restart.

18. **PK Memilih Anev + Chat Diskusi Anev (v1.12)** — pool pemeriksa anev
    ditentukan Admin TU lewat pemberian fungsi ANEV (v1.10, Manajemen User →
    Atur Fungsi); **PK penulis Litmas memilih sendiri pemeriksanya** dari
    daftar calon yang sah (jenjang + seksi + bukan penulis) di detail Litmas
    — Kasubsi/Kasi/Kepala tetap bisa menunjuk bila PK belum memilih; Admin TU
    tidak menunjuk per kasus. Pemeriksa boleh diganti selama Litmas belum
    dinyatakan Lolos Anev. **Chat diskusi anev** di detail Litmas (gelembung
    chat; pesan sistem otomatis: penunjukan/penggantian pemeriksa, putusan
    anev, revisi Litmas setelah PERLU_PERBAIKAN): penulis + pemeriksa yang
    ditunjuk + struktural seksi bisa membaca/menulis; Admin TU baca saja;
    PK lain tidak bisa. Putaran anev: PERLU_PERBAIKAN → tugas perbaikan
    untuk PK → PK revisi (tercatat di chat) → pemeriksa yang sama memeriksa
    ulang → LAYAK_SIDANG → otomatis masuk Antrean Sidang TPP. Putusan formal
    tetap lewat tombol Anev (chat hanya diskusi). Bila sidang dijadwalkan
    sebelum anev menyetujui, pesan errornya jelas: "Belum bisa daftar sidang
    TPP — Litmas belum disetujui anev". Tidak ada dependensi baru — setelah
    pull cukup restart.

19. **Login NIP + Tahap Kalender + Izin LN Bapas-only + Finalisasi Diperketat (v1.13)** —
    lima keputusan Fayhsa 2 Des 2026 18:05 WIB. (1) **Login pakai NIP**: kolom `users.nip`
    (unik, indeks parsial) + field NIP di Manajemen User (wajib untuk user baru, unik,
    bisa dicari) + label field login jadi "NIP"; selama NIP pegawai lama belum diisi Admin,
    login Username lama tetap bisa dipakai (fallback masa transisi). (2) **Tahap bimbingan =
    kalender**: tampilan tahap (Profil 360, daftar klien, `GET /api/klien/:id/tahap`) selalu
    dari `hitungTahap()` (tgl_mulai–tgl_akhir); transisi TPP tetap berjalan sebagai riwayat
    yang disetujui (`tahap_tpp` informatif: tahap + tanggal) dan tidak lagi menulis
    `klien.tahap_bimbingan` (kolom dipertahankan untuk data migrasi/impor). Sidang TPP tetap
    berbasis Litmas/laporan PK + anev (tidak berubah). (3) **Anev hanya Litmas**: konfirmasi
    tanpa perubahan kode — bukti pelaksanaan bukan objek putusan anev (hanya konteks timeline).
    (4) **Izin Luar Negeri di Bapas saja**: alur LN 7 langkah (sama seperti luar kota);
    langkah Kanwil/Ditjenpas/TPP Pusat/Menteri ditolak 400; dokumen LN tetap 8 (termasuk
    rekomendasi Kejaksaan + bebas cekal Imigrasi); SK diterbitkan Kepala Bapas
    (`penetapan_oleh` default `KEPALA_BAPAS`); migrasi menormalisasi tahap LN lama dan
    mencatat tahap lamanya di riwayat; CHECK lama `penetapan_oleh` (hanya MENTERI/
    DIRJENPAS) diperbaiki di schema baru dan tabel `izin` di DB lama dibangun ulang
    otomatis oleh migrateV113 (data dipertahankan) karena SQLite tidak bisa ALTER CHECK. SOP PAS-08/11/12.OT.02.02/2026 tetap tercantum di
    dasar hukum sebagai acuan. (5) **Finalisasi diperketat (dua syarat)**: SELESAI hanya bila
    (a) laporan tercatat terkirim via Srikandi DAN (b) PDF hasil Srikandi di-upload + nomor
    surat keluar terisi; upload saja tidak lagi auto-SELESAI (status jadi MENUNGGU_TTD);
    kartu finalisasi menampilkan dua centang dan tombol "Tandai Finalisasi Selesai" nonaktif
    bila ada syarat belum terpenuhi. Sidang yang sudah SELESAI sebelum v1.13 tidak diubah.
    Tidak ada dependensi baru — setelah pull cukup restart.

20. **Kolom Pegawai + Akun 84 Pegawai (v1.14)** — daftar pegawai (19:12 WIB, 84 orang)
    kini masuk sebagai akun: kolom baru `users.pangkat_golongan`, `users.jabatan`,
    `users.bagian` (migrasi v1.14, idempotent; tampil sebagai kolom Pangkat/Gol.,
    Jabatan, Bagian di Manajemen User + bisa dicari + bisa diisi lewat form
    tambah/ubah user). Akun dibuat lewat `monalisa-pegawai.sql` (dikirim terpisah,
    lihat "Menerapkan SQL Akun Pegawai (v1.14)" di bawah): KEPALA 1, KASI 2,
    KASUBSI_REGISTRASI 2, KASUBSI_BIMKEMAS 2, KASUBSI_BIMKER 2, PK 52, ADMIN_TU 23;
    aktif 65 / nonaktif 19 (staf TU non-PK/non-struktural dibuat nonaktif — Admin
    bisa mengaktifkan bila butuh akses). Semua akun baru berpassword sementara
    `Monalisa2026` dan wajib ganti saat login pertama; login memakai NIP.
    Akun seed (admin/kepala/fayhsa/dll.) tidak diubah; akun Kepala baru
    (Raden Mas Kristyo Nugroho) terpisah dari seed "kepala". Kolom sensitif
    (NIK, gaji, agama, gol. darah, tempat/tgl lahir) TIDAK dimasukkan ke Monalisa.
    Tidak ada dependensi baru — setelah pull cukup restart, lalu jalankan skrip apply.

21. **Desain Ulang Menu Referensi + Rapikan Data Referensi (v1.15)** — menu
    Referensi (Master Data) yang dulu menumpuk dua sistem (chip-cloud 9 jenis
    lama + form tambah terpisah, lalu 6 tab baru — Tindak Pidana muncul 2×)
    kini jadi **satu sistem tab untuk semua 15 jenis referensi**, dikelompokkan
    "Wilayah & Umum" (Provinsi, Kota/Kabupaten, Kecamatan, Kelurahan, Lapas,
    Rutan, UPT & APH, Mitra Kerja Sosial, Jenis Program, Pendidikan,
    Pekerjaan, Hubungan Penjamin) dan "Pidana & Litmas" (Tindak Pidana
    (Pasal), Tindak Pidana (Dropdown Form), Kode Litmas). Tiap tab punya
    tabel + pencarian + filter + tombol "+ Tambah" sendiri; tambah/ubah/hapus
    tetap mengikuti matriks hak akses. Tabel lama dan endpoint lama
    (`/api/ref/:type`, array polos) TIDAK diubah — form registrasi & Litmas
    tetap memakai dropdown yang sama. Data yang dirapikan (migrasi v1.15,
    idempotent; file JSON seed ikut diperbarui): 28 nama Litmas kosong diisi
    dari jenis + kelompok (cth. PB.D → "Pembebasan Bersyarat (Dewasa)");
    kategori baru **7 "Ketentuan Umum Pidana"** untuk 9 baris KUHP 2023 yang
    tadinya tanpa kategori (Percobaan 17/18, Penyertaan 20/21, Daluarsa Aduan
    29, Pengaduan 440/441/442, Pidana Tambahan 456 — nama kategori masih
    menunggu konfirmasi Fayhsa); 73 pasal kosong dinormalisasi menjadi NULL
    (baris grup tanpa pasal spesifik — tampil '—' di tabel); `pasal_uu_perkara`
    rusak 'Pasal KUHP' diperbaiki menjadi 'KUHP / Ketertiban'. Catatan:
    baris grup Senjata Api UU Darurat 12/1951 (pasal kosong) TIDAK diisi '2'
    karena baris pasal 2 sudah ada — mengisinya akan menciptakan duplikat.
    Kode Lit.Wal.An / Lit.I.D.An tidak ditemukan di referensi — artinya masih
    menunggu jawaban Fayhsa. Tidak ada dependensi baru — setelah pull cukup
    restart.
## Menerapkan SQL Data Perlu Perbaikan (v1.9)

File `monalisa-data-perbaikan.sql.gz` (519 baris) dikirim terpisah via WhatsApp
— **bukan lewat GitHub** (berisi data klien). Urutan penerapan di komputer
yang sudah berisi data impor pertama:

```powershell
cd C:\Users\Monalisa\monalisa
git pull            # pastikan kode v1.9 sudah masuk
npm start           # sekali saja — migrasi v1.9 membuat tabel perbaikan_data
# hentikan server (Ctrl+C), lalu:
node monalisa-apply-perbaikan.js monalisa-data-perbaikan.sql.gz
npm start
```

Skrip apply memeriksa tabel `perbaikan_data` sudah ada (bila belum: pull v1.9
dulu), membuat backup otomatis (`data/monalisa.db.bak-YYYYMMDD-HHMMSS`),
menolak bila tabel sudah berisi baris (anti double-apply), lalu mengeksekusi
secara transaksional dan melaporkan jumlah per jenis (39 KLIEN / 443 LITMAS /
37 SIDANG_TPP). Setelah diterapkan, buka menu **Data Perlu Perbaikan** di
aplikasi — 519 baris berstatus MENUNGGU siap dibenahi.

## Menerapkan SQL Akun Pegawai (v1.14)

File `monalisa-pegawai.sql` (84 akun) + `monalisa-apply-pegawai.js` dikirim
terpisah — **bukan lewat GitHub** (berisi NIP pegawai). Urutan penerapan di
komputer yang sudah berisi data:

```powershell
cd C:\Users\Monalisa\monalisa
git pull            # pastikan kode v1.14 sudah masuk
npm start           # sekali saja — migrasi v1.14 menambah kolom pangkat/jabatan/bagian
# hentikan server (Ctrl+C), lalu:
node monalisa-apply-pegawai.js monalisa-pegawai.sql
npm start
```

Skrip apply memeriksa ketiga kolom baru sudah ada (bila belum: pull v1.14
dulu), membuat backup otomatis (`data/monalisa.db.bak-YYYYMMDD-HHMMSS`),
menolak bila ada satu pun dari 84 NIP sudah ada di `users` (anti
double-apply), lalu mengeksekusi secara transaksional dan melaporkan jumlah
per peran (KEPALA 1, KASI 2, KASUBSI_REGISTRASI 2, KASUBSI_BIMKEMAS 2,
KASUBSI_BIMKER 2, PK 52, ADMIN_TU 23) dan per seksi (BKD 33, BKA 17, UMUM 34).
Password sementara semua akun baru: `Monalisa2026` — wajib diganti saat login
pertama. Setelah diterapkan, buka menu **Manajemen User** — 84 akun baru
tampil dengan kolom Pangkat/Gol., Jabatan, dan Bagian.

## Struktur folder

```
monalisa/
├── server.js            # Backend Express + API + RBAC + upload
├── package.json
├── .env.example         # PORT, SESSION_SECRET
├── .gitignore
├── Dockerfile
├── docker-compose.yml
├── db/
│   ├── schema.sql       # Skema SQLite
│   └── seed.sql         # Referensi Jakarta Barat + klien CONTOH
├── public/
│   ├── index.html       # Halaman utama (login + aplikasi)
│   ├── app.js           # Frontend vanilla JS
│   └── style.css        # Responsif HP/laptop + print
├── data/                # monalisa.db (dibuat otomatis, jangan di-commit)
└── uploads/             # File dokumen (jangan di-commit, kecuali .gitkeep)
```

## Troubleshooting

| Gejala | Solusi |
|---|---|
| `npm install` gagal (better-sqlite3) | SQLite di sini memakai `node:sqlite` bawaan Node 22+, jadi tidak perlu build tools / compiler sama sekali. Bila memakai Node 20, pakai Docker saja |
| Port 3000 sudah dipakai | Ubah `PORT=3001` di file `.env`, lalu `npm start` |
| Lupa password admin | Hapus `data/monalisa.db` lalu `npm start` (data kembali ke seed contoh), atau reset lewat database |
| File upload tidak muncul | Cek folder `uploads/` ada dan server punya izin tulis |
| Data hilang setelah redeploy di Railway/Render | Volume / Persistent Disk belum dipasang — lihat “Publish ke internet” |

## Catatan

MONALISA v1.0 adalah sistem bantu administrasi teknis. Keputusan hukum
(PB/CB/CMB, pencabutan, rekomendasi Litmas) tetap di tangan pejabat yang berwenang.
Peraturan pelaksana KUHP/KUHAP baru agar dicek berkala di peraturan resmi Ditjenpas.
