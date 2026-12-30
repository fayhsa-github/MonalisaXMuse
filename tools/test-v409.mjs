// v4.09 — bagian Bukti Detail Tugas rapi (statis).
// Teks Fayhsa 29 Des 2026 09:25 WIB + koreksi label
// Laporan Final Srikandi (upload PK) vs Surat Tugas
// Srikandi awal.
import { readFileSync } from 'node:fs';
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const server = readFileSync('server.js', 'utf8');
let lulus = 0, gagal = 0;
const cek = (nama, ok) => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama); };
cek('APP_VERSION v4.50', app.includes("APP_VERSION = 'v4.82'"));
cek('kepala status ringkas + chip rencana/pemeriksa',
  app.includes('bukti-kepala-v409')
  && app.includes("split(' — ')[0]")
  && app.includes("'Pemeriksa Anev: '"));
cek('langkah berikutnya satu baris',
  app.includes('bukti-berikut-v409')
  && app.includes('<b>Berikutnya:</b>'));
cek('surat tugas chip per keperluan',
  app.includes('bukti-chip-v409')
  && app.includes("'belum terbit'")
  && app.includes("'✓ bukti'"));
cek('checklist timeline label pendek + badge',
  app.includes('bukti-list-v409')
  && app.includes("c.selesai ? 'Selesai' : 'Belum'")
  && css.includes('.bukti-baris-v409::before'));
cek('tanggal Indonesia dari field tanggal',
  app.includes('fmtTgl(c.tanggal)')
  && server.includes('tanggal: tglDokV409(foto)'));
cek('tidak ada tanggal mentah di keterangan server',
  !server.includes("'Terunggah ' + String(")
  && !server.includes("'Rencana ' + rencana"));
cek('koordinat ringkas, mentah terlipat',
  server.includes("'GPS tercatat'")
  && server.includes('detail: detailFotoV409(foto)')
  && app.includes('<summary>Detail teknis</summary>'));
cek('Surat Tugas Srikandi awal label sendiri',
  server.includes("label: 'Surat tugas Srikandi'")
  && server.includes('JENIS_SURAT_SRIKANDI_V166'));
cek('Laporan Final Srikandi label + nomor + tgl upload + unduh',
  server.includes("label: 'Laporan final Srikandi'")
  && server.includes('nomorFinalV409')
  && server.includes('tglUploadFinalV409')
  && server.includes('laporan_final_srikandi'));
cek('final beda berkas dari surat tugas awal',
  server.includes("'Laporan Hasil Sidang TPP (Srikandi)'")
  && server.includes('const laporanFinal = dokumenLitmasTerbaru'));
cek('perihal panjang tidak di meta/baris utama',
  !server.includes('label_surat ? bacaSurat.label_surat')
  && !app.includes('pel.surat_terbaca.label_surat')
  && server.includes("'Perihal: ' + bacaSurat.label_surat"));
cek('barcode hanya catatan kecil terlipat',
  server.includes("'Barcode tidak terbaca'")
  && !app.includes('barcode ${pel.surat_terbaca'));
cek('baris Srikandi dobel di bawah checklist hilang',
  !app.includes('Surat Srikandi: ${pel.surat_terbaca'));
cek('unduh/peta tombol kecil',
  app.includes('bukti-aksi-v409')
  && css.includes('.bukti-aksi-v409{min-height:32px'));
cek('HP satu kolom kanan turun',
  css.includes('.bukti-kanan-v409{justify-content:flex-start'));
cek('label checklist pendek server',
  server.includes("label: 'Foto klien'")
  && server.includes("label: 'Foto penjamin'")
  && server.includes("label: 'Draft Litmas + Anev'")
  && !server.includes("label: 'Bukti klien — foto wawancara klien'"));
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
