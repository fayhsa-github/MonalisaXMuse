// Uji v2.17 — Tombol Masuk Aplikasi memanjang ke bawah saat
// klik/login gagal (screenshot Fayhsa: area biru besar di
// bawah password sesudah error). Akar: ripple klik span
// +-2,2x lebar tombol jadi item flex statis pada campuran
// CSS lama (aturan .ripple belum ada di style.css lama dan
// belum ada di CSS kritis v2.16), tinggi tombol belum
// dikunci. Perbaikan: tinggi tombol dikunci 50px, ripple
// absolut inline + CSS kritis, ripple dibuang saat selesai,
// sweep ganti password sama. Tanpa Playwright.
// Jalankan dari root salinan uji: node tools/test-v217.mjs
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
  && app.includes("const APP_VERSION = 'v2.63';"));
cek('definisi v2.17 di arsip sesudah v2.16, sebelum Sebelum push',
  agents.indexOf('## Definisi v2.17') > agents.indexOf('## Definisi v2.16')
  && agents.indexOf('## Definisi v2.17') < agents.indexOf('## Sebelum push'));
cek('dependensi 10 termasuk sharp v2.59', Object.keys(pkg.dependencies).length === 10 && !!pkg.dependencies.sharp);
cek('kurung CSS seimbang', hitung(css, /{/g) === hitung(css, /}/g));

console.log('== Akar: tinggi tombol dikunci, ripple di luar layout ==');
cek('style.css: .auth-v8 .primary tinggi dikunci 50px + anak flex:none + teks nowrap',
  css.includes('.auth-v8 .primary{position:relative;overflow:hidden;width:100%;height:50px;min-height:50px;max-height:50px;flex:none')
  && css.includes('.auth-v8 .primary>*{flex:none}')
  && css.includes('.auth-v8 .primary .teks-masuk{white-space:nowrap}'));
cek('style.css: ripple absolut (login + ganti password, shell sama)',
  css.includes('.auth-v8 .primary .ripple{position:absolute;top:0;left:0;flex:none'));
cek('app.js: ripple dibuat absolut inline (tak tergantung versi CSS ter-render)',
  app.includes("rip.style.position = 'absolute';")
  && app.includes("rip.style.pointerEvents = 'none';")
  && app.includes("rip.style.flex = 'none';")
  && app.indexOf("rip.style.position = 'absolute';") < app.indexOf('btn.appendChild(rip);'));
cek('app.js: ripple lama dibuang sebelum baru + saat animasi selesai',
  app.includes('bersihkanRippleAuthV217(btn);\n        const r = btn.getBoundingClientRect();')
  && app.includes("rip.addEventListener('animationend', () => rip.remove());"));
cek('app.js: ripple dibuang saat login selesai/kosong + ganti password selesai/kosong',
  hitung(app, /bersihkanRippleAuthV217\(btn\)/g) >= 5
  && app.includes('finally { bersihkanRippleAuthV217(btn); if (btn) { btn.disabled = false; btn.classList.remove(\'memuat\'); const t = btn.querySelector(\'.teks-masuk\'); if (t) t.textContent = \'Masuk Aplikasi\';')
  && app.includes("if (t) t.textContent = 'Simpan Password Baru';"));
cek('CSS kritis memuat layout tombol tetap + ripple absolut + memuat + salah',
  app.includes("'.auth-v8 .primary{position:relative;overflow:hidden;display:flex;")
  && app.includes('height:50px;min-height:50px;max-height:50px')
  && app.includes("'.auth-v8 .primary .ripple{position:absolute;")
  && app.includes("'.auth-v8 .primary.memuat{pointer-events:none;opacity:.92}'")
  && app.includes("'.auth-v8 .field.salah input{border-color:#E0655A;"));
cek('penanda CSS-baru menuntut ripple + tinggi tetap (style v2.16 dapat CSS kritis)',
  app.includes('adaRipple') && app.includes('adaTinggiTetap')
  && app.includes('return adaKunci && adaAutofill && adaRipple && adaTinggiTetap;'));
cek('penyembuh membuang ripple sisa + bangun ulang tombol tak lengkap',
  app.includes("btn.querySelectorAll('.ripple').forEach")
  && app.includes("!btn.querySelector('.teks-masuk')") && app.includes("!btn.querySelector('.panah-masuk')"));
