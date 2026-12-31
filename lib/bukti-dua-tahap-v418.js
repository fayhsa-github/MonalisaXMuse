// v4.18 — bukti pelaksanaan Litmas dua tahap
// (Fayhsa 29 Des 2026 10:38 WIB): bukan limpahan bukti
// dibuat dua tahap — Tahap Kunjungan Klien (foto klien +
// surat tugas Srikandi kunjungan klien) dan Tahap
// Kunjungan Penjamin (foto penjamin, foto RT/RW, surat
// tugas Srikandi kunjungan penjamin, catatan). Limpahan
// satu tahap Kunjungan Penjamin saja.
//
// Aturan wajib mengikuti aturan hidup existing: foto
// klien + dua surat Srikandi wajib bukan limpahan;
// limpahan foto penjamin + surat penjamin wajib. Foto
// penjamin (bukan limpahan) + RT/RW diminta, tampil di
// tahapnya, tidak menghalangi draft (v2.70). Gerbang
// draft = semua tahap selesai menurut item wajibnya.
//
// Murni: masukan boolean keberadaan dokumen, keluaran
// status per tahap untuk server/web/mobile satu sumber.

function item(kode, label, wajib, ada, kurangLabel) {
  return { kode, label, wajib: wajib ? 1 : 0, selesai: ada ? 1 : 0,
    kurang_label: kurangLabel || label.toLowerCase() };
}

function tahap(kode, label, items) {
  const kurang = items.filter(i => i.wajib && !i.selesai)
    .map(i => i.kurang_label);
  const diminta = items.filter(i => !i.wajib && !i.selesai)
    .map(i => i.label.toLowerCase());
  return { kode, label, items,
    selesai: kurang.length === 0 ? 1 : 0,
    status_label: kurang.length === 0 ? 'Selesai' : 'Belum',
    kurang, diminta };
}

function tahapBuktiV418(o) {
  const x = o || {};
  const penjamin = tahap('PENJAMIN', 'Tahap Kunjungan Penjamin', [
    item('FOTO_PENJAMIN', 'Foto penjamin', !!x.limpah,
      !!x.fotoPenjamin, 'foto penjamin (Litmas limpahan)'),
    item('FOTO_RT_RW', 'Foto RT/RW', false, !!x.fotoRtRw),
    // v4.89 — bukti ke korban: tambahan, tidak mandatori,
    // tidak menghalangi draft/anev/TPP (Fayhsa 31 Des 2026).
    item('FOTO_KORBAN', 'Foto korban', false, !!x.fotoKorban),
    item('SURAT_PENJAMIN', 'Surat tugas Srikandi — Kunjungan Penjamin',
      true, !!x.suratPenjamin,
      'surat tugas Srikandi Kunjungan Penjamin (PDF)'),
  ]);
  if (x.limpah) return [penjamin];
  const klien = tahap('KLIEN', 'Tahap Kunjungan Klien', [
    item('FOTO_KLIEN', 'Foto klien', true, !!x.fotoKlien,
      'foto wawancara klien'),
    item('SURAT_KLIEN', 'Surat tugas Srikandi — Kunjungan Klien',
      // Ambigu asal usulan: surat salah satu keperluan
      // memenuhi gerbang lama, PK mengoreksi keperluan.
      !x.ambigu, !!x.suratKlien,
      'surat tugas Srikandi Kunjungan Klien (PDF)'),
  ]);
  if (x.ambigu && !x.suratKlien && !x.suratPenjamin) {
    // Gerbang ambigu lama: minimal satu surat Srikandi.
    klien.kurang.push('surat tugas dari Srikandi (PDF)');
    klien.selesai = 0; klien.status_label = 'Belum';
    penjamin.items = penjamin.items.map(i =>
      i.kode === 'SURAT_PENJAMIN' ? { ...i, wajib: 0 } : i);
    penjamin.kurang = penjamin.kurang.filter(k =>
      !k.startsWith('surat tugas Srikandi Kunjungan Penjamin'));
    penjamin.selesai = penjamin.kurang.length === 0 ? 1 : 0;
    penjamin.status_label = penjamin.selesai ? 'Selesai' : 'Belum';
  } else if (x.ambigu) {
    penjamin.items = penjamin.items.map(i =>
      i.kode === 'SURAT_PENJAMIN' ? { ...i, wajib: 0 } : i);
    penjamin.kurang = penjamin.kurang.filter(k =>
      !k.startsWith('surat tugas Srikandi Kunjungan Penjamin'));
    penjamin.selesai = penjamin.kurang.length === 0 ? 1 : 0;
    penjamin.status_label = penjamin.selesai ? 'Selesai' : 'Belum';
  }
  return [klien, penjamin];
}

function kekuranganTahapV418(daftar) {
  return (daftar || []).flatMap(t => t.kurang || []);
}

module.exports = { tahapBuktiV418, kekuranganTahapV418 };
