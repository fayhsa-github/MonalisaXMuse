// v4.92 — rumah tiap daftar (Fayhsa 31 Des 2026 11:55 WIB):
// Daftar Klien hanya klien Aktif Bimbingan dan Berakhir;
// Litmas daftar semua Litmas; Pendampingan daftar klien
// pendampingan; Pengawasan daftar klien yang dilakukan
// pengawasan. Satu klien satu baris di daftar per klien,
// episode terakhir menjadi wakil barisnya.
'use strict';

function keaktifanDaftarKlienV492(nilai) {
  if (nilai === 'berakhir' || nilai === 'arsip') return 'berakhir';
  // Bawaan Aktif Bimbingan; Berakhir lewat filternya.
  // Nilai lama belum_aktif/litmas_saja/semua tidak lagi
  // membuka himpunan lain di menu Daftar Klien.
  return 'aktif';
}

function kelompokPerKlienV492(rows, berjalanFn) {
  const perKlien = new Map();
  for (const row of rows || []) {
    const kunci = String(row.klien_id);
    let grup = perKlien.get(kunci);
    if (!grup) {
      grup = { wakil: row, jumlah: 0, jumlah_berjalan: 0 };
      perKlien.set(kunci, grup);
    }
    grup.jumlah += 1;
    if (!berjalanFn || berjalanFn(row)) grup.jumlah_berjalan += 1;
  }
  return [...perKlien.values()];
}

module.exports = { keaktifanDaftarKlienV492, kelompokPerKlienV492 };
