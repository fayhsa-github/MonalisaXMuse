// v5.18 — label Detail Tugas (Fayhsa 31 Des 2026 16:00 WIB):
// label jenis tugas tidak ditampilkan; nomor register klien,
// nomor register Litmas, dan nomor surat keluar dibedakan;
// selesai menampilkan tanggalnya.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + String(i).slice(0, 400))); };
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' });
  cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek('APP_VERSION v5.18', app.includes("APP_VERSION = 'v5.22'"));

const awal = app.indexOf('function detailTugasNomorV518(t) {');
const akhir = app.indexOf('\nasync function openDetailTugasModal', awal);
const nomor = new Function(app.slice(awal, akhir)
  + '\nreturn detailTugasNomorV518;')();
const fayhsa = nomor({
  litmas_no_permintaan: '5/Lit.PB/31/XII/2026',
  litmas_no_registrasi: 'WP.10.PAS.8/T/PK.07.01/5/2026',
  pelaksanaan: { pengiriman_srikandi: {
    nomor_surat_keluar: 'WP.10.PAS.8/T/PK.07.01/5/2026',
    tgl_kirim_srikandi: '2026-12-31' } },
  checkpoint_tahap: [{ sudah: true, tanggal_label: '31 Des 2026' }],
});
cek('nomor WP adalah nomor surat keluar',
  fayhsa.nomorSurat === 'WP.10.PAS.8/T/PK.07.01/5/2026');
cek('nomor register Litmas terpisah dari nomor surat',
  fayhsa.noRegisterLitmas === '5/Lit.PB/31/XII/2026');
cek('tanggal selesai dari kirim Srikandi',
  fayhsa.selesaiTanggal === '2026-12-31');
cek('nomor sama tidak didobel sebagai register Litmas',
  nomor({ litmas_no_permintaan: 'WP.10.PAS.8/T/PK.07.01/5/2026',
    litmas_no_registrasi: 'WP.10.PAS.8/T/PK.07.01/5/2026' })
    .noRegisterLitmas === '');
cek('tanggal selesai cadangan checkpoint terakhir',
  nomor({ checkpoint_tahap: [
    { sudah: true, tanggal_label: '29 Des 2026' },
    { sudah: true, tanggal_label: '31 Des 2026' },
    { sudah: false, tanggal_label: '' }] })
    .selesaiTanggalLabel === '31 Des 2026');

const modal = app.slice(app.indexOf('async function openDetailTugasModal'),
  app.indexOf('\nfunction openCatatanPkModal'));
cek('label jenis tugas hilang dari kepala Detail',
  !modal.includes('detail-eyebrow-v517')
  && !css.includes('.detail-eyebrow-v517'));
cek('label noreg klien tegas',
  modal.includes("'No. Register Klien'"));
cek('label noreg Litmas dan nomor surat terpisah',
  modal.includes("'No. Register Litmas'")
  && modal.includes("'Nomor Surat Keluar'")
  && !modal.includes("'No. Litmas'"));
cek('selesai berlabel tanggal, bukan Berikutnya Selesai',
  modal.includes("['Selesai', nomor518.selesaiTanggal")
  && modal.includes('Tanggal belum tercatat')
  && !modal.includes("'Keadaan'"));

console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
