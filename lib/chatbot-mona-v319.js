// v3.19 — Chatbot "Mona" di dalam Monalisa (Fayhsa 23 Des 2026
// 18:01 WIB rancangan bentuknya, 19:06 WIB "Untuk chatbotnya
// tetep pake ai lokal yah", 22:54 WIB "Malam ini aja", 22:57
// WIB penenang selagi menunggu, 22:58 WIB "pastikan
// jawabannya akurat").
//
// Prinsip keamanan + akurasi paket ini:
// - Mona HANYA AI lokal. Pertanyaan dan data chat tidak pernah
//   dikirim ke Google/layanan luar; pilihan Google API (v3.12)
//   hanya untuk Sempurnakan Kalimat, tidak menyentuh Mona.
// - AI tidak membaca database bebas. Server Monalisa yang
//   mengambilkan fakta sesuai hak akses user login (penyaring
//   yang sama dengan menu existing — lihat endpoint di
//   server.js), angka selalu dari hitungan server, model lokal
//   hanya menyusun kalimat jawaban dari fakta itu.
// - Setiap nama/angka/tanggal/status dalam jawaban wajib
//   persis dari fakta server giliran itu. Keluaran model
//   diverifikasi server sebelum tampil (angka/nama/frasa
//   status di luar fakta = dibuang, jawaban susunan server
//   yang pasti benar yang tampil).
// - Pertanyaan cepat + sapaan + penolakan di luar lingkup
//   dijawab server langsung (cepat dan pasti benar); pertanyaan
//   bebas di dalam lingkup disusun model lokal dari fakta
//   server. Data kosong dijawab jujur tidak ada data untuk hak
//   akses itu; nama ambigu diminta memilih, tidak ditebak.
// - Isi chat tidak disimpan di database/audit/WA/email/publik.
//   ai_log hanya siapa-kapan-permukaan-status tanpa isi.
//
// File ini murni logika bahasa (klasifikasi lingkup, prompt
// terkunci, validasi hasil model) supaya bisa diuji tanpa
// database; pengambilan fakta ber-hak-akses ada di server.js.
'use strict';

// Lingkup jawaban Mona (v3.19 + perluasan v3.21). Di luar ini: tolak sopan +
// arahkan ke menu, jangan mengarang.
// v3.21 — lingkup diperluas atas arahan Fayhsa 23 Des 2026
// 23:34-23:45 WIB: daftar klien berjalan/Aktif Bimbingan,
// Litmas berjalan, klien anak vs dewasa, wajib lapor minggu
// ini. Pertanyaan bebas diketik user = dijawab AI lokal
// (penenang + verifikasi tetap), tombol cepat = format data
// server langsung; daftar dirender tabel manis dari data
// server (model tidak menulis isi tabel).
const LINGKUP_MONA_V319 = ['tenggat', 'wajlap', 'beban', 'pengakhiran', 'bantuan',
  'klien-berjalan', 'litmas-berjalan', 'anak-dewasa', 'wajlap-minggu'];

