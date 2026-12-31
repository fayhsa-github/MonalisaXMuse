// v4.95 — nomor surat keluar Litmas hanya sesudah keputusan
// Sidang TPP (Fayhsa 31 Des 2026 12:36 WIB): antrean lama
// sebelum keputusan tidak tampil ke operator, nomor tidak
// dapat diterbitkan (tidak terbakar), pemberitahuan PK
// ditahan; sesudah keputusan tercatat nomor terbit +
// pemberitahuan tampil.
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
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
cek('APP_VERSION v4.96', app.includes("APP_VERSION = 'v5.27'"));
cek('gerbang penerbitan nomor di server',
  server.includes('Nomor Surat Keluar Penelitian Kemasyarakatan diterbitkan sesudah keputusan Sidang TPP tercatat'));
cek('antrean + pemberitahuan ditahan sebelum keputusan',
  server.includes('antreanSiap') && server.includes('notifikasiTampilV495'));
cek('keputusan berlaku baris sidang terakhir',
  server.includes("ORDER BY id DESC LIMIT 1`).get(sid(litmasId), sid(litmasId));\n    return !!sk"));

const tidur = ms => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v495-'));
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
const port = 35495 + Math.floor(Math.random() * 200);
const env = { ...process.env, PORT: String(port),
  SESSION_SECRET: 'uji-v495-rahasia-sandbox' };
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
  const login = async (username, password) => {
    const mentah = async pw => {
      const r = await fetch(base + '/api/login', { method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password: pw }) });
      return { ok: r.ok,
        cookie: (r.headers.getSetCookie ? r.headers.getSetCookie() : [])
          .map(c => String(c).split(';')[0]).join('; '),
        body: await r.json().catch(() => ({})) };
    };
    let h = await mentah(password);
    if (!h.ok) h = await mentah(password + 'X1');
    if (h.ok && h.body.user?.must_change_password) {
      const lama = (await mentah(password)).ok ? password : password + 'X1';
      await fetch(base + '/api/change-password', { method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: h.cookie },
        body: JSON.stringify({ lama, baru: password + 'X1' }) });
      h = await mentah(password + 'X1');
    }
    return h;
  };
  const admin = await login('admin', 'admin123');
  cek('login Admin sandbox', admin.ok, JSON.stringify(admin.body).slice(0, 200));
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.exec('PRAGMA busy_timeout=10000');
  const adminId = db.prepare("SELECT id FROM users WHERE username='admin'").get().id;
  const klienId = Number(db.prepare(`INSERT INTO klien
    (nama,kategori,jenis_kelamin,tgl_lahir,alamat,no_registrasi,jenis_program,status)
    VALUES ('Contoh495 Klien','Dewasa','L','1990-05-01','Jl Uji 495','UJI495-A','PB','Aktif')`)
    .run().lastInsertRowid);
  const litmasId = Number(db.prepare(`INSERT INTO litmas
    (klien_id,jenis_litmas,status,tgl_permintaan,tgl_registrasi,pemohon,no_permintaan,pk_id)
    VALUES (?,'PB','Diproses','2026-12-20','2026-12-20','Lapas Contoh','LIT495-A',?)`)
    .run(klienId, adminId).lastInsertRowid);
  const sidangId = Number(db.prepare(
    "INSERT INTO sidang_tpp (tanggal,status) VALUES ('2026-12-31','Terjadwal')")
    .run().lastInsertRowid);
  const pesertaId = Number(db.prepare(`INSERT INTO sidang_klien
    (sidang_id,litmas_id,klien_id,keputusan) VALUES (?,?,?,'Diajukan')`)
    .run(sidangId, litmasId, klienId).lastInsertRowid);
  // Antrean + pemberitahuan lama terbentuk sebelum keputusan.
  const permintaanId = Number(db.prepare(`INSERT INTO permintaan_nomor_surat
    (litmas_id,pk_id) VALUES (?,?)`).run(litmasId, adminId).lastInsertRowid);
  db.prepare(`INSERT INTO notifikasi_sistem
    (user_id,jenis,judul,isi,ref_tabel,ref_id) VALUES (?,?,?,?,?,?)`)
    .run(adminId, 'NOMOR_SURAT_KELUAR',
      'Nomor Surat Keluar Penelitian Kemasyarakatan Anda telah diterbitkan',
      'Contoh495 pemberitahuan lama', 'permintaan_nomor_surat', permintaanId);
  const jenisId = db.prepare(`SELECT id FROM jenis_surat
    WHERE buku='KELUAR' AND kode='PK.07.01' AND aktif=1`).get()?.id;
  db.close();
  const ambil = async (jalur, opsi = {}) => {
    const r = await fetch(base + jalur, { ...opsi,
      headers: { 'Content-Type': 'application/json',
        Cookie: admin.cookie, ...(opsi.headers || {}) } });
    return { status: r.status, ok: r.ok,
      body: await r.json().catch(() => ({})) };
  };
  const bukuSebelum = await ambil('/api/surat-keluar?tahun=2026');
  cek('antrean sebelum keputusan tidak tampil ke operator',
    !(bukuSebelum.body.antrean || []).some(p => p.id === permintaanId),
    JSON.stringify(bukuSebelum.body.antrean));
  const badgeSebelum = await ambil('/api/surat-keluar/badge');
  cek('badge antrean sebelum keputusan nol untuk antrean ini',
    badgeSebelum.body.menunggu === 0, JSON.stringify(badgeSebelum.body));
  const terbitSebelum = await ambil(
    `/api/permintaan-nomor/${permintaanId}/keluarkan`,
    { method: 'POST', body: JSON.stringify(
      { jenis_id: jenisId, tanggal_surat: '2026-12-31' }) });
  cek('nomor ditolak diterbitkan sebelum keputusan Sidang TPP',
    terbitSebelum.status === 409
    && /sesudah keputusan Sidang TPP/.test(terbitSebelum.body.error || ''),
    JSON.stringify(terbitSebelum));
  const notifSebelum = await ambil('/api/notifikasi');
  cek('pemberitahuan lama ditahan sebelum keputusan',
    !(notifSebelum.body.rows || []).some(r =>
      r.jenis === 'NOMOR_SURAT_KELUAR'),
    JSON.stringify(notifSebelum.body.rows));
  const badgeNotifSebelum = await ambil('/api/notifikasi/badge');
  cek('badge pemberitahuan tidak menghitung yang ditahan',
    badgeNotifSebelum.body.belum_dibaca === 0,
    JSON.stringify(badgeNotifSebelum.body));

  // Keputusan Sidang TPP tercatat -> antrean tampil, nomor
  // terbit urut pertama (penolakan tadi tidak membakar nomor),
  // pemberitahuan tampil.
  const db2 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db2.exec('PRAGMA busy_timeout=10000');
  db2.prepare("UPDATE sidang_klien SET keputusan='Disetujui' WHERE id=?")
    .run(pesertaId);
  db2.close();
  const bukuSesudah = await ambil('/api/surat-keluar?tahun=2026');
  cek('antrean tampil sesudah keputusan tercatat',
    (bukuSesudah.body.antrean || []).some(p => p.id === permintaanId),
    JSON.stringify(bukuSesudah.body.antrean));
  const terbitSesudah = await ambil(
    `/api/permintaan-nomor/${permintaanId}/keluarkan`,
    { method: 'POST', body: JSON.stringify(
      { jenis_id: jenisId, tanggal_surat: '2026-12-31' }) });
  cek('nomor terbit sesudah keputusan, urut tidak terbakar penolakan',
    terbitSesudah.ok && /\/PK\.07\.01\/1\/2026$/.test(terbitSesudah.body.nomor || ''),
    JSON.stringify(terbitSesudah));
  const notifSesudah = await ambil('/api/notifikasi');
  cek('pemberitahuan tampil sesudah keputusan + nomor terbit',
    (notifSesudah.body.rows || []).filter(r =>
      r.jenis === 'NOMOR_SURAT_KELUAR').length >= 2,
    JSON.stringify(notifSesudah.body.rows));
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
