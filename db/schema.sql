-- MONALISA — Skema database SQLite
-- Bapas Kelas I Jakarta Barat | UU 22/2022, UU 11/2012, KUHP UU 1/2023, KUHAP UU 20/2025
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  nama TEXT NOT NULL,
  peran TEXT NOT NULL CHECK (peran IN ('KEPALA','KASI','KASUBSI_REGISTRASI','KASUBSI_BIMKEMAS','KASUBSI_BIMKER','PK','ADMIN_TU')),
  seksi TEXT NOT NULL DEFAULT 'UMUM' CHECK (seksi IN ('UMUM','BKD','BKA')),
  aktif INTEGER NOT NULL DEFAULT 1,
  must_change_password INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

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
  updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS litmas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  no_permintaan TEXT,
  pemohon TEXT,
  tgl_permintaan TEXT,
  deadline TEXT,
  pk_id INTEGER REFERENCES users(id),
  jalur_kuhap TEXT,
  pasal54 TEXT,
  status TEXT NOT NULL DEFAULT 'Masuk',
  rekomendasi TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS jadwal (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  klien_id INTEGER NOT NULL REFERENCES klien(id) ON DELETE CASCADE,
  jenis TEXT NOT NULL CHECK (jenis IN ('Wajib Lapor','Home Visit','Konseling','Pendampingan','Sidang')),
  tanggal TEXT NOT NULL,
  keterangan TEXT,
  status TEXT NOT NULL DEFAULT 'Terjadwal',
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
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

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
  tempat TEXT,
  ketua TEXT,
  peserta TEXT,
  status TEXT NOT NULL DEFAULT 'Terjadwal' CHECK (status IN ('Terjadwal','Berlangsung','Selesai','Ditunda')),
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
  catatan_keputusan TEXT,
  tindak_lanjut TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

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
  status TEXT NOT NULL DEFAULT 'Aktif',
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
  jenis_masuk TEXT CHECK (jenis_masuk IN ('PERMINTAAN_LITMAS','PENYERAHAN_PUTUSAN','SK_PB','PELIMPAHAN','POS_BAPAS')),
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
  created_at TEXT DEFAULT (datetime('now','localtime'))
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
  created_at TEXT DEFAULT (datetime('now','localtime'))
);

CREATE INDEX IF NOT EXISTS idx_registrasi_tahap ON registrasi(tahap);
CREATE INDEX IF NOT EXISTS idx_registrasi_klien ON registrasi(klien_id);
CREATE INDEX IF NOT EXISTS idx_penjamin_klien ON penjamin(klien_id);
CREATE INDEX IF NOT EXISTS idx_tugas_pk ON tugas_pk(pk_id);
CREATE INDEX IF NOT EXISTS idx_tugas_klien ON tugas_pk(klien_id);
CREATE INDEX IF NOT EXISTS idx_tugas_status ON tugas_pk(status);
