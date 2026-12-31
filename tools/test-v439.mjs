// v4.39 — filter + paginasi menu Registrasi.
// Kata Fayhsa 29 Des 2026 18:59 WIB.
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
for (const f of ['public/app.js', 'server.js', 'lib/registrasi-filter-v439.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); } catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.50', app.includes("APP_VERSION = 'v4.97'"));
const rows = [
  { id: 1, tahap: 'LAYANAN', klien_nama: 'Contoh Satu', klien_kategori: 'Dewasa',
    pk_id: 7, pk_nama: 'PK Contoh', tgl_diterima: '2026-01-05',
    jenis_masuk: 'PERMINTAAN_LITMAS', penjamin_status: 'ADA',
    layanan_jenis: 'Litmas' },
  { id: 2, tahap: 'SELESAI', klien_nama: 'Contoh Dua', klien_kategori: 'Anak',
    pk_id: null, pk_nama: null, tgl_diterima: '2025-12-01',
    jenis_masuk: 'SK_PB', penjamin_status: 'BELUM',
    layanan_jenis: 'Pembimbingan' },
  { id: 3, tahap: 'DITOLAK', klien_nama: 'Contoh Tiga', klien_kategori: 'Dewasa',
    pk_id: 7, pk_nama: 'PK Contoh', tgl_diterima: '2026-02-01',
    jenis_masuk: 'PELIMPAHAN', penjamin_status: 'DILEWATI',
    layanan_jenis: 'Litmas' },
];
cek('status turunan tahap', lib.statusRegistrasiV439(rows[0]) === 'BERJALAN'
  && lib.statusRegistrasiV439(rows[1]) === 'SELESAI'
  && lib.statusRegistrasiV439({ tahap: 'DIBATALKAN' }) === 'DIBATALKAN');
cek('tahun dari tanggal diterima', lib.tahunRegistrasiV439(rows[0]) === '2026');
cek('filter pencarian + kategori + status + tahap',
  lib.saringRegistrasiV439(rows, { q: 'satu', kategori: 'Dewasa',
    status: 'BERJALAN', tahap: 'LAYANAN' }).length === 1);
cek('filter PK + tahun', lib.saringRegistrasiV439(rows,
  { pk: '7', tahun: '2026' }).length === 2
  && lib.saringRegistrasiV439(rows, { pk: 'TANPA' }).length === 1);
cek('opsi PK/tahun/layanan + hitungan',
  (() => { const m = lib.opsiFilterRegistrasiV439(rows);
    return m.pk.length === 1 && m.tahun.join(',') === '2026,2025'
      && m.aktif === 1 && m.counts.SELESAI === 1; })());
const banyak = Array.from({ length: 45 }, (_, i) => ({ id: i + 1 }));
const hal2 = lib.paginasiRegistrasiV439(banyak, 2, 20);
cek('paginasi halaman + jumlah per halaman',
  hal2.rows.length === 20 && hal2.rows[0].id === 21
  && hal2.totalPages === 3 && hal2.offset === 20);
cek('paginasi halaman lewat batas dijepit',
  lib.paginasiRegistrasiV439(banyak, 99, 10).page === 5);
cek('server filter + meta + paginasi',
  server.includes("require('./lib/registrasi-filter-v439')")
  && server.includes('saringRegistrasiV439(dasar')
  && server.includes('paginasiRegistrasiV439(')
  && server.includes('meta }'));
cek('server PK episode/klien tampil', server.includes('AS pk_id')
  && server.includes('AS pk_nama'));
cek('UI filter lengkap tampil',
  ['Filter kategori','Filter status','Filter tahap','Filter PK',
   'Filter tahun','Reset filter'].every(x => app.includes(x)));
cek('UI paginasi sebelumnya/berikutnya/per halaman',
  app.includes('reg-pager-v439') && app.includes('Per halaman')
  && app.includes('← Sebelumnya') && app.includes('Berikutnya →')
  && app.includes('Menampilkan ${dari}–${sampai} dari ${REG_TOTAL}'));
cek('filter berubah kembali halaman 1',
  app.includes('REGF[kunci] = nilai; REGF.page = 1'));
cek('HP gaya desktop responsif',
  css.includes('.reg-filter-v439') && css.includes('.reg-pager-v439')
  && app.includes('reg-table reg-table-v444 tabel-rapi-v407'));
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
