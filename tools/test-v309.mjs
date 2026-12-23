// Uji v3.09 — Referensi Lapas/Rutan dihapus, satu pintu
// UPT & APH (Fayhsa 23 Des 2026 13:10 WIB: "Referensi lapas
// dan rutan gak usah lagi dong, kan ada di upt aph"). Tab
// Lapas/Rutan hilang dari Referensi, form tidak memuat
// referensi lama itu, endpoint generik ditutup berarahan,
// dropdown Asal tetap dari ref_upt_aph, tabel lama tidak
// dihapus. Sandbox database kosong, tanpa Playwright.
// Jalankan: node tools/test-v309.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 400)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const srv = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.09 satu sumber',
  app.includes("const APP_VERSION = 'v3.15';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.09 sesudah v3.08 + aturan hidup',
  arsip.indexOf('## Definisi v3.09') > arsip.indexOf('## Definisi v3.08')
  && agents.includes('Referensi Lapas/Rutan satu pintu UPT & APH (v3.09'));

console.log('== Tab + form tanpa Lapas/Rutan ==');
cek('REF_FORM_LAMA tanpa lapas/rutan',
  app.includes("const REF_FORM_LAMA = ['provinsi', 'kota', 'kecamatan', 'kelurahan', 'jenis_program', 'mitra'];"));
cek('cfg tab Lapas/Rutan hilang, UPT & APH tetap',
  !app.includes("'lapas': { label: 'Lapas'") && !app.includes("'rutan': { label: 'Rutan'")
  && app.includes("'upt-aph': { label: 'UPT & APH'"));
cek('grup Wilayah & ikon tanpa lapas/rutan',
  app.includes("keys: ['provinsi', 'kota', 'kecamatan', 'kelurahan', 'upt-aph',")
  && !app.includes("lapas: 'shield'") && !app.includes("rutan: 'shield'"));
cek('dropdown Asal tetap dari UPT/APH filter jenis',
  app.includes("pastikanDatalist('dl-lapas-rutan', (REFS.upt_aph || [])")
  && app.includes("['LAPAS', 'RUTAN', 'LPKA'].includes"));
cek('server: REF_TABLES tanpa lapas/rutan + penolakan berarahan 4 handler',
  !srv.includes("lapas: { table: 'lapas'") && !srv.includes("rutan: { table: 'rutan'")
  && (srv.match(/Referensi Lapas\/Rutan satu pintu: gunakan tab UPT & APH\./g) || []).length === 4);
cek('tabel lama tidak dihapus dari skema',
  readFileSync('db/schema.sql', 'utf8').includes('CREATE TABLE IF NOT EXISTS lapas')
  && readFileSync('db/schema.sql', 'utf8').includes('CREATE TABLE IF NOT EXISTS rutan'));

// ---------- sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v309-'));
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
  return dir;
}
async function jalankanServer(dir) {
  const port = 35850 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v309-rahasia-sandbox' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 240000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null) throw new Error('server uji mati:\n' + keluaran.slice(-2000));
    try { const r = await fetch(base + '/'); if (r.ok) break; } catch (e) { /* belum siap */ }
    await tidur(500);
  }
  await tidur(300);
  return { base, async berhenti() {
    anak.kill('SIGTERM');
    const b = Date.now() + 10000;
    while (anak.exitCode === null && Date.now() < b) await tidur(200);
    if (anak.exitCode === null) anak.kill('SIGKILL');
  } };
}
async function login(base, username, password) {
  const mentah = async (pw) => {
    const r = await fetch(base + '/api/login', { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password: pw }) });
    return { ok: r.ok, status: r.status,
      cookie: (r.headers.getSetCookie ? r.headers.getSetCookie() : [])
        .map(c => String(c).split(';')[0]).join('; '),
      body: await r.json().catch(() => ({})) };
  };
  let h = await mentah(password);
  if (!h.ok) h = await mentah(password + 'X1');
  if (h.ok && h.body.user && h.body.user.must_change_password) {
    const lama = (await mentah(password)).ok ? password : password + 'X1';
    await fetch(base + '/api/change-password', { method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: h.cookie },
      body: JSON.stringify({ lama, baru: password + 'X1' }) });
    h = await mentah(password + 'X1');
  }
  return h;
}

console.log('== Sandbox v3.09 ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const appJs = await (await fetch(sv.base + '/app.js')).text();
  cek('app.js terlayani v3.09 tanpa tab Lapas/Rutan',
    appJs.includes("const APP_VERSION = 'v3.15';")
    && !appJs.includes("'lapas': { label: 'Lapas'"));
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Admin TU sandbox', admin.ok);
  const H = { Cookie: admin.cookie, 'Content-Type': 'application/json' };
  for (const [metode, url] of [['GET', '/api/ref/lapas'], ['GET', '/api/ref/rutan'],
      ['GET', '/api/ref-form/lapas'], ['GET', '/api/ref-form/rutan'],
      ['POST', '/api/ref/lapas'], ['PUT', '/api/ref/rutan/1'], ['DELETE', '/api/ref/lapas/1']]) {
    const r = await fetch(sv.base + url, { method: metode, headers: H,
      body: metode === 'POST' || metode === 'PUT' ? JSON.stringify({ nama: 'Uji' }) : undefined });
    const b = await r.json().catch(() => ({}));
    cek(`${metode} ${url} ditutup berarahan UPT & APH`,
      r.status === 400 && /UPT & APH/.test(b.error || ''), r.status + ' ' + JSON.stringify(b));
  }
  const upt = await (await fetch(sv.base + '/api/ref-form/upt-aph', { headers: H })).json();
  const rows = upt.rows || [];
  cek('UPT/APH form tetap jalan berisi Lapas + Rutan',
    rows.some(r => r.jenis === 'LAPAS') && rows.some(r => r.jenis === 'RUTAN'),
    'total ' + rows.length);
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'), { readOnly: true });
  const ada = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('lapas','rutan')").all();
  cek('tabel lama lapas/rutan utuh di database', ada.length === 2, JSON.stringify(ada));
  db.close();
} finally { await sv.berhenti(); }

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
