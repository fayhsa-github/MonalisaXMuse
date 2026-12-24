// v3.48 — CMS landing page publik + API publik (Fayhsa
// 24 Des 2026 09:32 WIB: isi landing page diatur Admin,
// berita/pejabat foto+nama, kegiatan Bimker dsb yang bukan
// data klien, "kayak cms lah", Hubungi Kami lokasi/nomor
// layanan/media sosial, halaman kaya informasi + API-nya;
// 09:33 WIB: landing jangan terlalu panjang, buatkan menu).
//
// Lib ini hanya validasi murni + bentuk publik isi CMS
// supaya bisa diuji unit; simpan, hak akses, unggahan foto,
// dan hitungan kunjungan di server.js. Isi CMS landing
// BUKAN data klien: berita/kegiatan, pejabat, hubungi kami,
// sambutan. Tidak ada nama/nomor klien yang pernah lewat
// sini. Tautan hanya http/https; teks dibatasi panjangnya
// dan di-escape saat render (halaman publik memakai
// textContent, kartu Admin memakai esc()).
const KATEGORI_BERITA_V348 = [
  'Kegiatan Bimker', 'Kegiatan Bimkemas', 'Pengumuman', 'Berita',
];
const MAKS_JUDUL_BERITA_V348 = 180;
const MAKS_ISI_BERITA_V348 = 2000;
const MAKS_NAMA_PEJABAT_V348 = 120;
const MAKS_JABATAN_PEJABAT_V348 = 160;
const MAKS_BERITA_PUBLIK_V348 = 24;
const MAKS_PEJABAT_PUBLIK_V348 = 30;

function teksSatuBarisV348(nilai, maks) {
  return String(nilai == null ? '' : nilai)
    .replace(/\s+/g, ' ').trim().slice(0, maks);
}
function teksBanyakBarisV348(nilai, maks) {
  return String(nilai == null ? '' : nilai)
    .replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n').trim().slice(0, maks);
}

// Tautan publik hanya http/https utuh; javascript:/data:/
// skema lain, tautan relatif, dan yang ber-spasi ditolak.
// Kosong = null (tautan opsional memang boleh kosong).
function tautanPublikSahV348(nilai) {
  const mentah = String(nilai == null ? '' : nilai).trim();
  if (!mentah) return null;
  if (/\s/.test(mentah) || mentah.length > 600) return undefined;
  let u;
  try { u = new URL(mentah); } catch (e) { return undefined; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return undefined;
  if (!u.hostname || !u.hostname.includes('.')) return undefined;
  return u.toString();
}

// Tanggal berita: kosong = hari ini (diberikan pemanggil);
// terisi wajib 'YYYY-MM-DD' sah dan tidak di masa depan.
function tanggalBeritaSahV348(nilai, hariIni) {
  const mentah = String(nilai == null ? '' : nilai).trim();
  if (!mentah) return hariIni || null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(mentah)) return null;
  const d = new Date(mentah + 'T12:00:00');
  if (isNaN(d.getTime())) return null;
  const balik = d.getFullYear() + '-'
    + String(d.getMonth() + 1).padStart(2, '0') + '-'
    + String(d.getDate()).padStart(2, '0');
  if (balik !== mentah) return null;
  if (hariIni && mentah > hariIni) return null;
  return mentah;
}

