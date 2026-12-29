'use strict';
/* v4.28 — Alur Proses Klien (Fayhsa 29 Des 2026 11:56-11:57 WIB).
   Alur ini hanya menandai klien SUDAH AKTIF atau BELUM di
   Bapas: Registrasi -> Program Aktif -> Bimbingan ->
   Pembimbingan. Litmas/Rekomendasi/Sidang TPP TIDAK di sini
   (bisa lebih dari satu usulan) — tiap Litmas hanya tampil
   di Alur Litmas/Monitoring episode-nya sendiri. Keadaan
   turunan satu sumber keaktifan server. */
function alurProsesKlienV428({ keaktifan }) {
  const aktif = keaktifan === 'aktif';
  const berakhir = keaktifan === 'berakhir';
  return {
    status_aktif: aktif ? 'aktif' : berakhir ? 'berakhir' : 'belum_aktif',
    tahap: [
      { key: 'registrasi', label: 'Registrasi', keadaan: 'selesai' },
      { key: 'program', label: 'Program Aktif',
        keadaan: aktif || berakhir ? 'selesai' : 'menunggu' },
      { key: 'bimbingan', label: 'Bimbingan',
        keadaan: aktif ? 'berjalan' : berakhir ? 'selesai' : 'menunggu' },
      { key: 'pembimbingan', label: 'Pembimbingan',
        keadaan: aktif ? 'berjalan' : berakhir ? 'selesai' : 'menunggu',
        keterangan: aktif ? 'Aktif Bimbingan'
          : berakhir ? 'Berakhir — Arsip' : 'Belum Aktif Bimbingan' },
    ],
  };
}
module.exports = { alurProsesKlienV428 };
