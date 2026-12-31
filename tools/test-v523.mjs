// v5.23 — Kartu "Cara membaca peta" dihapus dari tab
// Peta Sebaran (Fayhsa 31 Des 2026 16:16 WIB: penjelasan
// pin point/tooltip/klik kecamatan-kelurahan/definisi
// status "ini gak usah ya hilangkan").
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + String(i).slice(0, 400))); };
const app = readFileSync('public/app.js', 'utf8');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' });
  cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek('APP_VERSION v5.23', app.includes("APP_VERSION = 'v5.32'"));
// Potong fungsi renderPeta saja.
const awalPeta = app.indexOf('async function renderPeta(');
const peta = app.slice(awalPeta,
  app.indexOf('animateCounters(v);', awalPeta));
cek('renderPeta ada', peta.length > 500);
cek('kartu Cara membaca peta hilang seluruhnya',
  !app.includes('Cara membaca peta')
  && !peta.includes('garis cahaya emas')
  && !peta.includes('tooltip wilayah muncul bergantian')
  && !peta.includes('Gambar latar peta butuh internet'));
cek('panel rincian wilayah selebar penuh (tanpa grid-2)',
  peta.includes('<div class="card anim-in-2" id="petaPanel"></div>')
  && !peta.includes('class="grid-2"'));
cek('peta + legenda tetap',
  peta.includes('id="petaMap"')
  && peta.includes('peta-legenda')
  && peta.includes('Peta Sebaran Klien'));
cek('tabel kecamatan + kelurahan tetap',
  peta.includes('<h3>Jumlah per kecamatan</h3>')
  && peta.includes('Jumlah per kelurahan'));
cek('peringatan tile/geo/lib tetap',
  peta.includes('id="petaTileWarn"')
  && peta.includes('id="petaGeoWarn"')
  && peta.includes('id="petaLibWarn"'));
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
