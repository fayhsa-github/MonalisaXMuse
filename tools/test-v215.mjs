// Uji v2.15 — Animasi login variatif (preview disetujui Fayhsa)
// dipasang ke aplikasi: gembok hidup, kunci emas, mata, orang +
// centang NIP, perisai, bintang, toggle sinar/bulan, urutan
// masuk variatif, aurora/sapu/partikel miring, ripple/tilt.
// Aturan utuh: logo asli tanpa chip, kutipan PASTI, pan gedung
// cepat 14-32 dtk, tanpa selamat datang, tanpa loading awal,
// penjaga boot v2.09-v2.14, kilau siklus 2,2 dtk, reduced-motion.
// Bukti: statis terparse + vm fungsi login/mata/pasang animasi.
// Tanpa Playwright. Jalankan dari root salinan uji:
//   node tools/test-v215.mjs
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
  && app.includes("const APP_VERSION = 'v2.61';"));
cek('definisi v2.15 di arsip sesudah v2.14, sebelum Sebelum push',
  agents.indexOf('## Definisi v2.15') > agents.indexOf('## Definisi v2.14')
  && agents.indexOf('## Definisi v2.15') < agents.indexOf('## Sebelum push'));
cek('dependensi 10 termasuk sharp v2.59', Object.keys(pkg.dependencies).length === 10 && !!pkg.dependencies.sharp);
cek('kurung CSS seimbang', (css.match(/{/g) || []).length === (css.match(/}/g) || []).length);
cek('tanpa library/CDN baru di halaman awal',
  !/src="https?:|href="https?:/.test(html));

console.log('== Markup login variatif ==');
cek('logo asli tanpa chip/cincin (login + ganti password)',
  (html.match(/<img class="logo-asli" src="logo-mark-putih\.svg"/g) || []).length === 2
  && !html.includes('logo-chip') && !css.includes('logo-chip') && !css.includes('cincin-logo'));
cek('kutipan PASTI utuh dua shell + eyebrow titik/bintang',
  (html.match(/PASTI \(Profesional, Akuntabel, Sinergi, Transparan, dan Inovatif\)/g) || []).length === 2
  && (html.match(/class="titik"/g) || []).length === 2
  && (html.match(/class="bintang"/g) || []).length === 2);
cek('field NIP: ikon orang berkepala + centang emas',
  html.includes('id="fieldUser"') && html.includes('class="ikon-orang"')
  && html.includes('class="orang-kepala"') && html.includes('class="cek-nip"'));
cek('field password: gembok berlengkung/badan/lubang + mata berpupil aria-pressed',
  html.includes('class="field field-gembok" id="fieldPass"')
  && html.includes('class="gembok-lengkung"') && html.includes('class="gembok-badan"')
  && html.includes('class="gembok-lubang"') && html.includes('class="pupil"')
  && html.includes('aria-pressed="false"'));
cek('ganti password disapu gembok/mata yang sama (4 field gembok)',
  (html.match(/field-gembok/g) || []).length === 4);
cek('kunci kecil di Lupa password + teks/tautan existing utuh',
  html.includes('class="ikon-kunci-kecil"') && html.includes('Lupa password?</button>')
  && html.includes("toast('Untuk reset password, hubungi Admin TU.')"));
cek('tombol Masuk: kunci emas + span teks + panah',
  html.includes('id="loginBtn"><svg class="ikon-kunci"')
  && html.includes('<span class="teks-masuk">Masuk Aplikasi</span>')
  && html.includes('class="panah-masuk"'));
cek('perisai di catatan, teks resmi catatan tidak diubah',
  html.includes('class="ikon-perisai"') && html.includes('class="perisai-centang"')
  && html.includes('Login memakai NIP. Bila NIP belum diisi Admin, masih bisa memakai Username.<br>Untuk reset password, hubungi Admin TU.'));
cek('aurora + sapu + partikel miring --dx dua panggung',
  (html.match(/aurora aurora-a/g) || []).length === 2
  && (html.match(/class="sapu"/g) || []).length === 2
  && (html.match(/--dx:/g) || []).length === 28 /* v2.17 partikel 14 titik persis preview x2 shell */);
