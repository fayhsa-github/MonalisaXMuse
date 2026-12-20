// v2.30 — Email otomatis Monalisa lewat Resend (domain elbar.my.id).
// Modul terpisah dari server.js supaya pengiriman + template bisa
// diuji tanpa menjalankan server (tools/test-v230.mjs).
// Aturan keras (pola token Fonnte v1.32):
//  - API key hanya parameter dari server (tabel pengaturan DB,
//    server-side); tidak pernah di git/chat/log/browser — browser
//    hanya melihat bentuk tersamar (samarkanApiKey).
//  - Tanpa API key / alamat tidak valid: TIDAK ada panggilan keluar.
//  - Kegagalan kirim tidak pernah melempar dan tidak menggagalkan
//    alur utama (penunjukan PK tetap sukses).
//  - Isi email penunjukan ringkasan saja: tanpa alamat/nomor telp
//    penjamin, agama, perkara, pidana (lebih ramping dari WhatsApp).

function normalisasiEmail(input) {
  if (input === null || input === undefined) return null;
  const s = String(input).trim().toLowerCase();
  if (!s) return null;
  if (s.length > 254 || /\s/.test(s)) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)) return null;
  return s;
}
function emailValid(input) {
  return !!normalisasiEmail(input);
}

// Bentuk API key yang aman ditampilkan: '••••' + maks 4 karakter
// terakhir; key pendek (<= 8) tidak ditampilkan ujungnya.
function samarkanApiKey(apiKey) {
  const t = String(apiKey || '').trim();
  if (!t) return null;
  if (t.length <= 8) return '••••';
  return '••••' + t.slice(-4);
}

// Redaksi API key dari teks apa pun yang berasal dari layanan
// sebelum dikembalikan/disimpan. WAJIB sebelum pemotongan (slice).
function bersihkanRahasia(teks, apiKey) {
  const t = String(apiKey || '').trim();
  const s = String(teks === null || teks === undefined ? '' : teks);
  if (!t) return s;
  return s.split(t).join('••••');
}

