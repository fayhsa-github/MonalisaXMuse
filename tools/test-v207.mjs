// Uji v2.07 — stuck loading awal mustahil: jalur lepas di
// semua jalur boot. Laporan Fayhsa 19 Des 2026 sesudah v2.06
// ter-push: stuck di loading awal. Akar masalah: form login
// digerbang .anim-masuk-siap dan hanya app.js (script
// terakhir) yang melepasnya; api() tanpa timeout; failsafe
// overlay dipasang sesudah partikel; start() tanpa
// try/finally; race cek sesi boot vs login manual; fade
// overlay tanpa token; sesiBerakhir early-return; logout
// menggantung. Keputusan v2.06 dipertahankan persis.
// Tanpa Playwright: statis + vm perilaku + server sandbox.
// Jalankan dari root salinan uji: node tools/test-v207.mjs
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
cek('APP_VERSION tepat satu definisi = v2.09 (kunci versi disesuaikan v2.09)',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.09';"));
cek('definisi v2.07 di AGENTS.md sesudah v2.06, sebelum Sebelum push, akar masalah tertulis',
  agents.indexOf('## Definisi v2.07') > agents.indexOf('## Definisi v2.06')
  && agents.indexOf('## Definisi v2.07') < agents.indexOf('## Sebelum push')
  && agents.includes('anim-masuk-siap') && agents.includes('lepasGerbangAuthV207'));
cek('tanpa dependensi baru (package.json tetap 9 dependensi existing)',
  Object.keys(pkg.dependencies).length === 9);
cek('kurung CSS seimbang', (css.match(/{/g) || []).length === (css.match(/}/g) || []).length);

console.log('== Jalur lepas 1: failsafe inline + CSS (app.js lambat/gagal/galatan) ==');
cek('failsafe inline ada SEBELUM vendor + app.js, timer 3 detik, hanya saat login masih digerbang',
  html.indexOf('anim-masuk-siap\'))return;') > -1
  && html.indexOf('anim-masuk-siap\'))return;') < html.indexOf('vendor/dayjs.min.js')
  && html.indexOf('vendor/dayjs.min.js') < html.indexOf('src="app.js"')
  && html.includes('},800);})();</script>')
  && html.includes("login.classList.remove('anim-masuk-siap');")
  && html.includes("login.classList.add('anim-masuk-jalan');"));
cek('failsafe inline tidak mengganggu sesi aktif/ganti password/aplikasi tampil',
  html.includes("if(login.classList.contains('hidden'))return;")
  && html.includes("if(shell&&!shell.classList.contains('hidden'))return;")
  && html.includes("if(ganti&&!ganti.classList.contains('hidden'))return;"));
cek('CSS gerbang auth lepas sendiri 4 detik walau JS mati total',
  css.includes('@keyframes lepasGerbangAuthV207{to{opacity:1;pointer-events:auto}}')
  && css.includes('animation:lepasGerbangAuthV207 .4s ease 4s forwards'));
cek('CSS overlay lepas sendiri 6 detik (v2.08, sesudah minimum 3,4 + failsafe JS 5)',
  css.includes('@keyframes lepasOverlayV207{to{opacity:0;visibility:hidden;pointer-events:none}}')
  && css.includes('#loadingOverlay:not(.gone){animation:lepasOverlayV207 .01s linear 6s forwards}'));
cek('overlay tetap mulai gone (tanpa loading awal, keputusan v2.06)',
  html.includes('<div id="loadingOverlay" class="gone" hidden style="display:none" role="status"')
  && !html.includes('loading-awal') && !app.includes('initLoadingOverlay'));

console.log('== Jalur lepas 2: api() berbatas waktu ==');
cek('api() AbortController + bawaan 30 detik + pesan jujur saat timeout',
  app.includes("const { timeoutMs, ...opsiFetch } = opts || {};")
  && app.includes('Number(timeoutMs) > 0 ? Number(timeoutMs) : 30000')
  && app.includes("new Error('Koneksi ke server terlalu lama — coba lagi.')")
  && app.includes('errBatas.timeout = true'));
cek('jalur auth berbatas lebih pendek: login/ganti password 15 dtk, cek sesi boot 10 dtk',
  app.includes("api('/api/login', { method: 'POST', timeoutMs: 15000,")
  && app.includes("api('/api/change-password', { method: 'POST', timeoutMs: 15000,")
  && app.includes("api('/api/me', { timeoutMs: 10000 })"));
cek('respons login/cek sesi tanpa user tidak masuk start()',
  app.includes("if (!d || !d.user) throw new Error('Login gagal — coba lagi.');")
  && app.includes("if (!d || !d.user) throw new Error('Sesi tidak terbaca');"));

console.log('== Jalur lepas 3: race boot vs login manual (token auth) ==');
cek('AUTH_SEQ_V207 naik di login/ganti password/logout/sesi berakhir',
  app.includes('let AUTH_SEQ_V207 = 0;') && hitung(app, 'AUTH_SEQ_V207++;') >= 4);
cek('hasil cek sesi boot basi dibuang, tidak menimpa login manual',
  app.includes('const seqBootV207 = AUTH_SEQ_V207;')
  && app.includes('if (seqBootV207 !== AUTH_SEQ_V207 || ME) return;')
  && app.includes('if (!ME && seqBootV207 === AUTH_SEQ_V207) putarAnimasiMasukAuthV204'));
cek('ganti password tanpa ME kembali ke login (sesi habis di shell ganti password)',
  app.includes("if (!ME) { sesiBerakhirKeLogin('Sesi berakhir — silakan login ulang'); return; }"));

console.log('== Jalur lepas 4: start() + overlay selalu dilepas ==');
cek('start() try/catch/finally, hideLoadingOverlay di finally',
  /async function start\(dariLogin\) \{[\s\S]*?if \(dariLogin\) tampilkanLoadingSetelahLoginV206\(\);[\s\S]*?try \{[\s\S]*?\} catch \(e\) \{[\s\S]*?\} finally \{\s*\n\s*hideLoadingOverlay\(\);/.test(app)
  && app.includes("if (!ME) { sesiBerakhirKeLogin(); return; }"));
cek('failsafe overlay dipasang SEBELUM partikel + partikel try/catch',
  app.indexOf('LOADING_FAILSAFE = setTimeout(hideLoadingOverlay, 5000);')
    < app.indexOf('try { mulaiPartikelLoading(); }')
  && app.includes('partikel gagal: overlay tetap tampil + failsafe jalan'));
cek('fade overlay bertoken, tidak menyembunyikan overlay baru',
  app.includes('let LOADING_SEQ_V207 = 0;')
  && app.includes('const seqFadeV207 = ++LOADING_SEQ_V207;')
  && app.includes('if (LOADING_HIDDEN && seqFadeV207 === LOADING_SEQ_V207) ov.classList.add(\'gone\')'));
cek('putar animasi auth selalu melepas gerbang walau galat di tengah',
  /function putarAnimasiMasukAuthV204\(el\) \{[\s\S]*?try \{[\s\S]*?\} catch \(e\) \{[^}]*\}\s*\n\s*el\.classList\.remove\('anim-masuk-siap'\);/.test(app));
cek('sesi berakhir hanya berhenti bila sudah di login bersih, selain itu melepas semua',
  app.includes("&& !loginKini.classList.contains('anim-masuk-siap')")
  && app.includes("if (gantiPwKini) gantiPwKini.classList.add('hidden');")
  && !app.includes('function sesiBerakhirKeLogin(pesan) {\n  if (!ME) return;'));
cek('logout maks menunggu 3 detik lalu reload apa pun hasilnya',
  app.includes('new Promise(selesai => setTimeout(selesai, 3000))')
  && app.includes('location.reload();'));

console.log('== Yang dipertahankan: keputusan Fayhsa v2.06 + skeleton v2.05 ==');
cek('loading penuh sesudah login satu pintu start(), minimum 3,4 dtk, failsafe 5 dtk',
  (app.match(/tampilkanLoadingSetelahLoginV206\(\);/g) || []).length === 1
  && app.includes('const LOADING_MIN_V203 = 3400;')
  && app.includes('LOADING_FAILSAFE = setTimeout(hideLoadingOverlay, 5000);'));
cek('gedung cinematic + kutipan PASTI + form asli, tanpa selamat datang',
  hitung(html, 'src="gedung-login.jpg"') === 2
  && hitung(html, 'PASTI (Profesional, Akuntabel, Sinergi, Transparan, dan Inovatif)') === 2
  && html.includes('id="lgUser"') && html.includes('id="lgPass"')
  && !html.includes('masuk-overlay') && !app.includes('masuk-overlay'));
cek('logo loop + kilau tombol loop utuh',
  css.includes('logoNapasV203 2.6s 2.25s ease-in-out infinite alternate')
  && css.includes('.auth-v8.anim-masuk-jalan .primary::after{animation:kilauTombolV203 3.4s 3.1s ease-in-out infinite}'));
cek('skeleton menu v2.05 utuh',
  app.includes('const MENU_LOADING_MAKS_MS = 8000;') && !app.includes('MENU_LOADING_MIN_MS =')
  && app.includes('function pantauKontenSiapV205(seq, navSeqAwal)'));
cek('seksi Pernyataan Kesanggupan tetap hilang bersih',
  !app.includes('pernyataanSectionHTML') && !app.includes('savePernyataan')
  && !html.includes('Pernyataan Kesanggupan Klien'));
cek('reduced-motion: gerbang tidak menyembunyikan form',
  css.includes('.auth-v8.anim-masuk-siap .bar-atas,.auth-v8.anim-masuk-siap .kiri,.auth-v8.anim-masuk-siap .kartu{opacity:1;pointer-events:auto}'));

console.log('== Perilaku vm: failsafe inline index.html ==');
{
  const awal = html.indexOf('<script>(function(){\n/* v2.09 penjaga overlay'); // v2.08 skrip inline kini penjaga + failsafe
  const akhir = html.indexOf('</script>', awal);
  cek('skrip failsafe inline ketemu untuk uji vm', awal > -1 && akhir > awal);
  const kode = html.slice(awal + '<script>'.length, akhir);
  function buatEl(kelasAwal) {
    const kelas = new Set(kelasAwal);
    return { kelas, classList: {
      add: (...k) => k.forEach(x => kelas.add(x)),
      remove: (...k) => k.forEach(x => kelas.delete(x)),
      contains: k => kelas.has(k),
    } };
  }
  function jalankan(keadaan) {
    const els = {
      loginView: buatEl(keadaan.login), appShell: buatEl(keadaan.shell),
      changePwView: buatEl(keadaan.ganti), loadingOverlay: buatEl(['gone']),
    };
    let timer = null;
    const sandbox = {
      document: { getElementById: id => els[id] || null },
      setTimeout: (fn, ms) => { timer = { fn, ms }; return 1; },
      setInterval: () => 2, Date, // v2.08 penjaga overlay inline
    };
    vm.createContext(sandbox);
    vm.runInContext(kode, sandbox);
    return { els, timer };
  }
  // app.js mati/lambat: gerbang lepas + urutan masuk jalan.
  const mati = jalankan({ login: ['auth-v8', 'anim-masuk-siap'], shell: ['hidden'], ganti: ['hidden'] });
  mati.timer.fn();
  cek('vm app.js mati: form login lepas gerbang + animasi jalan maks 0,8 detik (v2.09 langsung login)',
    mati.timer.ms === 800 && !mati.els.loginView.kelas.has('anim-masuk-siap')
    && mati.els.loginView.kelas.has('anim-masuk-jalan'));
  // Sesi aktif, aplikasi tampil: failsafe tidak menyentuh apa-apa.
  const aktif = jalankan({ login: ['auth-v8', 'hidden', 'anim-masuk-siap'], shell: [], ganti: ['hidden'] });
  aktif.timer.fn();
  cek('vm sesi aktif: failsafe tidak menampilkan login di atas aplikasi',
    aktif.els.loginView.kelas.has('hidden') && !aktif.els.loginView.kelas.has('anim-masuk-jalan'));
  // Login sudah jalan normal: tidak di-restart.
  const normal = jalankan({ login: ['auth-v8', 'anim-masuk-jalan'], shell: ['hidden'], ganti: ['hidden'] });
  normal.timer.fn();
  cek('vm login normal: failsafe tidak me-restart animasi',
    normal.els.loginView.kelas.has('anim-masuk-jalan') && !normal.els.loginView.kelas.has('anim-masuk-siap'));
  // Shell ganti password tampil: tidak ditindih login.
  const ganti = jalankan({ login: ['auth-v8', 'hidden', 'anim-masuk-siap'], shell: ['hidden'], ganti: [] });
  ganti.timer.fn();
  cek('vm ganti password: failsafe tidak menindih shell ganti password',
    ganti.els.loginView.kelas.has('hidden') && !ganti.els.loginView.kelas.has('anim-masuk-jalan'));
}

console.log('== Perilaku vm: overlay + gerbang auth tahan galat ==');
{
  const awal = app.indexOf('const LOADING_MIN_V203');
  const akhir = app.indexOf('/* ---------- v1.90', awal);
  const kode = app.slice(awal, akhir);
  function buatEl(kelasAwal, kartuMelempar) {
    const kelas = new Set(kelasAwal);
    return { kelas, offsetWidth: 100, classList: {
      add: (...k) => k.forEach(x => kelas.add(x)),
      remove: (...k) => k.forEach(x => kelas.delete(x)),
      contains: k => kelas.has(k),
    }, querySelector: () => { if (kartuMelempar) throw new Error('kartu rusak'); return null; } };
  }
  function jalankan(opts = {}) {
    const ov = buatEl(['gone']);
    const login = buatEl(['auth-v8', 'anim-masuk-siap'], opts.kartuMelempar);
    const timers = [];
    let sekarang = 100000;
    const kanvas = opts.partikelMelempar
      ? { getContext: () => { throw new Error('canvas rusak'); } }
      : { width: 0, height: 0, getContext: () => ({ clearRect() {}, beginPath() {}, arc() {}, fill() {}, fillStyle: '' }) };
    const sandbox = {
      document: { getElementById: id => id === 'loadingOverlay' ? ov
        : (id === 'loginView' ? login : (id === 'loadingPartikel' ? kanvas : null)) },
      window: { matchMedia: () => ({ matches: false }), addEventListener: () => {},
        removeEventListener: () => {}, innerWidth: 800, innerHeight: 600 },
      matchMedia: () => ({ matches: false }),
      setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; },
      clearTimeout: () => {},
      cancelAnimationFrame: () => {},
      requestAnimationFrame: () => 1,
      Date: { now: () => sekarang },
    };
    vm.createContext(sandbox);
    vm.runInContext(kode, sandbox);
    return { sandbox, ov, login, timers, maju: ms => { sekarang += ms; },
      hidden: () => vm.runInContext('LOADING_HIDDEN', sandbox) };
  }
  // Partikel melempar: failsafe tetap terpasang, overlay lepas di 5 detik.
  const P = jalankan({ partikelMelempar: true });
  vm.runInContext('tampilkanLoadingSetelahLoginV206();', P.sandbox);
  cek('vm partikel galat: overlay tampil + failsafe 5 detik tetap terpasang',
    !P.ov.kelas.has('gone') && P.timers.some(x => x.ms === 5000));
  P.maju(5000); P.timers.find(x => x.ms === 5000).fn();
  cek('vm partikel galat: failsafe melepas overlay (tidak stuck selamanya)',
    P.ov.kelas.has('hide') && P.hidden() === true);
  // Fade lama tidak menyembunyikan overlay yang diputar lagi.
  const F = jalankan();
  vm.runInContext('tampilkanLoadingSetelahLoginV206();', F.sandbox);
  F.maju(3400);
  vm.runInContext('hideLoadingOverlay();', F.sandbox); // mulai fade 650ms
  const fadeLama = F.timers[F.timers.length - 1];
  vm.runInContext('tampilkanLoadingSetelahLoginV206();', F.sandbox); // login ulang cepat
  fadeLama.fn();
  cek('vm fade lama: overlay baru tidak disembunyikan timer fade lama',
    !F.ov.kelas.has('gone') && F.hidden() === false);
  // Kartu auth melempar: gerbang tetap lepas.
  const K = jalankan({ kartuMelempar: true });
  vm.runInContext("putarAnimasiMasukAuthV204(document.getElementById('loginView'));", K.sandbox);
  cek('vm kartu galat: gerbang anim-masuk-siap tetap lepas, form terlihat',
    !K.login.kelas.has('anim-masuk-siap') && K.login.kelas.has('anim-masuk-jalan'));
  // Jalur normal minimum tetap dijaga.
  const N = jalankan();
  vm.runInContext('tampilkanLoadingSetelahLoginV206(); hideLoadingOverlay();', N.sandbox);
  const tunda = N.timers[N.timers.length - 1];
  cek('vm normal: hide terlalu awal tetap ditunda minimum 3,4 dtk',
    tunda.ms === 3400 && !N.ov.kelas.has('hide'));
}

console.log('== Perilaku vm: api() timeout ==');
{
  const awal = app.indexOf('async function api(path, opts = {})');
  const akhir = app.indexOf('/* v1.16', awal);
  cek('blok api() ketemu untuk uji vm', awal > -1 && akhir > awal);
  const kode = app.slice(awal, akhir);
  function sandboxApi(fetchFn) {
    const sandbox = {
      fetch: fetchFn, AbortController, setTimeout, clearTimeout,
      ME: null, SESI_AKTIF_TERAKHIR: 0, sesiBerakhirKeLogin: () => {},
    };
    vm.createContext(sandbox);
    vm.runInContext(kode, sandbox);
    return sandbox;
  }
  // Fetch menggantung sampai di-abort: api menolak dengan timeout.
  const gantung = sandboxApi((path, opsi) => new Promise((_, tolak) => {
    opsi.signal.addEventListener('abort', () => {
      const e = new Error('aborted'); e.name = 'AbortError'; tolak(e);
    });
  }));
  let hasilGantung = null;
  try { await vm.runInContext("api('/api/me', { timeoutMs: 30 })", gantung); }
  catch (e) { hasilGantung = e; }
  cek('vm api menggantung: ditolak timeout, tidak menahan selamanya',
    !!hasilGantung && hasilGantung.timeout === true
    && /terlalu lama/.test(hasilGantung.message));
  // Fetch normal tetap jalan + timeoutMs tidak bocor ke fetch.
  let opsiTerlihat = null;
  const normal = sandboxApi(async (path, opsi) => {
    opsiTerlihat = opsi;
    return { ok: true, status: 200, json: async () => ({ user: { username: 'admin' } }) };
  });
  const isi = await vm.runInContext("api('/api/me', { timeoutMs: 10000 })", normal);
  cek('vm api normal: hasil utuh, timeoutMs tidak diteruskan ke fetch',
    isi.user.username === 'admin' && !('timeoutMs' in opsiTerlihat)
    && !!opsiTerlihat.signal);
  // API gagal (500) tetap melempar pesan server.
  const gagalApi = sandboxApi(async () => ({
    ok: false, status: 500, json: async () => ({ error: 'Server sibuk' }),
  }));
  let hasilGagal = null;
  try { await vm.runInContext("api('/api/me', { timeoutMs: 10000 })", gagalApi); }
  catch (e) { hasilGagal = e; }
  cek('vm api gagal 500: pesan server diteruskan (jalur login tampil)',
    !!hasilGagal && hasilGagal.message === 'Server sibuk' && hasilGagal.status === 500);
}

console.log('== Server sandbox: halaman + sesi + login asli ==');
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v207-'));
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
  const port = 35301 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v207', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
  cek('halaman tersaji: overlay gone, failsafe inline sebelum vendor, form login ada',
    halaman.includes('<div id="loadingOverlay" class="gone"')
    && halaman.indexOf('anim-masuk-siap\'))return;') < halaman.indexOf('vendor/dayjs.min.js')
    && halaman.includes('id="lgUser"') && halaman.includes('id="loginBtn"'));
  const appSaji = await (await fetch(sv.base + '/app.js')).text();
  cek('app.js tersaji v2.09 + timeout api + token boot',
    appSaji.includes("const APP_VERSION = 'v2.09';")
    && appSaji.includes('AUTH_SEQ_V207') && appSaji.includes('timeoutMs'));
  const cssSaji = await (await fetch(sv.base + '/style.css')).text();
  cek('style.css tersaji: lepas gerbang + lepas overlay CSS',
    cssSaji.includes('lepasGerbangAuthV207') && cssSaji.includes('lepasOverlayV207'));
  const meTanpaSesi = await fetch(sv.base + '/api/me');
  cek('tanpa sesi /api/me ditolak (jalur form login langsung)', !meTanpaSesi.ok,
    'status=' + meTanpaSesi.status);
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
  const cookie = (benar.headers.get('set-cookie') || '').split(';')[0];
  const meSesi = await fetch(sv.base + '/api/me', { headers: { Cookie: cookie } });
  const isiMe = await meSesi.json().catch(() => ({}));
  cek('sesi aktif /api/me menjawab user (jalur overlay sesudah login)',
    meSesi.ok && isiMe.user && isiMe.user.username === 'admin',
    'status=' + meSesi.status);
} finally { await sv.berhenti(); }

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
