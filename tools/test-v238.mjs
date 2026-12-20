// Uji v2.38 — Animasi login dihaluskan (keluhan Fayhsa gerak
// patah-patah): semua animasi login hanya transform + opacity,
// tanpa filter/box-shadow/background-position/blur beranimasi,
// tanpa mix-blend lapisan bergerak, aurora/partikel dikurangi,
// blur kaca diturunkan, easing satu kurva, form penuh selesai
// <= 1,2 dtk langsung bisa diketik, tombol Masuk tetap diam,
// logo asli ber-loop transform saja, reduced-motion mati.
// Tanpa Playwright; sandbox segar, data live tidak disentuh.
// Jalankan dari root salinan uji: node tools/test-v238.mjs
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
const blok = css.slice(css.indexOf('Auth v2.38'),
  css.indexOf('App shell: sidebar'));

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.41',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.41';"));
cek('definisi v2.38 di arsip sesudah v2.37, sebelum Sebelum push',
  arsip.indexOf('## Definisi v2.38') > arsip.indexOf('## Definisi v2.37')
  && arsip.indexOf('## Definisi v2.38') < arsip.indexOf('## Sebelum push'));
cek('aturan hidup AGENTS: v2.38 animasi login dihaluskan',
  agents.includes('v2.38 animasi login dihaluskan')
  && agents.includes('hanya transform +'));
cek('blok CSS final v2.38 ada sesudah blok v2.29',
  css.indexOf('Auth v2.38') > css.indexOf('Auth v2.29') && blok.length > 3000);

console.log('== Hanya transform + opacity yang dianimasikan ==');
const keyframes = [...blok.matchAll(/@keyframes\s+(\w+)\{([^\n]*)\}/g)];
cek('keyframes v2.38 ada (>= 5)', keyframes.length >= 5,
  keyframes.map(k => k[1]).join(','));
const propertiMahal = /filter|box-shadow|background-position|background|width|height|top|left|right|bottom|margin|padding|border|stroke-dashoffset/;
for (const [, nama, isi] of keyframes) {
  const props = [...isi.matchAll(/([a-z-]+)\s*:/g)].map(m => m[1]);
  cek(`@keyframes ${nama} hanya transform/opacity`,
    props.length > 0 && props.every(p => p === 'transform' || p === 'opacity')
    && !propertiMahal.test(isi), props.join(','));
}
cek('loop paint v2.29 dimatikan di blok final',
  /\.anim-masuk-jalan \.auth-quote\{animation:none\}/.test(blok)
  && !/logoPendarV229|gradienTombolV229|garisKutipanPendarV229|titikDenyutV215|kutipanMasukV215/.test(
    blok.split('\n').filter(b => b.includes('animation:')).join('\n')));
cek('logo ber-loop transform saja (pop + melayang halus)',
  /\.anim-masuk-jalan \.logo-asli\{animation:logoPopV215[^}]*logoMelayangHalusV238[^}]*infinite/.test(blok));
