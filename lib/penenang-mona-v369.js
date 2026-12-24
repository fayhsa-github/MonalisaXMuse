// v3.69 — penenang Mona dari AI lokal (Fayhsa 25 Des 2026
// 01:40 WIB: "Penenangnya dari ai lokal ya bukan jawaban
// kaku"). Selama Mona menyusun jawaban pertanyaan bebas,
// kalimat penenang sopan gaul akrab dihasilkan AI lokal yang
// sama (antrean/pemeriksa existing), nyambung pertanyaan/
// topik terakhir, bervariasi, tidak mengarang data/angka/
// nama, tidak menjanjikan hasil. Model sibuk/gagal/saklar
// mati = cadangan kalimat bervariasi di bawah, jujur apa
// adanya. Prompt terkunci di berkas ini; isi pertanyaan
// hanya ke AI lokal 127.0.0.1, tidak disimpan di mana pun.
'use strict';

// Cadangan bervariasi (dipakai hanya bila AI lokal sibuk/
// gagal/mati). {sapaan} diganti Bapak/Ibu/nama tercatat.
const CADANGAN_PENENANG_V369 = [
  'Sebentar ya, {sapaan}, lagi aku cek datanya buat kamu… 😊',
  'Ditunggu bentar ya, {sapaan}, lagi aku tarik datanya 🙏',
  'Siap, {sapaan}, lagi aku periksa dulu ya, jangan ke mana-mana dulu ✨',
  'Oke, {sapaan}, pertanyaanmu sudah aku terima, lagi aku siapkan jawabannya ya 🙏',
  'Bentar ya, {sapaan}, aku lihatkan dulu yang kamu tanyakan.',
  'Sabar sebentar ya, {sapaan}, lagi aku kumpulkan datanya biar rapi. Semangat ya!',
];
function cadanganPenenangV369(sapaan, indeks) {
  const daftar = CADANGAN_PENENANG_V369;
  const i = Math.abs(Math.floor(Number(indeks) || 0)) % daftar.length;
  return daftar[i].split('{sapaan}').join(sapaan || 'Bapak/Ibu');
}

// Lingkup yang jawabannya disusun AI lokal (menunggu model):
// hanya di situ penenang AI diminta lebih dulu. Lingkup
// server-seketika tidak ditahan penenang — jawabannya datang
// langsung, indikator mengetik saja (penenang menyusul
// cadangan bila ternyata lama).
const LINGKUP_MODEL_V369 = ['klien-berjalan', 'litmas-berjalan',
  'hari-libur', 'penjamin-klien'];

function bangunPesanPenenangV369(opsi = {}) {
  const sapaan = String(opsi.sapaan || 'Bapak/Ibu').slice(0, 60);
  const pesan = String(opsi.pesan || '').trim().slice(0, 300);
  const topik = String(opsi.topikTerakhir || '').trim().slice(0, 200);
  const sistem = [
    'Kamu Mona, asisten perempuan ramah di aplikasi Monalisa Bapas. Pengguna baru saja bertanya dan kamu sedang menyiapkan jawabannya. Tulis SATU kalimat penenang pendek untuknya selagi menunggu.',
    '',
    'Aturan mutlak:',
    '1. Satu kalimat saja, maksimal 18 kata, bahasa Indonesia sopan, akrab, hangat, gaul secukupnya, dengan SATU emot hangat sopan (😊, 🙏, atau ✨) di akhir kalimat; dilarang emot genit/romantis dan lebih dari satu emot. Kamu menyebut dirimu "aku", pengguna disapa "' + sapaan + '" atau "kamu".',
    '2. Nyambung dengan topik pertanyaan pengguna (sebut topiknya secara umum, misalnya wajib lapor, Litmas, klien berjalan, hari libur), tapi JANGAN menjawab pertanyaannya.',
    '3. Dilarang menyebut angka, tanggal, nama orang, nama klien, status, atau data apa pun. Dilarang menjanjikan hasil atau waktu, misalnya "pasti ketemu", "sebentar lagi selesai", "dijamin".',
    '4. Dilarang menyebut AI, model, server, sistem, atau proses teknis.',
    '5. Variasikan pembuka dan gaya tiap kali, jangan kaku dan jangan mengulang pola yang sama.',
    '6. Keluarkan hanya kalimat penenangnya, tanpa tanda kutip, tanpa penjelasan.',
  ].join('\n');
  const pengguna = (topik && topik !== pesan
    ? 'Topik obrolan terakhir: ' + topik + '\n' : '')
    + 'Pertanyaan pengguna: ' + pesan;
  return [
    { role: 'system', content: sistem + ' /no_think' },
    { role: 'user', content: 'Pertanyaan pengguna: siapa saja klien yang wajib lapor minggu ini?' },
    { role: 'assistant', content: 'Siap, ' + sapaan + ', lagi aku lihatkan jadwal wajib lapornya buat kamu, ditunggu bentar ya 😊' },
    { role: 'user', content: 'Pertanyaan pengguna: litmas yang lagi jalan ada apa saja?' },
    { role: 'assistant', content: 'Bentar ya, aku cekkan dulu Litmas yang lagi berjalan, kamu santai dulu aja ✨' },
    { role: 'user', content: pengguna + ' /no_think' },
  ];
}

