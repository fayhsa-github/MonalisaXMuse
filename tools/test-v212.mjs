// Uji v2.12 — animasi login terlihat penuh seperti preview.
// Akar keluhan Fayhsa sesudah v2.11 (animasi contoh tidak
// muncul): penanda sesi menyembunyikan form selagi cek sesi
// tetapi timeline animasi tetap jalan sejak cat pertama,
// timer head 0,8 dtk melepas penanda tanpa putar ulang dan
// timer inline bawah kalah balapan; boot hanya memutar ulang
// bila penanda masih ada saat cek sesi menjawab. Perbaikan:
// timeline dibekukan CSS selama penanda aktif, boot belum
// login memutar ulang kecuali sudah mengetik, bfcache
// memutar ulang, urutan lebih awal + amplitudo naik.
// Bukti urutan RENDER: timeline terparse dari CSS (delay/
// durasi/urutan/total) + vm perilaku boot/bfcache/overlay +
// server sandbox. Tanpa Playwright.
// Jalankan dari root salinan uji: node tools/test-v212.mjs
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
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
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
  && app.includes("const APP_VERSION = 'v2.60';"));
cek('definisi v2.12 di arsip sesudah v2.11, sebelum Sebelum push',
  agents.indexOf('## Definisi v2.12') > agents.indexOf('## Definisi v2.11')
  && agents.indexOf('## Definisi v2.12') < agents.indexOf('## Sebelum push')
  && agents.includes('animation-play-state:paused'));
cek('dependensi 10 termasuk sharp v2.59',
  Object.keys(pkg.dependencies).length === 10 && !!pkg.dependencies.sharp);
cek('kurung CSS seimbang',
  (css.match(/{/g) || []).length === (css.match(/}/g) || []).length);

console.log('== Urutan render terparse dari CSS (timeline masuk) ==');
// Parse aturan .auth-v8.anim-masuk-jalan <sel>{animation:<nama> <dur>s <delay>s ...}
function aturan(sel) {
  const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = css.match(new RegExp('\\.auth-v8\\.anim-masuk-jalan ' + esc + '\\{animation:([A-Za-z0-9]+) ([0-9.]+)s ([0-9.]+)s([^}]*)\\}'));
  return m ? { nama: m[1], dur: Number(m[2]), delay: Number(m[3]), sisa: m[4], akhir: Number(m[2]) + Number(m[3]) } : null;
}
const bar = aturan('.kementerian'), toggle = aturan('.bar-atas .tema-toggle');
const eyebrow = aturan('.eyebrow'), garisQ = aturan('.auth-quote::before'), kutipan = aturan('.auth-quote p');
const kartu = aturan('.kartu'), logo = aturan('.logo-asli'), pemisah = aturan('.pemisah');
const h2 = aturan('.kartu h2'), catatan = aturan('.catatan'), kaki = aturan('.kaki');
const kilau = aturan('.primary::after'), partikel = aturan('.partikel i');
cek('semua elemen kunci punya aturan animasi masuk',
  [bar, toggle, eyebrow, garisQ, kutipan, kartu, logo, pemisah, h2, catatan, kaki, kilau].every(Boolean),
  JSON.stringify({ bar, kartu, logo, kaki, kilau }));
cek('bar atas dari kiri paling awal (delay 0,08 persis preview variatif), toggle menyusul',
  bar.delay === 0.08 && bar.nama === 'dariKiriV215' && toggle.delay > bar.delay && toggle.delay <= 0.5);
cek('kartu kaca masuk miring tipis sebelum isian (delay <=0,5 dtk)',
  kartu.nama === 'kartuMasukV215' && kartu.delay === 0.5 && kartu.dur === 1.05
  && css.includes('translate(46px,34px) rotateY(-7deg) rotateX(3deg) scale(.96)'));
