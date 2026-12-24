// Password v3.68 (Fayhsa 25 Des 2026 00:52 WIB login mobile
// 30 detik, aplikasi menyerah batas 20 detik): pemeriksaan
// bcrypt.compareSync memblokir proses utama — satu login
// lambat menahan semua permintaan lain di belakangnya.
// Sekarang compare/hash jalan di pool worker thread kecil
// (cost bcrypt tetap 10, keamanan tidak dilemahkan), proses
// utama bebas melayani permintaan lain selama login diperiksa.
// Antrean terbatas jujur: penuh = tolak cepat, bukan menumpuk
// tanpa batas.
const path = require('node:path');
const { Worker } = require('node:worker_threads');

const JUMLAH_WORKER = 2;
const MAKS_ANTRE = 20;
const pekerja = []; // { worker, sibuk, janji }
const antre = [];
let urut = 0;

function buatPekerja() {
  const worker = new Worker(
    path.join(__dirname, 'password-worker-v368.js'));
  worker.unref();
  const p = { worker, sibuk: false, janji: null };
  worker.on('message', (m) => {
    const janji = p.janji;
    p.janji = null;
    p.sibuk = false;
    if (janji) {
      if (m.ok) janji.selesai(m.hasil);
      else janji.gagal(new Error(m.error || 'Pemeriksaan password gagal'));
    }
    jalanBerikutnya();
  });
  worker.on('error', (e) => {
    const janji = p.janji;
    p.janji = null;
    p.sibuk = false;
    const i = pekerja.indexOf(p);
    if (i >= 0) pekerja.splice(i, 1);
    if (janji) janji.gagal(e);
    jalanBerikutnya();
  });
  pekerja.push(p);
  return p;
}
function jalanBerikutnya() {
  while (antre.length) {
    let p = pekerja.find((x) => !x.sibuk);
    if (!p && pekerja.length < JUMLAH_WORKER) p = buatPekerja();
    if (!p) return;
    const tugas = antre.shift();
    p.sibuk = true;
    p.janji = tugas;
    p.worker.postMessage({ id: ++urut, ...tugas.pesan });
  }
}
function kirim(pesan) {
  return new Promise((selesai, gagal) => {
    if (antre.length >= MAKS_ANTRE) {
      const e = new Error('Server sedang memeriksa banyak login — coba lagi sebentar lagi.');
      e.antrePenuh = true;
      gagal(e);
      return;
    }
    antre.push({ pesan, selesai, gagal });
    jalanBerikutnya();
  });
}
// Hash dummy cost sama untuk akun tidak dikenal/nonaktif:
// waktu jawab tidak membocorkan akun ada atau tidak.
const HASH_DUMMY = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';
function periksaPasswordV368(password, hash) {
  return kirim({ jenis: 'compare', password: String(password || ''),
    hash: String(hash || HASH_DUMMY) })
    .then((ok) => !!ok && !!hash);
}
function hashPasswordV368(password) {
  return kirim({ jenis: 'hash', password: String(password || '') });
}
module.exports = { periksaPasswordV368, hashPasswordV368,
  HASH_DUMMY, JUMLAH_WORKER, MAKS_ANTRE };
