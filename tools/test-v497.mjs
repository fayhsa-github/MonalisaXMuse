// v4.98 — sederhanakan dashboard, Monitoring dan Peta
// Sebaran satu dashboard (Fayhsa 31 Des 2026 13:19 WIB):
// Beranda bertab Ringkasan/Monitoring/Peta Sebaran, menu
// Monitoring + Peta terpisah hilang, alamat lama masuk tab
// yang sama, Ringkasan hanya memuat /api/dashboard, panel
// Monitoring/Peta dimuat malas, hak tab + endpoint mengikuti
// modulnya masing-masing.
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + String(i).slice(0, 400))); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v5.00', app.includes("APP_VERSION = 'v5.00'"));
const potong = (awal, akhir) => {
  const a = app.indexOf(awal); if (a < 0) return '';
  const b = app.indexOf(akhir, a + awal.length);
  return b < 0 ? app.slice(a) : app.slice(a, b);
};
const nav = potong('function navItems() {', 'function bangunNav()');
cek('menu Monitoring + Peta terpisah hilang dari sidebar',
  !nav.includes("['monitoring', 'Monitoring'")
  && !nav.includes("['peta', 'Peta Sebaran Klien'")
  && nav.includes("['monitoring-litmas', 'Monitoring Progres Litmas'"),
  nav.slice(0, 300));
cek('tiga tab Dashboard Ringkasan Monitoring Peta Sebaran',
  app.includes("['ringkasan', 'Ringkasan', 'home']")
  && app.includes("['monitoring', 'Monitoring', 'chart']")
  && app.includes("['peta', 'Peta Sebaran', 'map']")
  && app.includes('dashboardTabsHTMLV497'));
cek('hak tab mengikuti modul Monitoring/Peta',
  app.includes('function bisaTabDashboardV497(tab)')
  && app.includes('const m = hakLihat(tab);'));
cek('alamat lama Monitoring/Peta/Alur masuk tab Dashboard',
  app.includes("if (view === 'monitoring' || view === 'peta') { arg = view; view = 'dashboard'; }")
  && app.includes("if (view === 'alur' && !arg) { view = 'dashboard'; arg = 'monitoring'; }"));
const dash = potong('async function renderDashboard(v, tabAwal)',
  '/* ---------- v1.20.2: Peta Sebaran Klien');
cek('panel Monitoring/Peta dimuat malas per tab',
  dash.includes("if (tab === 'monitoring') { await renderMonitoring(panel, true); return; }")
  && dash.includes("if (tab === 'peta') { await renderPeta(panel, true); return; }"));
cek('Ringkasan hanya memuat /api/dashboard',
  dash.includes("await api('/api/dashboard')")
  && !dash.includes("api('/api/laporan")
  && !dash.includes("api('/api/monitoring')")
  && !dash.includes("api('/api/agenda')")
  && !dash.includes("api('/api/klien')"));
cek('Ringkasan tanpa pipeline/donut/program/agenda/pintasan dobel',
  !dash.includes('Alur Proses Bisnis — Pipeline Monitoring')
  && !dash.includes('dashboardPetaHTML()')
  && !dash.includes('dashboardV111HTML(d)')
  && !dash.includes('Keaktifan Klien Berjalan')
  && !dash.includes('Agenda minggu ini')
  && dash.includes('Litmas mendekati tenggat')
  && dash.includes('Klien mendekati akhir bimbingan'));
cek('kartu PK tiga + non-PK empat tetap',
  dash.includes('Pendampingan berjalan')
  && dash.includes('Klien Aktif Bimbingan')
  && dash.includes('Jadwal hari ini')
  && dash.includes('Klien hampir selesai'));
cek('modul Monitoring/Peta bukan menu lagi di matriks',
  server.includes("kode: 'monitoring', label: 'Monitoring'")
  && server.includes("menu: null, cakupan: 'Lihat: tab Monitoring di Beranda")
  && server.includes("menu: null, cakupan: 'Lihat: tab Peta Sebaran di Beranda"));
cek('endpoint Peta bergerbang matriks peta',
  server.includes("app.get('/api/peta-sebaran', requireAuth, requireMatrix('peta', 'lihat'"));
cek('tidak ada tautan menu lama show monitoring/peta',
  !app.includes("show('monitoring')") && !app.includes("show('peta')"));

