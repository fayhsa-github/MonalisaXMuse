// v3.22 — slide login manual Instagram Bapas (Fayhsa 23 Des
// 2026 23:50 WIB bertanya berita dari IG Bapas Jakarta Barat;
// 23:52 WIB: "bangung yang manual dulu, yang resmi nanti").
//
// Admin TU menempel tautan postingan Instagram + judul singkat
// + tanggal postingan di kartu Admin; slide aktif ikut carousel
// login v3.20 sesudah kutipan PASTI dan sebelum berita RSS.
// Jalur otomatis API resmi Instagram TIDAK dibangun di paket
// ini (menyusul nanti); tidak ada scraping Instagram, tidak ada
// gambar dari Instagram — judul teks + label + tanggal saja,
// klik membuka postingan di tab baru. Lib ini hanya validasi
// murni (tautan/judul/tanggal) supaya bisa diuji unit; simpan
// dan hak akses di server.js.
const LABEL_SLIDE_INSTAGRAM_V322 = 'Instagram Bapas Jakarta Barat';
const MAKS_JUDUL_SLIDE_V322 = 160;
const MAKS_SLIDE_MANUAL_PUBLIK_V322 = 8;
const MAKS_SLIDE_TOTAL_V322 = 12; // termasuk kutipan PASTI

// Tautan hanya postingan/reel Instagram resmi:
// https://www.instagram.com/p/<kode>/, /reel/<kode>/,
// /reels/<kode>/, /tv/<kode>/, boleh berawalan nama akun
// (/<akun>/p/<kode>/). Domain lain, http, javascript:/data:,
// dan tautan profil saja ditolak. Hasil dinormalkan ke bentuk
// kanonis tanpa query/fragment (parameter pelacak dibuang).
function tautanInstagramSahV322(nilai) {
  let u;
  try { u = new URL(String(nilai || '').trim()); } catch (e) { return null; }
  if (u.protocol !== 'https:') return null;
  const host = u.hostname.toLowerCase();
  if (host !== 'instagram.com' && host !== 'www.instagram.com') return null;
  const segmen = u.pathname.split('/').filter(Boolean);
  let jenis = null;
  let kode = null;
  const JENIS = ['p', 'reel', 'reels', 'tv'];
  if (segmen.length === 2 && JENIS.includes(segmen[0])) {
    jenis = segmen[0]; kode = segmen[1];
  } else if (segmen.length === 3 && JENIS.includes(segmen[1])
    && /^[A-Za-z0-9._]{1,30}$/.test(segmen[0])) {
    jenis = segmen[1]; kode = segmen[2];
  } else return null;
  if (!/^[A-Za-z0-9_-]{5,64}$/.test(kode || '')) return null;
  if (jenis === 'reels') jenis = 'reel';
  return 'https://www.instagram.com/' + jenis + '/' + kode + '/';
}

function judulSlideBersihV322(nilai) {
  return String(nilai == null ? '' : nilai).replace(/\s+/g, ' ').trim();
}

// Tanggal postingan: kosong = tanggal input (hari ini lokal,
// diberikan pemanggil sebagai 'YYYY-MM-DD'); terisi wajib
// tanggal sah 'YYYY-MM-DD' dan tidak di masa depan.
function tanggalSlideSahV322(nilai, hariIni) {
  const mentah = String(nilai == null ? '' : nilai).trim();
  if (!mentah) return hariIni || null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(mentah)) return null;
  const d = new Date(mentah + 'T12:00:00');
  if (isNaN(d.getTime())) return null;
  const balik = d.getFullYear() + '-'
    + String(d.getMonth() + 1).padStart(2, '0') + '-'
    + String(d.getDate()).padStart(2, '0');
  if (balik !== mentah) return null; // mis. 2026-02-31
  if (hariIni && mentah > hariIni) return null;
  return mentah;
}

// Validasi satu slide manual dari isian Admin TU.
// Mengembalikan { ok:true, slide:{judul,tautan,tanggal} } atau
// { ok:false, error:'pesan bahasa pengguna' }.
function validasiSlideLoginV322(isian, hariIni) {
  const b = (isian && typeof isian === 'object') ? isian : {};
  const judul = judulSlideBersihV322(b.judul);
  if (!judul) {
    return { ok: false, error: 'Judul singkat wajib diisi — tulis ringkasan postingan Instagram-nya.' };
  }
  if (judul.length > MAKS_JUDUL_SLIDE_V322) {
    return {
      ok: false,
      error: 'Judul terlalu panjang — ringkas jadi maksimal '
        + MAKS_JUDUL_SLIDE_V322 + ' karakter.',
    };
  }
  const tautan = tautanInstagramSahV322(b.tautan);
  if (!tautan) {
    return {
      ok: false,
      error: 'Tautan harus tautan postingan atau reel Instagram '
        + '(https://www.instagram.com/p/… atau /reel/…).',
    };
  }
  const tanggal = tanggalSlideSahV322(b.tanggal, hariIni);
  if (!tanggal) {
    return {
      ok: false,
      error: 'Tanggal postingan tidak sah — isi tanggal yang benar atau kosongkan.',
    };
  }
  return { ok: true, slide: { judul, tautan, tanggal } };
}

// Bentuk publik satu slide manual: hanya judul/label/tanggal/
// tautan, sama seperti item berita v3.20 (media = label).
// Tanggal disimpan 'YYYY-MM-DD'; tampil apa adanya.
function slidePublikV322(baris) {
  if (!baris) return null;
  const tautan = tautanInstagramSahV322(baris.tautan);
  const judul = judulSlideBersihV322(baris.judul);
  if (!tautan || !judul) return null;
  return {
    judul: judul.slice(0, MAKS_JUDUL_SLIDE_V322),
    // v3.29 — caption postingan (og:description) cuplikan login;
    // kosong = null, tampilan seperti semula.
    caption: String(baris.caption || '').replace(/\s+/g, ' ').trim().slice(0, 600) || null,
    media: LABEL_SLIDE_INSTAGRAM_V322,
    tanggal: String(baris.tanggal || '').slice(0, 10),
    tautan,
  };
}

module.exports = {
  LABEL_SLIDE_INSTAGRAM_V322,
  MAKS_JUDUL_SLIDE_V322,
  MAKS_SLIDE_MANUAL_PUBLIK_V322,
  MAKS_SLIDE_TOTAL_V322,
  tautanInstagramSahV322,
  judulSlideBersihV322,
  tanggalSlideSahV322,
  validasiSlideLoginV322,
  slidePublikV322,
};
