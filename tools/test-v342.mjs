// Uji v3.42 — Mona nama klien disebut langsung dijawab
// datanya (Fayhsa 24 Des 2026 02:54 WIB). Nama karangan
// ber-bin/binti, sandbox database samaran, tanpa Playwright.
// Jalankan: node tools/test-v342.mjs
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
cek('APP_VERSION v3.42 satu sumber',
  app.includes("const APP_VERSION = 'v3.42';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.42 sesudah v3.41 + aturan hidup',
  arsip.indexOf('## Definisi v3.42') > arsip.indexOf('## Definisi v3.41')
  && agents.includes('Mona nama klien disebut langsung dijawab (v3.42'));

console.log('== Unit: nama disebut = spesifik ==');
const requireCjs = createRequire(import.meta.url);
const mona = requireCjs(path.join(akar, 'lib', 'chatbot-mona-v319.js'));
for (const [q, nama] of [
  ['kamu tau Budi Samaran342 bin Pepen Samaran342 gak ?',
    'Budi Samaran342 bin Pepen Samaran342'],
  ['cek klien Budi Samaran342 bin Pepen Samaran342 dong',
    'Budi Samaran342 bin Pepen Samaran342'],
  ['Budi Samaran342 bin Pepen Samaran342 itu siapa',
    'Budi Samaran342 bin Pepen Samaran342'],
  ['si Budi Samaran342 bin Pepen Samaran342',
    'Budi Samaran342 bin Pepen Samaran342'],
  ['klien Sari Samaran342 binti Dedi Samaran342',
    'Sari Samaran342 binti Dedi Samaran342'],
  ['kenal Sari Samaran342 binti Dedi Samaran342 nggak',
    'Sari Samaran342 binti Dedi Samaran342'],
  ['cek Budi Samaran342 dong', 'Budi Samaran342'],
  ['klien Budi Samaran342 kapan berakhirnya ?', 'Budi Samaran342'],
]) {
  cek(`spesifik "${q}"`, mona.klasifikasikanMonaV319(q) === 'klien-spesifik'
    && mona.namaDicariMonaV340(q) === nama,
    mona.klasifikasikanMonaV319(q) + ' / ' + mona.namaDicariMonaV340(q));
}
for (const [q, harap] of [
  ['cek klien saya dong', 'beban'],
  ['klien berjalan siapa saja', 'klien-berjalan'],
  ['klien aku yang berakhir tahun besok ?', 'pengakhiran'],
  ['wajib lapor hari ini mona', 'wajlap'],
  ['halo mona sayang', 'sapaan'],
  ['cuaca besok bagaimana?', 'luar-monalisa'],
  ['cara registrasi klien baru', 'panduan-registrasi'],
  ['cek data saya dong', 'data-ambigu'],
]) {
  cek(`tanpa nama tetap "${q}" -> ${harap}`,
    mona.klasifikasikanMonaV319(q) === harap, mona.klasifikasikanMonaV319(q));
}
cek('penilaian hukum bernama tetap bukan spesifik',
  mona.klasifikasikanMonaV319(
    'apakah klien Budi Samaran342 layak PB menurut pasal?') === null);

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v342-'));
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
  const port = 37650 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v342-sandbox' };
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

console.log('== Penenang gaul akrab + tunggu lama + aku/kamu ==');
const appTeks = app;
cek('penenang sopan gaul akrab berganti-ganti',
  appTeks.includes('Sebentar ya, Bapak/Ibu, lagi aku cek datanya')
  && appTeks.includes('Ditunggu bentar ya, lagi aku tarik datanya buat kamu')
  && appTeks.includes('15000 + i * 20000'));
cek('batas tunggu Mona diperpanjang 6 menit, bukan 90 detik',
  appTeks.includes("timeoutMs: 360000") && !appTeks.includes('timeoutMs: 90000'));
cek('gagal jujur + Coba lagi mengulang pertanyaan sama',
  appTeks.includes('jawabanku terlalu lama datang')
  && appTeks.includes("coba.textContent = 'Coba lagi'")
  && appTeks.includes('kirimMonaV319(t.cepat, t.labelCepat, { pesan: t.pesan })'));
const gaya = mona.terapkanSapaanMonaV335(
  'Baik, Bapak/Ibu. Saya cekkan untuk Bapak/Ibu, tugas Bapak/Ibu di Tugas Saya ya.',
  { jenis_kelamin: 'L', nama: 'X' });
cek('aku/kamu: sapaan awal tetap, sesudahnya kamu, Mona aku, menu utuh',
  gaya === 'Baik, Bapak. Aku cekkan untuk kamu, tugas kamu di Tugas Saya ya.', gaya);
const panduan = mona.terapkanSapaanMonaV335(
  mona.jawabanPanduanMonaV330('panduan-sprint'), { jenis_kelamin: 'P', nama: 'X' });
cek('panduan aku/kamu tanpa Bapak/Ibu/saya berulang',
  panduan.startsWith('Baik, Ibu.') && !panduan.includes('Bapak/Ibu')
  && !/\bsaya\b/i.test(panduan.replace('Tugas Saya', '')), panduan);

cek('penenang hanya pertanyaan data, sapaan ringan tanpa penenang',
  appTeks.includes('pertanyaanDataMona')
  && appTeks.includes('if (!cepat && pertanyaanDataMona)'));
cek('bekal contoh percakapan few-shot nama karangan di arahan Mona',
  mona.PROMPT_SISTEM_MONA_V319.includes('Bekal contoh percakapan')
  && mona.PROMPT_SISTEM_MONA_V319.includes('Budi Contoh bin Dedi Contoh')
  && mona.PROMPT_SISTEM_MONA_V319.includes('bukan latih ulang model')
  && mona.PROMPT_SISTEM_MONA_V319.includes('wajib lapor hari ini siapa')
  && mona.PROMPT_SISTEM_MONA_V319.includes('cuaca besok gimana'));
const sapaanHalo = mona.terapkanSapaanMonaV335(
  mona.jawabanSapaanMonaV340('halo mona sayang'), { nama: 'Administrator TU' });
cek('sapaan sekali hangat akrab, nama tidak diulang, aku/kamu',
  sapaanHalo.startsWith('Halo juga, Administrator TU.')
  && (sapaanHalo.match(/Administrator TU/g) || []).length === 1
  && sapaanHalo.includes('bantu kamu') && !/\bsaya\b/i.test(sapaanHalo),
  sapaanHalo);

console.log('== Sandbox: nama disebut dijawab data, hak akses utuh ==');
const dir = buatSandbox();
let sv = await jalankanServer(dir);
await sv.berhenti();
{
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const pkA = db.prepare("SELECT * FROM users WHERE username='pk_contoh'").get();
  db.prepare("UPDATE users SET jenis_kelamin='L' WHERE username='pk_contoh'").run();
  db.prepare(`INSERT INTO users (username, password_hash, nama, peran, seksi, aktif, must_change_password, jabatan_fungsional)
    VALUES ('pk_kedua342', ?, 'PK Kedua Samaran342', 'PK', 'UMUM', 1, 0, 'PK_MUDA')`)
    .run(pkA.password_hash);
  const pkB = db.prepare("SELECT id FROM users WHERE username='pk_kedua342'").get();
  let urut = 9500;
  const tanam = (nama, pkId, tglAkhir) => {
    urut++;
    const mulai = geserHari(-60);
    const info = db.prepare(`INSERT INTO klien
      (no_registrasi, no_register_lama, nama, kategori, jenis_program, pk_id, status, tgl_mulai, tgl_akhir)
      VALUES (?, ?, ?, 'Dewasa', 'PB', ?, 'Pembimbingan', ?, ?)`)
      .run(urut + '/DW/XII/2026', 'PB.' + urut, nama, String(pkId), mulai, tglAkhir);
    const kid = Number(info.lastInsertRowid);
    db.prepare(`INSERT INTO kedudukan_hukum
      (klien_id, tahap, jenis, program, tgl_mulai, tgl_akhir, pk_id, status)
      VALUES (?, 'PASCA_AJUDIKASI', 'Pembimbingan PB', 'PB', ?, ?, ?, 'Aktif')`)
      .run(String(kid), mulai, tglAkhir, String(pkId));
    return kid;
  };
  // Data tanpa "bin", pertanyaan memakai "bin" (dan sebaliknya).
  const kidBudi = tanam('Budi Samaran342 Pepen Samaran342', pkA.id, thnDepan + '-04-17');
  tanam('Sari Samaran342 binti Dedi Samaran342', pkA.id, thnDepan + '-06-18');
  tanam('Muhammad Samaran342', pkA.id, thnDepan + '-07-19');
  tanam('Budi Samaran342 Wijaya', pkA.id, thnDepan + '-08-09');
  tanam('Budi Samaran342 Pratama', pkA.id, thnDepan + '-09-10');
  tanam('MilikLain Samaran342 bin Bapak Samaran342', pkB.id, thnDepan + '-05-05');
  db.prepare(`INSERT INTO litmas (klien_id, status, deadline, pk_id)
    VALUES (?, 'Diproses', ?, ?)`)
    .run(String(kidBudi), geserHari(5), String(pkA.id));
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
  for (const q of [
    'kamu tau Budi Samaran342 bin Pepen Samaran342 gak ?',
    'cek klien Budi Samaran342 bin Pepen Samaran342 dong',
    'Budi Samaran342 bin Pepen Samaran342 itu siapa',
    // Urutan kata dibalik + tanpa bin tetap ketemu orang sama.
    'cek klien Pepen Samaran342 Budi Samaran342 dong',
  ]) {
    const x = await tanya(q);
    const j = x.body.jawaban || '';
    cek(`"${q}" dijawab data klien itu, bukan ayun/tanya menu`,
      x.body.lingkup === 'klien-spesifik' && !x.body.ambigu
      && j.includes('Budi Samaran342 Pepen Samaran342')
      && j.includes('Aktif Bimbingan')
      && j.includes('17 April ' + thnDepan)
      && j.includes('PK penanggung jawabnya')
      && j.includes('wajib lapor berikutnya')
      && j.includes('Litmas berjalan')
      && !j.includes('maksud yang mana')
      && j.startsWith('Baik, Bapak.') && j.includes('bisa kamu lihat')
      && !/\bsaya\b/i.test(j.replace('Tugas Saya', '')),
      JSON.stringify(x.body).slice(0, 400));
  }
  let x = await tanya('klien Sari Samaran342 Dedi Samaran342');
  cek('data ber-binti, pertanyaan tanpa binti tetap ketemu',
    x.body.lingkup === 'klien-spesifik'
    && (x.body.jawaban || '').includes('18 Juni ' + thnDepan),
    JSON.stringify(x.body).slice(0, 400));
  x = await tanya('cek klien Muh Samaran342 dong');
  cek('singkatan awalan kata dikenali',
    x.body.lingkup === 'klien-spesifik'
    && (x.body.jawaban || '').includes('Muhammad Samaran342')
    && (x.body.jawaban || '').includes('19 Juli ' + thnDepan),
    JSON.stringify(x.body).slice(0, 400));
  x = await tanya('cek klien Budi Samaran342 dong');
  cek('nama mirip ambigu diminta memilih nama-namanya',
    x.body.lingkup === 'klien-spesifik' && x.body.ambigu === true
    && (x.body.jawaban || '').includes('Budi Samaran342 Wijaya')
    && (x.body.jawaban || '').includes('Budi Samaran342 Pratama'),
    JSON.stringify(x.body).slice(0, 400));
  x = await tanya('kamu tau Tidakada Samaran342 bin Bapak Samaran342 gak ?');
  cek('tidak ditemukan jujur menyebut nama + saran ejaan',
    x.body.lingkup === 'klien-spesifik'
    && (x.body.jawaban || '').includes('"Tidakada Samaran342 bin Bapak Samaran342"')
    && (x.body.jawaban || '').includes('tidak aku temukan')
    && (x.body.jawaban || '').includes('ejaan'),
    JSON.stringify(x.body).slice(0, 400));
  x = await tanya('cek klien MilikLain Samaran342 bin Bapak Samaran342 dong');
  cek('klien PK lain tidak bocor walau nama lengkap disebut',
    x.body.lingkup === 'klien-spesifik'
    && (x.body.jawaban || '').includes('tidak aku temukan')
    && !(x.body.jawaban || '').includes('5 Mei'),
    JSON.stringify(x.body).slice(0, 400));
  x = await tanya('cek data saya dong');
  cek('tanpa nama/rentang/topik tetap tanya balik menu',
    x.body.lingkup === 'data-ambigu'
    && (x.body.jawaban || '').includes('maksud yang mana'),
    JSON.stringify(x.body).slice(0, 300));
} finally {
  await sv.berhenti();
}
console.log(`\nv3.42: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
