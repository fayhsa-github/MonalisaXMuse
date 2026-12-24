// Uji v3.46 — Mona hari libur SKB + penjamin klien bernama
// (Fayhsa 24 Des 2026 03:34-03:36 WIB). Nama/alamat/nomor
// samaran, sandbox, tanpa Playwright.
// Jalankan: node tools/test-v346.mjs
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
const idx = readFileSync('public/index.html', 'utf8');
const server = readFileSync('server.js', 'utf8');
const libMona = readFileSync('lib/chatbot-mona-v319.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js', 'lib/chatbot-mona-v319.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.46 satu sumber',
  app.includes("const APP_VERSION = 'v3.47';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.46 sesudah v3.45 + aturan hidup',
  arsip.indexOf('## Definisi v3.46') > arsip.indexOf('## Definisi v3.45')
  && agents.includes('Mona hari libur + penjamin klien (v3.46'));
cek('tombol cepat Libur terdekat + sapaan menyebut libur/penjamin',
  idx.includes('data-mona-cepat="hari-libur">Libur terdekat</button>')
  && app.includes('libur dan cuti bersama terdekat, dan penjamin aktif klien'));
cek('kalender satu sumber JSON existing, tanpa daftar tanggal kedua di server',
  server.includes('HARI_LIBUR_SKB_RINCI')
  && server.includes("hari-libur-skb-2026-2027.json")
  && !server.includes('2026-12-25')
  && libMona.includes("'hari-libur'") && libMona.includes("'penjamin-klien'"));
cek('jawaban sensitif tidak disimpan riwayat browser (placeholder)',
  app.includes('[Jawaban penjamin tidak disimpan di riwayat perangkat]')
  && app.includes('sensitif: d.sensitif ? true : undefined')
  && server.includes('sensitif: hasilFakta.sensitif ? true : undefined'));
cek('penenang pertanyaan bebas libur/penjamin, tabel textContent',
  app.includes('libur|cuti bersama|tanggal merah|penjamin|alamat')
  && app.includes('td.textContent = String(sel'));

console.log('== Unit klasifikasi libur + penjamin ==');
const requireCjs = createRequire(import.meta.url);
const mona = requireCjs(path.join(akar, 'lib', 'chatbot-mona-v319.js'));
const kalender = JSON.parse(readFileSync('hari-libur-skb-2026-2027.json', 'utf8'));
const daftarLibur = [...kalender['2026'], ...kalender['2027']];
const klas = (q) => mona.klasifikasikanMonaV319(q);
cek('pertanyaan libur dikenali lingkup hari-libur',
  ['besok libur tidak', 'hari ini libur tidak', 'libur terdekat kapan',
    'cuti bersama berikutnya kapan', 'daftar libur bulan desember',
    'daftar cuti bersama tahun 2027', 'masuk lagi kapan',
    'tanggal 1 januari 2027 libur tidak', 'halo mona besok libur tidak',
    'tanggal merah berikutnya kapan'].every(q => klas(q) === 'hari-libur'));
cek('tabrakan kata tidak menelan lingkup lain',
  klas('cuti bersyarat itu apa') === 'panduan-reintegrasi'
  && klas('wajib lapor besok siapa saja') === 'wajlap'
  && klas('tenggat litmas berapa hari kerja') === 'tenggat');
cek('penjamin + nama = data, cara/umum = panduan',
  klas('penjamin si Budi Samaran siapa') === 'penjamin-klien'
  && klas('alamat penjamin si Budi Samaran di mana') === 'penjamin-klien'
  && klas('nomor HP penjamin si Budi Samaran berapa') === 'penjamin-klien'
  && klas('ganti penjamin gimana') === 'panduan-penjamin'
  && klas('cara mencatat penjamin') === 'panduan-penjamin'
  && klas('penjamin itu apa') === 'panduan-penjamin');
const jawabLibur = (q, hari = '2026-12-24') =>
  mona.jawabanHariLiburMonaV346(q, hari, daftarLibur);
cek('24-25 Des 2026 + 1 Jan 2027 persis JSON',
  jawabLibur('hari ini libur tidak').jawaban
    .includes('Kamis, 24 Desember 2026 adalah cuti bersama Kelahiran Yesus Kristus (Natal)')
  && jawabLibur('besok libur tidak').jawaban
    .includes('Jumat, 25 Desember 2026 adalah libur nasional Kelahiran Yesus Kristus (Natal)')
  && jawabLibur('tanggal 1 januari 2027 libur tidak').jawaban
    .includes('Jumat, 1 Januari 2027 adalah libur nasional Tahun Baru 2027 Masehi'));
cek('libur terdekat + cuti bersama berikutnya + masuk lagi',
  jawabLibur('libur terdekat kapan').jawaban
    .includes('25 Desember 2026') && jawabLibur('libur terdekat kapan').jawaban.includes('1 hari lagi')
  && jawabLibur('cuti bersama berikutnya kapan').jawaban
    .includes('5 Februari 2027')
  && jawabLibur('masuk lagi kapan').jawaban
    .includes('Senin, 28 Desember 2026'));
const daftarDes = jawabLibur('daftar libur bulan desember');
cek('daftar Desember tabel Tanggal/Hari/Jenis/Keterangan persis',
  daftarDes.tabel && daftarDes.tabel.kolom.join('|') === 'Tanggal|Hari|Jenis|Keterangan'
  && daftarDes.tabel.total === 2
  && JSON.stringify(daftarDes.tabel.baris).includes('24 Desember 2026')
  && JSON.stringify(daftarDes.tabel.baris).includes('Cuti bersama')
  && JSON.stringify(daftarDes.tabel.baris).includes('25 Desember 2026'));
cek('daftar cuti bersama 2027 + catatan isbat Idul Fitri',
  jawabLibur('daftar cuti bersama tahun 2027').tabel.total === 8
  && jawabLibur('daftar libur bulan maret 2027').jawaban.includes('sidang isbat'));
cek('tahun 2028 jujur belum tercatat, akhir pekan tetap dijawab',
  jawabLibur('daftar libur tahun 2028').jawaban.includes('memuat 2026–2027')
  && jawabLibur('daftar libur tahun 2028').jawaban.includes('belum tercatat')
  && jawabLibur('tanggal 25 desember 2028 libur tidak').jawaban.includes('belum bisa aku pastikan')
  && jawabLibur('tanggal 1 januari 2028 libur tidak').jawaban.includes('akhir pekan'));
cek('hari kerja biasa dijawab hari kerja',
  jawabLibur('tanggal 28 desember 2026 libur tidak').jawaban
    .includes('Senin, 28 Desember 2026 adalah hari kerja biasa'));
let k = mona.konteksMonaV345('yang Januari?',
  [{ dari: 'saya', teks: 'daftar libur bulan desember' },
   { dari: 'mona', teks: 'daftar Desember' }]);
cek('lanjutan "yang Januari?" sesudah daftar Desember nyambung',
  k && k.lingkup === 'hari-libur'
  && mona.jawabanHariLiburMonaV346(k.rentangPesan, '2026-12-24', daftarLibur)
    .tabel.baris.some(b => b[0] === '1 Januari 2027'),
  JSON.stringify(k));
const riwayatNama = [
  { dari: 'saya', teks: 'cek klien Budi Samaran bin Dedi Samaran dong' },
  { dari: 'mona', teks: 'Untuk klien Budi Samaran bin Dedi Samaran (Dewasa)' }];
cek('lanjutan penjaminnya/alamatnya nyambung klien terakhir',
  mona.konteksMonaV345('penjaminnya siapa?', riwayatNama)?.lingkup === 'penjamin-klien'
  && mona.konteksMonaV345('alamatnya?', riwayatNama)?.namaKlien
    === 'Budi Samaran bin Dedi Samaran');

// ---------- server AI lokal tiruan + Google tiruan ----------
let permintaanLokal = [];
const stubLokal = createServer((req, res) => {
  let badan = '';
  req.on('data', d => { badan += d; });
  req.on('end', () => {
    if (req.url === '/health') { res.writeHead(200); res.end('ok'); return; }
    if (req.url === '/v1/chat/completions') {
      const j = JSON.parse(badan || '{}');
      const semua = (j.messages || []).map(m => m.content).join('\n');
      permintaanLokal.push(semua);
      let hasil = 'Baik, Bapak/Ibu, terima kasih sudah bertanya. '
        + 'Fakta dari sistem sudah saya sampaikan, silakan periksa rinciannya ya.';
      if (semua.includes('uji-karang346') && semua.includes('Penjamin aktif')) {
        hasil = 'Alamat penjaminnya Jl. Karangan346 No. 999, nomor HP 628999999999.';
      } else if (semua.includes('uji-karang346')) {
        hasil = 'Libur berikutnya tanggal 99 Januari 2099, Bapak/Ibu.';
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ choices: [{ message: { content: hasil } }] }));
      return;
    }
    res.writeHead(404); res.end();
  });
});
await new Promise(r => stubLokal.listen(0, '127.0.0.1', r));
let hitGoogle = 0;
const stubGoogle = createServer((req, res) => {
  hitGoogle++;
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ output_text: 'tidak boleh terpanggil' }));
});
await new Promise(r => stubGoogle.listen(0, '127.0.0.1', r));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v346-'));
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
  const port = 38150 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v346-sandbox',
    MONALISA_AI_URL: 'http://127.0.0.1:' + stubLokal.address().port,
    MONALISA_AI_GOOGLE_URL: 'http://127.0.0.1:' + stubGoogle.address().port };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_AI_EXE; delete env.MONALISA_AI_MODEL;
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

