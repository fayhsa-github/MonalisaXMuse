// Uji v3.41 — notifikasi + bunyi jawaban/kirim Mona
// (Fayhsa 24 Des 2026 02:47 WIB). Sandbox statis, tanpa
// Playwright. Jalankan: node tools/test-v341.mjs
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const html = readFileSync('public/index.html', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' }); cek('node --check app.js', true); }
catch { cek('node --check app.js', false); }
cek('APP_VERSION v3.41 satu sumber',
  app.includes("const APP_VERSION = 'v3.41';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.41 sesudah v3.40 + aturan hidup',
  arsip.indexOf('## Definisi v3.41') > arsip.indexOf('## Definisi v3.40')
  && agents.includes('Notifikasi + bunyi Mona (v3.41'));

console.log('== Badge launcher/minibar ==');
cek('badge minibar di markup + badge launcher tetap',
  html.includes('id="monaTandaMinibar"') && html.includes('id="monaTandaBaru"'));
cek('badge angka dihitung + 9+ + aria label jumlah',
  app.includes('belumDibaca') && app.includes("jumlah > 9 ? '9+'")
  && app.includes("' jawaban baru dari Mona'"));
cek('panel tertutup jawaban menambah badge, dibuka membersihkan',
  app.includes('MONA_V319.belumDibaca = (MONA_V319.belumDibaca || 0) + 1')
  && app.includes('monaTandaBaruV319(false);'));

console.log('== Panel terbuka gulir ke atas ==');
cek('tombol jawaban baru di markup',
  html.includes('id="monaKeJawabanBaru"') && html.includes('Jawaban baru'));
cek('jawaban tidak menarik paksa saat gulir ke atas',
  app.includes('opsi.notifikasi && !dekatBawah'));
cek('balon baru ditandai + tombol tampil + gulir ke bawah membersihkan',
  app.includes("classList.add('mona-balon-baru')")
  && app.includes('function monaKeBawahV341()')
  && css.includes('.mona-balon-baru .mona-balon'));
cek('gulir sendiri ke bawah menghilangkan tanda',
  app.includes("isiMona.addEventListener('scroll'"));

console.log('== Bunyi jawaban + kirim + bisu ==');
cek('saklar bisu header aria-pressed + ikon suara/bisu',
  html.includes('id="monaBisu"') && html.includes('aria-pressed="false"')
  && html.includes('mona-ikon-suara') && html.includes('mona-ikon-bisu'));
cek('bisu diingat per perangkat',
  app.includes("const MONA_BISU_KUNCI_V341 = 'monalisa-mona-bisu';")
  && app.includes('localStorage.setItem(MONA_BISU_KUNCI_V341'));
cek('Web Audio tanpa berkas eksternal',
  app.includes('AudioContext') && app.includes('createOscillator')
  && !/mona[^"]*\.(mp3|wav|ogg)/i.test(app + html));
cek('bunyi jawaban dua nada naik, kirim satu nada berbeda',
  app.includes("monaBunyiV341('jawaban')") && app.includes('880')
  && app.includes('1174.66') && app.includes("monaBunyiV341('kirim')")
  && app.includes('660'));
cek('satu saklar bisu mengendalikan keduanya',
  app.includes('if (monaBisuV341() || !MONA_V319.interaksi) return;'));
cek('bunyi hanya sesudah interaksi pengguna',
  app.includes('function monaInteraksiPenggunaV341()')
  && app.includes("{ once: true }"));
cek('sapaan awal/teaser/penenang tanpa notifikasi bunyi',
  app.includes('monaBalonV319(\'mona\', monaSapaanV319())')
  && (app.match(/monaNotifikasiJawabanV341\(/g) || []).length === 3);
cek('jawaban sukses + gagal sama-sama notifikasi',
  app.includes('monaNotifikasiJawabanV341(barisJawaban)')
  && app.includes('monaNotifikasiJawabanV341(baris)'));
cek('reduced-motion dihormati',
  css.includes('@media(prefers-reduced-motion:reduce)')
  && css.includes('.mona-balon-baru .mona-balon,.mona-ke-jawaban-baru{animation:none}')
  && app.includes("prefers-reduced-motion: reduce"));
cek('kurung CSS seimbang',
  (css.match(/{/g) || []).length === (css.match(/}/g) || []).length);

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
