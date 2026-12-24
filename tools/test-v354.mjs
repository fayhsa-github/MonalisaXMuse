// Uji v3.54 — logo ELBAR landing bergradasi
// navy-emas, logo asli utuh (Fayhsa 24 Des 2026
// 11:28 WIB). Menyerap v3.53 belum push.
// Statis, tanpa Playwright.
// Jalankan: node tools/test-v354.mjs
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
const URL_LOGIN = 'https://monalisa.elbar.my.id/';

console.log('== Sintaks + versi + definisi ==');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' }); cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek('APP_VERSION v3.54 satu sumber',
  app.includes("const APP_VERSION = 'v3.54';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.54 sesudah v3.53 + aturan hidup',
  arsip.indexOf('## Definisi v3.54') > arsip.indexOf('## Definisi v3.53')
  && agents.includes('Logo ELBAR landing bergradasi'));

console.log('== Logo ELBAR berbingkai gradasi menu + hero ==');
cek('bingkai gradasi conic navy-emas + cahaya lembut',
  landing.includes('.logo-elbar-gradasi::before')
  && landing.includes('conic-gradient(from 210deg,var(--navy-soft),var(--emas-cerah)')
  && landing.includes('var(--emas),var(--navy),var(--emas-cerah),var(--navy-soft))')
  && landing.includes('box-shadow:0 0 0 1px rgba(231,198,90,.4),0 6px 18px rgba(201,162,39,.4)'));
cek('gradasi di menu dan hero, konsisten',
  landing.includes('<span class="logo-elbar-gradasi logo-elbar-gradasi-menu"><img src="logo-elbar.webp"')
  && landing.includes('<span class="logo-elbar-gradasi logo-elbar-gradasi-hero"><img class="logo-elbar-hero" src="logo-elbar.webp"')
  && landing.includes('.logo-elbar-gradasi-menu{width:46px;height:46px')
  && landing.includes('.logo-elbar-gradasi-hero{width:112px;height:112px'));
cek('cincin hero berputar pelan, reduced-motion dihormati',
  landing.includes('animation:putar-gradasi-elbar 24s linear infinite')
  && landing.includes('@media(prefers-reduced-motion:reduce)')
  && landing.includes('animation:none!important'));

console.log('== Logo asli utuh, tidak diubah/digambar ulang ==');
cek('gambar logo asli yang sama, tanpa filter warna/potong',
  (landing.match(/src="logo-elbar\.webp"/g) || []).length === 2
  && (landing.match(/alt="Logo resmi ELBAR — maskot elang berseragam PASTI BISA"/g) || []).length === 2
  && !/logo-elbar[^{]*\{[^}]*(hue-rotate|saturate|clip-path|mask)/.test(landing));
cek('berkas logo-elbar.webp ada dan wajar (pasang terpisah ke PC)',
  existsSync('public/logo-elbar.webp')
  && statSync('public/logo-elbar.webp').size > 10000
  && statSync('public/logo-elbar.webp').size < 500000);

console.log('== Sisanya utuh (serapan v3.53) ==');
cek('peta gradasi tanpa kotak, tanpa catatan peta',
  !landing.includes('peta-kartu')
  && landing.includes('.peta-bebas{background:none;border:none')
  && landing.includes("lg.setAttribute('id', 'gradKec' + i)")
  && !landing.includes('Angka pada pin')
  && !landing.includes('Badan Informasi Geospasial'));
cek('menu Login Petugas tepat satu ke alamat petugas',
  (landing.match(/href="https:\/\/monalisa\.elbar\.my\.id\/"/g) || []).length === 1
  && landing.includes(`<a class="menu-login" href="${URL_LOGIN}">Login Petugas</a>`));
cek('tanpa Monalisa/Siap Kerja selain alamat tautan',
  !/monalisa/i.test(landing.replaceAll(URL_LOGIN, ''))
  && !/siap\s*kerja/i.test(landing));

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
