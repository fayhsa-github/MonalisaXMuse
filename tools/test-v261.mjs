// Uji v2.61 — transisi login form, loading, dashboard dihaluskan.
// Fayhsa: ada user bilang transisi kurang halus.
// Jalankan: node tools/test-v261.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import vm from 'node:vm';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 500)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const blok = css.slice(css.indexOf('v2.61 — Transisi'));

cek('versi v2.61', app.includes("const APP_VERSION = 'v2.85';"));
cek('definisi v2.61 di arsip + aturan hidup AGENTS',
  /Definisi v2\.61/.test(arsip) && agents.includes('Transisi login/loading/dashboard halus (v2.61'));
cek('satu kurva easing seluruh rangkaian',
  blok.includes('--ease-halus-v261:cubic-bezier(.22,.61,.21,1)')
  && (blok.match(/var\(--ease-halus-v261\)/g) || []).length >= 15);
cek('timeline form dipadatkan: anak terakhir selesai <1,2 dtk',
  blok.includes('.kartu form>*{animation:isiHalusV246 .42s')
  && blok.includes('form>*:nth-child(7){animation-delay:.62s}')
  && 0.62 + 0.42 < 1.2 && blok.includes('.kaki{animation-duration:.4s;animation-delay:.7s'));
cek('blur kaca dikurangi + tombol Masuk diam tanpa transisi transform',
  blok.includes('backdrop-filter:blur(4px)')
  && blok.includes('.auth-v8 .primary{transition:background')
  && !/\.auth-v8 \.primary\{transition:[^}]*transform/.test(blok)
  && blok.includes('.primary.memuat{transform:none}'));
cek('loading tanpa overshoot + fade overlay kurva sama',
  blok.includes('@keyframes loadingLogoHalusV261')
  && !blok.includes('scale(1.03)')
  && blok.includes('#loadingOverlay{transition:opacity .65s var(--ease-halus-v261)'));
cek('kartu Beranda seirama satu kurva jeda rapat',
  blok.includes('.anim-in-5{animation:fadeUp .45s .2s var(--ease-halus-v261)')
  && blok.includes('.view-enter{animation:fadeUp .4s var(--ease-halus-v261)'));
cek('reduced-motion diam di blok v2.61',
  /@media\(prefers-reduced-motion:reduce\)\{[\s\S]*\.loading-stage,\.loading-brand-logo[\s\S]*animation:none!important/.test(blok));
cek('paten tetap: minimum 3,4 dtk + failsafe bertanda + transitionend',
  app.includes('const LOADING_MIN_V203 = 3400;')
  && app.includes('hideLoadingOverlay(false, true), 5000)')
  && app.includes("ov.addEventListener('transitionend'"));
cek('partikel loading lebih sedikit + dt + satu fill',
  app.includes('Math.min(28, Math.max(14')
  && app.includes('gambarTerakhirV261')
  && app.includes('satu path + satu fill per frame'));
cek('pan gedung tiap frame dt + damping, tanpa kunci 30fps',
  app.includes('kecepatanPanV261 += (targetKecepatan - kecepatanPanV261)')
  && app.includes('waktuFaseV261 += dt * kecepatanPanV261')
  && !app.includes('gambarTerakhirV242 < 33'));

// Simulasi pan asli: gerak per frame kecil + konsisten (60fps),
// melambat berangsur saat mengetik, bangkit lagi sesudahnya.
{
  const mulai = app.indexOf('function mulaiPanGedungLoginV190');
  const akhir = app.indexOf('try { mulaiPanGedungLoginV190(); }', mulai);
  const kode = app.slice(mulai, akhir);
  let sekarang = 1000;
  const antreRaf = [], pendengarInput = [];
  const img = { style: {} };
  const inp = { addEventListener: (ev, fn) => { if (ev === 'input') pendengarInput.push(fn); } };
  const ctx = {
    console, Math,
    performance: { now: () => sekarang },
    matchMedia: () => ({ matches: false }),
    requestAnimationFrame: (fn) => { antreRaf.push(fn); return antreRaf.length; },
    setTimeout: () => 0, clearTimeout: () => {},
    window: { innerWidth: 390, innerHeight: 844, addEventListener: () => {} },
    document: {
      activeElement: { tagName: 'INPUT' },
      querySelectorAll: (sel) => sel.includes('input') ? [inp]
        : sel.includes('.gedung') ? [img]
        : [{ classList: { contains: () => false } }],
    },
  };
  vm.createContext(ctx);
  vm.runInContext(kode + '\nmulaiPanGedungLoginV190();', ctx);
  const xDari = () => Number((String(img.style.transform).match(/translate3d\((-?[\d.]+)px/) || [])[1] || 0);
  const langkahFrame = () => { sekarang += 16.7; antreRaf.splice(0).forEach(fn => fn(sekarang)); };
  for (let i = 0; i < 120; i++) langkahFrame(); // 2 dtk
  const selisih = [];
  let xLalu = xDari();
  for (let i = 0; i < 60; i++) { langkahFrame(); selisih.push(Math.abs(xDari() - xLalu)); xLalu = xDari(); }
  const maks = Math.max(...selisih), rata = selisih.reduce((a, b) => a + b, 0) / selisih.length;
  cek('pan bergerak tiap frame, langkah kecil konsisten', rata > 0 && maks < rata * 3 + 0.5,
    `rata ${rata.toFixed(3)} maks ${maks.toFixed(3)}`);
  pendengarInput.forEach(fn => fn());
  const xKetik = xDari();
  for (let i = 0; i < 18; i++) langkahFrame(); // 300ms mengetik
  cek('pan melambat berhenti sesaat saat mengetik (damping)',
    Math.abs(xDari() - xKetik) < 2, `${xKetik} -> ${xDari()}`);
  for (let i = 0; i < 240; i++) langkahFrame(); // 4 dtk sesudahnya
  cek('pan bangkit jalan lagi sesudah mengetik', Math.abs(xDari() - xKetik) > 2,
    `${xKetik} -> ${xDari()}`);
}

// Sandbox boot: kaki login v2.61, tanpa overlay di markup awal.
const sandbox = mkdtempSync(path.join(tmpdir(), 'monalisa-v261-'));
for (const d of ['public', 'db', 'lib']) if (existsSync(d)) cpSync(d, path.join(sandbox, d), { recursive: true });
for (const f of ['server.js', 'package.json']) cpSync(f, path.join(sandbox, f));
mkdirSync(path.join(sandbox, 'data'), { recursive: true });
mkdirSync(path.join(sandbox, 'uploads'), { recursive: true });
if (existsSync('node_modules')) symlinkSync(path.resolve('node_modules'), path.join(sandbox, 'node_modules'), 'dir');
const port = 34000 + Math.floor(Math.random() * 2000);
const proc = spawn('node', ['server.js'], {
  cwd: sandbox,
  env: { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v261-rahasia-panjang-sekali' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let log = '';
proc.stdout.on('data', d => log += d);
proc.stderr.on('data', d => log += d);
try {
  let halaman = '';
  for (let i = 0; i < 40 && !halaman; i++) {
    try { halaman = await (await fetch(`http://127.0.0.1:${port}/`)).text(); } catch { await tidur(250); }
  }
  cek('sandbox login tersaji kaki v2.61 tanpa overlay awal',
    halaman.includes('>v2.63<') && !halaman.includes('id="loadingOverlay"'), log.slice(-400));
} finally { proc.kill(); }

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
