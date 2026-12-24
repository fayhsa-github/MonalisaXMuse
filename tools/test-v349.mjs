// Uji v3.49 — root elbar.my.id jadi landing + seed awal
// CMS dari siapkerjabapas.id + lingkup pencabutan Mona
// (Fayhsa 24 Des 2026 pagi; laporan 09:39 WIB "ada yang
// pencabutan belum klien saya?" dijawab ringkasan).
// Nama klien samaran, sandbox, tanpa Playwright.
// Jalankan: node tools/test-v349.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { request } from 'node:http';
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
for (const p of ['public/app.js', 'server.js', 'lib/landing-v349.js',
  'lib/chatbot-mona-v319.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.49 satu sumber',
  app.includes("const APP_VERSION = 'v3.49';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.49 sesudah v3.48 + aturan hidup',
  arsip.indexOf('## Definisi v3.49') > arsip.indexOf('## Definisi v3.48')
  && agents.includes('Root elbar.my.id jadi landing + seed CMS + Mona'));
cek('server: root Host publik + /login + seed sekali + pencabutan',
  srv.includes('hostPublikLandingV349(req.headers.host)')
  && srv.includes("app.get(['/index.html', '/login'], kirimIndexInstansi)")
  && srv.includes('function seedAwalLandingV349()')
  && srv.includes('landing_seed_v349')
  && srv.includes("lingkup === 'pencabutan'"));
cek('landing khusus pelayanan publik: tanpa Monalisa, tanpa tautan login',
  !/monalisa/i.test(landingHtml)
  && !landingHtml.includes('/login')
  && !landingHtml.includes('Petugas Bapas?')
  && landingHtml.includes('ELBAR'));

console.log('== Unit Host publik + seed ==');
const requireCjs = createRequire(import.meta.url);
const lib349 = requireCjs(path.join(akar, 'lib', 'landing-v349.js'));
cek('Host publik hanya elbar.my.id + www (port/titik akhir ditoleransi)',
  lib349.hostPublikLandingV349('elbar.my.id')
  && lib349.hostPublikLandingV349('www.elbar.my.id')
  && lib349.hostPublikLandingV349('ELBAR.MY.ID:443')
  && !lib349.hostPublikLandingV349('dev.monalisa.elbar.my.id')
  && !lib349.hostPublikLandingV349('monalisa.elbar.my.id')
  && !lib349.hostPublikLandingV349('localhost:3001')
  && !lib349.hostPublikLandingV349(''));
const seedTeks = JSON.stringify(lib349);
cek('seed 13 pejabat nama+jabatan, tanpa NIP/pangkat',
  lib349.SEED_PEJABAT_V349.length === 13
  && lib349.SEED_PEJABAT_V349[0].nama.includes('Raden Mas Kristyo Nugroho')
  && lib349.SEED_PEJABAT_V349[0].jabatan === 'Kepala Bapas Kelas I Jakarta Barat'
  && !/\b\d{16}\b/.test(seedTeks)
  && !/Pembina|Penata|IV\/b|III\/d/.test(
    JSON.stringify(lib349.SEED_PEJABAT_V349)));
cek('seed kontak kunci Fayhsa: No.12 + pos-el kop + tanpa YouTube',
  lib349.SEED_KONTAK_V349.alamat
    === 'Jalan Palmerah Barat V No.12, Palmerah, Jakarta Barat 11480'
  && !lib349.SEED_KONTAK_V349.alamat.includes('12-13')
  && lib349.SEED_KONTAK_V349.email === 'bapas.jakbar@kemenimipas.go.id'
  && lib349.SEED_KONTAK_V349.telepon === '(021) 5483734'
  && lib349.SEED_KONTAK_V349.whatsapp === '0851-8334-3040'
  && lib349.SEED_KONTAK_V349.youtube === ''
  && lib349.SEED_KONTAK_V349.instagram.includes('instagram.com/bapasjakbar'));
cek('seed 6 kegiatan Bimker judul+tanggal persis',
  lib349.SEED_BERITA_V349.length === 6
  && lib349.SEED_BERITA_V349.every(b => b.kategori === 'Kegiatan Bimker')
  && lib349.SEED_BERITA_V349[0].judul
    === 'Penutupan Pelatihan Tata Boga Angkatan II Tahun 2026'
  && lib349.SEED_BERITA_V349[0].tanggal === '2026-12-18'
  && lib349.SEED_BERITA_V349[5].tanggal === '2026-12-01');

console.log('== Unit klasifikasi pencabutan ==');
const mona = requireCjs(path.join(akar, 'lib', 'chatbot-mona-v319.js'));
const klas = (q) => mona.klasifikasikanMonaV319(q);
for (const [q, harap] of [
  ['ada yang pencabutan belum klien saya?', 'pencabutan'],
  ['klien saya yang dicabut siapa aja', 'pencabutan'],
  ['pencabutan tahun ini siapa saja', 'pencabutan'],
  ['yang belum dicabut siapa', 'pencabutan'],
  ['klien berakhir tapi belum diakhiri siapa aja', 'pencabutan'],
  ['pencabutan itu apa', 'panduan-pencabutan'],
  ['cara pencabutan gimana', 'panduan-pencabutan'],
  ['pembimbingan itu apa', 'panduan-pembimbingan'],
  ['klien aktif bimbingan yang berakhir tahun depan siapa aja?', 'pengakhiran'],
]) cek(`klasifikasi "${q}" = ${harap}`, klas(q) === harap, klas(q));
const konteksCabut = mona.konteksMonaV345('yang anak?', [
  { dari: 'saya', teks: 'ada yang pencabutan belum klien saya?' },
  { dari: 'mona', teks: 'daftar pencabutan' }]);
cek('lanjutan konteks pencabutan dijaga',
  konteksCabut && konteksCabut.lingkup === 'pencabutan'
  && konteksCabut.kategori === 'Anak', JSON.stringify(konteksCabut));

// ---------- sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v349-'));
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
  const port = 38750 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v349-rahasia-sandbox' };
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
function ambilHost(port, jalur, host, cookie) {
  return new Promise((resolve, reject) => {
    const req = request({
      host: '127.0.0.1', port, path: jalur, method: 'GET',
      headers: { Host: host, ...(cookie ? { Cookie: cookie } : {}) },
    }, (res) => {
      let badan = '';
      res.on('data', d => { badan += d; });
      res.on('end', () => resolve({ status: res.statusCode, badan }));
    });
    req.on('error', reject);
    req.end();
  });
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
const tahunIni = new Date().getFullYear();

console.log('== Sandbox: seed + root Host publik ==');
const dir = buatSandbox();
let sv = await jalankanServer(dir);
try {
  const publik = async () => {
    const r = await fetch(sv.base + '/api/publik/landing');
    return { r, body: await r.json().catch(() => ({})) };
  };
  let pub = await publik();
  cek('API publik terisi seed: 13 pejabat + 6 kegiatan Bimker',
    pub.r.ok && pub.body.pejabat.length === 13
    && pub.body.pejabat[0].nama.includes('Raden Mas Kristyo Nugroho')
    && pub.body.berita.length === 6
    && pub.body.berita.every(b => b.kategori === 'Kegiatan Bimker'),
    JSON.stringify(pub.body.pejabat || []).slice(0, 300));
  cek('API publik kontak seed kunci Fayhsa, YouTube kosong, tanpa NIP',
    pub.body.kontak.alamat.includes('No.12, Palmerah')
    && pub.body.kontak.email === 'bapas.jakbar@kemenimipas.go.id'
    && pub.body.kontak.whatsapp === '0851-8334-3040'
    && pub.body.kontak.youtube === ''
    && !/\b\d{16}\b/.test(JSON.stringify(pub.body)));

  const kunjunganAwal = pub.body.kunjungan.hari_ini;
  let h = await ambilHost(sv.port, '/', 'elbar.my.id');
  cek('root elbar.my.id belum login = landing publik',
    h.status === 200 && h.badan.includes('data-menu="hubungi"')
    && !/monalisa/i.test(h.badan) && !h.badan.includes('/login'));
  h = await ambilHost(sv.port, '/', 'www.elbar.my.id');
  cek('root www.elbar.my.id belum login = landing publik',
    h.status === 200 && h.badan.includes('data-menu="hubungi"'));
  h = await ambilHost(sv.port, '/', 'dev.monalisa.elbar.my.id');
  cek('host aplikasi belum login tetap halaman login, bukan landing',
    h.status === 200 && !h.badan.includes('data-menu="hubungi"')
    && h.badan.includes('Username / NIP'));
  h = await ambilHost(sv.port, '/', 'localhost');
  cek('root localhost tetap halaman login/aplikasi',
    h.status === 200 && !h.badan.includes('data-menu="hubungi"'));
  h = await ambilHost(sv.port, '/login', 'elbar.my.id');
  cek('/login di Host publik = halaman login petugas',
    h.status === 200 && !h.badan.includes('data-menu="hubungi"')
    && h.badan.includes('Username / NIP'));
  pub = await publik();
  cek('kunjungan hanya landing root publik (2), login/internal tidak',
    pub.body.kunjungan.hari_ini === kunjunganAwal + 2,
    JSON.stringify(pub.body.kunjungan) + ' awal=' + kunjunganAwal);

  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Admin TU sandbox', admin.ok);
  h = await ambilHost(sv.port, '/', 'elbar.my.id', admin.cookie);
  cek('sudah login di root publik tetap masuk aplikasi, bukan landing',
    h.status === 200 && !h.badan.includes('data-menu="hubungi"'));

  // Ubahan Admin TU: kontak diganti + satu pejabat dihapus.
  const H = { Cookie: admin.cookie, 'Content-Type': 'application/json' };
  let r = await fetch(sv.base + '/api/admin-landing/pengaturan', {
    method: 'PUT', headers: H,
    body: JSON.stringify({
      kontak: { ...pub.body.kontak, whatsapp: '0812000349' },
      sambutan: pub.body.sambutan, statistik_tampil: false }) });
  cek('Admin TU mengubah WhatsApp Hubungi Kami', r.ok);
  const pejabatHapus = pub.body.pejabat[12].id;
  r = await fetch(sv.base + '/api/admin-landing/pejabat/' + pejabatHapus,
    { method: 'DELETE', headers: H });
  cek('Admin TU menghapus satu pejabat seed', r.ok);
} finally {
  await sv.berhenti();
}

console.log('== Sandbox: seed idempoten sesudah restart + Mona pencabutan ==');
{
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const pkA = db.prepare("SELECT * FROM users WHERE username='pk_contoh'").get();
  db.prepare(`INSERT INTO users (username, password_hash, nama, peran, seksi, aktif, must_change_password, jabatan_fungsional)
    VALUES ('pk_kedua349', ?, 'PK Kedua Samaran349', 'PK', 'UMUM', 1, 0, 'PK_MUDA')`)
    .run(pkA.password_hash);
  const pkB = db.prepare("SELECT id FROM users WHERE username='pk_kedua349'").get();
  const tanam = (nama, noreg, pkId, tglAkhir, ekstra = {}) => {
    const mulai = geserHari(-400);
    const info = db.prepare(`INSERT INTO klien
      (no_registrasi, no_register_lama, nama, kategori, jenis_program, pk_id,
       status, tgl_mulai, tgl_akhir, alasan_pengakhiran, tgl_pengakhiran)
      VALUES (?, ?, ?, 'Dewasa', 'PB', ?, ?, ?, ?, ?, ?)`)
      .run(noreg, 'PB.' + noreg.slice(0, 4), nama, String(pkId),
        ekstra.status || 'Pembimbingan', mulai, tglAkhir,
        ekstra.alasan || null, ekstra.tglPengakhiran || null);
    const kid = Number(info.lastInsertRowid);
    db.prepare(`INSERT INTO kedudukan_hukum
      (klien_id, tahap, jenis, program, tgl_mulai, tgl_akhir, pk_id, status)
      VALUES (?, 'PASCA_AJUDIKASI', 'Pembimbingan PB', 'PB', ?, ?, ?, ?)`)
      .run(String(kid), mulai, tglAkhir, String(pkId),
        ekstra.kedudukan || 'Aktif');
    return kid;
  };
  // PK A: dicabut tahun ini, dicabut tahun lalu, lewat belum
  // diakhiri, aktif belum lewat (tidak tampil).
  tanam('Cabut Alpha Samaran349', '9401/DW/XII/2026', pkA.id, geserHari(-30),
    { status: 'Selesai', alasan: 'Cabut',
      tglPengakhiran: geserHari(-20), kedudukan: 'Dicabut' });
  tanam('Cabut Lama Samaran349', '9402/DW/XII/2026', pkA.id,
    (tahunIni - 1) + '-06-15',
    { status: 'Selesai', alasan: 'Cabut',
      tglPengakhiran: (tahunIni - 1) + '-06-20', kedudukan: 'Dicabut' });
  tanam('Lewat Alpha Samaran349', '9403/DW/XII/2026', pkA.id, geserHari(-5));
  tanam('Aktif Alpha Samaran349', '9404/DW/XII/2026', pkA.id, geserHari(90));
  // PK B: dicabut + lewat (tidak boleh bocor ke PK A).
  tanam('Cabut Beta Samaran349', '9405/DW/XII/2026', pkB.id, geserHari(-10),
    { status: 'Selesai', alasan: 'Cabut',
      tglPengakhiran: geserHari(-9), kedudukan: 'Dicabut' });
  tanam('Lewat Beta Samaran349', '9406/DW/XII/2026', pkB.id, geserHari(-3));
  db.close();
}
sv = await jalankanServer(dir);
try {
  const pub = await (await fetch(sv.base + '/api/publik/landing')).json();
  cek('restart: seed tidak menimpa ubahan Admin TU',
    pub.kontak.whatsapp === '0812000349'
    && pub.pejabat.length === 12
    && pub.berita.length === 6,
    JSON.stringify({ wa: pub.kontak.whatsapp, pejabat: pub.pejabat.length }));

  const pk = await login(sv.base, 'pk_contoh', 'pk123');
  const pkB = await login(sv.base, 'pk_kedua349', 'pk123');
  cek('login PK A + PK B sandbox', pk.ok && pkB.ok);
  const tanya = async (u, pesan, riwayat) => {
    const r = await fetch(sv.base + '/api/chatbot-mona', {
      method: 'POST',
      headers: { Cookie: u.cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ pesan, ...(riwayat ? { riwayat } : {}) }) });
    return { r, body: await r.json().catch(() => ({})) };
  };
  const tabelTeks = (b) => JSON.stringify(b.tabel || {});

  let x = await tanya(pk, 'ada yang pencabutan belum klien saya?');
  cek('pertanyaan persis Fayhsa = daftar pencabutan caseload sendiri',
    x.r.ok && x.body.lingkup === 'pencabutan'
    && tabelTeks(x.body).includes('Cabut Alpha Samaran349')
    && tabelTeks(x.body).includes('Lewat Alpha Samaran349')
    && tabelTeks(x.body).includes('Dicabut')
    && tabelTeks(x.body).includes('Lewat masa bimbingan, belum diakhiri')
    && !tabelTeks(x.body).includes('Aktif Alpha Samaran349')
    && !tabelTeks(x.body).includes('Beta Samaran349')
    && !(x.body.jawaban || '').includes('Ringkasan di caseload'),
    JSON.stringify(x.body).slice(0, 500));

  x = await tanya(pkB, 'ada yang pencabutan belum klien saya?');
  cek('PK B daftar pencabutan caseload sendiri saja (dua arah)',
    x.body.lingkup === 'pencabutan'
    && tabelTeks(x.body).includes('Cabut Beta Samaran349')
    && tabelTeks(x.body).includes('Lewat Beta Samaran349')
    && !tabelTeks(x.body).includes('Alpha Samaran349'),
    JSON.stringify(x.body).slice(0, 400));

  x = await tanya(pk, 'pencabutan tahun ini siapa saja');
  cek('pencabutan tahun ini menyaring tahun pengakhiran',
    x.body.lingkup === 'pencabutan'
    && tabelTeks(x.body).includes('Cabut Alpha Samaran349')
    && !tabelTeks(x.body).includes('Cabut Lama Samaran349'),
    JSON.stringify(x.body).slice(0, 400));

  x = await tanya(pk, 'pencabutan itu apa');
  cek('panduan murni pencabutan tetap panduan server langsung',
    x.r.ok && x.body.lingkup === 'panduan-pencabutan'
    && (x.body.jawaban || '').includes('Pencabutan adalah'),
    JSON.stringify(x.body).slice(0, 350));
} finally {
  await sv.berhenti();
}
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
