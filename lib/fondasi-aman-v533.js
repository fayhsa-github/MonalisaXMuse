// v5.33 — Paket A fondasi aman tahap 1 (Fayhsa 31 Des 2026
// 18:35 WIB, sesudah audit Replica Skill): keputusan murni
// fondasi sesi/login satu sumber, tanpa database/express/env
// di lib (nilai env + keacakan diberikan server).
//
// 1. Pembatas login web: angka sama persis Mobile v3.63
//    (10 gagal per IP+identitas dalam 15 menit) supaya web
//    dan Mobile tidak beda kebijakan.
// 2. Rahasia sesi: tidak ada lagi fallback hardcoded di kode.
//    SESSION_SECRET env yang cukup panjang dipakai apa
//    adanya; kosong/terlalu pendek = rahasia acak sementara
//    per proses (sesi lama gugur saat restart, aplikasi
//    tetap jalan — tidak mengunci Fayhsa di luar).
// 3. Header keamanan dasar yang tidak mengubah perilaku:
//    tanpa CSP (UI masih inline script/style; CSP tahap
//    berikutnya sesudah inline dibersihkan).
const crypto = require('crypto');

const LOGIN_GAGAL_MAKS_V533 = 10; // per IP+identitas, sama Mobile
const LOGIN_JENDELA_MS_V533 = 15 * 60 * 1000;
const BATAS_KUNCI_V533 = 5000; // pagar memori pembatas

function kunciLoginV533(ip, identitas) {
  return String(ip || '') + '|'
    + String(identitas || '').trim().toLowerCase();
}

// Pembatas jendela geser di memori proses. `sekarang`
// bisa disuntik test; produksi memakai Date.now.
function buatPembatasLoginV533(pilihan = {}) {
  const maks = pilihan.maks || LOGIN_GAGAL_MAKS_V533;
  const jendelaMs = pilihan.jendelaMs || LOGIN_JENDELA_MS_V533;
  const jam = pilihan.sekarang || (() => Date.now());
  const gagal = new Map();
  function saring(kunci) {
    const batas = jam() - jendelaMs;
    const daftar = (gagal.get(kunci) || []).filter(t => t > batas);
    if (daftar.length) gagal.set(kunci, daftar);
    else gagal.delete(kunci);
    return daftar;
  }
  function pangkas() {
    if (gagal.size <= BATAS_KUNCI_V533) return;
    for (const kunci of [...gagal.keys()]) saring(kunci);
    // Masih penuh (serangan banyak identitas): buang kunci
    // tertua supaya memori tidak tumbuh tanpa batas.
    while (gagal.size > BATAS_KUNCI_V533) {
      gagal.delete(gagal.keys().next().value);
    }
  }
  return {
    // true = identitas ini sedang terkunci, tolak sebelum
    // memeriksa password.
    terkunci(ip, identitas) {
      return saring(kunciLoginV533(ip, identitas)).length >= maks;
    },
    catatGagal(ip, identitas) {
      const kunci = kunciLoginV533(ip, identitas);
      const daftar = saring(kunci);
      daftar.push(jam());
      gagal.set(kunci, daftar);
      pangkas();
      return daftar.length;
    },
    // Login berhasil membersihkan riwayat gagal identitas itu.
    bersihkan(ip, identitas) {
      gagal.delete(kunciLoginV533(ip, identitas));
    },
    jumlahKunci() { return gagal.size; }
  };
}

const PANJANG_RAHASIA_MIN_V533 = 32;

// Mengembalikan { rahasia, sumber } — sumber 'env' bila
// SESSION_SECRET layak, 'acak-sementara' bila tidak.
// Nilai rahasia tidak pernah dicatat pemanggil ke log.
function rahasiaSesiV533(nilaiEnv, acakHex) {
  const dariEnv = String(nilaiEnv || '');
  if (dariEnv.length >= PANJANG_RAHASIA_MIN_V533) {
    return { rahasia: dariEnv, sumber: 'env' };
  }
  const buat = acakHex
    || (() => crypto.randomBytes(48).toString('hex'));
  return { rahasia: buat(), sumber: 'acak-sementara' };
}

// Header keamanan dasar semua respons. Kamera + lokasi
// tetap boleh untuk asal sendiri (kiosk wajib lapor +
// bukti berkoordinat); mikrofon dimatikan.
const HEADER_KEAMANAN_V533 = Object.freeze({
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'same-origin',
  'Permissions-Policy':
    'camera=(self), microphone=(), geolocation=(self)'
});

module.exports = {
  LOGIN_GAGAL_MAKS_V533, LOGIN_JENDELA_MS_V533,
  PANJANG_RAHASIA_MIN_V533, kunciLoginV533,
  buatPembatasLoginV533, rahasiaSesiV533,
  HEADER_KEAMANAN_V533
};
