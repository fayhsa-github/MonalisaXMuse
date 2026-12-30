// v4.69 — Templat kalimat laporan pendampingan (Fayhsa
// 30 Des 2026 11:53 WIB): kepolisian, kejaksaan, dan
// pengadilan (termasuk tahapan sidang di pengadilan) untuk
// II. Hasil Pemeriksaan dan III. Tindak Lanjut. Satu sumber
// server untuk web + mobile; PK memilih templat, teks masuk
// ke form dan tetap bisa diedit sebelum draft/generate.
// Templat tidak mengambil keputusan hukum: fakta, agenda,
// amar, dan rekomendasi akhir tetap ditulis PK manusia.
//
// Format laporan mengikuti Standar Kualitas Hasil Kerja
// Pendampingan dan Sidang TPP (Keputusan Dirjenpas
// PAS-218.PK.01.04.03 TH 2019, berkas Fayhsa 30 Des 2026
// 11:59 WIB): judul + bagian tiap tahap sesuai contoh
// formatnya (Kepolisian pemeriksaan awal, Kejaksaan
// pelimpahan perkara, Pengadilan persidangan, Diversi).
// Bagian Tindak Lanjut adalah tambahan Monalisa sesudah
// bagian standar, supaya tindak lanjut tetap tercatat.
// Satu peta ini dipakai form web+mobile dan PDF generate,
// jadi mengganti format standar cukup mengubah peta ini.
//
// Token yang terisi dari form/identitas saat templat dipakai:
// {{nama}} {{instansi}} {{tempat_pemeriksaan}}
// {{tanggal_pemeriksaan}} {{pihak_hadir}}
// Bila belum terisi, token menjadi penanda [..] yang jelas
// harus dilengkapi/diedit PK. Penanda [..] lain di dalam
// kalimat memang disiapkan untuk dilengkapi PK.

