// Uji v3.72 — foto klien Profil Klien Monalisa Mobile
// (Fayhsa 25 Des 2026 09:21 WIB) + ikon submenu Admin
// API mode gelap semua emas cerah (09:25 WIB).
// Sandbox, tanpa Playwright. Jalankan: node tools/test-v372.mjs
import { readFileSync, writeFileSync, mkdtempSync, cpSync,
  mkdirSync, symlinkSync, existsSync } from 'node:fs';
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
const css = readFileSync('public/style.css', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' });
    cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.72 satu sumber',
  app.includes("const APP_VERSION = 'v3.72';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.72 sesudah v3.71 + aturan hidup',
  arsip.indexOf('## Definisi v3.72') > arsip.indexOf('## Definisi v3.71')
  && agents.includes('Foto klien mobile + ikon submenu gelap'));
cek('ikon submenu Admin API gelap: semua emas cerah',
  css.includes('html[data-tema="gelap"] .admin-submenu-ikon{color:var(--gold-cerah)}')
  && css.includes('html[data-tema="gelap"] .admin-submenu-item:hover .admin-submenu-ikon{color:var(--gold-cerah)}')
  && css.includes('html[data-tema="gelap"] .admin-submenu-item.active .admin-submenu-ikon{color:var(--gold-cerah)}'));
cek('sapuan ikon tab sejenis gelap emas (adaptif + p360)',
  css.includes('html[data-tema="gelap"] .tab-adaptif .tab-ikon{color:var(--gold-2)}')
  && css.includes('html[data-tema="gelap"] .p360-tab-ikon{color:var(--gold-2)}'));
cek('foto klien mobile di kode: penanda + endpoint caseload',
  srv.includes("app.get('/api/mobile/v1/klien/:id/foto', requireMobilePkV363")
  && srv.includes('ada_foto: !!fotoKlien')
  && srv.includes('foto_url: fotoKlien'));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v372-'));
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
  const port = 39372 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v372-rahasia-sandbox' };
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
    catch (e) {}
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
const dir = buatSandbox();
let sv = await jalankanServer(dir);
await sv.berhenti();
let idBerfoto, idTanpaFoto, idPkLain, dokId;
{
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const pkA = db.prepare("SELECT * FROM users WHERE username='pk_contoh'").get();
  db.prepare('UPDATE users SET must_change_password=0 WHERE id=?').run(pkA.id);
  const pkB = db.prepare(`INSERT INTO users
    (username, password_hash, nama, peran, aktif)
    VALUES ('pk_lain372', 'x', 'PK Lain 372', 'PK', 1)`)
    .run().lastInsertRowid;
  const buatKlien = (nama, pkId) => Number(db.prepare(`INSERT INTO klien
    (no_registrasi, nama, kategori, jenis_program, pk_id, status)
    VALUES (?, ?, 'Dewasa', 'PB', ?, 'Pembimbingan')`)
    .run('REG372-' + nama, nama, String(pkId)).lastInsertRowid);
  idBerfoto = buatKlien('KlienFoto372', pkA.id);
  idTanpaFoto = buatKlien('KlienTanpaFoto372', pkA.id);
  idPkLain = buatKlien('KlienPkLain372', pkB);
  // Berkas foto uji di uploads sandbox + baris dokumen
  // satu sumber Profil 360 (klien.foto_dokumen_id).
  writeFileSync(path.join(dir, 'uploads', 'foto-uji372.jpg'),
    Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]));
  dokId = Number(db.prepare(`INSERT INTO dokumen
    (klien_id, jenis, nama_asli, nama_file, ukuran, mime, uploaded_by)
    VALUES (?, 'FOTO_KLIEN', 'foto.jpg', 'foto-uji372.jpg', 8,
      'image/jpeg', ?)`).run(idBerfoto, pkA.id).lastInsertRowid);
  db.prepare('UPDATE klien SET foto_dokumen_id=? WHERE id=?')
    .run(dokId, idBerfoto);
  const dokLain = Number(db.prepare(`INSERT INTO dokumen
    (klien_id, jenis, nama_asli, nama_file, ukuran, mime, uploaded_by)
    VALUES (?, 'FOTO_KLIEN', 'foto.jpg', 'foto-uji372.jpg', 8,
      'image/jpeg', ?)`).run(idPkLain, pkB).lastInsertRowid);
  db.prepare('UPDATE klien SET foto_dokumen_id=? WHERE id=?')
    .run(dokLain, idPkLain);
  db.close();
}
console.log('== Sandbox: foto klien mobile caseload ==');
sv = await jalankanServer(dir);
try {
  let x = await panggil(sv.base, '/api/mobile/v1/login',
    { metode: 'POST', body: { username: 'pk_contoh', password: 'pk123',
      perangkat_nama: 'HP Uji372', platform: 'android' } });
  cek('login PK terbit token', x.status === 200 && !!x.body.akses_token,
    x.status);
  const token = x.body.akses_token;

  x = await panggil(sv.base, '/api/mobile/v1/klien/' + idBerfoto, { token });
  cek('detail klien berfoto: ada_foto + foto_url berversi',
    x.status === 200 && x.body.klien.ada_foto === true
    && x.body.klien.foto_url
      === `/api/mobile/v1/klien/${idBerfoto}/foto?v=${dokId}`,
    JSON.stringify(x.body.klien).slice(0, 300));

  const rFoto = await fetch(sv.base + x.body.klien.foto_url,
    { headers: { Authorization: 'Bearer ' + token } });
  const isi = Buffer.from(await rFoto.arrayBuffer());
  cek('endpoint foto: 200 jpeg no-store, isi berkas sama',
    rFoto.status === 200
    && (rFoto.headers.get('content-type') || '').includes('image/jpeg')
    && (rFoto.headers.get('cache-control') || '').includes('no-store')
    && isi.length === 8 && isi[0] === 0xff && isi[1] === 0xd8,
    rFoto.status + ' ' + rFoto.headers.get('content-type'));

  x = await panggil(sv.base, '/api/mobile/v1/klien/' + idTanpaFoto,
    { token });
  cek('detail klien tanpa foto: ada_foto false, foto_url null',
    x.status === 200 && x.body.klien.ada_foto === false
    && x.body.klien.foto_url === null);
  x = await panggil(sv.base,
    '/api/mobile/v1/klien/' + idTanpaFoto + '/foto', { token });
  cek('foto belum ada = 404 jujur', x.status === 404, x.status);

  x = await panggil(sv.base, '/api/mobile/v1/klien/' + idPkLain, { token });
  cek('detail klien PK lain 404', x.status === 404, x.status);
  x = await panggil(sv.base,
    '/api/mobile/v1/klien/' + idPkLain + '/foto', { token });
  cek('foto klien PK lain 404 (caseload server)', x.status === 404,
    x.status);
  x = await panggil(sv.base,
    '/api/mobile/v1/klien/' + idBerfoto + '/foto');
  cek('foto tanpa token ditolak', x.status === 401 || x.status === 403,
    x.status);
} finally {
  await sv.berhenti();
}
console.log(`\nHasil v3.72: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
