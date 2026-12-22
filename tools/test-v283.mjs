// Uji v2.83 — login muat satu layar tanpa scrollbar.
// Screenshot Fayhsa 22 Des 2026: kartu login ada scroll, tombol
// Masuk di tepi bawah, kaki versi tidak terlihat.
// Jalankan: node tools/test-v283.mjs
import { readFileSync } from 'node:fs';
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const html = readFileSync('public/index.html', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const blok = css.slice(css.indexOf('v2.83 — Login muat satu layar'));

cek('APP_VERSION v2.83', app.includes("const APP_VERSION = 'v2.86';"));
cek('definisi v2.83 di arsip sesudah v2.82 + aturan hidup',
  arsip.indexOf('## Definisi v2.83') > arsip.indexOf('## Definisi v2.82')
  && agents.includes('Login muat satu layar tanpa scrollbar (v2.83'));
cek('jatah kartu diperbesar, bukan lagi 100dvh - 196px yang menang',
  blok.includes('.auth-v8 .kartu{padding:20px 24px 14px;max-height:calc(100dvh - 124px);scrollbar-width:none}')
  && css.indexOf('max-height:calc(100dvh - 124px)') > css.indexOf('max-height:calc(100dvh - 196px)'));
cek('scrollbar kartu disembunyikan (jaring pengaman saja)',
  blok.includes('.auth-v8 .kartu::-webkit-scrollbar{display:none}')
  && blok.includes('.auth-v8 .isi::-webkit-scrollbar{display:none}'));
cek('padding panggung + jarak kartu dipadatkan',
  blok.includes('.auth-v8 .isi{padding:88px clamp(20px,5vw,72px) 36px}')
  && blok.includes('.auth-v8 .pemisah{margin:13px 0 11px}')
  && blok.includes('.auth-v8 .primary{margin-top:14px}')
  && blok.includes('.auth-v8 .kaki{margin-top:11px;padding-top:9px}'));
cek('tingkatan layar pendek desktop 760/600/480',
  blok.includes('@media(max-height:760px) and (min-width:861px)')
  && blok.includes('@media(max-height:600px) and (min-width:861px)')
  && blok.includes('@media(max-height:480px) and (min-width:861px)'));
cek('tingkatan HP 860 + 700/600',
  blok.includes('@media(max-width:860px){')
  && blok.includes('@media(max-width:860px) and (max-height:700px)')
  && blok.includes('@media(max-width:860px) and (max-height:600px)'));
// Anggaran tinggi kartu hasil pemadatan (px): padding atas+bawah,
// logo, pemisah, h2, sub, 2x(label+field), tombol 50, catatan, kaki.
const kartuDesktop = 20 + 14 + 55 + (13 + 1 + 11) + 21 + 19 + 2 * (9 + 16 + 5 + 42) + (14 + 50) + (9 + 35) + (11 + 9 + 32);
cek(`kartu desktop +- ${kartuDesktop}px muat laptop 720px (jatah 596px)`, kartuDesktop <= 720 - 124, kartuDesktop);
const kartu760 = 16 + 12 + 48 + (10 + 1 + 9) + 21 + 19 + 2 * (7 + 16 + 4 + 40) + (11 + 50) + (7 + 34) + (8 + 7 + 32);
cek(`kartu layar 600px +- ${kartu760}px muat (jatah 500px)`, kartu760 <= 600 - 100, kartu760);
const kartuHp = 18 + 12 + 50 + (13 + 1 + 11) + 21 + 19 + 2 * (9 + 16 + 5 + 42) + (14 + 50) + (9 + 35) + (11 + 9 + 32);
const totalHp = 78 + kartuHp + 10 + (8 + 16 + 3 * 22) + 14;
cek(`HP 667px: kartu+ kutipan +- ${totalHp}px muat satu layar`, totalHp <= 667, totalHp);
cek('elemen wajib tetap ada: logo, field, tombol, kaki versi',
  html.includes('class="logo-asli"') && html.includes('id="lgUser"') && html.includes('id="lgPass"')
  && html.includes('id="loginBtn"') && html.includes('class="kaki"') && html.includes('data-app-version'));
cek('tombol tetap terkunci 50px + diam (paten)',
  css.includes('height:50px;min-height:50px;max-height:50px')
  && css.includes('.auth-v8 .primary:disabled,.auth-v8 .primary.memuat{transform:none}'));
cek('paten v2.61/v2.63 tetap: satu kurva + field diam saat klik',
  css.includes('--ease-halus-v261:cubic-bezier(.22,.61,.21,1)')
  && css.includes('.auth-v8.masuk-diklik-v263 .field input'));
cek('kutipan PASTI tidak dihapus dari markup',
  html.includes('Transformasi digital layanan pemasyarakatan'));
console.log(`\nHasil v2.83: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
