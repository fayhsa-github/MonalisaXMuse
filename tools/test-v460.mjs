// v4.60 — hapus tampilan filter chip PK Sidang TPP
// (Fayhsa 29 Des 2026 23:00 WIB): dropdown Semua PK + chip nama
// PK peserta/antrean/jadwal dihapus, kolom Nama PK tetap.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama + (ok ? '' : ' ' + info)); };
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' });
  cek('node --check public/app.js', true); } catch { cek('node --check public/app.js', false); }
cek('APP_VERSION v4.60', app.includes("APP_VERSION = 'v4.92'"));
cek('dropdown Semua PK Sidang TPP hilang',
  !app.includes('sdPkFilter') && !app.includes('Filter PK peserta')
  && !app.includes('Filter PK antrean') && !app.includes('opsiPkV455'));
cek('chip nama PK hilang UI + CSS',
  !app.includes('chipPkV455') && !app.includes('pk-chip')
  && !css.includes('.pk-chip'));
cek('state filter PK client hilang',
  !app.includes('SIDANG_DETAIL_PK_FILTER')
  && !app.includes('ANTREAN_PK_FILTER')
  && !app.includes('SIDANG_PK_OPTIONS'));
cek('kolom Nama PK tetap 4 tabel + label HP',
  (app.match(/<th>Nama PK<\/th>/g) || []).length >= 4
  && (app.match(/data-label="Nama PK"/g) || []).length >= 4);
cek('info PK nama+jenjang+jumlah tetap di kolom',
  app.includes('function infoPkHTMLV455')
  && app.includes('function ringkasanPkHTMLV455')
  && app.includes('pk_jabatan_label'));
cek('peserta/antrean tampil semua tanpa saringan PK',
  app.includes('const pesertaTampilV455 = s.items || [];')
  && app.includes('const jadwalTampilV455 = jadwal;')
  && app.includes('const rowsTampilV455 = rows;'));
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
