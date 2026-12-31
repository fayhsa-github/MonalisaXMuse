// v2.98 — PDF sungguhan Cetak Profil Klien (Fayhsa 22 Des 2026
// 21:55 WIB: "Kita rapihin ini yuk" + PDF cetakan tombol Cetak
// Profil Klien Ini Profil 360; judul Profil Klien sejak
// v3.74, Fayhsa 25 Des 2026 10:35 WIB). Cetakan lama lewat dialog
// peramban ikut membawa kepala/kaki bawaan peramban (judul +
// URL profil aplikasi di atas, "1 of 2" + tanggal/jam di
// bawah), kop tanpa logo, tabel sempit patah-patah, judul
// bagian tertinggal di kaki halaman, catatan kaki dobel.
// Sekarang pola dokumen asesmen v2.72: pratinjau HTML A4 dari
// model yang sama (server.js laporanKlienModelV298), unduhan
// PDF sungguhan dibuat LOKAL sesaat di memori server dengan
// PDFKit dan langsung dikirim — TIDAK disimpan di disk, data
// klien tidak ke layanan luar, tanpa kepala/kaki/URL
// peramban; nomor halaman + tanggal cetak buatan aplikasi.
// Belum terpasang pdfkit = pdfTersediaV298() false dan
// endpoint menjawab jujur + mengarahkan ke tombol Cetak.
'use strict';

const NAVY = '#0B1F3A';
const EMAS = '#C9A227';
const EMAS_MUDA = '#FBF0D2';
const ABU_LATAR = '#F6F9FC';
const GARIS = '#D9E1EA';
const TEKS = '#16283C';
const MUTED = '#5B6B7E';
const MARGIN = 42; // ~14,8mm kiri/kanan
const ATAS = 36;
const BAWAH_JARAK = 52; // ruang kaki halaman buatan aplikasi
const LEBAR_LABEL = 168; // satu lebar label konsisten semua bagian

function muatPdfkitV298() {
  if (process.env.MONALISA_PDFKIT_NONAKTIF === '1') return null;
  try { return require('pdfkit'); } catch (e) { return null; }
}
function pdfTersediaV298() { return !!muatPdfkitV298(); }

// Helvetica bawaan PDF tidak punya semua glyph: tanda hubung
// panjang dan bullet diganti bentuk aman, sisanya apa adanya.
function bersihTeksV298(s) {
  return String(s === null || s === undefined ? '' : s)
    .replace(/≤/g, '<=').replace(/≥/g, '>=')
    .replace(/\u00a0/g, ' ');
}

