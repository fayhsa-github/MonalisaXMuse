// v1.30 — Pengingat WhatsApp via Fonnte + template pesan Litmas.
// v1.32 — Ruang Admin Fonnte: token bisa diisi Admin TU di aplikasi
// (tersimpan server-side di tabel pengaturan DB, lihat server.js) dan
// MENGALAHKAN env FONNTE_TOKEN; env tetap jadi cadangan. Modul ini hanya
// menerima token sebagai parameter dari server — tidak membaca DB.
// Modul terpisah dari server.js supaya template & normalisasi nomor bisa
// diuji tanpa menjalankan server (tools/test-v130.mjs, test-v132.mjs).
// Aturan keras:
//  - Token tidak pernah di git/chat/log/browser (browser hanya melihat
//    bentuk tersamar, lihat samarkanToken).
//  - Tanpa token / nomor tidak valid: TIDAK ada panggilan keluar sama sekali.
//  - Tautan localhost TIDAK PERNAH dikirim ke WhatsApp (sprint dibuka di
//    Monalisa — menu Tugas Saya — atau lewat tautan manual yang diisi
//    Registrasi, mis. Google Docs).
//  - Tanggal 2/3 masa pidana TIDAK dihitung otomatis di sini; hanya
//    ditampilkan bila diisi manual (litmas.tgl_duapertiga).

