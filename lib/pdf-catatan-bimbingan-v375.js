// v3.75 — PDF Catatan Hasil Bimbingan (Fayhsa 25 Des 2026
// 13:36 WIB contoh format, 13:38 kop + Kepala sesuaikan
// Monalisa sekarang). Pola dokumen asesmen/Profil Klien:
// pratinjau HTML A4 dari model yang sama (server.js
// catatanBimbinganModelV375), PDF sungguhan lokal sesaat di
// memori PDFKit, tidak disimpan, data klien tidak ke luar.
'use strict';
const NAVY = '#0B1F3A'; const EMAS = '#C9A227'; const GARIS = '#D9E1EA';
const TEKS = '#16283C'; const MUTED = '#5B6B7E'; const ABU = '#F6F9FC';
const MARGIN = 36; const ATAS = 28; const BAWAH_JARAK = 40;
function muatPdfkit() {
  if (process.env.MONALISA_PDFKIT_NONAKTIF === '1') return null;
  try { return require('pdfkit'); } catch (e) { return null; }
}
const bersih = (s) => String(s === null || s === undefined ? '' : s)
  .replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/\u00a0/g, ' ');
async function buatPdfCatatanBimbinganV375(model) {
  const PDFDocument = muatPdfkit();
  if (!PDFDocument) { const e = new Error('PDF belum tersedia'); e.kode = 'PDF_TIDAK_TERSEDIA'; throw e; }
  const doc = new PDFDocument({ size: 'A4',
    margins: { top: ATAS, bottom: 24, left: MARGIN, right: MARGIN },
    bufferPages: true,
    info: { Title: model.judul || 'Catatan Hasil Bimbingan', Author: 'Monalisa Bapas Jakarta Barat' } });
  const potongan = []; doc.on('data', (c) => potongan.push(c));
  const selesai = new Promise((resolve, reject) => {
    const batas = setTimeout(() => reject(new Error('Pembuatan PDF terlalu lama')), 25000);
    doc.on('end', () => { clearTimeout(batas); resolve(Buffer.concat(potongan)); });
    doc.on('error', (e) => { clearTimeout(batas); reject(e); });
  });
  const KIRI = MARGIN; const LEBAR = doc.page.width - MARGIN * 2;
  const BAWAH = doc.page.height - BAWAH_JARAK; let y = ATAS;
  const font = (b, u) => doc.font(b ? 'Helvetica-Bold' : 'Helvetica').fontSize(u);
  const tinggi = (t, l, b, u, g = 1.5) => { font(b, u);
    return doc.heightOfString(bersih(t) || ' ', { width: Math.max(10, l), lineGap: g }); };
  const teks = (t, x, yy, l, b, u, o = {}) => { font(b, u);
    doc.fillColor(o.warna || TEKS).text(bersih(t), x, yy,
      { width: l, lineGap: o.lineGap === undefined ? 1.5 : o.lineGap,
        align: o.align || 'left', ...(o.tanpaPecah ? { lineBreak: false } : {}) }); };
  // Fayhsa 25 Des 2026 13:46 WIB: dokumen WAJIB satu
  // halaman A4. Tata letak dihitung dulu sebelum digambar;
  // font B. Saran diturunkan bertahap 10,5 -> 6,5pt sampai
  // seluruh isi muat. Bila saran sangat panjang, sesudah
  // font saran mentok barulah foto/materi/tabel ikut
  // diringkas — tidak pernah menambah halaman kedua dan
  // tidak memotong isi.
  const kopBaris = (model.kop && model.kop.baris) || [];
  // Fayhsa 25 Des 2026 13:53 WIB: logo Kemenimipas kop
  // dibesarkan lagi (56 -> 74pt).
  const LOGO_KOP = 74;
  const tinggiKop = (skala) => Math.max(
    kopBaris.reduce((a, b) => a + tinggi(b.teks,
      LEBAR - ((model.kop && model.kop.logo) ? LOGO_KOP + 10 : 0),
      b.bold, Math.max(7.5, b.ukuran * skala), 0.5) + 1, 0),
    (model.kop && model.kop.logo) ? LOGO_KOP : 0);
  const tinggiTabel = (fontTabel) => (model.baris || []).reduce(
    (a, [label, nilai]) => a + Math.max(
      tinggi(label, 194, false, fontTabel),
      tinggi(nilai, LEBAR - 226, false, fontTabel)) + 6, 0);
  const tinggiBagian = (isi, ukuran) => 18
    + String(isi || '').split(/\n+/).reduce((a, para) =>
      a + tinggi(para || ' ', LEBAR, false, ukuran) + 3, 0) + 5;
  const tinggiTetap = (fotoH, fontTabel, skalaKop) =>
    tinggiKop(skalaKop) + 14 + 19 + 16 + tinggiTabel(fontTabel)
    + 9 + 17 + (model.foto ? fotoH + 15 : 16) + 118;
  let layout = null;
  for (const [fotoH, fontMateri, fontTabel, skalaKop] of [
    [112, 10, 9, 0.94], [96, 9.5, 9, 0.92],
    [80, 9, 8.5, 0.9], [64, 8.5, 8.5, 0.88],
    [52, 8, 8, 0.86], [40, 7.5, 8, 0.84]]) {
    for (let fontSaran = 10.5; fontSaran >= 6.5; fontSaran -= 0.25) {
      const total = ATAS + tinggiTetap(fotoH, fontTabel, skalaKop)
        + tinggiBagian(model.materi, fontMateri)
        + tinggiBagian(model.saran, fontSaran);
      if (total <= BAWAH) {
        layout = { fotoH, fontMateri, fontTabel, skalaKop, fontSaran };
        break;
      }
    }
    if (layout) break;
  }
  if (!layout) layout = { fotoH: 36, fontMateri: 7,
    fontTabel: 7.5, skalaKop: 0.82, fontSaran: 6.5 };
  const ruang = () => {}; // satu halaman: tidak ada addPage
  // Kop Monalisa existing (asesmen/Profil Klien).
  const kop = model.kop || {}; const logoW = kop.logo ? LOGO_KOP : 0;
  const teksX = KIRI + logoW + (kop.logo ? 10 : 0); const teksW = LEBAR - (teksX - KIRI);
  let ky = y;
  for (const b of kop.baris || []) { const ukuranKop = Math.max(7.5, b.ukuran * layout.skalaKop);
    const h = tinggi(b.teks, teksW, b.bold, ukuranKop, 0.5);
    teks(b.teks, teksX, ky, teksW, b.bold, ukuranKop, { align: 'center', lineGap: 0.5, warna: NAVY }); ky += h + 1; }
  const kopH = Math.max(ky - y, logoW);
  if (kop.logo) { try { doc.image(kop.logo, KIRI, y + Math.max(0, (kopH - logoW) / 2),
    { fit: [logoW, logoW], align: 'center', valign: 'center' }); } catch (e) {} }
  y += kopH + 4;
  doc.strokeColor('#111111').lineWidth(2.4).moveTo(KIRI, y).lineTo(KIRI + LEBAR, y).stroke(); // v4.87 garis kop ganda hitam
  doc.strokeColor('#111111').lineWidth(0.8).moveTo(KIRI, y + 3.4).lineTo(KIRI + LEBAR, y + 3.4).stroke();
  y += 10;
  teks('CATATAN HASIL BIMBINGAN', KIRI, y, LEBAR, true, 13.5, { align: 'center', warna: NAVY, lineGap: 0 });
  y += 19;
  // Fayhsa 25 Des 2026 13:52 WIB: Status Klien di tengah,
  // tepat di bawah judul CATATAN HASIL BIMBINGAN.
  teks('Status Klien : ' + (model.statusKlien || 'Belum tercatat'),
    KIRI, y, LEBAR, false, 9.5, { align: 'center', lineGap: 0 });
  y += 16;
  const LBL = 210;
  (model.baris || []).forEach(([label, nilai], i) => {
    const h = Math.max(tinggi(label, LBL - 16, false, layout.fontTabel),
      tinggi(nilai, LEBAR - LBL - 16, false, layout.fontTabel)) + 6;
    ruang(h);
    if (i % 2 === 1) doc.fillColor(ABU).rect(KIRI, y, LEBAR, h).fill();
    doc.strokeColor(GARIS).lineWidth(0.6).rect(KIRI, y, LEBAR, h).stroke();
    doc.strokeColor(GARIS).lineWidth(0.6).moveTo(KIRI + LBL, y).lineTo(KIRI + LBL, y + h).stroke();
    teks(label, KIRI + 8, y + 3, LBL - 16, false, layout.fontTabel, { warna: MUTED });
    teks(nilai, KIRI + LBL + 8, y + 3, LEBAR - LBL - 16, false, layout.fontTabel);
    y += h;
  });
  y += 9;
  const bagian = (judul, isi, ukuranIsi) => {
    doc.fillColor(EMAS).rect(KIRI, y + 1, 4, 12).fill();
    teks(judul, KIRI + 11, y, LEBAR - 11, true, 10.5, { warna: NAVY, lineGap: 0 });
    y += 17;
    for (const para of String(isi || '').split(/\n+/)) {
      teks(para || ' ', KIRI, y, LEBAR, false, ukuranIsi,
        { align: 'justify' });
      y += tinggi(para || ' ', LEBAR, false, ukuranIsi) + 3;
    }
    y += 4;
  };
  bagian('A. Materi Bimbingan', model.materi, layout.fontMateri);
  bagian('B. Saran', model.saran, layout.fontSaran);
  ruang(40);
  doc.fillColor(EMAS).rect(KIRI, y + 1, 4, 13).fill();
  teks('C. Dokumentasi', KIRI + 11, y, LEBAR - 11, true, 10.5, { warna: NAVY, lineGap: 0 });
  y += 17;
  // Foto dokumentasi seperti contoh docx Fayhsa: di tengah
  // halaman, ±70x53mm, garis pemisah abu sebelum + sesudah.
  if (model.foto) {
    const fh = layout.fotoH; const fw = Math.round(fh * 1.42);
    doc.strokeColor('#A0A0A0').lineWidth(1.5).moveTo(KIRI, y).lineTo(KIRI + LEBAR, y).stroke();
    y += 5;
    try { doc.image(model.foto, KIRI + (LEBAR - fw) / 2, y,
      { fit: [fw, fh], align: 'center', valign: 'center' });
      y += fh + 5;
    } catch (e) { teks('Foto dokumentasi tidak terbaca.', KIRI, y, LEBAR, false, 9, { warna: MUTED }); y += 16; }
    doc.strokeColor('#A0A0A0').lineWidth(1.5).moveTo(KIRI, y).lineTo(KIRI + LEBAR, y).stroke();
    y += 5;
  } else { teks('Belum ada foto dokumentasi tercatat.', KIRI, y, LEBAR, false, 9, { warna: MUTED }); y += 16; }
  // Tanda tangan: Mengetahui Kepala + PK spesimen.
  y += 4;
  teks(model.kotaTanggal || '', KIRI + LEBAR / 2, y, LEBAR / 2, false, 9.5);
  y += 17;
  const kolW = LEBAR * 0.40; const xKiri = KIRI; const xKanan = KIRI + LEBAR * 0.60;
  teks('Mengetahui', xKiri, y, kolW, false, 9.5);
  y += 14;
  teks('Kepala', xKiri, y, kolW, true, 9.5);
  teks('Pembimbing Kemasyarakatan', xKanan, y, kolW, true, 9.5);
  const yTtd = y + 15;
  const gambarTtd = (buf, x, lebar = 170, tinggiMaks = 64) => { if (!buf) return;
    try { doc.image(buf, x, yTtd, { fit: [lebar, tinggiMaks], align: 'left', valign: 'center' }); } catch (e) {} };
  // Logo tanda tangan elektronik Kepala persis gambar Fayhsa
  // (perisai gembok + KEMENIMIPAS); Fayhsa 25 Des 2026
  // 13:53 WIB dikecilkan lagi (lebar kolom -> 165pt,
  // tinggi maks 52 -> 40pt).
  gambarTtd(model.ttdKepala, xKiri, 165, 40);
  gambarTtd(model.ttdPk, xKanan);
  // Placeholder barcode Srikandi di tengah blok tanda tangan
  // (Fayhsa 25 Des 2026 13:41 WIB), tampil persis teksnya.
  teks('${ttd_pengirim}', KIRI + LEBAR / 2 - 55, yTtd + 18, 110,
    false, 9.5, { align: 'center', lineGap: 0 });
  y = yTtd + 54;
  teks(model.namaKepala || '(........................)', xKiri, y, kolW, true, 9.5);
  teks(model.namaPk || '(........................)', xKanan, y, kolW, true, 9.5);
  // Fayhsa 25 Des 2026 13:55 WIB: label footer tidak
  // usah dicetak — tanpa garis kaki, label Dicetak dari
  // MONALISA, dan nomor halaman di PDF.
  doc.end(); return selesai;
}
module.exports = { buatPdfCatatanBimbinganV375 };
