// MONALISA v1.6 — Bapas Kelas I Jakarta Barat
// Node.js + Express + SQLite (node:sqlite bawaan Node 22+, tanpa build step).
// UU 22/2022 Pemasyarakatan | UU 11/2012 SPPA | KUHP UU 1/2023 | KUHAP UU 20/2025
// v1.6: PAS-05.OT.02.02/2026 Pedoman Pengawasan + Standar Bimbingan 2016
// (izin luar kota/negeri, pengawasan 5 langkah, penindakan bertingkat,
// Tim Pengawasan kerja sosial, mesin tahap 1/4-3/4 + re-assessment,
// Kelompok Layanan, orientasi + kartu pembimbingan, After Care).
// v1.5: Migrasi data Bapas (klien, Litmas, Sidang TPP) + 6 data referensi.
// v1.4: Registrasi sebagai alur tersendiri (PAS-147/2025 + SE 208/2026).
// v1.3: Pedoman Standar Registrasi 2025 + SE Litmas PAS-1736.PK.07.01/2026
// (registrasi berbasis klien, Litmas living document, deadline hari kerja).
// Koreksi SE 208: Kepdirjen PAS-147.OT.02.02/2025 (3 Buku Register) +
// SE PAS-208.UM.01.01/2026 (pelimpahan, penyerahan/Pos Bapas, pengakhiran).
require('dotenv').config();
const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const { DatabaseSync } = require('node:sqlite');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
// v1.23 — dayjs (tanggal/deadline), Fuse (pencarian toleran typo),
// PapaParse (impor CSV). Versi browser yang sama disalin ke public/vendor/;
// nama/versi pustaka TIDAK boleh muncul di teks yang terlihat pengguna
// (AGENTS.md aturan 7).
// v1.24 — status klien HANYA turunan (keputusan Fayhsa 11 Des 2026 12:37 WIB):
// PUT /api/klien/:id/status DIHAPUS (diganti penolakan 410); status tersimpan
// tidak lagi dipakai tampilan/hitungan aktif-berakhir di mana pun —
// satu-satunya penulis status tersimpan adalah transisi sistem
// (aktifkanKedudukan, pengakhiran, penolakan, sidang, pembuatan/impor);
// gerbang k.status<>'Selesai' di klienAktifSQL DIPERTAHANKAN sebagai
// pengaman satu arah (lihat komentar di sana).
const dayjs = require('dayjs');
const Fuse = require('fuse.js');
const Papa = require('papaparse');
// v1.30 — pengingat WhatsApp (Fonnte) + sprint: template & pengiriman di
// modul terpisah supaya bisa diuji tanpa server.
// v1.32 — Ruang Admin Fonnte: Admin TU mengisi token di aplikasi (tabel
// pengaturan DB, server-side saja); token admin mengalahkan .env
// (FONNTE_TOKEN tetap cadangan). Tanpa token fitur nonaktif dan tidak
// ada panggilan keluar. Token tidak pernah dikirim utuh ke browser/log.
const fonnte = require('./lib/fonnte');
// v1.37 — integrasi sprint Google Docs (backend Apps Script milik
// Fayhsa): Monalisa mengirim data sprint minimal saat PK ditunjuk,
// backend mengembalikan URL + DOCX di jawaban permintaan yang sama
// (Monalisa lokal tidak bisa dijangkau callback cloud). Token rahasia
// server-side di tabel pengaturan; kegagalan tidak menggagalkan
// penunjukan dan sprint lokal v1.30 tetap cadangan.
const sprintApps = require('./lib/sprint-apps-script');
// v1.44 — referensi tindak pidana dua lapis Aktif/Historis (seed +
// rapikan nama duplikat + rencana penyesuaian data di modul terpisah
// supaya skrip penyesuaian memakai aturan yang sama persis).
const refTp = require('./lib/ref-tindak-pidana');
// v1.46 — config instansi (Multi-Bapas): identitas Bapas dari
// config-instansi.json lokal (tidak ter-push) atau bawaan Jakarta
// Barat persis perilaku lama. Satu sumber untuk kop surat/sprint,
// footer, nomor surat, template WhatsApp, wilayah, dan peta.
const configInstansi = require('./lib/config-instansi');
const INSTANSI = configInstansi.muatConfigInstansi(__dirname);
const crypto = require('crypto');

// v1.16 — kalender hari libur SKB 2026–2027 (libur nasional + cuti
// bersama; keputusan Fayhsa 12 Des 2026: cuti bersama = hari non-kerja).
// Satu sumber tanggal: hari-libur-skb-2026-2027.json di root repo,
// dibaca server saat start dan daftar tanggal yang sama disajikan ke
// browser lewat /hari-libur-skb.js (dimuat sebelum app.js), jadi hasil
// server dan cermin browser identik tanpa menggandakan tabel. Tahun di
// luar tabel berperilaku seperti sebelumnya (Sabtu/Minggu saja). Bila
// file tidak terbaca, server tetap jalan dengan Sabtu/Minggu saja dan
// peringatan hanya masuk log server.
const HARI_LIBUR_SKB = (() => {
  try {
    const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'hari-libur-skb-2026-2027.json'), 'utf8'));
    const tanggal = [];
    for (const [tahun, daftar] of Object.entries(data)) {
      if (!/^\d{4}$/.test(tahun) || !Array.isArray(daftar)) continue;
      for (const item of daftar) {
        const t = item && String(item.tanggal || '').slice(0, 10);
        if (/^\d{4}-\d{2}-\d{2}$/.test(t) && dayjs(t).isValid() && dayjs(t).format('YYYY-MM-DD') === t) tanggal.push(t);
      }
    }
    return [...new Set(tanggal)].sort();
  } catch (e) {
    console.log('v1.16 tabel hari libur tidak terbaca; hari kerja hanya melewati Sabtu/Minggu:', e.message);
    return [];
  }
})();
const HARI_LIBUR_SKB_SET = new Set(HARI_LIBUR_SKB);
function adalahHariKerja(d) {
  const hari = d.day(); // 0=Minggu, 6=Sabtu
  return hari !== 0 && hari !== 6 && !HARI_LIBUR_SKB_SET.has(d.format('YYYY-MM-DD'));
}

const PORT = process.env.PORT || 3000;
const app = express();
// v1.37 — callback sprint membawa DOCX base64; batas khusus jalur ini
// lebih besar dari batas umum. Error parse di jalur ini dijawab umum
// (tanpa detail internal, aturan 7).
app.use('/api/sprint/callback', express.json({ limit: '25mb' }));
app.use(express.json({ limit: '5mb' }));
app.use((err, req, res, next) => {
  // v1.47 — error parse/ukuran badan permintaan dijawab umum untuk
  // SEMUA jalur (tanpa stack/path/detail internal, aturan 7 AGENTS.md);
  // detail hanya masuk log server.
  if (err && (err.type === 'entity.too.large' || err.type === 'entity.parse.failed' || err instanceof SyntaxError)) {
    console.error('Permintaan tidak valid:', req.method, req.path, err.message);
    return res.status(400).json({ ok: false, error: 'Permintaan tidak valid' });
  }
  return next(err);
});
app.use(express.urlencoded({ extended: true }));
app.get('/hari-libur-skb.js', (req, res) => {
  res.type('application/javascript; charset=utf-8');
  res.set('Cache-Control', 'no-store');
  res.send(`window.HARI_LIBUR_SKB = ${JSON.stringify(HARI_LIBUR_SKB)};\n`);
});
app.use(session({
  secret: process.env.SESSION_SECRET || 'monalisa-dev-secret-ganti-di-env',
  resave: false, saveUninitialized: false,
  cookie: { httpOnly: true, maxAge: 12 * 60 * 60 * 1000 }
}));
// v1.46 — config instansi untuk browser (pola hari-libur-skb.js:
// dibaca server, disajikan sebagai window.INSTANSI sebelum app.js)
// dan halaman utama dengan identitas instansi terisi dari config
// yang sama, supaya judul/loading/footer/login/sidebar tidak lagi
// menyebut satu Bapas secara tertanam di index.html.
app.get('/config-instansi.js', (req, res) => {
  res.type('application/javascript; charset=utf-8');
  res.set('Cache-Control', 'no-store');
  res.send(`window.INSTANSI = ${JSON.stringify(configInstansi.configPublik(INSTANSI))};\n`);
});
function kirimIndexInstansi(req, res, next) {
  try {
    const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    let html = fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8');
    html = html
      .replaceAll('{{INSTANSI_NAMA_PANJANG}}', esc(INSTANSI.nama_panjang))
      .replaceAll('{{INSTANSI_NAMA_SINGKAT}}', esc(INSTANSI.nama_singkat))
      .replaceAll('{{INSTANSI_NAMA}}', esc(INSTANSI.nama));
    res.type('html').set('Cache-Control', 'no-store').send(html);
  } catch (e) { next(e); }
}
app.get(['/', '/index.html'], kirimIndexInstansi);
app.use(express.static(path.join(__dirname, 'public')));
// v1.43 — cache partisi keaktifan per scope (definisi + TTL di
// barisPartisiKlien): Beranda memuat dashboard+laporan+agenda
// berurutan, ketiganya berbagi satu hitungan partisi. Setiap
// permintaan tulis (bukan GET/HEAD/OPTIONS) membuang cache SEBELUM
// handler jalan, jadi angka sesudah mutasi tidak pernah basi;
// perubahan langsung ke berkas data di luar aplikasi terikat TTL
// pendek cache itu sendiri.
const cachePartisiKlien = new Map();
app.use((req, res, next) => {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) cachePartisiKlien.clear();
  next();
});

// ---------- Database ----------
fs.mkdirSync(path.join(__dirname, 'data'), { recursive: true });
fs.mkdirSync(path.join(__dirname, 'uploads'), { recursive: true });
const db = new DatabaseSync(path.join(__dirname, 'data', 'monalisa.db'));
db.exec('PRAGMA foreign_keys = ON');
// v1.43 — setelan baca per koneksi (tidak mengubah berkas data):
// cache halaman lebih besar + tabel sementara di memori supaya
// pindai agregat Beranda/Laporan tidak bolak-balik ke disk di HP.
try {
  db.exec('PRAGMA cache_size = -32000');
  db.exec('PRAGMA temp_store = MEMORY');
  db.exec('PRAGMA mmap_size = 268435456');
} catch (e) { /* setelan lama tetap jalan */ }
db.exec(fs.readFileSync(path.join(__dirname, 'db', 'schema.sql'), 'utf8'));

// Kedalaman transaksi reentrant (jalankanTransaksi di bawah) harus
// terinisialisasi SEBELUM migrasi mana pun jalan: backfill alur
// migrasi v1.11 memanggil jalankanTransaksi saat start, dan `let`
// yang dideklarasikan belakangan membuat start DB segar gagal
// dengan "Cannot access 'kedalamanTransaksi' before initialization"
// (temuan simulasi Fayhsa 14 Des 2026).
let kedalamanTransaksi = 0;

// v1.46 — wilayah kerja dari config instansi, HANYA bila file config
// ada (Bapas lain / instance kedua): provinsi/kota/kecamatan/kelurahan
// config ditambahkan idempoten menurut nama, data lama tidak dihapus
// atau diubah (nilai tersimpan tetap tampil walau tidak ada di daftar
// config). Tanpa file config fungsi ini tidak jalan sama sekali —
// seed.sql + migrasi kelurahan lama tetap sumber wilayah Jakarta
// Barat, jadi id kecamatan/kelurahan (dipakai GeoJSON peta) tidak
// bergeser. Urutan config = urutan id pada database kosong segar;
// berkas GeoJSON instansi harus memakai id yang sama.
function seedWilayahInstansi() {
  if (!INSTANSI.dari_file) return;
  const cariAtauBuat = (tabel, nama, kolomInduk, indukId) => {
    const ada = kolomInduk
      ? db.prepare(`SELECT id FROM ${tabel} WHERE LOWER(nama)=LOWER(?) AND ${kolomInduk}=?`).get(nama, indukId)
      : db.prepare(`SELECT id FROM ${tabel} WHERE LOWER(nama)=LOWER(?)`).get(nama);
    if (ada) return ada.id;
    const info = kolomInduk
      ? db.prepare(`INSERT INTO ${tabel} (nama, ${kolomInduk}) VALUES (?, ?)`).run(nama, indukId)
      : db.prepare(`INSERT INTO ${tabel} (nama) VALUES (?)`).run(nama);
    return info.lastInsertRowid;
  };
  const provinsiId = cariAtauBuat('provinsi', INSTANSI.provinsi, null, null);
  const kotaId = cariAtauBuat('kota', INSTANSI.kota, 'provinsi_id', provinsiId);
  for (const kec of INSTANSI.kecamatan) {
    const kecId = cariAtauBuat('kecamatan', kec.nama, 'kota_id', kotaId);
    for (const kel of kec.kelurahan || []) cariAtauBuat('kelurahan', kel, 'kecamatan_id', kecId);
  }
}
seedWilayahInstansi();

// ---------- Migrasi ringan v1.2 (idempotent) ----------
// schema.sql dieksekusi setiap start, jadi ALTER TABLE TIDAK boleh ada di sana.
// Fungsi ini mengecek kolom dulu via PRAGMA table_info, lalu menambah yang belum ada.
function migrateV12() {
  const cols = (t) => db.prepare(`PRAGMA table_info(${t})`).all().map(c => c.name);
  const addCol = (t, col, def) => {
    if (!cols(t).includes(col)) {
      db.exec(`ALTER TABLE ${t} ADD COLUMN ${col} ${def}`);
      console.log(`Migrasi v1.2: ${t}.${col} ditambahkan`);
    }
  };
  addCol('pelanggaran', 'tingkat', 'TEXT');
  addCol('program_kerja', 'tgl_mulai', 'TEXT');
  addCol('program_kerja', 'tgl_selesai', 'TEXT');
  addCol('program_kerja', 'penyelenggara', 'TEXT');
}
migrateV12();

// ---------- Migrasi ringan v1.3 (idempotent, pola migrateV12) ----------
// seed.sql hanya jalan saat database baru dibuat; migrate ini memastikan
// database LAMA (sudah ada sebelum v1.3) juga mendapat kolom & referensi baru.
function migrateV13() {
  const cols = (t) => db.prepare(`PRAGMA table_info(${t})`).all().map(c => c.name);
  const addCol = (t, col, def) => {
    if (!cols(t).includes(col)) {
      db.exec(`ALTER TABLE ${t} ADD COLUMN ${col} ${def}`);
      console.log(`Migrasi v1.3: ${t}.${col} ditambahkan`);
    }
  };
  // Klien — field registrasi Pedoman Standar Registrasi (Bab II B. Pendaftaran)
  // + alur penerimaan (tgl_terima/daftar/tunjuk_pk/pengenalan) + Buku Register.
  addCol('klien', 'tempat_lahir', 'TEXT');
  addCol('klien', 'kewarganegaraan', 'TEXT');
  addCol('klien', 'agama', 'TEXT');
  addCol('klien', 'pekerjaan', 'TEXT');
  addCol('klien', 'pendidikan_terakhir', 'TEXT');
  addCol('klien', 'lama_pidana', 'TEXT');
  addCol('klien', 'instansi_penahan', 'TEXT');
  addCol('klien', 'perkara_lain', 'INTEGER');
  addCol('klien', 'perkara_lain_rincian', 'TEXT');
  addCol('klien', 'residivis', 'INTEGER');
  addCol('klien', 'riwayat_medis', 'TEXT');
  addCol('klien', 'tgl_terima', 'TEXT');
  addCol('klien', 'tgl_daftar', 'TEXT');
  addCol('klien', 'tgl_tunjuk_pk', 'TEXT');
  addCol('klien', 'tgl_pengenalan', 'TEXT');
  addCol('klien', 'no_laporan_polisi', 'TEXT');
  addCol('klien', 'no_putusan', 'TEXT');
  addCol('klien', 'tgl_putusan', 'TEXT');
  addCol('klien', 'hasil_putusan', 'TEXT');
  addCol('klien', 'identitas_aparat', 'TEXT');
  addCol('klien', 'tuntutan', 'TEXT');
  addCol('klien', 'hasil_diversi', 'TEXT');
  addCol('klien', 'lembaga_rujukan', 'TEXT');
  addCol('klien', 'barang_bukti', 'TEXT');
  addCol('klien', 'kode_buku', 'TEXT');
  addCol('klien', 'no_urut_buku', 'INTEGER');
  // v1.3 koreksi SE PAS-208.UM.01.01/2026 — Penyerahan & Pos Bapas.
  // v1.29 — jenis penyerahan dipecah Litmas vs Pendampingan
  // (rancangan §2.5): nilai lama LITMAS_PENDAMPINGAN dihapus,
  // diganti LITMAS + PENDAMPINGAN (total 5 opsi). DB lama yang
  // sudah punya CHECK lama dibangun ulang migrateV129.
  addCol('klien', 'jenis_penyerahan', "TEXT CHECK (jenis_penyerahan IN ('LITMAS','PENDAMPINGAN','PUTUSAN_HAKIM','SK_PB','PELIMPAHAN'))");
  addCol('klien', 'lokasi_serah_terima', "TEXT CHECK (lokasi_serah_terima IN ('Bapas Induk','Pos Bapas'))");
  addCol('klien', 'wajib_sidik_jari', 'INTEGER DEFAULT 0');
  addCol('klien', 'buku_bantu', 'TEXT');
  addCol('klien', 'tgl_serah_terima_pos', 'TEXT');
  addCol('klien', 'pernyataan_kesanggupan', 'INTEGER DEFAULT 0');
  addCol('klien', 'pernyataan_kesanggupan_tgl', 'TEXT');
  addCol('klien', 'tgl_pemberitahuan_putusan', 'TEXT');
  addCol('klien', 'tgl_batas_lapor_diri', 'TEXT');
  // v1.3 koreksi SE 208 — Pengakhiran.
  addCol('klien', 'alasan_pengakhiran', "TEXT CHECK (alasan_pengakhiran IN ('Selesai','Cabut','Meninggal','Pindah'))");
  addCol('klien', 'tgl_pengakhiran', 'TEXT');
  // Litmas — living document (SE PAS-1736.PK.07.01/2026)
  addCol('litmas', 'jenis_litmas', 'TEXT');
  addCol('litmas', 'tgl_diterima', 'TEXT');
  addCol('litmas', 'kelengkapan', 'TEXT');
  addCol('litmas', 'alasan_penolakan', 'TEXT');
  addCol('litmas', 'penilaian_mutu', 'TEXT');
  addCol('litmas', 'deadline_alasan', 'TEXT');
  addCol('litmas', 'penjamin_nama', 'TEXT');
  addCol('litmas', 'penjamin_hubungan', 'TEXT');
  addCol('litmas', 'penjamin_ktp', 'TEXT');
  addCol('litmas', 'penjamin_kk', 'TEXT');
  addCol('litmas', 'penjamin_alamat', 'TEXT');
  addCol('litmas', 'penjamin_pernyataan', 'INTEGER');
  // v1.3 koreksi SE 208 — Litmas antar-Bapas + penggalian data.
  addCol('litmas', 'bapas_asal', 'TEXT');
  addCol('litmas', 'bapas_tujuan', 'TEXT');
  addCol('litmas', 'deadline_pemenuhan_data', 'TEXT');
  addCol('litmas', 'penggalian_penjamin', 'TEXT');
  addCol('litmas', 'penggalian_masyarakat', 'TEXT');
  addCol('litmas', 'penggalian_pemerintah', 'TEXT');
  addCol('litmas', 'penggalian_lain', 'TEXT');
  addCol('litmas', 'penjamin_tempat_tgl_lahir', 'TEXT');
  addCol('litmas', 'penjamin_telp', 'TEXT');
  // Referensi jenis Litmas Jakbar — sama isinya dengan db/seed.sql (INSERT OR IGNORE).
  const jenisLitmasSeed = [
    ['DIVERSI', 'Diversi', 3, 'PRA_AJUDIKASI', 'Anak'],
    ['SIDANG', 'Sidang Pengadilan', 3, 'AJUDIKASI', 'Anak'],
    ['DIVERSI_PENGADILAN', 'Diversi Pengadilan', 3, 'AJUDIKASI', 'Anak'],
    ['PERADILAN_ANAK', 'Peradilan Anak', 3, 'PRA_AJUDIKASI', 'Anak'],
    ['ANAK_DI_BAWAH_12', 'Anak di Bawah 12 Tahun', 3, 'PRA_AJUDIKASI', 'Anak'],
    ['PERAWATAN_LPAS', 'Perawatan di LPAS', 3, 'PRA_AJUDIKASI', 'Anak'],
    ['PEMBINAAN_LPKA', 'Pembinaan di LPKA', 7, 'PASCA_AJUDIKASI', 'Anak'],
    ['SAKSI_KORBAN', 'Saksi/Korban', 7, 'PASCA_AJUDIKASI', 'Umum'],
    ['ASIMILASI_PIHAK3', 'Asimilasi Pihak Ke-3', 7, 'PASCA_AJUDIKASI', 'Umum'],
    ['CUTI_KELUARGA', 'Cuti Mengunjungi Keluarga', 7, 'PASCA_AJUDIKASI', 'Umum'],
    ['ASIMILASI_NON_PIHAK3', 'Asimilasi Non-Pihak Ke-3', 7, 'PASCA_AJUDIKASI', 'Umum'],
    ['ASIMILASI', 'Asimilasi', 7, 'PASCA_AJUDIKASI', 'Umum'],
    ['PB', 'Pembebasan Bersyarat (PB)', 7, 'PASCA_AJUDIKASI', 'Dewasa'],
    ['CB', 'Cuti Bersyarat (CB)', 7, 'PASCA_AJUDIKASI', 'Dewasa'],
    ['CMB', 'Cuti Menjelang Bebas (CMB)', 7, 'PASCA_AJUDIKASI', 'Dewasa'],
    ['MUTASI', 'Mutasi/Pindah', 7, 'PASCA_AJUDIKASI', 'Umum'],
    ['PEMBIMBINGAN_AWAL', 'Pembimbingan Tahap Awal', 7, 'PASCA_AJUDIKASI', 'Umum'],
    ['PERADILAN_DEWASA', 'Proses Peradilan Dewasa', 7, 'AJUDIKASI', 'Dewasa'],
    ['PELAYANAN_RUTAN', 'Pelayanan Rutan', 7, 'PASCA_AJUDIKASI', 'Dewasa'],
    ['PEMBINAAN_AWAL', 'Pembinaan Awal', 7, 'PASCA_AJUDIKASI', 'Umum'],
    ['PRA_PENUNTUTAN', 'Pra-Penuntutan', 7, 'PRA_AJUDIKASI', 'Dewasa'],
    ['PENDAMPINGAN', 'Pendampingan', 7, 'PRA_AJUDIKASI', 'Umum'],
    // v1.3 koreksi SE 208 — Litmas Antar-Bapas. hari_kerja di tabel satu angka
    // (7); pengecualian anak (3 hari) ditangani di kode hariKerjaJenis().
    ['ANTAR_BAPAS', 'Litmas Antar-Bapas', 7, 'PASCA_AJUDIKASI', 'Umum'],
  ];
  const insJenis = db.prepare('INSERT OR IGNORE INTO jenis_litmas (kode,nama,hari_kerja,tahap,kategori) VALUES (?,?,?,?,?)');
  for (const row of jenisLitmasSeed) insJenis.run(...row);
  // Backfill Buku Register 3 buku (PAS-147.OT.02.02/2025) untuk data lama yang
  // kode_buku-nya masih NULL: dari kategorinya saja (Anak -> ANAK,
  // Dewasa -> DEWASA; aturan usia <12 TIDAK diterapkan retroaktif),
  // no_urut_buku berurutan per buku menurut id.
  db.exec(`UPDATE klien SET kode_buku = CASE WHEN kategori='Anak' THEN 'ANAK' ELSE 'DEWASA' END WHERE kode_buku IS NULL`);
  db.exec(`UPDATE klien SET no_urut_buku = (SELECT COUNT(*) FROM klien k2 WHERE k2.kode_buku = klien.kode_buku AND k2.id <= klien.id) WHERE no_urut_buku IS NULL AND kode_buku IS NOT NULL`);
}
migrateV13();

// ---------- Migrasi ringan v1.4 (idempotent, pola migrateV12/V13) ----------
// (a) litmas.siap_review — penanda Litmas siap di-review setelah tugas PK
//     untuk Litmas itu selesai (PUT /api/tugas/:id). TIDAK mengubah status
//     Litmas; PK tetap yang memperbarui Litmasnya sendiri.
// (b) TIDAK ada backfill registrasi untuk klien lama: klien tanpa baris
//     registrasi tetap tampil di Daftar Klien (filter NOT EXISTS di
//     GET /api/klien hanya menyembunyikan klien yang punya registrasi aktif).
function migrateV14() {
  const cols = (t) => db.prepare(`PRAGMA table_info(${t})`).all().map(c => c.name);
  const addCol = (t, col, def) => {
    if (!cols(t).includes(col)) {
      db.exec(`ALTER TABLE ${t} ADD COLUMN ${col} ${def}`);
      console.log(`Migrasi v1.4: ${t}.${col} ditambahkan`);
    }
  };
  addCol('litmas', 'siap_review', 'INTEGER DEFAULT 0');
}
migrateV14();

// ---------- Migrasi ringan v1.5 (idempotent, pola migrateV12/V13/V14) ----------
// Migrasi data historis Bapas Jakbar (Excel pembimbingan 5.936 baris +
// Litmas 11.314 baris, Des 2026):
// (a) Kolom legacy di klien: no_register_lama (nomor register Excel lama,
//     TIDAK unik — 60 nomor dipakai >1 orang), no_register_litmas_lama,
//     no_sk/tgl_sk, vonis, no_eksekusi/tgl_eksekusi, tahap_bimbingan
//     (ringkasan tahap terjauh), legacy_json (seluruh sisa kolom sumber
//     sebagai JSON — tidak ada data yang dibuang), + legacy_json di
//     kedudukan_hukum (detail per episode/program) dan litmas.
// (b) Jenis Litmas baru dari file Litmas: ASESMEN, PERUBAHAN_PIDANA, GRASI
//     (7 hari kerja, PASCA_AJUDIKASI; perlu konfirmasi Fayhsa).
// (c) Referensi tindak pidana dari kedua file sumber (nama kanonik,
//     jumlah gabungan >= 10; 'Narkotika' dsb. belum ada di seed).
// (d) 56 kelurahan Jakarta Barat (mayoritas data sumber; kecamatan 8 yang
//     sudah ada). Kelurahan di luar Jakbar / ambigu tidak di-seed —
//     resolveRef mengembalikan null dan nilai aslinya tetap di legacy_json.
function migrateV15() {
  const cols = (t) => db.prepare(`PRAGMA table_info(${t})`).all().map(c => c.name);
  const addCol = (t, col, def) => {
    if (!cols(t).includes(col)) {
      db.exec(`ALTER TABLE ${t} ADD COLUMN ${col} ${def}`);
      console.log(`Migrasi v1.5: ${t}.${col} ditambahkan`);
    }
  };
  addCol('klien', 'no_register_lama', 'TEXT');
  addCol('klien', 'no_register_litmas_lama', 'TEXT');
  addCol('klien', 'no_sk', 'TEXT');
  addCol('klien', 'tgl_sk', 'TEXT');
  addCol('klien', 'vonis', 'TEXT');
  addCol('klien', 'no_eksekusi', 'TEXT');
  addCol('klien', 'tgl_eksekusi', 'TEXT');
  addCol('klien', 'tahap_bimbingan', 'TEXT');
  addCol('klien', 'legacy_json', 'TEXT');
  addCol('kedudukan_hukum', 'legacy_json', 'TEXT');
  // v1.5 revisi: no_register_lama per episode (kedudukan) — dipakai pelindung
  // impor ulang: satu episode dikenali dari (program + tgl_mulai) ATAU
  // (program + no_register_lama). Nomor register lama TIDAK unik secara
  // global (60 nomor dipakai >1 orang), jadi selalu dipasangkan klien_id.
  addCol('kedudukan_hukum', 'no_register_lama', 'TEXT');
  addCol('litmas', 'legacy_json', 'TEXT');
  try { db.exec('CREATE INDEX IF NOT EXISTS idx_klien_no_register_lama ON klien(no_register_lama)'); } catch (e) { /* abaikan */ }
  // (b) jenis Litmas baru.
  const jenisBaru = [
    ['ASESMEN', 'Asesmen', 7, 'PASCA_AJUDIKASI', 'Umum'],
    ['PERUBAHAN_PIDANA', 'Perubahan Pidana', 7, 'PASCA_AJUDIKASI', 'Umum'],
    ['GRASI', 'Grasi', 7, 'PASCA_AJUDIKASI', 'Umum'],
  ];
  const insJenis = db.prepare('INSERT OR IGNORE INTO jenis_litmas (kode,nama,hari_kerja,tahap,kategori) VALUES (?,?,?,?,?)');
  for (const row of jenisBaru) insJenis.run(...row);
  // (c) tindak pidana dari file sumber (nama kanonik; yang sudah ada dilewati).
  const tpBaru = ['Narkotika', 'Senjata Api/ Senjata Tajam', 'Perlindungan Anak',
    'Perampokan', 'Perdagangan Manusia/Trafficking', 'Penggelapan',
    'Informasi dan Transaksi Elektronik',
    'Penggelapan dalam Jabatan', 'Penadahan', 'Pemalsuan Materai/Surat',
    'Perjudian', 'Korupsi', 'Pembunuhan', 'Pencucian Uang',
    'Kekerasan Bersama Terhadap Orang/ Barang', 'Kesehatan', 'Pemerasan',
    'Psikotropika', 'Penyerangan dan Perkelahian secara Berkelompok',
    'Kesusilaan', 'Cukai', 'Ketertiban', 'Terorisme', 'Mata Uang',
    'Peradilan Tindak Pidana Ekonomi', 'KDRT', 'Migas', 'Politik/ Makar',
    'Kepemilikan Senjata Tajam dan Api'];
  const insTp = db.prepare(`INSERT INTO tindak_pidana (nama, kategori) SELECT ?, 'Migrasi Excel 2026' WHERE NOT EXISTS (SELECT 1 FROM tindak_pidana WHERE LOWER(nama)=LOWER(?))`);
  for (const nama of tpBaru) insTp.run(nama, nama);
  // (d) 56 kelurahan Jakarta Barat (pasangan kelurahan, kecamatan).
  const kelurahanSeed = [
    ['Palmerah', 'Palmerah'], ['Kemanggisan', 'Palmerah'], ['Slipi', 'Palmerah'],
    ['Jati Pulo', 'Palmerah'], ['Kota Bambu Utara', 'Palmerah'], ['Kota Bambu Selatan', 'Palmerah'],
    ['Kebon Jeruk', 'Kebon Jeruk'], ['Duri Kepa', 'Kebon Jeruk'], ['Kedoya Selatan', 'Kebon Jeruk'],
    ['Kedoya Utara', 'Kebon Jeruk'], ['Kelapa Dua', 'Kebon Jeruk'], ['Sukabumi Utara', 'Kebon Jeruk'],
    ['Sukabumi Selatan', 'Kebon Jeruk'],
    ['Tambora', 'Tambora'], ['Angke', 'Tambora'], ['Duri Selatan', 'Tambora'],
    ['Duri Utara', 'Tambora'], ['Jembatan Besi', 'Tambora'], ['Jembatan Lima', 'Tambora'],
    ['Kali Anyar', 'Tambora'], ['Krendang', 'Tambora'], ['Pekojan', 'Tambora'],
    ['Roa Malaka', 'Tambora'], ['Tanah Sereal', 'Tambora'],
    ['Kembangan Utara', 'Kembangan'], ['Kembangan Selatan', 'Kembangan'], ['Joglo', 'Kembangan'],
    ['Meruya Selatan', 'Kembangan'], ['Meruya Utara', 'Kembangan'], ['Srengseng', 'Kembangan'],
    ['Grogol', 'Grogol Petamburan'], ['Jelambar', 'Grogol Petamburan'], ['Jelambar Baru', 'Grogol Petamburan'],
    ['Tanjung Duren Selatan', 'Grogol Petamburan'], ['Tanjung Duren Utara', 'Grogol Petamburan'],
    ['Tomang', 'Grogol Petamburan'], ['Wijaya Kusuma', 'Grogol Petamburan'],
    ['Cengkareng Barat', 'Cengkareng'], ['Cengkareng Timur', 'Cengkareng'], ['Duri Kosambi', 'Cengkareng'],
    ['Kapuk', 'Cengkareng'], ['Kedaung Kali Angke', 'Cengkareng'], ['Rawa Buaya', 'Cengkareng'],
    ['Taman Sari', 'Taman Sari'], ['Glodok', 'Taman Sari'], ['Keagungan', 'Taman Sari'],
    ['Krukut', 'Taman Sari'], ['Mangga Besar', 'Taman Sari'], ['Maphar', 'Taman Sari'],
    ['Pinangsia', 'Taman Sari'], ['Tangki', 'Taman Sari'],
    ['Kalideres', 'Kalideres'], ['Kamal', 'Kalideres'], ['Pegadungan', 'Kalideres'],
    ['Semanan', 'Kalideres'], ['Tegal Alur', 'Kalideres'],
  ];
  // v1.46 — bila config instansi ada, wilayah sepenuhnya dari config
  // (seedWilayahInstansi); seed kelurahan lama ini khusus bawaan.
  if (!INSTANSI.dari_file) {
    const insKel = db.prepare(`INSERT INTO kelurahan (nama, kecamatan_id) SELECT ?, k.id FROM kecamatan k WHERE k.nama=? AND NOT EXISTS (SELECT 1 FROM kelurahan WHERE nama=? AND kecamatan_id=k.id)`);
    for (const [kel, kec] of kelurahanSeed) insKel.run(kel, kec, kel);
  }
  // (e) Referensi tindak pidana (file REF Tindak Pidana, 441 baris; seed
  // dibersihkan di db/ref-tindak-pidana.json — data referensi publik,
  // BOLEH masuk repo). Satu pasal bisa punya >1 tindak pidana
  // (cth. Pasal 368 KUHP = Pemerasan dan Pengancaman), jadi TIDAK ada
  // UNIQUE(pasal, undang_undang); seed hanya sekali (bila tabel kosong).
  db.exec(`CREATE TABLE IF NOT EXISTS ref_tindak_pidana (
    id INTEGER PRIMARY KEY AUTOINCREMENT, perkara TEXT, pasal TEXT,
    undang_undang TEXT, aturan_uu TEXT, pasal_uu_perkara TEXT,
    kategori INTEGER, kategori_nama TEXT, tindak_pidana TEXT,
    perlu_dilengkapi INTEGER NOT NULL DEFAULT 0,
    nama_baku TEXT, dasar_hukum TEXT, ayat TEXT, status TEXT,
    berlaku_mulai TEXT, berlaku_selesai TEXT, padanan_id INTEGER,
    created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')))`);
  try {
    db.exec('CREATE INDEX IF NOT EXISTS idx_ref_tp_pasal ON ref_tindak_pidana(pasal, undang_undang)');
    db.exec('CREATE INDEX IF NOT EXISTS idx_ref_tp_nama ON ref_tindak_pidana(tindak_pidana)');
    db.exec('CREATE INDEX IF NOT EXISTS idx_ref_tp_kat ON ref_tindak_pidana(kategori)');
  } catch (e) { /* abaikan */ }
  try {
    const jumlahRef = db.prepare('SELECT COUNT(*) c FROM ref_tindak_pidana').get().c;
    if (jumlahRef === 0) {
      const seedPath = path.join(__dirname, 'db', 'ref-tindak-pidana.json');
      if (fs.existsSync(seedPath)) {
        const seedRef = JSON.parse(fs.readFileSync(seedPath, 'utf8'));
        const insRef = db.prepare('INSERT INTO ref_tindak_pidana (perkara,pasal,undang_undang,aturan_uu,pasal_uu_perkara,kategori,kategori_nama,tindak_pidana,perlu_dilengkapi) VALUES (?,?,?,?,?,?,?,?,?)');
        for (const r of seedRef) insRef.run(r.perkara || null, r.pasal || null, r.undang_undang || null, r.aturan_uu || null, r.pasal_uu_perkara || null, r.kategori ?? null, r.kategori_nama || null, r.tindak_pidana || null, r.perlu_dilengkapi ? 1 : 0);
        console.log(`Migrasi v1.5: ref_tindak_pidana di-seed ${seedRef.length} baris`);
      }
    }
  } catch (e) { console.log('Migrasi v1.5: seed ref_tindak_pidana dilewati:', e.message); }
  // (f) kolom baru klien/litmas/sidang untuk referensi + impor TPP.
  addCol('klien', 'kategori_tindak_pidana', 'TEXT');
  addCol('klien', 'ref_tindak_pidana_id', 'INTEGER');
  addCol('litmas', 'pasal', 'TEXT');
  addCol('litmas', 'tindak_pidana_id', 'INTEGER');
  addCol('litmas', 'ref_tindak_pidana_id', 'INTEGER');
  addCol('sidang_klien', 'jenis_usulan', 'TEXT');
  addCol('sidang_klien', 'is_limpah', 'INTEGER DEFAULT 0');
  addCol('sidang_klien', 'rri_kategori', 'TEXT');
  addCol('sidang_klien', 'ispn_nilai', 'TEXT');
  addCol('sidang_klien', 'faktor_kriminogenik', 'TEXT');
  addCol('sidang_klien', 'latar_belakang', 'TEXT');
  addCol('sidang_klien', 'kelengkapan', 'TEXT');
  addCol('sidang_klien', 'draft_litmas_url', 'TEXT');
  addCol('sidang_klien', 'pencatat_email', 'TEXT');
  addCol('sidang_klien', 'anev_pk', 'TEXT');
  addCol('sidang_klien', 'no_register_litmas_lama', 'TEXT');
  addCol('sidang_klien', 'litmas_tidak_ditemukan', 'INTEGER DEFAULT 0');
  addCol('sidang_klien', 'kategori_tindak_pidana', 'TEXT');
  addCol('sidang_klien', 'asal_permohonan', 'TEXT');
  addCol('sidang_klien', 'legacy_json', 'TEXT');
  try { db.exec('CREATE INDEX IF NOT EXISTS idx_sidang_klien_litmas ON sidang_klien(litmas_id)'); } catch (e) { /* abaikan */ }
  // (g) 4 tabel referensi master (file ref 4 kolom; seed JSON di db/).
  db.exec(`CREATE TABLE IF NOT EXISTS ref_upt_aph (id INTEGER PRIMARY KEY AUTOINCREMENT, nama TEXT UNIQUE NOT NULL, jenis TEXT NOT NULL DEFAULT 'APH' CHECK (jenis IN ('LAPAS','RUTAN','LPKA','BAPAS','APH','LAINNYA')), created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')))`);
  db.exec(`CREATE TABLE IF NOT EXISTS ref_pendidikan (id INTEGER PRIMARY KEY AUTOINCREMENT, nama TEXT UNIQUE NOT NULL, urutan INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')))`);
  db.exec(`CREATE TABLE IF NOT EXISTS ref_pekerjaan (id INTEGER PRIMARY KEY AUTOINCREMENT, nama TEXT UNIQUE NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')))`);
  db.exec(`CREATE TABLE IF NOT EXISTS ref_hubungan (id INTEGER PRIMARY KEY AUTOINCREMENT, nama TEXT UNIQUE NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')))`);
  // (h) kode Litmas (file ref-kode-litmas; 42 baris). 'Asimilasi di Rumah'
  // tanpa kode tetap di-seed (kode NULL) — perlu ditanyakan ke Fayhsa.
  db.exec(`CREATE TABLE IF NOT EXISTS ref_jenis_litmas (id INTEGER PRIMARY KEY AUTOINCREMENT, kelompok TEXT NOT NULL CHECK (kelompok IN ('DEWASA','ANAK','PENDAMPINGAN_ANAK','UMUM')), jenis TEXT NOT NULL, kode TEXT, nama_litmas TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')))`);
  const seedJson = (tabel, berkas, kolom) => {
    try {
      const jumlah = db.prepare(`SELECT COUNT(*) c FROM ${tabel}`).get().c;
      if (jumlah > 0) return;
      const seedPath = path.join(__dirname, 'db', berkas);
      if (!fs.existsSync(seedPath)) return;
      const seed = JSON.parse(fs.readFileSync(seedPath, 'utf8'));
      const ins = db.prepare(`INSERT OR IGNORE INTO ${tabel} (${kolom.join(',')}) VALUES (${kolom.map(() => '?').join(',')})`);
      for (const r of seed) ins.run(...kolom.map(k => r[k] ?? null));
      console.log(`Migrasi v1.5: ${tabel} di-seed ${seed.length} baris`);
    } catch (e) { console.log(`Migrasi v1.5: seed ${tabel} dilewati:`, e.message); }
  };
  // v1.46 — daftar UPT/APH bawaan berisi instansi wilayah asal;
  // Bapas baru (config + seed_contoh:false) mulai tanpa daftar itu
  // dan mengisi sendiri lewat Data Referensi.
  if (INSTANSI.seed_contoh) seedJson('ref_upt_aph', 'ref-upt-aph.json', ['nama', 'jenis']);
  seedJson('ref_pendidikan', 'ref-pendidikan.json', ['nama', 'urutan']);
  seedJson('ref_pekerjaan', 'ref-pekerjaan.json', ['nama']);
  seedJson('ref_hubungan', 'ref-hubungan.json', ['nama']);
  seedJson('ref_jenis_litmas', 'ref-jenis-litmas.json', ['kelompok', 'jenis', 'kode', 'nama_litmas']);
  // (i) jenis Litmas baru dari tabel kode: CMK (Cuti Mengunjungi Keluarga)
  // dan PENDAMPINGAN (pendampingan anak pra-ajudikasi). Keduanya tidak
  // muncul di file data, tapi valid dan harus didukung.
  const insJenis2 = db.prepare('INSERT OR IGNORE INTO jenis_litmas (kode,nama,hari_kerja,tahap,kategori) VALUES (?,?,?,?,?)');
  insJenis2.run('CMK', 'Cuti Mengunjungi Keluarga', 7, 'PASCA_AJUDIKASI', 'Umum');
  insJenis2.run('PENDAMPINGAN', 'Pendampingan Anak', 3, 'PRA_AJUDIKASI', 'Anak');
}
migrateV15();

// ---------- Migrasi ringan v1.6 (idempotent, pola migrateV12–V15) ----------
// PAS-05.OT.02.02/2026 (Pedoman Pengawasan) + Standar Bimbingan 2016:
// (a) Kolom baru pada tabel lama: usulan_pencabutan (jenjang HANYA di
//     Bapas — TPP Bapas -> Diputuskan, revisi 2 Des 2026 atas keputusan
//     Fayhsa; verifikasi 7 hari kerja, checklist dokumen per alasan, DPO,
//     pengembalian paksa, penghentian bimbingan tapi tetap diawasi
//     Pasal 141 ayat 6); klien (dpo + status_penghentian);
//     evaluasi_klien (indikator terstruktur JSON);
//     litmas (hasil_diversi terstruktur).
// (a-rev) Tabel anev_litmas — gerbang Anev (analisis dan evaluasi)
//     Litmas sebelum Sidang TPP (keputusan Fayhsa 2 Des 2026).
// (b) Tabel baru v1.6 ada di db/schema.sql (izin, pengawasan, pemanggilan,
//     tim_pengawasan, klasifikasi_risiko, transisi_tahap, program_pengakhiran,
//     kelompok_layanan + anggota/rapat/info, orientasi, after_care,
//     rencana_program, kontrak_bimbingan) — dieksekusi setiap start.
// (c) Kelompok Layanan TIDAK di-seed (belum dibentuk di Jakbar — Fayhsa,
//     2 Des 2026). Nomor keputusan Standar Bimbingan 2016 TIDAK dimasukkan
//     ke data (Fayhsa: dihapus) — hanya judul + tahun di /api/dasar-hukum.
function migrateV16() {
  const cols = (t) => db.prepare(`PRAGMA table_info(${t})`).all().map(c => c.name);
  const addCol = (t, col, def) => {
    if (!cols(t).includes(col)) {
      db.exec(`ALTER TABLE ${t} ADD COLUMN ${col} ${def}`);
      console.log(`Migrasi v1.6: ${t}.${col} ditambahkan`);
    }
  };
  // (a) usulan_pencabutan — penindakan bertingkat (PAS-05 Bab III.C).
  // Revisi 2 Des 2026 (Fayhsa): jenjang HANYA di Bapas.
  addCol('usulan_pencabutan', 'jenjang', "TEXT DEFAULT 'TPP_BAPAS' CHECK (jenjang IN ('TPP_BAPAS','DIPUTUSKAN'))");
  // Normalisasi baris lama (bila DB sudah menjalankan migrateV16 v1.6
  // awal): usulan yang telanjur naik ke KANWIL/DITJENPAS/TPP_PUSAT
  // dikembalikan ke TPP_BAPAS — keputusan kembali diputuskan di Bapas.
  try { db.exec(`UPDATE usulan_pencabutan SET jenjang='TPP_BAPAS' WHERE jenjang IN ('KANWIL','DITJENPAS','TPP_PUSAT')`); } catch (e) { /* abaikan */ }
  addCol('usulan_pencabutan', 'alasan_terverifikasi', 'INTEGER DEFAULT 0');
  addCol('usulan_pencabutan', 'alasan_terverifikasi_catatan', 'TEXT');
  addCol('usulan_pencabutan', 'dokumen_checklist', 'TEXT');
  addCol('usulan_pencabutan', 'tgl_verifikasi', 'TEXT');
  addCol('usulan_pencabutan', 'tgl_tpp_bapas', 'TEXT');
  addCol('usulan_pencabutan', 'tgl_kanwil', 'TEXT');
  addCol('usulan_pencabutan', 'tgl_ditjenpas', 'TEXT');
  addCol('usulan_pencabutan', 'tgl_keputusan', 'TEXT');
  addCol('usulan_pencabutan', 'dpo', 'INTEGER DEFAULT 0');
  addCol('usulan_pencabutan', 'pengembalian_paksa', 'TEXT');
  addCol('usulan_pencabutan', 'penghentian_tetap_diawasi', 'INTEGER DEFAULT 0');
  // (a) klien — DPO + status penghentian (Pasal 141 ayat 6).
  addCol('klien', 'dpo', 'INTEGER DEFAULT 0');
  addCol('klien', 'status_penghentian', 'TEXT');
  // (a) evaluasi terstruktur + hasil diversi terstruktur.
  addCol('evaluasi_klien', 'indikator', 'TEXT');
  addCol('litmas', 'hasil_diversi', "TEXT CHECK (hasil_diversi IN ('Berhasil','Perlu Pendampingan Tambahan','Gagal'))");
  // (a-rev) anev_litmas — gerbang Anev sebelum Sidang TPP (Fayhsa,
  // 2 Des 2026). Satu Litmas bisa punya riwayat anev berulang; yang
  // berlaku adalah hasil terakhir.
  try { db.exec(`CREATE TABLE IF NOT EXISTS anev_litmas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    litmas_id INTEGER NOT NULL REFERENCES litmas(id) ON DELETE CASCADE,
    pemeriksa_id INTEGER NOT NULL REFERENCES users(id),
    hasil TEXT NOT NULL CHECK (hasil IN ('LAYAK_SIDANG','PERLU_PERBAIKAN')),
    catatan TEXT,
    tgl_periksa TEXT NOT NULL DEFAULT (date('now','localtime')),
    created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
  )`); } catch (e) { /* abaikan */ }
  try { db.exec('CREATE INDEX IF NOT EXISTS idx_anev_litmas ON anev_litmas(litmas_id, id)'); } catch (e) { /* abaikan */ }
  // (a-rev2) finalisasi_laporan — tahap Finalisasi Laporan pasca-TPP
  // (Fayhsa, 2 Des 2026): laporan hasil TPP dikirim via Srikandi (di luar
  // Monalisa; Monalisa hanya mencatat pengiriman), lalu PDF bertandatangan
  // Kepala diunggah kembali + nomor surat keluar. Satu sidang = satu
  // finalisasi. Berlaku untuk SEMUA hasil sidang yang sudah diputuskan
  // (disetujui maupun ditolak — dikonfirmasi Fayhsa 12:17 WIB).
  try { db.exec(`CREATE TABLE IF NOT EXISTS finalisasi_laporan (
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
  )`); } catch (e) { /* abaikan */ }
  try { db.exec('CREATE INDEX IF NOT EXISTS idx_finalisasi_sidang ON finalisasi_laporan(sidang_id)'); } catch (e) { /* abaikan */ }
  try { db.exec('CREATE INDEX IF NOT EXISTS idx_usulan_jenjang ON usulan_pencabutan(jenjang)'); } catch (e) { /* abaikan */ }
  try { db.exec('CREATE INDEX IF NOT EXISTS idx_klien_dpo ON klien(dpo)'); } catch (e) { /* abaikan */ }
}
migrateV16();

// ================= MONALISA v1.7 — Matriks Hak Akses =================
// Keputusan Fayhsa (2 Des 2026): Manajemen User & Data Referensi dirapikan
// hak akses + permission-nya; yang boleh MENGUBAH hak akses HANYA ADMIN_TU
// (Kepala pun tidak). Aturan hardcode dipindahkan ke tabel hak_akses —
// perilaku hari pertama TIDAK berubah: seed di bawah = hasil audit
// (~/workspace/monalisa-audit-hak-akses.md).
const PERAN_ALL = ['KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'PK', 'ADMIN_TU'];
const PERAN_DESKRIPSI = {
  KEPALA: 'Kepala Bapas — pimpinan; memutus Sidang TPP dan menandatangani surat',
  KASI: 'Kasi Bimbingan Klien — mengawasi Litmas, sidang & bimbingan satu seksi',
  KASUBSI_REGISTRASI: 'Kasubsi Registrasi — menerima & memverifikasi pendaftaran klien',
  KASUBSI_BIMKEMAS: 'Kasubsi Bimbingan Klien — pembimbingan, pengawasan & izin',
  KASUBSI_BIMKER: 'Kasubsi Bimbingan Kerja — asesmen kerja & penempatan mitra',
  PK: 'Pembimbing Kemasyarakatan — Litmas, pendampingan & bimbingan; hanya melihat caseload sendiri',
  ADMIN_TU: 'Admin TU — mengelola user, data referensi & hak akses sistem',
};
// Modul = satu baris matriks. `menu` = kunci menu di app.js (null = tanpa menu,
// hanya backend). `cakupan` menjelaskan aksi apa yang ditegakkan matriks
// pada modul itu — kejujuran UI: modul yang endpoint-nya terbuka tidak
// diklaim ditegakkan.
const MODUL_HAK_AKSES = [
  { kode: 'dashboard', label: 'Beranda', deskripsi: 'Ringkasan, KPI & pengingat hari ini', menu: 'dashboard', cakupan: 'Lihat: tampil di menu. Tidak ada aksi tulis.' },
  { kode: 'tugas-saya', label: 'Tugas Saya', deskripsi: 'Tugas pembimbingan yang ditugaskan kepada PK', menu: 'tugas-saya', cakupan: 'Lihat: tampil di menu. Ubah status tugas tetap terbuka (logika internal PUT /api/tugas/:id).' },
  { kode: 'registrasi', label: 'Registrasi', deskripsi: 'Antrean penerimaan, verifikasi, penjamin, layanan & penunjukan PK', menu: 'registrasi', cakupan: 'Buat/Ubah: antrean registrasi, penjamin & assign layanan — hanya Bagian Registrasi (Kasubsi Registrasi/Operator Registrasi) dan Admin TU; Kepala/Kasi/Kasubsi lain hanya melihat.' },
  { kode: 'klien', label: 'Klien & Registrasi', deskripsi: 'Daftar klien, Profil 360, kedudukan hukum, pelimpahan & pengakhiran', menu: 'klien', cakupan: 'Buat: klien baru, pelimpahan & pengakhiran. Kedudukan hukum & status/tahapan tetap memakai aturan lama.' },
  { kode: 'perbaikan', label: 'Data Perlu Perbaikan', deskripsi: 'Baris impor yang perlu diverifikasi manual (klien, Litmas, Sidang TPP) — dibenahi lalu diterapkan ke data', menu: 'perbaikan', cakupan: 'Lihat: tampil di menu & ringkasan. Buat: menerapkan perbaikan ke data (tulis klien/Litmas/sidang). Ubah: mengedit data baris & menolak. Hapus: tidak dipakai — baris yang ditolak tetap tersimpan sebagai riwayat.' },
  { kode: 'litmas', label: 'Litmas', deskripsi: 'Penelitian kemasyarakatan, deadline & anev', menu: 'litmas', cakupan: 'Lihat: tampil di menu (menu Litmas hanya tampil, tanpa tombol tambah). Buat: hanya Bagian Registrasi (Kasubsi Registrasi/Operator Registrasi) dan Admin TU lewat wizard registrasi; PK tidak membuat Litmas — ditunjuk lewat pk_id dan Litmas muncul otomatis di akunnya. Ubah: PK penulis mencatat pelaksanaan Litmas-nya (bukti surat tugas bertanda tangan + foto); ubah data Litmas hanya jalur revisi Registrasi/Admin TU. Gerbang Anev aturan khusus v1.31: pemeriksa PK Muda/PK Madya dipilih penulis lalu mengklaim/menerima; hasil mutlak pemeriksa; penulis tidak boleh memeriksa sendiri; pejabat hanya memantau progres.' },
  { kode: 'pendampingan', label: 'Pendampingan', deskripsi: 'Pendampingan anak di Kepolisian, Kejaksaan & Pengadilan (termasuk Diversi)', menu: 'pendampingan', cakupan: 'Lihat: tampil di menu; PK hanya pendampingan yang PK-nya dia atau kliennya caseload dia. Buat: hanya Registrasi (fungsi OPERATOR_REGISTRASI + peran pengelola registrasi); impor massal hanya lewat skrip impor.' },
  { kode: 'anev', label: 'Anev', deskripsi: 'Persetujuan laporan Litmas sebelum Sidang TPP oleh PK Muda/PK Madya', menu: 'anev', cakupan: 'Lihat: antrean anev sesuai peran (pemeriksa, penulis, atau monitoring pejabat/Admin TU). Putusan hanya pemeriksa PK Muda/PK Madya yang ditugaskan dan sudah mengklaim/menerima — aturan khusus, bukan matriks; hasil mutlak pemeriksa.' },
  { kode: 'sidang', label: 'Sidang TPP', deskripsi: 'Sidang TPP, keputusan & finalisasi laporan Srikandi', menu: 'sidang', cakupan: 'Buat: membuat sidang. Keputusan peserta hanya pejabat berwenang (Kepala/Kasi/Kasubsi Bimkemas) atau Operator TPP yang mencatatnya — PK penulis tidak bisa memutuskan sidang kliennya sendiri; finalisasi aturan khusus.' },
  { kode: 'pembimbingan', label: 'Pembimbingan', deskripsi: 'Jadwal, catatan bimbingan & evaluasi berkala', menu: 'pembimbingan', cakupan: 'Lihat: tampil di menu. Jadwal & evaluasi tetap terbuka.' },
  { kode: 'izin', label: 'Izin Luar Kota/Negeri', deskripsi: 'Permohonan izin, dokumen & pengawasan pelaksanaan', menu: 'izin', cakupan: 'Buat/Ubah: permohonan, langkah alur & pengawasan pelaksanaan. Keputusan TPP di dalam alur tetap Kepala/Kasi.' },
  { kode: 'pengawasan', label: 'Pengawasan', deskripsi: 'Pengawasan berkala/insidentil/berbasis risiko/terpadu + 5 langkah', menu: 'pengawasan', cakupan: 'Buat/Ubah: pengawasan, langkah prosedur & pemanggilan.' },
  { kode: 'tahap', label: 'Tahap & Re-assessment', deskripsi: 'Tahapan 1/4–3/4, klasifikasi risiko & program pengakhiran', menu: 'tahap', cakupan: 'Lihat: tampil di menu. Transisi tahap tetap terbuka.' },
  { kode: 'kelompok', label: 'Kelompok Layanan', deskripsi: 'Kelompok Layanan Bimbingan Integrasi (pemerintah setempat)', menu: 'kelompok', cakupan: 'Buat/Ubah: kelompok, anggota, rapat & info keberadaan klien.' },
  { kode: 'tugas-pk', label: 'Tugas PK', deskripsi: 'Semua tugas PK: penugasan, pengalihan & pembuatan tugas', menu: 'tugas-pk', cakupan: 'Buat: membuat tugas PK. Ubah status/pengalihan tetap logika internal PUT /api/tugas/:id.' },
  { kode: 'bimker', label: 'Bimbingan Kerja', deskripsi: 'Asesmen kemandirian, program, penempatan & mitra', menu: 'bimker', cakupan: 'Buat: asesmen kerja. Program & penempatan tetap terbuka.' },
  { kode: 'pelanggaran', label: 'Pelanggaran & Pencabutan', deskripsi: 'Pelanggaran, pemanggilan, usulan pencabutan & DPO', menu: 'pelanggaran', cakupan: 'Buat: Tim Pengawasan Kerja Sosial. Usulan pencabutan tetap terbuka; jenjang/penghentian/DPO tetap aturan khusus.' },
  { kode: 'laporan', label: 'Laporan & Statistik', deskripsi: 'Rekap bulanan, Buku Register & penutupan tahunan', menu: 'laporan', cakupan: 'Buat: penutupan Buku Register tahunan.' },
  { kode: 'agenda', label: 'Agenda & Pengingat', deskripsi: 'Agenda gabungan: Litmas, jadwal, sidang & akhir bimbingan', menu: 'agenda', cakupan: 'Lihat: tampil di menu. Tidak ada aksi tulis.' },
  // v1.11 — Alur Otomatis + Monitoring Real-Time (Fayhsa 17:01 + 17:10 WIB).
  { kode: 'alur', label: 'Alur Kasus', deskripsi: 'Alur otomatis satu usulan/layanan: registrasi → surat tugas → pelaksanaan → anev → sidang TPP → finalisasi → selesai', menu: null, cakupan: 'Lihat: daftar & detail alur + timeline. Buat/Ubah: bukti pelaksanaan & penjadwalan sidang — PK hanya untuk caseload-nya sendiri. Hapus: tidak dipakai.' },
  { kode: 'monitoring', label: 'Monitoring', deskripsi: 'Monitoring real-time pekerjaan PK: pipeline per tahap, beban per PK & alur yang butuh perhatian', menu: 'monitoring', cakupan: 'Lihat: tampil di menu. PK hanya melihat ringkasan caseload-nya sendiri. Tidak ada aksi tulis.' },
  { kode: 'referensi', label: 'Data Referensi', deskripsi: 'Master data dropdown: pasal, UPT/APH, pendidikan, pekerjaan, hubungan, kode Litmas', menu: 'referensi', cakupan: 'Buat/Ubah/Hapus: 6 tabel referensi baru. Referensi lama (wilayah/dll) tetap aturan lama.' },
  { kode: 'users', label: 'Manajemen User', deskripsi: 'Akun pengguna, peran, seksi & status aktif', menu: 'users', cakupan: 'Lihat: Kepala dan Admin TU melihat daftar. Buat/Ubah/Hapus (tambah, ubah peran/seksi, reset password, aktif/nonaktif): hanya Admin TU — Kepala hanya melihat.' },
  { kode: 'hak-akses', label: 'Hak Akses', deskripsi: 'Matriks hak akses modul × peran (hanya Admin TU)', menu: 'hak-akses', cakupan: 'Lihat/Ubah: matriks ini. Terkunci untuk Admin TU — tidak bisa diberikan ke peran lain.' },
  { kode: 'impor', label: 'Impor Data', deskripsi: 'Impor CSV klien, Litmas & Sidang TPP (tanpa menu)', menu: null, cakupan: 'Lihat: tampil di menu. Impor tetap aturan lama per jenis file.' },
];
// Seed = hasil audit (perilaku lama). Format: modul → peran → [lihat,buat,ubah,hapus].
// Semua peran (urutan PERAN_ALL): KEPALA, KASI, KASUBSI_REGISTRASI,
// KASUBSI_BIMKEMAS, KASUBSI_BIMKER, PK, ADMIN_TU.
const HAK_AKSES_DEFAULT = {
  'dashboard':   { 'KEPALA': [1, 0, 0, 0], 'KASI': [1, 0, 0, 0], 'KASUBSI_REGISTRASI': [1, 0, 0, 0], 'KASUBSI_BIMKEMAS': [1, 0, 0, 0], 'KASUBSI_BIMKER': [1, 0, 0, 0], 'PK': [1, 0, 0, 0], 'ADMIN_TU': [1, 0, 0, 0] },
  'tugas-saya':  { 'KEPALA': [0, 0, 0, 0], 'KASI': [0, 0, 0, 0], 'KASUBSI_REGISTRASI': [0, 0, 0, 0], 'KASUBSI_BIMKEMAS': [0, 0, 0, 0], 'KASUBSI_BIMKER': [0, 0, 0, 0], 'PK': [1, 0, 1, 0], 'ADMIN_TU': [0, 0, 0, 0] },
  'registrasi':  { 'KEPALA': [1, 0, 0, 0], 'KASI': [1, 0, 0, 0], 'KASUBSI_REGISTRASI': [1, 1, 1, 0], 'KASUBSI_BIMKEMAS': [1, 0, 0, 0], 'KASUBSI_BIMKER': [1, 0, 0, 0], 'PK': [0, 0, 0, 0], 'ADMIN_TU': [1, 1, 1, 0] }, // v1.47: input registrasi hanya Bagian Registrasi (+Admin TU); Kepala/Kasi/Kasubsi lain melihat
  'klien':       { 'KEPALA': [1, 0, 0, 0], 'KASI': [1, 0, 0, 0], 'KASUBSI_REGISTRASI': [1, 1, 1, 0], 'KASUBSI_BIMKEMAS': [1, 0, 0, 0], 'KASUBSI_BIMKER': [1, 0, 0, 0], 'PK': [1, 0, 1, 0], 'ADMIN_TU': [1, 1, 1, 0] }, // v1.47: buat klien hanya Registrasi/Admin TU
  // v1.9 — Data Perlu Perbaikan: staf penuh (Kepala/Kasi/Kasubsi
  // Registrasi/Admin TU); Kasubsi Bimkemas/Bimker lihat+ubah (boleh
  // mengedit & menolak, tidak menerapkan); PK lihat saja.
  'perbaikan':   { 'KEPALA': [1, 0, 1, 0], 'KASI': [1, 0, 1, 0], 'KASUBSI_REGISTRASI': [1, 1, 1, 1], 'KASUBSI_BIMKEMAS': [1, 0, 1, 0], 'KASUBSI_BIMKER': [1, 0, 1, 0], 'PK': [1, 0, 0, 0], 'ADMIN_TU': [1, 1, 1, 1] }, // v1.47: menerapkan perbaikan (buat) hanya Registrasi/Admin TU
  'litmas':      { 'KEPALA': [1, 0, 0, 0], 'KASI': [1, 0, 0, 0], 'KASUBSI_REGISTRASI': [1, 1, 1, 0], 'KASUBSI_BIMKEMAS': [1, 0, 0, 0], 'KASUBSI_BIMKER': [1, 0, 0, 0], 'PK': [1, 0, 1, 0], 'ADMIN_TU': [1, 1, 1, 0] }, // v1.47: buat Litmas hanya Registrasi/Admin TU; PK ubah = catat pelaksanaan Litmas-nya
  // v1.29 — Pendampingan: lihat semua peran (PK disaring caseload
  // di API); buat hanya Registrasi (PK 403 — pola Litmas v1.22,
  // tetapi matriks bawaannya langsung Registrasi saja).
  'pendampingan': { 'KEPALA': [1, 0, 0, 0], 'KASI': [1, 0, 0, 0], 'KASUBSI_REGISTRASI': [1, 1, 0, 0], 'KASUBSI_BIMKEMAS': [1, 0, 0, 0], 'KASUBSI_BIMKER': [1, 0, 0, 0], 'PK': [1, 0, 0, 0], 'ADMIN_TU': [1, 1, 0, 0] }, // v1.47: buat pendampingan hanya Registrasi/Admin TU
  // v1.31 — Anev: semua peran lihat (isi disaring server per peran);
  // aksi tulis diatur gerbang jabatan/penugasan, bukan matriks.
  'anev':        { 'KEPALA': [1, 0, 0, 0], 'KASI': [1, 0, 0, 0], 'KASUBSI_REGISTRASI': [1, 0, 0, 0], 'KASUBSI_BIMKEMAS': [1, 0, 0, 0], 'KASUBSI_BIMKER': [1, 0, 0, 0], 'PK': [1, 0, 0, 0], 'ADMIN_TU': [1, 0, 0, 0] },
  'sidang':      { 'KEPALA': [1, 1, 1, 0], 'KASI': [1, 1, 1, 0], 'KASUBSI_REGISTRASI': [1, 0, 0, 0], 'KASUBSI_BIMKEMAS': [1, 1, 1, 0], 'KASUBSI_BIMKER': [1, 0, 0, 0], 'PK': [1, 0, 0, 0], 'ADMIN_TU': [1, 1, 1, 0] }, // v1.47: ubah sidang/keputusan bukan PK/Kasubsi Registrasi/Bimker
  'pembimbingan': { 'KEPALA': [1, 1, 1, 0], 'KASI': [1, 1, 1, 0], 'KASUBSI_REGISTRASI': [1, 1, 1, 0], 'KASUBSI_BIMKEMAS': [1, 1, 1, 0], 'KASUBSI_BIMKER': [1, 1, 1, 0], 'PK': [1, 1, 1, 0], 'ADMIN_TU': [1, 1, 1, 0] },
  'izin':        { 'KEPALA': [1, 1, 1, 0], 'KASI': [1, 1, 1, 0], 'KASUBSI_REGISTRASI': [1, 0, 0, 0], 'KASUBSI_BIMKEMAS': [1, 1, 1, 0], 'KASUBSI_BIMKER': [1, 0, 0, 0], 'PK': [1, 1, 1, 0], 'ADMIN_TU': [1, 1, 1, 0] },
  'pengawasan':  { 'KEPALA': [1, 1, 1, 0], 'KASI': [1, 1, 1, 0], 'KASUBSI_REGISTRASI': [1, 0, 0, 0], 'KASUBSI_BIMKEMAS': [1, 1, 1, 0], 'KASUBSI_BIMKER': [1, 0, 0, 0], 'PK': [1, 1, 1, 0], 'ADMIN_TU': [1, 1, 1, 0] },
  'tahap':       { 'KEPALA': [1, 1, 1, 0], 'KASI': [1, 1, 1, 0], 'KASUBSI_REGISTRASI': [1, 1, 1, 0], 'KASUBSI_BIMKEMAS': [1, 1, 1, 0], 'KASUBSI_BIMKER': [1, 1, 1, 0], 'PK': [1, 1, 1, 0], 'ADMIN_TU': [1, 1, 1, 0] },
  'kelompok':    { 'KEPALA': [1, 1, 1, 0], 'KASI': [1, 1, 1, 0], 'KASUBSI_REGISTRASI': [1, 0, 0, 0], 'KASUBSI_BIMKEMAS': [1, 1, 1, 0], 'KASUBSI_BIMKER': [1, 0, 0, 0], 'PK': [0, 0, 0, 0], 'ADMIN_TU': [1, 1, 1, 0] },
  'tugas-pk':    { 'KEPALA': [1, 1, 1, 0], 'KASI': [1, 1, 1, 0], 'KASUBSI_REGISTRASI': [1, 1, 1, 0], 'KASUBSI_BIMKEMAS': [1, 1, 1, 0], 'KASUBSI_BIMKER': [1, 1, 1, 0], 'PK': [0, 0, 0, 0], 'ADMIN_TU': [1, 1, 1, 0] },
  'bimker':      { 'KEPALA': [1, 1, 1, 0], 'KASI': [1, 1, 1, 0], 'KASUBSI_REGISTRASI': [1, 0, 0, 0], 'KASUBSI_BIMKEMAS': [1, 0, 0, 0], 'KASUBSI_BIMKER': [1, 1, 1, 0], 'PK': [1, 1, 1, 0], 'ADMIN_TU': [1, 1, 1, 0] },
  'pelanggaran': { 'KEPALA': [1, 1, 1, 0], 'KASI': [1, 1, 1, 0], 'KASUBSI_REGISTRASI': [1, 0, 0, 0], 'KASUBSI_BIMKEMAS': [1, 1, 1, 0], 'KASUBSI_BIMKER': [1, 0, 0, 0], 'PK': [1, 1, 1, 0], 'ADMIN_TU': [1, 1, 1, 0] },
  'laporan':     { 'KEPALA': [1, 1, 1, 0], 'KASI': [1, 0, 0, 0], 'KASUBSI_REGISTRASI': [1, 0, 0, 0], 'KASUBSI_BIMKEMAS': [1, 0, 0, 0], 'KASUBSI_BIMKER': [1, 0, 0, 0], 'PK': [1, 0, 0, 0], 'ADMIN_TU': [1, 1, 1, 0] },
  'agenda':      { 'KEPALA': [1, 0, 0, 0], 'KASI': [1, 0, 0, 0], 'KASUBSI_REGISTRASI': [1, 0, 0, 0], 'KASUBSI_BIMKEMAS': [1, 0, 0, 0], 'KASUBSI_BIMKER': [1, 0, 0, 0], 'PK': [1, 0, 0, 0], 'ADMIN_TU': [1, 0, 0, 0] },
  // v1.11 — Alur Kasus: semua peran lihat + tulis dalam scope-nya (PK hanya
  // caseload sendiri, ditegakkan API); hapus hanya Kepala/Kasi/Admin TU.
  // Monitoring: semua peran lihat (PK hanya ringkasan caseload sendiri).
  'alur':        { 'KEPALA': [1, 1, 1, 1], 'KASI': [1, 1, 1, 1], 'KASUBSI_REGISTRASI': [1, 1, 1, 0], 'KASUBSI_BIMKEMAS': [1, 1, 1, 0], 'KASUBSI_BIMKER': [1, 1, 1, 0], 'PK': [1, 1, 1, 0], 'ADMIN_TU': [1, 1, 1, 1] },
  'monitoring':  { 'KEPALA': [1, 0, 0, 0], 'KASI': [1, 0, 0, 0], 'KASUBSI_REGISTRASI': [1, 0, 0, 0], 'KASUBSI_BIMKEMAS': [1, 0, 0, 0], 'KASUBSI_BIMKER': [1, 0, 0, 0], 'PK': [1, 0, 0, 0], 'ADMIN_TU': [1, 0, 0, 0] },
  'referensi':   { 'KEPALA': [1, 1, 1, 1], 'KASI': [1, 1, 1, 1], 'KASUBSI_REGISTRASI': [1, 1, 1, 1], 'KASUBSI_BIMKEMAS': [1, 0, 0, 0], 'KASUBSI_BIMKER': [1, 0, 0, 0], 'PK': [1, 0, 0, 0], 'ADMIN_TU': [1, 1, 1, 1] },
  'users':       { 'KEPALA': [1, 0, 0, 0], 'KASI': [0, 0, 0, 0], 'KASUBSI_REGISTRASI': [0, 0, 0, 0], 'KASUBSI_BIMKEMAS': [0, 0, 0, 0], 'KASUBSI_BIMKER': [0, 0, 0, 0], 'PK': [0, 0, 0, 0], 'ADMIN_TU': [1, 1, 1, 1] }, // v1.47: Kepala hanya melihat daftar user; kelola user hanya Admin TU
  'hak-akses':   { 'KEPALA': [0, 0, 0, 0], 'KASI': [0, 0, 0, 0], 'KASUBSI_REGISTRASI': [0, 0, 0, 0], 'KASUBSI_BIMKEMAS': [0, 0, 0, 0], 'KASUBSI_BIMKER': [0, 0, 0, 0], 'PK': [0, 0, 0, 0], 'ADMIN_TU': [1, 0, 1, 0] },
  'impor':       { 'KEPALA': [0, 1, 0, 0], 'KASI': [0, 1, 0, 0], 'KASUBSI_REGISTRASI': [0, 1, 0, 0], 'KASUBSI_BIMKEMAS': [0, 1, 0, 0], 'KASUBSI_BIMKER': [0, 0, 0, 0], 'PK': [0, 0, 0, 0], 'ADMIN_TU': [0, 1, 0, 0] },
};
// v1.47 — ATURAN INTI peran/alur (keputusan Fayhsa, audit menyeluruh
// 13 Des 2026): lantai keamanan yang TIDAK bisa dibuka matriks/fungsi.
// Matriks bawaan di atas sudah mengikutinya; baris matriks lama yang
// melanggar diperbaiki idempoten saat start (migrateV147), perubahan
// Admin TU yang melanggar ditolak di PUT /api/hak-akses + fungsi, dan
// endpoint inti tetap bergerbang server-side (requireRegistrasi dkk.)
// sehingga matriks lama/salah atur tidak pernah mengalahkan aturan.
// Perubahan sah Admin TU di luar daftar ini tidak disentuh migrasi.
const ATURAN_INTI_MATRIKS_V147 = {
  registrasi: { buat: ['KASUBSI_REGISTRASI', 'ADMIN_TU'], ubah: ['KASUBSI_REGISTRASI', 'ADMIN_TU'], hapus: [] },
  litmas: { buat: ['KASUBSI_REGISTRASI', 'ADMIN_TU'], ubah: ['KASUBSI_REGISTRASI', 'PK', 'ADMIN_TU'], hapus: [] },
  pendampingan: { buat: ['KASUBSI_REGISTRASI', 'ADMIN_TU'], ubah: [], hapus: [] },
  klien: { buat: ['KASUBSI_REGISTRASI', 'ADMIN_TU'], ubah: ['KASUBSI_REGISTRASI', 'PK', 'ADMIN_TU'], hapus: [] },
  perbaikan: { buat: ['KASUBSI_REGISTRASI', 'ADMIN_TU'] },
  sidang: { buat: ['KEPALA', 'KASI', 'KASUBSI_BIMKEMAS', 'ADMIN_TU'], ubah: ['KEPALA', 'KASI', 'KASUBSI_BIMKEMAS', 'ADMIN_TU'], hapus: [] },
  users: { lihat: ['KEPALA', 'ADMIN_TU'], buat: ['ADMIN_TU'], ubah: ['ADMIN_TU'], hapus: ['ADMIN_TU'] },
  'hak-akses': { lihat: ['ADMIN_TU'], buat: [], ubah: ['ADMIN_TU'], hapus: [] },
};
const KOLOM_AKSI_MATRIKS = { lihat: 'boleh_lihat', buat: 'boleh_buat', ubah: 'boleh_ubah', hapus: 'boleh_hapus' };
function langgarAturanIntiMatriks(modul, peran, flags) {
  const aturan = ATURAN_INTI_MATRIKS_V147[modul];
  if (!aturan) return null;
  for (const [aksi, peranBoleh] of Object.entries(aturan)) {
    if (flags[KOLOM_AKSI_MATRIKS[aksi]] && !peranBoleh.includes(peran)) return aksi;
  }
  return null;
}
function seedHakAkses() {
  const ins = db.prepare('INSERT OR IGNORE INTO hak_akses (modul,peran,boleh_lihat,boleh_buat,boleh_ubah,boleh_hapus) VALUES (?,?,?,?,?,?)');
  for (const [modul, perPeran] of Object.entries(HAK_AKSES_DEFAULT)) {
    for (const [peran, f] of Object.entries(perPeran)) ins.run(modul, peran, f[0], f[1], f[2], f[3]);
  }
}
function migrateV17() {
  try {
    db.exec(`CREATE TABLE IF NOT EXISTS hak_akses (
      modul TEXT NOT NULL,
      peran TEXT NOT NULL CHECK (peran IN ('KEPALA','KASI','KASUBSI_REGISTRASI','KASUBSI_BIMKEMAS','KASUBSI_BIMKER','PK','ADMIN_TU')),
      boleh_lihat INTEGER NOT NULL DEFAULT 0,
      boleh_buat INTEGER NOT NULL DEFAULT 0,
      boleh_ubah INTEGER NOT NULL DEFAULT 0,
      boleh_hapus INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (modul, peran)
    )`);
  } catch (e) { /* abaikan */ }
  // Seed sekali saja (tabel kosong). Modul/peran baru di versi berikut
  // ditambahkan lewat INSERT OR IGNORE — baris yang sudah diubah Admin TU
  // tidak pernah ditimpa.
  try {
    const n = db.prepare('SELECT COUNT(*) c FROM hak_akses').get().c;
    if (n === 0) console.log('Migrasi v1.7: hak_akses di-seed dari audit (' + MODUL_HAK_AKSES.length + ' modul × 7 peran)');
    seedHakAkses();
  } catch (e) { /* abaikan */ }
}
migrateV17();

// ---------- Migrasi v1.8 — upsert seed referensi baru (jawaban §11 no.4/5/6) ----------
// seedJson v1.5 hanya jalan saat tabel masih kosong, jadi DB yang sudah
// ter-seed tidak mendapat baris referensi baru. migrateV18 meng-upsert isi
// db/ref-*.json ke DB yang sudah ada (idempotent, aman di-start ulang):
//  - tabel master ber-UNIQUE(nama): INSERT OR IGNORE.
//  - ref_jenis_litmas: cocokkan (kelompok, kode); gabung ejaan 'Assesment' -> 'Asesmen'.
//  - ref_tindak_pidana (tanpa UNIQUE): cocokkan (pasal, undang_undang, perkara);
//    baris baru di-INSERT; baris lama yang masih perlu_dilengkapi=1 &
//    kategorinya masih NULL dilengkapi dari JSON (edit manual dihormati:
//    baris yang kategorinya sudah terisi tidak disentuh).
function migrateV18() {
  const bacaJson = (berkas) => {
    try { const p = path.join(__dirname, 'db', berkas); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : []; }
    catch (e) { console.log('Migrasi v1.8: baca ' + berkas + ' gagal:', e.message); return []; }
  };
  const upsertMaster = (tabel, berkas, kolom) => {
    try {
      const seed = bacaJson(berkas);
      const ins = db.prepare(`INSERT OR IGNORE INTO ${tabel} (${kolom.join(',')}) VALUES (${kolom.map(() => '?').join(',')})`);
      let n = 0;
      for (const r of seed) n += ins.run(...kolom.map(k => r[k] ?? null)).changes;
      if (n > 0) console.log(`Migrasi v1.8: ${tabel} ditambah ${n} baris seed baru`);
    } catch (e) { console.log(`Migrasi v1.8: upsert ${tabel} dilewati:`, e.message); }
  };
  upsertMaster('ref_upt_aph', 'ref-upt-aph.json', ['nama', 'jenis']);
  upsertMaster('ref_pendidikan', 'ref-pendidikan.json', ['nama', 'urutan']);
  upsertMaster('ref_pekerjaan', 'ref-pekerjaan.json', ['nama']);
  upsertMaster('ref_hubungan', 'ref-hubungan.json', ['nama']);
  try {
    db.prepare(`UPDATE ref_jenis_litmas SET jenis='Asesmen' WHERE jenis='Assesment'`).run();
    const seed = bacaJson('ref-jenis-litmas.json');
    const cari = db.prepare(`SELECT id FROM ref_jenis_litmas WHERE kelompok=? AND COALESCE(kode,'')=COALESCE(?,'')`);
    const ins = db.prepare(`INSERT INTO ref_jenis_litmas (kelompok,jenis,kode,nama_litmas) VALUES (?,?,?,?)`);
    let n = 0;
    for (const r of seed) if (!cari.get(r.kelompok, r.kode ?? null)) { ins.run(r.kelompok, r.jenis, r.kode ?? null, r.nama_litmas ?? null); n++; }
    if (n > 0) console.log(`Migrasi v1.8: ref_jenis_litmas ditambah ${n} baris seed baru`);
  } catch (e) { console.log('Migrasi v1.8: upsert ref_jenis_litmas dilewati:', e.message); }
  try {
    // v1.44 — sesudah seed dua lapis terpasang (kolom status terisi),
    // upsert label lama ini dimatikan: label UU/perkara sudah
    // dikonsolidasikan seed v1.44, menyisipkan ulang baris label lama
    // tiap start akan menghidupkan lagi baris salah catat.
    const kolomRef = db.prepare('PRAGMA table_info(ref_tindak_pidana)').all().map(c => c.name);
    if (kolomRef.includes('status')
      && db.prepare('SELECT COUNT(*) c FROM ref_tindak_pidana WHERE status IS NOT NULL').get().c > 0) {
      // dilewati — seed v1.44 yang berlaku
    } else {
    const seed = bacaJson('ref-tindak-pidana.json');
    const cari = db.prepare(`SELECT id, kategori, perlu_dilengkapi FROM ref_tindak_pidana WHERE COALESCE(pasal,'')=COALESCE(?,'') AND COALESCE(undang_undang,'')=COALESCE(?,'') AND COALESCE(perkara,'')=COALESCE(?,'')`);
    const upd = db.prepare(`UPDATE ref_tindak_pidana SET kategori=?, kategori_nama=?, tindak_pidana=?, perlu_dilengkapi=? WHERE id=?`);
    const ins = db.prepare(`INSERT INTO ref_tindak_pidana (perkara,pasal,undang_undang,aturan_uu,pasal_uu_perkara,kategori,kategori_nama,tindak_pidana,perlu_dilengkapi) VALUES (?,?,?,?,?,?,?,?,?)`);
    let tambah = 0, lengkapi = 0;
    for (const r of seed) {
      const lama = cari.get(r.pasal ?? null, r.undang_undang ?? null, r.perkara ?? null);
      if (!lama) {
        ins.run(r.perkara || null, r.pasal || null, r.undang_undang || null, r.aturan_uu || null, r.pasal_uu_perkara || null, r.kategori ?? null, r.kategori_nama || null, r.tindak_pidana || null, r.perlu_dilengkapi ? 1 : 0);
        tambah++;
      } else if (lama.perlu_dilengkapi === 1 && (lama.kategori === null || lama.kategori === undefined)) {
        upd.run(r.kategori ?? null, r.kategori_nama || null, r.tindak_pidana || null, r.perlu_dilengkapi ? 1 : 0, lama.id);
        lengkapi++;
      }
    }
    if (tambah || lengkapi) console.log(`Migrasi v1.8: ref_tindak_pidana ditambah ${tambah} baris, dilengkapi ${lengkapi} baris`);
    }
  } catch (e) { console.log('Migrasi v1.8: upsert ref_tindak_pidana dilewati:', e.message); }
}
migrateV18();

// v1.8.1 (jawaban Fayhsa 2 Des 2026 14:50): 4 UPT baru (Polres Jakarta
// Barat, Bapas Serang, Polsek Metro Taman Sari, Polsek Ciledug) masuk ke
// DB lama lewat upsert dari JSON (idempotent, aman di-start ulang).
function migrateV181() {
  try {
    const p = path.join(__dirname, 'db', 'ref-upt-aph.json');
    if (!fs.existsSync(p)) return;
    const seed = JSON.parse(fs.readFileSync(p, 'utf8'));
    const ins = db.prepare('INSERT OR IGNORE INTO ref_upt_aph (nama, jenis) VALUES (?, ?)');
    let n = 0;
    for (const r of seed) n += ins.run(r.nama ?? null, r.jenis ?? null).changes;
    if (n > 0) console.log(`Migrasi v1.8.1: ref_upt_aph ditambah ${n} baris seed baru`);
  } catch (e) { console.log('Migrasi v1.8.1: upsert ref_upt_aph dilewati:', e.message); }
}
migrateV181();

// ---------- Migrasi v1.9 — tabel Data Perlu Perbaikan ----------
// (keputusan Fayhsa 2 Des 2026 14:23 WIB §11g: 519 baris manual
// ditampilkan di Monalisa supaya bisa dibenahi di aplikasi.)
// Baris matriks modul 'perbaikan' TIDAK dibuat di sini: seedHakAkses()
// (INSERT OR IGNORE) dipanggil tiap startup oleh migrateV17, jadi DB
// lama mendapat baris modul baru otomatis tanpa menimpa perubahan Admin TU.
function migrateV19() {
  try {
    db.exec(`CREATE TABLE IF NOT EXISTS perbaikan_data (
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
    )`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_perbaikan_jenis ON perbaikan_data(jenis)`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_perbaikan_status ON perbaikan_data(status)`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_perbaikan_nama ON perbaikan_data(nama)`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_perbaikan_no_register ON perbaikan_data(no_register)`);
  } catch (e) { console.log('Migrasi v1.9: tabel perbaikan_data dilewati:', e.message); }
}
migrateV19();

// ---------- Migrasi v1.10 — Fungsi Tugas ----------
// (Keputusan Fayhsa 2 Des 2026 12:58 + 13:00 WIB, dikonfirmasi 16:27–
// 16:28 WIB: hak akses dibedakan per TUGAS/FUNGSI; satu pegawai boleh
// pegang lebih dari satu fungsi; Pejabat + Tugas PK otomatis dari
// jabatan; hapus hanya Kepala/Kasi/Admin TU; fungsi BOLEH menambah izin
// ke modul yang jabatannya tidak punya.)
const FUNGSI_TUGAS_SEED = [
  { kode: 'TUGAS_PK', nama: 'Tugas PK', deskripsi: 'Pembimbing Kemasyarakatan: Litmas, pembimbingan & pengawasan klien caseload-nya', otomatis: 1 },
  // v1.31 — Fungsi ANEV dipensiunkan: pool pemeriksa otomatis dari
  // jabatan fungsional PK Muda/PK Madya, bukan pilihan Admin TU.
  { kode: 'OPERATOR_TPP', nama: 'Operator TPP', deskripsi: 'Mengelola Sidang TPP: menjadwalkan, mencatat peserta & keputusan', otomatis: 0 },
  { kode: 'OPERATOR_REGISTRASI', nama: 'Operator Registrasi', deskripsi: 'Mengelola antrean registrasi, penjamin, layanan & penunjukan PK', otomatis: 0 },
  { kode: 'OPERATOR_BIMKEMAS', nama: 'Operator Bimkemas', deskripsi: 'Mengelola pembimbingan, pengawasan, izin & tahap bimbingan', otomatis: 0 },
  { kode: 'OPERATOR_BIMKER', nama: 'Operator Bimker', deskripsi: 'Mengelola Bimbingan Kerja: asesmen, program & penempatan kerja', otomatis: 0 },
  { kode: 'PEJABAT', nama: 'Pejabat', deskripsi: 'Kepala Bapas + Kasi + Kasubsi (otomatis dari jabatan)', otomatis: 1 },
];
// Hak bawaan per fungsi (§5 rancangan; Fayhsa "OK semua" 16:28 WIB —
// bisa dikoreksi lewat menu Fungsi Tugas). Kolom: [lihat, submit, edit,
// hapus]. "Submit" = mengajukan/mengirim dalam alur (≈ "buat" di
// matriks peran); "edit" = ubah. Fungsi TIDAK PERNAH memberi hapus —
// hapus hanya Kepala/Kasi/Admin TU lewat matriks peran (Fayhsa 16:28 WIB).
const FUNGSI_HAK_DEFAULT = {
  TUGAS_PK: {
    klien: [1, 0, 1, 0], litmas: [1, 0, 1, 0], pendampingan: [1, 0, 0, 0], sidang: [1, 0, 0, 0], pembimbingan: [1, 1, 1, 0], // v1.47: fungsi Tugas PK tidak memberi buat Litmas
    'tugas-saya': [1, 1, 1, 0], agenda: [1, 1, 0, 0], laporan: [1, 0, 0, 0],
  },
  OPERATOR_TPP: { sidang: [1, 1, 1, 0], litmas: [1, 0, 0, 0], laporan: [1, 0, 0, 0] },
  // v1.22 — OPERATOR_REGISTRASI memegang litmas submit: supaya PK yang
  // memegang fungsi ini tetap bisa membuat Litmas lewat gerbang fungsi
  // POST /api/litmas (klarifikasi 08:41 WIB). Berlaku untuk DB baru
  // (seed INSERT OR IGNORE); DB lama: ADMIN_TU memberi lewat menu
  // Fungsi Tugas atau "Kembalikan ke bawaan".
  OPERATOR_REGISTRASI: { registrasi: [1, 1, 1, 0], litmas: [1, 1, 1, 0], pendampingan: [1, 1, 0, 0], klien: [1, 1, 1, 0], 'tugas-pk': [1, 1, 0, 0] }, // v1.47: Bagian Registrasi penuh (klien/litmas/registrasi)
  OPERATOR_BIMKEMAS: { pembimbingan: [1, 1, 1, 0], pengawasan: [1, 1, 1, 0], izin: [1, 1, 1, 0], tahap: [1, 0, 1, 0], kelompok: [1, 1, 1, 0] },
  OPERATOR_BIMKER: { bimker: [1, 1, 1, 0], klien: [1, 0, 0, 0], laporan: [1, 0, 0, 0] },
};
// Pejabat: lihat SEMUA modul (kecuali 'users' & 'hak-akses' yang terkunci
// Admin TU — tidak bisa diberikan lewat fungsi), submit+edit pada sidang,
// pengawasan, izin & pelanggaran (keputusan/persetujuan pejabat).
FUNGSI_HAK_DEFAULT.PEJABAT = {};
for (const m of MODUL_HAK_AKSES) {
  if (m.kode === 'users' || m.kode === 'hak-akses') continue;
  FUNGSI_HAK_DEFAULT.PEJABAT[m.kode] = ['sidang', 'pengawasan', 'izin', 'pelanggaran'].includes(m.kode) ? [1, 1, 1, 0] : [1, 0, 0, 0];
}
function seedFungsiTugas() {
  const insF = db.prepare('INSERT OR IGNORE INTO fungsi_tugas (kode,nama,deskripsi,otomatis,aktif) VALUES (?,?,?,?,1)');
  for (const f of FUNGSI_TUGAS_SEED) insF.run(f.kode, f.nama, f.deskripsi, f.otomatis);
  const idF = db.prepare('SELECT id FROM fungsi_tugas WHERE kode=?');
  const insH = db.prepare('INSERT OR IGNORE INTO fungsi_hak (fungsi_id,modul,boleh_lihat,boleh_submit,boleh_edit,boleh_hapus) VALUES (?,?,?,?,?,?)');
  for (const [kode, perModul] of Object.entries(FUNGSI_HAK_DEFAULT)) {
    const row = idF.get(kode);
    if (!row) continue;
    for (const [modul, v] of Object.entries(perModul)) insH.run(sid(row.id), modul, v[0], v[1], v[2], v[3]);
  }
}
function migrateV110() {
  try {
    db.exec(`CREATE TABLE IF NOT EXISTS fungsi_tugas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kode TEXT NOT NULL UNIQUE,
      nama TEXT NOT NULL,
      deskripsi TEXT,
      otomatis INTEGER NOT NULL DEFAULT 0,
      aktif INTEGER NOT NULL DEFAULT 1
    )`);
    db.exec(`CREATE TABLE IF NOT EXISTS user_fungsi (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      fungsi_id INTEGER NOT NULL REFERENCES fungsi_tugas(id),
      diberikan_oleh INTEGER REFERENCES users(id),
      tgl_diberikan TEXT NOT NULL DEFAULT (datetime('now','localtime')),
      UNIQUE(user_id, fungsi_id)
    )`);
    db.exec(`CREATE TABLE IF NOT EXISTS fungsi_hak (
      fungsi_id INTEGER NOT NULL REFERENCES fungsi_tugas(id),
      modul TEXT NOT NULL,
      boleh_lihat INTEGER NOT NULL DEFAULT 0,
      boleh_submit INTEGER NOT NULL DEFAULT 0,
      boleh_edit INTEGER NOT NULL DEFAULT 0,
      boleh_hapus INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (fungsi_id, modul)
    )`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_user_fungsi_user ON user_fungsi(user_id)`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_user_fungsi_fungsi ON user_fungsi(fungsi_id)`);
  } catch (e) { console.log('Migrasi v1.10: tabel fungsi dilewati:', e.message); return; }
  try { seedFungsiTugas(); } catch (e) { console.log('Migrasi v1.10: seed fungsi dilewati:', e.message); }
}
migrateV110();

// ---------- Migrasi v1.47 — kunci peran/alur (matriks + fungsi) ----------
// Baris matriks lama yang melanggar aturan inti dikembalikan ke 0
// (idempoten; hanya sel yang melanggar, sel lain termasuk perubahan
// sah Admin TU tidak disentuh). Hak fungsi yang melanggar aturan inti
// yang sama dicabut: submit/edit registrasi/litmas/pendampingan/klien
// hanya fungsi OPERATOR_REGISTRASI, sidang hanya OPERATOR_TPP/PEJABAT,
// users/hak-akses tidak pernah lewat fungsi (sudah terkunci v1.10).
// Sebaliknya Operator Registrasi dilengkapi hak klien/litmas edit
// supaya Bagian Registrasi bisa bekerja penuh lewat wizard.
function migrateV147() {
  try {
    let diubah = 0;
    const rows = db.prepare('SELECT * FROM hak_akses').all();
    for (const r of rows) {
      const aturan = ATURAN_INTI_MATRIKS_V147[r.modul];
      if (!aturan) continue;
      const sets = [], vals = [];
      for (const [aksi, peranBoleh] of Object.entries(aturan)) {
        const kol = KOLOM_AKSI_MATRIKS[aksi];
        if (r[kol] && !peranBoleh.includes(r.peran)) { sets.push(`${kol}=0`); }
      }
      if (sets.length) {
        db.prepare(`UPDATE hak_akses SET ${sets.join(', ')} WHERE modul=? AND peran=?`).run(r.modul, r.peran);
        diubah += sets.length;
      }
    }
    if (diubah) console.log(`Migrasi v1.47: ${diubah} sel matriks hak akses yang melanggar aturan inti peran/alur dikembalikan ke tidak boleh`);
  } catch (e) { console.log('Migrasi v1.47 matriks dilewati:', e.message); }
  try {
    let diubah = 0;
    const fungsiRows = db.prepare('SELECT id, kode FROM fungsi_tugas').all();
    const kodeDariId = Object.fromEntries(fungsiRows.map(f => [String(f.id), f.kode]));
    const hakRows = db.prepare('SELECT * FROM fungsi_hak').all();
    for (const h of hakRows) {
      const kode = kodeDariId[String(h.fungsi_id)];
      if (!kode) continue;
      let submit = h.boleh_submit, edit = h.boleh_edit;
      if (['registrasi', 'litmas', 'pendampingan', 'klien'].includes(h.modul) && kode !== 'OPERATOR_REGISTRASI') {
        // Tugas PK tetap boleh edit Litmas (catat pelaksanaan) + klien
        // caseload-nya; submit (buat) tidak.
        if (!(kode === 'TUGAS_PK' && ['litmas', 'klien'].includes(h.modul))) edit = 0;
        submit = 0;
      }
      if (h.modul === 'sidang' && !['OPERATOR_TPP', 'PEJABAT'].includes(kode)) { submit = 0; edit = 0; }
      if (['users', 'hak-akses'].includes(h.modul)) { submit = 0; edit = 0; }
      if (submit !== h.boleh_submit || edit !== h.boleh_edit) {
        db.prepare('UPDATE fungsi_hak SET boleh_submit=?, boleh_edit=? WHERE fungsi_id=? AND modul=?')
          .run(submit, edit, h.fungsi_id, h.modul);
        diubah++;
      }
    }
    // Operator Registrasi dilengkapi (DB lama seed-nya klien lihat saja).
    const op = fungsiRows.find(f => f.kode === 'OPERATOR_REGISTRASI');
    if (op) {
      const ups = db.prepare(`INSERT INTO fungsi_hak (fungsi_id,modul,boleh_lihat,boleh_submit,boleh_edit,boleh_hapus) VALUES (?,?,?,?,?,0)
        ON CONFLICT(fungsi_id,modul) DO UPDATE SET boleh_lihat=1, boleh_submit=1, boleh_edit=1`);
      for (const modul of ['registrasi', 'litmas', 'klien']) ups.run(sid(op.id), modul, 1, 1, 1);
      const upsPend = db.prepare(`INSERT INTO fungsi_hak (fungsi_id,modul,boleh_lihat,boleh_submit,boleh_edit,boleh_hapus) VALUES (?,?,?,?,?,0)
        ON CONFLICT(fungsi_id,modul) DO UPDATE SET boleh_lihat=1, boleh_submit=1`);
      upsPend.run(sid(op.id), 'pendampingan', 1, 1, 0);
    }
    if (diubah) console.log(`Migrasi v1.47: ${diubah} baris hak fungsi yang melanggar aturan inti peran/alur dicabut`);
  } catch (e) { console.log('Migrasi v1.47 fungsi dilewati:', e.message); }
}
migrateV147();

// ---------- Migrasi v1.11 — Alur Otomatis + Monitoring Real-Time ----------
// (Visi Fayhsa 2 Des 2026 17:01 WIB + jawaban 4 pertanyaan 17:10 WIB:
// alur proses OTOMATIS terbentuk, bukan manual — usulan → registrasi →
// penjamin → layanan → surat tugas → PK bekerja (dengan bukti) → anev →
// sidang TPP → finalisasi Srikandi → selesai; monitoring real-time supaya
// timeline/profil valid. Satu klien = satu nomor register seumur hidup;
// usulan berikutnya = alur BARU di bawah klien yang sama.)
function migrateV111() {
  const cols = (t) => db.prepare(`PRAGMA table_info(${t})`).all().map(c => c.name);
  const addCol = (t, col, def) => {
    if (!cols(t).includes(col)) {
      db.exec(`ALTER TABLE ${t} ADD COLUMN ${col} ${def}`);
      console.log(`Migrasi v1.11: ${t}.${col} ditambahkan`);
    }
  };
  try {
    // Satu usulan/layanan = satu alur kasus. litmas_id UNIQUE: satu Litmas
    // hanya punya satu alur (alur baru untuk usulan berikutnya memakai
    // Litmas baru). klien_id NULL hanya untuk alur dari registrasi yang
    // kliennya belum diikat (diisi saat TERDAFTAR).
    db.exec(`CREATE TABLE IF NOT EXISTS alur_kasus (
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
    )`);
    // Timeline append-only: setiap langkah alur dicatat (siapa, kapan, apa).
    db.exec(`CREATE TABLE IF NOT EXISTS alur_event (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      alur_id INTEGER NOT NULL REFERENCES alur_kasus(id),
      jenis TEXT NOT NULL,
      judul TEXT NOT NULL,
      catatan TEXT,
      actor_id INTEGER REFERENCES users(id),
      ref_tabel TEXT,
      ref_id INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
    )`);
    // Surat tugas: diterbitkan OTOMATIS saat tugas_pk dibuat (status DRAFT —
    // tanpa alur persetujuan; template resmi menyusul dari Fayhsa).
    // Nomor ST-YYYY-NNNN unik per tahun (UNIQUE + transaksi saat terbit).
    db.exec(`CREATE TABLE IF NOT EXISTS surat_tugas (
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
    )`);
    // Bukti pelaksanaan PK: MULAI_KERJA + LITMAS dibuat otomatis oleh
    // transisi; DOKUMEN + CATATAN diisi PK lewat API (upload / catatan).
    db.exec(`CREATE TABLE IF NOT EXISTS bukti_pelaksanaan (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      alur_id INTEGER NOT NULL REFERENCES alur_kasus(id),
      tugas_id INTEGER REFERENCES tugas_pk(id),
      jenis TEXT NOT NULL CHECK (jenis IN ('MULAI_KERJA','DOKUMEN','CATATAN','LITMAS')),
      judul TEXT NOT NULL,
      catatan TEXT,
      dokumen_id INTEGER REFERENCES dokumen(id),
      created_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
    )`);
    // Penugasan anev manual (Fayhsa 17:10 WIB): pemeriksa dipilih, bukan
    // otomatis. Satu penugasan aktif (DITUGASKAN) per Litmas; selesai saat
    // anev diputuskan; dibatalkan bila diganti pemeriksa lain.
    db.exec(`CREATE TABLE IF NOT EXISTS anev_penugasan (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      litmas_id INTEGER NOT NULL REFERENCES litmas(id),
      pemeriksa_id INTEGER NOT NULL REFERENCES users(id),
      ditugaskan_oleh INTEGER REFERENCES users(id),
      tgl_ditugaskan TEXT NOT NULL DEFAULT (datetime('now','localtime')),
      status TEXT NOT NULL DEFAULT 'DITUGASKAN' CHECK (status IN ('DITUGASKAN','SELESAI','DIBATALKAN'))
    )`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_alur_klien ON alur_kasus(klien_id)`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_alur_tahap ON alur_kasus(tahap)`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_alur_pk ON alur_kasus(pk_id)`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_alur_event_alur ON alur_event(alur_id)`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_surat_tugas_alur ON surat_tugas(alur_id)`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_bukti_alur ON bukti_pelaksanaan(alur_id)`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_anev_tugas_litmas ON anev_penugasan(litmas_id)`);
    // Jabatan fungsional PK (untuk jenjang anev §4): kosong = PK Pertama.
    addCol('users', 'jabatan_fungsional', "TEXT CHECK (jabatan_fungsional IS NULL OR jabatan_fungsional IN ('PK_PERTAMA','PK_MUDA','PK_MADYA','PK_UTAMA'))");
    // Tautan tugas -> alur (diisi saat surat tugas diterbitkan).
    addCol('tugas_pk', 'alur_id', 'INTEGER REFERENCES alur_kasus(id)');
  } catch (e) { console.log('Migrasi v1.11: tabel alur dilewati:', e.message); return; }
  // Modul matriks baru (INSERT OR IGNORE — aman bila Admin sudah mengubah
  // matriks; seedHakAkses memakai HAK_AKSES_DEFAULT yang sudah ditambah
  // 'alur' + 'monitoring').
  try { seedHakAkses(); } catch (e) { console.log('Migrasi v1.11: seed matriks dilewati:', e.message); }
  // Backfill (§10): satu alur per Litmas lama, tahap diturunkan dari kondisi
  // Litmas/sidang/anev/finalisasi saat ini. TIDAK mengubah data lama; TIDAK
  // ada backfill surat tugas (surat tugas hanya untuk penugasan PK baru).
  // Idempotent: INSERT OR IGNORE (UNIQUE litmas_id) + lewati yang sudah ada.
  // Juga berjalan tiap start, sehingga Litmas hasil impor (yang tidak
  // melewati hook alur) ikut mendapat alur setelah restart.
  try {
    const sudahAda = new Set(db.prepare('SELECT litmas_id FROM alur_kasus WHERE litmas_id IS NOT NULL').all().map(r => r.litmas_id));
    const rows = db.prepare(`SELECT l.*,
      (SELECT 1 FROM finalisasi_laporan f WHERE f.litmas_id=l.id AND f.status='SELESAI' LIMIT 1) AS fin_selesai,
      (SELECT st.status FROM sidang_klien sk JOIN sidang_tpp st ON st.id=sk.sidang_id WHERE sk.litmas_id=l.id ORDER BY sk.id DESC LIMIT 1) AS sidang_status,
      (SELECT a.hasil FROM anev_litmas a WHERE a.litmas_id=l.id ORDER BY a.id DESC LIMIT 1) AS anev_hasil,
      (SELECT kd.id FROM kedudukan_hukum kd WHERE kd.klien_id=l.klien_id AND kd.program=l.jenis_litmas ORDER BY kd.id DESC LIMIT 1) AS ked_program,
      (SELECT kd.id FROM kedudukan_hukum kd WHERE kd.klien_id=l.klien_id ORDER BY kd.id DESC LIMIT 1) AS ked_terakhir
      FROM litmas l ORDER BY l.tgl_diterima, l.id`).all();
    if (!rows.length) return;
    const insAlur = db.prepare(`INSERT OR IGNORE INTO alur_kasus (klien_id,kedudukan_id,litmas_id,jenis_usulan,tahap,status,pk_id,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)`);
    const insEvent = db.prepare(`INSERT INTO alur_event (alur_id,jenis,judul,catatan,actor_id,created_at) VALUES (?,?,?,?,?,?)`);
    let dibuat = 0;
    jalankanTransaksi(() => {
      for (const l of rows) {
        if (sudahAda.has(l.id)) continue;
        let tahap = 'PELAKSANAAN', status = 'BERJALAN';
        if (l.fin_selesai) { tahap = 'SELESAI'; status = 'SELESAI'; }
        else if (l.sidang_status) { tahap = l.sidang_status === 'Selesai' ? 'FINALISASI' : 'SIDANG_TPP'; }
        else if (l.anev_hasil === 'LAYAK_SIDANG' && l.status === 'Selesai') tahap = 'ANTRIAN_TPP';
        else if (l.status === 'Selesai') tahap = 'ANEV';
        const tgl = l.tgl_diterima || l.tgl_permintaan || '2026-12-02';
        const info = insAlur.run(sid(l.klien_id), sid(l.ked_program || l.ked_terakhir || null), sid(l.id), l.jenis_litmas || 'Pembimbingan', tahap, status, sid(l.pk_id), tgl, tgl);
        if (!info.lastInsertRowid) continue;
        dibuat++;
        const selesai = l.status === 'Selesai';
        insEvent.run(sid(info.lastInsertRowid), selesai ? 'LITMAS_DIKIRIM' : 'USULAN', selesai ? 'Litmas selesai (data historis)' : 'Usulan masuk (data historis)', 'Alur dibuat otomatis dari data Litmas lama (backfill v1.11) — tahap diturunkan dari kondisi saat ini.', null, tgl);
      }
    });
    if (dibuat > 0) console.log(`Migrasi v1.11: backfill ${dibuat} alur dari Litmas lama`);
  } catch (e) { console.log('Migrasi v1.11: backfill alur dilewati:', e.message); }
}
migrateV111();

// ---------- Migrasi v1.12 — Chat diskusi anev (Fayhsa 17:59 WIB) ----------
// Tabel diskusi_anev: satu thread chat per Litmas (penulis + pemeriksa
// yang ditunjuk + struktural). Pesan sistem (pengirim_id NULL, sistem=1):
// penunjukan/penggantian pemeriksa, putusan anev, revisi Litmas setelah
// PERLU_PERBAIKAN. Tidak ada backfill (chat mulai kosong).
function migrateV112() {
  try {
    db.exec(`CREATE TABLE IF NOT EXISTS diskusi_anev (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      litmas_id INTEGER NOT NULL REFERENCES litmas(id),
      alur_id INTEGER REFERENCES alur_kasus(id),
      pengirim_id INTEGER REFERENCES users(id),
      pesan TEXT NOT NULL,
      sistem INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
    )`);
    db.exec(`CREATE INDEX IF NOT EXISTS idx_diskusi_litmas ON diskusi_anev(litmas_id, created_at)`);
  } catch (e) { console.log('Migrasi v1.12: tabel diskusi dilewati:', e.message); }
}
migrateV112();

// ---------- Migrasi v1.13 — Login NIP + Izin LN Bapas-only (Fayhsa 18:05 WIB) ----------
// - users.nip (nullable; indeks unik parsial — user lama tanpa NIP tetap jalan).
// - Normalisasi tahap izin LUAR_NEGERI lama ke alur baru 7 langkah (§5):
//   REKOMENDASI_KEJAKSAAN -> VERIFIKASI_PK; KANWIL_VERIFIKASI, TPP_KANWIL,
//   DITJENPAS_VERIFIKASI -> TPP_BAPAS; IMIGRASI_BEBAS_CEKAL, TPP_PUSAT,
//   PERSETUJUAN_MENTERI -> DISETUJUI; DITERBITKAN_DIRJENPAS -> SK_DITERBITKAN.
//   Tahap lama dicatat di tahap_riwayat sebelum diubah. Izin hanya dibuat
//   lewat aplikasi (bukan impor) — baris yang kena migrasi diperkirakan
//   0/sedikit; migrasinya tetap defensif (try/catch, tanpa ubah baris lain).
function migrateV113() {
  // v1.13 — CHECK lama izin.penetapan_oleh hanya mengizinkan MENTERI/DIRJENPAS,
  // padahal alur LN kini Bapas-only (KEPALA_BAPAS). SQLite tidak bisa ALTER CHECK,
  // jadi tabel dibangun ulang (prosedur standar SQLite) bila definisi tersimpan
  // belum mengenal KEPALA_BAPAS. Data dipertahankan apa adanya.
  try {
    const def = db.prepare(`SELECT sql FROM sqlite_master WHERE type='table' AND name='izin'`).get();
    if (def && def.sql && !def.sql.includes('KEPALA_BAPAS')) {
      db.exec('PRAGMA foreign_keys=OFF');
      try {
        db.exec('BEGIN');
        db.exec(`CREATE TABLE izin_baru (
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
)`);
        db.exec(`INSERT INTO izin_baru (id, klien_id, jenis, tujuan, alasan, tgl_berangkat, tgl_pulang, tgl_permohonan, status, tahap_riwayat, dokumen_checklist, no_surat_izin, tgl_surat_izin, penetapan_oleh, izin_ke, tiket_berangkat, tiket_pulang, laporan_pelaksanaan, pembatalan_alasan, created_by, created_at) SELECT id, klien_id, jenis, tujuan, alasan, tgl_berangkat, tgl_pulang, tgl_permohonan, status, tahap_riwayat, dokumen_checklist, no_surat_izin, tgl_surat_izin, penetapan_oleh, izin_ke, tiket_berangkat, tiket_pulang, laporan_pelaksanaan, pembatalan_alasan, created_by, created_at FROM izin`);
        db.exec('DROP TABLE izin');
        db.exec('ALTER TABLE izin_baru RENAME TO izin');
        db.exec(`CREATE INDEX IF NOT EXISTS idx_izin_klien ON izin(klien_id)`);
        db.exec(`CREATE INDEX IF NOT EXISTS idx_izin_status ON izin(status)`);
        db.exec('COMMIT');
        console.log('Migrasi v1.13: tabel izin dibangun ulang (CHECK penetapan_oleh kini mengenal KEPALA_BAPAS)');
      } catch (e) {
        try { db.exec('ROLLBACK'); } catch (_) {}
        console.log('Migrasi v1.13: rebuild tabel izin dilewati:', e.message);
      } finally {
        db.exec('PRAGMA foreign_keys=ON');
      }
    }
  } catch (e) { console.log('Migrasi v1.13: cek CHECK izin dilewati:', e.message); }
  try {
    const cols = (t) => db.prepare(`PRAGMA table_info(${t})`).all().map(c => c.name);
    if (!cols('users').includes('nip')) {
      db.exec(`ALTER TABLE users ADD COLUMN nip TEXT`);
      console.log('Migrasi v1.13: users.nip ditambahkan');
    }
    db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS idx_users_nip ON users(nip) WHERE nip IS NOT NULL AND nip <> ''`);
  } catch (e) { console.log('Migrasi v1.13: kolom nip dilewati:', e.message); }
  try {
    const peta = {
      REKOMENDASI_KEJAKSAAN: 'VERIFIKASI_PK',
      KANWIL_VERIFIKASI: 'TPP_BAPAS', TPP_KANWIL: 'TPP_BAPAS', DITJENPAS_VERIFIKASI: 'TPP_BAPAS',
      IMIGRASI_BEBAS_CEKAL: 'DISETUJUI', TPP_PUSAT: 'DISETUJUI', PERSETUJUAN_MENTERI: 'DISETUJUI',
      DITERBITKAN_DIRJENPAS: 'SK_DITERBITKAN'
    };
    const rows = db.prepare(`SELECT * FROM izin WHERE jenis='LUAR_NEGERI' AND status IN (${Object.keys(peta).map(() => '?').join(',')})`).all(...Object.keys(peta));
    let diubah = 0;
    for (const r of rows) {
      const riwayat = parseJsonField(r.tahap_riwayat, []);
      riwayat.push({ tahap: r.status, tanggal: hariIniLocal(), oleh: 'Migrasi v1.13', catatan: 'Alur LN disederhanakan ke Bapas saja (keputusan Fayhsa 2 Des 2026) — tahap lama: ' + r.status });
      db.prepare('UPDATE izin SET status=?, tahap_riwayat=? WHERE id=?').run(peta[r.status], JSON.stringify(riwayat), r.id);
      diubah++;
    }
    if (diubah > 0) console.log(`Migrasi v1.13: ${diubah} izin luar negeri dinormalisasi ke alur Bapas-only`);
  } catch (e) { console.log('Migrasi v1.13: normalisasi izin LN dilewati:', e.message); }
}
migrateV113();

// ---------- Migrasi v1.14 — Kolom pegawai di users (Fayhsa 19:13 WIB) ----------
// users.pangkat_golongan / users.jabatan / users.bagian — kolom yang tampil
// di daftar pegawai (Manajemen User). Pola sama seperti migrasi ringan
// sebelumnya: tambah hanya bila kolom belum ada (idempotent, aman di-restart).
// Tidak ada statement tiap-start yang memakai ketiga kolom ini sebelum
// migrasi (SELECT /api/users baru dibaca setelah migrasi jalan).
function migrateV114() {
  const cols = (t) => db.prepare(`PRAGMA table_info(${t})`).all().map(c => c.name);
  const addCol = (t, col, def) => {
    if (!cols(t).includes(col)) {
      db.exec(`ALTER TABLE ${t} ADD COLUMN ${col} ${def}`);
      console.log(`Migrasi v1.14: ${t}.${col} ditambahkan`);
    }
  };
  addCol('users', 'pangkat_golongan', 'TEXT');
  addCol('users', 'jabatan', 'TEXT');
  addCol('users', 'bagian', 'TEXT');
}
migrateV114();

// ---------- Migrasi v1.15 — Rapikan data referensi (Fayhsa 3 Des 2026) ----------
// 1. ref_jenis_litmas: isi 28 nama_litmas kosong dari jenis + kelompok
//    (DEWASA/ANAK/PENDAMPINGAN_ANAK); baris UMUM yang sudah terisi tidak diubah.
// 2. ref_tindak_pidana: 9 baris KUHP 2023 tanpa kategori (Percobaan 17/18,
//    Penyertaan 20/21, Daluarsa Aduan 29, Pengaduan 440/441/442, Pidana
//    Tambahan 456) masuk kategori baru 7 "Ketentuan Umum Pidana".
// 3. ref_tindak_pidana: normalisasi string kosong '' menjadi NULL (pasal,
//    undang_undang, pasal_uu_perkara) supaya tampil konsisten '—' di tabel.
// 4. ref_tindak_pidana: perbaiki pasal_uu_perkara rusak berpola
//    'Pasal <nama UU>' (cth. 'Pasal KUHP') menjadi '<UU> / <perkara>'.
// CATATAN: baris grup Senjata Api UU Darurat 12/1951 dengan pasal kosong
// TIDAK diisi '2' — baris pasal 2 ('Pasal 2 UU Darurat No. 12 Tahun 1951')
// sudah ada; mengisi baris grup akan menciptakan duplikat persis. Baris
// grup dibiarkan (pasal NULL) seperti 72 baris grup lainnya.
// Idempotent: semua UPDATE memakai WHERE yang setelah jalan pertama tidak
// lagi cocok; restart aman.
function migrateV115() {
  try {
    const r1 = db.prepare(`UPDATE ref_jenis_litmas SET nama_litmas = jenis || ' (' || CASE kelompok WHEN 'DEWASA' THEN 'Dewasa' WHEN 'ANAK' THEN 'Anak' WHEN 'PENDAMPINGAN_ANAK' THEN 'Pendampingan Anak' ELSE kelompok END || ')' WHERE nama_litmas IS NULL OR TRIM(nama_litmas) = ''`).run();
    if (r1.changes) console.log(`Migrasi v1.15: ref_jenis_litmas nama_litmas diisi ${r1.changes} baris`);
  } catch (e) { console.log('Migrasi v1.15 (nama_litmas) dilewati:', e.message); }
  try {
    const sembilan = [['17', 'UU No. 1 Tahun 2023'], ['18', 'UU No. 1 Tahun 2023'], ['20', 'UU No. 1 Tahun 2023'], ['21', 'UU No. 1 Tahun 2023'], ['29', 'UU No. 1 Tahun 2023'], ['440', 'UU No. 1 Tahun 2023'], ['441', 'UU No. 1 Tahun 2023'], ['442', 'UU No. 1 Tahun 2023'], ['456', 'UU No. 1 Tahun 2023']];
    const upd = db.prepare(`UPDATE ref_tindak_pidana SET kategori = 7, kategori_nama = 'Ketentuan Umum Pidana', perlu_dilengkapi = 0 WHERE pasal = ? AND undang_undang = ? AND perlu_dilengkapi = 1`);
    let n = 0;
    for (const [p, uu] of sembilan) n += upd.run(p, uu).changes;
    if (n) console.log(`Migrasi v1.15: ref_tindak_pidana ${n} baris masuk kategori 7 (Ketentuan Umum Pidana)`);
  } catch (e) { console.log('Migrasi v1.15 (kategori 7) dilewati:', e.message); }
  try {
    const r3 = db.prepare(`UPDATE ref_tindak_pidana SET pasal = NULL WHERE pasal = ''`).run();
    if (r3.changes) console.log(`Migrasi v1.15: ref_tindak_pidana pasal kosong -> NULL (${r3.changes} baris)`);
    const r4 = db.prepare(`UPDATE ref_tindak_pidana SET pasal_uu_perkara = undang_undang || ' / ' || perkara WHERE (pasal IS NULL OR TRIM(pasal) = '') AND pasal_uu_perkara = 'Pasal ' || undang_undang AND undang_undang IS NOT NULL AND undang_undang <> ''`).run();
    if (r4.changes) console.log(`Migrasi v1.15: ref_tindak_pidana pasal_uu_perkara diperbaiki ${r4.changes} baris`);
    const r5 = db.prepare(`UPDATE ref_tindak_pidana SET undang_undang = NULL WHERE undang_undang = ''`).run();
    const r6 = db.prepare(`UPDATE ref_tindak_pidana SET pasal_uu_perkara = NULL WHERE pasal_uu_perkara = ''`).run();
    if (r5.changes + r6.changes) console.log(`Migrasi v1.15: ref_tindak_pidana string kosong -> NULL (${r5.changes + r6.changes} sel)`);
  } catch (e) { console.log('Migrasi v1.15 (normalisasi pasal) dilewati:', e.message); }
}
migrateV115();

// ---------- Migrasi v1.22 — Dua Alur: Litmas vs Klien Aktif (Fayhsa 11 Des 2026) ----------
// Rancangan: ~/workspace/rancangan-v122.md §3.7–§3.8. Prinsip:
//  - Kolom DULU, index BELAKANGAN (pelajaran v1.13); idempotent via
//    PRAGMA table_info per kolom; TANPA backfill massal, TANPA UPDATE data
//    lama (kolom baru NULL untuk semua baris lama; klien.no_sk TIDAK disalin).
//  - Backup otomatis data/monalisa.db.bak-* SEBELUM menulis apa pun.
//  - db/schema.sql 0 perubahan (kolom baru hanya lewat migrasi ini).
//  - Referensi penerbit dasar hukum (Q4): tabel baru ref_penerbit_dasar_hukum
//    + seed dari db/ref-penerbit-dasar-hukum.json (pola upsert migrateV18:
//    INSERT OR IGNORE, edit manual dihormati, restart aman).
const PENERBIT_DASAR_HUKUM_SEED = INSTANSI.penerbit_dasar_hukum;
function migrateV122() {
  // (0) Backup otomatis dulu (pola v1.17 §5 rancangan).
  try {
    const dbPath = path.join(__dirname, 'data', 'monalisa.db');
    if (fs.existsSync(dbPath)) {
      const stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
      const bakPath = path.join(__dirname, 'data', `monalisa.db.bak-${stamp}`);
      if (!fs.existsSync(bakPath)) { fs.copyFileSync(dbPath, bakPath); console.log(`Migrasi v1.22: backup database dibuat di ${bakPath}`); }
    }
  } catch (e) { console.log('Migrasi v1.22 (backup) dilewati:', e.message); }
  // (a) Tabel referensi penerbit dasar hukum (Q4) + seed nilai awal.
  try {
    db.exec(`CREATE TABLE IF NOT EXISTS ref_penerbit_dasar_hukum (id INTEGER PRIMARY KEY AUTOINCREMENT, nama TEXT UNIQUE NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')))`);
    let seed = PENERBIT_DASAR_HUKUM_SEED;
    try {
      // v1.46 — berkas referensi repo berisi daftar wilayah asal;
      // bila config instansi ada, daftar config yang berlaku.
      if (INSTANSI.dari_file) throw new Error('pakai config instansi');
      const p = path.join(__dirname, 'db', 'ref-penerbit-dasar-hukum.json');
      if (fs.existsSync(p)) { const j = JSON.parse(fs.readFileSync(p, 'utf8')); if (Array.isArray(j) && j.length) seed = j.map(x => (typeof x === 'string' ? x : x.nama)).filter(Boolean); }
    } catch (e) { console.log('Migrasi v1.22: baca ref-penerbit-dasar-hukum.json gagal, pakai seed bawaan:', e.message); }
    const ins = db.prepare('INSERT OR IGNORE INTO ref_penerbit_dasar_hukum (nama) VALUES (?)');
    let n = 0;
    for (const nama of seed) n += ins.run(nama).changes;
    if (n > 0) console.log(`Migrasi v1.22: ref_penerbit_dasar_hukum di-seed ${n} baris`);
  } catch (e) { console.log('Migrasi v1.22 (ref penerbit) dilewati:', e.message); }
  // (b) 7 kolom baru di registrasi — KOLOM DULU, baru index (c).
  const cols = (t) => db.prepare(`PRAGMA table_info(${t})`).all().map(c => c.name);
  const addCol = (t, col, def) => {
    if (!cols(t).includes(col)) {
      db.exec(`ALTER TABLE ${t} ADD COLUMN ${col} ${def}`);
      console.log(`Migrasi v1.22: ${t}.${col} ditambahkan`);
    }
  };
  addCol('registrasi', 'finalisasi_id', 'INTEGER REFERENCES finalisasi_laporan(id)');
  addCol('registrasi', 'dasar_hukum_jenis', "TEXT CHECK (dasar_hukum_jenis IN ('SK_REINTEGRASI','PENETAPAN_HAKIM','PUTUSAN_HAKIM','SK_PB','LAINNYA'))");
  addCol('registrasi', 'dasar_hukum_nomor', 'TEXT');
  addCol('registrasi', 'dasar_hukum_tanggal', 'TEXT');
  addCol('registrasi', 'dasar_hukum_penerbit', 'TEXT');
  addCol('registrasi', 'dasar_hukum_dokumen_id', 'INTEGER REFERENCES dokumen(id)');
  addCol('registrasi', 'kedudukan_id', 'INTEGER REFERENCES kedudukan_hukum(id)');
  // (c) Index — SETELAH semua kolom dipastikan ada.
  try {
    db.exec('CREATE INDEX IF NOT EXISTS idx_registrasi_finalisasi ON registrasi(finalisasi_id)');
    db.exec('CREATE INDEX IF NOT EXISTS idx_registrasi_kedudukan ON registrasi(kedudukan_id)');
    db.exec('CREATE INDEX IF NOT EXISTS idx_registrasi_dasar_hukum ON registrasi(dasar_hukum_jenis, dasar_hukum_nomor)');
  } catch (e) { console.log('Migrasi v1.22 (index) dilewati:', e.message); }
}
migrateV122();

// ---------- Migrasi v1.30 — Pengingat Fonnte + Sprint Litmas ----------
// Rancangan: ~/workspace/rancangan-fonnte-sprint.md §8 (7 butir; butir 7
// .env/.env.example FONNTE_TOKEN di luar DB). Kolom DULU, index BELAKANGAN;
// idempotent; TANPA backfill (kolom baru NULL untuk baris lama — tanggal
// 2/3 TIDAK ditebak dari data lama). Tanpa ubah surat_tugas/tugas_pk/
// alur_kasus/kedudukan_hukum/matriks/keaktifan.
function migrateV130() {
  const cols = (t) => db.prepare(`PRAGMA table_info(${t})`).all().map(c => c.name);
  const addCol = (t, col, def) => {
    if (!cols(t).includes(col)) {
      db.exec(`ALTER TABLE ${t} ADD COLUMN ${col} ${def}`);
      console.log(`Migrasi v1.30: ${t}.${col} ditambahkan`);
    }
  };
  addCol('users', 'no_telp', 'TEXT');
  addCol('penjamin', 'pekerjaan', 'TEXT');
  addCol('litmas', 'tgl_duapertiga', 'TEXT');
  addCol('litmas', 'sprint_url', 'TEXT');
  try {
    // Sprint (Surat Perintah) — tabel BARU, coexist dengan surat_tugas ST.
    // Nomor urut DIKOSONGKAN atas keputusan Fayhsa: teks lengkap disimpan.
    db.exec(`CREATE TABLE IF NOT EXISTS surat_perintah (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      litmas_id INTEGER NOT NULL REFERENCES litmas(id),
      tugas_id INTEGER REFERENCES tugas_pk(id),
      alur_id INTEGER REFERENCES alur_kasus(id),
      klien_id INTEGER REFERENCES klien(id),
      pk_id INTEGER REFERENCES users(id),
      nomor TEXT NOT NULL DEFAULT 'PK.07.01/…..', -- v1.46: nomor diterbitkan dari kode surat config instansi (generateSprint)
      tgl_sprint TEXT NOT NULL DEFAULT (date('now','localtime')),
      tgl_mulai_pelaksanaan TEXT,
      status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','TERBIT')),
      dokumen_ttd_id INTEGER REFERENCES dokumen(id),
      template_version TEXT NOT NULL DEFAULT 'v1.30-sprint',
      created_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
    )`);
    // Log pengingat — kegagalan/lewatan harus TERLIHAT, bukan hilang.
    // Kolom tanggal = tanggal sapu (dedupe deadline per hari). Dedupe
    // memakai UNIQUE INDEX parsial (bukan UNIQUE tabel) supaya alih tugas
    // berulang ke PK berbeda tetap bisa mengirim, sementara penunjukan
    // satu tugas tetap maksimal satu pesan dan deadline satu baris per
    // (litmas, jenis, tanggal sapu).
    db.exec(`CREATE TABLE IF NOT EXISTS pengingat_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      jenis TEXT NOT NULL CHECK (jenis IN ('PENUNJUKAN','DEADLINE_H3','DEADLINE_H1','DEADLINE_LEWAT','ALIH_TUGAS')),
      litmas_id INTEGER REFERENCES litmas(id),
      tugas_id INTEGER REFERENCES tugas_pk(id),
      pk_id INTEGER REFERENCES users(id),
      target TEXT,
      status TEXT NOT NULL CHECK (status IN ('TERKIRIM','GAGAL','DILEWATI')),
      alasan TEXT,
      fonnte_id TEXT,
      respons TEXT,
      tanggal TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
    )`);
    db.exec('CREATE INDEX IF NOT EXISTS idx_sprint_litmas ON surat_perintah(litmas_id)');
    db.exec('CREATE INDEX IF NOT EXISTS idx_sprint_tugas ON surat_perintah(tugas_id)');
    db.exec('CREATE INDEX IF NOT EXISTS idx_pengingat_litmas ON pengingat_log(litmas_id)');
    db.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_pengingat_penunjukan_unik ON pengingat_log(tugas_id, jenis) WHERE jenis='PENUNJUKAN' AND tugas_id IS NOT NULL");
    db.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_pengingat_deadline_unik ON pengingat_log(litmas_id, jenis, tanggal) WHERE jenis IN ('DEADLINE_H3','DEADLINE_H1','DEADLINE_LEWAT') AND litmas_id IS NOT NULL AND tanggal IS NOT NULL");
  } catch (e) { console.log('Migrasi v1.30: tabel sprint/pengingat dilewati:', e.message); }
  // v1.32 — log "belum aktif" pindah ke migrateV132 (sumber token kini
  // token admin di DB ATAU .env, bukan .env saja).
}
migrateV130();

// ---------- v1.32 — Ruang Admin Fonnte: sumber token ----------
// Token admin (diisi Admin TU di menu Admin Fonnte) tersimpan server-side
// di tabel pengaturan dan MENGALAHKAN FONNTE_TOKEN .env; .env jadi
// cadangan bila token admin kosong/dihapus. Nilai token TIDAK PERNAH
// dikirim ke browser (hanya bentuk tersamar), tidak masuk log/chat/git.
// Trade-off penyimpanan di DB: backup DB ikut membawa token (backup harus
// diperlakukan seperti .env — jangan dibagikan); keuntungannya Admin TU
// bisa ganti token tanpa akses file server/restart.
function tokenFonnteAdmin() {
  try {
    const r = db.prepare("SELECT nilai FROM pengaturan WHERE kunci='fonnte_token'").get();
    return r && r.nilai ? String(r.nilai).trim() : '';
  } catch (e) { return ''; } // tabel belum ada (DB sangat lama, pra-migrasi)
}
function tokenFonnteEnv() {
  return process.env.FONNTE_TOKEN ? String(process.env.FONNTE_TOKEN).trim() : '';
}
function tokenFonnteEfektif() {
  return tokenFonnteAdmin() || tokenFonnteEnv();
}
function sumberTokenFonnte() {
  if (tokenFonnteAdmin()) return 'admin';
  if (tokenFonnteEnv()) return 'env';
  return 'tidak_ada';
}
function fonnteAktif() {
  return !!tokenFonnteEfektif();
}

// ---------- Migrasi v1.32 — Ruang Admin Fonnte ----------
// (1) Tabel pengaturan (kunci/nilai) untuk token admin.
// (2) pengingat_log: jenis baru 'UJI' (pesan uji Admin TU) + kolom pesan
//     (teks pesan uji, supaya bisa dikirim ulang; pesan penunjukan/
//     deadline TIDAK disimpan — dirender ulang dari data seperti v1.30).
//     CHECK lama tidak memuat 'UJI', jadi tabel dibangun ulang sekali
//     (pola rebuild izin v1.13); baris lama disalin utuh, index dibuat
//     ulang. Idempotent: rebuild hanya bila definisi lama terdeteksi.
function migrateV132() {
  try {
    db.exec(`CREATE TABLE IF NOT EXISTS pengaturan (
      kunci TEXT PRIMARY KEY,
      nilai TEXT,
      diubah_oleh INTEGER REFERENCES users(id),
      diubah_pada TEXT
    )`);
    const def = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='pengingat_log'").get();
    if (def && def.sql && !def.sql.includes("'UJI'")) {
      const colsLama = db.prepare('PRAGMA table_info(pengingat_log)').all().map(c => c.name);
      const salin = ['id', 'jenis', 'litmas_id', 'tugas_id', 'pk_id', 'target', 'status', 'alasan', 'fonnte_id', 'respons', 'tanggal', 'created_at']
        .filter(c => colsLama.includes(c));
      db.exec('BEGIN');
      try {
        db.exec(`CREATE TABLE pengingat_log_baru (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          jenis TEXT NOT NULL CHECK (jenis IN ('PENUNJUKAN','DEADLINE_H3','DEADLINE_H1','DEADLINE_LEWAT','ALIH_TUGAS','UJI')),
          litmas_id INTEGER REFERENCES litmas(id),
          tugas_id INTEGER REFERENCES tugas_pk(id),
          pk_id INTEGER REFERENCES users(id),
          target TEXT,
          status TEXT NOT NULL CHECK (status IN ('TERKIRIM','GAGAL','DILEWATI')),
          alasan TEXT,
          fonnte_id TEXT,
          respons TEXT,
          tanggal TEXT,
          pesan TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
        )`);
        db.exec(`INSERT INTO pengingat_log_baru (${salin.join(',')}) SELECT ${salin.join(',')} FROM pengingat_log`);
        db.exec('DROP TABLE pengingat_log');
        db.exec('ALTER TABLE pengingat_log_baru RENAME TO pengingat_log');
        db.exec('CREATE INDEX IF NOT EXISTS idx_pengingat_litmas ON pengingat_log(litmas_id)');
        db.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_pengingat_penunjukan_unik ON pengingat_log(tugas_id, jenis) WHERE jenis='PENUNJUKAN' AND tugas_id IS NOT NULL");
        db.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_pengingat_deadline_unik ON pengingat_log(litmas_id, jenis, tanggal) WHERE jenis IN ('DEADLINE_H3','DEADLINE_H1','DEADLINE_LEWAT') AND litmas_id IS NOT NULL AND tanggal IS NOT NULL");
        db.exec('COMMIT');
        console.log('Migrasi v1.32: pengingat_log dibangun ulang (jenis UJI + kolom pesan)');
      } catch (e) {
        try { db.exec('ROLLBACK'); } catch (e2) { /* abaikan */ }
        throw e;
      }
    } else if (def) {
      const cols = db.prepare('PRAGMA table_info(pengingat_log)').all().map(c => c.name);
      if (!cols.includes('pesan')) db.exec('ALTER TABLE pengingat_log ADD COLUMN pesan TEXT');
    }
  } catch (e) { console.log('Migrasi v1.32 dilewati:', e.message); }
  if (!fonnteAktif()) console.log('Pengingat WhatsApp belum aktif — pengingat WA nonaktif (tugas & sprint tetap berjalan normal).');
}
migrateV132();

// v1.34 — Arsip data salah input (soft-delete, persetujuan Fayhsa
// 13 Des 2026 01:42 WIB): kolom arsip_pada/arsip_oleh/arsip_alasan di
// klien, penjamin, litmas, kedudukan_hukum (assign layanan). Data
// terarsip disaring di server (klienScope, turunan keaktifan, daftar
// Litmas/tugas/alur, Profil 360) dan hanya bisa diarsipkan/dipulihkan
// ADMIN_TU lewat /api/arsip. Migrasi idempotent, aman di DB legacy
// TEXT (kolom baru TEXT, baris lama NULL = tidak terarsip).
function migrateV134() {
  const cols = (t) => { try { return db.prepare(`PRAGMA table_info(${t})`).all().map(c => c.name); } catch (e) { return []; } };
  // v1.29 — pendampingan ikut arsip (kolomnya sudah ada dari
  // schema.sql; daftar ini pengaman bila tabel dibuat jalur lain).
  for (const t of ['klien', 'penjamin', 'litmas', 'kedudukan_hukum', 'pendampingan']) {
    const ada = cols(t);
    if (!ada.length) continue;
    for (const [col, def] of [['arsip_pada', 'TEXT'], ['arsip_oleh', 'TEXT'], ['arsip_alasan', 'TEXT']]) {
      if (!ada.includes(col)) {
        try { db.exec(`ALTER TABLE ${t} ADD COLUMN ${col} ${def}`); console.log(`Migrasi v1.34: ${t}.${col} ditambahkan`); }
        catch (e) { console.log(`Migrasi v1.34 dilewati (${t}.${col}):`, e.message); }
      }
    }
    // JANGAN buat index arsip_pada: hampir semua baris NULL, index itu
    // membuat perencana memilih pindai arsip ketimbang index klien_id
    // pada predikat turunan per klien (dashboard jadi sangat lambat).
    try { db.exec(`DROP INDEX IF EXISTS idx_${t}_arsip`); } catch (e) { /* abaikan */ }
  }
}
migrateV134();

// v1.36 — Nomor register klien standar registrasi resmi (keputusan
// Fayhsa 13 Des 2026): NNNN/KODE/BULAN_ROMAWI/TAHUN, urutan SATU
// gabungan semua kategori per tahun registrasi, reset tiap tahun.
// Tabel penghitung per tahun supaya urutan tidak mundur bila klien
// bernomor resmi diarsipkan; generator juga melanjutkan sesudah nomor
// resmi terbesar yang sudah ada di data (termasuk hasil impor).
// Migrasi idempotent; tabel baru kosong = tidak mengubah data lama.
function migrateV136() {
  try {
    db.exec(`CREATE TABLE IF NOT EXISTS nomor_register_urut (
      tahun INTEGER PRIMARY KEY,
      urut_terakhir INTEGER NOT NULL DEFAULT 0
    )`);
  } catch (e) { console.log('Migrasi v1.36 dilewati:', e.message); }
}
migrateV136();

// v1.37 — Integrasi sprint Google Docs (Apps Script): email Google PK
// (users.email_google, diisi Admin TU di Manajemen User), pengaturan
// URL + token rahasia di tabel pengaturan (kunci apps_script_url /
// apps_script_token, pola v1.32), dan log hasil integrasi
// (sprint_integrasi_log) yang terlihat Admin TU/Kepala. Migrasi
// idempotent, aman DB legacy TEXT; kolom/tabel baru kosong = perilaku
// lama utuh (integrasi belum diatur -> penunjukan tercatat DILEWATI,
// sprint lokal v1.30 tetap jalan). Index request_id untuk idempoten:
// satu request_id hanya boleh satu baris TERKIRIM (dokumen tidak dobel).
function migrateV137() {
  const cols = (t) => { try { return db.prepare(`PRAGMA table_info(${t})`).all().map(c => c.name); } catch (e) { return []; } };
  try {
    if (cols('users').length && !cols('users').includes('email_google')) {
      db.exec('ALTER TABLE users ADD COLUMN email_google TEXT');
      console.log('Migrasi v1.37: users.email_google ditambahkan');
    }
    db.exec(`CREATE TABLE IF NOT EXISTS pengaturan (
      kunci TEXT PRIMARY KEY,
      nilai TEXT,
      diubah_oleh INTEGER REFERENCES users(id),
      diubah_pada TEXT
    )`);
    db.exec(`CREATE TABLE IF NOT EXISTS sprint_integrasi_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      request_id TEXT,
      jenis TEXT NOT NULL CHECK (jenis IN ('PENUNJUKAN','ALIH_TUGAS','CALLBACK','KIRIM_ULANG')),
      litmas_id INTEGER REFERENCES litmas(id),
      tugas_id INTEGER REFERENCES tugas_pk(id),
      pk_id INTEGER REFERENCES users(id),
      status TEXT NOT NULL CHECK (status IN ('TERKIRIM','GAGAL','DILEWATI')),
      alasan TEXT,
      sprint_url TEXT,
      dokumen_id INTEGER REFERENCES dokumen(id),
      wa_status TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
    )`);
    db.exec('CREATE INDEX IF NOT EXISTS idx_sprint_integrasi_litmas ON sprint_integrasi_log(litmas_id)');
    db.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_sprint_integrasi_request_terkirim ON sprint_integrasi_log(request_id) WHERE status='TERKIRIM' AND request_id IS NOT NULL");
  } catch (e) { console.log('Migrasi v1.37 dilewati:', e.message); }
}
migrateV137();

// ---------- Migrasi v1.38 — jenis perbaikan KEDUDUKAN ----------
// Butir 1: klien tahap-akhir-selesai yang ambigu (ada kedudukan
// PASCA lebih baru / kandidat tidak tunggal) masuk Data Perlu
// Perbaikan jenis KEDUDUKAN, tidak ditutup paksa. DB fresh dari
// schema.sql lama membatasi jenis lewat CHECK — tabel dibangun
// ulang sekali dengan CHECK diperluas, isi disalin utuh. DB legacy
// hasil ekspor tidak punya CHECK itu, jadi tidak disentuh.
function migrateV138() {
  try {
    const row = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='perbaikan_data'").get();
    if (!row || !row.sql) return;
    if (!/CHECK\s*\(\s*jenis\s+IN/i.test(row.sql) || row.sql.includes("'KEDUDUKAN'")) return;
    const cols = db.prepare('PRAGMA table_info(perbaikan_data)').all().map(c => c.name);
    const kolom = ['id', 'jenis', 'status', 'alasan', 'data_json', 'sumber', 'nama', 'no_register', 'hasil_json', 'created_at', 'diperbaiki_oleh', 'tgl_perbaiki', 'catatan_perbaikan']
      .filter(c => cols.includes(c));
    db.exec('BEGIN');
    try {
      db.exec(`CREATE TABLE perbaikan_data_v138 (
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
      )`);
      db.exec(`INSERT INTO perbaikan_data_v138 (${kolom.join(',')}) SELECT ${kolom.join(',')} FROM perbaikan_data`);
      db.exec('DROP TABLE perbaikan_data');
      db.exec('ALTER TABLE perbaikan_data_v138 RENAME TO perbaikan_data');
      db.exec('CREATE INDEX IF NOT EXISTS idx_perbaikan_jenis ON perbaikan_data(jenis)');
      db.exec('CREATE INDEX IF NOT EXISTS idx_perbaikan_status ON perbaikan_data(status)');
      db.exec('CREATE INDEX IF NOT EXISTS idx_perbaikan_nama ON perbaikan_data(nama)');
      db.exec('CREATE INDEX IF NOT EXISTS idx_perbaikan_no_register ON perbaikan_data(no_register)');
      db.exec('COMMIT');
      console.log('Migrasi v1.38: perbaikan_data menerima jenis KEDUDUKAN');
    } catch (e) { db.exec('ROLLBACK'); throw e; }
  } catch (e) { console.log('Migrasi v1.38 dilewati:', e.message); }
}
migrateV138();

// ---------- Migrasi v1.29 — Impor Pendampingan + jenis penyerahan ----------
// (1) Tabel pendampingan dibuat db/schema.sql (IF NOT EXISTS, pola
//     tabel v1.6) — tidak diduplikasi di sini.
// (2) klien.jenis_penyerahan dipecah (rancangan §2.5): nilai lama
//     LITMAS_PENDAMPINGAN -> LITMAS (data Pendampingan belum pernah
//     masuk sebelum impor ini, jadi tidak ada baris lama yang
//     sebenarnya Pendampingan); nilai baru PENDAMPINGAN untuk
//     registrasi pendampingan. CHECK SQLite tidak bisa di-ALTER —
//     tabel dibangun ulang (salin -> buat ulang CHECK baru -> salin
//     kembali -> verifikasi jumlah baris + foreign_key_check),
//     pola migrateV138. DB legacy hasil ekspor tidak punya CHECK
//     itu (semua kolom TEXT): cukup UPDATE nilainya, tanpa rebuild
//     (kolom legacy memang tanpa constraint, sama seperti status).
// (3) registrasi.jenis_masuk menerima PERMINTAAN_PENDAMPINGAN
//     (pasangan jenis_penyerahan PENDAMPINGAN di catatRegistrasiCepat)
//     — rebuild yang sama bila CHECK lama belum memuatnya.
// Rebuild aman: foreign_keys dimatikan selama transaksi,
// legacy_alter_table supaya rujukan FK tabel lain (ke nama tabel)
// tidak ditulis ulang, index non-otomatis dibuat ulang dari definisi
// aslinya, sqlite_sequence diselaraskan. Idempotent: start ulang
// tidak membangun ulang (CHECK baru sudah memuat nilai baru).
function bangunUlangTabelV129(tabel, gantiCheck, petaKolom) {
  const row = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name=?").get(tabel);
  if (!row || !row.sql) return false;
  const sqlBaru = gantiCheck(row.sql);
  if (!sqlBaru || sqlBaru === row.sql) return false;
  const cols = db.prepare(`PRAGMA table_info(${tabel})`).all().map(c => c.name);
  if (!cols.length) return false;
  const indexSql = db.prepare("SELECT sql FROM sqlite_master WHERE type='index' AND tbl_name=? AND sql IS NOT NULL").all(tabel).map(r => r.sql);
  const jumlahAwal = db.prepare(`SELECT COUNT(*) c FROM ${tabel}`).get().c;
  const namaBaru = `${tabel}_v129`;
  const definisiBaru = sqlBaru.replace(
    new RegExp(`^CREATE TABLE (IF NOT EXISTS )?(["\\[]?${tabel}["\\]]?)`, 'i'),
    `CREATE TABLE ${namaBaru}`);
  if (definisiBaru === sqlBaru) return false;
  const kolomTujuan = cols.map(c => `"${c}"`).join(',');
  const kolomSumber = cols.map(c => (petaKolom && petaKolom[c]) || `"${c}"`).join(',');
  db.exec('PRAGMA foreign_keys = OFF');
  db.exec('PRAGMA legacy_alter_table = ON');
  try {
    db.exec('BEGIN');
    try {
      db.exec(`DROP TABLE IF EXISTS ${namaBaru}`);
      db.exec(definisiBaru);
      db.exec(`INSERT INTO ${namaBaru} (${kolomTujuan}) SELECT ${kolomSumber} FROM ${tabel}`);
      const jumlahBaru = db.prepare(`SELECT COUNT(*) c FROM ${namaBaru}`).get().c;
      if (jumlahBaru !== jumlahAwal) throw new Error(`jumlah baris ${tabel} berubah ${jumlahAwal} -> ${jumlahBaru}`);
      db.exec(`DROP TABLE ${tabel}`);
      db.exec(`ALTER TABLE ${namaBaru} RENAME TO ${tabel}`);
      for (const ix of indexSql) db.exec(ix);
      // Selaraskan urutan AUTOINCREMENT (bila ada) ke id terbesar.
      try {
        const maks = db.prepare(`SELECT COALESCE(MAX(id),0) m FROM ${tabel}`).get().m;
        db.prepare('DELETE FROM sqlite_sequence WHERE name=?').run(tabel);
        if (maks > 0) db.prepare('INSERT INTO sqlite_sequence (name, seq) VALUES (?,?)').run(tabel, maks);
      } catch (e) { /* tabel tanpa AUTOINCREMENT / tanpa sqlite_sequence */ }
      const fkRusak = db.prepare('PRAGMA foreign_key_check').all();
      if (fkRusak.length) throw new Error(`foreign_key_check ${tabel}: ${fkRusak.length} baris rusak`);
      db.exec('COMMIT');
    } catch (e) {
      try { db.exec('ROLLBACK'); } catch (e2) { /* abaikan */ }
      throw e;
    }
  } finally {
    db.exec('PRAGMA legacy_alter_table = OFF');
    db.exec('PRAGMA foreign_keys = ON');
  }
  console.log(`Migrasi v1.29: tabel ${tabel} dibangun ulang (${jumlahAwal} baris utuh)`);
  return true;
}
function migrateV129() {
  try {
    const klienSql = (db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='klien'").get() || {}).sql || '';
    if (klienSql.includes("'LITMAS_PENDAMPINGAN'")) {
      bangunUlangTabelV129('klien',
        (sql) => sql.replace("('LITMAS_PENDAMPINGAN','PUTUSAN_HAKIM','SK_PB','PELIMPAHAN')",
          "('LITMAS','PENDAMPINGAN','PUTUSAN_HAKIM','SK_PB','PELIMPAHAN')"),
        { jenis_penyerahan: "CASE WHEN jenis_penyerahan='LITMAS_PENDAMPINGAN' THEN 'LITMAS' ELSE jenis_penyerahan END" });
    } else {
      // DB legacy tanpa CHECK (atau sudah CHECK baru): petakan nilai
      // lama saja. Kolomnya dijamin ada (migrateV13).
      const r = db.prepare("UPDATE klien SET jenis_penyerahan='LITMAS' WHERE jenis_penyerahan='LITMAS_PENDAMPINGAN'").run();
      if (r.changes) console.log(`Migrasi v1.29: ${r.changes} klien LITMAS_PENDAMPINGAN -> LITMAS`);
    }
    const regSql = (db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='registrasi'").get() || {}).sql || '';
    if (regSql && /CHECK\s*\(\s*jenis_masuk\s+IN/i.test(regSql) && !regSql.includes("'PERMINTAAN_PENDAMPINGAN'")) {
      bangunUlangTabelV129('registrasi',
        (sql) => sql.replace("('PERMINTAAN_LITMAS','PENYERAHAN_PUTUSAN','SK_PB','PELIMPAHAN','POS_BAPAS')",
          "('PERMINTAAN_LITMAS','PERMINTAAN_PENDAMPINGAN','PENYERAHAN_PUTUSAN','SK_PB','PELIMPAHAN','POS_BAPAS')"),
        null);
    }
  } catch (e) { console.log('Migrasi v1.29 dilewati:', e.message); }
}
migrateV129();

// ---------- Migrasi v1.31 — Menu Anev (PK Muda/Madya, hasil mutlak) ----------
// Tanpa tabel baru. Kolom diterima_pada membedakan penugasan pilihan
// penulis (belum diterima) dari klaim/penerimaan pemeriksa; putusan
// hanya sesudah diterima. Fungsi ANEV dinonaktifkan + pemegangnya
// dilepas (pool kini jabatan fungsional). Penugasan aktif ke
// bukan-pool atau untuk Litmas noreg <=2026 (dianggap lulus turunan)
// dibatalkan + pesan sistem, supaya tidak ada antrean warisan yang
// bisa diputuskan pejabat/PK Pertama. Idempotent, aman DB legacy.
function migrateV131() {
  try {
    const cols = db.prepare('PRAGMA table_info(anev_penugasan)').all().map(c => c.name);
    if (cols.length && !cols.includes('diterima_pada')) {
      db.exec('ALTER TABLE anev_penugasan ADD COLUMN diterima_pada TEXT');
      console.log('Migrasi v1.31: anev_penugasan.diterima_pada ditambahkan');
    }
    try { db.exec('CREATE INDEX IF NOT EXISTS idx_anev_tugas_pemeriksa ON anev_penugasan(pemeriksa_id, status)'); } catch (e) { /* abaikan */ }
    try {
      const f = db.prepare("SELECT id FROM fungsi_tugas WHERE kode='ANEV'").get();
      if (f) {
        db.prepare('DELETE FROM user_fungsi WHERE fungsi_id=?').run(sid(f.id));
        db.prepare('UPDATE fungsi_tugas SET aktif=0 WHERE id=?').run(sid(f.id));
      }
    } catch (e) { /* tabel fungsi belum ada di DB sangat lama */ }
    try { seedHakAkses(); } catch (e) { /* matriks anev di-seed migrateV17 */ }
    const batal = db.prepare(`SELECT ap.id, ap.litmas_id FROM anev_penugasan ap
      JOIN litmas l ON l.id=CAST(ap.litmas_id AS INTEGER)
      WHERE ap.status='DITUGASKAN' AND (
        ap.pemeriksa_id NOT IN (SELECT id FROM users WHERE peran='PK' AND aktif=1 AND jabatan_fungsional IN ('PK_MUDA','PK_MADYA'))
        OR NOT (CASE WHEN substr(trim(COALESCE(l.no_permintaan,'')),-4) GLOB '[12][0-9][0-9][0-9]' THEN CAST(substr(trim(l.no_permintaan),-4) AS INTEGER)
                     WHEN substr(l.no_permintaan,1,4)='LIT-' THEN CAST(substr(l.no_permintaan,5,4) AS INTEGER) ELSE NULL END >= 2027)
      )`).all();
    for (const b of batal) {
      db.prepare("UPDATE anev_penugasan SET status='DIBATALKAN' WHERE id=?").run(sid(b.id));
      try {
        const alur = db.prepare("SELECT id FROM alur_kasus WHERE litmas_id=? AND status='BERJALAN' ORDER BY id DESC LIMIT 1").get(sid(b.litmas_id));
        db.prepare('INSERT INTO diskusi_anev (litmas_id,alur_id,pengirim_id,pesan,sistem) VALUES (?,?,NULL,?,1)')
          .run(sid(b.litmas_id), sid(alur ? alur.id : null), 'Pemeriksa anev diganti — pemeriksaan anev kini dilakukan PK Muda/PK Madya yang dipilih penulis lalu mengklaim/menerima tugas.');
      } catch (e) { /* chat belum ada */ }
    }
    if (batal.length) console.log(`Migrasi v1.31: ${batal.length} penugasan anev lama dibatalkan`);
  } catch (e) { console.log('Migrasi v1.31 dilewati:', e.message); }
}
migrateV131();

// ---------- v1.42 — Nomor permintaan Litmas standar + kelurahan/
// kecamatan penjamin (keputusan Fayhsa 13 Des 2026 malam) ----------
// (a) Tabel penghitung urutan nomor permintaan Litmas per tahun
// (pola URUT/Lit.KODE/TANGGAL/BULAN_ROMAWI/TAHUN, cth
// 426/Lit.PB/08/XII/2026), atomik seperti nomor_register_urut v1.36.
// (b) Kolom kelurahan + kecamatan pada penjamin; data lama kosong
// (NULL), alamat utuh tetap apa adanya. Idempoten: aman di DB legacy
// dan start berulang.
function migrateV142() {
  db.exec(`CREATE TABLE IF NOT EXISTS nomor_litmas_urut (
    tahun INTEGER PRIMARY KEY,
    urut_terakhir INTEGER NOT NULL DEFAULT 0
  )`);
  const cols = db.prepare('PRAGMA table_info(penjamin)').all().map(c => c.name);
  if (cols.length && !cols.includes('kelurahan')) {
    db.exec('ALTER TABLE penjamin ADD COLUMN kelurahan TEXT');
    console.log('Migrasi v1.42: penjamin.kelurahan ditambahkan');
  }
  if (cols.length && !cols.includes('kecamatan')) {
    db.exec('ALTER TABLE penjamin ADD COLUMN kecamatan TEXT');
    console.log('Migrasi v1.42: penjamin.kecamatan ditambahkan');
  }
}
migrateV142();

// ---------- v1.48 — kolom identitas CSV klien/penjamin ----------
// Minat dan bakat klien + agama/pendidikan penjamin ada di CSV
// Litmas/Pembimbingan existing tetapi belum punya kolom: ditambahkan
// idempoten, data lama kosong (tidak di-backfill).
function migrateV148() {
  const tambah = (tabel, kolom) => {
    try {
      const cols = db.prepare(`PRAGMA table_info(${tabel})`).all().map(c => c.name);
      if (cols.length && !cols.includes(kolom)) db.exec(`ALTER TABLE ${tabel} ADD COLUMN ${kolom} TEXT`);
    } catch (e) { /* abaikan */ }
  };
  tambah('klien', 'minat_bakat');
  tambah('penjamin', 'agama');
  tambah('penjamin', 'pendidikan_terakhir');
  // Tanggal tahapan usulan program integrasi (nama CSV) di kedudukan.
  for (const c of ['tgl_mulai_ditahan','tgl_sepertiga','tgl_setengah','tgl_duapertiga','tgl_ekspirasi']) tambah('kedudukan_hukum', c);
}
migrateV148();

// ---------- v1.49 — Layanan satu pintu (tahap 1) ----------
// Catatan kerja menu (pendampingan/pengawasan/kerja sosial) tertaut
// episode assign-nya (kedudukan_id; after_care sudah punya sejak
// awal) supaya assign wizard membuat catatan kerjanya dan Monitoring
// menurunkan status dari aktivitasnya. Data lama NULL = historis,
// tidak di-backfill/ditautkan menebak.
function migrateV149() {
  const tambah = (tabel) => {
    try {
      const cols = db.prepare(`PRAGMA table_info(${tabel})`).all().map(c => c.name);
      if (cols.length && !cols.includes('kedudukan_id')) {
        db.exec(`ALTER TABLE ${tabel} ADD COLUMN kedudukan_id INTEGER REFERENCES kedudukan_hukum(id)`);
        console.log(`Migrasi v1.49: ${tabel}.kedudukan_id ditambahkan`);
      }
      if (cols.length) db.exec(`CREATE INDEX IF NOT EXISTS idx_${tabel}_kedudukan ON ${tabel}(kedudukan_id)`);
    } catch (e) { /* abaikan */ }
  };
  tambah('pendampingan'); tambah('pengawasan'); tambah('kerja_sosial');
}
migrateV149();

// ---------- v1.50 — Penunjukan PK + Penjamin + Checklist satu pintu ----------
// Tautan penjamin per episode (litmas.penjamin_id +
// kedudukan_hukum.penjamin_id): tabel penjamin satu-satunya sumber
// kebenaran penjamin perkara ini; kolom salinan klien.penjamin_* dan
// litmas.penjamin_* berhenti ditulis untuk data baru dan hanya
// terbaca sebagai arsip/bukti perkara lama. Baris lama NULL =
// historis, TANPA backfill massal (data 2026 ke bawah tidak
// ditulis ulang). tugas_pk.sifat_tugas membedakan tugas layanan
// (Penunjukan PK resmi per episode) dari tugas ad-hoc non-layanan
// manual; baris lama NULL diturunkan dari tautannya saat dibaca.
// registrasi_checklist.registrasi_id mengikat checklist ke
// registrasi yang sedang berjalan (satu jalur Registrasi).
function migrateV150() {
  const tambah = (tabel, kolom, tipe) => {
    try {
      const cols = db.prepare(`PRAGMA table_info(${tabel})`).all().map(c => c.name);
      if (cols.length && !cols.includes(kolom)) {
        db.exec(`ALTER TABLE ${tabel} ADD COLUMN ${kolom} ${tipe}`);
        console.log(`Migrasi v1.50: ${tabel}.${kolom} ditambahkan`);
      }
      if (cols.length) db.exec(`CREATE INDEX IF NOT EXISTS idx_${tabel}_${kolom} ON ${tabel}(${kolom})`);
    } catch (e) { /* abaikan */ }
  };
  tambah('litmas', 'penjamin_id', 'INTEGER REFERENCES penjamin(id)');
  tambah('kedudukan_hukum', 'penjamin_id', 'INTEGER REFERENCES penjamin(id)');
  tambah('tugas_pk', 'sifat_tugas', 'TEXT');
  tambah('registrasi_checklist', 'registrasi_id', 'INTEGER REFERENCES registrasi(id)');
}
migrateV150();

// ---------- v1.52 — Status turunan + Wajib Lapor + Sidang satu jalur ----------
// Beres-beres tumpang tindih tahap 3 (audit temuan 7, 9, 10):
// satu pemilik kebenaran per entitas. Keaktifan klien dari kedudukan
// (partisi existing), terkirim Srikandi dari finalisasi PER PESERTA,
// tahap alur proyeksi turunan saat dibaca, status sidang turunan
// keputusan peserta, wajib lapor turunan bulanan dari tgl_mulai.
// Kolom status lama TIDAK dihapus dan data 2026 ke bawah tidak
// ditulis ulang massal; cermin manual berhenti ditulis kecuali
// penanda terminal manusia (pengakhiran klien, penutupan kedudukan
// beralasan, keputusan sidang, hasil kehadiran).
function migrateV152() {
  const tambah = (tabel, kolom, tipe) => {
    try {
      const cols = db.prepare(`PRAGMA table_info(${tabel})`).all().map(c => c.name);
      if (cols.length && !cols.includes(kolom)) {
        db.exec(`ALTER TABLE ${tabel} ADD COLUMN ${kolom} ${tipe}`);
        console.log(`Migrasi v1.52: ${tabel}.${kolom} ditambahkan`);
      }
    } catch (e) { /* abaikan */ }
  };
  // Jenis sidang manual yang sah di luar antrean Litmas: gabungan /
  // izin / pencabutan, berlabel eksplisit. Sidang dari antrean
  // berjenis LITMAS (baris lama NULL = historis).
  tambah('sidang_tpp', 'jenis_sidang', 'TEXT');
  // Baris manual pencatat HASIL wajib lapor tertaut tanggal turunan
  // yang dicatat hasilnya (bukan jadwal kedua).
  tambah('jadwal', 'tanggal_wajib_lapor_turunan', 'TEXT');
  try {
    db.exec(`CREATE TABLE IF NOT EXISTS finalisasi_peserta (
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
    )`);
    db.exec('CREATE INDEX IF NOT EXISTS idx_finalisasi_peserta_finalisasi ON finalisasi_peserta(finalisasi_id)');
    db.exec('CREATE INDEX IF NOT EXISTS idx_finalisasi_peserta_litmas ON finalisasi_peserta(litmas_id)');
  } catch (e) { /* abaikan */ }
}
migrateV152();

// Empat label keaktifan seragam v1.52 (badge/filter/daftar/laporan).
const LABEL_KEAKTIFAN_V152 = {
  aktif: 'Sedang Dibimbing',
  belum_aktif: 'Belum Dibimbing',
  berakhir: 'Berakhir',
  litmas_saja: 'Litmas Saja',
};
function keaktifanLabelV152(keaktifan) {
  return LABEL_KEAKTIFAN_V152[keaktifan] || 'Berakhir';
}
// Status sidang TURUNAN keputusan peserta: semua peserta diputuskan
// (Disetujui/Ditolak/Perlu Perbaikan) = Sidang Selesai; sebagian
// diputuskan / ada Ditunda sesudah keputusan = Berlangsung; semua
// Ditunda = Ditunda; belum ada keputusan = Terjadwal. Sidang lama
// tanpa peserta yang status tersimpannya Selesai/Ditunda dipertahankan
// sebagai penanda terminal historis (tidak ditulis ulang).
function statusSidangTurunanDari(keputusanList, statusTersimpan) {
  const list = (keputusanList || []).filter(Boolean);
  const diputuskan = list.filter(k => ['Disetujui', 'Ditolak', 'Perlu Perbaikan'].includes(k)).length;
  if (list.length && diputuskan === list.length) return 'Selesai';
  if (diputuskan > 0) return 'Berlangsung';
  if (list.length && list.every(k => k === 'Ditunda')) return 'Ditunda';
  if (!list.length && ['Selesai', 'Ditunda'].includes(statusTersimpan)) return statusTersimpan;
  return 'Terjadwal';
}
function statusSidangTurunan(sidang) {
  if (!sidang) return 'Terjadwal';
  const rows = db.prepare('SELECT keputusan FROM sidang_klien WHERE sidang_id IN (?, ?||\'.0\')').all(sid(sidang.id), sid(sidang.id));
  return statusSidangTurunanDari(rows.map(r => r.keputusan), sidang.status);
}
// Cermin SQL statusSidangTurunanDari (alias tabel sidang_tpp).
function statusSidangTurunanSQL(alias = 's') {
  const peserta = `(SELECT COUNT(*) FROM sidang_klien skd WHERE skd.sidang_id IN (CAST(${alias}.id AS TEXT), CAST(${alias}.id AS TEXT)||'.0'))`;
  const diputuskan = `(SELECT COUNT(*) FROM sidang_klien skd WHERE skd.sidang_id IN (CAST(${alias}.id AS TEXT), CAST(${alias}.id AS TEXT)||'.0') AND skd.keputusan IN ('Disetujui','Ditolak','Perlu Perbaikan'))`;
  const ditunda = `(SELECT COUNT(*) FROM sidang_klien skd WHERE skd.sidang_id IN (CAST(${alias}.id AS TEXT), CAST(${alias}.id AS TEXT)||'.0') AND skd.keputusan='Ditunda')`;
  return `(CASE
    WHEN ${peserta} > 0 AND ${diputuskan} = ${peserta} THEN 'Selesai'
    WHEN ${diputuskan} > 0 THEN 'Berlangsung'
    WHEN ${peserta} > 0 AND ${ditunda} = ${peserta} THEN 'Ditunda'
    WHEN ${peserta} = 0 AND ${alias}.status IN ('Selesai','Ditunda') THEN ${alias}.status
    ELSE 'Terjadwal' END)`;
}
const JENIS_SIDANG_MANUAL_V152 = {
  GABUNGAN: 'Sidang Gabungan',
  IZIN: 'Sidang Izin',
  PENCABUTAN: 'Sidang Pencabutan',
};
function jenisSidangLabelV152(jenis) {
  if (!jenis) return 'Sidang Litmas (Antrean)';
  return JENIS_SIDANG_MANUAL_V152[String(jenis).toUpperCase()]
    || (String(jenis).toUpperCase() === 'LITMAS' ? 'Sidang Litmas (Antrean)' : String(jenis));
}

// ---------- v1.50 — Penjamin satu sumber ----------
// Penjamin tertaut episode: baris tabel penjamin yang ditunjuk
// litmas.penjamin_id / kedudukan_hukum.penjamin_id. Pembaca resmi
// (cetakan, sprint lokal + draft, pengingat, Profil 360) memakai
// penjamin tertaut itu; bila belum tertaut (data lama) memakai
// penjamin Aktif klien; salinan lama hanya cadangan arsip terakhir
// bila keduanya tidak ada.
function penjaminBaris(klienId, penjaminId) {
  if (!penjaminId) return null;
  return db.prepare("SELECT * FROM penjamin WHERE id=? AND klien_id IN (?, ?||'.0') AND arsip_pada IS NULL")
    .get(penjaminId, sid(klienId), sid(klienId)) || null;
}
function penjaminUntukLitmas(litmas) {
  if (!litmas) return null;
  return penjaminBaris(litmas.klien_id, litmas.penjamin_id)
    || penjaminAktifKlien(litmas.klien_id);
}
function penjaminUntukKedudukan(ked) {
  if (!ked) return null;
  return penjaminBaris(ked.klien_id, ked.penjamin_id)
    || penjaminAktifKlien(ked.klien_id);
}
// Penjamin yang dipilih untuk perkara ini menjadi penjamin Aktif
// (yang lama menjadi Tidak Aktif, riwayatnya utuh — tidak
// dihapus/ditimpa) dan tautan episode menunjuk baris itu. TIDAK
// menulis salinan klien.penjamin_* / litmas.penjamin_* lagi.
function tautkanPenjaminEpisode(o) {
  const pj = penjaminBaris(o.klienId, o.penjaminId);
  if (!pj) return null;
  if (o.aktifkan !== false && pj.status !== 'Aktif') {
    nonaktifkanPenjaminLain(o.klienId, pj.id);
    db.prepare("UPDATE penjamin SET status='Aktif' WHERE id=?").run(pj.id);
    pj.status = 'Aktif';
  }
  if (o.litmasId) db.prepare('UPDATE litmas SET penjamin_id=? WHERE id=?').run(sid(pj.id), o.litmasId);
  if (o.kedudukanId) db.prepare('UPDATE kedudukan_hukum SET penjamin_id=? WHERE id=?').run(sid(pj.id), o.kedudukanId);
  return pj;
}
// Penjamin Aktif berganti (tambah/aktifkan/arsip-pulih): tautan
// episode yang MASIH BERJALAN mengikuti penjamin aktif baru supaya
// cetakan/sprint tidak memakai penjamin lama; episode selesai
// tertaut tetap menunjuk penjamin perkaranya (bukti historis).
function ikutiPenjaminAktifBaru(klienId, penjaminId) {
  try {
    // Kedudukan episode Litmas yang Litmas-nya sudah Selesai (tautan
    // lewat alur) adalah episode selesai: tetap penjamin perkaranya,
    // walau status kedudukan tersimpan masih 'Aktif'.
    db.prepare(`UPDATE kedudukan_hukum SET penjamin_id=? WHERE klien_id IN (?, ?||'.0')
      AND status='Aktif' AND arsip_pada IS NULL AND legacy_json IS NULL AND no_register_lama IS NULL
      AND NOT EXISTS (SELECT 1 FROM alur_kasus a JOIN litmas l ON l.id=CAST(a.litmas_id AS INTEGER)
        WHERE a.kedudukan_id IN (CAST(kedudukan_hukum.id AS TEXT), CAST(kedudukan_hukum.id AS TEXT)||'.0')
        AND l.status='Selesai')
      AND NOT (jenis LIKE 'Litmas%' AND NOT EXISTS (SELECT 1 FROM alur_kasus a2 JOIN litmas l2 ON l2.id=CAST(a2.litmas_id AS INTEGER)
        WHERE a2.kedudukan_id IN (CAST(kedudukan_hukum.id AS TEXT), CAST(kedudukan_hukum.id AS TEXT)||'.0')
        AND l2.status IN ('Masuk','Diproses')))`)
      .run(sid(penjaminId), sid(klienId), sid(klienId));
    db.prepare(`UPDATE litmas SET penjamin_id=? WHERE klien_id IN (?, ?||'.0')
      AND status IN ('Masuk','Diproses') AND arsip_pada IS NULL AND legacy_json IS NULL`)
      .run(sid(penjaminId), sid(klienId), sid(klienId));
  } catch (e) { /* kolom belum ada di DB sangat lama */ }
}
// Tampilan penjamin tertaut untuk API (Profil 360/detail Litmas):
// satu bentuk, dibaca UI/cetakan; salinan lama berlabel arsip.
function penjaminTertautView(pj) {
  if (!pj) return null;
  return { id: pj.id, nama: pj.nama, hubungan: pj.hubungan, alamat: pj.alamat,
    kelurahan: pj.kelurahan || null, kecamatan: pj.kecamatan || null,
    no_telp: pj.no_telp, no_ktp: pj.no_ktp, no_kk: pj.no_kk,
    tempat_lahir: pj.tempat_lahir, tgl_lahir: pj.tgl_lahir,
    pekerjaan: pj.pekerjaan || null, agama: pj.agama || null,
    pendidikan_terakhir: pj.pendidikan_terakhir || null,
    surat_pernyataan_kesanggupan: pj.surat_pernyataan_kesanggupan ? 1 : 0,
    status: pj.status };
}

// ---------- v1.51 — Tolak berkas + checklist verifikasi dihapus ----------
// Keputusan Fayhsa 14 Des 2026: penolakan berkas dilakukan di luar
// sistem dan tidak dicatat Monalisa; verifikasi dokumen (checklist)
// dan pernyataan penjamin juga tidak lagi diisi di sistem. Data lama
// (registrasi DITOLAK, checklist, pernyataan penjamin) tetap terbaca
// historis, tetapi tidak bisa dibuat baru lewat jalur mana pun.
const PESAN_TOLAK_BERKAS_V151 = 'Penolakan berkas dilakukan di luar sistem dan tidak dicatat di Monalisa.';
const PESAN_CHECKLIST_V151 = 'Checklist verifikasi dokumen tidak lagi diisi di Monalisa — data checklist lama tetap terbaca sebagai riwayat.';

// ---------- v1.50 — Penunjukan PK satu pintu ----------
// Satu fungsi penunjukan resmi per episode layanan: menulis
// konsisten klien/litmas/kedudukan/tugas/alur/surat tugas/sprint/
// catatan layanan terkait ke PK yang SAMA, menerbitkan surat tugas
// + sprint, dan memicu satu pengingat WhatsApp penunjukan/alih.
// Semua pintu lama (Tetapkan PK, Buat Tugas manual berlayanan,
// Revisi Data Litmas ganti PK, Assign Layanan ber-PK) diarahkan ke
// sini atau ditolak berarahan — tidak ada lagi yang diam-diam
// mengubah pk_id saja. Deadline tugas layanan diturunkan dari
// Litmas terkait (bukan isian bebas yang bisa bertengkar).
function sifatTugasDari(t) {
  if (t && t.sifat_tugas) return t.sifat_tugas;
  return (t && (t.litmas_id || t.kedudukan_id || t.registrasi_id)) ? 'LAYANAN' : 'AD_HOC';
}
function sinkronPkEpisode(o) {
  const pkId = sid(o.pkId);
  db.prepare("UPDATE klien SET pk_id=?, tgl_tunjuk_pk=COALESCE(tgl_tunjuk_pk,?), updated_at=datetime('now','localtime') WHERE id=?")
    .run(pkId, hariIniLocal(), o.klienId);
  if (o.litmasId) db.prepare('UPDATE litmas SET pk_id=? WHERE id=?').run(pkId, o.litmasId);
  if (o.kedudukanId) db.prepare('UPDATE kedudukan_hukum SET pk_id=? WHERE id=?').run(pkId, o.kedudukanId);
  if (o.alurId) db.prepare('UPDATE alur_kasus SET pk_id=? WHERE id=?').run(pkId, o.alurId);
  // Catatan layanan terkait episode ini ikut PK yang sama.
  if (o.kedudukanId) {
    for (const tabel of ['pendampingan', 'pengawasan', 'after_care']) {
      try { db.prepare(`UPDATE ${tabel} SET pk_id=? WHERE kedudukan_id=?`).run(pkId, sid(o.kedudukanId)); } catch (e) { /* tabel/kolom lama */ }
    }
  }
  // Surat yang masih DRAFT mengikuti PK penunjukan terbaru; surat
  // TERBIT (sudah bertanda tangan) adalah bukti historis, tidak
  // ditulis ulang — penunjukan/alih menerbitkan DRAFT baru.
  if (o.alurId) {
    try { db.prepare("UPDATE surat_tugas SET pk_id=? WHERE alur_id=? AND status='DRAFT'").run(pkId, sid(o.alurId)); } catch (e) { /* abaikan */ }
  }
  if (o.litmasId) {
    try { db.prepare("UPDATE surat_perintah SET pk_id=? WHERE litmas_id=? AND status='DRAFT'").run(pkId, sid(o.litmasId)); } catch (e) { /* abaikan */ }
  }
}
// Penunjukan resmi: buat tugas layanan episode ini (atau pakai
// tugas berjalan episode yang sama — penunjukan ulang tidak
// menggandakan tugas), sinkronkan semua salinan, terbitkan surat
// tugas + sprint, kirim satu pengingat. Mengembalikan
// {tugasId, deadline, suratTugas, alurId, alih}.
function penunjukanPkResmi(o) {
  const k = o.klien;
  const pk = o.pk;
  const litmasRow = o.litmasId ? db.prepare('SELECT * FROM litmas WHERE id=?').get(o.litmasId) : null;
  // Deadline tugas diturunkan dari Litmas terkait; tanpa Litmas
  // memakai isian penunjukan atau +7 hari kerja.
  const deadline = (litmasRow && litmasRow.deadline) || o.deadline || tambahHariKerja(hariIniLocal(), 7);
  // Tugas berjalan episode yang sama dipakai ulang (alih di tempat).
  let tugas = null;
  if (o.tugasId) tugas = db.prepare("SELECT * FROM tugas_pk WHERE id=? AND status IN ('BARU','DIPROSES')").get(o.tugasId);
  if (!tugas && o.litmasId) tugas = db.prepare("SELECT * FROM tugas_pk WHERE litmas_id=? AND status IN ('BARU','DIPROSES') ORDER BY id DESC LIMIT 1").get(o.litmasId);
  if (!tugas && o.kedudukanId) tugas = db.prepare("SELECT * FROM tugas_pk WHERE kedudukan_id=? AND status IN ('BARU','DIPROSES') ORDER BY id DESC LIMIT 1").get(o.kedudukanId);
  const pkLamaId = tugas ? tugas.pk_id : null;
  const alih = !!(tugas && Number(pkLamaId) !== Number(pk.id));
  let tugasId;
  if (tugas) {
    tugasId = tugas.id;
    db.prepare('UPDATE tugas_pk SET pk_id=?, klien_id=?, registrasi_id=COALESCE(?,registrasi_id), kedudukan_id=COALESCE(?,kedudukan_id), litmas_id=COALESCE(?,litmas_id), jenis_tugas=?, deskripsi=COALESCE(?,deskripsi), deadline=?, sifat_tugas=?, alasan_alih=? WHERE id=?')
      .run(sid(pk.id), sid(k.id), sid(o.registrasiId), sid(o.kedudukanId), sid(o.litmasId),
        o.jenisTugas || tugas.jenis_tugas, o.deskripsi || null, deadline, 'LAYANAN',
        alih ? (o.alasanAlih || tugas.alasan_alih || null) : tugas.alasan_alih, tugasId);
  } else {
    const info = db.prepare("INSERT INTO tugas_pk (pk_id,klien_id,registrasi_id,kedudukan_id,litmas_id,jenis_tugas,deskripsi,deadline,dibuat_oleh,sifat_tugas) VALUES (?,?,?,?,?,?,?,?,?,'LAYANAN')")
      .run(sid(pk.id), sid(k.id), sid(o.registrasiId), sid(o.kedudukanId), sid(o.litmasId),
        o.jenisTugas, o.deskripsi || null, deadline, sid(o.actorId));
    tugasId = info.lastInsertRowid;
  }
  if (o.registrasiId) sinkronTahapRegistrasi(o.registrasiId, o.actorId);
  // Alur episode ini: tautkan + sinkron PK; surat tugas DRAFT
  // diterbitkan bila alur masih awal / belum ada suratnya.
  let alurId = tugas && tugas.alur_id ? tugas.alur_id : null;
  let suratTugas = null;
  try {
    let alurT = alurId ? db.prepare('SELECT * FROM alur_kasus WHERE id=?').get(alurId) : null;
    if (!alurT && o.kedudukanId) alurT = db.prepare("SELECT * FROM alur_kasus WHERE kedudukan_id IN (?, ?||'.0') AND status='BERJALAN' ORDER BY id DESC LIMIT 1").get(sid(o.kedudukanId), sid(o.kedudukanId));
    if (!alurT) alurT = cariAlurTerbuka(k.id, o.litmasId || null);
    if (alurT && alurT.kedudukan_id && o.kedudukanId && Number(alurT.kedudukan_id) !== Number(o.kedudukanId)) alurT = null;
    if (!alurT) {
      alurT = buatAlur({ klien_id: k.id, registrasi_id: o.registrasiId || null, kedudukan_id: o.kedudukanId || null, litmas_id: o.litmasId || null, jenis_usulan: o.jenisTugas || 'Pembimbingan', tahap: 'SURAT_TUGAS', pk_id: pk.id, actorId: o.actorId, eventJenis: 'USULAN', eventJudul: 'Penunjukan PK (alur dibuat dari penunjukan)', eventCatatan: o.jenisTugas });
    }
    alurId = alurT.id;
    db.prepare('UPDATE alur_kasus SET litmas_id=COALESCE(litmas_id,?), kedudukan_id=COALESCE(kedudukan_id,?), registrasi_id=COALESCE(registrasi_id,?) WHERE id=?')
      .run(sid(o.litmasId), sid(o.kedudukanId), sid(o.registrasiId), alurId);
    db.prepare('UPDATE tugas_pk SET alur_id=? WHERE id=?').run(alurId, tugasId);
    const suratAda = db.prepare("SELECT * FROM surat_tugas WHERE alur_id=? AND status='DRAFT' ORDER BY id DESC LIMIT 1").get(alurId);
    if (suratAda) {
      suratTugas = suratAda;
    } else if (ALUR_TAHAP_AWAL.includes(alurT.tahap) || alih || !tugas) {
      suratTugas = terbitkanSuratTugas(alurId, { klienId: k.id, pkId: pk.id, jenisLayanan: o.jenisTugas, deadline, diterbitkanOleh: o.actorId });
      if (ALUR_TAHAP_AWAL.includes(alurT.tahap)) {
        setTahapAlur(alurId, 'SURAT_TUGAS', { eventJenis: 'SURAT_TUGAS', judul: `Surat tugas diterbitkan: ${suratTugas.nomor}`, catatan: `${o.jenisTugas} — Penunjukan PK ${pk.nama} (status DRAFT)`, actorId: o.actorId, refTabel: 'surat_tugas', refId: suratTugas.id });
      } else {
        catatAlur(alurId, { jenis: 'SURAT_TUGAS', judul: `Surat tugas diterbitkan: ${suratTugas.nomor}`, catatan: `${o.jenisTugas} — Penunjukan PK ${pk.nama} (status DRAFT)`, actorId: o.actorId, refTabel: 'surat_tugas', refId: suratTugas.id });
      }
    }
  } catch (e) { console.log('v1.50 alur penunjukan dilewati:', e.message); }
  // Satu sumber kebenaran: semua salinan pk_id episode ini sama.
  sinkronPkEpisode({ klienId: k.id, pkId: pk.id, litmasId: o.litmasId, kedudukanId: o.kedudukanId, alurId });
  if (suratTugas) {
    try { db.prepare('UPDATE surat_tugas SET pk_id=?, deadline=? WHERE id=?').run(sid(pk.id), deadline, suratTugas.id); suratTugas.pk_id = pk.id; suratTugas.deadline = deadline; } catch (e) { /* abaikan */ }
  }
  logAkt(k.id, o.actorId, alih ? 'Penunjukan PK dialihkan' : 'Penunjukan PK',
    `${o.jenisTugas} — PK ${pk.nama}, deadline ${deadline || '-'}` + (alih && o.alasanAlih ? ` — alasan: ${o.alasanAlih}` : ''));
  // Sprint + satu pengingat WhatsApp penunjukan/alih (Litmas saja;
  // kegagalan tercatat dan tidak menggagalkan penunjukan).
  if (o.litmasId && litmasRow) {
    try {
      const litmasSegar = db.prepare('SELECT * FROM litmas WHERE id=?').get(o.litmasId);
      generateSprint({ litmas: litmasSegar, tugasId, alurId, pkId: pk.id, actorId: o.actorId });
    } catch (e) { console.log('v1.50 sprint penunjukan dilewati:', e.message); }
    picuPenunjukanSatuPesan({ litmasId: o.litmasId, tugasId, pkId: pk.id, alihTugas: alih, actorId: o.actorId });
  }
  return { tugasId, deadline, suratTugas, alurId, alih, pkLamaId };
}

// ---------- v1.43 — Performa Beranda + Litmas (temuan audit F13) ----------
// Indeks komposit untuk jalur panas: filter status Litmas, predikat
// turunan keaktifan, antrean anev/alur, Buku Register, agenda.
// Idempoten dan aman DB lama: indeks hanya dibuat sesudah tabel +
// kolomnya dipastikan ada (pelajaran v1.13 — indeks sebelum kolom
// ada membuat server lama gagal start), karena itu indeks v1.43
// TIDAK ditaruh di db/schema.sql (schema jalan sebelum migrasi
// kolom). Indeks tidak mengubah data/angka apa pun. Sengaja TIDAK
// ada indeks arsip_pada tersendiri (peringatan v1.34: perencana
// memilih pindai arsip ketimbang indeks klien_id).
function migrateV143() {
  const cols = (t) => { try { return db.prepare(`PRAGMA table_info(${t})`).all().map(c => c.name); } catch (e) { return []; } };
  const indeks = [
    // Filter status Litmas terpaginasi: urut id DESC tanpa sortir,
    // klien_id ikut terbawa untuk join ke klien.
    ['litmas', ['status', 'id', 'klien_id'], 'idx_litmas_status_id_klien'],
    // Predikat turunan per klien (jalur reintegrasi + agregasi bebas
    // murni): satu rentang indeks per klien.
    ['litmas', ['klien_id', 'arsip_pada', 'jenis_litmas', 'status'], 'idx_litmas_klien_arsip_jenis'],
    ['litmas', ['pk_id', 'status', 'deadline'], 'idx_litmas_pk_status_deadline'],
    ['litmas', ['status', 'deadline'], 'idx_litmas_status_deadline'],
    // Episode pembimbingan per klien (aktif/pernah) terbawa penuh.
    ['kedudukan_hukum', ['klien_id', 'arsip_pada', 'status', 'program', 'jenis', 'tgl_akhir'], 'idx_kedudukan_klien_episode'],
    // Cabang B1 registrasi tertaut kedudukan (episode Diversi +
    // terdaftar + terverifikasi) sebelumnya memindai registrasi.
    ['registrasi', ['kedudukan_id', 'tahap'], 'idx_registrasi_kedudukan'],
    ['sidang_klien', ['klien_id', 'keputusan'], 'idx_sidang_klien_klien'],
    ['finalisasi_laporan', ['litmas_id', 'id'], 'idx_finalisasi_litmas'],
    ['anev_penugasan', ['litmas_id', 'status', 'id'], 'idx_anev_tugas_litmas_status'],
    ['anev_litmas', ['litmas_id', 'id', 'hasil', 'tgl_periksa'], 'idx_anev_litmas_hasil'],
    // Alur butuh perhatian + monitoring per PK.
    ['alur_kasus', ['status', 'tahap', 'litmas_id', 'klien_id'], 'idx_alur_status_tahap'],
    ['alur_kasus', ['pk_id', 'status', 'tahap'], 'idx_alur_pk_status'],
    ['alur_event', ['alur_id', 'jenis', 'created_at'], 'idx_alur_event_jenis'],
    // Buku Register: urutan buku + nomor urut tanpa sortir penuh.
    ['klien', ['kode_buku', 'no_urut_buku'], 'idx_klien_buku_urut'],
    ['klien', ['tgl_akhir'], 'idx_klien_tgl_akhir'],
    ['klien', ['tgl_batas_lapor_diri'], 'idx_klien_batas_lapor'],
    ['jadwal', ['status', 'tanggal'], 'idx_jadwal_status_tanggal'],
    ['jadwal', ['klien_id', 'jenis', 'tanggal'], 'idx_jadwal_klien_jenis'],
    ['tugas_pk', ['status', 'deadline'], 'idx_tugas_status_deadline'],
    ['pendampingan', ['klien_id', 'arsip_pada'], 'idx_pendampingan_klien_arsip'],
    ['transisi_tahap', ['klien_id', 'tahap_ke', 'status'], 'idx_transisi_klien_tahap'],
    ['evaluasi_klien', ['klien_id', 'periode'], 'idx_evaluasi_klien_periode'],
  ];
  for (const [tabel, kolom, nama] of indeks) {
    const ada = cols(tabel);
    if (!ada.length || !kolom.every(c => ada.includes(c))) continue;
    try { db.exec(`CREATE INDEX IF NOT EXISTS ${nama} ON ${tabel}(${kolom.join(', ')})`); }
    catch (e) { console.log(`Migrasi v1.43 dilewati (${nama}):`, e.message); }
  }
  // Antrean anev bingkai 2027: indeks ekspresi tahun noreg Litmas
  // (satu definisi tahunNoregSQL, bentuk tanpa alias) supaya
  // saringan >= 2027 tidak memindai semua Litmas historis.
  if (cols('litmas').includes('no_permintaan')) {
    try { db.exec(`CREATE INDEX IF NOT EXISTS idx_litmas_tahun_noreg ON litmas(${tahunNoregSQL('')})`); }
    catch (e) { console.log('Migrasi v1.43 dilewati (idx_litmas_tahun_noreg):', e.message); }
  }
}
migrateV143();

// ---------- v1.44 — Referensi tindak pidana dua lapis ----------
// Keputusan Fayhsa 13 Des 2026: Aktif 2026+ vs Historis (+ NONAKTIF
// salah catat), UU khusus Tier 1 pasal-level, seed berversi
// tools/seed-ref-tindak-pidana.json diterapkan idempoten tiap start
// (kunci alami dasar_hukum+undang_undang+pasal+ayat), nama duplikat
// tindak_pidana digabung remap FK ke id kanonis. Pasal historis klien
// tidak ditulis ulang; padanan dicatat terpisah (padanan_id). Baris
// terhubung klien tidak dihapus fisik. Penyesuaian data klien/Litmas
// BUKAN di migrasi ini — lewat tools/penyesuaian-tindak-pidana.mjs
// (dry-run + backup, angka dilaporkan sebelum apply live).
function migrateV144() {
  try {
    refTp.pastikanKolomRef(db);
    const seed = refTp.muatSeedRef(__dirname);
    if (!seed) { console.log('Migrasi v1.44: seed referensi tidak ditemukan, dilewati'); return; }
    db.exec('BEGIN');
    try {
      const h = refTp.terapkanSeedRef(db, seed);
      const r = refTp.rapikanTindakPidana(db);
      db.exec('COMMIT');
      if (h.tambah || h.ubah || h.nonaktif || r.baris_digabung || r.pasal_diisi) {
        console.log(`Migrasi v1.44: ref tindak pidana tambah ${h.tambah}, ubah ${h.ubah}, nonaktif ${h.nonaktif}, tetap ${h.tetap}, duplikat nonaktif ${h.duplikat_nonaktif}, padanan ${h.padanan}; nama duplikat digabung ${r.baris_digabung} (klien remap ${r.klien_remap}, Litmas remap ${r.litmas_remap}), pasal nama diisi ${r.pasal_diisi}`);
      }
    } catch (e) { try { db.exec('ROLLBACK'); } catch (_) {} throw e; }
  } catch (e) { console.log('Migrasi v1.44 dilewati:', e.message); }
}
migrateV144();

// ---------- Helper hak akses (v1.7) ----------
// bolehAkses: baca matriks; null bila baris tidak ada (fallback ke aturan lama).
const HAK_AKSI_KOLOM = { lihat: 'boleh_lihat', buat: 'boleh_buat', ubah: 'boleh_ubah', hapus: 'boleh_hapus' };
function bolehAkses(user, modul, aksi) {
  if (!HAK_AKSI_KOLOM[aksi]) return null;
  try {
    const row = db.prepare('SELECT * FROM hak_akses WHERE modul=? AND peran=?').get(modul, user.peran);
    if (!row) return null;
    return row[HAK_AKSI_KOLOM[aksi]] ? true : false;
  } catch (e) { return null; }
}
// requireMatrix(modul, aksi, ...legacyRoles): tegakkan matriks bila barisnya
// ada; bila tidak ada, pakai daftar peran lama (perilaku lama tetap aman).
function requireMatrix(modul, aksi, ...legacyRoles) {
  return (req, res, next) => {
    const hasil = bolehAkses(req.user, modul, aksi);
    if (hasil === true) return next();
    if (hasil === false) return res.status(403).json({ error: 'Peran Anda tidak berhak melakukan ini (hak akses: ' + modul + ' — ' + aksi + ')' });
    if (!legacyRoles.includes(req.user.peran)) return res.status(403).json({ error: 'Peran Anda tidak berhak melakukan ini' });
    next();
  };
}
// ---------- Helper Fungsi Tugas (v1.10) ----------
// Fungsi yang dipegang user = yang di-assign manual (user_fungsi) +
// yang otomatis dari jabatan: PEJABAT bila Kepala/Kasi/Kasubsi,
// TUGAS_PK bila PK. Baris yang otomatis ditandai otomatis_dari_jabatan.
// Pemetaan aksi matriks → kolom fungsi_hak: lihat→lihat, buat→submit,
// ubah→edit, hapus→hapus.
const FUNGSI_OTOMATIS_DARI_JABATAN = {
  PEJABAT: (u) => ['KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER'].includes(u.peran),
  TUGAS_PK: (u) => u.peran === 'PK',
};
function fungsiYangDipegang(userId) {
  const u = db.prepare('SELECT * FROM users WHERE id=?').get(userId);
  if (!u) return [];
  const out = db.prepare(`SELECT f.* FROM user_fungsi uf JOIN fungsi_tugas f ON f.id=uf.fungsi_id WHERE uf.user_id=? AND f.aktif=1`).all(userId);
  for (const f of db.prepare(`SELECT * FROM fungsi_tugas WHERE otomatis=1 AND aktif=1`).all()) {
    if (FUNGSI_OTOMATIS_DARI_JABATAN[f.kode] && FUNGSI_OTOMATIS_DARI_JABATAN[f.kode](u) && !out.some(x => x.kode === f.kode)) out.push({ ...f, otomatis_dari_jabatan: 1 });
  }
  return out;
}
function punyaFungsi(userId, kode) {
  return fungsiYangDipegang(userId).some(f => f.kode === kode);
}
// Hak gabungan semua fungsi yang dipegang: {modul: {lihat,submit,edit,hapus}}.
function fungsiHak(userId) {
  const dipegang = fungsiYangDipegang(userId);
  const out = {};
  if (!dipegang.length) return out;
  const ids = dipegang.map(f => f.id);
  const rows = db.prepare(`SELECT * FROM fungsi_hak WHERE fungsi_id IN (${ids.map(() => '?').join(',')})`).all(...ids);
  for (const r of rows) {
    const m = out[r.modul] || (out[r.modul] = { lihat: 0, submit: 0, edit: 0, hapus: 0 });
    m.lihat = m.lihat || r.boleh_lihat; m.submit = m.submit || r.boleh_submit; m.edit = m.edit || r.boleh_edit; m.hapus = m.hapus || r.boleh_hapus;
  }
  return out;
}
const FUNGSI_AKSI_KOLOM = { lihat: 'lihat', buat: 'submit', ubah: 'edit', hapus: 'hapus' };
function bolehFungsi(user, modul, aksi) {
  const kol = FUNGSI_AKSI_KOLOM[aksi];
  if (!kol) return false;
  const hak = fungsiHak(user.id);
  return !!(hak[modul] && hak[modul][kol]);
}
// requireMatrixOrFungsi(modul, aksi, fungsiKode[], ...legacyRoles):
// lolos bila matriks peran v1.7 mengizinkan ATAU salah satu fungsi yang
// dipegang mengizinkan (fungsi_hak). Bila matriks tidak punya baris,
// pakai daftar peran lama. Fungsi hanya MENAMBAH izin — tidak pernah
// mencabut (pencabutan tetap lewat matriks peran).
function requireMatrixOrFungsi(modul, aksi, fungsiKode, ...legacyRoles) {
  return (req, res, next) => {
    const hasil = bolehAkses(req.user, modul, aksi);
    if (hasil === true) return next();
    if (fungsiKode && fungsiKode.length) {
      const kol = FUNGSI_AKSI_KOLOM[aksi];
      const dipegang = fungsiYangDipegang(req.user.id).map(f => f.kode);
      if (fungsiKode.some(k => dipegang.includes(k))) {
        const hak = fungsiHak(req.user.id);
        if (kol && hak[modul] && hak[modul][kol]) return next();
      }
    }
    if (hasil === false) return res.status(403).json({ error: 'Peran Anda tidak berhak melakukan ini (hak akses: ' + modul + ' — ' + aksi + ')' });
    if (!legacyRoles.includes(req.user.peran)) return res.status(403).json({ error: 'Peran Anda tidak berhak melakukan ini' });
    next();
  };
}
// requireRolesAtauFungsi(roles, fungsiKode[]): lolos bila peran ada di
// daftar ATAU user memegang salah satu fungsi yang disebut.
function requireRolesAtauFungsi(roles, fungsiKode) {
  return (req, res, next) => {
    if (roles.includes(req.user.peran)) return next();
    if (fungsiKode && fungsiKode.some(k => punyaFungsi(req.user.id, k))) return next();
    return res.status(403).json({ error: 'Peran Anda tidak berhak melakukan ini' });
  };
}

// ---------- v1.47 — gerbang inti peran/alur (lantai server-side) ----------
// Keputusan Fayhsa (audit menyeluruh): seluruh registrasi hanya
// Bagian Registrasi — Kasubsi Registrasi ikut bisa input, Kepala/
// Kasi/Kasubsi lain hanya melihat. Admin TU tetap pengecualian sistem
// (mengelola aplikasi + koreksi), bukan pejabat registrasi. Pemegang
// fungsi OPERATOR_REGISTRASI adalah Bagian Registrasi apa pun
// perannya. Gerbang ini berjalan SEBELUM matriks: matriks lama/salah
// atur tidak bisa mengalahkannya; matriks yang lebih ketat dari
// Admin TU tetap dihormati sesudahnya.
const PERAN_BAGIAN_REGISTRASI_V147 = ['KASUBSI_REGISTRASI', 'ADMIN_TU'];
function adalahBagianRegistrasi(user) {
  return !!user && (PERAN_BAGIAN_REGISTRASI_V147.includes(user.peran)
    || punyaFungsi(user.id, 'OPERATOR_REGISTRASI'));
}
function tolakBukanRegistrasi(res) {
  return res.status(403).json({ error: 'Hanya Bagian Registrasi yang boleh melakukan ini — Kepala/Kasi/Kasubsi lain hanya melihat' });
}
// requireRegistrasi(modul?, aksi?): inti Registrasi + matriks/fungsi
// modul itu (bila disebut) sebagai pengetat tambahan.
function requireRegistrasi(modul, aksi) {
  const gerbangMatriks = modul ? requireMatrixOrFungsi(modul, aksi || 'buat', ['OPERATOR_REGISTRASI'], ...PERAN_BAGIAN_REGISTRASI_V147) : null;
  return (req, res, next) => {
    if (!adalahBagianRegistrasi(req.user)) return tolakBukanRegistrasi(res);
    if (gerbangMatriks) return gerbangMatriks(req, res, next);
    next();
  };
}
// Kelola user/Admin TU hanya Admin TU; Kepala hanya melihat daftar/log.
function requireAdminTuSaja(aksi) {
  const gerbangMatriks = aksi ? requireMatrix('users', aksi, 'ADMIN_TU') : null;
  return (req, res, next) => {
    if (req.user.peran !== 'ADMIN_TU') {
      return res.status(403).json({ error: 'Hanya Admin TU yang boleh mengelola user — Kepala hanya melihat daftar user' });
    }
    if (gerbangMatriks) return gerbangMatriks(req, res, next);
    next();
  };
}
// Keputusan Sidang TPP: pejabat berwenang yang memutus (Kepala/Kasi/
// Kasubsi Bimkemas, definisi existing POST /api/sidang) atau Operator
// TPP yang mencatat keputusan sidang. PK penulis/pemilik kasus tidak
// pernah bisa memutuskan sidang kliennya sendiri — termasuk bila ia
// memegang fungsi Operator TPP untuk kasus PK lain.
const PERAN_PUTUS_SIDANG_V147 = ['KEPALA', 'KASI', 'KASUBSI_BIMKEMAS'];
function bolehPutuskanSidang(user, peserta) {
  if (!user) return false;
  if (user.peran === 'PK' && peserta
    && (String(peserta.litmas_pk_id ?? '') === String(user.id)
      || String(peserta.klien_pk_id ?? '') === String(user.id))) return false;
  return PERAN_PUTUS_SIDANG_V147.includes(user.peran)
    || punyaFungsi(user.id, 'OPERATOR_TPP');
}
function requirePutusSidang(req, res, next) {
  if (!bolehPutuskanSidang(req.user, null)) {
    return res.status(403).json({ error: 'Keputusan Sidang TPP hanya dicatat pejabat berwenang atau Operator TPP — PK tidak bisa memutuskan sidang' });
  }
  next();
}
// v1.47 — assign pembimbingan wajib dasar hukum/SK tertaut: registrasi
// milik klien ini (atau belum terikat klien) yang sudah memuat dasar
// hukum (jenis + nomor; tanggal/penerbit divalidasi saat registrasi
// disimpan). Tanpa itu pembimbingan tidak bisa di-assign — klien aktif
// pembimbingan memang hanya lahir dari SK reintegrasi/penetapan hakim.
function registrasiDasarHukum(klienId, registrasiId) {
  if (!registrasiId) return { error: 'Assign pembimbingan wajib tertaut registrasi berdasar hukum/SK — lengkapi dasar hukum (SK reintegrasi/penetapan hakim) di registrasi dulu, lalu assign dari wizard registrasi' };
  const reg = db.prepare('SELECT * FROM registrasi WHERE id=?').get(Number(registrasiId));
  if (!reg) return { error: 'registrasi_id tidak ditemukan' };
  if (reg.klien_id && Number(reg.klien_id) !== Number(klienId)) return { error: 'Registrasi bukan milik klien ini' };
  if (!reg.dasar_hukum_jenis || !reg.dasar_hukum_nomor) {
    return { error: 'Registrasi belum memuat dasar hukum/SK (jenis + nomor) — lengkapi dasar hukum di registrasi dulu sebelum assign pembimbingan' };
  }
  return { reg };
}
function adalahAssignPembimbingan(jenisLayanan) {
  const j = String(jenisLayanan || '');
  return j === 'Pembimbingan' || j.startsWith('Pembimbingan ') || j.startsWith('Program Integrasi');
}
// Bagian Registrasi bekerja atas semua klien (bukan hanya caseload
// PK-nya) khusus di jalur registrasi; scope caseload PK lain tetap.
function getKlienUntukRegistrasi(user, klienId) {
  if (adalahBagianRegistrasi(user)) {
    return db.prepare('SELECT * FROM klien WHERE id=?').get(klienId) || null;
  }
  return getKlienFor(user, klienId);
}
// Scope baca sidang: PK hanya sidang yang pesertanya caseload-nya
// (Litmas/klien pk_id dia), kecuali pemegang Operator TPP; peran lain
// mengikuti aturan existing (pejabat/Admin melihat semua).
function pkBolehLihatSidang(user, sidangId) {
  if (user.peran !== 'PK') return true;
  if (punyaFungsi(user.id, 'OPERATOR_TPP')) return true;
  const r = db.prepare(`SELECT 1 AS ada FROM sidang_klien sk
    JOIN klien k ON k.id=sk.klien_id LEFT JOIN litmas l ON l.id=sk.litmas_id
    WHERE sk.sidang_id IN (?, ?||'.0') AND (l.pk_id=? OR k.pk_id=?) LIMIT 1`)
    .get(sid(sidangId), sid(sidangId), sid(user.id), sid(user.id));
  return !!r;
}

// v1.31 — klien yang boleh diakses untuk Anev: cakupan getKlienFor
// biasa (penulis via Litmas, caseload, pejabat se-seksi, Kepala/Admin
// semua), DITAMBAH lintas caseload untuk pemeriksa pool yang
// ditugaskan ke Litmas ini atau sah mengklaimnya dari antrean
// (Anak+Dewasa, tanpa batas seksi). PK lain tetap 'forbidden' —
// celah pemeriksa lintas caseload lama (403 di detail Litmas) tertutup
// hanya untuk pemeriksa yang sah, bukan semua PK.
function klienUntukAnev(user, litmas) {
  const klienRow = db.prepare('SELECT * FROM klien WHERE id=?').get(litmas.klien_id);
  if (!klienRow) return null;
  if (klienRow.arsip_pada && user.peran !== 'ADMIN_TU') return null;
  const k = getKlienFor(user, litmas.klien_id);
  if (k && k !== 'forbidden') return k;
  if (adalahPemeriksaAnev(user)) {
    const tugasan = anevPenugasanAktif(litmas.id);
    if (tugasan && Number(tugasan.pemeriksa_id) === Number(user.id)) return klienRow;
    if (sahKlaimAnev(user, litmas)) return klienRow;
  }
  return 'forbidden';
}

// ---------- Helper Alur Otomatis v1.11 ----------
// Satu usulan/layanan = satu alur kasus. Tahap berjalan maju mengikuti
// handler yang sudah ada (registrasi/penjamin/layanan/tugas/anev/sidang/
// finalisasi) — v1.11 MENEMPEL, bukan menduplikasi logika itu.
// updated_at alur = saat TAHAP terakhir berubah (dipakai ambang "lama");
// created_at tiap event = saat langkah itu terjadi.
const ALUR_TAHAP = ['USULAN_MASUK', 'REGISTRASI', 'PENJAMIN', 'LAYANAN', 'SURAT_TUGAS', 'PELAKSANAAN', 'LITMAS_SELESAI', 'ANEV', 'ANTRIAN_TPP', 'SIDANG_TPP', 'FINALISASI', 'SELESAI', 'DITOLAK', 'PERLU_PERBAIKAN'];
const ALUR_TAHAP_LABEL = {
  USULAN_MASUK: 'Usulan Masuk', REGISTRASI: 'Registrasi', PENJAMIN: 'Penjamin', LAYANAN: 'Assign Layanan',
  SURAT_TUGAS: 'Surat Tugas', PELAKSANAAN: 'Pelaksanaan PK', LITMAS_SELESAI: 'Litmas Selesai',
  ANEV: 'Anev', ANTRIAN_TPP: 'Antrean Sidang TPP', SIDANG_TPP: 'Sidang TPP', FINALISASI: 'Finalisasi (Srikandi)',
  SELESAI: 'Alur Selesai', DITOLAK: 'Ditolak', PERLU_PERBAIKAN: 'Perlu Perbaikan',
};
const ALUR_TAHAP_AWAL = ['USULAN_MASUK', 'REGISTRASI', 'PENJAMIN', 'LAYANAN'];
const JABATAN_FUNGSIONAL = ['PK_PERTAMA', 'PK_MUDA', 'PK_MADYA', 'PK_UTAMA'];
const JABATAN_LABEL = { PK_PERTAMA: 'PK Pertama', PK_MUDA: 'PK Muda', PK_MADYA: 'PK Madya', PK_UTAMA: 'PK Utama' };
const JABATAN_PERINGKAT = { PK_PERTAMA: 1, PK_MUDA: 2, PK_MADYA: 3, PK_UTAMA: 4 };
function peringkatJabatan(userRow) {
  if (!userRow) return 1;
  return JABATAN_PERINGKAT[userRow.jabatan_fungsional] || 1;
}
// ---------- v1.31 — Anev: pool PK Muda/Madya, hasil mutlak ----------
// Aturan Fayhsa (final): pemeriksa = semua PK aktif berjabatan
// fungsional PK Muda/PK Madya saja (PK Utama tidak ada/dilewati, PK
// Pertama tidak). Pejabat struktural bukan verifikator — hanya
// melihat progres (Monitoring + tab Semua antrean baca-saja).
// Pemeriksa dipilih penulis, lalu mengklaim/menerima, memeriksa, dan
// memutuskan; LAYAK/PERLU_PERBAIKAN mutlak pemeriksa itu (tidak ada
// override Kepala/Kasi/pejabat/penulis/Admin). Semua PK boleh tugas
// Anak+Dewasa, begitu juga anev — tanpa batas seksi; yang tetap:
// jenjang pemeriksa >= penulis dan tidak memeriksa sendiri.
const JABATAN_ANEV = ['PK_MUDA', 'PK_MADYA'];
const PEJABAT_BACA_ANEV = ['KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER'];
function adalahPemeriksaAnev(userRow) {
  return !!userRow && userRow.peran === 'PK' && Number(userRow.aktif) !== 0
    && JABATAN_ANEV.includes(userRow.jabatan_fungsional);
}
function requirePemeriksaAnev(req, res, next) {
  if (!adalahPemeriksaAnev(req.user)) {
    return res.status(403).json({ error: 'Pemeriksaan anev dilakukan oleh PK Muda/PK Madya yang ditugaskan — peran Anda hanya bisa melihat progresnya.' });
  }
  next();
}
// Jangkar bingkai 2027 = tahun noreg Litmas (litmas.no_permintaan).
// SATU definisi untuk JS + SQL (v1.31 perbaikan verifikasi): tahun
// 19xx/20xx hanya terbaca bila (a) awalan LIT-YYYY, atau (b) segmen
// akhir noreg: .../YYYY atau .../YYYY-N s.d. .../YYYY-NNNN (suffix
// angka sesudah strip, mis. 908/Lit.PB/01/I/2027-9 = 2027). Di luar
// pola itu tahun tidak terbaca -> dianggap <=2026 (termasuk noreg
// historis '-'). Jangan longgarkan salah satu sisi saja.
function tahunNoregLitmas(litmas) {
  const no = String((litmas && litmas.no_permintaan) || '').trim();
  let cocok = no.match(/^LIT-((?:19|20)\d{2})(?:-|$)/);
  if (cocok) return Number(cocok[1]);
  cocok = no.match(/(?:^|[/-])((?:19|20)\d{2})(?:-\d{1,4})?$/);
  return cocok ? Number(cocok[1]) : null;
}
function tahunNoregSQL(alias = 'l') {
  // v1.43 — alias '' = bentuk tanpa kualifikasi untuk indeks
  // ekspresi migrateV143; hasil ekspresinya sama persis.
  const no = `trim(COALESCE(${alias ? alias + '.' : ''}no_permintaan,''))`;
  // Cermin persis tahunNoregLitmas: LIT-YYYY di awal, atau segmen
  // akhir /YYYY[-N..-NNNN]. Urutan CASE dari suffix terpanjang.
  const seg = (mundur) => `(substr(${no},-${mundur + 5},1) IN ('/','-') OR length(${no})=${mundur + 4})`;
  return `(CASE
    WHEN substr(${no},1,4)='LIT-' AND substr(${no},5,2) IN ('19','20') AND substr(${no},7,2) GLOB '[0-9][0-9]' AND (length(${no})=8 OR substr(${no},9,1)='-') THEN CAST(substr(${no},5,4) AS INTEGER)
    WHEN substr(${no},-5,1)='-' AND substr(${no},-4,4) GLOB '[0-9][0-9][0-9][0-9]' AND substr(${no},-9,2) IN ('19','20') AND substr(${no},-7,2) GLOB '[0-9][0-9]' AND ${seg(5)} THEN CAST(substr(${no},-9,4) AS INTEGER)
    WHEN substr(${no},-4,1)='-' AND substr(${no},-3,3) GLOB '[0-9][0-9][0-9]' AND substr(${no},-8,2) IN ('19','20') AND substr(${no},-6,2) GLOB '[0-9][0-9]' AND ${seg(4)} THEN CAST(substr(${no},-8,4) AS INTEGER)
    WHEN substr(${no},-3,1)='-' AND substr(${no},-2,2) GLOB '[0-9][0-9]' AND substr(${no},-7,2) IN ('19','20') AND substr(${no},-5,2) GLOB '[0-9][0-9]' AND ${seg(3)} THEN CAST(substr(${no},-7,4) AS INTEGER)
    WHEN substr(${no},-2,1)='-' AND substr(${no},-1,1) GLOB '[0-9]' AND substr(${no},-6,2) IN ('19','20') AND substr(${no},-4,2) GLOB '[0-9][0-9]' AND ${seg(2)} THEN CAST(substr(${no},-6,4) AS INTEGER)
    WHEN substr(${no},-4,2) IN ('19','20') AND substr(${no},-2,2) GLOB '[0-9][0-9]' AND ${seg(0)} THEN CAST(substr(${no},-4) AS INTEGER)
    ELSE NULL END)`;
}
// v1.44 — tahun Litmas untuk filter tampilan: berjangkar tahun noreg
// (no_permintaan, definisi tahunNoregLitmas di atas); Litmas tanpa
// tahun noreg terbaca masuk tahun tgl_diterima, lalu tgl_permintaan
// (fallback berurutan itu). Tanpa ketiganya tahun tidak terbaca (null).
function tahunLitmas(litmas) {
  const t = tahunNoregLitmas(litmas);
  if (t !== null) return t;
  for (const f of ['tgl_diterima', 'tgl_permintaan']) {
    const v = String((litmas && litmas[f]) || '').slice(0, 4);
    if (/^(19|20)\d{2}$/.test(v)) return Number(v);
  }
  return null;
}
function tahunLitmasSQL(alias = 'l') {
  const a = alias ? alias + '.' : '';
  const tgl = `COALESCE(NULLIF(trim(COALESCE(${a}tgl_diterima,'')),''), NULLIF(trim(COALESCE(${a}tgl_permintaan,'')),''))`;
  return `COALESCE(${tahunNoregSQL(alias)}, CASE WHEN substr(${tgl},1,2) IN ('19','20') AND substr(${tgl},3,2) GLOB '[0-9][0-9]' THEN CAST(substr(${tgl},1,4) AS INTEGER) ELSE NULL END)`;
}
function anevDianggapLulus(litmas) {
  const t = tahunNoregLitmas(litmas);
  return !(t !== null && t >= 2027);
}
function anevStatusUntukLitmas(litmas, hasilTerakhir) {
  if (anevDianggapLulus(litmas)) return 'Lolos Anev';
  return anevStatusDariHasil(hasilTerakhir);
}
function litmasSudahSidang(litmasId) {
  return !!db.prepare("SELECT 1 AS ada FROM sidang_klien WHERE litmas_id IN (?, ?||'.0') LIMIT 1").get(sid(litmasId), sid(litmasId));
}
// Sah mengklaim dari antrean Menunggu pemeriksa (tanpa penugasan):
// pool + bukan penulis + jenjang cukup + noreg >=2027 + Litmas
// Selesai + belum lolos + belum sidang. Tanpa batas seksi/kategori.
function sahKlaimAnev(user, litmas) {
  if (!adalahPemeriksaAnev(user) || !litmas) return false;
  if (litmas.pk_id && Number(litmas.pk_id) === Number(user.id)) return false;
  if (anevDianggapLulus(litmas) || litmas.status !== 'Selesai') return false;
  if (cekAnevJenjang(user, litmas)) return false;
  const terakhir = anevTerakhir(litmas.id);
  if (terakhir && terakhir.hasil === 'LAYAK_SIDANG') return false;
  if (litmasSudahSidang(litmas.id)) return false;
  // Sudah ditugaskan (ke siapa pun) bukan lagi klaim antrean bebas:
  // hanya pemeriksa terpilih yang boleh membuka/memutuskan.
  if (anevPenugasanAktif(litmas.id)) return false;
  return true;
}
function jenisUsulanDariRegistrasi(jenisMasuk) {
  return { PERMINTAAN_LITMAS: 'Litmas', PERMINTAAN_PENDAMPINGAN: 'Pendampingan', PENYERAHAN_PUTUSAN: 'Penyerahan Putusan', SK_PB: 'PB', PELIMPAHAN: 'Pelimpahan', POS_BAPAS: 'Pos Bapas' }[jenisMasuk] || 'Pembimbingan';
}
// v1.52 — tahap/status alur adalah PROYEKSI TURUNAN dari aktivitas
// nyata (finalisasi peserta, keputusan/peserta sidang, hasil anev,
// status Litmas berbukti, tugas, surat tugas, kedudukan), bukan
// cermin tersimpan yang ditulis banyak handler. Kolom tahap/status
// lama tetap ada sebagai riwayat/penanda terminal historis dan
// hanya dipakai sebagai cadangan tahap awal / data lama yang
// faktanya tidak lengkap (mis. Litmas <=2026 dianggap lulus anev
// tanpa sidang: tahap historisnya dibaca apa adanya, tidak
// membanjiri antrean/monitoring).
function tahapAlurTurunan(a) {
  if (!a) return null;
  if (a.status === 'DITOLAK' || a.tahap === 'DITOLAK') return 'DITOLAK';
  try {
    if (a.litmas_id) {
      const l = db.prepare('SELECT * FROM litmas WHERE id=?').get(a.litmas_id);
      if (l) {
        const fin = finalisasiUntukLitmas(l.id);
        if (fin && fin.terkirim_srikandi) return 'SELESAI';
        const sk = db.prepare('SELECT * FROM sidang_klien WHERE litmas_id IN (?, ?||\'.0\') ORDER BY id DESC LIMIT 1').get(sid(l.id), sid(l.id));
        if (sk) return ['Disetujui', 'Ditolak', 'Perlu Perbaikan'].includes(sk.keputusan) ? 'FINALISASI' : 'SIDANG_TPP';
        const anev = anevTerakhir(l.id);
        if (anev && anev.hasil === 'LAYAK_SIDANG' && l.status === 'Selesai') return 'ANTRIAN_TPP';
        if (anevDianggapLulus(l) && l.status === 'Selesai') {
          // Historis <=2026: jangan proyeksikan ribuan alur lama ke
          // antrean; tahap tersimpan dibaca apa adanya.
          return a.tahap || 'ANEV';
        }
        const penugasan = anevPenugasanAktif(l.id);
        if (l.status === 'Selesai' && penugasan) return 'ANEV';
        if (l.status === 'Selesai') return 'LITMAS_SELESAI';
        const tugasJalan = db.prepare("SELECT 1 AS ada FROM tugas_pk WHERE litmas_id IN (?, ?||'.0') AND status IN ('DIPROSES','SELESAI') LIMIT 1").get(sid(l.id), sid(l.id));
        if (l.status === 'Diproses' || tugasJalan) return 'PELAKSANAAN';
      }
    }
    const surat = a.id ? db.prepare('SELECT 1 AS ada FROM surat_tugas WHERE alur_id=? LIMIT 1').get(a.id) : null;
    if (surat && ALUR_TAHAP_AWAL.includes(a.tahap)) return 'SURAT_TUGAS';
    if (a.kedudukan_id) return 'LAYANAN';
  } catch (e) { /* fakta belum lengkap: cadangan tersimpan */ }
  return a.tahap || 'USULAN_MASUK';
}
// Cermin SQL tahapAlurTurunan untuk hitungan massal (Monitoring/
// dashboard/daftar alur) supaya proyeksi tidak dihitung per baris
// di JS. Alias alur_kasus; litmas dijangkau lewat subkueri.
function tahapAlurTurunanSQL(alias = 'a') {
  const lit = `(SELECT l.status FROM litmas l WHERE l.id=CAST(${alias}.litmas_id AS INTEGER))`;
  const tahun = `(SELECT ${tahunNoregSQL('l')} FROM litmas l WHERE l.id=CAST(${alias}.litmas_id AS INTEGER))`;
  const anevHasil = `(SELECT an.hasil FROM anev_litmas an WHERE an.litmas_id IN (CAST(${alias}.litmas_id AS TEXT), CAST(${alias}.litmas_id AS TEXT)||'.0') ORDER BY an.id DESC LIMIT 1)`;
  return `(CASE
    WHEN ${alias}.status='DITOLAK' OR ${alias}.tahap='DITOLAK' THEN 'DITOLAK'
    WHEN ${alias}.litmas_id IS NOT NULL AND (
      EXISTS (SELECT 1 FROM finalisasi_peserta fp WHERE fp.litmas_id IN (CAST(${alias}.litmas_id AS TEXT), CAST(${alias}.litmas_id AS TEXT)||'.0') AND fp.status IN ('DIKIRIM_SRIKANDI','MENUNGGU_TTD','SELESAI'))
      OR EXISTS (SELECT 1 FROM finalisasi_laporan fl WHERE fl.litmas_id=${alias}.litmas_id AND fl.status IN ('DIKIRIM_SRIKANDI','MENUNGGU_TTD','SELESAI')
        AND NOT EXISTS (SELECT 1 FROM finalisasi_peserta fp2 WHERE fp2.finalisasi_id=fl.id))
    ) THEN 'SELESAI'
    WHEN EXISTS (SELECT 1 FROM sidang_klien sk WHERE sk.litmas_id IN (CAST(${alias}.litmas_id AS TEXT), CAST(${alias}.litmas_id AS TEXT)||'.0') AND sk.keputusan IN ('Disetujui','Ditolak','Perlu Perbaikan')) THEN 'FINALISASI'
    WHEN EXISTS (SELECT 1 FROM sidang_klien sk WHERE sk.litmas_id IN (CAST(${alias}.litmas_id AS TEXT), CAST(${alias}.litmas_id AS TEXT)||'.0')) THEN 'SIDANG_TPP'
    WHEN ${lit}='Selesai' AND ${anevHasil}='LAYAK_SIDANG' THEN 'ANTRIAN_TPP'
    WHEN ${lit}='Selesai' AND (${tahun} IS NULL OR ${tahun} < 2027) THEN COALESCE(${alias}.tahap,'ANEV')
    WHEN ${lit}='Selesai' AND EXISTS (SELECT 1 FROM anev_penugasan ap WHERE ap.litmas_id IN (CAST(${alias}.litmas_id AS TEXT), CAST(${alias}.litmas_id AS TEXT)||'.0') AND ap.status='DITUGASKAN') THEN 'ANEV'
    WHEN ${lit}='Selesai' THEN 'LITMAS_SELESAI'
    WHEN ${lit}='Diproses' OR EXISTS (SELECT 1 FROM tugas_pk t WHERE t.litmas_id IN (CAST(${alias}.litmas_id AS TEXT), CAST(${alias}.litmas_id AS TEXT)||'.0') AND t.status IN ('DIPROSES','SELESAI')) THEN 'PELAKSANAAN'
    WHEN ${alias}.tahap IN ('USULAN_MASUK','REGISTRASI','PENJAMIN','LAYANAN') AND EXISTS (SELECT 1 FROM surat_tugas st WHERE st.alur_id=${alias}.id) THEN 'SURAT_TUGAS'
    WHEN ${alias}.kedudukan_id IS NOT NULL THEN 'LAYANAN'
    ELSE COALESCE(${alias}.tahap,'USULAN_MASUK') END)`;
}
function statusAlurTurunan(a, tahapTurunan) {
  const tahap = tahapTurunan || tahapAlurTurunan(a);
  if (tahap === 'SELESAI') return 'SELESAI';
  if (tahap === 'DITOLAK') return 'DITOLAK';
  if (a && a.status === 'SELESAI' && tahap === a.tahap) return 'SELESAI';
  return 'BERJALAN';
}
function proyeksiAlur(a) {
  if (!a) return a;
  const tahap = tahapAlurTurunan(a);
  return {
    ...a,
    tahap_tersimpan: a.tahap,
    status_tersimpan: a.status,
    tahap,
    status: statusAlurTurunan(a, tahap),
    tahap_label: ALUR_TAHAP_LABEL[tahap] || tahap,
  };
}
function alurView(a) {
  if (!a) return null;
  a = proyeksiAlur(a);
  const k = a.klien_id ? db.prepare('SELECT nama, no_registrasi, no_register_lama, kategori FROM klien WHERE id=?').get(a.klien_id) : null;
  const pk = a.pk_id ? db.prepare('SELECT nama FROM users WHERE id=?').get(a.pk_id) : null;
  const l = a.litmas_id ? db.prepare('SELECT no_permintaan, jenis_litmas, status, deadline FROM litmas WHERE id=?').get(a.litmas_id) : null;
  const st = a.id ? db.prepare('SELECT * FROM surat_tugas WHERE alur_id=? ORDER BY id DESC LIMIT 1').get(a.id) : null;
  return { ...a, tahap_label: ALUR_TAHAP_LABEL[a.tahap] || a.tahap, klien_nama: k ? k.nama : null, no_registrasi: k ? k.no_registrasi : null, no_register_lama: k ? k.no_register_lama : null, kategori: k ? k.kategori : null, pk_nama: pk ? pk.nama : null, litmas_no: l ? l.no_permintaan : null, litmas_jenis: l ? l.jenis_litmas : null, litmas_status: l ? l.status : null, litmas_deadline: l ? l.deadline : null, surat_tugas: st || null };
}
function alurEvents(alurId) {
  return db.prepare(`SELECT e.*, u.nama AS actor_nama FROM alur_event e LEFT JOIN users u ON u.id=e.actor_id WHERE e.alur_id=? ORDER BY e.created_at, e.id`).all(alurId);
}
function cariAlurTerbuka(klienId, litmasId) {
  if (!klienId) return null;
  if (litmasId) {
    const a = db.prepare("SELECT * FROM alur_kasus WHERE litmas_id=? AND status='BERJALAN' LIMIT 1").get(litmasId);
    if (a) return a;
  }
  return db.prepare("SELECT * FROM alur_kasus WHERE klien_id=? AND status='BERJALAN' ORDER BY id DESC LIMIT 1").get(klienId) || null;
}
function buatAlur(o) {
  const info = db.prepare(`INSERT INTO alur_kasus (klien_id,registrasi_id,kedudukan_id,litmas_id,jenis_usulan,tahap,status,pk_id,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,datetime('now','localtime'),datetime('now','localtime'))`)
    .run(sid(o.klien_id), sid(o.registrasi_id), sid(o.kedudukan_id), sid(o.litmas_id), o.jenis_usulan || 'Pembimbingan', o.tahap || 'USULAN_MASUK', o.status || 'BERJALAN', sid(o.pk_id));
  const alur = db.prepare('SELECT * FROM alur_kasus WHERE id=?').get(info.lastInsertRowid);
  if (o.eventJenis) catatAlur(alur.id, { jenis: o.eventJenis, judul: o.eventJudul || o.eventJenis, catatan: o.eventCatatan || null, actorId: o.actorId || null, refTabel: o.refTabel || null, refId: o.refId || null });
  return alur;
}
function catatAlur(alurId, o) {
  if (!alurId) return null;
  const info = db.prepare(`INSERT INTO alur_event (alur_id,jenis,judul,catatan,actor_id,ref_tabel,ref_id) VALUES (?,?,?,?,?,?,?)`)
    .run(sid(alurId), o.jenis, o.judul, o.catatan || null, sid(o.actorId), o.refTabel || null, sid(o.refId));
  return info.lastInsertRowid;
}
// Majukan tahap alur (hanya maju — tidak pernah mundur kecuali
// PERLU_PERBAIKAN yang kembali ke PELAKSANAAN). updated_at ikut berubah
// karena tahap berubah; event dicatat. Mengembalikan true bila berubah.
function setTahapAlur(alurId, tahapBaru, o = {}) {
  const a = db.prepare('SELECT * FROM alur_kasus WHERE id=?').get(alurId);
  if (!a) return false;
  if (statusAlurTurunan(a) !== 'BERJALAN' && tahapBaru !== 'SELESAI') return false;
  // v1.52 — berhenti menulis cermin tahap/status alur: fungsi ini
  // hanya mencatat EVENT aktivitasnya (+ updated_at). Tahap yang
  // tampil diturunkan saat dibaca (tahapAlurTurunan) dari fakta
  // yang baru saja dicatat handler pemanggil.
  db.prepare(`UPDATE alur_kasus SET updated_at=datetime('now','localtime') WHERE id=?`).run(alurId);
  catatAlur(alurId, { jenis: o.eventJenis || tahapBaru, judul: o.judul || (ALUR_TAHAP_LABEL[tahapBaru] || tahapBaru), catatan: o.catatan || null, actorId: o.actorId || null, refTabel: o.refTabel || null, refId: o.refId || null });
  return true;
}
// Terbitkan surat tugas bernomor ST-YYYY-NNNN (4 digit, urut per tahun).
// Penomoran dihitung + disisipkan dalam SATU transaksi IMMEDIATE supaya
// dua penugasan berurutan/bersamaan tidak mendapat nomor yang sama.
function terbitkanSuratTugas(alurId, o) {
  return jalankanTransaksi(() => {
    const tahun = new Date().getFullYear();
    const maks = db.prepare("SELECT COALESCE(MAX(CAST(substr(nomor,9) AS INTEGER)),0) m FROM surat_tugas WHERE substr(nomor,4,4)=?").get(String(tahun)).m || 0;
    const nomor = `ST-${tahun}-${String(maks + 1).padStart(4, '0')}`;
    const info = db.prepare(`INSERT INTO surat_tugas (nomor,alur_id,klien_id,pk_id,jenis_layanan,tgl_terbit,deadline,diterbitkan_oleh,status,template_version) VALUES (?,?,?,?,?,?,?,?,'DRAFT','v1.11-draft')`)
      .run(nomor, sid(alurId), sid(o.klienId), sid(o.pkId), o.jenisLayanan || null, hariIniLocal(), o.deadline || null, sid(o.diterbitkanOleh));
    return db.prepare('SELECT * FROM surat_tugas WHERE id=?').get(info.lastInsertRowid);
  });
}
// v1.34 — alur milik klien/kedudukan/Litmas terarsip tidak tampil di
// antrean/monitoring (riwayat alur tetap utuh untuk audit, hanya
// disaring dari daftar kerja). CAST hanya di sisi nilai.
function arsipAlurSQL(alias = 'a') {
  return `NOT EXISTS (SELECT 1 FROM klien ka WHERE ka.id=CAST(${alias}.klien_id AS INTEGER) AND ka.arsip_pada IS NOT NULL) AND (${alias}.kedudukan_id IS NULL OR NOT EXISTS (SELECT 1 FROM kedudukan_hukum kha WHERE kha.id=CAST(${alias}.kedudukan_id AS INTEGER) AND kha.arsip_pada IS NOT NULL)) AND (${alias}.litmas_id IS NULL OR NOT EXISTS (SELECT 1 FROM litmas la WHERE la.id=CAST(${alias}.litmas_id AS INTEGER) AND la.arsip_pada IS NOT NULL))`;
}
function alurScopeWhere(user, alias = 'a') {
  // PK: alur miliknya, atau alur yang pk_id-nya masih NULL tapi kliennya
  // sudah caseload PK itu (mis. usulan kedua klien lama yang belum
  // ditugaskan ke PK). Pemegang OPERATOR_TPP melihat semua alur —
  // mereka harus bisa melihat antrean sidang untuk dijadwalkan.
  const arsip = arsipAlurSQL(alias);
  if (user.peran === 'PK' && !punyaFungsi(user.id, 'OPERATOR_TPP')) return { where: `((${alias}.pk_id = ? OR (${alias}.pk_id IS NULL AND EXISTS (SELECT 1 FROM klien k3 WHERE k3.id=${alias}.klien_id AND k3.pk_id = ?))) AND ${arsip})`, params: [String(user.id), String(user.id)] }; // v1.20.1: k3.pk_id TEXT di snapshot, string-kan (lihat klienScope)
  if (user.peran === 'KASI' || user.peran.startsWith('KASUBSI')) {
    const kat = user.seksi === 'BKA' ? 'Anak' : 'Dewasa';
    return { where: `(EXISTS (SELECT 1 FROM klien k2 WHERE k2.id=${alias}.klien_id AND k2.kategori=?) AND ${arsip})`, params: [kat] };
  }
  return { where: arsip, params: [] };
}
// Calon pemeriksa anev v1.31: semua PK Muda/Madya aktif, dikurangi
// penulis, jenjang >= penulis. Tanpa batas seksi/kategori (Anak dan
// Dewasa sama-sama boleh). Pejabat dan PK Pertama/Utama tidak pernah
// jadi calon. Urut jenjang lalu nama.
function calonAnevUntukLitmas(litmas) {
  if (anevDianggapLulus(litmas)) return [];
  const penulis = litmas.pk_id ? db.prepare('SELECT * FROM users WHERE id=?').get(litmas.pk_id) : null;
  const peringkatPenulis = peringkatJabatan(penulis);
  return db.prepare(`SELECT * FROM users WHERE peran='PK' AND aktif=1 AND jabatan_fungsional IN ('PK_MUDA','PK_MADYA') ORDER BY nama`).all()
    .filter(u => !(litmas.pk_id && Number(u.id) === Number(litmas.pk_id)))
    .filter(u => peringkatJabatan(u) >= peringkatPenulis)
    .sort((a, b) => (peringkatJabatan(a) - peringkatJabatan(b)) || String(a.nama).localeCompare(String(b.nama), 'id'))
    .map(u => ({ ...u, jabatan_label: JABATAN_LABEL[u.jabatan_fungsional] || null, sumber: 'POOL_ANEV' }));
}
// Cek jenjang pemeriksa (tanpa seksi). Mengembalikan pesan atau null.
function cekAnevJenjang(pemeriksa, litmas) {
  const pemeriksaRow = pemeriksa && pemeriksa.jabatan_fungsional !== undefined
    ? pemeriksa : (db.prepare('SELECT * FROM users WHERE id=?').get(pemeriksa && pemeriksa.id) || pemeriksa);
  if (!adalahPemeriksaAnev(pemeriksaRow)) {
    return 'Pemeriksa anev harus PK Muda atau PK Madya';
  }
  const penulis = litmas.pk_id ? db.prepare('SELECT * FROM users WHERE id=?').get(litmas.pk_id) : null;
  if (!penulis) return null;
  if (peringkatJabatan(pemeriksaRow) < peringkatJabatan(penulis)) {
    return `Pemeriksa (${JABATAN_LABEL[pemeriksaRow.jabatan_fungsional] || 'PK Pertama'}) jenjangnya di bawah penulis Litmas (${JABATAN_LABEL[penulis.jabatan_fungsional] || 'PK Pertama'}) — anev harus dilakukan PK setingkat atau di atas penulis`;
  }
  return null;
}
function anevPenugasanAktif(litmasId) {
  return db.prepare(`SELECT ap.*, u.nama AS pemeriksa_nama, u.peran AS pemeriksa_peran, u.jabatan_fungsional AS pemeriksa_jabatan, u2.nama AS ditugaskan_nama FROM anev_penugasan ap LEFT JOIN users u ON u.id=ap.pemeriksa_id LEFT JOIN users u2 ON u2.id=ap.ditugaskan_oleh WHERE ap.litmas_id=? AND ap.status='DITUGASKAN' ORDER BY ap.id DESC LIMIT 1`).get(litmasId) || null;
}
// ---------- v1.12 — Chat diskusi anev ----------
// Pesan sistem (pengirim_id NULL, sistem=1): penunjukan/penggantian
// pemeriksa, putusan anev, revisi Litmas setelah PERLU_PERBAIKAN.
function tambahPesanSistemAnev(litmas, pesan) {
  try {
    const alur = cariAlurTerbuka(litmas.klien_id, litmas.id);
    db.prepare(`INSERT INTO diskusi_anev (litmas_id,alur_id,pengirim_id,pesan,sistem) VALUES (?,?,NULL,?,1)`)
      .run(sid(litmas.id), sid(alur ? alur.id : null), pesan);
  } catch (e) { console.log('v1.12 pesan sistem anev dilewati:', e.message); }
}
// Scope chat v1.31: penulis + pemeriksa yang ditugaskan boleh
// menulis; pejabat + Admin TU baca saja (monitoring progres); PK
// lain (termasuk pool yang tidak ditugaskan) 403.
function bolehDiskusiAnev(user, litmas, tulis) {
  if (litmas.pk_id && Number(litmas.pk_id) === Number(user.id)) return true;
  const tugasan = anevPenugasanAktif(litmas.id);
  if (tugasan && Number(tugasan.pemeriksa_id) === Number(user.id)) return true;
  if (PEJABAT_BACA_ANEV.includes(user.peran) || user.peran === 'ADMIN_TU') {
    if (tulis) return false;
    const k = klienUntukAnev(user, litmas);
    return !!k && k !== 'forbidden';
  }
  return false;
}
// Alur yang "butuh perhatian" (dipakai Monitoring, Dashboard, Agenda).
// Ambang (asumsi, bisa dikoreksi Fayhsa): anev belum ditugaskan > 3 hari,
// antrean TPP > 7 hari tanpa tanggal sidang, PERLU_PERBAIKAN tidak
// dikerjakan > 7 hari. Litmas melewati deadline tidak pakai ambang.
function butuhPerhatianAlur(user) {
  const sc = alurScopeWhere(user, 'a');
  const hariIni = hariIniLocal();
  const tgl3 = db.prepare("SELECT date('now','localtime','-3 days') d").get().d;
  const tgl7 = db.prepare("SELECT date('now','localtime','-7 days') d").get().d;
  // v1.31 — pengingat anev hanya Litmas noreg >=2027 (<=2026 dianggap
  // lulus anev turunan), supaya ribuan Litmas historis tidak
  // membanjiri dashboard/Monitoring/Agenda.
  // v1.43 — jangan muat semua alur BERJALAN (10.865 baris historis
  // di DB terintegrasi, masing-masing dengan 5 subkueri): saringan
  // kandidat di SQL adalah SUPERSET persis dari empat syarat JS di
  // bawah (deadline lewat, atau tahap anev/pelaksanaan ber-noreg
  // >=2027, atau antrean TPP), lalu syarat JS yang sama persis
  // menilai ulang tiap kandidat — hasil identik, yang dimuat hanya
  // kandidatnya. Kolom yang diambil hanya yang dipakai.
  const rows = db.prepare(`SELECT a.id, a.klien_id, ${tahapAlurTurunanSQL('a')} AS tahap, a.tahap AS tahap_tersimpan, a.updated_at, k.nama AS klien_nama, k.no_registrasi AS no_registrasi, k.no_register_lama AS no_register_lama, l.no_permintaan AS litmas_no, l.deadline AS litmas_deadline, l.status AS litmas_status,
    (SELECT MAX(e.created_at) FROM alur_event e WHERE e.alur_id=a.id AND e.jenis='ANTRIAN_TPP') AS tgl_antrian,
    (SELECT MAX(e.created_at) FROM alur_event e WHERE e.alur_id=a.id AND e.jenis='LITMAS_SELESAI') AS tgl_litmas_selesai,
    (SELECT an.hasil FROM anev_litmas an WHERE an.litmas_id=a.litmas_id ORDER BY an.id DESC LIMIT 1) AS anev_hasil,
    (SELECT an.tgl_periksa FROM anev_litmas an WHERE an.litmas_id=a.litmas_id ORDER BY an.id DESC LIMIT 1) AS anev_tgl,
    (SELECT COUNT(*) FROM anev_penugasan ap WHERE ap.litmas_id=a.litmas_id AND ap.status='DITUGASKAN') AS anev_ditugaskan,
    ${tahunNoregSQL('l')} AS litmas_tahun_noreg
    FROM alur_kasus a LEFT JOIN klien k ON k.id=a.klien_id LEFT JOIN litmas l ON l.id=a.litmas_id
    WHERE a.status='BERJALAN' AND ${sc.where}
      AND ((l.deadline < ? AND l.status IS NOT NULL AND l.status<>'Selesai')
        OR (${tahapAlurTurunanSQL('a')} IN ('LITMAS_SELESAI','ANEV','PELAKSANAAN') AND ${tahunNoregSQL('l')} >= 2027)
        OR ${tahapAlurTurunanSQL('a')}='ANTRIAN_TPP')
    ORDER BY a.id`).all(...sc.params, hariIni);
  const out = [];
  for (const a of rows) {
    // 1. Litmas melewati deadline (belum Selesai).
    if (a.litmas_deadline && a.litmas_status && a.litmas_status !== 'Selesai' && a.litmas_deadline < hariIni) {
      out.push({ alur_id: a.id, klien_id: a.klien_id, klien_nama: a.klien_nama, no_registrasi: a.no_registrasi, jenis: 'LITMAS_LEWAT_DEADLINE', pesan: `Litmas ${a.litmas_no || ''} melewati deadline ${a.litmas_deadline}`, sejak: a.litmas_deadline });
    }
    // 2. Anev belum ditugaskan > 3 hari (Litmas Selesai, belum lolos anev)
    // — hanya bila Litmas selesai ≤90 hari terakhir (v1.6: ribuan Litmas
    // historis tidak membanjiri dashboard).
    if ((a.tahap === 'LITMAS_SELESAI' || a.tahap === 'ANEV') && a.anev_hasil !== 'LAYAK_SIDANG' && !a.anev_ditugaskan) {
      const sejak = a.tgl_litmas_selesai || a.updated_at;
      if (sejak && sejak <= tgl3 && a.litmas_tahun_noreg >= 2027) out.push({ alur_id: a.id, klien_id: a.klien_id, klien_nama: a.klien_nama, no_registrasi: a.no_registrasi, jenis: 'ANEV_BELUM_DITUGASKAN', pesan: 'Litmas selesai tapi anev belum ditugaskan pemeriksa', sejak });
    }
    // 3. Antrean TPP > 7 hari tanpa tanggal sidang.
    const sejakAntrean = a.tgl_antrian || a.anev_tgl || a.updated_at;
    if (a.tahap === 'ANTRIAN_TPP' && sejakAntrean && sejakAntrean <= tgl7) {
      out.push({ alur_id: a.id, klien_id: a.klien_id, klien_nama: a.klien_nama, no_registrasi: a.no_registrasi, jenis: 'ANTRIAN_TPP_LAMA', pesan: 'Lolos anev tapi belum dijadwalkan sidang TPP', sejak: sejakAntrean });
    }
    // 4. PERLU_PERBAIKAN tidak dikerjakan > 7 hari.
    if (a.tahap === 'PELAKSANAAN' && a.anev_hasil === 'PERLU_PERBAIKAN' && a.anev_tgl && a.anev_tgl <= tgl7 && a.litmas_tahun_noreg >= 2027) {
      out.push({ alur_id: a.id, klien_id: a.klien_id, klien_nama: a.klien_nama, no_registrasi: a.no_registrasi, jenis: 'PERLU_PERBAIKAN_LAMA', pesan: 'Anev minta perbaikan tapi belum dikerjakan PK', sejak: a.anev_tgl });
    }
  }
  return out;
}
// ---------- Endpoint Hak Akses (v1.7) ----------
// Matriks lengkap — HANYA Admin TU (keputusan Fayhsa 2 Des 2026;
// Kepala pun tidak boleh mengubah hak akses).
app.get('/api/hak-akses', requireAuth, requireRoles('ADMIN_TU'), (req, res) => {
  const rows = db.prepare('SELECT * FROM hak_akses ORDER BY modul, peran').all();
  res.json({
    modul: MODUL_HAK_AKSES,
    peran: PERAN_ALL.map(k => ({ kode: k, label: PERAN_LABEL[k], deskripsi: PERAN_DESKRIPSI[k] })),
    matriks: rows,
  });
});
// Matriks untuk user yang sedang login — dipakai menu & gating tombol di UI.
// Mengembalikan flag per modul untuk peran user tersebut saja.
// v1.10 — flag di sini adalah HAK EFEKTIF (union): matriks peran v1.7
// ATAU hak fungsi tugas yang dipegang (buat←submit, ubah←edit).
app.get('/api/hak-akses/saya', requireAuth, (req, res) => {
  const rows = db.prepare('SELECT * FROM hak_akses WHERE peran=?').all(req.user.peran);
  const fh = fungsiHak(req.user.id);
  const out = {};
  for (const m of MODUL_HAK_AKSES) {
    const r = rows.find(x => x.modul === m.kode);
    const f = fh[m.kode];
    out[m.kode] = r ? {
      lihat: !!r.boleh_lihat || !!(f && f.lihat),
      buat: !!r.boleh_buat || !!(f && f.submit),
      ubah: !!r.boleh_ubah || !!(f && f.edit),
      hapus: !!r.boleh_hapus || !!(f && f.hapus),
    } : null;
  }
  res.json({ peran: req.user.peran, modul: out });
});
// node:sqlite (DatabaseSync) tidak punya db.transaction() seperti
// better-sqlite3 — transaksi ditulis eksplisit BEGIN/COMMIT/ROLLBACK.
// kedalamanTransaksi dideklarasikan di atas, sebelum migrasi start.
function jalankanTransaksi(fn) {
  // v1.42 — reentrant: pemanggilan bersarang (mis. generator nomor
  // Litmas di dalam transaksi assign/perbaikan) ikut transaksi luar,
  // bukan BEGIN kedua yang gagal. Rollback hanya di lapisan terluar.
  if (kedalamanTransaksi > 0) return fn();
  db.exec('BEGIN');
  kedalamanTransaksi++;
  try { const out = fn(); db.exec('COMMIT'); return out; }
  catch (e) { try { db.exec('ROLLBACK'); } catch (_) {} throw e; }
  finally { kedalamanTransaksi--; }
}
app.put('/api/hak-akses', requireAuth, requireRoles('ADMIN_TU'), (req, res) => {
  const perubahan = (req.body || {}).perubahan;
  if (!Array.isArray(perubahan) || !perubahan.length) return res.status(400).json({ error: 'perubahan wajib diisi (daftar modul × peran)' });
  const modulValid = new Set(MODUL_HAK_AKSES.map(m => m.kode));
  const normal = [];
  for (const p of perubahan) {
    if (!p || !modulValid.has(p.modul) || !PERAN_ALL.includes(p.peran)) return res.status(400).json({ error: 'Modul/peran tidak dikenal: ' + JSON.stringify({ modul: p && p.modul, peran: p && p.peran }) });
    const f = {};
    for (const k of ['boleh_lihat', 'boleh_buat', 'boleh_ubah', 'boleh_hapus']) {
      const v = p[k];
      if (v !== 0 && v !== 1 && v !== true && v !== false) return res.status(400).json({ error: 'Nilai ' + k + ' harus 0 atau 1' });
      f[k] = v ? 1 : 0;
    }
    normal.push({ modul: p.modul, peran: p.peran, ...f });
  }
  // Modul 'hak-akses' terkunci untuk Admin TU: tidak boleh diberikan ke
  // peran lain, dan Admin TU tidak boleh mencabutnya dari dirinya sendiri.
  for (const p of normal) {
    if (p.modul === 'hak-akses' && p.peran !== 'ADMIN_TU' && (p.boleh_lihat || p.boleh_buat || p.boleh_ubah || p.boleh_hapus))
      return res.status(400).json({ error: 'Modul Hak Akses hanya untuk Admin TU — tidak bisa diberikan ke peran lain' });
  }
  // v1.47 — aturan inti peran/alur tidak bisa dibuka lewat matriks,
  // bahkan oleh Admin TU (registrasi/Litmas hanya Bagian Registrasi,
  // kelola user hanya Admin TU, keputusan sidang bukan PK, dst.).
  for (const p of normal) {
    const aksiLanggar = langgarAturanIntiMatriks(p.modul, p.peran, p);
    if (aksiLanggar) return res.status(400).json({ error: 'Ditolak: hak ' + aksiLanggar + ' modul ' + p.modul + ' untuk peran ' + p.peran + ' melanggar aturan inti peran/alur dan tidak bisa diberikan lewat matriks' });
  }
  // Hitung keadaan akhir (tanpa menulis dulu), lalu tolak bila Admin TU
  // mengunci dirinya sendiri keluar dari pengelolaan hak akses/user.
  const akhir = {};
  for (const r of db.prepare('SELECT * FROM hak_akses').all()) akhir[r.modul + '|' + r.peran] = { ...r };
  for (const p of normal) akhir[p.modul + '|' + p.peran] = { modul: p.modul, peran: p.peran, ...p };
  const ha = akhir['hak-akses|ADMIN_TU'], us = akhir['users|ADMIN_TU'];
  if (!ha || !ha.boleh_lihat || !ha.boleh_ubah)
    return res.status(400).json({ error: 'Ditolak: Admin TU harus tetap bisa melihat & mengubah Hak Akses — kalau tidak, tidak ada lagi yang bisa mengelola hak akses' });
  if (!us || !us.boleh_lihat)
    return res.status(400).json({ error: 'Ditolak: Admin TU harus tetap bisa melihat Manajemen User — kalau tidak, akun tidak bisa dikelola lagi' });
  const upd = db.prepare('INSERT INTO hak_akses (modul,peran,boleh_lihat,boleh_buat,boleh_ubah,boleh_hapus) VALUES (?,?,?,?,?,?) ON CONFLICT(modul,peran) DO UPDATE SET boleh_lihat=excluded.boleh_lihat, boleh_buat=excluded.boleh_buat, boleh_ubah=excluded.boleh_ubah, boleh_hapus=excluded.boleh_hapus');
  jalankanTransaksi(() => { for (const p of normal) upd.run(p.modul, p.peran, p.boleh_lihat, p.boleh_buat, p.boleh_ubah, p.boleh_hapus); });
  res.json({ ok: true, diubah: normal.length });
});
app.post('/api/hak-akses/reset', requireAuth, requireRoles('ADMIN_TU'), (req, res) => {
  jalankanTransaksi(() => { db.exec('DELETE FROM hak_akses'); seedHakAkses(); });
  res.json({ ok: true });
});

// ---------- Endpoint Fungsi Tugas (v1.10) ----------
// Fungsi hanya menambah izin (union dengan matriks peran v1.7).
// Modul 'users' & 'hak-akses' TIDAK bisa diberikan lewat fungsi —
// tetap terkunci untuk Admin TU (keputusan Fayhsa 2 Des 2026 12:27 WIB).
// Hak hapus juga tidak bisa diberikan lewat fungsi (hapus hanya
// Kepala/Kasi/Admin TU lewat matriks peran — Fayhsa 16:28 WIB).
const FUNGSI_MODUL_TERKUNCI = ['users', 'hak-akses'];
function fungsiDenganHak(f) {
  const hak = db.prepare('SELECT modul,boleh_lihat,boleh_submit,boleh_edit,boleh_hapus FROM fungsi_hak WHERE fungsi_id=?').all(f.id);
  const out = {};
  for (const h of hak) out[h.modul] = { lihat: !!h.boleh_lihat, submit: !!h.boleh_submit, edit: !!h.boleh_edit, hapus: !!h.boleh_hapus };
  return { ...f, hak: out };
}
app.get('/api/fungsi', requireAuth, requireRoles('ADMIN_TU'), (req, res) => {
  const daftar = db.prepare('SELECT * FROM fungsi_tugas WHERE aktif=1 ORDER BY id').all().map(fungsiDenganHak); // v1.31: fungsi nonaktif (ANEV pensiun) tidak ditawarkan lagi
  res.json({ fungsi: daftar, modul: MODUL_HAK_AKSES });
});
app.get('/api/fungsi/saya', requireAuth, (req, res) => {
  res.json({ fungsi: fungsiYangDipegang(req.user.id), hak: fungsiHak(req.user.id) });
});
app.put('/api/fungsi/:id/hak', requireAuth, requireRoles('ADMIN_TU'), (req, res) => {
  const f = db.prepare('SELECT * FROM fungsi_tugas WHERE id=?').get(req.params.id);
  if (!f) return res.status(404).json({ error: 'Fungsi tidak ditemukan' });
  const hak = (req.body || {}).hak;
  if (!Array.isArray(hak)) return res.status(400).json({ error: 'hak wajib diisi (daftar modul)' });
  const modulValid = new Set(MODUL_HAK_AKSES.map(m => m.kode));
  const normal = [];
  for (const h of hak) {
    if (!h || !modulValid.has(h.modul)) return res.status(400).json({ error: 'Modul tidak dikenal: ' + (h && h.modul) });
    if (FUNGSI_MODUL_TERKUNCI.includes(h.modul)) return res.status(400).json({ error: 'Modul ' + h.modul + ' tidak bisa diberikan lewat fungsi (terkunci untuk Admin TU)' });
    const v = {};
    for (const k of ['lihat', 'submit', 'edit', 'hapus']) {
      const x = h[k];
      if (x !== 0 && x !== 1 && x !== true && x !== false && x !== undefined) return res.status(400).json({ error: 'Nilai ' + k + ' harus 0 atau 1' });
      v[k] = x ? 1 : 0;
    }
    if (v.hapus) return res.status(400).json({ error: 'Hak hapus tidak bisa diberikan lewat fungsi — hapus hanya Kepala/Kasi/Admin TU (atur di matriks Hak Akses)' });
    // v1.47 — aturan inti yang sama untuk hak fungsi.
    if (['registrasi', 'litmas', 'pendampingan', 'klien'].includes(h.modul) && f.kode !== 'OPERATOR_REGISTRASI'
      && (v.submit || (v.edit && !(f.kode === 'TUGAS_PK' && ['litmas', 'klien'].includes(h.modul))))) {
      return res.status(400).json({ error: 'Ditolak: hak buat/ubah modul ' + h.modul + ' hanya untuk fungsi Operator Registrasi (aturan inti peran/alur)' });
    }
    if (h.modul === 'sidang' && !['OPERATOR_TPP', 'PEJABAT'].includes(f.kode) && (v.submit || v.edit)) {
      return res.status(400).json({ error: 'Ditolak: hak buat/ubah Sidang TPP hanya untuk fungsi Operator TPP/Pejabat (aturan inti peran/alur)' });
    }
    normal.push({ modul: h.modul, ...v });
  }
  const ups = db.prepare('INSERT INTO fungsi_hak (fungsi_id,modul,boleh_lihat,boleh_submit,boleh_edit,boleh_hapus) VALUES (?,?,?,?,?,0) ON CONFLICT(fungsi_id,modul) DO UPDATE SET boleh_lihat=excluded.boleh_lihat, boleh_submit=excluded.boleh_submit, boleh_edit=excluded.boleh_edit, boleh_hapus=0');
  jalankanTransaksi(() => { for (const h of normal) ups.run(sid(f.id), h.modul, h.lihat, h.submit, h.edit); });
  res.json({ ok: true, diubah: normal.length });
});
app.post('/api/fungsi/:id/reset', requireAuth, requireRoles('ADMIN_TU'), (req, res) => {
  const f = db.prepare('SELECT * FROM fungsi_tugas WHERE id=?').get(req.params.id);
  if (!f) return res.status(404).json({ error: 'Fungsi tidak ditemukan' });
  jalankanTransaksi(() => {
    db.prepare('DELETE FROM fungsi_hak WHERE fungsi_id=?').run(sid(f.id));
    const perModul = FUNGSI_HAK_DEFAULT[f.kode] || {};
    const ins = db.prepare('INSERT INTO fungsi_hak (fungsi_id,modul,boleh_lihat,boleh_submit,boleh_edit,boleh_hapus) VALUES (?,?,?,?,?,?)');
    for (const [modul, v] of Object.entries(perModul)) ins.run(sid(f.id), modul, v[0], v[1], v[2], v[3]);
  });
  res.json({ ok: true });
});
// Fungsi yang dipegang satu user (manual + otomatis dari jabatan).
app.get('/api/users/:id/fungsi', requireAuth, requireMatrix('users', 'lihat', 'KEPALA', 'ADMIN_TU'), (req, res) => {
  const t = db.prepare('SELECT * FROM users WHERE id=?').get(req.params.id);
  if (!t) return res.status(404).json({ error: 'User tidak ditemukan' });
  res.json({ user_id: t.id, fungsi: fungsiYangDipegang(t.id) });
});
app.post('/api/users/:id/fungsi', requireAuth, requireRoles('ADMIN_TU'), (req, res) => {
  const t = db.prepare('SELECT * FROM users WHERE id=?').get(req.params.id);
  if (!t) return res.status(404).json({ error: 'User tidak ditemukan' });
  const f = db.prepare('SELECT * FROM fungsi_tugas WHERE id=?').get((req.body || {}).fungsi_id);
  if (!f) return res.status(404).json({ error: 'Fungsi tidak ditemukan' });
  if (f.otomatis) return res.status(400).json({ error: 'Fungsi ' + f.nama + ' otomatis dari jabatan — tidak bisa di-assign manual' });
  if (!f.aktif) return res.status(400).json({ error: 'Fungsi ' + f.nama + ' sudah tidak dipakai' });
  db.prepare('INSERT OR IGNORE INTO user_fungsi (user_id,fungsi_id,diberikan_oleh) VALUES (?,?,?)').run(sid(t.id), sid(f.id), sid(req.user.id));
  res.json({ ok: true });
});
app.delete('/api/users/:id/fungsi/:fungsi_id', requireAuth, requireRoles('ADMIN_TU'), (req, res) => {
  const t = db.prepare('SELECT * FROM users WHERE id=?').get(req.params.id);
  if (!t) return res.status(404).json({ error: 'User tidak ditemukan' });
  const f = db.prepare('SELECT * FROM fungsi_tugas WHERE id=?').get(req.params.fungsi_id);
  if (!f) return res.status(404).json({ error: 'Fungsi tidak ditemukan' });
  if (f.otomatis) return res.status(400).json({ error: 'Fungsi ' + f.nama + ' otomatis dari jabatan — dicabut dengan mengganti jabatan user' });
  db.prepare('DELETE FROM user_fungsi WHERE user_id=? AND fungsi_id=?').run(sid(t.id), sid(f.id));
  res.json({ ok: true });
});

// ---------- Konstanta & helper v1.6 (PAS-05/2026 + Standar Bimbingan 2016) ----------
// Alur izin luar kota (7 langkah) & luar negeri (v1.13: DISEDERHANAKAN ke
// Bapas saja — sama 7 langkah seperti luar kota; keputusan Fayhsa 2 Des
// 2026, menyimpang dari alur 18 langkah PAS-05/2026, seperti penyederhanaan
// jenjang TPP v1.6 revisi). Rekomendasi Kejaksaan + bebas cekal Imigrasi
// tetap ada sebagai DOKUMEN wajib (IZIN_DOKUMEN), bukan langkah alur.
// Status terminal: DITOLAK, DIBATALKAN, SELESAI.
const IZIN_LUAR_KOTA_STEPS = ['DIAJUKAN', 'VERIFIKASI_PK', 'TPP_BAPAS', 'DISETUJUI', 'SK_DITERBITKAN', 'BERJALAN', 'SELESAI'];
const IZIN_LUAR_NEGERI_STEPS = ['DIAJUKAN', 'VERIFIKASI_PK', 'TPP_BAPAS', 'DISETUJUI', 'SK_DITERBITKAN', 'BERJALAN', 'SELESAI'];
const IZIN_STEP_LABEL = {
  DIAJUKAN: 'Permohonan diajukan', VERIFIKASI_PK: 'Verifikasi PK', REKOMENDASI_KEJAKSAAN: 'Rekomendasi Kejaksaan Negeri',
  TPP_BAPAS: 'Sidang TPP Bapas', KANWIL_VERIFIKASI: 'Verifikasi Kanwil', TPP_KANWIL: 'Sidang TPP Kanwil',
  DITJENPAS_VERIFIKASI: 'Verifikasi Ditjenpas', IMIGRASI_BEBAS_CEKAL: 'Bebas cekal (Imigrasi)', TPP_PUSAT: 'Sidang TPP Pusat',
  PERSETUJUAN_MENTERI: 'Persetujuan Menteri', DISETUJUI: 'Disetujui Kepala Bapas', SK_DITERBITKAN: 'SK Izin diterbitkan (Kepala Bapas)',
  DITERBITKAN_DIRJENPAS: 'Surat izin diterbitkan Dirjenpas', BERJALAN: 'Izin berjalan (dalam pengawasan)', SELESAI: 'Selesai (klien kembali)',
  DITOLAK: 'Ditolak', DIBATALKAN: 'Dibatalkan/dicabut',
};
const IZIN_DOKUMEN = {
  LUAR_KOTA: [
    { dokumen: 'Surat permohonan klien', wajib: 1 },
    { dokumen: 'Surat pernyataan klien (tidak melarikan diri, tidak melanggar hukum)', wajib: 1 },
    { dokumen: 'Surat jaminan kesanggupan keluarga (diketahui lurah/kepala desa)', wajib: 1 },
    { dokumen: 'Surat rekomendasi kepatuhan pembimbingan', wajib: 1 },
  ],
  LUAR_NEGERI: [
    { dokumen: 'Surat permohonan klien', wajib: 1 },
    { dokumen: 'Surat pernyataan klien (tidak melarikan diri, tidak melanggar hukum)', wajib: 1 },
    { dokumen: 'Surat jaminan kesanggupan keluarga (diketahui lurah/kepala desa)', wajib: 1 },
    { dokumen: 'Surat rekomendasi Kejaksaan Negeri setempat', wajib: 1 },
    { dokumen: 'Catatan hasil bimbingan', wajib: 1 },
    { dokumen: 'SK Integrasi', wajib: 1 },
    { dokumen: 'Surat bebas cekal dari Imigrasi', wajib: 1 },
    { dokumen: 'Surat rekomendasi sekolah/instansi (anak) atau rekomendasi dokter/biro umroh-haji (berobat/ibadah)', wajib: 0 },
  ],
};
// Jenis pengawasan (PAS-05 Bab II) + 5 langkah prosedur pengawasan (Bab III).
const JENIS_PENGAWASAN = ['Berkala', 'Insidentil', 'Berbasis Risiko', 'Terpadu'];
const LANGKAH_PENGAWASAN = [
  ['persiapan', 'Persiapan', 'langkah_persiapan', 'langkah_persiapan_tgl'],
  ['lapangan', 'Pelaksanaan lapangan', 'langkah_lapangan', 'langkah_lapangan_tgl'],
  ['pencatatan', 'Pencatatan & evaluasi', 'langkah_pencatatan', 'langkah_pencatatan_tgl'],
  ['pelaporan', 'Pelaporan & tindak lanjut', 'langkah_pelaporan', 'langkah_pelaporan_tgl'],
  ['monitoring', 'Monitoring & pembinaan lanjutan', 'langkah_monitoring', 'langkah_monitoring_tgl'],
];
// Checklist dokumen usulan pencabutan per alasan (PAS-05 Bab III.C.2.b).
// Kunci = teks alasan persis seperti di /api/ref/alasan-pencabutan; paket
// 'SYARAT_UMUM' dipakai bila pelanggaran terkait adalah tindak pidana baru.
const DOKUMEN_PENCABUTAN = {
  SYARAT_UMUM: ['SK Integrasi', 'Berita Acara Pemeriksaan (oleh Bapas pembimbing)', 'Surat Perintah Penahanan dan/atau Petikan Putusan', 'Resume Hasil Sidang TPP Bapas', 'Surat Pengantar Usulan Pencabutan', 'Surat Penghentian Pembimbingan'],
  'Tidak wajib lapor 3 kali berturut-turut': ['SK Integrasi', 'Litmas Pembimbingan', 'Rencana Program Pembimbingan', 'Kontrak Bimbingan', 'Surat Pemanggilan 1', 'Surat Pemanggilan 2', 'Surat Pemanggilan 3', 'Surat Pernyataan klien (tidak bersedia mengikuti program — kewajiban wajib lapor)', 'Laporan Hasil Kunjungan Rumah (Home Visit)', 'Resume Hasil Sidang TPP Bapas', 'Surat Pengantar Usulan Pencabutan', 'Surat Penghentian Pembimbingan', 'Laporan Ringkas Evaluasi Bimbingan'],
  'Tidak melaporkan perubahan alamat': ['SK Integrasi', 'Litmas Pembimbingan', 'Rencana Program Pembimbingan', 'Kontrak Bimbingan', 'Surat Pemanggilan 1', 'Surat Pemanggilan 2', 'Surat Pemanggilan 3', 'Surat Keterangan Pemerintah Setempat (klien sudah tidak berdomisili di alamat itu)', 'Laporan Hasil Kunjungan Rumah (Home Visit)', 'Resume Hasil Sidang TPP Bapas', 'Surat Pengantar Usulan Pencabutan', 'Surat Penghentian Pembimbingan', 'Laporan Ringkas Evaluasi Bimbingan'],
  'Menimbulkan keresahan di masyarakat': ['SK Integrasi', 'Litmas Pembimbingan', 'Rencana Program Pembimbingan', 'Kontrak Bimbingan', 'Surat Pemanggilan 1', 'Surat Pemanggilan 2', 'Surat Pemanggilan 3', 'Surat Keterangan Pemerintah Setempat / APH setempat (klien telah meresahkan masyarakat)', 'Laporan Hasil Kunjungan Rumah (Home Visit)', 'Resume Hasil Sidang TPP Bapas', 'Surat Pengantar Usulan Pencabutan', 'Surat Penghentian Pembimbingan', 'Laporan Ringkas Evaluasi Bimbingan'],
  'Tidak mengikuti/mematuhi program pembimbingan Bapas': ['SK Integrasi', 'Litmas Pembimbingan', 'Rencana Program Pembimbingan', 'Kontrak Bimbingan', 'Surat Pemanggilan 1', 'Surat Pemanggilan 2', 'Surat Pemanggilan 3', 'Surat Pernyataan klien (tidak bersedia mengikuti program)', 'Laporan Hasil Kunjungan Rumah (Home Visit)', 'Resume Hasil Sidang TPP Bapas', 'Surat Pengantar Usulan Pencabutan', 'Surat Penghentian Pembimbingan', 'Laporan Ringkas Evaluasi Bimbingan'],
  'Klien pelimpahan tidak hadir/tidak teregistrasi 30 hari sejak surat pelimpahan diterbitkan': ['SK Integrasi', 'Litmas Pembimbingan', 'Rencana Program Pembimbingan', 'Kontrak Bimbingan', 'Surat Pemanggilan 1', 'Surat Pemanggilan 2', 'Surat Pemanggilan 3', 'Surat Keterangan Pemerintah Setempat (klien sudah tidak berdomisili di alamat itu)', 'Laporan Hasil Kunjungan Rumah (Home Visit)', 'Resume Hasil Sidang TPP Bapas', 'Surat Pengantar Usulan Pencabutan', 'Surat Penghentian Pembimbingan', 'Laporan Ringkas Evaluasi Bimbingan'],
};
function dokumenPencabutanUntuk(alasan, jenisPelanggaran) {
  if (jenisPelanggaran && /tindak pidana baru/i.test(jenisPelanggaran)) return DOKUMEN_PENCABUTAN.SYARAT_UMUM;
  return DOKUMEN_PENCABUTAN[alasan] || DOKUMEN_PENCABUTAN['Tidak wajib lapor 3 kali berturut-turut'];
}
// Tambah n bulan KALENDER (dipakai wajib lapor BULANAN — keputusan Fayhsa
// 2 Des 2026: frekuensi wajib lapor baku di Jakbar adalah bulanan).
function tambahBulanKalender(tglISO, n) {
  const d = parseTglISO(tglISO);
  const jml = Number(n);
  if (!d || !Number.isFinite(jml)) return null;
  const hari = d.getDate();
  d.setMonth(d.getMonth() + Math.floor(jml));
  // Koreksi bila bulan tujuan lebih pendek (cth. 31 Jan + 1 bln -> 28 Feb).
  if (d.getDate() < hari) d.setDate(0);
  return fmtTgl(d);
}
// Tahap bimbingan klien (Standar Bimbingan 2016 §3b): AWAL 0–1/4, LANJUTAN
// 1/4–3/4, AKHIR 3/4–selesai masa bimbingan. Sumber tanggal: kedudukan Aktif
// (tgl_mulai/tgl_akhir) bila ada, fallback klien.tgl_mulai/tgl_akhir.
function hitungTahap(klienId) {
  const k = db.prepare('SELECT * FROM klien WHERE id=?').get(klienId);
  if (!k) return null;
  const ked = db.prepare("SELECT * FROM kedudukan_hukum WHERE klien_id IN (?, ?||\'.0\') AND status='Aktif' ORDER BY id DESC LIMIT 1").get(sid(klienId), sid(klienId));
  return hitungTahapDari(k, ked);
}
// Inti hitungTahap dari baris klien + kedudukan Aktif terakhirnya —
// satu definisi untuk pemakai satuan maupun massal v1.43.
function hitungTahapDari(k, ked) {
  const mulai = parseTglISO((ked && ked.tgl_mulai) || k.tgl_mulai);
  const akhir = parseTglISO((ked && ked.tgl_akhir) || k.tgl_akhir);
  if (!mulai || !akhir || akhir <= mulai) return { tahap: null, tgl_mulai: fmtTgl(mulai) || null, tgl_akhir: fmtTgl(akhir) || null, batas_seperempat: null, batas_tigaperempat: null, fraksi: null, kedudukan_id: ked ? ked.id : null };
  const totalMs = akhir.getTime() - mulai.getTime();
  const batas14 = new Date(mulai.getTime() + totalMs / 4);
  const batas34 = new Date(mulai.getTime() + (totalMs * 3) / 4);
  const kini = new Date(); kini.setHours(0, 0, 0, 0);
  const fraksi = Math.min(Math.max((kini.getTime() - mulai.getTime()) / totalMs, 0), 1);
  const tahap = kini < batas14 ? 'AWAL' : kini < batas34 ? 'LANJUTAN' : 'AKHIR';
  return { tahap, tgl_mulai: fmtTgl(mulai), tgl_akhir: fmtTgl(akhir), batas_seperempat: fmtTgl(batas14), batas_tigaperempat: fmtTgl(batas34), fraksi, kedudukan_id: ked ? ked.id : null };
}
function tahapBerikutnya(tahap) {
  return tahap === 'AWAL' ? 'LANJUTAN' : tahap === 'LANJUTAN' ? 'AKHIR' : null;
}
// v1.43 — hitungTahap untuk banyak klien sekaligus (Beranda/Agenda
// memindai semua klien aktif): kedudukan Aktif terakhir tiap klien
// diambil SATU query (urut id DESC, yang pertama per klien yang
// dipakai — sama persis pilihan hitungTahap satuan, termasuk tanpa
// saringan arsip), lalu inti hitungTahapDari yang sama. rows =
// baris klien ber-id/tgl_mulai/tgl_akhir (mis. baris partisi).
// Mengembalikan Map idKan(klien.id) -> hasil hitungTahapDari.
function hitungTahapMassal(rows) {
  const hasil = new Map();
  if (!rows || !rows.length) return hasil;
  const mau = new Set(rows.map(r => idKan(r.id)));
  const kedTerakhir = new Map();
  for (const kh of db.prepare("SELECT id, klien_id, tgl_mulai, tgl_akhir FROM kedudukan_hukum WHERE status='Aktif' ORDER BY id DESC").all()) {
    const kunci = idKan(kh.klien_id);
    if (mau.has(kunci) && !kedTerakhir.has(kunci)) kedTerakhir.set(kunci, kh);
  }
  for (const r of rows) hasil.set(idKan(r.id), hitungTahapDari(r, kedTerakhir.get(idKan(r.id)) || null));
  return hasil;
}
// v1.43 — himpunan transisi tahap yang sudah SELESAI
// (idKan(klien_id)|tahap_ke) untuk cek massal Beranda/Agenda,
// menggantikan satu query per klien aktif.
function transisiSelesaiSet() {
  const set = new Set();
  try {
    for (const r of db.prepare("SELECT klien_id, tahap_ke FROM transisi_tahap WHERE status='SELESAI'").all()) {
      set.add(`${idKan(r.klien_id)}|${r.tahap_ke}`);
    }
  } catch (e) { /* tabel belum ada di DB sangat lama */ }
  return set;
}
// v1.52 — SATU definisi wajib lapor berikutnya: tanggal turunan
// bulanan berjangkar tgl_mulai pertama mulai hari ini yang bulannya
// belum ada hasil/jadwal manual tercatat. Definisi lama (jadwal
// manual terakhir + 1 bulan) dihapus. Tanpa tgl_mulai tidak ada
// tanggal turunan — lengkapi tanggal mulai pembimbingan dulu.
function wajibLaporBerikutnya(klienId) {
  const k = db.prepare('SELECT id, nama, tgl_mulai, tgl_akhir FROM klien WHERE id=?').get(klienId);
  if (!k || !k.tgl_mulai) {
    return { tanggal: null, dasar: null, turunan: 1, ada_jadwal_sebelumnya: false,
      pesan: 'Tanggal mulai pembimbingan belum terisi — wajib lapor turunan berjangkar tanggal mulai, lengkapi dulu tanggal mulainya.' };
  }
  const hariIni = hariIniLocal();
  const sampai = tambahBulanKalender(hariIni, 24);
  const kandidat = tanggalTurunanWajlap(k, hariIni, sampai);
  const tercatat = new Set(db.prepare("SELECT strftime('%Y-%m', tanggal) bln FROM jadwal WHERE klien_id IN (?, ?||'.0') AND jenis='Wajib Lapor' AND status<>'Dibatalkan'")
    .all(sid(k.id), sid(k.id)).map(r => r.bln));
  const tanggal = kandidat.find(t => !tercatat.has(t.slice(0, 7))) || null;
  return { tanggal, dasar: String(k.tgl_mulai).slice(0, 10), turunan: 1, ada_jadwal_sebelumnya: tercatat.size > 0,
    pesan: tanggal ? null : 'Tidak ada wajib lapor turunan berikutnya dalam masa pembimbingan ini.' };
}
// ---------- Helpers v1.25 — Jadwal Wajib Lapor Turunan (rancangan §3) ----------
// Deret bulanan berjangkar klien.tgl_mulai, tiap bulan tanggal yang sama
// sampai tgl_akhir; tanggal 28–31 yang tidak ada di bulan tujuan dijepit
// ke hari terakhir bulan itu; jangkar ASLI dipakai tiap bulan (JANGAN
// dirantai: 31 Jan -> 28 Feb -> 31 Mar, bukan 28 Mar). Murni tampilan —
// TIDAK menulis baris jadwal ke DB.
function tanggalTurunanWajlap(klien, dari, sampai) {
  if (!klien || !klien.tgl_mulai) return [];
  const jangkar = String(klien.tgl_mulai).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(jangkar)) return [];
  const tglAkhir = klien.tgl_akhir ? String(klien.tgl_akhir).slice(0, 10) : null;
  const hasil = [];
  // Mulai dari bulan `dari` (minus 1 bulan pengaman) supaya jangkar
  // bertahun lalu tidak diulang dari awal.
  let n0 = 0;
  const blnDari = String(dari).slice(0, 7), blnJangkar = jangkar.slice(0, 7);
  if (blnDari > blnJangkar) {
    const [ty, tm] = blnDari.split('-').map(Number);
    const [jy, jm] = blnJangkar.split('-').map(Number);
    n0 = Math.max(0, (ty - jy) * 12 + (tm - jm) - 1);
  }
  for (let n = n0; n <= 1200; n++) {
    const tgl = tambahBulanKalender(jangkar, n);
    if (!tgl) break;
    if (tgl > sampai) break;
    if (tglAkhir && tgl > tglAkhir) break;
    if (tgl >= dari) hasil.push(tgl);
  }
  return hasil;
}
// Dedupe §3.2 per (klien, bulan): (a) jadwal Wajib Lapor manual pada
// bulan itu dengan status apa pun KECUALI 'Tidak Hadir'/'Dibatalkan'
// menutupi; (b) catatan_bimbingan pada bulan itu yang jadwal_id-nya
// menunjuk jadwal Wajib Lapor klien itu menutupi. 'Tidak Hadir' TIDAK
// menutupi (laporannya tidak terjadi — pengingat tetap hidup).
function wajlapDedupeSet(scope, tutupSemuaManual = false) {
  const manual = new Set(), viaCatatan = new Set();
  try {
    const syaratStatus = tutupSemuaManual ? "j.status<>'Dibatalkan'" : "j.status NOT IN ('Tidak Hadir','Dibatalkan')";
    const rows = db.prepare(`SELECT j.klien_id AS kid, strftime('%Y-%m', COALESCE(j.tanggal_wajib_lapor_turunan, j.tanggal)) AS bln FROM jadwal j JOIN klien k ON k.id=j.klien_id WHERE j.jenis='Wajib Lapor' AND ${syaratStatus} AND ${scope.where}`).all(...scope.params);
    for (const r of rows) manual.add(`${idKan(r.kid)}|${r.bln}`);
  } catch (e) { /* jadwal kosong/DB lama — dedupe kosong */ }
  try {
    const rows = db.prepare(`SELECT cb.klien_id AS kid, strftime('%Y-%m', cb.tanggal) AS bln FROM catatan_bimbingan cb JOIN jadwal j ON j.id=cb.jadwal_id JOIN klien k ON k.id=cb.klien_id WHERE j.jenis='Wajib Lapor' AND ${scope.where}`).all(...scope.params);
    for (const r of rows) viaCatatan.add(`${idKan(r.kid)}|${r.bln}`);
  } catch (e) { /* abaikan */ }
  return { manual, viaCatatan };
}
// SATU-SATUNYA sumber turunan Wajib Lapor (dipakai dashboard §3.4 +
// agenda butir 8 §3.3): klien AKTIF (definisi baru §1.3) DENGAN tgl_mulai.
function wajlapTurunanDalamRentang(scope, dari, sampai, barisAktif, tutupSemuaManual = false) {
  const dedupe = wajlapDedupeSet(scope, tutupSemuaManual);
  // v1.43 — pemanggil Beranda/Agenda menyerahkan baris aktif dari
  // partisi keaktifan scope yang sama (saringan tgl_mulai yang sama
  // persis diterapkan di sini), jadi predikat aktif tidak dipindai
  // ulang; tanpa barisAktif perilaku lama persis.
  const aktif = barisAktif
    ? barisAktif.filter(k => k.tgl_mulai !== null && k.tgl_mulai !== undefined && String(k.tgl_mulai).trim() !== '')
    : db.prepare(`SELECT k.id, k.nama, k.no_registrasi, k.no_register_lama, k.tgl_mulai, k.tgl_akhir, k.pk_id FROM klien k WHERE ${klienAktifSQL('k')} AND k.tgl_mulai IS NOT NULL AND TRIM(k.tgl_mulai)<>'' AND ${scope.where}`).all(...scope.params);
  const hasil = [];
  for (const k of aktif) {
    for (const tgl of tanggalTurunanWajlap(k, dari, sampai)) {
      const kunci = `${idKan(k.id)}|${tgl.slice(0, 7)}`;
      if (dedupe.manual.has(kunci) || dedupe.viaCatatan.has(kunci)) continue;
      hasil.push({ id: null, turunan: 1, jenis: 'Wajib Lapor', tanggal: tgl, tanggal_turunan: tgl, klien_id: k.id, klien_nama: k.nama, pk_id: k.pk_id ?? null, tgl_mulai: String(k.tgl_mulai).slice(0, 10), keterangan: `Jadwal turunan — berjangkar tgl mulai ${fmtTglID(String(k.tgl_mulai).slice(0, 10))}`, status: 'Terjadwal' });
    }
  }
  return hasil;
}

// Turunan wajib lapor satu klien untuk Profil 360: sama persis
// dengan daftar Jadwal Pembimbingan (manual bulan itu menutupi
// turunan, termasuk hasil Tidak Hadir yang tertaut tanggal turunan).
function wajlapTurunanKlien(k, dari, sampai) {
  if (!k || !k.tgl_mulai) return [];
  const tercatat = new Set(db.prepare("SELECT strftime('%Y-%m', COALESCE(tanggal_wajib_lapor_turunan, tanggal)) bln FROM jadwal WHERE klien_id IN (?, ?||'.0') AND jenis='Wajib Lapor' AND status<>'Dibatalkan'")
    .all(sid(k.id), sid(k.id)).map(r => r.bln));
  const viaCatatan = new Set();
  try {
    for (const r of db.prepare(`SELECT strftime('%Y-%m', cb.tanggal) bln FROM catatan_bimbingan cb JOIN jadwal j ON j.id=cb.jadwal_id WHERE cb.klien_id IN (?, ?||'.0') AND j.jenis='Wajib Lapor'`)
      .all(sid(k.id), sid(k.id))) viaCatatan.add(r.bln);
  } catch (e) { /* abaikan */ }
  return tanggalTurunanWajlap(k, dari, sampai)
    .filter(tgl => !tercatat.has(tgl.slice(0, 7)) && !viaCatatan.has(tgl.slice(0, 7)))
    .map(tgl => ({ id: null, turunan: 1, jenis: 'Wajib Lapor', tanggal: tgl, tanggal_turunan: tgl, klien_id: k.id, klien_nama: k.nama, pk_id: k.pk_id ?? null, tgl_mulai: String(k.tgl_mulai).slice(0, 10), keterangan: `Jadwal turunan — berjangkar tgl mulai ${fmtTglID(String(k.tgl_mulai).slice(0, 10))}`, status: 'Terjadwal' }));
}

function seedUsers() {
  const count = db.prepare('SELECT COUNT(*) c FROM users').get().c;
  if (count > 0) return;
  // v1.46 — Bapas baru (config instansi + seed_contoh:false):
  // database mulai kosong + referensi umum saja. Hanya akun Admin TU
  // pertama yang dibuat (wajib ganti password, lalu Admin TU membuat
  // akun pegawai + mengisi NIP lewat Manajemen User); wilayah sudah
  // di-seed dari config. Tanpa config perilaku lama persis.
  if (!INSTANSI.seed_contoh) {
    db.prepare('INSERT INTO users (username,password_hash,nama,peran,seksi,must_change_password) VALUES (?,?,?,?,?,?)')
      .run('admin', bcrypt.hashSync('admin123', 10), 'Administrator TU', 'ADMIN_TU', 'UMUM', 1);
    const umum = fs.readFileSync(path.join(__dirname, 'db', 'seed.sql'), 'utf8')
      .split(/;\s*\n/)
      .filter(stmt => /INSERT OR IGNORE INTO (tindak_pidana|jenis_program|jenis_litmas)\b/.test(stmt))
      .join(';\n');
    if (umum.trim()) db.exec(umum + ';');
    console.log('Seed Bapas baru dibuat (tanpa data contoh). Akun Admin TU pertama: admin/admin123 (wajib ganti password saat login pertama).');
    return;
  }
  const users = [
    // username, password, nama, peran, seksi, must_change
    ['admin', 'admin123', 'Administrator TU', 'ADMIN_TU', 'UMUM', 1],
    ['kepala', 'kepala123', 'Kepala Bapas (CONTOH)', 'KEPALA', 'UMUM', 1],
    ['kasi_bkd', 'kasi123', 'Kasi Bimbingan Klien Dewasa (CONTOH)', 'KASI', 'BKD', 1],
    ['kasubsi_reg', 'reg123', 'Kasubsi Registrasi Dewasa (CONTOH)', 'KASUBSI_REGISTRASI', 'BKD', 1],
    ['fayhsa', 'fayhsa123', 'Fayhsa', 'PK', 'BKD', 1],
    ['pk_anak', 'pk123', 'PK Anak (CONTOH)', 'PK', 'BKA', 1],
  ];
  const ins = db.prepare('INSERT INTO users (username,password_hash,nama,peran,seksi,must_change_password) VALUES (?,?,?,?,?,?)');
  for (const [u, p, n, r, s, m] of users) ins.run(u, bcrypt.hashSync(p, 10), n, r, s, m);
  db.exec(fs.readFileSync(path.join(__dirname, 'db', 'seed.sql'), 'utf8'));
  console.log('Seed awal dibuat. Akun: admin/admin123, kepala/kepala123, fayhsa/fayhsa123 (wajib ganti password saat login pertama).');
}
seedUsers();

// ---------- Helpers ----------
const PERAN_LABEL = { KEPALA: 'Kepala Bapas', KASI: 'Kasi Bimbingan Klien', KASUBSI_REGISTRASI: 'Kasubsi Registrasi', KASUBSI_BIMKEMAS: 'Kasubsi Bimbingan Klien', KASUBSI_BIMKER: 'Kasubsi Bimbingan Kerja', PK: 'Pembimbing Kemasyarakatan', ADMIN_TU: 'Admin TU' };
function pub(u) { return u ? { id: u.id, username: u.username, nip: u.nip || null, nama: u.nama, peran: u.peran, peran_label: PERAN_LABEL[u.peran], seksi: u.seksi, jabatan_fungsional: u.jabatan_fungsional || null, jabatan_fungsional_label: JABATAN_LABEL[u.jabatan_fungsional] || null, pangkat_golongan: u.pangkat_golongan || null, jabatan: u.jabatan || null, bagian: u.bagian || null, no_telp: u.no_telp || null, email_google: u.email_google || null, must_change_password: !!u.must_change_password } : null; }
function logAkt(klienId, userId, aksi, detail) {
  db.prepare('INSERT INTO aktivitas (klien_id,user_id,aksi,detail) VALUES (?,?,?,?)').run(sid(klienId), sid(userId), aksi, detail || '');
}
function requireAuth(req, res, next) {
  if (!req.session.userId) return res.status(401).json({ error: 'Belum login' });
  const u = db.prepare('SELECT * FROM users WHERE id=? AND aktif=1').get(req.session.userId);
  if (!u) return res.status(401).json({ error: 'Sesi tidak valid' });
  req.user = u;
  // v1.47 — wajib ganti password ditegakkan server: sebelum diganti,
  // hanya ganti password/logout/me yang boleh dipakai.
  if (u.must_change_password
    && !['/api/change-password', '/api/logout', '/api/me'].includes(req.path)) {
    return res.status(403).json({ error: 'Anda wajib mengganti password terlebih dahulu sebelum memakai aplikasi', must_change_password: true });
  }
  next();
}
function requireRoles(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.peran)) return res.status(403).json({ error: 'Peran Anda tidak berhak melakukan ini' });
    next();
  };
}
// PK hanya boleh akses klien yang pk_id-nya dia; Kasi/Kasubsi hanya seksi yang sama (BKD=Dewasa, BKA=Anak); Kepala & Admin TU semua.
// Ketahanan tipe kolom (v1.20.1): DB snapshot hasil ekspor memakai TEXT
// untuk klien.pk_id, sedangkan DB live (schema.sql) memakai INTEGER.
// Parameter STRING cocok di keduanya (afinitas INTEGER mengubah '5'→5;
// kolom TEXT membandingkan '5'='5'), sedangkan parameter angka TIDAK
// cocok di kolom TEXT (teruji: 0 baris). Karena itu user.id di-string-kan.
// v1.20.5 tambahan — residivis, dua penanda terpisah (keputusan Fayhsa
// 10 Des 2026 19:18 WIB): (a) penanda lama klien.residivis='1' (data impor);
// (b) status ganda turunan: klien punya kedudukan_hukum 'Aktif' DAN 'Selesai'
// (pernah berakhir lalu aktif lagi). Keduanya dihitung & ditampilkan terpisah,
// TIDAK digabung dan TIDAK saling menimpa; irisan keduanya = 6 di snapshot.
// Perbandingan kh.klien_id=k.id antar-kolom (bukan param terikat) cocok di
// snapshot (klien_id TEXT) maupun live (INTEGER) — teruji: 48 klien.
const RESIDIVIS_GANDA_SQL = `EXISTS (SELECT 1 FROM kedudukan_hukum kh WHERE kh.klien_id IN (CAST(k.id AS TEXT), CAST(k.id AS TEXT)||\'.0\') AND kh.status='Aktif' AND kh.arsip_pada IS NULL) AND EXISTS (SELECT 1 FROM kedudukan_hukum kh WHERE kh.klien_id IN (CAST(k.id AS TEXT), CAST(k.id AS TEXT)||\'.0\') AND kh.status='Selesai' AND kh.arsip_pada IS NULL)`;
function klienScope(user) {
  // v1.34 — klien terarsip (salah input, khusus ADMIN_TU) tidak tampil
  // di daftar/pencarian/dashboard/laporan/caseload mana pun yang
  // memakai scope ini. Melihat & memulihkan hanya lewat menu Arsip.
  if (user.peran === 'PK') return { where: 'k.pk_id = ? AND k.arsip_pada IS NULL', params: [String(user.id)] };
  if (user.peran === 'KASI' || user.peran.startsWith('KASUBSI')) {
    const kat = user.seksi === 'BKA' ? 'Anak' : 'Dewasa';
    return { where: 'k.kategori = ? AND k.arsip_pada IS NULL', params: [kat] };
  }
  return { where: 'k.arsip_pada IS NULL', params: [] };
}
function getKlienFor(user, id) {
  const k = db.prepare('SELECT * FROM klien WHERE id=?').get(id);
  if (!k) return null;
  // v1.34 — klien terarsip hanya bisa dibuka ADMIN_TU (Profil 360
  // menampilkan penanda terarsip + tombol Pulihkan); peran lain 404.
  if (k.arsip_pada && user.peran !== 'ADMIN_TU') return null;
  const s = klienScope(user);
  // v1.23-F4 (keputusan Fayhsa 11 Des 2026 11:38 WIB): PK yang ditunjuk di
  // Litmas BOLEH buka detail klien (detail/Profil 360/PUT/agenda) tanpa
  // menunggu klien ditunjuk ke PK itu. Perubahan penunjukan PK klien
  // dilakukan lewat registrasi klien. Pola id 'X.0' (v1.22-F1):
  // idMatchSQL cocokkan dua ejaan lewat IN di sisi nilai — JANGAN CAST
  // di sisi kolom (membunuh index idx_litmas_klien). PK yang tidak
  // ditunjuk di Litmas maupun di klien tetap 'forbidden'.
  if (user.peran === 'PK') {
    if (String(k.pk_id) === String(user.id)) return k;
    const viaLitmas = db.prepare(`SELECT 1 AS ada FROM litmas l WHERE ${idMatchSQL('l.klien_id', '?')} AND ${idMatchSQL('l.pk_id', '?')} AND l.arsip_pada IS NULL LIMIT 1`).get(String(k.id), String(k.id), String(user.id), String(user.id));
    if (viaLitmas) return k;
    // v1.29 — PK yang ditunjuk di Pendampingan juga boleh membuka
    // Profil 360 anak itu (pola via Litmas di atas).
    const viaPendampingan = db.prepare(`SELECT 1 AS ada FROM pendampingan pd WHERE ${idMatchSQL('pd.klien_id', '?')} AND ${idMatchSQL('pd.pk_id', '?')} AND pd.arsip_pada IS NULL LIMIT 1`).get(String(k.id), String(k.id), String(user.id), String(user.id));
    if (viaPendampingan) return k;
    return 'forbidden';
  }
  if ((user.peran === 'KASI' || user.peran.startsWith('KASUBSI')) && k.kategori !== (user.seksi === 'BKA' ? 'Anak' : 'Dewasa')) return 'forbidden';
  return k;
}
// v1.34 — klien terarsip: Profil 360 non-Admin tetap 404 (getKlienFor
// di atas), tetapi handler tulis Registrasi (assign/ubah assign/
// penunjukan tugas) menjawab 409 berpesan jelas supaya petugas tahu
// kliennya terarsip, bukan "tidak ditemukan". Hanya untuk pengguna
// yang memang dalam scope klien itu (seksi/caseload sama) — di luar
// scope tetap 404/403 seperti biasa, keberadaan data tidak dibuka.
function klienDalamScopeTanpaArsip(user, k) {
  if (user.peran === 'PK') {
    if (String(k.pk_id) === String(user.id)) return true;
    const viaLitmas = db.prepare(`SELECT 1 AS ada FROM litmas l WHERE ${idMatchSQL('l.klien_id', '?')} AND ${idMatchSQL('l.pk_id', '?')} AND l.arsip_pada IS NULL LIMIT 1`).get(String(k.id), String(k.id), String(user.id), String(user.id));
    if (viaLitmas) return true;
    const viaPendampingan = db.prepare(`SELECT 1 AS ada FROM pendampingan pd WHERE ${idMatchSQL('pd.klien_id', '?')} AND ${idMatchSQL('pd.pk_id', '?')} AND pd.arsip_pada IS NULL LIMIT 1`).get(String(k.id), String(k.id), String(user.id), String(user.id));
    return !!viaPendampingan;
  }
  if (user.peran === 'KASI' || user.peran.startsWith('KASUBSI')) {
    return k.kategori === (user.seksi === 'BKA' ? 'Anak' : 'Dewasa');
  }
  return true;
}
function tolakKlienTerarsip(req, res, klienId, konteks) {
  if (klienId === null || klienId === undefined || klienId === '') return false;
  const k = db.prepare('SELECT * FROM klien WHERE id=?').get(klienId);
  if (!k || !k.arsip_pada) return false;
  if (!klienDalamScopeTanpaArsip(req.user, k)) return false;
  res.status(409).json({ error: `Klien ini terarsip — pulihkan dulu dari menu Arsip sebelum ${konteks}.` });
  return true;
}
// v1.34 — gerbang arsip jalur tulis yang query langsung (tidak lewat
// getKlienFor/alurUntukUser): data terarsip tidak bisa diubah sebelum
// dipulihkan dan non-Admin TU tidak melihatnya (404 seperti tidak
// ditemukan). Admin TU tetap bisa di jalur yang memang mengizinkannya
// (mis. bukti alur); handler yang sudah menjawab 409 untuk semua peran
// (assign/tugas/penjamin/jadwal baru/dll.) tidak berubah.
function barisTerarsip(tabel, id) {
  if (id === null || id === undefined || id === '') return false;
  const r = db.prepare(`SELECT arsip_pada FROM ${tabel} WHERE id=?`).get(id);
  return !!(r && r.arsip_pada);
}
function alurTerarsip(a) {
  return !!a && (barisTerarsip('klien', a.klien_id)
    || barisTerarsip('kedudukan_hukum', a.kedudukan_id)
    || barisTerarsip('litmas', a.litmas_id));
}
function litmasAtauKlienTerarsip(l) {
  return !!l && (!!l.arsip_pada || barisTerarsip('klien', l.klien_id));
}
function sidangPesertaTerarsip(sidangId) {
  const r = db.prepare(`SELECT 1 AS ada FROM sidang_klien sk
    LEFT JOIN klien k ON k.id=CAST(sk.klien_id AS INTEGER)
    LEFT JOIN litmas l ON l.id=CAST(sk.litmas_id AS INTEGER)
    WHERE sk.sidang_id IN (?, ?||'.0') AND (k.arsip_pada IS NOT NULL OR l.arsip_pada IS NOT NULL) LIMIT 1`)
    .get(sid(sidangId), sid(sidangId));
  return !!r;
}
function finalisasiTerarsip(finalisasiId) {
  if (finalisasiId === null || finalisasiId === undefined || String(finalisasiId).trim() === '') return false;
  const f = db.prepare('SELECT litmas_id FROM finalisasi_laporan WHERE id=?').get(Number(finalisasiId));
  if (!f || !f.litmas_id) return false;
  const l = db.prepare('SELECT * FROM litmas WHERE id=?').get(f.litmas_id);
  return litmasAtauKlienTerarsip(l);
}
// v1.23-F4 — cakupan klien yang BOLEH DIAKSES satu pengguna (baca):
// caseload (k.pk_id) DITAMBAH klien yang PK-nya ditunjuk lewat Litmas.
// Dipakai endpoint saran-nama. Daftar Klien (/api/klien) SENGAJA tetap
// memakai klienScope (caseload saja) — keputusan di rancangan-v123.md.
function klienAksesScope(user) {
  // v1.29 — klien yang PK-nya ditunjuk lewat Pendampingan ikut
  // cakupan akses PK itu (pola via Litmas).
  if (user.peran === 'PK') return { where: `((k.pk_id = ? OR EXISTS (SELECT 1 FROM litmas l WHERE ${idMatchSQL('l.klien_id', 'k.id')} AND ${idMatchSQL('l.pk_id', '?')} AND l.arsip_pada IS NULL) OR EXISTS (SELECT 1 FROM pendampingan pd WHERE ${idMatchSQL('pd.klien_id', 'k.id')} AND ${idMatchSQL('pd.pk_id', '?')} AND pd.arsip_pada IS NULL)) AND k.arsip_pada IS NULL)`, params: [String(user.id), String(user.id), String(user.id), String(user.id), String(user.id)] };
  return klienScope(user);
}
// ---------- Helpers v1.22 — Dua Alur: Litmas vs Klien Aktif ----------
// SATU definisi aktif + SATU aturan tahap turunan, dipakai dashboard +
// peta + daftar + laporan + Profil 360 supaya tidak ada empat definisi
// yang bisa berbeda (rancangan §2.1, §2.5, §4.3).
// Program pasca-ajudikasi = isi tabel jenis_litmas (PASCA_AJUDIKASI) +
// program pasca-putusan yang tidak punya baris jenis_litmas (PENGAWASAN,
// KERJA_SOSIAL, AFTER_CARE). Catatan selaras §2.5: PEMBINAAN_AWAL tetap
// PASCA (tahapDariJenis + jenis_litmas) — daftar §2.5 yang menyebutnya
// PRA bertentangan dengan angka acuan §2.2 (22 kedudukan PEMBINAAN_AWAL
// Aktif terhitung PASCA: aktif 2.603 → 2.589); angka §2.2 yang dipakai.
// Klausul "tanpa Litmas berjalan" di cabang PASCA lama (§2.5) TIDAK
// diterapkan: kedudukan_hukum tidak punya litmas_id, jadi tidak bisa
// dinilai per-episode; menerapkannya per-klien akan menurunkan episode
// pasca yang sah milik klien residivis yang kebetulan punya Litmas baru.
const PROGRAM_PASCA_V122 = ['PB', 'CB', 'CMB', 'ASIMILASI', 'ASIMILASI_PIHAK3', 'ASIMILASI_NON_PIHAK3', 'CUTI_KELUARGA', 'CMK', 'PEMBINAAN_LPKA', 'PEMBINAAN_AWAL', 'MUTASI', 'PELAYANAN_RUTAN', 'SAKSI_KORBAN', 'ANTAR_BAPAS', 'ASESMEN', 'GRASI', 'PERUBAHAN_PIDANA', 'PENGAWASAN', 'KERJA_SOSIAL', 'AFTER_CARE'];
const PROGRAM_AJUDIKASI_V122 = ['SIDANG', 'PERADILAN_DEWASA', 'DIVERSI_PENGADILAN'];
const PROGRAM_PASCA_SET = new Set(PROGRAM_PASCA_V122);
const PROGRAM_AJUDIKASI_SET = new Set(PROGRAM_AJUDIKASI_V122);
const sqlInList = (arr) => arr.map(v => `'${v}'`).join(',');
// Tahap turunan SATU kedudukan (SQL CASE) — kh = alias tabel kedudukan_hukum.
// Urutan §2.5: PASCA bila ada registrasi B1 SELESAI berdasar hukum tertaut
// ke episode ini ATAU program pasca-putusan; AJUDIKASI bila ada keputusan
// sidang untuk klien itu ATAU program SIDANG/PERADILAN; selain itu PRA.
// v1.22 — uji "tahap turunan PASCA" saja (tanpa cabang sidang — sidang
// tidak pernah menghasilkan PASCA). Dipakai klienAktifSQL,
// klienPernahDibimbingSQL, dan WHEN pertama tahapTurunanSQL: satu definisi.
function pascaTurunanSQL(kh) {
  return `(EXISTS (SELECT 1 FROM registrasi r WHERE r.kedudukan_id=${kh}.id AND r.tahap='SELESAI' AND r.dasar_hukum_nomor IS NOT NULL AND TRIM(r.dasar_hukum_nomor)<>'') OR ${kh}.program IN (${sqlInList(PROGRAM_PASCA_V122)}))`;
}
// v1.28 — program yang melahirkan pembimbingan (aturan Fayhsa
// 12 Des 2026 04:15 WIB): pembimbingan klien hanya dari Litmas Diversi,
// PB, CB, CMB — SEMENTARA. Daftar ini SATU-SATUNYA tempat aturan hidup;
// ubah di sini bila Fayhsa nanti menambah jenis (mis. Asimilasi).
const PROGRAM_PEMBIMBINGAN_V128 = ['PB', 'CB', 'CMB', 'DIVERSI'];
const PROGRAM_PEMBIMBINGAN_SET = new Set(PROGRAM_PEMBIMBINGAN_V128);
// v1.28 — episode pembimbingan: kedudukan berprogram PB/CB/CMB, ATAU
// DIVERSI yang tertaut registrasi B1 SELESAI berdasar hukum (Bimbingan
// Klien Diversi — 0 kasus di data lama, kaki alur ke depan).
// MENGGANTIKAN pascaTurunanSQL di jalur keaktifan SAJA — tahap turunan
// kedudukan (tahapTurunanSQL/tahapKedudukan) TIDAK berubah: kedudukan
// ASIMILASI tetap PASCA_AJUDIKASI sebagai tahap, hanya tidak lagi
// membuat kliennya Aktif. Gerbang noreg v1.25 tetap (Opsi A).
function episodePembimbinganSQL(kh) {
  // Turunan dari daftar tunggal: semua program daftar selain DIVERSI
  // langsung episode; DIVERSI hanya dengan B1 (di atas).
  // v1.34 — kedudukan Litmas (jenis 'Litmas …', mis. Litmas PB hasil
  // assign wizard Pasca-Ajudikasi / ubah assign) BUKAN episode
  // pembimbingan: Litmas PB adalah penelitian untuk usulan PB, bukan
  // pembimbingan PB yang sudah berjalan. Data lama tidak punya
  // kedudukan berjenis 'Litmas …' (jenis lama kasar: Pembimbingan/
  // Diversi/Pengawasan), jadi angka dashboard tidak berubah.
  const tanpaB1 = PROGRAM_PEMBIMBINGAN_V128.filter(x => x !== 'DIVERSI');
  const diversi = PROGRAM_PEMBIMBINGAN_SET.has('DIVERSI')
    ? ` OR (${kh}.program='DIVERSI' AND EXISTS (SELECT 1 FROM registrasi r WHERE r.kedudukan_id=${kh}.id AND r.tahap='SELESAI' AND r.dasar_hukum_nomor IS NOT NULL AND TRIM(r.dasar_hukum_nomor)<>''))` : '';
  // v1.34 — kedudukan terarsip (assign salah input) bukan episode.
  return `(${kh}.arsip_pada IS NULL AND COALESCE(${kh}.jenis,'') NOT LIKE 'Litmas%' AND (${kh}.program IN (${sqlInList(tanpaB1)})${diversi}))`;
}
// Cermin JS episodePembimbinganSQL (dipakai kedudukanAktifBaru).
function episodePembimbingan(kh) {
  if (!kh) return false;
  if (kh.arsip_pada) return false; // v1.34: assign terarsip ≠ episode
  if (String(kh.jenis || '').startsWith('Litmas')) return false; // v1.34: Litmas ≠ pembimbingan
  const prog = String(kh.program || '').toUpperCase();
  if (PROGRAM_PEMBIMBINGAN_SET.has(prog) && prog !== 'DIVERSI') return true;
  if (prog === 'DIVERSI' && PROGRAM_PEMBIMBINGAN_SET.has('DIVERSI') && kh.id != null) {
    try {
      const b1 = db.prepare(`SELECT 1 AS ada FROM registrasi WHERE kedudukan_id=? AND tahap='SELESAI' AND dasar_hukum_nomor IS NOT NULL AND TRIM(dasar_hukum_nomor)<>'' LIMIT 1`).get(kh.id);
      return !!b1;
    } catch (e) { return false; }
  }
  return false;
}
// v1.22-F1 — ketahanan id terhadap kolom TEXT warisan ('X.0').
// node:sqlite mengikat angka JS (REAL 2.0) ke kolom ber-afinitas TEXT
// sebagai '2.0' (teruji :memory:); predikat CAST-teks eksak lalu tidak
// cocok dan baris baru hilang dari daftar/hitungan. Dua lapis pertahanan:
// (1) TULIS: sid() — ikat semua *_id sebagai STRING di INSERT/UPDATE
// (idempotent: afinitas INTEGER mengubah '2'->2, TEXT menyimpan '2');
// (2) BACA: idMatchSQL/idMatchStoredSQL — cocokkan DUA ejaan ('2' dan
// '2.0') lewat IN; teruji EXPLAIN QUERY PLAN tetap memakai index
// (SEARCH ... USING INDEX idx_kedudukan_klien / idx_litmas_klien,
// tanpa full scan) dan waktu respons tidak berubah. JANGAN pakai
// CAST(kolom ...) di sisi kolom — itu mematikan index; JANGAN pakai
// OR dua sisi dengan cabang perbandingan kolom langsung (pelajaran
// CATATAN-PENGUJIAN §4.1: OR itu pun membunuh index).
function sid(v) { return v === null || v === undefined || v === '' ? null : String(v); }
// Ejaan kanonik satu id tersimpan ('2.0'->'2', '2'->'2', null->null).
function idKan(v) { if (v === null || v === undefined || v === '') return null; const n = Number(v); return Number.isFinite(n) ? String(Math.trunc(n)) : String(v); }
// Cocokkan kolom *_id dengan id luar (k.id INTEGER atau param): dua ejaan.
function idMatchSQL(col, expr) { return `(${col} IN (CAST(${expr} AS TEXT), CAST(${expr} AS TEXT)||\'.0\'))`; }
// Cocokkan kolom *_id dengan id TERSIMPAN (kh.klien_id dsb. yang sendiri
// bisa '2.0'): normalkan dulu ke kanonik lewat CAST(... AS INTEGER).
function idMatchStoredSQL(col, expr) { const n = `CAST(CAST(${expr} AS INTEGER) AS TEXT)`; return `(${col} IN (${n}, ${n}||\'.0\'))`; }
// Padanan klien tanpa CAST pada kolom (CAST pada kolom mematikan index
// idx_kedudukan_klien — sumber lambatnya dashboard/peta di data besar):
// cocok bila tipe sama (live INTEGER) ATAU bila kolom TEXT dan id
// di-string-kan (snapshot). Kedua sisi OR bisa memakai index.
function klienMatchSQL(kh, k) {
  // SATU predikat saja — JANGAN OR dua sisi. OR (`kh.klien_id=k.id OR
  // kh.klien_id=CAST(k.id AS TEXT)`) membuat SQLite tidak bisa memakai
  // idx_kedudukan_klien (aturan optimasi OR: semua cabang harus bisa
  // memakai index; cabang pertama gagal karena afinitas TEXT vs
  // INTEGER) sehingga tiap COUNT memindai penuh 9.959 baris kedudukan
  // per klien — dashboard 10,8 dtk, peta 41,5 dtk (diukur 11 Des 2026).
  // CAST hanya di sisi kanan (nilai) membuat index tetap terpakai di
  // kedua bentuk penyimpanan: TEXT (snapshot) maupun INTEGER (live) —
  // diverifikasi EXPLAIN QUERY PLAN (SEARCH ... USING INDEX
  // idx_kedudukan_klien) + uji hitung di kedua bentuk.
  // v1.22-F1: IN dua ejaan ('2' dan '2.0') agar baris yang telanjur
  // tersimpan 'X.0' tetap cocok; EXPLAIN tetap SEARCH USING INDEX
  // idx_kedudukan_klien (teruji 11 Des 2026, salinan snapshot).
  return idMatchSQL(kh + '.klien_id', k + '.id');
}
function tahapTurunanSQL(kh) {
  return `(CASE WHEN ${pascaTurunanSQL(kh)} THEN 'PASCA_AJUDIKASI' WHEN ${kh}.program IN (${sqlInList(PROGRAM_AJUDIKASI_V122)}) OR EXISTS (SELECT 1 FROM sidang_klien sk WHERE ${idMatchStoredSQL('sk.klien_id', kh + '.klien_id')} AND sk.keputusan IN ('Disetujui','Ditolak','Perlu Perbaikan')) THEN 'AJUDIKASI' ELSE 'PRA_AJUDIKASI' END)`;
}
// Definisi aktif baru (§2.1): k = alias tabel klien. Ada kedudukan Aktif
// tahap turunan PASCA_AJUDIKASI, tgl_akhir belum lewat (Q7: aturan turunan,
// status baris TIDAK ditulis ulang), dan klien belum diakhiri
// (klien.status <> 'Selesai'). Syarat 4 (§2.1: dasar hukum registrasi B1)
// HANYA untuk registrasi baru — data lama grandfather, TIDAK di sini;
// penghitung terpisah klienAktifTerverifikasiSQL mengukurnya.
// v1.24 — KEPUTUSAN GERBANG (keputusan Fayhsa 11 Des 2026 12:37 WIB: status
// HANYA Aktif/Berakhir, berubah otomatis): gerbang k.status<>'Selesai'
// DIPERTAHANKAN, bukan dihapus. Alasan: (1) pengakhiran adalah keputusan
// pejabat berwenang yang dicatat sebagai stored 'Selesai' — gerbang
// memastikan keputusan itu dihormati walau baris kedudukan telanjur
// masih 'Aktif' (data impor / tutupKedudukanAktif yang dilewati karena
// try/catch); (2) gerbang hanya SATU ARAH — ia hanya bisa mengubah
// aktif→berakhir, tidak pernah sebaliknya, jadi tidak bisa membuat
// klien berakhir tampak aktif; (3) audit v1.24 (snapshot + terintegrasi):
// 0 klien stored 'Selesai' dengan kedudukan Aktif PASCA masih terbuka,
// jadi gerbang hari ini tidak mengubah satu pun angka — ia murni
// pengaman kasus ujung. Bila kelak Fayhsa meminta derivasi murni tanpa
// gerbang, hapus fragmen ini di klienAktifSQL + klienAktifTerverifikasiSQL
// + kedudukanAktifBaru + tambahKeaktifan (keempatnya harus berubah bersama).
// v1.25 — "terdaftar pembimbingan" (rancangan §1.3): klien terdaftar
// bila (i) no_register_lama-nya berkode layanan pembimbingan
// (PB/CB/CMB/ASS/PIB/PINDAH — kode = sebelum titik pertama, tanpa
// memperhatikan huruf besar/kecil; DIVERSI/Div/Latker/12TH/AKOT adalah
// layanan Litmas, BUKAN pembimbingan) ATAU (ii) ada registrasi B1
// SELESAI dengan dasar_hukum_nomor terisi. Cabang (ii) penjaga ke depan
// (registrasi 2027 pertama); di data lama dampaknya nol (registrasi
// 0 baris). Tanpa cabang ini klien 2027 pertama yang diregistrasi
// lewat B1 (tanpa noreg lama impor) akan salah tampil "Belum aktif".
const KODE_NOREG_PEMBIMBINGAN = ['PB', 'CB', 'CMB', 'ASS', 'PIB', 'PINDAH'];
function kodeNoregLamaSQL(k) {
  return `(CASE WHEN INSTR(TRIM(${k}.no_register_lama),'.')>0 THEN UPPER(TRIM(SUBSTR(TRIM(${k}.no_register_lama),1,INSTR(TRIM(${k}.no_register_lama),'.')-1))) ELSE UPPER(TRIM(COALESCE(${k}.no_register_lama,''))) END)`;
}
function terdaftarPembimbinganSQL(k) {
  // v1.28 §3.2 — cabang B1 dipersempit: registrasi B1 SELESAI berdasar
  // hukum hanya membuat klien terdaftar bila tertaut kedudukan
  // berprogram PB/CB/CMB/DIVERSI (SK Asimilasi tidak melahirkan
  // pembimbingan). B1 tanpa tautan kedudukan = belum lengkap.
  return `((${k}.no_register_lama IS NOT NULL AND TRIM(${k}.no_register_lama)<>'') AND ${kodeNoregLamaSQL(k)} IN (${sqlInList(KODE_NOREG_PEMBIMBINGAN)}) OR EXISTS (SELECT 1 FROM registrasi r JOIN kedudukan_hukum khb ON khb.id=r.kedudukan_id WHERE ${idMatchSQL('r.klien_id', k + '.id')} AND r.tahap='SELESAI' AND r.dasar_hukum_nomor IS NOT NULL AND TRIM(r.dasar_hukum_nomor)<>'' AND khb.program IN (${sqlInList(PROGRAM_PEMBIMBINGAN_V128)}) AND khb.arsip_pada IS NULL))`;
}
// v1.25 — Bebas Murni (§8.2–§8.3, DIPUTUSKAN Fayhsa 21:25 WIB:
// DILIPAT ke Berakhir, BUKAN status keempat). Definisi FINAL Fayhsa:
// klien Litmas-saja (tidak terdaftar) DAN ada Litmas Selesai DAN max
// tgl_ekspirasi di SEMUA baris Litmas-nya < hari ini. Tanpa data
// ekspirasi -> Belum Aktif, bukan bebas murni. Setara V9 (Masuk
// didahulukan — terverifikasi eksplisit di skrip tes: keduanya 1.438).
// tgl_ekspirasi hanya ada di litmas.legacy_json — dibaca via
// json_extract, tanpa migrasi kolom. SATU agregasi per klien (bukan
// EXISTS + status): perencana SQLite memilih idx_litmas_status bila
// predikat status ditulis di WHERE subkueri EXISTS, sehingga tiap
// klien memindai SEMUA baris Selesai (terukur: hitungan menit);
// agregasi MAX di atas rentang idx_litmas_klien hanya 0,06 dtk
// (teruji 11 Des 2026). Angka V9 dikunci skrip tes (Masuk 563 /
// Bebas Murni 1.438 / pending-ekspirasi 574 / pending-tanpa-data
// 1.815 / tanpa-Litmas 1).
// REVISI v1.28 (koreksi Fayhsa 12 Des 2026 14:23 + 14:37 + 14:40 WIB):
// gerbangnya bukan lagi "tidak terdaftar", melainkan "belum pernah
// di-assign layanan pembimbingan" (klienPernahDibimbingSQL di bawah)
// DAN kliennya jalur Litmas reintegrasi (klienJalurPembimbinganSQL) —
// klien berriwayat hanya Asimilasi/Pengawasan/Mutasi yang ekspirasi
// pidananya sudah lewat adalah Bebas Murni, bukan Berakhir
// pembimbingan (mereka belum tentu pernah didaftarkan ke Bapas);
// Litmas non-reintegrasi tidak masuk klasifikasi ini sama sekali.
function bebasMurniSQL(k) {
  const lit = `l.klien_id IN (CAST(${k}.id AS TEXT), CAST(${k}.id AS TEXT)||'.0') AND l.arsip_pada IS NULL`;
  return `(${klienJalurPembimbinganSQL(k)} AND NOT (${klienPernahDibimbingSQL(k)}) AND (SELECT CASE WHEN MAX(CASE WHEN l.status='Selesai' THEN 1 ELSE 0 END)=1 AND MAX(json_extract(l.legacy_json,'$.tgl_ekspirasi')) < date('now','localtime') THEN 1 ELSE 0 END FROM litmas l WHERE ${lit}) = 1)`;
}
// v1.38 butir 1 — tahap akhir selesai = Berakhir di semua hitungan
// (keputusan Fayhsa 13 Des 2026 10:26 WIB, pilihan a). Temuan uji:
// 'Tahap Akhir (selesai) — 2023-03-25' sudah lewat tapi kedudukan
// PASCA PB masih badge Aktif + 'Sedang dalam Pembimbingan' karena
// tgl_akhir kedudukan kosong. Tanggal tahap-akhir itu menjadi
// tgl_akhir TURUNAN hanya untuk kedudukan yang cocok persis:
// episode pembimbingan Aktif, tgl_akhir kosong, satu-satunya
// kandidat seperti itu, tgl_mulai tidak sesudah tanggal tahap, dan
// TIDAK ada kedudukan PASCA lain yang lebih baru (tgl_mulai atau
// tgl_akhir sesudah tanggal tahap — episode berikutnya berarti
// tanggal tahap lama tidak boleh menutup kedudukan ini). Baris DB
// TIDAK ditulis ulang; turunan hidup di predikat aktif bersama ini
// (Beranda/Laporan/drill-down/caseload/wajib lapor) + cermin JS
// kedudukanTahapAkhirTurunan (Profil 360/daftar klien) +
// tools/rekonsiliasi-status.mjs — ubah keempatnya bersama. Yang
// ambigu (kandidat tidak tunggal / ada PASCA lebih baru) tidak
// ditutup paksa: tetap Aktif dan masuk Data Perlu Perbaikan jenis
// KEDUDUKAN (seedPerbaikanTahapAkhirV138 di bawah). Kedudukan
// riwayat PASCA yang sudah Selesai sebelum tanggal tahap (mis.
// Asimilasi lalu PB) bukan penghalang — urutannya masuk akal.
// Pola teks ketat: 'Tahap Akhir (3/4-selesai) — …' TIDAK ikut.
// Pemakai SQL WAJIB COALESCE(...,0)=0, bukan NOT (...): tahap_bimbingan
// NULL membuat predikat NULL dan NOT NULL ikut membuang klien aktif
// tanpa data tahap (teruji: Aktif 1.566, bukan 1.856).
function tahapAkhirSelesaiTgl(tahapBimbingan) {
  const m = /^Tahap Akhir \(selesai\) — (\d{4}-\d{2}-\d{2})$/.exec(String(tahapBimbingan || '').trim());
  if (!m) return null;
  const d = new Date(m[1] + 'T00:00:00Z');
  if (isNaN(d) || d.toISOString().slice(0, 10) !== m[1]) return null;
  return m[1] < hariIniLocal() ? m[1] : null;
}
function kedudukanTahapAkhirTurunanSQL(kh, k) {
  const tgl = `substr(${k}.tahap_bimbingan,-10)`;
  return `(${k}.tahap_bimbingan GLOB 'Tahap Akhir (selesai) — [0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'
    AND date(${tgl}) = ${tgl} AND ${tgl} < date('now','localtime')
    AND ${kh}.status='Aktif' AND (${kh}.tgl_akhir IS NULL OR TRIM(${kh}.tgl_akhir)='')
    AND (${kh}.tgl_mulai IS NULL OR TRIM(${kh}.tgl_mulai)='' OR ${kh}.tgl_mulai <= ${tgl})
    AND ${episodePembimbinganSQL(kh)}
    AND (SELECT COUNT(*) FROM kedudukan_hukum kh2 WHERE ${klienMatchSQL('kh2', k)}
      AND kh2.status='Aktif' AND (kh2.tgl_akhir IS NULL OR TRIM(kh2.tgl_akhir)='')
      AND ${episodePembimbinganSQL('kh2')}) = 1
    AND NOT EXISTS (SELECT 1 FROM kedudukan_hukum kh3 WHERE ${klienMatchSQL('kh3', k)}
      AND kh3.id <> ${kh}.id AND kh3.arsip_pada IS NULL AND ${pascaTurunanSQL('kh3')}
      AND ((kh3.tgl_mulai IS NOT NULL AND TRIM(kh3.tgl_mulai)<>'' AND kh3.tgl_mulai > ${tgl})
        OR (kh3.tgl_akhir IS NOT NULL AND TRIM(kh3.tgl_akhir)<>'' AND kh3.tgl_akhir > ${tgl}))))`;
}
// Cermin JS kedudukanTahapAkhirTurunanSQL. semuaKedudukan = seluruh
// kedudukan klien ini (tanpa yang terarsip) untuk uji kandidat
// tunggal + PASCA lebih baru; tahap turunan tiap baris dihitung
// tahapKedudukan bila tahap_turunan belum ada.
function kedudukanTahapAkhirTurunan(kh, klien, semuaKedudukan) {
  const tgl = tahapAkhirSelesaiTgl(klien && klien.tahap_bimbingan);
  if (!tgl || !kh) return null;
  if (kh.status !== 'Aktif' || (kh.tgl_akhir && String(kh.tgl_akhir).trim())) return null;
  if (kh.tgl_mulai && String(kh.tgl_mulai).trim() && kh.tgl_mulai > tgl) return null;
  if (!episodePembimbingan(kh)) return null;
  const daftar = (semuaKedudukan || []).filter(x => !x.arsip_pada);
  const kandidat = daftar.filter(x => x.status === 'Aktif'
    && !(x.tgl_akhir && String(x.tgl_akhir).trim()) && episodePembimbingan(x));
  if (kandidat.length !== 1 || String(kandidat[0].id) !== String(kh.id)) return null;
  const adaBaru = daftar.some(x => String(x.id) !== String(kh.id)
    && (x.tahap_turunan || tahapKedudukan(x)) === 'PASCA_AJUDIKASI'
    && ((x.tgl_mulai && String(x.tgl_mulai).trim() && x.tgl_mulai > tgl)
      || (x.tgl_akhir && String(x.tgl_akhir).trim() && x.tgl_akhir > tgl)));
  return adaBaru ? null : tgl;
}
function klienAktifSQL(k) {
  return `(${terdaftarPembimbinganSQL(k)} AND EXISTS (SELECT 1 FROM kedudukan_hukum kh WHERE ${klienMatchSQL('kh', k)} AND kh.status='Aktif' AND ${k}.status<>'Selesai' AND (kh.tgl_akhir IS NULL OR kh.tgl_akhir >= date('now','localtime')) AND ${episodePembimbinganSQL('kh')} AND COALESCE(${kedudukanTahapAkhirTurunanSQL('kh', k)},0)=0))`;
}
// Aktif TERVERIFIKASI: aktif baru yang kedudukannya tertaut ke registrasi
// B1 SELESAI dengan dasar_hukum_nomor terisi (0 untuk data lama).
function klienAktifTerverifikasiSQL(k) {
  // v1.28 — tetap himpunan bagian dari aktif: episode pembimbingan
  // (whitelist) DAN tertaut B1 SELESAI berdasar hukum.
  return `(${terdaftarPembimbinganSQL(k)} AND EXISTS (SELECT 1 FROM kedudukan_hukum kh WHERE ${klienMatchSQL('kh', k)} AND kh.status='Aktif' AND ${k}.status<>'Selesai' AND (kh.tgl_akhir IS NULL OR kh.tgl_akhir >= date('now','localtime')) AND ${episodePembimbinganSQL('kh')} AND COALESCE(${kedudukanTahapAkhirTurunanSQL('kh', k)},0)=0 AND EXISTS (SELECT 1 FROM registrasi r WHERE r.kedudukan_id=kh.id AND r.tahap='SELESAI' AND r.dasar_hukum_nomor IS NOT NULL AND TRIM(r.dasar_hukum_nomor)<>'')))`;
}
// Tahap turunan SATU baris kedudukan (cermin JS dari tahapTurunanSQL).
// kh boleh {id?, klien_id, program}; tanpa id, cabang B1 dilewati.
// v1.22 — aturan Litmas lalu (klarifikasi Fayhsa 11 Des 2026 08:27 WIB):
// Litmas tahun lalu (< 2027) DIANGGAP SUDAH SELESAI — aturan TURUNAN di
// tampilan/hitungan; status baris di DB TIDAK diubah (tanpa penandaan
// Selesai massal — keputusan 19:18 WIB). v1.44: tahunnya berjangkar
// noreg (tahunLitmas), bukan tgl_permintaan — tanggal salah ketik
// (66/Lit.CB/08/VII/2025 bertgl_permintaan 2027) tidak lagi membocorkan
// Litmas lalu ke tampilan 2027. Tahun tidak terbaca sama sekali =
// dihitung menurut statusnya.
function litmasDianggapSelesai(l) {
  const th = tahunLitmas(l);
  return th !== null && th < 2027;
}
// Fragmen SQL yang sama (dipakai /api/dashboard litmasJalan).
const LITMAS_LALU_SQL = `(COALESCE(${tahunLitmasSQL('l')}, 9999) < 2027)`;
function tahapKedudukan(kh) {
  if (!kh) return 'PRA_AJUDIKASI';
  if (kh.id != null) {
    try {
      const b1 = db.prepare(`SELECT 1 AS ada FROM registrasi WHERE kedudukan_id=? AND tahap='SELESAI' AND dasar_hukum_nomor IS NOT NULL AND TRIM(dasar_hukum_nomor)<>'' LIMIT 1`).get(kh.id);
      if (b1) return 'PASCA_AJUDIKASI';
    } catch (e) { /* tabel/kolom belum ada di DB sangat lama — lanjut */ }
  }
  const prog = String(kh.program || '').toUpperCase();
  if (PROGRAM_PASCA_SET.has(prog)) return 'PASCA_AJUDIKASI';
  if (PROGRAM_AJUDIKASI_SET.has(prog)) return 'AJUDIKASI';
  try {
    const sd = db.prepare(`SELECT 1 AS ada FROM sidang_klien WHERE klien_id IN (CAST(? AS TEXT), CAST(? AS TEXT)||\'.0\') AND keputusan IN ('Disetujui','Ditolak','Perlu Perbaikan') LIMIT 1`).get(idKan(kh.klien_id), idKan(kh.klien_id));
    if (sd) return 'AJUDIKASI';
  } catch (e) { /* abaikan */ }
  return 'PRA_AJUDIKASI';
}
// Apakah SATU kedudukan ini membuat kliennya aktif (definisi baru)?
// v1.25 — parameter `terdaftar`: kedudukan sintesis milik klien
// Litmas-saja TIDAK membuat kliennya aktif (rancangan §1.5 butir 5).
function kedudukanAktifBaru(kh, statusKlien, terdaftar = true, tglAkhirTurunan = null) {
  if (terdaftar === false) return false;
  if (!kh || kh.status !== 'Aktif') return false;
  if (statusKlien === 'Selesai') return false;
  if (kh.tgl_akhir && kh.tgl_akhir < hariIniLocal()) return false;
  // v1.38 butir 1 — tgl_akhir turunan tahap-akhir-selesai sudah lewat:
  // kedudukan ini Berakhir, tidak membuat klien aktif.
  if (tglAkhirTurunan && tglAkhirTurunan < hariIniLocal()) return false;
  // v1.28 — episode pembimbingan (whitelist Diversi/PB/CB/CMB), bukan
  // lagi tahap PASCA: kedudukan ASIMILASI Aktif tidak membuat aktif.
  return episodePembimbingan(kh);
}
// v1.25 — model tetap TIGA keadaan (rancangan §1.3 + §8.5, DIPUTUSKAN
// Fayhsa 21:25 WIB 'Berakhir aja'): AKTIF = terdaftar DAN kedudukan
// Aktif episode pembimbingan berjalan; BERAKHIR = pernah dibimbing
// DAN bukan aktif, ATAU bebas murni (belum pernah dibimbing + Litmas
// Selesai + ekspirasi sudah lewat — sub-kelompok di dalam Berakhir,
// bukan keadaan sendiri); BELUM AKTIF = belum pernah dibimbing DAN
// bukan bebas murni. Nama fungsi dipertahankan supaya semua pemakai
// lama (filter ?keaktifan=, klienKeaktifan) tetap benar.
// REVISI v1.28 (koreksi Fayhsa 12 Des 2026 14:23 + 14:37 WIB):
// "pernah dibimbing" BUKAN lagi sekadar terdaftar noreg. Asimilasi/
// Pengawasan/Mutasi adalah Litmas integrasi yang kliennya belum tentu
// didaftarkan ke Bapas — menampilkan mereka "Berakhir" itu aneh.
// Pernah dibimbing = terdaftar DAN pernah punya episode pembimbingan
// (PB/CB/CMB, atau DIVERSI tertaut B1 — status episode apa pun).
// Syarat terdaftar dipertahankan supaya kedudukan sintesis PB pada
// klien Litmas-saja (artefak integrasi, mis. Joko) tidak dihitung
// pernah dibimbing. Akibatnya klien berriwayat hanya
// Asimilasi/Pengawasan/Mutasi (atau Litmas saja): ekspirasi lewat ->
// Bebas Murni, selain itu -> Belum aktif ("Litmasnya integrasi aja di
// Bapas Barat tapi belum terdaftar di pembimbingan"). Definisi
// terdaftar (5.300) dan rincian Litmas terdaftar vs Litmas-only TIDAK
// berubah — yang berubah hanya partisi Berakhir/Belum-aktif/Bebas.
function klienPernahDibimbingSQL(k) {
  return `(${terdaftarPembimbinganSQL(k)} AND EXISTS (SELECT 1 FROM kedudukan_hukum kh WHERE ${klienMatchSQL('kh', k)} AND ${episodePembimbinganSQL('kh')}))`;
}
// PENAJAMAN REVISI v1.28 (Fayhsa 12 Des 2026 14:40 WIB): klasifikasi
// Belum aktif / Bebas Murni KHUSUS klien Litmas reintegrasi. Litmas
// non-reintegrasi (Pembinaan Awal, Sidang, Mutasi, Asesmen, Perawatan
// LPAS, dst.) tidak masuk layanan bimbingan — itu layanan Litmas saja,
// atau pengawasan tersendiri (program PENGAWASAN) — kliennya tampil
// sebagai kategori 'litmas_saja', di luar Aktif/Berakhir/Belum aktif/
// Bebas Murni, supaya total tetap rekonsiliasi. ASUMSI menunggu
// konfirmasi Fayhsa: reintegrasi = PB/CB/CMB/ASIMILASI (termasuk
// varian pihak ketiga); DIVERSI ikut jalur karena Diversi adalah
// layanan pembimbingan (aturan v1.28 Fayhsa sendiri). Klien yang
// pernah dibimbing selalu jalur, apa pun jenis Litmas tercatatnya.
const JENIS_LITMAS_JALUR_PEMBIMBINGAN = ['PB', 'CB', 'CMB', 'ASIMILASI', 'ASIMILASI_NON_PIHAK3', 'ASIMILASI_PIHAK3', 'DIVERSI'];
function klienJalurPembimbinganSQL(k) {
  return `(${klienPernahDibimbingSQL(k)} OR EXISTS (SELECT 1 FROM litmas l WHERE l.klien_id IN (CAST(${k}.id AS TEXT), CAST(${k}.id AS TEXT)||'.0') AND l.jenis_litmas IN (${sqlInList(JENIS_LITMAS_JALUR_PEMBIMBINGAN)}) AND l.arsip_pada IS NULL))`;
}
// v1.29 — anak pendampingan-only (belum pernah dibimbing, tanpa
// Litmas sama sekali) adalah Belum aktif, bukan Layanan Litmas
// saja: ia sedang didampingi, bukan dibimbing (rancangan §4).
// Cabang pendampingan HANYA untuk partisi Belum aktif/Litmas saja
// — bebasMurniSQL tetap memakai jalur Litmas reintegrasi saja,
// supaya klien lama yang mendapat baris pendampingan tidak
// berubah jadi Bebas Murni/Berakhir karenanya. Syarat TANPA Litmas
// disengaja: klien lama yang sudah terklasifikasi lewat Litmas
// (termasuk Litmas non-reintegrasi = Litmas saja) tidak berpindah
// partisi hanya karena baris pendampingan impor menempel padanya;
// yang naik ke Belum aktif hanya anak yang memang hanya punya
// pendampingan (58 klien baru impor).
function klienBelumAktifJalurSQL(k) {
  return `(${klienJalurPembimbinganSQL(k)} OR (EXISTS (SELECT 1 FROM pendampingan pd WHERE pd.klien_id IN (CAST(${k}.id AS TEXT), CAST(${k}.id AS TEXT)||'.0') AND pd.arsip_pada IS NULL) AND NOT EXISTS (SELECT 1 FROM litmas l WHERE l.klien_id IN (CAST(${k}.id AS TEXT), CAST(${k}.id AS TEXT)||'.0') AND l.arsip_pada IS NULL)))`;
}
// Flag Bebas Murni per klien untuk API detail/Buku Register (lencana di
// Profil 360) — predikat yang sama dengan hitungan dashboard.
function bebasMurniFlag(klienId) {
  try {
    const r = db.prepare(`SELECT COUNT(*) c FROM klien k WHERE k.id=? AND ${bebasMurniSQL('k')}`).get(klienId);
    return r && r.c > 0 ? 1 : 0;
  } catch (e) { return 0; }
}
function klienKeaktifan(klienId) {
  try {
    const row = db.prepare(`SELECT COUNT(*) c FROM klien k WHERE k.id=? AND ${klienAktifSQL('k')}`).get(klienId);
    if (row && row.c > 0) return 'aktif';
    const pernah = db.prepare(`SELECT COUNT(*) c FROM klien k WHERE k.id=? AND ${klienPernahDibimbingSQL('k')}`).get(klienId);
    if (pernah && pernah.c > 0) return 'berakhir';
    // v1.25 §8.5 — Bebas Murni DILIPAT ke Berakhir (bukan status keempat):
    // klien yang sudah bebas murni tetap 'berakhir'.
    const bebas = db.prepare(`SELECT COUNT(*) c FROM klien k WHERE k.id=? AND ${bebasMurniSQL('k')}`).get(klienId);
    if (bebas && bebas.c > 0) return 'berakhir';
    // PENAJAMAN v1.28 — non-reintegrasi: layanan Litmas/pengawasan saja.
    const jalur = db.prepare(`SELECT COUNT(*) c FROM klien k WHERE k.id=? AND ${klienBelumAktifJalurSQL('k')}`).get(klienId);
    return (jalur && jalur.c > 0) ? 'belum_aktif' : 'litmas_saja';
  } catch (e) { return 'berakhir'; }
}
// ---------- v1.43 — Partisi keaktifan SATU query (temuan F13) ----------
// Dulu tiap endpoint agregat mengulang predikat turunan berat
// (klienAktifSQL/klienPernahDibimbingSQL/bebasMurniSQL/
// klienBelumAktifJalurSQL) ±20 kali per permintaan, masing-masing
// memindai semua klien scope. Kini flag primitif tiap klien
// dihitung SEKALI dalam satu query, lalu kategori partisi
// diturunkan dari flag itu dengan definisi yang sama persis:
//   aktif        = terdaftar DAN episode aktif berjalan
//                  (= klienAktifSQL)
//   pernah       = terdaftar DAN pernah episode
//                  (= klienPernahDibimbingSQL)
//   jalur        = pernah ATAU ada Litmas reintegrasi
//                  (= klienJalurPembimbinganSQL)
//   bebas_murni  = jalur DAN bukan pernah DAN agregasi Litmas
//                  Selesai+ekspirasi lewat (= bebasMurniSQL;
//                  agregasi hanya dinilai untuk kandidatnya)
//   belum_jalur  = jalur ATAU pendampingan-saja
//                  (= klienBelumAktifJalurSQL)
//   berakhir     = (pernah DAN bukan aktif) ATAU bebas_murni
//   belum_aktif  = belum_jalur DAN bukan pernah DAN bukan bebas
//   litmas_saja  = bukan belum_jalur
//   terverifikasi= terdaftar DAN episode aktif tertaut B1
//                  (= klienAktifTerverifikasiSQL)
// Partisi aktif/berakhir/belum_aktif/litmas_saja saling lepas dan
// menjumlah ke total scope (aktif mengimplikasikan pernah).
// Baris membawa field ringan yang dibutuhkan Beranda/Laporan/
// Agenda/Peta/Buku Register supaya agregat per dimensi (kategori/
// kecamatan/program/PK) dihitung di JS dari baris yang sama.
function sqlBarisPartisiKlien(where) {
  const litKlien = `l.klien_id IN (CAST(k.id AS TEXT), CAST(k.id AS TEXT)||'.0')`;
  return `SELECT b.*,
      (b.terdaftar AND b.episode_aktif) AS aktif,
      (b.terdaftar AND b.episode_pernah) AS pernah,
      ((b.terdaftar AND b.episode_pernah) OR b.litmas_reintegrasi) AS jalur,
      (((b.terdaftar AND b.episode_pernah) OR b.litmas_reintegrasi) OR b.pendampingan_saja) AS belum_jalur,
      (CASE WHEN ((b.terdaftar AND b.episode_pernah) OR b.litmas_reintegrasi)
          AND NOT (b.terdaftar AND b.episode_pernah)
        THEN (SELECT CASE WHEN MAX(CASE WHEN l.status='Selesai' THEN 1 ELSE 0 END)=1
            AND MAX(json_extract(l.legacy_json,'$.tgl_ekspirasi')) < date('now','localtime')
          THEN 1 ELSE 0 END
          FROM litmas l WHERE l.klien_id IN (CAST(b.id AS TEXT), CAST(b.id AS TEXT)||'.0') AND l.arsip_pada IS NULL)
        ELSE 0 END) AS bebas_murni,
      (CASE WHEN b.terdaftar AND b.episode_aktif THEN
        (CASE WHEN EXISTS (SELECT 1 FROM kedudukan_hukum kh
          WHERE kh.klien_id IN (CAST(b.id AS TEXT), CAST(b.id AS TEXT)||'.0')
          AND kh.status='Aktif' AND b.status<>'Selesai'
          AND (kh.tgl_akhir IS NULL OR kh.tgl_akhir >= date('now','localtime'))
          AND ${episodePembimbinganSQL('kh')}
          AND COALESCE(${kedudukanTahapAkhirTurunanSQL('kh', 'b')},0)=0
          AND EXISTS (SELECT 1 FROM registrasi r WHERE r.kedudukan_id=kh.id AND r.tahap='SELESAI'
            AND r.dasar_hukum_nomor IS NOT NULL AND TRIM(r.dasar_hukum_nomor)<>'')) THEN 1 ELSE 0 END)
        ELSE 0 END) AS terverifikasi
    FROM (
      SELECT k.id, k.nama, k.no_registrasi, k.no_register_lama, k.kategori,
        k.jenis_program, k.kecamatan_id, k.kelurahan_id, k.pk_id,
        k.tgl_mulai, k.tgl_akhir, k.status, k.created_at, k.tahap_bimbingan,
        (CASE WHEN CAST(k.residivis AS INTEGER)=1 THEN 1 ELSE 0 END) AS residivis_data,
        (CASE WHEN ${RESIDIVIS_GANDA_SQL} THEN 1 ELSE 0 END) AS residivis_ganda,
        (CASE WHEN ${terdaftarPembimbinganSQL('k')} THEN 1 ELSE 0 END) AS terdaftar,
        (CASE WHEN EXISTS (SELECT 1 FROM kedudukan_hukum kh WHERE ${klienMatchSQL('kh', 'k')}
          AND kh.status='Aktif' AND k.status<>'Selesai'
          AND (kh.tgl_akhir IS NULL OR kh.tgl_akhir >= date('now','localtime'))
          AND ${episodePembimbinganSQL('kh')}
          AND COALESCE(${kedudukanTahapAkhirTurunanSQL('kh', 'k')},0)=0) THEN 1 ELSE 0 END) AS episode_aktif,
        (CASE WHEN EXISTS (SELECT 1 FROM kedudukan_hukum kh WHERE ${klienMatchSQL('kh', 'k')}
          AND ${episodePembimbinganSQL('kh')}) THEN 1 ELSE 0 END) AS episode_pernah,
        (CASE WHEN EXISTS (SELECT 1 FROM litmas l WHERE ${litKlien}
          AND l.jenis_litmas IN (${sqlInList(JENIS_LITMAS_JALUR_PEMBIMBINGAN)})
          AND l.arsip_pada IS NULL) THEN 1 ELSE 0 END) AS litmas_reintegrasi,
        (CASE WHEN EXISTS (SELECT 1 FROM pendampingan pd
            WHERE pd.klien_id IN (CAST(k.id AS TEXT), CAST(k.id AS TEXT)||'.0') AND pd.arsip_pada IS NULL)
          THEN (CASE WHEN NOT EXISTS (SELECT 1 FROM litmas l WHERE ${litKlien} AND l.arsip_pada IS NULL)
            THEN 1 ELSE 0 END)
          ELSE 0 END) AS pendampingan_saja
      FROM klien k WHERE ${where}
    ) b ORDER BY b.id`;
}
// Turunan kategori dari flag partisi (satu tempat, dipakai semua
// agregat JS di bawah).
function lengkapiPartisi(rows) {
  for (const r of rows) {
    r.pembimbingan_berakhir = (r.pernah && !r.aktif) ? 1 : 0;
    r.berakhir = (r.pembimbingan_berakhir || r.bebas_murni) ? 1 : 0;
    r.belum_aktif = (r.belum_jalur && !r.pernah && !r.bebas_murni) ? 1 : 0;
    r.litmas_saja = r.belum_jalur ? 0 : 1;
    r.keaktifan = r.aktif ? 'aktif' : r.berakhir ? 'berakhir' : r.belum_aktif ? 'belum_aktif' : 'litmas_saja';
  }
  return rows;
}
// Cache partisi per scope: kunci = where+params scope (peran/PK/
// seksi terkandung di dalamnya) + tanggal hari ini (predikat
// turunan berjangkar tanggal). TTL pendek 2 detik — cukup untuk
// trio Beranda (dashboard+laporan+agenda berurutan) dan muat
// ulang cepat, tidak cukup lama untuk menyajikan angka basi;
// setiap permintaan tulis membuang cache (middleware di atas),
// jadi mutasi lewat aplikasi langsung terlihat.
const TTL_CACHE_PARTISI_MS = 2000;
function barisPartisiKlien(scope) {
  const kunci = `${hariIniLocal()}|${scope.where}|${JSON.stringify(scope.params)}`;
  const simpan = cachePartisiKlien.get(kunci);
  if (simpan && Date.now() - simpan.pada < TTL_CACHE_PARTISI_MS) return simpan.rows;
  const rows = lengkapiPartisi(db.prepare(sqlBarisPartisiKlien(scope.where)).all(...scope.params));
  if (cachePartisiKlien.size > 20) cachePartisiKlien.clear();
  cachePartisiKlien.set(kunci, { pada: Date.now(), rows });
  return rows;
}
// Ringkasan partisi dari baris (total + empat kategori + rincian).
function ringkasPartisi(rows) {
  const r = { total: rows.length, aktif: 0, berakhir: 0, pembimbingan_berakhir: 0, bebas_murni: 0, belum_aktif: 0, litmas_saja: 0, terverifikasi: 0, residivis_data: 0, residivis_ganda: 0 };
  for (const x of rows) {
    r.aktif += x.aktif ? 1 : 0;
    r.berakhir += x.berakhir ? 1 : 0;
    r.pembimbingan_berakhir += x.pembimbingan_berakhir ? 1 : 0;
    r.bebas_murni += x.bebas_murni ? 1 : 0;
    r.belum_aktif += x.belum_aktif ? 1 : 0;
    r.litmas_saja += x.litmas_saja ? 1 : 0;
    r.terverifikasi += x.terverifikasi ? 1 : 0;
    r.residivis_data += x.residivis_data ? 1 : 0;
    r.residivis_ganda += x.residivis_ganda ? 1 : 0;
  }
  return r;
}
// Keaktifan banyak klien sekaligus (Buku Register): flag partisi
// yang sama, dibatasi daftar id, tanpa cache. Mengembalikan
// Map idKan(id) -> { keaktifan, bebas_murni }.
function keaktifanMassal(ids) {
  const hasil = new Map();
  const unik = [...new Set((ids || []).map(id => idKan(id)).filter(Boolean))];
  for (let i = 0; i < unik.length; i += 500) {
    const potong = unik.slice(i, i + 500);
    const rows = lengkapiPartisi(db.prepare(
      sqlBarisPartisiKlien(`k.id IN (${potong.map(() => '?').join(',')})`)).all(...potong.map(Number)));
    for (const r of rows) hasil.set(idKan(r.id), { keaktifan: r.keaktifan, bebas_murni: r.bebas_murni ? 1 : 0 });
  }
  return hasil;
}
// v1.51 — gerbang fase checklist/penolakan v1.38 tidak diperlukan lagi (fiturnya dihapus).
// v1.38 butir 1 — klien tahap-akhir-selesai yang AMBIGU masuk Data
// Perlu Perbaikan jenis KEDUDUKAN (idempotent, jalan tiap start
// sebelum listen): terdaftar + belum selesai + aktif hanya karena
// episode Aktif tanpa tgl_akhir, tetapi turunan tidak cocok
// (kandidat tidak tunggal / ada kedudukan PASCA lebih baru /
// kandidat mulai sesudah tanggal tahap). Yang cocok (199 dari 200
// di DB terintegrasi) tidak dibuatkan baris — mereka Berakhir
// turunan. Baris yang sudah ada (status apa pun) tidak diduplikat,
// jadi keputusan petugas (diperbaiki/ditolak) tidak dihidupkan lagi.
function seedPerbaikanTahapAkhirV138() {
  try {
    const klienRows = db.prepare(`SELECT k.*, u.nama AS pk_nama FROM klien k
      LEFT JOIN users u ON u.id=k.pk_id
      WHERE k.arsip_pada IS NULL AND k.status<>'Selesai'
      AND k.tahap_bimbingan GLOB 'Tahap Akhir (selesai) — [0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'`).all();
    let dibuat = 0;
    for (const k of klienRows) {
      const tgl = tahapAkhirSelesaiTgl(k.tahap_bimbingan);
      if (!tgl || !terdaftarPembimbingan(k)) continue;
      const ked = db.prepare(`SELECT kh.*, ${tahapTurunanSQL('kh')} AS tahap_turunan
        FROM kedudukan_hukum kh WHERE kh.arsip_pada IS NULL
        AND kh.klien_id IN (CAST(? AS TEXT), CAST(? AS TEXT)||'.0') ORDER BY kh.id`).all(String(k.id), String(k.id));
      const kandidat = ked.filter(x => x.status === 'Aktif'
        && !(x.tgl_akhir && String(x.tgl_akhir).trim()) && episodePembimbingan(x));
      if (!kandidat.length) continue;
      // Aktif lewat episode lain yang tanggal akhirnya belum lewat:
      // tahap lama tidak relevan, bukan ambigu.
      if (ked.some(x => x.status === 'Aktif' && x.tgl_akhir && x.tgl_akhir >= hariIniLocal()
        && episodePembimbingan(x))) continue;
      if (kandidat.some(x => kedudukanTahapAkhirTurunan(x, k, ked))) continue;
      const ada = db.prepare(`SELECT 1 AS ada FROM perbaikan_data
        WHERE jenis='KEDUDUKAN' AND CAST(json_extract(data_json,'$.klien_id') AS INTEGER)=? LIMIT 1`).get(k.id);
      if (ada) continue;
      const x = kandidat[0];
      const adaBaru = ked.some(y => String(y.id) !== String(x.id)
        && y.tahap_turunan === 'PASCA_AJUDIKASI'
        && ((y.tgl_mulai && y.tgl_mulai > tgl) || (y.tgl_akhir && y.tgl_akhir > tgl)));
      const sebab = kandidat.length > 1
        ? 'ada lebih dari satu kedudukan pembimbingan Aktif tanpa tanggal akhir'
        : adaBaru
          ? 'ada kedudukan Pasca-Ajudikasi lain yang lebih baru dari tanggal tahap akhir itu'
          : 'kedudukan Aktifnya mulai sesudah tanggal tahap akhir itu';
      const alasan = `Tahap akhir selesai — ${tgl} sudah lewat, tetapi ${sebab}, jadi kedudukan ${x.program} yang masih Aktif tanpa tanggal akhir tidak ditutup otomatis. Periksa riwayat kedudukan klien ini, lalu tentukan tanggal akhir yang benar.`;
      db.prepare(`INSERT INTO perbaikan_data (jenis,status,alasan,data_json,sumber,nama,no_register)
        VALUES ('KEDUDUKAN','MENUNGGU',?,?,?,?,?)`).run(
        alasan,
        JSON.stringify({
          klien_id: k.id, kedudukan_id: x.id, nama: k.nama,
          no_register_lama: k.no_register_lama || null,
          program: x.program, jenis_kedudukan: x.jenis || null,
          tgl_tahap_akhir: tgl, tgl_akhir: tgl, pk: k.pk_nama || null,
        }),
        'Tahap akhir selesai (data lama)', k.nama, k.no_register_lama || k.no_registrasi || null);
      dibuat++;
    }
    if (dibuat) console.log(`v1.38: ${dibuat} baris Data Perlu Perbaikan KEDUDUKAN dibuat (tahap akhir ambigu)`);
  } catch (e) { console.log('v1.38 seed perbaikan tahap akhir dilewati:', e.message); }
}
// Cermin JS dari predikat di atas (dipakai tambahKeaktifan + klienDetail).
// terdaftarPembimbingan: noreg dulu (tanpa query tambahan untuk 5.300
// klien berkode pembimbingan); cabang B1 dicek hanya bila noreg gagal.
function kodeNoregLama(k) {
  const noreg = String((k && k.no_register_lama) || '').trim();
  if (!noreg) return '';
  return noreg.split('.')[0].trim().toUpperCase();
}
function terdaftarPembimbinganNoreg(k) {
  return KODE_NOREG_PEMBIMBINGAN.includes(kodeNoregLama(k));
}
function terdaftarPembimbingan(k) {
  if (terdaftarPembimbinganNoreg(k)) return true;
  try {
    // v1.28 §3.2 — B1 hanya bila tertaut kedudukan PB/CB/CMB/DIVERSI.
    const b1 = db.prepare(`SELECT 1 AS ada FROM registrasi r JOIN kedudukan_hukum khb ON khb.id=r.kedudukan_id WHERE r.klien_id IN (CAST(? AS TEXT), CAST(? AS TEXT)||'.0') AND r.tahap='SELESAI' AND r.dasar_hukum_nomor IS NOT NULL AND TRIM(r.dasar_hukum_nomor)<>'' AND khb.program IN (${sqlInList(PROGRAM_PEMBIMBINGAN_V128)}) AND khb.arsip_pada IS NULL LIMIT 1`).get(String(k.id), String(k.id));
    return !!b1;
  } catch (e) { return false; }
}
// REVISI v1.28 — cermin JS klienPernahDibimbingSQL: terdaftar DAN pernah
// punya episode pembimbingan (status apa pun). Dipakai tambahKeaktifan.
function pernahDibimbing(k) {
  if (!terdaftarPembimbingan(k)) return false;
  try {
    const ep = db.prepare(`SELECT 1 AS ada FROM kedudukan_hukum kh WHERE kh.klien_id IN (CAST(? AS TEXT), CAST(? AS TEXT)||'.0') AND ${episodePembimbinganSQL('kh')} LIMIT 1`).get(String(k.id), String(k.id));
    return !!ep;
  } catch (e) { return false; }
}
// v1.29 — cermin JS cabang pendampingan klienBelumAktifJalurSQL:
// pendampingan-only = ada pendampingan DAN tidak ada Litmas.
function adaPendampingan(k) {
  try {
    const r = db.prepare(`SELECT 1 AS ada FROM pendampingan WHERE klien_id IN (CAST(? AS TEXT), CAST(? AS TEXT)||'.0') AND arsip_pada IS NULL AND NOT EXISTS (SELECT 1 FROM litmas l WHERE l.klien_id IN (CAST(? AS TEXT), CAST(? AS TEXT)||'.0') AND l.arsip_pada IS NULL) LIMIT 1`).get(String(k.id), String(k.id), String(k.id), String(k.id));
    return !!r;
  } catch (e) { return false; }
}
// PENAJAMAN v1.28 — cermin JS klienJalurPembimbinganSQL.
function jalurPembimbingan(k) {
  if (pernahDibimbing(k)) return true;
  try {
    const l = db.prepare(`SELECT 1 AS ada FROM litmas WHERE klien_id IN (CAST(? AS TEXT), CAST(? AS TEXT)||'.0') AND jenis_litmas IN (${sqlInList(JENIS_LITMAS_JALUR_PEMBIMBINGAN)}) AND arsip_pada IS NULL LIMIT 1`).get(String(k.id), String(k.id));
    return !!l;
  } catch (e) { return false; }
}
// Bebas Murni per klien (JS, satu agregasi Litmas — cermin bebasMurniSQL,
// definisi FINAL Fayhsa §8.2: ada Litmas Selesai DAN max ekspirasi
// < hari ini). Dipakai tambahKeaktifan hanya untuk baris yang tidak
// terdaftar & tidak aktif, supaya daftar besar tidak menambah query
// per baris. Hasilnya dicatat sebagai FLAG (k.bebas_murni), BUKAN
// nilai keaktifan (§8.5).
function bebasMurniUntukKlien(klienId) {
  try {
    const a = db.prepare(`SELECT COUNT(*) AS nlit, SUM(CASE WHEN status='Selesai' THEN 1 ELSE 0 END) AS selesai, MAX(json_extract(legacy_json,'$.tgl_ekspirasi')) AS maxeksp FROM litmas WHERE arsip_pada IS NULL AND klien_id IN (CAST(? AS TEXT), CAST(? AS TEXT)||'.0')`).get(String(klienId), String(klienId));
    if (!a || !a.nlit) return false;
    if (!a.selesai) return false;
    return !!a.maxeksp && a.maxeksp < hariIniLocal();
  } catch (e) { return false; }
}
// v1.22 — pengakhiran menutup SEMUA kedudukan Aktif klien (satu tempat;
// dipakai POST /api/klien/:id/pengakhiran). String-kan id (pola v1.20.1:
// kedudukan_hukum.klien_id TEXT di DB snapshot).
function tutupKedudukanAktif(klienId) {
  try { db.prepare("UPDATE kedudukan_hukum SET status='Selesai' WHERE arsip_pada IS NULL AND klien_id IN (CAST(? AS TEXT), CAST(? AS TEXT)||\'.0\') AND status='Aktif'").run(sid(klienId), sid(klienId)); }
  catch (e) { console.log('v1.22 tutupKedudukanAktif dilewati:', e.message); }
}
// ---------- Validasi dasar hukum + jembatan finalisasi (v1.22, §3.7/§4.1) ----------
const DASAR_HUKUM_JENIS = ['SK_REINTEGRASI', 'PENETAPAN_HAKIM', 'PUTUSAN_HAKIM', 'SK_PB', 'LAINNYA'];
const DASAR_HUKUM_JENIS_LABEL = { SK_REINTEGRASI: 'SK Reintegrasi (PB/CB/CMB/Asimilasi)', PENETAPAN_HAKIM: 'Penetapan Hakim', PUTUSAN_HAKIM: 'Putusan Hakim', SK_PB: 'SK PB', LAINNYA: 'Lainnya' };
function daftarPenerbitDasarHukum() {
  try { return db.prepare('SELECT nama FROM ref_penerbit_dasar_hukum ORDER BY id').all().map(r => r.nama); }
  catch (e) { return []; }
}
// Validasi dasar_hukum_* untuk registrasi. Wajib lengkap (jenis+nomor+
// tanggal+penerbit) bila jenis_masuk SK_PB / PENYERAHAN_PUTUSAN; bila
// jenis lain, divalidasi hanya bila ada field dasar hukum yang diisi.
// Mengembalikan pesan error atau null.
function validasiDasarHukum(b, jenisMasuk) {
  const ada = ['dasar_hukum_jenis', 'dasar_hukum_nomor', 'dasar_hukum_tanggal', 'dasar_hukum_penerbit', 'dasar_hukum_dokumen_id'].some(k => b[k] !== undefined && b[k] !== null && String(b[k]).trim() !== '');
  const wajib = ['SK_PB', 'PENYERAHAN_PUTUSAN'].includes(jenisMasuk);
  if (!wajib && !ada) return null;
  if (b.dasar_hukum_jenis !== undefined && b.dasar_hukum_jenis !== null && String(b.dasar_hukum_jenis).trim() !== '' && !DASAR_HUKUM_JENIS.includes(String(b.dasar_hukum_jenis).toUpperCase())) return 'dasar_hukum_jenis harus SK_REINTEGRASI, PENETAPAN_HAKIM, PUTUSAN_HAKIM, SK_PB, atau LAINNYA';
  if (wajib) {
    if (!b.dasar_hukum_jenis || !String(b.dasar_hukum_jenis).trim()) return 'Dasar hukum wajib diisi untuk jenis masuk ini: jenis dasar hukum (SK reintegrasi / penetapan hakim / putusan hakim)';
    if (!b.dasar_hukum_nomor || !String(b.dasar_hukum_nomor).trim()) return 'Dasar hukum wajib diisi untuk jenis masuk ini: nomor SK/penetapan/putusan — disalin dari Dokumen Penerimaan Klien (bukan dari PDF Srikandi)';
    if (!b.dasar_hukum_tanggal || !String(b.dasar_hukum_tanggal).trim()) return 'Dasar hukum wajib diisi untuk jenis masuk ini: tanggal SK/penetapan/putusan';
    if (!b.dasar_hukum_penerbit || !String(b.dasar_hukum_penerbit).trim()) return 'Dasar hukum wajib diisi untuk jenis masuk ini: penerbit SK/penetapan/putusan (pilih dari daftar referensi)';
  }
  if (b.dasar_hukum_penerbit !== undefined && b.dasar_hukum_penerbit !== null && String(b.dasar_hukum_penerbit).trim() !== '') {
    const daftar = daftarPenerbitDasarHukum();
    if (daftar.length && !daftar.includes(String(b.dasar_hukum_penerbit).trim())) return `dasar_hukum_penerbit harus dipilih dari daftar referensi (${INSTANSI.penerbit_dasar_hukum.join(', ')}) — nilai baru ditambahkan Admin TU lewat Data Referensi`;
  }
  if (b.dasar_hukum_dokumen_id !== undefined && b.dasar_hukum_dokumen_id !== null && String(b.dasar_hukum_dokumen_id).trim() !== '') {
    const dok = db.prepare('SELECT id FROM dokumen WHERE id=?').get(Number(b.dasar_hukum_dokumen_id));
    if (!dok) return 'dasar_hukum_dokumen_id tidak menunjuk dokumen yang ada (upload dulu Dokumen Penerimaan Klien)';
  }
  return null;
}
// Validasi jembatan finalisasi → registrasi B1 (§1.3/§4.1): finalisasi
// harus ada + SELESAI, dan belum pernah melahirkan registrasi B1
// (satu finalisasi → maksimal satu registrasi B1). Pesan error atau null.
function validasiFinalisasiUntukRegistrasi(finalisasiId, kecualiRegistrasiId, klienId) {
  if (finalisasiId === undefined || finalisasiId === null || String(finalisasiId).trim() === '') return null;
  const f = db.prepare('SELECT * FROM finalisasi_laporan WHERE id=?').get(Number(finalisasiId));
  if (!f) return 'finalisasi_id tidak ditemukan';
  // v1.52 — jembatan per peserta: bila finalisasi punya peserta
  // eksplisit, yang membuka registrasi adalah peserta yang
  // finalisasinya SELESAI (klien itu bila diketahui), bukan status
  // surat secara keseluruhan.
  const peserta = db.prepare('SELECT * FROM finalisasi_peserta WHERE finalisasi_id=?').all(f.id);
  if (peserta.length) {
    const relevan = klienId ? peserta.filter(x => String(x.klien_id) === String(klienId)) : peserta;
    if (!relevan.some(x => x.status === 'SELESAI')) {
      return 'Registrasi klien aktif hanya bisa dibuat dari finalisasi peserta yang sudah SELESAI (laporan peserta itu terkirim via Srikandi + PDF bertandatangan ter-upload + nomor surat keluar terisi)';
    }
  } else if (f.status !== 'SELESAI') {
    return 'Registrasi klien aktif hanya bisa dibuat dari finalisasi yang sudah SELESAI (laporan terkirim via Srikandi + PDF bertandatangan ter-upload + nomor surat keluar terisi)';
  }
  const dupe = db.prepare('SELECT id FROM registrasi WHERE finalisasi_id=? AND id<>? LIMIT 1').get(Number(finalisasiId), kecualiRegistrasiId || 0);
  if (dupe) return 'Finalisasi ini sudah dipakai untuk registrasi klien aktif #' + dupe.id + ' — satu finalisasi hanya boleh melahirkan satu registrasi klien aktif';
  return null;
}
// Apakah finalisasi ini boleh dipakai sebagai jembatan ke registrasi B1?
function bolehRegistrasiDariFinalisasi(f, klienId) {
  if (!f) return false;
  try {
    const peserta = db.prepare('SELECT * FROM finalisasi_peserta WHERE finalisasi_id=?').all(f.id);
    const selesai = peserta.length
      ? peserta.some(x => x.status === 'SELESAI' && (!klienId || String(x.klien_id) === String(klienId)))
      : f.status === 'SELESAI';
    if (!selesai) return false;
    return !db.prepare('SELECT id FROM registrasi WHERE finalisasi_id=? LIMIT 1').get(f.id);
  } catch (e) { return false; }
}
// Penanda turunan satu Litmas: terkirim Srikandi? + status finalisasi.
// v1.52 — sumbernya finalisasi PER PESERTA: Litmas hanya terkirim
// bila peserta itu dipilih eksplisit dalam suratnya. Baris lama
// tanpa peserta eksplisit dibaca dari litmas_id suratnya (historis).
function finalisasiUntukLitmas(litmasId) {
  const kosong = { terkirim_srikandi: 0, tgl_kirim_srikandi: null, finalisasi_status: null, finalisasi_id: null, registrasi_b1_id: null, boleh_registrasi: false };
  if (litmasId == null) return kosong;
  try {
    const fp = db.prepare(`SELECT fp.*, f.nomor_surat_keluar, f.dokumen_id, d.nama_asli AS dokumen_nama
      FROM finalisasi_peserta fp JOIN finalisasi_laporan f ON f.id=fp.finalisasi_id
      LEFT JOIN dokumen d ON d.id=f.dokumen_id
      WHERE fp.litmas_id IN (?, ?||'.0') ORDER BY fp.id DESC LIMIT 1`).get(sid(litmasId), sid(litmasId));
    if (fp) {
      const reg = db.prepare('SELECT id FROM registrasi WHERE finalisasi_id=? ORDER BY id LIMIT 1').get(fp.finalisasi_id);
      return {
        terkirim_srikandi: ['DIKIRIM_SRIKANDI', 'MENUNGGU_TTD', 'SELESAI'].includes(fp.status) ? 1 : 0,
        tgl_kirim_srikandi: fp.tgl_kirim_srikandi || null,
        finalisasi_status: fp.status,
        finalisasi_id: fp.finalisasi_id,
        registrasi_b1_id: reg ? reg.id : null,
        boleh_registrasi: bolehRegistrasiDariFinalisasi({ id: fp.finalisasi_id, status: fp.status }, fp.klien_id),
      };
    }
    const f = db.prepare(`SELECT f.*, d.nama_asli AS dokumen_nama FROM finalisasi_laporan f LEFT JOIN dokumen d ON d.id=f.dokumen_id
      WHERE f.litmas_id=? AND NOT EXISTS (SELECT 1 FROM finalisasi_peserta fp2 WHERE fp2.finalisasi_id=f.id)
      ORDER BY f.id DESC LIMIT 1`).get(litmasId);
    if (!f) return kosong;
    const reg = db.prepare('SELECT id FROM registrasi WHERE finalisasi_id=? ORDER BY id LIMIT 1').get(f.id);
    return {
      terkirim_srikandi: ['DIKIRIM_SRIKANDI', 'MENUNGGU_TTD', 'SELESAI'].includes(f.status) ? 1 : 0,
      tgl_kirim_srikandi: f.tgl_kirim_srikandi || null,
      finalisasi_status: f.status,
      finalisasi_id: f.id,
      registrasi_b1_id: reg ? reg.id : null,
      boleh_registrasi: bolehRegistrasiDariFinalisasi(f),
    };
  } catch (e) { return kosong; }
}
function validasiKUHAP_Baru(b) {
  if (b.jenis_program === 'KERJA_SOSIAL' && b.total_jam_kerja_sosial != null) {
    const j = Number(b.total_jam_kerja_sosial);
    if (j < 8 || j > 240) return 'Pidana Kerja Sosial (KUHP UU 1/2023 Pasal 85): total jam harus 8–240 jam.';
  }
  if (b.jenis_program === 'PENGAWASAN' && b.masa_pengawasan_bulan != null) {
    const m = Number(b.masa_pengawasan_bulan);
    if (m < 1 || m > 36) return 'Pidana Pengawasan (KUHP UU 1/2023 Pasal 76): masa pengawasan maksimal 36 bulan (3 tahun).';
  }
  return null;
}

// ---------- Helpers v1.3 (Registrasi 2025 + SE Litmas PAS-1736.PK.07.01/2026) ----------
function hariIniLocal() { return db.prepare("SELECT date('now','localtime') d").get().d; }
function fmtTgl(d) {
  if (!d || !(d instanceof Date) || isNaN(d.getTime())) return null;
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}
// v1.25 — tanggal ISO ('YYYY-MM-DD') ke tampilan Indonesia
// ('11 November 2026'); dipakai judul/keterangan turunan Wajib Lapor.
function fmtTglID(iso) {
  if (!iso) return '-';
  const d = new Date(String(iso).slice(0, 10) + 'T00:00:00');
  return isNaN(d.getTime()) ? String(iso).slice(0, 10) : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}
function parseTglISO(s) {
  if (!s || typeof s !== 'string') return null;
  const d = new Date(s.slice(0, 10) + 'T00:00:00');
  return isNaN(d.getTime()) ? null : d;
}
// Tambah n hari kerja ke tglISO (tanggal awal TIDAK dihitung; hari ke-1 =
// hari kerja berikutnya). Lewati Sabtu–Minggu, libur nasional, dan cuti
// bersama pada tabel SKB 2026–2027 (v1.16; cuti bersama = non-kerja,
// keputusan Fayhsa 12 Des 2026). Tanggal di luar tabel hanya melewati
// Sabtu–Minggu. Deadline yang sudah tersimpan TIDAK dihitung ulang
// otomatis — fungsi ini hanya dipakai perhitungan baru/revisi eksplisit.
function tambahHariKerja(tglISO, n) {
  const d = dayjs(String(tglISO || '').slice(0, 10));
  const jml = Number(n);
  if (!d.isValid() || !Number.isFinite(jml)) return null;
  if (jml <= 0) return d.format('YYYY-MM-DD');
  let sisa = Math.floor(jml);
  let cur = d;
  while (sisa > 0) {
    cur = cur.add(1, 'day');
    if (adalahHariKerja(cur)) sisa--;
  }
  return cur.format('YYYY-MM-DD');
}
// Sisa hari kerja dari hari ini (default) s.d. deadline, inklusif deadline bila
// hari kerja; negatif bila deadline sudah lewat. Deadline hari ini = 0.
// Sabtu/Minggu/libur nasional/cuti bersama tidak dihitung (v1.16), sehingga
// sapu pengingat deadline H-3/H-1/lewat yang memakai fungsi ini konsisten
// dengan deadline baru. Deadline lama yang tersimpan tidak diubah.
function sisaHariKerja(deadlineISO, dariISO) {
  const dl = dayjs(String(deadlineISO || '').slice(0, 10));
  const dari = dayjs(String(dariISO || hariIniLocal() || '').slice(0, 10));
  if (!dl.isValid() || !dari.isValid()) return null;
  const a = dari.startOf('day');
  const b = dl.startOf('day');
  if (a.isSame(b)) return 0;
  const maju = b.isAfter(a);
  let hitung = 0;
  let cur = a;
  while (true) {
    cur = cur.add(maju ? 1 : -1, 'day');
    if (adalahHariKerja(cur)) hitung++;
    if (cur.isSame(b)) break;
  }
  return maju ? hitung : -hitung;
}
const TAHAP_SET = ['PRA_AJUDIKASI', 'AJUDIKASI', 'PASCA_AJUDIKASI'];
// Batas hari kerja per jenis Litmas Bapas Jakbar (SE PAS-1736.PK.07.01/2026:
// 7 hari kerja dewasa / 3 hari kerja anak, dirinci per jenis).
// Sumber kebenaran pertama = tabel referensi jenis_litmas (bisa diubah Kepala/
// Admin TU di menu Referensi); bila kode belum ada di tabel, pakai peta baku
// di bawah; bila jenis tidak dikenal sama sekali -> default kategori
// (Anak = 3, Dewasa/ lainnya = 7).
const LITMAS_3_HARI = new Set(['DIVERSI', 'SIDANG', 'DIVERSI_PENGADILAN', 'PERADILAN_ANAK', 'ANAK_DI_BAWAH_12', 'PERAWATAN_LPAS', 'LPAS']);
const LITMAS_7_HARI = new Set(['PEMBINAAN_LPKA', 'SAKSI_KORBAN', 'ASIMILASI_PIHAK3', 'CUTI_KELUARGA', 'ASIMILASI_NON_PIHAK3', 'ASIMILASI', 'PB', 'CB', 'CMB', 'MUTASI', 'PEMBIMBINGAN_AWAL', 'PERADILAN_DEWASA', 'PELAYANAN_RUTAN', 'PEMBINAAN_AWAL', 'PRA_PENUNTUTAN', 'PENDAMPINGAN']);
function hariKerjaJenis(kodeJenis, kategori) {
  const kode = String(kodeJenis || '').trim().toUpperCase();
  // Koreksi SE 208: ANTAR_BAPAS = 7 hari kerja dewasa / 3 hari kerja anak.
  // Kolom hari_kerja di tabel jenis_litmas hanya satu angka (7), jadi
  // pengecualian anak ditangani di sini, mendahului isi tabel.
  if (kode === 'ANTAR_BAPAS') return kategori === 'Anak' ? 3 : 7;
  if (kode) {
    try {
      const row = db.prepare('SELECT hari_kerja FROM jenis_litmas WHERE kode=?').get(kode);
      if (row && row.hari_kerja != null) return Number(row.hari_kerja);
    } catch (e) { /* tabel belum ada di DB sangat lama — lanjut ke peta baku */ }
    if (LITMAS_3_HARI.has(kode)) return 3;
    if (LITMAS_7_HARI.has(kode)) return 7;
  }
  return kategori === 'Anak' ? 3 : 7;
}
// Tahap kedudukan dari kode jenis Litmas/program. Sumber pertama = tabel
// jenis_litmas; fallback peta baku spek v1.3; tidak dikenal -> null (pemanggil
// yang memutuskan defaultnya).
function tahapDariJenis(kodeJenis) {
  const kode = String(kodeJenis || '').trim().toUpperCase();
  if (!kode) return null;
  try {
    const row = db.prepare('SELECT tahap FROM jenis_litmas WHERE kode=?').get(kode);
    if (row && row.tahap) return row.tahap;
  } catch (e) { /* lanjut ke peta baku */ }
  if (['DIVERSI', 'PERADILAN_ANAK', 'ANAK_DI_BAWAH_12', 'PENDAMPINGAN', 'PRA_PENUNTUTAN', 'PERAWATAN_LPAS', 'LPAS'].includes(kode)) return 'PRA_AJUDIKASI';
  if (['SIDANG', 'DIVERSI_PENGADILAN', 'PERADILAN_DEWASA'].includes(kode)) return 'AJUDIKASI';
  if (['PB', 'CB', 'CMB', 'ASIMILASI', 'ASIMILASI_PIHAK3', 'ASIMILASI_NON_PIHAK3', 'CUTI_KELUARGA', 'PEMBINAAN_LPKA', 'PEMBINAAN_AWAL', 'MUTASI', 'PEMBIMBINGAN_AWAL', 'PELAYANAN_RUTAN', 'SAKSI_KORBAN'].includes(kode)) return 'PASCA_AJUDIKASI';
  return null;
}
// Jenis layanan Buku Register dari kode program (untuk kode_buku & filter).
// DIVERSI -> Diversi; PENGAWASAN -> Pengawasan; lainnya (PB/CB/CMB/ASIMILASI/
// KERJA_SOSIAL/dll) -> Pembimbingan (keputusan: program pasca-ajudikasi yang
// tidak punya buku sendiri dicatat di Buku Pembimbingan).
function jenisLayananDariProgram(program) {
  const p = String(program || '').trim().toUpperCase();
  if (p === 'DIVERSI') return 'Diversi';
  if (p === 'ANAK_DI_BAWAH_12') return 'Diversi'; // v1.5: anak <12 thn ditangani via diversi
  if (p === 'PENGAWASAN') return 'Pengawasan';
  return 'Pembimbingan';
}
// ---------- Buku Register 3 buku (KOREKSI SE 208 / Kepdirjen PAS-147.OT.02.02/2025) ----------
// Pemetaan I–XI + sub-huruf dari brief awal DIBATALKAN — tidak dipakai lagi.
// Buku Register hanya 3: DEWASA (Buku Registrasi Klien Dewasa), ANAK (Buku
// Registrasi Klien Anak), ANAK_LT12 (Buku Registrasi Klien Anak < 12 Tahun).
// Penentuan: kategori='Anak' dan usia < 12 tahun (dari tgl_lahir, dihitung
// pada tanggal registrasi) -> ANAK_LT12; Anak usia >= 12 -> ANAK;
// Dewasa -> DEWASA. Tanpa tgl_lahir, dipakai kategori saja.
function hitungUsia(tglLahir, tglAcuan) {
  const lahir = parseTglISO(tglLahir);
  const acuan = parseTglISO(tglAcuan || hariIniLocal());
  if (!lahir || !acuan) return null;
  let usia = acuan.getFullYear() - lahir.getFullYear();
  if (acuan.getMonth() < lahir.getMonth() || (acuan.getMonth() === lahir.getMonth() && acuan.getDate() < lahir.getDate())) usia--;
  return usia;
}
function kodeBuku(kategori, tglLahir) {
  if (kategori === 'Anak') {
    const usia = hitungUsia(tglLahir);
    if (usia != null && usia < 12) return 'ANAK_LT12';
    return 'ANAK';
  }
  return 'DEWASA';
}
// Hitung kode_buku + no_urut_buku berikutnya (no_urut = COUNT kode sama + 1).
function hitungKodeBuku(kategori, tglLahir) {
  const kode = kodeBuku(kategori, tglLahir);
  const jml = db.prepare('SELECT COUNT(*) c FROM klien WHERE kode_buku=?').get(kode).c;
  return { kode_buku: kode, no_urut_buku: jml + 1 };
}
// ---------- Nomor register resmi v1.36 ----------
// Format pedoman registrasi: NNNN/KODE/BULAN_ROMAWI/TAHUN — urutan 4
// digit SATU gabungan semua kategori, reset tiap tahun registrasi;
// DW = Klien Dewasa, AN = Klien Anak, AB = Klien Anak di bawah 12
// Tahun. Contoh pedoman: 0001/AN/II/2025, 0002/AB/I/2026,
// 0003/DW/IX/2027. Nomor resmi disimpan di klien.no_registrasi;
// no_register_lama TIDAK disentuh, jadi aturan noreg v1.25/v1.28
// (terdaftar pembimbingan dibaca dari no_register_lama berkode
// PB/CB/CMB/ASS/PIB/PINDAH) tidak berubah: nomor resmi bukan penanda
// pembimbingan, klien Litmas-saja bernomor resmi tetap Belum aktif /
// Layanan Litmas saja sampai ada dasar hukum pembimbingan.
const BULAN_ROMAWI = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const POLA_NOMOR_REGISTER_RESMI = /^(\d{4,})\/(AN|AB|DW)\/(I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII)\/(\d{4})$/;
function nomorRegisterResmi(v) {
  const m = POLA_NOMOR_REGISTER_RESMI.exec(String(v || '').trim().toUpperCase());
  return m ? { urut: Number(m[1]), kode: m[2], bulan: m[3], tahun: Number(m[4]) } : null;
}
// Kode kategori nomor resmi. AB hanya bila terbukti di bawah 12 tahun:
// kategori Anak + usia < 12 dari tgl_lahir pada tanggal registrasi,
// atau kategori Anak + program/jenis ANAK_DI_BAWAH_12 bila tgl_lahir
// kosong. Tgl lahir kosong tanpa penanda itu -> AN (tidak menebak AB);
// usia terbukti >= 12 -> AN walau programnya ANAK_DI_BAWAH_12.
// Selain Anak -> DW.
function kodeRegisterResmi(kategori, tglLahir, jenisProgram, tglRegistrasi) {
  if (kategori !== 'Anak') return 'DW';
  const usia = hitungUsia(tglLahir, tglRegistrasi);
  if (usia != null) return usia < 12 ? 'AB' : 'AN';
  if (String(jenisProgram || '').trim().toUpperCase() === 'ANAK_DI_BAWAH_12') return 'AB';
  return 'AN';
}
function formatNomorRegisterResmi(urut, kode, tglRegistrasi) {
  const d = parseTglISO(tglRegistrasi) || parseTglISO(hariIniLocal());
  return `${String(urut).padStart(4, '0')}/${kode}/${BULAN_ROMAWI[d.getMonth()]}/${d.getFullYear()}`;
}
// Urutan resmi terbesar yang sudah ada pada tahun itu di data klien
// (no_registrasi maupun no_register_lama, termasuk hasil impor dan
// baris terarsip) — generator melanjutkan sesudahnya, tidak bentrok
// dengan nomor yang diterbitkan manual lalu diimpor.
function urutTerbesarNomorResmi(tahun) {
  let maks = 0;
  const rows = db.prepare(`SELECT no_registrasi, no_register_lama FROM klien
    WHERE no_registrasi LIKE '%/' || ? OR no_register_lama LIKE '%/' || ?`).all(String(tahun), String(tahun));
  for (const r of rows) {
    for (const v of [r.no_registrasi, r.no_register_lama]) {
      const p = nomorRegisterResmi(v);
      if (p && p.tahun === tahun && p.urut > maks) maks = p.urut;
    }
  }
  return maks;
}
// Terbitkan nomor resmi berikutnya. Atomik: penghitung per tahun
// dinaikkan dengan satu pernyataan upsert yang tidak pernah mundur
// di bawah nomor terbesar yang sudah ada di data; seluruhnya sinkron
// (tanpa await di tengah) sehingga dua registrasi berurutan tidak
// bisa mendapat urutan yang sama. Dipanggil di dalam transaksi
// penyimpanan klien (POST /api/klien) supaya nomor yang gagal
// tersimpan tidak membakar urutan.
function terbitkanNomorRegisterResmi({ kategori, tglLahir, jenisProgram, tglRegistrasi }) {
  const tgl = parseTglISO(tglRegistrasi) ? String(tglRegistrasi).slice(0, 10) : hariIniLocal();
  const tahun = Number(tgl.slice(0, 4));
  const dasar = urutTerbesarNomorResmi(tahun);
  const row = db.prepare(`INSERT INTO nomor_register_urut (tahun, urut_terakhir) VALUES (?, ?)
    ON CONFLICT(tahun) DO UPDATE SET urut_terakhir = MAX(urut_terakhir, excluded.urut_terakhir - 1) + 1
    RETURNING urut_terakhir`).get(tahun, dasar + 1);
  const kode = kodeRegisterResmi(kategori, tglLahir, jenisProgram, tgl);
  return formatNomorRegisterResmi(row.urut_terakhir, kode, tgl);
}

// ---------- Nomor permintaan Litmas standar v1.42 ----------
// Pola buku register existing: URUT/Lit.KODE/TANGGAL/BULAN_ROMAWI/
// TAHUN (cth 426/Lit.PB/08/XII/2026), menggantikan nomor otomatis
// lama LIT-YYYY-NNN di SEMUA jalur auto-generate (assign/ubah assign
// layanan, tambah Litmas tanpa nomor, impor Litmas tanpa nomor,
// perbaikan Litmas tanpa nomor). Nomor yang diisi petugas/dari file
// dihormati apa adanya; nomor LIT- lama di data tidak diubah dan
// jangkar tahun noreg (tahunNoregLitmas) tetap membacanya.
// Urutan SATU gabungan semua jenis per tahun, lanjut sesudah nomor
// pola standar terbesar tahun itu di data (termasuk Litmas/klien
// terarsip — nomor yang sudah pernah terbit tidak dipakai ulang),
// atomik anti-duplikat/anti-bakar urutan seperti generator noreg
// klien v1.36: sinkron penuh tanpa await, dipanggil di dalam
// transaksi penyimpanan barisnya. Tanggal/bulan romawi/tahun dari
// tgl_permintaan yang valid, selain itu tanggal registrasi (hari
// pencatatan). Kode per jenis dipetakan dari pola nyata buku register
// (Lit.PB, Lit.CB, Lit.CMB, Lit.Ass, Lit.Mutasi, Lit.AWAL, Lit.PA,
// Lit.Div, Lit.Perawatan, Lit.PERPID, Lit.PINDAH; anak memakai akhiran
// .An mengikuti pola nyata Lit.PB.An/Lit.CB.An/Lit.Awal.An/
// Lit.Mutasi.An/Lit.Perawatan.An). Jenis tanpa pola nyata memakai
// Lit.<KODE> (cth Lit.CMK, Lit.GRASI, Lit.Asesmen).
const KODE_NOMOR_LITMAS = {
  PB: 'Lit.PB', CB: 'Lit.CB', CMB: 'Lit.CMB',
  ASIMILASI: 'Lit.Ass', ASIMILASI_PIHAK_KETIGA: 'Lit.Ass',
  ASIMILASI_NON_PIHAK_KETIGA: 'Lit.Ass',
  MUTASI: 'Lit.Mutasi', PEMBINAAN_AWAL: 'Lit.AWAL',
  SIDANG: 'Lit.PA', PERADILAN_ANAK: 'Lit.PA',
  DIVERSI: 'Lit.Div', DIVERSI_PENGADILAN: 'Lit.Div',
  PERAWATAN_LPAS: 'Lit.Perawatan',
  PERUBAHAN_PIDANA: 'Lit.PERPID', ANTAR_BAPAS: 'Lit.PINDAH',
  ANAK_DI_BAWAH_12: 'Lit.12TH', SAKSI_KORBAN: 'Lit.Saksi',
  CMK: 'Lit.CMK', CUTI_KELUARGA: 'Lit.CMK',
  GRASI: 'Lit.GRASI', ASESMEN: 'Lit.Asesmen',
};
const KODE_NOMOR_LITMAS_ANAK = {
  PB: 'Lit.PB.An', CB: 'Lit.CB.An', PEMBINAAN_AWAL: 'Lit.Awal.An',
  MUTASI: 'Lit.Mutasi.An', PERAWATAN_LPAS: 'Lit.Perawatan.An',
};
function kodeNomorLitmas(jenisLitmas, kategori) {
  const jenis = String(jenisLitmas || '').trim().toUpperCase();
  if (kategori === 'Anak' && KODE_NOMOR_LITMAS_ANAK[jenis]) return KODE_NOMOR_LITMAS_ANAK[jenis];
  if (KODE_NOMOR_LITMAS[jenis]) return KODE_NOMOR_LITMAS[jenis];
  const bersih = jenis.replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  return 'Lit.' + (bersih || 'LITMAS');
}
// Tanggal ISO yang benar-benar ada di kalender (2026-02-31 ditolak,
// bukan digeser ke bulan berikutnya).
function tglISOValid(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '').trim().slice(0, 10));
  if (!m) return null;
  const th = Number(m[1]), bl = Number(m[2]), tg = Number(m[3]);
  const d = new Date(th, bl - 1, tg);
  if (d.getFullYear() !== th || d.getMonth() !== bl - 1 || d.getDate() !== tg) return null;
  return `${m[1]}-${m[2]}-${m[3]}`;
}
function formatNomorLitmasStandar(urut, kode, tglISO) {
  const d = parseTglISO(tglISO);
  const tg = String(d.getDate()).padStart(2, '0');
  return `${urut}/${kode}/${tg}/${BULAN_ROMAWI[d.getMonth()]}/${d.getFullYear()}`;
}
// Urutan terbesar pola standar pada satu tahun di data existing:
// segmen pertama angka, segmen terakhir tahun itu, minimal 5 segmen
// (URUT/KODE/TANGGAL/BULAN/TAHUN; kode limpah/anak boleh bertitik).
// Dibaca dari litmas.no_permintaan + klien.no_register_litmas_lama,
// termasuk baris terarsip.
function urutTerbesarNomorLitmas(tahun) {
  const rows = db.prepare(`SELECT no_permintaan AS no FROM litmas WHERE no_permintaan IS NOT NULL
    UNION ALL SELECT no_register_litmas_lama AS no FROM klien WHERE no_register_litmas_lama IS NOT NULL`).all();
  let maks = 0;
  for (const r of rows) {
    const seg = String(r.no || '').trim().split('/');
    if (seg.length < 5) continue;
    if (!/^\d+$/.test(seg[0]) || seg[seg.length - 1] !== String(tahun)) continue;
    const urut = Number(seg[0]);
    if (urut > maks) maks = urut;
  }
  return maks;
}
// Terbitkan nomor permintaan Litmas standar berikutnya untuk satu
// jenis/kategori. WAJIB dipanggil di dalam transaksi penyimpanan
// baris Litmasnya (jalankanTransaksi) supaya kegagalan simpan tidak
// membakar urutan; sinkron penuh tanpa await di tengah sehingga dua
// permintaan bersamaan tidak bisa mendapat urutan yang sama.
function terbitkanNomorLitmas(jenisLitmas, kategori, tglPermintaan) {
  const tgl = tglISOValid(tglPermintaan) || hariIniLocal();
  const tahun = Number(tgl.slice(0, 4));
  const dasar = urutTerbesarNomorLitmas(tahun);
  const row = db.prepare(`INSERT INTO nomor_litmas_urut (tahun, urut_terakhir) VALUES (?, ?)
    ON CONFLICT(tahun) DO UPDATE SET urut_terakhir = MAX(urut_terakhir, excluded.urut_terakhir - 1) + 1
    RETURNING urut_terakhir`).get(tahun, dasar + 1);
  return formatNomorLitmasStandar(row.urut_terakhir, kodeNomorLitmas(jenisLitmas, kategori), tgl);
}
// Tambah n hari KALENDER (bukan hari kerja) — dipakai pelimpahan (30 hari)
// dan batas lapor diri (7 hari) menurut SE 208.
function tambahHariKalender(tglISO, n) {
  const d = parseTglISO(tglISO);
  const jml = Number(n);
  if (!d || !Number.isFinite(jml)) return null;
  d.setDate(d.getDate() + Math.floor(jml));
  return fmtTgl(d);
}
// Sidik jari wajib untuk penyerahan berdasarkan putusan/SK/pelimpahan;
// TIDAK wajib bila penyerahan berupa permintaan Litmas maupun
// permintaan Pendampingan (SE 208; pemisahan v1.29 §2.5).
function wajibSidikJariDariPenyerahan(jenisPenyerahan) {
  if (!jenisPenyerahan) return null;
  return ['LITMAS', 'PENDAMPINGAN'].includes(jenisPenyerahan) ? 0 : 1;
}
function toIntBool(v) {
  if (v == null || v === '') return null;
  if (typeof v === 'boolean') return v ? 1 : 0;
  const s = String(v).trim().toLowerCase();
  if (['1', 'ya', 'y', 'true', 'iya'].includes(s)) return 1;
  if (['0', 'tidak', 't', 'false'].includes(s)) return 0;
  const n = Number(s);
  return Number.isFinite(n) ? (n ? 1 : 0) : null;
}

// ---------- Pagination server-side (v1.2, backward-compatible) ----------
// Frontend v1.1 memanggil daftar tanpa param dan mengharapkan ARRAY.
// Jika ?page atau ?limit diberikan -> objek {rows,total,page,limit,totalPages}.
// Jika tidak ada param pagination -> ARRAY seperti sebelumnya (tanpa LIMIT).
function pageParams(req) {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || 50));
  return { page, limit, offset: (page - 1) * limit };
}
function pagedResult(req, rows, total) {
  if (req.query.page == null && req.query.limit == null) return rows; // legacy: array
  const { page, limit } = pageParams(req);
  return { rows, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) };
}

// ---------- Auth ----------
app.post('/api/login', (req, res) => {
  // v1.13 — login pakai NIP (Fayhsa 18:05 WIB). Kolom login menerima NIP
  // maupun Username selama masa transisi: cari berdasarkan NIP dulu (bila
  // `nip` terisi), bila tidak ketemu cari berdasarkan `username`. Akun yang
  // sudah punya NIP tetap bisa login dengan Username-nya (fallback sengaja,
  // supaya tidak ada yang terkunci setelah pull sebelum NIP diisi).
  const { nip, username, password } = req.body || {};
  const kunci = String(nip || '').trim();
  const namaPengguna = String(username || '').trim();
  let u = kunci ? db.prepare('SELECT * FROM users WHERE nip=?').get(kunci) : null;
  if (!u && namaPengguna) u = db.prepare('SELECT * FROM users WHERE username=?').get(namaPengguna);
  if (!u || !u.aktif || !bcrypt.compareSync(password || '', u.password_hash))
    return res.status(401).json({ error: 'NIP/Username atau password salah, atau akun nonaktif' });
  req.session.userId = u.id;
  res.json({ ok: true, user: pub(u) });
});
app.post('/api/logout', (req, res) => req.session.destroy(() => res.json({ ok: true })));
app.get('/api/me', requireAuth, (req, res) => res.json({ user: pub(req.user) }));
app.post('/api/change-password', requireAuth, (req, res) => {
  const { lama, baru } = req.body || {};
  if (!baru || baru.length < 6) return res.status(400).json({ error: 'Password baru minimal 6 karakter' });
  if (!bcrypt.compareSync(lama || '', req.user.password_hash)) return res.status(400).json({ error: 'Password lama salah' });
  db.prepare('UPDATE users SET password_hash=?, must_change_password=0 WHERE id=?').run(bcrypt.hashSync(baru, 10), req.user.id);
  res.json({ ok: true });
});

// v1.25 §8.1 — rincian Litmas (b)/(c) untuk Beranda + Laporan:
// (b) Litmas yang kliennya sudah terdaftar pembimbingan;
// (c) Litmas-only (klien TIDAK terdaftar pembimbingan). Masing-masing:
// baris Litmas, klien berbeda, pecahan Masuk/Diproses vs Selesai.
function litmasRincianScope(sc) {
  // v1.43 — satu pindai GROUP BY flag terdaftar (dulu dua query
  // yang masing-masing menilai predikat terdaftar per baris
  // Litmas); angka sama persis.
  const hasil = {
    terdaftar: { baris: 0, klien: 0, masuk: 0, selesai: 0 },
    litmas_only: { baris: 0, klien: 0, masuk: 0, selesai: 0 },
  };
  const rows = db.prepare(`SELECT (CASE WHEN ${terdaftarPembimbinganSQL('k')} THEN 1 ELSE 0 END) AS terdaftar, COUNT(*) AS baris, COUNT(DISTINCT l.klien_id) AS klien, SUM(CASE WHEN l.status IN ('Masuk','Diproses') THEN 1 ELSE 0 END) AS masuk, SUM(CASE WHEN l.status='Selesai' THEN 1 ELSE 0 END) AS selesai FROM litmas l JOIN klien k ON k.id=l.klien_id WHERE l.arsip_pada IS NULL AND ${sc.where} GROUP BY terdaftar`).all(...sc.params);
  for (const r of rows) {
    const tujuan = r.terdaftar ? hasil.terdaftar : hasil.litmas_only;
    tujuan.baris = r.baris || 0;
    tujuan.klien = r.klien || 0;
    tujuan.masuk = r.masuk || 0;
    tujuan.selesai = r.selesai || 0;
  }
  return hasil;
}

// ---------- Dashboard ----------
app.get('/api/dashboard', requireAuth, (req, res) => {
  const s = klienScope(req.user);
  const q = (sql, p = []) => db.prepare(sql).get(...p);
  // v1.43 — semua angka partisi dari SATU query partisi
  // (barisPartisiKlien, definisi flag di sana): aktif/berakhir/
  // belum aktif/litmas saja + sub-hitungan + terverifikasi +
  // residivis, tanpa mengulang predikat turunan per angka.
  // Definisi tiap kategori tidak berubah (v1.22/v1.25/v1.28/v1.38).
  const barisPartisi = barisPartisiKlien(s);
  const ringkas = ringkasPartisi(barisPartisi);
  const totalKlien = ringkas.total;
  const klienAktif = ringkas.aktif;
  const klienPembimbinganBerakhir = ringkas.pembimbingan_berakhir;
  const klienBebasMurni = ringkas.bebas_murni;
  const klienBerakhir = ringkas.berakhir;
  const klienBelumAktif = ringkas.belum_aktif;
  const klienLitmasSaja = ringkas.litmas_saja;
  const klienAktifTerverifikasi = ringkas.terverifikasi;
  const residivisData = ringkas.residivis_data;
  const residivisGanda = ringkas.residivis_ganda;
  const barisAktif = barisPartisi.filter(r => r.aktif);
  // v1.22 — aturan Litmas lalu (klarifikasi 11 Des 2026 08:27 WIB):
  // hanya Litmas Masuk/Diproses dengan tahun noreg >= 2027 (v1.44;
  // fallback tgl_diterima/tgl_permintaan, atau tahun tidak terbaca)
  // yang dihitung berjalan; Litmas lalu
  // (tahun < 2027) dianggap sudah selesai dan TIDAK dihitung berjalan.
  const litmasJalan = q(`SELECT COUNT(*) c FROM litmas l JOIN klien k ON k.id=l.klien_id WHERE l.status IN ('Masuk','Diproses') AND NOT ${LITMAS_LALU_SQL} AND l.arsip_pada IS NULL AND ${s.where}`, s.params).c;
  const litmasDeadline = db.prepare(`SELECT l.*, k.nama AS klien_nama, k.kategori AS kategori FROM litmas l JOIN klien k ON k.id=l.klien_id WHERE l.status IN ('Masuk','Diproses') AND l.deadline <= date('now','+7 days') AND l.arsip_pada IS NULL AND ${s.where} ORDER BY l.deadline LIMIT 10`).all(...s.params)
    .map(l => ({ ...l, sisa_hari_kerja: sisaHariKerja(l.deadline) }));
  // v1.25 §3.4 — Jadwal hari ini = baris manual hari ini + baris turunan
  // Wajib Lapor jatuh tempo hari ini (fungsi yang sama §3.1, dedupe §3.2).
  const hariIniDash = db.prepare("SELECT date('now','localtime') d").get().d;
  const jadwalHariIni = [...db.prepare(`SELECT j.*, k.nama AS klien_nama FROM jadwal j JOIN klien k ON k.id=j.klien_id WHERE j.tanggal = date('now','localtime') AND j.status='Terjadwal' AND ${s.where} ORDER BY j.tanggal`).all(...s.params), ...wajlapTurunanDalamRentang(s, hariIniDash, hariIniDash, barisAktif)];
  // v1.25 §3.5 — klien aktif TANPA tgl_mulai: tidak punya jangkar, jadi
  // tidak punya jadwal turunan — masuk daftar "lengkapi tanggal mulai".
  const tanpaTglMulai = barisAktif.filter(r => r.tgl_mulai === null || r.tgl_mulai === undefined || String(r.tgl_mulai).trim() === '');
  const wajlapTanpaTglMulai = {
    jumlah: tanpaTglMulai.length,
    contoh: tanpaTglMulai.length ? db.prepare(`SELECT k.id, k.nama, k.no_registrasi, k.no_register_lama, u.nama AS pk_nama FROM klien k LEFT JOIN users u ON u.id=k.pk_id WHERE k.id IN (${tanpaTglMulai.map(() => '?').join(',')}) ORDER BY k.nama LIMIT 10`).all(...tanpaTglMulai.map(r => r.id)) : [],
  };
  // v1.25 §8.1 — rincian Litmas (b)/(c) untuk blok rincian Beranda.
  const litmasRincian = litmasRincianScope(s);
  // v1.24 — daftar pengingat ini memakai derivasi aktif (§2.1), bukan
  // status tersimpan 'Pembimbingan' (bisa basi dari impor).
  // v1.43 — kandidat akhir bimbingan dari baris aktif partisi
  // (batas tanggal yang sama persis dengan query lama, termasuk
  // date('now','+30 days') tanpa localtime); baris penuh diambil
  // per id supaya bentuk + urutan tgl_akhir persis seperti dulu.
  const batasAkhir30 = db.prepare("SELECT date('now','+30 days') d").get().d;
  const kandidatAkhir = barisAktif.filter(r => r.tgl_akhir !== null && r.tgl_akhir !== undefined && String(r.tgl_akhir) <= batasAkhir30);
  const akhirBimbingan = kandidatAkhir.length ? db.prepare(`SELECT * FROM klien k WHERE k.id IN (${kandidatAkhir.map(() => '?').join(',')}) ORDER BY k.tgl_akhir LIMIT 10`).all(...kandidatAkhir.map(r => r.id)) : [];
  // v1.25 §2.4 — daftar di atas LIMIT 10, jadi panjangnya BUKAN hitungan
  // sejati; kartu memakai hitungan kandidat yang sama (tanpa LIMIT).
  const akhirBimbinganJumlah = kandidatAkhir.length;
  // v1.3 koreksi SE 208 — pengakhiran H-7: klien yang tgl_akhir-nya dalam
  // 7 hari kalender ke depan (pemberitahuan pengakhiran H-7).
  const tglH7Dari = db.prepare("SELECT date('now','localtime') d").get().d;
  const tglH7Sampai = db.prepare("SELECT date('now','localtime','+7 days') d").get().d;
  const pengakhiranH7 = barisPartisi.filter(r => r.tgl_akhir !== null && r.tgl_akhir !== undefined && String(r.tgl_akhir) >= tglH7Dari && String(r.tgl_akhir) <= tglH7Sampai).length;
  // v1.4 — antrean Registrasi per tahap aktif + tugas baru PK.
  // Antrean: PK hanya antrean klien caseload dia (klien_id NULL disembunyikan
  // dari PK); Kasi/Kasubsi difilter kategori kliennya, tapi baris dengan
  // klien_id NULL tetap dihitung untuk semua peran non-PK.
  const TAHAP_REG_AKTIF = ['DITERIMA', 'VERIFIKASI_DOKUMEN', 'TERDAFTAR', 'PENJAMIN', 'LAYANAN', 'PK_DITUGASKAN'];
  let antreanWhere, antreanParams;
  if (req.user.peran === 'PK') {
    antreanWhere = 'k.pk_id = ?'; antreanParams = [String(req.user.id)]; // v1.20.1: k.pk_id TEXT di snapshot
  } else if (req.user.peran === 'KASI' || req.user.peran.startsWith('KASUBSI')) {
    const kat = req.user.seksi === 'BKA' ? 'Anak' : 'Dewasa';
    antreanWhere = '(r.klien_id IS NULL OR k.kategori = ?)'; antreanParams = [kat];
  } else {
    antreanWhere = '1=1'; antreanParams = [];
  }
  const antreanMentah = db.prepare(`SELECT r.tahap, COUNT(*) AS jumlah FROM registrasi r LEFT JOIN klien k ON k.id=r.klien_id WHERE r.tahap IN (${TAHAP_REG_AKTIF.map(() => '?').join(',')}) AND (r.klien_id IS NULL OR k.arsip_pada IS NULL) AND ${antreanWhere} GROUP BY r.tahap ORDER BY r.tahap`).all(...TAHAP_REG_AKTIF, ...antreanParams);
  // v1.48 — langkah verifikasi bukan tahap tersendiri lagi: baris lama
  // VERIFIKASI_DOKUMEN dihitung sebagai DITERIMA (data tersimpan utuh).
  const antreanRegistrasi = [];
  for (const x of antreanMentah) {
    const t = x.tahap === 'VERIFIKASI_DOKUMEN' ? 'DITERIMA' : x.tahap;
    const ada = antreanRegistrasi.find(y => y.tahap === t);
    if (ada) ada.jumlah += x.jumlah; else antreanRegistrasi.push({ tahap: t, jumlah: x.jumlah });
  }
  // Tugas baru: PK hanya miliknya; peran lain semua. 5 teratas deadline ASC.
  const tugasWhere = req.user.peran === 'PK' ? 't.pk_id = ?' : '1=1';
  const tugasParams = req.user.peran === 'PK' ? [req.user.id] : [];
  const tugasBaruJumlah = db.prepare(`SELECT COUNT(*) c FROM tugas_pk t JOIN klien k ON k.id=t.klien_id WHERE t.status='BARU' AND k.arsip_pada IS NULL AND (t.litmas_id IS NULL OR NOT EXISTS (SELECT 1 FROM litmas la WHERE la.id=CAST(t.litmas_id AS INTEGER) AND la.arsip_pada IS NOT NULL)) AND ${tugasWhere}`).get(...tugasParams).c;
  const tugasBaruItems = db.prepare(`SELECT t.id, t.jenis_tugas, t.deadline, k.nama AS klien_nama, u.nama AS pk_nama
    FROM tugas_pk t JOIN klien k ON k.id=t.klien_id LEFT JOIN users u ON u.id=t.pk_id
    WHERE t.status='BARU' AND k.arsip_pada IS NULL AND (t.litmas_id IS NULL OR NOT EXISTS (SELECT 1 FROM litmas la WHERE la.id=CAST(t.litmas_id AS INTEGER) AND la.arsip_pada IS NOT NULL)) AND ${tugasWhere} ORDER BY (t.deadline IS NULL), t.deadline ASC, t.id ASC LIMIT 5`).all(...tugasParams);
  // v1.6 — ringkasan modul baru (PAS-05/2026 + Standar Bimbingan 2016).
  const izinAktif = q(`SELECT COUNT(*) c FROM izin i JOIN klien k ON k.id=i.klien_id WHERE i.status NOT IN ('SELESAI','DITOLAK','DIBATALKAN') AND ${s.where}`, s.params).c;
  const pengawasanAktif = q(`SELECT COUNT(*) c FROM pengawasan p JOIN klien k ON k.id=p.klien_id WHERE p.status='Aktif' AND ${s.where}`, s.params).c;
  const verifikasiPencabutan = q(`SELECT COUNT(*) c FROM usulan_pencabutan up JOIN klien k ON k.id=up.klien_id WHERE up.alasan_terverifikasi=0 AND ${s.where}`, s.params).c;
  // Revisi 2 Des 2026 (Fayhsa): Litmas Selesai yang belum lolos anev.
  const litmasMenungguAnev = daftarMenungguAnev(req.user).length; // v1.31 definisi antrean 2027+
  // Revisi 2 Des 2026 (Fayhsa, dikonfirmasi 12:17 WIB): sidang yang sudah
  // diputuskan tapi finalisasi laporan belum SELESAI.
  const sidangMenungguFinalisasi = q(`SELECT COUNT(DISTINCT sg.id) c FROM sidang_tpp sg JOIN sidang_klien sk ON sk.sidang_id=sg.id JOIN klien k ON k.id=sk.klien_id WHERE ${MENUNGGU_FINALISASI_SQL} AND ${s.where}`, s.params).c;
  // Transisi tahap jatuh tempo: batas 1/4 atau 3/4 sudah lewat tanpa
  // transisi SELESAI (dihitung per klien — sama logikanya dengan
  // GET /api/transisi-jatuh-tempo, tanpa batas tanggal).
  let transisiJatuhTempo = 0;
  // v1.43 — pemindaian dari baris aktif partisi + hitungTahapMassal
  // + himpunan transisi SELESAI (dulu 3 query per klien aktif).
  {
    const tahapMassal = hitungTahapMassal(barisAktif);
    const transisiSelesai = transisiSelesaiSet();
    const hariIni = hariIniLocal();
    for (const r of barisAktif) {
      const h = tahapMassal.get(idKan(r.id));
      if (!h || !h.tahap) continue;
      const berikutnya = tahapBerikutnya(h.tahap);
      if (!berikutnya) continue;
      const batasT = berikutnya === 'LANJUTAN' ? h.batas_seperempat : h.batas_tigaperempat;
      if (!batasT || batasT > hariIni) continue;
      if (!transisiSelesai.has(`${idKan(r.id)}|${berikutnya}`)) transisiJatuhTempo++;
    }
  }
  // Peringatan rasio beban PK 1:10 (Standar Bimbingan 2016 §3i) — peringatan,
  // bukan pembatas keras.
  // v1.24 — beban PK = caseload AKTIF turunan (§2.1), bukan status tersimpan.
  // v1.43 — beban PK tetap GLOBAL seperti query lama (bukan scope
  // pengguna): dihitung dari baris aktif partisi global (cache
  // yang sama dengan scope Admin/Kepala), caseload per PK aktif.
  const bebanPKLebih = (() => {
    const globalAktif = (s.where === 'k.arsip_pada IS NULL' && !s.params.length)
      ? barisAktif
      : barisPartisiKlien({ where: 'k.arsip_pada IS NULL', params: [] }).filter(r => r.aktif);
    const hitung = new Map();
    for (const r of globalAktif) {
      const kunci = idKan(r.pk_id);
      if (kunci) hitung.set(kunci, (hitung.get(kunci) || 0) + 1);
    }
    return db.prepare("SELECT id, nama FROM users WHERE peran='PK' AND aktif=1 ORDER BY id").all()
      .map(u => ({ id: u.id, nama: u.nama, jumlah: hitung.get(idKan(u.id)) || 0 }))
      .filter(u => u.jumlah > 10)
      .sort((a, b) => b.jumlah - a.jumlah);
  })();
  // v1.9 — Data Perlu Perbaikan: antrean baris manual yang menunggu
  // diverifikasi + klien/Litmas impor yang PK-nya masih kosong.
  // v1.26 — hitungan mengikuti akun login (rancangan §2): PK hanya
  // menghitung baris yang menjadi bagiannya. perbaikanTotal = semua
  // baris terlihat user itu (semua status) untuk subjudul kartu.
  const scPerb = perbaikanScopeWhere(req.user, 'p');
  const perbaikanMenunggu = q(`SELECT COUNT(*) c FROM perbaikan_data p WHERE p.status='MENUNGGU' AND ${scPerb.where}`, scPerb.params).c;
  const perbaikanTotal = q(`SELECT COUNT(*) c FROM perbaikan_data p WHERE ${scPerb.where}`, scPerb.params).c;
  const pkKosong = {
    klien: barisPartisi.filter(r => r.pk_id === null || r.pk_id === undefined).length,
    litmas: q(`SELECT COUNT(*) c FROM litmas l JOIN klien k ON k.id=l.klien_id WHERE l.pk_id IS NULL AND l.arsip_pada IS NULL AND ${s.where}`, s.params).c,
  };
  // v1.11 — Alur Otomatis: menunggu jadwal sidang + butuh perhatian.
  const scAlur = alurScopeWhere(req.user, 'a');
  const alurMenungguJadwal = q(`SELECT COUNT(*) c FROM alur_kasus a WHERE ${tahapAlurTurunanSQL('a')}='ANTRIAN_TPP' AND a.status='BERJALAN' AND ${scAlur.where}`, scAlur.params).c;
  const alurPerluPerhatian = butuhPerhatianAlur(req.user).length;
  // v1.22 (09:16) — ringkasan Dewasa vs Anak (total + aktif vs berakhir
  // per kategori, definisi aktif baru §2.1 incl. Q7; mengikuti scope
  // peran yang sama dengan angka utama di atas).
  const perKategori = {};
  for (const kat of ['Dewasa', 'Anak']) {
    const ringkasKat = ringkasPartisi(barisPartisi.filter(r => r.kategori === kat));
    perKategori[kat] = {
      total: ringkasKat.total,
      aktif: ringkasKat.aktif,
      berakhir: ringkasKat.berakhir,
      pembimbingan_berakhir: ringkasKat.pembimbingan_berakhir,
      bebas_murni: ringkasKat.bebas_murni,
      belum_aktif: ringkasKat.belum_aktif,
      litmas_saja: ringkasKat.litmas_saja,
    };
  }
  res.json({ totalKlien, klienAktif, klienBerakhir, klienPembimbinganBerakhir, klienBebasMurni, klienBelumAktif, klienLitmasSaja, klienAktifTerverifikasi, perKategori, residivisData, residivisGanda, litmasJalan, litmasDeadline, jadwalHariIni, akhirBimbingan, akhirBimbinganJumlah, wajlapTanpaTglMulai, litmasRincian, pengakhiranH7, antreanRegistrasi, tugasBaru: { jumlah: tugasBaruJumlah, items: tugasBaruItems }, izinAktif, pengawasanAktif, verifikasiPencabutan, litmasMenungguAnev, sidangMenungguFinalisasi, transisiJatuhTempo, bebanPKLebih, perbaikanMenunggu, perbaikanTotal, pkKosong, alurMenungguJadwal, alurPerluPerhatian });
});

// ---------- Referensi (Master Data) ----------
const REF_TABLES = {
  provinsi: { table: 'provinsi', cols: ['nama'] },
  kota: { table: 'kota', cols: ['nama', 'provinsi_id'] },
  kecamatan: { table: 'kecamatan', cols: ['nama', 'kota_id'] },
  kelurahan: { table: 'kelurahan', cols: ['nama', 'kecamatan_id'] },
  lapas: { table: 'lapas', cols: ['nama', 'kota'] },
  rutan: { table: 'rutan', cols: ['nama', 'kota'] },
  tindak_pidana: { table: 'tindak_pidana', cols: ['nama', 'pasal_lama', 'pasal_baru', 'kategori'] },
  jenis_program: { table: 'jenis_program', cols: ['kode', 'nama', 'deskripsi'] },
  jenis_litmas: { table: 'jenis_litmas', cols: ['kode', 'nama', 'hari_kerja', 'tahap', 'kategori'] },
  mitra: { table: 'mitra', cols: ['nama', 'jenis', 'alamat', 'kecamatan_id'] },
};
app.get('/api/ref/alasan-pencabutan', requireAuth, (req, res) => {
  // Alasan pencabutan (Permenkumham 7/2022 Pasal 139) — daftar tetap.
  res.json([
    'Menimbulkan keresahan di masyarakat',
    'Tidak wajib lapor 3 kali berturut-turut',
    'Tidak melaporkan perubahan alamat',
    'Tidak mengikuti/mematuhi program pembimbingan Bapas',
    'Klien pelimpahan tidak hadir/tidak teregistrasi 30 hari sejak surat pelimpahan diterbitkan',
  ]);
});
// v1.33 — menu Laporan & Statistik khusus PK hanya kebutuhan PK yang
// login (aturan Fayhsa 12 Des 2026 14:13 WIB): rekap per PK, Buku
// Register, Penutupan + Dasar Hukum, rekap per seksi, dan tabel rekap
// per kecamatan tidak untuk PK — ditegakkan di server, bukan hanya UI.
// Pejabat/Registrasi/Admin TU tetap melihat menu lengkap.
function tolakPKLaporan(req, res) {
  if (req.user.peran !== 'PK') return false;
  res.status(403).json({ error: 'Bagian laporan ini khusus pejabat, Registrasi, dan Admin TU.' });
  return true;
}
app.get('/api/dasar-hukum', requireAuth, (req, res) => {
  if (tolakPKLaporan(req, res)) return;
  // Dasar hukum Monalisa v1.3 (SE 208 / PAS-147.OT.02.02/2025).
  res.json([
    { nama: 'UU Sistem Peradilan Pidana Anak', nomor: 'UU 11/2012', tahun: 2012, keterangan: 'Peradilan anak, diversi, dan pendampingan anak berhadapan dengan hukum' },
    { nama: 'UU Pemasyarakatan', nomor: 'UU 22/2022', tahun: 2022, keterangan: 'Penyelenggaraan pemasyarakatan; Bapas dan pembimbingan klien' },
    { nama: 'KUHP', nomor: 'UU 1/2023', tahun: 2023, keterangan: 'Pidana pengawasan dan pidana kerja sosial (Pasal 75-77, 85)' },
    { nama: 'UU Penyesuaian Pidana', nomor: 'UU 1/2026', tahun: 2026, keterangan: 'Penyesuaian pidana dan tindakan terhadap KUHP baru' },
    { nama: 'KUHAP', nomor: 'UU 20/2025', tahun: 2025, keterangan: 'Hukum acara pidana; jalur Litmas dan pendampingan' },
    { nama: 'PP Pembinaan dan Pembimbingan Warga Binaan Pemasyarakatan', nomor: 'PP 31/1999', tahun: 1999, keterangan: 'Pembinaan dan pembimbingan warga binaan pemasyarakatan' },
    { nama: 'Permenkumham tentang Syarat dan Tata Cara Pemberian Hak Integrasi', nomor: 'Permenkumham 03/2018 jo. 16/2023', tahun: 2018, keterangan: 'Remisi, asimilasi, cuti mengunjungi keluarga, PB, CMB, dan CB' },
    { nama: 'Peraturan Menteri Imigrasi dan Pemasyarakatan', nomor: 'Permen Imipas 1/2024', tahun: 2024, keterangan: 'Ketentuan penyelenggaraan pemasyarakatan' },
    { nama: 'Standar Registrasi Klien Pemasyarakatan', nomor: 'Kepdirjen PAS-147.OT.02.02/2025', tahun: 2025, keterangan: 'Registrasi berbasis klien; 3 Buku Register (Dewasa, Anak, Anak < 12 tahun)' },
    { nama: 'Pedoman Pengawasan Program Pembimbingan Klien', nomor: 'Kepdirjen PAS-05.OT.02.02/2026', tahun: 2026, keterangan: 'Pengawasan program pembimbingan klien Bapas' },
    { nama: 'Mekanisme Registrasi Klien dan Litmas', nomor: 'SE PAS-208.UM.01.01/2026', tahun: 2026, keterangan: 'Mekanisme registrasi klien dan Litmas (ditetapkan 24 Jun 2026)' },
    { nama: 'Penguatan Tata Kelola Litmas', nomor: 'SE PAS-1736.PK.07.01/2026', tahun: 2026, keterangan: 'Litmas paling lama 7 hari kerja (dewasa) dan 3 hari kerja (anak)' },
    { nama: 'SOP Permohonan Izin Keluar Negeri pada Bapas', nomor: 'SOP PAS-08.OT.02.02/2026', tahun: 2026, keterangan: 'Alur izin luar negeri di Bapas (lampiran Pedoman Pengawasan PAS-05/2026)' },
    { nama: 'SOP Permohonan Izin Keluar Negeri pada Kanwil', nomor: 'SOP PAS-12.OT.02.02/2026', tahun: 2026, keterangan: 'Alur izin luar negeri di Kanwil (lampiran Pedoman Pengawasan PAS-05/2026)' },
    { nama: 'SOP Permohonan Izin Keluar Negeri pada Ditjenpas', nomor: 'SOP PAS-11.OT.02.02/2026', tahun: 2026, keterangan: 'Alur izin luar negeri di Ditjenpas (lampiran Pedoman Pengawasan PAS-05/2026)' },
    // v1.6: Standar Bimbingan Klien Pemasyarakatan — nomor keputusan
    // DIHAPUS dari data atas permintaan Fayhsa (2 Des 2026); hanya judul +
    // tahun yang dicantumkan.
    { nama: 'Standar Bimbingan Klien Pemasyarakatan', nomor: '', tahun: 2016, keterangan: 'Standar operasional pembimbingan: tahapan 0–1/4, 1/4–3/4, 3/4–selesai; re-assessment tiap tahap; after care maks 6 bulan; rasio 1 PK : 10 klien' },
  ]);
});
// ---------- Referensi baru v1.5 (tabel ref_*) ----------
// Rute spesifik ini HARUS terdaftar sebelum rute generik /api/ref/:type di
// bawah (Express mencocokkan berdasarkan urutan pendaftaran).
const REF_BARU = {
  // v1.44 — kolom dua lapis di akhir daftar (indeks lama tidak bergeser).
  'tindak-pidana': { table: 'ref_tindak_pidana', cols: ['perkara', 'pasal', 'undang_undang', 'aturan_uu', 'pasal_uu_perkara', 'kategori', 'kategori_nama', 'tindak_pidana', 'perlu_dilengkapi', 'nama_baku', 'dasar_hukum', 'ayat', 'status', 'berlaku_mulai', 'berlaku_selesai'], order: 'id', searchCols: ['perkara', 'pasal', 'undang_undang', 'tindak_pidana', 'pasal_uu_perkara', 'nama_baku'] },
  'upt-aph': { table: 'ref_upt_aph', cols: ['nama', 'jenis'], order: 'nama', searchCols: ['nama'] },
  'pendidikan': { table: 'ref_pendidikan', cols: ['nama', 'urutan'], order: 'urutan, id', searchCols: ['nama'] },
  'pekerjaan': { table: 'ref_pekerjaan', cols: ['nama'], order: 'nama', searchCols: ['nama'] },
  'hubungan': { table: 'ref_hubungan', cols: ['nama'], order: 'id', searchCols: ['nama'] },
  'jenis-litmas': { table: 'ref_jenis_litmas', cols: ['kelompok', 'jenis', 'kode', 'nama_litmas'], order: 'kelompok, id', searchCols: ['jenis', 'kode', 'nama_litmas'] },
  // v1.22 — penerbit dasar hukum (Q4): dikelola ADMIN_TU lewat Data Referensi.
  'penerbit-dasar-hukum': { table: 'ref_penerbit_dasar_hukum', cols: ['nama'], order: 'id', searchCols: ['nama'] },
};
const REF_BARU_ROLES = ['KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'ADMIN_TU'];
// v1.7 — duplikat referensi (case-insensitive) ditolak dengan pesan jelas.
// tindak-pidana: kunci = pasal + undang-undang; jenis-litmas: kunci = kode
// (bila ada) atau jenis + kelompok; sisanya: kunci = nama.
function cekDuplikatRef(key, cfg, b, excludeId) {
  const norm = s => String(s || '').trim().toLowerCase();
  if (key === 'tindak-pidana') {
    const pasal = norm(b.pasal), uu = norm(b.undang_undang);
    if (!pasal && !uu) return null;
    // v1.44 — kunci alami termasuk ayat (Pasal 81 ayat (1) historis dan
    // ayat (2) aktif hidup berdampingan); baris NONAKTIF salah catat
    // tidak menghalangi baris koreksinya.
    const dupe = db.prepare(`SELECT id FROM ref_tindak_pidana WHERE LOWER(TRIM(COALESCE(pasal,'')))=LOWER(TRIM(?)) AND LOWER(TRIM(COALESCE(undang_undang,'')))=LOWER(TRIM(?)) AND LOWER(TRIM(COALESCE(ayat,'')))=LOWER(TRIM(?)) AND COALESCE(status,'AKTIF')<>'NONAKTIF' AND id<>?`).get(b.pasal || '', b.undang_undang || '', b.ayat || '', excludeId || 0);
    return dupe ? 'Sudah ada pasal ' + (b.pasal || '') + ' ' + (b.undang_undang || '') + ' di referensi tindak pidana.' : null;
  }
  if (key === 'jenis-litmas') {
    const kode = norm(b.kode);
    if (kode) {
      const dupe = db.prepare(`SELECT id FROM ref_jenis_litmas WHERE LOWER(TRIM(kode))=LOWER(TRIM(?)) AND id<>?`).get(b.kode, excludeId || 0);
      if (dupe) return 'Kode Litmas ' + b.kode + ' sudah ada.';
    }
    const jenis = norm(b.jenis), kel = norm(b.kelompok);
    if (jenis && kel) {
      const dupe = db.prepare(`SELECT id FROM ref_jenis_litmas WHERE LOWER(TRIM(jenis))=LOWER(TRIM(?)) AND LOWER(TRIM(COALESCE(kelompok,'')))=LOWER(TRIM(?)) AND id<>?`).get(b.jenis, b.kelompok || '', excludeId || 0);
      if (dupe) return 'Jenis Litmas "' + b.jenis + '" (' + (b.kelompok || '') + ') sudah ada.';
    }
    return null;
  }
  const nama = norm(b.nama);
  if (!nama) return null;
  const dupe = db.prepare(`SELECT id FROM ${cfg.table} WHERE LOWER(TRIM(nama))=LOWER(TRIM(?)) AND id<>?`).get(b.nama, excludeId || 0);
  return dupe ? 'Nama "' + b.nama + '" sudah ada di ' + key + '.' : null;
}
// v1.7 fix (2 Des 2026): jangan sisipkan NULL eksplisit untuk kolom yang
// punya DEFAULT di skema — biarkan default DB berlaku. Khusus kolom
// 'urutan' (ref_pendidikan): isi otomatis MAX(urutan)+1 supaya baris baru
// jatuh di akhir urutan. Dipakai handler POST referensi (per-key + generik).
function isiDefaultRef(table, cols, vals) {
  const info = db.prepare(`PRAGMA table_info(${table})`).all();
  const berDefault = new Set(info.filter(c => c.dflt_value !== null && c.dflt_value !== undefined).map(c => c.name));
  const outCols = [], outVals = [];
  cols.forEach((c, i) => {
    const v = vals[i];
    const kosong = v === null || v === undefined || v === '';
    if (kosong && c === 'urutan') {
      const mx = db.prepare(`SELECT MAX(urutan) m FROM ${table}`).get().m;
      outCols.push(c);
      outVals.push((mx === null || mx === undefined ? 0 : mx) + 1);
    } else if (kosong && berDefault.has(c)) {
      // Kolom punya DEFAULT di skema (mis. ref_upt_aph.jenis='APH',
      // jenis_litmas.hari_kerja=7) → jangan disertakan di INSERT,
      // biarkan SQLite mengisi default-nya.
    } else {
      outCols.push(c);
      outVals.push(v);
    }
  });
  return { cols: outCols, vals: outVals };
}
for (const [key, cfg] of Object.entries(REF_BARU)) {
  app.get(`/api/ref/${key}`, requireAuth, requireMatrix('referensi', 'lihat'), (req, res) => {
    const q = (req.query.q || '').trim();
    const filterKolom = { 'tindak-pidana': ['kategori', 'undang_undang', 'perlu_dilengkapi', 'status', 'dasar_hukum'], 'upt-aph': ['jenis'], 'jenis-litmas': ['kelompok'] };
    let sqlWhere = '1=1', sqlParams = [];
    if (q) {
      sqlWhere += ' AND (' + cfg.searchCols.map(c => `${c} LIKE ?`).join(' OR ') + ')';
      sqlParams = cfg.searchCols.map(() => `%${q}%`);
    }
    for (const col of (filterKolom[key] || [])) {
      if (req.query[col] !== undefined && req.query[col] !== '') { sqlWhere += ` AND ${col} = ?`; sqlParams.push(req.query[col]); }
    }
    // v1.44 — autocomplete form (untuk_form=1): bawaan hanya AKTIF
    // (2026+); ketik nomor pasal lama tetap menemukan baris HISTORIS
    // pasal itu (berlabel + padanan di respons), NONAKTIF tidak pernah
    // ditawarkan. Menu Data Referensi tanpa param ini tetap melihat
    // semua lapis.
    let urutan = cfg.order;
    if (key === 'tindak-pidana' && req.query.untuk_form === '1') {
      if (/^\d+[A-Za-z]?$/.test(q)) {
        sqlWhere += " AND (COALESCE(status,'AKTIF')='AKTIF' OR (status='HISTORIS' AND UPPER(COALESCE(pasal,''))=UPPER(?)))";
        sqlParams.push(q);
      } else {
        sqlWhere += " AND COALESCE(status,'AKTIF')='AKTIF'";
      }
      urutan = "CASE COALESCE(status,'AKTIF') WHEN 'AKTIF' THEN 0 WHEN 'HISTORIS' THEN 1 ELSE 2 END, id";
    }
    const total = db.prepare(`SELECT COUNT(*) c FROM ${cfg.table} WHERE ${sqlWhere}`).get(...sqlParams).c;
    // v1.44 — lengkapi padanan (pasal aktif padanan baris historis).
    const lengkapiPadanan = (rows) => {
      if (key !== 'tindak-pidana') return rows;
      const ids = [...new Set(rows.map(r => r.padanan_id).filter(Boolean))];
      const peta = new Map();
      if (ids.length) {
        for (const p of db.prepare(`SELECT id, pasal, ayat, undang_undang, nama_baku, status FROM ref_tindak_pidana WHERE id IN (${ids.map(() => '?').join(',')})`).all(...ids)) peta.set(Number(p.id), p);
      }
      return rows.map(r => {
        const p = r.padanan_id ? peta.get(Number(r.padanan_id)) : null;
        return { ...r, padanan_pasal: p ? p.pasal : null, padanan_ayat: p ? p.ayat : null,
          padanan_undang_undang: p ? p.undang_undang : null, padanan_nama_baku: p ? p.nama_baku : null };
      });
    };
    if (req.query.page == null && req.query.limit == null) {
      const rows = db.prepare(`SELECT * FROM ${cfg.table} WHERE ${sqlWhere} ORDER BY ${urutan} LIMIT 500`).all(...sqlParams);
      return res.json({ rows: lengkapiPadanan(rows), total, page: 1, limit: 500, totalPages: 1 });
    }
    const { page, limit, offset } = pageParams(req);
    const rows = db.prepare(`SELECT * FROM ${cfg.table} WHERE ${sqlWhere} ORDER BY ${urutan} LIMIT ? OFFSET ?`).all(...sqlParams, limit, offset);
    res.json({ rows: lengkapiPadanan(rows), total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) });
  });
  app.post(`/api/ref/${key}`, requireAuth, requireMatrix('referensi', 'buat', ...REF_BARU_ROLES), (req, res) => {
    const b = req.body || {};
    const dupe = cekDuplikatRef(key, cfg, b, null);
    if (dupe) return res.status(400).json({ error: dupe });
    const vals = cfg.cols.map(c => b[c] ?? null);
    if (!vals[0] && !vals[1]) return res.status(400).json({ error: 'Nama/perkara wajib diisi' });
    if (key === 'tindak-pidana') {
      if (vals[5] !== null && vals[5] !== undefined && vals[5] !== '') {
        vals[5] = Number(vals[5]);
        vals[6] = KATEGORI_TP[String(vals[5])] || vals[6] || null;
      }
      vals[8] = (!vals[5] || !vals[7]) ? 1 : 0;
      // v1.44 — baris baru petugas masuk lapis yang benar.
      vals[9] = vals[9] || vals[7] || vals[0] || null;
      vals[10] = vals[10] || (vals[2] === 'KUHP' ? 'KUHP_LAMA' : vals[2] === 'UU No. 1 Tahun 2023' ? 'KUHP_BARU' : 'UU_KHUSUS');
      vals[12] = vals[12] || (vals[10] === 'KUHP_LAMA' ? 'HISTORIS' : 'AKTIF');
    }
    try {
      const ins = isiDefaultRef(cfg.table, cfg.cols, vals);
      const info = db.prepare(`INSERT INTO ${cfg.table} (${ins.cols.join(',')}) VALUES (${ins.cols.map(() => '?').join(',')})`).run(...ins.vals);
      if (key === 'tindak-pidana') petaNamaTP = null;
      res.json({ ok: true, id: info.lastInsertRowid });
    } catch (e) { console.error('POST /api/ref simpan gagal:', e); res.status(400).json({ error: 'Gagal menyimpan data referensi. Kemungkinan data sudah ada — periksa kembali atau hubungi Admin TU.' }); }
  });
  app.put(`/api/ref/${key}/:id`, requireAuth, requireMatrix('referensi', 'ubah', ...REF_BARU_ROLES), (req, res) => {
    const b = req.body || {};
    const lama = db.prepare(`SELECT * FROM ${cfg.table} WHERE id=?`).get(req.params.id);
    if (!lama) return res.status(404).json({ error: 'Data tidak ditemukan' });
    const vals = cfg.cols.map(c => (b[c] !== undefined ? b[c] : lama[c]));
    // Cek duplikat terhadap nilai gabungan (body + nilai lama) agar update
    // sebagian tetap terperiksa.
    const gabung = {}; cfg.cols.forEach((c, i) => { gabung[c] = vals[i]; });
    const dupe = cekDuplikatRef(key, cfg, gabung, req.params.id);
    if (dupe) return res.status(400).json({ error: dupe });
    if (key === 'tindak-pidana') {
      if (vals[5] !== null && vals[5] !== undefined && vals[5] !== '') {
        vals[5] = Number(vals[5]);
        vals[6] = KATEGORI_TP[String(vals[5])] || vals[6] || null;
      }
      vals[8] = (!vals[5] || !vals[7]) ? 1 : 0;
      vals[9] = vals[9] || vals[7] || vals[0] || null;
      vals[10] = vals[10] || (vals[2] === 'KUHP' ? 'KUHP_LAMA' : vals[2] === 'UU No. 1 Tahun 2023' ? 'KUHP_BARU' : 'UU_KHUSUS');
      vals[12] = vals[12] || (vals[10] === 'KUHP_LAMA' ? 'HISTORIS' : 'AKTIF');
    }
    db.prepare(`UPDATE ${cfg.table} SET ${cfg.cols.map(c => `${c}=?`).join(',')} WHERE id=?`).run(...vals, req.params.id);
    if (key === 'tindak-pidana') petaNamaTP = null;
    res.json({ ok: true });
  });
  app.delete(`/api/ref/${key}/:id`, requireAuth, requireMatrix('referensi', 'hapus', ...REF_BARU_ROLES), (req, res) => {
    try { db.prepare(`DELETE FROM ${cfg.table} WHERE id=?`).run(req.params.id); if (key === 'tindak-pidana') petaNamaTP = null; res.json({ ok: true }); }
    catch (e) { res.status(400).json({ error: 'Tidak bisa dihapus: masih dipakai data lain' }); }
  });
}
app.get('/api/ref/tindak-pidana/meta', requireAuth, (req, res) => {
  const kategori = db.prepare('SELECT kategori, COUNT(*) jumlah FROM ref_tindak_pidana GROUP BY kategori ORDER BY kategori').all();
  const uu = db.prepare("SELECT undang_undang, COUNT(*) jumlah FROM ref_tindak_pidana WHERE undang_undang IS NOT NULL AND undang_undang<>'' GROUP BY undang_undang ORDER BY jumlah DESC").all();
  const total = db.prepare('SELECT COUNT(*) c FROM ref_tindak_pidana').get().c;
  const perluDilengkapi = db.prepare('SELECT COUNT(*) c FROM ref_tindak_pidana WHERE perlu_dilengkapi=1').get().c;
  const perStatus = db.prepare('SELECT dasar_hukum, status, COUNT(*) jumlah FROM ref_tindak_pidana GROUP BY dasar_hukum, status ORDER BY dasar_hukum, status').all();
  res.json({ kategori, uu, total, perluDilengkapi, kategoriNama: KATEGORI_TP, perStatus });
});
app.get('/api/ref/jenis-litmas/meta', requireAuth, (req, res) => {
  const kelompok = db.prepare('SELECT kelompok, COUNT(*) jumlah FROM ref_jenis_litmas GROUP BY kelompok ORDER BY kelompok').all();
  const total = db.prepare('SELECT COUNT(*) c FROM ref_jenis_litmas').get().c;
  const tanpaKode = db.prepare("SELECT COUNT(*) c FROM ref_jenis_litmas WHERE kode IS NULL OR kode=''").get().c;
  res.json({ kelompok, total, tanpaKode });
});
app.get('/api/ref/:type', requireAuth, requireMatrix('referensi', 'lihat'), (req, res) => {
  const r = REF_TABLES[req.params.type];
  if (!r) return res.status(404).json({ error: 'Referensi tidak dikenal' });
  const rows = db.prepare(`SELECT * FROM ${r.table} ORDER BY id`).all();
  res.json(rows);
});
app.post('/api/ref/:type', requireAuth, requireMatrix('referensi', 'buat', ...REF_BARU_ROLES), (req, res) => {
  const r = REF_TABLES[req.params.type];
  if (!r) return res.status(404).json({ error: 'Referensi tidak dikenal' });
  const vals = r.cols.map(c => req.body[c] ?? null);
  if (!vals[0]) return res.status(400).json({ error: 'Nama/kode wajib diisi' });
  const ins = isiDefaultRef(r.table, r.cols, vals);
  const info = db.prepare(`INSERT INTO ${r.table} (${ins.cols.join(',')}) VALUES (${ins.cols.map(() => '?').join(',')})`).run(...ins.vals);
  res.json({ ok: true, id: info.lastInsertRowid });
});
// v1.15 — PUT generik untuk jenis lama (dipakai editor tab Referensi).
// Sebelum v1.15 jenis lama hanya bisa tambah + hapus; ubah tidak ada.
app.put('/api/ref/:type/:id', requireAuth, requireMatrix('referensi', 'ubah', ...REF_BARU_ROLES), (req, res) => {
  const r = REF_TABLES[req.params.type];
  if (!r) return res.status(404).json({ error: 'Referensi tidak dikenal' });
  const lama = db.prepare(`SELECT * FROM ${r.table} WHERE id=?`).get(req.params.id);
  if (!lama) return res.status(404).json({ error: 'Data tidak ditemukan' });
  const vals = r.cols.map(c => (req.body[c] !== undefined ? req.body[c] : lama[c]));
  if (!vals[0]) return res.status(400).json({ error: 'Nama/kode wajib diisi' });
  db.prepare(`UPDATE ${r.table} SET ${r.cols.map(c => `${c}=?`).join(',')} WHERE id=?`).run(...vals, req.params.id);
  res.json({ ok: true });
});
app.delete('/api/ref/:type/:id', requireAuth, requireMatrix('referensi', 'hapus', ...REF_BARU_ROLES), (req, res) => {
  const r = REF_TABLES[req.params.type];
  if (!r) return res.status(404).json({ error: 'Referensi tidak dikenal' });
  try { db.prepare(`DELETE FROM ${r.table} WHERE id=?`).run(req.params.id); res.json({ ok: true }); }
  catch (e) { res.status(400).json({ error: 'Tidak bisa dihapus: masih dipakai data lain' }); }
});

// ---------- Manajemen User (v1.7: ditegakkan lewat matriks hak akses) ----------
// v1.14 — normalisasi kolom pegawai (pangkat_golongan/jabatan/bagian):
// string, trim, maks 100 karakter; kosong = NULL (tampil '—' di daftar).
function kolomPegawai(v) {
  if (v === undefined || v === null) return null;
  const s = String(v).trim().slice(0, 100);
  return s === '' ? null : s;
}
app.get('/api/users', requireAuth, requireMatrix('users', 'lihat', 'KEPALA', 'ADMIN_TU'), (req, res) => {
  // v1.10 — tiap user ikut membawa daftar fungsi tugas yang dipegang
  // (manual + otomatis dari jabatan), dipakai chip fungsi di Manajemen User.
  res.json(db.prepare('SELECT id,username,nip,nama,peran,seksi,jabatan_fungsional,pangkat_golongan,jabatan,bagian,no_telp,email_google,aktif,must_change_password,created_at FROM users ORDER BY id').all().map(u => ({ ...u, peran_label: PERAN_LABEL[u.peran], fungsi: fungsiYangDipegang(u.id) })));
});
app.post('/api/users', requireAuth, requireAdminTuSaja('buat'), (req, res) => { // v1.47 Kepala hanya melihat
  const { username, password, nama, peran, seksi, jabatan_fungsional, nip, pangkat_golongan, jabatan, bagian, no_telp, email_google } = req.body || {};
  if (!username || !password || !nama || !peran) return res.status(400).json({ error: 'Username, password, nama, dan peran wajib diisi' });
  // v1.13 — NIP wajib untuk user baru (login pakai NIP); harus unik.
  const nipBaru = nip !== undefined && nip !== null ? String(nip).trim() : '';
  if (!nipBaru) return res.status(400).json({ error: 'NIP wajib diisi untuk user baru (login memakai NIP)' });
  if (db.prepare('SELECT id FROM users WHERE nip=?').get(nipBaru)) return res.status(400).json({ error: 'NIP sudah dipakai user lain' });
  if (String(password).length < 6) return res.status(400).json({ error: 'Password awal minimal 6 karakter' });
  if (!PERAN_ALL.includes(peran)) return res.status(400).json({ error: 'Peran tidak dikenal' });
  if (seksi && !['UMUM', 'BKD', 'BKA'].includes(seksi)) return res.status(400).json({ error: 'Seksi harus UMUM, BKD, atau BKA' });
  // v1.11 — jabatan fungsional hanya bermakna untuk PK (jenjang anev §4);
  // kosong = PK Pertama.
  let jab = null;
  if (peran === 'PK' && jabatan_fungsional) {
    if (!JABATAN_FUNGSIONAL.includes(jabatan_fungsional)) return res.status(400).json({ error: 'jabatan_fungsional tidak dikenal' });
    jab = jabatan_fungsional;
  }
  // v1.14 — pangkat/golongan, jabatan, bagian: string, trim, maks 100 karakter.
  const pgBaru = kolomPegawai(pangkat_golongan);
  const jbBaru = kolomPegawai(jabatan);
  const bgBaru = kolomPegawai(bagian);
  // v1.30 — No. HP (WhatsApp) PK: dinormalisasi 62xxx; tidak valid ditolak.
  let noTelpBaru = null;
  if (no_telp !== undefined && no_telp !== null && String(no_telp).trim() !== '') {
    noTelpBaru = fonnte.normalisasiNoTelp(no_telp);
    if (!noTelpBaru) return res.status(400).json({ error: 'Nomor HP (WhatsApp) tidak valid — gunakan nomor HP Indonesia, contoh 0812xxxxxxxx.' });
  }
  // v1.37 — Email Google (untuk berbagi draft sprint): opsional,
  // format email sederhana; tidak valid ditolak ramah.
  let emailGoogleBaru = null;
  if (email_google !== undefined && email_google !== null && String(email_google).trim() !== '') {
    emailGoogleBaru = sprintApps.normalisasiEmailGoogle(email_google);
    if (!emailGoogleBaru) return res.status(400).json({ error: 'Email Google tidak valid — isi alamat email lengkap, contoh nama@gmail.com.' });
  }
  try {
    const info = db.prepare('INSERT INTO users (username,nip,password_hash,nama,peran,seksi,jabatan_fungsional,pangkat_golongan,jabatan,bagian,no_telp,email_google,must_change_password) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1)').run(username.trim(), nipBaru, bcrypt.hashSync(password, 10), nama.trim(), peran, seksi || 'UMUM', jab, pgBaru, jbBaru, bgBaru, noTelpBaru, emailGoogleBaru);
    res.json({ ok: true, id: info.lastInsertRowid });
  } catch (e) { res.status(400).json({ error: 'Username sudah dipakai' }); }
});
app.put('/api/users/:id', requireAuth, requireAdminTuSaja('ubah'), (req, res) => { // v1.47
  const target = db.prepare('SELECT * FROM users WHERE id=?').get(req.params.id);
  if (!target) return res.status(404).json({ error: 'User tidak ditemukan' });
  const { nama, peran, seksi, aktif, jabatan_fungsional, nip, pangkat_golongan, jabatan, bagian, no_telp, email_google } = req.body || {};
  const namaBaru = nama !== undefined ? String(nama).trim() : target.nama;
  const peranBaru = peran !== undefined ? peran : target.peran;
  const seksiBaru = seksi !== undefined ? seksi : target.seksi;
  const aktifBaru = aktif !== undefined ? (aktif ? 1 : 0) : target.aktif;
  // v1.13 — NIP bisa diisi/diubah Admin (kosong = belum diisi; user lama
  // tanpa NIP tetap login pakai Username sampai NIP-nya diisi). Harus unik.
  let nipBaru = target.nip || null;
  if (nip !== undefined) {
    nipBaru = nip !== null && String(nip).trim() !== '' ? String(nip).trim() : null;
    if (nipBaru && db.prepare('SELECT id FROM users WHERE nip=? AND id<>?').get(nipBaru, req.params.id)) return res.status(400).json({ error: 'NIP sudah dipakai user lain' });
  }
  // v1.11 — jabatan fungsional hanya untuk PK; bila peran bukan PK, dikosongkan.
  let jabBaru = target.jabatan_fungsional || null;
  if (jabatan_fungsional !== undefined) {
    if (jabatan_fungsional && !JABATAN_FUNGSIONAL.includes(jabatan_fungsional)) return res.status(400).json({ error: 'jabatan_fungsional tidak dikenal' });
    jabBaru = jabatan_fungsional || null;
  }
  if (peranBaru !== 'PK') jabBaru = null;
  // v1.14 — pangkat/golongan, jabatan, bagian: bila field dikirim, simpan
  // (kosong = NULL); bila tidak dikirim, pertahankan nilai lama.
  const pgBaru = pangkat_golongan !== undefined ? kolomPegawai(pangkat_golongan) : (target.pangkat_golongan || null);
  const jbBaru = jabatan !== undefined ? kolomPegawai(jabatan) : (target.jabatan || null);
  const bgBaru = bagian !== undefined ? kolomPegawai(bagian) : (target.bagian || null);
  // v1.30 — No. HP (WhatsApp): bila dikirim, normalisasi 62xxx; kosong =
  // dikosongkan; tidak valid ditolak dengan pesan ramah.
  let noTelpBaru = target.no_telp || null;
  if (no_telp !== undefined) {
    if (no_telp === null || String(no_telp).trim() === '') noTelpBaru = null;
    else {
      noTelpBaru = fonnte.normalisasiNoTelp(no_telp);
      if (!noTelpBaru) return res.status(400).json({ error: 'Nomor HP (WhatsApp) tidak valid — gunakan nomor HP Indonesia, contoh 0812xxxxxxxx.' });
    }
  }
  // v1.37 — Email Google: bila dikirim, validasi + normalisasi huruf
  // kecil; kosong = dikosongkan; tidak dikirim = pertahankan lama.
  let emailGoogleBaru = target.email_google || null;
  if (email_google !== undefined) {
    if (email_google === null || String(email_google).trim() === '') emailGoogleBaru = null;
    else {
      emailGoogleBaru = sprintApps.normalisasiEmailGoogle(email_google);
      if (!emailGoogleBaru) return res.status(400).json({ error: 'Email Google tidak valid — isi alamat email lengkap, contoh nama@gmail.com.' });
    }
  }
  if (!namaBaru) return res.status(400).json({ error: 'Nama wajib diisi' });
  if (!PERAN_ALL.includes(peranBaru)) return res.status(400).json({ error: 'Peran tidak dikenal' });
  if (!['UMUM', 'BKD', 'BKA'].includes(seksiBaru)) return res.status(400).json({ error: 'Seksi harus UMUM, BKD, atau BKA' });
  const saya = Number(req.params.id) === Number(req.user.id);
  // Pengaman: jangan sampai tidak ada lagi Admin TU aktif yang bisa
  // mengelola sistem (matriks mensyaratkan ADMIN_TU tetap bisa masuk).
  const adminAktif = db.prepare("SELECT COUNT(*) c FROM users WHERE peran='ADMIN_TU' AND aktif=1").get().c;
  const targetAdalahSatuSatunyaAdmin = target.peran === 'ADMIN_TU' && target.aktif === 1 && adminAktif <= 1;
  if (saya && peranBaru !== req.user.peran) return res.status(400).json({ error: 'Anda tidak bisa mengubah peran Anda sendiri' });
  if (saya && !aktifBaru) return res.status(400).json({ error: 'Anda tidak bisa menonaktifkan akun Anda sendiri' });
  if (targetAdalahSatuSatunyaAdmin && !aktifBaru) return res.status(400).json({ error: 'Ditolak: ini satu-satunya Admin TU aktif — buat Admin TU lain dulu sebelum menonaktifkan' });
  if (targetAdalahSatuSatunyaAdmin && peranBaru !== 'ADMIN_TU') return res.status(400).json({ error: 'Ditolak: ini satu-satunya Admin TU aktif — buat Admin TU lain dulu sebelum mengubah perannya' });
  db.prepare('UPDATE users SET nama=?, peran=?, seksi=?, aktif=?, jabatan_fungsional=?, nip=?, pangkat_golongan=?, jabatan=?, bagian=?, no_telp=?, email_google=? WHERE id=?').run(namaBaru, peranBaru, seksiBaru, aktifBaru, jabBaru, nipBaru, pgBaru, jbBaru, bgBaru, noTelpBaru, emailGoogleBaru, req.params.id);
  res.json({ ok: true });
});
app.post('/api/users/:id/reset-password', requireAuth, requireAdminTuSaja('ubah'), (req, res) => { // v1.47
  const target = db.prepare('SELECT * FROM users WHERE id=?').get(req.params.id);
  if (!target) return res.status(404).json({ error: 'User tidak ditemukan' });
  const { password } = req.body || {};
  if (!password || password.length < 6) return res.status(400).json({ error: 'Password baru minimal 6 karakter' });
  db.prepare('UPDATE users SET password_hash=?, must_change_password=1 WHERE id=?').run(bcrypt.hashSync(password, 10), req.params.id);
  res.json({ ok: true });
});
app.get('/api/pk-list', requireAuth, (req, res) => {
  res.json(db.prepare("SELECT id,nama,seksi FROM users WHERE peran='PK' AND aktif=1 ORDER BY nama").all());
});

// ---------- Klien ----------
app.get('/api/klien', requireAuth, (req, res) => {
  const s = klienScope(req.user);
  const q = (req.query.q || '').trim();
  let where = s.where, params = [...s.params];
  if (q) { where += ' AND (k.nama LIKE ? OR k.no_registrasi LIKE ? OR k.no_register_lama LIKE ?)'; params.push(`%${q}%`, `%${q}%`, `%${q}%`); }
  // v1.24 — filter ?status= (status tersimpan) DIHAPUS: status tersimpan
  // bukan lagi sumber tampilan/hitungan. Filter keaktifan turunan
  // (?keaktifan=aktif/belum_aktif/berakhir, di bawah) adalah penggantinya.
  // Param ?status= yang telanjur dikirim diabaikan diam-diam.
  if (req.query.program) { where += ' AND k.jenis_program = ?'; params.push(req.query.program); }
  if (req.query.kategori) { where += ' AND k.kategori = ?'; params.push(req.query.kategori); }
  // v1.9 — filter "PK kosong": klien impor yang pk_id-nya masih NULL
  // (nama PK historis dibiarkan kosong per keputusan Fayhsa; di sini
  // staff menunjuk PK Monalisa yang aktif lewat PUT /api/klien/:id/pk).
  if (req.query.pk_kosong === '1') { where += ' AND k.pk_id IS NULL'; }
  // v1.22 (09:16) — filter kecamatan (k.kecamatan_id) + PK penanggung
  // jawab (k.pk_id). Untuk peran PK, klienScope sudah membatasi ke
  // caseload-nya sendiri, jadi ?pk= dari PK lain hanya mempersempit ke
  // kosong; kontrol UI-nya disembunyikan untuk PK.
  if (req.query.kecamatan) { where += ' AND k.kecamatan_id = ?'; params.push(String(req.query.kecamatan)); }
  if (req.query.pk) { where += ' AND k.pk_id = ?'; params.push(String(req.query.pk)); }
  // v1.25 — filter turunan Keaktifan (§1.3 + §8.5, model tiga keadaan;
  // REVISI v1.28): aktif = terdaftar DAN episode pembimbingan Aktif
  // berjalan (tgl_akhir belum lewat, Q7); berakhir = pernah dibimbing
  // DAN bukan aktif, ATAU bebas murni (belum pernah dibimbing + Litmas
  // Selesai + ekspirasi sudah lewat); belum_aktif = belum pernah
  // dibimbing DAN bukan bebas murni.
  // TANPA nilai 'peralihan' (Q1).
  if (req.query.keaktifan === 'aktif') { where += ` AND ${klienAktifSQL('k')}`; }
  else if (req.query.keaktifan === 'berakhir') { where += ` AND ((${klienPernahDibimbingSQL('k')} AND NOT (${klienAktifSQL('k')})) OR ${bebasMurniSQL('k')})`; }
  else if (req.query.keaktifan === 'belum_aktif') { where += ` AND ${klienBelumAktifJalurSQL('k')} AND NOT (${klienAktifSQL('k')}) AND NOT (${klienPernahDibimbingSQL('k')}) AND NOT (${bebasMurniSQL('k')})`; }
  else if (req.query.keaktifan === 'litmas_saja') { where += ` AND NOT (${klienBelumAktifJalurSQL('k')})`; }
  // v1.25 §8.5 — sub-himpunan bebas-murni di dalam Berakhir, dijangkau
  // lewat ?bebas_murni=1 (berlaku bersama ?keaktifan=berakhir).
  if (req.query.bebas_murni === '1') { where += ` AND ${bebasMurniSQL('k')}`; }
  // v1.25 §2.4/§2.5 — drill-down kartu "Klien hampir selesai" + daftar
  // "lengkapi tanggal mulai" (§3.5). Predikat SAMA dengan kartu asalnya.
  if (req.query.akhir_30 === '1') { where += ` AND k.tgl_akhir <= date('now','+30 days') AND ${klienAktifSQL('k')}`; }
  if (req.query.tanpa_tgl_mulai === '1') { where += ` AND ${klienAktifSQL('k')} AND (k.tgl_mulai IS NULL OR TRIM(k.tgl_mulai)='')`; }
  // v1.4 — klien yang masih dalam antrean Registrasi aktif disembunyikan
  // dari Daftar Klien (diurus lewat modul Registrasi). ?antrean=1 menampilkan
  // justru yang masih dalam antrean. Klien lama tanpa baris registrasi
  // tetap tampil (tidak ada backfill).
  if (req.query.antrean === '1') {
    where += ` AND EXISTS (SELECT 1 FROM registrasi r WHERE r.klien_id=k.id AND r.tahap NOT IN ('SELESAI','DITOLAK'))`;
  } else {
    where += ` AND NOT EXISTS (SELECT 1 FROM registrasi r WHERE r.klien_id=k.id AND r.tahap NOT IN ('SELESAI','DITOLAK'))`;
  }
  // v1.20.5 tambahan — dua penanda residivis per baris (lihat
  // RESIDIVIS_GANDA_SQL): residivis_data = penanda lama impor (0/1),
  // residivis_ganda = status ganda turunan (0/1).
  // v1.22 — per baris: keaktifan ('aktif'/'belum_aktif'/'berakhir',
  // model tiga keadaan §1.3) + kedudukan_aktif (program + dasar hukum
  // dari registrasi tertaut) + flag bebas_murni (§8.5, 1/0 — sub-himpunan
  // di dalam Berakhir, BUKAN nilai keaktifan). Gagal hitung (DB sangat
  // lama) → 'berakhir' seperti fallback lama.
  const tambahKeaktifanPerBaris = (rows) => rows.map(k => {
    let kedAktif = null; let pernah = false; let bebas = false; let gagal = false; let jalur = false;
    try {
      // v1.25 — kedAktif hanya bila terdaftar (kedudukan sintesis milik
      // klien Litmas-saja tidak mengaktifkan). REVISI v1.28 — pernah =
      // pernah di-assign layanan pembimbingan (terdaftar + episode
      // PB/CB/CMB/Diversi), bukan sekadar terdaftar noreg.
      const terdaftar = terdaftarPembimbingan(k);
      pernah = pernahDibimbing(k);
      // v1.38 butir 1 — ambil semua kedudukan (bukan hanya Aktif belum
      // lewat) supaya turunan tahap-akhir bisa menilai kandidat
      // tunggal + kedudukan PASCA yang lebih baru, sama seperti SQL.
      const semuaKed = db.prepare(`SELECT kh.*, ${tahapTurunanSQL('kh')} AS tahap_turunan, ${episodePembimbinganSQL('kh')} AS episode_pembimbingan FROM kedudukan_hukum kh WHERE kh.klien_id IN (CAST(? AS TEXT), CAST(? AS TEXT)||'.0') AND kh.arsip_pada IS NULL ORDER BY kh.id DESC`).all(String(k.id), String(k.id));
      const daftar = semuaKed.filter(x => x.status === 'Aktif'
        && (!x.tgl_akhir || x.tgl_akhir >= hariIniLocal())
        && !kedudukanTahapAkhirTurunan(x, k, semuaKed));
      // v1.28 — kedAktif = episode pembimbingan (whitelist), bukan PASCA.
      const cocok = daftar.find(x => x.episode_pembimbingan);
      if (cocok && k.status !== 'Selesai' && terdaftar) {
        const reg = db.prepare(`SELECT * FROM registrasi WHERE kedudukan_id=? ORDER BY (tahap='SELESAI') DESC, id DESC LIMIT 1`).get(cocok.id);
        kedAktif = { program: cocok.program, tahap_turunan: cocok.tahap_turunan, registrasi_id: reg ? reg.id : null, dasar_hukum_jenis: reg ? reg.dasar_hukum_jenis : null, dasar_hukum_nomor: reg ? reg.dasar_hukum_nomor : null, dasar_hukum_penerbit: reg ? reg.dasar_hukum_penerbit : null, dasar_hukum_tanggal: reg ? reg.dasar_hukum_tanggal : null };
      }
      // v1.25 §8.5 — bebas murni dicatat sebagai FLAG terpisah
      // (k.bebas_murni), BUKAN nilai keaktifan; keaktifannya 'berakhir'.
      // REVISI v1.28 — gerbangnya belum-pernah-dibimbing + jalur
      // reintegrasi (klien Asimilasi ekspirasi lewat = bebas murni;
      // non-reintegrasi = 'litmas_saja').
      jalur = jalurPembimbingan(k);
      if (jalur && !pernah && !kedAktif) bebas = bebasMurniUntukKlien(k.id);
      // v1.29 — pendampingan-only = Belum aktif (bukan Litmas saja);
      // bebas murni di atas tetap hanya dari jalur Litmas.
      if (!jalur && adaPendampingan(k)) jalur = true;
    } catch (e) { gagal = true; }
    const keaktifan = gagal ? 'berakhir' : (kedAktif ? 'aktif' : ((pernah || bebas) ? 'berakhir' : (jalur ? 'belum_aktif' : 'litmas_saja')));
    return { ...k, keaktifan, bebas_murni: bebas ? 1 : 0, kedudukan_aktif: kedAktif };
  });
  // v1.43 — tambahKeaktifan massal: hasil sama persis dengan
  // per-baris di atas, tetapi kedudukan/Litmas/pendampingan/
  // registrasi B1 diambil per potongan id (bukan ±6 query per
  // baris; tanpa pagination 9.691 baris dulu 6,7 dtk). Gagal di
  // tengah (DB sangat lama) jatuh kembali ke jalur per-baris.
  const tambahKeaktifan = (rows) => {
    if (!rows.length) return rows;
    try {
      const ids = [...new Set(rows.map(k => idKan(k.id)).filter(Boolean))];
      const potongIds = [];
      for (let i = 0; i < ids.length; i += 250) potongIds.push(ids.slice(i, i + 250));
      const ejaan = (potong) => potong.flatMap(id => [id, id + '.0']);
      const kedByKlien = new Map();
      for (const potong of potongIds) {
        const e = ejaan(potong);
        for (const kh of db.prepare(`SELECT kh.*, ${tahapTurunanSQL('kh')} AS tahap_turunan, ${episodePembimbinganSQL('kh')} AS episode_pembimbingan FROM kedudukan_hukum kh WHERE kh.klien_id IN (${e.map(() => '?').join(',')}) AND kh.arsip_pada IS NULL ORDER BY kh.id DESC`).all(...e)) {
          const kunci = idKan(kh.klien_id);
          if (!kedByKlien.has(kunci)) kedByKlien.set(kunci, []);
          kedByKlien.get(kunci).push(kh);
        }
      }
      const b1Klien = new Set();
      for (const r of db.prepare(`SELECT r.klien_id FROM registrasi r JOIN kedudukan_hukum khb ON khb.id=r.kedudukan_id WHERE r.tahap='SELESAI' AND r.dasar_hukum_nomor IS NOT NULL AND TRIM(r.dasar_hukum_nomor)<>'' AND khb.program IN (${sqlInList(PROGRAM_PEMBIMBINGAN_V128)}) AND khb.arsip_pada IS NULL`).all()) {
        b1Klien.add(idKan(r.klien_id));
      }
      const litmasAgg = new Map();
      const litmasJalur = new Set();
      for (const potong of potongIds) {
        const e = ejaan(potong);
        for (const a of db.prepare(`SELECT klien_id, COUNT(*) AS nlit,
            SUM(CASE WHEN status='Selesai' THEN 1 ELSE 0 END) AS selesai,
            MAX(json_extract(legacy_json,'$.tgl_ekspirasi')) AS maxeksp,
            MAX(CASE WHEN jenis_litmas IN (${sqlInList(JENIS_LITMAS_JALUR_PEMBIMBINGAN)}) THEN 1 ELSE 0 END) AS jalur
            FROM litmas WHERE arsip_pada IS NULL AND klien_id IN (${e.map(() => '?').join(',')}) GROUP BY klien_id`).all(...e)) {
          const kunci = idKan(a.klien_id);
          const lama = litmasAgg.get(kunci) || { nlit: 0, selesai: 0, maxeksp: null };
          lama.nlit += a.nlit || 0;
          lama.selesai += a.selesai || 0;
          if (a.maxeksp && (!lama.maxeksp || a.maxeksp > lama.maxeksp)) lama.maxeksp = a.maxeksp;
          litmasAgg.set(kunci, lama);
          if (a.jalur) litmasJalur.add(kunci);
        }
      }
      const pendampinganAda = new Set();
      for (const potong of potongIds) {
        const e = ejaan(potong);
        for (const r of db.prepare(`SELECT DISTINCT klien_id FROM pendampingan WHERE arsip_pada IS NULL AND klien_id IN (${e.map(() => '?').join(',')})`).all(...e)) {
          pendampinganAda.add(idKan(r.klien_id));
        }
      }
      const hariIni = hariIniLocal();
      const sementara = rows.map(k => {
        const kunci = idKan(k.id);
        const terdaftar = terdaftarPembimbinganNoreg(k) || b1Klien.has(kunci);
        const semuaKed = kedByKlien.get(kunci) || [];
        const pernah = terdaftar && semuaKed.some(x => x.episode_pembimbingan);
        const daftar = semuaKed.filter(x => x.status === 'Aktif'
          && (!x.tgl_akhir || x.tgl_akhir >= hariIni)
          && !kedudukanTahapAkhirTurunan(x, k, semuaKed));
        const cocok = daftar.find(x => x.episode_pembimbingan);
        let jalur = pernah || litmasJalur.has(kunci);
        let bebas = false;
        if (jalur && !pernah && !(cocok && k.status !== 'Selesai' && terdaftar)) {
          const a = litmasAgg.get(kunci);
          bebas = !!(a && a.nlit && a.selesai && a.maxeksp && a.maxeksp < hariIni);
        }
        if (!jalur && pendampinganAda.has(kunci) && !litmasAgg.has(kunci)) jalur = true;
        return { k, terdaftar, cocok, pernah, bebas, jalur };
      });
      const regByKedudukan = new Map();
      const cocokIds = [...new Set(sementara.filter(x => x.cocok && x.k.status !== 'Selesai' && x.terdaftar).map(x => String(x.cocok.id)))];
      for (let i = 0; i < cocokIds.length; i += 250) {
        const potong = cocokIds.slice(i, i + 250).flatMap(id => [id, id + '.0']);
        for (const reg of db.prepare(`SELECT * FROM registrasi WHERE kedudukan_id IN (${potong.map(() => '?').join(',')}) ORDER BY (tahap='SELESAI') DESC, id DESC`).all(...potong)) {
          const kunci = idKan(reg.kedudukan_id);
          if (!regByKedudukan.has(kunci)) regByKedudukan.set(kunci, reg);
        }
      }
      return sementara.map(({ k, terdaftar, cocok, pernah, bebas, jalur }) => {
        let kedAktif = null;
        if (cocok && k.status !== 'Selesai' && terdaftar) {
          const reg = regByKedudukan.get(idKan(cocok.id)) || null;
          kedAktif = { program: cocok.program, tahap_turunan: cocok.tahap_turunan, registrasi_id: reg ? reg.id : null, dasar_hukum_jenis: reg ? reg.dasar_hukum_jenis : null, dasar_hukum_nomor: reg ? reg.dasar_hukum_nomor : null, dasar_hukum_penerbit: reg ? reg.dasar_hukum_penerbit : null, dasar_hukum_tanggal: reg ? reg.dasar_hukum_tanggal : null };
        }
        const keaktifan = kedAktif ? 'aktif' : ((pernah || bebas) ? 'berakhir' : (jalur ? 'belum_aktif' : 'litmas_saja'));
        return { ...k, keaktifan, bebas_murni: bebas ? 1 : 0, kedudukan_aktif: kedAktif };
      });
    } catch (e) {
      return tambahKeaktifanPerBaris(rows);
    }
  };
  const sql = `SELECT k.*, u.nama AS pk_nama, tp.nama AS tindak_nama,
    (CASE WHEN CAST(k.residivis AS INTEGER)=1 THEN 1 ELSE 0 END) AS residivis_data,
    (CASE WHEN ${RESIDIVIS_GANDA_SQL} THEN 1 ELSE 0 END) AS residivis_ganda
    FROM klien k LEFT JOIN users u ON u.id=k.pk_id LEFT JOIN tindak_pidana tp ON tp.id=k.tindak_pidana_id WHERE ${where} ORDER BY k.id DESC`;
  if (req.query.page == null && req.query.limit == null) return res.json(tambahKeaktifan(db.prepare(sql).all(...params)));
  const { page, limit, offset } = pageParams(req);
  const total = db.prepare(`SELECT COUNT(*) c FROM klien k WHERE ${where}`).get(...params).c;
  const rows = db.prepare(sql + ' LIMIT ? OFFSET ?').all(...params, limit, offset);
  // v1.22 (09:16) — strip ringkasan di atas tabel: Dewasa vs Anak dari
  // himpunan yang sedang difilter (query yang sama, bukan angka global).
  const perKategori = { Dewasa: 0, Anak: 0 };
  for (const r of db.prepare(`SELECT k.kategori AS kategori, COUNT(*) c FROM klien k WHERE ${where} GROUP BY k.kategori`).all(...params)) {
    if (r.kategori === 'Dewasa' || r.kategori === 'Anak') perKategori[r.kategori] = r.c;
  }
  res.json({ rows: tambahKeaktifan(rows), total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)), perKategori });
});
app.post('/api/klien', requireAuth, requireRegistrasi('klien', 'buat'), (req, res) => { // v1.47 registrasi klien hanya Bagian Registrasi/Admin TU
  const b = req.body || {};
  // v1.50 (verifier) — pk_id kiriman Data Klien DIABAIKAN: PK dipilih
  // sekali di langkah Penunjukan PK & Tugas; klien/kedudukan awal
  // lahir tanpa PK (tanpa tugas/surat/pengingat bayangan).
  b.pk_id = null;
  const err = validasiKUHAP_Baru(b);
  if (err) return res.status(400).json({ error: err });
  if (!b.nama || !b.jenis_program || !b.kategori) return res.status(400).json({ error: 'Nama, kategori (Dewasa/Anak), dan jenis program wajib diisi' });
  // v1.3 — registrasi berbasis klien: satu orang = satu baris klien. NIK yang
  // sudah terdaftar BUKAN klien baru; petugas harus menambah kedudukan hukum
  // lewat POST /api/klien/:id/kedudukan (atau impor CSV).
  const nik = (b.nik || '').trim();
  if (nik) {
    const duplikat = db.prepare('SELECT id, nama, no_registrasi, no_register_lama, kategori, arsip_pada FROM klien WHERE nik=?').get(nik);
    if (duplikat) return res.status(409).json(duplikat.arsip_pada && req.user.peran !== 'ADMIN_TU' ? { error: 'NIK sudah terdaftar' } : { error: 'NIK sudah terdaftar', duplikat_klien: duplikat });
  }
  // v1.36 — registrasi baru tanpa nomor mendapat nomor register resmi
  // (NNNN/KODE/BULAN_ROMAWI/TAHUN) yang diterbitkan atomik di dalam
  // transaksi simpan di bawah; nomor yang dikirim petugas (mis. nomor
  // buku manual) tetap dihormati apa adanya. Tanggal registrasi untuk
  // bulan/tahun nomor = tgl_daftar bila terisi valid, selain itu hari
  // ini. Jalur impor CSV/perbaikan data lama TIDAK memakai generator
  // ini — nomor dari file dihormati, baris tanpa nomor tetap REG-.
  const noRegDiminta = String(b.no_registrasi || '').trim() || null;
  b.no_registrasi = noRegDiminta;
  const tglRegistrasi = parseTglISO(b.tgl_daftar) ? String(b.tgl_daftar).slice(0, 10) : hariIniLocal();
  // v1.24 — status awal TIDAK bisa dipilih pengirim: klien baru belum
  // punya kedudukan PASCA → belum aktif. Nilai sementara 'Registrasi'
  // di bawah langsung diselaraskan ke cermin kedudukan awal lewat
  // aktifkanKedudukan (tahap PRA/AJUDIKASI → 'Litmas', PASCA →
  // 'Pembimbingan'), supaya status tersimpan tidak basi sejak dibuat
  // (temuan audit v1.24: 579 klien impor/daftar tersimpan 'Registrasi'
  // padahal turunannya aktif).
  b.status = 'Registrasi';
  // v1.3 koreksi SE 208/PAS-147 — Buku Register 3 buku: kode dari kategori +
  // usia (Anak <12 thn -> ANAK_LT12); no_urut = COUNT buku itu + 1.
  // v1.36 — buku diselaraskan dengan kode nomor resmi: AB (termasuk
  // dari program ANAK_DI_BAWAH_12 saat tgl_lahir kosong) masuk buku
  // ANAK_LT12, supaya nomor dan bukunya tidak beda golongan.
  const kodeResmi = kodeRegisterResmi(b.kategori, b.tgl_lahir, b.jenis_program, tglRegistrasi);
  const kodeBukuFinal = b.kode_buku || (kodeResmi === 'AB' ? 'ANAK_LT12' : kodeBuku(b.kategori, b.tgl_lahir));
  const kode = { kode_buku: kodeBukuFinal, no_urut_buku: db.prepare('SELECT COUNT(*) c FROM klien WHERE kode_buku=?').get(kodeBukuFinal).c + 1 };
  // Validasi penyerahan (SE 208) + aturan otomatisnya.
  const JENIS_PENYERAHAN = ['LITMAS', 'PENDAMPINGAN', 'PUTUSAN_HAKIM', 'SK_PB', 'PELIMPAHAN'];
  const LOKASI_SERAH = ['Bapas Induk', 'Pos Bapas'];
  if (b.jenis_penyerahan && !JENIS_PENYERAHAN.includes(b.jenis_penyerahan)) return res.status(400).json({ error: 'jenis_penyerahan tidak dikenal' });
  if (b.lokasi_serah_terima && !LOKASI_SERAH.includes(b.lokasi_serah_terima)) return res.status(400).json({ error: 'lokasi_serah_terima harus Bapas Induk atau Pos Bapas' });
  const wajibSidik = wajibSidikJariDariPenyerahan(b.jenis_penyerahan);
  const batasLaporDiri = b.tgl_batas_lapor_diri || (
    ['PENGAWASAN', 'KERJA_SOSIAL'].includes(String(b.jenis_program || '').toUpperCase()) && b.tgl_pemberitahuan_putusan
      ? tambahHariKalender(b.tgl_pemberitahuan_putusan, 7) : null);
  const cols = ['no_registrasi','nama','nik','tgl_lahir','jenis_kelamin','kategori','alamat','provinsi_id','kota_id','kecamatan_id','kelurahan_id','no_hp','tindak_pidana_id','pasal','jenis_program','asal','tgl_mulai','tgl_akhir','masa_pengawasan_bulan','pk_id','status','asesmen_risiko','catatan',
    'tempat_lahir','kewarganegaraan','agama','pekerjaan','pendidikan_terakhir','minat_bakat','lama_pidana','instansi_penahan','perkara_lain','perkara_lain_rincian','residivis','riwayat_medis','tgl_terima','tgl_daftar','tgl_tunjuk_pk','tgl_pengenalan','no_laporan_polisi','no_putusan','tgl_putusan','hasil_putusan','identitas_aparat','tuntutan','hasil_diversi','lembaga_rujukan','barang_bukti','kode_buku','no_urut_buku',
    'jenis_penyerahan','lokasi_serah_terima','wajib_sidik_jari','buku_bantu','tgl_serah_terima_pos','pernyataan_kesanggupan','pernyataan_kesanggupan_tgl','tgl_pemberitahuan_putusan','tgl_batas_lapor_diri',
    'no_register_lama','no_register_litmas_lama','no_sk','tgl_sk','vonis','no_eksekusi','tgl_eksekusi','tahap_bimbingan',
    'kategori_tindak_pidana','ref_tindak_pidana_id'];
  // v1.48 — kelurahan terpilih menentukan kecamatan/kota/provinsi;
  // tanggal tahapan penerimaan dicatat otomatis dari kejadian wizard
  // (terima + daftar hari ini, tunjuk PK bila PK langsung dipilih),
  // bukan isian manual. Nilai yang dikirim petugas tetap dihormati.
  const wilayah148 = wilayahDariKelurahanId(b.kelurahan_id);
  if (wilayah148) {
    b.kecamatan_id = wilayah148.kecamatan_id; b.kota_id = wilayah148.kota_id; b.provinsi_id = wilayah148.provinsi_id;
  }
  if (!b.tgl_terima) b.tgl_terima = hariIniLocal();
  if (!b.tgl_daftar) b.tgl_daftar = hariIniLocal();
  // v1.50 — tgl_tunjuk_pk hanya lahir dari Penunjukan PK resmi.
  const nilai = { ...b, nik: nik || null, perkara_lain: toIntBool(b.perkara_lain), residivis: toIntBool(b.residivis),
    kode_buku: b.kode_buku || kode.kode_buku, no_urut_buku: b.no_urut_buku != null ? Number(b.no_urut_buku) : kode.no_urut_buku,
    wajib_sidik_jari: wajibSidik != null ? wajibSidik : (toIntBool(b.wajib_sidik_jari) ?? 0),
    pernyataan_kesanggupan: toIntBool(b.pernyataan_kesanggupan),
    tgl_batas_lapor_diri: batasLaporDiri };
  // v1.5 — pasal dipilih dari ref_tindak_pidana: tindak pidana + kategori
  // terisi otomatis dari baris referensi itu (bila tindak pidana belum dipilih).
  if (b.ref_tindak_pidana_id) {
    const ref = db.prepare('SELECT * FROM ref_tindak_pidana WHERE id=?').get(Number(b.ref_tindak_pidana_id));
    if (ref) {
      const tpRes = resolveTindakPidana(ref.tindak_pidana || ref.perkara, b.pasal || ref.pasal, b.uu || ref.undang_undang);
      nilai.ref_tindak_pidana_id = ref.id;
      if (!nilai.tindak_pidana_id && tpRes.tindak_pidana_id) nilai.tindak_pidana_id = tpRes.tindak_pidana_id;
      if (!nilai.kategori_tindak_pidana && tpRes.kategori_nama) nilai.kategori_tindak_pidana = tpRes.kategori_nama;
    }
  }
  try {
    // v1.36 — penerbitan nomor resmi + simpan klien satu transaksi:
    // gagal simpan = urutan tidak terbakar; dua registrasi berurutan
    // tidak bisa berbagi urutan yang sama.
    const id = jalankanTransaksi(() => {
    if (!nilai.no_registrasi) {
      nilai.no_registrasi = terbitkanNomorRegisterResmi({
        kategori: b.kategori, tglLahir: b.tgl_lahir,
        jenisProgram: b.jenis_program, tglRegistrasi,
      });
      b.no_registrasi = nilai.no_registrasi;
    }
    const info = db.prepare(`INSERT INTO klien (${cols.join(',')},created_by) VALUES (${cols.map(() => '?').join(',')},?)`)
      .run(...cols.map(c => (c.endsWith('_id') ? sid(nilai[c] ?? null) : (nilai[c] ?? null))), sid(req.user.id));
    const id = info.lastInsertRowid;
    // v1.3 — kedudukan hukum awal (living document pra → pasca-ajudikasi).
    // Orang yang baru dimintakan Litmas langsung dihitung sebagai Klien Bapas.
    // v1.22 §2.5: tahap awal diturunkan dari program (bukan lagi
    // "DIVERSI→PRA, sisanya PASCA" — program SIDANG kini AJUDIKASI).
    const tahapAwal = tahapDariJenis(b.jenis_program) || 'PASCA_AJUDIKASI';
    db.prepare('INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,tgl_mulai,pk_id,status,created_by) VALUES (?,?,?,?,?,?,?,?)')
      .run(sid(id), tahapAwal, jenisLayananDariProgram(b.jenis_program), b.jenis_program, b.tgl_mulai || null, sid(b.pk_id), 'Aktif', sid(req.user.id));
    // v1.24 — selaraskan status tersimpan ke kedudukan awal (cermin).
    aktifkanKedudukan({ id }, { tahap: tahapAwal, jenis: jenisLayananDariProgram(b.jenis_program), program: b.jenis_program }, req.user.id);
    logAkt(id, req.user.id, 'Registrasi klien', `${b.nama} didaftarkan (${b.jenis_program}, No. Register ${nilai.no_registrasi}, Buku ${nilai.kode_buku} No. ${nilai.no_urut_buku})`);
    if (b.total_jam_kerja_sosial) {
      db.prepare('INSERT INTO kerja_sosial (klien_id,mitra_id,total_jam,tgl_mulai) VALUES (?,?,?,?)').run(sid(id), sid(b.mitra_id), Number(b.total_jam_kerja_sosial), b.tgl_mulai || null);
    }
    // v1.50 — isian penjamin kiriman lama menjadi baris tabel
    // penjamin (satu sumber), bukan salinan klien.penjamin_*.
    if (b.penjamin_nama && String(b.penjamin_nama).trim()) {
      db.prepare("INSERT INTO penjamin (klien_id,nama,hubungan,no_telp,status,dibuat_oleh,tgl_daftar) VALUES (?,?,?,?, 'Aktif',?,?)")
        .run(sid(id), String(b.penjamin_nama).trim(), b.penjamin_hubungan || null, b.penjamin_hp || null, sid(req.user.id), hariIniLocal());
    }
    return id;
    });
    res.json({ ok: true, id, no_registrasi: nilai.no_registrasi, kode_buku: nilai.kode_buku, no_urut_buku: nilai.no_urut_buku });
  } catch (e) { console.error('POST /api/klien simpan gagal:', e); res.status(400).json({ error: 'Gagal menyimpan data klien. Coba lagi atau hubungi Admin TU.' }); }
});
// Detail klien lengkap (Profil Klien 360) — dipakai GET /api/klien/:id dan
// GET /api/registrasi/:id. v1.4 menambahkan penjamin + tugas_pk.
// v1.44 — tampilan referensi tindak pidana + padanan aktifnya untuk
// Profil 360: pasal historis apa adanya, padanan baru di sampingnya.
function refTindakPidanaView(refId) {
  if (!refId) return null;
  try {
    const r = db.prepare('SELECT * FROM ref_tindak_pidana WHERE id=?').get(Number(refId));
    if (!r) return null;
    const p = r.padanan_id ? db.prepare('SELECT id, pasal, ayat, undang_undang, nama_baku, status FROM ref_tindak_pidana WHERE id=?').get(Number(r.padanan_id)) : null;
    return { ...r, padanan: p || null };
  } catch (e) { return null; }
}
function klienDetail(k) {
  const id = k.id;
  // v1.20.5 — ketahanan tipe kolom (pola v1.20.1): tabel hasil ekspor
  // (kedudukan_hukum, litmas, penjamin) mendeklarasikan klien_id sebagai
  // TEXT di DB snapshot, sedangkan schema.sql live memakai INTEGER.
  // Parameter STRING cocok di keduanya (afinitas INTEGER mengubah
  // '100351'→100351; kolom TEXT membandingkan '100351'='100351'),
  // sedangkan parameter angka TIDAK cocok di kolom TEXT (teruji: 0 baris
  // — Profil 360 klien impor jadi kosong semua di snapshot). Karena itu
  // id di-string-kan untuk query ke ketiga tabel ekspor ini; tabel lain
  // (jadwal, dokumen, dst.) dibuat server dengan INTEGER dan tidak
  // terpengaruh — dibiarkan apa adanya.
  const idS = String(id);
  // v1.3 koreksi SE 208 — tidak wajib lapor berturut-turut (Permenkumham
  // 7/2022 Pasal 139): hitung mundur dari jadwal Wajib Lapor terbaru
  // (hanya yang tanggalnya sudah lewat), selama status='Tidak Hadir'
  // berturut-turut; berhenti di status lain; tanpa jadwal -> 0.
  const wajlap = db.prepare("SELECT tanggal, status FROM jadwal WHERE klien_id=? AND jenis='Wajib Lapor' AND tanggal <= date('now','localtime') ORDER BY tanggal DESC, id DESC").all(id);
  let tidakLaporBerturut = 0;
  for (const j of wajlap) { if (j.status === 'Tidak Hadir') tidakLaporBerturut++; else break; }
  const kedudukan = db.prepare('SELECT kh.*, u.nama AS pk_nama FROM kedudukan_hukum kh LEFT JOIN users u ON u.id=kh.pk_id WHERE kh.arsip_pada IS NULL AND kh.klien_id IN (?, ?||\'.0\') ORDER BY kh.tgl_mulai ASC, kh.id ASC').all(idS, idS);
  // v1.22 — per kedudukan: tahap turunan (§2.5) + flag aktif baru (§2.1)
  // + dasar hukum dari REGISTRASI tertaut (Q3: bukan dari kedudukan).
  // Data lama tanpa registrasi tertaut: dasar hukum null — UI menampilkan
  // "belum tercatat (data lama — no. SK di berkas: …)" dari klien.no_sk.
  // v1.25 — kedudukan sintesis milik klien Litmas-saja tidak aktif (§1.5
  // butir 5): hitung terdaftar sekali untuk semua kedudukan klien ini.
  const terdaftarDetail = terdaftarPembimbingan(k);
  const kedudukanTahap = kedudukan.map(x => ({ ...x, tahap_turunan: tahapKedudukan(x) }));
  const kedudukanV122 = kedudukanTahap.map(x => {
    let reg = null;
    try { reg = db.prepare(`SELECT * FROM registrasi WHERE kedudukan_id=? ORDER BY (tahap='SELESAI') DESC, id DESC LIMIT 1`).get(x.id) || null; } catch (e) { /* abaikan */ }
    // v1.38 butir 1 — status turunan kedudukan: Berakhir bila
    // tgl_akhir tersimpan sudah lewat (17 kedudukan PASCA Aktif di DB
    // terintegrasi) atau tgl_akhir turunan tahap-akhir-selesai cocok
    // (199 dari 200); status tersimpan tidak ditulis ulang.
    const tglAkhirTurunan = terdaftarDetail && k.status !== 'Selesai'
      ? kedudukanTahapAkhirTurunan(x, k, kedudukanTahap) : null;
    const berakhirTurunan = x.status === 'Aktif'
      && ((x.tgl_akhir && x.tgl_akhir < hariIniLocal()) || !!tglAkhirTurunan);
    return {
      ...x,
      penjamin_tertaut: penjaminTertautView(penjaminUntukKedudukan(x)),
      tahap_turunan: x.tahap_turunan,
      tgl_akhir_turunan: tglAkhirTurunan,
      status_turunan: berakhirTurunan ? 'Berakhir' : (x.status || 'Aktif'),
      is_aktif_baru: kedudukanAktifBaru(x, k.status, terdaftarDetail, tglAkhirTurunan) ? 1 : 0,
      dasar_hukum_jenis: reg ? reg.dasar_hukum_jenis : null,
      dasar_hukum_nomor: reg ? reg.dasar_hukum_nomor : null,
      dasar_hukum_tanggal: reg ? reg.dasar_hukum_tanggal : null,
      dasar_hukum_penerbit: reg ? reg.dasar_hukum_penerbit : null,
      dasar_hukum_dokumen_id: reg ? reg.dasar_hukum_dokumen_id : null,
      registrasi_terkait: reg ? { id: reg.id, jenis_masuk: reg.jenis_masuk, tahap: reg.tahap, finalisasi_id: reg.finalisasi_id || null, dasar_hukum_jenis: reg.dasar_hukum_jenis, dasar_hukum_nomor: reg.dasar_hukum_nomor, dasar_hukum_tanggal: reg.dasar_hukum_tanggal, dasar_hukum_penerbit: reg.dasar_hukum_penerbit, dasar_hukum_dokumen_id: reg.dasar_hukum_dokumen_id } : null,
    };
  });
  // v1.22 — per Litmas: penanda turunan terkirim Srikandi (§2.3) +
  // finalisasi terkait + registrasi B1 terkait (untuk tombol jembatan).
  const litmasRows = db.prepare('SELECT * FROM litmas WHERE arsip_pada IS NULL AND klien_id IN (?, ?||\'.0\') ORDER BY id DESC').all(idS, idS);
  const litmasV122 = litmasRows.map(l => {
    const sp = sprintTerakhir(l.id);
    return { ...l, penjamin_tertaut: penjaminTertautView(penjaminUntukLitmas(l)), ...finalisasiUntukLitmas(l.id), sprint: sp ? { id: sp.id, nomor: sp.nomor, status: sp.status } : null, pengingat_terakhir: pengingatTerakhirUntukLitmas(l.id),
      dianggap_selesai: litmasDianggapSelesai(l) ? 1 : 0, status_tampilan: litmasDianggapSelesai(l) ? 'Selesai' : l.status,
      ref_tindak_pidana: refTindakPidanaView(l.ref_tindak_pidana_id) };
  });
  // v1.22 — finalisasi + registrasi terkait level klien (untuk Profil 360).
  let finalisasiTerkait = [], registrasiTerkait = [];
  try {
    finalisasiTerkait = db.prepare(`SELECT f.*, d.nama_asli AS dokumen_nama, l.no_permintaan AS litmas_no FROM finalisasi_laporan f LEFT JOIN dokumen d ON d.id=f.dokumen_id LEFT JOIN litmas l ON l.id=f.litmas_id WHERE l.arsip_pada IS NULL AND l.klien_id IN (?, ?||\'.0\') ORDER BY f.id DESC`).all(idS, idS);
    registrasiTerkait = db.prepare('SELECT * FROM registrasi WHERE klien_id=? ORDER BY id DESC').all(id);
  } catch (e) { /* abaikan */ }
  // v1.20.5 tambahan — dua penanda residivis di Profil 360, dihitung dari
  // data yang sudah dimuat (tanpa query baru): residivis_data = penanda lama
  // impor; residivis_ganda = punya kedudukan Aktif DAN Selesai.
  const residivisGanda = kedudukan.some(x => x.status === 'Aktif') && kedudukan.some(x => x.status === 'Selesai');
  const tpKlien = k.tindak_pidana_id ? db.prepare('SELECT nama FROM tindak_pidana WHERE id=?').get(Number(k.tindak_pidana_id)) : null;
  // v1.50 — penjamin klien dibaca dari tabel penjamin (aktif),
  // bukan salinan klien.penjamin_*; salinan lama tampil sebagai
  // arsip data lama saja.
  const pjAktifDetail = penjaminAktifKlien(k.id);
  return {
    ...k,
    penjamin_nama: pjAktifDetail ? pjAktifDetail.nama : null,
    penjamin_hubungan: pjAktifDetail ? pjAktifDetail.hubungan : null,
    penjamin_hp: pjAktifDetail ? pjAktifDetail.no_telp : null,
    penjamin_aktif: penjaminTertautView(pjAktifDetail),
    penjamin_arsip: (k.penjamin_nama || k.penjamin_hubungan || k.penjamin_hp)
      ? { nama: k.penjamin_nama || null, hubungan: k.penjamin_hubungan || null, no_telp: k.penjamin_hp || null } : null,
    tindak_nama: tpKlien ? tpKlien.nama : null,
    ref_tindak_pidana: refTindakPidanaView(k.ref_tindak_pidana_id),
    tidak_lapor_berturut: tidakLaporBerturut,
    residivis_data: (k.residivis === 1 || k.residivis === '1') ? 1 : 0,
    residivis_ganda: residivisGanda ? 1 : 0,
    // v1.22 — keaktifan level klien (definisi baru §2.1). TANPA label_peralihan (Q1).
    keaktifan: klienKeaktifan(k.id),
    keaktifan_label: keaktifanLabelV152(klienKeaktifan(k.id)),
    bebas_murni: bebasMurniFlag(k.id),
    finalisasi_terkait: finalisasiTerkait,
    registrasi_terkait: registrasiTerkait,
    kedudukan: kedudukanV122,
    checklist: db.prepare('SELECT * FROM registrasi_checklist WHERE klien_id=? ORDER BY id').all(id),
    litmas: litmasV122,
    // v1.29 — episode pendampingan anak ini (terarsip disaring;
    // klien terarsip hanya dibuka Admin TU lewat getKlienFor).
    pendampingan: db.prepare(`SELECT pd.*, u.nama AS pk_nama FROM pendampingan pd LEFT JOIN users u ON u.id = CAST(pd.pk_id AS INTEGER) WHERE pd.arsip_pada IS NULL AND pd.klien_id IN (?, ?||'.0') ORDER BY COALESCE(NULLIF(pd.tgl_pendampingan,''), pd.tgl_registrasi) DESC, pd.id DESC`).all(idS, idS)
      .map(r => ({ ...r, jenis_label: labelJenisPendampingan(r.jenis) })),
    // v1.52 — Profil: satu daftar Jadwal Pembimbingan turunan+manual
    // (turunan sekitar 45 hari lalu s.d. 45 hari depan untuk klien
    // Sedang Dibimbing; manual bulan itu menutupi turunannya).
    jadwal: (() => {
      const manual = db.prepare('SELECT * FROM jadwal WHERE klien_id=? ORDER BY tanggal').all(id)
        .map(j => ({ ...j, turunan: 0 }));
      if (klienKeaktifan(k.id) !== 'aktif') return manual;
      const dari = db.prepare("SELECT date('now','localtime','-45 days') d").get().d;
      const sampai = db.prepare("SELECT date('now','localtime','+45 days') d").get().d;
      return [...manual, ...wajlapTurunanKlien(k, dari, sampai)]
        .sort((a, b) => String(a.tanggal).localeCompare(String(b.tanggal)) || ((a.id || 0) - (b.id || 0)));
    })(),
    pelanggaran: db.prepare('SELECT * FROM pelanggaran WHERE klien_id=? ORDER BY tanggal DESC').all(id),
    kerja_sosial: db.prepare('SELECT ks.*, m.nama AS mitra_nama FROM kerja_sosial ks LEFT JOIN mitra m ON m.id=ks.mitra_id WHERE klien_id=? ORDER BY id DESC').all(id),
    program_kerja: db.prepare('SELECT pk.*, m.nama AS mitra_nama FROM program_kerja pk LEFT JOIN mitra m ON m.id=pk.mitra_id WHERE klien_id=? ORDER BY id DESC').all(id),
    dokumen: db.prepare('SELECT d.*, u.nama AS uploaded_nama FROM dokumen d LEFT JOIN users u ON u.id=d.uploaded_by WHERE klien_id=? ORDER BY id DESC').all(id),
    aktivitas: db.prepare('SELECT a.*, u.nama AS user_nama FROM aktivitas a LEFT JOIN users u ON u.id=a.user_id WHERE klien_id=? ORDER BY id DESC LIMIT 100').all(id),
    penjamin: db.prepare("SELECT * FROM penjamin WHERE arsip_pada IS NULL AND klien_id IN (?, ?||\'.0\') ORDER BY (status <> 'Aktif'), id DESC").all(idS, idS),
    tugas: db.prepare(`SELECT t.*, u.nama AS pk_nama FROM tugas_pk t LEFT JOIN users u ON u.id=t.pk_id WHERE t.klien_id=? AND (t.litmas_id IS NULL OR NOT EXISTS (SELECT 1 FROM litmas la WHERE la.id=CAST(t.litmas_id AS INTEGER) AND la.arsip_pada IS NOT NULL)) AND (t.kedudukan_id IS NULL OR NOT EXISTS (SELECT 1 FROM kedudukan_hukum kha WHERE kha.id=CAST(t.kedudukan_id AS INTEGER) AND kha.arsip_pada IS NOT NULL)) ORDER BY t.id DESC`).all(id)
      .map(t => { const sifat = sifatTugasDari(t); return { ...t, sifat_tugas: sifat, sifat_label: sifat === 'AD_HOC' ? 'Ad-hoc (non-layanan)' : 'Penunjukan PK (layanan)' }; }),
  };
}
// v1.23 — "Mungkin maksud Anda": pencarian nama toleran typo (Fuse).
// Dipakai Daftar Klien bila pencarian eksak menghasilkan 0 baris: UI
// menawarkan saran dari cakupan yang BOLEH DIAKSES pemakai (PK: caseload
// + klien yang ditunjuk lewat Litmas — klienAksesScope; peran lain:
// klienScope). Mengembalikan id+nama+nomor registrasi saja, maks 5.
// Tidak mengubah /api/klien (pencarian eksak LIKE tetap seperti semula).
app.get('/api/klien/saran-nama', requireAuth, (req, res) => {
  const q = (req.query.q || '').trim();
  if (q.length < 3) return res.json({ saran: [] });
  const s = klienAksesScope(req.user);
  const semua = db.prepare(`SELECT k.id, k.nama, k.no_registrasi, k.no_register_lama, k.kategori, k.pk_id FROM klien k WHERE ${s.where}`).all(...s.params);
  const fuse = new Fuse(semua, { keys: [{ name: 'nama', weight: 0.7 }, { name: 'no_registrasi', weight: 0.15 }, { name: 'no_register_lama', weight: 0.15 }], threshold: 0.4, ignoreLocation: true, minMatchCharLength: 2, includeScore: true });
  const saran = fuse.search(q, { limit: 5 }).map(r => ({
    id: r.item.id, nama: r.item.nama,
    no_registrasi: r.item.no_registrasi || null, no_register_lama: r.item.no_register_lama || null,
    kategori: r.item.kategori || null,
    // PK: 1 bila klien ini hanya bisa diakses lewat Litmas (bukan caseload).
    lewat_litmas: req.user.peran === 'PK' && String(r.item.pk_id) !== String(req.user.id) ? 1 : 0,
  }));
  res.json({ saran });
});
app.get('/api/klien/:id', requireAuth, (req, res) => {
  const k = getKlienFor(req.user, req.params.id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  res.json(klienDetail(k));
});
// v1.24 — endpoint ubah status manual DIHAPUS (keputusan Fayhsa 11 Des 2026
// 12:37 WIB: status HANYA Aktif/Berakhir dan berubah OTOMATIS, bukan diubah
// manual). Stub ini sengaja dipertahankan agar pemanggilan lama gagal
// KONSISTEN (410) untuk semua peran — bukan jatuh ke catch-all SPA yang
// menjawab index.html 200. Status berubah hanya lewat transisi sistem:
// kedudukan baru/diubah (aktifkanKedudukan), pengakhiran (menutup
// kedudukan + stored 'Selesai'), penolakan, dan keputusan sidang.
// Koreksi data yang sah dan tidak bisa diakomodasi transisi itu adalah
// pertanyaan terbuka untuk Fayhsa (lihat CATATAN-PENGUJIAN.md §7),
// BUKAN alasan mempertahankan celah ini.
app.put('/api/klien/:id/status', requireAuth, (req, res) => {
  return res.status(410).json({ error: 'Status klien berubah otomatis mengikuti pembimbingan dan tidak bisa diubah manual' });
});
// v1.9 — tetapkan PK pada klien yang PK-nya masih kosong (khususnya klien
// hasil impor; nama PK historis TIDAK dibuatkan akun — di sini staff
// menunjuk PK Monalisa yang aktif, sesuai seksi klien: BKA=Anak, BKD=Dewasa).
// PK tidak boleh menetapkan PK (bukan tugasnya); Kasi/Kasubsi hanya seksi
// yang sama (ditegakkan getKlienFor).
app.put('/api/klien/:id/pk', requireAuth, requireRegistrasi(), (req, res) => { // v1.50 Tetapkan PK ditutup: Penunjukan PK satu pintu
  const k = getKlienUntukRegistrasi(req.user, req.params.id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  // v1.50 — "Tetapkan PK" yang hanya mengubah pk_id klien (tanpa
  // tugas/sprint/pengingat, bisa beda orang dengan tugas) ditutup.
  // Penunjukan PK resmi hanya lewat wizard Registrasi langkah
  // Penunjukan PK & Tugas (atau alih tugas resmi di menu Tugas PK
  // untuk tugas yang sudah berjalan) — satu fungsi menulis
  // konsisten data/tugas/surat/pengingat ke PK yang sama.
  return res.status(400).json({ error: 'Penunjukan PK hanya lewat wizard Registrasi (langkah Penunjukan PK & Tugas) supaya tugas, surat, dan pengingatnya terbentuk untuk PK yang sama. Untuk tugas yang sudah berjalan, gunakan alih tugas resmi di menu Tugas PK.' });
});

// ---------- Kedudukan Hukum v1.3 (riwayat, living document) ----------
// Satu klien = satu orang; setiap perubahan kedudukan (Diversi -> Peradilan ->
// PB/CB/CMB/Asimilasi -> Pengawasan -> After Care -> Selesai) dicatat di sini.
// klien.jenis_program + klien.status hanya mencerminkan kedudukan AKTIF.
app.get('/api/klien/:id/kedudukan', requireAuth, (req, res) => {
  const k = getKlienFor(req.user, req.params.id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  // v1.20.5: String(k.id) — pola v1.20.1; kedudukan_hukum.klien_id TEXT di
  // DB snapshot (INTEGER di live), param angka mengembalikan 0 baris.
  const rows = db.prepare('SELECT kh.*, u.nama AS pk_nama FROM kedudukan_hukum kh LEFT JOIN users u ON u.id=kh.pk_id WHERE kh.arsip_pada IS NULL AND kh.klien_id IN (?, ?||\'.0\') ORDER BY kh.tgl_mulai ASC, kh.id ASC').all(String(k.id), String(k.id));
  // v1.38 butir 1 — status turunan sama seperti Profil 360.
  const rowsTahap = rows.map(x => ({ ...x, tahap_turunan: tahapKedudukan(x) }));
  const terdaftar = terdaftarPembimbingan(k);
  res.json(rowsTahap.map(x => {
    const tglAkhirTurunan = terdaftar && k.status !== 'Selesai'
      ? kedudukanTahapAkhirTurunan(x, k, rowsTahap) : null;
    const berakhir = x.status === 'Aktif'
      && ((x.tgl_akhir && x.tgl_akhir < hariIniLocal()) || !!tglAkhirTurunan);
    return { ...x, tgl_akhir_turunan: tglAkhirTurunan, status_turunan: berakhir ? 'Berakhir' : (x.status || 'Aktif') };
  }));
});
// Sinkronisasi klien ke kedudukan aktif.
// v1.24 — SATU-SATUNYA tempat yang menulis status tersimpan dari keadaan
// kedudukan (cermin derivasi, bukan ubahan manual): tahap PRA/AJUDIKASI
// → 'Litmas', PASCA → 'Pembimbingan'. Dipakai POST/PUT kedudukan,
// POST /api/klien/:id/layanan, POST /api/klien, impor, dan perbaikan.
// Pengakhiran dan penolakan menulis 'Selesai'/'Ditolak' lewat jalurnya
// sendiri.
// Koreksi SE 208: kode_buku/no_urut_buku TIDAK dihitung ulang di sini —
// buku ditentukan sekali saat registrasi (dari kategori + usia), kedudukan
// yang berganti tidak memindahkan klien ke buku lain.
function aktifkanKedudukan(klien, ked, userId) {
  // v1.52 — cermin klien.status berhenti ditulis; keaktifan murni
  // turunan kedudukan. Hanya jenis_program (program episode aktif)
  // yang diselaraskan.
  db.prepare("UPDATE klien SET jenis_program=?, updated_at=datetime('now','localtime') WHERE id=?")
    .run(ked.program, klien.id);
  return { keaktifan: klienKeaktifan(klien.id), keaktifan_label: keaktifanLabelV152(klienKeaktifan(klien.id)) };
}
app.post('/api/klien/:id/kedudukan', requireAuth, requireRegistrasi(), (req, res) => { // v1.47+v1.49 riwayat/koreksi hanya Bagian Registrasi/Admin TU
  const k = getKlienUntukRegistrasi(req.user, req.params.id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  const b = req.body || {};
  if (!b.program && !b.jenis) return res.status(400).json({ error: 'program wajib diisi' });
  const program = (b.program || b.jenis || '').toUpperCase();
  const jenis = b.jenis || jenisLayananDariProgram(program);
  // v1.49 — Tambah Kedudukan khusus pencatatan RIWAYAT/koreksi.
  // Layanan yang masih berjalan hanya lahir dari Assign Layanan
  // wizard registrasi; kedudukan "Litmas …" tanpa baris Litmas
  // beneran (tanpa deadline, tidak masuk menu Litmas/anev) ditolak.
  if (/^litmas/i.test(String(jenis).trim()) || /^litmas/i.test(String(b.program || '').trim())) {
    return res.status(400).json({ error: 'Litmas tidak dicatat lewat Tambah Kedudukan — assign Litmas lewat wizard Registrasi (langkah Assign Layanan) supaya baris Litmas, deadline, dan alurnya terbentuk.' });
  }
  const status = b.status || 'Selesai';
  if (status !== 'Selesai') {
    return res.status(400).json({ error: 'Tambah Kedudukan hanya untuk riwayat yang sudah selesai — layanan yang masih berjalan di-assign lewat wizard Registrasi (langkah Assign Layanan).' });
  }
  if (!b.tgl_mulai || !b.tgl_akhir) return res.status(400).json({ error: 'Riwayat kedudukan wajib tanggal mulai dan tanggal akhir.' });
  if (b.tgl_akhir < b.tgl_mulai) return res.status(400).json({ error: 'Tanggal akhir riwayat tidak boleh sebelum tanggal mulai.' });
  const alasan = b.alasan_riwayat || b.alasan_koreksi || b.alasan || null;
  if (!alasan || !String(alasan).trim()) return res.status(400).json({ error: 'Alasan pencatatan riwayat/koreksi wajib diisi.' });
  const tahap = tahapKedudukan({ klien_id: k.id, program });
  // Penanda riwayat manual di legacy_json: bukan episode assign nyata,
  // jadi tidak ikut Layanan Terpantau Monitoring dan tidak bisa
  // di-Ubah Assign (pola riwayat impor).
  const info = db.prepare('INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,tgl_mulai,tgl_akhir,pk_id,status,created_by,legacy_json) VALUES (?,?,?,?,?,?,?,?,?,?)')
    .run(sid(k.id), tahap, jenis, program, b.tgl_mulai, b.tgl_akhir, sid(b.pk_id || k.pk_id || null), 'Selesai', sid(req.user.id),
      JSON.stringify({ riwayat_manual: true, alasan_riwayat: String(alasan).trim() }));
  logAkt(k.id, req.user.id, 'Riwayat kedudukan dicatat', `${jenis} — ${program} (${tahap}, Selesai) ${b.tgl_mulai} s.d. ${b.tgl_akhir} — alasan: ${String(alasan).trim()}`);
  res.json({ ok: true, id: info.lastInsertRowid, tahap_turunan: tahap, riwayat: true });
});
app.put('/api/klien/:id/kedudukan/:kid', requireAuth, requireRegistrasi(), (req, res) => { // v1.47 ubah kedudukan hanya Bagian Registrasi/Admin TU
  const k = getKlienUntukRegistrasi(req.user, req.params.id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  const ked = db.prepare('SELECT * FROM kedudukan_hukum WHERE id=? AND klien_id IN (?, ?||\'.0\')').get(req.params.kid, sid(k.id), sid(k.id));
  if (!ked) return res.status(404).json({ error: 'Kedudukan tidak ditemukan' });
  if (ked.arsip_pada) return res.status(409).json({ error: 'Assign layanan ini terarsip — pulihkan dulu dari menu Arsip sebelum mengubahnya.' });
  const b = req.body || {};
  const tglAkhir = b.tgl_akhir ?? ked.tgl_akhir;
  const status = b.status ?? ked.status;
  // v1.49 — status kedudukan tidak diubah manual seenaknya: hanya
  // menutup (Selesai/Dicabut/Dipindah ber-tanggal akhir, koreksi
  // Registrasi) atau mengaktifkan lagi dengan gerbang dasar hukum
  // v1.47 di bawah. PK/Kepala sudah ditolak requireRegistrasi.
  if (!['Aktif', 'Selesai', 'Dicabut', 'Dipindah'].includes(status)) {
    return res.status(400).json({ error: 'Status kedudukan tidak dikenal — status layanan berubah otomatis mengikuti aktivitasnya.' });
  }
  if (status !== 'Aktif' && status !== ked.status && !tglAkhir) {
    return res.status(400).json({ error: 'Menutup kedudukan wajib tanggal akhir.' });
  }
  // v1.52 — mengubah status kedudukan (menutup/mengaktifkan lagi)
  // adalah koreksi manusia beralasan, bukan ubah status manual
  // seenaknya; alasannya tercatat di aktivitas.
  const alasanStatus = b.alasan || b.alasan_koreksi || null;
  if (status !== ked.status && (!alasanStatus || !String(alasanStatus).trim())) {
    return res.status(400).json({ error: 'Mengubah status kedudukan wajib alasan koreksi — status layanan berubah otomatis mengikuti aktivitas, penutupan/pengaktifan manual harus beralasan.' });
  }
  // Riwayat manual (Catat Riwayat Kedudukan) tidak bisa diaktifkan
  // jadi layanan berjalan — itu jalan belakang melewati Assign
  // Layanan (tanpa catatan kerja/alur/Monitoring). Satu-satunya
  // pengecualian reaktivasi pembimbingan PB/CB/CMB ber-SK sah
  // (aturan v1.47 di bawah); sesudah lolos gerbang SK penanda
  // riwayat dibersihkan supaya episode berjalan itu terpantau.
  let riwayatManualDiaktifkan = false;
  if (status === 'Aktif' && ked.status !== 'Aktif' && ked.legacy_json) {
    let riwayatManual = false;
    try { riwayatManual = !!JSON.parse(ked.legacy_json).riwayat_manual; } catch (e) { /* legacy impor */ }
    const pembimbinganSk = ['PB', 'CB', 'CMB'].includes(String(ked.program || '').toUpperCase())
      && !/^litmas/i.test(String(ked.jenis || ''));
    if (riwayatManual && !pembimbinganSk) return res.status(400).json({ error: 'Riwayat kedudukan tidak bisa diaktifkan — layanan yang masih berjalan di-assign lewat wizard Registrasi (langkah Assign Layanan).' });
    riwayatManualDiaktifkan = riwayatManual && pembimbinganSk;
  }
  // v1.47 (celah minor) — mereaktivasi kedudukan pembimbingan
  // (PB/CB/CMB, bukan kedudukan Litmas) dari Selesai/non-Aktif ke
  // Aktif sama dengan assign pembimbingan: wajib tautan dasar
  // hukum/SK sah, dari registrasi_id kiriman atau registrasi
  // berdasar hukum yang sudah tertaut kedudukan ini (pola ubah
  // assign). Tanpa itu ditolak sebelum ada perubahan apa pun.
  if (status === 'Aktif' && ked.status !== 'Aktif'
    && ['PB', 'CB', 'CMB'].includes(String(ked.program || '').toUpperCase())
    && !/^litmas/i.test(String(ked.jenis || ''))) {
    const regTertautDh = db.prepare(`SELECT id FROM registrasi WHERE kedudukan_id=?
      AND dasar_hukum_jenis IS NOT NULL AND TRIM(dasar_hukum_jenis)<>''
      AND dasar_hukum_nomor IS NOT NULL AND TRIM(dasar_hukum_nomor)<>''
      ORDER BY id DESC LIMIT 1`).get(ked.id);
    const cekDh = registrasiDasarHukum(k.id, b.registrasi_id || (regTertautDh && regTertautDh.id));
    if (cekDh.error) return res.status(400).json({ error: cekDh.error });
    if (b.registrasi_id) {
      db.prepare('UPDATE registrasi SET kedudukan_id=?, klien_id=COALESCE(klien_id,?) WHERE id=?')
        .run(sid(ked.id), sid(k.id), cekDh.reg.id);
    }
  }
  db.prepare('UPDATE kedudukan_hukum SET tgl_akhir=?, status=? WHERE id=?').run(tglAkhir, status, ked.id);
  if (riwayatManualDiaktifkan) db.prepare('UPDATE kedudukan_hukum SET legacy_json=NULL WHERE id=?').run(ked.id);
  // v1.52 — tahap kedudukan turunan saat dibaca; kolom tersimpan
  // tidak lagi diselaraskan/ditulis ulang.
  const tahapTurunan = tahapKedudukan(ked);
  let sinkron = null;
  if (status === 'Aktif' && ked.status !== 'Aktif') {
    // v1.49 — layanan lain yang Aktif tidak ikut ditutup.
    sinkron = aktifkanKedudukan(k, { ...ked, tahap: tahapTurunan }, req.user.id);
  }
  logAkt(k.id, req.user.id, 'Kedudukan hukum diperbarui', `${ked.program} (${tahapTurunan}) — tgl_akhir ${tglAkhir || '-'}, status ${status}${alasanStatus ? ' — alasan: ' + String(alasanStatus).trim() : ''}`);
  res.json({ ok: true, tahap_turunan: tahapTurunan, ...(sinkron || {}) });
});

// ---------- Checklist Registrasi, Penolakan & Tahapan Penerimaan (v1.3) ----------
app.get('/api/klien/:id/checklist', requireAuth, (req, res) => {
  const k = getKlienFor(req.user, req.params.id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  res.json(db.prepare('SELECT * FROM registrasi_checklist WHERE klien_id=? ORDER BY id').all(k.id));
});
app.post('/api/klien/:id/checklist', requireAuth, requireRegistrasi(), (req, res) => { // v1.51 checklist verifikasi dihapus
  const k = getKlienUntukRegistrasi(req.user, req.params.id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  return res.status(400).json({ error: PESAN_CHECKLIST_V151 });
});

app.post('/api/klien/:id/penolakan', requireAuth, requireRegistrasi('klien', 'buat'), (req, res) => { // v1.51 tolak berkas di luar sistem
  const k = getKlienUntukRegistrasi(req.user, req.params.id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  return res.status(400).json({ error: PESAN_TOLAK_BERKAS_V151 });
});

// Tahapan penerimaan (SLA pedoman 15/20/15/15 menit dicatat sebagai tanggal,
// bukan timer yang memaksa): tgl_terima, tgl_daftar, tgl_tunjuk_pk, tgl_pengenalan.
// Koreksi SE 208: endpoint ini juga menerima perubahan penyerahan — bila
// jenis_penyerahan diubah, wajib_sidik_jari dihitung ulang otomatis; bila
// tgl_pemberitahuan_putusan diisi dan program PENGAWASAN/KERJA_SOSIAL,
// tgl_batas_lapor_diri = +7 hari kalender (kecuali diisi manual).
app.put('/api/klien/:id/tahapan', requireAuth, requireMatrixOrFungsi('tahap', 'ubah', ['OPERATOR_BIMKEMAS'], 'KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'PK', 'ADMIN_TU'), (req, res) => {
  const k = getKlienFor(req.user, req.params.id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  const b = req.body || {};
  if (b.jenis_penyerahan && !['LITMAS', 'PENDAMPINGAN', 'PUTUSAN_HAKIM', 'SK_PB', 'PELIMPAHAN'].includes(b.jenis_penyerahan)) return res.status(400).json({ error: 'jenis_penyerahan tidak dikenal' });
  if (b.lokasi_serah_terima && !['Bapas Induk', 'Pos Bapas'].includes(b.lokasi_serah_terima)) return res.status(400).json({ error: 'lokasi_serah_terima harus Bapas Induk atau Pos Bapas' });
  const fields = ['tgl_terima', 'tgl_daftar', 'tgl_tunjuk_pk', 'tgl_pengenalan',
    'jenis_penyerahan', 'lokasi_serah_terima', 'buku_bantu', 'tgl_serah_terima_pos',
    'pernyataan_kesanggupan_tgl', 'tgl_pemberitahuan_putusan', 'tgl_batas_lapor_diri'];
  const sets = [], vals = [];
  for (const f of fields) if (b[f] !== undefined) { sets.push(`${f}=?`); vals.push(b[f] || null); }
  if (b.pernyataan_kesanggupan !== undefined) { sets.push('pernyataan_kesanggupan=?'); vals.push(toIntBool(b.pernyataan_kesanggupan)); }
  if (b.jenis_penyerahan !== undefined) {
    const w = wajibSidikJariDariPenyerahan(b.jenis_penyerahan);
    sets.push('wajib_sidik_jari=?'); vals.push(w);
  }
  if (b.tgl_pemberitahuan_putusan !== undefined && b.tgl_batas_lapor_diri === undefined
    && ['PENGAWASAN', 'KERJA_SOSIAL'].includes(String(k.jenis_program || '').toUpperCase()) && b.tgl_pemberitahuan_putusan) {
    sets.push('tgl_batas_lapor_diri=?'); vals.push(tambahHariKalender(b.tgl_pemberitahuan_putusan, 7));
  }
  if (!sets.length) return res.status(400).json({ error: 'Tidak ada tahapan yang diubah' });
  db.prepare(`UPDATE klien SET ${sets.join(', ')}, updated_at=datetime('now','localtime') WHERE id=?`).run(...vals, k.id);
  logAkt(k.id, req.user.id, 'Tahapan penerimaan diperbarui', [...fields, 'pernyataan_kesanggupan'].filter(f => b[f] !== undefined).map(f => `${f}=${b[f]}`).join(', '));
  res.json({ ok: true });
});

// ---------- Pelimpahan antar-Bapas (v1.3 koreksi SE PAS-208.UM.01.01/2026) ----------
// Pelimpahan atas permohonan Klien WAJIB melalui Litmas + Sidang TPP
// (ditolak 400 bila salah satunya tidak diisi). Lapor diri maks 30 hari
// kalender sejak surat penghadapan; pemanggilan bila tidak menghadap 7 hari;
// pengakhiran setelah konfirmasi maks 30 hari; pencabutan bila klien
// pelimpahan tidak hadir/tidak teregistrasi 30 hari (Permenkumham 7/2022
// Pasal 139) — lihat GET /api/ref/alasan-pencabutan.
const PELIMPAHAN_JENIS = ['PERMOHONAN_KLIEN', 'PEMINDAHAN', 'SK_INTEGRASI'];
const PELIMPAHAN_STATUS = ['Diajukan', 'Diterima', 'Ditolak', 'Tidak Hadir', 'Pencabutan Diusulkan', 'Selesai'];
function pelimpahanHitung(row) {
  const hariIni = hariIniLocal();
  const sejakSurat = row.tgl_surat_pelimpahan ? Math.floor((new Date(hariIni + 'T00:00:00') - new Date(row.tgl_surat_pelimpahan + 'T00:00:00')) / 86400000) : null;
  return {
    ...row,
    butuh_pemanggilan: row.status === 'Diajukan' && sejakSurat != null && sejakSurat > 7 && !row.tgl_surat_penghadapan,
    lewat_batas_lapor: !!(row.tgl_batas_lapor && hariIni > row.tgl_batas_lapor && row.status === 'Diajukan'),
  };
}
app.get('/api/klien/:id/pelimpahan', requireAuth, (req, res) => {
  const k = getKlienFor(req.user, req.params.id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  res.json(db.prepare('SELECT * FROM pelimpahan WHERE klien_id=? ORDER BY id DESC').all(k.id).map(pelimpahanHitung));
});
app.post('/api/klien/:id/pelimpahan', requireAuth, requireRegistrasi('klien', 'buat'), (req, res) => { // v1.47 pelimpahan registrasi hanya Bagian Registrasi/Admin TU
  const k = getKlienUntukRegistrasi(req.user, req.params.id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  const b = req.body || {};
  if (!b.jenis || !PELIMPAHAN_JENIS.includes(b.jenis)) return res.status(400).json({ error: 'jenis harus PERMOHONAN_KLIEN, PEMINDAHAN, atau SK_INTEGRASI' });
  if (b.jenis === 'PERMOHONAN_KLIEN' && (!b.litmas_id || !b.sidang_tpp_id))
    return res.status(400).json({ error: 'Pelimpahan atas permohonan Klien wajib melalui Litmas + Sidang TPP' });
  if (b.litmas_id) {
    const l = db.prepare('SELECT id FROM litmas WHERE id=?').get(b.litmas_id);
    if (!l) return res.status(404).json({ error: 'Litmas tidak ditemukan' });
  }
  if (b.sidang_tpp_id) {
    const s = db.prepare('SELECT id FROM sidang_tpp WHERE id=?').get(b.sidang_tpp_id);
    if (!s) return res.status(404).json({ error: 'Sidang TPP tidak ditemukan' });
  }
  // tgl_batas_lapor = tgl_surat_penghadapan + 30 hari kalender (SE 208).
  const batasLapor = b.tgl_batas_lapor || (b.tgl_surat_penghadapan ? tambahHariKalender(b.tgl_surat_penghadapan, 30) : null);
  const info = db.prepare('INSERT INTO pelimpahan (klien_id,bapas_asal,bapas_tujuan,jenis,tgl_surat_pelimpahan,tgl_surat_penghadapan,tgl_batas_lapor,status,litmas_id,sidang_tpp_id,penolakan_tertulis,konfirmasi_diterima,tgl_konfirmasi,catatan,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(sid(k.id), b.bapas_asal || null, b.bapas_tujuan || null, b.jenis, b.tgl_surat_pelimpahan || null, b.tgl_surat_penghadapan || null, batasLapor,
      b.status || 'Diajukan', sid(b.litmas_id), sid(b.sidang_tpp_id), b.penolakan_tertulis || null,
      toIntBool(b.konfirmasi_diterima) ?? 0, b.tgl_konfirmasi || null, b.catatan || null, sid(req.user.id));
  logAkt(k.id, req.user.id, 'Pelimpahan diajukan', `${b.jenis} ke ${b.bapas_tujuan || '-'}${batasLapor ? `, batas lapor ${batasLapor}` : ''}`);
  res.json({ ok: true, id: info.lastInsertRowid, tgl_batas_lapor: batasLapor });
});
app.get('/api/pelimpahan', requireAuth, (req, res) => {
  const s = klienScope(req.user);
  let where = s.where, params = [...s.params];
  if (req.query.status) { where += ' AND p.status = ?'; params.push(req.query.status); }
  if (req.query.bapas_tujuan) { where += ' AND p.bapas_tujuan = ?'; params.push(req.query.bapas_tujuan); }
  const rows = db.prepare(`SELECT p.*, k.nama AS klien_nama, k.no_registrasi AS klien_no_registrasi, k.no_register_lama AS klien_no_register_lama FROM pelimpahan p JOIN klien k ON k.id=p.klien_id WHERE ${where} ORDER BY p.id DESC`).all(...params);
  res.json(rows.map(pelimpahanHitung));
});
app.put('/api/pelimpahan/:id', requireAuth, requireRegistrasi('klien', 'ubah'), (req, res) => { // v1.47
  const p = db.prepare('SELECT * FROM pelimpahan WHERE id=?').get(req.params.id);
  if (!p) return res.status(404).json({ error: 'Pelimpahan tidak ditemukan' });
  const k = getKlienUntukRegistrasi(req.user, p.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  const b = req.body || {};
  const status = b.status ?? p.status;
  if (status && !PELIMPAHAN_STATUS.includes(status)) return res.status(400).json({ error: 'status tidak dikenal' });
  const penolakanTertulis = b.penolakan_tertulis ?? p.penolakan_tertulis;
  // Penolakan pelimpahan wajib tertulis (SE 208).
  if (status === 'Ditolak' && !penolakanTertulis) return res.status(400).json({ error: 'Penolakan pelimpahan wajib disertai penolakan_tertulis' });
  const konfirmasi = b.konfirmasi_diterima !== undefined ? (toIntBool(b.konfirmasi_diterima) ?? 0) : p.konfirmasi_diterima;
  const tglKonfirmasi = b.tgl_konfirmasi ?? p.tgl_konfirmasi;
  const tglBatas = b.tgl_batas_lapor ?? p.tgl_batas_lapor;
  db.prepare('UPDATE pelimpahan SET status=?, penolakan_tertulis=?, konfirmasi_diterima=?, tgl_konfirmasi=?, tgl_batas_lapor=?, catatan=? WHERE id=?')
    .run(status, penolakanTertulis, konfirmasi, tglKonfirmasi, tglBatas, b.catatan ?? p.catatan, p.id);
  if (konfirmasi === 1 && tglKonfirmasi && !(p.konfirmasi_diterima === 1 && p.tgl_konfirmasi)) {
    logAkt(p.klien_id, req.user.id, 'Pelimpahan dikonfirmasi Bapas tujuan', `Pelimpahan ke ${p.bapas_tujuan || '-'} dikonfirmasi ${tglKonfirmasi}`);
  } else {
    logAkt(p.klien_id, req.user.id, 'Pelimpahan diperbarui', `Status pelimpahan menjadi ${status}`);
  }
  res.json({ ok: true });
});

// ---------- Pengakhiran (v1.3 koreksi SE PAS-208.UM.01.01/2026) ----------
// Sistem hanya mencatat pengakhiran yang diputuskan pejabat berwenang.
// Alasan 'Meninggal' wajib disertai catatan (surat pemberitahuan
// Penjamin/Keluarga). Pemberitahuan pengakhiran ke klien dilakukan
// 7 hari sebelum jatuh tempo — lihat pengingat H-7 di /api/agenda.
app.post('/api/klien/:id/pengakhiran', requireAuth, requireRoles('KEPALA', 'KASI', 'ADMIN_TU', 'KASUBSI_REGISTRASI'), (req, res) => { // v1.47 pengakhiran tetap keputusan pejabat existing, bukan input registrasi
  const k = getKlienFor(req.user, req.params.id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  const b = req.body || {};
  if (!b.alasan || !['Selesai', 'Cabut', 'Meninggal', 'Pindah'].includes(b.alasan)) return res.status(400).json({ error: 'alasan harus Selesai, Cabut, Meninggal, atau Pindah' });
  if (b.alasan === 'Meninggal' && !(b.catatan || '').trim()) return res.status(400).json({ error: 'Pengakhiran karena Meninggal wajib disertai catatan (surat pemberitahuan Penjamin/Keluarga)' });
  const tgl = b.tgl_pengakhiran || hariIniLocal();
  db.prepare("UPDATE klien SET status='Selesai', alasan_pengakhiran=?, tgl_pengakhiran=?, updated_at=datetime('now','localtime') WHERE id=?").run(b.alasan, tgl, k.id);
  // v1.22 — pengakhiran menutup Alur B: kedudukan Aktif episode itu ikut
  // Selesai (satu tempat: tutupKedudukanAktif).
  tutupKedudukanAktif(k.id);
  logAkt(k.id, req.user.id, 'Pengakhiran klien', `Pengakhiran: ${b.alasan} (${tgl})` + (b.catatan ? ` — ${b.catatan}` : ''));
  res.json({ ok: true });
});

// ---------- Litmas ----------
app.get('/api/litmas', requireAuth, (req, res) => {
  const s = klienScope(req.user);
  // PK: Litmas yang pk_id-nya dia ATAU kliennya caseload dia; Kasi/Kasubsi: seksi kategorinya.
  let where, params;
  if (req.user.peran === 'PK') {
    where = '(l.pk_id = ? OR k.pk_id = ?) AND k.arsip_pada IS NULL';
    params = [String(req.user.id), String(req.user.id)]; // v1.20.1: l.pk_id & k.pk_id TEXT di snapshot
  } else {
    where = s.where; params = [...s.params];
  }
  where += ' AND l.arsip_pada IS NULL'; // v1.34 arsip
  const { status, pk_id, q } = req.query;
  if (status) { where += ' AND l.status = ?'; params.push(status); }
  if (pk_id) { where += ' AND l.pk_id = ?'; params.push(pk_id); }
  if (req.query.program) { where += ' AND k.jenis_program = ?'; params.push(req.query.program); }
  if (req.query.kategori) { where += ' AND k.kategori = ?'; params.push(req.query.kategori); }
  if (req.query.jenis_litmas) { where += ' AND l.jenis_litmas = ?'; params.push(req.query.jenis_litmas); }
  // v1.22 (09:16) — filter kecamatan (k.kecamatan_id klien).
  if (req.query.kecamatan) { where += ' AND k.kecamatan_id = ?'; params.push(String(req.query.kecamatan)); }
  // v1.9 — filter "PK kosong": Litmas impor yang pk_id-nya masih NULL.
  if (req.query.pk_kosong === '1') { where += ' AND l.pk_id IS NULL'; }
  // Filter tahap kedudukan: klien yang punya kedudukan pada tahap itu.
  if (req.query.tahap) { where += ' AND EXISTS (SELECT 1 FROM kedudukan_hukum kh WHERE kh.klien_id=k.id AND kh.tahap=? AND kh.arsip_pada IS NULL)'; params.push(req.query.tahap); }
  if (q) { where += ' AND (k.nama LIKE ? OR k.no_registrasi LIKE ? OR l.no_permintaan LIKE ?)'; params.push(`%${q}%`, `%${q}%`, `%${q}%`); }
  // v1.20.5 tambahan — filter TAHUN di tampilan saja (keputusan Fayhsa 10 Des
  // 2026 19:18 WIB): Litmas 2026 disembunyikan dari tampilan 2027 TANPA
  // mengubah data sama sekali (TIDAK ada penandaan massal Selesai).
  // v1.44 — Tahun = tahun noreg Litmas (tahunLitmasSQL); tanpa tahun
  // noreg terbaca fallback tgl_diterima lalu tgl_permintaan. Tanggal
  // permintaan salah ketik tidak lagi menentukan tahun tampilan.
  // Filter HANYA aktif bila param tahun dikirim; tanpa param = semua tahun
  // (dipakai pemilih Litmas Selesai & pencarian Litmas, yang tidak difilter).
  // Nilai: 'semua' = semua tahun; 'tanpa' = tahun tidak terbaca; 'YYYY' =
  // tahun itu. Nilai lain diabaikan (semua tahun).
  // v1.25 §2.2 — drill-down kartu Litmas berjalan: predikat SAMA dengan
  // litmasJalan di dashboard; bila berjalan=1, param tahun DIABAIKAN
  // (default tahun=2027 akan memotong Litmas tanpa tgl_permintaan yang
  // justru termasuk berjalan).
  if (req.query.berjalan === '1') { where += ` AND l.status IN ('Masuk','Diproses') AND NOT ${LITMAS_LALU_SQL}`; }
  else if (req.query.tahun === 'tanpa') { where += ` AND ${tahunLitmasSQL('l')} IS NULL`; }
  else if (req.query.tahun && req.query.tahun !== 'semua' && /^\d{4}$/.test(req.query.tahun)) { where += ` AND ${tahunLitmasSQL('l')}=?`; params.push(Number(req.query.tahun)); }
  // v1.25 §8.1 — drill-down rincian Litmas (b)/(c): klien terdaftar
  // pembimbingan atau Litmas-saja.
  if (req.query.terdaftar === '1') { where += ` AND ${terdaftarPembimbinganSQL('k')}`; }
  else if (req.query.terdaftar === '0') { where += ` AND NOT (${terdaftarPembimbinganSQL('k')})`; }
  // v1.22 — penanda turunan terkirim Srikandi per Litmas (§2.3): "Selesai
  // ditulis" (l.status) dibedakan dari "terkirim" (finalisasi_laporan).
  // v1.43 — join klien ditulis k.id=l.klien_id (bukan IN dua ejaan
  // CAST): bentuk IN membuat perencana memindai klien untuk tiap
  // baris Litmas hasil saringan status (Masuk terpaginasi 15 dtk,
  // Selesai >25 dtk di DB terintegrasi — audit F13), sedangkan
  // k.id=l.klien_id memakai pencarian rowid klien per baris Litmas
  // (afinitas numerik k.id mengubah ejaan teks 'X'/'X.0' sama
  // persis; hasil terverifikasi sama: 10.865 baris). Bentuk IN
  // tetap dipakai di subkueri per klien (kedudukan/litmas per
  // klien), di sana indeks klien_id yang bekerja.
  const sql = `SELECT l.*, k.nama AS klien_nama, k.kategori AS klien_kategori, k.no_registrasi AS klien_no_registrasi, k.no_register_lama AS klien_no_register_lama, u.nama AS pk_nama,
    (SELECT hasil FROM anev_litmas WHERE litmas_id=l.id ORDER BY id DESC LIMIT 1) AS anev_terakhir,
    COALESCE((SELECT fp.status FROM finalisasi_peserta fp WHERE fp.litmas_id IN (CAST(l.id AS TEXT), CAST(l.id AS TEXT)||'.0') ORDER BY fp.id DESC LIMIT 1),
      (SELECT f.status FROM finalisasi_laporan f WHERE f.litmas_id=l.id AND NOT EXISTS (SELECT 1 FROM finalisasi_peserta fp2 WHERE fp2.finalisasi_id=f.id) ORDER BY f.id DESC LIMIT 1)) AS finalisasi_status,
    COALESCE((SELECT fp.tgl_kirim_srikandi FROM finalisasi_peserta fp WHERE fp.litmas_id IN (CAST(l.id AS TEXT), CAST(l.id AS TEXT)||'.0') ORDER BY fp.id DESC LIMIT 1),
      (SELECT f.tgl_kirim_srikandi FROM finalisasi_laporan f WHERE f.litmas_id=l.id AND NOT EXISTS (SELECT 1 FROM finalisasi_peserta fp2 WHERE fp2.finalisasi_id=f.id) ORDER BY f.id DESC LIMIT 1)) AS tgl_kirim_srikandi,
    CASE WHEN COALESCE((SELECT fp.status FROM finalisasi_peserta fp WHERE fp.litmas_id IN (CAST(l.id AS TEXT), CAST(l.id AS TEXT)||'.0') ORDER BY fp.id DESC LIMIT 1),
      (SELECT f.status FROM finalisasi_laporan f WHERE f.litmas_id=l.id AND NOT EXISTS (SELECT 1 FROM finalisasi_peserta fp2 WHERE fp2.finalisasi_id=f.id) ORDER BY f.id DESC LIMIT 1)) IN ('DIKIRIM_SRIKANDI','MENUNGGU_TTD','SELESAI') THEN 1 ELSE 0 END AS terkirim_srikandi,
    COALESCE((SELECT fp.finalisasi_id FROM finalisasi_peserta fp WHERE fp.litmas_id IN (CAST(l.id AS TEXT), CAST(l.id AS TEXT)||'.0') ORDER BY fp.id DESC LIMIT 1),
      (SELECT f.id FROM finalisasi_laporan f WHERE f.litmas_id=l.id AND NOT EXISTS (SELECT 1 FROM finalisasi_peserta fp2 WHERE fp2.finalisasi_id=f.id) ORDER BY f.id DESC LIMIT 1)) AS finalisasi_id,
    (SELECT r.id FROM registrasi r WHERE r.finalisasi_id = COALESCE((SELECT fp.finalisasi_id FROM finalisasi_peserta fp WHERE fp.litmas_id IN (CAST(l.id AS TEXT), CAST(l.id AS TEXT)||'.0') ORDER BY fp.id DESC LIMIT 1),
      (SELECT f.id FROM finalisasi_laporan f WHERE f.litmas_id=l.id AND NOT EXISTS (SELECT 1 FROM finalisasi_peserta fp2 WHERE fp2.finalisasi_id=f.id) ORDER BY f.id DESC LIMIT 1)) ORDER BY r.id LIMIT 1) AS registrasi_b1_id
    FROM litmas l JOIN klien k ON k.id=l.klien_id LEFT JOIN users u ON u.id=l.pk_id
    WHERE ${where} ORDER BY l.id DESC`;
  const denganAnev = (rows) => rows.map(r => ({ ...r, anev_status: anevStatusUntukLitmas(r, r.anev_terakhir), anev_dianggap_lulus: anevDianggapLulus(r) ? 1 : 0, tahun_noreg_litmas: tahunNoregLitmas(r), dianggap_selesai: litmasDianggapSelesai(r) ? 1 : 0, status_tampilan: litmasDianggapSelesai(r) ? 'Selesai' : r.status }));
  if (req.query.page == null && req.query.limit == null) return res.json(denganAnev(db.prepare(sql).all(...params)));
  const { page, limit, offset } = pageParams(req);
  const total = db.prepare(`SELECT COUNT(*) c FROM litmas l JOIN klien k ON k.id=l.klien_id WHERE ${where}`).get(...params).c;
  const rows = db.prepare(sql + ' LIMIT ? OFFSET ?').all(...params, limit, offset);
  // v1.22 (09:16) — strip ringkasan di atas tabel: Dewasa vs Anak dari
  // himpunan yang sedang difilter (query yang sama, bukan angka global).
  const perKategori = { Dewasa: 0, Anak: 0 };
  for (const r of db.prepare(`SELECT k.kategori AS kategori, COUNT(*) c FROM litmas l JOIN klien k ON k.id=l.klien_id WHERE ${where} GROUP BY k.kategori`).all(...params)) {
    if (r.kategori === 'Dewasa' || r.kategori === 'Anak') perKategori[r.kategori] = r.c;
  }
  res.json({ rows: denganAnev(rows), total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)), perKategori });
});
// v1.20.5 tambahan — daftar tahun Litmas untuk filter tampilan (scope sama
// seperti /api/litmas; v1.44 tahun = tahun noreg + fallback tanggal).
// Harus di atas
// /api/litmas/:id supaya 'tahun' tidak dibaca sebagai id.
app.get('/api/litmas/tahun', requireAuth, (req, res) => {
  const s = klienScope(req.user);
  let where, params;
  if (req.user.peran === 'PK') {
    where = '(l.pk_id = ? OR k.pk_id = ?) AND k.arsip_pada IS NULL';
    params = [String(req.user.id), String(req.user.id)];
  } else {
    where = s.where; params = [...s.params];
  }
  where += ' AND l.arsip_pada IS NULL'; // v1.34 arsip
  const tahun = db.prepare(`SELECT CAST(${tahunLitmasSQL('l')} AS TEXT) AS tahun, COUNT(*) AS jumlah FROM litmas l JOIN klien k ON k.id=l.klien_id WHERE ${where} AND ${tahunLitmasSQL('l')} IS NOT NULL GROUP BY tahun ORDER BY tahun DESC`).all(...params);
  const tanpaTahun = db.prepare(`SELECT COUNT(*) c FROM litmas l JOIN klien k ON k.id=l.klien_id WHERE ${where} AND ${tahunLitmasSQL('l')} IS NULL`).get(...params).c;
  res.json({ tahun, tanpaTahun });
});
app.get('/api/litmas/:id', requireAuth, (req, res) => {
  const l = db.prepare(`SELECT l.*, k.nama AS klien_nama, k.kategori AS klien_kategori, k.no_registrasi AS klien_no_registrasi, k.no_register_lama AS klien_no_register_lama, u.nama AS pk_nama
    FROM litmas l JOIN klien k ON k.id=l.klien_id LEFT JOIN users u ON u.id=l.pk_id WHERE l.id=?`).get(req.params.id);
  if (!l) return res.status(404).json({ error: 'Litmas tidak ditemukan' });
  if (l.arsip_pada && req.user.peran !== 'ADMIN_TU') return res.status(404).json({ error: 'Litmas tidak ditemukan' });
  // v1.31 — pemeriksa pool yang ditugaskan/sah mengklaim boleh baca
  // detail lintas caseload (Anak+Dewasa); PK lain tetap 403. Akses
  // tulis Litmas tidak berubah (PUT tetap getKlienFor).
  const k = klienUntukAnev(req.user, l);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak' });
  if (req.user.peran === 'PK' && String(l.pk_id) !== String(req.user.id) && String(k.pk_id) !== String(req.user.id)
    && !(adalahPemeriksaAnev(req.user) && ((anevPenugasanAktif(l.id) || {}).pemeriksa_id == req.user.id || sahKlaimAnev(req.user, l)))) {
    return res.status(403).json({ error: 'Tidak berhak' });
  }
  const anevRows = db.prepare(`SELECT a.*, u.nama AS pemeriksa_nama FROM anev_litmas a LEFT JOIN users u ON u.id=a.pemeriksa_id WHERE a.litmas_id=? ORDER BY a.id DESC`).all(l.id);
  // v1.22 — penanda turunan terkirim Srikandi (§2.3) + jembatan registrasi
  // + aturan Litmas lalu (§2.2, klarifikasi 08:27 WIB).
  const fin = finalisasiUntukLitmas(l.id);
  const sprintL = sprintTerakhir(l.id);
  res.json({ ...l, penjamin_tertaut: penjaminTertautView(penjaminUntukLitmas(l)),
    penjamin_arsip: (l.penjamin_nama || l.penjamin_hubungan || l.penjamin_alamat || l.penjamin_telp)
      ? { nama: l.penjamin_nama || null, hubungan: l.penjamin_hubungan || null, alamat: l.penjamin_alamat || null, no_telp: l.penjamin_telp || null, no_ktp: l.penjamin_ktp || null, no_kk: l.penjamin_kk || null, tempat_tgl_lahir: l.penjamin_tempat_tgl_lahir || null, pernyataan: l.penjamin_pernyataan ? 1 : 0 } : null,
    penjamin_pilihan: db.prepare("SELECT * FROM penjamin WHERE arsip_pada IS NULL AND klien_id IN (?, ?||'.0') ORDER BY (status <> 'Aktif'), id DESC").all(sid(l.klien_id), sid(l.klien_id)).map(penjaminTertautView),
    ...fin, sprint: sprintL ? { id: sprintL.id, nomor: sprintL.nomor, status: sprintL.status } : null, pengingat_terakhir: pengingatTerakhirUntukLitmas(l.id), fonnte_aktif: fonnteAktif() ? 1 : 0, dianggap_selesai: litmasDianggapSelesai(l) ? 1 : 0, status_tampilan: litmasDianggapSelesai(l) ? 'Selesai' : l.status, revisi: db.prepare('SELECT r.*, u.nama AS diubah_nama FROM litmas_revisi r LEFT JOIN users u ON u.id=r.diubah_oleh WHERE r.litmas_id=? ORDER BY r.versi ASC').all(l.id), anev_status: anevStatusUntukLitmas(l, anevRows.length ? anevRows[0].hasil : null), anev_dianggap_lulus: anevDianggapLulus(l) ? 1 : 0, tahun_noreg_litmas: tahunNoregLitmas(l), anev: anevRows, penugasan: anevPenugasanAktif(l.id) });
});
app.post('/api/litmas', requireAuth, requireRegistrasi('litmas', 'buat'), (req, res) => { // v1.47 buat Litmas hanya Bagian Registrasi/Admin TU (lantai server, matriks tidak bisa membuka)
  // v1.22+v1.47 — pembuat Litmas HANYA Bagian Registrasi (Kasubsi
  // Registrasi/Operator Registrasi) + Admin TU, ditegakkan lantai
  // server requireRegistrasi di atas: matriks bawaan/lama yang memberi
  // litmas/buat ke PK/Kepala/Kasi/Kasubsi lain tidak lagi meloloskan.
  const b = req.body || {};
  const k = getKlienUntukRegistrasi(req.user, b.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  if (k.arsip_pada) return res.status(409).json({ error: 'Klien ini terarsip — pulihkan dulu dari menu Arsip sebelum menambah data.' });
  // v1.47 (celah minor) — Litmas baru tidak bisa langsung Selesai:
  // sama seperti Perbarui/revisi, Selesai wajib bukti pelaksanaan
  // tercatat, dan Litmas yang belum dibuat belum mungkin punya bukti.
  // Buat sebagai Masuk/Diproses, catat pelaksanaan + unggah bukti,
  // baru nyatakan Selesai lewat Perbarui Litmas.
  if (['ditolak'].includes(String(b.status || '').trim().toLowerCase())) {
    return res.status(400).json({ error: PESAN_TOLAK_BERKAS_V151 });
  }
  if (String(b.status || '').trim().toLowerCase() === 'selesai') {
    return res.status(400).json({ error: 'Litmas baru belum bisa dinyatakan Selesai — buat sebagai Masuk/Diproses, lalu unggah bukti pelaksanaan (surat tugas bertanda tangan dan/atau foto bukti) lewat Perbarui Litmas sebelum menyatakan Selesai' });
  }
  // v1.3 — deadline OTOMATIS (hari kerja, SE PAS-1736.PK.07.01/2026) dari
  // tgl_diterima + jenis Litmas + kategori klien; deadline eksplisit di body
  // hanya dipakai bila diisi, dengan alasan manual tercatat di deadline_alasan.
  const tglDiterima = b.tgl_diterima || b.tgl_permintaan || hariIniLocal();
  let deadline = b.deadline || null;
  let deadlineAlasan = b.deadline_alasan || b.alasan_deadline_manual || null;
  if (!deadline) deadline = tambahHariKerja(tglDiterima, hariKerjaJenis(b.jenis_litmas, k.kategori));
  // Koreksi SE 208 — Litmas Antar-Bapas: pemenuhan data paling lambat
  // 2 hari kerja (anak) / 3 hari kerja (dewasa) sejak tgl_diterima.
  let deadlinePemenuhan = b.deadline_pemenuhan_data || null;
  if (String(b.jenis_litmas || '').toUpperCase() === 'ANTAR_BAPAS' && !deadlinePemenuhan) {
    deadlinePemenuhan = tambahHariKerja(tglDiterima, k.kategori === 'Anak' ? 2 : 3);
  }
  // v1.5 — pasal dari ref_tindak_pidana (bila dipilih di form Litmas):
  // tindak pidana + kategori terisi otomatis dari baris referensi itu.
  let tpLitmas = { tindak_pidana_id: null, ref_id: null };
  if (b.ref_tindak_pidana_id) {
    const ref = db.prepare('SELECT * FROM ref_tindak_pidana WHERE id=?').get(Number(b.ref_tindak_pidana_id));
    if (ref) tpLitmas = resolveTindakPidana(ref.tindak_pidana || ref.perkara, b.pasal || ref.pasal, b.uu || ref.undang_undang);
  } else if (b.tindak_pidana || b.pasal) {
    tpLitmas = resolveTindakPidana(b.tindak_pidana, b.pasal, b.uu);
  }
  // v1.30 — tanggal 2/3 manual (dari surat Lapas, TIDAK dihitung otomatis)
  // + tautan sprint manual opsional (harus bisa dibuka dari WhatsApp).
  const errV130 = validasiLitmasV130(b);
  if (errV130) return res.status(400).json({ error: errV130 });
  // v1.42 — nomor permintaan kosong diterbitkan pola standar
  // URUT/Lit.KODE/TANGGAL/BULAN_ROMAWI/TAHUN di dalam transaksi
  // penyimpanan (anti-bakar urutan); nomor kiriman petugas dihormati.
  const noPermintaanLitmas = (b.no_permintaan && String(b.no_permintaan).trim()) || null;
  // v1.49 — Litmas satu pintu: jalur langsung ini diarahkan ke
  // episode assign yang sama (kedudukan Litmas + baris Litmas +
  // deadline + alur tertaut), bukan Litmas yatim tanpa kedudukan.
  // Kolom kaya jalur ini (penjamin/pasal/penggalian) tetap tersimpan.
  const kodeLitmasBaru = String(b.jenis_litmas || '').toUpperCase() || null;
  const labelLitmasBaru = {
    PB: 'Litmas PB', CB: 'Litmas CB', CMB: 'Litmas CMB', ASIMILASI: 'Litmas Asimilasi',
    CMK: 'Litmas CMK', MUTASI: 'Litmas Mutasi', PEMBINAAN_AWAL: 'Litmas Pembinaan Awal',
    GRASI: 'Litmas Grasi', PERUBAHAN_PIDANA: 'Litmas Perubahan Pidana',
    PEMBINAAN_LPKA: 'Litmas Pembinaan LPKA', PERAWATAN_LPAS: 'Litmas Perawatan LPAS',
    DIVERSI: 'Litmas Diversi', PERADILAN_ANAK: 'Litmas Peradilan Anak',
    ANAK_DI_BAWAH_12: 'Litmas Anak <12 thn', SIDANG: 'Litmas Sidang/Pengadilan',
    PERADILAN_DEWASA: 'Litmas Sidang/Pengadilan',
  }[kodeLitmasBaru] || (kodeLitmasBaru ? 'Litmas ' + kodeLitmasBaru : 'Litmas');
  const tahapLitmasBaru = tahapDariJenis(kodeLitmasBaru) || 'PRA_AJUDIKASI';
  // v1.50 — penjamin satu sumber: penjamin_id terpilih (aktif/
  // riwayat klien ini) atau penjamin aktif; isian penjamin bebas
  // kiriman lama menjadi baris tabel penjamin (bukan salinan
  // litmas.penjamin_*). pk_id kiriman diabaikan — PK dipilih sekali
  // di Penunjukan PK.
  let penjaminLitmas = null;
  if (b.penjamin_id) {
    penjaminLitmas = penjaminBaris(k.id, b.penjamin_id);
    if (!penjaminLitmas) return res.status(400).json({ error: 'Penjamin yang dipilih bukan penjamin klien ini — pilih penjamin aktif/riwayat klien ini.' });
  } else if (b.penjamin_nama && String(b.penjamin_nama).trim()) {
    const aktifAda = penjaminAktifKlien(k.id);
    if (aktifAda && String(aktifAda.nama).trim().toLowerCase() === String(b.penjamin_nama).trim().toLowerCase()) {
      penjaminLitmas = aktifAda;
    } else {
      const infoPj = db.prepare('INSERT INTO penjamin (klien_id,nama,hubungan,tempat_lahir,alamat,no_telp,no_ktp,no_kk,surat_pernyataan_kesanggupan,status,dibuat_oleh,tgl_daftar) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
        .run(sid(k.id), String(b.penjamin_nama).trim(), b.penjamin_hubungan || null, b.penjamin_tempat_tgl_lahir || null,
          b.penjamin_alamat || null, b.penjamin_telp || null, b.penjamin_ktp || null, b.penjamin_kk || null,
          0, 'Aktif', sid(req.user.id), hariIniLocal()); // v1.51 pernyataan penjamin tidak dibuat baru
      nonaktifkanPenjaminLain(k.id, infoPj.lastInsertRowid);
      penjaminLitmas = db.prepare('SELECT * FROM penjamin WHERE id=?').get(infoPj.lastInsertRowid);
    }
  } else {
    penjaminLitmas = penjaminAktifKlien(k.id);
  }
  let kedudukanLitmasId = null;
  if (b.kedudukan_id) {
    const kedAda = db.prepare("SELECT id FROM kedudukan_hukum WHERE id=? AND klien_id IN (?, ?||'.0') AND arsip_pada IS NULL").get(Number(b.kedudukan_id), sid(k.id), sid(k.id));
    if (!kedAda) return res.status(400).json({ error: 'Kedudukan yang ditunjuk tidak ditemukan untuk klien ini.' });
    kedudukanLitmasId = kedAda.id;
  } else {
    const infoKedLit = db.prepare('INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,tgl_mulai,pk_id,status,created_by,penjamin_id) VALUES (?,?,?,?,?,?,?,?,?)')
      .run(sid(k.id), tahapLitmasBaru, labelLitmasBaru, kodeLitmasBaru, tglDiterima, null, 'Aktif', sid(req.user.id), penjaminLitmas ? sid(penjaminLitmas.id) : null);
    kedudukanLitmasId = infoKedLit.lastInsertRowid;
  }
  // Salinan litmas.penjamin_* TIDAK ditulis lagi (NULL) — penjamin
  // perkara ini adalah baris tertaut penjamin_id di atas.
  const info = jalankanTransaksi(() => db.prepare('INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,deadline,pk_id,jalur_kuhap,pasal54,status,rekomendasi,jenis_litmas,tgl_diterima,kelengkapan,alasan_penolakan,penilaian_mutu,deadline_alasan,bapas_asal,bapas_tujuan,deadline_pemenuhan_data,penggalian_penjamin,penggalian_masyarakat,penggalian_pemerintah,penggalian_lain,pasal,tindak_pidana_id,ref_tindak_pidana_id,tgl_duapertiga,sprint_url,penjamin_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(sid(b.klien_id), noPermintaanLitmas || terbitkanNomorLitmas(b.jenis_litmas, k.kategori, b.tgl_permintaan), b.pemohon || null, b.tgl_permintaan || null, deadline, null, b.jalur_kuhap || null, b.pasal54 || null, b.status || 'Masuk', b.rekomendasi || null,
      b.jenis_litmas || null, tglDiterima, b.kelengkapan || null, b.alasan_penolakan || null, b.penilaian_mutu || null, deadlineAlasan,
      b.bapas_asal || null, b.bapas_tujuan || null, deadlinePemenuhan,
      b.penggalian_penjamin || null, b.penggalian_masyarakat || null, b.penggalian_pemerintah || null, b.penggalian_lain || null,
      b.pasal || null, sid(b.tindak_pidana_id || tpLitmas.tindak_pidana_id), sid(tpLitmas.ref_id),
      b.tgl_duapertiga || null, b.sprint_url ? String(b.sprint_url).trim() : null, penjaminLitmas ? sid(penjaminLitmas.id) : null));
  const noPermintaanHasil = db.prepare('SELECT no_permintaan FROM litmas WHERE id=?').get(info.lastInsertRowid).no_permintaan;
  logAkt(b.klien_id, req.user.id, 'Litmas dibuat', `Permintaan ${noPermintaanHasil || ''} (${b.pemohon || ''})${b.jenis_litmas ? ` — ${b.jenis_litmas}` : ''}, deadline ${deadline || '-'}`);
  // v1.11 — alur otomatis: Litmas baru butuh alur. Bila ada alur terbuka
  // yang belum terikat Litmas (mis. dari registrasi/layanan), ikat +
  // majukan ke PELAKSANAAN; bila alur terbuka sudah terikat Litmas lain,
  // ini usulan berikutnya → alur BARU di bawah klien yang sama.
  try {
    const alurAda = cariAlurTerbuka(k.id, null);
    if (!alurAda) {
      buatAlur({ klien_id: k.id, kedudukan_id: kedudukanLitmasId, litmas_id: info.lastInsertRowid, jenis_usulan: b.jenis_litmas || 'Pembimbingan', tahap: 'PELAKSANAAN', pk_id: null, actorId: req.user.id, eventJenis: 'USULAN', eventJudul: 'Litmas dibuat — pelaksanaan dimulai', eventCatatan: `Litmas ${noPermintaanHasil || ''} (${b.jenis_litmas || ''})` });
    } else if (!alurAda.litmas_id) {
      db.prepare('UPDATE alur_kasus SET litmas_id=?, kedudukan_id=COALESCE(kedudukan_id,?) WHERE id=?').run(sid(info.lastInsertRowid), sid(kedudukanLitmasId), alurAda.id);
      // Litmas dibuat = PK mulai bekerja — tapi JANGAN melompati tahap
      // Surat Tugas: bila surat tugas sudah terbit, maju ke PELAKSANAAN;
      // bila alur masih di tahap awal (USULAN s.d. LAYANAN), cukup ikat
      // Litmas-nya dan catat event (surat tugas tetap diterbitkan saat
      // tugas PK dibuat).
      if (alurAda.tahap === 'SURAT_TUGAS') {
        setTahapAlur(alurAda.id, 'PELAKSANAAN', { eventJenis: 'MULAI_KERJA', judul: 'PK mulai mengerjakan Litmas', catatan: `Litmas ${noPermintaanHasil || ''}`, actorId: req.user.id, refTabel: 'litmas', refId: info.lastInsertRowid });
      } else {
        catatAlur(alurAda.id, { jenis: 'LAYANAN', judul: 'Litmas dibuat', catatan: `Litmas ${noPermintaanHasil || ''} (${b.jenis_litmas || ''})`, actorId: req.user.id, refTabel: 'litmas', refId: info.lastInsertRowid });
      }
    } else {
      buatAlur({ klien_id: k.id, kedudukan_id: kedudukanLitmasId, litmas_id: info.lastInsertRowid, jenis_usulan: b.jenis_litmas || 'Pembimbingan', tahap: 'PELAKSANAAN', pk_id: null, actorId: req.user.id, eventJenis: 'USULAN', eventJudul: 'Litmas dibuat — pelaksanaan dimulai (usulan berikutnya)', eventCatatan: `Litmas ${noPermintaanHasil || ''} (${b.jenis_litmas || ''})` });
    }
  } catch (e) { console.log('v1.11 alur (litmas create) dilewati:', e.message); }
  if (penjaminLitmas) tautkanPenjaminEpisode({ klienId: k.id, penjaminId: penjaminLitmas.id, litmasId: info.lastInsertRowid, kedudukanId: kedudukanLitmasId });
  res.json({ ok: true, id: info.lastInsertRowid, litmas_id: info.lastInsertRowid, kedudukan_id: kedudukanLitmasId, penjamin_id: penjaminLitmas ? penjaminLitmas.id : null, jenis_layanan: labelLitmasBaru, no_permintaan: noPermintaanHasil, deadline, deadline_pemenuhan_data: deadlinePemenuhan });
});
// ---------- v1.47 — Perbarui Litmas = catat pelaksanaan ----------
// Keputusan Fayhsa: "Perbarui" bukan edit data bebas. PK penulis (atau
// Bagian Registrasi/Admin TU) mencatat pelaksanaan: status, isi
// rekomendasi/penggalian, catatan, dan bukti (surat tugas bertanda
// tangan + foto bukti lewat POST /api/litmas/:id/bukti-pelaksanaan).
// Status Selesai hanya bila bukti pelaksanaan sudah tercatat. Ubah
// data Litmas (jenis, tanggal, nomor, PK, penjamin, dst.) hanya jalur
// revisi terpisah PUT /api/litmas/:id/revisi bergerbang Registrasi/
// Admin TU, tetap tunduk kunci anev v1.31 di bawah.
const FIELD_PELAKSANAAN_LITMAS_V147 = ['status', 'rekomendasi', 'kelengkapan', 'pasal54',
  'penggalian_penjamin', 'penggalian_masyarakat', 'penggalian_pemerintah', 'penggalian_lain'];
function bolehCatatPelaksanaanLitmas(user, l) {
  return adalahBagianRegistrasi(user)
    || (l.pk_id != null && String(l.pk_id) === String(user.id));
}
// Jenis dokumen yang dihitung sebagai bukti pelaksanaan Litmas.
// Hanya lahir lewat jalur bukti resmi (POST /api/litmas/:id/
// bukti-pelaksanaan bergerbang PK penulis/Registrasi, dan unggah
// sprint bertanda tangan) — endpoint dokumen umum menolak jenis
// ini supaya bukti tidak bisa dipalsukan peran lain.
const JENIS_DOKUMEN_BUKTI_LITMAS_V147 = ['Surat Tugas Bertandatangan', 'Foto Bukti Pelaksanaan', 'Sprint Bertandatangan'];
function buktiPelaksanaanLitmasAda(l) {
  const dok = db.prepare(`SELECT 1 AS ada FROM dokumen WHERE litmas_id=?
    AND jenis IN (${JENIS_DOKUMEN_BUKTI_LITMAS_V147.map(() => '?').join(',')}) LIMIT 1`).get(l.id, ...JENIS_DOKUMEN_BUKTI_LITMAS_V147);
  if (dok) return true;
  const bp = db.prepare(`SELECT 1 AS ada FROM bukti_pelaksanaan bp
    JOIN alur_kasus a ON a.id=bp.alur_id
    WHERE a.litmas_id=? AND bp.dokumen_id IS NOT NULL LIMIT 1`).get(l.id);
  return !!bp;
}
const uploadBuktiLitmas = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, path.join(__dirname, 'uploads')),
    filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')),
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = ['application/pdf', 'image/jpeg', 'image/png'].includes(file.mimetype);
    cb(ok ? null : new Error('jenis file tidak didukung'), ok);
  },
});
// Upload bukti pelaksanaan Litmas: surat tugas bertanda tangan dan/atau
// foto bukti (PDF/JPG/PNG maks 10MB). Tercatat sebagai dokumen tertaut
// Litmas + bukti_pelaksanaan pada alur Litmas bila alurnya ada.
app.post('/api/litmas/:id/bukti-pelaksanaan', requireAuth, (req, res, next) => {
  uploadBuktiLitmas.fields([
    { name: 'surat_tugas', maxCount: 1 },
    { name: 'foto_bukti', maxCount: 1 },
    { name: 'file', maxCount: 1 },
  ])(req, res, (err) => {
    if (err) { console.error('Upload bukti Litmas ditolak:', err.message); return res.status(400).json({ error: 'File tidak bisa diunggah — pastikan PDF/JPG/PNG dan ukurannya tidak lebih dari 10MB' }); }
    next();
  });
}, (req, res) => {
  const berkas = [];
  for (const [field, jenis] of [['surat_tugas', 'Surat Tugas Bertandatangan'], ['foto_bukti', 'Foto Bukti Pelaksanaan'], ['file', 'Foto Bukti Pelaksanaan']]) {
    const f = req.files && req.files[field] && req.files[field][0];
    if (f) berkas.push({ f, jenis });
  }
  const bersihkan = () => berkas.forEach(({ f }) => { try { fs.unlinkSync(f.path); } catch (e) {} });
  const l = db.prepare('SELECT * FROM litmas WHERE id=?').get(req.params.id);
  if (!l || (l.arsip_pada && req.user.peran !== 'ADMIN_TU')) { bersihkan(); return res.status(404).json({ error: 'Litmas tidak ditemukan' }); }
  if (!bolehCatatPelaksanaanLitmas(req.user, l)) {
    bersihkan();
    return res.status(403).json({ error: 'Bukti pelaksanaan Litmas hanya dicatat PK penulis atau Bagian Registrasi' });
  }
  if (!berkas.length) return res.status(400).json({ error: 'Unggah surat tugas bertanda tangan dan/atau foto bukti pelaksanaan' });
  const alur = cariAlurTerbuka(l.klien_id, l.id);
  const dokumenIds = [];
  for (const { f, jenis } of berkas) {
    const info = db.prepare('INSERT INTO dokumen (klien_id,litmas_id,jenis,nama_asli,nama_file,ukuran,mime,uploaded_by) VALUES (?,?,?,?,?,?,?,?)')
      .run(sid(l.klien_id), sid(l.id), jenis, f.originalname, f.filename, f.size, f.mimetype, sid(req.user.id));
    dokumenIds.push(info.lastInsertRowid);
    if (alur) {
      db.prepare('INSERT INTO bukti_pelaksanaan (alur_id,jenis,judul,catatan,dokumen_id,created_by) VALUES (?,?,?,?,?,?)')
        .run(sid(alur.id), 'LITMAS', jenis, String((req.body || {}).catatan || '').trim() || null, sid(info.lastInsertRowid), sid(req.user.id));
    }
  }
  logAkt(l.klien_id, req.user.id, 'Bukti pelaksanaan Litmas diunggah',
    `Litmas ${l.no_permintaan || l.id}: ${berkas.map(x => x.jenis).join(' + ')}`);
  res.json({ ok: true, dokumen_ids: dokumenIds, bukti_tercatat: true });
});

function ubahLitmas(req, res, mode) {
  const l = db.prepare('SELECT * FROM litmas WHERE id=?').get(req.params.id);
  if (!l) return res.status(404).json({ error: 'Litmas tidak ditemukan' });
  if (l.arsip_pada && req.user.peran !== 'ADMIN_TU') return res.status(404).json({ error: 'Litmas tidak ditemukan' });
  // v1.47 gerbang per mode.
  if (mode === 'revisi' && !adalahBagianRegistrasi(req.user)) {
    return res.status(403).json({ error: 'Ubah data Litmas hanya lewat jalur revisi Bagian Registrasi atau Admin TU' });
  }
  if (mode === 'pelaksanaan' && !bolehCatatPelaksanaanLitmas(req.user, l)) {
    return res.status(403).json({ error: 'Perbarui Litmas (catat pelaksanaan) hanya oleh PK penulis atau Bagian Registrasi' });
  }
  const k = adalahBagianRegistrasi(req.user)
    ? db.prepare('SELECT * FROM klien WHERE id=?').get(l.klien_id)
    : getKlienFor(req.user, l.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak' });
  const b = req.body || {};
  const errV130Put = validasiLitmasV130(b);
  if (errV130Put) return res.status(400).json({ error: errV130Put });
  // v1.51 — status Ditolak tidak bisa dibuat baru lewat Perbarui/Revisi.
  if (b.status !== undefined && String(b.status || '').trim().toLowerCase() === 'ditolak'
      && String(l.status || '').trim().toLowerCase() !== 'ditolak') {
    return res.status(400).json({ error: PESAN_TOLAK_BERKAS_V151 });
  }
  // v1.5 — pasal dari ref_tindak_pidana (bila dipilih di form Litmas).
  if (b.ref_tindak_pidana_id) {
    const ref = db.prepare('SELECT * FROM ref_tindak_pidana WHERE id=?').get(Number(b.ref_tindak_pidana_id));
    if (ref) {
      const tpRes = resolveTindakPidana(ref.tindak_pidana || ref.perkara, b.pasal || ref.pasal, b.uu || ref.undang_undang);
      if (b.tindak_pidana_id === undefined && tpRes.tindak_pidana_id) b.tindak_pidana_id = tpRes.tindak_pidana_id;
      b.ref_tindak_pidana_id = ref.id;
    }
  }
  // v1.3 — living document: field yang diizinkan diubah, nilai baru vs lama.
  // v1.50 — salinan penjamin litmas.penjamin_* berhenti ditulis:
  // penjamin perkara ini dipilih lewat penjamin_id (pemilih
  // penjamin aktif/riwayat), salinan lama hanya arsip terbaca.
  const boleh = ['status', 'rekomendasi', 'pk_id', 'deadline', 'jenis_litmas', 'tgl_diterima', 'tgl_permintaan', 'no_permintaan', 'pemohon', 'jalur_kuhap', 'pasal54', 'kelengkapan', 'alasan_penolakan', 'penilaian_mutu', 'deadline_alasan', 'penjamin_id',
    'bapas_asal', 'bapas_tujuan', 'deadline_pemenuhan_data', 'penggalian_penjamin', 'penggalian_masyarakat', 'penggalian_pemerintah', 'penggalian_lain',
    'pasal', 'tindak_pidana_id', 'ref_tindak_pidana_id', 'tgl_duapertiga', 'sprint_url'];
  const SALINAN_PENJAMIN_V150 = ['penjamin_nama', 'penjamin_hubungan', 'penjamin_ktp', 'penjamin_kk', 'penjamin_alamat', 'penjamin_pernyataan', 'penjamin_tempat_tgl_lahir', 'penjamin_telp'];
  if (mode === 'revisi' && b.penjamin_id === undefined
    && SALINAN_PENJAMIN_V150.some(f => b[f] !== undefined && String(b[f] ?? '') !== String(l[f] ?? ''))) {
    return res.status(400).json({ error: 'Penjamin Litmas dipilih dari penjamin aktif/riwayat klien ini (pemilih penjamin di Revisi Data), bukan diisi bebas — data penjamin satu sumber di tabel penjamin.' });
  }
  if (b.penjamin_id !== undefined && b.penjamin_id !== null && b.penjamin_id !== ''
    && !penjaminBaris(l.klien_id, b.penjamin_id)) {
    return res.status(400).json({ error: 'Penjamin yang dipilih bukan penjamin klien ini — pilih penjamin aktif/riwayat klien ini.' });
  }
  const baru = {};
  for (const f of boleh) {
    baru[f] = b[f] !== undefined ? (b[f] === '' ? null : b[f]) : l[f];
  }
  // v1.50 (verifier) — penjamin_id kosong = tidak mengubah tautan
  // (pemilih UI mengirim null bila kosong); mengosongkan sepihak
  // membuat Litmas/kedudukan beda penjamin.
  if (b.penjamin_id === null || b.penjamin_id === '') baru.penjamin_id = l.penjamin_id;
  // Deadline manual eksplisit: alasan manual tercatat.
  if (b.deadline !== undefined && b.deadline !== l.deadline) {
    baru.deadline_alasan = b.alasan_deadline_manual ?? b.deadline_alasan ?? baru.deadline_alasan;
  }
  // Jenis/tgl diterima berubah dan deadline tidak diisi eksplisit -> hitung ulang.
  if (b.deadline === undefined && (b.jenis_litmas !== undefined || b.tgl_diterima !== undefined)) {
    const dl = tambahHariKerja(baru.tgl_diterima || l.tgl_diterima || l.tgl_permintaan || hariIniLocal(), hariKerjaJenis(baru.jenis_litmas, k.kategori));
    if (dl) baru.deadline = dl;
  }
  // Koreksi SE 208: jenis berubah menjadi ANTAR_BAPAS dan deadline pemenuhan
  // belum ada -> hitung (2 hari kerja anak / 3 hari kerja dewasa).
  if (baru.jenis_litmas === 'ANTAR_BAPAS' && b.deadline_pemenuhan_data === undefined && !baru.deadline_pemenuhan_data) {
    const dp = tambahHariKerja(baru.tgl_diterima || l.tgl_diterima || l.tgl_permintaan || hariIniLocal(), k.kategori === 'Anak' ? 2 : 3);
    if (dp) baru.deadline_pemenuhan_data = dp;
  }
  const berubah = boleh.filter(f => String(baru[f] ?? '') !== String(l[f] ?? ''));
  // v1.47 — mode pelaksanaan tidak boleh mengubah data Litmas. Field
  // data yang dikirim dengan nilai sama (form lama) diabaikan; yang
  // berubah ditolak utuh dan diarahkan ke jalur revisi.
  if (mode === 'pelaksanaan') {
    const dataBerubah = berubah.filter(f => !FIELD_PELAKSANAAN_LITMAS_V147.includes(f));
    if (dataBerubah.length) {
      return res.status(403).json({ error: 'Perbarui Litmas hanya mencatat pelaksanaan (status, rekomendasi, penggalian, bukti) — ubah data (' + dataBerubah.join(', ') + ') hanya lewat jalur revisi Bagian Registrasi/Admin TU' });
    }
    // Transisi status pelaksanaan berurutan; mundur Selesai -> Diproses
    // hanya untuk revisi sesudah anev minta perbaikan.
    const transisiSah = { Masuk: ['Masuk', 'Diproses', 'Selesai'], Diproses: ['Diproses', 'Selesai'], Selesai: ['Selesai', 'Diproses'] };
    if (baru.status !== l.status && !(transisiSah[l.status] || []).includes(baru.status)) {
      return res.status(400).json({ error: `Status Litmas tidak bisa berubah dari "${l.status}" ke "${baru.status}"` });
    }
  }
  // v1.52 — status Litmas turunan aktivitas pelaksanaan: jalur
  // revisi data tidak mengubah status manual. Satu-satunya
  // pengecualian koreksi Admin TU beralasan tercatat.
  if (mode === 'revisi' && berubah.includes('status')) {
    const alasanStatus = String(b.alasan_koreksi || b.alasan_perubahan || '').trim();
    if (!(req.user.peran === 'ADMIN_TU' && alasanStatus.length >= 5)) {
      return res.status(400).json({ error: 'Status Litmas berubah dari aktivitas pelaksanaan (Perbarui Litmas berbukti), bukan diubah manual lewat Revisi Data. Koreksi salah status hanya oleh Admin TU dengan alasan tercatat.' });
    }
  }
  // v1.47 — Selesai wajib bukti pelaksanaan tercatat (kedua mode).
  if (baru.status === 'Selesai' && l.status !== 'Selesai' && !buktiPelaksanaanLitmasAda(l)) {
    return res.status(400).json({ error: 'Litmas belum bisa dinyatakan Selesai — unggah dulu bukti pelaksanaan (surat tugas bertanda tangan dan/atau foto bukti) lewat Perbarui Litmas' });
  }
  // v1.31 Major verifikasi — "mutlak" tidak boleh diakali edit noreg:
  // sesudah penugasan anev diterima ATAU ada putusan anev, perubahan
  // no_permintaan yang mengubah tahun jangkar (mis. 2027 -> 2026
  // supaya dianggap lulus/keluar antrean/gerbang TPP terbuka) dan
  // perubahan pk_id penulis dikunci. Koreksi sah hanya ADMIN_TU
  // dengan alasan tercatat (litmas_revisi + aktivitas + pesan sistem
  // chat). Edit noreg tanpa mengubah tahun tetap mengikuti hak
  // existing. Seluruh PUT ditolak bila memuat perubahan terkunci
  // tanpa hak/alasan, supaya tidak ada perubahan separuh jalan.
  const tugasanKunci = anevPenugasanAktif(l.id);
  const anevTerkunci = !!((tugasanKunci && tugasanKunci.diterima_pada) || anevTerakhir(l.id));
  const tahunLama = tahunNoregLitmas(l);
  const tahunBaru = tahunNoregLitmas({ no_permintaan: baru.no_permintaan });
  const ubahTahunJangkar = anevTerkunci && berubah.includes('no_permintaan') && tahunBaru !== tahunLama;
  const ubahPenulis = anevTerkunci && berubah.includes('pk_id')
    && Number(baru.pk_id || 0) !== Number(l.pk_id || 0);
  const alasanKoreksi = String(b.alasan_koreksi || b.alasan_koreksi_noreg
    || b.alasan_koreksi_pk || b.alasan_perubahan || '').trim();
  // v1.50 — ganti PK penulis lewat Revisi Data bukan lagi edit
  // pk_id diam-diam: jalur resminya alih tugas (Penunjukan PK)
  // supaya tugas/surat/sprint/pengingat ikut PK baru. Satu-satunya
  // pengecualian koreksi Admin TU beralasan tercatat, yang sesudah
  // simpan disinkronkan ke semua salinan episode di bawah.
  const gantiPkRevisi = mode === 'revisi' && berubah.includes('pk_id')
    && Number(baru.pk_id || 0) !== Number(l.pk_id || 0);
  if (gantiPkRevisi && !(req.user.peran === 'ADMIN_TU' && alasanKoreksi.length >= 5)) {
    if (anevTerkunci && req.user.peran !== 'ADMIN_TU') {
      return res.status(403).json({ error: 'Perubahan PK penulis Litmas dikunci sesudah penugasan anev diterima/putusan anev — hasil anev mutlak pemeriksa. Ganti PK lewat alih tugas resmi; koreksi sah hanya Admin TU dengan alasan tercatat.' });
    }
    return res.status(400).json({ error: 'Ganti PK Litmas lewat alih tugas resmi di menu Tugas PK (Penunjukan PK) supaya tugas, surat, sprint, dan pengingat ikut PK baru — bukan lewat Revisi Data. Koreksi salah orang oleh Admin TU wajib disertai alasan tercatat.' });
  }
  if (ubahTahunJangkar || ubahPenulis) {
    const yangDikunci = [ubahTahunJangkar ? 'tahun jangkar noreg' : null, ubahPenulis ? 'PK penulis' : null]
      .filter(Boolean).join(' dan ');
    if (req.user.peran !== 'ADMIN_TU') {
      return res.status(403).json({ error: `Perubahan ${yangDikunci} Litmas dikunci sesudah penugasan anev diterima/putusan anev — hasil anev mutlak pemeriksa dan tidak bisa diakali lewat edit Litmas. Koreksi sah hanya oleh Admin TU dengan alasan tercatat.` });
    }
    if (alasanKoreksi.length < 5) {
      return res.status(400).json({ error: `Koreksi ${yangDikunci} oleh Admin TU wajib disertai alasan tercatat (alasan_koreksi)` });
    }
  }
  const catatanKoreksi = (ubahTahunJangkar || ubahPenulis)
    ? `koreksi ${[ubahTahunJangkar ? `tahun jangkar anev ${tahunLama ?? 'tidak terbaca'} → ${tahunBaru ?? 'tidak terbaca'}` : null, ubahPenulis ? `PK penulis ${l.pk_id ?? '-'} → ${baru.pk_id ?? '-'}` : null].filter(Boolean).join(' + ')} oleh Admin TU: ${alasanKoreksi}`
    : null;
  // SEBELUM update, simpan versi lama ke litmas_revisi (hanya bila ada perubahan).
  if (berubah.length) {
    const versi = (db.prepare('SELECT COALESCE(MAX(versi),0) m FROM litmas_revisi WHERE litmas_id=?').get(l.id).m || 0) + 1;
    const ringkas = (v) => { const s = String(v ?? ''); return s.length > 80 ? s.slice(0, 80) + '…' : s; };
    const perubahan = berubah.map(f => `${f}: '${ringkas(l[f])}' → '${ringkas(baru[f])}'`).join('; ')
      + (catatanKoreksi ? `; ${catatanKoreksi}` : '');
    db.prepare('INSERT INTO litmas_revisi (litmas_id,versi,tanggal,perubahan,snapshot,diubah_oleh) VALUES (?,?,?,?,?,?)')
      .run(sid(l.id), versi, hariIniLocal(), perubahan, JSON.stringify(l), sid(req.user.id));
  }
  db.prepare(`UPDATE litmas SET ${boleh.map(f => `${f}=?`).join(', ')} WHERE id=?`)
    .run(...boleh.map(f => (f.endsWith('_id') ? sid(baru[f] ?? null) : (baru[f] ?? null))), l.id);
  // v1.50 — penjamin terpilih menjadi penjamin aktif perkara ini
  // dan tautan kedudukan episode ikut; deadline tugas berjalan
  // diturunkan dari Litmas ini; koreksi PK Admin TU disinkronkan
  // ke semua salinan episode (tugas/surat/sprint/pengingat).
  if (berubah.includes('penjamin_id') && baru.penjamin_id) {
    const alurPj = db.prepare("SELECT kedudukan_id FROM alur_kasus WHERE litmas_id IN (?, ?||'.0') AND kedudukan_id IS NOT NULL ORDER BY id DESC LIMIT 1").get(sid(l.id), sid(l.id));
    tautkanPenjaminEpisode({ klienId: l.klien_id, penjaminId: baru.penjamin_id, litmasId: l.id, kedudukanId: alurPj ? alurPj.kedudukan_id : null });
  }
  if (berubah.includes('deadline') && baru.deadline) {
    try {
      db.prepare("UPDATE tugas_pk SET deadline=? WHERE litmas_id=? AND status IN ('BARU','DIPROSES')").run(baru.deadline, l.id);
      db.prepare("UPDATE surat_tugas SET deadline=? WHERE alur_id IN (SELECT id FROM alur_kasus WHERE litmas_id=?) AND status='DRAFT'").run(baru.deadline, l.id);
    } catch (e) { /* abaikan */ }
  }
  if (gantiPkRevisi && baru.pk_id) {
    try {
      const pkKoreksi = db.prepare("SELECT * FROM users WHERE id=? AND peran='PK' AND aktif=1").get(baru.pk_id);
      const kKoreksi = db.prepare('SELECT * FROM klien WHERE id=?').get(l.klien_id);
      const tugasJalan = db.prepare("SELECT * FROM tugas_pk WHERE litmas_id=? AND status IN ('BARU','DIPROSES') ORDER BY id DESC LIMIT 1").get(l.id);
      if (pkKoreksi && kKoreksi && (tugasJalan || ['Masuk', 'Diproses'].includes(baru.status))) {
        penunjukanPkResmi({
          klien: kKoreksi, pk: pkKoreksi, actorId: req.user.id,
          tugasId: tugasJalan ? tugasJalan.id : null,
          registrasiId: tugasJalan ? tugasJalan.registrasi_id : null,
          kedudukanId: tugasJalan ? tugasJalan.kedudukan_id : null,
          litmasId: l.id,
          jenisTugas: tugasJalan ? tugasJalan.jenis_tugas : 'Laksanakan Litmas',
          deskripsi: tugasJalan ? tugasJalan.deskripsi : null,
          alasanAlih: alasanKoreksi,
        });
      } else if (pkKoreksi && kKoreksi) {
        sinkronPkEpisode({ klienId: kKoreksi.id, pkId: pkKoreksi.id, litmasId: l.id });
      }
    } catch (e) { console.log('v1.50 sinkron koreksi PK dilewati:', e.message); }
  }
  // v1.52 — Selesai Litmas dan Selesai tugas saling menggerakkan:
  // Litmas Selesai menutup tugas Litmas yang berjalan; Litmas
  // Diproses menggerakkan tugas BARU; mundur Selesai -> Diproses
  // (revisi anev) membuka lagi tugasnya.
  if (baru.status !== l.status) {
    try {
      if (baru.status === 'Selesai') {
        db.prepare("UPDATE litmas SET siap_review=1 WHERE id=?").run(l.id);
        db.prepare("UPDATE tugas_pk SET status='SELESAI', tgl_selesai=COALESCE(tgl_selesai,?) WHERE litmas_id=? AND status IN ('BARU','DIPROSES')")
          .run(hariIniLocal(), l.id);
      } else if (baru.status === 'Diproses' && l.status === 'Masuk') {
        db.prepare("UPDATE tugas_pk SET status='DIPROSES' WHERE litmas_id=? AND status='BARU'").run(l.id);
      } else if (baru.status === 'Diproses' && l.status === 'Selesai') {
        db.prepare("UPDATE litmas SET siap_review=0 WHERE id=?").run(l.id);
        db.prepare("UPDATE tugas_pk SET status='DIPROSES', tgl_selesai=NULL WHERE litmas_id=? AND status='SELESAI'").run(l.id);
      }
    } catch (e) { /* abaikan */ }
  }
  logAkt(l.klien_id, req.user.id, mode === 'revisi' ? 'Data Litmas direvisi' : 'Pelaksanaan Litmas dicatat', `Status Litmas menjadi ${baru.status}` + (berubah.length ? ` — berubah: ${berubah.join(', ')}` : ' (tidak ada perubahan)') + (b.catatan_pelaksanaan ? ` — catatan pelaksanaan: ${String(b.catatan_pelaksanaan).slice(0, 300)}` : '') + (b.deadline ? `, deadline ${b.deadline}` : '') + (catatanKoreksi ? ` — ${catatanKoreksi}` : ''));
  if (catatanKoreksi) {
    logAkt(l.klien_id, req.user.id, 'Koreksi Litmas terkunci anev', `Litmas ${l.no_permintaan || l.id} → ${baru.no_permintaan || '-'}: ${catatanKoreksi}`);
    tambahPesanSistemAnev({ ...l, no_permintaan: baru.no_permintaan },
      `Koreksi tercatat oleh Admin TU (${req.user.nama}): ${catatanKoreksi}.`);
  }
  // v1.12 — Litmas direvisi penulis setelah anev minta perbaikan →
  // pesan sistem di chat diskusi anev (pemeriksa tahu ada revisi baru).
  if (berubah.length && l.pk_id && Number(req.user.id) === Number(l.pk_id)) {
    const terakhir = anevTerakhir(l.id);
    if (terakhir && terakhir.hasil === 'PERLU_PERBAIKAN') {
      tambahPesanSistemAnev(l, `Litmas direvisi oleh ${req.user.nama} setelah anev minta perbaikan — menunggu pemeriksaan ulang.`);
    }
  }
  // v1.11 — Litmas menjadi Selesai → bukti LITMAS_DIKIRIM + alur ke
  // LITMAS_SELESAI (masuk antrean anev). Hanya pada transisi ke Selesai.
  if (baru.status === 'Selesai' && l.status !== 'Selesai') {
    try {
      const alur = cariAlurTerbuka(l.klien_id, l.id);
      if (alur) {
        db.prepare(`INSERT INTO bukti_pelaksanaan (alur_id,jenis,judul,catatan,created_by) VALUES (?,?,?,?,?)`)
          .run(sid(alur.id), 'LITMAS', 'Litmas dikirim', `Litmas ${l.no_permintaan || l.id} selesai dan dikirim untuk anev`, sid(req.user.id));
        setTahapAlur(alur.id, 'LITMAS_SELESAI', { eventJenis: 'LITMAS_DIKIRIM', judul: 'Litmas selesai & dikirim', catatan: `Litmas ${l.no_permintaan || l.id} — menunggu pemeriksaan anev`, actorId: req.user.id, refTabel: 'litmas', refId: l.id });
      } else {
        buatAlur({ klien_id: l.klien_id, litmas_id: l.id, jenis_usulan: l.jenis_litmas || 'Pembimbingan', tahap: 'LITMAS_SELESAI', pk_id: l.pk_id, actorId: req.user.id, eventJenis: 'LITMAS_DIKIRIM', eventJudul: 'Litmas selesai & dikirim', eventCatatan: `Litmas ${l.no_permintaan || l.id} — menunggu pemeriksaan anev` });
      }
    } catch (e) { console.log('v1.11 alur (litmas selesai) dilewati:', e.message); }
  }
  res.json({ ok: true, deadline: baru.deadline, bukti_tercatat: buktiPelaksanaanLitmasAda(l) });
}
app.put('/api/litmas/:id', requireAuth, (req, res) => ubahLitmas(req, res, 'pelaksanaan'));
app.put('/api/litmas/:id/revisi', requireAuth, requireRegistrasi('litmas', 'ubah'), (req, res) => ubahLitmas(req, res, 'revisi'));

// ---------- Anev Litmas — gerbang sebelum Sidang TPP (v1.31) ----------
// Pemeriksa PK Muda/PK Madya dipilih penulis, mengklaim/menerima,
// memeriksa, memutuskan — hasil mutlak pemeriksa. Pejabat hanya
// memantau progres. Litmas noreg <=2026 dianggap lulus anev turunan
// (tanpa ubah data massal); antrean hanya noreg >=2027.
const ANEV_HASIL_LABEL = { LAYAK_SIDANG: 'Lolos Anev', PERLU_PERBAIKAN: 'Perlu Perbaikan' };
function anevTerakhir(litmasId) {
  return db.prepare(`SELECT a.*, u.nama AS pemeriksa_nama FROM anev_litmas a LEFT JOIN users u ON u.id=a.pemeriksa_id WHERE a.litmas_id=? ORDER BY a.id DESC LIMIT 1`).get(litmasId) || null;
}
function anevStatusDariHasil(hasil) {
  if (hasil === 'LAYAK_SIDANG') return 'Lolos Anev';
  if (hasil === 'PERLU_PERBAIKAN') return 'Perlu Perbaikan';
  return 'Belum Diperiksa';
}
function anevStatusLitmas(litmasId) {
  const l = db.prepare('SELECT * FROM litmas WHERE id=?').get(litmasId);
  const t = anevTerakhir(litmasId);
  return l ? anevStatusUntukLitmas(l, t ? t.hasil : null) : anevStatusDariHasil(t ? t.hasil : null);
}
// Satu definisi antrean menunggu anev (menu Anev, kartu Beranda,
// Agenda, Monitoring): Litmas Selesai noreg >=2027, belum lolos
// terakhir, belum diajukan sidang. Arsip disaring pemanggil/daftar.
const MENUNGGU_ANEV_SQL = `l.status='Selesai' AND ${tahunNoregSQL('l')} >= 2027 AND NOT EXISTS (SELECT 1 FROM anev_litmas a WHERE a.litmas_id=l.id AND a.hasil='LAYAK_SIDANG' AND NOT EXISTS (SELECT 1 FROM anev_litmas b WHERE b.litmas_id=l.id AND b.id > a.id)) AND NOT EXISTS (SELECT 1 FROM sidang_klien sk WHERE sk.litmas_id IN (CAST(l.id AS TEXT), CAST(l.id AS TEXT)||'.0'))`;
// Baris antrean anev lengkap (termasuk penugasan aktif walau Litmas
// sedang direvisi Masuk/Diproses, dan lolos 30 hari terakhir untuk
// tab Litmas saya). Klasifikasi tab/status di JS dari baris ini.
function daftarAntreanAnev() {
  const rows = db.prepare(`SELECT l.id AS litmas_id, l.no_permintaan, l.klien_id, k.nama AS klien_nama,
      k.no_registrasi, k.no_register_lama, k.kategori, l.jenis_litmas, l.pk_id AS penulis_id,
      u.nama AS penulis_nama, u.jabatan_fungsional AS penulis_jabatan, l.deadline, l.status AS litmas_status,
      l.tgl_permintaan, l.tgl_diterima, l.pemohon, l.rekomendasi,
      ${tahunNoregSQL('l')} AS tahun_noreg,
      (SELECT a.hasil FROM anev_litmas a WHERE a.litmas_id=l.id ORDER BY a.id DESC LIMIT 1) AS anev_hasil_terakhir,
      (SELECT a.tgl_periksa FROM anev_litmas a WHERE a.litmas_id=l.id ORDER BY a.id DESC LIMIT 1) AS anev_tgl_terakhir,
      (SELECT u3.nama FROM anev_litmas a LEFT JOIN users u3 ON u3.id=a.pemeriksa_id WHERE a.litmas_id=l.id ORDER BY a.id DESC LIMIT 1) AS anev_pemeriksa_terakhir_nama,
      ap.id AS penugasan_id, ap.pemeriksa_id, pu.nama AS pemeriksa_nama, pu.jabatan_fungsional AS pemeriksa_jabatan,
      ap.tgl_ditugaskan, ap.diterima_pada, ap.ditugaskan_oleh,
      (SELECT MAX(e.created_at) FROM alur_event e JOIN alur_kasus ak ON ak.id=e.alur_id WHERE ak.litmas_id=l.id AND e.jenis IN ('LITMAS_DIKIRIM','LITMAS_SELESAI')) AS tgl_selesai_event
    FROM litmas l
    JOIN klien k ON k.id=CAST(l.klien_id AS INTEGER)
    LEFT JOIN users u ON u.id=CAST(l.pk_id AS INTEGER)
    LEFT JOIN anev_penugasan ap ON ap.id=(SELECT ap2.id FROM anev_penugasan ap2 WHERE ap2.litmas_id=l.id AND ap2.status='DITUGASKAN' ORDER BY ap2.id DESC LIMIT 1)
    LEFT JOIN users pu ON pu.id=CAST(ap.pemeriksa_id AS INTEGER)
    WHERE l.arsip_pada IS NULL AND k.arsip_pada IS NULL AND ${tahunNoregSQL('l')} >= 2027
      AND NOT EXISTS (SELECT 1 FROM sidang_klien sk WHERE sk.litmas_id IN (CAST(l.id AS TEXT), CAST(l.id AS TEXT)||'.0'))
      AND (
        (l.status='Selesai' AND NOT EXISTS (SELECT 1 FROM anev_litmas a WHERE a.litmas_id=l.id AND a.hasil='LAYAK_SIDANG' AND NOT EXISTS (SELECT 1 FROM anev_litmas b WHERE b.litmas_id=l.id AND b.id > a.id)))
        OR ap.id IS NOT NULL
        OR EXISTS (SELECT 1 FROM anev_litmas a WHERE a.litmas_id=l.id AND a.hasil='LAYAK_SIDANG' AND a.tgl_periksa >= date('now','localtime','-30 days') AND NOT EXISTS (SELECT 1 FROM anev_litmas b WHERE b.litmas_id=l.id AND b.id > a.id))
      )
    ORDER BY COALESCE(ap.tgl_ditugaskan, l.tgl_diterima, l.tgl_permintaan), l.id`).all();
  return rows.map(r => {
    const lolos = r.anev_hasil_terakhir === 'LAYAK_SIDANG';
    const statusAnev = lolos ? 'LOLOS'
      : r.anev_hasil_terakhir === 'PERLU_PERBAIKAN' ? 'PERLU_PERBAIKAN'
      : r.penugasan_id && r.diterima_pada ? 'DIPERIKSA'
      : r.penugasan_id ? 'MENUNGGU_DITERIMA'
      : 'MENUNGGU_PEMERIKSA';
    return { ...r, status_anev: statusAnev,
      status_anev_label: { LOLOS: 'Lolos Anev', PERLU_PERBAIKAN: 'Perlu Perbaikan', DIPERIKSA: 'Diperiksa', MENUNGGU_DITERIMA: 'Menunggu pemeriksa menerima', MENUNGGU_PEMERIKSA: 'Menunggu pemeriksa' }[statusAnev],
      tgl_selesai: r.tgl_selesai_event || r.tgl_diterima || r.tgl_permintaan || null };
  });
}
function barisAnevUntukUser(user, r) {
  const penulis = r.penulis_id && Number(r.penulis_id) === Number(user.id);
  const pemeriksa = r.pemeriksa_id && Number(r.pemeriksa_id) === Number(user.id);
  const litmasRingkas = { id: r.litmas_id, no_permintaan: r.no_permintaan, pk_id: r.penulis_id, status: r.litmas_status };
  const bolehKlaim = !r.penugasan_id && sahKlaimAnev(user, litmasRingkas);
  return { ...r, adalah_penulis: !!penulis, adalah_pemeriksa: !!pemeriksa,
    boleh_klaim: !!bolehKlaim,
    boleh_terima: !!(pemeriksa && !r.diterima_pada && r.status_anev !== 'LOLOS'),
    boleh_putuskan: !!(pemeriksa && r.diterima_pada && r.litmas_status === 'Selesai' && r.status_anev !== 'LOLOS'),
    boleh_pilih_pemeriksa: !!(penulis && r.status_anev !== 'LOLOS' && r.status_anev !== 'PERLU_PERBAIKAN' && !r.diterima_pada) };
}
// Menunggu anev dalam scope pengguna (kartu Beranda + Agenda):
// Kepala/Admin semua, Kasi/Kasubsi kategori seksinya, PK penulis/
// pemeriksa ditugaskan/yang sah ia klaim.
function daftarMenungguAnev(user) {
  return daftarAntreanAnev()
    .filter(r => r.litmas_status === 'Selesai' && r.status_anev !== 'LOLOS')
    .filter(r => {
      if (user.peran === 'KEPALA' || user.peran === 'ADMIN_TU') return true;
      if (user.peran === 'KASI' || user.peran.startsWith('KASUBSI')) {
        return r.kategori === (user.seksi === 'BKA' ? 'Anak' : 'Dewasa');
      }
      if (user.peran === 'PK') {
        const b = barisAnevUntukUser(user, r);
        return b.adalah_penulis || b.adalah_pemeriksa || b.boleh_klaim;
      }
      return false;
    });
}
// ---------- v1.29 — Pendampingan (layanan tersendiri) ----------
// Daftar/detail mengikuti pola Litmas: PK hanya melihat pendampingan
// yang PK-nya dia ATAU kliennya caseload dia (saring di server);
// Kasi/Kasubsi seksi kategorinya; peran lain semua. Klien/pendampingan
// terarsip disaring untuk non-Admin TU. Tambah manual hanya Registrasi
// (matriks pendampingan/buat + fungsi OPERATOR_REGISTRASI); impor
// massal hanya lewat tools/impor-pendampingan.mjs.
const JENIS_PENDAMPINGAN = {
  'Pendampingan.Pol': 'Pendampingan di Kepolisian',
  'Pendampingan.Kjk': 'Pendampingan di Kejaksaan',
  'Pendampingan.PN': 'Pendampingan di Pengadilan',
  'Div.Pol': 'Pendampingan Diversi di Kepolisian',
  'Div.Kjk': 'Pendampingan Diversi di Kejaksaan',
  'Div.PN': 'Pendampingan Diversi di Pengadilan',
};
function labelJenisPendampingan(jenis) {
  return JENIS_PENDAMPINGAN[jenis] || jenis || 'Pendampingan';
}
function pendampinganScopeWhere(user) {
  if (user.peran === 'PK') {
    return { where: '(pd.pk_id = ? OR k.pk_id = ?) AND k.arsip_pada IS NULL AND pd.arsip_pada IS NULL', params: [String(user.id), String(user.id)] };
  }
  const s = klienScope(user);
  // Admin TU melihat baris terarsip hanya lewat menu Arsip; daftar
  // pendampingan menyaring terarsip untuk semua peran (pola Litmas).
  return { where: `${s.where} AND pd.arsip_pada IS NULL`, params: [...s.params] };
}
app.get('/api/pendampingan', requireAuth, requireMatrix('pendampingan', 'lihat', 'KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'PK', 'ADMIN_TU'), (req, res) => {
  const sc = pendampinganScopeWhere(req.user);
  let where = sc.where; const params = [...sc.params];
  if (req.query.jenis) { where += ' AND pd.jenis = ?'; params.push(req.query.jenis); }
  if (req.query.status) { where += ' AND pd.status = ?'; params.push(req.query.status); }
  if (req.query.pk_id) { where += ' AND pd.pk_id = ?'; params.push(String(req.query.pk_id)); }
  if (req.query.pk_kosong === '1') where += ' AND pd.pk_id IS NULL';
  if (req.query.tahun && req.query.tahun !== 'semua' && /^\d{4}$/.test(req.query.tahun)) {
    where += " AND strftime('%Y', COALESCE(NULLIF(pd.tgl_pendampingan,''), pd.tgl_registrasi)) = ?";
    params.push(req.query.tahun);
  }
  const q = String(req.query.q || '').trim();
  if (q) { where += ' AND (k.nama LIKE ? OR k.no_registrasi LIKE ? OR k.no_register_lama LIKE ? OR pd.no_register LIKE ?)'; params.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`); }
  const dari = `FROM pendampingan pd JOIN klien k ON pd.klien_id IN (CAST(k.id AS TEXT), CAST(k.id AS TEXT)||'.0') LEFT JOIN users u ON u.id = CAST(pd.pk_id AS INTEGER) WHERE ${where}`;
  const total = db.prepare(`SELECT COUNT(*) c ${dari}`).get(...params).c;
  const sql = `SELECT pd.*, k.nama AS klien_nama, k.kategori AS klien_kategori, k.no_registrasi AS klien_no_registrasi, k.no_register_lama AS klien_no_register_lama, u.nama AS pk_nama ${dari} ORDER BY COALESCE(NULLIF(pd.tgl_pendampingan,''), pd.tgl_registrasi) DESC, pd.id DESC`;
  let rows;
  if (req.query.page == null && req.query.limit == null) rows = db.prepare(sql).all(...params);
  else { const { limit, offset } = pageParams(req); rows = db.prepare(sql + ' LIMIT ? OFFSET ?').all(...params, limit, offset); }
  res.json(pagedResult(req, rows.map(r => ({ ...r, jenis_label: labelJenisPendampingan(r.jenis) })), total));
});
app.get('/api/pendampingan/tahun', requireAuth, requireMatrix('pendampingan', 'lihat', 'KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'PK', 'ADMIN_TU'), (req, res) => {
  const sc = pendampinganScopeWhere(req.user);
  const tahun = db.prepare(`SELECT strftime('%Y', COALESCE(NULLIF(pd.tgl_pendampingan,''), pd.tgl_registrasi)) AS tahun, COUNT(*) AS jumlah FROM pendampingan pd JOIN klien k ON pd.klien_id IN (CAST(k.id AS TEXT), CAST(k.id AS TEXT)||'.0') WHERE ${sc.where} AND COALESCE(NULLIF(pd.tgl_pendampingan,''), pd.tgl_registrasi) IS NOT NULL GROUP BY tahun ORDER BY tahun DESC`).all(...sc.params);
  res.json({ tahun });
});
app.get('/api/pendampingan/:id', requireAuth, requireMatrix('pendampingan', 'lihat', 'KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'PK', 'ADMIN_TU'), (req, res) => {
  const r = db.prepare(`SELECT pd.*, k.nama AS klien_nama, k.kategori AS klien_kategori, k.no_registrasi AS klien_no_registrasi, k.no_register_lama AS klien_no_register_lama, k.pk_id AS klien_pk_id, u.nama AS pk_nama
    FROM pendampingan pd JOIN klien k ON k.id = CAST(pd.klien_id AS INTEGER) LEFT JOIN users u ON u.id = CAST(pd.pk_id AS INTEGER) WHERE pd.id=?`).get(req.params.id);
  if (!r) return res.status(404).json({ error: 'Pendampingan tidak ditemukan' });
  if ((r.arsip_pada || barisTerarsip('klien', r.klien_id)) && req.user.peran !== 'ADMIN_TU') return res.status(404).json({ error: 'Pendampingan tidak ditemukan' });
  const k = getKlienFor(req.user, r.klien_id);
  if (!k || k === 'forbidden') {
    // PK pemilik pendampingan boleh melihat detailnya walau klien
    // bukan caseload/Litmas-nya (getKlienFor sudah memuat cabang
    // pendampingan; ini pengaman bila klien terarsip dsb.).
    if (!(req.user.peran === 'PK' && String(r.pk_id) === String(req.user.id) && !r.arsip_pada)) {
      return res.status(403).json({ error: 'Tidak berhak' });
    }
  }
  if (req.user.peran === 'PK' && String(r.pk_id) !== String(req.user.id) && String(r.klien_pk_id) !== String(req.user.id)) {
    return res.status(403).json({ error: 'Tidak berhak' });
  }
  const { klien_pk_id, ...isi } = r;
  res.json({ ...isi, jenis_label: labelJenisPendampingan(r.jenis) });
});
app.post('/api/pendampingan', requireAuth, (req, res) => { // v1.49 satu pintu — semua peran ditolak berarahan, bukan 403 gerbang duluan
  return res.status(400).json({ error: 'Pendampingan tidak ditambah manual di menu ini. Layanan hanya di-assign lewat wizard Registrasi (langkah Assign Layanan) — menu ini untuk melihat, memantau, dan mencatat pelaksanaan.' });
});
// Catat pelaksanaan pendampingan: hasil terisi = Selesai, kosong =
// Berjalan — status turunan aktivitas, tidak diubah manual.
// PK pemilik/caseload atau Bagian Registrasi/Admin TU; Kepala
// baca-saja.
app.put('/api/pendampingan/:id', requireAuth, (req, res) => {
  const r = db.prepare('SELECT * FROM pendampingan WHERE id=?').get(req.params.id);
  if (!r || (r.arsip_pada && req.user.peran !== 'ADMIN_TU')) return res.status(404).json({ error: 'Pendampingan tidak ditemukan' });
  const k = getKlienFor(req.user, r.klien_id);
  const boleh = adalahBagianRegistrasi(req.user)
    || (req.user.peran === 'PK' && (String(r.pk_id) === String(req.user.id) || (k && k !== 'forbidden')));
  if (!boleh) return res.status(403).json({ error: 'Catat pelaksanaan pendampingan hanya PK pendamping/caseload atau Bagian Registrasi.' });
  const b = req.body || {};
  const bersih = (v) => (v === undefined ? undefined : (v === null || String(v).trim() === '' ? null : String(v).trim()));
  const hasil = b.hasil !== undefined ? bersih(b.hasil) : r.hasil;
  const statusTurunan = hasil && String(hasil).trim() ? 'Selesai' : 'Berjalan';
  if (b.status !== undefined && b.status !== statusTurunan) {
    return res.status(400).json({ error: 'Status pendampingan berubah otomatis dari hasil pelaksanaan — isi hasil untuk menyatakan Selesai, kosongkan bila masih Berjalan.' });
  }
  const sets = ['hasil=?', 'status=?']; const vals = [hasil, statusTurunan];
  for (const f of ['tgl_pendampingan', 'asal_permintaan', 'nama_penyidik', 'nama_jaksa', 'nama_hakim', 'file_berita_acara', 'no_sk', 'file_penetapan']) {
    if (b[f] !== undefined) { sets.push(`${f}=?`); vals.push(bersih(b[f])); }
  }
  db.prepare(`UPDATE pendampingan SET ${sets.join(', ')} WHERE id=?`).run(...vals, r.id);
  logAkt(r.klien_id, req.user.id, 'Pelaksanaan pendampingan dicatat', `${labelJenisPendampingan(r.jenis)} — status turunan ${statusTurunan}`);
  res.json({ ok: true, id: r.id, status: statusTurunan, status_turunan: statusTurunan });
});
// ---------- v1.31 — Menu Anev + gerbang putusan mutlak ----------
// Antrean tab per peran; isi disaring server. Pejabat/Admin TU hanya
// tab Semua antrean baca-saja (progres), tidak bisa menunjuk,
// mengklaim, memutuskan, atau menulis chat.
app.get('/api/anev/antrean', requireAuth, requireMatrix('anev', 'lihat', 'KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'PK', 'ADMIN_TU'), (req, res) => {
  const pool = adalahPemeriksaAnev(req.user);
  const pejabatBaca = PEJABAT_BACA_ANEV.includes(req.user.peran) || req.user.peran === 'ADMIN_TU';
  const semuaBaris = daftarAntreanAnev().map(r => barisAnevUntukUser(req.user, r));
  const ditugaskanSaya = pool ? semuaBaris.filter(r => r.adalah_pemeriksa && r.status_anev !== 'LOLOS') : [];
  const menungguPemeriksa = pool ? semuaBaris.filter(r => r.boleh_klaim) : [];
  const litmasSaya = req.user.peran === 'PK' ? semuaBaris.filter(r => r.adalah_penulis) : [];
  const semua = pejabatBaca ? semuaBaris.filter(r => r.status_anev !== 'LOLOS' && (
    req.user.peran === 'KEPALA' || req.user.peran === 'ADMIN_TU'
    || r.kategori === (req.user.seksi === 'BKA' ? 'Anak' : 'Dewasa'))) : [];
  const badge = pool ? ditugaskanSaya.length + menungguPemeriksa.length
    : req.user.peran === 'PK' ? litmasSaya.filter(r => r.status_anev === 'PERLU_PERBAIKAN').length
    : semua.length;
  res.json({
    adalah_pemeriksa_pool: pool,
    jabatan_fungsional: req.user.jabatan_fungsional || null,
    ditugaskanSaya, menungguPemeriksa, litmasSaya, semua,
    hitungan: { ditugaskanSaya: ditugaskanSaya.length, menungguPemeriksa: menungguPemeriksa.length, litmasSaya: litmasSaya.length, semua: semua.length, badge },
  });
});
app.get('/api/litmas/:id/anev', requireAuth, (req, res) => {
  const l = db.prepare('SELECT * FROM litmas WHERE id=?').get(req.params.id);
  if (!l || (req.user.peran !== 'ADMIN_TU' && litmasAtauKlienTerarsip(l))) return res.status(404).json({ error: 'Litmas tidak ditemukan' });
  const k = klienUntukAnev(req.user, l);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak' });
  const rows = db.prepare(`SELECT a.*, u.nama AS pemeriksa_nama FROM anev_litmas a LEFT JOIN users u ON u.id=a.pemeriksa_id WHERE a.litmas_id=? ORDER BY a.id DESC`).all(l.id);
  res.json({ litmas_id: l.id, status: anevStatusUntukLitmas(l, rows.length ? rows[0].hasil : null), dianggap_lulus: anevDianggapLulus(l) ? 1 : 0, tahun_noreg: tahunNoregLitmas(l), riwayat: rows, penugasan: anevPenugasanAktif(l.id) });
});
// Calon pemeriksa: penulis, pool, dan pejabat/Admin (monitoring)
// boleh melihat; yang menunjuk hanya penulis.
app.get('/api/litmas/:id/anev/calon', requireAuth, (req, res) => {
  const l = db.prepare('SELECT * FROM litmas WHERE id=?').get(req.params.id);
  if (!l || (req.user.peran !== 'ADMIN_TU' && litmasAtauKlienTerarsip(l))) return res.status(404).json({ error: 'Litmas tidak ditemukan' });
  const isPenulis = l.pk_id && Number(l.pk_id) === Number(req.user.id);
  if (!isPenulis && !adalahPemeriksaAnev(req.user) && !PEJABAT_BACA_ANEV.includes(req.user.peran) && req.user.peran !== 'ADMIN_TU') {
    return res.status(403).json({ error: 'Hanya PK penulis Litmas, PK Muda/PK Madya, atau pejabat/Admin TU yang boleh melihat calon pemeriksa' });
  }
  if (!isPenulis && (PEJABAT_BACA_ANEV.includes(req.user.peran) && req.user.peran !== 'KEPALA')) {
    const k = klienUntukAnev(req.user, l);
    if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  }
  const calon = calonAnevUntukLitmas(l).map(u => ({ id: u.id, nama: u.nama, peran: u.peran, peran_label: PERAN_LABEL[u.peran], jabatan_fungsional: u.jabatan_fungsional || null, jabatan_label: u.jabatan_label || null, seksi: u.seksi, sumber: u.sumber }));
  res.json({ litmas_id: l.id, dianggap_lulus: anevDianggapLulus(l) ? 1 : 0, tahun_noreg: tahunNoregLitmas(l), penugasan: anevPenugasanAktif(l.id), calon });
});
// Penulis memilih pemeriksa. Ganti pemeriksa hanya sebelum diterima
// dan sebelum putusan PERLU_PERBAIKAN — revisi kembali ke anev yang
// sama (hasil mutlak, tidak bisa belanja pemeriksa).
app.post('/api/litmas/:id/anev/assign', requireAuth, (req, res) => {
  const l = db.prepare('SELECT * FROM litmas WHERE id=?').get(req.params.id);
  if (!l || (req.user.peran !== 'ADMIN_TU' && litmasAtauKlienTerarsip(l))) return res.status(404).json({ error: 'Litmas tidak ditemukan' });
  const isPenulis = l.pk_id && Number(l.pk_id) === Number(req.user.id);
  if (!isPenulis) return res.status(403).json({ error: 'Hanya PK penulis Litmas yang boleh memilih pemeriksa anev — pejabat hanya melihat progres' });
  if (anevDianggapLulus(l)) return res.status(400).json({ error: 'Litmas tahun 2026 ke bawah dianggap sudah lulus anev — tidak perlu ditugaskan pemeriksa' });
  const pemeriksaId = Number((req.body || {}).pemeriksa_id);
  if (!pemeriksaId) return res.status(400).json({ error: 'pemeriksa_id wajib diisi' });
  const terakhir = anevTerakhir(l.id);
  if (terakhir && terakhir.hasil === 'LAYAK_SIDANG') return res.status(400).json({ error: 'Pemeriksa anev tidak bisa diganti — Litmas ini sudah dinyatakan Lolos Anev (hasil mutlak pemeriksa)' });
  if (terakhir && terakhir.hasil === 'PERLU_PERBAIKAN') return res.status(400).json({ error: 'Revisi Litmas kembali ke pemeriksa anev yang sama — pemeriksa tidak bisa diganti sesudah putusan Perlu Perbaikan' });
  const penugasanLama = anevPenugasanAktif(l.id);
  if (penugasanLama && penugasanLama.diterima_pada && Number(penugasanLama.pemeriksa_id) !== pemeriksaId) {
    return res.status(400).json({ error: 'Pemeriksa sudah mengklaim/menerima tugas anev ini — pemeriksa tidak bisa diganti' });
  }
  if (penugasanLama && Number(penugasanLama.pemeriksa_id) === pemeriksaId) {
    return res.json({ ok: true, id: penugasanLama.id, penugasan: penugasanLama });
  }
  const p = calonAnevUntukLitmas(l).find(x => x.id === pemeriksaId);
  if (!p) return res.status(400).json({ error: 'Pemeriksa tidak memenuhi syarat anev untuk Litmas ini — pilih PK Muda/PK Madya setingkat atau di atas penulis dari daftar calon' });
  let info;
  jalankanTransaksi(() => {
    db.prepare("UPDATE anev_penugasan SET status='DIBATALKAN' WHERE litmas_id=? AND status='DITUGASKAN'").run(sid(l.id));
    info = db.prepare('INSERT INTO anev_penugasan (litmas_id,pemeriksa_id,ditugaskan_oleh) VALUES (?,?,?)').run(sid(l.id), sid(pemeriksaId), sid(req.user.id));
  });
  tambahPesanSistemAnev(l, penugasanLama ? `Pemeriksa anev diganti: ${penugasanLama.pemeriksa_nama || '—'} → ${p.nama} (dipilih oleh ${req.user.nama}) — menunggu pemeriksa mengklaim/menerima.` : `Pemeriksa anev dipilih: ${p.nama} (dipilih oleh ${req.user.nama}) — menunggu pemeriksa mengklaim/menerima.`);
  const alur = cariAlurTerbuka(l.klien_id, l.id);
  if (alur) setTahapAlur(alur.id, 'ANEV', { eventJenis: 'ANEV_DITUGASKAN', judul: `Anev ditugaskan ke ${p.nama}`, catatan: `Pemeriksa: ${p.nama} (${p.jabatan_label || PERAN_LABEL[p.peran] || p.peran}) — dipilih oleh ${req.user.nama}`, actorId: req.user.id, refTabel: 'anev_penugasan', refId: info.lastInsertRowid });
  logAkt(l.klien_id, req.user.id, 'Anev ditugaskan', `Litmas ${l.no_permintaan || l.id} — pemeriksa anev: ${p.nama}`);
  res.json({ ok: true, id: info.lastInsertRowid, penugasan: anevPenugasanAktif(l.id) });
});
// Klaim/menerima: pemeriksa yang dipilih penulis menerima tugasnya,
// atau pemeriksa pool mengambil Litmas yang belum ditugaskan dari
// antrean Menunggu pemeriksa. Putusan wajib sesudah langkah ini.
app.post('/api/litmas/:id/anev/klaim', requireAuth, requirePemeriksaAnev, (req, res) => {
  const l = db.prepare('SELECT * FROM litmas WHERE id=?').get(req.params.id);
  if (!l || litmasAtauKlienTerarsip(l)) return res.status(404).json({ error: 'Litmas tidak ditemukan' });
  if (l.pk_id && Number(l.pk_id) === Number(req.user.id)) return res.status(403).json({ error: 'PK penulis Litmas tidak boleh memeriksa (anev) Litmas-nya sendiri — minta pemeriksa lain' });
  if (anevDianggapLulus(l)) return res.status(400).json({ error: 'Litmas tahun 2026 ke bawah dianggap sudah lulus anev — tidak masuk antrean Anev' });
  const errJenjang = cekAnevJenjang(req.user, l);
  if (errJenjang) return res.status(400).json({ error: errJenjang });
  const terakhir = anevTerakhir(l.id);
  if (terakhir && terakhir.hasil === 'LAYAK_SIDANG') return res.status(400).json({ error: 'Litmas ini sudah dinyatakan Lolos Anev (hasil mutlak pemeriksa)' });
  if (litmasSudahSidang(l.id)) return res.status(400).json({ error: 'Litmas ini sudah diajukan ke Sidang TPP' });
  let hasilKlaim = null;
  try {
    jalankanTransaksi(() => {
      const tugasan = anevPenugasanAktif(l.id);
      if (tugasan && Number(tugasan.pemeriksa_id) !== Number(req.user.id)) {
        const e = new Error(`Anev Litmas ini sudah ditugaskan ke ${tugasan.pemeriksa_nama} — hanya pemeriksa itu yang boleh mengklaim/menerima dan memutuskan`);
        e.status = 409; throw e;
      }
      if (tugasan) {
        if (!tugasan.diterima_pada) {
          db.prepare("UPDATE anev_penugasan SET diterima_pada=datetime('now','localtime') WHERE id=?").run(sid(tugasan.id));
          hasilKlaim = { id: tugasan.id, baru: false, diterimaBaru: true };
        } else {
          hasilKlaim = { id: tugasan.id, baru: false, diterimaBaru: false };
        }
        return;
      }
      if (l.status !== 'Selesai') {
        const e = new Error('Litmas belum Selesai — antrean Anev hanya untuk Litmas yang sudah selesai ditulis');
        e.status = 400; throw e;
      }
      const info = db.prepare("INSERT INTO anev_penugasan (litmas_id,pemeriksa_id,ditugaskan_oleh,diterima_pada) VALUES (?,?,?,datetime('now','localtime'))")
        .run(sid(l.id), sid(req.user.id), sid(req.user.id));
      hasilKlaim = { id: info.lastInsertRowid, baru: true, diterimaBaru: true };
    });
  } catch (e) {
    return res.status(e.status || 400).json({ error: e.message });
  }
  if (hasilKlaim.diterimaBaru) {
    tambahPesanSistemAnev(l, hasilKlaim.baru
      ? `Pemeriksa anev mengambil tugas: ${req.user.nama} (${JABATAN_LABEL[req.user.jabatan_fungsional] || ''}) — pemeriksaan dimulai.`
      : `Pemeriksa anev menerima tugas: ${req.user.nama} (${JABATAN_LABEL[req.user.jabatan_fungsional] || ''}) — pemeriksaan dimulai.`);
    const alur = cariAlurTerbuka(l.klien_id, l.id);
    if (alur) setTahapAlur(alur.id, 'ANEV', { eventJenis: 'ANEV_DITUGASKAN', judul: `Anev diklaim ${req.user.nama}`, catatan: `Pemeriksa: ${req.user.nama} (${JABATAN_LABEL[req.user.jabatan_fungsional] || ''})`, actorId: req.user.id, refTabel: 'anev_penugasan', refId: hasilKlaim.id });
    logAkt(l.klien_id, req.user.id, 'Anev diklaim', `Litmas ${l.no_permintaan || l.id} — pemeriksa anev: ${req.user.nama}`);
  }
  res.json({ ok: true, id: hasilKlaim.id, penugasan: anevPenugasanAktif(l.id) });
});
// Putusan anev — MUTLAK pemeriksa yang ditugaskan dan sudah
// mengklaim/menerima. Tidak ada override peran mana pun.
app.post('/api/litmas/:id/anev', requireAuth, requirePemeriksaAnev, (req, res) => {
  const l = db.prepare('SELECT * FROM litmas WHERE id=?').get(req.params.id);
  if (!l || litmasAtauKlienTerarsip(l)) return res.status(404).json({ error: 'Litmas tidak ditemukan' });
  if (l.pk_id && Number(l.pk_id) === Number(req.user.id)) return res.status(403).json({ error: 'PK penulis Litmas tidak boleh memeriksa (anev) Litmas-nya sendiri — minta pemeriksa lain' });
  if (anevDianggapLulus(l)) return res.status(400).json({ error: 'Litmas tahun 2026 ke bawah dianggap sudah lulus anev — putusan anev baru hanya untuk Litmas 2027 ke atas' });
  if (l.status !== 'Selesai') return res.status(400).json({ error: 'Litmas belum Selesai — anev memeriksa laporan yang sudah selesai ditulis' });
  const tugasan = anevPenugasanAktif(l.id);
  if (!tugasan || Number(tugasan.pemeriksa_id) !== Number(req.user.id)) {
    return res.status(403).json({ error: tugasan ? `Anev Litmas ini ditugaskan ke ${tugasan.pemeriksa_nama} — hanya pemeriksa itu yang boleh memutuskan (hasil anev mutlak pemeriksa)` : 'Litmas ini belum ditugaskan ke Anda — dipilih penulis dulu atau klaim dari antrean Menunggu pemeriksa, baru memutuskan' });
  }
  if (!tugasan.diterima_pada) return res.status(403).json({ error: 'Klaim/terima dulu tugas anev ini, baru memutuskan' });
  const errJenjang = cekAnevJenjang(req.user, l);
  if (errJenjang) return res.status(400).json({ error: errJenjang });
  const terakhir = anevTerakhir(l.id);
  if (terakhir && terakhir.hasil === 'LAYAK_SIDANG') return res.status(400).json({ error: 'Litmas ini sudah dinyatakan Lolos Anev (hasil mutlak pemeriksa) — putusan tidak bisa diubah' });
  if (litmasSudahSidang(l.id)) return res.status(400).json({ error: 'Litmas ini sudah diajukan ke Sidang TPP' });
  const hasil = String((req.body || {}).hasil || '').toUpperCase();
  if (!['LAYAK_SIDANG', 'PERLU_PERBAIKAN'].includes(hasil)) return res.status(400).json({ error: 'hasil harus LAYAK_SIDANG atau PERLU_PERBAIKAN' });
  const catatan = String((req.body || {}).catatan || '').trim();
  if (hasil === 'PERLU_PERBAIKAN' && !catatan) return res.status(400).json({ error: 'catatan wajib diisi bila hasil Perlu Perbaikan — tulis apa yang harus diperbaiki PK' });
  const info = db.prepare('INSERT INTO anev_litmas (litmas_id,pemeriksa_id,hasil,catatan,tgl_periksa) VALUES (?,?,?,?,?)')
    .run(sid(l.id), sid(req.user.id), hasil, catatan || null, (req.body || {}).tgl_periksa || hariIniLocal());
  tambahPesanSistemAnev(l, hasil === 'LAYAK_SIDANG'
    ? `Anev: Lolos — Litmas disetujui oleh ${req.user.nama} dan masuk antrean Sidang TPP.${catatan ? ' Catatan pemeriksa: ' + catatan : ''}`
    : `Anev: Perlu Perbaikan — ${catatan} (oleh ${req.user.nama}) Revisi kembali ke pemeriksa yang sama.`);
  if (hasil === 'PERLU_PERBAIKAN' && l.pk_id) {
    const pkUser = db.prepare("SELECT id FROM users WHERE id=? AND peran='PK' AND aktif=1").get(l.pk_id);
    const sudah = pkUser ? db.prepare("SELECT id FROM tugas_pk WHERE litmas_id=? AND jenis_tugas='Perbaiki Litmas (Anev)' AND status IN ('BARU','DIPROSES') LIMIT 1").get(l.id) : null;
    if (pkUser && !sudah) {
      const deadline = l.deadline || tambahHariKerja(hariIniLocal(), 7);
      db.prepare('INSERT INTO tugas_pk (pk_id,klien_id,litmas_id,jenis_tugas,deskripsi,deadline,dibuat_oleh) VALUES (?,?,?,?,?,?,?)')
        .run(sid(l.pk_id), sid(l.klien_id), sid(l.id), 'Perbaiki Litmas (Anev)', 'Anev: ' + catatan, deadline, sid(req.user.id));
    }
  }
  // LAYAK: penugasan selesai + antrean TPP. PERLU_PERBAIKAN:
  // penugasan tetap aktif+diterima, revisi kembali ke anev yang sama.
  if (hasil === 'LAYAK_SIDANG') {
    db.prepare("UPDATE anev_penugasan SET status='SELESAI' WHERE litmas_id=? AND status='DITUGASKAN'").run(sid(l.id));
  }
  try {
    let alur = cariAlurTerbuka(l.klien_id, l.id);
    if (!alur && hasil === 'LAYAK_SIDANG') {
      alur = buatAlur({ klien_id: l.klien_id, litmas_id: l.id, jenis_usulan: l.jenis_litmas || 'Pembimbingan', tahap: 'ANTRIAN_TPP', pk_id: l.pk_id, actorId: req.user.id, eventJenis: 'ANEV_HASIL', eventJudul: 'Anev: Lolos — masuk antrean Sidang TPP', eventCatatan: `Diperiksa oleh ${req.user.nama}${catatan ? ' — ' + catatan : ''}` });
    } else if (alur) {
      if (hasil === 'LAYAK_SIDANG') {
        setTahapAlur(alur.id, 'ANTRIAN_TPP', { eventJenis: 'ANEV_HASIL', judul: 'Anev: Lolos — masuk antrean Sidang TPP', catatan: `Diperiksa oleh ${req.user.nama}${catatan ? ' — ' + catatan : ''}`, actorId: req.user.id, refTabel: 'anev_litmas', refId: info.lastInsertRowid });
      } else if (!setTahapAlur(alur.id, 'PELAKSANAAN', { eventJenis: 'ANEV_HASIL', judul: 'Anev: Perlu Perbaikan — kembali ke PK', catatan: `Diperiksa oleh ${req.user.nama} — ${catatan}`, actorId: req.user.id, refTabel: 'anev_litmas', refId: info.lastInsertRowid })) {
        catatAlur(alur.id, { jenis: 'ANEV_HASIL', judul: 'Anev: Perlu Perbaikan — kembali ke PK', catatan: `Diperiksa oleh ${req.user.nama} — ${catatan}`, actorId: req.user.id, refTabel: 'anev_litmas', refId: info.lastInsertRowid });
      }
    }
  } catch (e) { console.log('v1.31 alur (anev) dilewati:', e.message); }
  logAkt(l.klien_id, req.user.id, 'Anev Litmas', `Litmas ${l.no_permintaan || l.id}: ${ANEV_HASIL_LABEL[hasil]} oleh ${req.user.nama}${catatan ? ' — ' + catatan : ''}`);
  res.json({ ok: true, id: info.lastInsertRowid, status: anevStatusDariHasil(hasil) });
});

// ---------- v1.12 — Chat diskusi anev per Litmas (Fayhsa 17:59 WIB) ----------
// PK dan pemeriksa berdiskusi sampai Litmas benar-benar disetujui anev.
// Chat TIDAK menggantikan putusan formal (LAYAK/PERLU_PERBAIKAN tetap
// lewat tombol putusan anev). Scope baca/tulis: bolehDiskusiAnev (§3).
app.get('/api/litmas/:id/diskusi', requireAuth, requireMatrix('litmas', 'lihat', 'KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'PK', 'ADMIN_TU'), (req, res) => {
  const l = db.prepare('SELECT * FROM litmas WHERE id=?').get(req.params.id);
  if (!l || (req.user.peran !== 'ADMIN_TU' && litmasAtauKlienTerarsip(l))) return res.status(404).json({ error: 'Litmas tidak ditemukan' });
  if (!bolehDiskusiAnev(req.user, l, false)) return res.status(403).json({ error: 'Tidak berhak membaca diskusi anev Litmas ini' });
  const rows = db.prepare(`SELECT d.*, u.nama AS pengirim_nama FROM diskusi_anev d LEFT JOIN users u ON u.id=d.pengirim_id WHERE d.litmas_id=? ORDER BY d.id ASC`).all(l.id);
  res.json({
    litmas_id: l.id,
    boleh_tulis: bolehDiskusiAnev(req.user, l, true),
    pesan: rows.map(r => ({ id: r.id, pengirim_id: r.pengirim_id, pengirim_nama: r.sistem ? null : (r.pengirim_nama || '—'), sistem: !!r.sistem, pesan: r.pesan, created_at: r.created_at }))
  });
});
app.post('/api/litmas/:id/diskusi', requireAuth, requireMatrix('litmas', 'lihat', 'KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'PK', 'ADMIN_TU'), (req, res) => { // v1.47 diskusi anev bukan buat Litmas; tulis diatur bolehDiskusiAnev
  const l = db.prepare('SELECT * FROM litmas WHERE id=?').get(req.params.id);
  if (!l || (req.user.peran !== 'ADMIN_TU' && litmasAtauKlienTerarsip(l))) return res.status(404).json({ error: 'Litmas tidak ditemukan' });
  if (!bolehDiskusiAnev(req.user, l, true)) return res.status(403).json({ error: 'Tidak berhak menulis di diskusi anev Litmas ini' });
  const pesan = String((req.body || {}).pesan || '').trim();
  if (!pesan) return res.status(400).json({ error: 'Pesan tidak boleh kosong' });
  if (pesan.length > 2000) return res.status(400).json({ error: 'Pesan maksimal 2000 karakter' });
  const alur = cariAlurTerbuka(l.klien_id, l.id);
  const info = db.prepare(`INSERT INTO diskusi_anev (litmas_id,alur_id,pengirim_id,pesan,sistem) VALUES (?,?,?, ?,0)`)
    .run(sid(l.id), sid(alur ? alur.id : null), sid(req.user.id), pesan);
  const row = db.prepare(`SELECT d.*, u.nama AS pengirim_nama FROM diskusi_anev d LEFT JOIN users u ON u.id=d.pengirim_id WHERE d.id=?`).get(info.lastInsertRowid);
  res.json({ ok: true, id: info.lastInsertRowid, pesan: { id: row.id, pengirim_id: row.pengirim_id, pengirim_nama: row.pengirim_nama, sistem: false, pesan: row.pesan, created_at: row.created_at } });
});

// ---------- Finalisasi Laporan pasca-TPP + Srikandi (revisi v1.6,
// Fayhsa 2 Des 2026, dikonfirmasi 12:17 WIB: berlaku untuk SEMUA hasil
// sidang yang sudah diputuskan — disetujui maupun ditolak) ----------
// Alur: Finalisasi (draft laporan) → Kirim via Srikandi (pengiriman
// dilakukan DI aplikasi Srikandi; Monalisa hanya mencatat tanggal kirim) →
// Kepala menandatangani di Srikandi → PK mengunduh PDF bertandatangan dan
// mengunggahnya kembali ke Monalisa + nomor surat keluar → SELESAI.
// Sidang hanya bisa berstatus Selesai bila finalisasi sudah SELESAI
// (PDF terunggah + nomor surat keluar terisi).
const FINALISASI_STATUS = ['DRAFT_FINALISASI', 'DIKIRIM_SRIKANDI', 'MENUNGGU_TTD', 'SELESAI'];
const FINALISASI_LABEL = { DRAFT_FINALISASI: 'Draft Finalisasi', DIKIRIM_SRIKANDI: 'Dikirim via Srikandi', MENUNGGU_TTD: 'Menunggu TTD Kepala', SELESAI: 'Finalisasi Selesai' };
const FINALISASI_TRANSISI = {
  DRAFT_FINALISASI: ['DIKIRIM_SRIKANDI', 'SELESAI'],
  DIKIRIM_SRIKANDI: ['MENUNGGU_TTD', 'DRAFT_FINALISASI', 'SELESAI'],
  MENUNGGU_TTD: ['SELESAI', 'DIKIRIM_SRIKANDI'],
  SELESAI: []
};
// Keputusan sidang yang dianggap "sudah diputuskan" (memicu kewajiban
// finalisasi): Disetujui / Ditolak / Perlu Perbaikan. 'Diajukan' dan
// 'Ditunda' bukan keputusan — tidak memicu gerbang.
const KEPUTUSAN_DIPUTUSKAN = ['Disetujui', 'Ditolak', 'Perlu Perbaikan'];
function bolehFinalisasi(user, sidangId) {
  if (['KEPALA', 'KASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER'].includes(user.peran)) return true;
  if (user.peran !== 'PK') return false;
  // PK pemilik kasus: PK dari salah satu Litmas/klien peserta sidang.
  const r = db.prepare(`SELECT 1 FROM sidang_klien sk JOIN klien k ON k.id=sk.klien_id LEFT JOIN litmas l ON l.id=sk.litmas_id WHERE sk.sidang_id IN (?, ?||\'.0\') AND (l.pk_id=? OR k.pk_id=?) LIMIT 1`).get(sid(sidangId), sid(sidangId), sid(user.id), sid(user.id));
  return !!r;
}
function pesertaSidangRows(sidangId) {
  return db.prepare(`SELECT sk.*, k.nama AS klien_nama, l.no_permintaan AS litmas_no
    FROM sidang_klien sk JOIN klien k ON k.id=sk.klien_id LEFT JOIN litmas l ON l.id=sk.litmas_id
    WHERE sk.sidang_id IN (?, ?||'.0') ORDER BY sk.id`).all(sid(sidangId), sid(sidangId));
}
function finalisasiDenganDokumen(sidangId) {
  const f = db.prepare(`SELECT f.*, u1.nama AS dikirim_nama, u2.nama AS diupload_nama, d.nama_asli AS dokumen_nama FROM finalisasi_laporan f LEFT JOIN users u1 ON u1.id=f.dikirim_oleh LEFT JOIN users u2 ON u2.id=f.diupload_oleh LEFT JOIN dokumen d ON d.id=f.dokumen_id WHERE f.sidang_id=?`).get(sidangId) || null;
  if (!f) return null;
  // v1.52 — peserta surat ini eksplisit per peserta; peserta sidang
  // yang tidak dipilih tampil dengan finalisasi_status null dan
  // tidak ikut dianggap terkirim.
  const terpilih = new Map(db.prepare('SELECT * FROM finalisasi_peserta WHERE finalisasi_id=?').all(f.id)
    .map(x => [String(x.sidang_klien_id), x]));
  f.peserta = pesertaSidangRows(sidangId).map(sk => {
    const fp = terpilih.get(String(sk.id)) || null;
    return {
      sidang_klien_id: sk.id, litmas_id: sk.litmas_id, klien_id: sk.klien_id,
      klien_nama: sk.klien_nama, litmas_no: sk.litmas_no, keputusan: sk.keputusan,
      dipilih: fp ? 1 : 0,
      finalisasi_status: fp ? fp.status : null,
      tgl_kirim_srikandi: fp ? fp.tgl_kirim_srikandi : null,
      terkirim_srikandi: fp && ['DIKIRIM_SRIKANDI', 'MENUNGGU_TTD', 'SELESAI'].includes(fp.status) ? 1 : 0,
    };
  });
  f.boleh_registrasi = bolehRegistrasiDariFinalisasi(f);
  return f;
}
// Peserta yang dipilih eksplisit untuk finalisasi surat ini.
// Kiriman: peserta_ids / sidang_klien_ids (id sidang_klien) atau
// litmas_ids. Tanpa kiriman (jalur lama/UI lama): semua peserta
// yang sudah diputuskan — pilihan itu kini tercatat eksplisit di
// finalisasi_peserta, bukan lagi ditebak dari peserta pertama.
function pesertaFinalisasiTerpilih(sidangId, b) {
  const semua = pesertaSidangRows(sidangId);
  const idsSk = b.peserta_ids || b.sidang_klien_ids || b.peserta_sidang_ids;
  const idsLitmas = b.litmas_ids;
  if (Array.isArray(idsSk)) {
    const mau = new Set(idsSk.map(x => String(x)));
    return { peserta: semua.filter(sk => mau.has(String(sk.id))), eksplisit: true, tidakDikenal: idsSk.filter(x => !semua.some(sk => String(sk.id) === String(x))) };
  }
  if (Array.isArray(idsLitmas)) {
    const mau = new Set(idsLitmas.map(x => String(x)));
    return { peserta: semua.filter(sk => mau.has(String(sk.litmas_id))), eksplisit: true, tidakDikenal: idsLitmas.filter(x => !semua.some(sk => String(sk.litmas_id) === String(x))) };
  }
  return { peserta: semua.filter(sk => KEPUTUSAN_DIPUTUSKAN.includes(sk.keputusan)), eksplisit: false, tidakDikenal: [] };
}
function catatPesertaFinalisasi(f, peserta, status, tglKirim, dikirimOleh) {
  for (const sk of peserta) {
    const ada = db.prepare('SELECT * FROM finalisasi_peserta WHERE sidang_klien_id=?').get(sk.id);
    if (ada) {
      db.prepare(`UPDATE finalisasi_peserta SET finalisasi_id=?, litmas_id=?, klien_id=?, status=?, tgl_kirim_srikandi=?, dikirim_oleh=?, updated_at=datetime('now','localtime') WHERE id=?`)
        .run(sid(f.id), sid(sk.litmas_id), sid(sk.klien_id), status, tglKirim || ada.tgl_kirim_srikandi, dikirimOleh || ada.dikirim_oleh, ada.id);
    } else {
      db.prepare(`INSERT INTO finalisasi_peserta (finalisasi_id,sidang_klien_id,litmas_id,klien_id,status,tgl_kirim_srikandi,dikirim_oleh) VALUES (?,?,?,?,?,?,?)`)
        .run(sid(f.id), sid(sk.id), sid(sk.litmas_id), sid(sk.klien_id), status, tglKirim || null, dikirimOleh || null);
    }
  }
}
// Sidang yang sudah diputuskan tapi finalisasi laporan belum SELESAI —
// dipakai Dashboard & Agenda (alias tabel sidang: sg).
// v1.52 — menunggu finalisasi per peserta: ada peserta diputuskan
// yang finalisasinya belum SELESAI (peserta eksplisit, atau surat
// lama tanpa peserta eksplisit yang belum SELESAI).
const MENUNGGU_FINALISASI_SQL = `EXISTS (SELECT 1 FROM sidang_klien sk2 WHERE sk2.sidang_id=sg.id AND sk2.keputusan IN ('Disetujui','Ditolak','Perlu Perbaikan')
  AND NOT EXISTS (SELECT 1 FROM finalisasi_peserta fp WHERE fp.sidang_klien_id=sk2.id AND fp.status='SELESAI')
  AND NOT EXISTS (SELECT 1 FROM finalisasi_laporan fl WHERE fl.sidang_id=sg.id AND fl.status='SELESAI'
    AND NOT EXISTS (SELECT 1 FROM finalisasi_peserta fp2 WHERE fp2.finalisasi_id=fl.id)))`;

// v1.52 — Antrean Sidang TPP resmi: Litmas Selesai yang lolos anev
// (hasil terakhir LAYAK_SIDANG; noreg <=2026 dianggap lulus turunan
// bingkai 2027), punya alur berjalan tertaut, dan belum jadi peserta
// sidang mana pun. Peserta Litmas hanya boleh lahir dari antrean ini
// — termasuk ke Sidang Gabungan/Izin/Pencabutan manual berlabel.
function dalamAntreanSidang(l) {
  if (!l || l.status !== 'Selesai') return { ok: false, alasan: 'Hanya Litmas Selesai yang bisa masuk Sidang TPP' };
  const anev = anevTerakhir(l.id);
  if (!anevDianggapLulus(l) && (!anev || anev.hasil !== 'LAYAK_SIDANG')) {
    return { ok: false, alasan: 'Litmas belum lolos anev — periksa dulu melalui Anev; peserta Sidang TPP hanya dari Antrean Sidang TPP' };
  }
  const sudah = db.prepare("SELECT sk.id, sk.keputusan FROM sidang_klien sk WHERE sk.litmas_id IN (?, ?||'.0') ORDER BY sk.id DESC LIMIT 1").get(sid(l.id), sid(l.id));
  if (sudah) return { ok: false, alasan: 'Litmas ini sudah jadi peserta Sidang TPP — tidak diajukan dobel ke sidang lain' };
  const alur = db.prepare("SELECT * FROM alur_kasus WHERE litmas_id IN (?, ?||'.0') ORDER BY id DESC LIMIT 1").get(sid(l.id), sid(l.id));
  if (!alur) return { ok: false, alasan: 'Litmas ini belum masuk Antrean Sidang TPP — peserta sidang hanya dari antrean resmi sesudah lolos anev' };
  return { ok: true, alur };
}
// ---------- Ekstraksi nomor surat + perihal dari PDF Srikandi ----------
// Pure-JS (pdf-parse), tanpa tool sistem — jalan offline di Windows Fayhsa.
// TIDAK PERNAH memblokir upload: bila pdf-parse tidak terpasang, teks tidak
// terbaca, atau pola tidak ketemu → nilai null, PK isi manual lewat form.
let pdfParse = null;
try { pdfParse = require('pdf-parse'); } catch (e) { pdfParse = null; }
function ekstrakNomorPerihal(teks) {
  if (!teks) return { nomor_surat_keluar: null, perihal: null };
  const halaman1 = String(teks).split('\f')[0]; // halaman pertama saja
  const baris = halaman1.split(/\r?\n/).map(s => s.trim());
  const ambilNilai = (re) => {
    for (let i = 0; i < baris.length; i++) {
      const m = baris[i].match(re);
      if (!m) continue;
      let v = (m[1] || '').trim();
      if (!v) { // nilai kadang di baris berikutnya
        for (let j = i + 1; j < Math.min(i + 3, baris.length); j++) { if (baris[j]) { v = baris[j]; break; } }
      }
      return v ? v.slice(0, 200) : null;
    }
    return null;
  };
  return {
    nomor_surat_keluar: ambilNilai(/^Nomor\s*:\s*(.*)$/i),
    perihal: ambilNilai(/^(?:Perihal|Hal)\s*:\s*(.*)$/i)
  };
}
async function bacaPdfSurat(filePath) {
  if (!pdfParse) return { nomor_surat_keluar: null, perihal: null };
  try {
    const buf = fs.readFileSync(filePath);
    // pdf-parse default memakai pdfjs v1.10.100 (2017) yang terlalu ketat
    // pada beberapa PDF valid; pakai v2.0.550 yang ikut dibundel pdf-parse.
    // Buffer Node wajib dikonversi ke Uint8Array bersih: Buffer hasil
    // readFileSync memakai shared pool (byteOffset != 0) sehingga pdfjs
    // membaca byte yang salah dan gagal ("bad XRef entry").
    const data = await pdfParse(new Uint8Array(buf), { version: 'v2.0.550' });
    return ekstrakNomorPerihal(data.text || '');
  } catch (e) { return { nomor_surat_keluar: null, perihal: null }; }
}

// ---------- Sidang TPP (v1.2) ----------
app.get('/api/sidang', requireAuth, (req, res) => {
  let where = '1=1', params = [];
  // v1.47 — PK hanya melihat sidang yang pesertanya caseload-nya,
  // kecuali pemegang fungsi Operator TPP; peran lain seperti existing.
  if (req.user.peran === 'PK' && !punyaFungsi(req.user.id, 'OPERATOR_TPP')) {
    where += ` AND EXISTS (SELECT 1 FROM sidang_klien sk2 JOIN klien k2 ON k2.id=sk2.klien_id
      LEFT JOIN litmas l2 ON l2.id=sk2.litmas_id
      WHERE sk2.sidang_id=s.id AND (l2.pk_id=? OR k2.pk_id=?))`;
    params.push(sid(req.user.id), sid(req.user.id));
  }
  if (req.query.status) { where += ` AND ${statusSidangTurunanSQL('s')} = ?`; params.push(req.query.status); }
  if (req.query.q) { where += ' AND (s.no_sidang LIKE ? OR s.ketua LIKE ? OR s.tempat LIKE ?)'; params.push(`%${req.query.q}%`, `%${req.query.q}%`, `%${req.query.q}%`); }
  const sql = `SELECT s.*, ${statusSidangTurunanSQL('s')} AS status_turunan, COUNT(sk.id) AS jumlah_peserta, (SELECT status FROM finalisasi_laporan WHERE sidang_id=s.id) AS finalisasi_status, (SELECT COUNT(*) FROM sidang_klien WHERE sidang_id=s.id AND keputusan IN ('Disetujui','Ditolak','Perlu Perbaikan')) AS diputuskan FROM sidang_tpp s LEFT JOIN sidang_klien sk ON sk.sidang_id=s.id WHERE ${where} GROUP BY s.id ORDER BY s.tanggal DESC, s.id DESC`;
  const tampil = (rows) => rows.map(r => ({ ...r, status_tersimpan: r.status, status: r.status_turunan, jenis_sidang_label: jenisSidangLabelV152(r.jenis_sidang) }));
  if (req.query.page == null && req.query.limit == null) return res.json(tampil(db.prepare(sql).all(...params)));
  const { page, limit, offset } = pageParams(req);
  const total = db.prepare(`SELECT COUNT(*) c FROM sidang_tpp s WHERE ${where}`).get(...params).c;
  const rows = db.prepare(sql + ' LIMIT ? OFFSET ?').all(...params, limit, offset);
  res.json({ rows: tampil(rows), total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) });
});
app.post('/api/sidang', requireAuth, requireMatrixOrFungsi('sidang', 'buat', ['OPERATOR_TPP'], 'KEPALA', 'KASI', 'KASUBSI_BIMKEMAS', 'ADMIN_TU'), (req, res) => {
  const b = req.body || {};
  if (!b.tanggal) return res.status(400).json({ error: 'Tanggal sidang wajib diisi' });
  // v1.52 — Sidang Litmas hanya lahir dari Antrean Sidang TPP
  // (Litmas lolos anev; noreg <=2026 dianggap lulus). Buat Sidang
  // manual hanya sidang gabungan/izin/pencabutan, berlabel itu.
  const jenis = String(b.jenis_sidang || '').toUpperCase();
  if (!JENIS_SIDANG_MANUAL_V152[jenis]) {
    return res.status(400).json({ error: 'Sidang Litmas dijadwalkan dari Antrean Sidang TPP (Litmas yang sudah lolos anev). Buat Sidang manual hanya untuk Sidang Gabungan, Sidang Izin, atau Sidang Pencabutan — pilih jenis sidangnya.' });
  }
  const no = b.no_sidang || ('TPP-' + String(b.tanggal).replace(/-/g, '') + '-' + String(Date.now()).slice(-4));
  const info = db.prepare('INSERT INTO sidang_tpp (no_sidang,tanggal,tempat,ketua,peserta,status,jenis_sidang,created_by) VALUES (?,?,?,?,?,?,?,?)')
    .run(no, b.tanggal, b.tempat || null, b.ketua || null, b.peserta || null, 'Terjadwal', jenis, sid(req.user.id));
  res.json({ ok: true, id: info.lastInsertRowid, jenis_sidang: jenis, jenis_sidang_label: jenisSidangLabelV152(jenis), status: 'Terjadwal', status_turunan: 'Terjadwal' });
});
app.get('/api/sidang/:id', requireAuth, (req, res) => {
  const s = db.prepare('SELECT * FROM sidang_tpp WHERE id=?').get(req.params.id);
  if (!s) return res.status(404).json({ error: 'Sidang tidak ditemukan' });
  // v1.47 — scope PK: sidang tanpa peserta caseload-nya tidak terlihat
  // (404, bukan membocorkan keberadaan), peserta lain tidak ditampilkan.
  if (!pkBolehLihatSidang(req.user, s.id)) return res.status(404).json({ error: 'Sidang tidak ditemukan' });
  let items = db.prepare(`SELECT sk.*, k.nama AS klien_nama, k.no_registrasi AS klien_no_registrasi, k.no_register_lama AS klien_no_register_lama, k.pk_id AS klien_pk_id, l.no_permintaan AS litmas_no, l.pk_id AS litmas_pk_id
    FROM sidang_klien sk JOIN klien k ON k.id=sk.klien_id LEFT JOIN litmas l ON l.id=sk.litmas_id
    WHERE sk.sidang_id IN (?, ?||\'.0\') ORDER BY sk.id`).all(sid(s.id), sid(s.id));
  if (req.user.peran === 'PK' && !punyaFungsi(req.user.id, 'OPERATOR_TPP')) {
    items = items.filter(it => String(it.litmas_pk_id ?? '') === String(req.user.id) || String(it.klien_pk_id ?? '') === String(req.user.id));
  }
  const statusTurunan = statusSidangTurunan(s);
  res.json({ ...s, status_tersimpan: s.status, status: statusTurunan, status_turunan: statusTurunan, jenis_sidang_label: jenisSidangLabelV152(s.jenis_sidang), items, finalisasi: finalisasiDenganDokumen(s.id) });
});
app.put('/api/sidang/:id', requireAuth, requireMatrixOrFungsi('sidang', 'ubah', ['OPERATOR_TPP'], 'KEPALA', 'KASI', 'KASUBSI_BIMKEMAS', 'ADMIN_TU'), (req, res) => { // v1.47 PK/Kasubsi Registrasi/Bimker tidak mengubah sidang
  const s = db.prepare('SELECT * FROM sidang_tpp WHERE id=?').get(req.params.id);
  if (!s || (req.user.peran !== 'ADMIN_TU' && sidangPesertaTerarsip(s.id))) return res.status(404).json({ error: 'Sidang tidak ditemukan' });
  // v1.52 — status sidang TURUNAN keputusan peserta, tidak diubah
  // manual siapa pun (termasuk pejabat/Operator TPP/Admin TU).
  // Sidang Selesai begitu semua peserta diputuskan; kirim Srikandi
  // sesudah itu (Q6). Metadata jadwal/berita acara tetap bisa diubah.
  const statusTurunan = statusSidangTurunan(s);
  if (req.body.status && req.body.status !== statusTurunan) {
    return res.status(400).json({ error: `Status sidang berubah otomatis dari keputusan peserta (sekarang: ${statusTurunan === 'Selesai' ? 'Sidang Selesai' : statusTurunan}) — catat keputusan tiap peserta, bukan mengubah status sidang manual.` });
  }
  db.prepare('UPDATE sidang_tpp SET berita_acara=?, tanggal=?, tempat=?, ketua=?, peserta=? WHERE id=?')
    .run(req.body.berita_acara ?? s.berita_acara, req.body.tanggal || s.tanggal, req.body.tempat ?? s.tempat, req.body.ketua ?? s.ketua, req.body.peserta ?? s.peserta, s.id);
  res.json({ ok: true, status: statusTurunan, status_turunan: statusTurunan });
});
// ---------- Finalisasi Laporan (endpoints) ----------
app.get('/api/sidang/:id/finalisasi', requireAuth, (req, res) => {
  const s = db.prepare('SELECT * FROM sidang_tpp WHERE id=?').get(req.params.id);
  if (!s || !pkBolehLihatSidang(req.user, s.id)) return res.status(404).json({ error: 'Sidang tidak ditemukan' }); // v1.47 scope PK
  res.json({ sidang_id: s.id, finalisasi: finalisasiDenganDokumen(s.id) });
});
app.put('/api/sidang/:id/finalisasi', requireAuth, (req, res) => {
  const s = db.prepare('SELECT * FROM sidang_tpp WHERE id=?').get(req.params.id);
  if (!s || (req.user.peran !== 'ADMIN_TU' && sidangPesertaTerarsip(s.id))) return res.status(404).json({ error: 'Sidang tidak ditemukan' });
  if (!bolehFinalisasi(req.user, s.id)) return res.status(403).json({ error: 'Hanya PK pemilik kasus, Kasubsi, Kasi, atau Kepala yang boleh mengelola finalisasi laporan' });
  const b = req.body || {};
  const statusBaru = b.status ? String(b.status).toUpperCase() : null;
  if (statusBaru && !FINALISASI_STATUS.includes(statusBaru)) return res.status(400).json({ error: 'status finalisasi tidak dikenal' });
  // v1.52 — finalisasi PER PESERTA: satu surat bisa memuat banyak
  // peserta secara eksplisit (peserta_ids/litmas_ids); peserta yang
  // tidak dipilih tidak ikut dianggap terkirim. Tanpa pilihan,
  // peserta yang sudah diputuskan dicatat eksplisit sebagai isi
  // surat ini (jalur lama), bukan ditebak peserta pertama.
  const pilihan = pesertaFinalisasiTerpilih(s.id, b);
  if (pilihan.tidakDikenal.length) return res.status(400).json({ error: 'Peserta finalisasi yang dipilih bukan peserta sidang ini' });
  if (pilihan.eksplisit && !pilihan.peserta.length) return res.status(400).json({ error: 'Pilih minimal satu peserta sidang untuk finalisasi surat ini' });
  if (statusBaru && statusBaru !== 'DRAFT_FINALISASI' && !pilihan.peserta.length) {
    return res.status(400).json({ error: 'Belum ada peserta sidang yang diputuskan untuk difinalisasi — catat keputusan peserta dulu' });
  }
  const belumDiputuskan = pilihan.peserta.filter(sk => !KEPUTUSAN_DIPUTUSKAN.includes(sk.keputusan));
  if (statusBaru && statusBaru !== 'DRAFT_FINALISASI' && belumDiputuskan.length) {
    return res.status(400).json({ error: 'Finalisasi hanya untuk peserta yang sudah diputuskan Sidang TPP (Disetujui / Ditolak / Perlu Perbaikan)' });
  }
  // Lazy creation: satu sidang satu surat finalisasi, dibuat saat
  // memulai finalisasi. litmas_id surat = peserta terpilih pertama
  // (acuan lama); kebenaran per peserta di finalisasi_peserta.
  let f = db.prepare('SELECT * FROM finalisasi_laporan WHERE sidang_id=?').get(s.id);
  if (!f) {
    const p0 = pilihan.peserta[0] || pesertaSidangRows(s.id)[0] || null;
    const info = db.prepare('INSERT INTO finalisasi_laporan (sidang_id,litmas_id,status) VALUES (?,?,?)').run(sid(s.id), sid(p0 ? p0.litmas_id : null), 'DRAFT_FINALISASI');
    f = db.prepare('SELECT * FROM finalisasi_laporan WHERE id=?').get(info.lastInsertRowid);
    if (p0) logAkt(p0.klien_id, req.user.id, 'Finalisasi laporan dimulai', `Sidang ${s.no_sidang || s.id} (${s.tanggal}) — finalisasi laporan dibuat`);
  }
  // Transisi dinilai per peserta terpilih (peserta baru boleh masuk
  // surat yang sudah terkirim untuk peserta lain, dengan nomor
  // surat yang sama — tidak digandakan jadi surat baru).
  const fpAda = new Map(db.prepare('SELECT * FROM finalisasi_peserta WHERE finalisasi_id=?').all(f.id)
    .map(x => [String(x.sidang_klien_id), x]));
  if (statusBaru) {
    for (const sk of pilihan.peserta) {
      const fp = fpAda.get(String(sk.id));
      const statusPeserta = fp ? fp.status : 'DRAFT_FINALISASI';
      if (statusBaru !== statusPeserta && !FINALISASI_TRANSISI[statusPeserta].includes(statusBaru)) {
        return res.status(400).json({ error: `Status finalisasi peserta ${sk.klien_nama || ''} tidak bisa berubah dari "${FINALISASI_LABEL[statusPeserta]}" ke "${FINALISASI_LABEL[statusBaru]}"` });
      }
    }
  }
  // Q6: kirim Srikandi mensyaratkan Sidang Selesai (turunan: semua
  // peserta diputuskan) dulu, baru laporan dikirim.
  const statusSidang = statusSidangTurunan(s);
  if (statusBaru === 'DIKIRIM_SRIKANDI' && statusSidang !== 'Selesai') {
    return res.status(400).json({ error: 'Laporan belum bisa dikirim via Srikandi — Sidang Selesai dulu (semua peserta diputuskan), baru laporan dikirim' });
  }
  const nomor = b.nomor_surat_keluar !== undefined ? (String(b.nomor_surat_keluar).trim() || null) : f.nomor_surat_keluar;
  // v1.52 (perbaikan verifier) — satu surat satu nomor: sesudah ada
  // peserta tercatat terkirim, nomor surat keluar tidak ditimpa
  // diam-diam oleh kiriman peserta susulan (peserta pertama sudah
  // terkirim dengan nomor itu). Koreksi salah nomor hanya Admin TU
  // beralasan tercatat.
  const sudahAdaTerkirim = !!f.tgl_kirim_srikandi
    || [...fpAda.values()].some(fp => fp.tgl_kirim_srikandi);
  if (sudahAdaTerkirim && f.nomor_surat_keluar && nomor !== f.nomor_surat_keluar) {
    const alasanKoreksiNomor = b.alasan_koreksi ? String(b.alasan_koreksi).trim() : '';
    if (req.user.peran !== 'ADMIN_TU' || !alasanKoreksiNomor) {
      return res.status(400).json({ error: 'Nomor surat keluar surat ini sudah tercatat terkirim untuk peserta sebelumnya — peserta susulan memakai nomor yang sama. Koreksi nomor hanya oleh Admin TU dengan alasan koreksi.' });
    }
    const pLog = pilihan.peserta[0] || pesertaSidangRows(s.id)[0] || null;
    if (pLog) logAkt(pLog.klien_id, req.user.id, 'Koreksi nomor surat keluar finalisasi', `Nomor surat keluar ${f.nomor_surat_keluar} dikoreksi menjadi ${nomor || '-'} — alasan: ${alasanKoreksiNomor}`);
  }
  const perihal = b.perihal !== undefined ? (String(b.perihal).trim() || null) : f.perihal;
  const statusAkhir = statusBaru || f.status;
  // SELESAI per peserta mensyaratkan peserta itu pernah tercatat
  // terkirim (tgl kirim peserta sudah tersimpan) + PDF + nomor.
  if (statusBaru === 'SELESAI') {
    const belumKirim = pilihan.peserta.filter(sk => {
      const fp = fpAda.get(String(sk.id));
      return !(fp && fp.tgl_kirim_srikandi);
    });
    if (belumKirim.length) return res.status(400).json({ error: 'Laporan peserta terpilih belum dicatat terkirim via Srikandi — kirim via Srikandi dulu, lalu tandai Finalisasi Selesai' });
    if (!f.dokumen_id || !nomor) return res.status(400).json({ error: 'Laporan belum bisa Finalisasi Selesai — upload PDF bertandatangan dan isi nomor surat keluar dulu' });
  }
  const tglKirim = statusBaru === 'DIKIRIM_SRIKANDI' ? (b.tgl_kirim_srikandi || hariIniLocal()) : f.tgl_kirim_srikandi;
  const dikirimOleh = statusBaru === 'DIKIRIM_SRIKANDI' ? req.user.id : f.dikirim_oleh;
  db.prepare(`UPDATE finalisasi_laporan SET status=?, tgl_kirim_srikandi=?, dikirim_oleh=?, nomor_surat_keluar=?, perihal=?, litmas_id=COALESCE(litmas_id,?), updated_at=datetime('now','localtime') WHERE id=?`)
    .run(statusAkhir, tglKirim, dikirimOleh, nomor, perihal, sid(pilihan.peserta[0] ? pilihan.peserta[0].litmas_id : null), f.id);
  if (pilihan.peserta.length) {
    catatPesertaFinalisasi(f, pilihan.peserta, statusAkhir,
      statusBaru === 'DIKIRIM_SRIKANDI' ? tglKirim : null,
      statusBaru === 'DIKIRIM_SRIKANDI' ? req.user.id : null);
  }
  // Litmas selesai di titik KIRIM Srikandi — per peserta terpilih.
  if (statusBaru === 'DIKIRIM_SRIKANDI') {
    for (const sk of pilihan.peserta) {
      try {
        const alurS = sk.litmas_id ? db.prepare("SELECT * FROM alur_kasus WHERE litmas_id=? ORDER BY id DESC LIMIT 1").get(sk.litmas_id) : null;
        if (alurS) setTahapAlur(alurS.id, 'SELESAI', { eventJenis: 'SELESAI', judul: 'Litmas selesai — laporan terkirim via Srikandi', catatan: `Laporan dikirim via Srikandi ${tglKirim}${nomor ? ` — nomor surat keluar ${nomor}` : ''}${perihal ? ` — ${perihal}` : ''}`, actorId: req.user.id, refTabel: 'finalisasi_laporan', refId: f.id });
      } catch (e) { console.log('alur finalisasi dilewati:', e.message); }
      logAkt(sk.klien_id, req.user.id, 'Laporan dikirim via Srikandi', `Sidang ${s.no_sidang || s.id} — laporan peserta ini dikirim via Srikandi ${tglKirim} (pengiriman dilakukan di aplikasi Srikandi; Monalisa hanya mencatatnya)`);
    }
  }
  res.json({ ok: true, finalisasi: finalisasiDenganDokumen(s.id) });
});
// Upload PDF bertandatangan (Srikandi) — PDF saja, maks 10 MB, memakai
// mekanisme upload dokumen yang sudah ada (disk storage + tabel dokumen).
const uploadFinalisasi = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, path.join(__dirname, 'uploads')),
    filename: (req, file, cb) => {
      const aman = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
      cb(null, Date.now() + '-' + aman);
    }
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = file.mimetype === 'application/pdf';
    cb(ok ? null : new Error('Hanya file PDF yang diizinkan'), ok);
  }
});
app.post('/api/sidang/:id/finalisasi/upload', requireAuth, (req, res, next) => {
  uploadFinalisasi.single('file')(req, res, (err) => {
    if (err) { console.error('Upload finalisasi ditolak:', err.message); return res.status(400).json({ error: 'File tidak bisa diunggah — pastikan PDF dan ukurannya tidak lebih dari 10MB' }); } // v1.47 tanpa detail internal
    next();
  });
}, async (req, res) => {
  try {
    const s = db.prepare('SELECT * FROM sidang_tpp WHERE id=?').get(req.params.id);
    if (!s || (req.user.peran !== 'ADMIN_TU' && sidangPesertaTerarsip(s.id))) { if (req.file) fs.unlinkSync(req.file.path); return res.status(404).json({ error: 'Sidang tidak ditemukan' }); }
    if (!bolehFinalisasi(req.user, s.id)) { if (req.file) fs.unlinkSync(req.file.path); return res.status(403).json({ error: 'Hanya PK pemilik kasus, Kasubsi, Kasi, atau Kepala yang boleh mengunggah laporan bertandatangan' }); }
    if (!req.file) return res.status(400).json({ error: 'File PDF wajib diunggah (maks 10MB)' });
    const peserta = db.prepare('SELECT sk.klien_id, sk.litmas_id FROM sidang_klien sk WHERE sk.sidang_id IN (?, ?||\'.0\') ORDER BY sk.id').all(sid(s.id), sid(s.id));
    if (!peserta.length) { fs.unlinkSync(req.file.path); return res.status(400).json({ error: 'Sidang belum punya peserta — ajukan klien dulu sebelum finalisasi' }); }
    // Dokumen wajib terikat ke satu klien: pilih peserta pertama yang bisa
    // diakses pengunggah (PK hanya bisa mengakses kliennya sendiri).
    let target = null;
    for (const p of peserta) { const kk = getKlienFor(req.user, p.klien_id); if (kk && kk !== 'forbidden') { target = p; break; } }
    if (!target) { fs.unlinkSync(req.file.path); return res.status(403).json({ error: 'Tidak berhak atas klien peserta sidang ini' }); }
    const info = db.prepare('INSERT INTO dokumen (klien_id,litmas_id,jenis,nama_asli,nama_file,ukuran,mime,uploaded_by) VALUES (?,?,?,?,?,?,?,?)')
      .run(sid(target.klien_id), sid(target.litmas_id), 'Laporan Hasil Sidang TPP (Srikandi)', req.file.originalname, req.file.filename, req.file.size, req.file.mimetype, sid(req.user.id));
    // Baca PDF (tidak pernah memblokir upload bila gagal).
    const hasilBaca = await bacaPdfSurat(req.file.path);
    let f = db.prepare('SELECT * FROM finalisasi_laporan WHERE sidang_id=?').get(s.id);
    if (!f) {
      const ins = db.prepare('INSERT INTO finalisasi_laporan (sidang_id,litmas_id,status) VALUES (?,?,?)').run(sid(s.id), sid(target.litmas_id), 'DRAFT_FINALISASI');
      f = db.prepare('SELECT * FROM finalisasi_laporan WHERE id=?').get(ins.lastInsertRowid);
    }
    // Nilai yang sudah diisi manual menang; ekstraksi hanya mengisi yang kosong.
    const nomor = f.nomor_surat_keluar || hasilBaca.nomor_surat_keluar || null;
    const perihal = f.perihal || hasilBaca.perihal || null;
    // v1.13 — upload TIDAK lagi auto-SELESAI: upload hanya mengisi dokumen
    // + nomor + perihal. Bila sebelumnya sudah DIKIRIM_SRIKANDI, status
    // jadi MENUNGGU_TTD; SELESAI hanya lewat PUT eksplisit setelah kedua
    // syarat (§6) terpenuhi.
    let statusBaru = f.status;
    if (f.status === 'DIKIRIM_SRIKANDI') statusBaru = 'MENUNGGU_TTD';
    db.prepare(`UPDATE finalisasi_laporan SET dokumen_id=?, tgl_upload=?, diupload_oleh=?, nomor_surat_keluar=?, perihal=?, status=?, updated_at=datetime('now','localtime') WHERE id=?`)
      .run(sid(info.lastInsertRowid), hariIniLocal(), sid(req.user.id), nomor, perihal, statusBaru, f.id);
    // v1.52 — upload menempel ke surat yang sama; peserta terpilih
    // (kiriman peserta_ids JSON, atau peserta diputuskan) dicatat
    // eksplisit, peserta lain tidak ikut berubah statusnya.
    try {
      const bodyUpload = { ...(req.body || {}) };
      for (const kunci of ['peserta_ids', 'sidang_klien_ids', 'litmas_ids']) {
        if (typeof bodyUpload[kunci] === 'string') { try { bodyUpload[kunci] = JSON.parse(bodyUpload[kunci]); } catch (e) { bodyUpload[kunci] = bodyUpload[kunci].split(',').filter(Boolean); } }
      }
      const pilihanUpload = pesertaFinalisasiTerpilih(s.id, bodyUpload);
      const fpAdaUpload = new Map(db.prepare('SELECT * FROM finalisasi_peserta WHERE finalisasi_id=?').all(f.id)
        .map(x => [String(x.sidang_klien_id), x]));
      for (const sk of pilihanUpload.peserta) {
        const fp = fpAdaUpload.get(String(sk.id));
        const statusPeserta = fp && fp.status === 'DIKIRIM_SRIKANDI' ? 'MENUNGGU_TTD' : (fp ? fp.status : statusBaru);
        catatPesertaFinalisasi(f, [sk], statusPeserta, null, null);
      }
    } catch (e) { /* peserta eksplisit gagal dicatat tidak menggagalkan upload */ }
    logAkt(target.klien_id, req.user.id, 'Laporan bertandatangan diunggah', `Sidang ${s.no_sidang || s.id}: ${req.file.originalname}${hasilBaca.nomor_surat_keluar ? ' — nomor ' + hasilBaca.nomor_surat_keluar : ' (nomor tidak terbaca dari PDF — isi manual)'}${statusBaru === 'MENUNGGU_TTD' ? ' — menunggu ditandai selesai (pastikan sudah tercatat terkirim via Srikandi)' : ''}`);
    // v1.22 — respons membawa boleh_registrasi (finalisasi SELESAI dan
    // belum punya registrasi B1) untuk mengaktifkan tombol jembatan di UI.
    const finBaru = finalisasiDenganDokumen(s.id);
    res.json({ ok: true, dokumen_id: info.lastInsertRowid, finalisasi: finBaru, boleh_registrasi: finBaru ? !!finBaru.boleh_registrasi : false, ekstraksi: hasilBaca });
  } catch (e) {
    if (req.file) { try { fs.unlinkSync(req.file.path); } catch (e2) {} }
    console.error('POST finalisasi/upload gagal:', e);
    res.status(500).json({ error: 'Gagal mengunggah laporan. Coba lagi atau hubungi Admin TU.' });
  }
});
// v1.52 — peserta Litmas hanya dari Antrean Sidang TPP resmi
// ber-anev (dalamAntreanSidang). Ajukan Klien manual yang melewati
// antrean ditutup berarahan antrean; sidang gabungan/izin/
// pencabutan manual pun pesertanya tetap dari antrean.
app.post('/api/sidang/:id/klien', requireAuth, (req, res) => {
  const s = db.prepare('SELECT * FROM sidang_tpp WHERE id=?').get(req.params.id);
  if (!s) return res.status(404).json({ error: 'Sidang tidak ditemukan' });
  const b = req.body || {};
  if (!b.litmas_id) return res.status(400).json({ error: 'litmas_id wajib diisi' });
  const l = db.prepare('SELECT * FROM litmas WHERE id=?').get(b.litmas_id);
  if (!l || (req.user.peran !== 'ADMIN_TU' && litmasAtauKlienTerarsip(l))) return res.status(404).json({ error: 'Litmas tidak ditemukan' });
  // v1.47 — mengajukan peserta: PK pemilik kasus, pejabat berwenang,
  // Operator TPP, atau Admin TU; PK lain tidak bisa (scope caseload).
  const k = (punyaFungsi(req.user.id, 'OPERATOR_TPP') || PERAN_PUTUS_SIDANG_V147.includes(req.user.peran) || req.user.peran === 'ADMIN_TU')
    ? db.prepare('SELECT * FROM klien WHERE id=?').get(l.klien_id)
    : (req.user.peran === 'PK' ? getKlienFor(req.user, l.klien_id) : 'forbidden');
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  const antrean = dalamAntreanSidang(l);
  if (!antrean.ok) return res.status(400).json({ error: antrean.alasan });
  const info = db.prepare('INSERT INTO sidang_klien (sidang_id,litmas_id,klien_id) VALUES (?,?,?)').run(sid(s.id), sid(l.id), sid(l.klien_id));
  // v1.52 — cermin klien.status tidak lagi ditulis; tahap sidang
  // terbaca dari peserta sidang + proyeksi alur.
  logAkt(l.klien_id, req.user.id, 'Diajukan ke Sidang TPP', `Litmas ${l.no_permintaan || l.id} dari Antrean Sidang TPP diajukan ke sidang ${s.no_sidang || s.id} (${s.tanggal})`);
  res.json({ ok: true, id: info.lastInsertRowid, status_sidang: statusSidangTurunan(s) });
});
app.put('/api/sidang-klien/:id', requireAuth, requirePutusSidang, (req, res) => { // v1.47 keputusan sidang bergerbang peran/fungsi
  const sk = db.prepare('SELECT * FROM sidang_klien WHERE id=?').get(req.params.id);
  if (!sk || (req.user.peran !== 'ADMIN_TU' && (barisTerarsip('klien', sk.klien_id) || barisTerarsip('litmas', sk.litmas_id)))) return res.status(404).json({ error: 'Peserta sidang tidak ditemukan' });
  // v1.47 — PK penulis/pemilik kasus tidak bisa memutuskan sidang
  // kliennya sendiri, termasuk bila memegang fungsi Operator TPP.
  const pemilik = db.prepare(`SELECT k.pk_id AS klien_pk_id, l.pk_id AS litmas_pk_id
    FROM klien k LEFT JOIN litmas l ON l.id=? WHERE k.id=?`).get(sk.litmas_id, sk.klien_id);
  if (!bolehPutuskanSidang(req.user, pemilik)) {
    return res.status(403).json({ error: 'PK penulis tidak bisa memutuskan Sidang TPP kliennya sendiri — keputusan dicatat pejabat berwenang atau Operator TPP lain' });
  }
  const keputusan = req.body.keputusan;
  if (!keputusan) return res.status(400).json({ error: 'keputusan wajib diisi' });
  if (!['Diajukan', 'Disetujui', 'Ditolak', 'Ditunda', 'Perlu Perbaikan'].includes(keputusan)) return res.status(400).json({ error: 'keputusan tidak dikenal' });
  const tindakLanjut = req.body.tindak_lanjut ?? sk.tindak_lanjut;
  db.prepare('UPDATE sidang_klien SET keputusan=?, catatan_keputusan=?, tindak_lanjut=? WHERE id=?')
    .run(keputusan, req.body.catatan_keputusan ?? sk.catatan_keputusan, tindakLanjut, sk.id);
  // Keputusan adalah keputusan manusia; sistem hanya mencatat.
  // v1.52 — cermin klien.status tidak lagi ditulis (Program Aktif
  // terbaca dari keputusan + tindak lanjut + kedudukan pembimbingan
  // ber-SK, bukan status tersimpan).
  logAkt(sk.klien_id, req.user.id, keputusan === 'Disetujui' && tindakLanjut === 'Program Aktif' ? 'Sidang TPP: Disetujui' : 'Keputusan Sidang TPP',
    `Keputusan: ${keputusan}` + (tindakLanjut ? `, tindak lanjut: ${tindakLanjut}` : ''));
  // v1.11 — keputusan sidang yang sudah diputuskan → alur ke FINALISASI
  // (laporan sidang difinalisasi via Srikandi). Diajukan/Ditunda tidak
  // memicu finalisasi (bukan keputusan).
  if (KEPUTUSAN_DIPUTUSKAN.includes(keputusan) && sk.litmas_id) {
    try {
      const alurK = db.prepare("SELECT * FROM alur_kasus WHERE litmas_id=? AND status='BERJALAN' LIMIT 1").get(sk.litmas_id);
      if (alurK) setTahapAlur(alurK.id, 'FINALISASI', { eventJenis: 'SIDANG_HASIL', judul: `Sidang TPP: ${keputusan} — masuk finalisasi laporan`, catatan: `Keputusan sidang ${keputusan}${tindakLanjut ? ' — tindak lanjut: ' + tindakLanjut : ''} — laporan difinalisasi via Srikandi`, actorId: req.user.id, refTabel: 'sidang_klien', refId: sk.id });
    } catch (e) { console.log('v1.11 alur (sidang keputusan) dilewati:', e.message); }
  }
  const sidangRow = db.prepare('SELECT * FROM sidang_tpp WHERE id=?').get(sk.sidang_id);
  res.json({ ok: true, status_sidang: sidangRow ? statusSidangTurunan(sidangRow) : null });
});

// ---------- Asesmen Kerja / Bimbingan Kerja (v1.2) ----------
app.get('/api/asesmen-kerja', requireAuth, (req, res) => {
  const s = klienScope(req.user);
  let where = s.where, params = [...s.params];
  if (req.query.klien_id) { where += ' AND a.klien_id = ?'; params.push(req.query.klien_id); }
  res.json(db.prepare(`SELECT a.*, k.nama AS klien_nama FROM asesmen_kerja a JOIN klien k ON k.id=a.klien_id WHERE ${where} ORDER BY a.tanggal DESC, a.id DESC`).all(...params));
});
app.post('/api/asesmen-kerja', requireAuth, requireMatrixOrFungsi('bimker', 'buat', ['OPERATOR_BIMKER'], 'KASUBSI_BIMKER', 'PK', 'KEPALA', 'ADMIN_TU', 'KASI'), (req, res) => {
  const b = req.body || {};
  if (!b.klien_id || !b.tanggal) return res.status(400).json({ error: 'klien_id dan tanggal wajib diisi' });
  if (b.tingkat_kemandirian && !['Belum Mandiri', 'Cukup Mandiri', 'Mandiri'].includes(b.tingkat_kemandirian)) return res.status(400).json({ error: 'tingkat_kemandirian tidak dikenal' });
  const k = getKlienFor(req.user, b.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  const info = db.prepare('INSERT INTO asesmen_kerja (klien_id,tanggal,tingkat_kemandirian,keterampilan,minat,catatan,created_by) VALUES (?,?,?,?,?,?,?)')
    .run(sid(b.klien_id), b.tanggal, b.tingkat_kemandirian || null, b.keterampilan || null, b.minat || null, b.catatan || null, sid(req.user.id));
  logAkt(b.klien_id, req.user.id, 'Asesmen kerja', `Asesmen kerja ${b.tanggal}` + (b.tingkat_kemandirian ? ` — ${b.tingkat_kemandirian}` : ''));
  res.json({ ok: true, id: info.lastInsertRowid });
});

// ---------- Program Kerja: GET + PUT (v1.2) ----------
app.get('/api/program-kerja', requireAuth, (req, res) => {
  const s = klienScope(req.user);
  let where = s.where, params = [...s.params];
  if (req.query.klien_id) { where += ' AND pk.klien_id = ?'; params.push(req.query.klien_id); }
  if (req.query.mitra_id) { where += ' AND pk.mitra_id = ?'; params.push(req.query.mitra_id); }
  if (req.query.status) { where += ' AND pk.status = ?'; params.push(req.query.status); }
  res.json(db.prepare(`SELECT pk.*, m.nama AS mitra_nama, k.nama AS klien_nama FROM program_kerja pk JOIN klien k ON k.id=pk.klien_id LEFT JOIN mitra m ON m.id=pk.mitra_id WHERE ${where} ORDER BY pk.id DESC`).all(...params));
});
app.put('/api/program-kerja/:id', requireAuth, (req, res) => {
  const pk = db.prepare('SELECT * FROM program_kerja WHERE id=?').get(req.params.id);
  if (!pk) return res.status(404).json({ error: 'Program kerja tidak ditemukan' });
  const k = getKlienFor(req.user, pk.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  db.prepare('UPDATE program_kerja SET status=?, tgl_mulai=?, tgl_selesai=?, penyelenggara=? WHERE id=?')
    .run(req.body.status || pk.status, req.body.tgl_mulai ?? pk.tgl_mulai, req.body.tgl_selesai ?? pk.tgl_selesai, req.body.penyelenggara ?? pk.penyelenggara, pk.id);
  logAkt(pk.klien_id, req.user.id, 'Program kerja diperbarui', `${pk.nama_program} — status ${req.body.status || pk.status}`);
  res.json({ ok: true });
});

// ---------- Penempatan Kerja + Monitoring (v1.2) ----------
app.get('/api/penempatan', requireAuth, (req, res) => {
  const s = klienScope(req.user);
  let where = s.where, params = [...s.params];
  if (req.query.klien_id) { where += ' AND pn.klien_id = ?'; params.push(req.query.klien_id); }
  if (req.query.mitra_id) { where += ' AND pn.mitra_id = ?'; params.push(req.query.mitra_id); }
  if (req.query.status) { where += ' AND pn.status = ?'; params.push(req.query.status); }
  res.json(db.prepare(`SELECT pn.*, m.nama AS mitra_nama, k.nama AS klien_nama FROM penempatan_kerja pn JOIN klien k ON k.id=pn.klien_id LEFT JOIN mitra m ON m.id=pn.mitra_id WHERE ${where} ORDER BY pn.id DESC`).all(...params));
});
app.post('/api/penempatan', requireAuth, (req, res) => {
  const b = req.body || {};
  if (!b.klien_id || !b.posisi) return res.status(400).json({ error: 'klien_id dan posisi wajib diisi' });
  if (b.jenis && !['Kerja', 'Usaha Mandiri'].includes(b.jenis)) return res.status(400).json({ error: 'jenis harus Kerja atau Usaha Mandiri' });
  const k = getKlienFor(req.user, b.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  if (b.mitra_id) {
    const m = db.prepare('SELECT id FROM mitra WHERE id=?').get(b.mitra_id);
    if (!m) return res.status(400).json({ error: 'Mitra tidak ditemukan' });
  }
  const info = db.prepare('INSERT INTO penempatan_kerja (klien_id,mitra_id,posisi,jenis,tgl_mulai,tgl_selesai,status,catatan,created_by) VALUES (?,?,?,?,?,?,?,?,?)')
    .run(sid(b.klien_id), sid(b.mitra_id), b.posisi, b.jenis || 'Kerja', b.tgl_mulai || null, b.tgl_selesai || null, 'Aktif', b.catatan || null, sid(req.user.id));
  logAkt(b.klien_id, req.user.id, 'Penempatan kerja', `${b.posisi} (${b.jenis || 'Kerja'}) mulai ${b.tgl_mulai || '-'}`);
  res.json({ ok: true, id: info.lastInsertRowid });
});
app.put('/api/penempatan/:id', requireAuth, (req, res) => {
  const pn = db.prepare('SELECT * FROM penempatan_kerja WHERE id=?').get(req.params.id);
  if (!pn) return res.status(404).json({ error: 'Penempatan tidak ditemukan' });
  const k = getKlienFor(req.user, pn.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  db.prepare('UPDATE penempatan_kerja SET status=?, tgl_selesai=?, catatan=? WHERE id=?')
    .run(req.body.status || pn.status, req.body.tgl_selesai ?? pn.tgl_selesai, req.body.catatan ?? pn.catatan, pn.id);
  logAkt(pn.klien_id, req.user.id, 'Penempatan kerja diperbarui', `${pn.posisi} — status ${req.body.status || pn.status}`);
  res.json({ ok: true });
});
app.get('/api/penempatan/:id/monitoring', requireAuth, (req, res) => {
  const pn = db.prepare('SELECT * FROM penempatan_kerja WHERE id=?').get(req.params.id);
  if (!pn) return res.status(404).json({ error: 'Penempatan tidak ditemukan' });
  const k = getKlienFor(req.user, pn.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  res.json(db.prepare(`SELECT mp.*, u.nama AS created_nama FROM monitoring_penempatan mp LEFT JOIN users u ON u.id=mp.created_by WHERE mp.penempatan_id=? ORDER BY mp.tanggal DESC, mp.id DESC`).all(pn.id));
});
app.post('/api/penempatan/:id/monitoring', requireAuth, (req, res) => {
  const pn = db.prepare('SELECT * FROM penempatan_kerja WHERE id=?').get(req.params.id);
  if (!pn) return res.status(404).json({ error: 'Penempatan tidak ditemukan' });
  const b = req.body || {};
  if (!b.tanggal) return res.status(400).json({ error: 'tanggal wajib diisi' });
  const k = getKlienFor(req.user, pn.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  const info = db.prepare('INSERT INTO monitoring_penempatan (penempatan_id,tanggal,catatan,status,created_by) VALUES (?,?,?,?,?)')
    .run(sid(pn.id), b.tanggal, b.catatan || null, b.status || null, sid(req.user.id));
  logAkt(pn.klien_id, req.user.id, 'Monitoring penempatan', `Monitoring ${pn.posisi} ${b.tanggal}` + (b.status ? ` — ${b.status}` : ''));
  res.json({ ok: true, id: info.lastInsertRowid });
});

// ---------- Rekap Mitra Bimker (v1.2) ----------
app.get('/api/bimker/rekap-mitra', requireAuth, (req, res) => {
  res.json(db.prepare(`SELECT m.id, m.nama AS mitra_nama, m.jenis,
    (SELECT COUNT(*) FROM program_kerja pk WHERE pk.mitra_id=m.id) AS jumlah_program_kerja,
    (SELECT COUNT(*) FROM penempatan_kerja pn WHERE pn.mitra_id=m.id) AS jumlah_penempatan,
    (SELECT COUNT(*) FROM kerja_sosial ks WHERE ks.mitra_id=m.id) AS jumlah_kerja_sosial
    FROM mitra m ORDER BY m.nama`).all());
});

// ---------- Jadwal gabungan ter-scope (v1.2) ----------
app.get('/api/jadwal-semua', requireAuth, (req, res) => {
  // v1.52 — satu daftar Jadwal Pembimbingan: manual + turunan wajib
  // lapor bulanan dari tgl_mulai, tanpa dobel klien+bulan (manual
  // bulan itu, termasuk hasil tertaut tanggal turunan, menutupi
  // turunannya). Riwayat manual lama tetap tampil apa adanya.
  const s = klienScope(req.user);
  let where = s.where, params = [...s.params];
  if (req.query.dari) { where += ' AND j.tanggal >= ?'; params.push(req.query.dari); }
  if (req.query.sampai) { where += ' AND j.tanggal <= ?'; params.push(req.query.sampai); }
  if (req.query.pk_id) { where += ' AND k.pk_id = ?'; params.push(req.query.pk_id); }
  if (req.query.jenis) { where += ' AND j.jenis = ?'; params.push(req.query.jenis); }
  const manual = db.prepare(`SELECT j.*, k.nama AS klien_nama, u.nama AS pk_nama FROM jadwal j JOIN klien k ON k.id=j.klien_id LEFT JOIN users u ON u.id=k.pk_id WHERE ${where} ORDER BY j.tanggal, j.id`).all(...params)
    .map(j => ({ ...j, turunan: 0 }));
  if (req.query.jenis && req.query.jenis !== 'Wajib Lapor') return res.json(manual);
  const hariIni = hariIniLocal();
  const dari = req.query.dari || db.prepare("SELECT date('now','localtime','-45 days') d").get().d;
  const sampai = req.query.sampai || db.prepare("SELECT date('now','localtime','+45 days') d").get().d;
  let turunan = wajlapTurunanDalamRentang(s, dari, sampai, null, true);
  if (req.query.pk_id) turunan = turunan.filter(t => String(t.pk_id) === String(req.query.pk_id));
  const pkNama = new Map(db.prepare('SELECT id, nama FROM users').all().map(u => [String(u.id), u.nama]));
  turunan = turunan.map(t => ({ ...t, pk_nama: pkNama.get(String(t.pk_id)) || null }));
  res.json([...manual, ...turunan].sort((a, b) =>
    String(a.tanggal).localeCompare(String(b.tanggal)) || String(a.klien_nama || '').localeCompare(String(b.klien_nama || ''))));
});

// ---------- Catatan Bimbingan (v1.2) ----------
app.post('/api/catatan-bimbingan', requireAuth, (req, res) => {
  const b = req.body || {};
  if (!b.klien_id || !b.tanggal || !b.catatan) return res.status(400).json({ error: 'klien_id, tanggal, dan catatan wajib diisi' });
  const k = getKlienFor(req.user, b.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  if (b.jadwal_id) {
    const j = db.prepare('SELECT * FROM jadwal WHERE id=?').get(b.jadwal_id);
    if (!j) return res.status(404).json({ error: 'Jadwal tidak ditemukan' });
    if (j.klien_id !== Number(b.klien_id)) return res.status(400).json({ error: 'Jadwal bukan milik klien ini' });
  }
  const info = db.prepare('INSERT INTO catatan_bimbingan (jadwal_id,klien_id,tanggal,catatan,created_by) VALUES (?,?,?,?,?)')
    .run(sid(b.jadwal_id), sid(b.klien_id), b.tanggal, b.catatan, sid(req.user.id));
  logAkt(b.klien_id, req.user.id, 'Catatan bimbingan', `Catatan ${b.tanggal}`);
  res.json({ ok: true, id: info.lastInsertRowid });
});
app.get('/api/catatan-bimbingan', requireAuth, (req, res) => {
  const s = klienScope(req.user);
  let where = s.where, params = [...s.params];
  if (req.query.klien_id) { where += ' AND cb.klien_id = ?'; params.push(req.query.klien_id); }
  res.json(db.prepare(`SELECT cb.*, k.nama AS klien_nama FROM catatan_bimbingan cb JOIN klien k ON k.id=cb.klien_id WHERE ${where} ORDER BY cb.tanggal DESC, cb.id DESC`).all(...params));
});

// ---------- Evaluasi Klien (v1.2) ----------
app.get('/api/evaluasi', requireAuth, (req, res) => {
  const s = klienScope(req.user);
  let where = s.where, params = [...s.params];
  if (req.query.klien_id) { where += ' AND e.klien_id = ?'; params.push(req.query.klien_id); }
  // v1.6 — indikator tersimpan sebagai JSON string; kembalikan sebagai objek
  // (konsisten dengan dokumen_checklist usulan & matriks program pengakhiran).
  res.json(db.prepare(`SELECT e.*, k.nama AS klien_nama FROM evaluasi_klien e JOIN klien k ON k.id=e.klien_id WHERE ${where} ORDER BY e.periode DESC, e.id DESC`).all(...params).map(e => ({ ...e, indikator: parseJsonField(e.indikator, null) })));
});
app.post('/api/evaluasi', requireAuth, requireMatrixOrFungsi('pembimbingan', 'buat', ['OPERATOR_BIMKEMAS'], 'KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'PK', 'ADMIN_TU'), (req, res) => {
  const b = req.body || {};
  if (!b.klien_id || !b.periode) return res.status(400).json({ error: 'klien_id dan periode wajib diisi' });
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(b.periode)) return res.status(400).json({ error: 'periode harus format YYYY-MM' });
  if (b.nilai && !['Baik', 'Cukup', 'Kurang'].includes(b.nilai)) return res.status(400).json({ error: 'nilai harus Baik, Cukup, atau Kurang' });
  const k = getKlienFor(req.user, b.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  // v1.6 — indikator terstruktur (PAS-05 Bab III.B.7: kepatuhan, kehadiran,
  // perubahan perilaku, keterampilan/kemandirian, kondisi keluarga, risiko).
  const indikator = b.indikator !== undefined ? (typeof b.indikator === 'string' ? b.indikator : JSON.stringify(b.indikator)) : null;
  const info = db.prepare('INSERT INTO evaluasi_klien (klien_id,periode,tanggal,aspek,nilai,catatan,created_by,indikator) VALUES (?,?,?,?,?,?,?,?)')
    .run(sid(b.klien_id), b.periode, b.tanggal || null, b.aspek || null, b.nilai || null, b.catatan || null, sid(req.user.id), indikator);
  logAkt(b.klien_id, req.user.id, 'Evaluasi klien', `Evaluasi periode ${b.periode}` + (b.nilai ? ` — ${b.nilai}` : ''));
  res.json({ ok: true, id: info.lastInsertRowid });
});

// ---------- Pelanggaran: daftar, ubah, rekap pelanggar berulang (v1.2) ----------
app.get('/api/pelanggaran', requireAuth, (req, res) => {
  const s = klienScope(req.user);
  let where = s.where, params = [...s.params];
  if (req.query.tingkat) { where += ' AND p.tingkat = ?'; params.push(req.query.tingkat); }
  if (req.query.kategori) { where += ' AND k.kategori = ?'; params.push(req.query.kategori); }
  const q = (req.query.q || '').trim();
  if (q) { where += ' AND (k.nama LIKE ? OR p.jenis LIKE ? OR p.keterangan LIKE ?)'; params.push(`%${q}%`, `%${q}%`, `%${q}%`); }
  const sql = `SELECT p.*, k.nama AS klien_nama, k.no_registrasi AS klien_no_registrasi, k.no_register_lama AS klien_no_register_lama FROM pelanggaran p JOIN klien k ON k.id=p.klien_id WHERE ${where} ORDER BY p.tanggal DESC, p.id DESC`;
  if (req.query.page == null && req.query.limit == null) return res.json(db.prepare(sql).all(...params));
  const { page, limit, offset } = pageParams(req);
  const total = db.prepare(`SELECT COUNT(*) c FROM pelanggaran p JOIN klien k ON k.id=p.klien_id WHERE ${where}`).get(...params).c;
  const rows = db.prepare(sql + ' LIMIT ? OFFSET ?').all(...params, limit, offset);
  res.json({ rows, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) });
});
app.put('/api/pelanggaran/:id', requireAuth, (req, res) => {
  const p = db.prepare('SELECT * FROM pelanggaran WHERE id=?').get(req.params.id);
  if (!p) return res.status(404).json({ error: 'Pelanggaran tidak ditemukan' });
  const k = getKlienFor(req.user, p.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  db.prepare('UPDATE pelanggaran SET tingkat=?, tindak_lanjut=?, keterangan=? WHERE id=?')
    .run(req.body.tingkat ?? p.tingkat, req.body.tindak_lanjut ?? p.tindak_lanjut, req.body.keterangan ?? p.keterangan, p.id);
  logAkt(p.klien_id, req.user.id, 'Pelanggaran diperbarui', `${p.jenis} ${p.tanggal}` + (req.body.tingkat ? ` — tingkat ${req.body.tingkat}` : ''));
  res.json({ ok: true });
});
app.get('/api/pelanggaran/rekap', requireAuth, (req, res) => {
  const s = klienScope(req.user);
  res.json(db.prepare(`SELECT k.id AS klien_id, k.nama AS klien_nama, k.no_registrasi AS klien_no_registrasi, k.no_register_lama AS klien_no_register_lama,
    COUNT(*) AS jumlah, MAX(p.tanggal) AS pelanggaran_terakhir
    FROM pelanggaran p JOIN klien k ON k.id=p.klien_id WHERE ${s.where}
    GROUP BY k.id HAVING COUNT(*) >= 2 ORDER BY jumlah DESC, pelanggaran_terakhir DESC`).all(...s.params));
});

// ---------- Usulan Pencabutan (v1.2) ----------
// Sistem HANYA mencatat usulan & keputusan pejabat. Disetujui TIDAK otomatis
// mengubah status klien — pencabutan diputuskan pejabat berwenang.
app.get('/api/usulan-pencabutan', requireAuth, (req, res) => {
  const s = klienScope(req.user);
  let where = s.where, params = [...s.params];
  if (req.query.status) { where += ' AND up.status = ?'; params.push(req.query.status); }
  res.json(db.prepare(`SELECT up.*, k.nama AS klien_nama, k.no_registrasi AS klien_no_registrasi, k.no_register_lama AS klien_no_register_lama, p.jenis AS pelanggaran_jenis, p.tanggal AS pelanggaran_tanggal
    FROM usulan_pencabutan up JOIN klien k ON k.id=up.klien_id LEFT JOIN pelanggaran p ON p.id=up.pelanggaran_id
    WHERE ${where} ORDER BY up.id DESC`).all(...params).map(u => ({ ...u, dokumen_checklist: parseJsonField(u.dokumen_checklist, []) })));
});
app.post('/api/usulan-pencabutan', requireAuth, (req, res) => {
  const b = req.body || {};
  if (!b.klien_id || !b.alasan || !b.tgl_usulan) return res.status(400).json({ error: 'klien_id, alasan, dan tgl_usulan wajib diisi' });
  const k = getKlienFor(req.user, b.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  if (b.pelanggaran_id) {
    const p = db.prepare('SELECT * FROM pelanggaran WHERE id=?').get(b.pelanggaran_id);
    if (!p) return res.status(404).json({ error: 'Pelanggaran tidak ditemukan' });
    if (p.klien_id !== Number(b.klien_id)) return res.status(400).json({ error: 'Pelanggaran bukan milik klien ini' });
  }
  const info = db.prepare('INSERT INTO usulan_pencabutan (klien_id,pelanggaran_id,alasan,tgl_usulan,status,created_by) VALUES (?,?,?,?,?,?)')
    .run(sid(b.klien_id), sid(b.pelanggaran_id), b.alasan, b.tgl_usulan, 'Diajukan', sid(req.user.id));
  // v1.6 — checklist dokumen per alasan langsung di-seed (PAS-05 Bab III.C.2.b).
  let pelanggaranJenis = null;
  if (b.pelanggaran_id) {
    const p = db.prepare('SELECT jenis FROM pelanggaran WHERE id=?').get(b.pelanggaran_id);
    if (p) pelanggaranJenis = p.jenis;
  }
  const checklistAwal = dokumenPencabutanUntuk(b.alasan, pelanggaranJenis).map(d => ({ dokumen: d, ada: 0 }));
  db.prepare('UPDATE usulan_pencabutan SET dokumen_checklist=? WHERE id=?').run(JSON.stringify(checklistAwal), info.lastInsertRowid);
  logAkt(b.klien_id, req.user.id, 'Usulan pencabutan diajukan', `${b.alasan} (${b.tgl_usulan}) — checklist ${checklistAwal.length} dokumen, jenjang TPP Bapas`);
  res.json({ ok: true, id: info.lastInsertRowid, dokumen_checklist: checklistAwal });
});
app.put('/api/usulan-pencabutan/:id', requireAuth, (req, res) => {
  const u = db.prepare('SELECT * FROM usulan_pencabutan WHERE id=?').get(req.params.id);
  if (!u) return res.status(404).json({ error: 'Usulan tidak ditemukan' });
  const status = req.body.status;
  if (!status) return res.status(400).json({ error: 'status wajib diisi' });
  if (!['Diajukan', 'Disetujui', 'Ditolak'].includes(status)) return res.status(400).json({ error: 'status tidak dikenal' });
  if ((status === 'Disetujui' || status === 'Ditolak') && !['KEPALA', 'KASI'].includes(req.user.peran))
    return res.status(403).json({ error: 'Hanya Kepala Bapas / Kasi yang dapat memutuskan usulan pencabutan' });
  const k = getKlienFor(req.user, u.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  const diputuskanOleh = (status === 'Disetujui' || status === 'Ditolak') ? req.user.nama : u.diputuskan_oleh;
  db.prepare('UPDATE usulan_pencabutan SET status=?, catatan_keputusan=?, diputuskan_oleh=? WHERE id=?')
    .run(status, req.body.catatan_keputusan ?? u.catatan_keputusan, diputuskanOleh, u.id);
  logAkt(u.klien_id, req.user.id, 'Usulan pencabutan diputuskan', `Status usulan menjadi ${status} oleh ${diputuskanOleh || req.user.nama}. Status klien TIDAK diubah otomatis — pencabutan diputuskan pejabat berwenang.`);
  res.json({ ok: true });
});

// ---------- Laporan bulanan (v1.2) ----------
app.get('/api/laporan', requireAuth, (req, res) => {
  const s = klienScope(req.user);
  // v1.33 — PK: semua angka hanya caseload-nya (klienScope) dan rekap
  // terlarang (perPK/perSeksi) tidak dikirim sama sekali; cakupan
  // memberi tahu UI label yang jujur tanpa detail internal.
  const isPK = req.user.peran === 'PK';
  const cakupan = isPK ? 'caseload' : (req.user.peran === 'KASI' || req.user.peran.startsWith('KASUBSI') ? 'seksi' : 'global');
  let bulan = req.query.bulan;
  if (!bulan || !/^\d{4}-(0[1-9]|1[0-2])$/.test(bulan))
    bulan = db.prepare("SELECT strftime('%Y-%m','now','localtime') b").get().b;
  const q = (sql, p = []) => db.prepare(sql).get(...p);
  // v1.43 — total/perSeksi/perKecamatan/perProgram/angka partisi/
  // perPK semuanya dari SATU query partisi scope yang sama dengan
  // Beranda (cache berbagi); definisi kategori tidak berubah.
  const barisPartisi = barisPartisiKlien(s);
  const ringkas = ringkasPartisi(barisPartisi);
  const totalKlien = ringkas.total;
  const perSeksi = isPK ? null : {
    BKD: barisPartisi.filter(r => r.kategori === 'Dewasa').length,
    BKA: barisPartisi.filter(r => r.kategori === 'Anak').length,
  };
  const perKecamatan = db.prepare('SELECT id, nama FROM kecamatan ORDER BY id').all()
    .map(kc => {
      const ringkasKec = ringkasPartisi(barisPartisi.filter(r => idKan(r.kecamatan_id) === idKan(kc.id)));
      return {
        id: kc.id, nama: kc.nama, jumlah: ringkasKec.total,
        aktif: ringkasKec.aktif,
        pembimbingan_berakhir: ringkasKec.pembimbingan_berakhir,
        bebas_murni: ringkasKec.bebas_murni,
        berakhir: ringkasKec.berakhir,
        belum_aktif: ringkasKec.belum_aktif,
        litmas_saja: ringkasKec.litmas_saja,
      };
    });
  const perProgram = (() => {
    const grup = new Map();
    for (const r of barisPartisi) {
      const kunci = r.jenis_program === null || r.jenis_program === undefined ? null : String(r.jenis_program);
      if (!grup.has(kunci)) grup.set(kunci, []);
      grup.get(kunci).push(r);
    }
    // Urutan awal mengikuti GROUP BY lama (kunci program menaik,
    // kosong dulu), lalu jumlah menurun stabil seperti ORDER BY
    // jumlah DESC lama.
    const kunciUrut = [...grup.keys()].sort((a, b) => (a === null ? -1 : b === null ? 1 : a < b ? -1 : a > b ? 1 : 0));
    return kunciUrut.map(kunci => {
      const ringkasProg = ringkasPartisi(grup.get(kunci));
      return {
        program: kunci, jumlah: ringkasProg.total,
        aktif: ringkasProg.aktif,
        pembimbingan_berakhir: ringkasProg.pembimbingan_berakhir,
        bebas_murni: ringkasProg.bebas_murni,
        berakhir: ringkasProg.berakhir,
        belum_aktif: ringkasProg.belum_aktif,
        litmas_saja: ringkasProg.litmas_saja,
      };
    }).sort((a, b) => b.jumlah - a.jumlah);
  })();
  const klienAktifLap = ringkas.aktif;
  const klienPembimbinganBerakhirLap = ringkas.pembimbingan_berakhir;
  const klienBebasMurniLap = ringkas.bebas_murni;
  const klienBerakhirLap = ringkas.berakhir;
  const klienBelumAktifLap = ringkas.belum_aktif;
  const klienLitmasSajaLap = ringkas.litmas_saja;
  // v1.33 — klien tanpa kecamatan (atau kecamatan_id tak dikenal) tidak
  // boleh hilang dari grafik/tabel: baris sintetis terakhir supaya
  // perKecamatan rekonsiliasi persis ke total scope.
  const kecJumlahTercatat = perKecamatan.reduce((a, k) => a + (k.jumlah || 0), 0);
  if (totalKlien > kecJumlahTercatat) {
    const sisa = (total, f) => total - perKecamatan.reduce((a, k) => a + (f(k) || 0), 0);
    perKecamatan.push({
      id: null, nama: 'Tanpa kecamatan',
      jumlah: totalKlien - kecJumlahTercatat,
      aktif: sisa(klienAktifLap, k => k.aktif),
      pembimbingan_berakhir: sisa(klienPembimbinganBerakhirLap, k => k.pembimbingan_berakhir),
      bebas_murni: sisa(klienBebasMurniLap, k => k.bebas_murni),
      berakhir: sisa(klienBerakhirLap, k => k.berakhir),
      belum_aktif: sisa(klienBelumAktifLap, k => k.belum_aktif),
      litmas_saja: sisa(klienLitmasSajaLap, k => k.litmas_saja),
    });
  }
  const litmasRincianLap = litmasRincianScope(s);
  const perPK = isPK ? null : (() => {
    const hitung = new Map();
    for (const r of barisPartisi) {
      const kunci = idKan(r.pk_id);
      if (kunci) hitung.set(kunci, (hitung.get(kunci) || 0) + 1);
    }
    return db.prepare("SELECT id, nama FROM users WHERE peran='PK' AND aktif=1 ORDER BY id").all()
      .map(u => ({ id: u.id, nama: u.nama, jumlah: hitung.get(idKan(u.id)) || 0 }))
      .sort((a, b) => b.jumlah - a.jumlah);
  })();
  const litRows = db.prepare(`SELECT l.status, COUNT(*) AS jumlah FROM litmas l JOIN klien k ON k.id=l.klien_id WHERE l.arsip_pada IS NULL AND ${s.where} GROUP BY l.status`).all(...s.params);
  const litmas = { masuk: 0, diproses: 0, selesai: 0 };
  for (const r of litRows) {
    if (r.status === 'Masuk') litmas.masuk = r.jumlah;
    if (r.status === 'Diproses') litmas.diproses = r.jumlah;
    if (r.status === 'Selesai') litmas.selesai = r.jumlah;
  }
  const pelanggaranBulanIni = q(`SELECT COUNT(*) c FROM pelanggaran p JOIN klien k ON k.id=p.klien_id WHERE strftime('%Y-%m', p.tanggal)=? AND ${s.where}`, [bulan, ...s.params]).c;
  // Sidang bulan ini: sidang yang pesertanya (klien) masuk scope pengguna.
  const sidangBulanIni = q(`SELECT COUNT(DISTINCT s.id) c FROM sidang_tpp s JOIN sidang_klien sk ON sk.sidang_id=s.id JOIN klien k ON k.id=sk.klien_id WHERE strftime('%Y-%m', s.tanggal)=? AND ${s.where}`, [bulan, ...s.params]).c;
  const klienBaruBulanIni = q(`SELECT COUNT(*) c FROM klien k WHERE strftime('%Y-%m', k.created_at)=? AND ${s.where}`, [bulan, ...s.params]).c;
  // Selesai bulan ini = masa bimbingan (tgl_akhir) berakhir pada bulan tersebut.
  const selesaiBulanIni = q(`SELECT COUNT(*) c FROM klien k WHERE strftime('%Y-%m', k.tgl_akhir)=? AND ${s.where}`, [bulan, ...s.params]).c;
  // v1.3 koreksi SE 208 — pelaporan bulanan tambahan.
  const registrasiBulanIni = klienBaruBulanIni; // alias eksplisit: registrasi baru bulan ini.
  const litmasMasukBulan = q(`SELECT COUNT(*) c FROM litmas l JOIN klien k ON k.id=l.klien_id WHERE strftime('%Y-%m', l.tgl_permintaan)=? AND l.arsip_pada IS NULL AND ${s.where}`, [bulan, ...s.params]).c;
  // DEFINISI: litmas selesai bulan ini = Litmas berstatus Selesai yang
  // tgl_permintaan-nya di bulan itu (tabel litmas tidak punya updated_at,
  // jadi tanggal selesai tidak bisa dipakai).
  const litmasSelesaiBulan = q(`SELECT COUNT(*) c FROM litmas l JOIN klien k ON k.id=l.klien_id WHERE l.status='Selesai' AND strftime('%Y-%m', l.tgl_permintaan)=? AND l.arsip_pada IS NULL AND ${s.where}`, [bulan, ...s.params]).c;
  // v1.6 — rekap modul baru (PAS-05/2026 + Standar Bimbingan 2016).
  const izinPerJenis = db.prepare(`SELECT i.jenis, COUNT(*) AS jumlah FROM izin i JOIN klien k ON k.id=i.klien_id WHERE ${s.where} GROUP BY i.jenis`).all(...s.params);
  const izinAktif = q(`SELECT COUNT(*) c FROM izin i JOIN klien k ON k.id=i.klien_id WHERE i.status NOT IN ('SELESAI','DITOLAK','DIBATALKAN') AND ${s.where}`, s.params).c;
  const pengawasanAktif = q(`SELECT COUNT(*) c FROM pengawasan p JOIN klien k ON k.id=p.klien_id WHERE p.status='Aktif' AND ${s.where}`, s.params).c;
  const pengawasanPerJenis = db.prepare(`SELECT p.jenis_pengawasan AS jenis, COUNT(*) AS jumlah FROM pengawasan p JOIN klien k ON k.id=p.klien_id WHERE ${s.where} GROUP BY p.jenis_pengawasan`).all(...s.params);
  const usulanPerJenjang = db.prepare(`SELECT up.jenjang, COUNT(*) AS jumlah FROM usulan_pencabutan up JOIN klien k ON k.id=up.klien_id WHERE ${s.where} GROUP BY up.jenjang`).all(...s.params);
  const dpoJumlah = q(`SELECT COUNT(*) c FROM klien k WHERE k.dpo=1 AND ${s.where}`, s.params).c;
  const afterCareAktif = q(`SELECT COUNT(*) c FROM after_care ac JOIN klien k ON k.id=ac.klien_id WHERE ac.status='Aktif' AND ${s.where}`, s.params).c;
  // v1.33 — kelompok untuk PK/Kasi/Kasubsi hanya yang terkait klien
  // dalam scope-nya (caseload/seksi, lewat kelompok_info_klien);
  // Kepala/Admin TU mempertahankan hitungan lama (semua kelompok,
  // termasuk yang belum terkait klien). Perbandingan id dua ejaan
  // ('X'/'X.0') mengikuti pola ketahanan tipe kolom snapshot TEXT vs
  // live INTEGER.
  const kelompokJumlah = ['KEPALA', 'ADMIN_TU'].includes(req.user.peran)
    ? db.prepare('SELECT COUNT(*) c FROM kelompok_layanan').get().c
    : q(`SELECT COUNT(*) c FROM kelompok_layanan kl WHERE EXISTS (
        SELECT 1 FROM kelompok_info_klien ki JOIN klien k
          ON ki.klien_id IN (CAST(k.id AS TEXT), CAST(k.id AS TEXT)||'.0')
        WHERE CAST(ki.kelompok_id AS TEXT) IN (CAST(kl.id AS TEXT), CAST(kl.id AS TEXT)||'.0')
          AND ${s.where})`, s.params).c;
  // v1.6 — peringatan rasio beban PK 1:10 (Standar Bimbingan 2016 §3i):
  // peringatan, BUKAN pembatas keras.
  const perPK16 = perPK ? perPK.map(p => ({ ...p, beban_lebih: p.jumlah > 10 })) : null;
  const laporan = { bulan, cakupan, totalKlien, klienAktif: klienAktifLap, klienBerakhir: klienBerakhirLap, klienPembimbinganBerakhir: klienPembimbinganBerakhirLap, klienBebasMurni: klienBebasMurniLap, klienBelumAktif: klienBelumAktifLap, klienLitmasSaja: klienLitmasSajaLap, litmasRincian: litmasRincianLap, perKecamatan, perProgram, litmas, pelanggaranBulanIni, sidangBulanIni, klienBaruBulanIni, selesaiBulanIni, registrasiBulanIni, litmas_masuk_bulan: litmasMasukBulan, litmas_selesai_bulan: litmasSelesaiBulan, izinPerJenis, izinAktif, pengawasanAktif, pengawasanPerJenis, usulanPerJenjang, dpoJumlah, afterCareAktif, kelompokJumlah };
  // v1.33 — perSeksi/perPK hanya untuk non-PK (field-nya tidak ada
  // sama sekali di respons PK, bukan sekadar disembunyikan UI).
  if (!isPK) { laporan.perSeksi = perSeksi; laporan.perPK = perPK16; }
  res.json(laporan);
});

// ---------- v1.20 — Peta Sebaran Klien (read-only, agregat saja) ----------
// Hanya angka agregat per wilayah — TIDAK PERNAH alamat/nama klien
// perorangan. Scope sama dengan /api/dashboard & /api/laporan
// (klienScope): PK hanya caseload miliknya sendiri; Kasi/Kasubsi hanya
// kategori seksinya; Kepala/Admin TU global. Tanpa perubahan skema:
// kecamatan/kelurahan sudah ada sebagai referensi (id 1-8 / 1-56) dan
// klien.kecamatan_id / klien.kelurahan_id sudah terisi dari impor.
// Aktif = definisi baru v1.22 (§2.1: kedudukan Aktif PASCA turunan +
// tgl_akhir belum lewat, Q7); Berakhir/Selesai = bukan aktif.
// Klien tanpa kecamatan_id masuk bucket tanpaWilayah (bukan dihilangkan).
app.get('/api/peta-sebaran', requireAuth, (req, res) => {
  const s = klienScope(req.user);
  // v1.43 — seluruh agregat wilayah dari SATU query partisi scope
  // yang sama dengan Beranda/Laporan (dulu agg() 65 wilayah x
  // ±6 query predikat turunan = 4,9 dtk di DB terintegrasi).
  // Definisi kategori + bentuk respons tidak berubah; jumlah
  // Litmas per wilayah dari dua GROUP BY (join k.id=l.klien_id,
  // pola v1.43 di /api/litmas).
  const barisPartisi = barisPartisiKlien(s);
  const ringkas = ringkasPartisi(barisPartisi);
  const litmasPerWilayah = (kolom) => {
    const m = new Map();
    for (const r of db.prepare(`SELECT k.${kolom} AS id, COUNT(*) c FROM litmas l JOIN klien k ON k.id=l.klien_id WHERE l.arsip_pada IS NULL AND ${s.where} GROUP BY k.${kolom}`).all(...s.params)) {
      m.set(r.id === null || r.id === undefined ? null : idKan(r.id), r.c);
    }
    return m;
  };
  const litmasKec = litmasPerWilayah('kecamatan_id');
  const litmasKel = litmasPerWilayah('kelurahan_id');
  const agg = (rows, litmas) => {
    const r = ringkasPartisi(rows);
    const grup = new Map();
    for (const x of rows) {
      if (!x.aktif) continue;
      const kunci = x.jenis_program === null || x.jenis_program === undefined ? null : String(x.jenis_program);
      grup.set(kunci, (grup.get(kunci) || 0) + 1);
    }
    // v1.20.4 — batang "Per program" hanya klien AKTIF; urutan
    // jumlah menurun, seri mengikuti urutan program pertama kali
    // terlihat pada pindai klien (sama urutan GROUP BY lama).
    const perProgram = [...grup.keys()]
      .map(program => ({ program, jumlah: grup.get(program) }))
      .sort((a, b) => b.jumlah - a.jumlah);
    return {
      total: r.total, aktif: r.aktif, selesai: r.berakhir, berakhir: r.berakhir,
      pembimbingan_berakhir: r.pembimbingan_berakhir, bebas_murni: r.bebas_murni,
      belum_aktif: r.belum_aktif, litmas_saja: r.litmas_saja, litmas, perProgram,
    };
  };
  const kecamatan = db.prepare('SELECT id, nama FROM kecamatan ORDER BY id').all()
    .map(kc => ({
      id: kc.id, nama: kc.nama,
      ...agg(barisPartisi.filter(r => idKan(r.kecamatan_id) === idKan(kc.id)), litmasKec.get(idKan(kc.id)) || 0),
      kelurahan: db.prepare('SELECT id, nama FROM kelurahan WHERE kecamatan_id=? ORDER BY nama').all(kc.id)
        .map(kl => ({
          id: kl.id, nama: kl.nama,
          ...agg(barisPartisi.filter(r => idKan(r.kelurahan_id) === idKan(kl.id)), litmasKel.get(idKan(kl.id)) || 0),
        })),
    }));
  const tanpaWilayah = agg(
    barisPartisi.filter(r => r.kecamatan_id === null || r.kecamatan_id === undefined),
    litmasKec.get(null) || 0);
  res.json({
    total: ringkas.total, aktif: ringkas.aktif, berakhir: ringkas.berakhir,
    bebas_murni: ringkas.bebas_murni, belum_aktif: ringkas.belum_aktif,
    litmas_saja: ringkas.litmas_saja, tanpaWilayah, kecamatan,
  });
});

// ---------- Agenda gabungan (v1.2) ----------
app.get('/api/agenda', requireAuth, (req, res) => {
  const s = klienScope(req.user);
  const today = db.prepare("SELECT date('now','localtime') d").get().d;
  const dari = req.query.dari || today;
  const sampai = req.query.sampai || db.prepare("SELECT date('now','localtime','+7 days') d").get().d;
  const tglSegera = db.prepare("SELECT date('now','localtime','+3 days') d").get().d;
  const urgensi = (tgl) => tgl < today ? 'Lewat' : tgl === today ? 'Hari ini' : tgl <= tglSegera ? 'Segera' : 'Normal';
  // v1.43 — baris aktif scope dari partisi keaktifan (cache berbagi
  // dengan Beranda) untuk butir H-7/wajib lapor/transisi di bawah.
  const barisAktif = barisPartisiKlien(s).filter(r => r.aktif);
  const items = [];
  const pkFilter = req.query.pk_id ? Number(req.query.pk_id) : null;
  // 1. Deadline Litmas (Masuk/Diproses)
  let w = s.where, p = [...s.params];
  if (pkFilter) { w += ' AND k.pk_id = ?'; p.push(String(pkFilter)); } // v1.20.1: k.pk_id TEXT di snapshot
  const lit = db.prepare(`SELECT l.*, k.nama AS klien_nama FROM litmas l JOIN klien k ON k.id=l.klien_id WHERE l.status IN ('Masuk','Diproses') AND l.deadline BETWEEN ? AND ? AND l.arsip_pada IS NULL AND ${w} ORDER BY l.deadline`).all(dari, sampai, ...p);
  for (const l of lit) items.push({ jenis: 'Deadline Litmas', tanggal: l.deadline, judul: `Deadline Litmas ${l.no_permintaan || ''} (${l.pemohon || '-'})`, klien_nama: l.klien_nama, urgensi: urgensi(l.deadline), ref_id: l.id, ref_type: 'litmas' });
  // 2. Jadwal (Terjadwal)
  w = s.where; p = [...s.params];
  if (pkFilter) { w += ' AND k.pk_id = ?'; p.push(String(pkFilter)); } // v1.20.1: k.pk_id TEXT di snapshot
  const jad = db.prepare(`SELECT j.*, k.nama AS klien_nama FROM jadwal j JOIN klien k ON k.id=j.klien_id WHERE j.status='Terjadwal' AND j.tanggal BETWEEN ? AND ? AND ${w} ORDER BY j.tanggal`).all(dari, sampai, ...p);
  for (const j of jad) items.push({ jenis: 'Jadwal', tanggal: j.tanggal, judul: `${j.jenis} — ${j.keterangan || ''}`.trim(), klien_nama: j.klien_nama, urgensi: urgensi(j.tanggal), ref_id: j.id, ref_type: 'jadwal' });
  // 3. Sidang TPP (Terjadwal/Berlangsung) — tampilkan bila ada peserta klien dalam scope
  const sid = db.prepare(`SELECT s.*, GROUP_CONCAT(k.nama, ', ') AS peserta_nama FROM sidang_tpp s
    LEFT JOIN sidang_klien sk ON sk.sidang_id=s.id
    LEFT JOIN klien k ON k.id=sk.klien_id AND ${s.where}
    WHERE ${statusSidangTurunanSQL('s')} IN ('Terjadwal','Berlangsung') AND s.tanggal BETWEEN ? AND ?
    GROUP BY s.id ORDER BY s.tanggal`).all(...s.params, dari, sampai);
  for (const sg of sid) {
    // Untuk PK/Kasi/Kasubsi: lewati sidang tanpa peserta dari scope-nya.
    if (s.where !== '1=1' && !sg.peserta_nama) continue;
    items.push({ jenis: 'Sidang TPP', tanggal: sg.tanggal, judul: `Sidang TPP ${sg.no_sidang || ''} — ${sg.tempat || ''}`.trim(), klien_nama: sg.peserta_nama || null, urgensi: urgensi(sg.tanggal), ref_id: sg.id, ref_type: 'sidang' });
  }
  // 4. Akhir masa bimbingan (tgl_akhir)
  w = s.where; p = [...s.params];
  if (pkFilter) { w += ' AND k.pk_id = ?'; p.push(String(pkFilter)); } // v1.20.1: k.pk_id TEXT di snapshot
  const akhir = db.prepare(`SELECT k.* FROM klien k WHERE k.tgl_akhir BETWEEN ? AND ? AND ${w} ORDER BY k.tgl_akhir`).all(dari, sampai, ...p);
  for (const kl of akhir) items.push({ jenis: 'Akhir Bimbingan', tanggal: kl.tgl_akhir, judul: `Akhir masa bimbingan (${kl.jenis_program})`, klien_nama: kl.nama, urgensi: urgensi(kl.tgl_akhir), ref_id: kl.id, ref_type: 'klien' });
  // 5. Pengingat Pengakhiran H-7 (SE 208: pemberitahuan 7 hari sebelum jatuh
  // tempo). Tanggal item = tgl_akhir minus 7 hari kalender; tampil bila
  // tanggal itu masuk rentang dari-sampai. Hanya klien aktif turunan (§2.1).
  // v1.24 — H-7 hanya untuk klien AKTIF turunan (§2.1), bukan status tersimpan.
  // v1.43 — kandidatnya baris aktif partisi; tgl_h7 = tgl_akhir
  // minus 7 hari kalender (sama dengan date(tgl_akhir,'-7 days')),
  // filter PK persis perbandingan teks query lama.
  const h7 = barisAktif
    .filter(kl => !pkFilter || String(kl.pk_id) === String(pkFilter))
    .map(kl => {
      const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(kl.tgl_akhir || ''));
      if (!m) return null;
      const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) - 7));
      const tgl_h7 = d.toISOString().slice(0, 10);
      return tgl_h7 >= dari && tgl_h7 <= sampai ? { ...kl, tgl_h7 } : null;
    })
    .filter(Boolean)
    .sort((a, b) => (a.tgl_h7 < b.tgl_h7 ? -1 : a.tgl_h7 > b.tgl_h7 ? 1 : 0));
  for (const kl of h7) items.push({ jenis: 'Pengingat Pengakhiran (H-7)', tanggal: kl.tgl_h7, judul: `Pengakhiran ${kl.jenis_program} jatuh tempo ${kl.tgl_akhir} — beritahu klien`, klien_nama: kl.nama, urgensi: urgensi(kl.tgl_h7), ref_id: kl.id, ref_type: 'klien' });
  // 6. Batas Lapor Diri (SE 208: lapor diri maks 7 hari setelah putusan
  // dikeluarkan, untuk PENGAWASAN / KERJA_SOSIAL).
  w = s.where; p = [...s.params];
  if (pkFilter) { w += ' AND k.pk_id = ?'; p.push(String(pkFilter)); } // v1.20.1: k.pk_id TEXT di snapshot
  const batas = db.prepare(`SELECT k.* FROM klien k WHERE k.tgl_batas_lapor_diri BETWEEN ? AND ? AND ${w} ORDER BY k.tgl_batas_lapor_diri`).all(dari, sampai, ...p);
  for (const kl of batas) items.push({ jenis: 'Batas Lapor Diri', tanggal: kl.tgl_batas_lapor_diri, judul: `Batas lapor diri (${kl.jenis_program})`, klien_nama: kl.nama, urgensi: urgensi(kl.tgl_batas_lapor_diri), ref_id: kl.id, ref_type: 'klien' });
  // ---- v1.6 (PAS-05/2026 + Standar Bimbingan 2016) ----
  // 7. Verifikasi pencabutan maks 7 hari kerja (PAS-05 Bab III.C.2):
  // usulan belum terverifikasi — tenggat = tgl_usulan + 7 hari kerja.
  const usulanBelum = db.prepare(`SELECT up.*, k.nama AS klien_nama FROM usulan_pencabutan up JOIN klien k ON k.id=up.klien_id WHERE up.alasan_terverifikasi=0 AND ${s.where}`).all(...s.params);
  for (const u of usulanBelum) {
    const dl = tambahHariKerja(u.tgl_usulan, 7);
    if (dl && dl >= dari && dl <= sampai) items.push({ jenis: 'Verifikasi Pencabutan (7 hari kerja)', tanggal: dl, judul: `Verifikasi alasan ketidakpatuhan — ${u.alasan}`, klien_nama: u.klien_nama, urgensi: urgensi(dl), ref_id: u.id, ref_type: 'usulan-pencabutan' });
  }
  // 8. Wajib Lapor Bulanan — v1.25 §3.3 (menggantikan butir lama):
  // (a) TURUNAN berjangkar tgl_mulai untuk klien aktif DENGAN tgl_mulai
  // (fungsi bersama §3.1 + dedupe §3.2); (b) SISA fallback untuk klien
  // aktif TANPA tgl_mulai yang PUNYA jadwal Wajib Lapor terakhir
  // (terakhir + 1 bulan, dengan dedupe jadwal Terjadwal depan yang
  // sudah ada). Fallback lama "belum pernah dijadwalkan -> hari ini
  // + 1 bulan" DIHAPUS (tanggal khayalan — digantikan daftar §3.5).
  for (const t of wajlapTurunanDalamRentang(s, dari, sampai, barisAktif)) {
    items.push({ jenis: 'Wajib Lapor Bulanan', tanggal: t.tanggal, judul: `Wajib lapor bulanan jatuh tempo — berjangkar tgl mulai ${fmtTglID(t.tgl_mulai)}`, klien_nama: t.klien_nama, urgensi: urgensi(t.tanggal), ref_id: t.klien_id, ref_type: 'klien', turunan: 1 });
  }
  // v1.52 — fallback manual terakhir + 1 bulan untuk klien tanpa
  // tgl_mulai DIHAPUS: satu definisi berikutnya adalah turunan
  // berjangkar tgl_mulai; tanpa tgl_mulai masuk daftar lengkapi
  // tanggal mulai di Beranda, bukan tanggal khayalan di Agenda.
  // 9. Transisi tahap bimbingan 1/4 & 3/4 (Standar Bimbingan 2016 §3b).
  // v1.24 — transisi tahap hanya untuk klien AKTIF turunan (§2.1).
  const transisiRows = barisAktif;
  const tahapMassal = hitungTahapMassal(transisiRows);
  const transisiSelesai = transisiSelesaiSet();
  for (const r of transisiRows) {
    const h = tahapMassal.get(idKan(r.id));
    if (!h || !h.tahap) continue;
    const berikutnya = tahapBerikutnya(h.tahap);
    if (!berikutnya) continue;
    const batasT = berikutnya === 'LANJUTAN' ? h.batas_seperempat : h.batas_tigaperempat;
    if (!batasT || batasT < dari || batasT > sampai) continue;
    if (transisiSelesai.has(`${idKan(r.id)}|${berikutnya}`)) continue;
    items.push({ jenis: 'Transisi Tahap Bimbingan', tanggal: batasT, judul: `Batas ${berikutnya === 'LANJUTAN' ? '1/4' : '3/4'} masa bimbingan — wajib re-assessment + Sidang TPP tahap`, klien_nama: r.nama, urgensi: urgensi(batasT), ref_id: r.id, ref_type: 'klien' });
  }
  // 10. Laporan perkembangan bulanan tahap awal (Standar Bimbingan 2016 §3b):
  // klien tahap AWAL tanpa evaluasi pada bulan berjalan.
  const bulanBerjalan = db.prepare("SELECT strftime('%Y-%m','now','localtime') b").get().b;
  const evaluasiBulanIni = new Set();
  try {
    for (const e of db.prepare('SELECT klien_id FROM evaluasi_klien WHERE periode=?').all(bulanBerjalan)) {
      evaluasiBulanIni.add(idKan(e.klien_id));
    }
  } catch (e) { /* tabel belum ada di DB sangat lama */ }
  const jatuhBulanan = db.prepare("SELECT date('now','localtime','start of month','+1 month','-1 day') d").get().d;
  for (const r of transisiRows) {
    const h = tahapMassal.get(idKan(r.id));
    if (!h || h.tahap !== 'AWAL') continue;
    if (evaluasiBulanIni.has(idKan(r.id))) continue;
    if (jatuhBulanan >= dari && jatuhBulanan <= sampai) items.push({ jenis: 'Laporan Perkembangan Bulanan', tanggal: jatuhBulanan, judul: `Laporan perkembangan tahap awal bulan ${bulanBerjalan} belum dibuat (PK wajib tiap bulan)`, klien_nama: r.nama, urgensi: urgensi(jatuhBulanan), ref_id: r.id, ref_type: 'klien' });
  }
  // 11. Investigasi Tim Pengawasan kerja sosial maks 7 hari (PAS-05 III.B.4).
  const timRows = db.prepare(`SELECT t.*, k.nama AS klien_nama FROM tim_pengawasan t JOIN klien k ON k.id=t.klien_id WHERE t.status IN ('DIBENTUK','INVESTIGASI') AND ${s.where}`).all(...s.params);
  for (const t of timRows) {
    if (t.deadline_investigasi && t.deadline_investigasi >= dari && t.deadline_investigasi <= sampai)
      items.push({ jenis: 'Investigasi Tim Pengawasan (7 hari)', tanggal: t.deadline_investigasi, judul: `Investigasi & verifikasi kerja sosial — surat perintah ${t.no_surat_perintah || '—'}`, klien_nama: t.klien_nama, urgensi: urgensi(t.deadline_investigasi), ref_id: t.id, ref_type: 'tim-pengawasan' });
  }
  // 12. Litmas menunggu Anev v1.31 — definisi antrean yang sama
  // dengan menu Anev/Beranda (noreg >=2027); scope per peran di
  // daftarMenungguAnev (pemeriksa lintas caseload ikut terlihat).
  for (const r of daftarMenungguAnev(req.user)) {
    items.push({ jenis: 'Litmas Menunggu Anev', tanggal: today, judul: `Litmas ${r.no_permintaan || ''} (${r.pemohon || '-'}) ${r.status_anev_label.toLowerCase()} sebelum Sidang TPP (deadline Litmas ${r.deadline || '—'})`, klien_nama: r.klien_nama, urgensi: urgensi(today), ref_id: r.litmas_id, ref_type: 'litmas' });
  }
  // 13. Sidang menunggu finalisasi laporan (revisi 2 Des 2026, Fayhsa —
  // dikonfirmasi 12:17 WIB berlaku untuk semua hasil sidang yang sudah
  // diputuskan). Tanggal = tanggal sidang; tampil bila max 30 hari lalu /
  // masuk rentang; hanya sidang dengan peserta dalam scope pengguna.
  const finRows = db.prepare(`SELECT sg.* FROM sidang_tpp sg WHERE ${MENUNGGU_FINALISASI_SQL} AND EXISTS (SELECT 1 FROM sidang_klien sk3 JOIN klien k ON k.id=sk3.klien_id WHERE sk3.sidang_id=sg.id AND ${s.where}) AND sg.tanggal <= ? AND sg.tanggal >= date('now','localtime','-30 days') ORDER BY sg.tanggal`).all(...s.params, sampai);
  for (const r of finRows) items.push({ jenis: 'Menunggu Upload Laporan Bertandatangan', tanggal: r.tanggal, judul: `Sidang ${r.no_sidang || ''} sudah diputuskan — finalisasi laporan belum selesai (kirim via Srikandi → upload PDF bertandatangan + nomor surat keluar)`, klien_nama: null, urgensi: urgensi(r.tanggal), ref_id: r.id, ref_type: 'sidang' });
  // ---- v1.11 (Alur Otomatis + Monitoring) ----
  // 14. Alur butuh perhatian: anev belum ditugaskan > 3 hari, antrean TPP
  // > 7 hari, PERLU_PERBAIKAN > 7 hari, Litmas alur melewati deadline.
  // Tanggal item = tanggal "sejak" (sudah lewat → urgensi Lewat).
  const perhatian = butuhPerhatianAlur(req.user);
  for (const p of perhatian) {
    const label = { ANEV_BELUM_DITUGASKAN: 'Anev Belum Ditugaskan (>3 hari)', ANTRIAN_TPP_LAMA: 'Menunggu Jadwal Sidang TPP (>7 hari)', PERLU_PERBAIKAN_LAMA: 'Perlu Perbaikan Belum Dikerjakan (>7 hari)', LITMAS_LEWAT_DEADLINE: 'Litmas Alur Melewati Deadline' }[p.jenis] || 'Alur Butuh Perhatian';
    items.push({ jenis: label, tanggal: p.sejak || today, judul: p.pesan, klien_nama: p.klien_nama || null, urgensi: urgensi(p.sejak || today), ref_id: p.alur_id, ref_type: 'alur' });
  }
  items.sort((a, b) => (a.tanggal < b.tanggal ? -1 : a.tanggal > b.tanggal ? 1 : 0));
  res.json(items);
});

// ---------- Jadwal / Pelanggaran ----------
app.post('/api/jadwal', requireAuth, requireMatrixOrFungsi('pembimbingan', 'buat', ['OPERATOR_BIMKEMAS'], 'KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'PK', 'ADMIN_TU'), (req, res) => {
  const b = req.body || {};
  const k = getKlienFor(req.user, b.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  if (k.arsip_pada) return res.status(409).json({ error: 'Klien ini terarsip — pulihkan dulu dari menu Arsip sebelum menambah data.' });
  const jenis = b.jenis || 'Wajib Lapor';
  const status = b.status || 'Terjadwal';
  if (!['Terjadwal', 'Hadir', 'Tidak Hadir', 'Dibatalkan'].includes(status)) {
    return res.status(400).json({ error: 'Status jadwal tidak dikenal — gunakan Terjadwal, Hadir, atau Tidak Hadir' });
  }
  // v1.52 — wajib lapor turunan dicatat hasilnya, bukan dibuatkan
  // jadwal manual dobel: kiriman tanggal_turunan + Hadir/Tidak
  // Hadir membuat/memperbarui baris manual tertaut tanggal turunan
  // itu. Jadwal Wajib Lapor Terjadwal pada bulan yang sudah ada
  // turunan/manual ditolak berarahan catat hasil.
  const tanggalTurunan = b.tanggal_turunan || b.tanggal_wajib_lapor_turunan || null;
  if (jenis === 'Wajib Lapor' && tanggalTurunan) {
    if (!['Hadir', 'Tidak Hadir'].includes(status)) {
      return res.status(400).json({ error: 'Wajib lapor turunan sudah terjadwal otomatis dari tanggal mulai — catat hasilnya (Hadir / Tidak Hadir), bukan membuat jadwal baru' });
    }
    const tanggalHasil = b.tanggal || tanggalTurunan;
    const ada = db.prepare(`SELECT * FROM jadwal WHERE klien_id IN (?, ?||'.0') AND jenis='Wajib Lapor'
      AND strftime('%Y-%m', COALESCE(tanggal_wajib_lapor_turunan, tanggal)) = strftime('%Y-%m', ?) AND status<>'Dibatalkan'
      ORDER BY id DESC LIMIT 1`).get(sid(k.id), sid(k.id), tanggalTurunan);
    if (ada) {
      db.prepare('UPDATE jadwal SET status=?, tanggal=?, tanggal_wajib_lapor_turunan=COALESCE(tanggal_wajib_lapor_turunan,?), keterangan=COALESCE(?,keterangan) WHERE id=?')
        .run(status, tanggalHasil, tanggalTurunan, b.keterangan || null, ada.id);
      logAkt(b.klien_id, req.user.id, 'Hasil wajib lapor dicatat', `Wajib lapor turunan ${tanggalTurunan} — ${status}`);
      return res.json({ ok: true, id: ada.id, tanggal: tanggalHasil, tanggal_turunan: tanggalTurunan, status, turunan: 1 });
    }
    const infoHasil = db.prepare('INSERT INTO jadwal (klien_id,jenis,tanggal,keterangan,status,tanggal_wajib_lapor_turunan,created_by) VALUES (?,?,?,?,?,?,?)')
      .run(sid(b.klien_id), jenis, tanggalHasil, b.keterangan || `Hasil wajib lapor turunan ${tanggalTurunan}`, status, tanggalTurunan, sid(req.user.id));
    logAkt(b.klien_id, req.user.id, 'Hasil wajib lapor dicatat', `Wajib lapor turunan ${tanggalTurunan} — ${status}`);
    return res.json({ ok: true, id: infoHasil.lastInsertRowid, tanggal: tanggalHasil, tanggal_turunan: tanggalTurunan, status, turunan: 1 });
  }
  let tanggal = b.tanggal;
  if (jenis === 'Wajib Lapor' && !tanggal) {
    const berikut = wajibLaporBerikutnya(k.id);
    if (!berikut.tanggal) return res.status(400).json({ error: berikut.pesan || 'Tanggal wajib lapor berikutnya tidak bisa ditentukan dari tanggal mulai pembimbingan' });
    tanggal = berikut.tanggal;
  }
  if (!tanggal) return res.status(400).json({ error: 'tanggal wajib diisi' });
  if (jenis === 'Wajib Lapor') {
    const bulan = String(tanggal).slice(0, 7);
    const manualAda = db.prepare(`SELECT id, status FROM jadwal WHERE klien_id IN (?, ?||'.0') AND jenis='Wajib Lapor'
      AND strftime('%Y-%m', COALESCE(tanggal_wajib_lapor_turunan, tanggal))=? AND status<>'Dibatalkan' LIMIT 1`)
      .get(sid(k.id), sid(k.id), bulan);
    if (manualAda) {
      return res.status(400).json({ error: 'Wajib lapor bulan ini sudah ada di Jadwal Pembimbingan — catat hasilnya (Hadir / Tidak Hadir) pada jadwal itu, bukan membuat jadwal dobel' });
    }
    const turunanBulan = k.tgl_mulai ? tanggalTurunanWajlap(k, bulan + '-01', bulan + '-31') : [];
    if (turunanBulan.length && status === 'Terjadwal') {
      return res.status(400).json({ error: `Wajib lapor ${turunanBulan[0]} sudah terjadwal otomatis (turunan tanggal mulai) — catat hasilnya (Hadir / Tidak Hadir) pada tanggal turunan itu, bukan membuat jadwal manual dobel` });
    }
    // Hasil Hadir/Tidak pada bulan turunan tanpa tanggal_turunan
    // eksplisit tetap tertaut tanggal turunannya.
    const tautTurunan = turunanBulan[0] || null;
    const info = db.prepare('INSERT INTO jadwal (klien_id,jenis,tanggal,keterangan,status,tanggal_wajib_lapor_turunan,created_by) VALUES (?,?,?,?,?,?,?)')
      .run(sid(b.klien_id), jenis, tanggal, b.keterangan || null, status, tautTurunan, sid(req.user.id));
    logAkt(b.klien_id, req.user.id, status === 'Terjadwal' ? 'Jadwal dibuat' : 'Hasil wajib lapor dicatat', `${jenis} pada ${tanggal} — ${status}`);
    return res.json({ ok: true, id: info.lastInsertRowid, tanggal, tanggal_turunan: tautTurunan, status });
  }
  const info = db.prepare('INSERT INTO jadwal (klien_id,jenis,tanggal,keterangan,status,created_by) VALUES (?,?,?,?,?,?)').run(sid(b.klien_id), jenis, tanggal, b.keterangan || null, status, sid(req.user.id));
  logAkt(b.klien_id, req.user.id, 'Jadwal dibuat', `${jenis} pada ${tanggal}`);
  res.json({ ok: true, id: info.lastInsertRowid, tanggal, status });
});
app.put('/api/jadwal/:id', requireAuth, requireMatrixOrFungsi('pembimbingan', 'ubah', ['OPERATOR_BIMKEMAS'], 'KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'PK', 'ADMIN_TU'), (req, res) => {
  const j = db.prepare('SELECT * FROM jadwal WHERE id=?').get(req.params.id);
  if (!j || (req.user.peran !== 'ADMIN_TU' && barisTerarsip('klien', j.klien_id))) return res.status(404).json({ error: 'Jadwal tidak ditemukan' });
  if (!['Terjadwal', 'Hadir', 'Tidak Hadir', 'Dibatalkan'].includes(req.body.status)) {
    return res.status(400).json({ error: 'Status jadwal tidak dikenal — gunakan Terjadwal, Hadir, atau Tidak Hadir' });
  }
  db.prepare('UPDATE jadwal SET status=? WHERE id=?').run(req.body.status, j.id);
  logAkt(j.klien_id, req.user.id, 'Jadwal diperbarui', `${j.jenis} ${j.tanggal} menjadi ${req.body.status}`);
  res.json({ ok: true });
});
app.post('/api/pelanggaran', requireAuth, (req, res) => {
  const b = req.body || {};
  const k = getKlienFor(req.user, b.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  if (k.arsip_pada) return res.status(409).json({ error: 'Klien ini terarsip — pulihkan dulu dari menu Arsip sebelum menambah data.' });
  const info = db.prepare('INSERT INTO pelanggaran (klien_id,tanggal,jenis,keterangan,tindak_lanjut,created_by) VALUES (?,?,?,?,?,?)').run(sid(b.klien_id), b.tanggal, b.jenis, b.keterangan || null, b.tindak_lanjut || null, sid(req.user.id));
  logAkt(b.klien_id, req.user.id, 'Pelanggaran dicatat', `${b.jenis} pada ${b.tanggal}`);
  res.json({ ok: true, id: info.lastInsertRowid });
});

// ---------- Kerja Sosial & Program Kerja ----------
app.post('/api/kerja-sosial', requireAuth, (req, res) => { // v1.49 satu pintu
  return res.status(400).json({ error: 'Pidana Kerja Sosial tidak ditambah manual. Layanan hanya di-assign lewat wizard Registrasi (langkah Assign Layanan) — menu ini untuk melihat, memantau, dan mencatat pelaksanaan.' });
});
app.put('/api/kerja-sosial/:id/progres', requireAuth, (req, res) => {
  const ks = db.prepare('SELECT * FROM kerja_sosial WHERE id=?').get(req.params.id);
  if (!ks || (req.user.peran !== 'ADMIN_TU' && barisTerarsip('klien', ks.klien_id))) return res.status(404).json({ error: 'Tidak ditemukan' });
  const k = getKlienFor(req.user, ks.klien_id);
  const boleh = adalahBagianRegistrasi(req.user)
    || (req.user.peran === 'PK' && k && k !== 'forbidden');
  if (!boleh) return res.status(403).json({ error: 'Catat progres kerja sosial hanya PK caseload atau Bagian Registrasi.' });
  const jam = Number(req.body.jam_selesai);
  if (!(jam >= 0) || jam > ks.total_jam) return res.status(400).json({ error: `Jam selesai tidak boleh melebihi total ${ks.total_jam} jam (Pasal 85).` });
  const statusTurunan = jam >= ks.total_jam ? 'Selesai' : 'Berjalan';
  if (req.body.status !== undefined && req.body.status !== statusTurunan) {
    return res.status(400).json({ error: 'Status kerja sosial berubah otomatis dari jam selesai.' });
  }
  db.prepare('UPDATE kerja_sosial SET jam_selesai=?, status=?, tgl_selesai=? WHERE id=?')
    .run(jam, statusTurunan, statusTurunan === 'Selesai' ? hariIniLocal() : null, ks.id);
  logAkt(ks.klien_id, req.user.id, 'Progres kerja sosial', `Jam selesai ${jam}/${ks.total_jam} — status turunan ${statusTurunan}`);
  res.json({ ok: true, status: statusTurunan, status_turunan: statusTurunan });
});
app.post('/api/program-kerja', requireAuth, (req, res) => {
  const b = req.body || {};
  const k = getKlienFor(req.user, b.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  if (k.arsip_pada) return res.status(409).json({ error: 'Klien ini terarsip — pulihkan dulu dari menu Arsip sebelum menambah data.' });
  const info = db.prepare('INSERT INTO program_kerja (klien_id,nama_program,mitra_id,jenis,tgl_mulai,tgl_selesai,penyelenggara) VALUES (?,?,?,?,?,?,?)').run(sid(b.klien_id), b.nama_program, sid(b.mitra_id), b.jenis || null, b.tgl_mulai || null, b.tgl_selesai || null, b.penyelenggara || null);
  logAkt(b.klien_id, req.user.id, 'Program kerja ditambahkan', b.nama_program);
  res.json({ ok: true, id: info.lastInsertRowid });
});

// ---------- Impor CSV Klien (v1.2) ----------
// v1.23 — parser CSV diganti ke PapaParse: hormati tanda kutip "...",
// koma di dalam kutip, DAN baris baru di dalam field kutip (parser lama
// memotong baris multi-baris sehingga baris-baris itu hilang saat impor).
// skipEmptyLines: baris kosong dilewati seperti filter lama. Perilaku
// impor lain (kolom, validasi) tidak berubah.
function parseCSV(text) {
  if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
  const hasil = Papa.parse(text, { skipEmptyLines: true });
  return hasil.data.filter(r => !(r.length === 1 && String(r[0]).trim() === ''));
}
// ---------- Helpers impor & migrasi v1.5 ----------
// normalisasiNama HARUS sama persis dengan normalisasi_nama() di
// migrasi-klien/migrasi_lib.py (konverter). Bila mengubah salah satu,
// ubah juga yang lain dan uji ulang impor.
const GELAR_NAMA = new Set(['alm', 'almarhum', 'als', 'alias', 'bin', 'binti']);
function normalisasiNama(n) {
  return String(n || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ')
    .split(/\s+/).filter(w => w && !GELAR_NAMA.has(w)).join(' ');
}
// Gelar akademik/profesi di akhir nama PK (', S.H.', ' S.Sos', dsb.) diabaikan
// saat mencocokkan nama PK sumber dengan user Monalisa.
const GELAR_PK = ['s.h', 'm.h', 's.sos', 's.pd', 'm.si', 's.e', 's.kom', 's.psi', 's.ip', 's.st', 'm.m', 'drs', 'dr', 's.hum', 'm.kn', 's.ap'];
function normalisasiNamaPK(n) {
  let s = String(n || '').toLowerCase().replace(/[.,]/g, ' ').replace(/\s+/g, ' ').trim();
  let berubah = true;
  while (berubah) {
    berubah = false;
    for (const g of GELAR_PK) {
      if (s.endsWith(' ' + g)) { s = s.slice(0, -(g.length + 1)).trim(); berubah = true; }
    }
  }
  return s;
}
function resolvePK(v) {
  if (!v) return null;
  const r = db.prepare(`SELECT id FROM users WHERE peran='PK' AND aktif=1 AND (LOWER(username)=LOWER(?) OR LOWER(nama)=LOWER(?))`).get(v, v);
  if (r) return r.id;
  const norm = normalisasiNamaPK(v);
  if (!norm) return null;
  for (const u of db.prepare(`SELECT id, nama FROM users WHERE peran='PK' AND aktif=1`).all()) {
    if (normalisasiNamaPK(u.nama) === norm) return u.id;
  }
  return null;
}
function resolveRef(table, name) {
  if (!name) return null;
  const r = db.prepare(`SELECT id FROM ${table} WHERE LOWER(nama) = LOWER(?)`).get(name);
  return r ? r.id : null;
}
// Kategori tindak pidana 1-7 (file REF Tindak Pidana). Label diturunkan dari
// isi file; sementara, menunggu konfirmasi Fayhsa. HARUS sama dengan
// KATEGORI_TP di migrasi_lib.py.
const KATEGORI_TP = {
  '1': 'Politik / Makar / Keamanan Negara',
  '2': 'Pidana Khusus (UU sektoral, korupsi, terorisme, pembunuhan)',
  '3': 'Pemalsuan / Penipuan / Kesusilaan / Mata Uang',
  '4': 'Terhadap Orang & Lalu Lintas (penculikan, penganiayaan, pengeroyokan, laka lantas)',
  '5': 'Ketertiban / Harta Benda (pencurian, pemerasan, pengancaman, pembakaran)',
  '6': 'Pelanggaran / Penadahan / Perjudian',
  // v1.15 — kategori baru (Fayhsa 3 Des 2026): 9 baris KUHP 2023 yang
  // tadinya tanpa kategori (Percobaan, Penyertaan, Daluarsa Aduan,
  // Pengaduan/Pemberatan/Pidana Tambahan) masuk ke sini.
  '7': 'Ketentuan Umum Pidana',
};
// Seragamkan nama UU: 'KUHP 2023' == 'UU No. 1 Tahun 2023' (KUHP baru);
// 'UU No.1 Tahun 2024' -> 'UU No. 1 Tahun 2024'; bagian '/ ...' dibuang.
function normalisasiUU(u) {
  if (!u) return '';
  let s = String(u).trim();
  if (['#VALUE!', '#N/A', '#REF!', '0', '-'].includes(s)) return '';
  s = s.split('/')[0].trim().replace(/\s+/g, ' ');
  if (/^kuhp 2023$/i.test(s)) return 'UU No. 1 Tahun 2023';
  s = s.replace(/^UU\s+No\.?\s*(\d+)\s+Tahun\s+(\d{4})/i, 'UU No. $1 Tahun $2');
  s = s.replace(/^UU\s+Darurat\s+No\.?\s*(\d+)\s+Tahun\s+(\d{4})/i, 'UU Darurat No. $1 Tahun $2');
  return s;
}
function normalisasiNamaTP(nama) {
  if (!nama) return '';
  return String(nama).toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
}
function angkaPasal(pasal) {
  if (!pasal) return '';
  const m = String(pasal).trim().match(/^(\d+[a-z]?)/i);
  return m ? m[1] : '';
}
// Cari baris ref_tindak_pidana. Urutan: (1) pasal + UU (paling kuat —
// pasal yang sama di UU berbeda adalah tindak pidana berbeda, cth. Pasal
// 114 KUHP (Politik/Makar) vs Pasal 114 UU 35/2009 (Narkotika)); (2) nama
// tindak pidana / perkara (nama dasar, tanpa imbuhan '(ITE)').
// Mengembalikan baris ref atau null.
// Cache peta nama tindak pidana (nama dinormalisasi kedua sisi) —
// pencocokan nama HARUS di JS, bukan di SQL: normalisasiNamaTP mengubah
// '/' menjadi spasi, sedangkan SQL membandingkan dengan kolom mentah,
// sehingga nama ber-'/' (mis. 'Senjata Api/ Senjata Tajam',
// 'Perdagangan Manusia/Trafficking') tidak pernah cocok di SQL.
// Dibuat malas saat pertama dipakai; dihapus setiap kali ref berubah.
let petaNamaTP = null;
function buatPetaNamaTP() {
  if (petaNamaTP) return petaNamaTP;
  const peta = new Map();
  for (const r of db.prepare("SELECT * FROM ref_tindak_pidana WHERE COALESCE(status,'AKTIF')<>'NONAKTIF' ORDER BY id").all()) {
    for (const kunci of [r.tindak_pidana, r.perkara]) {
      const n = normalisasiNamaTP(kunci);
      if (!n) continue;
      if (!peta.has(n)) peta.set(n, []);
      peta.get(n).push(r);
    }
  }
  petaNamaTP = peta;
  return peta;
}
// v1.8.1 (jawaban Fayhsa 2 Des 2026 14:50): Pasal 358 yang tertulis
// dengan UU Darurat No. 12 Tahun 1951 sebenarnya KUHP Pasal 358
// (Penganiayaan) — UU Darurat 12/1951 tidak punya Pasal 358.
// HARUS sama dengan normalisasi_pasangan_pasal di migrasi_lib.py.
function normalisasiPasanganPasal(pasal, uu) {
  const psl = angkaPasal(pasal);
  let uuN = normalisasiUU(uu);
  if (psl === '358' && uuN === 'UU Darurat No. 12 Tahun 1951') uuN = 'KUHP';
  return [psl, uuN];
}
function cariRefTindakPidana({ pasal, uu, tindakPidana }) {
  const [psl, uuN] = normalisasiPasanganPasal(pasal, uu);
  if (psl && uuN) {
    // v1.44 — baris NONAKTIF salah catat tidak dipakai resolusi; label
    // UU konsolidasi "jo." tetap ketemu dari UU induk/pengubahnya.
    const r = db.prepare("SELECT * FROM ref_tindak_pidana WHERE pasal=? AND COALESCE(status,'AKTIF')<>'NONAKTIF' AND (undang_undang=? OR undang_undang LIKE '%'||?||'%') ORDER BY (undang_undang=?) DESC, (tindak_pidana IS NULL OR tindak_pidana=''), id LIMIT 1").get(psl, uuN, uuN, uuN);
    if (r) return { ref: r, cara: 'pasal_uu' };
  }
  if (psl && !uuN) {
    // Pasal tanpa UU: hanya pakai bila nomor pasal itu unik di ref.
    const rows = db.prepare("SELECT * FROM ref_tindak_pidana WHERE pasal=? AND COALESCE(status,'AKTIF')<>'NONAKTIF'").all(psl);
    const uuUnik = [...new Set(rows.map(x => x.undang_undang))];
    if (rows.length && uuUnik.length === 1) return { ref: rows[0], cara: 'pasal_unik' };
  }
  const namaN = normalisasiNamaTP(tindakPidana);
  if (namaN) {
    const rows = (buatPetaNamaTP().get(namaN) || []).slice();
    if (rows.length) {
      // Bila UU diketahui, utamakan baris dengan UU itu; bila tidak, utamakan
      // baris yang kategorinya terisi, lalu KUHP 2023 (UU 1/2023).
      let pilih = rows;
      if (uuN) { const cocok = rows.filter(x => x.undang_undang === uuN); if (cocok.length) pilih = cocok; }
      pilih.sort((a, b) => ((b.status === 'AKTIF') - (a.status === 'AKTIF')) || ((b.kategori ? 1 : 0) - (a.kategori ? 1 : 0)) || ((b.undang_undang === 'UU No. 1 Tahun 2023') - (a.undang_undang === 'UU No. 1 Tahun 2023')) || (a.id - b.id));
      return { ref: pilih[0], cara: 'nama' };
    }
  }
  return null;
}
// Apakah nomor pasal (dengan UU bila ada) terdapat di ref_tindak_pidana?
// Dipakai untuk melaporkan pasal yang tidak ada di referensi.
function pasalDiRef(pasal, uu) {
  const [psl, uuN] = normalisasiPasanganPasal(pasal, uu);
  if (!psl) return false;
  if (uuN) return !!db.prepare("SELECT 1 FROM ref_tindak_pidana WHERE pasal=? AND COALESCE(status,'AKTIF')<>'NONAKTIF' AND (undang_undang=? OR undang_undang LIKE '%'||?||'%')").get(psl, uuN, uuN);
  return !!db.prepare("SELECT 1 FROM ref_tindak_pidana WHERE pasal=? AND COALESCE(status,'AKTIF')<>'NONAKTIF'").get(psl);
}
// Resolusi tindak pidana untuk impor/form: cari di ref_tindak_pidana dulu;
// bila tidak ada, pastikan ada baris di tabel tindak_pidana sederhana
// (dibuat bila belum ada, kategori 'Migrasi Excel 2026') agar teks aslinya
// tidak hilang. Mengembalikan { tindak_pidana_id, ref_id, kategori_nama,
// cara } — cara 'tidak_ditemukan' bila tidak ada di ref pasal.
function resolveTindakPidana(nama, pasal, uu) {
  const hit = cariRefTindakPidana({ pasal, uu, tindakPidana: nama });
  const namaRef = hit && (hit.ref.tindak_pidana || hit.ref.perkara);
  const namaPakai = namaRef || nama;
  let tpId = namaPakai ? resolveRef('tindak_pidana', namaPakai) : null;
  if (!tpId && namaPakai) {
    const info = db.prepare(`INSERT INTO tindak_pidana (nama, kategori) SELECT ?, 'Migrasi Excel 2026' WHERE NOT EXISTS (SELECT 1 FROM tindak_pidana WHERE LOWER(nama)=LOWER(?))`).run(namaPakai, namaPakai);
    tpId = info.lastInsertRowid || resolveRef('tindak_pidana', namaPakai);
  }
  return {
    tindak_pidana_id: tpId,
    ref_id: hit ? hit.ref.id : null,
    kategori_nama: hit && hit.ref.kategori ? (KATEGORI_TP[String(hit.ref.kategori)] || null) : null,
    cara: hit ? hit.cara : 'tidak_ditemukan',
    ref: hit ? hit.ref : null,
  };
}
// Alias segmen kode di Nomor Register Litmas lama -> kode jenis_litmas.
// Kunci = segmen dinormalisasi (huruf kecil, tanpa titik/spasi/tanda hubung).
// HARUS sama dengan KODE_REGISTER_KE_JENIS di migrasi_lib.py.
// 'Wal' (Lit.Wal.An, 194 baris, Jenis selalu Pembinaan Awal) dan 'I.D.'
// (Lit.I.D.An, 116 baris, Jenis selalu Perawatan) dipetakan dari bukti
// kolom Jenis — perlu konfirmasi Fayhsa (lihat LAPORAN-PEMETAAN.md).
const KODE_REGISTER_KE_JENIS = {
  pb: 'PB', pban: 'PB', pbd: 'PB', litpb: 'PB', litpban: 'PB',
  cb: 'CB', cban: 'CB', cbd: 'CB', litcb: 'CB', litcban: 'CB',
  cmb: 'CMB', cmbd: 'CMB', litcmb: 'CMB',
  cmk: 'CMK', cmkd: 'CMK', litcmk: 'CMK',
  ass: 'ASIMILASI', assd: 'ASIMILASI', litass: 'ASIMILASI',
  asirum: 'ASIMILASI_NON_PIHAK3', litasirum: 'ASIMILASI_NON_PIHAK3', litasiruman: 'ASIMILASI_NON_PIHAK3',
  perpid: 'PERUBAHAN_PIDANA', litperpid: 'PERUBAHAN_PIDANA', perpidd: 'PERUBAHAN_PIDANA',
  perubahanpidana: 'PERUBAHAN_PIDANA', litperubahanpidana: 'PERUBAHAN_PIDANA',
  grasi: 'GRASI', grasid: 'GRASI', litgrasi: 'GRASI',
  pindah: 'ANTAR_BAPAS', pindahd: 'ANTAR_BAPAS', litpindah: 'ANTAR_BAPAS', pindbim: 'ANTAR_BAPAS',
  rwt: 'PERAWATAN_LPAS', rwtd: 'PERAWATAN_LPAS', litrwt: 'PERAWATAN_LPAS',
  awal: 'PEMBINAAN_AWAL', awald: 'PEMBINAAN_AWAL', litawal: 'PEMBINAAN_AWAL', litawalan: 'PEMBINAAN_AWAL',
  wal: 'PEMBINAAN_AWAL', litwal: 'PEMBINAAN_AWAL', litwalan: 'PEMBINAAN_AWAL',
  bimb: 'PEMBINAAN_AWAL', bimbd: 'PEMBINAAN_AWAL', litbimb: 'PEMBINAAN_AWAL', litbimban: 'PEMBINAAN_AWAL',
  bimbawal: 'PEMBINAAN_AWAL', litbimbawal: 'PEMBINAAN_AWAL',
  perawatan: 'PERAWATAN_LPAS', litperawatan: 'PERAWATAN_LPAS', litperawatanan: 'PERAWATAN_LPAS',
  id: 'PERAWATAN_LPAS', litid: 'PERAWATAN_LPAS', litidan: 'PERAWATAN_LPAS',
  mutasi: 'MUTASI', litmutasi: 'MUTASI', litmutasian: 'MUTASI',
  asesmen: 'ASESMEN', assessment: 'ASESMEN', assessmentan: 'ASESMEN', litassessment: 'ASESMEN',
  pa: 'SIDANG', litpa: 'SIDANG',
  div: 'DIVERSI', litdiv: 'DIVERSI',
  divpol: 'PENDAMPINGAN', divkjk: 'PENDAMPINGAN', divpn: 'PENDAMPINGAN',
  pendampinganpol: 'PENDAMPINGAN', pendampingankjk: 'PENDAMPINGAN', pendampinganpn: 'PENDAMPINGAN',
  '12th': 'ANAK_DI_BAWAH_12', lit12th: 'ANAK_DI_BAWAH_12', '12tha': 'ANAK_DI_BAWAH_12',
  saksi: 'SAKSI_KORBAN', asaksi: 'SAKSI_KORBAN',
};
function segmenKodeRegister(noRegister) {
  for (const p of String(noRegister || '').split('/')) {
    const ps = p.trim();
    if (!ps) continue;
    if (/^\d+$/.test(ps)) continue;
    if ([INSTANSI.kode_wilayah, INSTANSI.kota].map(x => String(x || '').toUpperCase()).includes(ps.toUpperCase())) continue;
    if (/^[IVX]+$/i.test(ps)) continue;
    if (/^\d{4}$/.test(ps)) continue;
    return ps;
  }
  return '';
}
// Uraikan kode di nomor register lama -> { jenis, isLimpah, segmen } atau null.
// 'Limpah' di depan segmen berarti pelimpahan (jenis dasar dari sisanya).
function inferJenisDariNoRegister(noRegister) {
  const segmen = segmenKodeRegister(noRegister);
  if (!segmen) return null;
  let kunci = segmen.toLowerCase().replace(/[^a-z0-9]/g, '');
  let isLimpah = false;
  if (kunci.startsWith('litlimpah')) { isLimpah = true; kunci = kunci.slice('litlimpah'.length); }
  else if (kunci.startsWith('limpah')) { isLimpah = true; kunci = kunci.slice('limpah'.length); }
  const jenis = KODE_REGISTER_KE_JENIS[kunci];
  if (!jenis) return { jenis: null, isLimpah, segmen };
  return { jenis, isLimpah, segmen };
}
// Varian ejaan nilai sumber -> nama kanonik referensi master. HARUS sama
// dengan VARIAN_REF di migrasi_lib.py.
const VARIAN_REF = {
  // v1.8 (jawaban §11 no.6): 'Lulus SMA/SMK/MA' & 'Lulus SMP/MTs' kini entri
  // kanonis sendiri — alias lama ke 'Lulus SMA'/'Lulus SMP' dihapus.
  pendidikan: { s1: 'S-1', sarjana: 'S-1', slta: 'SMA', 'lulus/smk/ma': 'Lulus SMA/SMK/MA' },
  pekerjaan: {
    // v1.8: 'Wiraswasta' kini entri kanonis sendiri — alias lama
    // 'wiraswasta' -> 'Wiraswasta / Wirausaha' dihapus.
    wirausaha: 'Wiraswasta / Wirausaha',
    security: 'Sekuriti', satpam: 'Sekuriti',
    'tukang parkir': 'Juru Parkir', parkir: 'Juru Parkir',
    'tidak bekerja': 'Tidak Kerja / Pengangguran', 'tidak kerja': 'Tidak Kerja / Pengangguran',
    berwirausaha: 'Wiraswasta', tunakarya: 'Tuna Karya',
    mekanik: 'Teknisi Otomotif / Montir', montir: 'Teknisi Otomotif / Montir',
    spg: 'SPG / SPB / Pramuniaga', sales: 'Sales/Marketing',
    'sopir angkutan umum': 'Sopir Angkot', swasta: 'Karyawan Swasta',
    ngamen: 'Pengamen',
  },
  // v1.8: nama panjang di data -> nama kanonis Fayhsa (Lapas Anak Wanita).
  // v1.8.1 (jawaban Fayhsa 14:50): ejaan lain UPT yang sama bendanya.
  upt_aph: { 'lapas anak wanita kelas ii b tangerang': 'Lapas Anak Wanita Tangerang',
    'bapas kelas ii serang': 'Bapas Serang', 'polsek taman sari': 'Polsek Metro Taman Sari' },
  // v1.8: varian ejaan/typo hubungan penjamin -> entri kanonis.
  hubungan: {
    'adik kandungg': 'Adik Kandung', 'adi kandung': 'Adik Kandung',
    'kakak kandung klien': 'Kakak Kandung', 'adik kandungg klien': 'Adik Kandung',
    isteri: 'Istri', sepupuh: 'Sepupu', 'bapak kandung': 'Ayah Kandung',
    'kakak klien': 'Kakak', 'adik klien': 'Adik', 'ibu klien': 'Ibu',
    'anak klien': 'Anak', 'anak kandung klien': 'Anak Kandung',
    yayasan: 'Pihak Yayasan', 'ayah sambung': 'Ayah Tiri',
    ipar: 'Saudara Ipar', 'kakek kandung': 'Kakek', 'ayah mertua': 'Mertua',
    'kakak ipar klien': 'Kakak Ipar', 'paman klien': 'Paman',
  },
};
const REF_MASTER_TABLES = { pendidikan: 'ref_pendidikan', pekerjaan: 'ref_pekerjaan', upt_aph: 'ref_upt_aph', hubungan: 'ref_hubungan' };
// Cocokkan nilai sumber ke referensi master (case-insensitive + spasi +
// imbuhan '(...)' + alias varian). Mengembalikan { nilai, ditemukan } —
// bila tidak ditemukan, teks aslinya dipertahankan (jangan dibuang).
function normalisasiNilaiRef(nilai, tabel) {
  if (!nilai) return { nilai: '', ditemukan: false };
  const asli = String(nilai).trim();
  if (!asli || ['#VALUE!', '#N/A', '#REF!', '-', '0'].includes(asli)) return { nilai: '', ditemukan: false };
  const kunci = asli.toLowerCase().replace(/\s+/g, ' ').trim();
  const varian = VARIAN_REF[tabel] || {};
  if (varian[kunci]) return { nilai: varian[kunci], ditemukan: true };
  const table = REF_MASTER_TABLES[tabel];
  if (!table) return { nilai: asli, ditemukan: false };
  const row = db.prepare(`SELECT nama FROM ${table} WHERE LOWER(nama)=LOWER(?)`).get(asli);
  if (row) return { nilai: row.nama, ditemukan: true };
  const kunci2 = kunci.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  const rows = db.prepare(`SELECT nama FROM ${table}`).all();
  for (const r of rows) {
    const k = r.nama.toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
    if (k === kunci || k === kunci2) return { nilai: r.nama, ditemukan: true };
  }
  if (tabel === 'pendidikan') {
    // v1.8.1: varian tingkat kelas -> jenjang kanonis.
    const j = normalisasiPendidikan(asli);
    if (j) return { nilai: j, ditemukan: true };
  }
  return { nilai: asli, ditemukan: false };
}
// v1.8.1 (jawaban Fayhsa 2 Des 2026 14:50): varian pendidikan tingkat
// kelas ('SD Kelas 8', 'SMP SMK Kelas 2', 'Tidak Lulus SD Kelas 6', ...)
// dipetakan ke jenjang kanonisnya (SD/SMP/SMA/SMK/dll).
// HARUS sama dengan normalisasi_pendidikan di migrasi_lib.py.
const ROMAN_KELAS = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10, xi: 11, xii: 12 };
function normalisasiPendidikan(v) {
  if (!v) return '';
  const s = String(v).toLowerCase().replace(/\s+/g, ' ').trim();
  if (s.includes('paket b')) return 'Paket B';
  if (s.includes('paket c')) return 'Paket C';
  if (s.includes('paket a')) return 'PKBM PAKET A';
  const ada = (...pola) => pola.some((p) => p.test(s));
  const sd = ada(/\bsd\b/);
  const smp = ada(/\bsmp\b/, /\bmts\b/);
  const sma = ada(/\bsma\b/);
  const smk = ada(/\bsmk\b/);
  const ma = ada(/\bma\b/, /\bman\b/, /madrasah/);
  const stm = ada(/\bstm\b/);
  const setara = s.includes('setara');
  if (ada(/tidak lulus/, /tidak ada ijazah/, /tdk tamat/, /tak tamat/, /tidak tamat/, /berhenti/)) {
    if (sma || smk || ma || stm) return 'Tidak Lulus SMA';
    if (smp) return 'Tidak Lulus SMP';
    if (sd) return 'Tidak Lulus SD';
    return '';
  }
  const m = s.match(/kelas\s+([ivxl]+|\d{1,2})/);
  let kelas = 0;
  if (m) kelas = /^\d+$/.test(m[1]) ? parseInt(m[1], 10) : (ROMAN_KELAS[m[1]] || 0);
  const tingkatToken = (sma || smk || ma || stm) ? 3 : (smp ? 2 : (sd ? 1 : 0));
  if (tingkatToken === 0) {
    // Ada nomor kelas tapi tanpa token jenjang (cth. 'LAPAS KELAS II A
    // SALEMBA' — nama UPT yang nyasar ke kolom pendidikan): jangan
    // dipetakan, biarkan dilaporkan sebagai di luar referensi.
    return '';
  }
  const tingkatKelas = (kelas >= 1 && kelas <= 6) ? 1 : ((kelas >= 7 && kelas <= 9) ? 2 : ((kelas >= 10 && kelas <= 12) ? 3 : 0));
  const tingkat = Math.max(tingkatToken, tingkatKelas);
  if (tingkat === 3) {
    if (smk) return 'SMK';
    if (sma) return 'SMA';
    if (stm) return 'STM';
    if (setara) return 'SMA/SMK/MA/Setara';
    if (ma) return 'SMA';
    return 'SMA';
  }
  if (tingkat === 2) return (s.includes('mts') || setara) ? 'SMP/MTs/Setara' : 'SMP';
  if (tingkat === 1) return 'SD';
  return '';
}
// Pencatat hasil pencocokan referensi untuk impor (dipakai klien, Litmas,
// Sidang TPP). Menghitung tindak pidana/pasal yang tidak ada di ref dan
// nilai master (pendidikan/pekerjaan/UPT/hubungan) di luar referensi —
// nilai asli tetap disimpan, tidak dibuang dan tidak dipaksa cocok.
function buatPencatatRef() {
  const tpTidakDitemukan = new Map(), pasalTidakDitemukan = new Map();
  const diLuarRef = { pendidikan: new Map(), pekerjaan: new Map(), upt: new Map(), hubungan: new Map() };
  const catat = (map, nilai) => { if (nilai) map.set(nilai, (map.get(nilai) || 0) + 1); };
  const normRef = (nilai, tabel, kunci) => {
    const r = normalisasiNilaiRef(nilai, tabel);
    if (nilai && !r.ditemukan && r.nilai) catat(diLuarRef[kunci], nilai);
    return r.nilai || null;
  };
  const catatTP = (tpTeks, pasalTeks, uuTeks) => {
    const tpRes = resolveTindakPidana(tpTeks, pasalTeks, uuTeks);
    if (tpTeks && tpRes.cara === 'tidak_ditemukan') catat(tpTidakDitemukan, tpTeks);
    if (pasalTeks && !pasalDiRef(pasalTeks, uuTeks)) {
      const kunciPasal = `${angkaPasal(pasalTeks) || pasalTeks}${normalisasiUU(uuTeks) ? ' (' + normalisasiUU(uuTeks) + ')' : ''}`;
      catat(pasalTidakDitemukan, kunciPasal);
    }
    return tpRes;
  };
  const keArray = (m) => [...m.entries()].map(([nilai, jumlah]) => ({ nilai, jumlah })).sort((a, b) => b.jumlah - a.jumlah);
  return { tpTidakDitemukan, pasalTidakDitemukan, diLuarRef, catat, normRef, catatTP, keArray,
    ringkasan: () => ({ tindak_pidana_tidak_ditemukan: keArray(tpTidakDitemukan), pasal_tidak_ditemukan: keArray(pasalTidakDitemukan),
      di_luar_referensi: { pendidikan: keArray(diLuarRef.pendidikan), pekerjaan: keArray(diLuarRef.pekerjaan), upt: keArray(diLuarRef.upt), hubungan: keArray(diLuarRef.hubungan) } }) };
}
// Peta dedup klien tanpa NIK (file Excel tidak punya kolom NIK):
// (nama normalisasi + tgl lahir) -> klien; tanpa tgl lahir -> (nama +
// tempat lahir); tanpa keduanya -> nama saja (ambigu -> manual).
// Aturan pencocokan (sama dengan PetaKlien.cocok di migrasi_lib.py):
// - tgl lahir cocok persis -> 'nama_tgl_lahir'
// - tgl lahir ada, tidak cocok, TAPI hanya ada 1 kandidat bernama sama dan
//   kandidat itu tgl lahirnya kosong -> 'nama_tunggal_isi_dob' (gabung +
//   isi tgl lahirnya — bukan diam-diam menggabung orang berbeda, karena
//   hanya ada satu kandidat)
// - tanpa tgl lahir + tempat lahir cocok -> 'nama_tempat_lahir'
// - tanpa keduanya: impor klien -> 'manual' bila ada kandidat bernama sama;
//   impor Litmas (izinkanNamaTunggal) -> 'nama_tunggal' bila hanya ada 1
//   kandidat bernama sama DAN kandidat itu punya tgl lahir; bila semua
//   kandidat tgl lahirnya kosong -> 'manual' (jangan gabung diam-diam).
function bangunPetaKlien() {
  const byDob = new Map(), byTempat = new Map(), byNama = new Map();
  const tambah = (k) => {
    const norm = normalisasiNama(k.nama);
    k._norm = norm;
    if (k.tgl_lahir) byDob.set(norm + '|' + k.tgl_lahir, k);
    const tNorm = k.tempat_lahir ? normalisasiNama(k.tempat_lahir) : '';
    k._tempatNorm = tNorm;
    if (tNorm && !byTempat.has(norm + '|' + tNorm)) byTempat.set(norm + '|' + tNorm, k);
    if (!byNama.has(norm)) byNama.set(norm, []);
    byNama.get(norm).push(k);
  };
  for (const k of db.prepare('SELECT id, nama, tgl_lahir, tempat_lahir FROM klien WHERE arsip_pada IS NULL').all()) tambah(k); // v1.34: impor/perbaikan tidak menempel ke klien terarsip
  return { byDob, byTempat, byNama, tambah,
    isiTglLahir(k, tgl) { k.tgl_lahir = tgl; byDob.set(k._norm + '|' + tgl, k); } };
}
function cocokkanKlien(peta, nama, tglLahir, tempatLahir, izinkanNamaTunggal) {
  const norm = normalisasiNama(nama);
  const tNorm = tempatLahir ? normalisasiNama(tempatLahir) : '';
  if (tglLahir) {
    const k = peta.byDob.get(norm + '|' + tglLahir);
    if (k) return { klien: k, cara: 'nama_tgl_lahir' };
    const cands = peta.byNama.get(norm) || [];
    if (cands.length === 1 && !cands[0].tgl_lahir) return { klien: cands[0], cara: 'nama_tunggal_isi_dob' };
    return { klien: null, cara: null };
  }
  if (tNorm) {
    const k = peta.byTempat.get(norm + '|' + tNorm);
    if (k) return { klien: k, cara: 'nama_tempat_lahir' };
    return { klien: null, cara: null };
  }
  const cands = peta.byNama.get(norm) || [];
  if (!cands.length) return { klien: null, cara: null };
  if (izinkanNamaTunggal) {
    const dgnDob = cands.filter(c => c.tgl_lahir);
    const tanpaDob = cands.filter(c => !c.tgl_lahir);
    if (dgnDob.length === 1 && tanpaDob.length === 0) return { klien: dgnDob[0], cara: 'nama_tunggal' };
    return { klien: null, cara: 'manual' };
  }
  return { klien: null, cara: 'manual' };
}
// Pelindung impor ulang: kedudukan dengan program yang sama DAN (tgl_mulai
// yang sama ATAU no_register_lama yang sama) sudah ada -> jangan tambah
// lagi (impor kedua menjadi no-op). Tanggal kosong TIDAK pernah cocok
// (episode tanpa tanggal tidak bisa dibedakan dari tanggalnya saja);
// no_register_lama kosong juga tidak pernah cocok.
function kedudukanSudahAda(klienId, program, tglMulai, noRegisterLama) {
  return !!db.prepare(`SELECT 1 FROM kedudukan_hukum WHERE klien_id IN (?, ?||\'.0\') AND program=? AND ((tgl_mulai IS NOT NULL AND tgl_mulai IS ?) OR (no_register_lama IS NOT NULL AND no_register_lama=?))`).get(sid(klienId), sid(klienId), program, tglMulai || null, noRegisterLama || null);
}
// Buat baris penjamin dari data impor bila belum ada penjamin Aktif bernama
// sama pada klien itu (v1.50: tanpa menulis salinan klien.penjamin_*).
function imporPenjamin(klienId, b, userId) {
  const nama = (b.nama || '').trim();
  if (!nama) return false;
  const ada = db.prepare("SELECT id FROM penjamin WHERE klien_id IN (?, ?||\'.0\') AND status='Aktif' AND LOWER(nama)=LOWER(?)").get(sid(klienId), sid(klienId), nama);
  if (ada) return false;
  const info = db.prepare('INSERT INTO penjamin (klien_id,nama,hubungan,tempat_lahir,tgl_lahir,alamat,no_telp,no_ktp,no_kk,surat_pernyataan_kesanggupan,status,dibuat_oleh,tgl_daftar) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(sid(klienId), nama, b.hubungan || null, b.tempat_lahir || null, b.tgl_lahir || null,
      b.alamat || null, b.no_telp || null, b.no_ktp || null, b.no_kk || null,
      0, 'Aktif', sid(userId) /* v1.51 pernyataan penjamin tidak dibuat baru */, hariIniLocal());
  nonaktifkanPenjaminLain(klienId, info.lastInsertRowid);
  sinkronPenjaminKeKlien(klienId, { nama, hubungan: b.hubungan, no_telp: b.no_telp });
  return true;
}

const IMPORT_CSV_HEADER = 'nama,nik,kategori,jenis_kelamin,tgl_lahir,provinsi,kota,kecamatan,kelurahan,alamat,no_hp,penjamin_nama,penjamin_hubungan,penjamin_hp,tindak_pidana,jenis_program,masa_pengawasan_bulan,total_jam_kerja_sosial,asal,tgl_mulai,tgl_akhir,pk,asesmen_risiko,status,no_registrasi,tempat_lahir,kewarganegaraan,agama,pekerjaan,pendidikan_terakhir,lama_pidana,instansi_penahan,perkara_lain,residivis,riwayat_medis,no_laporan_polisi,no_putusan,tgl_putusan,hasil_putusan,tahap,pasal,no_register_lama,no_register_litmas_lama,no_sk,tgl_sk,vonis,no_eksekusi,tgl_eksekusi,tahap_bimbingan,penjamin_tempat_lahir,penjamin_tgl_lahir,penjamin_alamat,penjamin_no_ktp,penjamin_no_kk,tgl_terima,tgl_daftar,kategori_tindak_pidana,uu,legacy_json';
app.get('/api/import/template', requireAuth, (req, res) => {
  const kecContoh = (INSTANSI.kecamatan[0] || {}).nama || INSTANSI.kota;
  const kelContoh = ((INSTANSI.kecamatan[0] || {}).kelurahan || [])[0] || kecContoh;
  const kecContoh2 = (INSTANSI.kecamatan[2] || INSTANSI.kecamatan[0] || {}).nama || INSTANSI.kota;
  const kelContoh2 = ((INSTANSI.kecamatan[2] || INSTANSI.kecamatan[0] || {}).kelurahan || [])[0] || kecContoh2;
  const contoh = [
    `Budi Santoso (CONTOH),3173010101900001,Dewasa,L,1990-01-01,${INSTANSI.provinsi},${INSTANSI.kota},${kecContoh},${kelContoh},"Jl. Contoh No. 10",081200000001,Siti Aminah,Ibu,081200000002,Pencurian,KERJA_SOSIAL,,120,Rutan ${INSTANSI.kota} (CONTOH),2026-01-05,2026-07-05,fayhsa,Sedang,Pembimbingan,,Jakarta,Indonesia,Islam,Buruh Harian,SMA,,Rutan ${INSTANSI.kota} (CONTOH),0,0,,LP/001/I/2026,,,,PASCA_AJUDIKASI,362,,,,,,,,,,,,,,,,5,KUHP,`,
    `Rina Maharani (CONTOH),3173030308100003,Anak,P,2008-03-03,${INSTANSI.provinsi},${INSTANSI.kota},${kecContoh2},${kelContoh2},"Jl. Contoh No. 30",081200000005,Agus Wijaya,Ayah,081200000006,Penganiayaan,DIVERSI,,,Polres ${INSTANSI.kota} (CONTOH),2026-02-01,2026-08-01,pk_anak,Sedang,Pembimbingan,,Jakarta,Indonesia,Islam,Pelajar,SMP,,Polres ${INSTANSI.kota} (CONTOH),0,0,,LP/002/II/2026,,,,PRA_AJUDIKASI,351,,,,,,,,,,,,,,,,4,KUHP,`,
  ];
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="template-impor-klien.csv"');
  res.send(IMPORT_CSV_HEADER + '\n' + contoh.join('\n') + '\n');
});
const uploadCSV = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = file.originalname.toLowerCase().endsWith('.csv') || file.mimetype === 'text/csv';
    cb(ok ? null : new Error('Hanya file .csv yang diizinkan'), ok);
  }
});
app.post('/api/import/klien', requireAuth, requireRegistrasi(), uploadCSV.single('file'), (req, res) => { // v1.47 impor klien = registrasi massal
  if (!req.file) return res.status(400).json({ error: 'File CSV wajib diunggah (maks 20MB, hanya .csv)' });
  const rows = parseCSV(req.file.buffer.toString('utf8'));
  if (rows.length < 2) return res.status(400).json({ error: 'CSV kosong atau tanpa baris data' });
  const header = rows[0].map(h => h.trim().toLowerCase());
  const colIdx = (name) => header.indexOf(name);
  if (colIdx('nama') < 0 || colIdx('kategori') < 0 || colIdx('jenis_program') < 0)
    return res.status(400).json({ error: 'Header CSV harus memuat minimal kolom nama, kategori, jenis_program. Unduh template di /api/import/template' });
  const val = (r, name) => { const i = colIdx(name); return i < 0 ? '' : (r[i] || '').trim(); };
  // v1.5: ANAK_DI_BAWAH_12 (<12 thn) dan MUTASI (pindah bimbingan) kini dikenal.
  const PROGRAMS = ['PB', 'CB', 'CMB', 'ASIMILASI', 'DIVERSI', 'PENGAWASAN', 'KERJA_SOSIAL', 'ANAK_DI_BAWAH_12', 'MUTASI'];
  const seenNoReg = new Set(db.prepare('SELECT no_registrasi FROM klien').all().map(r => r.no_registrasi));
  const seenNik = new Set(db.prepare('SELECT nik FROM klien WHERE nik IS NOT NULL AND nik <> ?').all('').map(r => r.nik));
  // v1.5 — dedup tanpa NIK (file Excel tidak punya kolom NIK): peta nama+dob.
  const peta = bangunPetaKlien();
  const pkCache = new Map();
  const pkTidakDikenal = new Map(); // nama PK sumber -> jumlah baris
  const resolvePKCached = (v) => {
    if (!v) return null;
    const key = String(v).trim().toLowerCase();
    if (pkCache.has(key)) return pkCache.get(key);
    const id = resolvePK(v);
    pkCache.set(key, id);
    return id;
  };
  const tahun = new Date().getFullYear();
  const klienCols = ['no_registrasi', 'nama', 'nik', 'tgl_lahir', 'jenis_kelamin', 'kategori', 'alamat', 'provinsi_id', 'kota_id', 'kecamatan_id', 'kelurahan_id', 'no_hp', 'penjamin_nama', 'penjamin_hubungan', 'penjamin_hp', 'tindak_pidana_id', 'pasal', 'jenis_program', 'asal', 'tgl_mulai', 'tgl_akhir', 'masa_pengawasan_bulan', 'pk_id', 'status', 'asesmen_risiko', 'catatan',
    'tempat_lahir', 'kewarganegaraan', 'agama', 'pekerjaan', 'pendidikan_terakhir', 'lama_pidana', 'instansi_penahan', 'perkara_lain', 'residivis', 'riwayat_medis', 'no_laporan_polisi', 'no_putusan', 'tgl_putusan', 'hasil_putusan', 'kode_buku', 'no_urut_buku',
    'no_register_lama', 'no_register_litmas_lama', 'no_sk', 'tgl_sk', 'vonis', 'no_eksekusi', 'tgl_eksekusi', 'tahap_bimbingan', 'tgl_terima', 'tgl_daftar', 'legacy_json',
    'kategori_tindak_pidana', 'ref_tindak_pidana_id'];
  let imported = 0, kedudukanDitambahkan = 0, skipped = 0, penjaminDitambahkan = 0, tglLahirDiisi = 0, kategoriTerpetakan = 0;
  const errors = [];
  const perluVerifikasi = []; // baris nama-saja yang ambigu (tanpa tgl lahir)
  // v1.5 — hasil pencocokan ke referensi (dilaporkan; nilai asli tetap disimpan).
  const pencatat = buatPencatatRef();
  const normRef = pencatat.normRef;
  // Tambah kedudukan dari satu baris CSV ke klien yang sudah ada.
  // Mengembalikan 'ditambahkan' | 'sudah_ada'. Baris berstatus Selesai ->
  // kedudukan 'Selesai' TANPA mengaktifkan (program aktif klien tidak berubah).
  const tambahKedudukan = (klienRow, ctx) => {
    const { tahapBaris, jenis_program, tglMulai, tglAkhir, pkId, statusBaris, legacyJson, rowNum, nama, noRegisterLama } = ctx;
    if (kedudukanSudahAda(klienRow.id, jenis_program, tglMulai, noRegisterLama)) return 'sudah_ada';
    const statusKed = statusBaris === 'Selesai' ? 'Selesai' : 'Aktif';
    if (statusKed === 'Aktif') {
      db.prepare("UPDATE kedudukan_hukum SET status='Selesai' WHERE arsip_pada IS NULL AND klien_id IN (?, ?||\'.0\') AND status='Aktif'").run(sid(klienRow.id), sid(klienRow.id));
    }
    db.prepare('INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,tgl_mulai,tgl_akhir,pk_id,status,created_by,legacy_json,no_register_lama) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
      .run(sid(klienRow.id), tahapBaris, jenisLayananDariProgram(jenis_program), jenis_program, tglMulai, tglAkhir, sid(pkId), statusKed, sid(req.user.id), legacyJson, noRegisterLama || null);
    if (statusKed === 'Aktif') {
      aktifkanKedudukan(klienRow, { tahap: tahapBaris, jenis: jenisLayananDariProgram(jenis_program), program: jenis_program }, req.user.id);
    }
    logAkt(klienRow.id, req.user.id, 'Kedudukan ditambahkan (impor CSV)', `${nama} — kedudukan baru ${jenis_program} (${tahapBaris}, ${statusKed}) dari CSV baris ${rowNum}`);
    return 'ditambahkan';
  };
  rows.slice(1).forEach((r, i) => {
    const rowNum = i + 2; // baris 1 = header
    if (r.every(c => !c.trim())) return; // baris kosong dilewati diam-diam
    try {
      const nama = val(r, 'nama');
      const kategori = val(r, 'kategori');
      const jenis_program = (val(r, 'jenis_program') || '').toUpperCase();
      if (!nama) throw new Error('nama wajib diisi');
      if (!['Dewasa', 'Anak'].includes(kategori)) throw new Error('kategori harus Dewasa atau Anak');
      if (!PROGRAMS.includes(jenis_program)) throw new Error('jenis_program tidak dikenal: ' + (jenis_program || '(kosong)'));
      const totalJam = val(r, 'total_jam_kerja_sosial') ? Number(val(r, 'total_jam_kerja_sosial')) : null;
      const masaBulan = val(r, 'masa_pengawasan_bulan') ? Number(val(r, 'masa_pengawasan_bulan')) : null;
      const errKUHP = validasiKUHAP_Baru({ jenis_program, total_jam_kerja_sosial: totalJam, masa_pengawasan_bulan: masaBulan });
      if (errKUHP) throw new Error(errKUHP);
      // v1.3 — dedup per NIK (registrasi berbasis klien): NIK yang sudah ada
      // BUKAN klien baru — baris ini menempel sebagai kedudukan hukum baru
      // pada klien lama (diaktifkan seperti POST kedudukan), dan dihitung
      // sebagai kedudukan_ditambahkan, bukan imported.
      const nikCsv = val(r, 'nik') || null;
      const tahapCsv = (val(r, 'tahap') || '').toUpperCase();
      const tahapBaris = TAHAP_SET.includes(tahapCsv) ? tahapCsv
        : (tahapDariJenis(jenis_program) || (jenis_program === 'DIVERSI' ? 'PRA_AJUDIKASI' : 'PASCA_AJUDIKASI'));
      const statusBaris = val(r, 'status') || 'Registrasi';
      const legacyJson = val(r, 'legacy_json') || null;
      const pkNama = val(r, 'pk');
      const pkId = resolvePKCached(pkNama);
      if (pkNama && !pkId) pkTidakDikenal.set(pkNama, (pkTidakDikenal.get(pkNama) || 0) + 1);
      // v1.5 — resolusi referensi: tindak pidana + pasal + UU (ref pasal),
      // kategori tindak pidana angka 1-6 -> nama, dan normalisasi
      // pendidikan/pekerjaan/asal/hubungan ke referensi master. Nilai asli
      // tetap disimpan bila tidak ada di referensi (dicatat di hasil impor).
      const tpTeks = val(r, 'tindak_pidana');
      const pasalTeks = val(r, 'pasal');
      const uuTeks = val(r, 'uu');
      const tpRes = pencatat.catatTP(tpTeks, pasalTeks, uuTeks);
      const katAngka = val(r, 'kategori_tindak_pidana');
      const katNama = KATEGORI_TP[katAngka] || null;
      if (katNama) kategoriTerpetakan++;
      const pendNorm = normRef(val(r, 'pendidikan_terakhir'), 'pendidikan', 'pendidikan');
      const pekNorm = normRef(val(r, 'pekerjaan'), 'pekerjaan', 'pekerjaan');
      const asalNorm = normRef(val(r, 'asal'), 'upt_aph', 'upt');
      const hubNorm = normRef(val(r, 'penjamin_hubungan'), 'hubungan', 'hubungan');
      const penjaminBaris = {
        nama: val(r, 'penjamin_nama'), hubungan: hubNorm,
        tempat_lahir: val(r, 'penjamin_tempat_lahir') || null,
        tgl_lahir: val(r, 'penjamin_tgl_lahir') || null,
        alamat: val(r, 'penjamin_alamat') || null,
        no_telp: val(r, 'penjamin_hp') || null,
        no_ktp: val(r, 'penjamin_no_ktp') || null,
        no_kk: val(r, 'penjamin_no_kk') || null,
      };
      const ctxKed = { tahapBaris, jenis_program, tglMulai: val(r, 'tgl_mulai') || null, tglAkhir: val(r, 'tgl_akhir') || null, pkId, statusBaris, legacyJson, rowNum, nama, noRegisterLama: val(r, 'no_register_lama') || null };
      if (nikCsv && seenNik.has(nikCsv)) {
        const lama = db.prepare('SELECT * FROM klien WHERE nik=?').get(nikCsv);
        const hasil = tambahKedudukan(lama, ctxKed);
        if (hasil === 'sudah_ada') {
          skipped++;
          errors.push({ row: rowNum, reason: `kedudukan ${jenis_program} mulai ${ctxKed.tglMulai || '-'} sudah ada pada klien ini — dilewati` });
          return;
        }
        if (imporPenjamin(lama.id, penjaminBaris, req.user.id)) penjaminDitambahkan++;
        kedudukanDitambahkan++;
        return;
      }
      // v1.5 — dedup tanpa NIK (file Excel Bapas tidak punya kolom NIK):
      // nama normalisasi + tgl lahir, lalu nama + tempat lahir. Nama saja
      // (tanpa tgl lahir & tempat lahir) yang cocok dengan klien lain TIDAK
      // digabung diam-diam — baris dilewati sebagai perlu verifikasi manual.
      if (!nikCsv) {
        const tglLahirCsv = val(r, 'tgl_lahir') || null;
        const cocok = cocokkanKlien(peta, nama, tglLahirCsv, val(r, 'tempat_lahir') || null, false);
        if (cocok.cara === 'manual') {
          skipped++;
          perluVerifikasi.push({ row: rowNum, nama, reason: 'nama sama dengan klien lain tanpa tanggal lahir/tempat lahir — perlu verifikasi manual' });
          return;
        }
        if (cocok.klien) {
          if (cocok.cara === 'nama_tunggal_isi_dob') {
            db.prepare('UPDATE klien SET tgl_lahir=? WHERE id=?').run(tglLahirCsv, cocok.klien.id);
            peta.isiTglLahir(cocok.klien, tglLahirCsv);
            tglLahirDiisi++;
          }
          const hasil = tambahKedudukan(cocok.klien, ctxKed);
          if (hasil === 'sudah_ada') {
            skipped++;
            errors.push({ row: rowNum, reason: `kedudukan ${jenis_program} mulai ${ctxKed.tglMulai || '-'} sudah ada pada klien ini — dilewati` });
            return;
          }
          if (imporPenjamin(cocok.klien.id, penjaminBaris, req.user.id)) penjaminDitambahkan++;
          kedudukanDitambahkan++;
          return;
        }
      }
      let noReg = val(r, 'no_registrasi');
      if (noReg) {
        if (seenNoReg.has(noReg)) { skipped++; errors.push({ row: rowNum, reason: `no_registrasi ${noReg} sudah ada — dilewati` }); return; }
      } else {
        noReg = `REG-${tahun}-${String(Date.now()).slice(-6)}${String(rowNum).padStart(4, '0')}`;
        while (seenNoReg.has(noReg)) noReg += 'X';
      }
      const jk = (val(r, 'jenis_kelamin') || '').toUpperCase();
      // v1.3 koreksi SE 208/PAS-147: kode Buku Register 3 buku dari kategori + usia.
      const kodeCsv = hitungKodeBuku(kategori, val(r, 'tgl_lahir') || null);
      const values = {
        no_registrasi: noReg, nama, nik: nikCsv, tgl_lahir: val(r, 'tgl_lahir') || null,
        jenis_kelamin: ['L', 'P'].includes(jk) ? jk : null, kategori,
        alamat: val(r, 'alamat') || null,
        provinsi_id: resolveRef('provinsi', val(r, 'provinsi')),
        kota_id: resolveRef('kota', val(r, 'kota')),
        kecamatan_id: resolveRef('kecamatan', val(r, 'kecamatan')),
        kelurahan_id: resolveRef('kelurahan', val(r, 'kelurahan')),
        no_hp: val(r, 'no_hp') || null,
        penjamin_nama: val(r, 'penjamin_nama') || null,
        penjamin_hubungan: hubNorm,
        penjamin_hp: val(r, 'penjamin_hp') || null,
        tindak_pidana_id: tpRes.tindak_pidana_id,
        ref_tindak_pidana_id: tpRes.ref_id,
        kategori_tindak_pidana: katNama,
        pasal: pasalTeks || null, jenis_program, asal: asalNorm,
        tgl_mulai: val(r, 'tgl_mulai') || null, tgl_akhir: val(r, 'tgl_akhir') || null,
        masa_pengawasan_bulan: masaBulan, pk_id: pkId,
        // v1.24 — status tersimpan = cermin kedudukan awal, BUKAN salinan
        // mentah kolom status CSV (kolom itu basi: 'Registrasi' untuk
        // klien yang kedudukannya sudah PASCA-Aktif, dsb.). 'Selesai'
        // hanya bila baris itu sendiri berstatus Selesai.
        status: statusBaris === 'Selesai' ? 'Selesai' : (tahapBaris === 'PRA_AJUDIKASI' || tahapBaris === 'AJUDIKASI' ? 'Litmas' : 'Pembimbingan'),
        asesmen_risiko: val(r, 'asesmen_risiko') || null, catatan: null,
        tempat_lahir: val(r, 'tempat_lahir') || null,
        kewarganegaraan: val(r, 'kewarganegaraan') || null,
        agama: val(r, 'agama') || null,
        pekerjaan: pekNorm,
        pendidikan_terakhir: pendNorm,
        lama_pidana: val(r, 'lama_pidana') || null,
        instansi_penahan: val(r, 'instansi_penahan') || null,
        perkara_lain: toIntBool(val(r, 'perkara_lain')),
        residivis: toIntBool(val(r, 'residivis')),
        riwayat_medis: val(r, 'riwayat_medis') || null,
        no_laporan_polisi: val(r, 'no_laporan_polisi') || null,
        no_putusan: val(r, 'no_putusan') || null,
        tgl_putusan: val(r, 'tgl_putusan') || null,
        hasil_putusan: val(r, 'hasil_putusan') || null,
        kode_buku: kodeCsv.kode_buku, no_urut_buku: kodeCsv.no_urut_buku,
        // v1.5 — kolom legacy migrasi Excel.
        no_register_lama: val(r, 'no_register_lama') || null,
        no_register_litmas_lama: val(r, 'no_register_litmas_lama') || null,
        no_sk: val(r, 'no_sk') || null, tgl_sk: val(r, 'tgl_sk') || null,
        vonis: val(r, 'vonis') || null,
        no_eksekusi: val(r, 'no_eksekusi') || null, tgl_eksekusi: val(r, 'tgl_eksekusi') || null,
        tahap_bimbingan: val(r, 'tahap_bimbingan') || null,
        tgl_terima: val(r, 'tgl_terima') || null, tgl_daftar: val(r, 'tgl_daftar') || null,
        legacy_json: legacyJson,
      };
      const info = db.prepare(`INSERT INTO klien (${klienCols.join(',')},created_by) VALUES (${klienCols.map(() => '?').join(',')},?)`)
        .run(...klienCols.map(c => (c.endsWith('_id') ? sid(values[c] ?? null) : (values[c] ?? null))), sid(req.user.id));
      seenNoReg.add(noReg);
      if (nikCsv) seenNik.add(nikCsv);
      // v1.5 — daftarkan klien baru ke peta dedup agar baris berikutnya
      // dalam file yang sama bisa menempel sebagai kedudukan.
      peta.tambah({ id: info.lastInsertRowid, nama, tgl_lahir: values.tgl_lahir, tempat_lahir: values.tempat_lahir });
      if (imporPenjamin(info.lastInsertRowid, penjaminBaris, req.user.id)) penjaminDitambahkan++;
      if (jenis_program === 'KERJA_SOSIAL' && totalJam) {
        db.prepare('INSERT INTO kerja_sosial (klien_id,mitra_id,total_jam,tgl_mulai) VALUES (?,?,?,?)')
          .run(sid(info.lastInsertRowid), null, totalJam, values.tgl_mulai);
      }
      // v1.3 — klien baru impor juga mendapat kedudukan hukum awal.
      // v1.5: baris historis berstatus Selesai -> kedudukan 'Selesai'
      // (bukan 'Aktif'); detail episode disimpan di legacy_json.
      const statusKedAwal = statusBaris === 'Selesai' ? 'Selesai' : 'Aktif';
      db.prepare('INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,tgl_mulai,tgl_akhir,pk_id,status,created_by,legacy_json,no_register_lama) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
        .run(sid(info.lastInsertRowid), tahapBaris, jenisLayananDariProgram(jenis_program), jenis_program, values.tgl_mulai, values.tgl_akhir, sid(values.pk_id), statusKedAwal, sid(req.user.id), legacyJson, values.no_register_lama);
      logAkt(info.lastInsertRowid, req.user.id, 'Registrasi klien', `${nama} diimpor dari CSV (${jenis_program}, Buku ${kodeCsv.kode_buku} No. ${kodeCsv.no_urut_buku})`);
      imported++;
    } catch (e) {
      skipped++;
      errors.push({ row: rowNum, reason: e.message });
    }
  });
  logAkt(null, req.user.id, 'Impor klien', `Impor CSV: ${imported} berhasil, ${kedudukanDitambahkan} kedudukan ditambahkan, ${skipped} dilewati, ${perluVerifikasi.length} perlu verifikasi manual, ${penjaminDitambahkan} penjamin dibuat`);
  res.json({ ok: true, imported, kedudukan_ditambahkan: kedudukanDitambahkan, skipped, errors,
    pk_tidak_dikenal: [...pkTidakDikenal.entries()].map(([nama, jumlah]) => ({ nama, jumlah })),
    perlu_verifikasi_manual: perluVerifikasi,
    penjamin_ditambahkan: penjaminDitambahkan, tgl_lahir_diisi: tglLahirDiisi,
    kategori_tindak_pidana_terpetakan: kategoriTerpetakan,
    ...pencatat.ringkasan() });
});

// ---------- Impor Litmas (v1.5, migrasi data historis) ----------
// Format: GET /api/import/litmas-template. Per baris: Litmas ditautkan ke
// klien hasil impor file pembimbingan via nama + tgl lahir (cocokkanKlien,
// izinkanNamaTunggal=true). Bila orangnya tidak ada -> klien BARU dibuat
// dari baris Litmas itu (PAS-147/2025: orang yang dimintakan Litmas sudah
// terhitung Klien Bapas). Deadline TIDAK dihitung untuk data historis
// (deadline otomatis 7/3 hari kerja hanya untuk Litmas baru via
// POST /api/litmas); status historis dibawa dari kolom status CSV
// (Selesai untuk Tahun < 2026, Masuk untuk 2026). Litmas yang tertaut ke
// klien lama TIDAK menambah kedudukan (riwayat program sudah dibawa file
// pembimbingan); klien baru mendapat 1 kedudukan awal.
const IMPORT_LITMAS_HEADER = 'no_permintaan,klien_nama,klien_kategori,klien_tgl_lahir,klien_tempat_lahir,klien_jenis_kelamin,klien_alamat,klien_kelurahan,klien_kecamatan,klien_no_hp,klien_agama,klien_pekerjaan,klien_pendidikan,jenis_litmas,tgl_diterima,tgl_permintaan,pemohon,bapas_asal,bapas_tujuan,no_surat_pelimpahan,tgl_surat_pelimpahan,pasal,uu,tindak_pidana,vonis,upt_asal,no_putusan,tgl_putusan,no_eksekusi,tgl_eksekusi,pk,status,tahun,penjamin_nama,penjamin_hubungan,penjamin_tempat_lahir,penjamin_tgl_lahir,penjamin_alamat,penjamin_no_telp,no_register_lapas_rutan,legacy_json';
app.get('/api/import/litmas-template', requireAuth, (req, res) => {
  const kecContoh = (INSTANSI.kecamatan[0] || {}).nama || INSTANSI.kota;
  const kelContoh = ((INSTANSI.kecamatan[0] || {}).kelurahan || [])[0] || kecContoh;
  const contoh = [
    `1/Lit.PB/8/I/2020,Budi Santoso (CONTOH),Dewasa,1990-01-01,${INSTANSI.kota_ttd},L,"Jl. Contoh No. 10",${kelContoh},${kecContoh},081200000001,Islam,Buruh Harian,SMA,PB,2020-01-08,2020-01-02,Rutan ${INSTANSI.kota} (CONTOH),,,,,124,KUHP,Pencurian,5 Tahun,Rutan ${INSTANSI.kota} (CONTOH),LP/001/I/2020,2020-01-02,,,fayhsa,Selesai,2020,Siti Aminah,Ibu,Jakarta,1965-05-05,"Jl. Contoh No. 10",081200000002,BI.440/18-JKT BAR,`,
  ];
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="template-impor-litmas.csv"');
  res.send(IMPORT_LITMAS_HEADER + '\n' + contoh.join('\n') + '\n');
});
app.post('/api/import/litmas', requireAuth, requireRegistrasi(), uploadCSV.single('file'), (req, res) => { // v1.47 impor Litmas = registrasi massal
  if (!req.file) return res.status(400).json({ error: 'File CSV wajib diunggah (maks 20MB, hanya .csv)' });
  const rows = parseCSV(req.file.buffer.toString('utf8'));
  if (rows.length < 2) return res.status(400).json({ error: 'CSV kosong atau tanpa baris data' });
  const header = rows[0].map(h => h.trim().toLowerCase());
  const colIdx = (name) => header.indexOf(name);
  if (colIdx('klien_nama') < 0 || colIdx('jenis_litmas') < 0)
    return res.status(400).json({ error: 'Header CSV harus memuat minimal kolom klien_nama, jenis_litmas. Unduh template di /api/import/litmas-template' });
  const val = (r, name) => { const i = colIdx(name); return i < 0 ? '' : (r[i] || '').trim(); };
  const jenisDikenal = new Set(db.prepare('SELECT kode FROM jenis_litmas').all().map(x => x.kode));
  const seenNoPermintaan = new Set(db.prepare('SELECT no_permintaan FROM litmas WHERE no_permintaan IS NOT NULL').all().map(x => x.no_permintaan));
  let peta = bangunPetaKlien();
  const pkCache = new Map();
  const pkTidakDikenal = new Map();
  const resolvePKCached = (v) => {
    if (!v) return null;
    const key = String(v).trim().toLowerCase();
    if (pkCache.has(key)) return pkCache.get(key);
    const id = resolvePK(v);
    pkCache.set(key, id);
    return id;
  };
  const tahunIni = new Date().getFullYear();
  let imported = 0, klienBaru = 0, tertaut = 0, kedudukanDitambahkan = 0, klienDiperkaya = 0, skipped = 0, penjaminDitambahkan = 0, tglLahirDiisi = 0;
  let jenisDiinfer = 0, kodeLimpah = 0;
  const kodeKonflik = []; // kode register vs kolom Jenis berbeda (kolom Jenis menang)
  const errors = [];
  const perluVerifikasi = [];
  const pencatat = buatPencatatRef();
  const normRef = pencatat.normRef;
  rows.slice(1).forEach((r, i) => {
    const rowNum = i + 2;
    if (r.every(c => !c.trim())) return;
    // v1.42 — satu baris = satu transaksi: nomor standar yang
    // diterbitkan untuk baris tanpa nomor tidak terbakar bila baris
    // gagal/dilewati di tengah jalan.
    try { jalankanTransaksi(() => {
      const klienNama = val(r, 'klien_nama');
      // v1.5 — inferensi jenis dari kode di nomor register lama
      // (ref_jenis_litmas): bila kolom Jenis kosong/tidak dikenal, pakai
      // inferensi; bila kode bertentangan dengan kolom Jenis, kolom Jenis
      // menang + baris dicatat sebagai konflik (bukan dikoreksi diam-diam).
      let kodeLitmas = (val(r, 'jenis_litmas') || '').toUpperCase();
      const infer = inferJenisDariNoRegister(val(r, 'no_permintaan'));
      if (infer && infer.jenis) {
        if (infer.isLimpah) kodeLimpah++;
        if (!kodeLitmas || !jenisDikenal.has(kodeLitmas)) { kodeLitmas = infer.jenis; jenisDiinfer++; }
        else if (infer.jenis !== kodeLitmas) {
          kodeKonflik.push({ row: rowNum, no_permintaan: val(r, 'no_permintaan') || '', segmen: infer.segmen, kode: infer.jenis, kolom: kodeLitmas });
        }
      }
      if (!klienNama) throw new Error('klien_nama wajib diisi');
      if (!kodeLitmas || !jenisDikenal.has(kodeLitmas)) throw new Error('jenis_litmas tidak dikenal: ' + (kodeLitmas || '(kosong)'));
      let noPermintaan = val(r, 'no_permintaan');
      if (noPermintaan && seenNoPermintaan.has(noPermintaan)) { skipped++; errors.push({ row: rowNum, reason: `no_permintaan ${noPermintaan} sudah ada — dilewati` }); return; }
      // v1.42 — baris tanpa nomor: nomor pola standar diterbitkan
      // SETELAH cek ambigu di bawah (baris yang dilewati untuk
      // verifikasi manual tidak membakar urutan).
      const tglLahirCsv = val(r, 'klien_tgl_lahir') || null;
      const cocok = cocokkanKlien(peta, klienNama, tglLahirCsv, val(r, 'klien_tempat_lahir') || null, true);
      if (cocok.cara === 'manual') {
        skipped++;
        perluVerifikasi.push({ row: rowNum, nama: klienNama, no_permintaan: noPermintaan, reason: 'nama sama dengan beberapa klien / tgl lahir kosong di kedua file — perlu verifikasi manual' });
        return;
      }
      if (!noPermintaan) {
        const katNomor = ['Dewasa', 'Anak'].includes(val(r, 'klien_kategori')) ? val(r, 'klien_kategori') : 'Dewasa';
        noPermintaan = terbitkanNomorLitmas(kodeLitmas, katNomor, val(r, 'tgl_permintaan'));
      }
      const pkNama = val(r, 'pk');
      const pkId = resolvePKCached(pkNama);
      if (pkNama && !pkId) pkTidakDikenal.set(pkNama, (pkTidakDikenal.get(pkNama) || 0) + 1);
      // v1.5 — resolusi referensi (sama seperti impor klien): tindak pidana
      // + pasal + UU, dan normalisasi pendidikan/pekerjaan/UPT/hubungan.
      const tpRes = pencatat.catatTP(val(r, 'tindak_pidana'), val(r, 'pasal'), val(r, 'uu'));
      const pekNorm = normRef(val(r, 'klien_pekerjaan'), 'pekerjaan', 'pekerjaan');
      const pendNorm = normRef(val(r, 'klien_pendidikan'), 'pendidikan', 'pendidikan');
      const uptNorm = normRef(val(r, 'upt_asal'), 'upt_aph', 'upt');
      const hubNorm = normRef(val(r, 'penjamin_hubungan'), 'hubungan', 'hubungan');
      const kategori = ['Dewasa', 'Anak'].includes(val(r, 'klien_kategori')) ? val(r, 'klien_kategori') : 'Dewasa';
      const statusLitmas = ['Masuk', 'Diproses', 'Selesai'].includes(val(r, 'status')) ? val(r, 'status') : 'Masuk';
      const tahapLitmas = tahapDariJenis(kodeLitmas) || 'PASCA_AJUDIKASI';
      const legacyJson = val(r, 'legacy_json') || null;
      let klienId;
      if (cocok.klien) {
        klienId = cocok.klien.id;
        tertaut++;
        if (cocok.cara === 'nama_tunggal_isi_dob') {
          db.prepare('UPDATE klien SET tgl_lahir=? WHERE id=?').run(tglLahirCsv, klienId);
          peta.isiTglLahir(cocok.klien, tglLahirCsv);
          tglLahirDiisi++;
        }
        // v1.5 — perkaya klien lama dengan data perkara dari file Litmas,
        // HANYA bila kolomnya masih kosong (tidak menimpa data pembimbingan).
        const lama = db.prepare('SELECT * FROM klien WHERE id=?').get(klienId);
        const isi = {};
        if (!lama.pasal && val(r, 'pasal')) isi.pasal = val(r, 'pasal');
        if (!lama.tindak_pidana_id && tpRes.tindak_pidana_id) isi.tindak_pidana_id = tpRes.tindak_pidana_id;
        if (!lama.ref_tindak_pidana_id && tpRes.ref_id) isi.ref_tindak_pidana_id = tpRes.ref_id;
        if (!lama.vonis && val(r, 'vonis')) isi.vonis = val(r, 'vonis');
        if (!lama.lama_pidana && val(r, 'vonis')) isi.lama_pidana = val(r, 'vonis');
        if (!lama.asal && uptNorm) isi.asal = uptNorm;
        if (!lama.pekerjaan && pekNorm) isi.pekerjaan = pekNorm;
        if (!lama.pendidikan_terakhir && pendNorm) isi.pendidikan_terakhir = pendNorm;
        if (!lama.no_putusan && val(r, 'no_putusan')) isi.no_putusan = val(r, 'no_putusan');
        if (!lama.tgl_putusan && val(r, 'tgl_putusan')) isi.tgl_putusan = val(r, 'tgl_putusan');
        if (!lama.no_eksekusi && val(r, 'no_eksekusi')) isi.no_eksekusi = val(r, 'no_eksekusi');
        if (!lama.tgl_eksekusi && val(r, 'tgl_eksekusi')) isi.tgl_eksekusi = val(r, 'tgl_eksekusi');
        if (Object.keys(isi).length) {
          db.prepare(`UPDATE klien SET ${Object.keys(isi).map(k => k + '=?').join(', ')} WHERE id=?`).run(...Object.values(isi), klienId);
          klienDiperkaya++;
        }
      } else {
        // Klien baru dari baris Litmas (PAS-147/2025).
        const kodeCsv = hitungKodeBuku(kategori, tglLahirCsv);
        const noReg = `REG-${tahunIni}-${String(Date.now()).slice(-6)}${String(rowNum).padStart(4, '0')}`;
        const jk = (val(r, 'klien_jenis_kelamin') || '').toUpperCase();
        const legacyKlien = JSON.stringify({ sumber: 'Database_Litmas__ALL__', no_register_lapas_rutan: val(r, 'no_register_lapas_rutan') || undefined, tahun: val(r, 'tahun') || undefined, no_permintaan: noPermintaan });
        const infoK = db.prepare(`INSERT INTO klien (no_registrasi,nama,nik,tgl_lahir,jenis_kelamin,kategori,alamat,provinsi_id,kota_id,kecamatan_id,kelurahan_id,no_hp,tindak_pidana_id,ref_tindak_pidana_id,pasal,jenis_program,asal,tgl_mulai,pk_id,status,tempat_lahir,agama,pekerjaan,pendidikan_terakhir,lama_pidana,no_putusan,tgl_putusan,vonis,no_eksekusi,tgl_eksekusi,no_register_litmas_lama,kode_buku,no_urut_buku,legacy_json,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
          .run(noReg, klienNama, null, tglLahirCsv, ['L', 'P'].includes(jk) ? jk : null, kategori,
            val(r, 'klien_alamat') || null, sid(resolveRef('provinsi', INSTANSI.provinsi)), sid(resolveRef('kota', INSTANSI.kota)),
            sid(resolveRef('kecamatan', val(r, 'klien_kecamatan'))), sid(resolveRef('kelurahan', val(r, 'klien_kelurahan'))),
            val(r, 'klien_no_hp') || null, sid(tpRes.tindak_pidana_id), sid(tpRes.ref_id),
            val(r, 'pasal') || null, kodeLitmas, uptNorm,
            val(r, 'tgl_diterima') || null, sid(pkId),
            statusLitmas === 'Selesai' ? 'Selesai' : (tahapLitmas === 'PRA_AJUDIKASI' || tahapLitmas === 'AJUDIKASI' ? 'Litmas' : 'Pembimbingan'),
            val(r, 'klien_tempat_lahir') || null, val(r, 'klien_agama') || null,
            pekNorm, pendNorm,
            val(r, 'vonis') || null, val(r, 'no_putusan') || null, val(r, 'tgl_putusan') || null,
            val(r, 'vonis') || null, val(r, 'no_eksekusi') || null, val(r, 'tgl_eksekusi') || null,
            noPermintaan, kodeCsv.kode_buku, kodeCsv.no_urut_buku, legacyKlien, sid(req.user.id));
        klienId = infoK.lastInsertRowid;
        peta.tambah({ id: klienId, nama: klienNama, tgl_lahir: tglLahirCsv, tempat_lahir: val(r, 'klien_tempat_lahir') || null });
        // Kedudukan awal untuk klien baru (hanya klien baru — klien lama
        // riwayat programnya sudah dibawa file pembimbingan).
        const statusKed = statusLitmas === 'Selesai' ? 'Selesai' : 'Aktif';
        db.prepare('INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,tgl_mulai,pk_id,status,created_by,legacy_json,no_register_lama) VALUES (?,?,?,?,?,?,?,?,?,?)')
          .run(sid(klienId), tahapLitmas, jenisLayananDariProgram(kodeLitmas), kodeLitmas, val(r, 'tgl_diterima') || null, sid(pkId), statusKed, sid(req.user.id), JSON.stringify({ sumber: 'Database_Litmas__ALL__', no_permintaan: noPermintaan }), null);
        kedudukanDitambahkan++;
        klienBaru++;
        logAkt(klienId, req.user.id, 'Registrasi klien (dari Litmas)', `${klienNama} dibuat dari impor Litmas (${kodeLitmas}, Buku ${kodeCsv.kode_buku} No. ${kodeCsv.no_urut_buku})`);
      }
      // Penjamin (bila ada) — baris penjamin dibuat otomatis seperti v1.4.
      const penjaminBaris = {
        nama: val(r, 'penjamin_nama'), hubungan: hubNorm,
        tempat_lahir: val(r, 'penjamin_tempat_lahir') || null,
        tgl_lahir: val(r, 'penjamin_tgl_lahir') || null,
        alamat: val(r, 'penjamin_alamat') || null,
        no_telp: val(r, 'penjamin_no_telp') || null,
      };
      if (imporPenjamin(klienId, penjaminBaris, req.user.id)) penjaminDitambahkan++;
      // Litmas historis: deadline TIDAK dihitung (NULL); status dari CSV.
      const tempatTglPenjamin = [val(r, 'penjamin_tempat_lahir'), val(r, 'penjamin_tgl_lahir')].filter(Boolean).join(', ') || null;
      db.prepare('INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,deadline,pk_id,status,jenis_litmas,tgl_diterima,bapas_asal,bapas_tujuan,penjamin_nama,penjamin_hubungan,penjamin_alamat,penjamin_tempat_tgl_lahir,penjamin_telp,legacy_json,pasal,tindak_pidana_id,ref_tindak_pidana_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
        .run(sid(klienId), noPermintaan, val(r, 'pemohon') || null, val(r, 'tgl_permintaan') || null, null, sid(pkId), statusLitmas, kodeLitmas,
          val(r, 'tgl_diterima') || null, val(r, 'bapas_asal') || null, val(r, 'bapas_tujuan') || null,
          val(r, 'penjamin_nama') || null, hubNorm, val(r, 'penjamin_alamat') || null,
          tempatTglPenjamin, val(r, 'penjamin_no_telp') || null, legacyJson,
          val(r, 'pasal') || null, sid(tpRes.tindak_pidana_id), sid(tpRes.ref_id));
      seenNoPermintaan.add(noPermintaan);
      logAkt(klienId, req.user.id, 'Litmas diimpor', `Litmas ${noPermintaan} (${kodeLitmas}, ${statusLitmas}) dari CSV baris ${rowNum}`);
      imported++;
    }); } catch (e) {
      skipped++;
      errors.push({ row: rowNum, reason: e.message });
      // Baris batal (rollback): peta klien dibangun ulang supaya tidak
      // menunjuk klien yang tidak jadi tersimpan.
      peta = bangunPetaKlien();
    }
  });
  logAkt(null, req.user.id, 'Impor Litmas', `Impor CSV: ${imported} Litmas, ${klienBaru} klien baru, ${tertaut} tertaut, ${skipped} dilewati`);
  res.json({ ok: true, imported, klien_baru: klienBaru, tertaut, kedudukan_ditambahkan: kedudukanDitambahkan, klien_diperkaya: klienDiperkaya, skipped, errors,
    pk_tidak_dikenal: [...pkTidakDikenal.entries()].map(([nama, jumlah]) => ({ nama, jumlah })),
    perlu_verifikasi_manual: perluVerifikasi,
    penjamin_ditambahkan: penjaminDitambahkan, tgl_lahir_diisi: tglLahirDiisi,
    jenis_diinfer_dari_kode_register: jenisDiinfer,
    kode_register_limpah: kodeLimpah,
    kode_register_vs_jenis_kolom: kodeKonflik,
    ...pencatat.ringkasan() });
});

// ---------- Impor Sidang TPP (v1.5, migrasi data historis) ----------
// Format: GET /api/import/sidang-tpp-template. Satu baris = satu usulan
// dalam satu sidang. Sidang dikelompokkan dari (tgl_sidang, tpp_ke, tahun)
// dengan no_sidang TPP-YYYY-MM-DD-KE; sidang historis dibuat berstatus
// 'Selesai'. Penautan: No Register Litmas -> Litmas hasil impor file
// Litmas (no_permintaan); fallback No Register Klien lama; fallback
// nama + tgl lahir; bila tetap tidak ketemu -> klien BARU dari baris ini
// (litmas_tidak_ditemukan=1). Aturan sidang manual TIDAK diberlakukan di
// sini: Litmas tidak harus berstatus Selesai, satu Litmas BOLEH muncul di
// beberapa sidang historis (mis. PB 2024 lalu Pencabutan 2026), dan status
// klien yang tertaut TIDAK diubah (sidang historis tidak menimpa status
// berjalan dari file pembimbingan). Residivis: di-set bila klien belum
// ber-flag; bila konflik dengan flag yang sudah ada, dilaporkan, tidak
// ditimpa diam-diam. Link Google Drive draft Litmas hanya disimpan sebagai
// tautan (file tidak diunduh).
const IMPORT_SIDANG_TPP_HEADER = 'tgl_sidang,tpp_ke,tahun,no_sidang,no_register_litmas,jenis_usulan,is_limpah,klien_nama,klien_kategori,klien_tgl_lahir,klien_tempat_lahir,klien_jenis_kelamin,klien_alamat,klien_kelurahan,klien_kecamatan,klien_no_hp,klien_agama,klien_pekerjaan,klien_pendidikan,pidana,lama_pidana,rri_kategori,ispn_nilai,faktor_kriminogenik,latar_belakang,kelengkapan,residivis,rekomendasi,deskripsi_usulan,draft_litmas_url,anev_pk,pencatat_email,asal_permohonan,kategori_tindak_pidana,pk,penjamin_nama,penjamin_hubungan,penjamin_tempat_lahir,penjamin_tgl_lahir,penjamin_alamat,penjamin_no_telp,legacy_json';
const JENIS_USULAN_TPP = new Set(['PB', 'CB', 'CMB', 'DIVERSI', 'SIDANG', 'PERAWATAN_LPAS', 'PENCABUTAN', 'MUTASI', 'PEMBINAAN_AWAL', 'PERUBAHAN_PIDANA', 'IZIN', 'ASIMILASI', 'SAKSI_KORBAN', 'ANAK_DI_BAWAH_12', 'ASESMEN', 'GRASI', 'CMK', 'PENDAMPINGAN', 'ANTAR_BAPAS', 'ASIMILASI_NON_PIHAK3', 'PENGAWASAN', 'KERJA_SOSIAL']);
app.get('/api/import/sidang-tpp-template', requireAuth, (req, res) => {
  const kecContoh = (INSTANSI.kecamatan[0] || {}).nama || INSTANSI.kota;
  const kelContoh = ((INSTANSI.kecamatan[0] || {}).kelurahan || [])[0] || kecContoh;
  const contoh = [
    `2024-01-05,1,2024,TPP-2024-01-05-1,1/Lit.PB/8/I/2020,PB,0,Budi Santoso (CONTOH),Dewasa,1990-01-01,${INSTANSI.kota_ttd},L,"Jl. Contoh No. 10",${kelContoh},${kecContoh},081200000001,Islam,Buruh Harian,SMA,5 Tahun,5 Tahun,Rendah,Minimum,,Latar belakang contoh,Lengkap,0,Disetujui,Disetujui memenuhi syarat PB,,Anev Contoh,pencatat@contoh.id,Rutan ${INSTANSI.kota} (CONTOH),"Ketertiban / Harta Benda (pencurian, pemerasan, pengancaman, pembakaran)",fayhsa,Siti Aminah,Ibu,Jakarta,1965-05-05,"Jl. Contoh No. 10",081200000002,`,
  ];
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="template-impor-sidang-tpp.csv"');
  res.send(IMPORT_SIDANG_TPP_HEADER + '\n' + contoh.join('\n') + '\n');
});
app.post('/api/import/sidang-tpp', requireAuth, requireRolesAtauFungsi(['KEPALA', 'KASI', 'KASUBSI_BIMKEMAS', 'ADMIN_TU'], ['OPERATOR_TPP']), uploadCSV.single('file'), (req, res) => { // v1.47 impor keputusan sidang hanya pejabat/Operator TPP/Admin TU
  if (!req.file) return res.status(400).json({ error: 'File CSV wajib diunggah (maks 20MB, hanya .csv)' });
  const rows = parseCSV(req.file.buffer.toString('utf8'));
  if (rows.length < 2) return res.status(400).json({ error: 'CSV kosong atau tanpa baris data' });
  const header = rows[0].map(h => h.trim().toLowerCase());
  const colIdx = (name) => header.indexOf(name);
  if (colIdx('tgl_sidang') < 0 || colIdx('jenis_usulan') < 0)
    return res.status(400).json({ error: 'Header CSV harus memuat minimal kolom tgl_sidang, jenis_usulan. Unduh template di /api/import/sidang-tpp-template' });
  const val = (r, name) => { const i = colIdx(name); return i < 0 ? '' : (r[i] || '').trim(); };
  const normNo = (s) => String(s || '').replace(/\s+/g, '').toLowerCase();
  // Peta penautan (dibangun sekali di awal agar impor 3.387 baris cepat).
  const litmasByNo = new Map();
  for (const l of db.prepare('SELECT id, klien_id, no_permintaan FROM litmas WHERE no_permintaan IS NOT NULL AND arsip_pada IS NULL').all()) { // v1.34
    const k = normNo(l.no_permintaan);
    if (k && !litmasByNo.has(k)) litmasByNo.set(k, l);
  }
  const klienByNoReg = new Map();
  for (const k of db.prepare('SELECT id, no_register_lama, no_register_litmas_lama FROM klien WHERE arsip_pada IS NULL').all()) { // v1.34
    for (const n of [k.no_register_lama, k.no_register_litmas_lama]) {
      const key = normNo(n);
      if (key && !klienByNoReg.has(key)) klienByNoReg.set(key, k);
    }
  }
  const peta = bangunPetaKlien();
  const sidangByNo = new Map(db.prepare('SELECT id, no_sidang FROM sidang_tpp').all().map(s => [s.no_sidang, s.id]));
  const skAda = new Set(db.prepare('SELECT sidang_id, litmas_id, klien_id, jenis_usulan FROM sidang_klien').all()
    .map(sk => `${sk.sidang_id}|${sk.litmas_id || ''}|${sk.klien_id}|${sk.jenis_usulan}`));
  const pkCache = new Map();
  const pkTidakDikenal = new Map();
  const resolvePKCached = (v) => {
    if (!v) return null;
    const key = String(v).trim().toLowerCase();
    if (pkCache.has(key)) return pkCache.get(key);
    const id = resolvePK(v);
    pkCache.set(key, id);
    return id;
  };
  const tahunIni = new Date().getFullYear();
  const pencatat = buatPencatatRef();
  const normRef = pencatat.normRef;
  let imported = 0, sidangBaru = 0, sidangDipakai = 0, tertautLitmas = 0, fallbackNoReg = 0, fallbackNama = 0, klienBaru = 0, skipped = 0, penjaminDitambahkan = 0, tglLahirDiisi = 0, residivisDiset = 0;
  const errors = [];
  const perluVerifikasi = [];
  const kodeKonflik = [];
  const konflikResidivis = [];
  rows.slice(1).forEach((r, i) => {
    const rowNum = i + 2;
    if (r.every(c => !c.trim())) return;
    try {
      const tglSidang = val(r, 'tgl_sidang');
      const jenisUsulan = (val(r, 'jenis_usulan') || '').toUpperCase();
      if (!tglSidang) throw new Error('tgl_sidang wajib diisi');
      if (!JENIS_USULAN_TPP.has(jenisUsulan)) throw new Error('jenis_usulan tidak dikenal: ' + (jenisUsulan || '(kosong)'));
      const tppKe = val(r, 'tpp_ke');
      const tahun = val(r, 'tahun') || tglSidang.slice(0, 4);
      const noSidang = val(r, 'no_sidang') || `TPP-${tglSidang}-${tppKe || '0'}`;
      const noRegLitmas = val(r, 'no_register_litmas');
      const isLimpah = ['1', 'true', 'ya'].includes((val(r, 'is_limpah') || '').toLowerCase()) ? 1 : 0;
      // Inferensi silang kode register vs Jenis Usulan (kolom Jenis menang).
      const infer = inferJenisDariNoRegister(noRegLitmas);
      if (infer && infer.jenis && infer.jenis !== jenisUsulan) {
        kodeKonflik.push({ row: rowNum, no_register: noRegLitmas, segmen: infer.segmen, kode: infer.jenis, kolom: jenisUsulan });
      }
      // Sidang (grup tgl + KE): pakai yang sudah ada, atau buat baru.
      let sidangId = sidangByNo.get(noSidang);
      if (sidangId) sidangDipakai++;
      else {
        const infoS = db.prepare("INSERT INTO sidang_tpp (no_sidang,tanggal,tempat,status,created_by) VALUES (?,?,?,'Selesai',?)")
          .run(noSidang, tglSidang, INSTANSI.nama, sid(req.user.id));
        sidangId = infoS.lastInsertRowid;
        sidangByNo.set(noSidang, sidangId);
        sidangBaru++;
      }
      const pkNama = val(r, 'pk');
      const pkId = resolvePKCached(pkNama);
      if (pkNama && !pkId) pkTidakDikenal.set(pkNama, (pkTidakDikenal.get(pkNama) || 0) + 1);
      const keputusan = ['Disetujui', 'Ditolak', 'Ditunda', 'Perlu Perbaikan'].includes(val(r, 'rekomendasi')) ? val(r, 'rekomendasi') : 'Diajukan';
      const asalNorm = normRef(val(r, 'asal_permohonan'), 'upt_aph', 'upt');
      const pekNorm = normRef(val(r, 'klien_pekerjaan'), 'pekerjaan', 'pekerjaan');
      const pendNorm = normRef(val(r, 'klien_pendidikan'), 'pendidikan', 'pendidikan');
      const hubNorm = normRef(val(r, 'penjamin_hubungan'), 'hubungan', 'hubungan');
      // ---- Penautan ----
      let klienId = null, litmasId = null, litmasTidakDitemukan = 0, cara = '';
      const lit = normNo(noRegLitmas) ? litmasByNo.get(normNo(noRegLitmas)) : null;
      if (lit) {
        klienId = lit.klien_id; litmasId = lit.id; cara = 'litmas'; tertautLitmas++;
      } else {
        litmasTidakDitemukan = 1;
        const kNoReg = normNo(noRegLitmas) ? klienByNoReg.get(normNo(noRegLitmas)) : null;
        if (kNoReg) { klienId = kNoReg.id; cara = 'no_register_klien'; fallbackNoReg++; }
        else {
          const nama = val(r, 'klien_nama');
          const tglLahirCsv = val(r, 'klien_tgl_lahir') || null;
          const cocok = cocokkanKlien(peta, nama, tglLahirCsv, val(r, 'klien_tempat_lahir') || null, true);
          if (cocok.cara === 'manual') {
            skipped++;
            perluVerifikasi.push({ row: rowNum, nama, no_register: noRegLitmas, reason: 'nama sama dengan beberapa klien / tgl lahir kosong di kedua file — perlu verifikasi manual' });
            return;
          }
          if (cocok.klien) {
            klienId = cocok.klien.id; cara = 'nama_' + cocok.cara; fallbackNama++;
            if (cocok.cara === 'nama_tunggal_isi_dob') {
              db.prepare('UPDATE klien SET tgl_lahir=? WHERE id=?').run(tglLahirCsv, klienId);
              peta.isiTglLahir(cocok.klien, tglLahirCsv);
              tglLahirDiisi++;
            }
          } else if (nama) {
            // Klien baru dari baris TPP (Litmas tidak ditemukan).
            const kategori = ['Dewasa', 'Anak'].includes(val(r, 'klien_kategori')) ? val(r, 'klien_kategori') : 'Dewasa';
            const kodeCsv = hitungKodeBuku(kategori, tglLahirCsv);
            const noReg = `REG-${tahunIni}-${String(Date.now()).slice(-6)}${String(rowNum).padStart(4, '0')}`;
            const jk = (val(r, 'klien_jenis_kelamin') || '').toUpperCase();
            const legacyKlien = JSON.stringify({ sumber: 'Database_SIDANG_TPP_-_KompilasiSidangTPP', no_sidang: noSidang, no_register_litmas_lama: noRegLitmas || undefined, tahun: tahun || undefined });
            const infoK = db.prepare(`INSERT INTO klien (no_registrasi,nama,nik,tgl_lahir,jenis_kelamin,kategori,alamat,kecamatan_id,kelurahan_id,no_hp,jenis_program,asal,tgl_mulai,pk_id,status,tempat_lahir,agama,pekerjaan,pendidikan_terakhir,lama_pidana,vonis,no_register_litmas_lama,kode_buku,no_urut_buku,legacy_json,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
              .run(noReg, nama, null, tglLahirCsv, ['L', 'P'].includes(jk) ? jk : null, kategori,
                val(r, 'klien_alamat') || null,
                sid(resolveRef('kecamatan', val(r, 'klien_kecamatan'))), sid(resolveRef('kelurahan', val(r, 'klien_kelurahan'))),
                val(r, 'klien_no_hp') || null, jenisUsulan, asalNorm, tglSidang, sid(pkId), 'Selesai',
                val(r, 'klien_tempat_lahir') || null, val(r, 'klien_agama') || null,
                pekNorm, pendNorm, val(r, 'lama_pidana') || null, val(r, 'pidana') || null,
                noRegLitmas || null, kodeCsv.kode_buku, kodeCsv.no_urut_buku, legacyKlien, sid(req.user.id));
            klienId = infoK.lastInsertRowid;
            peta.tambah({ id: klienId, nama, tgl_lahir: tglLahirCsv, tempat_lahir: val(r, 'klien_tempat_lahir') || null });
            const tahapTpp = tahapDariJenis(jenisUsulan) || 'PASCA_AJUDIKASI';
            db.prepare('INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,tgl_mulai,pk_id,status,created_by,legacy_json) VALUES (?,?,?,?,?,?,?,?,?)')
              .run(sid(klienId), tahapTpp, jenisLayananDariProgram(jenisUsulan), jenisUsulan, tglSidang, sid(pkId), 'Selesai', sid(req.user.id), JSON.stringify({ sumber: 'Database_SIDANG_TPP_-_KompilasiSidangTPP', no_sidang: noSidang }));
            klienBaru++;
            cara = 'klien_baru';
            logAkt(klienId, req.user.id, 'Registrasi klien (dari Sidang TPP)', `${nama} dibuat dari impor Sidang TPP (${jenisUsulan}, sidang ${noSidang}; Litmas tidak ditemukan)`);
          } else {
            skipped++;
            perluVerifikasi.push({ row: rowNum, nama: '', no_register: noRegLitmas, reason: 'nama kosong dan nomor register Litmas tidak ditemukan di file Litmas/klien' });
            return;
          }
        }
      }
      // Residivis: set bila klien belum ber-flag; konflik dilaporkan saja.
      const residivisCsv = val(r, 'residivis');
      if (residivisCsv === '0' || residivisCsv === '1') {
        const kRow = db.prepare('SELECT residivis FROM klien WHERE id=?').get(klienId);
        if (kRow && kRow.residivis === null) {
          db.prepare('UPDATE klien SET residivis=? WHERE id=?').run(Number(residivisCsv), klienId);
          residivisDiset++;
        } else if (kRow && kRow.residivis !== Number(residivisCsv)) {
          konflikResidivis.push({ row: rowNum, klien_id: klienId, no_register: noRegLitmas, nilai_klien: kRow.residivis, nilai_tpp: Number(residivisCsv) });
        }
      }
      // Penjamin (bila ada).
      const penjaminBaris = {
        nama: val(r, 'penjamin_nama'), hubungan: hubNorm,
        tempat_lahir: val(r, 'penjamin_tempat_lahir') || null,
        tgl_lahir: val(r, 'penjamin_tgl_lahir') || null,
        alamat: val(r, 'penjamin_alamat') || null,
        no_telp: val(r, 'penjamin_no_telp') || null,
      };
      if (imporPenjamin(klienId, penjaminBaris, req.user.id)) penjaminDitambahkan++;
      // Dedup usulan dalam sidang yang sama (idempotensi re-impor).
      const kunciSk = `${sidangId}|${litmasId || ''}|${klienId}|${jenisUsulan}`;
      if (skAda.has(kunciSk)) {
        skipped++;
        errors.push({ row: rowNum, reason: `usulan ${jenisUsulan} untuk klien ini sudah ada di sidang ${noSidang} — dilewati` });
        return;
      }
      db.prepare(`INSERT INTO sidang_klien (sidang_id,litmas_id,klien_id,keputusan,catatan_keputusan,jenis_usulan,is_limpah,rri_kategori,ispn_nilai,faktor_kriminogenik,latar_belakang,kelengkapan,draft_litmas_url,pencatat_email,anev_pk,no_register_litmas_lama,litmas_tidak_ditemukan,kategori_tindak_pidana,asal_permohonan,legacy_json) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
        .run(sid(sidangId), sid(litmasId), sid(klienId), keputusan, val(r, 'deskripsi_usulan') || null,
          jenisUsulan, isLimpah, val(r, 'rri_kategori') || null, val(r, 'ispn_nilai') || null,
          val(r, 'faktor_kriminogenik') || null, val(r, 'latar_belakang') || null,
          val(r, 'kelengkapan') || null, val(r, 'draft_litmas_url') || null,
          val(r, 'pencatat_email') || null, val(r, 'anev_pk') || null,
          noRegLitmas || null, litmasTidakDitemukan,
          val(r, 'kategori_tindak_pidana') || null, asalNorm, val(r, 'legacy_json') || null);
      skAda.add(kunciSk);
      logAkt(klienId, req.user.id, 'Sidang TPP diimpor', `Usulan ${jenisUsulan} (${keputusan}) sidang ${noSidang} dari CSV baris ${rowNum} — penautan: ${cara}`);
      imported++;
    } catch (e) {
      skipped++;
      errors.push({ row: rowNum, reason: e.message });
    }
  });
  logAkt(null, req.user.id, 'Impor Sidang TPP', `Impor CSV: ${imported} usulan, ${sidangBaru} sidang baru, ${tertautLitmas} tertaut Litmas, ${fallbackNoReg} fallback no register, ${fallbackNama} fallback nama, ${klienBaru} klien baru, ${skipped} dilewati`);
  res.json({ ok: true, imported, sidang_baru: sidangBaru, sidang_dipakai: sidangDipakai,
    tertaut_litmas: tertautLitmas, fallback_no_register_klien: fallbackNoReg, fallback_nama: fallbackNama,
    klien_baru: klienBaru, skipped, errors,
    pk_tidak_dikenal: [...pkTidakDikenal.entries()].map(([nama, jumlah]) => ({ nama, jumlah })),
    perlu_verifikasi_manual: perluVerifikasi,
    penjamin_ditambahkan: penjaminDitambahkan, tgl_lahir_diisi: tglLahirDiisi,
    residivis_diset: residivisDiset, konflik_residivis: konflikResidivis,
    kode_register_vs_jenis_kolom: kodeKonflik,
    ...pencatat.ringkasan() });
});

// ============ v1.9 — Data Perlu Perbaikan ============
// 519 baris manual dari impor v1.5 yang dipisah konverter karena tidak
// bisa diputuskan mesin (nama sama tanpa tgl lahir, nama kosong, no
// register tidak ditemukan). Barisnya tinggal di tabel perbaikan_data
// (diisi SQL monalisa-data-perbaikan.sql); staff membenahi datanya di
// aplikasi lalu "Terapkan" — baru saat itulah data ditulis ke tabel
// klien/litmas/sidang_klien. Baris yang sudah DIPERBAIKI/DITOLAK adalah
// riwayat (tidak bisa diedit/diterapkan lagi).
// Matriks modul 'perbaikan' (v1.7): lihat = semua peran; ubah (edit +
// tolak) = staf kecuali PK; buat (terapkan) = Kepala/Kasi/Kasubsi
// Registrasi/Admin TU. PK hanya melihat (tidak bisa menyelesaikan).
const PERBAIKAN_LIHAT_ROLES = ['KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'PK', 'ADMIN_TU'];
const PERBAIKAN_UBAH_ROLES = ['KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'ADMIN_TU'];
const PERBAIKAN_TERAPKAN_ROLES = ['KASUBSI_REGISTRASI', 'ADMIN_TU']; // v1.47 menerapkan perbaikan data hanya Registrasi/Admin TU
// v1.26 — scope Data Perlu Perbaikan untuk PK (rancangan-v126.md §2).
// PK hanya melihat baris yang menjadi bagiannya: (a) data_json.pk sama
// dengan nama user login, ATAU (b) nama baris sama dengan nama klien
// dalam caseload PK, ATAU (c) no_register baris sama dengan
// no_register_lama/no_registrasi klien dalam caseload PK. Perbandingan
// nama/nomor toleran huruf besar-kecil + spasi ujung (LOWER+TRIM).
// Caseload = klienScope: k.pk_id = String(user.id) — SATU definisi
// dengan daftar klien/dashboard (bukan idMatchSQL; lihat rancangan §5).
// Peran lain melihat semua baris (where '1=1').
function perbaikanScopeWhere(user, alias = 'p') {
  if (user.peran !== 'PK') return { where: '1=1', params: [] };
  const a = alias;
  const where = `(
    LOWER(TRIM(json_extract(${a}.data_json,'$.pk'))) = LOWER(TRIM(?))
    OR EXISTS (SELECT 1 FROM klien k WHERE k.pk_id = ? AND TRIM(${a}.nama)<>'' AND LOWER(TRIM(k.nama)) = LOWER(TRIM(${a}.nama)))
    OR (TRIM(COALESCE(${a}.no_register,''))<>'' AND EXISTS (SELECT 1 FROM klien k WHERE k.pk_id = ? AND (LOWER(TRIM(k.no_register_lama)) = LOWER(TRIM(${a}.no_register)) OR LOWER(TRIM(k.no_registrasi)) = LOWER(TRIM(${a}.no_register)))))
  )`;
  return { where, params: [user.nama, String(user.id), String(user.id)] };
}

// ---------- v1.45 — Kategori Data Perlu Perbaikan turunan ----------
// Keputusan Fayhsa 13 Des 2026 malam: daftar perbaikan per kategori
// masuk menu Data Perlu Perbaikan supaya bisa dicicil petugas sesuai
// caseload. Kategori ini TURUNAN dari data yang sudah ada (tanpa tabel
// antrean manual baru): baris muncul selama datanya kosong dan hilang
// sendiri begitu dilengkapi lewat jalur existing (Profil 360 / ubah
// data / Tetapkan PK / detail Litmas) — tidak ada jalur edit bebas baru
// dan tidak ada status antrean yang harus ditutup manual.
// Definisi (satu klien = satu baris per kategori, kecuali PK kosong
// yang memuat baris klien DAN baris Litmas):
// - PK_KOSONG: klien tanpa PK + Litmas tanpa PK (klien/Litmas terarsip
//   dikecualikan). Baris klien tanpa PK hanya terlihat peran non-PK
//   (manajer/Admin TU) karena scope PK adalah caseload-nya; baris
//   Litmas tanpa PK yang kliennya caseload seorang PK terlihat PK itu.
// - EKSPIRASI_KOSONG: klien jalur pembimbingan/reintegrasi
//   (klienJalurPembimbinganSQL v1.28: pernah dibimbing atau Litmas
//   PB/CB/CMB/Asimilasi/Diversi) yang tanggal ekspirasi di Litmas
//   mana pun kosong DAN tanggal akhir kedudukan mana pun kosong DAN
//   tanggal akhir klien kosong — tanggal akhir masa pidana/
//   pembimbingannya sama sekali belum diketahui. Klien Litmas saja
//   non-reintegrasi tidak masuk (ekspirasi tidak menentukan
//   klasifikasinya).
// - PENJAMIN_KOSONG: klien yang seharusnya berpenjamin — jalur
//   pembimbingan/reintegrasi atau pendampingan saja
//   (klienBelumAktifJalurSQL v1.28/v1.29) — tanpa penjamin Aktif.
//   Klien Litmas saja non-reintegrasi tidak masuk.
// - KECAMATAN_KOSONG: semua klien tanpa kecamatan (wilayah kerja
//   menentukan petugas kunjungan untuk semua layanan).
// - TGL_LAHIR_KOSONG: semua klien tanpa tanggal lahir (identitas
//   dasar semua layanan; menentukan kategori Anak/Dewasa).
// Scope mengikuti pola Data Perlu Perbaikan existing (v1.26): PK hanya
// caseload-nya (k.pk_id = akun login), peran lain semua. Klien/Litmas
// terarsip (v1.34) tidak pernah masuk daftar.
const PERBAIKAN_KATEGORI_V145 = [
  { kode: 'PK_KOSONG', label: 'PK kosong', keterangan: 'Klien dan Litmas yang belum mempunyai PK penanggung jawab.' },
  { kode: 'EKSPIRASI_KOSONG', label: 'Ekspirasi / tanggal akhir kosong', keterangan: 'Klien jalur pembimbingan/reintegrasi yang tanggal ekspirasi dan tanggal akhirnya belum diketahui.' },
  { kode: 'PENJAMIN_KOSONG', label: 'Penjamin kosong', keterangan: 'Klien jalur pembimbingan/reintegrasi atau pendampingan yang belum mempunyai penjamin aktif.' },
  { kode: 'KECAMATAN_KOSONG', label: 'Kecamatan kosong', keterangan: 'Klien yang kecamatannya belum terisi.' },
  { kode: 'TGL_LAHIR_KOSONG', label: 'Tanggal lahir kosong', keterangan: 'Klien yang tanggal lahirnya belum terisi.' },
];
function perbaikanKategoriScopeWhere(user) {
  if (user.peran !== 'PK') return { where: '1=1', params: [] };
  return { where: 'k.pk_id = ?', params: [String(user.id)] };
}
const kosongSQL = (kolom) => `(${kolom} IS NULL OR TRIM(${kolom})='')`;
// Predikat kategori pada alias klien k (tanpa scope/arsip — ditambah
// pemanggil). PK_KOSONG di sini hanya bagian kliennya; bagian Litmas
// ditangani perbaikanKategoriQuery sebagai UNION.
function perbaikanKategoriWhere(kode) {
  switch (kode) {
    case 'PK_KOSONG': return kosongSQL('k.pk_id');
    case 'EKSPIRASI_KOSONG': return `(${klienJalurPembimbinganSQL('k')}
      AND NOT EXISTS (SELECT 1 FROM litmas l WHERE l.klien_id IN (CAST(k.id AS TEXT), CAST(k.id AS TEXT)||'.0')
        AND l.arsip_pada IS NULL AND json_extract(l.legacy_json,'$.tgl_ekspirasi') IS NOT NULL
        AND TRIM(json_extract(l.legacy_json,'$.tgl_ekspirasi'))<>'')
      AND NOT EXISTS (SELECT 1 FROM kedudukan_hukum kh WHERE kh.klien_id IN (CAST(k.id AS TEXT), CAST(k.id AS TEXT)||'.0')
        AND kh.arsip_pada IS NULL AND kh.tgl_akhir IS NOT NULL AND TRIM(kh.tgl_akhir)<>'')
      AND ${kosongSQL('k.tgl_akhir')})`;
    case 'PENJAMIN_KOSONG': return `(${klienBelumAktifJalurSQL('k')}
      AND NOT EXISTS (SELECT 1 FROM penjamin pj WHERE pj.klien_id IN (CAST(k.id AS TEXT), CAST(k.id AS TEXT)||'.0')
        AND pj.arsip_pada IS NULL AND pj.status='Aktif'))`;
    case 'KECAMATAN_KOSONG': return kosongSQL('k.kecamatan_id');
    case 'TGL_LAHIR_KOSONG': return kosongSQL('k.tgl_lahir');
    default: return null;
  }
}
const PERBAIKAN_KATEGORI_ALASAN = {
  PK_KOSONG: `'Belum mempunyai PK'`,
  EKSPIRASI_KOSONG: `'Tanggal ekspirasi dan tanggal akhir belum terisi'`,
  PENJAMIN_KOSONG: `'Belum ada penjamin aktif'`,
  KECAMATAN_KOSONG: `(CASE WHEN k.kelurahan_id IS NOT NULL AND TRIM(k.kelurahan_id)<>'' THEN 'Kecamatan belum terisi (kelurahan sudah terisi)' ELSE 'Kecamatan belum terisi' END)`,
  TGL_LAHIR_KOSONG: `'Tanggal lahir belum terisi'`,
};
// Query baris satu kategori (belum pagination). Mengembalikan
// { sql, params } dengan kolom seragam untuk semua kategori.
function perbaikanKategoriQuery(user, kode, q) {
  const sc = perbaikanKategoriScopeWhere(user);
  const cari = q ? ` AND (k.nama LIKE ? OR k.no_registrasi LIKE ? OR k.no_register_lama LIKE ?)` : '';
  const cariParams = q ? [`%${q}%`, `%${q}%`, `%${q}%`] : [];
  const kolomKlien = `k.id AS klien_id, NULL AS litmas_id, 'KLIEN' AS entitas, k.nama,
    k.no_registrasi, k.no_register_lama, k.kategori, k.jenis_program, k.pk_id,
    u.nama AS pk_nama, NULL AS no_permintaan, NULL AS jenis_litmas, NULL AS litmas_status,
    ${PERBAIKAN_KATEGORI_ALASAN[kode]} AS alasan`;
  const dariKlien = `FROM klien k LEFT JOIN users u ON u.id=k.pk_id
    WHERE k.arsip_pada IS NULL AND ${perbaikanKategoriWhere(kode)} AND ${sc.where}${cari}`;
  if (kode !== 'PK_KOSONG') {
    return { sql: `SELECT ${kolomKlien} ${dariKlien}`, params: [...sc.params, ...cariParams] };
  }
  const cariLitmas = q ? ` AND (k.nama LIKE ? OR k.no_registrasi LIKE ? OR k.no_register_lama LIKE ? OR l.no_permintaan LIKE ?)` : '';
  const cariLitmasParams = q ? [`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`] : [];
  const sql = `SELECT ${kolomKlien} ${dariKlien}
    UNION ALL
    SELECT k.id AS klien_id, l.id AS litmas_id, 'LITMAS' AS entitas, k.nama,
      k.no_registrasi, k.no_register_lama, k.kategori, k.jenis_program, k.pk_id,
      u.nama AS pk_nama, l.no_permintaan, l.jenis_litmas, l.status AS litmas_status,
      'Litmas belum mempunyai PK' AS alasan
    FROM litmas l JOIN klien k ON k.id=l.klien_id LEFT JOIN users u ON u.id=k.pk_id
    WHERE l.arsip_pada IS NULL AND k.arsip_pada IS NULL AND ${kosongSQL('l.pk_id')} AND ${sc.where}${cariLitmas}`;
  return { sql, params: [...sc.params, ...cariParams, ...sc.params, ...cariLitmasParams] };
}
function perbaikanKategoriHitung(user, kode) {
  const { sql, params } = perbaikanKategoriQuery(user, kode, '');
  return db.prepare(`SELECT COUNT(*) c FROM (${sql})`).get(...params).c;
}
function perbaikanKategoriRingkasan(user) {
  return PERBAIKAN_KATEGORI_V145.map((kat) => {
    const hasil = { ...kat, jumlah: perbaikanKategoriHitung(user, kat.kode) };
    if (kat.kode === 'PK_KOSONG') {
      const sc = perbaikanKategoriScopeWhere(user);
      hasil.rincian = {
        klien: db.prepare(`SELECT COUNT(*) c FROM klien k WHERE k.arsip_pada IS NULL AND ${kosongSQL('k.pk_id')} AND ${sc.where}`).get(...sc.params).c,
        litmas: db.prepare(`SELECT COUNT(*) c FROM litmas l JOIN klien k ON k.id=l.klien_id WHERE l.arsip_pada IS NULL AND k.arsip_pada IS NULL AND ${kosongSQL('l.pk_id')} AND ${sc.where}`).get(...sc.params).c,
      };
    }
    return hasil;
  });
}
const PERBAIKAN_PROGRAMS = ['PB', 'CB', 'CMB', 'ASIMILASI', 'DIVERSI', 'PENGAWASAN', 'KERJA_SOSIAL', 'ANAK_DI_BAWAH_12', 'MUTASI'];
const normNoReg = (s) => String(s || '').replace(/\s+/g, '').toLowerCase();
function perbaikanGet(id) {
  return db.prepare(`SELECT p.*, u.nama AS diperbaiki_nama FROM perbaikan_data p LEFT JOIN users u ON u.id=p.diperbaiki_oleh WHERE p.id=?`).get(id);
}
function perbaikanParse(row) {
  if (!row) return null;
  let data = {}, hasil = null;
  try { data = JSON.parse(row.data_json || '{}'); } catch (e) { data = {}; }
  try { hasil = row.hasil_json ? JSON.parse(row.hasil_json) : null; } catch (e) { hasil = null; }
  const { data_json, hasil_json, ...rest } = row;
  return { ...rest, data, hasil };
}
// Kolom klien yang dipakai impor v1.5 — dipakai ulang saat "Terapkan"
// membuat klien baru dari baris perbaikan (nilai dibangun dari data_json).
const PERBAIKAN_KLIEN_COLS = ['no_registrasi', 'nama', 'nik', 'tgl_lahir', 'jenis_kelamin', 'kategori', 'alamat', 'provinsi_id', 'kota_id', 'kecamatan_id', 'kelurahan_id', 'no_hp', 'penjamin_nama', 'penjamin_hubungan', 'penjamin_hp', 'tindak_pidana_id', 'pasal', 'jenis_program', 'asal', 'tgl_mulai', 'tgl_akhir', 'masa_pengawasan_bulan', 'pk_id', 'status', 'asesmen_risiko', 'catatan',
  'tempat_lahir', 'kewarganegaraan', 'agama', 'pekerjaan', 'pendidikan_terakhir', 'lama_pidana', 'instansi_penahan', 'perkara_lain', 'residivis', 'riwayat_medis', 'no_laporan_polisi', 'no_putusan', 'tgl_putusan', 'hasil_putusan', 'kode_buku', 'no_urut_buku',
  'no_register_lama', 'no_register_litmas_lama', 'no_sk', 'tgl_sk', 'vonis', 'no_eksekusi', 'tgl_eksekusi', 'tahap_bimbingan', 'tgl_terima', 'tgl_daftar', 'legacy_json',
  'kategori_tindak_pidana', 'ref_tindak_pidana_id'];
function perbaikanSisipKlien(values, userId) {
  const info = db.prepare(`INSERT INTO klien (${PERBAIKAN_KLIEN_COLS.join(',')},created_by) VALUES (${PERBAIKAN_KLIEN_COLS.map(() => '?').join(',')},?)`)
    .run(...PERBAIKAN_KLIEN_COLS.map(c => (c.endsWith('_id') ? sid(values[c] ?? null) : (values[c] ?? null))), sid(userId));
  return info.lastInsertRowid;
}
function perbaikanTambahKedudukan(klienId, ctx, userId) {
  const { tahap, program, tglMulai, tglAkhir, pkId, statusBaris, legacyJson, noRegisterLama } = ctx;
  if (kedudukanSudahAda(klienId, program, tglMulai, noRegisterLama)) throw new Error(`Kedudukan ${program} mulai ${tglMulai || '-'} sudah ada pada klien ini`);
  const statusKed = statusBaris === 'Selesai' ? 'Selesai' : 'Aktif';
  if (statusKed === 'Aktif') db.prepare("UPDATE kedudukan_hukum SET status='Selesai' WHERE arsip_pada IS NULL AND klien_id IN (?, ?||\'.0\') AND status='Aktif'").run(sid(klienId), sid(klienId));
  const info = db.prepare('INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,tgl_mulai,tgl_akhir,pk_id,status,created_by,legacy_json,no_register_lama) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
    .run(sid(klienId), tahap, jenisLayananDariProgram(program), program, tglMulai, tglAkhir, sid(pkId), statusKed, sid(userId), legacyJson, noRegisterLama || null);
  if (statusKed === 'Aktif') {
    const kRow = db.prepare('SELECT * FROM klien WHERE id=?').get(klienId);
    aktifkanKedudukan(kRow, { tahap, jenis: jenisLayananDariProgram(program), program }, userId);
  }
  return info.lastInsertRowid;
}
function perbaikanPenjamin(klienId, d, normRef, userId) {
  const b = {
    nama: d.penjamin_nama, hubungan: normRef(d.penjamin_hubungan, 'hubungan', 'hubungan'),
    tempat_lahir: d.penjamin_tempat_lahir || null, tgl_lahir: d.penjamin_tgl_lahir || null,
    alamat: d.penjamin_alamat || null, no_telp: d.penjamin_hp || d.penjamin_no_telp || null,
    no_ktp: d.penjamin_no_ktp || null, no_kk: d.penjamin_no_kk || null,
  };
  return imporPenjamin(klienId, b, userId);
}
// KEDUDUKAN (v1.38 butir 1): petugas sudah memeriksa riwayat dan
// menentukan tanggal akhir yang benar (field tgl_akhir, bawaan
// tanggal tahap akhir) — kedudukan ditutup dengan tanggal itu.
// Tanggal masa depan berarti pembimbingan memang masih berjalan:
// kedudukan tetap Aktif dengan tgl_akhir terisi, bukan ditutup.
function perbaikanTerapkanKedudukan(d, body, req, perbaikanId) {
  const klienId = Number(d.klien_id), kedudukanId = Number(d.kedudukan_id);
  const tglAkhir = String(d.tgl_akhir || d.tgl_tahap_akhir || '').slice(0, 10);
  if (!klienId || !kedudukanId) throw new Error('Baris perbaikan kedudukan tidak menunjuk klien/kedudukan');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tglAkhir) || isNaN(new Date(tglAkhir + 'T00:00:00Z'))
    || new Date(tglAkhir + 'T00:00:00Z').toISOString().slice(0, 10) !== tglAkhir) {
    throw new Error('Tanggal akhir kedudukan tidak valid');
  }
  const ked = db.prepare(`SELECT * FROM kedudukan_hukum WHERE id=?
    AND klien_id IN (CAST(? AS TEXT), CAST(? AS TEXT)||'.0')`).get(kedudukanId, String(klienId), String(klienId));
  if (!ked) throw new Error('Kedudukan tidak ditemukan untuk klien ini');
  if (ked.arsip_pada) throw new Error('Kedudukan ini terarsip — pulihkan dulu dari menu Arsip');
  const statusBaru = tglAkhir < hariIniLocal() ? 'Selesai' : 'Aktif';
  db.prepare('UPDATE kedudukan_hukum SET tgl_akhir=?, status=? WHERE id=?').run(tglAkhir, statusBaru, ked.id);
  logAkt(klienId, req.user.id, 'Perbaikan kedudukan diterapkan',
    `Kedudukan ${ked.program} ditutup/ditetapkan berakhir ${tglAkhir} dari Data Perlu Perbaikan #${perbaikanId} (tahap akhir selesai ambigu)`);
  return { klien_id: klienId, kedudukan_id: ked.id, tgl_akhir: tglAkhir, status_kedudukan: statusBaru };
}
// KLIEN: tambah kedudukan ke klien yang dipilih, atau buat klien baru.
function perbaikanTerapkanKlien(d, body, req, perbaikanId) {
  const nama = (d.nama || '').trim();
  const kategori = (d.kategori || '').trim();
  const program = (d.jenis_program || '').toUpperCase();
  if (!nama) throw new Error('Nama klien kosong — lengkapi dulu sebelum diterapkan');
  if (!['Dewasa', 'Anak'].includes(kategori)) throw new Error('Kategori harus Dewasa atau Anak — lengkapi dulu');
  if (!PERBAIKAN_PROGRAMS.includes(program)) throw new Error('Jenis program tidak dikenal: ' + (program || '(kosong)') + ' — lengkapi dulu');
  const errKUHP = validasiKUHAP_Baru({ jenis_program: program, total_jam_kerja_sosial: d.total_jam_kerja_sosial ? Number(d.total_jam_kerja_sosial) : null, masa_pengawasan_bulan: d.masa_pengawasan_bulan ? Number(d.masa_pengawasan_bulan) : null });
  if (errKUHP) throw new Error(errKUHP);
  const pencatat = buatPencatatRef();
  const normRef = pencatat.normRef;
  const tpRes = pencatat.catatTP(d.tindak_pidana, d.pasal, d.uu);
  const katNama = KATEGORI_TP[d.kategori_tindak_pidana] || null;
  const tahapBaris = (String(d.tahap || '').toUpperCase() && TAHAP_SET.includes(String(d.tahap).toUpperCase())) ? String(d.tahap).toUpperCase()
    : (tahapDariJenis(program) || (program === 'DIVERSI' ? 'PRA_AJUDIKASI' : 'PASCA_AJUDIKASI'));
  const statusBaris = d.status || 'Registrasi';
  const legacyJson = typeof d.legacy_json === 'string' ? d.legacy_json : JSON.stringify(d.legacy_json || {});
  const pkId = resolvePK(d.pk);
  const ctxKed = { tahap: tahapBaris, program, tglMulai: d.tgl_mulai || null, tglAkhir: d.tgl_akhir || null, pkId, statusBaris, legacyJson, noRegisterLama: d.no_register_lama || null };
  if (body.klien_id) {
    const klien = getKlienFor(req.user, Number(body.klien_id));
    if (!klien) throw new Error('Klien yang dipilih tidak ditemukan');
    if (klien === 'forbidden') throw new Error('Klien yang dipilih bukan seksi Anda');
    const kedId = perbaikanTambahKedudukan(klien.id, ctxKed, req.user.id);
    perbaikanPenjamin(klien.id, d, normRef, req.user.id);
    logAkt(klien.id, req.user.id, 'Data Perlu Perbaikan diterapkan', `Baris perbaikan #${perbaikanId} (${nama}) ditambahkan sebagai kedudukan ${program} pada klien ${klien.nama}`);
    return { klien_id: klien.id, kedudukan_id: kedId, klien_baru: false };
  }
  let noReg = (d.no_registrasi || '').trim();
  if (noReg && db.prepare('SELECT 1 FROM klien WHERE no_registrasi=?').get(noReg)) noReg = '';
  // v1.42 — Terapkan perbaikan adalah jalur petugas: klien baru tanpa
  // nomor (atau nomornya bentrok) memakai nomor register resmi
  // NNNN/KODE/BULAN_ROMAWI/TAHUN v1.36, bukan REG- lagi. Nomor bawaan
  // yang belum dipakai tetap dihormati. Tanggal nomor dari tgl_daftar
  // yang valid, selain itu hari penerapan. Di dalam transaksi
  // penerapan (anti-bakar urutan).
  if (!noReg) noReg = terbitkanNomorRegisterResmi({
    kategori, tglLahir: d.tgl_lahir || null, jenisProgram: program,
    tglRegistrasi: tglISOValid(d.tgl_daftar) || hariIniLocal(),
  });
  const jk = (d.jenis_kelamin || '').toUpperCase();
  const kodeBuku = hitungKodeBuku(kategori, d.tgl_lahir || null);
  const values = {
    no_registrasi: noReg, nama, nik: (d.nik || '').trim() || null, tgl_lahir: d.tgl_lahir || null,
    jenis_kelamin: ['L', 'P'].includes(jk) ? jk : null, kategori,
    alamat: d.alamat || null,
    provinsi_id: resolveRef('provinsi', d.provinsi), kota_id: resolveRef('kota', d.kota),
    kecamatan_id: resolveRef('kecamatan', d.kecamatan), kelurahan_id: resolveRef('kelurahan', d.kelurahan),
    no_hp: d.no_hp || null, penjamin_nama: d.penjamin_nama || null,
    penjamin_hubungan: normRef(d.penjamin_hubungan, 'hubungan', 'hubungan'), penjamin_hp: d.penjamin_hp || null,
    tindak_pidana_id: tpRes.tindak_pidana_id, ref_tindak_pidana_id: tpRes.ref_id,
    kategori_tindak_pidana: katNama, pasal: d.pasal || null, jenis_program: program,
    asal: normRef(d.asal, 'upt_aph', 'upt'),
    tgl_mulai: d.tgl_mulai || null, tgl_akhir: d.tgl_akhir || null,
    masa_pengawasan_bulan: d.masa_pengawasan_bulan ? Number(d.masa_pengawasan_bulan) : null,
    pk_id: pkId,
    // v1.24 — status tersimpan = cermin kedudukan awal (seperti impor CSV),
    // bukan salinan mentah status baris perbaikan.
    status: statusBaris === 'Selesai' ? 'Selesai' : (tahapBaris === 'PRA_AJUDIKASI' || tahapBaris === 'AJUDIKASI' ? 'Litmas' : 'Pembimbingan'),
    asesmen_risiko: d.asesmen_risiko || null, catatan: null,
    tempat_lahir: d.tempat_lahir || null, kewarganegaraan: d.kewarganegaraan || null,
    agama: d.agama || null, pekerjaan: normRef(d.pekerjaan, 'pekerjaan', 'pekerjaan'),
    pendidikan_terakhir: normRef(d.pendidikan_terakhir, 'pendidikan', 'pendidikan'),
    lama_pidana: d.lama_pidana || null, instansi_penahan: d.instansi_penahan || null,
    perkara_lain: toIntBool(d.perkara_lain), residivis: toIntBool(d.residivis),
    riwayat_medis: d.riwayat_medis || null, no_laporan_polisi: d.no_laporan_polisi || null,
    no_putusan: d.no_putusan || null, tgl_putusan: d.tgl_putusan || null, hasil_putusan: d.hasil_putusan || null,
    kode_buku: kodeBuku.kode_buku, no_urut_buku: kodeBuku.no_urut_buku,
    no_register_lama: d.no_register_lama || null, no_register_litmas_lama: d.no_register_litmas_lama || null,
    no_sk: d.no_sk || null, tgl_sk: d.tgl_sk || null, vonis: d.vonis || null,
    no_eksekusi: d.no_eksekusi || null, tgl_eksekusi: d.tgl_eksekusi || null,
    tahap_bimbingan: d.tahap_bimbingan || null, tgl_terima: d.tgl_terima || null, tgl_daftar: d.tgl_daftar || null,
    legacy_json: legacyJson,
  };
  const klienId = perbaikanSisipKlien(values, req.user.id);
  perbaikanPenjamin(klienId, d, normRef, req.user.id);
  if (program === 'KERJA_SOSIAL' && d.total_jam_kerja_sosial) {
    db.prepare('INSERT INTO kerja_sosial (klien_id,mitra_id,total_jam,tgl_mulai) VALUES (?,?,?,?)')
      .run(sid(klienId), null, Number(d.total_jam_kerja_sosial), values.tgl_mulai);
  }
  const statusKedAwal = statusBaris === 'Selesai' ? 'Selesai' : 'Aktif';
  db.prepare('INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,tgl_mulai,tgl_akhir,pk_id,status,created_by,legacy_json,no_register_lama) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
    .run(sid(klienId), tahapBaris, jenisLayananDariProgram(program), program, values.tgl_mulai, values.tgl_akhir, sid(values.pk_id), statusKedAwal, sid(req.user.id), legacyJson, values.no_register_lama);
  logAkt(klienId, req.user.id, 'Data Perlu Perbaikan diterapkan', `Baris perbaikan #${perbaikanId} (${nama}) dibuat menjadi klien baru ${noReg} (${program})`);
  return { klien_id: klienId, klien_baru: true, no_registrasi: noReg };
}
// LITMAS: tautkan ke klien yang dipilih / cocok otomatis / buat klien baru
// dari data baris, lalu buat Litmas. Deadline TIDAK dihitung untuk data
// historis (konsisten dengan impor v1.5); status dibawa dari baris.
function perbaikanTerapkanLitmas(d, body, req, perbaikanId) {
  const nama = (d.klien_nama || '').trim();
  const kodeLitmas = (d.jenis_litmas || '').toUpperCase();
  if (!nama) throw new Error('Nama klien kosong — lengkapi dulu sebelum diterapkan');
  const jenisAda = db.prepare('SELECT 1 FROM jenis_litmas WHERE kode=?').get(kodeLitmas);
  if (!jenisAda) throw new Error('Jenis Litmas tidak dikenal: ' + (kodeLitmas || '(kosong)') + ' — lengkapi dulu');
  const pencatat = buatPencatatRef();
  const normRef = pencatat.normRef;
  const tpRes = pencatat.catatTP(d.tindak_pidana, d.pasal, d.uu);
  const hubNorm = normRef(d.penjamin_hubungan, 'hubungan', 'hubungan');
  const kategori = ['Dewasa', 'Anak'].includes(d.klien_kategori) ? d.klien_kategori : 'Dewasa';
  const statusLitmas = ['Masuk', 'Diproses', 'Selesai'].includes(d.status) ? d.status : 'Masuk';
  const tahapLitmas = tahapDariJenis(kodeLitmas) || 'PASCA_AJUDIKASI';
  const legacyJson = typeof d.legacy_json === 'string' ? d.legacy_json : JSON.stringify(d.legacy_json || {});
  const pkId = resolvePK(d.pk);
  const peta = bangunPetaKlien();
  let klienId;
  if (body.klien_id) {
    const klien = getKlienFor(req.user, Number(body.klien_id));
    if (!klien) throw new Error('Klien yang dipilih tidak ditemukan');
    if (klien === 'forbidden') throw new Error('Klien yang dipilih bukan seksi Anda');
    klienId = klien.id;
  } else {
    const cocok = cocokkanKlien(peta, nama, d.klien_tgl_lahir || null, d.klien_tempat_lahir || null, true);
    if (cocok.cara === 'manual') throw new Error(`Nama '${nama}' masih ambigu (cocok dengan beberapa klien) — pilih klien pemiliknya secara manual`);
    if (cocok.klien) {
      klienId = cocok.klien.id;
      if (cocok.cara === 'nama_tunggal_isi_dob') db.prepare('UPDATE klien SET tgl_lahir=? WHERE id=?').run(d.klien_tgl_lahir, klienId);
    } else {
      // Klien baru dari baris Litmas (PAS-147/2025) — sama seperti impor v1.5.
      const kodeBuku = hitungKodeBuku(kategori, d.klien_tgl_lahir || null);
      // v1.42 — klien baru dari Terapkan perbaikan memakai nomor
      // register resmi v1.36 (tanggal dari tgl_diterima/tgl_permintaan
      // yang valid, selain itu hari penerapan).
      const noReg = terbitkanNomorRegisterResmi({
        kategori, tglLahir: d.klien_tgl_lahir || null, jenisProgram: kodeLitmas,
        tglRegistrasi: tglISOValid(d.tgl_diterima) || tglISOValid(d.tgl_permintaan) || hariIniLocal(),
      });
      const jk = (d.klien_jenis_kelamin || '').toUpperCase();
      const legacyKlien = JSON.stringify({ sumber: 'Database_Litmas__ALL__', no_register_lapas_rutan: d.no_register_lapas_rutan || undefined, tahun: d.tahun || undefined, no_permintaan: d.no_permintaan || undefined });
      const values = {
        no_registrasi: noReg, nama, nik: null, tgl_lahir: d.klien_tgl_lahir || null,
        jenis_kelamin: ['L', 'P'].includes(jk) ? jk : null, kategori,
        alamat: d.klien_alamat || null,
        provinsi_id: sid(resolveRef('provinsi', INSTANSI.provinsi)), kota_id: sid(resolveRef('kota', INSTANSI.kota)),
        kecamatan_id: resolveRef('kecamatan', d.klien_kecamatan), kelurahan_id: resolveRef('kelurahan', d.klien_kelurahan),
        no_hp: d.klien_no_hp || null, penjamin_nama: d.penjamin_nama || null,
        penjamin_hubungan: hubNorm, penjamin_hp: d.penjamin_no_telp || null,
        tindak_pidana_id: tpRes.tindak_pidana_id, ref_tindak_pidana_id: tpRes.ref_id,
        pasal: d.pasal || null, jenis_program: kodeLitmas,
        asal: normRef(d.upt_asal, 'upt_aph', 'upt'),
        tgl_mulai: d.tgl_diterima || null, tgl_akhir: null, masa_pengawasan_bulan: null,
        pk_id: pkId, status: statusLitmas === 'Selesai' ? 'Selesai' : (tahapLitmas === 'PRA_AJUDIKASI' || tahapLitmas === 'AJUDIKASI' ? 'Litmas' : 'Pembimbingan'),
        asesmen_risiko: null, catatan: null,
        tempat_lahir: d.klien_tempat_lahir || null, kewarganegaraan: null,
        agama: d.klien_agama || null, pekerjaan: normRef(d.klien_pekerjaan, 'pekerjaan', 'pekerjaan'),
        pendidikan_terakhir: normRef(d.klien_pendidikan, 'pendidikan', 'pendidikan'),
        lama_pidana: d.vonis || null, instansi_penahan: null,
        perkara_lain: null, residivis: null, riwayat_medis: null,
        no_laporan_polisi: null, no_putusan: d.no_putusan || null, tgl_putusan: d.tgl_putusan || null,
        hasil_putusan: null, kode_buku: kodeBuku.kode_buku, no_urut_buku: kodeBuku.no_urut_buku,
        no_register_lama: null, no_register_litmas_lama: d.no_permintaan || null,
        no_sk: null, tgl_sk: null, vonis: d.vonis || null,
        no_eksekusi: d.no_eksekusi || null, tgl_eksekusi: d.tgl_eksekusi || null,
        tahap_bimbingan: null, tgl_terima: null, tgl_daftar: null, legacy_json: legacyKlien,
        kategori_tindak_pidana: null,
      };
      klienId = perbaikanSisipKlien(values, req.user.id);
      const statusKed = statusLitmas === 'Selesai' ? 'Selesai' : 'Aktif';
      db.prepare('INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,tgl_mulai,pk_id,status,created_by,legacy_json,no_register_lama) VALUES (?,?,?,?,?,?,?,?,?,?)')
        .run(sid(klienId), tahapLitmas, jenisLayananDariProgram(kodeLitmas), kodeLitmas, d.tgl_diterima || null, sid(pkId), statusKed, sid(req.user.id), JSON.stringify({ sumber: 'Database_Litmas__ALL__', no_permintaan: d.no_permintaan || undefined }), null);
      logAkt(klienId, req.user.id, 'Registrasi klien (dari perbaikan Litmas)', `${nama} dibuat dari baris perbaikan #${perbaikanId} (${kodeLitmas})`);
    }
  }
  // Perkaya klien (hanya kolom yang masih kosong — seperti impor v1.5).
  // Untuk klien yang baru dibuat di atas ini no-op (field sudah diisi
  // dari data yang sama), jadi dijalankan apa adanya untuk kedua jalur.
  {
    const lama = db.prepare('SELECT * FROM klien WHERE id=?').get(klienId);
    const isi = {};
    if (!lama.pasal && d.pasal) isi.pasal = d.pasal;
    if (!lama.tindak_pidana_id && tpRes.tindak_pidana_id) isi.tindak_pidana_id = tpRes.tindak_pidana_id;
    if (!lama.ref_tindak_pidana_id && tpRes.ref_id) isi.ref_tindak_pidana_id = tpRes.ref_id;
    if (!lama.vonis && d.vonis) isi.vonis = d.vonis;
    if (!lama.lama_pidana && d.vonis) isi.lama_pidana = d.vonis;
    if (!lama.asal && normRef(d.upt_asal, 'upt_aph', 'upt')) isi.asal = normRef(d.upt_asal, 'upt_aph', 'upt');
    if (!lama.pekerjaan && normRef(d.klien_pekerjaan, 'pekerjaan', 'pekerjaan')) isi.pekerjaan = normRef(d.klien_pekerjaan, 'pekerjaan', 'pekerjaan');
    if (!lama.pendidikan_terakhir && normRef(d.klien_pendidikan, 'pendidikan', 'pendidikan')) isi.pendidikan_terakhir = normRef(d.klien_pendidikan, 'pendidikan', 'pendidikan');
    if (!lama.no_putusan && d.no_putusan) isi.no_putusan = d.no_putusan;
    if (!lama.tgl_putusan && d.tgl_putusan) isi.tgl_putusan = d.tgl_putusan;
    if (!lama.no_eksekusi && d.no_eksekusi) isi.no_eksekusi = d.no_eksekusi;
    if (!lama.tgl_eksekusi && d.tgl_eksekusi) isi.tgl_eksekusi = d.tgl_eksekusi;
    if (Object.keys(isi).length) db.prepare(`UPDATE klien SET ${Object.keys(isi).map(k => k + '=?').join(', ')} WHERE id=?`).run(...Object.values(isi), klienId);
  }
  perbaikanPenjamin(klienId, { ...d, penjamin_hp: d.penjamin_no_telp }, normRef, req.user.id);
  let noPermintaan = (d.no_permintaan || '').trim();
  if (noPermintaan && db.prepare('SELECT 1 FROM litmas WHERE no_permintaan=?').get(noPermintaan)) throw new Error(`No register Litmas ${noPermintaan} sudah ada di data Litmas — ubah dulu nomornya atau pilih Litmas yang sudah ada`);
  if (!noPermintaan) {
    // v1.42 — nomor pola standar; kategori dari klien pemiliknya.
    const katKlien = (db.prepare('SELECT kategori FROM klien WHERE id=?').get(klienId) || {}).kategori || kategori;
    noPermintaan = terbitkanNomorLitmas(kodeLitmas, katKlien, d.tgl_permintaan);
  }
  const tempatTglPenjamin = [d.penjamin_tempat_lahir, d.penjamin_tgl_lahir].filter(Boolean).join(', ') || null;
  const info = db.prepare('INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,deadline,pk_id,status,jenis_litmas,tgl_diterima,bapas_asal,bapas_tujuan,penjamin_nama,penjamin_hubungan,penjamin_alamat,penjamin_tempat_tgl_lahir,penjamin_telp,legacy_json,pasal,tindak_pidana_id,ref_tindak_pidana_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(sid(klienId), noPermintaan, d.pemohon || null, d.tgl_permintaan || null, null, sid(pkId), statusLitmas, kodeLitmas,
      d.tgl_diterima || null, d.bapas_asal || null, d.bapas_tujuan || null,
      d.penjamin_nama || null, hubNorm, d.penjamin_alamat || null,
      tempatTglPenjamin, d.penjamin_no_telp || null, legacyJson,
      d.pasal || null, sid(tpRes.tindak_pidana_id), sid(tpRes.ref_id));
  logAkt(klienId, req.user.id, 'Data Perlu Perbaikan diterapkan', `Baris perbaikan #${perbaikanId} (${nama}) dibuat menjadi Litmas ${noPermintaan} (${kodeLitmas})`);
  return { klien_id: klienId, litmas_id: info.lastInsertRowid, no_permintaan: noPermintaan };
}
// SIDANG_TPP: tautkan ke Litmas yang dipilih / dicari via no register,
// atau buat usulan dengan litmas_tidak_ditemukan=1 (seperti impor v1.5).
// Sidang historis dibuat berstatus 'Selesai'.
function perbaikanTerapkanSidang(d, body, req, perbaikanId) {
  const tglSidang = (d.tgl_sidang || '').trim();
  const jenisUsulan = (d.jenis_usulan || '').toUpperCase();
  if (!tglSidang) throw new Error('Tanggal sidang kosong — lengkapi dulu sebelum diterapkan');
  if (!JENIS_USULAN_TPP.has(jenisUsulan)) throw new Error('Jenis usulan tidak dikenal: ' + (jenisUsulan || '(kosong)') + ' — lengkapi dulu');
  const noRegLitmas = (d.no_register_litmas || '').trim();
  const isLimpah = ['1', 'true', 'ya'].includes(String(d.is_limpah || '').toLowerCase()) ? 1 : 0;
  const pencatat = buatPencatatRef();
  const normRef = pencatat.normRef;
  const hubNorm = normRef(d.penjamin_hubungan, 'hubungan', 'hubungan');
  const pkId = resolvePK(d.pk);
  let klienId = null, litmasId = null, litmasTidakDitemukan = 0;
  if (body.litmas_id) {
    const lit = db.prepare('SELECT * FROM litmas WHERE id=?').get(Number(body.litmas_id));
    if (!lit) throw new Error('Litmas yang dipilih tidak ditemukan');
    if (req.user.peran !== 'ADMIN_TU' && litmasAtauKlienTerarsip(lit)) throw new Error('Litmas yang dipilih tidak ditemukan');
    litmasId = lit.id; klienId = lit.klien_id;
  } else if (noRegLitmas) {
    const lit = db.prepare('SELECT * FROM litmas WHERE no_permintaan IS NOT NULL').all()
      .find(l => normNoReg(l.no_permintaan) === normNoReg(noRegLitmas));
    if (lit && req.user.peran !== 'ADMIN_TU' && litmasAtauKlienTerarsip(lit)) throw new Error('Litmas pada baris ini terarsip — pulihkan dulu dari menu Arsip sebelum menerapkan perbaikan');
    if (lit) { litmasId = lit.id; klienId = lit.klien_id; }
  }
  if (!litmasId) {
    litmasTidakDitemukan = 1;
    if (body.klien_id) {
      const klien = getKlienFor(req.user, Number(body.klien_id));
      if (!klien) throw new Error('Klien yang dipilih tidak ditemukan');
      if (klien === 'forbidden') throw new Error('Klien yang dipilih bukan seksi Anda');
      klienId = klien.id;
    } else {
      const nama = (d.klien_nama || '').trim();
      const peta = bangunPetaKlien();
      const cocok = cocokkanKlien(peta, nama, d.klien_tgl_lahir || null, d.klien_tempat_lahir || null, true);
      if (cocok.cara === 'manual') throw new Error(`Nama '${nama}' masih ambigu (cocok dengan beberapa klien) — pilih klien pemiliknya secara manual`);
      if (cocok.klien) {
        klienId = cocok.klien.id;
        if (cocok.cara === 'nama_tunggal_isi_dob') db.prepare('UPDATE klien SET tgl_lahir=? WHERE id=?').run(d.klien_tgl_lahir, klienId);
      } else if (nama) {
        // Klien baru dari baris TPP (Litmas tidak ditemukan) — seperti impor v1.5.
        const kategori = ['Dewasa', 'Anak'].includes(d.klien_kategori) ? d.klien_kategori : 'Dewasa';
        const kodeBuku = hitungKodeBuku(kategori, d.klien_tgl_lahir || null);
        // v1.42 — klien baru dari Terapkan perbaikan memakai nomor
        // register resmi v1.36 (tanggal sidang yang valid, selain itu
        // hari penerapan).
        const noReg = terbitkanNomorRegisterResmi({
          kategori, tglLahir: d.klien_tgl_lahir || null, jenisProgram: jenisUsulan,
          tglRegistrasi: tglISOValid(tglSidang) || hariIniLocal(),
        });
        const jk = (d.klien_jenis_kelamin || '').toUpperCase();
        const legacyKlien = JSON.stringify({ sumber: 'Database_SIDANG_TPP_-_KompilasiSidangTPP', no_sidang: d.no_sidang || undefined, no_register_litmas_lama: noRegLitmas || undefined, tahun: d.tahun || undefined });
        const values = {
          no_registrasi: noReg, nama, nik: null, tgl_lahir: d.klien_tgl_lahir || null,
          jenis_kelamin: ['L', 'P'].includes(jk) ? jk : null, kategori,
          alamat: d.klien_alamat || null, provinsi_id: null, kota_id: null,
          kecamatan_id: resolveRef('kecamatan', d.klien_kecamatan), kelurahan_id: resolveRef('kelurahan', d.klien_kelurahan),
          no_hp: d.klien_no_hp || null, penjamin_nama: d.penjamin_nama || null,
          penjamin_hubungan: hubNorm, penjamin_hp: d.penjamin_no_telp || null,
          tindak_pidana_id: null, ref_tindak_pidana_id: null, pasal: null,
          jenis_program: jenisUsulan, asal: normRef(d.asal_permohonan, 'upt_aph', 'upt'),
          tgl_mulai: tglSidang, tgl_akhir: null, masa_pengawasan_bulan: null,
          pk_id: pkId, status: 'Selesai', asesmen_risiko: null, catatan: null,
          tempat_lahir: d.klien_tempat_lahir || null, kewarganegaraan: null,
          agama: d.klien_agama || null, pekerjaan: normRef(d.klien_pekerjaan, 'pekerjaan', 'pekerjaan'),
          pendidikan_terakhir: normRef(d.klien_pendidikan, 'pendidikan', 'pendidikan'),
          lama_pidana: d.lama_pidana || null, instansi_penahan: null,
          perkara_lain: null, residivis: toIntBool(d.residivis), riwayat_medis: null,
          no_laporan_polisi: null, no_putusan: null, tgl_putusan: null, hasil_putusan: null,
          kode_buku: kodeBuku.kode_buku, no_urut_buku: kodeBuku.no_urut_buku,
          no_register_lama: null, no_register_litmas_lama: noRegLitmas || null,
          no_sk: null, tgl_sk: null, vonis: d.pidana || null,
          no_eksekusi: null, tgl_eksekusi: null, tahap_bimbingan: null,
          tgl_terima: null, tgl_daftar: null, legacy_json: legacyKlien,
          kategori_tindak_pidana: d.kategori_tindak_pidana || null,
        };
        klienId = perbaikanSisipKlien(values, req.user.id);
        const tahapTpp = tahapDariJenis(jenisUsulan) || 'PASCA_AJUDIKASI';
        db.prepare('INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,tgl_mulai,pk_id,status,created_by,legacy_json) VALUES (?,?,?,?,?,?,?,?,?)')
          .run(sid(klienId), tahapTpp, jenisLayananDariProgram(jenisUsulan), jenisUsulan, tglSidang, sid(pkId), 'Selesai', sid(req.user.id), JSON.stringify({ sumber: 'Database_SIDANG_TPP_-_KompilasiSidangTPP', no_sidang: d.no_sidang || undefined }));
        logAkt(klienId, req.user.id, 'Registrasi klien (dari perbaikan Sidang TPP)', `${nama} dibuat dari baris perbaikan #${perbaikanId} (${jenisUsulan}; Litmas tidak ditemukan)`);
      } else {
        throw new Error('Nama klien kosong dan Litmas tidak ditemukan — lengkapi nama klien, atau pilih Litmas/klien yang benar');
      }
    }
  }
  // Sidang: pakai yang dipilih, atau cari/buat dari no_sidang + tanggal.
  let sidangId;
  if (body.sidang_id) {
    const sg = db.prepare('SELECT * FROM sidang_tpp WHERE id=?').get(Number(body.sidang_id));
    if (!sg) throw new Error('Sidang yang dipilih tidak ditemukan');
    sidangId = sg.id;
  } else {
    const noSidang = (body.no_sidang || d.no_sidang || `TPP-${tglSidang}-${d.tpp_ke || '0'}`).trim();
    const ada = db.prepare('SELECT id FROM sidang_tpp WHERE no_sidang=?').get(noSidang);
    if (ada) sidangId = ada.id;
    else {
      const infoS = db.prepare("INSERT INTO sidang_tpp (no_sidang,tanggal,tempat,status,created_by) VALUES (?,?,?,'Selesai',?)")
        .run(noSidang, tglSidang, INSTANSI.nama, sid(req.user.id));
      sidangId = infoS.lastInsertRowid;
    }
  }
  // Residivis: set bila klien belum ber-flag (seperti impor v1.5).
  if (d.residivis === '0' || d.residivis === '1') {
    const kRow = db.prepare('SELECT residivis FROM klien WHERE id=?').get(klienId);
    if (kRow && kRow.residivis === null) db.prepare('UPDATE klien SET residivis=? WHERE id=?').run(Number(d.residivis), klienId);
  }
  perbaikanPenjamin(klienId, { ...d, penjamin_hp: d.penjamin_no_telp }, normRef, req.user.id);
  const dup = db.prepare('SELECT 1 FROM sidang_klien WHERE sidang_id IN (?, ?||\'.0\') AND COALESCE(litmas_id,0)=COALESCE(?,0) AND klien_id IN (?, ?||\'.0\') AND jenis_usulan=?').get(sid(sidangId), sid(sidangId), litmasId, sid(klienId), sid(klienId), jenisUsulan);
  if (dup) throw new Error(`Usulan ${jenisUsulan} untuk klien ini sudah ada di sidang tersebut — tidak bisa diterapkan dua kali`);
  const keputusan = ['Disetujui', 'Ditolak', 'Ditunda', 'Perlu Perbaikan'].includes(d.rekomendasi) ? d.rekomendasi : 'Diajukan';
  const legacyJson = typeof d.legacy_json === 'string' ? d.legacy_json : JSON.stringify(d.legacy_json || {});
  const info = db.prepare(`INSERT INTO sidang_klien (sidang_id,litmas_id,klien_id,keputusan,catatan_keputusan,jenis_usulan,is_limpah,rri_kategori,ispn_nilai,faktor_kriminogenik,latar_belakang,kelengkapan,draft_litmas_url,pencatat_email,anev_pk,no_register_litmas_lama,litmas_tidak_ditemukan,kategori_tindak_pidana,asal_permohonan,legacy_json) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .run(sid(sidangId), sid(litmasId), sid(klienId), keputusan, d.deskripsi_usulan || null,
      jenisUsulan, isLimpah, d.rri_kategori || null, d.ispn_nilai || null,
      d.faktor_kriminogenik || null, d.latar_belakang || null,
      d.kelengkapan || null, d.draft_litmas_url || null,
      d.pencatat_email || null, d.anev_pk || null,
      noRegLitmas || null, litmasTidakDitemukan,
      d.kategori_tindak_pidana || null, normRef(d.asal_permohonan, 'upt_aph', 'upt'), legacyJson);
  logAkt(klienId, req.user.id, 'Data Perlu Perbaikan diterapkan', `Baris perbaikan #${perbaikanId} dibuat menjadi usulan ${jenisUsulan} (${keputusan}) di sidang #${sidangId}${litmasTidakDitemukan ? ' — Litmas tidak ditemukan' : ''}`);
  return { klien_id: klienId, litmas_id: litmasId, sidang_id: sidangId, usulan_id: info.lastInsertRowid, litmas_tidak_ditemukan: litmasTidakDitemukan };
}
// Ringkasan untuk dashboard + kartu halaman: per jenis & per status,
// plus jumlah klien/Litmas impor yang PK-nya masih kosong.
app.get('/api/perbaikan/ringkasan', requireAuth, requireMatrix('perbaikan', 'lihat', ...PERBAIKAN_LIHAT_ROLES), (req, res) => {
  // v1.26 — ringkasan mengikuti akun login (rancangan §2): PK hanya
  // menghitung baris yang menjadi bagiannya. pk_kosong SENGAJA tetap
  // global (statistik kualitas data admin, bukan data personal).
  const sc = perbaikanScopeWhere(req.user, 'p');
  const perJenis = {};
  for (const j of ['KLIEN', 'LITMAS', 'SIDANG_TPP', 'KEDUDUKAN']) {
    perJenis[j] = {
      menunggu: db.prepare(`SELECT COUNT(*) c FROM perbaikan_data p WHERE p.jenis=? AND p.status='MENUNGGU' AND ${sc.where}`).get(j, ...sc.params).c,
      diperbaiki: db.prepare(`SELECT COUNT(*) c FROM perbaikan_data p WHERE p.jenis=? AND p.status='DIPERBAIKI' AND ${sc.where}`).get(j, ...sc.params).c,
      ditolak: db.prepare(`SELECT COUNT(*) c FROM perbaikan_data p WHERE p.jenis=? AND p.status='DITOLAK' AND ${sc.where}`).get(j, ...sc.params).c,
    };
  }
  const total = db.prepare(`SELECT COUNT(*) c FROM perbaikan_data p WHERE ${sc.where}`).get(...sc.params).c;
  const menunggu = db.prepare(`SELECT COUNT(*) c FROM perbaikan_data p WHERE p.status='MENUNGGU' AND ${sc.where}`).get(...sc.params).c;
  // v1.26 — top-level diperbaiki/ditolak (scope): selama ini respons
  // tidak membawanya sehingga subjudul halaman menampilkan "undefined".
  const diperbaiki = db.prepare(`SELECT COUNT(*) c FROM perbaikan_data p WHERE p.status='DIPERBAIKI' AND ${sc.where}`).get(...sc.params).c;
  const ditolak = db.prepare(`SELECT COUNT(*) c FROM perbaikan_data p WHERE p.status='DITOLAK' AND ${sc.where}`).get(...sc.params).c;
  const pkKosong = {
    klien: db.prepare('SELECT COUNT(*) c FROM klien WHERE pk_id IS NULL').get().c,
    litmas: db.prepare('SELECT COUNT(*) c FROM litmas WHERE pk_id IS NULL').get().c,
  };
  res.json({ total, menunggu, diperbaiki, ditolak, per_jenis: perJenis, pk_kosong: pkKosong });
});
app.get('/api/perbaikan', requireAuth, requireMatrix('perbaikan', 'lihat', ...PERBAIKAN_LIHAT_ROLES), (req, res) => {
  let where = '1=1'; const params = [];
  if (req.query.jenis) { where += ' AND jenis = ?'; params.push(req.query.jenis); }
  if (req.query.status) { where += ' AND status = ?'; params.push(req.query.status); }
  const q = (req.query.q || '').trim();
  if (q) { where += ' AND (nama LIKE ? OR no_register LIKE ? OR alasan LIKE ?)'; params.push(`%${q}%`, `%${q}%`, `%${q}%`); }
  // v1.26 — daftar mengikuti akun login (rancangan §2): PK hanya
  // melihat baris yang menjadi bagiannya.
  const sc = perbaikanScopeWhere(req.user, 'p');
  where += ' AND ' + sc.where; params.push(...sc.params);
  const sql = `SELECT id, jenis, status, alasan, sumber, nama, no_register, created_at, diperbaiki_oleh, tgl_perbaiki, catatan_perbaikan FROM perbaikan_data p WHERE ${where} ORDER BY id`;
  const { page, limit, offset } = pageParams(req);
  const total = db.prepare(`SELECT COUNT(*) c FROM perbaikan_data p WHERE ${where}`).get(...params).c;
  const rows = db.prepare(sql + ' LIMIT ? OFFSET ?').all(...params, limit, offset);
  res.json({ rows, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) });
});

// v1.45 — ringkasan + daftar kategori turunan (definisi di
// PERBAIKAN_KATEGORI_V145). Baca saja: melengkapi data lewat Profil
// 360 / ubah data / Tetapkan PK / detail Litmas yang sudah ada, lalu
// baris hilang sendiri dari daftar karena turunannya terpenuhi.
app.get('/api/perbaikan/kategori', requireAuth, requireMatrix('perbaikan', 'lihat', ...PERBAIKAN_LIHAT_ROLES), (req, res) => {
  res.json({ kategori: perbaikanKategoriRingkasan(req.user) });
});
app.get('/api/perbaikan/kategori/:kode', requireAuth, requireMatrix('perbaikan', 'lihat', ...PERBAIKAN_LIHAT_ROLES), (req, res) => {
  const kat = PERBAIKAN_KATEGORI_V145.find((x) => x.kode === req.params.kode);
  if (!kat) return res.status(404).json({ error: 'Kategori perbaikan tidak ditemukan' });
  const q = (req.query.q || '').trim();
  const { sql, params } = perbaikanKategoriQuery(req.user, kat.kode, q);
  const total = db.prepare(`SELECT COUNT(*) c FROM (${sql})`).get(...params).c;
  const { page, limit, offset } = pageParams(req);
  const rows = db.prepare(`SELECT * FROM (${sql}) ORDER BY nama COLLATE NOCASE, entitas, klien_id, litmas_id LIMIT ? OFFSET ?`)
    .all(...params, limit, offset);
  res.json({ kategori: kat, rows, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) });
});
app.get('/api/perbaikan/:id', requireAuth, requireMatrix('perbaikan', 'lihat', ...PERBAIKAN_LIHAT_ROLES), (req, res) => {
  const row = perbaikanGet(req.params.id);
  if (!row) return res.status(404).json({ error: 'Baris perbaikan tidak ditemukan' });
  // v1.26 — detail mengikuti akun login (rancangan §2): PK di luar
  // scope → 403 (pesan umum, tanpa detail internal).
  if (req.user.peran === 'PK') {
    const sc = perbaikanScopeWhere(req.user, 'p');
    const ada = db.prepare(`SELECT 1 AS ada FROM perbaikan_data p WHERE p.id=? AND ${sc.where}`).get(req.params.id, ...sc.params);
    if (!ada) return res.status(403).json({ error: 'Baris perbaikan ini di luar cakupan Anda' });
  }
  res.json(perbaikanParse(row));
});
// Edit field-field kunci di data_json (hanya baris MENUNGGU). Kunci yang
// boleh diubah = kunci yang sudah ada di data_json (kecuali legacy_json).
// Nama/no_register pembantu ikut diperbarui bila field nama/register diubah.
app.put('/api/perbaikan/:id', requireAuth, requireMatrix('perbaikan', 'ubah', ...PERBAIKAN_UBAH_ROLES), (req, res) => {
  const row = perbaikanGet(req.params.id);
  if (!row) return res.status(404).json({ error: 'Baris perbaikan tidak ditemukan' });
  if (row.status !== 'MENUNGGU') return res.status(400).json({ error: 'Hanya baris MENUNGGU yang bisa diedit — baris ini sudah ' + row.status });
  const data = JSON.parse(row.data_json || '{}');
  const perubahan = (req.body || {}).data || req.body || {};
  // v1.24 — status klien TIDAK bisa diedit lewat perbaikan (status berubah
  // otomatis mengikuti kedudukan; lihat PUT /api/klien/:id/status yang
  // dihapus). Nilai status di baris perbaikan tetap dibawa apa adanya
  // saat diterapkan, lalu diselaraskan ke cermin kedudukan.
  if (row.jenis === 'KLIEN' && Object.prototype.hasOwnProperty.call(perubahan, 'status'))
    return res.status(400).json({ error: 'Status klien berubah otomatis mengikuti pembimbingan dan tidak bisa diubah manual' });
  for (const [k, v] of Object.entries(perubahan)) {
    if (k === 'legacy_json' || k === '_alasan' || !(k in data)) continue;
    data[k] = v === '' ? null : v;
  }
  if (row.jenis === 'KLIEN' && !(data.nama || '').trim()) return res.status(400).json({ error: 'Nama klien tidak boleh kosong' });
  if (row.jenis === 'LITMAS' && !(data.klien_nama || '').trim()) return res.status(400).json({ error: 'Nama klien tidak boleh kosong' });
  if (row.jenis === 'SIDANG_TPP' && !(data.klien_nama || '').trim() && !(data.no_register_litmas || '').trim()) return res.status(400).json({ error: 'Nama klien dan no register Litmas tidak boleh dua-duanya kosong' });
  let nama = row.nama, noRegister = row.no_register;
  if (row.jenis === 'KLIEN') { nama = (data.nama || '').trim(); noRegister = (data.no_register_lama || data.no_register_litmas_lama || data.no_registrasi || '').trim(); }
  if (row.jenis === 'LITMAS') { nama = (data.klien_nama || '').trim(); noRegister = (data.no_permintaan || '').trim(); }
  if (row.jenis === 'SIDANG_TPP') { nama = (data.klien_nama || '').trim(); noRegister = (data.no_register_litmas || '').trim(); }
  if (row.jenis === 'KEDUDUKAN') { nama = (data.nama || '').trim(); noRegister = (data.no_register_lama || '').trim(); }
  db.prepare('UPDATE perbaikan_data SET data_json=?, nama=?, no_register=? WHERE id=?').run(JSON.stringify(data), nama, noRegister, row.id);
  res.json({ ok: true, id: row.id });
});
// Terapkan perbaikan: tulis baris ke tabel asli sesuai jenisnya, lalu
// tandai DIPERBAIKI. Satu transaksi — gagal di tengah = tidak ada yang tertulis.
app.post('/api/perbaikan/:id/selesaikan', requireAuth, requireMatrix('perbaikan', 'buat', ...PERBAIKAN_TERAPKAN_ROLES), (req, res) => {
  const row = perbaikanGet(req.params.id);
  if (!row) return res.status(404).json({ error: 'Baris perbaikan tidak ditemukan' });
  if (row.status !== 'MENUNGGU') return res.status(400).json({ error: 'Baris ini sudah ' + row.status + ' — tidak bisa diterapkan lagi' });
  const d = JSON.parse(row.data_json || '{}');
  const body = req.body || {};
  try {
    const hasil = jalankanTransaksi(() => {
      let h;
      if (row.jenis === 'KLIEN') h = perbaikanTerapkanKlien(d, body, req, row.id);
      else if (row.jenis === 'LITMAS') h = perbaikanTerapkanLitmas(d, body, req, row.id);
      else if (row.jenis === 'SIDANG_TPP') h = perbaikanTerapkanSidang(d, body, req, row.id);
      else if (row.jenis === 'KEDUDUKAN') h = perbaikanTerapkanKedudukan(d, body, req, row.id);
      else throw new Error('Jenis perbaikan tidak dikenal: ' + row.jenis);
      // Penanda DIPERBAIKI ditulis dalam transaksi yang sama — gagal di
      // tengah = data tidak tertulis DAN status tetap MENUNGGU.
      db.prepare("UPDATE perbaikan_data SET status='DIPERBAIKI', hasil_json=?, diperbaiki_oleh=?, tgl_perbaiki=?, catatan_perbaikan=? WHERE id=?")
        .run(JSON.stringify(h), req.user.id, hariIniLocal(), body.catatan || null, row.id);
      return h;
    });
    res.json({ ok: true, id: row.id, hasil });
  } catch (e) {
    console.error('POST perbaikan terapkan gagal:', e);
    res.status(400).json({ error: 'Gagal menerapkan perbaikan. Coba lagi atau hubungi Admin TU.' });
  }
});
// Tolak baris (alasan wajib) — baris tetap tersimpan sebagai riwayat.
app.post('/api/perbaikan/:id/tolak', requireAuth, requireMatrix('perbaikan', 'ubah', ...PERBAIKAN_UBAH_ROLES), (req, res) => {
  const row = perbaikanGet(req.params.id);
  if (!row) return res.status(404).json({ error: 'Baris perbaikan tidak ditemukan' });
  if (row.status !== 'MENUNGGU') return res.status(400).json({ error: 'Baris ini sudah ' + row.status + ' — tidak bisa ditolak lagi' });
  const alasan = ((req.body || {}).alasan || '').trim();
  if (!alasan) return res.status(400).json({ error: 'Alasan penolakan wajib diisi' });
  db.prepare("UPDATE perbaikan_data SET status='DITOLAK', diperbaiki_oleh=?, tgl_perbaiki=?, catatan_perbaikan=? WHERE id=?")
    .run(req.user.id, hariIniLocal(), alasan, row.id);
  res.json({ ok: true, id: row.id });
});

// ---------- Buku Register (v1.3 koreksi SE 208 / Kepdirjen PAS-147.OT.02.02/2025) ----------
// Hanya 3 buku: DEWASA, ANAK, ANAK_LT12 (kolom klien.kode_buku). Filter
// jenis_layanan dipetakan dari program/status/kedudukan (bukan dari kode
// buku): Litmas -> status='Litmas'; Diversi -> program DIVERSI;
// Pembimbingan -> PB/CB/CMB/ASIMILASI/KERJA_SOSIAL; Pengawasan -> PENGAWASAN;
// Pendampingan / Pidana Tambahan / Klaper -> kedudukan dengan jenis yang
// sama (tidak ada kode program Monalisa untuk ketiganya, jadi bila tidak ada
// kedudukan seperti itu hasilnya kosong). Bila ragu, default 'Pembimbingan'
// TIDAK dipakai sebagai filter — filter yang tidak cocok diabaikan.
// dari/sampai = periode registrasi (date created_at).
app.get('/api/buku-register', requireAuth, (req, res) => {
  if (tolakPKLaporan(req, res)) return; // v1.33
  const s = klienScope(req.user);
  let where = s.where, params = [...s.params];
  if (req.query.kategori) { where += ' AND k.kategori = ?'; params.push(req.query.kategori); }
  if (req.query.buku) { where += ' AND k.kode_buku = ?'; params.push(req.query.buku); }
  if (req.query.kode_buku) { where += ' AND k.kode_buku = ?'; params.push(req.query.kode_buku); }
  if (req.query.dari) { where += ' AND date(k.created_at) >= ?'; params.push(req.query.dari); }
  if (req.query.sampai) { where += ' AND date(k.created_at) <= ?'; params.push(req.query.sampai); }
  const layanan = req.query.jenis_layanan;
  // v1.24 — layanan 'Litmas' memakai turunan (punya baris Litmas), bukan
  // status tersimpan 'Litmas' (bisa basi dari impor).
  if (layanan === 'Litmas') where += ` AND EXISTS (SELECT 1 FROM litmas l WHERE l.klien_id IN (CAST(k.id AS TEXT), CAST(k.id AS TEXT)||'.0') AND l.arsip_pada IS NULL)`;
  else if (layanan === 'Diversi') where += " AND k.jenis_program = 'DIVERSI'";
  else if (layanan === 'Pembimbingan') where += " AND k.jenis_program IN ('PB','CB','CMB','ASIMILASI','KERJA_SOSIAL')";
  else if (layanan === 'Pengawasan') where += " AND k.jenis_program = 'PENGAWASAN'";
  else if (layanan === 'Pendampingan') {
    where += " AND EXISTS (SELECT 1 FROM kedudukan_hukum kh WHERE kh.klien_id=k.id AND kh.jenis LIKE 'Pendampingan%' AND kh.arsip_pada IS NULL)";
  } else if (layanan === 'Pidana Tambahan' || layanan === 'Klaper') {
    where += ' AND EXISTS (SELECT 1 FROM kedudukan_hukum kh WHERE kh.klien_id=k.id AND kh.jenis=? AND kh.arsip_pada IS NULL)';
    params.push(layanan);
  }
  const sql = `SELECT k.id, k.no_registrasi, k.no_register_lama, k.kode_buku, k.no_urut_buku, k.nama, k.kategori, k.jenis_program, k.status, u.nama AS pk_nama, k.tgl_mulai FROM klien k LEFT JOIN users u ON u.id=k.pk_id WHERE ${where} ORDER BY k.kode_buku, k.no_urut_buku`;
  // v1.24 — tiap baris membawa keaktifan turunan (§2.1); UI menampilkan
  // itu, bukan status tersimpan. (status tersimpan tetap dikirim sebagai
  // cermin data, bukan sumber tampilan.)
  // v1.43 — keaktifan massal dari flag partisi (dulu
  // klienKeaktifan+bebasMurniFlag = 5 query per baris; tanpa
  // pagination 9.691 baris = 13,3 dtk). Nilai sama persis.
  const denganKeaktifan = (rows) => {
    const peta = keaktifanMassal(rows.map(r => r.id));
    return rows.map(r => {
      const k = peta.get(idKan(r.id));
      const keak = k ? k.keaktifan : klienKeaktifan(r.id);
      return { ...r, keaktifan: keak, keaktifan_label: keaktifanLabelV152(keak), bebas_murni: k ? k.bebas_murni : bebasMurniFlag(r.id) };
    });
  };
  if (req.query.page == null && req.query.limit == null) return res.json(denganKeaktifan(db.prepare(sql).all(...params)));
  const { page, limit, offset } = pageParams(req);
  const total = db.prepare(`SELECT COUNT(*) c FROM klien k WHERE ${where}`).get(...params).c;
  const rows = db.prepare(sql + ' LIMIT ? OFFSET ?').all(...params, limit, offset);
  res.json({ rows: denganKeaktifan(rows), total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) });
});
const BUKU_REGISTER = ['DEWASA', 'ANAK', 'ANAK_LT12'];
app.get('/api/buku-register/penutupan', requireAuth, (req, res) => {
  if (tolakPKLaporan(req, res)) return; // v1.33
  const tahun = req.query.tahun || String(new Date().getFullYear());
  const rekap = BUKU_REGISTER.map(buku => ({
    kode_buku: buku,
    jumlah: db.prepare("SELECT COUNT(*) c FROM klien WHERE kode_buku=? AND strftime('%Y', created_at)=? AND arsip_pada IS NULL").get(buku, tahun).c,
  }));
  const penutupan = db.prepare('SELECT * FROM penutupan_register WHERE tahun=? ORDER BY kode_buku').all(tahun);
  res.json({ tahun: Number(tahun), rekap, penutupan });
});
app.post('/api/buku-register/penutupan', requireAuth, requireMatrix('laporan', 'buat', 'KEPALA', 'ADMIN_TU'), (req, res) => {
  if (tolakPKLaporan(req, res)) return; // v1.33 — eksplisit, tidak bergantung matriks
  const b = req.body || {};
  const tahun = Number(b.tahun) || new Date().getFullYear();
  const tanggalTutup = b.tanggal_tutup || hariIniLocal();
  // Hitung ulang dari klien yang created_at-nya di tahun itu; penutupan lama
  // tahun yang sama dihapus dulu agar penutupan ulang idempotent.
  db.prepare('DELETE FROM penutupan_register WHERE tahun=?').run(tahun);
  const rows = [];
  let totalKlien = 0;
  for (const buku of BUKU_REGISTER) {
    const jumlah = db.prepare("SELECT COUNT(*) c FROM klien WHERE kode_buku=? AND strftime('%Y', created_at)=? AND arsip_pada IS NULL").get(buku, String(tahun)).c; // v1.34 selaras GET penutupan
    if (!jumlah) continue; // buku tanpa klien tidak disimpan barisnya
    totalKlien += jumlah;
    const info = db.prepare('INSERT INTO penutupan_register (tahun,kode_buku,jumlah,tanggal_tutup,catatan_ba,ditutup_oleh,created_by) VALUES (?,?,?,?,?,?,?)')
      .run(tahun, buku, jumlah, tanggalTutup, b.catatan_ba || null, req.user.nama, sid(req.user.id));
    rows.push({ id: info.lastInsertRowid, tahun, kode_buku: buku, jumlah, tanggal_tutup: tanggalTutup });
  }
  logAkt(null, req.user.id, 'Penutupan register', `Penutupan Buku Register tahun ${tahun}: ${totalKlien} klien dalam ${rows.length} buku (${tanggalTutup})`);
  res.json({ ok: true, tahun, jumlah_buku: rows.length, total_klien: totalKlien, rows });
});

// ---------- Dokumen (upload) ----------
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, 'uploads')),
  filename: (req, file, cb) => {
    const aman = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, Date.now() + '-' + aman);
  }
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 }, fileFilter: (req, file, cb) => {
  const ok = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'].includes(file.mimetype);
  cb(ok ? null : new Error('Hanya PDF/JPG/PNG yang diizinkan'), ok);
} });
app.post('/api/klien/:id/dokumen', requireAuth, upload.single('file'), (req, res) => { // v1.47 gerbang peran dokumen umum (celah minor)
  const bersihkan = () => { if (req.file) { try { fs.unlinkSync(req.file.path); } catch (e) { /* abaikan */ } } };
  // Bagian Registrasi (termasuk Operator Registrasi) + Admin TU
  // bekerja atas semua klien; PK hanya klien caseload-nya/ditunjuk
  // Litmas/Pendampingan (scope getKlienFor, living documents
  // Profil 360 tetap jalan). Kepala/Kasi/Kasubsi non-Registrasi
  // hanya melihat dokumen, tidak mengunggah dokumen umum.
  const k = getKlienUntukRegistrasi(req.user, req.params.id);
  if (!k || k === 'forbidden' || (k.arsip_pada && req.user.peran !== 'ADMIN_TU')) { bersihkan(); return res.status(403).json({ error: 'Tidak berhak atas klien ini' }); }
  if (!adalahBagianRegistrasi(req.user) && req.user.peran !== 'PK') {
    bersihkan();
    return res.status(403).json({ error: 'Unggah dokumen klien hanya oleh Bagian Registrasi, Admin TU, atau PK pemilik caseload klien ini — Kepala/Kasi/Kasubsi lain hanya melihat' });
  }
  if (req.user.peran !== 'ADMIN_TU' && req.body && barisTerarsip('litmas', req.body.litmas_id)) { bersihkan(); return res.status(404).json({ error: 'Litmas tidak ditemukan' }); }
  // Jenis bukti pelaksanaan Litmas tidak boleh lahir dari dokumen
  // umum (siapa pun perannya): buktinya dicatat lewat Perbarui
  // Litmas oleh PK penulis/Bagian Registrasi, supaya status
  // Selesai tidak bisa dibuka dengan bukti palsu.
  const jenisDokumen = String((req.body || {}).jenis || '').trim().replace(/\s+/g, ' ').toLowerCase();
  if (JENIS_DOKUMEN_BUKTI_LITMAS_V147.some(j => j.toLowerCase() === jenisDokumen)) {
    bersihkan();
    return res.status(403).json({ error: 'Dokumen bukti pelaksanaan Litmas diunggah lewat Perbarui Litmas oleh PK penulis atau Bagian Registrasi, bukan lewat dokumen umum' });
  }
  if (!req.file) return res.status(400).json({ error: 'File wajib diunggah (PDF/JPG/PNG, maks 10MB)' });
  const info = db.prepare('INSERT INTO dokumen (klien_id,litmas_id,jenis,nama_asli,nama_file,ukuran,mime,uploaded_by) VALUES (?,?,?,?,?,?,?,?)')
    .run(sid(k.id), sid(req.body.litmas_id), req.body.jenis || 'Dokumen Lain', req.file.originalname, req.file.filename, req.file.size, req.file.mimetype, sid(req.user.id));
  logAkt(k.id, req.user.id, 'Dokumen diunggah', `${req.body.jenis || 'Dokumen'}: ${req.file.originalname}`);
  res.json({ ok: true, id: info.lastInsertRowid });
});
app.get('/api/dokumen/:id/download', requireAuth, (req, res) => {
  const d = db.prepare('SELECT * FROM dokumen WHERE id=?').get(req.params.id);
  if (!d) return res.status(404).send('Dokumen tidak ditemukan');
  const k = getKlienFor(req.user, d.klien_id);
  if (!k || k === 'forbidden') return res.status(403).send('Tidak berhak');
  res.download(path.join(__dirname, 'uploads', d.nama_file), d.nama_asli);
});
app.delete('/api/dokumen/:id', requireAuth, (req, res) => {
  const d = db.prepare('SELECT * FROM dokumen WHERE id=?').get(req.params.id);
  if (!d || (req.user.peran !== 'ADMIN_TU' && barisTerarsip('litmas', d.litmas_id))) return res.status(404).json({ error: 'Tidak ditemukan' });
  const k = getKlienFor(req.user, d.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak' });
  try { fs.unlinkSync(path.join(__dirname, 'uploads', d.nama_file)); } catch (e) {}
  db.prepare('DELETE FROM dokumen WHERE id=?').run(d.id);
  logAkt(d.klien_id, req.user.id, 'Dokumen dihapus', d.nama_asli);
  res.json({ ok: true });
});

// ============ v1.4 — Modul Registrasi (alur kerja tersendiri) ============
// Registrasi dipisah dari Daftar Klien: antrean masuk (permintaan Litmas /
// penyerahan putusan / SK PB / pelimpahan / Pos Bapas) -> verifikasi dokumen
// -> terdaftar -> penjamin -> layanan -> PK ditugaskan -> selesai/ditolak.
// Penjamin: satu penjamin Aktif per klien. Tugas PK: antrean kerja PK.
const JENIS_MASUK_REG = ['PERMINTAAN_LITMAS', 'PERMINTAAN_PENDAMPINGAN', 'PENYERAHAN_PUTUSAN', 'SK_PB', 'PELIMPAHAN', 'POS_BAPAS'];
const TAHAP_REG = ['DITERIMA', 'VERIFIKASI_DOKUMEN', 'TERDAFTAR', 'PENJAMIN', 'LAYANAN', 'PK_DITUGASKAN', 'SELESAI', 'DITOLAK'];
const TAHAP_REG_AKTIF = ['DITERIMA', 'VERIFIKASI_DOKUMEN', 'TERDAFTAR', 'PENJAMIN', 'LAYANAN', 'PK_DITUGASKAN'];
const REG_KELOLA_ROLES = ['ADMIN_TU', 'KASUBSI_REGISTRASI']; // v1.47 Kepala/Kasi hanya melihat registrasi
const PENJAMIN_KELOLA_ROLES = ['KASUBSI_REGISTRASI', 'ADMIN_TU']; // v1.47
// v1.48 — tahap registrasi OTOMATIS mengikuti penyelesaian langkah wizard
// 4 langkah (Data Klien -> Penjamin -> Assign Layanan -> Penunjukan PK):
// klien terikat = TERDAFTAR, penjamin ada/dilewati beralasan = PENJAMIN,
// layanan ter-assign (kedudukan tertaut) = LAYANAN, PK ditugaskan (tugas
// tertaut) = PK_DITUGASKAN, selesai/ditolak tetap terminal tersimpan.
// VERIFIKASI_DOKUMEN lama dipetakan ke DITERIMA (langkahnya dihapus,
// penerimaan/verifikasi diisi di langkah Assign Layanan); baris lama tidak
// ditulis ulang massal. Tahap turunan tidak pernah mundur dari tersimpan.
const TAHAP_REG_RANK_V148 = { DITERIMA: 0, VERIFIKASI_DOKUMEN: 0, TERDAFTAR: 1, PENJAMIN: 2, LAYANAN: 3, PK_DITUGASKAN: 4, SELESAI: 5 };
const TAHAP_REG_DARI_RANK_V148 = ['DITERIMA', 'TERDAFTAR', 'PENJAMIN', 'LAYANAN', 'PK_DITUGASKAN', 'SELESAI'];
// v1.48 — alamat cukup kelurahan: kecamatan/kota/provinsi diturunkan
// dari referensi wilayah kelurahan terpilih (tidak dipilih manual).
function wilayahDariKelurahanId(kelurahanId) {
  if (!kelurahanId) return null;
  try {
    return db.prepare(`SELECT kel.id AS kelurahan_id, kec.id AS kecamatan_id, kota.id AS kota_id, prov.id AS provinsi_id,
        kel.nama AS kelurahan, kec.nama AS kecamatan, kota.nama AS kota, prov.nama AS provinsi
      FROM kelurahan kel
      LEFT JOIN kecamatan kec ON kec.id=kel.kecamatan_id
      LEFT JOIN kota ON kota.id=kec.kota_id
      LEFT JOIN provinsi prov ON prov.id=kota.provinsi_id
      WHERE kel.id=?`).get(Number(kelurahanId)) || null;
  } catch (e) { return null; }
}
// v1.48 — tahapan pidana manual: format tanggal valid + urutan
// mulai ditahan <= 1/3 <= 1/2 <= 2/3 <= ekspirasi (yang terisi saja).
const TAHAPAN_PIDANA_V148 = [
  ['tgl_mulai_ditahan', 'Tanggal mulai ditahan'],
  ['tgl_sepertiga', 'Tanggal 1/3 masa pidana'],
  ['tgl_setengah', 'Tanggal 1/2 masa pidana'],
  ['tgl_duapertiga', 'Tanggal 2/3 masa pidana'],
  ['tgl_ekspirasi', 'Tanggal ekspirasi'],
];
function validasiTahapanPidana(b, dasar = {}) {
  const nilai = TAHAPAN_PIDANA_V148.map(([k, label]) => {
    const v = b && b[k] !== undefined ? b[k] : dasar[k];
    return [label, v ? String(v).trim().slice(0, 10) : null];
  });
  for (const [label, v] of nilai) {
    if (v && !tglISOValid(v)) return label + ' tidak valid — pakai format tanggal yang benar.';
  }
  const terisi = nilai.filter(([, v]) => v);
  for (let i = 1; i < terisi.length; i++) {
    if (terisi[i][1] < terisi[i - 1][1]) {
      return 'Urutan tanggal tahapan pidana tidak masuk akal: ' + terisi[i][0]
        + ' lebih awal dari ' + terisi[i - 1][0] + '. Periksa surat Lapas lalu betulkan.';
    }
  }
  return null;
}
function kecamatanDariKelurahanNama(nama) {
  if (!nama || !String(nama).trim()) return null;
  nama = String(nama).trim().replace(/^kelurahan\s+/i, '');
  try {
    const r = db.prepare(`SELECT kec.nama AS kecamatan FROM kelurahan kel
      JOIN kecamatan kec ON kec.id=kel.kecamatan_id
      WHERE LOWER(TRIM(kel.nama))=LOWER(TRIM(?)) ORDER BY kel.id LIMIT 1`).get(String(nama).trim());
    return r ? r.kecamatan : null;
  } catch (e) { return null; }
}
function tahapTurunanRegistrasi(r) {
  if (!r) return 'DITERIMA';
  if (r.tahap === 'SELESAI' || r.tahap === 'DITOLAK') return r.tahap;
  let rank = TAHAP_REG_RANK_V148[r.tahap] ?? 0;
  try {
    if (r.klien_id) {
      rank = Math.max(rank, 1);
      const adaPenjamin = db.prepare('SELECT 1 AS ada FROM penjamin WHERE klien_id=? AND arsip_pada IS NULL LIMIT 1').get(r.klien_id);
      if (adaPenjamin || (r.penjamin_dilewati && String(r.penjamin_dilewati_alasan || '').trim())) rank = Math.max(rank, 2);
    }
    if (r.kedudukan_id) rank = Math.max(rank, 3);
    const adaTugas = db.prepare('SELECT 1 AS ada FROM tugas_pk WHERE registrasi_id=? LIMIT 1').get(r.id);
    if (adaTugas) rank = Math.max(rank, 4);
  } catch (e) { /* tabel belum ada di DB sangat lama: pakai tersimpan */ }
  return TAHAP_REG_DARI_RANK_V148[rank];
}
function registrasiTampil(r) {
  if (!r) return r;
  return { ...r, tahap_tersimpan: r.tahap, tahap: tahapTurunanRegistrasi(r) };
}
// Naikkan tahap tersimpan mengikuti fakta langkah yang baru selesai;
// tidak pernah menurunkan, terminal tidak disentuh.
function sinkronTahapRegistrasi(regId, actorId) {
  // v1.52 — tahap registrasi proyeksi turunan fakta wizard saat
  // dibaca; cermin registrasi.tahap berhenti ditulis (terminal
  // SELESAI/DITOLAK historis tetap penanda manusia).
  try {
    const r = db.prepare('SELECT * FROM registrasi WHERE id=?').get(regId);
    if (!r) return r;
    return { ...r, tahap_tersimpan: r.tahap, tahap: tahapTurunanRegistrasi(r) };
  } catch (e) { return null; }
}
function sinkronTahapRegistrasiKlien(klienId, actorId) {
  try {
    const r = db.prepare("SELECT id FROM registrasi WHERE klien_id=? AND tahap NOT IN ('SELESAI','DITOLAK') ORDER BY id DESC LIMIT 1").get(klienId);
    if (r) sinkronTahapRegistrasi(r.id, actorId);
  } catch (e) { /* abaikan */ }
}

// ---------- Antrean Registrasi ----------
app.get('/api/registrasi', requireAuth, (req, res) => {
  let where = '1=1', params = [];
  // PK: hanya baris yang kliennya caseload dia; klien_id NULL tidak terlihat
  // PK. Kasi/Kasubsi: kategori kliennya, tapi baris klien_id NULL tetap
  // terlihat (belum terikat klien).
  // v1.10 — PK pemegang fungsi Operator Registrasi melihat antrean penuh
  // seperti staff (bukan hanya caseload-nya).
  if (req.user.peran === 'PK' && !punyaFungsi(req.user.id, 'OPERATOR_REGISTRASI')) {
    where += ' AND k.pk_id = ?'; params.push(String(req.user.id)); // v1.20.1: k.pk_id TEXT di snapshot
  } else if (req.user.peran === 'KASI' || req.user.peran.startsWith('KASUBSI')) {
    const kat = req.user.seksi === 'BKA' ? 'Anak' : 'Dewasa';
    where += ' AND (r.klien_id IS NULL OR k.kategori = ?)'; params.push(kat);
  }
  // v1.52 — filter tahap memakai tahap turunan (disaring sesudah
  // proyeksi di bawah), bukan cermin tersimpan.
  if (req.query.jenis_masuk) { where += ' AND r.jenis_masuk = ?'; params.push(req.query.jenis_masuk); }
  const q = (req.query.q || '').trim();
  if (q) { where += ' AND (k.nama LIKE ? OR k.no_registrasi LIKE ? OR r.pemohon LIKE ?)'; params.push(`%${q}%`, `%${q}%`, `%${q}%`); }
  const sql = `SELECT r.*, k.nama AS klien_nama, k.no_registrasi AS klien_no_registrasi, k.no_register_lama AS klien_no_register_lama, k.kategori AS klien_kategori
    FROM registrasi r LEFT JOIN klien k ON k.id=r.klien_id WHERE (r.klien_id IS NULL OR k.arsip_pada IS NULL) AND ${where} ORDER BY r.id DESC`;
  let semua = db.prepare(sql).all(...params).map(r => ({ ...registrasiTampil(r) }));
  if (req.query.tahap === 'DITERIMA') semua = semua.filter(r => ['DITERIMA', 'VERIFIKASI_DOKUMEN'].includes(r.tahap));
  else if (req.query.tahap) semua = semua.filter(r => r.tahap === req.query.tahap);
  const total = semua.length;
  let rows = semua;
  if (!(req.query.page == null && req.query.limit == null)) {
    const { limit, offset } = pageParams(req);
    rows = semua.slice(offset, offset + limit);
  }
  res.json(pagedResult(req, rows, total));
});
app.post('/api/registrasi', requireAuth, requireRegistrasi('registrasi', 'buat'), (req, res) => { // v1.47
  const b = req.body || {};
  if (!b.jenis_masuk || !JENIS_MASUK_REG.includes(b.jenis_masuk))
    return res.status(400).json({ error: 'jenis_masuk harus PERMINTAAN_LITMAS, PERMINTAAN_PENDAMPINGAN, PENYERAHAN_PUTUSAN, SK_PB, PELIMPAHAN, atau POS_BAPAS' });
  if (req.user.peran !== 'ADMIN_TU' && finalisasiTerarsip(b.finalisasi_id)) return res.status(404).json({ error: 'Finalisasi tidak ditemukan' });
  // v1.22 — jembatan finalisasi (Q1/Q6) + dasar hukum (Q2/Q3/Q4).
  const errFin = validasiFinalisasiUntukRegistrasi(b.finalisasi_id, null);
  if (errFin) return res.status(400).json({ error: errFin });
  const errDh = validasiDasarHukum(b, b.jenis_masuk);
  if (errDh) return res.status(400).json({ error: errDh });
  const info = db.prepare('INSERT INTO registrasi (jenis_masuk,tahap,petugas_penerima,tgl_diterima,pemohon,catatan,created_by,finalisasi_id,dasar_hukum_jenis,dasar_hukum_nomor,dasar_hukum_tanggal,dasar_hukum_penerbit,dasar_hukum_dokumen_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(b.jenis_masuk, 'DITERIMA', b.petugas_penerima || null, b.tgl_diterima || hariIniLocal(), b.pemohon || null, b.catatan || null, sid(req.user.id),
      b.finalisasi_id ? sid(b.finalisasi_id) : null,
      b.dasar_hukum_jenis ? String(b.dasar_hukum_jenis).toUpperCase() : null,
      b.dasar_hukum_nomor ? String(b.dasar_hukum_nomor).trim() : null,
      b.dasar_hukum_tanggal || null,
      b.dasar_hukum_penerbit ? String(b.dasar_hukum_penerbit).trim() : null,
      b.dasar_hukum_dokumen_id ? sid(b.dasar_hukum_dokumen_id) : null);
  // v1.11 — alur otomatis dibuat saat usulan masuk (registrasi diterima);
  // klien diikat nanti saat tahap TERDAFTAR.
  try {
    buatAlur({ registrasi_id: info.lastInsertRowid, klien_id: null, jenis_usulan: jenisUsulanDariRegistrasi(b.jenis_masuk), tahap: 'USULAN_MASUK', actorId: req.user.id, eventJenis: 'USULAN', eventJudul: `Usulan masuk — ${b.jenis_masuk}`, eventCatatan: b.pemohon ? `Pemohon: ${b.pemohon}` : null, refTabel: 'registrasi', refId: info.lastInsertRowid });
  } catch (e) { console.log('v1.11 alur (registrasi create) dilewati:', e.message); }
  res.json({ ok: true, id: info.lastInsertRowid });
});
app.get('/api/registrasi/:id', requireAuth, (req, res) => {
  const r = db.prepare(`SELECT r.*, k.nama AS klien_nama, k.no_registrasi AS klien_no_registrasi, k.no_register_lama AS klien_no_register_lama
    FROM registrasi r LEFT JOIN klien k ON k.id=r.klien_id WHERE r.id=?`).get(req.params.id);
  if (!r) return res.status(404).json({ error: 'Registrasi tidak ditemukan' });
  let klien = null;
  if (r.klien_id) {
    const k = getKlienFor(req.user, r.klien_id);
    if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
    if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
    klien = klienDetail(k);
  } else if (req.user.peran === 'PK' && !punyaFungsi(req.user.id, 'OPERATOR_REGISTRASI')) {
    return res.status(403).json({ error: 'Registrasi ini belum terikat klien' });
  }
  // v1.11 — alur kasus registrasi ini (bila ada).
  const alurReg = db.prepare("SELECT * FROM alur_kasus WHERE registrasi_id=? ORDER BY id DESC LIMIT 1").get(r.id);
  res.json({ ...registrasiTampil(r), klien, alur: alurReg ? alurView(alurReg) : null });
});
app.put('/api/registrasi/:id/tahap', requireAuth, requireRegistrasi('registrasi', 'ubah'), (req, res) => { // v1.47 gerbang; v1.48 tahap otomatis
  const r = db.prepare('SELECT * FROM registrasi WHERE id=?').get(req.params.id);
  if (!r || (req.user.peran !== 'ADMIN_TU' && barisTerarsip('klien', r.klien_id))) return res.status(404).json({ error: 'Registrasi tidak ditemukan' });
  const b = req.body || {};
  const tahap = b.tahap;
  if (!tahap || !TAHAP_REG.includes(tahap)) return res.status(400).json({ error: 'tahap tidak dikenal' });
  // v1.48 — tahap TIDAK lagi diubah manual (dropdown Detail Registrasi
  // dihapus): tahap maju otomatis mengikuti penyelesaian langkah wizard
  // (ikat klien/penjamin/assign layanan/tugas PK menyinkronkannya di
  // handler masing-masing). Endpoint ini hanya menerima:
  //  - DITOLAK ditolak berarahan (v1.51, penolakan di luar sistem);
  //  - tahap yang sudah tercapai menurut fakta (idempoten, jalur wizard);
  //  - PENJAMIN dengan penjamin_dilewati beralasan (lewati langkah);
  //  - SELESAI sesudah PK ditugaskan (penutup wizard);
  //  - VERIFIKASI_DOKUMEN lama sebagai no-op (dipetakan ke DITERIMA).
  // Lompatan manual lain ditolak.
  // v1.51 — tahap DITOLAK tidak bisa dibuat baru; baris lama tetap
  // terbaca historis dan tahapnya tidak berubah oleh permintaan ini.
  if (tahap === 'DITOLAK') return res.status(400).json({ error: PESAN_TOLAK_BERKAS_V151 });
  const turunan = tahapTurunanRegistrasi(r);
  const terminal = r.tahap === 'SELESAI' || r.tahap === 'DITOLAK';
  if (terminal && tahap !== r.tahap) {
    return res.status(400).json({ error: `Registrasi sudah ${r.tahap === 'SELESAI' ? 'selesai' : 'ditolak'} — tahapnya tidak bisa diubah lagi` });
  }
  let penjaminDilewati = b.penjamin_dilewati !== undefined ? (toIntBool(b.penjamin_dilewati) ?? 0) : r.penjamin_dilewati;
  let penjaminAlasan = b.penjamin_dilewati_alasan !== undefined ? (b.penjamin_dilewati_alasan || null) : r.penjamin_dilewati_alasan;
  let tahapBaru = null;
  if (tahap === 'VERIFIKASI_DOKUMEN') {
    tahapBaru = turunan; // no-op warisan: verifikasi bukan tahap tersendiri
  } else if (tahap === 'PENJAMIN' && penjaminDilewati && String(penjaminAlasan || '').trim()) {
    if (!r.klien_id) return res.status(400).json({ error: 'Registrasi belum terikat klien — isi Data Klien dulu' });
    tahapBaru = (TAHAP_REG_RANK_V148[turunan] ?? 0) >= 2 ? turunan : 'PENJAMIN';
  } else if (tahap === 'SELESAI' && turunan === 'PK_DITUGASKAN') {
    tahapBaru = 'SELESAI';
  } else if ((TAHAP_REG_RANK_V148[tahap] ?? 99) <= (TAHAP_REG_RANK_V148[turunan] ?? 0)) {
    tahapBaru = turunan; // sudah tercapai menurut fakta langkah wizard
  } else {
    return res.status(400).json({ error: 'Tahap registrasi berubah otomatis mengikuti langkah wizard — selesaikan langkahnya dulu (Data Klien, Penjamin, Assign Layanan, Penunjukan PK), tahap tidak bisa dilompat manual' });
  }
  // alasan_penolakan/tgl_penolakan lama tidak disentuh (riwayat).
  // v1.52 — hanya penanda terminal SELESAI yang ditulis ke kolom
  // tahap; tahap lain proyeksi turunan fakta wizard.
  if (tahapBaru === 'SELESAI') {
    db.prepare('UPDATE registrasi SET tahap=?, catatan=?, penjamin_dilewati=?, penjamin_dilewati_alasan=? WHERE id=?')
      .run(tahapBaru, b.catatan ?? r.catatan, penjaminDilewati, penjaminAlasan, r.id);
  } else {
    db.prepare('UPDATE registrasi SET catatan=?, penjamin_dilewati=?, penjamin_dilewati_alasan=? WHERE id=?')
      .run(b.catatan ?? r.catatan, penjaminDilewati, penjaminAlasan, r.id);
    const segar = db.prepare('SELECT * FROM registrasi WHERE id=?').get(r.id);
    tahapBaru = tahapTurunanRegistrasi(segar);
  }
  if (r.klien_id && tahapBaru !== r.tahap) logAkt(r.klien_id, req.user.id, 'Tahap registrasi', `Registrasi #${r.id} (${r.jenis_masuk}) tahap menjadi ${tahapBaru}`);
  try {
    const alurR = db.prepare("SELECT * FROM alur_kasus WHERE registrasi_id=? AND status='BERJALAN' ORDER BY id DESC LIMIT 1").get(r.id);
    if (alurR) {
      if (tahapBaru === 'TERDAFTAR' && r.klien_id) {
        db.prepare('UPDATE alur_kasus SET klien_id=? WHERE id=?').run(sid(r.klien_id), alurR.id);
        setTahapAlur(alurR.id, 'REGISTRASI', { eventJenis: 'REGISTRASI', judul: 'Klien terdaftar (registrasi)', catatan: 'Klien terdaftar — nomor register berlaku seumur hidup (PAS-147/2025)', actorId: req.user.id, refTabel: 'registrasi', refId: r.id });
      }
    }
  } catch (e) { console.log('v1.11 alur (registrasi tahap) dilewati:', e.message); }
  res.json({ ok: true, tahap: tahapBaru });
});
app.put('/api/registrasi/:id', requireAuth, requireRegistrasi('registrasi', 'ubah'), (req, res) => { // v1.47
  const r = db.prepare('SELECT * FROM registrasi WHERE id=?').get(req.params.id);
  if (!r || (req.user.peran !== 'ADMIN_TU' && barisTerarsip('klien', r.klien_id))) return res.status(404).json({ error: 'Registrasi tidak ditemukan' });
  const b = req.body || {};
  if (req.user.peran !== 'ADMIN_TU' && b.finalisasi_id !== undefined && finalisasiTerarsip(b.finalisasi_id)) return res.status(404).json({ error: 'Finalisasi tidak ditemukan' });
  let klienId = r.klien_id;
  if (b.klien_id !== undefined && b.klien_id !== null && b.klien_id !== '') {
    const k = getKlienUntukRegistrasi(req.user, b.klien_id);
    if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
    if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
    // v1.48 — memilih klien yang sudah ada: klien terarsip tidak bisa diikat.
    if (k.arsip_pada) return res.status(409).json({ error: 'Klien ini terarsip — pulihkan dulu dari menu Arsip sebelum dipakai lagi.' });
    // v1.48 — ikatan klien tidak bisa dipindahkan sesudah registrasi
    // terminal atau sesudah ada kedudukan/layanan/tugas tertaut, supaya
    // riwayat perkara tidak berpindah orang. Ikat pertama kali
    // (klien_id kosong) dan idempoten klien yang sama tetap jalan;
    // koreksi salah ikat sebelum ada layanan tetap boleh.
    if (r.klien_id && Number(r.klien_id) !== Number(k.id)) {
      if (r.tahap === 'SELESAI' || r.tahap === 'DITOLAK') {
        return res.status(409).json({ error: 'Registrasi ini sudah ' + (r.tahap === 'SELESAI' ? 'selesai' : 'ditolak') + ' — kliennya tidak bisa diganti. Buat registrasi baru untuk klien lain.' });
      }
      const adaPenjamin = db.prepare('SELECT 1 AS ada FROM penjamin WHERE klien_id=? AND arsip_pada IS NULL LIMIT 1').get(r.klien_id)
        || ((TAHAP_REG_RANK_V148[r.tahap] ?? 0) >= 2 && r.penjamin_dilewati);
      if (adaPenjamin) {
        return res.status(409).json({ error: 'Registrasi ini sudah punya penjamin untuk perkara ini — kliennya tidak bisa diganti. Buat registrasi baru untuk klien lain.' });
      }
      const adaTautan = r.kedudukan_id
        || db.prepare('SELECT 1 AS ada FROM tugas_pk WHERE registrasi_id=? LIMIT 1').get(r.id)
        || db.prepare('SELECT 1 AS ada FROM alur_kasus WHERE registrasi_id=? AND (kedudukan_id IS NOT NULL OR litmas_id IS NOT NULL) LIMIT 1').get(r.id);
      if (adaTautan) {
        return res.status(409).json({ error: 'Registrasi ini sudah punya layanan/tugas tertaut — kliennya tidak bisa diganti. Buat registrasi baru untuk klien lain.' });
      }
    }
    klienId = k.id;
  }
  // v1.48 — isian penerimaan diisi di langkah Assign Layanan wizard:
  // jenis masuk + tanggal diterima boleh diperbarui di sini (gerbang
  // Bagian Registrasi/Admin TU endpoint ini), data lama tetap terbaca.
  if (b.jenis_masuk !== undefined && !JENIS_MASUK_REG.includes(b.jenis_masuk))
    return res.status(400).json({ error: 'jenis_masuk tidak dikenal' });
  if (b.jenis_penyerahan !== undefined && b.jenis_penyerahan !== null && b.jenis_penyerahan !== ''
      && !['LITMAS', 'PENDAMPINGAN', 'PUTUSAN_HAKIM', 'SK_PB', 'PELIMPAHAN'].includes(b.jenis_penyerahan))
    return res.status(400).json({ error: 'jenis_penyerahan tidak dikenal' });
  if (b.lokasi_serah_terima !== undefined && b.lokasi_serah_terima !== null && b.lokasi_serah_terima !== ''
      && !['Bapas Induk', 'Pos Bapas'].includes(b.lokasi_serah_terima))
    return res.status(400).json({ error: 'lokasi_serah_terima harus Bapas Induk atau Pos Bapas' });
  // v1.22 — dasar hukum / jembatan hanya divalidasi bila field-nya
  // dikirim (PUT pengikat klien di wizard tidak membawa field ini).
  const adaDh = ['finalisasi_id', 'dasar_hukum_jenis', 'dasar_hukum_nomor', 'dasar_hukum_tanggal', 'dasar_hukum_penerbit', 'dasar_hukum_dokumen_id', 'jenis_masuk'].some(k => b[k] !== undefined);
  if (adaDh) {
    const gabung = { ...r, ...b };
    const errFin = validasiFinalisasiUntukRegistrasi(b.finalisasi_id !== undefined ? b.finalisasi_id : r.finalisasi_id, r.id);
    if (errFin) return res.status(400).json({ error: errFin });
    const errDh = validasiDasarHukum(gabung, b.jenis_masuk !== undefined ? b.jenis_masuk : r.jenis_masuk);
    if (errDh) return res.status(400).json({ error: errDh });
  }
  db.prepare('UPDATE registrasi SET klien_id=?, jenis_masuk=?, tgl_diterima=?, petugas_penerima=?, pemohon=?, catatan=?, finalisasi_id=?, dasar_hukum_jenis=?, dasar_hukum_nomor=?, dasar_hukum_tanggal=?, dasar_hukum_penerbit=?, dasar_hukum_dokumen_id=? WHERE id=?')
    .run(sid(klienId), b.jenis_masuk !== undefined ? b.jenis_masuk : r.jenis_masuk,
      b.tgl_diterima !== undefined ? (b.tgl_diterima || r.tgl_diterima) : r.tgl_diterima,
      b.petugas_penerima ?? r.petugas_penerima, b.pemohon ?? r.pemohon, b.catatan ?? r.catatan,
      b.finalisasi_id !== undefined ? (b.finalisasi_id ? sid(b.finalisasi_id) : null) : sid(r.finalisasi_id),
      b.dasar_hukum_jenis !== undefined ? (b.dasar_hukum_jenis ? String(b.dasar_hukum_jenis).toUpperCase() : null) : r.dasar_hukum_jenis,
      b.dasar_hukum_nomor !== undefined ? (b.dasar_hukum_nomor ? String(b.dasar_hukum_nomor).trim() : null) : r.dasar_hukum_nomor,
      b.dasar_hukum_tanggal !== undefined ? (b.dasar_hukum_tanggal || null) : r.dasar_hukum_tanggal,
      b.dasar_hukum_penerbit !== undefined ? (b.dasar_hukum_penerbit ? String(b.dasar_hukum_penerbit).trim() : null) : r.dasar_hukum_penerbit,
      b.dasar_hukum_dokumen_id !== undefined ? (b.dasar_hukum_dokumen_id ? sid(b.dasar_hukum_dokumen_id) : null) : sid(r.dasar_hukum_dokumen_id),
      r.id);
  // v1.11 — klien diikat ke registrasi → ikat juga ke alurnya (bila masih kosong).
  if (klienId && klienId !== r.klien_id) {
    try { db.prepare('UPDATE alur_kasus SET klien_id=? WHERE registrasi_id=? AND klien_id IS NULL').run(sid(klienId), sid(r.id)); } catch (e) { /* abaikan */ }
  }
  // v1.48 — jenis penyerahan + lokasi serah terima tersimpan di klien
  // (field existing); wajib sidik jari dihitung ulang seperti tahapan.
  if (klienId && (b.jenis_penyerahan !== undefined || b.lokasi_serah_terima !== undefined)) {
    const sets = [], vals = [];
    if (b.jenis_penyerahan !== undefined) { sets.push('jenis_penyerahan=?', 'wajib_sidik_jari=?'); vals.push(b.jenis_penyerahan || null, wajibSidikJariDariPenyerahan(b.jenis_penyerahan)); }
    if (b.lokasi_serah_terima !== undefined) { sets.push('lokasi_serah_terima=?'); vals.push(b.lokasi_serah_terima || null); }
    if (sets.length) db.prepare(`UPDATE klien SET ${sets.join(', ')}, updated_at=datetime('now','localtime') WHERE id=?`).run(...vals, klienId);
  }
  if (klienId) logAkt(klienId, req.user.id, 'Registrasi diperbarui', `Registrasi #${r.id} (${b.jenis_masuk !== undefined ? b.jenis_masuk : r.jenis_masuk}) diperbarui` + (b.klien_id ? ' — klien diikat' : ''));
  // v1.48 — klien terikat = tahap otomatis TERDAFTAR (atau lebih jauh
  // bila penjamin/layanan/tugas perkara ini sudah ada).
  const sesudah = sinkronTahapRegistrasi(r.id, req.user.id);
  res.json({ ok: true, tahap: sesudah ? tahapTurunanRegistrasi(sesudah) : undefined });
});

// ---------- Penjamin ----------
// Satu penjamin Aktif pada satu waktu per klien; penjamin Aktif baru
// menonaktifkan yang lama (riwayat utuh). v1.50 — tabel penjamin
// satu-satunya sumber; salinan klien.penjamin_* tidak ditulis lagi.
function nonaktifkanPenjaminLain(klienId, kecualiId) {
  db.prepare("UPDATE penjamin SET status='Tidak Aktif' WHERE arsip_pada IS NULL AND klien_id IN (?, ?||\'.0\') AND status='Aktif' AND id<>?").run(sid(klienId), sid(klienId), kecualiId || -1);
}
function sinkronPenjaminKeKlien(klienId, p) {
  // v1.50 — salinan klien.penjamin_* berhenti ditulis (arsip lama
  // tetap terbaca apa adanya). Fungsi dipertahankan sebagai no-op
  // supaya pemanggil lama (impor/arsip) tidak menulis ganda lagi.
}
app.get('/api/klien/:id/penjamin', requireAuth, (req, res) => {
  const k = getKlienFor(req.user, req.params.id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  res.json(db.prepare("SELECT * FROM penjamin WHERE arsip_pada IS NULL AND klien_id IN (?, ?||\'.0\') ORDER BY (status <> 'Aktif'), id DESC").all(sid(k.id), sid(k.id)));
});
app.post('/api/klien/:id/penjamin', requireAuth, requireRegistrasi('registrasi', 'buat'), (req, res) => { // v1.47 penjamin hanya Bagian Registrasi/Admin TU
  const k = getKlienUntukRegistrasi(req.user, req.params.id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  if (k.arsip_pada) return res.status(409).json({ error: 'Klien ini terarsip — pulihkan dulu dari menu Arsip sebelum menambah penjamin.' });
  const b = req.body || {};
  if (!b.nama || !String(b.nama).trim()) return res.status(400).json({ error: 'nama penjamin wajib diisi' });
  const status = b.status || 'Aktif';
  if (!['Aktif', 'Tidak Aktif'].includes(status)) return res.status(400).json({ error: 'status harus Aktif atau Tidak Aktif' });
  const kelurahanPj = (b.kelurahan && String(b.kelurahan).trim()) || null;
  const kecamatanPj = kecamatanDariKelurahanNama(kelurahanPj) || (b.kecamatan && String(b.kecamatan).trim()) || null;
  const info = db.prepare('INSERT INTO penjamin (klien_id,nama,hubungan,tempat_lahir,tgl_lahir,alamat,no_telp,no_ktp,no_kk,surat_pernyataan_kesanggupan,surat_pernyataan_file,status,dibuat_oleh,tgl_daftar,pekerjaan,kelurahan,kecamatan,agama,pendidikan_terakhir) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(sid(k.id), b.nama, b.hubungan || null, b.tempat_lahir || null, b.tgl_lahir || null, b.alamat || null, b.no_telp || null, b.no_ktp || null, b.no_kk || null,
      0, null, status, // v1.51 pernyataan penjamin tidak dibuat baru; data lama terbaca historis
       sid(req.user.id), b.tgl_daftar || hariIniLocal(), b.pekerjaan || null,
      kelurahanPj, kecamatanPj,
      (b.agama && String(b.agama).trim()) || null, (b.pendidikan_terakhir && String(b.pendidikan_terakhir).trim()) || null);
  if (status === 'Aktif') {
    nonaktifkanPenjaminLain(k.id, info.lastInsertRowid);
    ikutiPenjaminAktifBaru(k.id, info.lastInsertRowid); // v1.50 tautan episode berjalan mengikuti; salinan klien tidak ditulis
  }
  logAkt(k.id, req.user.id, 'Penjamin didaftarkan', `${b.nama} (${b.hubungan || '-'}) — ${status}`);
  // v1.11 — penjamin pertama tersimpan → alur ke PENJAMIN (hanya bila alur
  // masih di REGISTRASI; penjamin tambahan di tahap lanjut tidak mengubah tahap).
  try {
    const alurP = cariAlurTerbuka(k.id, null);
    if (alurP && alurP.tahap === 'REGISTRASI') {
      setTahapAlur(alurP.id, 'PENJAMIN', { eventJenis: 'PENJAMIN', judul: 'Penjamin didaftarkan', catatan: `${b.nama} (${b.hubungan || '-'})`, actorId: req.user.id, refTabel: 'penjamin', refId: info.lastInsertRowid });
    }
  } catch (e) { console.log('v1.11 alur (penjamin) dilewati:', e.message); }
  sinkronTahapRegistrasiKlien(k.id, req.user.id); // v1.48 penjamin -> PENJAMIN
  res.json({ ok: true, id: info.lastInsertRowid });
});
app.put('/api/klien/:id/penjamin/:pid', requireAuth, requireRegistrasi('registrasi', 'ubah'), (req, res) => { // v1.47
  const k = getKlienUntukRegistrasi(req.user, req.params.id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  const p = db.prepare('SELECT * FROM penjamin WHERE arsip_pada IS NULL AND id=? AND klien_id IN (?, ?||\'.0\')').get(req.params.pid, sid(k.id), sid(k.id));
  if (!p) return res.status(404).json({ error: 'Penjamin tidak ditemukan' });
  const b = req.body || {};
  const status = b.status ?? p.status;
  if (!['Aktif', 'Tidak Aktif'].includes(status)) return res.status(400).json({ error: 'status harus Aktif atau Tidak Aktif' });
  const fields = ['nama', 'hubungan', 'tempat_lahir', 'tgl_lahir', 'alamat', 'no_telp', 'no_ktp', 'no_kk', 'tgl_daftar', 'pekerjaan', 'kelurahan', 'kecamatan', 'agama', 'pendidikan_terakhir'];
  if (b.kelurahan !== undefined) {
    const kecTurunan = kecamatanDariKelurahanNama(b.kelurahan);
    if (kecTurunan) b.kecamatan = kecTurunan;
  }
  const sets = [], vals = [];
  for (const f of fields) if (b[f] !== undefined) { sets.push(`${f}=?`); vals.push(b[f] === '' ? null : b[f]); }
  // v1.51 — surat_pernyataan_kesanggupan/file kiriman diabaikan: pernyataan penjamin lama tetap terbaca, tidak dibuat/diubah baru.
  sets.push('status=?'); vals.push(status);
  db.prepare(`UPDATE penjamin SET ${sets.join(', ')} WHERE id=?`).run(...vals, p.id);
  if (status === 'Aktif') {
    nonaktifkanPenjaminLain(k.id, p.id);
    ikutiPenjaminAktifBaru(k.id, p.id); // v1.50
  }
  logAkt(k.id, req.user.id, 'Penjamin diperbarui', `${b.nama ?? p.nama} — ${status}`);
  if (status === 'Aktif') sinkronTahapRegistrasiKlien(k.id, req.user.id); // v1.48 pilih penjamin existing -> PENJAMIN
  res.json({ ok: true });
});

// ---------- Layanan (assign layanan ke klien sesuai tahapannya) ----------
// v1.34 — daftar jenis layanan wizard disesuaikan Matriks Layanan
// Pemasyarakatan KUHP 2023 (CORE BAPAS 2026; matriks disetujui Fayhsa
// 13 Des 2026): kelompok Pendampingan / Litmas / Pembimbingan /
// Pengawasan per tahap Pra-Ajudikasi, Ajudikasi, Pasca-Ajudikasi.
// Yang BARU: Litmas Pasca-Ajudikasi (PB/CB/CMB/Asimilasi/CMK/Mutasi/
// Pembinaan Awal/Grasi/Perubahan Pidana/Pembinaan LPKA) — sebelumnya
// wizard Pasca hanya menawarkan Pembimbingan dsb. tanpa Litmas,
// sehingga Litmas PB terlanjur di-assign sebagai Pembimbingan dan
// tidak pernah memicu sprint + pengingat penunjukan PK. Litmas
// Perawatan LPAS masuk Pra-Ajudikasi mengikuti tabel jenis_litmas
// (PERAWATAN_LPAS = PRA_AJUDIKASI, anak tahanan di LPAS); Litmas
// Pembinaan LPKA Pasca-Ajudikasi (PEMBINAAN_LPKA = PASCA_AJUDIKASI).
// Pilihan lama TIDAK dipindah tahapnya (riwayat assign lama tetap
// terbaca sama). Jenis matriks yang belum punya kode program di
// Monalisa (mis. Litmas RJ, Litmas CDK) belum ditambahkan — menunggu
// keputusan Fayhsa, bukan ditebak kodenya.
// v1.49 — satu pilihan per layanan nyata: 'Pembimbingan PB' (sudah
// SK, dibimbing) beda jelas dari 'Litmas PB' (penelitian usulan);
// kembar lama 'Pembimbingan' generik / 'Program Integrasi …' /
// 'Pengawasan' polos keluar dari dropdown (alias server di bawah
// tetap menerima kiriman lama dan memetakannya ke nama kanonik).
const LAYANAN_PER_TAHAP = {
  PRA_AJUDIKASI: ['Litmas Diversi', 'Litmas Peradilan Anak', 'Litmas Anak <12 thn', 'Litmas Perawatan LPAS', 'Pendampingan Kepolisian', 'Pendampingan Kejaksaan', 'Pendampingan Pengadilan', 'Pendampingan Diversi Kepolisian', 'Pendampingan Diversi Kejaksaan', 'Pendampingan Diversi Pengadilan', 'Pra-Penuntutan'],
  AJUDIKASI: ['Litmas Sidang/Pengadilan', 'Diversi Pengadilan'],
  PASCA_AJUDIKASI: ['Litmas PB', 'Litmas CB', 'Litmas CMB', 'Litmas Asimilasi', 'Litmas CMK', 'Litmas Mutasi', 'Litmas Pembinaan Awal', 'Litmas Grasi', 'Litmas Perubahan Pidana', 'Litmas Pembinaan LPKA', 'Pembimbingan PB', 'Pembimbingan CB', 'Pembimbingan CMB', 'Pembimbingan Asimilasi', 'Pidana Pengawasan', 'Pidana Kerja Sosial', 'After Care'],
};
const LAYANAN_PROGRAM = {
  'Litmas Diversi': 'DIVERSI',
  'Litmas Peradilan Anak': 'PERADILAN_ANAK',
  'Litmas Anak <12 thn': 'ANAK_DI_BAWAH_12',
  'Litmas Perawatan LPAS': 'PERAWATAN_LPAS',
  'Pendampingan Kepolisian': 'PENDAMPINGAN',
  'Pendampingan Kejaksaan': 'PENDAMPINGAN',
  'Pendampingan Pengadilan': 'PENDAMPINGAN',
  'Pendampingan Diversi Kepolisian': 'PENDAMPINGAN',
  'Pendampingan Diversi Kejaksaan': 'PENDAMPINGAN',
  'Pendampingan Diversi Pengadilan': 'PENDAMPINGAN',
  'Pra-Penuntutan': 'PRA_PENUNTUTAN',
  'Diversi Pengadilan': 'DIVERSI_PENGADILAN',
  'Litmas PB': 'PB',
  'Litmas CB': 'CB',
  'Litmas CMB': 'CMB',
  'Litmas Asimilasi': 'ASIMILASI',
  'Litmas CMK': 'CMK',
  'Litmas Mutasi': 'MUTASI',
  'Litmas Pembinaan Awal': 'PEMBINAAN_AWAL',
  'Litmas Grasi': 'GRASI',
  'Litmas Perubahan Pidana': 'PERUBAHAN_PIDANA',
  'Litmas Pembinaan LPKA': 'PEMBINAAN_LPKA',
  'Pembimbingan PB': 'PB',
  'Pembimbingan CB': 'CB',
  'Pembimbingan CMB': 'CMB',
  'Pembimbingan Asimilasi': 'ASIMILASI',
  'Pidana Pengawasan': 'PENGAWASAN',
  'Pidana Kerja Sosial': 'KERJA_SOSIAL',
  'After Care': 'AFTER_CARE',
};
// v1.34 — Litmas spesifik: jenis Litmasnya sudah ditentukan nama
// layanannya, jadi kode jenis_litmas dipaksa sama dengan program
// (kiriman jenis_litmas lain diabaikan) supaya kedudukan, baris
// Litmas, deadline, dan alur selalu konsisten satu jenis.
const LITMAS_SPESIFIK_V134 = new Set(['Litmas PB', 'Litmas CB', 'Litmas CMB', 'Litmas Asimilasi', 'Litmas CMK', 'Litmas Mutasi', 'Litmas Pembinaan Awal', 'Litmas Grasi', 'Litmas Perubahan Pidana', 'Litmas Pembinaan LPKA', 'Litmas Perawatan LPAS']);
// 'Litmas Sidang/Pengadilan' dipetakan dari kategori klien (Anak -> SIDANG,
// Dewasa -> PERADILAN_DEWASA); 'Pembimbingan' memakai body.program (wajib).
const PROGRAM_DIKENAL = ['DIVERSI', 'SIDANG', 'DIVERSI_PENGADILAN', 'PERADILAN_ANAK', 'ANAK_DI_BAWAH_12', 'PERAWATAN_LPAS', 'PEMBINAAN_LPKA', 'SAKSI_KORBAN', 'ASIMILASI_PIHAK3', 'CUTI_KELUARGA', 'CMK', 'GRASI', 'PERUBAHAN_PIDANA', 'ASESMEN', 'ASIMILASI_NON_PIHAK3', 'ASIMILASI', 'PB', 'CB', 'CMB', 'MUTASI', 'PEMBIMBINGAN_AWAL', 'PERADILAN_DEWASA', 'PELAYANAN_RUTAN', 'PEMBINAAN_AWAL', 'PRA_PENUNTUTAN', 'PENDAMPINGAN', 'ANTAR_BAPAS', 'PENGAWASAN', 'KERJA_SOSIAL', 'AFTER_CARE'];
// v1.34 — tafsir satu pilihan layanan wizard (dipakai bersama assign
// POST /api/klien/:id/layanan dan ubah assign PUT .../layanan/:id
// supaya keduanya tidak pernah berbeda aturan). Mengembalikan
// {jenisLayanan, tahap, program, jenisLitmas, isLitmas} atau {error}.
const ALIAS_LAYANAN_V149 = {
  'Pengawasan': 'Pidana Pengawasan',
  'Program Integrasi PB': 'Pembimbingan PB',
  'Program Integrasi CB': 'Pembimbingan CB',
  'Program Integrasi CMB': 'Pembimbingan CMB',
  'Program Integrasi Asimilasi': 'Pembimbingan Asimilasi',
};
function tafsirJenisLayanan(k, b) {
  let jenisLayanan = b && b.jenis_layanan;
  if (!jenisLayanan) return { error: 'jenis_layanan wajib diisi' };
  if (ALIAS_LAYANAN_V149[jenisLayanan]) jenisLayanan = ALIAS_LAYANAN_V149[jenisLayanan];
  let program;
  if (jenisLayanan === 'Pembimbingan') {
    // Alias lama generik: program kiriman menentukan nama kanoniknya.
    program = String((b && b.program) || '').toUpperCase();
    if (!program) return { error: 'program wajib diisi untuk layanan Pembimbingan' };
    jenisLayanan = { PB: 'Pembimbingan PB', CB: 'Pembimbingan CB', CMB: 'Pembimbingan CMB', ASIMILASI: 'Pembimbingan Asimilasi' }[program] || 'Pembimbingan';
  }
  const tahap = Object.keys(LAYANAN_PER_TAHAP).find(t => LAYANAN_PER_TAHAP[t].includes(jenisLayanan))
    || (jenisLayanan === 'Pembimbingan' ? 'PASCA_AJUDIKASI' : null);
  if (!tahap) return { error: 'jenis_layanan tidak dikenal: ' + jenisLayanan };
  if (jenisLayanan === 'Litmas Sidang/Pengadilan') program = k.kategori === 'Anak' ? 'SIDANG' : 'PERADILAN_DEWASA';
  else if (!program) program = LAYANAN_PROGRAM[jenisLayanan];
  if (!PROGRAM_DIKENAL.includes(program)) return { error: 'program tidak dikenal: ' + program };
  const jenisLitmasKirim = b && b.jenis_litmas ? String(b.jenis_litmas).toUpperCase() : null;
  const isLitmas = jenisLayanan.startsWith('Litmas') || !!jenisLitmasKirim || ['DIVERSI_PENGADILAN', 'SIDANG', 'PERADILAN_DEWASA'].includes(program);
  const jenisLitmas = LITMAS_SPESIFIK_V134.has(jenisLayanan) ? program : (jenisLitmasKirim || (isLitmas ? program : null));
  return { jenisLayanan, tahap, program, jenisLitmas, isLitmas };
}
// Buat baris Litmas dari assign/ubah assign: deadline hari kerja dari
// hari ini (melewati Sabtu/Minggu + libur SKB, v1.16) menurut jenis
// Litmas + kategori klien. pkId = PK awal bila sudah diketahui
// (penunjukan resmi tetap lewat POST /api/tugas ber-litmas_id).
// v1.42 — nomor permintaan kosong diterbitkan pola standar
// URUT/Lit.KODE/TANGGAL/BULAN_ROMAWI/TAHUN (terbitkanNomorLitmas) di
// dalam transaksi penyimpanan barisnya; tanggal nomor dari
// tgl_permintaan kiriman yang valid, selain itu tanggal registrasi
// (hari assign). Nomor kiriman petugas dihormati apa adanya.
function buatLitmasDariLayanan(k, b, kodeLitmas, pkId) {
  const tglDiterima = hariIniLocal();
  const deadline = tambahHariKerja(tglDiterima, hariKerjaJenis(kodeLitmas, k.kategori));
  const tglPermintaan = tglISOValid(b && b.tgl_permintaan) || tglDiterima;
  return jalankanTransaksi(() => {
    const noPermintaan = (b && b.no_permintaan && String(b.no_permintaan).trim())
      || terbitkanNomorLitmas(kodeLitmas, k.kategori, tglPermintaan);
    // v1.50 — Litmas lahir tanpa PK (PK dipilih sekali di langkah
    // Penunjukan PK) dan tertaut penjamin aktif perkara ini.
    const pjLit = (b && b.penjamin_id) ? penjaminBaris(k.id, b.penjamin_id) : penjaminAktifKlien(k.id);
    const info = db.prepare('INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,deadline,pk_id,status,jenis_litmas,tgl_diterima,tgl_duapertiga,sprint_url,penjamin_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(sid(k.id), noPermintaan, (b && b.pemohon) || null, tglPermintaan, deadline, sid(pkId || null), 'Masuk', kodeLitmas, tglDiterima, (b && b.tgl_duapertiga) || null, b && b.sprint_url ? String(b.sprint_url).trim() : null, pjLit ? sid(pjLit.id) : null);
    return { litmasId: info.lastInsertRowid, deadline, noPermintaan };
  });
}

// v1.49 — jenis kedudukan satu layanan assign. Litmas memakai nama
// layanannya ('Litmas PB' = penelitian, bukan episode pembimbingan);
// Pembimbingan … memakai jenis lama 'Pembimbingan' (program yang
// membedakan PB/CB/CMB/Asimilasi, riwayat lama tetap sebanding);
// layanan kerja lain memakai nama layanannya supaya episode
// Pendampingan/Pengawasan/Kerja Sosial/After Care tidak tertukar.
function jenisKedudukanLayanan(jenisLayanan, program, isLitmas) {
  if (isLitmas) return jenisLayanan;
  if (String(jenisLayanan || '').startsWith('Pembimbingan')) return 'Pembimbingan';
  return jenisLayanan || jenisLayananDariProgram(program);
}
const PENDAMPINGAN_DARI_LAYANAN_V149 = {
  'Pendampingan Kepolisian': 'Pendampingan.Pol',
  'Pendampingan Kejaksaan': 'Pendampingan.Kjk',
  'Pendampingan Pengadilan': 'Pendampingan.PN',
  'Pendampingan Diversi Kepolisian': 'Div.Pol',
  'Pendampingan Diversi Kejaksaan': 'Div.Kjk',
  'Pendampingan Diversi Pengadilan': 'Div.PN',
};
// Validasi kebutuhan catatan kerja SEBELUM ada baris ditulis, supaya
// assign tidak setengah jadi: Kerja Sosial wajib total jam, After
// Care wajib SK Kepala + tanggal akhir (maks 6 bulan), Pengawasan
// jenisnya dari daftar resmi (bawaan Berkala tampil di wizard).
function validasiCatatanKerjaLayanan(jenisLayanan, program, b) {
  if (program === 'KERJA_SOSIAL') {
    if (b.total_jam_kerja_sosial == null || b.total_jam_kerja_sosial === '')
      return 'Pidana Kerja Sosial: total jam kerja sosial wajib diisi (8–240 jam) supaya catatan kerja sosialnya terbentuk.';
    const err = validasiKUHAP_Baru({ jenis_program: 'KERJA_SOSIAL', total_jam_kerja_sosial: b.total_jam_kerja_sosial });
    if (err) return err;
  }
  if (program === 'AFTER_CARE') {
    if (!b.no_sk_kepala || !String(b.no_sk_kepala).trim())
      return 'After Care wajib No. SK Kepala Bapas — lengkapi di Assign Layanan supaya catatan After Care-nya terbentuk.';
    const mulai = b.tgl_mulai || hariIniLocal();
    const akhir = b.tgl_akhir_after_care || b.tgl_akhir || null;
    if (!akhir) return 'After Care wajib tanggal akhir (maks 6 bulan dari tanggal mulai).';
    if (akhir > tambahBulanKalender(mulai, 6)) return 'After Care maksimal 6 bulan dari tanggal mulai.';
    if (akhir < mulai) return 'Tanggal akhir After Care tidak boleh sebelum tanggal mulai.';
  }
  if (program === 'PENGAWASAN' && b.jenis_pengawasan && !JENIS_PENGAWASAN.includes(b.jenis_pengawasan))
    return 'Jenis pengawasan harus Berkala, Insidentil, Berbasis Risiko, atau Terpadu.';
  return null;
}
// v1.49 — assign membuat catatan menu kerja terkait, tertaut
// kedudukan episode ini, tanpa dobel bila assign diulang: baris
// tertaut kedudukan ini dipakai ulang; baris lama sejenis yang belum
// tertaut (dibuat manual sebelum v1.49) ditautkan, bukan digandakan.
function pastikanCatatanKerjaLayanan(k, b, jenisLayanan, program, kedudukanId, userId) {
  const hasil = { pendampingan_id: null, pengawasan_id: null, kerja_sosial_id: null, after_care_id: null };
  const pkId = null; // v1.50 catatan layanan lahir tanpa PK; Penunjukan PK mengisinya
  const bersih = (v) => (v === undefined || v === null || String(v).trim() === '' ? null : String(v).trim());
  try {
    if (program === 'PENDAMPINGAN' && PENDAMPINGAN_DARI_LAYANAN_V149[jenisLayanan]) {
      const jenisPd = PENDAMPINGAN_DARI_LAYANAN_V149[jenisLayanan];
      let row = db.prepare('SELECT * FROM pendampingan WHERE kedudukan_id=? AND arsip_pada IS NULL ORDER BY id DESC LIMIT 1').get(sid(kedudukanId));
      if (!row) row = db.prepare("SELECT * FROM pendampingan WHERE klien_id IN (?, ?||'.0') AND jenis=? AND kedudukan_id IS NULL AND status='Berjalan' AND arsip_pada IS NULL ORDER BY id DESC LIMIT 1").get(sid(k.id), sid(k.id), jenisPd);
      if (row) {
        db.prepare('UPDATE pendampingan SET kedudukan_id=?, pk_id=COALESCE(?,pk_id) WHERE id=?').run(sid(kedudukanId), pkId, row.id);
        hasil.pendampingan_id = row.id;
      } else {
        const info = db.prepare(`INSERT INTO pendampingan (klien_id,kedudukan_id,jenis,no_surat_masuk,tgl_surat_masuk,tgl_registrasi,tgl_pendampingan,asal_permintaan,pasal,perkara_utama,tindak_pidana,pk_id,status,created_by)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?, 'Berjalan', ?)`)
          .run(sid(k.id), sid(kedudukanId), jenisPd, bersih(b.no_surat_masuk), bersih(b.tgl_surat_masuk),
            hariIniLocal(), bersih(b.tgl_pendampingan) || b.tgl_mulai || hariIniLocal(),
            bersih(b.asal_permintaan) || bersih(b.pemohon), bersih(b.pasal), bersih(b.perkara_utama),
            bersih(b.tindak_pidana), pkId, sid(userId));
        hasil.pendampingan_id = info.lastInsertRowid;
      }
    } else if (program === 'PENGAWASAN') {
      let row = db.prepare('SELECT * FROM pengawasan WHERE kedudukan_id=? ORDER BY id DESC LIMIT 1').get(sid(kedudukanId));
      if (!row) row = db.prepare("SELECT * FROM pengawasan WHERE klien_id IN (?, ?||'.0') AND kedudukan_id IS NULL AND status='Aktif' ORDER BY id DESC LIMIT 1").get(sid(k.id), sid(k.id));
      if (row) {
        db.prepare('UPDATE pengawasan SET kedudukan_id=?, pk_id=COALESCE(?,pk_id) WHERE id=?').run(sid(kedudukanId), pkId, row.id);
        hasil.pengawasan_id = row.id;
      } else {
        let risiko = bersih(b.risiko_saat);
        if (!risiko) {
          const klas = db.prepare('SELECT tingkat FROM klasifikasi_risiko WHERE klien_id=? ORDER BY id DESC LIMIT 1').get(k.id);
          if (klas) risiko = klas.tingkat;
          else if (k.asesmen_risiko) { const m = String(k.asesmen_risiko).match(/tinggi|sedang|rendah/i); if (m) risiko = m[0].charAt(0).toUpperCase() + m[0].slice(1).toLowerCase(); }
        }
        const info = db.prepare('INSERT INTO pengawasan (klien_id,kedudukan_id,jenis_pengawasan,judul,risiko_saat,tgl_mulai,pk_id,created_by) VALUES (?,?,?,?,?,?,?,?)')
          .run(sid(k.id), sid(kedudukanId), b.jenis_pengawasan || 'Berkala', bersih(b.judul_pengawasan) || jenisLayanan, risiko, b.tgl_mulai || hariIniLocal(), pkId, sid(userId));
        hasil.pengawasan_id = info.lastInsertRowid;
      }
    } else if (program === 'KERJA_SOSIAL') {
      let row = db.prepare('SELECT * FROM kerja_sosial WHERE kedudukan_id=? ORDER BY id DESC LIMIT 1').get(sid(kedudukanId));
      if (!row) row = db.prepare("SELECT * FROM kerja_sosial WHERE klien_id IN (?, ?||'.0') AND kedudukan_id IS NULL AND status='Berjalan' ORDER BY id DESC LIMIT 1").get(sid(k.id), sid(k.id));
      if (row) {
        db.prepare('UPDATE kerja_sosial SET kedudukan_id=?, total_jam=?, mitra_id=COALESCE(?,mitra_id) WHERE id=?')
          .run(sid(kedudukanId), Number(b.total_jam_kerja_sosial), sid(b.mitra_id), row.id);
        hasil.kerja_sosial_id = row.id;
      } else {
        const info = db.prepare('INSERT INTO kerja_sosial (klien_id,kedudukan_id,mitra_id,total_jam,jam_selesai,tgl_mulai) VALUES (?,?,?,?,0,?)')
          .run(sid(k.id), sid(kedudukanId), sid(b.mitra_id), Number(b.total_jam_kerja_sosial), b.tgl_mulai || hariIniLocal());
        hasil.kerja_sosial_id = info.lastInsertRowid;
      }
    } else if (program === 'AFTER_CARE') {
      const mulai = b.tgl_mulai || hariIniLocal();
      const akhir = b.tgl_akhir_after_care || b.tgl_akhir;
      let row = db.prepare('SELECT * FROM after_care WHERE kedudukan_id=? ORDER BY id DESC LIMIT 1').get(sid(kedudukanId));
      if (!row) row = db.prepare("SELECT * FROM after_care WHERE klien_id IN (?, ?||'.0') AND kedudukan_id IS NULL AND status='Aktif' ORDER BY id DESC LIMIT 1").get(sid(k.id), sid(k.id));
      if (row) {
        db.prepare('UPDATE after_care SET kedudukan_id=?, tgl_mulai=?, tgl_akhir=?, no_sk_kepala=?, pk_id=COALESCE(?,pk_id), catatan_khusus=COALESCE(?,catatan_khusus) WHERE id=?')
          .run(sid(kedudukanId), mulai, akhir, String(b.no_sk_kepala).trim(), pkId, bersih(b.catatan_khusus), row.id);
        hasil.after_care_id = row.id;
      } else {
        const info = db.prepare("INSERT INTO after_care (klien_id,kedudukan_id,tgl_mulai,tgl_akhir,no_sk_kepala,pk_id,catatan_khusus,status,created_by) VALUES (?,?,?,?,?,?,?,'Aktif',?)")
          .run(sid(k.id), sid(kedudukanId), mulai, akhir, String(b.no_sk_kepala).trim(), pkId, bersih(b.catatan_khusus), sid(userId));
        hasil.after_care_id = info.lastInsertRowid;
      }
    }
  } catch (e) { console.log('v1.49 catatan kerja layanan dilewati:', e.message); }
  return hasil;
}
// Ubah assign sebelum berjalan: catatan kerja jenis lama yang belum
// ada aktivitasnya dibersihkan (tercatat di audit pemanggil), yang
// sudah berjalan tidak disentuh.
function bersihkanCatatanKerjaLama(kedudukanId, programBaru) {
  const catatan = [];
  try {
    if (programBaru !== 'PENDAMPINGAN') {
      const rows = db.prepare("SELECT id FROM pendampingan WHERE kedudukan_id=? AND status='Berjalan' AND (hasil IS NULL OR TRIM(hasil)='')").all(sid(kedudukanId));
      for (const r of rows) db.prepare('DELETE FROM pendampingan WHERE id=?').run(r.id);
      if (rows.length) catatan.push(`${rows.length} catatan pendampingan yang belum berjalan dihapus`);
    }
    if (programBaru !== 'PENGAWASAN') {
      const rows = db.prepare(`SELECT id FROM pengawasan WHERE kedudukan_id=? AND status='Aktif'
        AND langkah_persiapan<>'Selesai' AND langkah_lapangan<>'Selesai' AND langkah_pencatatan<>'Selesai'
        AND langkah_pelaporan<>'Selesai' AND langkah_monitoring<>'Selesai'`).all(sid(kedudukanId));
      for (const r of rows) db.prepare('DELETE FROM pengawasan WHERE id=?').run(r.id);
      if (rows.length) catatan.push(`${rows.length} catatan pengawasan yang belum berjalan dihapus`);
    }
    if (programBaru !== 'KERJA_SOSIAL') {
      const rows = db.prepare("SELECT id FROM kerja_sosial WHERE kedudukan_id=? AND status='Berjalan' AND COALESCE(jam_selesai,0)=0").all(sid(kedudukanId));
      for (const r of rows) db.prepare('DELETE FROM kerja_sosial WHERE id=?').run(r.id);
      if (rows.length) catatan.push(`${rows.length} baris kerja sosial yang belum berjalan dihapus`);
    }
    if (programBaru !== 'AFTER_CARE') {
      const rows = db.prepare("SELECT id FROM after_care WHERE kedudukan_id=? AND status='Aktif'").all(sid(kedudukanId));
      for (const r of rows) db.prepare('DELETE FROM after_care WHERE id=?').run(r.id);
      if (rows.length) catatan.push(`${rows.length} catatan After Care yang belum berjalan dihapus`);
    }
  } catch (e) { /* abaikan */ }
  return catatan;
}
app.post('/api/klien/:id/layanan', requireAuth, requireRegistrasi('registrasi', 'buat'), (req, res) => { // v1.47 assign layanan hanya Bagian Registrasi/Admin TU
  if (tolakKlienTerarsip(req, res, req.params.id, 'assign layanan')) return;
  const k = getKlienUntukRegistrasi(req.user, req.params.id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  if (k.arsip_pada) return res.status(409).json({ error: 'Klien ini terarsip — pulihkan dulu dari menu Arsip sebelum assign layanan.' });
  const b = req.body || {};
  // v1.22 §2.5: `tahap` kiriman klien DIABAIKAN — tahap diturunkan dari
  // jenis layanan yang dipilih (dan tahap kedudukan dari keadaan).
  // dasar_hukum_* TIDAK LAGI diterima di sini (Q3: dasar hukum hidup di
  // registrasi) — field itu diabaikan bila dikirim.
  const tafsir = tafsirJenisLayanan(k, b);
  if (tafsir.error) return res.status(400).json({ error: tafsir.error });
  const { jenisLayanan, tahap, program, jenisLitmas, isLitmas } = tafsir;
  // Validasi di depan (sebelum ada baris yang ditulis): kebutuhan
  // catatan kerja layanan ini (jam kerja sosial / SK After Care).
  const errCatatan = validasiCatatanKerjaLayanan(jenisLayanan, program, b);
  if (errCatatan) return res.status(400).json({ error: errCatatan });
  // v1.50 — pk_id kiriman Assign Layanan DIABAIKAN: PK dipilih
  // sekali di langkah Penunjukan PK & Tugas. penjamin_id kiriman
  // (bila ada) harus penjamin klien ini.
  if (b.penjamin_id && !penjaminBaris(k.id, b.penjamin_id)) {
    return res.status(400).json({ error: 'Penjamin yang dipilih bukan penjamin klien ini — pilih penjamin aktif/riwayat klien ini di langkah Penjamin.' });
  }
  // v1.22 — validasi registrasi B1 di depan (sebelum kedudukan dibuat):
  // registrasi harus ada dan milik klien ini.
  let regB1 = null;
  if (b.registrasi_id !== undefined && b.registrasi_id !== null && b.registrasi_id !== '') {
    regB1 = db.prepare('SELECT * FROM registrasi WHERE id=?').get(Number(b.registrasi_id));
    if (!regB1) return res.status(400).json({ error: 'registrasi_id tidak ditemukan' });
    if (regB1.klien_id && Number(regB1.klien_id) !== Number(k.id)) return res.status(400).json({ error: 'Registrasi bukan milik klien ini' });
  }
  const errV130Lay = validasiLitmasV130(b);
  if (errV130Lay) return res.status(400).json({ error: errV130Lay });
  const errTahapan = validasiTahapanPidana(b);
  if (errTahapan) return res.status(400).json({ error: errTahapan });
  // v1.47 — assign pembimbingan wajib registrasi berdasar hukum/SK
  // tertaut (wizard mengirim registrasi_id; server memvalidasinya).
  if (adalahAssignPembimbingan(jenisLayanan)) {
    const cekDh = registrasiDasarHukum(k.id, b.registrasi_id);
    if (cekDh.error) return res.status(400).json({ error: cekDh.error });
    regB1 = cekDh.reg;
  }
  // (a) Kedudukan hukum — logika SAMA seperti POST /api/klien/:id/kedudukan:
  // satu kedudukan Aktif (yang lama ditutup) + sinkron klien via aktifkanKedudukan.
  // v1.4 koreksi verifikasi integrasi: POST /api/klien sudah membuat kedudukan
  // awal (program yang sama, tahap yang sama) saat klien didaftarkan. Bila
  // kedudukan Aktif itu sudah ada, PAKAI ULANG — jangan buat baris duplikat
  // yang langsung menutup baris awal (riwayat jadi ganda).
  // v1.34 — kedudukan Litmas berjenis nama layanannya sendiri
  // ('Litmas PB' dsb.), bukan 'Pembimbingan': Litmas PB adalah
  // penelitian usulan PB, bukan pembimbingan yang berjalan, dan
  // episodePembimbinganSQL membedakannya dari jenis ini.
  const jenisKed = jenisKedudukanLayanan(jenisLayanan, program, isLitmas);
  // Pakai ulang hanya episode yang sama persis (program + tahap +
  // jenis): Litmas PB tidak menimpa Pembimbingan PB dan sebaliknya.
  // Kedudukan awal dari pendaftaran klien berjenis lama
  // 'Pembimbingan' untuk program kerja (Pendampingan/Pengawasan/
  // Kerja Sosial/After Care) juga dipakai ulang lalu jenisnya
  // diselaraskan, supaya tidak ada episode ganda.
  const kedAktifSama = db.prepare(`SELECT * FROM kedudukan_hukum WHERE arsip_pada IS NULL
    AND klien_id IN (?, ?||'.0') AND program=? AND ${tahapTurunanSQL('kedudukan_hukum')}=? AND status='Aktif'
    AND (jenis=? OR (jenis='Pembimbingan' AND program IN ('PENDAMPINGAN','PENGAWASAN','KERJA_SOSIAL','AFTER_CARE')))
    ORDER BY id DESC LIMIT 1`).get(sid(k.id), sid(k.id), program, tahap, jenisKed);
  let kedudukanId, kedudukanBaru;
  if (kedAktifSama) {
    kedudukanId = kedAktifSama.id;
    kedudukanBaru = false;
    db.prepare('UPDATE kedudukan_hukum SET jenis=?, tgl_mulai=COALESCE(?,tgl_mulai), tgl_akhir=COALESCE(?,tgl_akhir) WHERE id=?')
      .run(jenisKed, b.tgl_mulai || null, b.tgl_akhir || null, kedudukanId);
    aktifkanKedudukan(k, { tahap, jenis: jenisKed, program }, req.user.id);
  } else {
    const infoKed = db.prepare('INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,tgl_mulai,tgl_akhir,pk_id,status,created_by) VALUES (?,?,?,?,?,?,?,?,?)')
      .run(sid(k.id), tahap, jenisKed, program, b.tgl_mulai || null, b.tgl_akhir || null, null, 'Aktif', sid(req.user.id));
    // v1.49 — satu klien bisa punya beberapa layanan berjalan
    // sekaligus (mis. Pendampingan Diversi + Litmas Diversi):
    // assign baru TIDAK menutup layanan Aktif lain.
    aktifkanKedudukan(k, { tahap, jenis: jenisKed, program }, req.user.id);
    kedudukanId = infoKed.lastInsertRowid;
    kedudukanBaru = true;
  }
  // v1.48 — tahapan pidana manual dari surat Lapas (tidak dihitung
  // otomatis). Ekspirasi juga menjadi tgl_akhir kedudukan (akhir masa
  // pidana = akhir pembimbingan) supaya status turunan tetap benar;
  // tgl_mulai kedudukan tetap tanggal mulai layanan/pembimbingan.
  try {
    db.prepare(`UPDATE kedudukan_hukum SET
      tgl_mulai_ditahan=COALESCE(?,tgl_mulai_ditahan), tgl_sepertiga=COALESCE(?,tgl_sepertiga),
      tgl_setengah=COALESCE(?,tgl_setengah), tgl_duapertiga=COALESCE(?,tgl_duapertiga),
      tgl_ekspirasi=COALESCE(?,tgl_ekspirasi), tgl_akhir=COALESCE(?,tgl_akhir) WHERE id=?`)
      .run(b.tgl_mulai_ditahan || null, b.tgl_sepertiga || null, b.tgl_setengah || null,
        b.tgl_duapertiga || null, b.tgl_ekspirasi || null, b.tgl_ekspirasi || b.tgl_akhir || null, kedudukanId);
  } catch (e) { /* abaikan */ }
  // v1.52 — cermin klien.status tidak lagi ditulis saat assign.
  // v1.22 — layanan dari registrasi B1: isi registrasi.kedudukan_id
  // (tautan episode untuk dasar hukum, §3.7) + ikat ke alur B-nya
  // (baris alur yang dibuat saat registrasi — dipakai ulang, §1.2).
  if (regB1) {
    db.prepare('UPDATE registrasi SET kedudukan_id=?, klien_id=COALESCE(klien_id,?) WHERE id=?').run(sid(kedudukanId), sid(k.id), regB1.id);
    sinkronTahapRegistrasi(regB1.id, req.user.id); // v1.48 assign layanan -> LAYANAN
    try { db.prepare('UPDATE alur_kasus SET kedudukan_id=? WHERE registrasi_id=? AND kedudukan_id IS NULL').run(sid(kedudukanId), sid(regB1.id)); } catch (e) { /* abaikan */ }
  }
  // v1.52 — tahap kedudukan turunan saat dibaca, tidak ditulis ulang.
  // (b) Litmas — deadline otomatis hari kerja (v1.16) menurut jenis
  // Litmas + kategori klien; no_permintaan kosong = pola standar v1.42.
  let litmasId = null, deadlineLitmas = null;
  if (isLitmas) {
    // Assign ulang episode yang sama tidak menggandakan Litmas:
    // Litmas Masuk/Diproses sejenis yang tertaut episode ini
    // (lewat alur) dipakai ulang.
    const litmasAda = !kedudukanBaru && db.prepare(`SELECT l.* FROM alur_kasus a JOIN litmas l ON l.id=CAST(a.litmas_id AS INTEGER)
      WHERE a.kedudukan_id IN (?, ?||'.0') AND l.jenis_litmas=? AND l.status IN ('Masuk','Diproses') AND l.arsip_pada IS NULL
      ORDER BY l.id DESC LIMIT 1`).get(sid(kedudukanId), sid(kedudukanId), jenisLitmas || program);
    if (litmasAda) { litmasId = litmasAda.id; deadlineLitmas = litmasAda.deadline; }
    else {
      const dibuat = buatLitmasDariLayanan(k, b, jenisLitmas || program, null);
      litmasId = dibuat.litmasId;
      deadlineLitmas = dibuat.deadline;
    }
  }
  // (c) Pembimbingan/Pengawasan -> jadwal pengenalan; Kerja Sosial -> baris kerja_sosial.
  let jadwalId = null;
  if (adalahAssignPembimbingan(jenisLayanan) || program === 'PENGAWASAN') {
    const tglJad = b.tgl_mulai || hariIniLocal();
    const jadAda = db.prepare("SELECT id FROM jadwal WHERE klien_id IN (?, ?||'.0') AND jenis IN ('Pengenalan Pembimbingan','Pendampingan') AND keterangan='Pengenalan bimbingan' AND tanggal=? AND status='Terjadwal' ORDER BY id DESC LIMIT 1").get(sid(k.id), sid(k.id), tglJad);
    if (jadAda) jadwalId = jadAda.id;
    else {
      const infoJad = db.prepare("INSERT INTO jadwal (klien_id,jenis,tanggal,keterangan,status,created_by) VALUES (?,?,?,?,'Terjadwal',?)")
        .run(sid(k.id), 'Pendampingan', tglJad, 'Pengenalan bimbingan', sid(req.user.id));
      jadwalId = infoJad.lastInsertRowid;
    }
    // v1.48 — tanggal pengenalan dicatat otomatis dari jadwalnya.
    try { db.prepare('UPDATE klien SET tgl_pengenalan=COALESCE(tgl_pengenalan,?) WHERE id=?').run(b.tgl_mulai || hariIniLocal(), k.id); } catch (e) { /* abaikan */ }
  }
  // v1.49 — catatan menu kerja terkait (Pendampingan/Pengawasan/
  // Kerja Sosial/After Care) lahir bersama assign ini.
  const catatanKerja = pastikanCatatanKerjaLayanan(k, b, jenisLayanan, program, kedudukanId, req.user.id);
  // (d) Pidana Pengawasan: batas lapor diri = pemberitahuan putusan + 7 hari
  // kalender (SE 208), bila belum terisi.
  if (program === 'PENGAWASAN' && b.tgl_pemberitahuan_putusan) {
    const segar = db.prepare('SELECT tgl_batas_lapor_diri FROM klien WHERE id=?').get(k.id);
    db.prepare('UPDATE klien SET tgl_pemberitahuan_putusan=?, tgl_batas_lapor_diri=? WHERE id=?')
      .run(b.tgl_pemberitahuan_putusan, segar.tgl_batas_lapor_diri || tambahHariKalender(b.tgl_pemberitahuan_putusan, 7), k.id);
  }
  // v1.50 — episode ini tertaut penjamin aktif perkara ini (atau
  // penjamin terpilih kiriman); salinan penjamin lama tidak ditulis.
  const pjEpisode = b.penjamin_id
    ? tautkanPenjaminEpisode({ klienId: k.id, penjaminId: b.penjamin_id, litmasId, kedudukanId })
    : (() => { const aktif = penjaminAktifKlien(k.id); return aktif ? tautkanPenjaminEpisode({ klienId: k.id, penjaminId: aktif.id, litmasId, kedudukanId, aktifkan: false }) : null; })();
  logAkt(k.id, req.user.id, 'Layanan didaftarkan', `${jenisLayanan} (${program}, ${tahap})` + (kedudukanBaru ? '' : ' — kedudukan aktif yang sama dipakai ulang') + (litmasId ? ` — Litmas #${litmasId}, deadline ${deadlineLitmas}` : ''));
  // v1.11 — layanan di-assign → alur ke LAYANAN (Litmas + kedudukan diikat).
  try {
    // Satu layanan = satu alur: alur layanan lain yang masih
    // berjalan tidak dipakai ulang untuk layanan baru ini.
    let alurL = db.prepare("SELECT * FROM alur_kasus WHERE kedudukan_id IN (?, ?||'.0') AND status='BERJALAN' ORDER BY id DESC LIMIT 1").get(sid(kedudukanId), sid(kedudukanId)) || null;
    if (!alurL && regB1) alurL = db.prepare("SELECT * FROM alur_kasus WHERE registrasi_id=? AND status='BERJALAN' AND (kedudukan_id IS NULL OR kedudukan_id IN (?, ?||'.0')) ORDER BY id DESC LIMIT 1").get(sid(regB1.id), sid(kedudukanId), sid(kedudukanId)) || null;
    if (!alurL && !kedudukanBaru) alurL = cariAlurTerbuka(k.id, litmasId);
    if (alurL && alurL.kedudukan_id && Number(alurL.kedudukan_id) !== Number(kedudukanId)) alurL = null;
    if (alurL) {
      if (!alurL.litmas_id && litmasId) db.prepare('UPDATE alur_kasus SET litmas_id=? WHERE id=?').run(sid(litmasId), alurL.id);
      if (!alurL.kedudukan_id && kedudukanId) db.prepare('UPDATE alur_kasus SET kedudukan_id=? WHERE id=?').run(sid(kedudukanId), alurL.id);
      if (ALUR_TAHAP_AWAL.includes(alurL.tahap)) {
        setTahapAlur(alurL.id, 'LAYANAN', { eventJenis: 'LAYANAN', judul: `Layanan di-assign: ${jenisLayanan}`, catatan: `${jenisLayanan} (${program}, ${tahap})${litmasId ? ` — Litmas #${litmasId}, deadline ${deadlineLitmas}` : ''}`, actorId: req.user.id, refTabel: litmasId ? 'litmas' : 'kedudukan_hukum', refId: litmasId || kedudukanId });
      } else if (litmasId) {
        catatAlur(alurL.id, { jenis: 'LAYANAN', judul: `Layanan di-assign: ${jenisLayanan}`, catatan: `${jenisLayanan} (${program}, ${tahap}) — Litmas #${litmasId}`, actorId: req.user.id, refTabel: 'litmas', refId: litmasId });
      }
    } else {
      buatAlur({ klien_id: k.id, kedudukan_id: kedudukanId, litmas_id: litmasId, jenis_usulan: program, tahap: 'LAYANAN', pk_id: null, actorId: req.user.id, eventJenis: 'LAYANAN', eventJudul: `Layanan di-assign: ${jenisLayanan}`, eventCatatan: `${jenisLayanan} (${program}, ${tahap})${litmasId ? ` — Litmas #${litmasId}, deadline ${deadlineLitmas}` : ''}` });
    }
  } catch (e) { console.log('v1.11 alur (layanan) dilewati:', e.message); }
  res.json({ ok: true, kedudukan_id: kedudukanId, kedudukan_baru: kedudukanBaru, litmas_id: litmasId, penjamin_id: pjEpisode ? pjEpisode.id : null, jadwal_id: jadwalId, ...catatanKerja, jenis_layanan: jenisLayanan, program, tahap, deadline: deadlineLitmas });
});

// v1.34 — Ubah Assign Layanan (khusus Bagian Registrasi).
// Kasus Fayhsa 12 Des 2026: layanan terlanjur di-assign Pembimbingan
// padahal seharusnya Litmas PB Pasca-Ajudikasi, dan tidak ada jalan
// membetulkannya. Aturan: assign yang BELUM berjalan (PK belum
// ditunjuk lewat tugas, surat tugas/sprint belum terbit, Litmas masih
// Masuk, kedudukan masih Aktif dan bukan riwayat impor) boleh diubah
// jenis layanan/programnya di tempat — kedudukan yang sama diperbarui,
// baris Litmas dibuat/diperbarui/dihapus mengikuti jenis baru, artefak
// assign lama yang belum berjalan (jadwal pengenalan, baris kerja
// sosial) dibersihkan, dan semuanya tercatat di aktivitas + alur_event
// (penghapusan Litmas salah assign pun tercatat nomor + jenisnya,
// bukan hilang diam-diam). Sesudah alur berjalan perubahan DITOLAK
// (409) dengan arahan assign layanan baru; riwayat lama utuh.
// Gerbang peran sama seperti assign: matriks registrasi 'ubah' +
// OPERATOR_REGISTRASI, peran lama KEPALA/KASI/KASUBSI_REGISTRASI/
// ADMIN_TU. PK tidak bisa (matriks registrasi PK ubah=0).
function labelAssignLama(ked, litmasTertaut) {
  if (ked.jenis && String(ked.jenis).startsWith('Litmas')) return ked.jenis;
  if (litmasTertaut) return 'Litmas ' + (litmasTertaut.jenis_litmas || ked.program || '');
  return `${ked.jenis || 'Layanan'}${ked.program ? ' ' + ked.program : ''}`;
}
app.put('/api/klien/:id/layanan/:kedudukanId', requireAuth, requireRegistrasi('registrasi', 'ubah'), (req, res) => { // v1.47 ubah assign hanya Bagian Registrasi/Admin TU
  if (tolakKlienTerarsip(req, res, req.params.id, 'mengubah assign layanan')) return;
  const k = getKlienUntukRegistrasi(req.user, req.params.id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  const b = req.body || {};
  const ked = db.prepare("SELECT * FROM kedudukan_hukum WHERE id=? AND klien_id IN (?, ?||'.0')").get(req.params.kedudukanId, sid(k.id), sid(k.id));
  if (!ked) return res.status(404).json({ error: 'Assign layanan tidak ditemukan untuk klien ini' });
  if (k.arsip_pada) return res.status(409).json({ error: 'Klien ini terarsip — pulihkan dulu dari menu Arsip sebelum mengubah assign layanan.' });
  if (ked.arsip_pada) return res.status(409).json({ error: 'Assign layanan ini terarsip — pulihkan dulu dari menu Arsip sebelum mengubahnya.' });
  const tafsir = tafsirJenisLayanan(k, b);
  if (tafsir.error) return res.status(400).json({ error: tafsir.error });
  const { jenisLayanan, tahap, program, jenisLitmas, isLitmas } = tafsir;
  // v1.50 (verifier) — penjamin terpilih harus milik klien ini,
  // ditolak di depan (bukan diam-diam diabaikan sesudah ubah assign).
  if (b.penjamin_id && !penjaminBaris(k.id, b.penjamin_id)) {
    return res.status(400).json({ error: 'Penjamin yang dipilih bukan penjamin klien ini — pilih penjamin aktif/riwayat klien ini di langkah Penjamin.' });
  }
  const errCatatanUbah = validasiCatatanKerjaLayanan(jenisLayanan, program, { ...b, tgl_mulai: b.tgl_mulai || ked.tgl_mulai });
  if (errCatatanUbah) return res.status(400).json({ error: errCatatanUbah });
  const errV130 = validasiLitmasV130(b);
  if (errV130) return res.status(400).json({ error: errV130 });
  const errTahapanUbah = validasiTahapanPidana(b, ked);
  if (errTahapanUbah) return res.status(400).json({ error: errTahapanUbah });

  // Alur + Litmas tertaut assign ini (tautan utama lewat alur_kasus;
  // cadangan: Litmas Masuk sejenis yang dibuat sejak kedudukan ini).
  let alur = db.prepare("SELECT * FROM alur_kasus WHERE kedudukan_id IN (?, ?||'.0') AND status='BERJALAN' ORDER BY id DESC LIMIT 1").get(sid(ked.id), sid(ked.id)) || null;
  let litmasLama = null;
  if (alur && alur.litmas_id) litmasLama = db.prepare('SELECT * FROM litmas WHERE id=?').get(alur.litmas_id) || null;
  if (!litmasLama && ked.jenis && String(ked.jenis).startsWith('Litmas')) {
    // created_at kedudukan bisa NULL di DB legacy (tabel hasil ekspor
    // tanpa default) — jangkar tanggal jatuh ke tgl_mulai / hari ini
    // supaya perbandingan tanggal tidak menghasilkan NULL.
    const jangkarKed = String(ked.created_at || ked.tgl_mulai || hariIniLocal()).slice(0, 10);
    litmasLama = db.prepare("SELECT * FROM litmas WHERE klien_id IN (?, ?||'.0') AND jenis_litmas=? AND status='Masuk' AND arsip_pada IS NULL AND date(created_at) >= date(?) ORDER BY id DESC LIMIT 1")
      .get(sid(k.id), sid(k.id), ked.program, jangkarKed) || null;
  }
  if (!alur && litmasLama) alur = cariAlurTerbuka(k.id, litmasLama.id);

  // --- Gerbang "sudah berjalan" / riwayat: tolak, jangan utak-atik. ---
  const tolak = (pesan) => res.status(409).json({ error: pesan + ' Riwayat lama tetap utuh — assign layanan baru bila memang perlu layanan lain.' });
  if (ked.status !== 'Aktif')
    return tolak('Assign layanan ini sudah tidak aktif (kedudukan sudah ditutup) sehingga tidak bisa diubah.');
  if (ked.legacy_json || ked.no_register_lama)
    return tolak('Kedudukan ini adalah riwayat lama sehingga tidak bisa diubah.');
  const adaBaris = (sql, ...params) => { try { return !!db.prepare(sql).get(...params); } catch (e) { return false; } };
  const tugasAda = adaBaris("SELECT 1 AS ada FROM tugas_pk WHERE kedudukan_id IN (?, ?||'.0') LIMIT 1", sid(ked.id), sid(ked.id))
    || (litmasLama && adaBaris("SELECT 1 AS ada FROM tugas_pk WHERE litmas_id IN (?, ?||'.0') LIMIT 1", sid(litmasLama.id), sid(litmasLama.id)))
    || (alur && adaBaris("SELECT 1 AS ada FROM tugas_pk WHERE alur_id IN (?, ?||'.0') LIMIT 1", sid(alur.id), sid(alur.id)));
  if (tugasAda)
    return tolak('Assign layanan ini sudah berjalan: PK sudah ditunjuk sehingga jenis layanannya tidak bisa diubah.');
  if (alur && !ALUR_TAHAP_AWAL.includes(tahapAlurTurunan(alur)))
    return tolak('Assign layanan ini sudah berjalan: alurnya sudah melewati tahap assign layanan sehingga jenis layanannya tidak bisa diubah.');
  if (alur && adaBaris("SELECT 1 AS ada FROM surat_tugas WHERE alur_id IN (?, ?||'.0') LIMIT 1", sid(alur.id), sid(alur.id)))
    return tolak('Assign layanan ini sudah berjalan: surat tugas sudah terbit sehingga jenis layanannya tidak bisa diubah.');
  if (alur && adaBaris("SELECT 1 AS ada FROM bukti_pelaksanaan WHERE alur_id IN (?, ?||'.0') LIMIT 1", sid(alur.id), sid(alur.id)))
    return tolak('Assign layanan ini sudah berjalan: pelaksanaan sudah tercatat sehingga jenis layanannya tidak bisa diubah.');
  if (litmasLama) {
    if (litmasLama.status !== 'Masuk' || litmasLama.siap_review || litmasLama.legacy_json)
      return tolak('Litmas pada assign ini sudah diproses sehingga jenis layanannya tidak bisa diubah.');
    const litmasBerjalan = ['surat_perintah', 'pengingat_log', 'anev_litmas', 'anev_penugasan', 'sidang_klien', 'finalisasi_laporan', 'dokumen']
      .some(t => adaBaris(`SELECT 1 AS ada FROM ${t} WHERE litmas_id IN (?, ?||'.0') LIMIT 1`, sid(litmasLama.id), sid(litmasLama.id)));
    if (litmasBerjalan)
      return tolak('Assign layanan ini sudah berjalan: surat perintah/pengingat atau proses Litmas sudah terbit sehingga jenis layanannya tidak bisa diubah.');
  }
  const regTertaut = db.prepare('SELECT * FROM registrasi WHERE kedudukan_id=? ORDER BY id DESC LIMIT 1').get(ked.id) || null;
  if (regTertaut && (regTertaut.tahap === 'PK_DITUGASKAN' || regTertaut.tahap === 'SELESAI'))
    return tolak('Registrasi untuk assign ini sudah selesai / PK sudah ditugaskan sehingga jenis layanannya tidak bisa diubah.');
  // v1.47 — mengubah assign menjadi pembimbingan wajib dasar hukum/SK
  // tertaut (registrasi kiriman, atau registrasi tertaut kedudukan ini
  // yang sudah berdasar hukum).
  if (adalahAssignPembimbingan(jenisLayanan)) {
    const cekDh = registrasiDasarHukum(k.id, b.registrasi_id || (regTertaut && regTertaut.id));
    if (cekDh.error) return res.status(400).json({ error: cekDh.error });
    if (b.registrasi_id) {
      db.prepare('UPDATE registrasi SET kedudukan_id=?, klien_id=COALESCE(klien_id,?) WHERE id=?')
        .run(sid(ked.id), sid(k.id), cekDh.reg.id);
    }
  }

  const labelLama = labelAssignLama(ked, litmasLama);
  const jenisKed = jenisKedudukanLayanan(jenisLayanan, program, isLitmas);
  const hasil = jalankanTransaksi(() => {
    const catatanArtefak = [];
    // (a) Baris Litmas mengikuti jenis baru.
    let litmasId = null, deadlineLitmas = null;
    if (isLitmas && litmasLama) {
      const tglAcuan = litmasLama.tgl_diterima || litmasLama.tgl_permintaan || hariIniLocal();
      deadlineLitmas = tambahHariKerja(tglAcuan, hariKerjaJenis(jenisLitmas || program, k.kategori));
      db.prepare('UPDATE litmas SET jenis_litmas=?, deadline=?, no_permintaan=COALESCE(?,no_permintaan), pemohon=COALESCE(?,pemohon), tgl_duapertiga=COALESCE(?,tgl_duapertiga), sprint_url=COALESCE(?,sprint_url) WHERE id=?')
        .run(jenisLitmas || program, deadlineLitmas, b.no_permintaan || null, b.pemohon || null, b.tgl_duapertiga || null, b.sprint_url ? String(b.sprint_url).trim() : null, litmasLama.id);
      litmasId = litmasLama.id;
    } else if (isLitmas) {
      const dibuat = buatLitmasDariLayanan(k, b, jenisLitmas || program, null);
      litmasId = dibuat.litmasId;
      deadlineLitmas = dibuat.deadline;
      catatanArtefak.push(`Litmas ${jenisLitmas || program} dibuat (${dibuat.noPermintaan}, deadline ${deadlineLitmas})`);
    } else if (litmasLama) {
      // Litmas salah assign yang belum ditunjuk PK: barisnya dihapus
      // supaya tidak mengotori status/jalur klien, tetapi nomor +
      // jenisnya tercatat di audit di bawah (bukan hilang diam-diam).
      if (alur) db.prepare('UPDATE alur_kasus SET litmas_id=NULL WHERE id=?').run(alur.id);
      db.prepare('DELETE FROM litmas WHERE id=?').run(litmasLama.id);
      catatanArtefak.push(`Litmas ${litmasLama.jenis_litmas || ''} ${litmasLama.no_permintaan || ''} yang belum ditunjuk PK dihapus`.trim());
    }
    // (b) Jadwal pengenalan mengikuti jenis baru.
    const perluJadwal = adalahAssignPembimbingan(jenisLayanan) || program === 'PENGAWASAN';
    const jangkarArtefak = String(ked.created_at || ked.tgl_mulai || hariIniLocal()).slice(0, 10);
    const jadwalPengenalan = db.prepare("SELECT id FROM jadwal WHERE klien_id IN (?, ?||'.0') AND jenis IN ('Pengenalan Pembimbingan','Pendampingan') AND keterangan='Pengenalan bimbingan' AND status='Terjadwal' AND (date(created_at) >= date(?) OR tanggal = ?)")
      .all(sid(k.id), sid(k.id), jangkarArtefak, ked.tgl_mulai || jangkarArtefak);
    let jadwalId = jadwalPengenalan.length ? jadwalPengenalan[0].id : null;
    if (perluJadwal && !jadwalId) {
      const infoJad = db.prepare("INSERT INTO jadwal (klien_id,jenis,tanggal,keterangan,status,created_by) VALUES (?,?,?,?,'Terjadwal',?)")
        .run(sid(k.id), 'Pendampingan', b.tgl_mulai || ked.tgl_mulai || hariIniLocal(), 'Pengenalan bimbingan', sid(req.user.id));
      jadwalId = infoJad.lastInsertRowid;
    } else if (!perluJadwal && jadwalPengenalan.length) {
      for (const j of jadwalPengenalan) db.prepare('DELETE FROM jadwal WHERE id=?').run(j.id);
      catatanArtefak.push(`${jadwalPengenalan.length} jadwal pengenalan bimbingan yang belum berjalan dihapus`);
      jadwalId = null;
    }
    // (c) Catatan menu kerja mengikuti jenis baru: yang lama belum
    // berjalan dibersihkan, yang baru dibuat/ditautkan (v1.49).
    catatanArtefak.push(...bersihkanCatatanKerjaLama(ked.id, program));
    if (ked.program === 'KERJA_SOSIAL' && program !== 'KERJA_SOSIAL') {
      const ksLama = db.prepare("SELECT id FROM kerja_sosial WHERE klien_id IN (?, ?||'.0') AND kedudukan_id IS NULL AND status='Berjalan' AND COALESCE(jam_selesai,0)=0 AND (date(created_at) >= date(?) OR tgl_mulai = ?)").all(sid(k.id), sid(k.id), jangkarArtefak, ked.tgl_mulai || jangkarArtefak);
      for (const ks of ksLama) db.prepare('DELETE FROM kerja_sosial WHERE id=?').run(ks.id);
      if (ksLama.length) catatanArtefak.push(`${ksLama.length} baris kerja sosial lama yang belum berjalan dihapus`);
    }
    const catatanKerja = pastikanCatatanKerjaLayanan(k, { ...b, tgl_mulai: b.tgl_mulai || ked.tgl_mulai }, jenisLayanan, program, ked.id, req.user.id);
    // (d) Kedudukan yang sama diperbarui (id + tautan registrasi utuh).
    // Beralih Litmas <-> bukan Litmas tanpa tgl_akhir baru: masa akhir
    // lama dibersihkan supaya sisa masa pembimbingan tidak menempel
    // pada Litmas (dan sebaliknya).
    const lamaLitmas = !!litmasLama || String(ked.jenis || '').startsWith('Litmas');
    const tglAkhirBaru = b.tgl_akhir !== undefined && b.tgl_akhir !== null && b.tgl_akhir !== ''
      ? b.tgl_akhir
      : (lamaLitmas !== isLitmas ? null : ked.tgl_akhir);
    const tahapanBaru = {};
    for (const [k] of TAHAPAN_PIDANA_V148) tahapanBaru[k] = b[k] !== undefined ? (b[k] || null) : (ked[k] || null);
    db.prepare(`UPDATE kedudukan_hukum SET jenis=?, program=?, tgl_mulai=?, tgl_akhir=?,
      tgl_mulai_ditahan=?, tgl_sepertiga=?, tgl_setengah=?, tgl_duapertiga=?, tgl_ekspirasi=? WHERE id=?`)
      .run(jenisKed, program, b.tgl_mulai || ked.tgl_mulai || null,
        tahapanBaru.tgl_ekspirasi || tglAkhirBaru,
        tahapanBaru.tgl_mulai_ditahan, tahapanBaru.tgl_sepertiga, tahapanBaru.tgl_setengah,
        tahapanBaru.tgl_duapertiga, tahapanBaru.tgl_ekspirasi, ked.id);
    const kedSegar = db.prepare('SELECT * FROM kedudukan_hukum WHERE id=?').get(ked.id);
    const tahapTurunan = tahapKedudukan(kedSegar);
    aktifkanKedudukan(k, { tahap: tahapTurunan, jenis: jenisKed, program }, req.user.id);
    // (e) Alur + audit: perubahan selalu tercatat.
    const alasan = b.alasan ? String(b.alasan).trim() : '';
    const catatan = `${labelLama} (${ked.program || '-'}) diubah menjadi ${jenisLayanan} (${program}, ${tahapTurunan})`
      + (litmasId ? ` — Litmas #${litmasId}, deadline ${deadlineLitmas}` : '')
      + (catatanArtefak.length ? ' — ' + catatanArtefak.join('; ') : '')
      + (alasan ? ` — alasan: ${alasan}` : '');
    let alurId = alur ? alur.id : null;
    if (alur) {
      db.prepare("UPDATE alur_kasus SET kedudukan_id=?, litmas_id=?, jenis_usulan=?, updated_at=datetime('now','localtime') WHERE id=?")
        .run(sid(ked.id), sid(litmasId), program, alur.id);
      if (ALUR_TAHAP_AWAL.includes(tahapAlurTurunan(alur)) && tahapAlurTurunan(alur) !== 'LAYANAN') {
        setTahapAlur(alur.id, 'LAYANAN', { eventJenis: 'LAYANAN_UBAH', judul: `Assign layanan diubah: ${labelLama} → ${jenisLayanan}`, catatan, actorId: req.user.id, refTabel: litmasId ? 'litmas' : 'kedudukan_hukum', refId: litmasId || ked.id });
      } else {
        catatAlur(alur.id, { jenis: 'LAYANAN_UBAH', judul: `Assign layanan diubah: ${labelLama} → ${jenisLayanan}`, catatan, actorId: req.user.id, refTabel: litmasId ? 'litmas' : 'kedudukan_hukum', refId: litmasId || ked.id });
      }
    } else {
      const alurBaru = buatAlur({ klien_id: k.id, kedudukan_id: ked.id, litmas_id: litmasId, jenis_usulan: program, tahap: 'LAYANAN', pk_id: ked.pk_id || null, actorId: req.user.id, eventJenis: 'LAYANAN_UBAH', eventJudul: `Assign layanan diubah: ${labelLama} → ${jenisLayanan}`, eventCatatan: catatan });
      alurId = alurBaru.id;
    }
    logAkt(k.id, req.user.id, 'Assign layanan diubah', catatan);
    return { litmasId, deadlineLitmas, jadwalId, alurId, tahapTurunan, catatanKerja };
  });
  // v1.50 — tautan penjamin episode mengikuti penjamin aktif/terpilih.
  try {
    const pjUbah = b.penjamin_id ? penjaminBaris(k.id, b.penjamin_id) : penjaminAktifKlien(k.id);
    if (pjUbah) tautkanPenjaminEpisode({ klienId: k.id, penjaminId: pjUbah.id, litmasId: hasil.litmasId, kedudukanId: ked.id, aktifkan: !!b.penjamin_id });
  } catch (e) { /* abaikan */ }
  res.json({
    ok: true, kedudukan_id: ked.id, litmas_id: hasil.litmasId, jadwal_id: hasil.jadwalId, ...hasil.catatanKerja,
    jenis_layanan: jenisLayanan, program, tahap: hasil.tahapTurunan, deadline: hasil.deadlineLitmas,
    dari: { jenis: ked.jenis, program: ked.program, label: labelLama },
    keaktifan: klienKeaktifan(k.id),
  });
});

// ---------- v1.34 — Arsip data salah input (khusus ADMIN_TU) ----------
// Soft-delete yang bisa dipulihkan untuk klien, penjamin, Litmas, dan
// assign layanan/kedudukan yang salah input (persetujuan Fayhsa
// 13 Des 2026 01:42 WIB). Data terarsip disaring di server dari
// daftar/pencarian/dashboard/laporan/caseload/turunan keaktifan
// (klienScope, episodePembimbinganSQL, daftar Litmas/tugas/alur,
// Profil 360); riwayat alur + aktivitas tetap utuh untuk audit.
// Mengarsipkan/memulihkan HANYA ADMIN_TU, selalu tercatat audit
// (aktivitas + alur_event bila ada alur tertaut) beserta alasannya.
const ARSIP_JENIS = {
  klien: { tabel: 'klien', label: 'Klien' },
  penjamin: { tabel: 'penjamin', label: 'Penjamin' },
  litmas: { tabel: 'litmas', label: 'Litmas' },
  layanan: { tabel: 'kedudukan_hukum', label: 'Assign layanan' },
  pendampingan: { tabel: 'pendampingan', label: 'Pendampingan' },
};
function labelArsipBaris(jenis, r) {
  if (!r) return '-';
  if (jenis === 'klien') return `${r.nama || 'Tanpa nama'} (${r.no_register_lama || r.no_registrasi || 'tanpa nomor'})`;
  if (jenis === 'penjamin') return `${r.nama || 'Tanpa nama'}${r.hubungan ? ' (' + r.hubungan + ')' : ''}`;
  if (jenis === 'litmas') return `${r.no_permintaan || 'Tanpa nomor'} — ${labelJenisLitmas(r.jenis_litmas) || r.jenis_litmas || 'Litmas'}`;
  if (jenis === 'pendampingan') return `${r.no_register || 'Tanpa nomor'} — ${labelJenisPendampingan(r.jenis)}`;
  return `${r.jenis || 'Layanan'}${r.program ? ' (' + r.program + ')' : ''}${r.tgl_mulai ? ' mulai ' + r.tgl_mulai : ''}`;
}
function sinkronKlienSesudahArsipLayanan(klienId, userId) {
  const k = db.prepare('SELECT * FROM klien WHERE id=?').get(klienId);
  if (!k) return;
  const aktif = db.prepare("SELECT * FROM kedudukan_hukum WHERE klien_id IN (?, ?||'.0') AND status='Aktif' AND arsip_pada IS NULL ORDER BY id DESC LIMIT 1").get(sid(k.id), sid(k.id));
  if (aktif) {
    aktifkanKedudukan(k, aktif, userId);
    return;
  }
  // v1.52 — sesudah arsip, cermin klien.status tidak ditulis ulang;
  // keaktifan terbaca turunan kedudukan yang tersisa.
  const kedTerakhir = db.prepare("SELECT program FROM kedudukan_hukum WHERE klien_id IN (?, ?||'.0') AND arsip_pada IS NULL ORDER BY id DESC LIMIT 1").get(sid(k.id), sid(k.id));
  db.prepare("UPDATE klien SET jenis_program=COALESCE(?, jenis_program), updated_at=datetime('now','localtime') WHERE id=?")
    .run(kedTerakhir ? kedTerakhir.program : null, k.id);
}
function catatAuditArsip(jenis, row, user, dipulihkan, alasan) {
  const klienId = jenis === 'klien' ? row.id : row.klien_id;
  const label = `${ARSIP_JENIS[jenis].label}: ${labelArsipBaris(jenis, row)}`;
  const catatan = label + (alasan ? ` — alasan: ${alasan}` : '');
  try { logAkt(klienId, user.id, dipulihkan ? 'Data dipulihkan dari arsip' : 'Data diarsipkan', catatan); } catch (e) { /* abaikan */ }
  try {
    let alur = null;
    if (jenis === 'layanan') alur = db.prepare("SELECT * FROM alur_kasus WHERE kedudukan_id IN (?, ?||'.0') ORDER BY id DESC LIMIT 1").get(sid(row.id), sid(row.id));
    else if (jenis === 'litmas') alur = db.prepare("SELECT * FROM alur_kasus WHERE litmas_id IN (?, ?||'.0') ORDER BY id DESC LIMIT 1").get(sid(row.id), sid(row.id));
    else alur = db.prepare("SELECT * FROM alur_kasus WHERE klien_id IN (?, ?||'.0') ORDER BY id DESC LIMIT 1").get(sid(klienId), sid(klienId));
    if (alur) catatAlur(alur.id, { jenis: dipulihkan ? 'PULIH_ARSIP' : 'ARSIP', judul: dipulihkan ? `Data dipulihkan dari arsip — ${label}` : `Data diarsipkan — ${label}`, catatan, actorId: user.id, refTabel: ARSIP_JENIS[jenis].tabel, refId: row.id });
  } catch (e) { /* abaikan */ }
}
app.get('/api/arsip', requireAuth, requireRoles('ADMIN_TU'), (req, res) => {
  const jenisFilter = ARSIP_JENIS[req.query.jenis] ? req.query.jenis : null;
  const q = String(req.query.q || '').trim().toLowerCase();
  const rows = [];
  const ringkasan = {};
  for (const [jenis, def] of Object.entries(ARSIP_JENIS)) {
    ringkasan[jenis] = db.prepare(`SELECT COUNT(*) c FROM ${def.tabel} WHERE arsip_pada IS NOT NULL`).get().c;
    if (jenisFilter && jenis !== jenisFilter) continue;
    const joinKlien = jenis === 'klien' ? '' : 'LEFT JOIN klien k ON k.id = CAST(x.klien_id AS INTEGER)';
    const klienNama = jenis === 'klien' ? 'x.nama' : 'k.nama';
    const klienIdCol = jenis === 'klien' ? 'x.id' : 'x.klien_id';
    // Filter cari di SQL SEBELUM LIMIT supaya data lama tetap ketemu
    // walau arsip sudah lebih dari 500 baris.
    const kolomCari = {
      klien: ['x.nama', 'x.no_registrasi', 'x.no_register_lama'],
      penjamin: ['x.nama', 'k.nama'],
      litmas: ['x.no_permintaan', 'x.jenis_litmas', 'k.nama'],
      layanan: ['x.jenis', 'x.program', 'k.nama'],
      pendampingan: ['x.no_register', 'x.jenis', 'k.nama'],
    }[jenis];
    const qWhere = q ? ` AND (${kolomCari.map(c => `LOWER(COALESCE(${c},'')) LIKE ?`).join(' OR ')})` : '';
    const qParams = q ? kolomCari.map(() => `%${q}%`) : [];
    const daftar = db.prepare(`SELECT x.*, ${klienNama} AS klien_nama, ${klienIdCol} AS klien_id_tampil, u.nama AS arsip_oleh_nama FROM ${def.tabel} x ${joinKlien} LEFT JOIN users u ON u.id = CAST(x.arsip_oleh AS INTEGER) WHERE x.arsip_pada IS NOT NULL${qWhere} ORDER BY x.arsip_pada DESC, x.id DESC LIMIT 500`).all(...qParams);
    for (const r of daftar) {
      const label = labelArsipBaris(jenis, r);
      rows.push({ jenis, jenis_label: def.label, id: r.id, label, klien_id: r.klien_id_tampil, klien_nama: r.klien_nama || null, arsip_pada: r.arsip_pada, arsip_oleh: r.arsip_oleh, arsip_oleh_nama: r.arsip_oleh_nama || null, arsip_alasan: r.arsip_alasan || null });
    }
  }
  rows.sort((a, b) => String(b.arsip_pada).localeCompare(String(a.arsip_pada)));
  res.json({ rows, ringkasan });
});
app.post('/api/arsip/:jenis/:id', requireAuth, requireRoles('ADMIN_TU'), (req, res) => {
  const def = ARSIP_JENIS[req.params.jenis];
  if (!def) return res.status(400).json({ error: 'Jenis data tidak dikenal.' });
  const row = db.prepare(`SELECT * FROM ${def.tabel} WHERE id=?`).get(req.params.id);
  if (!row) return res.status(404).json({ error: `${def.label} tidak ditemukan.` });
  if (row.arsip_pada) return res.status(409).json({ error: `${def.label} ini sudah terarsip.` });
  const alasan = req.body && req.body.alasan ? String(req.body.alasan).trim() : null;
  jalankanTransaksi(() => {
    db.prepare(`UPDATE ${def.tabel} SET arsip_pada=datetime('now','localtime'), arsip_oleh=?, arsip_alasan=? WHERE id=?`).run(sid(req.user.id), alasan, row.id);
    if (req.params.jenis === 'layanan') sinkronKlienSesudahArsipLayanan(row.klien_id, req.user.id);
    if (req.params.jenis === 'penjamin' && row.status === 'Aktif') {
      const pengganti = penjaminAktifKlien(row.klien_id);
      if (pengganti) ikutiPenjaminAktifBaru(row.klien_id, pengganti.id);
    }
    catatAuditArsip(req.params.jenis, row, req.user, false, alasan);
  });
  const klienId = req.params.jenis === 'klien' ? row.id : row.klien_id;
  res.json({ ok: true, jenis: req.params.jenis, id: row.id, label: labelArsipBaris(req.params.jenis, row), klien_id: klienId, keaktifan: klienKeaktifan(klienId) });
});
app.post('/api/arsip/:jenis/:id/pulihkan', requireAuth, requireRoles('ADMIN_TU'), (req, res) => {
  const def = ARSIP_JENIS[req.params.jenis];
  if (!def) return res.status(400).json({ error: 'Jenis data tidak dikenal.' });
  const row = db.prepare(`SELECT * FROM ${def.tabel} WHERE id=?`).get(req.params.id);
  if (!row) return res.status(404).json({ error: `${def.label} tidak ditemukan.` });
  if (!row.arsip_pada) return res.status(409).json({ error: `${def.label} ini tidak sedang terarsip.` });
  const alasan = req.body && req.body.alasan ? String(req.body.alasan).trim() : null;
  jalankanTransaksi(() => {
    db.prepare(`UPDATE ${def.tabel} SET arsip_pada=NULL, arsip_oleh=NULL, arsip_alasan=NULL WHERE id=?`).run(row.id);
    if (req.params.jenis === 'layanan') {
      // Assign yang dipulihkan dan masih Aktif menjadi assign aktif
      // klien lagi; assign Aktif lain ditutup (satu assign aktif).
      if (row.status === 'Aktif') {
        db.prepare("UPDATE kedudukan_hukum SET status='Selesai' WHERE arsip_pada IS NULL AND klien_id IN (?, ?||'.0') AND id<>? AND status='Aktif'").run(sid(row.klien_id), sid(row.klien_id), row.id);
      }
      sinkronKlienSesudahArsipLayanan(row.klien_id, req.user.id);
    }
    if (req.params.jenis === 'penjamin' && row.status === 'Aktif') {
      nonaktifkanPenjaminLain(row.klien_id, row.id);
      ikutiPenjaminAktifBaru(row.klien_id, row.id);
    }
    catatAuditArsip(req.params.jenis, row, req.user, true, alasan);
  });
  const klienId = req.params.jenis === 'klien' ? row.id : row.klien_id;
  res.json({ ok: true, jenis: req.params.jenis, id: row.id, label: labelArsipBaris(req.params.jenis, row), klien_id: klienId, keaktifan: klienKeaktifan(klienId) });
});

// ============ v1.30 — Pengingat Fonnte + Sprint (Surat Perintah) ============
// Rancangan: rancangan-fonnte-sprint.md. Pemicu: penunjukan PK di
// POST /api/tugas (P0), alih tugas PUT /api/tugas/:id (P1), sapu deadline
// harian H-3/H-1/lewat H+1 hari kerja pukul 07:00 lokal (P1). Sprint
// di-generate bersamaan penunjukan (DRAFT) dan diterima PK in-app
// (GET /api/litmas/:id/sprint). Pengiriman TIDAK PERNAH menggagalkan
// pembuatan tugas; hasil selalu tercatat di pengingat_log.
// Validasi field v1.30 pada Litmas: tanggal 2/3 manual (format tanggal)
// + tautan sprint manual (harus https dan bisa dibuka dari WhatsApp —
// tautan localhost ditolak supaya tidak pernah terkirim ke PK).
function validasiLitmasV130(b) {
  if (!b) return null;
  if (b.tgl_duapertiga) {
    const t = String(b.tgl_duapertiga).slice(0, 10);
    const mTgl = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
    const dTgl = mTgl ? new Date(+mTgl[1], +mTgl[2] - 1, +mTgl[3]) : null;
    const tglSah = !!dTgl && dTgl.getFullYear() === +mTgl[1] && dTgl.getMonth() === +mTgl[2] - 1 && dTgl.getDate() === +mTgl[3];
    if (!tglSah) {
      return 'Tanggal 2/3 masa pidana tidak valid — isi tanggal dari surat permintaan, atau kosongkan.';
    }
  }
  if (b.sprint_url && String(b.sprint_url).trim() !== '') {
    const u = String(b.sprint_url).trim();
    if (!/^https:\/\//i.test(u) || /localhost|127\.0\.0\.1/i.test(u)) {
      return 'Tautan sprint harus tautan https yang bisa dibuka PK (mis. Google Docs), bukan tautan lokal.';
    }
    // v1.37 M1: tautan manual pun tidak boleh menyimpan token rahasia
    // integrasi sprint, utuh maupun ter-encode berlapis.
    if (sprintApps.mengandungToken(u, konfigurasiSprintApps().token)) {
      return 'Tautan sprint tidak sah — ganti dengan tautan dokumen sprint yang benar.';
    }
  }
  return null;
}
const REGISTRASI_V130_ROLES = ['KASUBSI_REGISTRASI'];
function adalahRegistrasi(user) {
  return REGISTRASI_V130_ROLES.includes(user.peran) || punyaFungsi(user.id, 'OPERATOR_REGISTRASI');
}
function penjaminAktifKlien(klienId) {
  return db.prepare("SELECT * FROM penjamin WHERE klien_id IN (?, ?||'.0') AND status='Aktif' AND arsip_pada IS NULL ORDER BY id DESC LIMIT 1")
    .get(sid(klienId), sid(klienId)) || null;
}
function labelJenisLitmas(kode) {
  if (!kode) return null;
  try {
    const r = db.prepare('SELECT nama FROM jenis_litmas WHERE kode=?').get(String(kode).toUpperCase());
    if (r && r.nama) return r.nama;
  } catch (e) { /* tabel belum ada di DB sangat lama */ }
  return String(kode);
}
function perkaraKlien(klien, litmas) {
  const tpId = (klien && klien.tindak_pidana_id) || (litmas && litmas.tindak_pidana_id) || null;
  if (tpId) {
    const tp = db.prepare('SELECT nama FROM tindak_pidana WHERE id=?').get(tpId);
    if (tp && tp.nama) return tp.nama;
  }
  const refId = (klien && klien.ref_tindak_pidana_id) || (litmas && litmas.ref_tindak_pidana_id) || null;
  if (refId) {
    const ref = db.prepare('SELECT tindak_pidana, perkara FROM ref_tindak_pidana WHERE id=?').get(refId);
    if (ref && (ref.tindak_pidana || ref.perkara)) return ref.tindak_pidana || ref.perkara;
  }
  return (klien && klien.pasal) || (litmas && litmas.pasal) || null;
}
// Data pesan penunjukan/deadline dari baris DB (satu tempat pemetaan §3).
function dataPesanLitmas(litmas, pk) {
  const klien = litmas && litmas.klien_id ? db.prepare('SELECT * FROM klien WHERE id=?').get(litmas.klien_id) : null;
  const penjamin = litmas ? penjaminUntukLitmas(litmas) : (klien ? penjaminAktifKlien(klien.id) : null);
  return {
    namaPk: pk ? pk.nama : '',
    noRegister: litmas ? (litmas.no_permintaan || '—') : '—',
    // v1.36 — nomor register resmi klien (bila ada) ikut tampil di
    // pengingat WhatsApp; klien lama tanpa nomor resmi tidak berubah.
    noRegisterKlien: klien && nomorRegisterResmi(klien.no_register_lama || klien.no_registrasi)
      ? (klien.no_register_lama || klien.no_registrasi) : null,
    namaWbp: klien ? klien.nama : null,
    jenisLabel: litmas ? labelJenisLitmas(litmas.jenis_litmas) : null,
    jenisKelamin: klien ? klien.jenis_kelamin : null,
    agama: klien ? klien.agama : null,
    // Penjamin HANYA yang Aktif; tidak ada Aktif = semua baris penjamin hilang.
    penjamin: penjamin ? {
      nama: penjamin.nama, alamat: penjamin.alamat, no_telp: penjamin.no_telp,
      pekerjaan: penjamin.pekerjaan || null, hubungan: penjamin.hubungan,
    } : null,
    asalSurat: litmas ? litmas.pemohon : null,
    perkara: perkaraKlien(klien, litmas),
    pidana: klien ? klien.lama_pidana : null,
    tglDuapertiga: litmas ? (litmas.tgl_duapertiga || null) : null,
    sprintUrl: litmas ? (litmas.sprint_url || null) : null,
  };
}
function sprintTerakhir(litmasId) {
  return db.prepare('SELECT * FROM surat_perintah WHERE litmas_id IN (?, ?||\'.0\') ORDER BY id DESC LIMIT 1')
    .get(sid(litmasId), sid(litmasId)) || null;
}
// Generate sprint DRAFT untuk satu Litmas. Satu Litmas = satu sprint
// berjalan: sprint DRAFT yang sudah ada dipakai ulang (PK/tugas diperbarui
// mengikuti penunjukan terbaru); sprint TERBIT tidak diubah — penunjukan
// baru sesudah TERBIT membuat sprint DRAFT baru.
function generateSprint(o) {
  const litmas = o.litmas;
  const ada = sprintTerakhir(litmas.id);
  if (ada && ada.status === 'DRAFT') {
    db.prepare('UPDATE surat_perintah SET tugas_id=COALESCE(?,tugas_id), alur_id=COALESCE(?,alur_id), pk_id=COALESCE(?,pk_id) WHERE id=?')
      .run(sid(o.tugasId), sid(o.alurId), sid(o.pkId), ada.id);
    return db.prepare('SELECT * FROM surat_perintah WHERE id=?').get(ada.id);
  }
  const hariIni = hariIniLocal();
  const info = db.prepare(`INSERT INTO surat_perintah
    (litmas_id,tugas_id,alur_id,klien_id,pk_id,nomor,tgl_sprint,tgl_mulai_pelaksanaan,status,template_version,created_by)
    VALUES (?,?,?,?,?,?,?,?,'DRAFT','v1.30-sprint',?)`)
    .run(sid(litmas.id), sid(o.tugasId), sid(o.alurId), sid(litmas.klien_id), sid(o.pkId), configInstansi.nomorSprint(INSTANSI), hariIni, hariIni, sid(o.actorId));
  const sprint = db.prepare('SELECT * FROM surat_perintah WHERE id=?').get(info.lastInsertRowid);
  if (o.alurId) {
    try {
      catatAlur(o.alurId, { jenis: 'SURAT_PERINTAH', judul: `Sprint (Surat Perintah) dibuat: ${sprint.nomor}`, catatan: 'Sprint Litmas dibuat otomatis saat PK ditunjuk (status DRAFT — menunggu tanda tangan Kepala).', actorId: o.actorId || null, refTabel: 'surat_perintah', refId: sprint.id });
    } catch (e) { /* event alur tidak boleh menggagalkan sprint */ }
  }
  return sprint;
}
function pengingatTerakhirUntukLitmas(litmasId) {
  const r = db.prepare('SELECT id,jenis,status,alasan,created_at FROM pengingat_log WHERE litmas_id IN (?, ?||\'.0\') ORDER BY id DESC LIMIT 1')
    .get(sid(litmasId), sid(litmasId));
  return r || null;
}
function pengingatTerakhirUntukTugas(tugasId) {
  const r = db.prepare('SELECT id,jenis,status,alasan,created_at FROM pengingat_log WHERE tugas_id IN (?, ?||\'.0\') ORDER BY id DESC LIMIT 1')
    .get(sid(tugasId), sid(tugasId));
  return r || null;
}
// Kunci dedupe dalam proses (pengiriman asinkron belum menulis log).
const pengingatSedangKirim = new Set();
// Kirim + catat satu pengingat. Mengembalikan baris log (atau null bila
// duplikat). TIDAK melempar: semua kegagalan jadi baris GAGAL/DILEWATI.
async function kirimDanCatatPengingat(o) {
  const kunci = o.jenis === 'PENUNJUKAN' && o.tugasId
    ? `PENUNJUKAN:${o.tugasId}`
    : o.jenis.startsWith('DEADLINE') ? `${o.jenis}:${o.litmasId}:${o.tanggal}` : null;
  try {
    if (kunci) {
      if (pengingatSedangKirim.has(kunci)) return null;
      const sudah = o.jenis === 'PENUNJUKAN'
        ? db.prepare("SELECT id FROM pengingat_log WHERE tugas_id IN (?, ?||'.0') AND jenis='PENUNJUKAN' LIMIT 1").get(sid(o.tugasId), sid(o.tugasId))
        : db.prepare('SELECT id FROM pengingat_log WHERE litmas_id IN (?, ?||\'.0\') AND jenis=? AND tanggal=? LIMIT 1').get(sid(o.litmasId), sid(o.litmasId), o.jenis, o.tanggal);
      if (sudah) return null;
      pengingatSedangKirim.add(kunci);
    }
    const pk = o.pkId ? db.prepare('SELECT * FROM users WHERE id=?').get(o.pkId) : null;
    const target = pk ? fonnte.normalisasiNoTelp(pk.no_telp) : null;
    let hasil;
    if (!pk) hasil = { ok: false, dilewati: true, alasan: 'PK belum ditunjuk', respons: null };
    else if (!fonnteAktif()) hasil = { ok: false, dilewati: true, alasan: 'Pengingat WhatsApp belum aktif', respons: null };
    else if (!target) hasil = { ok: false, dilewati: true, alasan: 'Nomor HP PK belum diisi atau tidak valid', respons: null };
    else hasil = await fonnte.kirimFonnte({ target, message: o.pesan, token: tokenFonnteEfektif() });
    const status = hasil.ok ? 'TERKIRIM' : (hasil.dilewati ? 'DILEWATI' : 'GAGAL');
    const info = db.prepare(`INSERT INTO pengingat_log
      (jenis,litmas_id,tugas_id,pk_id,target,status,alasan,fonnte_id,respons,tanggal)
      VALUES (?,?,?,?,?,?,?,?,?,?)`)
      .run(o.jenis, sid(o.litmasId), sid(o.tugasId), sid(o.pkId), target, status,
        hasil.alasan || null, hasil.fonnteId || null, hasil.respons || null, o.tanggal || hariIniLocal());
    return db.prepare('SELECT * FROM pengingat_log WHERE id=?').get(info.lastInsertRowid);
  } catch (e) {
    // UNIQUE dedupe menabrak = duplikat, bukan kegagalan. Lainnya dicatat
    // di log server saja — pemanggil (pembuatan tugas) tidak boleh gagal.
    if (!/UNIQUE constraint/i.test(String(e && e.message))) {
      console.log('v1.30 pengingat gagal dicatat:', e.message);
    }
    return null;
  } finally {
    if (kunci) pengingatSedangKirim.delete(kunci);
  }
}
// v1.39 putaran 2 (M2) + putaran 3 — link draft yang boleh ikut di
// WhatsApp ALIH tugas adalah link draft milik PK PENERIMA sendiri.
// litmas.sprint_url adalah link penulis TERAKHIR (bisa hasil
// integrasi atas nama PK sebelumnya sesudah alih berurutan), jadi
// tidak boleh dipakai apa adanya untuk penerima: link penerima
// diambil dari baris sprint_integrasi_log TERKIRIM ber-request_id
// tugas+PK penerima (requestIdSprint). Berlaku sama untuk cabang
// sukses kejadian ini, cabang DILEWATI sudah dibuat (alih balik),
// dan fallback integrasi belum diatur (WhatsApp tidak menunggu
// proses sprint, tetapi baris TERKIRIM penerima dari kejadian
// sebelumnya tetap terbaca). Bila baris TERKIRIM penerima tidak ada
// (atau tanpa sprint_url), aturan M2 lama berlaku: sprint_url
// tersimpan hanya ikut bila BUKAN milik baris TERKIRIM PK lain untuk
// Litmas ini — link manual Registrasi tetap ikut, link hasil
// integrasi PK lama disaring (backend gagal/email kosong tidak
// mengirim link PK lama ke PK baru). Link yang dikembalikan selalu
// dibersihkan dari token (bersihkanToken). Penunjukan awal tidak
// memakai saringan ini (link manual lama tetap ikut saat backend
// gagal, seperti sebelumnya).
function sprintUrlBolehIkutAlih(litmas, o) {
  const token = konfigurasiSprintApps().token;
  const bersih = (u) => (u ? sprintApps.bersihkanToken(u, token) || null : null);
  const milikPenerima = db.prepare(
    "SELECT sprint_url FROM sprint_integrasi_log WHERE request_id=? AND status='TERKIRIM' LIMIT 1")
    .get(requestIdSprint(o.tugasId, litmas.id, o.pkId));
  if (milikPenerima && milikPenerima.sprint_url) return bersih(milikPenerima.sprint_url);
  const url = litmas.sprint_url || null;
  if (!url) return null;
  const milikPkLain = db.prepare(`SELECT id FROM sprint_integrasi_log
    WHERE status='TERKIRIM' AND sprint_url=?
      AND CAST(litmas_id AS INTEGER)=CAST(? AS INTEGER)
      AND pk_id IS NOT NULL AND CAST(pk_id AS INTEGER)<>CAST(? AS INTEGER)
    LIMIT 1`).get(url, sid(litmas.id), sid(o.pkId));
  return milikPkLain ? null : bersih(url);
}
// v1.39 — kirim SATU pengingat penunjukan/alih dari baris litmas+pk
// SEGAR (dibaca saat fungsi ini dipanggil, bukan saat handler tugas
// berjalan): sprint_url yang baru tersimpan dari backend draft sprint
// ikut ter-render di baris tautan template yang sama (redaksi template
// tidak diubah; tautan localhost tetap disaring renderPesanPenunjukan).
// Dipanggil orkestrator picuPenunjukanSatuPesan di bawah (seksi v1.37).
async function kirimPengingatPenunjukanSegar(o) {
  const litmas = db.prepare('SELECT * FROM litmas WHERE id=?').get(o.litmasId);
  const pk = db.prepare('SELECT * FROM users WHERE id=?').get(o.pkId);
  if (!litmas || !pk) return null;
  const data = dataPesanLitmas(litmas, pk);
  if (o.alihTugas) data.sprintUrl = sprintUrlBolehIkutAlih(litmas, o);
  const pesan = fonnte.renderPesanPenunjukan({ ...data, alihTugas: !!o.alihTugas });
  return kirimDanCatatPengingat({
    jenis: o.alihTugas ? 'ALIH_TUGAS' : 'PENUNJUKAN',
    litmasId: litmas.id, tugasId: o.tugasId, pkId: pk.id, pesan,
  });
}
// Sapu deadline: Litmas berjalan yang sisa hari kerjanya tepat 3 (H-3),
// tepat 1 (H-1), atau tepat -1 (sekali lewat deadline, H+1 hari kerja).
// Server mati pada jam sapu = pengingat hari itu terlewat (batasan yang
// diterima); dedupe per (litmas, jenis, tanggal sapu) di pengingat_log.
async function sapuPengingatDeadline(tanggalSapu) {
  const hariIni = tanggalSapu || hariIniLocal();
  const rows = db.prepare(`SELECT * FROM litmas
    WHERE status IN ('Masuk','Diproses') AND arsip_pada IS NULL AND deadline IS NOT NULL AND deadline<>''
      AND deadline BETWEEN date(?, '-10 days') AND date(?, '+10 days')`).all(hariIni, hariIni);
  let terkirim = 0;
  for (const litmas of rows) {
    const sisa = sisaHariKerja(litmas.deadline, hariIni);
    const jenis = sisa === 3 ? 'DEADLINE_H3' : sisa === 1 ? 'DEADLINE_H1' : sisa === -1 ? 'DEADLINE_LEWAT' : null;
    if (!jenis) continue;
    const pk = litmas.pk_id ? db.prepare('SELECT * FROM users WHERE id=?').get(litmas.pk_id) : null;
    const pesan = fonnte.renderPesanDeadline({
      ...dataPesanLitmas(litmas, pk), deadline: litmas.deadline, sisaHariKerja: sisa,
    });
    const log = await kirimDanCatatPengingat({
      jenis, litmasId: litmas.id, tugasId: null, pkId: pk ? pk.id : null,
      pesan, tanggal: hariIni,
    });
    if (log) terkirim++;
  }
  return terkirim;
}
let sapuTerakhirTanggal = null;
setInterval(() => {
  try {
    const now = new Date();
    const hariIni = hariIniLocal();
    if (now.getHours() === 7 && sapuTerakhirTanggal !== hariIni) {
      sapuTerakhirTanggal = hariIni;
      sapuPengingatDeadline(hariIni)
        .then(n => { if (n) console.log(`v1.30 sapu pengingat deadline: ${n} pengingat dicatat.`); })
        .catch(e => console.log('v1.30 sapu pengingat deadline dilewati:', e.message));
    }
  } catch (e) { /* sapu tidak boleh mematikan server */ }
}, 60 * 1000);

// Hak lihat sprint: PK pemilik tugas, Registrasi, Kepala/Kasi/Kasubsi
// seksi terkait. PK lain 403 (caseload saja tidak cukup).
function bolehLihatSprint(user, litmas) {
  if (!user || !litmas) return false;
  if (user.peran === 'KEPALA') return true;
  if (user.peran === 'ADMIN_TU') return true; // selaras hak upload scan ttd + kartu pengingat
  if (adalahRegistrasi(user)) return true;
  if (user.peran === 'PK') {
    if (litmas.pk_id && String(litmas.pk_id) === String(user.id)) return true;
    const tugas = db.prepare("SELECT id FROM tugas_pk WHERE litmas_id IN (?, ?||'.0') AND pk_id IN (?, ?||'.0') LIMIT 1")
      .get(sid(litmas.id), sid(litmas.id), sid(user.id), sid(user.id));
    return !!tugas;
  }
  if (user.peran === 'KASI' || user.peran.startsWith('KASUBSI')) {
    const k = db.prepare('SELECT kategori FROM klien WHERE id=?').get(litmas.klien_id);
    if (!k) return false;
    if (user.seksi === 'UMUM') return true;
    return k.kategori === (user.seksi === 'BKA' ? 'Anak' : 'Dewasa');
  }
  return false;
}
function escHtmlSprint(s) { return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
// Halaman cetak sprint: 2 halaman Surat Perintah (WBP + Penjamin) +
// Bukti Pelaksanaan Perjalanan Dinas Dalam Kota 2 rangkap.
// Format: format-sprint-litmas.md (kop, Menimbang, Dasar, 6 butir Untuk).
function renderSprintHTML(sprint, litmas) {
  const klien = db.prepare('SELECT * FROM klien WHERE id=?').get(litmas.klien_id) || {};
  const pk = sprint.pk_id ? db.prepare('SELECT * FROM users WHERE id=?').get(sprint.pk_id) : null;
  const penjaminAktif = penjaminUntukLitmas(litmas); // v1.50 penjamin tertaut episode
  const namaPenjamin = (penjaminAktif && penjaminAktif.nama) || litmas.penjamin_nama || '—';
  const alamatDasarPenjamin = (penjaminAktif && penjaminAktif.alamat) || litmas.penjamin_alamat || '';
  // v1.42 — kelurahan/kecamatan penjamin aktif menyusul alamat utuh
  // pada sprint lokal bila terisi; kosong = teks tidak berubah.
  const kelKecPenjamin = [
    penjaminAktif && penjaminAktif.kelurahan ? 'Kelurahan ' + penjaminAktif.kelurahan : '',
    penjaminAktif && penjaminAktif.kecamatan ? 'Kecamatan ' + penjaminAktif.kecamatan : '',
  ].filter(Boolean).join(', ');
  const alamatPenjamin = [alamatDasarPenjamin, kelKecPenjamin].filter(Boolean).join(', ') || '—';
  const jenisLabel = fonnte.labelJenisBersih(labelJenisLitmas(litmas.jenis_litmas)) || '—';
  const tglSprint = fmtTglID(sprint.tgl_sprint) || '—';
  const tglMulai = fmtTglID(sprint.tgl_mulai_pelaksanaan || sprint.tgl_sprint) || '—';
  const tglPermintaan = litmas.tgl_permintaan ? fmtTglID(litmas.tgl_permintaan) : '—';
  const kop = `<div class="kop">
    <div>KEMENTERIAN IMIGRASI DAN PEMASYARAKATAN REPUBLIK INDONESIA</div>
    <div>DIREKTORAT JENDERAL PEMASYARAKATAN</div>
    ${INSTANSI.kanwil ? `<div>${escHtmlSprint(INSTANSI.kanwil.toUpperCase())}</div>` : ''}
    <div class="kop-bapas">${escHtmlSprint(INSTANSI.nama_panjang.toUpperCase())}</div>
    <div class="kop-alamat">${escHtmlSprint(INSTANSI.alamat_kop)}${INSTANSI.telepon ? ` Telepon : ${escHtmlSprint(INSTANSI.telepon)}` : ''}${(INSTANSI.website || INSTANSI.email) ? `<br>
    ${[INSTANSI.website ? 'website: ' + escHtmlSprint(INSTANSI.website) : '', INSTANSI.email ? 'Pos-el : ' + escHtmlSprint(INSTANSI.email) : ''].filter(Boolean).join('; ')}` : ''}</div>
  </div><hr class="kop-garis">`;
  const halaman = (untukSatu) => `<section class="halaman">
    ${kop}
    <h1>SURAT PERINTAH</h1>
    <p class="nomor">NOMOR: ${escHtmlSprint(sprint.nomor)}</p>
    <p class="kepala">KEPALA ${escHtmlSprint(INSTANSI.nama_panjang.toUpperCase())}</p>
    <table class="isi"><tbody>
      <tr><td class="label">Menimbang</td><td class="titik">:</td><td>
        <ol>
          <li>bahwa sebagai syarat pelaksanaan penempatan tahanan, perawatan tahanan, pembinaan awal, pemberian asimilasi, cuti mengunjungi keluarga, pembebasan bersyarat, cuti menjelang bebas, dan cuti bersyarat bagi warga binaan pemasyarakatan diperlukan laporan penelitian kemasyarakatan;</li>
          <li>bahwa berdasarkan pertimbangan diatas perlu memerintahkan Pembimbing Kemasyarakatan untuk melaksanakan pengumpulan data dan informasi guna penyusunan Laporan Penelitian Kemasyarakatan.</li>
        </ol></td></tr>
      <tr><td class="label">Dasar</td><td class="titik">:</td><td>
        <ol>
          <li>Undang-Undang Nomor 22 Tahun 2022 tentang Pemasyarakatan;</li>
          <li>Peraturan Menteri Hukum dan Hak Asasi Manusia Nomor 7 Tahun 2022 tentang Perubahan Kedua atas Peraturan Menteri Hukum dan Hak Asasi Manusia Nomor 3 Tahun 2018 tentang Syarat dan Tata Cara Pemberian Remisi, Asimilasi, Cuti Mengunjungi Keluarga, Pembebasan Bersyarat, Cuti Menjelang Bebas, dan Cuti Bersyarat;</li>
          <li>Surat dari ${escHtmlSprint(litmas.pemohon || '—')} Nomor : ${escHtmlSprint(litmas.no_permintaan || '—')} Tanggal ${escHtmlSprint(tglPermintaan)} Perihal Permintaan Permohonan Pembuatan Litmas ${escHtmlSprint(jenisLabel)} untuk Narapidana a.n ${escHtmlSprint(klien.nama || '—')}${nomorRegisterResmi(klien.no_register_lama || klien.no_registrasi) ? ` (No. Register Klien: ${escHtmlSprint(klien.no_register_lama || klien.no_registrasi)})` : ''}.</li>
        </ol></td></tr>
    </tbody></table>
    <p class="memerintahkan">MEMERINTAHKAN</p>
    <table class="isi"><tbody>
      <tr><td class="label">Kepada</td><td class="titik">:</td><td>
        <table class="kepada"><tbody>
          <tr><td>Nama</td><td>:</td><td>${escHtmlSprint(pk ? pk.nama : '—')}</td></tr>
          <tr><td>NIP</td><td>:</td><td>${escHtmlSprint(pk && pk.nip ? pk.nip : '—')}</td></tr>
          <tr><td>Pangkat/Golongan</td><td>:</td><td>${escHtmlSprint(pk && pk.pangkat_golongan ? pk.pangkat_golongan : '—')}</td></tr>
          <tr><td>Jabatan</td><td>:</td><td>${escHtmlSprint(pk && pk.jabatan ? pk.jabatan : 'Pembimbing Kemasyarakatan')}</td></tr>
        </tbody></table></td></tr>
      <tr><td class="label">Untuk</td><td class="titik">:</td><td>
        <ol>
          <li>${untukSatu}</li>
          <li>Pelaksanaan kegiatan wawancara dan observasi langsung dimulai pada tanggal ${escHtmlSprint(tglMulai)};</li>
          <li>Melaksanakan surat perintah ini dengan profesional dan penuh integritas;</li>
          <li>Tidak menerima SUAP dan GRATIFIKASI dari pihak manapun;</li>
          <li>Mendorong satuan kerja yang menjadi lokus kegiatan untuk memperhatikan pengisian Survei Persepsi Anti Korupsi dan Survei Persepsi Kualitas Pelayanan (SPAK-SPKP);</li>
          <li>Segera melaporkan hasil Penelitian Kemasyarakatan kepada Kepala ${escHtmlSprint(INSTANSI.nama_panjang)}.</li>
        </ol></td></tr>
    </tbody></table>
    <div class="ttd">
      <p>${escHtmlSprint(INSTANSI.kota_ttd)}, ${escHtmlSprint(tglSprint)}<br>Kepala,</p>
      <div class="ruang-ttd"></div>
      <p class="nama-kepala">${escHtmlSprint(INSTANSI.nama_kepala || '(........................)')}</p>
    </div>
  </section>`;
  const untukWbp = `Melaksanakan penggalian data dan informasi dalam rangka pembuatan Laporan Penelitian Kemasyarakatan (Litmas) untuk usulan ${escHtmlSprint(jenisLabel)}. Penggalian data dan informasi dilakukan dalam bentuk wawancara dan observasi langsung terhadap Warga Binaan Pemasyarakatan bernama ${escHtmlSprint(klien.nama || '—')} yang bersangkutan;`;
  const untukPenjamin = `Melaksanakan penggalian data dan informasi dalam rangka pembuatan Laporan Penelitian Kemasyarakatan (Litmas) untuk usulan ${escHtmlSprint(jenisLabel)}. Penggalian data dan informasi dilakukan dalam bentuk wawancara dan observasi langsung terhadap:
        <ol class="sub">
          <li>Penanggung Jawab/Penjamin bernama ${escHtmlSprint(namaPenjamin)} yang Beralamat di ${escHtmlSprint(alamatPenjamin)}; serta</li>
          <li>Pemerintah Setempat yang berada di lingkungan tempat tinggal Penanggung Jawab/Penjamin.</li>
        </ol>`;
  const buktiSpd = () => `<section class="halaman">
    ${kop}
    <h1>BUKTI PELAKSANAAN PERJALANAN DINAS DALAM KOTA</h1>
    <p class="nomor">${escHtmlSprint(INSTANSI.nama_panjang.toUpperCase())}</p>
    <table class="isi"><tbody>
      <tr><td class="label">Nomor</td><td class="titik">:</td><td>${escHtmlSprint(sprint.nomor)}</td></tr>
      <tr><td class="label">Tanggal</td><td class="titik">:</td><td>${escHtmlSprint(tglSprint)}</td></tr>
    </tbody></table>
    <table class="spd"><thead>
      <tr><th rowspan="2">No</th><th rowspan="2">Pelaksana SPD</th><th rowspan="2">Hari</th><th rowspan="2">Tanggal</th><th colspan="3">Pejabat/Petugas yang mengesahkan</th></tr>
      <tr><th>Nama</th><th>Jabatan</th><th>Tanda Tangan dan Stempel</th></tr>
    </thead><tbody>
      <tr><td>1</td><td>${escHtmlSprint(pk ? pk.nama : '—')}<br>NIP. ${escHtmlSprint(pk && pk.nip ? pk.nip : '—')}<br>${escHtmlSprint(pk && pk.jabatan ? pk.jabatan : 'Pembimbing Kemasyarakatan')}</td><td></td><td></td><td></td><td></td><td class="ruang-stempel"></td></tr>
    </tbody></table>
  </section>`;
  return `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8">
<title>Surat Perintah ${escHtmlSprint(sprint.nomor)}</title>
<style>
body{font-family:"Times New Roman",Times,serif;color:#111;margin:0;background:#f4f4f4}
.halaman{background:#fff;max-width:760px;margin:24px auto;padding:36px 44px;box-shadow:0 1px 6px rgba(0,0,0,.15);font-size:14px;line-height:1.5}
.kop{text-align:center;line-height:1.35}
.kop-bapas{font-weight:bold;font-size:16px}
.kop-alamat{font-size:12px}
.kop-garis{border:0;border-top:3px double #111;margin:10px 0 18px}
h1{font-size:16px;text-align:center;margin:0;text-decoration:underline}
.nomor{text-align:center;margin:4px 0 14px}
.kepala{text-align:center;font-weight:bold;margin:0 0 14px}
table.isi{width:100%;border-collapse:collapse}
table.isi td{vertical-align:top;padding:3px 0}
td.label{width:110px}
td.titik{width:16px}
ol{margin:0;padding-left:22px}
ol.sub{padding-left:22px}
.memerintahkan{text-align:center;font-weight:bold;margin:16px 0}
table.kepada{border-collapse:collapse}
table.kepada td{padding:1px 6px 1px 0;vertical-align:top}
.ttd{margin-left:auto;width:300px;margin-top:28px}
.ruang-ttd{height:84px}
.nama-kepala{font-weight:bold;text-decoration:underline;margin:0}
table.spd{width:100%;border-collapse:collapse;margin-top:16px}
table.spd th,table.spd td{border:1px solid #111;padding:8px;vertical-align:top;text-align:left}
.ruang-stempel{height:72px;min-width:130px}
.noprint{text-align:center;margin:18px}
@page{size:A4;margin:14mm 12mm}
@media print{body{background:#fff}.halaman{box-shadow:none;margin:0;padding:0;max-width:none;page-break-after:always}.halaman:last-of-type{page-break-after:auto}.noprint{display:none!important}}
</style></head><body>
<p class="noprint"><button onclick="window.print()" style="padding:10px 22px;font-size:15px;cursor:pointer">🖨 Cetak Sprint</button></p>
${halaman(untukWbp)}
${halaman(untukPenjamin)}
${buktiSpd()}
${buktiSpd()}
</body></html>`;
}

// GET sprint (halaman cetak). Sprint susulan untuk Litmas lama: bila belum
// ada sprint dan peminta pengelola registrasi (Admin TU/Kasubsi Registrasi/
// Kepala/Kasi/operator registrasi), sprint DRAFT dibuat saat halaman dibuka
// (tombol "Generate Sprint" menunjuk ke sini — endpoint baru tetap hanya 4
// sesuai rancangan §9). Peran lain yang berhak melihat (PK pemilik, Kasubsi
// seksi terkait) hanya membuka sprint yang SUDAH ada; bila belum ada,
// pesan ramah — tidak membuat sprint baru.
app.get('/api/litmas/:id/sprint', requireAuth, (req, res) => {
  const litmas = db.prepare('SELECT * FROM litmas WHERE id=?').get(req.params.id);
  if (!litmas || (req.user.peran !== 'ADMIN_TU' && litmasAtauKlienTerarsip(litmas))) return res.status(404).json({ error: 'Litmas tidak ditemukan' });
  if (!bolehLihatSprint(req.user, litmas)) return res.status(403).json({ error: 'Sprint ini bukan tugas Anda / bukan seksi Anda' });
  let sprint = sprintTerakhir(litmas.id);
  if (!sprint) {
    const bolehGenerateSusulan = adalahRegistrasi(req.user) || ['ADMIN_TU', 'KEPALA', 'KASI'].includes(req.user.peran);
    if (!bolehGenerateSusulan) return res.status(404).json({ error: 'Sprint belum dibuat untuk Litmas ini — hubungi Registrasi.' });
    const tugas = db.prepare("SELECT * FROM tugas_pk WHERE litmas_id IN (?, ?||'.0') ORDER BY id DESC LIMIT 1").get(sid(litmas.id), sid(litmas.id));
    const alur = cariAlurTerbuka(litmas.klien_id, litmas.id);
    sprint = generateSprint({
      litmas, tugasId: tugas ? tugas.id : null, alurId: alur ? alur.id : null,
      pkId: (tugas && tugas.pk_id) || litmas.pk_id || null, actorId: req.user.id,
    });
  }
  res.type('html').send(renderSprintHTML(sprint, litmas));
});
// Upload scan sprint yang sudah ditandatangani Kepala (Registrasi/Admin
// TU) -> status DRAFT menjadi TERBIT.
app.post('/api/litmas/:id/sprint/:sprintId/ttd', requireAuth, (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err) return res.status(400).json({ error: 'File tidak bisa diunggah. Gunakan PDF/JPG/PNG, maks 10MB.' });
    next();
  });
}, (req, res) => {
  const buangFile = () => { if (req.file) { try { fs.unlinkSync(req.file.path); } catch (e) {} } };
  if (!adalahRegistrasi(req.user) && req.user.peran !== 'ADMIN_TU') {
    buangFile();
    return res.status(403).json({ error: 'Hanya Registrasi atau Admin TU yang bisa mengunggah scan tanda tangan sprint' });
  }
  const litmas = db.prepare('SELECT * FROM litmas WHERE id=?').get(req.params.id);
  if (!litmas || (req.user.peran !== 'ADMIN_TU' && litmasAtauKlienTerarsip(litmas))) { buangFile(); return res.status(404).json({ error: 'Litmas tidak ditemukan' }); }
  const sprint = db.prepare('SELECT * FROM surat_perintah WHERE id=? AND litmas_id IN (?, ?||\'.0\')')
    .get(req.params.sprintId, sid(litmas.id), sid(litmas.id));
  if (!sprint) { buangFile(); return res.status(404).json({ error: 'Sprint tidak ditemukan untuk Litmas ini' }); }
  if (!req.file) return res.status(400).json({ error: 'File scan tanda tangan wajib diunggah (PDF/JPG/PNG, maks 10MB)' });
  const infoD = db.prepare('INSERT INTO dokumen (klien_id,litmas_id,jenis,nama_asli,nama_file,ukuran,mime,uploaded_by) VALUES (?,?,?,?,?,?,?,?)')
    .run(sid(litmas.klien_id), sid(litmas.id), 'Sprint Bertandatangan', req.file.originalname, req.file.filename, req.file.size, req.file.mimetype, sid(req.user.id));
  db.prepare("UPDATE surat_perintah SET dokumen_ttd_id=?, status='TERBIT' WHERE id=?").run(sid(infoD.lastInsertRowid), sprint.id);
  logAkt(litmas.klien_id, req.user.id, 'Sprint terbit', `Sprint ${sprint.nomor} ditandatangani Kepala — scan diunggah, status TERBIT`);
  res.json({ ok: true, sprint_id: sprint.id, status: 'TERBIT', dokumen_id: infoD.lastInsertRowid });
});
// Daftar log pengingat untuk Monitoring (scope Registrasi/Admin TU).
app.get('/api/pengingat', requireAuth, (req, res) => {
  if (!adalahRegistrasi(req.user) && req.user.peran !== 'ADMIN_TU') {
    return res.status(403).json({ error: 'Daftar pengingat hanya untuk Registrasi dan Admin TU' });
  }
  let where = '1=1'; const params = [];
  if (req.query.status) { where += ' AND p.status=?'; params.push(req.query.status); }
  if (req.query.litmas_id) { where += ' AND p.litmas_id IN (?, ?||\'.0\')'; params.push(sid(req.query.litmas_id), sid(req.query.litmas_id)); }
  const rows = db.prepare(`SELECT p.id,p.jenis,p.litmas_id,p.tugas_id,p.pk_id,p.status,p.alasan,p.created_at,
      u.nama AS pk_nama, l.no_permintaan AS litmas_no, k.nama AS klien_nama
    FROM pengingat_log p
    LEFT JOIN users u ON u.id=p.pk_id
    LEFT JOIN litmas l ON l.id=p.litmas_id
    LEFT JOIN klien k ON k.id=l.klien_id
    WHERE ${where} ORDER BY p.id DESC LIMIT 100`).all(...params);
  res.json({ fonnte_aktif: fonnteAktif() ? 1 : 0, rows });
});
// Kirim ulang satu baris pengingat GAGAL/DILEWATI. Pesan penunjukan/
// deadline dirender ulang dari data terkini (PK terkini setelah alih
// tugas); pesan UJI memakai teks yang tersimpan di baris log. Baris log
// yang sama diperbarui statusnya. Mengembalikan { status, alasan } atau
// { error, kode } untuk kegagalan prasyarat.
const PESAN_UJI_DEFAULT = `Pesan uji dari Monalisa — pengingat WhatsApp ${INSTANSI.nama} sudah aktif. Mohon tidak membalas pesan ini.`;
async function kirimUlangPengingat(log) {
  let pkId = log.pk_id || null;
  let target = null;
  let pesan = null;
  let hasil;
  if (log.jenis === 'UJI') {
    pkId = null;
    target = fonnte.normalisasiNoTelp(log.target);
    pesan = log.pesan || PESAN_UJI_DEFAULT;
    if (!fonnteAktif()) hasil = { ok: false, dilewati: true, alasan: 'Pengingat WhatsApp belum aktif', respons: null };
    else if (!target) hasil = { ok: false, dilewati: true, alasan: 'Nomor tujuan tidak valid', respons: null };
    else hasil = await fonnte.kirimFonnte({ target, message: pesan, token: tokenFonnteEfektif() });
  } else {
    const litmas = log.litmas_id ? db.prepare('SELECT * FROM litmas WHERE id=?').get(log.litmas_id) : null;
    if (!litmas) return { error: 'Litmas pengingat ini tidak ditemukan', kode: 400 };
    pkId = litmas.pk_id || log.pk_id || null; // PK terkini (setelah alih tugas), bukan penerima lama
    const pk = pkId ? db.prepare('SELECT * FROM users WHERE id=?').get(pkId) : null;
    pesan = log.jenis.startsWith('DEADLINE')
      ? fonnte.renderPesanDeadline({ ...dataPesanLitmas(litmas, pk), deadline: litmas.deadline, sisaHariKerja: sisaHariKerja(litmas.deadline, hariIniLocal()) })
      : fonnte.renderPesanPenunjukan({ ...dataPesanLitmas(litmas, pk), alihTugas: log.jenis === 'ALIH_TUGAS' });
    target = pk ? fonnte.normalisasiNoTelp(pk.no_telp) : null;
    if (!pk) hasil = { ok: false, dilewati: true, alasan: 'PK belum ditunjuk', respons: null };
    else if (!fonnteAktif()) hasil = { ok: false, dilewati: true, alasan: 'Pengingat WhatsApp belum aktif', respons: null };
    else if (!target) hasil = { ok: false, dilewati: true, alasan: 'Nomor HP PK belum diisi atau tidak valid', respons: null };
    else hasil = await fonnte.kirimFonnte({ target, message: pesan, token: tokenFonnteEfektif() });
  }
  const status = hasil.ok ? 'TERKIRIM' : (hasil.dilewati ? 'DILEWATI' : 'GAGAL');
  db.prepare('UPDATE pengingat_log SET pk_id=?, target=?, status=?, alasan=?, fonnte_id=?, respons=? WHERE id=?')
    .run(sid(pkId), target, status, hasil.alasan || null, hasil.fonnteId || null, hasil.respons || null, log.id);
  return { status, alasan: hasil.alasan || null };
}
// Kirim ulang dari Monitoring (Registrasi saja, gerbang v1.30 TIDAK
// dilonggarkan). Pesan uji bukan urusan Registrasi — hanya Admin Fonnte.
app.post('/api/pengingat/:id/kirim-ulang', requireAuth, async (req, res) => {
  if (!adalahRegistrasi(req.user)) {
    return res.status(403).json({ error: 'Hanya Registrasi yang bisa mengirim ulang pengingat' });
  }
  const log = db.prepare('SELECT * FROM pengingat_log WHERE id=?').get(req.params.id);
  if (!log) return res.status(404).json({ error: 'Pengingat tidak ditemukan' });
  if (log.litmas_id) { const litLog = db.prepare('SELECT * FROM litmas WHERE id=?').get(log.litmas_id); if (litLog && litmasAtauKlienTerarsip(litLog)) return res.status(404).json({ error: 'Pengingat tidak ditemukan' }); }
  if (log.status === 'TERKIRIM') return res.status(400).json({ error: 'Pengingat ini sudah terkirim' });
  if (log.jenis === 'UJI') return res.status(400).json({ error: 'Pesan uji hanya bisa dikirim ulang dari menu Admin Fonnte' });
  const hasil = await kirimUlangPengingat(log);
  if (hasil.error) return res.status(hasil.kode || 400).json({ error: hasil.error });
  res.json({ ok: true, id: log.id, status: hasil.status, alasan: hasil.alasan });
});

// ============ v1.32 — Ruang Admin Fonnte ============
// Kelola (token, pesan uji, kirim ulang) HANYA ADMIN_TU. KEPALA boleh
// melihat status + log + riwayat perubahan token (read-only, tanpa
// mutasi/kirim). Peran lain: menu tersembunyi + semua API 403.
// Token tidak pernah dikirim utuh ke browser — hanya bentuk tersamar
// (•••• + maks 4 karakter terakhir). Audit simpan/hapus token memakai
// tabel aktivitas yang sudah ada (klien_id NULL): siapa + kapan, TANPA
// nilai token.
const ADMIN_FONNTE_LIHAT = ['ADMIN_TU', 'KEPALA'];
function gerbangAdminFonnteLihat(req, res, pesan) {
  if (!ADMIN_FONNTE_LIHAT.includes(req.user.peran)) {
    res.status(403).json({ error: pesan || 'Menu Admin Fonnte hanya untuk Admin TU dan Kepala Bapas' });
    return false;
  }
  return true;
}
function gerbangAdminFonnteKelola(req, res, pesan) {
  if (req.user.peran !== 'ADMIN_TU') {
    res.status(403).json({ error: pesan || 'Hanya Admin TU yang bisa mengelola pengingat WhatsApp' });
    return false;
  }
  return true;
}
function ringkasanTokenFonnte() {
  const sumber = sumberTokenFonnte();
  const efektif = tokenFonnteEfektif();
  let diubahOleh = null, diubahPada = null;
  if (sumber === 'admin') {
    try {
      const r = db.prepare(`SELECT p.diubah_pada, u.nama AS diubah_nama FROM pengaturan p
        LEFT JOIN users u ON u.id=p.diubah_oleh WHERE p.kunci='fonnte_token'`).get();
      if (r) { diubahOleh = r.diubah_nama || null; diubahPada = r.diubah_pada || null; }
    } catch (e) { /* abaikan — ringkasan tetap jalan */ }
  }
  return {
    terpasang: !!efektif,
    sumber, // 'admin' | 'env' | 'tidak_ada'
    tersamar: fonnte.samarkanToken(efektif),
    diubah_oleh: diubahOleh,
    diubah_pada: diubahPada,
  };
}
// Cache status perangkat 60 detik (dokumentasi Fonnte menyebut API
// profil perangkat terbatas — jangan dihantam tiap render). Dibuang
// setiap token disimpan/dihapus; ?segar=1 memaksa baca ulang.
let cacheStatusFonnte = null;
app.get('/api/admin-fonnte', requireAuth, (req, res) => {
  if (!gerbangAdminFonnteLihat(req, res)) return;
  let audit = [];
  try {
    audit = db.prepare(`SELECT a.aksi, a.detail, a.created_at, u.nama AS user_nama
      FROM aktivitas a LEFT JOIN users u ON u.id=a.user_id
      WHERE a.klien_id IS NULL AND a.aksi IN ('Token Fonnte disimpan','Token Fonnte dihapus')
      ORDER BY a.id DESC LIMIT 20`).all();
  } catch (e) { audit = []; }
  res.json({
    boleh_kelola: req.user.peran === 'ADMIN_TU',
    fonnte_aktif: fonnteAktif() ? 1 : 0,
    token: ringkasanTokenFonnte(),
    audit,
  });
});
app.put('/api/admin-fonnte/token', requireAuth, (req, res) => {
  if (!gerbangAdminFonnteKelola(req, res)) return;
  // Hanya string yang diterima (number/object/array -> 400 ramah yang
  // sama, bukan dipaksa jadi teks).
  const mentah = req.body && typeof req.body === 'object' ? req.body.token : undefined;
  const token = typeof mentah === 'string' ? mentah.trim() : '';
  if (typeof mentah !== 'string' || !token || token.length < 8 || token.length > 255 || /\s/.test(token)) {
    return res.status(400).json({ error: 'Token tidak valid — tempel token perangkat apa adanya, tanpa spasi.' });
  }
  const sudahAda = !!tokenFonnteAdmin();
  db.prepare(`INSERT INTO pengaturan (kunci, nilai, diubah_oleh, diubah_pada)
    VALUES ('fonnte_token', ?, ?, datetime('now','localtime'))
    ON CONFLICT(kunci) DO UPDATE SET nilai=excluded.nilai, diubah_oleh=excluded.diubah_oleh, diubah_pada=excluded.diubah_pada`)
    .run(token, sid(req.user.id));
  cacheStatusFonnte = null;
  logAkt(null, req.user.id, 'Token Fonnte disimpan',
    sudahAda ? 'Token perangkat WhatsApp diganti oleh Admin TU (nilai tidak dicatat).'
             : 'Token perangkat WhatsApp disimpan oleh Admin TU (nilai tidak dicatat).');
  res.json({ ok: true, fonnte_aktif: 1, token: ringkasanTokenFonnte() });
});
app.delete('/api/admin-fonnte/token', requireAuth, (req, res) => {
  if (!gerbangAdminFonnteKelola(req, res)) return;
  const info = db.prepare("DELETE FROM pengaturan WHERE kunci='fonnte_token'").run();
  const terhapus = Number(info.changes) > 0;
  if (terhapus) {
    cacheStatusFonnte = null;
    logAkt(null, req.user.id, 'Token Fonnte dihapus',
      'Token perangkat WhatsApp yang diisi Admin TU dihapus (nilai tidak dicatat).');
  }
  res.json({ ok: true, terhapus, fonnte_aktif: fonnteAktif() ? 1 : 0, token: ringkasanTokenFonnte() });
});
app.get('/api/admin-fonnte/status', requireAuth, async (req, res) => {
  if (!gerbangAdminFonnteLihat(req, res)) return;
  if (!fonnteAktif()) {
    return res.json({ aktif: false, keadaan: 'belum_aktif', terhubung: false, pesan: 'Pengingat WhatsApp belum aktif — token belum diisi.' });
  }
  const segar = req.query.segar === '1';
  if (!segar && cacheStatusFonnte && (Date.now() - cacheStatusFonnte.pada) < 60000) {
    return res.json(cacheStatusFonnte.hasil);
  }
  const st = await fonnte.statusPerangkat({ token: tokenFonnteEfektif() });
  const hasil = {
    aktif: true,
    keadaan: st.ok ? (st.terhubung ? 'terhubung' : 'tidak_terhubung') : 'tidak_terbaca',
    terhubung: !!st.terhubung,
    perangkat: st.perangkat || null,
    nama_perangkat: st.namaPerangkat || null,
    paket: st.paket || null,
    kuota: st.kuota !== undefined ? st.kuota : null,
    total_pesan: st.totalPesan !== undefined ? st.totalPesan : null,
    kedaluwarsa: st.kedaluwarsa || null,
    pesan: st.pesan || null,
  };
  cacheStatusFonnte = { pada: Date.now(), hasil };
  res.json(hasil);
});
app.post('/api/admin-fonnte/uji', requireAuth, async (req, res) => {
  if (!gerbangAdminFonnteKelola(req, res)) return;
  const b = req.body || {};
  const target = fonnte.normalisasiNoTelp(b.nomor || b.target);
  if (!target) {
    return res.status(400).json({ error: 'Nomor HP tujuan tidak valid — isi nomor seluler, mis. 0812xxxxxxxx.' });
  }
  const pesan = String(b.pesan || '').trim().slice(0, 1000) || PESAN_UJI_DEFAULT;
  let hasil;
  if (!fonnteAktif()) hasil = { ok: false, dilewati: true, alasan: 'Pengingat WhatsApp belum aktif', respons: null };
  else hasil = await fonnte.kirimFonnte({ target, message: pesan, token: tokenFonnteEfektif() });
  const status = hasil.ok ? 'TERKIRIM' : (hasil.dilewati ? 'DILEWATI' : 'GAGAL');
  const info = db.prepare(`INSERT INTO pengingat_log
    (jenis,litmas_id,tugas_id,pk_id,target,status,alasan,fonnte_id,respons,tanggal,pesan)
    VALUES ('UJI',NULL,NULL,NULL,?,?,?,?,?,?,?)`)
    .run(target, status, hasil.alasan || null, hasil.fonnteId || null, hasil.respons || null, hariIniLocal(), pesan);
  res.json({ ok: true, id: info.lastInsertRowid, status, alasan: hasil.alasan || null, target });
});
app.get('/api/admin-fonnte/log', requireAuth, (req, res) => {
  if (!gerbangAdminFonnteLihat(req, res)) return;
  const STATUS_SAH = ['TERKIRIM', 'GAGAL', 'DILEWATI'];
  const JENIS_SAH = ['PENUNJUKAN', 'DEADLINE_H3', 'DEADLINE_H1', 'DEADLINE_LEWAT', 'ALIH_TUGAS', 'UJI'];
  let where = '1=1'; const params = [];
  if (STATUS_SAH.includes(req.query.status)) { where += ' AND p.status=?'; params.push(req.query.status); }
  if (JENIS_SAH.includes(req.query.jenis)) { where += ' AND p.jenis=?'; params.push(req.query.jenis); }
  const { page, limit, offset } = pageParams(req);
  const total = db.prepare(`SELECT COUNT(*) c FROM pengingat_log p WHERE ${where}`).get(...params).c;
  // Respons mentah layanan + id internal TIDAK dikirim ke browser.
  const rows = db.prepare(`SELECT p.id,p.jenis,p.litmas_id,p.tugas_id,p.pk_id,p.target,p.status,p.alasan,p.created_at,
      u.nama AS pk_nama, l.no_permintaan AS litmas_no, k.nama AS klien_nama
    FROM pengingat_log p
    LEFT JOIN users u ON u.id=p.pk_id
    LEFT JOIN litmas l ON l.id=p.litmas_id
    LEFT JOIN klien k ON k.id=l.klien_id
    WHERE ${where} ORDER BY p.id DESC LIMIT ? OFFSET ?`).all(...params, limit, offset)
    .map(r => ({ ...r, bisa_kirim_ulang: req.user.peran === 'ADMIN_TU' && r.status !== 'TERKIRIM' }));
  res.json({ rows, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) });
});
app.post('/api/admin-fonnte/log/:id/kirim-ulang', requireAuth, async (req, res) => {
  if (!gerbangAdminFonnteKelola(req, res)) return;
  const log = db.prepare('SELECT * FROM pengingat_log WHERE id=?').get(req.params.id);
  if (!log) return res.status(404).json({ error: 'Pengingat tidak ditemukan' });
  if (log.status === 'TERKIRIM') return res.status(400).json({ error: 'Pengingat ini sudah terkirim' });
  const hasil = await kirimUlangPengingat(log);
  if (hasil.error) return res.status(hasil.kode || 400).json({ error: hasil.error });
  res.json({ ok: true, id: log.id, status: hasil.status, alasan: hasil.alasan });
});

// ============ v1.37 — Integrasi Sprint Google Docs (Apps Script) ============
// Rancangan Fayhsa 13 Des 2026 08:27 WIB: template sprint ber-placeholder
// di Google Docs, alamat template diset di backend Apps Script; saat PK
// ditunjuk Monalisa mengirim data sprint minimal, backend membuat draft,
// membagikannya ke email Google PK, mengirim notifikasi WhatsApp link
// draft dari backend, dan mengembalikan URL + DOCX di jawaban permintaan
// yang sama (Monalisa lokal tidak bisa dijangkau callback cloud —
// endpoint callback di bawah disediakan untuk kelengkapan rancangan
// bila Monalisa kelak terjangkau, ber-token rahasia yang sama).
// Pengaturan (URL + token) dikelola Admin TU di kartu Admin Fonnte;
// Kepala hanya melihat status/log; peran lain 403. Token tidak pernah
// tampil utuh di browser/log/error. Kegagalan/timeout/belum diatur/
// email PK kosong TIDAK menggagalkan penunjukan: tercatat di
// sprint_integrasi_log dan sprint lokal v1.30 tetap cadangan.
// Idempoten: request_id stabil per tugas+PK; satu request_id hanya
// satu baris TERKIRIM (index unik parsial) sehingga dokumen tidak dobel
// walau penunjukan diulang, tugas dialihkan bolak-balik, atau callback
// datang sesudah jawaban langsung. Callback wajib request_id; tugas/PK
// yang ditunjuk harus ada (400). URL hasil ber-token (utuh maupun
// ter-encode berlapis) ditolak di lib, field callback (URL + nama
// dokumen) diredaksi sadar-decode + wa di-whitelist, sehingga token
// bentuk apa pun tidak tersimpan/terbaca di sprint_url, nama
// dokumen, maupun log (termasuk tampilan baris log lama). Litmas/klien terarsip
// (v1.34) dilewati di kedua jalur. Baris TERKIRIM tanpa dokumen_id
// boleh dikirim ulang khusus mengambil DOCX-nya.
function pengaturanNilai(kunci) {
  try {
    const r = db.prepare('SELECT nilai FROM pengaturan WHERE kunci=?').get(kunci);
    return r && r.nilai ? String(r.nilai).trim() : '';
  } catch (e) { return ''; }
}
function konfigurasiSprintApps() {
  const url = pengaturanNilai('apps_script_url');
  const token = pengaturanNilai('apps_script_token');
  return { url, token, terkonfigurasi: !!(url && token) };
}
function ringkasanSprintApps() {
  const k = konfigurasiSprintApps();
  let diubahOleh = null, diubahPada = null;
  try {
    const r = db.prepare(`SELECT p.diubah_pada, u.nama AS diubah_nama FROM pengaturan p
      LEFT JOIN users u ON u.id=p.diubah_oleh
      WHERE p.kunci IN ('apps_script_url','apps_script_token')
      ORDER BY p.diubah_pada DESC LIMIT 1`).get();
    if (r) { diubahOleh = r.diubah_nama || null; diubahPada = r.diubah_pada || null; }
  } catch (e) { /* abaikan — ringkasan tetap jalan */ }
  return {
    terkonfigurasi: k.terkonfigurasi,
    // URL bukan rahasia dan Admin TU perlu memeriksanya; hanya peran
    // lihat admin yang menerima ringkasan ini. Token hanya tersamar.
    url: k.url || null,
    token: { terpasang: !!k.token, tersamar: fonnte.samarkanToken(k.token) },
    diubah_oleh: diubahOleh,
    diubah_pada: diubahPada,
  };
}
function catatLogSprint(o) {
  // Penjaga terakhir M1: apa pun jalur pemanggilnya (jawaban langsung,
  // callback, kirim ulang), token rahasia bentuk apa pun (utuh/
  // ter-encode berlapis) tidak pernah tersimpan di log yang terbaca
  // Admin TU/Kepala, dan wa_status hanya nilai dikenal.
  const token = konfigurasiSprintApps().token;
  const info = db.prepare(`INSERT INTO sprint_integrasi_log
    (request_id,jenis,litmas_id,tugas_id,pk_id,status,alasan,sprint_url,dokumen_id,wa_status)
    VALUES (?,?,?,?,?,?,?,?,?,?)`)
    .run(o.requestId || null, o.jenis, sid(o.litmasId), sid(o.tugasId), sid(o.pkId),
      o.status,
      o.alasan ? sprintApps.bersihkanToken(o.alasan, token) : null,
      o.sprintUrl ? sprintApps.bersihkanToken(o.sprintUrl, token) : null,
      sid(o.dokumenId), sprintApps.waStatusSah(o.waStatus));
  return db.prepare('SELECT * FROM sprint_integrasi_log WHERE id=?').get(info.lastInsertRowid);
}
function requestIdSprint(tugasId, litmasId, pkId) {
  return tugasId ? `tugas-${tugasId}-pk-${pkId}` : `litmas-${litmasId}-pk-${pkId}`;
}
// Simpan hasil sukses (URL + DOCX) sebagai sprint_url Litmas + dokumen
// klien (pola uploads existing). Dipakai jawaban langsung DAN callback.
// Mengembalikan { dokumenId } atau melempar bila penulisan gagal
// (pemanggil mencatat GAGAL; file yatim dibersihkan di sini).
function simpanHasilSprint(o) {
  const litmas = db.prepare('SELECT * FROM litmas WHERE id=?').get(o.litmasId);
  if (!litmas) throw new Error('Litmas tidak ditemukan');
  // Penjaga terakhir M1: URL + nama dokumen yang tersimpan tidak boleh
  // mengandung token bentuk apa pun (utuh/ter-encode berlapis), dari
  // jalur mana pun hasil ini datang.
  const token = konfigurasiSprintApps().token;
  const urlAman = o.url ? sprintApps.bersihkanToken(o.url, token) : null;
  const docxNamaAman = sprintApps.namaFileDocxAman(
    sprintApps.bersihkanToken(o.docxNama || '', token), 'Sprint Litmas.docx');
  let dokumenId = null, namaFile = null;
  if (o.docx && o.docx.length) {
    const aman = String(docxNamaAman).replace(/[^a-zA-Z0-9._-]/g, '_');
    namaFile = `${Date.now()}-sprint-${o.litmasId}-${aman}`;
    fs.writeFileSync(path.join(__dirname, 'uploads', namaFile), o.docx);
  }
  try {
    db.exec('BEGIN');
    try {
      if (namaFile) {
        const info = db.prepare('INSERT INTO dokumen (klien_id,litmas_id,jenis,nama_asli,nama_file,ukuran,mime,uploaded_by) VALUES (?,?,?,?,?,?,?,?)')
          .run(sid(litmas.klien_id), sid(litmas.id), 'Sprint Litmas', docxNamaAman,
            namaFile, o.docx.length, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', sid(o.actorId));
        dokumenId = info.lastInsertRowid;
      }
      if (urlAman) db.prepare('UPDATE litmas SET sprint_url=? WHERE id=?').run(urlAman, litmas.id);
      db.exec('COMMIT');
    } catch (e) {
      try { db.exec('ROLLBACK'); } catch (e2) { /* abaikan */ }
      throw e;
    }
  } catch (e) {
    if (namaFile) { try { fs.unlinkSync(path.join(__dirname, 'uploads', namaFile)); } catch (e2) { /* abaikan */ } }
    throw e;
  }
  return { dokumenId };
}
// Data 17 placeholder sprint dari baris DB (satu tempat pemetaan,
// mengikuti format-sprint-litmas.md). no_surat_pemohon memakai
// no_permintaan dan tgl_surat_pemohon memakai tgl_permintaan (kolom
// surat pemohon tersendiri tidak ada; catatan di README backend).
function dataPlaceholderSprint(litmas, pk) {
  const klien = litmas && litmas.klien_id ? db.prepare('SELECT * FROM klien WHERE id=?').get(litmas.klien_id) : null;
  const penjamin = penjaminUntukLitmas(litmas); // v1.50 penjamin tertaut episode
  const hariIni = fmtTglID(hariIniLocal());
  return {
    nomor_urut: '…..',
    asal_surat: litmas.pemohon || '',
    no_surat_pemohon: litmas.no_permintaan || '',
    tgl_surat_pemohon: litmas.tgl_permintaan ? fmtTglID(litmas.tgl_permintaan) : '',
    jenis_litmas_label: fonnte.labelJenisBersih(labelJenisLitmas(litmas.jenis_litmas)) || '',
    nama_klien: klien ? (klien.nama || '') : '',
    nama_pk: pk ? (pk.nama || '') : '',
    nip_pk: pk && pk.nip ? pk.nip : '',
    pangkat_pk: pk && pk.pangkat_golongan ? pk.pangkat_golongan : '',
    jabatan_pk: pk && pk.jabatan ? pk.jabatan : 'Pembimbing Kemasyarakatan',
    nama_penjamin: (penjamin && penjamin.nama) || litmas.penjamin_nama || '',
    alamat_penjamin: (penjamin && penjamin.alamat) || litmas.penjamin_alamat || '',
    // v1.42 — kelurahan/kecamatan penjamin aktif (kunci persis pemetaan
    // backend Apps Script KelurahanPenjamin/KecamatanPenjamin); alamat
    // utuh di atas tetap terkirim apa adanya.
    kelurahan_penjamin: (penjamin && penjamin.kelurahan) || '',
    kecamatan_penjamin: (penjamin && penjamin.kecamatan) || '',
    tgl_mulai_pelaksanaan: hariIni,
    tgl_sprint: hariIni,
    ttd_kepala: '',
  };
}
const sprintSedangKirim = new Set();
// Proses satu permintaan sprint sampai tercatat di log. Tidak melempar:
// semua hasil menjadi baris log TERKIRIM/GAGAL/DILEWATI.
async function prosesSprintAppsScript(o) {
  const jenis = o.jenis || (o.alihTugas ? 'ALIH_TUGAS' : 'PENUNJUKAN');
  const requestId = o.requestId || requestIdSprint(o.tugasId, o.litmasId, o.pkId);
  const dasar = { requestId, jenis, litmasId: o.litmasId, tugasId: o.tugasId, pkId: o.pkId };
  try {
    const litmas = db.prepare('SELECT * FROM litmas WHERE id=?').get(o.litmasId);
    const pk = db.prepare('SELECT * FROM users WHERE id=?').get(o.pkId);
    if (!litmas || !pk) {
      return catatLogSprint({ ...dasar, status: 'DILEWATI', alasan: 'Litmas atau PK tidak ditemukan' });
    }
    // Gerbang arsip v1.34 (M3): Litmas/klien terarsip tidak diproses —
    // penunjukan/alih maupun kirim ulang log lama tidak mengirim data
    // terarsip ke Google dan tidak menyimpan hasil apa pun.
    if (litmasAtauKlienTerarsip(litmas)) {
      return catatLogSprint({ ...dasar, status: 'DILEWATI', alasan: 'Litmas atau klien terarsip — draft sprint dilewati' });
    }
    const sudah = db.prepare("SELECT id, dokumen_id FROM sprint_integrasi_log WHERE request_id=? AND status='TERKIRIM' LIMIT 1").get(requestId);
    // Pengecualian kirim ulang: baris TERKIRIM yang dokumen_id-nya
    // kosong (DOCX tidak terbaca) boleh diproses lagi khusus untuk
    // mengambil file Word-nya; baris yang sama diperbarui, bukan
    // baris TERKIRIM kedua.
    const ambilDocxSusulan = !!(o.ambilDocxSusulan && sudah && !sudah.dokumen_id);
    if (sudah && !ambilDocxSusulan) {
      return catatLogSprint({ ...dasar, status: 'DILEWATI', alasan: 'Draft sprint untuk penunjukan ini sudah dibuat' });
    }
    const konfig = konfigurasiSprintApps();
    if (!konfig.terkonfigurasi) {
      return catatLogSprint({ ...dasar, status: 'DILEWATI', alasan: 'Integrasi sprint belum diatur Admin TU' });
    }
    if (!sprintApps.emailGoogleValid(pk.email_google)) {
      return catatLogSprint({ ...dasar, status: 'DILEWATI', alasan: 'Email Google PK belum diisi di Manajemen User' });
    }
    if (sprintSedangKirim.has(requestId)) {
      return catatLogSprint({ ...dasar, status: 'DILEWATI', alasan: 'Draft sprint untuk penunjukan ini sedang dibuat' });
    }
    sprintSedangKirim.add(requestId);
    let hasil;
    try {
      hasil = await sprintApps.kirimPermintaanSprint({
        url: konfig.url,
        token: konfig.token,
        requestId,
        emailPk: pk.email_google,
        noHpPk: fonnte.normalisasiNoTelp(pk.no_telp) || '',
        data: dataPlaceholderSprint(litmas, pk),
        // Batas tunggu bisa dipendekkan khusus uji otomatis.
        timeoutMs: process.env.NODE_ENV === 'test' && process.env.APPS_SCRIPT_TIMEOUT_MS
          ? Number(process.env.APPS_SCRIPT_TIMEOUT_MS) : undefined,
      });
    } finally {
      sprintSedangKirim.delete(requestId);
    }
    if (!hasil.ok) {
      return catatLogSprint({ ...dasar, status: hasil.dilewati ? 'DILEWATI' : 'GAGAL', alasan: hasil.alasan });
    }
    // Diarsipkan selagi backend bekerja: hasil tidak disimpan.
    const litmasSegar = db.prepare('SELECT * FROM litmas WHERE id=?').get(o.litmasId);
    if (!litmasSegar || litmasAtauKlienTerarsip(litmasSegar)) {
      return catatLogSprint({ ...dasar, status: 'DILEWATI', alasan: 'Litmas atau klien terarsip — draft sprint dilewati' });
    }
    // Balapan dengan callback/permintaan lain yang sudah menyimpan:
    // index unik TERKIRIM adalah penjaga terakhir supaya tidak dobel.
    const sudahLagi = db.prepare("SELECT id, dokumen_id FROM sprint_integrasi_log WHERE request_id=? AND status='TERKIRIM' LIMIT 1").get(requestId);
    if (sudahLagi && !(ambilDocxSusulan && !sudahLagi.dokumen_id)) {
      return catatLogSprint({ ...dasar, status: 'DILEWATI', alasan: 'Draft sprint untuk penunjukan ini sudah dibuat', sprintUrl: hasil.url });
    }
    const simpan = simpanHasilSprint({
      litmasId: litmas.id, url: hasil.url, docx: hasil.docx,
      docxNama: hasil.docxNama, actorId: o.actorId || pk.id,
    });
    if (sudahLagi) {
      // Ambil DOCX susulan: lengkapi baris TERKIRIM yang sama
      // (dokumen_id yang tadinya kosong), tanpa baris TERKIRIM kedua.
      const token = konfigurasiSprintApps().token;
      db.prepare('UPDATE sprint_integrasi_log SET dokumen_id=?, sprint_url=?, wa_status=?, alasan=? WHERE id=?')
        .run(sid(simpan.dokumenId), sprintApps.bersihkanToken(hasil.url, token),
          sprintApps.waStatusSah(hasil.wa),
          hasil.catatan ? sprintApps.bersihkanToken(hasil.catatan, token) : null,
          sudahLagi.id);
      return db.prepare('SELECT * FROM sprint_integrasi_log WHERE id=?').get(sudahLagi.id);
    }
    try {
      return catatLogSprint({
        ...dasar, status: 'TERKIRIM', alasan: hasil.catatan || null,
        sprintUrl: hasil.url, dokumenId: simpan.dokumenId, waStatus: hasil.wa || null,
      });
    } catch (e) {
      if (/UNIQUE constraint/i.test(String(e && e.message))) {
        return catatLogSprint({ ...dasar, status: 'DILEWATI', alasan: 'Draft sprint untuk penunjukan ini sudah dibuat', sprintUrl: hasil.url });
      }
      throw e;
    }
  } catch (e) {
    console.log('v1.37 sprint integrasi gagal dicatat:', e.message);
    try {
      return catatLogSprint({ ...dasar, status: 'GAGAL', alasan: 'Draft sprint gagal dibuat — sprint lokal tetap tersedia, kirim ulang dari log' });
    } catch (e2) { return null; }
  }
}
// v1.39 — Notif WhatsApp SATU PESAN (keputusan Fayhsa 13 Des 2026
// 10:50–10:51 WIB pilihan (a)): penunjukan/alih tugas mengirim tepat
// satu WhatsApp dari Monalisa berisi notif penunjukan + link draft
// surat perintah, terkirim SESUDAH link diterima dari backend draft
// sprint. Token Fonnte hanya ada di Monalisa — backend tidak perlu
// mengirim WhatsApp sendiri untuk notif ini.
// Orkestrator ini menggantikan pasangan pemicu lama
// (picuPengingatPenunjukan + picuSprintAppsScript) di kedua handler
// tugas. Handler tetap menjawab segera (fire-and-forget); yang
// ditahan hanya WhatsApp-nya, bukan penunjukan/alih itu sendiri.
// - Integrasi terkonfigurasi (url+token ada): TUNGGU
//   prosesSprintAppsScript selesai dulu — batas tunggu = timeout
//   backend 60 detik (bawaan lib/sprint-apps-script.js; khusus uji
//   bisa dipendekkan APPS_SCRIPT_TIMEOUT_MS) — baru render pesan dari
//   baris litmas+pk segar dan kirim satu WhatsApp. Backend
//   sukses/gagal/timeout/email PK kosong/sudah dibuat/melempar:
//   WhatsApp TETAP terkirim sesudahnya (link draft bila tersimpan,
//   selain itu link manual lama bila ada, selain itu teks menu Tugas
//   Saya dari template; khusus alih tugas link hasil integrasi atas
//   nama PK lama disaring sprintUrlBolehIkutAlih — M2).
// - Integrasi TIDAK terkonfigurasi: perilaku lama persis — WhatsApp
//   langsung tanpa menunggu, log sprint DILEWATI tetap tercatat.
// Antrean berurutan per tugas (putaran 2, blocker B1): kejadian
// penunjukan/alih untuk tugas yang sama TIDAK dibuang selagi kejadian
// sebelumnya masih menunggu backend (jendela sampai 60 detik) —
// kejadian berikutnya mengantre di belakangnya (promise chain
// in-memory per tugasId) dan diproses sesuai urutan masuk, sehingga
// tiap kejadian sah menghasilkan tepat satu WhatsApp + satu baris
// pengingat_log + satu baris sprint_integrasi_log, dan urutan
// WhatsApp = urutan kejadian. Alih balik ke PK yang draft-nya sudah
// dibuat tetap DILEWATI sudah dibuat + WhatsApp ber-link draft PK
// penerima sendiri (sprintUrlBolehIkutAlih membaca sprint_url baris
// TERKIRIM request_id tugas+PK penerima, bukan litmas.sprint_url
// penulis terakhir; request_id per tugas+PK + dedupe TERKIRIM di
// prosesSprintAppsScript tidak berubah; dedupe log PENUNJUKAN di
// kirimDanCatatPengingat tetap berlaku). Pemicu dobel persis — jenis
// + PK sama dengan kejadian terakhir yang masih antre/berjalan untuk
// tugas itu, tanpa kejadian lain di antaranya — dilewati sebagai satu
// kejadian yang sama (terutama ALIH_TUGAS yang tidak punya kunci
// dedupe log). Kegagalan satu kejadian tidak mengunci antrean
// berikutnya (ekor rantai tidak pernah menolak), dan entri antrean
// dibersihkan sesudah kosong supaya tidak bocor. Batasan sadar:
// antrean hanya di memori — restart server selagi kejadian masih
// antre/menunggu backend menghilangkan WhatsApp kejadian itu beserta
// baris lognya yang belum tertulis (lihat entri v1.39 di AGENTS.md).
async function prosesPenunjukanSatuPesan(o) {
  if (konfigurasiSprintApps().terkonfigurasi) {
    let hasilSprint = null;
    try {
      hasilSprint = await prosesSprintAppsScript(o);
    } catch (e) {
      // prosesSprintAppsScript dirancang tidak melempar; bila tetap
      // melempar, WhatsApp penunjukan tidak boleh ikut hilang.
      console.log('v1.39 draft sprint dilewati, WhatsApp tetap dikirim:', e.message);
    }
    return kirimPengingatPenunjukanSegar({ ...o, hasilSprint });
  }
  const janjiWa = kirimPengingatPenunjukanSegar(o);
  janjiWa.catch(() => {}); // penolakan ditangani await di bawah
  try {
    await prosesSprintAppsScript(o);
  } catch (e) {
    console.log('v1.39 draft sprint dilewati, WhatsApp tetap dikirim:', e.message);
  }
  return janjiWa;
}
const antreanPenunjukan = new Map(); // kunci tugas -> { ekor, terakhir }
function picuPenunjukanSatuPesan(o) {
  const jenis = o.alihTugas ? 'ALIH_TUGAS' : 'PENUNJUKAN';
  const kunciTugas = String(o.tugasId || ('litmas-' + o.litmasId));
  const kunciKejadian = `${jenis}:${o.pkId}`;
  let antrean = antreanPenunjukan.get(kunciTugas);
  // Dobel persis berurutan selagi kejadian yang sama masih
  // antre/berjalan: satu kejadian, jangan dobel.
  if (antrean && antrean.terakhir === kunciKejadian) return;
  if (!antrean) {
    antrean = { ekor: Promise.resolve(), terakhir: null };
    antreanPenunjukan.set(kunciTugas, antrean);
  }
  antrean.terakhir = kunciKejadian;
  const jalan = antrean.ekor.then(() => prosesPenunjukanSatuPesan(o));
  // Ekor yang disimpan tidak pernah menolak: kejadian berikutnya
  // tetap jalan walau kejadian ini gagal/melempar.
  antrean.ekor = jalan.catch(e => console.log('v1.39 notif penunjukan dilewati:', e.message));
  const ekorIni = antrean.ekor;
  ekorIni.then(() => {
    // Bersihkan hanya bila tidak ada kejadian lebih baru yang antre
    // di belakang kejadian ini.
    if (antrean.ekor === ekorIni && antreanPenunjukan.get(kunciTugas) === antrean) {
      antreanPenunjukan.delete(kunciTugas);
    }
  });
}

// --- API pengaturan + log (pola gerbang v1.32: kelola ADMIN_TU saja,
//     KEPALA lihat status/log, peran lain 403) ---
app.get('/api/admin-sprint', requireAuth, (req, res) => {
  if (!gerbangAdminFonnteLihat(req, res, 'Pengaturan sprint hanya untuk Admin TU dan Kepala Bapas')) return;
  let audit = [];
  try {
    audit = db.prepare(`SELECT a.aksi, a.detail, a.created_at, u.nama AS user_nama
      FROM aktivitas a LEFT JOIN users u ON u.id=a.user_id
      WHERE a.klien_id IS NULL AND a.aksi IN ('Pengaturan sprint disimpan','Pengaturan sprint dihapus')
      ORDER BY a.id DESC LIMIT 20`).all();
  } catch (e) { audit = []; }
  res.json({ boleh_kelola: req.user.peran === 'ADMIN_TU', sprint: ringkasanSprintApps(), audit });
});
app.put('/api/admin-sprint/pengaturan', requireAuth, (req, res) => {
  if (!gerbangAdminFonnteKelola(req, res, 'Hanya Admin TU yang bisa mengelola integrasi sprint')) return;
  const b = req.body && typeof req.body === 'object' ? req.body : {};
  const adaUrl = b.url !== undefined;
  const adaToken = b.token !== undefined;
  if (!adaUrl && !adaToken) {
    return res.status(400).json({ error: 'Isi alamat layanan sprint dan/atau token rahasia.' });
  }
  let urlBaru = null, tokenBaru = null;
  if (adaUrl) {
    if (typeof b.url !== 'string' || !sprintApps.urlAppsScriptValid(b.url.trim())) {
      return res.status(400).json({ error: 'Alamat layanan sprint tidak valid — tempel alamat hasil deploy apa adanya (diawali https://).' });
    }
    urlBaru = b.url.trim();
  }
  if (adaToken) {
    if (typeof b.token !== 'string' || b.token.trim().length < 12 || b.token.trim().length > 255 || /\s/.test(b.token.trim())) {
      return res.status(400).json({ error: 'Token rahasia tidak valid — buat token acak panjang (minimal 12 karakter, tanpa spasi), sama persis dengan di backend sprint.' });
    }
    tokenBaru = b.token.trim();
  }
  const simpan = db.prepare(`INSERT INTO pengaturan (kunci, nilai, diubah_oleh, diubah_pada)
    VALUES (?, ?, ?, datetime('now','localtime'))
    ON CONFLICT(kunci) DO UPDATE SET nilai=excluded.nilai, diubah_oleh=excluded.diubah_oleh, diubah_pada=excluded.diubah_pada`);
  if (urlBaru) simpan.run('apps_script_url', urlBaru, sid(req.user.id));
  if (tokenBaru) simpan.run('apps_script_token', tokenBaru, sid(req.user.id));
  logAkt(null, req.user.id, 'Pengaturan sprint disimpan',
    `Pengaturan integrasi sprint diperbarui oleh Admin TU (${[urlBaru ? 'alamat layanan' : null, tokenBaru ? 'token rahasia' : null].filter(Boolean).join(' + ')}; nilai token tidak dicatat).`);
  res.json({ ok: true, sprint: ringkasanSprintApps() });
});
app.delete('/api/admin-sprint/pengaturan', requireAuth, (req, res) => {
  if (!gerbangAdminFonnteKelola(req, res, 'Hanya Admin TU yang bisa mengelola integrasi sprint')) return;
  const info = db.prepare("DELETE FROM pengaturan WHERE kunci IN ('apps_script_url','apps_script_token')").run();
  const terhapus = Number(info.changes) > 0;
  if (terhapus) {
    logAkt(null, req.user.id, 'Pengaturan sprint dihapus',
      'Alamat layanan dan token rahasia integrasi sprint dihapus oleh Admin TU (nilai tidak dicatat).');
  }
  res.json({ ok: true, terhapus, sprint: ringkasanSprintApps() });
});
app.get('/api/admin-sprint/log', requireAuth, (req, res) => {
  if (!gerbangAdminFonnteLihat(req, res, 'Log sprint hanya untuk Admin TU dan Kepala Bapas')) return;
  const STATUS_SAH = ['TERKIRIM', 'GAGAL', 'DILEWATI'];
  let where = '1=1'; const params = [];
  if (STATUS_SAH.includes(req.query.status)) { where += ' AND s.status=?'; params.push(req.query.status); }
  const { page, limit, offset } = pageParams(req);
  const total = db.prepare(`SELECT COUNT(*) c FROM sprint_integrasi_log s WHERE ${where}`).get(...params).c;
  const tokenLog = konfigurasiSprintApps().token;
  const rows = db.prepare(`SELECT s.id,s.jenis,s.litmas_id,s.tugas_id,s.pk_id,s.status,s.alasan,s.sprint_url,s.dokumen_id,s.wa_status,s.created_at,
      u.nama AS pk_nama, l.no_permintaan AS litmas_no, k.nama AS klien_nama,
      (CASE WHEN l.arsip_pada IS NOT NULL OR k.arsip_pada IS NOT NULL THEN 1 ELSE 0 END) AS sprint_terarsip
    FROM sprint_integrasi_log s
    LEFT JOIN users u ON u.id=s.pk_id
    LEFT JOIN litmas l ON l.id=s.litmas_id
    LEFT JOIN klien k ON k.id=l.klien_id
    WHERE ${where} ORDER BY s.id DESC LIMIT ? OFFSET ?`).all(...params, limit, offset)
    .map(r => {
      const { sprint_terarsip, ...baris } = r;
      return {
        ...baris,
        // Baris lama pun tidak boleh menampilkan token bentuk apa pun
        // (utuh/ter-encode berlapis) ke Admin TU/Kepala; wa_status
        // hanya nilai dikenal.
        alasan: baris.alasan ? sprintApps.bersihkanToken(baris.alasan, tokenLog) : baris.alasan,
        sprint_url: baris.sprint_url ? sprintApps.bersihkanToken(baris.sprint_url, tokenLog) : baris.sprint_url,
        wa_status: sprintApps.waStatusSah(baris.wa_status),
        // TERKIRIM tanpa dokumen_id (file Word tidak terbaca) boleh
        // dikirim ulang untuk mengambil DOCX-nya; data terarsip tidak.
        bisa_kirim_ulang: req.user.peran === 'ADMIN_TU' && !sprint_terarsip
          && !!r.litmas_id && !!r.pk_id
          && (r.status !== 'TERKIRIM' || !r.dokumen_id),
      };
    });
  res.json({ rows, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) });
});
app.post('/api/admin-sprint/log/:id/kirim-ulang', requireAuth, async (req, res) => {
  if (!gerbangAdminFonnteKelola(req, res, 'Hanya Admin TU yang bisa mengelola integrasi sprint')) return;
  const log = db.prepare('SELECT * FROM sprint_integrasi_log WHERE id=?').get(req.params.id);
  if (!log) return res.status(404).json({ error: 'Catatan sprint tidak ditemukan' });
  // TERKIRIM yang sudah ber-dokumen tidak dikirim ulang; TERKIRIM
  // tanpa dokumen_id boleh, khusus untuk mengambil file Word-nya.
  // Litmas/klien terarsip ditolak di prosesSprintAppsScript (log
  // DILEWATI, data terarsip tidak dikirim ke Google).
  if (log.status === 'TERKIRIM' && log.dokumen_id) return res.status(400).json({ error: 'Draft sprint ini sudah dibuat' });
  if (!log.litmas_id || !log.pk_id) return res.status(400).json({ error: 'Catatan ini tidak bisa dikirim ulang' });
  const hasil = await prosesSprintAppsScript({
    jenis: 'KIRIM_ULANG', litmasId: log.litmas_id, tugasId: log.tugas_id,
    pkId: log.pk_id, requestId: log.request_id || undefined, actorId: req.user.id,
    ambilDocxSusulan: log.status === 'TERKIRIM' && !log.dokumen_id,
  });
  res.json({ ok: true, id: hasil ? hasil.id : null, status: hasil ? hasil.status : 'GAGAL', alasan: hasil ? hasil.alasan : null });
});

// --- Callback ber-token (kelengkapan rancangan Fayhsa) ---
// Backend sprint boleh mengirim balik { secret, request_id, litmas_id,
// tugas_id, pk_id, url, docx_base64, docx_nama } bila Monalisa kelak
// terjangkau dari cloud. Token salah/belum diatur -> 401 umum; token
// tidak pernah ditampilkan. Idempoten per request_id seperti jalur
// jawaban langsung.
function tokenSprintCocok(kiriman) {
  const token = konfigurasiSprintApps().token;
  if (!token || typeof kiriman !== 'string' || !kiriman) return false;
  const a = Buffer.from(kiriman);
  const b = Buffer.from(token);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
app.post('/api/sprint/callback', (req, res) => {
  const b = req.body && typeof req.body === 'object' ? req.body : {};
  if (!tokenSprintCocok(b.secret !== undefined ? b.secret : b.token)) {
    return res.status(401).json({ ok: false, error: 'Tidak diizinkan' });
  }
  const token = konfigurasiSprintApps().token;
  // request_id WAJIB (M2): tanpa itu idempotensi tidak bisa dijaga dan
  // callback berulang membuat dokumen dobel.
  const requestId = typeof b.request_id === 'string' ? b.request_id.trim().slice(0, 128) : '';
  if (!requestId) {
    return res.status(400).json({ ok: false, error: 'request_id wajib diisi' });
  }
  // Id yang dikirim harus bilangan bulat positif; bentuk lain ditolak
  // 400 di sini, bukan meledak jadi 500 di query/simpan dokumen.
  const idSah = (v) => {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(v);
    return Number.isInteger(n) && n > 0 ? n : NaN;
  };
  let litmasId = idSah(b.litmas_id);
  let tugasId = idSah(b.tugas_id);
  let pkId = idSah(b.pk_id);
  if (Number.isNaN(litmasId) || Number.isNaN(tugasId) || Number.isNaN(pkId)) {
    return res.status(400).json({ ok: false, error: 'Data callback tidak valid' });
  }
  // request_id bentuk tugas-<id>-pk-<id> / litmas-<id>-pk-<id> cukup
  // untuk menemukan Litmas/PK bila field id tidak dikirim.
  const mTugas = /^tugas-(\d+)-pk-(\d+)$/.exec(requestId);
  const mLitmas = /^litmas-(\d+)-pk-(\d+)$/.exec(requestId);
  if (!tugasId && mTugas) tugasId = Number(mTugas[1]);
  if (!pkId && (mTugas || mLitmas)) pkId = Number((mTugas || mLitmas)[2]);
  if (!litmasId && mLitmas) litmasId = Number(mLitmas[1]);
  // Tugas/PK yang ditunjuk harus ada (400, bukan 500, tanpa dokumen
  // yatim) — diperiksa sebelum Litmas supaya request_id yang menunjuk
  // tugas tidak ada tidak menyamar jadi 404 Litmas.
  if (tugasId) {
    const t = db.prepare('SELECT * FROM tugas_pk WHERE id=?').get(tugasId);
    if (!t) return res.status(400).json({ ok: false, error: 'Tugas pada request_id tidak ditemukan' });
    if (litmasId && Number(t.litmas_id) !== litmasId) {
      return res.status(400).json({ ok: false, error: 'Tugas pada request_id bukan untuk Litmas ini' });
    }
    if (!litmasId) litmasId = t.litmas_id ? Number(t.litmas_id) : null;
    if (!litmasId) return res.status(400).json({ ok: false, error: 'Tugas pada request_id tidak tertaut Litmas' });
  }
  if (pkId && !db.prepare('SELECT id FROM users WHERE id=?').get(pkId)) {
    return res.status(400).json({ ok: false, error: 'PK pada request_id tidak ditemukan' });
  }
  const litmas = litmasId ? db.prepare('SELECT * FROM litmas WHERE id=?').get(litmasId) : null;
  if (!litmas) return res.status(404).json({ ok: false, error: 'Litmas tidak ditemukan' });
  const dasar = { requestId, jenis: 'CALLBACK', litmasId: litmas.id, tugasId, pkId };
  // Gerbang arsip v1.34 (M3): hasil untuk Litmas/klien terarsip tidak
  // disimpan; tercatat DILEWATI supaya terlihat di log.
  if (litmasAtauKlienTerarsip(litmas)) {
    catatLogSprint({ ...dasar, status: 'DILEWATI', alasan: 'Litmas atau klien terarsip — draft sprint dilewati' });
    return res.status(409).json({ ok: false, error: 'Litmas atau klien terarsip — draft sprint tidak disimpan' });
  }
  // M1: token yang digemakan layanan diredaksi sadar-decode dari URL
  // + nama file sebelum disimpan/ditampilkan — bentuk utuh, ter-
  // encode, maupun double-encoded sama-sama tertangkap; sisa yang
  // masih mengandung token ditolak. wa hanya nilai yang dikenal.
  const urlMentah = typeof (b.url || b.sprint_url) === 'string' ? String(b.url || b.sprint_url).trim() : '';
  const url = sprintApps.bersihkanToken(urlMentah, token);
  if (url && (!/^https:\/\//i.test(url) || /localhost|127\.0\.0\.1/i.test(url) || url.length > 1000
    || sprintApps.mengandungToken(url, token))) {
    return res.status(400).json({ ok: false, error: 'Tautan dokumen tidak sah' });
  }
  const docx = sprintApps.dekodeDocxBase64(b.docx_base64);
  if (!url && !docx) {
    return res.status(400).json({ ok: false, error: 'Kirim tautan dokumen dan/atau file Word sprint' });
  }
  const docxNama = sprintApps.namaFileDocxAman(
    sprintApps.bersihkanToken(b.docx_nama || '', token), 'Sprint Litmas.docx');
  const waStatus = sprintApps.waStatusSah(b.wa);
  const sudah = db.prepare("SELECT id, dokumen_id FROM sprint_integrasi_log WHERE request_id=? AND status='TERKIRIM' LIMIT 1").get(requestId);
  if (sudah && (sudah.dokumen_id || !docx)) {
    catatLogSprint({ ...dasar, status: 'DILEWATI', alasan: 'Draft sprint untuk penunjukan ini sudah dibuat', sprintUrl: url || null });
    return res.json({ ok: true, duplikat: true });
  }
  try {
    const simpan = simpanHasilSprint({
      litmasId: litmas.id, url: url || null, docx,
      docxNama, actorId: pkId || null,
    });
    if (sudah) {
      // Baris TERKIRIM yang dokumen_id-nya kosong dilengkapi DOCX
      // susulan ini; baris yang sama diperbarui, bukan dobel.
      db.prepare('UPDATE sprint_integrasi_log SET dokumen_id=?, sprint_url=COALESCE(?,sprint_url), wa_status=?, alasan=NULL WHERE id=?')
        .run(sid(simpan.dokumenId), url || null, waStatus, sudah.id);
      return res.json({ ok: true, dokumen_id: simpan.dokumenId });
    }
    try {
      catatLogSprint({
        ...dasar, status: 'TERKIRIM',
        alasan: docx ? null : 'Tautan sprint tersimpan, tetapi file Word-nya tidak terbaca',
        sprintUrl: url || null, dokumenId: simpan.dokumenId,
        waStatus,
      });
    } catch (e) {
      if (/UNIQUE constraint/i.test(String(e && e.message))) return res.json({ ok: true, duplikat: true });
      throw e;
    }
    return res.json({ ok: true, dokumen_id: simpan.dokumenId });
  } catch (e) {
    console.log('v1.37 callback sprint gagal:', e.message);
    return res.status(500).json({ ok: false, error: 'Draft sprint gagal disimpan' });
  }
});

// ---------- Tugas PK ----------
const TUGAS_BUAT_ROLES = ['KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'ADMIN_TU'];
const TUGAS_ALIH_ROLES = ['KEPALA', 'KASI', 'ADMIN_TU', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER'];
app.get('/api/tugas', requireAuth, (req, res) => {
  // v1.34 — tugas milik klien/Litmas/assign terarsip tidak tampil.
  let where = "k.arsip_pada IS NULL AND (t.litmas_id IS NULL OR NOT EXISTS (SELECT 1 FROM litmas la WHERE la.id=CAST(t.litmas_id AS INTEGER) AND la.arsip_pada IS NOT NULL)) AND (t.kedudukan_id IS NULL OR NOT EXISTS (SELECT 1 FROM kedudukan_hukum kha WHERE kha.id=CAST(t.kedudukan_id AS INTEGER) AND kha.arsip_pada IS NOT NULL))", params = [];
  // PK: HANYA tugas dengan pk_id = dia (?pk_id dari PK diabaikan) —
  // kecuali PK pemegang fungsi Operator Registrasi/Bimkemas (v1.10),
  // yang melihat semua tugas seperti staff.
  if (req.user.peran === 'PK' && !punyaFungsi(req.user.id, 'OPERATOR_REGISTRASI') && !punyaFungsi(req.user.id, 'OPERATOR_BIMKEMAS')) {
    where += ' AND t.pk_id = ?'; params.push(req.user.id);
  } else if (req.query.pk_id) {
    where += ' AND t.pk_id = ?'; params.push(req.query.pk_id);
  }
  if (req.query.status) { where += ' AND t.status = ?'; params.push(req.query.status); }
  if (req.query.klien_id) { where += ' AND t.klien_id = ?'; params.push(req.query.klien_id); }
  const sql = `SELECT t.*, k.nama AS klien_nama, k.no_registrasi AS klien_no_registrasi, k.no_register_lama AS klien_no_register_lama, u.nama AS pk_nama
    FROM tugas_pk t JOIN klien k ON k.id=t.klien_id LEFT JOIN users u ON u.id=t.pk_id
    WHERE ${where} ORDER BY CASE t.status WHEN 'BARU' THEN 0 WHEN 'DIPROSES' THEN 1 ELSE 2 END, (t.deadline IS NULL), t.deadline ASC, t.id DESC`;
  const total = db.prepare(`SELECT COUNT(*) c FROM tugas_pk t JOIN klien k ON k.id=t.klien_id WHERE ${where}`).get(...params).c;
  let rows;
  if (req.query.page == null && req.query.limit == null) rows = db.prepare(sql).all(...params);
  else { const { limit, offset } = pageParams(req); rows = db.prepare(sql + ' LIMIT ? OFFSET ?').all(...params, limit, offset); }
  // v1.30 — status pengingat terakhir + sprint per tugas (aditif).
  rows = rows.map(t => {
    const sp = t.litmas_id ? sprintTerakhir(t.litmas_id) : null;
    const sifat = sifatTugasDari(t);
    return { ...t, sifat_tugas: sifat, sifat_label: sifat === 'AD_HOC' ? 'Ad-hoc (non-layanan)' : 'Penunjukan PK (layanan)', pengingat_terakhir: pengingatTerakhirUntukTugas(t.id), sprint: sp ? { id: sp.id, nomor: sp.nomor, status: sp.status } : null, fonnte_aktif: fonnteAktif() ? 1 : 0 };
  });
  res.json(pagedResult(req, rows, total));
});
app.post('/api/tugas', requireAuth, requireMatrixOrFungsi('tugas-pk', 'buat', ['OPERATOR_REGISTRASI', 'OPERATOR_BIMKEMAS'], ...TUGAS_BUAT_ROLES), (req, res) => {
  const b = req.body || {};
  // v1.50 — Penunjukan PK satu pintu: tugas ber-tautan layanan
  // (litmas/kedudukan/registrasi) adalah Penunjukan PK resmi per
  // episode, hanya Bagian Registrasi/Admin TU, dan lahir lewat
  // penunjukanPkResmi (tugas + surat + sprint + satu pengingat,
  // semua salinan pk_id sama, deadline dari Litmas terkait).
  // Tugas manual tanpa tautan layanan hanya ad-hoc non-layanan
  // berlabel jelas: tidak mengubah pk_id klien/litmas/kedudukan,
  // tidak menerbitkan surat/sprint/pengingat penunjukan.
  const berLayanan = !!(b.litmas_id || b.kedudukan_id || b.registrasi_id);
  if (berLayanan && !adalahBagianRegistrasi(req.user)) {
    return res.status(403).json({ error: 'Penunjukan PK hanya oleh Bagian Registrasi' });
  }
  if (!berLayanan && b.sifat_tugas && String(b.sifat_tugas).toUpperCase() === 'LAYANAN') {
    return res.status(400).json({ error: 'Tugas layanan lahir dari Penunjukan PK wizard Registrasi (langkah Penunjukan PK & Tugas) dengan layanan yang sudah di-assign. Tugas manual di sini hanya ad-hoc non-layanan.' });
  }
  if (!b.pk_id) return res.status(400).json({ error: 'pk_id wajib diisi' });
  const pk = db.prepare("SELECT * FROM users WHERE id=? AND peran='PK' AND aktif=1").get(b.pk_id);
  if (!pk) return res.status(400).json({ error: 'PK tidak ditemukan / tidak aktif' });
  if (!b.klien_id) return res.status(400).json({ error: 'klien_id wajib diisi' });
  if (tolakKlienTerarsip(req, res, b.klien_id, 'membuat tugas')) return;
  const k = getKlienUntukRegistrasi(req.user, b.klien_id); // v1.50 Bagian Registrasi menunjuk PK lintas seksi (Anak/Dewasa)
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  if (k.arsip_pada) return res.status(409).json({ error: 'Klien ini terarsip — pulihkan dulu dari menu Arsip sebelum membuat tugas.' });
  if (!b.jenis_tugas || !String(b.jenis_tugas).trim()) return res.status(400).json({ error: 'jenis_tugas wajib diisi' });
  let litmasRow = null, kedRow = null, regRow = null;
  if (b.registrasi_id) {
    regRow = db.prepare('SELECT * FROM registrasi WHERE id=?').get(b.registrasi_id);
    if (!regRow) return res.status(404).json({ error: 'Registrasi tidak ditemukan' });
    if (regRow.klien_id && Number(regRow.klien_id) !== Number(k.id)) return res.status(400).json({ error: 'Registrasi bukan milik klien ini' });
  }
  if (b.kedudukan_id) {
    kedRow = db.prepare('SELECT * FROM kedudukan_hukum WHERE id=?').get(b.kedudukan_id);
    if (!kedRow) return res.status(404).json({ error: 'Kedudukan tidak ditemukan' });
    if (Number(kedRow.klien_id) !== Number(k.id)) return res.status(400).json({ error: 'Kedudukan bukan milik klien ini' });
    if (kedRow.arsip_pada) return res.status(409).json({ error: 'Assign layanan ini terarsip — pulihkan dulu dari menu Arsip sebelum menunjuk PK.' });
  }
  if (b.litmas_id) {
    litmasRow = db.prepare('SELECT * FROM litmas WHERE id=?').get(b.litmas_id);
    if (!litmasRow) return res.status(404).json({ error: 'Litmas tidak ditemukan' });
    if (Number(litmasRow.klien_id) !== Number(k.id)) return res.status(400).json({ error: 'Litmas bukan milik klien ini' });
    if (litmasRow.arsip_pada) return res.status(409).json({ error: 'Litmas ini terarsip — pulihkan dulu dari menu Arsip sebelum menunjuk PK.' });
  }
  if (!berLayanan) {
    const deadlineAdhoc = b.deadline || tambahHariKerja(hariIniLocal(), 7);
    const info = db.prepare("INSERT INTO tugas_pk (pk_id,klien_id,jenis_tugas,deskripsi,deadline,dibuat_oleh,sifat_tugas) VALUES (?,?,?,?,?,?,'AD_HOC')")
      .run(sid(b.pk_id), sid(k.id), b.jenis_tugas, b.deskripsi || null, deadlineAdhoc, sid(req.user.id));
    logAkt(k.id, req.user.id, 'Tugas ad-hoc dibuat', `${b.jenis_tugas} untuk ${pk.nama}, deadline ${deadlineAdhoc} (ad-hoc non-layanan)`);
    return res.json({ ok: true, id: info.lastInsertRowid, deadline: deadlineAdhoc, sifat_tugas: 'AD_HOC', sifat_label: 'Ad-hoc (non-layanan)', surat_tugas: null });
  }
  // Episode layanan: kedudukan/litmas saling melengkapi tautannya
  // lewat alur/registrasi episode yang sama bila salah satu kosong.
  let kedudukanId = b.kedudukan_id || (regRow && regRow.kedudukan_id) || null;
  if (!kedudukanId && litmasRow) {
    const alurLit = db.prepare("SELECT kedudukan_id FROM alur_kasus WHERE litmas_id IN (?, ?||'.0') AND kedudukan_id IS NOT NULL ORDER BY id DESC LIMIT 1").get(sid(litmasRow.id), sid(litmasRow.id));
    if (alurLit) kedudukanId = alurLit.kedudukan_id;
  }
  const hasil = penunjukanPkResmi({
    klien: k, pk, actorId: req.user.id,
    registrasiId: b.registrasi_id || null, kedudukanId,
    litmasId: b.litmas_id || null, jenisTugas: b.jenis_tugas,
    deskripsi: b.deskripsi || null, deadline: b.deadline || null,
    alasanAlih: b.alasan_alih || null,
  });
  res.json({ ok: true, id: hasil.tugasId, deadline: hasil.deadline, sifat_tugas: 'LAYANAN', sifat_label: 'Penunjukan PK (layanan)', alih: hasil.alih, surat_tugas: hasil.suratTugas });
});

app.get('/api/tugas/:id', requireAuth, (req, res) => {
  const t = db.prepare(`SELECT t.*, k.nama AS klien_nama, k.no_registrasi AS klien_no_registrasi, k.no_register_lama AS klien_no_register_lama, u.nama AS pk_nama
    FROM tugas_pk t JOIN klien k ON k.id=t.klien_id LEFT JOIN users u ON u.id=t.pk_id WHERE t.id=?`).get(req.params.id);
  if (!t) return res.status(404).json({ error: 'Tugas tidak ditemukan' });
  if (req.user.peran !== 'ADMIN_TU') {
    const kArsip = db.prepare('SELECT arsip_pada FROM klien WHERE id=?').get(t.klien_id);
    const lArsip = t.litmas_id ? db.prepare('SELECT arsip_pada FROM litmas WHERE id=?').get(t.litmas_id) : null;
    if ((kArsip && kArsip.arsip_pada) || (lArsip && lArsip.arsip_pada)) return res.status(404).json({ error: 'Tugas tidak ditemukan' });
  }
  if (req.user.peran === 'PK' && t.pk_id !== req.user.id) return res.status(403).json({ error: 'Tugas ini bukan milik Anda' });
  res.json(t);
});
app.put('/api/tugas/:id', requireAuth, (req, res) => {
  const t = db.prepare('SELECT * FROM tugas_pk WHERE id=?').get(req.params.id);
  if (!t || (req.user.peran !== 'ADMIN_TU' && (barisTerarsip('klien', t.klien_id) || barisTerarsip('litmas', t.litmas_id) || barisTerarsip('kedudukan_hukum', t.kedudukan_id)))) return res.status(404).json({ error: 'Tugas tidak ditemukan' });
  const b = req.body || {};
  // (a) PK pemilik: hanya transisi status BARU -> DIPROSES/SELESAI atau
  // DIPROSES -> SELESAI. SELESAI menandai litmas.siap_review=1 bila ada
  // litmas_id (status Litmas TIDAK diubah).
  // v1.47 — Operator Registrasi berperan PK mengalihkan tugas
  // Litmas/registrasi lewat cabang alih di bawah, bukan cabang status.
  const operatorAlih = adalahBagianRegistrasi(req.user) && b.pk_id !== undefined && Number(b.pk_id) !== Number(t.pk_id);
  if (req.user.peran === 'PK' && !operatorAlih) {
    if (t.pk_id !== req.user.id) return res.status(403).json({ error: 'Tugas ini bukan milik Anda' });
    if (b.pk_id !== undefined && Number(b.pk_id) !== t.pk_id) return res.status(403).json({ error: 'PK tidak boleh mengalihkan tugas' });
    const statusBaru = b.status;
    if (!statusBaru) return res.status(400).json({ error: 'status wajib diisi' });
    const TRANSISI = { BARU: ['DIPROSES', 'SELESAI'], DIPROSES: ['SELESAI'], SELESAI: [] };
    if (!TRANSISI[t.status].includes(statusBaru)) return res.status(400).json({ error: `Transisi status tugas ${t.status} → ${statusBaru} tidak diizinkan` });
    // v1.52 — Tugas Selesai untuk Litmas = Litmas Selesai, dan
    // aturan v1.47 tidak dilemahkan: wajib bukti pelaksanaan
    // tercatat dulu. Tanpa bukti diarahkan Perbarui Litmas.
    const litmasTugas = t.litmas_id ? db.prepare('SELECT * FROM litmas WHERE id=?').get(t.litmas_id) : null;
    if (statusBaru === 'SELESAI' && litmasTugas && litmasTugas.status !== 'Selesai' && !buktiPelaksanaanLitmasAda(litmasTugas)) {
      return res.status(400).json({ error: 'Tugas Litmas belum bisa dinyatakan Selesai — unggah dulu bukti pelaksanaan (surat tugas bertanda tangan dan/atau foto bukti) lewat Perbarui Litmas, lalu tandai Tugas Selesai' });
    }
    const tglSelesai = statusBaru === 'SELESAI' ? hariIniLocal() : t.tgl_selesai;
    db.prepare('UPDATE tugas_pk SET status=?, tgl_selesai=? WHERE id=?').run(statusBaru, tglSelesai, t.id);
    let litmasStatusBaru = litmasTugas ? litmasTugas.status : null;
    if (statusBaru === 'SELESAI' && litmasTugas) {
      db.prepare("UPDATE litmas SET status='Selesai', siap_review=1 WHERE id=?").run(litmasTugas.id);
      litmasStatusBaru = 'Selesai';
      if (litmasTugas.status !== 'Selesai') {
        try {
          const alurT = cariAlurTerbuka(t.klien_id, litmasTugas.id);
          if (alurT) {
            db.prepare(`INSERT INTO bukti_pelaksanaan (alur_id,jenis,judul,catatan,created_by) VALUES (?,?,?,?,?)`)
              .run(sid(alurT.id), 'LITMAS', 'Litmas dikirim', `Litmas ${litmasTugas.no_permintaan || litmasTugas.id} selesai dan dikirim untuk anev`, sid(req.user.id));
            setTahapAlur(alurT.id, 'LITMAS_SELESAI', { eventJenis: 'LITMAS_DIKIRIM', judul: 'Litmas selesai & dikirim', catatan: `Litmas ${litmasTugas.no_permintaan || litmasTugas.id} — menunggu pemeriksaan anev`, actorId: req.user.id, refTabel: 'litmas', refId: litmasTugas.id });
          }
        } catch (e) { /* abaikan */ }
      }
      logAkt(t.klien_id, req.user.id, 'Tugas Litmas selesai', `Tugas ${t.jenis_tugas} selesai — Litmas Selesai dan siap di-review anev`);
    } else if (statusBaru === 'DIPROSES' && litmasTugas && litmasTugas.status === 'Masuk') {
      db.prepare("UPDATE litmas SET status='Diproses' WHERE id=?").run(litmasTugas.id);
      litmasStatusBaru = 'Diproses';
      logAkt(t.klien_id, req.user.id, 'Tugas diperbarui', `Tugas ${t.jenis_tugas} menjadi DIPROSES — Litmas Diproses`);
    } else {
      logAkt(t.klien_id, req.user.id, 'Tugas diperbarui', `Tugas ${t.jenis_tugas} menjadi ${statusBaru}`);
    }
    // v1.11 — PK klik "Mulai" (BARU → DIPROSES) = parameter PK sedang
    // melaksanakan: bukti MULAI_KERJA otomatis + alur ke PELAKSANAAN.
    if (statusBaru === 'DIPROSES' && t.alur_id) {
      try {
        const alurM = db.prepare("SELECT * FROM alur_kasus WHERE id=? AND status='BERJALAN'").get(t.alur_id);
        if (alurM && tahapAlurTurunan(alurM) === 'SURAT_TUGAS') {
          db.prepare(`INSERT INTO bukti_pelaksanaan (alur_id,tugas_id,jenis,judul,catatan,created_by) VALUES (?,?,?,?,?,?)`)
            .run(sid(alurM.id), sid(t.id), 'MULAI_KERJA', 'PK mulai mengerjakan tugas', `Tugas ${t.jenis_tugas} dimulai oleh ${req.user.nama}`, sid(req.user.id));
          setTahapAlur(alurM.id, 'PELAKSANAAN', { eventJenis: 'MULAI_KERJA', judul: 'PK mulai mengerjakan tugas', catatan: `${t.jenis_tugas} — ${req.user.nama}`, actorId: req.user.id, refTabel: 'tugas_pk', refId: t.id });
        }
      } catch (e) { console.log('v1.11 alur (tugas mulai) dilewati:', e.message); }
    }
    return res.json({ ok: true, status_tugas: statusBaru, litmas_status: litmasStatusBaru });
  }
  // (b) Alih tugas resmi satu jalur: tugas layanan dialihkan lewat
  // penunjukanPkResmi (semua salinan pk_id episode ikut, termasuk
  // kedudukan/surat/catatan layanan; sprint + satu pengingat ke PK
  // baru). Tugas ad-hoc non-layanan hanya berganti pelaksana tugas
  // itu sendiri, tanpa menyentuh data layanan.
  if (TUGAS_ALIH_ROLES.includes(req.user.peran) || adalahBagianRegistrasi(req.user)) {
    const sifat = sifatTugasDari(t);
    if (sifat === 'LAYANAN' && !adalahBagianRegistrasi(req.user)) {
      return res.status(403).json({ error: 'Pengalihan Penunjukan PK hanya oleh Bagian Registrasi' });
    }
    if (b.pk_id === undefined) return res.status(403).json({ error: 'Peran Anda hanya boleh mengalihkan tugas (pk_id + alasan_alih)' });
    if (t.status === 'SELESAI') return res.status(400).json({ error: 'Tugas yang sudah SELESAI tidak bisa dialihkan' });
    const alasan = (b.alasan_alih || '').trim();
    if (!alasan) return res.status(400).json({ error: 'alasan_alih wajib diisi saat mengalihkan tugas' });
    const pkBaru = db.prepare("SELECT * FROM users WHERE id=? AND peran='PK' AND aktif=1").get(b.pk_id);
    if (!pkBaru) return res.status(400).json({ error: 'PK baru tidak ditemukan / tidak aktif' });
    if (sifat === 'AD_HOC') {
      db.prepare('UPDATE tugas_pk SET pk_id=?, alasan_alih=?, sifat_tugas=? WHERE id=?').run(sid(b.pk_id), alasan, 'AD_HOC', t.id);
      logAkt(t.klien_id, req.user.id, 'Tugas ad-hoc dialihkan', `Tugas ad-hoc ${t.jenis_tugas} dialihkan ke ${pkBaru.nama} — alasan: ${alasan}`);
      return res.json({ ok: true, sifat_tugas: 'AD_HOC' });
    }
    const kAlih = db.prepare('SELECT * FROM klien WHERE id=?').get(t.klien_id);
    const hasilAlih = penunjukanPkResmi({
      klien: kAlih, pk: pkBaru, actorId: req.user.id,
      tugasId: t.id,
      registrasiId: t.registrasi_id || null, kedudukanId: t.kedudukan_id || null,
      litmasId: t.litmas_id || null, jenisTugas: t.jenis_tugas,
      deskripsi: t.deskripsi || null, deadline: t.deadline || null,
      alasanAlih: alasan,
    });
    return res.json({ ok: true, id: hasilAlih.tugasId, deadline: hasilAlih.deadline, sifat_tugas: 'LAYANAN', alih: hasilAlih.alih });
  }
  // (c) Selain itu tolak.
  return res.status(403).json({ error: 'Tidak berhak mengubah tugas ini' });
});

// ============ v1.11 — Alur Otomatis + Monitoring Real-Time ============
// Satu usulan/layanan = satu alur kasus yang terbentuk OTOMATIS mengikuti
// handler yang sudah ada; endpoint di bawah ini hanya MEMBACA alur,
// mencatat bukti pelaksanaan, menjadwalkan sidang dari antrean TPP, dan
// menyajikan monitoring. Keputusan hukum tetap manusia.
function alurUntukUser(user, alurId) {
  const a = db.prepare('SELECT * FROM alur_kasus WHERE id=?').get(alurId);
  if (!a) return null;
  // v1.34 — alur milik klien/kedudukan/Litmas terarsip tidak bisa
  // dibuka non-Admin TU (detail, surat tugas, bukti, cetak semua
  // lewat sini): 404 seperti alur tidak ditemukan. Admin TU tetap
  // bisa untuk audit/pulihkan.
  if (user.peran !== 'ADMIN_TU' && alurTerarsip(a)) return null;
  if (user.peran === 'PK' && a.pk_id !== user.id && !punyaFungsi(user.id, 'OPERATOR_TPP')) {
    // Alur belum ditugaskan ke PK manapun tapi kliennya sudah caseload
    // PK ini (usulan kedua klien lama) → tetap boleh dilihat.
    const k = a.klien_id ? db.prepare('SELECT pk_id FROM klien WHERE id=?').get(a.klien_id) : null;
    if (!k || String(k.pk_id) !== String(user.id)) return 'forbidden'; // v1.20.1: k.pk_id TEXT di snapshot
  }
  if (a.klien_id && (user.peran === 'KASI' || user.peran.startsWith('KASUBSI'))) {
    const k = db.prepare('SELECT kategori FROM klien WHERE id=?').get(a.klien_id);
    if (k && k.kategori !== (user.seksi === 'BKA' ? 'Anak' : 'Dewasa')) return 'forbidden';
  }
  return a;
}
function escHtml(s) { return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
app.get('/api/alur', requireAuth, requireMatrix('alur', 'lihat', 'KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'PK', 'ADMIN_TU'), (req, res) => {
  const sc = alurScopeWhere(req.user, 'a');
  let where = sc.where, params = [...sc.params];
  if (req.query.klien_id) { where += ' AND a.klien_id = ?'; params.push(req.query.klien_id); }
  if (req.query.tahap) { where += ` AND ${tahapAlurTurunanSQL('a')} = ?`; params.push(req.query.tahap); }
  if (req.query.pk_id) { where += ' AND a.pk_id = ?'; params.push(req.query.pk_id); }
  if (req.query.status) {
    // Status alur turunan dari tahap proyeksi (SELESAI/DITOLAK/BERJALAN).
    if (req.query.status === 'SELESAI') where += ` AND ${tahapAlurTurunanSQL('a')}='SELESAI'`;
    else if (req.query.status === 'DITOLAK') where += ` AND ${tahapAlurTurunanSQL('a')}='DITOLAK'`;
    else where += ` AND ${tahapAlurTurunanSQL('a')} NOT IN ('SELESAI','DITOLAK')`;
  }
  const q = (req.query.q || '').trim();
  if (q) { where += ' AND (k.nama LIKE ? OR k.no_registrasi LIKE ?)'; params.push(`%${q}%`, `%${q}%`); }
  const sql = `SELECT a.*, k.nama AS klien_nama, k.no_registrasi AS no_registrasi, k.kategori AS kategori, u.nama AS pk_nama, l.no_permintaan AS litmas_no
    FROM alur_kasus a LEFT JOIN klien k ON k.id=a.klien_id LEFT JOIN users u ON u.id=a.pk_id LEFT JOIN litmas l ON l.id=a.litmas_id
    WHERE ${where} ORDER BY a.id DESC`;
  const denganEvents = !!req.query.klien_id;
  const perkaya = (rows) => rows.map(r => {
    const proyeksi = proyeksiAlur(r);
    const v = { ...proyeksi, surat_tugas: db.prepare('SELECT id, nomor, status FROM surat_tugas WHERE alur_id=? ORDER BY id DESC LIMIT 1').get(r.id) || null };
    if (denganEvents) v.events = alurEvents(r.id);
    return v;
  });
  if (req.query.page == null && req.query.limit == null) return res.json(perkaya(db.prepare(sql).all(...params)));
  const { page, limit, offset } = pageParams(req);
  const total = db.prepare(`SELECT COUNT(*) c FROM alur_kasus a LEFT JOIN klien k ON k.id=a.klien_id WHERE ${where}`).get(...params).c;
  const rows = db.prepare(sql + ' LIMIT ? OFFSET ?').all(...params, limit, offset);
  res.json({ rows: perkaya(rows), total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) });
});
app.get('/api/alur/:id', requireAuth, requireMatrix('alur', 'lihat', 'KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'PK', 'ADMIN_TU'), (req, res) => {
  const a = alurUntukUser(req.user, req.params.id);
  if (!a) return res.status(404).json({ error: 'Alur tidak ditemukan' });
  if (a === 'forbidden') return res.status(403).json({ error: 'Alur ini bukan caseload Anda / bukan seksi Anda' });
  const v = alurView(a);
  const events = alurEvents(a.id);
  const bukti = db.prepare(`SELECT b.*, u.nama AS created_nama, d.nama_asli AS dokumen_nama FROM bukti_pelaksanaan b LEFT JOIN users u ON u.id=b.created_by LEFT JOIN dokumen d ON d.id=b.dokumen_id WHERE b.alur_id=? ORDER BY b.created_at DESC, b.id DESC`).all(a.id);
  const sidang = a.litmas_id ? db.prepare(`SELECT st.* FROM sidang_klien sk JOIN sidang_tpp st ON st.id=sk.sidang_id WHERE sk.litmas_id IN (?, ?||\'.0\') ORDER BY sk.id DESC LIMIT 1`).get(sid(a.litmas_id), sid(a.litmas_id)) : null;
  const finalisasi = sidang ? finalisasiDenganDokumen(sidang.id) : null;
  res.json({ ...v, events, bukti, sidang: sidang || null, finalisasi });
});
app.get('/api/alur/:id/surat-tugas', requireAuth, (req, res) => {
  const a = alurUntukUser(req.user, req.params.id);
  if (!a) return res.status(404).json({ error: 'Alur tidak ditemukan' });
  if (a === 'forbidden') return res.status(403).json({ error: 'Alur ini bukan caseload Anda / bukan seksi Anda' });
  const st = db.prepare('SELECT * FROM surat_tugas WHERE alur_id=? ORDER BY id DESC LIMIT 1').get(a.id);
  if (!st) return res.status(404).json({ error: 'Alur ini belum punya surat tugas' });
  res.json(st);
});
// Cetak surat tugas (halaman print-friendly). DRAFT — template resmi
// menyusul dari Fayhsa; penanda DRAFT tercetak jelas di halaman.
app.get('/api/surat-tugas/:id/cetak', requireAuth, (req, res) => {
  const st = db.prepare('SELECT * FROM surat_tugas WHERE id=?').get(req.params.id);
  if (!st) return res.status(404).json({ error: 'Surat tugas tidak ditemukan' });
  const a = alurUntukUser(req.user, st.alur_id);
  if (!a) return res.status(404).json({ error: 'Alur tidak ditemukan' });
  if (a === 'forbidden') return res.status(403).json({ error: 'Surat tugas ini bukan caseload Anda / bukan seksi Anda' });
  const k = st.klien_id ? db.prepare('SELECT * FROM klien WHERE id=?').get(st.klien_id) : null;
  const pk = st.pk_id ? db.prepare('SELECT * FROM users WHERE id=?').get(st.pk_id) : null;
  const lit = a.litmas_id ? db.prepare('SELECT * FROM litmas WHERE id=?').get(a.litmas_id) : null;
  const tglTerbit = new Date((st.tgl_terbit || hariIniLocal()) + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  res.type('html').send(`<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>Surat Tugas ${escHtml(st.nomor)}</title>
  <style>body{font-family:Georgia,serif;max-width:720px;margin:32px auto;padding:0 24px;color:#111}h1{font-size:15px;text-align:center;margin:0}h2{font-size:17px;text-align:center;margin:6px 0 2px}.sub{text-align:center;font-size:13px}.draft{display:inline-block;border:2px solid #b00;color:#b00;padding:2px 10px;font-weight:bold;letter-spacing:2px;margin:10px auto}table{width:100%;border-collapse:collapse;margin:16px 0}td{padding:6px 8px;vertical-align:top;font-size:14px}td:first-child{width:170px}.ttd{display:flex;justify-content:space-between;margin-top:56px;text-align:center;font-size:14px}.muted{color:#555;font-size:12px}@page{size:A4;margin:14mm 12mm}h1{color:#0B1F3A}hr{border:0;border-top:2px solid #C9A227}table{font-variant-numeric:tabular-nums}tr{break-inside:avoid}@media print{body{margin:0;max-width:none;padding:0}.noprint{display:none!important}}</style></head><body>
  <h1>${escHtml(INSTANSI.nama_panjang.toUpperCase())}</h1>
  <p class="sub">${escHtml(INSTANSI.alamat_surat_tugas)} • Direktorat Jenderal Pemasyarakatan</p><hr>
  <div style="text-align:center"><span class="draft">DRAFT — TEMPLATE RESMI MENYUSUL</span></div>
  <h2>SURAT TUGAS</h2>
  <p class="sub">Nomor: <b>${escHtml(st.nomor)}</b></p>
  <p>Kepala ${escHtml(INSTANSI.nama_panjang)} menugaskan kepada:</p>
  <table><tbody>
    <tr><td>Nama</td><td><b>${escHtml(pk ? pk.nama : '-')}</b>${pk && pk.jabatan_fungsional ? ' (' + escHtml(JABATAN_LABEL[pk.jabatan_fungsional] || pk.jabatan_fungsional) + ')' : ''}</td></tr>
    <tr><td>Jabatan</td><td>Pembimbing Kemasyarakatan — Seksi ${escHtml(pk ? pk.seksi : '-')}</td></tr>
    <tr><td>Klien</td><td><b>${escHtml(k ? k.nama : '-')}</b>${k ? ' • No. Register ' + escHtml(k.no_register_lama || k.no_registrasi || '-') + ' • ' + escHtml(k.kategori || '') : ''}</td></tr>
    <tr><td>Layanan / tugas</td><td>${escHtml(st.jenis_layanan || '-')}</td></tr>
    ${lit ? `<tr><td>Litmas</td><td>${escHtml(lit.no_permintaan || '')} — ${escHtml(lit.jenis_litmas || '')} • Deadline ${escHtml(lit.deadline || '-')}</td></tr>` : ''}
    <tr><td>Tanggal terbit</td><td>${escHtml(tglTerbit)}</td></tr>
    <tr><td>Batas pelaksanaan</td><td>${escHtml(st.deadline || '-')}</td></tr>
  </tbody></table>
  <p>Untuk melaksanakan tugas sebagaimana dimaksud di atas sesuai ketentuan peraturan perundang-undangan yang berlaku, dan melaporkan hasil pelaksanaan tugas kepada Kepala Bapas melalui Kasi/Kasubsi yang membidangi.</p>
  <div class="ttd"><div>${escHtml(INSTANSI.kota)}, ${escHtml(tglTerbit)}<br><b>Kepala ${escHtml(INSTANSI.nama)}</b><br><br><br><br>(........................)</div>
  <div><br><b>Pembimbing Kemasyarakatan</b><br><br><br><br>(${escHtml(pk ? pk.nama : '........................')})</div></div>
  <p class="muted">Surat tugas diterbitkan otomatis saat tugas PK dibuat (status DRAFT). Template resmi menyusul dari Kepala Bapas.</p>
  <p class="noprint" style="text-align:center"><button onclick="window.print()" style="padding:10px 22px;font-size:15px;cursor:pointer">🖨 Cetak Surat Tugas</button></p>
  </body></html>`);
});
// Bukti pelaksanaan: CATATAN (teks) atau DOKUMEN (upload PDF/JPG/PNG atau
// dokumen yang sudah ada). Hanya PK pemilik alur atau staff yang berhak.
app.post('/api/alur/:id/bukti', requireAuth, (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err) { console.error('Upload bukti alur ditolak:', err.message); return res.status(400).json({ error: 'File tidak bisa diunggah — pastikan PDF/JPG/PNG dan ukurannya tidak lebih dari 10MB' }); } // v1.47 tanpa detail internal
    next();
  });
}, (req, res) => {
  try {
    const a = db.prepare('SELECT * FROM alur_kasus WHERE id=?').get(req.params.id);
    // v1.34 — alur klien/kedudukan/Litmas terarsip: non-Admin TU 404
    // (selaras detail alur/surat tugas/bukti/cetak via alurUntukUser);
    // Admin TU tetap bisa menambah bukti untuk audit.
    if (!a || (req.user.peran !== 'ADMIN_TU' && alurTerarsip(a))) { if (req.file) fs.unlinkSync(req.file.path); return res.status(404).json({ error: 'Alur tidak ditemukan' }); }
    if (a.status !== 'BERJALAN') { if (req.file) fs.unlinkSync(req.file.path); return res.status(400).json({ error: 'Alur sudah ' + (a.status === 'SELESAI' ? 'selesai' : 'ditolak') + ' — bukti tidak bisa ditambah' }); }
    const isPK = req.user.peran === 'PK';
    if (isPK && a.pk_id !== req.user.id) { if (req.file) fs.unlinkSync(req.file.path); return res.status(403).json({ error: 'Alur ini bukan caseload Anda' }); }
    if (!isPK && a.klien_id) {
      const kk = getKlienFor(req.user, a.klien_id);
      if (!kk || kk === 'forbidden') { if (req.file) fs.unlinkSync(req.file.path); return res.status(403).json({ error: 'Tidak berhak atas klien alur ini' }); }
    }
    const b = req.body || {};
    const judul = String(b.judul || '').trim();
    if (!judul) { if (req.file) fs.unlinkSync(req.file.path); return res.status(400).json({ error: 'judul bukti wajib diisi' }); }
    let dokumenId = null;
    if (req.file) {
      const infoD = db.prepare('INSERT INTO dokumen (klien_id,litmas_id,jenis,nama_asli,nama_file,ukuran,mime,uploaded_by) VALUES (?,?,?,?,?,?,?,?)')
        .run(sid(a.klien_id), sid(a.litmas_id), 'Bukti Pelaksanaan', req.file.originalname, req.file.filename, req.file.size, req.file.mimetype, sid(req.user.id));
      dokumenId = infoD.lastInsertRowid;
    } else if (b.dokumen_id) {
      const d = db.prepare('SELECT * FROM dokumen WHERE id=?').get(Number(b.dokumen_id));
      if (!d || (req.user.peran !== 'ADMIN_TU' && barisTerarsip('litmas', d.litmas_id))) return res.status(400).json({ error: 'dokumen_id tidak ditemukan' });
      if (a.klien_id && Number(d.klien_id) !== Number(a.klien_id)) return res.status(400).json({ error: 'Dokumen bukan milik klien alur ini' });
      dokumenId = d.id;
    }
    const jenis = dokumenId ? 'DOKUMEN' : (String(b.jenis || 'CATATAN').toUpperCase() === 'DOKUMEN' ? 'DOKUMEN' : 'CATATAN');
    if (jenis === 'DOKUMEN' && !dokumenId) return res.status(400).json({ error: 'Bukti dokumen wajib melampirkan file atau dokumen_id' });
    const info = db.prepare(`INSERT INTO bukti_pelaksanaan (alur_id,tugas_id,jenis,judul,catatan,dokumen_id,created_by) VALUES (?,?,?,?,?,?,?)`)
      .run(sid(a.id), b.tugas_id ? sid(b.tugas_id) : null, jenis, judul, (b.catatan || '').trim() || null, sid(dokumenId), sid(req.user.id));
    catatAlur(a.id, { jenis: jenis === 'DOKUMEN' ? 'BUKTI_DOKUMEN' : 'CATATAN_KEMAJUAN', judul: `Bukti: ${judul}`, catatan: (b.catatan || '').trim() || null, actorId: req.user.id, refTabel: dokumenId ? 'dokumen' : 'bukti_pelaksanaan', refId: dokumenId || info.lastInsertRowid });
    res.json({ ok: true, id: info.lastInsertRowid, dokumen_id: dokumenId });
  } catch (e) {
    if (req.file) { try { fs.unlinkSync(req.file.path); } catch (_) {} }
    console.error('POST bukti simpan gagal:', e);
    res.status(500).json({ error: 'Gagal menyimpan bukti. Coba lagi atau hubungi Admin TU.' });
  }
});
app.get('/api/alur/:id/bukti', requireAuth, (req, res) => {
  const a = alurUntukUser(req.user, req.params.id);
  if (!a) return res.status(404).json({ error: 'Alur tidak ditemukan' });
  if (a === 'forbidden') return res.status(403).json({ error: 'Alur ini bukan caseload Anda / bukan seksi Anda' });
  res.json(db.prepare(`SELECT b.*, u.nama AS created_nama, d.nama_asli AS dokumen_nama FROM bukti_pelaksanaan b LEFT JOIN users u ON u.id=b.created_by LEFT JOIN dokumen d ON d.id=b.dokumen_id WHERE b.alur_id=? ORDER BY b.created_at DESC, b.id DESC`).all(a.id));
});
// Antrean Sidang TPP: alur yang lolos anev tapi belum dijadwalkan sidang.
// Diurutkan berdasarkan tanggal lolos anev (paling lama menunggu di atas).
app.get('/api/antrian-tpp', requireAuth, requireMatrixOrFungsi('sidang', 'lihat', ['OPERATOR_TPP'], 'KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'PK', 'ADMIN_TU'), (req, res) => {
  const sc = alurScopeWhere(req.user, 'a');
  const rows = db.prepare(`SELECT a.*, k.nama AS klien_nama, k.no_registrasi AS no_registrasi, k.kategori AS kategori, u.nama AS pk_nama, l.no_permintaan AS litmas_no, l.jenis_litmas AS litmas_jenis,
    (SELECT an.tgl_periksa FROM anev_litmas an WHERE an.litmas_id=a.litmas_id AND an.hasil='LAYAK_SIDANG' ORDER BY an.id DESC LIMIT 1) AS tgl_lolos_anev,
    (SELECT u2.nama FROM anev_litmas an2 LEFT JOIN users u2 ON u2.id=an2.pemeriksa_id WHERE an2.litmas_id=a.litmas_id AND an2.hasil='LAYAK_SIDANG' ORDER BY an2.id DESC LIMIT 1) AS anev_pemeriksa_nama,
    (SELECT MAX(e.created_at) FROM alur_event e WHERE e.alur_id=a.id AND e.jenis='ANTRIAN_TPP') AS tgl_antrian
    FROM alur_kasus a LEFT JOIN klien k ON k.id=a.klien_id LEFT JOIN users u ON u.id=a.pk_id LEFT JOIN litmas l ON l.id=a.litmas_id
    WHERE ${tahapAlurTurunanSQL('a')}='ANTRIAN_TPP' AND a.status='BERJALAN' AND ${sc.where} ORDER BY tgl_antrian, a.id`).all(...sc.params);
  res.json(rows.map(r => ({ ...proyeksiAlur(r) })));
});
// Jadwalkan sidang dari antrean TPP (Fayhsa 17:10 WIB: tanggal sidang
// ditentukan PK pemilik kasus). Operator TPP / Kepala / Kasi / Kasubsi
// Bimkemas juga boleh menjadwalkan. Membuat sidang (Terjadwal) + peserta,
// lalu alur maju ke SIDANG_TPP.
app.post('/api/alur/:id/jadwal-sidang', requireAuth, (req, res) => {
  const a = db.prepare('SELECT ak.*, k.kategori FROM alur_kasus ak LEFT JOIN klien k ON k.id=ak.klien_id WHERE ak.id=?').get(req.params.id);
  // v1.34 — alur Litmas/klien/kedudukan terarsip tidak bisa dijadwalkan
  // sidang oleh non-Admin TU (404, selaras detail alur); peran yang
  // boleh menjadwalkan tidak berubah (Admin TU tetap di luar daftar).
  if (!a || (req.user.peran !== 'ADMIN_TU' && alurTerarsip(a))) return res.status(404).json({ error: 'Alur tidak ditemukan' });
  // v1.11 — siapa boleh menjadwalkan (rancangan §7): PK pemilik kasus,
  // pemegang OPERATOR_TPP, atau Kepala/Kasi/Kasubsi Bimkemas (seksi sama).
  // Pemegang OPERATOR_TPP yang bukan pemilik kasus TETAP boleh — scope
  // caseload tidak berlaku untuk mereka (itu bedanya dengan PK biasa).
  // Izin diperiksa DULU sebelum validasi tahap, supaya 403 tidak tertutup
  // oleh 400.
  let bolehJadwal = false;
  if (req.user.peran === 'PK') {
    bolehJadwal = a.pk_id === req.user.id || punyaFungsi(req.user.id, 'OPERATOR_TPP');
  } else if (['KEPALA', 'KASI', 'KASUBSI_BIMKEMAS'].includes(req.user.peran)) {
    bolehJadwal = req.user.peran === 'KEPALA' || a.kategori === (req.user.seksi === 'BKA' ? 'Anak' : 'Dewasa');
  }
  if (!bolehJadwal) return res.status(403).json({ error: 'Hanya PK pemilik kasus, Operator TPP, atau Kepala/Kasi/Kasubsi Bimkemas (seksi yang sama) yang boleh menentukan tanggal sidang' });
  if (!a.litmas_id) return res.status(400).json({ error: 'Alur belum punya Litmas' });
  const l = db.prepare('SELECT * FROM litmas WHERE id=?').get(a.litmas_id);
  if (!l || l.status !== 'Selesai') return res.status(400).json({ error: 'Litmas belum Selesai' });
  // v1.12 (§5) — gerbang TPP: pesan jelas bila anev belum menyetujui.
  // Cek ini didahulukan dari cek tahap, supaya PK langsung tahu apa yang
  // menghalangi pendaftaran sidang.
  // v1.52 — hanya dari Antrean Sidang TPP resmi ber-anev (proyeksi
  // turunan ANTRIAN_TPP, atau Litmas <=2026 dianggap lulus yang
  // alurnya historis ANEV/LITMAS_SELESAI). Peserta dobel ditolak.
  const antrean = dalamAntreanSidang(l);
  if (!antrean.ok) return res.status(400).json({ error: antrean.alasan });
  const tahapTurunan = tahapAlurTurunan(a);
  if (tahapTurunan !== 'ANTRIAN_TPP' && !anevDianggapLulus(l)) {
    return res.status(400).json({ error: `Alur ini tidak berada di Antrean Sidang TPP (tahap sekarang: ${ALUR_TAHAP_LABEL[tahapTurunan] || tahapTurunan})` });
  }
  const b = req.body || {};
  if (!b.tanggal) return res.status(400).json({ error: 'tanggal sidang wajib diisi' });
  const no = b.no_sidang || ('TPP-' + String(b.tanggal).replace(/-/g, '') + '-' + String(Date.now()).slice(-4));
  const infoS = db.prepare('INSERT INTO sidang_tpp (no_sidang,tanggal,tempat,ketua,peserta,status,jenis_sidang,created_by) VALUES (?,?,?,?,?,?,?,?)')
    .run(no, b.tanggal, b.tempat || null, b.ketua || null, b.peserta || null, 'Terjadwal', 'LITMAS', sid(req.user.id));
  const infoK = db.prepare('INSERT INTO sidang_klien (sidang_id,litmas_id,klien_id) VALUES (?,?,?)').run(sid(infoS.lastInsertRowid), sid(l.id), sid(l.klien_id));
  setTahapAlur(a.id, 'SIDANG_TPP', { eventJenis: 'SIDANG_DIJADWALKAN', judul: `Sidang TPP dijadwalkan: ${b.tanggal}`, catatan: `Sidang ${no}${b.tempat ? ' — ' + b.tempat : ''} — dijadwalkan oleh ${req.user.nama}`, actorId: req.user.id, refTabel: 'sidang_tpp', refId: infoS.lastInsertRowid });
  logAkt(l.klien_id, req.user.id, 'Sidang TPP dijadwalkan', `Sidang ${no} tanggal ${b.tanggal} — Litmas ${l.no_permintaan || l.id}`);
  res.json({ ok: true, sidang_id: infoS.lastInsertRowid, sidang_klien_id: infoK.lastInsertRowid, no_sidang: no });
});
// Monitoring real-time pekerjaan PK: pipeline per tahap, beban per PK,
// alur yang butuh perhatian. PK hanya melihat ringkasan caseload-nya
// sendiri (alurScopeWhere); Kasi/Kasubsi hanya seksi-nya.

// v1.49 — layanan terpantau Monitoring: episode assign nyata
// (bukan riwayat impor) dengan status TURUNAN aktivitasnya —
// Litmas dari status Litmas tertaut alur, Pendampingan dari hasil,
// Pengawasan dari 5 langkah, Kerja Sosial dari jam, After Care dan
// Pembimbingan dari tanggal akhir. Tidak ada status manual di sini.
function layananTerpantauMonitoring(user) {
  const sc = klienScope(user);
  // PK: caseload klien ATAU layanan yang PK-nya dia (kedudukan.pk_id).
  let where = sc.where; const params = [...sc.params];
  if (user.peran === 'PK') {
    where = '(k.pk_id = ? OR kh.pk_id IN (?, ?)) AND k.arsip_pada IS NULL';
    params.length = 0; params.push(String(user.id), sid(user.id), sid(user.id) + '.0');
  }
  const rows = db.prepare(`SELECT kh.id AS kedudukan_id, kh.klien_id, kh.jenis, kh.program, kh.tahap,
      kh.tgl_mulai, kh.tgl_akhir, kh.status AS status_kedudukan, kh.pk_id,
      k.nama AS klien_nama, k.no_registrasi, k.no_register_lama, k.kategori,
      u.nama AS pk_nama
    FROM kedudukan_hukum kh JOIN klien k ON k.id = CAST(kh.klien_id AS INTEGER)
    LEFT JOIN users u ON u.id = CAST(kh.pk_id AS INTEGER)
    WHERE ${where} AND kh.arsip_pada IS NULL
      AND kh.legacy_json IS NULL AND kh.no_register_lama IS NULL
    ORDER BY kh.id DESC LIMIT 5000`).all(...params);
  const peta = (sql) => {
    const m = new Map();
    try { for (const r of db.prepare(sql).all()) if (!m.has(String(r.kedudukan_id))) m.set(String(r.kedudukan_id), r); } catch (e) { /* tabel belum ada */ }
    return m;
  };
  const litmasPerKed = peta(`SELECT a.kedudukan_id, l.id AS litmas_id, l.no_permintaan, l.status, l.deadline
    FROM alur_kasus a JOIN litmas l ON l.id = CAST(a.litmas_id AS INTEGER)
    WHERE a.kedudukan_id IS NOT NULL AND l.arsip_pada IS NULL ORDER BY l.id DESC`);
  const pendPerKed = peta(`SELECT kedudukan_id, id, jenis, hasil, status, tgl_pendampingan FROM pendampingan
    WHERE kedudukan_id IS NOT NULL AND arsip_pada IS NULL ORDER BY id DESC`);
  const pengPerKed = peta(`SELECT kedudukan_id, id, jenis_pengawasan, status, tgl_selesai,
      langkah_persiapan, langkah_lapangan, langkah_pencatatan, langkah_pelaporan, langkah_monitoring
    FROM pengawasan WHERE kedudukan_id IS NOT NULL ORDER BY id DESC`);
  const ksPerKed = peta(`SELECT kedudukan_id, id, total_jam, jam_selesai, status FROM kerja_sosial
    WHERE kedudukan_id IS NOT NULL ORDER BY id DESC`);
  const acPerKed = peta(`SELECT kedudukan_id, id, tgl_mulai, tgl_akhir, no_sk_kepala, status FROM after_care
    WHERE kedudukan_id IS NOT NULL ORDER BY id DESC`);
  const hariIni = hariIniLocal();
  const daftar = rows.map(r => {
    const kunci = String(r.kedudukan_id);
    const lit = litmasPerKed.get(kunci), pd = pendPerKed.get(kunci),
      pg = pengPerKed.get(kunci), ks = ksPerKed.get(kunci), ac = acPerKed.get(kunci);
    let status = 'Berjalan', rincian = '';
    if (String(r.jenis || '').startsWith('Litmas') || lit) {
      if (lit) {
        status = lit.status === 'Selesai' ? 'Selesai' : (lit.status === 'Diproses' ? 'Berjalan' : 'Menunggu pelaksanaan');
        rincian = `${lit.no_permintaan || 'Litmas'}${lit.deadline ? ' • deadline ' + lit.deadline : ''}`;
      } else { status = r.status_kedudukan === 'Aktif' ? 'Menunggu pelaksanaan' : 'Selesai'; }
    } else if (r.program === 'PENDAMPINGAN' || pd) {
      status = pd && pd.hasil && String(pd.hasil).trim() ? 'Selesai' : 'Berjalan';
      rincian = pd ? labelJenisPendampingan(pd.jenis) : 'Catatan pendampingan belum terbentuk';
    } else if (r.program === 'PENGAWASAN' || pg) {
      const langkah = pg ? ['langkah_persiapan', 'langkah_lapangan', 'langkah_pencatatan', 'langkah_pelaporan', 'langkah_monitoring']
        .filter(c => pg[c] === 'Selesai').length : 0;
      status = pg && langkah >= 5 ? 'Selesai' : 'Berjalan';
      rincian = pg ? `Pengawasan ${pg.jenis_pengawasan} • langkah ${langkah}/5` : 'Catatan pengawasan belum terbentuk';
    } else if (r.program === 'KERJA_SOSIAL' || ks) {
      status = ks && Number(ks.jam_selesai) >= Number(ks.total_jam) ? 'Selesai' : 'Berjalan';
      rincian = ks ? `Jam selesai ${ks.jam_selesai}/${ks.total_jam}` : 'Catatan kerja sosial belum terbentuk';
    } else if (r.program === 'AFTER_CARE' || ac) {
      const akhir = (ac && ac.tgl_akhir) || r.tgl_akhir;
      status = akhir && akhir < hariIni ? 'Selesai' : 'Berjalan';
      rincian = ac ? `SK Kepala ${ac.no_sk_kepala || '-'} • s.d. ${ac.tgl_akhir || '-'}` : 'Catatan After Care belum terbentuk';
    } else if (r.status_kedudukan !== 'Aktif' || (r.tgl_akhir && r.tgl_akhir < hariIni)) {
      status = 'Selesai';
    }
    return {
      kedudukan_id: r.kedudukan_id, klien_id: r.klien_id, klien_nama: r.klien_nama,
      no_registrasi: r.no_registrasi, no_register_lama: r.no_register_lama, kategori: r.kategori,
      jenis_layanan: r.jenis || r.program, program: r.program, tahap: r.tahap,
      tgl_mulai: r.tgl_mulai, tgl_akhir: r.tgl_akhir, pk_id: r.pk_id, pk_nama: r.pk_nama,
      status_layanan: status, rincian,
      litmas_id: lit ? lit.litmas_id : null,
      pendampingan_id: pd ? pd.id : null, pengawasan_id: pg ? pg.id : null,
      kerja_sosial_id: ks ? ks.id : null, after_care_id: ac ? ac.id : null,
    };
  });
  const ringkasan = { total: daftar.length, berjalan: 0, menunggu: 0, selesai: 0, perJenis: {} };
  for (const d of daftar) {
    if (d.status_layanan === 'Selesai') ringkasan.selesai++;
    else if (d.status_layanan === 'Menunggu pelaksanaan') ringkasan.menunggu++;
    else ringkasan.berjalan++;
    const j = d.jenis_layanan || 'Layanan';
    ringkasan.perJenis[j] = ringkasan.perJenis[j] || { total: 0, berjalan: 0, menunggu: 0, selesai: 0 };
    ringkasan.perJenis[j].total++;
    if (d.status_layanan === 'Selesai') ringkasan.perJenis[j].selesai++;
    else if (d.status_layanan === 'Menunggu pelaksanaan') ringkasan.perJenis[j].menunggu++;
    else ringkasan.perJenis[j].berjalan++;
  }
  return { ringkasan, daftar: daftar.slice(0, 100) };
}
app.get('/api/monitoring', requireAuth, requireMatrix('monitoring', 'lihat', 'KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'PK', 'ADMIN_TU'), (req, res) => {
  const sc = alurScopeWhere(req.user, 'a');
  const perTahapRows = db.prepare(`SELECT ${tahapAlurTurunanSQL('a')} AS tahap, COUNT(*) c FROM alur_kasus a WHERE a.status='BERJALAN' AND ${sc.where} GROUP BY tahap`).all(...sc.params);
  const perTahap = ALUR_TAHAP.filter(t => t !== 'DITOLAK' && t !== 'PERLU_PERBAIKAN').map(t => ({ tahap: t, label: ALUR_TAHAP_LABEL[t], jumlah: (perTahapRows.find(r => r.tahap === t) || { c: 0 }).c }));
  const bulanIni = db.prepare("SELECT strftime('%Y-%m','now','localtime') b").get().b;
  const selesaiBulanIni = db.prepare(`SELECT COUNT(*) c FROM alur_kasus a WHERE a.status='SELESAI' AND strftime('%Y-%m', a.updated_at)=? AND ${sc.where}`).get(bulanIni, ...sc.params).c;
  let pkRows;
  if (req.user.peran === 'PK') pkRows = [db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id)];
  else if (req.user.peran === 'KASI' || req.user.peran.startsWith('KASUBSI')) pkRows = db.prepare("SELECT * FROM users WHERE peran='PK' AND aktif=1 AND seksi=? ORDER BY nama").all(req.user.seksi);
  else pkRows = db.prepare("SELECT * FROM users WHERE peran='PK' AND aktif=1 ORDER BY nama").all();
  const hariIni = hariIniLocal();
  const tgl7 = db.prepare("SELECT date('now','localtime','+7 days') d").get().d;
  // v1.31 — progress anev (definisi antrean yang sama dengan menu
  // Anev/Beranda). v1.51 ringkasan penolakan dihapus dari Monitoring.
  const antreanAnev = daftarAntreanAnev();
  const antreanKerja = antreanAnev.filter(r => r.status_anev !== 'LOLOS');
  const dalamScopeKategori = (kategori) => {
    if (req.user.peran === 'KEPALA' || req.user.peran === 'ADMIN_TU') return true;
    if (req.user.peran === 'KASI' || req.user.peran.startsWith('KASUBSI')) {
      return kategori === (req.user.seksi === 'BKA' ? 'Anak' : 'Dewasa');
    }
    return true; // PK: penyaringan per orang di bawah
  };
  const perPK = pkRows.filter(Boolean).map(u => {
    const tulisanSaya = antreanKerja.filter(r => Number(r.penulis_id) === Number(u.id));
    const menunggu = tulisanSaya.filter(r => !r.penugasan_id && r.litmas_status === 'Selesai').length;
    return {
      pk_id: u.id, nama: u.nama, seksi: u.seksi, jabatan: u.jabatan_fungsional || null, jabatan_label: JABATAN_LABEL[u.jabatan_fungsional] || 'PK Pertama',
      adalah_pemeriksa_anev: adalahPemeriksaAnev(u),
      aktif: db.prepare(`SELECT COUNT(*) c FROM alur_kasus WHERE pk_id=? AND status='BERJALAN' AND ${arsipAlurSQL('alur_kasus')}`).get(u.id).c,
      litmasDeadline: db.prepare("SELECT COUNT(*) c FROM litmas WHERE arsip_pada IS NULL AND pk_id IN (?, ?||'.0') AND status IN ('Masuk','Diproses') AND deadline IS NOT NULL AND deadline <= ?").get(sid(u.id), sid(u.id), tgl7).c,
      litmasLewat: db.prepare("SELECT COUNT(*) c FROM litmas WHERE arsip_pada IS NULL AND pk_id IN (?, ?||'.0') AND status IN ('Masuk','Diproses') AND deadline IS NOT NULL AND deadline < ?").get(sid(u.id), sid(u.id), hariIni).c,
      // menungguAnev kini definisi antrean v1.31 (tulisan PK ini,
      // belum ditugaskan pemeriksa), bukan tahap alur historis.
      menungguAnev: menunggu,
      anevMenungguPemeriksa: menunggu,
      anevDiperiksa: tulisanSaya.filter(r => r.penugasan_id && r.status_anev !== 'PERLU_PERBAIKAN').length,
      anevPerluPerbaikan: tulisanSaya.filter(r => r.status_anev === 'PERLU_PERBAIKAN').length,
      anevLolosBulanIni: db.prepare(`SELECT COUNT(*) c FROM anev_litmas a JOIN litmas l ON l.id=CAST(a.litmas_id AS INTEGER)
        WHERE a.hasil='LAYAK_SIDANG' AND strftime('%Y-%m', a.tgl_periksa)=? AND l.pk_id IN (?, ?||'.0') AND l.arsip_pada IS NULL`).get(bulanIni, sid(u.id), sid(u.id)).c,
      anevMemeriksa: antreanKerja.filter(r => Number(r.pemeriksa_id) === Number(u.id)).length,
      menungguSidang: db.prepare(`SELECT COUNT(*) c FROM alur_kasus a WHERE a.pk_id=? AND a.status='BERJALAN' AND ${tahapAlurTurunanSQL('a')}='ANTRIAN_TPP' AND ${arsipAlurSQL('a')}`).get(u.id).c,
      selesaiBulan: db.prepare(`SELECT COUNT(*) c FROM alur_kasus WHERE pk_id=? AND status='SELESAI' AND strftime('%Y-%m', updated_at)=? AND ${arsipAlurSQL('alur_kasus')}`).get(u.id, bulanIni).c,
    };
  });
  const antreanScope = req.user.peran === 'PK'
    ? antreanKerja.filter(r => Number(r.penulis_id) === Number(req.user.id) || Number(r.pemeriksa_id) === Number(req.user.id))
    : antreanKerja.filter(r => dalamScopeKategori(r.kategori));
  const putusanBulan = db.prepare(`SELECT a.hasil, k.kategori, COUNT(*) c FROM anev_litmas a
    JOIN litmas l ON l.id=CAST(a.litmas_id AS INTEGER) JOIN klien k ON k.id=CAST(l.klien_id AS INTEGER)
    WHERE strftime('%Y-%m', a.tgl_periksa)=? AND l.arsip_pada IS NULL AND k.arsip_pada IS NULL
    ${req.user.peran === 'PK' ? "AND (l.pk_id IN (?, ?||'.0') OR a.pemeriksa_id IN (?, ?||'.0'))" : ''}
    GROUP BY a.hasil, k.kategori`).all(...(req.user.peran === 'PK'
      ? [bulanIni, sid(req.user.id), sid(req.user.id), sid(req.user.id), sid(req.user.id)] : [bulanIni]));
  const anevRingkasan = {
    perKategori: ['Dewasa', 'Anak'].map(kategori => {
      const rows = antreanScope.filter(r => r.kategori === kategori);
      const menungguSejak = rows.map(r => r.tgl_selesai).filter(Boolean).sort()[0] || null;
      return {
        kategori,
        menungguPemeriksa: rows.filter(r => !r.penugasan_id && r.litmas_status === 'Selesai').length,
        diperiksa: rows.filter(r => r.penugasan_id && r.status_anev !== 'PERLU_PERBAIKAN').length,
        perluPerbaikan: rows.filter(r => r.status_anev === 'PERLU_PERBAIKAN').length,
        menungguTerlamaSejak: menungguSejak,
        lolosBulanIni: putusanBulan.filter(x => x.kategori === kategori && x.hasil === 'LAYAK_SIDANG' && dalamScopeKategori(kategori)).reduce((t, x) => t + x.c, 0),
        perluPerbaikanBulanIni: putusanBulan.filter(x => x.kategori === kategori && x.hasil === 'PERLU_PERBAIKAN' && dalamScopeKategori(kategori)).reduce((t, x) => t + x.c, 0),
      };
    }),
    bebanPemeriksa: (req.user.peran === 'PK' ? pkRows.filter(Boolean) : db.prepare("SELECT * FROM users WHERE peran='PK' AND aktif=1 AND jabatan_fungsional IN ('PK_MUDA','PK_MADYA') ORDER BY nama").all())
      .filter(u => adalahPemeriksaAnev(u))
      .map(u => ({
        pk_id: u.id, nama: u.nama, seksi: u.seksi, jabatan_label: JABATAN_LABEL[u.jabatan_fungsional] || null,
        penugasanAktif: antreanScope.filter(r => Number(r.pemeriksa_id) === Number(u.id)).length,
      })).sort((a, b) => b.penugasanAktif - a.penugasanAktif || String(a.nama).localeCompare(String(b.nama), 'id')),
  };
  const butuhPerhatian = butuhPerhatianAlur(req.user);
  res.json({ perTahap, perPK, butuhPerhatian, selesaiBulanIni, anevRingkasan, layanan: layananTerpantauMonitoring(req.user), fonnte_aktif: fonnteAktif() ? 1 : 0 });
});

// ============ v1.6 — PAS-05/2026 + Standar Bimbingan 2016 ============
// Kewenangan hukum tetap manusia: sistem hanya mencatat alur & tenggat;
// keputusan (TPP, Kepala Bapas, Menteri, Jaksa) dicatat sebagai keputusan
// pejabat, bukan dibuat sistem.

// ---------- Wajib Lapor Bulanan (keputusan Fayhsa 2 Des 2026) ----------
app.get('/api/klien/:id/wajib-lapor-berikutnya', requireAuth, (req, res) => {
  const k = getKlienFor(req.user, req.params.id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  res.json(wajibLaporBerikutnya(k.id));
});

// ---------- Izin Luar Kota & Luar Negeri (PAS-05 Bab III.D) ----------
const IZIN_KELOLA_ROLES = ['KEPALA', 'KASI', 'KASUBSI_BIMKEMAS', 'PK', 'ADMIN_TU'];
function izinSteps(jenis) { return jenis === 'LUAR_NEGERI' ? IZIN_LUAR_NEGERI_STEPS : IZIN_LUAR_KOTA_STEPS; }
function parseJsonField(v, fallback) { try { return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; } }
function izinView(row) {
  return {
    ...row,
    langkah: izinSteps(row.jenis).map(s => ({ kode: s, label: IZIN_STEP_LABEL[s] || s })),
    tahap_riwayat: parseJsonField(row.tahap_riwayat, []),
    dokumen_checklist: parseJsonField(row.dokumen_checklist, []),
  };
}
app.get('/api/izin', requireAuth, (req, res) => {
  const s = klienScope(req.user);
  let where = s.where, params = [...s.params];
  if (req.query.klien_id) { where += ' AND i.klien_id = ?'; params.push(req.query.klien_id); }
  if (req.query.jenis) { where += ' AND i.jenis = ?'; params.push(req.query.jenis); }
  if (req.query.status) { where += ' AND i.status = ?'; params.push(req.query.status); }
  const sql = `SELECT i.*, k.nama AS klien_nama, k.no_registrasi AS klien_no_registrasi, k.no_register_lama AS klien_no_register_lama FROM izin i JOIN klien k ON k.id=i.klien_id WHERE ${where} ORDER BY i.id DESC`;
  const total = db.prepare(`SELECT COUNT(*) c FROM izin i JOIN klien k ON k.id=i.klien_id WHERE ${where}`).get(...params).c;
  let rows;
  if (req.query.page == null && req.query.limit == null) rows = db.prepare(sql).all(...params);
  else { const { limit, offset } = pageParams(req); rows = db.prepare(sql + ' LIMIT ? OFFSET ?').all(...params, limit, offset); }
  res.json(pagedResult(req, rows.map(izinView), total));
});
app.post('/api/izin', requireAuth, requireMatrixOrFungsi('izin', 'buat', ['OPERATOR_BIMKEMAS'], ...IZIN_KELOLA_ROLES), (req, res) => {
  const b = req.body || {};
  const k = getKlienFor(req.user, b.klien_id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  if (!['LUAR_KOTA', 'LUAR_NEGERI'].includes(b.jenis)) return res.status(400).json({ error: 'jenis harus LUAR_KOTA atau LUAR_NEGERI' });
  if (!b.tujuan || !String(b.tujuan).trim()) return res.status(400).json({ error: 'tujuan wajib diisi' });
  const tglPermohonan = b.tgl_permohonan || hariIniLocal();
  const checklist = IZIN_DOKUMEN[b.jenis].map(d => ({ ...d, ada: 0 }));
  const riwayat = [{ tahap: 'DIAJUKAN', tanggal: tglPermohonan, oleh: req.user.nama, catatan: b.alasan || '' }];
  const info = db.prepare(`INSERT INTO izin (klien_id,jenis,tujuan,alasan,tgl_berangkat,tgl_pulang,tgl_permohonan,status,tahap_riwayat,dokumen_checklist,izin_ke,created_by)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).run(sid(k.id), b.jenis, b.tujuan, b.alasan || null, b.tgl_berangkat || null, b.tgl_pulang || null, tglPermohonan, 'DIAJUKAN', JSON.stringify(riwayat), JSON.stringify(checklist), Number(b.izin_ke) || 1, sid(req.user.id));
  logAkt(k.id, req.user.id, 'Permohonan izin diajukan', `Izin ${b.jenis === 'LUAR_KOTA' ? 'luar kota' : 'luar negeri'} ke ${b.tujuan} (ke-${Number(b.izin_ke) || 1})`);
  res.json({ ok: true, id: info.lastInsertRowid });
});
app.get('/api/izin/:id', requireAuth, (req, res) => {
  const row = db.prepare('SELECT i.*, k.nama AS klien_nama, k.no_registrasi AS klien_no_registrasi, k.no_register_lama AS klien_no_register_lama, k.kategori AS klien_kategori FROM izin i JOIN klien k ON k.id=i.klien_id WHERE i.id=?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Izin tidak ditemukan' });
  const k = getKlienFor(req.user, row.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  res.json(izinView(row));
});
app.put('/api/izin/:id', requireAuth, requireMatrixOrFungsi('izin', 'ubah', ['OPERATOR_BIMKEMAS'], ...IZIN_KELOLA_ROLES), (req, res) => {
  const row = db.prepare('SELECT * FROM izin WHERE id=?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Izin tidak ditemukan' });
  const k = getKlienFor(req.user, row.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  if (['SELESAI', 'DITOLAK', 'DIBATALKAN'].includes(row.status)) return res.status(400).json({ error: 'Izin yang sudah selesai/ditolak/dibatalkan tidak bisa diubah' });
  const b = req.body || {};
  const sets = [], vals = [];
  for (const f of ['tujuan', 'alasan', 'tgl_berangkat', 'tgl_pulang', 'no_surat_izin', 'tgl_surat_izin', 'tiket_berangkat', 'tiket_pulang', 'laporan_pelaksanaan']) {
    if (b[f] !== undefined) { sets.push(`${f}=?`); vals.push(b[f] === '' ? null : b[f]); }
  }
  if (b.penetapan_oleh !== undefined) {
    // v1.13 — SK izin diterbitkan Kepala Bapas (LN Bapas-only); nilai lama
    // MENTERI/DIRJENPAS di baris historis tetap tersimpan, tapi tidak bisa
    // lagi diisi baru.
    if (b.penetapan_oleh && b.penetapan_oleh !== 'KEPALA_BAPAS') return res.status(400).json({ error: 'penetapan_oleh harus KEPALA_BAPAS (SK izin diterbitkan Kepala Bapas)' });
    sets.push('penetapan_oleh=?'); vals.push(b.penetapan_oleh || null);
  }
  if (b.dokumen_checklist !== undefined) {
    const template = IZIN_DOKUMEN[row.jenis].map(d => d.dokumen);
    const list = Array.isArray(b.dokumen_checklist) ? b.dokumen_checklist : [];
    for (const item of list) if (!template.includes(item.dokumen)) return res.status(400).json({ error: 'dokumen tidak dikenal: ' + item.dokumen });
    sets.push('dokumen_checklist=?');
    vals.push(JSON.stringify(IZIN_DOKUMEN[row.jenis].map(d => {
      const ada = list.find(x => x.dokumen === d.dokumen);
      return { ...d, ada: ada ? (ada.ada ? 1 : 0) : 0 };
    })));
  }
  if (!sets.length) return res.status(400).json({ error: 'Tidak ada field yang diubah' });
  db.prepare(`UPDATE izin SET ${sets.join(', ')} WHERE id=?`).run(...vals, row.id);
  logAkt(row.klien_id, req.user.id, 'Izin diperbarui', `Izin #${row.id} (${row.jenis}) diperbarui`);
  res.json({ ok: true });
});
app.put('/api/izin/:id/langkah', requireAuth, requireMatrixOrFungsi('izin', 'ubah', ['OPERATOR_BIMKEMAS'], ...IZIN_KELOLA_ROLES), (req, res) => {
  const row = db.prepare('SELECT * FROM izin WHERE id=?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Izin tidak ditemukan' });
  const k = getKlienFor(req.user, row.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  const b = req.body || {};
  const tahap = String(b.tahap || '').toUpperCase();
  const steps = izinSteps(row.jenis);
  const terminal = ['SELESAI', 'DITOLAK', 'DIBATALKAN'];
  if (terminal.includes(row.status)) return res.status(400).json({ error: 'Izin sudah pada status akhir (' + row.status + ')' });
  const idx = steps.indexOf(row.status);
  const idxBaru = steps.indexOf(tahap);
  const isTerminal = tahap === 'DITOLAK' || tahap === 'DIBATALKAN';
  if (!isTerminal && idxBaru !== idx + 1) return res.status(400).json({ error: `Tahap berikutnya setelah ${IZIN_STEP_LABEL[row.status] || row.status} adalah ${IZIN_STEP_LABEL[steps[idx + 1]] || steps[idx + 1]}` });
  // Keputusan pejabat (TPP / persetujuan / penerbitan) hanya KEPALA/KASI.
  // v1.13 — langkah Kanwil/Ditjenpas/TPP Pusat/Menteri sudah tidak ada
  // (LN Bapas-only).
  const butuhPejabat = ['TPP_BAPAS', 'DISETUJUI', 'SK_DITERBITKAN', 'DITOLAK'].includes(tahap);
  if (butuhPejabat && !['KEPALA', 'KASI'].includes(req.user.peran))
    return res.status(403).json({ error: 'Tahap ini diputuskan pejabat berwenang (Kepala Bapas / Kasi)' });
  if (isTerminal && !['KEPALA', 'KASI'].includes(req.user.peran))
    return res.status(403).json({ error: 'Penolakan/pembatalan izin diputuskan Kepala Bapas / Kasi' });
  // Sebelum TPP Bapas, semua dokumen wajib harus sudah ada.
  if (tahap === 'TPP_BAPAS') {
    const checklist = parseJsonField(row.dokumen_checklist, []);
    const kurang = checklist.filter(d => d.wajib && !d.ada).map(d => d.dokumen);
    if (kurang.length) return res.status(400).json({ error: 'Dokumen wajib belum lengkap sebelum Sidang TPP Bapas: ' + kurang.join('; ') });
  }
  if (tahap === 'BERJALAN' && !row.no_surat_izin && !b.no_surat_izin)
    return res.status(400).json({ error: 'Nomor surat izin wajib diisi sebelum izin berjalan' });
  const riwayat = parseJsonField(row.tahap_riwayat, []);
  riwayat.push({ tahap, tanggal: hariIniLocal(), oleh: req.user.nama, catatan: b.catatan || '' });
  // v1.13 — SK diterbitkan Kepala Bapas: bila penetapan_oleh tidak diisi,
  // default KEPALA_BAPAS (aturan Menteri/Dirjenpas untuk LN pertama dihapus).
  const penetapan = b.penetapan_oleh || (tahap === 'SK_DITERBITKAN' ? 'KEPALA_BAPAS' : null);
  db.prepare('UPDATE izin SET status=?, tahap_riwayat=?, no_surat_izin=COALESCE(?,no_surat_izin), tgl_surat_izin=COALESCE(?,tgl_surat_izin), penetapan_oleh=COALESCE(?,penetapan_oleh), pembatalan_alasan=? WHERE id=?')
    .run(tahap, JSON.stringify(riwayat), b.no_surat_izin || null, b.tgl_surat_izin || (tahap === 'SK_DITERBITKAN' ? hariIniLocal() : null), penetapan, tahap === 'DIBATALKAN' ? (b.alasan || b.catatan || null) : row.pembatalan_alasan, row.id);
  logAkt(row.klien_id, req.user.id, 'Izin maju tahap', `Izin #${row.id} (${row.jenis}) → ${IZIN_STEP_LABEL[tahap] || tahap}`);
  res.json({ ok: true, status: tahap });
});
app.post('/api/izin/:id/pengawasan', requireAuth, requireMatrixOrFungsi('izin', 'ubah', ['OPERATOR_BIMKEMAS'], ...IZIN_KELOLA_ROLES), (req, res) => {
  const row = db.prepare('SELECT * FROM izin WHERE id=?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Izin tidak ditemukan' });
  const k = getKlienFor(req.user, row.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  if (!['BERJALAN', 'SELESAI'].includes(row.status)) return res.status(400).json({ error: 'Pengawasan pelaksanaan hanya dicatat saat izin BERJALAN/SELESAI' });
  const b = req.body || {};
  db.prepare('UPDATE izin SET tiket_berangkat=COALESCE(?,tiket_berangkat), tiket_pulang=COALESCE(?,tiket_pulang), laporan_pelaksanaan=COALESCE(?,laporan_pelaksanaan) WHERE id=?')
    .run(b.tiket_berangkat || null, b.tiket_pulang || null, b.laporan_pelaksanaan || null, row.id);
  logAkt(row.klien_id, req.user.id, 'Pengawasan pelaksanaan izin', `Izin #${row.id}: tiket/laporan pelaksanaan diperbarui`);
  res.json({ ok: true });
});

// ---------- Pengawasan (PAS-05 Bab II–III: jenis + prosedur 5 langkah) ----------
app.get('/api/pengawasan', requireAuth, (req, res) => {
  const s = klienScope(req.user);
  let where = s.where, params = [...s.params];
  if (req.query.klien_id) { where += ' AND p.klien_id = ?'; params.push(req.query.klien_id); }
  if (req.query.jenis_pengawasan) { where += ' AND p.jenis_pengawasan = ?'; params.push(req.query.jenis_pengawasan); }
  if (req.query.status) { where += ' AND p.status = ?'; params.push(req.query.status); }
  const sql = `SELECT p.*, k.nama AS klien_nama, k.no_registrasi AS klien_no_registrasi, k.no_register_lama AS klien_no_register_lama, u.nama AS pk_nama
    FROM pengawasan p JOIN klien k ON k.id=p.klien_id LEFT JOIN users u ON u.id=p.pk_id WHERE ${where} ORDER BY p.id DESC`;
  const total = db.prepare(`SELECT COUNT(*) c FROM pengawasan p JOIN klien k ON k.id=p.klien_id WHERE ${where}`).get(...params).c;
  let rows;
  if (req.query.page == null && req.query.limit == null) rows = db.prepare(sql).all(...params);
  else { const { limit, offset } = pageParams(req); rows = db.prepare(sql + ' LIMIT ? OFFSET ?').all(...params, limit, offset); }
  res.json(pagedResult(req, rows, total));
});
app.post('/api/pengawasan', requireAuth, (req, res) => { // v1.49 satu pintu — semua peran ditolak berarahan, bukan 403 matriks duluan
  return res.status(400).json({ error: 'Pengawasan tidak dibuat manual di menu ini. Layanan hanya di-assign lewat wizard Registrasi (langkah Assign Layanan) — menu ini untuk melihat, memantau, dan mencatat pelaksanaan.' });
});
app.get('/api/pengawasan/:id', requireAuth, (req, res) => {
  const row = db.prepare('SELECT p.*, k.nama AS klien_nama, k.no_registrasi AS klien_no_registrasi, k.no_register_lama AS klien_no_register_lama FROM pengawasan p JOIN klien k ON k.id=p.klien_id WHERE p.id=?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Pengawasan tidak ditemukan' });
  const k = getKlienFor(req.user, row.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  res.json(row);
});
app.put('/api/pengawasan/:id', requireAuth, requireMatrixOrFungsi('pengawasan', 'ubah', ['OPERATOR_BIMKEMAS'], ...IZIN_KELOLA_ROLES), (req, res) => {
  if (req.user.peran === 'KEPALA') return res.status(403).json({ error: 'Kepala hanya melihat — catat pelaksanaan pengawasan oleh PK/Bagian terkait.' });
  const row = db.prepare('SELECT * FROM pengawasan WHERE id=?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Pengawasan tidak ditemukan' });
  const k = getKlienFor(req.user, row.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  const b = req.body || {};
  const sets = [], vals = [];
  for (const f of ['judul', 'tgl_mulai', 'tgl_selesai', 'rencana_pengawasan', 'berita_acara_kunjungan', 'catatan_hasil', 'laporan_pengawasan', 'laporan_monitoring']) {
    if (b[f] !== undefined) { sets.push(`${f}=?`); vals.push(b[f] === '' ? null : b[f]); }
  }
  if (b.status !== undefined) {
    // v1.49 — status pengawasan turunan 5 langkah, bukan diubah manual.
    const semuaSelesai = LANGKAH_PENGAWASAN.every(([, , col]) => row[col] === 'Selesai');
    const statusTurunan = semuaSelesai ? 'Selesai' : 'Aktif';
    if (b.status !== statusTurunan) {
      const belum = LANGKAH_PENGAWASAN.filter(([, , col]) => row[col] !== 'Selesai').map(([, label]) => label);
      return res.status(400).json({ error: 'Status pengawasan berubah otomatis dari 5 langkahnya' + (belum.length ? ' — langkah belum selesai: ' + belum.join(', ') : '') + '.' });
    }
  }
  if (!sets.length) return res.status(400).json({ error: 'Tidak ada field yang diubah' });
  db.prepare(`UPDATE pengawasan SET ${sets.join(', ')} WHERE id=?`).run(...vals, row.id);
  logAkt(row.klien_id, req.user.id, 'Pengawasan diperbarui', `Pengawasan #${row.id} (${row.jenis_pengawasan}) diperbarui`);
  res.json({ ok: true });
});
app.put('/api/pengawasan/:id/langkah', requireAuth, requireMatrixOrFungsi('pengawasan', 'ubah', ['OPERATOR_BIMKEMAS'], ...IZIN_KELOLA_ROLES), (req, res) => {
  if (req.user.peran === 'KEPALA') return res.status(403).json({ error: 'Kepala hanya melihat — langkah pengawasan dicatat PK/Bagian terkait.' });
  const row = db.prepare('SELECT * FROM pengawasan WHERE id=?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Pengawasan tidak ditemukan' });
  const k = getKlienFor(req.user, row.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  const b = req.body || {};
  const langkah = LANGKAH_PENGAWASAN.find(([key]) => key === b.langkah);
  if (!langkah) return res.status(400).json({ error: 'langkah harus persiapan, lapangan, pencatatan, pelaporan, atau monitoring' });
  const [, label, col, colTgl] = langkah;
  const idx = LANGKAH_PENGAWASAN.findIndex(([key]) => key === b.langkah);
  for (let i = 0; i < idx; i++) {
    if (row[LANGKAH_PENGAWASAN[i][2]] !== 'Selesai')
      return res.status(400).json({ error: `Langkah "${LANGKAH_PENGAWASAN[i][1]}" harus diselesaikan dulu sebelum "${label}"` });
  }
  if (row[col] === 'Selesai') return res.status(400).json({ error: `Langkah "${label}" sudah selesai` });
  db.prepare(`UPDATE pengawasan SET ${col}='Selesai', ${colTgl}=? WHERE id=?`).run(hariIniLocal(), row.id);
  const segar = db.prepare('SELECT * FROM pengawasan WHERE id=?').get(row.id);
  const semuaSelesai = LANGKAH_PENGAWASAN.every(([, , c]) => segar[c] === 'Selesai');
  if (semuaSelesai) db.prepare("UPDATE pengawasan SET status='Selesai', tgl_selesai=COALESCE(tgl_selesai,?) WHERE id=?").run(hariIniLocal(), row.id);
  logAkt(row.klien_id, req.user.id, 'Langkah pengawasan selesai', `Pengawasan #${row.id}: ${label}` + (semuaSelesai ? ' — pengawasan Selesai (turunan)' : ''));
  res.json({ ok: true, status: semuaSelesai ? 'Selesai' : 'Aktif', status_turunan: semuaSelesai ? 'Selesai' : 'Aktif' });
});

// ---------- Pemanggilan 1/2/3 (PAS-05 Bab III.C + Standar Bimbingan 2016 §3e) ----------
app.get('/api/pemanggilan', requireAuth, (req, res) => {
  const s = klienScope(req.user);
  let where = s.where, params = [...s.params];
  if (req.query.klien_id) { where += ' AND pm.klien_id = ?'; params.push(req.query.klien_id); }
  if (req.query.usulan_id) { where += ' AND pm.usulan_id = ?'; params.push(req.query.usulan_id); }
  if (req.query.pelanggaran_id) { where += ' AND pm.pelanggaran_id = ?'; params.push(req.query.pelanggaran_id); }
  res.json(db.prepare(`SELECT pm.*, k.nama AS klien_nama FROM pemanggilan pm JOIN klien k ON k.id=pm.klien_id WHERE ${where} ORDER BY pm.klien_id, pm.nomor`).all(...params));
});
app.post('/api/pemanggilan', requireAuth, requireMatrixOrFungsi('pengawasan', 'buat', ['OPERATOR_BIMKEMAS'], ...IZIN_KELOLA_ROLES), (req, res) => {
  const b = req.body || {};
  const k = getKlienFor(req.user, b.klien_id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  if (b.pelanggaran_id) {
    const p = db.prepare('SELECT * FROM pelanggaran WHERE id=?').get(b.pelanggaran_id);
    if (!p) return res.status(404).json({ error: 'Pelanggaran tidak ditemukan' });
    if (p.klien_id !== Number(k.id)) return res.status(400).json({ error: 'Pelanggaran bukan milik klien ini' });
  }
  if (b.usulan_id) {
    const u = db.prepare('SELECT * FROM usulan_pencabutan WHERE id=?').get(b.usulan_id);
    if (!u) return res.status(404).json({ error: 'Usulan tidak ditemukan' });
    if (u.klien_id !== Number(k.id)) return res.status(400).json({ error: 'Usulan bukan milik klien ini' });
  }
  // Nomor berikutnya: hitung dari konteks yang sama (usulan bila ada,
  // bila tidak dari pelanggaran, bila tidak dari klien). Maks 3.
  let konteksWhere = 'klien_id=?', konteksParams = [k.id];
  if (b.usulan_id) { konteksWhere += ' AND usulan_id=?'; konteksParams.push(b.usulan_id); }
  else if (b.pelanggaran_id) { konteksWhere += ' AND pelanggaran_id=?'; konteksParams.push(b.pelanggaran_id); }
  const maks = db.prepare(`SELECT MAX(nomor) m FROM pemanggilan WHERE ${konteksWhere}`).get(...konteksParams).m;
  const nomor = (maks || 0) + 1;
  if (nomor > 3) return res.status(400).json({ error: 'Pemanggilan sudah sampai ke-3 — lanjut ke kunjungan rumah & usulan pencabutan (PAS-05 Bab III.C)' });
  const cara = b.cara_kirim || 'Surat';
  if (!['Langsung', 'Daring', 'Surat'].includes(cara)) return res.status(400).json({ error: 'cara_kirim harus Langsung, Daring, atau Surat' });
  const info = db.prepare('INSERT INTO pemanggilan (klien_id,pelanggaran_id,usulan_id,nomor,tgl_kirim,cara_kirim,status,keterangan,created_by) VALUES (?,?,?,?,?,?,?,?,?)')
    .run(sid(k.id), sid(b.pelanggaran_id), sid(b.usulan_id), nomor, b.tgl_kirim || hariIniLocal(), cara, 'Terkirim', b.keterangan || null, sid(req.user.id));
  logAkt(k.id, req.user.id, 'Surat pemanggilan dibuat', `Pemanggilan ke-${nomor} (${cara})`);
  res.json({ ok: true, id: info.lastInsertRowid, nomor });
});
app.put('/api/pemanggilan/:id', requireAuth, requireMatrixOrFungsi('pengawasan', 'ubah', ['OPERATOR_BIMKEMAS'], ...IZIN_KELOLA_ROLES), (req, res) => {
  const p = db.prepare('SELECT * FROM pemanggilan WHERE id=?').get(req.params.id);
  if (!p) return res.status(404).json({ error: 'Pemanggilan tidak ditemukan' });
  const k = getKlienFor(req.user, p.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  const b = req.body || {};
  if (b.status && !['Terkirim', 'Diterima', 'Diabaikan', 'Tidak Hadir'].includes(b.status)) return res.status(400).json({ error: 'status tidak dikenal' });
  if (b.cara_kirim && !['Langsung', 'Daring', 'Surat'].includes(b.cara_kirim)) return res.status(400).json({ error: 'cara_kirim tidak dikenal' });
  db.prepare('UPDATE pemanggilan SET status=COALESCE(?,status), cara_kirim=COALESCE(?,cara_kirim), keterangan=COALESCE(?,keterangan) WHERE id=?')
    .run(b.status || null, b.cara_kirim || null, b.keterangan !== undefined ? b.keterangan : p.keterangan, p.id);
  logAkt(p.klien_id, req.user.id, 'Pemanggilan diperbarui', `Pemanggilan ke-${p.nomor} menjadi ${b.status || p.status}`);
  res.json({ ok: true });
});

// ---------- Usulan Pencabutan bertingkat (PAS-05 Bab III.C) ----------
// Checklist dokumen per alasan — template + status tersimpan.
app.get('/api/usulan-pencabutan/:id/dokumen-checklist', requireAuth, (req, res) => {
  const u = db.prepare('SELECT up.*, p.jenis AS pelanggaran_jenis FROM usulan_pencabutan up LEFT JOIN pelanggaran p ON p.id=up.pelanggaran_id WHERE up.id=?').get(req.params.id);
  if (!u) return res.status(404).json({ error: 'Usulan tidak ditemukan' });
  const k = getKlienFor(req.user, u.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  const template = dokumenPencabutanUntuk(u.alasan, u.pelanggaran_jenis);
  const tersimpan = parseJsonField(u.dokumen_checklist, []);
  const checklist = template.map(dok => {
    const ada = tersimpan.find(x => x.dokumen === dok);
    return { dokumen: dok, ada: ada ? (ada.ada ? 1 : 0) : 0 };
  });
  res.json({ usulan_id: u.id, alasan: u.alasan, pelanggaran_jenis: u.pelanggaran_jenis, checklist });
});
app.put('/api/usulan-pencabutan/:id/dokumen', requireAuth, (req, res) => {
  const u = db.prepare('SELECT up.*, p.jenis AS pelanggaran_jenis FROM usulan_pencabutan up LEFT JOIN pelanggaran p ON p.id=up.pelanggaran_id WHERE up.id=?').get(req.params.id);
  if (!u) return res.status(404).json({ error: 'Usulan tidak ditemukan' });
  const k = getKlienFor(req.user, u.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  const template = dokumenPencabutanUntuk(u.alasan, u.pelanggaran_jenis);
  const list = Array.isArray(req.body.checklist) ? req.body.checklist : [];
  for (const item of list) if (!template.includes(item.dokumen)) return res.status(400).json({ error: 'dokumen tidak dikenal: ' + item.dokumen });
  const checklist = template.map(dok => {
    const ada = list.find(x => x.dokumen === dok);
    return { dokumen: dok, ada: ada ? (ada.ada ? 1 : 0) : 0 };
  });
  db.prepare('UPDATE usulan_pencabutan SET dokumen_checklist=? WHERE id=?').run(JSON.stringify(checklist), u.id);
  const lengkap = checklist.every(d => d.ada);
  logAkt(u.klien_id, req.user.id, 'Checklist dokumen pencabutan', `Usulan #${u.id}: ${checklist.filter(d => d.ada).length}/${checklist.length} dokumen${lengkap ? ' — LENGKAP' : ''}`);
  res.json({ ok: true, lengkap, terpenuhi: checklist.filter(d => d.ada).length, total: checklist.length });
});
// PK wajib memastikan alasan ketidakpatuhan sebelum proses pencabutan
// (PAS-05 Bab III.C.1). Verifikasi membuka tenggat 7 hari kerja (Agenda).
app.post('/api/usulan-pencabutan/:id/verifikasi', requireAuth, (req, res) => {
  const u = db.prepare('SELECT * FROM usulan_pencabutan WHERE id=?').get(req.params.id);
  if (!u) return res.status(404).json({ error: 'Usulan tidak ditemukan' });
  const k = getKlienFor(req.user, u.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  if (u.alasan_terverifikasi) return res.status(400).json({ error: 'Alasan sudah terverifikasi' });
  const catatan = (req.body.catatan || '').trim();
  if (!catatan) return res.status(400).json({ error: 'catatan verifikasi wajib diisi (alasan ketidakpatuhan yang sudah dipastikan)' });
  db.prepare('UPDATE usulan_pencabutan SET alasan_terverifikasi=1, alasan_terverifikasi_catatan=?, tgl_verifikasi=? WHERE id=?')
    .run(catatan, hariIniLocal(), u.id);
  logAkt(u.klien_id, req.user.id, 'Alasan pencabutan terverifikasi', `Usulan #${u.id}: ${catatan} — tenggat Sidang TPP Bapas ${tambahHariKerja(hariIniLocal(), 7)}`);
  res.json({ ok: true, deadline_tpp_bapas: tambahHariKerja(hariIniLocal(), 7) });
});
// Jenjang (revisi 2 Des 2026, Fayhsa): HANYA di Bapas —
// TPP_BAPAS -> DIPUTUSKAN. Tidak ada eskalasi ke Kanwil/Ditjenpas.
// Diputuskan di Bapas mensyaratkan alasan sudah terverifikasi.
// (Alur Izin Luar Negeri TIDAK diubah — masih memakai Kanwil/Ditjenpas.)
app.put('/api/usulan-pencabutan/:id/jenjang', requireAuth, (req, res) => {
  const u = db.prepare('SELECT * FROM usulan_pencabutan WHERE id=?').get(req.params.id);
  if (!u) return res.status(404).json({ error: 'Usulan tidak ditemukan' });
  const k = getKlienFor(req.user, u.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  if (!['KEPALA', 'KASI'].includes(req.user.peran)) return res.status(403).json({ error: 'Jenjang usulan hanya dimajukan Kepala Bapas / Kasi' });
  const jenjang = String(req.body.jenjang || '').toUpperCase();
  const URUTAN = ['TPP_BAPAS', 'DIPUTUSKAN'];
  // Baris lama dengan jenjang Kanwil/Ditjenpas/TPP_Pusat diperlakukan
  // sebagai TPP_BAPAS (sudah dinormalisasi di migrateV16).
  const idx = Math.max(0, URUTAN.indexOf(u.jenjang)), idxBaru = URUTAN.indexOf(jenjang);
  if (idxBaru < 0) return res.status(400).json({ error: 'jenjang tidak dikenal — jenjang pencabutan hanya TPP Bapas dan Diputuskan' });
  if (idxBaru !== idx + 1) return res.status(400).json({ error: `Jenjang berikutnya setelah ${u.jenjang} adalah ${URUTAN[idx + 1] || '—'}` });
  if (jenjang !== 'TPP_BAPAS' && !u.alasan_terverifikasi) return res.status(400).json({ error: 'Alasan ketidakpatuhan harus diverifikasi dulu sebelum usulan diputuskan di Bapas' });
  // Keputusan diputuskan di tingkat Bapas: catat tgl_tpp_bapas (bila masih
  // kosong) dan tgl_keputusan.
  if (jenjang === 'DIPUTUSKAN') {
    if (!u.tgl_tpp_bapas) db.prepare('UPDATE usulan_pencabutan SET tgl_tpp_bapas=? WHERE id=?').run(hariIniLocal(), u.id);
    db.prepare('UPDATE usulan_pencabutan SET tgl_keputusan=? WHERE id=?').run(hariIniLocal(), u.id);
  }
  db.prepare('UPDATE usulan_pencabutan SET jenjang=? WHERE id=?').run(jenjang, u.id);
  logAkt(u.klien_id, req.user.id, 'Usulan pencabutan naik jenjang', `Usulan #${u.id}: ${u.jenjang} → ${jenjang}`);
  res.json({ ok: true, jenjang });
});
// Penghentian bimbingan tapi TETAP diawasi (Permenkumham 7/2022 Pasal 141
// ayat 6) — diputuskan Kepala Bapas setelah TPP Bapas menyetujui.
app.post('/api/usulan-pencabutan/:id/penghentian', requireAuth, requireMatrix('pelanggaran', 'ubah', 'KEPALA'), (req, res) => {
  const u = db.prepare('SELECT * FROM usulan_pencabutan WHERE id=?').get(req.params.id);
  if (!u) return res.status(404).json({ error: 'Usulan tidak ditemukan' });
  const k = getKlienFor(req.user, u.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  if (u.penghentian_tetap_diawasi) return res.status(400).json({ error: 'Penghentian sudah ditetapkan' });
  if (!u.alasan_terverifikasi) return res.status(400).json({ error: 'Alasan harus diverifikasi dulu' });
  db.prepare('UPDATE usulan_pencabutan SET penghentian_tetap_diawasi=1 WHERE id=?').run(u.id);
  db.prepare("UPDATE klien SET status_penghentian='Penghentian bimbingan — tetap diawasi (Pasal 141 ayat 6)' WHERE id=?").run(u.klien_id);
  logAkt(u.klien_id, req.user.id, 'Penghentian bimbingan — tetap diawasi', `Usulan #${u.id}: Kepala Bapas menghentikan pembimbingan, pengawasan tetap berjalan (Pasal 141 ayat 6)`);
  res.json({ ok: true });
});
// DPO + pengembalian paksa ke Lapas/Rutan terdekat (PAS-05 Bab III.C.2c).
app.post('/api/usulan-pencabutan/:id/dpo', requireAuth, requireMatrix('pelanggaran', 'ubah', 'KEPALA', 'KASI'), (req, res) => {
  const u = db.prepare('SELECT * FROM usulan_pencabutan WHERE id=?').get(req.params.id);
  if (!u) return res.status(404).json({ error: 'Usulan tidak ditemukan' });
  const k = getKlienFor(req.user, u.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  if (u.dpo) return res.status(400).json({ error: 'Klien sudah berstatus DPO' });
  db.prepare('UPDATE usulan_pencabutan SET dpo=1, pengembalian_paksa=? WHERE id=?').run((req.body.pengembalian_paksa || '').trim() || null, u.id);
  db.prepare('UPDATE klien SET dpo=1 WHERE id=?').run(u.klien_id);
  logAkt(u.klien_id, req.user.id, 'Klien ditetapkan DPO', `Usulan #${u.id}: keberadaan tidak diketahui — diusulkan DPO, koordinasi dengan Kepolisian${req.body.pengembalian_paksa ? ' — ' + req.body.pengembalian_paksa : ''}`);
  res.json({ ok: true });
});

// ---------- Tim Pengawasan Pidana Kerja Sosial (PAS-05 Bab III.B.4) ----------
app.get('/api/tim-pengawasan', requireAuth, (req, res) => {
  const s = klienScope(req.user);
  let where = s.where, params = [...s.params];
  if (req.query.klien_id) { where += ' AND t.klien_id = ?'; params.push(req.query.klien_id); }
  if (req.query.status) { where += ' AND t.status = ?'; params.push(req.query.status); }
  res.json(db.prepare(`SELECT t.*, k.nama AS klien_nama, ks.total_jam, ks.jam_selesai FROM tim_pengawasan t JOIN klien k ON k.id=t.klien_id LEFT JOIN kerja_sosial ks ON ks.id=t.kerja_sosial_id WHERE ${where} ORDER BY t.id DESC`).all(...params));
});
app.post('/api/tim-pengawasan', requireAuth, requireMatrix('pelanggaran', 'buat', 'KEPALA', 'KASI', 'KASUBSI_BIMKEMAS', 'ADMIN_TU'), (req, res) => {
  const b = req.body || {};
  const k = getKlienFor(req.user, b.klien_id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  const ks = db.prepare('SELECT * FROM kerja_sosial WHERE id=?').get(b.kerja_sosial_id);
  if (!ks) return res.status(404).json({ error: 'Data kerja sosial tidak ditemukan' });
  if (ks.klien_id !== Number(k.id)) return res.status(400).json({ error: 'Kerja sosial bukan milik klien ini' });
  const aktif = db.prepare("SELECT id FROM tim_pengawasan WHERE klien_id=? AND status NOT IN ('SELESAI') LIMIT 1").get(k.id);
  if (aktif) return res.status(400).json({ error: 'Masih ada Tim Pengawasan aktif untuk klien ini (id ' + aktif.id + ')' });
  const tglBentuk = b.tgl_pembentukan || hariIniLocal();
  const info = db.prepare(`INSERT INTO tim_pengawasan (klien_id,kerja_sosial_id,no_surat_perintah,tgl_pembentukan,anggota,tgl_investigasi_mulai,deadline_investigasi,status,created_by)
    VALUES (?,?,?,?,?,?,?,?,?)`).run(sid(k.id), sid(ks.id), b.no_surat_perintah || null, tglBentuk, b.anggota || null, tglBentuk, tambahHariKerja(tglBentuk, 7), 'DIBENTUK', sid(req.user.id));
  logAkt(k.id, req.user.id, 'Tim Pengawasan kerja sosial dibentuk', `Surat perintah ${b.no_surat_perintah || '—'} — investigasi & verifikasi maks 7 hari (deadline ${tambahHariKerja(tglBentuk, 7)})`);
  res.json({ ok: true, id: info.lastInsertRowid, deadline_investigasi: tambahHariKerja(tglBentuk, 7) });
});
app.put('/api/tim-pengawasan/:id', requireAuth, (req, res) => {
  const t = db.prepare('SELECT * FROM tim_pengawasan WHERE id=?').get(req.params.id);
  if (!t) return res.status(404).json({ error: 'Tim Pengawasan tidak ditemukan' });
  const k = getKlienFor(req.user, t.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  const b = req.body || {};
  const URUTAN = ['DIBENTUK', 'INVESTIGASI', 'TPP', 'REKOMENDASI_JAKSA', 'SELESAI'];
  if (b.status) {
    if (!URUTAN.includes(b.status)) return res.status(400).json({ error: 'status tidak dikenal' });
    if (URUTAN.indexOf(b.status) !== URUTAN.indexOf(t.status) + 1) return res.status(400).json({ error: `Status berikutnya setelah ${t.status} adalah ${URUTAN[URUTAN.indexOf(t.status) + 1] || '—'}` });
    if (b.status === 'TPP' && !t.hasil_investigasi && !b.hasil_investigasi) return res.status(400).json({ error: 'Hasil investigasi & verifikasi wajib diisi sebelum ke Sidang TPP Bapas' });
    if (b.status === 'REKOMENDASI_JAKSA' && !t.sidang_tpp_id && !b.sidang_tpp_id) return res.status(400).json({ error: 'Sidang TPP Bapas wajib dicatat dulu (sidang_tpp_id)' });
  }
  const sets = [], vals = [];
  for (const f of ['hasil_investigasi', 'rincian_rekomendasi', 'anggota', 'no_surat_perintah']) {
    if (b[f] !== undefined) { sets.push(`${f}=?`); vals.push(b[f] === '' ? null : b[f]); }
  }
  if (b.sidang_tpp_id !== undefined) {
    const sg = db.prepare('SELECT * FROM sidang_tpp WHERE id=?').get(b.sidang_tpp_id);
    if (!sg) return res.status(404).json({ error: 'Sidang TPP tidak ditemukan' });
    sets.push('sidang_tpp_id=?'); vals.push(b.sidang_tpp_id);
  }
  if (b.status) { sets.push('status=?'); vals.push(b.status); }
  if (b.status === 'INVESTIGASI' && !t.tgl_investigasi_mulai) { sets.push('tgl_investigasi_mulai=?'); vals.push(hariIniLocal()); }
  if (b.status === 'SELESAI') { sets.push('tgl_investigasi_selesai=?'); vals.push(hariIniLocal()); }
  if (!sets.length) return res.status(400).json({ error: 'Tidak ada field yang diubah' });
  db.prepare(`UPDATE tim_pengawasan SET ${sets.join(', ')} WHERE id=?`).run(...vals, t.id);
  logAkt(t.klien_id, req.user.id, 'Tim Pengawasan diperbarui', `Tim #${t.id} ${b.status ? '→ ' + b.status : 'diperbarui'}`);
  res.json({ ok: true });
});
app.post('/api/tim-pengawasan/:id/rekomendasi', requireAuth, requireMatrix('pelanggaran', 'ubah', 'KEPALA', 'KASI'), (req, res) => {
  const t = db.prepare('SELECT * FROM tim_pengawasan WHERE id=?').get(req.params.id);
  if (!t) return res.status(404).json({ error: 'Tim Pengawasan tidak ditemukan' });
  const k = getKlienFor(req.user, t.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  const b = req.body || {};
  if (!['ULANGI_KERJA_SOSIAL', 'PENJARA_PENGGANTI', 'DENDA_PENGGANTI', 'TIDAK_TERBUKTI'].includes(b.rekomendasi_jaksa))
    return res.status(400).json({ error: 'rekomendasi_jaksa harus ULANGI_KERJA_SOSIAL, PENJARA_PENGGANTI, DENDA_PENGGANTI, atau TIDAK_TERBUKTI' });
  if (!t.sidang_tpp_id) return res.status(400).json({ error: 'Rekomendasi ke Jaksa hanya setelah Sidang TPP Bapas (isi sidang_tpp_id dulu)' });
  db.prepare("UPDATE tim_pengawasan SET rekomendasi_jaksa=?, rincian_rekomendasi=?, status='REKOMENDASI_JAKSA' WHERE id=?")
    .run(b.rekomendasi_jaksa, b.rincian_rekomendasi || null, t.id);
  logAkt(t.klien_id, req.user.id, 'Rekomendasi Tim Pengawasan ke Jaksa', `Tim #${t.id}: ${b.rekomendasi_jaksa}${b.rincian_rekomendasi ? ' — ' + b.rincian_rekomendasi : ''}`);
  res.json({ ok: true });
});

// ---------- Mesin Tahap 1/4–3/4 + Re-assessment (Standar Bimbingan 2016 §3b) ----------
app.get('/api/klien/:id/tahap', requireAuth, (req, res) => {
  const k = getKlienFor(req.user, req.params.id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  const hitung = hitungTahap(k.id);
  const klas = db.prepare('SELECT kr.*, u.nama AS dibuat_nama FROM klasifikasi_risiko kr LEFT JOIN users u ON u.id=kr.dibuat_oleh WHERE kr.klien_id=? ORDER BY kr.id DESC LIMIT 5').all(k.id);
  const transisi = db.prepare('SELECT * FROM transisi_tahap WHERE klien_id=? ORDER BY id DESC LIMIT 10').all(k.id);
  const berikutnya = hitung && hitung.tahap ? tahapBerikutnya(hitung.tahap) : null;
  const batasBerikutnya = hitung ? (berikutnya === 'LANJUTAN' ? hitung.batas_seperempat : berikutnya === 'AKHIR' ? hitung.batas_tigaperempat : null) : null;
  const transisiSelesai = new Set(transisi.filter(t => t.status === 'SELESAI').map(t => t.tahap_ke));
  const perluTransisi = !!(berikutnya && batasBerikutnya && batasBerikutnya <= hariIniLocal() && !transisiSelesai.has(berikutnya));
  // v1.13 — tahap bimbingan = KALENDER (hitungTahap). Transisi TPP hanya
  // RIWAYAT yang disetujui (tahap_tpp, informatif): tidak lagi menimpa
  // tampilan tahap dan tidak lagi menulis klien.tahap_bimbingan.
  const tppTerakhir = transisi.find(t => t.status === 'SELESAI') || null;
  res.json({ ...hitung, tahap_berikutnya: berikutnya, batas_tahap_berikutnya: batasBerikutnya, perlu_transisi: perluTransisi, klasifikasi_terakhir: klas, transisi, tahap_tpp: tppTerakhir ? { tahap: tppTerakhir.tahap_ke, tanggal: tppTerakhir.tgl_transisi } : null });
});
app.get('/api/klien/:id/klasifikasi', requireAuth, (req, res) => {
  const k = getKlienFor(req.user, req.params.id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  res.json(db.prepare('SELECT kr.*, u.nama AS dibuat_nama FROM klasifikasi_risiko kr LEFT JOIN users u ON u.id=kr.dibuat_oleh WHERE kr.klien_id=? ORDER BY kr.id DESC').all(k.id));
});
app.post('/api/klien/:id/klasifikasi', requireAuth, (req, res) => {
  const k = getKlienFor(req.user, req.params.id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  const b = req.body || {};
  if (!['AWAL', 'LANJUTAN', 'AKHIR'].includes(b.tahap)) return res.status(400).json({ error: 'tahap harus AWAL, LANJUTAN, atau AKHIR' });
  if (!['Rendah', 'Sedang', 'Tinggi'].includes(b.tingkat)) return res.status(400).json({ error: 'tingkat harus Rendah, Sedang, atau Tinggi' });
  const info = db.prepare('INSERT INTO klasifikasi_risiko (klien_id,tahap,tingkat,tgl_klasifikasi,litmas_id,sidang_tpp_id,transisi_id,catatan,dibuat_oleh) VALUES (?,?,?,?,?,?,?,?,?)')
    .run(sid(k.id), b.tahap, b.tingkat, b.tgl_klasifikasi || hariIniLocal(), sid(b.litmas_id), sid(b.sidang_tpp_id), sid(b.transisi_id), b.catatan || null, sid(req.user.id));
  logAkt(k.id, req.user.id, 'Klasifikasi risiko', `Tahap ${b.tahap}: risiko ${b.tingkat}`);
  res.json({ ok: true, id: info.lastInsertRowid });
});
// Transisi tahap: DIAJUKAN -> (re-assessment: Litmas + klasifikasi baru) ->
// Sidang TPP tahap -> SELESAI. Program tahap berikutnya ditetapkan TPP.
app.post('/api/klien/:id/transisi-tahap', requireAuth, requireMatrixOrFungsi('tahap', 'buat', ['OPERATOR_BIMKEMAS'], 'KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'PK', 'ADMIN_TU'), (req, res) => {
  const k = getKlienFor(req.user, req.params.id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  const b = req.body || {};
  const hitung = hitungTahap(k.id);
  if (!hitung || !hitung.tahap) return res.status(400).json({ error: 'Masa bimbingan klien belum punya tgl_mulai/tgl_akhir — tahap tidak bisa dihitung' });
  const tahapKe = String(b.tahap_ke || '').toUpperCase();
  const harus = tahapBerikutnya(hitung.tahap);
  if (tahapKe !== harus) return res.status(400).json({ error: `Tahap berikutnya dari ${hitung.tahap} adalah ${harus || '— (sudah tahap akhir)'}` });
  const berjalan = db.prepare("SELECT id FROM transisi_tahap WHERE klien_id=? AND tahap_ke=? AND status NOT IN ('SELESAI') LIMIT 1").get(k.id, tahapKe);
  if (berjalan) return res.status(400).json({ error: 'Sudah ada transisi berjalan ke tahap ' + tahapKe + ' (id ' + berjalan.id + ')' });
  let litmasId = b.litmas_id || null;
  if (litmasId) {
    const l = db.prepare('SELECT * FROM litmas WHERE id=?').get(litmasId);
    if (!l) return res.status(404).json({ error: 'Litmas tidak ditemukan' });
    if (l.klien_id !== Number(k.id)) return res.status(400).json({ error: 'Litmas bukan milik klien ini' });
  }
  let sidangId = b.sidang_tpp_id || null;
  if (sidangId) {
    const sg = db.prepare('SELECT * FROM sidang_tpp WHERE id=?').get(sidangId);
    if (!sg) return res.status(404).json({ error: 'Sidang TPP tidak ditemukan' });
  }
  const info = db.prepare('INSERT INTO transisi_tahap (klien_id,kedudukan_id,tahap_dari,tahap_ke,tgl_transisi,litmas_id,sidang_tpp_id,status,catatan,created_by) VALUES (?,?,?,?,?,?,?,?,?,?)')
    .run(sid(k.id), sid(hitung.kedudukan_id), hitung.tahap, tahapKe, b.tgl_transisi || hariIniLocal(), sid(litmasId), sid(sidangId), 'DIAJUKAN', b.catatan || null, sid(req.user.id));
  const transisiId = info.lastInsertRowid;
  let status = 'DIAJUKAN';
  // Re-assessment: klasifikasi risiko baru (riwayat, bukan timpa field).
  if (b.tingkat) {
    if (!['Rendah', 'Sedang', 'Tinggi'].includes(b.tingkat)) return res.status(400).json({ error: 'tingkat harus Rendah, Sedang, atau Tinggi' });
    const kInfo = db.prepare('INSERT INTO klasifikasi_risiko (klien_id,tahap,tingkat,tgl_klasifikasi,litmas_id,sidang_tpp_id,transisi_id,catatan,dibuat_oleh) VALUES (?,?,?,?,?,?,?,?,?)')
      .run(sid(k.id), tahapKe, b.tingkat, hariIniLocal(), sid(litmasId), sid(sidangId), sid(transisiId), b.catatan_klasifikasi || null, sid(req.user.id));
    db.prepare('UPDATE transisi_tahap SET klasifikasi_id=?, status=? WHERE id=?').run(kInfo.lastInsertRowid, 'REASSESSMENT_SELESAI', transisiId);
    status = 'REASSESSMENT_SELESAI';
  }
  if (sidangId && status === 'REASSESSMENT_SELESAI') {
    db.prepare("UPDATE transisi_tahap SET status='TPP_SELESAI' WHERE id=?").run(transisiId);
    status = 'TPP_SELESAI';
  }
  // Selesai penuh bila re-assessment + TPP sudah ada: transisi tercatat
  // sebagai RIWAYAT yang disetujui (v1.13 — tidak lagi menulis
  // klien.tahap_bimbingan; tahap yang tampil tetap tahap kalender).
  if (status === 'TPP_SELESAI') {
    db.prepare("UPDATE transisi_tahap SET status='SELESAI' WHERE id=?").run(transisiId);
    status = 'SELESAI';
  }
  logAkt(k.id, req.user.id, 'Transisi tahap bimbingan', `Transisi ${hitung.tahap} → ${tahapKe} (status ${status})${b.tingkat ? ' — klasifikasi risiko baru: ' + b.tingkat : ''}`);
  res.json({ ok: true, id: transisiId, status });
});
// Lengkapi transisi yang sudah DIAJUKAN: re-assessment (Litmas + klasifikasi
// risiko baru) lalu Sidang TPP tahap. Bila keduanya sudah ada, transisi
// SELESAI dan tahap klien maju.
app.put('/api/transisi-tahap/:id', requireAuth, requireMatrixOrFungsi('tahap', 'ubah', ['OPERATOR_BIMKEMAS'], 'KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'PK', 'ADMIN_TU'), (req, res) => {
  const t = db.prepare('SELECT * FROM transisi_tahap WHERE id=?').get(req.params.id);
  if (!t) return res.status(404).json({ error: 'Transisi tidak ditemukan' });
  const k = getKlienFor(req.user, t.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  if (t.status === 'SELESAI') return res.status(400).json({ error: 'Transisi sudah SELESAI' });
  const b = req.body || {};
  let status = t.status, klasifikasiId = t.klasifikasi_id, litmasId = t.litmas_id, sidangId = t.sidang_tpp_id;
  if (b.litmas_id !== undefined) {
    const l = db.prepare('SELECT * FROM litmas WHERE id=?').get(b.litmas_id);
    if (!l) return res.status(404).json({ error: 'Litmas tidak ditemukan' });
    if (l.klien_id !== Number(t.klien_id)) return res.status(400).json({ error: 'Litmas bukan milik klien ini' });
    litmasId = b.litmas_id;
  }
  if (b.tingkat !== undefined) {
    if (!['Rendah', 'Sedang', 'Tinggi'].includes(b.tingkat)) return res.status(400).json({ error: 'tingkat harus Rendah, Sedang, atau Tinggi' });
    if (klasifikasiId) return res.status(400).json({ error: 'Klasifikasi risiko untuk transisi ini sudah ada' });
    const kInfo = db.prepare('INSERT INTO klasifikasi_risiko (klien_id,tahap,tingkat,tgl_klasifikasi,litmas_id,sidang_tpp_id,transisi_id,catatan,dibuat_oleh) VALUES (?,?,?,?,?,?,?,?,?)')
      .run(sid(t.klien_id), t.tahap_ke, b.tingkat, hariIniLocal(), sid(litmasId), sid(sidangId), sid(t.id), b.catatan_klasifikasi || null, sid(req.user.id));
    klasifikasiId = kInfo.lastInsertRowid;
    status = 'REASSESSMENT_SELESAI';
  }
  if (b.sidang_tpp_id !== undefined) {
    if (status !== 'REASSESSMENT_SELESAI') return res.status(400).json({ error: 'Sidang TPP tahap hanya setelah re-assessment (klasifikasi risiko baru) selesai' });
    const sg = db.prepare('SELECT * FROM sidang_tpp WHERE id=?').get(b.sidang_tpp_id);
    if (!sg) return res.status(404).json({ error: 'Sidang TPP tidak ditemukan' });
    sidangId = b.sidang_tpp_id;
    status = 'TPP_SELESAI';
  }
  db.prepare('UPDATE transisi_tahap SET litmas_id=?, klasifikasi_id=?, sidang_tpp_id=?, status=? WHERE id=?').run(sid(litmasId), sid(klasifikasiId), sid(sidangId), status, t.id);
  if (status === 'TPP_SELESAI') {
    db.prepare("UPDATE transisi_tahap SET status='SELESAI' WHERE id=?").run(t.id);
    status = 'SELESAI';
  }
  logAkt(t.klien_id, req.user.id, 'Transisi tahap dilengkapi', `Transisi #${t.id} (${t.tahap_dari} → ${t.tahap_ke}) menjadi ${status}`);
  res.json({ ok: true, status });
});
app.get('/api/transisi-jatuh-tempo', requireAuth, (req, res) => {
  const s = klienScope(req.user);
  const hari = hariIniLocal();
  // v1.24 — hanya klien AKTIF turunan (§2.1), bukan status tersimpan.
  const rows = db.prepare(`SELECT k.id, k.nama, k.no_registrasi, k.no_register_lama, k.tgl_mulai, k.tgl_akhir, k.jenis_program,
    (SELECT tgl_mulai FROM kedudukan_hukum WHERE klien_id=k.id AND status='Aktif' ORDER BY id DESC LIMIT 1) AS ked_mulai,
    (SELECT tgl_akhir FROM kedudukan_hukum WHERE klien_id=k.id AND status='Aktif' ORDER BY id DESC LIMIT 1) AS ked_akhir
    FROM klien k WHERE ${klienAktifSQL('k')} AND ${s.where}`).all(...s.params);
  const hasil = [];
  for (const r of rows) {
    const h = hitungTahap(r.id);
    if (!h || !h.tahap) continue;
    const berikutnya = tahapBerikutnya(h.tahap);
    if (!berikutnya) continue;
    const batas = berikutnya === 'LANJUTAN' ? h.batas_seperempat : h.batas_tigaperempat;
    if (!batas || batas > hari) continue;
    const sudah = db.prepare("SELECT id FROM transisi_tahap WHERE klien_id=? AND tahap_ke=? AND status='SELESAI' LIMIT 1").get(r.id, berikutnya);
    if (sudah) continue;
    hasil.push({ klien_id: r.id, klien_nama: r.nama, no_registrasi: r.no_registrasi, no_register_lama: r.no_register_lama, jenis_program: r.jenis_program, tahap_saat_ini: h.tahap, tahap_berikutnya: berikutnya, batas_tahap: batas, tgl_mulai: h.tgl_mulai, tgl_akhir: h.tgl_akhir });
  }
  res.json(hasil);
});
// Matriks program pengakhiran (tahap akhir) — diputuskan Sidang TPP.
app.get('/api/klien/:id/program-pengakhiran', requireAuth, (req, res) => {
  const k = getKlienFor(req.user, req.params.id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  const rows = db.prepare('SELECT pp.*, s.no_sidang FROM program_pengakhiran pp LEFT JOIN sidang_tpp s ON s.id=pp.sidang_tpp_id WHERE pp.klien_id=? ORDER BY pp.id DESC').all(k.id);
  res.json(rows.map(r => ({ ...r, matriks: parseJsonField(r.matriks, []) })));
});
app.post('/api/klien/:id/program-pengakhiran', requireAuth, (req, res) => {
  const k = getKlienFor(req.user, req.params.id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  const b = req.body || {};
  if (!Array.isArray(b.matriks) || !b.matriks.length) return res.status(400).json({ error: 'matriks wajib diisi (daftar program pengakhiran)' });
  const hitung = hitungTahap(k.id);
  const info = db.prepare('INSERT INTO program_pengakhiran (klien_id,kedudukan_id,transisi_id,matriks,sidang_tpp_id,created_by) VALUES (?,?,?,?,?,?)')
    .run(sid(k.id), sid(hitung ? hitung.kedudukan_id : null), sid(b.transisi_id), JSON.stringify(b.matriks), sid(b.sidang_tpp_id), sid(req.user.id));
  logAkt(k.id, req.user.id, 'Matriks program pengakhiran disusun', `Program pengakhiran #${info.lastInsertRowid} (${b.matriks.length} program)`);
  res.json({ ok: true, id: info.lastInsertRowid });
});
app.put('/api/program-pengakhiran/:id', requireAuth, requireMatrixOrFungsi('tahap', 'ubah', ['OPERATOR_BIMKEMAS'], 'KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'PK', 'ADMIN_TU'), (req, res) => {
  const pp = db.prepare('SELECT * FROM program_pengakhiran WHERE id=?').get(req.params.id);
  if (!pp) return res.status(404).json({ error: 'Program pengakhiran tidak ditemukan' });
  const k = getKlienFor(req.user, pp.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  const b = req.body || {};
  if (b.status && !['DISUSUN', 'DIAJUKAN_TPP', 'DISETUJUI', 'DITOLAK'].includes(b.status)) return res.status(400).json({ error: 'status tidak dikenal' });
  if (b.status === 'DISETUJUI' && !pp.sidang_tpp_id && !b.sidang_tpp_id) return res.status(400).json({ error: 'Program pengakhiran ditentukan Sidang TPP — isi sidang_tpp_id dulu' });
  if ((b.status === 'DISETUJUI' || b.status === 'DITOLAK') && !['KEPALA', 'KASI'].includes(req.user.peran))
    return res.status(403).json({ error: 'Keputusan program pengakhiran dicatat Kepala Bapas / Kasi (atas hasil Sidang TPP)' });
  const sets = [], vals = [];
  if (b.status) { sets.push('status=?'); vals.push(b.status); }
  if (b.sidang_tpp_id !== undefined) { sets.push('sidang_tpp_id=?'); vals.push(b.sidang_tpp_id); }
  if (b.keputusan_tpp !== undefined) { sets.push('keputusan_tpp=?'); vals.push(b.keputusan_tpp); }
  if (b.matriks !== undefined) {
    if (!Array.isArray(b.matriks) || !b.matriks.length) return res.status(400).json({ error: 'matriks harus array tidak kosong' });
    sets.push('matriks=?'); vals.push(JSON.stringify(b.matriks));
  }
  if (!sets.length) return res.status(400).json({ error: 'Tidak ada field yang diubah' });
  db.prepare(`UPDATE program_pengakhiran SET ${sets.join(', ')} WHERE id=?`).run(...vals, pp.id);
  logAkt(pp.klien_id, req.user.id, 'Program pengakhiran diperbarui', `Program pengakhiran #${pp.id}${b.status ? ' → ' + b.status : ''}`);
  res.json({ ok: true });
});

// ---------- Kelompok Layanan Bimbingan Integrasi (PAS-05 Bab IV) ----------
// Modul dibangun KOSONG (Kelompok Layanan belum dibentuk di Jakbar —
// Fayhsa, 2 Des 2026). Pengawasan berbasis masyarakat: unsur pemerintah
// setempat, Babinsa, Babinkamtibmas, tokoh masyarakat/agama.
const KELOMPOK_ROLES = ['KEPALA', 'KASI', 'KASUBSI_BIMKEMAS', 'ADMIN_TU'];
app.get('/api/kelompok-layanan', requireAuth, (req, res) => {
  const rows = db.prepare(`SELECT kl.*,
    (SELECT COUNT(*) FROM kelompok_anggota WHERE kelompok_id=kl.id) AS jumlah_anggota,
    (SELECT COUNT(*) FROM kelompok_rapat WHERE kelompok_id=kl.id) AS jumlah_rapat
    FROM kelompok_layanan kl ORDER BY kl.id DESC`).all();
  if (req.query.id) return res.json(rows.filter(r => String(r.id) === String(req.query.id)));
  res.json(rows);
});
app.post('/api/kelompok-layanan', requireAuth, requireMatrixOrFungsi('kelompok', 'buat', ['OPERATOR_BIMKEMAS'], ...KELOMPOK_ROLES), (req, res) => {
  const b = req.body || {};
  if (!['WILAYAH', 'UPT'].includes(b.tingkat)) return res.status(400).json({ error: 'tingkat harus WILAYAH atau UPT' });
  if (!b.nama || !String(b.nama).trim()) return res.status(400).json({ error: 'nama kelompok wajib diisi' });
  const info = db.prepare('INSERT INTO kelompok_layanan (tingkat,nama,no_sk,tgl_sk,ketua,created_by) VALUES (?,?,?,?,?,?)')
    .run(b.tingkat, b.nama, b.no_sk || null, b.tgl_sk || null, b.ketua || null, req.user.id);
  res.json({ ok: true, id: info.lastInsertRowid });
});
app.get('/api/kelompok-layanan/:id', requireAuth, (req, res) => {
  const kl = db.prepare('SELECT * FROM kelompok_layanan WHERE id=?').get(req.params.id);
  if (!kl) return res.status(404).json({ error: 'Kelompok tidak ditemukan' });
  res.json({
    ...kl,
    anggota: db.prepare('SELECT * FROM kelompok_anggota WHERE kelompok_id=? ORDER BY id').all(kl.id),
    rapat: db.prepare('SELECT * FROM kelompok_rapat WHERE kelompok_id=? ORDER BY tanggal DESC').all(kl.id),
    info_klien: db.prepare('SELECT ki.*, k.nama AS klien_nama FROM kelompok_info_klien ki JOIN klien k ON k.id=ki.klien_id WHERE ki.kelompok_id=? ORDER BY ki.tgl_lapor DESC').all(kl.id),
  });
});
app.put('/api/kelompok-layanan/:id', requireAuth, requireMatrixOrFungsi('kelompok', 'ubah', ['OPERATOR_BIMKEMAS'], ...KELOMPOK_ROLES), (req, res) => {
  const kl = db.prepare('SELECT * FROM kelompok_layanan WHERE id=?').get(req.params.id);
  if (!kl) return res.status(404).json({ error: 'Kelompok tidak ditemukan' });
  const b = req.body || {};
  db.prepare('UPDATE kelompok_layanan SET nama=COALESCE(?,nama), no_sk=?, tgl_sk=?, ketua=? WHERE id=?')
    .run(b.nama || null, b.no_sk !== undefined ? b.no_sk : kl.no_sk, b.tgl_sk !== undefined ? b.tgl_sk : kl.tgl_sk, b.ketua !== undefined ? b.ketua : kl.ketua, kl.id);
  res.json({ ok: true });
});
app.post('/api/kelompok-layanan/:id/anggota', requireAuth, requireMatrixOrFungsi('kelompok', 'ubah', ['OPERATOR_BIMKEMAS'], ...KELOMPOK_ROLES), (req, res) => {
  const kl = db.prepare('SELECT * FROM kelompok_layanan WHERE id=?').get(req.params.id);
  if (!kl) return res.status(404).json({ error: 'Kelompok tidak ditemukan' });
  const b = req.body || {};
  if (!b.unsur || !String(b.unsur).trim()) return res.status(400).json({ error: 'unsur wajib diisi (cth: Lurah, Babinsa, Babinkamtibmas, Tokoh Masyarakat)' });
  const info = db.prepare('INSERT INTO kelompok_anggota (kelompok_id,unsur,nama_anggota,peran,kontak) VALUES (?,?,?,?,?)')
    .run(sid(kl.id), b.unsur, b.nama_anggota || null, b.peran || null, b.kontak || null);
  res.json({ ok: true, id: info.lastInsertRowid });
});
app.post('/api/kelompok-layanan/:id/rapat', requireAuth, requireMatrixOrFungsi('kelompok', 'ubah', ['OPERATOR_BIMKEMAS'], ...KELOMPOK_ROLES), (req, res) => {
  const kl = db.prepare('SELECT * FROM kelompok_layanan WHERE id=?').get(req.params.id);
  if (!kl) return res.status(404).json({ error: 'Kelompok tidak ditemukan' });
  const b = req.body || {};
  if (!b.tanggal) return res.status(400).json({ error: 'tanggal rapat wajib diisi' });
  const info = db.prepare('INSERT INTO kelompok_rapat (kelompok_id,tanggal,agenda,hasil,created_by) VALUES (?,?,?,?,?)')
    .run(sid(kl.id), b.tanggal, b.agenda || null, b.hasil || null, sid(req.user.id));
  res.json({ ok: true, id: info.lastInsertRowid });
});
app.post('/api/kelompok-layanan/:id/info-klien', requireAuth, requireMatrixOrFungsi('kelompok', 'ubah', ['OPERATOR_BIMKEMAS'], ...KELOMPOK_ROLES), (req, res) => {
  const kl = db.prepare('SELECT * FROM kelompok_layanan WHERE id=?').get(req.params.id);
  if (!kl) return res.status(404).json({ error: 'Kelompok tidak ditemukan' });
  const b = req.body || {};
  const k = getKlienFor(req.user, b.klien_id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  if (!['KELURAHAN', 'KECAMATAN', 'KOTA'].includes(b.tingkat_info)) return res.status(400).json({ error: 'tingkat_info harus KELURAHAN, KECAMATAN, atau KOTA (info berjenjang)' });
  const info = db.prepare('INSERT INTO kelompok_info_klien (kelompok_id,klien_id,tingkat_info,keterangan,tgl_lapor,created_by) VALUES (?,?,?,?,?,?)')
    .run(sid(kl.id), sid(k.id), b.tingkat_info, b.keterangan || null, b.tgl_lapor || hariIniLocal(), sid(req.user.id));
  logAkt(k.id, req.user.id, 'Info keberadaan klien (Kelompok Layanan)', `Kelompok #${kl.id} — tingkat ${b.tingkat_info}: ${b.keterangan || ''}`);
  res.json({ ok: true, id: info.lastInsertRowid });
});

// ---------- Orientasi + Kartu Pembimbingan (Standar Bimbingan 2016 §3a/§3d) ----------
const ORIENTASI_HAK = ['Memperoleh pembimbingan', 'Konseling', 'Keterampilan', 'Perawatan', 'Hidup layak di masyarakat', 'Pekerjaan', 'Informasi terkait pembimbingan', 'Izin keluar negeri sesuai ketentuan', 'Kartu pembimbingan', 'Beribadah'];
const ORIENTASI_KEWAJIBAN = ['Melapor selama pembimbingan', 'Melaksanakan bimbingan dengan penuh tanggung jawab', 'Menaati peraturan dan program bimbingan', 'Melaporkan perubahan alamat', 'Melapor bila ada ancaman selama pembimbingan', 'Berkomunikasi dan berkoordinasi selama masa bimbingan dan masa percobaan'];
const ORIENTASI_LARANGAN = ['Tidak melakukan pelanggaran hukum lagi', 'Hidup tidak teratur dan menimbulkan keresahan di masyarakat', 'Malas bekerja', 'Tidak mengikuti/mematuhi program bimbingan yang ditetapkan PK', 'Pindah alamat/tempat tinggal tanpa melapor kepada PK/petugas Bapas'];
app.get('/api/orientasi/materi', requireAuth, (req, res) => {
  res.json({ hak: ORIENTASI_HAK, kewajiban: ORIENTASI_KEWAJIBAN, larangan: ORIENTASI_LARANGAN });
});
app.get('/api/klien/:id/orientasi', requireAuth, (req, res) => {
  const k = getKlienFor(req.user, req.params.id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  res.json(db.prepare('SELECT o.*, u.nama AS dicatat_nama FROM orientasi o LEFT JOIN users u ON u.id=o.created_by WHERE o.klien_id=? ORDER BY o.id DESC').all(k.id));
});
app.post('/api/klien/:id/orientasi', requireAuth, (req, res) => {
  const k = getKlienFor(req.user, req.params.id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  const b = req.body || {};
  const tahun = new Date().getFullYear();
  const jml = db.prepare('SELECT COUNT(*) c FROM orientasi WHERE no_kartu_pembimbingan LIKE ?').get(`KB-${tahun}-%`).c;
  const noKartu = b.no_kartu_pembimbingan || `KB-${tahun}-${String(jml + 1).padStart(3, '0')}`;
  const info = db.prepare(`INSERT INTO orientasi (klien_id,registrasi_id,tgl_orientasi,hak_dijelaskan,kewajiban_dijelaskan,larangan_dijelaskan,sanksi_dijelaskan,pernyataan_kesanggupan,saksi_penjamin,saksi_pk,dikukuhkan_kepala,no_kartu_pembimbingan,created_by)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(sid(k.id), sid(b.registrasi_id), b.tgl_orientasi || hariIniLocal(),
    toIntBool(b.hak_dijelaskan) ?? 0, toIntBool(b.kewajiban_dijelaskan) ?? 0, toIntBool(b.larangan_dijelaskan) ?? 0, toIntBool(b.sanksi_dijelaskan) ?? 0,
    toIntBool(b.pernyataan_kesanggupan) ?? 0, b.saksi_penjamin || null, b.saksi_pk || null, toIntBool(b.dikukuhkan_kepala) ?? 0, noKartu, sid(req.user.id));
  if (toIntBool(b.pernyataan_kesanggupan)) db.prepare('UPDATE klien SET pernyataan_kesanggupan=1, pernyataan_kesanggupan_tgl=? WHERE id=?').run(b.tgl_orientasi || hariIniLocal(), k.id);
  logAkt(k.id, req.user.id, 'Orientasi klien', `Hak/kewajiban/larangan/sanksi dijelaskan — kartu pembimbingan ${noKartu}`);
  res.json({ ok: true, id: info.lastInsertRowid, no_kartu_pembimbingan: noKartu });
});
app.put('/api/orientasi/:id', requireAuth, (req, res) => {
  const o = db.prepare('SELECT * FROM orientasi WHERE id=?').get(req.params.id);
  if (!o) return res.status(404).json({ error: 'Orientasi tidak ditemukan' });
  const k = getKlienFor(req.user, o.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  const b = req.body || {};
  const sets = [], vals = [];
  for (const f of ['hak_dijelaskan', 'kewajiban_dijelaskan', 'larangan_dijelaskan', 'sanksi_dijelaskan', 'pernyataan_kesanggupan', 'dikukuhkan_kepala']) {
    if (b[f] !== undefined) { sets.push(`${f}=?`); vals.push(toIntBool(b[f]) ?? 0); }
  }
  for (const f of ['tgl_orientasi', 'saksi_penjamin', 'saksi_pk', 'no_kartu_pembimbingan']) {
    if (b[f] !== undefined) { sets.push(`${f}=?`); vals.push(b[f] === '' ? null : b[f]); }
  }
  if (!sets.length) return res.status(400).json({ error: 'Tidak ada field yang diubah' });
  db.prepare(`UPDATE orientasi SET ${sets.join(', ')} WHERE id=?`).run(...vals, o.id);
  if (b.pernyataan_kesanggupan !== undefined && toIntBool(b.pernyataan_kesanggupan)) db.prepare('UPDATE klien SET pernyataan_kesanggupan=1 WHERE id=?').run(o.klien_id);
  logAkt(o.klien_id, req.user.id, 'Orientasi diperbarui', `Orientasi #${o.id} diperbarui`);
  res.json({ ok: true });
});

// ---------- After Care / Bimbingan Tambahan (Standar Bimbingan 2016 §3b) ----------
// Maks 6 bulan, dikuatkan SK Kepala Bapas, register bimbingan tambahan,
// PK sedapat mungkin yang menangani sejak awal.
app.get('/api/after-care', requireAuth, (req, res) => {
  const s = klienScope(req.user);
  let where = s.where, params = [...s.params];
  // v1.49 — status turunan tanggal akhir: lewat = Selesai.
  const statusTurunanSQL = `CASE WHEN ac.tgl_akhir IS NOT NULL AND ac.tgl_akhir < date('now','localtime') THEN 'Selesai' ELSE ac.status END`;
  if (req.query.status) { where += ` AND ${statusTurunanSQL} = ?`; params.push(req.query.status); }
  const rows = db.prepare(`SELECT ac.*, ${statusTurunanSQL} AS status_turunan, k.nama AS klien_nama, k.no_registrasi AS klien_no_registrasi, k.no_register_lama AS klien_no_register_lama, u.nama AS pk_nama
    FROM after_care ac JOIN klien k ON k.id=ac.klien_id LEFT JOIN users u ON u.id=ac.pk_id WHERE ${where} ORDER BY ac.id DESC`).all(...params);
  res.json(rows.map(r => ({ ...r, status: r.status_turunan })));
});
app.post('/api/klien/:id/after-care', requireAuth, (req, res) => { // v1.49 satu pintu
  return res.status(400).json({ error: 'After Care tidak diajukan manual di menu ini. Layanan hanya di-assign lewat wizard Registrasi (langkah Assign Layanan) — menu ini untuk melihat, memantau, dan mencatat pelaksanaan.' });
});
app.put('/api/after-care/:id', requireAuth, (req, res) => {
  const ac = db.prepare('SELECT * FROM after_care WHERE id=?').get(req.params.id);
  if (!ac) return res.status(404).json({ error: 'After Care tidak ditemukan' });
  const k = getKlienFor(req.user, ac.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  const b = req.body || {};
  if (b.tgl_akhir && b.tgl_akhir > tambahBulanKalender(ac.tgl_mulai, 6)) return res.status(400).json({ error: 'After Care maksimal 6 bulan dari tgl_mulai' });
  const tglAkhirBaru = b.tgl_akhir || ac.tgl_akhir;
  const statusTurunan = tglAkhirBaru && tglAkhirBaru < hariIniLocal() ? 'Selesai' : 'Aktif';
  if (b.status !== undefined && b.status !== statusTurunan) {
    return res.status(400).json({ error: 'Status After Care berubah otomatis dari tanggal akhirnya — ubah tanggal akhir/catatan pelaksanaan, bukan statusnya.' });
  }
  db.prepare('UPDATE after_care SET tgl_akhir=COALESCE(?,tgl_akhir), catatan_khusus=COALESCE(?,catatan_khusus) WHERE id=?')
    .run(b.tgl_akhir || null, b.catatan_khusus !== undefined ? b.catatan_khusus : ac.catatan_khusus, ac.id);
  logAkt(ac.klien_id, req.user.id, 'After Care diperbarui', `After Care #${ac.id} — status turunan ${statusTurunan}`);
  res.json({ ok: true, status: statusTurunan, status_turunan: statusTurunan });
});

// ---------- Rencana Program Pembimbingan + Kontrak Bimbingan ----------
// Program disusun PK -> dibahas/disetujui Sidang TPP -> dikukuhkan Kepala
// Bapas; perubahan program perlu persetujuan klien disaksikan penjamin /
// masyarakat (Standar Bimbingan 2016 §3c).
app.get('/api/klien/:id/rencana-program', requireAuth, (req, res) => {
  const k = getKlienFor(req.user, req.params.id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  res.json(db.prepare('SELECT rp.*, s.no_sidang FROM rencana_program rp LEFT JOIN sidang_tpp s ON s.id=rp.sidang_tpp_id WHERE rp.klien_id=? ORDER BY rp.id DESC').all(k.id));
});
app.post('/api/klien/:id/rencana-program', requireAuth, (req, res) => {
  const k = getKlienFor(req.user, req.params.id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  const b = req.body || {};
  if (!b.isi_program || !String(b.isi_program).trim()) return res.status(400).json({ error: 'isi_program wajib diisi' });
  const info = db.prepare('INSERT INTO rencana_program (klien_id,kedudukan_id,isi_program,sidang_tpp_id,created_by) VALUES (?,?,?,?,?)')
    .run(sid(k.id), sid(b.kedudukan_id), b.isi_program, sid(b.sidang_tpp_id), sid(req.user.id));
  logAkt(k.id, req.user.id, 'Rencana Program Pembimbingan disusun', `Rencana #${info.lastInsertRowid}`);
  res.json({ ok: true, id: info.lastInsertRowid });
});
app.put('/api/rencana-program/:id', requireAuth, (req, res) => {
  const rp = db.prepare('SELECT * FROM rencana_program WHERE id=?').get(req.params.id);
  if (!rp) return res.status(404).json({ error: 'Rencana program tidak ditemukan' });
  const k = getKlienFor(req.user, rp.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  const b = req.body || {};
  const URUTAN = ['DISUSUN', 'DIAJUKAN_TPP', 'DISETUJUI_TPP', 'DIKUKUHKAN'];
  if (b.status) {
    if (!URUTAN.includes(b.status)) return res.status(400).json({ error: 'status tidak dikenal' });
    if (URUTAN.indexOf(b.status) !== URUTAN.indexOf(rp.status) + 1) return res.status(400).json({ error: `Status berikutnya setelah ${rp.status} adalah ${URUTAN[URUTAN.indexOf(rp.status) + 1] || '—'}` });
    if (b.status === 'DISETUJUI_TPP' && !rp.sidang_tpp_id && !b.sidang_tpp_id) return res.status(400).json({ error: 'Persetujuan Sidang TPP wajib dicatat (sidang_tpp_id)' });
    if (b.status === 'DIKUKUHKAN' && !['KEPALA', 'KASI'].includes(req.user.peran)) return res.status(403).json({ error: 'Pengukuhan program dicatat Kepala Bapas / Kasi' });
  }
  const sets = [], vals = [];
  if (b.status) { sets.push('status=?'); vals.push(b.status); }
  if (b.sidang_tpp_id !== undefined) { sets.push('sidang_tpp_id=?'); vals.push(b.sidang_tpp_id); }
  if (b.isi_program !== undefined) { sets.push('isi_program=?'); vals.push(b.isi_program); }
  if (b.status === 'DIKUKUHKAN') { sets.push('tgl_pengukuhan=?'); vals.push(hariIniLocal()); }
  if (!sets.length) return res.status(400).json({ error: 'Tidak ada field yang diubah' });
  db.prepare(`UPDATE rencana_program SET ${sets.join(', ')} WHERE id=?`).run(...vals, rp.id);
  logAkt(rp.klien_id, req.user.id, 'Rencana Program diperbarui', `Rencana #${rp.id}${b.status ? ' → ' + b.status : ''}`);
  res.json({ ok: true });
});
app.get('/api/klien/:id/kontrak-bimbingan', requireAuth, (req, res) => {
  const k = getKlienFor(req.user, req.params.id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  res.json(db.prepare('SELECT * FROM kontrak_bimbingan WHERE klien_id=? ORDER BY id DESC').all(k.id));
});
app.post('/api/klien/:id/kontrak-bimbingan', requireAuth, (req, res) => {
  const k = getKlienFor(req.user, req.params.id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  const b = req.body || {};
  if (b.rencana_program_id) {
    const rp = db.prepare('SELECT * FROM rencana_program WHERE id=?').get(b.rencana_program_id);
    if (!rp) return res.status(404).json({ error: 'Rencana program tidak ditemukan' });
    if (rp.klien_id !== Number(k.id)) return res.status(400).json({ error: 'Rencana program bukan milik klien ini' });
  }
  const aktif = db.prepare("SELECT id FROM kontrak_bimbingan WHERE klien_id=? AND status='Aktif' LIMIT 1").get(k.id);
  if (aktif) return res.status(400).json({ error: 'Masih ada Kontrak Bimbingan aktif (id ' + aktif.id + ') — akhiri dulu bila membuat kontrak baru' });
  const info = db.prepare('INSERT INTO kontrak_bimbingan (klien_id,rencana_program_id,tgl_kontrak,isi,persetujuan_klien,saksi_penjamin,saksi_masyarakat,created_by) VALUES (?,?,?,?,?,?,?,?)')
    .run(sid(k.id), sid(b.rencana_program_id), b.tgl_kontrak || hariIniLocal(), b.isi || null, toIntBool(b.persetujuan_klien) ?? 0, b.saksi_penjamin || null, b.saksi_masyarakat || null, sid(req.user.id));
  logAkt(k.id, req.user.id, 'Kontrak Bimbingan dibuat', `Kontrak #${info.lastInsertRowid}${b.persetujuan_klien ? ' — disetujui klien' : ''}`);
  res.json({ ok: true, id: info.lastInsertRowid });
});

// ---------- Hasil Diversi terstruktur (PAS-05 Bab III.A) ----------
// Gagal -> tugas otomatis ke PK: laporan untuk penyidik/jaksa/hakim.
app.put('/api/litmas/:id/hasil-diversi', requireAuth, (req, res) => {
  const l = db.prepare('SELECT * FROM litmas WHERE id=?').get(req.params.id);
  if (!l) return res.status(404).json({ error: 'Litmas tidak ditemukan' });
  if (l.arsip_pada && req.user.peran !== 'ADMIN_TU') return res.status(404).json({ error: 'Litmas tidak ditemukan' });
  const k = getKlienUntukRegistrasi(req.user, l.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  // v1.47 — hasil diversi dicatat PK penulis/pendamping atau Registrasi/Admin.
  if (!bolehCatatPelaksanaanLitmas(req.user, l) && String(k.pk_id ?? '') !== String(req.user.id)) {
    return res.status(403).json({ error: 'Hasil diversi hanya dicatat PK penulis/pendamping atau Bagian Registrasi' });
  }
  const hasil = req.body.hasil_diversi;
  if (!['Berhasil', 'Perlu Pendampingan Tambahan', 'Gagal'].includes(hasil)) return res.status(400).json({ error: 'hasil_diversi harus Berhasil, Perlu Pendampingan Tambahan, atau Gagal' });
  db.prepare('UPDATE litmas SET hasil_diversi=? WHERE id=?').run(hasil, l.id);
  db.prepare('UPDATE klien SET hasil_diversi=? WHERE id=?').run(hasil, l.klien_id);
  let tugasId = null;
  if (hasil === 'Gagal' && k.pk_id) {
    const info = db.prepare("INSERT INTO tugas_pk (pk_id,klien_id,litmas_id,jenis_tugas,deskripsi,deadline,status,dibuat_oleh) VALUES (?,?,?,?,?,?,'BARU',?)")
      .run(sid(k.pk_id), sid(k.id), sid(l.id), 'Laporan Diversi Gagal ke APH', 'Diversi dinyatakan Gagal — buat laporan untuk penyidik/jaksa/hakim.', tambahHariKerja(hariIniLocal(), 7), sid(req.user.id));
    tugasId = info.lastInsertRowid;
  }
  logAkt(l.klien_id, req.user.id, 'Hasil diversi dicatat', `Litmas #${l.id}: ${hasil}${tugasId ? ' — tugas laporan ke APH dibuat untuk PK' : ''}`);
  res.json({ ok: true, tugas_id: tugasId });
});

// ---------- v1.47 — error-handler global ----------
// Error tak tertangani (termasuk upload dokumen/impor) dijawab pesan
// umum Bahasa Indonesia; stack/path/detail internal hanya log server.
app.use((err, req, res, next) => {
  console.error('Error tak tertangani:', req.method, req.path, err && err.stack ? err.stack : err);
  if (res.headersSent) return next(err);
  const status = err && Number(err.status || err.statusCode);
  if (status >= 400 && status < 500) {
    return res.status(status).json({ error: 'Permintaan tidak bisa diproses — periksa isian/file lalu coba lagi' });
  }
  return res.status(500).json({ error: 'Terjadi kesalahan. Coba lagi atau hubungi Admin TU.' });
});

// ---------- Fallback & start ----------
app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
// v1.38 butir 1 — baris perbaikan tahap-akhir ambigu (idempotent).
seedPerbaikanTahapAkhirV138();
app.listen(PORT, () => {
  console.log(`MONALISA berjalan di http://localhost:${PORT} — login awal: admin / admin123 (wajib ganti password)`);
  // Khusus uji otomatis (NODE_ENV=test): jalankan sapu deadline sekali
  // saat start supaya dedupe sapu bisa diuji tanpa menunggu pukul 07:00.
  if (process.env.NODE_ENV === 'test' && process.env.FONNTE_SAPU_SEKARANG === '1') {
    sapuPengingatDeadline(hariIniLocal()).catch(e => console.log('v1.30 sapu uji dilewati:', e.message));
  }
});
