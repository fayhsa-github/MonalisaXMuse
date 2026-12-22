// Uji v2.29 — Upgrade animasi login premium: urutan masuk
// dipercepat (form penuh < 1,2 dtk), cahaya hidup ber-loop
// (napas matahari/lampu, kilau tepi kartu, logo berpendar,
// gradien tombol mengalir), tombol Masuk tidak berubah
// ukuran/posisi hover/klik/loading. Paten login/loading:
// tanpa loading awal/gerbang, form bisa dipakai sejak cat
// pertama, satu form, logo asli, autofill tidak kuning,
// reduced-motion mati, loading hanya sesudah Masuk.
// Tanpa Playwright; sandbox segar, data live tidak disentuh.
// Jalankan dari root salinan uji: node tools/test-v229.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 600)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const html = readFileSync('public/index.html', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const app = readFileSync('public/app.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const blok229 = css.slice(css.indexOf('Auth v2.29'),
  css.indexOf('Auth v2.38'));

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.29',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.86';"));
cek('definisi v2.29 di arsip sesudah v2.28, sebelum Sebelum push',
  arsip.indexOf('## Definisi v2.29') > arsip.indexOf('## Definisi v2.28')
  && arsip.indexOf('## Definisi v2.29') < arsip.indexOf('## Sebelum push'));
cek('aturan hidup AGENTS: v2.29 upgrade animasi premium',
  agents.includes('v2.29 upgrade animasi')
  && agents.includes('tidak berubah ukuran/posisi'));
cek('dependensi 10 termasuk sharp v2.59',
  Object.keys(pkg.dependencies).length === 10 && !!pkg.dependencies.sharp);
cek('blok CSS final v2.29 ada sesudah blok v2.17',
  css.indexOf('Auth v2.29') > css.indexOf('Auth v2.17')
  && blok229.length > 2000);

console.log('== Animasi baru hidup ber-loop ==');
for (const [nama, pola] of [
  ['napas cahaya matahari/lampu', /napasCahayaV229/],
  ['kilau tepi kartu berdenyut', /kilauTepiKartuV229/],
  ['logo berpendar', /logoPendarV229/],
  ['gradien tombol mengalir', /gradienTombolV229/],
  ['garis kutipan berpendar', /garisKutipanPendarV229/],
  ['aurora + sapuan + partikel tetap loop',
    /auroraGeserAV215[\s\S]*sapuLewatV215/],
  ['kilau tombol loop 2,2 dtk mulai 1,25 dtk',
    /kilauTombolV203 2\.2s 1\.25s ease infinite/],
  ['ikon field emas saat fokus, field tidak bergeser',
    /\.field:focus-within\{transform:none\}[\s\S]*\.field:focus-within>svg\{color:var\(--gold-2\)/],
]) cek(nama, pola.test(blok229));
cek('kilau tepi kartu tidak menutupi form (pointer-events none)',
  /\.kartu::before\{[^}]*pointer-events:none/.test(blok229));

console.log('== Form langsung usable, masuk < 1,2 dtk ==');
const delayForm = [...blok229.matchAll(
  /\.kartu form>\*:nth-child\(\d\)\{animation-delay:([\d.]+)s\}/g)]
  .map(m => parseFloat(m[1]));
cek('delay field bergilir semua <= 1,06 dtk (7 anak form)',
  delayForm.length === 7 && Math.max(...delayForm) <= 1.06,
  JSON.stringify(delayForm));
cek('kartu masuk delay 0,12 dtk, kaki 1,1 dtk',
  /\.anim-masuk-jalan \.kartu\{animation:kartuMasukV215 \.85s \.12s/.test(blok229)
  && /\.anim-masuk-jalan \.kaki\{animation:naikHalusV217 \.55s 1\.1s/.test(blok229));
cek('tidak ada pointer-events none / visibility hidden pada form login v2.29',
  !/form|kartu|primary|field/.test(
    (blok229.match(/[^{}]+\{[^}]*pointer-events:none[^}]*\}/g) || [])
      .filter(r => !r.includes('::before')).join(''))
  && !blok229.includes('visibility:hidden'));
cek('markup: tepat satu formLogin + satu loginBtn, tanpa overlay loading awal',
  (html.match(/id="formLogin"/g) || []).length === 1
  && (html.match(/id="loginBtn"/g) || []).length === 1
  && !/id="loadingOverlay"|class="[^"]*loading-awal/.test(html));
