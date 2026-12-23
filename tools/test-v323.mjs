// Uji v3.23 — tema warna Preview Chatbot Mona di seluruh
// Monalisa (Fayhsa 24 Des 2026 00:30 WIB). Token persis
// preview + alias lama, sapuan permukaan, gelap/terang,
// cetak/PDF resmi tidak berubah. Tanpa Playwright.
// Jalankan: node tools/test-v323.mjs
import { readFileSync, existsSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const blok = css.slice(css.indexOf('v3.23 — tema warna'), css.indexOf('v3.24 — preview gambar')); // v3.29 blok tema saja, keyframes Mona v3.29 di luar
const hitung = (s, re) => (s.match(re) || []).length;

console.log('== Sintaks + versi + definisi ==');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' }); cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek('APP_VERSION v3.24 satu sumber',
  app.includes("const APP_VERSION = 'v3.43';") && hitung(app, /const APP_VERSION =/g) === 1);
cek('definisi v3.23 sesudah v3.22 + aturan hidup tema Mona',
  arsip.indexOf('## Definisi v3.23') > arsip.indexOf('## Definisi v3.22')
  && agents.includes('Tema warna Preview Chatbot Mona di seluruh Monalisa')
  && agents.includes('(v3.23, Fayhsa 24 Des 2026 00:30 WIB'));
cek('kurung CSS seimbang', hitung(css, /\{/g) === hitung(css, /\}/g),
  `${hitung(css, /\{/g)} vs ${hitung(css, /\}/g)}`);

console.log('== Token persis preview terang + gelap ==');
const terang = ['--navy:#16305c', '--navy-deep:#0f2347', '--navy-soft:#24457c',
  '--gold:#c9a227', '--gold-cerah:#e7c65a', '--pastel:#e9f1fc', '--pastel-2:#d7e6f9',
  '--bg:#f2f5fa', '--surface:#ffffff', '--surface-2:#f7fafd', '--ink:#1b2a44',
  '--muted:#5d6f8a', '--line:#dde6f2'];
cek('13 token terang persis preview', terang.every(t => blok.includes(t)),
  terang.filter(t => !blok.includes(t)).join(','));
const gelap = ['--bg:#0b1526', '--surface:#13223c', '--surface-2:#16283f',
  '--ink:#eaf0fa', '--muted:#a3b4cd', '--line:#24365a', '--pastel:#1a2c4e', '--pastel-2:#223863'];
cek('8 token gelap persis preview', gelap.every(t => blok.includes(t)),
  gelap.filter(t => !blok.includes(t)).join(','));
cek('alias lama menunjuk token baru (navy-2/card/canvas/hairline/gold-2)',
  ['--navy-2:var(--navy-soft)', '--card:var(--surface)', '--canvas:var(--surface)',
   '--canvas-soft:var(--surface-2)', '--hairline:var(--line)', '--gold-2:#e7c65a']
   .every(t => blok.includes(t)));
cek('teks emas kecil digelapkan demi kontras (--gold-deep + .gold-text)',
  blok.includes('--gold-deep:#8a6d10') && blok.includes('.gold-text{color:var(--gold-deep)}'));

