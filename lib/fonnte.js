// v1.30 — Pengingat WhatsApp via Fonnte + template pesan Litmas.
// Modul terpisah dari server.js supaya template & normalisasi nomor bisa
// diuji tanpa menjalankan server (tools/test-v130.mjs).
// Aturan keras:
//  - Token HANYA dari env FONNTE_TOKEN (di .env server, tidak di git/chat/log).
//  - Tanpa token / nomor tidak valid: TIDAK ada panggilan keluar sama sekali.
//  - Tautan localhost TIDAK PERNAH dikirim ke WhatsApp (sprint dibuka di
//    Monalisa — menu Tugas Saya — atau lewat tautan manual yang diisi
//    Registrasi, mis. Google Docs).
//  - Tanggal 2/3 masa pidana TIDAK dihitung otomatis di sini; hanya
//    ditampilkan bila diisi manual (litmas.tgl_duapertiga).

// Normalisasi nomor HP Indonesia ke bentuk 62xxxxxxxxxx.
// Mengembalikan string ternormalisasi, atau null bila tidak valid
// (kosong, telepon kantor 021…, terlalu pendek/panjang, bukan awalan 62).
function normalisasiNoTelp(input) {
  if (input === null || input === undefined) return null;
  let s = String(input).trim();
  if (!s) return null;
  s = s.replace(/[\s.\-()]/g, '');
  if (s.startsWith('+')) s = s.slice(1);
  if (!/^\d+$/.test(s)) return null;
  if (s.startsWith('0')) s = '62' + s.slice(1);
  // Harus diawali 62, total 10–15 digit, dan digit setelah 62 adalah 8
  // (nomor seluler Indonesia) — telepon kantor (021… -> 6221…) ditolak.
  if (!/^628\d{7,12}$/.test(s)) return null;
  if (s.length < 10 || s.length > 15) return null;
  return s;
}

// Label jenis Litmas bersih untuk pesan: hapus sufiks " (KODE)" di akhir,
// mis. "Pembebasan Bersyarat (PB)" -> "Pembebasan Bersyarat".
function labelJenisBersih(label) {
  if (!label) return null;
  const s = String(label).trim().replace(/\s*\([^)]*\)\s*$/, '').trim();
  return s || null;
}

const BULAN_ID = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
// 'YYYY-MM-DD' -> '8 Desember 2026'. Nilai bukan tanggal ISO dikembalikan apa adanya.
function fmtTglID(iso) {
  if (!iso) return null;
  const m = String(iso).slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return String(iso);
  const bln = BULAN_ID[Number(m[2]) - 1];
  if (!bln) return String(iso);
  return `${Number(m[3])} ${bln} ${m[1]}`;
}

function baris(emoji, label, nilai) {
  if (nilai === null || nilai === undefined || String(nilai).trim() === '') return null;
  return `${emoji} ${label} : ${String(nilai).trim()}`;
}

// Template penunjukan PK — PERSIS Lampiran A rancangan-fonnte-sprint.md
// (template Fayhsa 12 Des 2026), baris kosong dihilangkan.
// data: { namaPk, noRegister, namaWbp, jenisLabel, jenisKelamin ('L'/'P'
// atau teks), agama, penjamin: {nama, alamat, no_telp, pekerjaan,
// hubungan} | null, asalSurat, perkara, pidana, tglDuapertiga,
// sprintUrl, alihTugas: boolean }
function renderPesanPenunjukan(data) {
  const d = data || {};
  const jk = d.jenisKelamin === 'L' ? 'Laki-laki' : d.jenisKelamin === 'P' ? 'Perempuan' : d.jenisKelamin;
  const p = d.penjamin || null;
  const rincian = [
    baris('🔢', 'Nomor Register', d.noRegister || '—'),
    baris('👤', 'Nama WBP', d.namaWbp),
    baris('📄', 'Jenis Permintaan Litmas', labelJenisBersih(d.jenisLabel)),
    baris('🚻', 'Jenis Kelamin', jk),
    baris('🛐', 'Agama', d.agama),
    p ? baris('👨‍👧', 'Nama Penjamin', p.nama) : null,
    p ? baris('🏠', 'Alamat Penjamin', p.alamat) : null,
    p ? baris('📞', 'Nomor Telp. Penjamin', p.no_telp) : null,
    p ? baris('💼', 'Pekerjaan Penjamin', p.pekerjaan) : null,
    p ? baris('👨‍👧', 'Hubungan Penjamin', p.hubungan) : null,
    baris('📜', 'Asal Surat', d.asalSurat),
    baris('⚖️', 'Perkara', d.perkara),
    baris('🔒', 'Pidana', d.pidana),
    baris('📅', 'Tanggal 2/3 masa Pidana WBP', d.tglDuapertiga ? fmtTglID(d.tglDuapertiga) : null),
  ].filter(Boolean);
  const sprintUrl = d.sprintUrl && /^https?:\/\//i.test(String(d.sprintUrl).trim())
    && !/localhost|127\.0\.0\.1/i.test(String(d.sprintUrl))
    ? String(d.sprintUrl).trim() : null;
  const blokSprint = sprintUrl
    ? `Anda dapat melihat draft surat perintah melalui link berikut:\n${sprintUrl}`
    : 'Sprint (Surat Perintah) dapat dilihat di Monalisa — menu Tugas Saya.';
  const catatanAlih = d.alihTugas ? '\nCatatan: ini adalah pengalihan tugas dari PK sebelumnya.' : '';
  return [
    '*_LITMAS REMINDER_*',
    '',
    '*_Ini adalah pesan otomatis, mohon untuk tidak membalas._*',
    '',
    `Yth. ${d.namaPk || ''},`,
    `Kami ingin memberitahukan bahwa  ada permintaan Penelitian Kemasyarakatan baru untuk anda. Berikut adalah rincian lengkapnya:${catatanAlih}`,
    '',
    rincian.join('\n'),
    '',
    blokSprint,
    '',
    'Surat permintaan resmi dapat dilihat melalui link berikut:',
    'https://srikandi.arsip.go.id/',
    '',
    'Terima kasih atas perhatian anda. Kami mengucapkan selamat menjalankan tugas :)',
    '',
    '*_Supported by Monalisa_*',
  ].join('\n');
}

