// Uji v3.12 — pilihan penyedia AI di Admin TU: AI Lokal
// (bawaan) atau Google API Gemini AI Studio untuk
// Sempurnakan Kalimat PK (Fayhsa 23 Des 2026 19:05 WIB).
// Google hanya aktif dengan API key Admin TU + konfirmasi
// peringatan; key tersamar tidak bocor ke respons/audit/log.
// Sandbox database kosong + server Google tiruan lokal
// (127.0.0.1), TANPA API key asli, tanpa Playwright.
// Jalankan: node tools/test-v312.mjs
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
const KEY_UJI = 'AIzaSyUJI-SAMARAN-0123456789abcd';

console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js', 'lib/ai-google-v312.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.12 satu sumber',
  app.includes("const APP_VERSION = 'v3.13';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.12 sesudah v3.11 + aturan hidup pilihan penyedia',
  arsip.indexOf('## Definisi v3.12') > arsip.indexOf('## Definisi v3.11')
  && agents.includes('Pilihan\n  penyedia (v3.12') && agents.includes('AI Lokal\n  BAWAAN'));

console.log('== Pilihan penyedia + peringatan + key tersamar (statis) ==');
cek('kartu Admin: radio AI Lokal bawaan + Google API',
  app.includes('name="afAiPenyedia" value="lokal"')
  && app.includes('name="afAiPenyedia" value="google"')
  && app.includes('AI Lokal (bawaan'));
cek('peringatan jujur + konfirmasi tampil sebelum Google aktif',
  app.includes('Peringatan sebelum memakai Google API')
  && app.includes('tidak untuk data klien asli')
  && app.includes('afAiKonfirmasiGoogle')
  && srv.includes("kode: 'konfirmasi-google'"));
cek('server: bawaan lokal, Google tanpa key ditolak, key tersamar',
  srv.includes("pengaturanNilai('ai_penyedia') === 'google' ? 'google' : 'lokal'")
  && srv.includes("kode: 'google-tanpa-key'")
  && srv.includes('samarkanApiKeyGoogleV312'));
cek('prompt terkunci sama + pemeriksa sama untuk Google',
  libG.includes("require('./ai-lokal-v310')")
  && libG.includes('bangunPesanAiV310') && libG.includes('periksaHasilAiV310'));
cek('key lewat header, bukan URL; alamat luar selain Google resmi ditolak',
  libG.includes("'x-goog-api-key': apiKey")
  && libG.includes('generativelanguage.googleapis.com')
  && !libG.includes('key='));
cek('model bawaan Flash + progres menyesuaikan penyedia',
  libG.includes("MODEL_BAWAAN_GOOGLE_V312 = 'gemini-2.5-flash'")
  && app.includes("perkiraan = 'beberapa detik'")
  && app.includes("let perkiraan = '±50 detik'"));
cek('ai_log mencatat penyedia + audit tanpa API key',
  srv.includes('penyedia TEXT') && srv.includes('a.penyedia')
  && srv.includes('nilai/API key tidak dicatat'));

// ---------- server Google tiruan lokal ----------
let stubKeyDiterima = null, stubModel = null, stubSistem = '';
const stub = createServer((req, res) => {
  let badan = '';
  req.on('data', d => { badan += d; });
  req.on('end', () => {
    const m = req.url.match(/^\/models\/([^:]+):generateContent$/);
    if (!m) { res.writeHead(404); res.end('{}'); return; }
    stubModel = decodeURIComponent(m[1]);
    stubKeyDiterima = req.headers['x-goog-api-key'] || null;
    const j = JSON.parse(badan || '{}');
    stubSistem = ((j.systemInstruction || {}).parts || []).map(p => p.text).join(' ');
    const isiUser = (j.contents || []).flatMap(c => (c.parts || []).map(p => p.text)).join(' ');
    if (isiUser.includes('uji-kuota')) {
      res.writeHead(429, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: { message: 'quota ' + KEY_UJI } })); return;
    }
    if (isiUser.includes('uji-key-salah')) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: { message: 'API key not valid ' + KEY_UJI } })); return;
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ candidates: [{ content: { role: 'model', parts: [{ text:
      'Klien menyampaikan bahwa selama di Lapas ia mengikuti pembinaan agama serta kerja bakti dan menyatakan kesiapannya untuk melaksanakan wajib lapor setiap bulan.' }] } }] }));
  });
});
await new Promise(r => stub.listen(0, '127.0.0.1', r));
const stubPort = stub.address().port;

