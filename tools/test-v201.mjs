// Uji v2.01 — animasi gulir ringan: kartu .card/.stat di #appView
// yang di bawah layar muncul halus (fade + naik kecil) saat digulir
// masuk, sekali tampil. IntersectionObserver, hanya opacity/
// transform, tanpa library baru, tanpa pendengar scroll.
// prefers-reduced-motion = tanpa animasi. Konten tidak boleh
// hilang bila JS/observer gagal; modal/dropdown/sidebar/login di
// luar cakupan (pemindaian hanya #appView); cetak selalu tampil.
// Tanpa Playwright: statis + simulasi DOM/observer (vm) + server
// sandbox.
// Jalankan dari root salinan uji: node tools/test-v201.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import vm from 'node:vm';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.10';"));
cek('definisi v2.01 di AGENTS.md sesudah v2.00, sebelum Sebelum push',
  agents.indexOf('## Definisi v2.01') > agents.indexOf('## Definisi v2.00')
  && agents.indexOf('## Definisi v2.01') < agents.indexOf('## Sebelum push')
  && agents.includes('IntersectionObserver')
  && agents.includes('prefers-reduced-motion'));
cek('tanpa dependensi baru (package.json tetap 9 dependensi existing)',
  Object.keys(pkg.dependencies).length === 9
  && !JSON.stringify(pkg).match(/gsap|aos|scrollreveal|framer|motion/i));

console.log('== Statis: mekanisme + cakupan + pengaman ==');
const awalBlok = app.indexOf('let GULIR_OBSERVER_V201');
const akhirBlok = app.indexOf('/* ---------- Router ---------- */');
const blok = app.slice(awalBlok, akhirBlok);
cek('blok gulir ada sebelum Router, memakai IntersectionObserver rootMargin -12% threshold 0.05 (v2.04)',
  awalBlok > 0 && akhirBlok > awalBlok
  && blok.includes('new IntersectionObserver')
  && blok.includes("rootMargin: '0px 0px -12% 0px'")
  && blok.includes('threshold: 0.05'));
