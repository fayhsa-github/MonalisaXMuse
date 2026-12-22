// Uji v2.11 — loading awal versi lama tidak bisa menahan form
// login. Diagnosis screenshot Fayhsa 19 Des 2026 (layar biru
// "Memuat aplikasi..." tanpa versi, stuck sebelum form):
// overlay v2.10 dinamis sesudah login selalu mencetak versi,
// jadi layar itu overlay markup lama lewat campuran cache/
// tab/instance lama. Alur Fayhsa persis: login page beranimasi
// -> sesudah login loading page -> aplikasi. Campuran versi
// disimulasikan nyata di vm (overlay asing + gerbang lama),
// bukan hanya statis. Tanpa Playwright.
// Jalankan dari root salinan uji: node tools/test-v211.mjs
import { readFileSync, writeFileSync, appendFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, rmSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import net from 'node:net';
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
cek('APP_VERSION tepat satu definisi = v2.18',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.82';"));
cek('definisi v2.11 di arsip sesudah v2.10, sebelum Sebelum push',
  agents.indexOf('## Definisi v2.11') > agents.indexOf('## Definisi v2.10')
  && agents.indexOf('## Definisi v2.11') < agents.indexOf('## Sebelum push')
  && agents.includes('tanpa nomor versi'));
cek('dependensi 10 termasuk sharp v2.59',
  Object.keys(pkg.dependencies).length === 10 && !!pkg.dependencies.sharp);
cek('kurung CSS seimbang',
  (css.match(/{/g) || []).length === (css.match(/}/g) || []).length);
cek('tanpa service worker / manifest / PWA di halaman awal',
  !html.includes('serviceWorker') && !app.includes('serviceWorker')
  && !html.includes('manifest') && !srv.includes('serviceWorker'));

console.log('== Statis: alur login beranimasi -> loading sesudah login -> aplikasi ==');
cek('markup awal tanpa elemen overlay/loading apa pun',
  !html.includes('<div id="loadingOverlay"')
  && !html.includes('class="loading-stage"')
  && !html.includes('Memuat aplikasi...')
  && !html.includes('loading-versi'));
cek('form login beranimasi dari markup, tanpa gerbang siap',
  html.includes('<section id="loginView" class="auth-v8 anim-masuk-jalan">')
  && html.includes('<section id="changePwView" class="auth-v8 hidden">')
  && !html.includes('anim-masuk-siap'));
cek('penjaga head v2.11 sebelum CSS: bendera Masuk eksplisit + buang overlay asing',
  html.indexOf('__monalisaMasukEksplisitV211') < html.indexOf('href="style.css"')
  && html.includes("document.addEventListener('submit'")
  && html.includes('MutationObserver')
  && html.includes('setInterval(function(){bersihkan();'));
cek('CSS: hanya overlay berlabel sesudah-login yang boleh tampil',
  css.includes('#loadingOverlay:not(.overlay-sesudah-login-v211){display:none!important}')
  && css.includes('#loadingOverlay[hidden]{display:none!important}'));
cek('app.js membuang overlay/gerbang asing saat boot, sebelum tema/boot lain',
  app.includes('function bersihkanOverlayAsingV211()')
  && app.indexOf('bersihkanOverlayAsingV211();') < app.indexOf('sinkronTombolTema();')
  && (app.match(/bersihkanOverlayAsingV211\(\)/g) || []).length >= 3);
cek('overlay sah berlabel + versi tercetak; asing tidak dipakai ulang',
  app.includes("ov.className = 'overlay-sesudah-login-v211';")
  && app.includes("ov.classList.contains('overlay-sesudah-login-v211')")
  && app.includes("'<div class=\"loading-versi\" data-app-version>' + esc(APP_VERSION) + '</div>'"));
cek('bendera Masuk eksplisit: dipasang tampilkan, direset gagal/logout/sesi berakhir/selesai',
  app.includes('function tandaiMasukEksplisitV211(sah)')
  && (app.match(/tandaiMasukEksplisitV211\(true\)/g) || []).length === 1
  && (app.match(/tandaiMasukEksplisitV211\(false\)/g) || []).length >= 6);
cek('overlay hanya sesudah login eksplisit (start dariLogin, 2 pintu)',
  app.includes('if (dariLogin) tampilkanLoadingSetelahLoginV206();')
  && (app.match(/start\(true\);/g) || []).length === 2
  && app.includes('else start(); // v2.08 sesi aktif: langsung aplikasi, TANPA overlay loading awal'));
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
cek('server: cap hash isi (bukan mtime) + versi tercetak + log versi + port dipakai terang',
  srv.includes("crypto.createHash('sha1')")
  && !srv.includes('Math.floor(fs.statSync')
  && srv.includes('data-versi-aplikasi')
  && srv.includes('versiAplikasiDiDiskV211')
  && srv.includes('EADDRINUSE')
  && srv.includes('TIDAK jalan: port'));

console.log('== Perilaku vm: penjaga head melawan campuran versi lama ==');
{
  const m = html.match(/<script>\/\* v2\.11 — penjaga tanpa loading awal[\s\S]*?\}\)\(\);<\/script>/);
  cek('skrip penjaga head v2.11 ditemukan utuh', !!m);
  const buatEl = (id, kelas) => {
    const s = new Set(kelas || []);
    return { id, _set: s, parentNode: null,
      classList: { contains: c => s.has(c),
        add: (...cs) => cs.forEach(c => s.add(c)),
        remove: (...cs) => cs.forEach(c => s.delete(c)) } };
  };
  const jalankan = (els, sesiKelas) => {
    const rootKelas = new Set(sesiKelas ? ['sesi-mungkin-aktif'] : []);
    let submitFn = null, pageshowFn = null, intervalFn = null, timeout800 = null;
    const win = { addEventListener: (ev, fn) => { if (ev === 'pageshow') pageshowFn = fn; } };
    const ctx = vm.createContext({
      window: win,
      document: { getElementById: id => els[id] || null,
        documentElement: { classList: { contains: c => rootKelas.has(c),
          remove: c => rootKelas.delete(c) } },
        addEventListener: (ev, fn) => { if (ev === 'submit') submitFn = fn; } },
      MutationObserver: class { constructor(fn) { this.fn = fn; } observe() {} disconnect() {} },
      setTimeout: (fn, ms) => { if (ms === 800) timeout800 = fn; return 1; },
      setInterval: (fn, ms) => { intervalFn = fn; return 2; },
      clearInterval: () => {}, console,
    });
    win.window = win;
    vm.runInContext(m[0].replace(/^<script>|<\/script>$/g, ''), ctx);
    return { win, submitFn, pageshowFn, intervalFn, timeout800, rootKelas };
  };
  // Campuran terburuk: overlay markup lama tampil + form digerbang
  // lama + form tersembunyi di belakangnya, belum ada aksi Masuk.
  let ov = buatEl('loadingOverlay', []);
  let els = { loadingOverlay: ov,
    loginView: buatEl('loginView', ['auth-v8', 'anim-masuk-siap', 'hidden']),
    appShell: buatEl('appShell', ['hidden']),
    changePwView: buatEl('changePwView', ['hidden']) };
  ov.parentNode = { removeChild: (el) => { if (els[el.id] === el) delete els[el.id]; } };
  let j = jalankan(els, true);
  j.intervalFn();
  cek('vm overlay asing sebelum Masuk: dibuang, gerbang lepas, form tampil lagi',
    !els.loadingOverlay
    && !els.loginView._set.has('anim-masuk-siap')
    && els.loginView._set.has('anim-masuk-jalan')
    && !els.loginView._set.has('hidden'));
  j.timeout800();
  cek('vm penanda sesi: penyembunyian form maks 0,8 dtk sejak head',
    !j.rootKelas.has('sesi-mungkin-aktif'));
  // Sesudah submit Masuk eksplisit overlay sah boleh tampil.
  ov = buatEl('loadingOverlay', ['overlay-sesudah-login-v211']);
  els = { loadingOverlay: ov,
    loginView: buatEl('loginView', ['auth-v8', 'anim-masuk-jalan']),
    appShell: buatEl('appShell', ['hidden']),
    changePwView: buatEl('changePwView', ['hidden']) };
  ov.parentNode = { removeChild: (el) => { if (els[el.id] === el) delete els[el.id]; } };
  j = jalankan(els, false);
  const formLogin = { parentNode: els.loginView };
  j.submitFn({ target: formLogin });
  j.intervalFn();
  cek('vm sesudah submit Masuk: overlay sah dibiarkan tampil',
    !!els.loadingOverlay && j.win.__monalisaMasukEksplisitV211 === true);
  // bfcache: halaman dipulihkan dengan sisa overlay -> dibuang.
  j.pageshowFn({ persisted: true });
  cek('vm bfcache: bendera reset + sisa overlay dibuang',
    !els.loadingOverlay && j.win.__monalisaMasukEksplisitV211 === false);
}

