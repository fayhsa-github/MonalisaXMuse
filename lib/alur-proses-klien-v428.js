'use strict';
/* v4.28, ujung diluruskan v4.93 (Fayhsa 31 Des 2026
   12:32 WIB: "kok bukan berakhir bimbingan ujungnya?").
   Alur ini hanya menandai klien SUDAH AKTIF atau BELUM di
   Bapas: Registrasi -> Program Aktif -> Bimbingan ->
   Berakhir Bimbingan. Litmas/Rekomendasi/Sidang TPP TIDAK di sini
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
        keadaan: aktif ? 'berjalan' : berakhir ? 'selesai' : 'menunggu',
        keterangan: aktif ? 'Aktif Bimbingan' : undefined },
      { key: 'berakhir_bimbingan', label: 'Berakhir Bimbingan',
        keadaan: berakhir ? 'selesai' : 'menunggu',
        keterangan: berakhir ? 'Berakhir — Arsip'
          : aktif ? undefined : 'Belum Aktif Bimbingan' },
    ],
  };
}
module.exports = { alurProsesKlienV428 };
