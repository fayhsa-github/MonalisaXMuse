// v4.78 — nomor HP klien di kiosk + notifikasi WhatsApp
// lokal foto ke PK (Fayhsa 30 Des 2026 21:28 WIB).
// Sandbox generik, gateway mock capture.
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
const require = createRequire(import.meta.url);
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama
    + (ok ? '' : ' ' + String(info).slice(0, 700))); };
const tidur = ms => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const kiosk = readFileSync('public/wajiblapor.html', 'utf8');
const mobileApp = readFileSync('../monalisa-mobile/App.js', 'utf8');
const mobileApi = readFileSync('../monalisa-mobile/src/api.js', 'utf8');
for (const f of ['public/app.js', 'server.js',
  'lib/qr-kiosk-v474.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.78', app.includes("APP_VERSION = 'v5.10'"));

// --- Integrasi sandbox ---

const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v477-'));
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
  const port = 33477 + Math.floor(Math.random() * 300);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'sandbox-v474' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_AI_EXE; delete env.MONALISA_AI_MODEL;
  delete env.MONALISA_AI_URL; delete env.FONNTE_TOKEN;
  env.NODE_ENV='test'; env.GATEWAY_MOCK_MODE='ok';
  env.GATEWAY_MOCK_CAPTURE_FILE=path.join(dir,'gateway-capture.jsonl');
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
  return { base, async berhenti() {
    anak.kill('SIGTERM');
    const b = Date.now() + 10000;
    while (anak.exitCode === null && Date.now() < b) await tidur(200);
    if (anak.exitCode === null) anak.kill('SIGKILL');
  } };
}
async function login(base, username, password) {
  const mentah = async pw => {
    const r = await fetch(base + '/api/login', { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password: pw }) });
    return { ok: r.ok,
      cookie: (r.headers.getSetCookie
        ? r.headers.getSetCookie() : [])
        .map(c => String(c).split(';')[0]).join('; ')
        || (r.headers.get('set-cookie') || '').split(';')[0],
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
}
const tglGeser = (hari) => {
  const d = new Date(); d.setDate(d.getDate() + hari);
  return d.toLocaleDateString('en-CA');
};

cek('UI form nomor HP biodata kiosk',
  kiosk.includes('id="inputNoHp"') && kiosk.includes('Simpan Nomor')
  && kiosk.includes('/api/wajiblapor/no-hp')
  && kiosk.includes('Nomor HP belum tercatat'));
cek('server notifikasi WA lokal gambar ke PK s.d. 2027',
  server.includes('kirimGatewayGambar')
  && server.includes("hariIniLocal() >= '2027-01-01'")
  && server.includes('sementara sampai 2027'));
