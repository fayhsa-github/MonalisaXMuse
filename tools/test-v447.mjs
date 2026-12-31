// v4.47 — logo form login tema terang jadi navy
// (Fayhsa 29 Des 2026 20:57 WIB). Tema gelap tetap.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama + (ok ? '' : ' ' + info)); };
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const html = readFileSync('public/index.html', 'utf8');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' });
  cek('node --check app.js', true); }
catch { cek('node --check app.js', false); }
cek('APP_VERSION v4.50', app.includes("APP_VERSION = 'v5.16'"));

const aturan = css.match(/html\[data-tema="terang"\] \.auth-v8 \.kartu \.logo-asli\{([^}]*)\}/);
cek('aturan logo login tema terang ada', !!aturan);
cek('filter mewarnai navy (brightness 0 + hue navy)',
  !!aturan && /brightness\(0\)/.test(aturan[1])
  && /hue-rotate\(19\ddeg\)/.test(aturan[1]), aturan?.[1]);
cek('bayangan logo ikut navy',
  !!aturan && aturan[1].includes('drop-shadow(0 6px 12px rgba(11,31,58,.28))'));
cek('tidak ada aturan logo login tema gelap baru',
  !/html\[data-tema="gelap"\] \.auth-v8 \.kartu \.logo-asli/.test(css));
cek('logo asli putih tetap dipakai form login',
  (html.match(/class="logo-asli" src="logo-mark-putih\.svg"/g) || []).length === 2);
cek('logo sidebar tidak disentuh aturan v4.47',
  !css.includes('[data-tema="terang"] .brand-logo')
  && html.includes('class="brand-logo"><img src="logo-mark-light.svg"'));
cek('cek sesi tetap logo putih tanpa filter v4.47',
  html.includes('id="cekSesiV426"') && !css.includes('#cekSesiV426 img{filter'));
cek('token navy sumber warna tetap #0B1F3A',
  css.includes('--navy:#0B1F3A'));

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
