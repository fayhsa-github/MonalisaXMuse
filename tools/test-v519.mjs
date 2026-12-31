// v5.19 — tugas selesai tombol Detail langsung (Fayhsa
// 31 Des 2026 16:00 WIB "kalo dah selesai langsung aja
// detail tombolnya"): baris Tugas Saya Alur Selesai menu
// Aksi isinya cuma Detail, jadi tombolnya langsung Detail.
// Pengecualian Kirim Srikandi belum terunggah (v5.15).
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + String(i).slice(0, 400))); };
const app = readFileSync('public/app.js', 'utf8');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' });
  cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek('APP_VERSION v5.19', app.includes("APP_VERSION = 'v5.29'"));

const awal = app.indexOf('function tugasSelesaiDetailLangsungV519(t) {');
const akhir = app.indexOf('\nfunction aksiTugasHTML', awal);
const langsung = new Function(app.slice(awal, akhir)
  + '\nreturn tugasSelesaiDetailLangsungV519;')();

cek('kasus Fayhsa: Alur Selesai + dokumen final = Detail langsung',
  langsung({ status: 'SELESAI', progres_litmas_label: 'Alur Selesai',
    pelaksanaan: { pengiriman_srikandi: { diputuskan: true,
      nomor_surat_keluar: 'WP.10.PAS.8/T/PK.07.01/5/2026',
      dokumen_id: 9 } } }));
cek('tugas non-Litmas SELESAI = Detail langsung',
  langsung({ status: 'SELESAI', pelaksanaan: {} }));
cek('status turunan SELESAI = Detail langsung',
  langsung({ status: 'DIPROSES', status_turunan: 'SELESAI',
    pelaksanaan: {} }));
cek('diputuskan + bernomor, PDF belum terunggah = menu Aksi tetap (Kirim Srikandi)',
  !langsung({ status: 'SELESAI',
    pelaksanaan: { pengiriman_srikandi: { diputuskan: true,
      keputusan: 'Disetujui',
      nomor_surat_keluar: 'WP.10.PAS.8/T/PK.07.01/5/2026',
      dokumen_id: null } } }));
cek('menunggu nomor surat keluar = Detail langsung (v5.05)',
  langsung({ status: 'SELESAI',
    pelaksanaan: { pengiriman_srikandi: { diputuskan: true,
      keputusan: 'Disetujui', nomor_surat_keluar: null,
      dokumen_id: null } } }));
cek('tugas berjalan = menu Aksi seperti biasa',
  !langsung({ status: 'DIPROSES', pelaksanaan: {} })
  && !langsung({ status: 'BARU', pelaksanaan: {} }));
cek('Perlu Perbaikan belum selesai = menu Aksi seperti biasa',
  !langsung({ status: 'DIPROSES',
    pelaksanaan: { pengiriman_srikandi: { diputuskan: true,
      keputusan: 'Perlu Perbaikan',
      nomor_surat_keluar: 'WP.10.PAS.8/T/PK.07.01/5/2026',
      dokumen_id: null } } }));

const cabang = app.slice(app.indexOf('function aksiTugasHTML(t) {'),
  app.indexOf('const pel = t.pelaksanaan',
    app.indexOf('function aksiTugasHTML(t) {')));
cek('cabang selesai: tombol Detail langsung membuka Detail Tugas',
  cabang.includes('detail-langsung-v519')
  && cabang.includes('openDetailTugasModal(${t.id})')
  && cabang.includes('>Detail</button>'));
cek('cabang selesai: tanpa menu Aksi / toggle kipas',
  !cabang.includes('toggleFanAksiV408')
  && !cabang.includes('fanAksiHTMLV408'));
cek('menu Aksi pill tugas berjalan tetap (v5.14)',
  app.includes("'pill') + ttd; // v5.14 pill teks biasa"));

console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
