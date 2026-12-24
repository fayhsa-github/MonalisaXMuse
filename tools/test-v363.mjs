// Uji v3.63 — fondasi Monalisa Mobile tahap 1 (Fayhsa
// 24 Des 2026 20:36 WIB "Oke mulain aja"): API mobile
// login token + 2 langkah + Tugas Saya PK.
// Sandbox, tanpa Playwright. Jalankan: node tools/test-v363.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const totp = require('../lib/totp-v279.js');
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 400)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const srv = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js', 'lib/mobile-v363.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.63 satu sumber',
  app.includes("const APP_VERSION = 'v3.63';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.63 sesudah v3.62 + aturan hidup',
  arsip.indexOf('## Definisi v3.63') > arsip.indexOf('## Definisi v3.62')
  && agents.includes('Monalisa Mobile fondasi tahap 1 (v3.63'));
cek('API mobile + token hash + tanpa Access di kode',
  srv.includes("'/api/mobile/v1/login'")
  && srv.includes("'/api/mobile/v1/tugas'")
  && srv.includes('mobile_sesi')
  && srv.includes('hashTokenV363')
  && !srv.includes('cf-access'));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v363-'));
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
  return dir;
}
async function jalankanServer(dir) {
  const port = 39363 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v363-sandbox' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_AI_EXE; delete env.MONALISA_AI_MODEL; delete env.MONALISA_AI_URL;
  const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 240000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null) throw new Error('server uji mati:\n' + keluaran.slice(-2000));
    try { const r = await fetch(base + '/login'); if (r.ok) break; } catch (e) {}
    await tidur(500);
  }
  await tidur(300);
  return { base, port, async berhenti() {
    anak.kill('SIGTERM');
    const b = Date.now() + 10000;
    while (anak.exitCode === null && Date.now() < b) await tidur(200);
    if (anak.exitCode === null) anak.kill('SIGKILL');
  } };
}
const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')
  + '-' + String(d.getDate()).padStart(2, '0');
