// Uji v3.45 — ingatan Mona per pengguna di perangkat +
// konteks lanjutan (Fayhsa 24 Des 2026 03:19-03:20 WIB).
// Nama karangan, sandbox, tanpa Playwright.
// Jalankan: node tools/test-v345.mjs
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
const idx = readFileSync('public/index.html', 'utf8');
const server = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js', 'lib/chatbot-mona-v319.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.45 satu sumber',
  app.includes("const APP_VERSION = 'v3.45';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.45 sesudah v3.44 + aturan hidup',
  arsip.indexOf('## Definisi v3.45') > arsip.indexOf('## Definisi v3.44')
  && agents.includes('Ingatan Mona (v3.45'));

console.log('== Penyimpanan per pengguna + hapus obrolan ==');
cek('localStorage berkunci pengguna maks 30, tabel tidak disimpan',
  app.includes("const MONA_SIMPAN_AWALAN_V345 = 'monalisa-mona-riwayat-v345-';")
  && app.includes('MONA_SIMPAN_MAKS_V345 = 30')
  && app.includes('localStorage.setItem(kunci')
  && app.includes('teks: m.teks.slice(0, 600)')
  && !app.includes('tabel: m.tabel || null, penutup: m.penutup'));
cek('migrasi sessionStorage v3.21 pengguna itu + tombol hapus',
  app.includes("sessionStorage.getItem(kunciLama)")
  && app.includes('function monaHapusObrolanV345()')
  && app.includes('localStorage.removeItem(kunci)')
  && idx.includes('id="monaHapusObrolan"')
  && idx.includes('Hapus riwayat obrolan Mona'));
cek('konteks perlu saja 12 pesan dua sisi tanpa tabel',
  app.includes('(MONA_V319.pesan || []).slice(-12)')
  && server.includes('normalisasiRiwayatMonaV345(b.riwayat)')
  && server.includes('konteksMonaV345(pesan, riwayatMona)'));

console.log('== Unit konteks lanjutan ==');
const requireCjs = createRequire(import.meta.url);
const mona = requireCjs(path.join(akar, 'lib', 'chatbot-mona-v319.js'));
const riwayatH7 = [
  { dari: 'saya', teks: 'wow yang h-7 siapa aja pknya ?' },
  { dari: 'mona', teks: 'Ada 2 klien berakhir dalam 7 hari.' },
];
let k = mona.konteksMonaV345('pknya siapa?', riwayatH7);
cek('"pknya siapa?" = daftar sama + minta PK',
  k && k.lingkup === 'pengakhiran' && k.mintaPk === true
  && k.rentangPesan.includes('h-7'), JSON.stringify(k));
k = mona.konteksMonaV345('yang tahun depan?', riwayatH7);
cek('"yang tahun depan?" = intent sama rentang baru',
  k && k.lingkup === 'pengakhiran' && k.rentangPesan === 'yang tahun depan?',
  JSON.stringify(k));
k = mona.konteksMonaV345('terus yang anak?', riwayatH7);
cek('"terus yang anak?" = daftar sama saring Anak',
  k && k.lingkup === 'pengakhiran' && k.kategori === 'Anak'
  && k.rentangPesan.includes('h-7'), JSON.stringify(k));
k = mona.konteksMonaV345('bukan dewasa, yang anak maksudnya', riwayatH7);
cek('koreksi kategori dipahami', k && k.kategori === 'Anak', JSON.stringify(k));
const riwayatNama = [
  { dari: 'saya', teks: 'cek klien Budi Samaran345 bin Dedi Samaran345 dong' },
  { dari: 'mona', teks: 'Untuk klien Budi Samaran345 bin Dedi Samaran345 (Dewasa), statusnya Aktif.' },
];
k = mona.konteksMonaV345('dia kapan wajib lapornya?', riwayatNama);
cek('"dia kapan wajib lapornya?" = klien bernama terakhir',
  k && k.lingkup === 'klien-spesifik'
  && k.namaKlien === 'Budi Samaran345 bin Dedi Samaran345', JSON.stringify(k));
k = mona.konteksMonaV345('bukan tahun 2027 maksudnya tahun 2028',
  [{ dari: 'saya', teks: 'klien aku yang berakhir tahun besok?' }]);
cek('koreksi rentang tahun terakhir yang dimaksud',
  k && k.lingkup === 'pengakhiran'
  && mona.rentangPengakhiranMonaV335(k.rentangPesan, '2026-12-24').label
    === 'pada tahun 2028', JSON.stringify(k));
k = mona.konteksMonaV345('klien anak yang berakhir tahun depan siapa saja', []);
cek('pertanyaan utuh berkategori disaring kategorinya',
  k && k.lingkup === 'pengakhiran' && k.kategori === 'Anak', JSON.stringify(k));
cek('tanpa riwayat lanjutan pendek tidak mengarang konteks',
  mona.konteksMonaV345('terus yang anak?', []) === null
  && mona.konteksMonaV345('dia kapan wajib lapornya?', []) === null);
cek('sapaan berriwayat melanjutkan, tidak dari nol',
  mona.jawabanSapaanMonaV340('halo mona', true).includes('Kita lanjut ya')
  && !mona.jawabanSapaanMonaV340('halo mona', true).includes('wajib lapor hari ini, tenggat'));
