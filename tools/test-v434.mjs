// v4.34 — pratinjau DOCX tampilan printout halaman A4.
// Kata Fayhsa 29 Des 2026 13:18 WIB. Data generik saja.
import assert from 'node:assert'; import fs from 'node:fs';
import zlib from 'node:zlib'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { docxKeHtml } = require('../lib/docx-preview-v424.js');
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

const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"'
  + ' xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
const docx = buatDocx({
  'word/document.xml': `<?xml version="1.0"?><w:document ${W}><w:body>`
    + '<w:p><w:pPr><w:pStyle w:val="Judul"/><w:jc w:val="center"/></w:pPr>'
    + '<w:r><w:t>Judul Dokumen Contoh</w:t></w:r></w:p>'
    + '<w:p><w:pPr><w:jc w:val="both"/><w:spacing w:after="120" w:line="360"/>'
    + '<w:ind w:firstLine="709"/></w:pPr><w:r><w:rPr><w:b/></w:rPr>'
    + '<w:t>Paragraf tebal</w:t></w:r><w:r><w:t> isi generik.</w:t></w:r></w:p>'
    + '<w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr></w:pPr>'
    + '<w:r><w:t>Butir satu</w:t></w:r></w:p>'
    + '<w:tbl><w:tblPr><w:tblW w:w="9072" w:type="dxa"/><w:jc w:val="center"/>'
    + '<w:tblBorders><w:top w:val="single" w:sz="8" w:color="000000"/></w:tblBorders></w:tblPr>'
    + '<w:tblGrid><w:gridCol w:w="4536"/><w:gridCol w:w="4536"/></w:tblGrid>'
    + '<w:tr><w:trPr><w:tblHeader/></w:trPr>'
    + '<w:tc><w:tcPr><w:gridSpan w:val="2"/><w:shd w:fill="D9E2F3"/></w:tcPr>'
    + '<w:p><w:r><w:t>Kepala gabung</w:t></w:r></w:p></w:tc></w:tr>'
    + '<w:tr><w:tc><w:tcPr><w:vMerge w:val="restart"/></w:tcPr>'
    + '<w:p><w:r><w:t>Sel tegak</w:t></w:r></w:p></w:tc>'
    + '<w:tc><w:p><w:r><w:t>Kanan atas</w:t></w:r></w:p></w:tc></w:tr>'
    + '<w:tr><w:tc><w:tcPr><w:vMerge/></w:tcPr><w:p/></w:tc>'
    + '<w:tc><w:p><w:r><w:t>Kanan bawah</w:t></w:r></w:p></w:tc></w:tr>'
    + '</w:tbl>'
    + '<w:p><w:r><w:br w:type="page"/></w:r></w:p>'
    + '<w:p><w:r><w:t>Halaman kedua</w:t></w:r></w:p>'
    + '<w:sectPr><w:headerReference w:type="default" r:id="rId1"/>'
    + '<w:footerReference w:type="default" r:id="rId2"/>'
    + '<w:pgSz w:w="11906" w:h="16838"/>'
    + '<w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1418"/></w:sectPr>'
    + '</w:body></w:document>',
  'word/styles.xml': `<?xml version="1.0"?><w:styles ${W}>`
    + '<w:docDefaults><w:rPrDefault><w:rPr>'
    + '<w:rFonts w:ascii="Calibri"/><w:sz w:val="22"/></w:rPr></w:rPrDefault>'
    + '</w:docDefaults>'
    + '<w:style w:type="paragraph" w:styleId="Judul"><w:name w:val="Title"/>'
    + '<w:rPr><w:sz w:val="32"/><w:b/></w:rPr></w:style></w:styles>',
  'word/numbering.xml': `<?xml version="1.0"?><w:numbering ${W}>`
    + '<w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0">'
    + '<w:numFmt w:val="decimal"/></w:lvl></w:abstractNum>'
    + '<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>',
  'word/_rels/document.xml.rels':
    '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
    + '<Relationship Id="rId1" Type="x/header" Target="header1.xml"/>'
    + '<Relationship Id="rId2" Type="x/footer" Target="footer1.xml"/></Relationships>',
  'word/header1.xml': `<?xml version="1.0"?><w:hdr ${W}>`
    + '<w:p><w:pPr><w:jc w:val="center"/></w:pPr>'
    + '<w:r><w:t>KOP CONTOH INSTANSI</w:t></w:r></w:p></w:hdr>',
  'word/footer1.xml': `<?xml version="1.0"?><w:ftr ${W}>`
    + '<w:p><w:r><w:t>Kaki dokumen contoh</w:t></w:r></w:p></w:ftr>',
});
const html = docxKeHtml(docx, 'Pratinjau Contoh');
ok(html.includes('width:210mm') && html.includes('min-height:297mm'),
  'lembar putih A4 210x297mm');
ok(html.includes('padding:20mm 20mm 20mm 25mm'),
  'margin dari sectPr dokumen');
ok((html.match(/class="halaman"/g) || []).length === 2,
  'pisah halaman jadi dua lembar');
ok((html.match(/KOP CONTOH INSTANSI/g) || []).length === 2
  && (html.match(/Kaki dokumen contoh/g) || []).length === 2,
  'kop + kaki berulang tiap lembar');
ok(html.includes('font:11pt/1.5 "Calibri"'), 'font + ukuran bawaan dokumen');
ok(html.includes('font-size:16pt') && html.includes('judul-dokumen'),
  'gaya judul dari styles.xml');
ok(html.includes('text-align:justify') && html.includes('line-height:1.5')
  && html.includes('text-indent:12.5mm'), 'rata/spasi/indent paragraf');
ok(html.includes('<ol>') && html.includes('Butir satu'),
  'daftar bernomor dari numbering.xml');
ok(html.includes('colspan="2"') && html.includes('rowspan="2"')
  && html.includes('background:#D9E2F3') && html.includes('width:80mm'),
  'tabel gabung sel + arsir + lebar kolom');
ok(html.includes('@media print') && html.includes('@page{size:210mm 297mm'),
  'cetak A4 dari pratinjau');
ok(!/<script|href=|onclick=/i.test(html), 'tanpa skrip/tautan aktif');

const app = fs.readFileSync('public/app.js', 'utf8');
const css = fs.readFileSync('public/style.css', 'utf8');
ok(app.includes("APP_VERSION = 'v4.50'"), 'APP_VERSION v4.50');
ok(app.includes('docx-toolbar-v434') && app.includes("zoomDocxV434('pas')")
  && app.includes("zoomDocxV434(\\'+\\')") && app.includes("zoomDocxV434(\\'-\\')"),
  'toolbar zoom pas lebar/perbesar/perkecil');
ok(app.includes('sandbox="allow-same-origin"')
  && !app.includes('sandbox="allow-same-origin allow-scripts"'),
  'iframe tanpa skrip');
ok(app.includes("jenis === 'docx'") && app.includes('cetakPreviewFileV272')
  && app.includes('⬇ Download'), 'Cetak + Download asli tetap');
ok(css.includes('.docx-toolbar-v434')
  && css.includes('.preview-docx-v434'), 'gaya toolbar printout');
console.log(`\n${n}/${n} lulus`);
