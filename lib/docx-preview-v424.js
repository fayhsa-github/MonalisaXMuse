'use strict';
// v4.24 + v4.34 — pratinjau DOCX lokal server tampilan printout:
// DOCX dibaca sebagai ZIP/XML di proses Monalisa sendiri, diubah
// menjadi halaman putih A4 (ukuran + margin + kop/header-footer +
// gaya huruf + lebar kolom tabel dari dokumennya) seperti hasil
// cetak. Berkas tidak dikirim ke layanan luar, hasil konversi
// tidak disimpan. Skrip/makro/tautan aktif dokumen tidak pernah
// dijalankan; hanya struktur + gaya tampilan yang dibaca.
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
const twipKeMm = v => Math.round((Number(v) / 56.7) * 10) / 10;
const twipKePt = v => Math.round((Number(v) / 20) * 10) / 10;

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

function petaRelasi(zip) {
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

function buatPengambilGambar(zip, rel) {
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

// ---- gaya dokumen (styles.xml) + bawaan ----
function gayaRunDariRPr(props) {
  const g = {};
  if (!props) return g;
  const sz = attr((props.match(/<w:sz\b[^>]*\/>/) || [''])[0], 'w:val');
  if (sz && Number(sz) > 0) g.ukuranPt = Number(sz) / 2;
  const font = (props.match(/<w:rFonts\b[^>]*\/>/) || [''])[0];
  const namaFont = attr(font, 'w:ascii') || attr(font, 'w:hAnsi');
  if (namaFont && /^[\w .'-]{1,60}$/.test(namaFont)) g.font = namaFont;
  const warna = attr((props.match(/<w:color\b[^>]*\/>/) || [''])[0], 'w:val');
  if (/^[0-9a-fA-F]{6}$/.test(warna) && warna.toLowerCase() !== 'auto') {
    g.warna = '#' + warna;
  }
  const mati = re => re.test(props);
  g.tebal = /<w:b(?:\s[^>]*)?\/>/.test(props)
    && !mati(/<w:b[^>]*w:val="(?:0|false|off)"/i);
  g.miring = /<w:i(?:\s[^>]*)?\/>/.test(props)
    && !mati(/<w:i[^>]*w:val="(?:0|false|off)"/i);
  g.garisBawah = /<w:u\b[^>]*>/.test(props)
    && !mati(/<w:u[^>]*w:val="none"/i);
  g.coret = /<w:strike(?:\s[^>]*)?\/>/.test(props)
    && !mati(/<w:strike[^>]*w:val="(?:0|false|off)"/i);
  const vert = attr((props.match(/<w:vertAlign\b[^>]*\/>/) || [''])[0], 'w:val');
  if (vert === 'superscript') g.vert = 'super';
  if (vert === 'subscript') g.vert = 'sub';
  if (/<w:caps(?:\s[^>]*)?\/>/.test(props)) g.kapital = true;
  if (/<w:smallCaps(?:\s[^>]*)?\/>/.test(props)) g.kapitalKecil = true;
  return g;
}
function gayaParagrafDariPPr(props) {
  const g = {};
  if (!props) return g;
  const rata = attr((props.match(/<w:jc\b[^>]*\/>/) || [''])[0], 'w:val');
  if (['center', 'right', 'both', 'distribute', 'left'].includes(rata)) {
    g.rata = (rata === 'both' || rata === 'distribute') ? 'justify' : rata;
  }
  const sp = (props.match(/<w:spacing\b[^>]*\/>/) || [''])[0];
  if (sp) {
    const sebelum = attr(sp, 'w:before'), sesudah = attr(sp, 'w:after');
    const baris = attr(sp, 'w:line'), aturan = attr(sp, 'w:lineRule');
    if (sebelum !== '') g.sebelumPt = twipKePt(sebelum);
    if (sesudah !== '') g.sesudahPt = twipKePt(sesudah);
    if (baris) {
      g.tinggiBaris = aturan === 'exact' || aturan === 'atLeast'
        ? twipKePt(baris) + 'pt'
        : String(Math.round((Number(baris) / 240) * 100) / 100);
    }
  }
  const ind = (props.match(/<w:ind\b[^>]*\/>/) || [''])[0];
  if (ind) {
    const kiri = attr(ind, 'w:left') || attr(ind, 'w:start');
    const kanan = attr(ind, 'w:right') || attr(ind, 'w:end');
    const awal = attr(ind, 'w:firstLine');
    const gantung = attr(ind, 'w:hanging');
    if (kiri) g.indentKiriMm = twipKeMm(kiri);
    if (kanan) g.indentKananMm = twipKeMm(kanan);
    if (awal) g.indentAwalMm = twipKeMm(awal);
    else if (gantung) g.indentAwalMm = -twipKeMm(gantung);
  }
  if (/<w:pageBreakBefore(?:\s[^>]*)?\/>/.test(props)) g.pisahSebelum = true;
  const numPr = (props.match(/<w:numPr>[\s\S]*?<\/w:numPr>/) || [''])[0];
  if (numPr) {
    g.daftarId = attr((numPr.match(/<w:numId\b[^>]*\/>/) || [''])[0], 'w:val');
    g.daftarLevel = Number(attr(
      (numPr.match(/<w:ilvl\b[^>]*\/>/) || [''])[0], 'w:val') || 0);
  }
  return g;
}
function bacaGaya(zip) {
  const gaya = new Map();
  let bawaanRun = {}, bawaanPar = {};
  const buf = zip.baca('word/styles.xml');
  if (buf) {
    const xml = buf.toString('utf8');
    const dd = (xml.match(/<w:docDefaults>[\s\S]*?<\/w:docDefaults>/) || [''])[0];
    bawaanRun = gayaRunDariRPr(
      (dd.match(/<w:rPrDefault>[\s\S]*?<\/w:rPrDefault>/) || [''])[0]);
    bawaanPar = gayaParagrafDariPPr(
      (dd.match(/<w:pPrDefault>[\s\S]*?<\/w:pPrDefault>/) || [''])[0]);
    for (const m of xml.matchAll(/<w:style\b[^>]*>[\s\S]*?<\/w:style>/g)) {
      const kepala = (m[0].match(/<w:style\b[^>]*>/) || [''])[0];
      const id = attr(kepala, 'w:styleId');
      if (!id) continue;
      gaya.set(id, {
        nama: attr((m[0].match(/<w:name\b[^>]*\/>/) || [''])[0], 'w:val'),
        induk: attr((m[0].match(/<w:basedOn\b[^>]*\/>/) || [''])[0], 'w:val'),
        run: gayaRunDariRPr((m[0].match(/<w:rPr>[\s\S]*?<\/w:rPr>/) || [''])[0]),
        par: gayaParagrafDariPPr((m[0].match(/<w:pPr>[\s\S]*?<\/w:pPr>/) || [''])[0]),
      });
    }
  }
  // Rantai basedOn diwarisi, gaya sendiri menimpa.
  const waris = (id, kunci, kedalaman) => {
    if (!id || kedalaman > 8 || !gaya.has(id)) return {};
    const g = gaya.get(id);
    return { ...waris(g.induk, kunci, kedalaman + 1), ...g[kunci] };
  };
  return {
    bawaanRun, bawaanPar,
    runGaya: id => waris(id, 'run', 0),
    parGaya: id => waris(id, 'par', 0),
    namaGaya: id => (gaya.get(id) || {}).nama || id || '',
  };
}
function bacaPenomoran(zip) {
  const format = new Map(); // numId -> {level: format}
  const buf = zip.baca('word/numbering.xml');
  if (!buf) return format;
  const xml = buf.toString('utf8');
  const abstrak = new Map();
  for (const m of xml.matchAll(/<w:abstractNum\b[^>]*>[\s\S]*?<\/w:abstractNum>/g)) {
    const id = attr((m[0].match(/<w:abstractNum\b[^>]*>/) || [''])[0],
      'w:abstractNumId');
    const perLevel = {};
    for (const lv of m[0].matchAll(/<w:lvl\b[^>]*>[\s\S]*?<\/w:lvl>/g)) {
      const ilvl = attr((lv[0].match(/<w:lvl\b[^>]*>/) || [''])[0], 'w:ilvl');
      perLevel[ilvl || '0'] = attr(
        (lv[0].match(/<w:numFmt\b[^>]*\/>/) || [''])[0], 'w:val') || 'bullet';
    }
    if (id) abstrak.set(id, perLevel);
  }
  for (const m of xml.matchAll(/<w:num\b[^>]*>[\s\S]*?<\/w:num>/g)) {
    const id = attr((m[0].match(/<w:num\b[^>]*>/) || [''])[0], 'w:numId');
    const abs = attr((m[0].match(/<w:abstractNumId\b[^>]*\/>/) || [''])[0], 'w:val');
    if (id && abstrak.has(abs)) format.set(id, abstrak.get(abs));
  }
  return format;
}

function cssRun(g) {
  const c = [];
  if (g.font) c.push('font-family:"' + g.font + '",serif');
  if (g.ukuranPt) c.push('font-size:' + g.ukuranPt + 'pt');
  if (g.warna) c.push('color:' + g.warna);
  if (g.kapital) c.push('text-transform:uppercase');
  if (g.kapitalKecil) c.push('font-variant:small-caps');
  return c.join(';');
}
function cssParagraf(g) {
  const c = [];
  if (g.rata) c.push('text-align:' + g.rata);
  if (g.sebelumPt != null) c.push('margin-top:' + g.sebelumPt + 'pt');
  if (g.sesudahPt != null) c.push('margin-bottom:' + g.sesudahPt + 'pt');
  if (g.tinggiBaris) c.push('line-height:' + g.tinggiBaris);
  if (g.indentKiriMm) c.push('margin-left:' + g.indentKiriMm + 'mm');
  if (g.indentKananMm) c.push('margin-right:' + g.indentKananMm + 'mm');
  if (g.indentAwalMm) c.push('text-indent:' + g.indentAwalMm + 'mm');
  return c.join(';');
}

function isiRun(runXml, ctx, gayaParRun) {
  const props = (runXml.match(/<w:rPr>[\s\S]*?<\/w:rPr>/) || [''])[0];
  const gayaId = attr((props.match(/<w:rStyle\b[^>]*\/>/) || [''])[0], 'w:val');
  const g = { ...ctx.gaya.bawaanRun, ...gayaParRun,
    ...ctx.gaya.runGaya(gayaId), ...gayaRunDariRPr(props) };
  const extent = (runXml.match(/<wp:extent\b[^>]*\/>/) || [''])[0];
  const lebarGambar = extent
    ? Math.round(Number(attr(extent, 'cx') || 0) / 9525) : 0;
  let isi = '';
  const pola = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\s*\/>|<w:br\b[^>]*\/>|<w:cr\s*\/>|<w:lastRenderedPageBreak\s*\/>|<a:blip\b[^>]*\/>|<v:imagedata\b[^>]*\/>/g;
  for (const m of runXml.matchAll(pola)) {
    if (m[1] !== undefined) isi += esc(decodeXml(m[1]));
    else if (/^<w:tab/.test(m[0])) isi += '<span class="tab"></span>';
    else if (/lastRenderedPageBreak/.test(m[0])) continue;
    else if (/^<w:(?:br|cr)/.test(m[0])) {
      isi += /w:type="page"/.test(m[0])
        ? '<span class="pisah-halaman"></span>' : '<br>';
    } else {
      const id = attr(m[0], 'r:embed') || attr(m[0], 'r:id');
      const src = ctx.ambilGambar(id);
      if (src) {
        isi += '<img src="' + src + '" alt="Gambar dalam dokumen"'
          + (lebarGambar > 24 ? ' style="width:' + lebarGambar + 'px"' : '')
          + '>';
      }
    }
  }
  if (!isi) return '';
  if (g.vert === 'super') isi = '<sup>' + isi + '</sup>';
  if (g.vert === 'sub') isi = '<sub>' + isi + '</sub>';
  if (g.coret) isi = '<s>' + isi + '</s>';
  if (g.garisBawah) isi = '<u>' + isi + '</u>';
  if (g.miring) isi = '<em>' + isi + '</em>';
  if (g.tebal) isi = '<strong>' + isi + '</strong>';
  const css = cssRun(g);
  if (css) isi = '<span style="' + esc(css) + '">' + isi + '</span>';
  return isi;
}

function isiParagraf(pXml, ctx, gayaParRun) {
  let isi = '';
  for (const m of pXml.matchAll(/<w:r\b[^>]*>[\s\S]*?<\/w:r>/g)) {
    isi += isiRun(m[0], ctx, gayaParRun);
  }
  return isi;
}

function paragrafHtml(pXml, ctx) {
  const props = (pXml.match(/<w:pPr>[\s\S]*?<\/w:pPr>/) || [''])[0];
  const gayaId = attr((props.match(/<w:pStyle\b[^>]*\/>/) || [''])[0], 'w:val');
  const namaGaya = ctx.gaya.namaGaya(gayaId);
  const gPar = { ...ctx.gaya.bawaanPar, ...ctx.gaya.parGaya(gayaId),
    ...gayaParagrafDariPPr(props) };
  const gayaParRun = ctx.gaya.runGaya(gayaId);
  const isi = isiParagraf(pXml, ctx, gayaParRun);
  const css = cssParagraf(gPar);
  const gayaAttr = css ? ' style="' + esc(css) + '"' : '';
  const pisah = gPar.pisahSebelum
    ? '<span class="pisah-halaman"></span>' : '';
  const heading = String(namaGaya || gayaId || '')
    .match(/^(?:Heading|Judul)\s*([1-6])$/i);
  if (heading) {
    const n = heading[1];
    return { html: pisah + '<h' + n + gayaAttr + '>' + (isi || '&nbsp;')
      + '</h' + n + '>', daftar: null };
  }
  if (/^(?:Title|JudulDokumen)$/i.test(namaGaya || gayaId || '')) {
    return { html: pisah + '<h1 class="judul-dokumen"' + gayaAttr + '>'
      + (isi || '&nbsp;') + '</h1>', daftar: null };
  }
  if (gPar.daftarId != null && gPar.daftarId !== ''
      && gPar.daftarId !== '0') {
    const fmt = ((ctx.penomoran.get(String(gPar.daftarId)) || {})
      [String(gPar.daftarLevel || 0)]) || 'bullet';
    const jenis = fmt === 'bullet' ? 'ul'
      : (fmt === 'lowerLetter' ? 'ol-a'
        : (fmt === 'upperLetter' ? 'ol-A'
          : (fmt === 'lowerRoman' ? 'ol-i'
            : (fmt === 'upperRoman' ? 'ol-I' : 'ol'))));
    return { html: pisah + '<li' + gayaAttr + '>' + (isi || '&nbsp;')
      + '</li>', daftar: jenis + ':' + (gPar.daftarLevel || 0) };
  }
  return { html: pisah + '<p' + gayaAttr + '>' + (isi || '&nbsp;') + '</p>',
    daftar: null };
}

function batasSelCss(tcPr, tblBorders) {
  const sisi = ['top', 'left', 'bottom', 'right'];
  const css = [];
  for (const s of sisi) {
    const b = (tcPr.match(new RegExp('<w:' + s + '\\b[^>]*\\/>')) || [''])[0]
      || (tblBorders[s] || '');
    if (!b) continue;
    const val = attr(b, 'w:val');
    if (!val || val === 'nil' || val === 'none') {
      css.push('border-' + s + ':none'); continue;
    }
    const sz = Math.max(0.5, Number(attr(b, 'w:sz') || 4) / 8);
    const warna = attr(b, 'w:color');
    const gayaGaris = val === 'double' ? 'double'
      : (val === 'dashed' ? 'dashed' : (val === 'dotted' ? 'dotted' : 'solid'));
    css.push('border-' + s + ':' + sz + 'pt ' + gayaGaris + ' '
      + (/^[0-9a-fA-F]{6}$/.test(warna) ? '#' + warna : '#000'));
  }
  return css;
}

function tabelHtml(tblXml, ctx) {
  const tblPr = (tblXml.match(/<w:tblPr>[\s\S]*?<\/w:tblPr>/) || [''])[0];
  const tblBorders = {};
  const bordersXml = (tblPr.match(/<w:tblBorders>[\s\S]*?<\/w:tblBorders>/) || [''])[0];
  for (const s of ['top', 'left', 'bottom', 'right', 'insideH', 'insideV']) {
    tblBorders[s] = (bordersXml.match(
      new RegExp('<w:' + s + '\\b[^>]*\\/>')) || [''])[0];
  }
  const kolom = [...tblXml.matchAll(/<w:gridCol\b[^>]*\/>/g)]
    .map(m => twipKeMm(attr(m[0], 'w:w')));
  const lebarTbl = attr((tblPr.match(/<w:tblW\b[^>]*\/>/) || [''])[0], 'w:w');
  const rataTbl = attr((tblPr.match(/<w:jc\b[^>]*\/>/) || [''])[0], 'w:val');
  // Baris mentah dulu: vMerge butuh hitung rowspan.
  const barisMentah = [];
  for (const tr of tblXml.matchAll(/<w:tr\b[^>]*>([\s\S]*?)<\/w:tr>/g)) {
    const trPr = (tr[1].match(/<w:trPr>[\s\S]*?<\/w:trPr>/) || [''])[0];
    const selMentah = [];
    for (const tc of tr[1].matchAll(/<w:tc>([\s\S]*?)<\/w:tc>/g)) {
      const tcPr = (tc[1].match(/<w:tcPr>[\s\S]*?<\/w:tcPr>/) || [''])[0];
      const vMerge = (tcPr.match(/<w:vMerge\b[^>]*\/>/) || [''])[0];
      selMentah.push({
        xml: tc[1], tcPr,
        gridSpan: Math.max(1, Number(attr(
          (tcPr.match(/<w:gridSpan\b[^>]*\/>/) || [''])[0], 'w:val') || 1)),
        vMergeMulai: !!vMerge && attr(vMerge, 'w:val') === 'restart',
        vMergeLanjut: !!vMerge && attr(vMerge, 'w:val') !== 'restart',
      });
    }
    if (selMentah.length) {
      barisMentah.push({ sel: selMentah,
        kepala: /<w:tblHeader(?:\s[^>]*)?\/>/.test(trPr) });
    }
  }
  const baris = barisMentah.map((b, i) => {
    let kolomIdx = 0;
    const sel = [];
    for (const s of b.sel) {
      const idx = kolomIdx; kolomIdx += s.gridSpan;
      if (s.vMergeLanjut) continue;
      let rowspan = 1;
      if (s.vMergeMulai) {
        for (let j = i + 1; j < barisMentah.length; j++) {
          let k = 0, ketemu = null;
          for (const sj of barisMentah[j].sel) {
            if (k === idx) { ketemu = sj; break; }
            k += sj.gridSpan;
          }
          if (ketemu && ketemu.vMergeLanjut) rowspan++;
          else break;
        }
      }
      const isiSel = [];
      let daftarTerbuka = null;
      for (const p of s.xml.matchAll(/<w:p\b[^>]*>[\s\S]*?<\/w:p>|<w:p\b[^>]*\/>/g)) {
        const hasil = paragrafHtml(p[0], ctx);
        daftarTerbuka = bukaTutupDaftar(isiSel, daftarTerbuka, hasil.daftar);
        isiSel.push(hasil.html);
      }
      if (daftarTerbuka) isiSel.push(tutupDaftar(daftarTerbuka));
      const css = batasSelCss(s.tcPr, {
        top: tblBorders.insideH || tblBorders.top,
        bottom: tblBorders.insideH || tblBorders.bottom,
        left: tblBorders.insideV || tblBorders.left,
        right: tblBorders.insideV || tblBorders.right,
      });
      const shd = attr((s.tcPr.match(/<w:shd\b[^>]*\/>/) || [''])[0], 'w:fill');
      if (/^[0-9a-fA-F]{6}$/.test(shd) && shd.toLowerCase() !== 'auto') {
        css.push('background:#' + shd);
      }
      const vAlign = attr((s.tcPr.match(/<w:vAlign\b[^>]*\/>/) || [''])[0], 'w:val');
      if (['center', 'bottom'].includes(vAlign)) {
        css.push('vertical-align:' + (vAlign === 'center' ? 'middle' : 'bottom'));
      }
      const mar = (s.tcPr.match(/<w:tcMar>[\s\S]*?<\/w:tcMar>/) || [''])[0];
      if (mar) {
        for (const [sisi, nama] of [['top', 'top'], ['left', 'left'],
          ['bottom', 'bottom'], ['right', 'right']]) {
          const v = attr((mar.match(
            new RegExp('<w:' + sisi + '\\b[^>]*\\/>')) || [''])[0], 'w:w');
          if (v) css.push('padding-' + nama + ':' + twipKeMm(v) + 'mm');
        }
      }
      const tag = b.kepala ? 'th' : 'td';
      sel.push('<' + tag
        + (s.gridSpan > 1 ? ' colspan="' + s.gridSpan + '"' : '')
        + (rowspan > 1 ? ' rowspan="' + rowspan + '"' : '')
        + (css.length ? ' style="' + esc(css.join(';')) + '"' : '')
        + '>' + (isiSel.join('') || '&nbsp;') + '</' + tag + '>');
    }
    return '<tr>' + sel.join('') + '</tr>';
  });
  if (!baris.length) return '';
  const colgroup = kolom.length
    ? '<colgroup>' + kolom.map(k => '<col style="width:' + k + 'mm">').join('')
      + '</colgroup>' : '';
  const cssTbl = [];
  if (lebarTbl && Number(lebarTbl) > 0) {
    cssTbl.push('width:' + twipKeMm(lebarTbl) + 'mm');
  }
  if (rataTbl === 'center') cssTbl.push('margin-left:auto;margin-right:auto');
  if (rataTbl === 'right') cssTbl.push('margin-left:auto');
  return '<table' + (cssTbl.length
    ? ' style="' + esc(cssTbl.join(';')) + '"' : '')
    + '>' + colgroup + baris.join('') + '</table>';
}

function bukaTutupDaftar(hasil, terbuka, daftarBaru) {
  if (daftarBaru === terbuka) return terbuka;
  if (terbuka) hasil.push(tutupDaftar(terbuka));
  if (daftarBaru) {
    const [jenis] = daftarBaru.split(':');
    const tag = jenis.startsWith('ol') ? 'ol' : 'ul';
    const type = jenis.includes('-') ? ' type="' + jenis.split('-')[1] + '"' : '';
    hasil.push('<' + tag + type + '>');
  }
  return daftarBaru;
}
function tutupDaftar(terbuka) {
  return terbuka && terbuka.startsWith('ol') ? '</ol>' : '</ul>';
}

function badanHtml(xml, ctx, akar) {
  const polaAkar = akar
    ? new RegExp('<w:' + akar + '\\b[^>]*>([\\s\\S]*?)</w:' + akar + '>')
    : /<w:body>([\s\S]*?)<\/w:body>/;
  const badan = (xml.match(polaAkar) || [])[1] || xml;
  const hasil = [];
  let daftarTerbuka = null;
  const pola = /<w:tbl>[\s\S]*?<\/w:tbl>|<w:p\b[^>]*>[\s\S]*?<\/w:p>|<w:p\b[^>]*\/>/g;
  for (const m of badan.matchAll(pola)) {
    if (/^<w:tbl>/.test(m[0])) {
      daftarTerbuka = bukaTutupDaftar(hasil, daftarTerbuka, null);
      hasil.push(tabelHtml(m[0], ctx));
      continue;
    }
    const p = paragrafHtml(m[0], ctx);
    daftarTerbuka = bukaTutupDaftar(hasil, daftarTerbuka, p.daftar);
    hasil.push(p.html);
  }
  if (daftarTerbuka) hasil.push(tutupDaftar(daftarTerbuka));
  return hasil.join('\n');
}

function bagianHalaman(zip, rel, ctx, sectPr, jenis) {
  // kop (header) + kaki (footer) dari sectPr; bawaan/default saja.
  const ref = [...sectPr.matchAll(
    new RegExp('<w:' + jenis + 'Reference\\b[^>]*\\/>', 'g'))]
    .map(m => m[0])
    .find(t => !attr(t, 'w:type') || attr(t, 'w:type') === 'default');
  if (!ref) return '';
  const nama = rel.get(attr(ref, 'r:id'));
  if (!nama || !zip.ada(nama)) return '';
  try {
    const buf = zip.baca(nama);
    if (!buf) return '';
    return badanHtml(buf.toString('utf8'), ctx,
      jenis === 'header' ? 'hdr' : 'ftr');
  } catch (e) { return ''; }
}

function docxKeHtml(buffer, judul) {
  const zip = bacaZipDocx(buffer);
  const dokumen = zip.baca('word/document.xml');
  if (!dokumen) throw new Error('Isi DOCX tidak ditemukan');
  const xml = dokumen.toString('utf8');
  const rel = petaRelasi(zip);
  const ctx = {
    ambilGambar: buatPengambilGambar(zip, rel),
    gaya: bacaGaya(zip),
    penomoran: bacaPenomoran(zip),
  };
  // Ukuran halaman + margin dari sectPr terakhir; bawaan A4.
  const sectPrList = [...xml.matchAll(/<w:sectPr\b[^>]*>[\s\S]*?<\/w:sectPr>/g)];
  const sectPr = sectPrList.length
    ? sectPrList[sectPrList.length - 1][0] : '';
  const pgSz = (sectPr.match(/<w:pgSz\b[^>]*\/>/) || [''])[0];
  const pgMar = (sectPr.match(/<w:pgMar\b[^>]*\/>/) || [''])[0];
  let lebarMm = pgSz ? twipKeMm(attr(pgSz, 'w:w')) : 210;
  let tinggiMm = pgSz ? twipKeMm(attr(pgSz, 'w:h')) : 297;
  if (!(lebarMm > 80 && lebarMm < 500)) lebarMm = 210;
  if (!(tinggiMm > 80 && tinggiMm < 600)) tinggiMm = 297;
  const margin = {
    atas: pgMar && attr(pgMar, 'w:top') !== ''
      ? twipKeMm(attr(pgMar, 'w:top')) : 20,
    kanan: pgMar && attr(pgMar, 'w:right') !== ''
      ? twipKeMm(attr(pgMar, 'w:right')) : 20,
    bawah: pgMar && attr(pgMar, 'w:bottom') !== ''
      ? twipKeMm(attr(pgMar, 'w:bottom')) : 20,
    kiri: pgMar && attr(pgMar, 'w:left') !== ''
      ? twipKeMm(attr(pgMar, 'w:left')) : 25,
  };
  for (const k of Object.keys(margin)) {
    if (!(margin[k] >= 0 && margin[k] < 80)) margin[k] = 20;
  }
  const kop = bagianHalaman(zip, rel, ctx, sectPr, 'header');
  const kaki = bagianHalaman(zip, rel, ctx, sectPr, 'footer');
  const isi = badanHtml(xml, ctx);
  if (!isi.replace(/<[^>]+>|&nbsp;/g, '').trim()
      && !kop.replace(/<[^>]+>|&nbsp;/g, '').trim()) {
    throw new Error('Isi DOCX kosong');
  }
  // Pisah halaman eksplisit = lembar A4 baru, kop/kaki berulang.
  const lembar = isi.split('<span class="pisah-halaman"></span>');
  const halaman = lembar.map((bagian, i) =>
    '<section class="halaman" aria-label="Halaman ' + (i + 1) + '">'
    + (kop ? '<header class="kop">' + kop + '</header>' : '')
    + '<div class="isi-halaman">' + bagian + '</div>'
    + (kaki ? '<footer class="kaki">' + kaki + '</footer>' : '')
    + '</section>').join('\n');
  const fontBawaan = ctx.gaya.bawaanRun.font
    ? '"' + ctx.gaya.bawaanRun.font + '",' : '';
  const ukuranBawaan = ctx.gaya.bawaanRun.ukuranPt || 12;
  return '<!doctype html><html lang="id"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'">'
    + '<title>' + esc(judul || 'Pratinjau DOCX') + '</title><style>'
    + '*{box-sizing:border-box}'
    + 'body{margin:0;background:#454f5e;color:#000;'
    + 'font:' + ukuranBawaan + 'pt/1.5 ' + fontBawaan
    + '"Times New Roman",Times,serif;padding:22px 12px 34px}'
    + '.halaman{position:relative;width:' + lebarMm + 'mm;'
    + 'min-height:' + tinggiMm + 'mm;margin:0 auto 22px;background:#fff;'
    + 'padding:' + margin.atas + 'mm ' + margin.kanan + 'mm '
    + margin.bawah + 'mm ' + margin.kiri + 'mm;'
    + 'box-shadow:0 3px 16px rgba(0,0,0,.45);'
    + 'background-image:repeating-linear-gradient(to bottom,'
    + 'transparent 0,transparent calc(' + tinggiMm + 'mm - 1px),'
    + '#c3ccd8 calc(' + tinggiMm + 'mm - 1px),#c3ccd8 ' + tinggiMm + 'mm)}'
    + '.kop{margin-bottom:6mm}.kaki{margin-top:8mm}'
    + 'p{margin:0 0 6pt;overflow-wrap:anywhere}'
    + 'h1,h2,h3,h4,h5,h6{line-height:1.3;margin:14pt 0 6pt}'
    + 'h1{font-size:16pt}h2{font-size:14pt}h3{font-size:12.5pt}'
    + '.judul-dokumen{text-align:center}'
    + 'ul,ol{margin:0 0 6pt;padding-left:9mm}li{margin:0 0 3pt}'
    + '.tab{display:inline-block;width:12mm}'
    + 'img{max-width:100%;height:auto}'
    + 'table{border-collapse:collapse;width:100%;margin:6pt 0;'
    + 'table-layout:fixed}'
    + 'td,th{border:.5pt solid #000;padding:1.2mm 1.8mm;'
    + 'vertical-align:top;overflow-wrap:anywhere}'
    + 'th{font-weight:700;text-align:left}td p,th p{margin:0 0 3pt}'
    + '@media print{body{background:#fff;padding:0}'
    + '.halaman{box-shadow:none;margin:0;page-break-after:always}'
    + '@page{size:' + lebarMm + 'mm ' + tinggiMm + 'mm;margin:0}}'
    + '</style></head><body>' + halaman + '</body></html>';
}

module.exports = { docxKeHtml, bacaZipDocx };
