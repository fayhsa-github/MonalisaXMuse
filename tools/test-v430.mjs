// v4.30 — notifikasi toast tersimpan/gagal/peringatan/info.
// Kata Fayhsa 29 Des 2026 12:05 WIB: simpan berhasil toast
// pojok kanan bawah jelas Tersimpan, gagal merah beralasan,
// tidak menutup tombol, hilang otomatis, terang/gelap HP,
// warna teks semua jenis toast kontras jelas.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama + (ok ? '' : ' ' + String(info).slice(0, 300))); };
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const index = readFileSync('public/index.html', 'utf8');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' }); cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek('APP_VERSION v4.50', app.includes("APP_VERSION = 'v4.95'"));
const toastFn = app.slice(app.indexOf('function toast(msg'), app.indexOf('/* ---------- v3.96'));
cek('judul Tersimpan + Gagal menyimpan + Perhatian + Informasi',
  toastFn.includes("? 'Gagal menyimpan'") && toastFn.includes("'Tersimpan'")
  && toastFn.includes("'Perhatian'") && toastFn.includes("'Informasi'"));
cek('helper simpan/gagal/peringatan/info satu pintu',
  app.includes('function toastTersimpan(pesan)')
  && app.includes('function toastGagalSimpan(galat)')
  && app.includes('function toastPeringatan(pesan)')
  && app.includes('function toastInfo(pesan)'));
cek('sapu simpan utama memakai toastTersimpan',
  (app.match(/toastTersimpan\(/g) || []).length >= 80);
cek('tidak ada toastTersimpan berjenis err',
  !/toastTersimpan\([^\n]*'err'\)/.test(app));
cek('jalur sunyi penerimaan + password kini bertoast',
  app.includes("toastTersimpan('Penerimaan registrasi tersimpan.')")
  && app.includes("toastTersimpan('Password berhasil diganti.')")
  && app.includes('toastGagalSimpan(e)'));
cek('toast hilang otomatis + tombol tutup + aria',
  toastFn.includes("gagal || jenis === 'warn' ? 7000 : 4500")
  && toastFn.includes('toast-tutup-v430')
  && toastFn.includes("setAttribute('aria-live'"));
cek('pojok kanan bawah + safe area + di atas modal',
  css.includes('#toastRoot{right:20px;bottom:calc(20px + env(safe-area-inset-bottom));z-index:1100'));
cek('tidak menutup tombol: badan toast tembus klik',
  css.includes('.toast-v430{pointer-events:none')
  && css.includes('.toast-tutup-v430{pointer-events:auto'));
cek('HP modal terbuka toast naik di atas kaki modal',
  css.includes('body.modal-terbuka-v430 #toastRoot{bottom:calc(86px + env(safe-area-inset-bottom))}')
  && app.includes("document.body.classList.add('modal-terbuka-v430')")
  && app.includes("document.body.classList.remove('modal-terbuka-v430')"));
cek('sukses hijau-navy-emas teks putih kontras',
  css.includes('.toast-v430.ok{background:linear-gradient(135deg,#123f35,#0f2f4f);border-left-color:#22c55e;color:#ffffff}')
  && css.includes('.toast-v430.ok .toast-pesan-v430{color:#ecfdf5}'));
cek('gagal merah teks putih kontras',
  css.includes('.toast-v430.err{background:linear-gradient(135deg,#991b1b,#7f1d1d)')
  && css.includes('.toast-v430.err .toast-pesan-v430{color:#fff1f2}'));
cek('peringatan + info teks kontras',
  css.includes('.toast-v430.warn{background:linear-gradient(135deg,#92400e,#78350f)')
  && css.includes('.toast-v430.warn .toast-pesan-v430{color:#fffbeb}')
  && css.includes('.toast-v430.info{background:linear-gradient(135deg,#16365e,#0f2347)')
  && css.includes('.toast-v430.info .toast-pesan-v430{color:#eff6ff}'));
cek('tema gelap semua jenis toast kontras',
  css.includes('html[data-tema="gelap"] .toast-v430.ok')
  && css.includes('html[data-tema="gelap"] .toast-v430.err')
  && css.includes('html[data-tema="gelap"] .toast-v430.warn')
  && css.includes('html[data-tema="gelap"] .toast-v430.info')
  && css.includes('html[data-tema="gelap"] .toast-pesan-v430{color:#ffffff}'));
cek('info existing bukan sukses: lupa password + lampiran clipboard',
  index.includes("toastInfo('Untuk reset password, hubungi Admin TU.')")
  && app.includes("toastInfo('Screenshot dari clipboard ditambahkan sebagai lampiran.')"));
cek('toast sukses wajib lapor ikut kanan bawah kontras',
  css.includes('.sukses-toast-v396{left:auto;right:20px;bottom:calc(20px + env(safe-area-inset-bottom))')
  && css.includes('html[data-tema="gelap"] .sukses-toast-v396'));
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