console.log('== Perilaku vm: app.js boot + overlay sah ==');
{
  const buatEl = (id, kelas) => {
    const s = new Set(kelas || []);
    const el = { id, _set: s, offsetWidth: 100, hidden: false, style: {},
      dataset: {}, innerHTML: '', parentNode: null,
      setAttribute() {},
      classList: { add: (...k) => k.forEach(x => s.add(x)),
        remove: (...k) => k.forEach(x => s.delete(x)),
        contains: k => s.has(k) } };
    Object.defineProperty(el, 'className', {
      get: () => [...s].join(' '),
      set: (v) => { s.clear(); String(v).split(/\s+/).filter(Boolean).forEach(x => s.add(x)); } });
    return el;
  };
  // Boot dengan markup lama: overlay asing + gerbang siap.
  {
    const els = { loadingOverlay: buatEl('loadingOverlay', []),
      loginView: buatEl('loginView', ['auth-v8', 'anim-masuk-siap']) };
    els.loadingOverlay.parentNode = { removeChild: (el) => { delete els[el.id]; } };
    const awal = app.indexOf('function bersihkanOverlayAsingV211()');
    const akhir = app.indexOf('function tandaiMasukEksplisitV211', awal);
    const ctx = vm.createContext({
      document: { getElementById: id => els[id] || null }, console });
    vm.runInContext(app.slice(awal, akhir) + '\nbersihkanOverlayAsingV211();', ctx);
    cek('vm boot app.js: overlay asing dibuang + form beranimasi',
      !els.loadingOverlay
      && !els.loginView._set.has('anim-masuk-siap')
      && els.loginView._set.has('anim-masuk-jalan'));
  }
  // Overlay sah sesudah Masuk: lahir berlabel + versi, dibuang sesudahnya.
  const awal = app.indexOf('const LOADING_MIN_V203');
  const akhir = app.indexOf('/* ---------- v1.90', awal);
  const tandai = app.match(/function tandaiMasukEksplisitV211\(sah\) \{[\s\S]*?\n\}/)[0];
  function jalankan(elsAwal) {
    const els = elsAwal || {};
    const timers = [];
    const body = { appendChild(el) { el.parentNode = body; els[el.id] = el; },
      removeChild(el) { delete els[el.id]; el.parentNode = null; } };
    for (const el of Object.values(els)) el.parentNode = body;
    const win = { matchMedia: () => ({ matches: false }), innerWidth: 400,
      innerHeight: 800, addEventListener: () => {}, removeEventListener: () => {} };
    const sandbox = {
      document: { getElementById: id => els[id] || null,
        querySelectorAll: () => [], createElement: () => buatEl('', []), body },
      window: win, matchMedia: () => ({ matches: false }),
      setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; },
      clearTimeout: () => {}, requestAnimationFrame: () => 1,
      cancelAnimationFrame: () => {}, Date, console,
      esc: s => String(s ?? ''), APP_VERSION: 'v2.16',
      INST: { nama_singkat: 'Bapas Contoh', logo: null },
    };
    vm.createContext(sandbox);
    vm.runInContext(tandai + '\n' + app.slice(awal, akhir)
      + '\n;globalThis.__api={tampilkanLoadingSetelahLoginV206,hideLoadingOverlay,hidden:()=>LOADING_HIDDEN,mundurkan:()=>{LOADING_MULAI=Date.now()-4000;LOADING_TUNDA=null;}};', sandbox);
    return { els, timers, api: sandbox.__api, win };
  }
  const A = jalankan();
  cek('vm awal page: tidak ada elemen overlay', !A.els.loadingOverlay && A.api.hidden() === true);
  A.api.tampilkanLoadingSetelahLoginV206();
  cek('vm sesudah Masuk: overlay lahir berlabel + isi lengkap + versi v2.16',
    !!A.els.loadingOverlay
    && A.els.loadingOverlay._set.has('overlay-sesudah-login-v211')
    && A.els.loadingOverlay.innerHTML.includes('Memuat aplikasi...')
    && A.els.loadingOverlay.innerHTML.includes('v2.16')
    && A.win.__monalisaMasukEksplisitV211 === true
    && A.api.hidden() === false);
  A.api.hideLoadingOverlay(true);
  cek('vm hide paksa: elemen dibuang + bendera reset',
    !A.els.loadingOverlay && A.api.hidden() === true
    && A.win.__monalisaMasukEksplisitV211 === false);
  // Elemen asing yang masih ada saat Masuk tidak dipakai ulang.
  const asing = buatEl('loadingOverlay', []);
  asing.innerHTML = 'Memuat aplikasi...';
  const B = jalankan({ loadingOverlay: asing });
  B.api.tampilkanLoadingSetelahLoginV206();
  cek('vm elemen asing saat Masuk: diganti overlay segar berlabel + versi',
    !!B.els.loadingOverlay && B.els.loadingOverlay !== asing
    && B.els.loadingOverlay._set.has('overlay-sesudah-login-v211')
    && B.els.loadingOverlay.innerHTML.includes('v2.16'));
  B.api.mundurkan();
  B.api.hideLoadingOverlay();
  const fade = B.timers.filter(t => t.ms === 650).pop();
  if (fade) fade.fn();
  cek('vm fade selesai: elemen dibuang, tidak tersisa tersembunyi',
    !B.els.loadingOverlay && B.api.hidden() === true);
}

