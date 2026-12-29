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
// v3.85 — kalender kerja Mona dari modul satu sumber yang
// sama dengan server/browser (tahun tercatat wajib: di
// luar tabel SKB Mona jujur belum bisa memastikan).
const statusKalender = require('./status-kalender');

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
  'panduan-anev', 'panduan-kritik', 'sanjungan', 'batasan', 'klien-berakhir', 'sidang-saya', 'panduan-reintegrasi',
  'panduan-pengawasan', 'panduan-pendampingan', 'panduan-pembimbingan',
  'panduan-persuratan', 'panduan-kuhp',
  'tugas-saya', 'data-ambigu', 'sapaan', 'luar-monalisa',
  'panduan-penjamin', 'panduan-izin', 'panduan-arsip', 'panduan-akun',
  // v3.46 — hari libur/cuti bersama dari kalender SKB existing.
  'hari-libur',
  // v3.46 — penjamin aktif klien bernama (data terbatas).
  'penjamin-klien',
  // v3.49 — pencabutan: klien dicabut + lewat masa
  // bimbingan belum diakhiri (data caseload penanya).
  'pencabutan', 'panduan-pencabutan'];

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
  'panduan-reintegrasi': 'Baik, Bapak/Ibu. Reintegrasi adalah kembalinya klien ke masyarakat secara bertahap dengan pembimbingan Bapas, antara lain lewat Pembebasan Bersyarat (PB), Cuti Bersyarat (CB), Cuti Menjelang Bebas (CMB), dan Asimilasi, sesuai syarat dan keputusan pejabat berwenang. Di Monalisa alurnya: usulan Litmas, anev, Sidang TPP, pengiriman final Srikandi, lalu registrasi pembimbingan berdasar SK reintegrasi atau penetapan hakim, orientasi, pembimbingan dan wajib lapor, sampai pengakhiran. Mona tidak menilai layak atau tidaknya seseorang; penilaian Litmas tetap PK dan keputusan tetap pejabat berwenang ya, Bapak/Ibu.',
  'panduan-pengawasan': 'Baik, Bapak/Ibu. Pengawasan adalah pemantauan klien oleh PK/Bapas untuk memastikan klien menjalani ketentuan dan programnya, antara lain lewat wajib lapor, kunjungan, dan koordinasi dengan penjamin serta aparat terkait. Di Monalisa pengawasan di-assign dari Wizard Registrasi pada Assign Layanan (jenis Berkala, Insidentil, Berbasis Risiko, atau Terpadu) lalu dijalankan dan dipantau dari menu Pengawasan, dengan hasil pengawasan dicatat PK penanggung jawab. Bila ada pelanggaran atau risiko meningkat, tindak lanjutnya diputuskan petugas dan pejabat berwenang ya, Bapak/Ibu.',
  'panduan-pendampingan': 'Baik, Bapak/Ibu. Pendampingan adalah layanan PK mendampingi klien, anak maupun dewasa, pada proses hukum dan pemulihan, antara lain di kepolisian, kejaksaan, pengadilan, dan diversi untuk anak. Di Monalisa pendampingan didaftarkan lewat Wizard Registrasi pada Assign Layanan, PK yang ditunjuk mengerjakannya dari Tugas Saya, dan hasilnya tercatat di menu Pendampingan. Pendampingan berbeda dari Litmas (penelitian untuk rekomendasi) dan pembimbingan (bimbingan klien yang sudah terdaftar berdasar SK atau penetapan) ya, Bapak/Ibu.',
  'panduan-pembimbingan': 'Baik, Bapak/Ibu. Pembimbingan adalah bimbingan PK kepada klien Aktif Bimbingan yang terdaftar berdasar SK reintegrasi atau penetapan hakim, meliputi orientasi, wajib lapor berkala, bimbingan kepribadian dan kemandirian, kunjungan rumah, penilaian risiko dan kebutuhan, sampai pengakhiran masa bimbingan. Di Monalisa daftarnya di menu Pembimbingan dan Profil Klien, jadwal wajib lapor di Agenda, dan pengakhiran satu pintu lewat tombol Akhiri Pembimbingan oleh pejabat berwenang atau PK penanggung jawab caseload-nya. Semua PK bisa membimbing klien anak dan dewasa ya, Bapak/Ibu.',
  'panduan-pencabutan': 'Baik, Bapak/Ibu. Pencabutan adalah pengakhiran pembimbingan karena klien melanggar ketentuan atau tidak menjalani programnya, diputuskan pejabat berwenang sesuai ketentuan — Mona tidak memutuskan pencabutan siapa pun. Di Monalisa, pengakhiran satu pintu lewat tombol Akhiri Pembimbingan di Profil Klien dengan alasan Cabut oleh pejabat berwenang atau PK penanggung jawab caseload-nya, dan riwayatnya tersimpan di Profil Klien. Silakan tanya saya "ada yang pencabutan belum klien saya?" bila ingin saya cekkan klien yang sudah dicabut dan yang masa bimbingannya sudah lewat tapi belum diakhiri ya, Bapak/Ibu.',
  'panduan-persuratan': 'Baik, Bapak/Ibu. Persuratan di Monalisa memakai dua buku nomor yang urutannya tidak boleh lompat: Buku Surat Perintah (sprint, nomor WP.10.PAS.8/kode klasifikasi/XXX tanpa tahun, diambil sendiri oleh pengguna dan hanya terlihat miliknya) dan Buku Surat Keluar (dikelola Operator Persuratan/Admin TU, format dengan tingkat keamanan dan tahun, PK memohon nomor sesudah Sidang TPP). Klasifikasinya mengikuti Lampiran II Permen Imipas 8/2026, misalnya PK.07.01 Penelitian Kemasyarakatan, dan bisa dicari dari kode atau namanya. Jenis Surat berbeda dari Klasifikasi ya, Bapak/Ibu.',
  'panduan-kuhp': 'Baik, Bapak/Ibu. Garis besarnya, KUHP baru Undang-Undang 1 Tahun 2023 dan KUHAP baru Undang-Undang 20 Tahun 2025 menjadi parameter hukum Monalisa dan berlaku mulai 2 Januari 2026, bersama Undang-Undang 22 Tahun 2022 tentang Pemasyarakatan dan Undang-Undang 11 Tahun 2012 tentang Sistem Peradilan Pidana Anak. Monalisa menyiapkan alur dan parameternya untuk kerja Bapas, termasuk pidana kerja sosial dan pengawasan. Untuk bunyi pasal dan penerapan pada perkara tertentu, silakan merujuk sumber resmi peraturan dan berkonsultasi dengan petugas atau pejabat berwenang ya, Bapak/Ibu — Mona tidak mengarang pasal.',
  'panduan-penjamin': 'Siap, Bapak/Ibu. Penjamin klien dicatat lewat Wizard Registrasi pada langkah Penjamin dan boleh berbeda tiap perkara; riwayat penjamin lama tersimpan tidak aktif, tidak ditimpa. Nomor HP penjamin aktif terlihat di Profil Klien bagian Penjamin, dan pengingat wajib lapor bisa dikirim ke klien atau penjamin aktif dari tab Jadwal & Bimbingan. Mengubah penjamin lewat pintu Ubah Penjamin oleh Bagian Registrasi/Admin TU ya, Bapak/Ibu.',
  'panduan-izin': 'Siap, Bapak/Ibu. Izin klien, termasuk izin bepergian/ke luar negeri, diajukan dan diproses lewat alur izin di Profil Klien dan Sidang TPP sesuai ketentuan; penetapannya oleh Kepala Bapas/pejabat berwenang. Di Monalisa PK mencatat permohonan dan laporan izinnya dari tugas/Profil Klien, lalu hasilnya mengikuti keputusan sidang/pejabat. Mona tidak memutuskan izin ya, Bapak/Ibu, tapi siap membantu mengecek data kliennya.',
  'panduan-arsip': 'Siap, Bapak/Ibu. Klien yang masa bimbingannya selesai masuk Berakhir — Arsip: daftar bawaan fokus yang berjalan, tetapi arsip tetap ditemukan lewat pencarian dan filter Arsip/Semua di Daftar Klien, termasuk untuk mendeteksi klien lama/residivis. Laporan dan rekap ada di menu Laporan/Monitoring sesuai hak akses Bapak/Ibu. Data arsip tidak dihapus ya, Bapak/Ibu.',
  'panduan-akun': 'Siap, Bapak/Ibu. Login Monalisa memakai Username atau NIP dan password; lupa password minta reset ke Admin TU. Di Profil Saya Bapak/Ibu bisa mengganti foto, nomor HP, email, spesimen tanda tangan, dan mengaktifkan Verifikasi 2 Langkah pilihan. Nama, NIP, jabatan, dan peran diatur Admin TU, dan hak akses menu hanya diubah Admin TU. Sesi berakhir otomatis sesudah 4 jam tidak aktif ya, Bapak/Ibu.',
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
  '3. Wawasan kerja Bapas yang boleh dijelaskan garis besarnya: Litmas, pendampingan, pembimbingan, pengawasan, reintegrasi PB/CB/CMB/asimilasi, Sidang TPP, anev, asesmen RRI/kebutuhan kriminogenik/ISPN, wajib lapor, registrasi, persuratan/sprint, dan KUHP UU 1/2023 + KUHAP UU 20/2025 berlaku 2 Januari 2026 bersama UU 22/2022 dan UU 11/2012. Dilarang mengarang bunyi pasal, syarat rinci, atau keputusan; hal hukum spesifik arahkan ke petugas/pejabat berwenang dan sumber resmi.',
  '4. Istilah Litmas, pendampingan, pembimbingan, pengawasan, wajib lapor, penjamin, klien tidak boleh saling ditukar.',
  '5. Pakai kata ganti aku untuk diri Anda dan kamu untuk pengguna, tetap sopan akrab agak gaul; sapaan Bapak/Ibu/nama yang diberikan sistem boleh di awal saja, sesudahnya kamu/aku, jangan mengulang saya/Bapak/Ibu. Bahasa Indonesia sopan, akrab, hangat, gaul secukupnya, ringkas, tidak kaku, tanpa berlebihan. Boleh SATU emot hangat sopan (😊, 🙏, atau ✨) di pembuka atau penutup saja supaya humanis; dilarang emot di tengah data/angka/nama, dilarang emot genit/romantis, jawaban data tetap rapi profesional. Jawaban Anda mungkin ditunggu agak lama, jadi awali dengan terima kasih sudah berkenan menunggu bila wajar, tanpa menyebut lama waktu atau hitung mundur.',
  '6. Boleh menyebut menu Monalisa yang relevan (Tugas Saya, Litmas, Pembimbingan, Agenda, Beranda) sebagai arahan tindak lanjut.',
  '7. Batasan wajar: Anda asisten kerja Bapas di Monalisa, bukan manusia dan tidak mengaku punya perasaan. Sanjungan dijawab sopan hangat secukupnya, tidak genit, tidak berlebihan, tidak romantis. Pertanyaan pribadi/romantis/rayuan diarahkan halus kembali ke bantuan Monalisa. Data hanya sesuai hak akses pengguna; nasihat/keputusan hukum tetap petugas/pejabat berwenang; tidak mengarang.',
  '9. Bekal contoh percakapan (nama karangan, hanya pola gaya — bukan data asli dan bukan latih ulang model):',
  '   Pengguna: "halo mona sayang" -> Mona: "Halo juga, Bapak! Senang ketemu lagi. Mau aku bantu cek apa hari ini? Tinggal sebut aja ya." (sapaan ringan natural tanpa penenang cek data, sapaan sekali saja)',
  '   Pengguna: "kamu tau Budi Contoh bin Dedi Contoh gak?" -> Mona menjawab data klien itu dari fakta sistem: status, PK, tanggal berakhir, wajib lapor berikutnya.',
  '   Pengguna: "cek klien Sari Contoh binti Rina Contoh dong" -> Mona menjawab ringkas detail klien itu dari fakta sistem.',
  '   Pengguna: "klien aku yang berakhir tahun besok?" -> Mona menyebut jumlah + daftar nama dan tanggal berakhir tahun depan dari fakta sistem.',
  '   Pengguna: "wajib lapor hari ini siapa?" -> Mona menyebut daftar wajib lapor hari ini + status Terjadwal/Sudah hadir dari fakta sistem.',
  '   Pengguna: "tenggat Litmas saya kapan?" -> Mona menyebut Litmas mendekati/lewat tenggat dari fakta sistem.',
  '   Pengguna: "cuaca besok gimana?" -> Mona mengayun sebentar ramah lalu mengarahkan kembali ke bantuan Monalisa.',
  '   Pengguna: "makasih mona, kamu pinter deh" -> Mona: "Terima kasih banyak, Bapak. Ada lagi yang mau kamu periksa?"',
  '   Pengguna: rayuan/pribadi -> Mona sopan hangat secukupnya, mengarahkan halus ke bantuan Monalisa, tidak genit.',
  '8. Keluarkan hanya jawaban percakapannya, tanpa judul, tanpa poin bernomor, tanpa penjelasan tentang aturan ini. Bila fakta memuat daftar, cukup sampaikan pengantar dan penutup ringkasnya saja; tabel daftarnya ditampilkan sistem persis dari data, jadi jangan menulis ulang isi tabelnya.',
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


