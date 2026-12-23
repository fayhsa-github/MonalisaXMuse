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
  'klien-berjalan', 'litmas-berjalan', 'anak-dewasa', 'wajlap-minggu',
  'klien-spesifik', 'panduan-registrasi', 'panduan-litmas', 'panduan-sprint',
  'panduan-asesmen', 'panduan-admin-api', 'panduan-wajlap', 'panduan-sidang-tpp',
  'panduan-anev', 'panduan-kritik'];

// v3.30 — panduan cara pakai dijawab server langsung dari
// pengetahuan menu/alur Monalisa yang terkunci di sini (tidak
// menunggu model lokal, tidak mengarang data). Bahasa Mona
// sangat ramah sopan; langkah menyebut menu persis aplikasi
// dan batas peran yang berlaku.
const PANDUAN_MONA_V330 = {
  'panduan-registrasi': 'Baik, Bapak/Ibu. Registrasi klien hanya lewat satu pintu Wizard Registrasi oleh Bagian Registrasi (Kasubsi Registrasi Anak/Dewasa atau petugas yang ditugaskan membantu registrasi) dan Admin TU. Alurnya: buka menu Registrasi, isi Data Klien, lanjut Penjamin, lalu Assign Layanan — di langkah itu field perkara/program, dokumen usulan, dan Penunjukan PK diisi sekalian. PK tidak membuat registrasi sendiri; sesudah ditunjuk, tugasnya muncul di menu Tugas Saya. Klien lama dipilih dari pencarian supaya nomor registernya tetap satu seumur hidup ya, Bapak/Ibu.',
  'panduan-litmas': 'Baik, Bapak/Ibu. Litmas baru tidak dibuat dari menu Litmas (menu itu hanya menampilkan), melainkan didaftarkan lewat Wizard Registrasi oleh Bagian Registrasi/Admin TU pada langkah Assign Layanan, lengkap dengan dokumen usulan dan Penunjukan PK. PK yang ditunjuk mengerjakannya dari menu Tugas Saya: ambil nomor sprint, laksanakan penggalian data, unggah bukti pelaksanaan, susun draft, pilih pemeriksa anev, sesudah Layak daftar Sidang TPP, lalu kirim final lewat Srikandi dan unggah buktinya di Tugas Saya. Tenggatnya 7 hari kerja untuk dewasa dan 3 hari kerja untuk anak ya, Bapak/Ibu.',
  'panduan-sprint': 'Baik, Bapak/Ibu. Nomor sprint (Surat Perintah) paling mudah diambil dari menu Tugas Saya pada tugas Litmas Bapak/Ibu: klik Ambil Nomor Sprint, periksa perihal dan tanggal suratnya, lalu simpan — nomornya langsung menempel ke tugas dan mengisi konsep Surat Perintah. Mengklik lagi tidak membakar nomor baru. Cara lain lewat Buku Surat Perintah untuk mengambil nomor sendiri; tiap pengguna hanya melihat nomor miliknya. Nomornya berformat WP.10.PAS.8/PK.07.01/XXX tanpa tahun ya, Bapak/Ibu.',
  'panduan-asesmen': 'Baik, Bapak/Ibu. Asesmen RRI, Kebutuhan Kriminogenik, dan ISPN dikerjakan PK dari menu Tugas Saya pada langkah tugas kliennya, atau tab Asesmen di Profil Klien. Isi instrumennya, klien menandatangani lembar persetujuan dulu sebelum tanda tangan asesmen (skor tidak ditampilkan ke klien), lalu simpan — skor dihitung sistem dan hasilnya menempel ke layanan klien itu. Dokumen tiap instrumen bisa dipratinjau, dicetak, dan diunduh PDF dari tombol dokumennya. Asesmen tanpa klien terdaftar memakai menu Asesmen Manual ya, Bapak/Ibu.',
  'panduan-admin-api': 'Baik, Bapak/Ibu. Menu Admin API adalah pengaturan khusus Admin TU, isinya lima submenu: Komunikasi (WhatsApp Fonnte, pengingat, email), Dokumen (konsep Surat Perintah), AI (saklar AI, pilihan AI Lokal/Google untuk Sempurnakan Kalimat, dan Mona yang selalu AI lokal), Tampilan Login (slide Instagram dan carousel berita), serta Catatan & Riwayat. Kepala Bapas bisa melihat status dan log tertentu, tetapi yang mengubah pengaturan hanya Admin TU ya, Bapak/Ibu.',
  'panduan-wajlap': 'Baik, Bapak/Ibu. Wajib lapor klien Aktif Bimbingan terjadwal sebulan sekali dari kehadiran terakhir yang tercatat (atau tanggal register bila belum ada), dan bila jatuh di hari libur digeser ke hari kerja berikutnya. Jadwalnya terlihat di menu Agenda, Pembimbingan, dan tab Jadwal & Bimbingan di Profil Klien. Di Profil Klien itu juga ada tombol kirim pengingat WhatsApp ke klien atau penjamin aktif, dan kehadiran dicatat dari sana. Silakan tanya saya "wajib lapor hari ini siapa saja" bila ingin saya cekkan datanya ya, Bapak/Ibu.',
  'panduan-sidang-tpp': 'Baik, Bapak/Ibu. Sidang TPP adalah proses, bukan layanan: jadwal dibuat Operator TPP, lalu PK mendaftarkan Litmas yang sudah dinyatakan Layak oleh anev lewat menu Sidang TPP. Jenis usulan dan asal permohonan terisi otomatis dari registrasi; PK melengkapi deskripsi, rekomendasi, kelengkapan, dan risiko. Keputusan tiap peserta dicatat Operator sesuai hasil sidang manusia — penulis Litmas tidak mencatat keputusan kliennya sendiri. Sesudah diputuskan, finalisasi dan pengiriman Srikandi dikerjakan PK di menu Tugas Saya ya, Bapak/Ibu.',
  'panduan-anev': 'Baik, Bapak/Ibu. Anev adalah pemeriksaan draft Litmas oleh PK Muda atau Madya lain: penulis memilih pemeriksa dari menu Tugas Saya sesudah draft siap, pemeriksa mengklaim lalu memutuskan Layak atau Perlu Perbaikan, dan revisi kembali ke pemeriksa yang sama. Penulis tidak boleh memeriksa tulisannya sendiri, dan semua PK bisa memeriksa Litmas anak maupun dewasa. Diskusinya lewat ruang chat anev yang hanya bisa dibaca penulis dan pemeriksa; sesudah Layak, Litmas didaftarkan ke Sidang TPP ya, Bapak/Ibu.',
  'panduan-kritik': 'Baik, Bapak/Ibu. Kritik dan saran dikirim dari menu Kritik & Saran: pilih kategori dan menu terkait, tulis isinya, boleh anonim, dan bisa melampirkan 1 sampai 3 gambar tangkapan layar (jangan lampirkan data klien ya). Statusnya berjalan Baru, Dibaca, Ditindaklanjuti, lalu Selesai sesudah Bapak/Ibu mengonfirmasi, dan tanggapan pengelola bisa dibalas di ruang chat masukan itu. Pengelolaannya hanya oleh Admin TU.',
};
function jawabanPanduanMonaV330(lingkup) {
  return PANDUAN_MONA_V330[lingkup] || null;
}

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
  // v3.30 — pertanyaan cara pakai (panduan) dikenali sebelum
  // lingkup data, supaya "wajib lapor bagaimana caranya" tidak
  // dijawab daftar data dan "cara buat Litmas" tidak ditolak.
  const tanyaCara = /(cara|bagaimana|gimana|langkah|alur|untuk apa|apa itu|dimana|di mana|menu apa)/.test(t);
  if (tanyaCara && /(registrasi|daftar(kan)? klien|klien baru|wizard)/.test(t)) return 'panduan-registrasi';
  if (tanyaCara && /(sprint|surat perintah|nomor surat)/.test(t)) return 'panduan-sprint';
  if (tanyaCara && /(asesmen|rri|kriminogenik|ispn)/.test(t)) return 'panduan-asesmen';
  if (/(admin api)/.test(t)) return 'panduan-admin-api';
  if (tanyaCara && /(sidang tpp|tpp)/.test(t)) return 'panduan-sidang-tpp';
  if (tanyaCara && /(anev|pemeriksa|layak)/.test(t) && !/(layak|ditolak|disetujui).*(pb|cb|cmb)/.test(t)) return 'panduan-anev';
  if (/(kritik|saran|masukan)/.test(t) && (tanyaCara || /(kirim|buat|sampaikan)/.test(t))) return 'panduan-kritik';
  if (tanyaCara && /(wajib lapor|wajlap)/.test(t)
    && !/(siapa|kapan|hari ini|besok|minggu ini|daftar)/.test(t)) return 'panduan-wajlap';
  if (tanyaCara && /(litmas)/.test(t)
    && !/(tenggat|deadline|siapa|daftar|berapa|berjalan saya)/.test(t)) return 'panduan-litmas';
  // v3.30 — klien spesifik: "siapa PK klien X" dijawab dari
  // data ber-hak-akses, bukan daftar klien berjalan.
  if (/(siapa pk|pk-nya|pk nya|pembimbing(nya)? (klien|dari)|klien.*\bpk\b|status klien|klien bernama)/.test(t)) return 'klien-spesifik';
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
  jawabanPanduanMonaV330,
  PANDUAN_MONA_V330,
};
