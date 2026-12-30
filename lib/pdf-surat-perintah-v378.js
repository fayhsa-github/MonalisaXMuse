// v3.78 — Mesin Surat Perintah (Sprint) generik PDF langsung
// tanpa Google (Fayhsa 25 Des 2026 17:49 WIB: surat perintah
// berbeda-beda — Litmas, Pendampingan, Pengawasan, Limpah
// Litmas, lainnya — Fayhsa hanya menentukan seperti apa
// sprint tersebut, tidak buat template satu-satu; 17:50 WIB
// juga klien anak: Litmas anak, pendampingan anak, diversi,
// sidang pengadilan anak, limpah anak).
// Satu definisi jenis di sini: label, klasifikasi arsip,
// redaksi bawaan Menimbang/Dasar/Untuk yang bisa diubah
// Fayhsa di form. Dokumen satu halaman A4, font isi
// menyesuaikan otomatis, kop Monalisa, logo tanda tangan
// elektronik Kepala, placeholder ${ttd_pengirim} di tengah
// blok tanda tangan, footer tidak dicetak.
'use strict';

const DASAR_UMUM = [
  'Undang-Undang Nomor 22 Tahun 2022 tentang Pemasyarakatan;',
];
const DASAR_ANAK = [
  'Undang-Undang Nomor 11 Tahun 2012 tentang Sistem Peradilan Pidana Anak;',
  'Undang-Undang Nomor 22 Tahun 2022 tentang Pemasyarakatan;',
];

