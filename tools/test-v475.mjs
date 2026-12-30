// v4.75 — Validasi wajib lapor kiosk Mobile PK (Fayhsa
// 30 Des 2026 21:03 WIB): antrean Beranda Mobile berfoto,
// layar validasi form wajib lapor + tolak beralasan,
// foto kiosk jalur token PK penanggung jawab saja.
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync, writeFileSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama
    + (ok ? '' : ' ' + String(info).slice(0, 500))); };
const tidur = ms => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const mobileApp = readFileSync('../monalisa-mobile/App.js', 'utf8');
const mobileApi = readFileSync('../monalisa-mobile/src/api.js', 'utf8');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.78', app.includes("APP_VERSION = 'v4.85'"));
cek('mobile antrean + layar validasi kiosk',
  mobileApp.includes('Wajib Lapor Kiosk Menunggu Validasi')
  && mobileApp.includes('function LayarValidasiKiosk')
  && mobileApp.includes('Validasi & Simpan Catatan')
  && mobileApp.includes('Alasan penolakan wajib diisi.')
  && mobileApp.includes('FotoKiosk'));
cek('mobile api antrean/validasi/tolak/foto kiosk',
  mobileApi.includes("'/api/mobile/v1/wajiblapor/antrean'")
  && mobileApi.includes('export const validasiKiosk')
  && mobileApi.includes('export const tolakKiosk')
  && mobileApi.includes('ambilFotoKioskDataUri'));
cek('server foto kiosk token PK pemilik saja',
  server.includes("'/api/mobile/v1/wajiblapor/:id/foto'")
  && server.includes('thumbnail_url'));

// --- Integrasi sandbox generik ---
const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v475-'));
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
  const port = 33475 + Math.floor(Math.random() * 300);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'sandbox-v475' };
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
  return { base, async berhenti() {
    anak.kill('SIGTERM');
    const b = Date.now() + 10000;
    while (anak.exitCode === null && Date.now() < b) await tidur(200);
    if (anak.exitCode === null) anak.kill('SIGKILL');
  } };
}
const tglGeser = (hari) => {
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
  db.prepare('UPDATE users SET must_change_password=0').run();
  const klienId = db.prepare(`INSERT INTO klien
    (no_registrasi, nama, kategori, jenis_kelamin, tgl_lahir,
     alamat, pk_id, status, jenis_program, tgl_mulai, tgl_akhir,
     tgl_daftar)
    VALUES ('0475/DW/XII/2026', 'Klien Contoh475', 'Dewasa', 'L',
     '1990-01-01', 'Alamat Contoh475', ?, 'Pembimbingan', 'PB',
     ?, ?, ?)`)
    .run(String(pk.id), tglGeser(-60), tglGeser(300), tglGeser(-60))
    .lastInsertRowid;
  // Foto kiosk generik 1x1 jpeg di uploads sandbox.
  const jpeg = Buffer.from(
    '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////'
    + '2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwH/2Q==',
    'base64');
  writeFileSync(path.join(dir, 'uploads', 'kiosk475.jpg'), jpeg);
  const dokId = db.prepare(`INSERT INTO dokumen
    (klien_id, jenis, nama_asli, nama_file, ukuran, mime, uploaded_by)
    VALUES (?, 'Foto Wajib Lapor Kiosk', 'kiosk.jpg', 'kiosk475.jpg',
      ?, 'image/jpeg', ?)`)
    .run(klienId, jpeg.length, String(pk.id)).lastInsertRowid;
  const hariIni = tglGeser(0);
  const buatKiosk = () => db.prepare(`INSERT INTO wajib_lapor_kiosk
    (klien_id, pk_id, foto_dokumen_id, tanggal, waktu, status)
    VALUES (?, ?, ?, ?, ?, 'MENUNGGU_VALIDASI')`)
    .run(klienId, String(pk.id), dokId, hariIni,
      hariIni + ' 09:15:00').lastInsertRowid;
  const kiosk1 = buatKiosk();
  const kiosk2 = buatKiosk();
  db.close();
  sv = await jalankan();
  const loginMobile = async (username, password) => {
    const r = await fetch(sv.base + '/api/mobile/v1/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }) });
    return { r, body: await r.json().catch(() => ({})) };
  };
  let masuk = await loginMobile('pk_contoh', 'pk123');
  if (!masuk.r.ok) masuk = await loginMobile('pk_contoh', 'pk123X1');
  cek('login Mobile PK sandbox', masuk.r.ok && !!masuk.body.akses_token,
    JSON.stringify(masuk.body).slice(0, 300));
  const token = masuk.body.akses_token;
  const panggil = async (metode, url, body, pakaiToken = true) => {
    const r = await fetch(sv.base + url, { method: metode,
      headers: { ...(pakaiToken
        ? { Authorization: 'Bearer ' + token } : {}),
        'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined });
    return { r, body: await r.json().catch(() => ({})) };
  };
  let x = await panggil('GET', '/api/mobile/v1/wajiblapor/antrean');
  cek('antrean Mobile berisi 2 bukti + thumbnail_url',
    x.r.ok && (x.body.antrean || []).length === 2
    && x.body.antrean[0].thumbnail_url
      === '/api/mobile/v1/wajiblapor/' + kiosk1 + '/foto',
    JSON.stringify(x.body).slice(0, 400));
  let r = await fetch(sv.base + '/api/mobile/v1/wajiblapor/'
    + kiosk1 + '/foto',
    { headers: { Authorization: 'Bearer ' + token } });
  cek('foto kiosk terunduh token PK pemilik',
    r.ok && String(r.headers.get('content-type'))
      .includes('image/'));
  await r.arrayBuffer();
  r = await fetch(sv.base + '/api/mobile/v1/wajiblapor/'
    + kiosk1 + '/foto');
  cek('foto kiosk tanpa token ditolak', r.status === 401);
  x = await panggil('POST', '/api/mobile/v1/wajiblapor/'
    + kiosk1 + '/validasi', {
      tanggal: hariIni, jam_pelaksanaan: '09:15',
      materi_bimbingan: 'Kemandirian',
      saran: 'Klien hadir wajib lapor kiosk, keadaan baik.',
      tempat_bimbingan: 'Lobby layanan publik Bapas',
      alamat_kegiatan: 'Jl. Palmerah Barat V No.12' });
  cek('validasi Mobile jadi catatan bimbingan',
    x.r.ok && !!x.body.catatan_bimbingan_id,
    JSON.stringify(x.body).slice(0, 300));
  x = await panggil('POST', '/api/mobile/v1/wajiblapor/'
    + kiosk2 + '/tolak', { alasan: '' });
  cek('tolak tanpa alasan ditolak server', x.r.status === 400);
  x = await panggil('POST', '/api/mobile/v1/wajiblapor/'
    + kiosk2 + '/tolak', { alasan: 'Foto buram, bukan klien.' });
  cek('tolak beralasan jalan', x.r.ok);
  x = await panggil('GET', '/api/mobile/v1/wajiblapor/antrean');
  cek('antrean kosong sesudah validasi + tolak',
    x.r.ok && (x.body.antrean || []).length === 0);
} finally {
  await sv.berhenti();
}
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
