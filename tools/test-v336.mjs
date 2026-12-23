// v3.36 — Admin API desktop sama HP, submenu di atas
// (Fayhsa 24 Des 2026 02:15 WIB). Sandbox tanpa Playwright.
import fs from 'node:fs';
const app = fs.readFileSync('public/app.js', 'utf8');
const css = fs.readFileSync('public/style.css', 'utf8');
const agents = fs.readFileSync('AGENTS.md', 'utf8');
const arsip = fs.readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
let lulus = 0, gagal = 0;
const cek = (nama, ok) => {
  if (ok) { lulus++; console.log('  ok  ' + nama); }
  else { gagal++; console.log('  GAGAL ' + nama); }
};
const blok = css.slice(css.indexOf('/* ---------- v3.36'));

console.log('== Versi + definisi ==');
cek('APP_VERSION v3.38', app.includes("const APP_VERSION = 'v3.45';"));
cek('AGENTS + arsip memuat v3.38',
  agents.includes('v3.38') && arsip.includes('## Definisi v3.38'));

console.log('== Submenu di atas isi, bukan vertikal kiri ==');
cek('layout flex column (submenu atas, isi bawah)',
  blok.includes('.admin-api-layout{display:flex;flex-direction:column'));
cek('daftar submenu baris rapi membungkus, statis',
  blok.includes('.admin-submenu-daftar{position:static;display:flex;flex-direction:row;flex-wrap:wrap'));
cek('tidak ada kolom vertikal 248px di blok v3.36',
  !blok.includes('248px') && !blok.includes('flex-direction:column;gap:6px'));
cek('item submenu fleksibel tidak sempit',
  blok.includes('.admin-submenu-item{flex:1 1 180px'));
cek('markup daftar submenu sebelum isi panel',
  app.indexOf('admin-submenu-daftar') < app.indexOf('admin-api-isi')
  && app.includes('aria-label="Submenu Admin API"'));

console.log('== Chip tidak patah tengah kata ==');
cek('label + ringkasan + chip kata utuh',
  (blok.match(/overflow-wrap:normal;word-break:normal/g) || []).length >= 3);
cek('chip tidak overflow-wrap anywhere',
  !/admin-submenu-ringkas[^{]*\{[^}]*overflow-wrap:anywhere/.test(blok));
cek('chip maks selebar item, membungkus antar kata',
  blok.includes('max-width:100%') && blok.includes('white-space:normal'));

console.log('== Isi selebar panel, tidak kepotong ==');
cek('isi + panel width 100% min-width 0',
  blok.includes('.admin-api-isi{width:100%;min-width:0')
  && blok.includes('.admin-panel{width:100%;max-width:none;min-width:0'));
cek('kartu section satu kolom + overflow v3.32 tetap',
  css.includes('.admin-panel .admin-grid{grid-template-columns:1fr')
  && css.includes('.admin-panel .admin-nilai-panjang{overflow-wrap:anywhere!important'));

console.log('== HP tidak diubah ==');
cek('HP baris gulir + ringkasan tersembunyi seperti semula',
  blok.includes('@media(max-width:860px)')
  && blok.includes('.admin-submenu-daftar{flex-wrap:nowrap;overflow-x:auto}')
  && css.includes('.admin-submenu-item:not(.active) .admin-submenu-label{max-width:0;opacity:0}'));

console.log('== Pilihan/draft/hak tetap ==');
cek('pilihan submenu diingat + panel tetap di DOM',
  app.includes("localStorage.getItem('monalisa-admin-submenu')")
  && app.includes("localStorage.setItem('monalisa-admin-submenu', id)")
  && app.includes('data-admin-panel'));
cek('kurung CSS seimbang',
  (css.match(/\{/g) || []).length === (css.match(/\}/g) || []).length);

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