const JENIS_SPRINT_V378 = {
  LITMAS: {
    label: 'Penelitian Kemasyarakatan (Litmas)', kode: 'PK.07.01',
    perihal: 'Surat Perintah Pelaksanaan Penelitian Kemasyarakatan',
    menimbang: [
      'bahwa sebagai syarat pelaksanaan penempatan tahanan, perawatan tahanan, pembinaan awal, pemberian asimilasi, cuti mengunjungi keluarga, pembebasan bersyarat, cuti menjelang bebas, dan cuti bersyarat bagi warga binaan pemasyarakatan diperlukan laporan penelitian kemasyarakatan;',
      'bahwa berdasarkan pertimbangan diatas perlu memerintahkan Pembimbing Kemasyarakatan untuk melaksanakan pengumpulan data dan informasi guna penyusunan Laporan Penelitian Kemasyarakatan.',
    ],
    dasar: [...DASAR_UMUM,
      'Peraturan Menteri Hukum dan Hak Asasi Manusia Nomor 7 Tahun 2022 tentang Perubahan Kedua atas Peraturan Menteri Hukum dan Hak Asasi Manusia Nomor 3 Tahun 2018 tentang Syarat dan Tata Cara Pemberian Remisi, Asimilasi, Cuti Mengunjungi Keluarga, Pembebasan Bersyarat, Cuti Menjelang Bebas, dan Cuti Bersyarat;',
      'Surat permintaan Penelitian Kemasyarakatan dari instansi pemohon.'],
    untuk: 'Melaksanakan penggalian data dan informasi dalam rangka pembuatan Laporan Penelitian Kemasyarakatan (Litmas) melalui wawancara dan observasi langsung terhadap klien, penjamin, dan pemerintah setempat di lingkungan tempat tinggal penjamin;',
    lapor: 'Segera melaporkan hasil Penelitian Kemasyarakatan kepada Kepala Balai Pemasyarakatan.',
  },
  PENDAMPINGAN: {
    label: 'Pendampingan', kode: 'PK.07.02',
    perihal: 'Surat Perintah Pelaksanaan Pendampingan Klien',
    menimbang: [
      'bahwa klien pemasyarakatan berhak memperoleh pendampingan Pembimbing Kemasyarakatan dalam proses hukum yang dijalaninya, agar hak-haknya terpenuhi dan kewajibannya dipahami selama proses berlangsung;',
      'bahwa pendampingan diperlukan untuk memastikan klien memperoleh perlakuan yang manusiawi, memahami tahapan dan akibat hukum proses yang dijalaninya, serta tetap terhubung dengan keluarga/penjamin;',
      'bahwa berdasarkan pertimbangan di atas perlu memerintahkan Pembimbing Kemasyarakatan untuk melaksanakan pendampingan klien.',
    ],
    dasar: [...DASAR_UMUM,
      'Surat permintaan pendampingan klien dari instansi pemohon/aparat penegak hukum.'],
    untuk: 'Melaksanakan pendampingan terhadap klien pada setiap tahapan proses hukum di tingkat kepolisian, kejaksaan, dan/atau pengadilan, meliputi kehadiran mendampingi klien, memastikan hak-hak klien terpenuhi, memberikan pemahaman atas tahapan dan kewajiban klien, berkoordinasi dengan aparat penegak hukum serta keluarga/penjamin, dan mencatat jalannya pendampingan;',
    lapor: 'Segera melaporkan hasil pendampingan beserta rekomendasi tindak lanjut kepada Kepala Balai Pemasyarakatan.',
  },
  PENGAWASAN: {
    label: 'Pengawasan', kode: 'PK.07.04',
    perihal: 'Surat Perintah Pelaksanaan Pengawasan Klien',
    menimbang: [
      'bahwa klien yang menjalani program reintegrasi sosial (asimilasi, cuti mengunjungi keluarga, pembebasan bersyarat, cuti menjelang bebas, dan/atau cuti bersyarat) wajib diawasi pelaksanaan syarat dan kewajibannya selama masa bimbingan;',
      'bahwa pengawasan diperlukan untuk memantau kepatuhan klien, mendeteksi sejak dini pelanggaran syarat dan risiko pengulangan tindak pidana, serta melindungi kepentingan masyarakat;',
      'bahwa berdasarkan pertimbangan di atas perlu memerintahkan Pembimbing Kemasyarakatan untuk melaksanakan pengawasan klien.',
    ],
    dasar: [...DASAR_UMUM,
      'Keputusan pemberian program reintegrasi sosial klien yang bersangkutan beserta syarat yang ditetapkan di dalamnya.'],
    untuk: 'Melaksanakan pengawasan terhadap klien, meliputi verifikasi kepatuhan wajib lapor, kunjungan ke tempat tinggal dan/atau tempat kerja klien, wawancara dengan klien, penjamin, dan pemerintah setempat, pemantauan perilaku, pekerjaan, dan pemenuhan syarat program reintegrasi sosial, serta pencatatan setiap pelanggaran syarat yang ditemukan;',
    lapor: 'Segera melaporkan hasil pengawasan beserta rekomendasi tindak lanjut, termasuk usulan pencabutan program bila ditemukan pelanggaran syarat, kepada Kepala Balai Pemasyarakatan untuk diputuskan pejabat berwenang.',
  },
  LIMPAH_LITMAS: {
    label: 'Pelimpahan Penelitian Kemasyarakatan (Limpah Litmas)',
    kode: 'PK.07.01',
    perihal: 'Surat Perintah Pelimpahan Penelitian Kemasyarakatan',
    menimbang: [
      'bahwa permintaan Penelitian Kemasyarakatan yang diterima perlu dilimpahkan pelaksanaannya sesuai wilayah kerja dan ketersediaan Pembimbing Kemasyarakatan;',
      'bahwa berdasarkan pertimbangan di atas perlu memerintahkan Pembimbing Kemasyarakatan untuk melaksanakan Penelitian Kemasyarakatan pelimpahan tersebut.',
    ],
    dasar: [...DASAR_UMUM,
      'Surat pelimpahan permintaan Penelitian Kemasyarakatan dari Balai Pemasyarakatan asal.'],
    untuk: 'Melaksanakan penggalian data dan informasi dalam rangka pembuatan Laporan Penelitian Kemasyarakatan (Litmas) pelimpahan melalui wawancara dan observasi langsung terhadap klien, penjamin, dan pemerintah setempat, serta menyampaikan hasilnya kepada Balai Pemasyarakatan asal melalui Kepala Balai Pemasyarakatan;',
    lapor: 'Segera melaporkan hasil Penelitian Kemasyarakatan pelimpahan kepada Kepala Balai Pemasyarakatan.',
  },
  LITMAS_ANAK: {
    label: 'Penelitian Kemasyarakatan Anak (Litmas Anak)',
    kode: 'PK.07.01', anak: true,
    perihal: 'Surat Perintah Pelaksanaan Penelitian Kemasyarakatan Anak',
    menimbang: [
      'bahwa dalam penanganan perkara anak yang berhadapan dengan hukum diperlukan laporan penelitian kemasyarakatan sebagai bahan pertimbangan penyidik, penuntut umum, dan hakim;',
      'bahwa berdasarkan pertimbangan di atas perlu memerintahkan Pembimbing Kemasyarakatan untuk melaksanakan pengumpulan data dan informasi guna penyusunan Laporan Penelitian Kemasyarakatan Anak.',
    ],
    dasar: [...DASAR_ANAK,
      'Surat permintaan Penelitian Kemasyarakatan Anak dari instansi pemohon.'],
    untuk: 'Melaksanakan penggalian data dan informasi dalam rangka pembuatan Laporan Penelitian Kemasyarakatan (Litmas) Anak melalui wawancara dan observasi langsung terhadap anak, orang tua/wali, dan pemerintah setempat, dengan mengutamakan kepentingan terbaik bagi anak;',
    lapor: 'Segera melaporkan hasil Penelitian Kemasyarakatan Anak kepada Kepala Balai Pemasyarakatan.',
  },
  PENDAMPINGAN_ANAK: {
    label: 'Pendampingan Anak', kode: 'PK.07.02', anak: true,
    perihal: 'Surat Perintah Pelaksanaan Pendampingan Anak',
    menimbang: [
      'bahwa anak yang berhadapan dengan hukum berhak didampingi Pembimbing Kemasyarakatan pada setiap tingkat pemeriksaan;',
      'bahwa berdasarkan pertimbangan di atas perlu memerintahkan Pembimbing Kemasyarakatan untuk melaksanakan pendampingan anak.',
    ],
    dasar: [...DASAR_ANAK,
      'Surat permintaan pendampingan anak dari instansi pemohon.'],
    untuk: 'Melaksanakan pendampingan terhadap anak dalam proses pemeriksaan di tingkat kepolisian, kejaksaan, dan/atau pengadilan, termasuk memastikan hak-hak anak terpenuhi dan kepentingan terbaik bagi anak diutamakan selama proses berlangsung;',
    lapor: 'Segera melaporkan hasil pendampingan anak kepada Kepala Balai Pemasyarakatan.',
  },
  DIVERSI: {
    label: 'Diversi', kode: 'PK.07.02', anak: true,
    perihal: 'Surat Perintah Pelaksanaan Diversi',
    menimbang: [
      'bahwa penyelesaian perkara anak wajib diupayakan melalui diversi dengan pendekatan keadilan restoratif;',
      'bahwa berdasarkan pertimbangan di atas perlu memerintahkan Pembimbing Kemasyarakatan untuk melaksanakan pendampingan dan fasilitasi diversi.',
    ],
    dasar: [...DASAR_ANAK,
      'Surat permintaan pendampingan diversi dari instansi pemohon.'],
    untuk: 'Melaksanakan pendampingan dan fasilitasi musyawarah diversi perkara anak, termasuk menyusun laporan penelitian kemasyarakatan sebagai bahan pertimbangan musyawarah dan memantau pelaksanaan kesepakatan diversi;',
    lapor: 'Segera melaporkan hasil diversi kepada Kepala Balai Pemasyarakatan.',
  },
  SIDANG_PENGADILAN_ANAK: {
    label: 'Sidang Pengadilan Anak', kode: 'PK.07.02', anak: true,
    perihal: 'Surat Perintah Pendampingan Sidang Pengadilan Anak',
    menimbang: [
      'bahwa anak yang menjalani persidangan berhak didampingi Pembimbing Kemasyarakatan dan hakim wajib mempertimbangkan laporan penelitian kemasyarakatan;',
      'bahwa berdasarkan pertimbangan di atas perlu memerintahkan Pembimbing Kemasyarakatan untuk menghadiri dan mendampingi anak dalam sidang pengadilan.',
    ],
    dasar: [...DASAR_ANAK,
      'Surat panggilan/penetapan hari sidang pengadilan anak.'],
    untuk: 'Menghadiri sidang pengadilan anak, mendampingi anak selama persidangan, dan menyampaikan laporan penelitian kemasyarakatan serta rekomendasi Pembimbing Kemasyarakatan kepada hakim;',
    lapor: 'Segera melaporkan hasil sidang pengadilan anak kepada Kepala Balai Pemasyarakatan.',
  },
  LIMPAH_ANAK: {
    label: 'Pelimpahan Litmas Anak (Limpah Anak)',
    kode: 'PK.07.01', anak: true,
    perihal: 'Surat Perintah Pelimpahan Penelitian Kemasyarakatan Anak',
    menimbang: [
      'bahwa permintaan Penelitian Kemasyarakatan Anak yang diterima perlu dilimpahkan pelaksanaannya sesuai wilayah kerja dan ketersediaan Pembimbing Kemasyarakatan;',
      'bahwa berdasarkan pertimbangan di atas perlu memerintahkan Pembimbing Kemasyarakatan untuk melaksanakan Penelitian Kemasyarakatan Anak pelimpahan tersebut.',
    ],
    dasar: [...DASAR_ANAK,
      'Surat pelimpahan permintaan Penelitian Kemasyarakatan Anak dari Balai Pemasyarakatan asal.'],
    untuk: 'Melaksanakan penggalian data dan informasi dalam rangka pembuatan Laporan Penelitian Kemasyarakatan (Litmas) Anak pelimpahan melalui wawancara dan observasi langsung terhadap anak, orang tua/wali, dan pemerintah setempat, serta menyampaikan hasilnya kepada Balai Pemasyarakatan asal melalui Kepala Balai Pemasyarakatan;',
    lapor: 'Segera melaporkan hasil Penelitian Kemasyarakatan Anak pelimpahan kepada Kepala Balai Pemasyarakatan.',
  },
  LAINNYA: {
    label: 'Lainnya', kode: 'PK.07.03',
    perihal: 'Surat Perintah Pelaksanaan Tugas Pembimbingan Kemasyarakatan',
    menimbang: [
      'bahwa dalam rangka pelaksanaan tugas dan fungsi Balai Pemasyarakatan perlu menugaskan Pembimbing Kemasyarakatan;',
      'bahwa berdasarkan pertimbangan di atas perlu memerintahkan Pembimbing Kemasyarakatan untuk melaksanakan tugas dimaksud.',
    ],
    dasar: [...DASAR_UMUM],
    untuk: 'Melaksanakan tugas Pembimbingan Kemasyarakatan sebagaimana ditentukan dalam surat perintah ini;',
    lapor: 'Segera melaporkan hasil pelaksanaan tugas kepada Kepala Balai Pemasyarakatan.',
  },
};

