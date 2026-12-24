// Uji v3.52 — menu Login Petugas landing menaut
// https://monalisa.elbar.my.id/ (Fayhsa 24 Des 2026
// 11:14 WIB). Statis, tanpa Playwright.
// Jalankan: node tools/test-v352.mjs
import { readFileSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 500)}`); }
}
const app = readFileSync('public/app.js', 'utf8');
const srv = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const landingHtml = readFileSync('public/landing.html', 'utf8');
const URL_LOGIN = 'https://monalisa.elbar.my.id/';

console.log('== Sintaks + versi + definisi ==');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' }); cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek('APP_VERSION v3.52 satu sumber',
  app.includes("const APP_VERSION = 'v3.52';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.52 sesudah v3.51 + aturan hidup',
  arsip.indexOf('## Definisi v3.52') > arsip.indexOf('## Definisi v3.51')
  && agents.includes('Tautan Login Petugas landing ke alamat aplikasi')
  && agents.includes(URL_LOGIN));

console.log('== Landing: Login Petugas ke alamat aplikasi petugas ==');
const navAwal = landingHtml.indexOf('<nav class="menu-publik"');
const navAkhir = landingHtml.indexOf('</nav>');
const navHtml = landingHtml.slice(navAwal, navAkhir);
const badanHtml = landingHtml.slice(navAkhir);
cek('tepat satu tautan, persis alamat pilihan Fayhsa, di ujung menu',
  (landingHtml.match(/href="https:\/\/monalisa\.elbar\.my\.id\/"/g) || []).length === 1
  && navHtml.includes(`<a class="menu-login" href="${URL_LOGIN}">Login Petugas</a>`)
  && navHtml.indexOf('Login Petugas') > navHtml.indexOf('Hubungi Kami')
  && !landingHtml.includes('href="/login"'));
cek('tidak ada login di badan halaman/hero',
  !badanHtml.includes('Login Petugas')
  && !badanHtml.includes(URL_LOGIN)
  && !badanHtml.includes('/login'));
cek('menu HP daftar yang sama memuat Login Petugas',
  landingHtml.includes('id="daftarMenu"')
  && landingHtml.includes('id="tombolMenu"')
  && navHtml.includes('id="daftarMenu"')
  && navHtml.indexOf('id="daftarMenu"') < navHtml.indexOf('Login Petugas'));
cek('landing bersih nama/logo Monalisa + Siap Kerja selain alamat tautan',
  !/monalisa/i.test(landingHtml.replaceAll(URL_LOGIN, ''))
  && !/siap\s*kerja/i.test(landingHtml)
  && landingHtml.includes('ELBAR')
  && landingHtml.includes('data-menu="hubungi"'));
cek('rute /login existing tidak dihapus',
  srv.includes("app.get(['/index.html', '/login'], kirimIndexInstansi)"));

console.log('== Peta sebaran GeoJSON lokal ==');
const geoTeks = readFileSync(
  'public/geojson/jakarta-barat-kecamatan-landing.geojson', 'utf8');
const geo = JSON.parse(geoTeks);
const NAMA_KEC = ['Palmerah', 'Kebon Jeruk', 'Tambora', 'Kembangan',
  'Grogol Petamburan', 'Cengkareng', 'Taman Sari', 'Kalideres'];
cek('GeoJSON valid 8 kecamatan persis + atribusi BIG + ringan',
  geo.type === 'FeatureCollection'
  && geo.features.length === 8
  && NAMA_KEC.every(n => geo.features.some(
    f => f.properties.nama === n && /^31\.73\.0[1-8]$/.test(f.properties.kode)))
  && /Badan Informasi Geospasial \(BIG\)/.test(geo.sumber + geo.atribusi)
  && /indikatif/.test(geo.catatan)
  && statSync('public/geojson/jakarta-barat-kecamatan-landing.geojson').size < 30720);
cek('semua poligon tertutup, koordinat Jakarta Barat wajar',
  geo.features.every(f => {
    const g = f.geometry;
    const polys = g.type === 'MultiPolygon' ? g.coordinates : [g.coordinates];
    return polys.length >= 1 && polys.every(poly => poly.every(ring =>
      ring.length >= 4
      && JSON.stringify(ring[0]) === JSON.stringify(ring[ring.length - 1])
      && ring.every(t => t[0] > 106.6 && t[0] < 106.9
        && t[1] > -6.3 && t[1] < -6.0)));
  }));
cek('landing menggambar SVG dari JSON lokal, ketuk kecamatan',
  landingHtml.includes("fetch('geojson/jakarta-barat-kecamatan-landing.geojson')")
  && landingHtml.includes('function gambarGeojsonPeta(geo)')
  && landingHtml.includes("path.setAttribute('data-kecamatan', nama)")
  && landingHtml.includes("path.addEventListener('click'")
  && landingHtml.includes('Batas wilayah: Badan Informasi Geospasial (BIG), indikatif.')
  && !/leaflet|openstreetmap|google\.com\/maps\/api/i.test(landingHtml));
cek('saklar mati tanpa angka: angka hanya bila tampil_angka API',
  landingHtml.includes('if (!dataPetaPublik || !dataPetaPublik.tampil_angka) return;')
  && landingHtml.includes('sel.jumlah = Number(k.aktif_bimbingan)')
  && !landingHtml.includes('KECAMATAN = ['));

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
