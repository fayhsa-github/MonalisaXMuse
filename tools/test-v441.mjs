// v4.41 — data registrasi tidak muncul di tabel filter.
// Kata Fayhsa 29 Des 2026 19:39 WIB.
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
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); } catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.49', app.includes("APP_VERSION = 'v4.49'"));
// Filter bawaan kosong tidak menyaring apa pun.
const rows = [
  { id: 1, tahap: 'DITERIMA', klien_nama: 'Generik Satu', klien_kategori: 'Dewasa', tgl_diterima: '2026-12-20' },
  { id: 2, tahap: 'SELESAI', klien_nama: 'Generik Dua', klien_kategori: 'Anak', tgl_diterima: '2026-12-20' },
];
cek('filter bawaan kosong menampilkan semua scope',
  lib.saringRegistrasiV439(rows, {}).length === 2
  && lib.paginasiRegistrasiV439(rows, 1, 20).rows.length === 2);
// Scope PK episode: klien + kedudukan + alur + tugas.
cek('scope PK episode satu predikat server',
  server.includes('const pkEpisodeSQL')
  && server.includes('kh.pk_id = ?')
  && server.includes('kh441.pk_id=?')
  && server.includes('t441.pk_id=?')
  && server.includes('where += ` AND ${pkEpisodeSQL}`'));
cek('scope kategori seksi + caseload episode sendiri',
  server.includes('OR ${pkEpisodeSQL})`')
  && server.includes('scope_teks: scopeTeksV441'));
cek('keterangan scope tampil di UI filter',
  app.includes('meta.scope_teks') && app.includes('Tabel menampilkan'));
cek('masuk menu filter bawaan, kembali detail dipertahankan',
  app.includes('renderRegistrasi(v, opts)')
  && app.includes('!opts.kembali && !opts.dariHistory')
  && app.includes("status: '', pk: '', tahun: '', penjamin: '', layanan: '', page: 1"));
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
