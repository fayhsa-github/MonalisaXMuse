// v3.12 — penyedia Google API (Gemini dari Google AI Studio)
// untuk "Sempurnakan dengan AI" khusus PK, pilihan Admin TU
// (Fayhsa 23 Des 2026 19:05 WIB). BAWAAN TETAP AI LOKAL:
// modul ini hanya dipakai bila Admin TU memilih Google API
// sesudah mengonfirmasi peringatan bahwa kalimat draft PK
// dikirim ke server Google (tingkat gratis dipakai Google
// untuk pengembangan + boleh ditinjau manusia sehingga tidak
// untuk data klien asli; tingkat berbayar tidak dipakai
// pengembangan tetapi data tetap keluar kantor).
//
// Prompt v3 yang sama persis dengan AI lokal dipakai ulang dari
// lib/ai-lokal-v310.js (dikunci di kode, tidak diatur Admin),
// pemeriksa frasa terlarang yang sama menandai hasilnya.
// API key hanya dari pengaturan server-side Admin TU, dikirim
// sebagai header x-goog-api-key, tidak pernah masuk URL, log,
// audit, atau pesan error.
//
// v3.15 — jalur Google pindah ke Interactions API
// (POST /v1beta/interactions, store=false supaya permintaan
// tidak disimpan server Google) dengan model bawaan
// gemini-4-hydrogen, sesudah laporan Fayhsa 23 Des 2026
// 21:58 WIB "yang sekarang masih HTTP 502": ai_log mencatat
// lima kegagalan Google 21:50-21:58 WIB berstatus GAGAL
// polos (kelas google-gagal: jaringan/5xx/hasil kosong —
// BUKAN kuota/model/key/izin/permintaan yang kelasnya sudah
// dibedakan v3.14) berdurasi 453 ms-73 detik pada model
// gemini-3.8-flash lewat generateContent lama yang masih
// mengirim temperature (parameter sampling yang dihapus
// Gemini 3+) dan giliran model contoh (prefilled model
// turns yang dilarang migrasi Gemini 3+). Contoh kode dari
// Google AI Studio yang dibagikan Fayhsa memakai
// interactions.create + gemini-4-hydrogen. Di sini TANPA
// tools pencarian dan TANPA thinking tinggi: kalimat laporan
// tidak boleh ditambah fakta internet. Contoh few-shot
// prompt v3 dilebur jadi teks satu masukan (bukan giliran
// model), thinking_level low, kegagalan sementara
// (jaringan/500/502/503/504) dicoba ulang sekali, dan kelas
// gagal sisa dibedakan (sibuk/jaringan/kosong) di ai_log.
//
// v3.16 — laporan Fayhsa 23 Des 2026 22:15 WIB "Masih sama"
// sesudah v3.15 live: ai_log lima kegagalan 22:09-22:15 WIB
// berstatus GAGAL_GOOGLE_SIBUK (HTTP 5xx cepat berulang,
// ±1,8 detik termasuk retry sekali), BUKAN kuota/model/key/
// izin/permintaan. Bentuk permintaan Interactions sudah
// sesuai dokumentasi dan auth key lolos (key samaran dari PC
// yang sama dijawab 401 sebagaimana mestinya); yang terbukti
// dari laporan pemakai lain: model gemini-4-hydrogen tingkat
// gratis berulang kena 503 "high demand" sedangkan key
// berbayar langsung jalan — kapasitas tingkat gratis Google,
// bukan bentuk permintaan kita. Perbaikannya: model utama
// sibuk (5xx) sesudah retry sekali -> coba model cadangan
// Google kelas Flash/Flash-Lite tingkat gratis yang sama
// (prompt terkunci + pemeriksa frasa sama), model yang
// benar-benar dipakai dikembalikan dan tercatat di ai_log
// supaya tidak ada pergantian model diam-diam. Kelas lain
// (kuota/key/izin/model/permintaan/jaringan/kosong) TIDAK
// diganti model: itu urusan key/proyek/jaringan, dijawab
// jujur seperti sebelumnya.
//
// v3.17 — Fayhsa 23 Des 2026 22:25 WIB "Carbon aja langsung"
// sesudah membagikan contoh resmi Google AI Studio
// (Python/Java/JavaScript) yang memakai gemini-4-carbon lewat
// Interactions API: model utama Google jadi gemini-4-carbon
// langsung, bukan lagi hydrogen yang terbukti sibuk tingkat
// gratis. Nama lama tersimpan (gemini-4-hydrogen,
// gemini-3.8-flash, gemini-2.5-flash/pro) dinormalkan ke
// carbon supaya database live sembuh tanpa Admin mengubah
// apa pun. Model cadangan saat carbon sibuk tetap kelas
// Flash ringan v3.16 (gemini-3.8-flash lalu
// gemini-3.5-flash-lite); hydrogen tidak jadi cadangan
// karena kapasitas tingkat gratisnya yang terbukti penuh.
//
// v3.18 — temuan resmi Google (pricing docs, dicek Fayhsa/
// asisten 23 Des 2026 malam): gemini-4-carbon dan
// gemini-4-neon TIDAK tersedia di tingkat gratis (berbayar
// saja), sedangkan gemini-helium dan gemini-3.8-flash ada
// tingkat gratisnya. Keputusan Fayhsa 23 Des 2026 22:43 WIB
// "Helium dan flash 3.8": model utama Google jadi
// gemini-helium, cadangan saat helium sibuk gemini-3.8-flash
// lalu gemini-3.5-flash-lite sebagai jaring terakhir (semua
// ada tingkat gratisnya; hydrogen tetap tidak jadi cadangan
// karena kapasitas gratisnya terbukti penuh). Nama warisan
// tersimpan gemini-4-hydrogen/3.8-flash/2.5-flash/pro
// dinormalkan ke helium. Nama gemini-4-carbon yang tersimpan
// TIDAK dinormalkan: kolom model Admin bisa diketik bebas,
// jadi carbon tersimpan diperlakukan sebagai pilihan sadar
// Admin untuk akun berbayar dan tetap dihormati.
'use strict';
const { bangunPesanAiV310, periksaHasilAiV310 } = require('./ai-lokal-v310');

