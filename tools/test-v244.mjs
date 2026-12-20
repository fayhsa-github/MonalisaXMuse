// Uji v2.44 — kode klasifikasi dan jenis surat disesuaikan sumber
// resmi (Fayhsa: "Kode klasifikasi dan jenisnya disesuaikan ya").
// Referensi db/ref-klasifikasi-surat.json diverifikasi terhadap PDF
// Lampiran II Permen Imipas 8/2026: 387 kode (ekstrak lama 230 tidak
// lengkap). Jenis Surat tetap Surat Perintah / Surat Keluar,
// terpisah dari Klasifikasi. Seed upgrade DB lama memperbaiki label
// resmi tanpa menghidupkan pilihan nonaktif Admin.
// Jalankan: node tools/test-v244.mjs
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
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const ref = JSON.parse(readFileSync('db/ref-klasifikasi-surat.json', 'utf8'));

// ---------- sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v244-'));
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
let portBerikut = 32444 + Math.floor(Math.random() * 300);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v244-rahasia-sandbox' };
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




console.log('== Referensi klasifikasi resmi ==');
cek('APP_VERSION v2.44', app.includes("const APP_VERSION = 'v2.45';"));
cek('definisi v2.44 di arsip', arsip.includes('## Definisi v2.44'));
cek('aturan hidup v2.44 di AGENTS', agents.includes('v2.44') && agents.includes('387'));
cek('387 kode klasifikasi', ref.length === 387, String(ref.length));
cek('kode tidak duplikat', new Set(ref.map(r => r.kode)).size === 387);
cek('nama/bidang tidak kosong', ref.every(r => r.nama && r.bidang && r.kode));
const perKode = Object.fromEntries(ref.map(r => [r.kode, r]));
cek('PK.07.01 Penelitian Kemasyarakatan',
  perKode['PK.07.01'].nama === 'Penelitian Kemasyarakatan'
  && perKode['PK.07.01'].grup === 'Pembimbingan Kemasyarakatan');
cek('PK.07.02 Pendampingan + Keadilan Restoratif',
  perKode['PK.07.02'].nama === 'Pendampingan Klien Pemasyarakatan dan Upaya Keadilan Restoratif Pemasyarakatan');
cek('PK.07.03 Pembimbingan Klien', perKode['PK.07.03'].nama === 'Pembimbingan Klien Pemasyarakatan');
cek('PK.07.04 Pengawasan Klien', perKode['PK.07.04'].nama === 'Pengawasan Klien Pemasyarakatan');
cek('PK.07.05 Pertimbangan Pembimbingan Klien',
  perKode['PK.07.05'].nama === 'Pertimbangan Pemasyarakatan Pembimbingan Klien Pemasyarakatan');
cek('kode salah lama hilang, kode resmi KS ada',
  !perKode['KS.03.01'] && !perKode['KS.04.01'] && !perKode['KS.05.01'] && !perKode['KS.06.01']
  && !!perKode['KS.03'] && !!perKode['KS.04'] && !!perKode['KS.05'] && !!perKode['KS.06']);
cek('kode yang dulu hilang kini ada (PR.03, SA.12, SM, PS, TI.02.01, OT.04)',
  ['PR.03','PR.05.01','SA.12','SM.01.01','PS.02.02','TI.02.01','OT.04','GR.04.01']
    .every(k => !!perKode[k]));
cek('bidang OT resmi Tata Laksana', perKode['OT.01.01'].bidang === 'Organisasi dan Tata Laksana');
cek('tidak ada sisa ekstrak rusak di nama',
  ref.every(r => !/JENIS ARSIP|- \d+$|PerundangUndangan/.test(r.nama)));
cek('Jenis Surat terpisah dari Klasifikasi di UI',
  app.includes('<option value="KELUAR">Surat Keluar</option>')
  && app.includes('<option value="PERINTAH">Surat Perintah</option>')
  && app.includes('<h2>Klasifikasi Surat</h2>'));

console.log('== Sandbox upgrade DB lama ==');
const dir = buatSandbox();
let sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Admin', admin.ok);
  await sv.berhenti();
  // Jadikan DB seperti lama: label PK.07.01 lama, kode salah aktif,
  // satu klasifikasi resmi dinonaktifkan Admin, satu kode buatan Admin.
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.exec(`DELETE FROM jenis_surat WHERE kode IN ('SM.01.01','PS.02.02','PR.03','KS.03');
    UPDATE jenis_surat SET nama='Litmas' WHERE buku='KELUAR' AND kode='PK.07.01';
    UPDATE jenis_surat SET nama='Surat Perintah' WHERE buku='PERINTAH' AND kode='PK.07.01';
    UPDATE jenis_surat SET nama='Nama Rusak Lama' WHERE kode='KU.01.01';
    UPDATE jenis_surat SET aktif=0 WHERE kode='UM.01.01';
    INSERT INTO jenis_surat (buku,nama,kode,ber_tahun,aktif,bidang)
      VALUES ('KELUAR','Permintaan dan Pengelolaan Data Kerja Sama (dalam negeri dan luar negeri)','KS.03.01',1,1,'Kerja Sama'),
             ('KELUAR','Klasifikasi Buatan Admin','XX.99.01',1,1,'Umum');`);
  db.close();
  sv = await jalankanServer(dir);
  const admin2 = await login(sv.base, 'admin', 'admin123');
  const buku = await api(sv.base, admin2.cookie, 'GET', '/api/surat-perintah');
  const jenis = (buku.json && buku.json.jenis) || [];
  const pk = jenis.find(j => j.kode === 'PK.07.01');
  cek('label PK.07.01 diperbaiki jadi Penelitian Kemasyarakatan',
    !!pk && pk.nama === 'Penelitian Kemasyarakatan', JSON.stringify(pk));
  cek('klasifikasi PERINTAH aktif >=385 (387 dikurangi nonaktif Admin)',
    jenis.length >= 385, 'jumlah=' + jenis.length);
  cek('kode yang dulu hilang ter-seed lagi',
    ['SM.01.01','PS.02.02','PR.03'].every(k => jenis.some(j => j.kode === k)));
  cek('pilihan nonaktif Admin tidak dihidupkan',
    !jenis.some(j => j.kode === 'UM.01.01'));
  const db2 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'), { readOnly: true });
  const salah = db2.prepare("SELECT aktif FROM jenis_surat WHERE kode='KS.03.01'").get();
  cek('kode salah lama KS.03.01 dinonaktifkan, tidak dihapus', !!salah && salah.aktif === 0);
  const buatan = db2.prepare("SELECT aktif,nama FROM jenis_surat WHERE kode='XX.99.01'").get();
  cek('kode buatan Admin tidak disentuh', !!buatan && buatan.aktif === 1);
  const ku = db2.prepare("SELECT nama FROM jenis_surat WHERE buku='KELUAR' AND kode='KU.01.01'").get();
  cek('nama rusak lama diperbaiki resmi',
    !!ku && ku.nama === 'Pedoman, Petunjuk, dan Administrasi Pelaksanaan Anggaran', ku && ku.nama);
  const hitung = db2.prepare('SELECT buku, COUNT(DISTINCT kode) n FROM jenis_surat GROUP BY buku').all();
  cek('kedua buku memuat 387 kode resmi (+buatan/salah lama)',
    hitung.every(h => h.n >= 387), JSON.stringify(hitung));
  db2.close();
} finally { await sv.berhenti(); }

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