console.log('== Server sandbox ==');
function buatSandbox(tanpaGedung) {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v211-'));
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
  const port = 33211 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'dummy-uji-v211', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
  return { base, port, keluaran: () => keluaran, async berhenti() {
    anak.kill('SIGTERM');
    const b = Date.now() + 10000;
    while (anak.exitCode === null && Date.now() < b) await tidur(200);
    if (anak.exitCode === null) anak.kill('SIGKILL');
  } };
}
const dirSandbox = buatSandbox(false);
const sv = await jalankanServer(dirSandbox);
try {
  const rHal = await fetch(sv.base + '/');
  const halaman = await rHal.text();
  cek('halaman tersaji: tanpa elemen loading, form langsung, versi v2.16 tercetak',
    !halaman.includes('<div id="loadingOverlay"')
    && !halaman.includes('Memuat aplikasi...')
    && halaman.includes('<section id="loginView" class="auth-v8 anim-masuk-jalan">')
    && halaman.includes('data-versi-aplikasi="v2.16"')
    && halaman.includes('data-app-version aria-label="Versi aplikasi">v2.16</span>')
    && halaman.includes('id="lgUser"'));
  const capStyle = (h) => (h.match(/style\.css\?v=([0-9a-f]+)/) || [])[1];
  const capApp = (h) => (h.match(/app\.js\?v=([0-9a-f]+)/) || [])[1];
  cek('halaman: cap aset hash isi 12 hex + header no-store',
    /^[0-9a-f]{12}$/.test(capStyle(halaman) || '')
    && /^[0-9a-f]{12}$/.test(capApp(halaman) || '')
    && String(rHal.headers.get('cache-control') || '').includes('no-store'),
    `${capStyle(halaman)} ${capApp(halaman)}`);
  appendFileSync(path.join(dirSandbox, 'public', 'style.css'), '\n/* uji cap hash v211 */\n');
  const halaman2 = await (await fetch(sv.base + '/')).text();
  cek('cap berubah saat isi berkas berubah (cache lama tidak terpakai lagi)',
    capStyle(halaman2) && capStyle(halaman2) !== capStyle(halaman)
    && capApp(halaman2) === capApp(halaman));
  cek('log start menyebut versi v2.16 yang jalan',
    sv.keluaran().includes('MONALISA v2.16 berjalan'), sv.keluaran().slice(-300));
  const rApp = await fetch(sv.base + '/app.js?v=123');
  cek('app.js tersaji v2.16 + penjaga overlay asing + no-store',
    (await rApp.text()).includes("const APP_VERSION = 'v2.82';")
    && String(rApp.headers.get('cache-control') || '').includes('no-store'));
  const rFallback = await fetch(sv.base + '/jalur-tak-dikenal');
  const fb = await rFallback.text();
  cek('fallback: index sama tanpa elemen loading + v2.16',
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

// Port masih dipegang instance lama: server baru harus bilang
// terang bahwa ia TIDAK jalan, bukan diam melayani kode lama.
{
  const penahan = net.createServer();
  await new Promise(r => penahan.listen(0, '127.0.0.1', r));
  const portSibuk = penahan.address().port;
  const env = { ...process.env, PORT: String(portSibuk),
    SESSION_SECRET: 'dummy-uji-v211', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.MONALISA_MODE_SIMULASI;
  delete env.MONALISA_CONFIG_INSTANSI;
  const anak = spawn('node', ['server.js'], { cwd: dirSandbox, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const batas = Date.now() + 240000;
  while (anak.exitCode === null && Date.now() < batas) await tidur(500);
  if (anak.exitCode === null) anak.kill('SIGKILL');
  penahan.close();
  cek('port dipakai instance lain: pesan terang TIDAK jalan + exit 1',
    anak.exitCode === 1
    && keluaran.includes('MONALISA v2.16 TIDAK jalan')
    && keluaran.includes('instance lama'),
    `exit=${anak.exitCode} ${keluaran.slice(-400)}`);
}

const sv2 = await jalankanServer(buatSandbox(true));
try {
  const r = await fetch(sv2.base + '/');
  const h = await r.text();
  const rGedung = await fetch(sv2.base + '/gedung-login.jpg');
  cek('gedung 404 tidak menahan halaman/form login',
    r.ok && h.includes('id="lgUser"') && rGedung.status === 404);
} finally { await sv2.berhenti(); }

console.log(`\nHasil v2.11: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
