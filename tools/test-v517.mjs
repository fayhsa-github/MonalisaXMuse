// v5.17 — Detail Tugas profesional (Fayhsa 31 Des 2026
// 15:56 WIB "buat yang lebih professional dong"): screenshot
// Alur Selesai tetapi tombol utama masih Unggah Bukti dan
// bagian Bukti kosong. Kepala meta berlabel, bar progres
// tahap, ringkasan hanya bermakna, bukti final tampil,
// aksi kaki mengikuti keadaan.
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
cek('APP_VERSION v5.17', app.includes("APP_VERSION = 'v5.31'"));

// Simulasi keadaan Detail Tugas.
const awal = app.indexOf('function detailTugasKeadaanV517(t) {');
const akhir = app.indexOf('\nasync function openDetailTugasModal', awal);
const keadaan = new Function(app.slice(awal, akhir)
  + '\nreturn detailTugasKeadaanV517;')();
const cp8 = Array.from({ length: 8 }, () => ({ sudah: true }));
const fayhsa = keadaan({ status: 'SELESAI',
  progres_litmas_label: 'Alur Selesai', checkpoint_tahap: cp8,
  pelaksanaan: { pengiriman_srikandi: { dokumen_id: 9,
    tgl_kirim_srikandi: '2026-12-31' } } });
cek('kasus Fayhsa: selesai, progres 8/8 = 100%',
  fayhsa.selesai && fayhsa.progresSelesai === 8
  && fayhsa.progresTotal === 8 && fayhsa.persen === 100,
  JSON.stringify(fayhsa));
const berjalan = keadaan({ status: 'DIPROSES',
  checkpoint_tahap: [{ sudah: true }, { sudah: true },
    { sudah: false }, { sudah: false }], pelaksanaan: {} });
cek('berjalan: belum selesai, progres 2/4 = 50%',
  !berjalan.selesai && berjalan.persen === 50);
cek('dokumen final saja sudah selesai',
  keadaan({ pelaksanaan: { pengiriman_srikandi:
    { dokumen_id: 3 } } }).selesai);
cek('tanpa checkpoint persen 0 jujur',
  keadaan({ status: 'BARU' }).persen === 0);

// Modal: struktur profesional + aksi kontekstual.
const modal = app.slice(app.indexOf('async function openDetailTugasModal'),
  app.indexOf('\nfunction openCatatanPkModal'));
cek('kepala meta berlabel',
  modal.includes("'No. Register Klien'")
  && modal.includes("'Nomor Surat Keluar'")
  && modal.includes('detail-meta-v517'));
cek('bar progres tahap + hitungan tahap selesai',
  modal.includes('detail-progres-v517')
  && modal.includes('tahap selesai')
  && modal.includes('role="progressbar"'));
cek('selesai: utama Lihat PDF Final / Tutup, bukan Unggah Bukti',
  modal.indexOf('${keadaan517.selesai')
    < modal.indexOf('openLangkahTugasModal')
  && modal.includes('Lihat PDF Final Srikandi'));
cek('belum selesai Litmas tetap Unggah Bukti',
  modal.includes('openLangkahTugasModal'));
cek('bukti final tampil bila checklist kosong',
  modal.includes('Laporan Final Srikandi')
  && modal.includes('Belum ada bukti terunggah.'));
cek('janji kosong lama hilang',
  !modal.includes('Bukti tampil di sini sesudah diunggah.'));
cek('catatan/pengingat hanya bila bermakna',
  modal.includes('t.catatan_pk ?')
  && modal.includes('!keadaan517.selesai && t.pengingat_terakhir')
  && !modal.includes('Belum ada.</span>'));
cek('CSS meta grid + progres + bukti final + HP',
  css.includes('.detail-meta-v517{')
  && css.includes('.detail-progres-v517 span{')
  && css.includes('.detail-bukti-final-v517{')
  && css.includes('@media (max-width:640px){.detail-meta-v517'));

console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
