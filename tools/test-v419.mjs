// v4.19 — modal Perencanaan ringkas + status keperluan dari
// semua baris sprint tugas/Litmas. Screenshot Fayhsa
// 29 Des 2026 10:54 WIB: Kunjungan Klien tampil Belum
// dibuat padahal sudah bernomor, kartu + select dobel.
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { petakanStatusKeperluanV419 } =
  require('../lib/status-keperluan-sprint-v419.js');
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const server = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
let lulus = 0, gagal = 0;
const cek = (nama, ok) => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama); };
const daftar = [{ kode: 'KUNJUNGAN_KLIEN' }, { kode: 'KUNJUNGAN_PENJAMIN' }];

// Kasus screenshot: baris lama tertaut tugas, tanpa keperluan.
let p = petakanStatusKeperluanV419(daftar,
  [{ id: 7, nomor: 'WP.10/PK.07.01/7', keperluan_sprint: null,
     perihal: 'Surat Perintah Pelaksanaan Litmas' }]);
cek('baris lama tanpa keperluan diklaim Kunjungan Klien',
  p.perKode.KUNJUNGAN_KLIEN.nomor === 'WP.10/PK.07.01/7'
  && !p.perKode.KUNJUNGAN_PENJAMIN);
cek('rows efektif berkeperluan klien',
  p.rows[0].keperluan_sprint === 'KUNJUNGAN_KLIEN');
// Petunjuk teks menang.
p = petakanStatusKeperluanV419(daftar,
  [{ id: 8, nomor: 'N8', keperluan_sprint: null,
     perihal: 'Litmas — Kunjungan Penjamin' }]);
cek('petunjuk perihal penjamin menang',
  !!p.perKode.KUNJUNGAN_PENJAMIN && !p.perKode.KUNJUNGAN_KLIEN);
// Keperluan persis + lama mengisi sisanya.
p = petakanStatusKeperluanV419(daftar, [
  { id: 9, nomor: 'N9', keperluan_sprint: 'KUNJUNGAN_PENJAMIN' },
  { id: 10, nomor: 'N10', keperluan_sprint: null, perihal: 'Litmas' }]);
cek('persis menang, lama klaim keperluan kosong',
  p.perKode.KUNJUNGAN_PENJAMIN.nomor === 'N9'
  && p.perKode.KUNJUNGAN_KLIEN.nomor === 'N10');
// Limpahan satu keperluan.
p = petakanStatusKeperluanV419([{ kode: 'KUNJUNGAN_PENJAMIN' }],
  [{ id: 11, nomor: 'N11', keperluan_sprint: null, perihal: 'Litmas' }]);
cek('limpahan baris lama klaim penjamin',
  p.perKode.KUNJUNGAN_PENJAMIN.nomor === 'N11');

cek('APP_VERSION v4.50', app.includes("APP_VERSION = 'v4.59'"));
cek('server status semua baris tugas ATAU litmas tanpa saring klasifikasi',
  server.includes('petakanStatusKeperluanV419(keperluanDasarV419, barisSprintV419)')
  && server.includes("tugas_id IN (?, ?||'.0')")
  && !server.includes("AND keperluan_sprint=? AND status='TERCATAT'\n              ORDER BY id ASC LIMIT 1"));
const iModal = app.indexOf('async function openRencanaSprintModal');
const modal = app.slice(iModal, iModal + 5200);
cek('modal tanpa select keperluan dobel', !modal.includes('rsKeperluan')
  && !modal.includes('Pilih keperluan ini'));
cek('satu pilihan kartu keperluan bisa diklik',
  modal.includes('keperluan-grid-v417')
  && modal.includes('role="button"')
  && modal.includes('aria-pressed'));
cek('sudah bernomor kartu Lihat+Unduh terkunci',
  modal.includes('sudah terbit — tidak dibuat lagi')
  && modal.includes('>Lihat</button>'));
cek('belum bernomor tanggal + Ambil Nomor',
  modal.includes('rsTglPelaksanaan')
  && modal.includes('Ambil Nomor &amp; Buat PDF'));
cek('kode keperluan dari state kartu, bukan select',
  app.includes('RENCANA_KEPERLUAN_KODE_V419 = kepPilih ? kepPilih.kode : null')
  && app.includes('const kode = RENCANA_KEPERLUAN_KODE_V419'));
cek('ringkasan ringkas tanpa baris dobel panjang',
  app.includes('rencana-ringkasan-v419')
  && !app.slice(app.indexOf('function ringkasanOtomatisRencanaHTML'),
    app.indexOf('async function openRencanaSprintModal'))
    .includes("['Perihal'"));
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
