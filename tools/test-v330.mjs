// Uji v3.30 — Mona maksimal (Fayhsa 24 Des 2026 01:30 WIB:
// chatbot belum maksimal, kalimat cadangan frontend).
// Panduan cara pakai + klien spesifik + data dijawab server
// seketika tanpa menunggu model dingin; model hanya menyusun
// kalimat bila sudah hangat (batas 45 detik); pemanasan latar
// start + panel dibuka; sebab gagal frontend dibedakan;
// Coba lagi mengulang pertanyaan terakhir persis.
// Sandbox database samaran, model TIDAK terpasang (membuktikan
// jawaban tetap datang), tanpa Playwright.
// Jalankan: node tools/test-v330.mjs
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
const srv = readFileSync('server.js', 'utf8');
const libLokal = readFileSync('lib/ai-lokal-v310.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js', 'lib/chatbot-mona-v319.js', 'lib/ai-lokal-v310.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.30 satu sumber',
  app.includes("const APP_VERSION = 'v3.45';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.30 sesudah v3.29 + aturan hidup',
  arsip.indexOf('## Definisi v3.30') > arsip.indexOf('## Definisi v3.29')
  && agents.includes('Mona maksimal, tidak jatuh ke cadangan generik (v3.30'));

console.log('== Klasifikasi pertanyaan wajar Bapas (unit) ==');
const requireCjs = createRequire(import.meta.url);
const mona = requireCjs(path.join(akar, 'lib', 'chatbot-mona-v319.js'));
const kasus = [
  ['bagaimana cara registrasi klien baru?', 'panduan-registrasi'],
  ['cara buat Litmas bagaimana?', 'panduan-litmas'],
  ['deadline Litmas saya kapan?', 'tenggat'],
  ['berapa jumlah klien aktif saya?', 'beban'],
  ['cara ambil nomor sprint', 'panduan-sprint'],
  ['cara asesmen RRI', 'panduan-asesmen'],
  ['siapa PK klien Budi Santoso?', 'klien-spesifik'],
  ['menu Admin API untuk apa?', 'panduan-admin-api'],
  ['wajib lapor bagaimana caranya?', 'panduan-wajlap'],
  ['Sidang TPP bagaimana alurnya?', 'panduan-sidang-tpp'],
  ['anev itu apa dan bagaimana?', 'panduan-anev'],
  ['cara kirim kritik dan saran', 'panduan-kritik'],
  ['halo Mona', 'sapaan'],
  ['klien wajib lapor besok siapa saja?', 'wajlap'],
  ['apakah klien ini layak PB menurut pasal?', null],
];
for (const [q, harap] of kasus) {
  cek(`klasifikasi "${q}" -> ${harap}`, mona.klasifikasikanMonaV319(q) === harap,
    mona.klasifikasikanMonaV319(q));
}
cek('semua panduan punya jawaban ramah + menu terkait',
  ['panduan-registrasi', 'panduan-litmas', 'panduan-sprint', 'panduan-asesmen',
    'panduan-admin-api', 'panduan-wajlap', 'panduan-sidang-tpp', 'panduan-anev',
    'panduan-kritik'].every(k => {
      const j = mona.jawabanPanduanMonaV330(k) || '';
      return j.startsWith('Baik, Bapak/Ibu.') && j.length > 150 && mona.LINGKUP_MONA_V319.includes(k);
    }));

console.log('== Jalur model hangat + pemanasan + frontend (statis) ==');
cek('model hanya bila siap + antrean kosong, batas 120 detik v3.42, selain itu jawaban server + panaskan',
  srv.includes("statusModel.keadaan !== 'siap' || statusModel.antrean > 0")
  && srv.includes('panaskanAiLokalV330()')
  && srv.includes('{ batasMs: 120000, signal: pengendaliBatal.signal }')
  && !srv.includes('tanyaPesanAiLokalV319(\n      chatbotMonaV319.bangunPesanMonaV319(pesan, hasilFakta.fakta, sapaan),\n      { batasMs: 300000'));
cek('pemanasan latar: fungsi lib + endpoint auth + server start + panel dibuka',
  libLokal.includes('function panaskanAiLokalV330()')
  && srv.includes("app.post('/api/chatbot-mona/panaskan', requireAuth")
  && srv.includes('aiLokalV310.panaskanAiLokalV330()')
  && app.includes("api('/api/chatbot-mona/panaskan'"));
cek('frontend batas 6 menit v3.42 + sebab dibedakan + coba lagi persis tanpa duplikat',
  app.includes('timeoutMs: 360000,')
  && app.includes('jawabanku terlalu lama datang')
  && app.includes('sesimu berakhir')
  && app.includes('sambungan ke server terputus')
  && app.includes('MONA_V319.terakhir = { cepat:')
  && app.includes('kirimMonaV319(t.cepat, t.labelCepat, { pesan: t.pesan })')
  && !app.includes('saya belum bisa menjawab pertanyaan itu saat ini'));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v330-'));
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
  const port = 37150 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v330-sandbox' };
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

console.log('== Sandbox: model tidak terpasang, jawaban tetap datang seketika ==');
const dir = buatSandbox();
let sv = await jalankanServer(dir);
await sv.berhenti();
{
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const pkA = db.prepare("SELECT * FROM users WHERE username='pk_contoh'").get();
  db.prepare(`INSERT INTO users (username, password_hash, nama, peran, seksi, aktif, must_change_password, jabatan_fungsional)
    VALUES ('pk_kedua330', ?, 'PK Kedua Samaran330', 'PK', 'UMUM', 1, 0, 'PK_MUDA')`)
    .run(pkA.password_hash);
  const pkB = db.prepare("SELECT id FROM users WHERE username='pk_kedua330'").get();
  const tanam = (nama, noreg, pkId) => {
    const mulai = new Date(); mulai.setDate(mulai.getDate() + 1); mulai.setMonth(mulai.getMonth() - 1);
    const info = db.prepare(`INSERT INTO klien
      (no_registrasi, no_register_lama, nama, kategori, jenis_program, pk_id, status, tgl_mulai, tgl_akhir)
      VALUES (?, ?, ?, 'Dewasa', 'PB', ?, 'Pembimbingan', ?, ?)`)
      .run(noreg, 'PB.' + noreg.slice(0, 4), nama, String(pkId), iso(mulai), geserHari(60));
    const kid = Number(info.lastInsertRowid);
    db.prepare(`INSERT INTO kedudukan_hukum
      (klien_id, tahap, jenis, program, tgl_mulai, tgl_akhir, pk_id, status)
      VALUES (?, 'PASCA_AJUDIKASI', 'Pembimbingan PB', 'PB', ?, ?, ?, 'Aktif')`)
      .run(String(kid), iso(mulai), geserHari(60), String(pkId));
  };
  const kidAndi = (() => { tanam('Andi Samaran330', '9201/DW/XII/2026', pkA.id);
    return db.prepare("SELECT id FROM klien WHERE nama='Andi Samaran330'").get().id; })();
  const kidBudi = (() => { tanam('Budi Samaran330', '9202/DW/XII/2026', pkB.id);
    return db.prepare("SELECT id FROM klien WHERE nama='Budi Samaran330'").get().id; })();
  db.prepare(`INSERT INTO jadwal (klien_id, jenis, tanggal, keterangan, status, created_by)
    VALUES (?, 'Wajib Lapor', ?, 'Uji v3.30', 'Hadir', ?)`).run(String(kidAndi), geserHari(0), String(pkA.id));
  db.prepare(`INSERT INTO jadwal (klien_id, jenis, tanggal, keterangan, status, created_by)
    VALUES (?, 'Wajib Lapor', ?, 'Uji v3.30', 'Terjadwal', ?)`).run(String(kidBudi), geserHari(0), String(pkB.id));
  db.close();
}
sv = await jalankanServer(dir);
try {
  const pk = await login(sv.base, 'pk_contoh', 'pk123');
  cek('login PK sandbox', pk.ok);
  const tanya = async (pesan) => {
    const mulai = Date.now();
    const r = await fetch(sv.base + '/api/chatbot-mona', {
      method: 'POST',
      headers: { Cookie: pk.cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ pesan }) });
    return { r, body: await r.json().catch(() => ({})), ms: Date.now() - mulai };
  };
  for (const [q, lingkup, kata] of [
    ['bagaimana cara registrasi klien baru?', 'panduan-registrasi', 'Wizard Registrasi'],
    ['cara buat Litmas bagaimana?', 'panduan-litmas', 'Tugas Saya'],
    ['cara ambil nomor sprint', 'panduan-sprint', 'Ambil Nomor Sprint'],
    ['cara asesmen RRI', 'panduan-asesmen', 'RRI'],
    ['menu Admin API untuk apa?', 'panduan-admin-api', 'Admin TU'],
    ['wajib lapor bagaimana caranya?', 'panduan-wajlap', 'Agenda'],
    ['Sidang TPP bagaimana alurnya?', 'panduan-sidang-tpp', 'Operator TPP'],
    ['anev itu apa dan bagaimana?', 'panduan-anev', 'Layak'],
    ['cara kirim kritik dan saran', 'panduan-kritik', 'Kritik & Saran'],
    ['halo Mona', 'sapaan', 'Mona'],
    ['berapa jumlah klien aktif saya?', 'beban', 'Aktif Bimbingan'],
  ]) {
    const x = await tanya(q);
    cek(`"${q}" terjawab ${lingkup} seketika tanpa model`,
      x.r.ok && x.body.lingkup === lingkup && (x.body.jawaban || '').includes(kata)
      && x.ms < 10000,
      JSON.stringify(x.body).slice(0, 300) + ' ms=' + x.ms);
  }
  let x = await tanya('siapa PK klien Andi Samaran330?');
  cek('klien spesifik caseload sendiri: nama PK dari data server',
    x.body.lingkup === 'klien-spesifik'
    && (x.body.jawaban || '').includes('Andi Samaran330')
    && (x.body.jawaban || '').includes('PK penanggung jawabnya'),
    JSON.stringify(x.body).slice(0, 350));
  x = await tanya('siapa PK klien Budi Samaran330?');
  cek('klien PK lain tidak bocor (jujur tidak ditemukan untuk hak akses ini)',
    x.body.lingkup === 'klien-spesifik'
    && !(x.body.jawaban || '').includes('PK Kedua Samaran330')
    && (x.body.jawaban || '').includes('tidak aku temukan'),
    JSON.stringify(x.body).slice(0, 350));
  x = await tanya('wajib lapor hari ini mona');
  cek('pertanyaan persis Fayhsa "wajib lapor hari ini mona": daftar hari ini caseload sendiri + status, tanpa model',
    x.r.ok && x.body.lingkup === 'wajlap'
    && JSON.stringify(x.body).includes('Andi Samaran330')
    && JSON.stringify(x.body).includes('Sudah hadir')
    && !JSON.stringify(x.body).includes('Budi Samaran330')
    && x.ms < 10000,
    JSON.stringify(x.body).slice(0, 400) + ' ms=' + x.ms);
  for (const q of ['siapa wajib lapor hari ini', 'wajib lapor besok', 'wajib lapor minggu ini']) {
    const y = await tanya(q);
    cek(`varian "${q}" terjawab jujur tanpa cadangan generik`,
      y.r.ok && ['wajlap', 'wajlap-minggu'].includes(y.body.lingkup)
      && (y.body.jawaban || '').length > 30
      && !JSON.stringify(y.body).includes('Budi Samaran330'),
      JSON.stringify(y.body).slice(0, 300));
  }
  const rPanaskan = await fetch(sv.base + '/api/chatbot-mona/panaskan', {
    method: 'POST', headers: { Cookie: pk.cookie, 'Content-Type': 'application/json' }, body: '{}' });
  cek('endpoint panaskan auth menjawab ok tanpa data', rPanaskan.ok);
  const rTanpa = await fetch(sv.base + '/api/chatbot-mona/panaskan', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  cek('endpoint panaskan tanpa login 401', rTanpa.status === 401, rTanpa.status);
} finally {
  await sv.berhenti();
}

console.log(`\nv3.30: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