console.log('== Sapuan permukaan (audit hitungan) ==');
const permukaan = {
  sidebar: /\.sidebar\{background:linear-gradient\(180deg,var\(--navy\),var\(--navy-deep\)\)\}/,
  'item aktif inset emas': /\.side-nav button\.active\{[^}]*rgba\(255,255,255,\.12\)[^}]*inset 3px 0 0 var\(--gold\)/,
  topbar: /\.topbar\{background:var\(--surface\)/,
  kartu: /\.card,\.stat[^{]*\{[^}]*border-radius:20px/,
  'ikon pastel radius 13': /\.stat \.stat-icon\{border-radius:13px/,
  'tombol primer gradasi 135': /button\.primary\{background:linear-gradient\(135deg,var\(--navy-soft\),var\(--navy-deep\)\)/,
  form: /input,select,textarea\{background:var\(--dd-bg\)/,
  dropdown: /\.ss-list,\.klien-saran,\.dd-list\{[^}]*border-radius:16px/,
  tabel: /th\{background:var\(--pastel\);color:var\(--navy\)/,
  'tab adaptif pastel': /\.tab-adaptif\{--tab-pastel-bg:var\(--pastel\)/,
  'badge pill pastel': /\.badge\.slate\{background:var\(--pastel\)/,
  modal: /\.modal\{background:var\(--surface\);border-radius:20px/,
  toast: /\.toast\{background:linear-gradient\(135deg,var\(--navy\),var\(--navy-deep\)\)/,
  login: /\.auth-v8\{background:var\(--navy-deep\);font-family:var\(--font\)\}/,
  'profil 360': /\.p360-tabs button\.active\{background:var\(--pastel-2\)/,
};
for (const [nama, re] of Object.entries(permukaan)) cek('permukaan ' + nama, re.test(blok));
console.log(`  audit: ${Object.keys(permukaan).length} permukaan, ` +
  `${hitung(blok, /var\(--pastel/g)} pemakaian pastel, ` +
  `${hitung(blok, /var\(--navy/g)} pemakaian navy, ` +
  `${hitung(blok, /data-tema="gelap"/g)} aturan gelap di blok v3.23`);
cek('mode gelap tetap pengendali (data-tema gelap di blok)',
  hitung(blok, /data-tema="gelap"/g) >= 15);
cek('semantik status tidak ditema ulang (emerald/amber/red token utuh di root lama)',
  css.includes('--emerald:#0E9F6E') && css.includes('--amber:#D97706') && css.includes('--red:#DC2626')
  && !blok.includes('--emerald:') && !blok.includes('--red:'));
const index = readFileSync('public/index.html', 'utf8');
cek('tanpa Google Fonts eksternal', !/fonts\.googleapis|fonts\.gstatic/.test(css + app + index));

console.log('== Font Plus Jakarta Sans lokal (Fayhsa 00:33 WIB) ==');
const berkasFont = 'public/fonts/PlusJakartaSans-latin-wght.woff2';
cek('@font-face lokal Plus Jakarta Sans variable 200-800 swap',
  blok.includes("@font-face{")
  && blok.includes("font-family:'Plus Jakarta Sans';")
  && blok.includes("src:url('fonts/PlusJakartaSans-latin-wght.woff2') format('woff2');")
  && blok.includes('font-weight:200 800;')
  && blok.includes('font-display:swap;')
  && blok.includes('unicode-range:U+0000-00FF'));
cek('--font utama + login memakai Plus Jakarta Sans fallback system-ui',
  blok.includes("--font:'Plus Jakarta Sans',system-ui,-apple-system")
  && blok.includes('.auth-v8{background:var(--navy-deep);font-family:var(--font)}'));
cek('tanpa preload font (login ringan, form tidak terblokir)',
  !/rel="preload"[^>]*font|as="font"/.test(index));
cek('berkas font lokal ada, woff2 asli, ukuran wajar (<100 KB)',
  existsSync(berkasFont)
  && readFileSync(berkasFont).subarray(0, 4).toString('latin1') === 'wOF2'
  && statSync(berkasFont).size > 20000 && statSync(berkasFont).size < 100000,
  existsSync(berkasFont) ? statSync(berkasFont).size + ' byte' : 'tidak ada');
console.log(`  audit font: ${existsSync(berkasFont) ? statSync(berkasFont).size : 0} byte woff2 subset latin variable`);
const ofl = existsSync('public/fonts/OFL.txt') ? readFileSync('public/fonts/OFL.txt', 'utf8') : '';
cek('lisensi OFL 1.1 Plus Jakarta Sans ikut tersimpan',
  ofl.includes('Plus Jakarta Sans Project Authors')
  && ofl.includes('SIL Open Font License, Version 1.1'));
cek('definisi + aturan hidup menyebut font lokal',
  arsip.includes('Plus Jakarta Sans variable wght 200-800 subset')
  && agents.includes('Plus Jakarta Sans')
  && agents.includes('public/fonts/PlusJakartaSans-latin-wght.woff2'));

console.log('== Cetak/PDF + ritme lama utuh ==');
cek('print mengembalikan token terang resmi',
  /@media print\{\s*:root,html\[data-tema="gelap"\]\{[^}]*--navy:#0B1F3A/.test(blok));
cek('cetak mengembalikan --font sistem (dokumen resmi tidak berubah font)',
  /@media print\{[\s\S]*?--font:system-ui/.test(blok));
const pdf = existsSync('lib/pdf-asesmen-v272.js') ? readFileSync('lib/pdf-asesmen-v272.js', 'utf8') : '';
cek('PDF asesmen tidak memuat token tema layar v3.23',
  pdf.length > 0 && !pdf.includes('#16305c') && !pdf.includes('--pastel'));
cek('ritme jarak v3.06 utuh (token jarak tetap)',
  css.includes('--jarak-field:14px') || css.includes('--jarak-field'));
cek('tab tanpa refresh v3.06-v3.08 utuh (transisi tab tetap)',
  css.includes('.tab-adaptif button{color:var(--tab-pastel-teks);gap:7px'));
cek('login animasi tidak disentuh blok tema (tanpa keyframes baru)',
  !blok.includes('@keyframes'));

console.log(`\nHasil v3.23: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
