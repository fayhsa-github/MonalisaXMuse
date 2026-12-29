'use strict';
// v4.36 — DOCX -> PDF printout memakai Reamkit (GitHub
// alex-krassavin/reamkit, MIT), mesin tata letak murni
// JavaScript di server PC. Tanpa LibreOffice GUI, tanpa
// Microsoft Word, tanpa kirim dokumen keluar: font Tinos
// lokal (subset Latin, OFL-1.1) diberikan eksplisit lewat
// callerFontProvider supaya penyedia font jarak jauh tidak
// pernah dipakai. Hasil hanya memori (cache kecil), antre
// satu konversi, masukan dibatasi + diperiksa zip-bomb.
// Gagal = null, pemanggil jatuh ke docx-preview browser.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const MAKS_INPUT = 25 * 1024 * 1024;
const MAKS_OUTPUT = 50 * 1024 * 1024;
const MAKS_ENTRI = 2000;
const MAKS_TERBUKA = 100 * 1024 * 1024;
const BATAS_MS = 45000;
const cache = new Map(); // sha256 -> Buffer PDF (memori saja)
let cacheByte = 0;
let antre = Promise.resolve();
let mesin = null;
let fontLokal = null;

function muatMesin() {
  if (!mesin) {
    mesin = require('./vendor/reamkit-v436/reamkit.cjs');
    const dir = path.join(__dirname, 'vendor', 'reamkit-v436', 'fonts');
    const baca = (nama) => new Uint8Array(fs.readFileSync(path.join(dir, nama)));
    fontLokal = {
      regular: baca('Tinos_400Regular.ttf'),
      bold: baca('Tinos_700Bold.ttf'),
      italic: baca('Tinos_400Regular_Italic.ttf'),
      boldItalic: baca('Tinos_700Bold_Italic.ttf'),
    };
  }
  return mesin;
}

// Pemeriksaan awal ZIP/DOCX dari direktori pusat: jumlah
// entri + total ukuran terbuka dibatasi sebelum parser
// membuka apa pun (zip-bomb ditolak jujur).
function zipAman(buffer) {
  if (buffer.length < 22 || buffer.readUInt32LE(0) !== 0x04034b50) return false;
  let akhir = -1;
  const mulai = Math.max(0, buffer.length - 22 - 65536);
  for (let i = buffer.length - 22; i >= mulai; i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) { akhir = i; break; }
  }
  if (akhir < 0) return false;
  const jumlah = buffer.readUInt16LE(akhir + 10);
  const ukuranPusat = buffer.readUInt32LE(akhir + 12);
  const offsetPusat = buffer.readUInt32LE(akhir + 16);
  if (!jumlah || jumlah > MAKS_ENTRI) return false;
  if (offsetPusat + ukuranPusat > buffer.length) return false;
  let pos = offsetPusat;
  let totalTerbuka = 0;
  for (let n = 0; n < jumlah; n++) {
    if (pos + 46 > buffer.length || buffer.readUInt32LE(pos) !== 0x02014b50) {
      return false;
    }
    totalTerbuka += buffer.readUInt32LE(pos + 24);
    if (totalTerbuka > MAKS_TERBUKA) return false;
    pos += 46 + buffer.readUInt16LE(pos + 28)
      + buffer.readUInt16LE(pos + 30) + buffer.readUInt16LE(pos + 32);
  }
  return true;
}

function simpanCache(kunci, pdf) {
  if (pdf.length > 16 * 1024 * 1024) return;
  const lama = cache.get(kunci);
  if (lama) cacheByte -= lama.length;
  cache.set(kunci, pdf);
  cacheByte += pdf.length;
  while (cache.size > 4 || cacheByte > 32 * 1024 * 1024) {
    const [k, v] = cache.entries().next().value;
    cache.delete(k);
    cacheByte -= v.length;
  }
}

async function konversiSekali(buffer) {
  const { Ream, callerFontProvider } = muatMesin();
  const kerja = Ream.parse(new Uint8Array(buffer))
    .convertWithReport('pdf', {
      fontProviders: [callerFontProvider(fontLokal)],
    });
  let timer = null;
  const hasil = await Promise.race([
    kerja,
    new Promise((_, reject) => {
      timer = setTimeout(
        () => reject(new Error('konversi DOCX melewati batas waktu')), BATAS_MS);
    }),
  ]).finally(() => clearTimeout(timer));
  const pdf = Buffer.from(hasil.bytes || []);
  if (pdf.length < 5 || pdf.length > MAKS_OUTPUT
      || pdf.subarray(0, 5).toString('latin1') !== '%PDF-') {
    throw new Error('hasil pratinjau bukan PDF sah');
  }
  return pdf;
}

// Mengembalikan Buffer PDF, atau null bila gagal —
// pemanggil wajib punya cadangan tampilan.
async function docxKePdfReamkit(buffer) {
  if (!Buffer.isBuffer(buffer) || !buffer.length
      || buffer.length > MAKS_INPUT || !zipAman(buffer)) {
    return null;
  }
  const kunci = crypto.createHash('sha256').update(buffer).digest('hex');
  const tersimpan = cache.get(kunci);
  if (tersimpan) return tersimpan;
  const kerja = antre.then(async () => {
    const lagi = cache.get(kunci);
    if (lagi) return lagi;
    const pdf = await konversiSekali(buffer);
    simpanCache(kunci, pdf);
    return pdf;
  });
  antre = kerja.catch(() => {});
  try {
    return await kerja;
  } catch (e) {
    return null;
  }
}

module.exports = { docxKePdfReamkit, zipAman };
