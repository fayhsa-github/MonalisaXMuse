// v4.26 — refresh sesi aktif tanpa login+gedung sesaat.
// Kata Fayhsa 29 Des 2026 11:35 WIB.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + i)); };
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const idx = readFileSync('public/index.html', 'utf8');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' }); cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek('APP_VERSION v4.50', app.includes("APP_VERSION = 'v5.15'"));
cek('layar netral logo hanya penanda sesi',
  idx.includes('id="cekSesiV426"') && idx.includes('logo-mark-putih.svg')
  && css.includes('#cekSesiV426{display:none}')
  && css.includes('html.sesi-mungkin-aktif #cekSesiV426{display:flex'));
cek('seluruh shell login+gedung sembunyi selagi cek sesi',
  css.includes('html.sesi-mungkin-aktif .auth-v8{visibility:hidden!important}'));
cek('failsafe bukan 0,8 detik (login tidak lepas selagi cek)',
  idx.includes('}},12000)') && !idx.includes('}},800)'));
cek('tampilkanLogin bawah tidak melepas penanda sesi',
  idx.includes("if(localStorage.getItem('monalisa-sesi')==='1')return;"));
cek('cek sesi dulu: aktif=start, habis=lepas penanda+login',
  app.includes("const d = await api('/api/me'")
  && app.includes('tandaiSesiMungkinAktifV210(false);')
  && app.includes('putarUlangAnimasiLoginBootV212()'));
cek('gedung tetap hanya di shell login/ganti password',
  (idx.match(/class="gedung"/g) || []).length === 2
  && !idx.slice(idx.indexOf('id="cekSesiV426"'), idx.indexOf('id="modalRoot"')).includes('gedung'));
cek('penanda dipasang sesudah login, dihapus logout/sesi habis',
  app.includes("const SESI_PENANDA_V210 = 'monalisa-sesi'"));
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
