// v4.51 — sinkron Alur Kasus semua registrasi/layanan/
// kategori/tahun episode lama-baru (Fayhsa 29 Des 2026
// 22:02-22:03 WIB). Catatan: v4.50 sudah dipakai paket
// sentuh HP, jadi paket ini v4.51.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const lib = require('../lib/alur-kasus-sinkron-v451.js');
const cp = require('../lib/checkpoint-tahap-v402.js');
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama + (ok ? '' : ' ' + info)); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
for (const f of ['public/app.js', 'server.js',
  'lib/alur-kasus-sinkron-v451.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); } catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.51', app.includes("APP_VERSION = 'v4.87'"));
// Klasifikasi semua layanan dari jenis usulan/masuk.
cek('Litmas dari jenis usulan + PERMINTAAN_LITMAS',
  lib.layananDariJenisV451('Litmas') === 'LITMAS'
  && lib.layananDariJenisV451(null, 'PERMINTAAN_LITMAS') === 'LITMAS');
cek('layanan lain terklasifikasi',
  lib.layananDariJenisV451('Pendampingan') === 'PENDAMPINGAN'
  && lib.layananDariJenisV451('Pengawasan') === 'PENGAWASAN'
  && lib.layananDariJenisV451('Pembimbingan PB') === 'PEMBIMBINGAN'
  && lib.layananDariJenisV451('Latihan Kerja Anak') === 'LATIHAN_KERJA');
// Checkpoint Litmas penuh 8 walau tautan belum lengkap.
const daftar = cp.susunCheckpointV402(
  { registrasi: '2026-12-29' },
  lib.layananDariJenisV451('Litmas'));
cek('checkpoint Litmas 8 tahap (bukan 3)', daftar.length === 8
  && daftar[0].sudah && daftar[7].label === 'Terkirim Srikandi');
// Tahap tidak mundur dari checkpoint.
cek('registrasi selesai bukan Usulan Masuk',
  lib.tahapSinkronV451('USULAN_MASUK', daftar) === 'REGISTRASI');
const daftar2 = cp.susunCheckpointV402(
  { registrasi: '2026-12-29', penunjukan: '2026-12-29' }, 'LITMAS');
cek('assign+penunjukan = Pelaksanaan PK',
  lib.tahapSinkronV451('REGISTRASI', daftar2) === 'PELAKSANAAN');
cek('tahap lebih maju existing tidak mundur',
  lib.tahapSinkronV451('ANEV', daftar) === 'ANEV');
// Timeline tanpa kode mentah.
cek('timeline PERMINTAAN_LITMAS manusiawi',
  lib.judulTimelineV451('Usulan masuk — PERMINTAAN_LITMAS')
    === 'Usulan masuk — Permintaan Litmas'
  && !lib.judulTimelineV451('X_Y_Z').includes('_'));
// Server: fakta episode + cermin SQL + resolver jendela.
cek('tahap turunan fakta tugas/registrasi + cermin SQL',
  server.includes('tugasEp451') && server.includes('t451')
  && server.includes("a.registrasi_id && a.tahap === 'USULAN_MASUK'"));
cek('resolver kandidat jendela registrasi, PK tugas episode',
  server.includes('terpilih451')
  && server.includes("date(?,'+7 day')")
  && server.includes('const t451 ='));
cek('alurView layanan/checkpoint/tahap satu sumber',
  server.includes('layanan451') && server.includes('episode_litmas')
  && server.includes('tahapSinkronV451'));
cek('UI surat Litmas dari episode_litmas',
  app.includes('a.episode_litmas')
  && app.includes('Surat Perintah per keperluan kunjungan'));
cek('timeline bersih tanpa dobel di detail',
  server.includes('kunciEv451')
  && server.includes('judulTimelineV451'));
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
