// Uji v2.14 — Animasi login terlihat saat halaman benar-benar
// terlihat (kembali dari aplikasi/tab lain) + kilau tombol
// Masuk loop jelas. Akar v2.13: timeline CSS persis preview
// sudah jalan sejak cat pertama tetapi selesai sebelum halaman
// terlihat di HP (dimuat selagi di Termux/tab lama), putar
// ulang boot ditahan isi autofill, kilau siklus 3,4 dtk redup
// + jeda gelap panjang terasa tidak loop.
// Bukti: statis CSS/HTML terparse + vm skrip inline & boot.
// Tanpa Playwright. Jalankan dari root salinan uji:
//   node tools/test-v214.mjs
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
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
  && app.includes("const APP_VERSION = 'v2.86';"));
cek('definisi v2.15 di arsip sesudah v2.14, sebelum Sebelum push',
  agents.indexOf('## Definisi v2.15') > agents.indexOf('## Definisi v2.14')
  && agents.indexOf('## Definisi v2.15') < agents.indexOf('## Sebelum push'));
cek('dependensi 10 termasuk sharp v2.59', Object.keys(pkg.dependencies).length === 10 && !!pkg.dependencies.sharp);
cek('kurung CSS seimbang', (css.match(/{/g) || []).length === (css.match(/}/g) || []).length);

console.log('== Timeline masuk persis preview tetap utuh ==');
const aturanLogin = [
  '.auth-v8.anim-masuk-jalan .kementerian{animation:dariKiriV215 .85s .08s cubic-bezier(.22,.9,.3,1) backwards}',
  '.auth-v8.anim-masuk-jalan .bar-atas .tema-toggle{animation:togglePutarV215 .8s .36s cubic-bezier(.22,.9,.3,1) backwards}',
  '.auth-v8.anim-masuk-jalan .eyebrow{animation:eyebrowMekarV215 .8s .45s ease-out backwards}',
  '.auth-v8.anim-masuk-jalan .auth-quote::before{animation:garisKutipanV202 1.05s .6s ease-out backwards}',
  '.auth-v8.anim-masuk-jalan .auth-quote p{animation:kutipanMasukV215 1.15s .72s cubic-bezier(.22,.9,.3,1) backwards}',
  '.auth-v8.anim-masuk-jalan .kartu{animation:kartuMasukV215 1.05s .5s cubic-bezier(.22,.9,.3,1) backwards}',
  '.auth-v8.anim-masuk-jalan .logo-asli{animation:logoPopV215 .9s .92s cubic-bezier(.22,.9,.3,1.2) backwards,logoMelayangV215 5.2s ease-in-out 2s infinite}',
  '.auth-v8.anim-masuk-jalan .pemisah{animation:garisEmasV202 .9s 1.3s ease-out backwards}',
  '.auth-v8.anim-masuk-jalan .catatan{animation:naikHalusV202 .65s 2.14s ease-out backwards}',
  '.auth-v8.anim-masuk-jalan .kaki{animation:naikHalusV202 .65s 2.24s ease-out backwards}',
  '.auth-v8.anim-masuk-jalan .partikel i{animation:melayangV215 var(--t) ease-in-out var(--dl) infinite}',
];
cek('timeline variatif v2.16 utuh (11 aturan)', aturanLogin.every(a => css.includes(a)),
  aturanLogin.filter(a => !css.includes(a)).join(' | '));
cek('delay isian/tombol persis preview variatif 1,58-1,98',
  [1.58, 1.66, 1.76, 1.84, 1.98].every((d, i) =>
    css.includes(`.kartu form>*:nth-child(${i + 1}){animation-delay:${d}s}`)));
cek('markup: kelas animasi di login, tanpa overlay/loading awal, isian tidak disabled',
  html.includes('<section id="loginView" class="auth-v8 anim-masuk-jalan">')
  && !html.includes('<div id="loadingOverlay"')
  && html.includes('id="lgUser"') && !html.includes('id="lgUser" disabled')
  && !html.includes('masuk-overlay') && !html.includes('Selamat datang di MONALISA'));
