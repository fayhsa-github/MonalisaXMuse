// v4.87 — kop semua surat persis lampiran Nota Dinas
// Penyampaian Email Dinas (Fayhsa 31 Des 2026 09:22 WIB):
// logo kiri, empat baris instansi, alamat, Telepon, Pos-el
// email dinas, garis ganda hitam; tanpa website/laman,
// tanpa faksimile. Satu sumber lib/kop-surat-v487.js untuk
// model surat server, sprint HTML, asesmen HTML/PDF, profil,
// catatan bimbingan, pendampingan, dokumen HTML server,
// cetak generik + laporan bulanan app.js.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + String(i).slice(0, 300))); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const config = readFileSync('lib/config-instansi.js', 'utf8');
cek('APP_VERSION v4.87', app.includes("APP_VERSION = 'v4.88'"));

const kop = require('../lib/kop-surat-v487.js');
const instansi = require('../lib/config-instansi.js').BAWAAN;
const baris = kop.kopBarisSuratV487(instansi);
cek('kop 7 baris persis lampiran nota dinas',
  JSON.stringify(baris.map((b) => b.teks)) === JSON.stringify([
    'KEMENTERIAN IMIGRASI DAN PEMASYARAKATAN REPUBLIK INDONESIA',
    'DIREKTORAT JENDERAL PEMASYARAKATAN',
    'KANTOR WILAYAH DAERAH KHUSUS JAKARTA',
    'BALAI PEMASYARAKATAN KELAS I JAKARTA BARAT',
    'Jalan Palmerah Barat V No. 12 Palmerah, Jakarta Barat, 11480',
    'Telepon : 021-5483734',
    'Pos-el : bapas.jakbar@kemenimipas.go.id',
  ]), JSON.stringify(baris));
cek('kop tanpa website/laman/faksimile, Bapas paling besar',
  !baris.some((b) => /website|laman|faksimile/i.test(b.teks))
  && baris[3].ukuran > baris[0].ukuran && baris.slice(0, 4).every((b) => b.bold)
  && baris.slice(4).every((b) => !b.bold));
cek('alamat kop config persis lampiran (kode pos 11480)',
  config.includes("alamat_kop: 'Jalan Palmerah Barat V No. 12 Palmerah, Jakarta Barat, 11480'"));
const htmlKop = kop.kopSuratHTMLV487(instansi, 'data:image/png;base64,x', (s) => s);
cek('kop HTML logo kiri + garis ganda hitam + pos-el dinas',
  htmlKop.includes('data:image/png') && htmlKop.includes('border-top:2.4px solid #111')
  && htmlKop.includes('border-bottom:.8px solid #111')
  && htmlKop.includes('Pos-el : bapas.jakbar@kemenimipas.go.id')
  && !htmlKop.includes('website'));
cek('kop Bapas lain dari config (kanwil/nama/alamat/telepon/email)',
  kop.kopBarisSuratV487({ kanwil: 'Kantor Wilayah Contoh', nama_panjang: 'Balai Contoh',
    alamat_kop: 'Jalan Contoh 1', telepon: '021-1', email: 'a@b.go.id' })
    .map((b) => b.teks).join('|').includes('KANTOR WILAYAH CONTOH|BALAI CONTOH|Jalan Contoh 1|Telepon : 021-1|Pos-el : a@b.go.id'));
cek('telepon/email kosong barisnya hilang, tidak menggantung',
  kop.kopBarisSuratV487({ nama_panjang: 'Balai Contoh', alamat_kop: 'Jalan Contoh' }).length === 5);

cek('server satu sumber kopBarisSuratV487 semua model surat',
  (server.match(/baris: kopBarisSuratV487\(\)/g) || []).length >= 5
  && server.includes("require('./lib/kop-surat-v487')")
  && !server.includes('Faksimile') && !server.includes("website: ' +")
  && !server.includes('kop.laman') && !server.includes('kop.posel'));
cek('dokumen HTML server + sprint + asesmen memakai kop baru',
  (server.match(/\$\{kopSuratHTMLV487\(\)\}/g) || []).length === 4
  && server.includes('kopBarisSuratV487().map')
  && server.includes('model.kop.baris.map')
  && server.includes('.kop-garis{border:0;height:3px;border-top:2.4px solid #111'));
cek('cetak generik + laporan bulanan app.js kop nota dinas',
  app.includes('function kopSuratHTMLV487()')
  && (app.match(/kopSuratHTMLV487\(\)/g) || []).length >= 3
  && app.includes("INST.email ? 'Pos-el : ' + INST.email : ''")
  && !app.includes('alamat_surat_tugas)} \u2022 Direktorat'));
for (const f of ['lib/pdf-asesmen-v272.js', 'lib/pdf-catatan-bimbingan-v375.js',
  'lib/pdf-laporan-klien-v298.js', 'lib/pdf-surat-perintah-v378.js',
  'lib/pdf-laporan-pendampingan-v468.js']) {
  const isi = readFileSync(f, 'utf8');
  cek('garis kop ganda hitam ' + f,
    isi.includes("strokeColor('#111111').lineWidth(2.4)")
    && !isi.includes('Faksimile') && !isi.includes('kop.laman'));
}

// Render PDF generik sprint + catatan + asesmen ber-kop baru.
const logo = readFileSync('public/logo-kemenimipas.png');
const modelKop = { logo, baris };
const sprint = require('../lib/pdf-surat-perintah-v378.js');
const pdfSprint = await sprint.buatPdfSuratPerintahV378({
  kop: modelKop, nomor: 'WP.10.PAS.8/PK.07.01/1', namaInstansiPanjang: instansi.nama_panjang,
  menimbang: ['bahwa perlu.'], dasar: ['Undang-Undang.'], untuk: ['Melaksanakan tugas;'],
  petugas: { nama: 'Petugas Contoh', nip: '1', pangkat: 'Penata', jabatan: 'Pembimbing Kemasyarakatan Ahli Muda' },
  kotaTanggal: 'Jakarta, 31 Desember 2026', namaKepala: 'Kepala Contoh',
  buktiPelaksanaan: { instansi: 'BALAI PEMASYARAKATAN KELAS I JAKARTA BARAT',
    nomor: 'WP.10.PAS.8/PK.07.01/1', tanggal: '31 Desember 2026',
    pelaksana: { nama: 'Petugas Contoh', nip: '1', jabatan: 'Pembimbing Kemasyarakatan Ahli Muda' } },
}).catch((e) => e);
cek('PDF sprint generik ter-render ber-kop baru',
  Buffer.isBuffer(pdfSprint) && pdfSprint.subarray(0, 4).toString() === '%PDF'
  && pdfSprint.length > 5000, pdfSprint && pdfSprint.message);
const catatan = require('../lib/pdf-catatan-bimbingan-v375.js');
const pdfCatatan = await catatan.buatPdfCatatanBimbinganV375({
  kop: modelKop, judul: 'Catatan Hasil Bimbingan', statusKlien: 'Aktif Bimbingan',
  baris: [['1. Nama', 'Klien Contoh']], materi: 'Materi contoh.', saran: 'Saran contoh.',
  foto: null, kotaTanggal: 'Jakarta, 31 Desember 2026', namaKepala: 'Kepala Contoh',
  namaPk: 'Petugas Contoh', ttdKepala: null, ttdPk: null,
}).catch((e) => e);
cek('PDF catatan bimbingan generik ter-render ber-kop baru',
  Buffer.isBuffer(pdfCatatan) && pdfCatatan.subarray(0, 4).toString() === '%PDF',
  pdfCatatan && pdfCatatan.message);

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
