// v4.96 — tombol Unggah Bukti / Lihat Surat Perintah di
// kipas aksi Tugas Saya modalnya tidak muncul (Fayhsa
// 31 Des 2026 12:55 WIB). Sebab: lapisan kipas (z-index
// 120) di atas modal (100), dan penangkap klik pratinjau
// menghentikan propagasi sehingga penutup kipas di tombol
// Lihat Surat Perintah tidak pernah jalan — modal terbuka
// di belakang kipas. Perbaikan: openModal + bukaPreviewFile
// menutup kipas dulu, modal-root z-index 130 di atas kipas,
// kegagalan async membuka modal berkabar toast (tidak diam).
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + String(i).slice(0, 300))); };
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' });
  cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek("APP_VERSION v4.96", app.includes("APP_VERSION = 'v4.99'"));

const potong = (awal, akhir) => {
  const a = app.indexOf(awal); if (a < 0) return '';
  const b = app.indexOf(akhir, a + awal.length);
  return b < 0 ? app.slice(a) : app.slice(a, b);
};
const openModal = potong('function openModal(', 'function closeModal(');
cek('openModal menutup kipas aksi dulu',
  openModal.includes('tutupFanAksiV408(false)'));
const preview = potong('async function bukaPreviewFile(',
  '// Satu pintu klik preview');
cek('bukaPreviewFile menutup kipas aksi dulu',
  preview.includes('tutupFanAksiV408(false)'));
cek('penangkap klik pratinjau tetap satu pintu',
  app.includes("closest('[data-preview-url]')")
  && app.includes('bukaPreviewFile(el.getAttribute'));
const zModal = Number((css.match(/\.modal-root\{[^}]*z-index:(\d+)/) || [])[1]);
const zFan = Number((css.match(/\.fan-overlay-v408\{[^}]*z-index:(\d+)/) || [])[1]);
cek('modal-root di atas lapisan kipas', zModal > zFan, zModal + ' vs ' + zFan);
cek('kegagalan async berkabar toast, tidak diam',
  app.includes("addEventListener('unhandledrejection'")
  && app.includes('Tindakan belum berhasil dibuka'));
cek('aksi kipas Unggah Bukti + Lihat Surat Perintah utuh',
  app.includes("label: 'Unggah Bukti Pelaksanaan'")
  && app.includes('openLangkahTugasModal(${t.id})')
  && app.includes("'Lihat Surat Perintah'")
  && app.includes('openRencanaSprintModal(${t.id})'));
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
