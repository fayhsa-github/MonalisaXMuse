// Uji v2.52 — pin point + tooltip Peta Sebaran menarik.
// Fayhsa: pin point + tooltip, animasi/warna/font menarik.
// Jalankan: node tools/test-v250.mjs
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

cek('versi v2.52', app.includes("const APP_VERSION = 'v2.52';"));
cek('definisi v2.52 di arsip + aturan hidup AGENTS',
  /Definisi v2\.50/.test(arsip) && agents.includes('Peta Sebaran pin point + tooltip'));
cek('pin dipakai di poligon kecamatan + kelurahan + fallback',
  app.includes("petaTambahPin(layer, kc, tengah, maks, 'kecamatan', i)")
  && app.includes("petaTambahPin(layer, kl, tengah, maks, 'kelurahan', i)")
  && app.includes('return petaPin(wil, latlng, maxTotal, tingkat, idx);')
  && !app.includes('petaLabel('));
cek('tooltip kaya agregat saja, tanpa alamat/nama klien',
  app.includes('function petaTooltipHTML') && app.includes('peta-tt-utama')
  && !/petaTooltipHTML[\s\S]{0,1200}alamat/.test(app));
cek('animasi pin jatuh + denyut + hover, reduced-motion diam',
  css.includes('@keyframes peta-pin-jatuh') && css.includes('@keyframes peta-pin-denyut')
  && css.includes('.peta-pin:hover{transform:scale(1.14)}')
  && /prefers-reduced-motion: reduce\)\{\.peta-pin/.test(css));
cek('tooltip navy/emas font aplikasi angka tabular',
  css.includes('.leaflet-tooltip.peta-tooltip-v250')
  && css.includes('border:1.5px solid var(--gold)')
  && css.includes('font-variant-numeric:tabular-nums'));

// Simulasi VM fungsi asli: pin + tooltip dari data agregat contoh.
const mulai = app.indexOf('function petaTooltipHTML');
const akhir = app.indexOf('function petaFitBounds', mulai);
const kode = app.slice(mulai, akhir);
const markerDibuat = [];
const ctx = {
  console, Math,
  esc: (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;'),
  programLabel: (p) => ({ PB: 'Pembebasan Bersyarat', CB: 'Cuti Bersyarat' }[p] || p),
  petaWarna: (total, maks) => total >= maks ? '#0B1F3A' : '#E3CD85',
  petaPilihWilayah: () => {},
  L: {
    divIcon: (o) => o,
    marker: (latlng, o) => {
      const m = { latlng, o, tooltip: null, on() { return m; },
        bindTooltip(html, opsi) { m.tooltip = { html, opsi }; return m; } };
      markerDibuat.push(m); return m;
    },
  },
};
vm.createContext(ctx);
vm.runInContext(kode, ctx);
const wil = { nama: 'Cengkareng', aktif: 320, total: 900, belum_aktif: 40, berakhir: 500,
  perProgram: [{ program: 'PB', jumlah: 280 }, { program: 'CB', jumlah: 40 }] };
const pin = ctx.petaPin(wil, [-6.15, 106.72], 320, 'kecamatan', 2);
cek('pin berisi angka aktif + jeda jatuh berurutan',
  pin.o.icon.html.includes('<b>320</b>') && pin.o.icon.html.includes('animation-delay:140ms')
  && pin.o.icon.html.includes('--pin-bg:#0B1F3A'), pin.o.icon.html);
cek('tooltip pin: nama wilayah, aktif, total, program teratas',
  pin.tooltip.html.includes('Cengkareng') && pin.tooltip.html.includes('<b>320</b>')
  && pin.tooltip.html.includes('<b>900</b>') && pin.tooltip.html.includes('Pembebasan Bersyarat')
  && pin.tooltip.opsi.className === 'peta-tooltip-v250', pin.tooltip.html);
const pinKecil = ctx.petaPin({ ...wil, nama: 'Taman Sari', aktif: 5 }, [-6.14, 106.81], 320, 'kecamatan', 0);
cek('pin kecil lebih kecil dari pin besar',
  pinKecil.o.icon.iconSize[0] < pin.o.icon.iconSize[0],
  `${pinKecil.o.icon.iconSize} vs ${pin.o.icon.iconSize}`);

// Sandbox boot: kaki login v2.52.
const sandbox = mkdtempSync(path.join(tmpdir(), 'monalisa-v250-'));
for (const d of ['public', 'db', 'lib']) if (existsSync(d)) cpSync(d, path.join(sandbox, d), { recursive: true });
for (const f of ['server.js', 'package.json']) cpSync(f, path.join(sandbox, f));
mkdirSync(path.join(sandbox, 'data'), { recursive: true });
mkdirSync(path.join(sandbox, 'uploads'), { recursive: true });
if (existsSync('node_modules')) symlinkSync(path.resolve('node_modules'), path.join(sandbox, 'node_modules'), 'dir');
const port = 34000 + Math.floor(Math.random() * 2000);
const proc = spawn('node', ['server.js'], {
  cwd: sandbox,
  env: { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v250-rahasia-panjang-sekali' },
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
  cek('sandbox login tersaji kaki v2.52', halaman.includes('>v2.52<'), log.slice(-400));
} finally { proc.kill(); }

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