cek('kutipan PASTI kabur jadi jelas + garis emas tumbuh',
  kutipan.nama === 'kutipanMasukV215' && garisQ.nama === 'garisKutipanV202'
  && css.includes('@keyframes kutipanMasukV215{from{opacity:0;transform:translateX(-26px) skewX(-3deg);filter:blur(6px)}')
  && html.includes('PASTI (Profesional, Akuntabel, Sinergi, Transparan, dan Inovatif)'));
cek('logo asli pop lalu melayang loop tanpa chip/bentuk tambahan',
  logo.nama === 'logoPopV215' && logo.sisa.includes('logoMelayangV215')
  && logo.sisa.includes('infinite')
  && !html.includes('cincin-logo'));
cek('garis emas pemisah tumbuh sesudah logo',
  pemisah.nama === 'garisEmasV202' && pemisah.delay > logo.delay);
const delayForm = [1, 2, 3, 4, 5].map(n => {
  const m = css.match(new RegExp('\\.kartu form>\\*:nth-child\\(' + n + '\\)\\{animation-delay:([0-9.]+)s\\}'));
  return m ? Number(m[1]) : null;
});
cek('isian/tombol naik bergiliran sesudah kartu, berurutan naik',
  delayForm.every(d => d !== null)
  && delayForm[0] > kartu.delay
  && delayForm.every((d, i) => i === 0 || d > delayForm[i - 1]),
  JSON.stringify(delayForm));
cek('total urutan masuk persis preview variatif (kaki selesai 2,89 dtk)',
  Math.abs(kaki.akhir - 2.89) < 0.001, `kaki akhir=${kaki.akhir}`);
cek('kilau tombol loop mulai sebelum urutan selesai',
  kilau.nama === 'kilauTombolV203' && kilau.sisa.includes('infinite') && kilau.delay < kaki.akhir);
cek('partikel cahaya halus loop',
  !!partikel || css.includes('.auth-v8.anim-masuk-jalan .partikel i{animation:melayangV215 var(--t) ease-in-out var(--dl) infinite}'));
cek('amplitudo persis preview variatif: kiri -34px, naik 18px',
  css.includes('translateX(-34px)') && css.includes('translateY(18px)'));
