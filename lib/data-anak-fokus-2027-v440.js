// v4.40 — Fokus Data Anak Belum Lengkap registrasi 2027
// ke depan (Fayhsa 29 Des 2026 19:38 WIB): "Data anak
// belum lengkap di registrasi fokus ke 2027 aja ya,
// meskipun bisa dimunculkan nanti dan diubah selain 2027
// di registrasi."
//
// Artinya:
// - Penanda/tampilan kekurangan + daftar kelengkapan +
//   gerbang anev Layak/Sidang TPP hanya untuk episode
//   registrasi tahun 2027 ke depan.
// - Episode sebelum 2027 tidak difokuskan (tanpa penanda
//   di daftar/Profil/Monitoring, tanpa gerbang), TETAPI
//   kekurangannya tetap terhitung faktual dan tetap bisa
//   dimunculkan + diubah di menu Registrasi bila dicari
//   lewat pintu Ubah Data (konteks pencarian/ubah).
// Definisi kekurangan tetap satu sumber v3.95.
'use strict';
const v395 = require('./data-anak-belum-lengkap-v395');

const TAHUN_FOKUS_DATA_ANAK_V440 = 2027;
const KONTEKS_MUNCUL_SELAIN_2027_V440 = [
  'pencarian-registrasi', 'ubah-data-registrasi',
];

function tahunDariNilaiV440(...nilai) {
  for (const v of nilai) {
    if (v === null || v === undefined || v === '') continue;
    if (typeof v === 'number' && v >= 1900 && v <= 2999) return v;
    const m = String(v).trim().match(/^(19|20)\d{2}/);
    if (m) return Number(String(v).trim().slice(0, 4));
  }
  return null;
}
function fokusRegistrasi2027V440(tahunAtauTanggal) {
  const tahun = tahunDariNilaiV440(tahunAtauTanggal);
  return tahun !== null && tahun >= TAHUN_FOKUS_DATA_ANAK_V440;
}

// opsi: { tahun_registrasi | tanggal_registrasi, konteks }
// konteks 'pencarian-registrasi'/'ubah-data-registrasi'
// memunculkan penanda juga untuk selain 2027 (dicari
// sendiri di Registrasi, tetap bisa diubah); konteks
// lain (daftar, Profil, Monitoring, panel) hanya 2027+.
function statusDataAnakV440(klien, penjaminAktif, opsi) {
  const o = opsi || {};
  const dasar = v395.statusDataAnakV395(klien, penjaminAktif);
  const tahun = tahunDariNilaiV440(
    o.tahun_registrasi, o.tanggal_registrasi);
  const fokus = fokusRegistrasi2027V440(tahun);
  const dicariDiRegistrasi =
    KONTEKS_MUNCUL_SELAIN_2027_V440.includes(o.konteks);
  const kurangFaktual = dasar.berlaku && dasar.kurang.length > 0;
  const tampil = kurangFaktual && (fokus || dicariDiRegistrasi);
  return {
    ...dasar,
    // belum_lengkap = penanda tampil (kompatibel UI lama);
    // kekurangan faktual selalu terbaca terpisah.
    belum_lengkap: tampil,
    belum_lengkap_faktual: kurangFaktual,
    lengkap: dasar.berlaku && dasar.kurang.length === 0,
    label: tampil ? v395.LABEL_BELUM_LENGKAP_V395 : null,
    tahun_registrasi: tahun,
    tahun_fokus: TAHUN_FOKUS_DATA_ANAK_V440,
    fokus_2027: fokus,
    tampil_penanda: tampil,
    // Gerbang anev Layak + Sidang TPP hanya episode 2027+,
    // tidak pernah karena konteks pencarian/ubah.
    gerbang_berlaku: kurangFaktual && fokus,
  };
}

module.exports = {
  TAHUN_FOKUS_DATA_ANAK_V440,
  KONTEKS_MUNCUL_SELAIN_2027_V440,
  tahunDariNilaiV440,
  fokusRegistrasi2027V440,
  statusDataAnakV440,
};
