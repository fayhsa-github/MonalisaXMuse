// MONALISA v1.2 — Bapas Kelas I Jakarta Barat
// Node.js + Express + SQLite (node:sqlite bawaan Node 22+, tanpa build step).
// UU 22/2022 Pemasyarakatan | UU 11/2012 SPPA | KUHP UU 1/2023 | KUHAP UU 20/2025
require('dotenv').config();
const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const { DatabaseSync } = require('node:sqlite');
const multer = require('multer');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const app = express();
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: process.env.SESSION_SECRET || 'monalisa-dev-secret-ganti-di-env',
  resave: false, saveUninitialized: false,
  cookie: { httpOnly: true, maxAge: 12 * 60 * 60 * 1000 }
}));
app.use(express.static(path.join(__dirname, 'public')));

// ---------- Database ----------
fs.mkdirSync(path.join(__dirname, 'data'), { recursive: true });
fs.mkdirSync(path.join(__dirname, 'uploads'), { recursive: true });
const db = new DatabaseSync(path.join(__dirname, 'data', 'monalisa.db'));
db.exec('PRAGMA foreign_keys = ON');
db.exec(fs.readFileSync(path.join(__dirname, 'db', 'schema.sql'), 'utf8'));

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

function seedUsers() {
  const count = db.prepare('SELECT COUNT(*) c FROM users').get().c;
  if (count > 0) return;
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
function pub(u) { return u ? { id: u.id, username: u.username, nama: u.nama, peran: u.peran, peran_label: PERAN_LABEL[u.peran], seksi: u.seksi, must_change_password: !!u.must_change_password } : null; }
function logAkt(klienId, userId, aksi, detail) {
  db.prepare('INSERT INTO aktivitas (klien_id,user_id,aksi,detail) VALUES (?,?,?,?)').run(klienId || null, userId || null, aksi, detail || '');
}
function requireAuth(req, res, next) {
  if (!req.session.userId) return res.status(401).json({ error: 'Belum login' });
  const u = db.prepare('SELECT * FROM users WHERE id=? AND aktif=1').get(req.session.userId);
  if (!u) return res.status(401).json({ error: 'Sesi tidak valid' });
  req.user = u; next();
}
function requireRoles(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.peran)) return res.status(403).json({ error: 'Peran Anda tidak berhak melakukan ini' });
    next();
  };
}
// PK hanya boleh akses klien yang pk_id-nya dia; Kasi/Kasubsi hanya seksi yang sama (BKD=Dewasa, BKA=Anak); Kepala & Admin TU semua.
function klienScope(user) {
  if (user.peran === 'PK') return { where: 'k.pk_id = ?', params: [user.id] };
  if (user.peran === 'KASI' || user.peran.startsWith('KASUBSI')) {
    const kat = user.seksi === 'BKA' ? 'Anak' : 'Dewasa';
    return { where: 'k.kategori = ?', params: [kat] };
  }
  return { where: '1=1', params: [] };
}
function getKlienFor(user, id) {
  const k = db.prepare('SELECT * FROM klien WHERE id=?').get(id);
  if (!k) return null;
  const s = klienScope(user);
  if (user.peran === 'PK' && k.pk_id !== user.id) return 'forbidden';
  if ((user.peran === 'KASI' || user.peran.startsWith('KASUBSI')) && k.kategori !== (user.seksi === 'BKA' ? 'Anak' : 'Dewasa')) return 'forbidden';
  return k;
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
  const { username, password } = req.body || {};
  const u = db.prepare('SELECT * FROM users WHERE username=?').get(username);
  if (!u || !u.aktif || !bcrypt.compareSync(password || '', u.password_hash))
    return res.status(401).json({ error: 'Username atau password salah, atau akun nonaktif' });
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

// ---------- Dashboard ----------
app.get('/api/dashboard', requireAuth, (req, res) => {
  const s = klienScope(req.user);
  const q = (sql, p = []) => db.prepare(sql).get(...p);
  const totalKlien = q(`SELECT COUNT(*) c FROM klien k WHERE ${s.where}`, s.params).c;
  const litmasJalan = q(`SELECT COUNT(*) c FROM litmas l JOIN klien k ON k.id=l.klien_id WHERE l.status IN ('Masuk','Diproses') AND ${s.where}`, s.params).c;
  const litmasDeadline = db.prepare(`SELECT l.*, k.nama AS klien_nama FROM litmas l JOIN klien k ON k.id=l.klien_id WHERE l.status IN ('Masuk','Diproses') AND l.deadline <= date('now','+7 days') AND ${s.where} ORDER BY l.deadline LIMIT 10`).all(...s.params);
  const jadwalHariIni = db.prepare(`SELECT j.*, k.nama AS klien_nama FROM jadwal j JOIN klien k ON k.id=j.klien_id WHERE j.tanggal = date('now','localtime') AND j.status='Terjadwal' AND ${s.where} ORDER BY j.tanggal`).all(...s.params);
  const akhirBimbingan = db.prepare(`SELECT * FROM klien k WHERE k.tgl_akhir <= date('now','+30 days') AND k.status='Pembimbingan' AND ${s.where} ORDER BY k.tgl_akhir LIMIT 10`).all(...s.params);
  res.json({ totalKlien, litmasJalan, litmasDeadline, jadwalHariIni, akhirBimbingan });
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
  mitra: { table: 'mitra', cols: ['nama', 'jenis', 'alamat', 'kecamatan_id'] },
};
app.get('/api/ref/:type', requireAuth, (req, res) => {
  const r = REF_TABLES[req.params.type];
  if (!r) return res.status(404).json({ error: 'Referensi tidak dikenal' });
  const rows = db.prepare(`SELECT * FROM ${r.table} ORDER BY id`).all();
  res.json(rows);
});
app.post('/api/ref/:type', requireAuth, requireRoles('KEPALA', 'ADMIN_TU', 'KASUBSI_REGISTRASI'), (req, res) => {
  const r = REF_TABLES[req.params.type];
  if (!r) return res.status(404).json({ error: 'Referensi tidak dikenal' });
  const vals = r.cols.map(c => req.body[c] ?? null);
  if (!vals[0]) return res.status(400).json({ error: 'Nama/kode wajib diisi' });
  const info = db.prepare(`INSERT INTO ${r.table} (${r.cols.join(',')}) VALUES (${r.cols.map(() => '?').join(',')})`).run(...vals);
  res.json({ ok: true, id: info.lastInsertRowid });
});
app.delete('/api/ref/:type/:id', requireAuth, requireRoles('KEPALA', 'ADMIN_TU'), (req, res) => {
  const r = REF_TABLES[req.params.type];
  if (!r) return res.status(404).json({ error: 'Referensi tidak dikenal' });
  try { db.prepare(`DELETE FROM ${r.table} WHERE id=?`).run(req.params.id); res.json({ ok: true }); }
  catch (e) { res.status(400).json({ error: 'Tidak bisa dihapus: masih dipakai data lain' }); }
});

// ---------- Manajemen User ----------
app.get('/api/users', requireAuth, requireRoles('KEPALA', 'ADMIN_TU'), (req, res) => {
  res.json(db.prepare('SELECT id,username,nama,peran,seksi,aktif,must_change_password,created_at FROM users ORDER BY id').all().map(u => ({ ...u, peran_label: PERAN_LABEL[u.peran] })));
});
app.post('/api/users', requireAuth, requireRoles('KEPALA', 'ADMIN_TU'), (req, res) => {
  const { username, password, nama, peran, seksi } = req.body || {};
  if (!username || !password || !nama || !peran) return res.status(400).json({ error: 'Username, password, nama, dan peran wajib diisi' });
  try {
    const info = db.prepare('INSERT INTO users (username,password_hash,nama,peran,seksi,must_change_password) VALUES (?,?,?,?,?,1)').run(username, bcrypt.hashSync(password, 10), nama, peran, seksi || 'UMUM');
    res.json({ ok: true, id: info.lastInsertRowid });
  } catch (e) { res.status(400).json({ error: 'Username sudah dipakai' }); }
});
app.put('/api/users/:id', requireAuth, requireRoles('KEPALA', 'ADMIN_TU'), (req, res) => {
  const { nama, peran, seksi, aktif } = req.body || {};
  db.prepare('UPDATE users SET nama=?, peran=?, seksi=?, aktif=? WHERE id=?').run(nama, peran, seksi, aktif ? 1 : 0, req.params.id);
  res.json({ ok: true });
});
app.post('/api/users/:id/reset-password', requireAuth, requireRoles('KEPALA', 'ADMIN_TU'), (req, res) => {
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
  if (q) { where += ' AND (k.nama LIKE ? OR k.no_registrasi LIKE ?)'; params.push(`%${q}%`, `%${q}%`); }
  if (req.query.status) { where += ' AND k.status = ?'; params.push(req.query.status); }
  if (req.query.program) { where += ' AND k.jenis_program = ?'; params.push(req.query.program); }
  if (req.query.kategori) { where += ' AND k.kategori = ?'; params.push(req.query.kategori); }
  const sql = `SELECT k.*, u.nama AS pk_nama, tp.nama AS tindak_nama FROM klien k LEFT JOIN users u ON u.id=k.pk_id LEFT JOIN tindak_pidana tp ON tp.id=k.tindak_pidana_id WHERE ${where} ORDER BY k.id DESC`;
  if (req.query.page == null && req.query.limit == null) return res.json(db.prepare(sql).all(...params));
  const { page, limit, offset } = pageParams(req);
  const total = db.prepare(`SELECT COUNT(*) c FROM klien k WHERE ${where}`).get(...params).c;
  const rows = db.prepare(sql + ' LIMIT ? OFFSET ?').all(...params, limit, offset);
  res.json({ rows, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) });
});
app.post('/api/klien', requireAuth, requireRoles('KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'ADMIN_TU'), (req, res) => {
  const b = req.body || {};
  const err = validasiKUHAP_Baru(b);
  if (err) return res.status(400).json({ error: err });
  if (!b.nama || !b.jenis_program || !b.kategori) return res.status(400).json({ error: 'Nama, kategori (Dewasa/Anak), dan jenis program wajib diisi' });
  const noReg = b.no_registrasi || ('REG-' + new Date().getFullYear() + '-' + String(Date.now()).slice(-6));
  b.no_registrasi = noReg;
  if (!b.status) b.status = 'Registrasi';
  const cols = ['no_registrasi','nama','nik','tgl_lahir','jenis_kelamin','kategori','alamat','provinsi_id','kota_id','kecamatan_id','kelurahan_id','no_hp','penjamin_nama','penjamin_hubungan','penjamin_hp','tindak_pidana_id','pasal','jenis_program','asal','tgl_mulai','tgl_akhir','masa_pengawasan_bulan','pk_id','status','asesmen_risiko','catatan'];
  try {
    const info = db.prepare(`INSERT INTO klien (${cols.join(',')},created_by) VALUES (${cols.map(() => '?').join(',')},?)`)
      .run(...cols.map(c => b[c] ?? null), req.user.id);
    const id = info.lastInsertRowid;
    logAkt(id, req.user.id, 'Registrasi klien', `${b.nama} didaftarkan (${b.jenis_program})`);
    if (b.total_jam_kerja_sosial) {
      db.prepare('INSERT INTO kerja_sosial (klien_id,mitra_id,total_jam,tgl_mulai) VALUES (?,?,?,?)').run(id, b.mitra_id || null, Number(b.total_jam_kerja_sosial), b.tgl_mulai || null);
    }
    res.json({ ok: true, id });
  } catch (e) { res.status(400).json({ error: 'Gagal menyimpan: ' + e.message }); }
});
app.get('/api/klien/:id', requireAuth, (req, res) => {
  const k = getKlienFor(req.user, req.params.id);
  if (!k) return res.status(404).json({ error: 'Klien tidak ditemukan' });
  if (k === 'forbidden') return res.status(403).json({ error: 'Klien ini bukan caseload Anda / bukan seksi Anda' });
  const id = k.id;
  res.json({
    ...k,
    litmas: db.prepare('SELECT * FROM litmas WHERE klien_id=? ORDER BY id DESC').all(id),
    jadwal: db.prepare('SELECT * FROM jadwal WHERE klien_id=? ORDER BY tanggal').all(id),
    pelanggaran: db.prepare('SELECT * FROM pelanggaran WHERE klien_id=? ORDER BY tanggal DESC').all(id),
    kerja_sosial: db.prepare('SELECT ks.*, m.nama AS mitra_nama FROM kerja_sosial ks LEFT JOIN mitra m ON m.id=ks.mitra_id WHERE klien_id=? ORDER BY id DESC').all(id),
    program_kerja: db.prepare('SELECT pk.*, m.nama AS mitra_nama FROM program_kerja pk LEFT JOIN mitra m ON m.id=pk.mitra_id WHERE klien_id=? ORDER BY id DESC').all(id),
    dokumen: db.prepare('SELECT d.*, u.nama AS uploaded_nama FROM dokumen d LEFT JOIN users u ON u.id=d.uploaded_by WHERE klien_id=? ORDER BY id DESC').all(id),
    aktivitas: db.prepare('SELECT a.*, u.nama AS user_nama FROM aktivitas a LEFT JOIN users u ON u.id=a.user_id WHERE klien_id=? ORDER BY id DESC LIMIT 100').all(id),
  });
});
app.put('/api/klien/:id/status', requireAuth, (req, res) => {
  const k = getKlienFor(req.user, req.params.id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak' });
  db.prepare("UPDATE klien SET status=?, updated_at=datetime('now','localtime') WHERE id=?").run(req.body.status, k.id);
  logAkt(k.id, req.user.id, 'Ubah status', `Status menjadi ${req.body.status}`);
  res.json({ ok: true });
});

// ---------- Litmas ----------
app.get('/api/litmas', requireAuth, (req, res) => {
  const s = klienScope(req.user);
  // PK: Litmas yang pk_id-nya dia ATAU kliennya caseload dia; Kasi/Kasubsi: seksi kategorinya.
  let where, params;
  if (req.user.peran === 'PK') {
    where = '(l.pk_id = ? OR k.pk_id = ?)';
    params = [req.user.id, req.user.id];
  } else {
    where = s.where; params = [...s.params];
  }
  const { status, pk_id, q } = req.query;
  if (status) { where += ' AND l.status = ?'; params.push(status); }
  if (pk_id) { where += ' AND l.pk_id = ?'; params.push(pk_id); }
  if (req.query.program) { where += ' AND k.jenis_program = ?'; params.push(req.query.program); }
  if (req.query.kategori) { where += ' AND k.kategori = ?'; params.push(req.query.kategori); }
  if (q) { where += ' AND (k.nama LIKE ? OR k.no_registrasi LIKE ? OR l.no_permintaan LIKE ?)'; params.push(`%${q}%`, `%${q}%`, `%${q}%`); }
  const sql = `SELECT l.*, k.nama AS klien_nama, k.no_registrasi AS klien_no_registrasi, u.nama AS pk_nama
    FROM litmas l JOIN klien k ON k.id=l.klien_id LEFT JOIN users u ON u.id=l.pk_id
    WHERE ${where} ORDER BY l.id DESC`;
  if (req.query.page == null && req.query.limit == null) return res.json(db.prepare(sql).all(...params));
  const { page, limit, offset } = pageParams(req);
  const total = db.prepare(`SELECT COUNT(*) c FROM litmas l JOIN klien k ON k.id=l.klien_id WHERE ${where}`).get(...params).c;
  const rows = db.prepare(sql + ' LIMIT ? OFFSET ?').all(...params, limit, offset);
  res.json({ rows, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) });
});
app.get('/api/litmas/:id', requireAuth, (req, res) => {
  const l = db.prepare(`SELECT l.*, k.nama AS klien_nama, k.no_registrasi AS klien_no_registrasi, u.nama AS pk_nama
    FROM litmas l JOIN klien k ON k.id=l.klien_id LEFT JOIN users u ON u.id=l.pk_id WHERE l.id=?`).get(req.params.id);
  if (!l) return res.status(404).json({ error: 'Litmas tidak ditemukan' });
  const k = getKlienFor(req.user, l.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak' });
  if (req.user.peran === 'PK' && l.pk_id !== req.user.id && k.pk_id !== req.user.id) return res.status(403).json({ error: 'Tidak berhak' });
  res.json(l);
});
app.post('/api/litmas', requireAuth, (req, res) => {
  const b = req.body || {};
  const k = getKlienFor(req.user, b.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  const info = db.prepare('INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,deadline,pk_id,jalur_kuhap,pasal54,status,rekomendasi) VALUES (?,?,?,?,?,?,?,?,?,?)')
    .run(b.klien_id, b.no_permintaan || null, b.pemohon || null, b.tgl_permintaan || null, b.deadline || null, b.pk_id || req.user.id, b.jalur_kuhap || null, b.pasal54 || null, b.status || 'Masuk', b.rekomendasi || null);
  logAkt(b.klien_id, req.user.id, 'Litmas dibuat', `Permintaan ${b.no_permintaan || ''} (${b.pemohon || ''})`);
  res.json({ ok: true, id: info.lastInsertRowid });
});
app.put('/api/litmas/:id', requireAuth, (req, res) => {
  const l = db.prepare('SELECT * FROM litmas WHERE id=?').get(req.params.id);
  if (!l) return res.status(404).json({ error: 'Litmas tidak ditemukan' });
  const k = getKlienFor(req.user, l.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak' });
  const status = req.body.status || l.status;
  const rekomendasi = req.body.rekomendasi ?? l.rekomendasi;
  const pk_id = req.body.pk_id ?? l.pk_id;
  const deadline = req.body.deadline ?? l.deadline;
  db.prepare('UPDATE litmas SET status=?, rekomendasi=?, pk_id=?, deadline=? WHERE id=?').run(status, rekomendasi, pk_id, deadline, l.id);
  logAkt(l.klien_id, req.user.id, 'Litmas diperbarui', `Status Litmas menjadi ${status}` + (req.body.pk_id ? `, PK ditugaskan ke user ${req.body.pk_id}` : '') + (req.body.deadline ? `, deadline ${req.body.deadline}` : ''));
  res.json({ ok: true });
});

// ---------- Sidang TPP (v1.2) ----------
app.get('/api/sidang', requireAuth, (req, res) => {
  let where = '1=1', params = [];
  if (req.query.status) { where += ' AND s.status = ?'; params.push(req.query.status); }
  if (req.query.q) { where += ' AND (s.no_sidang LIKE ? OR s.ketua LIKE ? OR s.tempat LIKE ?)'; params.push(`%${req.query.q}%`, `%${req.query.q}%`, `%${req.query.q}%`); }
  const sql = `SELECT s.*, COUNT(sk.id) AS jumlah_peserta FROM sidang_tpp s LEFT JOIN sidang_klien sk ON sk.sidang_id=s.id WHERE ${where} GROUP BY s.id ORDER BY s.tanggal DESC, s.id DESC`;
  if (req.query.page == null && req.query.limit == null) return res.json(db.prepare(sql).all(...params));
  const { page, limit, offset } = pageParams(req);
  const total = db.prepare(`SELECT COUNT(*) c FROM sidang_tpp s WHERE ${where}`).get(...params).c;
  const rows = db.prepare(sql + ' LIMIT ? OFFSET ?').all(...params, limit, offset);
  res.json({ rows, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) });
});
app.post('/api/sidang', requireAuth, requireRoles('KEPALA', 'KASI', 'KASUBSI_BIMKEMAS', 'ADMIN_TU'), (req, res) => {
  const b = req.body || {};
  if (!b.tanggal) return res.status(400).json({ error: 'Tanggal sidang wajib diisi' });
  const no = b.no_sidang || ('TPP-' + String(b.tanggal).replace(/-/g, '') + '-' + String(Date.now()).slice(-4));
  const info = db.prepare('INSERT INTO sidang_tpp (no_sidang,tanggal,tempat,ketua,peserta,status,created_by) VALUES (?,?,?,?,?,?,?)')
    .run(no, b.tanggal, b.tempat || null, b.ketua || null, b.peserta || null, 'Terjadwal', req.user.id);
  res.json({ ok: true, id: info.lastInsertRowid });
});
app.get('/api/sidang/:id', requireAuth, (req, res) => {
  const s = db.prepare('SELECT * FROM sidang_tpp WHERE id=?').get(req.params.id);
  if (!s) return res.status(404).json({ error: 'Sidang tidak ditemukan' });
  const items = db.prepare(`SELECT sk.*, k.nama AS klien_nama, k.no_registrasi AS klien_no_registrasi, l.no_permintaan AS litmas_no
    FROM sidang_klien sk JOIN klien k ON k.id=sk.klien_id LEFT JOIN litmas l ON l.id=sk.litmas_id
    WHERE sk.sidang_id=? ORDER BY sk.id`).all(s.id);
  res.json({ ...s, items });
});
app.put('/api/sidang/:id', requireAuth, (req, res) => {
  const s = db.prepare('SELECT * FROM sidang_tpp WHERE id=?').get(req.params.id);
  if (!s) return res.status(404).json({ error: 'Sidang tidak ditemukan' });
  db.prepare('UPDATE sidang_tpp SET status=?, berita_acara=?, tanggal=?, tempat=?, ketua=?, peserta=? WHERE id=?')
    .run(req.body.status || s.status, req.body.berita_acara ?? s.berita_acara, req.body.tanggal || s.tanggal, req.body.tempat ?? s.tempat, req.body.ketua ?? s.ketua, req.body.peserta ?? s.peserta, s.id);
  res.json({ ok: true });
});
// Satu Litmas hanya boleh diajukan sekali ke sidang yang masih aktif (Terjadwal/Berlangsung).
app.post('/api/sidang/:id/klien', requireAuth, (req, res) => {
  const s = db.prepare('SELECT * FROM sidang_tpp WHERE id=?').get(req.params.id);
  if (!s) return res.status(404).json({ error: 'Sidang tidak ditemukan' });
  const b = req.body || {};
  if (!b.litmas_id) return res.status(400).json({ error: 'litmas_id wajib diisi' });
  const l = db.prepare('SELECT * FROM litmas WHERE id=?').get(b.litmas_id);
  if (!l) return res.status(404).json({ error: 'Litmas tidak ditemukan' });
  if (l.status !== 'Selesai') return res.status(400).json({ error: 'Hanya Litmas berstatus Selesai yang bisa diajukan ke Sidang TPP' });
  const aktif = db.prepare(`SELECT sk.id FROM sidang_klien sk JOIN sidang_tpp st ON st.id=sk.sidang_id WHERE sk.litmas_id=? AND st.status IN ('Terjadwal','Berlangsung')`).get(l.id);
  if (aktif) return res.status(400).json({ error: 'Litmas ini sudah diajukan ke sidang aktif (Terjadwal/Berlangsung)' });
  const k = getKlienFor(req.user, l.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  const info = db.prepare('INSERT INTO sidang_klien (sidang_id,litmas_id,klien_id) VALUES (?,?,?)').run(s.id, l.id, l.klien_id);
  db.prepare("UPDATE klien SET status='Sidang TPP', updated_at=datetime('now','localtime') WHERE id=?").run(l.klien_id);
  logAkt(l.klien_id, req.user.id, 'Diajukan ke Sidang TPP', `Litmas ${l.no_permintaan || l.id} diajukan ke sidang ${s.no_sidang || s.id} (${s.tanggal}); status klien menjadi Sidang TPP`);
  res.json({ ok: true, id: info.lastInsertRowid });
});
app.put('/api/sidang-klien/:id', requireAuth, (req, res) => {
  const sk = db.prepare('SELECT * FROM sidang_klien WHERE id=?').get(req.params.id);
  if (!sk) return res.status(404).json({ error: 'Peserta sidang tidak ditemukan' });
  const keputusan = req.body.keputusan;
  if (!keputusan) return res.status(400).json({ error: 'keputusan wajib diisi' });
  if (!['Diajukan', 'Disetujui', 'Ditolak', 'Ditunda', 'Perlu Perbaikan'].includes(keputusan)) return res.status(400).json({ error: 'keputusan tidak dikenal' });
  const tindakLanjut = req.body.tindak_lanjut ?? sk.tindak_lanjut;
  db.prepare('UPDATE sidang_klien SET keputusan=?, catatan_keputusan=?, tindak_lanjut=? WHERE id=?')
    .run(keputusan, req.body.catatan_keputusan ?? sk.catatan_keputusan, tindakLanjut, sk.id);
  // Keputusan adalah keputusan manusia; sistem hanya mencatat. Pengecualian alur:
  // Disetujui + tindak lanjut 'Program Aktif' -> status klien menjadi 'Program Aktif'.
  if (keputusan === 'Disetujui' && tindakLanjut === 'Program Aktif') {
    db.prepare("UPDATE klien SET status='Program Aktif', updated_at=datetime('now','localtime') WHERE id=?").run(sk.klien_id);
    logAkt(sk.klien_id, req.user.id, 'Sidang TPP: Disetujui', 'Tindak lanjut Program Aktif — status klien menjadi Program Aktif');
  } else {
    logAkt(sk.klien_id, req.user.id, 'Keputusan Sidang TPP', `Keputusan: ${keputusan}` + (tindakLanjut ? `, tindak lanjut: ${tindakLanjut}` : ''));
  }
  res.json({ ok: true });
});

// ---------- Asesmen Kerja / Bimbingan Kerja (v1.2) ----------
app.get('/api/asesmen-kerja', requireAuth, (req, res) => {
  const s = klienScope(req.user);
  let where = s.where, params = [...s.params];
  if (req.query.klien_id) { where += ' AND a.klien_id = ?'; params.push(req.query.klien_id); }
  res.json(db.prepare(`SELECT a.*, k.nama AS klien_nama FROM asesmen_kerja a JOIN klien k ON k.id=a.klien_id WHERE ${where} ORDER BY a.tanggal DESC, a.id DESC`).all(...params));
});
app.post('/api/asesmen-kerja', requireAuth, requireRoles('KASUBSI_BIMKER', 'PK', 'KEPALA', 'ADMIN_TU', 'KASI'), (req, res) => {
  const b = req.body || {};
  if (!b.klien_id || !b.tanggal) return res.status(400).json({ error: 'klien_id dan tanggal wajib diisi' });
  if (b.tingkat_kemandirian && !['Belum Mandiri', 'Cukup Mandiri', 'Mandiri'].includes(b.tingkat_kemandirian)) return res.status(400).json({ error: 'tingkat_kemandirian tidak dikenal' });
  const k = getKlienFor(req.user, b.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  const info = db.prepare('INSERT INTO asesmen_kerja (klien_id,tanggal,tingkat_kemandirian,keterampilan,minat,catatan,created_by) VALUES (?,?,?,?,?,?,?)')
    .run(b.klien_id, b.tanggal, b.tingkat_kemandirian || null, b.keterampilan || null, b.minat || null, b.catatan || null, req.user.id);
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
    .run(b.klien_id, b.mitra_id || null, b.posisi, b.jenis || 'Kerja', b.tgl_mulai || null, b.tgl_selesai || null, 'Aktif', b.catatan || null, req.user.id);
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
    .run(pn.id, b.tanggal, b.catatan || null, b.status || null, req.user.id);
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
  const s = klienScope(req.user);
  let where = s.where, params = [...s.params];
  if (req.query.dari) { where += ' AND j.tanggal >= ?'; params.push(req.query.dari); }
  if (req.query.sampai) { where += ' AND j.tanggal <= ?'; params.push(req.query.sampai); }
  if (req.query.pk_id) { where += ' AND k.pk_id = ?'; params.push(req.query.pk_id); }
  if (req.query.jenis) { where += ' AND j.jenis = ?'; params.push(req.query.jenis); }
  res.json(db.prepare(`SELECT j.*, k.nama AS klien_nama, u.nama AS pk_nama FROM jadwal j JOIN klien k ON k.id=j.klien_id LEFT JOIN users u ON u.id=k.pk_id WHERE ${where} ORDER BY j.tanggal, j.id`).all(...params));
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
    .run(b.jadwal_id || null, b.klien_id, b.tanggal, b.catatan, req.user.id);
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
  res.json(db.prepare(`SELECT e.*, k.nama AS klien_nama FROM evaluasi_klien e JOIN klien k ON k.id=e.klien_id WHERE ${where} ORDER BY e.periode DESC, e.id DESC`).all(...params));
});
app.post('/api/evaluasi', requireAuth, (req, res) => {
  const b = req.body || {};
  if (!b.klien_id || !b.periode) return res.status(400).json({ error: 'klien_id dan periode wajib diisi' });
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(b.periode)) return res.status(400).json({ error: 'periode harus format YYYY-MM' });
  if (b.nilai && !['Baik', 'Cukup', 'Kurang'].includes(b.nilai)) return res.status(400).json({ error: 'nilai harus Baik, Cukup, atau Kurang' });
  const k = getKlienFor(req.user, b.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  const info = db.prepare('INSERT INTO evaluasi_klien (klien_id,periode,tanggal,aspek,nilai,catatan,created_by) VALUES (?,?,?,?,?,?,?)')
    .run(b.klien_id, b.periode, b.tanggal || null, b.aspek || null, b.nilai || null, b.catatan || null, req.user.id);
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
  const sql = `SELECT p.*, k.nama AS klien_nama, k.no_registrasi AS klien_no_registrasi FROM pelanggaran p JOIN klien k ON k.id=p.klien_id WHERE ${where} ORDER BY p.tanggal DESC, p.id DESC`;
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
  res.json(db.prepare(`SELECT k.id AS klien_id, k.nama AS klien_nama, k.no_registrasi AS klien_no_registrasi,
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
  res.json(db.prepare(`SELECT up.*, k.nama AS klien_nama, k.no_registrasi AS klien_no_registrasi, p.jenis AS pelanggaran_jenis, p.tanggal AS pelanggaran_tanggal
    FROM usulan_pencabutan up JOIN klien k ON k.id=up.klien_id LEFT JOIN pelanggaran p ON p.id=up.pelanggaran_id
    WHERE ${where} ORDER BY up.id DESC`).all(...params));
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
    .run(b.klien_id, b.pelanggaran_id || null, b.alasan, b.tgl_usulan, 'Diajukan', req.user.id);
  logAkt(b.klien_id, req.user.id, 'Usulan pencabutan diajukan', `${b.alasan} (${b.tgl_usulan})`);
  res.json({ ok: true, id: info.lastInsertRowid });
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
  let bulan = req.query.bulan;
  if (!bulan || !/^\d{4}-(0[1-9]|1[0-2])$/.test(bulan))
    bulan = db.prepare("SELECT strftime('%Y-%m','now','localtime') b").get().b;
  const q = (sql, p = []) => db.prepare(sql).get(...p);
  const totalKlien = q(`SELECT COUNT(*) c FROM klien k WHERE ${s.where}`, s.params).c;
  const perSeksi = {
    BKD: q(`SELECT COUNT(*) c FROM klien k WHERE k.kategori='Dewasa' AND ${s.where}`, s.params).c,
    BKA: q(`SELECT COUNT(*) c FROM klien k WHERE k.kategori='Anak' AND ${s.where}`, s.params).c,
  };
  const perKecamatan = db.prepare(`SELECT kc.id, kc.nama, COUNT(k.id) AS jumlah
    FROM kecamatan kc LEFT JOIN klien k ON k.kecamatan_id=kc.id AND ${s.where}
    GROUP BY kc.id ORDER BY kc.id`).all(...s.params);
  const perProgram = db.prepare(`SELECT k.jenis_program AS program, COUNT(*) AS jumlah FROM klien k WHERE ${s.where} GROUP BY k.jenis_program ORDER BY jumlah DESC`).all(...s.params);
  const perPK = db.prepare(`SELECT u.id, u.nama, COUNT(k.id) AS jumlah
    FROM users u LEFT JOIN klien k ON k.pk_id=u.id AND ${s.where}
    WHERE u.peran='PK' AND u.aktif=1 GROUP BY u.id ORDER BY jumlah DESC`).all(...s.params);
  const litRows = db.prepare(`SELECT l.status, COUNT(*) AS jumlah FROM litmas l JOIN klien k ON k.id=l.klien_id WHERE ${s.where} GROUP BY l.status`).all(...s.params);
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
  res.json({ bulan, totalKlien, perSeksi, perKecamatan, perProgram, perPK, litmas, pelanggaranBulanIni, sidangBulanIni, klienBaruBulanIni, selesaiBulanIni });
});

// ---------- Agenda gabungan (v1.2) ----------
app.get('/api/agenda', requireAuth, (req, res) => {
  const s = klienScope(req.user);
  const today = db.prepare("SELECT date('now','localtime') d").get().d;
  const dari = req.query.dari || today;
  const sampai = req.query.sampai || db.prepare("SELECT date('now','localtime','+7 days') d").get().d;
  const urgensi = (tgl) => tgl < today ? 'Lewat' : tgl === today ? 'Hari ini' : tgl <= db.prepare("SELECT date('now','localtime','+3 days') d").get().d ? 'Segera' : 'Normal';
  const items = [];
  const pkFilter = req.query.pk_id ? Number(req.query.pk_id) : null;
  // 1. Deadline Litmas (Masuk/Diproses)
  let w = s.where, p = [...s.params];
  if (pkFilter) { w += ' AND k.pk_id = ?'; p.push(pkFilter); }
  const lit = db.prepare(`SELECT l.*, k.nama AS klien_nama FROM litmas l JOIN klien k ON k.id=l.klien_id WHERE l.status IN ('Masuk','Diproses') AND l.deadline BETWEEN ? AND ? AND ${w} ORDER BY l.deadline`).all(dari, sampai, ...p);
  for (const l of lit) items.push({ jenis: 'Deadline Litmas', tanggal: l.deadline, judul: `Deadline Litmas ${l.no_permintaan || ''} (${l.pemohon || '-'})`, klien_nama: l.klien_nama, urgensi: urgensi(l.deadline), ref_id: l.id, ref_type: 'litmas' });
  // 2. Jadwal (Terjadwal)
  w = s.where; p = [...s.params];
  if (pkFilter) { w += ' AND k.pk_id = ?'; p.push(pkFilter); }
  const jad = db.prepare(`SELECT j.*, k.nama AS klien_nama FROM jadwal j JOIN klien k ON k.id=j.klien_id WHERE j.status='Terjadwal' AND j.tanggal BETWEEN ? AND ? AND ${w} ORDER BY j.tanggal`).all(dari, sampai, ...p);
  for (const j of jad) items.push({ jenis: 'Jadwal', tanggal: j.tanggal, judul: `${j.jenis} — ${j.keterangan || ''}`.trim(), klien_nama: j.klien_nama, urgensi: urgensi(j.tanggal), ref_id: j.id, ref_type: 'jadwal' });
  // 3. Sidang TPP (Terjadwal/Berlangsung) — tampilkan bila ada peserta klien dalam scope
  const sid = db.prepare(`SELECT s.*, GROUP_CONCAT(k.nama, ', ') AS peserta_nama FROM sidang_tpp s
    LEFT JOIN sidang_klien sk ON sk.sidang_id=s.id
    LEFT JOIN klien k ON k.id=sk.klien_id AND ${s.where}
    WHERE s.status IN ('Terjadwal','Berlangsung') AND s.tanggal BETWEEN ? AND ?
    GROUP BY s.id ORDER BY s.tanggal`).all(...s.params, dari, sampai);
  for (const sg of sid) {
    // Untuk PK/Kasi/Kasubsi: lewati sidang tanpa peserta dari scope-nya.
    if (s.where !== '1=1' && !sg.peserta_nama) continue;
    items.push({ jenis: 'Sidang TPP', tanggal: sg.tanggal, judul: `Sidang TPP ${sg.no_sidang || ''} — ${sg.tempat || ''}`.trim(), klien_nama: sg.peserta_nama || null, urgensi: urgensi(sg.tanggal), ref_id: sg.id, ref_type: 'sidang' });
  }
  // 4. Akhir masa bimbingan (tgl_akhir)
  w = s.where; p = [...s.params];
  if (pkFilter) { w += ' AND k.pk_id = ?'; p.push(pkFilter); }
  const akhir = db.prepare(`SELECT k.* FROM klien k WHERE k.tgl_akhir BETWEEN ? AND ? AND ${w} ORDER BY k.tgl_akhir`).all(dari, sampai, ...p);
  for (const kl of akhir) items.push({ jenis: 'Akhir Bimbingan', tanggal: kl.tgl_akhir, judul: `Akhir masa bimbingan (${kl.jenis_program}, status ${kl.status})`, klien_nama: kl.nama, urgensi: urgensi(kl.tgl_akhir), ref_id: kl.id, ref_type: 'klien' });
  items.sort((a, b) => (a.tanggal < b.tanggal ? -1 : a.tanggal > b.tanggal ? 1 : 0));
  res.json(items);
});

// ---------- Jadwal / Pelanggaran ----------
app.post('/api/jadwal', requireAuth, (req, res) => {
  const b = req.body || {};
  const k = getKlienFor(req.user, b.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  const info = db.prepare('INSERT INTO jadwal (klien_id,jenis,tanggal,keterangan,status,created_by) VALUES (?,?,?,?,?,?)').run(b.klien_id, b.jenis, b.tanggal, b.keterangan || null, b.status || 'Terjadwal', req.user.id);
  logAkt(b.klien_id, req.user.id, 'Jadwal dibuat', `${b.jenis} pada ${b.tanggal}`);
  res.json({ ok: true, id: info.lastInsertRowid });
});
app.put('/api/jadwal/:id', requireAuth, (req, res) => {
  const j = db.prepare('SELECT * FROM jadwal WHERE id=?').get(req.params.id);
  if (!j) return res.status(404).json({ error: 'Jadwal tidak ditemukan' });
  db.prepare('UPDATE jadwal SET status=? WHERE id=?').run(req.body.status, j.id);
  logAkt(j.klien_id, req.user.id, 'Jadwal diperbarui', `${j.jenis} ${j.tanggal} menjadi ${req.body.status}`);
  res.json({ ok: true });
});
app.post('/api/pelanggaran', requireAuth, (req, res) => {
  const b = req.body || {};
  const k = getKlienFor(req.user, b.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  const info = db.prepare('INSERT INTO pelanggaran (klien_id,tanggal,jenis,keterangan,tindak_lanjut,created_by) VALUES (?,?,?,?,?,?)').run(b.klien_id, b.tanggal, b.jenis, b.keterangan || null, b.tindak_lanjut || null, req.user.id);
  logAkt(b.klien_id, req.user.id, 'Pelanggaran dicatat', `${b.jenis} pada ${b.tanggal}`);
  res.json({ ok: true, id: info.lastInsertRowid });
});

// ---------- Kerja Sosial & Program Kerja ----------
app.post('/api/kerja-sosial', requireAuth, (req, res) => {
  const b = req.body || {};
  const j = Number(b.total_jam);
  if (!j || j < 8 || j > 240) return res.status(400).json({ error: 'Pidana Kerja Sosial (KUHP UU 1/2023 Pasal 85): total jam harus 8–240 jam.' });
  const k = getKlienFor(req.user, b.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  const info = db.prepare('INSERT INTO kerja_sosial (klien_id,mitra_id,total_jam,jam_selesai,tgl_mulai) VALUES (?,?,?,?,?)').run(b.klien_id, b.mitra_id || null, j, 0, b.tgl_mulai || null);
  logAkt(b.klien_id, req.user.id, 'Kerja sosial dibuat', `Total ${j} jam`);
  res.json({ ok: true, id: info.lastInsertRowid });
});
app.put('/api/kerja-sosial/:id/progres', requireAuth, (req, res) => {
  const ks = db.prepare('SELECT * FROM kerja_sosial WHERE id=?').get(req.params.id);
  if (!ks) return res.status(404).json({ error: 'Tidak ditemukan' });
  const jam = Number(req.body.jam_selesai);
  if (jam < 0 || jam > ks.total_jam) return res.status(400).json({ error: `Jam selesai tidak boleh melebihi total ${ks.total_jam} jam (Pasal 85).` });
  db.prepare('UPDATE kerja_sosial SET jam_selesai=?, status=? WHERE id=?').run(jam, jam >= ks.total_jam ? 'Selesai' : 'Berjalan', ks.id);
  logAkt(ks.klien_id, req.user.id, 'Progres kerja sosial', `Jam selesai ${jam}/${ks.total_jam}`);
  res.json({ ok: true });
});
app.post('/api/program-kerja', requireAuth, (req, res) => {
  const b = req.body || {};
  const k = getKlienFor(req.user, b.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak atas klien ini' });
  const info = db.prepare('INSERT INTO program_kerja (klien_id,nama_program,mitra_id,jenis,tgl_mulai,tgl_selesai,penyelenggara) VALUES (?,?,?,?,?,?,?)').run(b.klien_id, b.nama_program, b.mitra_id || null, b.jenis || null, b.tgl_mulai || null, b.tgl_selesai || null, b.penyelenggara || null);
  logAkt(b.klien_id, req.user.id, 'Program kerja ditambahkan', b.nama_program);
  res.json({ ok: true, id: info.lastInsertRowid });
});

// ---------- Impor CSV Klien (v1.2) ----------
// Parser CSV sederhana (tanpa dependensi baru): hormati tanda kutip "..." dan koma di dalam kutip.
function parseCSV(text) {
  if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
  const rows = [];
  let row = [], field = '', inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      rows.push(row); row = [];
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows.filter(r => !(r.length === 1 && r[0].trim() === ''));
}
const IMPORT_CSV_HEADER = 'nama,nik,kategori,jenis_kelamin,tgl_lahir,provinsi,kota,kecamatan,kelurahan,alamat,no_hp,penjamin_nama,penjamin_hubungan,penjamin_hp,tindak_pidana,jenis_program,masa_pengawasan_bulan,total_jam_kerja_sosial,asal,tgl_mulai,tgl_akhir,pk,asesmen_risiko,status,no_registrasi';
app.get('/api/import/template', requireAuth, (req, res) => {
  const contoh = [
    'Budi Santoso (CONTOH),3173010101900001,Dewasa,L,1990-01-01,DKI Jakarta,Jakarta Barat,Palmerah,Palmerah,"Jl. Contoh No. 10",081200000001,Siti Aminah,Ibu,081200000002,Pencurian,KERJA_SOSIAL,,120,Rutan Kelas I Jakarta Barat (CONTOH),2026-01-05,2026-07-05,fayhsa,Sedang,Pembimbingan,',
    'Rina Maharani (CONTOH),3173030308100003,Anak,P,2008-03-03,DKI Jakarta,Jakarta Barat,Tambora,Tambora,"Jl. Contoh No. 30",081200000005,Agus Wijaya,Ayah,081200000006,Penganiayaan,DIVERSI,,,Polres Metro Jakarta Barat (CONTOH),2026-02-01,2026-08-01,pk_anak,Sedang,Pembimbingan,',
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
app.post('/api/import/klien', requireAuth, requireRoles('KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'ADMIN_TU'), uploadCSV.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'File CSV wajib diunggah (maks 20MB, hanya .csv)' });
  const rows = parseCSV(req.file.buffer.toString('utf8'));
  if (rows.length < 2) return res.status(400).json({ error: 'CSV kosong atau tanpa baris data' });
  const header = rows[0].map(h => h.trim().toLowerCase());
  const colIdx = (name) => header.indexOf(name);
  if (colIdx('nama') < 0 || colIdx('kategori') < 0 || colIdx('jenis_program') < 0)
    return res.status(400).json({ error: 'Header CSV harus memuat minimal kolom nama, kategori, jenis_program. Unduh template di /api/import/template' });
  const val = (r, name) => { const i = colIdx(name); return i < 0 ? '' : (r[i] || '').trim(); };
  const PROGRAMS = ['PB', 'CB', 'CMB', 'ASIMILASI', 'DIVERSI', 'PENGAWASAN', 'KERJA_SOSIAL'];
  const resolveRef = (table, name) => {
    if (!name) return null;
    const r = db.prepare(`SELECT id FROM ${table} WHERE LOWER(nama) = LOWER(?)`).get(name);
    return r ? r.id : null;
  };
  const resolvePK = (v) => {
    if (!v) return null;
    const r = db.prepare(`SELECT id FROM users WHERE peran='PK' AND aktif=1 AND (LOWER(username)=LOWER(?) OR LOWER(nama)=LOWER(?))`).get(v, v);
    return r ? r.id : null;
  };
  const seenNoReg = new Set(db.prepare('SELECT no_registrasi FROM klien').all().map(r => r.no_registrasi));
  const tahun = new Date().getFullYear();
  const klienCols = ['no_registrasi', 'nama', 'nik', 'tgl_lahir', 'jenis_kelamin', 'kategori', 'alamat', 'provinsi_id', 'kota_id', 'kecamatan_id', 'kelurahan_id', 'no_hp', 'penjamin_nama', 'penjamin_hubungan', 'penjamin_hp', 'tindak_pidana_id', 'pasal', 'jenis_program', 'asal', 'tgl_mulai', 'tgl_akhir', 'masa_pengawasan_bulan', 'pk_id', 'status', 'asesmen_risiko', 'catatan'];
  let imported = 0, skipped = 0;
  const errors = [];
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
      let noReg = val(r, 'no_registrasi');
      if (noReg) {
        if (seenNoReg.has(noReg)) { skipped++; errors.push({ row: rowNum, reason: `no_registrasi ${noReg} sudah ada — dilewati` }); return; }
      } else {
        noReg = `REG-${tahun}-${String(Date.now()).slice(-6)}${String(rowNum).padStart(4, '0')}`;
        while (seenNoReg.has(noReg)) noReg += 'X';
      }
      const jk = (val(r, 'jenis_kelamin') || '').toUpperCase();
      const values = {
        no_registrasi: noReg, nama, nik: val(r, 'nik') || null, tgl_lahir: val(r, 'tgl_lahir') || null,
        jenis_kelamin: ['L', 'P'].includes(jk) ? jk : null, kategori,
        alamat: val(r, 'alamat') || null,
        provinsi_id: resolveRef('provinsi', val(r, 'provinsi')),
        kota_id: resolveRef('kota', val(r, 'kota')),
        kecamatan_id: resolveRef('kecamatan', val(r, 'kecamatan')),
        kelurahan_id: resolveRef('kelurahan', val(r, 'kelurahan')),
        no_hp: val(r, 'no_hp') || null,
        penjamin_nama: val(r, 'penjamin_nama') || null,
        penjamin_hubungan: val(r, 'penjamin_hubungan') || null,
        penjamin_hp: val(r, 'penjamin_hp') || null,
        tindak_pidana_id: resolveRef('tindak_pidana', val(r, 'tindak_pidana')),
        pasal: null, jenis_program, asal: val(r, 'asal') || null,
        tgl_mulai: val(r, 'tgl_mulai') || null, tgl_akhir: val(r, 'tgl_akhir') || null,
        masa_pengawasan_bulan: masaBulan, pk_id: resolvePK(val(r, 'pk')),
        status: val(r, 'status') || 'Registrasi',
        asesmen_risiko: val(r, 'asesmen_risiko') || null, catatan: null,
      };
      const info = db.prepare(`INSERT INTO klien (${klienCols.join(',')},created_by) VALUES (${klienCols.map(() => '?').join(',')},?)`)
        .run(...klienCols.map(c => values[c] ?? null), req.user.id);
      seenNoReg.add(noReg);
      if (jenis_program === 'KERJA_SOSIAL' && totalJam) {
        db.prepare('INSERT INTO kerja_sosial (klien_id,mitra_id,total_jam,tgl_mulai) VALUES (?,?,?,?)')
          .run(info.lastInsertRowid, null, totalJam, values.tgl_mulai);
      }
      logAkt(info.lastInsertRowid, req.user.id, 'Registrasi klien', `${nama} diimpor dari CSV (${jenis_program})`);
      imported++;
    } catch (e) {
      skipped++;
      errors.push({ row: rowNum, reason: e.message });
    }
  });
  logAkt(null, req.user.id, 'Impor klien', `Impor CSV: ${imported} berhasil, ${skipped} dilewati`);
  res.json({ ok: true, imported, skipped, errors });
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
app.post('/api/klien/:id/dokumen', requireAuth, upload.single('file'), (req, res) => {
  const k = getKlienFor(req.user, req.params.id);
  if (!k || k === 'forbidden') { if (req.file) fs.unlinkSync(req.file.path); return res.status(403).json({ error: 'Tidak berhak atas klien ini' }); }
  if (!req.file) return res.status(400).json({ error: 'File wajib diunggah (PDF/JPG/PNG, maks 10MB)' });
  const info = db.prepare('INSERT INTO dokumen (klien_id,litmas_id,jenis,nama_asli,nama_file,ukuran,mime,uploaded_by) VALUES (?,?,?,?,?,?,?,?)')
    .run(k.id, req.body.litmas_id || null, req.body.jenis || 'Dokumen Lain', req.file.originalname, req.file.filename, req.file.size, req.file.mimetype, req.user.id);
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
  if (!d) return res.status(404).json({ error: 'Tidak ditemukan' });
  const k = getKlienFor(req.user, d.klien_id);
  if (!k || k === 'forbidden') return res.status(403).json({ error: 'Tidak berhak' });
  try { fs.unlinkSync(path.join(__dirname, 'uploads', d.nama_file)); } catch (e) {}
  db.prepare('DELETE FROM dokumen WHERE id=?').run(d.id);
  logAkt(d.klien_id, req.user.id, 'Dokumen dihapus', d.nama_asli);
  res.json({ ok: true });
});

// ---------- Fallback & start ----------
app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.listen(PORT, () => console.log(`MONALISA berjalan di http://localhost:${PORT} — login awal: admin / admin123 (wajib ganti password)`));
