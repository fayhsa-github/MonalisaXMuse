// v4.27 — asesmen per layanan satu saja + simpan/final per
// instrumen + TTD klien sekali. Kata Fayhsa 29 Des 2026
// 11:47-11:49 WIB, screenshot dua baris Litmas PB sama.
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const lib427 = require('../lib/asesmen-satu-layanan-v427.js');
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama
    + (ok ? '' : ' ' + String(info).slice(0, 300))); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.50', app.includes("APP_VERSION = 'v4.71'"));
const dedupe = lib427.terbaruPerLayananV427([
  { id: 2, kedudukan_id: 9 }, { id: 1, kedudukan_id: 9 },
  { id: 3, kedudukan_id: 10 }]);
cek('lib satu terbaru per layanan + dobel lama terhitung',
  dedupe.length === 2 && dedupe.find(x => x.kedudukan_id === 9).id === 2
  && dedupe.find(x => x.kedudukan_id === 9).jumlah_dobel_lama === 1);
cek('tombol baru hanya layanan belum asesmen',
  app.includes('layananBelum427') && app.includes("'+ Asesmen Layanan Lain'"));
cek('simpan/final per instrumen + TTD sekali di klien',
  app.includes("submitAsesmen('${ins}')")
  && app.includes("finalisasiAsesmenV427('${ins}')")
  && app.includes('sekali untuk 3 instrumen')
  && server.includes('asesmen_instrumen_status')
  && server.includes('asesmen_riwayat_perubahan'));
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v427-'));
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
  const port = 35800 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v420' };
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


