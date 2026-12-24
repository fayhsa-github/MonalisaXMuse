// Uji v3.51 — menu Login Petugas landing + Mona
// identitas/nama pendek/nama hampir mirip + pengalihan
// nyambung konteks (Fayhsa 24 Des 2026 10:51-10:57 WIB).
// Nama klien samaran, sandbox, tanpa Playwright.
// Jalankan: node tools/test-v351.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 500)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const srv = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const landingHtml = readFileSync('public/landing.html', 'utf8');
const libMona = readFileSync('lib/chatbot-mona-v319.js', 'utf8');
console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js', 'lib/chatbot-mona-v319.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.51 satu sumber',
  app.includes("const APP_VERSION = 'v3.51';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.51 sesudah v3.50 + aturan hidup',
  arsip.indexOf('## Definisi v3.51') > arsip.indexOf('## Definisi v3.50')
  && agents.includes('Menu Login Petugas landing + Mona identitas/nama'));

console.log('== Landing: Login Petugas hanya di ujung menu ==');
const navAwal = landingHtml.indexOf('<nav class="menu-publik"');
const navAkhir = landingHtml.indexOf('</nav>');
const navHtml = landingHtml.slice(navAwal, navAkhir);
const badanHtml = landingHtml.slice(navAkhir);
cek('tepat satu tautan login, di dalam menu, sesudah Hubungi Kami',
  (landingHtml.match(/href="\/login"/g) || []).length === 1
  && navHtml.includes('<a class="menu-login" href="/login">Login Petugas</a>')
  && navHtml.indexOf('Login Petugas') > navHtml.indexOf('Hubungi Kami')
  && !badanHtml.includes('/login')
  && !badanHtml.includes('Login Petugas'));
cek('landing bersih Monalisa/Siap Kerja, khusus pelayanan publik',
  !/monalisa/i.test(landingHtml)
  && !/siap\s*kerja/i.test(landingHtml)
  && landingHtml.includes('ELBAR')
  && landingHtml.includes('data-menu="hubungi"'));
cek('menu HP memuat Login Petugas di daftar menu yang sama',
  landingHtml.includes('id="daftarMenu"')
  && landingHtml.includes('.menu-daftar a.menu-login{margin:6px 0 0'));

console.log('== Mona: klasifikasi identitas/nama pendek ==');
const requireCjs = createRequire(import.meta.url);
const mona = requireCjs(path.join(akar, 'lib', 'chatbot-mona-v319.js'));
const frasaSpesifik = [
  'coba kasi tau aku identitas yasin hambali',
  'identitas yasin hambali', 'profil yasin hambali',
  'data klien yasin hambali', 'info yasin hambali',
  'klien yasin hambali', 'rafa putra', 'rafa putera',
  'coba cek klien rafa putra aditya',
];
cek('identitas/profil/data/info + nama pendek = klien-spesifik',
  frasaSpesifik.every(f => mona.klasifikasikanMonaV319(f) === 'klien-spesifik')
  && mona.namaDicariMonaV340('coba kasi tau aku identitas yasin hambali') === 'Yasin Hambali'
  && mona.namaDicariMonaV340('rafa putera') === 'Rafa Putera',
  frasaSpesifik.map(f => f + '=' + mona.klasifikasikanMonaV319(f)).join('; '));
cek('sapaan/panduan/layanan/sanjungan tidak ditelan nama pendek',
  mona.klasifikasikanMonaV319('selamat pagi') === 'sapaan'
  && mona.klasifikasikanMonaV319('terima kasih') === 'sanjungan'
  && mona.klasifikasikanMonaV319('keren banget') === 'sanjungan'
  && mona.klasifikasikanMonaV319('wajib lapor') === 'wajlap'
  && mona.klasifikasikanMonaV319('cara registrasi') === 'panduan-registrasi'
  && mona.klasifikasikanMonaV319('profil saya') === 'panduan-akun'
  && mona.klasifikasikanMonaV319('pembimbingan itu apa') === 'panduan-pembimbingan'
  && mona.klasifikasikanMonaV319('klien aktif bimbingan yang berakhir tahun depan siapa aja') === 'pengakhiran');
