// Uji v2.96 — hapus background foto klien diperbaiki di
// Windows (Fayhsa 22 Des 2026 21:21 WIB: "Background gagal
// dihilangkan. Foto asli tetap bisa disimpan."). Penyebab
// terbukti reproduksi di PC: wasmPaths path Windows mentah
// ditafsir loader ESM sebagai URL berprotokol 'd:'
// (ERR_UNSUPPORTED_ESM_URL_SCHEME) saat InferenceSession
// .create. Perbaikan: wasmPaths URL file://, model dibaca
// Buffer, log stack penuh. Alur banding v2.93 tetap.
// Data samaran, sandbox database kosong terpisah.
// Jalankan: node tools/test-v296.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync, writeFileSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir, homedir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 400)}`); }
}
function nodeCheck(p) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); return true; }
  catch { return false; }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const lib = readFileSync('lib/hapus-background-v293.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

console.log('== Sintaks + versi + definisi ==');
cek('node --check app/server/lib',
  nodeCheck('public/app.js') && nodeCheck('server.js')
  && nodeCheck('lib/hapus-background-v293.js'));
cek('APP_VERSION v2.96', app.includes("const APP_VERSION = 'v2.96';"));
cek('definisi v2.96 sesudah v2.95 + aturan hidup',
  arsip.indexOf('## Definisi v2.96') > arsip.indexOf('## Definisi v2.95')
  && agents.includes('Hapus background foto diperbaiki di Windows (v2.96'));

console.log('== Perbaikan Windows: wasmPaths file:// + model Buffer ==');
cek('wasmPaths bentuk URL file://, bukan path mentah',
  lib.includes("require('url')")
  && lib.includes('ort.env.wasm.wasmPaths = pathToFileURL(dist + path.sep).href;')
  && !lib.includes('ort.env.wasm.wasmPaths = dist + path.sep;'));
cek('model dibaca Buffer, bukan path string ke InferenceSession',
  lib.includes('InferenceSession.create(fs.readFileSync(pathModelV293())')
  && !lib.includes('InferenceSession.create(pathModelV293()'));
cek('kegagalan dicatat stack penuh di log',
  lib.includes("console.warn('v2.93: hapus background gagal:', (e && e.stack) || e);"));
cek('penyebab Windows dicatat di lib + arsip',
  lib.includes('ERR_UNSUPPORTED_ESM_URL_SCHEME')
  && arsip.includes("Received protocol 'd:'"));
cek('lokal penuh tetap: tanpa jaringan keluar, model folder model/',
  !/https?:\/\/(?!www\.w3\.org)/.test(lib)
  && !lib.includes('fetch(')
  && lib.includes("path.join(__dirname, '..', 'model', 'modnet.onnx')"));
cek('pesan jujur belum-aktif/tidak-terdeteksi/gagal utuh',
  lib.includes("kode: 'belum-aktif'")
  && lib.includes("kode: 'tidak-terdeteksi'")
  && lib.includes("kode: 'gagal'")
  && lib.includes('Background gagal dihilangkan. Foto asli tetap bisa disimpan.'));
cek('endpoint pratinjau + alur banding v2.93 utuh',
  server.includes("app.post('/api/klien/:id/foto/pratinjau-background'")
  && app.includes('await mulaiPratinjauBackgroundV293(blob, btn, msg);')
  && app.includes('Background gradasi Monalisa'));
cek('login tidak disentuh (Username/NIP + kutipan tetap)',
  app.includes('Username / NIP') || readFileSync('public/index.html', 'utf8').includes('Username / NIP'));

// ---------- inferensi nyata lib (bila model + paket tersedia) ----------
console.log('== Inferensi nyata MODNet lokal (foto samaran) ==');
const calonModel = [process.env.MONALISA_MODEL_BACKGROUND,
  path.join(homedir(), 'workspace', 'modnet-v293.onnx'),
  path.join(homedir(), 'workspace', '.ort-test', 'modnet.onnx')].filter(Boolean);
const modelUji = calonModel.find(p => existsSync(p));
const calonOrt = [path.join(akar, 'node_modules'),
  '/tmp/ort-test/node_modules',
  path.join(homedir(), 'workspace', '.ort-test', 'node_modules')];
const ortUji = calonOrt.find(p => existsSync(path.join(p, 'onnxruntime-web')));
if (modelUji && ortUji) {
  const requireCjs = createRequire(import.meta.url);
  const sharp = requireCjs('sharp');
  const svgSamaran = Buffer.from('<svg width="512" height="512">'
    + '<rect width="512" height="512" fill="#7a9e43"/>'
    + '<rect x="0" y="380" width="512" height="132" fill="#4a3728"/>'
    + '<circle cx="256" cy="215" r="105" fill="#e8b48c"/>'
    + '<path d="M151 200a105 105 0 0 1 210 0l-18-46a112 112 0 0 0-174 0z" fill="#2b1c12"/>'
    + '<path d="M120 512c10-110 70-150 136-150s126 40 136 150z" fill="#274b8f"/></svg>');
  const fotoSamaran = await sharp(svgSamaran).jpeg().toBuffer();
  const skrip = `
    const lib = require(${JSON.stringify(path.join(akar, 'lib', 'hapus-background-v293.js'))});
    const fs = require('fs');
    (async () => {
      const buf = fs.readFileSync(process.argv[1]);
      const h = await lib.buatFotoGradasiV293(buf);
      if (!h.ok) { console.log(JSON.stringify(h)); return; }
      fs.writeFileSync(process.argv[2], h.jpeg);
      console.log(JSON.stringify({ ok: true, ukuran: h.jpeg.length }));
    })().catch(e => { console.log(JSON.stringify({ ok: false, kode: 'error', pesan: e.message })); });`;
  const dirUji = mkdtempSync(path.join(tmpdir(), 'monalisa-v296-lib-'));
  const berkasAsal = path.join(dirUji, 'asal.jpg');
  const berkasHasil = path.join(dirUji, 'hasil.jpg');
  writeFileSync(berkasAsal, fotoSamaran);
  const keluar = execFileSync('node', ['-e', skrip, berkasAsal, berkasHasil], {
    encoding: 'utf8', timeout: 120000,
    env: { ...process.env, NODE_PATH: ortUji, MONALISA_MODEL_BACKGROUND: modelUji },
  });
  const hasilLib = JSON.parse(keluar.trim().split('\n').pop());
  cek('inferensi lokal berhasil sesudah perbaikan, hasil JPEG',
    hasilLib.ok === true && hasilLib.ukuran > 1000, keluar);
  if (hasilLib.ok) {
    const { data, info } = await sharp(berkasHasil).raw().toBuffer({ resolveWithObject: true });
    const piksel = (x, y) => [data[(y * info.width + x) * info.channels],
      data[(y * info.width + x) * info.channels + 1],
      data[(y * info.width + x) * info.channels + 2]];
    const sudut = piksel(8, 8);
    const tengah = piksel(256, 255);
    cek('sudut latar jadi gradasi navy Monalisa, orang tetap',
      sudut[2] > sudut[0] + 20 && sudut[2] > 40
      && tengah[0] > 150 && tengah[1] > 100,
      JSON.stringify({ sudut, tengah }));
  }
  const keluar2 = execFileSync('node', ['-e', skrip, berkasAsal, berkasHasil], {
    encoding: 'utf8', timeout: 60000,
    env: { ...process.env, NODE_PATH: ortUji,
      MONALISA_MODEL_BACKGROUND: path.join(dirUji, 'tidak-ada.onnx') },
  });
  const tanpaModel = JSON.parse(keluar2.trim().split('\n').pop());
  cek('tanpa model jujur belum-aktif',
    tanpaModel.ok === false && tanpaModel.kode === 'belum-aktif', keluar2);
} else {
  console.log('  LEWAT inferensi nyata (model/paket uji tidak tersedia)');
  cek('inferensi nyata dilewati jujur tanpa model uji', true);
}

// ---------- server sandbox (database kosong terpisah) ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v296-'));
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
let portBerikut = 34150 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v296-rahasia-sandbox' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_MODEL_BACKGROUND;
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
  return h;
}

console.log('== Sandbox v2.96 ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const html = await (await fetch(sv.base + '/')).text();
  cek('index terlayani + versi kaki v2.96', html.includes('v2.96'));
  const appJs = await (await fetch(sv.base + '/app.js')).text();
  cek('app.js terlayani v2.96',
    appJs.includes("const APP_VERSION = 'v2.96';"));
  const tanpaLogin = await fetch(sv.base + '/api/klien/1/foto/pratinjau-background',
    { method: 'POST' });
  cek('endpoint pratinjau tanpa login ditolak 401',
    tanpaLogin.status === 401, tanpaLogin.status);
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Admin jalan', admin.ok, admin.status);
  const me = await fetch(sv.base + '/api/me', { headers: { Cookie: admin.cookie } });
  cek('sesi /api/me jalan', me.ok, me.status);
} finally {
  await sv.berhenti();
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
