// Uji v3.40 — Mona klien spesifik bernama + sapaan
// (Fayhsa 24 Des 2026 02:34 WIB). Nama karangan, sandbox
// database samaran, tanpa Playwright.
// Jalankan: node tools/test-v340.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 400)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js', 'lib/chatbot-mona-v319.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.40 satu sumber',
  app.includes("const APP_VERSION = 'v3.46';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.40 sesudah v3.39 + aturan hidup',
  arsip.indexOf('## Definisi v3.40') > arsip.indexOf('## Definisi v3.39')
  && agents.includes('Mona klien spesifik bernama + sapaan (v3.40'));

console.log('== Unit sapaan + nama spesifik ==');
const requireCjs = createRequire(import.meta.url);
const mona = requireCjs(path.join(akar, 'lib', 'chatbot-mona-v319.js'));
for (const q of ['halo mona sayang', 'halo', 'hai mona', 'selamat pagi mona',
  'selamat malam', 'assalamualaikum mona', 'mona sayang']) {
  const j = mona.jawabanSapaanMonaV340(q);
  cek(`sapaan "${q}" dijawab sapaan balik, bukan terima kasih`,
    mona.klasifikasikanMonaV319(q) === 'sapaan'
    && /(halo|selamat|waalaikumsalam)/i.test(j) && !/^terima kasih/i.test(j), j);
}
cek('selamat pagi dibalas selamat pagi',
  mona.jawabanSapaanMonaV340('selamat pagi mona').startsWith('Selamat pagi'));
for (const [q, nama] of [
  ['aku mau nanya dong si Budi Samaran340 itu kapan berakhir ya ?', 'Budi Samaran340'],
  ['klien Budi Samaran340 kapan berakhirnya ?', 'Budi Samaran340'],
  ['Budi Samaran340 wajib lapornya kapan', 'Budi Samaran340'],
  ['status klien Budi Samaran340', 'Budi Samaran340'],
  ['siapa PK klien Budi Samaran340', 'Budi Samaran340'],
  ['program klien Budi Samaran340 apa', 'Budi Samaran340'],
]) {
  cek(`spesifik "${q}"`, mona.klasifikasikanMonaV319(q) === 'klien-spesifik'
    && mona.namaDicariMonaV340(q) === nama,
    mona.klasifikasikanMonaV319(q) + ' / ' + mona.namaDicariMonaV340(q));
}
for (const [q, harap] of [
  ['klien aku yang berakhir tahun besok ?', 'pengakhiran'],
  ['klien berakhir tahun 2027 siapa saja', 'pengakhiran'],
  ['pengakhiran terdekat siapa', 'pengakhiran'],
  ['wajib lapor hari ini mona', 'wajlap'],
  ['halo, wajib lapor hari ini siapa', 'wajlap'],
  ['makasih mona', 'sanjungan'],
]) {
  cek(`generik tetap "${q}" -> ${harap}`,
    mona.klasifikasikanMonaV319(q) === harap, mona.klasifikasikanMonaV319(q));
}

console.log('== Dua kategori: Monalisa detail, luar diayun ==');
for (const [q, harap] of [
  ['klien saya siapa saja', 'klien-berjalan'],
  ['litmas saya tenggatnya kapan', 'tenggat'],
  ['wajib lapor besok siapa', 'wajlap'],
  ['klien berakhir bulan depan siapa', 'pengakhiran'],
  ['jadwal sidang tpp saya', 'sidang-saya'],
  ['anev itu gimana alurnya', 'panduan-anev'],
  ['cara ambil nomor sprint', 'panduan-sprint'],
  ['registrasi klien baru caranya', 'panduan-registrasi'],
  ['asesmen rri cara isinya', 'panduan-asesmen'],
  ['admin api isinya apa', 'panduan-admin-api'],
  ['kritik saran kirimnya gimana', 'panduan-kritik'],
  ['penjamin klien gimana gantinya', 'panduan-penjamin'],
  ['izin luar negeri prosesnya gimana', 'panduan-izin'],
  ['klien arsip lihatnya dimana', 'panduan-arsip'],
  ['lupa password gimana', 'panduan-akun'],
  ['hak akses menu siapa yang ubah', 'panduan-akun'],
  ['srikandi uploadnya dimana', 'bantuan'],
  ['menu profil klien dimana', 'bantuan'],
  ['pengawasan itu apa', 'panduan-pengawasan'],
  ['pendampingan anak caranya', 'panduan-pendampingan'],
]) {
  cek(`terkait Monalisa "${q}" -> ${harap}`,
    mona.klasifikasikanMonaV319(q) === harap, mona.klasifikasikanMonaV319(q));
}
for (const q of ['cuaca besok bagaimana?', 'makan apa enaknya ya',
  'lagi capek banget nih', 'nonton bola seru ya', 'kasih joke lucu dong',
  'apa kabar mona', 'hobi kamu apa']) {
  const j = mona.jawabanLuarMonaV340(q);
  cek(`luar Monalisa "${q}" diayun + diarahkan balik`,
    mona.klasifikasikanMonaV319(q) === 'luar-monalisa'
    && /Monalisa/.test(j) && !/di luar cakupan/.test(j) && j.length > 80, j);
}
cek('hukum/keputusan tetap batasan, bukan diayun',
  mona.klasifikasikanMonaV319('apakah klien ini layak PB menurut pasal?') === null);

