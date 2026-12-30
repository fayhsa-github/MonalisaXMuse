// v3.91 — klien Gateway WhatsApp sendiri (Baileys di PC Bapas).
// Kontrak: POST {alamat}/send JSON {target,message,type:'text'}
// header Authorization: Bearer <kunci API>; GET
// {alamat}/api/status-koneksi header sama. Kunci tidak pernah
// masuk hasil/log (redaksi sebelum potong, pola lib/fonnte.js).
const { normalisasiNoTelp, bersihkanToken } = require('./fonnte');

function alamatBersih(alamat) {
  const s = String(alamat || '').trim().replace(/\/+$/, '');
  if (!s) return null;
  let u;
  try { u = new URL(s); } catch (e) { return null; }
  if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password) return null;
  return s;
}
function mockMode() {
  return process.env.NODE_ENV === 'test' && process.env.GATEWAY_MOCK_MODE
    ? process.env.GATEWAY_MOCK_MODE : null;
}
function tangkapUji(target, message, mode, jenis) {
  if (!process.env.GATEWAY_MOCK_CAPTURE_FILE) return;
  try {
    require('node:fs').appendFileSync(process.env.GATEWAY_MOCK_CAPTURE_FILE,
      JSON.stringify({ target, message: String(message || ''), timestamp: Date.now(), mode, jenis: jenis || 'text', ada_media: jenis === 'image' }) + '\n');
  } catch (e) { /* tangkapan uji tidak menggagalkan kirim */ }
}
async function panggil(opts, jalur, init) {
  const alamat = alamatBersih(opts && opts.alamat);
  const kunci = String((opts && opts.kunci) || '').trim();
  if (!alamat || !kunci) return { belumAktif: true };
  const doFetch = (opts && opts.fetchImpl) || globalThis.fetch;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    const resp = await doFetch(alamat + jalur, {
      ...init,
      headers: { Authorization: 'Bearer ' + kunci, 'Content-Type': 'application/json', ...(init && init.headers) },
      signal: ctrl.signal,
    });
    let body = null;
    try { body = await resp.json(); } catch (e) { body = null; }
    const ringkas = bersihkanToken(body ? JSON.stringify(body) : `HTTP ${resp.status}`, kunci).slice(0, 500);
    return { resp, body, ringkas };
  } catch (e) {
    return { galat: bersihkanToken(e && e.message || e, kunci).slice(0, 500) };
  } finally { clearTimeout(timer); }
}
async function kirimGateway(opts) {
  const tujuan = normalisasiNoTelp(opts && opts.target);
  if (!tujuan) return { ok: false, dilewati: true, alasan: 'Nomor HP tujuan belum diisi atau tidak valid', respons: null };
  if (!alamatBersih(opts && opts.alamat) || !String((opts && opts.kunci) || '').trim()) {
    return { ok: false, dilewati: true, alasan: 'Gateway WhatsApp sendiri belum diatur', respons: null };
  }
  const mode = mockMode();
  if (mode) {
    tangkapUji(tujuan, opts.message, mode, opts.jenis);
    if (mode === 'gagal') return { ok: false, dilewati: false, alasan: 'Pengiriman lewat Gateway Sendiri gagal — coba kirim ulang', respons: 'mock: gateway menolak (uji)' };
    return { ok: true, dilewati: false, fonnteId: 'gw-mock-' + Date.now(), alasan: null, respons: 'mock: terkirim lewat gateway (uji)' };
  }
  const badan = { target: tujuan, message: String(opts.message || ''),
    type: opts.jenis === 'image' ? 'image' : 'text' };
  if (badan.type === 'image') {
    badan.mediaBase64 = String(opts.mediaBase64 || '');
    badan.mimetype = String(opts.mimetype || 'image/jpeg');
    if (!badan.mediaBase64) return { ok: false, dilewati: true,
      alasan: 'Foto notifikasi belum ada', respons: null };
  }
  const r = await panggil(opts, '/send', {
    method: 'POST', body: JSON.stringify(badan),
  });
  if (r.galat) return { ok: false, dilewati: false, alasan: 'Pengiriman lewat Gateway Sendiri gagal — gateway tidak terjangkau', respons: r.galat };
  if (r.resp.ok && r.body && (r.body.status === true || r.body.ok === true)) {
    return { ok: true, dilewati: false, fonnteId: r.body.id ? bersihkanToken(r.body.id, opts.kunci).slice(0, 120) : null, alasan: null, respons: r.ringkas };
  }
  const sebab = r.body && (r.body.reason || r.body.pesan) ? bersihkanToken(String(r.body.reason || r.body.pesan), opts.kunci).slice(0, 160) : '';
  return { ok: false, dilewati: false, alasan: 'Pengiriman lewat Gateway Sendiri gagal' + (sebab ? ' — ' + sebab : ' — coba kirim ulang'), respons: r.ringkas };
}
async function statusGateway(opts) {
  if (!alamatBersih(opts && opts.alamat) || !String((opts && opts.kunci) || '').trim()) {
    return { ok: false, belumAktif: true, terhubung: false, pesan: 'Gateway WhatsApp sendiri belum diatur — isi alamat dan kunci API.' };
  }
  const mode = mockMode();
  if (mode) {
    if (mode === 'gagal') return { ok: false, belumAktif: false, terhubung: false, pesan: 'Gateway tidak terjangkau saat ini — coba lagi sebentar lagi.' };
    return { ok: true, belumAktif: false, terhubung: true, perangkat: '6281234567890', pesan: null };
  }
  const r = await panggil(opts, '/api/status-koneksi', { method: 'GET' });
  if (r.galat) return { ok: false, belumAktif: false, terhubung: false, pesan: 'Gateway tidak terjangkau — periksa alamat gateway dan layanannya di PC.' };
  if (r.resp.ok && r.body && r.body.ok) {
    return { ok: true, belumAktif: false, terhubung: !!r.body.terhubung,
      perangkat: r.body.nomor ? bersihkanToken(String(r.body.nomor), opts.kunci).slice(0, 40) : null,
      pesan: r.body.terhubung ? null : 'Gateway terjangkau, tetapi nomor WhatsApp belum tertaut — pindai QR di Gateway.' };
  }
  return { ok: false, belumAktif: false, terhubung: false,
    pesan: r.resp.status === 401 ? 'Kunci API gateway tidak dikenali — periksa kembali kunci yang diisi.'
      : 'Status gateway tidak bisa dibaca saat ini — coba lagi sebentar lagi.' };
}
// v4.77 gambar + caption (notifikasi foto wajib lapor kiosk
// lewat API WhatsApp lokal/gateway sendiri).
async function kirimGatewayGambar(opts) {
  return kirimGateway({ ...opts, jenis: 'image' });
}
module.exports = { alamatBersih, kirimGateway, kirimGatewayGambar, statusGateway };