function definisiJenisSprintV378(jenis) {
  return JENIS_SPRINT_V378[String(jenis || '').toUpperCase()] || null;
}
function daftarJenisSprintV378() {
  return Object.entries(JENIS_SPRINT_V378).map(([kode_jenis, d]) => ({
    kode_jenis, label: d.label, kode: d.kode, anak: !!d.anak,
    perihal: d.perihal, menimbang: d.menimbang.join('\n'),
    dasar: d.dasar.join('\n'), untuk: d.untuk,
  }));
}

// v4.21 — isi Surat Perintah Litmas dibedakan per keperluan
// persis contoh Fayhsa 29 Des 2026 11:06 WIB: Kunjungan Klien
// wawancara WBP/klien di instansi asal usulan; Kunjungan
// Penjamin wawancara penjamin di alamatnya + pemerintah
// setempat. Masing-masing PDF dilampiri printout Bukti
// Pelaksanaan Perjalanan Dinas Dalam Kota halaman berikutnya.
const LABEL_USULAN_V421 = { PB:'Pembebasan Bersyarat', CB:'Cuti Bersyarat',
  CMB:'Cuti Menjelang Bebas', ASIMILASI:'Asimilasi',
  INTEGRASI:'Integrasi', DIVERSI:'Diversi' };