const TEMPLAT_LAPORAN_PENDAMPINGAN_V469 = [
  {
    kode: 'kepolisian-pemeriksaan-tertib',
    tahap: 'Pemeriksaan Awal di Kepolisian',
    kelompok: 'Kepolisian',
    label: 'Pemeriksaan berjalan tertib',
    hasil_pemeriksaan:
      'Pembimbing Kemasyarakatan telah mendampingi {{nama}} dalam '
      + 'pemeriksaan di {{instansi}} pada {{tanggal_pemeriksaan}} '
      + 'bertempat di {{tempat_pemeriksaan}}. Pemeriksaan dihadiri '
      + 'oleh {{pihak_hadir}}. Selama pemeriksaan, Pembimbing '
      + 'Kemasyarakatan memastikan anak/klien memahami pertanyaan '
      + 'yang diajukan, memperoleh kesempatan menyampaikan '
      + 'keterangan, serta diperlakukan dengan memperhatikan hak '
      + 'dan kondisi anak/klien. Pemeriksaan berjalan tertib dan '
      + 'anak/klien menunjukkan sikap kooperatif.',
    tindak_lanjut:
      'Selanjutnya Pembimbing Kemasyarakatan akan menyusun '
      + 'laporan penelitian kemasyarakatan untuk diversi atau '
      + 'pengadilan, berkoordinasi dengan penyidik dan orang '
      + 'tua/wali untuk memantau kelanjutan proses, serta '
      + 'mengupayakan pertimbangan diversi dan keadilan '
      + 'restoratif apabila memenuhi ketentuan peraturan '
      + 'perundang-undangan. Orang tua/wali diminta tetap '
      + 'mendampingi, mengawasi, dan memastikan anak/klien '
      + 'memenuhi panggilan berikutnya.',
  },
  {
    kode: 'kepolisian-keluarga-siap',
    tahap: 'Pemeriksaan Awal di Kepolisian',
    kelompok: 'Kepolisian',
    label: 'Keluarga siap mendampingi',
    hasil_pemeriksaan:
      'Pembimbing Kemasyarakatan telah mendampingi {{nama}} dalam '
      + 'pemeriksaan di {{instansi}} pada {{tanggal_pemeriksaan}} '
      + 'bertempat di {{tempat_pemeriksaan}}, dihadiri oleh '
      + '{{pihak_hadir}}. Anak/klien dapat mengikuti pemeriksaan '
      + 'dengan baik dan memberikan keterangan secara kooperatif. '
      + 'Orang tua/wali menyatakan kesiapan untuk mendampingi, '
      + 'mengawasi, dan membimbing anak/klien selama proses hukum '
      + 'berlangsung serta memastikan anak/klien tidak mengulangi '
      + 'perbuatannya.',
    tindak_lanjut:
      'Orang tua/wali diminta melakukan pengawasan yang lebih '
      + 'intensif, memastikan anak/klien tetap mengikuti kegiatan '
      + 'positif/sekolah, serta melaporkan perubahan alamat, nomor '
      + 'telepon, dan jadwal panggilan kepada Pembimbing '
      + 'Kemasyarakatan. Selanjutnya Pembimbing Kemasyarakatan '
      + 'akan menyusun laporan penelitian kemasyarakatan untuk '
      + 'diversi atau pengadilan sebagai bahan pertimbangan '
      + 'proses selanjutnya dan memantau perkembangan perkara.',
  },
  {
    kode: 'kepolisian-pemeriksaan-dilanjutkan',
    tahap: 'Pemeriksaan Awal di Kepolisian',
    kelompok: 'Kepolisian',
    label: 'Pemeriksaan dilanjutkan',
    hasil_pemeriksaan:
      'Pembimbing Kemasyarakatan telah mendampingi {{nama}} dalam '
      + 'pemeriksaan di {{instansi}} pada {{tanggal_pemeriksaan}} '
      + 'bertempat di {{tempat_pemeriksaan}}, dihadiri oleh '
      + '{{pihak_hadir}}. Pemeriksaan belum dapat diselesaikan '
      + 'karena [alasan pemeriksaan dilanjutkan] dan akan '
      + 'dilanjutkan pada [hari/tanggal dan agenda pemeriksaan '
      + 'berikutnya]. Anak/klien dan orang tua/wali telah '
      + 'memahami jadwal serta kewajiban untuk hadir pada '
      + 'pemeriksaan lanjutan.',
    tindak_lanjut:
      'Pembimbing Kemasyarakatan akan memantau jadwal pemeriksaan '
      + 'lanjutan, berkoordinasi dengan penyidik dan orang '
      + 'tua/wali, serta hadir kembali untuk mendampingi '
      + 'anak/klien. Selanjutnya Pembimbing Kemasyarakatan akan '
      + 'menyusun laporan penelitian kemasyarakatan untuk '
      + 'diversi atau pengadilan. Orang tua/wali diminta '
      + 'memastikan anak/klien hadir tepat waktu dan membawa '
      + 'dokumen yang diperlukan.',
  },
  {
    kode: 'kejaksaan-pemeriksaan-tertib',
    tahap: 'Pemeriksaan di Kejaksaan',
    kelompok: 'Kejaksaan',
    label: 'Pemeriksaan penuntut umum',
    hasil_pemeriksaan:
      'Pembimbing Kemasyarakatan telah mendampingi {{nama}} dalam '
      + 'pemeriksaan oleh penuntut umum di {{instansi}} pada '
      + '{{tanggal_pemeriksaan}} bertempat di '
      + '{{tempat_pemeriksaan}}. Pemeriksaan dihadiri oleh '
      + '{{pihak_hadir}}. Selama pemeriksaan, Pembimbing '
      + 'Kemasyarakatan memastikan anak/klien memahami pertanyaan '
      + 'dan proses yang sedang berjalan, memperoleh kesempatan '
      + 'menyampaikan keterangan, serta diperlakukan dengan '
      + 'memperhatikan hak dan kondisi anak/klien. Pemeriksaan '
      + 'berjalan tertib dan anak/klien menunjukkan sikap '
      + 'kooperatif.',
    tindak_lanjut:
      'Pembimbing Kemasyarakatan akan berkoordinasi dengan '
      + 'penuntut umum dan orang tua/wali untuk memantau '
      + 'kelanjutan proses, menyampaikan penelitian '
      + 'kemasyarakatan/rekomendasi sesuai kebutuhan, serta '
      + 'mengupayakan pertimbangan diversi apabila memenuhi '
      + 'ketentuan peraturan perundang-undangan. Orang tua/wali '
      + 'diminta tetap mendampingi dan memastikan anak/klien '
      + 'memenuhi panggilan berikutnya.',
  },
  {
    kode: 'kejaksaan-diversi',
    tahap: 'Pemeriksaan di Kejaksaan',
    kelompok: 'Kejaksaan',
    label: 'Musyawarah diversi',
    hasil_pemeriksaan:
      'Pembimbing Kemasyarakatan telah mendampingi {{nama}} dalam '
      + 'musyawarah diversi di {{instansi}} pada '
      + '{{tanggal_pemeriksaan}} bertempat di '
      + '{{tempat_pemeriksaan}}, dihadiri oleh {{pihak_hadir}}. '
      + 'Musyawarah membahas penyelesaian perkara, tanggung jawab '
      + 'anak/klien, pemulihan keadaan korban, serta dukungan '
      + 'orang tua/wali dan lingkungan. Hasil musyawarah: '
      + '[kesepakatan diversi/tidak tercapai kesepakatan dan '
      + 'alasan pokoknya]. Pembimbing Kemasyarakatan telah '
      + 'menyampaikan pertimbangan berdasarkan kondisi anak/klien '
      + 'dan penelitian kemasyarakatan.',
    tindak_lanjut:
      'Apabila kesepakatan diversi tercapai, Pembimbing '
      + 'Kemasyarakatan akan memantau pelaksanaan kesepakatan dan '
      + 'proses penetapannya sesuai ketentuan. Apabila '
      + 'kesepakatan tidak tercapai, Pembimbing Kemasyarakatan '
      + 'akan memantau pelimpahan berkas dan jadwal sidang serta '
      + 'menyiapkan pendampingan pada tahap pengadilan. Orang '
      + 'tua/wali diminta memastikan anak/klien melaksanakan '
      + 'kesepakatan dan memenuhi panggilan berikutnya.',
  },
  {
    kode: 'kejaksaan-pelimpahan-pengadilan',
    tahap: 'Pemeriksaan di Kejaksaan',
    kelompok: 'Kejaksaan',
    label: 'Berkas dilimpahkan ke pengadilan',
    hasil_pemeriksaan:
      'Pembimbing Kemasyarakatan telah mendampingi {{nama}} di '
      + '{{instansi}} pada {{tanggal_pemeriksaan}} bertempat di '
      + '{{tempat_pemeriksaan}}, dihadiri oleh {{pihak_hadir}}. '
      + 'Berdasarkan informasi yang disampaikan penuntut umum, '
      + 'berkas perkara [dinyatakan lengkap/dilimpahkan ke '
      + 'pengadilan] dan anak/klien beserta orang tua/wali '
      + 'memahami bahwa proses selanjutnya menunggu penetapan '
      + 'jadwal sidang pengadilan.',
    tindak_lanjut:
      'Pembimbing Kemasyarakatan akan memantau jadwal sidang '
      + 'pengadilan, berkoordinasi dengan penuntut umum, orang '
      + 'tua/wali, dan penasihat hukum, serta menyiapkan '
      + 'penelitian kemasyarakatan/rekomendasi dan pendampingan '
      + 'pada setiap tahapan sidang. Orang tua/wali diminta '
      + 'memastikan anak/klien hadir sesuai jadwal sidang yang '
      + 'ditetapkan.',
  },
  {
    kode: 'pengadilan-pembacaan-dakwaan',
    tahap: 'Sidang Pengadilan',
    kelompok: 'Pengadilan',
    label: 'Sidang pembacaan dakwaan',
    hasil_pemeriksaan:
      'Pembimbing Kemasyarakatan telah mendampingi {{nama}} dalam '
      + 'sidang dengan agenda pembacaan dakwaan di {{instansi}} '
      + 'pada {{tanggal_pemeriksaan}} bertempat di '
      + '{{tempat_pemeriksaan}}, dihadiri oleh {{pihak_hadir}}. '
      + 'Penuntut umum telah membacakan dakwaan dan anak/klien '
      + 'memperoleh penjelasan mengenai isi dakwaan serta '
      + 'kesempatan menyampaikan tanggapan melalui penasihat '
      + 'hukum. Sidang berjalan tertib dan akan dilanjutkan '
      + 'dengan agenda [agenda sidang berikutnya] pada '
      + '[hari/tanggal sidang berikutnya].',
    tindak_lanjut:
      'Pembimbing Kemasyarakatan akan memantau jadwal dan agenda '
      + 'sidang berikutnya, berkoordinasi dengan orang tua/wali '
      + 'dan penasihat hukum, serta menyiapkan penelitian '
      + 'kemasyarakatan/rekomendasi untuk bahan pertimbangan '
      + 'majelis hakim. Orang tua/wali diminta memastikan '
      + 'anak/klien hadir pada sidang berikutnya.',
  },
  {
    kode: 'pengadilan-pemeriksaan-saksi-anak',
    tahap: 'Sidang Pengadilan',
    kelompok: 'Pengadilan',
    label: 'Sidang pemeriksaan saksi dan anak',
    hasil_pemeriksaan:
      'Pembimbing Kemasyarakatan telah mendampingi {{nama}} dalam '
      + 'sidang dengan agenda pemeriksaan saksi dan anak/klien di '
      + '{{instansi}} pada {{tanggal_pemeriksaan}} bertempat di '
      + '{{tempat_pemeriksaan}}, dihadiri oleh {{pihak_hadir}}. '
      + 'Keterangan para saksi telah didengar dan anak/klien '
      + 'memperoleh kesempatan memberikan keterangan serta '
      + 'menanggapi keterangan saksi. Selama sidang, Pembimbing '
      + 'Kemasyarakatan memastikan kondisi dan hak anak/klien '
      + 'tetap diperhatikan. Sidang berjalan tertib dan akan '
      + 'dilanjutkan dengan agenda [agenda sidang berikutnya] '
      + 'pada [hari/tanggal sidang berikutnya].',
    tindak_lanjut:
      'Pembimbing Kemasyarakatan akan mengevaluasi kebutuhan '
      + 'penelitian kemasyarakatan/rekomendasi berdasarkan '
      + 'perkembangan persidangan, berkoordinasi dengan orang '
      + 'tua/wali dan penasihat hukum, serta memantau dan '
      + 'mendampingi anak/klien pada sidang berikutnya.',
  },
  {
    kode: 'pengadilan-tuntutan',
    tahap: 'Sidang Pengadilan',
    kelompok: 'Pengadilan',
    label: 'Sidang pembacaan tuntutan',
    hasil_pemeriksaan:
      'Pembimbing Kemasyarakatan telah mendampingi {{nama}} dalam '
      + 'sidang dengan agenda pembacaan tuntutan di {{instansi}} '
      + 'pada {{tanggal_pemeriksaan}} bertempat di '
      + '{{tempat_pemeriksaan}}, dihadiri oleh {{pihak_hadir}}. '
      + 'Penuntut umum telah menyampaikan tuntutan berupa '
      + '[ringkasan isi tuntutan]. Anak/klien dan orang tua/wali '
      + 'memahami isi tuntutan tersebut dan memperoleh kesempatan '
      + 'menyampaikan pembelaan pada agenda sidang berikutnya.',
    tindak_lanjut:
      'Pembimbing Kemasyarakatan akan berkoordinasi dengan '
      + 'anak/klien, orang tua/wali, dan penasihat hukum untuk '
      + 'persiapan pembelaan, menyiapkan rekomendasi berdasarkan '
      + 'penelitian kemasyarakatan, serta memantau dan '
      + 'mendampingi anak/klien pada sidang pembelaan.',
  },
  {
    kode: 'pengadilan-pembelaan-rekomendasi',
    tahap: 'Sidang Pengadilan',
    kelompok: 'Pengadilan',
    label: 'Sidang pembelaan dan rekomendasi PK',
    hasil_pemeriksaan:
      'Pembimbing Kemasyarakatan telah mendampingi {{nama}} dalam '
      + 'sidang dengan agenda pembelaan di {{instansi}} pada '
      + '{{tanggal_pemeriksaan}} bertempat di '
      + '{{tempat_pemeriksaan}}, dihadiri oleh {{pihak_hadir}}. '
      + 'Anak/klien, orang tua/wali, dan/atau penasihat hukum '
      + 'telah menyampaikan pembelaan. Pembimbing Kemasyarakatan '
      + 'juga telah menyampaikan laporan/rekomendasi berupa '
      + '[ringkasan rekomendasi Pembimbing Kemasyarakatan] '
      + 'sebagai bahan pertimbangan majelis hakim. Sidang '
      + 'berjalan tertib dan putusan akan dibacakan pada '
      + '[hari/tanggal sidang putusan].',
    tindak_lanjut:
      'Pembimbing Kemasyarakatan akan memantau jadwal sidang '
      + 'putusan, memastikan anak/klien dan orang tua/wali '
      + 'memahami agenda berikutnya, serta menyiapkan '
      + 'pendampingan pada saat putusan dibacakan dan tindak '
      + 'lanjut sesuai isi putusan.',
  },
  {
    kode: 'pengadilan-putusan',
    tahap: 'Sidang Pengadilan',
    kelompok: 'Pengadilan',
    label: 'Sidang pembacaan putusan',
    hasil_pemeriksaan:
      'Pembimbing Kemasyarakatan telah mendampingi {{nama}} dalam '
      + 'sidang dengan agenda pembacaan putusan di {{instansi}} '
      + 'pada {{tanggal_pemeriksaan}} bertempat di '
      + '{{tempat_pemeriksaan}}, dihadiri oleh {{pihak_hadir}}. '
      + 'Majelis hakim telah membacakan putusan berupa [amar '
      + 'putusan]. Anak/klien dan orang tua/wali memahami isi '
      + 'putusan serta akibat hukumnya setelah memperoleh '
      + 'penjelasan. Terhadap putusan tersebut, anak/klien '
      + '[menerima/masih berpikir-pikir/akan mengajukan upaya '
      + 'hukum].',
    tindak_lanjut:
      'Pembimbing Kemasyarakatan akan berkoordinasi dengan '
      + 'instansi terkait dan orang tua/wali untuk pelaksanaan '
      + 'putusan, termasuk registrasi, pembimbingan, pengawasan, '
      + 'atau program lain sesuai amar putusan. Apabila '
      + 'anak/klien mengajukan upaya hukum, Pembimbing '
      + 'Kemasyarakatan akan memantau prosesnya dan tetap '
      + 'mendampingi sesuai ketentuan.',
  },
  {
    kode: 'pengadilan-sidang-ditunda',
    tahap: 'Sidang Pengadilan',
    kelompok: 'Pengadilan',
    label: 'Sidang ditunda',
    hasil_pemeriksaan:
      'Pembimbing Kemasyarakatan telah mendampingi {{nama}} dalam '
      + 'sidang dengan agenda [agenda sidang] di {{instansi}} '
      + 'pada {{tanggal_pemeriksaan}} bertempat di '
      + '{{tempat_pemeriksaan}}, dihadiri oleh {{pihak_hadir}}. '
      + 'Sidang ditunda karena [alasan penundaan]. Majelis hakim '
      + 'menetapkan sidang berikutnya pada [hari/tanggal sidang '
      + 'berikutnya] dengan agenda [agenda sidang berikutnya]. '
      + 'Anak/klien dan orang tua/wali telah memahami jadwal '
      + 'tersebut.',
    tindak_lanjut:
      'Pembimbing Kemasyarakatan akan memantau jadwal sidang '
      + 'berikutnya, mengingatkan anak/klien dan orang tua/wali, '
      + 'berkoordinasi dengan penasihat hukum, serta hadir '
      + 'kembali untuk mendampingi anak/klien pada sidang '
      + 'berikutnya.',
  },
  {
    kode: 'diversi-musyawarah',
    tahap: 'Diversi',
    kelompok: 'Diversi',
    label: 'Musyawarah diversi',
    hasil_pemeriksaan:
      'Pembimbing Kemasyarakatan telah mendampingi {{nama}} dalam '
      + 'musyawarah diversi di {{instansi}} pada '
      + '{{tanggal_pemeriksaan}} bertempat di '
      + '{{tempat_pemeriksaan}}, dihadiri oleh {{pihak_hadir}}. '
      + 'Musyawarah membahas penyelesaian perkara, tanggung jawab '
      + 'anak/klien, pemulihan keadaan korban, dan dukungan '
      + 'keluarga/lingkungan. Hasil musyawarah: [kesepakatan '
      + 'diversi/tidak tercapai kesepakatan dan alasan pokoknya].',
    tindak_lanjut:
      'Pembimbing Kemasyarakatan akan memantau pelaksanaan '
      + 'kesepakatan diversi dan proses penetapannya, atau '
      + 'memantau kelanjutan proses hukum apabila kesepakatan '
      + 'tidak tercapai. Orang tua/wali diminta memastikan '
      + 'anak/klien melaksanakan kesepakatan dan memenuhi '
      + 'panggilan berikutnya.',
  },
  {
    kode: 'kepolisian-anak-bawah-12-tahun',
    tahap: 'Pemeriksaan Awal di Kepolisian',
    kelompok: 'Kepolisian',
    label: 'Anak di bawah 12 tahun — hasil keputusan',
    hasil_pemeriksaan:
      'Pembimbing Kemasyarakatan telah mendampingi {{nama}} '
      + 'dalam rapat koordinasi pengambilan keputusan '
      + 'penyelesaian perkara Anak usia di bawah 12 tahun di '
      + '{{instansi}} pada {{tanggal_pemeriksaan}} bertempat '
      + 'di {{tempat_pemeriksaan}}, dihadiri oleh '
      + '{{pihak_hadir}}. Hasil keputusan sebagai berikut: '
      + '[hasil keputusan rapat koordinasi]. Pembimbing '
      + 'Kemasyarakatan telah menyampaikan pertimbangan demi '
      + 'kepentingan terbaik bagi anak.',
    tindak_lanjut:
      'Pembimbing Kemasyarakatan akan memantau pelaksanaan '
      + 'keputusan, berkoordinasi dengan penyidik, orang '
      + 'tua/wali, dan pihak terkait, serta memastikan anak '
      + 'memperoleh pendampingan dan pengasuhan yang layak '
      + 'sesuai hasil keputusan.',
  },
  {
    kode: 'diversi-pelaksanaan-kesepakatan',
    tahap: 'Diversi',
    kelompok: 'Diversi',
    label: 'Pelaksanaan kesepakatan diversi/penetapan/putusan',
    hasil_pemeriksaan:
      'Pembimbing Kemasyarakatan telah mendampingi {{nama}} '
      + 'pada pelaksanaan [kesepakatan diversi/penetapan '
      + 'pengadilan/putusan pengadilan] di {{instansi}} pada '
      + '{{tanggal_pemeriksaan}} bertempat di '
      + '{{tempat_pemeriksaan}}, dihadiri oleh {{pihak_hadir}}. '
      + 'Hasil pendampingan sebagai berikut: [kesiapan anak '
      + 'dan pihak terkait serta kesesuaian pelaksanaan dengan '
      + 'kesepakatan/penetapan/putusan].',
    tindak_lanjut:
      'Pembimbing Kemasyarakatan akan terus memantau '
      + 'pelaksanaan kesepakatan/penetapan/putusan sampai '
      + 'selesai, berkoordinasi dengan orang tua/wali dan '
      + 'pihak terkait, serta melaporkan perkembangannya '
      + 'sesuai ketentuan.',
  },
  {
    kode: 'pendampingan-lainnya-umum',
    tahap: 'Pendampingan Lainnya',
    kelompok: 'Lainnya',
    label: 'Pendampingan umum',
    hasil_pemeriksaan:
      'Pembimbing Kemasyarakatan telah mendampingi {{nama}} di '
      + '{{instansi}} pada {{tanggal_pemeriksaan}} bertempat di '
      + '{{tempat_pemeriksaan}}, dihadiri oleh {{pihak_hadir}}. '
      + 'Pendampingan dilaksanakan untuk [tujuan pendampingan] '
      + 'dan berjalan tertib. Anak/klien menunjukkan sikap '
      + 'kooperatif serta memahami penjelasan dan arahan yang '
      + 'disampaikan.',
    tindak_lanjut:
      'Pembimbing Kemasyarakatan akan memantau tindak lanjut '
      + 'pendampingan, berkoordinasi dengan pihak terkait dan '
      + 'orang tua/wali, serta mendampingi anak/klien pada '
      + 'proses berikutnya sesuai jadwal dan kebutuhan.',
  },
];

