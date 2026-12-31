'use strict';
// v4.68 — PDF Laporan Pendampingan digenerate sistem
// (Fayhsa 30 Des 2026 11:46 WIB: laporan pendampingan
// dilakukan langsung di sistem dan digenerate laporannya,
// form isian PK, PDF persis contoh, tanpa upload manual /
// Srikandi / tombol Selesai).
//
// Struktur mengikuti format standar SKHK Pendampingan
// (PAS-218.PK.01.04.03 TH 2019) per tahap dari
// lib/templat-laporan-pendampingan-v469.js: kop instansi,
// judul laporan tahap itu, Nomor laporan + No Register,
// identitas anak/klien (otomatis dari data Monalisa),
// A. Waktu dan Tempat, B. Peserta/Hasil, hasil
// pemeriksaan/kesepakatan/sidang, Tindak Lanjut (tambahan
// Monalisa), penutup standar, tanda
// tangan Kepala (logo ttd elektronik) + placeholder
// ${ttd_pengirim} + PK jenjang lengkap (spesimen bila ada).
// PDFKit lokal sesaat di memori, data klien tidak ke luar.
const NAVY = '#0B1F3A'; const EMAS = '#C9A227'; const GARIS = '#D9E1EA';
const TEKS = '#16283C'; const MUTED = '#5B6B7E'; const ABU = '#F6F9FC';
const MARGIN = 42; const ATAS = 30; const BAWAH_JARAK = 42;
function muatPdfkit() {
  if (process.env.MONALISA_PDFKIT_NONAKTIF === '1') return null;
  try { return require('pdfkit'); } catch (e) { return null; }
}
const bersih = (s) => String(s === null || s === undefined ? '' : s)
  .replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/ /g, ' ');

