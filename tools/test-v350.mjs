// Uji v3.50 — peta landing data API + foto pejabat
// (Fayhsa 24 Des 2026 10:26-10:27 WIB: map disesuaikan
// datanya pakai API, foto pejabat semua ditampilkan,
// ambil dari mana saja/siapkerja boleh).
// Nama klien samaran, sandbox, tanpa Playwright.
// Jalankan: node tools/test-v350.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync, writeFileSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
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
const landingHtml = readFileSync('public/landing.html', 'utf8');
console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js', 'lib/landing-v350.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.50 satu sumber',
  app.includes("const APP_VERSION = 'v3.50';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.50 sesudah v3.49 + aturan hidup',
  arsip.indexOf('## Definisi v3.50') > arsip.indexOf('## Definisi v3.49')
  && agents.includes('Peta landing data API + foto pejabat (v3.50'));
cek('server: peta publik saklar statistik + seed foto per pejabat',
  srv.includes('function petaPublikLandingV350(statistikTampil)')
  && srv.includes('peta: petaPublikLandingV350(p.statistik_tampil)')
  && srv.includes('function seedFotoPejabatLandingV350()')
  && srv.includes('landing_foto_v350_')
  && srv.includes("path.join(folderFotoLandingV348(), 'seed-v350')"));
cek('landing bersih Monalisa/Siap Kerja/login + pin angka API',
  !/monalisa/i.test(landingHtml)
  && !/siap\s*kerja/i.test(landingHtml)
  && !landingHtml.includes('/login')
  && landingHtml.includes('gambarPetaPublik(d.peta)')
  && landingHtml.includes('klien Aktif Bimbingan')
  && landingHtml.includes('id="catatanPeta"'));

console.log('== Unit agregat peta + daftar foto seed ==');
const requireCjs = createRequire(import.meta.url);
const lib350 = requireCjs(path.join(akar, 'lib', 'landing-v350.js'));
const lib349 = requireCjs(path.join(akar, 'lib', 'landing-v349.js'));
cek('foto seed 10 pejabat pertama seed v3.49, berkas jpg berurutan',
  lib350.FOTO_PEJABAT_SEED_V350.length === 10
  && lib350.FOTO_PEJABAT_SEED_V350.every((f, i) =>
    f.nama === lib349.SEED_PEJABAT_V349[i].nama
    && f.berkas.startsWith(String(i + 1).padStart(2, '0') + '-')
    && f.berkas.endsWith('.jpg'))
  && !JSON.stringify(lib350.FOTO_PEJABAT_SEED_V350)
    .includes('Fabry Farisi Punandio'));
const daftarKec = [
  { id: 1, nama: 'Palmerah' }, { id: 8, nama: 'Kalideres' }];
const baris = [
  { aktif: 1, kecamatan_id: 1 }, { aktif: 1, kecamatan_id: '1' },
  { aktif: 0, kecamatan_id: 1 }, { aktif: 1, kecamatan_id: 8 },
  { aktif: 1, kecamatan_id: null }, { aktif: 1, kecamatan_id: 99 },
];
let peta = lib350.agregatPetaPublikV350(daftarKec, baris, false);
cek('saklar mati: wilayah tanpa angka sama sekali',
  peta.tampil_angka === false
  && peta.kecamatan.length === 2
  && peta.kecamatan.every(k => k.aktif_bimbingan === null));
peta = lib350.agregatPetaPublikV350(daftarKec, baris, true);
cek('saklar menyala: agregat Aktif Bimbingan per kecamatan saja',
  peta.tampil_angka === true
  && peta.kecamatan[0].aktif_bimbingan === 2
  && peta.kecamatan[1].aktif_bimbingan === 1
  && !/nama|alamat|no_hp|nik/i.test(
    JSON.stringify(peta.kecamatan).replace(/"nama"/g, '')),
  JSON.stringify(peta));

