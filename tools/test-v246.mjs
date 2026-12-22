// Uji v2.47 — satu form login, masuk halus, kilau selow sekali.
// Fayhsa: form seperti muncul dua kali, buat yang halus,
// flash tombol Masuk dibuat selow/pelan saja.
// Jalankan: node tools/test-v246.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import vm from 'node:vm';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 400)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const html = readFileSync('public/index.html', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

cek('versi v2.48', app.includes("const APP_VERSION = 'v2.86';"));
cek('definisi v2.47 di arsip + aturan hidup AGENTS',
  /Definisi v2\.46/.test(arsip) && agents.includes('Satu form login, masuk halus (v2.46'));

// Markup tersaji: tepat satu form/kartu/tombol.
const hitung = (s, re) => (s.match(re) || []).length;
cek('markup satu #loginView', hitung(html, /id="loginView"/g) === 1);
cek('markup satu #formLogin', hitung(html, /id="formLogin"/g) === 1);
cek('markup satu tombol Masuk #loginBtn', hitung(html, /id="loginBtn"/g) === 1);
cek('markup satu kartu login', hitung(html, /aria-label="Form login"/g) === 1);

// Duplikat cache lama dibuang saat boot.
cek('satuFormLoginV246 membuang duplikat, pertahankan pertama',
  app.includes('function satuFormLoginV246()')
  && app.includes("['#loginView', '#formLogin', '#loginBtn']")
  && app.includes('satuFormLoginV246();'));

// Tidak putar ulang bila sudah tampil sejak cat pertama.
cek('boot tidak memutar ulang form yang sudah terlihat',
  app.includes('__monalisaLoginTersembunyiV246')
  && app.includes('if (!sempatTersembunyi || window.__monalisaLoginDiputarV246) return false;'));
cek('head menandai form sempat tersembunyi penanda sesi',
  html.includes('window.__monalisaLoginTersembunyiV246=true'));
cek('kembali terlihat tidak memutar ulang, bfcache tetap',
  html.includes('tampilkanLogin(false);') && html.includes('tampilkanLogin(true);')
  && html.includes('function tampilkanLogin(paksa)'));

// Gerakan halus + tombol diam + kilau selow sekali.
const blok246 = css.slice(css.indexOf('Auth v2.46'));
cek('kartu masuk lembut translate3d+opacity tanpa putar/skala',
  blok246.includes('@keyframes kartuHalusV246{from{opacity:0;transform:translate3d(0,18px,0)}')
  && blok246.includes('animation:kartuHalusV246 .7s cubic-bezier(.22,.61,.21,1) backwards'));
cek('tombol Masuk diam semua keadaan',
  blok246.includes('.auth-v8 .primary,.auth-v8 .primary:hover,.auth-v8 .primary:active,.auth-v8 .primary:disabled,.auth-v8 .primary.memuat{transform:none}'));
cek('kilau selow 2,8 dtk sekali, lembut tidak menyilaukan',
  blok246.includes('@keyframes kilauSelowV246')
  && blok246.includes('opacity:.35')
  && blok246.includes('animation:kilauSelowV246 2.8s 1.4s cubic-bezier(.22,.61,.21,1) 1 both'));
cek('reduced-motion mematikan gerakan + kilau',
  blok246.includes('prefers-reduced-motion:reduce'));

// Simulasi satuFormLoginV246 + putarUlang di VM.
const awal = app.indexOf('function satuFormLoginV246()');
const akhir = app.indexOf('function tandaiMasukEksplisitV211');
const segmen = app.slice(awal, akhir);
function buatEl(id) {
  return { id, parentNode: null, querySelectorAll: () => [] };
}
const login1 = buatEl('loginView'), login2 = buatEl('loginView');
const form1 = buatEl('formLogin'), form2 = buatEl('formLogin');
const btn1 = buatEl('loginBtn'), btn2 = buatEl('loginBtn');
const kartu1 = buatEl(''), kartu2 = buatEl('');
const induk = { removeChild(el) { el.terbuang = true; } };
[login1, login2, form1, form2, btn1, btn2, kartu1, kartu2].forEach(e => e.parentNode = induk);
login1.querySelectorAll = () => [kartu1, kartu2];
const peta = { '#loginView': [login1, login2], '#formLogin': [form1, form2], '#loginBtn': [btn1, btn2] };
const ctx = {
  document: {
    querySelectorAll: (s) => peta[s] || [],
    getElementById: (id) => id === 'loginView' ? login1 : null,
  },
};
vm.createContext(ctx);
vm.runInContext(segmen + '\nsatuFormLoginV246();', ctx);
cek('simulasi: duplikat login/form/tombol/kartu dibuang, pertama utuh',
  login2.terbuang && form2.terbuang && btn2.terbuang && kartu2.terbuang
  && !login1.terbuang && !form1.terbuang && !btn1.terbuang && !kartu1.terbuang);

// Sandbox boot tersaji satu form + v2.47.
const sandbox = mkdtempSync(path.join(tmpdir(), 'monalisa-v246-'));
for (const d of ['public', 'db', 'lib']) if (existsSync(d)) cpSync(d, path.join(sandbox, d), { recursive: true });
for (const f of ['server.js', 'package.json']) cpSync(f, path.join(sandbox, f));
mkdirSync(path.join(sandbox, 'data'), { recursive: true });
mkdirSync(path.join(sandbox, 'uploads'), { recursive: true });
if (existsSync('node_modules')) symlinkSync(path.resolve('node_modules'), path.join(sandbox, 'node_modules'), 'dir');
const port = 34000 + Math.floor(Math.random() * 2000);
const proc = spawn('node', ['server.js'], {
  cwd: sandbox,
  env: { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v246-rahasia-panjang-sekali' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let log = '';
proc.stdout.on('data', d => log += d);
proc.stderr.on('data', d => log += d);
try {
  let halaman = '';
  for (let i = 0; i < 50; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/`);
      if (r.ok) { halaman = await r.text(); break; }
    } catch (e) { /* belum siap */ }
    await tidur(200);
  }
  cek('sandbox login tersaji', halaman.length > 0, log.slice(-400));
  cek('tersaji tepat satu form login + satu tombol Masuk',
    hitung(halaman, /id="formLogin"/g) === 1 && hitung(halaman, /id="loginBtn"/g) === 1
    && hitung(halaman, /id="loginView"/g) === 1);
  cek('kaki login v2.47', halaman.includes('>v2.63<'));
  const mJs = halaman.match(/src="(app\.js[^"]*)"/);
  const rJs = await fetch(`http://127.0.0.1:${port}/${mJs ? mJs[1].replace(/^\//,'') : 'app.js'}`);
  const js = await rJs.text();
  cek('app.js tersaji v2.47 satu form', js.includes("APP_VERSION = 'v2.63'")
    && js.includes('satuFormLoginV246'));
} finally {
  proc.kill('SIGTERM');
}
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
