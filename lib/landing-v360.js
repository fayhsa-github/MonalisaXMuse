// v3.60 — bagian Pejabat landing model Unit Kerja
// siapkerjabapas.id, desain versi Monalisa/ELBAR,
// semua foto muncul (Fayhsa 24 Des 2026 16:47 WIB:
// "buat juga kek gini modelnya designnya versi
// monalisa, itu semua foto muncul deh").
//
// Lib ini hanya data murni + penurunan jenjang supaya
// bisa diuji unit; penyajian landing, seed foto, dan
// hak akses ada di public/landing.html + server.js.
// Publik HANYA nama + jabatan + foto: NIP/pangkat di
// sumber Unit Kerja SENGAJA tidak diambil/ditampilkan
// (aturan lama sejak seed v3.49).

// Foto pejabat seed Unit Kerja: berkas biner TIDAK ikut
// push teks (pola aset biner existing). Berkas hasil
// unduhan halaman Unit Kerja siapkerjabapas.id
// dipasang terpisah ke data/landing-foto/seed-v360/
// di kedua instance PC sesudah push atas kata Fayhsa;
// seed server menghubungkan foto ke pejabat seed bila
// berkasnya ada. Nama persis seed v3.49 supaya cocok.
// Ketiga belas pejabat berfoto di sumber itu, termasuk
// tiga Kepala Urusan (Fabry Farisi Punandio, Aep
// Suargana, Yekti Galih Selowati) yang sejak v3.50
// tampil inisial karena fotonya tidak ada di file
// landing kiriman Fayhsa.
const FOTO_PEJABAT_SEED_V360 = [
  ['Raden Mas Kristyo Nugroho, A.Md.I.P., S.H., M.H.',
    '01-raden-mas-kristyo-nugroho.jpg'],
  ['Chandra Caniago, S.AP., M.Si',
    '02-chandra-caniago.jpg'],
  ['Unang Sunardi, S.H.', '03-unang-sunardi.jpg'],
  ['Wahyu Priyat Setiawan, S.H.',
    '04-wahyu-priyat-setiawan.jpg'],
  ['Abu Nasar Efendi, S.Pd.I', '05-abu-nasar-efendi.jpg'],
  ['Fardhan Wijaya Kosasi, S.Tr.Pas',
    '06-fardhan-wijaya-kosasi.jpg'],
  ['Candra Septian Saputra, A.Md.IP., S.H.',
    '07-candra-septian-saputra.jpg'],
  ['Fabry Farisi Punandio, S.H., M.M.',
    '08-fabry-farisi-punandio.jpg'],
  ['Ludiana Murtianti Putri, S.T.P., M.Sos.',
    '09-ludiana-murtianti-putri.jpg'],
  ['Aep Suargana, A.MTG., S.H., M.H.',
    '10-aep-suargana.jpg'],
  ['Triana, S.H.', '11-triana.jpg'],
  ['Yekti Galih Selowati, S.Pi., M.H.',
    '12-yekti-galih-selowati.jpg'],
  ['Bayu Santoso, S.H.', '13-bayu-santoso.jpg'],
].map(([nama, berkas]) => ({ nama, berkas }));

// Jenjang pejabat diturunkan dari jabatan CMS existing
// (model Unit Kerja: Kepala Bapas menonjol di atas,
// lalu Kepala Seksi + Kepala Sub Bagian, lalu Kepala
// Subseksi + Kepala Urusan). CMS Admin TU tetap
// mengatur nama/jabatan/foto/urutan; jabatan di luar
// pola itu masuk jenjang terakhir supaya tetap tampil.
// Cermin persis di public/landing.html.
function jenjangPejabatV360(jabatan) {
  const j = String(jabatan || '').trim().toLowerCase();
  if (/^kepala\s+bapas\b/.test(j)) return 1;
  if (/^kepala\s+(seksi|sub\s*bagian)\b/.test(j)) return 2;
  return 3;
}

const LABEL_JENJANG_V360 = {
  1: 'Kepala Bapas',
  2: 'Kepala Seksi & Kepala Sub Bagian',
  3: 'Kepala Subseksi & Kepala Urusan',
};

module.exports = {
  FOTO_PEJABAT_SEED_V360,
  jenjangPejabatV360,
  LABEL_JENJANG_V360,
};