cek('tanpa mix-blend pada lapisan bergerak',
  /\.aurora\{[^}]*mix-blend-mode:normal/.test(blok)
  && /\.sapu\{mix-blend-mode:normal/.test(blok)
  && /\.matahari,\.auth-v8 \.lampu,\.auth-v8 \.leak\{mix-blend-mode:normal/.test(blok));
cek('aurora dikecilkan 44vmax + partikel dibatasi',
  /\.aurora\{width:44vmax;height:44vmax/.test(blok)
  && /\.partikel i:nth-child\(n\+7\)\{display:none\}/.test(blok)
  && /max-width:860px\)\{\.auth-v8 \.partikel i:nth-child\(n\+5\)/.test(blok));
cek('blur kaca kartu diturunkan 10px, bayangan tidak ditransisikan',
  /\.kartu\{backdrop-filter:blur\(10px\)/.test(blok)
  && /\.kartu\{[^}]*transition:none/.test(blok));
cek('will-change seperlunya (gedung/aurora/sapu/partikel/logo/kilau)',
  ['.gedung{will-change:transform', '.aurora{width:44vmax;height:44vmax;mix-blend-mode:normal;will-change:transform,opacity',
   '.sapu{mix-blend-mode:normal;will-change:transform,opacity',
   '.partikel i{will-change:transform,opacity']
    .every(p => blok.includes(p)));

console.log('== Form penuh <= 1,2 dtk, langsung bisa diketik ==');
const anak = [...blok.matchAll(
  /\.kartu form>\*:nth-child\((\d)\)\{animation-delay:([\d.]+)s\}/g)]
  .map(m => ({ n: +m[1], delay: parseFloat(m[2]) }));
cek('7 anak form ber-delay bergilir', anak.length === 7, JSON.stringify(anak));
cek('delay + durasi 0,45 tiap anak form <= 1,2 dtk',
  anak.every(a => a.delay + 0.45 <= 1.2), JSON.stringify(anak));
cek('tombol anak ke-5 selesai <= 1,2 dtk, kaki <= 1,2 dtk',
  /#formLogin>\*:nth-child\(5\)\{animation:tombolMasukV215 \.5s \.66s/.test(blok)
  && /\.anim-masuk-jalan \.kaki\{animation:naikHalusV217 \.45s \.75s/.test(blok));
cek('easing masuk satu kurva konsisten',
  (blok.match(/cubic-bezier\(\.22,\.61,\.21,1\)/g) || []).length >= 12
  && !/animation:[^;}]*cubic-bezier\((?!\.22,\.61,\.21,1)/.test(blok));
cek('tidak ada pointer-events none / visibility hidden pada form',
  !/form|primary|field/.test(
    (blok.match(/[^{}]+\{[^}]*pointer-events:none[^}]*\}/g) || [])
      .filter(r => !r.includes('::before') && !r.includes('::after')).join(''))
  && !/(^|[;{])visibility:hidden/.test(blok));
cek('markup: tepat satu formLogin + satu loginBtn, tanpa overlay awal',
  (html.match(/id="formLogin"/g) || []).length === 1
  && (html.match(/id="loginBtn"/g) || []).length === 1
  && !/id="loadingOverlay"|class="[^"]*loading-awal/.test(html));
cek('logo asli + gedung + kutipan PASTI utuh',
  html.includes('class="logo-asli" src="logo-mark-putih.svg"')
  && html.includes('src="gedung-login.jpg"')
  && html.includes('Profesional, Akuntabel, Sinergi, Transparan, dan Inovatif'));

console.log('== Tombol diam + autofill + reduced-motion ==');
cek('tombol hover/active/disabled/memuat transform none',
  /\.primary:hover\{transform:none/.test(blok)
  && /\.primary:active\{transform:none/.test(blok)
  && /\.primary:disabled,\.auth-v8 \.primary\.memuat\{transform:none\}/.test(blok));
cek('tinggi tombol tetap dikunci 50px',
  /\.auth-v8 \.primary\{[^}]*height:50px;min-height:50px;max-height:50px/.test(css));
cek('kilau tombol loop 2,2 dtk tetap',
  /kilauTombolV203 2\.2s 1\.2s ease infinite/.test(blok));
cek('autofill tidak kuning dua tema tetap',
  css.includes('box-shadow:inset 0 0 0 1000px #22385C')
  && css.includes('box-shadow:inset 0 0 0 1000px #F2F7FC'));
cek('reduced-motion mematikan animasi v2.38',
  /@media\(prefers-reduced-motion:reduce\)\{\s*\.auth-v8 \*,\.auth-v8 \*::before,\.auth-v8 \*::after\{animation:none!important;transition:none!important\}[\s\S]*\.partikel,\.auth-v8 \.aurora,\.auth-v8 \.sapu\{display:none\}/.test(blok));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v238-'));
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
let portBerikut = 32238 + Math.floor(Math.random() * 300);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'dummy-uji-v238', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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

console.log('== Sandbox: cold load signed-out ==');
{
  const dir = buatSandbox();
  const sv = await jalankanServer(dir);
  try {
    const r = await fetch(sv.base + '/');
    const halaman = await r.text();
    cek('cold load 200, form login langsung, versi v2.38',
      r.ok && halaman.includes('id="formLogin"')
      && halaman.includes('id="lgUser"') && halaman.includes('id="loginBtn"')
      && halaman.includes('>v2.41<'));
    const rCss = await fetch(sv.base + '/style.css');
    const cssSaji = await rCss.text();
    cek('style.css tersaji memuat blok v2.38 halus',
      rCss.ok && cssSaji.includes('Auth v2.38')
      && cssSaji.includes('logoMelayangHalusV238'));
    const rMe = await fetch(sv.base + '/api/me');
    cek('signed-out: /api/me 401 (auth tidak berubah)', rMe.status === 401,
      `${rMe.status}`);
  } finally { await sv.berhenti(); }
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