cek('toggle tema berkelas bulan/sinar',
  (html.match(/class="bulan"/g) || []).length === 3
  && (html.match(/class="sinar"/g) || []).length === 3);
cek('tanpa overlay/loading awal, tanpa selamat datang, isian tidak disabled',
  html.includes('<section id="loginView" class="auth-v8 anim-masuk-jalan">')
  && !html.includes('<div id="loadingOverlay"')
  && !html.includes('masuk-overlay') && !html.includes('Selamat datang di MONALISA')
  && html.includes('id="lgUser"') && !html.includes('id="lgUser" disabled')
  && html.includes('data-app-version'));

console.log('== CSS animasi variatif ==');
const aturanCSS = [
  // gembok
  '.auth-v8 .field-gembok:focus-within .gembok-lengkung{transform:rotate(-19deg)}',
  '.auth-v8 .field-gembok.terbuka .gembok-lengkung{transform:rotate(-32deg)}',
  '.auth-v8 .field-gembok.terbuka .ikon-gembok{color:var(--gold);opacity:1}',
  '.auth-v8 .field-gembok.terisi .gembok-lubang{transform:scale(1.35)}',
  '.auth-v8 .field-gembok.ketik .gembok-badan{transform:scale(1.07)}',
  '.auth-v8 .field-gembok.mengunci .gembok-lengkung{transform:rotate(0deg);transition-duration:.28s}',
  '.auth-v8 .field-gembok.salah .ikon-gembok{animation:gembokGoyangV215 .45s ease}',
  '.auth-v8 .field.salah input{border-color:#E0655A',
  'animation:lengkungGambarV215 1s 2s ease-out backwards,gembokIntipV215 6.5s ease-in-out 7s infinite',
  // kunci tombol + lupa
  '.auth-v8 .primary .ikon-kunci{width:19px;height:19px;flex:none;color:var(--gold-2)',
  'animation:kunciMasukV215 .85s 2.25s cubic-bezier(.22,.9,.3,1.3) backwards,kunciGoyangV215 5.5s ease-in-out 3.6s infinite',
  'animation:kunciPutarV215 .55s ease-in-out infinite alternate',
  '.auth-v8 .lupa:hover .ikon-kunci-kecil,.auth-v8 .lupa:focus-visible .ikon-kunci-kecil{transform:rotate(-38deg) scale(1.15)}',
  // mata
  'animation:mataKedipV215 5.8s ease-in-out 3.2s infinite',
  'animation:pupilLirikV215 7.5s ease-in-out 3.4s infinite',
  '.auth-v8 .eye-btn[aria-pressed="true"]{color:var(--gold);opacity:1}',
  // orang + centang
  '.auth-v8 #fieldUser:focus-within .orang-kepala{animation:kepalaAnggukV215 .55s ease}',
  '.auth-v8 #fieldUser.ketik .orang-kepala{animation:kepalaAnggukV215 .4s ease}',
  'animation:kepalaIntipV215 8.5s ease-in-out 6s infinite',
  '.auth-v8 #fieldUser.terisi>svg.cek-nip{opacity:1;transform:translateY(-50%) scale(1) rotate(0)}',
  '.auth-v8 #fieldUser.terisi .cek-nip path{stroke-dashoffset:0}',
  // perisai + bintang + toggle
  'animation:perisaiGambarV215 6s ease-in-out 3s infinite',
  'animation:bintangKilauV215 3.4s ease-in-out 2.8s infinite',
  'html[data-tema="gelap"] .auth-v8.anim-masuk-jalan .tema-toggle .sinar{animation:sinarPutarV215 16s linear infinite}',
  'html[data-tema="terang"] .auth-v8.anim-masuk-jalan .tema-toggle .bulan{animation:bulanGoyangV215 5.5s ease-in-out infinite}',
  // urutan masuk variatif + logo melayang + kilau v2.14
  '.auth-v8.anim-masuk-jalan .kementerian{animation:dariKiriV215 .85s .08s cubic-bezier(.22,.9,.3,1) backwards}',
  '.auth-v8.anim-masuk-jalan .bar-atas .tema-toggle{animation:togglePutarV215 .8s .36s cubic-bezier(.22,.9,.3,1) backwards}',
  '.auth-v8.anim-masuk-jalan .eyebrow{animation:eyebrowMekarV215 .8s .45s ease-out backwards}',
  '.auth-v8.anim-masuk-jalan .kartu{animation:kartuMasukV215 1.05s .5s cubic-bezier(.22,.9,.3,1) backwards}',
  '.auth-v8.anim-masuk-jalan .logo-asli{animation:logoPopV215 .9s .92s cubic-bezier(.22,.9,.3,1.2) backwards,logoMelayangV215 5.2s ease-in-out 2s infinite}',
  '.auth-v8.anim-masuk-jalan #formLogin>*:nth-child(5){animation-name:tombolMasukV215',
  '.auth-v8.anim-masuk-jalan .primary::after{animation:kilauTombolV203 2.2s 2.1s ease infinite}',
  '.auth-v8.anim-masuk-jalan .partikel i{animation:melayangV215 var(--t) ease-in-out var(--dl) infinite}',
  'animation:auroraGeserAV215 16s ease-in-out infinite alternate',
  'animation:sapuLewatV215 11s ease-in-out 2.6s infinite',
];
cek(`aturan CSS variatif utuh (${aturanCSS.length} aturan)`,
  aturanCSS.every(a => css.includes(a)), aturanCSS.filter(a => !css.includes(a)).join(' | '));
