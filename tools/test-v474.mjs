// v4.74 — Modul wajib lapor kiosk lobby (Fayhsa 30 Des
// 2026 20:11-20:39 WIB): /wajiblapor tanpa login scan
// barcode QR sekali pakai generate PK profil web+mobile,
// biodata+jadwal, photo box timer 10 detik, antrean
// validasi PK jadi Catatan Hasil Bimbingan, rekapitulasi
// per tanggal petugas login. Sandbox generik.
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
cek('APP_VERSION v4.77', app.includes("APP_VERSION = 'v4.77'"));

// QR lokal terbaca jsQR yang sama dengan pemindai kiosk.
const { matriksQr } = require(path.join(akar, 'lib/qr-kiosk-v474.js'));
const jsQR = require(path.join(akar, 'lib/jsqr.js'));
{
  const teks = 'WL1.abcdefghijklmnopqrstuv';
  const m = matriksQr(teks), skala = 8, tepi = 4, n = m.length;
  const W = (n + tepi * 2) * skala;
  const data = new Uint8ClampedArray(W * W * 4);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const mx = Math.floor(x / skala) - tepi;
    const my = Math.floor(y / skala) - tepi;
    const gelap = mx >= 0 && my >= 0 && mx < n && my < n
      && m[my][mx] === '1';
    const i = (y * W + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = gelap ? 0 : 255;
    data[i + 3] = 255;
  }
  const hasil = jsQR(data, W, W);
  cek('QR kiosk terbaca jsQR persis isinya',
    !!hasil && hasil.data === teks, hasil && hasil.data);
}
cek('halaman kiosk: idle motion + logo + scan + biodata + timer 10 + terima kasih + rekap',
  kiosk.includes('Wajib Lapor,') && kiosk.includes('logo-kemenimipas')
  && kiosk.includes('/logo.svg') && kiosk.includes('Aturan wajib lapor')
  && kiosk.includes('BarcodeDetector') && kiosk.includes('jsQR')
  && kiosk.includes('Jadwal wajib lapor')
  && kiosk.includes('let sisa = 10') && kiosk.includes('Ulangi Foto')
  && kiosk.includes('Terima kasih!')
  && kiosk.includes('/wajiblapor/rekapitulasi')
  && kiosk.includes('Rekapitulasi Wajib Lapor Kiosk'));
cek('web profil barcode + unduh PNG + antrean validasi Beranda',
  app.includes('Barcode Wajib Lapor Kiosk')
  && app.includes('openBarcodeKioskModal')
  && app.includes('unduhBarcodeKiosk')
  && app.includes('Wajib Lapor Kiosk Menunggu Validasi')
  && app.includes('openValidasiKioskModal'));
cek('mobile PK generate barcode di Profil Klien',
  mobileApp.includes('Barcode Wajib Lapor Kiosk')
  && mobileApp.includes('QrKioskMobile')
  && mobileApi.includes('/api/mobile/v1/klien/')
  && mobileApi.includes('buatBarcodeWajibLapor')
  && server.includes("'/api/mobile/v1/klien/:id/barcode-wajib-lapor'"));
cek('server gerbang token hash + sekali pakai + sesi + batas scan',
  server.includes('token_hash') && server.includes("status='DIPAKAI'")
  && server.includes('sesi_sampai') && server.includes('scanKioskDibatasiV474')
  && server.includes("'Foto Wajib Lapor Kiosk'"));