cek('kutipan PASTI utuh + pan gedung cepat 14-32 dtk + logo asli tanpa cincin',
  html.includes('PASTI (Profesional, Akuntabel, Sinergi, Transparan, dan Inovatif)')
  && app.includes('durasi = Math.max(14000, Math.min(20000, jarak / (vw * 0.045) * 1000))')
  && html.includes('<img class="logo-asli" src="logo-mark-putih.svg"')
  && !html.includes('logo-chip') && !css.includes('cincin-logo'));
cek('reduced-motion tetap mematikan animasi auth (persis preview)',
  css.includes('@media(prefers-reduced-motion:reduce){\n  .auth-v8 *,.auth-v8 *::before,.auth-v8 *::after{animation:none!important'));

console.log('== Kilau tombol: loop jelas (siklus 2,2 dtk, sapuan preview 1,1 dtk) ==');
const mKilau = css.match(/\.auth-v8\.anim-masuk-jalan \.primary::after\{animation:kilauTombolV203 ([\d.]+)s ([\d.]+)s (\w+) infinite\}/);
cek('kilau infinite mulai 2,1 dtk persis preview, siklus 2,2 dtk ease',
  !!mKilau && Number(mKilau[1]) === 2.2 && Number(mKilau[2]) === 2.1 && mKilau[3] === 'ease',
  mKilau && mKilau[0]);
const mKf = css.match(/@keyframes kilauTombolV203\{([^}]*)\}([^}]*)\}([^}]*)\}([^}]*)\}\}/);
cek('keyframe kilau: sapuan selesai 50% siklus (=1,1 dtk), jeda 1,1 dtk, geometri -60%->120%',
  css.includes('@keyframes kilauTombolV203{0%{opacity:0;transform:translateX(0) skewX(-18deg)}8%{opacity:1}42%{opacity:1}50%,100%{opacity:0;transform:translateX(400%) skewX(-18deg)}}')
  && css.includes('.auth-v8 .primary::after{content:"";position:absolute;top:0;bottom:0;left:-60%;width:45%'),
  mKf && mKf[0]);
cek('kilau lebih terang dari v2.13 (putih .55 + emas .7, bukan .35)',
  css.includes('background:linear-gradient(90deg,transparent,rgba(255,255,255,.55) 42%,rgba(231,206,107,.7) 58%,transparent)')
  && !css.includes('rgba(255,255,255,.35),transparent);pointer-events:none}'));
cek('tombol overflow hidden + posisi relatif (kilau terpotong rapi di tombol)',
  css.includes('.auth-v8 .primary{position:relative;overflow:hidden;'));

console.log('== Skrip inline: kembali terlihat memutar ulang, tanpa timer/gerbang baru ==');
const mSkrip = html.match(/<script>\(function\(\)\{\nfunction tampilkanLogin\(\)[\s\S]*?\}\)\(\);<\/script>/);
cek('skrip inline bawah ditemukan utuh', !!mSkrip);
const skrip = mSkrip ? mSkrip[0] : '';
cek('tanpa timer baru di skrip inline (tidak ada setTimeout/setInterval)',
  !skrip.includes('setTimeout') && !skrip.includes('setInterval'));
cek('visibilitychange + penanda ketikan asli beforeinput/keydown terpasang',
  skrip.includes("document.addEventListener('visibilitychange'")
  && skrip.includes("document.addEventListener('beforeinput',tandaiDiketik,true)")
  && skrip.includes("document.addEventListener('keydown',tandaiDiketik,true)")
  && skrip.includes('window.__monalisaLoginDiketikV214=true'));
cek('penjaga: hanya form login tampil, belum mengetik/fokus, tersembunyi >=0,5 dtk',
  skrip.includes('if(window.__monalisaLoginDiketikV214)return;')
  && skrip.includes("aktif.id==='lgUser'||aktif.id==='lgPass'")
  && skrip.includes('Date.now()-sembunyiPada<500')
  && skrip.includes("if(shell&&!shell.classList.contains('hidden'))return;"));