const MODEL_BAWAAN_GOOGLE_V312 = 'gemini-helium';
// Nama model lama yang mungkin sudah tersimpan di pengaturan
// Admin TU dinormalkan ke penggantinya, supaya database live
// langsung sembuh tanpa Admin harus mengubah apa pun:
// gemini-2.5-flash/pro pensiun 1 Des 2026 (v3.14),
// gemini-3.8-flash yang gagal berulang 23 Des 2026 malam
// lewat jalur lama (v3.15), dan gemini-4-hydrogen yang
// terbukti sibuk tingkat gratis (v3.17/v3.18). Carbon
// sengaja TIDAK masuk daftar ini: carbon hanya berbayar,
// jadi nama carbon tersimpan = pilihan sadar Admin untuk
// akun berbayar dan dihormati apa adanya (v3.18).
const MODEL_PENSIUN_GOOGLE_V314 = {
  'gemini-2.5-flash': MODEL_BAWAAN_GOOGLE_V312,
  'gemini-2.5-pro': MODEL_BAWAAN_GOOGLE_V312,
  'gemini-3.8-flash': MODEL_BAWAAN_GOOGLE_V312,
  'gemini-4-hydrogen': MODEL_BAWAAN_GOOGLE_V312,
};
// Model cadangan saat model utama sibuk (5xx kapasitas
// tingkat gratis, v3.16; utama helium sejak v3.18). Urutan
// kelas Flash ringan yang ada tingkat gratisnya; hydrogen
// sengaja tidak masuk daftar — kapasitas tingkat gratisnya
// yang terbukti penuh 23 Des 2026 malam.
const MODEL_CADANGAN_GOOGLE_V316 = [
  'gemini-3.8-flash',
  'gemini-3.5-flash-lite',
];
function normalkanModelGoogleV314(model) {
  // Contoh Google AI Studio menulis "models/gemini-helium";
  // terima bentuk itu dan simpan/pakai nama polosnya.
  const m = String(model || '').trim().replace(/^models\//i, '');
  if (!m) return MODEL_BAWAAN_GOOGLE_V312;
  return MODEL_PENSIUN_GOOGLE_V314[m.toLowerCase()] || m;
}

// Alamat Google resmi. Env MONALISA_AI_GOOGLE_URL hanya diterima
// bila menunjuk 127.0.0.1/localhost (server tiruan uji sandbox) —
// alamat luar lain ditolak supaya teks PK tidak diarahkan ke
// layanan sembarang.
function urlDasarGoogleV312() {
  const mentah = process.env.MONALISA_AI_GOOGLE_URL;
  if (mentah) {
    try {
      const u = new URL(mentah);
      if (u.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(u.hostname)) {
        return mentah.replace(/\/+$/, '');
      }
    } catch (e) { /* abaikan, pakai alamat resmi */ }
  }
  return 'https://generativelanguage.googleapis.com/v1beta';
}
function samarkanApiKeyGoogleV312(apiKey) {
  const k = String(apiKey || '');
  if (!k) return null;
  if (k.length <= 8) return '••••';
  return k.slice(0, 4) + '••••' + k.slice(-4);
}
function errorGoogleV312(pesan, kode) {
  const e = new Error(pesan);
  e.kode = kode;
  return e;
}
// Prompt terkunci -> bentuk Interactions API: system ->
// system_instruction; contoh few-shot + catatan PK dilebur
// jadi SATU masukan teks (giliran model contoh/prefilled
// dilarang Gemini 3+), tanpa tools, thinking rendah.
function bangunBadanGoogleV312(teks, model) {
  const pesan = bangunPesanAiV310(teks);
  const bersih = (s) => String(s).replace(/\s*\/no_think\s*$/, '');
  const sistem = pesan.filter(m => m.role === 'system')
    .map(m => bersih(m.content)).join('\n');
  const isi = pesan.filter(m => m.role !== 'system');
  const bagian = [];
  for (let i = 0; i + 1 < isi.length; i += 2) {
    bagian.push('Contoh catatan:\n' + bersih(isi[i].content)
      + '\nContoh hasil:\n' + bersih(isi[i + 1].content));
  }
  bagian.push(bersih(isi[isi.length - 1].content));
  return {
    // Model di sini sudah final (utama hasil normalisasi
    // pengaturan, atau cadangan v3.16) — jangan dinormalkan
    // lagi, cadangan gemini-3.8-flash akan balik ke bawaan.
    model: String(model || '').trim().replace(/^models\//i, '')
      || MODEL_BAWAAN_GOOGLE_V312,
    system_instruction: sistem,
    input: bagian.join('\n\n'),
    // store=false: permintaan tidak disimpan sebagai
    // Interaction di server Google (bawaan API menyimpannya
    // 1 hari tingkat gratis / 55 hari berbayar).
    store: false,
    generation_config: { thinking_level: 'low', max_output_tokens: 2048 },
  };
}
function ambilHasilGoogleV315(d) {
  if (!d || typeof d !== 'object') return '';
  if (typeof d.output_text === 'string' && d.output_text.trim()) {
    return d.output_text.trim();
  }
  const langkah = Array.isArray(d.steps) ? d.steps : [];
  const teksLangkah = langkah
    .filter(s => s && (s.type === 'model_output' || s.type === 'text'))
    .flatMap(s => (Array.isArray(s.content) ? s.content : [])
      .map(c => String((c && c.text) || '')))
    .join('').trim();
  if (teksLangkah) return teksLangkah;
  // Bentuk lama generateContent, jaga-jaga server tiruan lama.
  const kandidat = Array.isArray(d.candidates) ? d.candidates[0] : null;
  const bagian = kandidat && kandidat.content && Array.isArray(kandidat.content.parts)
    ? kandidat.content.parts : [];
  return bagian.map(p => String((p && p.text) || '')).join('').trim();
}
async function sempurnakanSatuModelGoogleV316(teks, model, apiKey, batasMs, mulai, signal) {
  const badan = JSON.stringify(bangunBadanGoogleV312(teks, model));
  // Kegagalan sementara (jaringan/5xx Google sibuk) dicoba
  // ulang SEKALI sesudah jeda singkat, selama batas waktu
  // keseluruhan dan pembatalan pemanggil mengizinkan.
  for (let percobaan = 1; percobaan <= 2; percobaan++) {
    const sisaMs = batasMs - (Date.now() - mulai);
    if (sisaMs <= 0) throw errorGoogleV312('Google API tidak menjawab dalam batas waktu', 'google-jaringan');
    const sinyal = [AbortSignal.timeout(sisaMs)];
    if (signal) sinyal.push(signal);
    let r;
    try {
      r = await fetch(urlDasarGoogleV312() + '/interactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: badan,
        signal: AbortSignal.any(sinyal),
      });
    } catch (e) {
      if (signal && signal.aborted) throw errorGoogleV312('permintaan AI dibatalkan pemanggil', 'dibatalkan');
      if (percobaan === 1 && Date.now() - mulai < batasMs - 5000) {
        await new Promise(res => setTimeout(res, 1500));
        continue;
      }
      // Jaringan gagal: pesan umum saja, tanpa detail/key.
      throw errorGoogleV312('Google API tidak terjangkau', 'google-jaringan');
    }
    if (r.ok) {
      const d = await r.json().catch(() => null);
      let isi = ambilHasilGoogleV315(d);
      isi = isi.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
      if (!isi) throw errorGoogleV312('hasil Google API kosong', 'google-kosong');
      return { hasil: isi, tanda: periksaHasilAiV310(teks, isi), durasi_ms: Date.now() - mulai, model_dipakai: model };
    }
    // Kelas kegagalan dibedakan dari status HTTP + kode alasan
    // Google (whitelist huruf besar/underscore saja yang
    // diambil; isi respons TIDAK diteruskan ke pengguna/log
    // karena bisa memuat detail internal/key).
    let alasan = '';
    try {
      const mentah = await r.text();
      const j = JSON.parse(mentah);
      const err = (j && j.error) || {};
      const kandidat = [err.status,
        ...((Array.isArray(err.details) ? err.details : [])
          .map(d => d && d.reason))];
      alasan = kandidat.map(x => String(x || ''))
        .find(x => /^[A-Z][A-Z_]{2,60}$/.test(x)) || '';
      if (!alasan && /api key not valid/i.test(String(err.message || ''))) {
        alasan = 'API_KEY_INVALID';
      }
    } catch (e) { /* badan error tidak terbaca: kelas dari status saja */ }
    const buat = (pesan, kode) => {
      const e = errorGoogleV312(pesan, kode);
      e.httpStatus = r.status;
      e.alasan = alasan || null;
      e.model = model;
      return e;
    };
    if (r.status >= 500 && percobaan === 1
      && Date.now() - mulai < batasMs - 5000) {
      await new Promise(res => setTimeout(res, 1500));
      continue;
    }
    if (r.status === 429) throw buat('kuota Google API habis/terbatas', 'google-kuota');
    if (r.status === 404) throw buat('model Google tidak tersedia untuk akun ini', 'google-model');
    if (r.status === 401 || alasan === 'API_KEY_INVALID'
      || alasan === 'ACCESS_TOKEN_TYPE_UNSUPPORTED') {
      throw buat('API key Google ditolak', 'google-key');
    }
    if (r.status === 403) throw buat('proyek/API key Google belum diizinkan memakai Gemini API', 'google-izin');
    if (r.status === 400) throw buat('permintaan ditolak Google API', 'google-permintaan');
    if (r.status >= 500) throw buat('server Google API sedang sibuk', 'google-sibuk');
    throw buat('Google API menjawab ' + r.status, 'google-gagal');
  }
  throw errorGoogleV312('Google API gagal menyempurnakan', 'google-gagal');
}
async function sempurnakanGoogleV312(teks, opsi = {}) {
  const apiKey = String(opsi.apiKey || '').trim();
  if (!apiKey) throw errorGoogleV312('API key Google belum diisi', 'belum-aktif');
  const modelUtama = normalkanModelGoogleV314(opsi.model);
  const batasMs = opsi.batasMs || 120000;
  const signal = opsi.signal || null;
  if (signal && signal.aborted) throw errorGoogleV312('permintaan AI dibatalkan pemanggil', 'dibatalkan');
  const mulai = Date.now();
  // v3.16 — model utama sibuk (5xx kapasitas) -> model
  // cadangan; kelas gagal lain langsung dijawab jujur.
  const urutanModel = [modelUtama,
    ...MODEL_CADANGAN_GOOGLE_V316.filter(m => m !== modelUtama)];
  let gagalTerakhir = null;
  for (const model of urutanModel) {
    try {
      const hasil = await sempurnakanSatuModelGoogleV316(
        teks, model, apiKey, batasMs, mulai, signal);
      hasil.cadangan = model !== modelUtama;
      return hasil;
    } catch (e) {
      if (!e || e.kode !== 'google-sibuk') throw e;
      gagalTerakhir = e;
      if (Date.now() - mulai >= batasMs - 5000) break;
    }
  }
  throw gagalTerakhir
    || errorGoogleV312('Google API gagal menyempurnakan', 'google-gagal');
}

module.exports = {
  MODEL_BAWAAN_GOOGLE_V312,
  MODEL_CADANGAN_GOOGLE_V316,
  normalkanModelGoogleV314,
  samarkanApiKeyGoogleV312,
  bangunBadanGoogleV312,
  sempurnakanGoogleV312,
};
