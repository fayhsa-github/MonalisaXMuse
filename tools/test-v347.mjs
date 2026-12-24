// Uji v3.47 — Mona pertanyaan data tidak tertelan panduan
// (laporan Fayhsa 24 Des 2026 09:10 WIB: "klien aktif
// bimbingan yang berakhir tahun depan siapa aja?" dijawab
// panduan pembimbingan). Nama samaran, sandbox, tanpa
// Playwright. Jalankan: node tools/test-v347.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createServer } from 'node:http';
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
const libMona = readFileSync('lib/chatbot-mona-v319.js', 'utf8');
console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js', 'lib/chatbot-mona-v319.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.47 satu sumber',
  app.includes("const APP_VERSION = 'v3.47';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.47 sesudah v3.46 + aturan hidup',
  arsip.indexOf('## Definisi v3.47') > arsip.indexOf('## Definisi v3.46')
  && agents.includes('Mona pertanyaan data tidak tertelan panduan (v3.47'));
cek('pemicu apa panduan berbatas kata + penjaga penanda data',
  libMona.includes('penandaDataMonaV347')
  && !libMona.includes('/(apa|')
  && (libMona.match(/\\bapa\\b/g) || []).length >= 10);

console.log('== Unit klasifikasi: kasus Fayhsa + sapuan ==');
const requireCjs = createRequire(import.meta.url);
const mona = requireCjs(path.join(akar, 'lib', 'chatbot-mona-v319.js'));
const klas = (q) => mona.klasifikasikanMonaV319(q);
const sapuan = [
  ['klien aktif bimbingan yang berakhir tahun depan siapa aja?', 'pengakhiran'],
  ['klien aktif bimbingan yang berakhir tahun 2027 siapa aja', 'pengakhiran'],
  ['klien aktif bimbingan siapa aja', 'klien-berjalan'],
  ['pembimbingan yang berakhir bulan depan siapa saja', 'pengakhiran'],
  ['klien pembimbingan berakhir 2028 siapa', 'pengakhiran'],
  ['pengawasan yang berakhir tahun depan siapa aja', 'pengakhiran'],
  ['pendampingan berjalan siapa aja', 'data-ambigu'],
  ['asesmen klien siapa saja yang belum', 'data-ambigu'],
  ['pembimbingan itu apa', 'panduan-pembimbingan'],
  ['apa itu klien aktif bimbingan', 'panduan-pembimbingan'],
  ['jelaskan pembimbingan', 'panduan-pembimbingan'],
  ['beda pendampingan dan pembimbingan apa', 'panduan-pendampingan'],
];
for (const [q, harap] of sapuan) {
  cek(`klasifikasi "${q}" = ${harap}`, klas(q) === harap, klas(q));
}
cek('"siapa" tidak memicu panduan mana pun',
  ['pengawasan siapa saja', 'pendampingan siapa saja',
    'persuratan siapa saja', 'asesmen siapa saja',
    'penjamin siapa saja', 'reintegrasi siapa saja',
    'kuhp siapa saja', 'pembimbingan siapa saja']
    .every(q => !String(klas(q)).startsWith('panduan-')),
  ['pengawasan siapa saja', 'penjamin siapa saja'].map(klas).join(','));
cek('panduan murni lain tetap panduan',
  klas('pengawasan itu apa') === 'panduan-pengawasan'
  && klas('pendampingan bedanya apa') === 'panduan-pendampingan'
  && klas('asesmen kriminogenik apa itu') === 'panduan-asesmen'
  && klas('penjamin itu apa') === 'panduan-penjamin'
  && klas('ganti penjamin gimana') === 'panduan-penjamin'
  && klas('cuti bersyarat itu apa') === 'panduan-reintegrasi'
  && klas('cara asesmen RRI') === 'panduan-asesmen'
  && klas('pendampingan anak caranya') === 'panduan-pendampingan'
  && klas('wajib lapor besok siapa saja') === 'wajlap');
const rDepan = mona.rentangPengakhiranMonaV335(
  'klien aktif bimbingan yang berakhir tahun depan siapa aja?', '2026-12-24');
cek('rentang tahun depan = 2027 penuh',
  rDepan.jenis === 'tahun' && rDepan.mulai === '2027-01-01'
  && rDepan.selesai === '2027-12-31' && rDepan.label === 'pada tahun 2027',
  JSON.stringify(rDepan));
