// v4.25 — modal Asesmen rapi: foto tengah, otomatis tugas.
// Kata Fayhsa 29 Des 2026 11:33 WIB.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + i)); };
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const server = readFileSync('server.js', 'utf8');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.50', app.includes("APP_VERSION = 'v4.64'"));
const awal = app.indexOf('async function openAsesmenModal');
const seg = app.slice(awal, app.indexOf('// v2.73 indikator', awal));
cek('foto tengah keterangan bawah + Ganti/Hapus seperti Profil',
  seg.includes('asesmen-kepala-v425') && seg.includes('asesmen-foto-tengah-v425')
  && seg.includes('asesmen-keterangan-v425')
  && seg.includes("'Ganti Foto'") && seg.includes('Hapus Foto')
  && seg.includes('hapusFotoKlien(${kid}, true)')
  && css.includes('align-items:center;text-align:center'));
cek('tanpa input manual layanan/tanggal/tujuan/tempat dobel',
  !seg.includes('id="asTgl"') && !seg.includes('id="asTujuan"')
  && !seg.includes('id="asLokasi"') && seg.includes('asesmen-otomatis-v425')
  && seg.includes('perluPilihLayanan425'));
cek('konteks tugas dikirim + otomatis server',
  seg.includes("q425.set('tugas_id'") && server.includes('function asesmenOtomatisV425')
  && server.includes('rencana_tanggal_pelaksanaan')
  && server.includes('otomatis: asesmenOtomatisV425'));
cek('simpan memakai otomatis + server mengisi kosong',
  app.includes('ASESMEN_FORM.otomatisIsi')
  && server.includes('const oto425 = asesmenOtomatisV425')
  && server.includes('tujuan425') && server.includes('lokasi425'));
cek('judul modal singkat + skor chip + tab berlabel HP',
  seg.includes("openModal('Asesmen',")
  && app.includes('asesmen-skor-chip') && app.includes('asesmen-tabs-v425')
  && css.includes('.asesmen-tabs-v425 .tab-adaptif button:not(.active) .tab-label{max-width:none;opacity:1}'));
cek('ganti/hapus foto kembali ke form asesmen',
  app.includes('ganti foto dari modal Asesmen kembali')
  && app.includes('hapus dari modal Asesmen: kembali'));
cek('manual tidak berubah (isian manual tetap)',
  app.includes('submitAsesmenManualV278') && app.includes('asMan_'));
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
