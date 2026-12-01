// MONALISA v1.0 — Bapas Kelas I Jakarta Barat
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
  const rows = db.prepare(`SELECT k.*, u.nama AS pk_nama, tp.nama AS tindak_nama FROM klien k LEFT JOIN users u ON u.id=k.pk_id LEFT JOIN tindak_pidana tp ON tp.id=k.tindak_pidana_id WHERE ${where} ORDER BY k.id DESC`).all(...params);
  res.json(rows);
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
  db.prepare('UPDATE litmas SET status=?, rekomendasi=? WHERE id=?').run(req.body.status || l.status, req.body.rekomendasi ?? l.rekomendasi, l.id);
  logAkt(l.klien_id, req.user.id, 'Litmas diperbarui', `Status Litmas menjadi ${req.body.status || l.status}`);
  res.json({ ok: true });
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
  const info = db.prepare('INSERT INTO program_kerja (klien_id,nama_program,mitra_id,jenis) VALUES (?,?,?,?)').run(b.klien_id, b.nama_program, b.mitra_id || null, b.jenis || null);
  logAkt(b.klien_id, req.user.id, 'Program kerja ditambahkan', b.nama_program);
  res.json({ ok: true, id: info.lastInsertRowid });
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
