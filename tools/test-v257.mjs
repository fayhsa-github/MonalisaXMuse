// Uji v2.58 — Beranda tampil sekali sudah diam, tanpa blink/flick
// (Fayhsa: blink/flick loading setelah masuk dashboard masih ada).
// Sumber kedip tersisa v2.56: failsafe membuka skeleton, badge
// sidebar belakangan, avatar/font berganti sesudah fade, timer
// buang memotong fade, shimmer skeleton.
// Jalankan: node tools/test-v257.mjs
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
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

cek('versi v2.58', app.includes("const APP_VERSION = 'v2.62';"));
cek('definisi v2.58 di arsip + aturan hidup AGENTS',
  /Definisi v2\.57/.test(arsip) && agents.includes('Beranda tampil sekali sudah diam (v2.57'));
cek('failsafe bertanda + tunda selama render awal, batas 10 dtk',
  app.includes('hideLoadingOverlay(false, true), 5000)')
  && app.includes('dariFailsafeV257 && !paksa && TRANSISI_RENDER_AWAL_V257')
  && app.includes('Date.now() - LOADING_MULAI < 10000'));
cek('render awal ditandai di start()',
  app.includes('if (dariLogin) TRANSISI_RENDER_AWAL_V257 = true;')
  && app.includes('finally { TRANSISI_RENDER_AWAL_V257 = false; }'));
cek('jeda tenang menunggu badge + font + gambar shell',
  app.includes('window.__badgeJanjiV257 = Promise.allSettled([')
  && app.includes('document.fonts.ready')
  && app.includes("document.querySelectorAll('#appShell img')"));
cek('overlay dibuang pada transitionend, cadangan 900ms',
  app.includes("ov.addEventListener('transitionend'")
  && app.includes('setTimeout(buangSekaliV257, 900);'));
cek('shimmer skeleton diam selama transisi',
  css.includes('.transisi-masuk-v257 .skeleton{animation:none!important}')
  && app.includes("classList.add('transisi-masuk-v257')")
  && app.includes("classList.remove('transisi-masuk-v257')"));
cek('paten lama tetap: minimum 3,4 dtk + satu overlay + tanpa logo kedua',
  app.includes('const LOADING_MIN_V203 = 3400;')
  && app.includes('const overlayMasukAdaV253 = !kartuOverlay'));

// Simulasi overlay asli.
{
  const awal = app.indexOf('const LOADING_MIN_V203');
  const akhir = app.indexOf('/* ---------- v1.90');
  const segmen = app.slice(awal, akhir);
  function buatEl(kelas = []) {
    const set = new Set(kelas); const pendengar = {};
    return { dataset: {}, style: {}, hidden: false, innerHTML: '', parentNode: null,
      classList: { add: (...k) => k.forEach(x => set.add(x)),
        remove: (...k) => k.forEach(x => set.delete(x)),
        contains: (k) => set.has(k) },
      setAttribute() {},
      addEventListener(ev, fn) { pendengar[ev] = fn; },
      _picu(ev, arg) { if (pendengar[ev]) pendengar[ev](arg); } };
  }
  const body = { anak: [],
    appendChild(el) { el.parentNode = body; body.anak.push(el); },
    removeChild(el) { body.anak = body.anak.filter(x => x !== el); el.parentNode = null; } };
  const docEl = buatEl();
  const sandbox = {
    console, setTimeout, clearTimeout, Date, Promise,
    APP_VERSION: 'v2.59', INST: { logo: 'logo-mark-putih.svg', nama_singkat: 'Uji' },
    esc: (s) => String(s), tandaiMasukEksplisitV211() {},
    matchMedia: () => ({ matches: false }),
    window: { matchMedia: () => ({ matches: false }), addEventListener() {}, removeEventListener() {}, innerWidth: 400, innerHeight: 800 },
    document: { body, documentElement: docEl, fonts: { ready: Promise.resolve() },
      getElementById: (id) => id === 'loadingOverlay'
        ? (body.anak.find(x => x.id === 'loadingOverlay') || null) : null,
      querySelectorAll: (s) => s === '#loadingOverlay'
        ? body.anak.filter(x => x.id === 'loadingOverlay') : [],
      createElement: () => buatEl() },
    requestAnimationFrame: () => 0, cancelAnimationFrame() {},
  };
  vm.createContext(sandbox);
  vm.runInContext(segmen, sandbox);
  vm.runInContext('tampilkanLoadingSetelahLoginV206(); LOADING_MULAI = Date.now() - 6000; TRANSISI_RENDER_AWAL_V257 = true;', sandbox);
  const ov = body.anak.find(x => x.id === 'loadingOverlay');
  cek('simulasi: kelas transisi terpasang', docEl.classList.contains('transisi-masuk-v257'));
  vm.runInContext('hideLoadingOverlay(false, true);', sandbox); // failsafe selagi render
  cek('simulasi: failsafe tidak memudar ke skeleton selagi render awal',
    !!ov && !ov.classList.contains('hide')
    && vm.runInContext('LOADING_HIDDEN', sandbox) === false);
  vm.runInContext('TRANSISI_RENDER_AWAL_V257 = false; hideLoadingOverlay();', sandbox);
  cek('simulasi: render selesai -> fade mulai, bendera masih false',
    ov.classList.contains('hide')
    && vm.runInContext('LOADING_HIDDEN', sandbox) === false);
  ov._picu('transitionend', { propertyName: 'opacity' });
  cek('simulasi: transitionend membuang overlay sekali, bendera true, kelas lepas',
    !body.anak.some(x => x.id === 'loadingOverlay')
    && vm.runInContext('LOADING_HIDDEN', sandbox) === true
    && !docEl.classList.contains('transisi-masuk-v257'));
  // Batas keras: render macet >10 dtk, failsafe tetap melepas.
  vm.runInContext('tampilkanLoadingSetelahLoginV206(); LOADING_MULAI = Date.now() - 11000; TRANSISI_RENDER_AWAL_V257 = true; hideLoadingOverlay(false, true);', sandbox);
  const ov2 = body.anak.find(x => x.id === 'loadingOverlay');
  cek('simulasi: batas keras 10 dtk, overlay tidak menahan selamanya',
    !!ov2 && ov2.classList.contains('hide'));
  await tidur(1000);
  cek('simulasi: cadangan 900ms membuang overlay tanpa transitionend',
    !body.anak.some(x => x.id === 'loadingOverlay'));
}

// Sandbox boot: login tersaji v2.58, tanpa overlay di markup awal.
const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v257-'));
for (const f of ['server.js', 'hari-libur-skb-2026-2027.json']) cpSync(path.join(akar, f), path.join(dir, f));
for (const d of ['lib', 'db', 'public']) cpSync(path.join(akar, d), path.join(dir, d), { recursive: true });
mkdirSync(path.join(dir, 'data'), { recursive: true });
mkdirSync(path.join(dir, 'uploads'), { recursive: true });
mkdirSync(path.join(dir, 'tools'), { recursive: true });
if (existsSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json')))
  cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'),
    path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
const port = 32557 + Math.floor(Math.random() * 300);
const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v257-rahasia-sandbox' };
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
  cek('tidak ada overlay di markup awal tersaji', !tersaji.includes('id="loadingOverlay"'));
  const m = tersaji.match(/src="(app\.js[^"]*)"/);
  if (m) {
    const js = await (await fetch(base + '/' + m[1].replace(/^\//, ''))).text();
    cek('aset tersaji v2.58', js.includes("APP_VERSION = 'v2.62'"));
  } else cek('aset tersaji v2.58', false, 'app.js tidak ditemukan');
} finally { anak.kill('SIGKILL'); }

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
