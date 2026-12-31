// v4.50 — Paket 3 audit UI/UX: sentuh HP seragam >=42px.
// Tombol/tab/aksi/pager/filter/modal/kipas aksi web HP browser
// semua tinggi sentuh minimal 42px; desktop tidak membengkak,
// login + cetak A4 tidak disentuh.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama + (ok ? '' : ' ' + info)); };
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' });
  cek('node --check app.js', true); }
catch { cek('node --check app.js', false); }
cek('APP_VERSION v4.50', app.includes("APP_VERSION = 'v4.90'"));

const blok = css.slice(css.indexOf('/* v4.50 — Paket 3 audit'), css.indexOf('/* v4.52 Paket 4'));
cek('blok v4.50 ada di akhir CSS', blok.length > 800);
cek('hanya layar sempit screen <=860px (desktop utuh)',
  blok.includes('@media screen and (max-width:860px)'));
cek('login .auth-v8 tidak disentuh blok v4.50',
  !/\.auth-v8[^{]*\{/.test(blok.replace(/\/\*[\s\S]*?\*\//g, '')));
cek('tidak ada aturan print di blok v4.50',
  !blok.includes('@media print'));

// Semua kelompok target sentuh >=42px
for (const [nama, pola] of [
  ['tombol umum app/modal/toast', '#appView button,.modal button,#toastRoot button'],
  ['btnlike tautan/label', '#appView a.btnlike,#appView label.btnlike'],
  ['tab + modal-tabs + p360-tabs', '#appView .tabs button,#appView .modal-tabs button'],
  ['side-nav drawer', '#appView .side-nav button'],
  ['pager + select pager', '#appView .pager button,#appView .pager select'],
  ['filter toolbar/ref', '#appView .toolbar button'],
  ['item dropdown ss/dd/saran', '#appView .ss-item,#appView .dd-item'],
  ['kipas aksi tombol', '#appView .fan-tombol-v408{min-height:42px}'],
  ['kipas aksi lingkaran 42x42', '#appView .fan-lingkaran-v408{width:42px;height:42px}'],
  ['lembar aksi menu-aksi', '#appView .menu-aksi-isi-v407 button'],
  ['kaki modal', '.modal .modal-foot button'],
  ['field input/select', '#appView input,#appView select,.modal input,.modal select'],
  ['pilihan asesmen', '#appView .asesmen-opt,.modal .asesmen-opt{min-height:42px}'],
  ['label centang/radio', 'label:has(>input[type=checkbox])'],
  ['kotak centang/radio 22px', 'width:22px;height:22px'],
  ['range', 'input[type=range]'],
  ['tema-toggle 42x42', '#appView .tema-toggle{width:42px;height:42px;min-height:42px}'],
  ['tombol ikon Mona/toast', '.mona-minimize,.mona-kepala-tombol,.mona-teaser-tutup'],
  ['titik wizard area sentuh diperluas', '#appView .wz-dot::after'],
  ['summary lipatan', '#appView summary,.modal summary'],
  ['role button', '#appView [role="button"],.modal [role="button"]{min-height:42px}'],
]) cek('sentuh >=42px: ' + nama, blok.includes(pola));

// Tidak ada min-height di bawah 42 di dalam blok v4.50
const kecil = [...blok.matchAll(/min-height:(\d+)px/g)]
  .map(m => +m[1]).filter(v => v < 42);
cek('tidak ada min-height <42px di blok v4.50', kecil.length === 0,
  JSON.stringify(kecil));

// Desktop dasar tidak diubah paket ini
cek('tombol dasar desktop tetap 40px (tidak membengkak)',
  css.includes('button.primary{background:var(--gold);color:var(--navy);border:0;border-radius:9999px;padding:8px 16px;min-height:40px'));
cek('button.sm desktop tetap 32px',
  css.includes('button.sm{padding:6px 12px;font-size:var(--fs-13);min-height:32px}'));

console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