cek('tanpa pendengar scroll di blok gulir',
  !/addEventListener\(\s*['"]scroll/.test(blok) && !blok.includes('onscroll'));
cek('pemindaian hanya #appView (modal/sidebar/login di luar cakupan), dipanggil dari rapikanUI',
  app.includes("siapkanAnimasiGulirV201(document.getElementById('appView'))")
  && !blok.includes('modalRoot') && !blok.includes('sidebar'));
cek('hanya kartu sepenuhnya di bawah layar yang disiapkan; anim-in dicopot anti-dobel',
  blok.includes('getBoundingClientRect().top < tinggiLayar')
  && blok.includes("classList.remove('anim-in', 'anim-in-1'"));
cek('kartu loading/skeleton + kartu di dalam kartu dilewati',
  blok.includes("classList.contains('loading-logo')")
  && blok.includes("querySelector(':scope > .skeleton')")
  && blok.includes("closest('.card, .stat')"));
cek('sekali tampil: unobserve saat tampil + dataset penanda proses',
  blok.includes('unobserve(el)') && blok.includes('dataset.gulirV201'));
cek('reduced-motion dicek sebelum menyiapkan + pendengar perubahan di tengah sesi',
  blok.includes("matchMedia('(prefers-reduced-motion: reduce)')")
  && blok.includes("addEventListener('change'"));
cek('observer gagal = keadaan siap dibersihkan (konten tidak hilang)',
  blok.includes("querySelectorAll('.gulir-siap:not(.gulir-tampil)')")
  && blok.includes("classList.remove('gulir-siap')"));
cek('CSS siap hanya opacity+transform 36px+scale .97 durasi .7 dtk (v2.04), tampil kembali normal, animation none anti-dobel',
  css.includes('#appView .gulir-siap{opacity:0;transform:translateY(36px) scale(.97);transition:opacity .7s ease,transform .7s cubic-bezier(.2,.7,.3,1);animation:none}')
  && css.includes('#appView .gulir-siap.gulir-tampil{opacity:1;transform:none}'));
cek('CSS reduced-motion + print memaksa kartu tampil apa adanya',
  css.includes('@media(prefers-reduced-motion:reduce){\n  #appView .gulir-siap{opacity:1;transform:none;transition:none;animation:none}')
  && css.includes('#appView .gulir-siap{opacity:1!important;transform:none!important;transition:none!important;animation:none!important}'));
cek('keadaan tersembunyi tidak ada di HTML/CSS statis tanpa JS (gulir-siap hanya ditambah JS)',
  !readFileSync('public/index.html', 'utf8').includes('gulir-siap')
  && (app.match(/classList\.add\('gulir-siap'\)/g) || []).length === 1);

// ---------- simulasi DOM/observer ----------
console.log('== Simulasi: perilaku observer ==');
function buatEl({ kelas = [], top = 0, bottom = 100, indukKartu = false, skeleton = false } = {}) {
  const set = new Set(kelas);
  return {
    dataset: {}, style: {},
    classList: {
      add: (...k) => k.forEach(x => set.add(x)),
      remove: (...k) => k.forEach(x => set.delete(x)),
      contains: (k) => set.has(k),
    },
    parentElement: { closest: () => (indukKartu ? {} : null) },
    querySelector: (s) => (s.includes('.skeleton') && skeleton ? {} : null),
    getBoundingClientRect: () => ({ top, bottom }),
    _set: set,
  };
}
function buatDunia({ kurangGerak = false, adaIO = true, ioMelempar = false } = {}) {
  const dunia = { observer: null, mqPendengar: null, timers: [] };
  class FakeIO {
    constructor(cb, opts) {
      if (ioMelempar) throw new Error('observer gagal');
      this.cb = cb; this.opts = opts; this.diamati = new Set();
      dunia.observer = this;
    }
    observe(el) { this.diamati.add(el); }
    unobserve(el) { this.diamati.delete(el); }
  }
  const mq = { matches: kurangGerak, addEventListener: (ev, fn) => { dunia.mqPendengar = fn; } };
  const sandbox = {
    window: { innerHeight: 800, matchMedia: () => mq },
    matchMedia: () => mq,
    document: { querySelectorAll: () => dunia.siapTersisa || [] },
    setTimeout: (fn, ms) => { dunia.timers.push({ fn, ms }); return dunia.timers.length; },
    console,
  };
  if (adaIO) sandbox.IntersectionObserver = FakeIO;
  vm.createContext(sandbox);
  vm.runInContext(blok, sandbox);
  dunia.siapkan = sandbox.siapkanAnimasiGulirV201;
  dunia.akar = (els) => ({ querySelectorAll: () => els });
  return dunia;
}

// 1) Kartu bawah layar disiapkan, masuk layar tampil sekali.
{
  const d = buatDunia();
  const bawah = buatEl({ kelas: ['card', 'anim-in-2'], top: 1200, bottom: 1400 });
  const terlihat = buatEl({ kelas: ['card', 'anim-in-1'], top: 100, bottom: 300 });
  const statBawah = buatEl({ kelas: ['stat'], top: 900, bottom: 1000 });
  d.siapkan(d.akar([bawah, terlihat, statBawah]));
  cek('kartu bawah layar: gulir-siap + anim-in dicopot + diamati',
    bawah._set.has('gulir-siap') && !bawah._set.has('anim-in-2')
    && d.observer.diamati.has(bawah) && d.observer.diamati.has(statBawah));
  cek('kartu sudah terlihat: tidak disentuh, anim-in utuh, tidak diamati',
    !terlihat._set.has('gulir-siap') && terlihat._set.has('anim-in-1')
    && !d.observer.diamati.has(terlihat));
  d.observer.cb([{ target: bawah, isIntersecting: true, boundingClientRect: { bottom: 700 } }]);
  cek('masuk layar: gulir-tampil + berhenti diamati (sekali tampil)',
    bawah._set.has('gulir-tampil') && !d.observer.diamati.has(bawah));
  d.timers.forEach(t => t.fn());
  cek('sesudah transisi kelas dilepas (hover normal, tanpa picu ulang anim-in)',
    !bawah._set.has('gulir-siap') && !bawah._set.has('gulir-tampil')
    && !bawah._set.has('anim-in-2') && bawah.style.transitionDelay === '');
  d.siapkan(d.akar([bawah, terlihat, statBawah]));
  cek('pemindaian ulang tidak menyembunyikan lagi (dataset penanda)',
    !bawah._set.has('gulir-siap') && !d.observer.diamati.has(bawah));
}
// 2) Terlewati di atas layar + jeda berurutan sebaris.
{
  const d = buatDunia();
  const a = buatEl({ kelas: ['stat'], top: 900, bottom: 1000 });
  const b = buatEl({ kelas: ['stat'], top: 900, bottom: 1000 });
  const c = buatEl({ kelas: ['card'], top: 1500, bottom: 1700 });
  d.siapkan(d.akar([a, b, c]));
  d.observer.cb([
    { target: a, isIntersecting: true, boundingClientRect: { bottom: 750 } },
    { target: b, isIntersecting: true, boundingClientRect: { bottom: 750 } },
    { target: c, isIntersecting: false, boundingClientRect: { bottom: -50 } },
  ]);
  cek('sebaris tampil berurutan jeda 0/70ms (v2.04); terlewati di atas layar ikut tampil',
    a._set.has('gulir-tampil') && b._set.has('gulir-tampil') && c._set.has('gulir-tampil')
    && a.style.transitionDelay === '0ms' && b.style.transitionDelay === '70ms'
    && d.observer.diamati.size === 0);
}
// 3) Pengecualian: nested, loading, skeleton, tab tersembunyi (rect nol).
{
  const d = buatDunia();
  const nested = buatEl({ kelas: ['card'], top: 1200, indukKartu: true });
  const loading = buatEl({ kelas: ['card', 'loading-logo'], top: 1200 });
  const skel = buatEl({ kelas: ['card'], top: 1200, skeleton: true });
  const tabSembunyi = buatEl({ kelas: ['card'], top: 0, bottom: 0 });
  d.siapkan(d.akar([nested, loading, skel, tabSembunyi]));
  cek('nested/loading/skeleton/tab tersembunyi: tidak disembunyikan, tidak diamati',
    [nested, loading, skel, tabSembunyi].every(el => !el._set.has('gulir-siap'))
    && d.observer.diamati.size === 0);
}
// 4) Reduced motion: tidak ada yang disiapkan.
{
  const d = buatDunia({ kurangGerak: true });
  const el = buatEl({ kelas: ['card', 'anim-in-1'], top: 1200 });
  d.siapkan(d.akar([el]));
  cek('prefers-reduced-motion: tanpa observer, kartu tampil apa adanya',
    d.observer === null && !el._set.has('gulir-siap') && el._set.has('anim-in-1'));
}
// 5) Tanpa IntersectionObserver / observer melempar: konten tidak hilang.
{
  const d = buatDunia({ adaIO: false });
  const el = buatEl({ kelas: ['card'], top: 1200 });
  d.siapkan(d.akar([el]));
  cek('tanpa IntersectionObserver: tidak ada yang disembunyikan',
    !el._set.has('gulir-siap'));
}
{
  const d = buatDunia({ ioMelempar: true });
  const el = buatEl({ kelas: ['card'], top: 1200 });
  let akarPalsu = { querySelectorAll: (s) => (s.includes('gulir-siap') ? [el] : [el]) };
  el._set.add('gulir-siap'); // seolah terlanjur disiapkan sebelum gagal
  d.siapkan(akarPalsu);
  cek('observer melempar: keadaan siap dibersihkan, konten tampil',
    !el._set.has('gulir-siap'));
}
// 6) Reduced-motion diaktifkan di tengah sesi: yang menunggu langsung tampil.
{
  const d = buatDunia();
  const el = buatEl({ kelas: ['card'], top: 1200, bottom: 1400 });
  d.siapkan(d.akar([el]));
  d.siapTersisa = [el];
  cek('pendengar perubahan reduced-motion terpasang', typeof d.mqPendengar === 'function');
  d.mqPendengar({ matches: true });
  cek('reduced-motion tengah sesi: kartu menunggu langsung tampil + lepas amatan',
    el._set.has('gulir-tampil') && !d.observer.diamati.has(el));
}

// ---------- server sandbox ----------
console.log('== Server sandbox: berkas tersaji ==');
const akar = process.cwd();
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v201-'));
  for (const f of ['server.js', 'hari-libur-skb-2026-2027.json']) cpSync(path.join(akar, f), path.join(dir, f));
  for (const d of ['lib', 'db', 'public']) cpSync(path.join(akar, d), path.join(dir, d), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'), path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  return dir;
}
async function jalankanServer(dir) {
  const port = 34301 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v201', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 240000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null) throw new Error('server uji mati:\n' + keluaran.slice(-2000));
    try { const r = await fetch(base + '/'); if (r.ok) break; } catch (e) { /* belum siap */ }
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
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const appSaji = await (await fetch(sv.base + '/app.js')).text();
  cek('app.js tersaji v2.03 + mekanisme gulir',
    appSaji.includes("const APP_VERSION = 'v2.10';")
    && appSaji.includes('siapkanAnimasiGulirV201')
    && appSaji.includes('IntersectionObserver'));
  const cssSaji = await (await fetch(sv.base + '/style.css')).text();
  cek('style.css tersaji aturan gulir + print/reduced-motion',
    cssSaji.includes('#appView .gulir-siap')
    && cssSaji.includes('@media print'));
  const login = await fetch(sv.base + '/');
  cek('halaman login tetap tersaji (tanpa gulir-siap statis)',
    login.ok && !(await login.text()).includes('gulir-siap'));
} finally {
  await sv.berhenti();
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
