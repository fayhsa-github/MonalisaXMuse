'use strict';
// v5.32 — Paket E monolit tahap 1 (Fayhsa 31 Des 2026
// 18:29 WIB): domain jenjang PK dipindah utuh dari
// server.js ke lib murni, TANPA ubah perilaku. Label
// jabatan PK selalu jenjang lengkap (v1.71), pool anev
// hanya PK Muda/Madya (v1.31/v1.72). Pengambilan data
// pengguna tetap di server.js; lib ini hanya keputusan
// murni dari baris pengguna yang diberikan.

const JABATAN_FUNGSIONAL =
  ['PK_PERTAMA', 'PK_MUDA', 'PK_MADYA', 'PK_UTAMA'];
const JABATAN_LABEL = {
  PK_PERTAMA: 'Pembimbing Kemasyarakatan Ahli Pertama',
  PK_MUDA: 'Pembimbing Kemasyarakatan Ahli Muda',
  PK_MADYA: 'Pembimbing Kemasyarakatan Ahli Madya',
  PK_UTAMA: 'Pembimbing Kemasyarakatan Ahli Utama',
};
const JABATAN_PERINGKAT =
  { PK_PERTAMA: 1, PK_MUDA: 2, PK_MADYA: 3, PK_UTAMA: 4 };
const JENJANG_DARI_KATA_V171 = {
  pertama: 'PK_PERTAMA', muda: 'PK_MUDA',
  madya: 'PK_MADYA', utama: 'PK_UTAMA',
};
// Varian teks jabatan lama: "Pembimbing Kemasyarakatan
// [Ahli] Pertama/Muda/Madya/Utama" dan "PK [Ahli] ...".
// Teks generik "Pembimbing Kemasyarakatan" saja bukan
// jenjang.
function jenjangDariTeksJabatan(teks) {
  const t = String(teks || '').trim().toLowerCase()
    .replace(/\s+/g, ' ').replace(/\.+$/, '');
  const m = t.match(
    /^(?:pembimbing kemasyarakatan|pk)(?: ahli)? (pertama|muda|madya|utama)$/);
  return m ? JENJANG_DARI_KATA_V171[m[1]] : null;
}
// Derivasi pangkat/golongan: III/a–III/b Ahli Pertama,
// III/c–III/d Ahli Muda, IV/a–IV/c Ahli Madya,
// IV/d–IV/e Ahli Utama.
function jenjangDariPangkat(pangkat) {
  const m = String(pangkat || '')
    .match(/\b(III|IV)\s*\/\s*([a-eA-E])\b/);
  if (!m) return null;
  const gol = m[1] + '/' + m[2].toLowerCase();
  if (['III/a', 'III/b'].includes(gol)) return 'PK_PERTAMA';
  if (['III/c', 'III/d'].includes(gol)) return 'PK_MUDA';
  if (['IV/a', 'IV/b', 'IV/c'].includes(gol)) return 'PK_MADYA';
  if (['IV/d', 'IV/e'].includes(gol)) return 'PK_UTAMA';
  return null;
}
// SATU sumber jenjang efektif PK: jabatan_fungsional
// valid > varian teks jabatan lama > pangkat/golongan
// > bawaan Ahli Pertama.
function jenjangEfektifPK(userRow) {
  if (!userRow) return 'PK_PERTAMA';
  if (JABATAN_FUNGSIONAL.includes(userRow.jabatan_fungsional))
    return userRow.jabatan_fungsional;
  return jenjangDariTeksJabatan(userRow.jabatan)
    || jenjangDariPangkat(userRow.pangkat_golongan)
    || 'PK_PERTAMA';
}
function labelJabatanPK(userRow) {
  return JABATAN_LABEL[jenjangEfektifPK(userRow)];
}
function peringkatJabatan(userRow) {
  if (!userRow) return 1;
  if (userRow.peran && userRow.peran !== 'PK')
    return JABATAN_PERINGKAT[userRow.jabatan_fungsional] || 1;
  return JABATAN_PERINGKAT[jenjangEfektifPK(userRow)] || 1;
}
// Pool pemeriksa anev: PK aktif Ahli Muda/Madya saja
// (Ahli Pertama dan Ahli Utama tidak), dari jenjang
// EFEKTIF bukan kolom mentah saja.
const JABATAN_ANEV = ['PK_MUDA', 'PK_MADYA'];
function adalahPemeriksaAnev(userRow) {
  return !!userRow && userRow.peran === 'PK'
    && Number(userRow.aktif) !== 0
    && JABATAN_ANEV.includes(jenjangEfektifPK(userRow));
}

module.exports = {
  JABATAN_FUNGSIONAL, JABATAN_LABEL, JABATAN_PERINGKAT,
  JENJANG_DARI_KATA_V171, JABATAN_ANEV,
  jenjangDariTeksJabatan, jenjangDariPangkat,
  jenjangEfektifPK, labelJabatanPK, peringkatJabatan,
  adalahPemeriksaAnev,
};
