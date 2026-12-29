// Uji v3.91 — pilihan penyedia WhatsApp Fonnte vs Gateway
// Sendiri (Fayhsa 28 Des 2026 21:34 WIB) + tab Admin API
// desktop terbaca. Sandbox mock, tanpa kiriman sungguhan.
// Jalankan: node tools/test-v391.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const server = readFileSync('server.js', 'utf8');

console.log('== Statis ==');
for (const p of ['server.js', 'public/app.js', 'lib/gateway-wa.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' });
    cek('node --check ' + p, true); } catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.91', app.includes("const APP_VERSION = 'v3.91';"));
cek('UI pilihan penyedia + uji koneksi + saklar cadangan',
  app.includes('Penyedia Pengiriman WhatsApp')
  && app.includes('Gateway Sendiri') && app.includes('afSimpanPenyediaWa')
  && app.includes('afUjiKoneksiGateway')
  && app.includes('tidak berpindah sendiri ke Fonnte')
  && app.includes('Cadangan otomatis ke Gateway lokal')
  && app.includes('Sedang cadangan lewat Gateway lokal'));
cek('server satu pintu kirim pilihan, tanpa fallback diam-diam',
  server.includes('kirimWaPilihan') && server.includes("penyediaWa() === 'gateway'")
  && server.includes('cadanganGatewayAktif') && server.includes('kunciIdempoten'));
cek('tab Admin API eksplisit terang+gelap, aktif navy teks putih',
  css.includes('.admin-submenu-item.active{background:var(--navy)')
  && css.includes('.admin-submenu-item.active .admin-submenu-label{color:#ffffff}')
  && css.includes('html[data-tema="gelap"] .admin-submenu-item .admin-submenu-label{color:var(--ink)}')
  && css.includes('.admin-submenu-item .admin-submenu-label{color:var(--ink);font-size:var(--fs-15)'));
