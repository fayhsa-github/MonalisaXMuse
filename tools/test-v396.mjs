// Uji v3.96 — success screen pilihan Fayhsa
// (29 Des 2026 01:26 WIB): B ring burst kalem Litmas
// selesai finalisasi Srikandi, C toast tenang wajib
// lapor, D kartu tiket Surat Perintah nomor+Unduh PDF,
// E lembar aksi berikut sesudah upload bukti/dokumen.
// A order tracker TIDAK dipilih, tidak dipasang.
// Statis + simulasi DOM komponen web + statis mobile,
// tanpa Playwright. Jalankan: node tools/test-v396.mjs
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const mobile = readFileSync('../monalisa-mobile/App.js', 'utf8');

console.log('== Sintaks + versi ==');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' });
  cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek('APP_VERSION v3.96 satu sumber',
  app.includes("const APP_VERSION = 'v3.96';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('A order tracker tidak dipasang',
  !/suksesTracker|order-tracker/i.test(app + css + mobile));

console.log('== Komponen web B/C/D/E ==');
for (const fn of ['suksesRingBurstV396', 'suksesToastTenangV396',
  'suksesKartuTiketV396', 'suksesLembarAksiV396', 'suksesTutupV396']) {
  cek('fungsi ' + fn, app.includes('function ' + fn));
}
cek('logo asli + navy-emas + gerak dikurangi',
  app.includes('src="logo-mark.svg"')
  && css.includes('.sukses-ring-burst-v396')
  && css.includes('@media(prefers-reduced-motion:reduce)')
  && css.includes('.sukses-ring-v396-a,.sukses-ring-v396-b{animation:none'));
cek('bisa ditutup tombol/Escape/backdrop + toast hilang sendiri',
  app.includes("e.key === 'Escape'")
  && app.includes('if (e.target === r) suksesTutupV396()')
  && app.includes('setTimeout(suksesTutupV396, 5200)'));

console.log('== Momen web tersambung ==');
cek('B Litmas selesai finalisasi Srikandi',
  app.includes("body.status === 'SELESAI'")
  && app.includes("suksesRingBurstV396({ judul: 'Litmas Selesai'"));
cek('C wajib lapor toast tenang (form + hasil)',
  (app.match(/suksesToastTenangV396\('Wajib lapor tercatat/g) || []).length === 2);
cek('D kartu tiket nomor + Unduh PDF tiga pintu ber-PDF',
  (app.match(/suksesKartuTiketV396\(/g) || []).length >= 4
  && app.includes('>⬇ Unduh PDF</button>')
  && app.includes('cetakSuratPerintah(r.catatan.id, r.nomor)'));
cek('D nomor saja tetap toast tanpa janji PDF',
  app.includes("tercatat di Buku Register Surat Perintah.'"));
cek('E lembar aksi bukti + draft + PDF final',
  app.includes("judul: 'Bukti tersimpan'")
  && app.includes("judul: 'Laporan draft terunggah'")
  && app.includes("judul: 'PDF bertandatangan terunggah'"));
cek('gagal tetap toast galat, bukan success screen',
  app.includes("toast('Wajib lapor gagal dicatat'") === false
  && app.includes("throw new Error(d.error || 'Wajib lapor gagal dicatat')")
  && app.includes("catch (e) { toast(e.message, 'err'); }"));

console.log('== Simulasi DOM komponen ==');
const awal = app.indexOf('let SUKSES_V396_TIMER');
const akhir = app.indexOf('function openModal', awal);
const kode = app.slice(awal, akhir);
function buatEl() {
  return { id: '', className: '', innerHTML: '', children: [],
    listeners: {}, dataset: {},
    setAttribute() {}, focus() {}, remove() { this.dihapus = true; },
    addEventListener(k, f) { this.listeners[k] = f; },
    querySelector() { return buatEl(); },
    querySelectorAll() { return []; } };
}
const badan = { anak: [], appendChild(el) { this.anak.push(el); } };
const konteks = {
  console, setTimeout, clearTimeout,
  esc: (x) => String(x ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;'),
  document: { body: badan, createElement: buatEl,
    getElementById: (id) => badan.anak.find(a => a.id === id && !a.dihapus) || null,
    addEventListener() {}, removeEventListener() {} },
};
vm.createContext(konteks);
vm.runInContext(kode, konteks);
konteks.suksesRingBurstV396({ judul: 'Litmas Selesai', pesan: 'Uji' });
let el = badan.anak[badan.anak.length - 1];
cek('B tampil ring + centang + logo',
  el.innerHTML.includes('sukses-ring-burst-v396')
  && el.innerHTML.includes('logo-mark.svg')
  && el.innerHTML.includes('Litmas Selesai'));
konteks.suksesTutupV396();
cek('B bisa ditutup', el.dihapus === true);
konteks.suksesKartuTiketV396({ nomor: 'WP.10.PAS.8/PK.07.01/001',
  perihal: 'Uji', onUnduh: () => {} });
el = badan.anak[badan.anak.length - 1];
cek('D tampil nomor + Unduh PDF',
  el.innerHTML.includes('WP.10.PAS.8/PK.07.01/001')
  && el.innerHTML.includes('Unduh PDF'));
konteks.suksesLembarAksiV396({ judul: 'Bukti tersimpan',
  aksi: [{ label: 'Lanjut', utama: true, fn: () => {} }] });
el = badan.anak[badan.anak.length - 1];
cek('E tampil lembar + aksi berikut',
  el.className.includes('sukses-root-lembar-v396')
  && el.innerHTML.includes('Bukti tersimpan'));
konteks.suksesToastTenangV396('Wajib lapor tercatat');
el = badan.anak[badan.anak.length - 1];
cek('C tampil toast tenang', el.className === 'sukses-toast-v396'
  && el.innerHTML.includes('Wajib lapor tercatat'));
konteks.suksesTutupV396();

console.log('== Mobile ==');
cek('komponen SuksesV396 + Modal + logo asli',
  mobile.includes('function SuksesV396')
  && mobile.includes('LOGO_NAVY') && mobile.includes('LOGO_PUTIH'));
cek('B ring Srikandi mobile',
  mobile.includes("jenis: 'ring', judul: 'Litmas Selesai'"));
cek('C toast wajib lapor mobile tidak menghalangi sentuhan',
  mobile.includes("jenis: 'toast'")
  && mobile.includes('pointerEvents="box-none"'));
cek('D tiket Surat Perintah mobile + Unduh PDF',
  (mobile.match(/jenis: 'tiket'/g) || []).length === 2
  && mobile.includes("'⬇ Unduh PDF'"));
cek('E lembar aksi bukti + draft mobile',
  mobile.includes("jenis: 'lembar', judul: 'Bukti tersimpan'")
  && mobile.includes("jenis: 'lembar', judul: 'Laporan draft terunggah'"));
cek('antre offline mobile bukan success screen',
  mobile.includes('tersimpan aman di HP ini')
  && !mobile.includes("jenis: 'toast',\n        pesan: 'Belum ada sinyal"));
cek('gerak dikurangi mobile dihormati',
  mobile.includes('useKurangiGerak()')
  && mobile.includes('kurangiGerak ? 0 : nilai.interpolate'));

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