// ---------- sandbox Monalisa ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v312-'));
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

console.log('== Sandbox v3.12: pilihan penyedia + Google tiruan ==');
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
  const kepala = await login(sv.base, 'kepala', 'kepala123');
  cek('login Admin TU + PK + Kepala sandbox', admin.ok && pk.ok && kepala.ok);
  const Hadmin = { Cookie: admin.cookie, 'Content-Type': 'application/json' };
  const Hpk = { Cookie: pk.cookie, 'Content-Type': 'application/json' };
  const Hkepala = { Cookie: kepala.cookie, 'Content-Type': 'application/json' };
  const teksBiasa = 'klien bilang selama di lapas ikut pembinaan agama dan kerja bakti, siap wajib lapor tiap bulan';

  // Bawaan tetap AI Lokal, Google key belum terisi.
  let x = await panggil('/api/admin-ai', { headers: Hadmin });
  cek('bawaan penyedia AI Lokal + Google key belum terisi',
    x.r.ok && x.body.ai.penyedia === 'lokal'
    && x.body.ai.google.api_key.terpasang === false
    && x.body.ai.google.model === 'gemini-2.5-flash', x.teks.slice(0, 300));
  x = await panggil('/api/ai/status', { headers: Hpk });
  cek('status PK menyebut penyedia lokal', x.r.ok && x.body.penyedia === 'lokal');

  // Google tanpa key ditolak jujur (walau dikonfirmasi).
  x = await panggil('/api/admin-ai/pengaturan', { method: 'PUT', headers: Hadmin,
    body: JSON.stringify({ penyedia: 'google', konfirmasi_google: true }) });
  cek('Google tanpa API key ditolak', x.r.status === 400 && x.body.kode === 'google-tanpa-key', x.teks.slice(0, 200));

  // Key diisi tapi beralih tanpa konfirmasi peringatan ditolak,
  // dan tidak ada yang tersimpan (penyedia tetap lokal).
  x = await panggil('/api/admin-ai/pengaturan', { method: 'PUT', headers: Hadmin,
    body: JSON.stringify({ penyedia: 'google', google_api_key: KEY_UJI }) });
  cek('beralih ke Google tanpa konfirmasi peringatan ditolak',
    x.r.status === 400 && x.body.kode === 'konfirmasi-google', x.teks.slice(0, 200));
  x = await panggil('/api/admin-ai', { headers: Hadmin });
  cek('penolakan tidak menyimpan apa pun (tetap lokal, key kosong)',
    x.body.ai.penyedia === 'lokal' && x.body.ai.google.api_key.terpasang === false);

  // PK tidak bisa mengatur; Kepala tidak bisa memakai.
  x = await panggil('/api/admin-ai/pengaturan', { method: 'PUT', headers: Hpk,
    body: JSON.stringify({ penyedia: 'google', google_api_key: KEY_UJI, konfirmasi_google: true }) });
  cek('PK ditolak mengatur penyedia (403)', x.r.status === 403, x.r.status);

  // Aktifkan Google dengan key + konfirmasi.
  x = await panggil('/api/admin-ai/pengaturan', { method: 'PUT', headers: Hadmin,
    body: JSON.stringify({ penyedia: 'google', google_api_key: KEY_UJI, konfirmasi_google: true }) });
  cek('Google aktif sesudah key + konfirmasi',
    x.r.ok && x.body.ai.penyedia === 'google' && x.body.ai.aktif === true
    && x.body.ai.google.api_key.terpasang === true, x.teks.slice(0, 300));
  cek('key tampil tersamar saja di respons Admin',
    !!x.body.ai.google.api_key.tersamar
    && x.body.ai.google.api_key.tersamar.includes('••••')
    && !x.teks.includes(KEY_UJI), x.body.ai.google.api_key.tersamar);

  // PK menyempurnakan lewat Google tiruan.
  x = await panggil('/api/ai/sempurnakan', { method: 'POST', headers: Hpk,
    body: JSON.stringify({ teks: teksBiasa, permukaan: 'Uji' }) });
  cek('PK berhasil lewat Google tiruan + penyedia tercatat di respons',
    x.r.ok && /selama di Lapas/.test(x.body.hasil || '') && x.body.penyedia === 'google'
    && Array.isArray(x.body.tanda), x.teks.slice(0, 300));
  cek('key sampai ke Google tiruan lewat header + model bawaan Flash',
    stubKeyDiterima === KEY_UJI && stubModel === 'gemini-2.5-flash',
    stubModel);
  cek('prompt sistem terkunci yang sama terkirim ke Google',
    /penyunting bahasa Pembimbing Kemasyarakatan/.test(stubSistem)
    && /tidak boleh saling ditukar/.test(stubSistem));
  x = await panggil('/api/ai/sempurnakan', { method: 'POST', headers: Hkepala,
    body: JSON.stringify({ teks: teksBiasa, permukaan: 'Uji' }) });
  cek('Kepala tetap ditolak memakai (khusus PK)', x.r.status === 403, x.r.status);

  // Gagal kuota + key salah dijawab jujur tanpa membocorkan key
  // (stub sengaja menyisipkan key di pesan errornya).
  x = await panggil('/api/ai/sempurnakan', { method: 'POST', headers: Hpk,
    body: JSON.stringify({ teks: 'uji-kuota ' + teksBiasa, permukaan: 'Uji' }) });
  cek('kuota habis dijawab jujur tanpa key',
    x.r.status === 502 && x.body.kode === 'google-kuota' && !x.teks.includes(KEY_UJI), x.teks.slice(0, 200));
  x = await panggil('/api/ai/sempurnakan', { method: 'POST', headers: Hpk,
    body: JSON.stringify({ teks: 'uji-key-salah ' + teksBiasa, permukaan: 'Uji' }) });
  cek('key/model ditolak dijawab jujur tanpa key',
    x.r.status === 502 && x.body.kode === 'google-key' && !x.teks.includes(KEY_UJI), x.teks.slice(0, 200));

  // Catatan pemakaian mencatat penyedia tanpa isi teks.
  x = await panggil('/api/admin-ai', { headers: Hadmin });
  const logGoogle = (x.body.log || []).filter(l => l.penyedia === 'google');
  cek('ai_log mencatat penyedia google tanpa isi teks/key',
    logGoogle.length >= 3 && !x.teks.includes(KEY_UJI)
    && !x.teks.includes('kerja bakti'), JSON.stringify(x.body.log).slice(0, 300));

  // Kembali ke lokal tidak butuh konfirmasi; key tetap tersimpan.
  x = await panggil('/api/admin-ai/pengaturan', { method: 'PUT', headers: Hadmin,
    body: JSON.stringify({ penyedia: 'lokal' }) });
  cek('kembali ke AI Lokal tanpa konfirmasi, key tetap tersimpan tersamar',
    x.r.ok && x.body.ai.penyedia === 'lokal'
    && x.body.ai.google.api_key.terpasang === true && !x.teks.includes(KEY_UJI));

  // Hapus key saat Google aktif -> kembali lokal otomatis.
  await panggil('/api/admin-ai/pengaturan', { method: 'PUT', headers: Hadmin,
    body: JSON.stringify({ penyedia: 'google', konfirmasi_google: true }) });
  x = await panggil('/api/admin-ai/google-api-key', { method: 'DELETE', headers: Hadmin });
  cek('hapus key saat Google aktif kembali ke AI Lokal',
    x.r.ok && x.body.terhapus === true && x.body.kembali_lokal === true
    && x.body.ai.penyedia === 'lokal'
    && x.body.ai.google.api_key.terpasang === false, x.teks.slice(0, 300));

  cek('key tidak bocor ke respons mana pun selama uji',
    !semuaRespons.join('\n').includes(KEY_UJI));
  cek('key tidak bocor ke keluaran/log server',
    !sv.keluaran().includes(KEY_UJI));
} finally { await sv.berhenti(); stub.close(); }

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
