// v2.72 — PDF sungguhan dokumen asesmen (keluhan Fayhsa 22 Des
// 2026: "File download asesmen kok html ya bukan pdf?").
// PDF dibuat LOKAL di perangkat server dengan PDFKit (JS murni,
// tanpa layanan luar — data klien tidak pernah keluar). Model
// dokumen yang sama dengan pratinjau HTML A4 (server.js
// asesmenModelDokumenV272) dirender ke sini: kop logo
// Kemenimipas, RAHASIA, warna tabel konsisten, centang jawaban,
// total/kategori/tabel acuan, foto klien, spesimen PK + tanda
// tangan klien di posisinya. Kertas A4, margin 16mm sama seperti
// @page pratinjau.
//
// PDFKit adalah dependensi package.json: sesudah pull jalankan
// `npm install` sekali di tiap instance (pola sharp v2.59).
// Belum terpasang = pdfTersediaV272() false dan endpoint
// menjawab jujur + mengarahkan ke tombol Cetak (dialog cetak
// peramban, Simpan sebagai PDF) — bukan berkas rusak.
// MONALISA_PDFKIT_NONAKTIF=1 memaksa jalur fallback itu untuk uji.
'use strict';

const NAVY = '#0B1F3A';
const HIJAU = '#1B7A43';
const ABU = '#F1F1F1';
const EMAS = '#FBF0D2';
const KATEGORI = '#E2F2E7';
const GARIS = '#555555';
const MARGIN = 45.35; // 16mm

function muatPdfkitV272() {
  if (process.env.MONALISA_PDFKIT_NONAKTIF === '1') return null;
  try { return require('pdfkit'); } catch (e) { return null; }
}
function pdfTersediaV272() { return !!muatPdfkitV272(); }

// Helvetica bawaan PDF tidak punya glyph √/☐/≤/≥: centang dan
// kotak digambar vektor di sel jawaban, ≤/≥ ditulis <=/>=.
function bersihTeksV272(s) {
  return String(s === null || s === undefined ? '' : s)
    .replace(/≤/g, '<=').replace(/≥/g, '>=')
    .replace(/[√☐]/g, '').replace(/\u00a0/g, ' ');
}

