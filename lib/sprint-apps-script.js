// v1.37 — Integrasi sprint Google Docs lewat backend Apps Script.
// Monalisa (lokal) yang memulai permintaan POST ke Web App Apps Script
// milik Fayhsa; backend menyalin template ber-placeholder, mengisi data,
// membagikan dokumen ke email Google PK, lalu
// mengembalikan URL + DOCX (base64) di jawaban permintaan yang sama.
// DOCX tidak dikirim balik lewat callback karena Monalisa lokal tidak
// bisa dijangkau cloud Google (endpoint callback tetap disediakan di
// server.js untuk kelengkapan bila Monalisa kelak terjangkau).
// Aturan keras:
//  - Token rahasia tidak pernah masuk hasil/log/browser (browser hanya
//    melihat bentuk tersamar, lihat samarkanToken di lib/fonnte.js).
//  - Tanpa URL/token: TIDAK ada panggilan keluar sama sekali.
//  - Data yang dikirim hanya field sprint (17 placeholder) + email PK +
//    nomor HP PK + request_id; tidak ada data klien lain.
//  - Kegagalan apa pun menjadi { ok:false, alasan } berkalimat ramah;
//    modul ini tidak pernah melempar error ke pemanggil.
// Modul terpisah supaya bisa diuji tanpa server (tools/test-v137.mjs).

const { samarkanToken } = require('./fonnte');
// v1.85 — urutan kosong sprint satu sumber (tanpa tahun).
const { NOMOR_URUT_SPRINT_KOSONG } = require('./config-instansi');

const PLACEHOLDER_SPRINT = [
  'nomor_urut', 'asal_surat', 'no_surat_pemohon', 'tgl_surat_pemohon',
  'jenis_litmas_label', 'nama_klien', 'nama_pk', 'nip_pk', 'pangkat_pk',
  'jabatan_pk', 'nama_penjamin', 'alamat_penjamin',
  'kelurahan_penjamin', 'kecamatan_penjamin',
  'tgl_mulai_pelaksanaan', 'tgl_sprint', 'ttd_kepala',
];

// Email Google PK: bentuk email sederhana, maks 254 karakter, tanpa spasi.
// Kosong -> null (belum diisi, bukan error); tidak valid -> false.
function normalisasiEmailGoogle(input) {
  if (input === null || input === undefined) return null;
  const s = String(input).trim().toLowerCase();
  if (!s) return null;
  if (s.length > 254 || /\s/.test(s)) return false;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)) return false;
  return s;
}
function emailGoogleValid(input) {
  const n = normalisasiEmailGoogle(input);
  return typeof n === 'string' && n.length > 0;
}

// URL Web App yang diterima: https (alamat hasil deploy), atau http ke
// komputer sendiri (localhost/127.0.0.1) untuk pengujian lokal. Selain
// itu ditolak supaya token + data sprint tidak terkirim ke alamat
// sembarangan tanpa enkripsi.
function urlAppsScriptValid(input) {
  if (typeof input !== 'string') return false;
  const s = input.trim();
  if (!s || s.length > 500 || /\s/.test(s)) return false;
  let u;
  try { u = new URL(s); } catch (e) { return false; }
  if (u.username || u.password) return false;
  if (u.protocol === 'https:') return true;
  if (u.protocol === 'http:' && ['localhost', '127.0.0.1', '::1'].includes(u.hostname)) return true;
  return false;
}

// Deteksi + redaksi token sadar-decode berlapis. Token yang digemakan
// layanan bisa muncul utuh, ter-encode URL satu kali (mis. tanda '#'
// menjadi %23), atau ter-encode berulang (double-encoded: %2523) —
// semuanya tetap bisa dipulihkan siapa pun yang membaca teksnya,
// jadi semuanya harus tertangkap. Caranya: dekode persen lapis demi
// lapis sampai stabil sambil memetakan tiap karakter hasil dekode ke
// rentang asalnya di teks awal, sehingga redaksi hanya mengganti
// rentang token itu sendiri dan tanda '%' sah lain (mis. nama file
// "Sprint 50%25 Uji.docx") tidak ikut rusak. '%' yang rusak (bukan
// %XX sah / bukan UTF-8 sah) dibiarkan apa adanya, tidak melempar
// error. Batas lapis + batas panjang teks adalah penjaga supaya teks
// patologis tidak dipindai tanpa akhir: melewati batas dianggap
// mengandung token (URL ditolak, teks diredaksi utuh) — teks hasil
// layanan yang wajar (URL, nama file, alasan) jauh di bawah batas.
const BATAS_LAPIS_DEKODE = 100;
const BATAS_TEKS_PINDAI = 10000;