cek('konteks lanjutan sesudah nama pendek/identitas nyambung',
  (() => {
    const r1 = [{ dari: 'saya', teks: 'rafa putra' },
      { dari: 'mona', teks: 'jawaban' }];
    const r2 = [{ dari: 'saya', teks: 'identitas yasin hambali' },
      { dari: 'mona', teks: 'Untuk klien Yasin Hambali Bin Hamdan (Dewasa)' }];
    const a = mona.konteksMonaV345('pknya siapa?', r1);
    const b = mona.konteksMonaV345('penjaminnya siapa?', r2);
    const c = mona.konteksMonaV345('terus gimana?', r2);
    return a && a.lingkup === 'klien-spesifik' && a.namaKlien === 'Rafa Putra'
      && b && b.lingkup === 'penjamin-klien'
      && c && c.lingkup === 'klien-spesifik'
      && c.namaKlien === 'Yasin Hambali Bin Hamdan';
  })());

console.log('== Mona: pengalihan nyambung konteks, tanpa template kaku ==');
cek('string template lama hilang dari semua jalur kode',
  !libMona.includes('paling jago')
  && !libMona.includes('ikuti dulu obrolannya')
  && !srv.includes('paling jago')
  && !app.includes('paling jago'));
{
  const riwayat = [{ dari: 'saya', teks: 'identitas yasin hambali' },
    { dari: 'mona', teks: 'Untuk klien Yasin Hambali Bin Hamdan (Dewasa)' }];
  const j = mona.jawabanLuarMonaV340('cuaca hari ini gimana', riwayat);
  const j2 = mona.jawabanLuarMonaV340('ngobrol santai dulu', []);
  const j3 = mona.jawabanLuarMonaV340('capek banget hari ini',
    [{ dari: 'saya', teks: 'klien yang berakhir tahun depan siapa aja' },
     { dari: 'mona', teks: 'daftar' }]);
  cek('pengalihan menyebut konteks sebelumnya, aku-kamu natural',
    j.includes('tadi kita lagi bahas Yasin Hambali Bin Hamdan')
    && j.includes('aku nggak bisa')
    && !j.includes('Bapak/Ibu')
    && j2.includes('aku temenin ngobrol')
    && j3.includes('tadi kita lagi bahas klien yang masa bimbingannya berakhir'),
    j + ' || ' + j3);
}

