// Uji v2.30 — Email otomatis Resend domain elbar.my.id:
// pengaturan hanya Admin TU, API key tersamar (tidak pernah utuh
// di UI/log/audit), Kirim Email Uji sukses/gagal jujur, email
// penunjukan PK mendampingi WhatsApp (ringkasan + tautan sprint,
// tanpa data penjamin/agama/perkara), nonaktif/tanpa key alur
// tetap sukses tanpa kiriman. Resend + Fonnte dimock lokal
// (NODE_ENV=test), TIDAK ada email/WhatsApp asli.
// Jalankan dari root salinan uji: node tools/test-v230.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createRequire } from 'node:module';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 600)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const srv = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const requireCjs = createRequire(import.meta.url);
const emailResend = requireCjs(path.join(akar, 'lib', 'email-resend.js'));
const API_KEY_UJI = 're_uji_1234567890abcdwxyz';

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js', 'lib/email-resend.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.30',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.62';"));
cek('definisi v2.30 di arsip sesudah v2.29, sebelum Sebelum push',
  arsip.indexOf('## Definisi v2.30') > arsip.indexOf('## Definisi v2.29')
  && arsip.indexOf('## Definisi v2.30') < arsip.indexOf('## Sebelum push'));
cek('aturan hidup AGENTS: email Resend v2.30 + bawaan pengirim',
  agents.includes('Email otomatis Resend (v2.30)')
  && agents.includes('monalisa@elbar.my.id'));
cek('dependensi 10 termasuk sharp v2.59',
  Object.keys(pkg.dependencies).length === 10 && !!pkg.dependencies.sharp);
cek('server: endpoint admin-email + pemicu penunjukan yang sama',
  srv.includes("app.get('/api/admin-email'")
  && srv.includes("app.put('/api/admin-email/pengaturan'")
  && srv.includes("app.post('/api/admin-email/uji'")
  && srv.includes('kirimEmailPenunjukanSegarV230'));
cek('UI: kartu Email Otomatis + tombol Kirim Email Uji',
  app.includes('Email Otomatis') && app.includes('Kirim Email Uji')
  && app.includes('afSimpanEmail') && app.includes('afKirimEmailUji'));

console.log('== Unit lib email-resend ==');
cek('samarkanApiKey hanya ujung, key pendek tertutup penuh',
  emailResend.samarkanApiKey(API_KEY_UJI) === '••••wxyz'
  && emailResend.samarkanApiKey('pendek') === '••••'
  && emailResend.samarkanApiKey('') === null);
cek('normalisasiEmail menolak alamat rusak',
  emailResend.normalisasiEmail(' PK@Contoh.COM ') === 'pk@contoh.com'
  && emailResend.normalisasiEmail('bukan-email') === null
  && emailResend.normalisasiEmail('a b@contoh.com') === null);
{
  const isi = emailResend.renderEmailPenunjukan({
    namaPk: 'PK Uji', noRegister: '1/Lit.PB/2026', namaKlien: 'Klien Uji',
    jenisLabel: 'Pembebasan Bersyarat (PB)', asalSurat: 'Lapas Uji',
    deadline: '2026-12-28', sprintUrl: 'https://docs.google.com/document/d/uji',
  });
  cek('template penunjukan: subjek + ringkasan + tautan sprint',
    isi.subjek.includes('Penunjukan PK') && isi.teks.includes('Klien Uji')
    && isi.teks.includes('28 Desember 2026')
    && isi.teks.includes('https://docs.google.com/document/d/uji')
    && isi.html.includes('Klien Uji'));
  const lokal = emailResend.renderEmailPenunjukan({
    namaPk: 'PK Uji', sprintUrl: 'http://localhost:3001/sprint',
  });
  cek('tautan localhost tidak pernah ikut email',
    !lokal.teks.includes('localhost') && lokal.teks.includes('Tugas Saya'));
}
{
  let tertangkap = null;
  const hasil = await emailResend.kirimEmailResend({
    apiKey: API_KEY_UJI, dariNama: 'Monalisa Bapas Jakarta Barat',
    dariEmail: 'monalisa@elbar.my.id', ke: 'pk@contoh.com',
    subjek: 'Uji', teks: 'isi', html: '<p>isi</p>',
    fetchImpl: async (url, opt) => {
      tertangkap = { url, opt };
      return { ok: true, status: 200, json: async () => ({ id: 'email-uji-1' }) };
    },
  });
  const body = JSON.parse(tertangkap.opt.body);
  cek('kirim Resend: endpoint + Bearer + from/to/subject benar',
    hasil.ok && tertangkap.url === 'https://api.resend.com/emails'
    && tertangkap.opt.headers.Authorization === `Bearer ${API_KEY_UJI}`
    && body.from === 'Monalisa Bapas Jakarta Barat <monalisa@elbar.my.id>'
    && body.to[0] === 'pk@contoh.com' && body.subject === 'Uji');
  const gagal401 = await emailResend.kirimEmailResend({
    apiKey: API_KEY_UJI, dariEmail: 'monalisa@elbar.my.id',
    ke: 'pk@contoh.com', subjek: 'Uji', teks: 'isi',
    fetchImpl: async () => ({ ok: false, status: 401,
      json: async () => ({ message: `key ${API_KEY_UJI} ditolak` }) }),
  });
  cek('gagal 401: alasan ramah, API key teredaksi dari respons',
    !gagal401.ok && gagal401.alasan.includes('periksa API key')
    && !String(gagal401.respons).includes(API_KEY_UJI));
  const tanpaKey = await emailResend.kirimEmailResend({
    apiKey: '', dariEmail: 'monalisa@elbar.my.id',
    ke: 'pk@contoh.com', subjek: 'Uji', teks: 'isi',
    fetchImpl: async () => { throw new Error('tidak boleh dipanggil'); },
  });
  cek('tanpa API key: dilewati, tanpa panggilan keluar',
    tanpaKey.dilewati && !tanpaKey.ok);
}

