// v4.83 — Web Push petugas (Fayhsa 31 Des 2026 01:52 WIB):
// tombol Aktifkan Notifikasi di Profil Saya, chat anev +
// validasi wajib lapor kiosk, isi umum tanpa data klien,
// tanpa dependensi baru (VAPID + aes128gcm manual).
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama
    + (ok ? '' : ' ' + String(info).slice(0, 500))); };
const tidur = ms => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const sw = readFileSync('public/sw.js', 'utf8');
const manifest = readFileSync('public/manifest.webmanifest', 'utf8');
const index = readFileSync('public/index.html', 'utf8');
try { execFileSync('node', ['--check', 'server.js'],
  { stdio: 'pipe' }); cek('node --check server.js', true); }
catch { cek('node --check server.js', false); }
cek('APP_VERSION v4.84', app.includes("APP_VERSION = 'v4.99'"));
cek('Profil Saya tombol Aktifkan Notifikasi izin sesudah klik',
  app.includes('Notifikasi HP')
  && app.includes('Aktifkan Notifikasi')
  && app.includes('Notification.requestPermission()')
  && app.includes('Matikan di Perangkat Ini')
  && app.includes('Tambah ke Layar Utama'));
cek('service worker push + klik buka Monalisa tanpa cache data',
  sw.includes("addEventListener('push'")
  && sw.includes('showNotification')
  && sw.includes('notificationclick')
  && !sw.includes('caches.'));
cek('manifest standalone + tertaut index (iPhone Layar Utama)',
  manifest.includes('"display":"standalone"')
  && index.includes('manifest.webmanifest'));
cek('server endpoint langganan requireAuth + pemicu chat/kiosk',
  server.includes("'/api/profil/notifikasi/langganan'")
  && server.includes('notifikasiChatAnevV483(lit, req.user.id)')
  && server.includes('notifikasiChatAnevV483(l, req.user.id)')
  && server.includes('Ada bukti wajib lapor kiosk menunggu validasi')
  && server.includes('Ada pesan baru di chat anev'));

// --- Mock layanan push: tangkap permintaan server ---
const tangkapan = [];
const mock = http.createServer((req, res) => {
  const potongan = [];
  req.on('data', d => potongan.push(d));
  req.on('end', () => {
    tangkapan.push({ url: req.url, headers: req.headers,
      badan: Buffer.concat(potongan) });
    res.writeHead(201); res.end();
  });
});
await new Promise(r => mock.listen(0, '127.0.0.1', r));
const portMock = mock.address().port;

// Kunci langganan ala browser (P-256 + auth 16 byte).
function buatLangganan(jalur) {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ec',
    { namedCurve: 'prime256v1' });
  const jwk = publicKey.export({ format: 'jwk' });
  const mentah = Buffer.concat([Buffer.from([4]),
    Buffer.from(jwk.x, 'base64url'),
    Buffer.from(jwk.y, 'base64url')]);
  const auth = crypto.randomBytes(16);
  return { privateKey, mentah, auth,
    sub: { endpoint: `http://127.0.0.1:${portMock}${jalur}`,
      keys: { p256dh: mentah.toString('base64url'),
        auth: auth.toString('base64url') } } };
}
const hkdfExpand = (prk, info, panjang) => {
  const blok = []; let t = Buffer.alloc(0); let sisa = panjang; let i = 1;
  while (sisa > 0) {
    t = crypto.createHmac('sha256', prk)
      .update(Buffer.concat([t, info, Buffer.from([i++])])).digest();
    blok.push(t); sisa -= t.length;
  }
  return Buffer.concat(blok).subarray(0, panjang);
};
const hkdfExtract = (salt, ikm) =>
  crypto.createHmac('sha256', salt).update(ikm).digest();
/* Dekripsi RFC 8291 dari sisi penerima: membuktikan payload
   server benar-benar bisa dibaca browser. */
