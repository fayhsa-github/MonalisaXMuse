// Uji v2.88 — Lembar Persetujuan (Fayhsa 22 Des 2026): kotak
// RAHASIA dihilangkan, judul LEMBAR PERSETUJUAN (INFORMED
// CONSENT) warna hitam tanpa blok gelap (PDF + pratinjau HTML).
// Jalankan: node tools/test-v288.mjs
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

cek('APP_VERSION v2.88', app.includes("const APP_VERSION = 'v2.88';"));
cek('definisi v2.88 sesudah v2.87 + aturan hidup',
  arsip.indexOf('## Definisi v2.88') > arsip.indexOf('## Definisi v2.87')
  && agents.includes('Lembar Persetujuan (v2.88'));
cek('sintaks server', (() => {
  try { execFileSync('node', ['--check', 'server.js']); return true; }
  catch { return false; }
})());
cek('model persetujuan tanpa RAHASIA + judul polos di server',
  srv.includes("tanpaRahasia: instrumen === 'ispn' || instrumen === 'persetujuan'")
  && srv.includes("judulPolosV288: instrumen === 'persetujuan'")
  && srv.includes('h2.judul-polos-v288{background:none;color:#000}'));
cek('PDF judul polos hitam tanpa blok navy',
  pdfLib.includes('if (!model.judulPolosV288) doc.fillColor(NAVY)')
  && pdfLib.includes("warna: model.judulPolosV288 ? '#000000' : '#ffffff'"));

const require = createRequire(import.meta.url);
const a = require('../lib/asesmen-v269.js');
const pdf = require('../lib/pdf-asesmen-v272.js');
const consent = a.CONSENT_ASESMEN;
const model = {
  tanpaRahasia: true, judulPolosV288: true,
  kop: { logo: existsSync('public/logo-kemenimipas.png')
    ? readFileSync('public/logo-kemenimipas.png') : null },
  identitas: null, penting: null,
  bagian: [{ t: 'h2', teks: consent.judul },
    { t: 'p', teks: consent.pembukaIdentitas },
    { t: 'kv', rows: [['Nama Lengkap', 'Contoh Nama'],
      ['Tanggal Lahir', '1 Januari 1990'], ['Jenis Kelamin', 'Laki-laki'],
      ['Nomor Register', '0001/DW/I/2026'],
      ['Status Pidana', 'Klien Pemasyarakatan'],
      ['Lokasi Menjalani Pidana', 'Rutan Contoh']] },
    { t: 'p', teks: consent.pembuka },
    { t: 'ol', items: consent.items },
    { t: 'p', teks: consent.penutup },
    { t: 'p', kanan: true, teks: 'Jakarta, 22 Desember 2026' },
    { t: 'ttd', kiriLabel: 'Petugas Asesmen', petugasNama: 'Petugas Contoh',
      petugasNip: null, spesimen: null, klienNama: 'Contoh Nama', ttdKlien: null }],
};
const buf = await pdf.buatPdfAsesmenV272(model);
writeFileSync('/tmp/persetujuan-v288-test.pdf', buf);

const streams = [];
for (const m of buf.toString('latin1').matchAll(/stream\r?\n([\s\S]*?)endstream/g)) {
  let d; try { d = inflateSync(Buffer.from(m[1], 'latin1')).toString('latin1'); } catch { continue; }
  if (d.includes(' TJ')) streams.push(d);
}
const teks = streams.map(d => {
  let t = '';
  for (const h of d.matchAll(/<([0-9a-fA-F]+)>/g)) t += Buffer.from(h[1], 'hex').toString('latin1');
  return t;
}).join('\n');
const isi = streams.join('\n');
cek('judul persetujuan tampil di PDF', teks.includes('LEMBAR PERSETUJUAN (INFORMED CONSENT)'));
cek('tidak ada kotak RAHASIA di PDF', !teks.includes('R A H A S I A'));
cek('tanpa isian navy blok judul (0.043 0.122 0.227 rg)',
  !/0\.043\s+0\.122\s+0\.227\s+rg/.test(isi),
  (isi.match(/[\d.]+\s+[\d.]+\s+[\d.]+\s+rg/g) || []).slice(0, 5).join(' | '));
cek('isi consent + tanda tangan utuh',
  teks.includes('Saya yang bertanda tangan di bawah ini:')
  && teks.includes('Petugas Asesmen,') && teks.includes('Narapidana/Klien Pemasyarakatan,'));
cek('PDF valid', buf.subarray(0, 4).toString() === '%PDF' && buf.length > 10000);

console.log(`\nHasil v2.88: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
