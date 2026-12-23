// Uji v3.38 — Mona paham rentang pengakhiran + sanjungan
// (Fayhsa 24 Des 2026 02:08-02:09 WIB). Sandbox database
// samaran, model tidak terpasang, tanpa Playwright.
// Jalankan: node tools/test-v335.mjs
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
cek('APP_VERSION v3.38 satu sumber',
  app.includes("const APP_VERSION = 'v3.45';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.35 sesudah v3.34 + aturan hidup',
  arsip.indexOf('## Definisi v3.35') > arsip.indexOf('## Definisi v3.34')
  && agents.includes('Mona paham rentang pengakhiran + sanjungan (v3.35'));
cek('frontend kirim riwayat sesi panel', app.includes('riwayat: riwayatMona'));

console.log('== Unit rentang + konteks + sanjungan ==');
const requireCjs = createRequire(import.meta.url);
const mona = requireCjs(path.join(akar, 'lib', 'chatbot-mona-v319.js'));
const H = '2026-12-24';
const rentangKasus = [
  ['kamu bisa cek juga gak klien aku yang berakhir tahun besok ?', '2027-01-01', '2027-12-31', 'pada tahun 2027'],
  ['klien yang berakhir tahun depan', '2027-01-01', '2027-12-31', 'pada tahun 2027'],
  ['berakhir tahun 2027 siapa saja', '2027-01-01', '2027-12-31', 'pada tahun 2027'],
  ['bukan tahun 2027 maksudnya', '2027-01-01', '2027-12-31', 'pada tahun 2027'],
  ['klien berakhir tahun ini', H, '2026-12-31', 'pada tahun 2026'],
  ['berakhir Januari 2027', '2027-01-01', '2027-01-31', 'pada Januari 2027'],
  ['berakhir bulan januari', '2027-01-01', '2027-01-31', 'pada Januari 2027'],
  ['pengakhiran 30 hari ke depan', H, '2027-01-23', 'dalam 30 hari ke depan'],
  ['klien berakhir 90 hari lagi', H, '2027-03-24', 'dalam 90 hari ke depan'],
  ['pengakhiran terdekat siapa', H, '2027-01-23', 'dalam 30 hari ke depan'],
];
for (const [q, mulai, selesai, label] of rentangKasus) {
  const r = mona.rentangPengakhiranMonaV335(q, H);
  cek(`rentang "${q}"`, r.mulai === mulai && r.selesai === selesai && r.label === label,
    JSON.stringify(r));
}
cek('pertanyaan persis Fayhsa = pengakhiran',
  mona.klasifikasikanMonaV319('kamu bisa cek juga gak klien aku yang berakhir tahun besok ?') === 'pengakhiran');
cek('koreksi persis + riwayat = pengakhiran',
  mona.lingkupDenganKonteksMonaV335('bukan tahun 2027 maksudnya',
    ['kamu bisa cek juga gak klien aku yang berakhir tahun besok ?']) === 'pengakhiran');
cek('tahun 2027 + klien tanpa riwayat = pengakhiran',
  mona.klasifikasikanMonaV319('klien tahun 2027 siapa saja') === 'pengakhiran');
cek('koreksi tanpa riwayat pengakhiran diayun luar Monalisa',
  mona.lingkupDenganKonteksMonaV335('bukan tahun 2027 maksudnya', ['halo mona']) === 'luar-monalisa');
for (const q of ['kamu pinter deh', 'makasih mona', 'bagus banget', 'hebat', 'cantik', 'keren', 'terima kasih banyak']) {
  const j = mona.jawabanSanjunganMonaV335(q);
  cek(`sanjungan "${q}"`, mona.klasifikasikanMonaV319(q) === 'sanjungan'
    && /terima kasih/i.test(j) && j.length > 60, j);
}
for (const q of ['aku cinta kamu mona', 'jadi pacarku ya', 'menikah denganku mau?',
  'kamu manusia atau robot?', 'kamu punya perasaan gak?', 'minta nomor hp kamu dong',
  'alamat rumahmu di mana?', 'ketemuan yuk mona']) {
  const j = mona.jawabanBatasanMonaV335(q);
  cek(`batasan "${q}" diarahkan sopan`, mona.klasifikasikanMonaV319(q) === 'batasan'
    && /asisten/i.test(j) && /Monalisa/.test(j), j);
}
for (const [q, harap] of [
  ['klien berjalan saya siapa saja', 'klien-berjalan'],
  ['klien aktif saya berapa', 'beban'],
  ['klien yang sudah berakhir tahun lalu siapa', 'klien-berakhir'],
  ['wajib lapor minggu ini siapa', 'wajlap-minggu'],
  ['tenggat Litmas saya kapan', 'tenggat'],
  ['klien anak dan dewasa berapa', 'anak-dewasa'],
  ['siapa PK klien Awal Samaran335', 'klien-spesifik'],
  ['status layanan klien Awal Samaran335', 'klien-spesifik'],
  ['jadwal Sidang TPP saya kapan', 'sidang-saya'],
  ['tugas saya apa saja', 'tugas-saya'],
  ['data saya cek dong', 'data-ambigu'],
  ['jadwal saya gimana', 'data-ambigu'],
]) {
  cek(`data beragam "${q}" -> ${harap} (tidak luar cakupan)`,
    mona.klasifikasikanMonaV319(q) === harap, mona.klasifikasikanMonaV319(q));
}
cek('jawaban ambigu tanya balik spesifik nama/rentang',
  /nama kliennya atau rentangnya/.test(mona.jawabanDataAmbiguMonaV335()));
for (const [q, harap] of [
  ['apa itu PB dan CB', 'panduan-reintegrasi'],
  ['jelaskan reintegrasi', 'panduan-reintegrasi'],
  ['pengawasan itu apa', 'panduan-pengawasan'],
  ['pendampingan bedanya apa', 'panduan-pendampingan'],
  ['pembimbingan itu apa', 'panduan-pembimbingan'],
  ['persuratan formatnya bagaimana', 'panduan-persuratan'],
  ['KUHP baru berlaku kapan', 'panduan-kuhp'],
  ['asesmen kriminogenik apa itu', 'panduan-asesmen'],
  ['wajib lapor itu apa', 'panduan-wajlap'],
]) {
  const j = mona.jawabanPanduanMonaV330(harap) || '';
  cek(`wawasan "${q}" -> ${harap}`, mona.klasifikasikanMonaV319(q) === harap
    && j.length > 150, mona.klasifikasikanMonaV319(q));
}
cek('sapaan laki-laki Bapak, perempuan Ibu, tidak tercatat nama saja',
  mona.sapaanMonaV335({ jenis_kelamin: 'L', nama: 'Budi' }) === 'Bapak'
  && mona.sapaanMonaV335({ jenis_kelamin: 'P', nama: 'Fayhsa' }) === 'Ibu'
  && mona.sapaanMonaV335({ nama: 'Fayhsa' }) === 'Fayhsa'
  && mona.terapkanSapaanMonaV335('Baik, Bapak/Ibu.', { jenis_kelamin: 'P', nama: 'Fayhsa' }) === 'Baik, Ibu.'
  && !mona.terapkanSapaanMonaV335('Baik, Bapak/Ibu.', { nama: 'Fayhsa' }).includes('Bapak/Ibu'));
cek('variasi sanjungan lebih dari satu',
  new Set(['hebat', 'cantik', 'keren', 'pinter', 'mantap', 'luar biasa']
    .map(q => mona.jawabanSanjunganMonaV335(q))).size > 1);

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v335-'));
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
  const port = 37350 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v335-sandbox' };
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

console.log('== Sandbox: data rentang sesuai hak akses ==');
const dir = buatSandbox();
let sv = await jalankanServer(dir);
await sv.berhenti();
{
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const pkA = db.prepare("SELECT * FROM users WHERE username='pk_contoh'").get();
  db.prepare(`INSERT INTO users (username, password_hash, nama, peran, seksi, aktif, must_change_password, jabatan_fungsional)
    VALUES ('pk_kedua335', ?, 'PK Kedua Samaran335', 'PK', 'UMUM', 1, 0, 'PK_MUDA')`)
    .run(pkA.password_hash);
  const pkB = db.prepare("SELECT id FROM users WHERE username='pk_kedua335'").get();
  db.prepare("UPDATE users SET jenis_kelamin='P' WHERE username='pk_contoh'").run();
  db.prepare(`INSERT INTO users (username, password_hash, nama, peran, seksi, aktif, must_change_password, jabatan_fungsional, jenis_kelamin)
    VALUES ('pk_laki335', ?, 'PK Laki Samaran335', 'PK', 'UMUM', 1, 0, 'PK_MUDA', 'L')`)
    .run(pkA.password_hash);
  let urut = 9300;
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
  const kidAwal = tanam('Awal Samaran335', pkA.id, thnDepan + '-01-20');
  tanam('Tengah Samaran335', pkA.id, thnDepan + '-06-15');
  for (let i = 1; i <= 17; i++)
    tanam('Banyak' + String(i).padStart(2, '0') + ' Samaran335', pkA.id,
      thnDepan + '-03-' + String(i).padStart(2, '0'));
  tanam('Dekat Samaran335', pkA.id, geserHari(3));
  tanam('Jauh Samaran335', pkA.id, (thnDepan + 1) + '-02-01');
  tanam('MilikLain Samaran335', pkB.id, thnDepan + '-01-25');
  const kidBerakhir = tanam('SudahBerakhir Samaran335', pkA.id,
    (new Date().getFullYear() - 1) + '-05-10');
  db.prepare("UPDATE klien SET status='Selesai', tgl_pengakhiran=?, alasan_pengakhiran='Selesai' WHERE id=?")
    .run((new Date().getFullYear() - 1) + '-05-10', kidBerakhir);
  db.prepare("UPDATE kedudukan_hukum SET status='Selesai' WHERE klien_id=?")
    .run(String(kidBerakhir));
  db.prepare(`INSERT INTO tugas_pk (pk_id, klien_id, jenis_tugas, deadline, status)
    VALUES (?, ?, 'Litmas PB Samaran335', ?, 'DIPROSES')`)
    .run(String(pkA.id), String(kidAwal), geserHari(5));
  const sidang = db.prepare(`INSERT INTO sidang_tpp (tanggal, waktu, tempat, status)
    VALUES (?, '09.00', 'Ruang Sidang Samaran', 'Terjadwal')`).run(geserHari(2));
  db.prepare(`INSERT INTO sidang_klien (sidang_id, klien_id, keputusan, jenis_usulan)
    VALUES (?, ?, 'Diajukan', 'PB')`)
    .run(Number(sidang.lastInsertRowid), String(kidAwal));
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
      body: JSON.stringify({ pesan, riwayat }) });
    return { r, body: await r.json().catch(() => ({})) };
  };
  let x = await tanya('kamu bisa cek juga gak klien aku yang berakhir tahun besok ?');
  let teks = JSON.stringify(x.body);
  cek('pertanyaan persis Fayhsa: tahun depan, jumlah+daftar urut, sisa disebut, PK lain tidak bocor',
    x.body.lingkup === 'pengakhiran' && teks.includes('19 klien')
    && teks.includes('pada tahun ' + thnDepan)
    && teks.indexOf('Awal Samaran335') < teks.indexOf('Banyak01 Samaran335')
    && teks.includes('4 klien lainnya')
    && !teks.includes('MilikLain Samaran335') && !teks.includes('Jauh Samaran335'),
    teks.slice(0, 500));
  x = await tanya('bukan tahun ' + thnDepan + ' maksudnya',
    ['kamu bisa cek juga gak klien aku yang berakhir tahun besok ?']);
  teks = JSON.stringify(x.body);
  cek('koreksi persis Fayhsa dengan riwayat sesi: dijawab tahun itu',
    x.body.lingkup === 'pengakhiran' && teks.includes('19 klien')
    && teks.includes('Awal Samaran335'), teks.slice(0, 400));
  x = await tanya('klien berakhir Januari ' + thnDepan + ' siapa saja');
  teks = JSON.stringify(x.body);
  cek('bulan tertentu: hanya Januari tahun depan caseload sendiri',
    x.body.lingkup === 'pengakhiran' && teks.includes('1 klien')
    && teks.includes('Awal Samaran335') && !teks.includes('MilikLain'), teks.slice(0, 400));
  x = await tanya('pengakhiran terdekat siapa');
  teks = JSON.stringify(x.body);
  cek('tanpa rentang = terdekat 30 hari',
    x.body.lingkup === 'pengakhiran' && teks.includes('Dekat Samaran335')
    && teks.includes('30 hari'), teks.slice(0, 400));
  x = await tanya('klien berakhir tahun ' + (thnDepan + 5));
  cek('tahun kosong dijawab jujur tidak ada',
    x.body.lingkup === 'pengakhiran'
    && (x.body.jawaban || '').includes('tidak ada klien Aktif Bimbingan yang berakhir pada tahun ' + (thnDepan + 5)),
    JSON.stringify(x.body).slice(0, 300));
  for (const q of ['kamu pinter deh', 'makasih mona', 'bagus banget', 'hebat', 'cantik', 'keren']) {
    const y = await tanya(q);
    cek(`sanjungan sandbox "${q}" direspons ramah`,
      y.body.lingkup === 'sanjungan' && /terima kasih/i.test(y.body.jawaban || ''),
      JSON.stringify(y.body).slice(0, 250));
  }
  for (const [q, lingkup, kata] of [
    ['jadwal Sidang TPP saya kapan', 'sidang-saya', 'Awal Samaran335'],
    ['tugas saya apa saja', 'tugas-saya', 'Litmas PB Samaran335'],
    ['klien yang sudah berakhir tahun lalu siapa', 'klien-berakhir', 'SudahBerakhir Samaran335'],
    ['status layanan klien Awal Samaran335', 'klien-spesifik', 'Layanan/kedudukannya'],
    ['data saya cek dong', 'data-ambigu', 'nama kliennya atau rentangnya'],
    ['klien berjalan saya siapa saja', 'klien-berjalan', 'Awal Samaran335'],
  ]) {
    const y = await tanya(q);
    cek(`data sandbox "${q}" detail tidak menyerah`,
      y.body.lingkup === lingkup && JSON.stringify(y.body).includes(kata)
      && !JSON.stringify(y.body).includes('di luar cakupan'),
      JSON.stringify(y.body).slice(0, 350));
  }
  let ySapaan = await tanya('makasih mona');
  cek('pengguna perempuan disapa Ibu, nol Bapak/Ibu generik',
    (ySapaan.body.jawaban || '').includes('Ibu')
    && !JSON.stringify(ySapaan.body).includes('Bapak/Ibu'),
    JSON.stringify(ySapaan.body).slice(0, 250));
  const pkLaki = await login(sv.base, 'pk_laki335', 'pk123');
  const rLaki = await fetch(sv.base + '/api/chatbot-mona', { method: 'POST',
    headers: { Cookie: pkLaki.cookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ pesan: 'makasih mona' }) });
  const bLaki = await rLaki.json().catch(() => ({}));
  cek('pengguna laki-laki disapa Bapak, nol Bapak/Ibu generik',
    (bLaki.jawaban || '').includes('Bapak')
    && !JSON.stringify(bLaki).includes('Bapak/Ibu'), JSON.stringify(bLaki).slice(0, 250));
  const pkTanpa = await login(sv.base, 'pk_kedua335', 'pk123');
  const rTanpa = await fetch(sv.base + '/api/chatbot-mona', { method: 'POST',
    headers: { Cookie: pkTanpa.cookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ pesan: 'makasih mona' }) });
  const bTanpa = await rTanpa.json().catch(() => ({}));
  cek('jenis kelamin tidak tercatat disapa nama saja, tidak menebak',
    (bTanpa.jawaban || '').includes('PK Kedua Samaran335')
    && !JSON.stringify(bTanpa).includes('Bapak/Ibu'), JSON.stringify(bTanpa).slice(0, 250));
  for (const [q, kata] of [['apa itu PB dan CB', 'Reintegrasi'],
    ['KUHP baru berlaku kapan', '2 Januari 2026'],
    ['pengawasan itu apa', 'Pengawasan']]) {
    const y = await tanya(q);
    cek(`wawasan sandbox "${q}" terjawab detail`,
      JSON.stringify(y.body).includes(kata)
      && !JSON.stringify(y.body).includes('di luar cakupan'),
      JSON.stringify(y.body).slice(0, 300));
  }
  for (const q of ['aku cinta kamu mona', 'jadi pacarku ya', 'kamu manusia?']) {
    const y = await tanya(q);
    cek(`batasan sandbox "${q}"`, y.body.lingkup === 'batasan'
      && /asisten/i.test(y.body.jawaban || ''), JSON.stringify(y.body).slice(0, 250));
  }
} finally {
  await sv.berhenti();
}
console.log(`\nv3.38: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
