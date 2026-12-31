// v5.10 — Modal Unggah Bukti ringkas (Fayhsa
// 31 Des 2026 15:14 WIB "sederhanakan lagi ya",
// screenshot kedua tahap Selesai tetapi form unggah
// penuh tetap tampil): tahap Selesai tinggal daftar
// tersimpan, form ganti berkas terlipat.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + String(i).slice(0, 400))); };
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' });
  cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek('APP_VERSION v5.10', app.includes("APP_VERSION = 'v5.10'"));

const awal = app.indexOf('async function openLangkahTugasModal(id)');
const akhir = app.indexOf('// v3.10 — tombol "Sempurnakan dengan AI"', awal);
const modal = app.slice(awal, akhir);
cek('modal ditemukan', awal > 0 && akhir > awal);
cek('tanpa baris nama/Litmas/status',
  !modal.includes('bukti-klien-v401'));
cek('tanpa hint dua tahap + Diminta',
  !modal.includes('Dua tahap:')
  && !modal.includes('GPS otomatis saat foto dipilih')
  && !modal.includes('Diminta: ${esc(st.diminta'));
cek('tahap Selesai daftar tersimpan ringkas',
  modal.includes('barisTersimpan')
  && modal.includes("barisTersimpan('Foto klien', pel.foto, true)")
  && modal.includes("barisTersimpan('Foto korban', pel.foto_korban, true)")
  && modal.includes("barisTersimpan('Surat tugas Srikandi'"));
cek('form tahap Selesai terlipat Ganti berkas',
  modal.includes('bukti-ganti-v510')
  && modal.includes('<summary>Ganti berkas</summary>')
  && modal.includes('if (!(st && st.selesai)) return isi;'));
cek('tahap belum selesai form tetap',
  modal.includes("slotFotoKoordinatV270(t, 'foto_wawancara'")
  && modal.includes("slotFotoKoordinatV270(t, 'foto_korban'")
  && modal.includes("submitBuktiLangkah(${t.id}, ${t.litmas_id}, 'KLIEN')")
  && modal.includes("submitBuktiLangkah(${t.id}, ${t.litmas_id}, 'PENJAMIN')"));
cek('hint PDF hanya saat belum tersimpan',
  modal.includes("${dok ? '' : '<p class=\"hint\">PDF, maks 10MB.</p>'}")
  && !modal.includes('pilih berkas hanya bila mengganti'));
cek('tombol Asesmen dobel hilang, tab tetap',
  !modal.includes("tombolAsesmenTugasV271(t, 'ghost')")
  && modal.includes("'4. Asesmen'"));
cek('CSS ganti berkas ada', css.includes('.bukti-ganti-v510>summary'));

console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
