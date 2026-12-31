'use strict';
// v3.64 — Monalisa Mobile tahap 2 (Fayhsa 24 Des 2026 21:12 WIB:
// "Oke lengkapi sekarang aplikasinya ya"). Helper murni endpoint
// mobile tahap 2: pemetaan jenis bukti foto ke jenis dokumen
// existing (satu pintu Langkah Tugas, jenis referensi v1.53/v2.70),
// idempotensi antre offline, normalisasi riwayat + tabel Mona
// untuk kontrak aplikasi. Tanpa dependensi baru.

// Jenis bukti yang boleh diunggah dari mobile = jenis foto bukti
// existing saja. Kunci longgar (kode aplikasi / label persis)
// dipetakan ke label dokumen kanonis; selain itu null (ditolak).
const PETA_JENIS_BUKTI_V364 = {
  wawancara: 'Foto Wawancara Klien',
  foto_wawancara: 'Foto Wawancara Klien',
  'foto wawancara klien': 'Foto Wawancara Klien',
  penjamin: 'Foto Penjamin',
  foto_penjamin: 'Foto Penjamin',
  'foto penjamin': 'Foto Penjamin',
  rt_rw: 'Foto RT/RW Perwakilan Wilayah',
  rtrw: 'Foto RT/RW Perwakilan Wilayah',
  'rt/rw': 'Foto RT/RW Perwakilan Wilayah',
  foto_rt_rw: 'Foto RT/RW Perwakilan Wilayah',
  'foto rt/rw perwakilan wilayah': 'Foto RT/RW Perwakilan Wilayah',
  korban: 'Foto Korban', // v4.89 Litmas saja, tidak mandatori
  foto_korban: 'Foto Korban',
  'foto korban': 'Foto Korban',
  pelaksanaan: 'Foto Bukti Pelaksanaan',
  foto_bukti: 'Foto Bukti Pelaksanaan',
  foto_pelaksanaan: 'Foto Bukti Pelaksanaan',
  'foto bukti pelaksanaan': 'Foto Bukti Pelaksanaan',
  bukti: 'Bukti Pelaksanaan',
  bukti_pelaksanaan: 'Bukti Pelaksanaan',
  'bukti pelaksanaan': 'Bukti Pelaksanaan',
};
function jenisBuktiMobileV364(nilai, adaLitmas) {
  const mentah = String(nilai === null || nilai === undefined ? '' : nilai)
    .trim().replace(/\s+/g, ' ').toLowerCase();
  if (!mentah) return adaLitmas ? 'Foto Wawancara Klien' : 'Bukti Pelaksanaan';
  return PETA_JENIS_BUKTI_V364[mentah] || null;
}
// client_upload_id antre offline: teks pendek aman, kosong = null
// (server membuatkan id sendiri, unggahan tetap diterima sekali).
function bersihClientUploadIdV364(nilai) {
  const s = String(nilai === null || nilai === undefined ? '' : nilai).trim();
  if (!s) return null;
  if (s.length > 80 || !/^[A-Za-z0-9._-]+$/.test(s)) return 'INVALID';
  return s;
}
// Riwayat kontrak aplikasi [{peran, teks}] -> bentuk mesin Mona
// existing [{dari, teks}] (maks 12 terakhir, teks maks 500).
function riwayatMonaMobileV364(riwayat) {
  if (!Array.isArray(riwayat)) return [];
  return riwayat.slice(-12).map(x => {
    if (!x || typeof x.teks !== 'string' || !x.teks.trim()) return null;
    const peran = String(x.peran || x.dari || '').trim().toLowerCase();
    return { dari: ['mona', 'asisten', 'assistant'].includes(peran) ? 'mona' : 'saya',
      teks: x.teks.slice(0, 500) };
  }).filter(Boolean);
}
// Tabel Mona existing {kolom, baris, total?} -> kontrak aplikasi
// {kolom:[], baris:[[]]} semua sel teks; bukan tabel = null.
function tabelMonaMobileV364(tabel) {
  if (!tabel || !Array.isArray(tabel.kolom) || !Array.isArray(tabel.baris)) return null;
  return {
    kolom: tabel.kolom.map(k => String(k === null || k === undefined ? '' : k)),
    baris: tabel.baris.map(r => (Array.isArray(r) ? r : [r])
      .map(c => String(c === null || c === undefined ? '' : c))),
  };
}
module.exports = {
  PETA_JENIS_BUKTI_V364, jenisBuktiMobileV364,
  bersihClientUploadIdV364, riwayatMonaMobileV364, tabelMonaMobileV364,
};
