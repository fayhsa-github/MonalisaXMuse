// v4.66 — Mona typo bimbingan + sapaan ringkas (Fayhsa
// 29 Des 2026 23:53-23:54 WIB): "bimhigannya?" dijawab data
// bimbingan caseload, klien bernama "sudah aktif belum
// bimhigannya" dijawab status Aktif Bimbingan klien itu
// dalam scope caseload, sapaan/bantuan tidak lagi daftar
// kemampuan panjang. Sandbox data generik, live tidak diubah.
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
const require = createRequire(import.meta.url);
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama + (ok ? '' : ' ' + info)); };
const tidur = ms => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
for (const f of ['public/app.js', 'server.js',
  'lib/chatbot-mona-v319.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); } catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.66', app.includes("APP_VERSION = 'v5.06'"));
const mona = require(path.join(akar, 'lib', 'chatbot-mona-v319.js'));
const klas = q => mona.klasifikasikanMonaV319(q);
cek('typo bimhigannya = data bimbingan caseload',
  klas('bimhigannya?') === 'klien-berjalan'
  && klas('bimbingannya?') === 'klien-berjalan'
  && klas('bimbingan saya siapa aja') === 'klien-berjalan'
  && klas('pembimbinganku gimana') === 'klien-berjalan');
cek('klien bernama sudah aktif belum bimhigannya = klien spesifik',
  klas('Budi Contoh466 sudah aktif belum bimhigannya?') === 'klien-spesifik'
  && mona.namaDicariMonaV340('Budi Contoh466 sudah aktif belum bimhigannya?')
    === 'Budi Contoh466'
  && klas('klien Budi Contoh466 sudah aktif belum bimbingannya')
    === 'klien-spesifik'
  && klas('status bimbingan Budi Contoh466 gimana') === 'klien-spesifik'
  && klas('Budi Contoh466 bimhigannya gimana') === 'klien-spesifik');
cek('panduan/pengakhiran/sapaan tidak tertelan',
  klas('apa itu pembimbingan') === 'panduan-pembimbingan'
  && klas('pembimbingan gimana caranya') === 'panduan-pembimbingan'
  && klas('klien aktif bimbingan yang berakhir tahun depan siapa aja')
    === 'pengakhiran'
  && klas('halo mona') === 'sapaan');
const bantuan = mona.jawabanBantuanMonaV466({ peran: 'PK' });
cek('bantuan/sapaan ringkas tanpa daftar kemampuan panjang',
  bantuan.length < 260
  && !/Litmas yang mendekati tenggat, daftar klien berjalan/.test(bantuan)
  && !server.includes('Saya bisa membantu memeriksa Litmas yang mendekati tenggat')
  && server.includes('jawabanBantuanMonaV466(user)')
  && app.includes('sapaan ringkas, tanpa daftar kemampuan panjang'),
  bantuan);

// --- Integrasi sandbox data generik ---
const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v466-'));
for (const f of ['server.js', 'hari-libur-skb-2026-2027.json'])
  cpSync(path.join(akar, f), path.join(dir, f));
for (const d of ['lib', 'db', 'public'])
  cpSync(path.join(akar, d), path.join(dir, d), { recursive: true });
mkdirSync(path.join(dir, 'tools'), { recursive: true });
if (existsSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json')))
  cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'),
    path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
mkdirSync(path.join(dir, 'data'), { recursive: true });
mkdirSync(path.join(dir, 'uploads'), { recursive: true });
symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
async function jalankan() {
  const port = 33466 + Math.floor(Math.random() * 300);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v466-rahasia-sandbox-saja' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_AI_EXE; delete env.MONALISA_AI_MODEL;
  delete env.MONALISA_AI_URL; delete env.FONNTE_TOKEN;
  const anak = spawn('node', ['server.js'],
    { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = ''; anak.stdout.on('data', d => { log += d; });
  anak.stderr.on('data', d => { log += d; });
  const base = `http://localhost:${port}`;
  for (let i = 0; i < 160; i++) {
    if (anak.exitCode !== null) throw new Error('server mati ' + log.slice(-1500));
    try { const r = await fetch(base + '/'); if (r.ok) break; } catch {}
    await tidur(500);
  }
  await tidur(300);
  return { base, async berhenti() {
    anak.kill('SIGTERM');
    const b = Date.now() + 10000;
    while (anak.exitCode === null && Date.now() < b) await tidur(200);
    if (anak.exitCode === null) anak.kill('SIGKILL');
  } };
}
async function login(base, username, password) {
  const mentah = async pw => {
    const r = await fetch(base + '/api/login', { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password: pw }) });
    return { ok: r.ok,
      cookie: (r.headers.getSetCookie ? r.headers.getSetCookie() : [])
        .map(c => String(c).split(';')[0]).join('; ')
        || (r.headers.get('set-cookie') || '').split(';')[0],
      body: await r.json().catch(() => ({})) };
  };
  let h = await mentah(password);
  if (!h.ok) h = await mentah(password + 'X1');
  if (h.ok && h.body.user?.must_change_password) {
    const lama = (await mentah(password)).ok ? password : password + 'X1';
    await fetch(base + '/api/change-password', { method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: h.cookie },
      body: JSON.stringify({ lama, baru: password + 'X1' }) });
    h = await mentah(password + 'X1');
  }
  return h;
}
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')
  + '-' + String(d.getDate()).padStart(2, '0');
const geser = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
let sv = await jalankan();
try {
  // Tanam klien generik: satu Aktif Bimbingan caseload PK A,
  // satu nama mirip caseload PK B (tidak boleh bocor).
  await sv.berhenti();
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const pkA = db.prepare("SELECT * FROM users WHERE username='pk_contoh'").get();
  db.prepare(`INSERT INTO users (username, password_hash, nama, peran, seksi,
    aktif, must_change_password, jabatan_fungsional, jenis_kelamin)
    VALUES ('pk_kedua466', ?, 'PK Kedua Samaran466', 'PK', 'UMUM', 1, 0,
    'PK_MUDA', 'P')`).run(pkA.password_hash);
  const pkB = db.prepare("SELECT id FROM users WHERE username='pk_kedua466'").get();
  const tanam = (nama, noreg, pkId) => {
    const mulai = geser(-200), akhir = geser(300);
    const info = db.prepare(`INSERT INTO klien
      (no_registrasi, no_register_lama, nama, kategori, jenis_program,
       pk_id, status, tgl_mulai, tgl_akhir)
      VALUES (?, ?, ?, 'Dewasa', 'PB', ?, 'Pembimbingan', ?, ?)`)
      .run(noreg, 'PB.' + noreg.slice(0, 4), nama, String(pkId), mulai, akhir);
    db.prepare(`INSERT INTO kedudukan_hukum
      (klien_id, tahap, jenis, program, tgl_mulai, tgl_akhir, pk_id, status)
      VALUES (?, 'PASCA_AJUDIKASI', 'Pembimbingan PB', 'PB', ?, ?, ?, 'Aktif')`)
      .run(String(info.lastInsertRowid), mulai, akhir, String(pkId));
  };
  tanam('Budi Contoh466 Bin Dedi Samaran466', '9601/DW/XII/2026', pkA.id);
  tanam('Budi Contoh466 Beta Samaran466', '9602/DW/XII/2026', pkB.id);
  db.close();
  sv = await jalankan();
  const pk = await login(sv.base, 'pk_contoh', 'pk123');
  cek('login PK sandbox', pk.ok);
  const tanya = async pesan => {
    const r = await fetch(sv.base + '/api/chatbot-mona', { method: 'POST',
      headers: { Cookie: pk.cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ pesan }) });
    return { r, body: await r.json().catch(() => ({})) };
  };
  let x = await tanya('Budi Contoh466 sudah aktif belum bimhigannya?');
  cek('klien bernama typo dijawab status Aktif Bimbingan caseload sendiri',
    x.r.ok && x.body.lingkup === 'klien-spesifik'
    && (x.body.jawaban || '').includes('Budi Contoh466 Bin Dedi Samaran466')
    && (x.body.jawaban || '').includes('Aktif Bimbingan')
    && !(x.body.jawaban || '').includes('Beta Samaran466')
    && !(x.body.jawaban || '').includes('Saya bisa membantu memeriksa'),
    JSON.stringify(x.body).slice(0, 600));
  x = await tanya('bimhigannya?');
  cek('bimhigannya polos dijawab data bimbingan caseload, bukan sapaan panjang',
    x.body.lingkup === 'klien-berjalan'
    && ((x.body.jawaban || '') + JSON.stringify(x.body.tabel || {}))
      .includes('Budi Contoh466')
    && !(x.body.jawaban || '').includes('Beta Samaran466')
    && !(x.body.jawaban || '').includes('daftar klien berjalan, Litmas berjalan'),
    JSON.stringify(x.body).slice(0, 600));
  x = await tanya('kamu bisa bantu apa aja');
  cek('bantuan dijawab ringkas',
    x.body.lingkup === 'bantuan'
    && (x.body.jawaban || '').length < 320
    && !(x.body.jawaban || '').includes('penjamin aktif klien tertentu'),
    JSON.stringify(x.body).slice(0, 600));
} finally {
  await sv.berhenti();
}
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
