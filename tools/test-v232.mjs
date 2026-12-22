// Uji v2.32 — Admin hanya mengelola Kritik & Saran, tidak bisa
// kirim masukan: menu/form pengirim tidak tampil untuk Admin,
// POST + Masukan Saya 403 di server, PK tetap bisa kirim,
// Admin tetap kelola/status/tanggapan + lencana.
// Jalankan: node tools/test-v232.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createRequire } from 'node:module';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 600)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const srv = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const requireCjs = createRequire(import.meta.url);
const emailResend = requireCjs(path.join(akar, 'lib', 'email-resend.js'));
const API_KEY_UJI = 're_uji_231_1234567890abcd';
// PNG 1x1 sah.
const PNG_1PX = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==',
  'base64');

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js', 'lib/email-resend.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.32',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.88';"));
cek('definisi v2.31 di arsip sesudah v2.30, sebelum v2.32',
  arsip.indexOf('## Definisi v2.31') > arsip.indexOf('## Definisi v2.30')
  && arsip.indexOf('## Definisi v2.31') < arsip.indexOf('## Definisi v2.32'));
cek('aturan hidup AGENTS: kritik v2.31 + Admin tanpa notifikasi baru',
  agents.includes('Kritik & Saran user (v2.31, koreksi v2.32)')
  && agents.includes('Admin tidak menerima notifikasi masukan baru'));
cek('dependensi 10 termasuk sharp v2.59',
  Object.keys(pkg.dependencies).length === 10 && !!pkg.dependencies.sharp);
cek('server: endpoint kritik + badge + tanpa notifikasi Admin baru',
  srv.includes("app.post('/api/kritik-saran'")
  && srv.includes("app.get('/api/kritik-saran/saya'")
  && srv.includes("app.get('/api/kritik-saran/admin/badge'")
  && srv.includes("app.put('/api/kritik-saran/admin/:id'")
  && srv.includes("app.get('/api/kritik-saran/lampiran/:id'")
  && !srv.includes('notifikasiKritikBaru')
  && !srv.includes('KRITIK_SARAN_BARU'));
cek('UI: menu semua peran + kelola Admin + lencana + pratinjau lampiran',
  app.includes("'kritik-saran', 'Kritik & Saran'")
  && app.includes("'kelola-kritik', 'Kelola Kritik & Saran'")
  && app.includes('refreshKritikBadge')
  && app.includes('ksPilihLampiran') && app.includes('ksKompresGambar')
  && app.includes('Jangan lampirkan gambar berisi data klien'));
{
  const isi = emailResend.renderEmailKritikTanggapan({
    namaPengirim: 'PK Uji', kategori: 'Kecepatan',
    menuTerkait: 'Litmas', statusLabel: 'Ditindaklanjuti',
    tanggapan: 'Sedang kami perbaiki.',
  });
  cek('template email tanggapan ke pengirim',
    isi.subjek.includes('Ditindaklanjuti')
    && isi.teks.includes('Sedang kami perbaiki.')
    && isi.html.includes('Masukan Saya'));
}