console.log('== Sandbox kasus screenshot ==');
const dir = buatSandbox();
const sv = await jalankan(dir);
try {
  const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
  cek('login PK', pk.ok);
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.exec('PRAGMA busy_timeout=10000');
  const kid = Number(db.prepare(`INSERT INTO klien
    (nama,kategori,jenis_kelamin,tgl_lahir,alamat,no_registrasi,jenis_program,pk_id)
    VALUES (?,?,?,?,?,?,?,?)`).run('Klien Uji 427', 'Dewasa', 'L',
    '1990-05-01', 'Jl Uji 427', 'UJI427-1', 'PB', pk.id).lastInsertRowid);
  const kedId = Number(db.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,status,pk_id)
    VALUES (?,?,?,?,?,?,?)`).run(kid, 'PASCA_AJUDIKASI', 'Litmas PB',
    'PB', '2026-12-29', 'Aktif', pk.id).lastInsertRowid);
  // Dua baris dobel lama persis screenshot (tidak dihapus):
  // database lama dobel membuat indeks unik v4.27 dilewati,
  // disimulasikan dengan melepas indeks di sandbox.
  db.exec('DROP INDEX IF EXISTS uq_asesmen_satu_layanan_v427');
  const sisip = (jawaban) => Number(db.prepare(`INSERT INTO asesmen_klien
    (klien_id,kedudukan_id,petugas_id,tgl_pelaksanaan,jawaban_json,hasil_json)
    VALUES (?,?,?,?,?,?)`).run(kid, kedId, pk.id, '2026-12-29',
    JSON.stringify(jawaban), '{}').lastInsertRowid);
  const idLama = sisip({ rriA: Array(10).fill(0) });
  const idBaru = sisip({ rriA: [1,0,0,0,0,0,0,0,0,0] });
  db.close();

  const daftar1 = await api(sv.base, pk.cookie, 'GET', `/api/klien/${kid}/asesmen`);
  cek('daftar tampil satu terbaru, dobel lama terhitung',
    daftar1.ok && daftar1.json.daftar.length === 1
    && daftar1.json.daftar[0].id === idBaru
    && daftar1.json.daftar[0].jumlah_dobel_lama === 1, daftar1.teks);

  // v4.67 isian mandatori semua: payload uji dilengkapi
  // (B/C/D + B.1/B.2 dijawab) agar maksud uji v4.27 tetap.
  const jawabanRri = { rriA: Array(10).fill(1), rriB: Array(4).fill(0),
    rriC: Array(3).fill(0), rriD: Array(3).fill(0),
    krim: Array(30).fill(null), krimB1: Array(9).fill(0),
    krimB2: Array(9).fill(0), ispn: Array(31).fill(null),
    ispnTp: Array(4).fill(null) };
  const simpanRri = await api(sv.base, pk.cookie, 'POST',
    `/api/klien/${kid}/asesmen`,
    { kedudukan_id: kedId, instrumen: 'RRI', jawaban: jawabanRri, demografi: {} });
  cek('POST simpan ulang RRI memperbarui baris sama, bukan dobel',
    simpanRri.ok && simpanRri.json.asesmen.id === idBaru
    && simpanRri.json.diperbarui_satu_layanan === true, simpanRri.teks);

  const db2 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db2.exec('PRAGMA busy_timeout=10000');
  const jml = db2.prepare('SELECT COUNT(*) c FROM asesmen_klien WHERE kedudukan_id=?').get(kedId).c;
  const riw = db2.prepare('SELECT COUNT(*) c FROM asesmen_riwayat_perubahan WHERE asesmen_id=?').get(idBaru).c;
  db2.close();
  cek('baris tetap 2 lama (tidak dihapus), riwayat perubahan tercatat',
    jml === 2 && riw >= 1, `jml=${jml} riw=${riw} lama=${idLama}`);

  // TTD sekali dipakai tiga instrumen.
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=';
  const ttd1 = await api(sv.base, pk.cookie, 'POST',
    `/api/asesmen/${idBaru}/ttd-klien`, { data_url: png, instrumen: 'RRI' });
  const st = ttd1.json.asesmen.instrumen_status;
  cek('TTD sekali: RRI/Kriminogenik/ISPN semua sudah TTD',
    ttd1.ok && st.rri.ada_ttd_klien && st.kriminogenik.ada_ttd_klien
    && st.ispn.ada_ttd_klien, ttd1.teks);
  const ttd2 = await api(sv.base, pk.cookie, 'POST',
    `/api/asesmen/${idBaru}/ttd-klien`, { data_url: png, instrumen: 'ISPN' });
  cek('TTD ulang instrumen lain: sudah TTD, tidak diganti',
    ttd2.ok && ttd2.json.sudah_ttd === true, ttd2.teks);

  // Final RRI saja: RRI terkunci, Kriminogenik masih bisa simpan.
  const fin = await api(sv.base, pk.cookie, 'POST',
    `/api/asesmen/${idBaru}/finalisasi`, { instrumen: 'RRI' });
  cek('finalisasi RRI saja',
    fin.ok && fin.json.asesmen.instrumen_status.rri.final
    && !fin.json.asesmen.instrumen_status.kriminogenik.final
    && !fin.json.asesmen.final, fin.teks);
  const ubahRri = await api(sv.base, pk.cookie, 'PUT',
    `/api/asesmen/${idBaru}`,
    { instrumen: 'RRI', jawaban: jawabanRri, demografi: {} });
  cek('ubah RRI final ditolak 409 terkunci', ubahRri.status === 409, ubahRri.teks);
  const jawabanKrim = { ...jawabanRri, krim: Array(30).fill(0) };
  const simpanKrim = await api(sv.base, pk.cookie, 'PUT',
    `/api/asesmen/${idBaru}`,
    { instrumen: 'KRIMINOGENIK', jawaban: jawabanKrim, demografi: {} });
  cek('simpan Kriminogenik sesudah RRI final tetap jalan, RRI utuh',
    simpanKrim.ok
    && simpanKrim.json.asesmen.jawaban.rriA.every(v => v === 1)
    && simpanKrim.json.asesmen.hasil.krim.terjawab === 30, simpanKrim.teks);
  const dok = await api(sv.base, pk.cookie, 'GET',
    `/api/asesmen/${idBaru}/dokumen?instrumen=rri`);
  cek('dokumen RRI final tetap bisa dilihat', dok.ok, dok.teks.slice(0, 200));
  cek('TTD klien tidak di dokumen RRI',
    !dok.teks.includes('Narapidana/Klien Pemasyarakatan,'));
  const dokConsent = await api(sv.base, pk.cookie, 'GET',
    `/api/asesmen/${idBaru}/dokumen?instrumen=persetujuan`);
  cek('TTD klien hanya di Lembar Persetujuan',
    dokConsent.ok && dokConsent.teks.includes('Narapidana/Klien Pemasyarakatan,')
    && dokConsent.teks.includes('alt="Tanda tangan klien"'), dokConsent.teks.slice(0, 200));
} finally {
  await sv.berhenti();
}
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
