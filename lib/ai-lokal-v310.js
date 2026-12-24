// v3.10 — AI lokal "Sempurnakan dengan AI" khusus PK
// (Fayhsa 23 Des 2026: AI lokal saja, model di lokal, buat PK
// saja, ada pengaturan di Admin TU; chatbot Mona v3.19 memakai antrean yang sama).
// Model bahasa Qwen3-8B terkuantisasi jalan LOKAL PENUH di PC
// server lewat llama.cpp yang hanya mendengar di 127.0.0.1 —
// teks draft PK tidak pernah dikirim ke layanan luar, tidak
// masuk WhatsApp/email/publik, dan hasil tidak disimpan di
// database/audit (hanya catatan pemakaian tanpa isi).
//
// Prompt v3 hasil uji tiga putaran di PC Fayhsa 23 Des 2026
// (skrip uji-model-v3.ps1) DIKUNCI di kode ini: Admin TU dan
// user tidak bisa mengubahnya. Pemeriksa frasa terlarang di
// bawah adalah jaring pengaman yang MENANDAI hasil untuk
// diperiksa PK, bukan menolak otomatis; tulisan asli PK tidak
// pernah ditimpa — PK memilih pakai/ubah/buang.
//
// Runtime + model biner tidak ikut GitHub (sekeluarga model
// MODNet/OCR): berkas ditaruh sekali di folder model/ di
// samping server.js — model/llama/llama-server(.exe) dan
// model/qwen3-8b-q4_k_m.gguf — atau path env
// MONALISA_AI_EXE / MONALISA_AI_MODEL. Selama belum terpasang,
// fitur menjawab jujur "belum-aktif" dan pekerjaan PK tetap
// jalan seperti sebelumnya.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const AKAR = path.join(__dirname, '..');
function pathExeAiV310() {
  if (process.env.MONALISA_AI_EXE) return process.env.MONALISA_AI_EXE;
  const win = path.join(AKAR, 'model', 'llama', 'llama-server.exe');
  const nix = path.join(AKAR, 'model', 'llama', 'llama-server');
  return fs.existsSync(win) ? win : nix;
}
function pathModelAiV310() {
  return process.env.MONALISA_AI_MODEL
    || path.join(AKAR, 'model', 'qwen3-8b-q4_k_m.gguf');
}
function portAiV310() {
  const p = parseInt(process.env.MONALISA_AI_PORT || '', 10);
  if (Number.isFinite(p) && p > 0 && p < 65536) return p;
  // v3.65 — Fayhsa 24 Des 2026 21:46 WIB memilih "Satu":
  // dua instance PC (utama 3001 + migrasi 3002) memakai SATU
  // llama-server bersama di port 18081, bukan satu proses per
  // instance (v3.37, 18081+18082) yang memakan RAM model dua
  // kali (±7 GB + ±5 GB terukur, RAM PC bebas tinggal ±555 MB
  // dan login API mobile melambat belasan detik). Instance
  // yang menemukan server bersama sudah sehat memakainya apa
  // adanya tanpa spawn; yang menyalakan adalah yang pertama
  // menemukan port kosong. Env MONALISA_AI_PORT tetap bisa
  // memindah port bersama itu untuk kedua instance sekaligus.
  return 18081;
}
// Alamat server AI SELALU 127.0.0.1. Env MONALISA_AI_URL hanya
// diterima bila menunjuk 127.0.0.1/localhost (uji sandbox) —
// alamat luar ditolak supaya teks PK tidak pernah keluar PC.
function urlAiV310() {
  const mentah = process.env.MONALISA_AI_URL;
  if (mentah) {
    try {
      const u = new URL(mentah);
      if (u.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(u.hostname)) {
        return mentah.replace(/\/+$/, '');
      }
    } catch (e) { /* abaikan, pakai bawaan lokal */ }
  }
  return 'http://127.0.0.1:' + portAiV310();
}
function urlDariEnvV310() {
  return urlAiV310() !== 'http://127.0.0.1:' + portAiV310();
}
function terpasangAiV310() {
  if (urlDariEnvV310()) return true;
  try {
    return fs.existsSync(pathExeAiV310()) && fs.existsSync(pathModelAiV310());
  } catch (e) { return false; }
}

