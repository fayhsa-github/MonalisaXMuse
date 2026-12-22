// Uji v2.87 — dokumen ISPN (Fayhsa 22 Des 2026): kotak RAHASIA
// dihapus; hal 2 Variabel I Keamanan+Keselamatan; hal 3
// Stabilitas+Kemasyarakatan; hal 4 Pembobotan s.d. tanda tangan.
// Jalankan: node tools/test-v287.mjs
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { inflateSync } from 'node:zlib';
import { createRequire } from 'node:module';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const app = readFileSync('public/app.js', 'utf8');
const srv = readFileSync('server.js', 'utf8');
const pdfLib = readFileSync('lib/pdf-asesmen-v272.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

cek('APP_VERSION v2.87', app.includes("const APP_VERSION = 'v2.88';"));
cek('definisi v2.87 sesudah v2.86 + aturan hidup',
  arsip.indexOf('## Definisi v2.87') > arsip.indexOf('## Definisi v2.86')
  && agents.includes('Susunan halaman ISPN (v2.87'));
cek('sintaks server', (() => {
  try { execFileSync('node', ['--check', 'server.js']); return true; }
  catch { return false; }
})());
cek('pemisah halaman + tanpa RAHASIA ISPN di model server',
  srv.includes('v2.87 Fayhsa: ISPN hal 2')
  && srv.includes("tanpaRahasia: instrumen === 'ispn'")
  && srv.includes('model.tanpaRahasia')
  && pdfLib.includes('if (!model.tanpaRahasia)'));

const require = createRequire(import.meta.url);
const a = require('../lib/asesmen-v269.js');
const pdf = require('../lib/pdf-asesmen-v272.js');
const sel = (t, span) => ({ teks: String(t ?? ''), ...(span ? { span } : {}) });
const kvRows = (rows) => rows.map(([l, v]) => [l, v]);
const demo = ['Nama Narapidana', 'Jenis Kelamin', 'Tempat Lahir', 'Tanggal Lahir',
  'Pendidikan Terakhir', 'Pekerjaan Terakhir', 'Tindak Pidana', 'Lama Pidana (bulan)',
  'Sisa Pidana (bulan)', 'Domisili Keluarga', 'Status Pernikahan',
  'Kelompok Etnis yang Diikuti di dalam Lapas/Rutan',
  'Jumlah Pengulangan Tindak Pidana (residivisme)',
  'Frekuensi Kunjungan Keluarga dalam Sebulan',
  'Frekuensi Kunjungan Non Keluarga dalam Sebulan',
  'Pelanggaran Tata Tertib 6 Bulan Terakhir',
  'Program Pembinaan/Pelayanan Kepribadian 6 Bulan Terakhir',
  'Pelatihan Kemandirian/Keterampilan di Lapas/Rutan',
  'Keahlian/Keterampilan (Bakat)', 'Penyakit/Perawatan Kesehatan yang Dibutuhkan'];
const dim = (di) => [{ t: 'h3', teks: a.ISPN_DIMS[di].title },
  { t: 'tabel', header: ['No', 'Indikator', 'Jawaban (Ya=1, Tidak=0)', 'Nilai'],
    lebar: [0.6, 5.6, 2.2, 0.8],
    rows: [...a.ISPN_DIMS[di].items.map((it, i) => ({ cells: [
      sel(i + 1), sel(it), sel('√ Tidak'), sel(0)] })),
      { kelas: 'total', cells: [sel('TOTAL', 3), sel(0)] }] },
  { t: 'p', teks: 'Catatan PK: ' }];
const model = {
  rapatV284: true, tanpaRahasia: true,
  kop: { logo: existsSync('public/logo-kemenimipas.png')
    ? readFileSync('public/logo-kemenimipas.png') : null },
  identitas: null, penting: null,
  bagian: [{ t: 'h2', teks: 'PENORMAAN INSTRUMEN SCREENING PENEMPATAN NARAPIDANA (ISPN)' },
    { t: 'kv', rows: kvRows([['Tanggal Penilaian', '22 Desember 2026'],
      ['Nama Petugas PK', 'Petugas Contoh'], ['Lokasi Pelaksanaan Screening', 'Bapas']]) },
    { t: 'h3', teks: 'Data Demografi Narapidana' },
    { t: 'kv', rows: demo.map(l => [l, '—']) },
    { t: 'halaman-baru' },
    { t: 'h3', teks: 'Variabel I. Dimensi Risiko' },
    ...dim(0), ...dim(1),
    { t: 'halaman-baru' },
    ...dim(2), ...dim(3),
    { t: 'halaman-baru' },
    { t: 'h3', teks: 'Pembobotan Dimensi Risiko' },
    { t: 'tabel', header: ['No', 'Dimensi Risiko', 'Nilai', 'Penormaan'],
      lebar: [0.6, 4, 1.4, 1.6],
      rows: [...a.ISPN_DIMS.map((d, i) => ({ cells: [
        sel(i + 1), sel(d.short), sel(0), sel('0,00')] })),
        { kelas: 'total', cells: [sel('Total Nilai Dimensi Risiko', 3), sel('0,00')] }] },
    { t: 'h3', teks: 'Variabel II. Lama Pidana' },
    { t: 'tabel', lebar: [2.6, 1, 2.6, 1], rows: [{ cells: [
      sel('Lama Pidana (bulan)'), sel('—'), sel('Total Nilai Lama Pidana'), sel('0,00')] }] },
    { t: 'h3', teks: 'Variabel III. Sisa Pidana' },
    { t: 'tabel', lebar: [2.6, 1, 2.6, 1], rows: [{ cells: [
      sel('Sisa Pidana (bulan)'), sel('—'), sel('Total Nilai Sisa Pidana'), sel('0,00')] }] },
    { t: 'h3', teks: 'Variabel IV. Tindak Pidana' },
    { t: 'tabel', header: ['No', 'Tindak Pidana', 'Nilai Tindak Pidana'],
      lebar: [0.6, 5, 2],
      rows: [{ cells: [sel(1), sel('—'), sel('0,00')] },
        { kelas: 'total', cells: [sel('Total Skor Tindak Pidana', 2), sel('0,00')] }] },
    { t: 'h3', teks: 'Penormaan Akhir' },
    { t: 'tabel', header: ['No', 'Variabel', 'Nilai'], lebar: [0.6, 4.5, 1.8],
      rows: [['Dimensi Risiko'], ['Lama Pidana'], ['Sisa Pidana'], ['Tindak Pidana']]
        .map(([v], i) => ({ cells: [sel(i + 1), sel(v), sel('0,00')] }))
        .concat([{ kelas: 'total', cells: [sel('NILAI FINAL', 2), sel('0,00')] }]) },
    { t: 'h3', teks: 'Rekomendasi Risiko' },
    { t: 'tabel', acuan: true, header: ['MINIMUM', 'MEDIUM', 'MAKSIMUM', 'SUPER MAKSIMUM'],
      rows: [{ cells: [sel('≤44,68'), sel('44,69–56,41'), sel('56,42–76,98'), sel('≥76,99')] }] },
    { t: 'h3', teks: 'Kesimpulan' },
    { t: 'kv', rows: [['NAMA NARAPIDANA', 'Contoh Nama'], ['NILAI FINAL', '0,00'], ['RISIKO', 'MINIMUM']] },
    { t: 'ttd', kiriLabel: 'Pembimbing Kemasyarakatan', petugasNama: 'Petugas Contoh',
      petugasNip: null, spesimen: null, klienNama: 'Contoh Nama', ttdKlien: null }],
};
const buf = await pdf.buatPdfAsesmenV272(model);
writeFileSync('/tmp/ispn-v287-test.pdf', buf);
const halaman = (buf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
cek('PDF ISPN total 4 halaman', halaman === 4, `halaman=${halaman}`);

const teksHalaman = [];
for (const m of buf.toString('latin1').matchAll(/stream\r?\n([\s\S]*?)endstream/g)) {
  let d; try { d = inflateSync(Buffer.from(m[1], 'latin1')).toString('latin1'); } catch { continue; }
  if (!d.includes(' TJ')) continue;
  let teks = '';
  for (const h of d.matchAll(/<([0-9a-fA-F]+)>/g)) {
    teks += Buffer.from(h[1], 'hex').toString('latin1');
  }
  teksHalaman.push(teks);
}
cek('stream isi 4 halaman terbaca', teksHalaman.length === 4,
  `stream=${teksHalaman.length}`);
const [h1, h2, h3, h4] = teksHalaman;
cek('tidak ada kotak RAHASIA di semua halaman',
  teksHalaman.every(h => !h.includes('R A H A S I A')));
cek('halaman 1 kop + demografi, tanpa Variabel I',
  h1.includes('Data Demografi Narapidana') && !h1.includes('Variabel I'));
cek('halaman 2 Variabel I Keamanan + Keselamatan saja',
  h2.includes('Variabel I. Dimensi Risiko')
  && h2.includes('Dimensi Risiko Keamanan (security)')
  && h2.includes('Dimensi Risiko Keselamatan (safety)')
  && !h2.includes('Stabilitas') && !h2.includes('Pembobotan'));
cek('halaman 3 Stabilitas + Kemasyarakatan saja',
  h3.includes('Dimensi Risiko Stabilitas (stability)')
  && h3.includes('Dimensi Risiko Kemasyarakatan (society)')
  && !h3.includes('Keselamatan (safety)') && !h3.includes('Pembobotan'));
cek('halaman 4 Pembobotan sampai tanda tangan',
  h4.includes('Pembobotan Dimensi Risiko') && h4.includes('Penormaan Akhir')
  && h4.includes('Kesimpulan') && h4.includes('Pembimbing Kemasyarakatan,')
  && h4.includes('Narapidana/Klien Pemasyarakatan,'));
cek('PDF valid', buf.subarray(0, 4).toString() === '%PDF' && buf.length > 20000);

console.log(`\nHasil v2.87: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
