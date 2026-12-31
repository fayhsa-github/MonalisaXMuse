// v4.36 — konversi Word DOCX rapi tanpa LibreOffice GUI:
// Reamkit (GitHub, MIT) murni JavaScript lokal server +
// font Tinos lokal, cadangan docx-preview browser.
// Kata Fayhsa 29 Des 2026 13:54 WIB. Data generik saja.
import assert from 'node:assert'; import fs from 'node:fs';
import zlib from 'node:zlib'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { docxKePdfReamkit, zipAman } =
  require('../lib/docx-pdf-reamkit-v436.js');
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
    + '<w:tblLayout w:type="fixed"/><w:tblBorders>'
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

ok(zipAman(docx), 'DOCX generik lolos pemeriksaan ZIP');
// Font lokal wajib: fetch jaringan apa pun selama konversi
// adalah kegagalan (dokumen klien tidak keluar).
const fetchAsli = globalThis.fetch;
let fetchDipanggil = 0;
globalThis.fetch = () => { fetchDipanggil++; throw new Error('jaringan dilarang'); };
let pdf;
try { pdf = await docxKePdfReamkit(docx); } finally { globalThis.fetch = fetchAsli; }
ok(fetchDipanggil === 0, 'konversi tanpa fetch jaringan (font lokal)');
ok(Buffer.isBuffer(pdf) && pdf.subarray(0, 5).toString() === '%PDF-',
  'DOCX tabel surat pengantar jadi PDF printout Reamkit lokal');
const pdfParse = require('pdf-parse');
const hasil = await pdfParse(pdf);
ok(hasil.numpages >= 1, 'PDF pratinjau minimal satu halaman');
const teks = hasil.text.replace(/\s+/g, ' ');
ok(teks.includes('SURAT PENGANTAR CONTOH') && teks.includes('URAIAN')
  && teks.includes('JUMLAH') && teks.includes('KETERANGAN'),
  'kepala tabel lebar terbaca utuh');
ok(teks.includes('Perkara') && teks.includes('Alamat')
  && teks.includes('Narkotika Pasal 114'),
  'isi kolom lebar tidak pecah per huruf');
ok(await docxKePdfReamkit(docx) === pdf,
  'pratinjau sama dari cache memori, tanpa konversi ulang');
ok(await docxKePdfReamkit(Buffer.alloc(0)) === null, 'berkas kosong ditolak');
ok(await docxKePdfReamkit(Buffer.from('bukan zip')) === null,
  'bukan ZIP/DOCX ditolak');
// Zip-bomb: direktori pusat mengaku terbuka >100 MB.
const bom = Buffer.from(docx);
const posPusat = bom.readUInt32LE(bom.length - 22 + 16);
bom.writeUInt32LE(200 * 1024 * 1024, posPusat + 24);
ok(!zipAman(bom) && await docxKePdfReamkit(bom) === null,
  'zip-bomb ditolak sebelum parser membuka');

const app = fs.readFileSync('public/app.js', 'utf8');
const server = fs.readFileSync('server.js', 'utf8');
ok(app.includes("APP_VERSION = 'v5.01'"), 'APP_VERSION v4.50');
ok(server.includes("require('./lib/docx-pdf-reamkit-v436')")
  && !server.includes('docx-pdf-libreoffice')
  && !fs.existsSync('lib/docx-pdf-libreoffice-v435.js'),
  'jalur LibreOffice GUI dilepas, Reamkit lokal yang jalan');
ok(server.includes("preview || '') === 'docx-pdf'")
  && server.indexOf("preview || '') === 'docx-pdf'")
    > server.indexOf("app.get('/api/dokumen/:id/download'"),
  'endpoint PDF sesudah gerbang hak akses unduh');
ok(app.includes('renderAsync') && app.includes('renderAltChunks: false'),
  'cadangan docx-preview browser tetap ada');
const bundle = fs.statSync('lib/vendor/reamkit-v436/reamkit.cjs').size;
ok(bundle > 1000000 && bundle < 3000000,
  'vendor Reamkit satu berkas ' + bundle + ' byte, pull langsung jalan');
for (const f of ['Tinos_400Regular.ttf', 'Tinos_700Bold.ttf',
  'Tinos_400Regular_Italic.ttf', 'Tinos_700Bold_Italic.ttf']) {
  assert(fs.statSync('lib/vendor/reamkit-v436/fonts/' + f).size > 50000, f);
}
ok(true, 'font Tinos lokal empat gaya subset Latin ikut vendor');
ok(fs.readFileSync('lib/vendor/reamkit-v436/LICENSE-reamkit.txt', 'utf8')
    .includes('MIT License')
  && fs.readFileSync('lib/vendor/reamkit-v436/fonts/LICENSE-tinos.txt', 'utf8')
    .includes('SIL Open Font License'),
  'lisensi Reamkit MIT + Tinos OFL-1.1 ikut disertakan');
ok(!fs.readFileSync('package.json', 'utf8').includes('reamkit'),
  'tanpa dependensi npm baru (vendor, PC tidak perlu npm install)');
console.log(`\n${n}/${n} lulus`);
