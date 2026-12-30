// v4.35 — pratinjau DOCX rapi: LibreOffice headless lokal
// (PDF printout) + docx-preview vendor lokal + cadangan lama.
// Kata Fayhsa 29 Des 2026 13:24 WIB: tabel sempit teks pecah,
// cari tools GitHub yang rapi. Data generik saja.
import assert from 'node:assert'; import fs from 'node:fs';
import zlib from 'node:zlib'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { docxKePdfLibreOffice, cariSoffice } =
  require('../lib/docx-pdf-libreoffice-v435.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; console.log('ok', m); };

function crc32(buf) {
  let tabel = crc32.t;
  if (!tabel) { tabel = crc32.t = []; for (let i = 0; i < 256; i++) {
    let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    tabel[i] = c >>> 0; } }
  let c = 0xffffffff;
  for (const b of buf) c = tabel[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function buatDocx(berkas) {
  const lokal = [], pusat = []; let offset = 0;
  for (const [nama, isi] of Object.entries(berkas)) {
    const data = Buffer.from(isi, 'utf8');
    const padat = zlib.deflateRawSync(data);
    const namaBuf = Buffer.from(nama);
    const kepala = Buffer.alloc(30);
    kepala.writeUInt32LE(0x04034b50, 0); kepala.writeUInt16LE(20, 4);
    kepala.writeUInt16LE(8, 8); kepala.writeUInt32LE(crc32(data), 14);
    kepala.writeUInt32LE(padat.length, 18);
    kepala.writeUInt32LE(data.length, 22);
    kepala.writeUInt16LE(namaBuf.length, 26);
    lokal.push(kepala, namaBuf, padat);
    const tengah = Buffer.alloc(46);
    tengah.writeUInt32LE(0x02014b50, 0); tengah.writeUInt16LE(20, 4);
    tengah.writeUInt16LE(20, 6); tengah.writeUInt16LE(8, 10);
    tengah.writeUInt32LE(crc32(data), 16);
    tengah.writeUInt32LE(padat.length, 20);
    tengah.writeUInt32LE(data.length, 24);
    tengah.writeUInt16LE(namaBuf.length, 28);
    tengah.writeUInt32LE(offset, 42);
    pusat.push(tengah, namaBuf);
    offset += kepala.length + namaBuf.length + padat.length;
  }
  const ukuranPusat = pusat.reduce((a, b) => a + b.length, 0);
  const akhir = Buffer.alloc(22);
  akhir.writeUInt32LE(0x06054b50, 0);
  akhir.writeUInt16LE(Object.keys(berkas).length, 8);
  akhir.writeUInt16LE(Object.keys(berkas).length, 10);
  akhir.writeUInt32LE(ukuranPusat, 12); akhir.writeUInt32LE(offset, 16);
  return Buffer.concat([...lokal, ...pusat, akhir]);
}

const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
const sel = (lebar, teks, tebal) => '<w:tc><w:tcPr><w:tcW w:w="' + lebar
  + '" w:type="dxa"/></w:tcPr><w:p><w:r>'
  + (tebal ? '<w:rPr><w:b/></w:rPr>' : '')
  + '<w:t xml:space="preserve">' + teks + '</w:t></w:r></w:p></w:tc>';
// Tabel lebar pola surat pengantar: kolom uraian + keterangan
// lebar, nomor + jumlah sempit — yang dulu pecah per huruf.
const docx = buatDocx({
  '[Content_Types].xml': '<?xml version="1.0"?>'
    + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
    + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
    + '<Default Extension="xml" ContentType="application/xml"/>'
    + '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
    + '</Types>',
  '_rels/.rels': '<?xml version="1.0"?>'
    + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
    + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>'
    + '</Relationships>',
  'word/document.xml': `<?xml version="1.0"?><w:document ${W}><w:body>`
    + '<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:b/></w:rPr>'
    + '<w:t>SURAT PENGANTAR CONTOH</w:t></w:r></w:p>'
    + '<w:tbl><w:tblPr><w:tblW w:w="9350" w:type="dxa"/>'
    + '<w:tblLayout w:type="fixed"/>'
    + '<w:tblBorders>'
    + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV']
      .map((s) => '<w:' + s + ' w:val="single" w:sz="6" w:color="000000"/>').join('')
    + '</w:tblBorders></w:tblPr>'
    + '<w:tblGrid><w:gridCol w:w="650"/><w:gridCol w:w="3400"/>'
    + '<w:gridCol w:w="1100"/><w:gridCol w:w="4200"/></w:tblGrid>'
    + '<w:tr>' + sel(650, 'NO.', true) + sel(3400, 'URAIAN', true)
    + sel(1100, 'JUMLAH', true) + sel(4200, 'KETERANGAN', true) + '</w:tr>'
    + '<w:tr>' + sel(650, '1.')
    + sel(3400, 'Laporan Penelitian Kemasyarakatan untuk Pembebasan Bersyarat')
    + sel(1100, ':')
    + sel(4200, 'Nama klien contoh generik untuk pengujian tabel lebar')
    + '</w:tr>'
    + '<w:tr>' + sel(650, '') + sel(3400, 'Perkara') + sel(1100, ':')
    + sel(4200, 'Narkotika Pasal 114 Ayat (1) Undang-Undang Nomor 35 Tahun 2009')
    + '</w:tr>'
    + '<w:tr>' + sel(650, '') + sel(3400, 'Alamat') + sel(1100, ':')
    + sel(4200, 'Jalan Contoh Selatan Nomor 4 Kelurahan Contoh Kecamatan Contoh Kota Jakarta Barat')
    + '</w:tr></w:tbl>'
    + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/>'
    + '<w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1418"/>'
    + '</w:sectPr></w:body></w:document>',
});

const soffice = cariSoffice();
ok(!!soffice, 'LibreOffice headless terdeteksi di mesin uji: ' + soffice);
const pdf = await docxKePdfLibreOffice(docx);
ok(Buffer.isBuffer(pdf) && pdf.subarray(0, 5).toString() === '%PDF-',
  'DOCX tabel lebar jadi PDF printout lokal');
const pdfParse = require('pdf-parse');
const hasil = await pdfParse(pdf);
ok(hasil.numpages >= 1, 'PDF pratinjau minimal satu halaman');
const teks = hasil.text.replace(/\s+/g, ' ');
ok(teks.includes('SURAT PENGANTAR CONTOH') && teks.includes('URAIAN')
  && teks.includes('KETERANGAN'), 'kepala tabel lebar terbaca utuh');
ok(teks.includes('Perkara') && teks.includes('Alamat')
  && teks.includes('Narkotika Pasal 114'),
  'isi kolom lebar tidak pecah per huruf');
const pdfLagi = await docxKePdfLibreOffice(docx);
ok(pdfLagi === pdf, 'pratinjau sama dari cache memori, tanpa konversi ulang');
ok(await docxKePdfLibreOffice(docx, { sofficePath: null }) === null,
  'tanpa LibreOffice jujur null untuk cadangan browser');
ok(await docxKePdfLibreOffice(Buffer.alloc(0)) === null,
  'berkas kosong ditolak');

const app = fs.readFileSync('public/app.js', 'utf8');
const css = fs.readFileSync('public/style.css', 'utf8');
const server = fs.readFileSync('server.js', 'utf8');
ok(app.includes("APP_VERSION = 'v4.72'"), 'APP_VERSION v4.50');
ok(app.includes("preview=docx-pdf") && app.includes('renderAsync')
  && app.includes('renderAltChunks: false')
  && app.includes('renderComments: false'),
  'urutan PDF lokal lalu docx-preview altChunk mati');
ok(app.includes('bersihkanRenderDocxV435')
  && app.includes('vendor/jszip.min.js')
  && app.includes('vendor/docx-preview.min.js')
  && !/unpkg|cdn\.|googleapis/.test(app.slice(
    app.indexOf('muatDocxPreviewV435'),
    app.indexOf('muatDocxPreviewV435') + 900)),
  'vendor lokal tanpa CDN + DOM dibersihkan');
ok(server.includes("preview || '') === 'docx-pdf'")
  && server.indexOf("preview || '') === 'docx-pdf'")
    > server.indexOf("app.get('/api/dokumen/:id/download'"),
  'endpoint PDF sesudah gerbang hak akses unduh');
const vendorDocx = fs.statSync('public/vendor/docx-preview.min.js').size;
const vendorZip = fs.statSync('public/vendor/jszip.min.js').size;
ok(vendorDocx > 50000 && vendorDocx < 120000
  && vendorZip > 50000 && vendorZip < 150000,
  'vendor ringan docx-preview ' + vendorDocx + ' + JSZip ' + vendorZip + ' byte');
ok(fs.readFileSync('public/vendor/docx-preview-LICENSE.txt', 'utf8')
    .includes('Apache License')
  && fs.readFileSync('public/vendor/jszip-LICENSE.txt', 'utf8')
    .includes('MIT License'),
  'lisensi vendor Apache-2.0 + MIT ikut disertakan');
ok(!fs.readFileSync('package.json', 'utf8').includes('mammoth')
  && !fs.readFileSync('package.json', 'utf8').includes('docx-preview'),
  'tanpa dependensi npm baru (vendor, pull langsung jalan)');
ok(css.includes('.preview-docx-v435'), 'gaya wadah render docx-preview');
console.log(`\n${n}/${n} lulus`);
