// v3.55 — foto kegiatan Bimker landing bergradasi di
// kotaknya (Fayhsa 24 Des 2026 11:34 WIB mengutip enam
// kartu Kegiatan Bimker seed v3.49: "ini pakein foto
// dengan gradasi ya di kotaknya").
//
// Lib ini hanya data murni pemetaan foto seed supaya
// bisa diuji unit; seed sekali idempoten + hak akses ada
// di server.js, gradasi kotaknya di public/landing.html.
// Berkas foto biner TIDAK ikut push teks (pola aset
// biner existing v3.50): dipasang terpisah ke
// data/landing-foto/seed-v355/ di kedua instance PC
// sesudah push atas kata Fayhsa; seed server
// menghubungkan foto ke berita seed berjudul persis yang
// belum berfoto, ubahan/hapusan Admin TU tidak ditimpa.
//
// Sumber foto: file landing kiriman Fayhsa
// index__15.html (foto kegiatan resmi tertanam di sana).
// Tidak ada foto persis acara pembukaan/penutupan
// angkatan itu di sumber yang bisa dibaca, jadi yang
// dipakai foto kegiatan sejenis dari file yang sama:
// tata boga (peserta menyiapkan adonan soft cookies)
// untuk dua kartu Tata Boga, barber (peserta praktik
// pangkas rambut) untuk dua kartu Barbershop, dan foto
// gedung resmi kementerian untuk dua kartu Satpam
// (foto pelatihan satpam tidak ada di file kiriman
// maupun halaman publik siapkerjabapas.id yang bisa
// dibaca). Potongan kiri/kanan dibedakan supaya kartu
// pembukaan dan penutupan tidak tampil identik. Admin
// TU bisa mengganti foto persisnya lewat CMS Landing
// Page kapan saja; seed tidak menimpa gantian itu.
const FOTO_BERITA_SEED_V355 = [
  ['Penutupan Pelatihan Tata Boga Angkatan II Tahun 2026',
    '01-penutupan-tata-boga-ii.jpg', 'sejenis'],
  ['Pembukaan Pelatihan Tata Boga Angkatan II Tahun 2026',
    '02-pembukaan-tata-boga-ii.jpg', 'sejenis'],
  ['Penutupan Pelatihan Barbershop Angkatan III Tahun 2026',
    '03-penutupan-barbershop-iii.jpg', 'sejenis'],
  ['Pembukaan Pelatihan Barbershop Angkatan III Tahun 2026',
    '04-pembukaan-barbershop-iii.jpg', 'sejenis'],
  ['Penutupan Pelatihan Satuan Pengamanan (Satpam) Angkatan IV Tahun 2026',
    '05-penutupan-satpam-iv.jpg', 'sejenis'],
  ['Pembukaan Pelatihan Satuan Pengamanan (Satpam) Angkatan IV Tahun 2026',
    '06-pembukaan-satpam-iv.jpg', 'sejenis'],
].map(([judul, berkas, jenisFoto]) => ({ judul, berkas, jenisFoto }));

module.exports = {
  FOTO_BERITA_SEED_V355,
};
