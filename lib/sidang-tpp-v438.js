'use strict';
// v4.38 — isian Sidang TPP untuk laporan bulanan Operator TPP
// (Fayhsa 29 Des 2026 18:53 WIB). Definisi field satu sumber:
// yang bisa otomatis dari registrasi/Litmas/asesmen tampil
// sebagai deskripsi, sisanya diisi PK. Modul murni tanpa DB.
const FIELD_ISIAN_TPP_V438 = [
  ['no_register_litmas', 'No Register Litmas'],
  ['nama_klien', 'Nama Klien'],
  ['lama_pidana_denda_subsider', 'Lama Pidana, Denda, & Subsider'],
  ['perkara', 'Perkara'],
  ['asal_permohonan', 'Asal Permohonan'],
  ['nama_pk', 'Nama PK'],
  ['tanggal_sidang', 'Tanggal Sidang TPP'],
  ['tanggal_lahir_klien', 'Tanggal Lahir Klien'],
  ['jenis_kelamin_klien', 'Jenis Kelamin Klien'],
  ['pekerjaan_klien', 'Pekerjaan Klien'],
  ['jenis_usulan', 'Jenis Usulan'],
  ['nama_penjamin', 'Nama Penjamin/ Orangtua'],
  ['hubungan_penjamin', 'Hubungan Penjamin/ Wali Dengan Klien'],
  ['pekerjaan_penjamin', 'Pekerjaan Penjamin/ Orangtua'],
  ['alamat_penjamin', 'Alamat Penjamin/ Orangtua'],
  ['tanggal_ditahan', 'Tanggal Ditahan'],
  ['tanggal_setengah', 'Tanggal 1/2 Masa Pidana'],
  ['tanggal_duapertiga', 'Tanggal 2/3 Masa Pidana'],
  ['tanggal_ekspirasi', 'Tanggal Ekspirasi'],
  ['rekomendasi', 'Rekomendasi'],
  ['nilai_rri', 'Nilai RRI'],
  ['deskripsi_usulan', 'Deskripsi Usulan'],
  ['residivisme', 'Residivisme'],
  ['skor_ispn', 'Skor ISPN'],
  ['kategori', 'Kategori'],
  ['kriminogenik', 'Kriminogenik'],
];
const KUNCI_ISIAN_TPP_V438 = FIELD_ISIAN_TPP_V438.map(([k]) => k);
// Diisi PK walau ada nilai otomatis awal (hasil Litmas PK).
const FIELD_PK_TPP_V438 = ['rekomendasi', 'deskripsi_usulan'];
const FIELD_TANGGAL_TPP_V438 = ['tanggal_sidang', 'tanggal_lahir_klien',
  'tanggal_ditahan', 'tanggal_setengah', 'tanggal_duapertiga',
  'tanggal_ekspirasi'];

function bersihV438(v) {
  if (v === undefined || v === null) return null;
  const t = String(v).trim();
  return t || null;
}
function gabungV438(bagian, pemisah = ' • ') {
  return bagian.map(bersihV438).filter(Boolean).join(pemisah) || null;
}
function lamaPidanaDendaSubsiderV438(k) {
  if (!k) return null;
  const lama = bersihV438(k.lama_pidana) || bersihV438(k.vonis);
  return gabungV438([
    lama,
    bersihV438(k.denda) ? 'denda ' + bersihV438(k.denda) : null,
    bersihV438(k.subsider_pidana)
      ? 'subsider ' + bersihV438(k.subsider_pidana) : null,
    bersihV438(k.uang_pengganti)
      ? 'uang pengganti ' + bersihV438(k.uang_pengganti) : null,
    bersihV438(k.subsider_uang_pengganti)
      ? 'subsider uang pengganti ' + bersihV438(k.subsider_uang_pengganti)
      : null,
  ]);
}
function labelJenisKelaminV438(v) {
  const t = String(v || '').trim().toUpperCase();
  if (t === 'L' || t.startsWith('LAKI')) return 'Laki-laki';
  if (t === 'P' || t.startsWith('PEREMPUAN')) return 'Perempuan';
  return bersihV438(v);
}
function angkaKomaV438(n) {
  return Number.isFinite(Number(n))
    ? Number(n).toFixed(2).replace('.', ',') : null;
}
// Ringkasan asesmen dari hasil_json asesmen_klien (satu layanan).
function ringkasAsesmenTppV438(hasil) {
  const h = hasil && typeof hasil === 'object' ? hasil : {};
  const rriA = h.rri && h.rri.bagianA;
  const krim = h.krim || {};
  const ispn = h.ispn || {};
  const nilaiRri = rriA && Number.isFinite(Number(rriA.total))
    && Number(rriA.terjawab) > 0
    ? String(rriA.total) + (rriA.kategori ? ' (' + rriA.kategori + ')' : '')
    : null;
  const skorIspn = ispn.lengkap && Number.isFinite(Number(ispn.nilaiFinal))
    ? angkaKomaV438(ispn.nilaiFinal)
      + (ispn.rekomendasi ? ' (' + ispn.rekomendasi + ')' : '')
    : null;
  const kriminogenik = Number.isFinite(Number(krim.total))
    && Number(krim.terjawab) > 0
    ? String(krim.total) + (krim.kategori ? ' (' + krim.kategori + ')' : '')
    : null;
  return { nilai_rri: nilaiRri, skor_ispn: skorIspn, kriminogenik };
}
// Gabung otomatis + isian PK: otomatis menang untuk field
// deskripsi, PK menang untuk rekomendasi/deskripsi dan field
// yang otomatisnya kosong.
function gabungIsianTppV438(otomatis, manual) {
  const o = otomatis || {}, m = manual || {}, hasil = {};
  for (const kunci of KUNCI_ISIAN_TPP_V438) {
    hasil[kunci] = FIELD_PK_TPP_V438.includes(kunci)
      ? (bersihV438(m[kunci]) || bersihV438(o[kunci]))
      : (bersihV438(o[kunci]) || bersihV438(m[kunci]));
  }
  return hasil;
}
function fieldKurangTppV438(isian) {
  return FIELD_ISIAN_TPP_V438
    .filter(([k]) => !bersihV438(isian && isian[k]))
    .map(([k, label]) => ({ kunci: k, label }));
}
function csvSelV438(v) {
  let t = v === undefined || v === null ? '' : String(v);
  // Cegah formula injection saat dibuka spreadsheet.
  if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;
  return '"' + t.replace(/"/g, '""') + '"';
}
function laporanBulananCsvV438(baris) {
  const kepala = [...FIELD_ISIAN_TPP_V438.map(([, l]) => l),
    'Keputusan', 'Catatan Keputusan'];
  const isi = (baris || []).map(r => [
    ...KUNCI_ISIAN_TPP_V438.map(k => (r.isian || {})[k] || ''),
    r.keputusan || '', r.catatan_keputusan || '',
  ].map(csvSelV438).join(','));
  return '\uFEFF' + [kepala.map(csvSelV438).join(','), ...isi].join('\r\n') + '\r\n';
}
module.exports = {
  FIELD_ISIAN_TPP_V438, KUNCI_ISIAN_TPP_V438, FIELD_PK_TPP_V438,
  FIELD_TANGGAL_TPP_V438, bersihV438, gabungV438,
  lamaPidanaDendaSubsiderV438, labelJenisKelaminV438,
  ringkasAsesmenTppV438, gabungIsianTppV438, fieldKurangTppV438,
  laporanBulananCsvV438, csvSelV438,
};