// Dekode persen SATU lapis. Mengembalikan { teks, peta } dengan
// peta[i] = { awal, akhir } rentang di teks masukan yang membentuk
// satuan UTF-16 ke-i hasil dekode.
function dekodePersenSekali(teks) {
  let hasil = '';
  const peta = [];
  const dorong = (str, awal, akhir) => {
    hasil += str;
    for (let i = 0; i < str.length; i++) peta.push({ awal, akhir });
  };
  const heksa = (i) => /^[0-9a-fA-F]{2}$/.test(teks.slice(i + 1, i + 3));
  let i = 0;
  while (i < teks.length) {
    if (teks[i] !== '%' || !heksa(i)) {
      dorong(teks[i], i, i + 1);
      i++;
      continue;
    }
    // Rangkaian %XX berurutan didekode sebagai byte UTF-8, karakter
    // demi karakter supaya rentang tiap karakter tetap persis.
    const byte = [];
    let j = i;
    while (teks[j] === '%' && heksa(j)) {
      byte.push(parseInt(teks.slice(j + 1, j + 3), 16));
      j += 3;
    }
    let b = 0;
    while (b < byte.length) {
      const b0 = byte[b];
      let perlu = 0, kode = 0;
      if (b0 < 0x80) { perlu = 1; kode = b0; }
      else if (b0 >= 0xc2 && b0 <= 0xdf) { perlu = 2; kode = b0 & 0x1f; }
      else if (b0 >= 0xe0 && b0 <= 0xef) { perlu = 3; kode = b0 & 0x0f; }
      else if (b0 >= 0xf0 && b0 <= 0xf4) { perlu = 4; kode = b0 & 0x07; }
      let sah = perlu > 0 && b + perlu <= byte.length;
      if (sah) {
        for (let k = 1; k < perlu; k++) {
          const bk = byte[b + k];
          if ((bk & 0xc0) !== 0x80) { sah = false; break; }
          kode = (kode << 6) | (bk & 0x3f);
        }
      }
      // Tolak bentuk overlong, surrogate, dan di luar Unicode.
      if (sah && ((perlu === 3 && kode < 0x800) || (perlu === 4 && kode < 0x10000)
        || kode > 0x10ffff || (kode >= 0xd800 && kode <= 0xdfff))) sah = false;
      if (!sah) {
        // Byte tidak sah: %XX-nya dibiarkan literal apa adanya.
        const awal = i + b * 3;
        for (let k = 0; k < 3; k++) dorong(teks[awal + k], awal + k, awal + k + 1);
        b++;
        continue;
      }
      dorong(String.fromCodePoint(kode), i + b * 3, i + (b + perlu) * 3);
      b += perlu;
    }
    i = j;
  }
  return { teks: hasil, peta };
}

// Rentang token di teks awal, dalam bentuk utuh maupun ter-encode
// berapa lapis pun (termasuk campuran: sebagian karakter utuh,
// sebagian ter-encode, kedalaman berbeda per karakter). Null bila
// tidak ada; { belumStabil:true } bila batas pindai terlampaui
// sebelum dekode stabil (perlakukan sebagai mengandung token).
function cariSpanToken(teks, token) {
  if (teks.length > BATAS_TEKS_PINDAI) {
    return (teks.includes(token) || teks.includes('%')) ? { belumStabil: true } : null;
  }
  let cur = teks;
  let peta = Array.from({ length: cur.length }, (_, i) => ({ awal: i, akhir: i + 1 }));
  for (let lapis = 0; lapis <= BATAS_LAPIS_DEKODE; lapis++) {
    const idx = cur.indexOf(token);
    if (idx >= 0) {
      return { awal: peta[idx].awal, akhir: peta[idx + token.length - 1].akhir };
    }
    if (!cur.includes('%')) return null;
    if (lapis === BATAS_LAPIS_DEKODE) return { belumStabil: true };
    const berikut = dekodePersenSekali(cur);
    if (berikut.teks === cur) return null;
    peta = berikut.peta.map(m => ({ awal: peta[m.awal].awal, akhir: peta[m.akhir - 1].akhir }));
    cur = berikut.teks;
  }
  return { belumStabil: true };
}