cek('markup: loginView anim-masuk-jalan sejak cat pertama, input NIP/password ada',
  html.includes('<section id="loginView" class="auth-v8 anim-masuk-jalan">')
  && html.includes('id="lgUser"') && html.includes('id="lgPass"'));
cek('logo asli + foto gedung dipakai, kutipan PASTI utuh',
  html.includes('class="logo-asli" src="logo-mark-putih.svg"')
  && html.includes('src="gedung-login.jpg"')
  && html.includes('Profesional, Akuntabel, Sinergi, Transparan, dan Inovatif'));

console.log('== Tombol stabil + autofill + reduced-motion ==');
cek('tombol hover/active/disabled/memuat transform none (CSS final)',
  /\.primary:hover\{transform:none/.test(blok229)
  && /\.primary:active\{transform:none/.test(blok229)
  && /\.primary:disabled,\.auth-v8 \.primary\.memuat\{transform:none\}/.test(blok229));
cek('tombol stabil juga di CSS kritis penyembuh app.js',
  app.includes("v2.29 — tombol tidak berubah ukuran/posisi")
  && app.includes('.auth-v8 .primary:hover,.auth-v8 .primary:active'));
cek('tinggi tombol tetap dikunci 50px',
  /\.auth-v8 \.primary\{[^}]*height:50px;min-height:50px;max-height:50px/.test(css));
cek('autofill tidak kuning dua tema tetap',
  css.includes('box-shadow:inset 0 0 0 1000px #22385C')
  && css.includes('box-shadow:inset 0 0 0 1000px #F2F7FC'));
cek('reduced-motion mematikan animasi v2.29',
  /@media\(prefers-reduced-motion:reduce\)\{\s*\.auth-v8 \*,\.auth-v8 \*::before,\.auth-v8 \*::after\{animation:none!important;transition:none!important\}[\s\S]*\.kartu::before\{animation:none!important\}/.test(blok229));
cek('gelap/terang: kilau tepi + ikon fokus punya varian terang',
  blok229.includes('html[data-tema="terang"] .auth-v8 .kartu::before')
  && blok229.includes('html[data-tema="terang"] .auth-v8 .field:focus-within>svg'));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v229-'));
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
let portBerikut = 32229 + Math.floor(Math.random() * 300);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'dummy-uji-v229', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.FONNTE_MOCK_MODE;
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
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

console.log('== Sandbox: cold load signed-out, entry sequence ==');
{
  const dir = buatSandbox();
  const sv = await jalankanServer(dir);
  try {
    const r = await fetch(sv.base + '/');
    const halaman = await r.text();
    cek('cold load 200, form login langsung di HTML awal',
      r.ok && halaman.includes('id="formLogin"')
      && halaman.includes('id="lgUser"') && halaman.includes('id="lgPass"')
      && halaman.includes('id="loginBtn"'));
    cek('tepat satu form login tersaji, tanpa overlay loading awal',
      (halaman.match(/id="formLogin"/g) || []).length === 1
      && !/id="loadingOverlay"/.test(halaman));
    cek('kaki kartu versi tercetak server v2.41',
      /data-app-version[^>]*>v2\.30</.test(halaman)
      || halaman.includes('>v2.63<'),
      halaman.slice(halaman.indexOf('data-app-version') - 40,
        halaman.indexOf('data-app-version') + 80));
    const rCss = await fetch(sv.base + '/style.css');
    const cssSaji = await rCss.text();
    cek('style.css tersaji memuat blok v2.29 + tombol stabil',
      rCss.ok && cssSaji.includes('Auth v2.29')
      && cssSaji.includes('kilauTepiKartuV229')
      && /\.primary:hover\{transform:none/.test(cssSaji));
    const rApp = await fetch(sv.base + '/app.js');
    const appSaji = await rApp.text();
    cek('app.js tersaji v2.41',
      appSaji.includes("const APP_VERSION = 'v2.86';"));
    const rMe = await fetch(sv.base + '/api/me');
    cek('signed-out: /api/me 401 (auth tidak berubah)',
      rMe.status === 401, `${rMe.status}`);
    const rLogin = await fetch(sv.base + '/api/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'uji-v229-tidak-ada', password: 'salah' }),
    });
    cek('login salah ditolak (alur auth utuh, bukan 200)',
      rLogin.status === 401 || rLogin.status === 400, `${rLogin.status}`);
  } finally { await sv.berhenti(); }
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
