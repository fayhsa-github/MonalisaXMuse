// v1.66 (tambahan barcode surat tugas Srikandi) — baca barcode QR
// yang tertanam sebagai gambar di dalam PDF, murni Node tanpa
// dependensi biner: gambar XObject diekstrak dari struktur PDF,
// FlateDecode dibuka dengan zlib bawaan Node, predictor PNG/TIFF
// dibalik, lalu pikselnya didekode jsQR (lib/jsqr.js, Apache-2.0,
// lisensi di lib/jsqr.LICENSE). Jalan lokal di HP Termux maupun
// komputer Windows Fayhsa, tanpa jaringan.
//
// Yang didukung sejujurnya: gambar FlateDecode/tanpa filter/
// ASCIIHexDecode, ruang warna DeviceRGB/DeviceGray/DeviceCMYK/
// ICCBased, BitsPerComponent 8 (dan 1 untuk abu-abu). Gambar
// DCTDecode (JPEG), JPXDecode, CCITTFaxDecode, JBIG2Decode TIDAK
// didekode (perlu dekoder gambar biner/berat) — dilewati dan
// dihitung, bukan dikarang. QR Srikandi/TCPDF adalah FlateDecode.
// Barcode satu dimensi (garis) juga tidak didekode modul ini.
'use strict';
const zlib = require('zlib');
let jsQR = null;
try { jsQR = require('./jsqr'); } catch (e) { jsQR = null; }

const MAKS_GAMBAR_DICOBA = 24;
const MAKS_DIMENSI = 5000;
const MAKS_PIKSEL = 25 * 1000 * 1000;

// Ambil nilai integer dari kamus PDF (mis. /Width 325).
function nilaiInt(dict, kunci) {
  const m = dict.match(new RegExp('/' + kunci + '\\s+(\\d+)'));
  return m ? parseInt(m[1], 10) : null;
}

// Daftar objek bergambar: pindai "N G obj ... stream" — isi stream
// diambil memakai /Length langsung bila ada (stream biner bisa saja
// memuat kata endstream), selain itu cari penanda endstream.
function daftarGambarPdf(buf) {
  const teks = buf.toString('latin1');
  const hasil = [];
  const re = /(\d+)\s+(\d+)\s+obj\b/g;
  let m;
  while ((m = re.exec(teks)) !== null) {
    const mulai = m.index + m[0].length;
    const idxStream = teks.indexOf('stream', mulai);
    const idxEndobj = teks.indexOf('endobj', mulai);
    if (idxStream < 0 || (idxEndobj >= 0 && idxEndobj < idxStream)) continue;
    // "stream" harus kata tersendiri sesudah kamus (bukan endstream).
    if (teks.slice(idxStream - 3, idxStream) === 'end') continue;
    const dict = teks.slice(mulai, idxStream);
    if (!/\/Subtype\s*\/Image\b/.test(dict)) continue;
    let awal = idxStream + 'stream'.length;
    if (buf[awal] === 13) awal++;
    if (buf[awal] === 10) awal++;
    const panjang = nilaiInt(dict, 'Length');
    let data;
    if (panjang !== null && awal + panjang <= buf.length) {
      data = buf.subarray(awal, awal + panjang);
    } else {
      const idxEnd = teks.indexOf('endstream', awal);
      if (idxEnd < 0) continue;
      let akhir = idxEnd;
      while (akhir > awal && (buf[akhir - 1] === 10 || buf[akhir - 1] === 13)) akhir--;
      data = buf.subarray(awal, akhir);
    }
    hasil.push({ dict, data });
    // Lanjut sesudah stream ini supaya byte di dalamnya tidak
    // terbaca sebagai objek baru.
    re.lastIndex = awal + data.length;
  }
  return hasil;
}

// Buka filter stream yang didukung; null bila tidak didukung/gagal.
function bukaFilter(dict, data) {
  const filter = (dict.match(/\/(FlateDecode|DCTDecode|JPXDecode|CCITTFaxDecode|JBIG2Decode|ASCIIHexDecode|ASCII85Decode|LZWDecode|RunLengthDecode)\b/) || [])[1] || null;
  if (!filter) return data;
  if (filter === 'FlateDecode') {
    try { return zlib.inflateSync(data); } catch (e) { /* coba raw */ }
    try { return zlib.inflateRawSync(data); } catch (e) { return null; }
  }
  if (filter === 'ASCIIHexDecode') {
    const hex = data.toString('latin1').replace(/[^0-9A-Fa-f]/g, '');
    return Buffer.from(hex.length % 2 ? hex + '0' : hex, 'hex');
  }
  return null; // JPEG dkk: tidak didekode, jujur dilewati
}

