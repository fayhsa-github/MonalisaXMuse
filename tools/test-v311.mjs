// Uji v3.11 — perbaikan timeout "Sempurnakan dengan AI"
// (laporan Fayhsa 23 Des 2026 18:37 WIB: "Koneksi ke server
// terlalu lama — coba lagi."). Akar: batas bawaan api() 30
// detik membatalkan proses AI ±50 detik (pertama ±2,5 menit).
// Perbaikan: batas browser 6 menit di atas batas server
// 5 menit; pembatalan pemanggil menjalar ke antrean/model
// supaya permintaan berikutnya tidak tertahan sisa batal.
// Sandbox database kosong + server AI tiruan lambat, tanpa
// Playwright. Jalankan: node tools/test-v311.mjs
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
const lib = readFileSync('lib/ai-lokal-v310.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js', 'lib/ai-lokal-v310.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.11 satu sumber',
  app.includes("const APP_VERSION = 'v3.31';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.11 sesudah v3.10 + aturan hidup',
  arsip.indexOf('## Definisi v3.11') > arsip.indexOf('## Definisi v3.10')
  && agents.includes('batas browser 6 menit'));

console.log('== Batas waktu browser di atas batas server ==');
const mAi = app.match(/api\('\/api\/ai\/sempurnakan', \{([\s\S]*?)\}\);/);
const mTimeout = mAi && mAi[1].match(/timeoutMs:\s*(\d+)/);
const batasBrowser = mTimeout ? Number(mTimeout[1]) : 0;
const mServer = srv.match(/sempurnakanAiV310\(teks,\s*\n?\s*\{ batasMs: (\d+)/);
const batasServer = mServer ? Number(mServer[1]) : 0;
cek('panggilan sempurnakan memakai timeoutMs khusus (bukan bawaan 30 dtk)',
  batasBrowser > 30000, batasBrowser);
cek('batas browser di atas batas proses server 5 menit',
  batasServer === 300000 && batasBrowser > batasServer,
  batasBrowser + ' vs ' + batasServer);
cek('indikator progres jujur + tulisan asli utuh tetap',
  app.includes("let perkiraan = '±50 detik'") && app.includes('Menyempurnakan, ${perkiraan}')
  && app.includes('Tulisan asli Anda tidak berubah'));
cek('proses lama lain (OCR/background) fetch langsung tanpa batas 30 dtk',
  app.includes("fetch('/api/registrasi/baca-dokumen-usulan'")
  && app.includes("'/api/asesmen-manual/foto/pratinjau-background'"));

console.log('== Pembatalan menjalar ke antrean/model ==');
cek('server membatalkan saat browser putus (res close)',
  srv.includes("res.on('close'") && srv.includes('pengendaliBatal.abort()')
  && srv.includes("e.kode === 'dibatalkan'"));
cek('lib: batal saat antre dilewati + panggilan model ikut batal',
  lib.includes("e.kode = 'dibatalkan'")
  && lib.includes('AbortSignal.any(sinyal)')
  && lib.includes('batal saat masih antre'));

// ---------- server AI tiruan lambat ----------
let stubLihatBatal = 0;
const stub = createServer((req, res) => {
  let badan = '';
  req.on('data', d => { badan += d; });
  req.on('end', () => {
    if (req.url === '/health') { res.writeHead(200); res.end('ok'); return; }
    if (req.url === '/v1/chat/completions') {
      const j = JSON.parse(badan || '{}');
      const isiUser = (j.messages || []).map(m => m.content).join(' ');
      const jawab = () => {
        if (res.destroyed || res.writableEnded) return;
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ choices: [{ message: { content:
          'Klien menyampaikan bahwa selama di Lapas ia mengikuti pembinaan dan menyatakan kesiapannya untuk melaksanakan wajib lapor setiap bulan.' } }] }));
      };
      if (isiUser.includes('uji-lambat')) {
        const t = setTimeout(jawab, 6000);
        req.on('close', () => { if (!res.writableEnded) { stubLihatBatal++; clearTimeout(t); } });
        return;
      }
      jawab();
      return;
    }
    res.writeHead(404); res.end();
  });
});
await new Promise(r => stub.listen(0, '127.0.0.1', r));
const stubPort = stub.address().port;

// ---------- sandbox Monalisa ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v311-'));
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
  const port = 36250 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v311-rahasia-sandbox',
    MONALISA_AI_URL: 'http://127.0.0.1:' + stubPort };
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

console.log('== Sandbox v3.11: batal di tengah, antrean sehat ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const pk = await login(sv.base, 'pk_contoh', 'pk123');
  cek('login PK sandbox', pk.ok);
  const Hpk = { Cookie: pk.cookie, 'Content-Type': 'application/json' };
  const teksBiasa = 'klien bilang selama di lapas ikut pembinaan, siap wajib lapor tiap bulan';

  // Panaskan dulu (permintaan biasa pertama) supaya uji batal
  // murni di tahap generasi, bukan pemanasan.
  const rPanas = await fetch(sv.base + '/api/ai/sempurnakan', { method: 'POST', headers: Hpk,
    body: JSON.stringify({ teks: teksBiasa, permukaan: 'Uji' }) });
  cek('permintaan biasa berhasil (model hangat)', rPanas.ok, rPanas.status);

  // Permintaan lambat dibatalkan browser di tengah jalan.
  const pengendali = new AbortController();
  const janjiLambat = fetch(sv.base + '/api/ai/sempurnakan', { method: 'POST', headers: Hpk,
    body: JSON.stringify({ teks: 'uji-lambat ' + teksBiasa, permukaan: 'Uji' }),
    signal: pengendali.signal }).then(() => 'selesai', () => 'batal');
  await tidur(700);
  pengendali.abort();
  cek('browser membatalkan permintaan lambat', (await janjiLambat) === 'batal');

  // Permintaan berikutnya tidak tertahan sisa yang batal
  // (stub lambat 6 detik; yang sehat selesai jauh di bawah itu).
  const mulai = Date.now();
  const rBerikut = await fetch(sv.base + '/api/ai/sempurnakan', { method: 'POST', headers: Hpk,
    body: JSON.stringify({ teks: teksBiasa, permukaan: 'Uji' }) });
  const bBerikut = await rBerikut.json().catch(() => ({}));
  const durasiBerikut = Date.now() - mulai;
  cek('permintaan berikutnya langsung jalan sesudah batal',
    rBerikut.ok && /selama di Lapas/.test(bBerikut.hasil || '') && durasiBerikut < 4000,
    rBerikut.status + ' ' + durasiBerikut + 'ms');
  cek('panggilan model yang batal ikut terputus di server AI',
    stubLihatBatal >= 1, stubLihatBatal);

  const rStatus = await fetch(sv.base + '/api/ai/status', { headers: Hpk });
  const bStatus = await rStatus.json().catch(() => ({}));
  cek('antrean kembali kosong + model siap',
    rStatus.ok && bStatus.antrean === 0 && bStatus.keadaan === 'siap',
    JSON.stringify(bStatus));
} finally { await sv.berhenti(); stub.close(); }

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