// ---------- server sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v232-'));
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
let portBerikut = 32232 + Math.floor(Math.random() * 300);
async function jalankanServer(dir, envTambah = {}) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'dummy-uji-v231', NODE_ENV: 'test', TZ: 'Asia/Jakarta',
    ...envTambah };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  const anak = spawn('node', ['server.js'],
    { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 240000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null)
      throw new Error('server uji mati:\n' + keluaran.slice(-2000));
    try { const r = await fetch(base + '/'); if (r.ok) break; }
    catch (e) { /* belum siap */ }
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
  h.id = h.body.user && h.body.user.id;
  return h;
}
async function api(base, cookie, method, url, body) {
  const r = await fetch(base + url, { method,
    headers: { Cookie: cookie, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}
async function kirimMasukan(base, cookie, isian, lampiran = []) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(isian)) fd.append(k, v);
  for (const l of lampiran)
    fd.append('lampiran', new Blob([l.buf], { type: l.mime }), l.nama);
  const r = await fetch(base + '/api/kritik-saran',
    { method: 'POST', headers: { Cookie: cookie }, body: fd });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}

console.log('== Sintaks + versi + definisi v2.32 ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION = v2.80 tepat satu',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.88';"));
cek('definisi v2.32 di arsip sesudah v2.31, sebelum Sebelum push',
  arsip.indexOf('## Definisi v2.32') > arsip.indexOf('## Definisi v2.31')
  && arsip.indexOf('## Definisi v2.32') < arsip.indexOf('## Sebelum push'));
cek('aturan hidup: Admin hanya mengelola, tidak kirim',
  agents.includes('Admin hanya') && agents.includes('tidak bisa kirim masukan'));
cek('UI: lantai menu pengirim untuk Admin + kelola tetap ada',
  app.includes("if (k === 'kritik-saran')")
  && app.includes("ME.peran === 'ADMIN_TU') return false")
  && app.includes("'kelola-kritik', 'Kelola Kritik & Saran'")
  && app.includes('Admin TU hanya mengelola Kritik'));
cek('server: POST + saya menolak ADMIN_TU 403',
  (srv.match(/Admin TU hanya mengelola Kritik & Saran, tidak mengirim masukan/g) || []).length >= 2);

console.log('== Sandbox v2.32 ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir, {});
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'pk_kritik232', password: 'uji12345', nama: 'PK Kritik 232',
      peran: 'PK', seksi: 'BKD', nip: '199001012020012232',
      jabatan_fungsional: 'PK_MUDA' });
  const pk = await login(sv.base, 'pk_kritik232', 'uji12345');
  cek('login Admin + PK', admin.ok && pk.ok);

  const adminKirim = await kirimMasukan(sv.base, admin.cookie,
    { kategori: 'Fitur', menu_terkait: 'Beranda',
      isi: 'Admin mencoba mengirim masukan.', anonim: '0' });
  cek('Admin ditolak kirim masukan di server 403',
    adminKirim.status === 403, JSON.stringify(adminKirim.json));
  cek('Masukan Saya ditolak untuk Admin 403',
    (await api(sv.base, admin.cookie, 'GET', '/api/kritik-saran/saya')).status === 403);

  const pkKirim = await kirimMasukan(sv.base, pk.cookie,
    { kategori: 'Kecepatan', menu_terkait: 'Litmas',
      isi: 'Daftar Litmas lama terbuka di HP saya.', anonim: '1' });
  cek('PK tetap bisa kirim masukan', pkKirim.ok && pkKirim.json.masukan.status === 'BARU',
    JSON.stringify(pkKirim.json));
  const id = pkKirim.json.masukan.id;
  cek('PK tetap bisa lihat Masukan Saya',
    (await api(sv.base, pk.cookie, 'GET', '/api/kritik-saran/saya')).ok);
  cek('PK tidak bisa mengelola 403',
    (await api(sv.base, pk.cookie, 'GET', '/api/kritik-saran/admin')).status === 403);

  const badge = await api(sv.base, admin.cookie, 'GET', '/api/kritik-saran/admin/badge');
  cek('lencana Admin tetap jalan (1 Baru)', badge.ok && badge.json.baru === 1,
    JSON.stringify(badge.json));
  const daftar = await api(sv.base, admin.cookie, 'GET', '/api/kritik-saran/admin');
  cek('Admin tetap bisa kelola daftar masukan',
    daftar.ok && daftar.json.rows.some(r => r.id === id), JSON.stringify(daftar.json));
  await api(sv.base, admin.cookie, 'POST',
    '/api/kritik-saran/admin/' + id + '/buka', {});
  const tanggap = await api(sv.base, admin.cookie, 'PUT',
    '/api/kritik-saran/admin/' + id,
    { tanggapan: 'Sedang kami perbaiki.' });
  cek('Admin tetap bisa tanggapan (Ditindaklanjuti otomatis)',
    tanggap.ok && tanggap.json.masukan.status === 'DITINDAKLANJUTI',
    JSON.stringify(tanggap.json));
} finally { await sv.berhenti(); }

console.log(`\nHasil v2.32: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
