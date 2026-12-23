// Uji v3.07 — tab menu adaptif konsisten (Fayhsa 23 Des 2026
// 12:15 WIB, pola "The menu that adapts" untuk tab di dalam
// halaman). Satu komponen .tab-adaptif menyapu Profil 360,
// Referensi, Sidang TPP, Anev, Fungsi, modal-tab; HP Profil
// ikon + label aktif saja; klik tab tetap panel saja (v3.06);
// sidebar/login/isi tab tidak berubah. Sandbox, tanpa
// Playwright. Jalankan: node tools/test-v307.mjs
import { readFileSync } from 'node:fs';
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
const hitung = (s, re) => (s.match(re) || []).length;
const blok = css.slice(css.indexOf('v3.07 — tab menu adaptif'));

console.log('== Sintaks + versi + definisi ==');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' }); cek('node --check app.js', true); }
catch { cek('node --check app.js', false); }
cek('APP_VERSION v3.07 satu sumber',
  app.includes("const APP_VERSION = 'v3.11';")
  && hitung(app, /const APP_VERSION =/g) === 1);
cek('definisi v3.07 sesudah v3.06 + aturan hidup',
  arsip.indexOf('## Definisi v3.07') > arsip.indexOf('## Definisi v3.06')
  && agents.includes('Tab menu adaptif konsisten penuh + pastel + ikon'));

console.log('== Semua permukaan bertab tersapu komponen sama ==');
cek('enam wadah tab-adaptif (Profil/Referensi/Sidang/Anev/Fungsi/modal)',
  hitung(app, /tab-adaptif/g) === 6, hitung(app, /tab-adaptif/g));
cek('Profil 360 tujuh tab berikon + label span + aria/title',
  app.includes('p360-tabs tab-adaptif')
  && app.includes('<span class="tab-label p360-tab-label">${l}</span>')
  && app.includes('aria-label="${l}" title="${l}"')
  && app.includes("['ringkasan', 'Ringkasan', 'user']"));
cek('Referensi + Sidang + Anev + Fungsi label span satu gaya',
  app.includes('ref-tabs tab-adaptif')
  && app.includes('<span class="tab-label">Antrean</span>')
  && app.includes('<span class="tab-label">Jadwal &amp; Hasil</span>')
  && app.includes('<span class="tab-label">${l}</span>')
  && app.includes('<span class="tab-label">${esc(f.nama)}</span>')
  && app.includes('<span class="tab-label">${REF_BARU_CFG[key].label}</span>'));
cek('modal-tab satu pintu (Langkah/Asesmen/Litmas/Penjamin/Identitas)',
  app.includes('class="modal-tabs tab-adaptif"')
  && app.includes('<span class="tab-label">${label}</span>')
  && hitung(app, /modalTabsHTML\(/g) - 1 >= 5
  && app.includes('tabLangkahBukti') && app.includes('tabAsRri'));
cek('handler tab asli tidak berubah (panel saja v3.06)',
  app.includes("onclick=\"setProfileTab('${t}')\"")
  && app.includes('onclick="modalTab(this,\'${id}\')"')
  && app.includes('await renderSidang(v, tab, true)')
  && !app.includes('CUR_TAB = tab; renderProfile();'));

console.log('== Gaya adaptif desktop vs HP ==');
cek('blok v3.07 di akhir style.css, sesudah v3.06',
  blok.length > 1500
  && css.indexOf('v3.07 — tab menu adaptif') > css.indexOf('v3.06 — konsistensi UI/UX'));
cek('wadah pill navy-emas gulir snap, scrollbar disembunyikan',
  blok.includes('.tab-adaptif{display:flex')
  && blok.includes('scroll-snap-type:x proximity')
  && blok.includes('.tab-adaptif::-webkit-scrollbar{display:none}')
  && blok.includes('border-radius:14px'));
cek('tab aktif navy aksen emas + hitungan lencana emas',
  blok.includes('.tab-adaptif button.active{color:#fff;background:var(--navy)')
  && blok.includes('box-shadow:inset 0 -3px 0 var(--gold)')
  && blok.includes('.tab-adaptif button.active .tab-count{background:var(--gold)'));
cek('transisi antar tab halus + reduced-motion mati',
  blok.includes('transition:background .22s ease,color .22s ease')
  && blok.includes('.p360-tab-label{display:inline-block')
  && blok.includes('transition:max-width .25s ease,opacity .2s ease')
  && blok.includes('@media(prefers-reduced-motion:reduce)'));
cek('HP Profil ikon + label/hitungan aktif saja, tombol 46px',
  blok.includes('@media(max-width:640px)')
  && blok.includes('.p360-tabs.tab-adaptif button:not(.active) .p360-tab-label{max-width:0;opacity:0}')
  && blok.includes('.p360-tabs.tab-adaptif button:not(.active) .p360-tab-hitung')
  && blok.includes('.tab-adaptif button{min-height:46px'));
cek('HP modal/referensi gulir snap tidak tumpang tindih',
  blok.includes('.modal-tabs.tab-adaptif button{flex:none}')
  && blok.includes('.tabs.ref-tabs.tab-adaptif{flex-wrap:nowrap;overflow-x:auto}'));
cek('HP wizard label langkah aktif saja',
  blok.includes('.wizard-steps .wz-step:not(.current) .wz-label{display:none}'));
cek('gelap/terang + cetak tanpa wadah tab',
  blok.includes('html[data-tema="gelap"] .tab-adaptif button.active{background:#1E4A75')
  && blok.includes('@media print')
  && blok.includes('.tab-adaptif{display:none!important}'));
cek('login + sidebar tidak disentuh blok v3.07',
  !blok.includes('.auth-v8') && !blok.includes('.sidebar')
  && !blok.includes('Sapphire') && !blok.includes('Rubellite'));
cek('jarak field v3.06 tetap (token utuh)',
  css.includes('--jarak-field:14px')
  && css.includes('.tab-panel-masuk{animation:fadeIn .18s'));

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
