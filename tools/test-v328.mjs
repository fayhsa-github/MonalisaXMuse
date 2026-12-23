// Uji v3.28 — menu cepat chatbot Mona bisa disembunyikan/
// dimunculkan, pilihan diingat per perangkat, area pesan
// membesar. Sandbox, tanpa Playwright.
// Jalankan: node tools/test-v328.mjs
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const app = readFileSync('public/app.js', 'utf8');
const srv = readFileSync('server.js', 'utf8');
const html = readFileSync('public/index.html', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

console.log('== Sintaks + versi + definisi ==');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' }); cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek('APP_VERSION v3.28 satu sumber',
  app.includes("const APP_VERSION = 'v3.28';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.28 sesudah v3.27 + aturan hidup menu cepat Mona',
  arsip.indexOf('## Definisi v3.28') > arsip.indexOf('## Definisi v3.27')
  && agents.includes('Menu cepat Mona bisa disembunyikan')
  && agents.includes('monalisa-mona-menu-cepat'));

console.log('== Markup toggle ==');
cek('tombol Menu cepat ber-chevron aria-expanded/controls',
  html.includes('id="monaCepatToggle"')
  && html.includes('aria-expanded="true" aria-controls="monaCepat"')
  && html.includes('<span>Menu cepat</span>'));
cek('wadah chip ber-id monaCepat, enam chip tetap',
  html.includes('id="monaCepat" class="mona-cepat"')
  && (html.match(/data-mona-cepat=/g) || []).length === 6);
cek('urutan isi -> toggle -> chip -> kolom kirim',
  html.indexOf('id="monaIsi"') < html.indexOf('id="monaCepatToggle"')
  && html.indexOf('id="monaCepatToggle"') < html.indexOf('id="monaCepat"')
  && html.indexOf('id="monaCepat"') < html.indexOf('mona-kirim-baris'));

console.log('== Logika + ingatan per perangkat ==');
cek('kunci localStorage + baca pilihan',
  app.includes("const MONA_CEPAT_KUNCI_V328 = 'monalisa-mona-menu-cepat';")
  && app.includes('localStorage.getItem(MONA_CEPAT_KUNCI_V328)'));
cek('simpan pilihan saat toggle',
  app.includes("localStorage.setItem(MONA_CEPAT_KUNCI_V328, tampil ? '1' : '0')"));
cek('terapkan saat pasang panel (tidak reset buka/minimize)',
  app.includes('monaCepatTerapkanV328(monaCepatTampilV328(), false);'));
cek('toggle membalik dari keadaan kelas sekarang',
  app.includes("classList.contains('mona-cepat-sembunyi'), true)"));
cek('aria-expanded/title/tabIndex mengikuti keadaan',
  app.includes("toggle.setAttribute('aria-expanded', tampil ? 'true' : 'false');")
  && app.includes("b.tabIndex = tampil ? 0 : -1")
  && app.includes("'Tampilkan menu cepat'"));
cek('minimize + kirim chat utuh',
  app.includes('function minimizeMonaV319()')
  && app.includes("api('/api/chatbot-mona'"));

console.log('== Gaya runtuh + ruang pesan membesar ==');
const blok = css.slice(css.indexOf('/* v3.28'));
cek('blok v3.28 ada di akhir style.css', blok.length > 200);
cek('sembunyi runtuh tanpa celah (max-height 0, padding 0)',
  blok.includes('.mona-cepat.mona-cepat-sembunyi{max-height:0;opacity:0;padding-top:0;padding-bottom:0'));
cek('transisi halus + chevron berputar saat tertutup',
  blok.includes('transition:max-height .28s')
  && blok.includes('.mona-cepat-toggle[aria-expanded="false"] svg{transform:rotate(-90deg)}'));
cek('prefers-reduced-motion tanpa transisi',
  blok.includes('@media (prefers-reduced-motion:reduce)')
  && blok.includes('.mona-cepat,.mona-cepat-toggle svg{transition:none}'));
cek('area pesan flex:1 existing (membesar memakai ruang chip)',
  css.includes('.mona-isi{flex:1;overflow-y:auto'));
cek('kurung CSS seimbang',
  (css.match(/{/g) || []).length === (css.match(/}/g) || []).length);

console.log('== Nama menu Admin API ==');
cek('sidebar + judul halaman Admin API, id admin-fonnte tetap',
  app.includes("['admin-fonnte', 'Admin API', 'shield'")
  && app.includes("setPage('Admin API', 'Komunikasi"));
cek('label modul Hak Akses + pesan error Admin API',
  srv.includes("{ kode: 'admin-fonnte', label: 'Admin API',")
  && srv.includes('dari menu Admin API')
  && srv.includes('Menu Admin API hanya untuk Admin TU dan Kepala Bapas'));
cek('aria submenu Admin API',
  app.includes('aria-label="Submenu Admin API"'));
cek('nol label menu lama persis Admin',
  !app.includes("['admin-fonnte', 'Admin',")
  && !app.includes("setPage('Admin',")
  && !srv.includes("label: 'Admin',")
  && !srv.includes('dari menu Admin\''));
console.log(`\nv3.28: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
