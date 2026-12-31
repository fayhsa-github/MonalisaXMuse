// v4.89 — bukti pelaksanaan tugas ke korban, Litmas saja,
// tidak mandatori (Fayhsa 31 Des 2026 11:01 WIB): slot
// Foto Korban web + Mobile, checklist/tahap opsional,
// gerbang draft/anev tidak berubah.
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
const require = createRequire(import.meta.url);
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + String(i).slice(0, 400))); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const mobile = readFileSync('../monalisa-mobile/App.js', 'utf8');
for (const f of ['public/app.js', 'server.js', 'lib/bukti-dua-tahap-v418.js', 'lib/mobile-v364.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.90', app.includes("APP_VERSION = 'v4.90'"));
const { tahapBuktiV418, kekuranganTahapV418 } = require('../lib/bukti-dua-tahap-v418.js');
const lengkapTanpaKorban = tahapBuktiV418({ fotoKlien: 1, suratKlien: 1, suratPenjamin: 1 });
cek('tanpa korban tahap selesai, kekurangan kosong (tidak mandatori)',
  lengkapTanpaKorban.every(t => t.selesai) && kekuranganTahapV418(lengkapTanpaKorban).length === 0
  && lengkapTanpaKorban[1].diminta.includes('foto korban'));
const limpahTanpaKorban = tahapBuktiV418({ limpah: 1, fotoPenjamin: 1, suratPenjamin: 1 });
cek('limpahan tanpa korban tetap selesai',
  limpahTanpaKorban.length === 1 && limpahTanpaKorban[0].selesai === 1);
const denganKorban = tahapBuktiV418({ fotoKlien: 1, suratKlien: 1, suratPenjamin: 1, fotoKorban: 1 });
cek('dengan korban item selesai + tidak lagi diminta',
  denganKorban[1].items.find(i => i.kode === 'FOTO_KORBAN').selesai === 1
  && !denganKorban[1].diminta.includes('foto korban'));
const mob = require('../lib/mobile-v364.js');
cek('peta jenis bukti mobile korban',
  mob.jenisBuktiMobileV364('korban', true) === 'Foto Korban'
  && mob.jenisBuktiMobileV364('Foto Korban', true) === 'Foto Korban');
cek('web slot + checklist korban tidak wajib',
  app.includes("slotFotoKoordinatV270(t, 'foto_korban', 'Foto korban (tidak wajib)'")
  && app.includes("fd.has('foto_korban')")
  && server.includes("kode: 'FOTO_KORBAN'")
  && server.includes('Tidak wajib — bila ada kunjungan ke korban'));
cek('mobile chip korban + tetap bisa sesudah bukti wajib lengkap',
  mobile.includes("['Foto Korban', 'Foto korban']")
  && mobile.includes('Foto korban tetap boleh ditambah')
  && mobile.includes('daftar klien layanan rapi'));

// --- sandbox generik ---
const tidur = ms => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v489-'));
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
const port = 35489 + Math.floor(Math.random() * 200);
const env = { ...process.env, PORT: String(port),
  SESSION_SECRET: 'uji-v489-rahasia-sandbox-saja' };
delete env.FONNTE_TOKEN; delete env.MONALISA_CONFIG_INSTANSI;
delete env.MONALISA_MODE_SIMULASI;
const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
let log = ''; anak.stdout.on('data', d => { log += d; }); anak.stderr.on('data', d => { log += d; });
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
      return { ok: r.ok, cookie: (r.headers.getSetCookie ? r.headers.getSetCookie() : [])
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
    h.id = h.body.user?.id; return h;
  };
  const pk = await login('fayhsa', 'fayhsa123');
  cek('login PK sandbox', pk.ok);
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.exec('PRAGMA busy_timeout=10000');
  const kid = Number(db.prepare(`INSERT INTO klien
    (nama,kategori,jenis_kelamin,tgl_lahir,alamat,no_registrasi,jenis_program)
    VALUES ('Klien Contoh489','Dewasa','L','1990-05-01','Jl Uji 489','UJI489-1','PB')`)
    .run().lastInsertRowid);
  const kedId = Number(db.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,status)
    VALUES (?,'PASCA_AJUDIKASI','Litmas PB','LITMAS','2027-01-04','Aktif')`)
    .run(kid).lastInsertRowid);
  const litId = Number(db.prepare(`INSERT INTO litmas
    (klien_id,jenis_litmas,deadline,status,tgl_registrasi,pemohon,pk_id)
    VALUES (?,'PB','2027-01-13','Diproses','2027-01-04','Lapas Contoh',?)`)
    .run(kid, pk.id).lastInsertRowid);
  const tugasId = Number(db.prepare(`INSERT INTO tugas_pk
    (pk_id,klien_id,kedudukan_id,litmas_id,jenis_tugas,status,rencana_tanggal_pelaksanaan)
    VALUES (?,?,?,?, 'Litmas PB','DIPROSES','2027-01-05')`)
    .run(pk.id, kid, kedId, litId).lastInsertRowid);
  db.close();
  const jpg = () => new Blob([Buffer.from(
    '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwH/2Q==',
    'base64')], { type: 'image/jpeg' });
  const fd = new FormData();
  fd.append('foto_korban', jpg(), 'korban-489.jpg');
  fd.append('foto_korban_lat', '-6.2000000');
  fd.append('foto_korban_lng', '106.8000000');
  fd.append('foto_korban_sumber', 'GPS');
  const r = await fetch(base + '/api/litmas/' + litId + '/bukti-pelaksanaan',
    { method: 'POST', headers: { Cookie: pk.cookie }, body: fd });
  const j = await r.json().catch(() => ({}));
  const pel = j.pelaksanaan || {};
  cek('unggah Foto Korban web diterima + tampil pelaksanaan',
    r.ok && !!pel.foto_korban, JSON.stringify(j).slice(0, 300));
  cek('checklist Foto korban selesai berkoordinat',
    (pel.checklist || []).some(c => c.kode === 'FOTO_KORBAN' && c.selesai === 1));
  cek('korban tidak masuk kekurangan tahap',
    !(pel.tahap_bukti || []).some(t => (t.kurang || []).join(' ').includes('korban')));
  // Mobile: jenis korban diterima endpoint bukti mobile.
  const loginMob = await fetch(base + '/api/mobile/v1/login', { method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'fayhsa', password: 'fayhsa123X1' }) });
  const mobBody = await loginMob.json().catch(() => ({}));
  const token = mobBody.akses_token || mobBody.token;
  if (token) {
    const fd2 = new FormData();
    fd2.append('foto', jpg(), 'korban-mobile-489.jpg');
    fd2.append('jenis_bukti', 'Foto Korban');
    const r2 = await fetch(base + '/api/mobile/v1/tugas/' + tugasId + '/bukti',
      { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: fd2 });
    const j2 = await r2.json().catch(() => ({}));
    cek('unggah Foto Korban mobile diterima',
      r2.ok && j2.bukti && j2.bukti.jenis_label === 'Foto Korban',
      JSON.stringify(j2).slice(0, 300));
  } else {
    cek('unggah Foto Korban mobile diterima', false, 'token mobile kosong ' + JSON.stringify(mobBody).slice(0, 200));
  }
} catch (e) { console.log('GALAT', e.message); console.log(log.slice(-2500)); gagal++;
} finally {
  anak.kill('SIGTERM');
  const b = Date.now() + 10000;
  while (anak.exitCode === null && Date.now() < b) await tidur(200);
  if (anak.exitCode === null) anak.kill('SIGKILL');
}
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
