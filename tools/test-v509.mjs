// v5.09 — Modal Kirim Srikandi ringkas teks (Fayhsa
// 31 Des 2026 15:07 WIB "tampilan modalnya juga gak
// perlu penuh teks begitu"): tanpa baris Litmas/hasil
// sidang, tanpa perihal, hint satu frasa.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + String(i).slice(0, 400))); };
const app = readFileSync('public/app.js', 'utf8');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' });
  cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek('APP_VERSION v5.09', app.includes("APP_VERSION = 'v5.09'"));

const awal = app.indexOf('async function openKirimSrikandiModal(id)');
const akhir = app.indexOf('async function uploadFinalisasiTugas', awal);
const modal = app.slice(awal, akhir);
cek('modal ditemukan', awal > 0 && akhir > awal);
cek('tanpa baris Litmas/hasil sidang',
  !modal.includes('Hasil sidang') && !modal.includes('keputusanBadge'));
cek('tanpa perihal di modal', !modal.includes('ps.perihal'));
cek('tanpa checklist/penjelasan panjang',
  !modal.includes('Sidang Selesai (semua peserta')
  && !modal.includes('Litmas langsung selesai')
  && !modal.includes('Unggahan dibuka sesudah'));
cek('nomor surat keluar tetap tampil',
  modal.includes('Nomor surat keluar <b>'));
cek('label PDF pendek + hint satu frasa',
  modal.includes('>PDF bertandatangan<input')
  && modal.includes("'Maks 10 MB, PDF saja.'")
  && modal.includes("'Menunggu nomor surat keluar operator.'"));
cek('sudah terunggah ringkas',
  modal.includes('Sudah terunggah')
  && !modal.includes('PDF bertandatangan sudah terunggah'));
cek('satu tombol Unggah PDF & Selesaikan tetap',
  modal.includes('Unggah PDF &amp; Selesaikan')
  && modal.includes('Lihat PDF Final Srikandi'));

console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
