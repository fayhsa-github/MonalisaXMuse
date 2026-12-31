// v5.34 — sapu tampilan semua halaman (Fayhsa 31 Des 2026
// 18:58 WIB): keterangan layar panjang dipangkas satu
// kalimat pendek, padding/jarak objek satu token 4px.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n
    + (ok ? '' : ' ' + String(i).slice(0, 300))); };
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const mobile = readFileSync('../monalisa-mobile/App.js', 'utf8');
try { execFileSync('node', ['--check', 'public/app.js'],
  { stdio: 'pipe' }); cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek("APP_VERSION v5.34", app.includes("APP_VERSION = 'v5.34'"));
// Keterangan layar (hint/muted/stat-sub) literal tanpa
// sisipan dinamis: tidak ada lagi yang >140 karakter,
// kecuali baris dokumen cetak (tim pemeriksa/jawaban).
const panjang = [];
for (const m of app.matchAll(
    /class="([^"]*(?:hint|muted|stat-sub)[^"]*)"[^>]*>([^<]{20,})</g)) {
  const t = m[2].replace(/\s+/g, ' ').trim();
  if (t.length > 140 && !t.includes('${') && !t.includes("' +")
      && !t.startsWith('Tim pemeriksa')
      && !t.startsWith('Jawaban:')) panjang.push(t);
}
cek('keterangan layar >140 karakter habis disapu',
  panjang.length === 0, panjang[0]);
cek('contoh pangkasan nomor per klasifikasi tampil pendek',
  app.includes('Nomor urut otomatis per kode klasifikasi.')
  && app.includes('Sprint tugas dari Tugas Saya'));
cek('teks lama berparagraf hilang',
  !app.includes('Nomor ditentukan oleh sistem secara berurutan')
  && !app.includes('Gambar tanda tangan Anda sekali di sini'));
const blok = css.slice(css.indexOf('/* v5.34'));
cek('token padding/jarak satu sumber kelipatan 4px',
  blok.includes('--pad-kartu:20px')
  && blok.includes('--pad-modal:20px')
  && blok.includes('--jarak-objek:12px')
  && blok.includes('--jarak-bagian:16px')
  && blok.includes('--jarak-baris:8px'));
cek('kartu/grid/toolbar/modal memakai token jarak',
  blok.includes('#appView .card{padding:var(--pad-kartu)')
  && blok.includes('#appView .grid,#appView .grid-2')
  && blok.includes('#appView .toolbar{gap:var(--jarak-baris)')
  && blok.includes('.modal-body{padding:var(--jarak-baris)'));
cek('HP padding 16px, cetak tidak disentuh',
  blok.includes('@media (max-width:640px)')
  && blok.includes('#appView .card{padding:16px}')
  && blok.includes('@media print'));
cek('blok v5.34 tanpa hex baru',
  !/#[0-9A-Fa-f]{3,8}\b/.test(blok));
cek('penanda bundle Mobile sapu tampilan',
  mobile.includes('Bundle 31 Des 2026 · Sapu tampilan semua halaman'));
cek('aturan tercatat AGENTS + standar UI',
  readFileSync('AGENTS.md', 'utf8').includes('Sapu tampilan semua halaman (v5.34')
  && readFileSync('docs/standar-ui-monalisa.md', 'utf8')
    .includes('Sapu semua halaman (v5.34)'));
console.log('\n' + lulus + '/' + (lulus + gagal) + ' lulus');
process.exit(gagal ? 1 : 0);
