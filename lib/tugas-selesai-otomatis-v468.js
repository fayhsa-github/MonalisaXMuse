'use strict';
// v4.68 — Tugas selesai OTOMATIS mengikuti alur + action PK
// (Fayhsa 30 Des 2026 11:42-11:46 WIB): "Tugas pendampingan
// jangan ada tombol selesai ya, itu nanti otomatis sesuai
// alur dan action si pk" + laporan pendampingan dilakukan
// LANGSUNG DI SISTEM: PK mengisi form laporan pendampingan,
// sistem mengenerate PDF-nya persis contoh — tanpa upload
// laporan manual, tanpa Srikandi. Alur pendampingan selesai
// saat laporan digenerate (final).
//
// Satu definisi murni: fakta aktivitas episode (dibaca server
// dari catatan layanan/dokumen episode yang sama) -> selesai
// atau belum + sebab + langkah berikutnya. Tidak ada status
// manual: tombol Selesai dihapus dari Tugas Saya dan server
// menolak menyatakan Selesai manual sebelum action penutup
// alurnya tercatat.
//
// Penutup tiap layanan:
// - Pendampingan: laporan pendampingan digenerate di sistem
//   (tanpa upload manual/Srikandi/anev/TPP untuk tugas ini);
//   hasil pendampingan tercatat (action lama) dan dokumen
//   laporan lama (data historis) juga menutup.
// - Litmas / proses TPP non-Litmas: laporan final Srikandi
//   ter-upload (alur existing, tidak berubah).
// - Pengawasan: lima langkah pengawasan selesai.
// - Kerja Sosial: jam selesai mencapai total jam.
// - After Care: tanggal akhir program lewat.
// - Latihan Kerja Anak: evaluasi akhir tercatat.
// - Pembimbingan: pengakhiran pembimbingan tercatat /
//   episode berakhir.

const LAYANAN = {
  PENDAMPINGAN: 'PENDAMPINGAN',
  LITMAS: 'LITMAS',
  PENGAWASAN: 'PENGAWASAN',
  KERJA_SOSIAL: 'KERJA_SOSIAL',
  AFTER_CARE: 'AFTER_CARE',
  LATIHAN_KERJA: 'LATIHAN_KERJA',
  PEMBIMBINGAN: 'PEMBIMBINGAN',
  LAINNYA: 'LAINNYA',
};

function layananDariProgramJenis(program, jenis, jenisTugas) {
  const p = String(program || '').toUpperCase();
  const j = String(jenis || jenisTugas || '');
  if (p === 'PENDAMPINGAN' || /Pendampingan/i.test(j)) return LAYANAN.PENDAMPINGAN;
  if (p === 'LATIHAN_KERJA' || /Latihan Kerja/i.test(j)) return LAYANAN.LATIHAN_KERJA;
  if (p === 'PENGAWASAN' || /Pengawasan/i.test(j)) return LAYANAN.PENGAWASAN;
  if (p === 'KERJA_SOSIAL' || /Kerja Sosial/i.test(j)) return LAYANAN.KERJA_SOSIAL;
  if (p === 'AFTER_CARE' || /After Care/i.test(j)) return LAYANAN.AFTER_CARE;
  if (['PB', 'CB', 'CMB', 'ASIMILASI', 'ASS'].includes(p)
      || /^Pembimbingan\b/i.test(j)
      || /^Mulai Pembimbingan\b/i.test(String(jenisTugas || '')))
    return LAYANAN.PEMBIMBINGAN;
  if (/Litmas/i.test(j)) return LAYANAN.LITMAS;
  return LAYANAN.LAINNYA;
}

function nilaiSelesaiOtomatis(fakta) {
  const f = fakta || {};
  const layanan = f.layanan || LAYANAN.LAINNYA;
  const hasil = (selesai, sebab, langkahBerikutnya) => ({
    layanan, selesai: !!selesai, sebab: sebab || null,
    langkah_berikutnya: selesai ? null : (langkahBerikutnya || null),
  });
  switch (layanan) {
    case LAYANAN.PENDAMPINGAN:
      if (f.laporan_pendampingan)
        return hasil(true, 'Laporan pendampingan digenerate di sistem');
      if (f.hasil_pendampingan)
        return hasil(true, 'Hasil pendampingan tercatat');
      return hasil(false, null,
        'Isi Laporan Pendampingan di Tugas Saya — digenerate sistem, selesai otomatis tanpa Srikandi');
    case LAYANAN.LITMAS:
      if (f.laporan_final_srikandi)
        return hasil(true, 'Laporan final Srikandi ter-upload');
      return hasil(false, null,
        'Selesaikan alur Litmas sampai laporan final Srikandi ter-upload');
    case LAYANAN.PENGAWASAN:
      if (f.pengawasan_selesai)
        return hasil(true, 'Lima langkah pengawasan selesai');
      return hasil(false, null,
        'Catat langkah pengawasan sampai lima langkah selesai');
    case LAYANAN.KERJA_SOSIAL:
      if (f.jam_kerja_sosial_penuh)
        return hasil(true, 'Jam kerja sosial terpenuhi');
      return hasil(false, null,
        'Catat progres jam kerja sosial sampai total jam terpenuhi');
    case LAYANAN.AFTER_CARE:
      if (f.after_care_lewat)
        return hasil(true, 'Masa program After Care berakhir');
      return hasil(false, null,
        'After Care selesai otomatis saat masa programnya berakhir');
    case LAYANAN.LATIHAN_KERJA:
      if (f.evaluasi_akhir_latihan)
        return hasil(true, 'Evaluasi akhir latihan kerja tercatat');
      return hasil(false, null,
        'Catat sesi latihan kerja, lalu evaluasi akhir di akhir masa putusan');
    case LAYANAN.PEMBIMBINGAN:
      if (f.pembimbingan_berakhir)
        return hasil(true, 'Pengakhiran pembimbingan tercatat');
      return hasil(false, null,
        'Pembimbingan selesai lewat Akhiri Pembimbingan di akhir masa bimbingan');
    default:
      if (f.episode_berakhir)
        return hasil(true, 'Episode layanan berakhir');
      return hasil(false, null,
        'Selesaikan action penutup layanan ini — status selesai mengikuti alurnya');
  }
}

module.exports = { LAYANAN, layananDariProgramJenis, nilaiSelesaiOtomatis };
