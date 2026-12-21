// Uji v2.65 — tooltip Peta Sebaran di samping pin + garis
// penghubung + isi sederhana + balloon bouncing (Fayhsa: tooltip
// terlalu dekat dan besar menutupi area peta; geser kanan/kiri
// sesuai area pin, pakai garis penghubung, sederhanakan; efek
// balloon tooltipnya yang bergerak bouncing).
// Berlaku tooltip pin, hover poligon, dan rotasi saat peta diam.
// Login/loading tidak disentuh.
// Jalankan: node tools/test-v265.mjs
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
const blok = css.slice(css.indexOf('v2.65 — Tooltip Peta Sebaran'));
const ttFn = app.slice(app.indexOf('function petaTooltipHTML'),
  app.indexOf('function petaPin'));

cek('APP_VERSION v2.65', app.includes("const APP_VERSION = 'v2.65';"));
cek('definisi v2.65 di arsip sesudah v2.64 + aturan hidup',
  arsip.indexOf('## Definisi v2.65') > arsip.indexOf('## Definisi v2.64')
  && agents.includes('Tooltip\n  samping + garis penghubung (v2.65'));
cek('blok CSS v2.65 ada di akhir sesudah v2.64',
  blok.length > 0 && css.indexOf('v2.65 — Tooltip Peta Sebaran') > css.indexOf('v2.64 — Efek tampilan'));

// 1. Arah dinamis kanan/kiri sesuai posisi pin, bukan di atas
cek('tooltip pin direction auto offset samping sejajar kepala pin',
  app.includes("const PETA_TT_OPSI = { direction: 'auto', offset: [32, -20]"));
cek('tooltip poligon direction auto sticky garis ke titik kursor',
  app.includes("const PETA_TT_POLIGON_OPSI = { direction: 'auto', offset: [32, 0]")
  && app.includes('sticky: true'));
cek('tidak ada direction top / offset atas tersisa untuk tooltip peta',
  !app.includes("direction: 'top'")
  && !app.includes('offset: [0, -30]')
  && !app.includes('offset: [0, -12]'));
cek('ketiga permukaan memakai opsi samping (pin + 2 poligon)',
  app.includes('m.bindTooltip(petaTooltipHTML(wil, tingkat), PETA_TT_OPSI)')
  && (app.match(/bindTooltip\(petaTooltipHTML\(k[cl], '(kecamatan|kelurahan)'\), PETA_TT_POLIGON_OPSI\)/g) || []).length === 2);
cek('rotasi saat peta diam tetap membuka tooltip pin yang sama',
  app.includes('function petaRotasiLangkah')
  && app.slice(app.indexOf('function petaRotasiLangkah')).includes('m.openTooltip()'));

// 2. Garis penghubung pin -> tooltip
cek('garis penghubung ::after 20px kedua arah, tidak menangkap klik',
  blok.includes('.leaflet-tooltip.peta-tooltip-v250::after{')
  && blok.includes('width:20px;height:2px')
  && blok.includes('.leaflet-tooltip-right::after{right:100%')
  && blok.includes('.leaflet-tooltip-left::after{left:100%')
  && blok.includes('pointer-events:none'));
cek('titik ujung ::before di kepala pin menggantikan panah bawaan',
  blok.includes('.leaflet-tooltip.peta-tooltip-v250::before{width:7px;height:7px')
  && blok.includes('border-radius:50%')
  && blok.includes('.leaflet-tooltip-right::before{left:auto;right:calc(100% + 16.5px)')
  && blok.includes('.leaflet-tooltip-left::before{right:auto;left:calc(100% + 16.5px)'));
cek('margin bawaan Leaflet dinolkan supaya garis persis menyambung',
  blok.includes('.leaflet-tooltip-right{margin-left:0;')
  && blok.includes('.leaflet-tooltip-left{margin-left:0;'));