// Template pengingat deadline (H-3 / H-1 hari kerja, dan sekali lewat
// deadline). Teks dikunci di tools/test-v130.mjs.
// data: { namaPk, noRegister, namaWbp, jenisLabel, deadline (ISO),
// sisaHariKerja (positif = masih ada waktu, negatif = sudah lewat) }
function renderPesanDeadline(data) {
  const d = data || {};
  const sisa = Number(d.sisaHariKerja);
  const lewat = Number.isFinite(sisa) && sisa < 0;
  const sisaTeks = !Number.isFinite(sisa) ? null
    : sisa > 0 ? `${sisa} hari kerja lagi`
    : sisa === 0 ? 'hari ini'
    : `sudah lewat ${-sisa} hari kerja`;
  const rincian = [
    baris('🔢', 'Nomor Register', d.noRegister || '—'),
    baris('👤', 'Nama WBP', d.namaWbp),
    baris('📄', 'Jenis Permintaan Litmas', labelJenisBersih(d.jenisLabel)),
    baris('📅', 'Deadline', d.deadline ? fmtTglID(d.deadline) : null),
    baris('⏳', 'Sisa waktu', sisaTeks),
  ].filter(Boolean);
  return [
    '*_LITMAS REMINDER_*',
    '',
    '*_Ini adalah pesan otomatis, mohon untuk tidak membalas._*',
    '',
    `Yth. ${d.namaPk || ''},`,
    lewat
      ? 'Kami ingin mengingatkan bahwa Litmas berikut telah melewati batas waktu penyelesaian:'
      : 'Kami ingin mengingatkan bahwa Litmas berikut mendekati batas waktu penyelesaian:',
    '',
    rincian.join('\n'),
    '',
    'Mohon segera diselesaikan dan dilaporkan. Terima kasih atas perhatian anda. Kami mengucapkan selamat menjalankan tugas :)',
    '',
    '*_Supported by Monalisa_*',
  ].join('\n');
}

// Kirim satu pesan lewat Fonnte (POST server-side, fetch bawaan Node 22).
// Mengembalikan { ok, fonnteId, alasan, respons } — TIDAK pernah melempar,
// TIDAK pernah menyertakan token di hasil/log.
// opts: { target, message, token, fetchImpl } — fetchImpl hanya untuk uji.
async function kirimFonnte(opts) {
  const { target, message } = opts || {};
  const token = (opts && opts.token !== undefined ? opts.token : process.env.FONNTE_TOKEN) || '';
  if (!String(token).trim()) return { ok: false, dilewati: true, alasan: 'Pengingat WhatsApp belum aktif', respons: null };
  const tujuan = normalisasiNoTelp(target);
  if (!tujuan) return { ok: false, dilewati: true, alasan: 'Nomor HP PK belum diisi atau tidak valid', respons: null };
  // Mock HANYA untuk pengujian otomatis (NODE_ENV=test): tidak ada
  // panggilan keluar, hasil ditentukan FONNTE_MOCK_MODE=sukses|gagal.
  if (process.env.NODE_ENV === 'test' && process.env.FONNTE_MOCK_MODE) {
    if (process.env.FONNTE_MOCK_MODE === 'gagal') {
      return { ok: false, dilewati: false, alasan: 'Pengiriman gagal — coba kirim ulang', respons: 'mock: Fonnte menolak (uji)' };
    }
    return { ok: true, dilewati: false, fonnteId: 'mock-' + Date.now(), alasan: null, respons: 'mock: terkirim (uji)' };
  }
  const doFetch = (opts && opts.fetchImpl) || globalThis.fetch;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const resp = await doFetch('https://api.fonnte.com/send', {
      method: 'POST',
      headers: { Authorization: String(token).trim() },
      body: new URLSearchParams({ target: tujuan, message: String(message || ''), countryCode: '62' }),
      signal: ctrl.signal,
    });
    let body = null;
    try { body = await resp.json(); } catch (e) { body = null; }
    const ringkas = body ? JSON.stringify(body).slice(0, 500) : `HTTP ${resp.status}`;
    if (resp.ok && body && body.status) {
      return { ok: true, dilewati: false, fonnteId: body.id ? String(body.id) : null, alasan: null, respons: ringkas };
    }
    return { ok: false, dilewati: false, alasan: 'Pengiriman gagal — coba kirim ulang', respons: ringkas };
  } catch (e) {
    return { ok: false, dilewati: false, alasan: 'Pengiriman gagal — coba kirim ulang', respons: String(e && e.message || e).slice(0, 500) };
  } finally {
    clearTimeout(timer);
  }
}

function fonnteAktif() {
  return !!(process.env.FONNTE_TOKEN && String(process.env.FONNTE_TOKEN).trim());
}

module.exports = { normalisasiNoTelp, labelJenisBersih, fmtTglID, renderPesanPenunjukan, renderPesanDeadline, kirimFonnte, fonnteAktif };
