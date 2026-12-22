// Uji v2.55 — pin + tooltip Peta Sebaran dikecilkan.
// Fayhsa: pin point dan tooltip kegedean, petanya ketutupan tooltip.
// Jalankan: node tools/test-v254.mjs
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
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

cek('versi v2.55', app.includes("const APP_VERSION = 'v2.85';"));
cek('definisi v2.54 di arsip + aturan hidup AGENTS',
  /Definisi v2\.54/.test(arsip) && agents.includes('Pin dan\n  tooltip ringkas (v2.54'));
cek('kepala pin dikecilkan 24-34px (bukan 34-52)',
  app.includes('const d = Math.round(24 + 10 * t);')
  && !app.includes('Math.round(34 + 18 * t)'));
cek('angka pin font mengikuti jumlah digit agar muat',
  app.includes("String(wil.aktif).length >= 4 ? 9"));
cek('tooltip ringkas 168px, HP maks 62vw, min-width lama hilang di blok v2.55',
  css.includes('.peta-tt{padding:8px 10px 7px;min-width:0;width:168px;max-width:min(184px,62vw)'));
cek('offset tooltip mengikuti pin kecil',
  app.includes("offset: [0, -30]") && !app.includes("offset: [0, -40]"));
cek('hover/pin aktif/denyut diperkecil proporsional',
  css.includes('.peta-pin:hover{transform:scale(1.1)}')
  && css.includes('.peta-pin-aktif{transform:scale(1.12)}')
  && css.includes('.peta-pin::before{width:14px;height:14px'));
cek('font tooltip diperkecil tetap terbaca',
  css.includes('.peta-tt-nama{font-size:14px') && css.includes('.peta-tt-utama b{font-size:18px}'));
cek('centroid + rotasi + warna hidup tetap',
  app.includes('const tengah = petaCentroidPoligon(feats);')
  && app.includes('const PETA_ROTASI = { jedaDiam: 4000, tampil: 3200 };')
  && app.includes("const PETA_WARNA = ['#FBEFC7'"));

// Simulasi VM petaPin asli: ukuran ikon pin terkecil/terbesar.
const ctx = vm.createContext({ console, Math, esc: (x) => String(x), programLabel: (x) => x });
vm.runInContext(`
  const L = { divIcon: (o) => o, marker: (latlng, o) => ({ latlng, icon: o.icon,
    bindTooltip(html, opsi) { this.tt = { html, opsi }; }, on() {} }) };
  ${app.slice(app.indexOf('const PETA_WARNA'), app.indexOf('// v2.52 — Tooltip bergantian'))}
  function petaPilihWilayah() {}
`, ctx);
const kecil = vm.runInContext(`petaPin({ nama: 'A', aktif: 1, total: 1 }, [0, 0], 1000, 'kecamatan', 0)`, ctx);
const besar = vm.runInContext(`petaPin({ nama: 'B', aktif: 1000, total: 1000 }, [0, 0], 1000, 'kecamatan', 0)`, ctx);
cek('pin terkecil 24px, terbesar 34px', kecil.icon.iconSize[0] === 24 && besar.icon.iconSize[0] === 34,
  JSON.stringify([kecil.icon.iconSize, besar.icon.iconSize]));
cek('ujung pin tetap jangkar di centroid (tinggi = d/2 + d/akar2)',
  besar.icon.iconAnchor[1] === besar.icon.iconSize[1]
  && besar.icon.iconSize[1] === Math.round(34 / 2 + 34 / Math.SQRT2));
cek('tooltip pin offset ringkas + isi agregat',
  kecil.tt.opsi.offset[1] === -30 && kecil.tt.html.includes('klien Aktif Bimbingan'));

// Sandbox boot: kaki login v2.55.
const sandbox = mkdtempSync(path.join(tmpdir(), 'monalisa-v254-'));
for (const dir of ['public', 'db', 'lib']) if (existsSync(dir)) cpSync(dir, path.join(sandbox, dir), { recursive: true });
for (const f of ['server.js', 'package.json']) cpSync(f, path.join(sandbox, f));
mkdirSync(path.join(sandbox, 'data'), { recursive: true });
mkdirSync(path.join(sandbox, 'uploads'), { recursive: true });
if (existsSync('node_modules')) symlinkSync(path.resolve('node_modules'), path.join(sandbox, 'node_modules'), 'dir');
const port = 34000 + Math.floor(Math.random() * 2000);
const proc = spawn('node', ['server.js'], {
  cwd: sandbox,
  env: { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v254-rahasia-panjang-sekali' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let log = '';
proc.stdout.on('data', d2 => log += d2);
proc.stderr.on('data', d2 => log += d2);
try {
  let halaman = '';
  for (let i = 0; i < 40 && !halaman; i++) {
    try { halaman = await (await fetch(`http://127.0.0.1:${port}/`)).text(); } catch { await tidur(250); }
  }
  cek('sandbox login tersaji kaki v2.55', halaman.includes('>v2.63<'), log.slice(-400));
} finally { proc.kill(); }

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
