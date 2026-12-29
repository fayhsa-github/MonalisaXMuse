// v4.43 — paragraf penjelasan panel Data Anak Belum
// Lengkap dihapus (Fayhsa 29 Des 2026 20:22 WIB).
// Judul + pencarian/paginasi/tabel v4.42 tetap;
// aturan kelengkapan/gerbang tidak berubah.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama + (ok ? '' : ' ' + info)); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' });
  cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek('APP_VERSION v4.50', app.includes("APP_VERSION = 'v4.52'"));
// Paragraf penjelasan panel hilang seluruhnya.
for (const frag of [
  'Fokus registrasi <b>2027 ke depan</b>',
  'data sebelum 2027 tidak masuk daftar ini',
  'meminta data ke pemohon, bukan ke PK',
  'anev Layak + pendaftaran Sidang TPP registrasi 2027+ menunggu lengkap',
]) cek('teks panel hilang: ' + frag.slice(0, 32), !app.includes(frag));
// Panel tetap: judul + pencarian + paginasi + tabel,
// paling bawah sesudah daftar registrasi.
const panel = app.slice(app.indexOf('async function loadAnakBelumLengkapV395'));
cek('judul panel + total tetap',
  panel.includes('Data Anak Belum Lengkap (${REG_ANAK.totalSemua})'));
cek('pencarian + reset tetap',
  panel.includes('Cari nama / no register / pemohon / layanan')
  && panel.includes('Reset pencarian'));
cek('paginasi tetap', panel.includes('anak-pager-v442')
  && panel.includes('Menampilkan ${dari}–${sampai} dari ${REG_ANAK.total}'));
cek('tabel + aksi Ubah Data tetap',
  panel.includes('anak-table-v442') && panel.includes('<th>Data Kurang</th>')
  && panel.includes('Ubah Data'));
cek('panel sesudah regList',
  app.indexOf('id="regList"') < app.indexOf('id="regAnakBelumLengkap"'));
// Aturan di baliknya tidak berubah: label/badge/notice
// Ubah Data + gerbang server tetap ada.
cek('label + badge belum lengkap tetap',
  app.includes('LABEL_DATA_ANAK_BELUM_LENGKAP_V395')
  && app.includes('dataAnakBelumLengkapBadgeHTML'));
cek('notice Ubah Data tetap (bukan teks panel)',
  app.includes('Registrasi sebelum 2027 tidak difokuskan'));
cek('gerbang server tetap',
  server.includes('gerbangDataAnakBelumLengkapV395'));
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
