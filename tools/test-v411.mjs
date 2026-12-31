// v4.11 — kipas HP di dalam layar (screenshot Fayhsa
// 29 Des 2026 09:42 WIB): tombol Aksi rata kanan bawah
// kartu, kipas kiri-atas label utuh, kartu melebar penuh.
import { readFileSync } from 'node:fs';
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
let lulus = 0, gagal = 0;
const cek = (n, ok) => { ok ? lulus++ : gagal++; console.log((ok ? '✓ ' : '✗ ') + n); };

// Ambil fungsi geometri murni dari app.js lalu uji nyata.
const mulai = app.indexOf('function fanGeometriV411');
const akhir = app.indexOf('function toggleFanAksiV408');
const fanGeometriV411 = eval('(' + app.slice(mulai, akhir).trim() + ')');

cek('APP_VERSION v4.50', app.includes("APP_VERSION = 'v4.90'"));
cek('tombol Aksi HP rata kanan bawah kartu',
  css.includes('.tugas-tabel .col-aksi,.tabel-rapi-v407 td:has(.fan-aksi-v408){grid-column:1/-1;text-align:right}')
  && css.includes('.fan-aksi-v408{display:flex;justify-content:flex-end;width:100%}'));
cek('kartu melebar penuh, Tenggat/Status seimbang',
  css.includes('grid-template-columns:minmax(0,1fr) minmax(0,1fr)')
  && css.includes('.tugas-tabel .col-tenggat,.tugas-tabel .col-status{min-width:0;width:auto}'));
cek('label kipas HP maks 118px utuh wrap',
  css.includes('.fan-label-v408{max-width:118px}'));

// HP 360px: tombol rata kanan (cx ~300), 5 aksi.
const g = fanGeometriV411(300, 470, 5, 360, 740);
const tepiKiri = g.points.map(p => p.x + g.lingkaran / 2 - g.lebarItem);
const tepiKanan = g.points.map(p => p.x + g.lingkaran / 2);
cek('HP 360: mode HP, 5 titik', g.hp && g.points.length === 5);
cek('HP 360: label tidak keluar kiri (>=8px)',
  tepiKiri.every(v => v >= 8));
cek('HP 360: lingkaran tidak keluar kanan (<=352px)',
  tepiKanan.every(v => v <= 352));
cek('HP 360: kipas membuka kiri-atas (titik atas & kiri tombol)',
  Math.min(...g.points.map(p => p.y)) < 470 - 60
  && Math.min(...g.points.map(p => p.x)) < 300 - 60);
cek('HP 360: titik dalam viewport vertikal',
  g.points.every(p => p.y >= 30 && p.y <= 710));

// Ruang kiri kurang (tombol di kiri): busur atas, tetap dalam layar.
const g2 = fanGeometriV411(80, 470, 5, 360, 740);
cek('HP ruang kiri kurang: busur atas tetap dalam layar',
  g2.points.every(p => p.x + g2.lingkaran / 2 - g2.lebarItem >= 8
    && p.x + g2.lingkaran / 2 <= 352)
  && Math.min(...g2.points.map(p => p.y)) < 470 - 60);

// Desktop tetap kipas ke kiri kolom kanan.
const g3 = fanGeometriV411(1180, 300, 5, 1280, 800);
cek('desktop: kipas ke kiri, label dalam layar',
  !g3.hp && g3.points.every(p => p.x < 1180)
  && g3.points.every(p => p.x + g3.lingkaran / 2 - g3.lebarItem >= 8));

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
