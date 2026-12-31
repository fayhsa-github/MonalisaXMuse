// v5.08 — Kirim Srikandi satu langkah (Fayhsa 31 Des 2026
// 15:07 WIB "di sederhanakan lagi aja prosesnya"): unggah
// PDF bertandatangan sekaligus terkirim + SELESAI.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + String(i).slice(0, 300))); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v5.08', app.includes("APP_VERSION = 'v5.16'"));
const modal = app.slice(app.indexOf('async function openKirimSrikandiModal'),
  app.indexOf('/* ---------- Tugas PK'));
cek('satu tombol Unggah PDF & Selesaikan',
  modal.includes('Unggah PDF &amp; Selesaikan'));
cek('tanpa checklist tahap', !modal.includes('⬜')
  && !modal.includes('Sidang Selesai (semua peserta'));
cek('tanpa tombol tahap terpisah',
  !modal.includes('Catat Sudah Dikirim')
  && !modal.includes('Sudah Ditandatangani')
  && !modal.includes('Catat Pengiriman Srikandi Selesai')
  && !app.includes('function kirimSrikandiTugas')
  && !app.includes('async function updateFinalisasiTugas'));
cek('nomor/perihal teks otomatis tetap',
  modal.includes('Nomor surat keluar <b>')
  && !modal.includes('finPerihal'));
cek('sudah terunggah tampil Lihat PDF saja',
  modal.includes('selesai508') && modal.includes('Lihat PDF Final Srikandi'));
cek('sukses unggah = Litmas Selesai',
  modal.includes("judul: 'Litmas Selesai'"));
const upload = server.slice(
  server.indexOf("app.post('/api/sidang/:id/finalisasi/upload'"),
  server.indexOf('// ---------- v4.38'));
cek('server upload langsung SELESAI peserta',
  upload.includes("catatPesertaFinalisasi(f, [sk], 'SELESAI',")
  && upload.includes('hariIniLocal(), req.user.id'));
cek('server tanpa MENUNGGU_TTD dari upload',
  !upload.includes("statusBaru = 'MENUNGGU_TTD'")
  && !upload.includes("? 'MENUNGGU_TTD'"));
cek('surat bersama SELESAI bila semua diputuskan selesai',
  upload.includes('diputuskan508') && upload.includes("status='SELESAI'"));
cek('perihal buku surat keluar dulu',
  upload.includes('suratKeluarLitmasV414(target.litmas_id).perihal'));
cek('nomor wajib sebelum unggah tetap',
  upload.includes('Nomor surat keluar menunggu operator umum dulu, baru upload'));
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