function labelUsulanV421(jenis) {
  const j=String(jenis||'').trim(); if(!j) return '';
  return LABEL_USULAN_V421[j.toUpperCase()] || j;
}
function untukKeperluanLitmasV421(o={}) {
  const usulan=labelUsulanV421(o.jenisLitmas);
  const frasaUsulan=usulan ? ' untuk usulan '+usulan : '';
  if (o.keperluan==='KUNJUNGAN_PENJAMIN') {
    const penjamin=String(o.penjaminNama||'').trim();
    const alamat=String(o.penjaminAlamat||'').trim();
    return 'Melaksanakan penggalian data dan informasi dalam rangka pembuatan Laporan Penelitian Kemasyarakatan (Litmas)'+frasaUsulan+'. Penggalian data dan informasi dilakukan dalam bentuk wawancara dan observasi langsung terhadap:\na) Penanggung Jawab/Penjamin'+(penjamin?' bernama '+penjamin:'')+(alamat?' yang Beralamat di '+alamat:'')+'; serta\nb) Pemerintah Setempat yang berada di lingkungan tempat tinggal Penanggung Jawab/Penjamin.';
  }
  if (o.keperluan==='KUNJUNGAN_KLIEN') {
    const klien=String(o.klienNama||'').trim();
    const anak=/anak/i.test(String(o.jenisSprint||'')) || /anak/i.test(String(o.kategori||''));
    return 'Melaksanakan penggalian data dan informasi dalam rangka pembuatan Laporan Penelitian Kemasyarakatan (Litmas)'+frasaUsulan+'. Penggalian data dan informasi dilakukan dalam bentuk wawancara dan observasi langsung terhadap '+(anak?'Anak':'Warga Binaan Pemasyarakatan')+(klien?' bernama '+klien:'')+' yang bersangkutan'+';';
  }
  return null;
}
const NAVY = '#0B1F3A'; const EMAS = '#C9A227';
const TEKS = '#16283C'; const MUTED = '#5B6B7E';
const MARGIN = 42; const ATAS = 30;
function muatPdfkit() {
  if (process.env.MONALISA_PDFKIT_NONAKTIF === '1') return null;
  try { return require('pdfkit'); } catch (e) { return null; }
}
const bersih = (s) => String(s === null || s === undefined ? '' : s)
  .replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/\u00a0/g, ' ');

