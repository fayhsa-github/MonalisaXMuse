// v5.33 — Paket A fondasi aman tahap 1 (Fayhsa 31 Des 2026
// 18:35 WIB): rate-limit login web sama Mobile, rahasia sesi
// tanpa fallback hardcoded, cookie Secure auto, header
// keamanan dasar, runner test resmi + pin versi test lama
// dihapus, manifest snapshot rilis.
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  existsSync, symlinkSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n
    + (ok ? '' : ' ' + String(i).slice(0, 300))); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const lib = readFileSync('lib/fondasi-aman-v533.js', 'utf8');
for (const f of ['server.js', 'public/app.js',
    'lib/fondasi-aman-v533.js', 'tools/jalankan-test.mjs',
    'tools/manifest-rilis.mjs']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION format', /APP_VERSION = 'v\d+\.\d+'/.test(app));
cek('tidak ada fallback rahasia hardcoded di server',
  !server.includes('monalisa-dev-secret')
  && server.includes('rahasiaSesiV533(process.env.SESSION_SECRET)'));
cek('cookie Secure auto + trust proxy loopback saja',
  server.includes("secure: 'auto'")
  && server.includes("app.set('trust proxy', 'loopback')"));
cek('login web memakai pembatas fondasi',
  server.includes('pembatasLoginWebV533.terkunci(req.ip')
  && server.includes('pembatasLoginWebV533.catatGagal(req.ip')
  && server.includes('pembatasLoginWebV533.bersihkan(req.ip'));
cek('lib murni tanpa database/express/env',
  !/db\.prepare|require\('express'\)|process\.env/.test(lib));
const paket = JSON.parse(readFileSync('package.json', 'utf8'));
cek('npm test = runner resmi',
  paket.scripts.test === 'node tools/jalankan-test.mjs');
cek('pin versi test lama diganti cek format',
  readFileSync('tools/test-v532.mjs', 'utf8')
    .includes("/APP_VERSION = 'v\\d+\\.\\d+'/.test(app)"));

const req = createRequire(import.meta.url);
const F = req('../lib/fondasi-aman-v533.js');
cek('angka pembatas sama Mobile 10 per 15 menit',
  F.LOGIN_GAGAL_MAKS_V533 === 10
  && F.LOGIN_JENDELA_MS_V533 === 15 * 60 * 1000);
let jam = 1000000;
const batas = F.buatPembatasLoginV533({ sekarang: () => jam });
for (let i = 0; i < 9; i++) batas.catatGagal('1.2.3.4', 'Admin');
cek('9 gagal belum terkunci, identitas tidak peka huruf',
  !batas.terkunci('1.2.3.4', 'admin')
  && !batas.terkunci('1.2.3.4', 'orang-lain')
  && !batas.terkunci('5.6.7.8', 'admin'));
batas.catatGagal('1.2.3.4', 'admin');
cek('gagal ke-10 mengunci IP+identitas itu saja',
  batas.terkunci('1.2.3.4', 'ADMIN')
  && !batas.terkunci('5.6.7.8', 'admin'));
jam += 15 * 60 * 1000 + 1;
cek('sesudah jendela lewat kunci terbuka sendiri',
  !batas.terkunci('1.2.3.4', 'admin'));
for (let i = 0; i < 10; i++) batas.catatGagal('1.2.3.4', 'admin');
batas.bersihkan('1.2.3.4', 'admin');
cek('login berhasil membersihkan riwayat gagal',
  !batas.terkunci('1.2.3.4', 'admin'));
const envPanjang = 'x'.repeat(40);
cek('rahasia env cukup panjang dipakai apa adanya',
  F.rahasiaSesiV533(envPanjang).rahasia === envPanjang
  && F.rahasiaSesiV533(envPanjang).sumber === 'env');
cek('rahasia env kosong/pendek jadi acak sementara',
  F.rahasiaSesiV533('').sumber === 'acak-sementara'
  && F.rahasiaSesiV533('pendek').sumber === 'acak-sementara'
  && F.rahasiaSesiV533('').rahasia.length >= 64
  && F.rahasiaSesiV533('').rahasia
    !== F.rahasiaSesiV533('').rahasia);
cek('header keamanan dasar lengkap, kamera/lokasi sendiri',
  F.HEADER_KEAMANAN_V533['X-Content-Type-Options'] === 'nosniff'
  && F.HEADER_KEAMANAN_V533['X-Frame-Options'] === 'SAMEORIGIN'
  && F.HEADER_KEAMANAN_V533['Permissions-Policy']
    .includes('camera=(self)')
  && F.HEADER_KEAMANAN_V533['Permissions-Policy']
    .includes('geolocation=(self)'));

// Runner + manifest sungguhan.
try {
  const daftar = execFileSync('node',
    ['tools/jalankan-test.mjs', '--daftar'],
    { encoding: 'utf8' });
  cek('runner mendaftar test sejak v5.00',
    daftar.includes('test-v533.mjs')
    && daftar.includes('test-v500.mjs'));
} catch (e) { cek('runner mendaftar test sejak v5.00', false, e); }
try {
  const hasil = execFileSync('node',
    ['tools/jalankan-test.mjs', '--hanya', 'v532'],
    { encoding: 'utf8' });
  cek('runner menjalankan satu test sampai lulus',
    hasil.includes('1/1 berkas test lulus'));
} catch (e) {
  cek('runner menjalankan satu test sampai lulus', false,
    e.stdout || e);
}
try {
  const manifest = execFileSync('node',
    ['tools/manifest-rilis.mjs'], { encoding: 'utf8' });
  cek('manifest memuat rilis tanpa rahasia/data',
    /Manifest rilis Monalisa v\d+\.\d+/.test(manifest)
    && /  server\.js$/m.test(manifest)
    && !/  \.env$/m.test(manifest)
    && !/  (data|uploads)\//m.test(manifest)
    && !manifest.includes('.db'));
} catch (e) { cek('manifest memuat rilis tanpa rahasia/data',
  false, e); }

// Sandbox server sungguhan TANPA SESSION_SECRET: tetap boot
// (rahasia acak sementara), header keamanan terkirim, login
// salah 10x lalu terkunci 429 walau password berikutnya
// benar, cookie Secure hanya lewat HTTPS (X-Forwarded-Proto
// dari loopback).
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v533-'));
for (const f of ['server.js', 'hari-libur-skb-2026-2027.json'])
  cpSync(path.join(akar, f), path.join(dir, f));
for (const dd of ['lib', 'db', 'public'])
  cpSync(path.join(akar, dd), path.join(dir, dd),
    { recursive: true });
mkdirSync(path.join(dir, 'tools'), { recursive: true });
if (existsSync(path.join(akar, 'tools',
    'seed-ref-tindak-pidana.json')))
  cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'),
    path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
mkdirSync(path.join(dir, 'data'), { recursive: true });
mkdirSync(path.join(dir, 'uploads'), { recursive: true });
symlinkSync(path.join(akar, 'node_modules'),
  path.join(dir, 'node_modules'));
const port = 35533 + Math.floor(Math.random() * 200);
const env = { ...process.env, PORT: String(port) };
delete env.SESSION_SECRET; delete env.FONNTE_TOKEN;
delete env.MONALISA_CONFIG_INSTANSI;
delete env.MONALISA_MODE_SIMULASI;
const anak = spawn('node', ['server.js'],
  { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
let keluar = '';
anak.stdout.on('data', x => { keluar += x; });
anak.stderr.on('data', x => { keluar += x; });
const base = `http://localhost:${port}`;
async function cobaLogin(username, password, header = {}) {
  const r = await fetch(base + '/api/login', { method: 'POST',
    headers: { 'Content-Type': 'application/json', ...header },
    body: JSON.stringify({ username, password }) });
  return { status: r.status,
    cookie: (r.headers.getSetCookie
      ? r.headers.getSetCookie() : []).join(' | '),
    body: await r.json().catch(() => ({})) };
}
try {
  const batasWaktu = Date.now() + 240000;
  let root = null;
  for (;;) {
    if (anak.exitCode !== null)
      throw new Error('server uji mati:\n' + keluar.slice(-2000));
    try { root = await fetch(base + '/');
      if (root.ok) break; } catch (e) { /* belum siap */ }
    if (Date.now() > batasWaktu)
      throw new Error('server uji timeout');
    await tidur(500);
  }
  cek('boot tanpa SESSION_SECRET tetap jalan + berkabar',
    keluar.includes('rahasia sesi acak sementara'));
  cek('header keamanan terkirim di root',
    root.headers.get('x-content-type-options') === 'nosniff'
    && root.headers.get('x-frame-options') === 'SAMEORIGIN'
    && String(root.headers.get('permissions-policy'))
      .includes('camera=(self)'));
  let statusTerakhir = 0;
  for (let i = 0; i < 10; i++) {
    statusTerakhir = (await cobaLogin('admin', 'salah-' + i))
      .status;
  }
  cek('10 login salah dijawab 401', statusTerakhir === 401,
    statusTerakhir);
  const terkunci = await cobaLogin('admin', 'admin123');
  cek('percobaan ke-11 terkunci 429 walau password benar',
    terkunci.status === 429, terkunci.status);
  const lain = await cobaLogin('fayhsa', 'salah');
  cek('identitas lain tidak ikut terkunci',
    lain.status === 401, lain.status);
  const https = await cobaLogin('fayhsa', 'fayhsa123',
    { 'X-Forwarded-Proto': 'https' });
  cek('login HTTPS cookie Secure + httpOnly',
    https.status === 200 && /Secure/i.test(https.cookie)
    && /HttpOnly/i.test(https.cookie),
    https.status + ' ' + https.cookie.slice(0, 120));
} catch (e) {
  cek('sandbox fondasi', false, e.message);
} finally {
  anak.kill();
}
console.log('\n' + lulus + '/' + (lulus + gagal) + ' lulus');
process.exit(gagal ? 1 : 0);
