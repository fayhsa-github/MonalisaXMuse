// v3.70 — Mona natural (Fayhsa 25 Des 2026 02:14 WIB:
// balasan sapaan Mona masih baku tidak natural, dan contoh
// "pknya siapa?" tidak perlu kalau PK yang login karena
// caseload-nya sendiri). Sapaan/obrolan ringan (sapaan,
// sanjungan, batasan, pengalihan luar Monalisa) dijawab AI
// lokal yang sama dengan prompt terkunci di berkas ini:
// aku-kamu sopan gaul akrab, bervariasi, sapaan Bapak/Ibu/
// nama tercatat, contoh lanjutan sesuai peran, tidak
// menyebut mekanisme internal, tidak mengarang data.
// Model sibuk/dingin/saklar mati/gagal/hasil ditolak
// pemeriksa = cadangan kalimat bervariasi di bawah, tetap
// natural dan sesuai peran. Isi panduan cara pakai tetap
// terkunci server (akurasi); hanya pembukanya bervariasi.
// Isi chat hanya ke AI lokal 127.0.0.1, tidak disimpan.
'use strict';

// Contoh pertanyaan lanjutan sesuai peran: PK memeriksa
// caseload-nya sendiri, jadi "pknya siapa?" tidak relevan;
// pejabat/Admin TU memeriksa lintas PK, contoh itu boleh.
function contohLanjutanV370(peran) {
  if (peran === 'PK') {
    return ['deadline Litmas terdekatku kapan?',
      'siapa yang wajib lapor minggu ini?',
      'klienku yang berakhir tahun depan siapa saja?'];
  }
  return ['klien yang berakhir tahun depan siapa saja, pknya siapa?',
    'siapa yang wajib lapor minggu ini?',
    'Litmas yang lagi berjalan apa saja?'];
}
function sebutContohV370(peran) {
  const c = contohLanjutanV370(peran);
  return '"' + c[0] + '", "' + c[1] + '", atau "' + c[2] + '"';
}