let sv = await jalankan();
try {
  await sv.berhenti();
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const pk = db.prepare("SELECT * FROM users WHERE username='pk_contoh'").get();
  db.prepare("UPDATE users SET no_telp='6281200000477' WHERE id=?").run(pk.id);
  const klienId = db.prepare(`INSERT INTO klien
    (no_registrasi, no_register_lama, nama, kategori, jenis_kelamin, tgl_lahir, alamat,
     pk_id, status, jenis_program, tgl_mulai, tgl_akhir, tgl_daftar)
    VALUES ('0477/DW/XII/2026','PB.0477/2026','Klien Contoh477','Dewasa','L','1990-01-01',
     'Alamat Contoh477',?,'Pembimbingan','PB',?,?,?)`)
    .run(String(pk.id), tglGeser(-60), tglGeser(300), tglGeser(-60)).lastInsertRowid;
  db.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,tgl_akhir,status,pk_id)
    VALUES (?,'PASCA_AJUDIKASI','Pembimbingan','PB',?,?,'Aktif',?)`)
    .run(klienId, tglGeser(-60), tglGeser(300), String(pk.id));
  const setPeng = db.prepare(`INSERT INTO pengaturan (kunci,nilai) VALUES (?,?)
    ON CONFLICT(kunci) DO UPDATE SET nilai=excluded.nilai`);
  setPeng.run('wa_gateway_url','http://127.0.0.1:3100');
  setPeng.run('wa_gateway_kunci','kunci-uji-v477');
  db.close();
  sv = await jalankan();
  const pkLogin = await login(sv.base, 'pk_contoh', 'pk123');
  const panggil = async (sesi, metode, url, body) => {
    const r = await fetch(sv.base + url, { method: metode,
      headers: { ...(sesi ? { Cookie: sesi.cookie } : {}),
        'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined });
    return { r, body: await r.json().catch(() => ({})) };
  };
  let x = await panggil(pkLogin, 'POST',
    `/api/klien/${klienId}/barcode-wajib-lapor`, {});
  cek('PK generate barcode', x.r.ok && !!x.body.isi_barcode, JSON.stringify(x.body));
  const kode = x.body.isi_barcode;
  x = await panggil(null, 'POST', '/api/wajiblapor/scan', { kode });
  cek('scan: nomor HP belum tercatat tampil apa adanya',
    x.r.ok && x.body.klien.ada_no_hp === false
    && x.body.klien.no_hp_tersamar === null, JSON.stringify(x.body));
  const sesi = x.body.sesi;
  x = await panggil(null, 'POST', '/api/wajiblapor/no-hp',
    { sesi: 'sesi-asing', no_hp: '081200001111' });
  cek('sesi asing tidak bisa ubah nomor HP', x.r.status === 401);
  x = await panggil(null, 'POST', '/api/wajiblapor/no-hp',
    { sesi, no_hp: '123' });
  cek('nomor HP tidak valid ditolak', x.r.status === 400);
  x = await panggil(null, 'POST', '/api/wajiblapor/no-hp',
    { sesi, no_hp: '0812-0000-1111' });
  cek('isi nomor HP baru tersimpan tersamar',
    x.r.ok && x.body.ada_no_hp && /111$/.test(x.body.no_hp_tersamar || '')
    && !String(x.body.no_hp_tersamar).includes('00001111'),
    JSON.stringify(x.body));
  x = await panggil(null, 'POST', '/api/wajiblapor/no-hp',
    { sesi, no_hp: '+62 812 0000 2222' });
  cek('ubah nomor HP tersimpan', x.r.ok && /222$/.test(x.body.no_hp_tersamar || ''));
  const jpegKecil = Buffer.from(
    '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwH/2Q==',
    'base64');
  const fd = new FormData();
  fd.append('sesi', sesi);
  fd.append('foto', new Blob([jpegKecil], { type: 'image/jpeg' }), 'foto-kiosk.jpg');
  const r = await fetch(sv.base + '/api/wajiblapor/foto', { method: 'POST', body: fd });
  const fotoHasil = await r.json().catch(() => ({}));
  cek('foto kiosk tersimpan', r.ok && !!fotoHasil.id, JSON.stringify(fotoHasil));
  await tidur(800);
  const { readFileSync: baca, existsSync: ada } = await import('node:fs');
  const tangkap = ada(path.join(dir, 'gateway-capture.jsonl'))
    ? baca(path.join(dir, 'gateway-capture.jsonl'), 'utf8').trim().split('\n')
      .filter(Boolean).map(l => JSON.parse(l)) : [];
  const notif = tangkap[tangkap.length - 1] || {};
  cek('notifikasi WA lokal gambar ke nomor PK, bukan klien (2026)',
    notif.target === '6281200000477' && notif.jenis === 'image'
    && notif.ada_media === true, JSON.stringify(notif).slice(0, 400));
  cek('isi notifikasi terima kasih + nama + tanggal waktu',
    /Terima kasih/.test(notif.message || '')
    && (notif.message || '').includes('Klien Contoh477')
    && /\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(notif.message || ''),
    notif.message);
  await sv.berhenti(); sv = null;
  const db2 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const k = db2.prepare('SELECT no_hp FROM klien WHERE id=?').get(klienId);
  const riwayat = db2.prepare(
    'SELECT no_hp, sumber, aktif FROM riwayat_no_hp_klien WHERE klien_id=? ORDER BY id')
    .all(String(klienId));
  cek('nomor aktif terbaru + riwayat lama sumber kiosk',
    k.no_hp === '6281200002222' && riwayat.length === 2
    && riwayat[0].no_hp === '6281200001111' && riwayat[0].aktif === 0
    && riwayat[1].sumber === 'Wajib lapor kiosk' && riwayat[1].aktif === 1,
    JSON.stringify({ k, riwayat }));
  db2.close();
} finally { if (sv) await sv.berhenti(); }
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