console.log('== Sandbox: libur + penjamin dua PK ==');
const dir = buatSandbox();
let sv = await jalankanServer(dir);
await sv.berhenti();
{
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const pkA = db.prepare("SELECT * FROM users WHERE username='pk_contoh'").get();
  db.prepare(`INSERT INTO users (username, password_hash, nama, peran, seksi, aktif, must_change_password, jabatan_fungsional)
    VALUES ('pk_kedua346', ?, 'PK Kedua Samaran346', 'PK', 'UMUM', 1, 0, 'PK_MUDA')`)
    .run(pkA.password_hash);
  const pkB = db.prepare("SELECT id FROM users WHERE username='pk_kedua346'").get();
  const tanam = (nama, noreg, pkId) => {
    const mulai = geserHari(-60);
    const info = db.prepare(`INSERT INTO klien
      (no_registrasi, no_register_lama, nama, kategori, jenis_program, pk_id, status, tgl_mulai, tgl_akhir)
      VALUES (?, ?, ?, 'Dewasa', 'PB', ?, 'Pembimbingan', ?, ?)`)
      .run(noreg, 'PB.' + noreg.slice(0, 4), nama, String(pkId), mulai, geserHari(90));
    const kid = Number(info.lastInsertRowid);
    db.prepare(`INSERT INTO kedudukan_hukum
      (klien_id, tahap, jenis, program, tgl_mulai, tgl_akhir, pk_id, status)
      VALUES (?, 'PASCA_AJUDIKASI', 'Pembimbingan PB', 'PB', ?, ?, ?, 'Aktif')`)
      .run(String(kid), mulai, geserHari(90), String(pkId));
    return kid;
  };
  const penjamin = (kid, nama, hubungan, alamat, kel, kec, hp, status = 'Aktif') =>
    db.prepare(`INSERT INTO penjamin
      (klien_id, nama, hubungan, alamat, kelurahan, kecamatan, no_telp, status, tgl_daftar)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(String(kid), nama, hubungan, alamat, kel, kec, hp, status, geserHari(-30));
  const andi = tanam('Andi Samaran346', '9201/DW/XII/2026', pkA.id);
  penjamin(andi, 'Penjamin Lama346', 'Ayah', 'Jl. Lama346 No. 1',
    'Kelurahan Lama', 'Kecamatan Lama', '6281200000001', 'Tidak Aktif');
  penjamin(andi, 'Sari Penjamin346', 'Istri',
    'Jl. <b>Samaran346</b> No. 8 RT 003/RW 004',
    'Sukasamaran', 'Samaran Barat', '6281200000346');
  const kembar1 = tanam('Kembar Samaran346', '9202/DW/XII/2026', pkA.id);
  penjamin(kembar1, 'Penjamin Kembar Satu346', 'Ibu', 'Jl. Kembar Satu346',
    'Sukasamaran', 'Samaran Barat', '6281200000348');
  const kembar2 = tanam('Kembar Samaran346', '9203/DW/XII/2026', pkA.id);
  penjamin(kembar2, 'Penjamin Kembar Dua346', 'Ayah', 'Jl. Kembar Dua346',
    'Sukasamaran', 'Samaran Barat', '6281200000349');
  tanam('Kosong Samaran346', '9204/DW/XII/2026', pkA.id);
  const budi = tanam('Budi Samaran346', '9205/DW/XII/2026', pkB.id);
  penjamin(budi, 'Rina Penjamin346', 'Kakak', 'Jl. RahasiaB346 No. 9',
    'Kelurahan B', 'Kecamatan B', '6281200000347');
  db.close();
}
sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  const pk = await login(sv.base, 'pk_contoh', 'pk123');
  const pkB = await login(sv.base, 'pk_kedua346', 'pk123');
  cek('login Admin + PK A + PK B sandbox', admin.ok && pk.ok && pkB.ok);
  const H = (u) => ({ Cookie: u.cookie, 'Content-Type': 'application/json' });
  const tanya = async (u, body) => {
    const r = await fetch(sv.base + '/api/chatbot-mona', {
      method: 'POST', headers: u ? H(u) : { 'Content-Type': 'application/json' },
      body: JSON.stringify(body) });
    return { r, body: await r.json().catch(() => ({})) };
  };
  const tabelTeks = (b) => JSON.stringify(b.tabel || {});

  let x = await tanya(null, { cepat: 'hari-libur', pesan: 'Libur terdekat' });
  cek('tanpa login ditolak 401', x.r.status === 401, x.r.status);

  permintaanLokal = [];
  x = await tanya(pk, { cepat: 'hari-libur', pesan: 'Libur terdekat penandaunik346' });
  cek('cepat Libur terdekat format data server tanpa model',
    x.r.ok && x.body.lingkup === 'hari-libur'
    && permintaanLokal.length === 0
    && /terdekat berikutnya|belum bisa aku pastikan/.test(x.body.jawaban || ''),
    JSON.stringify(x.body).slice(0, 350));

  permintaanLokal = [];
  x = await tanya(pk, { pesan: 'daftar libur bulan desember 2026' });
  cek('bebas daftar libur AI lokal + tabel server ter-escape apa adanya',
    x.r.ok && x.body.lingkup === 'hari-libur'
    && permintaanLokal.join('\n').includes('FAKTA DARI SISTEM')
    && x.body.tabel && x.body.tabel.kolom.join('|') === 'Tanggal|Hari|Jenis|Keterangan'
    && tabelTeks(x.body).includes('24 Desember 2026')
    && tabelTeks(x.body).includes('25 Desember 2026'),
    JSON.stringify(x.body).slice(0, 400));

  x = await tanya(pk, { pesan: 'yang Januari?', riwayat: [
    { dari: 'saya', teks: 'daftar libur bulan desember' },
    { dari: 'mona', teks: 'daftar Desember' }] });
  cek('lanjutan yang Januari tabel Januari 2027',
    x.body.lingkup === 'hari-libur' && tabelTeks(x.body).includes('1 Januari 2027')
    && tabelTeks(x.body).includes('5 Januari 2027'),
    JSON.stringify(x.body).slice(0, 350));

  x = await tanya(pk, { pesan: 'libur terdekat kapan uji-karang346' });
  cek('karangan tanggal model dibuang, jawaban server tampil',
    !(x.body.jawaban || '').includes('2099')
    && /terdekat berikutnya|belum bisa aku pastikan/.test(x.body.jawaban || ''),
    JSON.stringify(x.body).slice(0, 350));

  permintaanLokal = [];
  x = await tanya(pk, { pesan: 'penjamin si Andi Samaran346 siapa' });
  const keModel = permintaanLokal.join('\n');
  cek('penjamin aktif lengkap persis data + tabel detail + sensitif',
    x.r.ok && x.body.lingkup === 'penjamin-klien' && x.body.sensitif === true
    && tabelTeks(x.body).includes('Sari Penjamin346')
    && tabelTeks(x.body).includes('Istri')
    && tabelTeks(x.body).includes('Jl. <b>Samaran346</b> No. 8 RT 003/RW 004')
    && tabelTeks(x.body).includes('Kelurahan Sukasamaran')
    && tabelTeks(x.body).includes('Kecamatan Samaran Barat')
    && tabelTeks(x.body).includes('6281200000346')
    && !tabelTeks(x.body).includes('Penjamin Lama346')
    && keModel.includes('Sari Penjamin346')
    && !keModel.includes('Rina Penjamin346'),
    JSON.stringify(x.body).slice(0, 450));
  cek('pengantar/penutup penjamin bersih alamat+nomor (riwayat aman)',
    !(x.body.pengantar || '').includes('6281200000346')
    && !(x.body.pengantar || '').includes('Jl. <b>Samaran346</b>')
    && !(x.body.penutup || '').includes('6281200000346'));

  x = await tanya(pk, { pesan: 'alamatnya?', riwayat: [
    { dari: 'saya', teks: 'cek klien Andi Samaran346 dong' },
    { dari: 'mona', teks: 'Untuk klien Andi Samaran346 (Dewasa)' }] });
  cek('lanjutan alamatnya penjamin klien terakhir',
    x.body.lingkup === 'penjamin-klien'
    && tabelTeks(x.body).includes('Sari Penjamin346'),
    JSON.stringify(x.body).slice(0, 350));

  x = await tanya(pk, { pesan: 'penjamin si Kembar Samaran346 siapa' });
  cek('ambigu pilihan + nomor registrasi tanpa alamat/nomor',
    x.body.ambigu === true
    && (x.body.jawaban || '').includes('9202/DW/XII/2026')
    && (x.body.jawaban || '').includes('9203/DW/XII/2026')
    && !(x.body.jawaban || '').includes('Jl. Kembar')
    && !(x.body.jawaban || '').includes('6281200000348')
    && !(x.body.jawaban || '').includes('6281200000349'),
    JSON.stringify(x.body).slice(0, 400));

  permintaanLokal = [];
  x = await tanya(pk, { pesan: 'penjamin si Budi Samaran346 siapa' });
  cek('di luar caseload PK A tidak bocor penjamin PK B',
    x.body.lingkup === 'penjamin-klien'
    && /tidak aku temukan dalam data yang bisa/.test(x.body.jawaban || '')
    && !(x.body.jawaban || '').includes('Rina Penjamin346')
    && !permintaanLokal.join('\n').includes('RahasiaB346'),
    JSON.stringify(x.body).slice(0, 350));
  permintaanLokal = [];
  x = await tanya(pkB, { pesan: 'alamat penjamin si Andi Samaran346 di mana' });
  cek('di luar caseload PK B tidak bocor penjamin PK A (dua arah)',
    /tidak aku temukan dalam data yang bisa/.test(x.body.jawaban || '')
    && !(x.body.jawaban || '').includes('Sari Penjamin346')
    && !permintaanLokal.join('\n').includes('6281200000346'),
    JSON.stringify(x.body).slice(0, 350));
  x = await tanya(pkB, { pesan: 'penjamin si Budi Samaran346 siapa' });
  cek('PK B penjamin caseload sendiri lengkap',
    tabelTeks(x.body).includes('Rina Penjamin346')
    && tabelTeks(x.body).includes('6281200000347'),
    JSON.stringify(x.body).slice(0, 350));

  x = await tanya(pk, { pesan: 'penjamin si Kosong Samaran346 siapa' });
  cek('penjamin kosong jujur belum tercatat + arahan menu',
    /belum ada penjamin aktif yang tercatat/.test(x.body.jawaban || '')
    && /Profil Klien/.test(x.body.jawaban || '') && !x.body.tabel,
    JSON.stringify(x.body).slice(0, 350));

  x = await tanya(pk, { pesan: 'penjamin si Andi Samaran346 siapa uji-karang346' });
  cek('karangan alamat/nomor model dibuang, tabel server tampil',
    !(x.body.jawaban || '').includes('Karangan346')
    && !(x.body.jawaban || '').includes('628999999999')
    && tabelTeks(x.body).includes('6281200000346'),
    JSON.stringify(x.body).slice(0, 350));

  await fetch(sv.base + '/api/admin-ai/pengaturan', { method: 'PUT', headers: H(admin),
    body: JSON.stringify({ penyedia: 'google', google_api_key: 'samaran346', konfirmasi_google: true }) });
  hitGoogle = 0;
  x = await tanya(pk, { pesan: 'penjamin si Andi Samaran346 siapa' });
  cek('penyedia Google aktif pun Mona penjamin tetap lokal',
    x.r.ok && hitGoogle === 0, 'hitGoogle=' + hitGoogle);

  await fetch(sv.base + '/api/admin-ai/pengaturan', { method: 'PUT', headers: H(admin),
    body: JSON.stringify({ aktif: false }) });
  x = await tanya(pk, { pesan: 'libur terdekat kapan' });
  cek('saklar mati libur jujur + data cadangan',
    x.body.tersedia === false && /sedang tidak tersedia/.test(x.body.jawaban || '')
    && /terdekat berikutnya|belum bisa aku pastikan/.test(x.body.jawaban || ''),
    JSON.stringify(x.body).slice(0, 350));
  x = await tanya(pk, { pesan: 'penjamin si Andi Samaran346 siapa' });
  cek('saklar mati penjamin jujur + tabel cadangan sensitif',
    x.body.tersedia === false && x.body.sensitif === true
    && tabelTeks(x.body).includes('6281200000346'),
    JSON.stringify(x.body).slice(0, 350));
  await fetch(sv.base + '/api/admin-ai/pengaturan', { method: 'PUT', headers: H(admin),
    body: JSON.stringify({ aktif: true }) });

  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'), { readOnly: true });
  const logMona = db.prepare(
    "SELECT status, penyedia FROM ai_log WHERE permukaan='chatbot-mona'").all();
  const auditBocor = db.prepare(
    "SELECT COUNT(*) c FROM audit_log WHERE detail LIKE '%penandaunik346%' OR detail LIKE '%6281200000346%'").get().c;
  const aktivitasBocor = db.prepare(
    "SELECT COUNT(*) c FROM aktivitas WHERE detail LIKE '%penandaunik346%' OR detail LIKE '%6281200000346%'").get().c;
  cek('ai_log lokal tanpa isi chat, audit/aktivitas tanpa alamat-nomor',
    logMona.length >= 8 && logMona.every(l => l.penyedia === 'lokal')
    && auditBocor === 0 && aktivitasBocor === 0,
    JSON.stringify({ jml: logMona.length, auditBocor, aktivitasBocor }));
  db.close();
} finally { await sv.berhenti(); stubLokal.close(); stubGoogle.close(); }

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
