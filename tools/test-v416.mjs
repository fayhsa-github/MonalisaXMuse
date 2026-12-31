// v4.16 — mobile Tugas Saya rapi (screenshot Fayhsa
// 29 Des 2026 10:24 WIB): kartu rata atas, lembar aksi
// bawah HP, label horizontal wrap kata bukan huruf.
import { readFileSync } from 'node:fs';
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
let lulus = 0, gagal = 0;
const cek = (n, ok) => { ok ? lulus++ : gagal++; console.log((ok ? '✓ ' : '✗ ') + n); };

cek('APP_VERSION v4.50', app.includes("APP_VERSION = 'v4.94'"));
cek('HP <=640 lembar aksi bawah, bukan kipas',
  app.includes('if (window.innerWidth <= 640)')
  && app.includes("ov.classList.add('fan-lembar-overlay-v416')")
  && app.includes("menu.className = 'fan-lembar-v416'"));
cek('baris lembar lingkaran + label horizontal',
  app.includes("b.className = 'fan-lembar-item-v416'")
  && app.includes('fan-lembar-label-v416')
  && css.includes('.fan-lembar-item-v416{display:flex;align-items:center;gap:12px;width:100%'));
cek('label wrap kata, bukan huruf vertikal',
  css.includes('.fan-label-v408{overflow-wrap:normal;word-break:normal;hyphens:none}')
  && css.includes('.fan-lembar-label-v416{flex:1;min-width:0')
  && css.includes('overflow-wrap:normal;word-break:normal;hyphens:none}'));
cek('lembar dalam viewport 360px, bisa digulir, safe-area',
  css.includes('.fan-lembar-v416{position:relative;inset:auto;width:100%;max-height:82dvh;overflow-y:auto')
  && css.includes('env(safe-area-inset-bottom)'));
cek('enam aksi muat: baris 52px, judul + Tutup',
  css.includes('min-height:52px')
  && app.includes('fan-lembar-judul-v416')
  && app.includes('fan-lembar-tutup-v416'));
cek('langkah berikut emas + penanda teks di lembar',
  app.includes('fan-lembar-berikut-v416')
  && css.includes('.fan-lembar-item-v416.emas .fan-lingkaran-v408'));
cek('kartu HP rata atas grid sejajar',
  css.includes('.tugas-tabel tr,.monlit-tabel tr,.tabel-rapi-v407 tr{align-items:start}')
  && css.includes('.tugas-tabel .col-tenggat,.tugas-tabel .col-status{align-self:start}'));
cek('tombol Aksi utuh dalam kartu, tidak terpotong',
  css.includes('.tugas-tabel .col-aksi{box-sizing:border-box;padding-right:2px}')
  && css.includes('.fan-tombol-v408{max-width:100%;white-space:nowrap}'));
cek('gulir dalam lembar tidak menutup, Esc/klik luar menutup',
  app.includes("e.target.closest('.fan-lembar-v416')")
  && app.includes("if (e.target === ov) tutupFanAksiV408(true)"));
cek('desktop tetap kipas geometri lama',
  app.includes('fanGeometriV411(cx, cy0, items.length'));
cek('ikon SVG v4.15 tetap di lembar',
  app.includes('${fanIkonSVGV415(it.ikon)}'));

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