// ---------- sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v351-'));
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
  const port = 38950 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v351-rahasia-sandbox' };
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
    try { const r = await fetch(base + '/login'); if (r.ok) break; } catch (e) {}
    await tidur(500);
  }
  await tidur(300);
  return { base, port, async berhenti() {
    anak.kill('SIGTERM');
    const b = Date.now() + 10000;
    while (anak.exitCode === null && Date.now() < b) await tidur(200);
    if (anak.exitCode === null) anak.kill('SIGKILL');
  } };
}
function ambilHost(port, jalur, host) {
  return new Promise((resolve, reject) => {
    const req = request({
      host: '127.0.0.1', port, path: jalur, method: 'GET',
      headers: { Host: host },
    }, (res) => {
      let badan = '';
      res.on('data', d => { badan += d; });
      res.on('end', () => resolve({ status: res.statusCode, badan }));
    });
    req.on('error', reject);
    req.end();
  });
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

console.log('== Sandbox: landing menu login + Mona nama mirip dua PK ==');
const dir = buatSandbox();
let sv = await jalankanServer(dir);
try {
  let h = await ambilHost(sv.port, '/', 'elbar.my.id');
  cek('root elbar.my.id landing ber-menu Login Petugas sekali saja',
    h.status === 200
    && (h.badan.match(/href="\/login"/g) || []).length === 1
    && h.badan.includes('>Login Petugas</a>')
    && !/monalisa/i.test(h.badan) && !/siap\s*kerja/i.test(h.badan));
  h = await ambilHost(sv.port, '/login', 'elbar.my.id');
  cek('menu Login Petugas masuk halaman login petugas',
    h.status === 200 && h.badan.includes('Username / NIP')
    && !h.badan.includes('data-menu="hubungi"'));
} finally {
  await sv.berhenti();
}
{
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const pkA = db.prepare("SELECT * FROM users WHERE username='pk_contoh'").get();
  db.prepare(`INSERT INTO users (username, password_hash, nama, peran, seksi, aktif, must_change_password, jabatan_fungsional, jenis_kelamin)
    VALUES ('pk_kedua351', ?, 'PK Kedua Samaran351', 'PK', 'UMUM', 1, 0, 'PK_MUDA', 'P')`)
    .run(pkA.password_hash);
  const pkB = db.prepare("SELECT id FROM users WHERE username='pk_kedua351'").get();
  const tanam = (nama, noreg, pkId, kategori = 'Dewasa') => {
    const mulai = geserHari(-200);
    const akhir = geserHari(300);
    const info = db.prepare(`INSERT INTO klien
      (no_registrasi, no_register_lama, nama, kategori, jenis_program, pk_id,
       status, tgl_mulai, tgl_akhir)
      VALUES (?, ?, ?, ?, 'PB', ?, 'Pembimbingan', ?, ?)`)
      .run(noreg, 'PB.' + noreg.slice(0, 4), nama, kategori,
        String(pkId), mulai, akhir);
    const kid = Number(info.lastInsertRowid);
    db.prepare(`INSERT INTO kedudukan_hukum
      (klien_id, tahap, jenis, program, tgl_mulai, tgl_akhir, pk_id, status)
      VALUES (?, 'PASCA_AJUDIKASI', 'Pembimbingan PB', 'PB', ?, ?, ?, 'Aktif')`)
      .run(String(kid), mulai, akhir, String(pkId));
    return kid;
  };
  // PK A: klien persis screenshot (samaran) + pasangan ambigu mirip.
  tanam('Yasin Hambali Bin Hamdan Samaran351', '9501/DW/XII/2026', pkA.id);
  tanam('Rafa Putra Aditya Bin Muhammad Ilham Samaran351',
    '9502/AN/XII/2026', pkA.id, 'Anak');
  tanam('Budi Santoso Samaran351', '9503/DW/XII/2026', pkA.id);
  tanam('Budi Santosa Samaran351', '9504/DW/XII/2026', pkA.id);
  // PK B: nama hampir sama persis ejaan penanya (tidak boleh
  // menarik jawaban PK A, dan sebaliknya).
  tanam('Rafa Putera Beta Samaran351', '9505/DW/XII/2026', pkB.id);
  tanam('Yasin Hambali Beta Samaran351', '9506/DW/XII/2026', pkB.id);
  db.close();
}
sv = await jalankanServer(dir);
try {
  const pk = await login(sv.base, 'pk_contoh', 'pk123');
  const pkB = await login(sv.base, 'pk_kedua351', 'pk123');
  cek('login PK A + PK B sandbox', pk.ok && pkB.ok);
  const tanya = async (u, pesan, riwayat) => {
    const r = await fetch(sv.base + '/api/chatbot-mona', {
      method: 'POST',
      headers: { Cookie: u.cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ pesan, ...(riwayat ? { riwayat } : {}) }) });
    return { r, body: await r.json().catch(() => ({})) };
  };

  let x = await tanya(pk, 'coba kasi tau aku identitas yasin hambali');
  cek('identitas + nama dijawab klien caseload sendiri, tanpa bocor PK lain',
    x.r.ok && x.body.lingkup === 'klien-spesifik'
    && (x.body.jawaban || '').includes('Yasin Hambali Bin Hamdan Samaran351')
    && !(x.body.jawaban || '').includes('Beta Samaran351'),
    JSON.stringify(x.body).slice(0, 500));

  x = await tanya(pk, 'rafa putra');
  cek('nama pendek polos dijawab kliennya',
    x.body.lingkup === 'klien-spesifik'
    && (x.body.jawaban || '').includes('Rafa Putra Aditya')
    && !(x.body.jawaban || '').includes('Beta Samaran351'),
    JSON.stringify(x.body).slice(0, 500));

  x = await tanya(pk, 'rafa putera');
  cek('ejaan hampir mirip putera menemukan Putra di caseload + catatan jujur',
    x.body.lingkup === 'klien-spesifik' && !x.body.ambigu
    && (x.body.jawaban || '').includes('Rafa Putra Aditya')
    && (x.body.jawaban || '').includes('nama mirip yang aku temukan di caseload kamu')
    && !(x.body.jawaban || '').includes('Beta Samaran351'),
    JSON.stringify(x.body).slice(0, 600));

  x = await tanya(pkB, 'rafa putra');
  cek('PK B ejaan mirip menemukan caseload sendiri saja (dua arah)',
    x.body.lingkup === 'klien-spesifik'
    && (x.body.jawaban || '').includes('Rafa Putera Beta Samaran351')
    && (x.body.jawaban || '').includes('nama mirip')
    && !(x.body.jawaban || '').includes('Aditya'),
    JSON.stringify(x.body).slice(0, 600));

  x = await tanya(pkB, 'identitas yasin hambali');
  cek('PK B identitas nama mirip caseload sendiri, klien PK A tidak bocor',
    x.body.lingkup === 'klien-spesifik'
    && (x.body.jawaban || '').includes('Yasin Hambali Beta Samaran351')
    && !(x.body.jawaban || '').includes('Bin Hamdan'),
    JSON.stringify(x.body).slice(0, 500));

  for (const [pesan, label] of [
    ['klien rafa', 'nama depan saja'],
    ['rafa aditya', 'nama tengah hilang'],
    ['aditya rafa', 'urutan kata bebas'],
    ['yasin hambalii', 'satu huruf beda'],
  ]) {
    x = await tanya(pk, pesan);
    cek('kemiripan: ' + label + ' (' + pesan + ')',
      x.body.lingkup === 'klien-spesifik' && !x.body.ambigu
      && /Rafa Putra Aditya|Yasin Hambali Bin Hamdan/.test(x.body.jawaban || ''),
      JSON.stringify(x.body).slice(0, 400));
  }

  x = await tanya(pk, 'budi santosi samaran351');
  cek('beberapa nama mirip = pilihan + nomor registrasi',
    x.body.ambigu === true
    && (x.body.jawaban || '').includes('Budi Santoso Samaran351')
    && (x.body.jawaban || '').includes('Budi Santosa Samaran351')
    && (x.body.jawaban || '').includes('No. registrasi 9503/DW/XII/2026')
    && (x.body.jawaban || '').includes('No. registrasi 9504/DW/XII/2026'),
    JSON.stringify(x.body).slice(0, 600));

  x = await tanya(pk, 'zulkifli anwar');
  cek('tidak ketemu dijawab jujur + saran ejaan, bukan karangan',
    x.body.lingkup === 'klien-spesifik'
    && (x.body.jawaban || '').includes('tidak aku temukan')
    && (x.body.jawaban || '').includes('periksa lagi ejaan'),
    JSON.stringify(x.body).slice(0, 500));

  x = await tanya(pk, 'cuaca hari ini gimana', [
    { dari: 'saya', teks: 'identitas yasin hambali' },
    { dari: 'mona', teks: 'Untuk klien Yasin Hambali Bin Hamdan Samaran351 (Dewasa)' },
  ]);
  cek('pengalihan sandbox nyambung konteks, tanpa template lama/nama penanya berulang',
    x.body.lingkup === 'luar-monalisa'
    && (x.body.jawaban || '').includes('tadi kita lagi bahas Yasin Hambali')
    && !(x.body.jawaban || '').includes('paling jago')
    && !(x.body.jawaban || '').includes('ikuti dulu obrolannya'),
    JSON.stringify(x.body).slice(0, 500));

  x = await tanya(pk, 'terus gimana?', [
    { dari: 'saya', teks: 'identitas yasin hambali' },
    { dari: 'mona', teks: 'Untuk klien Yasin Hambali Bin Hamdan Samaran351 (Dewasa)' },
  ]);
  cek('lanjutan ambigu ditafsirkan ke klien yang baru dibahas',
    x.body.lingkup === 'klien-spesifik'
    && (x.body.jawaban || '').includes('Yasin Hambali Bin Hamdan Samaran351'),
    JSON.stringify(x.body).slice(0, 500));
} finally {
  await sv.berhenti();
}
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
