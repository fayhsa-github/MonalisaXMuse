// Uji v3.68 — login tidak memblokir (worker password) +
// animasi login mobile (Fayhsa 25 Des 2026 00:52-01:01 WIB).
// Sandbox, tanpa Playwright. Jalankan: node tools/test-v368.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createRequire } from 'node:module';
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
for (const p of ['public/app.js', 'server.js',
  'lib/password-v368.js', 'lib/password-worker-v368.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' });
    cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.68 satu sumber',
  app.includes("const APP_VERSION = 'v3.68';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.68 sesudah v3.67 + aturan hidup',
  arsip.indexOf('## Definisi v3.68') > arsip.indexOf('## Definisi v3.67')
  && agents.includes('Login tidak memblokir (v3.68'));
cek('compareSync/hashSync server hanya seed awal',
  (srv.match(/bcrypt\.(compareSync|hashSync)/g) || []).length === 4
  && srv.includes('periksaPasswordV368')
  && srv.includes('hashPasswordV368'));

console.log('== Ukur sebelum/sesudah (event loop) ==');
{
  const require = createRequire(import.meta.url);
  const bcrypt = require('bcryptjs');
  const pw = require(path.join(akar, 'lib/password-v368.js'));
  const hash = bcrypt.hashSync('pk123', 10);
  async function ukurLag(fn) {
    let terakhir = Date.now(), lagMaks = 0;
    const iv = setInterval(() => {
      const kini = Date.now();
      lagMaks = Math.max(lagMaks, kini - terakhir - 10);
      terakhir = kini;
    }, 10);
    const t = Date.now();
    const hasil = await fn();
    const ms = Date.now() - t;
    await tidur(60);
    clearInterval(iv);
    return { hasil, ms, lagMaks };
  }
  const sebelum = await ukurLag(async () => {
    let ok = true;
    for (let i = 0; i < 5; i++) ok = bcrypt.compareSync('pk123', hash) && ok;
    return ok;
  });
  const sesudah = await ukurLag(() => Promise.all(
    Array.from({ length: 5 }, () => pw.periksaPasswordV368('pk123', hash))));
  console.log(`  sebelum sync: 5 login ${sebelum.ms} ms, lag event loop ${sebelum.lagMaks} ms`);
  console.log(`  sesudah worker: 5 login ${sesudah.ms} ms, lag event loop ${sesudah.lagMaks} ms`);
  cek('worker: 5 periksa benar + event loop tidak terblokir',
    sesudah.hasil.every(Boolean) && sesudah.lagMaks < 100
    && sebelum.lagMaks > sesudah.lagMaks,
    JSON.stringify({ sebelum, sesudah }));
  cek('password salah + hash kosong (dummy) ditolak',
    await pw.periksaPasswordV368('salah', hash) === false
    && await pw.periksaPasswordV368('pk123', null) === false);
  const hashBaru = await pw.hashPasswordV368('baru123');
  cek('hash worker cost 10 + bisa diperiksa',
    bcrypt.getRounds(hashBaru) === 10
    && await pw.periksaPasswordV368('baru123', hashBaru) === true);
}

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v368-'));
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
  const port = 39368 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v368-sandbox' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_AI_EXE; delete env.MONALISA_AI_MODEL;
  delete env.MONALISA_AI_URL;
  const anak = spawn('node', ['server.js'],
    { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 240000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null)
      throw new Error('server uji mati:\n' + keluaran.slice(-2000));
    try { const r = await fetch(base + '/login'); if (r.ok) break; }
    catch (e) {}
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
async function panggil(base, jalur, { metode = 'GET', token, body, cookie } = {}) {
  const t = Date.now();
  const r = await fetch(base + jalur, { method: metode,
    headers: { 'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...(cookie ? { Cookie: cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, ms: Date.now() - t,
    cookie: (r.headers.getSetCookie ? r.headers.getSetCookie() : [])
      .map(c => c.split(';')[0]).join('; '),
    body: await r.json().catch(() => ({})) };
}
const dir = buatSandbox();
let sv = await jalankanServer(dir);
await sv.berhenti();
{
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.prepare("UPDATE users SET must_change_password=0 WHERE username='pk_contoh'").run();
  db.close();
}
sv = await jalankanServer(dir);
try {
  console.log('== Sandbox: login bersamaan tidak menahan server ==');
  const loginMobile = () => panggil(sv.base, '/api/mobile/v1/login',
    { metode: 'POST', body: { username: 'pk_contoh', password: 'pk123',
      perangkat_nama: 'HP Uji368', platform: 'android' } });
  const t0 = Date.now();
  const janjiLogin = Promise.all(Array.from({ length: 5 }, loginMobile));
  await tidur(30);
  const tPing = Date.now();
  const ping = await fetch(sv.base + '/login');
  const pingMs = Date.now() - tPing;
  const hasilLogin = await janjiLogin;
  console.log(`  5 login mobile bersamaan ${Date.now() - t0} ms; GET /login di tengahnya ${pingMs} ms`);
  cek('5 login mobile bersamaan semua terbit token',
    hasilLogin.every(x => x.status === 200 && x.body.akses_token),
    hasilLogin.map(x => x.status).join(','));
  cek('server tetap menjawab selama login diperiksa',
    ping.ok && pingMs < 1000, pingMs);

  let x = await panggil(sv.base, '/api/mobile/v1/login',
    { metode: 'POST', body: { username: 'pk_contoh', password: 'salah' } });
  cek('login mobile password salah 401', x.status === 401, x.status);
  x = await panggil(sv.base, '/api/mobile/v1/login',
    { metode: 'POST', body: { username: 'tidak_ada368', password: 'pk123' } });
  cek('login mobile akun tidak dikenal 401 sama', x.status === 401, x.status);

  x = await panggil(sv.base, '/api/login',
    { metode: 'POST', body: { username: 'pk_contoh', password: 'pk123' } });
  cek('login web benar + sesi', x.status === 200 && x.body.ok && !!x.cookie,
    x.status);
  const cookie = x.cookie;
  x = await panggil(sv.base, '/api/change-password',
    { metode: 'POST', cookie, body: { lama: 'salah', baru: 'baru123' } });
  cek('ganti password lama salah ditolak', x.status === 400, x.status);
  x = await panggil(sv.base, '/api/change-password',
    { metode: 'POST', cookie, body: { lama: 'pk123', baru: 'baru123' } });
  cek('ganti password benar (hash worker)', x.status === 200, x.status);
  x = await panggil(sv.base, '/api/mobile/v1/login',
    { metode: 'POST', body: { username: 'pk_contoh', password: 'baru123' } });
  cek('login mobile password baru jalan', x.status === 200
    && !!x.body.akses_token, x.status);
} finally {
  await sv.berhenti();
}
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
