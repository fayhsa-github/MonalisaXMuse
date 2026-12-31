// Uji v4.02 — checkpoint tanggal tiap status/tahap
// (Fayhsa 29 Des 2026 08:36 WIB) + Detail tugas rapi
// ber-bagian, modal Unggah Bukti fokus unggah.
// Unit lib + statis + sandbox server, tanpa Playwright.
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
const css = readFileSync('public/style.css', 'utf8');
const mobile = readFileSync('../monalisa-mobile/App.js', 'utf8');

console.log('== Versi + sintaks ==');
for (const f of ['public/app.js', 'server.js',
  'lib/checkpoint-tahap-v402.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); } catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.50', app.includes("const APP_VERSION = 'v5.13';"));

console.log('== Unit checkpoint ==');
const daftar = cp.susunCheckpointV402({
  registrasi: '2026-12-01 09:00:00', assign: '2026-12-02',
  penunjukan: '2026-12-03', bukti: 'bukan-tanggal',
  draft: '2026-02-30', layak: '2026-12-10' });
cek('15 checkpoint berurutan', daftar.length === 15
  && daftar[0].kode === 'registrasi'
  && daftar[9].kode === 'pengakhiran'
  && daftar[14].kode === 'evaluasi_akhir');
cek('tanggal sah + label Indonesia',
  daftar[0].tanggal === '2026-12-01'
  && daftar[0].tanggal_label === '1 Des 2026'
  && cp.labelTanggalCheckpointV402('2027-01-05') === '5 Jan 2027');
cek('tanggal tidak sah/kosong jujur null',
  daftar[3].tanggal === null && daftar[4].tanggal === null
  && daftar[3].sudah === false && daftar[5].tanggal === null);
cek('checkpoint terakhir = tahap terjauh tercapai',
  cp.checkpointTerakhirV402(daftar).kode === 'layak');
const agregat = cp.agregatCheckpointTahapV402([daftar,
  cp.susunCheckpointV402({ registrasi: '2026-12-20',
    srikandi: '2026-12-28' })]);
cek('agregat tahap = tanggal terakhir masuk tahap',
  agregat.USULAN_MASUK.checkpoint_tanggal === '2026-12-20'
  && agregat.SELESAI.checkpoint_tanggal_label === '28 Des 2026'
  && agregat.SIDANG_TPP.checkpoint_tanggal === null);

console.log('== Detail rapi + modal fokus unggah (statis) ==');
cek('Detail ber-bagian Ringkasan/Checkpoint/Bukti/Aksi',
  app.includes('detail-tugas-v402')
  && app.includes('>Ringkasan</div>')
  && app.includes('>Checkpoint tahap</div>')
  && app.includes('>Bukti</div>')
  && app.includes('>Aksi</div>'));
cek('Detail HP satu kolom + checkpoint grid',
  css.includes('.checkpoint-v402{display:grid;grid-template-columns:1fr 1fr')
  && css.includes('@media (max-width:640px){.checkpoint-v402{grid-template-columns:1fr}'));
cek('modal Unggah Bukti tanpa rincian checkpoint',
  app.includes("openModal('Unggah Bukti',")
  && !app.slice(app.indexOf("openModal('Unggah Bukti',"),
    app.indexOf("openModal('Unggah Bukti',") + 3000)
    .includes('checkpointDetailHTMLV402'));
cek('daftar ringkas hanya checkpoint terakhir',
  app.includes('checkpointTerakhirTeksV402(t)')
  && app.includes('checkpointTerakhirTeksV402(x)'));
cek('mobile Detail checkpoint + Monitoring tanggal',
  mobile.includes('Checkpoint Tahap')
  && mobile.includes('checkpoint_tanggal_label')
  && mobile.includes('checkpoint_terakhir'));
cek('server satu sumber checkpoint semua permukaan',
  server.includes('function petaCheckpointV402()')
  && server.includes('checkpointEpisodeV402(petaCpV402')
  && server.includes('checkpointEpisodeV402(petaCpTugasV402')
  && server.includes('checkpointEpisodeV402(petaCpProfilV402')
  && server.includes('cpMobileV402'));

// ---------- sandbox ----------
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v402-'));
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
  const port = 35400 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v400-rahasia-sandbox-saja' };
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

console.log('== Sandbox: tanggal tiap tahap ==');
const dir = buatSandbox();
const sv = await jalankan(dir);
try {
  const regD = await login(sv.base, 'kasubsi_reg', 'reg123');
  const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
  cek('login register/PK', regD.ok && pk.ok);
  // Seed rantai lengkap bertanggal beda tiap tahap.
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const pkContoh = db.prepare(
    "SELECT id FROM users WHERE username='pk_contoh'").get();
  const insK = db.prepare(`INSERT INTO klien
    (no_registrasi,nama,kategori,jenis_kelamin,alamat,
     jenis_program,tgl_pengakhiran)
    VALUES (?,?,?,?,?,?,?)`).run('9001/DW/XII/2026',
    'Klien Checkpoint402', 'Dewasa', 'L', 'Jl Uji',
    'PB', '2027-06-15');
  const kid = Number(insK.lastInsertRowid);
  const insR = db.prepare(`INSERT INTO registrasi
    (klien_id,jenis_masuk,tahap,tgl_diterima,created_at)
    VALUES (?,'PERMINTAAN_LITMAS','SELESAI','2026-12-01',
     '2026-12-01 09:00:00')`).run(kid);
  const rid = Number(insR.lastInsertRowid);
  const insL = db.prepare(`INSERT INTO litmas
    (klien_id,jenis_litmas,pk_id,status,created_at)
    VALUES (?, 'PB', ?, 'Diproses', '2026-12-02 09:00:00')`)
    .run(kid, pkContoh.id);
  const lid = Number(insL.lastInsertRowid);
  const insKed = db.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,status,pk_id,created_at)
    VALUES (?,'PASCA_AJUDIKASI','Litmas PB','LITMAS',
     '2026-12-02','Aktif',?,'2026-12-02 10:00:00')`)
    .run(kid, pkContoh.id);
  const kedId = Number(insKed.lastInsertRowid);
  db.prepare('UPDATE registrasi SET kedudukan_id=? WHERE id=?')
    .run(kedId, rid);
  const insA = db.prepare(`INSERT INTO alur_kasus
    (klien_id,registrasi_id,kedudukan_id,litmas_id,jenis_usulan,
     tahap,status,pk_id)
    VALUES (?,?,?,?,'Litmas','PELAKSANAAN','BERJALAN',?)`)
    .run(kid, rid, kedId, lid, pkContoh.id);
  const alurId = Number(insA.lastInsertRowid);
  const insT = db.prepare(`INSERT INTO tugas_pk
    (pk_id,klien_id,registrasi_id,kedudukan_id,litmas_id,alur_id,
     jenis_tugas,status,tgl_dibuat,created_at)
    VALUES (?,?,?,?,?,?,'Litmas PB','DIPROSES','2026-12-03',
     '2026-12-03 09:00:00')`)
    .run(pkContoh.id, kid, rid, kedId, lid, alurId);
  const tugasId = Number(insT.lastInsertRowid);
  const insDok = db.prepare(`INSERT INTO dokumen
    (klien_id,litmas_id,jenis,nama_asli,nama_file,created_at)
    VALUES (?,?,?,?,?,?)`);
  insDok.run(kid, lid, 'Foto Wawancara Klien', 'a.jpg', 'a.jpg',
    '2026-12-04 09:00:00');
  insDok.run(kid, lid, 'Laporan Litmas Draft', 'd.pdf', 'd.pdf',
    '2026-12-07 09:00:00');
  db.prepare(`INSERT INTO anev_penugasan
    (litmas_id,pemeriksa_id,ditugaskan_oleh,status,tgl_ditugaskan)
    VALUES (?,?,?,'SELESAI','2026-12-08 09:00:00')`)
    .run(lid, pk.id, pkContoh.id);
  db.prepare(`INSERT INTO anev_litmas
    (litmas_id,pemeriksa_id,hasil,tgl_periksa,created_at)
    VALUES (?,?,'LAYAK_SIDANG','2026-12-09','2026-12-09 09:00:00')`)
    .run(lid, pk.id);
  const insSidang = db.prepare(`INSERT INTO sidang_tpp
    (no_sidang,tanggal,status)
    VALUES ('TPP-UJI-402','2026-12-11','Selesai')`).run();
  const sidangId = Number(insSidang.lastInsertRowid);
  db.prepare(`INSERT INTO sidang_klien
    (sidang_id,klien_id,litmas_id,didaftarkan_pada)
    VALUES (?,?,?,'2026-12-10 09:00:00')`)
    .run(sidangId, kid, lid);
  db.prepare(`INSERT INTO finalisasi_laporan
    (sidang_id,litmas_id,status,tgl_kirim_srikandi)
    VALUES (?,?,'DIKIRIM_SRIKANDI','2026-12-14')`)
    .run(sidangId, lid);
  db.prepare(`INSERT INTO jadwal
    (klien_id,jenis,tanggal,status)
    VALUES (?,'Wajib Lapor','2026-12-20','Hadir')`)
    .run(kid);
  db.close();

  const peta = (x) => Object.fromEntries(
    (x.checkpoint_tahap || []).map(c => [c.kode, c.tanggal_label]));
  const harap = { registrasi: '1 Des 2026', assign: '2 Des 2026',
    penunjukan: '3 Des 2026', bukti: '4 Des 2026',
    draft: '7 Des 2026', anev: '8 Des 2026',
    layak: '9 Des 2026', tpp: '10 Des 2026',
    srikandi: '14 Des 2026', wajib_lapor: '20 Des 2026',
    pengakhiran: '15 Jun 2027' };

  const pkC = await login(sv.base, 'pk_contoh', 'pk123');
  let x = await api(sv.base, pkC.cookie, 'GET', '/api/tugas');
  const tugas = (x.json || []).find(t => t.id === tugasId);
  cek('Tugas Saya checkpoint tanggal tiap tahap',
    !!tugas && Object.entries(harap).every(
      ([k, v]) => peta(tugas)[k] === v),
    JSON.stringify(tugas && peta(tugas)));
  cek('checkpoint terakhir tugas = pengakhiran tercatat',
    tugas && tugas.checkpoint_terakhir.kode === 'pengakhiran');

  x = await api(sv.base, regD.cookie, 'GET',
    '/api/monitoring-litmas');
  const baris = ((x.json || {}).rows || [])
    .find(r => r.klien_id === kid);
  cek('Monitoring baris checkpoint lengkap',
    !!baris && peta(baris).srikandi === '14 Des 2026'
    && peta(baris).registrasi === '1 Des 2026',
    JSON.stringify(baris && peta(baris)));
  const tahapMon = ((x.json || {}).perTahap || [])
    .find(p => p.tahap === 'USULAN_MASUK');
  cek('Monitoring pipeline tanggal checkpoint agregat',
    tahapMon && tahapMon.checkpoint_tanggal_label === '1 Des 2026',
    JSON.stringify(tahapMon));

  x = await api(sv.base, regD.cookie, 'GET', '/api/monitoring');
  const tahapBeranda = ((x.json || {}).perTahap || [])
    .find(p => p.tahap === 'SELESAI');
  cek('Beranda pipeline tanggal Srikandi',
    tahapBeranda
    && tahapBeranda.checkpoint_tanggal_label === '14 Des 2026',
    JSON.stringify(tahapBeranda));

  x = await api(sv.base, regD.cookie, 'GET', '/api/klien/' + kid);
  const ked = ((x.json || {}).kedudukan || [])
    .find(k => k.id === kedId);
  cek('Profil riwayat layanan checkpoint',
    !!ked && peta(ked).bukti === '4 Des 2026'
    && peta(ked).tpp === '10 Des 2026',
    JSON.stringify(ked && peta(ked)));

  x = await api(sv.base, regD.cookie, 'GET',
    '/api/alur/' + alurId);
  cek('Detail alur checkpoint',
    x.ok && peta(x.json).layak === '9 Des 2026',
    JSON.stringify(x.json && peta(x.json)));

  // Mobile sama satu sumber.
  const loginM = await fetch(sv.base + '/api/mobile/v1/login',
    { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'pk_contoh',
        password: 'pk123X1', perangkat_nama: 'HP Uji402',
        platform: 'android' }) });
  const sesiM = await loginM.json().catch(() => ({}));
  const detM = await fetch(
    sv.base + '/api/mobile/v1/tugas/' + tugasId,
    { headers: { Authorization: 'Bearer ' + sesiM.akses_token } });
  const detMj = await detM.json().catch(() => ({}));
  cek('mobile Detail Tugas checkpoint sama',
    detM.ok && peta(detMj.tugas || {}).anev === '8 Des 2026'
    && peta(detMj.tugas || {}).srikandi === '14 Des 2026',
    detM.status + ' ' + JSON.stringify(detMj).slice(0, 240));
} finally { await sv.berhenti(); }
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