cek('rentang tahun ini + tahun lalu tetap benar',
  mona.rentangPengakhiranMonaV335('berakhir tahun ini', '2026-12-24').label
    === 'pada tahun 2026'
  && mona.rentangPengakhiranMonaV335('berakhir tahun lalu', '2026-12-24').label
    === 'pada tahun 2025');
const konteks = mona.konteksMonaV345('yang tahun 2028?', [
  { dari: 'saya', teks: 'klien aktif bimbingan yang berakhir tahun depan siapa aja?' },
  { dari: 'mona', teks: 'daftar pengakhiran 2027' }]);
cek('lanjutan "yang tahun 2028?" tetap pengakhiran rentang baru',
  konteks && konteks.lingkup === 'pengakhiran'
  && mona.rentangPengakhiranMonaV335(konteks.rentangPesan, '2026-12-24').label
    === 'pada tahun 2028', JSON.stringify(konteks));
const panduanSapaan = mona.terapkanSapaanMonaV335(
  mona.jawabanPanduanMonaV330('panduan-pembimbingan'),
  { nama: 'Ahmad Samaran347', jenis_kelamin: '' });
const panduanBapak = mona.terapkanSapaanMonaV335(
  mona.jawabanPanduanMonaV330('panduan-pembimbingan'),
  { nama: 'Ahmad Samaran347', jenis_kelamin: 'L' });
cek('sapaan panduan gender tercatat/nama + aku-kamu, tanpa "ya, kamu"',
  panduanSapaan.startsWith('Baik, Ahmad Samaran347.')
  && panduanBapak.startsWith('Baik, Bapak.')
  && !panduanSapaan.includes('Bapak/Ibu')
  && !panduanSapaan.includes('ya, kamu')
  && panduanSapaan.trimEnd().endsWith('dewasa ya.'));

// ---------- server AI lokal tiruan ----------
let permintaanLokal = [];
const stubLokal = createServer((req, res) => {
  let badan = '';
  req.on('data', d => { badan += d; });
  req.on('end', () => {
    if (req.url === '/health') { res.writeHead(200); res.end('ok'); return; }
    if (req.url === '/v1/chat/completions') {
      const j = JSON.parse(badan || '{}');
      permintaanLokal.push((j.messages || []).map(m => m.content).join('\n'));
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ choices: [{ message: { content:
        'Baik, Bapak/Ibu, terima kasih sudah bertanya. '
        + 'Fakta dari sistem sudah saya sampaikan, silakan periksa rinciannya ya.' } }] }));
      return;
    }
    res.writeHead(404); res.end();
  });
});
await new Promise(r => stubLokal.listen(0, '127.0.0.1', r));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v347-'));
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
  const port = 38350 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v347-rahasia-samaran',
    MONALISA_AI_URL: 'http://127.0.0.1:' + stubLokal.address().port };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_AI_EXE; delete env.MONALISA_AI_MODEL;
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
const tahunDepan = new Date().getFullYear() + 1;

