// Uji v3.77 — Mona jadwal wajib lapor klien bernama
// (screenshot Fayhsa 25 Des 2026 17:32 WIB). Sandbox,
// tanpa Playwright. Jalankan: node tools/test-v377.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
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
for (const p of ['public/app.js', 'lib/chatbot-mona-v319.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' });
    cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.77 satu sumber',
  app.includes("const APP_VERSION = 'v3.77';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.77 sesudah v3.76 + aturan hidup',
  arsip.indexOf('## Definisi v3.77') > arsip.indexOf('## Definisi v3.76')
  && agents.includes('Mona jadwal wajib lapor klien bernama (v3.77'));

console.log('== Pola nama + konteks ==');
const mona = createRequire(import.meta.url)(
  path.join(akar, 'lib/chatbot-mona-v319.js'));
cek('nama sesudah jadwal wajib lapor dikenali spesifik',
  mona.namaDicariMonaV340('Kapan jadwal wajib lapor awal purwadi?')
    === 'Awal Purwadi'
  && mona.klasifikasikanMonaV319(
    'Kapan jadwal wajib lapor awal purwadi?') === 'klien-spesifik');
cek('nama bin/binti + wajib lapor X kapan',
  mona.namaDicariMonaV340(
    'kapan wajib lapor budi contoh bin dedi contoh')
    === 'Budi Contoh bin Dedi Contoh'
  && mona.klasifikasikanMonaV319('wajib lapor budi contoh kapan')
    === 'klien-spesifik');
cek('daftar generik tetap wajlap, bukan nama',
  mona.namaDicariMonaV340('wajib lapor hari ini siapa saja') === null
  && mona.klasifikasikanMonaV319('wajib lapor hari ini siapa saja')
    === 'wajlap'
  && mona.klasifikasikanMonaV319('wajib lapor besok siapa') === 'wajlap'
  && mona.klasifikasikanMonaV319('wajib lapor minggu ini siapa saja')
    === 'wajlap-minggu'
  && mona.namaDicariMonaV340(
    'jadwal wajib lapor berikutnya tanggal berapa') === null);
const konteks = mona.konteksMonaV345(
  'Jadi jadwal wajib lapor berikutnya tanggal berapa?',
  [{ dari: 'saya', teks: 'Kapan jadwal wajib lapor budi contoh?' },
   { dari: 'mona',
     teks: 'Untuk klien Budi Contoh Bin Dedi Contoh (Dewasa), '
       + 'wajib lapor berikutnya Senin, 25 Januari 2027.' }]);
cek('lanjutan jadwal berikutnya memakai nama terakhir',
  konteks && konteks.lingkup === 'klien-spesifik'
  && konteks.namaKlien === 'Budi Contoh Bin Dedi Contoh',
  JSON.stringify(konteks));
const konteksUser = mona.konteksMonaV345(
  'Jadi jadwal wajib lapor berikutnya tanggal berapa?',
  [{ dari: 'saya', teks: 'Kapan jadwal wajib lapor budi contoh?' }]);
cek('lanjutan dari pertanyaan pengguna saja tetap nyambung',
  konteksUser && konteksUser.lingkup === 'klien-spesifik'
  && konteksUser.namaKlien === 'Budi Contoh',
  JSON.stringify(konteksUser));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v377-'));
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
  const port = 39377 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v377-rahasia-sandbox-saja' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_AI_EXE; delete env.MONALISA_AI_MODEL;
  delete env.MONALISA_AI_URL;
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
    try { const r = await fetch(base + '/login'); if (r.ok) break; }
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
async function panggil(base, jalur, { metode = 'GET', body, cookie } = {}) {
  const r = await fetch(base + jalur, { method: metode,
    headers: { 'Content-Type': 'application/json',
      ...(cookie ? { Cookie: cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined });
  return { status: r.status,
    cookie: (r.headers.getSetCookie ? r.headers.getSetCookie() : [])
      .map(c => c.split(';')[0]).join('; '),
    body: await r.json().catch(() => ({})) };
}

console.log('== Sandbox: endpoint Mona ==');
const dir = buatSandbox();
let sv = await jalankanServer(dir);
try {
  let x = await panggil(sv.base, '/api/login', { metode: 'POST',
    body: { username: 'pk_contoh', password: 'pk123' } });
  if (x.body.user && x.body.user.must_change_password) {
    await panggil(sv.base, '/api/change-password', { metode: 'POST',
      cookie: x.cookie, body: { lama: 'pk123', baru: 'pk123X1' } });
  }
  await sv.berhenti();
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const pk = db.prepare(
    "SELECT id FROM users WHERE username='pk_contoh'").get();
  db.prepare(`INSERT INTO klien (no_registrasi, nama, kategori,
      jenis_program, pk_id, tgl_mulai, tgl_akhir, status, is_contoh)
    VALUES ('PB.D/1/I/2026-1','Budi Contoh Bin Dedi Contoh','Dewasa',
      'PB',?,'2026-01-15','2028-01-15','Aktif',1)`).run(pk.id);
  db.close();
  sv = await jalankanServer(dir);
  x = await panggil(sv.base, '/api/login', { metode: 'POST',
    body: { username: 'pk_contoh', password: 'pk123X1' } });
  const cookie = x.cookie;
  cek('login web PK', !!cookie, x.status);
  x = await panggil(sv.base, '/api/chatbot-mona', { metode: 'POST',
    cookie, body: { pesan: 'Kapan jadwal wajib lapor budi contoh?' } });
  const jawaban1 = x.body.jawaban || '';
  const tanggal = (jawaban1.match(
    /wajib lapor berikutnya ([^.]+)/) || [])[1] || '';
  cek('jadwal klien bernama dijawab tanggal berikutnya klien itu',
    x.body.lingkup === 'klien-spesifik'
    && jawaban1.includes('Budi Contoh Bin Dedi Contoh')
    && !!tanggal && !/Hari ini \(|hari ini,|Besok \(/.test(jawaban1),
    JSON.stringify(x.body));
  x = await panggil(sv.base, '/api/chatbot-mona', { metode: 'POST',
    cookie, body: {
      pesan: 'Jadi jadwal wajib lapor berikutnya tanggal berapa?',
      riwayat: [
        { dari: 'saya', teks: 'Kapan jadwal wajib lapor budi contoh?' },
        { dari: 'mona', teks: jawaban1 }] } });
  cek('lanjutan tanggal berapa nyambung nama terakhir, tanggal sama',
    x.body.lingkup === 'klien-spesifik'
    && (x.body.jawaban || '').includes('Budi Contoh Bin Dedi Contoh')
    && (x.body.jawaban || '').includes(tanggal),
    JSON.stringify(x.body));
  x = await panggil(sv.base, '/api/chatbot-mona', { metode: 'POST',
    cookie, body: { pesan: 'wajib lapor hari ini siapa saja' } });
  cek('daftar generik hari ini tetap lingkup wajlap',
    x.body.lingkup === 'wajlap', JSON.stringify(x.body).slice(0, 300));
} finally {
  await sv.berhenti();
}
console.log(`\nHasil v3.77: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
