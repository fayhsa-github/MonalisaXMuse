// v3.50 — peta landing data API + foto semua pejabat
// (Fayhsa 24 Des 2026 10:26-10:27 WIB: "Itu mapnya nanti
// di sesuain datanya pake api monalisa", "Foto pejabat
// semua ditampilkan", "Iya dari mana aja lah ambil dari
// siapkerja juga boleh").
//
// Lib ini hanya data murni + agregat peta supaya bisa
// diuji unit; penyajian API, seed foto, dan hak akses ada
// di server.js. Peta publik HANYA agregat angka Aktif
// Bimbingan per kecamatan dari partisi yang sama dengan
// peta sebaran internal — tanpa nama/alamat/nomor klien,
// tanpa data pribadi. Angka mengikuti saklar statistik
// agregat Admin TU v3.48 (bawaan MATI): saklar mati =
// wilayah tampil tanpa angka, karena definisi angka
// belum disamakan laporan resmi.

// Foto pejabat seed: berkas biner TIDAK ikut push teks
// (pola aset biner existing: gedung-login, logo, font
// dipasang terpisah di PC). Berkas hasil ekstrak dari
// file landing kiriman Fayhsa (foto resmi tertanam di
// sana) dipasang terpisah ke data/landing-foto/seed-v350/
// di kedua instance PC sesudah push atas kata Fayhsa;
// seed server menghubungkan foto ke pejabat seed bila
// berkasnya ada. Nama persis seed v3.49 supaya cocok.
// Sepuluh dari tiga belas pejabat fotonya ada di file
// kiriman; tiga Kepala Urusan (Fabry Farisi Punandio,
// Aep Suargana, Yekti Galih Selowati) tidak ada fotonya
// di file itu maupun halaman publik yang bisa dibaca,
// jadi tampil inisial sampai Admin TU mengunggah foto
// lewat CMS Landing Page.
const FOTO_PEJABAT_SEED_V350 = [
  ['Raden Mas Kristyo Nugroho, A.Md.I.P., S.H., M.H.',
    '01-raden-mas-kristyo-nugroho.jpg'],
  ['Wahyu Priyat Setiawan, S.H.',
    '02-wahyu-priyat-setiawan.jpg'],
  ['Chandra Caniago, S.AP., M.Si',
    '03-chandra-caniago.jpg'],
  ['Unang Sunardi, S.H.', '04-unang-sunardi.jpg'],
  ['Fardhan Wijaya Kosasi, S.Tr.Pas',
    '05-fardhan-wijaya-kosasi.jpg'],
  ['Ludiana Murtianti Putri, S.T.P., M.Sos.',
    '06-ludiana-murtianti-putri.jpg'],
  ['Bayu Santoso, S.H.', '07-bayu-santoso.jpg'],
  ['Candra Septian Saputra, A.Md.IP., S.H.',
    '08-candra-septian-saputra.jpg'],
  ['Abu Nasar Efendi, S.Pd.I', '09-abu-nasar-efendi.jpg'],
  ['Triana, S.H.', '10-triana.jpg'],
].map(([nama, berkas]) => ({ nama, berkas }));

// Agregat peta publik per kecamatan saja (v3.50,
// ditegaskan lagi v3.87: Fayhsa 27 Des 2026 membatalkan
// rincian kelurahan demi keamanan angka kecil — API
// publik tidak mengirim rincian kelurahan sama sekali).
// daftarKecamatan = [{id, nama}]; barisPartisi = baris
// partisi scope global (flag aktif = Aktif Bimbingan
// turunan satu sumber). tampilAngka mengikuti saklar
// statistik Admin TU: mati = aktif_bimbingan null dan
// angka tidak dihitung/dikirim sama sekali. Klien aktif
// tanpa kecamatan tidak masuk kecamatan mana pun (bukan
// dikarang wilayahnya). Hanya nama kecamatan + jumlah
// agregat yang keluar, tanpa identitas klien.
function agregatPetaPublikV350(daftarKecamatan, barisPartisi, tampilAngka) {
  const daftar = (Array.isArray(daftarKecamatan) ? daftarKecamatan : [])
    .filter(k => k && String(k.nama || '').trim())
    .map(k => ({ id: k.id, nama: String(k.nama).trim() }));
  if (!tampilAngka) {
    return {
      tampil_angka: false,
      keterangan: 'Wilayah kerja delapan kecamatan. Angka agregat '
        + 'per kecamatan ditampilkan sesudah definisinya '
        + 'disamakan dengan laporan resmi.',
      kecamatan: daftar.map(k => ({
        nama: k.nama, aktif_bimbingan: null,
      })),
    };
  }
  const perKecamatan = new Map(daftar.map(k => [String(k.id), 0]));
  for (const r of (Array.isArray(barisPartisi) ? barisPartisi : [])) {
    if (!r || !r.aktif) continue;
    if (r.kecamatan_id === null || r.kecamatan_id === undefined) continue;
    const kunci = String(r.kecamatan_id);
    if (perKecamatan.has(kunci)) {
      perKecamatan.set(kunci, perKecamatan.get(kunci) + 1);
    }
  }
  return {
    tampil_angka: true,
    keterangan: '',
    kecamatan: daftar.map(k => ({
      nama: k.nama,
      aktif_bimbingan: perKecamatan.get(String(k.id)) || 0,
    })),
  };
}

module.exports = {
  FOTO_PEJABAT_SEED_V350,
  agregatPetaPublikV350,
};