function escHtml(s) {
  return String(s === null || s === undefined ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const BULAN_ID = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
function fmtTglID(iso) {
  if (!iso) return null;
  const m = String(iso).slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return String(iso);
  const bln = BULAN_ID[Number(m[2]) - 1];
  if (!bln) return String(iso);
  return `${Number(m[3])} ${bln} ${m[1]}`;
}

// Template email penunjukan PK — ringkasan tugas + tautan sprint.
// data: { namaPk, noRegister, noRegisterKlien, namaKlien,
// jenisLabel, asalSurat, deadline, sprintUrl, alihTugas }
// Sengaja TANPA penjamin/agama/perkara/pidana.
function renderEmailPenunjukan(data) {
  const d = data || {};
  const jenis = d.jenisLabel ? String(d.jenisLabel).replace(/\s*\([^)]*\)\s*$/, '').trim() : null;
  const sprintUrl = d.sprintUrl && /^https?:\/\//i.test(String(d.sprintUrl).trim())
    && !/localhost|127\.0\.0\.1/i.test(String(d.sprintUrl))
    ? String(d.sprintUrl).trim() : null;
  const baris = [
    ['Nomor permintaan', d.noRegister || '—'],
    ['No. register klien', d.noRegisterKlien || null],
    ['Nama klien', d.namaKlien || null],
    ['Jenis Litmas', jenis],
    ['Asal surat', d.asalSurat || null],
    ['Tenggat', d.deadline ? fmtTglID(d.deadline) : null],
  ].filter(([, v]) => v !== null && v !== undefined && String(v).trim() !== '');
  const subjek = `Penunjukan PK — Litmas ${jenis || ''}`.trim()
    + (d.noRegister && d.noRegister !== '—' ? ` (${d.noRegister})` : '');
  const teks = [
    `Yth. ${d.namaPk || 'Bapak/Ibu'},`,
    '',
    d.alihTugas
      ? 'Anda ditunjuk sebagai Pembimbing Kemasyarakatan (pengalihan tugas dari PK sebelumnya) untuk Penelitian Kemasyarakatan berikut:'
      : 'Anda ditunjuk sebagai Pembimbing Kemasyarakatan untuk Penelitian Kemasyarakatan berikut:',
    '',
    ...baris.map(([k, v]) => `${k}: ${v}`),
    '',
    sprintUrl
      ? `Draft Surat Perintah (Sprint) dapat dibuka melalui tautan berikut:\n${sprintUrl}`
      : 'Surat Perintah (Sprint) dapat dilihat di Monalisa — menu Tugas Saya.',
    '',
    'Mohon segera ditindaklanjuti. Terima kasih, selamat menjalankan tugas.',
    '',
    '— Monalisa (pesan otomatis, mohon tidak membalas email ini)',
  ].join('\n');
  const html = '<div style="font-family:Arial,Helvetica,sans-serif;color:#0B1F3A;max-width:560px">'
    + `<p>Yth. ${escHtml(d.namaPk || 'Bapak/Ibu')},</p>`
    + `<p>${d.alihTugas
      ? 'Anda ditunjuk sebagai Pembimbing Kemasyarakatan (pengalihan tugas dari PK sebelumnya) untuk Penelitian Kemasyarakatan berikut:'
      : 'Anda ditunjuk sebagai Pembimbing Kemasyarakatan untuk Penelitian Kemasyarakatan berikut:'}</p>`
    + '<table style="border-collapse:collapse">'
    + baris.map(([k, v]) => `<tr><td style="padding:4px 16px 4px 0;color:#5b6b82">${escHtml(k)}</td><td style="padding:4px 0"><b>${escHtml(v)}</b></td></tr>`).join('')
    + '</table>'
    + (sprintUrl
      ? `<p>Draft Surat Perintah (Sprint) dapat dibuka melalui tautan berikut:<br><a href="${escHtml(sprintUrl)}">${escHtml(sprintUrl)}</a></p>`
      : '<p>Surat Perintah (Sprint) dapat dilihat di Monalisa — menu Tugas Saya.</p>')
    + '<p>Mohon segera ditindaklanjuti. Terima kasih, selamat menjalankan tugas.</p>'
    + '<p style="color:#5b6b82">— Monalisa (pesan otomatis, mohon tidak membalas email ini)</p></div>';
  return { subjek, teks, html };
}

function renderEmailUji(namaInstansi) {
  const nama = namaInstansi || 'Bapas Kelas I Jakarta Barat';
  return {
    subjek: 'Email uji Monalisa',
    teks: `Email uji dari Monalisa ${nama} — pengiriman email otomatis sudah aktif.\n\n— Monalisa (pesan otomatis, mohon tidak membalas email ini)`,
    html: `<div style="font-family:Arial,Helvetica,sans-serif;color:#0B1F3A"><p>Email uji dari Monalisa ${escHtml(nama)} — pengiriman email otomatis sudah aktif.</p><p style="color:#5b6b82">— Monalisa (pesan otomatis, mohon tidak membalas email ini)</p></div>`,
  };
}

// Kirim satu email lewat Resend (POST server-side, fetch bawaan
// Node 22, tanpa dependensi baru). Mengembalikan
// { ok, dilewati, alasan, resendId, respons } — TIDAK pernah
// melempar, TIDAK pernah menyertakan API key di hasil/log.
// opts: { apiKey, dariNama, dariEmail, ke, subjek, teks, html,
// fetchImpl, timeoutMs } — fetchImpl hanya untuk uji.
async function kirimEmailResend(opts) {
  const o = opts || {};
  const apiKey = String(o.apiKey || '').trim();
  if (!apiKey) return { ok: false, dilewati: true, alasan: 'Email otomatis belum aktif — API key belum diisi', respons: null };
  const ke = normalisasiEmail(o.ke);
  if (!ke) return { ok: false, dilewati: true, alasan: 'Alamat email tujuan belum diisi atau tidak valid', respons: null };
  const dariEmail = normalisasiEmail(o.dariEmail);
  if (!dariEmail) return { ok: false, dilewati: true, alasan: 'Alamat pengirim belum valid — periksa pengaturan email', respons: null };
  const dariNama = String(o.dariNama || 'Monalisa').replace(/[<>\r\n]/g, '').trim().slice(0, 100) || 'Monalisa';
  const dari = `${dariNama} <${dariEmail}>`;
  const subjek = String(o.subjek || 'Monalisa').replace(/[\r\n]/g, ' ').slice(0, 200);
  // Mock HANYA pengujian otomatis (NODE_ENV=test): tidak ada
  // panggilan keluar, hasil ditentukan RESEND_MOCK_MODE=sukses|gagal.
  // RESEND_MOCK_CAPTURE_FILE: tangkapan satu baris JSON per kiriman
  // {to, from, subject, text} (API key tidak ikut ditulis).
  if (process.env.NODE_ENV === 'test' && process.env.RESEND_MOCK_MODE) {
    if (process.env.RESEND_MOCK_CAPTURE_FILE) {
      try {
        require('node:fs').appendFileSync(process.env.RESEND_MOCK_CAPTURE_FILE,
          JSON.stringify({ to: ke, from: dari, subject: subjek, text: String(o.teks || ''), mode: process.env.RESEND_MOCK_MODE }) + '\n');
      } catch (e) { /* tangkapan uji tidak boleh menggagalkan kirim */ }
    }
    if (process.env.RESEND_MOCK_MODE === 'gagal') {
      return { ok: false, dilewati: false, alasan: 'Pengiriman email gagal — coba lagi', respons: 'mock: Resend menolak (uji)' };
    }
    return { ok: true, dilewati: false, resendId: 'mock-' + Date.now(), alasan: null, respons: 'mock: terkirim (uji)' };
  }
  const doFetch = o.fetchImpl || globalThis.fetch;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), o.timeoutMs || 15000);
  try {
    const resp = await doFetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: dari,
        to: [ke],
        subject: subjek,
        text: String(o.teks || ''),
        ...(o.html ? { html: String(o.html) } : {}),
      }),
      signal: ctrl.signal,
    });
    let body = null;
    try { body = await resp.json(); } catch (e) { body = null; }
    const ringkas = bersihkanRahasia(body ? JSON.stringify(body) : `HTTP ${resp.status}`, apiKey).slice(0, 500);
    if (resp.ok && body && body.id) {
      return { ok: true, dilewati: false, resendId: bersihkanRahasia(body.id, apiKey).slice(0, 120), alasan: null, respons: ringkas };
    }
    // Alasan ramah tanpa detail teknis mentah ke pengguna; respons
    // ringkas teredaksi hanya untuk log Admin TU.
    const ditolakKunci = resp.status === 401 || resp.status === 403;
    return {
      ok: false, dilewati: false,
      alasan: ditolakKunci
        ? 'Pengiriman email ditolak — periksa API key dan domain pengirim'
        : 'Pengiriman email gagal — coba lagi',
      respons: ringkas,
    };
  } catch (e) {
    return {
      ok: false, dilewati: false,
      alasan: 'Pengiriman email gagal — coba lagi',
      respons: bersihkanRahasia(e && e.message || e, apiKey).slice(0, 500),
    };
  } finally {
    clearTimeout(timer);
  }
}

