// Uji v2.53 — tanpa kedip logo loading pas masuk Beranda
// (Fayhsa: masih ada blink logo loading pas masuk dashboard
// setelah loading). Akar lama: LOADING_HIDDEN dibalik di awal
// fade dan skeleton Beranda memasang kartu logo kedua bila
// failsafe membuka Beranda yang datanya belum tiba.
// Jalankan: node tools/test-v253.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import vm from 'node:vm';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 600)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const html = readFileSync('public/index.html', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

cek('versi v2.55', app.includes("const APP_VERSION = 'v2.57';"));
cek('definisi v2.53 di arsip + aturan hidup AGENTS',
  /Definisi v2\.53/.test(arsip) && agents.includes('Tanpa kedip logo sesudah loading (v2.53'));

// Bendera transisi: false selama fade, true persis saat dibuang.
cek('LOADING_HIDDEN tidak dibalik di awal fade',
  app.includes('LOADING_HIDDEN tetap false selama fade berjalan')
  && app.includes('LOADING_HIDDEN = true; // v2.53 transisi masuk selesai persis saat overlay dibuang'));
cek('overlay dibuang sekali sesudah fade .65 dtk (transitionend v2.57)',
  app.includes("ov.addEventListener('transitionend'")
  && css.includes('transition:opacity .65s ease,visibility .65s ease}'));
cek('animasi logo overlay dibekukan selagi fade',
  css.includes('#loadingOverlay.hide .loading-brand-logo,')
  && css.includes('#loadingOverlay.hide .logo-shine-brand{animation-play-state:paused!important}'));
// Skeleton tanpa logo kedua selama overlay masuk masih ada.
cek('skeleton tanpa kartu logo selama overlay masuk ada',
  app.includes('const overlayMasukAdaV253 = !kartuOverlay')
  && app.includes("const logo = overlayMasukAdaV253 ? '' :")
  && app.includes('if (!overlayMasukAdaV253) requestAnimationFrame(pasangParticleLogo);'));
cek('show tidak memasang overlay menu selama transisi (bendera false)',
  app.includes('const sesi = (ME && LOADING_HIDDEN && (klikMenu || view !== CUR_VIEW))'));
cek('logo sidebar di-preload + prioritas tinggi',
  html.includes('<link rel="preload" as="image" href="logo-mark-light.svg">')
  && html.includes('src="logo-mark-light.svg" alt="Logo MONALISA" fetchpriority="high" decoding="sync"'));
// Paten v2.45/v2.46 tetap.
cek('Beranda tetap ditunggu di balik overlay, minimum+failsafe tetap',
  app.includes("else await show('dashboard');")
  && app.includes('const LOADING_MIN_V203 = 3400;')
  && app.includes('hideLoadingOverlay(false, true), 5000)'));

// Simulasi skeleton asli: overlay ada -> tanpa logo; tidak ada -> logo.
{
  const awal = app.indexOf('function skeleton(n = 3');
  const akhir = app.indexOf('// v2.05 — skeleton per section');
  const segmen = app.slice(awal, akhir);
  let overlayAda = true, particle = 0;
  const sandbox = {
    console, ME: null,
    document: { getElementById: (id) => (id === 'loadingOverlay' && overlayAda ? {} : null) },
    requestAnimationFrame: () => { particle++; },
    pasangParticleLogo() {},
  };
  vm.createContext(sandbox);
  vm.runInContext(segmen, sandbox);
  const dgnOverlay = vm.runInContext("skeleton(3, false, 'beranda')", sandbox);
  cek('simulasi: skeleton Beranda di balik overlay tanpa kartu logo kedua',
    !dgnOverlay.includes('loading-logo') && dgnOverlay.includes('skeleton-halaman') && particle === 0);
  overlayAda = false;
  const tanpaOverlay = vm.runInContext("skeleton(3, false, 'beranda')", sandbox);
  cek('simulasi: loading menu biasa sesudah transisi tetap berlogo',
    tanpaOverlay.includes('loading-logo') && particle === 1);
}