cek('pin dekat tepi atas/bawah: kotak digeser masuk, garis tetap menunjuk pin',
  app.includes('function petaTooltipJagaTepiV265')
  && app.includes("m.on('tooltipopen', petaTooltipJagaTepiV265)")
  && app.includes("setProperty('--peta-tt-dy-v265'")
  && app.includes("setProperty('--peta-tt-garis-v265'")
  && blok.includes('top:var(--peta-tt-garis-v265,50%)'));

// 3. Isi disederhanakan, angka inti tetap, agregat saja
cek('isi ringkas: nama + tingkat + Aktif Bimbingan tetap inti',
  ttFn.includes('peta-tt-nama') && ttFn.includes('esc(wil.nama)')
  && ttFn.includes('peta-tt-tingkat')
  && ttFn.includes('<b>${wil.aktif}</b><span>Aktif Bimbingan</span>'));
cek('rincian satu baris + program satu baris',
  ttFn.includes('peta-tt-rincian')
  && ttFn.includes('Total <b>${wil.total}</b>')
  && ttFn.includes('Belum Aktif <b>${wil.belum_aktif || 0}</b>')
  && ttFn.includes('Berakhir <b>${berakhir}</b>')
  && ttFn.includes("join(' · ')"));
cek('eyebrow/grid/hint klik lama dibuang dari isi tooltip',
  !ttFn.includes('peta-tt-eyebrow')
  && !ttFn.includes('peta-tt-grid')
  && !ttFn.includes('peta-tt-hint')
  && !ttFn.includes('Klik untuk rincian'));
cek('kotak diperkecil, HP tidak keluar peta',
  blok.includes('.peta-tt{padding:7px 9px 6px;width:146px;max-width:min(146px,calc(50vw - 46px))'));
cek('bentuk tetap kotak halus bersudut membulat, bukan balon bulat/oval',
  blok.includes('.leaflet-tooltip.peta-tooltip-v250{border-radius:12px;')
  && !/\.leaflet-tooltip\.peta-tooltip-v250\{[^}]*border-radius:(50%|999px)/.test(blok));

// 4. Balloon bouncing
cek('masuk memantul ringan dari sisi pin (overshoot kecil kedua arah)',
  blok.includes('@keyframes peta-tt-masuk-kanan-v265{0%{opacity:0;margin-left:-14px}55%{opacity:1;margin-left:4px}')
  && blok.includes('@keyframes peta-tt-masuk-kiri-v265{0%{opacity:0;margin-left:14px}55%{opacity:1;margin-left:-4px}')
  && blok.includes('@keyframes peta-tt-isi-v265{0%{transform:scale(.94)}55%{transform:scale(1.02)}'));
cek('mengambang naik-turun pelan +-3px selama tampil, garis ikut kotak',
  blok.includes('@keyframes peta-tt-balon-v265{from{margin-top:calc(var(--peta-tt-dy-v265,0px) - 3px)}to{margin-top:calc(var(--peta-tt-dy-v265,0px) + 3px)}}')
  && blok.includes('peta-tt-balon-v265 2.6s ease-in-out .5s infinite alternate')
  && blok.includes('margin-top:var(--peta-tt-dy-v265,0px)'));
cek('reduced-motion tanpa bouncing sama sekali',
  blok.includes('@media(prefers-reduced-motion:reduce){')
  && blok.includes('.leaflet-tooltip.peta-tooltip-v250.leaflet-tooltip-right,.leaflet-tooltip.peta-tooltip-v250.leaflet-tooltip-left,.peta-tt{animation:none}'));
cek('cetak tanpa tooltip peta',
  blok.includes('@media print{')
  && blok.includes('.leaflet-tooltip.peta-tooltip-v250{display:none!important}'));

// Batasan keras
cek('login tidak disentuh blok v2.65 (tanpa .auth-v8/#loginView)',
  !blok.includes('.auth-v8') && !blok.includes('#loginView'));
cek('paten v2.63 field login diam tetap',
  css.includes('.auth-v8.masuk-diklik-v263 .field input')
  && app.includes("classList.add('masuk-diklik-v263')"));
cek('loading hanya sesudah login eksplisit tetap',
  app.includes('start(true); // v2.08 overlay hanya sesudah login eksplisit'));
console.log(`\nHasil v2.65: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
