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
'use strict';
const { bangunPesanAiV310, periksaHasilAiV310 } = require('./ai-lokal-v310');

// v3.14 — model bawaan diganti: gemini-2.5-flash pensiun
// 1 Des 2026 dan proyek/key baru ditolak Google 404 "no longer
// available to new users" (laporan Fayhsa 23 Des 2026 19:32
// WIB "HTTP 502 pilihan ai google", gagal 82-183 ms di
// ai_log). Bawaan kini gemini-3.8-flash (kelas Flash yang
// masih hidup, ada tingkat gratisnya).
const MODEL_BAWAAN_GOOGLE_V312 = 'gemini-3.8-flash';
// Nama model pensiun yang mungkin sudah tersimpan di
// pengaturan Admin TU dinormalkan ke penggantinya, supaya
// database live yang menyimpan nama lama langsung sembuh
// tanpa Admin harus mengubah apa pun.
const MODEL_PENSIUN_GOOGLE_V314 = {
  'gemini-2.5-flash': MODEL_BAWAAN_GOOGLE_V312,
  'gemini-2.5-pro': MODEL_BAWAAN_GOOGLE_V312,
};
function normalkanModelGoogleV314(model) {
  const m = String(model || '').trim();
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
// Pesan OpenAI-style prompt terkunci -> bentuk Gemini:
// system -> systemInstruction, user/assistant -> contents.
function bangunBadanGoogleV312(teks) {
  const pesan = bangunPesanAiV310(teks);
  const sistem = pesan.filter(m => m.role === 'system')
    .map(m => String(m.content).replace(/\s*\/no_think\s*$/, '')).join('\n');
  const contents = pesan.filter(m => m.role !== 'system').map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: String(m.content).replace(/\s*\/no_think\s*$/, '') }],
  }));
  return {
    systemInstruction: { parts: [{ text: sistem }] },
    contents,
    // maxOutputTokens dilegakan: model Gemini 3.x menghitung
    // token berpikir ke dalam batas keluaran, 512 bisa habis
    // sebelum paragrafnya selesai.
    generationConfig: { temperature: 0.1, maxOutputTokens: 2048 },
  };
}
async function sempurnakanGoogleV312(teks, opsi = {}) {
  const apiKey = String(opsi.apiKey || '').trim();
  if (!apiKey) throw errorGoogleV312('API key Google belum diisi', 'belum-aktif');
  const model = normalkanModelGoogleV314(opsi.model);
  const batasMs = opsi.batasMs || 120000;
  const signal = opsi.signal || null;
  if (signal && signal.aborted) throw errorGoogleV312('permintaan AI dibatalkan pemanggil', 'dibatalkan');
  const mulai = Date.now();
  const sinyal = [AbortSignal.timeout(batasMs)];
  if (signal) sinyal.push(signal);
  let r;
  try {
    r = await fetch(urlDasarGoogleV312() + '/models/' + encodeURIComponent(model) + ':generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify(bangunBadanGoogleV312(teks)),
      signal: AbortSignal.any(sinyal),
    });
  } catch (e) {
    if (signal && signal.aborted) throw errorGoogleV312('permintaan AI dibatalkan pemanggil', 'dibatalkan');
    if (e && (e.name === 'TimeoutError' || e.name === 'AbortError')) {
      throw errorGoogleV312('Google API tidak menjawab dalam batas waktu', 'google-gagal');
    }
    // Jaringan gagal: pesan umum saja, tanpa detail/key.
    throw errorGoogleV312('Google API tidak terjangkau', 'google-gagal');
  }
  if (!r.ok) {
    // v3.14 — kelas kegagalan dibedakan dari status HTTP +
    // kode alasan Google (whitelist huruf besar/underscore
    // saja yang diambil; isi respons TIDAK diteruskan ke
    // pengguna/log karena bisa memuat detail internal/key).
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
      return e;
    };
    if (r.status === 429) throw buat('kuota Google API habis/terbatas', 'google-kuota');
    if (r.status === 404) throw buat('model Google tidak tersedia untuk akun ini', 'google-model');
    if (r.status === 401 || alasan === 'API_KEY_INVALID'
      || alasan === 'ACCESS_TOKEN_TYPE_UNSUPPORTED') {
      throw buat('API key Google ditolak', 'google-key');
    }
    if (r.status === 403) throw buat('proyek/API key Google belum diizinkan memakai Gemini API', 'google-izin');
    if (r.status === 400) throw buat('permintaan ditolak Google API', 'google-permintaan');
    throw buat('Google API menjawab ' + r.status, 'google-gagal');
  }
  const d = await r.json().catch(() => null);
  const kandidat = d && Array.isArray(d.candidates) ? d.candidates[0] : null;
  const bagian = kandidat && kandidat.content && Array.isArray(kandidat.content.parts)
    ? kandidat.content.parts : [];
  let isi = bagian.map(p => String((p && p.text) || '')).join('').trim();
  isi = isi.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  if (!isi) throw errorGoogleV312('hasil Google API kosong', 'google-gagal');
  return { hasil: isi, tanda: periksaHasilAiV310(teks, isi), durasi_ms: Date.now() - mulai };
}

module.exports = {
  MODEL_BAWAAN_GOOGLE_V312,
  normalkanModelGoogleV314,
  samarkanApiKeyGoogleV312,
  bangunBadanGoogleV312,
  sempurnakanGoogleV312,
};
