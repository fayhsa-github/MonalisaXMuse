// Uji v3.00 — versi tampil sesudah login + Pendampingan anak
// dan dewasa (Fayhsa 22 Des 2026 22:44 WIB: "versi aplikasinya
// juga di munculin setlah login ya"; 22:43 WIB pendampingan
// "bukan hanya untuk anak ya nantinya untuk dewasa juga",
// dibangun sekarang). Versi satu sumber APP_VERSION di kaki
// sidebar (desktop + drawer HP) + kaki halaman; login/loading
// utuh. Pendampingan: label "Pendampingan", klien Dewasa bisa
// didaftarkan Assign Layanan sama seperti Anak, filter
// kategori, statistik harian per kategori, data anak existing
// utuh. Data samaran, sandbox database kosong terpisah.
// Jalankan: node tools/test-v300.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 400)}`); }
}
function nodeCheck(p) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); return true; }
  catch { return false; }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const index = readFileSync('public/index.html', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

console.log('== Sintaks + versi + definisi ==');
cek('node --check app/server', nodeCheck('public/app.js') && nodeCheck('server.js'));
cek('APP_VERSION v3.01 (kunci ulang v3.03)',
  app.includes("const APP_VERSION = 'v3.06';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.00 sesudah v2.99 + aturan hidup',
  arsip.indexOf('## Definisi v3.00') > arsip.indexOf('## Definisi v2.99')
  && agents.includes('Versi tampil sesudah login + Pendampingan anak dan dewasa'));

console.log('== Versi sesudah login (desktop + HP satu sumber) ==');
const shell = index.slice(index.indexOf('id="appShell"'));
cek('kaki sidebar ber-versi di bawah tombol Keluar (drawer HP sama)',
  shell.includes('<div class="side-versi">MONALISA <span data-app-version')
  && shell.indexOf('side-versi') > shell.indexOf('onclick="logout()">Keluar'));
cek('kaki halaman .app-foot ber-versi',
  shell.includes('<span class="foot-versi" data-app-version'));
cek('semua [data-app-version] diisi satu tempat dari APP_VERSION',
  app.includes("document.querySelectorAll('[data-app-version]').forEach(el => { el.textContent = APP_VERSION; });"));
cek('CSS versi sidebar + kaki halaman (gelap/terang, kosong sembunyi)',
  css.includes('.side-versi{') && css.includes('.app-foot .foot-versi{')
  && css.includes('.side-versi [data-app-version]:empty{display:none}'));
cek('login/loading utuh (kaki kartu login + overlay ber-versi, Username/NIP)',
  (index.match(/class="versi" data-app-version/g) || []).length === 2
  && app.includes('class="loading-versi" data-app-version')
  && index.includes('Username / NIP'));

console.log('== Label Pendampingan anak + dewasa ==');
cek('menu/judul/kartu/tab label Pendampingan, deskripsi anak dan dewasa',
  app.includes("['pendampingan', 'Pendampingan', 'users', 'Litmas & Sidang']")
  && app.includes("setPage('Pendampingan', 'Pendampingan anak dan dewasa di Kepolisian, Kejaksaan, dan Pengadilan')")
  && app.includes('<h2>Pendampingan</h2>')
  && app.includes("['pendampingan', 'Pendampingan', 'users']"));
cek('placeholder cari nama klien + kolom Nama Klien/Kategori + filter kategori UI',
  app.includes('placeholder="Cari nama klien / no register…"')
  && app.includes('<th>Nama Klien</th><th>Kategori</th>')
  && app.includes("PENDAMPINGAN.kategori=this.value")
  && app.includes("qs.set('kategori', PENDAMPINGAN.kategori)"));
cek('modul matriks label Pendampingan + filter kategori server',
  server.includes("{ kode: 'pendampingan', label: 'Pendampingan', deskripsi: 'Pendampingan anak dan dewasa")
  && server.includes("['Anak', 'Dewasa'].includes(req.query.kategori)"));
cek('nol label anak-saja di permukaan pengguna (app/index)',
  !app.includes('Pendampingan Anak') && !index.includes('Pendampingan Anak')
  && !app.includes('Cari nama anak') && !app.includes('<th>Nama Anak</th>'));
cek('seed + migrasi label jenis pendampingan (kode lama tetap)',
  server.includes("insJenis2.run('PENDAMPINGAN', 'Pendampingan', 3, 'PRA_AJUDIKASI', 'Umum')")
  && server.includes('function migrateV300()')
  && server.includes("WHERE kode='PENDAMPINGAN' AND nama='Pendampingan Anak'"));
cek('statistik harian pendampingan per kategori',
  server.includes('pendampingan_dewasa: pendampinganDewasa')
  && server.includes("r.kategori === 'Anak' ? pendampinganAnak : pendampinganDewasa"));

// ---------- server sandbox (database kosong terpisah) ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v300-'));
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
let portBerikut = 34950 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v300-rahasia-sandbox-saja' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_MODEL_BACKGROUND; delete env.MONALISA_PDFKIT_NONAKTIF;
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
    try { const r = await fetch(base + '/'); if (r.ok) break; }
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
  return { ok: r.ok, status: r.status, json, teks,
    tipe: r.headers.get('content-type') || '' };
}

console.log('== Sandbox v3.00 ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const appJs = await (await fetch(sv.base + '/app.js')).text();
  cek('app.js terlayani v3.01 (kunci ulang v3.03)', appJs.includes("const APP_VERSION = 'v3.06';"));
  const html = await (await fetch(sv.base + '/')).text();
  cek('index terlayani: versi kaki sidebar + kaki halaman + kaki login',
    html.includes('class="side-versi"') && html.includes('class="foot-versi" data-app-version')
    && (html.match(/class="versi" data-app-version/g) || []).length === 2);
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Admin sandbox', admin.ok, admin.status);

  // Klien samaran Dewasa + Anak existing (pendampingan anak lama)
  const dbUji = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const buatKlien = (nama, kategori, noreg) => Number(dbUji.prepare(`INSERT INTO klien
    (no_registrasi,nama,tempat_lahir,tgl_lahir,jenis_kelamin,kategori,
     agama,jenis_program,pasal,asal,lama_pidana,tgl_mulai,tgl_akhir,
     pk_id,status,alamat)
    VALUES (?,?, 'Kota Samaran','1990-01-01','L',?,'Islam','PENDAMPINGAN',
     '114','Kepolisian Samaran','-','2026-12-22','2027-01-22',?,'Aktif','Jl. Samaran No. 5')`)
    .run(noreg, nama, kategori, admin.id).lastInsertRowid);
  const dewasaId = buatKlien('Klien Dewasa Samaran Pendampingan', 'Dewasa', '0001/DW/XII/2026');
  const anakId = buatKlien('Klien Anak Samaran Pendampingan', 'Anak', '0001/AN/XII/2026');
  const hariIni = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
  const pendAnakId = Number(dbUji.prepare(`INSERT INTO pendampingan
    (klien_id,jenis,tgl_registrasi,tgl_pendampingan,asal_permintaan,pk_id,status,created_by)
    VALUES (?,'Div.Pol',?,?, 'Kepolisian Samaran',?,'Berjalan',?)`)
    .run(anakId, hariIni, hariIni, admin.id, admin.id).lastInsertRowid);
  const dokDewasaId = Number(dbUji.prepare(`INSERT INTO dokumen
    (klien_id,jenis,nama_asli,nama_file,ukuran)
    VALUES (?,'Dokumen Usulan','usulan-samaran.pdf','usulan-samaran.pdf',1234)`)
    .run(dewasaId).lastInsertRowid);
  const jenisPd = dbUji.prepare(
    "SELECT nama, kategori FROM jenis_litmas WHERE kode='PENDAMPINGAN'").get();
  dbUji.close();
  cek('seed jenis PENDAMPINGAN label Pendampingan kategori Umum',
    jenisPd && jenisPd.nama === 'Pendampingan' && jenisPd.kategori === 'Umum',
    JSON.stringify(jenisPd));

  // Assign pendampingan klien Dewasa lewat pintu Assign Layanan
  const assign = await api(sv.base, admin.cookie, 'POST',
    `/api/klien/${dewasaId}/layanan`,
    { jenis_layanan: 'Pendampingan Kepolisian',
      asal_permintaan: 'Kepolisian Samaran',
      dokumen_usulan_id: dokDewasaId, tgl_mulai: hariIni });
  cek('klien Dewasa bisa didaftarkan Pendampingan (assign layanan)',
    assign.ok && assign.json && assign.json.program === 'PENDAMPINGAN',
    `${assign.status} ${assign.teks.slice(0, 200)}`);

  const daftar = await api(sv.base, admin.cookie, 'GET', '/api/pendampingan');
  const rows = Array.isArray(daftar.json) ? daftar.json : ((daftar.json && daftar.json.rows) || []);
  cek('daftar pendampingan memuat Dewasa baru + Anak existing utuh',
    daftar.ok && rows.some(r => Number(r.klien_id) === dewasaId && r.klien_kategori === 'Dewasa')
    && rows.some(r => Number(r.id) === pendAnakId && r.klien_kategori === 'Anak'
      && r.jenis === 'Div.Pol' && r.status === 'Berjalan'),
    `${daftar.status} ${JSON.stringify(rows.map(r => [r.klien_id, r.klien_kategori]))}`);
  const saringDewasa = await api(sv.base, admin.cookie, 'GET',
    '/api/pendampingan?kategori=Dewasa');
  const rowsD = Array.isArray(saringDewasa.json) ? saringDewasa.json : ((saringDewasa.json && saringDewasa.json.rows) || []);
  cek('filter kategori=Dewasa hanya dewasa',
    saringDewasa.ok && rowsD.length >= 1
    && rowsD.every(r => r.klien_kategori === 'Dewasa'));
  const saringAnak = await api(sv.base, admin.cookie, 'GET',
    '/api/pendampingan?kategori=Anak');
  const rowsA = Array.isArray(saringAnak.json) ? saringAnak.json : ((saringAnak.json && saringAnak.json.rows) || []);
  cek('filter kategori=Anak hanya anak (existing tetap tampil)',
    saringAnak.ok && rowsA.some(r => Number(r.id) === pendAnakId)
    && rowsA.every(r => r.klien_kategori === 'Anak'));

  const publik = await (await fetch(sv.base + '/api/publik/statistik')).json();
  const harian = publik && publik.laporan_harian && publik.laporan_harian.harian;
  cek('statistik harian pendampingan_anak hanya anak + pendampingan_dewasa ada',
    !!harian && harian.pendampingan_anak && harian.pendampingan_anak.total === 1
    && harian.pendampingan_dewasa && harian.pendampingan_dewasa.total === 1
    && harian.pendampingan_dewasa.per_tahap.kepolisian === 1,
    JSON.stringify(harian && [harian.pendampingan_anak, harian.pendampingan_dewasa]));
} finally {
  await sv.berhenti();
}

console.log(`\nHasil v3.00: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
