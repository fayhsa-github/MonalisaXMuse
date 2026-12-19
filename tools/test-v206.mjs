// Uji v2.06 — loading awal dipindah ke sesudah login.
// Permintaan Fayhsa 19 Des 2026 08:05 WIB: "Loading awal pas
// buka page di pindah ke loading setelah login aja deh".
// Sebelumnya overlay loading beranimasi penuh (minimum 3,4
// dtk) menahan form login tiap membuka halaman. Kini overlay
// mulai .gone, form login tampil langsung begitu cek sesi
// memastikan belum login, dan overlay baru diputar di start()
// (login berhasil / ganti password selesai / sesi masih
// aktif) minimum 3,4 dtk sampai aplikasi siap, failsafe 5
// detik. Sesi aktif: kartu login tidak berkedip. Skeleton
// menu v2.05 tidak berubah. Tambahan Fayhsa hari sama:
// skeleton section Profil 360 nyangkut sebelum Timeline
// di Profil 360 — ganti tab Ringkasan
// hanya memuat ulang Timeline. Tanpa Playwright: statis + vm
// perilaku + server sandbox.
// Jalankan dari root salinan uji: node tools/test-v206.mjs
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
cek('APP_VERSION tepat satu definisi = v2.06',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.09';"));
cek('definisi v2.06 di AGENTS.md sesudah v2.05, sebelum Sebelum push, menyebut permintaan Fayhsa',
  agents.indexOf('## Definisi v2.06') > agents.indexOf('## Definisi v2.05')
  && agents.indexOf('## Definisi v2.06') < agents.indexOf('## Sebelum push')
  && agents.includes('Loading awal pas')
  && agents.includes('tampilkanLoadingSetelahLoginV206'));
cek('tanpa dependensi baru (package.json tetap 9 dependensi existing)',
  Object.keys(pkg.dependencies).length === 9);
cek('kurung CSS seimbang', (css.match(/{/g) || []).length === (css.match(/}/g) || []).length);

console.log('== Buka page: tanpa loading awal, form login langsung ==');
cek('body tanpa loading-awal + overlay mulai gone (tidak tampil sebelum login)',
  html.includes('<body>') && !html.includes('loading-awal')
  && html.includes('<div id="loadingOverlay" class="gone" hidden style="display:none" role="status"')
  && css.includes('#loadingOverlay.gone{display:none}'));
cek('tidak ada lagi initLoadingOverlay / loading-awal di app+index+css',
  !app.includes('initLoadingOverlay') && !app.includes('loading-awal')
  && !css.includes('loading-awal'));
cek('sweep: frasa "loading awal" hanya pernyataan negasi v2.06',
  (app + css + html).split('\n').filter(b => b.includes('loading awal'))
    .every(b => /tidak ada|tanpa|bukan lagi|dihapus|stuck|dikeluhkan|TANPA overlay|persis loading awal|terasa loading awal/.test(b)),
  (app + css + html).split('\n').filter(b => b.includes('loading awal')).join(' | '));
cek('state awal LOADING_HIDDEN true (overlay tidak tampil sebelum login)',
  app.includes('let LOADING_HIDDEN = true; // v2.06'));
cek('cek sesi belum login -> urutan masuk login diputar langsung, tanpa hide overlay',
  app.includes("if (!ME && seqBootV207 === AUTH_SEQ_V207) putarAnimasiMasukAuthV204($('#loginView'));") // v2.07 token boot
  && !/catch \(e\) \{[^}]*hideLoadingOverlay/.test(app));
cek('failsafe cek sesi menggantung 0,8 detik (v2.09 langsung login): form login tetap tampil',
  app.includes('const tundaLoginV206 = setTimeout(() => {')
  && app.includes("if (!ME && seqBootV207 === AUTH_SEQ_V207) putarAnimasiMasukAuthV204($('#loginView'));") // v2.07 token boot
  && app.includes('}, 800);'));
cek('wajib ganti password (2 jalur) tanpa overlay, shell diputar langsung',
  hitung(app, "putarAnimasiMasukAuthV204($('#changePwView')); }") === 2
  && !app.includes("hideLoadingOverlay(); if (LOADING_HIDDEN)"));

console.log('== Sesudah login: overlay beranimasi penuh satu pintu start() ==');
cek('tampilkanLoadingSetelahLoginV206 hanya dipanggil dari start() (1 situs panggil)',
  (app.match(/tampilkanLoadingSetelahLoginV206\(\);/g) || []).length === 1
  && app.includes('if (dariLogin) tampilkanLoadingSetelahLoginV206();'));
cek('login berhasil + ganti password selesai masuk lewat start() yang sama',
  app.includes('else start(true);') && /ME\.must_change_password = false; \$\('#changePwView'\)\.classList\.add\('hidden'\); start\(true\);/.test(app));
cek('overlay diputar dari awal: gone/hide lepas + reflow + partikel + failsafe 5 detik',
  app.includes("ov.classList.remove('hide', 'gone');")
  && app.includes('void ov.offsetWidth;')
  && app.includes('mulaiPartikelLoading();')
  && app.includes('LOADING_FAILSAFE = setTimeout(hideLoadingOverlay, 5000);'));
cek('sudah tampil tidak di-restart (tidak dobel)',
  app.includes('const sengajaLama'));
cek('minimum 3,4 dtk + hide di akhir start() sesudah dashboard tampil',
  app.includes('const LOADING_MIN_V203 = 3400;')
  && app.includes('hideLoadingOverlay(); // v2.06 aplikasi siap'));
cek('animasi overlay utuh: logo 2,3 dtk + sapuan 3,6 dtk + teks bergiliran + bar',
  css.includes('animation:loadingLogoMasuk 2.3s cubic-bezier(.2,.8,.25,1) both')
  && css.includes('animation:loadingSapu 3.6s ease 1.3s infinite')
  && css.includes('animation:loadingNaik 1.4s ease .85s both')
  && css.includes('animation:loadingBarGeser 1.7s ease-in-out infinite')
  && css.includes('#loadingOverlay{position:fixed;inset:0;z-index:9999;'));
cek('sesi berakhir selagi overlay tampil: hilang paksa + login diputar ulang',
  app.includes('hideLoadingOverlay(true);')
  && app.includes("if (paksa) { ov.classList.add('hide', 'gone'); return; }"));
cek('start() tidak menghidupkan lagi aplikasi bila sesi berakhir di tengah',
  app.includes('if (!ME) return; // v2.06'));

console.log('== Yang dipertahankan: login, skeleton v2.05, layer, reduced-motion ==');
cek('gedung cinematic + kutipan PASTI + form NIP/password asli, tanpa selamat datang',
  hitung(html, 'src="gedung-login.jpg"') === 2
  && hitung(html, 'PASTI (Profesional, Akuntabel, Sinergi, Transparan, dan Inovatif)') === 2
  && html.includes('id="lgUser"') && html.includes('id="lgPass"') && html.includes('id="loginBtn"')
  && !html.includes('masuk-overlay') && !app.includes('masuk-overlay'));
cek('logo asli tanpa cincin + napas loop + kilau tombol loop utuh',
  !html.includes('cincin-logo') && !css.includes('cincin-logo')
  && css.includes('logoNapasV203 2.6s 2.25s ease-in-out infinite alternate')
  && css.includes('.auth-v8.anim-masuk-jalan .primary::after{animation:kilauTombolV203 3.4s 3.1s ease-in-out infinite}'));
cek('isian bisa diklik selama animasi masuk (jalan tanpa pointer-events mati)',
  !css.split('\n').some(b => b.includes('.auth-v8.anim-masuk-jalan') && b.includes('pointer-events:none'))
  && css.includes('.auth-v8.anim-masuk-siap .bar-atas,.auth-v8.anim-masuk-siap .kiri,.auth-v8.anim-masuk-siap .kartu{opacity:0;pointer-events:none}'));
cek('skeleton menu v2.05 utuh: tanpa minimum di atas data, gerbang konten, per section',
  app.includes('const MENU_LOADING_MAKS_MS = 8000;') && !app.includes('MENU_LOADING_MIN_MS =')
  && app.includes('function pantauKontenSiapV205(seq, navSeqAwal)')
  && app.includes('function skeletonSection(jenis = \'daftar\')')
  && app.includes('const sesi = (ME && LOADING_HIDDEN && (klikMenu || view !== CUR_VIEW))'));
cek('footer sidebar HP menempel (dvh) + layer topbar/sidebar/modal utuh',
  css.includes('height:100dvh;max-height:100dvh;width:276px;z-index:97;')
  && css.includes('.topbar{position:sticky;top:0;z-index:96;')
  && css.includes('.modal-root{position:fixed;inset:0;z-index:100;'));
cek('reduced-motion: auth mati + siap tidak menyembunyikan, overlay statis',
  css.includes('.auth-v8.anim-masuk-siap .bar-atas,.auth-v8.anim-masuk-siap .kiri,.auth-v8.anim-masuk-siap .kartu{opacity:1;pointer-events:auto}')
  && /\.loading-brand-logo,\.loading-brand,\.loading-sub,[\s\S]*?animation:none!important/.test(css));

console.log('== Perilaku vm: alur buka page -> login -> aplikasi ==');
{
  const awal = app.indexOf('const LOADING_MIN_V203');
  const akhir = app.indexOf('/* ---------- v1.90', awal);
  cek('blok overlay + putar animasi ketemu untuk uji vm', awal > -1 && akhir > awal);
  const kode = app.slice(awal, akhir);
  function buatEl(kelasAwal) {
    const kelas = new Set(kelasAwal);
    const kartuKelas = new Set(['kartu', 'goyang', 'tanpa-anim-masuk']);
    return {
      kelas, kartuKelas, offsetWidth: 100, hidden: false,
      style: { display: '' }, dataset: {},
      classList: {
        add: (...k) => k.forEach(x => kelas.add(x)),
        remove: (...k) => k.forEach(x => kelas.delete(x)),
        contains: k => kelas.has(k),
      },
      querySelector: () => ({ classList: {
        add: (...k) => k.forEach(x => kartuKelas.add(x)),
        remove: (...k) => k.forEach(x => kartuKelas.delete(x)),
        contains: k => kartuKelas.has(k),
      } }),
    };
  }
  function jalankan(reduced, loginTersembunyi) {
    const ov = buatEl(['gone']);
    const login = buatEl(loginTersembunyi
      ? ['auth-v8', 'hidden', 'anim-masuk-siap'] : ['auth-v8', 'anim-masuk-siap']);
    const timers = [];
    let sekarang = 100000, rafJalan = 0, rafBatal = 0;
    const kanvas = {
      width: 0, height: 0,
      getContext: () => ({ clearRect() {}, beginPath() {}, arc() {}, fill() {}, fillStyle: '' }),
    };
    const sandbox = {
      document: {
        getElementById: id => id === 'loadingOverlay' ? ov
          : (id === 'loginView' ? login : (id === 'loadingPartikel' ? kanvas : null)),
      },
      window: {
        matchMedia: () => ({ matches: reduced }),
        addEventListener: () => {}, removeEventListener: () => {},
        innerWidth: 800, innerHeight: 600,
      },
      matchMedia: () => ({ matches: reduced }),
      setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; },
      clearTimeout: () => {},
      cancelAnimationFrame: () => { rafBatal++; },
      requestAnimationFrame: () => { rafJalan++; return rafJalan; },
      Date: { now: () => sekarang },
    };
    vm.createContext(sandbox);
    vm.runInContext(kode, sandbox);
    return {
      sandbox, ov, login, timers,
      maju: ms => { sekarang += ms; },
      raf: () => ({ rafJalan, rafBatal }),
      hidden: () => vm.runInContext('LOADING_HIDDEN', sandbox),
    };
  }

  // 1) Buka page, belum login: overlay gone, login langsung jalan.
  const A = jalankan(false, false);
  cek('vm buka page: overlay gone + LOADING_HIDDEN true, hide tidak melakukan apa-apa',
    A.ov.kelas.has('gone') && A.hidden() === true
    && (vm.runInContext('hideLoadingOverlay();', A.sandbox), A.timers.length === 0));
  vm.runInContext("putarAnimasiMasukAuthV204(document.getElementById('loginView'));", A.sandbox);
  cek('vm buka page: urutan masuk login jalan seketika tanpa menunggu loading',
    A.login.kelas.has('anim-masuk-jalan') && !A.login.kelas.has('anim-masuk-siap')
    && !A.login.kartuKelas.has('goyang'));

  // 2) Login berhasil: overlay tampil sekali, minimum dijaga.
  A.login.kelas.add('hidden');
  vm.runInContext('tampilkanLoadingSetelahLoginV206();', A.sandbox);
  const jmlTimer = A.timers.length;
  vm.runInContext('tampilkanLoadingSetelahLoginV206();', A.sandbox);
  cek('vm sesudah login: overlay tampil + partikel jalan, tampil kedua tidak restart/dobel',
    !A.ov.kelas.has('gone') && A.hidden() === false
    && A.raf().rafJalan >= 1 && A.timers.length === jmlTimer
    && A.timers.some(x => x.ms === 5000));
  vm.runInContext('hideLoadingOverlay();', A.sandbox); // dashboard siap seketika
  const tunda = A.timers[A.timers.length - 1];
  cek('vm sesudah login: hide terlalu awal ditunda sampai minimum 3,4 dtk',
    tunda.ms === 3400 && !A.ov.kelas.has('hide'));
  A.maju(3400); tunda.fn();
  const fade = A.timers.find(x => x.ms === 650);
  cek('vm sesudah minimum: overlay memudar 650ms, partikel berhenti, gerbang menu terbuka',
    A.ov.kelas.has('hide') && fade.ms === 650 && A.hidden() === true && A.raf().rafBatal >= 1);
  fade.fn();
  cek('vm sesudah fade: overlay gone total di atas aplikasi',
    A.ov.kelas.has('gone'));

  // 3) Sesi masih aktif saat buka page: login tidak berkedip.
  const S = jalankan(false, true);
  vm.runInContext('tampilkanLoadingSetelahLoginV206();', S.sandbox);
  S.maju(3400);
  vm.runInContext('hideLoadingOverlay();', S.sandbox);
  S.timers[S.timers.length - 1].fn();
  cek('vm sesi aktif: overlay tampil lalu hilang, kartu login tidak pernah diputar',
    S.ov.kelas.has('gone') && !S.login.kelas.has('anim-masuk-jalan')
    && S.login.kelas.has('anim-masuk-siap') && S.login.kelas.has('hidden'));

  // 4) Sesi berakhir selagi overlay tampil: paksa hilang + login jalan.
  const E = jalankan(false, true);
  vm.runInContext('tampilkanLoadingSetelahLoginV206();', E.sandbox);
  E.login.kelas.delete('hidden');
  vm.runInContext('hideLoadingOverlay(true);', E.sandbox);
  const timerSesudahPaksa = E.timers.length;
  vm.runInContext("putarAnimasiMasukAuthV204(document.getElementById('loginView'));", E.sandbox);
  cek('vm sesi berakhir: overlay gone seketika tanpa fade, login diputar ulang',
    E.ov.kelas.has('hide') && E.ov.kelas.has('gone') && E.hidden() === true
    && E.login.kelas.has('anim-masuk-jalan') && timerSesudahPaksa === 1);

  // 5) Failsafe: dashboard tidak pernah siap -> hilang di 5 detik.
  const F = jalankan(false, true);
  vm.runInContext('tampilkanLoadingSetelahLoginV206();', F.sandbox);
  F.maju(5000);
  F.timers.find(x => x.ms === 5000).fn();
  cek('vm failsafe 5 detik: overlay memudar walau aplikasi belum siap',
    F.ov.kelas.has('hide') && F.hidden() === true);

  // 6) Reduced-motion: tanpa minimum, tanpa partikel.
  const R = jalankan(true, false);
  vm.runInContext('tampilkanLoadingSetelahLoginV206(); hideLoadingOverlay();', R.sandbox);
  cek('vm reduced-motion: overlay langsung memudar tanpa minimum + tanpa partikel',
    R.ov.kelas.has('hide') && R.raf().rafJalan === 0);
}