cek('dokumen paket + glosarium + AGENTS v3.91',
  readFileSync('docs/paket/v3.91-penyedia-whatsapp-gateway.md', 'utf8').includes('Gateway Sendiri')
  && readFileSync('GLOSSARY.md', 'utf8').includes('Gateway Sendiri')
  && readFileSync('AGENTS.md', 'utf8').includes('v3.91'));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v391-'));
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
let portBerikut = 35391 + Math.floor(Math.random() * 200);
async function jalankan(dir, ekstraEnv) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v391-rahasia-sandbox-1234567890',
    TZ: 'Asia/Jakarta', NODE_ENV: 'test',
    FONNTE_MOCK_MODE: 'sukses', ...ekstraEnv };
  delete env.FONNTE_TOKEN; delete env.MONALISA_CONFIG_INSTANSI;
  const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluar = '';
  anak.stdout.on('data', d => { keluar += d; });
  anak.stderr.on('data', d => { keluar += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 240000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null) throw new Error('server uji mati:\n' + keluar.slice(-1500));
    try { const r = await fetch(base + '/'); if (r.ok) break; } catch (e) {}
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
async function api(base, cookie, method, url, body) {
  const r = await fetch(base + url, { method,
    headers: { Cookie: cookie,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) {}
  return { ok: r.ok, status: r.status, json, teks };
}
const bacaTangkap = (f) => existsSync(f)
  ? readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map(x => JSON.parse(x)) : [];

console.log('== Sandbox pilihan penyedia ==');
const KUNCI = 'gw_uji391kuncisamaran123456';
const dir = buatSandbox();
const capF = path.join(dir, 'cap-fonnte.jsonl');
const capG = path.join(dir, 'cap-gateway.jsonl');
let sv = await jalankan(dir, { FONNTE_MOCK_CAPTURE_FILE: capF,
  GATEWAY_MOCK_MODE: 'sukses', GATEWAY_MOCK_CAPTURE_FILE: capG });
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
  const kepala = await login(sv.base, 'kepala', 'kepala123');
  cek('login admin/pk/kepala', admin.ok && pk.ok && kepala.ok);
  let d = await api(sv.base, admin.cookie, 'GET', '/api/admin-fonnte');
  cek('bawaan Fonnte', d.json && d.json.penyedia_wa === 'fonnte', JSON.stringify(d.json).slice(0, 200));
  // token fonnte supaya jalur fonnte aktif
  await api(sv.base, admin.cookie, 'PUT', '/api/admin-fonnte/token',
    { token: 'tokenfonnteuji391samaran' });
  let uji = await api(sv.base, admin.cookie, 'POST', '/api/admin-fonnte/uji',
    { nomor: '081234567890', pesan: 'Uji fonnte v391' });
  cek('uji bawaan lewat Fonnte', uji.json && uji.json.status === 'TERKIRIM'
    && bacaTangkap(capF).length === 1 && bacaTangkap(capG).length === 0,
    JSON.stringify(uji.json));
  let tolak = await api(sv.base, pk.cookie, 'PUT', '/api/admin-fonnte/penyedia',
    { penyedia: 'gateway', gateway_url: 'http://127.0.0.1:3100', gateway_kunci: KUNCI });
  cek('PK ditolak ubah penyedia', tolak.status === 403, tolak.status);
  tolak = await api(sv.base, kepala.cookie, 'PUT', '/api/admin-fonnte/penyedia',
    { penyedia: 'gateway', gateway_url: 'http://127.0.0.1:3100', gateway_kunci: KUNCI });
  cek('Kepala ditolak ubah penyedia (lihat saja)', tolak.status === 403, tolak.status);
  let simpan = await api(sv.base, admin.cookie, 'PUT', '/api/admin-fonnte/penyedia',
    { penyedia: 'gateway', gateway_url: 'http://127.0.0.1:3100', gateway_kunci: KUNCI });
  cek('Admin simpan Gateway Sendiri, kunci tersamar',
    simpan.ok && simpan.json.penyedia_wa === 'gateway'
    && simpan.json.gateway_wa.ada_kunci
    && !simpan.teks.includes(KUNCI), simpan.teks.slice(0, 200));
  d = await api(sv.base, admin.cookie, 'GET', '/api/admin-fonnte');
  cek('pilihan tersimpan, kunci tidak bocor GET',
    d.json.penyedia_wa === 'gateway' && !d.teks.includes(KUNCI)
    && d.json.gateway_wa.kunci_tersamar.includes('••••'));
  const koneksi = await api(sv.base, admin.cookie, 'POST',
    '/api/admin-fonnte/gateway/uji-koneksi', {});
  cek('uji koneksi gateway terhubung', koneksi.json && koneksi.json.terhubung === true,
    JSON.stringify(koneksi.json));
  uji = await api(sv.base, admin.cookie, 'POST', '/api/admin-fonnte/uji',
    { nomor: '081234567890', pesan: 'Uji gateway v391' });
  cek('uji sesudah pilih lewat Gateway, Fonnte tidak ikut',
    uji.json && uji.json.status === 'TERKIRIM'
    && bacaTangkap(capG).length === 1 && bacaTangkap(capF).length === 1,
    JSON.stringify(uji.json));
  const log = await api(sv.base, admin.cookie, 'GET', '/api/admin-fonnte/log');
  cek('log tanpa kunci gateway', !log.teks.includes(KUNCI));
} finally { await sv.berhenti(); }

console.log('== Gateway gagal: jujur, tanpa fallback Fonnte ==');
sv = await jalankan(dir, { FONNTE_MOCK_CAPTURE_FILE: capF,
  GATEWAY_MOCK_MODE: 'gagal', GATEWAY_MOCK_CAPTURE_FILE: capG });
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  const sebelumF = bacaTangkap(capF).length;
  const uji = await api(sv.base, admin.cookie, 'POST', '/api/admin-fonnte/uji',
    { nomor: '081234567890', pesan: 'Uji gateway gagal v391' });
  cek('gagal tercatat GAGAL alasan gateway',
    uji.json && uji.json.status === 'GAGAL'
    && String(uji.json.alasan || '').includes('Gateway Sendiri'),
    JSON.stringify(uji.json));
  cek('tidak diam-diam balik Fonnte', bacaTangkap(capF).length === sebelumF);
} finally { await sv.berhenti(); }

console.log('== Failover Fonnte terputus -> Gateway lokal ==');
// kembali ke Fonnte, saklar cadangan bawaan menyala
sv = await jalankan(dir, { FONNTE_MOCK_CAPTURE_FILE: capF,
  GATEWAY_MOCK_MODE: 'sukses', GATEWAY_MOCK_CAPTURE_FILE: capG });
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  const simpan = await api(sv.base, admin.cookie, 'PUT', '/api/admin-fonnte/penyedia',
    { penyedia: 'fonnte', cadangan_gateway: true });
  cek('saklar cadangan tersimpan menyala', simpan.ok
    && simpan.json.cadangan_gateway.saklar === true
    && simpan.json.cadangan_gateway.aktif === true, JSON.stringify(simpan.json).slice(0,200));
} finally { await sv.berhenti(); }

