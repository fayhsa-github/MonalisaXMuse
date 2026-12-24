// Uji v3.66 — profil mobile foto + seksi (Fayhsa
// 24 Des 2026 22:21 WIB "Iya").
// Sandbox, tanpa Playwright. Jalankan: node tools/test-v366.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync, writeFileSync } from 'node:fs';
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
const srv = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js', 'lib/mobile-v366.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.66 satu sumber',
  app.includes("const APP_VERSION = 'v3.66';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.66 sesudah v3.65 + aturan hidup',
  arsip.indexOf('## Definisi v3.66') > arsip.indexOf('## Definisi v3.65')
  && agents.includes('Profil mobile foto + seksi (v3.66'));
cek('endpoint foto mobile token + no-store di kode',
  srv.includes("'/api/mobile/v1/profil/foto'")
  && srv.includes('requireMobilePkV363, (req, res) => {\n  if (!req.user.foto_path)'));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v366-'));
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
  const port = 39366 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v366-sandbox' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_AI_EXE; delete env.MONALISA_AI_MODEL; delete env.MONALISA_AI_URL;
  const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 240000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null) throw new Error('server uji mati:\n' + keluaran.slice(-2000));
    try { const r = await fetch(base + '/login'); if (r.ok) break; } catch (e) {}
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
async function panggil(base, jalur, { metode = 'GET', token, body } = {}) {
  const r = await fetch(base + jalur, { method: metode,
    headers: { 'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, headers: r.headers,
    body: await r.json().catch(() => ({})) };
}
const FOTO_A = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 65, 65, 65, 65, 0xff, 0xd9]);
const FOTO_B = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 66, 66, 66, 66, 66, 66, 0xff, 0xd9]);

const dir = buatSandbox();
let sv = await jalankanServer(dir);
await sv.berhenti();
{
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const pkA = db.prepare("SELECT * FROM users WHERE username='pk_contoh'").get();
  const tanamFoto = (userId, nama, isi) => {
    const rel = `pengguna/${userId}/foto-profil/${nama}`;
    mkdirSync(path.join(dir, 'uploads', 'pengguna', String(userId), 'foto-profil'),
      { recursive: true });
    writeFileSync(path.join(dir, 'uploads', rel), isi);
    return rel;
  };
  db.prepare(`UPDATE users SET must_change_password=0, seksi='BKD',
    foto_path=?, foto_mime='image/jpeg',
    foto_diubah_pada='2026-12-24 22:00:00' WHERE id=?`)
    .run(tanamFoto(pkA.id, 'foto-a366.jpg', FOTO_A), pkA.id);
  const buatPk = (username, nama, seksi, foto, namaFoto) => {
    const info = db.prepare(`INSERT INTO users
      (username,password_hash,nama,peran,seksi,aktif,must_change_password,jabatan_fungsional)
      VALUES (?,?,?,'PK',?,1,0,'PK_PERTAMA')`)
      .run(username, pkA.password_hash, nama, seksi);
    const id = Number(info.lastInsertRowid);
    if (foto) db.prepare(`UPDATE users SET foto_path=?, foto_mime='image/jpeg',
      foto_diubah_pada='2026-12-24 22:01:00' WHERE id=?`)
      .run(tanamFoto(id, namaFoto, foto), id);
    return id;
  };
  buatPk('pk_lain366', 'PK Lain Samaran366', 'BKA', FOTO_B, 'foto-b366.jpg');
  buatPk('pk_tanpa366', 'PK Tanpa Seksi366', 'UMUM', null, null);
  db.close();
}

console.log('== Sandbox: profil foto + seksi milik sendiri ==');
sv = await jalankanServer(dir);
try {
  const login = async (username) => {
    const x = await panggil(sv.base, '/api/mobile/v1/login', { metode: 'POST',
      body: { username, password: 'pk123', perangkat_nama: 'HP Uji366', platform: 'android' } });
    return x;
  };
  let x = await login('pk_contoh');
  cek('login PK A + profil seksi BKD + ada_foto',
    x.status === 200 && x.body.user.seksi === 'BKD'
    && x.body.user.seksi_label === 'Seksi Bimbingan Klien Dewasa (BKD)'
    && x.body.user.ada_foto === true
    && String(x.body.user.foto_url).startsWith('/api/mobile/v1/profil/foto')
    && !String(x.body.user.foto_url).includes('foto-a366'),
    JSON.stringify(x.body.user));
  cek('profil tanpa NIP/kontak/alamat',
    !('nip' in x.body.user) && !('no_telp' in x.body.user)
    && !('email' in x.body.user) && !('alamat' in x.body.user));
  const tokenA = x.body.akses_token;
  x = await panggil(sv.base, '/api/mobile/v1/profil', { token: tokenA });
  cek('GET profil seksi_label + foto_url mobile',
    x.status === 200 && x.body.user.seksi_label.includes('Dewasa')
    && x.body.user.ada_foto === true);
  let r = await fetch(sv.base + '/api/mobile/v1/profil/foto');
  cek('foto tanpa token 401', r.status === 401);
  r = await fetch(sv.base + '/api/mobile/v1/profil/foto',
    { headers: { Authorization: 'Bearer ' + tokenA } });
  const isiA = Buffer.from(await r.arrayBuffer());
  cek('foto A milik sendiri + no-store + mime jpeg',
    r.status === 200 && isiA.equals(FOTO_A)
    && (r.headers.get('cache-control') || '').includes('no-store')
    && (r.headers.get('content-type') || '').includes('image/jpeg'),
    r.status + ' ' + isiA.length);
  x = await login('pk_lain366');
  cek('login PK B seksi BKA label Anak',
    x.status === 200 && x.body.user.seksi === 'BKA'
    && x.body.user.seksi_label === 'Seksi Bimbingan Klien Anak (BKA)');
  r = await fetch(sv.base + '/api/mobile/v1/profil/foto',
    { headers: { Authorization: 'Bearer ' + x.body.akses_token } });
  const isiB = Buffer.from(await r.arrayBuffer());
  cek('token B hanya foto B, tidak bocor foto A',
    r.status === 200 && isiB.equals(FOTO_B) && !isiB.equals(FOTO_A));
  x = await login('pk_tanpa366');
  cek('PK tanpa seksi/foto: null jujur + ada_foto false',
    x.status === 200 && x.body.user.seksi === null
    && x.body.user.seksi_label === null
    && x.body.user.ada_foto === false && x.body.user.foto_url === null,
    JSON.stringify(x.body.user));
  r = await fetch(sv.base + '/api/mobile/v1/profil/foto',
    { headers: { Authorization: 'Bearer ' + x.body.akses_token } });
  cek('foto belum ada 404 jujur', r.status === 404);
  x = await panggil(sv.base, '/api/mobile/v1/profil');
  cek('profil tanpa token 401', x.status === 401);
} finally { await sv.berhenti(); }

console.log(`\nHasil v3.66: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
