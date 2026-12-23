// Uji v3.21 — chatbot Mona (Fayhsa 23 Des 2026: tombol bulat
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
// Jalankan: node tools/test-v321.mjs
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
for (const p of ['public/app.js', 'server.js', 'lib/chatbot-mona-v319.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.21 satu sumber',
  app.includes("const APP_VERSION = 'v3.22';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.21 sesudah v3.20 + aturan hidup perluasan Mona',
  arsip.indexOf('## Definisi v3.21') > arsip.indexOf('## Definisi v3.20')
  && agents.includes('Perluasan + perapihan Mona (v3.21')
  && agents.includes('sessionStorage berkunci per user login'));

console.log('== Klasifikasi lingkup baru (unit) ==');
const requireCjs = createRequire(import.meta.url);
const mona = requireCjs(path.join(akar, 'lib', 'chatbot-mona-v319.js'));
cek('klien berjalan/litmas berjalan/anak-dewasa/wajlap minggu terklasifikasi',
  mona.klasifikasikanMonaV319('klien berjalan seluruhnya siapa aja') === 'klien-berjalan'
  && mona.klasifikasikanMonaV319('daftar klien saya') === 'klien-berjalan'
  && mona.klasifikasikanMonaV319('litmas berjalan saya siapa saja') === 'litmas-berjalan'
  && mona.klasifikasikanMonaV319('klien anak dan dewasa saya berapa') === 'anak-dewasa'
  && mona.klasifikasikanMonaV319('wajib lapor minggu ini siapa saja') === 'wajlap-minggu'
  && mona.klasifikasikanMonaV319('berapa klien aktif saya?') === 'beban'
  && mona.klasifikasikanMonaV319('litmas saya yang mendekati tenggat apa saja?') === 'tenggat'
  && mona.klasifikasikanMonaV319('apakah klien ini layak PB menurut pasal?') === null
  && ['klien-berjalan', 'litmas-berjalan', 'anak-dewasa', 'wajlap-minggu']
    .every(k => mona.LINGKUP_MONA_V319.includes(k)));

console.log('== UI tabel/logo/transisi/chatbox/avatar/simpanan (statis) ==');
cek('tabel manis: render textContent ter-escape, kepala navy-emas, membulat, HP aman',
  app.includes('function monaTabelV321(tabel)')
  && app.includes('td.textContent = String(sel')
  && app.includes('th.textContent = String(k')
  && !app.includes('mona-tabel-bungkus\';\n  bungkus.innerHTML')
  && css.includes('.mona-tabel th{background:linear-gradient(145deg,var(--navy-3),var(--navy))')
  && css.includes('.mona-tabel-bungkus{margin-top:8px;border-radius:16px;overflow-x:auto')
  && css.includes('.mona-tabel tbody tr:nth-child(even) td')
  && css.includes('html[data-tema="gelap"] .mona-tabel'));
cek('logo Mona lebih terang di lingkaran krem emas, logo asli',
  css.includes('.mona-tombol img{width:36px')
  && css.includes('radial-gradient(circle at 35% 30%,#FFF9E8,#F6E7BC')
  && idx.includes('class="mona-avatar"><img src="logo-mark.svg"'));
cek('transisi minimize/memunculkan halus ±300ms + reduced-motion',
  app.includes("jendela.classList.add('mona-terbuka')")
  && app.includes("jendela.classList.add('mona-menutup')")
  && css.includes('.mona-jendela.mona-terbuka{opacity:1;transform:translateY(0) scale(1)}')
  && css.includes('transition:opacity .3s cubic-bezier(.2,.7,.3,1),transform .3s')
  && css.includes('transform-origin:bottom right')
  && css.includes('@media(prefers-reduced-motion:reduce)'));
cek('chatbox/balon lebih membulat lembut',
  css.includes('border-radius:28px')
  && css.includes('.mona-balon{padding:10px 14px;border-radius:22px'));
cek('avatar user foto profil existing + fallback inisial pastel',
  app.includes('mona-avatar mona-avatar-saya')
  && app.includes('ME.foto_url')
  && app.includes("img.addEventListener('error'")
  && app.includes('initials(ME && ME.nama)')
  && css.includes('.mona-avatar-saya{background:linear-gradient(145deg,#2A4A7F,var(--navy))')
  && css.includes('.mona-avatar-saya img{width:100%;height:100%;object-fit:cover'));
cek('percakapan sessionStorage per user, maks 60, hilang saat logout',
  app.includes("const MONA_SIMPAN_AWALAN_V321 = 'mona-v321-';")
  && app.includes('sessionStorage.setItem(kunci')
  && app.includes('sessionStorage.getItem(kunci)')
  && app.includes('MONA_SIMPAN_MAKS_V321 = 60')
  && app.includes('function monaHapusPercakapanV321()')
  && app.includes('monaHapusPercakapanV321(); } catch (e) { /* v3.21 */ }')
  && !/mona-v321[\s\S]{0,200}localStorage/.test(app));
cek('tombol cepat baru klien berjalan + wajlap minggu di markup',
  idx.includes('data-mona-cepat="klien-berjalan"')
  && idx.includes('data-mona-cepat="wajlap-minggu"'));
cek('default bebas=AI (penenang), cepat=format data tanpa penenang',
  app.includes('if (!cepat) {')
  && srv.includes('pertanyaan bebas diketik user dijawab AI lokal')
  && srv.includes('format data server sebagai cadangan')
  && srv.includes('model tidak')
  && libMona.includes('tabel daftarnya ditampilkan sistem'));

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
      if (semua.includes('uji-karang321')) {
        hasil = 'Ada 999 Litmas yang mendekati tenggat, Bapak/Ibu.';
      }
      if (semua.includes('uji-nama-karangan321')) {
        hasil = 'Baik, Bapak/Ibu, klien Zulkifli Karangan321 wajib lapor besok.';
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
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v321-'));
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

console.log('== Sandbox v3.21: data samaran dua PK ==');
const dir = buatSandbox();
let sv = await jalankanServer(dir);
await sv.berhenti();
{
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const pkA = db.prepare("SELECT * FROM users WHERE username='pk_contoh'").get();
  db.prepare(`INSERT INTO users (username, password_hash, nama, peran, seksi, aktif, must_change_password, jabatan_fungsional)
    VALUES ('pk_kedua321', ?, 'PK Kedua Samaran', 'PK', 'UMUM', 1, 0, 'PK_MUDA')`)
    .run(pkA.password_hash);
  db.prepare(`INSERT INTO users (username, password_hash, nama, peran, seksi, aktif, must_change_password, jabatan_fungsional)
    VALUES ('pk_kosong321', ?, 'PK Kosong Samaran', 'PK', 'UMUM', 1, 0, 'PK_MUDA')`)
    .run(pkA.password_hash);
  const pkB = db.prepare("SELECT id FROM users WHERE username='pk_kedua321'").get();
  const kolomLitmas = db.prepare("SELECT name FROM pragma_table_info('litmas')").all().map(r => r.name);
  const tanamKlien = (nama, noreg, pkId, kategori = 'Dewasa') => {
    const mulai = new Date(); mulai.setDate(mulai.getDate() + 1); mulai.setMonth(mulai.getMonth() - 1);
    const info = db.prepare(`INSERT INTO klien
      (no_registrasi, no_register_lama, nama, kategori, jenis_program, pk_id, status, tgl_mulai, tgl_akhir)
      VALUES (?, ?, ?, ?, 'PB', ?, 'Pembimbingan', ?, ?)`)
      .run(noreg, 'PB.' + noreg.slice(0, 4), nama, kategori, String(pkId), iso(mulai), geserHari(5));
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
  tanamKlien('Andi Samaran321', '9101/DW/XII/2026', pkA.id);
  tanamKlien('<b>Citra</b> Samaran321', '9102/AN/XII/2026', pkA.id, 'Anak');
  tanamKlien('Budi Samaran321', '9103/DW/XII/2026', pkB.id);
  db.close();
}
sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  const pk = await login(sv.base, 'pk_contoh', 'pk123');
  const pkB = await login(sv.base, 'pk_kedua321', 'pk123');
  cek('login Admin + PK A + PK B sandbox', admin.ok && pk.ok && pkB.ok);
  const H = (u) => ({ Cookie: u.cookie, 'Content-Type': 'application/json' });
  const tanya = async (u, body) => {
    const r = await fetch(sv.base + '/api/chatbot-mona', {
      method: 'POST', headers: u ? H(u) : { 'Content-Type': 'application/json' },
      body: JSON.stringify(body) });
    return { r, body: await r.json().catch(() => ({})) };
  };
  const tabelTeks = (b) => JSON.stringify(b.tabel || {});

  let x = await tanya(null, { cepat: 'klien-berjalan', pesan: 'Klien berjalan saya' });
  cek('tanpa login ditolak 401', x.r.status === 401, x.r.status);

  permintaanLokal = [];
  x = await tanya(pk, { cepat: 'klien-berjalan', pesan: 'Klien berjalan saya penandaunik321' });
  cek('cepat klien berjalan: format data + tabel server, tanpa model',
    x.r.ok && x.body.lingkup === 'klien-berjalan'
    && permintaanLokal.length === 0
    && x.body.tabel && x.body.tabel.kolom.join('|') === 'Nama klien|No. Registrasi|Kategori|Program'
    && tabelTeks(x.body).includes('Andi Samaran321')
    && tabelTeks(x.body).includes('9101/DW/XII/2026')
    && /Daftar Klien/.test(x.body.penutup || ''),
    JSON.stringify(x.body).slice(0, 400));
  cek('klien berjalan PK A tidak bocor caseload PK B + nama HTML apa adanya di data (render textContent)',
    !tabelTeks(x.body).includes('Budi Samaran321')
    && !(x.body.jawaban || '').includes('Budi Samaran321')
    && tabelTeks(x.body).includes('<b>Citra</b> Samaran321'));

  x = await tanya(pkB, { cepat: 'klien-berjalan', pesan: 'Klien berjalan saya' });
  cek('klien berjalan PK B hanya caseload-nya (kebocoran dua arah)',
    tabelTeks(x.body).includes('Budi Samaran321')
    && !tabelTeks(x.body).includes('Andi Samaran321')
    && !tabelTeks(x.body).includes('Citra'),
    JSON.stringify(x.body).slice(0, 350));

  permintaanLokal = [];
  x = await tanya(pk, { pesan: 'klien berjalan seluruhnya siapa aja' });
  const keModel = permintaanLokal.join('\n');
  cek('bebas klien berjalan dijawab AI lokal + tabel server tetap terlampir',
    x.r.ok && x.body.lingkup === 'klien-berjalan'
    && /terima kasih sudah bertanya/.test(x.body.jawaban || '')
    && keModel.includes('FAKTA DARI SISTEM')
    && keModel.includes('Andi Samaran321')
    && !keModel.includes('Budi Samaran321')
    && tabelTeks(x.body).includes('Andi Samaran321')
    && !tabelTeks(x.body).includes('Budi Samaran321'),
    JSON.stringify(x.body).slice(0, 400));

  x = await tanya(pk, { pesan: 'litmas berjalan saya siapa saja' });
  cek('bebas litmas berjalan: lingkup + tabel jenis/tenggat, tanpa PK B',
    x.body.lingkup === 'litmas-berjalan'
    && x.body.tabel && x.body.tabel.kolom.join('|') === 'Klien|Jenis Litmas|Tenggat'
    && tabelTeks(x.body).includes('Andi Samaran321')
    && !tabelTeks(x.body).includes('Budi Samaran321'),
    JSON.stringify(x.body).slice(0, 400));

  x = await tanya(pk, { pesan: 'klien anak dan dewasa saya berapa' });
  cek('anak-dewasa: angka cocok data samaran (Anak aktif 1, Dewasa aktif 1) + tabel',
    x.body.lingkup === 'anak-dewasa'
    && x.body.tabel && JSON.stringify(x.body.tabel.baris).includes('["Anak","1"')
    && JSON.stringify(x.body.tabel.baris).includes('["Dewasa","1"'),
    JSON.stringify(x.body).slice(0, 400));

  x = await tanya(pk, { cepat: 'wajlap-minggu', pesan: 'Wajib lapor minggu ini' });
  cek('wajlap minggu ini: tabel nama+tanggal caseload sendiri, tanpa PK B',
    x.body.lingkup === 'wajlap-minggu'
    && x.body.tabel && tabelTeks(x.body).includes('Andi Samaran321')
    && !tabelTeks(x.body).includes('Budi Samaran321'),
    JSON.stringify(x.body).slice(0, 400));

  x = await tanya(pk, { pesan: 'klien berjalan siapa aja uji-karang321' });
  cek('karangan model dibuang, jawaban+tabel server tampil',
    !(x.body.jawaban || '').includes('999')
    && tabelTeks(x.body).includes('Andi Samaran321'),
    JSON.stringify(x.body).slice(0, 350));

  const pkKosong = await login(sv.base, 'pk_kosong321', 'pk123');
  x = await tanya(pkKosong, { cepat: 'klien-berjalan', pesan: 'Klien berjalan saya' });
  cek('data kosong jujur tidak ada data, tanpa tabel/nama orang lain',
    x.r.ok && /tidak ada data klien Aktif Bimbingan/.test(x.body.jawaban || '')
    && !x.body.tabel
    && !(x.body.jawaban || '').includes('Samaran321'),
    JSON.stringify(x.body).slice(0, 350));

  await fetch(sv.base + '/api/admin-ai/pengaturan', { method: 'PUT', headers: H(admin),
    body: JSON.stringify({ penyedia: 'google', google_api_key: 'samaran321', konfirmasi_google: true }) });
  hitGoogle = 0;
  x = await tanya(pk, { pesan: 'klien berjalan seluruhnya siapa aja' });
  cek('penyedia Google aktif pun Mona tetap lokal, Google tidak dipanggil',
    x.r.ok && hitGoogle === 0, 'hitGoogle=' + hitGoogle);

  await fetch(sv.base + '/api/admin-ai/pengaturan', { method: 'PUT', headers: H(admin),
    body: JSON.stringify({ aktif: false }) });
  x = await tanya(pk, { pesan: 'klien berjalan seluruhnya siapa aja' });
  cek('saklar mati pertanyaan bebas: jujur tidak tersedia + format data cadangan + tabel',
    x.r.ok && x.body.tersedia === false
    && /sedang tidak tersedia/.test(x.body.jawaban || '')
    && tabelTeks(x.body).includes('Andi Samaran321')
    && !tabelTeks(x.body).includes('Budi Samaran321'),
    JSON.stringify(x.body).slice(0, 400));
  await fetch(sv.base + '/api/admin-ai/pengaturan', { method: 'PUT', headers: H(admin),
    body: JSON.stringify({ aktif: true }) });

  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'), { readOnly: true });
  const logMona = db.prepare(
    "SELECT status, penyedia FROM ai_log WHERE permukaan='chatbot-mona'").all();
  const auditBocor = db.prepare(
    "SELECT COUNT(*) c FROM audit_log WHERE detail LIKE '%penandaunik321%'").get().c;
  const aktivitasBocor = db.prepare(
    "SELECT COUNT(*) c FROM aktivitas WHERE detail LIKE '%penandaunik321%'").get().c;
  cek('ai_log chatbot-mona penyedia lokal tanpa isi chat/audit',
    logMona.length >= 8
    && logMona.every(l => l.penyedia === 'lokal')
    && auditBocor === 0 && aktivitasBocor === 0,
    JSON.stringify({ jml: logMona.length, auditBocor, aktivitasBocor }));
  db.close();
} finally { await sv.berhenti(); stubLokal.close(); stubGoogle.close(); }

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