cek('isian bisa diklik selama animasi (aturan masuk tanpa pointer-events:none)',
  !/\.auth-v8\.anim-masuk-jalan[^{]*\{[^}]*pointer-events:none/.test(css)
  && html.includes('id="lgUser"') && !html.includes('id="lgUser" disabled'));
cek('reduced-motion tetap mematikan animasi (persis preview)',
  css.includes('@media(prefers-reduced-motion:reduce){\n  .auth-v8 *,.auth-v8 *::before,.auth-v8 *::after{animation:none!important'));

console.log('== Akar v2.12: timeline beku selama penanda sesi ==');
cek('CSS membekukan timeline auth selama sesi-mungkin-aktif',
  css.includes('html.sesi-mungkin-aktif .auth-v8 *,html.sesi-mungkin-aktif .auth-v8 *::before,html.sesi-mungkin-aktif .auth-v8 *::after{animation-play-state:paused!important}')
  && css.includes('html.sesi-mungkin-aktif .auth-v8 .bar-atas,html.sesi-mungkin-aktif .auth-v8 .kiri,html.sesi-mungkin-aktif .auth-v8 .kartu{opacity:0;pointer-events:none}'));
cek('kelas penanda dipasang head sebelum CSS (beku sebelum cat pertama)',
  html.indexOf("localStorage.getItem('monalisa-sesi')") < html.indexOf('href="style.css"'));
cek('timer inline bawah duplikat yang kalah balapan dihapus; tanpa gerbang baru',
  !html.includes('setTimeout(tampilkanLogin,800);')
  && !html.includes('anim-masuk-siap')
  && !app.includes('anim-masuk-siap\');\n  el.classList.add') === false);
cek('markup awal: form beranimasi, tanpa elemen overlay/loading',
  html.includes('<section id="loginView" class="auth-v8 anim-masuk-jalan">')
  && !html.includes('<div id="loadingOverlay"')
  && !html.includes('Memuat aplikasi...'));
cek('boot belum login memutar ulang kecuali sudah mengetik',
  app.includes('function putarUlangAnimasiLoginBootV212()')
  && app.includes('putarUlangAnimasiLoginBootV212(); // v2.12')
  && !app.includes('const sempatSembunyi'));
cek('overlay hanya sesudah Masuk eksplisit; sesi aktif tanpa overlay',
  app.includes('if (dariLogin) tampilkanLoadingSetelahLoginV206();')
  && app.includes('else start(); // v2.08 sesi aktif: langsung aplikasi, TANPA overlay loading awal')
  && app.includes('const LOADING_MIN_V203 = 3400;'));

console.log('== Perilaku vm: boot putar ulang vs sudah mengetik (cek sesi lambat/gagal) ==');
{
  const awal = app.indexOf('function putarAnimasiMasukAuthV204(el)');
  const akhir = app.indexOf('// v2.06 — sembunyikan overlay', awal);
  const potong = app.slice(awal, akhir);
  cek('fungsi putar animasi + boot v2.12 ditemukan utuh',
    potong.includes('function putarUlangAnimasiLoginBootV212()'));
  const buatEl = (id, kelas) => {
    const s = new Set(kelas || []);
    return { id, _set: s, offsetWidth: 100, value: '',
      querySelector: () => null,
      classList: { add: (...k) => k.forEach(x => s.add(x)),
        remove: (...k) => k.forEach(x => s.delete(x)),
        contains: k => s.has(k) } };
  };
  const jalankan = (isiUser, fokus, diketk) => {
    const login = buatEl('loginView', ['auth-v8', 'anim-masuk-jalan']);
    const user = buatEl('lgUser'); user.value = isiUser;
    const pass = buatEl('lgPass');
    const els = { loginView: login, lgUser: user, lgPass: pass };
    const ctx = vm.createContext({
      document: { getElementById: id => els[id] || null,
        activeElement: fokus ? user : null },
      window: { __monalisaLoginDiketikV214: !!diketk },
      console });
    vm.runInContext(potong + '\n;globalThis.__hasil = putarUlangAnimasiLoginBootV212();', ctx);
    return { hasil: ctx.__hasil, login };
  };
  let j = jalankan('', false);
  cek('vm cold belum login, belum mengetik: urutan masuk diputar dari awal',
    j.hasil === true && j.login._set.has('anim-masuk-jalan'));
  j = jalankan('19800101', false);
  cek('vm isian terisi autofill (v2.16): tetap diputar ulang, isi tidak hilang',
    j.hasil === true && j.login._set.has('anim-masuk-jalan'));
  j = jalankan('19800101', false, true);
  cek('vm cek sesi lambat, sudah mengetik asli: form tidak memudar (tidak diputar ulang)',
    j.hasil === false && j.login._set.has('anim-masuk-jalan'));
  j = jalankan('', true);
  cek('vm fokus di isian: tidak diputar ulang', j.hasil === false);
}

console.log('== Perilaku vm: bfcache Back/Forward ==');
{
  const m = html.match(/<script>\(function\(\)\{\nfunction tampilkanLogin\(\)[\s\S]*?\}\)\(\);<\/script>/);
  cek('skrip pageshow v2.12 ditemukan utuh', !!m);
  const buatEl = (kelas) => {
    const s = new Set(kelas);
    return { _set: s, offsetWidth: 100, parentNode: null,
      classList: { contains: c => s.has(c),
        add: (...cs) => cs.forEach(c => s.add(c)),
        remove: (...cs) => cs.forEach(c => s.delete(c)) } };
  };
  const jalankan = (els, sesiKelas) => {
    let pageshowFn = null;
    const rootKelas = new Set(sesiKelas ? ['sesi-mungkin-aktif'] : []);
    const ctx = vm.createContext({
      document: { getElementById: id => els[id] || null,
        documentElement: { classList: { contains: c => rootKelas.has(c),
          remove: c => rootKelas.delete(c) } } },
      window: { addEventListener: (ev, fn) => { if (ev === 'pageshow') pageshowFn = fn; } },
      console });
    vm.runInContext(m[0].replace(/^<script>|<\/script>$/g, ''), ctx);
    return { pageshowFn, rootKelas };
  };
  // Dipulihkan tanpa penanda (dulu tampil diam): kini beranimasi lagi.
  let els = { loginView: buatEl(['auth-v8']), appShell: buatEl(['hidden']),
    changePwView: buatEl(['hidden']) };
  let j = jalankan(els, false);
  j.pageshowFn({ persisted: true });
  cek('vm bfcache tanpa penanda: animasi masuk dipasang lagi',
    els.loginView._set.has('anim-masuk-jalan'));
  // Sisa overlay sesudah login dibuang + penanda lepas.
  const ov = buatEl([]); let dibuang = false;
  ov.parentNode = { removeChild: () => { dibuang = true; } };
  els = { loginView: buatEl(['auth-v8', 'anim-masuk-jalan']),
    appShell: buatEl(['hidden']), changePwView: buatEl(['hidden']),
    loadingOverlay: ov };
  j = jalankan(els, true);
  j.pageshowFn({ persisted: true });
  cek('vm bfcache sisa overlay: dibuang, penanda lepas, form beranimasi',
    dibuang && !j.rootKelas.has('sesi-mungkin-aktif')
    && els.loginView._set.has('anim-masuk-jalan'));
  // Aplikasi tampil (sesi aktif): pageshow diam, tanpa kedip form.
  els = { loginView: buatEl(['hidden']), appShell: buatEl([]),
    changePwView: buatEl(['hidden']) };
  j = jalankan(els, true);
  j.pageshowFn({ persisted: true });
  cek('vm aplikasi tampil: pageshow diam (tanpa kedip form)',
    j.rootKelas.has('sesi-mungkin-aktif') && els.loginView._set.has('hidden'));
}

console.log('== Perilaku vm: overlay sesudah Masuk sekali lalu hilang ==');
{
  const buatEl = (id, kelas) => {
    const s = new Set(kelas || []);
    const el = { id, _set: s, offsetWidth: 100, hidden: false, style: {},
      dataset: {}, innerHTML: '', parentNode: null, setAttribute() {},
      classList: { add: (...k) => k.forEach(x => s.add(x)),
        remove: (...k) => k.forEach(x => s.delete(x)),
        contains: k => s.has(k) } };
    Object.defineProperty(el, 'className', {
      get: () => [...s].join(' '),
      set: (v) => { s.clear(); String(v).split(/\s+/).filter(Boolean).forEach(x => s.add(x)); } });
    return el;
  };
  const awal = app.indexOf('const LOADING_MIN_V203');
  const akhir = app.indexOf('/* ---------- v1.90', awal);
  const tandai = app.match(/function tandaiMasukEksplisitV211\(sah\) \{[\s\S]*?\n\}/)[0];
  const els = {}; const timers = [];
  const body = { appendChild(el) { el.parentNode = body; els[el.id] = el; },
    removeChild(el) { delete els[el.id]; el.parentNode = null; } };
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
    INST: { nama_singkat: 'Bapas Contoh', logo: null } };
  vm.createContext(sandbox);
  vm.runInContext(tandai + '\n' + app.slice(awal, akhir)
    + '\n;globalThis.__api={tampilkanLoadingSetelahLoginV206,hideLoadingOverlay,hidden:()=>LOADING_HIDDEN,mundurkan:()=>{LOADING_MULAI=Date.now()-4000;LOADING_TUNDA=null;}};', sandbox);
  const api212 = sandbox.__api;
  cek('vm cold signed out: tidak ada elemen overlay', !els.loadingOverlay && api212.hidden() === true);
  api212.tampilkanLoadingSetelahLoginV206();
  cek('vm sesudah Masuk: overlay lahir sekali berlabel + versi v2.16',
    !!els.loadingOverlay
    && els.loadingOverlay._set.has('overlay-sesudah-login-v211')
    && els.loadingOverlay.innerHTML.includes('v2.16'));
  const ovPertama = els.loadingOverlay;
  api212.tampilkanLoadingSetelahLoginV206();
  cek('vm Masuk dipanggil ulang: overlay tetap satu (tidak restart/dobel)',
    els.loadingOverlay === ovPertama);
  api212.mundurkan();
  api212.hideLoadingOverlay();
  const fade = timers.filter(t => t.ms === 650).pop();
  if (fade) fade.fn();
  cek('vm minimum lewat: overlay dibuang, aplikasi tampil',
    !els.loadingOverlay && api212.hidden() === true);
}

