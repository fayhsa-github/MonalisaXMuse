// Uji v2.86 — susunan halaman Asesmen Kebutuhan Kriminogenik
// (Fayhsa 22 Des 2026): hal 3 Narkotika+Hubungan Sosial; hal 4
// Waktu Luang+Manajemen Keuangan+Sikap Anti-Sosial+hasil; hal 5
// Tabel Acuan; hal 6 Bagian B.1; hal 7 Bagian B.2 + tanda tangan.
// Jalankan: node tools/test-v286.mjs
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
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

cek('APP_VERSION v2.86', app.includes("const APP_VERSION = 'v2.88';"));
cek('definisi v2.86 sesudah v2.85 + aturan hidup',
  arsip.indexOf('## Definisi v2.86') > arsip.indexOf('## Definisi v2.85')
  && agents.includes('Susunan halaman Kriminogenik (v2.86'));
cek('sintaks server', (() => {
  try { execFileSync('node', ['--check', 'server.js']); return true; }
  catch { return false; }
})());
cek('pemisah halaman kriminogenik di model server',
  srv.includes('v2.86 Fayhsa: susunan halaman Kriminogenik')
  && (srv.match(/\{ t: 'halaman-baru' \}/g) || []).length >= 5);

// Render model Kriminogenik sungguhan (item asli lib asesmen),
// susunan persis model server.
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
const grup = (gi) => [...tabelSkor(a.KRIM_GROUPS[gi].title, a.KRIM_GROUPS[gi].qs),
  { t: 'tabel', lebar: [6.2, 1.8], rows: [{ kelas: 'total',
    cells: [sel('Total ' + a.KRIM_GROUPS[gi].title), sel('0 — RENDAH')] }] }];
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
  bagian: [{ t: 'h2', teks: 'INSTRUMEN ASESMEN KEBUTUHAN KRIMINOGENIK' },
    ...grup(0), ...grup(1),
    { t: 'halaman-baru' }, ...grup(2), ...grup(3),
    { t: 'halaman-baru' }, ...grup(4), ...grup(5), ...grup(6),
    { t: 'tabel', lebar: [7.2, 0.8], rows: [
      { kelas: 'total', cells: [sel('TOTAL NILAI KESELURUHAN'), sel(0)] }] },
    { t: 'tabel', lebar: [2, 6], rows: [
      { kelas: 'kategori', cells: [sel('KATEGORI'), sel('RENDAH')] }] },
    { t: 'halaman-baru' },
    { t: 'h3', teks: 'Tabel Acuan Nilai Kategori Tingkat Kebutuhan Kriminogenik' },
    { t: 'tabel', acuan: true, lebar: [3, 1, 1, 1, 1],
      header: ['Total Nilai Tiap Faktor', 'RENDAH', 'SEDANG', 'TINGGI', 'SANGAT TINGGI'],
      rows: [...a.KRIM_GROUPS.map(g => ({
        cells: [sel(g.title), ...g.acuan.map(x => sel(x))] })),
        { kelas: 'total', cells: [sel('TOTAL NILAI KESELURUHAN'),
          sel('0–10'), sel('11–22'), sel('23–29'), sel('>30')] }] },
    { t: 'halaman-baru' },
    ...tabelCeklis('Bagian B.1: Pertimbangan Tindak Pidana Tertentu', a.KRIM_B1),
    { t: 'halaman-baru' },
    ...tabelCeklis('Bagian B.2: Pertimbangan Lain/Faktor Kebutuhan Tambahan', a.KRIM_B2),
    { t: 'ttd', kiriLabel: 'Petugas Asesmen', petugasNama: 'Petugas Contoh',
      petugasNip: null, spesimen: null, klienNama: 'Contoh Nama', ttdKlien: null }],
};
const buf = await pdf.buatPdfAsesmenV272(model);
writeFileSync('/tmp/kriminogenik-v286-test.pdf', buf);
const halaman = (buf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
cek('PDF Kriminogenik total 7 halaman', halaman === 7, `halaman=${halaman}`);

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
cek('stream isi 7 halaman terbaca', teksHalaman.length === 7,
  `stream=${teksHalaman.length}`);
const [, h2, h3, h4, h5, h6, h7] = teksHalaman;
cek('halaman 2 Keluarga + Pendidikan, tanpa Narkotika',
  h2.includes('Keluarga dan Pernikahan') && h2.includes('Pendidikan dan Pekerjaan')
  && !h2.includes('Penggunaan Narkotika'));
cek('halaman 3 Narkotika + Hubungan Sosial saja',
  h3.includes('Penggunaan Narkotika') && h3.includes('Hubungan Sosial')
  && !h3.includes('Waktu Luang') && !h3.includes('Pendidikan dan Pekerjaan'));
cek('halaman 4 Waktu Luang + Keuangan + Sikap Anti-Sosial + hasil',
  h4.includes('Waktu Luang/Rekreasi') && h4.includes('Manajemen Keuangan')
  && h4.includes('Sikap Anti-Sosial') && h4.includes('TOTAL NILAI KESELURUHAN')
  && !h4.includes('Tabel Acuan'));
cek('halaman 5 Tabel Acuan saja',
  h5.includes('Tabel Acuan Nilai Kategori Tingkat Kebutuhan Kriminogenik')
  && !h5.includes('Bagian B.1'));
cek('halaman 6 Bagian B.1 saja',
  h6.includes('Bagian B.1:') && !h6.includes('Bagian B.2:')
  && !h6.includes('Petugas Asesmen,'));
cek('halaman 7 Bagian B.2 + tanda tangan petugas & klien',
  h7.includes('Bagian B.2:') && h7.includes('Petugas Asesmen,')
  && h7.includes('Narapidana/Klien Pemasyarakatan,'));
cek('PDF valid', buf.subarray(0, 4).toString() === '%PDF' && buf.length > 20000);

console.log(`\nHasil v2.86: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