cek('delay form variatif 1,58-1,98 + catatan 2,14 kaki 2,24',
  [1.58, 1.66, 1.76, 1.84, 1.98].every((d, i) =>
    css.includes(`.kartu form>*:nth-child(${i + 1}){animation-delay:${d}s}`))
  && css.includes('.catatan{animation:naikHalusV202 .65s 2.14s')
  && css.includes('.kaki{animation:naikHalusV202 .65s 2.24s'));
cek('isian bisa diklik selama animasi (tanpa pointer-events:none di urutan masuk)',
  !/\.auth-v8\.anim-masuk-jalan[^{]*\{[^}]*pointer-events:none/.test(css));
cek('reduced-motion mematikan animasi + aurora/sapu/partikel + kilau',
  css.includes('@media(prefers-reduced-motion:reduce){\n  .auth-v8 *,.auth-v8 *::before,.auth-v8 *::after{animation:none!important')
  && css.includes('.auth-v8 .partikel,.auth-v8 .aurora,.auth-v8 .sapu{display:none}')
  && css.includes('.auth-v8 .primary::after{opacity:0}'));
cek('pan gedung tetap cepat 14-32 dtk, bukan 26-60 preview',
  app.includes('durasi = Math.max(14000, Math.min(20000, jarak / (vw * 0.045) * 1000))')
  && !app.includes('Math.max(26000, Math.min(60000'));
cek('penjaga boot utuh: timeline beku penanda sesi + overlay hanya sesudah Masuk',
  css.includes('html.sesi-mungkin-aktif .auth-v8 *,html.sesi-mungkin-aktif .auth-v8 *::before,html.sesi-mungkin-aktif .auth-v8 *::after{animation-play-state:paused!important}')
  && app.includes('putarUlangAnimasiLoginBootV212(); // v2.12')
  && app.includes('const LOADING_MIN_V203 = 3400;')
  && html.includes('window.__monalisaLoginDiketikV214=true')
  && html.includes('Date.now()-sembunyiPada<500'));
cek('HP: logo mengecil, partikel dikurangi, kartu tidak overflow',
  css.includes('.auth-v8 .logo-asli{width:48px;height:57px}')
  && css.includes('.auth-v8 .partikel i:nth-child(n+8){display:none}')
  && css.includes('width:min(400px,100%)'));

console.log('== vm togglePw + pasangAnimasiLoginV215 ==');
function buatEl(id = '') {
  const s = new Set();
  const el = { id, _set: s, offsetWidth: 100, value: '', type: 'password',
    innerHTML: '', textContent: '', disabled: false, style: {}, _attr: {}, _ev: {},
    classList: { add: (...c) => c.forEach(x => s.add(x)),
      remove: (...c) => c.forEach(x => s.delete(x)),
      contains: c => s.has(c),
      toggle: (c, paksa) => { if (paksa === undefined) paksa = !s.has(c); paksa ? s.add(c) : s.delete(c); return paksa; } },
    setAttribute: (k, v) => { el._attr[k] = v; },
    getAttribute: k => el._attr[k],
    addEventListener: (ev, fn) => { (el._ev[ev] = el._ev[ev] || []).push(fn); },
    tembak: (ev, arg = {}) => (el._ev[ev] || []).forEach(fn => fn(arg)),
    focus: () => { el._fokus = true; },
    querySelector: () => null, closest: () => null,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 200, height: 48 }),
    appendChild: (c) => { (el._anak = el._anak || []).push(c); } };
  return el;
}
{
  const awal = app.indexOf("const EYE_SVG =");
  const akhir = app.indexOf('pasangAnimasiLoginV215();', awal);
  const potong = app.slice(awal, akhir);
  cek('blok togglePw + pasangAnimasiLoginV215 ditemukan', awal > 0 && akhir > awal
    && potong.includes('function pasangAnimasiLoginV215()'));
  const inp = buatEl('lgPass'); const field = buatEl('fieldPass');
  inp.closest = () => field;
  const btn = buatEl();
  const user = buatEl('lgUser'); user.value = '1980';
  const fieldUser = buatEl('fieldUser');
  const fieldPass2 = buatEl(); const pass2 = buatEl('lgPass');
  fieldPass2.querySelector = () => pass2;
  const btnMasuk = buatEl('loginBtn');
  const kartu = buatEl();
  const doc = {
    getElementById: id => ({ lgPass: inp, lgUser: user, fieldUser })[id] || null,
    querySelectorAll: sel => sel.includes('field-gembok') ? [fieldPass2]
      : sel.includes('.primary') ? [btnMasuk] : [],
    querySelector: sel => sel.includes('.kartu') ? kartu : null,
    createElement: () => buatEl(),
  };
  const ctx = vm.createContext({
    document: doc, console, setTimeout, clearTimeout, WeakMap,
    window: { matchMedia: () => ({ matches: false }) },
    matchMedia: () => ({ matches: false }),
    requestAnimationFrame: fn => fn(), cancelAnimationFrame: () => {},
  });
  const helperRipple = app.slice(app.indexOf('function bersihkanRippleAuthV217'),
    app.indexOf('async function login()'));
  vm.runInContext(helperRipple + '\n' + potong + '\n;globalThis.__togglePw = togglePw; globalThis.__pasang = pasangAnimasiLoginV215;', ctx);
  ctx.__togglePw('lgPass', btn);
  cek('vm mata tampil: type text, aria-pressed true, balik, gembok terbuka, pupil ada',
    inp.type === 'text' && btn._attr['aria-pressed'] === 'true'
    && btn._set.has('balik') && field._set.has('terbuka')
    && btn.innerHTML.includes('class="pupil"'));
  ctx.__togglePw('lgPass', btn);
  cek('vm mata sembunyi: type password, aria-pressed false, gembok tertutup lagi',
    inp.type === 'password' && btn._attr['aria-pressed'] === 'false'
    && !field._set.has('terbuka'));
  ctx.__pasang();
  cek('vm pasang: NIP autofill 4 karakter langsung centang (terisi), tanpa menandai ketikan',
    fieldUser._set.has('terisi'));
  user.value = '19'; user.tembak('input');
  cek('vm NIP < 4: centang hilang + denyut ketik orang',
    !fieldUser._set.has('terisi') && fieldUser._set.has('ketik'));
  user.value = '19800101'; fieldUser._set.add('salah'); user.tembak('input');
  cek('vm NIP >= 4: centang tampil lagi + salah lepas',
    fieldUser._set.has('terisi') && !fieldUser._set.has('salah'));
  pass2.value = 'rahasia'; fieldPass2._set.add('salah'); pass2.tembak('input');
  cek('vm password terisi: terisi + ketik (badan berdenyut) + salah lepas',
    fieldPass2._set.has('terisi') && fieldPass2._set.has('ketik') && !fieldPass2._set.has('salah'));
  btnMasuk.tembak('pointerdown', { clientX: 50, clientY: 20 });
  cek('vm ripple tombol Masuk lahir + jalan',
    (btnMasuk._anak || []).length === 1 && btnMasuk._anak[0]._set.has('jalan'));
}

