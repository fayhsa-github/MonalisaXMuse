// v4.19 — status keperluan Surat Perintah dari semua baris
// Buku Surat Perintah tertaut tugas dan/atau Litmas.
// Baris lama tanpa keperluan_sprint diklaim keperluan yang
// belum terisi: petunjuk teks perihal/tempat menang, selain
// itu urutan keperluan (Kunjungan Klien dulu) — sama dengan
// klaim lama idempoten v4.06.
function petunjukKeperluan(row) {
  const teks = ((row && row.perihal) || '') + ' '
    + ((row && row.tempat) || '');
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
  // 1) keperluan persis menang.
  for (const row of urut) {
    if (row.keperluan_sprint && kodeDaftar.includes(row.keperluan_sprint)
      && !perKode[row.keperluan_sprint]) {
      perKode[row.keperluan_sprint] = row;
      efektif.set(row.id, row.keperluan_sprint);
    }
  }
  // 2) baris lama tanpa keperluan: petunjuk teks, lalu klaim
  // keperluan pertama yang belum terisi.
  for (const row of urut) {
    if (efektif.has(row.id)) continue;
    if (row.keperluan_sprint) continue;
    const petunjuk = petunjukKeperluan(row);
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
