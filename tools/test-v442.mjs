// v4.42 — kartu Registrasi + Data Anak paginasi/tabel bawah.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const lib = require('../lib/registrasi-filter-v439.js');
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama + (ok ? '' : ' ' + info)); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); } catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.50', app.includes("APP_VERSION = 'v4.50'"));
// Kartu: VERIFIKASI lama masuk Diterima, total/aktif konsisten.
const rows = [
  { tahap: 'VERIFIKASI_DOKUMEN' }, { tahap: 'DITERIMA' },
  { tahap: 'PENJAMIN' }, { tahap: 'SELESAI' }, { tahap: 'SELESAI' },
  { tahap: 'DIBATALKAN' },
];
const meta = lib.opsiFilterRegistrasiV439(rows);
cek('kartu Diterima menghitung verifikasi lama', meta.counts.DITERIMA === 2);
cek('aktif = tahap berjalan saja', meta.aktif === 3);
cek('selesai/dibatalkan/total konsisten',
  meta.counts.SELESAI === 2 && meta.counts.DIBATALKAN === 1 && meta.total === 6);
cek('angka kartu tampil asli bukan placeholder 0',
  app.includes("toLocaleString('id-ID')}</b>") && !app.includes('data-count="${counts[t] || 0}">0</b>'));
cek('keterangan kartu menyebut yang dihitung + cakupan',
  app.includes('isi registrasi dalam cakupan Anda') && app.includes('tidak masuk hitungan'));
// Panel anak paling bawah sesudah daftar registrasi.
cek('panel anak sesudah regList',
  app.indexOf('id="regList"') < app.indexOf('id="regAnakBelumLengkap"')
  && app.indexOf('id="regAnakBelumLengkap"') > app.indexOf('Filter Registrasi'));
// Paginasi + pencarian server-side.
cek('server anak q/page/limit + total_semua',
  server.includes('qAnak') && server.includes('total_semua: daftar.length')
  && server.includes('paginasiRegistrasiV439(\n    tersaring'));
const hal = lib.paginasiRegistrasiV439(
  Array.from({ length: 200 }, (_, i) => ({ id: i + 1 })), 2, 20);
cek('200 data halaman 2 isi 20 dari 10 halaman',
  hal.rows.length === 20 && hal.rows[0].id === 21 && hal.totalPages === 10);
cek('UI pencarian + pager anak',
  app.includes('REG_ANAK') && app.includes('Cari nama / no register / pemohon / layanan')
  && app.includes('anak-pager-v442') && app.includes('Reset pencarian'));
cek('tabel anak kepala + badge kurang + aksi',
  app.includes('anak-table-v442') && app.includes('<th>Data Kurang</th>')
  && app.includes('anak-kurang-v442') && app.includes('Ubah Data'));
cek('CSS HP kartu anak + tema token',
  css.includes('table.anak-table-v442 td[data-label="Aksi"]')
  && css.includes('var(--surface-2)'));
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
