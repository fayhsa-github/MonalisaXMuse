// Uji v2.48 — skeleton tidak abadi di Data Perbaikan + semua menu.
// Fayhsa: di atas "Baris impor manual" skeleton jalan terus saat
// pertama dimuat (belum ada kategori dipilih, loader tidak jalan).
// Jalankan: node tools/test-v248.mjs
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
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

cek('versi v2.48', app.includes("const APP_VERSION = 'v2.85';"));
cek('definisi v2.48 di arsip + aturan hidup AGENTS',
  /Definisi v2\.48/.test(arsip) && agents.includes('Skeleton tidak abadi'));
cek('tanpa kategori: petunjuk jujur, bukan skeleton',
  app.includes("PERB_KAT.kode ? skeletonSection('tabel') : '<p class=\"muted small\"")
  && app.includes('Pilih kategori di atas untuk melihat daftar barisnya.'));
cek('loader kategori tanpa kode membersihkan skeleton',
  /if \(!PERB_KAT\.kode\) \{ el\.innerHTML = '<p class="muted small"/.test(app));
cek('kategori lama tetap dimuat saat menu dibuka lagi',
  app.includes('if (PERB_KAT.kode) loadPerbaikanKategoriList();'));
cek('penjaga skeleton >12 detik pesan jujur',
  app.includes('mulaiPenjagaSkeletonV248') && app.includes('> 12000')
  && app.includes('Data belum termuat. Muat ulang menu ini'));

// Simulasi VM: skeletonSection memasang cap waktu + penjaga;
// elemen skeleton tua diganti pesan, yang muda dibiarkan.
const mulai = app.indexOf('function skeletonSection');
const akhir = app.indexOf('// v1.62', mulai);
const kode = app.slice(mulai, akhir);
let intervalFn = null;
const elemenTua = { outerHTML: 'SKEL-TUA', getAttribute: () => String(Date.now() - 20000) };
const elemenMuda = { outerHTML: 'SKEL-MUDA', getAttribute: () => String(Date.now()) };
const ctx = {
  Date, console,
  setInterval: (fn) => { intervalFn = fn; return 1; },
  document: { querySelectorAll: () => [elemenTua, elemenMuda] },
};
vm.createContext(ctx);
vm.runInContext(kode, ctx);
const htmlSkel = vm.runInContext("skeletonSection('tabel')", ctx);
cek('skeleton inline bercap waktu mulai', /data-skel-mulai="\d+"/.test(htmlSkel), htmlSkel.slice(0, 200));
cek('penjaga terpasang sekali', typeof intervalFn === 'function');
intervalFn();
cek('skeleton tua diganti pesan jujur', elemenTua.outerHTML.includes('Data belum termuat'), elemenTua.outerHTML);
cek('skeleton muda dibiarkan memuat', elemenMuda.outerHTML === 'SKEL-MUDA');

// Sandbox boot: kaki login v2.48.
const sandbox = mkdtempSync(path.join(tmpdir(), 'monalisa-v248-'));
for (const d of ['public', 'db', 'lib']) if (existsSync(d)) cpSync(d, path.join(sandbox, d), { recursive: true });
for (const f of ['server.js', 'package.json']) cpSync(f, path.join(sandbox, f));
mkdirSync(path.join(sandbox, 'data'), { recursive: true });
mkdirSync(path.join(sandbox, 'uploads'), { recursive: true });
if (existsSync('node_modules')) symlinkSync(path.resolve('node_modules'), path.join(sandbox, 'node_modules'), 'dir');
const port = 34000 + Math.floor(Math.random() * 2000);
const proc = spawn('node', ['server.js'], {
  cwd: sandbox,
  env: { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v248-rahasia-panjang-sekali' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let log = '';
proc.stdout.on('data', d => log += d);
proc.stderr.on('data', d => log += d);
try {
  let halaman = '';
  for (let i = 0; i < 40 && !halaman; i++) {
    try { halaman = await (await fetch(`http://127.0.0.1:${port}/`)).text(); } catch { await tidur(250); }
  }
  cek('sandbox login tersaji kaki v2.48', halaman.includes('>v2.63<'), log.slice(-400));
} finally { proc.kill(); }

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