cek('form tidak disembunyikan skrip ini (tanpa opacity/display/pointer-events)',
  !/opacity|display|pointerEvents|style\./.test(skrip));

console.log('== vm skrip inline: perilaku kembali-terlihat ==');
{
  const buatEl = (kelas) => {
    const s = new Set(kelas);
    const el = { _set: s, offsetWidth: 100, parentNode: null, lepasAnimasi: 0,
      classList: { contains: c => s.has(c),
        add: (...cs) => cs.forEach(c => s.add(c)),
        remove: (...cs) => cs.forEach(c => { if (c === 'anim-masuk-jalan') el.lepasAnimasi++; s.delete(c); }) } };
    return el;
  };
  const jalankan = (opsi = {}) => {
    const els = {
      loginView: buatEl(opsi.loginKelas || ['auth-v8', 'anim-masuk-jalan']),
      appShell: buatEl(opsi.shellKelas || ['hidden']),
      changePwView: buatEl(['hidden']),
      lgUser: { id: 'lgUser' }, lgPass: { id: 'lgPass' },
    };
    let waktu = 100000;
    const pendengar = {};
    const rootKelas = new Set();
    const doc = {
      visibilityState: opsi.awal || 'visible',
      activeElement: opsi.fokus ? els.lgUser : null,
      getElementById: id => els[id] || null,
      documentElement: { classList: { contains: c => rootKelas.has(c), remove: c => rootKelas.delete(c) } },
      addEventListener: (ev, fn) => { (pendengar[ev] = pendengar[ev] || []).push(fn); },
    };
    const winPendengar = {};
    const ctx = vm.createContext({
      document: doc,
      window: { addEventListener: (ev, fn) => { winPendengar[ev] = fn; } },
      Date: { now: () => waktu },
      console,
    });
    vm.runInContext(skrip.replace(/^<script>|<\/script>$/g, ''), ctx);
    const tembak = (ev, arg) => (pendengar[ev] || []).forEach(fn => fn(arg));
    return { els, doc, tembak, winPendengar, maju: ms => { waktu += ms; } };
  };
  // (a) pindah aplikasi 2 detik lalu kembali: urutan diputar ulang.
  let j = jalankan();
  j.doc.visibilityState = 'hidden'; j.tembak('visibilitychange');
  j.maju(2000); j.doc.visibilityState = 'visible'; j.tembak('visibilitychange');
  cek('vm kembali terlihat sesudah 2 dtk: animasi diputar ulang',
    j.els.loginView.lepasAnimasi === 1 && j.els.loginView._set.has('anim-masuk-jalan'));
  // (b) halaman dimuat di latar (tab lama), baru terlihat: diputar ulang.
  j = jalankan({ awal: 'hidden' });
  j.maju(5000); j.doc.visibilityState = 'visible'; j.tembak('visibilitychange');
  cek('vm dimuat di latar lalu terlihat: animasi diputar ulang',
    j.els.loginView.lepasAnimasi === 1);
  // (c) sudah mengetik asli: tidak diputar ulang (form tidak memudar).
  j = jalankan();
  j.tembak('beforeinput', { target: { id: 'lgUser' } });
  j.doc.visibilityState = 'hidden'; j.tembak('visibilitychange');
  j.maju(2000); j.doc.visibilityState = 'visible'; j.tembak('visibilitychange');
  cek('vm sudah mengetik asli: kembali terlihat tidak memutar ulang',
    j.els.loginView.lepasAnimasi === 0);
  // (d) fokus di isian: tidak diputar ulang.
  j = jalankan({ fokus: true });
  j.doc.visibilityState = 'hidden'; j.tembak('visibilitychange');
  j.maju(2000); j.doc.visibilityState = 'visible'; j.tembak('visibilitychange');
  cek('vm fokus di isian: kembali terlihat tidak memutar ulang',
    j.els.loginView.lepasAnimasi === 0);
  // (e) di dalam aplikasi: diam, tanpa kedip form.
  j = jalankan({ loginKelas: ['auth-v8', 'hidden'], shellKelas: [] });
  j.doc.visibilityState = 'hidden'; j.tembak('visibilitychange');
  j.maju(2000); j.doc.visibilityState = 'visible'; j.tembak('visibilitychange');
  cek('vm di dalam aplikasi: kembali terlihat diam',
    j.els.loginView.lepasAnimasi === 0 && j.els.loginView._set.has('hidden'));
  // (f) tersembunyi sekejap (<0,5 dtk, mis. notifikasi): tidak memutar ulang.
  j = jalankan();
  j.doc.visibilityState = 'hidden'; j.tembak('visibilitychange');
  j.maju(200); j.doc.visibilityState = 'visible'; j.tembak('visibilitychange');
  cek('vm tersembunyi sekejap 0,2 dtk: tidak memutar ulang',
    j.els.loginView.lepasAnimasi === 0);
  // (g) bfcache pageshow tetap memutar ulang (perilaku v2.12 utuh).
  j = jalankan();
  j.winPendengar.pageshow({ persisted: true });
  cek('vm bfcache Back/Forward: animasi diputar ulang (utuh)',
    j.els.loginView.lepasAnimasi === 1);
  // (h) ketikan di luar isian login tidak menandai.
  j = jalankan();
  j.tembak('keydown', { target: { id: 'lain' } });
  j.doc.visibilityState = 'hidden'; j.tembak('visibilitychange');
  j.maju(2000); j.doc.visibilityState = 'visible'; j.tembak('visibilitychange');
  cek('vm ketikan di luar isian login: tetap diputar ulang',
    j.els.loginView.lepasAnimasi === 1);
}