console.log('== AI lokal siaga terus ==');
const libAi = readFileSync('lib/ai-lokal-v310.js', 'utf8');
const serverTeks = readFileSync('server.js', 'utf8');
cek('tidak ada lepas idle 20 menit lagi',
  !libAi.includes('LEPAS_IDLE_MS') && !libAi.includes('timerLepas'));
cek('watchdog siaga + restart otomatis proses mati',
  libAi.includes('mulaiSiagaAiLokalV340')
  && libAi.includes('setInterval(cekSiagaAiLokalV340, 60 * 1000)')
  && libAi.includes('cekSiagaAiLokalV340(), 10000'));
cek('server start memulai siaga berdasar saklar AI',
  serverTeks.includes('mulaiSiagaAiLokalV340(')
  && serverTeks.includes('konfigurasiAiV310().saklarAktif'));
const ai = requireCjs(path.join(akar, 'lib', 'ai-lokal-v310.js'));
cek('status memuat siaga, saklar mati tidak memanaskan',
  'siaga' in ai.statusAiV310()
  && ai.mulaiSiagaAiLokalV340(() => false) === true
  && ai.cekSiagaAiLokalV340() === false);

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v340-'));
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
async function jalankanServer(dir) {
  const port = 37450 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v340-sandbox' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_AI_URL; delete env.MONALISA_AI_EXE; delete env.MONALISA_AI_MODEL;
  const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 240000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null) throw new Error('server uji mati:\n' + keluaran.slice(-2000));
    try { const r = await fetch(base + '/'); if (r.ok) break; } catch (e) {}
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
  return h;
}
const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')
  + '-' + String(d.getDate()).padStart(2, '0');
const geserHari = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const thnDepan = new Date().getFullYear() + 1;

