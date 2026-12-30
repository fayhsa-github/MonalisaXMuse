// v4.24 — kepala Bukti hilang + pratinjau DOCX lokal.
// Kata Fayhsa 29 Des 2026 11:28 WIB.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { docxKeHtml } = require('../lib/docx-preview-v424.js');
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + i)); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
for (const f of ['public/app.js', 'server.js', 'lib/docx-preview-v424.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.50', app.includes("APP_VERSION = 'v4.74'"));
const awal = app.indexOf('function checklistTugasHTML(t)');
const akhir = app.indexOf('// v1.76 — Tugas Saya', awal);
const seg = app.slice(awal, akhir);
cek('kepala Bukti hilang, checklist thumbnail tetap',
  !seg.includes('bukti-kepala-v409')
  && !seg.includes('bukti-chip-baris-v423')
  && !seg.includes('bukti-berikut-v409')
  && !seg.includes('statusRingkas')
  && seg.includes('bukti-thumb-v423')
  && seg.includes('bukti-list-v409'));
cek('info tahap tetap kepala Detail + checkpoint',
  app.includes('detail-chip-v405 berikut')
  && app.includes('checkpointTimelineHTMLV405'));
cek('klien DOCX pratinjau isi + Download asli tetap',
  app.includes("return 'docx'")
  && app.includes("'preview=docx'")
  && app.includes('sandbox="" src="${sesi.docxUrl}"')
  && app.includes('href="${sesi.blobUrl}" download='));
cek('server DOCX sesudah gerbang hak akses unduh',
  server.indexOf('bolehDiskusiAnev(req.user, lDok, false)')
    < server.indexOf("req.query.preview")
  && server.includes('docxPreviewV424.docxKeHtml')
  && server.includes("Cache-Control', 'private, no-store'")
  && server.includes('Content-Security-Policy'));

// DOCX contoh buatan lokal (ZIP + XML), tanpa data asli.
function zip(entries) {
  const locals = [], centrals = [];
  let offset = 0;
  for (const [nama, isi] of entries) {
    const namaBuf = Buffer.from(nama);
    const data = Buffer.isBuffer(isi) ? isi : Buffer.from(isi);
    const padat = zlib.deflateRawSync(data);
    const lokal = Buffer.alloc(30);
    lokal.writeUInt32LE(0x04034b50, 0);
    lokal.writeUInt16LE(20, 4);
    lokal.writeUInt16LE(8, 8);
    lokal.writeUInt32LE(padat.length, 18);
    lokal.writeUInt32LE(data.length, 22);
    lokal.writeUInt16LE(namaBuf.length, 26);
    locals.push(lokal, namaBuf, padat);
    const pusat = Buffer.alloc(46);
    pusat.writeUInt32LE(0x02014b50, 0);
    pusat.writeUInt16LE(20, 4);
    pusat.writeUInt16LE(20, 6);
    pusat.writeUInt16LE(8, 10);
    pusat.writeUInt32LE(padat.length, 20);
    pusat.writeUInt32LE(data.length, 24);
    pusat.writeUInt16LE(namaBuf.length, 28);
    pusat.writeUInt32LE(offset, 42);
    centrals.push(pusat, namaBuf);
    offset += lokal.length + namaBuf.length + padat.length;
  }
  const dir = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(dir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, dir, eocd]);
}
const pngKecil = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=',
  'base64');
const dokumen = `<?xml version="1.0"?><w:document xmlns:w="urn:w" xmlns:r="urn:r" xmlns:a="urn:a"><w:body>
<w:p><w:pPr><w:pStyle w:val="Heading1"/><w:jc w:val="center"/></w:pPr><w:r><w:t>Laporan Litmas</w:t></w:r></w:p>
<w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Isi &lt;script&gt;aman&lt;/script&gt;</w:t></w:r><w:r><w:tab/></w:r><w:r><w:t>teks</w:t></w:r></w:p>
<w:p><w:pPr><w:numPr/></w:pPr><w:r><w:t>Butir satu</w:t></w:r></w:p>
<w:tbl><w:tr><w:tc><w:p><w:r><w:t>Sel tabel</w:t></w:r></w:p></w:tc></w:tr></w:tbl>
<w:p><w:r><a:blip r:embed="rId1"/></w:r></w:p>
</w:body></w:document>`;
const rels = `<?xml version="1.0"?><Relationships xmlns="urn:rel"><Relationship Id="rId1" Type="image" Target="media/gambar.png"/></Relationships>`;
const html = docxKeHtml(zip([
  ['word/document.xml', dokumen],
  ['word/_rels/document.xml.rels', rels],
  ['word/media/gambar.png', pngKecil],
]), 'Draft Litmas');
cek('DOCX jadi HTML judul/isi/daftar/tabel/gambar',
  html.includes('<h1 class="rata-center">Laporan Litmas</h1>')
  && html.includes('<strong>Isi &lt;script&gt;aman&lt;/script&gt;</strong>')
  && html.includes('<li>Butir satu</li>')
  && html.includes('<td><p>Sel tabel</p></td>')
  && html.includes('data:image/png;base64,'));
cek('HTML DOCX tanpa skrip aktif',
  !html.includes('<script>aman</script>')
  && html.includes("default-src 'none'"));
let ditolak = false;
try { docxKeHtml(Buffer.from('bukan docx')); } catch { ditolak = true; }
cek('bukan DOCX ditolak jujur', ditolak);
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