console.log('== vm boot: autofill bukan mengetik ==');
{
  const awal = app.indexOf('function putarAnimasiMasukAuthV204(el)');
  const akhir = app.indexOf('// v2.06 — sembunyikan overlay', awal);
  const potong = app.slice(awal, akhir);
  cek('fungsi putar animasi + boot ditemukan utuh',
    potong.includes('function putarUlangAnimasiLoginBootV212()')
    && potong.includes('window.__monalisaLoginDiketikV214'));
  const buatEl = (id, kelas) => {
    const s = new Set(kelas || []);
    return { id, _set: s, offsetWidth: 100, value: '',
      querySelector: () => null,
      classList: { add: (...k) => k.forEach(x => s.add(x)),
        remove: (...k) => k.forEach(x => s.delete(x)),
        contains: k => s.has(k) } };
  };
  const jalankan = (isi, fokus, diketk) => {
    const login = buatEl('loginView', ['auth-v8', 'anim-masuk-jalan']);
    const user = buatEl('lgUser'); user.value = isi;
    const pass = buatEl('lgPass'); pass.value = isi ? 'rahasia' : '';
    const els = { loginView: login, lgUser: user, lgPass: pass };
    const ctx = vm.createContext({
      document: { getElementById: id => els[id] || null,
        activeElement: fokus ? user : null },
      window: { __monalisaLoginDiketikV214: !!diketk },
      console });
    vm.runInContext(potong + '\n;globalThis.__hasil = putarUlangAnimasiLoginBootV212();', ctx);
    return ctx.__hasil;
  };
  cek('vm boot isian kosong: diputar ulang', jalankan('', false, false) === true);
  cek('vm boot isian autofill penuh: tetap diputar ulang (akar v2.13)',
    jalankan('198001012010011001', false, false) === true);
  cek('vm boot sudah mengetik asli: tidak diputar ulang',
    jalankan('1980', false, true) === false);
  cek('vm boot fokus di isian: tidak diputar ulang',
    jalankan('', true, false) === false);
}
cek('boot memanggil putar ulang + overlay hanya sesudah Masuk eksplisit (utuh)',
  app.includes('putarUlangAnimasiLoginBootV212(); // v2.12')
  && app.includes('const LOADING_MIN_V203 = 3400;')
  && css.includes('html.sesi-mungkin-aktif .auth-v8 *,html.sesi-mungkin-aktif .auth-v8 *::before,html.sesi-mungkin-aktif .auth-v8 *::after{animation-play-state:paused!important}'));

console.log(`\nHasil v2.14: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
