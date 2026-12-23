// Uji v3.19 — chatbot Mona (Fayhsa 23 Des 2026: tombol bulat
// kanan bawah mengikuti halaman, minimize tanpa kehilangan
// percakapan, balon chat, nama Mona, bahasa sangat ramah
// sopan seperti perempuan; "chatbotnya tetep pake ai lokal";
// penenang selagi menunggu; "pastikan jawabannya akurat").
// Mona hanya AI lokal, fakta dari server sesuai hak akses
// (PK hanya caseload sendiri — uji kebocoran antar-PK wajib),
// angka hitungan server, keluaran model diverifikasi
// (karangan angka/nama dibuang), data kosong jujur, nama
// ambigu diminta memilih, saklar mati jujur tidak tersedia,
// isi chat tidak masuk ai_log/audit, tanpa panggilan Google.
// Sandbox database samaran + server AI lokal tiruan 127.0.0.1,
// tanpa Playwright, tanpa key asli.
// Jalankan: node tools/test-v319.mjs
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
const srv = readFileSync('server.js', 'utf8');
const idx = readFileSync('public/index.html', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const libMona = readFileSync('lib/chatbot-mona-v319.js', 'utf8');
const libLokal = readFileSync('lib/ai-lokal-v310.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js', 'lib/chatbot-mona-v319.js', 'lib/ai-lokal-v310.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.19 satu sumber',
  app.includes("const APP_VERSION = 'v3.40';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.19 sesudah v3.18 + aturan hidup Mona lokal',
  arsip.indexOf('## Definisi v3.19') > arsip.indexOf('## Definisi v3.18')
  && agents.includes('Chatbot Mona AI lokal saja (v3.19')
  && agents.includes('tidak pernah menyentuh Mona'));

console.log('== UI Mona + penenang (statis) ==');
cek('tombol + jendela + minimize + balon + pertanyaan cepat di markup',
  idx.includes('id="monaTombol"') && idx.includes('id="monaJendela"')
  && idx.includes('id="monaMinimize"') && idx.includes('id="monaIsi"')
  && idx.includes('id="monaInput"') && idx.includes('id="monaKirim"')
  && ['tenggat', 'wajlap', 'beban', 'pengakhiran']
    .every(k => idx.includes('data-mona-cepat="' + k + '"')));
cek('avatar foto Mona preview v3.29 + cadangan inisial M',
  idx.includes('<img src="mona.webp"')
  && idx.includes('mona-ava-cadangan')
  && app.includes("img.src = 'mona.webp';"));
cek('Mona di dalam appShell (hanya sesudah login) + state memori halaman',
  idx.indexOf('id="monaV319"') > idx.indexOf('id="appShell"')
  && idx.indexOf('id="monaV319"') < idx.indexOf('<!-- v2.12')
  && app.includes('const MONA_V319 = { terbuka: false')
  && app.includes('function minimizeMonaV319()')
  && app.includes('function bukaMonaV319()'));
cek('balon saya kanan, Mona kiri avatar mini, sapaan ramah',
  css.includes('.mona-saya{align-self:flex-end')
  && css.includes('.mona-mona{align-self:flex-start')
  && app.includes('mona-ava-mini')
  && app.includes('Saya Mona, asisten di MONALISA'));
cek('z-index Mona 90 di bawah modal 100 + HP menyesuaikan + cetak sembunyi',
  css.includes('.mona-v319{position:fixed;right:18px')
  && css.includes('z-index:90}')
  && css.includes('.modal-root{position:fixed;inset:0;z-index:100')
  && css.includes('width:calc(100vw - 24px)')
  && css.includes('.mona-v319{display:none!important}'));
cek('batas tunggu browser Mona 90 detik v3.30 (data server seketika)',
  app.includes("api('/api/chatbot-mona'") && app.includes('timeoutMs: 90000'));
cek('balon penenang bervariasi + penenang menyusul jujur',
  app.includes('MONA_PENENANG_V319')
  && app.includes('Sedang saya cekkan datanya ya, mohon ditunggu sebentar')
  && app.includes('MONA_PENENANG_LAMA_V319')
  && app.includes('Masih saya susunkan jawabannya ya, Bapak/Ibu'));
cek('indikator titik mengetik beranimasi halus',
  app.includes('mona-titik') && app.includes('Mona sedang mengetik…')
  && css.includes('@keyframes monaMengetikV319')
  && css.includes('.mona-titik i{'));
cek('jalur server-langsung (cepat) tanpa penenang, bebas berpenenang sesudah jeda',
  app.includes('if (!cepat) {')
  && app.includes('}, 1200));')
  && app.includes('pertanyaan cepat dijawab'));
cek('minimize saat menunggu + tanda halus jawaban baru + coba lagi',
  idx.includes('id="monaTandaBaru"')
  && app.includes('function monaTandaBaruV319(ada)')
  && app.includes('if (!MONA_V319.terbuka) monaTandaBaruV319(true)')
  && css.includes('.mona-tanda-baru{position:absolute')
  && app.includes("coba.textContent = 'Coba lagi'")
  && app.includes('jawaban saya terlalu lama datang'));

console.log('== Prompt terkunci + lingkup + verifikasi akurasi (unit) ==');
const requireCjs = createRequire(import.meta.url);
const mona = requireCjs(path.join(akar, 'lib', 'chatbot-mona-v319.js'));
cek('prompt terkunci: hanya fakta server persis, anti-karang, tanpa nasihat hukum, sabar-menunggu',
  libMona.includes('Hanya pakai fakta yang tertulis di bagian FAKTA DARI SISTEM, persis apa adanya')
  && libMona.includes('Dilarang menambah, membulatkan, mengubah, atau menyimpulkan')
  && libMona.includes('Dilarang memberi nasihat hukum')
  && libMona.includes('sangat ramah dan sopan')
  && libMona.includes('terima kasih sudah berkenan menunggu'));
cek('klasifikasi lingkup + nasihat hukum di luar lingkup',
  mona.klasifikasikanMonaV319('litmas saya yang mendekati tenggat apa saja?') === 'tenggat'
  && mona.klasifikasikanMonaV319('siapa wajib lapor besok?') === 'wajlap'
  && mona.klasifikasikanMonaV319('berapa klien aktif saya?') === 'beban'
  && mona.klasifikasikanMonaV319('pengakhiran terdekat siapa?') === 'pengakhiran'
  && mona.klasifikasikanMonaV319('halo mona') === 'sapaan'
  && mona.klasifikasikanMonaV319('apakah klien ini layak PB menurut pasal?') === null
  && mona.klasifikasikanMonaV319('cuaca besok bagaimana?') === 'luar-monalisa');
cek('verifikasi: angka/nama/status karangan ditolak, fakta persis diterima',
  mona.hasilMonaSahV319('Ada 999 Litmas, Bapak/Ibu.', 'Litmas: 1', 'tenggat?') === false
  && mona.hasilMonaSahV319('Klien Zulkifli Karangan wajib lapor besok.',
    'Andi Samaran319 wajib lapor', 'wajib lapor?') === false
  && mona.hasilMonaSahV319('Litmasnya sudah selesai, Bapak/Ibu.',
    'Litmas berjalan 1', 'tenggat?') === false
  && mona.hasilMonaSahV319('Baik, Bapak/Ibu, Andi Samaran319 wajib lapor besok.',
    'Andi Samaran319 wajib lapor besok', 'wajib lapor?') === true
  && mona.hasilMonaSahV319('', 'Litmas: 1', '') === false);
cek('antrean AI lokal yang sama, tanpa llama-server kedua',
  libLokal.includes('function jalankanAntreanAiV310')
  && libLokal.includes('function tanyaPesanAiLokalV319')
  && (libLokal.match(/spawn\(pathExeAiV310/g) || []).length === 1);
cek('endpoint wajib login + ai_log chatbot-mona + audit tanpa isi + tanpa Google',
  srv.includes("app.post('/api/chatbot-mona', requireAuth")
  && srv.includes("'chatbot-mona'")
  && srv.includes('Chatbot Mona (isi chat tidak dicatat)')
  && !/chatbot-mona[\s\S]{0,4000}sempurnakanGoogle/.test(srv));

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
        + 'Fakta dari sistem sudah saya sampaikan, silakan periksa menu terkait ya.';
      if (semua.includes('uji-karang319')) {
        hasil = 'Ada 999 Litmas yang mendekati tenggat, Bapak/Ibu.';
      }
      if (semua.includes('uji-nama-karangan319')) {
        hasil = 'Baik, Bapak/Ibu, klien Zulkifli Karangan319 wajib lapor besok.';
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
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v319-'));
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
  const port = 36750 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v319-rahasia-sandbox',
    MONALISA_AI_URL: 'http://127.0.0.1:' + stubLokal.address().port,
    MONALISA_AI_GOOGLE_URL: 'http://127.0.0.1:' + stubGoogle.address().port };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 240000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null) throw new Error('server uji mati:\n' + keluaran.slice(-2000));
    try { const r = await fetch(base + '/'); if (r.ok) break; } catch (e) { /* belum siap */ }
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
const iso = (d) => d.getFullYear() + '-'
  + String(d.getMonth() + 1).padStart(2, '0') + '-'
  + String(d.getDate()).padStart(2, '0');
const geserHari = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };

console.log('== Sandbox v3.19: data samaran dua PK ==');
const dir = buatSandbox();
let sv = await jalankanServer(dir);
await sv.berhenti();
{
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const pkA = db.prepare("SELECT * FROM users WHERE username='pk_contoh'").get();
  db.prepare(`INSERT INTO users (username, password_hash, nama, peran, seksi, aktif, must_change_password, jabatan_fungsional)
    VALUES ('pk_kedua319', ?, 'PK Kedua Samaran', 'PK', 'UMUM', 1, 0, 'PK_MUDA')`)
    .run(pkA.password_hash);
  db.prepare(`INSERT INTO users (username, password_hash, nama, peran, seksi, aktif, must_change_password, jabatan_fungsional)
    VALUES ('pk_kosong319', ?, 'PK Kosong Samaran', 'PK', 'UMUM', 1, 0, 'PK_MUDA')`)
    .run(pkA.password_hash);
  const pkB = db.prepare("SELECT id FROM users WHERE username='pk_kedua319'").get();
  const kolomLitmas = db.prepare("SELECT name FROM pragma_table_info('litmas')").all().map(r => r.name);
  const tanamKlien = (nama, noreg, pkId) => {
    const mulai = new Date(); mulai.setDate(mulai.getDate() + 1); mulai.setMonth(mulai.getMonth() - 1);
    const info = db.prepare(`INSERT INTO klien
      (no_registrasi, no_register_lama, nama, kategori, jenis_program, pk_id, status, tgl_mulai, tgl_akhir)
      VALUES (?, ?, ?, 'Dewasa', 'PB', ?, 'Pembimbingan', ?, ?)`)
      .run(noreg, 'PB.' + noreg.slice(0, 4), nama, String(pkId), iso(mulai), geserHari(5));
    const kid = Number(info.lastInsertRowid);
    db.prepare(`INSERT INTO kedudukan_hukum
      (klien_id, tahap, jenis, program, tgl_mulai, tgl_akhir, pk_id, status)
      VALUES (?, 'PASCA_AJUDIKASI', 'Pembimbingan PB', 'PB', ?, ?, ?, 'Aktif')`)
      .run(String(kid), iso(mulai), geserHari(5), String(pkId));
    const kolom = ['klien_id', 'pk_id', 'status', 'deadline'];
    const nilai = [String(kid), String(pkId), 'Diproses', geserHari(1)];
    if (kolomLitmas.includes('jenis_litmas')) { kolom.push('jenis_litmas'); nilai.push('PB'); }
    if (kolomLitmas.includes('tgl_diterima')) { kolom.push('tgl_diterima'); nilai.push(geserHari(0)); }
    db.prepare(`INSERT INTO litmas (${kolom.join(',')}) VALUES (${kolom.map(() => '?').join(',')})`)
      .run(...nilai);
    return kid;
  };
  const kidA = tanamKlien('Andi Samaran319', '9001/DW/XII/2026', pkA.id);
  tanamKlien('Budi Samaran319', '9002/DW/XII/2026', pkB.id);
  db.prepare(`INSERT INTO klien (no_registrasi, nama, kategori, jenis_program, pk_id, status)
    VALUES ('9003/DW/XII/2026', 'Andi Samaran319 Putra', 'Dewasa', 'PB', ?, 'Registrasi')`)
    .run(String(pkA.id));
  db.prepare(`INSERT INTO tugas_pk (pk_id, klien_id, jenis_tugas, deadline, status)
    VALUES (?, ?, 'Litmas PB', ?, 'BARU')`).run(String(pkA.id), String(kidA), geserHari(1));
  db.close();
}
sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  const pk = await login(sv.base, 'pk_contoh', 'pk123');
  const pkB = await login(sv.base, 'pk_kedua319', 'pk123');
  const kepala = await login(sv.base, 'kepala', 'kepala123');
  cek('login Admin + PK A + PK B + Kepala sandbox',
    admin.ok && pk.ok && pkB.ok && kepala.ok);
  const H = (u) => ({ Cookie: u.cookie, 'Content-Type': 'application/json' });
  const tanya = async (u, body) => {
    const r = await fetch(sv.base + '/api/chatbot-mona', {
      method: 'POST', headers: u ? H(u) : { 'Content-Type': 'application/json' },
      body: JSON.stringify(body) });
    return { r, body: await r.json().catch(() => ({})) };
  };

  let x = await tanya(null, { cepat: 'tenggat', pesan: 'Litmas mendekati tenggat' });
  cek('tanpa login ditolak 401', x.r.status === 401, x.r.status);

  x = await tanya(pk, { cepat: 'tenggat', pesan: 'Litmas mendekati tenggat penandaunik319' });
  cek('PK A tenggat: angka cocok query (1 Litmas), nama A + dasar per hari ini',
    x.r.ok && /ada 1 Litmas/.test(x.body.jawaban || '')
    && (x.body.jawaban || '').includes('Andi Samaran319')
    && /Dasarnya dari Litmas berjalan/.test(x.body.jawaban || ''),
    JSON.stringify(x.body).slice(0, 300));
  cek('PK A TIDAK menerima data caseload PK B (kebocoran antar-PK)',
    !(x.body.jawaban || '').includes('Budi Samaran319'));

  x = await tanya(pkB, { cepat: 'tenggat', pesan: 'Litmas mendekati tenggat' });
  cek('PK B hanya melihat caseload-nya sendiri',
    (x.body.jawaban || '').includes('Budi Samaran319')
    && !(x.body.jawaban || '').includes('Andi Samaran319'),
    JSON.stringify(x.body).slice(0, 300));

  x = await tanya(pk, { cepat: 'wajlap', pesan: 'Wajib lapor hari ini & besok' });
  const jmlWajlap = [...(x.body.jawaban || '').matchAll(/: (\d+) klien/g)]
    .reduce((a, m) => a + Number(m[1]), 0);
  cek('PK A wajib lapor hari ini+besok total 1 klien sendiri (geser libur existing)',
    jmlWajlap === 1
    && (x.body.jawaban || '').includes('Andi Samaran319')
    && !(x.body.jawaban || '').includes('Budi Samaran319'),
    JSON.stringify(x.body).slice(0, 350));

  x = await tanya(pk, { cepat: 'beban', pesan: 'Ringkasan beban saya' });
  cek('PK A beban: Aktif 1, Litmas berjalan 1, tugas berikutnya tampil',
    /Klien Aktif Bimbingan: 1/.test(x.body.jawaban || '')
    && /Litmas berjalan: 1/.test(x.body.jawaban || '')
    && /Tugas berikutnya: Litmas PB untuk klien Andi Samaran319/.test(x.body.jawaban || ''),
    JSON.stringify(x.body).slice(0, 350));

  x = await tanya(pk, { cepat: 'pengakhiran', pesan: 'Pengakhiran terdekat' });
  cek('PK A pengakhiran: 1 klien, H-7 sudah jatuh tempo',
    /ada 1 klien/.test(x.body.jawaban || '')
    && /1 pemberitahuan H-7-nya sudah jatuh tempo/.test(x.body.jawaban || '')
    && (x.body.jawaban || '').includes('Andi Samaran319')
    && !(x.body.jawaban || '').includes('Budi Samaran319'),
    JSON.stringify(x.body).slice(0, 350));

  x = await tanya(kepala, { cepat: 'tenggat', pesan: 'Litmas mendekati tenggat' });
  cek('Kepala agregat Bapas: kedua nama samaran dalam haknya (data contoh seed ikut)',
    /ada \d+ Litmas/.test(x.body.jawaban || '')
    && (x.body.jawaban || '').includes('Andi Samaran319')
    && (x.body.jawaban || '').includes('Budi Samaran319'),
    JSON.stringify(x.body).slice(0, 350));

  permintaanLokal = [];
  x = await tanya(pk, { pesan: 'klien berjalan seluruhnya siapa aja?' });
  const keModel = permintaanLokal.join('\n');
  cek('bebas daftar klien dijawab model lokal hangat dari fakta server (v3.30)',
    x.r.ok && /terima kasih sudah bertanya/.test(x.body.jawaban || '')
    && keModel.includes('FAKTA DARI SISTEM')
    && keModel.includes('Andi Samaran319')
    && keModel.includes('Hanya pakai fakta'),
    JSON.stringify(x.body).slice(0, 250));
  cek('fakta ke model lokal TIDAK memuat caseload PK B',
    !keModel.includes('Budi Samaran319'));

  x = await tanya(pk, { pesan: 'klien berjalan siapa saja uji-karang319' });
  cek('angka karangan model dibuang, jawaban server persis tampil',
    !(x.body.jawaban || '').includes('999')
    && /Klien Aktif Bimbingan/.test(x.body.jawaban || '')
    && (x.body.jawaban || '').includes('Andi Samaran319'),
    JSON.stringify(x.body).slice(0, 300));

  x = await tanya(pk, { pesan: 'klien berjalan siapa saja uji-nama-karangan319' });
  cek('nama karangan model dibuang, jawaban server tampil',
    !(x.body.jawaban || '').includes('Zulkifli')
    && (x.body.jawaban || '').includes('Andi Samaran319')
    && !(x.body.jawaban || '').includes('Budi Samaran319'),
    JSON.stringify(x.body).slice(0, 300));

  x = await tanya(pk, { pesan: 'andi samaran319 wajib lapor kapan?' });
  cek('nama ambigu: pilihan server disebut, diminta memilih, tidak menebak',
    x.body.ambigu === true
    && /nama mirip/.test(x.body.jawaban || '')
    && (x.body.jawaban || '').includes('Andi Samaran319 Putra')
    && /maksud yang mana/.test(x.body.jawaban || '') && !(x.body.jawaban || '').includes('Bapak/Ibu')
    && !(x.body.jawaban || '').includes('Budi Samaran319'),
    JSON.stringify(x.body).slice(0, 400));

  x = await tanya(pk, { pesan: 'andi samaran319 putra wajib lapor kapan?' });
  cek('satu nama jelas dijawab khusus dari fakta server',
    (x.body.jawaban || '').includes('Untuk klien Andi Samaran319 Putra')
    && /Belum Aktif Bimbingan/.test(x.body.jawaban || ''),
    JSON.stringify(x.body).slice(0, 350));

  const pkKosong = await login(sv.base, 'pk_kosong319', 'pk123');
  x = await tanya(pkKosong, { cepat: 'tenggat', pesan: 'Litmas mendekati tenggat' });
  cek('data kosong dijawab jujur tidak ada data, bukan error/tebakan',
    x.r.ok && /tidak ada data Litmas/.test(x.body.jawaban || '')
    && /hak akses/.test(x.body.jawaban || '') && !(x.body.jawaban || '').includes('Bapak/Ibu')
    && !(x.body.jawaban || '').includes('Samaran319'),
    JSON.stringify(x.body).slice(0, 350));

  x = await tanya(pk, { pesan: 'apakah klien ini layak PB menurut pasal?' });
  cek('nasihat hukum ditolak sopan tanpa fakta karangan',
    /tidak berani ikut menilai/.test(x.body.jawaban || '')
    && /pejabat berwenang/.test(x.body.jawaban || '')
    && !(x.body.jawaban || '').includes('Samaran319'),
    JSON.stringify(x.body).slice(0, 300));

  x = await tanya(pk, { pesan: 'halo mona' });
  cek('sapaan dijawab ramah + lingkup sapaan',
    x.body.lingkup === 'sapaan' && /Halo juga/.test(x.body.jawaban || '')
    && /wajib lapor/.test(x.body.jawaban || ''),
    JSON.stringify(x.body).slice(0, 250));

  await fetch(sv.base + '/api/admin-ai/pengaturan', { method: 'PUT', headers: H(admin),
    body: JSON.stringify({ penyedia: 'google',
      google_api_key: 'AQ.uji-v319-samaran-bukan-key-asli-1234567890',
      konfirmasi_google: true }) });
  hitGoogle = 0;
  x = await tanya(pk, { pesan: 'siapa wajib lapor besok?' });
  cek('penyedia Google aktif pun Mona tetap lokal, Google tidak dipanggil',
    x.r.ok && hitGoogle === 0, 'hitGoogle=' + hitGoogle);

  await fetch(sv.base + '/api/admin-ai/pengaturan', { method: 'PUT', headers: H(admin),
    body: JSON.stringify({ aktif: false }) });
  x = await tanya(pk, { cepat: 'tenggat', pesan: 'Litmas mendekati tenggat' });
  cek('saklar AI mati: Mona jujur tidak tersedia + format data cadangan (v3.21)',
    x.r.ok && x.body.tersedia === false
    && /sedang tidak tersedia/.test(x.body.jawaban || '')
    && (x.body.jawaban || '').includes('Andi Samaran319')
    && !(x.body.jawaban || '').includes('Budi Samaran319'),
    JSON.stringify(x.body).slice(0, 300));
  await fetch(sv.base + '/api/admin-ai/pengaturan', { method: 'PUT', headers: H(admin),
    body: JSON.stringify({ aktif: true }) });

  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'), { readOnly: true });
  const logMona = db.prepare(
    "SELECT status, penyedia FROM ai_log WHERE permukaan='chatbot-mona'").all();
  const auditBocor = db.prepare(
    "SELECT COUNT(*) c FROM audit_log WHERE detail LIKE '%penandaunik319%'").get().c;
  const aktivitasBocor = db.prepare(
    "SELECT COUNT(*) c FROM aktivitas WHERE detail LIKE '%penandaunik319%'").get().c;
  cek('ai_log chatbot-mona tercatat penyedia lokal tanpa isi chat/audit',
    logMona.length >= 10
    && logMona.every(l => l.penyedia === 'lokal')
    && logMona.some(l => l.status === 'BERHASIL_SERVER')
    && logMona.some(l => l.status === 'BERHASIL')
    && logMona.some(l => l.status === 'DILUAR_LINGKUP')
    && logMona.some(l => l.status === 'AMBIGU')
    && auditBocor === 0 && aktivitasBocor === 0,
    JSON.stringify({ jml: logMona.length, status: logMona.map(l => l.status),
      penyedia: [...new Set(logMona.map(l => l.penyedia))], auditBocor, aktivitasBocor }));
  db.close();
} finally { await sv.berhenti(); stubLokal.close(); stubGoogle.close(); }

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
