// Uji v2.04 — animasi form login digerbang + diputar saat tampil
// (sejak v2.06: langsung sesudah cek sesi, tanpa loading awal).
// Keluhan Fayhsa 18 Des 2026: form login tidak terlihat
// beranimasi seperti contoh preview. Akar masalah v2.02/v2.03:
// animasi urutan masuk terpasang sejak cat pertama dan hanya
// di-pause selama overlay loading awal tampil, lalu dilepas
// bersamaan fade overlay (awal urutan tertutup) dan habis
// diam-diam selagi login tersembunyi (sesi aktif), tanpa
// pernah diputar ulang saat login ditampilkan lagi.
// Perbaikan: urutan digerbang .anim-masuk-jalan, dipasang
// putarAnimasiMasukAuthV204() saat shell terlihat (v2.06:
// cek sesi belum login / sesi berakhir / ganti password),
// diputar ulang tiap login/ganti password tampil lagi.
// Tanpa Playwright: statis + vm perilaku + server sandbox.
// Penyesuaian v2.04 (Fayhsa 21:20 WIB): skeleton sehalaman
// konten + siluet section per menu ikut diuji di bawah.
// Jalankan dari root salinan uji: node tools/test-v204.mjs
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
cek('APP_VERSION tepat satu definisi = v2.04',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.09';"));
cek('definisi v2.04 di AGENTS.md sesudah v2.03, sebelum Sebelum push',
  agents.indexOf('## Definisi v2.04') > agents.indexOf('## Definisi v2.03')
  && agents.indexOf('## Definisi v2.04') < agents.indexOf('## Sebelum push')
  && agents.includes('anim-masuk-jalan')
  && agents.includes('putarAnimasiMasukAuthV204'));
cek('tanpa dependensi baru (package.json tetap 9 dependensi existing)',
  Object.keys(pkg.dependencies).length === 9
  && !JSON.stringify(pkg).match(/gsap|aos|scrollreveal|framer|motion/i));
cek('kurung CSS seimbang', (css.match(/{/g) || []).length === (css.match(/}/g) || []).length);

console.log('== Akar masalah dikunci: tidak ada lagi pause / animasi tanpa gerbang ==');
cek('aturan animation-play-state paused lama hilang total',
  !css.includes('animation-play-state:paused'));
cek('animasi dasar fadeUp v1.90 pada kiri/kartu dibuang (tidak jalan di belakang overlay)',
  !css.includes('.auth-v8 .kiri{align-self:end;max-width:540px;color:#fff;animation:fadeUp')
  && !css.includes('animation:fadeUp 1.2s .35s ease-out both'));
const barisAnimasiAuth = css.split('\n').filter(b =>
  /animation:(turunHalusV202|naikHalusV202|kartuMasukV202|logoPopV202|garisEmasV202|garisKutipanV202|kabutJelasV202|melayangV202|kilauTombolV203)/.test(b));
cek('semua aturan animasi masuk/loop auth di bawah gerbang .anim-masuk-jalan',
  barisAnimasiAuth.length >= 15
  && barisAnimasiAuth.every(b => b.includes('.auth-v8.anim-masuk-jalan')),
  barisAnimasiAuth.filter(b => !b.includes('anim-masuk-jalan')).join(' | '));
cek('kedua shell mulai .anim-masuk-siap (bar/kutipan/kartu sembunyi + tak bisa diklik, gedung terlihat)',
  html.includes('<section id="loginView" class="auth-v8 anim-masuk-siap">')
  && html.includes('<section id="changePwView" class="auth-v8 hidden anim-masuk-siap">')
  && css.includes('.auth-v8.anim-masuk-siap .bar-atas,.auth-v8.anim-masuk-siap .kiri,.auth-v8.anim-masuk-siap .kartu{opacity:0;pointer-events:none}'));

console.log('== Urutan masuk persis preview, jelas terlihat ==');
cek('bar atas turun -> kutipan kabur-jelas + garis emas -> kartu miring -> logo pop+napas loop',
  css.includes('.auth-v8.anim-masuk-jalan .kementerian{animation:turunHalusV202 1.1s .1s ease-out backwards}')
  && css.includes('.auth-v8.anim-masuk-jalan .bar-atas .tema-toggle{animation:turunHalusV202 1.1s .45s ease-out backwards}')
  && css.includes('.auth-v8.anim-masuk-jalan .auth-quote p{animation:kabutJelasV202 1.6s .9s ease-out backwards}')
  && css.includes('.auth-v8.anim-masuk-jalan .auth-quote::before{animation:garisKutipanV202 1.4s .75s ease-out backwards}')
  && css.includes('.auth-v8.anim-masuk-jalan .kartu{animation:kartuMasukV202 1.5s .55s cubic-bezier(.22,.9,.3,1) backwards}')
  && css.includes('.auth-v8.anim-masuk-jalan .logo-chip{animation:logoPopV202 1.15s 1.1s cubic-bezier(.22,.9,.3,1.25) backwards,logoNapasV203 2.6s 2.25s ease-in-out infinite alternate}'));
cek('isian NIP/password + tombol naik bergiliran, kilau tombol loop, catatan/kaki menyusul',
  css.includes('.auth-v8.anim-masuk-jalan .kartu form>*{animation:naikHalusV202 .9s ease-out backwards}')
  && css.includes('.auth-v8.anim-masuk-jalan .kartu form>*:nth-child(1){animation-delay:1.95s}')
  && css.includes('.auth-v8.anim-masuk-jalan .kartu form>*:nth-child(2){animation-delay:2.07s}')
  && css.includes('.auth-v8.anim-masuk-jalan .kartu form>*:nth-child(5){animation-delay:2.47s}')
  && css.includes('.auth-v8.anim-masuk-jalan .primary::after{animation:kilauTombolV203 3.4s 3.1s ease-in-out infinite}')
  && css.includes('.auth-v8.anim-masuk-jalan .catatan{animation:naikHalusV202 .9s 2.7s ease-out backwards}')
  && css.includes('.auth-v8.anim-masuk-jalan .kaki{animation:naikHalusV202 .9s 2.85s ease-out backwards}'));
cek('amplitudo gerak dinaikkan sedikit supaya jelas di HP (turun 22, naik 26, kartu 42/scale .95/rotateX 6)',
  css.includes('@keyframes turunHalusV202{from{opacity:0;transform:translateY(-22px)}')
  && css.includes('@keyframes naikHalusV202{from{opacity:0;transform:translateY(26px)}')
  && css.includes('@keyframes kartuMasukV202{from{opacity:0;transform:perspective(900px) translateY(42px) scale(.95) rotateX(6deg)}'));
cek('goyang gagal + tanpa-anim-masuk tetap mengalahkan animasi masuk bergerbang',
  css.includes('.auth-v8 .kartu.goyang,.auth-v8.anim-masuk-jalan .kartu.goyang{animation:goyangV202 .45s ease}')
  && css.includes('.auth-v8 .kartu.tanpa-anim-masuk,.auth-v8.anim-masuk-jalan .kartu.tanpa-anim-masuk{animation:none}'));
cek('isian tetap bisa diklik selama animasi (tidak ada pointer-events mati di aturan jalan)',
  !css.split('\n').some(b => b.includes('.auth-v8.anim-masuk-jalan') && b.includes('pointer-events:none')));

console.log('== Pemicu putar: cek sesi belum login + tiap tampil lagi (v2.06) ==');
cek('urutan diputar begitu cek sesi memastikan belum login, hide overlay tidak lagi memutar auth',
  app.includes('function putarAnimasiMasukAuthV204(el)')
  && app.includes("if (!ME && seqBootV207 === AUTH_SEQ_V207) putarAnimasiMasukAuthV204($('#loginView'));") // v2.07 token boot
  && !app.includes('putarAnimasiMasukAuthTerlihatV204')
  && app.includes("setTimeout(() => { if (LOADING_HIDDEN && seqFadeV207 === LOADING_SEQ_V207) ov.classList.add('gone'); }, 650);")); // v2.07 fade bertoken
cek('putar ulang membersihkan goyang/tanpa-anim-masuk + reflow + lepas siap pasang jalan',
  app.includes("kartu.classList.remove('goyang', 'tanpa-anim-masuk')")
  && app.includes("el.classList.remove('anim-masuk-jalan');")
  && app.includes('void el.offsetWidth;')
  && app.includes("el.classList.remove('anim-masuk-siap');")
  && app.includes("el.classList.add('anim-masuk-jalan');"));
cek('sesi berakhir -> overlay paksa hilang + login diputar ulang; ganti password tampil -> diputar (2 jalur must_change)',
  app.includes('hideLoadingOverlay(true);')
  && app.includes("putarAnimasiMasukAuthV204(document.getElementById('loginView'));")
  && hitung(app, "putarAnimasiMasukAuthV204($('#changePwView')); }") === 2);
cek('loading setelah login minimum 3,4 dtk + failsafe 5 dtk utuh (v2.06); overlay menu tanpa minimum di atas data (v2.05)',
  app.includes('const LOADING_MIN_V203 = 3400;')
  && app.includes('setTimeout(hideLoadingOverlay, 5000)')
  && app.includes('const MENU_LOADING_MAKS_MS = 8000;') && !app.includes('MENU_LOADING_MIN_MS ='));

console.log('== Perilaku vm: login langsung, overlay hanya sesudah login (v2.06) ==');
{
  const awal = app.indexOf('const LOADING_MIN_V203');
  const akhir = app.indexOf('/* ---------- v1.90', awal);
  cek('blok loading + putar animasi ketemu untuk uji vm', awal > -1 && akhir > awal);
  const kode = app.slice(awal, akhir);
  function buatEl(kelasAwal) {
    const kelas = new Set(kelasAwal);
    const kartuKelas = new Set(['kartu', 'goyang', 'tanpa-anim-masuk']);
    return {
      kelas, kartuKelas, offsetWidth: 100,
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
    const ov = buatEl(['gone']); // v2.06 mulai tidak tampil
    const login = buatEl(loginTersembunyi
      ? ['auth-v8', 'hidden', 'anim-masuk-siap'] : ['auth-v8', 'anim-masuk-siap']);
    const timers = [];
    let sekarang = 100000;
    const sandbox = {
      document: {
        getElementById: id => id === 'loadingOverlay' ? ov : (id === 'loginView' ? login : null),
        querySelectorAll: sel => sel === '.auth-v8:not(.hidden)'
          ? (login.kelas.has('hidden') ? [] : [login]) : [],
      },
      window: { matchMedia: () => ({ matches: reduced }), addEventListener: () => {}, removeEventListener: () => {} },
      matchMedia: () => ({ matches: reduced }),
      setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; },
      clearTimeout: () => {}, cancelAnimationFrame: () => {}, requestAnimationFrame: () => 0,
      Date: { now: () => sekarang },
    };
    vm.createContext(sandbox);
    vm.runInContext(kode, sandbox);
    return { sandbox, ov, login, timers, maju: ms => { sekarang += ms; } };
  }
  // Buka page belum login: overlay gone, urutan masuk login
  // diputar langsung (cek sesi), tanpa menunggu loading.
  const L = jalankan(false, false);
  cek('vm: buka page overlay gone, login siap diputar langsung tanpa loading awal',
    L.ov.kelas.has('gone') && L.login.kelas.has('anim-masuk-siap'));
  vm.runInContext("putarAnimasiMasukAuthV204(document.getElementById('loginView'));", L.sandbox);
  cek('vm: urutan masuk login jalan seketika, siap dilepas, goyang lama dibersihkan',
    L.login.kelas.has('anim-masuk-jalan') && !L.login.kelas.has('anim-masuk-siap')
    && !L.login.kartuKelas.has('goyang') && !L.login.kartuKelas.has('tanpa-anim-masuk'));
  // Sesudah login berhasil: overlay diputar, hide awal ditunda
  // minimum, sesudah minimum memudar lalu gone; hide TIDAK
  // memutar ulang urutan login.
  L.login.kelas.add('hidden');
  vm.runInContext('tampilkanLoadingSetelahLoginV206();', L.sandbox);
  cek('vm: sesudah login overlay tampil (gone lepas)', !L.ov.kelas.has('gone'));
  vm.runInContext('hideLoadingOverlay();', L.sandbox);
  const tunda = L.timers[L.timers.length - 1];
  cek('vm: hide terlalu awal ditunda 3,4 dtk, overlay tetap tampil di atas aplikasi',
    tunda.ms === 3400 && !L.ov.kelas.has('hide'));
  L.maju(3400); tunda.fn();
  const fade = L.timers[L.timers.length - 1];
  cek('vm: sesudah minimum overlay mulai memudar di atas aplikasi siap',
    L.ov.kelas.has('hide') && fade.ms === 650);
  fade.fn();
  cek('vm: sesudah fade overlay gone total, urutan login tidak diputar ulang oleh hide',
    L.ov.kelas.has('gone') && L.login.kelas.has('hidden'));
  // Putar ulang (sesi berakhir): jalan dilepas-pasang lagi.
  L.login.kartuKelas.add('goyang'); L.login.kartuKelas.add('tanpa-anim-masuk');
  vm.runInContext("putarAnimasiMasukAuthV204(document.getElementById('loginView'));", L.sandbox);
  cek('vm: putar ulang sesudah sesi berakhir memasang jalan lagi + membersihkan goyang',
    L.login.kelas.has('anim-masuk-jalan') && !L.login.kartuKelas.has('goyang')
    && !L.login.kartuKelas.has('tanpa-anim-masuk'));
  // Sesi aktif saat buka page: login tidak pernah diputar
  // (tidak berkedip), overlay sesudah login tampil lalu hilang
  // sesudah minimum; login tampil lagi baru urutan jalan.
  const S = jalankan(false, true);
  vm.runInContext('tampilkanLoadingSetelahLoginV206();', S.sandbox);
  cek('vm: sesi aktif overlay tampil, urutan login tidak diputar diam-diam',
    !S.ov.kelas.has('gone') && !S.login.kelas.has('anim-masuk-jalan')
    && S.login.kelas.has('anim-masuk-siap'));
  S.maju(3400);
  vm.runInContext('hideLoadingOverlay();', S.sandbox);
  S.timers[S.timers.length - 1].fn();
  cek('vm: sesi aktif overlay hilang sesudah minimum, login tetap belum diputar',
    S.ov.kelas.has('gone') && !S.login.kelas.has('anim-masuk-jalan'));
  S.login.kelas.delete('hidden');
  vm.runInContext("putarAnimasiMasukAuthV204(document.getElementById('loginView'));", S.sandbox);
  cek('vm: login ditampilkan lagi -> urutan diputar dari awal',
    S.login.kelas.has('anim-masuk-jalan') && !S.login.kelas.has('anim-masuk-siap'));
  // Reduced-motion: tanpa minimum, form tidak tersembunyi siap.
  const R = jalankan(true, false);
  vm.runInContext('tampilkanLoadingSetelahLoginV206(); hideLoadingOverlay();', R.sandbox);
  R.timers[R.timers.length - 1].fn();
  cek('vm: reduced-motion overlay sesudah login langsung hilang tanpa minimum',
    R.ov.kelas.has('hide') && R.ov.kelas.has('gone'));
}

console.log('== Yang dipertahankan: gedung, kutipan, form asli, tanpa selamat datang ==');
cek('gedung cinematic + pan MIGRASI + cahaya toggle utuh',
  hitung(html, 'src="gedung-login.jpg" onerror=') === 2
  && app.includes('mulaiPanGedungLoginV190')
  && css.includes('html[data-tema="gelap"] .auth-v8 .gedung{filter:brightness(.6)'));
cek('kutipan PASTI utuh di kedua shell',
  hitung(html, 'PASTI (Profesional, Akuntabel, Sinergi, Transparan, dan Inovatif)') === 2);
cek('logo asli tanpa cincin + form NIP/password + mata + Lupa password + versi',
  !html.includes('cincin-logo') && !css.includes('cincin-logo')
  && hitung(html, '<div class="logo-chip"><img src="logo-mark-putih.svg" alt="Logo MONALISA"></div>') === 2
  && html.includes('id="lgUser"') && html.includes('id="lgPass"')
  && html.includes("togglePw('lgPass', this)") && html.includes('Lupa password?')
  && hitung(html, 'data-app-version') === 3);
cek('tanpa overlay/transisi selamat datang, alur login asli utuh',
  !html.includes('Selamat datang di MONALISA') && !html.includes('masuk-overlay')
  && app.includes("api('/api/login', { method: 'POST', timeoutMs: 15000, body: JSON.stringify({ nip: $('#lgUser').value.trim(), username: $('#lgUser').value.trim(), password: $('#lgPass').value }) })") // v2.07 timeout auth
  && app.includes('else start();'));
cek('prefers-reduced-motion mematikan animasi auth + siap tidak menyembunyikan form',
  css.includes('.auth-v8 *,.auth-v8 *::before,.auth-v8 *::after{animation:none!important;transition:none!important}')
  && css.includes('.auth-v8.anim-masuk-siap .bar-atas,.auth-v8.anim-masuk-siap .kiri,.auth-v8.anim-masuk-siap .kartu{opacity:1;pointer-events:auto}'));

console.log('== Penyesuaian v2.04: skeleton sehalaman + siluet section per menu ==');
cek('definisi penyesuaian skeleton v2.04 di AGENTS.md (versi tetap v2.04)',
  agents.includes('Penyesuaian v2.04 — Skeleton Sehalaman Konten + Siluet Section per Menu (APP_VERSION tetap v2.04)')
  && agents.includes('SKELETON_JENIS_MENU'));
cek('overlay menutup seluruh kolom konten sampai bawah layar (bukan tumpukan puncak saja)',
  css.includes('#menuLoading{position:fixed;top:70px;left:228px;bottom:0;')
  && css.includes('width:calc(100vw - 228px);z-index:95;overflow:hidden;')
  && css.includes('padding:30px 28px 24px;box-sizing:border-box;')
  && css.includes('background:var(--bg);')
  && css.includes('#menuLoading{top:66px;left:0;width:100vw;padding:16px}')
  && app.includes("document.querySelector('.app-main')")
  && app.includes('ov.style.top = Math.round(rTop.bottom)')
  && app.includes('ov.style.left = Math.round(rKolom.left)')
  && app.includes('ov.style.width = Math.round(rKolom.width)'));
cek('skeleton inline setinggi area konten + pengisi memanjang (footer tidak naik, tanpa celah)',
  css.includes('.skeleton-halaman{display:flex;flex-direction:column;')
  && css.includes('min-height:calc(100vh - 196px);min-height:calc(100dvh - 196px)')
  && css.includes('#menuLoading .skeleton-halaman{height:100%;min-height:0;')
  && css.includes('.skeleton-section .skel-pengisi{flex:1;margin-bottom:0}'));
cek('show() + semua cabang showIsi + Profil 360 + detail Sidang memakai jenis menu tujuan',
  app.includes('tampilkanLoadingMenu(skeletonJenisMenu(view, arg))')
  && (app.match(/v\.innerHTML = skeleton\(3, false, skeletonJenisMenu\(view, arg\)\);/g) || []).length >= 31
  && app.includes("v.innerHTML = skeleton(3, false, 'profil');")
  && app.includes("v.innerHTML = skeleton(3, false, 'detail');")
  && app.includes('ov.innerHTML = skeleton(3, true, jenis || \'umum\');')
  && !app.includes('skeleton(2)'));
cek('gelap/terang + reduced-motion + cetak + HP sempit skeleton utuh',
  css.includes('html[data-tema="gelap"] .skeleton{background:linear-gradient(90deg,#16294A')
  && css.includes('.logo-brand-anim img,.loading-progress span,.skeleton{')
  && css.includes('#menuLoading{display:none!important}.skeleton-halaman{display:none!important}')
  && css.includes('.skel-stat{grid-template-columns:repeat(2,1fr)}')
  && css.includes('.skel-dua{grid-template-columns:1fr}')
  && css.includes('.skel-form{grid-template-columns:1fr}'));
cek('kartu skeleton dilewati animasi gulir v2.01 (tidak tersembunyi menunggu gulir)',
  app.includes("if (el.classList.contains('kartu-skeleton')) return;"));
{
  // Unit fungsi asli: pemetaan menu -> jenis + siluet tiap jenis.
  const segSkel = app.slice(app.indexOf('const SKELETON_JENIS_MENU'),
    app.indexOf('// v1.62 — particle portrait logo loading'));
  const apiSkel = new Function('requestAnimationFrame', 'pasangParticleLogo',
    segSkel + '\nreturn { skeleton, skeletonJenisMenu, SKELETON_JENIS_MENU };')(
    () => {}, () => {});
  const menuNav = ['dashboard', 'tugas-saya', 'registrasi', 'klien', 'perbaikan',
    'litmas', 'pendampingan', 'anev', 'sidang', 'monitoring', 'peta',
    'pembimbingan', 'izin', 'pengawasan', 'tahap', 'kelompok', 'tugas-pk',
    'bimker', 'pelanggaran', 'laporan', 'agenda', 'referensi', 'users',
    'hak-akses', 'fungsi', 'admin-fonnte', 'arsip', 'audit-log'];
  cek('inventaris: 28 menu sidebar + wizard + Profil 360 + Alur terpetakan (31 permukaan)',
    menuNav.length === 28
    && menuNav.every(m => apiSkel.SKELETON_JENIS_MENU[m])
    && Object.keys(apiSkel.SKELETON_JENIS_MENU).length === 31
    && apiSkel.SKELETON_JENIS_MENU['registrasi-wizard'] === 'wizard'
    && apiSkel.SKELETON_JENIS_MENU.profil === 'profil'
    && apiSkel.SKELETON_JENIS_MENU.alur === 'grafik');
  cek('permukaan detail memakai siluet detail, tab sidang tetap tab-tabel',
    apiSkel.skeletonJenisMenu('registrasi', 5) === 'detail'
    && apiSkel.skeletonJenisMenu('sidang', 9) === 'detail'
    && apiSkel.skeletonJenisMenu('sidang', 'antrean') === 'tab-tabel'
    && apiSkel.skeletonJenisMenu('sidang', 'jadwal') === 'tab-tabel'
    && apiSkel.skeletonJenisMenu('alur', 3) === 'detail'
    && apiSkel.skeletonJenisMenu('izin', 2) === 'detail'
    && apiSkel.skeletonJenisMenu('kelompok', 1) === 'detail'
    && apiSkel.skeletonJenisMenu('tidak-ada') === 'umum');
  const siluet = {};
  for (const j of ['beranda', 'tabel-stat', 'tabel', 'tab-tabel', 'tugas',
      'daftar', 'grafik', 'peta', 'wizard', 'profil', 'detail', 'panel',
      'matriks', 'umum']) siluet[j] = apiSkel.skeleton(3, true, j);
  const punya = (j, ...tanda) => tanda.every(t => siluet[j].includes(t));
  cek('siluet Beranda: statistik + donut/batang + pipeline + daftar',
    punya('beranda', 'skel-stat', 'skel-donut', 'skel-grafik', 'skel-pipeline', 'skel-daftar-baris'));
  cek('siluet Monitoring/Laporan: statistik + pipeline + grafik + tabel',
    punya('grafik', 'skel-stat', 'skel-pipeline', 'skel-grafik', 'skel-tabel-baris'));
  cek('siluet Peta: bidang peta besar + legenda chip + daftar/tabel',
    punya('peta', 'skel-peta', 'skel-chips', 'skel-tabel-baris'));
  cek('siluet Wizard: stepper + form; Profil/detail: kepala avatar + tab/rincian',
    punya('wizard', 'skel-stepper', 'skel-form')
    && punya('profil', 'skel-avatar-besar', 'skel-tabs', 'skel-kv')
    && punya('detail', 'skel-avatar-besar', 'skel-kv', 'skel-tabel-baris'));
  cek('siluet tab-tabel/tabel-stat/tabel/tugas/daftar/panel/matriks sesuai section-nya',
    punya('tab-tabel', 'skel-tabs', 'skel-toolbar', 'skel-tabel-baris', 'skel-pager')
    && punya('tabel-stat', 'skel-stat', 'skel-tabel-baris')
    && punya('tabel', 'skel-toolbar', 'skel-tabel-baris', 'skel-pager')
    && punya('tugas', 'skel-toolbar', 'skel-daftar-baris')
    && punya('daftar', 'skel-stat', 'skel-daftar-baris')
    && punya('panel', 'skel-form', 'skel-tabel-baris')
    && punya('matriks', 'skel-matriks-baris', 'skel-kotak'));
  cek('semua siluet: wadah sehalaman berjenis + kartu logo + pengisi, jauh lebih penuh dari 3 kartu lama',
    Object.entries(siluet).every(([j, h]) =>
      h.includes(`data-skeleton-jenis="${j}"`)
      && h.includes('menu-loading-kartu') && h.includes('skel-pengisi')
      && (h.match(/class="skeleton/g) || []).length >= 35
      && !h.includes('undefined')));
  // Unit overlay: geometri kolom konten desktop + HP.
  const segOv = segSkel + app.slice(app.indexOf('const MENU_LOADING_MAKS_MS'),
    app.indexOf('// v1.60 — animasi logo brand overlay loading'));
  let geo = { kolom: { left: 228, width: 1212 }, topBottom: 70 };
  const elemen = {};
  const buatEl = () => {
    const kelas = new Set();
    return { id: '', innerHTML: '', attrs: {}, style: {},
      classList: { add: c => kelas.add(c), remove: c => kelas.delete(c), contains: c => kelas.has(c) },
      setAttribute(k, v) { this.attrs[k] = v; } };
  };
  const apiOv = new Function('document', 'window', 'requestAnimationFrame',
    'setTimeout', 'pasangParticleLogo',
    segOv + '\nreturn { tampilkanLoadingMenu, selesaiLoadingMenu };')(
    { getElementById: id => elemen[id] || null, createElement: () => buatEl(),
      body: { appendChild: el => { elemen[el.id] = el; } },
      querySelector: sel => sel === '.app-main'
        ? { getBoundingClientRect: () => geo.kolom }
        : sel === '.topbar' ? { getBoundingClientRect: () => ({ bottom: geo.topBottom }) } : null },
    { matchMedia: () => ({ matches: false }) },
    fn => fn(), (fn, ms) => 1, () => {});
  apiOv.tampilkanLoadingMenu('peta');
  const ov = elemen.menuLoading;
  cek('unit overlay desktop: menutup kolom konten dari bawah topbar (left=228, lebar kolom penuh)',
    ov.style.top === '70px' && ov.style.left === '228px' && ov.style.width === '1212px'
    && ov.innerHTML.includes('data-skeleton-jenis="peta"')
    && ov.innerHTML.includes('skel-peta'), JSON.stringify(ov.style));
  geo = { kolom: { left: 0, width: 390 }, topBottom: 66 };
  apiOv.tampilkanLoadingMenu('wizard');
  cek('unit overlay HP: selebar layar dari bawah topbar, siluet wizard',
    ov.style.top === '66px' && ov.style.left === '0px' && ov.style.width === '390px'
    && ov.innerHTML.includes('skel-stepper'), JSON.stringify(ov.style));
}

cek('layer: topbar+dropdown Profil/Logout (96) di atas konten/skeleton (95), di bawah sidebar HP (97)/modal (100)/toast (200)',
  css.includes('.topbar{position:sticky;top:0;z-index:96;')
  && css.includes('.user-dropdown{position:absolute;right:0;')
  && css.includes('min-width:180px;max-width:calc(100vw - 24px)')
  && /\.sidebar\{position:fixed;[^}]*z-index:97/.test(css)
  && /\.side-scrim\{position:fixed;inset:0;[^}]*z-index:96/.test(css)
  && css.includes('.modal-root{position:fixed;inset:0;z-index:100;')
  && css.includes('#toastRoot{position:fixed;bottom:20px;right:20px;z-index:200;pointer-events:none;')
  && css.includes('.peta-map{position:relative;')
  && agents.includes('Sweep layer semua menu + dropdown Profil/Logout'));
cek('dropdown user tertutup klik luar/Escape, Profil+Logout tetap pintu existing',
  app.includes("!e.target.closest('.user-menu')")
  && app.includes("e.key === 'Escape'")
  && html.includes('onclick="openProfilModal()"')
  && html.includes('onclick="logout()"'));
cek('amplitudo animasi gulir dikuatkan: naik 36px+scale .97, .7 dtk, jeda 70ms, pemicu -12%, tetap ringan',
  css.includes('#appView .gulir-siap{opacity:0;transform:translateY(36px) scale(.97);transition:opacity .7s ease,transform .7s cubic-bezier(.2,.7,.3,1);animation:none}')
  && app.includes("Math.min(urutan || 0, 4) * 70")
  && app.includes("rootMargin: '0px 0px -12% 0px'")
  && agents.includes('Amplitudo animasi gulir dikuatkan'));
console.log('== Server sandbox: login asli + berkas tersaji ==');
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v204-'));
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
  const port = 34801 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v204', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
  cek('halaman tersaji: kedua shell siap-animasi, gedung + kutipan PASTI, tanpa selamat datang',
    halaman.includes('<section id="loginView" class="auth-v8 anim-masuk-siap">')
    && halaman.includes('<section id="changePwView" class="auth-v8 hidden anim-masuk-siap">')
    && (halaman.match(/src="gedung-login\.jpg\?v=\d+"/g) || []).length === 2
    && !halaman.includes('Selamat datang di MONALISA'));
  const appSaji = await (await fetch(sv.base + '/app.js')).text();
  cek('app.js tersaji v2.06 + pemicu putar login langsung (tanpa loading awal)',
    appSaji.includes("const APP_VERSION = 'v2.09';")
    && appSaji.includes('function tampilkanLoadingSetelahLoginV206()')
    && !appSaji.includes('putarAnimasiMasukAuthTerlihatV204'));
  const cssSaji = await (await fetch(sv.base + '/style.css')).text();
  cek('style.css tersaji gerbang anim-masuk-jalan, tanpa pause lama',
    cssSaji.includes('.auth-v8.anim-masuk-jalan .kartu{animation:kartuMasukV202')
    && !cssSaji.includes('animation-play-state:paused'));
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
