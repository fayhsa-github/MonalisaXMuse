// v5.03 — Ubah Assign Layanan koreksi sejenis sesudah
// berjalan (Fayhsa 31 Des 2026 14:32 WIB): Litmas PB antre
// Sidang TPP, PK sudah ditunjuk, simpan perbaikan data
// dengan jenis yang sama ditolak seolah jenisnya diganti.
// Koreksi sejenis kini boleh; mengganti jenis tetap 409.
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
const require = createRequire(import.meta.url);
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + String(i).slice(0, 400))); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v5.07', /APP_VERSION = 'v\d+\.\d+'/.test(app));
cek('server: koreksi sejenis dikenali jenis+program sama',
  server.includes('const koreksiSejenisV502 =')
  && server.includes('jenisKedudukanLayanan(jenisLayanan, program, isLitmas) === ked.jenis'));
cek('server: gerbang berjalan hanya untuk ganti jenis',
  server.includes('if (!koreksiSejenisV502 && tugasAda)')
  && server.includes('if (!koreksiSejenisV502 && litmasLama)')
  && server.includes("if (!koreksiSejenisV502 && regTertaut"));
cek('server: koreksi sejenis tidak membersihkan artefak',
  server.includes('if (!koreksiSejenisV502) catatanArtefak.push(...bersihkanCatatanKerjaLama'));
cek('UI modal: data sejenis tetap bisa diperbaiki',
  app.includes('Memperbaiki data dengan jenis layanan yang sama tetap bisa'));

const tidur = ms => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v502-'));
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
const port = 35502 + Math.floor(Math.random() * 200);
const env = { ...process.env, PORT: String(port),
  SESSION_SECRET: 'uji-v502-rahasia-sandbox' };
