// Uji v2.85 — dokumen RRI: Bagian B/C/D + tanda tangan di
// halaman 3 saja (Fayhsa 22 Des 2026). Halaman 1 identitas,
// halaman 2 Bagian A + hasil, halaman 3 B/C/D + tanda tangan.
// Jalankan: node tools/test-v285.mjs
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
const lib = readFileSync('lib/pdf-asesmen-v272.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

cek('APP_VERSION v2.85', app.includes("const APP_VERSION = 'v2.85';"));
cek('definisi v2.85 sesudah v2.84 + aturan hidup',
  arsip.indexOf('## Definisi v2.85') > arsip.indexOf('## Definisi v2.84')
  && agents.includes('Susunan halaman RRI (v2.85'));
cek('sintaks server + lib PDF', (() => {
  try { execFileSync('node', ['--check', 'server.js']); execFileSync('node', ['--check', 'lib/pdf-asesmen-v272.js']); return true; }
  catch { return false; }
})());
cek('pemisah halaman sebelum Bagian B (model + PDF + HTML)',
  srv.includes("{ t: 'halaman-baru' }")
  && srv.indexOf("{ t: 'halaman-baru' }") < srv.indexOf("tabelCeklis('Bagian B:")
  && lib.includes("blok.t === 'halaman-baru'")
  && srv.includes('.halaman-baru{page-break-before:always'));

// Render model RRI sungguhan (item asli lib asesmen).
const require = createRequire(import.meta.url);
const a = require('../lib/asesmen-v269.js');
const pdf = require('../lib/pdf-asesmen-v272.js');
const sel = (t, span) => ({ teks: String(t ?? ''), ...(span ? { span } : {}) });
const tabelSkor = (judul, items) => [{ t: 'h3', teks: judul },
  { t: 'tabel', header: ['No', 'Pertanyaan', 'Jawaban', 'Skor', 'Nilai'],
    lebar: [0.6, 4.2, 2.6, 0.8, 0.8],
    rows: items.map((it, i) => ({ cells: [sel(it.n || i + 1), sel(it.q),
      sel(it.opts.map((o, oi) => `${oi === 0 ? '√' : '☐'} ${o[0]}`).join('\n')),
      sel(it.opts.map(o => o[1]).join('\n')), sel(it.opts[0][1])] })) }];
const tabelCeklis = (judul, items) => [{ t: 'h3', teks: judul },
  { t: 'tabel', header: ['No', 'Pertanyaan', 'Jawaban', 'Jumlah'],
    lebar: [0.6, 5.4, 2.2, 1],
    rows: [...items.map((q, i) => ({ cells: [sel(i + 1), sel(q),
      sel('√ Tidak'), sel(0)] })),
      { kelas: 'total', cells: [sel('Jumlah Ya', 3), sel(0)] }] }];
const model = {
  rapatV284: true,
  kop: { logo: existsSync('public/logo-kemenimipas.png')
    ? readFileSync('public/logo-kemenimipas.png') : null },
  identitas: { foto: null, rows: [
    ['Nama Lengkap Narapidana/Klien Pemasyarakatan', 'Contoh Nama'],
    ['Nomor Register', '0001/DW/XII/2026'], ['Tanggal Lahir', '5 November 1988'],
    ['Jenis Kelamin', 'Laki-laki'], ['Tindak Pidana', '40'],
    ['Lokasi Pidana', 'Rutan Kelas I Jakarta Pusat'], ['Layanan', 'Litmas CB'],
    ['Tujuan Asesmen', 'Penelitian Kemasyarakatan CB'],
    ['Tanggal Pelaksanaan Asesmen', '22 Desember 2026'],
    ['Nama Petugas Asesmen', 'Petugas Contoh']] },
  penting: 'Pelaksanaan asesmen risiko residivisme dan kebutuhan kriminogenik '
    + 'terhadap narapidana/klien pemasyarakatan WAJIB dilakukan berdasarkan '
    + 'Pedoman Penggunaan dan Penilaian Instrumen Asesmen Risiko Residivisme '
    + 'Indonesia dan Instrumen Asesmen Kebutuhan Kriminogenik versi 02 Tahun 2021.',
  bagian: [{ t: 'h2', teks: 'INSTRUMEN PENILAIAN RISIKO RESIDIVISME INDONESIA (RRI)' },
    ...tabelSkor('Risiko Residivisme Indonesia — Bagian A: Faktor Risiko Utama', a.RRI_A),
    { t: 'tabel', lebar: [7.2, 0.8], rows: [{ kelas: 'total', cells: [sel('NILAI TOTAL'), sel(0)] }] },
    { t: 'tabel', lebar: [2, 6], rows: [{ kelas: 'kategori', cells: [sel('KATEGORI'), sel('TINGKAT RISIKO RESIDIVIS RENDAH')] }] },
    { t: 'h3', teks: 'Tabel Acuan Nilai Kategori Tingkat Risiko Residivisme Indonesia' },
    { t: 'tabel', acuan: true, header: ['RENDAH', 'SEDANG', 'TINGGI', 'SANGAT TINGGI'],
      rows: [{ cells: [sel('0–6'), sel('7–11'), sel('12–15'), sel('16–17')] }] },
    { t: 'halaman-baru' },
    ...tabelCeklis('Bagian B: Faktor Risiko Tambahan (digunakan apabila Bagian A kategori RENDAH)', a.RRI_B),
    ...tabelCeklis('Bagian C: Faktor Risiko Khusus Narapidana/Klien Pemasyarakatan Perempuan', a.RRI_C),
    ...tabelCeklis('Bagian D: Faktor Risiko Khusus Tindak Pidana Narkotika/Obat-obatan Terlarang', a.RRI_D),
    { t: 'ttd', kiriLabel: 'Petugas Asesmen', petugasNama: 'Petugas Contoh',
      petugasNip: null, spesimen: null, klienNama: 'Contoh Nama', ttdKlien: null }],
};
const buf = await pdf.buatPdfAsesmenV272(model);
writeFileSync('/tmp/rri-v285-test.pdf', buf);
const halaman = (buf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
cek('PDF RRI total 3 halaman', halaman === 3, `halaman=${halaman}`);

// Teks per halaman dari stream isi PDF (hex TJ PDFKit).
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
cek('stream isi 3 halaman terbaca', teksHalaman.length === 3,
  `stream=${teksHalaman.length}`);
const [h1, h2, h3] = teksHalaman;
cek('halaman 1 identitas saja',
  h1.includes('Nama Lengkap') && !h1.includes('Bagian A:'));
cek('halaman 2 Bagian A + hasil, tanpa B/C/D/ttd',
  h2.includes('Bagian A:') && h2.includes('NILAI TOTAL')
  && !h2.includes('Bagian B:') && !h2.includes('Bagian C:')
  && !h2.includes('Bagian D:') && !h2.includes('Petugas Asesmen,'));
cek('halaman 3 Bagian B+C+D + tanda tangan petugas & klien',
  h3.includes('Bagian B:') && h3.includes('Bagian C:')
  && h3.includes('Bagian D:') && h3.includes('Petugas Asesmen,')
  && h3.includes('Narapidana/Klien Pemasyarakatan,')
  && !h3.includes('Bagian A:'));
cek('PDF valid', buf.subarray(0, 4).toString() === '%PDF' && buf.length > 20000);

console.log(`\nHasil v2.85: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