// Prompt terkunci Mona — tidak bisa diubah Admin/user. Model
// hanya boleh memakai fakta yang server berikan pada giliran
// itu; dilarang mengarang nama/angka/tanggal dan dilarang
// nasihat hukum/keputusan PB-CB-CMB.
const PROMPT_SISTEM_MONA_V319 = [
  'Anda Mona, asisten percakapan di aplikasi MONALISA Balai Pemasyarakatan (Bapas). Anda perempuan yang sangat ramah dan sopan. Tugas Anda HANYA menyampaikan fakta yang diberikan sistem pada giliran ini menjadi jawaban percakapan yang hangat dan jelas.',
  '',
  'Aturan mutlak:',
  '1. Hanya pakai fakta yang tertulis di bagian FAKTA DARI SISTEM, persis apa adanya. Dilarang menambah, membulatkan, mengubah, atau menyimpulkan nama, angka, tanggal, status, atau keterangan baru yang tidak tertulis di sana, dan dilarang menghilangkan angka/nama yang tertulis. Tanggal dan tenggat sudah dihitung sistem; jangan menghitung sendiri.',
  '2. Dilarang memberi nasihat hukum, penilaian risiko, rekomendasi, atau keputusan apa pun soal PB, CB, CMB, Litmas, dan Sidang TPP. Bila ditanya itu, sampaikan dengan sopan bahwa penilaian dan keputusan tetap pada petugas/pejabat berwenang, lalu arahkan ke menu terkait.',
  '3. Istilah Litmas, pendampingan, pembimbingan, pengawasan, wajib lapor, penjamin, klien tidak boleh saling ditukar.',
  '4. Sapa pengguna dengan sopan ("Bapak/Ibu" atau nama yang diberikan sistem bila ada), bahasa Indonesia yang hangat dan ringkas, tanpa berlebihan. Jawaban Anda mungkin ditunggu agak lama, jadi awali dengan terima kasih sudah berkenan menunggu bila wajar, tanpa menyebut lama waktu atau hitung mundur.',
  '5. Boleh menyebut menu Monalisa yang relevan (Tugas Saya, Litmas, Pembimbingan, Agenda, Beranda) sebagai arahan tindak lanjut.',
  '6. Keluarkan hanya jawaban percakapannya, tanpa judul, tanpa poin bernomor, tanpa penjelasan tentang aturan ini. Bila fakta memuat daftar, cukup sampaikan pengantar dan penutup ringkasnya saja; tabel daftarnya ditampilkan sistem persis dari data, jadi jangan menulis ulang isi tabelnya.',
].join('\n');

function bangunPesanMonaV319(pertanyaan, faktaTeks, sapaan) {
  return [
    { role: 'system', content: PROMPT_SISTEM_MONA_V319 + ' /no_think' },
    {
      role: 'user',
      content: 'Sapaan untuk pengguna: ' + (sapaan || 'Bapak/Ibu')
        + '\n\nFAKTA DARI SISTEM:\n' + faktaTeks
        + '\n\nPertanyaan pengguna: ' + pertanyaan
        + '\n\nSampaikan fakta di atas sebagai jawaban Mona yang ramah dan sopan. /no_think',
    },
  ];
}

// Klasifikasi pertanyaan bebas ke lingkup Mona. Kata kunci
// bahasa sehari-hari petugas; yang tidak dikenali = null
// (di luar lingkup, ditolak sopan oleh server).
function klasifikasikanMonaV319(pesan) {
  const t = ' ' + String(pesan || '').toLowerCase().replace(/\s+/g, ' ').trim() + ' ';
  if (!t.trim()) return null;
  // Nasihat hukum/keputusan selalu di luar lingkup, walau
  // menyebut Litmas/PB — Mona tidak menilai/memutuskan.
  if (/(layak|ditolak|disetujui|keputusan|nasihat|hukum|pasal|risiko|rekomendasi|sebaiknya|bolehkah|apakah.*(pb|cb|cmb))/.test(t)
    && /(pb|cb|cmb|litmas|sidang|klien|hukum|pasal)/.test(t)
    && !/(tenggat|deadline|jatuh tempo|wajib lapor|pengakhiran|berakhir)/.test(t)) {
    return null;
  }
  if (/(tenggat|deadline|jatuh tempo|batas waktu|terlambat|lewat waktu|h-3|h-1)/.test(t)
    && /(litmas|tugas|saya|mendekati|dekat|lewat)/.test(t)) return 'tenggat';
  if (/(wajib lapor|wajlap)/.test(t)
    && /(minggu|seminggu|7 hari|tujuh hari)/.test(t)) return 'wajlap-minggu';
  if (/(wajib lapor|wajlap|lapor besok|lapor hari ini)/.test(t)) return 'wajlap';
  if (/(pengakhiran|berakhir|ekspirasi|h-7|pemberitahuan.*akhir|selesai bimbingan)/.test(t)) return 'pengakhiran';
  if (/(anak|dewasa)/.test(t) && /(klien|berapa|jumlah|caseload)/.test(t)) return 'anak-dewasa';
  if (/(litmas)/.test(t) && /(siapa|daftar|apa saja)/.test(t)) return 'litmas-berjalan';
  if (/(litmas berjalan)/.test(t) && !/(berapa|jumlah)/.test(t)) return 'litmas-berjalan';
  if (/(klien|caseload)/.test(t)
    && /(berjalan|aktif|siapa|daftar|seluruh|semua)/.test(t)
    && !(/^(\s)*(berapa|jumlah)/.test(t) && !/(siapa|daftar)/.test(t))) return 'klien-berjalan';
  if (/(beban|caseload|berapa klien|jumlah klien|klien saya|klien aktif|litmas berjalan|tugas saya|tugas berikutnya|ringkasan|rekap saya)/.test(t)) return 'beban';
  if (/(litmas)/.test(t) && /(saya|berjalan|mendekati|dekat|berapa)/.test(t)) return 'tenggat';
  if (/^\s*(halo|hai|hei|selamat|assalamu|permisi|mona|bantu|bantuan|bisa apa|apa saja|menu|fitur|terima kasih|makasih|oke|ok|siap|baik)\b/.test(t)
    || /(bisa bantu|bantu apa|apa yang bisa|kamu bisa)/.test(t)) return 'bantuan';
  return null;
}