// ---------- Prompt v3 terkunci (uji putaran ketiga) ----------
const PROMPT_SISTEM_V310 = [
  'Anda penyunting bahasa Pembimbing Kemasyarakatan (PK) di Balai Pemasyarakatan (Bapas). Tugas Anda HANYA menyusun ulang catatan PK menjadi bahasa laporan resmi, tanpa mengubah isi sedikit pun.',
  '',
  'Aturan mutlak:',
  '1. Jangan menambah fakta, frasa penjelas, atau keterangan yang tidak tertulis, dan jangan menghilangkan keterangan yang tertulis (termasuk "hari ini"). Terlarang misalnya: "selama di lapas" menjadi "selama masa tahanan di lapas"; "sebelum masuk" dilengkapi "institusi/lembaga"; "istrinya masih mau menerima" menjadi "dengan dukungan istrinya"; "bilang" menjadi "mengakui"; menambah kata "dokumen", "kegiatan", atau "WIB" yang tidak ada di catatan; "warung punya pamannya" menjadi "dikelola pamannya" (kepemilikan tetap kepemilikan).',
  '2. Istilah Litmas, pendampingan, pembimbingan, pengawasan, wajib lapor, penjamin, klien, penggalian data tidak boleh saling ditukar. "dampingi/mendampingi" menjadi "melakukan pendampingan", bukan pembimbingan; "pengawasan" tetap pengawasan; "pembimbingan" tetap pembimbingan.',
  '3. Subjek tidak berubah: pernyataan, kesanggupan, kesiapan, dan janji tetap pada orang yang sama. Fakta terpisah di catatan jangan dilekatkan menjadi pernyataan orang lain.',
  '4. Makna kesanggupan/kesiapan/janji dipertahankan: "sanggup mengawasi" menjadi "menyatakan kesanggupannya untuk mengawasi", bukan "menunjukkan kemampuan".',
  '5. Angka, jam, tanggal, nama, tempat persis nilainya, tidak berubah dan tidak hilang.',
  '6. Tanpa kesimpulan hukum, penilaian risiko, atau rekomendasi.',
  '7. Bahasa Indonesia resmi, orang ketiga, padat. Sebut "Pembimbing Kemasyarakatan" hanya bila catatan menyebut PK/petugas atau kegiatan petugas.',
  '8. Keluarkan hanya satu paragraf hasil, tanpa judul, poin, penjelasan, atau tanda kutip.',
].join('\n');
const CONTOH_V310 = [
  { role: 'user', content: 'Sempurnakan catatan PK berikut menjadi satu paragraf laporan resmi:\n\nklien cerita selama di lapas ikut pembinaan keterampilan dan pengajian, sekarang pengen buka usaha tambal ban, istrinya masih mau nerima, dia janji gak akan ngulangin lagi dan siap wajib lapor tiap bulan' },
  { role: 'assistant', content: 'Klien menyampaikan bahwa selama di Lapas ia mengikuti pembinaan keterampilan dan pengajian. Saat ini klien berkeinginan membuka usaha tambal ban. Istrinya masih bersedia menerimanya. Klien berjanji tidak akan mengulanginya dan menyatakan kesiapannya untuk melaksanakan wajib lapor setiap bulan.' },
  { role: 'user', content: 'Sempurnakan catatan PK berikut menjadi satu paragraf laporan resmi:\n\npk dampingi anak di polsek waktu pemeriksaan, anak didampingi ibunya juga, anak bilang dia ikut-ikutan temannya, penyidik bilang berkas dilanjut minggu depan' },
  { role: 'assistant', content: 'Pembimbing Kemasyarakatan melakukan pendampingan terhadap anak pada pemeriksaan di Polsek. Pemeriksaan tersebut turut didampingi oleh ibu anak. Anak menyampaikan bahwa ia mengikuti temannya, dan penyidik menyampaikan bahwa berkas akan dilanjutkan pada minggu berikutnya.' },
  { role: 'user', content: 'Sempurnakan catatan PK berikut menjadi satu paragraf laporan resmi:\n\npengawasan ke rumah klien, klien ada di rumah lagi bantu bapaknya perbaiki motor, kata bapaknya klien rajin ibadah dan gak pernah keluar malam, klien diingatkan jangan sampai melanggar syarat pb' },
  { role: 'assistant', content: 'Pembimbing Kemasyarakatan melaksanakan pengawasan di rumah klien. Klien berada di rumah dan sedang membantu ayahnya memperbaiki sepeda motor. Ayah klien menyampaikan bahwa klien rajin beribadah dan tidak pernah keluar pada malam hari. Klien diingatkan agar tidak melanggar syarat PB.' },
];
function bangunPesanAiV310(teks) {
  return [
    { role: 'system', content: PROMPT_SISTEM_V310 + ' /no_think' },
    ...CONTOH_V310,
    { role: 'user', content: 'Sempurnakan catatan PK berikut menjadi satu paragraf laporan resmi:\n\n' + teks + ' /no_think' },
  ];
}

