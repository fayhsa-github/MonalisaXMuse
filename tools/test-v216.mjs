// Uji v2.16 — Perbaikan tampilan login variatif yang belum
// berubah di HP Fayhsa (kaki kartu v2.15, ikon/tombol/logo
// masih lama, autofill kuning). Diagnosis: tidak ada form
// login duplikat/overlay form lain; versi kaki hanya
// membuktikan app.js baru, markup/CSS ter-render bisa lama
// (pull tidak utuh/campuran cache). v2.16 menyembuhkan DOM
// login yang benar-benar ter-render + CSS kritis + autofill
// anti-kuning + specificity centang NIP + peringatan server.
// Bukti: markup ter-render terparse (form tunggal, ikon di
// dalam form yang tampil, logo tanpa chip) + vm penyembuh
// melawan DOM markup lama & markup baru. Tanpa Playwright.
// Jalankan dari root salinan uji: node tools/test-v216.mjs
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
const server = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const hitung = (s, re) => (s.match(re) || []).length;

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.18',
  hitung(app, /const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) === 1
  && app.includes("const APP_VERSION = 'v2.62';"));
cek('definisi v2.16 di arsip sesudah v2.15, sebelum Sebelum push',
  agents.indexOf('## Definisi v2.16') > agents.indexOf('## Definisi v2.15')
  && agents.indexOf('## Definisi v2.16') < agents.indexOf('## Sebelum push'));
cek('dependensi 10 termasuk sharp v2.59', Object.keys(pkg.dependencies).length === 10 && !!pkg.dependencies.sharp);
cek('kurung CSS seimbang', hitung(css, /{/g) === hitung(css, /}/g));

console.log('== Markup yang benar-benar dirender: form tunggal, ikon baru di dalamnya ==');
const loginAwal = html.indexOf('<section id="loginView"');
const loginAkhir = html.indexOf('<section id="changePwView"');
const loginHtml = html.slice(loginAwal, loginAkhir);
const formAwal = loginHtml.indexOf('<form id="formLogin"');
const formHtml = loginHtml.slice(formAwal, loginHtml.indexOf('</form>', formAwal));
cek('tepat satu form login + satu lgUser/lgPass/loginBtn (tanpa duplikat/overlay form)',
  hitung(html, /id="formLogin"/g) === 1 && hitung(html, /id="lgUser"/g) === 1
  && hitung(html, /id="lgPass"/g) === 1 && hitung(html, /id="loginBtn"/g) === 1
  && hitung(html, /<form/g) === 2 /* login + ganti password saja */);
cek('app.js tidak me-render ulang form login dari template lain',
  !/loginView'\)\.innerHTML|loginView"\)\.innerHTML|getElementById\('loginView'\)\.innerHTML/.test(app)
  && !app.includes("id=\\\"formLogin\\\"") && !app.includes('id="formLogin"'));
cek('ikon orang + centang NIP di dalam form yang tampil',
  formHtml.includes('id="fieldUser"') && formHtml.includes('class="ikon-orang"')
  && formHtml.includes('class="orang-kepala"') && formHtml.includes('class="cek-nip"'));
cek('gembok ber-bagian + mata berpupil di dalam form yang tampil',
  formHtml.includes('class="field field-gembok" id="fieldPass"')
  && formHtml.includes('class="gembok-lengkung"') && formHtml.includes('class="gembok-badan"')
  && formHtml.includes('class="gembok-lubang"') && formHtml.includes('class="pupil"'));
cek('kunci kecil Lupa password di dalam form yang tampil',
  formHtml.includes('class="ikon-kunci-kecil"') && formHtml.includes('Lupa password?</button>'));
cek('tombol Masuk: kunci emas sebelum teks, panah sesudah (di dalam form)',
  formHtml.indexOf('class="ikon-kunci"') > formHtml.indexOf('id="loginBtn"')
  && formHtml.indexOf('class="ikon-kunci"') < formHtml.indexOf('<span class="teks-masuk">Masuk Aplikasi</span>')
  && formHtml.indexOf('<span class="teks-masuk">Masuk Aplikasi</span>') < formHtml.indexOf('class="panah-masuk"'));
cek('logo asli langsung di .brand tanpa chip/pembungkus (login + ganti password)',
  hitung(html, /<div class="brand">\s*<img class="logo-asli" src="logo-mark-putih\.svg"/g) === 2
  && !loginHtml.includes('brand-logo') && !html.includes('logo-chip'));
cek('perisai catatan + bintang eyebrow + aurora/sapu dua shell',
  loginHtml.includes('class="ikon-perisai"') && hitung(html, /class="bintang"/g) === 2
  && hitung(html, /aurora aurora-a/g) === 2 && hitung(html, /class="sapu"/g) === 2);
