// Uji v4.04 — modal bukti ringkas berlabel pendek grid
// sejajar + Perencanaan & Surat Perintah view saja sesudah
// diisi dan nomor terbit (Fayhsa 29 Des 2026 08:32 WIB).
// Statis + sandbox server, tanpa Playwright.
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const mobile = readFileSync('../monalisa-mobile/App.js', 'utf8');


console.log('== Versi + statis ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); } catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.50', app.includes("const APP_VERSION = 'v4.94';"));
cek('menu Klien Bimbingan web PK', app.includes("'klien-bimbingan', 'Klien Bimbingan'")
  && app.includes('renderKlienBimbinganV404'));
cek('Tugas Saya web lingkup jangka pendek',
  app.includes('/api/tugas?lingkup=tugas-saya'));
cek('server klasifikasi + endpoint caseload',
  server.includes('kelompokTugasV404')
  && server.includes("app.get('/api/klien-bimbingan'")
  && server.includes("app.get('/api/mobile/v1/klien-bimbingan'"));
cek('mobile tab Bimbingan', mobile.includes("'Bimbingan'"));

// ---------- sandbox ----------
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v401-'));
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


console.log('== Sandbox ==');
const dir = buatSandbox();
const sv = await jalankan(dir);
try {
  const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
  const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
  cek('login PK/register', pk.ok && reg.ok);
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.exec('PRAGMA busy_timeout=10000');
  const hariIni = db.prepare("SELECT date('now','localtime') d").get().d;
  const geser = (n) => db.prepare('SELECT date(?, ? || ? || ?) d')
    .get(hariIni, n < 0 ? '-' : '+', Math.abs(n), ' days').d;
  const buatKlien = (nama, noregLama, akhir) => Number(db.prepare(
    `INSERT INTO klien (nama,kategori,jenis_kelamin,tgl_lahir,alamat,
      no_registrasi,no_register_lama,jenis_program,pk_id,tgl_mulai,tgl_akhir,status)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).run(nama,'Dewasa','L','1990-05-01',
     'Jl Uji 404', noregLama, noregLama, 'PB', pk.id, geser(-90), akhir,
     'Aktif').lastInsertRowid);
  // Klien PB wajib lapor jauh (terakhir kemarin -> berikut +1 bln)
  const kJauh = buatKlien('Uji 404 Jauh','PB.4041', geser(180));
  const kedJauh = Number(db.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,tgl_akhir,status,pk_id)
    VALUES (?,?,?,?,?,?,?,?)`).run(kJauh,'PASCA_AJUDIKASI',
    'Pembimbingan PB','PB',geser(-90),geser(180),'Aktif',pk.id).lastInsertRowid);
  db.prepare(`INSERT INTO jadwal (klien_id,jenis,tanggal,status)
    VALUES (?,?,?,?)`).run(kJauh,'Wajib Lapor',geser(-1),'Hadir');
  const tJauh = Number(db.prepare(`INSERT INTO tugas_pk
    (pk_id,klien_id,kedudukan_id,jenis_tugas,status) VALUES (?,?,?,?,?)`)
    .run(pk.id,kJauh,kedJauh,'Mulai Pembimbingan PB','DIPROSES').lastInsertRowid);
  // Klien PB wajib lapor jatuh tempo (terakhir 1 bln lalu -> berikut kini)
  const kTempo = buatKlien('Uji 404 Tempo','PB.4042', geser(5));
  const kedTempo = Number(db.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,tgl_akhir,status,pk_id)
    VALUES (?,?,?,?,?,?,?,?)`).run(kTempo,'PASCA_AJUDIKASI',
    'Pembimbingan PB','PB',geser(-90),geser(5),'Aktif',pk.id).lastInsertRowid);
  db.prepare(`INSERT INTO jadwal (klien_id,jenis,tanggal,status)
    VALUES (?,?,?,?)`).run(kTempo,'Wajib Lapor',geser(-31),'Hadir');
  const tTempo = Number(db.prepare(`INSERT INTO tugas_pk
    (pk_id,klien_id,kedudukan_id,jenis_tugas,status) VALUES (?,?,?,?,?)`)
    .run(pk.id,kTempo,kedTempo,'Mulai Pembimbingan PB','DIPROSES').lastInsertRowid);
  // Tugas Litmas jangka pendek
  const kLit = buatKlien('Uji 404 Litmas','PB.4043', geser(180));
  const litId = Number(db.prepare(`INSERT INTO litmas
    (klien_id,jenis_litmas,deadline,status,tgl_registrasi,pemohon,pk_id,no_permintaan)
    VALUES (?,?,?,?,?,?,?,?)`).run(kLit,'PB',geser(7),'Diproses',hariIni,
    'Lapas Uji',pk.id,'UJI/404').lastInsertRowid);
  const tLit = Number(db.prepare(`INSERT INTO tugas_pk
    (pk_id,klien_id,litmas_id,jenis_tugas,status) VALUES (?,?,?,?,?)`)
    .run(pk.id,kLit,litId,'Laksanakan Litmas PB','DIPROSES').lastInsertRowid);
  db.close();

  const semua = await api(sv.base, pk.cookie, 'GET', '/api/tugas?limit=200');
  const rowsSemua = semua.json.rows || [];
  cek('data tugas tidak dihapus (semua tetap ada)',
    [tJauh,tTempo,tLit].every(id => rowsSemua.some(x=>Number(x.id)===id)),
    JSON.stringify(rowsSemua.map(x=>x.id)));
  const saya = await api(sv.base, pk.cookie, 'GET',
    '/api/tugas?lingkup=tugas-saya&limit=200');
  const rowsSaya = saya.json.rows || [];
  cek('Pembimbingan jauh tidak di Tugas Saya',
    !rowsSaya.some(x=>Number(x.id)===tJauh));
  cek('wajib lapor jatuh tempo muncul di Tugas Saya',
    rowsSaya.some(x=>Number(x.id)===tTempo
      && x.wajib_lapor_jatuh_tempo));
  cek('Litmas jangka pendek di Tugas Saya',
    rowsSaya.some(x=>Number(x.id)===tLit
      && x.kelompok_tugas==='JANGKA_PENDEK'));

  const kb = await api(sv.base, pk.cookie, 'GET', '/api/klien-bimbingan');
  const daftar = kb.json.klien || [];
  cek('Klien Bimbingan caseload Aktif sendiri',
    kb.ok && daftar.some(k=>Number(k.id)===kJauh)
    && daftar.some(k=>Number(k.id)===kTempo), kb.teks.slice(0,300));
  const barisTempo = daftar.find(k=>Number(k.id)===kTempo) || {};
  cek('H-7 + wajib lapor berikut tampil',
    barisTempo.h7_pengakhiran === true
    && !!barisTempo.wajib_lapor_berikut
    && !!barisTempo.wajib_lapor_jatuh_tempo,
    JSON.stringify(barisTempo));
  const kbReg = await api(sv.base, reg.cookie, 'GET', '/api/klien-bimbingan');
  cek('non-PK ditolak Klien Bimbingan', kbReg.status === 403);
} finally { await sv.berhenti(); }

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
