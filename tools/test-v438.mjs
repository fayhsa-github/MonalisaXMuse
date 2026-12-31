// v4.38 — isian Sidang TPP + laporan bulanan Operator TPP.
// Kata Fayhsa 29 Des 2026 18:53 WIB: 26 isian, otomatis tampil
// deskripsi, sisanya PK isi, laporan bulanan ekspor, keputusan
// sudah diputuskan bisa diubah per usulan konfirmasi Kasi
// kategori, rekomendasi tampil di tabel peserta.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const lib = require('../lib/sidang-tpp-v438.js');
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama + (ok ? '' : ' ' + info)); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
for (const f of ['public/app.js', 'server.js', 'lib/sidang-tpp-v438.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); } catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.50', app.includes("APP_VERSION = 'v5.15'"));
cek('26 field isian TPP', lib.FIELD_ISIAN_TPP_V438.length === 26);
cek('label field persis daftar Fayhsa',
  lib.FIELD_ISIAN_TPP_V438[0][1] === 'No Register Litmas'
  && lib.FIELD_ISIAN_TPP_V438[2][1] === 'Lama Pidana, Denda, & Subsider'
  && lib.FIELD_ISIAN_TPP_V438[25][1] === 'Kriminogenik');
const gabung = lib.gabungIsianTppV438(
  { nama_klien: 'Otomatis', rekomendasi: 'Awal' },
  { nama_klien: 'Manual', rekomendasi: 'PK', pekerjaan_klien: 'Petani' });
cek('otomatis menang deskripsi, PK menang rekomendasi + kosong',
  gabung.nama_klien === 'Otomatis' && gabung.rekomendasi === 'PK'
  && gabung.pekerjaan_klien === 'Petani');
const asesmen = lib.ringkasAsesmenTppV438({
  rri: { bagianA: { total: 12, terjawab: 10, kategori: 'Sedang' } },
  krim: { total: 8, terjawab: 7, kategori: 'Sedang' },
  ispn: { lengkap: true, nilaiFinal: 3.5, rekomendasi: 'Layak' },
});
cek('ringkas RRI/ISPN/Kriminogenik asesmen',
  asesmen.nilai_rri === '12 (Sedang)'
  && asesmen.skor_ispn === '3,50 (Layak)'
  && asesmen.kriminogenik === '8 (Sedang)');
const csv = lib.laporanBulananCsvV438([{ isian: { nama_klien: '=Bahaya' },
  keputusan: 'Disetujui' }]);
cek('CSV laporan bulanan + anti formula injection',
  csv.includes('No Register Litmas') && csv.includes("'=Bahaya")
  && csv.includes('Disetujui'));
cek('snapshot isian per usulan server',
  server.includes("tambah('sidang_klien', 'isian_json', 'TEXT')")
  && server.includes('function insertPesertaSidangV438')
  && server.includes('isianOtomatisTppV438'));
cek('semua pintu daftar peserta pakai snapshot',
  (server.match(/insertPesertaSidangV438\(/g) || []).length >= 5);
cek('2/3 tidak dihitung otomatis',
  server.includes('2/3 dari surat Lapas, tidak pernah dihitung otomatis'));
cek('laporan bulanan + ekspor CSV server',
  server.includes("app.get('/api/sidang/laporan-bulanan'")
  && server.includes('laporanBulananCsvV462'));
cek('ubah isian per usulan server',
  server.includes("app.put('/api/sidang-klien/:id/isian'"));
cek('konfirmasi Kasi kategori server',
  server.includes('function gerbangKonfirmasiKasiV438')
  && server.includes("kategori === 'Anak' ? 'BKA' : 'BKD'"));
cek('UI deskripsi otomatis + kosong isi PK',
  app.includes('function isianTppFormHTML')
  && app.includes('belum otomatis — wajib diisi PK'));
cek('UI rekomendasi tampil tabel peserta',
  app.includes('<th>Rekomendasi</th>') && app.includes('Isian TPP'));
cek('UI laporan bulanan + ekspor CSV',
  app.includes('Laporan bulanan Operator TPP')
  && app.includes('Ekspor CSV'));
cek('UI konfirmasi Kasi modal keputusan + isian',
  app.includes('function konfirmasiKasiTppHTML')
  && app.includes('bacaKonfirmasiKasiTpp'));
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