cek('kutipan PASTI utuh + tanpa loading awal/selamat datang',
  hitung(html, /PASTI \(Profesional, Akuntabel, Sinergi, Transparan, dan Inovatif\)/g) === 2
  && !html.includes('<div id="loadingOverlay"') && !html.includes('Selamat datang di MONALISA'));

console.log('== CSS: autofill, specificity centang, logo, aturan paten ==');
cek('autofill anti-kuning dua tema (login + ganti password via .auth-v8)',
  css.includes('.auth-v8 .field input:-webkit-autofill')
  && css.includes('box-shadow:inset 0 0 0 1000px #22385C')
  && css.includes('html[data-tema="terang"] .auth-v8 .field input:-webkit-autofill')
  && css.includes('box-shadow:inset 0 0 0 1000px #F2F7FC')
  && css.includes('-webkit-text-fill-color'));
cek('centang NIP menang specificity atas .field>svg (kanan, opacity 0 -> 1)',
  css.includes('.auth-v8 .field>svg.cek-nip{position:absolute;left:auto;right:13px')
  && css.includes('.auth-v8 #fieldUser.terisi>svg.cek-nip{opacity:1')
  && !css.includes('.auth-v8 .cek-nip{position:absolute'));
cek('pop fokus tidak menimpa centang NIP',
  css.includes('.auth-v8 .field:focus-within>svg:not(.cek-nip){animation:ikonPopV215'));
cek('logo eksplisit tanpa latar/bingkai/bentuk tambahan',
  css.includes('.auth-v8 .logo-asli{') && css.includes('background:none;border:0;border-radius:0;box-shadow:none'));
cek('kilau tombol loop 2,2 dtk + pan gedung cepat 14-32 dtk utuh',
  css.includes('.auth-v8.anim-masuk-jalan .primary::after{animation:kilauTombolV203 2.2s 2.1s ease infinite}')
  && app.includes('durasi = Math.max(14000, Math.min(20000, jarak / (vw * 0.045) * 1000))'));
cek('reduced-motion mematikan animasi auth',
  css.includes('@media(prefers-reduced-motion:reduce)') && css.includes('.auth-v8 *,.auth-v8 *::before,.auth-v8 *::after{animation:none!important'));
cek('penjaga boot utuh (overlay asing dibuang, autofill bukan ketikan)',
  app.includes('bersihkanOverlayAsingV211()') && html.includes('__monalisaLoginDiketikV214'));

console.log('== Penyembuh DOM + CSS kritis + peringatan server ==');
cek('penyembuh ada, dipanggil sebelum pasangAnimasiLoginV215',
  app.includes('function pastikanLoginVariatifV216()')
  && app.indexOf('pastikanLoginVariatifV216();') < app.indexOf('pasangAnimasiLoginV215();')
  && app.indexOf('pastikanLoginVariatifV216();') > app.indexOf('const KUNCI_LOGIN_V215'));
cek('CSS kritis memuat autofill + kunci + centang + loop + reduced-motion',
  app.includes('CSS_KRITIS_LOGIN_V216') && app.includes('cssKritisLoginV216')
  && app.includes('kunciGoyangV216') && app.includes('logoMelayangV216')
  && app.includes('gembokIntipV216') && app.includes('mataKedipV216'));
cek('server memperingatkan pull tidak utuh di log start (bukan teks pengguna)',
  server.includes('peringatanPullTidakUtuhV216()')
  && server.includes("baca('index.html').includes('ikon-kunci')")
  && server.includes("cssDisk.includes('-webkit-autofill')"));
cek('cap hash aset + no-store index utuh',
  server.includes("crypto.createHash('sha1')") && server.includes("'no-store, no-cache, must-revalidate'"));