// Cadangan bervariasi (hanya bila AI lokal tidak bisa
// menjawab). {sapaan} = Bapak/Ibu/nama tercatat,
// {contoh} = contoh lanjutan sesuai peran.
const CADANGAN_SAPAAN_V370 = [
  'Halo juga, {sapaan}! Senang ketemu lagi, semangat ya hari ini! Mau aku bantu cek apa? Misalnya {contoh} — tinggal sebut aja ya. 😊',
  'Hai, {sapaan}! Aku di sini, siap bantu. Coba tanya {contoh}, atau sebut nama klien yang mau kamu cek. 🙏',
  'Halo, {sapaan}, apa kabar? Semoga harimu lancar, semangat terus ya! Kalau ada yang mau dicek, misalnya {contoh}, langsung bilang aja. ✨',
  'Hai hai, {sapaan}! Mau mulai dari mana nih? {contoh} juga boleh, atau tanya cara pakai menu tertentu. 🌿',
];
const CADANGAN_SAPAAN_LANJUT_V370 = [
  'Halo lagi, {sapaan}! Kita sambung lagi ya. Mau lanjut cek yang tadi, atau ganti topik? Misalnya {contoh}. 😊',
  'Hai, {sapaan}, balik lagi nih kita. Lanjut aja tanyanya — {contoh} juga bisa. 🙏',
  'Halo, {sapaan}! Masih aku temenin di sini. Mau cek apa lagi? Coba {contoh}. ✨',
  'Hai lagi, {sapaan}! Santai aja, sebut yang mau kamu periksa, misalnya {contoh}. 🌿',
];
const CADANGAN_SANJUNGAN_V370 = [
  'Hehe, makasih banyak ya, {sapaan}. Senang bisa bantu kamu. Ada lagi yang mau dicek? 😊',
  'Makasih ya, {sapaan}, semangat terus ya buat kamu. Lanjut aja kalau ada yang mau ditanyakan, misalnya {contoh}. 🙏',
  'Wah, makasih, {sapaan}. Aku memang siap siaga buat bantu kamu di sini. Mau cek apa lagi? ✨',
  'Makasih banyak, {sapaan}. Kalau nanti ada data yang mau diperiksa, tinggal panggil aku aja ya. 🌿',
];
const CADANGAN_BATASAN_V370 = [
  'Hehe, makasih ya, {sapaan}, tapi aku ini teman kerjamu di Monalisa — bantuanku seputar data sesuai hak aksesmu dan cara pakai menu aja. Mau aku cekkan sesuatu? Misalnya {contoh}. 😊',
  'Kamu baik banget, {sapaan}, tapi biar tetap nyaman, kita ngobrol seputar kerjaan di Monalisa aja ya. Ada yang mau dicek? Coba {contoh}. 🙏',
  'Makasih, {sapaan}. Aku nemenin kamu kerja di sini — cek data, tenggat, wajib lapor, sampai cara pakai menu. Mau mulai dari mana? ✨',
];
const CADANGAN_LUAR_V370 = [
  'Hehe, oke, santai dulu sebentar nggak apa-apa. Nanti kalau mau balik ke kerjaan, aku siap bantu cek — misalnya {contoh}. 🌿',
  'Wah, seru juga selingannya. Semoga harimu makin ringan ya. Kalau ada yang mau dicek di Monalisa, tinggal sebut aja. 😊',
  'Hehe, boleh juga. Aku temenin sebentar, tapi urusan data tetap jagoanku — mau aku cekkan {contoh}? 🙏',
  'Oke deh, napas dulu sebentar. Sesudah itu kalau mau lanjut cek data atau tanya cara pakai menu, aku di sini ya, {sapaan}. ✨',
];
const CADANGAN_HUKUM_V370 = [
  'Untuk yang itu aku nggak berani ikut menilai ya, {sapaan} — penilaian dan keputusan hukum tetap di tangan petugas dan pejabat berwenang. Tapi kalau mau, aku bantu cek datanya, misalnya {contoh}. 🌿',
  'Nah, kalau soal menilai atau memutuskan, itu kewenangan petugas dan pejabat berwenang, bukan aku. Datanya sih siap aku cekkan — coba {contoh}. 😊',
  'Aku nggak bisa ikut memutuskan yang begitu ya, {sapaan}. Yang bisa aku bantu: cek data sesuai hak aksesmu dan jelasin cara pakai menu. Mau coba {contoh}? 🙏',
];
const CADANGAN_SEMANGAT_V370 = [
  'Makasih ya, {sapaan}! Semangat juga buat kamu — kita gas pelan-pelan tapi pasti 😊 Ada yang mau aku bantu cek?',
  'Siap, semangat! Kamu juga jangan lupa napas sebentar ya, {sapaan} 🌿 Mau lanjut cek apa nih?',
  'Hehe, makasih semangatnya, {sapaan} 🙏 Balik semangat buat kamu juga. Lanjut, mau periksa apa?',
];
const CADANGAN_PAMITAN_V370 = [
  'Iya ya, sudah malam — selamat istirahat, {sapaan} 🌙 Makasih sudah kerja keras hari ini, besok kita lanjut lagi dengan semangat baru ya.',
  'Oke deh, istirahat yang cukup ya, {sapaan} 😊 Semoga tidurnya nyenyak dan besok bangun segar. Sampai ketemu lagi!',
  'Siap, selamat tidur, {sapaan} ✨ Jangan dipaksakan, besok masih ada hari. Semangat buat besok ya!',
];
function cadanganObrolanV370(jenis, opsi = {}) {
  const sapaan = opsi.sapaan || 'Bapak/Ibu';
  const pesanRendah = String(opsi.pesan || '').toLowerCase();
  if (/(tidur|istirahat|dah malem|udah malem|dah malam|udah malam|pamitan|duluan)/.test(pesanRendah)) {
    const i = Math.abs(Math.floor(Number(opsi.indeks) || 0))
      % CADANGAN_PAMITAN_V370.length;
    return CADANGAN_PAMITAN_V370[i].split('{sapaan}').join(sapaan);
  }
  if (/semangat/.test(pesanRendah)) {
    const i = Math.abs(Math.floor(Number(opsi.indeks) || 0))
      % CADANGAN_SEMANGAT_V370.length;
    return CADANGAN_SEMANGAT_V370[i].split('{sapaan}').join(sapaan);
  }
  const daftar = jenis === 'sapaan'
    ? (opsi.adaRiwayat ? CADANGAN_SAPAAN_LANJUT_V370 : CADANGAN_SAPAAN_V370)
    : jenis === 'sanjungan' ? CADANGAN_SANJUNGAN_V370
    : jenis === 'batasan' ? CADANGAN_BATASAN_V370
    : jenis === 'hukum' ? CADANGAN_HUKUM_V370
    : CADANGAN_LUAR_V370;
  const i = Math.abs(Math.floor(Number(opsi.indeks) || 0)) % daftar.length;
  return daftar[i].split('{sapaan}').join(sapaan)
    .split('{contoh}').join(sebutContohV370(opsi.peran));
}

