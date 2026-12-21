// Uji v2.47 — transisi login -> loading -> Beranda tanpa kedip
// (Fayhsa: sesudah form login masuk aplikasi loadingnya ada flick).
// Akar lama: start() tidak menunggu show() sehingga overlay bisa
// memudar membuka skeleton lalu skeleton diganti data; panggung
// overlay mulai tak terlihat; failsafe memotong fade.
// Jalankan: node tools/test-v245.mjs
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

cek('versi v2.48', app.includes("const APP_VERSION = 'v2.63';"));
cek('definisi v2.45 di arsip + aturan hidup AGENTS',
  /Definisi v2\.45/.test(arsip) && agents.includes('Transisi masuk tanpa kedip (v2.45'));

// Urutan render: tampilan awal ditunggu di balik overlay.
cek('start menunggu show Beranda/hash sebelum overlay dilepas',
  app.includes("await show(viewHash, mHash[2] ? decodeURIComponent(mHash[2]) : undefined);")
  && app.includes("await show('dashboard');")
  && app.includes('else await show(\'dashboard\');'));
cek('jeda tenang animasi kartu/count-up sesudah konten siap',
  app.includes('if (dariLogin) await tungguTransisiMasukV245();')
  && app.includes('siap + 850') && app.includes('LOADING_MULAI + 4300'));
cek('minimum 3,4 dtk + failsafe 5 dtk tetap (overlay tidak menahan)',
  app.includes('const LOADING_MIN_V203 = 3400;')
  && app.includes('hideLoadingOverlay(false, true), 5000)'));
cek('fade tidak dipotong failsafe, paksa eksplisit tetap seketika',
  app.includes("if (!paksa && ovTerlihat209 && ovAwal209.classList.contains('hide')) return;"));
cek('tepat satu overlay: duplikat id dibuang',
  app.includes("document.querySelectorAll('#loadingOverlay')")
  && app.includes('tepat SATU overlay'));
cek('overlay hanya sesudah login eksplisit (tanpa loading awal)',
  app.includes('if (dariLogin) tampilkanLoadingSetelahLoginV206();')
  && !html.includes('id="loadingOverlay"'));
cek('skeleton inline Beranda tetap, diganti data sekali render',
  app.includes("v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg)); await renderDashboard(v);"));

// Panggung loading langsung terlihat + logo siap.
cek('logo overlay di-preload selagi form login tampil',
  html.includes('<link rel="preload" as="image" href="logo-mark-putih.svg">')
  && html.includes('<link rel="preload" as="image" href="logo-mark.svg">'));
cek('logo overlay fetchpriority tinggi',
  app.includes('fetchpriority="high" decoding="sync"'));
cek('panggung loading tanpa fase tak terlihat',
  css.includes('@keyframes loadingLogoMasuk{0%{opacity:.35;')
  && !css.includes('@keyframes loadingLogoMasuk{0%{opacity:0;')
  && css.includes('animation:loadingNaik .7s ease .1s both')
  && !css.includes('loadingNaik 1.4s ease .85s')
  && !css.includes('loadingNaik 1.4s ease 1.65s'));
cek('latar html mengikuti tema (tanpa kedip putih)',
  css.includes('html{scroll-behavior:smooth;background:var(--bg)}')
  && css.includes('--bg:#0A1424'));
cek('reduced-motion overlay statis tetap',
  css.includes('.loading-bar,.loading-bar i,.loading-text{animation:none!important}'));

// Simulasi fungsi overlay asli (potongan app.js) di VM.
const awal = app.indexOf('const LOADING_MIN_V203');
const akhir = app.indexOf('/* ---------- v1.90');
const segmen = app.slice(awal, akhir);
function buatEl(kelas = []) {
  const set = new Set(kelas);
  return {
    dataset: {}, style: {}, hidden: false, innerHTML: '', parentNode: null,
    classList: {
      add: (...k) => k.forEach(x => set.add(x)),
      remove: (...k) => k.forEach(x => set.delete(x)),
      contains: (k) => set.has(k),
    },
    setAttribute() {}, remove() { if (this.parentNode) this.parentNode.removeChild(this); },
    _set: set,
  };
}
function buatSandbox(daftarOv) {
  const body = { anak: [...daftarOv],
    appendChild(el) { el.parentNode = body; body.anak.push(el); },
    removeChild(el) { body.anak = body.anak.filter(x => x !== el); el.parentNode = null; } };
  daftarOv.forEach(el => { el.parentNode = body; });
  const sandbox = {
    console, setTimeout, clearTimeout, Date, Promise,
    APP_VERSION: 'v2.47', INST: { logo: 'logo-mark-putih.svg', nama_singkat: 'Uji' },
    esc: (s) => String(s), tandaiMasukEksplisitV211() {},
    matchMedia: () => ({ matches: false }),
    window: { matchMedia: () => ({ matches: false }), addEventListener() {}, removeEventListener() {}, innerWidth: 400, innerHeight: 800 },
    document: {
      body,
      getElementById: (id) => id === 'loadingOverlay'
        ? (body.anak.find(x => x.id === 'loadingOverlay') || null) : null,
      querySelectorAll: (s) => s === '#loadingOverlay'
        ? body.anak.filter(x => x.id === 'loadingOverlay') : [],
      createElement: () => buatEl(),
    },
    requestAnimationFrame: () => 0, cancelAnimationFrame() {},
  };
  sandbox.window.matchMedia = sandbox.window.matchMedia;
  vm.createContext(sandbox);
  vm.runInContext(segmen, sandbox);
  return { sandbox, body };
}

