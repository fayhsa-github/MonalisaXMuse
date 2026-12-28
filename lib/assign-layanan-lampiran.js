// v3.86 — matriks lampiran wajib Assign Layanan (konsep
// Fayhsa 25-26 Des 2026, keputusan 27 Des 2026 17.37 WIB
// "Tidak bisa simpan sampai lengkap"): satu rumah murni
// tanpa dependensi untuk kelompok layanan -> lampiran
// dasar yang wajib lengkap sebelum assign disimpan.
// Server adalah penentu gerbangnya; UI wizard mencerminkan
// label yang sama. Pidana Pengawasan tercatat di matriks
// walau pintunya menu Pengawasan tersendiri (v1.55), bukan
// Assign Layanan wizard — gerbang pintunya paket berikut.
'use strict';

const KELOMPOK_LAMPIRAN_V386 = {
  litmas_anak: {
    label: 'Litmas Anak',
    lampiran: 'Surat permintaan Litmas dari APH/pengadilan',
  },
  litmas_pasca: {
    label: 'Litmas Pasca-Ajudikasi',
    lampiran: 'Surat usulan/permintaan Litmas dari Lapas/Rutan/LPKA',
  },
  pembimbingan: {
    label: 'Pembimbingan',
    lampiran: 'SK reintegrasi/penetapan yang menjadi dasar pembimbingan',
  },
  pendampingan: {
    label: 'Pendampingan',
    lampiran: 'Surat permintaan pendampingan',
  },
  kerja_sosial: {
    label: 'Pidana Kerja Sosial',
    lampiran: 'Putusan/penetapan hakim pidana kerja sosial',
  },
  pengawasan: {
    label: 'Pidana Pengawasan',
    lampiran: 'Putusan/penetapan hakim pidana pengawasan',
  },
  after_care: {
    label: 'After Care',
    lampiran: 'SK Kepala Bapas (After Care)',
  },
  latihan_kerja_anak: {
    label: 'Pembimbingan Latihan Kerja Anak',
    lampiran: 'Putusan pengadilan pidana pelatihan kerja anak',
  },
};

const LITMAS_ANAK_V386 = new Set([
  'Litmas Diversi', 'Litmas Peradilan Anak',
  'Litmas Anak <12 thn', 'Litmas Perawatan LPAS',
  'Litmas Sidang/Pengadilan', 'Diversi Pengadilan',
]);
const LITMAS_PASCA_V386 = new Set([
  'Litmas PB', 'Litmas CB', 'Litmas CMB', 'Litmas Asimilasi',
  'Litmas CMK', 'Litmas Mutasi', 'Litmas Pembinaan Awal',
  'Litmas Grasi', 'Litmas Perubahan Pidana',
  'Litmas Pembinaan LPKA',
]);

// Kelompok lampiran dari nama layanan kanonik wizard.
// Alias lama generik diterima supaya gerbang tidak bisa
// dilewati lewat nama lama. Tidak dikenal = null (pemanggil
// menolak berarahan, tidak menebak lampirannya).
function kelompokLampiranLayanan(jenisLayanan, program) {
  const jenis = String(jenisLayanan || '').trim();
  const prog = String(program || '').trim().toUpperCase();
  if (LITMAS_ANAK_V386.has(jenis)) return 'litmas_anak';
  if (LITMAS_PASCA_V386.has(jenis)) return 'litmas_pasca';
  if (jenis === 'Litmas') return 'litmas_pasca';
  // v3.88 — latihan kerja anak dicek SEBELUM awalan
  // Pembimbingan: lampirannya putusan pengadilan, bukan
  // SK reintegrasi/penetapan pembimbingan biasa.
  if (jenis === 'Pembimbingan Latihan Kerja Anak'
    || prog === 'LATIHAN_KERJA') return 'latihan_kerja_anak';
  if (jenis.startsWith('Pembimbingan')
    || jenis.startsWith('Program Integrasi')) return 'pembimbingan';
  if (jenis.startsWith('Pendampingan')
    || jenis === 'Pra-Penuntutan') return 'pendampingan';
  if (jenis === 'Pidana Kerja Sosial' || prog === 'KERJA_SOSIAL') {
    return 'kerja_sosial';
  }
  if (jenis === 'Pidana Pengawasan' || jenis === 'Pengawasan'
    || prog === 'PENGAWASAN') return 'pengawasan';
  if (jenis === 'After Care' || prog === 'AFTER_CARE') {
    return 'after_care';
  }
  return null;
}

function lampiranWajibLayanan(jenisLayanan, program) {
  const kelompok = kelompokLampiranLayanan(jenisLayanan, program);
  if (!kelompok) return null;
  return { kelompok, ...KELOMPOK_LAMPIRAN_V386[kelompok] };
}

// Pesan galat gerbang: selalu menyebut lampiran yang kurang
// persis label matriksnya, tanpa detail internal.
function pesanLampiranKurang(jenisLayanan, program) {
  const wajib = lampiranWajibLayanan(jenisLayanan, program);
  if (!wajib) {
    return 'Jenis layanan tidak dikenal — pilih jenis layanan dulu, lalu lampirkan lampiran dasarnya.';
  }
  return `Assign Layanan tidak bisa disimpan sampai lampiran lengkap: lampirkan ${wajib.lampiran} dulu (lampiran wajib ${wajib.label}). Kelengkapan registrasi wajib dituntaskan Kasubsi Registrasi/operator register, tidak dilempar setengah jadi ke PK/menu berikutnya.`;
}

module.exports = {
  KELOMPOK_LAMPIRAN_V386,
  kelompokLampiranLayanan,
  lampiranWajibLayanan,
  pesanLampiranKurang,
};