/* ---------- vm: DOM palsu markup LAMA (gejala screenshot) ---------- */
console.log('== vm penyembuh melawan markup lama ==');
class El {
  constructor(tag, cls = '', id = '') {
    this.tagName = tag.toUpperCase(); this.id = id; this.children = [];
    this.parentNode = null; this._innerHTML = ''; this.textContent = '';
    this._inserted = []; this.type = '';
    const set = new Set(cls ? cls.split(' ') : []);
    this._set = set;
    this.classList = {
      add: (...c) => c.forEach(x => set.add(x)),
      contains: (c) => set.has(c),
      toggle: (c, paksa) => { if (paksa === undefined ? !set.has(c) : paksa) set.add(c); else set.delete(c); },
      remove: (...c) => c.forEach(x => set.delete(x)),
    };
  }
  get innerHTML() { return this._innerHTML; }
  set innerHTML(v) { this._innerHTML = v; this.children = []; }
  appendChild(el) { el.parentNode = this; this.children.push(el); return el; }
  insertBefore(el, ref) {
    el.parentNode = this;
    const i = this.children.indexOf(ref);
    if (i < 0) this.children.push(el); else this.children.splice(i, 0, el);
    return el;
  }
  removeChild(el) {
    const i = this.children.indexOf(el);
    if (i >= 0) this.children.splice(i, 1);
    el.parentNode = null; return el;
  }
  insertAdjacentHTML(pos, htmlStr) {
    this._inserted.push(pos + ':' + htmlStr);
    /* DOM asli: sisipan jadi anak sungguhan (query berikutnya
       menemukannya) — tiru dengan stub berkelas sama. */
    for (const m of htmlStr.matchAll(/class="([^"]+)"/g)) {
      const stub = new El('svg', m[1]); stub.parentNode = this; this.children.push(stub);
    }
  }
  closest(sel) { let n = this; while (n) { if (cocok(n, sel)) return n; n = n.parentNode; } return null; }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  querySelectorAll(sel) {
    const bagian = sel.trim().split(/\s+/);
    let hasil = [this];
    for (const b of bagian) {
      const berikut = [];
      for (const akar of hasil) {
        const jalan = (el) => { for (const c of el.children) { if (cocok(c, b)) berikut.push(c); jalan(c); } };
        jalan(akar);
      }
      hasil = berikut;
    }
    return hasil;
  }
}
function cocok(el, sel) {
  const m = /^([a-zA-Z][\w-]*)?((?:[.#][\w-]+|\[[^\]]+\])*)$/.exec(sel);
  if (!m) return false;
  if (m[1] && el.tagName !== m[1].toUpperCase()) return false;
  for (const token of (m[2] || '').match(/[.#][\w-]+|\[[^\]]+\]/g) || []) {
    if (token[0] === '.') { if (!el.classList.contains(token.slice(1))) return false; }
    else if (token[0] === '#') { if (el.id !== token.slice(1)) return false; }
    else {
      const am = /\[([\w-]+)="([^"]*)"\]/.exec(token);
      if (!am || String(el[am[1]]) !== am[2]) return false;
    }
  }
  return true;
}
function buatDokumen(shell, lembarCss) {
  const head = new El('head');
  const root = new El('html'); root.appendChild(head); root.appendChild(shell);
  return {
    head, documentElement: root, styleSheets: lembarCss,
    querySelectorAll: (sel) => root.querySelectorAll(sel),
    querySelector: (sel) => root.querySelector(sel),
    getElementById: (id) => root.querySelector('#' + id),
    createElement: (tag) => new El(tag),
  };
}
function shellLama() {
  const shell = new El('section', 'auth-v8 anim-masuk-jalan', 'loginView');
  shell.appendChild(new El('div', 'panggung'));
  const eyebrow = new El('p', 'eyebrow'); eyebrow.textContent = 'PELAYANAN PUBLIK PASTI';
  shell.appendChild(eyebrow);
  const kartu = new El('section', 'kartu'); shell.appendChild(kartu);
  const brand = new El('div', 'brand'); kartu.appendChild(brand);
  const chip = new El('div', 'brand-logo'); brand.appendChild(chip);
  const logo = new El('img'); chip.appendChild(logo);
  const form = new El('form', '', 'formLogin'); kartu.appendChild(form);
  const fieldUser = new El('div', 'field'); form.appendChild(fieldUser);
  fieldUser.appendChild(new El('svg'));
  fieldUser.appendChild(new El('input', '', 'lgUser'));
  const lupa = new El('a', 'lupa'); lupa.textContent = 'Lupa password?'; form.appendChild(lupa);
  const fieldPass = new El('div', 'field'); form.appendChild(fieldPass);
  fieldPass.appendChild(new El('svg'));
  const pass = new El('input', '', 'lgPass'); pass.type = 'password'; fieldPass.appendChild(pass);
  const eye = new El('button', 'eye-btn'); fieldPass.appendChild(eye);
  const eyeSvg = new El('svg'); eye.appendChild(eyeSvg); eyeSvg.appendChild(new El('circle'));
  const btn = new El('button', 'primary', 'loginBtn');
  btn.textContent = 'Masuk Aplikasi →'; btn.innerHTML = 'Masuk Aplikasi →';
  form.appendChild(btn);
  const catatan = new El('div', 'catatan'); catatan.textContent = 'Login memakai NIP.';
  kartu.appendChild(catatan);
  return { shell, brand, chip, logo, eyebrow, fieldUser, fieldPass, lupa, btn, catatan, eyeSvg };
}
const blokPenyembuh = app.slice(app.indexOf('const KUNCI_KECIL_V216'),
  app.indexOf('pastikanLoginVariatifV216();') + 'pastikanLoginVariatifV216();'.length);
const panah = app.split('\n').filter(b =>
  b.startsWith('const PANAH_LOGIN_V190') || b.startsWith('const KUNCI_LOGIN_V215')).join('\n');
const escStub = "const esc = s => String(s ?? '').replace(/[&<>\\\"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[c]));\n";
function jalankanPenyembuh(doc) {
  const ctx = vm.createContext({ document: doc, console });
  vm.runInContext(escStub + panah + '\n' + blokPenyembuh, ctx);
  return ctx;
}
{
  const d = shellLama();
  const doc = buatDokumen(d.shell, [{ cssRules: [{ cssText: '.auth-v8 .primary{}' }] }]);
  const ctx = jalankanPenyembuh(doc);
  cek('logo dilepas dari chip + kelas logo-asli', d.logo.parentNode === d.brand
    && d.logo.classList.contains('logo-asli') && !d.brand.children.includes(d.chip));
  cek('tombol lama -> kunci emas + span teks + panah, tanpa panah teks',
    d.btn.innerHTML.includes('class="ikon-kunci"')
    && d.btn.innerHTML.includes('<span class="teks-masuk">Masuk Aplikasi</span>')
    && d.btn.innerHTML.includes('class="panah-masuk"') && !d.btn.innerHTML.includes('→')
    && d.btn.innerHTML.indexOf('ikon-kunci') < d.btn.innerHTML.indexOf('teks-masuk'));
  cek('Lupa password dapat kunci kecil', d.lupa._inserted.join('').includes('ikon-kunci-kecil'));
  cek('field NIP dapat id + orang + centang',
    d.fieldUser.id === 'fieldUser'
    && d.fieldUser._inserted.join('').includes('ikon-orang')
    && d.fieldUser._inserted.join('').includes('cek-nip'));
  cek('field password jadi gembok ber-bagian + pupil',
    d.fieldPass.classList.contains('field-gembok') && d.fieldPass.id === 'fieldPass'
    && d.fieldPass._inserted.join('').includes('gembok-lengkung')
    && d.eyeSvg.children[0].classList.contains('pupil'));
  cek('catatan perisai + eyebrow bintang/titik + aurora panggung',
    d.catatan._inserted.join('').includes('ikon-perisai')
    && d.eyebrow._inserted.join('').includes('bintang')
    && d.shell.querySelector('.panggung')._inserted.join('').includes('aurora-a'));
  const gaya = doc.getElementById('cssKritisLoginV216');
  cek('CSS kritis disuntik saat style.css lama (autofill + ikon)',
    !!gaya && gaya.textContent.includes('-webkit-autofill')
    && gaya.textContent.includes('.ikon-kunci') && gaya.textContent.includes('cek-nip'));
  const btnSebelum = d.btn.innerHTML;
  const sisipSebelum = d.lupa._inserted.length + d.fieldUser._inserted.length;
  vm.runInContext('pastikanLoginVariatifV216();', ctx);
  cek('penyembuh idempoten (jalan kedua tidak menggandakan)',
    d.btn.innerHTML === btnSebelum
    && d.lupa._inserted.length + d.fieldUser._inserted.length === sisipSebelum);
}
{
  /* Markup + CSS sudah baru: tidak ada yang diubah/disuntik. */
  const d = shellLama();
  d.logo.parentNode.removeChild(d.logo); d.brand.appendChild(d.logo);
  d.logo.classList.add('logo-asli');
  d.shell.querySelector('.panggung').appendChild(new El('div', 'aurora aurora-a'));
  d.eyebrow.appendChild(new El('span', 'titik'));
  d.eyebrow.appendChild(new El('svg', 'bintang'));
  d.fieldUser.id = 'fieldUser';
  d.fieldUser.appendChild(new El('svg', 'ikon-orang'));
  d.fieldUser.appendChild(new El('svg', 'cek-nip'));
  d.fieldPass.classList.add('field-gembok'); d.fieldPass.id = 'fieldPass';
  d.fieldPass.appendChild(new El('svg', 'ikon-gembok'));
  d.lupa.appendChild(new El('svg', 'ikon-kunci-kecil'));
  d.btn.innerHTML = '<svg class="ikon-kunci"></svg><span class="teks-masuk">Masuk Aplikasi</span>';
  d.catatan.appendChild(new El('svg', 'ikon-perisai'));
  const doc = buatDokumen(d.shell, [{ cssRules: [
    { cssText: '.auth-v8 .primary .ikon-kunci{width:19px}' },
    { cssText: '.auth-v8 .field input:-webkit-autofill{}' },
    { cssText: '.auth-v8 .primary .ripple{position:absolute}' },
    { cssText: '.auth-v8 .primary{max-height: 50px}' },
  ] }]);
  jalankanPenyembuh(doc);
  cek('markup+CSS baru tidak diubah, CSS kritis tidak disuntik',
    d.btn.innerHTML.includes('ikon-kunci') && d.lupa._inserted.length === 0
    && d.fieldUser._inserted.length === 0 && !doc.getElementById('cssKritisLoginV216'));
}

console.log(`\nHasil v2.16: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
