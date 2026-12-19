// Uji v2.09 — stuck loading sesudah v2.06: overlay mustahil
// tampil sebelum login (hidden + display inline + cap sengaja),
// penjaga inline berbasis cap, anti-campuran versi menyeluruh,
// versi tercetak server di login + overlay. Fayhsa 19 Des 2026.
// Tanpa Playwright: statis + vm + server sandbox.
// Jalankan dari root salinan uji: node tools/test-v209.mjs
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
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.09',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.09';"));
cek('definisi v2.09 di AGENTS.md sesudah v2.08, sebelum Sebelum push',
  agents.indexOf('## Definisi v2.09') > agents.indexOf('## Definisi v2.08')
  && agents.indexOf('## Definisi v2.09') < agents.indexOf('## Sebelum push')
  && agents.includes('data-sengaja'));
cek('tanpa dependensi baru (9 dependensi existing)',
  Object.keys(pkg.dependencies).length === 9);
cek('kurung CSS seimbang',
  (css.match(/{/g) || []).length === (css.match(/}/g) || []).length);

console.log('== Statis: overlay mustahil tampil sebelum login ==');
cek('markup overlay hidden + display:none inline + gone + versi',
  html.includes('<div id="loadingOverlay" class="gone" hidden style="display:none"')
  && html.includes('<div class="loading-versi" data-app-version></div>')
  && css.includes('#loadingOverlay[hidden]{display:none!important}'));
cek('noscript: overlay hilang + form terlihat tanpa JS',
  html.includes('<noscript><style>#loadingOverlay{display:none!important}')
  && html.includes('opacity:1!important;pointer-events:auto!important'));
cek('gedung gagal muat disembunyikan, tidak menahan login',
  (html.match(/onerror="this\.style\.display='none'"/g) || []).length === 2);
cek('overlay hanya login eksplisit; boot sesi aktif tanpa overlay',
  app.includes('if (dariLogin) tampilkanLoadingSetelahLoginV206();')
  && (app.match(/start\(true\)/g) || []).length === 2
  && app.includes('else start(); // v2.08 sesi aktif: langsung aplikasi, TANPA overlay loading awal'));
cek('cap sengaja dipasang sebelum tampil, dibersihkan saat hide',
  app.includes('ov.dataset.sengaja = String(Date.now())')
  && app.indexOf('ov.dataset.sengaja = String(Date.now())')
     < app.indexOf("ov.classList.remove('hide', 'gone');")
  && app.includes('delete ov.dataset.sengaja')
  && app.includes('ov.hidden = false') && app.includes('ov.hidden = true'));
cek('hide berbasis DOM (bendera tak sinkron tetap melepas)',
  app.includes('const ovTerlihat209') && app.includes('if (LOADING_HIDDEN && ovTerlihat209) paksa = true;'));
cek('penjaga inline cap sengaja sebelum vendor + pageshow',
  html.includes('penjaga overlay mandiri')
  && html.includes('var sengajaSah=sengaja>0&&(Date.now()-sengaja<6000)&&shellTampil&&!loginTampil;')
  && html.includes("window.addEventListener('pageshow'")
  && html.indexOf('penjaga overlay mandiri') < html.indexOf('vendor/dayjs.min.js')
  && html.includes('},800);})();</script>'));
