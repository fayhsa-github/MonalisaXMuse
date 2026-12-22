// Uji v2.64 — efek tampilan preview yang disetujui Fayhsa
// (video Mado Labs, "Oke boleh pasang"): spotlight card kartu
// statistik Beranda, hover feedback tombol + baris tabel,
// sticky header + bayangan saat panel digulir, back-to-top,
// smooth scrolling, scroll reveal ringan existing.
// Magnetic/tilt/custom cursor/dropdown baru TIDAK dipasang.
// Login/loading tidak disentuh.
// Jalankan: node tools/test-v264.mjs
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
const blok = css.slice(css.indexOf('v2.64 — Efek tampilan preview'));
const js = app.slice(app.indexOf('v2.64 — efek tampilan preview'),
  app.indexOf('function rapikanUI'));

cek('APP_VERSION v2.80', app.includes("const APP_VERSION = 'v2.86';"));
cek('definisi v2.64 di arsip sesudah v2.63 + aturan hidup',
  arsip.indexOf('## Definisi v2.64') > arsip.indexOf('## Definisi v2.63')
  && agents.includes('Efek tampilan preview (v2.64'));
cek('blok CSS v2.64 ada di akhir sesudah v2.63',
  blok.length > 0 && css.indexOf('v2.64 — Efek tampilan') > css.indexOf('v2.63 — Field login diam'));

// 1. Spotlight card Beranda
cek('spotlight hanya kartu statistik Beranda + variabel kursor',
  blok.includes('#appView .dash-hero .stat::before')
  && blok.includes('var(--spot-x-v264,50%)') && blok.includes('var(--spot-y-v264,50%)')
  && blok.includes('#appView .dash-hero .stat:hover::before{opacity:1}')
  && blok.includes('pointer-events:none'));
cek('spotlight JS: pointermove pasif, pointer halus saja, rAF',
  js.includes("matchMedia('(hover:hover) and (pointer:fine)')")
  && js.includes("addEventListener('pointermove'")
  && js.includes("{ passive: true }")
  && js.includes('requestAnimationFrame')
  && js.includes("closest('#appView .dash-hero .stat')")
  && js.includes("setProperty('--spot-x-v264'"));
cek('spotlight gelap + isi kartu di atas cahaya',
  blok.includes('html[data-tema="gelap"] #appView .dash-hero .stat::before')
  && blok.includes('#appView .dash-hero .stat>*{position:relative;z-index:1}'));

// 2. Hover feedback
cek('hover tombol terangkat 1px tanpa geser layout, nonaktif dikecualikan',
  blok.includes('#appView button.primary:hover:not(:disabled)')
  && blok.includes('transform:translateY(-1px)')
  && blok.includes('transform:translateY(0)'));
cek('hover baris tabel aksen emas + varian gelap',
  blok.includes('#appView tbody tr:hover td:first-child{box-shadow:inset 3px 0 0 var(--gold)}')
  && blok.includes('html[data-tema="gelap"] #appView tbody tr:hover'));
cek('hover hanya pointer halus (HP sentuh tidak lengket)',
  blok.includes('@media(hover:hover) and (pointer:fine)'));

// 3. Sticky header
cek('sticky thead existing tetap + bayangan saat panel digulir',
  css.includes('.table-wrap thead th{position:sticky;top:0')
  && blok.includes('#appView .table-wrap.tabel-gulir-v264 thead th')
  && js.includes("classList.toggle('tabel-gulir-v264', (t.scrollTop || 0) > 0)"));
cek('pendengar scroll pasif capture (panel tabel + halaman)',
  js.includes("{ capture: true, passive: true }"));

// 4. Back to top
cek('tombol back-to-top dibuat sekali, label jelas, klik halus/reduced seketika',
  js.includes("btn.id = 'tombolKeAtasV264'")
  && js.includes("if (document.getElementById('tombolKeAtasV264')) return;")
  && js.includes("setAttribute('aria-label', 'Kembali ke atas')")
  && js.includes("behavior: kurangGerakV264() ? 'auto' : 'smooth'"));
cek('back-to-top hanya sesudah login, scroll jauh, tanpa modal/sidebar',
  js.includes("!shell.classList.contains('hidden')")
  && js.includes("modal.classList.contains('hidden')")
  && js.includes("sb.classList.contains('open')")
  && js.includes('(window.scrollY || 0) > 600'));
cek('back-to-top z-index 90 di bawah scrim/sidebar/modal/toast',
  blok.includes('.tombol-ke-atas-v264{position:fixed')
  && blok.includes('z-index:90')
  && css.includes('.modal-root{position:fixed;inset:0;z-index:100')
  && css.includes('#toastRoot{position:fixed;bottom:20px;right:20px;z-index:200'));
cek('back-to-top tersembunyi tidak bisa diklik/difokus',
  blok.includes('opacity:0') && blok.includes('pointer-events:none')
  && blok.includes('.tombol-ke-atas-v264.tampil{opacity:1;transform:none;pointer-events:auto}')
  && js.includes('KE_ATAS_V264.tabIndex = tampil ? 0 : -1'));
cek('hook rapikanUI memasang sekali + perbarui keadaan',
  app.includes('pasangEfekV264(); // v2.64')
  && app.includes('perbaruiKeAtasV264(); // v2.64'));

// 5+6. Smooth scrolling + scroll reveal existing
cek('smooth scrolling existing + reduced-motion mematikannya',
  css.includes('html{scroll-behavior:smooth')
  && blok.includes('@media(prefers-reduced-motion:reduce)')
  && blok.includes('html{scroll-behavior:auto}'));
cek('scroll reveal v2.01 tetap: observer, gagal = konten tampil',
  app.includes('function siapkanAnimasiGulirV201')
  && app.includes('IntersectionObserver')
  && css.includes('#appView .gulir-siap')
  && css.includes('@media print{\n  #appView .gulir-siap{opacity:1!important'));

// Batasan keras
cek('cetak tanpa efek v2.64',
  blok.includes('@media print{')
  && blok.includes('.tombol-ke-atas-v264{display:none!important}')
  && blok.includes('#appView .dash-hero .stat::before{display:none!important}'));
cek('reduced-motion mematikan gerak tombol/spotlight/hover',
  blok.includes('.tombol-ke-atas-v264{transition:none;transform:none}')
  && blok.includes('#appView .dash-hero .stat::before{transition:none}'));
cek('tanpa magnetic/tilt/custom cursor di blok v2.64',
  !/magnetic|tilt|cursor\s*:\s*(none|url)/i.test(blok.replace(/Magnetic button, tilt card, custom cursor[^\n]*/, ''))
  && !/magnetic|customCursor/i.test(js));
cek('login tidak disentuh blok v2.64 (tanpa .auth-v8/#loginView)',
  !blok.includes('.auth-v8') && !blok.includes('#loginView')
  && !js.includes('loginView') && !js.includes('loadingOverlay'));
cek('paten v2.63 field login diam tetap',
  css.includes('.auth-v8.masuk-diklik-v263 .field input')
  && app.includes("classList.add('masuk-diklik-v263')"));
cek('loading hanya sesudah login eksplisit tetap',
  app.includes('start(true); // v2.08 overlay hanya sesudah login eksplisit'));
console.log(`\nHasil v2.64: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
