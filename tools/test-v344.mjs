// Uji v3.44 — Mona H-7 daftar + PK, ambigu tanpa nomor
// register, tabel daftar di balon (Fayhsa 24 Des 2026
// 03:17 WIB). Nama karangan, sandbox, tanpa Playwright.
// Jalankan: node tools/test-v344.mjs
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
const css = readFileSync('public/style.css', 'utf8');
const server = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js', 'lib/chatbot-mona-v319.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.44 satu sumber',
  app.includes("const APP_VERSION = 'v3.44';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.44 sesudah v3.43 + aturan hidup',
  arsip.indexOf('## Definisi v3.44') > arsip.indexOf('## Definisi v3.43')
  && agents.includes('Mona H-7 dijawab daftar + PK (v3.44'));

console.log('== Unit: H-7 dan rentang hari ==');
const requireCjs = createRequire(import.meta.url);
const mona = requireCjs(path.join(akar, 'lib', 'chatbot-mona-v319.js'));
const HARI = '2026-12-24';
for (const [q, selesai] of [
  ['wow yang h-7 siapa aja pknya ?', '2026-12-31'],
  ['yang h minus 7 siapa aja', '2026-12-31'],
  ['h-3 siapa pknya', '2026-12-27'],
  ['h-1 siapa yang berakhir', '2026-12-25'],
  ['h+7 berakhir siapa', '2026-12-31'],
  ['seminggu lagi siapa yang berakhir', '2026-12-31'],
  ['7 hari ke depan klien berakhir siapa', '2026-12-31'],
  ['bulan ini siapa berakhir', '2026-12-31'],
  ['bulan depan siapa berakhir', '2027-01-31'],
  ['tahun ini siapa berakhir', '2026-12-31'],
  ['tahun depan siapa berakhir', '2027-12-31'],
]) {
  const r = mona.rentangPengakhiranMonaV335(q, HARI);
  cek(`"${q}" -> pengakhiran s.d. ${selesai}`,
    mona.klasifikasikanMonaV319(q) === 'pengakhiran' && r.selesai === selesai,
    mona.klasifikasikanMonaV319(q) + ' / ' + JSON.stringify(r));
}
cek('wow/sanjungan pembuka tidak mengalihkan intent data',
  mona.klasifikasikanMonaV319('wow hebat, yang h-7 siapa aja pknya ?') === 'pengakhiran'
  && mona.namaDicariMonaV340('wow yang h-7 siapa aja pknya ?') === null);
cek('konteks tenggat Litmas H-3 tetap tenggat',
  mona.klasifikasikanMonaV319('tenggat litmas h-3') === 'tenggat');
cek('nama disebut tetap spesifik',
  mona.klasifikasikanMonaV319('cek klien Budi Samaran344 bin Dedi Samaran344 dong') === 'klien-spesifik');

console.log('== Tabel daftar balon Mona ==');
cek('tabel total disebut + kepala scope + aria gulir samping',
  app.includes('mona-tabel-total') && app.includes("'Total ' + total + ' data'")
  && app.includes("th.scope = 'col'")
  && app.includes('geser samping untuk melihat semua kolom'));
const blokCss = css.slice(css.indexOf('v3.44 — tabel daftar balon Mona'));
cek('CSS tabel tema Mona gulir samping HP kepala menempel',
  blokCss.includes('.mona-tabel-bungkus{overflow:auto')
  && blokCss.includes('.mona-tabel{min-width:340px}')
  && blokCss.includes('.mona-tabel th{position:sticky'));
cek('kolom tabel menyesuaikan intent + total server',
  server.includes("total: kandidat.length, kolom: ['Klien', 'Berakhir', 'PK', 'Pemberitahuan H-7']")
  && server.includes("kolom: ['Klien', 'Tanggal wajib lapor', 'Status']")
  && server.includes("kolom: ['Klien', 'Tenggat', 'Keterangan']"));
cek('ambigu tanpa nomor register mentah, pembeda wajar',
  server.includes('teksAmbiguMonaV344')
  && !server.includes("r.no_registrasi ? ' (' + r.no_registrasi + ')' : '')).join"));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v344-'));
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
  const port = 37850 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v344-sandbox' };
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

