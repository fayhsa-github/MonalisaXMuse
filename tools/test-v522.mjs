// v5.22 — Pipeline Alur Litmas + Grafik Monitoring dihapus
// dari tab Monitoring (Fayhsa 31 Des 2026 16:14 WIB:
// daftar pipeline 9 tahap + grafik kasus per tahap/
// distribusi/beban PK "di hilangkan aja").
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
cek('APP_VERSION v5.22', app.includes("APP_VERSION = 'v5.22'"));
// Potong fungsi renderMonitoring saja (Monitoring Progres
// Litmas menu sendiri tetap punya pipeline tahapnya).
const mon = app.slice(app.indexOf('async function renderMonitoring('),
  app.indexOf('async function loadMonitoringList()'));
cek('renderMonitoring ada', mon.length > 500);
cek('kartu Pipeline Alur Litmas hilang',
  !mon.includes('<h3>Pipeline Alur Litmas</h3>'));
cek('kartu Grafik Monitoring hilang',
  !mon.includes('<h3>Grafik Monitoring</h3>')
  && !mon.includes('Kasus per tahap')
  && !mon.includes('Distribusi tahap')
  && !mon.includes('Beban per PK — alur aktif'));
cek('kanvas grafik hilang', !app.includes('id="chTahap"')
  && !app.includes('id="chDonat"') && !app.includes('id="chPK"'));
cek('kode Chart.js Monitoring hilang seluruhnya',
  !app.includes('renderMonitoringCharts')
  && !app.includes('MON_CHARTS')
  && !app.includes('muatChart189')
  && !app.includes('chart.umd.min.js')
  && !app.includes('hancurkanGrafikMonitoring')
  && !app.includes('perbaruiWarnaGrafikTema'));
cek('isi Monitoring lain tetap: perhatian, anev, beban, layanan, daftar',
  mon.includes('<h3>Alur butuh perhatian</h3>')
  && mon.includes('<h3>Progress Anev</h3>')
  && mon.includes('<h3>Beban per PK</h3>')
  && mon.includes('<h3>Layanan Terpantau</h3>')
  && mon.includes('<h3>Daftar Alur Kasus</h3>')
  && mon.includes('Alur selesai bulan ini'));
cek('skeleton tab Monitoring bukan siluet grafik lagi',
  app.includes("monitoring: 'daftar'")
  && app.includes("arg === 'monitoring') return 'daftar'"));
cek('Monitoring Progres Litmas pipeline tahap tetap',
  app.includes('monlitPipeline') && app.includes('saringTahapMonlit'));
cek('server perTahap tetap (sumber Monitoring Progres Litmas)',
  server.includes('perTahap,') || server.includes('perTahap'));
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