// ---------- server sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v230-'));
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
  return dir;
}
let portBerikut = 32230 + Math.floor(Math.random() * 300);
async function jalankanServer(dir, envTambah = {}) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'dummy-uji-v230', NODE_ENV: 'test', TZ: 'Asia/Jakarta',
    ...envTambah };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  const anak = spawn('node', ['server.js'],
    { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 240000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null)
      throw new Error('server uji mati:\n' + keluaran.slice(-2000));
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
    headers: { Cookie: cookie, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}
const bacaCapture = (f) => existsSync(f)
  ? readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l))
  : [];
async function tunggu(fn, batasMs = 15000) {
  const batas = Date.now() + batasMs;
  while (Date.now() < batas) { if (fn()) return true; await tidur(250); }
  return fn();
}

console.log('== Sandbox: pengaturan, uji, penunjukan ==');
const dir = buatSandbox();
const captureEmail = path.join(dir, 'capture-email.jsonl');
const captureWa = path.join(dir, 'capture-wa.jsonl');
const sv = await jalankanServer(dir, {
  RESEND_MOCK_MODE: 'sukses', RESEND_MOCK_CAPTURE_FILE: captureEmail,
  FONNTE_MOCK_MODE: 'sukses', FONNTE_MOCK_CAPTURE_FILE: captureWa,
});
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  const kepala = await login(sv.base, 'kepala', 'kepala123');
  await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'pk_email230', password: 'uji12345', nama: 'PK Email 230',
      peran: 'PK', seksi: 'BKD', nip: '199001012020012230',
      jabatan_fungsional: 'PK_MUDA' });
  const pk = await login(sv.base, 'pk_email230', 'uji12345');
  cek('login peran uji', admin.ok && kepala.ok && pk.ok);

  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.prepare("UPDATE users SET email='pk230@contoh.com', no_telp='6281234567890' WHERE id=?").run(pk.id);
  const buatLitmas = (nomor, nama) => {
    const klienId = db.prepare(
      `INSERT INTO klien (nama,kategori,no_registrasi,jenis_program,pk_id,status,agama)
       VALUES (?,'Dewasa',?,'PB',?,'Litmas','AgamaRahasia230')`)
      .run(nama, `REG-2026-${nomor}`, pk.id).lastInsertRowid;
    db.prepare(
      `INSERT INTO penjamin (klien_id,nama,hubungan,alamat,no_telp,status)
       VALUES (?,'Penjamin 230','Istri','AlamatRahasia230','6289999999999','Aktif')`).run(klienId);
    const litmasId = db.prepare(
      `INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,deadline,status,jenis_litmas,pk_id,sprint_url)
       VALUES (?,?, 'Lapas Uji 230','2026-12-20','2026-12-28','Diproses','PB',?,
         'https://docs.google.com/document/d/sprint230')`)
      .run(klienId, `${nomor}/Lit.PB/20/XII/2026`, pk.id).lastInsertRowid;
    return { klienId, litmasId };
  };
  const tunjuk = async (litmasId, klienId) => api(sv.base, admin.cookie,
    'POST', '/api/tugas',
    { klien_id: Number(klienId), litmas_id: Number(litmasId),
      pk_id: pk.id, jenis_tugas: 'Laksanakan Litmas PB' });
  const emailLog = () => db.prepare('SELECT * FROM email_log ORDER BY id').all();

  // Bawaan + gerbang peran.
  const awal = await api(sv.base, admin.cookie, 'GET', '/api/admin-email');
  cek('bawaan: pengirim monalisa@elbar.my.id + nama Monalisa Bapas Jakarta Barat, belum aktif',
    awal.ok && awal.json.email.pengirim === 'monalisa@elbar.my.id'
    && awal.json.email.nama_pengirim === 'Monalisa Bapas Jakarta Barat'
    && awal.json.email.aktif === false && awal.json.email.saklar_aktif === true,
    JSON.stringify(awal.json));
  cek('Kepala + PK ditolak 403 semua API email',
    (await api(sv.base, kepala.cookie, 'GET', '/api/admin-email')).status === 403
    && (await api(sv.base, pk.cookie, 'GET', '/api/admin-email')).status === 403
    && (await api(sv.base, kepala.cookie, 'PUT', '/api/admin-email/pengaturan',
      { aktif: false })).status === 403
    && (await api(sv.base, pk.cookie, 'POST', '/api/admin-email/uji',
      { email: 'pk230@contoh.com' })).status === 403);

  // Tanpa API key: uji jujur dilewati, penunjukan tetap sukses.
  const ujiTanpaKey = await api(sv.base, admin.cookie, 'POST',
    '/api/admin-email/uji', { email: 'pk230@contoh.com' });
  cek('uji tanpa API key: DILEWATI jujur, tanpa kiriman',
    ujiTanpaKey.ok && ujiTanpaKey.json.status === 'DILEWATI'
    && bacaCapture(captureEmail).length === 0, JSON.stringify(ujiTanpaKey.json));
  const l0 = buatLitmas('2300', 'Klien Tanpa Key 230');
  const t0 = await tunjuk(l0.litmasId, l0.klienId);
  cek('penunjukan tanpa API key tetap sukses',
    t0.ok && !!t0.json.id, JSON.stringify(t0.json));
  await tunggu(() => emailLog().some(r => r.jenis === 'PENUNJUKAN'));
  cek('email penunjukan tanpa key tercatat DILEWATI, nol kiriman',
    emailLog().some(r => r.jenis === 'PENUNJUKAN' && r.status === 'DILEWATI')
    && bacaCapture(captureEmail).length === 0);

  // Simpan pengaturan: key tersamar, tidak bocor.
  const simpan = await api(sv.base, admin.cookie, 'PUT',
    '/api/admin-email/pengaturan',
    { api_key: API_KEY_UJI, pengirim: 'monalisa@elbar.my.id',
      nama_pengirim: 'Monalisa Bapas Jakarta Barat', aktif: true });
  cek('simpan pengaturan: aktif + key tersamar, nilai utuh tidak tampil',
    simpan.ok && simpan.json.email.aktif === true
    && simpan.json.email.api_key.tersamar === '••••wxyz'
    && !simpan.teks.includes(API_KEY_UJI), simpan.teks.slice(0, 300));
  const sesudah = await api(sv.base, admin.cookie, 'GET', '/api/admin-email');
  cek('GET pengaturan tidak memuat API key utuh',
    sesudah.ok && !sesudah.teks.includes(API_KEY_UJI));
  const auditBocor = db.prepare(
    "SELECT COUNT(*) c FROM aktivitas WHERE detail LIKE ?").get(`%${API_KEY_UJI}%`).c;
  const auditLogBocor = db.prepare(
    "SELECT COUNT(*) c FROM audit_log WHERE detail LIKE ?").get(`%${API_KEY_UJI}%`).c;
  cek('audit aktivitas + audit_log tanpa API key utuh',
    Number(auditBocor) === 0 && Number(auditLogBocor) === 0);
  cek('pengirim rusak ditolak 400',
    (await api(sv.base, admin.cookie, 'PUT', '/api/admin-email/pengaturan',
      { pengirim: 'bukan-email' })).status === 400);

  // Email uji sukses.
  const uji = await api(sv.base, admin.cookie, 'POST',
    '/api/admin-email/uji', { email: 'pk230@contoh.com' });
  const capUji = bacaCapture(captureEmail);
  cek('Kirim Email Uji sukses ke alamat isian dari pengirim domain',
    uji.ok && uji.json.status === 'TERKIRIM' && capUji.length === 1
    && capUji[0].to === 'pk230@contoh.com'
    && capUji[0].from === 'Monalisa Bapas Jakarta Barat <monalisa@elbar.my.id>'
    && capUji[0].subject === 'Email uji Monalisa',
    JSON.stringify(capUji));

  // Token Fonnte mock supaya WhatsApp penunjukan ikut terkirim.
  await api(sv.base, admin.cookie, 'PUT', '/api/admin-fonnte/token',
    { token: 'token-fonnte-uji-230' });

  // Penunjukan: WhatsApp + email, ringkasan aman.
  const l1 = buatLitmas('2301', 'Klien Email 230');
  const t1 = await tunjuk(l1.litmasId, l1.klienId);
  cek('penunjukan aktif sukses', t1.ok && !!t1.json.id, JSON.stringify(t1.json));
  await tunggu(() => bacaCapture(captureEmail).length >= 2);
  const cap = bacaCapture(captureEmail);
  const emailTunjuk = cap[cap.length - 1] || {};
  cek('email penunjukan terkirim ke email PK + tautan sprint',
    emailTunjuk.to === 'pk230@contoh.com'
    && String(emailTunjuk.subject).includes('Penunjukan PK')
    && String(emailTunjuk.text).includes('Klien Email 230')
    && String(emailTunjuk.text).includes('https://docs.google.com/document/d/sprint230'),
    JSON.stringify(emailTunjuk));
  cek('email tanpa data penjamin/agama sensitif',
    !String(emailTunjuk.text).includes('AlamatRahasia230')
    && !String(emailTunjuk.text).includes('6289999999999')
    && !String(emailTunjuk.text).includes('AgamaRahasia230'));
  await tunggu(() => bacaCapture(captureWa).length >= 1);
  cek('WhatsApp penunjukan tetap terkirim mendampingi email',
    bacaCapture(captureWa).some(m => String(m.message).includes('Klien Email 230')));
  cek('log email penunjukan TERKIRIM',
    emailLog().some(r => r.jenis === 'PENUNJUKAN' && r.status === 'TERKIRIM'
      && r.tujuan === 'pk230@contoh.com'));

  // Pemicu ulang tugas sama: tidak dobel.
  await tunjuk(l1.litmasId, l1.klienId);
  await tidur(1200);
  cek('penunjukan ulang tugas sama tidak mengirim email dobel',
    bacaCapture(captureEmail).length === 2,
    JSON.stringify(bacaCapture(captureEmail).map(c => c.subject)));

  // Saklar mati: penunjukan sukses, nol kiriman baru.
  await api(sv.base, admin.cookie, 'PUT', '/api/admin-email/pengaturan',
    { aktif: false });
  const l2 = buatLitmas('2302', 'Klien Saklar Mati 230');
  const t2 = await tunjuk(l2.litmasId, l2.klienId);
  cek('penunjukan saklar mati tetap sukses', t2.ok && !!t2.json.id);
  await tunggu(() => emailLog().some(r => r.status === 'DILEWATI'
    && String(r.alasan).includes('nonaktif')));
  cek('saklar mati: DILEWATI tercatat, nol kiriman baru',
    bacaCapture(captureEmail).length === 2);
  const ujiMati = await api(sv.base, admin.cookie, 'POST',
    '/api/admin-email/uji', { email: 'pk230@contoh.com' });
  cek('uji saklar mati jujur DILEWATI',
    ujiMati.ok && ujiMati.json.status === 'DILEWATI'
    && bacaCapture(captureEmail).length === 2);
  db.close();
} finally { await sv.berhenti(); }

