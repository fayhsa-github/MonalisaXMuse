// Uji v3.18 — model utama Google gemini-helium, cadangan
// gemini-3.8-flash (Fayhsa 23 Des 2026 22:43 WIB "Helium dan
// flash 3.8" sesudah temuan resmi Google: carbon/neon hanya
// berbayar, tidak ada tingkat gratisnya; helium + 3.8-flash
// ada tingkat gratisnya; hydrogen kapasitas gratisnya
// terbukti penuh). Nama warisan tersimpan
// hydrogen/3.8-flash/2.5-flash/pro dinormalkan ke helium;
// carbon tersimpan = pilihan sadar Admin akun berbayar,
// dihormati. Helium sibuk -> cadangan 3.8-flash lalu
// 3.5-flash-lite, model dipakai tercatat ai_log + tampil ke
// PK; kelas lain tidak diganti model. Sandbox + server
// Google tiruan, TANPA key asli.
// Jalankan: node tools/test-v318.mjs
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
const KEY_UJI = 'AQ.uji-v318-samaran-bukan-key-asli-1234567890';

console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js', 'lib/ai-google-v312.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.18 satu sumber',
  app.includes("const APP_VERSION = 'v3.27';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.18 sesudah v3.17 + aturan hidup helium',
  arsip.indexOf('## Definisi v3.18') > arsip.indexOf('## Definisi v3.17')
  && agents.includes('Model Gemini bawaan gemini-helium')
  && agents.includes('model cadangan Google'));

console.log('== Helium utama + cadangan saat sibuk (statis) ==');
cek('model bawaan gemini-helium (v3.18), bukan carbon berbayar/2.5 pensiun',
  libG.includes("MODEL_BAWAAN_GOOGLE_V312 = 'gemini-helium'")
  && app.includes("placeholder=\"gemini-helium\"")
  && app.includes('gemini-4-carbon dan gemini-4-neon hanya untuk akun Google berbayar')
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

cek('Interactions store=false, thinking low, tanpa tools/temperature/giliran model',
  libG.includes("'/interactions'") && libG.includes('store: false')
  && libG.includes("thinking_level: 'low'")
  && !libG.includes('google_search') && !libG.includes('temperature:')
  && !libG.includes(':generateContent') && !libG.includes('contents:'));
cek('kelas sisa sibuk/jaringan/kosong + retry sekali',
  ['google-sibuk', 'google-jaringan', 'google-kosong']
    .every(k => libG.includes("'" + k + "'") && srv.includes("kode: '" + k + "'"))
  && srv.includes('GAGAL_GOOGLE_SIBUK') && srv.includes('GAGAL_GOOGLE_JARINGAN')
  && srv.includes('GAGAL_GOOGLE_KOSONG') && libG.includes('percobaan <= 2'));
cek('normalisasi hydrogen/3.8-flash/2.5 ke helium, carbon tidak dinormalkan, bentuk models/ diterima',
  !libG.includes("'gemini-4-carbon': MODEL_BAWAAN_GOOGLE_V312") &&
  libG.includes("'gemini-4-hydrogen': MODEL_BAWAAN_GOOGLE_V312")
  && libG.includes("'gemini-3.8-flash': MODEL_BAWAAN_GOOGLE_V312")
  && libG.includes("'gemini-2.5-pro': MODEL_BAWAAN_GOOGLE_V312")
  && libG.includes('replace(/^models\\//i'));

cek('cadangan 3.8-flash + 3.5-flash-lite (tanpa hydrogen) hanya kelas sibuk, model tercatat',
  libG.includes('MODEL_CADANGAN_GOOGLE_V316')
  && libG.includes("'gemini-3.5-flash-lite'")
  && libG.includes("e.kode !== 'google-sibuk'")
  && libG.includes('model_dipakai')
  && srv.includes('ADD COLUMN model')
  && app.includes('model cadangan'));
cek('pesan sibuk menyebut model cadangan juga sibuk',
  srv.includes('model cadangan Google juga sibuk'));

// ---------- server Google tiruan lokal ----------
let stubModel = null, stubKey = null, stubBadan = null, hitungSibukSekali = 0;
let urutanModelStub = [];
const stub = createServer((req, res) => {
  let badan = '';
  req.on('data', d => { badan += d; });
  req.on('end', () => {
    if (req.url !== '/interactions') { res.writeHead(404); res.end('{}'); return; }
    stubKey = req.headers['x-goog-api-key'] || null;
    const j = JSON.parse(badan || '{}');
    stubModel = j.model || null; stubBadan = j; urutanModelStub.push(stubModel);
    const isiUser = String(j.input || '');
    const balas = (status, obj) => {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(obj));
    };
    // Stub menyisipkan key di pesan error: tidak boleh bocor.
    if (isiUser.includes('uji-sibuk-sekali')) {
      hitungSibukSekali++;
      if (hitungSibukSekali === 1) return balas(503, { error: {
        code: 503, status: 'UNAVAILABLE', message: 'sibuk ' + KEY_UJI } });
      return balas(200, { steps: [{ type: 'thought', content: [{ text: 'pikir' }] },
        { type: 'model_output', content: [{ text:
        'Klien menyampaikan bahwa selama di Lapas ia mengikuti pembinaan agama serta kerja bakti dan menyatakan kesiapannya untuk melaksanakan wajib lapor setiap bulan.' }] }] });
    }
    // Helium sibuk terus,
    // cadangan 3.8-flash menjawab.
    if (isiUser.includes('uji-utama-sibuk') && j.model === 'gemini-helium')
      return balas(503, { error: { code: 503, status: 'UNAVAILABLE',
        message: 'high demand ' + KEY_UJI } });
    if (isiUser.includes('uji-sibuk-terus')) return balas(503, { error: {
      code: 503, status: 'UNAVAILABLE', message: 'sibuk ' + KEY_UJI } });
    if (isiUser.includes('uji-hasil-kosong')) return balas(200, { output_text: '' });
    if (isiUser.includes('uji-jaringan')) { req.socket.destroy(); return; }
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
    return balas(200, { output_text:
      'Klien menyampaikan bahwa selama di Lapas ia mengikuti pembinaan agama serta kerja bakti dan menyatakan kesiapannya untuk melaksanakan wajib lapor setiap bulan.' });
  });
});
await new Promise(r => stub.listen(0, '127.0.0.1', r));
const stubPort = stub.address().port;

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v318-'));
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
  const port = 36650 + Math.floor(Math.random() * 200);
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

