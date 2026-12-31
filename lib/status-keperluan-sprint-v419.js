// v4.19 — status keperluan Surat Perintah dari semua baris
// Buku Surat Perintah tertaut tugas dan/atau Litmas.
// Baris lama tanpa keperluan_sprint diklaim keperluan yang
// belum terisi: petunjuk teks perihal/tempat menang, selain
// itu urutan keperluan (Kunjungan Klien dulu) — sama dengan
// klaim lama idempoten v4.06.
function petunjukKeperluan(row) {
  const teks = ((row && row.perihal) || '') + ' '
    + ((row && row.tempat) || '');
  if (/kunjungan\s+korban|rumah\s+korban/i.test(teks)) {
    return 'KUNJUNGAN_KORBAN';
  }
  if (/kunjungan\s+orang\s*tua|rumah\s+orang\s*tua/i.test(teks)) {
    return 'KUNJUNGAN_ORANG_TUA';
  }
  if (/kunjungan\s+kepolisian|kepolisian/i.test(teks)) {
    return 'KUNJUNGAN_KEPOLISIAN';
  }
  if (/kunjungan\s+penjamin|rumah\s+penjamin/i.test(teks)) {
    return 'KUNJUNGAN_PENJAMIN';
  }
  if (/kunjungan\s+klien/i.test(teks)) return 'KUNJUNGAN_KLIEN';
  return null;
}
function petakanStatusKeperluanV419(daftarKeperluan, rows) {
  const kodeDaftar = (daftarKeperluan || []).map(k => k.kode);
  const urut = [...(rows || [])].sort((a, b) => a.id - b.id);
  const perKode = {};
  const efektif = new Map();
  // 1) keperluan persis menang. v5.29: nomor lama Anak
  // berkode Dewasa dipetakan padanannya (Klien->Kepolisian,
  // Penjamin->Orang Tua) supaya generate PDF lagi memakai
  // nomor tersimpan itu, tidak mengambil nomor urut baru.
  const ALIAS_V529 = { KUNJUNGAN_KLIEN: 'KUNJUNGAN_KEPOLISIAN',
    KUNJUNGAN_PENJAMIN: 'KUNJUNGAN_ORANG_TUA' };
  for (const row of urut) {
    const kodeEfektif = row.keperluan_sprint
      && kodeDaftar.includes(row.keperluan_sprint)
      ? row.keperluan_sprint
      : (row.keperluan_sprint && ALIAS_V529[row.keperluan_sprint]
        && kodeDaftar.includes(ALIAS_V529[row.keperluan_sprint])
        ? ALIAS_V529[row.keperluan_sprint] : null);
    if (kodeEfektif && !perKode[kodeEfektif]) {
      perKode[kodeEfektif] = row;
      efektif.set(row.id, kodeEfektif);
    }
  }
  // 2) baris lama tanpa keperluan: petunjuk teks, lalu klaim
  // keperluan pertama yang belum terisi.
  for (const row of urut) {
    if (efektif.has(row.id)) continue;
    if (row.keperluan_sprint) continue;
    const petunjukMentah = petunjukKeperluan(row);
    const petunjuk = petunjukMentah
      && kodeDaftar.includes(petunjukMentah) ? petunjukMentah
      : (petunjukMentah && ALIAS_V529[petunjukMentah]
        && kodeDaftar.includes(ALIAS_V529[petunjukMentah])
        ? ALIAS_V529[petunjukMentah] : null);
    const kode = (petunjuk && !perKode[petunjuk] ? petunjuk : null)
      || kodeDaftar.find(k => !perKode[k]) || null;
    if (kode) {
      perKode[kode] = row;
      efektif.set(row.id, kode);
    }
  }
  return {
    perKode,
    rows: urut.map(row => ({
      ...row,
      keperluan_sprint: efektif.get(row.id)
        || row.keperluan_sprint || null,
    })),
  };
}
module.exports = { petakanStatusKeperluanV419, petunjukKeperluan };