// v2.31 — Template notifikasi Kritik & Saran HANYA ke pengirim
// saat status/tanggapan berubah (Admin tidak dinotifikasi
// masukan baru). Tanggapan disertakan; lampiran tidak ikut email.
function renderEmailKritikTanggapan(data) {
  const d = data || {};
  const subjek = `Masukan Anda: ${d.statusLabel || 'Diperbarui'}`;
  const teks = [
    `Yth. ${d.namaPengirim || 'Bapak/Ibu'},`,
    '',
    `Masukan Kritik & Saran Anda (${d.kategori || 'Umum'} — ${d.menuTerkait || 'Umum'}) kini berstatus: ${d.statusLabel || 'Diperbarui'}.`,
    '',
    d.tanggapan ? `Tanggapan pengelola:\n${d.tanggapan}\n` : '',
    'Rinciannya dapat dilihat di Monalisa — menu Kritik & Saran, bagian Masukan Saya.',
    '',
    'Terima kasih atas masukannya.',
    '',
    '— Monalisa (pesan otomatis, mohon tidak membalas email ini)',
  ].filter(x => x !== '').join('\n');
  const html = '<div style="font-family:Arial,Helvetica,sans-serif;color:#0B1F3A;max-width:560px">'
    + `<p>Yth. ${escHtml(d.namaPengirim || 'Bapak/Ibu')},</p>`
    + `<p>Masukan Kritik &amp; Saran Anda (${escHtml(d.kategori || 'Umum')} — ${escHtml(d.menuTerkait || 'Umum')}) kini berstatus: <b>${escHtml(d.statusLabel || 'Diperbarui')}</b>.</p>`
    + (d.tanggapan ? `<p>Tanggapan pengelola:<br>${escHtml(d.tanggapan).replace(/\n/g, '<br>')}</p>` : '')
    + '<p>Rinciannya dapat dilihat di Monalisa — menu Kritik &amp; Saran, bagian Masukan Saya.</p>'
    + '<p>Terima kasih atas masukannya.</p>'
    + '<p style="color:#5b6b82">— Monalisa (pesan otomatis, mohon tidak membalas email ini)</p></div>';
  return { subjek, teks, html };
}

module.exports = {
  normalisasiEmail, emailValid, samarkanApiKey, bersihkanRahasia,
  renderEmailPenunjukan, renderEmailUji, kirimEmailResend,
  renderEmailKritikTanggapan,
};
