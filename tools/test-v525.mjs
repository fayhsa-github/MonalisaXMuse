// v5.25 — Garis putus peta diganti lightning redup, aliran
// mengikuti GeoJSON wilayah yang ditunjuk (Fayhsa 31 Des 2026
// 16:19 WIB, screenshot sorotan Grogol Petamburan).
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + String(i).slice(0, 400))); };
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' });
  cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek('APP_VERSION v5.27', app.includes("APP_VERSION = 'v5.27'"));
// Sorotan wilayah: dua lapis di fitur GeoJSON yang sama.
const sorot = app.slice(app.indexOf('function petaSorotTampilV268'),
  app.indexOf('const PETA_TT_FRAME_V266'));
cek('dasar redup utuh di GeoJSON wilayah ditunjuk',
  sorot.includes("className: 'peta-sorot-dasar-v525'")
  && sorot.includes("color: '#C9A84C'") && sorot.includes('opacity: 0.38')
  && (sorot.match(/L\.geoJSON\(reg\.fitur/g) || []).length === 2);
cek('kilat lightning segmen pendek di GeoJSON yang sama',
  sorot.includes("className: 'peta-sorot-lightning-v525'")
  && sorot.includes("dashArray: '34 190'")
  && sorot.includes('L.layerGroup([dasar, kilat])'));
cek('garis putus kuning terang lama hilang',
  !app.includes("dashArray: '14 10'") && !app.includes("color: '#FFE38A'"));
cek('traversal elemen overlay dua lapis (tampil + memudar)',
  app.includes('function petaSorotElemenV525')
  && (app.match(/petaSorotElemenV525\(overlay/g) || []).length >= 2);
// Penghubung tooltip pola sama.
cek('penghubung tooltip dasar redup tanpa putus-putus',
  css.includes('.peta-tt-garis-utama-v267{fill:none;stroke:rgba(201,168,76,.55)')
  && !css.includes('stroke-dasharray:5 4')
  && app.includes('peta-tt-garis-lightning-v525'));
cek('kilat wilayah mengalir menyusuri batas (dashoffset -224 = 34+190)',
  css.includes('@keyframes peta-sorot-lightning-v525{from{stroke-dashoffset:0}to{stroke-dashoffset:-224}}')
  && css.includes('animation:peta-sorot-lightning-v525 2.6s linear infinite'));
cek('warna dimmer: pendaran lembut, bukan glow terang lama di kilat',
  css.includes('.peta-sorot-lightning-v525{opacity:0')
  && css.includes('drop-shadow(0 0 4px rgba(242,217,140,.55))'));
cek('reduced-motion + cetak: kilat hilang, dasar statis tetap',
  css.includes('.peta-sorot-lightning-v525,.peta-tt-garis-lightning-v525{display:none!important}')
  && css.includes('.peta-sorot-dasar-v525,.peta-sorot-lightning-v525{display:none!important}'));
cek('sorotan poligon wilayah ikut redup',
  css.includes('.peta-wilayah-sorot-v268{stroke:#C9A84C;stroke-width:2px'));
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