// Redaksi token dari teks apa pun yang berasal dari layanan sebelum
// disimpan/ditampilkan (pola v1.32: redaksi DULU, potong SESUDAHNYA).
// Bentuk ter-encode berlapis ikut diredaksi; '%' sah lain utuh.
function bersihkanToken(teks, token) {
  const t = String(token || '').trim();
  let s = String(teks === null || teks === undefined ? '' : teks);
  if (!t || !s) return s;
  for (let n = 0; n < 100; n++) {
    const span = cariSpanToken(s, t);
    if (!span) return s;
    if (span.belumStabil) return '••••';
    s = s.slice(0, span.awal) + '••••' + s.slice(span.akhir);
  }
  // Masih ada sesudah 100 redaksi (atau redaksi membentuk token
  // baru): buang utuh daripada menyisakan celah.
  return mengandungToken(s, t) ? '••••' : s;
}

// Token di dalam teks hasil layanan — utuh maupun ter-encode URL
// berapa lapis pun (mis. %74oken-... atau double-encoded %2523),
// yang tetap bisa dipulihkan siapa pun yang membacanya. Dipakai
// menolak URL hasil yang mengandung token: tautan seperti itu
// tidak pernah disimpan/ditampilkan.
function mengandungToken(teks, token) {
  const t = String(token || '').trim();
  const s = String(teks === null || teks === undefined ? '' : teks);
  if (!t || !s) return false;
  return cariSpanToken(s, t) !== null;
}

// Status WhatsApp dari backend hanya nilai yang dikenal (kontrak
// Code.gs); nilai lain — termasuk yang menggemakan token — dibuang,
// tidak disimpan ke log.
const WA_STATUS_SAH = ['terkirim', 'dilewati', 'dilewati-duplikat', 'gagal'];
function waStatusSah(input) {
  const s = String(input === null || input === undefined ? '' : input).trim().toLowerCase();
  return WA_STATUS_SAH.includes(s) ? s : null;
}

// DOCX yang sah diawali tanda zip PK\x03\x04. Batas ukuran 15 MB supaya
// jawaban raksasa tidak memenuhi disk; sprint normal jauh di bawah itu.
const DOCX_MAKS_BYTE = 15 * 1024 * 1024;
function dekodeDocxBase64(b64) {
  if (typeof b64 !== 'string' || !b64) return null;
  const bersih = b64.replace(/\s+/g, '');
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(bersih)) return null;
  if (bersih.length > Math.ceil(DOCX_MAKS_BYTE / 3) * 4 + 4) return null;
  let buf;
  try { buf = Buffer.from(bersih, 'base64'); } catch (e) { return null; }
  if (!buf.length || buf.length > DOCX_MAKS_BYTE) return null;
  if (buf.length < 4 || buf[0] !== 0x50 || buf[1] !== 0x4b || buf[2] !== 0x03 || buf[3] !== 0x04) return null;
  return buf;
}