function validasiBeritaLandingV348(isian, hariIni) {
  const b = (isian && typeof isian === 'object') ? isian : {};
  const judulMentah = String(b.judul == null ? '' : b.judul)
    .replace(/\s+/g, ' ').trim();
  if (!judulMentah) {
    return { ok: false, error: 'Judul berita/kegiatan wajib diisi.' };
  }
  if (judulMentah.length > MAKS_JUDUL_BERITA_V348) {
    return { ok: false, error: 'Judul terlalu panjang — ringkas jadi maksimal '
      + MAKS_JUDUL_BERITA_V348 + ' karakter.' };
  }
  const isiMentah = String(b.isi == null ? '' : b.isi).trim();
  if (isiMentah.length > MAKS_ISI_BERITA_V348) {
    return { ok: false, error: 'Isi ringkas terlalu panjang — maksimal '
      + MAKS_ISI_BERITA_V348 + ' karakter.' };
  }
  const kategori = KATEGORI_BERITA_V348.includes(b.kategori)
    ? b.kategori : null;
  if (!kategori) {
    return { ok: false, error: 'Kategori harus salah satu: '
      + KATEGORI_BERITA_V348.join(', ') + '.' };
  }
  const tanggal = tanggalBeritaSahV348(b.tanggal, hariIni);
  if (!tanggal) {
    return { ok: false, error: 'Tanggal tidak sah — isi tanggal yang benar, tidak di masa depan, atau kosongkan.' };
  }
  const tautan = tautanPublikSahV348(b.tautan);
  if (tautan === undefined) {
    return { ok: false, error: 'Tautan harus alamat http:// atau https:// yang utuh, atau dikosongkan.' };
  }
  return {
    ok: true,
    berita: {
      judul: judulMentah,
      isi: teksBanyakBarisV348(b.isi, MAKS_ISI_BERITA_V348),
      kategori,
      tanggal,
      tautan,
    },
  };
}

function validasiPejabatLandingV348(isian) {
  const b = (isian && typeof isian === 'object') ? isian : {};
  const nama = teksSatuBarisV348(b.nama, MAKS_NAMA_PEJABAT_V348 + 1);
  if (!nama) return { ok: false, error: 'Nama pejabat wajib diisi.' };
  if (nama.length > MAKS_NAMA_PEJABAT_V348) {
    return { ok: false, error: 'Nama pejabat terlalu panjang — maksimal '
      + MAKS_NAMA_PEJABAT_V348 + ' karakter.' };
  }
  const jabatan = teksSatuBarisV348(b.jabatan, MAKS_JABATAN_PEJABAT_V348 + 1);
  if (!jabatan) return { ok: false, error: 'Jabatan pejabat wajib diisi.' };
  if (jabatan.length > MAKS_JABATAN_PEJABAT_V348) {
    return { ok: false, error: 'Jabatan terlalu panjang — maksimal '
      + MAKS_JABATAN_PEJABAT_V348 + ' karakter.' };
  }
  return { ok: true, pejabat: { nama, jabatan } };
}

// Hubungi Kami + sambutan: semua field teks dibatasi, tautan
// (peta + media sosial) hanya http/https atau kosong.
const FIELD_KONTAK_V348 = [
  ['alamat', 300], ['telepon', 40], ['whatsapp', 40],
  ['email', 120], ['jam_layanan', 160],
];
const FIELD_TAUTAN_KONTAK_V348 = [
  'tautan_peta', 'instagram', 'facebook', 'youtube', 'tiktok', 'x',
];
function validasiPengaturanLandingV348(isian) {
  const b = (isian && typeof isian === 'object') ? isian : {};
  const kontakIn = (b.kontak && typeof b.kontak === 'object') ? b.kontak : {};
  const kontak = {};
  for (const [k, maks] of FIELD_KONTAK_V348) {
    const v = teksSatuBarisV348(kontakIn[k], maks + 1);
    if (v.length > maks) {
      return { ok: false, error: 'Isian Hubungi Kami terlalu panjang ('
        + k.replace(/_/g, ' ') + ', maksimal ' + maks + ' karakter).' };
    }
    kontak[k] = v;
  }
  if (kontak.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(kontak.email)) {
    return { ok: false, error: 'Pos-el Hubungi Kami tidak sah.' };
  }
  for (const k of FIELD_TAUTAN_KONTAK_V348) {
    const t = tautanPublikSahV348(kontakIn[k]);
    if (t === undefined) {
      return { ok: false, error: 'Tautan ' + k.replace(/_/g, ' ')
        + ' harus alamat http:// atau https:// yang utuh, atau dikosongkan.' };
    }
    kontak[k] = t || '';
  }
  const sambutanIn = (b.sambutan && typeof b.sambutan === 'object')
    ? b.sambutan : {};
  const judulSambutan = teksSatuBarisV348(sambutanIn.judul, 181);
  if (judulSambutan.length > 180) {
    return { ok: false, error: 'Judul sambutan terlalu panjang — maksimal 180 karakter.' };
  }
  const isiSambutanMentah = String(sambutanIn.isi == null ? '' : sambutanIn.isi).trim();
  if (isiSambutanMentah.length > 2000) {
    return { ok: false, error: 'Isi sambutan terlalu panjang — maksimal 2000 karakter.' };
  }
  return {
    ok: true,
    kontak,
    sambutan: {
      judul: judulSambutan,
      isi: teksBanyakBarisV348(sambutanIn.isi, 2000),
    },
    statistik_tampil: b.statistik_tampil ? 1 : 0,
  };
}

