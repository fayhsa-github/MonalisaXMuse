// Uji v2.97 — stamp/bayangan logo Monalisa transparan pada
// foto klien hasil proses background (Fayhsa 22 Des 2026
// 21:38 WIB: "setelah foto di proses kasi stamp gitu atau
// bayangan logo monalisa yang transparant tapi foto masih
// tampak jelas ya"). Logo putih asli besar di belakang orang
// di atas gradasi, alpha 16%, wajah tidak tertutup. Semua
// pintu hasil proses (Profil 360, tab Asesmen, Asesmen
// Manual) satu helper pratinjau; foto asli tanpa stamp.
// Data samaran, sandbox database kosong terpisah.
// Jalankan: node tools/test-v297.mjs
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
cek('APP_VERSION v2.97', app.includes("const APP_VERSION = 'v2.97';"));
cek('definisi v2.97 sesudah v2.96 + aturan hidup',
  arsip.indexOf('## Definisi v2.97') > arsip.indexOf('## Definisi v2.96')
  && agents.includes('Stamp logo Monalisa transparan di hasil proses foto'));

console.log('== Stamp logo asli transparan di belakang orang ==');
cek('aset logo asli public/logo-mark-putih.svg, tidak digambar ulang',
  lib.includes("path.join(__dirname, '..', 'public', 'logo-mark-putih.svg')")
  && existsSync('public/logo-mark-putih.svg'));
cek('kepekatan stamp 16% + lebar 72% sisi terpendek',
  lib.includes('const KEPEKATAN_STAMP_V297 = 0.16;')
  && lib.includes('Math.min(w0, h0) * 0.72'));
cek('urutan lapisan gradasi -> stamp -> orang (wajah tidak tertutup)',
  lib.indexOf('lapisan.push(await lapisanStampV297(w0, h0));')
    < lib.indexOf('lapisan.push({ input: orang });')
  && lib.includes('.composite(lapisan)'));
cek('logo gagal dibaca tidak menggagalkan proses',
  lib.includes('stamp logo Monalisa gagal, hasil tanpa stamp'));
cek('semua pintu satu helper pratinjau server',
  (server.match(/return jawabPratinjauBackgroundV293\(req, res\);/g) || []).length === 2
  && server.includes("app.post('/api/klien/:id/foto/pratinjau-background'")
  && server.includes("app.post('/api/asesmen-manual/foto/pratinjau-background'"));
cek('label pratinjau kedua pintu menyebut stamp (hasil akhir yang tersimpan)',
  (app.match(/Background gradasi \+ stamp logo Monalisa/g) || []).length === 2
  && app.includes('Foto klien tersimpan dengan background gradasi dan stamp logo Monalisa.'));
cek('foto asli pilihan petugas tetap blob asli tanpa stamp',
  app.includes("pilihFotoBackgroundV293(\\'asli\\')")
  && app.includes(': CROP_FOTO.pendingAsliBlob;')
  && app.includes("asesmenManualPilihBackground(\\'asli\\')"));
cek('lokal penuh + pesan jujur v2.93/v2.96 utuh',
  !/https?:\/\/(?!www\.w3\.org)/.test(lib)
  && !lib.includes('fetch(')
  && lib.includes("kode: 'belum-aktif'")
  && lib.includes('Background gagal dihilangkan. Foto asli tetap bisa disimpan.'));
cek('login tidak disentuh (Username/NIP tetap)',
  app.includes('Username / NIP') || readFileSync('public/index.html', 'utf8').includes('Username / NIP'));

// ---------- stamp terukur langsung dari lib ----------
console.log('== Stamp terukur (alpha/ukuran/posisi) ==');
const requireCjs = createRequire(import.meta.url);
const sharp = requireCjs('sharp');
const libModul = requireCjs(path.join(akar, 'lib', 'hapus-background-v293.js'));
const lapisan = await libModul.lapisanStampV297(600, 800);
const { data: stampRaw, info: stampInfo } = await sharp(lapisan.input)
  .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
let alphaMaks = 0, alphaTerisi = 0;
for (let i = 3; i < stampRaw.length; i += 4) {
  if (stampRaw[i] > alphaMaks) alphaMaks = stampRaw[i];
  if (stampRaw[i] > 0) alphaTerisi++;
}
cek('ukuran stamp 432x517 (72% sisi terpendek 600), posisi tengah agak ke atas',
  stampInfo.width === 432 && stampInfo.height === 517
  && lapisan.left === 84 && lapisan.top === 110,
  JSON.stringify({ w: stampInfo.width, h: stampInfo.height, left: lapisan.left, top: lapisan.top }));
cek('alpha maks stamp +-41/255 (16%): transparan, foto tetap jelas',
  alphaMaks >= 38 && alphaMaks <= 44 && libModul.KEPEKATAN_STAMP_V297 === 0.16,
  alphaMaks);
