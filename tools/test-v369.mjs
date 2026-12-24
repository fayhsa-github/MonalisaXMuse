// Uji v3.69 — penenang Mona dari AI lokal (Fayhsa 25 Des
// 2026 01:40 WIB "penenangnya dari ai lokal ya bukan
// jawaban kaku"). Sandbox + stub AI lokal, tanpa Playwright.
// Jalankan: node tools/test-v369.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createRequire } from 'node:module';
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
for (const p of ['public/app.js', 'server.js',
  'lib/penenang-mona-v369.js', 'lib/ai-lokal-v310.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' });
    cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.69 satu sumber',
  app.includes("const APP_VERSION = 'v3.69';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.69 sesudah v3.68 + aturan hidup',
  arsip.indexOf('## Definisi v3.69') > arsip.indexOf('## Definisi v3.68')
  && agents.includes('Penenang Mona dari AI lokal (v3.69'));
cek('web meminta penenang sebelum jawaban utama',
  app.indexOf("/api/chatbot-mona/penenang'")
    < app.indexOf("const d = await api('/api/chatbot-mona'"));
cek('rute penenang web + mobile satu handler',
  srv.includes("app.post('/api/chatbot-mona/penenang', requireAuth, prosesPenenangMonaV369)")
  && srv.includes("app.post('/api/mobile/v1/mona/penenang', requireMobilePkV363"));

console.log('== Unit lib penenang ==');
{
  const require = createRequire(import.meta.url);
  const lib = require(path.join(akar, 'lib/penenang-mona-v369.js'));
  cek('penenang sah diterima',
    lib.periksaPenenangV369(
      'Siap, Bapak, lagi aku lihatkan klien berjalannya buat kamu, ditunggu bentar ya.',
      'Bapak') !== null);
  cek('angka karangan ditolak',
    lib.periksaPenenangV369('Ada 12 klien ya, ditunggu bentar.', 'Bapak') === null);
  cek('janji hasil ditolak',
    lib.periksaPenenangV369('Tenang, pasti ketemu kok datanya buat kamu.', 'Bapak') === null);
  cek('nama karangan ditolak',
    lib.periksaPenenangV369('Lagi aku cek data Zulkifli buat kamu ya.', 'Bapak') === null);
  cek('kepanjangan ditolak',
    lib.periksaPenenangV369('Sebentar ya ' + 'banget '.repeat(40), 'Bapak') === null);
  const c1 = lib.cadanganPenenangV369('Ibu', 0);
  const c2 = lib.cadanganPenenangV369('Ibu', 1);
  cek('cadangan bervariasi + sapaan',
    c1 !== c2 && c1.includes('Ibu') && !c1.includes('{sapaan}'));
  const pesan = lib.bangunPesanPenenangV369({
    sapaan: 'Bapak', pesan: 'litmas yang lagi jalan apa saja?',
    topikTerakhir: 'siapa yang wajib lapor minggu ini?' });
  const semua = pesan.map(p => p.content).join('\n');
  cek('prompt terkunci: nyambung topik, larang data/janji',
    semua.includes('wajib lapor minggu ini')
    && semua.includes('Dilarang menyebut angka')
    && semua.includes('Dilarang menjanjikan hasil'));
}