async function buatPdfLaporanKlienV298(model) {
  const PDFDocument = muatPdfkitV298();
  if (!PDFDocument) {
    const e = new Error('PDF belum tersedia di perangkat ini');
    e.kode = 'PDF_TIDAK_TERSEDIA';
    throw e;
  }
  const doc = new PDFDocument({
    size: 'A4',
    margins: { top: ATAS, bottom: BAWAH_JARAK, left: MARGIN, right: MARGIN },
    bufferPages: true,
    info: { Title: model.judul || 'Profil Klien', Author: 'Monalisa Bapas Jakarta Barat' },
  });
  const potongan = [];
  doc.on('data', (c) => potongan.push(c));
  const selesai = new Promise((resolve, reject) => {
    const batas = setTimeout(() => reject(new Error('Pembuatan PDF terlalu lama')), 25000);
    doc.on('end', () => { clearTimeout(batas); resolve(Buffer.concat(potongan)); });
    doc.on('error', (e) => { clearTimeout(batas); reject(e); });
  });

  const KIRI = MARGIN;
  const LEBAR = doc.page.width - MARGIN * 2;
  const BAWAH = doc.page.height - BAWAH_JARAK;
  let y = ATAS;

  const aturFont = (bold, ukuran) => {
    doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(ukuran);
  };
  const tinggiTeks = (teks, lebar, bold, ukuran, lineGap) => {
    aturFont(bold, ukuran);
    return doc.heightOfString(bersihTeksV298(teks) || ' ',
      { width: Math.max(10, lebar), lineGap: lineGap === undefined ? 1.5 : lineGap });
  };
  const gambarTeks = (teks, x, yy, lebar, bold, ukuran, opsi = {}) => {
    aturFont(bold, ukuran);
    doc.fillColor(opsi.warna || TEKS)
      .text(bersihTeksV298(teks), x, yy,
        { width: lebar, lineGap: opsi.lineGap === undefined ? 1.5 : opsi.lineGap,
          align: opsi.align || 'left',
          // Kaki halaman di bawah margin bawah: tanpa ini
          // PDFKit memecah halaman dan teks kaki hilang.
          ...(opsi.tanpaPecah ? { lineBreak: false } : {}) });
  };
  const halamanBaru = () => { doc.addPage(); y = ATAS; };
  const pastikanRuang = (butuh) => {
    if (y + butuh > BAWAH) { halamanBaru(); return true; }
    return false;
  };

  // ---------- Kop resmi: logo Kemenimipas asli + garis kop ----------
  const kop = model.kop || {};
  const logoLebar = kop.logo ? 72 : 0;
  const teksX = KIRI + logoLebar + (kop.logo ? 10 : 0);
  const teksLebar = LEBAR - (teksX - KIRI);
  let ky = y;
  for (const baris of kop.baris || []) {
    const h = tinggiTeks(baris.teks, teksLebar, baris.bold, baris.ukuran, 0.5);
    gambarTeks(baris.teks, teksX, ky, teksLebar, baris.bold, baris.ukuran,
      { align: 'center', lineGap: 0.5, warna: NAVY });
    ky += h + 1;
  }
  const kopTinggi = Math.max(ky - y, logoLebar);
  if (kop.logo) {
    try {
      doc.image(kop.logo, KIRI, y + Math.max(0, (kopTinggi - logoLebar) / 2),
        { fit: [logoLebar, logoLebar], align: 'center', valign: 'center' });
    } catch (e) { /* logo rusak: kop teks tetap rapi */ }
  }
  y += kopTinggi + 5;
  doc.strokeColor('#111111').lineWidth(2.4).moveTo(KIRI, y).lineTo(KIRI + LEBAR, y).stroke(); // v4.87 garis kop ganda hitam
  doc.strokeColor('#111111').lineWidth(0.8).moveTo(KIRI, y + 3.4).lineTo(KIRI + LEBAR, y + 3.4).stroke();
  y += 14;

  // ---------- Judul + kepala klien ----------
  gambarTeks('PROFIL KLIEN', KIRI, y, LEBAR, true, 15,
    { align: 'center', warna: NAVY, lineGap: 0 });
  y += 24;

  const kepala = model.kepala || {};
  const fotoW = 92, fotoH = 115;
  const isiX = KIRI + 14 + fotoW + 16;
  const isiLebar = KIRI + LEBAR - 14 - isiX;
  // Tinggi isi kepala dihitung dulu supaya kartu tidak pecah.
  const namaH = tinggiTeks(kepala.nama || '', isiLebar, true, 15, 1);
  const badge = (kepala.badge || []).filter(Boolean);
  const keterangan = kepala.keterangan || [];
  const kolomKet = 2;
  const ketLebar = (isiLebar - 12) / kolomKet;
  const ketBaris = [];
  for (let i = 0; i < keterangan.length; i += kolomKet) {
    ketBaris.push(keterangan.slice(i, i + kolomKet));
  }
  const tinggiKetBaris = (baris) => Math.max(...baris.map(([label, nilai]) =>
    tinggiTeks(label.toUpperCase(), ketLebar, true, 7, 0)
    + tinggiTeks(nilai, ketLebar, false, 9.5, 1) + 2));
  const isiTinggi = namaH + 4 + (badge.length ? 20 : 0)
    + ketBaris.reduce((s, b) => s + tinggiKetBaris(b) + 5, 0);
  const kartuTinggi = Math.max(fotoH, isiTinggi) + 24;
  pastikanRuang(kartuTinggi + 10);
  const kartuY = y;
  doc.fillColor(ABU_LATAR).roundedRect(KIRI, kartuY, LEBAR, kartuTinggi, 8).fill();
  doc.strokeColor(GARIS).lineWidth(0.8).roundedRect(KIRI, kartuY, LEBAR, kartuTinggi, 8).stroke();
  doc.fillColor(EMAS).rect(KIRI, kartuY, 4, kartuTinggi).fill();
  // Foto klien menonjol berbingkai emas; belum ada foto =
  // placeholder inisial sopan, foto tidak dikarang.
  const fotoX = KIRI + 14, fotoY = kartuY + 12;
  let fotoTerpasang = false;
  if (kepala.foto) {
    try {
      doc.save().roundedRect(fotoX, fotoY, fotoW, fotoH, 6).clip()
        .image(kepala.foto, fotoX, fotoY,
          { cover: [fotoW, fotoH], align: 'center', valign: 'center' })
        .restore();
      fotoTerpasang = true;
    } catch (e) { /* foto tidak terbaca: placeholder di bawah */ }
  }
  if (!fotoTerpasang) {
    doc.fillColor('#EAF0F7').roundedRect(fotoX, fotoY, fotoW, fotoH, 6).fill();
    gambarTeks(kepala.inisial || '?', fotoX, fotoY + fotoH / 2 - 20, fotoW,
      true, 30, { align: 'center', warna: NAVY, lineGap: 0 });
    gambarTeks('Belum ada foto', fotoX, fotoY + fotoH / 2 + 16, fotoW,
      false, 8, { align: 'center', warna: MUTED, lineGap: 0 });
  }
  doc.strokeColor(EMAS).lineWidth(1.6).roundedRect(fotoX, fotoY, fotoW, fotoH, 6).stroke();
  // Nama + badge status/risiko + grid keterangan kunci.
  let iy = kartuY + 13;
  gambarTeks(kepala.nama || '', isiX, iy, isiLebar, true, 15, { warna: NAVY, lineGap: 1 });
  iy += namaH + 5;
  if (badge.length) {
    let bx = isiX;
    for (const b of badge) {
      aturFont(true, 8);
      const bw = doc.widthOfString(bersihTeksV298(b)) + 16;
      if (bx + bw > isiX + isiLebar) break;
      doc.fillColor(NAVY).roundedRect(bx, iy, bw, 15, 7.5).fill();
      gambarTeks(b, bx, iy + 3.6, bw, true, 8,
        { align: 'center', warna: '#FFFFFF', lineGap: 0 });
      bx += bw + 6;
    }
    iy += 21;
  }
  for (const baris of ketBaris) {
    const h = tinggiKetBaris(baris);
    baris.forEach(([label, nilai], i) => {
      const x = isiX + i * (ketLebar + 12);
      gambarTeks(label.toUpperCase(), x, iy, ketLebar, true, 7,
        { warna: MUTED, lineGap: 0 });
      gambarTeks(nilai, x, iy + 10, ketLebar, false, 9.5, { lineGap: 1 });
    });
    iy += h + 5;
  }
  y = kartuY + kartuTinggi + 14;

  // ---------- Bagian isi ----------
  const judulBagian = (judul, ruangBerikut) => {
    // Judul tidak yatim di kaki halaman: pindah bersama isi
    // pertamanya (kepala tabel / baris pertama) bila perlu.
    pastikanRuang(24 + (ruangBerikut || 30));
    doc.fillColor(EMAS).rect(KIRI, y + 1, 4, 13).fill();
    gambarTeks(judul, KIRI + 11, y, LEBAR - 11, true, 11.5,
      { warna: NAVY, lineGap: 0 });
    y += 19;
  };

  const tabelKv = (rows) => {
    rows.forEach(([label, nilai], i) => {
      const nilaiLebar = LEBAR - LEBAR_LABEL;
      const h = Math.max(
        tinggiTeks(label, LEBAR_LABEL - 16, false, 9.5),
        tinggiTeks(nilai, nilaiLebar - 16, false, 9.5)) + 9;
      pastikanRuang(h);
      if (i % 2 === 1) doc.fillColor(ABU_LATAR).rect(KIRI, y, LEBAR, h).fill();
      doc.strokeColor(GARIS).lineWidth(0.6).rect(KIRI, y, LEBAR, h).stroke();
      doc.strokeColor(GARIS).lineWidth(0.6)
        .moveTo(KIRI + LEBAR_LABEL, y).lineTo(KIRI + LEBAR_LABEL, y + h).stroke();
      gambarTeks(label, KIRI + 8, y + 4.5, LEBAR_LABEL - 16, false, 9.5,
        { warna: MUTED });
      gambarTeks(nilai, KIRI + LEBAR_LABEL + 8, y + 4.5, nilaiLebar - 16,
        false, 9.5);
      y += h;
    });
    y += 12;
  };

  const tabelData = (bagian) => {
    const rasio = bagian.lebar && bagian.lebar.length
      ? bagian.lebar : bagian.header.map(() => 1);
    const total = rasio.reduce((s, v) => s + v, 0);
    const lebarKolom = rasio.map((r) => (LEBAR * r) / total);
    const tinggiBaris = (cells, bold) => Math.max(...cells.map((c, i) =>
      tinggiTeks(c, lebarKolom[i] - 12, bold, bold ? 8.5 : 9))) + 9;
    const gambarBaris = (cells, opsi = {}) => {
      const h = tinggiBaris(cells, opsi.bold);
      if (y + h > BAWAH) {
        halamanBaru();
        if (!opsi.header) gambarBaris(bagian.header, { header: true, bold: true });
      }
      let x = KIRI;
      cells.forEach((c, i) => {
        if (opsi.header) doc.fillColor(NAVY).rect(x, y, lebarKolom[i], h).fill();
        else if (opsi.zebra) doc.fillColor(ABU_LATAR).rect(x, y, lebarKolom[i], h).fill();
        doc.strokeColor(opsi.header ? NAVY : GARIS).lineWidth(0.6)
          .rect(x, y, lebarKolom[i], h).stroke();
        gambarTeks(c, x + 6, y + 4.5, lebarKolom[i] - 12, opsi.bold, opsi.bold ? 8.5 : 9,
          { warna: opsi.header ? '#FFFFFF' : TEKS });
        x += lebarKolom[i];
      });
      y += h;
    };
    if (bagian.catatanAwal) {
      const h = tinggiTeks(bagian.catatanAwal, LEBAR, false, 9);
      pastikanRuang(h + 6);
      gambarTeks(bagian.catatanAwal, KIRI, y, LEBAR, false, 9, { warna: MUTED });
      y += h + 6;
    }
    gambarBaris(bagian.header, { header: true, bold: true });
    bagian.rows.forEach((row, i) => gambarBaris(row, { zebra: i % 2 === 1 }));
    y += 12;
  };

  for (const bagian of model.bagian || []) {
    if (bagian.jenis === 'kv') {
      if (!bagian.rows || !bagian.rows.length) continue;
      judulBagian(bagian.judul, 34);
      tabelKv(bagian.rows);
    } else if (bagian.jenis === 'tabel') {
      judulBagian(bagian.judul, 64);
      if (!bagian.rows || !bagian.rows.length) {
        gambarTeks(bagian.kosong || 'Belum ada data.', KIRI, y, LEBAR,
          false, 9.5, { warna: MUTED });
        y += 26;
      } else {
        tabelData(bagian);
      }
    }
  }

  // Catatan kaki SATU saja (dulu dobel dua paragraf seisi).
  if (model.catatanKaki) {
    const h = tinggiTeks(model.catatanKaki, LEBAR, false, 8.5);
    pastikanRuang(h + 14);
    doc.strokeColor(EMAS).lineWidth(0.9).moveTo(KIRI, y).lineTo(KIRI + LEBAR, y).stroke();
    gambarTeks(model.catatanKaki, KIRI, y + 7, LEBAR, false, 8.5, { warna: MUTED });
    y += h + 14;
  }

  // ---------- Kaki halaman buatan aplikasi ----------
  const rentang = doc.bufferedPageRange();
  for (let i = 0; i < rentang.count; i++) {
    doc.switchToPage(rentang.start + i);
    // Kaki ditulis di bawah margin bawah isi: margin bawah
    // dinolkan sesaat supaya PDFKit tidak memecah halaman.
    doc.page.margins.bottom = 0;
    const kakiY = doc.page.height - 34;
    doc.strokeColor(GARIS).lineWidth(0.6)
      .moveTo(KIRI, kakiY - 7).lineTo(KIRI + LEBAR, kakiY - 7).stroke();
    gambarTeks((model.kaki && model.kaki.kiri) || '', KIRI, kakiY,
      LEBAR * 0.72, false, 8, { warna: MUTED, lineGap: 0, tanpaPecah: true });
    gambarTeks(`Halaman ${i + 1} dari ${rentang.count}`,
      KIRI + LEBAR * 0.72, kakiY, LEBAR * 0.28, false, 8,
      { warna: MUTED, align: 'right', lineGap: 0, tanpaPecah: true });
  }

  doc.end();
  return selesai;
}

module.exports = { buatPdfLaporanKlienV298, pdfTersediaV298 };