async function buatPdfSuratPerintahV378(model) {
  const PDFDocument = muatPdfkit();
  if (!PDFDocument) { const e = new Error('PDF belum tersedia'); e.kode = 'PDF_TIDAK_TERSEDIA'; throw e; }
  const doc = new PDFDocument({ size: 'A4',
    margins: { top: ATAS, bottom: 24, left: MARGIN, right: MARGIN },
    bufferPages: true,
    info: { Title: model.judul || 'Surat Perintah',
      Author: 'Monalisa Bapas Jakarta Barat' } });
  const potongan = []; doc.on('data', (c) => potongan.push(c));
  const selesai = new Promise((resolve, reject) => {
    const batas = setTimeout(() => reject(new Error('Pembuatan PDF terlalu lama')), 25000);
    doc.on('end', () => { clearTimeout(batas); resolve(Buffer.concat(potongan)); });
    doc.on('error', (e) => { clearTimeout(batas); reject(e); });
  });
  const KIRI = MARGIN; const LEBAR = doc.page.width - MARGIN * 2;
  const BAWAH = doc.page.height - 36;
  const font = (b, u) => doc.font(b ? 'Helvetica-Bold' : 'Helvetica').fontSize(u);
  const tinggi = (t, l, b, u, g = 1.6) => { font(b, u);
    return doc.heightOfString(bersih(t) || ' ',
      { width: Math.max(10, l), lineGap: g }); };
  const teks = (t, x, yy, l, b, u, o = {}) => { font(b, u);
    doc.fillColor(o.warna || TEKS).text(bersih(t), x, yy,
      { width: l, lineGap: o.lineGap === undefined ? 1.6 : o.lineGap,
        align: o.align || 'left' }); };

  const kopBaris = (model.kop && model.kop.baris) || [];
  const LOGO_KOP = 74;
  const tinggiKop = Math.max(
    kopBaris.reduce((a, b) => a + tinggi(b.teks,
      LEBAR - ((model.kop && model.kop.logo) ? LOGO_KOP + 10 : 0),
      b.bold, Math.max(7.5, b.ukuran * 0.94), 0.5) + 1, 0),
    (model.kop && model.kop.logo) ? LOGO_KOP : 0);
  const LABEL_W = model.formatPenjaminV478 ? 86 : 92;
  const isiW = LEBAR - LABEL_W - 14;
  // Indentasi penomoran rapi (Fayhsa 25 Des 2026 18:07 WIB):
  // nomor di kolom tetap, baris lanjutan sejajar teksnya
  // (hanging indent), bukan kembali ke bawah nomor.
  const NOMOR_W = 20;
  const daftar = (butir, u) => (butir || []).reduce((a, t) =>
    a + String(t).split('\n').reduce((x, baris) =>
      x + tinggi(baris, isiW - NOMOR_W - (/^[ab]\)/.test(baris) ? 18 : 0), false, u), 0) + 2, 0);
  const tinggiIsi = (u) =>
    daftar(model.menimbang, u) + 6 + daftar(model.dasar, u)
    + 22 + (model.kepada || []).reduce((a, [, v]) =>
      a + tinggi(v, isiW - 110, false, u) + 2, 0)
    + 6 + daftar(model.untuk, u);
  // Satu halaman A4: font isi turun bertahap sampai muat.
  let fontIsi = 7;
  for (let u = model.formatPenjaminV478 ? 11 : 10.5; u >= 7; u -= 0.25) {
    if (ATAS + tinggiKop + 14 + 20 + 16 + 18
      + tinggiIsi(u) + 118 <= BAWAH) { fontIsi = u; break; }
  }

  let y = ATAS;
  const kop = model.kop || {}; const logoW = kop.logo ? LOGO_KOP : 0;
  const teksX = KIRI + logoW + (kop.logo ? 10 : 0);
  const teksW = LEBAR - (teksX - KIRI);
  let ky = y;
  for (const b of kop.baris || []) {
    const ukuran = Math.max(7.5, b.ukuran * 0.94);
    teks(b.teks, teksX, ky, teksW, b.bold, ukuran,
      { align: 'center', lineGap: 0.5, warna: model.formatPenjaminV478 ? '#111111' : NAVY });
    ky += tinggi(b.teks, teksW, b.bold, ukuran, 0.5) + 1;
  }
  const kopH = Math.max(ky - y, logoW);
  if (kop.logo) { try { doc.image(kop.logo, KIRI,
    y + Math.max(0, (kopH - logoW) / 2),
    { fit: [logoW, logoW], align: 'center', valign: 'center' }); } catch (e) {} }
  y += kopH + 4;
  doc.strokeColor(model.formatPenjaminV478 ? '#111111' : NAVY).lineWidth(model.formatPenjaminV478 ? 1.6 : 1.8).moveTo(KIRI, y).lineTo(KIRI + LEBAR, y).stroke();
  if (!model.formatPenjaminV478) doc.strokeColor(EMAS).lineWidth(0.9).moveTo(KIRI, y + 3.2).lineTo(KIRI + LEBAR, y + 3.2).stroke();
  y += 12;
  teks('SURAT PERINTAH', KIRI, y, LEBAR, true, 14,
    { align: 'center', warna: model.formatPenjaminV478 ? '#111111' : NAVY, lineGap: 0, underline: !!model.formatPenjaminV478 });
  y += 20;
  teks('NOMOR: ' + (model.nomor || '—'), KIRI, y, LEBAR, false, 10,
    { align: 'center', lineGap: 0 });
  y += 18;
  teks('KEPALA ' + String(model.namaInstansiPanjang || '').toUpperCase(),
    model.formatPenjaminV478 ? KIRI + 104 : KIRI, y,
    model.formatPenjaminV478 ? LEBAR - 104 : LEBAR, true, 10.5,
    { align: model.formatPenjaminV478 ? 'left' : 'center', lineGap: 0 });
  y += 20;

  const barisDaftar = (label, butir) => {
    teks(label, KIRI, y, LABEL_W, false, fontIsi);
    teks(':', KIRI + LABEL_W, y, 12, false, fontIsi);
    // v4.79 numbering Menimbang/Dasar selalu huruf a. b. c.
    // persis lampiran Fayhsa, semua jenis sprint (bukan hanya
    // kunjungan klien/penjamin); Untuk tetap angka 1. 2. 3.
    // dengan sub a) b).
    const huruf = label === 'Menimbang' || label === 'Dasar';
    (butir || []).forEach((t, i) => {
      teks(huruf ? `${String.fromCharCode(97 + i)}.` : `${i + 1}.`,
        KIRI + LABEL_W + 14, y, NOMOR_W - 4, false, fontIsi);
      String(t).split('\n').forEach((baris) => {
        const sub = /^[ab]\)/.test(baris);
        const x = KIRI + LABEL_W + 14 + NOMOR_W + (sub ? 18 : 0);
        const lebar = isiW - NOMOR_W - (sub ? 18 : 0);
        // Nama klien pada Dasar c tebal persis lampiran (**nama**).
        if (baris.includes('**')) {
          const segmen = baris.split('**');
          segmen.forEach((bagian, idx) => {
            if (!bagian) return;
            font(idx % 2 === 1, fontIsi);
            doc.fillColor(TEKS).text(bersih(bagian),
              idx === 0 ? x : undefined, idx === 0 ? y : undefined,
              { width: lebar, lineGap: 1.6, align: 'justify',
                continued: idx < segmen.length - 1 });
          });
        } else {
          teks(baris, x, y, lebar, false, fontIsi,
            { align: 'justify' });
        }
        y += tinggi(baris.replace(/\*\*/g, ''), lebar, false, fontIsi);
      });
      y += 2;
    });
    y += 6;
  };
  barisDaftar('Menimbang', model.menimbang);
  barisDaftar('Dasar', model.dasar);
  teks('MEMERINTAHKAN', KIRI, y, LEBAR, true, 11,
    { align: 'center', warna: model.formatPenjaminV478 ? '#111111' : NAVY, lineGap: 0 });
  y += 20;
  teks('Kepada', KIRI, y, LABEL_W, false, fontIsi);
  teks(':', KIRI + LABEL_W, y, 12, false, fontIsi);
  (model.kepada || []).forEach(([label, nilai]) => {
    teks(label, KIRI + LABEL_W + 14, y, 104, false, fontIsi,
      { warna: model.formatPenjaminV478 ? TEKS : MUTED });
    teks(':', KIRI + LABEL_W + 118, y, 12, false, fontIsi);
    teks(nilai, KIRI + LABEL_W + 130, y, isiW - 116, false, fontIsi);
    y += tinggi(nilai, isiW - 116, false, fontIsi) + 2;
  });
  y += 6;
  barisDaftar('Untuk', model.untuk);

  // Tanda tangan Kepala: placeholder barcode Srikandi di
  // tengah, logo tanda tangan elektronik Kepala di kanan.
  y += 8;
  const kolW = LEBAR * 0.42; const xKanan = KIRI + LEBAR - kolW;
  teks(model.kotaTanggal || '', xKanan, y, kolW, false, 9.5);
  y += 16;
  teks('Kepala,', xKanan, y, kolW, true, 9.5);
  const yTtd = y + 15;
  if (model.ttdKepala) { try { doc.image(model.ttdKepala, xKanan, yTtd,
    { fit: [165, 40], align: 'left', valign: 'center' }); } catch (e) {} }
  teks('${ttd_pengirim}', model.formatPenjaminV478 ? KIRI + 48 : KIRI + LEBAR / 2 - 55, yTtd + 14, 110,
    false, 9.5, { align: model.formatPenjaminV478 ? 'left' : 'center', lineGap: 0 });
  y = yTtd + 54;
  teks(model.namaKepala || '(........................)', xKanan, y, kolW,
    true, 9.5);
  // Footer tidak dicetak (pola v3.75).
  if (model.buktiPelaksanaan) {
    const b=model.buktiPelaksanaan;
    doc.addPage();
    if (model.formatPenjaminV478) {
      // v4.78 halaman 2 sprint Litmas (Kunjungan Klien ke
      // Lapas/Rutan + Kunjungan Penjamin) persis lampiran
      // Fayhsa: judul dua baris hitam, Nomor/Tanggal, tabel
      // tujuh kolom kepala abu-abu dua tingkat, satu baris
      // pelaksana tinggi. Petugas = PK yang ditugaskan
      // (nama/NIP/jabatan jenjang lengkap dari model).
      const X=KIRI+13, W=LEBAR-26;
      let by=52;
      teks('BUKTI PELAKSANAAN PERJALANAN DINAS DALAM KOTA',X,by,W,true,11.5,{align:'center',warna:'#111111',lineGap:0}); by+=16;
      teks(String(model.namaInstansiPanjang||'').toUpperCase(),X,by,W,true,11.5,{align:'center',warna:'#111111',lineGap:0}); by+=42;
      teks('Nomor',X,by,62,true,10.5,{warna:'#111111',lineGap:0});
      teks(':  '+(model.nomor||'-'),X+62,by,W-62,false,10.5,{warna:'#111111',lineGap:0}); by+=18;
      teks('Tanggal',X,by,62,true,10.5,{warna:'#111111',lineGap:0});
      teks(':  '+(b.tanggal||''),X+62,by,W-62,false,10.5,{warna:'#111111',lineGap:0}); by+=34;
      const kolom=[24,158,34,43,70,53,W-24-158-34-43-70-53];
      const xs=[]; { let x=X; for (const w of kolom) { xs.push(x); x+=w; } }
      const sel=(i,yy,w,h,isi,opt={})=>{
        if (opt.abu) doc.fillColor('#D9D9D9').rect(xs[i],yy,w,opt.abuH||h).fill();
        doc.strokeColor('#111111').lineWidth(0.8).rect(xs[i],yy,w,h).stroke();
        if (isi) teks(isi,xs[i]+4,yy+(opt.dy===undefined?7:opt.dy),w-8,!!opt.bold,opt.ukuran||9.5,
          {align:opt.align||'center',warna:'#111111',lineGap:1.2});
      };
      const h1=30,h2=30;
      ['No','Pelaksana SPD','Hari','Tanggal'].forEach((t,i)=>
        sel(i,by,kolom[i],h1+h2,t,{abu:true,abuH:h1+h2-7,bold:true,dy:22}));
      sel(4,by,kolom[4]+kolom[5]+kolom[6],h1,
        'Pejabat / Petugas yang mengesahkan',{abu:true,bold:true,dy:9,ukuran:9});
      by+=h1;
      sel(4,by,kolom[4],h2,'Nama',{abu:true,bold:true,dy:9});
      sel(5,by,kolom[5],h2,'Jabatan',{abu:true,bold:true,dy:9});
      sel(6,by,kolom[6],h2,'Tanda Tangan\ndan Stempel',{abu:true,bold:true,dy:3});
      by+=h2;
      const hIsi=450;
      const pelaksana=(b.nama||'-')+(b.nip?'\nNIP. '+b.nip:'')+(b.jabatan?'\n'+b.jabatan:'');
      sel(0,by,kolom[0],hIsi,'1',{bold:true,dy:4,align:'left'});
      sel(1,by,kolom[1],hIsi,pelaksana,{dy:4,align:'left',ukuran:10});
      for (let i=2;i<7;i++) sel(i,by,kolom[i],hIsi,'');
    } else {
      let by=ATAS;
      teks('BUKTI PELAKSANAAN PERJALANAN DINAS DALAM KOTA',KIRI,by,LEBAR,true,12,{align:'center',warna:NAVY,lineGap:0}); by+=24;
      if (b.keperluanLabel) { teks(b.keperluanLabel+(b.tempat?' — '+b.tempat:''),KIRI,by,LEBAR,false,9.5,{align:'center',warna:MUTED}); by+=20; }
      teks('Nomor',KIRI,by,70,true,10); teks(': '+(model.nomor||'—'),KIRI+70,by,LEBAR-70,false,10); by+=18;
      teks('Tanggal',KIRI,by,70,true,10); teks(':  '+(b.tanggal||''),KIRI+70,by,LEBAR-70,false,10); by+=30;
      // v4.31: tabel satu kesatuan — kepala satu baris (keterangan
      // pengesah di dalam sel kepalanya, tanpa baris pemisah kosong),
      // satu pelaksana satu baris isi lima sel sejajar cukup ruang
      // tanda tangan + stempel, tanpa baris 2 kosong.
      const kolom=[34,190,84,84,LEBAR-34-190-84-84];
      const selTabel=(sel,tinggiBaris,bold=false,ukuran=8.8)=>{
        let x=KIRI;
        sel.forEach((isi,i)=>{ doc.strokeColor(NAVY).lineWidth(0.7).rect(x,by,kolom[i],tinggiBaris).stroke();
          teks(isi,x+5,by+6,kolom[i]-10,bold,ukuran,{align:i===0?'center':'left'}); x+=kolom[i]; });
        by+=tinggiBaris;
      };
      selTabel(['No','Pelaksana SPD','Hari','Tanggal',
        'Pejabat / Petugas yang mengesahkan\nNama / Jabatan / Tanda Tangan dan Stempel'],52,true);
      const pelaksana=(b.nama||'—')+(b.nip?'\nNIP. '+b.nip:'')+(b.jabatan?'\n'+b.jabatan:'');
      selTabel(['1',pelaksana,'','',''],118,false);
    }
  }
  doc.end(); return selesai;
}

module.exports = { JENIS_SPRINT_V378, definisiJenisSprintV378,
  daftarJenisSprintV378, buatPdfSuratPerintahV378,
  labelUsulanV421, untukKeperluanLitmasV421 };
