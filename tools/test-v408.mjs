// v4.08 — tombol Aksi kipas ke kiri (statis).
import { readFileSync } from 'node:fs';
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
let lulus = 0, gagal = 0;
const cek = (nama, ok) => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama); };
cek('APP_VERSION v4.50', app.includes("APP_VERSION = 'v4.77'"));
cek('satu tombol Aksi kipas', app.includes('fan-tombol-v408')
  && app.includes('toggleFanAksiV408'));
cek('lima aksi Fayhsa', app.includes("'Surat Perintah KONSEP'")
  && app.includes("'Perencanaan & Surat Perintah'")
  && app.includes("'Unggah Bukti Pelaksanaan'")
  && app.includes("label: 'Asesmen'")
  && app.includes("label: 'Detail'"));
cek('kipas membuka ke kiri (sudut 180)', app.includes('180 - sebar / 2'));
cek('langkah berikutnya emas', app.includes("it.emas ? ' emas'")
  && css.includes('.fan-item-v408.emas .fan-lingkaran-v408'));
cek('sudah bernomor Lihat Surat Perintah',
  app.includes("'Lihat Surat Perintah'") && app.includes('terbit.nomor'));
cek('ukuran menyesuaikan tabel', css.includes('.tugas-tabel .col-aksi{width:13%')
  && css.includes('width:40px;height:40px'));
cek('HP sempit tetap muat', css.includes('max-width:132px')
  && css.includes('width:38px;height:38px')
  && app.includes('window.innerWidth * 0.26'));
cek('label utuh pill wrap', css.includes('.fan-label-v408')
  && css.includes('overflow-wrap:anywhere'));
cek('klik luar/Esc tutup', app.includes("e.key === 'Escape'")
  && app.includes('e.target === ov'));
cek('keyboard aksesibel', app.includes("aria-haspopup=\"menu\"")
  && app.includes('ArrowDown') && app.includes('aria-expanded'));
cek('Klien Bimbingan pola sama', app.includes('aksiKlienBimbinganHTMLV408')
  && app.includes("'Catat Wajib Lapor'"));
cek('aksi tahap lain tidak hilang', app.includes("'Daftar Sidang TPP'")
  && app.includes("'Kirim Srikandi'")
  && app.includes("'Permohonan Nomor Surat Keluar'"));
cek('menu titik tiga lama diganti', !app.includes('toggleMenuAksiV407'));
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