// Balik predictor: 1 = tidak ada, 2 = TIFF (selisih antar komponen
// sebaris), >=10 = PNG (byte filter tiap baris).
function balikPredictor(dict, mentah, lebar, tinggi, komponen, bpc) {
  const predictor = nilaiInt(dict, 'Predictor') || 1;
  const kolom = nilaiInt(dict, 'Columns') || lebar;
  const warna = nilaiInt(dict, 'Colors') || komponen;
  const bitPerPiksel = Math.max(1, warna * bpc);
  const byteBaris = Math.ceil(kolom * bitPerPiksel / 8);
  const bytePerPiksel = Math.max(1, Math.ceil(bitPerPiksel / 8));
  if (predictor === 1) return mentah;
  if (predictor === 2) {
    const out = Buffer.from(mentah.subarray(0, byteBaris * tinggi));
    if (out.length < byteBaris * tinggi) return null;
    for (let y = 0; y < tinggi; y++) {
      const dasar = y * byteBaris;
      for (let i = bytePerPiksel; i < byteBaris; i++) {
        out[dasar + i] = (out[dasar + i] + out[dasar + i - bytePerPiksel]) & 255;
      }
    }
    return out;
  }
  if (predictor >= 10) {
    if (mentah.length < tinggi * (byteBaris + 1)) return null;
    const out = Buffer.alloc(byteBaris * tinggi);
    let prev = Buffer.alloc(byteBaris);
    for (let y = 0; y < tinggi; y++) {
      const f = mentah[y * (byteBaris + 1)];
      const baris = mentah.subarray(y * (byteBaris + 1) + 1, (y + 1) * (byteBaris + 1));
      const cur = Buffer.alloc(byteBaris);
      for (let i = 0; i < byteBaris; i++) {
        const a = i >= bytePerPiksel ? cur[i - bytePerPiksel] : 0;
        const b = prev[i];
        const c = i >= bytePerPiksel ? prev[i - bytePerPiksel] : 0;
        let v = baris[i];
        if (f === 1) v = (v + a) & 255;
        else if (f === 2) v = (v + b) & 255;
        else if (f === 3) v = (v + ((a + b) >> 1)) & 255;
        else if (f === 4) {
          const p = a + b - c;
          const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
          v = (v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 255;
        } else if (f !== 0) return null;
        cur[i] = v;
      }
      cur.copy(out, y * byteBaris);
      prev = cur;
    }
    return out;
  }
  return null;
}

// Satu gambar XObject -> RGBA siap jsQR, atau null bila bentuknya
// tidak didukung (filter JPEG, ruang warna asing, ukuran mustahil).
function gambarKeRgba({ dict, data }) {
  const lebar = nilaiInt(dict, 'Width');
  const tinggi = nilaiInt(dict, 'Height');
  const bpc = nilaiInt(dict, 'BitsPerComponent') || 8;
  if (!lebar || !tinggi || lebar > MAKS_DIMENSI || tinggi > MAKS_DIMENSI
    || lebar * tinggi > MAKS_PIKSEL) return null;
  if (/\/ImageMask\s+true/.test(dict)) return null;
  let komponen = null;
  if (/\/DeviceRGB\b/.test(dict)) komponen = 3;
  else if (/\/DeviceGray\b/.test(dict)) komponen = 1;
  else if (/\/DeviceCMYK\b/.test(dict)) komponen = 4;
  else if (/\/ICCBased\b/.test(dict)) komponen = nilaiInt(dict, 'Colors') || 3;
  if (!komponen) return null;
  if (bpc !== 8 && !(bpc === 1 && komponen === 1)) return null;
  const terbuka = bukaFilter(dict, data);
  if (!terbuka) return null;
  const piksel = balikPredictor(dict, terbuka, lebar, tinggi, komponen, bpc);
  if (!piksel) return null;
  const rgba = new Uint8ClampedArray(lebar * tinggi * 4);
  if (bpc === 1) {
    const byteBaris = Math.ceil(lebar / 8);
    if (piksel.length < byteBaris * tinggi) return null;
    const terbalik = /\/Decode\s*\[\s*1\s+0\s*\]/.test(dict);
    for (let y = 0; y < tinggi; y++) {
      for (let x = 0; x < lebar; x++) {
        const bit = (piksel[y * byteBaris + (x >> 3)] >> (7 - (x & 7))) & 1;
        const v = (bit ^ (terbalik ? 1 : 0)) ? 255 : 0;
        const i = (y * lebar + x) * 4;
        rgba[i] = rgba[i + 1] = rgba[i + 2] = v; rgba[i + 3] = 255;
      }
    }
    return { rgba, lebar, tinggi };
  }
  const byteBaris = Math.ceil(lebar * komponen * bpc / 8);
  if (piksel.length < byteBaris * tinggi) return null;
  for (let y = 0; y < tinggi; y++) {
    for (let x = 0; x < lebar; x++) {
      const s = y * byteBaris + x * komponen;
      const i = (y * lebar + x) * 4;
      if (komponen === 1) {
        rgba[i] = rgba[i + 1] = rgba[i + 2] = piksel[s];
      } else if (komponen === 3) {
        rgba[i] = piksel[s]; rgba[i + 1] = piksel[s + 1]; rgba[i + 2] = piksel[s + 2];
      } else { // CMYK -> RGB sederhana
        const c = piksel[s], mm = piksel[s + 1], yy = piksel[s + 2], k = piksel[s + 3];
        rgba[i] = 255 - Math.min(255, c + k);
        rgba[i + 1] = 255 - Math.min(255, mm + k);
        rgba[i + 2] = 255 - Math.min(255, yy + k);
      }
      rgba[i + 3] = 255;
    }
  }
  return { rgba, lebar, tinggi };
}

// Perkecil gambar sangat besar (tetangga terdekat) supaya dekode
// tetap ringan di HP; QR tetap terbaca pada ukuran wajar.
function perkecilBilaPerlu(g) {
  const MAKS = 1600;
  if (g.lebar <= MAKS && g.tinggi <= MAKS) return g;
  const skala = Math.min(MAKS / g.lebar, MAKS / g.tinggi);
  const lebar = Math.max(1, Math.floor(g.lebar * skala));
  const tinggi = Math.max(1, Math.floor(g.tinggi * skala));
  const rgba = new Uint8ClampedArray(lebar * tinggi * 4);
  for (let y = 0; y < tinggi; y++) {
    const sy = Math.min(g.tinggi - 1, Math.floor(y / skala));
    for (let x = 0; x < lebar; x++) {
      const sx = Math.min(g.lebar - 1, Math.floor(x / skala));
      const s = (sy * g.lebar + sx) * 4, i = (y * lebar + x) * 4;
      rgba[i] = g.rgba[s]; rgba[i + 1] = g.rgba[s + 1];
      rgba[i + 2] = g.rgba[s + 2]; rgba[i + 3] = 255;
    }
  }
  return { rgba, lebar, tinggi };
}

// Baca QR pertama yang terbaca dari gambar tertanam PDF.
// Mengembalikan { isi, jenis:'QR', jumlah_gambar, gambar_dicoba,
// gambar_dilewati } — isi null bila tidak ada QR yang terbaca.
function bacaBarcodePdf(buf) {
  const hasil = { isi: null, jenis: null, jumlah_gambar: 0, gambar_dicoba: 0, gambar_dilewati: 0 };
  if (!jsQR || !Buffer.isBuffer(buf) || !buf.length) return hasil;
  let gambar = [];
  try { gambar = daftarGambarPdf(buf); } catch (e) { return hasil; }
  hasil.jumlah_gambar = gambar.length;
  // Gambar persegi lebih dulu (QR umumnya persegi), lalu sisanya.
  const urut = gambar.slice().sort((a, b) => {
    const persegi = (g) => {
      const w = nilaiInt(g.dict, 'Width'), h = nilaiInt(g.dict, 'Height');
      return w && h && Math.abs(w - h) <= Math.max(2, w * 0.05) ? 0 : 1;
    };
    return persegi(a) - persegi(b);
  });
  for (const g of urut) {
    if (hasil.gambar_dicoba >= MAKS_GAMBAR_DICOBA) { hasil.gambar_dilewati++; continue; }
    let rgba = null;
    try { rgba = gambarKeRgba(g); } catch (e) { rgba = null; }
    if (!rgba) { hasil.gambar_dilewati++; continue; }
    hasil.gambar_dicoba++;
    const kecil = perkecilBilaPerlu(rgba);
    // Jalur cepat dulu (QR normal hitam di atas putih); QR terbalik
    // dicoba sesudahnya. attemptBoth tidak dipakai: pindai terbalik
    // pada gambar normal jauh lebih lambat di HP.
    let terbaca = null;
    try {
      terbaca = jsQR(kecil.rgba, kecil.lebar, kecil.tinggi, { inversionAttempts: 'dontInvert' });
      if (!terbaca || !terbaca.data) {
        terbaca = jsQR(kecil.rgba, kecil.lebar, kecil.tinggi, { inversionAttempts: 'onlyInvert' });
      }
    } catch (e) { terbaca = null; }
    if (terbaca && terbaca.data) {
      hasil.isi = String(terbaca.data);
      hasil.jenis = 'QR';
      return hasil;
    }
  }
  return hasil;
}

module.exports = { bacaBarcodePdf, daftarGambarPdf, gambarKeRgba };