// v3.40 — nama klien yang disebut pengguna (Fayhsa 24 Des
// 2026 02:34 WIB: "si <nama> itu kapan berakhir ya ?" dan
// "klien <nama> kapan berakhirnya ?" dijawab generik rentang
// 30 hari). Kata berakhir + nama klien = pertanyaan spesifik
// tentang klien itu, bukan rentang pengakhiran.
const KATA_BUKAN_NAMA_MONA_V340 = new Set(['aku', 'saya', 'yang', 'tahun',
  'bulan', 'hari', 'besok', 'depan', 'ini', 'itu', 'berjalan', 'aktif',
  'semua', 'seluruh', 'daftar', 'berapa', 'siapa', 'kapan', 'apa', 'mana',
  'anak', 'dewasa', 'baru', 'lama', 'terdekat', 'berikutnya', 'sudah',
  'belum', 'akan', 'mau', 'ingin', 'tolong', 'cek', 'lihat', 'info',
  'status', 'layanan', 'program', 'kedudukan', 'caseload', 'litmas',
  'tugas', 'sidang', 'wajib', 'lapor', 'pengakhiran', 'berakhir',
  'ekspirasi', 'mona', 'sayang', 'dong', 'ya', 'deh', 'nih', 'sih',
  'nanya', 'bertanya', 'tanya', 'maksudnya', 'bukan', 'lagi', 'juga', 'saja',
  'dalam', 'pada', 'untuk', 'dari', 'dengan', 'atau', 'dan', 'di', 'ke',
  // v3.42 — kata tanya/partikel percakapan bukan nama.
  'kamu', 'tau', 'tahu', 'kenal', 'gak', 'nggak', 'enggak', 'tidak',
  'kan', 'kok', 'emang', 'memang', 'pernah', 'dong', 'coba', 'bantu',
  'carikan', 'cari', 'tampilkan', 'sebutkan', 'jelaskan', 'gimana',
  'arsip', 'profil', 'menu', 'lihatnya', 'dimana', 'fitur', 'laporan',
  'bagaimana', 'kenapa', 'mengapa', 'apakah', 'ada', 'ngga', 'ga',
  // v3.46 — kata kalender bukan nama klien.
  'libur', 'cuti', 'bersama', 'tanggal', 'merah', 'kerja', 'masuk',
  'nasional', 'kalender', 'akhir', 'pekan', 'terdekat', 'berikutnya',
  'penjamin', 'penjaminnya', 'alamat', 'alamatnya', 'nomor', 'hp', 'telepon', 'hubungan', 'dimana',
  // v3.47 — kata layanan bukan nama klien ("klien pembimbingan
  // berakhir 2028 siapa" = daftar pengakhiran, bukan spesifik).
  'pembimbingan', 'bimbingan', 'pengawasan', 'pendampingan',
  'asesmen', 'persuratan', 'reintegrasi', 'diversi', 'anev',
  // v3.49 — kata pencabutan bukan nama klien.
  'pencabutan', 'dicabut', 'cabut', 'mencabut',
  // v3.51 — sapaan/panduan/layanan/sanjungan bukan nama
  // klien, supaya nama pendek polos ("rafa putra") dikenali
  // tanpa menelan "selamat pagi", "terima kasih", "keren
  // banget", "cara registrasi", "profil saya", dsb.
  'halo', 'hai', 'hei', 'selamat', 'pagi', 'siang', 'sore', 'malam',
  'permisi', 'assalamualaikum', 'waalaikumsalam', 'terima', 'kasih',
  'makasih', 'thanks', 'oke', 'ok', 'siap', 'baik', 'keren', 'hebat',
  'mantap', 'pintar', 'pinter', 'cantik', 'manis', 'bagus', 'banget',
  'gemas', 'imut', 'pandai', 'cerdas', 'juara', 'cara', 'alur',
  'langkah', 'arti', 'maksud', 'beda', 'perbedaan', 'identitas',
  'data', 'informasi', 'kasi', 'kasih', 'beri', 'klien', 'pk',
  'pembimbing', 'registrasi', 'sprint', 'surat', 'perintah',
  'keluar', 'statistik', 'agenda', 'beranda', 'monitoring', 'tpp',
  'orientasi', 'kartu', 'kerja', 'sosial', 'after', 'care', 'foto',
  'akun', 'password', 'login', 'petugas', 'pengguna', 'aplikasi',
  'sistem', 'bantuan', 'panduan', 'bapas', 'jakarta', 'barat',
  'elbar', 'januari', 'februari', 'maret', 'april', 'mei', 'juni',
  'juli', 'agustus', 'september', 'oktober', 'november', 'desember',
  'senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu', 'minggu',
  'pknya', 'statusnya', 'programnya', 'kedudukannya', 'layanannya',
  'berakhirnya', 'pembimbingnya', 'hpnya', 'nomornya', 'dia',
  // v3.77 — kata jadwal wajib lapor bukan nama klien.
  'jadwal', 'minggu', 'seminggu',
  // v4.66 — kata status bimbingan bukan nama klien.
  'aktif', 'belum', 'sudah', 'bimbingannya', 'pembimbingannya',
  'bimhigannya', 'bimhigan']);
