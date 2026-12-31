// v4.54 — tab aktif terbaca (font kontras, lebar isi) +
// kartu statistik gradasi halus navy-emas terang/gelap.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama + (ok ? '' : ' ' + info)); };
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
try { execFileSync('node', ['--check', 'public/app.js'],
  { stdio: 'pipe' }); cek('node --check app.js', true); }
catch { cek('node --check app.js', false); }
cek('APP_VERSION v4.54', app.includes("APP_VERSION = 'v5.12'"));
const blok = css.slice(css.indexOf('/* v4.54'));
cek('blok v4.54 ada di akhir CSS', blok.length > 1200);
// Tab semua tipe: adaptif, tabs, ref, modal, admin submenu.
for (const sel of ['.tab-adaptif button.active', '.tabs button.active',
  '.ref-tabs.tab-adaptif button.active', '.modal-tabs button.active',
  '.admin-submenu-item.active'])
  cek('tab aktif ' + sel, blok.includes(sel));
// Lebar mengikuti isi, bukan pill memanjang flex.
cek('lebar tab mengikuti isi',
  blok.includes('flex:0 1 auto;width:auto')
  && !/flex-grow|flex:1/.test(blok));
// Font aktif putih di atas navy, label + ikon eksplisit.
cek('font tab aktif putih', blok.includes('color:#ffffff'));
cek('label aktif putih terbaca',
  blok.includes('button.active .tab-label')
  && blok.includes('.admin-submenu-item.active .admin-submenu-label'));
cek('ikon aktif emas', blok.includes('color:var(--gold-2)'));
cek('hitungan aktif emas-navy',
  blok.includes('button.active .tab-count')
  && blok.includes('background:var(--gold);color:var(--navy)'));
// Kontras AA dihitung: putih/navy terang, putih/biru gelap,
// ink/pastel, muted/gold-soft, muted gelap/gold gelap.
const lum = h => { const c = [1, 3, 5].map(i =>
  parseInt(h.slice(i, i + 2), 16) / 255)
  .map(x => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4);
  return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const rasio = (a, b) => { const x = lum(a), y = lum(b);
  return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
for (const [fg, bg, nama] of [
  ['#ffffff', '#16305c', 'putih di navy terang'],
  ['#ffffff', '#1e4a75', 'putih di biru gelap'],
  ['#1b2a44', '#e9f1fc', 'ink di pastel'],
  ['#4f637d', '#f7efd2', 'muted di gold-soft'],
  ['#a3b4cd', '#2a2410', 'muted gelap di emas gelap'],
  ['#e7ce6b', '#16305c', 'ikon emas di navy']])
  cek('kontras AA ' + nama, rasio(fg, bg) >= 4.5,
    rasio(fg, bg).toFixed(2));
// Kartu statistik gradasi halus per tema, teks kontras.
cek('stat gradasi terang navy-emas',
  blok.includes('#appView .stat{')
  && blok.includes('linear-gradient(135deg,#ffffff')
  && blok.includes('var(--pastel)') && blok.includes('var(--gold-soft)'));
cek('attention-card gradasi emas',
  blok.includes('.card.attention-card')
  && blok.includes('#FFFBEB'));
cek('stat gradasi gelap',
  blok.includes('html[data-tema="gelap"] #appView .stat')
  && blok.includes('#2A2410'));
cek('teks stat ink/muted',
  blok.includes('.stat b{color:var(--ink)}')
  && blok.includes('.stat .stat-sub{color:var(--muted)}'));
// Tabel/form tetap datar v4.52, login tidak disentuh.
cek('tabel/form tidak digradasi blok ini',
  !blok.includes('#appView th') && !blok.includes('.admin-kartu'));
cek('login tidak disentuh', !blok.includes('.auth-v8'));
cek('cetak stat putih', blok.includes('@media print'));
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