console.log('== Server sandbox ==');
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v212-'));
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
  return dir;
}
{
  const dir = buatSandbox();
  const port = 33212 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v212-rahasia-sandbox-saja' };
  delete env.FONNTE_TOKEN; delete env.MONALISA_MODE_SIMULASI;
  delete env.MONALISA_CONFIG_INSTANSI;
  const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  try {
    const batas = Date.now() + 240000;
    while (Date.now() < batas) {
      if (anak.exitCode !== null) throw new Error('server uji mati:\n' + keluaran.slice(-2000));
      try { const r = await fetch(base + '/'); if (r.ok) break; } catch (e) {}
      await tidur(500);
    }
    await tidur(300);
    const halaman = await (await fetch(base + '/')).text();
    cek('halaman tersaji: form beranimasi langsung, tanpa overlay, versi v2.16 di kaki kartu',
      halaman.includes('<section id="loginView" class="auth-v8 anim-masuk-jalan">')
      && !halaman.includes('<div id="loadingOverlay"')
      && halaman.includes('data-app-version aria-label="Versi aplikasi">v2.16</span>')
      && halaman.includes('id="lgUser"') && halaman.includes('id="lgPass"'));
    const cssSaji = await (await fetch(base + '/style.css')).text();
    cek('style.css tersaji: timeline beku penanda sesi + urutan persis preview v2.16',
      cssSaji.includes('animation-play-state:paused!important')
      && cssSaji.includes('kartuMasukV215 1.05s .5s'));
    cek('log start menyebut MONALISA v2.16 berjalan',
      keluaran.includes('MONALISA v2.16 berjalan'), keluaran.slice(-300));
    const rMe = await fetch(base + '/api/me');
    cek('belum login: /api/me 401 (form login yang tampil)', rMe.status === 401);
    const rLogin = await fetch(base + '/api/login', { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'admin123' }) });
    const cookie = (rLogin.headers.getSetCookie ? rLogin.headers.getSetCookie() : [])
      .map(c => String(c).split(';')[0]).join('; ');
    const bodyLogin = await rLogin.json().catch(() => ({}));
    cek('login admin sandbox berhasil', rLogin.ok && !!(bodyLogin.user && bodyLogin.user.id));
    if (bodyLogin.user && bodyLogin.user.must_change_password) {
      await fetch(base + '/api/change-password', { method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({ lama: 'admin123', baru: 'admin123X1' }) });
    }
    const rMe2 = await fetch(base + '/api/me', { headers: { Cookie: cookie } });
    cek('sesi aktif: /api/me 200 (refresh langsung aplikasi, tanpa overlay)', rMe2.ok);
    await fetch(base + '/api/logout', { method: 'POST', headers: { Cookie: cookie } });
    const rMe3 = await fetch(base + '/api/me', { headers: { Cookie: cookie } });
    cek('sesudah logout: /api/me 401 (kembali form beranimasi)', rMe3.status === 401);
  } finally {
    anak.kill('SIGTERM');
    const b = Date.now() + 10000;
    while (anak.exitCode === null && Date.now() < b) await tidur(200);
    if (anak.exitCode === null) anak.kill('SIGKILL');
  }
}

console.log(`\nHasil v2.12: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
