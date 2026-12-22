// Uji v2.10 — loading awal dihapus: tidak ada elemen overlay di
// markup/CSS awal, form login beranimasi sejak cat pertama,
// overlay lahir dinamis hanya sesudah Masuk/ganti password
// eksplisit lalu dibuang dari dokumen, boot sesi aktif tanpa
// overlay + tanpa kedip form (penanda perangkat), logout/sesi
// berakhir kembali ke form tanpa loading awal. Fayhsa 19 Des 2026.
// Tanpa Playwright: statis + vm + server sandbox.
// Jalankan dari root salinan uji: node tools/test-v210.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, rmSync } from 'node:fs';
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
const srv = readFileSync('server.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const html = readFileSync('public/index.html', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.10',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.88';"));
cek('definisi v2.10 di arsip sesudah v2.09, sebelum Sebelum push',
  agents.indexOf('## Definisi v2.10') > agents.indexOf('## Definisi v2.09')
  && agents.indexOf('## Definisi v2.10') < agents.indexOf('## Sebelum push')
  && agents.includes('Loading awal dihapus'));
cek('dependensi 10 termasuk sharp v2.59',
  Object.keys(pkg.dependencies).length === 10 && !!pkg.dependencies.sharp);
cek('kurung CSS seimbang',
  (css.match(/{/g) || []).length === (css.match(/}/g) || []).length);

console.log('== Statis: tidak ada loading di awal page ==');
cek('markup awal tanpa elemen overlay/loading apa pun',
  !html.includes('<div id="loadingOverlay"')
  && !html.includes('class="loading-stage"')
  && !html.includes('Memuat aplikasi...')
  && !html.includes('loading-versi'));
cek('form login beranimasi dari markup, tanpa gerbang siap',
  html.includes('<section id="loginView" class="auth-v8 anim-masuk-jalan">')
  && html.includes('<section id="changePwView" class="auth-v8 hidden">')
  && !html.includes('anim-masuk-siap'));
cek('CSS tanpa gerbang opacity form; hanya penanda sesi menyembunyikan sesaat',
  !css.includes('.auth-v8.anim-masuk-siap .bar-atas,.auth-v8.anim-masuk-siap .kiri,.auth-v8.anim-masuk-siap .kartu{opacity:0')
  && !css.includes('lepasGerbangAuthV207')
  && css.includes('html.sesi-mungkin-aktif .auth-v8 .bar-atas,html.sesi-mungkin-aktif .auth-v8 .kiri,html.sesi-mungkin-aktif .auth-v8 .kartu{opacity:0;pointer-events:none}'));
cek('penanda sesi dibaca di head sebelum CSS; dipasang/dihapus app.js',
  html.indexOf("localStorage.getItem('monalisa-sesi')") < html.indexOf('href="style.css"')
  && app.includes("const SESI_PENANDA_V210 = 'monalisa-sesi';")
  && (app.match(/tandaiSesiMungkinAktifV210\(true\)/g) || []).length >= 3
  && (app.match(/tandaiSesiMungkinAktifV210\(false\)/g) || []).length >= 3);
cek('noscript: form terlihat penuh tanpa JS, tanpa overlay',
  html.includes('<noscript><style>.auth-v8 .bar-atas,.auth-v8 .kiri,.auth-v8 .kartu{opacity:1!important;pointer-events:auto!important;animation:none!important}</style></noscript>'));
cek('bfcache buang sisa overlay + putar ulang animasi, tanpa timer duplikat (v2.16)',
  !html.includes('setTimeout(tampilkanLogin,800);')
  && html.includes("window.addEventListener('pageshow'")
  && html.includes('ov.parentNode.removeChild(ov)')
  && html.indexOf('function tampilkanLogin()') < html.indexOf('vendor/dayjs.min.js')
  && !html.includes('penjaga overlay mandiri'));
cek('overlay hanya lahir dari tampilkan sesudah login eksplisit',
  app.includes('function buatOverlayLoadingV210()')
  && app.includes('if (!ov) ov = buatOverlayLoadingV210();')
  && app.includes('if (dariLogin) tampilkanLoadingSetelahLoginV206();')
  && (app.match(/start\(true\);/g) || []).length === 2
  && app.includes('else start(); // v2.08 sesi aktif: langsung aplikasi, TANPA overlay loading awal')
  && (app.match(/buatOverlayLoadingV210\(\)/g) || []).length === 2);
cek('hide membuang elemen dari dokumen (bukan menyembunyikan)',
  app.includes('const buangOverlayV210')
  && app.includes('if (ov.parentNode) ov.parentNode.removeChild(ov);')
  && app.includes('if (paksa) { buangOverlayV210(); return; }'));
cek('boot tanpa timer gerbang; animasi diulang kecuali sudah mengetik (v2.16)',
  !app.includes('tundaLoginV206')
  && app.includes('function putarUlangAnimasiLoginBootV212()')
  && app.includes('putarUlangAnimasiLoginBootV212(); // v2.12'));
cek('minimum 3,4 dtk + failsafe app.js 5 detik + lepas CSS 6 detik tetap',
  app.includes('const LOADING_MIN_V203 = 3400;')
  && app.includes('LOADING_FAILSAFE = setTimeout(hideLoadingOverlay, 5000);')
  && (css.match(/#loadingOverlay:not\(\.gone\)\{animation:lepasOverlayV207 \.01s linear 6s forwards\}/g) || []).length === 2);
cek('gedung/kutipan PASTI/logo loop/kilau tombol/reduced-motion utuh',
  html.includes('PASTI (Profesional, Akuntabel, Sinergi, Transparan, dan Inovatif)')
  && css.includes('kilauTombolV203') && css.includes('logoMelayangV215')
  && app.includes('mulaiPanGedungLoginV190')
  && css.includes('@media(prefers-reduced-motion:reduce)'));
cek('Pernyataan Kesanggupan tetap hilang; spesimen + label bimbingan utuh',
  !html.includes('Pernyataan Kesanggupan Klien')
  && app.includes('spesimenCanvas')
  && app.includes('Aktif Bimbingan') && app.includes('Belum Aktif Bimbingan'));
cek('server: cap aset + versi kaki login + no-store, tanpa loading-versi',
  srv.includes('const asetBerversi = [')
  && srv.includes('versiAplikasi')
  && !srv.includes('loading-versi')
  && srv.includes('no-store, no-cache, must-revalidate'));

console.log('== Perilaku vm: overlay dinamis lahir + dibuang ==');
{
  const awal = app.indexOf('const LOADING_MIN_V203');
  const akhir = app.indexOf('/* ---------- v1.90', awal);
  const kode = app.slice(awal, akhir);
  function jalankan() {
    const els = {};
    const timers = [];
    const buatEl = () => {
      const kelas = new Set();
      return { kelas, offsetWidth: 100, hidden: false, style: {}, dataset: {},
        innerHTML: '', id: '', parentNode: null,
        setAttribute() {},
        classList: { add: (...k) => k.forEach(x => kelas.add(x)),
          remove: (...k) => k.forEach(x => kelas.delete(x)),
          contains: k => kelas.has(k) } };
    };
    const body = { appendChild(el) { el.parentNode = body; els[el.id] = el; },
      removeChild(el) { delete els[el.id]; el.parentNode = null; } };
    const sandbox = {
      document: { getElementById: id => els[id] || null,
        querySelectorAll: () => [], createElement: () => buatEl(), body },
      window: { matchMedia: () => ({ matches: false }), innerWidth: 400,
        innerHeight: 800, addEventListener: () => {}, removeEventListener: () => {} },
      matchMedia: () => ({ matches: false }),
      setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; },
      clearTimeout: () => {}, requestAnimationFrame: () => 1,
      cancelAnimationFrame: () => {}, Date, console,
      esc: s => String(s ?? ''), APP_VERSION: 'v2.10', tandaiMasukEksplisitV211: () => {},
      INST: { nama_singkat: 'Bapas Contoh', logo: null },
    };
    vm.createContext(sandbox);
    vm.runInContext(kode + '\n;globalThis.__api={tampilkanLoadingSetelahLoginV206,hideLoadingOverlay,hidden:()=>LOADING_HIDDEN,mundurkan:()=>{LOADING_MULAI=Date.now()-4000;LOADING_TUNDA=null;}};', sandbox);
    return { els, timers, api: sandbox.__api };
  }
  const A = jalankan();
  cek('vm awal page: tidak ada elemen overlay', !A.els.loadingOverlay && A.api.hidden() === true);
  A.api.tampilkanLoadingSetelahLoginV206();
  cek('vm sesudah Masuk: overlay lahir dinamis + isi lengkap + versi',
    !!A.els.loadingOverlay
    && A.els.loadingOverlay.innerHTML.includes('Memuat aplikasi...')
    && A.els.loadingOverlay.innerHTML.includes('v2.10')
    && A.els.loadingOverlay.innerHTML.includes('logo-mark-putih.svg')
    && Number(A.els.loadingOverlay.dataset.sengaja) > 0
    && A.api.hidden() === false);
  A.api.hideLoadingOverlay(true);
  cek('vm hide paksa (logout/sesi berakhir): elemen dibuang dari dokumen',
    !A.els.loadingOverlay && A.api.hidden() === true);
  // Fade normal: sesudah 650ms elemen dibuang juga.
  const B = jalankan();
  B.api.tampilkanLoadingSetelahLoginV206();
  B.api.hideLoadingOverlay(); // minimum belum lewat: ditunda
  const tunda = B.timers.find(t => t.ms > 3000);
  cek('vm minimum 3,4 dtk dijaga sebelum fade', !!tunda);
  B.api.mundurkan(); // minimum 3,4 dtk dianggap sudah lewat
  B.api.hideLoadingOverlay();
  const fade = B.timers.filter(t => t.ms === 650).pop();
  if (fade) fade.fn();
  cek('vm fade selesai: elemen dibuang, tidak tersisa tersembunyi',
    !B.els.loadingOverlay && B.api.hidden() === true);
}

console.log('== Perilaku vm: failsafe inline + bfcache ==');
{
  const m = html.match(/<script>\(function\(\)\{\nfunction tampilkanLogin\(\)[\s\S]*?\}\)\(\);<\/script>/);
  cek('skrip failsafe inline v2.10 ditemukan utuh', !!m);
  const buatEl = (kelas) => {
    const s = new Set(kelas);
    return { classList: { contains: c => s.has(c),
      add: (...cs) => cs.forEach(c => s.add(c)),
      remove: (...cs) => cs.forEach(c => s.delete(c)) },
      _set: s, offsetWidth: 100, parentNode: null };
  };
  const jalankan = (els, sesiKelas) => {
    let pageshowFn = null, timer = null;
    const rootKelas = new Set(sesiKelas ? ['sesi-mungkin-aktif'] : []);
    const ctx = vm.createContext({
      document: { getElementById: id => els[id] || null,
        documentElement: { classList: { contains: c => rootKelas.has(c),
          remove: c => rootKelas.delete(c) } } },
      window: { addEventListener: (ev, fn) => { if (ev === 'pageshow') pageshowFn = fn; } },
      setTimeout: (fn, ms) => { timer = { fn, ms }; return 1; },
      console,
    });
    vm.runInContext(m[0].replace(/^<script>|<\/script>$/g, ''), ctx);
    return { pageshowFn, timer, rootKelas };
  };
  // Tanpa penanda: form sudah tampil, failsafe tidak mengutak-atik animasi.
  let els = { loginView: buatEl(['auth-v8', 'anim-masuk-jalan']),
    appShell: buatEl(['hidden']), changePwView: buatEl(['hidden']) };
  let j = jalankan(els, false);
  j.pageshowFn({ persisted: true });
  cek('vm tanpa penanda bfcache: form tampil, animasi diputar ulang (v2.16)',
    j.timer === null && els.loginView._set.has('anim-masuk-jalan'));
  // Penanda ada tapi app.js mati: form ditampilkan + animasi dari awal.
  els = { loginView: buatEl(['auth-v8', 'anim-masuk-jalan']),
    appShell: buatEl(['hidden']), changePwView: buatEl(['hidden']) };
  j = jalankan(els, true);
  j.pageshowFn({ persisted: true });
  cek('vm penanda bfcache: penanda lepas, form tampil beranimasi',
    !j.rootKelas.has('sesi-mungkin-aktif')
    && els.loginView._set.has('anim-masuk-jalan'));
  // Sesi aktif sudah masuk aplikasi: failsafe tidak mengganggu.
  els = { loginView: buatEl(['hidden']), appShell: buatEl([]),
    changePwView: buatEl(['hidden']) };
  j = jalankan(els, true);
  j.pageshowFn({ persisted: true });
  cek('vm aplikasi tampil: pageshow diam', j.rootKelas.has('sesi-mungkin-aktif'));
  // bfcache dengan sisa overlay sesudah login: dibuang.
  const ov = buatEl([]);
  let dibuang = false;
  ov.parentNode = { removeChild: () => { dibuang = true; } };
  els = { loginView: buatEl(['auth-v8', 'anim-masuk-jalan']),
    appShell: buatEl(['hidden']), changePwView: buatEl(['hidden']),
    loadingOverlay: ov };
  j = jalankan(els, false);
  j.pageshowFn({ persisted: true });
  cek('vm bfcache: sisa overlay dibuang, form tampil', dibuang);
}

console.log('== Server sandbox ==');
function buatSandbox(tanpaGedung) {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v210-'));
  for (const f of ['server.js', 'hari-libur-skb-2026-2027.json'])
    cpSync(path.join(akar, f), path.join(dir, f));
  for (const d of ['lib', 'db', 'public'])
    cpSync(path.join(akar, d), path.join(dir, d), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'),
    path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  if (tanpaGedung) rmSync(path.join(dir, 'public', 'gedung-login.jpg'), { force: true });
  return dir;
}
async function jalankanServer(dir) {
  const port = 33210 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'dummy-uji-v210', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.MONALISA_MODE_SIMULASI;
  delete env.MONALISA_CONFIG_INSTANSI;
  const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 240000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null) throw new Error('server uji mati:\n' + keluaran.slice(-2000));
    try { const r = await fetch(base + '/'); if (r.ok) break; } catch (e) {}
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
const sv = await jalankanServer(buatSandbox(false));
try {
  const rHal = await fetch(sv.base + '/');
  const halaman = await rHal.text();
  cek('halaman tersaji: tanpa elemen loading, form langsung, versi v2.10 di kaki login',
    !halaman.includes('<div id="loadingOverlay"')
    && !halaman.includes('Memuat aplikasi...')
    && halaman.includes('<section id="loginView" class="auth-v8 anim-masuk-jalan">')
    && halaman.includes('data-app-version aria-label="Versi aplikasi">v2.16</span>')
    && halaman.includes('id="lgUser"'));
  cek('halaman: aset awal berversi cap + header no-store',
    /style\.css\?v=[0-9a-f]+/.test(halaman) && /app\.js\?v=[0-9a-f]+/.test(halaman)
    && String(rHal.headers.get('cache-control') || '').includes('no-store'));
  const rApp = await fetch(sv.base + '/app.js?v=123');
  cek('app.js tersaji v2.10 + overlay dinamis + no-store',
    (await rApp.text()).includes("const APP_VERSION = 'v2.88';")
    && String(rApp.headers.get('cache-control') || '').includes('no-store'));
  const rFallback = await fetch(sv.base + '/jalur-tak-dikenal');
  const fb = await rFallback.text();
  cek('fallback: index sama tanpa elemen loading + v2.10',
    rFallback.ok && !fb.includes('<div id="loadingOverlay"')
    && !fb.includes('{{INSTANSI') && fb.includes('v2.16'));
  const rMe = await fetch(sv.base + '/api/me');
  cek('belum login: /api/me 401 (form login yang tampil)', rMe.status === 401);
  const rLogin = await fetch(sv.base + '/api/login', { method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'admin123' }) });
  const cookie = (rLogin.headers.getSetCookie ? rLogin.headers.getSetCookie() : [])
    .map(c => String(c).split(';')[0]).join('; ');
  const bodyLogin = await rLogin.json().catch(() => ({}));
  cek('login admin sandbox berhasil (jalur sesudah login sah)',
    rLogin.ok && !!(bodyLogin.user && bodyLogin.user.id), JSON.stringify(bodyLogin).slice(0, 200));
  if (bodyLogin.user && bodyLogin.user.must_change_password) {
    await fetch(sv.base + '/api/change-password', { method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ lama: 'admin123', baru: 'admin123X1' }) });
  }
  const rMe2 = await fetch(sv.base + '/api/me', { headers: { Cookie: cookie } });
  cek('sesi aktif: /api/me 200 (boot langsung aplikasi, tanpa overlay)', rMe2.ok);
  await fetch(sv.base + '/api/logout', { method: 'POST', headers: { Cookie: cookie } });
  const rMe3 = await fetch(sv.base + '/api/me', { headers: { Cookie: cookie } });
  cek('sesudah logout: /api/me 401 (kembali form, tanpa loading awal)', rMe3.status === 401);
} finally { await sv.berhenti(); }

const sv2 = await jalankanServer(buatSandbox(true));
try {
  const r = await fetch(sv2.base + '/');
  const h = await r.text();
  const rGedung = await fetch(sv2.base + '/gedung-login.jpg');
  cek('gedung 404 tidak menahan halaman/form login',
    r.ok && h.includes('id="lgUser"') && rGedung.status === 404);
} finally { await sv2.berhenti(); }

console.log(`\nHasil v2.10: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
