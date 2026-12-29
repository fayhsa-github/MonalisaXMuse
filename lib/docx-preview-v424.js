'use strict';
// v4.24 — pratinjau DOCX lokal server (draft Litmas Detail/Bukti):
// DOCX dibaca sebagai ZIP/XML di proses Monalisa sendiri, diubah
// menjadi HTML aman untuk modal pratinjau. Berkas tidak dikirim
// ke layanan luar dan hasil konversi tidak disimpan. Hanya
// struktur dokumen yang ditampilkan; skrip/makro/tautan aktif
// dari dokumen tidak pernah dijalankan.
const zlib = require('zlib');

const BATAS = {
  berkas: 25 * 1024 * 1024,
  entri: 2000,
  totalTerbuka: 60 * 1024 * 1024,
  xml: 20 * 1024 * 1024,
  gambarSatuan: 3 * 1024 * 1024,
  gambarTotal: 8 * 1024 * 1024,
};

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
function decodeXml(s) {
  return String(s || '')
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => {
      const n = parseInt(h, 16);
      return n >= 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
    })
    .replace(/&#(\d+);/g, (_, d) => {
      const n = Number(d);
      return n >= 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
    })
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}
function attr(tag, nama) {
  const m = String(tag || '').match(new RegExp(
    '(?:^|\\s)' + nama.replace(':', '\\:') + '="([^"]*)"'));
  return m ? decodeXml(m[1]) : '';
}

// Pembaca ZIP minimal hanya-baca untuk DOCX: direktori pusat,
// metode simpan/deflate, batas jumlah dan ukuran anti zip-bomb.
function bacaZipDocx(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 22
      || buffer.length > BATAS.berkas) {
    throw new Error('Ukuran DOCX tidak didukung untuk pratinjau');
  }
  let eocd = -1;
  const awalCari = Math.max(0, buffer.length - 65557);
  for (let i = buffer.length - 22; i >= awalCari; i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('Berkas DOCX tidak valid');
  const jumlah = buffer.readUInt16LE(eocd + 10);
  const ukuranDir = buffer.readUInt32LE(eocd + 12);
  const offsetDir = buffer.readUInt32LE(eocd + 16);
  if (!jumlah || jumlah > BATAS.entri
      || offsetDir + ukuranDir > buffer.length) {
    throw new Error('Struktur DOCX tidak didukung untuk pratinjau');
  }
  const entri = new Map();
  let pos = offsetDir;
  let totalTerbuka = 0;
  for (let i = 0; i < jumlah; i++) {
    if (pos + 46 > buffer.length
        || buffer.readUInt32LE(pos) !== 0x02014b50) {
      throw new Error('Struktur DOCX tidak valid');
    }
    const metode = buffer.readUInt16LE(pos + 10);
    const ukuranPadat = buffer.readUInt32LE(pos + 20);
    const ukuranTerbuka = buffer.readUInt32LE(pos + 24);
    const panjangNama = buffer.readUInt16LE(pos + 28);
    const panjangExtra = buffer.readUInt16LE(pos + 30);
    const panjangKomentar = buffer.readUInt16LE(pos + 32);
    const offsetLokal = buffer.readUInt32LE(pos + 42);
    const nama = buffer.toString('utf8', pos + 46,
      pos + 46 + panjangNama).replace(/\\/g, '/');
    totalTerbuka += ukuranTerbuka;
    if (totalTerbuka > BATAS.totalTerbuka) {
      throw new Error('Isi DOCX terlalu besar untuk pratinjau');
    }
    // Hanya nama internal yang dikenal yang nanti dibaca;
    // nama bertraversal tidak pernah dipakai sebagai path.
    if (nama && !nama.startsWith('/') && !nama.split('/').includes('..')) {
      entri.set(nama, { metode, ukuranPadat, ukuranTerbuka, offsetLokal });
    }
    pos += 46 + panjangNama + panjangExtra + panjangKomentar;
  }
  return {
    ada: nama => entri.has(nama),
    baca(nama, batas) {
      const e = entri.get(nama);
      if (!e) return null;
      if (e.ukuranTerbuka > (batas || BATAS.xml)) {
        throw new Error('Bagian DOCX terlalu besar untuk pratinjau');
      }
      const p = e.offsetLokal;
      if (p + 30 > buffer.length
          || buffer.readUInt32LE(p) !== 0x04034b50) {
        throw new Error('Struktur DOCX tidak valid');
      }
      const panjangNama = buffer.readUInt16LE(p + 26);
      const panjangExtra = buffer.readUInt16LE(p + 28);
      const mulai = p + 30 + panjangNama + panjangExtra;
      const padat = buffer.subarray(mulai, mulai + e.ukuranPadat);
      if (padat.length !== e.ukuranPadat) {
        throw new Error('Berkas DOCX terpotong');
      }
      let hasil;
      if (e.metode === 0) hasil = Buffer.from(padat);
      else if (e.metode === 8) {
        hasil = zlib.inflateRawSync(padat, {
          maxOutputLength: Math.max(1, e.ukuranTerbuka),
        });
      } else {
        throw new Error('Kompresi DOCX tidak didukung untuk pratinjau');
      }
      if (hasil.length !== e.ukuranTerbuka) {
        throw new Error('Isi DOCX tidak utuh');
      }
      return hasil;
    },
  };
}