console.log('== Sandbox: H-7 daftar + PK + tabel, ambigu bersih ==');
const dir = buatSandbox();
let sv = await jalankanServer(dir);
await sv.berhenti();
{
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const pkA = db.prepare("SELECT * FROM users WHERE username='pk_contoh'").get();
  db.prepare("UPDATE users SET nama='PK Samaran344', jenis_kelamin='L' WHERE username='pk_contoh'").run();
  let urut = 9600;
  const tanam = (nama, tglAkhir) => {
    urut++;
    const mulai = geserHari(-60);
    const info = db.prepare(`INSERT INTO klien
      (no_registrasi, no_register_lama, nama, kategori, jenis_program, pk_id, status, tgl_mulai, tgl_akhir)
      VALUES (?, ?, ?, 'Dewasa', 'PB', ?, 'Pembimbingan', ?, ?)`)
      .run('REG-2026-' + urut + '344', 'PB.' + urut, nama, String(pkA.id), mulai, tglAkhir);
    const kid = Number(info.lastInsertRowid);
    db.prepare(`INSERT INTO kedudukan_hukum
      (klien_id, tahap, jenis, program, tgl_mulai, tgl_akhir, pk_id, status)
      VALUES (?, 'PASCA_AJUDIKASI', 'Pembimbingan PB', 'PB', ?, ?, ?, 'Aktif')`)
      .run(String(kid), mulai, tglAkhir, String(pkA.id));
    return kid;
  };
  tanam('H. Andi Samaran344 bin H. Bapak Samaran344', geserHari(5));
  tanam('Citra Samaran344', geserHari(2));
  tanam('Jauh Samaran344', geserHari(20));
  tanam('Budi Samaran344 Wijaya', geserHari(90));
  tanam('Budi Samaran344 Pratama', geserHari(95));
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
  let x = await tanya('wow yang h-7 siapa aja pknya ?');
  let j = x.body.jawaban || '';
  cek('H-7 dijawab daftar berakhir + PK, bukan ambigu nama ber-H',
    x.body.lingkup === 'pengakhiran' && !x.body.ambigu
    && j.includes('H. Andi Samaran344') && j.includes('Citra Samaran344')
    && !j.includes('Jauh Samaran344')
    && j.includes('PK-nya PK Samaran344')
    && !j.includes('nama mirip') && !j.includes('REG-2026'),
    JSON.stringify(x.body).slice(0, 500));
  cek('H-7 tabel balon: kolom nama/berakhir/PK + total',
    x.body.tabel && x.body.tabel.total === 2
    && JSON.stringify(x.body.tabel.kolom) === JSON.stringify(['Klien', 'Berakhir', 'PK', 'Pemberitahuan H-7'])
    && x.body.tabel.baris.length === 2
    && x.body.tabel.baris.every(b => b[2] === 'PK Samaran344'),
    JSON.stringify(x.body.tabel));
  x = await tanya('yang h minus 7 siapa aja');
  cek('h minus 7 sama dengan H-7',
    x.body.lingkup === 'pengakhiran' && (x.body.jawaban || '').includes('Citra Samaran344'),
    JSON.stringify(x.body).slice(0, 300));
  x = await tanya('cek klien Budi Samaran344 dong');
  j = x.body.jawaban || '';
  cek('ambigu nama + pembeda wajar, tanpa nomor register mentah',
    x.body.ambigu === true
    && j.includes('Budi Samaran344 Wijaya') && j.includes('Budi Samaran344 Pratama')
    && j.includes('Dewasa') && j.includes('PK PK Samaran344')
    && !j.includes('REG-2026') && !/\d{4}\/DW\//.test(j),
    j.slice(0, 400));
  x = await tanya('halo mona sayang');
  cek('jawaban tunggal/ngobrol tetap teks biasa tanpa tabel',
    x.body.lingkup === 'sapaan' && !x.body.tabel
    && (x.body.jawaban || '').startsWith('Halo juga'),
    JSON.stringify(x.body).slice(0, 300));
} finally {
  await sv.berhenti();
}
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