async function buatPdfLaporanPendampinganV468(model) {
  const PDFDocument = muatPdfkit();
  if (!PDFDocument) {
    const e = new Error('PDF belum tersedia');
    e.kode = 'PDF_TIDAK_TERSEDIA'; throw e;
  }
  const doc = new PDFDocument({ size: 'A4',
    margins: { top: ATAS, bottom: 24, left: MARGIN, right: MARGIN },
    bufferPages: true,
    info: { Title: model.judul || 'Laporan Pendampingan',
      Author: 'Monalisa Bapas Jakarta Barat' } });
  const potongan = []; doc.on('data', (c) => potongan.push(c));
  const selesai = new Promise((resolve, reject) => {
    const batas = setTimeout(
      () => reject(new Error('Pembuatan PDF terlalu lama')), 25000);
    doc.on('end', () => { clearTimeout(batas); resolve(Buffer.concat(potongan)); });
    doc.on('error', (e) => { clearTimeout(batas); reject(e); });
  });
  const KIRI = MARGIN; const LEBAR = doc.page.width - MARGIN * 2;
  const BAWAH = doc.page.height - BAWAH_JARAK; let y = ATAS;
  const font = (b, u) => doc.font(b ? 'Helvetica-Bold' : 'Helvetica').fontSize(u);
  const tinggi = (t, l, b, u, g = 2) => { font(b, u);
    return doc.heightOfString(bersih(t) || ' ',
      { width: Math.max(10, l), lineGap: g }); };
  const teks = (t, x, yy, l, b, u, o = {}) => { font(b, u);
    doc.fillColor(o.warna || TEKS).text(bersih(t), x, yy,
      { width: l, lineGap: o.lineGap === undefined ? 2 : o.lineGap,
        align: o.align || 'left' }); };
  const pastikanRuang = (butuh) => {
    if (y + butuh > BAWAH) { doc.addPage(); y = ATAS; }
  };
  const paragraf = (isi, o = {}) => {
    const ukuran = o.ukuran || 10.5;
    for (const para of String(isi || '').split(/\n+/)) {
      const p = para.trim(); if (!p) continue;
      // Paragraf panjang boleh mengalir antarhalaman: gambar
      // per potongan baris supaya tidak terpotong.
      let sisa = p;
      while (sisa) {
        const ruang = BAWAH - y;
        if (ruang < ukuran * 2.2) { doc.addPage(); y = ATAS; continue; }
        font(false, ukuran);
        // Cari potongan terpanjang yang muat di ruang halaman ini.
        let potong = sisa;
        while (potong && tinggi(potong, LEBAR, false, ukuran) > ruang) {
          const batasKata = potong.lastIndexOf(' ', Math.floor(potong.length * 0.85));
          if (batasKata <= 0) break;
          potong = potong.slice(0, batasKata);
        }
        if (!potong) potong = sisa;
        teks(potong, KIRI, y, LEBAR, false, ukuran, { align: 'justify' });
        y += tinggi(potong, LEBAR, false, ukuran) + 5;
        sisa = sisa.slice(potong.length).trim();
        if (sisa) { doc.addPage(); y = ATAS; }
      }
    }
  };
  const judulBagian = (t) => {
    pastikanRuang(34);
    doc.fillColor(EMAS).rect(KIRI, y + 1, 4, 13).fill();
    teks(t, KIRI + 10, y, LEBAR - 10, true, 11, { warna: NAVY });
    y += 20;
  };
  const barisKv = (label, nilai, lebarLabel = 168) => {
    const h = Math.max(tinggi(label, lebarLabel, false, 10.5),
      tinggi(nilai || '-', LEBAR - lebarLabel - 14, false, 10.5)) + 7;
    pastikanRuang(h);
    teks(label, KIRI, y, lebarLabel, false, 10.5, { warna: MUTED });
    teks(':', KIRI + lebarLabel, y, 12, false, 10.5);
    teks(nilai || '-', KIRI + lebarLabel + 14, y,
      LEBAR - lebarLabel - 14, false, 10.5);
    y += h;
  };

  // Kop instansi (logo asli + baris kop Monalisa).
  const kopBaris = (model.kop && model.kop.baris) || [];
  const LOGO = 72;
  const lebarKop = LEBAR - ((model.kop && model.kop.logo) ? LOGO + 10 : 0);
  const tinggiKop = Math.max(kopBaris.reduce((a, b) => a
    + tinggi(b.teks, lebarKop, b.bold, b.ukuran, 0.5) + 1, 0),
    (model.kop && model.kop.logo) ? LOGO : 0);
  if (model.kop && model.kop.logo) {
    try { doc.image(model.kop.logo, KIRI, y, { width: LOGO, height: LOGO }); }
    catch (e) { /* logo gagal tidak menggagalkan laporan */ }
  }
  let ky = y;
  for (const b of kopBaris) {
    teks(b.teks, KIRI + (LEBAR - lebarKop), ky, lebarKop, b.bold,
      b.ukuran, { align: 'center', warna: NAVY, lineGap: 0.5 });
    ky += tinggi(b.teks, lebarKop, b.bold, b.ukuran, 0.5) + 1;
  }
  y += tinggiKop + 6;
  doc.strokeColor('#111111').lineWidth(2.4).moveTo(KIRI, y).lineTo(KIRI + LEBAR, y).stroke(); // v4.87 garis kop ganda hitam
  doc.strokeColor('#111111').lineWidth(0.8).moveTo(KIRI, y + 3.4).lineTo(KIRI + LEBAR, y + 3.4).stroke();
  y += 16;

  const format = model.formatStandar || {};
  const judulBaris = (format.judul && format.judul.length)
    ? format.judul : ['LAPORAN PENDAMPINGAN',
      String(model.tahap || '').toUpperCase()].filter(Boolean);
  judulBaris.forEach((baris, i) => {
    teks(baris, KIRI, y, LEBAR, true, i === 0 ? 14 : 11,
      { align: 'center', warna: NAVY });
    y += i === 0 ? 19 : 16;
  });
  y += 4;
  barisKv('Nomor', model.nomor || '-');
  barisKv('No Register', model.noRegister || '-');
  y += 6;

  // Identitas (otomatis dari data klien/episode).
  for (const [label, nilai] of (model.identitas || [])) barisKv(label, nilai);
  y += 8;

  judulBagian(format.label_waktu || 'A. Waktu dan Tempat');
  if (format.pengantar_waktu) paragraf(format.pengantar_waktu);
  barisKv('Hari / Tanggal', model.hariTanggal || '-');
  barisKv('Tempat', model.tempatPemeriksaan || '-');
  if (model.instansi) barisKv('Instansi', model.instansi);
  y += 8;

  if (format.peserta_terpisah) {
    judulBagian(format.label_peserta || 'B. Peserta');
    paragraf(model.pihakHadir || '-');
    y += 8;
  }

  judulBagian(format.label_hasil || 'B. Hasil Pendampingan');
  if (format.pengantar_hasil) paragraf(format.pengantar_hasil);
  paragraf(model.hasilPemeriksaan || '-');
  if (!format.peserta_terpisah && model.pihakHadir) {
    y += 2;
    paragraf('Pihak yang hadir: ' + model.pihakHadir);
  }
  if (model.kondisiAnak) {
    y += 2;
    paragraf('Kondisi anak/klien: ' + model.kondisiAnak);
  }
  y += 8;

  judulBagian(format.label_tindak || 'C. Tindak Lanjut');
  paragraf(model.tindakLanjut || '-');
  if (model.dasarHukum) {
    y += 2;
    paragraf('Dasar hukum: ' + model.dasarHukum);
  }
  y += 8;
  paragraf(format.penutup
    || 'Demikian laporan pendampingan.');

  // Tanda tangan: Kepala (kiri) + ${ttd_pengirim} (tengah) + PK.
  pastikanRuang(150);
  y += 10;
  const kol = (LEBAR - 110) / 2;
  teks(model.kotaTanggal || '', KIRI + kol + 110, y, kol, false, 10.5);
  y += 18;
  const yTtd = y;
  teks('Mengetahui', KIRI, yTtd, kol, false, 10.5);
  teks('Kepala', KIRI, yTtd + 15, kol, true, 10.5);
  teks('Pembimbing Kemasyarakatan', KIRI + kol + 110, yTtd + 15, kol, true, 10.5);
  teks('${ttd_pengirim}', KIRI + kol, yTtd + 42, 110, false, 10.5,
    { align: 'center' });
  if (model.ttdKepala) {
    try { doc.image(model.ttdKepala, KIRI, yTtd + 32,
      { width: 165, height: 42 }); } catch (e) { /* abaikan */ }
  }
  if (model.ttdPk) {
    try { doc.image(model.ttdPk, KIRI + kol + 110, yTtd + 32,
      { width: 150, height: 46 }); } catch (e) { /* abaikan */ }
  }
  const yNama = yTtd + 82;
  teks(model.namaKepala || '(........................)', KIRI, yNama, kol, true, 10.5);
  teks(model.namaPk || '(........................)', KIRI + kol + 110, yNama, kol, true, 10.5);
  if (model.jabatanPk) {
    teks(model.jabatanPk, KIRI + kol + 110, yNama + 15, kol, false, 9.5,
      { warna: MUTED });
  }
  doc.end();
  return selesai;
}

module.exports = { buatPdfLaporanPendampinganV468 };
