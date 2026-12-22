// Uji v2.94 — login ringan + gradasi oval dihapus (Fayhsa
// 22 Des 2026 20:24 WIB: "Di versi 292 loginnya berat benr
// deh terus gradasi bentuk oval dihilangin aja").
// Beban login terukur ringan, patokan login utuh, oval tidak
// ada lagi, bingkai ID card v2.92 + background v2.93 tetap,
// sesi/2FA tidak berubah. Data samaran, sandbox DB kosong.
// Jalankan: node tools/test-v294.mjs
import { readFileSync, statSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 400)}`); }
}
function nodeCheck(p) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); return true; }
  catch { return false; }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const index = readFileSync('public/index.html', 'utf8');
const server = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const gz = (f) => gzipSync(readFileSync(f), { level: 6 }).length;

console.log('== Sintaks + versi + definisi ==');
cek('node --check app/server', nodeCheck('public/app.js') && nodeCheck('server.js'));
cek('APP_VERSION v2.94', app.includes("const APP_VERSION = 'v2.94';"));
cek('definisi v2.94 sesudah v2.93 + aturan hidup',
  arsip.indexOf('## Definisi v2.94') > arsip.indexOf('## Definisi v2.93')
  && agents.includes('Login ringan + gradasi oval dihapus (v2.94'));

console.log('== Beban login terukur ringan ==');
const logoKecil = ['public/logo-mark.svg', 'public/logo-mark-light.svg',
  'public/favicon.svg', 'public/logo.svg'];
cek('PNG tertanam logo/favicon ramping (<10 KB, dari 88 KB)',
  logoKecil.every(f => statSync(f).size < 10_000),
  logoKecil.map(f => `${f}=${statSync(f).size}`).join(' '));
cek('logo asli tetap (viewBox + judul utuh)',
  readFileSync('public/logo-mark.svg', 'utf8').includes('viewBox="0 0 787 927"')
  && readFileSync('public/logo-mark-light.svg', 'utf8').includes('viewBox="0 0 1040 1040"')
  && readFileSync('public/favicon.svg', 'utf8').includes('viewBox="0 0 64 64"'));
cek('preload hanya logo putih layar login',
  index.includes('<link rel="preload" as="image" href="logo-mark-putih.svg">')
  && !index.includes('rel="preload" as="image" href="logo-mark.svg"')
  && !index.includes('rel="preload" as="image" href="logo-mark-light.svg"'));
cek('script defer berurutan (vendor/config/hari-libur/app)',
  ['vendor/dayjs.min.js', 'vendor/papaparse.min.js', 'config-instansi.js',
   'hari-libur-skb.js', 'app.js']
    .every(s => index.includes(`<script defer src="${s}"></script>`))
  && index.indexOf('defer src="vendor/dayjs.min.js"')
     < index.indexOf('defer src="app.js"'));
cek('foto gedung decoding async + fetchpriority',
  (index.match(/class="gedung"[^>]*decoding="async" fetchpriority="high"/g) || []).length === 2);
const muatan = gz('public/index.html') + gz('public/style.css') + gz('public/app.js')
  + gz('public/vendor/dayjs.min.js') + gz('public/vendor/papaparse.min.js')
  + gz('public/vendor/fuse.min.mjs') + gz('public/logo-mark-putih.svg')
  + gz('public/favicon.svg') + statSync('public/gedung-login.jpg').size;
cek('muatan login gzip < 660 KB (sebelumnya +-819 KB)', muatan < 660_000, muatan);
cek('pan gedung maks +-30fps + hanya layar auth terlihat',
  app.includes('gambarSekarangV294') && app.includes('>= 33')
  && app.includes("img.closest('.auth-v8')"));

console.log('== Patokan login utuh, sesi/2FA tidak berubah ==');
cek('kutipan PASTI + form login + Username/NIP utuh',
  index.includes('PASTI') && index.includes('id="formLogin"')
  && index.includes('Username / NIP'));
cek('tanpa overlay di markup awal, loading sesudah login',
  !index.includes('id="loadingOverlay"')
  && app.includes('__monalisaMasukEksplisitV211'));
cek('tombol Masuk diam 50px + field diam klik Masuk',
  css.includes('masuk-diklik-v263') || app.includes('masuk-diklik-v263'));
cek('sesi idle 30 menit + 2FA v2.79 utuh di server',
  server.includes('user_2fa') && /30 \* 60|1800/.test(server));
cek('gedung pan + damping mengetik tetap',
  app.includes('mulaiPanGedungLoginV190') && app.includes('kecepatanPanV261')
  && app.includes('ketikTerakhirV249'));

console.log('== Gradasi oval hilang bersih ==');
cek('tidak ada sisa kelas oval di css/app/index',
  !css.includes('foto-oval') && !app.includes('foto-oval')
  && !index.includes('foto-oval'));
cek('layout kepala Profil 360 tetap (identitas kiri foto kanan)',
  css.includes('.p360-kepala{flex-wrap:nowrap;align-items:flex-start;gap:28px}')
  && css.includes('.p360-keterangan{grid-template-columns:repeat(2,minmax(0,1fr))}')
  && css.includes('.p360-foto-wrap{order:2;margin-left:auto'));
cek('bingkai ID card v2.92 tetap (cincin + lengkung, mobile, cetak)',
  css.includes('.p360-foto-bingkai{position:relative')
  && css.includes('.p360-foto-bingkai::before')
  && css.includes('grid-template-areas:"kembali foto"')
  && app.includes('p360-foto-bingkai') && app.includes('bukaFotoKlien360()'));
cek('background gradasi v2.93 tetap',
  app.includes('tampilBandingBackgroundV293')
  && server.includes("app.post('/api/klien/:id/foto/pratinjau-background'")
  && css.includes('.bg-banding{display:grid'));
cek('info sekali v2.90 tetap (PK sekali di kepala)',
  (app.match(/PK Penanggung Jawab/g) || []).length >= 1
  && !app.includes('p360-foto-aksi'));

// ---------- server sandbox (database kosong terpisah) ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v294-'));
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
let portBerikut = 33750 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v294-rahasia-sandbox-saja' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_MODEL_BACKGROUND;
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
    try { const r = await fetch(base + '/'); if (r.ok) break; }
    catch (e) { /* belum siap */ }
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

console.log('== Sandbox v2.94 ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const html = await (await fetch(sv.base + '/')).text();
  cek('index terlayani defer + preload ramping + versi kaki',
    /<script defer src="app\.js(\?v=[^"]+)?"><\/script>/.test(html)
    && !html.includes('rel="preload" as="image" href="logo-mark.svg"')
    && html.includes('v2.94'));
  const appJs = await (await fetch(sv.base + '/app.js')).text();
  const cssSrv = await (await fetch(sv.base + '/style.css')).text();
  cek('app.js/style.css terlayani v2.94 tanpa oval',
    appJs.includes("const APP_VERSION = 'v2.94';")
    && !appJs.includes('foto-oval') && !cssSrv.includes('foto-oval')
    && cssSrv.includes('.p360-foto-bingkai'));
  const logo = await fetch(sv.base + '/logo-mark.svg');
  const logoTeks = await logo.text();
  cek('logo-mark terlayani ramping', logo.ok && logoTeks.length < 10_000,
    logoTeks.length);
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Admin jalan', admin.ok, admin.status);
  const me = await fetch(sv.base + '/api/me', { headers: { Cookie: admin.cookie } });
  cek('sesi /api/me jalan', me.ok, me.status);
} finally {
  await sv.berhenti();
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
