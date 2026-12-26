// Uji v3.80 — PK juga dibuka ambil nomor saja tanpa tugas
// (Fayhsa 25 Des 2026 18:55 WIB): menu Surat Perintah PK
// memilih tugas ditugaskan (PDF) atau ambil nomor saja
// (perihal/deskripsi/tanggal pelaksanaan/tempat, tercatat
// Buku tanpa PDF). Gerbang tugas hanya sprint ber-PDF.
// Sandbox, tanpa Playwright. Jalankan: node tools/test-v379.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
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
const server = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const appMobile = readFileSync('../monalisa-mobile/App.js', 'utf8');
console.log('== Sintaks + versi + definisi ==');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' });
  cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek('APP_VERSION v3.80 satu sumber',
  app.includes("const APP_VERSION = 'v3.83';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.80 sesudah v3.79 + aturan hidup',
  arsip.indexOf('## Definisi v3.80') > arsip.indexOf('## Definisi v3.79')
  && agents.includes('Klien 360 3D interaktif'));
cek('mobile: Klien360 enam simpul seret klik tema mobile',
  appMobile.includes('function Klien360')
  && appMobile.includes('data.klien_360')
  && appMobile.includes('PanResponder.create')
  && appMobile.includes('Seret bolanya untuk memutar')
  && appMobile.includes('k360SimpulAktif')
  && appMobile.includes('<FotoKlien klien={klien} />'));
cek('server: klien_360 enam simpul caseload',
  server.includes('klien_360: klien360')
  && server.includes("'Status & Proses'")
  && server.includes("'Perkara & Layanan'")
  && server.includes('langkah_berikutnya: langkah360'));


function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v380-'));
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
  const port = 39380 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v379-rahasia-sandbox-saja' };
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
    try { const r = await fetch(base + '/login'); if (r.ok) break; }
    catch (e) { /* belum siap */ }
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
async function panggil(base, jalur, { metode = 'GET', body, cookie } = {}) {
  const r = await fetch(base + jalur, { method: metode,
    headers: { 'Content-Type': 'application/json',
      ...(cookie ? { Cookie: cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined });
  return { status: r.status,
    cookie: (r.headers.getSetCookie ? r.headers.getSetCookie() : [])
      .map(c => c.split(';')[0]).join('; '),
    body: await r.json().catch(() => ({})) };
}

console.log('== Sandbox: detail klien mobile klien_360 ==');
const dir = buatSandbox();
let sv = await jalankanServer(dir);
await sv.berhenti();
let klienId, klienLainId;
{
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.prepare("UPDATE users SET must_change_password=0").run();
  const pk = db.prepare("SELECT id FROM users WHERE username='pk_contoh'").get();
  klienId = Number(db.prepare(`INSERT INTO klien
    (no_registrasi, nama, kategori, jenis_program, pk_id, status, is_contoh)
    VALUES ('DW.360/I/2026-1','Klien Contoh 360','Dewasa','PB',?,'Aktif',1)`)
    .run(pk.id).lastInsertRowid);
  db.prepare(`INSERT INTO tugas_pk (pk_id,klien_id,jenis_tugas,deskripsi,status)
    VALUES (?,?, 'Pembimbingan','Contoh','DIPROSES')`).run(pk.id,klienId);
  const pkLain = db.prepare("SELECT id FROM users WHERE id<>? AND peran LIKE '%PK%' LIMIT 1").get(pk.id);
  klienLainId = Number(db.prepare(`INSERT INTO klien
    (no_registrasi, nama, kategori, jenis_program, pk_id, status, is_contoh)
    VALUES ('DW.361/I/2026-1','Klien PK Lain','Dewasa','PB',?,'Aktif',1)`)
    .run(pkLain ? pkLain.id : 999999).lastInsertRowid);
  db.close();
}
sv = await jalankanServer(dir);
try {
  let x = await panggil(sv.base, '/api/mobile/v1/login', { metode: 'POST',
    body: { username: 'pk_contoh', password: 'pk123',
      perangkat_nama: 'HP Uji380', platform: 'android' } });
  const token = x.body.akses_token;
  cek('login mobile PK token', x.status === 200 && !!token, x.status);
  const ambil = async (id) => {
    const r = await fetch(sv.base + '/api/mobile/v1/klien/' + id,
      { headers: { Authorization: 'Bearer ' + token } });
    return { status: r.status, body: await r.json().catch(() => ({})) };
  };
  x = await ambil(klienId);
  const k360 = x.body.klien_360 || {};
  cek('detail caseload sendiri berisi klien_360',
    x.status === 200 && !!k360.status_label && !!k360.langkah_berikutnya,
    JSON.stringify(x.body).slice(0,300));
  cek('enam simpul penting persis',
    Array.isArray(k360.simpul) && k360.simpul.length === 6
    && k360.simpul.map(s=>s.label).join('|') ===
      'Status & Proses|Penjamin|Perkara & Layanan|Wajib Lapor|PK|Dokumen',
    JSON.stringify(k360.simpul));
  cek('simpul berisi fakta ringkas tanpa alamat/NIK',
    k360.simpul.every(s => Array.isArray(s.fakta) && s.fakta.length >= 1)
    && !JSON.stringify(k360).match(/nik|alamat_lengkap/i));
  x = await ambil(klienLainId);
  cek('klien PK lain 404', x.status === 404, x.status);
  const r = await fetch(sv.base + '/api/mobile/v1/klien/' + klienId);
  cek('tanpa token ditolak', r.status === 401, r.status);
} finally { await sv.berhenti(); }
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