// --- Integrasi sandbox ---
const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v474-'));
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
  const port = 33474 + Math.floor(Math.random() * 300);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'sandbox-v474' };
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
let sv = await jalankan();
try {
  await sv.berhenti();
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const pk = db.prepare(
    "SELECT * FROM users WHERE username='pk_contoh'").get();
  cek('seed PK contoh ada', !!pk);
  const klienId = db.prepare(`INSERT INTO klien
    (no_registrasi, no_register_lama, nama, kategori, jenis_kelamin, tgl_lahir,
     alamat, pk_id, status, jenis_program, tgl_mulai, tgl_akhir,
     tgl_daftar)
    VALUES ('0474/DW/XII/2026', 'PB.0474/2026', 'Klien Contoh474', 'Dewasa', 'L',
     '1990-01-01', 'Alamat Contoh474', ?, 'Pembimbingan', 'PB',
     ?, ?, ?)`)
    .run(String(pk.id), tglGeser(-60), tglGeser(300), tglGeser(-60))
    .lastInsertRowid;
  db.prepare(`INSERT INTO kedudukan_hukum
    (klien_id, tahap, jenis, program, tgl_mulai, tgl_akhir,
     status, pk_id)
    VALUES (?, 'PASCA_AJUDIKASI', 'Pembimbingan', 'PB', ?, ?,
     'Aktif', ?)`)
    .run(klienId, tglGeser(-60), tglGeser(300), String(pk.id));
  db.close();
  sv = await jalankan();
  const pkLogin = await login(sv.base, 'pk_contoh', 'pk123');
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login PK + Admin sandbox', pkLogin.ok && admin.ok,
    JSON.stringify([pkLogin.body, admin.body]).slice(0, 300));
  const panggil = async (sesi, metode, url, body) => {
    const r = await fetch(sv.base + url, { method: metode,
      headers: { ...(sesi ? { Cookie: sesi.cookie } : {}),
        'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined });
    return { r, body: await r.json().catch(() => ({})) };
  };
  // Halaman kiosk tanpa login.
  let r = await fetch(sv.base + '/wajiblapor');
  let teks = await r.text();
  cek('GET /wajiblapor tanpa login tampil idle',
    r.ok && teks.includes('Wajib Lapor,'));
  r = await fetch(sv.base + '/wajiblapor/rekapitulasi');
  teks = await r.text();
  cek('GET /wajiblapor/rekapitulasi tampil halaman rekap',
    r.ok && teks.includes('Rekapitulasi Wajib Lapor Kiosk'));
  let x = await panggil(null, 'GET',
    '/api/wajiblapor/rekapitulasi?tanggal=' + tglGeser(0));
  cek('API rekap tanpa login ditolak', x.r.status === 401);
  // Admin bukan PK penanggung jawab: tidak bisa generate.
  x = await panggil(admin, 'POST',
    `/api/klien/${klienId}/barcode-wajib-lapor`, {});
  cek('generate hanya PK penanggung jawab', x.r.status === 403,
    JSON.stringify(x.body));
  // PK generate.
  x = await panggil(pkLogin, 'POST',
    `/api/klien/${klienId}/barcode-wajib-lapor`, {});
  cek('PK generate barcode + matriks QR + jadwal',
    x.r.ok && /^WL1\.[A-Za-z0-9_-]{22}$/.test(x.body.isi_barcode || '')
    && Array.isArray(x.body.matriks_qr)
    && x.body.matriks_qr.length === 29 && !!x.body.jadwal_tanggal,
    JSON.stringify(x.body).slice(0, 400));
  const kode1 = x.body.isi_barcode;
  // Generate lagi membatalkan yang lama.
  x = await panggil(pkLogin, 'POST',
    `/api/klien/${klienId}/barcode-wajib-lapor`, {});
  const kode2 = x.body.isi_barcode;
  cek('generate kedua kode acak baru', x.r.ok && kode2 && kode2 !== kode1);
  x = await panggil(null, 'POST', '/api/wajiblapor/scan',
    { kode: kode1 });
  cek('barcode lama dibatalkan tidak bisa scan', x.r.status === 404);
  x = await panggil(null, 'POST', '/api/wajiblapor/scan',
    { kode: 'WL1.tidakdikenal1234567890' });
  cek('barcode asing ditolak', x.r.status === 404);
  // Scan sah tanpa login: biodata + jadwal, tanpa NIK/alamat.
  x = await panggil(null, 'POST', '/api/wajiblapor/scan',
    { kode: kode2 });
  cek('scan sah biodata + jadwal tanpa data sensitif lain',
    x.r.ok && x.body.klien.nama === 'Klien Contoh474'
    && !!x.body.jadwal.tanggal && !!x.body.sesi
    && !('nik' in x.body.klien) && !('alamat' in x.body.klien),
    JSON.stringify(x.body).slice(0, 400));
  const sesi = x.body.sesi;
  // Foto photo box.
  const jpegKecil = Buffer.from(
    '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwH/2Q==',
    'base64');
  const fd = new FormData();
  fd.append('sesi', sesi);
  fd.append('foto', new Blob([jpegKecil], { type: 'image/jpeg' }),
    'foto-kiosk.jpg');
  r = await fetch(sv.base + '/api/wajiblapor/foto',
    { method: 'POST', body: fd });
  const fotoHasil = await r.json().catch(() => ({}));
  cek('foto kiosk tersimpan + terima kasih',
    r.ok && !!fotoHasil.id && /Terima kasih/.test(fotoHasil.pesan || ''),
    JSON.stringify(fotoHasil));
  // Barcode hangus: scan lagi ditolak sudah dipakai.
  x = await panggil(null, 'POST', '/api/wajiblapor/scan',
    { kode: kode2 });
  cek('barcode sekali pakai hangus sesudah foto',
    x.r.status === 404 && /sudah dipakai/.test(x.body.error || ''));
  // Antrean PK + validasi jadi catatan bimbingan.
  x = await panggil(pkLogin, 'GET', '/api/wajiblapor/antrean');
  cek('antrean validasi PK berisi bukti kiosk',
    x.r.ok && x.body.antrean.length === 1
    && x.body.antrean[0].klien_nama === 'Klien Contoh474'
    && !!x.body.antrean[0].foto_dokumen_id,
    JSON.stringify(x.body).slice(0, 400));
  const kioskId = x.body.antrean[0].id;
  x = await panggil(admin, 'POST',
    `/api/wajiblapor/${kioskId}/validasi`, { saran: 'x' });
  cek('validasi hanya PK penanggung jawab', x.r.status === 403);
  x = await panggil(pkLogin, 'POST',
    `/api/wajiblapor/${kioskId}/validasi`, {
      tanggal: tglGeser(0), materi_bimbingan: 'Kemandirian',
      saran: 'Klien hadir wajib lapor kiosk, perkembangan baik.',
      tempat_bimbingan: 'Lobby layanan publik Bapas',
      alamat_kegiatan: 'Alamat Contoh474' });
  cek('validasi jadi jadwal + catatan bimbingan',
    x.r.ok && !!x.body.jadwal_id && !!x.body.catatan_bimbingan_id,
    JSON.stringify(x.body));
  x = await panggil(pkLogin, 'GET', '/api/wajiblapor/antrean');
  cek('antrean kosong sesudah validasi',
    x.r.ok && x.body.antrean.length === 0);
  // Rekap per tanggal: foto, nama, waktu, PK, status.
  x = await panggil(pkLogin, 'GET',
    '/api/wajiblapor/rekapitulasi?tanggal=' + tglGeser(0));
  cek('rekapitulasi tanggal foto+nama+waktu+PK+status',
    x.r.ok && x.body.rows.length === 1
    && x.body.rows[0].klien_nama === 'Klien Contoh474'
    && !!x.body.rows[0].foto_dokumen_id && !!x.body.rows[0].waktu
    && !!x.body.rows[0].pk_nama
    && x.body.rows[0].status === 'TERVALIDASI',
    JSON.stringify(x.body).slice(0, 500));
  x = await panggil(pkLogin, 'GET',
    '/api/wajiblapor/rekapitulasi?tanggal=' + tglGeser(-1));
  cek('rekapitulasi tanggal lain kosong',
    x.r.ok && x.body.rows.length === 0);
  // DB: catatan berfoto kiosk + jadwal Hadir.
  const db2 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const catatan = db2.prepare(`SELECT cb.*, j.status AS jadwal_status
    FROM catatan_bimbingan cb JOIN jadwal j ON j.id=cb.jadwal_id
    WHERE cb.klien_id=? ORDER BY cb.id DESC LIMIT 1`).get(klienId);
  cek('catatan bimbingan berfoto kiosk + jadwal Hadir',
    !!catatan && !!catatan.foto_dokumen_id
    && catatan.jadwal_status === 'Hadir'
    && /kiosk/.test(catatan.catatan),
    JSON.stringify(catatan).slice(0, 400));
  const dok = db2.prepare('SELECT jenis FROM dokumen WHERE id=?')
    .get(catatan.foto_dokumen_id);
  cek('foto jenis Foto Wajib Lapor Kiosk satu pintu',
    !!dok && dok.jenis === 'Foto Wajib Lapor Kiosk');
  db2.close();
} finally {
  await sv.berhenti();
}
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