// 1) Duplikat overlay -> tersisa satu yang sah.
{
  const a = buatEl(['overlay-sesudah-login-v211']); a.id = 'loadingOverlay';
  const b = buatEl(['overlay-sesudah-login-v211']); b.id = 'loadingOverlay';
  const { sandbox, body } = buatSandbox([a, b]);
  vm.runInContext('tampilkanLoadingSetelahLoginV206();', sandbox);
  cek('simulasi: duplikat overlay dibuang, tersisa satu',
    body.anak.filter(x => x.id === 'loadingOverlay').length === 1);
  cek('simulasi: overlay tampil satu kali berlabel versi',
    a.innerHTML === '' && body.anak[0] === a);
  vm.runInContext('hideLoadingOverlay(true);', sandbox);
  cek('simulasi: paksa melepas overlay dari dokumen',
    body.anak.filter(x => x.id === 'loadingOverlay').length === 0);
}
// 2) Fade berjalan tidak dipotong panggilan failsafe.
{
  const { sandbox, body } = buatSandbox([]);
  vm.runInContext('tampilkanLoadingSetelahLoginV206();', sandbox);
  // Konten siap lama sesudah minimum: fade mulai.
  vm.runInContext('LOADING_MULAI = Date.now() - 4000; hideLoadingOverlay();', sandbox);
  const ov = body.anak.find(x => x.id === 'loadingOverlay');
  cek('simulasi: fade mulai sesudah minimum terpenuhi',
    !!ov && ov.classList.contains('hide'));
  vm.runInContext('hideLoadingOverlay();', sandbox); // failsafe jatuh di tengah fade
  cek('simulasi: failsafe di tengah fade tidak membuang seketika',
    body.anak.some(x => x.id === 'loadingOverlay'));
  await tidur(1000); // v2.58 cadangan buang 900ms
  cek('simulasi: fade selesai lalu overlay dibuang',
    !body.anak.some(x => x.id === 'loadingOverlay'));
}
// 3) Jeda tenang dibatasi mulai+4,3 dtk.
{
  const { sandbox } = buatSandbox([]);
  vm.runInContext('tampilkanLoadingSetelahLoginV206(); LOADING_MULAI = Date.now() - 4000;', sandbox);
  const t0 = Date.now();
  await vm.runInContext('tungguTransisiMasukV245()', sandbox);
  const lama = Date.now() - t0;
  cek('simulasi: jeda tenang menunggu animasi kartu, dibatasi 4,3 dtk',
    lama >= 200 && lama < 700, lama + 'ms');
  vm.runInContext('hideLoadingOverlay(true);', sandbox);
}

// Sandbox boot: login tersaji v2.47 + preload logo ikut tersaji.
const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v245-'));
for (const f of ['server.js', 'hari-libur-skb-2026-2027.json']) cpSync(path.join(akar, f), path.join(dir, f));
for (const d of ['lib', 'db', 'public']) cpSync(path.join(akar, d), path.join(dir, d), { recursive: true });
mkdirSync(path.join(dir, 'data'), { recursive: true });
mkdirSync(path.join(dir, 'uploads'), { recursive: true });
mkdirSync(path.join(dir, 'tools'), { recursive: true });
if (existsSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json')))
  cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'),
    path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
const port = 32445 + Math.floor(Math.random() * 300);
const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v245-rahasia-sandbox' };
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
  cek('sandbox login tersaji', tersaji.length > 0);
  cek('preload logo overlay ikut tersaji',
    tersaji.includes('rel="preload" as="image" href="logo-mark-putih.svg"'));
  cek('tidak ada overlay di markup awal tersaji', !tersaji.includes('id="loadingOverlay"'));
  const m = tersaji.match(/src="(app\.js[^"]*)"/);
  cek('aset app.js ber-cap hash', !!m && /[?&]v=|-[a-f0-9]{6,}/.test(m[1]), m && m[1]);
  if (m) {
    const js = await (await fetch(base + '/' + m[1].replace(/^\//, ''))).text();
    cek('aset tersaji v2.47', js.includes("APP_VERSION = 'v2.63'"));
  }
} finally { anak.kill('SIGKILL'); }

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