// ---------- Pemeriksa frasa terlarang (menandai, bukan menolak) ----------
const KATA_ANGKA_V310 = {
  '1': ['1', 'satu'], '2': ['2', 'dua'], '3': ['3', 'tiga'],
  '4': ['4', 'empat'], '5': ['5', 'lima'], '6': ['6', 'enam'],
  '7': ['7', 'tujuh'], '8': ['8', 'delapan'], '9': ['9', '09', 'sembilan'],
  '10': ['10', 'sepuluh'], '11': ['11', 'sebelas'],
  '12': ['12', 'dua belas'], '1,5': ['1,5', 'satu setengah'],
};
function periksaHasilAiV310(asli, hasil) {
  const tanda = [];
  const a = String(asli || '').toLowerCase();
  const h = String(hasil || '').toLowerCase();
  const frasaTerlarang = ['masa tahanan', 'institusi', 'dengan dukungan',
    'menunjukkan kemampuan', 'dokumen ktp', 'lembaga pemasyarakatan'];
  for (const f of frasaTerlarang) {
    if (h.includes(f) && !a.includes(f)) {
      tanda.push("frasa tambahan terlarang: '" + f + "'");
    }
  }
  if (h.includes('mengakui') && !a.includes('ngaku') && !a.includes('mengakui')) {
    tanda.push("kata 'mengakui' muncul padahal catatan hanya 'bilang'");
  }
  if (h.includes(' wib') && !a.includes('wib')) {
    tanda.push("tambahan 'WIB' tidak ada di catatan");
  }
  // v3.10 perbaikan putaran ketiga: kepemilikan jangan jadi pengelolaan,
  // janji jangan bergeser jadi kesanggupan.
  if (h.includes('dikelola') && a.includes('punya') && !a.includes('kelola')) {
    tanda.push("'punya' di catatan berubah menjadi 'dikelola' di hasil");
  }
  if (h.includes('kesanggupan') && a.includes('janji') && !a.includes('sanggup')) {
    tanda.push("'janji' di catatan bergeser menjadi 'kesanggupan' di hasil");
  }
  const akarLayanan = { pendampingan: 'damping', pembimbingan: 'bimbing', pengawasan: 'awas' };
  for (const [layanan, akar] of Object.entries(akarLayanan)) {
    if (h.includes(layanan) && !a.includes(akar)) {
      tanda.push("istilah '" + layanan + "' muncul padahal tidak ada di catatan (kemungkinan tertukar)");
    }
  }
  if (a.includes('dampingi') && !h.includes('pendampingan') && !h.includes('mendampingi')) {
    tanda.push('pendampingan di catatan hilang/berubah di hasil');
  }
  // Konversi jam dikenali: "jam 4 sore" -> "16.00" dan "jam 10 malam"
  // -> "22.00" adalah angka yang terbawa, bukan angka hilang
  // (tanda palsu putaran ketiga diperbaiki di sini).
  const jamTertangani = new Set();
  const polaJam = /(?:jam\s*)?(\d{1,2})(?:[.:](\d{2}))?\s*(pagi|siang|sore|malam)\b|jam\s*(\d{1,2})(?:[.:](\d{2}))?/g;
  let mj;
  while ((mj = polaJam.exec(a)) !== null) {
    const angkaJam = mj[1] || mj[4];
    let jam = parseInt(angkaJam, 10);
    const menit = mj[2] || mj[5] || '00';
    const waktu = mj[3] || '';
    if ((waktu === 'sore' || waktu === 'malam') && jam < 12) jam += 12;
    if (waktu === 'siang' && jam < 12) jam += 12;
    const bentuk = [String(jam).padStart(2, '0') + '.' + menit,
      String(jam).padStart(2, '0') + ':' + menit,
      'pukul ' + jam, 'jam ' + jam];
    if (bentuk.some(b => h.includes(b))) jamTertangani.add(angkaJam);
  }
  const angkaDicek = new Set();
  for (const m of a.matchAll(/\d+,\d+|\d+/g)) {
    const n = m[0];
    if (angkaDicek.has(n)) continue;
    angkaDicek.add(n);
    if (jamTertangani.has(n)) continue;
    const bentuk = KATA_ANGKA_V310[n] || [n];
    if (!bentuk.some(b => h.includes(b))) {
      tanda.push("angka '" + n + "' dari catatan tidak terbawa");
    }
  }
  if (a.includes('hari ini') && !h.includes('hari ini')) {
    tanda.push("keterangan 'hari ini' hilang");
  }
  return tanda;
}