// Pemeriksa penenang hasil model: karangan data/nama/angka,
// janji hasil, atau kalimat kepanjangan = ditolak, cadangan
// bervariasi yang tampil (user tidak menerima karangan).
const KATA_DIIZINKAN_V369 = new Set(['mona', 'monalisa', 'litmas',
  'bapas', 'pb', 'cb', 'cmb', 'tpp', 'pk', 'bapak', 'ibu']);
function periksaPenenangV369(teks, sapaan) {
  let hasil = String(teks || '').trim()
    .replace(/^["“”']+|["“”']+$/g, '').trim();
  hasil = hasil.split(/\n+/)[0].trim();
  if (!hasil || hasil.length > 180) return null;
  const kata = hasil.split(/\s+/).filter(Boolean);
  if (kata.length < 3 || kata.length > 24) return null;
  if ((hasil.match(/[.!?]/g) || []).length > 1) return null;
  if (/\d/.test(hasil)) return null; // angka/tanggal karangan
  if (/[😘🥰❤️💕💋😍]/u.test(hasil)) return null; // emot genit
  if ((hasil.match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu) || []).length > 1) return null;
  if (/https?:|www\./i.test(hasil)) return null;
  const rendah = hasil.toLowerCase();
  const terlarang = ['pasti ketemu', 'pasti ada', 'dijamin', 'janji',
    'sebentar lagi selesai', 'hampir selesai', 'sudah ketemu',
    'tidak ada data', 'ada data', 'ai lokal', 'model ai',
    'server', 'sistem sedang', 'bapak/ibu'];
  if (terlarang.some(f => rendah.includes(f))) return null;
  // Nama diri di tengah kalimat (huruf besar bukan awal kata
  // pertama) selain istilah yang diizinkan + sapaan = nama
  // karangan/echo nama klien, tolak.
  const sapaanKata = new Set(String(sapaan || '').toLowerCase()
    .split(/\s+/).filter(Boolean));
  for (let i = 1; i < kata.length; i++) {
    const bersih = kata[i].replace(/[^A-Za-zÀ-ÿ-]/g, '');
    if (!bersih) continue;
    if (/^[A-ZÀ-Þ]/.test(bersih)
        && !KATA_DIIZINKAN_V369.has(bersih.toLowerCase())
        && !sapaanKata.has(bersih.toLowerCase())) return null;
  }
  if (!/[.!?…😊🙏✨🌿]$/.test(hasil)) hasil += '…';
  return hasil;
}

module.exports = {
  CADANGAN_PENENANG_V369,
  cadanganPenenangV369,
  LINGKUP_MODEL_V369,
  bangunPesanPenenangV369,
  periksaPenenangV369,
};