function dekripsi(langganan, badan) {
  const salt = badan.subarray(0, 16);
  const idlen = badan[20];
  const asPublik = badan.subarray(21, 21 + idlen);
  const terenkripsi = badan.subarray(21 + idlen);
  const jwkAs = { kty: 'EC', crv: 'P-256',
    x: asPublik.subarray(1, 33).toString('base64url'),
    y: asPublik.subarray(33, 65).toString('base64url') };
  const rahasia = crypto.diffieHellman({
    privateKey: langganan.privateKey,
    publicKey: crypto.createPublicKey({ format: 'jwk', key: jwkAs }) });
  const prk = hkdfExtract(langganan.auth, rahasia);
  const ikm = hkdfExpand(prk, Buffer.concat([
    Buffer.from('WebPush: info\0'), langganan.mentah, asPublik]), 32);
  const prk2 = hkdfExtract(salt, ikm);
  const cekKunci = hkdfExpand(prk2,
    Buffer.from('Content-Encoding: aes128gcm\0'), 16);
  const nonce = hkdfExpand(prk2,
    Buffer.from('Content-Encoding: nonce\0'), 12);
  const decipher = crypto.createDecipheriv('aes-128-gcm', cekKunci, nonce);
  decipher.setAuthTag(terenkripsi.subarray(terenkripsi.length - 16));
  const teks = Buffer.concat([
    decipher.update(terenkripsi.subarray(0, terenkripsi.length - 16)),
    decipher.final()]);
  return teks.subarray(0, teks.length - 1).toString('utf8');
}