// Nama file DOCX yang aman disimpan/ditampilkan: tanpa path, berakhiran
// .docx, maks 180 karakter.
function namaFileDocxAman(nama, cadangan) {
  let s = String(nama || '').split(/[\\/]/).pop().trim()
    .replace(/[<>:"|?*\x00-\x1f]/g, '_').slice(0, 180);
  if (!s) s = String(cadangan || 'Sprint Litmas.docx');
  if (!/\.docx$/i.test(s)) s += '.docx';
  return s;
}

// Kirim satu permintaan generate sprint ke backend Apps Script.
// opts: { url, token, requestId, emailPk, noHpPk, data, fetchImpl,
//         timeoutMs } — fetchImpl/timeoutMs hanya untuk uji.
// Hasil sukses: { ok:true, url, docx:Buffer|null, docxNama, wa,
//                 duplikat, catatan } (docx null = URL jadi tapi file
//                 Word tidak terbaca; dicatat, tidak menggagalkan).
// Hasil gagal:  { ok:false, dilewati?, alasan } kalimat ramah umum.
async function kirimPermintaanSprint(opts) {
  const o = opts || {};
  const url = typeof o.url === 'string' ? o.url.trim() : '';
  const token = typeof o.token === 'string' ? o.token.trim() : '';
  if (!url || !token) {
    return { ok: false, dilewati: true, alasan: 'Integrasi sprint belum diatur Admin TU' };
  }
  if (!urlAppsScriptValid(url)) {
    return { ok: false, dilewati: false, alasan: 'Alamat layanan sprint tidak valid — periksa pengaturan Admin TU' };
  }
  const email = normalisasiEmailGoogle(o.emailPk);
  if (!email) {
    return { ok: false, dilewati: true, alasan: 'Email Google PK belum diisi di Manajemen User' };
  }
  // Hanya 17 placeholder yang dikirim, apa pun isi data pemanggil.
  const data = {};
  for (const kunci of PLACEHOLDER_SPRINT) {
    const v = o.data ? o.data[kunci] : null;
    data[kunci] = v === null || v === undefined ? '' : String(v).slice(0, 1000);
  }
  if (!data.nomor_urut) data.nomor_urut = NOMOR_URUT_SPRINT_KOSONG;
  const payload = {
    secret: token,
    request_id: String(o.requestId || '').slice(0, 128),
    email_pk: email,
    // v1.53 — WhatsApp hanya dari Monalisa (token Fonnte hanya di
    // Monalisa): nomor HP PK tidak dikirim dan backend secara
    // eksplisit diminta tidak mengirim WhatsApp.
    no_hp_pk: '',
    kirim_wa: false,
    data,
  };
  const doFetch = o.fetchImpl || globalThis.fetch;
  const timeoutMs = Number(o.timeoutMs) > 0 ? Number(o.timeoutMs) : 60000;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const resp = await doFetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      redirect: 'follow',
      signal: ctrl.signal,
    });
    const teks = await resp.text();
    let body = null;
    try { body = JSON.parse(teks); } catch (e) { body = null; }
    if (!resp.ok || !body || body.ok !== true) {
      // Isi jawaban layanan tidak diteruskan (bisa memuat detail
      // internal/token); cukup dibedakan sebab umumnya.
      const ditolak = body && /tidak diizinkan|unauthorized/i.test(String(body.error || ''));
      return {
        ok: false, dilewati: false,
        alasan: ditolak
          ? 'Layanan sprint menolak permintaan — token rahasia tidak cocok'
          : 'Layanan sprint tidak merespons dengan benar — periksa pengaturan, lalu kirim ulang dari log',
      };
    }
    const urlHasil = typeof body.url === 'string' ? body.url.trim() : '';
    // URL hasil yang mengandung token rahasia ditolak utuh (bukan
    // diredaksi lalu disimpan): tautan ber-token tidak boleh sampai
    // ke litmas.sprint_url/log yang terbaca peran lain. Kegagalan ini
    // tercatat GAGAL dan bisa dikirim ulang dari log.
    if (!/^https:\/\//i.test(urlHasil) || /localhost|127\.0\.0\.1/i.test(urlHasil) || urlHasil.length > 1000
      || mengandungToken(urlHasil, token)) {
      return { ok: false, dilewati: false, alasan: 'Layanan sprint tidak mengembalikan tautan dokumen yang sah' };
    }
    const docx = dekodeDocxBase64(body.docx_base64);
    return {
      ok: true,
      url: urlHasil,
      docx,
      docxNama: namaFileDocxAman(bersihkanToken(body.docx_nama || '', token), 'Sprint Litmas.docx'),
      wa: waStatusSah(body.wa),
      duplikat: !!body.duplikat,
      catatan: docx ? null : 'Tautan sprint tersimpan, tetapi file Word-nya tidak terbaca',
    };
  } catch (e) {
    const timeout = e && (e.name === 'AbortError' || /abort/i.test(String(e.message || '')));
    return {
      ok: false, dilewati: false,
      alasan: timeout
        ? 'Layanan sprint tidak merespons tepat waktu — sprint lokal tetap tersedia, kirim ulang dari log'
        : 'Layanan sprint tidak terjangkau — sprint lokal tetap tersedia, kirim ulang dari log',
    };
  } finally {
    clearTimeout(timer);
  }
}

module.exports = {
  PLACEHOLDER_SPRINT,
  normalisasiEmailGoogle,
  emailGoogleValid,
  urlAppsScriptValid,
  bersihkanToken,
  mengandungToken,
  waStatusSah,
  dekodeDocxBase64,
  namaFileDocxAman,
  kirimPermintaanSprint,
  samarkanToken,
};
