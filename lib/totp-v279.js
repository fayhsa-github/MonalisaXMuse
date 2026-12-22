'use strict';
// v2.79 — Verifikasi 2 Langkah (TOTP) lokal Monalisa.
// Fayhsa 22 Des 2026: "Kasi pilihan aja di menu profil untuk
// verifikasi 2 langkah ya di monalisa". Tanpa layanan luar dan
// tanpa dependensi baru: TOTP = HMAC-SHA1 standar (crypto
// bawaan Node), kode QR dibuat encoder lokal di berkas ini
// (mode byte, koreksi kesalahan M, versi 1-10) — rahasia tidak
// pernah dikirim ke layanan QR/authenticator mana pun.
const crypto = require('crypto');

/* ---------------- Base32 (RFC 4648, tanpa padding) ---------------- */
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function base32Encode(buf) {
  let bits = 0, nilai = 0, hasil = '';
  for (const b of buf) {
    nilai = (nilai << 8) | b; bits += 8;
    while (bits >= 5) { hasil += B32[(nilai >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits > 0) hasil += B32[(nilai << (5 - bits)) & 31];
  return hasil;
}
function base32Decode(teks) {
  const bersih = String(teks || '').toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0, nilai = 0; const out = [];
  for (const c of bersih) {
    nilai = (nilai << 5) | B32.indexOf(c); bits += 5;
    if (bits >= 8) { out.push((nilai >>> (bits - 8)) & 255); bits -= 8; }
  }
  return Buffer.from(out);
}

/* ---------------- TOTP (RFC 6238, SHA-1, 30 detik, 6 digit) ---------------- */
const LANGKAH_DETIK = 30;
function buatRahasia() { return base32Encode(crypto.randomBytes(20)); }
function hotp(rahasiaBase32, counter) {
  const kunci = base32Decode(rahasiaBase32);
  const pesan = Buffer.alloc(8);
  pesan.writeBigUInt64BE(BigInt(counter));
  const h = crypto.createHmac('sha1', kunci).update(pesan).digest();
  const offset = h[h.length - 1] & 0x0f;
  const kode = ((h[offset] & 0x7f) << 24) | (h[offset + 1] << 16)
    | (h[offset + 2] << 8) | h[offset + 3];
  return String(kode % 1000000).padStart(6, '0');
}
function counterSekarang(waktuMs) {
  return Math.floor((waktuMs == null ? Date.now() : waktuMs) / 1000 / LANGKAH_DETIK);
}
// Kembalikan counter yang cocok (jendela ±1 langkah untuk jam HP
// yang sedikit meleset) atau -1. Pemanggil wajib menolak counter
// <= counter terakhir yang sudah dipakai (anti pakai ulang).
function verifikasiTotp(rahasiaBase32, kode, waktuMs) {
  const bersih = String(kode || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(bersih) || !rahasiaBase32) return -1;
  const kini = counterSekarang(waktuMs);
  for (const geser of [0, -1, 1]) {
    const c = kini + geser;
    if (c < 0) continue;
    const cocok = crypto.timingSafeEqual(
      Buffer.from(hotp(rahasiaBase32, c)), Buffer.from(bersih));
    if (cocok) return c;
  }
  return -1;
}
function urlOtpauth({ penerbit, akun, rahasia }) {
  const label = encodeURIComponent(`${penerbit}:${akun}`);
  return `otpauth://totp/${label}?secret=${rahasia}`
    + `&issuer=${encodeURIComponent(penerbit)}&digits=6&period=${LANGKAH_DETIK}`;
}

/* ---------------- Kode cadangan sekali pakai ---------------- */
// 8 kode, masing-masing 10 karakter heksadesimal berkelompok;
// yang disimpan hanya hash SHA-256-nya (entropi kode tinggi,
// hash cepat aman), tampil sekali saat aktivasi.
function buatKodeCadangan(jumlah = 8) {
  const daftar = [];
  for (let i = 0; i < jumlah; i++) {
    const hex = crypto.randomBytes(5).toString('hex').toUpperCase();
    daftar.push(`${hex.slice(0, 5)}-${hex.slice(5)}`);
  }
  return daftar;
}
function normalisasiKodeCadangan(kode) {
  return String(kode || '').toUpperCase().replace(/[^0-9A-F]/g, '');
}
function hashKodeCadangan(kode) {
  return crypto.createHash('sha256')
    .update(normalisasiKodeCadangan(kode)).digest('hex');
}
function tampakKodeCadangan(kode) {
  return /^[0-9A-Fa-f]{5}-?[0-9A-Fa-f]{5}$/.test(String(kode || '').trim());
}

/* ---------------- Encoder QR lokal (byte, ECC M, v1-10) ---------------- */
// Tabel blok koreksi kesalahan level M: [ecPerBlok, [[jmlBlok, dataPerBlok], ...]]
const QR_BLOK_M = {
  1: [10, [[1, 16]]], 2: [16, [[1, 28]]], 3: [26, [[1, 44]]],
  4: [18, [[2, 32]]], 5: [24, [[2, 43]]], 6: [16, [[4, 27]]],
  7: [18, [[4, 31]]], 8: [22, [[2, 38], [2, 39]]],
  9: [22, [[3, 36], [2, 37]]], 10: [26, [[4, 43], [1, 44]]],
};
const QR_PUSAT_SEJAJAR = {
  1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34],
  7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50],
};
const QR_SISA_BIT = { 1: 0, 2: 7, 3: 7, 4: 7, 5: 7, 6: 7, 7: 0, 8: 0, 9: 0, 10: 0 };
// GF(256) primitif 0x11D untuk Reed-Solomon.
const GF_EXP = new Array(512), GF_LOG = new Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x; GF_LOG[x] = i;
    x <<= 1; if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
}
function gfKali(a, b) { return a && b ? GF_EXP[GF_LOG[a] + GF_LOG[b]] : 0; }
function rsGenerator(derajat) {
  let poli = [1];
  for (let i = 0; i < derajat; i++) {
    const berikut = new Array(poli.length + 1).fill(0);
    for (let j = 0; j < poli.length; j++) {
      berikut[j] ^= gfKali(poli[j], GF_EXP[i]);
      berikut[j + 1] ^= poli[j];
    }
    poli = berikut;
  }
  return poli; // koefisien pangkat naik, poli[derajat] = 1
}
function rsSisa(data, derajat) {
  const gen = rsGenerator(derajat);
  const sisa = new Array(derajat).fill(0);
  for (const b of data) {
    const faktor = b ^ sisa.shift();
    sisa.push(0);
    // gen koefisien pangkat naik; pembagian sintetik memakai
    // urutan menurun tanpa koefisien pangkat tertinggi (=1).
    for (let i = 0; i < derajat; i++) sisa[i] ^= gfKali(gen[derajat - 1 - i], faktor);
  }
  return sisa;
}
function qrCodewords(teks) {
  const bytes = Buffer.from(String(teks), 'utf8');
  for (let versi = 1; versi <= 10; versi++) {
    const [ecPerBlok, grup] = QR_BLOK_M[versi];
    const totalData = grup.reduce((s, [n, d]) => s + n * d, 0);
    const bitPanjang = versi <= 9 ? 8 : 16;
    if (4 + bitPanjang + bytes.length * 8 > totalData * 8) continue;
    // Aliran bit: mode byte 0100 + panjang + data + terminator + pad.
    const bit = [];
    const dorong = (nilai, panjang) => {
      for (let i = panjang - 1; i >= 0; i--) bit.push((nilai >>> i) & 1);
    };
    dorong(0b0100, 4); dorong(bytes.length, bitPanjang);
    for (const b of bytes) dorong(b, 8);
    const kapasitas = totalData * 8;
    dorong(0, Math.min(4, kapasitas - bit.length));
    while (bit.length % 8) bit.push(0);
    const data = [];
    for (let i = 0; i < bit.length; i += 8) {
      let b = 0; for (let j = 0; j < 8; j++) b = (b << 1) | bit[i + j];
      data.push(b);
    }
    for (let pad = 0xec; data.length < totalData; pad ^= 0xec ^ 0x11) data.push(pad);
    // Pecah blok + EC, lalu selang-seling (interleave).
    const blokData = [], blokEc = [];
    let pos = 0;
    for (const [n, d] of grup) {
      for (let i = 0; i < n; i++) {
        const blok = data.slice(pos, pos + d); pos += d;
        blokData.push(blok); blokEc.push(rsSisa(blok, ecPerBlok));
      }
    }
    const hasil = [];
    const maksData = Math.max(...blokData.map(b => b.length));
    for (let i = 0; i < maksData; i++)
      for (const blok of blokData) if (i < blok.length) hasil.push(blok[i]);
    for (let i = 0; i < ecPerBlok; i++)
      for (const blok of blokEc) hasil.push(blok[i]);
    return { versi, codewords: hasil };
  }
  throw new Error('Teks terlalu panjang untuk QR lokal');
}
const QR_MASK = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];
function qrMatriks(teks) {
  const { versi, codewords } = qrCodewords(teks);
  const ukuran = 17 + versi * 4;
  // modul: -1 belum diisi, 0 terang, 1 gelap; fungsi: modul tetap.
  const modul = Array.from({ length: ukuran }, () => new Array(ukuran).fill(-1));
  const fungsi = Array.from({ length: ukuran }, () => new Array(ukuran).fill(false));
  const pasang = (r, c, gelap) => {
    if (r < 0 || c < 0 || r >= ukuran || c >= ukuran) return;
    modul[r][c] = gelap ? 1 : 0; fungsi[r][c] = true;
  };
  const penemu = (r0, c0) => {
    for (let dr = -1; dr <= 7; dr++) for (let dc = -1; dc <= 7; dc++) {
      const dalam = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
      const gelap = dalam && (dr === 0 || dr === 6 || dc === 0 || dc === 6
        || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
      pasang(r0 + dr, c0 + dc, gelap);
    }
  };
  penemu(0, 0); penemu(0, ukuran - 7); penemu(ukuran - 7, 0);
  for (let i = 8; i < ukuran - 8; i++) {
    pasang(6, i, i % 2 === 0); pasang(i, 6, i % 2 === 0);
  }
  const pusat = QR_PUSAT_SEJAJAR[versi];
  for (const r of pusat) for (const c of pusat) {
    if ((r === 6 && c === 6) || (r === 6 && c === ukuran - 7)
      || (r === ukuran - 7 && c === 6)) continue;
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
      pasang(r + dr, c + dc,
        Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
    }
  }
  // Cadangkan area info format + modul gelap tetap.
  for (let i = 0; i < 9; i++) {
    if (!fungsi[8][i]) pasang(8, i, false);
    if (!fungsi[i][8]) pasang(i, 8, false);
  }
  for (let i = 0; i < 8; i++) {
    pasang(8, ukuran - 1 - i, false);
    pasang(ukuran - 1 - i, 8, false);
  }
  pasang(ukuran - 8, 8, true);
  if (versi >= 7) {
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) {
      pasang(i, ukuran - 11 + j, false);
      pasang(ukuran - 11 + j, i, false);
    }
  }
  // Tempatkan bit data zigzag dari kanan bawah, lewati kolom 6.
  const bitData = [];
  for (const b of codewords)
    for (let i = 7; i >= 0; i--) bitData.push((b >>> i) & 1);
  for (let i = 0; i < QR_SISA_BIT[versi]; i++) bitData.push(0);
  const posisiData = [];
  let naik = true, idx = 0;
  for (let c = ukuran - 1; c > 0; c -= 2) {
    if (c === 6) c = 5;
    for (let n = 0; n < ukuran; n++) {
      const r = naik ? ukuran - 1 - n : n;
      for (const cc of [c, c - 1]) {
        if (fungsi[r][cc]) continue;
        modul[r][cc] = idx < bitData.length ? bitData[idx++] : 0;
        posisiData.push([r, cc]);
      }
    }
    naik = !naik;
  }
  // Info format (ECC M = 00) + info versi, per mask terpilih.
  const infoFormat = (mask) => {
    const data5 = (0b00 << 3) | mask;
    let sisa = data5;
    for (let i = 0; i < 10; i++) sisa = (sisa << 1) ^ (((sisa >>> 9) & 1) ? 0x537 : 0);
    return ((data5 << 10) | (sisa & 0x3ff)) ^ 0x5412;
  };
  const pasangFormat = (m, mask) => {
    const f = infoFormat(mask);
    const bitF = (i) => ((f >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) m[i][8] = bitF(i) ? 1 : 0;
    m[7][8] = bitF(6) ? 1 : 0; m[8][8] = bitF(7) ? 1 : 0; m[8][7] = bitF(8) ? 1 : 0;
    for (let i = 9; i < 15; i++) m[8][14 - i] = bitF(i) ? 1 : 0;
    for (let i = 0; i < 8; i++) m[8][ukuran - 1 - i] = bitF(i) ? 1 : 0;
    for (let i = 8; i < 15; i++) m[ukuran - 15 + i][8] = bitF(i) ? 1 : 0;
    m[ukuran - 8][8] = 1;
  };
  if (versi >= 7) {
    let sisa = versi;
    for (let i = 0; i < 12; i++) sisa = (sisa << 1) ^ (((sisa >>> 11) & 1) ? 0x1f25 : 0);
    const info = (versi << 12) | (sisa & 0xfff);
    for (let i = 0; i < 18; i++) {
      const gelap = ((info >>> i) & 1) === 1;
      pasang(Math.floor(i / 3), ukuran - 11 + (i % 3), gelap);
      pasang(ukuran - 11 + (i % 3), Math.floor(i / 3), gelap);
    }
  }
  // Pilih mask berpenalti terkecil (aturan ringkas: rentetan,
  // blok 2x2, proporsi gelap) — mask mana pun sah dibaca.
  const penalti = (m) => {
    let p = 0, gelap = 0;
    const rentetan = (garis) => {
      let s = 0, kini = garis[0], panjang = 1;
      for (let i = 1; i < garis.length; i++) {
        if (garis[i] === kini) panjang++;
        else { if (panjang >= 5) s += 3 + (panjang - 5); kini = garis[i]; panjang = 1; }
      }
      if (panjang >= 5) s += 3 + (panjang - 5);
      return s;
    };
    for (let r = 0; r < ukuran; r++) {
      p += rentetan(m[r]);
      p += rentetan(m.map(baris => baris[r]));
      for (let c = 0; c < ukuran; c++) {
        if (m[r][c]) gelap++;
        if (r + 1 < ukuran && c + 1 < ukuran
          && m[r][c] === m[r][c + 1] && m[r][c] === m[r + 1][c]
          && m[r][c] === m[r + 1][c + 1]) p += 3;
      }
    }
    const persen = gelap * 100 / (ukuran * ukuran);
    p += Math.floor(Math.abs(persen - 50) / 5) * 10;
    return p;
  };
  let terbaik = null, penaltiTerbaik = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    const m = modul.map(baris => baris.slice());
    for (const [r, c] of posisiData) if (QR_MASK[mask](r, c)) m[r][c] ^= 1;
    pasangFormat(m, mask);
    const p = penalti(m);
    if (p < penaltiTerbaik) { penaltiTerbaik = p; terbaik = m; }
  }
  return terbaik;
}
function qrSvg(teks, ukuranPx = 220) {
  const m = qrMatriks(teks);
  const n = m.length, tepi = 4, total = n + tepi * 2;
  let jalur = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (m[r][c]) jalur += `M${c + tepi} ${r + tepi}h1v1h-1z`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${ukuranPx}" height="${ukuranPx}" `
    + `viewBox="0 0 ${total} ${total}" role="img" aria-label="Kode QR aktivasi verifikasi 2 langkah">`
    + `<rect width="${total}" height="${total}" fill="#ffffff"/>`
    + `<path d="${jalur}" fill="#0B1F3A"/></svg>`;
}

module.exports = {
  LANGKAH_DETIK, base32Encode, base32Decode, buatRahasia, hotp,
  counterSekarang, verifikasiTotp, urlOtpauth,
  buatKodeCadangan, normalisasiKodeCadangan, hashKodeCadangan,
  tampakKodeCadangan, qrMatriks, qrSvg,
};
