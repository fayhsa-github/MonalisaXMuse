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

const MODEL_BAWAAN_GOOGLE_V312 = 'gemini-2.5-flash';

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
    generationConfig: { temperature: 0.1, maxOutputTokens: 512 },
  };
}
async function sempurnakanGoogleV312(teks, opsi = {}) {
  const apiKey = String(opsi.apiKey || '').trim();
  if (!apiKey) throw errorGoogleV312('API key Google belum diisi', 'belum-aktif');
  const model = String(opsi.model || MODEL_BAWAAN_GOOGLE_V312).trim()
    || MODEL_BAWAAN_GOOGLE_V312;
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
    // Isi respons error Google TIDAK diteruskan (bisa memuat
    // detail internal); cukup kelas kegagalannya.
    try { await r.text(); } catch (e) { /* abaikan */ }
    if (r.status === 429) throw errorGoogleV312('kuota Google API habis/terbatas', 'google-kuota');
    if ([400, 401, 403, 404].includes(r.status)) {
      throw errorGoogleV312('API key/model Google ditolak', 'google-key');
    }
    throw errorGoogleV312('Google API menjawab ' + r.status, 'google-gagal');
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
  samarkanApiKeyGoogleV312,
  bangunBadanGoogleV312,
  sempurnakanGoogleV312,
};
