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
