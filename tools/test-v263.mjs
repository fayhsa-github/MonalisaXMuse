// Uji v2.63 — field login diam saat klik Masuk.
// Fayhsa: klik pertama tombol login, field username/password
// terlihat hilang sesaat karena transisi; harusnya tidak usah.
// Jalankan: node tools/test-v263.mjs
import { readFileSync } from 'node:fs';
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const blok = css.slice(css.indexOf('v2.63 — Field login diam'));

cek('APP_VERSION v2.80', app.includes("const APP_VERSION = 'v2.88';"));
cek('definisi v2.63 di arsip sesudah v2.62 + aturan hidup',
  arsip.indexOf('## Definisi v2.63') > arsip.indexOf('## Definisi v2.62')
  && agents.includes('Field login diam saat klik Masuk (v2.63'));
cek('login() menandai masuk-diklik sebelum permintaan login',
  app.indexOf("classList.add('masuk-diklik-v263')") > 0
  && app.indexOf("classList.add('masuk-diklik-v263')") < app.indexOf("await api('/api/login'"));
cek('CSS membekukan animasi+transisi anak form/field/input',
  blok.includes('.auth-v8.masuk-diklik-v263 .kartu form>*')
  && blok.includes('.auth-v8.masuk-diklik-v263 .field input')
  && blok.includes('animation:none!important;transition:none!important'));
cek('field terkunci terlihat penuh diam',
  blok.includes('opacity:1!important;transform:none!important;visibility:visible!important'));
cek('paten v2.61 tetap: satu kurva + tombol diam',
  css.includes('--ease-halus-v261:cubic-bezier(.22,.61,.21,1)')
  && css.includes('.auth-v8 .primary:disabled,.auth-v8 .primary.memuat{transform:none}'));
cek('loading hanya sesudah login eksplisit tetap',
  app.includes('start(true); // v2.08 overlay hanya sesudah login eksplisit'));
console.log(`\nHasil v2.63: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
