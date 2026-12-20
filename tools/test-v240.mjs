// Uji v2.40 — Tombol Ambil Nomor Sprint di Tugas Saya: PK sekali
// klik mengambil nomor Surat Perintah PK.07.01 tertaut tugas
// Litmas-nya (modal perihal bawaan + tanggal), draft sprint
// terisi, tombol berubah menampilkan nomor, ambil ulang tidak
// membakar nomor baru, PK lain ditolak, buku manual tetap jalan
// (pilihan Tugas Litmas khusus PK).
// Jalankan: node tools/test-v240.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';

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

console.log('== Sintaks + versi + aturan ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION = v2.41 tepat satu',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.52';"));
cek('definisi v2.40 tombol sprint di arsip sesudah v2.39',
  arsip.indexOf('## Definisi v2.40 — Tombol Ambil Nomor Sprint') > arsip.indexOf('## Definisi v2.39')
  && arsip.indexOf('## Definisi v2.40') < arsip.indexOf('## Sebelum push'));
cek('aturan hidup AGENTS: tombol Ambil Nomor Sprint v2.40',
  agents.includes('Tombol\n  Ambil Nomor Sprint di Tugas Saya (v2.40)')
  || agents.includes('Ambil Nomor Sprint di Tugas Saya (v2.40)'));
cek('UI tombol + modal Ambil Nomor Sprint',
  app.includes('function sprintNomorTugasHTML(t)')
  && app.includes('>Ambil Nomor Surat Perintah</button>')
  && app.includes('function openAmbilNomorSprintModal(tugasId)')
  && app.includes('Surat Perintah Pelaksanaan Penelitian Kemasyarakatan')
  && app.includes('id="mSprintPerihal"') && app.includes('id="mSprintTanggal"')
  && app.includes('${sprintNomorTugasHTML(t)}'));
cek('UI tombol hanya bila nomor draft masih kosong, terisi jadi lencana nomor',
  app.includes("!nomor.includes('…..')") && app.includes('Nomor Surat Perintah: ${esc(nomor)}'));
cek('buku manual tetap: pilihan Tugas Litmas khusus PK',
  app.includes("if (ME && ME.peran === 'PK')")
  && !app.includes('Khusus PK dengan tugas Litmas'));
cek('server dedupe satu tugas satu nomor sprint',
  srv.includes('satu tugas Litmas satu nomor sprint PK.07.01')
  && srv.includes('sudah_ada: hasilAmbil.sudahAda'));

// ---------- sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v240-'));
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
let portBerikut = 32340 + Math.floor(Math.random() * 300);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v240-rahasia-sandbox' };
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


console.log('== Sandbox v2.40 ==');
const dir = buatSandbox();
let sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Admin', admin.ok);
  const tahun = new Date().getFullYear();
  async function buatUser(username, nama, nip) {
    const r = await api(sv.base, admin.cookie, 'POST', '/api/users',
      { username, password: 'uji12345', nama, peran: 'PK',
        jabatan_fungsional: 'PK_MUDA', nip });
    return r.json && r.json.id;
  }
  const pkId = await buatUser('pk_sprint240', 'PK Sprint Uji 240', '199001012020012400');
  const pkLainId = await buatUser('pk_lain240', 'PK Lain Uji 240', '199001012020012401');
  cek('user uji dibuat', !!(pkId && pkLainId));
  const pk = await login(sv.base, 'pk_sprint240', 'uji12345');
  const pkLain = await login(sv.base, 'pk_lain240', 'uji12345');

  // Tugas Litmas PK + draft sprint nomor masih kosong.
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const klienId = Number(db.prepare(`INSERT INTO klien (no_registrasi, nama, kategori, jenis_program)
    VALUES ('0001/DW/I/${tahun}', 'Klien Uji 240', 'Dewasa', 'PB')`).run().lastInsertRowid);
  const litmasId = Number(db.prepare(`INSERT INTO litmas
    (klien_id, no_permintaan, pk_id, status) VALUES (?, '1/Lit.PB/1/I/${tahun}', ?, 'Diproses')`)
    .run(klienId, pkId).lastInsertRowid);
  const tugasId = Number(db.prepare(`INSERT INTO tugas_pk
    (pk_id, klien_id, litmas_id, jenis_tugas, status) VALUES (?,?,?,'Litmas PB','BARU')`)
    .run(pkId, klienId, litmasId).lastInsertRowid);
  db.prepare(`INSERT INTO surat_perintah (litmas_id, tugas_id, klien_id, pk_id, nomor)
    VALUES (?,?,?,?, 'WP.10.PAS.8/PK.07.01/…..')`).run(litmasId, tugasId, klienId, pkId);
  db.close();

  // Tugas Saya PK pemilik memuat sprint nomor kosong (dasar tombol).
  const tugasSaya = await api(sv.base, pk.cookie, 'GET', '/api/tugas');
  const barisTugas = (tugasSaya.json.rows || tugasSaya.json).find(t => Number(t.id) === tugasId);
  cek('tugas Litmas PK pemilik tampil dengan sprint nomor kosong',
    !!barisTugas && barisTugas.sprint && barisTugas.sprint.nomor.includes('…..'),
    JSON.stringify(barisTugas && barisTugas.sprint));

  // PK lain ditolak mengambil nomor tertaut tugas ini.
  const tolak = await api(sv.base, pkLain.cookie, 'POST', '/api/surat-perintah',
    { perihal: 'Surat Perintah pelaksanaan Litmas — Klien Uji 240', litmas_id: litmasId });
  cek('PK lain ditolak 403', tolak.status === 403, JSON.stringify(tolak.json));

  // Klik tombol: ambil nomor tertaut (perihal bawaan modal).
  const ambil = await api(sv.base, pk.cookie, 'POST', '/api/surat-perintah',
    { perihal: 'Surat Perintah pelaksanaan Litmas — Klien Uji 240',
      tanggal_surat: new Date().toISOString().slice(0, 10), litmas_id: litmasId });
  cek('ambil nomor sprint tertaut: WP.10.PAS.8/PK.07.01/1 tanpa tahun',
    ambil.ok && ambil.json.nomor === 'WP.10.PAS.8/PK.07.01/1' && ambil.json.sudah_ada === false,
    JSON.stringify(ambil.json));
  const db2 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'), { readOnly: true });
  const draft = db2.prepare('SELECT nomor FROM surat_perintah WHERE litmas_id=?').get(litmasId).nomor;
  const jumlahBuku = db2.prepare(
    "SELECT COUNT(*) AS n FROM buku_surat_perintah WHERE litmas_id=? AND status='TERCATAT'").get(litmasId).n;
  db2.close();
  cek('draft sprint terisi nomor dari buku', draft === 'WP.10.PAS.8/PK.07.01/1', draft);
  cek('satu catatan buku tertaut tugas', Number(jumlahBuku) === 1, String(jumlahBuku));

  // Ambil ulang: nomor sama, tidak membakar nomor baru.
  const ulang = await api(sv.base, pk.cookie, 'POST', '/api/surat-perintah',
    { perihal: 'Surat Perintah pelaksanaan Litmas — Klien Uji 240', litmas_id: litmasId });
  cek('ambil ulang mengembalikan nomor sama (sudah_ada)',
    ulang.ok && ulang.json.nomor === 'WP.10.PAS.8/PK.07.01/1' && ulang.json.sudah_ada === true,
    JSON.stringify(ulang.json));
  const bukuPk = await api(sv.base, pk.cookie, 'GET', '/api/surat-perintah');
  cek('buku PK tetap satu catatan, urutan tidak terbakar',
    bukuPk.json.rows.length === 1, JSON.stringify(bukuPk.json.rows.map(r => r.nomor)));

  // Tugas Saya sesudahnya: sprint bernomor (tombol jadi lencana).
  const tugasSesudah = await api(sv.base, pk.cookie, 'GET', '/api/tugas');
  const barisSesudah = (tugasSesudah.json.rows || tugasSesudah.json)
    .find(t => Number(t.id) === tugasId);
  cek('tugas menampilkan nomor sprint terisi',
    !!barisSesudah && barisSesudah.sprint.nomor === 'WP.10.PAS.8/PK.07.01/1',
    JSON.stringify(barisSesudah && barisSesudah.sprint));

  // Buku manual tanpa tugas tetap jalan, urutan lanjut 2.
  const manual = await api(sv.base, pk.cookie, 'POST', '/api/surat-perintah',
    { perihal: 'Surat perintah manual uji 240' });
  cek('buku manual tanpa tugas tetap jalan urutan 2',
    manual.json.nomor === 'WP.10.PAS.8/PK.07.01/2', manual.json.nomor);
} finally {
  await sv.berhenti();
}
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