// ---------- sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v350-'));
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
  const port = 38950 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v350-rahasia-sandbox' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_AI_EXE; delete env.MONALISA_AI_MODEL;
  delete env.MONALISA_AI_URL;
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
    try { const r = await fetch(base + '/login'); if (r.ok) break; } catch (e) {}
    await tidur(500);
  }
  await tidur(300);
  return { base, port, async berhenti() {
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
const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')
  + '-' + String(d.getDate()).padStart(2, '0');
const geserHari = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
// JPEG 1x1 sah untuk berkas seed samaran sandbox.
const JPEG_KECIL = Buffer.from(
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////'
  + '2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAAQABADAREAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwH/2Q==',
  'base64');

const dir = buatSandbox();
let baseline = {};
console.log('== Sandbox fase 1: saklar mati, belum ada berkas foto ==');
let sv = await jalankanServer(dir);
try {
  const publik = async () => (await fetch(sv.base + '/api/publik/landing')).json();
  let pub = await publik();
  cek('API publik peta saklar mati: 8 kecamatan tanpa angka',
    pub.peta && pub.peta.tampil_angka === false
    && pub.peta.kecamatan.length === 8
    && pub.peta.kecamatan.every(k => k.aktif_bimbingan === null)
    && pub.peta.kecamatan.map(k => k.nama).includes('Palmerah')
    && pub.peta.kecamatan.map(k => k.nama).includes('Kalideres'),
    JSON.stringify(pub.peta || {}).slice(0, 300));
  cek('pejabat seed 13, belum berfoto sebelum berkas dipasang',
    pub.pejabat.length === 13
    && pub.pejabat.every(p => p.foto === null));
  cek('API publik tanpa data pribadi klien',
    !/no_registrasi|no_hp|nik|alamat_klien/i.test(JSON.stringify(pub.peta)));

  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Admin TU sandbox', admin.ok);
  const H = { Cookie: admin.cookie, 'Content-Type': 'application/json' };
  let r = await fetch(sv.base + '/api/admin-landing/pengaturan', {
    method: 'PUT', headers: H,
    body: JSON.stringify({ kontak: pub.kontak, sambutan: pub.sambutan,
      statistik_tampil: true }) });
  cek('Admin TU menyalakan saklar statistik', r.ok);
  pub = await publik();
  const kec = Object.fromEntries(
    pub.peta.kecamatan.map(k => [k.nama, k.aktif_bimbingan]));
  baseline = kec;
  cek('saklar menyala: peta angka agregat per kecamatan',
    pub.peta.tampil_angka === true
    && pub.peta.kecamatan.length === 8
    && pub.peta.kecamatan.every(k =>
      Number.isInteger(k.aktif_bimbingan) && k.aktif_bimbingan >= 0)
    && pub.statistik
    && pub.peta.kecamatan.reduce((a, k) => a + k.aktif_bimbingan, 0)
      <= pub.statistik.aktif_bimbingan,
    JSON.stringify(pub.peta).slice(0, 300));
} finally {
  await sv.berhenti();
}

console.log('== Sandbox: tanam klien aktif + pasang berkas foto seed ==');
let idPejabat = [];
{
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const pk = db.prepare("SELECT id FROM users WHERE username='pk_contoh'").get();
  const tanam = (nama, noreg, kecId, tglAkhir) => {
    const mulai = geserHari(-400);
    const info = db.prepare(`INSERT INTO klien
      (no_registrasi, no_register_lama, nama, kategori, jenis_program, pk_id,
       status, tgl_mulai, tgl_akhir, kecamatan_id)
      VALUES (?, ?, ?, 'Dewasa', 'PB', ?, 'Pembimbingan', ?, ?, ?)`)
      .run(noreg, 'PB.' + noreg.slice(0, 4), nama, String(pk.id),
        mulai, tglAkhir, kecId);
    const kid = Number(info.lastInsertRowid);
    db.prepare(`INSERT INTO kedudukan_hukum
      (klien_id, tahap, jenis, program, tgl_mulai, tgl_akhir, pk_id, status)
      VALUES (?, 'PASCA_AJUDIKASI', 'Pembimbingan PB', 'PB', ?, ?, ?, 'Aktif')`)
      .run(String(kid), mulai, tglAkhir, String(pk.id));
  };
  tanam('Aktif Palmerah Satu Samaran350', '9501/DW/XII/2026', 1, geserHari(90));
  tanam('Aktif Palmerah Dua Samaran350', '9502/DW/XII/2026', 1, geserHari(90));
  tanam('Aktif Kalideres Samaran350', '9503/DW/XII/2026', 8, geserHari(90));
  tanam('Lewat Palmerah Samaran350', '9504/DW/XII/2026', 1, geserHari(-5));
  idPejabat = db.prepare(
    'SELECT id FROM landing_pejabat ORDER BY urutan ASC, id ASC').all()
    .map(r => r.id);
  // Pejabat ketiga sudah berfoto unggahan Admin TU (samaran):
  // seed tidak boleh menimpanya.
  const folderFoto = path.join(dir, 'data', 'landing-foto');
  mkdirSync(path.join(folderFoto, 'seed-v350'), { recursive: true });
  writeFileSync(path.join(folderFoto, 'pejabat-' + idPejabat[2] + '.jpg'),
    Buffer.concat([JPEG_KECIL, Buffer.from('ADMIN')]));
  db.prepare('UPDATE landing_pejabat SET foto_ext = ? WHERE id = ?')
    .run('jpg', idPejabat[2]);
  db.close();
  // Berkas seed terpasang terpisah (dua pertama saja di sandbox).
  for (const f of lib350.FOTO_PEJABAT_SEED_V350.slice(0, 3)) {
    writeFileSync(path.join(folderFoto, 'seed-v350', f.berkas), JPEG_KECIL);
  }
}

console.log('== Sandbox fase 2: foto terhubung + angka peta berubah ==');
sv = await jalankanServer(dir);
try {
  const pub = await (await fetch(sv.base + '/api/publik/landing')).json();
  const kec = Object.fromEntries(
    pub.peta.kecamatan.map(k => [k.nama, k.aktif_bimbingan]));
  cek('peta mengikuti data: Palmerah +2, Kalideres +1, lewat tidak dihitung',
    kec.Palmerah === baseline.Palmerah + 2
    && kec.Kalideres === baseline.Kalideres + 1,
    JSON.stringify({ baseline, kec }));
  cek('foto seed terhubung pejabat 1-2, pejabat 3 tetap foto Admin',
    pub.pejabat[0].foto === '/api/publik/landing/pejabat/'
      + pub.pejabat[0].id + '/foto'
    && pub.pejabat[1].foto
    && pub.pejabat[2].foto,
    JSON.stringify(pub.pejabat.slice(0, 3)));
  cek('pejabat tanpa berkas seed + 3 Kepala Urusan tampil inisial (foto null)',
    pub.pejabat.slice(3).every(p => p.foto === null)
    && pub.pejabat[10].nama.includes('Fabry')
    && pub.pejabat[11].nama.includes('Aep')
    && pub.pejabat[12].nama.includes('Yekti'));
  let r = await fetch(sv.base + pub.pejabat[0].foto);
  cek('foto pejabat publik terlayani JPEG',
    r.ok && (r.headers.get('content-type') || '').includes('jpeg'));
  r = await fetch(sv.base + pub.pejabat[2].foto);
  const isiAdmin = Buffer.from(await r.arrayBuffer());
  cek('foto Admin TU tidak ditimpa seed',
    isiAdmin.includes(Buffer.from('ADMIN')));

  // Admin TU menghapus foto seed pejabat pertama.
  const admin = await login(sv.base, 'admin', 'admin123');
  r = await fetch(sv.base + '/api/admin-landing/pejabat/'
    + pub.pejabat[0].id + '/foto',
    { method: 'DELETE', headers: { Cookie: admin.cookie } });
  cek('Admin TU menghapus foto pejabat', r.ok);
} finally {
  await sv.berhenti();
}

console.log('== Sandbox fase 3: seed tidak menghidupkan lagi hapusan Admin ==');
sv = await jalankanServer(dir);
try {
  const pub = await (await fetch(sv.base + '/api/publik/landing')).json();
  cek('restart: foto yang dihapus Admin tidak kembali, foto lain tetap',
    pub.pejabat[0].foto === null
    && pub.pejabat[1].foto
    && pub.pejabat[2].foto,
    JSON.stringify(pub.pejabat.slice(0, 3)));
  const landing = await (await fetch(sv.base + '/landing')).text();
  cek('halaman landing bersih Monalisa/Siap Kerja/login',
    !/monalisa/i.test(landing) && !/siap\s*kerja/i.test(landing)
    && !landing.includes('/login')
    && landing.includes('data-menu="hubungi"'));
} finally {
  await sv.berhenti();
}
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