sv = await jalankan(dir, { FONNTE_MOCK_MODE: 'terputus', FONNTE_MOCK_CAPTURE_FILE: capF,
  GATEWAY_MOCK_MODE: 'sukses', GATEWAY_MOCK_CAPTURE_FILE: capG });
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  const f0 = bacaTangkap(capF).length, g0 = bacaTangkap(capG).length;
  const uji = await api(sv.base, admin.cookie, 'POST', '/api/admin-fonnte/uji',
    { nomor: '081234567890', pesan: 'Uji failover terputus v391' });
  cek('Fonnte terputus pindah Gateway sekali, Fonnte tidak dicoba kirim',
    uji.json && uji.json.status === 'TERKIRIM'
    && String(uji.json.alasan || '').includes('Gateway lokal (cadangan)')
    && bacaTangkap(capG).length === g0 + 1 && bacaTangkap(capF).length === f0,
    JSON.stringify(uji.json));
  const d = await api(sv.base, admin.cookie, 'GET', '/api/admin-fonnte');
  cek('kartu Admin menampilkan sedang cadangan',
    d.json.cadangan_gateway.sedang_cadangan === true
    && String(d.json.cadangan_gateway.alasan || '').includes('terputus'),
    JSON.stringify(d.json.cadangan_gateway));
  const log = await api(sv.base, admin.cookie, 'GET', '/api/admin-fonnte/log');
  cek('log mencatat penyedia aktual cadangan',
    log.teks.includes('Gateway lokal (cadangan)'));
} finally { await sv.berhenti(); }

console.log('== Fonnte pulih: kembali Fonnte, anti dobel ==');
sv = await jalankan(dir, { FONNTE_MOCK_CAPTURE_FILE: capF,
  GATEWAY_MOCK_MODE: 'sukses', GATEWAY_MOCK_CAPTURE_FILE: capG });
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  const f0 = bacaTangkap(capF).length, g0 = bacaTangkap(capG).length;
  const uji = await api(sv.base, admin.cookie, 'POST', '/api/admin-fonnte/uji',
    { nomor: '081234567890', pesan: 'Uji Fonnte sehat v391' });
  cek('Fonnte sehat tetap Fonnte, gateway tidak ikut (anti dobel)',
    uji.json && uji.json.status === 'TERKIRIM'
    && bacaTangkap(capF).length === f0 + 1 && bacaTangkap(capG).length === g0,
    JSON.stringify(uji.json));
} finally { await sv.berhenti(); }

console.log('== Gagal koneksi saat kirim -> cadangan; saklar mati gagal jujur ==');
sv = await jalankan(dir, { FONNTE_MOCK_MODE: 'gagal-koneksi', FONNTE_MOCK_CAPTURE_FILE: capF,
  GATEWAY_MOCK_MODE: 'sukses', GATEWAY_MOCK_CAPTURE_FILE: capG });
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  const g0 = bacaTangkap(capG).length;
  const uji = await api(sv.base, admin.cookie, 'POST', '/api/admin-fonnte/uji',
    { nomor: '081234567890', pesan: 'Uji gagal koneksi v391' });
  cek('gagal koneksi sebelum terkirim pindah Gateway sekali',
    uji.json && uji.json.status === 'TERKIRIM'
    && bacaTangkap(capG).length === g0 + 1, JSON.stringify(uji.json));
  await api(sv.base, admin.cookie, 'PUT', '/api/admin-fonnte/penyedia',
    { penyedia: 'fonnte', cadangan_gateway: false });
} finally { await sv.berhenti(); }

sv = await jalankan(dir, { FONNTE_MOCK_MODE: 'terputus', FONNTE_MOCK_CAPTURE_FILE: capF,
  GATEWAY_MOCK_MODE: 'sukses', GATEWAY_MOCK_CAPTURE_FILE: capG });
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  const g0 = bacaTangkap(capG).length;
  const uji = await api(sv.base, admin.cookie, 'POST', '/api/admin-fonnte/uji',
    { nomor: '081234567890', pesan: 'Uji saklar mati v391' });
  cek('saklar mati: gagal jujur tanpa pindah gateway',
    uji.json && uji.json.status === 'GAGAL'
    && bacaTangkap(capG).length === g0, JSON.stringify(uji.json));
} finally { await sv.berhenti(); }

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