console.log('== Skeleton Profil 360 tidak nyangkut (tambahan Fayhsa) ==');
cek('satu pintu muat section Profil: profil() + setProfileTab ringkasan memuat Orientasi+Tahap+Timeline',
  app.includes('function muatSectionProfil360V206(id)')
  && hitung(app, 'muatSectionProfil360V206(') === 3
  && app.includes("if (tab === 'ringkasan' && CUR_KLIEN) muatSectionProfil360V206(CUR_KLIEN.id);")
  && !app.includes("loadAlurTimelineSection(CUR_KLIEN.id); }"));
cek('ketiga loader menulis ke elemen terkini sesudah await + penjaga klien berganti',
  hitung(app, 'elemen terkini') >= 2
  && app.includes("const el = document.getElementById('alurTimelineSection');\n    if (!el || !CUR_KLIEN || String(CUR_KLIEN.id) !== String(id)) return;")
  && app.includes("const el = $('#orientasiSection'); // v2.06")
  && app.includes("const el = $('#tahapSection'); // v2.06"));
cek('seksi Pernyataan Kesanggupan Klien hilang bersih (situs render + fungsi + handler)',
  !app.includes('pernyataanSectionHTML') && !app.includes('savePernyataan')
  && !app.includes('Simpan Status Pernyataan') && !app.includes('pernyataanChk')
  && !html.includes('Pernyataan Kesanggupan Klien'));