cek('server penanda pull utuh ikut tinggi tetap',
  server.includes("cssDisk.includes('max-height:50px')"));

console.log('== Sweep ganti password sama seperti login ==');
cek('selector animasi tombol ganti password benar-benar cocok (bukan keturunan)',
  css.includes('.auth-v8#changePwView.anim-masuk-jalan .kartu form>*:nth-child(7){animation-name:tombolMasukV215')
  && !css.includes('.auth-v8.anim-masuk-jalan #changePwView'));
cek('ganti password: memuat nonaktif + Menyimpan + gembok mengunci + finally pulih',
  app.includes("teksBtn.textContent = 'Menyimpan…';")
  && app.includes("f.classList.add('mengunci')")
  && app.includes("fields.forEach(f => { if (f) f.classList.remove('mengunci'); });"));
cek('ganti password kosong/tidak sama/gagal: salah + goyang kartu ganti password',
  hitung(app, /goyangKartuAuthV217\('#changePwView'\)/g) === 2
  && app.includes('function goyangKartuAuthV217(shellSel)'));
cek('tilt kaca kedua kartu (login + ganti password)',
  app.includes("document.querySelectorAll('.auth-v8 .kartu').forEach(kartu => {"));
cek('dua tombol primary sama-sama kunci emas + teks + panah di markup',
  hitung(html, /class="ikon-kunci"/g) === 2 && hitung(html, /class="teks-masuk"/g) === 2
  && hitung(html, /class="panah-masuk"/g) === 2);

console.log('== Aturan paten Fayhsa utuh ==');
cek('logo asli tanpa chip + melayang loop',
  hitung(html, /<div class="brand">\s*<img class="logo-asli" src="logo-mark-putih\.svg"/g) === 2
  && css.includes('logoMelayangV215 5.2s ease-in-out 2s infinite'));
cek('kutipan PASTI utuh dua shell',
  hitung(html, /PASTI \(Profesional, Akuntabel, Sinergi, Transparan, dan Inovatif\)/g) === 2);
cek('pan gedung cepat 14-32 dtk + kilau loop 2,2 dtk',
  app.includes('durasi = Math.max(14000, Math.min(20000, jarak / (vw * 0.045) * 1000))')
  && css.includes('.auth-v8.anim-masuk-jalan .primary::after{animation:kilauTombolV203 2.2s 2.1s ease infinite}'));
cek('tanpa loading awal/selamat datang, penjaga boot utuh',
  !html.includes('<div id="loadingOverlay"') && !html.includes('Selamat datang di MONALISA')
  && app.includes('bersihkanOverlayAsingV211()'));
cek('reduced-motion mematikan animasi auth + ripple/tilt dilewati JS',
  css.includes('.auth-v8 *,.auth-v8 *::before,.auth-v8 *::after{animation:none!important')
  && app.includes("matchMedia('(prefers-reduced-motion: reduce)')"));

console.log('== Persis preview variatif (selain koreksi paten) ==');
cek('blok CSS final persis preview ada sesudah lapisan lama',
  css.indexOf('Auth v2.17 — PERSIS preview variatif') > css.indexOf('Auth v2.15')
  && css.includes('html[data-tema="gelap"] .auth-v8 .gedung{filter:brightness(.58) saturate(.82) contrast(1.06) hue-rotate(-10deg)}')
  && css.includes('.auth-v8 .auth-quote{border-left:4px solid rgba(201,162,39,.35)}')
  && css.includes('.auth-v8 .pemisah{opacity:.9}'));
cek('tombol hover/active persis preview (-2px / .985)',
  css.includes('.auth-v8 .primary:hover{transform:translateY(-2px);box-shadow:0 16px 34px rgba(8,20,38,.48)}')
  && css.includes('.auth-v8 .primary:active{transform:translateY(0) scale(.985)}'));
cek('urutan masuk persis preview (panggung 1,1dtk, naik 16px, delay form)',
  css.includes('.auth-v8.anim-masuk-jalan .panggung{animation:panggungMasukV217 1.1s ease backwards}')
  && css.includes('@keyframes naikHalusV217{from{opacity:0;transform:translateY(16px)}')
  && css.includes('.auth-v8.anim-masuk-jalan .kartu form>*:nth-child(5){animation-delay:1.98s}')
  && css.includes('.auth-v8.anim-masuk-jalan .catatan{animation:naikHalusV217 .65s 2.14s ease-out backwards}')
  && css.includes('.auth-v8.anim-masuk-jalan .kaki{animation:naikHalusV217 .65s 2.24s ease-out backwards}'));