// Bawaan Hubungi Kami dari config instansi (alamat/telepon/
// pos-el resmi yang sudah ada), media sosial kosong sampai
// Admin TU mengisi — tidak ada alamat/akun dikarang.
function kontakBawaanV348(instansi) {
  const c = instansi || {};
  return {
    alamat: teksSatuBarisV348(c.alamat_kop || c.alamat, 300),
    telepon: teksSatuBarisV348(c.telepon, 40),
    whatsapp: '',
    email: teksSatuBarisV348(c.email, 120),
    jam_layanan: 'Senin–Jumat, 08.00–15.30 WIB',
    tautan_peta: '',
    instagram: '', facebook: '', youtube: '', tiktok: '', x: '',
  };
}
function sambutanBawaanV348(instansi) {
  const nama = teksSatuBarisV348((instansi || {}).nama_panjang, 120)
    || 'Balai Pemasyarakatan';
  return {
    judul: 'Selamat datang di ' + nama,
    isi: 'Kami mendampingi klien pemasyarakatan dan keluarganya melalui '
      + 'penelitian kemasyarakatan, pendampingan, pembimbingan, '
      + 'bimbingan kerja, dan pengawasan — supaya klien kembali ke '
      + 'masyarakat dengan baik dan mandiri.',
  };
}

// Bentuk publik: hanya field tampilan, tautan divalidasi
// ulang (baris lama/rusak tidak pernah bocor apa adanya).
function beritaPublikV348(baris) {
  if (!baris) return null;
  const judul = teksSatuBarisV348(baris.judul, MAKS_JUDUL_BERITA_V348);
  if (!judul) return null;
  const tautan = tautanPublikSahV348(baris.tautan);
  return {
    id: Number(baris.id),
    judul,
    isi: teksBanyakBarisV348(baris.isi, MAKS_ISI_BERITA_V348),
    kategori: KATEGORI_BERITA_V348.includes(baris.kategori)
      ? baris.kategori : 'Berita',
    tanggal: String(baris.tanggal || '').slice(0, 10),
    tautan: tautan || null,
    foto: baris.foto_ada
      ? '/api/publik/landing/berita/' + Number(baris.id) + '/foto' : null,
  };
}
function pejabatPublikV348(baris) {
  if (!baris) return null;
  const nama = teksSatuBarisV348(baris.nama, MAKS_NAMA_PEJABAT_V348);
  const jabatan = teksSatuBarisV348(baris.jabatan, MAKS_JABATAN_PEJABAT_V348);
  if (!nama || !jabatan) return null;
  return {
    id: Number(baris.id),
    nama,
    jabatan,
    foto: baris.foto_ada
      ? '/api/publik/landing/pejabat/' + Number(baris.id) + '/foto' : null,
  };
}
function kontakPublikV348(kontak) {
  const k = (kontak && typeof kontak === 'object') ? kontak : {};
  const hasil = {};
  for (const [f, maks] of FIELD_KONTAK_V348) {
    hasil[f] = teksSatuBarisV348(k[f], maks);
  }
  for (const f of FIELD_TAUTAN_KONTAK_V348) {
    hasil[f] = tautanPublikSahV348(k[f]) || '';
  }
  return hasil;
}

module.exports = {
  KATEGORI_BERITA_V348,
  MAKS_JUDUL_BERITA_V348,
  MAKS_ISI_BERITA_V348,
  MAKS_BERITA_PUBLIK_V348,
  MAKS_PEJABAT_PUBLIK_V348,
  tautanPublikSahV348,
  tanggalBeritaSahV348,
  validasiBeritaLandingV348,
  validasiPejabatLandingV348,
  validasiPengaturanLandingV348,
  kontakBawaanV348,
  sambutanBawaanV348,
  beritaPublikV348,
  pejabatPublikV348,
  kontakPublikV348,
};
