// Uji v2.53 — warna hidup + tooltip bergantian saat peta diam.
// Fayhsa: warnanya yang menarik, tooltip muncul bergantian kalau
// tidak disentuh/diam, munculnya yang menarik.
// Jalankan: node tools/test-v252.mjs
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

cek('versi v2.55', app.includes("const APP_VERSION = 'v2.60';"));
cek('definisi v2.53 di arsip + aturan hidup AGENTS',
  /Definisi v2\.52/.test(arsip) && agents.includes('tooltip bergantian'));
cek('skala warna hidup krem-emas-perunggu-navy 6 tingkat',
  app.includes("const PETA_WARNA = ['#FBEFC7', '#F2D06B', '#E3A72F', '#B96A1B', '#274E7D', '#0B1F3A'];")
  && app.includes('${PETA_WARNA.map(w =>'));
cek('pin centroid v2.53 tetap, pin terkumpul untuk rotasi',
  app.includes('const tengah = petaCentroidPoligon(feats);')
  && app.includes("petaTambahPin(layer, kc, tengah, maks, 'kecamatan', i)")
  && app.includes("petaTambahPin(layer, kl, tengah, maks, 'kelurahan', i)"));
cek('aktivitas pengguna menghentikan rotasi (hover/geser/ketuk/roda)',
  app.includes("map.on('mousemove movestart zoomstart dragstart click', petaAktivitasPengguna)")
  && app.includes("['pointerdown', 'touchstart', 'wheel', 'keydown']"));
cek('animasi tooltip masuk menarik + pin aktif berpendar di CSS',
  css.includes('@keyframes peta-tt-masuk-v252')
  && css.includes('@keyframes peta-tt-isi-v252')
  && css.includes('.peta-pin-aktif'));
cek('reduced-motion: tanpa rotasi otomatis + animasi mati',
  app.includes("matchMedia('(prefers-reduced-motion: reduce)')")
  && /prefers-reduced-motion: reduce\)\{\.peta-tt\{animation:none\}/.test(css));
cek('tooltip tetap agregat saja (tanpa nama/alamat klien)',
  app.includes('function petaTooltipHTML(wil, tingkat)')
  && !/petaTooltipHTML[\s\S]{0,900}alamat/.test(app));

// Simulasi VM fungsi rotasi asli dengan timer dipercepat.
const mulai = app.indexOf('const PETA_ROTASI');
const akhir = app.indexOf('function petaFitBounds', mulai);
const kode = app.slice(mulai, akhir);
let gerakDikurangi = false;
const buatMarker = (nama) => ({
  nama, buka: 0, tutup: 0,
  openTooltip() { this.buka++; }, closeTooltip() { this.tutup++; },
  getElement() { return null; },
});
const ctx = {
  console, setTimeout, clearTimeout,
  window: { matchMedia: () => ({ matches: gerakDikurangi }) },
  document: { hidden: false },
  PETA: { map: {}, pinMarkers: [buatMarker('A'), buatMarker('B'), buatMarker('C')], rotasi: null },
  petaPin: () => buatMarker('baru'),
};
vm.createContext(ctx);
vm.runInContext(kode, ctx);
vm.runInContext('PETA_ROTASI.jedaDiam = 15; PETA_ROTASI.tampil = 20;', ctx);

ctx.petaRotasiJadwal();
await tidur(8);
cek('sebelum jeda diam tooltip belum muncul bergantian',
  ctx.PETA.pinMarkers.every(m => m.buka === 0));
await tidur(25);
cek('sesudah diam tooltip wilayah pertama muncul',
  ctx.PETA.pinMarkers[0].buka === 1 && ctx.PETA.rotasi.berjalan);
await tidur(45);
cek('tooltip bergantian satu per satu (sebelumnya ditutup)',
  ctx.PETA.pinMarkers[1].buka >= 1 && ctx.PETA.pinMarkers[0].tutup >= 1,
  JSON.stringify(ctx.PETA.pinMarkers.map(m => [m.buka, m.tutup])));
ctx.petaAktivitasPengguna();
const bukaSaatAktivitas = ctx.PETA.pinMarkers.reduce((a, m) => a + m.buka, 0);
cek('aktivitas pengguna menghentikan rotasi seketika',
  !ctx.PETA.rotasi.berjalan && ctx.PETA.rotasi.marker === null);
await tidur(8);
cek('selama belum diam lagi rotasi tidak jalan',
  ctx.PETA.pinMarkers.reduce((a, m) => a + m.buka, 0) === bukaSaatAktivitas);
await tidur(30);
cek('sesudah diam lagi rotasi lanjut sendiri',
  ctx.PETA.pinMarkers.reduce((a, m) => a + m.buka, 0) > bukaSaatAktivitas);
ctx.petaRotasiHenti();
gerakDikurangi = true;
const bukaSebelumRM = ctx.PETA.pinMarkers.reduce((a, m) => a + m.buka, 0);
ctx.petaRotasiJadwal();
await tidur(40);
cek('reduced-motion: tidak ada rotasi otomatis',
  ctx.PETA.pinMarkers.reduce((a, m) => a + m.buka, 0) === bukaSebelumRM);
gerakDikurangi = false;
ctx.PETA.map = null;
ctx.petaRotasiJadwal();
cek('peta dibuang: rotasi tidak dijadwalkan', ctx.PETA.rotasi.timer === null);

// Sandbox boot: kaki login v2.53.
const sandbox = mkdtempSync(path.join(tmpdir(), 'monalisa-v252-'));
for (const dir of ['public', 'db', 'lib']) if (existsSync(dir)) cpSync(dir, path.join(sandbox, dir), { recursive: true });
for (const f of ['server.js', 'package.json']) cpSync(f, path.join(sandbox, f));
mkdirSync(path.join(sandbox, 'data'), { recursive: true });
mkdirSync(path.join(sandbox, 'uploads'), { recursive: true });
if (existsSync('node_modules')) symlinkSync(path.resolve('node_modules'), path.join(sandbox, 'node_modules'), 'dir');
const port = 34000 + Math.floor(Math.random() * 2000);
const proc = spawn('node', ['server.js'], {
  cwd: sandbox,
  env: { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v252-rahasia-panjang-sekali' },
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
  cek('sandbox login tersaji kaki v2.55', halaman.includes('>v2.60<'), log.slice(-400));
} finally { proc.kill(); }

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
