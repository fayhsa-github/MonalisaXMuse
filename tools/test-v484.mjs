// v4.84 — efek 9 library animasi native (video Salah Prompt,
// Fayhsa 31 Des 2026 02:09 WIB, urutan rekomendasi): easing
// Bézier + Animate UI, NumberFlow + salin centang, pegas
// section/kipas. Vanilla, tanpa dependensi baru, dnd kit lewat.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus=0,gagal=0;
const cek=(n,ok,i='')=>{ok?lulus++:gagal++;console.log((ok?'✓ ':'✗ ')+n+(ok?'':' '+i));};
const app=readFileSync('public/app.js','utf8');
const css=readFileSync('public/style.css','utf8');
const pkg=readFileSync('package.json','utf8');
try{execFileSync('node',['--check','public/app.js'],{stdio:'pipe'});cek('node --check app.js',true);}catch{cek('node --check app.js',false);}
cek('APP_VERSION v4.84',app.includes("APP_VERSION = 'v4.97'"));
cek('token easing standar + pegas satu sumber',
  css.includes('--ease-standar-v484:cubic-bezier(.22,1,.36,1)')
  && css.includes('--ease-pegas-v484:cubic-bezier(.34,1.56,.64,1)'));
cek('easing dipakai masuk/modal/toast/gulir',
  css.includes('.modal{animation:popIn .32s var(--ease-pegas-v484)')
  && css.includes('.toast{animation:slideInRight .38s var(--ease-pegas-v484)')
  && css.includes('animation-timing-function:var(--ease-standar-v484)'));
cek('Animate UI tombol ditekan + tab halus',
  css.includes('button:active:not(:disabled)') && css.includes('transform:scale(.97)'));
cek('Animate UI checkbox custom centang membal + fokus terlihat',
  css.includes('#appView input[type=checkbox]::before')
  && css.includes('clip-path:polygon(14% 44%')
  && css.includes('input[type=checkbox]:focus-visible'));
cek('NumberFlow odometer per digit + aria + reduced-motion',
  app.includes('nf-digit-v484') && app.includes('nf-kolom-v484')
  && app.includes("setAttribute('aria-label', teks)")
  && app.includes("prefers-reduced-motion: reduce"));
cek('NumberFlow kartu Beranda + Registrasi data-count',
  (app.match(/data-count=/g)||[]).length>=10
  && app.includes('<b data-count="${k.angka}">0</b>'));
cek('salin jadi centang clipboard + cadangan + gagal jujur',
  app.includes('function salinTeksV484') && app.includes('navigator.clipboard.writeText')
  && app.includes("execCommand('copy')") && app.includes('tersalin-v484')
  && app.includes('Gagal menyalin'));
cek('tombol salin nomor di Register Surat Perintah',
  app.includes('${tombolSalinV484(r.nomor)}'));
cek('pegas kipas aksi + kartu statistik hover',
  css.includes('.fan-item-v408{transition:left .34s var(--ease-pegas-v484)')
  && css.includes('#appView .stat.clickable:hover'));
cek('reduced-motion mematikan animasi v4.84',
  css.includes('@media(prefers-reduced-motion:reduce)')
  && css.slice(css.indexOf('v4.84 — efek')).includes('animation:none'));
cek('tanpa dependensi animasi baru (React/Motion/dnd tidak masuk)',
  !/react|motion|dnd|number-flow|animate-ui/i.test(pkg));
cek('kontras gelap checkbox emas centang navy + salin terang',
  css.includes('html[data-tema="gelap"] #appView input[type=checkbox]:checked')
  && css.includes('background:var(--gold,#C9A227)')
  && css.includes('html[data-tema="gelap"] .tombol-salin-v484{color:#F1F5F9'));
console.log(`\n${lulus}/${lulus+gagal} lulus`);
process.exit(gagal?1:0);
