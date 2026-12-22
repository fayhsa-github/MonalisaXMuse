// Uji v2.84 — perbaikan dokumen RRI (Fayhsa 22 Des 2026):
// logo dinaikkan, PENTING di tengah, indentasi identitas
// dimajukan, tabel B/C/D tidak keluar margin kanan, halaman
// isi rapat supaya tanda tangan tidak terpisah halaman.
// Jalankan: node tools/test-v284.mjs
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

cek('APP_VERSION v2.84', app.includes("const APP_VERSION = 'v2.86';"));
cek('definisi v2.84 sesudah v2.83 + aturan hidup',
  arsip.indexOf('## Definisi v2.84') > arsip.indexOf('## Definisi v2.83')
  && agents.includes('Dokumen RRI rapat (v2.84'));
cek('sintaks server + lib PDF', (() => {
  try { execFileSync('node', ['--check', 'server.js']); execFileSync('node', ['--check', 'lib/pdf-asesmen-v272.js']); return true; }
  catch { return false; }
})());
cek('logo dinaikkan + PENTING tengah (PDF + HTML)',
  lib.includes('logo dinaikkan sedikit') && lib.includes("align: 'center' });")
  && srv.includes('class="penting"') && srv.includes('.penting{text-align:center}'));
cek('indentasi identitas dimajukan (PDF + HTML)',
  lib.includes('KIRI + 34') && lib.includes('0.52')
  && srv.includes('.halaman-identitas table.kv{margin-left:36px'));
cek('lebar sel span dari kolom kumulatif',
  lib.includes('posisi kolom kumulatif') && lib.includes('lebarKolom[kolom + j]'));
cek('RRI rapat saja, instrumen lain tidak',
  srv.includes("rapatV284: instrumen === 'rri'")
  && lib.includes('model.rapatV284') && srv.includes('body.rapat-rri'));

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
    ...tabelCeklis('Bagian B: Faktor Risiko Tambahan (digunakan apabila Bagian A kategori RENDAH)', a.RRI_B),
    ...tabelCeklis('Bagian C: Faktor Risiko Khusus Narapidana/Klien Pemasyarakatan Perempuan', a.RRI_C),
    ...tabelCeklis('Bagian D: Faktor Risiko Khusus Tindak Pidana Narkotika/Obat-obatan Terlarang', a.RRI_D),
    { t: 'ttd', kiriLabel: 'Petugas Asesmen', petugasNama: 'Petugas Contoh',
      petugasNip: null, spesimen: null, klienNama: 'Contoh Nama', ttdKlien: null }],
};
const buf = await pdf.buatPdfAsesmenV272(model);
writeFileSync('/tmp/rri-v284-test.pdf', buf);
const halaman = (buf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
cek('PDF RRI total 3 halaman (identitas + isi 2, tanda tangan tidak halaman 4)',
  halaman === 3, `halaman=${halaman}`);
// Garis tabel tidak keluar margin kanan (595.28 - 45.35).
let kananMaks = 0;
for (const m of buf.toString('latin1').matchAll(/stream\r?\n([\s\S]*?)endstream/g)) {
  let d; try { d = inflateSync(Buffer.from(m[1], 'latin1')).toString('latin1'); } catch { continue; }
  for (const r of d.matchAll(/([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+) re/g)) {
    kananMaks = Math.max(kananMaks, Number(r[1]) + Number(r[3]));
  }
}
cek('garis tabel persis dalam margin kanan', kananMaks <= 549.94 && kananMaks > 540,
  `kananMaks=${kananMaks}`);
cek('PDF valid', buf.subarray(0, 4).toString() === '%PDF' && buf.length > 20000);

console.log(`\nHasil v2.84: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
