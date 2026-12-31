// v5.07 — Upload PDF bertandatangan "Sidang tidak
// ditemukan" (Fayhsa 31 Des 2026 15:06 WIB): payload
// ringkas Tugas Saya memotong sidang_id pengiriman
// Srikandi, modal memanggil /api/sidang/undefined/...
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + String(i).slice(0, 400))); };
const app = readFileSync('public/app.js', 'utf8');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' });
  cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek('APP_VERSION v5.07', app.includes("APP_VERSION = 'v5.07'"));

const require = createRequire(import.meta.url);
const { ringkasBaris } = require('../lib/paginasi-ringkas-v465.js');
const psPenuh = { sidang_id: 7, sidang_klien_id: 11,
  no_sidang: 'TPP-20261231-1599', tanggal_sidang: '2026-12-31',
  keputusan: 'Disetujui', catatan_keputusan: 'ok',
  tanggal_keputusan: '2026-12-31', diputuskan: 1,
  sidang_selesai: 1, finalisasi_id: 3, status: null,
  status_surat: 'DRAFT_FINALISASI', tgl_kirim_srikandi: null,
  nomor_surat_keluar: 'WP.10.PAS.8/T/PK.07.01/5/2026',
  tanggal_nomor_surat_keluar: '2026-12-31',
  status_nomor_surat_keluar: 'TERBIT', perihal: 'test simulasi',
  dokumen_id: null, tgl_upload_final: null, terkirim: 0,
  boleh_kirim: 1, boleh_selesai: 0, laporan_terupload: 0,
  permintaan_nomor: { status: 'TERBIT' } };
const ringkas = ringkasBaris('tugas', { id: 1, litmas_id: 4,
  pelaksanaan: { tahap: 'SIDANG_TPP', pengiriman_srikandi: psPenuh } });
const ps = ringkas.pelaksanaan.pengiriman_srikandi;
for (const f of ['sidang_id', 'sidang_klien_id', 'no_sidang',
    'tanggal_sidang', 'keputusan', 'sidang_selesai', 'perihal',
    'boleh_kirim', 'boleh_selesai', 'terkirim'])
  cek('ringkas membawa ' + f, ps[f] === psPenuh[f], JSON.stringify(ps));
cek('URL upload tidak undefined',
  ('/api/sidang/' + ps.sidang_id + '/finalisasi/upload')
    === '/api/sidang/7/finalisasi/upload');

cek('modal Kirim Srikandi ambil detail segar',
  app.includes('async function openKirimSrikandiModal(id)')
  && app.includes('segar507'));
cek('guard sidang_id upload + update finalisasi',
  (app.match(/!ps\.sidang_id/g) || []).length >= 2
  && app.includes('Data sidang tugas ini belum terbaca'));

cek('modal tanpa isian nomor/perihal + Simpan Perihal',
  !app.includes('finPerihal') && !app.includes('Simpan Perihal')
  && !app.includes('simpanFinalisasiTugas'));
const server507 = readFileSync('server.js', 'utf8');
cek('perihal otomatis dari Buku Surat Keluar',
  server507.includes('perihal: suratKeluarV414.perihal || sk.perihal')
  && server507.includes('perihalOperator')
  && server507.includes('buku_perihal'));
cek('nomor tampil teks saja di modal',
  app.includes('Nomor surat keluar <b>'));

console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
