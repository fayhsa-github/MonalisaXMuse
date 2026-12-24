// v3.49 — root elbar.my.id jadi landing + isi awal CMS
// dari siapkerjabapas.id (Fayhsa 24 Des 2026 pagi: route
// Published application elbar.my.id + www sudah ditambahkan
// ke tunnel HTTP localhost:3001, "nanti aku liat langsung
// di elbar.my.id"; isi awal diambil dari siapkerjabapas.id,
// alamat No.12 dikunci Fayhsa, pos-el sesuai dokumen
// PDF/kop resmi).
//
// Lib ini hanya data seed + pengenalan Host publik murni
// supaya bisa diuji unit; penyajian halaman, seed sekali
// idempoten, dan hak akses ada di server.js. Seed BUKAN
// data klien: pejabat nama+jabatan saja (tanpa NIP/
// pangkat), Hubungi Kami resmi, kegiatan Bimker. Tautan
// YouTube di situs sumber tampak placeholder rusak, jadi
// sengaja tidak di-seed.

// Host publik landing: root + www domain ELBAR. Host lain
// (subdomain aplikasi dev/monalisa, localhost, IP) tetap
// halaman login/aplikasi seperti sebelumnya — membedakan
// Host persis daftar ini paling aman karena route tunnel
// root/www memang baru ditambahkan Fayhsa untuk landing,
// sedangkan alamat aplikasi internal petugas tidak berubah
// perilakunya sama sekali.
const HOST_PUBLIK_LANDING_V349 = ['elbar.my.id', 'www.elbar.my.id'];
function hostPublikLandingV349(hostHeader) {
  const host = String(hostHeader || '').trim().toLowerCase()
    .replace(/:\d+$/, '').replace(/\.$/, '');
  return HOST_PUBLIK_LANDING_V349.includes(host);
}

// Pejabat dari siapkerjabapas.id (profil/unit-kerja),
// nama + jabatan saja sesuai kunci Fayhsa; urutan tampil
// Kepala, Kasi, Kasubbag TU, Kasubsi, Kepala Urusan.
const SEED_PEJABAT_V349 = [
  ['Raden Mas Kristyo Nugroho, A.Md.I.P., S.H., M.H.',
    'Kepala Bapas Kelas I Jakarta Barat'],
  ['Wahyu Priyat Setiawan, S.H.',
    'Kepala Seksi Bimbingan Klien Dewasa'],
  ['Chandra Caniago, S.AP., M.Si',
    'Kepala Seksi Bimbingan Klien Anak'],
  ['Unang Sunardi, S.H.', 'Kepala Sub Bagian Tata Usaha'],
  ['Fardhan Wijaya Kosasi, S.Tr.Pas',
    'Kepala Subseksi Bimbingan Kemasyarakatan Klien Dewasa'],
  ['Ludiana Murtianti Putri, S.T.P., M.Sos.',
    'Kepala Subseksi Bimbingan Kerja Klien Dewasa'],
  ['Bayu Santoso, S.H.',
    'Kepala Subseksi Registrasi Klien Dewasa'],
  ['Candra Septian Saputra, A.Md.IP., S.H.',
    'Kepala Subseksi Bimbingan Kemasyarakatan Klien Anak'],
  ['Abu Nasar Efendi, S.Pd.I',
    'Kepala Subseksi Bimbingan Kerja Klien Anak'],
  ['Triana, S.H.', 'Kepala Subseksi Registrasi Klien Anak'],
  ['Fabry Farisi Punandio, S.H., M.M.', 'Kepala Urusan Umum'],
  ['Aep Suargana, A.MTG., S.H., M.H.',
    'Kepala Urusan Kepegawaian'],
  ['Yekti Galih Selowati, S.Pi., M.H.',
    'Kepala Urusan Keuangan'],
].map(([nama, jabatan]) => ({ nama, jabatan }));

// Hubungi Kami dari siapkerjabapas.id dengan kunci Fayhsa:
// alamat No.12 (bukan No.12-13), pos-el kop resmi
// bapas.jakbar@kemenimipas.go.id (bukan Gmail situs),
// YouTube kosong (tautan situs placeholder rusak).
const SEED_KONTAK_V349 = {
  alamat: 'Jalan Palmerah Barat V No.12, Palmerah, Jakarta Barat 11480',
  telepon: '(021) 5483734',
  whatsapp: '0851-8334-3040',
  email: 'bapas.jakbar@kemenimipas.go.id',
  jam_layanan: 'Senin-Kamis 08.00-16.00 WIB, Jumat 08.00-16.30 WIB',
  tautan_peta: 'https://maps.app.goo.gl/3eG4P3Hc2VhqoQ8M7',
  instagram: 'https://www.instagram.com/bapasjakbar/',
  facebook: 'https://www.facebook.com/BapasJakbar',
  youtube: '',
  tiktok: 'https://vt.tiktok.com/ZGJDX4K54/',
  x: 'https://twitter.com/bapas1jakbar',
};

// Kegiatan Bimker terbaru dari halaman Pelatihan Kerja
// siapkerjabapas.id: judul + tanggal persis, isi ringkas
// netral satu kalimat tanpa mengarang detail kegiatan.
const SEED_BERITA_V349 = [
  ['Penutupan Pelatihan Tata Boga Angkatan II Tahun 2026',
    '2026-12-18'],
  ['Pembukaan Pelatihan Tata Boga Angkatan II Tahun 2026',
    '2026-12-15'],
  ['Penutupan Pelatihan Barbershop Angkatan III Tahun 2026',
    '2026-12-11'],
  ['Pembukaan Pelatihan Barbershop Angkatan III Tahun 2026',
    '2026-12-08'],
  ['Penutupan Pelatihan Satuan Pengamanan (Satpam) Angkatan IV Tahun 2026',
    '2026-12-04'],
  ['Pembukaan Pelatihan Satuan Pengamanan (Satpam) Angkatan IV Tahun 2026',
    '2026-12-01'],
].map(([judul, tanggal]) => ({
  judul,
  tanggal,
  kategori: 'Kegiatan Bimker',
  isi: 'Kegiatan bimbingan kerja Bapas Kelas I Jakarta Barat.',
  tautan: null,
}));

module.exports = {
  HOST_PUBLIK_LANDING_V349,
  hostPublikLandingV349,
  SEED_PEJABAT_V349,
  SEED_KONTAK_V349,
  SEED_BERITA_V349,
};
