// Uji v3.14 — perbaikan HTTP 502 pilihan AI Google (laporan
// Fayhsa 23 Des 2026 19:32 WIB): model bawaan lama
// gemini-2.5-flash pensiun 1 Des 2026, proyek/key baru
// ditolak Google 404. Bawaan kini gemini-3.8-flash, nama
// model pensiun tersimpan dinormalkan otomatis, kelas gagal
// Google dibedakan (kuota/model/key/izin/permintaan) di
// pesan + ai_log tanpa membocorkan key/isi respons.
// Sandbox database kosong + server Google tiruan lokal,
// TANPA API key asli, tanpa Playwright.
// Jalankan: node tools/test-v314.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 400)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const srv = readFileSync('server.js', 'utf8');
const libG = readFileSync('lib/ai-google-v312.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const KEY_UJI = 'AQ.uji-v314-samaran-bukan-key-asli-1234567890';

console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js', 'lib/ai-google-v312.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.14 satu sumber',
  app.includes("const APP_VERSION = 'v3.14';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.14 sesudah v3.13 + aturan hidup model bawaan',
  arsip.indexOf('## Definisi v3.14') > arsip.indexOf('## Definisi v3.13')
  && agents.includes('Model Gemini bawaan gemini-3.8-flash'));

console.log('== Model bawaan + normalisasi pensiun + kelas gagal (statis) ==');
cek('model bawaan gemini-3.8-flash, bukan 2.5 yang pensiun',
  libG.includes("MODEL_BAWAAN_GOOGLE_V312 = 'gemini-3.8-flash'")
  && app.includes("placeholder=\"gemini-3.8-flash\"")
  && !app.includes('gemini-2.5-flash\"'));
cek('nama model pensiun tersimpan dinormalkan otomatis',
  libG.includes('normalkanModelGoogleV314')
  && libG.includes("'gemini-2.5-flash': MODEL_BAWAAN_GOOGLE_V312")
  && srv.includes('normalkanModelGoogleV314('));
cek('kelas gagal dibedakan + tercatat ai_log GAGAL_GOOGLE_*',
  ['google-kuota', 'google-model', 'google-key', 'google-izin', 'google-permintaan']
    .every(k => libG.includes("'" + k + "'") && srv.includes("kode: '" + k + "'"))
  && srv.includes('GAGAL_GOOGLE_MODEL') && srv.includes('GAGAL_GOOGLE_IZIN'));
cek('alasan Google whitelist saja, isi respons tidak diteruskan',
  libG.includes('/^[A-Z][A-Z_]{2,60}$/')
  && !srv.includes('e.alasan +'));

// ---------- server Google tiruan lokal ----------
let stubModel = null, stubKey = null;
const stub = createServer((req, res) => {
  let badan = '';
  req.on('data', d => { badan += d; });
  req.on('end', () => {
    const m = req.url.match(/^\/models\/([^:]+):generateContent$/);
    if (!m) { res.writeHead(404); res.end('{}'); return; }
    stubModel = decodeURIComponent(m[1]);
    stubKey = req.headers['x-goog-api-key'] || null;
    const j = JSON.parse(badan || '{}');
    const isiUser = (j.contents || []).flatMap(c => (c.parts || []).map(p => p.text)).join(' ');
    const balas = (status, obj) => {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(obj));
    };
    // Stub menyisipkan key di pesan error: tidak boleh bocor.
    if (isiUser.includes('uji-model-pensiun')) return balas(404, { error: {
      code: 404, status: 'NOT_FOUND',
      message: 'This model is no longer available to new users. ' + KEY_UJI } });
    if (isiUser.includes('uji-key-ditolak')) return balas(401, { error: {
      code: 401, status: 'UNAUTHENTICATED',
      message: 'API key not valid. ' + KEY_UJI,
      details: [{ reason: 'ACCESS_TOKEN_TYPE_UNSUPPORTED' }] } });
    if (isiUser.includes('uji-izin')) return balas(403, { error: {
      code: 403, status: 'PERMISSION_DENIED', message: 'denied ' + KEY_UJI } });
    if (isiUser.includes('uji-kuota')) return balas(429, { error: {
      code: 429, status: 'RESOURCE_EXHAUSTED', message: 'quota ' + KEY_UJI } });
    if (isiUser.includes('uji-permintaan')) return balas(400, { error: {
      code: 400, status: 'INVALID_ARGUMENT', message: 'bad request ' + KEY_UJI } });
    return balas(200, { candidates: [{ content: { role: 'model', parts: [{ text:
      'Klien menyampaikan bahwa selama di Lapas ia mengikuti pembinaan agama serta kerja bakti dan menyatakan kesiapannya untuk melaksanakan wajib lapor setiap bulan.' }] } }] });
  });
});
await new Promise(r => stub.listen(0, '127.0.0.1', r));
const stubPort = stub.address().port;

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v314-'));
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
  const port = 36450 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v311-rahasia-sandbox',
    MONALISA_AI_GOOGLE_URL: 'http://127.0.0.1:' + stubPort };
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
  return { base, keluaran: () => keluaran, async berhenti() {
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

console.log('== Sandbox v3.14: model pensiun tersimpan + kelas gagal ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
const semuaRespons = [];
async function panggil(url, opsi) {
  const r = await fetch(sv.base + url, opsi);
  const teks = await r.text();
  semuaRespons.push(teks);
  let body = {}; try { body = JSON.parse(teks); } catch (e) { /* abaikan */ }
  return { r, body, teks };
}
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  const pk = await login(sv.base, 'pk_contoh', 'pk123');
  cek('login Admin TU + PK sandbox', admin.ok && pk.ok);
  const Hadmin = { Cookie: admin.cookie, 'Content-Type': 'application/json' };
  const Hpk = { Cookie: pk.cookie, 'Content-Type': 'application/json' };
  const teksBiasa = 'klien bilang selama di lapas ikut pembinaan agama dan kerja bakti, siap wajib lapor tiap bulan';

  let x = await panggil('/api/admin-ai', { headers: Hadmin });
  cek('bawaan penyedia lokal + model efektif gemini-3.8-flash',
    x.r.ok && x.body.ai.penyedia === 'lokal'
    && x.body.ai.google.model === 'gemini-3.8-flash', x.teks.slice(0, 300));

  // Keadaan live Fayhsa: Admin menyimpan model lama pensiun.
  x = await panggil('/api/admin-ai/pengaturan', { method: 'PUT', headers: Hadmin,
    body: JSON.stringify({ penyedia: 'google', google_api_key: KEY_UJI,
      google_model: 'gemini-2.5-flash', konfirmasi_google: true }) });
  cek('model pensiun tersimpan dinormalkan di respons Admin',
    x.r.ok && x.body.ai.penyedia === 'google'
    && x.body.ai.google.model === 'gemini-3.8-flash'
    && !x.teks.includes(KEY_UJI), x.teks.slice(0, 300));

  x = await panggil('/api/ai/sempurnakan', { method: 'POST', headers: Hpk,
    body: JSON.stringify({ teks: teksBiasa, permukaan: 'Uji' }) });
  cek('PK berhasil; yang dipanggil model pengganti, bukan pensiun',
    x.r.ok && /selama di Lapas/.test(x.body.hasil || '')
    && stubModel === 'gemini-3.8-flash' && stubKey === KEY_UJI, stubModel);

  const kasus = [
    ['uji-model-pensiun', 'google-model', /tidak tersedia untuk akun Google/],
    ['uji-key-ditolak', 'google-key', /menolak API key/],
    ['uji-izin', 'google-izin', /belum diizinkan memakai Gemini API/],
    ['uji-kuota', 'google-kuota', /Kuota Google API/],
    ['uji-permintaan', 'google-permintaan', /menolak permintaan/],
  ];
  for (const [penanda, kode, pola] of kasus) {
    x = await panggil('/api/ai/sempurnakan', { method: 'POST', headers: Hpk,
      body: JSON.stringify({ teks: penanda + ' ' + teksBiasa, permukaan: 'Uji' }) });
    cek('gagal ' + kode + ' dijawab jujur per kelas tanpa key',
      x.r.status === 502 && x.body.kode === kode
      && pola.test(x.body.error || '') && !x.teks.includes(KEY_UJI),
      x.teks.slice(0, 250));
  }

  x = await panggil('/api/admin-ai', { headers: Hadmin });
  const statusLog = (x.body.log || []).map(l => l.status);
  cek('ai_log mencatat kelas gagal GAGAL_GOOGLE_* tanpa isi/key',
    ['GAGAL_GOOGLE_MODEL', 'GAGAL_GOOGLE_KEY', 'GAGAL_GOOGLE_IZIN',
     'GAGAL_GOOGLE_KUOTA', 'GAGAL_GOOGLE_PERMINTAAN', 'BERHASIL']
      .every(s => statusLog.includes(s))
    && !x.teks.includes(KEY_UJI) && !x.teks.includes('kerja bakti'),
    JSON.stringify(statusLog));
  cek('key tidak bocor ke respons/log server mana pun',
    !semuaRespons.join('\n').includes(KEY_UJI)
    && !sv.keluaran().includes(KEY_UJI));
} finally { await sv.berhenti(); stub.close(); }

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
