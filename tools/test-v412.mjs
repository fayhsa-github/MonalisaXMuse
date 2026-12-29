// Uji v4.12 — checkpoint Detail Tugas kasus screenshot
// Fayhsa 29 Des 2026 09:43 WIB: Litmas PB terbaca
// Pembimbingan, Assign tanpa tanggal, tahap Litmas hilang.
// Assign + Penunjukan PK satu checkpoint; Litmas berhenti
// Srikandi; berikutnya Menunggu Anev.
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const cp = require('../lib/checkpoint-tahap-v402.js');
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const mobile = readFileSync('../monalisa-mobile/App.js', 'utf8');

console.log('== Versi + unit klasifikasi ==');
for (const f of ['public/app.js', 'server.js',
  'lib/checkpoint-tahap-v402.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); } catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.47', app.includes("const APP_VERSION = 'v4.47';"));
cek('Litmas PB berprogram PB = LITMAS',
  cp.klasifikasiCheckpointV412({ program: 'PB', jenis: 'Litmas PB' }) === 'LITMAS');
cek('Pembimbingan PB tetap PEMBIMBINGAN',
  cp.klasifikasiCheckpointV412({ program: 'PB', jenis: 'Pembimbingan PB' }) === 'PEMBIMBINGAN');
cek('konteks eksplisit menang',
  cp.klasifikasiCheckpointV412({ layanan: 'LITMAS', program: 'PB', jenis: 'Pembimbingan PB' }) === 'LITMAS');
const unit = cp.susunCheckpointV412
  ? null : cp.susunCheckpointV402({
    registrasi: '2026-12-07', penunjukan: '2026-12-29',
    bukti: '2026-12-29', draft: '2026-12-29',
    anev: '2026-12-29', anev_menunggu: true,
    wajib_lapor: '2026-12-29', pengakhiran: '2027-06-15',
  }, 'LITMAS');
cek('unit Litmas 8 checkpoint gabungan, tanpa wajib/pengakhiran',
  unit.map(c => c.kode).join(',') ===
  'registrasi,assign_penunjukan,bukti,draft,anev,layak,tpp,srikandi',
  JSON.stringify(unit));
cek('unit Assign & Penunjukan tanggal penunjukan',
  unit[1].label === 'Assign & Penunjukan PK'
  && unit[1].tanggal_label === '29 Des 2026' && unit[1].sudah);
cek('unit Anev berikut Menunggu Anev',
  unit[4].berikut === true && unit[4].sudah === false);
cek('timeline web berikut eksplisit emas + mobile emas',
  app.includes('idxEmas') && mobile.includes('c.berikut ? w.emasTua'));
cek('semua permukaan konteks Litmas eksplisit',
  (server.match(/layanan:.*'LITMAS'/g) || []).length >= 7,
  String((server.match(/layanan:.*'LITMAS'/g) || []).length));

// ---------- sandbox kasus screenshot ----------
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v412-'));
  for (const f of ['server.js', 'hari-libur-skb-2026-2027.json'])
    cpSync(path.join(akar, f), path.join(dir, f));
  for (const dd of ['lib', 'db', 'public'])
    cpSync(path.join(akar, dd), path.join(dir, dd), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  if (existsSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json')))
    cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'),
      path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'),
    path.join(dir, 'node_modules'));
  return dir;
}
async function jalankan(dir) {
  const port = 35600 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v412-rahasia-sandbox-saja' };
  delete env.FONNTE_TOKEN; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_MODE_SIMULASI;
  const anak = spawn('node', ['server.js'],
    { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluar = '';
  anak.stdout.on('data', x => { keluar += x; });
  anak.stderr.on('data', x => { keluar += x; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 240000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null)
      throw new Error('server uji mati:\n' + keluar.slice(-2000));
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
    headers: { Cookie: cookie,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) {}
  return { ok: r.ok, status: r.status, json, teks };
}

console.log('== Sandbox: kasus screenshot Litmas PB ==');
const dir = buatSandbox();
const sv = await jalankan(dir);
try {
  const regD = await login(sv.base, 'kasubsi_reg', 'reg123');
  const pkC = await login(sv.base, 'pk_contoh', 'pk123');
  const anev = await login(sv.base, 'fayhsa', 'fayhsa123');
  cek('login register/PK/anev', regD.ok && pkC.ok && anev.ok);
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.exec('PRAGMA busy_timeout=10000');
  const kid = Number(db.prepare(`INSERT INTO klien
    (no_registrasi,nama,kategori,jenis_kelamin,alamat,
     jenis_program,tgl_pengakhiran)
    VALUES (?,?,?,?,?,?,?)`).run('9412/DW/XII/2026',
    'Klien Checkpoint412', 'Dewasa', 'L', 'Jl Uji 412',
    'PB', '2027-06-15').lastInsertRowid);
  // Kedudukan persis screenshot: jenis Litmas PB,
  // program PB, created_at kosong/tidak jadi tanggal assign.
  const kedId = Number(db.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,status,pk_id)
    VALUES (?,'PASCA_AJUDIKASI','Litmas PB','PB',
     '2026-12-29','Aktif',?)`).run(kid, pkC.id).lastInsertRowid);
  const rid = Number(db.prepare(`INSERT INTO registrasi
    (klien_id,kedudukan_id,jenis_masuk,tahap,tgl_diterima,created_at)
    VALUES (?,?,'PERMINTAAN_LITMAS','SELESAI','2026-12-07',
     '2026-12-07 09:00:00')`).run(kid, kedId).lastInsertRowid);
  const lid = Number(db.prepare(`INSERT INTO litmas
    (klien_id,jenis_litmas,pk_id,status,deadline)
    VALUES (?,'PB',?,'Diproses','2026-12-16')`)
    .run(kid, pkC.id).lastInsertRowid);
  const alurId = Number(db.prepare(`INSERT INTO alur_kasus
    (klien_id,registrasi_id,kedudukan_id,litmas_id,jenis_usulan,
     tahap,status,pk_id)
    VALUES (?,?,?,?,'Litmas','ANEV','BERJALAN',?)`)
    .run(kid, rid, kedId, lid, pkC.id).lastInsertRowid);
  const tugasId = Number(db.prepare(`INSERT INTO tugas_pk
    (pk_id,klien_id,registrasi_id,kedudukan_id,litmas_id,alur_id,
     jenis_tugas,deskripsi,status,tgl_dibuat,created_at)
    VALUES (?,?,?,?,?,?,'Laksanakan Litmas PB',
     'Litmas PB — PB • klien Dewasa.','DIPROSES',
     '2026-12-29','2026-12-29 09:00:00')`)
    .run(pkC.id, kid, rid, kedId, lid, alurId).lastInsertRowid);
  const insDok = db.prepare(`INSERT INTO dokumen
    (klien_id,litmas_id,jenis,nama_asli,nama_file,created_at)
    VALUES (?,?,?,?,?,?)`);
  insDok.run(kid, lid, 'Foto Wawancara Klien', 'a.jpg', 'a.jpg',
    '2026-12-29 09:05:00');
  insDok.run(kid, lid, 'Laporan Litmas Draft', 'd.pdf', 'd.pdf',
    '2026-12-29 09:10:00');
  // Pemeriksa dipilih, belum menerima (screenshot).
  db.prepare(`INSERT INTO anev_penugasan
    (litmas_id,pemeriksa_id,ditugaskan_oleh,status,tgl_ditugaskan)
    VALUES (?,?,?,'DITUGASKAN','2026-12-29 09:15:00')`)
    .run(lid, anev.id, pkC.id);
  db.prepare(`INSERT INTO jadwal (klien_id,jenis,tanggal,status)
    VALUES (?,'Wajib Lapor','2026-12-29','Hadir')`).run(kid);
  db.close();

  const kode = (x) => ((x && x.checkpoint_tahap) || []).map(c => c.kode);
  const harap = 'registrasi,assign_penunjukan,bukti,draft,anev,layak,tpp,srikandi';
  const cekKasus = (nama, x) => {
    const daftar = (x && x.checkpoint_tahap) || [];
    const gab = daftar.find(c => c.kode === 'assign_penunjukan');
    const an = daftar.find(c => c.kode === 'anev');
    cek(nama + ': Litmas 8 checkpoint, tanpa wajib/pengakhiran',
      kode(x).join(',') === harap, JSON.stringify(kode(x)));
    cek(nama + ': Assign & Penunjukan 29 Des selesai',
      !!gab && gab.label === 'Assign & Penunjukan PK'
      && gab.tanggal_label === '29 Des 2026' && gab.sudah,
      JSON.stringify(gab));
    cek(nama + ': berikutnya Menunggu Anev',
      !!an && an.berikut === true && an.sudah === false,
      JSON.stringify(an));
  };

  let x = await api(sv.base, pkC.cookie, 'GET', '/api/tugas?limit=200');
  const tugas = ((x.json && x.json.rows) || x.json || [])
    .find(t => Number(t.id) === tugasId);
  cekKasus('Tugas Saya', tugas);
  cek('Tugas Saya checkpoint terakhir Draft',
    !!tugas && tugas.checkpoint_terakhir.kode === 'draft',
    JSON.stringify(tugas && tugas.checkpoint_terakhir));

  x = await api(sv.base, regD.cookie, 'GET', '/api/monitoring-litmas');
  cekKasus('Monitoring', ((x.json || {}).rows || [])
    .find(r => Number(r.klien_id) === kid));

  x = await api(sv.base, regD.cookie, 'GET', '/api/klien/' + kid);
  cekKasus('Profil kedudukan', ((x.json || {}).kedudukan || [])
    .find(k => Number(k.id) === kedId));
  cekKasus('Profil Litmas', ((x.json || {}).litmas || [])
    .find(l => Number(l.id) === lid));

  x = await api(sv.base, regD.cookie, 'GET', '/api/alur/' + alurId);
  cekKasus('Detail alur', x.json);

  const loginM = await fetch(sv.base + '/api/mobile/v1/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'pk_contoh',
      password: pkC.ok ? 'pk123X1' : 'pk123', platform: 'android' }) });
  const sesiM = await loginM.json().catch(() => ({}));
  const detM = await fetch(sv.base + '/api/mobile/v1/tugas/' + tugasId,
    { headers: { Authorization: 'Bearer ' + sesiM.akses_token } });
  const detMj = await detM.json().catch(() => ({}));
  cek('mobile login detail', detM.ok, detM.status);
  cekKasus('Mobile', detMj.tugas);
} finally { await sv.berhenti(); }

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