// Pembuka panduan bervariasi: isi panduan tetap terkunci
// server persis seperti semula, hanya sapaan pembukanya
// tidak baku "Baik, Bapak/Ibu." yang sama terus.
const PEMBUKA_PANDUAN_V370 = [
  'Siap, {sapaan}, aku jelasin ya 😊',
  'Oke, {sapaan}, gini caranya.',
  'Boleh banget, {sapaan}. Begini alurnya ✨',
  'Nah, ini penting nih, {sapaan}.',
  'Siap, aku bantu jelasin ya, {sapaan} 🙏',
];
function terapkanPembukaPanduanV370(teks, opsi = {}) {
  const sapaan = opsi.sapaan || 'Bapak/Ibu';
  const i = Math.abs(Math.floor(Number(opsi.indeks) || 0))
    % PEMBUKA_PANDUAN_V370.length;
  const pembuka = PEMBUKA_PANDUAN_V370[i].split('{sapaan}').join(sapaan);
  return String(teks || '')
    .replace(/^(Baik|Siap), Bapak\/Ibu\.\s*/, pembuka + ' ');
}

function bangunPesanObrolanV370(opsi = {}) {
  const jenis = String(opsi.jenis || 'sapaan');
  const sapaan = String(opsi.sapaan || 'Bapak/Ibu').slice(0, 60);
  const pesan = String(opsi.pesan || '').trim().slice(0, 300);
  const topik = String(opsi.topikTerakhir || '').trim().slice(0, 200);
  const contoh = sebutContohV370(opsi.peran);
  const arahanJenis = {
    sapaan: 'Pengguna menyapa, memberi semangat, atau berpamitan. Balas nyambung persis pesan terakhirnya dengan hangat dan natural — pamitan malam dijawab selamat istirahat + semangat buat besok, semangat dibalas semangat juga — jangan mengulang kalimat yang sama, pengalihan ke data halus seperlunya tidak memaksa, lalu tawarkan bantuan dengan contoh pertanyaan ini persis: ' + contoh + '. Jangan mengulang perkenalan panjang.',
    sanjungan: 'Pengguna memuji atau berterima kasih. Jawab hangat secukupnya, tidak genit, tidak berlebihan, lalu tawarkan bantuan berikutnya, boleh memakai contoh: ' + contoh + '.',
    batasan: 'Pengguna mengarah ke pribadi/romantis/rayuan. Jawab sopan hangat dengan batasan wajar (kamu asisten kerja di Monalisa), tidak genit, lalu arahkan halus ke bantuan data/menu, boleh memakai contoh: ' + contoh + '.',
    'luar-monalisa': 'Pengguna ngobrol di luar Monalisa. Ayun mengikuti alurnya sebentar dengan ramah, jangan mengaku tahu data langsung (cuaca dan sejenisnya), lalu arahkan kembali halus ke bantuan Monalisa, boleh memakai contoh: ' + contoh + '.',
  }[jenis] || 'Balas dengan hangat dan natural, lalu tawarkan bantuan Monalisa.';
  const sistem = [
    'Kamu Mona, asisten perempuan ramah di aplikasi Monalisa Bapas. Kamu sedang ngobrol ringan dengan pengguna, bukan menyampaikan data.',
    '',
    'Aturan mutlak:',
    '1. Bahasa Indonesia natural seperti ngobrol beneran: sopan, akrab, hangat, gaul secukupnya. Beri semangat hangat buat petugas seperlunya (misalnya "semangat ya hari ini"), tulus tidak berlebihan. Sisipkan SATU emot hangat sopan (😊, 🙏, ✨, atau 🌿) di awal atau akhir balasan supaya humanis; dilarang emot genit/romantis (😘🥰❤️💕) dan dilarang lebih dari satu emot. Kamu menyebut dirimu "aku", pengguna disapa "' + sapaan + '" sekali di awal lalu "kamu". Variasikan pembuka dan gaya tiap kali, jangan kaku, jangan seperti template.',
    '2. Maksimal 3 kalimat pendek. ' + arahanJenis,
    '3. Dilarang menyebut angka, tanggal, nama orang, nama klien, status, atau data apa pun. Dilarang memberi nasihat hukum, penilaian, rekomendasi, atau keputusan apa pun.',
    '4. Dilarang menyebut mekanisme internal: perangkat, riwayat obrolan, ingatan, sistem, server, database, AI, model, atau prompt. Jangan bilang kamu mengingat obrolan sebelumnya.',
    '5. Kamu asisten kerja, bukan manusia, tidak mengaku punya perasaan. Sanjungan dijawab secukupnya, tidak romantis.',
    '6. Keluarkan hanya balasan ngobrolnya, tanpa tanda kutip pembungkus, tanpa penjelasan.',
  ].join('\n');
  const pengguna = (topik && topik !== pesan
    ? 'Topik obrolan terakhir pengguna: ' + topik + '\n' : '')
    + 'Pesan pengguna: ' + pesan;
  return [
    { role: 'system', content: sistem + ' /no_think' },
    { role: 'user', content: 'Pesan pengguna: halo mona' },
    { role: 'assistant', content: 'Halo juga, ' + sapaan + '! Senang ketemu lagi 😊 Mau aku bantu cek apa hari ini? Tinggal sebut aja ya.' },
    { role: 'user', content: 'Pesan pengguna: makasih mona, kamu pinter deh' },
    { role: 'assistant', content: 'Hehe, makasih banyak ya, ' + sapaan + ' 🙏 Senang bisa bantu kamu — ada lagi yang mau dicek?' },
    { role: 'user', content: pengguna + ' /no_think' },
  ];
}