cek('bentuk logo terbaca: sebagian bidang terisi, sebagian kosong transparan',
  alphaTerisi > stampInfo.width * stampInfo.height * 0.15
  && alphaTerisi < stampInfo.width * stampInfo.height * 0.85,
  alphaTerisi);

// ---------- inferensi nyata lib (bila model + paket tersedia) ----------
console.log('== Inferensi nyata + hasil ber-stamp (foto samaran) ==');
const calonModel = [process.env.MONALISA_MODEL_BACKGROUND,
  path.join(homedir(), 'workspace', 'modnet-v293.onnx'),
  path.join(homedir(), 'workspace', '.ort-test', 'modnet.onnx')].filter(Boolean);
const modelUji = calonModel.find(p => existsSync(p));
const calonOrt = [path.join(akar, 'node_modules'),
  '/tmp/ort-test/node_modules',
  path.join(homedir(), 'workspace', '.ort-test', 'node_modules')];
const ortUji = calonOrt.find(p => existsSync(path.join(p, 'onnxruntime-web')));
if (modelUji && ortUji) {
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
  const dirUji = mkdtempSync(path.join(tmpdir(), 'monalisa-v297-lib-'));
  const berkasAsal = path.join(dirUji, 'asal.jpg');
  const berkasHasil = path.join(dirUji, 'hasil.jpg');
  writeFileSync(berkasAsal, fotoSamaran);
  const keluar = execFileSync('node', ['-e', skrip, berkasAsal, berkasHasil], {
    encoding: 'utf8', timeout: 120000,
    env: { ...process.env, NODE_PATH: ortUji, MONALISA_MODEL_BACKGROUND: modelUji },
  });
  const hasilLib = JSON.parse(keluar.trim().split('\n').pop());
  cek('inferensi lokal berhasil, hasil JPEG ber-stamp',
    hasilLib.ok === true && hasilLib.ukuran > 1000, keluar);
  if (hasilLib.ok) {
    const { data, info } = await sharp(berkasHasil).raw().toBuffer({ resolveWithObject: true });
    const piksel = (x, y) => [data[(y * info.width + x) * info.channels],
      data[(y * info.width + x) * info.channels + 1],
      data[(y * info.width + x) * info.channels + 2]];
    const sudut = piksel(8, 8);
    const wajah = piksel(256, 255);
    // Titik di goresan atas logo (di atas kepala, latar):
    // harus lebih terang dari gradasi polos di titik yang sama.
    const gradasiPolos = await sharp(libModul.svgGradasiV293(512, 512))
      .raw().toBuffer({ resolveWithObject: true });
    const gp = (x, y) => [gradasiPolos.data[(y * 512 + x) * gradasiPolos.info.channels],
      gradasiPolos.data[(y * 512 + x) * gradasiPolos.info.channels + 1],
      gradasiPolos.data[(y * 512 + x) * gradasiPolos.info.channels + 2]];
    let selisihMaks = 0;
    for (let y = 20; y < 105; y += 3) {
      for (let x = 90; x < 422; x += 3) {
        const a = piksel(x, y), b = gp(x, y);
        const d = (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]);
        if (d > selisihMaks) selisihMaks = d;
      }
    }
    cek('sudut latar gradasi navy, wajah tengah tetap utuh jelas',
      sudut[2] > sudut[0] + 20 && sudut[2] > 40
      && wajah[0] > 150 && wajah[1] > 100,
      JSON.stringify({ sudut, wajah }));
    cek('bayangan logo terbaca di latar atas kepala (lebih terang dari gradasi polos)',
      selisihMaks > 24, selisihMaks);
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
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v297-'));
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
let portBerikut = 34350 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v297-rahasia-sandbox' };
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

console.log('== Sandbox v2.97 ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const html = await (await fetch(sv.base + '/')).text();
  cek('index terlayani + versi kaki v2.97', html.includes('v2.97'));
  const appJs = await (await fetch(sv.base + '/app.js')).text();
  cek('app.js terlayani v2.97 + label stamp',
    appJs.includes("const APP_VERSION = 'v2.97';")
    && appJs.includes('Background gradasi + stamp logo Monalisa'));
  const tanpaLogin = await fetch(sv.base + '/api/klien/1/foto/pratinjau-background',
    { method: 'POST' });
  cek('endpoint pratinjau klien tanpa login ditolak 401',
    tanpaLogin.status === 401, tanpaLogin.status);
  const tanpaLoginManual = await fetch(sv.base + '/api/asesmen-manual/foto/pratinjau-background',
    { method: 'POST' });
  cek('endpoint pratinjau Asesmen Manual tanpa login ditolak 401',
    tanpaLoginManual.status === 401, tanpaLoginManual.status);
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Admin jalan', admin.ok, admin.status);
  const me = await fetch(sv.base + '/api/me', { headers: { Cookie: admin.cookie } });
  cek('sesi /api/me jalan', me.ok, me.status);
} finally {
  await sv.berhenti();
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
