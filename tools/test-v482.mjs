// v4.82 — menu Anev Mobile (Fayhsa 31 Des 2026 00:40 WIB):
// antrean Ditugaskan ke Saya + Menunggu Pemeriksa + Litmas
// Saya, klaim/terima, baca/unduh draft, chat + unggah/unduh
// lampiran, putusan Layak / Perlu Perbaikan. Gerbang server
// sama persis web (handler bersama), hasil mutlak pemeriksa.
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync, writeFileSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama
    + (ok ? '' : ' ' + String(info).slice(0, 500))); };
const tidur = ms => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const mobileApp = readFileSync('../monalisa-mobile/App.js', 'utf8');
const mobileApi = readFileSync('../monalisa-mobile/src/api.js', 'utf8');
try { execFileSync('node', ['--check', 'server.js'],
  { stdio: 'pipe' }); cek('node --check server.js', true); }
catch { cek('node --check server.js', false); }
cek('APP_VERSION v4.84', app.includes("APP_VERSION = 'v4.86'"));
cek('server antrean+klaim+putusan Mobile handler bersama web',
  server.includes("'/api/mobile/v1/anev/antrean'")
  && server.includes("'/api/mobile/v1/anev/:id/klaim'")
  && server.includes("'/api/mobile/v1/anev/:id/putusan'")
  && server.includes('klaimAnevHandlerV482')
  && server.includes('putusanAnevHandlerV482'));
cek('riwayat versi draft dipertahankan web+mobile',
  server.includes('riwayat versi draft dipertahankan')
  && !server.includes('Satu file aktif: baris draft lama dihapus')
  && mobileApp.includes('(terakhir)'));
cek('mobile tab Anev + antrean + putusan + lampiran',
  mobileApp.includes("['anev', 'shield-checkmark', 'Anev']")
  && mobileApp.includes('function TabAnev')
  && mobileApp.includes('Chat Anev & Lampiran')
  && mobileApp.includes('menu anev mobile')
  && mobileApi.includes('ambilAntreanAnev')
  && mobileApi.includes('putuskanAnev'));

// --- Integrasi sandbox generik ---
const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v482-'));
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
symlinkSync(path.join(akar, 'node_modules'),
  path.join(dir, 'node_modules'));
