-- MONALISA — Skema database SQLite
-- Bapas Kelas I Jakarta Barat | UU 22/2022, UU 11/2012, KUHP UU 1/2023, KUHAP UU 20/2025
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  nama TEXT NOT NULL,
  peran TEXT NOT NULL CHECK (peran IN ('KEPALA','KASI','KASUBSI_REGISTRASI','KASUBSI_BIMKEMAS','KASUBSI_BIMKER','PK','PEGAWAI','ADMIN_TU')),
  seksi TEXT NOT NULL DEFAULT 'UMUM' CHECK (seksi IN ('UMUM','BKD','BKA')),
  atasan_kasubsi_id INTEGER REFERENCES users(id), -- v4.59 Fungsional Umum di bawah Kasubsi atasan
  aktif INTEGER NOT NULL DEFAULT 1,
  must_change_password INTEGER NOT NULL DEFAULT 0,
  jabatan_fungsional TEXT CHECK (jabatan_fungsional IS NULL OR jabatan_fungsional IN ('PK_PERTAMA','PK_MUDA','PK_MADYA','PK_UTAMA')),
  nip TEXT,
  pangkat_golongan TEXT,
  jabatan TEXT,
  bagian TEXT,
  jenis_kelamin TEXT CHECK (jenis_kelamin IN ('L','P')),
  email TEXT,
  alamat TEXT,
  foto_path TEXT,
  foto_mime TEXT,
  foto_diubah_pada TEXT,
  spesimen_ttd_path TEXT,
  spesimen_ttd_diubah_pada TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

-- Catatan: indeks NIP TIDAK di sini — schema.sql dieksekusi setiap start
-- (server.js: db.exec(schema.sql) berjalan SEBELUM migrateV113), dan DB lama
-- belum punya kolom users.nip sehingga indeks di sini membuat server crash
-- ("no such column: nip") saat start. Indeks dibuat di migrateV113()
-- setelah kolom ditambahkan (server.js).
CREATE TABLE IF NOT EXISTS provinsi (id INTEGER PRIMARY KEY AUTOINCREMENT, nama TEXT UNIQUE NOT NULL);
CREATE TABLE IF NOT EXISTS kota (id INTEGER PRIMARY KEY AUTOINCREMENT, nama TEXT NOT NULL, provinsi_id INTEGER REFERENCES provinsi(id));
CREATE TABLE IF NOT EXISTS kecamatan (id INTEGER PRIMARY KEY AUTOINCREMENT, nama TEXT NOT NULL, kota_id INTEGER REFERENCES kota(id));
CREATE TABLE IF NOT EXISTS kelurahan (id INTEGER PRIMARY KEY AUTOINCREMENT, nama TEXT NOT NULL, kecamatan_id INTEGER REFERENCES kecamatan(id));
CREATE TABLE IF NOT EXISTS lapas (id INTEGER PRIMARY KEY AUTOINCREMENT, nama TEXT NOT NULL, kota TEXT);
CREATE TABLE IF NOT EXISTS rutan (id INTEGER PRIMARY KEY AUTOINCREMENT, nama TEXT NOT NULL, kota TEXT);
CREATE TABLE IF NOT EXISTS tindak_pidana (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nama TEXT NOT NULL,
  pasal_lama TEXT,
  pasal_baru TEXT,
  kategori TEXT
);
CREATE TABLE IF NOT EXISTS jenis_program (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kode TEXT UNIQUE NOT NULL,
  nama TEXT NOT NULL,
  deskripsi TEXT
);
CREATE TABLE IF NOT EXISTS mitra (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nama TEXT NOT NULL,
  jenis TEXT,
  alamat TEXT,
  kecamatan_id INTEGER REFERENCES kecamatan(id)
);

CREATE TABLE IF NOT EXISTS klien (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  no_registrasi TEXT UNIQUE NOT NULL,
  nama TEXT NOT NULL,
  nik TEXT,
  tgl_lahir TEXT,
  jenis_kelamin TEXT CHECK (jenis_kelamin IN ('L','P')),
  kategori TEXT NOT NULL CHECK (kategori IN ('Dewasa','Anak')),
  alamat TEXT,
  provinsi_id INTEGER REFERENCES provinsi(id),
  kota_id INTEGER REFERENCES kota(id),
  kecamatan_id INTEGER REFERENCES kecamatan(id),
  kelurahan_id INTEGER REFERENCES kelurahan(id),
  no_hp TEXT,
  foto_dokumen_id INTEGER,
  penjamin_nama TEXT,
  penjamin_hubungan TEXT,
  penjamin_hp TEXT,
  tindak_pidana_id INTEGER REFERENCES tindak_pidana(id),
  pasal TEXT,
  jenis_program TEXT NOT NULL,
  asal TEXT,
  tgl_mulai TEXT,
  tgl_akhir TEXT,
  masa_pengawasan_bulan INTEGER,
  pk_id INTEGER REFERENCES users(id),
  status TEXT NOT NULL DEFAULT 'Registrasi',
  asesmen_risiko TEXT,
  catatan TEXT,
  is_contoh INTEGER NOT NULL DEFAULT 0,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  -- v1.55 kolom CSV klien (Pembimbingan): perkara + perkara tambahan
  no_register_lapas_rutan TEXT,
  uu TEXT,
  perkara_utama TEXT,
  denda TEXT,
  subsider_pidana TEXT,
  uang_pengganti TEXT,
  subsider_uang_pengganti TEXT,
  remisi_bulan TEXT,
  remisi_hari TEXT,
  status_perkara_tambahan TEXT,
  perkara_tambahan_1 TEXT,
  no_putusan_tambahan_1 TEXT,
  tgl_putusan_tambahan_1 TEXT,
  vonis_tambahan_1 TEXT,
  denda_tambahan_1 TEXT,
  subsider_tambahan_1 TEXT,
  uang_pengganti_tambahan_1 TEXT,
  subsider_uang_pengganti_tambahan_1 TEXT,
  perkara_tambahan_2 TEXT,
  no_putusan_tambahan_2 TEXT,
  tgl_putusan_tambahan_2 TEXT,
  vonis_tambahan_2 TEXT,
  denda_tambahan_2 TEXT,
  subsider_tambahan_2 TEXT,
  uang_pengganti_tambahan_2 TEXT,
  subsider_uang_pengganti_tambahan_2 TEXT
);

CREATE TABLE IF NOT EXISTS litmas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  no_permintaan TEXT,
  no_registrasi_litmas TEXT, -- v1.85 nomor reg Litmas final ber-tahun, diisi PK sesudah final Srikandi
  pemohon TEXT,
  tgl_permintaan TEXT,
  deadline TEXT,
  pk_id INTEGER REFERENCES users(id),
  penjamin_id INTEGER REFERENCES penjamin(id),
  jalur_kuhap TEXT,
  pasal54 TEXT,
  status TEXT NOT NULL DEFAULT 'Masuk',
  rekomendasi TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  -- v1.55 kolom CSV Litmas: surat masuk/permintaan/pelimpahan + perkara
  no_surat_masuk TEXT,
  tgl_registrasi TEXT,
  no_surat_permintaan TEXT,
  no_surat_pelimpahan TEXT,
  tgl_surat_pelimpahan TEXT,
  uu TEXT,
  perkara_utama TEXT,
  daftar_pasal_json TEXT -- v3.94 daftar pasal majemuk episode (JSON)
);

