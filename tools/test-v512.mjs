import fs from 'node:fs';
import assert from 'node:assert';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const s = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
// 1 Srikandi Mobile target bug + satu langkah
const mob = s.slice(s.indexOf("/api/mobile/v1/tugas/:id/srikandi"), s.indexOf("nomor-registrasi-litmas"));
ok(!mob.includes('target.litmas_id'), 'mobile tanpa target tak terdefinisi');
ok(mob.includes("suratKeluarLitmasV414(lit.id).perihal"), 'perihal lit.id');
ok(mob.includes("catatPesertaFinalisasi(f, [sk], 'SELESAI'"), 'mobile peserta SELESAI');
// 2 satu Litmas sesudah draft
ok(s.includes("l.status='Selesai' AND ${litmasPunyaTugasSQL('l.id')}"), 'guard draft');
ok(s.includes("NOT ${laporanFinalTeruploadSQL('l.id')}"), 'guard belum final');
ok(app.includes('l.status_tampilan || l.status'), 'UI status turunan');
// 3 finalisasi peserta nomor/perihal bersama tidak ditimpa sebagian
ok(s.includes('semuaPesertaUpload || !f.nomor_surat_keluar'), 'nomor bersama web');
ok(s.includes('semuaPesertaMobile || !f.nomor_surat_keluar'), 'nomor bersama mobile');
// 4 TPP loop
ok(s.includes("sudah.keputusan !== 'Ditunda'"), 'Ditunda daftar ulang');
ok(s.includes('Anev Layak Sidang lagi sebelum daftar ulang'), 'Perlu Perbaikan revisi dulu');
ok(s.includes("['Ditunda','Perlu Perbaikan'].includes(sk.keputusan)) return null"), 'mobile form daftar ulang');
// 5 non-Litmas pipeline
const alur = require('../lib/alur-episode-v464.js');
const rows = [
  { status_turunan: 'BERJALAN', tahap_turunan: 'PELAKSANAAN', litmas_id: 1 },
  { status_turunan: 'BERJALAN', tahap_turunan: 'PELAKSANAAN', litmas_id: null },
  { status_turunan: 'BERJALAN', tahap_turunan: 'PELAKSANAAN', litmas_id: null },
];
const per = alur.hitungPerTahap(rows, 0, {});
ok(per.find(x => x.tahap === 'PELAKSANAAN').jumlah === 1, 'pipeline Litmas saja');
ok(s.includes("tambah('finalisasi_peserta', 'dokumen_id'"), 'dokumen per peserta');
ok(s.includes("tambah('finalisasi_peserta', 'nomor_surat_keluar'"), 'nomor per peserta');
ok(s.includes('litmas_episode_id'), 'pipeline saudara episode');
ok(s.includes('perluPerbaikanTppTerakhirV512'), 'loop revisi TPP');
ok(s.includes("['Disetujui','Ditolak'].includes(sk.keputusan)"), 'finalisasi bukan Perlu Perbaikan');
ok(app.includes("APP_VERSION = 'v5.20'"), 'versi');
console.log(`test-v512 ${n}/${n}`);