// Pemeriksa balasan obrolan hasil model: karangan data/
// nama/angka, mekanisme internal, contoh tidak sesuai
// peran, atau kepanjangan = ditolak, cadangan bervariasi
// yang tampil.
const KATA_DIIZINKAN_V370 = new Set(['mona', 'monalisa', 'litmas',
  'bapas', 'pb', 'cb', 'cmb', 'tpp', 'pk', 'bapak', 'ibu']);
function periksaObrolanV370(teks, opsi = {}) {
  let hasil = String(teks || '').trim()
    .replace(/^["“”']+|["“”']+$/g, '').trim();
  hasil = hasil.replace(/\s*\n+\s*/g, ' ').trim();
  if (!hasil || hasil.length > 460) return null;
  const kata = hasil.split(/\s+/).filter(Boolean);
  if (kata.length < 3 || kata.length > 70) return null;
  if ((hasil.match(/[.!?]/g) || []).length > 4) return null;
  if (/\d/.test(hasil)) return null;
  // Emot genit/romantis atau berlebihan ditolak.
  if (/[😘🥰❤️💕💋😍]/u.test(hasil)) return null;
  if ((hasil.match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu) || []).length > 2) return null;
  if (/https?:|www\./i.test(hasil)) return null;
  const rendah = hasil.toLowerCase();
  const terlarang = ['bapak/ibu', 'perangkat ini', 'di perangkat',
    'riwayat obrolan', 'obrolan kita sebelumnya', 'masih aku ingat',
    'aku ingat', 'ingatan', 'server', 'database', 'ai lokal',
    'model ai', 'prompt', 'sistem sedang', 'pasti ketemu',
    'dijamin', 'layak sidang', 'sudah disetujui', 'sudah ditolak'];
  if (terlarang.some(f => rendah.includes(f))) return null;
  // Contoh "pknya siapa?" tidak untuk PK (caseload sendiri).
  if (opsi.peran === 'PK' && /pk-?nya siapa|siapa pk/.test(rendah)) {
    return null;
  }
  const sapaanKata = new Set(String(opsi.sapaan || '').toLowerCase()
    .split(/\s+/).filter(Boolean));
  for (let i = 1; i < kata.length; i++) {
    const bersih = kata[i].replace(/[^A-Za-zÀ-ÿ-]/g, '');
    if (!bersih) continue;
    // Awal kalimat wajar berhuruf kapital.
    if (/[.!?]$/.test(kata[i - 1])) continue;
    if (/^[A-ZÀ-Þ]/.test(bersih)
        && !KATA_DIIZINKAN_V370.has(bersih.toLowerCase())
        && !sapaanKata.has(bersih.toLowerCase())) return null;
  }
  return hasil;
}

module.exports = {
  contohLanjutanV370,
  sebutContohV370,
  cadanganObrolanV370,
  terapkanPembukaPanduanV370,
  bangunPesanObrolanV370,
  periksaObrolanV370,
};
