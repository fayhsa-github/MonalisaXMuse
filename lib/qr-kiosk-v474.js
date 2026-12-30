// v4.74 — encoder QR kecil lokal untuk barcode wajib lapor
// kiosk (Fayhsa 30 Des 2026 20:11 WIB). Tanpa dependensi baru:
// QR versi 3, mode byte, koreksi galat M (kapasitas 42 byte,
// cukup untuk token acak 128-bit + awalan), satu blok data.
// Matriks modul dikembalikan sebagai array string '1'/'0';
// penggambaran (canvas/SVG) urusan pemanggil. Mask dipilih
// tetap 0 — sah selama bit formatnya benar, pemindai membaca
// mask dari bit format itu sendiri.
'use strict';

// Tabel Galois GF(256) polinomial primitif 0x11d.
const GF_EXP = new Array(512);
const GF_LOG = new Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x; GF_LOG[x] = i;
    x <<= 1; if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
}
function gfMul(a, b) { return a && b ? GF_EXP[GF_LOG[a] + GF_LOG[b]] : 0; }

// Polinomial generator Reed-Solomon derajat n.
function rsGenerator(n) {
  let poli = [1];
  for (let i = 0; i < n; i++) {
    const berikut = new Array(poli.length + 1).fill(0);
    for (let j = 0; j < poli.length; j++) {
      berikut[j] ^= gfMul(poli[j], GF_EXP[i]);
      berikut[j + 1] ^= poli[j];
    }
    poli = berikut;
  }
  return poli; // koefisien pangkat naik, poli[n] = 1
}
function rsSisa(data, nEc) {
  const gen = rsGenerator(nEc);
  const sisa = new Array(nEc).fill(0);
  for (const byte of data) {
    const faktor = byte ^ sisa.shift();
    sisa.push(0);
    for (let i = 0; i < nEc; i++)
      sisa[i] ^= gfMul(gen[nEc - 1 - i], faktor);
  }
  return sisa;
}

const VERSI = 3, UKURAN = 17 + VERSI * 4; // 29 modul
const DATA_CW = 44, EC_CW = 26, SISA_BIT = 7; // V3-M satu blok

function codewordsQr(teks) {
  const bytes = Buffer.from(String(teks), 'utf8');
  if (bytes.length > 42)
    throw new Error('isi QR kiosk terlalu panjang (maks 42 byte)');
  const bit = [];
  const dorong = (nilai, panjang) => {
    for (let i = panjang - 1; i >= 0; i--) bit.push((nilai >> i) & 1);
  };
  dorong(0b0100, 4); // mode byte
  dorong(bytes.length, 8);
  for (const b of bytes) dorong(b, 8);
  const kapasitas = DATA_CW * 8;
  dorong(0, Math.min(4, kapasitas - bit.length)); // terminator
  while (bit.length % 8) bit.push(0);
  const data = [];
  for (let i = 0; i < bit.length; i += 8)
    data.push(bit.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
  for (let pad = 0xec; data.length < DATA_CW; pad ^= 0xec ^ 0x11)
    data.push(pad);
  return data.concat(rsSisa(data, EC_CW));
}

function matriksQr(teks) {
  const cw = codewordsQr(teks);
  const modul = Array.from({ length: UKURAN },
    () => new Array(UKURAN).fill(null));
  const fungsi = Array.from({ length: UKURAN },
    () => new Array(UKURAN).fill(false));
  const pasang = (x, y, gelap) => {
    if (x < 0 || y < 0 || x >= UKURAN || y >= UKURAN) return;
    modul[y][x] = gelap ? 1 : 0; fungsi[y][x] = true;
  };
  // Pola penemu + pemisah tiga sudut.
  for (const [ox, oy] of [[0, 0], [UKURAN - 7, 0], [0, UKURAN - 7]]) {
    for (let dy = -1; dy <= 7; dy++) for (let dx = -1; dx <= 7; dx++) {
      const diDalam = dx >= 0 && dx <= 6 && dy >= 0 && dy <= 6;
      const gelap = diDalam && (dx === 0 || dx === 6 || dy === 0 || dy === 6
        || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4));
      pasang(ox + dx, oy + dy, gelap);
    }
  }
  // Pola pewaktu.
  for (let i = 8; i < UKURAN - 8; i++) {
    pasang(i, 6, i % 2 === 0);
    pasang(6, i, i % 2 === 0);
  }
  // Pola penjajaran V3: pusat 6 dan 22 (yang menimpa penemu dilewati).
  for (const cy of [6, 22]) for (const cx of [6, 22]) {
    if (fungsi[cy][cx]) continue;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++)
      pasang(cx + dx, cy + dy,
        Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }
  // Modul gelap tetap.
  pasang(8, UKURAN - 8, true);
  // Cadangan area format (diisi sesudah data + mask).
  const cadanganFormat = [];
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) { cadanganFormat.push([8, i], [i, 8]); }
  }
  for (let i = 0; i < 8; i++) cadanganFormat.push([UKURAN - 1 - i, 8]);
  for (let i = 0; i < 7; i++) cadanganFormat.push([8, UKURAN - 7 + i]);
  for (const [x, y] of cadanganFormat) {
    if (!fungsi[y][x]) { modul[y][x] = 0; fungsi[y][x] = true; }
  }
  // Data zigzag dari kanan bawah, mask 0: (baris+kolom) genap dibalik.
  const bitData = [];
  for (const b of cw)
    for (let i = 7; i >= 0; i--) bitData.push((b >> i) & 1);
  for (let i = 0; i < SISA_BIT; i++) bitData.push(0);
  let idx = 0, naik = true;
  for (let kanan = UKURAN - 1; kanan >= 1; kanan -= 2) {
    if (kanan === 6) kanan = 5; // lewati kolom pewaktu
    for (let langkah = 0; langkah < UKURAN; langkah++) {
      const y = naik ? UKURAN - 1 - langkah : langkah;
      for (const x of [kanan, kanan - 1]) {
        if (fungsi[y][x]) continue;
        let v = idx < bitData.length ? bitData[idx++] : 0;
        if ((x + y) % 2 === 0) v ^= 1; // mask 0
        modul[y][x] = v;
      }
    }
    naik = !naik;
  }
  // Bit format: EC M = 00, mask 000 -> data 00000, BCH(15,5)
  // generator 0x537, ditopeng 0x5412.
  const dataFormat = 0b00000;
  let sisa = dataFormat << 10;
  for (let i = 14; i >= 10; i--)
    if (sisa & (1 << i)) sisa ^= 0x537 << (i - 10);
  const format = ((dataFormat << 10) | sisa) ^ 0x5412;
  const bitFormat = (i) => (format >> i) & 1;
  // Salinan pertama mengelilingi penemu kiri atas.
  const posisi1 = [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5],
    [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]];
  posisi1.forEach(([x, y], i) => { modul[y][x] = bitFormat(14 - i); });
  // Salinan kedua: 7 bit di kolom 8 bawah, 8 bit di baris 8 kanan.
  for (let i = 0; i < 7; i++) modul[UKURAN - 1 - i][8] = bitFormat(14 - i);
  for (let i = 0; i < 8; i++) modul[8][UKURAN - 8 + i] = bitFormat(7 - i);
  modul[UKURAN - 8][8] = 1; // modul gelap tetap
  return modul.map(baris => baris.map(v => (v ? '1' : '0')).join(''));
}

module.exports = { matriksQr, codewordsQr };