cek('CSS failsafe 6 detik termasuk reduced-motion',
  (css.match(/#loadingOverlay:not\(\.gone\)\{animation:lepasOverlayV207 \.01s linear 6s forwards\}/g) || []).length === 2);
cek('minimum 3,4 dtk + failsafe app.js 5 detik tetap',
  app.includes('const LOADING_MIN_V203 = 3400;')
  && app.includes('LOADING_FAILSAFE = setTimeout(hideLoadingOverlay, 5000);'));
cek('kutipan PASTI + gedung + kilau tombol utuh',
  html.includes('PASTI (Profesional, Akuntabel, Sinergi, Transparan, dan Inovatif)')
  && css.includes('kilauTombolV203') && app.includes('mulaiPanGedungLoginV190'));
cek('Pernyataan Kesanggupan tetap hilang; spesimen v2.08 utuh',
  !html.includes('Pernyataan Kesanggupan Klien')
  && app.includes('spesimenCanvas'));
cek('server: cap semua aset + versi tercetak + no-store + fallback sama',
  srv.includes('const asetBerversi = [')
  && srv.includes("'vendor/dayjs.min.js'") && srv.includes("'gedung-login.jpg'")
  && srv.includes('versiAplikasi')
  && srv.includes("no-store, no-cache, must-revalidate")
  && srv.includes('return kirimIndexInstansi(req, res, next);')
  && !srv.includes("res.sendFile(path.join(__dirname, 'public', 'index.html'))"));

console.log('== Perilaku vm: penjaga inline campuran versi ==');
{
  const m = html.match(/<script>\(function\(\)\{\n\/\* v2\.09 penjaga overlay[\s\S]*?\}\)\(\);<\/script>/);
  cek('skrip penjaga inline v2.09 ditemukan utuh', !!m);
  const buatEl = (kelas, opts = {}) => {
    const s = new Set(kelas);
    return { classList: {
      contains: (c) => s.has(c),
      add: (...cs) => cs.forEach(c => s.add(c)),
      remove: (...cs) => cs.forEach(c => s.delete(c)),
    }, _set: s, hidden: !!opts.hidden,
      style: { display: opts.display || '' }, dataset: opts.dataset || {} };
  };
  const jalankan = (els) => {
    let intervalFn = null, pageshowFn = null, timer = null;
    const ctx = vm.createContext({
      document: { getElementById: (id) => els[id] || null },
      window: { addEventListener: (ev, fn) => { if (ev === 'pageshow') pageshowFn = fn; } },
      setInterval: (fn) => { intervalFn = fn; return 1; },
      setTimeout: (fn, ms) => { timer = { fn, ms }; return 2; },
      Date, console,
    });
    vm.runInContext(m[0].replace(/^<script>|<\/script>$/g, ''), ctx);
    return { intervalFn, pageshowFn, timer };
  };
  const dasar = (ovOpts, ovKelas = []) => ({
    loginView: buatEl(['auth-v8', 'anim-masuk-siap']),
    appShell: buatEl(['hidden']), changePwView: buatEl(['hidden']),
    loadingOverlay: buatEl(ovKelas, ovOpts) });
  // app.js lama melepas .gone saja: hidden+inline tetap menahan.
  let els = dasar({ hidden: true, display: 'none' }, ['gone']);
  els.loadingOverlay.classList.remove('gone');
  jalankan(els).intervalFn();
  cek('vm campuran app.js lama: overlay tetap hidden+display none',
    els.loadingOverlay.hidden === true && els.loadingOverlay.style.display === 'none');
  // Overlay tampil tanpa cap di atas form login: dipaksa hilang.
  els = dasar({});
  jalankan(els).intervalFn();
  cek('vm overlay tanpa cap di atas login: hilang + gerbang lepas',
    els.loadingOverlay._set.has('gone') && els.loadingOverlay.hidden === true
    && !els.loginView._set.has('anim-masuk-siap')
    && els.loginView._set.has('anim-masuk-jalan'));
  // Overlay sah sesudah login (cap segar, shell tampil): dibiarkan.
  els = dasar({ dataset: { sengaja: String(Date.now()) } });
  els.loginView = buatEl(['hidden']); els.appShell = buatEl([]);
  jalankan(els).intervalFn();
  cek('vm overlay sah sesudah login: tidak diganggu penjaga',
    !els.loadingOverlay._set.has('gone') && els.loadingOverlay.hidden === false);
  // Cap basi >6 detik: dipaksa hilang walau shell tampil.
  els = dasar({ dataset: { sengaja: String(Date.now() - 7000) } });
  els.loginView = buatEl(['hidden']); els.appShell = buatEl([]);
  jalankan(els).intervalFn();
  cek('vm cap basi >6 detik: overlay dipaksa hilang',
    els.loadingOverlay._set.has('gone') && els.loadingOverlay.hidden === true);
  // bfcache: pageshow persisted memeriksa ulang.
  els = dasar({});
  const j = jalankan(els);
  els.loadingOverlay.classList.remove('gone', 'hide');
  els.loadingOverlay.hidden = false; els.loadingOverlay.style.display = '';
  j.pageshowFn({ persisted: true });
  cek('vm bfcache pageshow: overlay tanpa cap dilepas',
    els.loadingOverlay._set.has('gone') && els.loadingOverlay.hidden === true);
  // JS app mati: gerbang form lepas 2 detik.
  els = dasar({ hidden: true, display: 'none' }, ['gone']);
  const j2 = jalankan(els);
  j2.timer.fn();
  cek('vm app.js mati: form lepas gerbang maks 0,8 detik (langsung login)',
    j2.timer.ms === 800 && els.loginView._set.has('anim-masuk-jalan'));
}

console.log('== Perilaku vm: tampil/hide overlay tak sinkron ==');
{
  const awal = app.indexOf('const LOADING_MIN_V203');
  const akhir = app.indexOf('/* ---------- v1.90', awal);
  const kode = app.slice(awal, akhir);
  function buatEl(kelasAwal) {
    const kelas = new Set(kelasAwal);
    return { kelas, offsetWidth: 100, hidden: kelasAwal.includes('gone'),
      style: { display: kelasAwal.includes('gone') ? 'none' : '' }, dataset: {},
      classList: {
        add: (...k) => k.forEach(x => kelas.add(x)),
        remove: (...k) => k.forEach(x => kelas.delete(x)),
        contains: k => kelas.has(k),
      } };
  }
  function jalankan(ovKelas) {
    const els = { loadingOverlay: buatEl(ovKelas),
      loginView: buatEl(['auth-v8', 'anim-masuk-siap']) };
    const timers = [];
    const sandbox = {
      document: { getElementById: id => els[id] || null,
        querySelectorAll: () => [] },
      window: { matchMedia: () => ({ matches: false }), innerWidth: 400,
        innerHeight: 800, addEventListener: () => {}, removeEventListener: () => {} },
      matchMedia: () => ({ matches: false }),
      setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; },
      clearTimeout: () => {}, requestAnimationFrame: () => 1,
      cancelAnimationFrame: () => {}, Date, console,
    };
    vm.createContext(sandbox);
    vm.runInContext(kode + '\n;globalThis.__api={tampilkanLoadingSetelahLoginV206,hideLoadingOverlay,hidden:()=>LOADING_HIDDEN};', sandbox);
    return { els, timers, api: sandbox.__api };
  }
  const A = jalankan(['gone']);
  A.api.tampilkanLoadingSetelahLoginV206();
  cek('vm tampil sesudah login: cap+hidden lepas+gone lepas',
    !A.els.loadingOverlay.kelas.has('gone')
    && A.els.loadingOverlay.hidden === false
    && A.els.loadingOverlay.style.display === ''
    && Number(A.els.loadingOverlay.dataset.sengaja) > 0
    && A.api.hidden() === false);
  A.api.hideLoadingOverlay(true);
  cek('vm hide paksa: gone+hidden+display none+cap bersih',
    A.els.loadingOverlay.kelas.has('gone')
    && A.els.loadingOverlay.hidden === true
    && A.els.loadingOverlay.style.display === 'none'
    && !A.els.loadingOverlay.dataset.sengaja
    && A.api.hidden() === true);
  // Bendera mengira hilang tapi DOM tampil: hide tetap melepas.
  const B = jalankan([]);
  B.api.hideLoadingOverlay();
  cek('vm tak sinkron: DOM tampil dilepas walau bendera hilang',
    B.els.loadingOverlay.kelas.has('gone')
    && B.els.loadingOverlay.hidden === true);
}

console.log('== Server sandbox ==');
function buatSandbox(tanpaGedung) {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v209-'));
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
  const port = 33209 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'dummy-uji-v209', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
  cek('halaman: overlay hidden+inline, versi v2.09 tercetak server',
    halaman.includes('<div id="loadingOverlay" class="gone" hidden style="display:none"')
    && halaman.includes('<div class="loading-versi" data-app-version>v2.09</div>')
    && halaman.includes('data-app-version aria-label="Versi aplikasi">v2.09</span>')
    && halaman.includes('id="lgUser"'));
  cek('halaman: semua aset awal berversi cap',
    /style\.css\?v=\d+/.test(halaman) && /app\.js\?v=\d+/.test(halaman)
    && /vendor\/dayjs\.min\.js\?v=\d+/.test(halaman)
    && /vendor\/papaparse\.min\.js\?v=\d+/.test(halaman)
    && /vendor\/fuse\.min\.mjs\?v=\d+/.test(halaman)
    && /gedung-login\.jpg\?v=\d+/.test(halaman)
    && /logo-mark-putih\.svg\?v=\d+/.test(halaman)
    && /favicon\.svg\?v=\d+/.test(halaman));
  cek('header index no-store',
    String(rHal.headers.get('cache-control') || '').includes('no-store'));
  const rApp = await fetch(sv.base + '/app.js?v=123');
  cek('app.js tersaji v2.09 + no-store',
    (await rApp.text()).includes("const APP_VERSION = 'v2.09';")
    && String(rApp.headers.get('cache-control') || '').includes('no-store'));
  const rCss = await fetch(sv.base + '/style.css?v=123');
  cek('style.css no-store + aturan hidden overlay',
    (await rCss.text()).includes('#loadingOverlay[hidden]{display:none!important}')
    && String(rCss.headers.get('cache-control') || '').includes('no-store'));
  const rFallback = await fetch(sv.base + '/jalur-tak-dikenal');
  const fb = await rFallback.text();
  cek('fallback alamat tak dikenal: index berversi + tanpa token mentah',
    rFallback.ok && /app\.js\?v=\d+/.test(fb)
    && !fb.includes('{{INSTANSI') && fb.includes('v2.09'));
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
  cek('sesi aktif: /api/me 200 (boot langsung aplikasi, tanpa overlay)',
    rMe2.ok);
} finally { await sv.berhenti(); }

// Gedung tidak ada di perangkat: halaman + login tetap tersaji.
const sv2 = await jalankanServer(buatSandbox(true));
try {
  const r = await fetch(sv2.base + '/');
  const h = await r.text();
  const rGedung = await fetch(sv2.base + '/gedung-login.jpg');
  cek('gedung 404 tidak menahan halaman/form login',
    r.ok && h.includes('id="lgUser"') && rGedung.status === 404);
} finally { await sv2.berhenti(); }

console.log(`\nHasil v2.09: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
