// v4.46 — label dokumen Assign Layanan dinamis per jenis
// layanan (Fayhsa 29 Des 2026 20:41-20:44 WIB): field
// gabungan lama "Nomor surat masuk / SK / putusan" diganti
// label dokumen yang sebenarnya untuk jenis terpilih.
// Satu sumber murni; public/app.js mencerminkan aturan
// yang sama untuk tampilan wizard + chip pembaca dokumen.
// Nilai tersimpan tidak berubah: nomor/tanggal tetap field
// yang sama (no_surat_masuk/tgl_surat_masuk + dasar hukum),
// hanya labelnya yang mengikuti jenis.
'use strict';

function labelDokumenAssignV446(jenisLayanan, kategori, jenisPenyerahan) {
  const jenis = String(jenisLayanan || '').trim();
  // Pelimpahan antar-Bapas: dokumennya surat pelimpahan,
  // apa pun layanan tujuannya.
  if (jenisPenyerahan === 'PELIMPAHAN') {
    return { nomor: 'Nomor Surat Pelimpahan',
      tanggal: 'Tanggal Surat Pelimpahan' };
  }
  // Putusan hakim: Latihan Kerja Anak, Kerja Sosial,
  // Pengawasan, dan bimbingan Anak pasca-ajudikasi
  // (termasuk Latihan Kerja Anak).
  if (jenis === 'Pembimbingan Latihan Kerja Anak'
    || jenis === 'Pidana Kerja Sosial'
    || jenis === 'Pidana Pengawasan' || jenis === 'Pengawasan') {
    return { nomor: 'Nomor Putusan', tanggal: 'Tanggal Putusan' };
  }
  if (jenis === 'After Care') {
    return { nomor: 'Nomor SK Kepala Bapas',
      tanggal: 'Tanggal SK Kepala Bapas' };
  }
  if (jenis.startsWith('Pembimbingan')
    || jenis.startsWith('Program Integrasi')) {
    // Pembimbingan pasca-ajudikasi Dewasa berdasar SK
    // reintegrasi; bimbingan Anak berdasar putusan.
    return kategori === 'Anak'
      ? { nomor: 'Nomor Putusan', tanggal: 'Tanggal Putusan' }
      : { nomor: 'Nomor SK', tanggal: 'Tanggal SK' };
  }
  if (jenis.startsWith('Pendampingan') || jenis === 'Pra-Penuntutan') {
    return { nomor: 'Nomor Surat Permintaan Pendampingan',
      tanggal: 'Tanggal Surat Permintaan Pendampingan' };
  }
  // Litmas (semua jenis, termasuk Diversi Pengadilan) dan
  // jenis belum dipilih: surat masuk permintaan/usulan.
  return { nomor: 'Nomor Surat Masuk', tanggal: 'Tanggal Surat Masuk' };
}

// Label chip pembaca dokumen mengikuti jenis terpilih:
// clue nomor/tanggal dokumen (dasar hukum SK maupun surat
// permintaan) memakai label field tujuannya yang sama;
// tanggal mulai layanan kini bernama Tanggal Registrasi.
function labelClueDokumenV446(field, labelBawaan, jenisLayanan,
  kategori, jenisPenyerahan) {
  const label = labelDokumenAssignV446(jenisLayanan, kategori,
    jenisPenyerahan);
  if (field === 'dasar_hukum_nomor'
    || field === 'no_surat_permintaan') return label.nomor;
  if (field === 'dasar_hukum_tanggal'
    || field === 'tgl_surat_permintaan') return label.tanggal;
  if (field === 'tgl_mulai_layanan') return 'Tanggal Registrasi';
  return labelBawaan;
}

module.exports = { labelDokumenAssignV446, labelClueDokumenV446 };