delete env.FONNTE_TOKEN; delete env.MONALISA_CONFIG_INSTANSI;
delete env.MONALISA_MODE_SIMULASI;
const anak = spawn('node', ['server.js'],
  { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
let log = ''; anak.stdout.on('data', d => { log += d; });
anak.stderr.on('data', d => { log += d; });
const base = `http://localhost:${port}`;
try {
  for (let i = 0; i < 160; i++) {
    if (anak.exitCode !== null) throw new Error('server mati ' + log.slice(-1200));
    try { const r = await fetch(base + '/'); if (r.ok) break; } catch {}
    await tidur(500);
  }
  await tidur(300);
  const mentah = async pw => {
    const r = await fetch(base + '/api/login', { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: pw }) });
    return { ok: r.ok,
      cookie: (r.headers.getSetCookie ? r.headers.getSetCookie()
        : [r.headers.get('set-cookie') || ''])
        .map(c => String(c).split(';')[0]).join('; '),
      body: await r.json().catch(() => ({})) };
  };
  let admin = await mentah('admin123');
  if (!admin.ok) admin = await mentah('admin123X1');
  if (admin.ok && admin.body.user?.must_change_password) {
    const lama = (await mentah('admin123')).ok ? 'admin123' : 'admin123X1';
    await fetch(base + '/api/change-password', { method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: admin.cookie },
      body: JSON.stringify({ lama, baru: 'admin123X1' }) });
    admin = await mentah('admin123X1');
  }
  cek('login Admin sandbox', admin.ok, JSON.stringify(admin.body).slice(0, 200));

  // Fixture: Litmas PB sudah berjalan — PK ditunjuk (tugas),
  // alur lewat tahap assign, Litmas antre Sidang TPP.
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.exec('PRAGMA busy_timeout = 5000'); // v5.33 sisi test sama server
  const adminId = db.prepare("SELECT id FROM users WHERE username='admin'").get().id;
  const klienId = db.prepare(`INSERT INTO klien
    (no_registrasi,nama,kategori,jenis_kelamin,status,jenis_program)
    VALUES ('0001/DW/XII/2026','Klien Uji V502','Dewasa','L','Aktif','PB')`)
    .run().lastInsertRowid;
  const kedId = db.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,status,pk_id,created_at)
    VALUES (?,'PASCA_AJUDIKASI','Litmas PB','PB','2026-12-08','Aktif',?,datetime('now','localtime'))`)
    .run(klienId, adminId).lastInsertRowid;
  const litmasId = db.prepare(`INSERT INTO litmas
    (klien_id,no_permintaan,pemohon,tgl_permintaan,deadline,pk_id,status,
     jenis_litmas,tgl_diterima,created_at)
    VALUES (?,'426/Lit.PB/08/XII/2026','Lapas Uji','2026-12-08','2026-12-16',?,
     'Antrean Sidang TPP','PB','2026-12-08',datetime('now','localtime'))`)
    .run(klienId, adminId).lastInsertRowid;
  const alurId = db.prepare(`INSERT INTO alur_kasus
    (klien_id,kedudukan_id,litmas_id,jenis_usulan,tahap,status,pk_id)
    VALUES (?,?,?,'PB','SIDANG_TPP','BERJALAN',?)`)
    .run(klienId, kedId, litmasId, adminId).lastInsertRowid;
  db.prepare(`INSERT INTO tugas_pk
    (pk_id,klien_id,kedudukan_id,litmas_id,alur_id,jenis_tugas,deskripsi,status)
    VALUES (?,?,?,?,?,'Litmas','Laksanakan Litmas PB','DIPROSES')`)
    .run(adminId, klienId, kedId, litmasId, alurId);
  db.close();

  const put = async body => {
    const r = await fetch(`${base}/api/klien/${klienId}/layanan/${kedId}`,
      { method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: admin.cookie },
        body: JSON.stringify(body) });
    return { status: r.status, ok: r.ok,
      body: await r.json().catch(() => ({})) };
  };
  // Koreksi sejenis: nomor register + pemohon diperbaiki.
  const koreksi = await put({ jenis_layanan: 'Litmas PB',
    tgl_mulai: '2026-12-08', pemohon: 'Lapas Kelas IIA Uji',
    no_register_layanan: '428/Lit.PB/08/XII/2026',
    tgl_mulai_ditahan: '2023-07-03', tgl_duapertiga: '2027-08-17',
    tgl_ekspirasi: '2030-04-24' });
  cek('koreksi sejenis sesudah PK ditunjuk diterima 200',
    koreksi.ok, JSON.stringify(koreksi).slice(0, 300));
  const db2 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'),
    { readOnly: true });
  const lit = db2.prepare('SELECT * FROM litmas WHERE id=?').get(litmasId);
  cek('nomor register + pemohon Litmas terperbaiki, status utuh',
    lit.no_permintaan === '428/Lit.PB/08/XII/2026'
    && lit.pemohon === 'Lapas Kelas IIA Uji'
    && lit.status === 'Antrean Sidang TPP',
    JSON.stringify(lit).slice(0, 300));
  const ked = db2.prepare('SELECT * FROM kedudukan_hukum WHERE id=?').get(kedId);
  cek('kedudukan tetap Litmas PB Aktif + tahapan pidana tersimpan',
    ked.jenis === 'Litmas PB' && ked.program === 'PB'
    && ked.status === 'Aktif' && ked.tgl_duapertiga === '2027-08-17',
    JSON.stringify(ked).slice(0, 300));
  const alur = db2.prepare('SELECT * FROM alur_kasus WHERE id=?').get(alurId);
  cek('tahap alur tidak mundur dari SIDANG_TPP',
    alur.tahap === 'SIDANG_TPP', JSON.stringify(alur).slice(0, 200));
  db2.close();
  // Ganti jenis sesudah berjalan tetap ditolak.
  const ganti = await put({ jenis_layanan: 'Litmas CB',
    tgl_mulai: '2026-12-08', pemohon: 'Lapas Kelas IIA Uji' });
  cek('ganti jenis sesudah berjalan tetap ditolak 409',
    ganti.status === 409
    && String(ganti.body.error || '').includes('tidak bisa diubah'),
    JSON.stringify(ganti).slice(0, 300));
} catch (e) { console.log('GALAT', e.message);
  console.log(log.slice(-2500)); gagal++;
} finally {
  anak.kill('SIGTERM');
  const b = Date.now() + 10000;
  while (anak.exitCode === null && Date.now() < b) await tidur(200);
  if (anak.exitCode === null) anak.kill('SIGKILL');
}
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
