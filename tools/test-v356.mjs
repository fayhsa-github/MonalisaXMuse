// Uji v3.56 — alamat login publik elbar.my.id/login
// ditutup (Fayhsa 24 Des 2026 15:20 WIB).
// Sandbox, tanpa Playwright.
// Jalankan: node tools/test-v356.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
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
const landing = readFileSync('public/landing.html', 'utf8');
console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.57 satu sumber',
  app.includes("const APP_VERSION = 'v3.57';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.56 sesudah v3.55 + aturan hidup',
  arsip.indexOf('## Definisi v3.56') > arsip.indexOf('## Definisi v3.55')
  && agents.includes('Alamat login publik ditutup (v3.56'));
cek('server: penjaga allowlist Host publik + redirect alamat petugas',
  srv.includes('JALUR_PUBLIK_LANDING_V356')
  && srv.includes("jalur.startsWith('/api/publik/')")
  && srv.includes("res.redirect(302, 'https://monalisa.elbar.my.id/')")
  && srv.includes("app.get(['/index.html', '/login'], kirimIndexInstansi)"));
cek('landing + menu Login Petugas utuh, bersih Monalisa/Siap Kerja',
  (landing.match(/href="https:\/\/monalisa\.elbar\.my\.id\/"/g) || []).length === 1
  && landing.includes('>Login Petugas</a>')
  && !/monalisa/i.test(landing.replaceAll('https://monalisa.elbar.my.id/', ''))
  && !/siap\s*kerja/i.test(landing));

// ---------- sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v356-'));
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
  const port = 38956 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v356-rahasia-sandbox' };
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
function ambilHost(port, jalur, host, opsi = {}) {
  return new Promise((resolve, reject) => {
    const badan = opsi.badan ? JSON.stringify(opsi.badan) : null;
    const req = request({
      host: '127.0.0.1', port, path: jalur,
      method: opsi.method || 'GET',
      headers: { Host: host,
        ...(badan ? { 'Content-Type': 'application/json' } : {}),
        ...(opsi.cookie ? { Cookie: opsi.cookie } : {}) },
    }, (res) => {
      let isi = '';
      res.on('data', d => { isi += d; });
      res.on('end', () => resolve({
        status: res.statusCode, badan: isi,
        location: res.headers.location || '' }));
    });
    req.on('error', reject);
    if (badan) req.write(badan);
    req.end();
  });
}
async function login(base, username, password) {
  const mentah = async (pw) => {
    const r = await fetch(base + '/api/login', { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password: pw }) });
    return { ok: r.ok, status: r.status,
      cookie: (r.headers.getSetCookie ? r.headers.getSetCookie() : [])
        .map(c => String(c).split(';')[0]).join('; '),
      body: await r.json().catch(() => ({})) };
  };
  let h = await mentah(password);
  if (!h.ok) h = await mentah(password + 'X1');
  if (h.ok && h.body.user && h.body.user.must_change_password) {
    const lama = (await mentah(password)).ok ? password : password + 'X1';
    await fetch(base + '/api/change-password', { method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: h.cookie },
      body: JSON.stringify({ lama, baru: password + 'X1' }) });
    h = await mentah(password + 'X1');
  }
  return h;
}

console.log('== Sandbox: /login Host publik ditutup ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  for (const host of ['elbar.my.id', 'www.elbar.my.id']) {
    const h = await ambilHost(sv.port, '/login', host);
    cek('/login ' + host + ' redirect alamat petugas, bukan login',
      h.status === 302
      && h.location === 'https://monalisa.elbar.my.id/'
      && !h.badan.includes('Username / NIP'),
      h.status + ' ' + h.location);
  }
  for (const jalur of ['/index.html', '/app.js', '/style.css',
    '/config-instansi.js', '/hari-libur-skb.js', '/ganti-password',
    '/vendor/dayjs.min.js']) {
    const h = await ambilHost(sv.port, jalur, 'elbar.my.id');
    cek(jalur + ' Host publik diarahkan alamat petugas',
      h.status === 302
      && h.location === 'https://monalisa.elbar.my.id/',
      h.status + ' ' + h.location);
  }
  let h = await ambilHost(sv.port, '/api/login', 'elbar.my.id',
    { method: 'POST', badan: { username: 'admin', password: 'salah-samaran' } });
  cek('POST /api/login Host publik 404, tidak bisa login dari root',
    h.status === 404 && !h.badan.includes('Username'));
  h = await ambilHost(sv.port, '/api/change-password', 'elbar.my.id',
    { method: 'POST', badan: { lama: 'x', baru: 'y' } });
  cek('POST /api/change-password Host publik 404', h.status === 404);
  h = await ambilHost(sv.port, '/api/me', 'elbar.my.id');
  cek('GET /api/me Host publik 404', h.status === 404);

  h = await ambilHost(sv.port, '/', 'elbar.my.id');
  cek('root elbar.my.id tetap landing ber-menu Login Petugas',
    h.status === 200 && h.badan.includes('data-menu="hubungi"')
    && (h.badan.match(/href="https:\/\/monalisa\.elbar\.my\.id\/"/g) || []).length === 1);
  h = await ambilHost(sv.port, '/landing', 'www.elbar.my.id');
  cek('/landing www tetap landing', h.status === 200
    && h.badan.includes('data-menu="hubungi"'));
  h = await ambilHost(sv.port, '/api/publik/landing', 'elbar.my.id');
  const pub = JSON.parse(h.badan || '{}');
  cek('API publik landing Host publik tetap jalan',
    h.status === 200 && Array.isArray(pub.pejabat) && pub.pejabat.length === 13);
  h = await ambilHost(sv.port, '/geojson/jakarta-barat-kecamatan-landing.geojson',
    'elbar.my.id');
  cek('GeoJSON peta Host publik tetap terlayani',
    h.status === 200 && h.badan.includes('FeatureCollection'));
  h = await ambilHost(sv.port, '/logo-elbar.webp', 'elbar.my.id');
  cek('logo ELBAR Host publik tetap terlayani', h.status === 200);

  for (const host of ['monalisa.elbar.my.id', 'dev.monalisa.elbar.my.id',
    'localhost']) {
    h = await ambilHost(sv.port, '/login', host);
    cek('/login ' + host + ' tetap halaman login petugas',
      h.status === 200 && h.badan.includes('Username / NIP')
      && !h.badan.includes('data-menu="hubungi"'));
  }
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login petugas di Host aplikasi tetap jalan', admin.ok);
  h = await ambilHost(sv.port, '/', 'elbar.my.id', { cookie: admin.cookie });
  cek('sudah login pun root Host publik tetap landing',
    h.status === 200 && h.badan.includes('data-menu="hubungi"'));
  h = await ambilHost(sv.port, '/login', 'elbar.my.id',
    { cookie: admin.cookie });
  cek('sudah login pun /login Host publik tetap diarahkan',
    h.status === 302
    && h.location === 'https://monalisa.elbar.my.id/');
} finally { await sv.berhenti(); }
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