function bersihNamaMonaV342(mentah) {
  if (!mentah) return null;
  let kata = String(mentah).trim().split(/\s+/).filter(Boolean);
  // Buang partikel akhir percakapan (dong/ya/gak/itu siapa...).
  while (kata.length && ['dong', 'ya', 'deh', 'nih', 'sih', 'gak',
    'nggak', 'enggak', 'tidak', 'kan', 'itu', 'ini', 'apa'].includes(kata[kata.length - 1])) {
    kata.pop();
  }
  if (!kata.length || kata.length > 6) return null;
  if (KATA_BUKAN_NAMA_MONA_V340.has(kata[0])) return null;
  // bin/binti dipertahankan untuk tampilan; kata lain yang
  // bukan nama (saya/berjalan/tahun...) menggugurkan tangkapan.
  if (kata.some(k => k !== 'bin' && k !== 'binti'
    && KATA_BUKAN_NAMA_MONA_V340.has(k))) return null;
  if (kata.some(k => /^\d+$/.test(k))) return null;
  if (kata[0] === 'bin' || kata[0] === 'binti') return null;
  return kata.map(k => (k === 'bin' || k === 'binti') ? k
    : k.replace(/^./, c => c.toUpperCase())).join(' ');
}
// v3.51 — nama pendek polos: pesan yang isinya nama orang
// saja, 2-4 kata inti (bin/binti + nama sesudahnya boleh,
// total maks 6 kata), bukan sapaan/panduan/layanan — kata
// bukan-nama di atas menggugurkannya. Laporan Fayhsa
// 24 Des 2026 10:51 WIB: "rafa putra" saja dijawab
// mengambang, padahal kliennya ada di caseload penanya.
function namaPendekMonaV351(pesan) {
  const t = String(pesan || '').toLowerCase()
    .replace(/[^a-z0-9' -]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!t) return null;
  const kata = t.split(' ');
  const idxBin = kata.findIndex(k => k === 'bin' || k === 'binti');
  const inti = idxBin >= 0 ? kata.slice(0, idxBin) : kata;
  if (inti.length < 2 || inti.length > 4) return null;
  if (idxBin >= 0 && (kata.length > 6 || idxBin === kata.length - 1)) return null;
  if (inti.some((k, i) => k.length < 2 && i !== 0)) return null;
  return bersihNamaMonaV342(t);
}
function namaDicariMonaV340(pesan) {
  pesan = normalisasiTypoMonaV466(pesan);
  let t = ' ' + String(pesan || '').toLowerCase()
    .replace(/[^a-z0-9' -]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  if (!t.trim()) return null;
  // Buang pembuka percakapan supaya tidak tertangkap nama.
  t = t.replace(/^\s*(halo|hai|hei|selamat (pagi|siang|sore|malam)|assalamualaikum|permisi|mona|coba( dong)?|aku mau nanya( dong)?|mau nanya( dong)?|nanya( dong)?|tolong( cek| lihat)?|cek(kan)?|lihat|info|dong|ya)\b[\s,]*/g, ' ');
  // v3.51 — "kasi/kasih/beri tau/tahu aku ..." pembuka minta
  // data, bukan bagian nama ("coba kasi tau aku identitas X").
  t = t.replace(/^\s*(kasi|kasih|beri)\s+(tau|tahu)(\s+(aku|saya))?\b[\s,]*/, ' ');
  const batas = '(?:itu|kapan|status|pk|pembimbing|wajib|program|kedudukan|layanan|berakhir|berakhirnya|ekspirasi|selesai|tenggat|deadline|jadwal|dong|ya|deh|nih|sih|gak|nggak|enggak|siapa|di|dimana|berapa|alamat|nomor|hp|telepon|penjamin|sudah|belum|aktif|bimbingan|bimbingannya|pembimbingan|pembimbingannya|gimana|bagaimana)';
  const pola = [
    // v4.66 — klien bernama + status bimbingan (termasuk
    // typo bimhigannya yang sudah dinormalisasi): "X sudah
    // aktif belum bimbingannya", "X aktif bimbingan belum",
    // "status bimbingan X gimana", "X bimbingannya gimana".
    // Nama generik (bimbingannya siapa saja) gugur di
    // bersihNama lewat kata bukan-nama.
    /^\s*(?:klien\s+|si\s+)?([a-z][a-z0-9' -]*?)\s+(?:sudah\s+)?aktif\s+(?:belum\s+)?(?:pem)?bimbingan(?:nya)?\b/,
    /^\s*(?:klien\s+|si\s+)?([a-z][a-z0-9' -]*?)\s+(?:sudah\s+)?(?:pem)?bimbingan(?:nya)?\s+(?:sudah\s+)?aktif\s+belum\b/,
    /^\s*(?:klien\s+|si\s+)?([a-z][a-z0-9' -]*?)\s+(?:pem)?bimbingan(?:nya)?\s+(?:gimana|bagaimana|statusnya)\b/,
    /\b(?:status\s+)?(?:pem)?bimbingan(?:nya)?\s+(?:klien\s+|si\s+)?([a-z][a-z0-9' -]*?)(?=\s+(?:gimana|bagaimana|dong|ya|deh|siapa)\b|\s*$)/,
    // v3.77 — nama sesudah frasa jadwal wajib lapor
    // (screenshot Fayhsa 25 Des 2026 17:32 WIB: "Kapan
    // jadwal wajib lapor awal purwadi?" dijawab daftar
    // wajib lapor hari ini, nama di akhir tidak dikenali).
    // Kata bukan-nama (hari/besok/minggu/berikutnya/tanggal)
    // menggugurkan tangkapan daftar generik di bersihNama.
    /\b(?:kapan\s+)?(?:jadwal\s+)?wajib\s+lapor(?:nya)?\s+(?:berikutnya\s+)?(?:klien\s+|si\s+)?([a-z][a-z0-9' -]*?)(?=\s+(?:kapan|tanggal\s+berapa|dong|ya|deh)\b|\s*$)/,
    /\b(?:kapan\s+)?jadwal\s+(?:klien\s+|si\s+)?([a-z][a-z0-9' -]*?)\s+wajib\s+lapor(?:nya)?\b/,
    // v3.46 — nama klien pada pertanyaan penjamin:
    // "penjamin si X siapa", "alamat penjamin X di mana",
    // "nomor HP penjamin klien X berapa", "siapa penjamin X".
    /\b(?:alamat|nomor\s+hp|no\.?\s*hp|telepon|hubungan)\s+penjamin(?:nya)?\s+(?:klien\s+|si\s+)?([a-z][a-z0-9' -]*?)(?=\s+(?:siapa|di\s+mana|dimana|berapa|dong|ya)\b|\s*$)/,
    /\bsiapa\s+penjamin(?:nya)?\s+(?:klien\s+|si\s+)?([a-z][a-z0-9' -]*?)(?=\s+(?:dong|ya|deh)\b|\s*$)/,
    /\bpenjamin(?:nya)?\s+(?:klien\s+|si\s+)?([a-z][a-z0-9' -]*?)(?=\s+(?:siapa|di\s+mana|dimana|berapa|alamat|nomor|hp|telepon|hubungan|dong|ya)\b|\s*$)/,
    // v3.42 — "kamu tau/kenal X gak", "tau X nggak".
    /\b(?:kamu\s+)?(?:tau|tahu|kenal|pernah\s+(?:tau|tahu|kenal|dengar))\s+(?:klien\s+|si\s+)?([a-z][a-z0-9' -]*?)(?=\s+(?:gak|nggak|enggak|tidak|kan|dong|ya)\b|\s*$)/,
    // v3.42 — "cek/lihat/info (klien) X dong".
    /\b(?:cek(?:kan)?|lihat|info|carikan|cari|tampilkan)\s+(?:klien\s+|si\s+)?([a-z][a-z0-9' -]*?)(?=\s+(?:dong|ya|deh|nih|sih|kapan|status|berakhir|berakhirnya)\b|\s*$)/,
    // v3.51 — "identitas/profil/data klien/info X" =
    // klien spesifik bernama (laporan Fayhsa 24 Des 2026
    // 10:51 WIB "coba kasi tau aku identitas yasin hambali"
    // dijawab mengambang). Kata bukan-nama menggugurkan
    // "profil saya", "data wajib lapor", "info libur".
    /\b(?:identitas|profil|data|info(?:rmasi)?)(?:nya)?\s+(?:klien\s+|si\s+)?([a-z][a-z0-9' -]*?)(?=\s+(?:dong|ya|deh|nih|sih|siapa|kapan|status|berakhir|berakhirnya|pk|wajib|program|kedudukan|layanan|dimana|berapa|alamat|nomor|hp|penjamin)\b|\s*$)/,
    new RegExp('\\b(?:si|klien bernama|nama klien|klien)\\s+([a-z][a-z0-9\' -]*?)(?=\\s+' + batas + '\\b|\\s*$)'),
    // v3.42 — "X itu siapa" / "X siapa".
    /^\s*([a-z][a-z0-9' -]*?)\s+(?:itu\s+siapa|siapa)\s*$/,
    new RegExp('^\\s*([a-z][a-z0-9\' -]*?)\\s+(?:kapan berakhir|berakhirnya kapan|kapan selesai|statusnya|pk-?nya|pembimbingnya|wajib lapor(?:nya)? kapan|programnya|kedudukannya|layanannya)\\b'),
    /\b(?:status|layanan|program|kedudukan|pk|pembimbing|bimbingan|pembimbingan)(?:nya)?\s+(?:klien\s+)?([a-z][a-z' -]*?)\s*$/,
    // v3.42 — nama polos + partikel ("cek X dong" sesudah
    // pembuka cek dibuang di atas).
    /^\s*([a-z][a-z0-9' -]*?)\s+(?:dong|ya|deh)\s*$/,
  ];
  for (const re of pola) {
    const m = t.match(re);
    if (!m) continue;
    const nama = bersihNamaMonaV342(m[1]);
    if (nama) return nama;
  }
  // v3.51 — nama pendek polos sesudah pembuka dibuang
  // ("rafa putra", "info rafa putra" -> "rafa putra").
  return namaPendekMonaV351(t);
}
function pertanyaanKlienSpesifikMonaV340(pesan) {
  pesan = normalisasiTypoMonaV466(pesan);
  const t = ' ' + String(pesan || '').toLowerCase().replace(/\s+/g, ' ').trim() + ' ';
  // v3.42 — menyebut nama klien saja sudah spesifik, walau
  // tanpa kata berakhir/status: "kamu tau X gak", "cek klien
  // X dong", "X itu siapa", "si X", "klien X". Penilaian/
  // keputusan hukum tetap bukan urusan Mona.
  if (/(layak|ditolak|disetujui|keputusan|nasihat|pasal|rekomendasi|sebaiknya)/.test(t)
    && !/(berakhir|status|wajib lapor|program|kedudukan|layanan|pk|pembimbing)/.test(t)) {
    return false;
  }
  const nama = namaDicariMonaV340(pesan);
  if (!nama) return false;
  if (/(berakhir|ekspirasi|selesai bimbingan|status|pk|pembimbing|wajib lapor|wajlap|program|kedudukan|layanan|tenggat|deadline|aktif|bimbingan|pembimbingan)/.test(t)) return true;
  // v3.51 — identitas/profil/data/info + nama, nama pendek
  // polos, dan nama + partikel percakapan = spesifik.
  if (namaPendekMonaV351(pesan)) return true;
  return /(tau|tahu|kenal|cek|lihat|info|informasi|identitas|profil|data|carikan|cari|tampilkan|siapa|dong|ya|deh|\bsi\s|\bklien\s)/.test(t);
}
// v3.40 — sapaan dijawab sapaan balik, bukan terima kasih
// sanjungan: "halo mona sayang" = halo + panggilan sayang,
// dijawab hangat sopan batasan wajar, tidak genit.
function jawabanSapaanMonaV340(pesan, adaRiwayat, opsi = {}) {
  // v3.70 — cadangan sapaan natural bervariasi sesuai peran
  // (Fayhsa 25 Des 2026 02:14 WIB: template lama baku dan
  // contoh "pknya siapa?" tidak perlu untuk PK). Jalur
  // utama sapaan adalah AI lokal di server; ini cadangan
  // bila model tidak bisa menjawab. Tidak menyebut
  // mekanisme internal/ingatan perangkat.
  return require('./obrolan-mona-v370').cadanganObrolanV370('sapaan', {
    sapaan: opsi.sapaan || 'Bapak/Ibu', peran: opsi.peran,
    adaRiwayat: !!adaRiwayat, indeks: opsi.indeks,
  });
}

// v3.46 — lingkup hari libur Mona (Fayhsa 24 Des 2026
// 03:34 WIB): Mona menjawab pertanyaan libur langsung dari
// kalender SKB existing yang sama dengan hitungan tenggat/
// wajib lapor/H-7 (hari-libur-skb-2026-2027.json, satu
// sumber; server menyerahkan daftar rincinya ke sini).
// Sabtu/Minggu + libur nasional + cuti bersama = non-kerja.
// Tahun di luar tabel dijawab jujur belum tercatat, tanggal
// libur tidak pernah dikarang.
const NAMA_HARI_MONA_V346 = ['Minggu', 'Senin', 'Selasa', 'Rabu',
  'Kamis', 'Jumat', 'Sabtu'];
function tanggalSahMonaV346(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso || ''))) return false;
  const d = new Date(iso + 'T00:00:00Z');
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso;
}
function geserHariMonaV346(iso, n) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function selisihHariMonaV346(dari, sampai) {
  return Math.round((new Date(sampai + 'T00:00:00Z')
    - new Date(dari + 'T00:00:00Z')) / 86400000);
}
function namaHariMonaV346(iso) {
  return NAMA_HARI_MONA_V346[new Date(iso + 'T00:00:00Z').getUTCDay()];
}
function fmtTanggalMonaV346(iso) {
  const bln = NAMA_BULAN_MONA_V335[Number(iso.slice(5, 7)) - 1]
    .replace(/^./, c => c.toUpperCase());
  return Number(iso.slice(8, 10)) + ' ' + bln + ' ' + iso.slice(0, 4);
}
function fmtHariTanggalMonaV346(iso) {
  return namaHariMonaV346(iso) + ', ' + fmtTanggalMonaV346(iso);
}
function labelJenisLiburMonaV346(jenis) {
  return jenis === 'cuti_bersama' ? 'Cuti bersama' : 'Libur nasional';
}
// Pertanyaan libur dikenali eksplisit supaya tidak menelan
// lingkup lain: "cuti bersyarat/menjelang bebas" (klien)
// BUKAN cuti bersama, "wajib lapor besok siapa" tetap wajib
// lapor, "tenggat berapa hari kerja" tetap tenggat.
function pertanyaanHariLiburMonaV346(pesan) {
  const t = ' ' + String(pesan || '').toLowerCase()
    .replace(/\s+/g, ' ').trim() + ' ';
  if (!t.trim()) return false;
  if (/(cuti bersyarat|cuti menjelang bebas)/.test(t)
    && !/(cuti bersama|hari libur|libur nasional|tanggal merah)/.test(t)) {
    return false;
  }
  if (/(wajib lapor|wajlap)/.test(t)
    && /(siapa|daftar|klien)/.test(t)) return false;
  if (/(klien|caseload)/.test(t)
    && !/(cuti bersama|hari libur|libur nasional|tanggal merah|daftar libur)/.test(t)) {
    return false;
  }
  if (/(tenggat|deadline|litmas)/.test(t)
    && !/(libur|cuti bersama|tanggal merah|masuk lagi)/.test(t)) return false;
  if (/(cuti bersama|hari libur|libur nasional|tanggal merah|kalender libur)/.test(t)) {
    return true;
  }
  if (/\blibur\b/.test(t)
    && /(hari ini|besok|lusa|kemarin|terdekat|berikutnya|kapan|daftar|bulan|tahun|tanggal|akhir pekan|minggu ini|minggu depan|tidak|nggak|gak|apa saja|mana saja|selanjutnya)/.test(t)) {
    return true;
  }
  if (/(masuk lagi|hari kerja berikutnya|kerja lagi kapan|kapan masuk|masuk kerja kapan)/.test(t)) {
    return true;
  }
  if (/(hari ini|besok|lusa)/.test(t)
    && /(masuk|kerja)\b/.test(t)
    && /(tidak|nggak|gak|bukan|\?)/.test(t)) return true;
  if (/(akhir pekan|sabtu|minggu)/.test(t)
    && /(libur|masuk|kerja)/.test(t)
    && /(ini|besok|depan|tidak|nggak|gak|kapan)/.test(t)) return true;
  return false;
}
function bulanTerakhirDisebutMonaV346(t) {
  let hasil = null;
  for (const m of t.matchAll(/\b(januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember)\b/g)) {
    hasil = NAMA_BULAN_MONA_V335.indexOf(m[1]) + 1;
  }
  return hasil;
}
function tahunTerakhirDisebutMonaV346(t) {
  let hasil = null;
  for (const m of t.matchAll(/\b((?:19|20)\d\d)\b/g)) hasil = Number(m[1]);
  return hasil;
}
// Tanggal spesifik yang disebut: hari ini/besok/lusa/kemarin,
// "25 Desember 2026", "25/12/2026", "2026-12-25", nama hari
// terdekat ("hari Jumat libur tidak"). Tanpa tahun = kejadian
// berikutnya yang belum lewat.
function tanggalDisebutMonaV346(t, hariIni) {
  if (/\bhari ini\b/.test(t)) return hariIni;
  if (/\bbesok\b/.test(t) && !/tahun besok|bulan besok/.test(t)) {
    return geserHariMonaV346(hariIni, 1);
  }
  if (/\blusa\b/.test(t)) return geserHariMonaV346(hariIni, 2);
  if (/\bkemarin\b/.test(t)) return geserHariMonaV346(hariIni, -1);
  let m = t.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
  if (m) {
    const iso = isoMonaV335(Number(m[1]), Number(m[2]), Number(m[3]));
    return tanggalSahMonaV346(iso) ? iso : null;
  }
  m = t.match(/\b(\d{1,2})[\/.\-](\d{1,2})[\/.\-]((?:19|20)\d\d)\b/);
  if (m) {
    const iso = isoMonaV335(Number(m[3]), Number(m[2]), Number(m[1]));
    return tanggalSahMonaV346(iso) ? iso : null;
  }
  m = t.match(/\b(\d{1,2})\s+(januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember)(?:\s+((?:19|20)\d\d))?\b/);
  if (m) {
    const bln = NAMA_BULAN_MONA_V335.indexOf(m[2]) + 1;
    let thn = m[3] ? Number(m[3]) : Number(hariIni.slice(0, 4));
    let iso = isoMonaV335(thn, bln, Number(m[1]));
    if (!tanggalSahMonaV346(iso)) return null;
    if (!m[3] && iso < hariIni) {
      thn += 1;
      iso = isoMonaV335(thn, bln, Number(m[1]));
      if (!tanggalSahMonaV346(iso)) return null;
    }
    return iso;
  }
  m = t.match(/\bhari (senin|selasa|rabu|kamis|jumat|sabtu|minggu)\b/);
  if (m && /(libur|masuk|kerja)/.test(t)) {
    const target = NAMA_HARI_MONA_V346
      .findIndex(h => h.toLowerCase() === m[1]);
    let iso = hariIni;
    while (new Date(iso + 'T00:00:00Z').getUTCDay() !== target) {
      iso = geserHariMonaV346(iso, 1);
    }
    return iso;
  }
  return null;
}
function catatanIsbatMonaV346(daftar) {
  const kena = (daftar || []).some(x =>
    /(idul fitri|idul adha|1 ramadan|awal ramadan)/i
      .test(String(x && x.keterangan || '')));
  return kena
    ? ' Catatan: tanggal Idul Fitri/Idul Adha/awal Ramadan bisa '
      + 'bergeser mengikuti keputusan resmi (sidang isbat) ya.'
    : '';
}
function jawabanHariLiburMonaV346(pesan, hariIni, daftarLibur) {
  const kini = tanggalSahMonaV346(hariIni) ? hariIni
    : new Date().toISOString().slice(0, 10);
  const t = ' ' + String(pesan || '').toLowerCase()
    .replace(/\s+/g, ' ').trim() + ' ';
  const semua = (Array.isArray(daftarLibur) ? daftarLibur : [])
    .filter(x => x && tanggalSahMonaV346(String(x.tanggal || '').slice(0, 10)))
    .map(x => ({ tanggal: String(x.tanggal).slice(0, 10),
      jenis: x.jenis === 'cuti_bersama' ? 'cuti_bersama' : 'libur_nasional',
      keterangan: String(x.keterangan || '').trim() }))
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  const perTanggal = new Map(semua.map(x => [x.tanggal, x]));
  const tahunTercatat = [...new Set(semua.map(x => Number(x.tanggal.slice(0, 4))))]
    .sort((a, b) => a - b);
  const rentangTercatat = tahunTercatat.length
    ? tahunTercatat[0] + '–' + tahunTercatat[tahunTercatat.length - 1]
    : '2026–2027';
  const hanyaCuti = /(cuti bersama)/.test(t)
    && !/(libur nasional|hari libur|tanggal merah)/.test(t);
  const adalahLiburSkb = (iso) => perTanggal.has(iso);
  const kalenderMona = statusKalender.buatKalenderKerja(semua,
    { tahunTercatatWajib: true });
  const hariKerja = (iso) => kalenderMona.adalahHariKerja(iso);
  const sebutEntri = (x) => fmtHariTanggalMonaV346(x.tanggal) + ' — '
    + labelJenisLiburMonaV346(x.jenis)
    + (x.keterangan ? ' ' + x.keterangan : '');
  const tabelDari = (daftar) => daftar.length ? {
    total: daftar.length,
    kolom: ['Tanggal', 'Hari', 'Jenis', 'Keterangan'],
    baris: daftar.slice(0, 31).map(x => [fmtTanggalMonaV346(x.tanggal),
      namaHariMonaV346(x.tanggal), labelJenisLiburMonaV346(x.jenis),
      x.keterangan || '-']),
  } : null;
  const selesai = (jawaban, tabel, pengantar, penutup) => ({
    fakta: jawaban, jawaban, tabel: tabel || null,
    pengantar: pengantar || jawaban, penutup: penutup || null,
  });

  // Hari kerja berikutnya / masuk lagi kapan.
  if (/(masuk lagi|hari kerja berikutnya|kerja lagi kapan|kapan masuk|masuk kerja kapan)/.test(t)) {
    const iso = kalenderMona.hariKerjaBerikutnya(kini);
    if (!iso) {
      return selesai('Baik, Bapak/Ibu. Kalender libur yang tercatat '
        + 'di Monalisa saat ini memuat ' + rentangTercatat + ', jadi '
        + 'hari kerja berikutnya sesudah rentang itu belum bisa aku '
        + 'pastikan dari kalender yang ada ya.');
    }
    const selisih = selisihHariMonaV346(kini, iso);
    return selesai('Baik, Bapak/Ibu. Hari kerja berikutnya adalah '
      + fmtHariTanggalMonaV346(iso) + ' (' + selisih + ' hari lagi '
      + 'dari hari ini, ' + fmtHariTanggalMonaV346(kini) + '). '
      + 'Sabtu, Minggu, libur nasional, dan cuti bersama di antaranya '
      + 'dihitung hari non-kerja ya.');
  }

  // Daftar periode: bulan/tahun disebut, bulan/tahun ini/depan,
  // atau daftar libur/cuti bersama secara umum.
  const blnDisebut = bulanTerakhirDisebutMonaV346(t);
  const thnDisebut = tahunTerakhirDisebutMonaV346(t);
  const mintaDaftar = /(daftar|apa saja|mana saja|kapan saja|semua|list)/.test(t)
    || (blnDisebut && !tanggalDisebutMonaV346(t, kini))
    || (thnDisebut && /(libur|cuti bersama|tanggal merah)/.test(t)
      && !tanggalDisebutMonaV346(t, kini))
    || /(bulan ini|bulan depan|bulan besok|tahun ini|tahun depan|tahun besok)/.test(t);
  if (mintaDaftar && !/(terdekat|berikutnya|selanjutnya)/.test(t)) {
    let daftar = semua.filter(x => !hanyaCuti || x.jenis === 'cuti_bersama');
    let labelPeriode = null;
    let thn = thnDisebut;
    let bln = blnDisebut;
    if (/tahun (depan|besok)/.test(t)) thn = Number(kini.slice(0, 4)) + 1;
    if (/tahun ini/.test(t)) thn = Number(kini.slice(0, 4));
    if (/bulan (depan|besok)/.test(t)) {
      bln = Number(kini.slice(5, 7)) + 1;
      thn = Number(kini.slice(0, 4)) + (bln > 12 ? 1 : 0);
      if (bln > 12) bln = 1;
    } else if (/bulan ini/.test(t)) {
      bln = Number(kini.slice(5, 7));
      if (!thn) thn = Number(kini.slice(0, 4));
    }
    if (bln && !thn) {
      thn = Number(kini.slice(0, 4));
      if (bln < Number(kini.slice(5, 7))) thn += 1;
    }
    if (bln || thn) {
      if (thn && !tahunTercatat.includes(thn)) {
        return selesai('Baik, Bapak/Ibu. Kalender libur yang tercatat '
          + 'di Monalisa saat ini memuat ' + rentangTercatat + ', jadi '
          + 'daftar libur nasional dan cuti bersama tahun ' + thn
          + ' belum tercatat dan belum bisa aku sampaikan ya. '
          + 'Sabtu dan Minggu tetap hari libur akhir pekan.');
      }
      daftar = daftar.filter(x =>
        (!thn || Number(x.tanggal.slice(0, 4)) === thn)
        && (!bln || Number(x.tanggal.slice(5, 7)) === bln));
      labelPeriode = bln
        ? NAMA_BULAN_MONA_V335[bln - 1].replace(/^./, c => c.toUpperCase())
          + ' ' + thn
        : 'tahun ' + thn;
    } else {
      // Daftar umum tanpa periode: yang akan datang terdekat.
      daftar = daftar.filter(x => x.tanggal > kini).slice(0, 10);
      labelPeriode = 'terdekat yang akan datang';
    }
    const sebutan = hanyaCuti ? 'cuti bersama' : 'hari libur';
    if (!daftar.length) {
      return selesai('Baik, Bapak/Ibu. Untuk ' + labelPeriode
        + ' tidak ada ' + sebutan + ' yang tercatat di kalender '
        + 'Monalisa ya. Sabtu dan Minggu tetap hari libur akhir pekan.');
    }
    const pengantar = 'Baik, Bapak/Ibu. Ini daftar ' + sebutan + ' '
      + labelPeriode + ' — ada ' + daftar.length + ' hari tercatat:';
    const penutup = (daftar.length > 31
        ? 'Ditampilkan 31 teratas dari ' + daftar.length + ' hari. ' : '')
      + 'Cuti bersama dihitung hari non-kerja, sama seperti hitungan '
      + 'tenggat dan wajib lapor di Monalisa.'
      + catatanIsbatMonaV346(daftar);
    const jawaban = pengantar + '\n'
      + daftar.slice(0, 31).map(x => '- ' + sebutEntri(x)).join('\n')
      + '\n' + penutup;
    return selesai(jawaban, tabelDari(daftar), pengantar, penutup);
  }

  // Libur/cuti bersama terdekat berikutnya (sesudah hari ini).
  if (/(terdekat|berikutnya|selanjutnya|kapan)/.test(t)
    && !tanggalDisebutMonaV346(t, kini)) {
    const berikut = semua.find(x => x.tanggal > kini
      && (!hanyaCuti || x.jenis === 'cuti_bersama'));
    if (!berikut) {
      return selesai('Baik, Bapak/Ibu. Kalender libur yang tercatat '
        + 'di Monalisa saat ini memuat ' + rentangTercatat + ' dan '
        + 'tidak ada lagi ' + (hanyaCuti ? 'cuti bersama' : 'libur nasional/cuti bersama')
        + ' sesudah hari ini di kalender itu, jadi yang berikutnya '
        + 'belum bisa aku pastikan ya. Sabtu dan Minggu tetap hari '
        + 'libur akhir pekan.');
    }
    const selisih = selisihHariMonaV346(kini, berikut.tanggal);
    return selesai('Baik, Bapak/Ibu. '
      + (hanyaCuti ? 'Cuti bersama' : 'Libur nasional/cuti bersama')
      + ' terdekat berikutnya adalah ' + sebutEntri(berikut)
      + ' — ' + selisih + ' hari lagi dari hari ini ('
      + fmtHariTanggalMonaV346(kini) + ').'
      + catatanIsbatMonaV346([berikut]));
  }

  // Tanggal tertentu (termasuk hari ini/besok/lusa/kemarin).
  const iso = tanggalDisebutMonaV346(t, kini) || kini;
  const entri = perTanggal.get(iso);
  const labelTanggal = fmtHariTanggalMonaV346(iso);
  if (entri) {
    return selesai('Baik, Bapak/Ibu. ' + labelTanggal + ' adalah '
      + labelJenisLiburMonaV346(entri.jenis).toLowerCase()
      + (entri.keterangan ? ' ' + entri.keterangan : '')
      + ', jadi hari non-kerja ya.'
      + catatanIsbatMonaV346([entri]));
  }
  if ([0, 6].includes(statusKalender.hariDalamMinggu(iso))) {
    return selesai('Baik, Bapak/Ibu. ' + labelTanggal
      + ' adalah hari libur akhir pekan (' + namaHariMonaV346(iso)
      + '), jadi hari non-kerja ya.');
  }
  if (!tahunTercatat.includes(Number(iso.slice(0, 4)))) {
    return selesai('Baik, Bapak/Ibu. ' + labelTanggal
      + ' bukan Sabtu/Minggu, tetapi kalender libur yang tercatat '
      + 'di Monalisa saat ini memuat ' + rentangTercatat + ', jadi '
      + 'libur nasional dan cuti bersama pada tanggal itu belum '
      + 'tercatat dan belum bisa aku pastikan ya.');
  }
  return selesai('Baik, Bapak/Ibu. ' + labelTanggal
    + ' adalah hari kerja biasa — bukan Sabtu/Minggu, libur '
    + 'nasional, maupun cuti bersama menurut kalender Monalisa ya.');
}

// v3.46 — penjamin klien bernama = data penjamin aktif
// (Fayhsa 24 Des 2026 03:35-03:36 WIB "Pake dong": nama +
// hubungan + alamat + nomor HP). Panduan umum penjamin
// tetap untuk pertanyaan cara/umum tanpa nama klien.
function pertanyaanPenjaminMonaV346(pesan) {
  const t = ' ' + String(pesan || '').toLowerCase()
    .replace(/\s+/g, ' ').trim() + ' ';
  if (!/(penjamin)/.test(t)) return false;
  if (/(cara|bagaimana|gimana|langkah|ganti|ubah|tambah|catat|input|daftar(kan)? penjamin|apa itu|itu apa)/.test(t)
    && !/(siapa|alamat|nomor|hp|telepon|hubungan|di mana|dimana|berapa)/.test(t)) {
    return false;
  }
  return !!namaDicariMonaV340(pesan);
}

// v4.66 — typo wajar seputar bimbingan (Fayhsa 29 Des 2026
// 23:53 WIB: "bimhigannya?" dijawab daftar kemampuan
// panjang) dinormalisasi sebelum klasifikasi, supaya maksud
// "bimbingannya" dikenali sebagai pertanyaan data caseload,
// bukan sapaan/bantuan. Hanya ejaan kata bimbingan yang
// diluruskan; nama klien tidak disentuh.
function normalisasiTypoMonaV466(pesan) {
  return String(pesan || '')
    .replace(/\b(pem)?bimhigan(nya|ku|mu)?\b/gi, '$1bimbingan$2')
    .replace(/\b(pem)?bimhingan(nya|ku|mu)?\b/gi, '$1bimbingan$2')
    .replace(/\b(pem)?bimbign(an|annya|anku|anmu)?\b/gi, '$1bimbingan$2')
    .replace(/\b(pem)?bimibngan(nya|ku|mu)?\b/gi, '$1bimbingan$2');
}
// v4.66 — sapaan/bantuan Mona ringkas: tidak lagi daftar
// kemampuan panjang. Cukup sapa + tanya mau cek apa, dengan
// dua contoh pendek sesuai peran.
function jawabanBantuanMonaV466(user) {
  const contoh = user && user.peran === 'PK'
    ? '"bimbingannya siapa saja?" atau "siapa yang wajib lapor minggu ini?"'
    : '"klien Aktif Bimbingan siapa saja?" atau "siapa yang wajib lapor minggu ini?"';
  return 'Halo, Bapak/Ibu. Aku Mona, siap bantu cek data sesuai '
    + 'hak aksesmu. Mau cek apa? Coba tanya ' + contoh
    + ' — atau sebut nama kliennya, langsung aku cekkan ya.';
}

// Klasifikasi pertanyaan bebas ke lingkup Mona. Kata kunci
// bahasa sehari-hari petugas; yang tidak dikenali = null
// (di luar lingkup, ditolak sopan oleh server).
function klasifikasikanMonaV319(pesan) {
  pesan = normalisasiTypoMonaV466(pesan);
  const t = ' ' + String(pesan || '').toLowerCase().replace(/\s+/g, ' ').trim() + ' ';
  if (!t.trim()) return null;
  // v3.30 — pertanyaan cara pakai (panduan) dikenali sebelum
  // lingkup data, supaya "wajib lapor bagaimana caranya" tidak
  // dijawab daftar data dan "cara buat Litmas" tidak ditolak.
  const tanyaCara = /(cara|bagaimana|gimana|langkah|alur|untuk apa|apa itu|itu apa|dimana|di mana|menu apa)/.test(t);
  // v3.47 — pertanyaan DATA tidak boleh tertelan panduan
  // (laporan Fayhsa 24 Des 2026 09:10 WIB: "klien aktif
  // bimbingan yang berakhir tahun depan siapa aja?" dijawab
  // panduan pembimbingan). Penanda data (tanpa "kapan":
  // "KUHP baru berlaku kapan" tetap panduan) + layanan =
  // lingkup datanya di bawah, bukan panduan-*.
  const penandaDataMonaV347 = /(siapa|daftar|berapa|berakhir|pengakhiran|\btahun\b|berjalan|belum|jadwal)/.test(t);
  // v3.40 — sapaan murni (termasuk "halo mona sayang")
  // dijawab sapaan balik, bukan sanjungan/terima kasih.
  if (/^\s*(halo|hai|hei|selamat (pagi|siang|sore|malam)|assalamu\w*|permisi)\b/.test(t)
    && !/(klien|litmas|tenggat|deadline|wajib lapor|wajlap|berakhir|pengakhiran|registrasi|sprint|asesmen|sidang|anev|status|program|kedudukan|layanan|cara|bagaimana|gimana|libur|cuti bersama|tanggal merah|masuk lagi)/.test(t)) {
    return 'sapaan';
  }
  if (/^\s*mona( sayang)?\s*$/.test(t)) return 'sapaan';
  // v3.70 — semangat/pamitan malam = obrolan ringan nyambung
  // pesan terakhir (bukti Fayhsa 25 Des 2026 02:28 WIB dua
  // pesan beda dibalas template pengalihan yang sama persis).
  if (/(semangat|tidur aja|tidur dulu|istirahat dulu|dah malem|udah malem|dah malam|udah malam|pamitan|duluan ya|selamat istirahat)/.test(t)
    && !/(klien|litmas|tenggat|deadline|wajib lapor|berakhir|registrasi|sprint|asesmen|sidang|anev)/.test(t)) {
    return 'sapaan';
  }
  // v3.46 — pertanyaan hari libur/cuti bersama dari kalender
  // SKB existing, sebelum panduan/nama klien supaya "besok
  // libur tidak" dan "cuti bersama berikutnya kapan" dijawab
  // datanya; tabrakan kata cuti dijaga di pemeriksanya.
  if (pertanyaanHariLiburMonaV346(pesan)) return 'hari-libur';
  // v3.46 — penjamin + nama klien = data penjamin aktif,
  // sebelum klien-spesifik/panduan penjamin umum.
  if (pertanyaanPenjaminMonaV346(pesan)) return 'penjamin-klien';
  // v3.42 — nama klien disebut = spesifik, sebelum panduan/
  // bantuan/data-ambigu/ayun luar Monalisa.
  if (pertanyaanKlienSpesifikMonaV340(pesan)) return 'klien-spesifik';
  // v3.44 — H-7/H-3/H-1/H+7/"h minus 7" = klien berakhir
  // dalam rentang hari itu (Fayhsa 24 Des 2026 03:17 WIB
  // "wow yang h-7 siapa aja pknya ?" dijawab ambigu nama
  // ber-H). Kata wow/sanjungan pembuka tidak mengalihkan
  // intent data; konteks tenggat Litmas tetap tenggat.
  if (/\bh\s*(?:[-+]|minus|plus)\s*\d{1,3}\b/.test(t)
    && !/(litmas|tenggat|deadline)/.test(t)) return 'pengakhiran';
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
  // v3.35 — wawasan luas Bapas/pemasyarakatan/PK sebagai
  // panduan server terkunci; sinonim/singkatan dikenali.
  if (/(kuhp|kuhap|undang undang baru|uu baru|pidana kerja sosial|kerja sosial)/.test(t)
    && (tanyaCara || /(\bapa\b|garis besar|berlaku|jelaskan)/.test(t)) && !penandaDataMonaV347) return 'panduan-kuhp';
  if (/(reintegrasi|pembebasan bersyarat|cuti bersyarat|cuti menjelang bebas|asimilasi|\bpb\b|\bcb\b|\bcmb\b)/.test(t)
    && (tanyaCara || /(\bapa\b|arti|maksud|jelaskan|beda|perbedaan)/.test(t))
    && !penandaDataMonaV347
    && !/(layak|pasal|keputusan|ditolak|disetujui|rekomendasi)/.test(t)) return 'panduan-reintegrasi';
  if (/(pengawasan)/.test(t) && (tanyaCara || /(\bapa\b|arti|jelaskan)/.test(t)) && !penandaDataMonaV347) return 'panduan-pengawasan';
  if (/(pendampingan|diversi|keadilan restoratif)/.test(t)
    && (tanyaCara || /(\bapa\b|arti|jelaskan|beda|perbedaan)/.test(t)) && !penandaDataMonaV347) return 'panduan-pendampingan';
  // v3.49 — pencabutan (laporan Fayhsa 24 Des 2026 09:39
  // WIB: "ada yang pencabutan belum klien saya?" dijawab
  // ringkasan caseload). Panduan murni tetap panduan;
  // pertanyaan data pencabutan masuk lingkup datanya,
  // sebelum panduan pembimbingan/pengakhiran generik.
  if (/(pencabutan|dicabut|mencabut)/.test(t)
    && (tanyaCara || /(\bapa\b|arti|jelaskan|beda|perbedaan)/.test(t))
    && !/(siapa|daftar|berapa|belum|klien saya|klien aku|caseload|tahun)/.test(t)) return 'panduan-pencabutan';
  if (/(pencabutan|dicabut|belum dicabut|belum diakhiri)/.test(t)) return 'pencabutan';
  // v4.66 — "bimbingannya?" (termasuk typo bimhigannya)
  // dan "bimbingan saya siapa saja" = data klien Aktif
  // Bimbingan caseload penanya, bukan bantuan/panduan.
  // Panduan murni (apa itu/cara pembimbingan) tetap di bawah.
  if (/(^|\s)(pem)?bimbingan(nya|ku|mu)?(\s|\?|$)/.test(t)
    && !/(apa itu|itu apa|arti|jelaskan|beda|perbedaan|cara|langkah|alur|berakhir|pengakhiran|ekspirasi|wajib lapor|tenggat|deadline|pencabutan|dicabut)/.test(t)
    && (/(nya|ku|mu|saya|aku|siapa|daftar|berapa|cek|lihat|tampilkan|gimana|bagaimana|\?)/.test(t)
      || t.trim().split(/\s+/).length <= 3)) return 'klien-berjalan';
  if (/(pembimbingan|bimbingan klien|klien aktif bimbingan)/.test(t)
    && (tanyaCara || /(\bapa\b|arti|jelaskan|beda|perbedaan)/.test(t)) && !penandaDataMonaV347) return 'panduan-pembimbingan';
  if (/(persuratan|surat keluar|buku surat|klasifikasi surat|nomor surat)/.test(t)
    && (tanyaCara || /(\bapa\b|arti|jelaskan|format)/.test(t)) && !penandaDataMonaV347) return 'panduan-persuratan';
  if (/(asesmen|risiko|kriminogenik|ispn|rri)/.test(t)
    && (tanyaCara || /(\bapa\b|arti|jelaskan|beda|perbedaan)/.test(t)) && !penandaDataMonaV347) return 'panduan-asesmen';
  if (/(wajib lapor|wajlap)/.test(t)
    && /(apa itu|itu apa|arti|jelaskan)/.test(t)
    && !/(siapa|kapan|hari ini|besok|minggu)/.test(t)) return 'panduan-wajlap';
  // v3.40 — antisipasi pertanyaan terkait Monalisa seluasnya:
  // menu/fitur Bapas dijawab panduan/bantuan, jangan nyerah.
  if (/(penjamin)/.test(t) && (tanyaCara || /(\bapa\b|ganti|ubah|dimana|di mana)/.test(t)) && !/(siapa|daftar|berapa|berakhir|pengakhiran|\btahun\b)/.test(t)) return 'panduan-penjamin';
  if (/(izin|bepergian|luar negeri)/.test(t) && (tanyaCara || /(\bapa\b|ajukan|proses|dimana|di mana)/.test(t)) && !penandaDataMonaV347) return 'panduan-izin';
  if (/(arsip|berakhir — arsip|laporan|rekap|monitoring|statistik|agenda|beranda|peta sebaran)/.test(t)
    && (tanyaCara || /(\bapa\b|dimana|di mana|lihat|cek|tampilkan)/.test(t)) && !/(siapa|daftar|berapa|\btahun\b)/.test(t)) return 'panduan-arsip';
  if (/(password|login|masuk aplikasi|verifikasi 2|2fa|hak akses|profil saya|akun saya|username|nip)/.test(t)) return 'panduan-akun';
  if (/(srikandi|google docs|konsep surat|whatsapp|pengingat|email|fonnte|orientasi|kartu pembimbingan|kerja sosial|after care|foto klien|profil klien|daftar klien|\bmenu\b|\bfitur\b|monalisa)/.test(t)
    && (tanyaCara || /(\bapa\b|dimana|di mana|bisa|cek|lihat|tampilkan|kirim|unggah|upload)/.test(t)) && !penandaDataMonaV347) return 'bantuan';
  // v3.40 — nama klien + berakhir/status/PK/wajlap/program =
  // spesifik klien itu, bukan rentang generik 30 hari.
  if (pertanyaanKlienSpesifikMonaV340(pesan)) return 'klien-spesifik';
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
  if (/(seminggu lagi|seminggu ke depan|7 hari ke depan|tujuh hari ke depan)/.test(t)
    && /(berakhir|pengakhiran|pk-?nya|siapa|klien)/.test(t)
    && !/(litmas|tenggat|deadline|wajib lapor|wajlap)/.test(t)) return 'pengakhiran';
  if (/(tenggat|deadline|jatuh tempo|batas waktu|terlambat|lewat waktu|h-3|h-1)/.test(t)
    && /(litmas|tugas|saya|mendekati|dekat|lewat)/.test(t)) return 'tenggat';
  if (/(wajib lapor|wajlap)/.test(t)
    && /(minggu|seminggu|7 hari|tujuh hari)/.test(t)) return 'wajlap-minggu';
  if (/(wajib lapor|wajlap|lapor besok|lapor hari ini)/.test(t)) return 'wajlap';
  // v3.35 — data pengguna dijawab detail, jangan menyerah:
  // klien sudah berakhir/arsip, jadwal Sidang TPP pengguna,
  // tugas pengguna, status layanan klien tertentu.
  if (/(sudah berakhir|telah berakhir|berakhir tahun lalu|arsip klien|klien arsip)/.test(t)) return 'klien-berakhir';
  if (/(sidang tpp|sidang)/.test(t) && /(jadwal|kapan|besok|hari ini|minggu|bulan|tahun|saya|daftar|peserta)/.test(t)) return 'sidang-saya';
  if (/(tugas saya|tugas berikutnya|daftar tugas|tugas yang|pekerjaan saya)/.test(t)) return 'tugas-saya';
  if (/(status layanan|layanan klien|layanan apa|program klien|kedudukan klien)/.test(t)) return 'klien-spesifik';
  if (/(pengakhiran|berakhir|ekspirasi|h-7|pemberitahuan.*akhir|selesai bimbingan)/.test(t)) return 'pengakhiran';
  // v3.35 — "klien tahun 2027" cukup dikenali pengakhiran
  // walau kata berakhir tidak disebut.
  if (/\btahun\s+(19|20)\d\d\b/.test(t) && /(klien|caseload|selesai)/.test(t)) return 'pengakhiran';
  if (/(anak|dewasa)/.test(t) && /(klien|berapa|jumlah|caseload)/.test(t)) return 'anak-dewasa';
  if (/(litmas)/.test(t) && /(siapa|daftar|apa saja)/.test(t)) return 'litmas-berjalan';
  if (/(litmas berjalan)/.test(t) && !/(berapa|jumlah)/.test(t)) return 'litmas-berjalan';
  if (/(berapa|jumlah)/.test(t) && /(klien|caseload|litmas|tugas)/.test(t)
    && !/(siapa|daftar|apa saja)/.test(t)) return 'beban';
  // v3.47 — data layanan tanpa lingkup daftar khusus
  // (asesmen/pendampingan/pengawasan siapa saja) jangan
  // dijawab daftar klien berjalan yang tidak ditanyakan;
  // tanya balik spesifiknya (data-ambigu), bukan panduan.
  if (/(asesmen|pendampingan|pengawasan)/.test(t)
    && /(siapa|daftar|berapa|belum|berjalan)/.test(t)
    && !/(berakhir|pengakhiran)/.test(t)) return 'data-ambigu';
  if (/(klien|caseload)/.test(t)
    && /(berjalan|aktif|siapa|daftar|seluruh|semua)/.test(t)
    && !(/^(\s)*(berapa|jumlah)/.test(t) && !/(siapa|daftar)/.test(t))) return 'klien-berjalan';
  if (/(beban|caseload|berapa klien|jumlah klien|klien saya|klien aktif|litmas berjalan|tugas saya|tugas berikutnya|ringkasan|rekap saya)/.test(t)) return 'beban';
  if (/(litmas)/.test(t) && /(saya|berjalan|mendekati|dekat|berapa)/.test(t)) return 'tenggat';
  // v3.35 — batasan wajar (Fayhsa 02:10 WIB): pribadi/
  // romantis/rayuan diarahkan halus ke bantuan Monalisa.
  if (/(cinta|sayangku|pacar|menikah|nikah deng|jadian|kencan|ketemuan|bertemu di luar|kirim foto|foto kamu|nomor (hp|telepon|wa) kamu|alamat rumah(mu| kamu)|umur kamu|usia kamu|kamu manusia|manusia atau (robot|ai)|punya perasaan|perasaan kamu|merasa (sedih|senang|bahagia)|rindu|kangen kamu|cium|peluk)/.test(t)
    && !/(klien|litmas|tenggat|wajib lapor|berakhir|pengakhiran)/.test(t)) {
    return 'batasan';
  }
  // v3.35 — sanjungan/pujian/terima kasih dijawab ramah,
  // tidak jatuh ke di luar cakupan (Fayhsa 02:09 WIB).
  if (/(pinter|pintar|hebat|keren|bagus banget|bagus sekali|mantap|luar biasa|cantik|manis|baik banget|membantu banget|terima kasih|makasih|thanks|thank you|sayang|gemas|imut|pandai|cerdas|gercep|sat set|top banget|juara)/.test(t)
    && !/(klien|litmas|tenggat|wajib lapor|berakhir|pengakhiran|registrasi|sprint|asesmen|sidang|anev)/.test(t)) {
    return 'sanjungan';
  }
  if (/(klien|data|jadwal|status|caseload|litmas|tugas|sidang|layanan|pendampingan|pengawasan|asesmen|penjamin|pembimbingan)/.test(t)
    && /(saya|aku|gimana|bagaimana|berapa|siapa|kapan|apa saja|cek|lihat|tampilkan|info)/.test(t)) {
    return 'data-ambigu';
  }
  if (/^\s*(halo|hai|hei|selamat|assalamu|permisi|mona|bantu|bantuan|bisa apa|apa saja|menu|fitur|oke|ok|siap|baik)\b/.test(t)
    || /(bisa bantu|bantu apa|apa yang bisa|kamu bisa)/.test(t)) return 'bantuan';
  // v3.40 — dua kategori (Fayhsa 02:37 WIB): terkait
  // Monalisa dijawab detail di atas; di luar itu diayun
  // mengikuti alur sebentar lalu diarahkan ke Monalisa,
  // jangan kaku menolak. Hukum/keputusan tetap null/batasan.
  return 'luar-monalisa';
}

// v3.35 — jawaban sanjungan: ramah sopan seperti perempuan,
// variasi wajar tidak berlebihan, lalu tawarkan bantuan
// berikutnya. Dipilih bergilir dari isi pesan supaya tidak
// monoton, tetap jawaban server pasti (tanpa model).
const JAWABAN_SANJUNGAN_MONA_V335 = [
  'Terima kasih banyak, Bapak/Ibu. Silakan tanya lagi kapan pun Bapak/Ibu perlu, saya siap membantu memeriksa data atau menjelaskan cara pakai Monalisa.',
  'Terima kasih banyak, Bapak/Ibu. Ada lagi yang ingin Bapak/Ibu periksa? Wajib lapor, tenggat Litmas, atau klien yang berakhir, silakan sebut saja ya.',
  'Terima kasih banyak, Bapak/Ibu. Bila nanti ada data yang ingin dicek atau menu yang ingin ditanyakan, silakan tanya saya lagi ya.',
  'Terima kasih, Bapak/Ibu. Silakan lanjutkan pertanyaannya seputar data dan cara pakai Monalisa, saya bantu periksa ya.',
];
function jawabanSanjunganMonaV335(pesan) {
  const t = String(pesan || '');
  let h = 0;
  for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0;
  return JAWABAN_SANJUNGAN_MONA_V335[h % JAWABAN_SANJUNGAN_MONA_V335.length];
}

// v3.35 — batasan wajar Mona: asisten kerja Bapas, bukan
// manusia, tidak mengaku perasaan; rayuan/pribadi diarahkan
// halus kembali ke bantuan Monalisa.
function jawabanBatasanMonaV335(pesan) {
  return 'Terima kasih, Bapak/Ibu. Saya Mona, asisten kerja Bapas di Monalisa, jadi saya membantu seputar data sesuai hak akses Bapak/Ibu dan cara pakai Monalisa saja ya. '
    + 'Silakan tanyakan misalnya wajib lapor hari ini, tenggat Litmas, klien yang berakhir tahun depan, atau cara memakai menu tertentu — dengan senang hati saya bantu periksa. '
    + 'Untuk penilaian dan keputusan hukum, tetap petugas dan pejabat berwenang yang memutuskan.';
}

function jawabanDataAmbiguMonaV335() {
  return 'Baik, Bapak/Ibu, saya bantu periksa datanya. Supaya tepat, Bapak/Ibu maksud yang mana ya: '
    + '(1) klien berjalan/Aktif Bimbingan, (2) klien yang berakhir pada tahun atau bulan tertentu, '
    + '(3) wajib lapor hari ini/besok/minggu ini, (4) tenggat Litmas, (5) jadwal Sidang TPP, '
    + '(6) tugas Bapak/Ibu, atau (7) status layanan klien tertentu? '
    + 'Sebutkan nama kliennya atau rentangnya (misalnya "berakhir tahun 2027") ya, Bapak/Ibu, langsung saya cekkan detailnya.';
}

// v3.35 — sapaan menyesuaikan pengguna login (Fayhsa 02:11
// WIB "jangan bapak/ibu kalo itu bapak ya bapak kalo ibu ya
// ibu"): laki-laki Bapak, perempuan Ibu, dari jenis kelamin
// pegawai tercatat; tidak tercatat = sapa nama saja, tidak
// menebak dari nama.
function sapaanMonaV335(user) {
  const jk = user && String(user.jenis_kelamin || '').toUpperCase();
  if (jk === 'L') return 'Bapak';
  if (jk === 'P') return 'Ibu';
  const nama = user && String(user.nama || '').trim();
  return nama || 'Bapak/Ibu';
}
function terapkanSapaanMonaV335(teks, user) {
  if (typeof teks !== 'string') return teks;
  // v3.42 — Mona pakai aku/kamu (Fayhsa 24 Des 2026): sapaan
  // Bapak/Ibu/nama di awal boleh tetap, sesudahnya pengguna
  // disapa kamu dan Mona menyebut dirinya aku — sopan akrab
  // agak gaul, tidak kaku. Nama menu (Tugas Saya, Profil
  // Saya, Masukan Saya, Fungsi Saya) tidak diubah.
  let hasil = teks
    .split('Tugas Saya').join('\u0001TUGAS\u0001')
    .split('Profil Saya').join('\u0001PROFIL\u0001')
    .split('Masukan Saya').join('\u0001MASUKAN\u0001')
    .split('Fungsi Saya').join('\u0001FUNGSI\u0001');
  // v3.47 — penutup panduan "... ya, Bapak/Ibu." sesudah
  // sapaan awal + aku-kamu terbaca janggal ("ya, kamu");
  // penutupnya cukup "ya." (isi panduan tidak berubah).
  hasil = hasil.replace(/ya, Bapak\/Ibu\./g, 'ya.');
  let pertama = true;
  hasil = hasil.replace(/Bapak\/Ibu/g, () => {
    if (pertama) { pertama = false; return sapaanMonaV335(user); }
    return 'kamu';
  });
  hasil = hasil.replace(/\bSaya\b/g, 'Aku').replace(/\bsaya\b/g, 'aku');
  return hasil
    .split('\u0001TUGAS\u0001').join('Tugas Saya')
    .split('\u0001PROFIL\u0001').join('Profil Saya')
    .split('\u0001MASUKAN\u0001').join('Masukan Saya')
    .split('\u0001FUNGSI\u0001').join('Fungsi Saya');
}

// v3.35 — rentang pengakhiran dari pertanyaan (Fayhsa 24 Des
// 2026 02:08 WIB: "klien aku yang berakhir tahun besok ?"
// dijawab hanya 30 hari, koreksi "bukan tahun 2027 maksudnya"
// ditolak di luar cakupan). Rentang dihitung server dari
// tanggal hari ini Monalisa; tanpa rentang = terdekat 30 hari.
const NAMA_BULAN_MONA_V335 = ['januari', 'februari', 'maret', 'april', 'mei',
  'juni', 'juli', 'agustus', 'september', 'oktober', 'november', 'desember'];
function isoMonaV335(thn, bln, tgl) {
  return thn + '-' + String(bln).padStart(2, '0') + '-'
    + String(tgl).padStart(2, '0');
}
function akhirBulanMonaV335(thn, bln) {
  return new Date(Date.UTC(thn, bln, 0)).getUTCDate();
}
function geserHariMonaV335(iso, n) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function rentangPengakhiranMonaV335(pesan, hariIni) {
  const t = ' ' + String(pesan || '').toLowerCase().replace(/\s+/g, ' ').trim() + ' ';
  const kini = /^\d{4}-\d{2}-\d{2}$/.test(String(hariIni || ''))
    ? String(hariIni) : new Date().toISOString().slice(0, 10);
  const thnKini = Number(kini.slice(0, 4));
  const blnKini = Number(kini.slice(5, 7));
  const rentangTahun = (thn) => ({
    jenis: 'tahun', mulai: isoMonaV335(thn, 1, 1),
    selesai: isoMonaV335(thn, 12, 31), label: 'pada tahun ' + thn,
  });
  // Bulan tertentu (dengan/tanpa tahun) sebelum tahun polos,
  // supaya "januari 2027" tidak tertangkap sebagai tahun saja.
  const idxBulan = NAMA_BULAN_MONA_V335.findIndex(b =>
    new RegExp('\\b' + b + '\\b').test(t));
  if (idxBulan >= 0) {
    const bln = idxBulan + 1;
    const mThn = t.match(/\btahun\s+((?:19|20)\d\d)\b/)
      || t.match(new RegExp('\\b' + NAMA_BULAN_MONA_V335[idxBulan]
        + '\\s+((?:19|20)\\d\\d)\\b'));
    let thn = mThn ? Number(mThn[1]) : thnKini;
    if (!mThn && bln < blnKini) thn = thnKini + 1;
    if (/tahun (besok|depan)/.test(t)) thn = thnKini + 1;
    const namaBulan = NAMA_BULAN_MONA_V335[idxBulan]
      .replace(/^./, c => c.toUpperCase());
    return { jenis: 'bulan', mulai: isoMonaV335(thn, bln, 1),
      selesai: isoMonaV335(thn, bln, akhirBulanMonaV335(thn, bln)),
      label: 'pada ' + namaBulan + ' ' + thn };
  }
  if (/bulan (besok|depan)/.test(t)) {
    const thn = blnKini === 12 ? thnKini + 1 : thnKini;
    const bln = blnKini === 12 ? 1 : blnKini + 1;
    const namaBulan = NAMA_BULAN_MONA_V335[bln - 1]
      .replace(/^./, c => c.toUpperCase());
    return { jenis: 'bulan', mulai: isoMonaV335(thn, bln, 1),
      selesai: isoMonaV335(thn, bln, akhirBulanMonaV335(thn, bln)),
      label: 'pada ' + namaBulan + ' ' + thn };
  }
  if (/bulan ini/.test(t)) {
    const namaBulan = NAMA_BULAN_MONA_V335[blnKini - 1]
      .replace(/^./, c => c.toUpperCase());
    return { jenis: 'bulan', mulai: kini,
      selesai: isoMonaV335(thnKini, blnKini, akhirBulanMonaV335(thnKini, blnKini)),
      label: 'pada ' + namaBulan + ' ' + thnKini };
  }
  if (/tahun (besok|depan)/.test(t)) return rentangTahun(thnKini + 1);
  if (/tahun (lalu|kemarin)/.test(t)) return rentangTahun(thnKini - 1);
  if (/tahun ini/.test(t)) {
    return { jenis: 'tahun', mulai: kini,
      selesai: isoMonaV335(thnKini, 12, 31), label: 'pada tahun ' + thnKini };
  }
  // v3.45 — koreksi "bukan tahun 2027 maksudnya tahun
  // 2028": tahun terakhir yang dimaksud yang berlaku.
  const semuaTahun = [...t.matchAll(/\btahun\s+((?:19|20)\d\d)\b/g)];
  const mTahun = (semuaTahun.length
      ? semuaTahun[semuaTahun.length - 1] : null)
    || t.match(/\b((?:19|20)\d\d)\b/);
  if (mTahun && /(tahun|klien|berakhir|pengakhiran|maksud)/.test(t)) {
    return rentangTahun(Number(mTahun[1]));
  }
  // v3.44 — H-7/H-3/H-1/H+7 dan "h minus 7" = berakhir
  // dalam N hari ke depan; seminggu lagi = 7 hari.
  const mH = t.match(/\bh\s*([-+])\s*(\d{1,3})\b/)
    || t.match(/\bh\s+(minus|plus)\s+(\d{1,3})\b/);
  if (mH) {
    const n = Math.min(366, Math.max(1, Number(mH[2])));
    const tanda = (mH[1] === '+' || mH[1] === 'plus') ? '+' : '-';
    return { jenis: 'hari', mulai: kini, selesai: geserHariMonaV335(kini, n),
      label: 'dalam ' + n + ' hari ke depan (H' + tanda + n + ')' };
  }
  if (/(seminggu lagi|seminggu ke depan|tujuh hari ke depan)/.test(t)) {
    return { jenis: 'hari', mulai: kini, selesai: geserHariMonaV335(kini, 7),
      label: 'dalam 7 hari ke depan' };
  }
  const mHari = t.match(/\b(\d{1,3})\s*hari\b/);
  if (mHari) {
    const n = Math.min(366, Math.max(1, Number(mHari[1])));
    return { jenis: 'hari', mulai: kini, selesai: geserHariMonaV335(kini, n),
      label: 'dalam ' + n + ' hari ke depan' };
  }
  const mBulanN = t.match(/\b(\d{1,2})\s*bulan\b/);
  if (mBulanN) {
    const n = Math.min(12, Math.max(1, Number(mBulanN[1])));
    return { jenis: 'hari', mulai: kini,
      selesai: geserHariMonaV335(kini, n * 30),
      label: 'dalam ' + n + ' bulan ke depan' };
  }
  return { jenis: 'terdekat', mulai: kini,
    selesai: geserHariMonaV335(kini, 30),
    label: 'dalam 30 hari ke depan' };
}
// Koreksi lanjutan dalam sesi panel yang sama: "bukan tahun
// 2027 maksudnya" sesudah pertanyaan pengakhiran dipahami
// sebagai pengakhiran tahun itu; tanpa riwayat pun tahun +
// berakhir/klien sudah dikenali klasifikasi biasa.
function lingkupDenganKonteksMonaV335(pesan, riwayat) {
  const langsung = klasifikasikanMonaV319(pesan);
  if (langsung && langsung !== 'luar-monalisa') return langsung;
  const t = String(pesan || '').toLowerCase();
  const koreksi = /(maksud|bukan|yang|tahun|bulan)/.test(t)
    && /(tahun\s+(19|20)\d\d|tahun (besok|depan|ini)|bulan (besok|depan|ini)|\b(januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember)\b|\d{1,3}\s*hari)/.test(t);
  if (!koreksi) return langsung;
  const daftar = Array.isArray(riwayat) ? riwayat : [];
  for (let i = daftar.length - 1; i >= 0; i--) {
    const lama = typeof daftar[i] === 'string' ? daftar[i]
      : daftar[i] && daftar[i].teks;
    if (lama && klasifikasikanMonaV319(lama) === 'pengakhiran') {
      return 'pengakhiran';
    }
  }
  return langsung;
}


// v3.45 — ingatan konteks Mona (Fayhsa 24 Des 2026
// 03:19-03:20 WIB): pertanyaan lanjutan pendek dijawab
// nyambung dari intent terakhir — rentang, nama klien,
// daftar terakhir, kategori — dan koreksi pengguna
// dipahami. Riwayat hanya konteks perlu yang dikirim
// perangkat pengguna itu; server tidak menyimpannya dan
// data tetap disaring hak akses saat menjawab.
const LINGKUP_DAFTAR_MONA_V345 = ['pengakhiran', 'klien-berakhir',
  'wajlap', 'wajlap-minggu', 'tenggat', 'litmas-berjalan',
  'klien-berjalan', 'anak-dewasa', 'sidang-saya', 'tugas-saya', 'beban',
  // v3.46 — daftar libur ikut konteks lanjutan.
  'hari-libur', 'penjamin-klien',
  // v3.49 — daftar pencabutan ikut konteks lanjutan.
  'pencabutan'];
function normalisasiRiwayatMonaV345(riwayat) {
  if (!Array.isArray(riwayat)) return [];
  return riwayat.slice(-12).map(x => {
    if (typeof x === 'string') return { dari: 'saya', teks: x.slice(0, 500) };
    if (x && typeof x.teks === 'string') {
      return { dari: x.dari === 'mona' ? 'mona' : 'saya',
        teks: x.teks.slice(0, 500) };
    }
    return null;
  }).filter(x => x && x.teks.trim());
}
function kategoriDisebutMonaV345(teks) {
  const t = ' ' + String(teks || '').toLowerCase() + ' ';
  const anak = /\banak\b/.test(t);
  const dewasa = /\bdewasa\b/.test(t);
  if (anak && !dewasa) return 'Anak';
  if (dewasa && !anak) return 'Dewasa';
  return null;
}
function konteksTerakhirMonaV345(riwayat) {
  const daftar = normalisasiRiwayatMonaV345(riwayat);
  let namaKlien = null;
  for (let i = daftar.length - 1; i >= 0 && !namaKlien; i--) {
    if (daftar[i].dari === 'saya') namaKlien = namaDicariMonaV340(daftar[i].teks);
    if (!namaKlien && daftar[i].dari === 'mona') {
      const m = daftar[i].teks.match(/Untuk klien (.+?) \(/);
      if (m) namaKlien = m[1].trim();
    }
  }
  for (let i = daftar.length - 1; i >= 0; i--) {
    if (daftar[i].dari !== 'saya') continue;
    const lingkup = klasifikasikanMonaV319(daftar[i].teks);
    if (lingkup && (LINGKUP_DAFTAR_MONA_V345.includes(lingkup)
      || lingkup === 'klien-spesifik')) {
      return { lingkup, pesan: daftar[i].teks, namaKlien,
        kategori: kategoriDisebutMonaV345(daftar[i].teks) };
    }
  }
  return namaKlien ? { lingkup: 'klien-spesifik', pesan: '', namaKlien,
    kategori: null } : null;
}
function konteksMonaV345(pesan, riwayat) {
  const t = ' ' + String(pesan || '').toLowerCase()
    .replace(/\s+/g, ' ').trim() + ' ';
  const langsung = klasifikasikanMonaV319(pesan);
  let kategoriBaru = kategoriDisebutMonaV345(pesan);
  // Koreksi menyebut dua kategori ("bukan dewasa, yang
  // anak"): kategori terakhir yang dimaksud yang berlaku.
  if (!kategoriBaru && /\b(bukan|maksud)/.test(t)) {
    const sebut = [...t.matchAll(/\b(anak|dewasa)\b/g)];
    if (sebut.length) {
      const terakhir = sebut[sebut.length - 1][1];
      kategoriBaru = terakhir === 'anak' ? 'Anak' : 'Dewasa';
    }
  }
  const sebelumnya = konteksTerakhirMonaV345(riwayat);
  const adaRentangBaru = /(tahun (besok|depan|ini|lalu)|tahun\s+(19|20)\d\d|bulan (besok|depan|ini)|\b(januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember)\b|\bh\s*(?:[-+]|minus|plus)\s*\d+|\d{1,3}\s*hari|seminggu)/.test(t);
  const koreksi = /\b(bukan|maksudnya|maksudku|yang dimaksud)\b/.test(t);
  // Pertanyaan data utuh yang menyebut kategori: saring
  // daftarnya ke kategori itu (mis. klien anak berakhir
  // tahun depan), bukan hanya hitungan anak-dewasa.
  if (langsung && LINGKUP_DAFTAR_MONA_V345.includes(langsung)
    && langsung !== 'anak-dewasa' && kategoriBaru
    && /(klien|berakhir|wajib lapor|wajlap|tenggat|litmas|daftar|siapa)/.test(t)) {
    return { lingkup: langsung, kategori: kategoriBaru,
      rentangPesan: pesan, mintaPk: /\bpk-?nya\b/.test(t) };
  }
  if (!sebelumnya) return null;
  const pendek = t.trim().split(/\s+/).length <= 8;
  // v3.46 — "penjaminnya siapa?" / "alamatnya?" / "nomor
  // hpnya?" sesudah klien bernama disebut = penjamin aktif
  // klien terakhir itu.
  if (sebelumnya.namaKlien && pendek && !namaDicariMonaV340(pesan)
    && /(penjamin|alamatnya|nomor hp-?nya|hp-?nya berapa)/.test(t)) {
    return { lingkup: 'penjamin-klien', namaKlien: sebelumnya.namaKlien };
  }
  // "dia kapan wajib lapornya?" / "statusnya gimana?" /
  // "pknya siapa?" sesudah klien bernama disebut.
  if (sebelumnya.namaKlien && !namaDicariMonaV340(pesan)
    && /(^|\s)(dia|nya|klien itu|yang itu)(\s|$)/.test(t)
    && /(wajib lapor|wajlap|status|pk|pembimbing|berakhir|program|kedudukan|layanan|tenggat)/.test(t)) {
    return { lingkup: 'klien-spesifik', namaKlien: sebelumnya.namaKlien };
  }
  if (sebelumnya.lingkup === 'klien-spesifik' && sebelumnya.namaKlien
    && pendek && /(pk-?nya siapa|siapa pk|wajib lapor|statusnya|kapan berakhir)/.test(t)
    && !namaDicariMonaV340(pesan)) {
    return { lingkup: 'klien-spesifik', namaKlien: sebelumnya.namaKlien };
  }
  // v3.77 — lanjutan jadwal berikutnya sesudah klien
  // bernama disebut ("Jadi jadwal wajib lapor berikutnya
  // tanggal berapa?", screenshot Fayhsa 25 Des 2026
  // 17:32 WIB): nama terakhir yang berlaku, dijawab
  // tanggal wajib lapor berikutnya klien itu dari server,
  // bukan daftar wajib lapor hari ini diulang.
  if (sebelumnya.namaKlien && pendek && !namaDicariMonaV340(pesan)
    && /(wajib lapor|wajlap)/.test(t)
    && /(berikutnya|selanjutnya|tanggal berapa|kapan)/.test(t)) {
    return { lingkup: 'klien-spesifik', namaKlien: sebelumnya.namaKlien };
  }
  // v3.51 — lanjutan ambigu sesudah membahas klien tertentu
  // ("terus gimana?", "dia gimana?", "lanjutannya?") ditafsirkan
  // ke klien/topik itu dulu, bukan pengalihan umum (koreksi
  // Fayhsa 24 Des 2026 10:57 WIB: jawaban pengalihan kaku dan
  // tidak mengikuti percakapan sebelumnya).
  if (sebelumnya.namaKlien && pendek && !namaDicariMonaV340(pesan)
    && ['klien-spesifik', 'penjamin-klien'].includes(sebelumnya.lingkup)
    && /(terus|lalu|lanjut|dia|yang itu|^\s*(gimana|bagaimana)\s*$)/.test(t)
    && !/(anak|dewasa|tahun|libur|cuti|penjamin|alamat|nomor|cuaca|hujan|makan|kopi|capek|bola|film|lagu)/.test(t)) {
    return { lingkup: 'klien-spesifik', namaKlien: sebelumnya.namaKlien };
  }
  if (!LINGKUP_DAFTAR_MONA_V345.includes(sebelumnya.lingkup)) return null;
  // v3.46 — lanjutan libur: "yang Januari?" sesudah daftar
  // libur Desember = daftar libur bulan berikutnya yang
  // dimaksud; "cuti bersamanya?" mempertahankan periode
  // sebelumnya. Bulan/tahun terakhir yang disebut berlaku.
  if (sebelumnya.lingkup === 'hari-libur' && (pendek || koreksi)
    && (adaRentangBaru || /(cuti bersama|libur nasional|tanggal merah|terdekat|berikutnya)/.test(t))) {
    return { lingkup: 'hari-libur',
      rentangPesan: sebelumnya.pesan + ' ' + pesan };
  }
  // "pknya siapa?" sesudah daftar: daftar yang sama +
  // kolom PK, rentang/kategori sebelumnya dipertahankan.
  if (pendek && /(pk-?nya|siapa pk|pembimbingnya)/.test(t)) {
    return { lingkup: sebelumnya.lingkup, kategori: sebelumnya.kategori,
      rentangPesan: sebelumnya.pesan, mintaPk: true };
  }
  // "terus yang anak?" / koreksi "bukan dewasa, yang anak".
  if (kategoriBaru && (pendek || koreksi)
    && /(terus|lalu|yang|bukan|maksud|khusus|hanya|saja|anak|dewasa)/.test(t)
    && (!langsung || langsung === 'anak-dewasa'
      || langsung === 'luar-monalisa' || koreksi)) {
    return { lingkup: sebelumnya.lingkup === 'anak-dewasa'
        ? 'klien-berjalan' : sebelumnya.lingkup,
      kategori: kategoriBaru, rentangPesan: sebelumnya.pesan };
  }
  // "yang tahun depan?" / koreksi rentang sesudah daftar
  // pengakhiran: intent sama, rentang baru dari koreksi.
  if (adaRentangBaru && (pendek || koreksi)
    && ['pengakhiran', 'klien-berakhir'].includes(sebelumnya.lingkup)) {
    return { lingkup: sebelumnya.lingkup,
      kategori: kategoriBaru || sebelumnya.kategori,
      rentangPesan: pesan };
  }
  // "besoknya?" / "hari ini aja" sesudah wajib lapor.
  if (pendek && sebelumnya.lingkup === 'wajlap'
    && /(besok|hari ini|minggu ini)/.test(t)) {
    return { lingkup: /minggu ini/.test(t) ? 'wajlap-minggu' : 'wajlap',
      kategori: sebelumnya.kategori, rentangPesan: pesan };
  }
  if (pendek && /(yang lainnya|lainnya siapa|terus siapa|selanjutnya)/.test(t)) {
    return { lingkup: sebelumnya.lingkup, kategori: sebelumnya.kategori,
      rentangPesan: sebelumnya.pesan };
  }
  return null;
}

// v3.40 — jawaban di luar Monalisa: diayun mengikuti alur
// sebentar, ramah agak gaul dikit tapi sopan kantor, lalu
// diarahkan kembali ke bantuan Monalisa di akhir. Tidak
// mengaku tahu data langsung (cuaca dsb).
// v3.51 — koreksi Fayhsa 24 Des 2026 10:57 WIB: kalimat
// pengalihan lama kaku dan tidak mengikuti percakapan
// sebelumnya. Sekarang jawaban nyambung konteks obrolan
// terakhir (topik/nama klien yang baru dibahas disebut),
// bahasa aku-kamu akrab natural, nama penanya tidak
// diulang, tidak ada klaim sombong/kaku.
function jawabanLuarMonaV340(pesan, riwayat) {
  const t = String(pesan || '').toLowerCase();
  const konteks = konteksTerakhirMonaV345(riwayat);
  const topikLingkup = {
    'pengakhiran': 'klien yang masa bimbingannya berakhir',
    'pencabutan': 'klien yang pencabutan/lewat masa bimbingannya',
    'wajlap': 'wajib lapor', 'wajlap-minggu': 'wajib lapor minggu ini',
    'tenggat': 'tenggat Litmas', 'litmas-berjalan': 'Litmas berjalan',
    'klien-berjalan': 'klien berjalan', 'anak-dewasa': 'klien anak/dewasa',
    'beban': 'ringkasan caseload kamu', 'hari-libur': 'hari libur',
    'sidang-saya': 'jadwal Sidang TPP', 'tugas-saya': 'tugas kamu',
    'klien-berakhir': 'klien yang sudah berakhir',
  };
  let jembatan;
  if (konteks && konteks.namaKlien) {
    jembatan = ' Ngomong-ngomong, tadi kita lagi bahas '
      + konteks.namaKlien + ' — kalau mau lanjut cek dia, misalnya '
      + 'wajib lapor berikutnya, tanggal berakhirnya, atau '
      + 'penjaminnya, tinggal bilang aja ya.';
  } else if (konteks && topikLingkup[konteks.lingkup]) {
    jembatan = ' Ngomong-ngomong, tadi kita lagi bahas '
      + topikLingkup[konteks.lingkup] + ' — kalau mau lanjut dari '
      + 'situ atau cek yang lain, tinggal sebut aja ya.';
  } else {
    jembatan = ' Kalau nanti mau balik cek data, sebut aja nama '
      + 'kliennya atau yang mau dicek, langsung aku bantu.';
  }
  if (/(cuaca|hujan|panas|mendung|gerimis)/.test(t)) {
    return 'Wah, soal cuaca aku nggak bisa lihat kondisi langsung '
      + 'dari sini, jadi jangan jadikan aku patokan ya. Semoga '
      + 'harimu tetap nyaman buat beraktivitas.' + jembatan;
  }
  if (/(makan|makanan|kopi|ngopi|laper|lapar|kuliner|jajan|masak)/.test(t)) {
    return 'Hehe, urusan perut memang nggak bisa ditunda ya. '
      + 'Semoga dapat yang enak dan bikin semangat lagi.' + jembatan;
  }
  if (/(capek|lelah|ngantuk|pusing|stres|stress|sedih|galau|curhat|banyak kerjaan|lembur)/.test(t)) {
    return 'Duh, kedengarannya lagi padat ya. Tarik napas sebentar, '
      + 'minum dulu, semoga sesudah ini agak ringan. Aku temenin '
      + 'dari sini sambil bantu yang bisa aku cekkan.' + jembatan;
  }
  if (/(bola|sepak|olahraga|lari|gym|futsal|badminton|hobi|musik|lagu|film|nonton|game|main)/.test(t)) {
    return 'Seru itu — hiburan sebentar memang perlu biar nggak '
      + 'tegang terus. Semoga jadi penyegar di sela kerja.' + jembatan;
  }
  if (/(lucu|bercanda|joke|ketawa|ngakak|humor)/.test(t)) {
    return 'Hehe, boleh juga selingan ringannya. Senyum sebentar '
      + 'itu sehat.' + jembatan;
  }
  if (/(apa kabar|kabar|gimana harinya|lagi apa|sedang apa)/.test(t)) {
    return 'Kabar baik, siap siaga di sini. Semoga kamu juga sehat '
      + 'dan lancar harinya ya.' + jembatan;
  }
  if (/(siapa kamu|kamu siapa|nama kamu|mona itu)/.test(t)) {
    return 'Aku Mona, asisten kerjamu di sini. Tugasku bantu cek '
      + 'data sesuai hak aksesmu dan jelasin cara pakai menu, biar '
      + 'kamu nggak perlu muter-muter cari sendiri.' + jembatan;
  }
  return 'Hehe oke, santai aja — aku temenin ngobrol sebentar.'
    + jembatan;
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

// v3.46 — jawaban model libur/penjamin wajib MEMUAT fakta
// kunci (angka, nama bulan, nama hari dari fakta server),
// bukan hanya tidak mengarang: pengantar generik yang
// menghilangkan tanggal/alamat/nomor dibuang dan jawaban
// server yang lengkap yang tampil.
function hasilMonaMemuatFaktaV346(hasil, faktaTeks) {
  const h = String(hasil || '').toLowerCase();
  const f = String(faktaTeks || '').toLowerCase();
  for (const n of angkaDiTeksV319(f)) {
    if (!angkaDiTeksV319(h).has(n)) return false;
  }
  for (const kata of [...NAMA_BULAN_MONA_V335,
      ...NAMA_HARI_MONA_V346.map(x => x.toLowerCase())]) {
    if (new RegExp('\\b' + kata + '\\b').test(f)
      && !new RegExp('\\b' + kata + '\\b').test(h)) return false;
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
  rentangPengakhiranMonaV335,
  lingkupDenganKonteksMonaV335,
  jawabanSanjunganMonaV335,
  jawabanBatasanMonaV335,
  jawabanDataAmbiguMonaV335,
  sapaanMonaV335,
  terapkanSapaanMonaV335,
  namaDicariMonaV340,
  namaPendekMonaV351,
  pertanyaanKlienSpesifikMonaV340,
  jawabanSapaanMonaV340,
  jawabanLuarMonaV340,
  normalisasiRiwayatMonaV345,
  konteksMonaV345,
  konteksTerakhirMonaV345,
  pertanyaanHariLiburMonaV346,
  jawabanHariLiburMonaV346,
  pertanyaanPenjaminMonaV346,
  hasilMonaMemuatFaktaV346,
  normalisasiTypoMonaV466,
  jawabanBantuanMonaV466,
};
