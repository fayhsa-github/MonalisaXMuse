// Uji v1.29 — Impor Pendampingan (dibangun sesudah v1.39,
// APP_VERSION v1.44 (naik v1.44 referensi tindak pidana)). Jalankan dari root salinan uji:
//   node tools/test-v129.mjs
// Bagian DB terintegrasi + CSV memakai salinan di sandbox sementara;
// DB utama tidak disentuh. Path bisa dioverride:
//   MONALISA_DB_TERINTEGRASI, MONALISA_CSV_PENDAMPINGAN
// Keluar 0 bila semua cek lulus, 1 bila ada yang gagal.
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir, homedir } from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { DatabaseSync } = require('node:sqlite');
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${info}`); }
}
function nodeCheck(p) { try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); return true; } catch { return false; } }
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();

console.log('== Sintaks + statis ==');
for (const f of ['server.js', 'public/app.js', 'tools/impor-pendampingan.mjs', 'tools/rekonsiliasi-status.mjs']) {
  cek(`node --check ${f}`, nodeCheck(f));
}
const srv = readFileSync('server.js', 'utf8');
const app = readFileSync('public/app.js', 'utf8');
const schema = readFileSync('db/schema.sql', 'utf8');
cek('APP_VERSION tepat satu definisi = v1.47',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.88';"));
cek('menu Pendampingan sesudah Litmas di sidebar',
  app.indexOf("['litmas', 'Litmas'") >= 0
  && app.indexOf("['pendampingan', 'Pendampingan'") > app.indexOf("['litmas', 'Litmas'"));
cek('tab Pendampingan di Profil 360', app.includes('pendampinganSectionHTML'));
cek('label jenis penyerahan 5 opsi, tanpa nilai lama di UI',
  app.includes("LITMAS: 'Permintaan Litmas'") && app.includes("PENDAMPINGAN: 'Permintaan Pendampingan'")
  && !app.includes('LITMAS_PENDAMPINGAN'));
cek('PERMINTAAN_PENDAMPINGAN di UI + server',
  app.includes('PERMINTAAN_PENDAMPINGAN') && srv.includes("'PERMINTAAN_PENDAMPINGAN'"));
cek('catatRegistrasiCepat memetakan PENDAMPINGAN',
  app.includes("PENDAMPINGAN: 'PERMINTAAN_PENDAMPINGAN'"));
cek('schema: tabel pendampingan + indeks + CHECK registrasi baru',
  schema.includes('CREATE TABLE IF NOT EXISTS pendampingan')
  && schema.includes('idx_pendampingan_klien')
  && schema.includes("'PERMINTAAN_PENDAMPINGAN'"));
cek('migrateV129 + rebuild aman terpasang',
  srv.includes('function migrateV129') && srv.includes('bangunUlangTabelV129'));
cek('sidik jari: LITMAS + PENDAMPINGAN tanpa sidik jari',
  srv.includes("['LITMAS', 'PENDAMPINGAN'].includes(jenisPenyerahan) ? 0 : 1"));
cek('derivasi pendampingan-only (tanpa Litmas) di server + rekonsiliasi',
  srv.includes('function klienBelumAktifJalurSQL')
  && readFileSync('tools/rekonsiliasi-status.mjs', 'utf8').includes('pendampingan-only'));

// ---------- Sandbox server ----------
function buatSandbox(dbSumber) {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v129-'));
  cpSync(path.join(akar, 'server.js'), path.join(dir, 'server.js'));
  cpSync(path.join(akar, 'lib'), path.join(dir, 'lib'), { recursive: true });
  cpSync(path.join(akar, 'db'), path.join(dir, 'db'), { recursive: true });
  cpSync(path.join(akar, 'public'), path.join(dir, 'public'), { recursive: true });
  if (existsSync(path.join(akar, 'hari-libur-skb-2026-2027.json'))) {
    cpSync(path.join(akar, 'hari-libur-skb-2026-2027.json'), path.join(dir, 'hari-libur-skb-2026-2027.json'));
  }
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  if (dbSumber) cpSync(dbSumber, path.join(dir, 'data', 'monalisa.db'));
  return dir;
}
let portBerikut = 32129 + Math.floor(Math.random() * 400);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v129', NODE_ENV: 'test' };
  delete env.FONNTE_TOKEN; delete env.FONNTE_MOCK_MODE;
  const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 240000;
  let siap = false;
  while (Date.now() < batas) {
    if (anak.exitCode !== null) break;
    try { const r = await fetch(base + '/'); if (r.ok) { siap = true; break; } } catch (e) { /* belum siap */ }
    await tidur(500);
  }
  if (!siap) throw new Error('server uji tidak siap:\n' + keluaran.slice(-2000));
  return {
    base, anak, keluaran: () => keluaran,
    async berhenti() {
      anak.kill('SIGTERM');
      const batasMati = Date.now() + 10000;
      while (anak.exitCode === null && Date.now() < batasMati) await tidur(200);
      if (anak.exitCode === null) anak.kill('SIGKILL');
      await tidur(300);
    },
  };
}
async function login(base, username, password) {
  // v1.47 — must_change_password ditegakkan server: akun seed wajib
  // ganti password dulu sebelum memakai API lain. Helper mengganti ke
  // password deterministik di sandbox; login ulang memakai yang baru.
  const coba = async (pw) => {
    const r = await fetch(base + '/api/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password: pw }),
    });
    const cookie = (r.headers.get('set-cookie') || '').split(';')[0];
    return { ok: r.ok, status: r.status, cookie, body: await r.json().catch(() => ({})), pw };
  };
  let hasil = await coba(password);
  if (!hasil.ok) hasil = await coba(password + 'X1');
  if (hasil.ok && hasil.body.user && hasil.body.user.must_change_password) {
    await fetch(base + '/api/change-password', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: hasil.cookie },
      body: JSON.stringify({ lama: hasil.pw, baru: password + 'X1' }),
    });
    hasil.body.user.must_change_password = false;
  }
  return hasil;
}
async function api(base, cookie, method, url, body) {
  const r = await fetch(base + url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: r.status, body: await r.json().catch(() => ({})) };
}
function bukaDb(p, readOnly = false) { return new DatabaseSync(p, readOnly ? { readOnly: true } : {}); }
function satu(db, sql, ...params) { const r = db.prepare(sql).get(...params); return r ? Object.values(r)[0] : null; }

// ---------- DB segar: menu/API manual + jenis penyerahan ----------
console.log('== DB segar ==');
const dirSegar = buatSandbox(null);
let sSegar = await jalankanServer(dirSegar);
try {
  const adm = await login(sSegar.base, 'admin', 'admin123');
  cek('login admin DB segar', adm.ok);
  const kosong = await api(sSegar.base, adm.cookie, 'GET', '/api/pendampingan?page=1&limit=5');
  cek('daftar pendampingan kosong di DB segar', kosong.status === 200 && kosong.body.total === 0,
    JSON.stringify(kosong.body).slice(0, 200));
  const klienBaru = await api(sSegar.base, adm.cookie, 'POST', '/api/klien', {
    nama: 'Anak Uji Pendampingan', kategori: 'Anak', jenis_kelamin: 'L',
    tgl_lahir: '2012-05-01',
    jenis_penyerahan: 'PENDAMPINGAN', jenis_program: 'PENDAMPINGAN',
  });
  cek('buat klien jenis_penyerahan PENDAMPINGAN', klienBaru.status === 200 || klienBaru.status === 201,
    `${klienBaru.status} ${JSON.stringify(klienBaru.body).slice(0, 200)}`);
  const klienId = klienBaru.body.id || (klienBaru.body.klien && klienBaru.body.klien.id);
  const dbSegar = bukaDb(path.join(dirSegar, 'data', 'monalisa.db'), true);
  cek('klien PENDAMPINGAN tanpa wajib sidik jari',
    Number(satu(dbSegar, 'SELECT wajib_sidik_jari FROM klien WHERE id=?', klienId)) === 0);
  let checkLamaDitolak = false;
  try {
    const dbTulis = bukaDb(path.join(dirSegar, 'data', 'monalisa.db'));
    dbTulis.prepare("UPDATE klien SET jenis_penyerahan='LITMAS_PENDAMPINGAN' WHERE id=?").run(klienId);
    dbTulis.close();
  } catch (e) { checkLamaDitolak = true; }
  cek('CHECK menolak nilai lama LITMAS_PENDAMPINGAN', checkLamaDitolak);
  dbSegar.close();
  const pd = await api(sSegar.base, adm.cookie, 'POST', '/api/pendampingan', {
    klien_id: klienId, jenis: 'Pendampingan.Pol', no_register: 'UJI-129/1',
    tgl_pendampingan: '2026-12-01', asal_permintaan: 'Polsek Uji',
  });
  cek('tambah pendampingan manual (Admin)', pd.status === 200 || pd.status === 201,
    `${pd.status} ${JSON.stringify(pd.body).slice(0, 200)}`);
  const daftar = await api(sSegar.base, adm.cookie, 'GET', '/api/pendampingan?page=1&limit=5');
  cek('daftar memuat 1 pendampingan Berjalan (hasil kosong)',
    daftar.body.total === 1 && daftar.body.rows[0].status === 'Berjalan'
    && daftar.body.rows[0].jenis_label === 'Pendampingan di Kepolisian');
  const pdId = daftar.body.rows[0].id;
  const detail = await api(sSegar.base, adm.cookie, 'GET', `/api/pendampingan/${pdId}`);
  cek('detail pendampingan + nama klien',
    detail.status === 200 && detail.body.klien_nama === 'Anak Uji Pendampingan');
  const profil = await api(sSegar.base, adm.cookie, 'GET', `/api/klien/${klienId}`);
  cek('Profil 360 memuat seksi pendampingan',
    profil.status === 200 && Array.isArray(profil.body.pendampingan)
    && profil.body.pendampingan.length === 1);
  const reg = await api(sSegar.base, adm.cookie, 'POST', '/api/registrasi', {
    jenis_masuk: 'PERMINTAAN_PENDAMPINGAN', pemohon: 'Polsek Uji',
  });
  cek('registrasi PERMINTAAN_PENDAMPINGAN diterima', reg.status === 200 && reg.body.ok === true,
    `${reg.status} ${JSON.stringify(reg.body).slice(0, 200)}`);
  const duplikat = await api(sSegar.base, adm.cookie, 'POST', '/api/pendampingan', {
    klien_id: klienId, jenis: 'Div.Pol', no_register: 'UJI-129/1',
  });
  cek('no register duplikat ditolak 409', duplikat.status === 409);
} finally {
  await sSegar.berhenti();
}

// ---------- Migrasi rebuild DB legacy ber-CHECK lama ----------
console.log('== Migrasi rebuild CHECK lama ==');
{
  const dbPath = path.join(dirSegar, 'data', 'monalisa.db');
  const db = bukaDb(dbPath);
  const bangunUlangLama = (tabel, ganti) => {
    const sql = satu(db, "SELECT sql FROM sqlite_master WHERE type='table' AND name=?", tabel);
    const kolom = db.prepare(`PRAGMA table_info(${tabel})`).all().map(r => r.name);
    const ddlBaru = ganti(sql).replace(new RegExp(`CREATE TABLE (IF NOT EXISTS )?${tabel}\\b`, 'i'), `CREATE TABLE ${tabel}_lama129`);
    db.exec('PRAGMA foreign_keys=OFF; PRAGMA legacy_alter_table=ON;');
    db.exec(ddlBaru);
    db.exec(`INSERT INTO ${tabel}_lama129 (${kolom.join(',')}) SELECT ${kolom.join(',')} FROM ${tabel}`);
    db.exec(`DROP TABLE ${tabel}`);
    db.exec(`ALTER TABLE ${tabel}_lama129 RENAME TO ${tabel}`);
    db.exec('PRAGMA legacy_alter_table=OFF; PRAGMA foreign_keys=ON;');
  };
  db.exec("UPDATE klien SET jenis_penyerahan=NULL WHERE nama='Anak Uji Pendampingan'");
  bangunUlangLama('klien', (sql) => sql.replace(
    "('LITMAS','PENDAMPINGAN','PUTUSAN_HAKIM','SK_PB','PELIMPAHAN')",
    "('LITMAS_PENDAMPINGAN','PUTUSAN_HAKIM','SK_PB','PELIMPAHAN')"));
  db.exec("UPDATE klien SET jenis_penyerahan='LITMAS_PENDAMPINGAN' WHERE nama='Anak Uji Pendampingan'");
  db.exec("UPDATE registrasi SET jenis_masuk='PERMINTAAN_LITMAS'");
  bangunUlangLama('registrasi', (sql) => sql.replace(
    "('PERMINTAAN_LITMAS','PERMINTAAN_PENDAMPINGAN','PENYERAHAN_PUTUSAN','SK_PB','PELIMPAHAN','POS_BAPAS')",
    "('PERMINTAAN_LITMAS','PENYERAHAN_PUTUSAN','SK_PB','PELIMPAHAN','POS_BAPAS')"));
  db.exec("UPDATE registrasi SET jenis_masuk='PERMINTAAN_LITMAS'");
  const jmlKlien = satu(db, 'SELECT COUNT(*) FROM klien');
  const jmlReg = satu(db, 'SELECT COUNT(*) FROM registrasi');
  db.close();
  sSegar = await jalankanServer(dirSegar);
  try {
    const db2 = bukaDb(dbPath, true);
    cek('rebuild klien: nilai lama -> LITMAS, baris utuh',
      satu(db2, "SELECT COUNT(*) FROM klien WHERE jenis_penyerahan='LITMAS_PENDAMPINGAN'") === 0
      && satu(db2, "SELECT COUNT(*) FROM klien WHERE jenis_penyerahan='LITMAS'") === 1
      && satu(db2, 'SELECT COUNT(*) FROM klien') === jmlKlien);
    cek('rebuild klien: CHECK baru memuat PENDAMPINGAN',
      String(satu(db2, "SELECT sql FROM sqlite_master WHERE type='table' AND name='klien'")).includes("'PENDAMPINGAN'"));
    cek('rebuild registrasi: baris utuh + CHECK baru',
      satu(db2, 'SELECT COUNT(*) FROM registrasi') === jmlReg
      && String(satu(db2, "SELECT sql FROM sqlite_master WHERE type='table' AND name='registrasi'")).includes("'PERMINTAAN_PENDAMPINGAN'"));
    cek('foreign_key_check bersih sesudah rebuild',
      db2.prepare('PRAGMA foreign_key_check').all().length === 0);
    db2.close();
    const adm = await login(sSegar.base, 'admin', 'admin123');
    const reg = await api(sSegar.base, adm.cookie, 'POST', '/api/registrasi', {
      jenis_masuk: 'PERMINTAAN_PENDAMPINGAN', pemohon: 'Polsek Uji 2',
    });
    cek('sesudah rebuild registrasi pendampingan tetap diterima', reg.status === 200 && reg.body.ok === true);
  } finally {
    await sSegar.berhenti();
  }
  rmSync(dirSegar, { recursive: true, force: true });
}

// ---------- DB terintegrasi + CSV pendampingan ----------
const dbTerintegrasi = process.env.MONALISA_DB_TERINTEGRASI
  || path.join(homedir(), 'workspace', 'monalisa-hp-test-v2', 'monalisa-terintegrasi.db');
const csvPendampingan = process.env.MONALISA_CSV_PENDAMPINGAN
  || path.join(homedir(), 'workspace', 'user', 'files', 'Database_Pendampingan_Klien__ALL__-_PendampinganALL.csv');
if (!existsSync(dbTerintegrasi) || !existsSync(csvPendampingan)) {
  console.log('== DB terintegrasi + CSV: DILEWATI (file tidak ada) ==');
  console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
  process.exit(gagal ? 1 : 0);
}
console.log('== DB terintegrasi: baseline ==');
const dirInt = buatSandbox(dbTerintegrasi);
const dbIntPath = path.join(dirInt, 'data', 'monalisa.db');
function dashboardCek(nama, d, harap) {
  cek(nama,
    d.totalKlien === harap.total && d.klienAktif === harap.aktif
    && d.klienBerakhir === harap.berakhir && d.klienBebasMurni === harap.bebas
    && d.klienBelumAktif === harap.belum && d.klienLitmasSaja === harap.litmasSaja,
    JSON.stringify({ total: d.totalKlien, aktif: d.klienAktif, berakhir: d.klienBerakhir, bebas: d.klienBebasMurni, belum: d.klienBelumAktif, litmasSaja: d.klienLitmasSaja }));
}
let sInt = await jalankanServer(dirInt);
try {
  const adm = await login(sInt.base, 'admin', 'admin123');
  const dash = await api(sInt.base, adm.cookie, 'GET', '/api/dashboard');
  dashboardCek('dashboard baseline 9.691/1.856/4.154/1.011/1.391/2.290', dash.body,
    { total: 9691, aktif: 1856, berakhir: 4154, bebas: 1011, belum: 1391, litmasSaja: 2290 });
} finally {
  await sInt.berhenti();
}
// Salinan termigrasi sebelum impor: untuk uji file keputusan.
const dbKeputusanPath = path.join(dirInt, 'data', 'keputusan.db');
cpSync(dbIntPath, dbKeputusanPath);

console.log('== Impor: dry-run + apply ==');
function impor(args) {
  const keluar = execFileSync('node', ['tools/impor-pendampingan.mjs', ...args],
    { cwd: akar, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  return JSON.parse(keluar);
}
const tinjauanPath = path.join(dirInt, 'data', 'tinjauan.csv');
const dry = impor(['--csv', csvPendampingan, '--db', dbIntPath, '--tinjauan', tinjauanPath, '--json']);
cek('dry-run: 679 siap, 560/239 otomatis, 34/17 manual, 85/58 baru',
  dry.siap === 679 && dry.otomatis.baris === 560 && dry.otomatis.anak === 239
  && dry.manual.baris === 34 && dry.manual.anak === 17
  && dry.klien_baru.baris === 85 && dry.klien_baru.anak === 58, JSON.stringify(dry).slice(0, 300));
cek('dry-run: 45 baris PK NULL / 7 nama (2 varian ejaan tidak digabung)',
  dry.pk_null.baris === 45 && Object.keys(dry.pk_null.nama).length === 7
  && dry.pk_null.nama['Muhammad Teguh Arief Wibowo'] === 5
  && dry.pk_null.nama['Yudhistira'] === 1);
cek('dry-run: 1 kosong dilewati, 1 tanggal rusak baris 163, 10 nama tgl-lahir-ganda, 0 duplikat',
  dry.kosong_dilewati === 1 && dry.tanggal_rusak.length === 1
  && dry.tanggal_rusak[0].baris === 163
  && dry.nama_tgl_lahir_ganda.length === 10
  && dry.duplikat_no_register.length === 0);
cek('dry-run: status 398 Selesai / 281 Berjalan, 64 file berita acara',
  dry.status.Selesai === 398 && dry.status.Berjalan === 281 && dry.file_berita_acara_terisi === 64);
cek('dry-run tidak menulis DB',
  satu(bukaDb(dbIntPath, true), 'SELECT COUNT(*) FROM pendampingan') === 0);
const barisTinjauan = readFileSync(tinjauanPath, 'utf8').trim().split(/\r?\n/);
cek('file tinjauan: header + 34 baris', barisTinjauan.length === 35, `dapat ${barisTinjauan.length}`);

const apply1 = impor(['--csv', csvPendampingan, '--db', dbIntPath, '--tinjauan', tinjauanPath, '--apply', '--json']);
cek('apply tanpa keputusan: 645 masuk, 58 klien baru, 34/17 ditahan',
  apply1.diterapkan.pendampingan_baru === 645 && apply1.diterapkan.klien_baru === 58
  && apply1.diterapkan.ditahan.baris === 34 && apply1.diterapkan.ditahan.anak === 17,
  JSON.stringify(apply1.diterapkan));
const apply2 = impor(['--csv', csvPendampingan, '--db', dbIntPath, '--tinjauan', tinjauanPath, '--apply', '--json']);
cek('apply ulang idempoten: 0 baris baru',
  apply2.diterapkan.pendampingan_baru === 0 && apply2.diterapkan.klien_baru === 0
  && apply2.diterapkan.sudah_ada === 645, JSON.stringify(apply2.diterapkan));
{
  const db = bukaDb(dbIntPath, true);
  cek('DB: 645 pendampingan (377 Selesai / 268 Berjalan), PK NULL 44, berita acara 60',
    satu(db, 'SELECT COUNT(*) FROM pendampingan') === 645
    && satu(db, "SELECT COUNT(*) FROM pendampingan WHERE status='Selesai'") === 377
    && satu(db, "SELECT COUNT(*) FROM pendampingan WHERE status='Berjalan'") === 268
    && satu(db, 'SELECT COUNT(*) FROM pendampingan WHERE pk_id IS NULL') === 44
    && satu(db, 'SELECT COUNT(*) FROM pendampingan WHERE file_berita_acara IS NOT NULL') === 60);
  cek('DB: total klien 9.749; 58 PENDAMPINGAN Anak/Registrasi/REG-/lama NULL; 0 nilai lama',
    satu(db, 'SELECT COUNT(*) FROM klien') === 9749
    && satu(db, "SELECT COUNT(*) FROM klien WHERE jenis_penyerahan='PENDAMPINGAN'") === 58
    && satu(db, "SELECT COUNT(*) FROM klien WHERE jenis_penyerahan='PENDAMPINGAN' AND kategori='Anak' AND status='Registrasi' AND no_register_lama IS NULL AND no_registrasi LIKE 'REG-%'") === 58
    && satu(db, "SELECT COUNT(*) FROM klien WHERE jenis_penyerahan='LITMAS_PENDAMPINGAN'") === 0);
  cek('ground-truth: baris 163 tgl pendampingan NULL',
    satu(db, "SELECT COUNT(*) FROM pendampingan pd JOIN klien k ON k.id=CAST(pd.klien_id AS INTEGER) WHERE k.nama LIKE '%Wifaqi%' AND pd.tgl_pendampingan IS NULL") === 1);
  cek('ground-truth: Almaliq (5 baris kelompok b) TIDAK diimpor tanpa keputusan',
    satu(db, "SELECT COUNT(*) FROM pendampingan pd JOIN klien k ON k.id=CAST(pd.klien_id AS INTEGER) WHERE k.nama LIKE '%Almaliq%'") === 0);
  // Semua no_register kelompok (b) di file tinjauan harus absen dari DB:
  // tidak ada penggabungan diam-diam (termasuk baris Rizy yang ditahan;
  // baris Rizy yang cocok persis nama+tgl lahir memang masuk jalur (a)).
  const PapaGt = require('papaparse');
  const tinjauanGt = PapaGt.parse(readFileSync(tinjauanPath, 'utf8'),
    { header: true, skipEmptyLines: true }).data;
  const noRegDitahan = tinjauanGt.map(r => r.no_register);
  const adaDitahan = db.prepare(
    `SELECT COUNT(*) c FROM pendampingan WHERE no_register IN (${noRegDitahan.map(() => '?').join(',')})`
  ).get(...noRegDitahan).c;
  cek('ground-truth: 34 no_register kelompok (b) absen dari DB',
    noRegDitahan.length === 34 && adaDitahan === 0, `absen-check dapat ${adaDitahan}`);
  db.close();
}
// Rekonsiliasi tidak membalik 58 klien baru dari Registrasi.
{
  const rek = JSON.parse(execFileSync('node',
    ['tools/rekonsiliasi-status.mjs', '--db', dbIntPath, '--json'],
    { cwd: akar, encoding: 'utf8' }));
  cek('rekonsiliasi: Litmas saja 2.290 + Bebas Murni 1.011 sama dengan dashboard',
    rek.litmas_saja === 2290 && rek.bebas_murni_di_dalam_berakhir === 1011,
    JSON.stringify({ litmas_saja: rek.litmas_saja, bebas: rek.bebas_murni_di_dalam_berakhir }));
  const db = bukaDb(dbIntPath, true);
  cek('58 klien baru tetap Registrasi sesudah rekonsiliasi dry-run',
    satu(db, "SELECT COUNT(*) FROM klien WHERE jenis_penyerahan='PENDAMPINGAN' AND status='Registrasi'") === 58);
  db.close();
}

// ---------- File keputusan contoh (gabung / buat_baru / lewati) ----------
console.log('== File keputusan ==');
{
  const Papa = require('papaparse');
  const tinjauan = Papa.parse(readFileSync(tinjauanPath, 'utf8'), { header: true, skipEmptyLines: true }).data;
  const perAnak = new Map();
  for (const r of tinjauan) {
    const kunci = `${r.nama}|${r.tgl_lahir_csv}`;
    if (!perAnak.has(kunci)) perAnak.set(kunci, []);
    perAnak.get(kunci).push(r);
  }
  const anak = [...perAnak.values()];
  cek('tinjauan: 17 anak kelompok (b)', anak.length === 17, `dapat ${anak.length}`);
  const keputusan = ['gabung', 'buat_baru', 'lewati'];
  const barisKeputusan = tinjauan.map(r => ({ ...r }));
  let barisMasukTambahan = 0, barisDitahan = 34;
  keputusan.forEach((k, i) => {
    for (const r of anak[i]) {
      const target = barisKeputusan.find(x => x.no_register === r.no_register);
      target.keputusan = k;
    }
    if (k !== 'lewati') barisMasukTambahan += anak[i].length;
    barisDitahan -= anak[i].length;
    if (k === 'lewati') barisDitahan += anak[i].length;
  });
  const keputusanPath = path.join(dirInt, 'data', 'keputusan.csv');
  writeFileSync(keputusanPath, Papa.unparse(barisKeputusan));
  const hasil = impor(['--csv', csvPendampingan, '--db', dbKeputusanPath,
    '--tinjauan', path.join(dirInt, 'data', 'tinjauan2.csv'),
    '--keputusan', keputusanPath, '--apply', '--json']);
  cek('keputusan gabung+buat_baru masuk, lewati+kosong ditahan',
    hasil.diterapkan.pendampingan_baru === 645 + barisMasukTambahan
    && hasil.diterapkan.klien_baru === 59
    && hasil.diterapkan.ditahan.baris === barisDitahan,
    JSON.stringify(hasil.diterapkan));
  // Keputusan bertentangan untuk anak yang sama: ditolak sebelum menulis.
  const dbKonflikPath = path.join(dirInt, 'data', 'konflik.db');
  cpSync(dbKeputusanPath, dbKonflikPath);
  const sebelum = satu(bukaDb(dbKonflikPath, true), 'SELECT COUNT(*) FROM pendampingan');
  const konflik = tinjauan.map(r => ({ ...r }));
  const anakMulti = anak.find(a => a.length > 1) || anak[0];
  konflik.find(x => x.no_register === anakMulti[0].no_register).keputusan = 'gabung';
  if (anakMulti.length > 1) {
    konflik.find(x => x.no_register === anakMulti[1].no_register).keputusan = 'lewati';
  } else {
    konflik[0].keputusan = 'keputusan_ngawur';
  }
  const konflikPath = path.join(dirInt, 'data', 'keputusan-konflik.csv');
  writeFileSync(konflikPath, Papa.unparse(konflik));
  let ditolak = false;
  try {
    impor(['--csv', csvPendampingan, '--db', dbKonflikPath,
      '--tinjauan', path.join(dirInt, 'data', 'tinjauan3.csv'),
      '--keputusan', konflikPath, '--apply', '--json']);
  } catch (e) { ditolak = true; }
  cek('keputusan bertentangan/tidak dikenal ditolak tanpa menulis',
    ditolak && satu(bukaDb(dbKonflikPath, true), 'SELECT COUNT(*) FROM pendampingan') === sebelum);
}

// ---------- Dashboard delta + hak akses per peran ----------
console.log('== Dashboard delta + per peran ==');
{
  const bcrypt = require('bcryptjs');
  const db = bukaDb(dbIntPath);
  const hash = bcrypt.hashSync('uji129pass', 4);
  const pkId = db.prepare("INSERT INTO users (username,password_hash,nama,peran,seksi) VALUES ('pk-uji129',?,'PK Uji 129','PK','BKA')").run(hash).lastInsertRowid;
  db.prepare("INSERT INTO users (username,password_hash,nama,peran,seksi) VALUES ('reg-uji129',?,'Registrasi Uji 129','KASUBSI_REGISTRASI','BKA')").run(hash);
  const tiga = db.prepare('SELECT id, klien_id FROM pendampingan ORDER BY id LIMIT 3').all();
  for (const r of tiga) db.prepare('UPDATE pendampingan SET pk_id=? WHERE id=?').run(Number(pkId), r.id);
  const luarId = satu(db, 'SELECT id FROM pendampingan WHERE pk_id IS NULL OR CAST(pk_id AS INTEGER) <> ? ORDER BY id LIMIT 1', Number(pkId));
  db.close();
  sInt = await jalankanServer(dirInt);
  try {
    const adm = await login(sInt.base, 'admin', 'admin123');
    const dash = await api(sInt.base, adm.cookie, 'GET', '/api/dashboard');
    dashboardCek('dashboard sesudah impor 9.749/1.856/4.154/1.011/1.449/2.290', dash.body,
      { total: 9749, aktif: 1856, berakhir: 4154, bebas: 1011, belum: 1449, litmasSaja: 2290 });
    const daftarAdm = await api(sInt.base, adm.cookie, 'GET', '/api/pendampingan?page=1&limit=5');
    cek('Admin melihat 645 pendampingan', daftarAdm.body.total === 645,
      `dapat ${daftarAdm.body.total}`);
    const pk = await login(sInt.base, 'pk-uji129', 'uji129pass');
    cek('login PK uji', pk.ok);
    const daftarPk = await api(sInt.base, pk.cookie, 'GET', '/api/pendampingan?page=1&limit=50');
    cek('PK hanya melihat pendampingan miliknya (3)',
      daftarPk.body.total === 3, `dapat ${daftarPk.body.total}`);
    const detailLuar = await api(sInt.base, pk.cookie, 'GET', `/api/pendampingan/${luarId}`);
    cek('detail pendampingan luar scope PK = 403', detailLuar.status === 403,
      `dapat ${detailLuar.status}`);
    const profilPk = await api(sInt.base, pk.cookie, 'GET', `/api/klien/${tiga[0].klien_id}`);
    cek('PK tertunjuk pendampingan boleh buka Profil 360 + seksi pendampingan',
      profilPk.status === 200 && Array.isArray(profilPk.body.pendampingan)
      && profilPk.body.pendampingan.length >= 1, `status ${profilPk.status}`);
    const buatPk = await api(sInt.base, pk.cookie, 'POST', '/api/pendampingan', {
      klien_id: tiga[0].klien_id, jenis: 'Pendampingan.Pol', no_register: 'UJI-129/PK',
    });
    cek('PK tambah pendampingan = 403', buatPk.status === 403, `dapat ${buatPk.status}`);
    const reg = await login(sInt.base, 'reg-uji129', 'uji129pass');
    const buatReg = await api(sInt.base, reg.cookie, 'POST', '/api/pendampingan', {
      klien_id: tiga[0].klien_id, jenis: 'Div.PN', no_register: 'UJI-129/REG',
      hasil: 'Diversi berhasil (uji)',
    });
    cek('Registrasi tambah pendampingan manual berhasil',
      buatReg.status === 200 || buatReg.status === 201,
      `${buatReg.status} ${JSON.stringify(buatReg.body).slice(0, 200)}`);
    const daftarReg = await api(sInt.base, reg.cookie, 'GET',
      '/api/pendampingan?page=1&limit=5&q=' + encodeURIComponent('UJI-129/REG'));
    cek('daftar Registrasi memuat baris manual baru (Selesai dari hasil)',
      daftarReg.body.total === 1 && daftarReg.body.rows[0].status === 'Selesai',
      `dapat ${daftarReg.body.total}`);
    // Arsip Admin TU: baris hilang dari daftar + detail non-admin.
    const arsip = await api(sInt.base, adm.cookie, 'POST', `/api/arsip/pendampingan/${tiga[1].id}`,
      { alasan: 'uji arsip v1.29' });
    cek('Admin mengarsipkan pendampingan', arsip.status === 200 && arsip.body.ok === true,
      `${arsip.status} ${JSON.stringify(arsip.body).slice(0, 200)}`);
    const daftarPk2 = await api(sInt.base, pk.cookie, 'GET', '/api/pendampingan?page=1&limit=50');
    cek('pendampingan terarsip tersaring dari daftar PK', daftarPk2.body.total === 2,
      `dapat ${daftarPk2.body.total}`);
    const detailArsip = await api(sInt.base, pk.cookie, 'GET', `/api/pendampingan/${tiga[1].id}`);
    cek('detail terarsip untuk non-admin = 404', detailArsip.status === 404,
      `dapat ${detailArsip.status}`);
  } finally {
    await sInt.berhenti();
  }
}
rmSync(dirInt, { recursive: true, force: true });
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
