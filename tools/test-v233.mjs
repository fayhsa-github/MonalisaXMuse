// Uji v2.33 — semua PK sama, tanpa beda Anak/Dewasa: picker
// penunjukan tidak disaring seksi, pk-list/per-PK/calon anev
// tanpa seksi, PK yang sama caseload Anak + Dewasa, anev lintas
// kategori, struktur Kasi/Kasubsi BKD-BKA tetap struktural.
// Jalankan: node tools/test-v233.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 600)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const srv = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

console.log('== Sintaks + versi + sapuan label ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION = v2.33 tepat satu',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.37';"));
cek('definisi v2.33 di arsip sesudah v2.32',
  arsip.indexOf('## Definisi v2.33') > arsip.indexOf('## Definisi v2.32'));
cek('aturan hidup: semua PK sama + struktur Kasi BKD/BKA',
  agents.includes('Semua PK sama, tanpa beda Anak/Dewasa (v2.33)')
  && agents.includes('Kasi BKD') && agents.includes('Kasubsi Bimbingan Kemasyarakatan'));
const labelPkGolongan = (app + srv.replace(/PK Anak \(CONTOH\)/g, '')).match(/PK (Anak|Dewasa)/g) || [];
cek('tidak ada label golongan PK Anak/PK Dewasa di UI/server',
  labelPkGolongan.length === 0, labelPkGolongan.join(','));
cek('picker registrasi tidak menyaring seksi + teks penunjukan benar',
  !app.includes("PKLIST.filter(p => p.seksi")
  && app.includes('semua PK dapat ditunjuk untuk klien Anak maupun Dewasa')
  && !app.includes('PK seksi'));
cek('label Kasubsi Bimkemas benar (Bimbingan Kemasyarakatan)',
  srv.includes("KASUBSI_BIMKEMAS: 'Kasubsi Bimbingan Kemasyarakatan Anak/Dewasa")
  && app.includes("label: 'Kasubsi Bimbingan Kemasyarakatan Anak/Dewasa'")
  && !app.includes("label: 'Kasubsi Bimbingan Klien'"));
cek('struktur seksi pejabat tetap ada (BKD/BKA + 3 Kasubsi)',
  srv.includes("'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER'")
  && app.includes('Kasi Bimbingan Klien Anak (BKA)') && app.includes('Kasi Bimbingan Klien Dewasa (BKD)'));

// ---------- sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v233-'));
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
let portBerikut = 32333 + Math.floor(Math.random() * 300);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v233-rahasia-sandbox' };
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
  h.id = h.body.user && h.body.user.id;
  return h;
}
async function api(base, cookie, method, url, body) {
  const r = await fetch(base + url, { method,
    headers: { Cookie: cookie, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}

console.log('== Sandbox v2.33 ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Admin', admin.ok);
  // PK dibuat dengan seksi BKA -> tersimpan UMUM (PK tanpa seksi)
  const buat = await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'pk_uji233', password: 'uji12345', nama: 'PK Uji 233',
      peran: 'PK', seksi: 'BKA', nip: '199001012020012233',
      jabatan_fungsional: 'PK_MUDA' });
  cek('Admin membuat PK', buat.ok, JSON.stringify(buat.json));
  const pkId = buat.json && buat.json.id;
  const users = await api(sv.base, admin.cookie, 'GET', '/api/users');
  const pkRow = (users.json || []).find(u => u.id === pkId);
  cek('PK tersimpan tanpa seksi Anak/Dewasa (UMUM)',
    !!pkRow && pkRow.seksi === 'UMUM', JSON.stringify(pkRow));

  const pkList = await api(sv.base, admin.cookie, 'GET', '/api/pk-list');
  cek('pk-list tanpa field seksi, ada jabatan_label jenjang',
    pkList.ok && pkList.json.length > 0
    && pkList.json.every(p => !('seksi' in p))
    && pkList.json.some(p => p.id === pkId && /Ahli Muda/.test(p.jabatan_label || '')),
    JSON.stringify(pkList.json));

  // PK yang sama caseload klien Anak + Dewasa
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const insKlien = db.prepare(`INSERT INTO klien
    (no_registrasi, nama, kategori, pk_id, status, jenis_program, is_contoh, created_by)
    VALUES (?,?,?,?,?,'PB',1,1)`);
  const anakId = insKlien.run('REG-233-ANAK', 'Klien Anak Uji 233', 'Anak', pkId, 'Pembimbingan').lastInsertRowid;
  const dewasaId = insKlien.run('REG-233-DEWASA', 'Klien Dewasa Uji 233', 'Dewasa', pkId, 'Pembimbingan').lastInsertRowid;
  // Litmas Anak tulisan PK uji untuk calon anev lintas kategori
  const litId = db.prepare(`INSERT INTO litmas
    (klien_id, pk_id, jenis_litmas, status, tgl_diterima)
    VALUES (?,?,?,'Diproses',date('now','localtime'))`)
    .run(anakId, pkId, 'DIVERSI').lastInsertRowid;
  db.prepare(`INSERT INTO tugas_pk (pk_id, klien_id, litmas_id, jenis_tugas, status)
    VALUES (?,?,?,'Laksanakan Litmas Diversi','DIPROSES')`).run(pkId, anakId, litId);
  db.close();

  const pk = await login(sv.base, 'pk_uji233', 'uji12345');
  cek('login PK', pk.ok);
  const me = await api(sv.base, pk.cookie, 'GET', '/api/me');
  cek('profil PK tanpa seksi', me.ok && !me.json.user.seksi, JSON.stringify(me.json.user));
  const klien = await api(sv.base, pk.cookie, 'GET', '/api/klien');
  const rows = (klien.json && (klien.json.rows || klien.json)) || [];
  cek('PK yang sama melihat caseload Anak + Dewasa',
    rows.some(k => Number(k.id) === Number(anakId))
    && rows.some(k => Number(k.id) === Number(dewasaId)),
    JSON.stringify(rows.map(k => k.id)));

  const calon = await api(sv.base, pk.cookie, 'GET', `/api/litmas/${litId}/anev/calon`);
  cek('calon anev Litmas Anak ada + tanpa field seksi',
    calon.ok && Array.isArray(calon.json.calon) && calon.json.calon.length > 0
    && calon.json.calon.every(c => !('seksi' in c)),
    JSON.stringify(calon.json));
} finally {
  await sv.berhenti();
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
