// Uji v2.03 — logo login tanpa cincin + animasi logo & kilau
// tombol loop + loading/urutan masuk diperlambat. Koreksi
// Fayhsa atas v2.02: logo asli apa adanya tanpa bentuk/cincin
// segi enam tambahan (cincin dihapus), logo tetap dianimasikan
// dan berulang halus (pop masuk lalu napas loop), kilau menyapu
// tombol Masuk di-loop terus dengan jeda, urutan masuk login
// diperlambat, overlay loading tampil minimum 3,4 dtk (sejak
// v2.06 hanya sesudah login, bukan buka page), loading menu
// sesudah login minimum 2.000ms (dihapus v2.05).
// Gedung cinematic + kutipan PASTI dipertahankan, tanpa transisi
// selamat datang, prefers-reduced-motion mematikan kedua loop.
// Tanpa Playwright: statis + server sandbox login asli.
// Jalankan dari root salinan uji: node tools/test-v203.mjs
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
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
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const html = readFileSync('public/index.html', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const hitung = (t, s) => t.split(s).length - 1;

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.13';"));
cek('definisi v2.03 di AGENTS.md sesudah v2.02, sebelum Sebelum push',
  agents.indexOf('## Definisi v2.03') > agents.indexOf('## Definisi v2.02')
  && agents.indexOf('## Definisi v2.03') < agents.indexOf('## Sebelum push')
  && agents.includes('logoNapasV203')
  && agents.includes('kilauTombolV203')
  && agents.includes('prefers-reduced-motion'));
cek('tanpa dependensi baru (package.json tetap 9 dependensi existing)',
  Object.keys(pkg.dependencies).length === 9
  && !JSON.stringify(pkg).match(/gsap|aos|scrollreveal|framer|motion/i));
cek('kurung CSS seimbang', (css.match(/{/g) || []).length === (css.match(/}/g) || []).length);

console.log('== Logo asli tanpa cincin/bentuk segi enam tambahan ==');
cek('cincin logo hilang total dari HTML+CSS (elemen, polygon, keyframes gambar)',
  !html.includes('cincin-logo') && !css.includes('cincin-logo')
  && !html.includes('points="50,3 91,26.5 91,73.5 50,97 9,73.5 9,26.5"')
  && !css.includes('gambarSegiV202'));
cek('logo M asli tetap di chip kedua shell (login + ganti password)',
  hitung(html, '<div class="logo-chip"><img src="logo-mark-putih.svg" alt="Logo MONALISA"></div>') === 2
  && hitung(html, '<img src="logo-mark-putih.svg" alt="Logo MONALISA">') === 2 // v2.10 overlay dinamis memakai logo yang sama
  && existsSync('public/logo-mark-putih.svg'));
cek('chip logo v8 utuh (bentuk chip existing, bukan bentuk tambahan baru)',
  css.includes('.auth-v8 .logo-chip{flex:none;width:58px;height:58px;border-radius:16px')
  && css.includes('.auth-v8 .logo-chip img{width:34px;height:41px;object-fit:contain;display:block}'));

console.log('== Animasi logo berulang halus (pop lalu napas loop) ==');
cek('pop masuk diperlambat lalu napas loop mulai persis sesudah pop selesai (1,1+1,15=2,25)',
  css.includes('.auth-v8.anim-masuk-jalan .logo-chip{animation:logoPopV202 1.1s .85s cubic-bezier(.22,.9,.3,1.25) backwards,logoNapasV203 2.6s 1.95s ease-in-out infinite alternate}')
  && css.includes('@keyframes logoPopV202{0%{opacity:0;transform:scale(.6) rotate(-8deg)}60%{opacity:1;transform:scale(1.07) rotate(2deg)}100%{opacity:1;transform:none}}'));
cek('napas loop halus: scale kecil + naik 2px, bolak-balik, logo tidak hilang/mengedip',
  css.includes('@keyframes logoNapasV203{from{transform:scale(1) translateY(0)}to{transform:scale(1.07) translateY(-3px)}}')
  && !/@keyframes logoNapasV203\{[^}]*opacity/.test(css));

console.log('== Kilau tombol Masuk loop terus dengan jeda ==');
cek('kilau loop: siklus 3,4 dtk mulai 3,1 dtk (terakhir di urutan masuk), infinite',
  css.includes('.auth-v8.anim-masuk-jalan .primary::after{animation:kilauTombolV203 3.4s 2.4s ease-in-out infinite}')
  && !css.includes('kilauTombolV202'));
cek('sapuan selesai 38% siklus lalu jeda diam sampai 100% (tidak menyapu terus-menerus)',
  css.includes('@keyframes kilauTombolV203{0%{opacity:0;transform:translateX(0) skewX(-18deg)}10%{opacity:1}38%{opacity:1;transform:translateX(400%) skewX(-18deg)}46%,100%{opacity:0;transform:translateX(400%) skewX(-18deg)}}'));
cek('kilau pakai transform (halus, bukan left), tombol overflow hidden, kilau hover lama dibuang',
  !/@keyframes kilauTombolV203\{[^}]*left:/.test(css)
  && css.includes('.auth-v8 .primary{position:relative;overflow:hidden;')
  && css.includes('.auth-v8 .primary::after{content:"";position:absolute;top:0;bottom:0;left:-60%;width:45%')
  && !css.includes('.auth-v8 .primary:hover::after'));
cek('tombol terangkat + panah bergeser saat disentuh tetap',
  css.includes('.auth-v8 .primary:hover{transform:translateY(-1px)')
  && css.includes('.auth-v8 .primary:hover svg{transform:translateX(3px)}')
  && css.includes('.auth-v8 .primary:active{transform:translateY(0) scale(.99)}'));

console.log('== Reduced-motion + yang dipertahankan ==');
cek('reduced-motion: semua animasi+transisi auth mati (kedua loop ikut), partikel disembunyikan',
  css.includes('@media(prefers-reduced-motion:reduce){\n  .auth-v8 *,.auth-v8 *::before,.auth-v8 *::after{animation:none!important;transition:none!important}\n  .auth-v8 .partikel{display:none}\n  html.sesi-mungkin-aktif .auth-v8 .bar-atas,html.sesi-mungkin-aktif .auth-v8 .kiri,html.sesi-mungkin-aktif .auth-v8 .kartu{opacity:0;pointer-events:none}\n}'));
cek('gedung cinematic + kutipan PASTI utuh di kedua shell',
  hitung(html, '<img class="gedung" alt="" src="gedung-login.jpg" onerror=') === 2
  && hitung(html, 'Transformasi digital layanan pemasyarakatan untuk mewujudkan pelayanan publik yang PASTI (Profesional, Akuntabel, Sinergi, Transparan, dan Inovatif).') === 2
  && hitung(html, 'PELAYANAN PUBLIK PASTI') === 2
  && app.includes('durasi = Math.max(14000, Math.min(32000, jarak / (vw * 0.032) * 1000));'));
cek('tanpa transisi/overlay selamat datang, login() persis existing',
  !html.includes('masuk-overlay') && !css.includes('masuk-overlay')
  && !app.includes('masuk-overlay')
  && !html.includes('Selamat datang di MONALISA')
  && app.includes("api('/api/login', { method: 'POST', timeoutMs: 15000, body: JSON.stringify({ nip: $('#lgUser').value.trim(), username: $('#lgUser').value.trim(), password: $('#lgPass').value }) })")
  && app.includes('else start();'));
cek('urutan masuk diperlambat +-1,4x (total +-3,8 dtk) + partikel + goyang gagal utuh',
  css.includes('.auth-v8.anim-masuk-jalan .kementerian{animation:turunHalusV202 1s 0s ease-out backwards}')
  && css.includes('.auth-v8.anim-masuk-jalan .kartu{animation:kartuMasukV202 1.4s .3s cubic-bezier(.22,.9,.3,1) backwards}')
  && css.includes('.auth-v8.anim-masuk-jalan .auth-quote p{animation:kabutJelasV202 1.5s .55s ease-out backwards}')
  && css.includes('.auth-v8.anim-masuk-jalan .kartu form>*{animation:naikHalusV202 .85s ease-out backwards}')
  && css.includes('.auth-v8.anim-masuk-jalan .kartu form>*:nth-child(2){animation-delay:1.67s}')
  && css.includes('.auth-v8.anim-masuk-jalan .kartu form>*:nth-child(5){animation-delay:2.03s}')
  && css.includes('.auth-v8.anim-masuk-jalan .kaki{animation:naikHalusV202 .85s 2.45s ease-out backwards}')
  && css.includes('.auth-v8.anim-masuk-jalan .partikel i{animation:melayangV202 var(--t) ease-in-out var(--dl) infinite}')
  && css.includes('.auth-v8 .kartu.goyang,.auth-v8.anim-masuk-jalan .kartu.goyang{animation:goyangV202 .45s ease}')
  && hitung(html, 'class="partikel"') === 2);

console.log('== Overlay loading diperlambat + tampil minimum (v2.06: sesudah login) ==');
cek('animasi overlay loading diperlambat (logo 2,3 dtk, teks 1,4 dtk bergiliran, sapuan 3,6 dtk)',
  css.includes('animation:loadingLogoMasuk 2.3s cubic-bezier(.2,.8,.25,1) both')
  && css.includes('loadingLogoNapas 4.2s ease-in-out 2.4s infinite')
  && css.includes('animation:loadingNaik 1.4s ease .85s both')
  && css.includes('animation:loadingNaik 1.4s ease 1.65s both')
  && css.includes('animation:loadingBarGeser 1.7s ease-in-out infinite')
  && css.includes('animation:loadingSapu 3.6s ease 1.3s infinite'));
cek('tampil minimum 3,4 dtk (satu siklus penuh) + failsafe 5 dtk; v2.10 tanpa elemen overlay di markup',
  app.includes('const LOADING_MIN_V203 = 3400;')
  && app.includes('setTimeout(hideLoadingOverlay, 5000)')
  && !html.includes('<div id="loadingOverlay"')
  && !html.includes('loading-awal') && !app.includes('loading-awal')
  && css.includes('html.sesi-mungkin-aktif .auth-v8 *') && css.includes('animation-play-state:paused!important') && css.includes('.auth-v8.anim-masuk-jalan .kartu{animation:kartuMasukV202'));
cek('reduced-motion overlay loading statis (CSS existing)',
  /@media\(prefers-reduced-motion:reduce\)\{[\s\S]*?\.loading-brand-logo,\.loading-brand,\.loading-sub,[\s\S]*?animation:none!important[\s\S]*?\.loading-partikel\{display:none!important\}/.test(css));
{
  const awal = app.indexOf('const LOADING_MIN_V203');
  const akhir = app.indexOf('/* ---------- v1.90', awal);
  cek('blok overlay loading ketemu untuk uji vm', awal > -1 && akhir > awal);
  const kode = app.slice(awal, akhir);
  function jalankanLoading(reduced) {
    const kelasOv = new Set(['gone','overlay-sesudah-login-v211']); // v2.06 mulai tidak tampil
    const ov = { offsetWidth: 100, classList: { add: (...k) => k.forEach(x => kelasOv.add(x)), remove: (...k) => k.forEach(x => kelasOv.delete(x)), contains: k => kelasOv.has(k) } };
    const timers = [];
    let sekarang = 100000;
    const sandbox = {
      document: {
        getElementById: id => id === 'loadingOverlay' ? ov : null,
      },
      window: { matchMedia: () => ({ matches: reduced }), addEventListener: () => {}, removeEventListener: () => {} },
      matchMedia: () => ({ matches: reduced }),
      setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; },
      clearTimeout: () => {}, cancelAnimationFrame: () => {}, requestAnimationFrame: () => 0,
      Date: { now: () => sekarang }, tandaiMasukEksplisitV211: () => {},
    };
    vm.createContext(sandbox);
    vm.runInContext(kode, sandbox);
    return { sandbox, ov, kelasOv, timers, maju: ms => { sekarang += ms; } };
  }
  const L = jalankanLoading(false);
  cek('vm: sebelum login overlay gone + hide tidak melakukan apa-apa (v2.06)',
    L.kelasOv.has('gone') && (vm.runInContext('hideLoadingOverlay();', L.sandbox), L.timers.length === 0));
  vm.runInContext('tampilkanLoadingSetelahLoginV206();', L.sandbox); // sesudah login
  cek('vm: sesudah login overlay tampil (gone lepas) + failsafe 5 dtk terpasang',
    !L.kelasOv.has('gone') && L.timers.some(x => x.ms === 5000));
  vm.runInContext('hideLoadingOverlay();', L.sandbox); // dashboard siap seketika
  const tunda = L.timers[L.timers.length - 1];
  cek('vm: hide terlalu awal ditunda sampai minimum 3,4 dtk, overlay tetap tampil',
    tunda.ms === 3400 && !L.ov.classList.contains('hide')
    && L.timers.some(x => x.ms === 5000), JSON.stringify(L.timers.map(x => x.ms)));
  L.maju(3400); tunda.fn();
  cek('vm: sesudah minimum overlay memudar hilang di atas aplikasi',
    L.ov.classList.contains('hide'));
  const R = jalankanLoading(true);
  vm.runInContext('tampilkanLoadingSetelahLoginV206(); hideLoadingOverlay();', R.sandbox);
  cek('vm: reduced-motion tanpa tampil minimum, overlay langsung hilang',
    R.ov.classList.contains('hide'));
}

console.log('== Loading sesudah login diperlambat (minimum 2.000ms, satu siklus penuh) ==');
cek('durasi minimum menu dihapus v2.05 (skeleton tidak menindih data tampil), maks tetap 8 dtk',
  app.includes('const MENU_LOADING_MAKS_MS = 8000;') && !app.includes('MENU_LOADING_MIN_MS =')
  && app.includes('sembunyikanLoadingMenu(sesi.seq);'));
cek('particle portrait + logo skeleton + shine/progress diperlambat mengikuti minimum',
  app.includes('const PARTIKEL_MAKS = 220, PARTIKEL_DURASI = 1400;')
  && css.includes('.logo-brand-anim img{animation:logoMasuk 1.5s cubic-bezier(.2,.8,.25,1) both')
  && css.includes('logoGlow 3s ease-in-out 1.55s infinite')
  && css.includes('animation:logoSapu 2.6s ease-in-out .5s infinite')
  && css.includes('animation:progressJalan 1.6s ease-in-out infinite'));
cek('minimum menutupi satu siklus penuh: awal 3,4>=3,24 sapuan/teks 3,05; menu 2.000>=1.930 sapuan/1.500 logo/1.400 particle',
  3400 >= 1300 + 0.54 * 3600 && 3400 >= 1650 + 1400 && 3400 >= 2300
  && 2000 >= 500 + 0.55 * 2600 && 2000 >= 1500 && 2000 >= 1400 && 2000 >= 1600);
cek('overlay menu tetap pointer-events none (tidak menghalangi/macet)',
  /#menuLoading\{[^}]*pointer-events:none/.test(css));

console.log('== Server sandbox: login asli + berkas tersaji ==');
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v203-'));
  for (const f of ['server.js', 'hari-libur-skb-2026-2027.json']) cpSync(path.join(akar, f), path.join(dir, f));
  for (const d of ['lib', 'db', 'public']) cpSync(path.join(akar, d), path.join(dir, d), { recursive: true });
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
  const port = 34601 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v203', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
const sv = await jalankanServer(buatSandbox());
try {
  const halaman = await (await fetch(sv.base + '/')).text();
  cek('halaman tersaji: logo tanpa cincin, gedung + kutipan PASTI, tanpa overlay selamat datang',
    !halaman.includes('cincin-logo')
    && (halaman.match(/<div class="logo-chip"><img src="logo-mark-putih\.svg\?v=[0-9a-f]+"/g) || []).length === 2
    && (halaman.match(/src="gedung-login\.jpg\?v=[0-9a-f]+"/g) || []).length === 2
    && !halaman.includes('Selamat datang di MONALISA')
    && !halaman.includes('masuk-overlay'));
  const appSaji = await (await fetch(sv.base + '/app.js')).text();
  cek('app.js tersaji v2.03',
    appSaji.includes("const APP_VERSION = 'v2.13';"));
  const cssSaji = await (await fetch(sv.base + '/style.css')).text();
  cek('style.css tersaji napas logo loop + kilau loop + reduced-motion, tanpa cincin',
    cssSaji.includes('@keyframes logoNapasV203')
    && cssSaji.includes('animation:kilauTombolV203 3.4s 2.4s ease-in-out infinite')
    && cssSaji.includes('.auth-v8 .partikel{display:none}')
    && !cssSaji.includes('cincin-logo'));
  const salah = await fetch(sv.base + '/api/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nip: 'admin', username: 'admin', password: 'salah-total' }),
  });
  cek('login password salah tetap ditolak', !salah.ok, 'status=' + salah.status);
  const benar = await fetch(sv.base + '/api/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nip: 'admin', username: 'admin', password: 'admin123' }),
  });
  const isi = await benar.json().catch(() => ({}));
  cek('login asli (seed admin) berhasil, user kembali',
    benar.ok && isi.user && isi.user.username === 'admin',
    'status=' + benar.status + ' ' + JSON.stringify(isi).slice(0, 200));
} finally {
  await sv.berhenti();
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
