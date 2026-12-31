// v5.01 — Mobile Detail Tugas ringkas
// (Fayhsa 31 Des 2026 14:24 WIB).
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + String(i).slice(0, 300))); };
const app = readFileSync('public/app.js', 'utf8');
const mobile = readFileSync('../monalisa-mobile/App.js', 'utf8');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' });
  cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek('APP_VERSION v5.01', app.includes("APP_VERSION = 'v5.02'"));
const a = mobile.indexOf('function LaporanPendampinganMobile');
const layar = mobile.slice(a, mobile.indexOf('// ---------- Tab Klien', a));
cek('bawah nama tanpa rincian jenis/tenggat/deskripsi',
  !layar.includes('Tenggat Litmas: ')
  && !layar.includes('{!!t.deskripsi')
  && !layar.includes("klien.no_registrasi ? ' — '"));
cek('nomor sprint tanpa label/rincian bawahnya',
  !layar.includes('Nomor sprint tugas ini')
  && !layar.includes('Sudah terbit — tidak dibuat lagi')
  && layar.includes('sprintTampil.nomor')
  && layar.includes("label=\"Salin nomor sprint\""));
cek('perencanaan tanpa rincian perihal/tempat/ringkasan',
  !layar.includes('sudah terbit — hanya')
  && !layar.includes('pilih\n                      keperluan dan tanggal')
  && !layar.includes('Litmas bukan limpahan: dua Surat Perintah')
  && !layar.includes('Jenis Litmas: {r.jenis_litmas}')
  && layar.includes('Asal usulan belum jelas'));
cek('anev/finalisasi tanpa penjelasan, pemeriksa+nomor tetap',
  !layar.includes('Urutannya: bukti pelaksanaan')
  && !layar.includes('Revisi dikirim ke pemeriksa yang sama')
  && !layar.includes('pm.jenjang_label')
  && !layar.includes('Unggah laporan final (PDF) untuk Pengiriman Srikandi.')
  && layar.includes('Pemeriksa: {anevTampil.pemeriksa_nama}')
  && layar.includes('Nomor surat keluar: '));
cek('langkah/checkpoint label saja',
  !layar.includes('{l.status_label}')
  && !layar.includes('c.tanggal_label'));
cek('bukti tanpa catatan/waktu, lokasi tetap; tahap Kurang tetap',
  !layar.includes('teksCatatan(b.catatan)')
  && !layar.includes('waktuTampil(b.diambil_pada')
  && layar.includes('Lokasi tercatat — lihat di Map')
  && layar.includes('Kurang: {x.kurang')
  && !layar.includes('Diminta: {x.diminta'));
cek('tambah bukti + pendampingan tanpa penjelasan/rincian identitas',
  !layar.includes('Bukti belum lengkap semua')
  && !layar.includes('Ambil foto dulu, lalu unggah')
  && !layar.includes('Alur: unggah bukti foto di bawah')
  && !layar.includes('Tempat / Tanggal Lahir:')
  && !layar.includes('Format laporan mengikuti standar'));
cek('penanda bundle detail tugas ringkas',
  mobile.includes('Bundle 31 Des 2026 · detail tugas ringkas'));
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