console.log('== Sandbox: pertanyaan persis Fayhsa dua PK ==');
const dir = buatSandbox();
let sv = await jalankanServer(dir);
await sv.berhenti();
{
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const pkA = db.prepare("SELECT * FROM users WHERE username='pk_contoh'").get();
  db.prepare(`INSERT INTO users (username, password_hash, nama, peran, seksi, aktif, must_change_password, jabatan_fungsional)
    VALUES ('pk_kedua347', ?, 'PK Kedua Samaran347', 'PK', 'UMUM', 1, 0, 'PK_MUDA')`)
    .run(pkA.password_hash);
  const pkB = db.prepare("SELECT id FROM users WHERE username='pk_kedua347'").get();
  const tanam = (nama, noreg, pkId, tglAkhir) => {
    const mulai = geserHari(-60);
    const info = db.prepare(`INSERT INTO klien
      (no_registrasi, no_register_lama, nama, kategori, jenis_program, pk_id, status, tgl_mulai, tgl_akhir)
      VALUES (?, ?, ?, 'Dewasa', 'PB', ?, 'Pembimbingan', ?, ?)`)
      .run(noreg, 'PB.' + noreg.slice(0, 4), nama, String(pkId), mulai, tglAkhir);
    const kid = Number(info.lastInsertRowid);
    db.prepare(`INSERT INTO kedudukan_hukum
      (klien_id, tahap, jenis, program, tgl_mulai, tgl_akhir, pk_id, status)
      VALUES (?, 'PASCA_AJUDIKASI', 'Pembimbingan PB', 'PB', ?, ?, ?, 'Aktif')`)
      .run(String(kid), mulai, tglAkhir, String(pkId));
    return kid;
  };
  tanam('Andi Samaran347', '9301/DW/XII/2026', pkA.id, tahunDepan + '-06-15');
  tanam('Citra Samaran347', '9302/DW/XII/2026', pkA.id, (tahunDepan + 1) + '-03-10');
  tanam('Budi Samaran347', '9303/DW/XII/2026', pkB.id, tahunDepan + '-07-20');
  db.close();
}
sv = await jalankanServer(dir);
try {
  const pk = await login(sv.base, 'pk_contoh', 'pk123');
  const pkB = await login(sv.base, 'pk_kedua347', 'pk123');
  cek('login PK A + PK B sandbox', pk.ok && pkB.ok);
  const H = (u) => ({ Cookie: u.cookie, 'Content-Type': 'application/json' });
  const tanya = async (u, body) => {
    const r = await fetch(sv.base + '/api/chatbot-mona', {
      method: 'POST', headers: u ? H(u) : { 'Content-Type': 'application/json' },
      body: JSON.stringify(body) });
    return { r, body: await r.json().catch(() => ({})) };
  };
  const tabelTeks = (b) => JSON.stringify(b.tabel || {});

  permintaanLokal = [];
  let x = await tanya(pk, {
    pesan: 'klien aktif bimbingan yang berakhir tahun depan siapa aja?' });
  cek('pertanyaan persis Fayhsa = daftar pengakhiran tahun depan caseload sendiri',
    x.r.ok && x.body.lingkup === 'pengakhiran'
    && tabelTeks(x.body).includes('Andi Samaran347')
    && tabelTeks(x.body).includes(tahunDepan.toString())
    && !tabelTeks(x.body).includes('Citra Samaran347')
    && !tabelTeks(x.body).includes('Budi Samaran347')
    && !(x.body.jawaban || '').includes('Pembimbingan adalah'),
    JSON.stringify(x.body).slice(0, 450));
  cek('fakta ke model (bila model dipanggil) tanpa caseload PK lain',
    !permintaanLokal.join('\n').includes('Budi Samaran347')
    && (permintaanLokal.length === 0
      || permintaanLokal.join('\n').includes('Andi Samaran347')));

  x = await tanya(pkB, {
    pesan: 'klien aktif bimbingan yang berakhir tahun depan siapa aja?' });
  cek('PK B daftar tahun depan caseload sendiri saja (dua arah)',
    x.body.lingkup === 'pengakhiran'
    && tabelTeks(x.body).includes('Budi Samaran347')
    && !tabelTeks(x.body).includes('Andi Samaran347'),
    JSON.stringify(x.body).slice(0, 400));

  x = await tanya(pk, { pesan: 'yang tahun ' + (tahunDepan + 1) + '?', riwayat: [
    { dari: 'saya', teks: 'klien aktif bimbingan yang berakhir tahun depan siapa aja?' },
    { dari: 'mona', teks: 'daftar pengakhiran tahun depan' }] });
  cek('lanjutan konteks tahun berikutnya = daftar rentang baru',
    x.body.lingkup === 'pengakhiran'
    && tabelTeks(x.body).includes('Citra Samaran347')
    && !tabelTeks(x.body).includes('Andi Samaran347'),
    JSON.stringify(x.body).slice(0, 400));

  permintaanLokal = [];
  x = await tanya(pk, { pesan: 'pembimbingan itu apa' });
  cek('panduan murni tetap panduan server langsung tanpa model',
    x.r.ok && x.body.lingkup === 'panduan-pembimbingan'
    && (x.body.jawaban || '').includes('Pembimbingan adalah')
    && permintaanLokal.length === 0,
    JSON.stringify(x.body).slice(0, 350));
} finally {
  await sv.berhenti();
  stubLokal.close();
}
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
