// v5.26 — Tooltip peta balloon tips mencuat dari area yang
// ditunjuk, info di kanan/kiri (Fayhsa 31 Des 2026 16:21 WIB).
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + String(i).slice(0, 400))); };
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' });
  cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek('APP_VERSION v5.28', app.includes("APP_VERSION = 'v5.30'"));
// Simulasi letak balloon: ekstrak konstanta + fungsi murni.
const awal = app.indexOf('const PETA_TT_FRAME_V266');
const akhir = app.indexOf('function petaTooltipStateV266');
const letak = new Function(app.slice(awal, akhir) + '; return petaTooltipLetakV526;')();
const ukuran = { x: 900, y: 420 }, kotak = { lebar: 146, tinggi: 110 };
// Titik paruh kiri -> info mencuat di KANAN titik, ekor sejajar titik.
let r = letak({ x: 300, y: 200 }, ukuran, kotak);
cek('titik kiri: info di kanan titik (celah 22, bukan pinggir frame)',
  r.diKanan === true && r.kiri === 322 && r.ujungX === 322 && r.ujungY === 200 && r.ekorY === 55, JSON.stringify(r));
// Titik paruh kanan -> info di KIRI titik.
r = letak({ x: 650, y: 200 }, ukuran, kotak);
cek('titik kanan: info di kiri titik, ujung di tepi kanan kotak',
  r.diKanan === false && r.kiri === 650 - 22 - 146 && r.ujungX === r.kiri + 146 && r.ujungY === 200, JSON.stringify(r));
// Sisi pilihan tidak muat -> berbalik ke sisi yang muat.
r = letak({ x: 430, y: 200 }, { x: 560, y: 420 }, kotak); // paruh kanan, kiri muat? 430-168=262>=10 ya kiri
cek('sisi pilihan tetap bila muat', r.diKanan === false, JSON.stringify(r));
r = letak({ x: 200, y: 200 }, { x: 380, y: 420 }, kotak); // paruh kanan(>190) kiri: 200-168=32 muat
cek('frame sempit sisi muat dipakai', r.diKanan === false && r.kiri === 32, JSON.stringify(r));
r = letak({ x: 150, y: 200 }, { x: 320, y: 420 }, kotak); // paruh kiri, kanan 150+168=318>310 tidak muat; kiri 150-168<0 tidak muat -> sisi terluas kanan, dijaga frame
cek('dua sisi tidak muat: sisi terluas + kotak di dalam frame',
  r.diKanan === true && r.kiri === 320 - 10 - 146, JSON.stringify(r));
// Vertikal dijaga frame, ekor tetap menunjuk titik sejauh bisa.
r = letak({ x: 300, y: 20 }, ukuran, kotak);
cek('titik dekat atas: kotak dijaga frame, ekor di batas atas kotak',
  r.atas === 10 && r.ekorY === 14 && r.ujungY === 24, JSON.stringify(r));
r = letak({ x: 300, y: 410 }, ukuran, kotak);
cek('titik dekat bawah: kotak dijaga frame, ekor di batas bawah kotak',
  r.atas === 420 - 10 - 110 && r.ekorY === 96, JSON.stringify(r));
// Posisi memakai letak balloon + variabel ekor, bukan pinggir frame lama.
const posisi = app.slice(app.indexOf('function petaTooltipPosisiV266'),
  app.indexOf('function petaTooltipJadwalPosisiV266'));
cek('posisi dari petaTooltipLetakV526 + --peta-tt-ekor-y-v526',
  posisi.includes('petaTooltipLetakV526(kepala, ukuran, { lebar, tinggi })')
  && posisi.includes("setProperty('--peta-tt-ekor-y-v526'")
  && !posisi.includes('w - tepi - lebar) : tepi'));
// Ekor balloon di sisi menghadap area, sejajar titik.
cek('ekor balloon sisi-kanan di kiri kotak menunjuk area',
  css.includes('.peta-tt-frame-v266.sisi-kanan::before{left:-8px')
  && css.includes('top:var(--peta-tt-ekor-y-v526,50%)'));
cek('ekor balloon sisi-kiri di kanan kotak menunjuk area',
  css.includes('.peta-tt-frame-v266.sisi-kiri::before{right:-8px'));
// Bouncing keluar dari ekor: origin di ekor, scale kecil -> overshoot -> menetap.
cek('bouncing keluar kanan: origin ekor kiri, scale .3 -> 1.07 -> 1',
  css.includes('.peta-tt-frame-v266.masuk.sisi-kanan{transform-origin:0 var(--peta-tt-ekor-y-v526,50%)')
  && css.includes('@keyframes peta-tt-balloon-keluar-kanan-v526{0%{opacity:0;transform:translateX(-16px) scale(.3)}55%{opacity:1;transform:translateX(3px) scale(1.07)}'));
cek('bouncing keluar kiri: origin ekor kanan, arah berlawanan',
  css.includes('.peta-tt-frame-v266.masuk.sisi-kiri{transform-origin:100% var(--peta-tt-ekor-y-v526,50%)')
  && css.includes('@keyframes peta-tt-balloon-keluar-kiri-v526{0%{opacity:0;transform:translateX(16px) scale(.3)}55%{opacity:1;transform:translateX(-3px) scale(1.07)}'));
cek('sesudah menetap mengambang pelan + reduced-motion tanpa bouncing',
  css.includes('peta-tt-frame-balon-v266 3.4s ease-in-out .62s infinite alternate')
  && css.includes('.peta-tt-frame-v266.masuk.sisi-kanan,.peta-tt-frame-v266.masuk.sisi-kiri{animation:none}'));
// Lightning v5.25 + sorotan wilayah tetap menyambung titik -> ekor.
cek('garis lightning redup v5.25 tetap', css.includes('.peta-tt-garis-lightning-v525')
  && app.includes('petaGarisKurvaV267(kepala, { x: ujungX, y: ujungY }, diKanan)'));
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
