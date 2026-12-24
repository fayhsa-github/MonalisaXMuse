'use strict';
// v3.63 — fondasi Monalisa Mobile tahap 1 (Fayhsa 24 Des 2026
// 20:36 WIB: "Oke mulain aja"). Helper murni token sesi mobile:
// token acak kriptografis, server hanya menyimpan hash SHA-256,
// token akses berumur pendek + refresh berputar per perangkat.
// Tanpa dependensi baru (crypto bawaan Node).
const crypto = require('node:crypto');

const AKSES_MS_V363 = 15 * 60 * 1000; // token akses 15 menit
const REFRESH_MS_V363 = 30 * 24 * 60 * 60 * 1000; // refresh 30 hari
const PENDING_2FA_MS_V363 = 5 * 60 * 1000; // sesi setengah 2 langkah
const LOGIN_GAGAL_MAKS_V363 = 10; // per IP+identitas
const LOGIN_JENDELA_MS_V363 = 15 * 60 * 1000;

function buatTokenV363() {
  return crypto.randomBytes(32).toString('base64url');
}
function hashTokenV363(token) {
  return crypto.createHash('sha256').update(String(token || '')).digest('hex');
}
function bersihTeksV363(nilai, maks) {
  return String(nilai || '').trim().slice(0, maks || 80);
}

module.exports = {
  AKSES_MS_V363, REFRESH_MS_V363, PENDING_2FA_MS_V363,
  LOGIN_GAGAL_MAKS_V363, LOGIN_JENDELA_MS_V363,
  buatTokenV363, hashTokenV363, bersihTeksV363,
};
