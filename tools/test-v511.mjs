// v5.14 — Tombol info Nomor surat keluar hilang dari
// kipas Tugas Saya (Fayhsa 31 Des 2026 15:23 WIB):
// nomor terbaca di kolom Litmas/Tugas, pemberitahuan,
// dan modal Kirim Srikandi; kipas final bernomor
// tinggal Kirim Srikandi + Detail.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + String(i).slice(0, 400))); };
const app = readFileSync('public/app.js', 'utf8');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' });
  cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek('APP_VERSION v5.14', app.includes("APP_VERSION = 'v5.26'"));
cek('tidak ada item info nomor surat keluar di kipas',
  !app.includes("'Nomor surat keluar ' + ps.nomor_surat_keluar"));
cek('nomor tetap tampil di modal Kirim Srikandi',
  app.includes('Nomor surat keluar <b>${esc(ps.nomor_surat_keluar)}</b>'));

// Simulasi aksiTugasHTML dengan stub kipas.
const awal = app.indexOf('function tugasSelesaiDetailLangsungV519(t) {');
const akhir = app.indexOf('\nfunction renderTugasSayaTable()', awal);
const buat = new Function('fanAksiHTMLV408', 'esc',
  app.slice(awal, akhir) + '\nreturn aksiTugasHTML;');
let tertangkap = [];
const mentah = buat((id, items) => { tertangkap = items; return ''; },
  x => String(x));
const aksi = t => { mentah(t); return tertangkap.map(i => i.label); };
const dasar = { id: 1, klien_id: 2, kedudukan_id: 3, litmas_id: 4,
  status: 'DIPROSES', jenis_tugas: 'Laksanakan Litmas PB',
  klien_nama: 'Contoh',
  sprint_rencana: { keperluan_sprint: [{ terbit: { nomor: 'X/1' } }] } };

const final = aksi({ ...dasar, pelaksanaan: { alur_baru: true,
  tahap: 'FINALISASI', pengiriman_srikandi: { diputuskan: true,
    nomor_surat_keluar: 'WP.10.PAS.8/T/PK.07.01/5/2026',
    status: 'MENUNGGU' } } });
cek('final bernomor: hanya Kirim Srikandi + Detail',
  final.join('|') === 'Kirim Srikandi|Detail', final.join('|'));

const menunggu = aksi({ ...dasar, pelaksanaan: { alur_baru: true,
  tahap: 'FINALISASI', pengiriman_srikandi: { diputuskan: true,
    nomor_surat_keluar: null, status: 'MENUNGGU' } } });
cek('final belum nomor: hanya Detail',
  menunggu.join('|') === 'Detail', menunggu.join('|'));

const awalT = aksi({ ...dasar, pelaksanaan: { alur_baru: true,
  tahap: 'PELAKSANAAN' } });
cek('tahap awal tidak berubah: sprint + bukti + asesmen + detail',
  awalT.includes('Lihat Surat Perintah')
  && awalT.includes('Unggah Bukti Pelaksanaan')
  && awalT.includes('Asesmen') && awalT.includes('Detail'),
  awalT.join('|'));

console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