function relasiGambar(zip) {
  const peta = new Map();
  const xmlBuf = zip.baca('word/_rels/document.xml.rels');
  if (!xmlBuf) return peta;
  const xml = xmlBuf.toString('utf8');
  for (const m of xml.matchAll(/<Relationship\b[^>]*>/g)) {
    const id = attr(m[0], 'Id');
    const target = attr(m[0], 'Target').replace(/\\/g, '/');
    const mode = attr(m[0], 'TargetMode');
    if (!id || !target || mode === 'External') continue;
    const nama = target.startsWith('/')
      ? target.slice(1)
      : ('word/' + target).replace(/word\/\.\//g, 'word/');
    if (!nama.split('/').includes('..')) peta.set(id, nama);
  }
  return peta;
}

function buatPengambilGambar(zip) {
  const rel = relasiGambar(zip);
  let total = 0;
  const cache = new Map();
  return id => {
    if (!id || !rel.has(id)) return '';
    if (cache.has(id)) return cache.get(id);
    let hasil = '';
    try {
      const nama = rel.get(id);
      const ext = (nama.match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase();
      const mime = { png: 'image/png', jpg: 'image/jpeg',
        jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp',
        bmp: 'image/bmp' }[ext];
      if (mime) {
        const buf = zip.baca(nama, BATAS.gambarSatuan);
        if (buf && total + buf.length <= BATAS.gambarTotal) {
          total += buf.length;
          hasil = 'data:' + mime + ';base64,' + buf.toString('base64');
        }
      }
    } catch (e) { hasil = ''; }
    cache.set(id, hasil);
    return hasil;
  };
}

function isiRun(runXml, ambilGambar) {
  const props = (runXml.match(/<w:rPr>[\s\S]*?<\/w:rPr>/) || [''])[0];
  const tebal = /<w:b(?:\s[^>]*)?\/>/.test(props)
    && !/<w:b[^>]*w:val="(?:0|false|off)"/i.test(props);
  const miring = /<w:i(?:\s[^>]*)?\/>/.test(props)
    && !/<w:i[^>]*w:val="(?:0|false|off)"/i.test(props);
  const garisBawah = /<w:u\b[^>]*>/.test(props)
    && !/<w:u[^>]*w:val="none"/i.test(props);
  const coret = /<w:strike(?:\s[^>]*)?\/>/.test(props);
  let isi = '';
  const pola = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\s*\/>|<w:br\b[^>]*\/>|<w:cr\s*\/>|<a:blip\b[^>]*\/>|<v:imagedata\b[^>]*\/>/g;
  for (const m of runXml.matchAll(pola)) {
    if (m[1] !== undefined) isi += esc(decodeXml(m[1]));
    else if (/^<w:tab/.test(m[0])) isi += '<span class="tab"></span>';
    else if (/^<w:(?:br|cr)/.test(m[0])) {
      isi += /w:type="page"/.test(m[0])
        ? '<span class="pisah-halaman"></span>' : '<br>';
    } else {
      const id = attr(m[0], 'r:embed') || attr(m[0], 'r:id');
      const src = ambilGambar(id);
      if (src) isi += '<img src="' + src + '" alt="Gambar dalam dokumen">';
    }
  }
  if (!isi) return '';
  if (coret) isi = '<s>' + isi + '</s>';
  if (garisBawah) isi = '<u>' + isi + '</u>';
  if (miring) isi = '<em>' + isi + '</em>';
  if (tebal) isi = '<strong>' + isi + '</strong>';
  return isi;
}

function isiParagraf(pXml, ambilGambar) {
  // Tautan hanya teksnya; alamat luar tidak dijadikan tautan aktif.
  let isi = '';
  for (const m of pXml.matchAll(/<w:r\b[^>]*>[\s\S]*?<\/w:r>/g)) {
    isi += isiRun(m[0], ambilGambar);
  }
  return isi;
}

function paragrafHtml(pXml, ambilGambar) {
  const props = (pXml.match(/<w:pPr>[\s\S]*?<\/w:pPr>/) || [''])[0];
  const gaya = attr((props.match(/<w:pStyle\b[^>]*\/>/) || [''])[0], 'w:val');
  const rata = attr((props.match(/<w:jc\b[^>]*\/>/) || [''])[0], 'w:val');
  const isi = isiParagraf(pXml, ambilGambar);
  const kelas = ['center', 'right', 'both', 'distribute'].includes(rata)
    ? ' class="rata-' + (rata === 'both' || rata === 'distribute'
      ? 'justify' : rata) + '"' : '';
  const heading = String(gaya || '').match(/^(?:Heading|Judul)\s*([1-6])$/i);
  if (heading) {
    const n = heading[1];
    return { html: '<h' + n + kelas + '>' + (isi || '&nbsp;')
      + '</h' + n + '>', daftar: false };
  }
  if (/^(?:Title|JudulDokumen)$/i.test(gaya || '')) {
    return { html: '<h1 class="judul-dokumen"' + kelas.slice(0, 0)
      + '>' + (isi || '&nbsp;') + '</h1>', daftar: false };
  }
  const daftar = /<w:numPr\b/.test(props);
  if (daftar) return { html: '<li' + kelas + '>' + (isi || '&nbsp;')
    + '</li>', daftar: true };
  return { html: '<p' + kelas + '>' + (isi || '&nbsp;') + '</p>',
    daftar: false };
}

function tabelHtml(tblXml, ambilGambar) {
  const baris = [];
  for (const tr of tblXml.matchAll(/<w:tr\b[^>]*>([\s\S]*?)<\/w:tr>/g)) {
    const sel = [];
    for (const tc of tr[1].matchAll(/<w:tc>([\s\S]*?)<\/w:tc>/g)) {
      const isiSel = [];
      let dalamDaftar = false;
      for (const p of tc[1].matchAll(/<w:p\b[^>]*>[\s\S]*?<\/w:p>|<w:p\b[^>]*\/>/g)) {
        const hasil = paragrafHtml(p[0], ambilGambar);
        if (hasil.daftar && !dalamDaftar) { isiSel.push('<ul>'); dalamDaftar = true; }
        if (!hasil.daftar && dalamDaftar) { isiSel.push('</ul>'); dalamDaftar = false; }
        isiSel.push(hasil.html);
      }
      if (dalamDaftar) isiSel.push('</ul>');
      sel.push('<td>' + (isiSel.join('') || '&nbsp;') + '</td>');
    }
    if (sel.length) baris.push('<tr>' + sel.join('') + '</tr>');
  }
  return baris.length
    ? '<div class="tabel-wrap"><table>' + baris.join('') + '</table></div>'
    : '';
}

function badanHtml(xml, ambilGambar) {
  const badan = (xml.match(/<w:body>([\s\S]*?)<\/w:body>/) || [])[1] || xml;
  const hasil = [];
  let dalamDaftar = false;
  const pola = /<w:tbl>[\s\S]*?<\/w:tbl>|<w:p\b[^>]*>[\s\S]*?<\/w:p>|<w:p\b[^>]*\/>/g;
  for (const m of badan.matchAll(pola)) {
    if (/^<w:tbl>/.test(m[0])) {
      if (dalamDaftar) { hasil.push('</ul>'); dalamDaftar = false; }
      hasil.push(tabelHtml(m[0], ambilGambar));
      continue;
    }
    const p = paragrafHtml(m[0], ambilGambar);
    if (p.daftar && !dalamDaftar) { hasil.push('<ul>'); dalamDaftar = true; }
    if (!p.daftar && dalamDaftar) { hasil.push('</ul>'); dalamDaftar = false; }
    hasil.push(p.html);
  }
  if (dalamDaftar) hasil.push('</ul>');
  return hasil.join('\n');
}

function docxKeHtml(buffer, judul) {
  const zip = bacaZipDocx(buffer);
  const dokumen = zip.baca('word/document.xml');
  if (!dokumen) throw new Error('Isi DOCX tidak ditemukan');
  const isi = badanHtml(dokumen.toString('utf8'), buatPengambilGambar(zip));
  if (!isi.replace(/<[^>]+>|&nbsp;/g, '').trim()) {
    throw new Error('Isi DOCX kosong');
  }
  return '<!doctype html><html lang="id"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'">'
    + '<title>' + esc(judul || 'Pratinjau DOCX') + '</title><style>'
    + 'body{margin:0;background:#e8edf3;color:#17233b;font:15px/1.65 Georgia,"Times New Roman",serif}'
    + '.kertas{box-sizing:border-box;max-width:820px;min-height:100vh;margin:0 auto;background:#fff;padding:48px 56px;box-shadow:0 2px 18px #0002}'
    + 'p{margin:0 0 10px;overflow-wrap:anywhere}h1,h2,h3,h4,h5,h6{font-family:Arial,sans-serif;line-height:1.3;margin:22px 0 10px}'
    + 'h1{font-size:24px}h2{font-size:20px}h3{font-size:17px}.judul-dokumen{text-align:center}'
    + '.rata-center{text-align:center}.rata-right{text-align:right}.rata-justify{text-align:justify}'
    + 'ul{margin:0 0 12px;padding-left:28px}li{margin:0 0 6px}.tab{display:inline-block;width:36px}'
    + 'img{max-width:100%;height:auto}.tabel-wrap{overflow-x:auto;margin:12px 0}'
    + 'table{border-collapse:collapse;width:100%;font-size:14px}td{border:1px solid #9aa7b8;padding:7px 9px;vertical-align:top}'
    + 'td p{margin:0 0 5px}.pisah-halaman{display:block;border-top:2px dashed #b7c2d0;margin:28px 0}'
    + '@media(max-width:640px){.kertas{padding:28px 20px}body{font-size:14.5px}}'
    + '</style></head><body><main class="kertas">' + isi
    + '</main></body></html>';
}

module.exports = { docxKeHtml, bacaZipDocx };
