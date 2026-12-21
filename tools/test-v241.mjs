// Uji v2.41 — Perbaikan form Buku Surat Perintah (laporan Fayhsa
// v2.40 di perangkatnya: klasifikasi kosong + tautan Tugas Litmas
// tidak ada pilihannya). Skenario upgrade DB lama v2.37 (jenis_surat
// KELUAR lengkap + PERINTAH hanya PK.07.01, ada duplikat kode lama
// yang menggagalkan indeks unik, label rusak) lalu upgrade: seed 230
// klasifikasi PERINTAH harus terisi berlabel, pilihan Tugas Litmas
// PK terisi semua tugasnya (termasuk tautan episode, bukan halaman
// pertama), pesan jujur bila kosong, khusus PK tetap.
// Jalankan: node tools/test-v241.mjs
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

// ---------- sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v241-'));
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
let portBerikut = 32441 + Math.floor(Math.random() * 300);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v241-rahasia-sandbox' };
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



console.log('== Sintaks + versi + aturan ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION = v2.41 tepat satu',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.55';"));
cek('definisi v2.41 di arsip sesudah v2.40, sebelum Sebelum push',
  arsip.indexOf('## Definisi v2.41') > arsip.indexOf('## Definisi v2.40')
  && arsip.indexOf('## Definisi v2.41') < arsip.indexOf('## Sebelum push'));
cek('aturan hidup AGENTS: perbaikan form surat perintah v2.41',
  agents.includes('v2.41'));
cek('UI pesan jujur klasifikasi/tugas kosong + label cadangan',
  app.includes('Klasifikasi belum tersedia')
  && app.includes('Tidak ada tugas Penelitian Kemasyarakatan yang berjalan')
  && app.includes('j.label ||'));
cek('UI tautan Litmas khusus PK tetap',
  app.includes("ME.peran === 'PK'") && app.includes('tugas_litmas'));
cek('UI pilihan bawaan PK.07.01 terpilih eksplisit',
  app.includes("j.kode === 'PK.07.01' ? ' selected'"));


console.log('== Sandbox upgrade DB lama v2.37 -> v2.41 ==');
const dir = buatSandbox();
let sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Admin', admin.ok);
  const tahun = new Date().getFullYear();
  const rPk = await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'pk_uji241', password: 'uji12345', nama: 'PK Uji 241',
      peran: 'PK', jabatan_fungsional: 'PK_MUDA', nip: '199001012020012410' });
  const pkId = rPk.json && rPk.json.id;
  cek('user PK uji dibuat', !!pkId, JSON.stringify(rPk.json));
  await sv.berhenti();

  // --- Jadikan DB seperti v2.37 di perangkat Fayhsa ---
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.exec("DELETE FROM jenis_surat WHERE buku='PERINTAH' AND kode<>'PK.07.01'");
  db.exec('DROP INDEX IF EXISTS idx_jenis_surat_buku_kode');
  // Duplikat kode lama (jenis manual) yang menggagalkan indeks unik:
  db.prepare(`INSERT INTO jenis_surat (buku, nama, kode, ber_tahun, aktif, bidang)
    VALUES ('PERINTAH', 'Sprint Manual Lama', 'PK.07.01', 1, 1, NULL)`).run();
  // Label rusak pada satu klasifikasi KELUAR:
  db.prepare("UPDATE jenis_surat SET nama='', bidang=NULL WHERE buku='KELUAR' AND kode='KU.01.02'").run();
  const sebelum = db.prepare(
    "SELECT buku, COUNT(*) n FROM jenis_surat GROUP BY buku").all();
  console.log('  jenis_surat sebelum upgrade:', JSON.stringify(sebelum));

  // 55 tugas Litmas langsung + 1 tugas tautan episode (litmas_id NULL,
  // kedudukan -> alur_kasus -> litmas) milik PK yang sama.
  const insKlien = db.prepare(`INSERT INTO klien (no_registrasi, nama, kategori, jenis_program)
    VALUES (?, ?, 'Dewasa', 'PB')`);
  const insLitmas = db.prepare(`INSERT INTO litmas (klien_id, no_permintaan, pk_id, status)
    VALUES (?, ?, ?, 'Diproses')`);
  const insTugas = db.prepare(`INSERT INTO tugas_pk
    (pk_id, klien_id, litmas_id, jenis_tugas, status) VALUES (?,?,?,'Litmas PB','DIPROSES')`);
  let litmasTerakhir = null;
  for (let i = 1; i <= 55; i++) {
    const kid = Number(insKlien.run(`9${String(i).padStart(3, '0')}/DW/I/${tahun}`, `Klien Uji 241-${i}`).lastInsertRowid);
    const lid = Number(insLitmas.run(kid, `${900 + i}/Lit.PB/1/I/${tahun}`, pkId).lastInsertRowid);
    insTugas.run(pkId, kid, lid);
    litmasTerakhir = lid;
  }
  const kidEp = Number(insKlien.run(`9999/DW/I/${tahun}`, 'Klien Episode 241').lastInsertRowid);
  const litEp = Number(insLitmas.run(kidEp, `999/Lit.PB/1/I/${tahun}`, pkId).lastInsertRowid);
  const kedId = Number(db.prepare(`INSERT INTO kedudukan_hukum
    (klien_id, jenis, program, status, tahap) VALUES (?, 'Litmas PB', 'PB', 'Aktif', 'PASCA_AJUDIKASI')`)
    .run(kidEp).lastInsertRowid);
  db.prepare(`INSERT INTO alur_kasus (klien_id, kedudukan_id, litmas_id, jenis_usulan, tahap, status, pk_id)
    VALUES (?,?,?,'PB','SURAT_TUGAS','BERJALAN',?)`).run(kidEp, kedId, litEp, pkId);
  db.prepare(`INSERT INTO tugas_pk (pk_id, klien_id, kedudukan_id, jenis_tugas, status)
    VALUES (?,?,?,'Litmas PB','DIPROSES')`).run(pkId, kidEp, kedId);
  db.prepare(`INSERT INTO surat_perintah (litmas_id, klien_id, pk_id, nomor)
    VALUES (?,?,?, 'WP.10.PAS.8/PK.07.01/…..')`).run(litEp, kidEp, pkId);
  db.close();

  // --- Upgrade: server v2.41 start di DB lama itu ---
  sv = await jalankanServer(dir);
  const pk = await login(sv.base, 'pk_uji241', 'uji12345');
  cek('login PK sesudah upgrade', pk.ok);
  const buku = await api(sv.base, pk.cookie, 'GET', '/api/surat-perintah');
  const jenis = (buku.json && buku.json.jenis) || [];
  cek('klasifikasi PERINTAH terisi >=230 sesudah upgrade DB lama',
    jenis.length >= 230, 'jumlah=' + jenis.length);
  cek('semua klasifikasi berlabel tidak kosong',
    jenis.every(j => j.label && j.label.includes(j.kode) && j.nama),
    JSON.stringify(jenis.filter(j => !j.label || !j.nama).slice(0, 3)));
  cek('kode klasifikasi tidak dobel di daftar form',
    new Set(jenis.map(j => j.kode)).size === jenis.length);
  cek('bawaan PK.07.01 ada dan aktif',
    jenis.some(j => j.kode === 'PK.07.01' && j.aktif));
  cek('cari keuangan/kepegawaian/umum ketemu di PERINTAH',
    jenis.some(j => /keuangan/i.test(j.label))
    && jenis.some(j => /kepegawaian|sdm aparatur/i.test(j.label))
    && jenis.some(j => j.kode.startsWith('UM.')));
  const tugasLitmas = (buku.json && buku.json.tugas_litmas) || [];
  cek('pilihan Tugas Litmas PK terisi semua (55 langsung + 1 episode)',
    tugasLitmas.length === 56, 'jumlah=' + tugasLitmas.length);
  cek('tugas episode (litmas_id tugas NULL) ikut pilihan',
    tugasLitmas.some(t => Number(t.litmas_id) === litEp));
  cek('tugas ke-55 (di luar halaman pertama) ikut pilihan',
    tugasLitmas.some(t => Number(t.litmas_id) === litmasTerakhir));
  cek('pilihan tugas berlabel nama klien',
    tugasLitmas.every(t => t.klien_nama));

  // Ambil nomor tertaut tugas episode: diterima + draft terisi.
  const ambil = await api(sv.base, pk.cookie, 'POST', '/api/surat-perintah',
    { perihal: 'Surat Perintah pelaksanaan Litmas — Klien Episode 241', litmas_id: litEp });
  cek('ambil nomor tertaut episode diterima',
    ambil.ok && /^WP\.10\.PAS\.8\/PK\.07\.01\/\d+$/.test(ambil.json.nomor || ''),
    JSON.stringify(ambil.json));

  // Non-PK: tidak ada pilihan tugas Litmas (khusus PK, keputusan Fayhsa).
  const admin2 = await login(sv.base, 'admin', 'admin123');
  const bukuAdmin = await api(sv.base, admin2.cookie, 'GET', '/api/surat-perintah');
  cek('non-PK tidak menerima pilihan Tugas Litmas',
    !bukuAdmin.json.tugas_litmas || bukuAdmin.json.tugas_litmas.length === 0);
  cek('klasifikasi PERINTAH juga terisi untuk Admin',
    (bukuAdmin.json.jenis || []).length >= 230);

  // Label KELUAR yang rusak diperbaiki seed.
  const jenisSurat = await api(sv.base, admin2.cookie, 'GET', '/api/jenis-surat?q=KU.01.02');
  const kuKeluar = ((jenisSurat.json && jenisSurat.json.keluar) || [])
    .find(j => j.kode === 'KU.01.02');
  cek('label klasifikasi KELUAR rusak diperbaiki',
    !!kuKeluar && !!kuKeluar.nama && kuKeluar.label.includes(kuKeluar.nama),
    JSON.stringify(kuKeluar));

  // Cache-busting: index tersaji menunjuk app.js/style.css ber-cap
  // hash isi + no-store, aset ber-cap itu benar-benar v2.41 —
  // cache app.js lama tidak berpasangan dengan index baru.
  const idx = await fetch(sv.base + '/');
  const htmlIdx = await idx.text();
  const capApp = /src="app\.js\?v=([0-9a-f]{12})"/.exec(htmlIdx);
  const capCss = /href="style\.css\?v=([0-9a-f]{12})"/.exec(htmlIdx);
  cek('index: app.js + style.css ber-cap hash isi',
    !!capApp && !!capCss, htmlIdx.slice(0, 200));
  cek('index no-store', /no-store/.test(idx.headers.get('cache-control') || ''));
  if (capApp) {
    const rApp = await fetch(`${sv.base}/app.js?v=${capApp[1]}`);
    const teksApp = await rApp.text();
    cek('app.js ber-cap tersaji v2.41 + form surat perintah baru',
      teksApp.includes("const APP_VERSION = 'v2.55';")
      && teksApp.includes('spJenisHint')
      && teksApp.includes('Tidak ada tugas Penelitian Kemasyarakatan yang berjalan'));
    cek('app.js no-store', /no-store/.test(rApp.headers.get('cache-control') || ''));
  }

  // Restart lagi: seed idempoten, tidak dobel.
  await sv.berhenti();
  sv = await jalankanServer(dir);
  const pk2 = await login(sv.base, 'pk_uji241', 'uji12345');
  const buku2 = await api(sv.base, pk2.cookie, 'GET', '/api/surat-perintah');
  cek('restart: klasifikasi tetap >=230 tidak dobel',
    (buku2.json.jenis || []).length === jenis.length,
    `sebelum=${jenis.length} sesudah=${(buku2.json.jenis || []).length}`);
} finally {
  await sv.berhenti();
}
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