// Peta format standar per tahap (SKHK Pendampingan):
// judul laporan, label bagian waktu/peserta/hasil, pengantar
// bagian, dan kalimat penutup persis contoh formatnya.
const FORMAT_STANDAR_LAPORAN_PENDAMPINGAN_V469 = {
  'Pemeriksaan Awal di Kepolisian': {
    judul: ['LAPORAN', 'PENDAMPINGAN TERHADAP ANAK',
      'PADA TAHAP PEMERIKSAAN AWAL DI KEPOLISIAN'],
    label_waktu: 'A. Waktu dan Tempat',
    pengantar_waktu: 'Telah dilakukan pemeriksaan pada:',
    label_peserta: 'Pihak yang hadir',
    peserta_terpisah: false,
    label_hasil: 'B. Hasil pemeriksaan',
    pengantar_hasil: 'Hasil dari pemeriksaan sebagai berikut:',
    label_tindak: 'C. Tindak Lanjut',
    penutup: 'Demikian laporan Pemeriksaan pada tahap awal '
      + 'di Kepolisian.',
  },
  'Pemeriksaan di Kejaksaan': {
    judul: ['LAPORAN', 'PENDAMPINGAN PELIMPAHAN PERKARA'],
    label_waktu: 'A. Waktu dan Tempat',
    pengantar_waktu: 'Telah dilakukan Pendampingan Pelimpahan '
      + 'di Kejaksaan pada:',
    label_peserta: 'Pihak yang hadir',
    peserta_terpisah: false,
    label_hasil: 'B. Hasil Pendampingan Pelimpahan di Kejaksaan',
    pengantar_hasil: '',
    label_tindak: 'C. Tindak Lanjut',
    penutup: 'Demikian laporan Pendampingan Pelimpahan Perkara.',
  },
  'Sidang Pengadilan': {
    judul: ['LAPORAN PELAKSANAAN PENDAMPINGAN DALAM PERSIDANGAN'],
    label_waktu: 'A. Waktu dan Tempat Pelaksanaan Sidang',
    pengantar_waktu: '',
    label_peserta: 'B. Peserta Sidang',
    hint_peserta: 'Nama Hakim, Nama Jaksa Penuntut Umum, '
      + 'Nama Pembimbing Kemasyarakatan, Nama Penasihat Hukum',
    peserta_terpisah: true,
    label_hasil: 'C. Hasil Sidang',
    pengantar_hasil: '',
    label_tindak: 'D. Tindak Lanjut',
    penutup: 'Demikian laporan pelaksanaan sidang pengadilan.',
  },
  'Diversi': {
    judul: ['LAPORAN', 'PENDAMPINGAN DIVERSI'],
    label_waktu: 'A. Waktu dan Tempat',
    pengantar_waktu: 'Telah dilakukan Pendampingan Diversi pada:',
    label_peserta: 'B. Peserta',
    hint_peserta: 'Pihak yang terlibat dalam Diversi',
    peserta_terpisah: true,
    label_hasil: 'C. Hasil Kesepakatan',
    pengantar_hasil: 'Hasil dari kesepakatan sebagai berikut:',
    label_tindak: 'D. Tindak Lanjut',
    penutup: 'Demikian laporan Pendampingan Diversi.',
  },
  'Pendampingan Lainnya': {
    judul: ['LAPORAN PENDAMPINGAN'],
    label_waktu: 'A. Waktu dan Tempat',
    pengantar_waktu: 'Telah dilakukan Pendampingan pada:',
    label_peserta: 'Pihak yang hadir',
    peserta_terpisah: false,
    label_hasil: 'B. Hasil Pendampingan',
    pengantar_hasil: '',
    label_tindak: 'C. Tindak Lanjut',
    penutup: 'Demikian laporan pendampingan.',
  },
};

