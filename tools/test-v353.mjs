// Uji v3.53 — landing peta bebas kotak bergradasi +
// ikon ELBAR, catatan peta dihapus (Fayhsa 24 Des
// 2026 11:27-11:28 WIB). Statis, tanpa Playwright.
// Jalankan: node tools/test-v353.mjs
import { readFileSync, existsSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 500)}`); }
}
const app = readFileSync('public/app.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const landing = readFileSync('public/landing.html', 'utf8');
const lib350 = readFileSync('lib/landing-v350.js', 'utf8');
const URL_LOGIN = 'https://monalisa.elbar.my.id/';

console.log('== Sintaks + versi + definisi ==');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' }); cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek('APP_VERSION v3.53 satu sumber',
  app.includes("const APP_VERSION = 'v3.54';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.53 sesudah v3.52 + aturan hidup',
  arsip.indexOf('## Definisi v3.53') > arsip.indexOf('## Definisi v3.52')
  && agents.includes('Landing peta bebas kotak bergradasi + ikon ELBAR'));

console.log('== Catatan peta dihapus dari tampilan ==');
cek('kedua kalimat catatan tidak tampil di landing',
  !landing.includes('Angka pada pin')
  && !landing.includes('Batas wilayah:')
  && !landing.includes('Badan Informasi Geospasial')
  && !lib350.includes('Angka pada pin'));
cek('atribusi BIG tetap di berkas GeoJSON',
  readFileSync('public/geojson/jakarta-barat-kecamatan-landing.geojson', 'utf8')
    .includes('Badan Informasi Geospasial'));

console.log('== Peta melebar tanpa kotak, gradasi navy-emas ==');
cek('tanpa kotak/kartu berbingkai di sekeliling peta',
  !landing.includes('peta-kartu')
  && landing.includes('.peta-bebas{background:none;border:none')
  && landing.includes('class="peta-bebas"'));
cek('peta melebar memenuhi lebar bagian halaman',
  landing.includes('.hero-grid{display:grid;grid-template-columns:1fr')
  && landing.includes('viewBox="0 0 720 360"')
  && landing.includes('.peta-svg{width:100%'));
cek('gradasi warna per kecamatan navy-emas',
  landing.includes("lg.setAttribute('id', 'gradKec' + i)")
  && landing.includes("path.style.fill = 'url(#gradKec' + (idxKec % 8) + ')'")
  && landing.includes('#16305c') && landing.includes('#c9a227'));
cek('label + pin angka saklar + ketuk kecamatan tetap',
  landing.includes('if (!dataPetaPublik || !dataPetaPublik.tampil_angka) return;')
  && landing.includes("path.addEventListener('click'")
  && landing.includes("fetch('geojson/jakarta-barat-kecamatan-landing.geojson')"));

console.log('== Ikon ELBAR resmi tampil ==');
cek('logo ELBAR asli di menu + hero landing',
  (landing.match(/src="logo-elbar\.webp"/g) || []).length === 2
  && landing.includes('alt="Logo resmi ELBAR — maskot elang berseragam PASTI BISA"')
  && landing.includes('class="logo-elbar-hero"'));
cek('berkas logo-elbar.webp ada dan wajar',
  existsSync('public/logo-elbar.webp')
  && statSync('public/logo-elbar.webp').size > 10000
  && statSync('public/logo-elbar.webp').size < 500000);

console.log('== Landing tetap bersih + menu login ==');
cek('menu Login Petugas tepat satu ke alamat petugas',
  (landing.match(/href="https:\/\/monalisa\.elbar\.my\.id\/"/g) || []).length === 1
  && landing.includes(`<a class="menu-login" href="${URL_LOGIN}">Login Petugas</a>`));
cek('tanpa Monalisa/Siap Kerja selain alamat tautan',
  !/monalisa/i.test(landing.replaceAll(URL_LOGIN, ''))
  && !/siap\s*kerja/i.test(landing));

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
