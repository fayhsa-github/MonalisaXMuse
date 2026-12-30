// v4.81 — Chat Anev Mobile "Permintaan gagal" (screenshot
// Fayhsa 31 Des 2026 00:30 WIB): pesan generik itu hanya
// muncul bila respons tanpa field error (gerbang tunnel
// 502/503/504 HTML saat server sesaat tak terjangkau, atau
// proses mati) — error server Monalisa sendiri selalu JSON
// berpesan. Perbaikan: ambil chat coba ulang otomatis 3x
// galat sesaat, pesan 502/503/504 jujur, penyegaran
// websocket/polling diam tidak menimpa chat tampil, guard
// upgrade websocket + frame rusak tidak menjatuhkan proses.
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama
    + (ok ? '' : ' ' + String(info).slice(0, 500))); };
const tidur = ms => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const wsLib = readFileSync('lib/chat-anev-ws-v473.js', 'utf8');
const mobileApp = readFileSync('../monalisa-mobile/App.js', 'utf8');
const mobileApi = readFileSync('../monalisa-mobile/src/api.js', 'utf8');
for (const f of ['public/app.js', 'server.js',
  'lib/chat-anev-ws-v473.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.81', app.includes("APP_VERSION = 'v4.81'"));
cek('mobile pesan 502/503/504 jujur bukan generik',
  mobileApi.includes('pesanGalatStatus')
  && mobileApi.includes('Server Monalisa belum bisa dijangkau sesaat'));
cek('mobile ambil chat coba ulang 3x galat sesaat saja',
  mobileApi.includes('export async function ambilChatAnev')
  && mobileApi.includes('[500, 502, 503, 504]')
  && mobileApi.includes('percobaan === 2'));
cek('mobile penyegaran chat diam tidak menimpa tampil',
  mobileApp.includes('muat(diam)')
  && mobileApp.includes('pesanRef.current')
  && mobileApp.includes('chat anev coba ulang otomatis'));
cek('server guard upgrade websocket tidak jatuhkan proses',
  server.includes("serverHttpV211.on('upgrade', (req, socket, head)")
  && server.includes('Upgrade websocket chat anev gagal'));
cek('lib ws frame klien rusak dijaga',
  wsLib.includes('frame klien rusak tidak boleh menjatuhkan proses'));

// --- Integrasi sandbox generik ---
const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v481-'));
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
symlinkSync(path.join(akar, 'node_modules'),
  path.join(dir, 'node_modules'));
async function jalankan() {
  const port = 33481 + Math.floor(Math.random() * 300);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v481-sandbox' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_AI_EXE; delete env.MONALISA_AI_MODEL;
  delete env.MONALISA_AI_URL; delete env.FONNTE_TOKEN;
  const anak = spawn('node', ['server.js'],
    { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = ''; anak.stdout.on('data', d => { log += d; });
  anak.stderr.on('data', d => { log += d; });
  const base = `http://localhost:${port}`;
  for (let i = 0; i < 160; i++) {
    if (anak.exitCode !== null)
      throw new Error('server mati ' + log.slice(-1500));
    try { const r = await fetch(base + '/'); if (r.ok) break; }
    catch {}
    await tidur(500);
  }
  await tidur(300);
  return { base, port, anak, log: () => log, async berhenti() {
    anak.kill('SIGTERM');
    const b = Date.now() + 10000;
    while (anak.exitCode === null && Date.now() < b) await tidur(200);
    if (anak.exitCode === null) anak.kill('SIGKILL');
  } };
}
const geser = (hari) => {
  const d = new Date(); d.setDate(d.getDate() + hari);
  return d.toLocaleDateString('en-CA');
};
let sv = await jalankan();
try {
  await sv.berhenti();
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const pk = db.prepare(
    "SELECT * FROM users WHERE username='pk_contoh'").get();
  cek('seed PK contoh ada', !!pk);
  db.prepare('UPDATE users SET must_change_password=0,'
    + " jabatan_fungsional='PK_MUDA' WHERE id=?").run(pk.id);
  const pemeriksaId = Number(db.prepare(`INSERT INTO users
    (username,password_hash,nama,peran,seksi,aktif,
     must_change_password,jabatan_fungsional)
    VALUES ('pk_anev481',?,'Pemeriksa481','PK','UMUM',1,0,'PK_MUDA')`)
    .run(pk.password_hash).lastInsertRowid);
  const klienId = Number(db.prepare(`INSERT INTO klien
    (no_registrasi,nama,kategori,jenis_program,pk_id,status,
     tgl_mulai,tgl_akhir)
    VALUES ('0481/DW/XII/2026','Klien481','Dewasa','PB',?,
     'Pembimbingan',?,?)`)
    .run(String(pk.id), geser(-60), geser(300)).lastInsertRowid);
  const litmasId = Number(db.prepare(`INSERT INTO litmas
    (klien_id,no_permintaan,deadline,pk_id,status,jenis_litmas)
    VALUES (?,'LIT481',?,?,'Diproses','PB')`)
    .run(klienId, geser(2), pk.id).lastInsertRowid);
  const tugasId = Number(db.prepare(`INSERT INTO tugas_pk
    (pk_id,klien_id,litmas_id,jenis_tugas,deadline,status)
    VALUES (?,?,?,'Litmas PB',?,'DIPROSES')`)
    .run(pk.id, klienId, litmasId, geser(2)).lastInsertRowid);
  db.prepare(`INSERT INTO dokumen (klien_id,litmas_id,jenis,
      nama_asli,nama_file,ukuran,mime,uploaded_by,versi)
    VALUES (?,?,'Laporan Litmas Draft','draft.pdf','draft481.pdf',
      100,'application/pdf',?,1)`)
    .run(klienId, litmasId, pk.id);
  db.prepare(`INSERT INTO anev_penugasan
    (litmas_id,pemeriksa_id,ditugaskan_oleh,status,diterima_pada)
    VALUES (?,?,?,'DITUGASKAN',datetime('now','localtime'))`)
    .run(litmasId, pemeriksaId, pk.id);
  db.prepare(`INSERT INTO diskusi_anev
    (litmas_id,pengirim_id,pesan,sistem) VALUES (?,?,?,0)`)
    .run(litmasId, pemeriksaId, 'Draft sedang saya periksa481');
  db.close();
  sv = await jalankan();
  const login = async (u) => {
    const r = await fetch(sv.base + '/api/mobile/v1/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: u, password: 'pk123' }) });
    return { r, body: await r.json().catch(() => ({})) };
  };
  let masuk = await login('pk_contoh');
  if (!masuk.r.ok) {
    const r = await fetch(sv.base + '/api/mobile/v1/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'pk_contoh',
        password: 'pk123X1' }) });
    masuk = { r, body: await r.json().catch(() => ({})) };
  }
  cek('login Mobile penulis sandbox',
    masuk.r.ok && !!masuk.body.akses_token,
    JSON.stringify(masuk.body).slice(0, 300));
  const token = masuk.body.akses_token;
  const chatUrl = '/api/mobile/v1/tugas/' + tugasId + '/anev/chat';
  let r = await fetch(sv.base + chatUrl,
    { headers: { Authorization: 'Bearer ' + token } });
  let body = await r.json().catch(() => ({}));
  cek('chat anev penulis terbaca + lampiran draft',
    r.ok && (body.pesan || []).some(p =>
      String(p.teks).includes('periksa481'))
    && (body.lampiran || []).length >= 1 && body.readonly === false,
    JSON.stringify(body).slice(0, 400));
  // Upgrade websocket rusak (tanpa kunci / token ngawur /
  // tugas tidak ada) tidak boleh menjatuhkan server.
  const upgradeRusak = (jalur, headers) => new Promise((selesai) => {
    const req = http.request({ host: 'localhost', port: sv.port,
      path: jalur, headers: { Connection: 'Upgrade',
        Upgrade: 'websocket', ...headers } });
    req.on('upgrade', (res, socket) => { socket.destroy();
      selesai('upgrade'); });
    req.on('response', (res) => { res.resume();
      selesai('http-' + res.statusCode); });
    req.on('error', () => selesai('error'));
    req.end();
    setTimeout(() => selesai('timeout'), 4000);
  });
  await upgradeRusak('/ws/chat-anev?tugas_id=' + tugasId,
    { Authorization: 'Bearer token-ngawur481' });
  await upgradeRusak('/ws/chat-anev?tugas_id=999999',
    { Authorization: 'Bearer ' + token,
      'Sec-WebSocket-Key': 'dGhlIHNhbXBsZSBub25jZQ==',
      'Sec-WebSocket-Version': '13' });
  await upgradeRusak('/ws/chat-anev?litmas_id=' + litmasId, {});
  await tidur(300);
  cek('server tetap hidup sesudah upgrade websocket rusak',
    sv.anak.exitCode === null, sv.log().slice(-400));
  r = await fetch(sv.base + chatUrl,
    { headers: { Authorization: 'Bearer ' + token } });
  body = await r.json().catch(() => ({}));
  cek('chat tetap terbaca sesudah upgrade rusak',
    r.ok && (body.pesan || []).length >= 1);
  r = await fetch(sv.base + chatUrl, { method: 'POST',
    headers: { Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json' },
    body: JSON.stringify({ teks: 'Siap, terima kasih481' }) });
  body = await r.json().catch(() => ({}));
  cek('kirim chat penulis jalan',
    r.ok && body.pesan && body.pesan.milik_saya === true,
    JSON.stringify(body).slice(0, 300));
} finally {
  await sv.berhenti();
}
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
