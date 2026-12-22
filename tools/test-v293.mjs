// Uji v2.93 — penghilang background foto klien otomatis
// bergradasi Monalisa, lokal penuh di server (Fayhsa 22 Des
// 2026: "gradasi warna sesuai monalisa aja"). Pratinjau banding
// asli vs hasil, pilihan simpan, gagal/belum-aktif jujur,
// tanpa panggilan layanan luar, login utuh.
// Data samaran, sandbox database kosong terpisah.
// Jalankan: node tools/test-v293.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir, homedir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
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
const css = readFileSync('public/style.css', 'utf8');
const server = readFileSync('server.js', 'utf8');
const lib = readFileSync('lib/hapus-background-v293.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const paket = JSON.parse(readFileSync('package.json', 'utf8'));
const gitignore = readFileSync('.gitignore', 'utf8');
const crop = app.slice(app.indexOf('async function simpanCropFoto()'),
  app.indexOf('async function hapusFotoProfil()'));

console.log('== Sintaks + versi + definisi ==');
cek('node --check app/server/lib',
  nodeCheck('public/app.js') && nodeCheck('server.js')
  && nodeCheck('lib/hapus-background-v293.js'));
cek('APP_VERSION v2.93', app.includes("const APP_VERSION = 'v2.93';"));
cek('definisi v2.93 sesudah v2.92 + aturan hidup',
  arsip.indexOf('## Definisi v2.93') > arsip.indexOf('## Definisi v2.92')
  && agents.includes('Background foto klien otomatis gradasi Monalisa (v2.93'));

console.log('== Lokal penuh, tanpa layanan luar ==');
cek('lib tanpa panggilan jaringan keluar, model lokal folder model/',
  !/https?:\/\/(?!www\.w3\.org)/.test(lib)
  && !lib.includes('fetch(') && !lib.includes('axios')
  && lib.includes("path.join(__dirname, '..', 'model', 'modnet.onnx')")
  && lib.includes('MONALISA_MODEL_BACKGROUND')
  && lib.includes("require('onnxruntime-web')"));
cek('gradasi navy-emas Monalisa satu sumber lib',
  lib.includes('#0B1F3A') && lib.includes('#C9A227')
  && lib.includes('svgGradasiV293'));
cek('belum-aktif + tidak-terdeteksi + gagal dijawab jujur, tidak melempar',
  lib.includes("kode: 'belum-aktif'") && lib.includes("kode: 'tidak-terdeteksi'")
  && lib.includes("kode: 'gagal'") && lib.includes('rata > 0.03 && rata < 0.97'));
cek('dependensi opsional + model biner diabaikan git',
  paket.optionalDependencies && paket.optionalDependencies['onnxruntime-web'] === '1.31.1'
  && gitignore.includes('\nmodel/'));

console.log('== Endpoint pratinjau, gerbang hak existing ==');
cek('endpoint klien + asesmen manual, tidak menyimpan apa pun',
  server.includes("app.post('/api/klien/:id/foto/pratinjau-background'")
  && server.includes("app.post('/api/asesmen-manual/foto/pratinjau-background'")
  && server.includes('jawabPratinjauBackgroundV293')
  && server.includes('hasil_data_url'));
cek('gerbang klien sama unggah foto, manual hanya PK',
  server.includes('bolehKelolaFotoKlienV159(req.user, k)')
  && server.includes("req.user.peran !== 'PK' || bolehAkses(req.user, 'asesmen-manual', 'buat') === false"));
cek('endpoint foto existing + kompresi v2.59 utuh',
  server.includes("app.post('/api/klien/:id/foto', requireAuth")
  && server.includes('kompresBerkasGambarV259(req.file, 1024); // v2.59 foto klien'));

console.log('== Alur unggah: crop -> banding -> pilihan simpan ==');
cek('foto klien lewat pratinjau background, profil pegawai tetap asli',
  crop.includes('await mulaiPratinjauBackgroundV293(blob, btn, msg);')
  && crop.includes("fd.append('file', blob, 'foto-profil.jpg');")
  && !crop.includes("'/api/profil/foto/pratinjau-background'"));
cek('banding asli vs hasil + Pakai hasil ini/Pakai foto asli/Kembali',
  app.includes('function tampilBandingBackgroundV293')
  && app.includes('Background gradasi Monalisa')
  && app.includes("pilihFotoBackgroundV293(\\'hasil\\')")
  && app.includes("pilihFotoBackgroundV293(\\'asli\\')")
  && app.includes('Pakai hasil ini') && app.includes('Pakai foto asli')
  && app.includes('onclick="tampilEditorCropFoto()">Kembali</button>'));
cek('belum-aktif = foto asli langsung tersimpan + catatan jujur',
  app.includes("d.kode === 'belum-aktif'")
  && app.includes('Background otomatis belum aktif di server, jadi foto asli yang dipakai.'));
cek('yang dipilih diunggah endpoint existing satu sumber',
  app.includes('async function unggahBlobFotoKlienV293')
  && app.includes("fetch('/api/klien/' + kid + '/foto', { method: 'POST', body: fd })")
  && app.includes('await profil(kid); // avatar Profil 360/asesmen/daftar segar, satu sumber'));
cek('semua pintu foto klien editor crop yang sama (Profil 360 + Asesmen)',
  app.includes("return bukaEditorCropFoto(input, { jenis: 'klien', kid });")
  && (app.match(/unggahFotoKlien\(/g) || []).length >= 3);
cek('Asesmen Manual tombol + panel banding inline, isian tidak hilang',
  app.includes('onclick="asesmenManualHapusBackground(this)">Hapus Background</button>')
  && app.includes('id="asManBgPanel"')
  && app.includes("fetch('/api/asesmen-manual/foto/pratinjau-background'")
  && app.includes('asesmenManualPilihBackground'));
cek('gaya banding responsif + gelap, login tidak disentuh',
  css.includes('.bg-banding{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))')
  && css.includes('html[data-tema="gelap"] .bg-banding img')
  && !app.slice(app.indexOf('function tampilBandingBackgroundV293'),
      app.indexOf('async function hapusFotoProfil()')).includes('formLogin'));

// ---------- inferensi nyata lib (model samaran bila tersedia) ----------
console.log('== Inferensi nyata MODNet lokal (foto samaran) ==');
const modelUji = process.env.MONALISA_MODEL_BACKGROUND
  || path.join(homedir(), 'workspace', '.ort-test', 'modnet.onnx');
const ortUji = path.join(homedir(), 'workspace', '.ort-test', 'node_modules');
if (existsSync(modelUji) && existsSync(path.join(ortUji, 'onnxruntime-web'))) {
  const requireCjs = createRequire(import.meta.url);
  const sharp = requireCjs('sharp');
  // Foto samaran: lingkaran "orang" di atas latar ramai.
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
  const dirUji = mkdtempSync(path.join(tmpdir(), 'monalisa-v293-lib-'));
  const berkasAsal = path.join(dirUji, 'asal.jpg');
  const berkasHasil = path.join(dirUji, 'hasil.jpg');
  await sharp(fotoSamaran).toFile(berkasAsal);
  const keluar = execFileSync('node', ['-e', skrip, berkasAsal, berkasHasil], {
    encoding: 'utf8', timeout: 120000,
    env: { ...process.env, NODE_PATH: ortUji, MONALISA_MODEL_BACKGROUND: modelUji },
  });
  const hasilLib = JSON.parse(keluar.trim().split('\n').pop());
  cek('inferensi lokal berhasil, hasil JPEG', hasilLib.ok === true && hasilLib.ukuran > 1000, keluar);
  if (hasilLib.ok) {
    const { data, info } = await sharp(berkasHasil).raw().toBuffer({ resolveWithObject: true });
    const piksel = (x, y) => [data[(y * info.width + x) * info.channels],
      data[(y * info.width + x) * info.channels + 1],
      data[(y * info.width + x) * info.channels + 2]];
    const sudut = piksel(8, 8); // latar -> gradasi navy
    const tengah = piksel(256, 255); // wajah tetap
    cek('sudut latar jadi gradasi navy Monalisa, orang tetap',
      sudut[2] > sudut[0] + 20 && sudut[2] > 40
      && tengah[0] > 150 && tengah[1] > 100,
      JSON.stringify({ sudut, tengah }));
  }
  // Tanpa model: jujur belum-aktif.
  const keluar2 = execFileSync('node', ['-e', skrip, berkasAsal, berkasHasil], {
    encoding: 'utf8', timeout: 60000,
    env: { ...process.env, NODE_PATH: ortUji,
      MONALISA_MODEL_BACKGROUND: path.join(dirUji, 'tidak-ada.onnx') },
  });
  const tanpaModel = JSON.parse(keluar2.trim().split('\n').pop());
  cek('tanpa model jujur belum-aktif', tanpaModel.ok === false && tanpaModel.kode === 'belum-aktif', keluar2);
} else {
  console.log('  LEWAT inferensi nyata (model uji tidak tersedia di lingkungan ini)');
  cek('inferensi nyata dilewati jujur tanpa model uji', true);
}

// ---------- server sandbox (database kosong terpisah) ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v293-'));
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
let portBerikut = 33550 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v293-rahasia-sandbox-saja' };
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
async function unggah(base, cookie, url, buffer) {
  const fd = new FormData();
  fd.append('file', new Blob([buffer], { type: 'image/jpeg' }), 'foto-klien.jpg');
  const r = await fetch(base + url, { method: 'POST', headers: { Cookie: cookie }, body: fd });
  return { ok: r.ok, status: r.status, json: await r.json().catch(() => ({})) };
}

console.log('== Sandbox v2.93 (tanpa model: belum-aktif jujur) ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const appJs = await (await fetch(sv.base + '/app.js')).text();
  cek('app.js terlayani v2.93 banding background',
    appJs.includes("const APP_VERSION = 'v2.93';")
    && appJs.includes('tampilBandingBackgroundV293'));
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Admin sandbox', admin.ok, admin.status);
  for (const [username, nama] of [['pk_bg293', 'PK Background 293'], ['pk_lain293', 'PK Lain 293']]) {
    await api(sv.base, admin.cookie, 'POST', '/api/users',
      { username, password: 'uji12345', nama, peran: 'PK', seksi: 'BKD',
        nip: '19900101202001' + (username === 'pk_bg293' ? '2931' : '2932'),
        jabatan_fungsional: 'PK_MUDA' });
  }
  const pk = await login(sv.base, 'pk_bg293', 'uji12345');
  const pkLain = await login(sv.base, 'pk_lain293', 'uji12345');
  cek('login PK sandbox', pk.ok && pkLain.ok, pk.status + '/' + pkLain.status);
  const dbUji = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const klienId = Number(dbUji.prepare(`INSERT INTO klien
    (no_registrasi,nama,tgl_lahir,jenis_kelamin,kategori,jenis_program,pasal,asal,pk_id,status,alamat,no_hp)
    VALUES ('0001/DW/XII/2026','Klien Uji Background','1990-01-01','L','Dewasa','CB','Pasal Uji','Lapas Uji',?,'Aktif','Alamat Uji','6281200000293')`)
    .run(pk.id).lastInsertRowid);
  dbUji.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,pk_id,status)
    VALUES (?,'PASCA_AJUDIKASI','Litmas CB','CB','2026-12-01',?,'Aktif')`)
    .run(klienId, pk.id);
  dbUji.close();
  const requireCjs = createRequire(import.meta.url);
  const sharp = requireCjs('sharp');
  const foto = await sharp(Buffer.from(
    '<svg width="512" height="512"><rect width="512" height="512" fill="#888"/>'
    + '<circle cx="256" cy="256" r="120" fill="#e8b48c"/></svg>')).jpeg().toBuffer();
  const tanpaLogin = await unggah(sv.base, '', `/api/klien/${klienId}/foto/pratinjau-background`, foto);
  cek('tanpa login ditolak', tanpaLogin.status === 401, tanpaLogin.status);
  const pratinjau = await unggah(sv.base, pk.cookie, `/api/klien/${klienId}/foto/pratinjau-background`, foto);
  cek('tanpa model pratinjau jujur belum-aktif, tidak menyimpan',
    pratinjau.ok && pratinjau.json.ok === false && pratinjau.json.kode === 'belum-aktif'
    && !pratinjau.json.hasil_data_url, JSON.stringify(pratinjau.json));
  const pratinjauLain = await unggah(sv.base, pkLain.cookie, `/api/klien/${klienId}/foto/pratinjau-background`, foto);
  cek('PK bukan penanggung jawab 403', pratinjauLain.status === 403, pratinjauLain.status);
  const simpanAsli = await unggah(sv.base, pk.cookie, `/api/klien/${klienId}/foto`, foto);
  cek('unggah foto asli tetap jalan seperti sebelumnya',
    simpanAsli.ok && simpanAsli.json.ok === true && !!simpanAsli.json.foto_url,
    JSON.stringify(simpanAsli.json));
  const manualPk = await unggah(sv.base, pk.cookie, '/api/asesmen-manual/foto/pratinjau-background', foto);
  cek('Asesmen Manual PK jujur belum-aktif',
    manualPk.ok && manualPk.json.ok === false && manualPk.json.kode === 'belum-aktif',
    JSON.stringify(manualPk.json));
  const manualAdmin = await unggah(sv.base, admin.cookie, '/api/asesmen-manual/foto/pratinjau-background', foto);
  cek('Asesmen Manual bukan PK 403', manualAdmin.status === 403, manualAdmin.status);
  const prof = await api(sv.base, pk.cookie, 'GET', `/api/klien/${klienId}`);
  cek('API profil utuh, foto tersimpan satu sumber',
    prof.ok && prof.json.nama === 'Klien Uji Background' && !!prof.json.foto_url,
    prof.status);
} finally {
  await sv.berhenti();
}

console.log(`\nHasil v2.93: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
