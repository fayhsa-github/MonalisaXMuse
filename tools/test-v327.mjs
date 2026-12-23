// Uji v3.27 — menu "Admin" (bukan Admin Fonnte dan Konsep
// Surat Perintah), lima submenu sesuai isi, kartu Admin
// satu-satu ke bawah satu kolom (tanpa dua kolom).
// Sandbox, tanpa Playwright. Jalankan: node tools/test-v327.mjs
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const app = readFileSync('public/app.js', 'utf8');
const srv = readFileSync('server.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.29 satu sumber',
  app.includes("const APP_VERSION = 'v3.39';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.27 sesudah v3.26 + aturan hidup menu Admin satu kolom',
  arsip.indexOf('## Definisi v3.27') > arsip.indexOf('## Definisi v3.26')
  && agents.includes('Menu Admin + kartu satu kolom')
  && agents.includes('SATU kolom penuh'));

console.log('== Nama menu Admin, label lama nol ==');
cek('label lama nol di app.js + server.js',
  !app.includes('Admin Fonnte') && !srv.includes('Admin Fonnte')
  && !app.includes('Fonnte dan Konsep Surat Perintah')
  && !srv.includes('Fonnte dan Konsep Surat Perintah'));
cek('sidebar menu Admin, id/route admin-fonnte tetap',
  app.includes("['admin-fonnte', 'Admin API', 'shield', 'Administrasi', ['KEPALA', 'ADMIN_TU']]"));
cek('judul halaman Admin + subjudul lima submenu',
  app.includes("setPage('Admin API', 'Komunikasi, Dokumen, AI, Tampilan Login, Catatan & Riwayat')"));
cek('label modul Hak Akses Admin sinkron label menu + deskripsi isi',
  srv.includes("{ kode: 'admin-fonnte', label: 'Admin API', deskripsi: 'Pengaturan Admin TU: Komunikasi, Dokumen, AI, Tampilan Login, Catatan & Riwayat'"));
cek('pesan error menu Admin (bukan label lama)',
  srv.includes("'Menu Admin API hanya untuk Admin TU dan Kepala Bapas'")
  && srv.includes('hanya bisa dikirim ulang dari menu Admin'));

console.log('== Lima submenu sesuai isi, panel saja ==');
const def = app.slice(app.indexOf('const ADMIN_SUBMENU_DEF'), app.indexOf('function afChipRingkas'));
cek('lima submenu urut Komunikasi/Dokumen/AI/Tampilan Login/Catatan & Riwayat',
  ['komunikasi', 'dokumen', 'ai', 'tampilan-login', 'catatan-riwayat']
    .every((id, i, a) => def.indexOf(`'${id}'`) >= 0
      && (i === 0 || def.indexOf(`'${id}'`) > def.indexOf(`'${a[i - 1]}'`))));
cek('klik submenu hanya panel itu (gantiSubmenuAdmin panel-saja)',
  app.includes('function gantiSubmenuAdmin(id, btn)')
  && app.includes("pnl.hidden = !tampil")
  && !/gantiSubmenuAdmin[\s\S]{0,600}show\(/.test(app));
cek('rangkaian terkait tetap satu submenu',
  app.includes("kelompokAdmin('WhatsApp — status pengingat, token, pesan uji & log pengiriman'")
  && app.includes("kelompokAdmin('Konsep Surat Perintah & riwayatnya', kartuSprint)")
  && app.includes("kelompokAdmin('Penyedia AI, Sempurnakan Kalimat PK, Chatbot Mona & aktivitas AI', kartuAi)")
  && app.includes("kelompokAdmin('Urutan carousel, slide Instagram & daftar slide'"));

console.log('== Kartu satu kolom ke bawah ==');
const blok = css.slice(css.indexOf('v3.27 — menu Admin'), css.indexOf('/* v3.28'));
cek('blok v3.27 ada di akhir style.css', blok.length > 200);
cek('admin-grid di panel Admin satu kolom (termasuk grid bersarang sprint)',
  blok.includes('.admin-panel .admin-grid,')
  && blok.includes('.admin-panel .admin-sel-lebar>.admin-grid{')
  && blok.includes('grid-template-columns:1fr'));
cek('tidak ada dua kolom di blok v3.27',
  !blok.includes('repeat(2'));
cek('kartu selebar panel + jarak ritme field',
  blok.includes('width:100%')
  && blok.includes('gap:var(--jarak-field,14px)'));
cek('lebar baca dibatasi wajar, submenu+panel sejajar',
  blok.includes('.admin-submenu,.admin-panel{max-width:920px'));
cek('hanya halaman Admin (selektor berawalan .admin-)',
  (blok.match(/^\.[a-z][a-z-]*/gm) || []).every(s => s.startsWith('.admin-')));
cek('kurung CSS seimbang',
  (css.match(/{/g) || []).length === (css.match(/}/g) || []).length);

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
