// Uji v3.67 — API mobile ringan: paginasi daftar klien,
// panggilan awal gabungan, gzip, indeks caseload
// (Fayhsa 24 Des 2026 23:08-23:11 WIB).
// Sandbox, tanpa Playwright. Jalankan: node tools/test-v367.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync, writeFileSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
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
for (const p of ['public/app.js', 'server.js', 'lib/mobile-v367.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.67 satu sumber',
  app.includes("const APP_VERSION = 'v3.67';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.67 sesudah v3.66 + aturan hidup',
  arsip.indexOf('## Definisi v3.67') > arsip.indexOf('## Definisi v3.66')
  && agents.includes('API mobile ringan (v3.67'));
cek('endpoint awal + paginasi + indeks di kode',
  srv.includes("'/api/mobile/v1/awal'")
  && srv.includes('paginasiV367(req.query)')
  && srv.includes('idx_litmas_klien_pk_cast_v367'));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v367-'));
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
  const port = 39367 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v367-sandbox' };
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
  return { base, async berhenti() {
    anak.kill('SIGTERM');
    const b = Date.now() + 10000;
    while (anak.exitCode === null && Date.now() < b) await tidur(200);
    if (anak.exitCode === null) anak.kill('SIGKILL');
  } };
}
async function panggil(base, jalur, { metode = 'GET', token, body } = {}) {
  const r = await fetch(base + jalur, { method: metode,
    headers: { 'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, headers: r.headers,
    body: await r.json().catch(() => ({})) };
}
const dir = buatSandbox();
let sv = await jalankanServer(dir);
await sv.berhenti();
{
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const pkA = db.prepare("SELECT * FROM users WHERE username='pk_contoh'").get();
  db.prepare('UPDATE users SET must_change_password=0 WHERE id=?').run(pkA.id);
  const pkB = Number(db.prepare(`INSERT INTO users
    (username,password_hash,nama,peran,seksi,aktif,must_change_password,jabatan_fungsional)
    VALUES ('pk_lain367',?,'PK Lain Samaran367','PK','BKA',1,0,'PK_PERTAMA')`)
    .run(pkA.password_hash).lastInsertRowid);
  const geser = (hari) => new Date(Date.now() + hari * 86400000)
    .toISOString().slice(0, 10);
  const buatKlien = (pkId, nama) => db.prepare(`INSERT INTO klien
    (no_registrasi, nama, nik, alamat, kategori, jenis_program, pk_id, status, tgl_mulai, tgl_akhir)
    VALUES (?, ?, '3200000000000367', 'Alamat Rahasia 367', 'Dewasa', 'PB', ?, 'Pembimbingan', ?, ?)`)
    .run('REG367-' + nama, nama, String(pkId), geser(-60), geser(300));
  for (let i = 1; i <= 35; i++) {
    buatKlien(pkA.id, 'Klien367-' + String(i).padStart(2, '0'));
  }
  for (let i = 1; i <= 5; i++) buatKlien(pkB, 'KlienLain367-' + i);
  const indeks = db.prepare(
    "SELECT name FROM sqlite_master WHERE type='index' AND name LIKE '%_v367'")
    .all().map(r => r.name);
  cek('indeks caseload v3.67 terpasang', indeks.length >= 5,
    indeks.join(','));
  db.close();
}

console.log('== Sandbox: paginasi + awal + gzip ==');
sv = await jalankanServer(dir);
try {
  let x = await panggil(sv.base, '/api/mobile/v1/klien');
  cek('daftar klien tanpa token 401', x.status === 401, x.status);
  x = await panggil(sv.base, '/api/mobile/v1/login', { metode: 'POST',
    body: { username: 'pk_contoh', password: 'pk123',
      perangkat_nama: 'HP Uji367', platform: 'android' } });
  cek('login PK terbit token', x.status === 200 && !!x.body.akses_token,
    x.status);
  const token = x.body.akses_token;

  x = await panggil(sv.base, '/api/mobile/v1/klien', { token });
  const totalSemua = x.body.total;
  cek('halaman pertama bawaan 30 + total + ada berikutnya',
    x.status === 200 && x.body.klien.length === 30
    && totalSemua >= 35 && x.body.limit === 30
    && x.body.offset === 0 && x.body.ada_berikutnya === true,
    JSON.stringify({ n: x.body.klien && x.body.klien.length,
      total: x.body.total }));
  cek('caseload PK lain tidak tampil + tanpa alamat/NIK',
    x.body.klien.every(k => !k.nama.startsWith('KlienLain367'))
    && !JSON.stringify(x.body).includes('Alamat Rahasia')
    && !JSON.stringify(x.body).includes('3200000000000367'));
  const halaman1 = x.body.klien.map(k => k.id);

  x = await panggil(sv.base, '/api/mobile/v1/klien?offset=30', { token });
  cek('halaman kedua sisa + tidak dobel + habis',
    x.body.klien.length === totalSemua - 30
    && x.body.ada_berikutnya === false
    && x.body.klien.every(k => !halaman1.includes(k.id)));

  x = await panggil(sv.base,
    '/api/mobile/v1/klien?limit=999&offset=-5', { token });
  cek('limit dijepit maks 100, offset negatif jadi 0',
    x.body.limit === 100 && x.body.offset === 0
    && x.body.klien.length === totalSemua);

  x = await panggil(sv.base,
    '/api/mobile/v1/klien?cari=Klien367-07', { token });
  cek('cari nama tetap jalan + total saringan',
    x.body.total === 1 && x.body.klien[0].nama === 'Klien367-07');

  x = await panggil(sv.base, '/api/mobile/v1/awal', { token });
  cek('awal gabungan profil + ringkasan satu panggilan',
    x.status === 200 && x.body.user && x.body.user.nama
    && x.body.ringkasan
    && typeof x.body.ringkasan.tugas_berjalan === 'number'
    && !JSON.stringify(x.body).includes('password'));

  const rGzip = await fetch(sv.base + '/api/mobile/v1/klien?limit=100', {
    headers: { Authorization: 'Bearer ' + token,
      'Accept-Encoding': 'gzip' } });
  const isiGzip = await rGzip.json().catch(() => ({}));
  cek('gzip respons API mobile >=1KB (existing v1.89)',
    rGzip.headers.get('content-encoding') === 'gzip'
    && isiGzip.klien && isiGzip.klien.length === totalSemua,
    rGzip.headers.get('content-encoding'));
} finally {
  await sv.berhenti();
}
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