cek('partikel 14 titik persis preview dua shell + HP sembunyi ke-10+',
  hitung(html, /--x:6%;--y:80%/g) === 2 && hitung(html, /--x:48%;--y:76%/g) === 2
  && css.includes('.auth-v8 .partikel i:nth-child(n+10){display:none}'));
cek('pan persis mode Cepat preview (tahan 1,8dtk, 14-20dtk, zoom 0,02)',
  app.includes('const TAHAN = 1800;')
  && app.includes('durasi = Math.max(14000, Math.min(20000, jarak / (vw * 0.045) * 1000))')
  && app.includes('const s = 1 + 0.02 * Math.sin(p * Math.PI);'));
cek('mata fokus kembali + goyang lepas tilt + NIP numeric/novalidate/lupa button',
  app.includes('inp.focus(); // v2.17 persis preview')
  && app.includes("kartu.style.transform = ''; // v2.17 persis preview")
  && html.includes('inputmode="numeric"') && html.includes('<form id="formLogin" novalidate')
  && html.includes('<button type="button" class="lupa"') && html.includes('Lupa password?</button>'));
cek('elemen khusus preview tidak dipasang (badge/kontrol/progres)',
  !html.includes('PREVIEW ANIMASI LOGIN') && !html.includes('kontrol-bar')
  && !html.includes('progresBar') && !css.includes('.kontrol-bar'));