function formatStandarUntukTahapV469(tahap) {
  const f = FORMAT_STANDAR_LAPORAN_PENDAMPINGAN_V469[tahap]
    || FORMAT_STANDAR_LAPORAN_PENDAMPINGAN_V469['Pendampingan Lainnya'];
  return { tahap: tahap || 'Pendampingan Lainnya', ...f,
    judul: [...f.judul] };
}

function daftarFormatStandarV469() {
  return Object.keys(FORMAT_STANDAR_LAPORAN_PENDAMPINGAN_V469)
    .map((tahap) => formatStandarUntukTahapV469(tahap));
}

const PENANDA_TOKEN_V469 = {
  nama: '[nama anak/klien]',
  instansi: '[instansi]',
  tempat_pemeriksaan: '[tempat pemeriksaan]',
  tanggal_pemeriksaan: '[tanggal pemeriksaan]',
  pihak_hadir: '[pihak yang hadir]',
};

function renderTemplatLaporanPendampinganV469(teks, nilai) {
  const isi = nilai || {};
  return String(teks || '').replace(
    /\{\{(nama|instansi|tempat_pemeriksaan|tanggal_pemeriksaan|pihak_hadir)\}\}/g,
    (_cocok, kunci) => {
      const v = String(isi[kunci] === null || isi[kunci] === undefined
        ? '' : isi[kunci]).trim();
      return v || PENANDA_TOKEN_V469[kunci];
    });
}

function daftarTemplatLaporanPendampinganV469() {
  return TEMPLAT_LAPORAN_PENDAMPINGAN_V469.map((t) => ({ ...t }));
}

function templatUntukTahapV469(tahap) {
  return daftarTemplatLaporanPendampinganV469()
    .filter((t) => t.tahap === tahap);
}

module.exports = {
  TEMPLAT_LAPORAN_PENDAMPINGAN_V469,
  FORMAT_STANDAR_LAPORAN_PENDAMPINGAN_V469,
  formatStandarUntukTahapV469,
  daftarFormatStandarV469,
  PENANDA_TOKEN_V469,
  renderTemplatLaporanPendampinganV469,
  daftarTemplatLaporanPendampinganV469,
  templatUntukTahapV469,
};