async function buatPdfAsesmenV272(model) {
  const PDFDocument = muatPdfkitV272();
  if (!PDFDocument) {
    const e = new Error('PDF belum tersedia di perangkat ini');
    e.kode = 'PDF_TIDAK_TERSEDIA';
    throw e;
  }
  const doc = new PDFDocument({
    size: 'A4', margin: MARGIN,
    info: { Title: 'Dokumen Asesmen', Author: 'Monalisa Bapas Jakarta Barat' },
  });
  const potongan = [];
  doc.on('data', (c) => potongan.push(c));
  // Batas waktu: gambar yang tidak terbaca pustaka PDF tidak
  // boleh membuat unduhan menggantung — gagal jujur, arahkan Cetak.
  const selesai = new Promise((resolve, reject) => {
    const batas = setTimeout(() => reject(new Error('Pembuatan PDF terlalu lama')), 25000);
    doc.on('end', () => { clearTimeout(batas); resolve(Buffer.concat(potongan)); });
    doc.on('error', (e) => { clearTimeout(batas); reject(e); });
  });

  const KIRI = MARGIN;
  const LEBAR = doc.page.width - MARGIN * 2;
  // v2.84 RRI rapat (Fayhsa: halaman 2-3 tulisan dikecilkan,
  // margin atas/bawah hasil instrumen disesuaikan agar tanda
  // tangan klien + PK tidak terpisah halaman): margin isi
  // atas/bawah 34pt, font isi lebih kecil. Instrumen lain
  // tetap margin + font semula.
  const rapat = !!model.rapatV284;
  const ATAS_ISI = rapat ? 34 : MARGIN;
  const BAWAH = doc.page.height - (rapat ? 34 : MARGIN);
  const F_TABEL = rapat ? 8.6 : 9.5;
  const F_H2 = rapat ? 11 : 11.5;
  const F_H3 = rapat ? 9.8 : 10.5;
  const F_P = rapat ? 9.3 : 10;
  const GAP = rapat ? 1 : 1.5;
  let y = MARGIN;

  const aturFont = (bold, ukuran) => {
    doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(ukuran);
  };
  const tinggiTeks = (teks, lebar, bold, ukuran) => {
    aturFont(bold, ukuran);
    return doc.heightOfString(bersihTeksV272(teks) || ' ', { width: Math.max(10, lebar), lineGap: GAP });
  };
  const gambarTeks = (teks, x, yy, lebar, bold, ukuran, opsi = {}) => {
    aturFont(bold, ukuran);
    doc.fillColor(opsi.warna || '#111111')
      .text(bersihTeksV272(teks), x, yy, { width: lebar, lineGap: GAP, align: opsi.align || 'left' });
  };
  const pastikanRuang = (butuh) => {
    if (y + butuh > BAWAH) { doc.addPage(); y = ATAS_ISI; return true; }
    return false;
  };

  // ---------- Kop surat + RAHASIA ----------
  const kop = model.kop || {};
  let kopTinggi = 0;
  // v2.74 logo Kemenimipas diperbesar (Fayhsa: "logo imipasnya
  // di gedein lagi dong"): 58pt -> 84pt (~29,6mm), seimbang
  // teks kop bertingkat, aset asli 208px tetap tajam di A4.
  const logoLebar = kop.logo ? 84 : 0;
  const teksX = KIRI + logoLebar + (kop.logo ? 10 : 0);
  const teksLebar = LEBAR - (teksX - KIRI);
  const barisKop = [
    ['KEMENTERIAN IMIGRASI DAN PEMASYARAKATAN REPUBLIK INDONESIA', true, 10.5],
    ['DIREKTORAT JENDERAL PEMASYARAKATAN', false, 10.5],
    ['KANTOR WILAYAH DAERAH KHUSUS JAKARTA', false, 10.5],
    ['BALAI PEMASYARAKATAN KELAS I JAKARTA BARAT', true, 12.5],
    ['Jalan Palmerah Barat V No. 12 Palmerah, Jakarta Barat, 11480', false, 9],
    ['Telepon: 021-5483734, Faksimile: 021-5483734', false, 9],
    // v2.99 — laman + pos-el dari config instansi lewat model.kop
    // (server asesmenModelDokumenV272), satu sumber semua kop.
    [[kop.laman ? 'Laman: ' + kop.laman : '',
      kop.posel ? 'Pos-el: ' + kop.posel : ''].filter(Boolean).join(', '), false, 9],
  ].filter(([teks]) => teks);
  let ky = y;
  for (const [teks, bold, ukuran] of barisKop) {
    const h = tinggiTeks(teks, teksLebar, bold, ukuran);
    gambarTeks(teks, teksX, ky, teksLebar, bold, ukuran, { align: 'center' });
    ky += h + 1;
  }
  kopTinggi = Math.max(ky - y, logoLebar);
  if (kop.logo) {
    try { doc.image(kop.logo, KIRI, Math.max(28, y + Math.max(0, (kopTinggi - logoLebar) / 2) - 7) /* v2.84 logo dinaikkan sedikit */, { fit: [logoLebar, logoLebar], align: 'center', valign: 'center' }); }
    catch (e) { /* logo rusak: kop teks tetap rapi */ }
  }
  y += kopTinggi + 4;
  doc.strokeColor(NAVY).lineWidth(1.6).moveTo(KIRI, y).lineTo(KIRI + LEBAR, y).stroke();
  doc.lineWidth(0.7).moveTo(KIRI, y + 3).lineTo(KIRI + LEBAR, y + 3).stroke();
  y += 12;
  // Label RAHASIA berbingkai di tengah (v2.87: ISPN tanpa kotak
  // RAHASIA atas arahan Fayhsa).
  if (!model.tanpaRahasia) {
    aturFont(true, 11);
    const rahasia = 'R A H A S I A';
    const rw = doc.widthOfString(rahasia) + 36;
    doc.strokeColor('#111111').lineWidth(1.2).rect(KIRI + (LEBAR - rw) / 2, y, rw, 20).stroke();
    gambarTeks(rahasia, KIRI + (LEBAR - rw) / 2, y + 4.5, rw, true, 11, { align: 'center' });
    y += 30;
  }

  // ---------- Identitas + foto klien (v2.76) ----------
  // Hanya RRI/Kriminogenik: halaman pertama khusus identitas,
  // foto di tengah di bawah RAHASIA berjarak, isi instrumen
  // mulai halaman kedua. ISPN/Persetujuan tanpa blok ini.
  const idn = model.identitas || null;
  const fotoW = 85, fotoH = 113; // kotak foto 30x40mm seperti blanko
  const tinggiKv = (rows, lebar) => rows.reduce((s, [label, nilai]) => {
    const lw = lebar * 0.44;
    return s + Math.max(tinggiTeks(label, lw - 6, false, 10),
      tinggiTeks(': ' + nilai, lebar - lw, false, 10)) + 3;
  }, 0);
  const gambarKv = (rows, x, yy, lebar, rasioLabel) => {
    let cy = yy;
    for (const [label, nilai] of rows) {
      const lw = lebar * (rasioLabel || 0.44);
      const h = Math.max(tinggiTeks(label, lw - 6, false, 10),
        tinggiTeks(': ' + nilai, lebar - lw, false, 10));
      if (cy + h > BAWAH) { doc.addPage(); cy = ATAS_ISI; }
      gambarTeks(label, x, cy, lw - 6, false, 10);
      gambarTeks(': ' + nilai, x + lw, cy, lebar - lw, false, 10);
      cy += h + 3;
    }
    return cy;
  };
  if (idn) {
    const fotoX = KIRI + (LEBAR - fotoW) / 2; // foto di tengah
    const idY = y + 22; // jarak dari kotak RAHASIA, tidak mepet
    doc.strokeColor(GARIS).lineWidth(0.8).rect(fotoX, idY, fotoW, fotoH).stroke();
    let fotoTerpasang = false;
    if (idn.foto) {
      try {
        doc.save().rect(fotoX, idY, fotoW, fotoH).clip()
          .image(idn.foto, fotoX, idY, { cover: [fotoW, fotoH], align: 'center', valign: 'center' })
          .restore();
        doc.strokeColor(GARIS).lineWidth(0.8).rect(fotoX, idY, fotoW, fotoH).stroke();
        fotoTerpasang = true;
      } catch (e) { /* foto tidak terbaca: kotak kosong berlabel di bawah */ }
    }
    if (!fotoTerpasang) {
      gambarTeks('foto klien\npemasyarakatan', fotoX + 4, idY + fotoH / 2 - 14, fotoW - 8,
        false, 8.5, { align: 'center', warna: '#555555' });
    }
    y = gambarKv(idn.rows, KIRI + 34, idY + fotoH + 20, LEBAR - 68, 0.52) + 8; // v2.84 indentasi dimajukan, titik dua sejajar
    if (model.penting) {
      const h = tinggiTeks('PENTING: ' + model.penting, LEBAR, false, 10);
      // v3.04 Fayhsa 23:50 WIB: PENTING di bagian bawah halaman
      // pertama dan tetap center (bukan footer berulang).
      // Di atas margin bawah PDFKit (45pt) agar baris terakhir
      // tidak terlempar ke halaman baru oleh aliran teks.
      const yPenting = Math.max(y + 10, doc.page.height - MARGIN - h - 6);
      if (yPenting + h > BAWAH) { doc.addPage(); y = ATAS_ISI; }
      gambarTeks('PENTING: ' + model.penting, KIRI,
        yPenting + h > BAWAH ? y : yPenting, LEBAR, false, 10, { align: 'center' });
      y = (yPenting + h > BAWAH ? y : yPenting) + h + 8;
    }
    // Isi instrumen mulai halaman kedua.
    doc.addPage(); y = ATAS_ISI;
  }

  // ---------- Blok isi ----------
  const gambarCentang = (x, yy) => {
    doc.strokeColor('#111111').lineWidth(1.3)
      .moveTo(x, yy + 6).lineTo(x + 3, yy + 9).lineTo(x + 8, yy + 1).stroke();
  };
  const gambarKotak = (x, yy) => {
    doc.strokeColor('#111111').lineWidth(0.8).rect(x + 0.5, yy + 1.5, 7, 7).stroke();
  };
  // Sel bisa berbaris-baris; baris berawalan √/☐ digambar vektor.
  const barisSel = (teks) => String(teks === null || teks === undefined ? '' : teks).split('\n')
    .map((b) => {
      const m = b.match(/^\s*([√☐])\s*(.*)$/);
      return m ? { tanda: m[1] === '√' ? 'centang' : 'kotak', teks: m[2] }
        : { tanda: null, teks: b };
    });
  const tinggiSel = (teks, lebar, bold, ukuran) => barisSel(teks).reduce((s, b) =>
    s + tinggiTeks(b.teks || ' ', lebar - (b.tanda ? 12 : 0), bold, ukuran) + 1, 0);
  const gambarSel = (teks, x, yy, lebar, bold, ukuran, warna, align) => {
    let cy = yy;
    for (const b of barisSel(teks)) {
      const geser = b.tanda ? 12 : 0;
      if (b.tanda === 'centang') gambarCentang(x, cy + 1);
      if (b.tanda === 'kotak') gambarKotak(x, cy + 1);
      const h = tinggiTeks(b.teks || ' ', lebar - geser, bold, ukuran);
      gambarTeks(b.teks, x + geser, cy, lebar - geser, bold, ukuran,
        { warna, align: align || 'left' });
      cy += h + 1;
    }
    return cy;
  };

  const gambarTabel = (blok) => {
    const rasio = blok.lebar && blok.lebar.length
      ? blok.lebar : (blok.header || blok.rows[0].cells).map(() => 1);
    const totalRasio = rasio.reduce((s, v) => s + v, 0);
    const lebarKolom = rasio.map((r) => (LEBAR * r) / totalRasio);
    // v2.84 lebar sel span dari posisi kolom kumulatif (dulu
    // dari indeks sel: baris Jumlah B/C/D kelebihan ke kanan).
    const lebarSel = (cells, i) => {
      let kolom = 0;
      for (let j = 0; j < i; j++) kolom += cells[j].span || 1;
      let w = 0;
      for (let j = 0; j < (cells[i].span || 1); j++) w += lebarKolom[kolom + j] || 0;
      return w;
    };
    const gambarBaris = (cells, opsi) => {
      const isi = cells.map((c, i) => ({
        ...c, w: lebarSel(cells, i),
      }));
      const h = Math.max(...isi.map((c) =>
        tinggiSel(c.teks, c.w - 10, opsi.bold, F_TABEL))) + (rapat ? 5 : 8);
      if (y + h > BAWAH) {
        doc.addPage(); y = ATAS_ISI;
        if (blok.header && !opsi.header) gambarBaris(
          blok.header.map((t) => (typeof t === 'string' ? { teks: t } : t)),
          { header: true, bold: true });
      }
      let x = KIRI;
      for (const c of isi) {
        // v3.04 warna per sel (kategori) menang atas latar baris.
        const latarSel = c.warnaLatar || opsi.latar;
        if (latarSel) doc.fillColor(latarSel).rect(x, y, c.w, h).fill();
        doc.strokeColor(GARIS).lineWidth(0.6).rect(x, y, c.w, h).stroke();
        gambarSel(c.teks, x + 5, y + (rapat ? 2.5 : 4), c.w - 10, opsi.bold, F_TABEL,
          c.warnaTeks || opsi.warnaTeks || '#111111', blok.acuan || c.align === 'center' ? 'center' : 'left');
        x += c.w;
      }
      y += h;
    };
    if (blok.header) {
      gambarBaris(blok.header.map((t) => (typeof t === 'string' ? { teks: t } : t)),
        { header: true, bold: true, latar: HIJAU, warnaTeks: '#ffffff' });
    }
    blok.rows.forEach((row, ri) => {
      const latar = row.kelas === 'total' ? EMAS
        : row.kelas === 'kategori' ? KATEGORI
          : (ri % 2 === 1 ? ABU : null);
      gambarBaris(row.cells, {
        bold: row.kelas === 'total' || row.kelas === 'kategori', latar,
      });
    });
    y += rapat ? 5 : 8;
  };

  const gambarTtd = (blok) => {
    pastikanRuang(rapat ? 118 : 150);
    const kolomW = LEBAR * 0.46;
    // v4.67 ttd PK (nama + spesimen) di kanan bawah tiap
    // dokumen instrumen; klien hanya Lembar Persetujuan, kiri.
    const kolom = [
      ...(blok.tanpaKlien ? [] : [{ x: KIRI,
        label: 'Narapidana/Klien Pemasyarakatan,',
        gambar: blok.ttdKlien, nama: blok.klienNama, nip: null }]),
      { x: KIRI + LEBAR - kolomW, label: blok.kiriLabel + ',',
        gambar: blok.spesimen,
        nama: blok.petugasNama, nip: blok.petugasNip },
    ];
    const ttdY = y + 6;
    for (const k of kolom) {
      gambarTeks(k.label, k.x, ttdY, kolomW, false, 10, { align: 'center' });
      if (k.gambar) {
        try {
          doc.image(k.gambar, k.x + (kolomW - 170) / 2, ttdY + 16,
            { fit: [170, 54], align: 'center', valign: 'center' });
        } catch (e) { /* gambar tanda tangan tidak terbaca: ruang kosong */ }
      }
      const namaY = ttdY + (rapat ? 68 : 76);
      gambarTeks(k.nama || '', k.x, namaY, kolomW, true, 10, { align: 'center' });
      aturFont(true, 10);
      const nw = Math.min(kolomW, doc.widthOfString(bersihTeksV272(k.nama || '')));
      doc.strokeColor('#111111').lineWidth(0.7)
        .moveTo(k.x + (kolomW - nw) / 2, namaY + 13)
        .lineTo(k.x + (kolomW + nw) / 2, namaY + 13).stroke();
      if (k.nip) gambarTeks('NIP. ' + k.nip, k.x, namaY + 16, kolomW, false, 10, { align: 'center' });
    }
    y = ttdY + (rapat ? 100 : 112);
  };

  for (const blok of model.bagian || []) {
    if (blok.t === 'halaman-baru') {
      // v2.85 RRI: Bagian B/C/D + tanda tangan mulai halaman 3.
      if (y > ATAS_ISI) { doc.addPage(); y = ATAS_ISI; }
    } else if (blok.t === 'h2') {
      const h = tinggiTeks(blok.teks, LEBAR - 16, true, F_H2) + (rapat ? 9 : 12);
      pastikanRuang(h + (rapat ? 44 : 70));
      // v2.88 Lembar Persetujuan: judul hitam tanpa blok gelap.
      if (!model.judulPolosV288) doc.fillColor(NAVY).rect(KIRI, y, LEBAR, h).fill();
      gambarTeks(blok.teks, KIRI + 8, y + (rapat ? 4.5 : 6), LEBAR - 16, true, F_H2,
        { align: 'center', warna: model.judulPolosV288 ? '#000000' : '#ffffff' });
      y += h + (rapat ? 7 : 10);
    } else if (blok.t === 'h3') {
      const h = tinggiTeks(blok.teks, LEBAR, true, F_H3);
      pastikanRuang(h + (rapat ? 30 : 46));
      gambarTeks(blok.teks, KIRI, y, LEBAR, true, F_H3, { warna: NAVY });
      y += h + 5;
    } else if (blok.t === 'p') {
      const h = tinggiTeks(blok.teks, LEBAR, false, F_P);
      pastikanRuang(h + 4);
      gambarTeks(blok.teks, KIRI, y, LEBAR, false, F_P,
        { align: blok.kanan ? 'right' : 'left' });
      y += h + 6;
    } else if (blok.t === 'ol') {
      blok.items.forEach((item, i) => {
        const h = tinggiTeks(item, LEBAR - 22, false, 10);
        pastikanRuang(h + 3);
        gambarTeks(String(i + 1) + '.', KIRI + 4, y, 16, false, 10);
        gambarTeks(item, KIRI + 22, y, LEBAR - 22, false, 10);
        y += h + 3;
      });
      y += 4;
    } else if (blok.t === 'kv') {
      y = gambarKv(blok.rows, KIRI, y, LEBAR) + 6;
    } else if (blok.t === 'tabel') {
      gambarTabel(blok);
    } else if (blok.t === 'ttd') {
      gambarTtd(blok);
    }
  }

  doc.end();
  return selesai;
}

module.exports = { buatPdfAsesmenV272, pdfTersediaV272 };
