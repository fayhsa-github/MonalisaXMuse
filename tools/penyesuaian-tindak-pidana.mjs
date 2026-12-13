// v1.44 — Penyesuaian data tindak pidana klien/Litmas (keputusan Fayhsa
// 13 Des 2026 butir c: penyesuaian langsung via skrip dry-run + backup,
// angka dilaporkan sebelum apply live).
//
// Pakai:
//   node tools/penyesuaian-tindak-pidana.mjs --db <berkas.db>          (dry-run, tanpa tulis)
//   node tools/penyesuaian-tindak-pidana.mjs --db <berkas.db> --apply  (backup + satu transaksi)
//   tambah --json untuk keluaran mesin.
//
// Aturan (lib/ref-tindak-pidana.js rencanaPenyesuaian):
// - Nama tindak pidana kosong terisi dari pasal bila pasalnya tak ambigu
//   (satu kandidat aktif/historis, atau konteks referensi/nama/UU
//   menyaring jadi satu). Nama yang tidak selaras dengan pasal +
//   referensi yang jelas diperbaiki ke nama referensi itu.
// - Pasal kosong/rusak ("No.", kosong) diisi dari referensi berpasal
//   yang sudah tertaut. Referensi generik/nonaktif diganti baris
//   pasal-level yang jelas.
// - Ambigu ditahan dan dilaporkan (pasal majemuk jo/dan, pasal ada di
//   lebih dari satu aturan tanpa konteks, pasal teks bentrok referensi,
//   pasal tidak ada di referensi, pasal kosong tanpa referensi
//   berpasal) — tidak ditebak, masuk daftar contoh terbatas.
// - Pasal historis TIDAK ditulis ulang ke nomor KUHP baru; yang
//   disesuaikan hanya tautan nama/referensi ke baris pasal aslinya.
// - Koreksi tanggal mustahil Litmas: tahun tgl_permintaan beda tahun
//   noreg + bulan cocok segmen romawi noreg + hasil ganti tahun <=
//   tgl_diterima (cth. 66/Lit.CB/08/VII/2025: 2027-07-03 -> 2025-07-03).
// Dry-run bekerja di salinan sementara (seed v1.44 diterapkan di
// salinan itu) sehingga berkas asal tidak berubah satu byte pun.
// --apply: backup berkas dulu (<db>.bak-penyesuaian-<waktu>), lalu seed
// referensi + rapikan nama duplikat + penyesuaian dalam SATU transaksi;
// idempoten (apply kedua: 0 perubahan penyesuaian).
import { copyFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { DatabaseSync } = require('node:sqlite');
const refTp = require('../lib/ref-tindak-pidana.js');
const akar = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

const args = process.argv.slice(2);
const ambil = (nama) => { const i = args.indexOf(nama); return i >= 0 ? args[i + 1] : null; };
const dbPath = ambil('--db');
const apply = args.includes('--apply');
const json = args.includes('--json');
if (!dbPath || !existsSync(dbPath)) {
  console.error('Pakai: node tools/penyesuaian-tindak-pidana.mjs --db <berkas.db> [--apply] [--json]');
  process.exit(2);
}
const seed = refTp.muatSeedRef(akar);
if (!seed) { console.error('Seed referensi tidak ditemukan (tools/seed-ref-tindak-pidana.json).'); process.exit(2); }

function siapkan(db) {
  const seedHasil = refTp.terapkanSeedRef(db, seed);
  const rapih = refTp.rapikanTindakPidana(db);
  return { seedHasil, rapih };
}
function laporan(mode, db, ekstra = {}) {
  const rencana = refTp.rencanaPenyesuaian(db);
  const refHitung = db.prepare(`SELECT dasar_hukum, status, COUNT(*) c FROM ref_tindak_pidana
    GROUP BY dasar_hukum, status ORDER BY dasar_hukum, status`).all();
  return {
    mode, db: dbPath, ...ekstra,
    referensi: Object.fromEntries(refHitung.map(r => [`${r.dasar_hukum}/${r.status}`, r.c])),
    kategori: rencana.kategori,
    per_tabel: rencana.perTabel,
    baris_berubah: rencana.perubahan.length,
    nama_baru_dibutuhkan: rencana.namaBaru,
    koreksi_tanggal: rencana.koreksiTanggal,
    contoh_ambigu: rencana.contohAmbigu,
    _rencana: rencana,
  };
}
function cetak(hasil) {
  const { _rencana, ...tampil } = hasil;
  if (json) { console.log(JSON.stringify(tampil, null, 1)); return; }
  console.log(`Penyesuaian tindak pidana v1.44 — ${hasil.mode.toUpperCase()} — ${hasil.db}`);
  if (hasil.backup) console.log(`Backup: ${hasil.backup}`);
  if (hasil.seed) console.log(`Seed referensi: tambah ${hasil.seed.tambah}, ubah ${hasil.seed.ubah}, nonaktif ${hasil.seed.nonaktif}, tetap ${hasil.seed.tetap}, duplikat nonaktif ${hasil.seed.duplikat_nonaktif}, padanan ${hasil.seed.padanan}`);
  if (hasil.rapih) console.log(`Nama duplikat digabung: ${hasil.rapih.baris_digabung} baris (klien remap ${hasil.rapih.klien_remap}, Litmas remap ${hasil.rapih.litmas_remap}), pasal nama diisi ${hasil.rapih.pasal_diisi}`);
  console.log('Referensi per dasar/status:', JSON.stringify(hasil.referensi));
  console.log('Per kategori:');
  for (const [k, v] of Object.entries(hasil.kategori)) console.log(`  ${k}: ${v}`);
  console.log('Per tabel:', JSON.stringify(hasil.per_tabel));
  console.log(`Baris berubah (unik): ${hasil.baris_berubah}`);
  if (hasil.nama_baru_dibutuhkan.length) console.log('Nama dropdown baru dibutuhkan:', hasil.nama_baru_dibutuhkan.join(', '));
  for (const k of hasil.koreksi_tanggal) console.log(`Koreksi tanggal Litmas ${k.no_permintaan}: ${k.dari} -> ${k.menjadi} (diterima ${k.tgl_diterima || '-'})`);
  if (hasil.contoh_ambigu.length) {
    console.log('Contoh ambigu ditahan (maks 15):');
    for (const c of hasil.contoh_ambigu) console.log(`  ${c.tabel}#${c.id} pasal=${c.pasal || '-'} tp=${c.tindak_pidana || '-'} ref=${c.referensi || '-'} — ${c.alasan}`);
  }
  if (hasil.diterapkan !== undefined) console.log(`Baris diterapkan: ${hasil.diterapkan}`);
}

if (!apply) {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-penyesuaian-'));
  const salinan = path.join(dir, 'salinan.db');
  try {
    copyFileSync(dbPath, salinan);
    const db = new DatabaseSync(salinan);
    const { seedHasil, rapih } = siapkan(db);
    const hasil = laporan('dry-run', db, { seed: seedHasil, rapih });
    db.close();
    cetak(hasil);
  } finally { rmSync(dir, { recursive: true, force: true }); }
} else {
  const stempel = new Date().toISOString().replace(/[:.]/g, '-');
  const backup = `${dbPath}.bak-penyesuaian-${stempel}`;
  copyFileSync(dbPath, backup);
  const db = new DatabaseSync(dbPath);
  try {
    db.exec('BEGIN');
    const { seedHasil, rapih } = siapkan(db);
    const hasil = laporan('apply', db, { backup, seed: seedHasil, rapih });
    hasil.diterapkan = refTp.terapkanRencanaPenyesuaian(db, hasil._rencana);
    db.exec('COMMIT');
    db.close();
    cetak(hasil);
  } catch (e) {
    try { db.exec('ROLLBACK'); } catch (_) { /* abaikan */ }
    db.close();
    console.error('Apply gagal, transaksi dibatalkan. Backup tetap di', backup);
    console.error(e.message);
    process.exit(1);
  }
}
