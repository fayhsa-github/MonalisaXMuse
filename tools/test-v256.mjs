// Uji v2.58 — tingkat keamanan Surat Keluar dipilih operator
// SR/R/T/B, bawaan T klasifikasi klien/Litmas, tersimpan di buku.
// Surat Perintah tetap tanpa huruf keamanan dan tanpa tahun.
// Jalankan: node tools/test-v256.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';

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

for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('versi v2.58', app.includes("const APP_VERSION = 'v2.62';"));
cek('definisi v2.58 di arsip + aturan hidup AGENTS',
  /Definisi v2\.56/.test(arsip) && agents.includes('Tingkat keamanan Surat Keluar (v2.58'));
cek('server: SR/R/T/B + bawaan T kode PK. + tersimpan',
  srv.includes("SR: 'Sangat Rahasia'") && srv.includes("startsWith('PK.') ? 'T' : 'B'")
  && srv.includes('tingkat_keamanan'));
cek('form Pencatatan + antrean punya pilihan tingkat keamanan',
  app.includes('id="skTingkat"') && app.includes('antreanTingkat-')
  && app.includes('SR — Sangat Rahasia') && app.includes('T — Terbatas'));

const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v256-'));
for (const f of ['server.js', 'hari-libur-skb-2026-2027.json'])
  if (existsSync(f)) cpSync(f, path.join(dir, f));
for (const d of ['lib', 'db', 'public']) cpSync(d, path.join(dir, d), { recursive: true });
mkdirSync(path.join(dir, 'tools'), { recursive: true });
if (existsSync('tools/seed-ref-tindak-pidana.json'))
  cpSync('tools/seed-ref-tindak-pidana.json', path.join(dir, 'tools/seed-ref-tindak-pidana.json'));
mkdirSync(path.join(dir, 'data'), { recursive: true });
mkdirSync(path.join(dir, 'uploads'), { recursive: true });
symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
const port = 34256 + Math.floor(Math.random() * 300);
const proc = spawn('node', ['server.js'], {
  cwd: dir,
  env: { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v256-rahasia-sandbox' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let log = '';
proc.stdout.on('data', d => log += d);
proc.stderr.on('data', d => log += d);
const base = `http://127.0.0.1:${port}`;
async function api(cookie, method, url, body) {
  const r = await fetch(base + url, { method,
    headers: { ...(cookie ? { Cookie: cookie } : {}),
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks,
    cookie: (r.headers.getSetCookie ? r.headers.getSetCookie() : [])
      .map(c => String(c).split(';')[0]).join('; ') };
}
try {
  let halaman = '';
  for (let i = 0; i < 60 && !halaman; i++) {
    try { halaman = await (await fetch(base + '/')).text(); } catch { await tidur(400); }
  }
  cek('sandbox login tersaji kaki v2.58', halaman.includes('>v2.61<'), log.slice(-300));
  let login = await api(null, 'POST', '/api/login', { username: 'admin', password: 'admin123' });
  if (!login.ok) login = await api(null, 'POST', '/api/login', { username: 'admin', password: 'admin123X1' });
  if (login.ok && login.json.user && login.json.user.must_change_password) {
    const lama = login.json ? 'admin123' : 'admin123X1';
    await api(login.cookie, 'POST', '/api/change-password', { lama, baru: 'admin123X1' });
    login = await api(null, 'POST', '/api/login', { username: 'admin', password: 'admin123X1' });
  }
  cek('login Admin', login.ok, JSON.stringify(login.json));
  const cookie = login.cookie;
  const tahun = new Date().getFullYear();

  const buku = await api(cookie, 'GET', '/api/surat-keluar');
  const jenisPk = buku.json.jenis.find(j => j.kode === 'PK.07.01');
  const jenisKu = buku.json.jenis.find(j => j.kode === 'KU.01.02');
  cek('klasifikasi PK.07.01 + KU.01.02 tersedia', !!(jenisPk && jenisKu));

  const bawaan = await api(cookie, 'POST', '/api/surat-keluar',
    { jenis_id: jenisPk.id, perihal: 'Laporan Litmas uji v256' });
  cek('bawaan Litmas T: WP.10.PAS.8/T/PK.07.01/1/tahun + tersimpan',
    bawaan.json.nomor === `WP.10.PAS.8/T/PK.07.01/1/${tahun}`
    && bawaan.json.catatan.tingkat_keamanan === 'T'
    && bawaan.json.catatan.tingkat_keamanan_label === 'Terbatas',
    JSON.stringify(bawaan.json));

  const sr = await api(cookie, 'POST', '/api/surat-keluar',
    { jenis_id: jenisPk.id, tingkat_keamanan: 'SR', perihal: 'Surat sangat rahasia uji' });
  cek('pilihan SR, urutan lanjut 2 (tingkat tidak memisah antrean)',
    sr.json.nomor === `WP.10.PAS.8/SR/PK.07.01/2/${tahun}`
    && sr.json.catatan.tingkat_keamanan === 'SR', JSON.stringify(sr.json));

  const ku = await api(cookie, 'POST', '/api/surat-keluar',
    { jenis_id: jenisKu.id, perihal: 'Surat keuangan uji' });
  cek('klasifikasi lain bawaan B',
    ku.json.nomor === `WP.10.PAS.8/B/KU.01.02/1/${tahun}`
    && ku.json.catatan.tingkat_keamanan === 'B', JSON.stringify(ku.json));

  const salah = await api(cookie, 'POST', '/api/surat-keluar',
    { jenis_id: jenisPk.id, tingkat_keamanan: 'X', perihal: 'Uji salah' });
  cek('tingkat tidak dikenal ditolak 400', salah.status === 400, JSON.stringify(salah.json));

  // Antrean permohonan: baris permintaan langsung, operator memilih R.
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const adminId = db.prepare("SELECT id FROM users WHERE username='admin'").get().id;
  const info = db.prepare(`INSERT INTO permintaan_nomor_surat (litmas_id, pk_id)
    VALUES (999256, ?)`).run(adminId);
  db.close();
  const antrean = await api(cookie, 'POST',
    `/api/permintaan-nomor/${info.lastInsertRowid}/keluarkan`,
    { tingkat_keamanan: 'R' });
  cek('antrean: pilihan R diterbitkan, urutan lanjut 3',
    antrean.json.nomor === `WP.10.PAS.8/R/PK.07.01/3/${tahun}`,
    JSON.stringify(antrean.json));
  const buku2 = await api(cookie, 'GET', '/api/surat-keluar');
  const barisAntrean = buku2.json.rows.find(r => r.nomor === antrean.json.nomor);
  cek('catatan antrean tersimpan tingkat R + label Rahasia',
    !!barisAntrean && barisAntrean.tingkat_keamanan === 'R'
    && barisAntrean.tingkat_keamanan_label === 'Rahasia',
    JSON.stringify(barisAntrean));

  const perintah = await api(cookie, 'POST', '/api/surat-perintah',
    { perihal: 'Surat Perintah uji v256', tingkat_keamanan: 'SR' });
  cek('Surat Perintah tetap tanpa huruf keamanan + tanpa tahun',
    perintah.json.nomor === 'WP.10.PAS.8/PK.07.01/1', JSON.stringify(perintah.json));
} finally { proc.kill(); }

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
