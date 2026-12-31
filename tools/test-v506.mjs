// v5.06 — Tombol kipas Tugas Saya disesuaikan status
// progres (Fayhsa 31 Des 2026 15:02 WIB): tahap lanjut
// Litmas tanpa tombol tahap lama.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + String(i).slice(0, 400))); };
const app = readFileSync('public/app.js', 'utf8');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' });
  cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek('APP_VERSION v5.07', app.includes("APP_VERSION = 'v5.07'"));
cek('penanda tahap lanjut v5.06', app.includes('tahapLanjutV506'));

const awal = app.indexOf('function aksiTugasHTML(t) {');
const akhir = app.indexOf('\nfunction renderTugasSayaTable()', awal);
const buat = new Function('fanAksiHTMLV408', 'esc',
  app.slice(awal, akhir) + '\nreturn aksiTugasHTML;');
let tertangkap = [];
const mentah = buat((id, items) => { tertangkap = items; return ''; }, x => String(x));
const aksi = t => { mentah(t); return tertangkap.map(i => i.label); };
const dasar = { id: 1, klien_id: 2, kedudukan_id: 3, litmas_id: 4,
  status: 'DIPROSES', jenis_tugas: 'Laksanakan Litmas PB',
  klien_nama: 'Contoh',
  sprint_rencana: { keperluan_sprint: [{ terbit: { nomor: 'X/1' } }] } };

const awalT = aksi({ ...dasar, pelaksanaan: { alur_baru: true, tahap: 'PELAKSANAAN' } });
cek('tahap pelaksanaan: sprint + bukti + asesmen + detail',
  awalT.includes('Lihat Surat Perintah')
  && awalT.includes('Unggah Bukti Pelaksanaan')
  && awalT.includes('Asesmen') && awalT.includes('Detail'), awalT.join('|'));

const antrean = aksi({ ...dasar, pelaksanaan: { alur_baru: true, tahap: 'ANTRIAN_TPP' } });
cek('antrean TPP: hanya Daftar Sidang TPP + Detail',
  antrean.join('|') === 'Daftar Sidang TPP|Detail', antrean.join('|'));

const sidang = aksi({ ...dasar, pelaksanaan: { alur_baru: true, tahap: 'SIDANG_TPP' } });
cek('sidang TPP menunggu keputusan: hanya Detail',
  sidang.join('|') === 'Detail', sidang.join('|'));

const final = aksi({ ...dasar, pelaksanaan: { alur_baru: true,
  tahap: 'FINALISASI', pengiriman_srikandi: { diputuskan: true,
    nomor_surat_keluar: 'WP.10.PAS.8/T/PK.07.01/5/2026', status: 'MENUNGGU' } } });
cek('final bernomor: Kirim Srikandi + nomor + Detail, tanpa bukti/asesmen/sprint',
  final.includes('Kirim Srikandi')
  && final.some(l => l.startsWith('Nomor surat keluar WP.'))
  && final.includes('Detail')
  && !final.includes('Unggah Bukti Pelaksanaan')
  && !final.includes('Asesmen')
  && !final.includes('Lihat Surat Perintah'), final.join('|'));

const menunggu = aksi({ ...dasar, pelaksanaan: { alur_baru: true,
  tahap: 'FINALISASI', pengiriman_srikandi: { diputuskan: true,
    nomor_surat_keluar: null, status: 'MENUNGGU' } } });
cek('final belum nomor: hanya Detail', menunggu.join('|') === 'Detail', menunggu.join('|'));

const nonLitmas = aksi({ ...dasar, litmas_id: null,
  jenis_tugas: 'Pengawasan Berkala',
  selesai_otomatis: { layanan: 'PENGAWASAN' },
  pelaksanaan: null });
cek('non-Litmas tidak berubah: aksi layanan + asesmen + detail',
  nonLitmas.includes('Catat Langkah Pengawasan')
  && nonLitmas.includes('Asesmen') && nonLitmas.includes('Detail'),
  nonLitmas.join('|'));

console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