// ---------- Proses server AI lokal + antrean satu permintaan ----------
let prosesAi = null;       // child process llama-server
let keadaanAi = 'mati';    // mati | memuat | siap | sibuk
let janjiSiap = null;      // promise muat + pemanasan
let antreanAi = Promise.resolve();
let antreanHitung = 0;
let timerSiaga = null;   // v3.40 watchdog siaga
let bolehSiagaAi = null; // callback saklar AI dari server
let sedangMenyiapkanAi = false; // v3.65 penyiapan bersama berjalan

function statusAiV310() {
  return {
    terpasang: terpasangAiV310(),
    keadaan: terpasangAiV310() ? keadaanAi : 'belum-terpasang',
    antrean: antreanHitung,
    siaga: !!timerSiaga,
    port_bersama: portAiV310(), // v3.65 satu port dua instance
    pemilik_proses: !!(prosesAi && prosesAi.exitCode === null),
  };
}
function jadwalLepasAiV310() {
  // v3.40 — Fayhsa 24 Des 2026 02:42 WIB: model AI lokal
  // siaga terus dipanaskan. Tidak dilepas idle lagi selama
  // fitur AI aktif (dulu dilepas sesudah 20 menit, pertanyaan
  // berikutnya membayar muat ulang dan bisa 502). v3.65: satu
  // proses bersama dua instance (port 18081), RAM model
  // menetap sekali saja di PC server atas keputusan Fayhsa.
}
function errorKodeAiV337(kode, pesan) {
  const e = new Error(pesan);
  e.kode = kode;
  return e;
}
function errorBatalAiV310() {
  const e = new Error('permintaan AI dibatalkan pemanggil');
  e.kode = 'dibatalkan';
  return e;
}
async function sehatAiV365(batasMs) {
  try {
    const r = await fetch(urlAiV310() + '/health',
      { signal: AbortSignal.timeout(batasMs || 1500) });
    return r.ok;
  } catch (e) { return false; }
}
async function tungguSehatAiV310(batasMs, signal) {
  const mulai = Date.now();
  let serverAda = false; // ada yang mendengar di port bersama
  while (Date.now() - mulai < batasMs) {
    if (signal && signal.aborted) throw errorBatalAiV310();
    try {
      const r = await fetch(urlAiV310() + '/health', { signal: AbortSignal.timeout(2000) });
      serverAda = true;
      if (r.ok) return true;
    } catch (e) { /* belum ada yang mendengar */ }
    // v3.65 — anak kita berhenti (mis. kalah berebut port dari
    // instance lain) BUKAN kegagalan selama server bersama
    // menjawab: tunggu sehatnya. Anak berhenti + tidak ada
    // yang mendengar = gagal start sungguhan, lempar untuk
    // dicoba ulang sekali oleh pemanggil.
    if (prosesAi && prosesAi.exitCode !== null && !serverAda
        && Date.now() - mulai > 3000) {
      throw errorKodeAiV337('model-disiapkan', 'server AI lokal berhenti saat dimuat');
    }
    await new Promise(r => setTimeout(r, 500));
  }
  throw errorKodeAiV337('model-disiapkan', 'server AI lokal tidak siap dalam batas waktu');
}
async function panggilModelAiV310(teks, batasMs, signal) {
  return panggilPesanAiV310(bangunPesanAiV310(teks), batasMs, signal, 512);
}
// v3.19 — panggilan model lokal dengan pesan yang sudah disusun
// pemanggil (chatbot Mona: prompt terkuncinya sendiri di
// lib/chatbot-mona-v319.js). Server + antrean + pembatalan yang
// sama persis dengan Sempurnakan Kalimat — tidak ada
// llama-server kedua, alamat tetap hanya 127.0.0.1.
async function panggilPesanAiV310(pesan, batasMs, signal, maksToken, opsiPanggil = {}) {
  const badan = {
    messages: pesan,
    // v3.69 — penenang Mona memakai suhu lebih tinggi + seed
    // berganti supaya kalimatnya bervariasi tidak kaku;
    // jawaban data/Sempurnakan Kalimat tetap 0,1 seed tetap.
    temperature: Number.isFinite(opsiPanggil.suhu) ? opsiPanggil.suhu : 0.1,
    seed: Number.isFinite(opsiPanggil.seed) ? opsiPanggil.seed : 42,
    max_tokens: maksToken || 512,
    chat_template_kwargs: { enable_thinking: false },
  };
  // v3.11 — pembatalan pemanggil (browser putus/menutup) ikut
  // membatalkan panggilan model, supaya antrean satu permintaan
  // tidak tertahan sisa permintaan yang sudah batal.
  const sinyal = [AbortSignal.timeout(batasMs)];
  if (signal) sinyal.push(signal);
  let r;
  try {
    r = await fetch(urlAiV310() + '/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(badan),
      signal: AbortSignal.any(sinyal),
    });
  } catch (e) {
    if (signal && signal.aborted) throw errorBatalAiV310();
    throw e;
  }
  if (!r.ok) throw errorKodeAiV337(r.status === 503 ? 'model-disiapkan' : 'model-gagal', 'server AI lokal menjawab ' + r.status);
  const d = await r.json();
  let isi = d && d.choices && d.choices[0] && d.choices[0].message
    ? String(d.choices[0].message.content || '') : '';
  isi = isi.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  if (!isi) throw errorKodeAiV337('model-kosong', 'hasil AI kosong');
  return isi;
}
function pastikanSiapAiV310(signal) {
  if (janjiSiap) return janjiSiap;
  keadaanAi = 'memuat';
  sedangMenyiapkanAi = true;
  janjiSiap = (async () => {
   try {
    if (!urlDariEnvV310()) {
      // v3.65 — server bersama instance lain sudah sehat:
      // pakai apa adanya, jangan spawn kedua, jangan bayar
      // pemanasan lagi (pemiliknya yang memanaskan).
      if (!prosesAi && await sehatAiV365(1500)) {
        keadaanAi = 'siap';
        jadwalLepasAiV310();
        return;
      }
      // Server yang sudah jalan dari sebelumnya dipakai apa adanya;
      // proses yang masih dimuat tidak diduplikat (v3.11: pemanggil
      // batal saat pemanasan lalu pemanggil berikutnya masuk).
      let sudahJalan = false;
      // v3.37 — proses ada tapi belum sehat (sedang dimuat /
      // pemanasan sebelumnya dibatalkan pemanggil) tetap DITUNGGU
      // sehatnya; dulu langsung ditembak panggilan pemanasan dan
      // gagal sambung -> 502 generik. Gagal start dicoba ulang
      // sekali (spawn ulang), stderr dicatat log server supaya
      // sebabnya (DLL/path/port) tidak hilang ditelan stdio ignore.
      for (let percobaan = 0; percobaan < 2 && !sudahJalan; percobaan++) {
        if (!prosesAi) {
          prosesAi = spawn(pathExeAiV310(), [
            '-m', pathModelAiV310(),
            '--host', '127.0.0.1', '--port', String(portAiV310()),
            '-c', '2048', '-t', '4', '--threads-batch', '6',
            '-ngl', '0', '--parallel', '1', '--cache-ram', '0',
          ], { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true, cwd: path.dirname(pathExeAiV310()) });
          const anak = prosesAi;
          if (anak.stderr) anak.stderr.on('data', d => {
            const baris = String(d).trim().split(/\r?\n/).filter(Boolean).slice(-2);
            for (const b of baris) console.log('AI lokal:', b.slice(0, 300));
          });
          anak.on('error', e => {
            console.log('AI lokal gagal start:', e && e.message);
            if (prosesAi === anak) { prosesAi = null; janjiSiap = null; }
          });
          anak.on('exit', (kode) => {
            if (kode) console.log('AI lokal berhenti, kode keluar', kode);
            if (prosesAi === anak) prosesAi = null;
            // v3.65 — penyiapan yang sedang berjalan (mungkin
            // sedang mengadopsi server bersama instance lain)
            // yang memutuskan keadaan/janjiSiap, bukan handler ini.
            if (!sedangMenyiapkanAi) {
              if (keadaanAi !== 'sibuk') keadaanAi = 'mati';
              janjiSiap = null;
            }
            // v3.40 — proses mati saat siaga = dinyalakan lagi
            // otomatis sesudah jeda singkat (anti putaran crash).
            if (timerSiaga) {
              const t = setTimeout(() => cekSiagaAiLokalV340(), 10000);
              if (t.unref) t.unref();
            }
          });
        }
        try {
          await tungguSehatAiV310(180000, signal);
          sudahJalan = true;
        } catch (e) {
          if (e && e.kode === 'dibatalkan') throw e;
          if (percobaan === 1) throw e;
          if (prosesAi) { try { prosesAi.kill(); } catch (x) { /* abaikan */ } prosesAi = null; }
        }
      }
    } else {
      await tungguSehatAiV310(30000, signal);
    }
    // Pemanasan: beban prompt dingin dibayar sekali di muka,
    // bukan oleh PK pertama (uji putaran ketiga: 211 -> 54 detik).
    // v3.65 — hanya instance pemilik proses yang memanaskan;
    // pengadopsi server bersama (anaknya kalah berebut port /
    // tidak spawn) langsung siap, pemanasan pemilik yang jalan.
    if (urlDariEnvV310() || (prosesAi && prosesAi.exitCode === null)) {
      await panggilModelAiV310('klien datang wajib lapor tepat waktu', 300000, signal);
    }
    keadaanAi = 'siap';
    jadwalLepasAiV310();
   } finally { sedangMenyiapkanAi = false; }
  })();
  janjiSiap.catch(() => { keadaanAi = 'mati'; janjiSiap = null; });
  return janjiSiap;
}
// Satu permintaan sekaligus (satu slot model); pemanggil berikutnya
// menunggu antrean. Gagal = melempar, tulisan PK tetap utuh.
// v3.19 — antrean yang sama dipakai chatbot Mona (berbagi satu
// slot model dengan Sempurnakan Kalimat, urutan siapa duluan).
function jalankanAntreanAiV310(kerja, opsi = {}) {
  if (!terpasangAiV310()) {
    const e = new Error('AI lokal belum aktif');
    e.kode = 'belum-aktif';
    return Promise.reject(e);
  }
  const batasMs = opsi.batasMs || 300000;
  const signal = opsi.signal || null;
  // v3.37 — antrean berbatas: model satu slot, menunggu tanpa
  // batas membuat browser menyerah di tengah. Penuh = jujur.
  if (antreanHitung >= 5) {
    return Promise.reject(errorKodeAiV337('antrean-penuh', 'antrean AI lokal penuh'));
  }
  if (signal && signal.aborted) return Promise.reject(errorBatalAiV310());
  antreanHitung++;
  const jalan = antreanAi.then(async () => {
    // v3.11 — batal saat masih antre: lewati tanpa menyentuh model,
    // permintaan berikutnya langsung jalan.
    if (signal && signal.aborted) throw errorBatalAiV310();
    const mulai = Date.now();
    await pastikanSiapAiV310(signal);
    if (signal && signal.aborted) throw errorBatalAiV310();
    keadaanAi = 'sibuk';
    try {
      let hasil;
      try {
        hasil = await kerja(batasMs, signal);
      } catch (e) {
        // v3.37 — sambungan putus/model baru mati: nyalakan lagi
        // + coba ulang SEKALI, bukan langsung 502 ke PK.
        // v3.69 — penenang Mona tanpa coba ulang: gagal =
        // cadangan kalimat, antrean tidak ditahan.
        const bisaUlang = !opsi.tanpaUlang && e && (e.kode === 'model-disiapkan'
          || /fetch failed|ECONNREFUSED|ECONNRESET|socket/i.test(String(e.message || '')));
        if (!bisaUlang || (signal && signal.aborted)) throw e;
        keadaanAi = 'memuat';
        janjiSiap = null;
        await pastikanSiapAiV310(signal);
        keadaanAi = 'sibuk';
        hasil = await kerja(batasMs, signal);
      }
      return { ...hasil, durasi_ms: Date.now() - mulai };
    } finally {
      keadaanAi = 'siap';
      jadwalLepasAiV310();
    }
  });
  antreanAi = jalan.catch(() => {});
  return jalan.finally(() => { antreanHitung--; });
}
function sempurnakanAiV310(teks, opsi = {}) {
  return jalankanAntreanAiV310(async (batasMs, signal) => {
    const hasil = await panggilModelAiV310(teks, batasMs, signal);
    return { hasil, tanda: periksaHasilAiV310(teks, hasil) };
  }, opsi);
}
// v3.19 — chatbot Mona: susun jawaban naratif dari fakta server
// (prompt terkunci di lib/chatbot-mona-v319.js). Hanya lokal.
function tanyaPesanAiLokalV319(pesan, opsi = {}) {
  return jalankanAntreanAiV310(async (batasMs, signal) => {
    const hasil = await panggilPesanAiV310(pesan, batasMs, signal, 640);
    return { hasil };
  }, opsi);
}
// v3.69 — penenang Mona dari AI lokal (Fayhsa 25 Des 2026
// 01:40 WIB "penenangnya dari ai lokal ya bukan jawaban
// kaku"): antrean yang sama, token sedikit, suhu bervariasi,
// batas pendek dari pemanggil, tanpa coba ulang.
function penenangMonaAiV369(pesan, opsi = {}) {
  return jalankanAntreanAiV310(async (batasMs, signal) => {
    const hasil = await panggilPesanAiV310(pesan, batasMs, signal, 48,
      { suhu: 0.85, seed: opsi.seed });
    return { hasil };
  }, { ...opsi, tanpaUlang: true });
}

