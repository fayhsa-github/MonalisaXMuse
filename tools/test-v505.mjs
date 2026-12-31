// v5.05 — Tombol Menunggu Nomor Surat Keluar tidak
// dimunculkan di kipas Tugas Saya (Fayhsa 31 Des 2026
// 14:58 WIB). Status Berikutnya + pemberitahuan nomor
// terbit tetap; Kirim Srikandi tetap sesudah nomor.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + String(i).slice(0, 400))); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' });
  cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek('APP_VERSION v5.05', app.includes("APP_VERSION = 'v5.05'"));
cek('kipas tidak memasukkan penanda menunggu-surat-keluar',
  app.includes("utama.kunci !== 'menunggu-surat-keluar'"));
cek('tidak ada tombol menunggu kedua di kipas',
  !app.includes("items.push({ label: 'Menunggu Nomor Surat Keluar'"));
cek('status Berikutnya server tetap menyebut menunggu nomor',
  server.includes("kode: 'MENUNGGU_NOMOR_SURAT_KELUAR'"));
cek('nomor terbit tetap tampil di kipas',
  app.includes("'Nomor surat keluar ' + ps.nomor_surat_keluar"));

// Simulasi aksiTugasHTML dengan stub kipas.
const awal = app.indexOf('function aksiTugasHTML(t) {');
const akhir = app.indexOf('\nfunction renderTugasSayaTable()', awal);
const kode = app.slice(awal, akhir);
const buat = new Function('fanAksiHTMLV408', 'esc',
  kode + '\nreturn aksiTugasHTML;');
let tertangkap = [];
const aksiMentah = buat((id, items) => { tertangkap = items; return ''; },
  x => String(x));
const aksi = t => { aksiMentah(t); return tertangkap; };
const dasar = { id: 1, klien_id: 2, kedudukan_id: 3, litmas_id: 4,
  status: 'DIPROSES', jenis_tugas: 'Laksanakan Litmas PB',
  klien_nama: 'Contoh',
  sprint_rencana: { keperluan_sprint: [{ terbit: { nomor: 'X/1' } }] } };
const menunggu = aksi({ ...dasar, pelaksanaan: { alur_baru: true,
  tahap: 'FINALISASI', pengiriman_srikandi: { diputuskan: true,
    nomor_surat_keluar: null, status: 'MENUNGGU' } } });
cek('simulasi menunggu: tanpa tombol menunggu + tanpa Kirim Srikandi',
  !menunggu.some(i => /Menunggu Nomor/i.test(i.label))
  && !menunggu.some(i => i.label === 'Kirim Srikandi'),
  JSON.stringify(menunggu.map(i => i.label)));
cek('simulasi menunggu: aksi lain tetap ada',
  menunggu.some(i => i.label === 'Lihat Surat Perintah')
  && menunggu.some(i => i.label === 'Unggah Bukti Pelaksanaan')
  && menunggu.some(i => i.label === 'Detail'),
  JSON.stringify(menunggu.map(i => i.label)));
const bernomor = aksi({ ...dasar, pelaksanaan: { alur_baru: true,
  tahap: 'FINALISASI', pengiriman_srikandi: { diputuskan: true,
    nomor_surat_keluar: 'WP.10.PAS.8/T/PK.07.01/2/2026',
    status: 'MENUNGGU' } } });
cek('simulasi bernomor: Kirim Srikandi + nomor tampil',
  bernomor.some(i => i.label === 'Kirim Srikandi')
  && bernomor.some(i => i.label.startsWith('Nomor surat keluar WP.')),
  JSON.stringify(bernomor.map(i => i.label)));

console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