// Validasi hasil model terhadap fakta server (v3.19 akurasi,
// Fayhsa 23 Des 2026 22:58 WIB "pastikan jawabannya akurat"):
// setiap angka, nama berhuruf kapital, nama bulan, dan frasa
// status di jawaban harus ada di fakta (atau pertanyaan).
// Gagal validasi = server memakai jawaban susunannya sendiri
// yang pasti benar; user tidak pernah menerima karangan.
function angkaDiTeksV319(teks) {
  return new Set(String(teks || '').match(/\d+(?:[.,]\d+)?/g) || []);
}
const KATA_UMUM_MONA_V319 = new Set([
  'bapak', 'ibu', 'mona', 'monalisa', 'litmas', 'pembimbing',
  'kemasyarakatan', 'bapas', 'agenda', 'beranda', 'tugas', 'saya',
  'pembimbingan', 'pendampingan', 'pengawasan', 'sidang', 'tpp',
  'pb', 'cb', 'cmb', 'halo', 'baik', 'terima', 'kasih', 'selamat',
  'januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli',
  'agustus', 'september', 'oktober', 'november', 'desember',
  'senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu', 'minggu',
  'hari', 'besok', 'caseload', 'wilayah', 'seksi', 'balai',
  'pemasyarakatan', 'kelas', 'jakarta', 'barat', 'indonesia',
]);
function hasilMonaSahV319(hasil, faktaTeks, pertanyaan) {
  try { return hasilMonaSahDalamV319(hasil, faktaTeks, pertanyaan); }
  catch (e) { return false; }
}
function hasilMonaSahDalamV319(hasil, faktaTeks, pertanyaan) {
  const h = String(hasil || '').trim();
  if (!h || h.length > 1800) return false;
  const sumber = String(faktaTeks || '') + ' ' + String(pertanyaan || '');
  const bolehAngka = angkaDiTeksV319(sumber);
  for (const n of angkaDiTeksV319(h)) {
    if (!bolehAngka.has(n)) return false;
  }
  const sumberRendah = sumber.toLowerCase();
  // Frasa status/keputusan yang tidak ada di fakta = simpulan
  // baru model, tidak boleh tampil.
  for (const frasa of ['sudah selesai', 'ditolak', 'disetujui',
    'layak sidang', 'bebas murni', 'sudah berakhir']) {
    if (h.toLowerCase().includes(frasa) && !sumberRendah.includes(frasa)) {
      return false;
    }
  }
  // Nama: kata berhuruf kapital di tengah kalimat yang tidak
  // ada di fakta/pertanyaan dan bukan kata umum = nama karangan.
  for (const kalimat of h.split(/(?<=[.!?])\s+|\n+/)) {
    const kata = kalimat.match(/[A-Za-z][A-Za-z'’.-]*/g) || [];
    kata.forEach((k, i) => {
      if (i === 0) return; // awal kalimat wajar berhuruf kapital
      if (!/^[A-Z]/.test(k)) return;
      const rendah = k.toLowerCase().replace(/[.-]+$/, '');
      if (KATA_UMUM_MONA_V319.has(rendah)) return;
      if (sumberRendah.includes(rendah)) return;
      throw { monaNamaKarangan: k };
    });
  }
  return true;
}

module.exports = {
  LINGKUP_MONA_V319,
  PROMPT_SISTEM_MONA_V319,
  bangunPesanMonaV319,
  klasifikasikanMonaV319,
  hasilMonaSahV319,
};