console.log('== Sandbox v3.18: helium utama, sibuk -> cadangan menjawab ==');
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
  cek('bawaan penyedia lokal + model efektif gemini-helium (v3.18)',
    x.r.ok && x.body.ai.penyedia === 'lokal'
    && x.body.ai.google.model === 'gemini-helium', x.teks.slice(0, 300));

  // Keadaan live Fayhsa: model tersimpan gemini-4-hydrogen.
  x = await panggil('/api/admin-ai/pengaturan', { method: 'PUT', headers: Hadmin,
    body: JSON.stringify({ penyedia: 'google', google_api_key: KEY_UJI,
      google_model: 'gemini-4-hydrogen', konfirmasi_google: true }) });
  cek('model hydrogen tersimpan dinormalkan ke helium di respons Admin',
    x.r.ok && x.body.ai.penyedia === 'google'
    && x.body.ai.google.model === 'gemini-helium'
    && !x.teks.includes(KEY_UJI), x.teks.slice(0, 300));

  // Bentuk contoh AI Studio models/gemini-helium diterima.
  x = await panggil('/api/admin-ai/pengaturan', { method: 'PUT', headers: Hadmin,
    body: JSON.stringify({ penyedia: 'google',
      google_model: 'models/gemini-helium', konfirmasi_google: true }) });
  cek('bentuk models/gemini-helium diterima jadi helium polos',
    x.r.ok && x.body.ai.google.model === 'gemini-helium',
    x.teks.slice(0, 300));

  // Nama warisan lain ikut dinormalkan ke helium.
  for (const lama of ['gemini-3.8-flash', 'gemini-2.5-flash', 'gemini-2.5-pro']) {
    x = await panggil('/api/admin-ai/pengaturan', { method: 'PUT', headers: Hadmin,
      body: JSON.stringify({ penyedia: 'google',
        google_model: lama, konfirmasi_google: true }) });
    cek('nama warisan ' + lama + ' dinormalkan ke helium',
      x.r.ok && x.body.ai.google.model === 'gemini-helium',
      x.teks.slice(0, 300));
  }

  // Carbon pilihan sadar Admin (akun berbayar) dihormati,
  // lalu Admin mengembalikan ke helium untuk uji berikutnya.
  x = await panggil('/api/admin-ai/pengaturan', { method: 'PUT', headers: Hadmin,
    body: JSON.stringify({ penyedia: 'google',
      google_model: 'gemini-4-carbon', konfirmasi_google: true }) });
  cek('carbon pilihan sadar Admin dihormati apa adanya',
    x.r.ok && x.body.ai.google.model === 'gemini-4-carbon',
    x.teks.slice(0, 300));
  x = await panggil('/api/admin-ai/pengaturan', { method: 'PUT', headers: Hadmin,
    body: JSON.stringify({ penyedia: 'google',
      google_model: 'gemini-helium', konfirmasi_google: true }) });
  cek('Admin mengembalikan model ke helium',
    x.r.ok && x.body.ai.google.model === 'gemini-helium',
    x.teks.slice(0, 300));

  x = await panggil('/api/ai/sempurnakan', { method: 'POST', headers: Hpk,
    body: JSON.stringify({ teks: teksBiasa, permukaan: 'Uji' }) });
  cek('PK berhasil; yang dipanggil helium lewat Interactions store=false',
    x.r.ok && /selama di Lapas/.test(x.body.hasil || '')
    && stubModel === 'gemini-helium' && stubKey === KEY_UJI
    && stubBadan.store === false && !('tools' in stubBadan)
    && stubBadan.generation_config.thinking_level === 'low'
    && !('temperature' in stubBadan.generation_config)
    && typeof stubBadan.system_instruction === 'string'
    && stubBadan.input.includes('Contoh catatan:')
    && stubBadan.input.includes('kerja bakti'), JSON.stringify(stubBadan).slice(0, 300));

  cek('berhasil utama: model_dipakai helium, bukan cadangan',
    x.body.model_dipakai === 'gemini-helium' && x.body.cadangan === false,
    x.teks.slice(0, 250));

  urutanModelStub = [];
  x = await panggil('/api/ai/sempurnakan', { method: 'POST', headers: Hpk,
    body: JSON.stringify({ teks: 'uji-utama-sibuk ' + teksBiasa, permukaan: 'Uji' }) });
  cek('utama sibuk terus -> cadangan 3.8-flash menjawab, jujur cadangan',
    x.r.ok && /selama di Lapas/.test(x.body.hasil || '')
    && x.body.cadangan === true
    && x.body.model_dipakai === 'gemini-3.8-flash'
    && urutanModelStub.join(',') === 'gemini-helium,gemini-helium,gemini-3.8-flash'
    && !x.teks.includes(KEY_UJI),
    urutanModelStub.join(',') + ' ' + x.teks.slice(0, 250));

  x = await panggil('/api/ai/sempurnakan', { method: 'POST', headers: Hpk,
    body: JSON.stringify({ teks: 'uji-sibuk-sekali ' + teksBiasa, permukaan: 'Uji' }) });
  cek('503 sekali dicoba ulang lalu berhasil dari langkah model_output',
    x.r.ok && /selama di Lapas/.test(x.body.hasil || '')
    && hitungSibukSekali === 2, x.teks.slice(0, 250));

  const kasus = [
    ['uji-model-pensiun', 'google-model', /tidak tersedia untuk akun Google/],
    ['uji-key-ditolak', 'google-key', /menolak API key/],
    ['uji-izin', 'google-izin', /belum diizinkan memakai Gemini API/],
    ['uji-kuota', 'google-kuota', /Kuota Google API/],
    ['uji-permintaan', 'google-permintaan', /menolak permintaan/],
    ['uji-sibuk-terus', 'google-sibuk', /sedang sibuk/],
    ['uji-hasil-kosong', 'google-kosong', /tanpa hasil kalimat/],
    ['uji-jaringan', 'google-jaringan', /tidak bisa menjangkau/],
  ];
  for (const [penanda, kode, pola] of kasus) {
    urutanModelStub = [];
    x = await panggil('/api/ai/sempurnakan', { method: 'POST', headers: Hpk,
      body: JSON.stringify({ teks: penanda + ' ' + teksBiasa, permukaan: 'Uji' }) });
    cek('gagal ' + kode + ' dijawab jujur per kelas tanpa key',
      x.r.status === 502 && x.body.kode === kode
      && pola.test(x.body.error || '') && !x.teks.includes(KEY_UJI),
      x.teks.slice(0, 250));
    if (kode === 'google-kuota') cek('kuota TIDAK diganti model cadangan',
      urutanModelStub.join(',') === 'gemini-helium',
      urutanModelStub.join(','));
    if (kode === 'google-sibuk') cek('semua sibuk: utama + dua cadangan dicoba',
      urutanModelStub.join(',') === 'gemini-helium,gemini-helium,gemini-3.8-flash,gemini-3.8-flash,gemini-3.5-flash-lite,gemini-3.5-flash-lite'
      && /model cadangan Google juga sibuk/.test(x.body.error || ''),
      urutanModelStub.join(','));
  }

  x = await panggil('/api/admin-ai', { headers: Hadmin });
  const statusLog = (x.body.log || []).map(l => l.status);
  cek('ai_log mencatat kelas gagal GAGAL_GOOGLE_* tanpa isi/key',
    ['GAGAL_GOOGLE_MODEL', 'GAGAL_GOOGLE_KEY', 'GAGAL_GOOGLE_IZIN',
     'GAGAL_GOOGLE_KUOTA', 'GAGAL_GOOGLE_PERMINTAAN', 'GAGAL_GOOGLE_SIBUK',
     'GAGAL_GOOGLE_KOSONG', 'GAGAL_GOOGLE_JARINGAN', 'BERHASIL']
      .every(s => statusLog.includes(s))
    && !x.teks.includes(KEY_UJI) && !x.teks.includes('kerja bakti'),
    JSON.stringify(statusLog));
  cek('ai_log mencatat model yang dipakai (utama + cadangan)',
    (x.body.log || []).some(l => l.status === 'BERHASIL' && l.model === 'gemini-3.8-flash')
    && (x.body.log || []).some(l => l.status === 'BERHASIL' && l.model === 'gemini-helium'),
    JSON.stringify((x.body.log || []).map(l => l.status + '/' + l.model)));
  cek('key tidak bocor ke respons/log server mana pun',
    !semuaRespons.join('\n').includes(KEY_UJI)
    && !sv.keluaran().includes(KEY_UJI));
} finally { await sv.berhenti(); stub.close(); }

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
