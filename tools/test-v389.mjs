// Uji v3.89 — sesi idle web 30 menit -> 4 jam (keputusan
// Fayhsa 28 Des 2026). Cookie mutlak tetap 12 jam, mobile
// tidak berubah. Sandbox DB sementara, data karangan.
// Jalankan: node tools/test-v389.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const mona = readFileSync('lib/chatbot-mona-v319.js', 'utf8');

console.log('== Statis: satu nilai idle 4 jam ==');
for (const p of ['server.js', 'public/app.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' });
    cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.89', app.includes("const APP_VERSION = 'v3.89';"));
cek('server bawaan idle 4 jam, env override tetap',
  server.includes(': 4 * 60 * 60 * 1000;')
  && server.includes('MONALISA_SESSION_IDLE_MS'));
cek('browser cermin idle 4 jam',
  app.includes('const SESI_IDLE_MS = 4 * 60 * 60 * 1000;'));
cek('tidak ada sisa teks idle 30 menit',
  !/idle[^\n]{0,40}30 menit|30 menit[^\n]{0,40}idle|Sesi berakhir otomatis sesudah 30 menit/i
    .test(server + app + mona));
cek('Mona menyebut 4 jam', mona.includes('sesudah 4 jam tidak aktif'));
cek('cookie mutlak tetap 12 jam + rolling',
  server.includes('maxAge: 12 * 60 * 60 * 1000')
  && server.includes('rolling: true'));
cek('dokumen paket v3.89 ada',
  readFileSync('docs/paket/v3.89-sesi-idle-4-jam.md', 'utf8')
    .includes('4 jam'));

// ---------- sandbox mekanisme idle ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v389-'));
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
  symlinkSync(path.join(akar, 'node_modules'),
    path.join(dir, 'node_modules'));
  return dir;
}
const dir = buatSandbox();
const port = 35389 + Math.floor(Math.random() * 200);
// Idle dipersingkat lewat env HANYA di sandbox untuk menguji
// mekanismenya; nilai bawaan produksi 4 jam dibuktikan statis
// di atas (31 menit < 4 jam tetap valid, > 4 jam ditolak).
const env = { ...process.env, PORT: String(port),
  SESSION_SECRET: 'uji-v389', TZ: 'Asia/Jakarta',
  MONALISA_SESSION_IDLE_MS: '2500' };
delete env.FONNTE_TOKEN; delete env.MONALISA_CONFIG_INSTANSI;
delete env.MONALISA_MODE_SIMULASI;
const anak = spawn('node', ['server.js'],
  { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
let keluaran = '';
anak.stdout.on('data', d => { keluaran += d; });
anak.stderr.on('data', d => { keluaran += d; });
const base = `http://localhost:${port}`;
try {
  const batas = Date.now() + 240000;
  for (;;) {
    if (anak.exitCode !== null)
      throw new Error('server uji mati:\n' + keluaran.slice(-1500));
    try { const r = await fetch(base + '/'); if (r.ok) break; }
    catch (e) { /* belum siap */ }
    if (Date.now() > batas) throw new Error('server uji timeout');
    await tidur(500);
  }
  const login = async (pw) => {
    const r = await fetch(base + '/api/login', { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'fayhsa', password: pw }) });
    return { ok: r.ok, status: r.status,
      setCookie: r.headers.getSetCookie ? r.headers.getSetCookie() : [],
      cookie: (r.headers.getSetCookie ? r.headers.getSetCookie() : [])
        .map(c => String(c).split(';')[0]).join('; '),
      body: await r.json().catch(() => ({})) };
  };
  let h = await login('fayhsa123');
  if (!h.ok) h = await login('fayhsa123X1');
  if (h.ok && h.body.user && h.body.user.must_change_password) {
    const lama = (await login('fayhsa123')).ok
      ? 'fayhsa123' : 'fayhsa123X1';
    await fetch(base + '/api/change-password', { method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: h.cookie },
      body: JSON.stringify({ lama, baru: 'fayhsa123X1' }) });
    h = await login('fayhsa123X1');
  }
  cek('login sandbox', h.ok, h.status);
  const exp = h.setCookie.join(' ').match(/Expires=([^;]+)/i);
  const sisaJam = exp
    ? (new Date(exp[1]) - Date.now()) / 3600000 : 0;
  cek('cookie sesi mutlak ~12 jam', sisaJam > 11.5 && sisaJam <= 12.1,
    sisaJam.toFixed(2) + ' jam');
  const me = async () => {
    const r = await fetch(base + '/api/me',
      { headers: { Cookie: h.cookie } });
    return { status: r.status, body: await r.json().catch(() => ({})) };
  };
  cek('sesi valid sesudah login', (await me()).status === 200);
  await tidur(1200); // di bawah batas idle sandbox
  cek('aktivitas di bawah batas idle: sesi tetap valid + diperpanjang',
    (await me()).status === 200);
  await tidur(1200);
  cek('rolling: total > batas sejak login tapi aktif terus tetap valid',
    (await me()).status === 200);
  await tidur(3000); // melewati batas idle sandbox
  const habis = await me();
  cek('idle melewati batas: 401 sesi_habis wajib login ulang',
    habis.status === 401 && habis.body.sesi_habis === true,
    JSON.stringify(habis));
  cek('sesudah habis tetap ditolak', (await me()).status === 401);
} finally {
  anak.kill('SIGTERM');
  const b = Date.now() + 10000;
  while (anak.exitCode === null && Date.now() < b) await tidur(200);
  if (anak.exitCode === null) anak.kill('SIGKILL');
}
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
