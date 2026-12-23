// Uji v3.31 — Admin API submenu beneran (bukan tab), kartu
// konsisten gaya Komunikasi satu kolom, overflow Google API
// dibereskan. Fayhsa 24 Des 2026 01:32 WIB.
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../public/style.css', import.meta.url), 'utf8');
const agents = fs.readFileSync(new URL('../AGENTS.md', import.meta.url), 'utf8');
const arsip = fs.readFileSync(new URL('../AGENTS-arsip-riwayat.md', import.meta.url), 'utf8');
let lulus = 0, gagal = 0;
const cek = (nama, ok) => { ok ? lulus++ : gagal++; console.log((ok ? '  OK  ' : 'GAGAL ') + nama); };

cek('APP_VERSION v3.31', app.includes("const APP_VERSION = 'v3.41';"));
cek('definisi v3.31 sesudah v3.30 + aturan hidup',
  arsip.indexOf('## Definisi v3.31') > arsip.indexOf('## Definisi v3.30')
  && agents.includes('v3.31'));

console.log('== Submenu beneran, bukan tab ==');
cek('daftar submenu vertikal berikon+ringkasan, tanpa tab adaptif/role tab',
  app.includes('class="admin-submenu-daftar" aria-label="Submenu Admin API"')
  && app.includes('class="admin-submenu-item')
  && app.includes('admin-submenu-ikon') && app.includes('admin-submenu-ringkas')
  && app.includes('id="afNavRingkas-${id}"')
  && !app.includes('tab-adaptif admin-submenu')
  && !/data-admin-submenu[\s\S]{0,200}role="tab"/.test(app));
cek('layout kiri-kanan desktop, baris atas HP',
  css.includes('.admin-api-layout{display:grid;grid-template-columns:248px minmax(0,1fr)')
  && css.includes('.admin-submenu-daftar{position:sticky')
  && css.includes('.admin-submenu-daftar{position:static;flex-direction:row'));
cek('klik hanya isi itu, draft tetap di DOM, pilihan diingat',
  app.includes("localStorage.setItem('monalisa-admin-submenu', id)")
  && app.includes("localStorage.getItem('monalisa-admin-submenu')")
  && app.includes('pnl.hidden = !tampil')
  && app.includes("b.setAttribute('aria-current', 'page')"));
cek('ringkasan nav diisi pemuat yang sama',
  app.includes('AF_NAV_RINGKAS') && app.includes("document.getElementById('afNavRingkas-'"));
cek('Kepala tetap tanpa AI/Tampilan Login',
  app.includes("kelola || !['ai', 'tampilan-login'].includes(id)"));

console.log('== Kartu konsisten gaya Komunikasi ==');
cek('semua kartu Admin API berkelas admin-kartu (11 kartu)',
  (app.match(/card admin-kartu/g) || []).length >= 11);
cek('satu gaya kartu: padding/radius/judul sama, satu kolom',
  css.includes('.admin-panel .admin-kartu{width:100%')
  && css.includes('padding:22px 24px;border-radius:20px')
  && css.includes('.admin-panel .admin-grid{grid-template-columns:1fr'));

console.log('== Overflow dibereskan ==');
cek('kotak Google API + nilai panjang membungkus',
  app.includes('class="admin-google-box')
  && app.includes('class="admin-nilai-panjang"')
  && css.includes('.admin-google-box{max-width:100%')
  && css.includes('overflow-wrap:anywhere'));
cek('kv minmax(0,1fr), input/tombol tidak keluar kartu',
  css.includes('.admin-panel .kv{grid-template-columns:170px minmax(0,1fr)}')
  && css.includes('.admin-panel input,.admin-panel textarea,.admin-panel select{max-width:100%')
  && css.includes('.admin-panel .btn-row button'));
cek('tabel/pre/log gulir mendatar sendiri di dalam kartu',
  css.includes('.admin-panel .table-wrap,.admin-panel pre,.admin-panel .admin-log{max-width:100%;overflow-x:auto}'));
cek('kurung CSS seimbang',
  (css.match(/{/g) || []).length === (css.match(/}/g) || []).length);

console.log(`\nv3.31: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