console.log('== Sandbox: klien spesifik sesuai hak akses ==');
const dir = buatSandbox();
let sv = await jalankanServer(dir);
await sv.berhenti();
{
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const pkA = db.prepare("SELECT * FROM users WHERE username='pk_contoh'").get();
  db.prepare("UPDATE users SET jenis_kelamin='L' WHERE username='pk_contoh'").run();
  db.prepare(`INSERT INTO users (username, password_hash, nama, peran, seksi, aktif, must_change_password, jabatan_fungsional)
    VALUES ('pk_kedua340', ?, 'PK Kedua Samaran340', 'PK', 'UMUM', 1, 0, 'PK_MUDA')`)
    .run(pkA.password_hash);
  const pkB = db.prepare("SELECT id FROM users WHERE username='pk_kedua340'").get();
  let urut = 9400;
  const tanam = (nama, pkId, tglAkhir) => {
    urut++;
    const mulai = geserHari(-60);
    const info = db.prepare(`INSERT INTO klien
      (no_registrasi, no_register_lama, nama, kategori, jenis_program, pk_id, status, tgl_mulai, tgl_akhir)
      VALUES (?, ?, ?, 'Dewasa', 'PB', ?, 'Pembimbingan', ?, ?)`)
      .run(urut + '/DW/XII/2026', 'PB.' + urut, nama, String(pkId), mulai, tglAkhir);
    db.prepare(`INSERT INTO kedudukan_hukum
      (klien_id, tahap, jenis, program, tgl_mulai, tgl_akhir, pk_id, status)
      VALUES (?, 'PASCA_AJUDIKASI', 'Pembimbingan PB', 'PB', ?, ?, ?, 'Aktif')`)
      .run(String(Number(info.lastInsertRowid)), mulai, tglAkhir, String(pkId));
    return Number(info.lastInsertRowid);
  };
  tanam('Budi Samaran340', pkA.id, thnDepan + '-04-17');
  tanam('Budi Samaran340 Wijaya', pkA.id, thnDepan + '-08-09');
  tanam('Budi Samaran340 Pratama', pkA.id, thnDepan + '-09-10');
  tanam('MilikLain Samaran340', pkB.id, thnDepan + '-05-05');
  const kidBerakhir = tanam('Selesai Samaran340', pkA.id,
    (new Date().getFullYear() - 1) + '-05-10');
  db.prepare("UPDATE klien SET status='Selesai', tgl_pengakhiran=?, alasan_pengakhiran='Selesai' WHERE id=?")
    .run((new Date().getFullYear() - 1) + '-05-10', kidBerakhir);
  db.prepare("UPDATE kedudukan_hukum SET status='Selesai' WHERE klien_id=?")
    .run(String(kidBerakhir));
  db.close();
}
sv = await jalankanServer(dir);
try {
  const pk = await login(sv.base, 'pk_contoh', 'pk123');
  cek('login PK sandbox', pk.ok);
  const tanya = async (pesan) => {
    const r = await fetch(sv.base + '/api/chatbot-mona', {
      method: 'POST',
      headers: { Cookie: pk.cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ pesan }) });
    return { r, body: await r.json().catch(() => ({})) };
  };
  let x = await tanya('halo mona sayang');
  cek('halo mona sayang: sapaan balik Bapak, bukan terima kasih',
    x.body.lingkup === 'sapaan' && /halo juga, bapak/i.test(x.body.jawaban || '')
    && !JSON.stringify(x.body).includes('Bapak/Ibu'),
    JSON.stringify(x.body).slice(0, 300));
  x = await tanya('selamat pagi mona');
  cek('selamat pagi dibalas selamat pagi',
    x.body.lingkup === 'sapaan' && (x.body.jawaban || '').startsWith('Selamat pagi, Bapak'));
  for (const q of ['aku mau nanya dong si Budi Samaran340 itu kapan berakhir ya ?',
    'klien Budi Samaran340 kapan berakhirnya ?']) {
    x = await tanya(q);
    const j = x.body.jawaban || '';
    // v3.42 — nama persis utuh menang atas nama mirip yang
    // lebih panjang: dijawab langsung, bukan generik 30 hari.
    cek(`"${q}" nama persis dijawab langsung, bukan generik 30 hari`,
      x.body.lingkup === 'klien-spesifik' && !x.body.ambigu
      && !j.includes('30 hari') && j.includes('17 April ' + thnDepan),
      JSON.stringify(x.body).slice(0, 400));
  }
  x = await tanya('klien Budi Samaran340 Wijaya kapan berakhirnya ?');
  cek('nama lengkap jelas: tanggal berakhir persis + status + PK',
    x.body.lingkup === 'klien-spesifik'
    && (x.body.jawaban || '').includes('9 Agustus ' + thnDepan)
    && (x.body.jawaban || '').includes('Aktif Bimbingan')
    && (x.body.jawaban || '').includes('PK penanggung jawabnya'),
    JSON.stringify(x.body).slice(0, 400));
  x = await tanya('klien Selesai Samaran340 kapan berakhirnya ?');
  cek('klien berakhir: status Berakhir + tanggal persis',
    x.body.lingkup === 'klien-spesifik'
    && (x.body.jawaban || '').includes('statusnya Berakhir')
    && (x.body.jawaban || '').includes('10 Mei ' + (new Date().getFullYear() - 1)),
    JSON.stringify(x.body).slice(0, 400));
  x = await tanya('klien Tidakada Samaran340 kapan berakhirnya ?');
  cek('tidak ditemukan: jujur menyebut nama dicari, bukan generik',
    x.body.lingkup === 'klien-spesifik'
    && (x.body.jawaban || '').includes('"Tidakada Samaran340"')
    && (x.body.jawaban || '').includes('tidak aku temukan')
    && !(x.body.jawaban || '').includes('30 hari'),
    JSON.stringify(x.body).slice(0, 400));
  x = await tanya('klien MilikLain Samaran340 kapan berakhirnya ?');
  cek('klien PK lain tidak bocor: tidak ditemukan di hak akses',
    x.body.lingkup === 'klien-spesifik'
    && (x.body.jawaban || '').includes('tidak aku temukan')
    && !(x.body.jawaban || '').includes('5 Mei'),
    JSON.stringify(x.body).slice(0, 400));
  x = await tanya('cuaca besok bagaimana?');
  cek('sandbox luar Monalisa diayun ramah + jembatan Monalisa',
    x.body.lingkup === 'luar-monalisa'
    && /Monalisa/.test(x.body.jawaban || '')
    && !/di luar cakupan/.test(x.body.jawaban || ''),
    JSON.stringify(x.body).slice(0, 300));
  x = await tanya('lagi capek banget nih mona');
  cek('sandbox curhat ringan dijawab hangat',
    x.body.lingkup === 'luar-monalisa' && /Bapak/.test(x.body.jawaban || ''),
    JSON.stringify(x.body).slice(0, 300));
  x = await tanya('klien aku yang berakhir tahun besok ?');
  cek('rentang tahun besok tetap generik daftar',
    x.body.lingkup === 'pengakhiran'
    && JSON.stringify(x.body).includes('pada tahun ' + thnDepan),
    JSON.stringify(x.body).slice(0, 300));
} finally {
  await sv.berhenti();
}
console.log(`\nv3.40: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