console.log('== vm login(): kosong / gagal / berhasil ==');
{
  const awal = app.indexOf("const PANAH_LOGIN_V190 =");
  const akhir = app.indexOf('// v2.02 — goyang halus', awal);
  const potong = app.slice(awal, akhir);
  cek('blok login() ditemukan utuh', awal > 0 && akhir > awal && potong.includes('async function login()'));
  async function jalankan(opsi) {
    const user = buatEl('lgUser'); user.value = opsi.nip;
    const pass = buatEl('lgPass'); pass.value = opsi.pass;
    const fieldUser = buatEl('fieldUser'); const fieldPass = buatEl('fieldPass');
    const teks = buatEl(); teks.textContent = 'Masuk Aplikasi';
    const btn = buatEl('loginBtn'); btn.querySelector = () => teks;
    const msg = buatEl('loginMsg');
    const els = { lgUser: user, lgPass: pass, fieldUser, fieldPass, loginBtn: btn, loginMsg: msg,
      loginView: buatEl('loginView'), changePwView: buatEl('changePwView') };
    let apiDipanggil = 0, goyang = 0, startDipanggil = 0, mengunciSaatApi = null, teksSaatApi = null;
    const ctx = vm.createContext({
      document: { getElementById: id => els[id] || null },
      $: sel => els[sel.slice(1)] || null,
      api: async () => { apiDipanggil++; mengunciSaatApi = fieldPass._set.has('mengunci');
        teksSaatApi = teks.textContent;
        if (opsi.gagal) throw new Error('NIP atau password salah.');
        return { user: { nama: 'Uji', must_change_password: false } }; },
      esc: s => String(s ?? ''),
      goyangKartuLoginV202: () => { goyang++; },
      tandaiMasukEksplisitV211: () => {}, tandaiSesiMungkinAktifV210: () => {},
      lepasSembunyiLoginV210: () => {}, putarAnimasiMasukAuthV204: () => {},
      start: () => { startDipanggil++; },
      AUTH_SEQ_V207: 0, ME: null, console,
    });
    vm.runInContext(potong + '\n;globalThis.__login = login;', ctx);
    await ctx.__login();
    return { els, teks, btn, apiDipanggil, goyang, startDipanggil, mengunciSaatApi, teksSaatApi };
  }
  let j = await jalankan({ nip: '', pass: '' });
  cek('vm submit kosong: tanpa kirim, dua field salah, goyang, fokus NIP',
    j.apiDipanggil === 0 && j.els.fieldUser._set.has('salah')
    && j.els.fieldPass._set.has('salah') && j.goyang === 1 && j.els.lgUser._fokus);
  j = await jalankan({ nip: '19800101', pass: '' });
  cek('vm password kosong: hanya field password salah, fokus password, isi NIP utuh',
    j.apiDipanggil === 0 && !j.els.fieldUser._set.has('salah')
    && j.els.fieldPass._set.has('salah') && j.els.lgPass._fokus
    && j.els.lgUser.value === '19800101');
  j = await jalankan({ nip: '19800101', pass: 'salah', gagal: true });
  cek('vm login gagal: gembok mengunci selama Memeriksa lalu bergetar merah, tombol pulih berikon',
    j.apiDipanggil === 1 && j.mengunciSaatApi === true && j.teksSaatApi === 'Memeriksa…'
    && j.els.fieldPass._set.has('salah') && !j.els.fieldPass._set.has('mengunci')
    && j.teks.textContent === 'Masuk Aplikasi' && !j.btn.disabled
    && !j.btn._set.has('memuat') && j.goyang === 1
    && j.els.loginMsg.innerHTML.includes('NIP atau password salah.'));
  j = await jalankan({ nip: '19800101', pass: 'benar' });
  cek('vm login berhasil: start sekali, gembok tetap mengunci selama overlay, teks pulih',
    j.apiDipanggil === 1 && j.startDipanggil === 1
    && j.els.fieldPass._set.has('mengunci') && !j.els.fieldPass._set.has('salah')
    && j.teks.textContent === 'Masuk Aplikasi' && !j.btn._set.has('memuat'));
}

console.log(`\nHasil v2.15: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