cek('tanpa placeholder kosong: Pengakhiran langsung diikuti skeleton Orientasi',
  app.includes("${pengakhiranSectionHTML(k)}\n    <div id=\"orientasiSection\">"));
cek('label konteks lain dipertahankan jujur: orientasi + penjamin, data/endpoint server utuh',
  app.includes('id="mOrPernyataan"') && app.includes('Pernyataan Penjamin'));
{
  // vm: re-render di tengah loader (simpul section diganti
  // skeleton baru) — hasil loader harus masuk ke simpul baru,
  // bukan simpul lama yang lepas; skeleton tidak nyangkut.
  const ambil = (mulai, akhir) => app.slice(app.indexOf(mulai), app.indexOf(akhir, app.indexOf(mulai)));
  const kodeProfil = ambil('async function loadAlurTimelineSection', 'function renderProfile()')
    + ambil('async function loadOrientasiSection', 'function openOrientasiModal');
  const elemen = {};
  const buatSection = () => ({ innerHTML: 'SKELETON' });
  let selesaikanApi = null;
  const sandbox = {
    document: { getElementById: id => elemen[id] || null },
    $: sel => elemen[sel.slice(1)] || null,
    api: () => new Promise(r => { selesaikanApi = r; }),
    CUR_KLIEN: { id: 7 }, CUR_TAB: 'ringkasan',
    esc: s => String(s ?? ''), fmtTgl: s => String(s || '-'),
    klienSedangDibimbingUI: () => true,
    alurTahapBadge: () => '', alurEventIcon: () => '',
    renderProfile: () => {},
  };
  vm.createContext(sandbox);
  vm.runInContext(kodeProfil, sandbox);
  const jalan = async (fn, data, idSection, penanda) => {
    const lama = buatSection(); elemen[idSection] = lama;
    const janji = vm.runInContext(fn, sandbox);
    const baru = buatSection(); elemen[idSection] = baru; // re-render mengganti simpul
    selesaikanApi(data);
    await janji;
    return baru.innerHTML.includes(penanda) && lama.innerHTML === 'SKELETON';
  };
  cek('vm tahap: re-render di tengah loader, data masuk simpul baru (skeleton hilang)',
    await jalan('loadTahapSection(7)', { tahap: 'AWAL', tgl_mulai: '2026-01-01', tgl_akhir: '2027-01-01' }, 'tahapSection', 'Tahap Bimbingan'));
  cek('vm orientasi: re-render di tengah loader, data masuk simpul baru',
    await jalan('loadOrientasiSection(7)', [], 'orientasiSection', 'Orientasi'));
  cek('vm timeline: re-render di tengah loader, data masuk simpul baru',
    await jalan('loadAlurTimelineSection(7)', [], 'alurTimelineSection', 'Timeline Alur'));
  // Ganti tab kembali ke Ringkasan memuat ketiga section.
  const terpanggil = [];
  sandbox.loadOrientasiSection = () => terpanggil.push('orientasi');
  sandbox.loadTahapSection = () => terpanggil.push('tahap');
  sandbox.loadAlurTimelineSection = () => terpanggil.push('timeline');
  vm.runInContext("setProfileTab('ringkasan')", sandbox);
  cek('vm setProfileTab ringkasan memuat Orientasi + Tahap + Timeline (bukan Timeline saja)',
    terpanggil.join(',') === 'orientasi,tahap,timeline', terpanggil.join(','));
}

