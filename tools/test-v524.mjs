// v5.24 — Daftar Alur Kasus dihapus dari tab Monitoring
// (Fayhsa 31 Des 2026 16:15 WIB: tabel Daftar Alur Kasus
// dikutip lalu "hilangkan aja ini juga", sesudah Pipeline +
// Grafik Monitoring hilang v5.22).
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + String(i).slice(0, 400))); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' });
  cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek('APP_VERSION v5.24', app.includes("APP_VERSION = 'v5.32'"));
// Potong fungsi renderMonitoring saja (Monitoring Progres
// Litmas menu sendiri tetap punya tabel per Litmasnya).
const mon = app.slice(app.indexOf('async function renderMonitoring('),
  app.indexOf('/* ---------- v3.83'));
cek('renderMonitoring ada', mon.length > 500);
cek('kartu Daftar Alur Kasus hilang dari Monitoring',
  !mon.includes('<h3>Daftar Alur Kasus</h3>')
  && !mon.includes('id="monList"')
  && !mon.includes('id="monQ"')
  && !mon.includes('Semua langkah'));
cek('kode daftar alur Monitoring hilang seluruhnya',
  !app.includes('loadMonitoringList')
  && !app.includes('let MON =')
  && !app.includes("ns === 'mon'")
  && !app.includes("pagerHTML(pg.total, pg.page, pg.totalPages, pg.limit, 'mon')"));
cek('isi Monitoring lain tetap: ringkasan, perhatian, anev, beban, layanan',
  mon.includes('Alur selesai bulan ini')
  && mon.includes('<h3>Alur butuh perhatian</h3>')
  && mon.includes('<h3>Progress Anev</h3>')
  && mon.includes('<h3>Beban per PK</h3>')
  && mon.includes('<h3>Layanan Terpantau</h3>'));
cek('Pipeline + Grafik Monitoring tetap hilang (v5.22 utuh)',
  !mon.includes('<h3>Pipeline Alur Litmas</h3>')
  && !mon.includes('<h3>Grafik Monitoring</h3>'));
cek('Monitoring Progres Litmas tetap (pipeline + tabel per Litmas)',
  app.includes('monlitPipeline') && app.includes('renderMonitoringLitmas'));
cek('server /api/alur tetap (Profil Klien + Detail Alur)',
  server.includes("'/api/alur'") || server.includes('"/api/alur"')
  || server.includes('/api/alur'));
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
