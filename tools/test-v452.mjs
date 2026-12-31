// v4.52 — Paket 4 audit UI/UX: permukaan kerja datar,
// kicker sentence case. Login/Beranda/success/A4 utuh.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama + (ok ? '' : ' ' + info)); };
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
try { execFileSync('node', ['--check', 'public/app.js'],
  { stdio: 'pipe' }); cek('node --check app.js', true);
} catch { cek('node --check app.js', false); }
cek('APP_VERSION v4.52', app.includes("APP_VERSION = 'v5.01'"));
const blok = css.slice(css.indexOf('/* v4.52 Paket 4'), css.indexOf('/* v4.54'));
cek('blok v4.52 ada di akhir CSS', blok.length > 600);
cek('tanpa gradasi di blok v4.52', !blok.includes('gradient'));
cek('tanpa glow bayangan besar di blok',
  !/box-shadow:(?!none|inset 0 -3px)/.test(blok));
cek('kepala tabel pastel solid sentence case',
  blok.includes('#appView th') && blok.includes('var(--pastel)'));
cek('kartu Admin/form datar hairline',
  blok.includes('.admin-kartu') && blok.includes('.modal .card'));
cek('tab aktif navy solid', blok.includes('background:var(--navy)'));
cek('backdrop modal tanpa blur',
  blok.includes('.modal-backdrop{backdrop-filter:none'));
cek('kicker section/Admin/Profil sentence case',
  blok.includes('.section-label') && blok.includes('.admin-grup-label')
  && blok.includes('.p360-eyebrow')
  && blok.includes('text-transform:none'));
cek('label kartu HP sentence case',
  blok.includes('td::before'));
cek('login tidak disentuh blok', !blok.includes('.auth-v8'));
cek('Beranda stat tidak disentuh blok', !blok.includes('.stat'));
cek('success tidak disentuh blok', !blok.includes('sukses-'));
cek('print A4 tidak disentuh blok', !blok.includes('@media print'));
cek('identitas navy-emas tetap',
  blok.includes('var(--navy)') && blok.includes('var(--gold'));
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