const geserHari = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
async function panggil(base, jalur, { metode = 'GET', token, body } = {}) {
  const r = await fetch(base + jalur, { method: metode,
    headers: { 'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json().catch(() => ({})) };
}

const dir = buatSandbox();
let sv = await jalankanServer(dir);
await sv.berhenti();
const rahasia2fa = totp.buatRahasia();
{
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const pkA = db.prepare("SELECT * FROM users WHERE username='pk_contoh'").get();
  db.prepare("UPDATE users SET must_change_password=0 WHERE username IN ('pk_contoh','fayhsa','admin')").run();
  const infoB = db.prepare(`INSERT INTO users
    (username,password_hash,nama,peran,seksi,aktif,must_change_password,jabatan_fungsional)
    VALUES ('pk_lain363',?,'PK Lain Samaran363','PK','UMUM',1,0,'PK_PERTAMA')`)
    .run(pkA.password_hash);
  const pkB = Number(infoB.lastInsertRowid);
  const tanam = (pkId, namaKlien, deadline, status) => {
    const info = db.prepare(`INSERT INTO klien
      (no_registrasi, nama, kategori, jenis_program, pk_id, status)
      VALUES (?, ?, 'Dewasa', 'PB', ?, 'Pembimbingan')`)
      .run('REG363-' + namaKlien, namaKlien, String(pkId));
    const kid = Number(info.lastInsertRowid);
    db.prepare(`INSERT INTO tugas_pk (pk_id,klien_id,jenis_tugas,deadline,status)
      VALUES (?,?, 'Litmas PB', ?, ?)`).run(pkId, kid, deadline, status);
  };
  tanam(pkA.id, 'KlienA363', geserHari(2), 'BARU');
  tanam(pkA.id, 'KlienLewat363', geserHari(-1), 'DIPROSES');
  tanam(pkB, 'KlienB363', geserHari(1), 'BARU');
  const fayhsa = db.prepare("SELECT id FROM users WHERE username='fayhsa'").get();
  db.prepare(`INSERT INTO user_2fa (user_id,rahasia,aktif,kode_cadangan_hash)
    VALUES (?,?,1,'[]')`).run(fayhsa.id, rahasia2fa);
  db.close();
}

console.log('== Sandbox: login, caseload, peran, 2 langkah ==');
sv = await jalankanServer(dir);
let akses = '', refresh = '';
try {
  let x = await panggil(sv.base, '/api/mobile/v1/login', { metode: 'POST',
    body: { username: 'pk_contoh', password: 'salah363' } });
  cek('login password salah 401', x.status === 401);
  x = await panggil(sv.base, '/api/mobile/v1/login', { metode: 'POST',
    body: { username: 'admin', password: 'admin123' } });
  cek('peran non-PK ditolak jujur 403', x.status === 403
    && /khusus Pembimbing Kemasyarakatan/.test(x.body.error || ''), JSON.stringify(x.body));
  x = await panggil(sv.base, '/api/mobile/v1/login', { metode: 'POST',
    body: { username: 'pk_contoh', password: 'pk123',
      perangkat_nama: 'HP Uji363', platform: 'android' } });
  cek('login PK benar terbit token akses+refresh',
    x.status === 200 && x.body.akses_token && x.body.refresh_token
    && x.body.akses_berlaku_detik === 900
    && x.body.user && !('nip' in x.body.user), JSON.stringify(x.body).slice(0, 300));
  akses = x.body.akses_token; refresh = x.body.refresh_token;
  x = await panggil(sv.base, '/api/mobile/v1/profil', { token: akses });
  cek('profil ringkas PK + perangkat',
    x.status === 200 && x.body.user.peran === 'PK'
    && x.body.perangkat.nama === 'HP Uji363');
  x = await panggil(sv.base, '/api/mobile/v1/tugas', { token: akses });
  const namaTugas = (x.body.tugas || []).map(t => t.klien.nama);
  cek('Tugas Saya hanya caseload sendiri, antar-PK tertutup',
    x.status === 200 && namaTugas.includes('KlienA363')
    && namaTugas.includes('KlienLewat363')
    && !namaTugas.includes('KlienB363'), namaTugas.join(','));
  x = await panggil(sv.base, '/api/mobile/v1/ringkasan', { token: akses });
  cek('ringkasan beban + deadline lewat/7 hari',
    x.status === 200 && x.body.ringkasan.tugas_berjalan === 2
    && x.body.ringkasan.deadline_lewat === 1
    && x.body.ringkasan.deadline_7_hari === 1
    && x.body.ringkasan.deadline_terdekat.length === 2,
    JSON.stringify(x.body.ringkasan));
  x = await panggil(sv.base, '/api/mobile/v1/tugas');
  cek('tanpa token 401', x.status === 401);
  // 2 langkah: password benar belum terbit token sesi
  x = await panggil(sv.base, '/api/mobile/v1/login', { metode: 'POST',
    body: { username: 'fayhsa', password: 'fayhsa123', perangkat_nama: 'HP Fayhsa363' } });
  cek('akun 2FA masuk sesi setengah, belum ada token akses',
    x.status === 200 && x.body.perlu_2fa === true
    && x.body.token_2fa && !x.body.akses_token);
  const token2fa = x.body.token_2fa;
  x = await panggil(sv.base, '/api/mobile/v1/login/2fa', { metode: 'POST',
    body: { token_2fa: token2fa, kode: '000000' } });
  cek('kode 2FA salah 401', x.status === 401);
  const kode = totp.hotp(rahasia2fa, totp.counterSekarang());
  x = await panggil(sv.base, '/api/mobile/v1/login/2fa', { metode: 'POST',
    body: { token_2fa: token2fa, kode } });
  cek('kode 2FA benar terbit token sesi',
    x.status === 200 && x.body.akses_token && x.body.user.nama === 'Fayhsa',
    JSON.stringify(x.body).slice(0, 300));
  x = await panggil(sv.base, '/api/mobile/v1/login/2fa', { metode: 'POST',
    body: { token_2fa: token2fa, kode } });
  cek('token pending 2FA sekali pakai', x.status === 401);
  // rate limit login mobile
  let statusTerakhir = 0;
  for (let i = 0; i < 11; i++) {
    const y = await panggil(sv.base, '/api/mobile/v1/login', { metode: 'POST',
      body: { username: 'tidakada363', password: 'x' } });
    statusTerakhir = y.status;
  }
  cek('rate limit login mobile 429', statusTerakhir === 429, statusTerakhir);
} finally { await sv.berhenti(); }

console.log('== Sandbox: kedaluwarsa, refresh berputar, cabut, audit ==');
{
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.prepare('UPDATE mobile_sesi SET akses_sampai=0 WHERE dicabut_pada IS NULL').run();
  const audit = db.prepare("SELECT detail FROM audit_log WHERE modul='Mobile'").all()
    .map(r => r.detail || '').join(' | ');
  cek('audit mobile tanpa token', audit.length > 0
    && !audit.includes(akses) && !audit.includes(refresh));
  const hashTersimpan = db.prepare('SELECT akses_hash, refresh_hash FROM mobile_sesi').all();
  cek('server hanya simpan hash token',
    hashTersimpan.every(r => /^[0-9a-f]{64}$/.test(r.akses_hash)
      && /^[0-9a-f]{64}$/.test(r.refresh_hash)));
  db.close();
}
sv = await jalankanServer(dir);
try {
  let x = await panggil(sv.base, '/api/mobile/v1/profil', { token: akses });
  cek('token akses kedaluwarsa 401', x.status === 401 && x.body.sesi_habis === true);
  x = await panggil(sv.base, '/api/mobile/v1/refresh', { metode: 'POST',
    body: { refresh_token: refresh } });
  cek('refresh terbit pasangan baru', x.status === 200
    && x.body.akses_token && x.body.akses_token !== akses
    && x.body.refresh_token !== refresh);
  const akses2 = x.body.akses_token;
  x = await panggil(sv.base, '/api/mobile/v1/refresh', { metode: 'POST',
    body: { refresh_token: refresh } });
  cek('refresh lama berputar langsung mati', x.status === 401);
  x = await panggil(sv.base, '/api/mobile/v1/logout', { metode: 'POST', token: akses2 });
  cek('logout mencabut sesi perangkat', x.status === 200);
  x = await panggil(sv.base, '/api/mobile/v1/profil', { token: akses2 });
  cek('sesudah logout token ditolak', x.status === 401);
} finally { await sv.berhenti(); }

console.log(`\nHasil v3.63: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