async function jalankan() {
  const port = 33482 + Math.floor(Math.random() * 300);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v481-sandbox' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_AI_EXE; delete env.MONALISA_AI_MODEL;
  delete env.MONALISA_AI_URL; delete env.FONNTE_TOKEN;
  const anak = spawn('node', ['server.js'],
    { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = ''; anak.stdout.on('data', d => { log += d; });
  anak.stderr.on('data', d => { log += d; });
  const base = `http://localhost:${port}`;
  for (let i = 0; i < 160; i++) {
    if (anak.exitCode !== null)
      throw new Error('server mati ' + log.slice(-1500));
    try { const r = await fetch(base + '/'); if (r.ok) break; }
    catch {}
    await tidur(500);
  }
  await tidur(300);
  return { base, port, anak, log: () => log, async berhenti() {
    anak.kill('SIGTERM');
    const b = Date.now() + 10000;
    while (anak.exitCode === null && Date.now() < b) await tidur(200);
    if (anak.exitCode === null) anak.kill('SIGKILL');
  } };
}
const geser = (hari) => {
  const d = new Date(); d.setDate(d.getDate() + hari);
  return d.toLocaleDateString('en-CA');
};

let sv = await jalankan();
try {
  await sv.berhenti();
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const pk = db.prepare(
    "SELECT * FROM users WHERE username='pk_contoh'").get();
  cek('seed PK contoh ada', !!pk);
  db.prepare("UPDATE users SET must_change_password=0,"
    + " jabatan_fungsional='PK_MUDA' WHERE id=?").run(pk.id);
  const buatUser = (u, nama, jenjang) => Number(db.prepare(
    `INSERT INTO users (username,password_hash,nama,peran,seksi,
       aktif,must_change_password,jabatan_fungsional)
     VALUES (?,?,?,'PK','UMUM',1,0,?)`)
    .run(u, pk.password_hash, nama, jenjang).lastInsertRowid);
  const pemeriksaId = buatUser('pk_anev482', 'Pemeriksa482', 'PK_MUDA');
  const pertamaId = buatUser('pk_pertama482', 'Pertama482', 'PK_PERTAMA');
  const klienId = Number(db.prepare(`INSERT INTO klien
    (no_registrasi,nama,kategori,jenis_program,pk_id,status,
     tgl_mulai,tgl_akhir)
    VALUES ('0482/DW/I/2027','Klien482','Dewasa','PB',?,
     'Pembimbingan',?,?)`)
    .run(String(pk.id), geser(-60), geser(300)).lastInsertRowid);
  const litmasId = Number(db.prepare(`INSERT INTO litmas
    (klien_id,no_permintaan,deadline,pk_id,status,jenis_litmas)
    VALUES (?,'LIT-2027-482',?,?,'Selesai','PB')`)
    .run(klienId, geser(2), pk.id).lastInsertRowid);
  const tugasId = Number(db.prepare(`INSERT INTO tugas_pk
    (pk_id,klien_id,litmas_id,jenis_tugas,deadline,status)
    VALUES (?,?,?,'Litmas PB',?,'DIPROSES')`)
    .run(pk.id, klienId, litmasId, geser(2)).lastInsertRowid);
  writeFileSync(path.join(dir, 'uploads', 'draft482.pdf'),
    '%PDF-1.4\n% draft482\n');
  const draftId = Number(db.prepare(`INSERT INTO dokumen
      (klien_id,litmas_id,jenis,nama_asli,nama_file,ukuran,
       mime,uploaded_by,versi)
    VALUES (?,?,'Laporan Litmas Draft','draft.pdf','draft482.pdf',
      100,'application/pdf',?,1)`)
    .run(klienId, litmasId, pk.id).lastInsertRowid);
  for (const jenis of ['Foto Wawancara Klien',
      'Surat Tugas Srikandi Kunjungan Klien',
      'Foto Penjamin',
      'Surat Tugas Srikandi Kunjungan Penjamin']) {
    db.prepare(`INSERT INTO dokumen (klien_id,litmas_id,jenis,
        nama_asli,nama_file,ukuran,mime,uploaded_by)
      VALUES (?,?,?,'bukti.pdf','bukti482.pdf',100,
        'application/pdf',?)`).run(klienId, litmasId, jenis, pk.id);
  }
  db.close();
  sv = await jalankan();
  const login = async (u) => {
    for (const pw of ['pk123', 'monalisa123']) {
      const r = await fetch(sv.base + '/api/mobile/v1/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: u, password: pw }) });
      const body = await r.json().catch(() => ({}));
      if (r.ok && body.akses_token) return body.akses_token;
    }
    return null;
  };
  const tokPenulis = await login('pk_contoh');
  const tokPemeriksa = await login('pk_anev482');
  const tokPertama = await login('pk_pertama482');
  cek('login Mobile penulis+pemeriksa+pertama',
    !!tokPenulis && !!tokPemeriksa && !!tokPertama);
  const panggil = async (tok, jalur, metode = 'GET', body) => {
    const r = await fetch(sv.base + jalur, { method: metode,
      headers: { Authorization: 'Bearer ' + tok,
        ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined });
    return { r, body: await r.json().catch(() => ({})) };
  };
  let x = await panggil(tokPemeriksa, '/api/mobile/v1/anev/antrean');
  cek('antrean pemeriksa: menunggu + draft + tugas chat',
    x.r.ok && x.body.adalah_pemeriksa_pool === true
    && (x.body.menunggu_pemeriksa || []).some(r =>
      r.litmas_id === litmasId && r.boleh_klaim === true
      && r.tugas_id === tugasId && r.draft
      && r.draft.id === draftId),
    JSON.stringify(x.body).slice(0, 400));
  x = await panggil(tokPenulis, '/api/mobile/v1/anev/antrean');
  cek('antrean penulis: Litmas Saya, tidak bisa klaim sendiri',
    x.r.ok && (x.body.litmas_saya || []).some(r =>
      r.litmas_id === litmasId && r.adalah_penulis === true)
    && !(x.body.menunggu_pemeriksa || []).some(r =>
      r.litmas_id === litmasId),
    JSON.stringify(x.body).slice(0, 400));
  x = await panggil(tokPertama, '/api/mobile/v1/anev/antrean');
  cek('PK Pertama bukan pool anev',
    x.r.ok && x.body.adalah_pemeriksa_pool === false
    && (x.body.menunggu_pemeriksa || []).length === 0);
  x = await panggil(tokPertama,
    '/api/mobile/v1/anev/' + litmasId + '/klaim', 'POST', {});
  cek('PK Pertama klaim ditolak 403', x.r.status === 403,
    JSON.stringify(x.body).slice(0, 200));
  x = await panggil(tokPenulis,
    '/api/mobile/v1/anev/' + litmasId + '/putusan', 'POST',
    { hasil: 'LAYAK_SIDANG' });
  cek('penulis putusan sendiri ditolak', !x.r.ok,
    JSON.stringify(x.body).slice(0, 200));
  x = await panggil(tokPemeriksa,
    '/api/mobile/v1/anev/' + litmasId + '/klaim', 'POST', {});
  cek('pemeriksa klaim dari antrean Mobile', x.r.ok,
    JSON.stringify(x.body).slice(0, 200));
  x = await panggil(tokPemeriksa, '/api/mobile/v1/anev/antrean');
  cek('sesudah klaim masuk Ditugaskan ke Saya boleh putuskan',
    (x.body.ditugaskan_saya || []).some(r =>
      r.litmas_id === litmasId && r.boleh_putuskan === true),
    JSON.stringify(x.body).slice(0, 400));
  // Unduh draft + unggah lampiran chat oleh pemeriksa.
  let r = await fetch(sv.base + '/api/mobile/v1/tugas/' + tugasId
    + '/anev/chat/lampiran/' + draftId + '/unduh',
    { headers: { Authorization: 'Bearer ' + tokPemeriksa } });
  cek('pemeriksa unduh draft lampiran', r.ok
    && (await r.text()).includes('draft482'));
  const form = new FormData();
  form.append('lampiran', new Blob(['%PDF-1.4\n% lampiran482\n'],
    { type: 'application/pdf' }), 'lampiran482.pdf');
  r = await fetch(sv.base + '/api/mobile/v1/tugas/' + tugasId
    + '/anev/chat/lampiran', { method: 'POST',
    headers: { Authorization: 'Bearer ' + tokPemeriksa },
    body: form });
  let body = await r.json().catch(() => ({}));
  cek('pemeriksa unggah dokumen lampiran chat',
    r.ok && (body.lampiran || []).length >= 2,
    JSON.stringify(body).slice(0, 300));
  x = await panggil(tokPemeriksa,
    '/api/mobile/v1/anev/' + litmasId + '/putusan', 'POST',
    { hasil: 'PERLU_PERBAIKAN', catatan: '' });
  cek('Perlu Perbaikan tanpa catatan ditolak', !x.r.ok);
  x = await panggil(tokPemeriksa,
    '/api/mobile/v1/anev/' + litmasId + '/putusan', 'POST',
    { hasil: 'PERLU_PERBAIKAN',
      catatan: 'Perbaiki482 bagian rekomendasi' });
  cek('putusan Perlu Perbaikan beralasan jalan', x.r.ok,
    JSON.stringify(x.body).slice(0, 200));
  x = await panggil(tokPenulis, '/api/mobile/v1/anev/antrean');
  cek('penulis melihat status Perlu Perbaikan',
    (x.body.litmas_saya || []).some(r =>
      r.litmas_id === litmasId
      && r.status_anev === 'PERLU_PERBAIKAN'),
    JSON.stringify(x.body).slice(0, 400));
  // Revisi penulis sesudah Perlu Perbaikan = versi 2,
  // dokumen awal versi 1 tetap ada + bisa diunduh.
  const formRevisi = new FormData();
  formRevisi.append('draft', new Blob(
    ['%PDF-1.4\n% revisi482\n'], { type: 'application/pdf' }),
    'revisi482.pdf');
  r = await fetch(sv.base + '/api/mobile/v1/tugas/' + tugasId
    + '/anev/kirim-draft', { method: 'POST',
    headers: { Authorization: 'Bearer ' + tokPenulis },
    body: formRevisi });
  body = await r.json().catch(() => ({}));
  cek('penulis unggah revisi draft versi berikutnya', r.ok,
    JSON.stringify(body).slice(0, 300));
  x = await panggil(tokPemeriksa, '/api/mobile/v1/anev/antrean');
  const barisRevisi = (x.body.ditugaskan_saya || [])
    .find(r2 => r2.litmas_id === litmasId);
  cek('alur antrean tampil dokumen terakhir versi 2 saja',
    !!barisRevisi && barisRevisi.draft
    && barisRevisi.draft.versi === 2
    && !barisRevisi.draft_riwayat,
    JSON.stringify(barisRevisi).slice(0, 400));
  x = await panggil(tokPemeriksa,
    '/api/mobile/v1/tugas/' + tugasId + '/anev/chat');
  cek('riwayat versi awal+revisi hanya lampiran chat anev',
    (x.body.lampiran || []).filter(l =>
      /Laporan Litmas Draft/.test(l.label)).length === 2,
    JSON.stringify(x.body.lampiran).slice(0, 400));
  r = await fetch(sv.base + '/api/mobile/v1/tugas/' + tugasId
    + '/anev/chat/lampiran/' + draftId + '/unduh',
    { headers: { Authorization: 'Bearer ' + tokPemeriksa } });
  cek('dokumen awal versi 1 tetap bisa diunduh', r.ok
    && (await r.text()).includes('draft482'));
} finally {
  await sv.berhenti();
}
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