console.log('== Server sandbox: halaman + sesi + login asli ==');
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v206-'));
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
  const port = 35101 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v206', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
  cek('halaman tersaji: overlay mulai gone, body tanpa loading-awal, form login ada',
    halaman.includes('<div id="loadingOverlay" class="gone" hidden style="display:none"')
    && !halaman.includes('loading-awal')
    && halaman.includes('id="lgUser"') && halaman.includes('id="loginBtn"')
    && (halaman.match(/src="gedung-login\.jpg\?v=\d+"/g) || []).length === 2);
  const appSaji = await (await fetch(sv.base + '/app.js')).text();
  cek('app.js tersaji v2.06 + loading sesudah login satu pintu start()',
    appSaji.includes("const APP_VERSION = 'v2.09';")
    && appSaji.includes('function tampilkanLoadingSetelahLoginV206()')
    && !appSaji.includes('initLoadingOverlay'));
  const cssSaji = await (await fetch(sv.base + '/style.css')).text();
  cek('style.css tersaji: overlay gone + animasi overlay utuh',
    cssSaji.includes('#loadingOverlay.gone{display:none}')
    && cssSaji.includes('animation:loadingLogoMasuk 2.3s'));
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
  cek('sesi aktif /api/me menjawab user (jalur overlay sesudah login, tanpa kedip form)',
    meSesi.ok && isiMe.user && isiMe.user.username === 'admin',
    'status=' + meSesi.status);
} finally { await sv.berhenti(); }

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