// Normalisasi nomor HP Indonesia ke bentuk kanonis 62xxxxxxxxxx
// (digit saja, awalan 62, digit berikutnya 8, total 10-15 digit).
// v2.25 — paste dari WhatsApp dll langsung sesuai format:
// +62 812-3456-7890, 62812..., 0812 3456 7890, 0812-3456-7890,
// (+62) 812..., +62 (812)..., wa.me/62812... termasuk
// https://wa.me/... dengan query, spasi/titik/strip/kurung,
// awalan 62 tanpa +, dan 0 di depan. Mengembalikan string
// ternormalisasi, atau null bila tidak valid (kosong, telepon
// kantor 021…, terlalu pendek/panjang, bukan awalan 62/08) —
// nomor tidak valid tidak pernah dikarang jadi nomor lain.
function normalisasiNoTelp(input) {
  if (input === null || input === undefined) return null;
  let s = String(input).trim();
  if (!s) return null;
  // v2.25 — tautan wa.me utuh: ambil segmen nomornya saja,
  // query/fragment/sisa jalur dibuang (bukan ditebak dari teks).
  const waMe = s.match(/^(?:https?:\/\/)?(?:www\.)?wa\.me\/(.+)$/i);
  if (waMe) {
    s = waMe[1].split(/[?&#/]/)[0].trim();
    try { s = decodeURIComponent(s); } catch (e) { /* biarkan apa adanya */ }
  }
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
const LINK_MONALISA_V413 = 'https://monalisa.elbar.my.id/';
function renderPesanPenunjukan(data) {
  const d = data || {};
  const jk = d.jenisKelamin === 'L' ? 'Laki-laki' : d.jenisKelamin === 'P' ? 'Perempuan' : d.jenisKelamin;
  const p = d.penjamin || null;
  const rincian = [
    baris('🔢', 'Nomor Register', d.noRegister || '—'),
    baris('👤', 'Nama WBP', d.namaWbp),
    // v1.36 — nomor register resmi klien, hanya bila ada.
    baris('🗂️', 'No. Register Klien', d.noRegisterKlien),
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
  // v4.13 — Surat Perintah dibuat di sistem Monalisa; notifikasi
  // tidak melampirkan draft/PDF dan tidak menautkan draft Google.
  // Link Monalisa untuk login + arahan membuat Surat Perintah
  // dengan nomor otomatis dari Buku Surat Perintah.
  const blokSprint = [
    'Silakan login ke Monalisa melalui link berikut:',
    LINK_MONALISA_V413,
    'Lalu buat Surat Perintah dari menu Tugas Saya — Perencanaan & Surat Perintah. Nomornya otomatis dari Buku Surat Perintah.',
  ].join('\n');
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
    baris('🗂️', 'No. Register Klien', d.noRegisterKlien),
    baris('📄', 'Jenis Permintaan Litmas', labelJenisBersih(d.jenisLabel)),
    baris('📅', 'Tenggat', d.deadline ? fmtTglID(d.deadline) : null),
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

// v2.24 — pengingat wajib lapor ke klien / penjamin (permintaan
// Fayhsa 20 Des 2026). Dua redaksi berbeda penerima: ke klien
// menyapa kliennya sendiri; ke penjamin menyapa penjamin, menyebut
// klien yang dijamin, dan meminta mengingatkan/mendampingi.
// data: { penerima: 'klien'|'penjamin', namaKlien, namaPenjamin,
// hubunganPenjamin, tanggalWajibLapor (ISO), tanggalAsli (ISO,
// bila digeser hari libur), namaBapas, alamatBapas, namaPk, lewat }
function renderPesanWajibLapor(data) {
  const d = data || {};
  const kePenjamin = d.penerima === 'penjamin';
  const tgl = d.tanggalWajibLapor ? fmtTglID(d.tanggalWajibLapor) : null;
  const tempat = [d.namaBapas, d.alamatBapas].filter(Boolean).join(', ');
  const rincian = [
    baris('👤', 'Nama Klien', d.namaKlien),
    baris('📅', 'Tanggal Wajib Lapor', tgl),
    d.tanggalAsli && d.tanggalAsli !== d.tanggalWajibLapor
      ? baris('🗓️', 'Catatan', `tanggal ${fmtTglID(d.tanggalAsli)} jatuh hari libur, digeser ke hari kerja berikutnya`)
      : null,
    baris('🏢', 'Tempat', tempat || null),
    baris('🧑‍💼', 'Pembimbing Kemasyarakatan (PK)', d.namaPk),
  ].filter(Boolean);
  const sapaan = kePenjamin
    ? `Yth. Bapak/Ibu ${d.namaPenjamin || 'Penjamin'}${d.hubunganPenjamin ? ` (penjamin ${d.namaKlien || 'klien'})` : ''},`
    : `Yth. ${d.namaKlien || 'Bapak/Ibu'},`;
  const isi = kePenjamin
    ? (d.lewat
      ? `Kami mengingatkan bahwa ${d.namaKlien || 'klien yang Bapak/Ibu jamin'} seharusnya wajib lapor pada tanggal berikut dan sampai saat ini belum tercatat hadir. Mohon Bapak/Ibu berkenan mengingatkan dan mendampingi yang bersangkutan untuk segera wajib lapor ke Bapas.`
      : `Kami mengingatkan jadwal wajib lapor ${d.namaKlien || 'klien yang Bapak/Ibu jamin'} berikut. Mohon Bapak/Ibu berkenan mengingatkan dan mendampingi yang bersangkutan agar hadir tepat waktu.`)
    : (d.lewat
      ? 'Kami mengingatkan bahwa jadwal wajib lapor Anda berikut sudah lewat dan sampai saat ini belum tercatat hadir. Mohon segera datang wajib lapor ke Bapas.'
      : 'Kami mengingatkan jadwal wajib lapor Anda berikut. Mohon hadir tepat waktu dan membawa Kartu Pembimbingan.');
  return [
    '*_PENGINGAT WAJIB LAPOR_*',
    '',
    '*_Ini adalah pesan otomatis, mohon untuk tidak membalas._*',
    '',
    sapaan,
    isi,
    '',
    rincian.join('\n'),
    '',
    kePenjamin
      ? 'Terima kasih atas perhatian dan pendampingan Bapak/Ibu.'
      : 'Terima kasih atas perhatian Anda. Apabila berhalangan, mohon hubungi PK Anda sebelumnya.',
    '',
    '*_Supported by Monalisa_*',
  ].join('\n');
}

// v1.32 — redaksi token dari teks apa pun yang berasal dari layanan
// (respons, pesan error, id, field status) sebelum dikembalikan/
// disimpan. WAJIB dipanggil SEBELUM pemotongan (slice): bila dipotong
// dulu, sisa parsial token di batas potong bisa ikut tersimpan.
function bersihkanToken(teks, token) {
  const t = String(token || '').trim();
  const s = String(teks === null || teks === undefined ? '' : teks);
  if (!t) return s;
  return s.split(t).join('••••');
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
    // v1.39 — tangkapan pesan KHUSUS uji otomatis: bila
    // FONNTE_MOCK_CAPTURE_FILE diisi, tiap percobaan kirim mock
    // ditambah sebagai satu baris JSON {target, message, timestamp,
    // mode} supaya urutan + isi pesan bisa dibuktikan uji (mis. link
    // draft sprint ikut di pesan yang sama). Hanya NODE_ENV=test;
    // perilaku produksi nol berubah dan token tidak ikut ditulis.
    if (process.env.FONNTE_MOCK_CAPTURE_FILE) {
      try {
        require('node:fs').appendFileSync(process.env.FONNTE_MOCK_CAPTURE_FILE,
          JSON.stringify({ target: tujuan, message: String(message || ''), timestamp: Date.now(), mode: process.env.FONNTE_MOCK_MODE }) + '\n');
      } catch (e) { /* tangkapan uji tidak boleh menggagalkan kirim */ }
    }
    if (process.env.FONNTE_MOCK_MODE === 'gagal') {
      return { ok: false, dilewati: false, kode: 'ditolak', alasan: 'Pengiriman gagal — coba kirim ulang', respons: 'mock: Fonnte menolak (uji)' };
    }
    if (process.env.FONNTE_MOCK_MODE === 'gagal-koneksi' || process.env.FONNTE_MOCK_MODE === 'terputus') {
      return { ok: false, dilewati: false, kode: 'koneksi', alasan: 'Pengiriman gagal — koneksi Fonnte terputus', respons: 'mock: koneksi Fonnte terputus (uji)' };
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
    // v1.32 — respons ringkas yang disimpan ke log TIDAK BOLEH memuat
    // token, sekalipun layanan menggemakannya kembali. Redaksi DULU,
    // potong 500 char SESUDAHNYA (sisa parsial di batas potong aman).
    const ringkas = bersihkanToken(body ? JSON.stringify(body) : `HTTP ${resp.status}`, token).slice(0, 500);
    if (resp.ok && body && body.status) {
      return { ok: true, dilewati: false, fonnteId: body.id ? bersihkanToken(body.id, token).slice(0, 120) : null, alasan: null, respons: ringkas };
    }
    const sebab = body && body.reason ? String(body.reason).toLowerCase() : '';
    const koneksi = sebab.includes('disconnect') || sebab.includes('not connected') || sebab.includes('connection');
    return { ok: false, dilewati: false, kode: koneksi ? 'koneksi' : 'ditolak',
      alasan: koneksi ? 'Pengiriman gagal — koneksi Fonnte terputus' : 'Pengiriman gagal — coba kirim ulang', respons: ringkas };
  } catch (e) {
    return { ok: false, dilewati: false, kode: 'koneksi', alasan: 'Pengiriman gagal — Fonnte tidak terjangkau', respons: bersihkanToken(e && e.message || e, token).slice(0, 500) };
  } finally {
    clearTimeout(timer);
  }
}

function fonnteAktif(token) {
  const t = token !== undefined ? token : process.env.FONNTE_TOKEN;
  return !!(t && String(t).trim());
}

// v1.32 — bentuk token yang aman ditampilkan: '••••' + maks 4 karakter
// terakhir. Token pendek (<= 8 karakter) tidak ditampilkan ujungnya sama
// sekali supaya tidak mendekati nilai utuh. Kosong -> null.
function samarkanToken(token) {
  const t = String(token || '').trim();
  if (!t) return null;
  if (t.length <= 8) return '••••';
  return '••••' + t.slice(-4);
}

// v1.32 — status perangkat Fonnte. Endpoint TERVERIFIKASI dari
// dokumentasi resmi Fonnte (docs.fonnte.com, halaman API device profile,
// diakses 12 Des 2026): POST https://api.fonnte.com/device dengan header
// Authorization: <token perangkat>, tanpa body. Respons sukses:
// { device, device_status: 'connect'|'disconnect', expired, messages,
//   name, package, quota, status: true }; token salah:
// { reason: 'token invalid', status: false }.
// Endpoint get-devices SENGAJA tidak dipakai: itu token AKUN (bukan token
// perangkat) dan responsnya memuat token perangkat tiap device.
// Hasil di sini HANYA field daftar-putih di bawah — respons mentah tidak
// pernah diteruskan ke browser/log. Tanpa token: tidak ada panggilan
// keluar. Mock hanya NODE_ENV=test (FONNTE_MOCK_MODE=sukses|gagal).
async function statusPerangkat(opts) {
  const token = (opts && opts.token !== undefined ? opts.token : process.env.FONNTE_TOKEN) || '';
  if (!String(token).trim()) {
    return { ok: false, belumAktif: true, terhubung: false, pesan: 'Pengingat WhatsApp belum aktif — token belum diisi.' };
  }
  if (process.env.NODE_ENV === 'test' && process.env.FONNTE_MOCK_MODE) {
    if (process.env.FONNTE_MOCK_MODE === 'gagal') {
      return { ok: false, belumAktif: false, terhubung: false, pesan: 'Status perangkat tidak bisa dibaca saat ini — coba lagi sebentar lagi.' };
    }
    if (process.env.FONNTE_MOCK_MODE === 'terputus') {
      return { ok: true, belumAktif: false, terhubung: false, perangkat: '6281234567890',
        namaPerangkat: 'Perangkat Uji', paket: 'Reguler', kuota: 78,
        totalPesan: 1234, kedaluwarsa: '18 November 2029', pesan: null };
    }
    return {
      ok: true, belumAktif: false, terhubung: true, perangkat: '6281234567890',
      namaPerangkat: 'Perangkat Uji', paket: 'Reguler', kuota: 78,
      totalPesan: 1234, kedaluwarsa: '18 November 2029', pesan: null,
    };
  }
  const doFetch = (opts && opts.fetchImpl) || globalThis.fetch;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const resp = await doFetch('https://api.fonnte.com/device', {
      method: 'POST',
      headers: { Authorization: String(token).trim() },
      signal: ctrl.signal,
    });
    let body = null;
    try { body = await resp.json(); } catch (e) { body = null; }
    if (resp.ok && body && body.status) {
      // Field daftar-putih pun disaring dari token (redaksi dulu, baru
      // potong) — nilai normal tidak berubah, echo token jadi ••••.
      const teks = (v) => (v === null || v === undefined || String(v).trim() === '' ? null : bersihkanToken(String(v).trim(), token).slice(0, 120));
      const angka = (v) => { const n = Number(v); return Number.isFinite(n) ? n : null; };
      return {
        ok: true, belumAktif: false,
        terhubung: String(body.device_status || '').toLowerCase() === 'connect',
        perangkat: teks(body.device),
        namaPerangkat: teks(body.name),
        paket: teks(body.package),
        kuota: angka(body.quota),
        totalPesan: angka(body.messages),
        kedaluwarsa: teks(body.expired),
        pesan: null,
      };
    }
    // Alasan mentah layanan tidak diteruskan; hanya dibedakan token
    // tidak dikenali vs gangguan lain, dengan kalimat ramah.
    const alasanMentah = body && body.reason ? String(body.reason).toLowerCase() : '';
    const tokenDitolak = alasanMentah.includes('token') || alasanMentah.includes('device not found');
    return {
      ok: false, belumAktif: false, terhubung: false,
      pesan: tokenDitolak
        ? 'Token tidak dikenali — periksa kembali token perangkat yang diisi.'
        : 'Status perangkat tidak bisa dibaca saat ini — coba lagi sebentar lagi.',
    };
  } catch (e) {
    return { ok: false, belumAktif: false, terhubung: false, pesan: 'Status perangkat tidak bisa dibaca saat ini — coba lagi sebentar lagi.' };
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { LINK_MONALISA_V413, bersihkanToken, normalisasiNoTelp, labelJenisBersih, fmtTglID, renderPesanPenunjukan, renderPesanDeadline, renderPesanTenggat: renderPesanDeadline, renderPesanWajibLapor, kirimFonnte, fonnteAktif, samarkanToken, statusPerangkat };