/* ---------- vm penyembuh: CSS lama vs CSS v2.17 ---------- */
console.log('== vm penyembuh melawan CSS lama/baru ==');
class El {
  constructor(tag, cls = '', id = '') {
    this.tagName = tag.toUpperCase(); this.id = id; this.children = [];
    this.parentNode = null; this._innerHTML = ''; this.textContent = '';
    this._inserted = []; this.type = '';
    const set = new Set(cls ? cls.split(' ') : []);
    this.classList = {
      add: (...c) => c.forEach(x => set.add(x)),
      contains: (c) => set.has(c),
      toggle: (c, p) => { if (p === undefined ? !set.has(c) : p) set.add(c); else set.delete(c); },
      remove: (...c) => c.forEach(x => set.delete(x)),
    };
  }
  get innerHTML() { return this._innerHTML; }
  set innerHTML(v) { this._innerHTML = v; this.children = []; }
  appendChild(el) { el.parentNode = this; this.children.push(el); return el; }
  insertBefore(el, ref) { el.parentNode = this; const i = this.children.indexOf(ref); if (i < 0) this.children.push(el); else this.children.splice(i, 0, el); return el; }
  removeChild(el) { const i = this.children.indexOf(el); if (i >= 0) this.children.splice(i, 1); el.parentNode = null; return el; }
  insertAdjacentHTML(pos, h) {
    this._inserted.push(pos + ':' + h);
    for (const m of h.matchAll(/class="([^"]+)"/g)) { const s = new El('svg', m[1]); s.parentNode = this; this.children.push(s); }
  }
  closest(sel) { let n = this; while (n) { if (cocok(n, sel)) return n; n = n.parentNode; } return null; }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  querySelectorAll(sel) {
    let hasil = [this];
    for (const b of sel.trim().split(/\s+/)) {
      const berikut = [];
      for (const akar of hasil) { const jalan = (el) => { for (const c of el.children) { if (cocok(c, b)) berikut.push(c); jalan(c); } }; jalan(akar); }
      hasil = berikut;
    }
    return hasil;
  }
}
function cocok(el, sel) {
  const m = /^([a-zA-Z][\w-]*)?((?:[.#][\w-]+|\[[^\]]+\])*)$/.exec(sel);
  if (!m) return false;
  if (m[1] && el.tagName !== m[1].toUpperCase()) return false;
  for (const t of (m[2] || '').match(/[.#][\w-]+|\[[^\]]+\]/g) || []) {
    if (t[0] === '.') { if (!el.classList.contains(t.slice(1))) return false; }
    else if (t[0] === '#') { if (el.id !== t.slice(1)) return false; }
    else { const am = /\[([\w-]+)="([^"]*)"\]/.exec(t); if (!am || String(el[am[1]]) !== am[2]) return false; }
  }
  return true;
}
function buatShell(lembarCss) {
  const shell = new El('section', 'auth-v8 anim-masuk-jalan', 'loginView');
  shell.appendChild(new El('div', 'panggung'));
  const kartu = new El('section', 'kartu'); shell.appendChild(kartu);
  const brand = new El('div', 'brand'); kartu.appendChild(brand);
  brand.appendChild(new El('img', 'logo-asli'));
  const form = new El('form', '', 'formLogin'); kartu.appendChild(form);
  const btn = new El('button', 'primary', 'loginBtn');
  btn.textContent = 'Masuk Aplikasi';
  btn.appendChild(new El('svg', 'ikon-kunci'));
  btn.appendChild(new El('span', 'ripple')); /* ripple sisa sesudah error */
  form.appendChild(btn);
  const head = new El('head'); const root = new El('html');
  root.appendChild(head); root.appendChild(shell);
  const doc = {
    head, documentElement: root, styleSheets: lembarCss,
    querySelectorAll: (s) => root.querySelectorAll(s),
    querySelector: (s) => root.querySelector(s),
    getElementById: (id) => root.querySelector('#' + id),
    createElement: (t) => new El(t),
  };
  return { doc, btn };
}
const blok = app.slice(app.indexOf('const KUNCI_KECIL_V216'),
  app.indexOf('pastikanLoginVariatifV216();') + 'pastikanLoginVariatifV216();'.length);
const panah = app.split('\n').filter(b =>
  b.startsWith('const PANAH_LOGIN_V190') || b.startsWith('const KUNCI_LOGIN_V215')).join('\n');
const escStub = "const esc = s => String(s ?? '').replace(/[&<>\\\"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[c]));\n";
{
  /* CSS v2.16: ada ikon-kunci + autofill + ripple, TANPA
     tinggi tetap -> CSS kritis v2.17 harus disuntik. */
  const { doc, btn } = buatShell([{ cssRules: [
    { cssText: '.auth-v8 .primary .ikon-kunci{width:19px}' },
    { cssText: '.auth-v8 .field input:-webkit-autofill{}' },
    { cssText: '.auth-v8 .primary .ripple{position:absolute}' },
  ] }]);
  vm.runInContext(escStub + panah + '\n' + blok, vm.createContext({ document: doc, console }));
  const gaya = doc.getElementById('cssKritisLoginV216');
  cek('CSS v2.16 (tanpa tinggi tetap) -> CSS kritis tombol tetap disuntik',
    !!gaya && gaya.textContent.includes('max-height:50px')
    && gaya.textContent.includes('.auth-v8 .primary .ripple{position:absolute'));
  cek('ripple sisa dibuang + tombol tak lengkap dibangun ulang utuh',
    !btn.children.some(c => c.classList.contains('ripple'))
    && btn.innerHTML.includes('class="ikon-kunci"')
    && btn.innerHTML.includes('<span class="teks-masuk">Masuk Aplikasi</span>')
    && btn.innerHTML.includes('class="panah-masuk"'));
}
{
  /* CSS v2.17 utuh + tombol utuh: tidak ada suntikan. */
  const { doc, btn } = buatShell([{ cssRules: [
    { cssText: '.auth-v8 .primary .ikon-kunci{width:19px}' },
    { cssText: '.auth-v8 .field input:-webkit-autofill{}' },
    { cssText: '.auth-v8 .primary .ripple{position:absolute}' },
    { cssText: '.auth-v8 .primary{max-height: 50px}' },
  ] }]);
  btn.children = btn.children.filter(c => !c.classList.contains('ripple'));
  btn.appendChild(new El('span', 'teks-masuk'));
  btn.appendChild(new El('svg', 'panah-masuk'));
  vm.runInContext(escStub + panah + '\n' + blok, vm.createContext({ document: doc, console }));
  cek('CSS v2.17 utuh -> CSS kritis tidak disuntik, tombol tidak diubah',
    !doc.getElementById('cssKritisLoginV216') && btn.innerHTML === '');
}

console.log(`\nHasil v2.17: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