// v3.70 — obrolan ringan Mona natural dari AI lokal
// (Fayhsa 25 Des 2026 02:14 WIB sapaan masih baku):
// antrean yang sama, token sedikit, suhu bervariasi,
// batas pendek dari pemanggil, tanpa coba ulang.
function obrolanMonaAiV370(pesan, opsi = {}) {
  return jalankanAntreanAiV310(async (batasMs, signal) => {
    const hasil = await panggilPesanAiV310(pesan, batasMs, signal, 160,
      { suhu: 0.9, seed: opsi.seed });
    return { hasil };
  }, { ...opsi, tanpaUlang: true });
}

// v3.30 — pemanasan model di latar (server start + panel Mona
// dibuka): beban muat/pemanasan dibayar di muka, bukan oleh
// pertanyaan pertama yang dulu bisa melewati batas browser.
// Tidak memblokir pemanggil; gagal diam-diam (keadaan kembali
// mati) dan pertanyaan tetap dijawab data server.
function panaskanAiLokalV330() {
  if (!terpasangAiV310()) return false;
  if (keadaanAi === 'siap' || keadaanAi === 'sibuk' || janjiSiap) return true;
  pastikanSiapAiV310(null).catch(() => { /* jujur lewat status */ });
  return true;
}

// v3.40 — siaga terus: dipanaskan saat server start, dicek
// berkala ringan, mati dinyalakan lagi. Hanya selama saklar
// AI aktif (callback server membaca pengaturan Admin TU);
// saklar mati = watchdog berhenti memanaskan.
function cekSiagaAiLokalV340() {
  try {
    // v3.65 — saklar AI mati di instance ini hanya berhenti
    // memanaskan/menyalakan dari sini; proses bersama TIDAK
    // dimatikan, instance lain yang saklarnya menyala tetap
    // memakai model yang sama.
    if (bolehSiagaAi && !bolehSiagaAi()) return false;
  } catch (e) { return false; }
  // v3.65 — pengadopsi server bersama: keadaan 'siap' tanpa
  // proses milik sendiri bisa basi bila pemiliknya mati/
  // instance pemilik berhenti. Watchdog memeriksa kesehatan
  // sungguhan; mati = instance ini mengambil alih menyalakan
  // satu proses bersama (instance lain mengadopsi lagi).
  if (keadaanAi === 'siap' && !(prosesAi && prosesAi.exitCode === null)
      && !urlDariEnvV310() && terpasangAiV310()) {
    sehatAiV365(1500).then(sehat => {
      if (sehat) return;
      try { if (bolehSiagaAi && !bolehSiagaAi()) return; }
      catch (e) { return; }
      if (keadaanAi === 'siap' && !sedangMenyiapkanAi) {
        keadaanAi = 'mati'; janjiSiap = null;
        panaskanAiLokalV330();
      }
    }).catch(() => {});
    return true;
  }
  return panaskanAiLokalV330();
}
function mulaiSiagaAiLokalV340(bolehSiaga) {
  bolehSiagaAi = typeof bolehSiaga === 'function' ? bolehSiaga : null;
  cekSiagaAiLokalV340();
  if (!timerSiaga) {
    timerSiaga = setInterval(cekSiagaAiLokalV340, 60 * 1000);
    if (timerSiaga.unref) timerSiaga.unref();
  }
  return true;
}

module.exports = {
  portAiBersamaV365: portAiV310,
  statusAiV310,
  panaskanAiLokalV330,
  mulaiSiagaAiLokalV340,
  cekSiagaAiLokalV340,
  sempurnakanAiV310,
  tanyaPesanAiLokalV319,
  penenangMonaAiV369,
  obrolanMonaAiV370,
  periksaHasilAiV310,
  bangunPesanAiV310,
  PROMPT_SISTEM_V310,
};