-- v1.29 — Pendampingan anak (layanan tersendiri, rancangan impor
-- pendampingan §2): satu baris per episode pendampingan, tautan
-- klien + PK, legacy_json untuk jejak impor. Jenis memakai kode
-- referensi kelompok PENDAMPINGAN_ANAK yang sudah ada.
-- Kolom arsip_* pola v1.34: pendampingan ikut arsip Admin TU.
CREATE TABLE IF NOT EXISTS pendampingan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  kedudukan_id INTEGER REFERENCES kedudukan_hukum(id),
  no_register TEXT UNIQUE,
  jenis TEXT NOT NULL,
  no_surat_masuk TEXT,
  tgl_surat_masuk TEXT,
  tgl_registrasi TEXT,
  tgl_pendampingan TEXT,
  asal_permintaan TEXT,
  pasal TEXT,
  daftar_pasal_json TEXT, -- v3.94 daftar pasal majemuk episode (JSON)
  uu_kuhp TEXT,
  perkara_utama TEXT,
  tindak_pidana TEXT,
  nama_penyidik TEXT,
  nama_jaksa TEXT,
  nama_hakim TEXT,
  hasil TEXT,
  file_berita_acara TEXT,
  no_sk TEXT,
  file_penetapan TEXT,
  pk_id INTEGER REFERENCES users(id),
  status TEXT NOT NULL DEFAULT 'Berjalan' CHECK (status IN ('Berjalan','Selesai')),
  legacy_json TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  arsip_pada TEXT,
  arsip_oleh TEXT,
  arsip_alasan TEXT
);
CREATE INDEX IF NOT EXISTS idx_pendampingan_klien ON pendampingan(klien_id);
CREATE INDEX IF NOT EXISTS idx_pendampingan_pk ON pendampingan(pk_id);
CREATE INDEX IF NOT EXISTS idx_pendampingan_jenis ON pendampingan(jenis);

