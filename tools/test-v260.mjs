// Uji v2.60 — label nama badge user kanan atas + Admin tanpa
// spesimen tanda tangan di Profil Saya.
// Jalankan: node tools/test-v260.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 400)}`); }
}
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const html = readFileSync('public/index.html', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

console.log('== Versi + definisi v2.60 ==');
cek('APP_VERSION = v2.60 tepat satu',
  (app.match(/const APP_VERSION = 'v2\.60';/g) || []).length === 1);
cek('definisi v2.60 di arsip sesudah v2.59',
  arsip.indexOf('## Definisi v2.60') > arsip.indexOf('## Definisi v2.59'));
cek('aturan hidup v2.60 di AGENTS',
  agents.includes('Admin tanpa spesimen (v2.60')
  && agents.includes('Label nama badge'));

console.log('== Label nama badge kanan atas ==');
cek('markup topbar: avatar + #topUser + caret dalam user-chip',
  /id="userChipBtn"[^>]*><span id="topAvatar"[^>]*>[^<]*<\/span><span id="topUser">/.test(html));
cek('nama user diisi ke #topUser + title nama utuh',
  app.includes("$('#topUser').textContent = ME.nama;")
  && app.includes("$('#topUser').title = ME.nama"));
cek('aria-label menu pengguna memuat nama',
  app.includes("'Menu pengguna ' + (ME.nama || '')"));
cek('CSS: nama panjang elipsis, chip dibatasi lebar',
  css.includes('.user-chip #topUser{white-space:nowrap;overflow:hidden;text-overflow:ellipsis')
  && css.includes('.user-chip{min-width:0;max-width:min(320px,46vw)}'));
cek('CSS HP: nama tetap tampil ringkas, tidak disembunyikan',
  css.includes('.topbar #topUser{display:block;max-width:96px')
  && !css.includes('.topbar #topUser{display:none}'));

console.log('== Spesimen: Admin disembunyikan, peran lain tetap ==');
cek('seksi spesimen bersyarat bukan ADMIN_TU',
  app.includes("${m.peran === 'ADMIN_TU' ? '' : `<div class=\"divider\"></div>\n    <h3>Spesimen Tanda Tangan</h3>"));
cek('canvas + tombol spesimen tetap ada untuk peran lain',
  app.includes('id="spesimenCanvas"')
  && app.includes('onclick="simpanSpesimenTtd()"')
  && app.includes('Hanya Anda yang bisa membuat, mengganti, dan menghapus spesimen Anda'));
cek('Ganti Password tetap sesudah seksi spesimen bersyarat',
  app.indexOf('<h3>Ganti Password</h3>') > app.indexOf('id="spesimenCanvas"'));

// Simulasi renderProfilModal asli dengan stub minimal.
function renderProfil(peran) {
  const mulai = app.indexOf('function renderProfilModal()');
  const akhir = app.indexOf('\n}\n', mulai) + 3;
  const kode = app.slice(mulai, akhir);
  let hasil = '';
  const ctx = {
    ME: { nama: 'Uji ' + peran, peran, peran_label: peran, seksi: 'UMUM' },
    esc: (x) => String(x ?? ''),
    avClass: () => 'av-0',
    initials: () => 'UJ',
    seksiLabel: () => 'Umum',
    tugasTambahanLabel: () => '',
    openModal: (judul, isi) => { hasil = isi; },
    pasangCanvasSpesimenV208: () => {},
  };
  vm.createContext(ctx);
  vm.runInContext(kode + '\nrenderProfilModal();', ctx);
  return hasil;
}
const profilAdmin = renderProfil('ADMIN_TU');
const profilPK = renderProfil('PK');
cek('render Profil Admin: tanpa spesimen/canvas, kontak + password tetap',
  !profilAdmin.includes('Spesimen Tanda Tangan')
  && !profilAdmin.includes('spesimenCanvas')
  && profilAdmin.includes('Data Kontak Saya')
  && profilAdmin.includes('Ganti Password'));
cek('render Profil PK: spesimen + canvas tampil',
  profilPK.includes('Spesimen Tanda Tangan')
  && profilPK.includes('spesimenCanvas'));

console.log(`\nHasil v2.60: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