// --- Integrasi sandbox generik ---
const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v483-'));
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
  const port = 33483 + Math.floor(Math.random() * 300);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v483-rahasia-sandbox' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_AI_EXE; delete env.MONALISA_AI_MODEL;
  delete env.MONALISA_AI_URL; delete env.FONNTE_TOKEN;
  delete env.VAPID_PUBLIC_KEY; delete env.VAPID_PRIVATE_KEY;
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
  return { base, anak, async berhenti() {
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
  db.prepare("UPDATE users SET must_change_password=0,"
    + " jabatan_fungsional='PK_MUDA' WHERE id=?").run(pk.id);
  const pemeriksaId = Number(db.prepare(
    `INSERT INTO users (username,password_hash,nama,peran,seksi,
       aktif,must_change_password,jabatan_fungsional)
     VALUES ('pk_anev483',?,'Pemeriksa483','PK','UMUM',1,0,'PK_MUDA')`)
    .run(pk.password_hash).lastInsertRowid);
  const klienId = Number(db.prepare(`INSERT INTO klien
    (no_registrasi,nama,kategori,jenis_program,pk_id,status,
     tgl_mulai,tgl_akhir)
    VALUES ('0483/DW/I/2027','KlienRahasia483','Dewasa','PB',?,
     'Pembimbingan',?,?)`)
    .run(String(pk.id), geser(-60), geser(300)).lastInsertRowid);
  const litmasId = Number(db.prepare(`INSERT INTO litmas
    (klien_id,no_permintaan,deadline,pk_id,status,jenis_litmas)
    VALUES (?,'LIT-2027-483',?,?,'Selesai','PB')`)
    .run(klienId, geser(2), pk.id).lastInsertRowid);
  db.prepare(`INSERT INTO dokumen
      (klien_id,litmas_id,jenis,nama_asli,nama_file,ukuran,
       mime,uploaded_by,versi)
    VALUES (?,?,'Laporan Litmas Draft','draft.pdf','draft483.pdf',
      100,'application/pdf',?,1)`).run(klienId, litmasId, pk.id);
  db.prepare(`INSERT INTO anev_penugasan
      (litmas_id,pemeriksa_id,ditugaskan_oleh,status,diterima_pada)
    VALUES (?,?,?,'DITUGASKAN',datetime('now','localtime'))`)
    .run(litmasId, pemeriksaId, pk.id);
  db.close();
  sv = await jalankan();
  const login = async (u) => {
    for (const pw of ['pk123', 'monalisa123']) {
      const r = await fetch(sv.base + '/api/login', { method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: u, password: pw }) });
      const body = await r.json().catch(() => ({}));
      if (r.ok) return (r.headers.getSetCookie
        ? r.headers.getSetCookie() : [])
        .map(c => String(c).split(';')[0]).join('; ');
      void body;
    }
    return null;
  };
  const cookiePenulis = await login('pk_contoh');
  const cookiePemeriksa = await login('pk_anev483');
  cek('login web penulis+pemeriksa', !!cookiePenulis && !!cookiePemeriksa);
  const panggil = async (cookie, jalur, metode = 'GET', body) => {
    const r = await fetch(sv.base + jalur, { method: metode,
      headers: { Cookie: cookie || '',
        ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined });
    return { r, body: await r.json().catch(() => ({})) };
  };
  let x = await panggil(null, '/api/profil/notifikasi');
  cek('tanpa login ditolak 401', x.r.status === 401);
  x = await panggil(cookiePenulis, '/api/profil/notifikasi');
  const kunciPublik = x.body.kunci_publik;
  cek('kunci publik VAPID tampil, perangkat awal 0',
    x.r.ok && !!kunciPublik
    && Buffer.from(kunciPublik, 'base64url').length === 65
    && x.body.jumlah_perangkat === 0, JSON.stringify(x.body));
  const langPenulis = buatLangganan('/push/penulis');
  const langPemeriksa = buatLangganan('/push/pemeriksa');
  x = await panggil(cookiePenulis, '/api/profil/notifikasi/langganan',
    'POST', { langganan: { endpoint: 'http://jahat.example/push',
      keys: langPenulis.sub.keys } });
  cek('endpoint http internet ditolak', x.r.status === 400);
  x = await panggil(cookiePenulis, '/api/profil/notifikasi/langganan',
    'POST', { langganan: langPenulis.sub });
  cek('langganan penulis tersimpan', x.r.ok, JSON.stringify(x.body));
  x = await panggil(cookiePemeriksa, '/api/profil/notifikasi/langganan',
    'POST', { langganan: langPemeriksa.sub });
  cek('langganan pemeriksa tersimpan', x.r.ok);
  // Tes ke diri sendiri: VAPID + dekripsi payload.
  tangkapan.length = 0;
  x = await panggil(cookiePenulis, '/api/profil/notifikasi/tes',
    'POST', {});
  cek('kirim tes diterima', x.r.ok && x.body.jumlah_perangkat === 1);
  await tidur(700);
  cek('mock push menerima 1 notifikasi tes penulis',
    tangkapan.length === 1
    && tangkapan[0].url === '/push/penulis'
    && tangkapan[0].headers['content-encoding'] === 'aes128gcm',
    JSON.stringify(tangkapan.map(t => t.url)));
  const authz = String(tangkapan[0].headers.authorization || '');
  const cocokJwt = authz.match(/^vapid t=([^,]+), k=(.+)$/);
  let jwtSah = false, isiTes = '';
  if (cocokJwt) {
    const [kepala, isi, tanda] = cocokJwt[1].split('.');
    const mentah = Buffer.from(cocokJwt[2], 'base64url');
    const pub = crypto.createPublicKey({ format: 'jwk', key: {
      kty: 'EC', crv: 'P-256',
      x: mentah.subarray(1, 33).toString('base64url'),
      y: mentah.subarray(33, 65).toString('base64url') } });
    jwtSah = crypto.verify('sha256',
      Buffer.from(kepala + '.' + isi),
      { key: pub, dsaEncoding: 'ieee-p1363' },
      Buffer.from(tanda, 'base64url'))
      && cocokJwt[2] === kunciPublik;
    isiTes = dekripsi(langPenulis, tangkapan[0].badan);
  }
  cek('tanda tangan VAPID sah + kunci sama Profil Saya', jwtSah);
  cek('payload terdekripsi umum tanpa data klien',
    isiTes.includes('Notifikasi Monalisa aktif')
    && !isiTes.includes('KlienRahasia483'), isiTes);
  // Chat anev penulis -> hanya pemeriksa yang dikabari.
  tangkapan.length = 0;
  x = await panggil(cookiePenulis,
    '/api/litmas/' + litmasId + '/diskusi', 'POST',
    { pesan: 'Halo483 mohon diperiksa' });
  cek('chat anev penulis terkirim', x.r.ok, JSON.stringify(x.body));
  await tidur(700);
  cek('web push chat hanya ke pemeriksa, bukan pengirim',
    tangkapan.length === 1
    && tangkapan[0].url === '/push/pemeriksa',
    JSON.stringify(tangkapan.map(t => t.url)));
  const isiChat = tangkapan.length
    ? dekripsi(langPemeriksa, tangkapan[0].badan) : '';
  cek('isi push chat umum tanpa isi chat/nama klien',
    isiChat.includes('pesan baru di chat anev')
    && !isiChat.includes('Halo483')
    && !isiChat.includes('KlienRahasia483'), isiChat);
  // Matikan di perangkat ini.
  x = await panggil(cookiePenulis, '/api/profil/notifikasi/langganan',
    'DELETE', { endpoint: langPenulis.sub.endpoint });
  cek('matikan langganan perangkat', x.r.ok);
  x = await panggil(cookiePenulis, '/api/profil/notifikasi');
  cek('jumlah perangkat penulis kembali 0',
    x.body.jumlah_perangkat === 0, JSON.stringify(x.body));
  // sw.js + manifest tersaji.
  let r = await fetch(sv.base + '/sw.js');
  cek('sw.js tersaji', r.ok && (await r.text()).includes('showNotification'));
  r = await fetch(sv.base + '/manifest.webmanifest');
  cek('manifest tersaji', r.ok
    && (await r.text()).includes('standalone'));
} finally {
  await sv.berhenti();
  mock.close();
}
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