CREATE TABLE IF NOT EXISTS jadwal (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  jenis TEXT NOT NULL CHECK (jenis IN ('Wajib Lapor','Home Visit','Konseling','Pendampingan','Sidang')),
  tanggal TEXT NOT NULL,
  keterangan TEXT,
  status TEXT NOT NULL DEFAULT 'Terjadwal',
  tanggal_wajib_lapor_turunan TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS pelanggaran (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  tanggal TEXT NOT NULL,
  jenis TEXT NOT NULL,
  keterangan TEXT,
  tindak_lanjut TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS kerja_sosial (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  kedudukan_id INTEGER REFERENCES kedudukan_hukum(id),
  mitra_id INTEGER REFERENCES mitra(id),
  total_jam INTEGER NOT NULL CHECK (total_jam BETWEEN 8 AND 240),
  jam_selesai INTEGER NOT NULL DEFAULT 0,
  tgl_mulai TEXT,
  tgl_selesai TEXT,
  status TEXT NOT NULL DEFAULT 'Berjalan',
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS program_kerja (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  nama_program TEXT NOT NULL,
  mitra_id INTEGER REFERENCES mitra(id),
  jenis TEXT,
  status TEXT NOT NULL DEFAULT 'Berjalan',
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS dokumen (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  litmas_id INTEGER REFERENCES litmas(id),
  jenis TEXT NOT NULL,
  nama_asli TEXT NOT NULL,
  nama_file TEXT NOT NULL,
  ukuran INTEGER,
  mime TEXT,
  uploaded_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  versi INTEGER,
  keterangan_baca TEXT,
  kelompok_lampiran TEXT,
  peran_lampiran TEXT
);

-- v1.59 — riwayat nomor HP klien: nomor aktif tetap di klien.no_hp,
-- nomor lama tidak dihapus (satu baris per nomor yang pernah dipakai).
CREATE TABLE IF NOT EXISTS riwayat_no_hp_klien (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  no_hp TEXT NOT NULL,
  sumber TEXT,
  aktif INTEGER NOT NULL DEFAULT 0,
  dicatat_oleh INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
CREATE INDEX IF NOT EXISTS idx_riwayat_no_hp_klien ON riwayat_no_hp_klien(klien_id, id);

-- v3.90 — riwayat pekerjaan terakhir klien + nomor HP penjamin
CREATE TABLE IF NOT EXISTS riwayat_pekerjaan_klien (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  pekerjaan TEXT NOT NULL,
  sumber TEXT,
  aktif INTEGER NOT NULL DEFAULT 0,
  dicatat_oleh INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
CREATE INDEX IF NOT EXISTS idx_riwayat_pekerjaan_klien ON riwayat_pekerjaan_klien(klien_id, id);

CREATE TABLE IF NOT EXISTS riwayat_no_hp_penjamin (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  penjamin_id INTEGER NOT NULL REFERENCES penjamin(id) ON DELETE CASCADE,
  klien_id INTEGER REFERENCES klien(id) ON DELETE CASCADE,
  no_hp TEXT NOT NULL,
  sumber TEXT,
  aktif INTEGER NOT NULL DEFAULT 0,
  dicatat_oleh INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
CREATE INDEX IF NOT EXISTS idx_riwayat_no_hp_penjamin ON riwayat_no_hp_penjamin(penjamin_id, id);

CREATE TABLE IF NOT EXISTS aktivitas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  klien_id INTEGER REFERENCES klien(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id),
  aksi TEXT NOT NULL,
  detail TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE INDEX IF NOT EXISTS idx_klien_pk ON klien(pk_id);
CREATE INDEX IF NOT EXISTS idx_klien_status ON klien(status);
CREATE INDEX IF NOT EXISTS idx_litmas_deadline ON litmas(deadline);
CREATE INDEX IF NOT EXISTS idx_jadwal_tanggal ON jadwal(tanggal);
CREATE INDEX IF NOT EXISTS idx_aktivitas_klien ON aktivitas(klien_id);
-- v1.2: indeks skala besar (nama sudah ada jangan diduplikasi: idx_klien_pk, idx_klien_status, idx_litmas_deadline, idx_jadwal_tanggal)
CREATE INDEX IF NOT EXISTS idx_klien_nama ON klien(nama);
CREATE INDEX IF NOT EXISTS idx_klien_no_registrasi ON klien(no_registrasi);
CREATE INDEX IF NOT EXISTS idx_klien_jenis_program ON klien(jenis_program);
CREATE INDEX IF NOT EXISTS idx_klien_kategori ON klien(kategori);
CREATE INDEX IF NOT EXISTS idx_klien_kecamatan ON klien(kecamatan_id);
CREATE INDEX IF NOT EXISTS idx_litmas_status ON litmas(status);
CREATE INDEX IF NOT EXISTS idx_litmas_klien ON litmas(klien_id);
CREATE INDEX IF NOT EXISTS idx_jadwal_klien ON jadwal(klien_id);

-- ============ v1.2 ============
CREATE TABLE IF NOT EXISTS sidang_tpp (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  no_sidang TEXT,
  tanggal TEXT NOT NULL,
  waktu TEXT,
  tempat TEXT,
  keterangan TEXT,
  pendaftaran_ditutup_pada TEXT,
  pendaftaran_ditutup_oleh INTEGER,
  pendaftaran_dibuka_lagi_pada TEXT,
  pendaftaran_dibuka_lagi_oleh INTEGER,
  pendaftaran_dibuka_manual INTEGER,
  pendaftaran_catatan TEXT,
  ketua TEXT,
  peserta TEXT,
  status TEXT NOT NULL DEFAULT 'Terjadwal' CHECK (status IN ('Terjadwal','Berlangsung','Selesai','Ditunda')),
  jenis_sidang TEXT,
  berita_acara TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS sidang_klien (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sidang_id INTEGER NOT NULL REFERENCES sidang_tpp(id) ON DELETE CASCADE,
  litmas_id INTEGER REFERENCES litmas(id),
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  keputusan TEXT NOT NULL DEFAULT 'Diajukan' CHECK (keputusan IN ('Diajukan','Disetujui','Ditolak','Ditunda','Perlu Perbaikan')),
  jenis_usulan TEXT,
  asal_permohonan TEXT,
  rekomendasi TEXT,
  deskripsi_usulan TEXT,
  kelengkapan TEXT,
  tingkat_risiko TEXT CHECK (tingkat_risiko IN ('Rendah','Sedang','Tinggi')),
  didaftarkan_oleh INTEGER,
  didaftarkan_pada TEXT,
  tanggal_keputusan TEXT,
  keputusan_dicatat_oleh INTEGER,
  keputusan_dicatat_pada TEXT,
  catatan_keputusan TEXT,
  tindak_lanjut TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

-- v1.81 — absensi + tanggapan PK atas Berita Acara Sidang TPP
-- (berita acara khusus Operator Sidang TPP/Admin TU; satu baris
-- per PK per sidang: Hadir = tanggapan + tanda tangan canvas,
-- Tidak Hadir = alasan tanpa tanggapan/TTD).
CREATE TABLE IF NOT EXISTS sidang_tpp_tanggapan_pk (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sidang_id INTEGER NOT NULL REFERENCES sidang_tpp(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  kehadiran TEXT CHECK (kehadiran IN ('Hadir','Tidak Hadir')),
  tanggapan TEXT,
  alasan_tidak_hadir TEXT,
  tanda_tangan TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  UNIQUE (sidang_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_sidang_tanggapan_pk_sidang ON sidang_tpp_tanggapan_pk(sidang_id);

CREATE TABLE IF NOT EXISTS asesmen_kerja (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  tanggal TEXT NOT NULL,
  tingkat_kemandirian TEXT CHECK (tingkat_kemandirian IN ('Belum Mandiri','Cukup Mandiri','Mandiri')),
  keterampilan TEXT,
  minat TEXT,
  catatan TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS penempatan_kerja (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  mitra_id INTEGER REFERENCES mitra(id),
  posisi TEXT,
  jenis TEXT CHECK (jenis IN ('Kerja','Usaha Mandiri')),
  tgl_mulai TEXT,
  tgl_selesai TEXT,
  status TEXT NOT NULL DEFAULT 'Aktif' CHECK (status IN ('Aktif','Selesai','Berhenti')),
  catatan TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS monitoring_penempatan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  penempatan_id INTEGER NOT NULL REFERENCES penempatan_kerja(id) ON DELETE CASCADE,
  tanggal TEXT NOT NULL,
  catatan TEXT,
  status TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS catatan_bimbingan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  jadwal_id INTEGER REFERENCES jadwal(id),
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  tanggal TEXT NOT NULL,
  catatan TEXT NOT NULL,
  materi_bimbingan TEXT,
  jam_pelaksanaan TEXT,
  tempat_bimbingan TEXT,
  alamat_kegiatan TEXT,
  jenis_catatan TEXT, -- v3.88 LATIHAN_KERJA_SESI / LATIHAN_KERJA_EVALUASI_AKHIR, NULL = catatan biasa
  kehadiran TEXT, -- v3.88 Hadir / Tidak Hadir sesi latihan kerja
  kedudukan_id INTEGER REFERENCES kedudukan_hukum(id),
  foto_dokumen_id INTEGER REFERENCES dokumen(id),
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS evaluasi_klien (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  periode TEXT NOT NULL,
  tanggal TEXT,
  aspek TEXT,
  nilai TEXT CHECK (nilai IN ('Baik','Cukup','Kurang')),
  catatan TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS usulan_pencabutan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  pelanggaran_id INTEGER REFERENCES pelanggaran(id),
  alasan TEXT NOT NULL,
  tgl_usulan TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Diajukan' CHECK (status IN ('Diajukan','Disetujui','Ditolak')),
  diputuskan_oleh TEXT,
  catatan_keputusan TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE INDEX IF NOT EXISTS idx_sidang_tanggal ON sidang_tpp(tanggal);
CREATE INDEX IF NOT EXISTS idx_pelanggaran_klien ON pelanggaran(klien_id);
CREATE INDEX IF NOT EXISTS idx_penempatan_klien ON penempatan_kerja(klien_id);
CREATE INDEX IF NOT EXISTS idx_sidang_klien_sidang ON sidang_klien(sidang_id);
CREATE INDEX IF NOT EXISTS idx_sidang_klien_litmas ON sidang_klien(litmas_id);
CREATE INDEX IF NOT EXISTS idx_asesmen_klien ON asesmen_kerja(klien_id);
CREATE INDEX IF NOT EXISTS idx_monitoring_penempatan ON monitoring_penempatan(penempatan_id);
CREATE INDEX IF NOT EXISTS idx_catatan_klien ON catatan_bimbingan(klien_id);
CREATE INDEX IF NOT EXISTS idx_evaluasi_klien ON evaluasi_klien(klien_id);
CREATE INDEX IF NOT EXISTS idx_usulan_klien ON usulan_pencabutan(klien_id);

-- ============ v1.3 (Pedoman Standar Registrasi 2025; SE Litmas PAS-1736.PK.07.01/2026) ============
-- Registrasi berbasis klien (bukan berbasis layanan): satu klien = satu orang,
-- riwayat kedudukan hukumnya dicatat di kedudukan_hukum; klien.jenis_program +
-- klien.status tetap dipertahankan sebagai kedudukan AKTIF saat ini (denormalisasi).
-- Kolom baru klien/litmas TIDAK ditulis di sini (ALTER TABLE dilarang di schema.sql,
-- lihat migrateV13() di server.js) — hanya tabel & indeks baru.
CREATE TABLE IF NOT EXISTS jenis_litmas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kode TEXT UNIQUE NOT NULL,
  nama TEXT NOT NULL,
  hari_kerja INTEGER NOT NULL DEFAULT 7,
  tahap TEXT CHECK (tahap IN ('PRA_AJUDIKASI','AJUDIKASI','PASCA_AJUDIKASI')),
  kategori TEXT
);

CREATE TABLE IF NOT EXISTS kedudukan_hukum (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  tahap TEXT NOT NULL CHECK (tahap IN ('PRA_AJUDIKASI','AJUDIKASI','PASCA_AJUDIKASI')),
  jenis TEXT,
  program TEXT,
  tgl_mulai TEXT,
  tgl_akhir TEXT,
  pk_id INTEGER REFERENCES users(id),
  penjamin_id INTEGER REFERENCES penjamin(id),
  status TEXT NOT NULL DEFAULT 'Aktif',
  daftar_pasal_json TEXT, -- v3.94 daftar pasal majemuk episode (JSON), pasal pertama utama
  lama_latihan_bulan INTEGER, -- v3.88 latihan kerja anak 3-12 bulan
  tempat_latihan_kerja TEXT,
  bidang_keterampilan TEXT,
  pengadilan_putusan TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS litmas_revisi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  litmas_id INTEGER NOT NULL REFERENCES litmas(id) ON DELETE CASCADE,
  versi INTEGER NOT NULL,
  tanggal TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  perubahan TEXT,
  snapshot TEXT,
  diubah_oleh INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS registrasi_checklist (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  registrasi_id INTEGER REFERENCES registrasi(id),
  jenis_dokumen TEXT NOT NULL,
  status TEXT,
  catatan TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS penutupan_register (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tahun INTEGER NOT NULL,
  kode_buku TEXT NOT NULL,
  jumlah INTEGER NOT NULL DEFAULT 0,
  tanggal_tutup TEXT,
  catatan_ba TEXT,
  ditutup_oleh TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE INDEX IF NOT EXISTS idx_klien_nik ON klien(nik);
CREATE INDEX IF NOT EXISTS idx_kedudukan_klien ON kedudukan_hukum(klien_id);
CREATE INDEX IF NOT EXISTS idx_litmas_revisi_litmas ON litmas_revisi(litmas_id);
CREATE INDEX IF NOT EXISTS idx_checklist_klien ON registrasi_checklist(klien_id);

-- ============ v1.3 koreksi SE PAS-208.UM.01.01/2026 ============
-- Pelimpahan klien antar-Bapas (SE 208): permohonan klien wajib melalui
-- Litmas + Sidang TPP; pemanggilan bila tidak menghadap 7 hari; lapor diri
-- maks 30 hari sejak surat pelimpahan; pengakhiran setelah konfirmasi maks
-- 30 hari; pencabutan bila tidak hadir/tidak teregistrasi (Permenkumham 7/2022
-- Pasal 139).
CREATE TABLE IF NOT EXISTS pelimpahan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  bapas_asal TEXT,
  bapas_tujuan TEXT,
  jenis TEXT CHECK (jenis IN ('PERMOHONAN_KLIEN','PEMINDAHAN','SK_INTEGRASI')),
  tgl_surat_pelimpahan TEXT,
  tgl_surat_penghadapan TEXT,
  tgl_batas_lapor TEXT,
  status TEXT NOT NULL DEFAULT 'Diajukan' CHECK (status IN ('Diajukan','Diterima','Ditolak','Tidak Hadir','Pencabutan Diusulkan','Selesai')),
  litmas_id INTEGER REFERENCES litmas(id),
  sidang_tpp_id INTEGER REFERENCES sidang_tpp(id),
  penolakan_tertulis TEXT,
  konfirmasi_diterima INTEGER NOT NULL DEFAULT 0,
  tgl_konfirmasi TEXT,
  catatan TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
CREATE INDEX IF NOT EXISTS idx_pelimpahan_klien ON pelimpahan(klien_id);

-- ============ v1.4 (Modul Registrasi sebagai alur kerja tersendiri) ============
-- Registrasi dipisah dari Daftar Klien: satu baris registrasi = satu alur
-- masuk (permintaan Litmas / penyerahan putusan / SK PB / pelimpahan /
-- Pos Bapas) dengan tahap DITERIMA -> ... -> SELESAI/DITOLAK. Klien yang
-- masih dalam antrean (tahap aktif) disembunyikan dari GET /api/klien
-- (lihat server.js); klien lama tanpa baris registrasi tetap tampil
-- (TIDAK ada backfill registrasi).
-- Penjamin: satu penjamin Aktif pada satu waktu per klien.
-- Tugas PK: antrean kerja PK (BARU/DIPROSES/SELESAI); bila tugas Litmas
-- selesai, litmas.siap_review=1 (kolom ditambah via migrateV14()).
CREATE TABLE IF NOT EXISTS registrasi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  klien_id INTEGER REFERENCES klien(id),
  jenis_masuk TEXT CHECK (jenis_masuk IN ('PERMINTAAN_LITMAS','PERMINTAAN_PENDAMPINGAN','PENYERAHAN_PUTUSAN','SK_PB','PELIMPAHAN','POS_BAPAS')),
  tahap TEXT NOT NULL DEFAULT 'DITERIMA' CHECK (tahap IN ('DITERIMA','VERIFIKASI_DOKUMEN','TERDAFTAR','PENJAMIN','LAYANAN','PK_DITUGASKAN','SELESAI','DITOLAK')),
  petugas_penerima TEXT,
  tgl_diterima TEXT,
  pemohon TEXT,
  catatan TEXT,
  alasan_penolakan TEXT,
  tgl_penolakan TEXT,
  penjamin_dilewati INTEGER DEFAULT 0,
  penjamin_dilewati_alasan TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT DEFAULT (datetime('now','localtime')),
  -- v1.55 kolom CSV klien: surat masuk penyerahan
  no_surat_masuk TEXT,
  tgl_surat_masuk TEXT,
  -- v1.86 Batalkan Registrasi belum selesai: penanda terminal
  -- manusia (tahap turunan DIBATALKAN), data tidak dihapus
  dibatalkan_pada TEXT,
  dibatalkan_oleh INTEGER REFERENCES users(id),
  alasan_pembatalan TEXT
);

CREATE TABLE IF NOT EXISTS penjamin (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  nama TEXT NOT NULL,
  hubungan TEXT,
  tempat_lahir TEXT,
  tgl_lahir TEXT,
  alamat TEXT,
  no_telp TEXT,
  no_ktp TEXT,
  no_kk TEXT,
  surat_pernyataan_kesanggupan INTEGER DEFAULT 0,
  surat_pernyataan_file TEXT,
  status TEXT NOT NULL DEFAULT 'Aktif' CHECK (status IN ('Aktif','Tidak Aktif')),
  dibuat_oleh INTEGER REFERENCES users(id),
  tgl_daftar TEXT,
  kelurahan TEXT,
  kecamatan TEXT,
  agama TEXT,
  pendidikan_terakhir TEXT,
  created_at TEXT DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS tugas_pk (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pk_id INTEGER NOT NULL REFERENCES users(id),
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  registrasi_id INTEGER REFERENCES registrasi(id),
  kedudukan_id INTEGER REFERENCES kedudukan_hukum(id),
  litmas_id INTEGER REFERENCES litmas(id),
  jenis_tugas TEXT NOT NULL,
  deskripsi TEXT,
  deadline TEXT,
  status TEXT NOT NULL DEFAULT 'BARU' CHECK (status IN ('BARU','DIPROSES','SELESAI')),
  dibuat_oleh INTEGER REFERENCES users(id),
  tgl_dibuat TEXT DEFAULT (datetime('now','localtime')),
  tgl_selesai TEXT,
  alasan_alih TEXT,
  sifat_tugas TEXT,
  alur_id INTEGER REFERENCES alur_kasus(id),
  rencana_tanggal_pelaksanaan TEXT,
  catatan_pk TEXT, -- v3.97 catatan khusus PK pemilik tugas
  created_at TEXT DEFAULT (datetime('now','localtime'))
);

CREATE INDEX IF NOT EXISTS idx_registrasi_tahap ON registrasi(tahap);
CREATE INDEX IF NOT EXISTS idx_registrasi_klien ON registrasi(klien_id);
CREATE INDEX IF NOT EXISTS idx_penjamin_klien ON penjamin(klien_id);
CREATE INDEX IF NOT EXISTS idx_tugas_pk ON tugas_pk(pk_id);
CREATE INDEX IF NOT EXISTS idx_tugas_klien ON tugas_pk(klien_id);
CREATE INDEX IF NOT EXISTS idx_tugas_status ON tugas_pk(status);

-- ============ v1.6 (PAS-05/2026 Pedoman Pengawasan + Standar Bimbingan 2016) ============
-- P1: modul Izin Luar Kota/Negeri; entitas Pengawasan (jenis + prosedur
-- 5 langkah + 5 dokumen output); Pemanggilan 1/2/3; Tim Pengawasan Pidana
-- Kerja Sosial; mesin tahap 1/4-3/4 (transisi + re-assessment + klasifikasi
-- risiko ber-riwayat + matriks program pengakhiran).
-- P2: Kelompok Layanan Bimbingan Integrasi (seed KOSONG — belum dibentuk di
-- Jakbar, konfirmasi Fayhsa 2 Des 2026); Orientasi + Kartu Pembimbingan;
-- After Care (maks 6 bulan + SK Kepala Bapas + register bimbingan tambahan);
-- Rencana Program Pembimbingan + Kontrak Bimbingan.
-- Kolom tambahan pada tabel lama TIDAK ditulis di sini (ALTER dilarang di
-- schema.sql — lihat migrateV16() di server.js); hanya tabel & indeks baru.
CREATE TABLE IF NOT EXISTS izin (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  jenis TEXT NOT NULL CHECK (jenis IN ('LUAR_KOTA','LUAR_NEGERI')),
  tujuan TEXT NOT NULL,
  alasan TEXT,
  tgl_berangkat TEXT,
  tgl_pulang TEXT,
  tgl_permohonan TEXT,
  status TEXT NOT NULL DEFAULT 'DIAJUKAN',
  tahap_riwayat TEXT,
  dokumen_checklist TEXT,
  no_surat_izin TEXT,
  tgl_surat_izin TEXT,
  penetapan_oleh TEXT CHECK (penetapan_oleh IN ('KEPALA_BAPAS','MENTERI','DIRJENPAS')),
  izin_ke INTEGER NOT NULL DEFAULT 1,
  tiket_berangkat TEXT,
  tiket_pulang TEXT,
  laporan_pelaksanaan TEXT,
  pembatalan_alasan TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS pengawasan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  kedudukan_id INTEGER REFERENCES kedudukan_hukum(id),
  jenis_pengawasan TEXT NOT NULL CHECK (jenis_pengawasan IN ('Berkala','Insidentil','Berbasis Risiko','Terpadu')),
  judul TEXT,
  risiko_saat TEXT CHECK (risiko_saat IN ('Rendah','Sedang','Tinggi')),
  tgl_mulai TEXT,
  tgl_selesai TEXT,
  langkah_persiapan TEXT NOT NULL DEFAULT 'Belum',
  langkah_persiapan_tgl TEXT,
  langkah_lapangan TEXT NOT NULL DEFAULT 'Belum',
  langkah_lapangan_tgl TEXT,
  langkah_pencatatan TEXT NOT NULL DEFAULT 'Belum',
  langkah_pencatatan_tgl TEXT,
  langkah_pelaporan TEXT NOT NULL DEFAULT 'Belum',
  langkah_pelaporan_tgl TEXT,
  langkah_monitoring TEXT NOT NULL DEFAULT 'Belum',
  langkah_monitoring_tgl TEXT,
  rencana_pengawasan TEXT,
  berita_acara_kunjungan TEXT,
  catatan_hasil TEXT,
  laporan_pengawasan TEXT,
  laporan_monitoring TEXT,
  status TEXT NOT NULL DEFAULT 'Aktif' CHECK (status IN ('Aktif','Selesai')),
  pk_id INTEGER REFERENCES users(id),
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  -- v1.55 Pengawasan form tersendiri: program diawasi + akhir periode
  program TEXT,
  tgl_akhir TEXT
);

CREATE TABLE IF NOT EXISTS pemanggilan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  pelanggaran_id INTEGER REFERENCES pelanggaran(id),
  usulan_id INTEGER REFERENCES usulan_pencabutan(id),
  nomor INTEGER NOT NULL CHECK (nomor IN (1,2,3)),
  tgl_kirim TEXT NOT NULL,
  cara_kirim TEXT CHECK (cara_kirim IN ('Langsung','Daring','Surat')),
  status TEXT NOT NULL DEFAULT 'Terkirim' CHECK (status IN ('Terkirim','Diterima','Diabaikan','Tidak Hadir')),
  keterangan TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS tim_pengawasan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  kerja_sosial_id INTEGER REFERENCES kerja_sosial(id),
  no_surat_perintah TEXT,
  tgl_pembentukan TEXT,
  anggota TEXT,
  tgl_investigasi_mulai TEXT,
  tgl_investigasi_selesai TEXT,
  deadline_investigasi TEXT,
  hasil_investigasi TEXT,
  sidang_tpp_id INTEGER REFERENCES sidang_tpp(id),
  rekomendasi_jaksa TEXT CHECK (rekomendasi_jaksa IN ('ULANGI_KERJA_SOSIAL','PENJARA_PENGGANTI','DENDA_PENGGANTI','TIDAK_TERBUKTI')),
  rincian_rekomendasi TEXT,
  status TEXT NOT NULL DEFAULT 'DIBENTUK' CHECK (status IN ('DIBENTUK','INVESTIGASI','TPP','REKOMENDASI_JAKSA','SELESAI')),
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS klasifikasi_risiko (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  tahap TEXT NOT NULL CHECK (tahap IN ('AWAL','LANJUTAN','AKHIR')),
  tingkat TEXT NOT NULL CHECK (tingkat IN ('Rendah','Sedang','Tinggi')),
  tgl_klasifikasi TEXT,
  litmas_id INTEGER REFERENCES litmas(id),
  sidang_tpp_id INTEGER REFERENCES sidang_tpp(id),
  transisi_id INTEGER,
  catatan TEXT,
  dibuat_oleh INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS transisi_tahap (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  kedudukan_id INTEGER REFERENCES kedudukan_hukum(id),
  tahap_dari TEXT NOT NULL CHECK (tahap_dari IN ('AWAL','LANJUTAN','AKHIR')),
  tahap_ke TEXT NOT NULL CHECK (tahap_ke IN ('AWAL','LANJUTAN','AKHIR')),
  tgl_transisi TEXT,
  litmas_id INTEGER REFERENCES litmas(id),
  klasifikasi_id INTEGER REFERENCES klasifikasi_risiko(id),
  sidang_tpp_id INTEGER REFERENCES sidang_tpp(id),
  status TEXT NOT NULL DEFAULT 'DIAJUKAN' CHECK (status IN ('DIAJUKAN','REASSESSMENT_SELESAI','TPP_SELESAI','SELESAI')),
  catatan TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS program_pengakhiran (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  kedudukan_id INTEGER REFERENCES kedudukan_hukum(id),
  transisi_id INTEGER REFERENCES transisi_tahap(id),
  matriks TEXT,
  sidang_tpp_id INTEGER REFERENCES sidang_tpp(id),
  keputusan_tpp TEXT,
  status TEXT NOT NULL DEFAULT 'DISUSUN' CHECK (status IN ('DISUSUN','DIAJUKAN_TPP','DISETUJUI','DITOLAK')),
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS kelompok_layanan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tingkat TEXT NOT NULL CHECK (tingkat IN ('WILAYAH','UPT')),
  nama TEXT NOT NULL,
  no_sk TEXT,
  tgl_sk TEXT,
  ketua TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS kelompok_anggota (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kelompok_id INTEGER NOT NULL REFERENCES kelompok_layanan(id) ON DELETE CASCADE,
  unsur TEXT NOT NULL,
  nama_anggota TEXT,
  peran TEXT,
  kontak TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS kelompok_rapat (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kelompok_id INTEGER NOT NULL REFERENCES kelompok_layanan(id) ON DELETE CASCADE,
  tanggal TEXT NOT NULL,
  agenda TEXT,
  hasil TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS kelompok_info_klien (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kelompok_id INTEGER NOT NULL REFERENCES kelompok_layanan(id) ON DELETE CASCADE,
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  tingkat_info TEXT NOT NULL CHECK (tingkat_info IN ('KELURAHAN','KECAMATAN','KOTA')),
  keterangan TEXT,
  tgl_lapor TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS orientasi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  registrasi_id INTEGER REFERENCES registrasi(id),
  tgl_orientasi TEXT,
  hak_dijelaskan INTEGER NOT NULL DEFAULT 0,
  kewajiban_dijelaskan INTEGER NOT NULL DEFAULT 0,
  larangan_dijelaskan INTEGER NOT NULL DEFAULT 0,
  sanksi_dijelaskan INTEGER NOT NULL DEFAULT 0,
  pernyataan_kesanggupan INTEGER NOT NULL DEFAULT 0,
  saksi_penjamin TEXT,
  saksi_pk TEXT,
  dikukuhkan_kepala INTEGER NOT NULL DEFAULT 0,
  no_kartu_pembimbingan TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS after_care (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  kedudukan_id INTEGER REFERENCES kedudukan_hukum(id),
  tgl_mulai TEXT,
  tgl_akhir TEXT,
  no_sk_kepala TEXT NOT NULL,
  pk_id INTEGER REFERENCES users(id),
  catatan_khusus TEXT,
  status TEXT NOT NULL DEFAULT 'Aktif' CHECK (status IN ('Aktif','Selesai')),
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS rencana_program (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  kedudukan_id INTEGER REFERENCES kedudukan_hukum(id),
  isi_program TEXT,
  status TEXT NOT NULL DEFAULT 'DISUSUN' CHECK (status IN ('DISUSUN','DIAJUKAN_TPP','DISETUJUI_TPP','DIKUKUHKAN')),
  sidang_tpp_id INTEGER REFERENCES sidang_tpp(id),
  tgl_pengukuhan TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS kontrak_bimbingan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  rencana_program_id INTEGER REFERENCES rencana_program(id),
  tgl_kontrak TEXT,
  isi TEXT,
  persetujuan_klien INTEGER NOT NULL DEFAULT 0,
  saksi_penjamin TEXT,
  saksi_masyarakat TEXT,
  status TEXT NOT NULL DEFAULT 'Aktif' CHECK (status IN ('Aktif','Berakhir')),
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

-- Revisi v1.6 (2 Des 2026, Fayhsa): Anev Litmas — gerbang sebelum Sidang TPP.
-- Satu Litmas bisa punya riwayat anev berulang; yang berlaku hasil terakhir.
CREATE TABLE IF NOT EXISTS anev_litmas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  litmas_id INTEGER NOT NULL REFERENCES litmas(id) ON DELETE CASCADE,
  pemeriksa_id INTEGER NOT NULL REFERENCES users(id),
  hasil TEXT NOT NULL CHECK (hasil IN ('LAYAK_SIDANG','PERLU_PERBAIKAN')),
  catatan TEXT,
  versi_diperiksa INTEGER,
  tgl_periksa TEXT NOT NULL DEFAULT (date('now','localtime')),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

-- Revisi v1.6 (2 Des 2026, Fayhsa): Finalisasi Laporan pasca-TPP.
-- Laporan hasil TPP dikirim via Srikandi (di luar Monalisa; Monalisa hanya
-- mencatat pengiriman), lalu PDF bertandatangan Kepala diunggah kembali +
-- nomor surat keluar. Satu sidang = satu finalisasi. Berlaku untuk SEMUA
-- hasil sidang yang sudah diputuskan (disetujui maupun ditolak).
CREATE TABLE IF NOT EXISTS finalisasi_laporan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sidang_id INTEGER NOT NULL UNIQUE REFERENCES sidang_tpp(id) ON DELETE CASCADE,
  litmas_id INTEGER REFERENCES litmas(id),
  status TEXT NOT NULL DEFAULT 'DRAFT_FINALISASI' CHECK (status IN ('DRAFT_FINALISASI','DIKIRIM_SRIKANDI','MENUNGGU_TTD','SELESAI')),
  tgl_kirim_srikandi TEXT,
  dikirim_oleh INTEGER REFERENCES users(id),
  nomor_surat_keluar TEXT,
  perihal TEXT,
  dokumen_id INTEGER REFERENCES dokumen(id),
  tgl_upload TEXT,
  diupload_oleh INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

-- v1.52 — finalisasi per peserta: satu surat (finalisasi_laporan)
-- bisa memuat banyak peserta secara eksplisit; peserta yang tidak
-- dipilih tidak ikut dianggap terkirim Srikandi.
CREATE TABLE IF NOT EXISTS finalisasi_peserta (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  finalisasi_id INTEGER NOT NULL REFERENCES finalisasi_laporan(id) ON DELETE CASCADE,
  sidang_klien_id INTEGER NOT NULL UNIQUE REFERENCES sidang_klien(id) ON DELETE CASCADE,
  litmas_id INTEGER REFERENCES litmas(id),
  klien_id INTEGER REFERENCES klien(id),
  status TEXT NOT NULL DEFAULT 'DRAFT_FINALISASI' CHECK (status IN ('DRAFT_FINALISASI','DIKIRIM_SRIKANDI','MENUNGGU_TTD','SELESAI')),
  tgl_kirim_srikandi TEXT,
  dikirim_oleh INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
CREATE INDEX IF NOT EXISTS idx_finalisasi_peserta_finalisasi ON finalisasi_peserta(finalisasi_id);
CREATE INDEX IF NOT EXISTS idx_finalisasi_peserta_litmas ON finalisasi_peserta(litmas_id);

-- v1.7 — Matriks Hak Akses (Fayhsa, 2 Des 2026): aturan hardcode dipindah
-- ke tabel; seed dilakukan migrateV17() di server.js (hanya bila kosong).
CREATE TABLE IF NOT EXISTS hak_akses (
  modul TEXT NOT NULL,
  peran TEXT NOT NULL CHECK (peran IN ('KEPALA','KASI','KASUBSI_REGISTRASI','KASUBSI_BIMKEMAS','KASUBSI_BIMKER','PK','PEGAWAI','ADMIN_TU')),
  boleh_lihat INTEGER NOT NULL DEFAULT 0,
  boleh_buat INTEGER NOT NULL DEFAULT 0,
  boleh_ubah INTEGER NOT NULL DEFAULT 0,
  boleh_hapus INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (modul, peran)
);

CREATE INDEX IF NOT EXISTS idx_izin_klien ON izin(klien_id);
CREATE INDEX IF NOT EXISTS idx_izin_status ON izin(status);
CREATE INDEX IF NOT EXISTS idx_pengawasan_klien ON pengawasan(klien_id);
CREATE INDEX IF NOT EXISTS idx_pemanggilan_klien ON pemanggilan(klien_id);
CREATE INDEX IF NOT EXISTS idx_tim_klien ON tim_pengawasan(klien_id);
CREATE INDEX IF NOT EXISTS idx_klasifikasi_klien ON klasifikasi_risiko(klien_id);
CREATE INDEX IF NOT EXISTS idx_transisi_klien ON transisi_tahap(klien_id);
CREATE INDEX IF NOT EXISTS idx_kelompok_anggota ON kelompok_anggota(kelompok_id);
CREATE INDEX IF NOT EXISTS idx_kelompok_info ON kelompok_info_klien(klien_id);
CREATE INDEX IF NOT EXISTS idx_orientasi_klien ON orientasi(klien_id);
CREATE INDEX IF NOT EXISTS idx_after_care_klien ON after_care(klien_id);
CREATE INDEX IF NOT EXISTS idx_rencana_klien ON rencana_program(klien_id);
CREATE INDEX IF NOT EXISTS idx_kontrak_klien ON kontrak_bimbingan(klien_id);
CREATE INDEX IF NOT EXISTS idx_anev_litmas ON anev_litmas(litmas_id, id);
CREATE INDEX IF NOT EXISTS idx_finalisasi_sidang ON finalisasi_laporan(sidang_id);

-- ============ v1.9 (Data Perlu Perbaikan) ============
-- Baris-baris impor yang dipisah konverter v1.5 karena tidak bisa
-- diputuskan mesin (nama sama tanpa tgl lahir, nama kosong, no register
-- tidak ditemukan). Satu baris = satu baris CSV manual; data_json memuat
-- seluruh baris terkonversi (legacy_json sebagai objek bersarang).
-- Baris di sini TIDAK mengubah data klien/Litmas/sidang yang sudah ada —
-- data baru terbentuk hanya lewat aksi "Terapkan" di aplikasi.
CREATE TABLE IF NOT EXISTS perbaikan_data (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  jenis TEXT NOT NULL CHECK (jenis IN ('KLIEN','LITMAS','SIDANG_TPP','KEDUDUKAN')),
  status TEXT NOT NULL DEFAULT 'MENUNGGU' CHECK (status IN ('MENUNGGU','DIPERBAIKI','DITOLAK')),
  alasan TEXT NOT NULL,
  data_json TEXT NOT NULL,
  sumber TEXT,
  nama TEXT,
  no_register TEXT,
  hasil_json TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  diperbaiki_oleh INTEGER REFERENCES users(id),
  tgl_perbaiki TEXT,
  catatan_perbaikan TEXT
);

CREATE INDEX IF NOT EXISTS idx_perbaikan_jenis ON perbaikan_data(jenis);
CREATE INDEX IF NOT EXISTS idx_perbaikan_status ON perbaikan_data(status);
CREATE INDEX IF NOT EXISTS idx_perbaikan_nama ON perbaikan_data(nama);
CREATE INDEX IF NOT EXISTS idx_perbaikan_no_register ON perbaikan_data(no_register);

-- ============ v1.10 (Fungsi Tugas) ============
-- Hak akses dibedakan per TUGAS/FUNGSI (keputusan Fayhsa 2 Des 2026
-- 12:58 + 13:00 WIB, dikonfirmasi 16:27-16:28 WIB). Satu pegawai boleh
-- pegang lebih dari satu fungsi; hak efektif = gabungan (union) matriks
-- peran v1.7 + fungsi yang dipegang. Fungsi hanya MENAMBAH izin.
-- PEJABAT + TUGAS_PK otomatis dari jabatan (kolom otomatis=1); 5 fungsi
-- lain di-assign manual oleh Admin TU. Modul 'users' & 'hak-akses'
-- tidak bisa diberikan lewat fungsi; hapus tidak pernah lewat fungsi.
CREATE TABLE IF NOT EXISTS fungsi_tugas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kode TEXT NOT NULL UNIQUE,
  nama TEXT NOT NULL,
  deskripsi TEXT,
  otomatis INTEGER NOT NULL DEFAULT 0,
  aktif INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS user_fungsi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  fungsi_id INTEGER NOT NULL REFERENCES fungsi_tugas(id),
  diberikan_oleh INTEGER REFERENCES users(id),
  tgl_diberikan TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  UNIQUE(user_id, fungsi_id)
);

CREATE TABLE IF NOT EXISTS fungsi_hak (
  fungsi_id INTEGER NOT NULL REFERENCES fungsi_tugas(id),
  modul TEXT NOT NULL,
  boleh_lihat INTEGER NOT NULL DEFAULT 0,
  boleh_submit INTEGER NOT NULL DEFAULT 0,
  boleh_edit INTEGER NOT NULL DEFAULT 0,
  boleh_hapus INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (fungsi_id, modul)
);

CREATE INDEX IF NOT EXISTS idx_user_fungsi_user ON user_fungsi(user_id);
CREATE INDEX IF NOT EXISTS idx_user_fungsi_fungsi ON user_fungsi(fungsi_id);

-- ============ v1.11 (Alur Otomatis + Monitoring Real-Time) ============
-- Satu usulan/layanan = satu alur kasus (registrasi → surat tugas →
-- pelaksanaan → anev → sidang TPP → finalisasi Srikandi → selesai).
-- Seed + backfill dilakukan migrateV111() di server.js.
CREATE TABLE IF NOT EXISTS alur_kasus (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  klien_id INTEGER REFERENCES klien(id),
  registrasi_id INTEGER REFERENCES registrasi(id),
  kedudukan_id INTEGER REFERENCES kedudukan_hukum(id),
  litmas_id INTEGER REFERENCES litmas(id) UNIQUE,
  jenis_usulan TEXT NOT NULL,
  tahap TEXT NOT NULL DEFAULT 'USULAN_MASUK' CHECK (tahap IN ('USULAN_MASUK','REGISTRASI','PENJAMIN','LAYANAN','SURAT_TUGAS','PELAKSANAAN','LITMAS_SELESAI','ANEV','ANTRIAN_TPP','SIDANG_TPP','FINALISASI','SELESAI','DITOLAK','PERLU_PERBAIKAN')),
  status TEXT NOT NULL DEFAULT 'BERJALAN' CHECK (status IN ('BERJALAN','SELESAI','DITOLAK')),
  pk_id INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS alur_event (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  alur_id INTEGER NOT NULL REFERENCES alur_kasus(id),
  jenis TEXT NOT NULL,
  judul TEXT NOT NULL,
  catatan TEXT,
  actor_id INTEGER REFERENCES users(id),
  ref_tabel TEXT,
  ref_id INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS surat_tugas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nomor TEXT NOT NULL UNIQUE,
  alur_id INTEGER NOT NULL REFERENCES alur_kasus(id),
  klien_id INTEGER REFERENCES klien(id),
  pk_id INTEGER REFERENCES users(id),
  jenis_layanan TEXT,
  tgl_terbit TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  deadline TEXT,
  diterbitkan_oleh INTEGER REFERENCES users(id),
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','TERBIT')),
  template_version TEXT NOT NULL DEFAULT 'v1.11-draft'
);

CREATE TABLE IF NOT EXISTS bukti_pelaksanaan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  alur_id INTEGER NOT NULL REFERENCES alur_kasus(id),
  tugas_id INTEGER REFERENCES tugas_pk(id),
  jenis TEXT NOT NULL CHECK (jenis IN ('MULAI_KERJA','DOKUMEN','CATATAN','LITMAS')),
  judul TEXT NOT NULL,
  catatan TEXT,
  dokumen_id INTEGER REFERENCES dokumen(id),
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS anev_penugasan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  litmas_id INTEGER NOT NULL REFERENCES litmas(id),
  pemeriksa_id INTEGER NOT NULL REFERENCES users(id),
  ditugaskan_oleh INTEGER REFERENCES users(id),
  tgl_ditugaskan TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  status TEXT NOT NULL DEFAULT 'DITUGASKAN' CHECK (status IN ('DITUGASKAN','SELESAI','DIBATALKAN'))
);

CREATE INDEX IF NOT EXISTS idx_alur_klien ON alur_kasus(klien_id);
CREATE INDEX IF NOT EXISTS idx_alur_tahap ON alur_kasus(tahap);
CREATE INDEX IF NOT EXISTS idx_alur_pk ON alur_kasus(pk_id);
CREATE INDEX IF NOT EXISTS idx_alur_event_alur ON alur_event(alur_id);
CREATE INDEX IF NOT EXISTS idx_surat_tugas_alur ON surat_tugas(alur_id);
CREATE INDEX IF NOT EXISTS idx_bukti_alur ON bukti_pelaksanaan(alur_id);
CREATE INDEX IF NOT EXISTS idx_anev_tugas_litmas ON anev_penugasan(litmas_id);

-- v1.87: Audit Log — tracing perubahan semua user (khusus Admin TU).
-- Diisi middleware mutasi sukses + login/logout; nilai sensitif
-- (password/token/NIK/nomor HP) tidak pernah disimpan di sini.
CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now','localtime')),
  user_id INTEGER,
  user_nama TEXT,
  user_peran TEXT,
  aksi TEXT NOT NULL,
  modul TEXT NOT NULL,
  entitas_id TEXT,
  entitas_label TEXT,
  detail TEXT,
  metode TEXT,
  jalur TEXT,
  status_http INTEGER,
  ip TEXT,
  user_agent TEXT
);
CREATE INDEX IF NOT EXISTS idx_audit_log_waktu ON audit_log(created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_user ON audit_log(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_modul ON audit_log(modul, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_aksi ON audit_log(aksi, created_at DESC);
-- v1.89 — indeks performa loading (cermin migrateV189 server.js)
CREATE INDEX IF NOT EXISTS idx_dokumen_litmas_jenis ON dokumen(litmas_id, jenis, id);
CREATE INDEX IF NOT EXISTS idx_dokumen_klien_jenis ON dokumen(klien_id, jenis, id);
CREATE INDEX IF NOT EXISTS idx_finalisasi_peserta_litmas_status ON finalisasi_peserta(litmas_id, status);
CREATE INDEX IF NOT EXISTS idx_tugas_pk_status189 ON tugas_pk(pk_id, status);
CREATE INDEX IF NOT EXISTS idx_sidang_klien_sidang_cast ON sidang_klien(CAST(sidang_id AS INTEGER), keputusan);
CREATE INDEX IF NOT EXISTS idx_sidang_klien_klien_cast ON sidang_klien(CAST(klien_id AS INTEGER));

-- v4.68 — Laporan pendampingan diisi PK langsung di sistem,
-- digenerate PDF-nya (tanpa upload manual/Srikandi); FINAL
-- bernomor Buku Surat Keluar PK.07.02 menutup alur otomatis.
CREATE TABLE IF NOT EXISTS laporan_pendampingan_v468 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tugas_id INTEGER, pendampingan_id INTEGER,
  klien_id INTEGER, kedudukan_id INTEGER,
  status TEXT NOT NULL DEFAULT 'DRAFT'
    CHECK (status IN ('DRAFT','FINAL')),
  nomor_laporan TEXT, buku_id INTEGER,
  tahap TEXT, tanggal_pemeriksaan TEXT,
  tempat_pemeriksaan TEXT, instansi TEXT,
  pihak_hadir TEXT, hasil_pemeriksaan TEXT,
  kondisi_anak TEXT, tindak_lanjut TEXT, dasar_hukum TEXT,
  hasil_ringkas TEXT,
  dibuat_oleh INTEGER, final_pada TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
CREATE INDEX IF NOT EXISTS idx_lap_pdp_tugas
  ON laporan_pendampingan_v468(tugas_id, status);
CREATE INDEX IF NOT EXISTS idx_lap_pdp_episode
  ON laporan_pendampingan_v468(kedudukan_id, klien_id, status);