const tidur = ms => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v497-'));
for (const f of ['server.js', 'hari-libur-skb-2026-2027.json'])
  cpSync(path.join(akar, f), path.join(dir, f));
for (const d of ['lib', 'db', 'public'])
  cpSync(path.join(akar, d), path.join(dir, d), { recursive: true });
mkdirSync(path.join(dir, 'tools'), { recursive: true });
if (existsSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json')))
  cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'),
    path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
mkdirSync(path.join(dir, 'data'), { recursive: true });
mkdirSync(path.join(dir, 'uploads'), { recursive: true });
symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
const port = 35497 + Math.floor(Math.random() * 200);
const env = { ...process.env, PORT: String(port),
  SESSION_SECRET: 'uji-v497-rahasia-sandbox' };
delete env.FONNTE_TOKEN; delete env.MONALISA_CONFIG_INSTANSI;
delete env.MONALISA_MODE_SIMULASI;
const anak = spawn('node', ['server.js'],
  { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
let log = ''; anak.stdout.on('data', d => { log += d; });
anak.stderr.on('data', d => { log += d; });
const base = `http://localhost:${port}`;
try {
  for (let i = 0; i < 160; i++) {
    if (anak.exitCode !== null) throw new Error('server mati ' + log.slice(-1200));
    try { const r = await fetch(base + '/'); if (r.ok) break; } catch {}
    await tidur(500);
  }
  await tidur(300);
  const login = async (username, password) => {
    const mentah = async pw => {
      const r = await fetch(base + '/api/login', { method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password: pw }) });
      return { ok: r.ok,
        cookie: (r.headers.getSetCookie ? r.headers.getSetCookie() : [])
          .map(c => String(c).split(';')[0]).join('; '),
        body: await r.json().catch(() => ({})) };
    };
    let h = await mentah(password);
    if (!h.ok) h = await mentah(password + 'X1');
    if (h.ok && h.body.user?.must_change_password) {
      const lama = (await mentah(password)).ok ? password : password + 'X1';
      await fetch(base + '/api/change-password', { method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: h.cookie },
        body: JSON.stringify({ lama, baru: password + 'X1' }) });
      h = await mentah(password + 'X1');
    }
    return h;
  };
  const admin = await login('admin', 'admin123');
  cek('login Admin sandbox', admin.ok, JSON.stringify(admin.body).slice(0, 200));
  const ambil = async (jalur, cookie = admin.cookie) => {
    const r = await fetch(base + jalur,
      { headers: cookie ? { Cookie: cookie } : {} });
    return { status: r.status, ok: r.ok,
      body: await r.json().catch(() => ({})) };
  };
  const hakSaya = await ambil('/api/hak-akses/saya');
  const hak = hakSaya.body.modul || hakSaya.body.hak || {};
  cek('hak Admin tab Monitoring + Peta terbuka',
    !!(hak.monitoring?.lihat && hak.peta?.lihat),
    JSON.stringify(hakSaya.body).slice(0, 300));
  const matriks = await ambil('/api/hak-akses');
  const modul = matriks.body.modul || matriks.body.moduls || [];
  const mon = modul.find(m => m.kode === 'monitoring');
  const peta = modul.find(m => m.kode === 'peta');
  cek('matriks Monitoring/Peta menu null (tab, bukan menu)',
    !!mon && mon.menu === null && !!peta && peta.menu === null,
    JSON.stringify({ mon, peta }).slice(0, 300));
  const monitoring = await ambil('/api/monitoring');
  cek('API Monitoring Admin 200 + pipeline',
    monitoring.ok && Array.isArray(monitoring.body.perTahap),
    JSON.stringify(monitoring).slice(0, 300));
  const petaApi = await ambil('/api/peta-sebaran');
  cek('API Peta Admin 200 + kecamatan',
    petaApi.ok && Array.isArray(petaApi.body.kecamatan),
    JSON.stringify(petaApi).slice(0, 300));
  const tanpaLogin = await ambil('/api/peta-sebaran', '');
  cek('API Peta tanpa login ditolak', tanpaLogin.status === 401,
    JSON.stringify(tanpaLogin).slice(0, 200));
} catch (e) { console.log('GALAT', e.message);
  console.log(log.slice(-2500)); gagal++;
} finally {
  anak.kill('SIGTERM');
  const b = Date.now() + 10000;
  while (anak.exitCode === null && Date.now() < b) await tidur(200);
  if (anak.exitCode === null) anak.kill('SIGKILL');
}
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
