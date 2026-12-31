import fs from 'node:fs';
import assert from 'node:assert';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const s = fs.readFileSync(new URL('../server.js', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
const st = require('../lib/status-sumber-v513.js');
// 1 status tugas turunan satu definisi
ok(st.statusTugasTurunanV513({ statusTersimpan: 'SELESAI', adaLitmas: true, selesaiFinal: false }) === 'DIPROSES', 'Litmas draft bukan selesai');
ok(st.statusTugasTurunanV513({ statusTersimpan: 'DIPROSES', adaLitmas: true, selesaiFinal: true }) === 'SELESAI', 'Litmas final selesai');
ok(st.statusTugasTurunanV513({ statusTersimpan: 'BARU', adaLitmas: true, selesaiFinal: false }) === 'BARU', 'Litmas baru tetap');
ok(st.statusTugasTurunanV513({ statusTersimpan: 'DIPROSES', otomatisSelesai: true, layanan: 'PENGAWASAN' }) === 'SELESAI', 'non-Litmas penutup selesai');
ok(st.statusTugasTurunanV513({ statusTersimpan: 'SELESAI', otomatisSelesai: false, layanan: 'PENDAMPINGAN' }) === 'DIPROSES', 'pendampingan manual pulih');
ok(st.statusTugasTurunanV513({ statusTersimpan: 'SELESAI', otomatisSelesai: false, layanan: 'PENGAWASAN' }) === 'SELESAI', 'riwayat layanan lain tidak dibuka');
// 2 predikat Litmas berjalan satu teks
const opsi = { punyaTugasSQL: (id) => `PUNYA(${id})`, finalSQL: (id) => `FINAL(${id})`, laluSQL: 'LALU' };
const pred = st.litmasBerjalanSQLV513('l', opsi);
ok(pred.includes("l.status='Selesai' AND PUNYA(l.id) AND NOT FINAL(l.id)"), 'draft menunggu final berjalan');
ok(pred.includes("l.status IN ('Masuk','Diproses') AND NOT LALU"), 'lalu tidak dihitung');
const predTugas = st.litmasBerjalanSQLV513('l', { ...opsi, laluBolehBertugas: true });
ok(predTugas.includes('NOT LALU OR PUNYA(l.id)'), 'gerbang lalu bertugas');
// 3 permukaan memakai predikat yang sama
ok((s.match(/litmasBerjalanSQLV513\(\)/g) || []).length >= 5, 'Beranda/publik/menu/Mona satu predikat');
ok(s.includes('litmasBerjalanSQLV513(true)'), 'gerbang satu Litmas predikat sama');
ok(!s.includes("WHERE l.status IN ('Masuk','Diproses') AND l.arsip_pada IS NULL AND ${litWhere}"), 'Mona bukan status tersimpan saja');
// 4 filter/hitungan/urutan sepakat turunan
ok(s.includes('sinkronStatusTugasV513(db.prepare(`SELECT t.* FROM tugas_pk t'), 'sinkron sebelum hitung/filter daftar');
ok(s.includes('statusSumberV513.statusTugasTurunanV513'), 'tampilan memakai modul');
ok(s.includes('urutan mengikuti status turunan tampil'), 'mobile urut turunan');
// 5 checkpoint penutup = action penutup layanan
const cp = require('../lib/checkpoint-tahap-v402.js');
const akhir = (lay) => cp.CHECKPOINT_PER_LAYANAN_V403[lay].at(-1);
ok(akhir('PENDAMPINGAN') === 'laporan_pendampingan', 'checkpoint pendampingan laporan');
ok(akhir('PENGAWASAN') === 'pengawasan_selesai', 'checkpoint pengawasan selesai');
ok(akhir('KERJA_SOSIAL') === 'jam_kerja_sosial', 'checkpoint jam penuh');
ok(akhir('AFTER_CARE') === 'masa_after_care', 'checkpoint masa berakhir');
ok(akhir('LATIHAN_KERJA') === 'evaluasi_akhir', 'checkpoint evaluasi akhir');
ok(akhir('LITMAS') === 'srikandi' && akhir('PEMBIMBINGAN') === 'pengakhiran', 'Litmas/Pembimbingan tetap');
const daftar = cp.susunCheckpointV402({ registrasi: '2026-12-01', laporan_pendampingan: '2026-12-31' }, 'PENDAMPINGAN');
ok(daftar.at(-1).sudah && daftar.at(-1).label === 'Laporan Pendampingan', 'susun checkpoint penutup');
ok(s.includes('laporanPdpKed') && s.includes('evaluasiAkhirKed'), 'peta checkpoint penutup server');
ok(app.includes("APP_VERSION = 'v5.31'"), 'versi');
console.log(`test-v513 ${n}/${n}`);
