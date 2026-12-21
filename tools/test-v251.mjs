// Uji v2.53 — pin Peta Sebaran di titik tengah area (centroid poligon).
// Fayhsa: pin point tidak di tengah area (sebelumnya tengah kotak
// pembatas). Jalankan: node tools/test-v251.mjs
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

cek('versi v2.55', app.includes("const APP_VERSION = 'v2.57';"));
cek('definisi v2.53 di arsip + aturan hidup AGENTS',
  /Definisi v2\.51/.test(arsip) && agents.includes('centroid luas'));
cek('pin kecamatan + kelurahan dari centroid poligon, bukan getCenter kotak pembatas',
  app.includes('const tengah = petaCentroidPoligon(feats);')
  && app.includes('const tengah = petaCentroidPoligon(feat);')
  && !app.includes('b.getCenter()'));
cek('fallback tanpa GeoJSON memakai pin yang sama',
  app.includes('return petaPin(wil, latlng, maxTotal, tingkat, idx);'));

// Simulasi VM fungsi asli: centroid + pin.
const mulai = app.indexOf('function petaCentroidCincin');
const akhir = app.indexOf('function petaFitBounds', mulai);
const kode = app.slice(mulai, akhir);
const ctx = {
  console, Math,
  esc: (x) => String(x),
  programLabel: (p) => p,
  petaWarna: () => '#0B1F3A',
  petaPilihWilayah: () => {},
  L: {
    divIcon: (o) => o,
    marker: (latlng, o) => {
      const m = { latlng, o, on() { return m; }, bindTooltip() { return m; } };
      return m;
    },
  },
};
vm.createContext(ctx);
vm.runInContext(kode, ctx);
const dekat = (a, b) => Math.abs(a - b) < 1e-9;
const sama = (hasil, lat, lng) => hasil && dekat(hasil[0], lat) && dekat(hasil[1], lng);

// Koordinat GeoJSON [lng, lat]; hasil [lat, lng].
const segitiga = { type: 'Feature', geometry: { type: 'Polygon',
  coordinates: [[[0, 0], [6, 0], [0, 3], [0, 0]]] } };
cek('centroid segitiga di tengah area, bukan tengah kotak pembatas [1.5,3]',
  sama(ctx.petaCentroidPoligon(segitiga), 1, 2),
  JSON.stringify(ctx.petaCentroidPoligon(segitiga)));

const cekungL = { type: 'Polygon',
  coordinates: [[[0, 0], [4, 0], [4, 1], [1, 1], [1, 4], [0, 4], [0, 0]]] };
cek('centroid poligon cekung (L) tertimbang luas',
  sama(ctx.petaCentroidPoligon(cekungL), 9.5 / 7, 9.5 / 7),
  JSON.stringify(ctx.petaCentroidPoligon(cekungL)));

const berlubang = { type: 'Polygon', coordinates: [
  [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]],
  [[6, 4], [9, 4], [9, 6], [6, 6], [6, 4]], // lubang, arah putaran sama
] };
cek('lubang poligon mengurangi centroid',
  sama(ctx.petaCentroidPoligon(berlubang), 5, 455 / 94),
  JSON.stringify(ctx.petaCentroidPoligon(berlubang)));

const multi = { type: 'MultiPolygon', coordinates: [
  [[[0, 0], [2, 0], [2, 2], [0, 2], [0, 0]]],
  [[[10, 10], [14, 10], [14, 14], [10, 14], [10, 10]]],
] };
cek('multi-poligon tertimbang luas bagian besarnya',
  sama(ctx.petaCentroidPoligon(multi), 9.8, 9.8),
  JSON.stringify(ctx.petaCentroidPoligon(multi)));

const gabunganKecamatan = [
  { type: 'Feature', geometry: { type: 'Polygon',
    coordinates: [[[0, 0], [2, 0], [2, 2], [0, 2], [0, 0]]] } },
  { type: 'Feature', geometry: { type: 'Polygon',
    coordinates: [[[10, 10], [14, 10], [14, 14], [10, 14], [10, 10]]] } },
];
cek('gabungan kelurahan sekecamatan tertimbang luas',
  sama(ctx.petaCentroidPoligon(gabunganKecamatan), 9.8, 9.8),
  JSON.stringify(ctx.petaCentroidPoligon(gabunganKecamatan)));

const terbalik = { type: 'Polygon',
  coordinates: [[[0, 0], [0, 3], [6, 0], [0, 0]]] }; // arah putaran berlawanan
cek('arah putaran cincin terbalik centroid sama',
  sama(ctx.petaCentroidPoligon(terbalik), 1, 2),
  JSON.stringify(ctx.petaCentroidPoligon(terbalik)));

cek('poligon degenerat jatuh ke rata-rata titik unik, kosong null',
  sama(ctx.petaCentroidPoligon({ type: 'Polygon',
    coordinates: [[[0, 0], [4, 0], [0, 0]]] }), 0, 2)
  && ctx.petaCentroidPoligon(null) === null
  && ctx.petaCentroidPoligon([]) === null);

const wil = { nama: 'Cengkareng', aktif: 320, total: 900, belum_aktif: 0, berakhir: 0, perProgram: [] };
const pin = ctx.petaPin(wil, [-6.15, 106.72], 320, 'kecamatan', 0);
const d = pin.o.icon.iconSize[0];
cek('ujung pin tepat di titik tengahnya (jangkar = ujung tetes)',
  pin.o.icon.iconAnchor[0] === d / 2
  && pin.o.icon.iconAnchor[1] === pin.o.icon.iconSize[1]
  && pin.o.icon.iconSize[1] === Math.round(d / 2 + d / Math.SQRT2),
  JSON.stringify(pin.o.icon));

// Sandbox boot: kaki login v2.53.
const sandbox = mkdtempSync(path.join(tmpdir(), 'monalisa-v251-'));
for (const dir of ['public', 'db', 'lib']) if (existsSync(dir)) cpSync(dir, path.join(sandbox, dir), { recursive: true });
for (const f of ['server.js', 'package.json']) cpSync(f, path.join(sandbox, f));
mkdirSync(path.join(sandbox, 'data'), { recursive: true });
mkdirSync(path.join(sandbox, 'uploads'), { recursive: true });
if (existsSync('node_modules')) symlinkSync(path.resolve('node_modules'), path.join(sandbox, 'node_modules'), 'dir');
const port = 34000 + Math.floor(Math.random() * 2000);
const proc = spawn('node', ['server.js'], {
  cwd: sandbox,
  env: { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v251-rahasia-panjang-sekali' },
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
  cek('sandbox login tersaji kaki v2.55', halaman.includes('>v2.57<'), log.slice(-400));
} finally { proc.kill(); }

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