// Stub AI lokal: penenang bervariasi menurut seed, penanda
// karangan mengembalikan angka + janji (harus ditolak).
let panggilanPenenang = [];
const stubLokal = createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end('{"status":"ok"}'); return;
  }
  let badan = '';
  req.on('data', d => { badan += d; });
  req.on('end', () => {
    let isi = {};
    try { isi = JSON.parse(badan); } catch (e) { /* abaikan */ }
    const semua = (isi.messages || []).map(m => m.content).join('\n');
    let hasil = 'Baik, terima kasih sudah bertanya ya.';
    if (semua.includes('kalimat penenang')) {
      panggilanPenenang.push({ suhu: isi.temperature,
        maks: isi.max_tokens, seed: isi.seed });
      if (semua.includes('uji-karang369')) {
        hasil = 'Ada 12 klien berjalan, pasti ketemu ya, ditunggu bentar.';
      } else if ((isi.messages[isi.messages.length - 1].content || '')
          .includes('litmas yang lagi jalan')) {
        hasil = 'Bentar ya, aku cekkan dulu Litmas yang lagi berjalan, kamu santai dulu aja.';
      } else {
        const variasi = [
          'Siap, lagi aku lihatkan klien berjalannya buat kamu, ditunggu bentar ya.',
          'Oke, aku kumpulkan dulu daftar klien berjalannya, santai sebentar ya.',
          'Bentar ya, lagi aku periksa klien yang berjalan buat kamu.',
        ];
        hasil = variasi[Math.abs(Number(isi.seed) || 0) % variasi.length];
      }
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ choices: [{ message: { content: hasil } }] }));
  });
});
await new Promise(r => stubLokal.listen(0, '127.0.0.1', r));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v369-'));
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
  const port = 39369 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v369-rahasia-sandbox',
    MONALISA_AI_URL: 'http://127.0.0.1:' + stubLokal.address().port };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_AI_EXE; delete env.MONALISA_AI_MODEL;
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
    try { const r = await fetch(base + '/login'); if (r.ok) break; }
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
async function panggil(base, jalur, { metode = 'GET', token, body, cookie } = {}) {
  const t = Date.now();
  const r = await fetch(base + jalur, { method: metode,
    headers: { 'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...(cookie ? { Cookie: cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, ms: Date.now() - t,
    cookie: (r.headers.getSetCookie ? r.headers.getSetCookie() : [])
      .map(c => c.split(';')[0]).join('; '),
    body: await r.json().catch(() => ({})) };
}

console.log('== Sandbox: penenang web + mobile ==');
const dir = buatSandbox();
let sv = await jalankanServer(dir);
try {
  let x = await panggil(sv.base, '/api/chatbot-mona/penenang',
    { metode: 'POST', body: { pesan: 'siapa saja klien yang lagi berjalan' } });
  cek('tanpa login ditolak', x.status === 401, x.status);
  x = await panggil(sv.base, '/api/login', { metode: 'POST',
    body: { username: 'pk_contoh', password: 'pk123' } });
  if (x.body.user && x.body.user.must_change_password) {
    await panggil(sv.base, '/api/change-password', { metode: 'POST',
      cookie: x.cookie, body: { lama: 'pk123', baru: 'pk123X1' } });
    x = await panggil(sv.base, '/api/login', { metode: 'POST',
      body: { username: 'pk_contoh', password: 'pk123X1' } });
  }
  const cookie = x.cookie;
  cek('login web PK', !!cookie, x.status);
  // Model stub dipanaskan di latar; tunggu sampai penenang
  // benar-benar dari AI lokal (bukan cadangan sibuk).
  let penenang = null;
  for (let i = 0; i < 40 && !penenang; i++) {
    x = await panggil(sv.base, '/api/chatbot-mona/penenang',
      { metode: 'POST', cookie,
        body: { pesan: 'siapa saja klien yang lagi berjalan',
          riwayat: [{ dari: 'saya', teks: 'siapa yang wajib lapor minggu ini?' }] } });
    if (x.body.sumber === 'ai-lokal') penenang = x.body;
    else await tidur(500);
  }
  cek('penenang web dari AI lokal nyambung topik, tanpa angka',
    !!penenang && /klien berjalan/i.test(penenang.penenang)
    && !/\d/.test(penenang.penenang), JSON.stringify(x.body));
  cek('panggilan model penenang: suhu bervariasi + token sedikit',
    panggilanPenenang.length > 0
    && panggilanPenenang.every(p => p.suhu > 0.5 && p.maks <= 64),
    JSON.stringify(panggilanPenenang.slice(-2)));
  x = await panggil(sv.base, '/api/chatbot-mona/penenang',
    { metode: 'POST', cookie,
      body: { pesan: 'siapa yang wajib lapor minggu ini?' } });
  cek('lingkup server-seketika dilewati, tidak ditahan penenang',
    x.body.penenang === null && x.body.lewati === true, JSON.stringify(x.body));
  x = await panggil(sv.base, '/api/chatbot-mona/penenang',
    { metode: 'POST', cookie,
      body: { pesan: 'klien berjalan uji-karang369 siapa saja' } });
  cek('penenang karangan ditolak pemeriksa, cadangan tampil',
    x.body.sumber === 'cadangan' && !!x.body.penenang
    && !/\d/.test(x.body.penenang), JSON.stringify(x.body));

  x = await panggil(sv.base, '/api/mobile/v1/login', { metode: 'POST',
    body: { username: 'pk_contoh', password: 'pk123X1',
      perangkat_nama: 'HP Uji', platform: 'android' } });
  const token = x.body.akses_token;
  cek('login mobile PK', !!token, x.status);
  x = await panggil(sv.base, '/api/mobile/v1/mona/penenang',
    { metode: 'POST', token,
      body: { pertanyaan: 'litmas yang lagi jalan ada apa saja?',
        riwayat: [{ peran: 'pengguna', teks: 'siapa yang wajib lapor minggu ini?' }] } });
  cek('penenang mobile dari AI lokal nyambung Litmas',
    x.body.sumber === 'ai-lokal' && /Litmas/.test(x.body.penenang || ''),
    JSON.stringify(x.body));
} finally {
  await sv.berhenti();
  stubLokal.close();
}
{
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'),
    { readOnly: true });
  const baris = db.prepare(`SELECT status, COUNT(*) n FROM ai_log
    WHERE permukaan='chatbot-mona-penenang' GROUP BY status`).all();
  cek('ai_log penenang tercatat tanpa isi',
    baris.some(r => r.status === 'BERHASIL' && r.n >= 2)
    && baris.some(r => r.status === 'CADANGAN_DITOLAK'),
    JSON.stringify(baris));
  db.close();
}
console.log(`\nHasil v3.69: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