// Simulasi overlay asli: bendera false selama fade, true sesudah buang.
{
  const awal = app.indexOf('const LOADING_MIN_V203');
  const akhir = app.indexOf('/* ---------- v1.90');
  const segmen = app.slice(awal, akhir);
  function buatEl(kelas = []) {
    const set = new Set(kelas);
    return { dataset: {}, style: {}, hidden: false, innerHTML: '', parentNode: null,
      classList: { add: (...k) => k.forEach(x => set.add(x)),
        remove: (...k) => k.forEach(x => set.delete(x)),
        contains: (k) => set.has(k) },
      setAttribute() {} };
  }
  const body = { anak: [],
    appendChild(el) { el.parentNode = body; body.anak.push(el); },
    removeChild(el) { body.anak = body.anak.filter(x => x !== el); el.parentNode = null; } };
  const sandbox = {
    console, setTimeout, clearTimeout, Date, Promise,
    APP_VERSION: 'v2.55', INST: { logo: 'logo-mark-putih.svg', nama_singkat: 'Uji' },
    esc: (s) => String(s), tandaiMasukEksplisitV211() {},
    matchMedia: () => ({ matches: false }),
    window: { matchMedia: () => ({ matches: false }), addEventListener() {}, removeEventListener() {}, innerWidth: 400, innerHeight: 800 },
    document: { body,
      getElementById: (id) => id === 'loadingOverlay'
        ? (body.anak.find(x => x.id === 'loadingOverlay') || null) : null,
      querySelectorAll: (s) => s === '#loadingOverlay'
        ? body.anak.filter(x => x.id === 'loadingOverlay') : [],
      createElement: () => buatEl() },
    requestAnimationFrame: () => 0, cancelAnimationFrame() {},
  };
  vm.createContext(sandbox);
  vm.runInContext(segmen, sandbox);
  vm.runInContext('tampilkanLoadingSetelahLoginV206(); LOADING_MULAI = Date.now() - 4000; hideLoadingOverlay();', sandbox);
  const ov = body.anak.find(x => x.id === 'loadingOverlay');
  cek('simulasi: fade berjalan, bendera masih false (tanpa logo kedua)',
    !!ov && ov.classList.contains('hide')
    && vm.runInContext('LOADING_HIDDEN', sandbox) === false);
  vm.runInContext('hideLoadingOverlay();', sandbox); // failsafe di tengah fade
  cek('simulasi: failsafe di tengah fade tidak membuang/membalik bendera',
    body.anak.some(x => x.id === 'loadingOverlay')
    && vm.runInContext('LOADING_HIDDEN', sandbox) === false);
  await tidur(1000); // v2.57 cadangan buang 900ms
  cek('simulasi: fade selesai overlay dibuang sekali, bendera true',
    !body.anak.some(x => x.id === 'loadingOverlay')
    && vm.runInContext('LOADING_HIDDEN', sandbox) === true);
}

// Sandbox boot: login tersaji v2.55 + preload logo sidebar.
const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v253-'));
for (const f of ['server.js', 'hari-libur-skb-2026-2027.json']) cpSync(path.join(akar, f), path.join(dir, f));
for (const d of ['lib', 'db', 'public']) cpSync(path.join(akar, d), path.join(dir, d), { recursive: true });
mkdirSync(path.join(dir, 'data'), { recursive: true });
mkdirSync(path.join(dir, 'uploads'), { recursive: true });
mkdirSync(path.join(dir, 'tools'), { recursive: true });
if (existsSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json')))
  cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'),
    path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
const port = 32553 + Math.floor(Math.random() * 300);
const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v253-rahasia-sandbox' };
delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
let keluaran = '';
anak.stdout.on('data', d => { keluaran += d; });
anak.stderr.on('data', d => { keluaran += d; });
try {
  const base = `http://localhost:${port}`;
  let tersaji = '';
  const batas = Date.now() + 120000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null) throw new Error('server uji mati:\n' + keluaran.slice(-1500));
    try { const r = await fetch(base + '/'); if (r.ok) { tersaji = await r.text(); break; } } catch (e) { /* belum siap */ }
    await tidur(500);
  }
  cek('sandbox login tersaji', tersaji.length > 0, keluaran.slice(-400));
  cek('preload logo sidebar ikut tersaji',
    tersaji.includes('rel="preload" as="image" href="logo-mark-light.svg"'));
  cek('tidak ada overlay di markup awal tersaji', !tersaji.includes('id="loadingOverlay"'));
  const m = tersaji.match(/src="(app\.js[^"]*)"/);
  if (m) {
    const js = await (await fetch(base + '/' + m[1].replace(/^\//, ''))).text();
    cek('aset tersaji v2.55', js.includes("APP_VERSION = 'v2.57'"));
  } else cek('aset tersaji v2.55', false, 'app.js tidak ditemukan');
} finally { anak.kill('SIGKILL'); }

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
