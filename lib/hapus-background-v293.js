// v2.93 — penghilang background foto klien otomatis, LOKAL PENUH
// di server Monalisa (Fayhsa 22 Des 2026: "gradasi warna sesuai
// monalisa aja"). Foto klien TIDAK PERNAH dikirim ke layanan
// luar: model segmentasi orang MODNet (Apache-2.0) jalan offline
// di server sendiri lewat onnxruntime-web (WASM, tanpa unduhan
// saat jalan), hasilnya orang ditempel di atas gradasi
// navy-emas Monalisa.
//
// Model biner tidak ikut GitHub (push hanya teks): berkas model
// ditaruh sekali di folder `model/modnet.onnx` di samping
// server.js (atau path env MONALISA_MODEL_BACKGROUND). Selama
// model/paket belum terpasang, fungsi ini menjawab jujur
// "belum-aktif" dan unggah foto asli tetap jalan seperti
// sebelumnya — unggahan tidak pernah rusak karenanya.
'use strict';
const fs = require('fs');
const path = require('path');

let sharp = null;
try { sharp = require('sharp'); } catch (e) { sharp = null; }

const MODEL_BAWAAN = path.join(__dirname, '..', 'model', 'modnet.onnx');
function pathModelV293() {
  return process.env.MONALISA_MODEL_BACKGROUND || MODEL_BAWAAN;
}

let ort = null;
let ortGagal = false;
function muatOrtV293() {
  if (ort || ortGagal) return ort;
  try {
    ort = require('onnxruntime-web');
    // WASM satu utas dari paket lokal; tidak ada unduhan apa pun
    // saat jalan (wasmPaths menunjuk folder paket di PC sendiri).
    ort.env.wasm.numThreads = 1;
    // Entry utama paket ada di dist/ (package.json tidak
    // diekspor paket), folder yang sama berisi berkas .wasm.
    const dist = path.dirname(require.resolve('onnxruntime-web'));
    ort.env.wasm.wasmPaths = dist + path.sep;
  } catch (e) {
    ort = null;
    ortGagal = true;
    console.warn('v2.93: paket onnxruntime-web belum terpasang, background otomatis belum aktif.');
  }
  return ort;
}

function statusBackgroundV293() {
  if (!sharp) return { aktif: false, kode: 'belum-aktif' };
  if (!muatOrtV293()) return { aktif: false, kode: 'belum-aktif' };
  try {
    if (!fs.existsSync(pathModelV293())) return { aktif: false, kode: 'belum-aktif' };
  } catch (e) { return { aktif: false, kode: 'belum-aktif' }; }
  return { aktif: true, kode: 'aktif' };
}

let sesiJanji = null;
function sesiModelV293() {
  if (!sesiJanji) {
    const o = muatOrtV293();
    sesiJanji = o.InferenceSession.create(pathModelV293(), { executionProviders: ['wasm'] })
      .catch((e) => { sesiJanji = null; throw e; });
  }
  return sesiJanji;
}

// Satu inferensi pada satu waktu: CPU server tidak berebut dan
// unggahan beruntun antre rapi (tiap foto beberapa detik).
let antreanV293 = Promise.resolve();
function antreV293(tugas) {
  const jalan = antreanV293.then(tugas, tugas);
  antreanV293 = jalan.catch(() => {});
  return jalan;
}

// Gradasi navy-emas Monalisa (bahasa desain aplikasi: navy
// #0B1F3A + emas #C9A227), halus di belakang wajah, menempel di
// foto jadi sama di mode gelap/terang dan di dokumen cetak.
function svgGradasiV293(w, h) {
  return Buffer.from(
    `<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">`
    + '<defs>'
    + '<linearGradient id="g" x1="0" y1="0" x2="1" y2="1">'
    + '<stop offset="0" stop-color="#1B3A66"/>'
    + '<stop offset="0.55" stop-color="#0B1F3A"/>'
    + '<stop offset="1" stop-color="#6E5518"/>'
    + '</linearGradient>'
    + '<radialGradient id="c" cx="0.82" cy="0.08" r="0.75">'
    + '<stop offset="0" stop-color="#C9A227" stop-opacity="0.34"/>'
    + '<stop offset="1" stop-color="#C9A227" stop-opacity="0"/>'
    + '</radialGradient>'
    + '</defs>'
    + `<rect width="${w}" height="${h}" fill="url(#g)"/>`
    + `<rect width="${w}" height="${h}" fill="url(#c)"/>`
    + '</svg>');
}