cek('normalisasi riwayat maks 12 + potong teks',
  mona.normalisasiRiwayatMonaV345(
    Array.from({ length: 20 }, () => ({ dari: 'saya', teks: 'x'.repeat(900) })))
    .length === 12
  && mona.normalisasiRiwayatMonaV345([{ dari: 'saya', teks: 'x'.repeat(900) }])[0]
    .teks.length === 500);

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v345-'));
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
  const port = 38050 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v345-sandbox' };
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

console.log('== Sandbox: lanjutan nyambung, hak akses tetap ==');
const dir = buatSandbox();
let sv = await jalankanServer(dir);
await sv.berhenti();
{
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const pkA = db.prepare("SELECT * FROM users WHERE username='pk_contoh'").get();
  db.prepare("UPDATE users SET nama='PK Samaran345', jenis_kelamin='L' WHERE username='pk_contoh'").run();
  let urut = 9700;
  const tanam = (nama, kategori, tglAkhir) => {
    urut++;
    const mulai = geserHari(-60);
    const info = db.prepare(`INSERT INTO klien
      (no_registrasi, no_register_lama, nama, kategori, jenis_program, pk_id, status, tgl_mulai, tgl_akhir)
      VALUES (?, ?, ?, ?, 'PB', ?, 'Pembimbingan', ?, ?)`)
      .run('REG-2026-' + urut + '345', 'PB.' + urut, nama, kategori,
        String(pkA.id), mulai, tglAkhir);
    const kid = Number(info.lastInsertRowid);
    db.prepare(`INSERT INTO kedudukan_hukum
      (klien_id, tahap, jenis, program, tgl_mulai, tgl_akhir, pk_id, status)
      VALUES (?, 'PASCA_AJUDIKASI', 'Pembimbingan PB', 'PB', ?, ?, ?, 'Aktif')`)
      .run(String(kid), mulai, tglAkhir, String(pkA.id));
    return kid;
  };
  tanam('Dewasa Samaran345', 'Dewasa', geserHari(3));
  tanam('Anak Samaran345', 'Anak', geserHari(4));
  tanam('Depan Samaran345', 'Dewasa',
    (new Date().getFullYear() + 1) + '-06-15');
  tanam('Budi Samaran345 bin Dedi Samaran345', 'Dewasa', geserHari(90));
  db.close();
}
sv = await jalankanServer(dir);
try {
  const pk = await login(sv.base, 'pk_contoh', 'pk123');
  cek('login PK sandbox', pk.ok);
  const tanya = async (pesan, riwayat) => {
    const r = await fetch(sv.base + '/api/chatbot-mona', {
      method: 'POST',
      headers: { Cookie: pk.cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ pesan, riwayat: riwayat || [] }) });
    return { r, body: await r.json().catch(() => ({})) };
  };
  const riwayat = [];
  let x = await tanya('wow yang h-7 siapa aja pknya ?', riwayat);
  riwayat.push({ dari: 'saya', teks: 'wow yang h-7 siapa aja pknya ?' },
    { dari: 'mona', teks: x.body.pengantar || x.body.jawaban || '' });
  cek('H-7 awal daftar dewasa+anak ber-PK',
    x.body.lingkup === 'pengakhiran'
    && (x.body.jawaban || '').includes('Dewasa Samaran345')
    && (x.body.jawaban || '').includes('Anak Samaran345'),
    JSON.stringify(x.body).slice(0, 400));
  x = await tanya('terus yang anak?', riwayat);
  cek('"terus yang anak?" hanya anak, rentang H-7 dipertahankan',
    x.body.lingkup === 'pengakhiran'
    && (x.body.jawaban || '').includes('Anak Samaran345')
    && !(x.body.jawaban || '').includes('Dewasa Samaran345')
    && x.body.tabel && x.body.tabel.total === 1,
    JSON.stringify(x.body).slice(0, 400));
  x = await tanya('yang tahun depan?', riwayat);
  cek('"yang tahun depan?" intent sama rentang tahun depan',
    x.body.lingkup === 'pengakhiran'
    && (x.body.jawaban || '').includes('Depan Samaran345')
    && !(x.body.jawaban || '').includes('Anak Samaran345'),
    JSON.stringify(x.body).slice(0, 400));
  x = await tanya('pknya siapa?', riwayat);
  cek('"pknya siapa?" daftar sama kolom PK terisi',
    x.body.lingkup === 'pengakhiran' && x.body.tabel
    && x.body.tabel.kolom.includes('PK')
    && x.body.tabel.baris.every(b => b.includes('PK Samaran345')),
    JSON.stringify(x.body.tabel));
  const riwayatNama = [
    { dari: 'saya', teks: 'cek klien Budi Samaran345 bin Dedi Samaran345 dong' },
  ];
  x = await tanya('cek klien Budi Samaran345 bin Dedi Samaran345 dong', []);
  riwayatNama.push({ dari: 'mona', teks: x.body.jawaban || '' });
  x = await tanya('dia kapan wajib lapornya?', riwayatNama);
  cek('"dia kapan wajib lapornya?" klien terakhir, bukan menu',
    x.body.lingkup === 'klien-spesifik'
    && (x.body.jawaban || '').includes('Budi Samaran345')
    && (x.body.jawaban || '').includes('wajib lapor'),
    JSON.stringify(x.body).slice(0, 400));
  x = await tanya('halo mona', riwayat);
  cek('sapaan berriwayat melanjutkan obrolan',
    x.body.lingkup === 'sapaan'
    && (x.body.jawaban || '').includes('Kita lanjut ya'),
    JSON.stringify(x.body).slice(0, 300));
} finally {
  await sv.berhenti();
}
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