console.log('== Sandbox: uji gagal jujur (mock gagal) ==');
{
  const dir2 = buatSandbox();
  const cap2 = path.join(dir2, 'capture-email.jsonl');
  const sv2 = await jalankanServer(dir2, {
    RESEND_MOCK_MODE: 'gagal', RESEND_MOCK_CAPTURE_FILE: cap2,
    FONNTE_MOCK_MODE: 'sukses',
  });
  try {
    const admin = await login(sv2.base, 'admin', 'admin123');
    await api(sv2.base, admin.cookie, 'PUT', '/api/admin-email/pengaturan',
      { api_key: API_KEY_UJI, aktif: true });
    const uji = await api(sv2.base, admin.cookie, 'POST',
      '/api/admin-email/uji', { email: 'pk230@contoh.com' });
    cek('uji gagal: status GAGAL + alasan jujur, bukan pura-pura terkirim',
      uji.ok && uji.json.status === 'GAGAL' && !!uji.json.alasan,
      JSON.stringify(uji.json));
    const log = await api(sv2.base, admin.cookie, 'GET', '/api/admin-email/log');
    cek('log uji gagal tercatat + tanpa API key utuh',
      log.ok && log.json.rows.some(r => r.jenis === 'UJI' && r.status === 'GAGAL')
      && !log.teks.includes(API_KEY_UJI));
  } finally { await sv2.berhenti(); }
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
