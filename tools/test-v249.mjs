// Uji v2.49 — pan gedung login bergerak lagi, halus + ringan.
// Fayhsa: gedung di login page tidak muter. Akar: penjaga v2.42
// berhenti selama field berfokus (field otomatis berfokus).
// Jalankan: node tools/test-v249.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import vm from 'node:vm';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 400)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const html = readFileSync('public/index.html', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

cek('versi v2.55', app.includes("const APP_VERSION = 'v2.88';"));
cek('definisi v2.49 di arsip + aturan hidup AGENTS',
  /Definisi v2\.49/.test(arsip) && agents.includes('Pan gedung login bergerak'));
cek('pan berhenti dari event input, bukan fokus field',
  app.includes('ketikTerakhirV249') && app.includes("addEventListener('input'")
  && !/activeElement[\s\S]{0,200}mulaiFase \+= 250/.test(app));
cek('pan tiap frame rAF berbasis dt + damping (v2.61) + reduced-motion diam',
  app.includes('kecepatanPanV261') && app.includes('waktuFaseV261 += dt * kecepatanPanV261')
  && app.includes("matchMedia('(prefers-reduced-motion: reduce)')")
  && app.includes('if (diam) { gambar(0.5); return; }'));
cek('berkas gedung dirujuk + onerror sembunyi, gradien cadangan',
  html.includes('src="gedung-login.jpg"') && html.includes("onerror=\"this.style.display='none'\"")
  && css.includes('Auth v2.49') && css.includes('radial-gradient'));
cek('aurora/partikel berat tetap mati',
  css.includes('.auth-v8 .aurora,.auth-v8 .partikel,.auth-v8 .sapu{display:none!important}'));

// Simulasi VM fungsi pan asli: field berfokus tidak membekukan,
// transform berubah; sesudah event input berhenti sesaat lalu jalan.
const mulai = app.indexOf('function mulaiPanGedungLoginV190');
const akhir = app.indexOf('try { mulaiPanGedungLoginV190(); }', mulai);
const kode = app.slice(mulai, akhir);
let sekarang = 1000;
const antreRaf = [], antreTimer = [];
const pendengarInput = [];
const img = { style: {} };
const inp = { addEventListener: (ev, fn) => { if (ev === 'input') pendengarInput.push(fn); } };
const ctx = {
  console, Math,
  performance: { now: () => sekarang },
  matchMedia: () => ({ matches: false }),
  requestAnimationFrame: (fn) => { antreRaf.push(fn); return antreRaf.length; },
  setTimeout: (fn, ms) => { antreTimer.push({ fn, ms }); return antreTimer.length; },
  clearTimeout: () => {},
  window: { innerWidth: 390, innerHeight: 844, addEventListener: () => {} },
  document: {
    activeElement: { tagName: 'INPUT', closest: () => ({}) }, // field berfokus
    querySelectorAll: (sel) => sel.includes('input') ? [inp]
      : sel.includes('.gedung') ? [img]
      : [{ classList: { contains: () => false } }],
  },
};
vm.createContext(ctx);
vm.runInContext(kode + '\nmulaiPanGedungLoginV190();', ctx);
function maju(ms) { // jalankan rAF/timer sampai waktu ms berlalu
  const target = sekarang + ms;
  while (sekarang < target) {
    sekarang += 50;
    while (antreTimer.length) antreTimer.shift().fn();
    const fns = antreRaf.splice(0);
    fns.forEach(fn => fn(sekarang));
  }
}
const trAwal = img.style.transform;
maju(3000);
cek('gedung bergerak walau field berfokus', img.style.transform !== trAwal,
  `${trAwal} -> ${img.style.transform}`);
pendengarInput.forEach(fn => fn()); // benar-benar mengetik
const trKetik = img.style.transform;
maju(300);
// v2.61 berhenti sesaat dengan damping: gerak melambat jauh
// (bukan menyentak berhenti), lalu jalan lagi.
const xDari = (tr) => Number((String(tr).match(/translate3d\((-?[\d.]+)px/) || [])[1] || 0);
cek('pan melambat berhenti sesaat selagi mengetik (damping v2.61)',
  Math.abs(xDari(img.style.transform) - xDari(trKetik)) < 2,
  `${trKetik} -> ${img.style.transform}`);
maju(3000);
cek('pan jalan lagi sesudah berhenti mengetik', img.style.transform !== trKetik,
  `${trKetik} -> ${img.style.transform}`);

// Sandbox boot: kaki login v2.49 + gedung tersaji.
const sandbox = mkdtempSync(path.join(tmpdir(), 'monalisa-v249-'));
for (const d of ['public', 'db', 'lib']) if (existsSync(d)) cpSync(d, path.join(sandbox, d), { recursive: true });
for (const f of ['server.js', 'package.json']) cpSync(f, path.join(sandbox, f));
mkdirSync(path.join(sandbox, 'data'), { recursive: true });
mkdirSync(path.join(sandbox, 'uploads'), { recursive: true });
if (existsSync('node_modules')) symlinkSync(path.resolve('node_modules'), path.join(sandbox, 'node_modules'), 'dir');
const port = 34000 + Math.floor(Math.random() * 2000);
const proc = spawn('node', ['server.js'], {
  cwd: sandbox,
  env: { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v249-rahasia-panjang-sekali' },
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
  cek('sandbox login tersaji kaki v2.49', halaman.includes('>v2.63<'), log.slice(-400));
  const rGedung = await fetch(`http://127.0.0.1:${port}/gedung-login.jpg`);
  cek('berkas gedung tersaji dari server', rGedung.ok, String(rGedung.status));
} finally { proc.kill(); }

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
