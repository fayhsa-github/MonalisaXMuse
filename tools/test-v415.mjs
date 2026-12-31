// v4.15 — ikon kipas SVG kontras + Klien Bimbingan
// kipas ke kanan (screenshot Fayhsa 29 Des 2026 10:21 WIB).
import { readFileSync } from 'node:fs';
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
let lulus = 0, gagal = 0;
const cek = (n, ok) => { ok ? lulus++ : gagal++; console.log((ok ? '✓ ' : '✗ ') + n); };

cek('APP_VERSION v4.50', app.includes("APP_VERSION = 'v5.05'"));
cek('ikon kipas SVG currentColor, bukan emoji mentah',
  app.includes('function fanIkonSVGV415')
  && app.includes('stroke="currentColor"')
  && app.includes('${fanIkonSVGV415(it.ikon)}')
  && !app.includes(">${it.ikon || '•'}</span>"));
cek('semua ikon aksi terpetakan SVG',
  ['📎', 'ⓘ', '⚖', '✉', '👁', '🗓', '📋', '✓']
    .every(i => app.includes(`'${i}':`)));
cek('ikon jelas 21px, lingkaran border emas',
  css.includes('.fan-ikon-v415{width:21px;height:21px')
  && css.includes('border:2px solid var(--gold-2,#e7ce6b)'));

// Kontras WCAG: putih di navy-3, gelap di emas.
const lum = hex => {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const rasio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05)
  / (Math.min(lum(a), lum(b)) + 0.05);
cek('kontras ikon putih di navy >= 7', rasio('#ffffff', '#16365e') >= 7);
cek('kontras ikon gelap di emas >= 4.5', rasio('#231a00', '#c9a227') >= 4.5);
cek('kontras ikon putih di nonaktif >= 4.5', rasio('#ffffff', '#64748b') >= 4.5);

cek('Klien Bimbingan Aksi kolom pertama, arah kanan',
  app.includes('bimbingan-tabel-v415')
  && app.indexOf('col-aksi-bimbingan-v415">Aksi</th>')
    < app.indexOf('<th>Klien</th>', app.indexOf('bimbingan-tabel-v415'))
  && app.includes("'Aksi klien bimbingan ' + (k.nama || ''), 'kanan'"));
cek('label kanan lingkaran (row-reverse, teks kiri)',
  css.includes('.fan-item-v408.kanan-v415{flex-direction:row-reverse')
  && css.includes('.fan-item-v408.kanan-v415 .fan-label-v408{text-align:left}'));
cek('HP Bimbingan Aksi kiri bawah kartu',
  css.includes('.bimbingan-tabel-v415 td.col-aksi-bimbingan-v415{grid-column:1/-1;order:99;text-align:left')
  && css.includes('.bimbingan-tabel-v415 .fan-aksi-v408{display:flex;justify-content:flex-start'));

// Geometri nyata dari app.js.
const mulai = app.indexOf('function fanGeometriV411');
const akhir = app.indexOf('function toggleFanAksiV408');
const fanGeometriV411 = eval('(' + app.slice(mulai, akhir).trim() + ')');

// Desktop Bimbingan: tombol Aksi kiri cx~100, 2 aksi.
const g = fanGeometriV411(100, 300, 2, 1280, 800, 'kanan');
cek('desktop kanan: titik menyebar ke kanan tombol',
  g.kanan && g.points.every(p => p.x > 100));
cek('desktop kanan: item dalam viewport, label utuh',
  g.points.every(p => p.x - 20 >= 8
    && p.x - 20 + g.lebarItem <= 1272));
// HP Bimbingan: tombol kiri bawah cx~70, 2 aksi.
const gh = fanGeometriV411(70, 560, 2, 360, 740, 'kanan');
cek('HP kanan: titik ke kanan, dalam layar 360',
  gh.hp && gh.points.every(p => p.x > 70)
  && gh.points.every(p => p.x - 19 >= 8
    && p.x - 19 + gh.lebarItem <= 352));
// Tugas Saya tetap kipas ke kiri.
const gk = fanGeometriV411(1180, 300, 5, 1280, 800, 'kiri');
cek('Tugas Saya tetap kipas ke kiri',
  !gk.kanan && gk.points.every(p => p.x < 1180)
  && gk.points.every(p => p.x + gk.lingkaran / 2 - gk.lebarItem >= 8));
const gkh = fanGeometriV411(300, 470, 5, 360, 740);
cek('HP Tugas Saya tetap kiri-atas dalam layar',
  gkh.points.every(p => p.x + gkh.lingkaran / 2 - gkh.lebarItem >= 8
    && p.x + gkh.lingkaran / 2 <= 352));

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