async function prosesV293(bufferFoto) {
  const meta = await sharp(bufferFoto).metadata();
  const w0 = meta.width, h0 = meta.height;
  if (!w0 || !h0) throw new Error('ukuran foto tidak terbaca');
  // Masukan model: sisi terpanjang 512, tiap sisi kelipatan 32
  // (syarat MODNet), normalisasi (x/255 - 0,5) / 0,5.
  const skala = 512 / Math.max(w0, h0);
  const w = Math.max(32, Math.round((w0 * skala) / 32) * 32);
  const h = Math.max(32, Math.round((h0 * skala) / 32) * 32);
  const { data } = await sharp(bufferFoto).rotate().resize(w, h)
    .removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const n = w * h;
  const input = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < 3; c++) input[c * n + i] = (data[i * 3 + c] / 255 - 0.5) / 0.5;
  }
  const o = muatOrtV293();
  const sesi = await sesiModelV293();
  const hasil = await sesi.run({
    [sesi.inputNames[0]]: new o.Tensor('float32', input, [1, 3, h, w]),
  });
  const matte = hasil[sesi.outputNames[0]].data;
  let jumlah = 0;
  for (let i = 0; i < n; i++) jumlah += matte[i];
  const rata = jumlah / n;
  // Hampir semua latar / hampir semua orang = orang tidak
  // terdeteksi meyakinkan; jujur saja, foto asli tetap bisa
  // disimpan pemakai.
  if (!(rata > 0.03 && rata < 0.97)) {
    return { ok: false, kode: 'tidak-terdeteksi',
      pesan: 'Orang di foto tidak terdeteksi jelas, jadi background tidak dihilangkan. Foto asli tetap bisa disimpan.' };
  }
  const alphaKecil = Buffer.alloc(n);
  for (let i = 0; i < n; i++) {
    alphaKecil[i] = Math.max(0, Math.min(255, Math.round(matte[i] * 255)));
  }
  // Matte diperbesar kembali ke ukuran foto hasil crop, lalu
  // orang ditempel di atas gradasi Monalisa.
  const alpha = await sharp(alphaKecil, { raw: { width: w, height: h, channels: 1 } })
    .resize(w0, h0).extractChannel(0).raw().toBuffer();
  const { data: rgb } = await sharp(bufferFoto).rotate().resize(w0, h0)
    .removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const rgba = Buffer.alloc(w0 * h0 * 4);
  for (let i = 0; i < w0 * h0; i++) {
    rgba[i * 4] = rgb[i * 3];
    rgba[i * 4 + 1] = rgb[i * 3 + 1];
    rgba[i * 4 + 2] = rgb[i * 3 + 2];
    rgba[i * 4 + 3] = alpha[i];
  }
  const orang = await sharp(rgba, { raw: { width: w0, height: h0, channels: 4 } })
    .png().toBuffer();
  const jpeg = await sharp(svgGradasiV293(w0, h0))
    .composite([{ input: orang }])
    .jpeg({ quality: 90 })
    .toBuffer();
  return { ok: true, jpeg };
}

// Pintu satu-satunya. Tidak pernah melempar: semua kegagalan
// dijawab { ok:false, kode, pesan } supaya unggah foto asli
// selalu bisa lanjut.
async function buatFotoGradasiV293(bufferFoto) {
  const status = statusBackgroundV293();
  if (!status.aktif) {
    return { ok: false, kode: 'belum-aktif',
      pesan: 'Background otomatis belum aktif di server. Foto asli tetap bisa disimpan.' };
  }
  try {
    return await antreV293(() => prosesV293(bufferFoto));
  } catch (e) {
    console.warn('v2.93: hapus background gagal:', e && e.message);
    return { ok: false, kode: 'gagal',
      pesan: 'Background gagal dihilangkan. Foto asli tetap bisa disimpan.' };
  }
}

module.exports = { buatFotoGradasiV293, statusBackgroundV293, svgGradasiV293 };
