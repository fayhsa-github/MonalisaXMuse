// v4.65 — Paginasi server + payload ringkas Klien/Litmas/
// Tugas/Alur, detail saat dibuka (Fayhsa 29 Des 2026 23:50
// WIB, perbaikan load urutan 1). Sandbox 2.000 episode
// generik, ukur ulang lawan jalur lama tanpa ringkas.
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { DatabaseSync: Database } = require('node:sqlite');
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama + (ok ? '' : ' ' + info)); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
for (const f of ['public/app.js', 'server.js',
  'lib/paginasi-ringkas-v465.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); } catch { cek('node --check ' + f, false); }
}
cek("APP_VERSION v4.65", app.includes("APP_VERSION = 'v4.95'"));

const modul = require('../lib/paginasi-ringkas-v465.js');
const gemuk = { id: 1, nama: 'Uji', legacy_json: 'x'.repeat(5000),
  nik: '123', alamat: 'jalan', pelaksanaan: { tahap: 'ANEV',
    label: 'Anev', checklist: [1, 2, 3],
    pengiriman_srikandi: { diputuskan: 1, status: 'X', rahasia: 'y' } },
  checkpoint_tahap: [1], checkpoint_terakhir: { label: 'Anev' },
  hasil_penggalian: { a: 'b' } };
const ringkas = modul.ringkasBaris('tugas', gemuk);
cek('ringkas buang field berat, simpan label/aksi',
  !('legacy_json' in ringkas) && !('nik' in ringkas)
  && !('checkpoint_tahap' in ringkas)
  && !('hasil_penggalian' in ringkas)
  && ringkas.pelaksanaan.tahap === 'ANEV'
  && !('checklist' in ringkas.pelaksanaan)
  && !('rahasia' in ringkas.pelaksanaan.pengiriman_srikandi)
  && JSON.stringify(ringkas).length < 400);
cek('parsePaginasi bawaan + jepit limit',
  modul.parsePaginasi({}, 20).limit === 20
  && modul.parsePaginasi({ page: '3', limit: '999' }).limit === 100
  && modul.parsePaginasi({ page: '3', limit: '20' }).offset === 40);
cek('server + UI memakai ringkas empat daftar',
  server.includes("require('./lib/paginasi-ringkas-v465')")
  && (app.match(/ringkas: '1'/g) || []).length >= 4
  && app.includes("lingkup=tugas-saya&ringkas=1")
  && app.includes("api('/api/tugas/' + id)"));

const akar = process.cwd();
const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v465-'));
for (const f of ['server.js', 'hari-libur-skb-2026-2027.json'])
  cpSync(path.join(akar, f), path.join(dir, f));
for (const d of ['lib', 'db', 'public'])
  cpSync(path.join(akar, d), path.join(dir, d), { recursive: true });
mkdirSync(path.join(dir, 'tools'), { recursive: true });
cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'),
  path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
mkdirSync(path.join(dir, 'data'), { recursive: true });
mkdirSync(path.join(dir, 'uploads'), { recursive: true });
symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
const port = 33465 + Math.floor(Math.random() * 300);
const env = { ...process.env, PORT: String(port),
  SESSION_SECRET: 'uji-v465-sandbox-saja' };
delete env.FONNTE_TOKEN; delete env.MONALISA_CONFIG_INSTANSI;
const anak = spawn('node', ['server.js'],
  { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
let log = ''; anak.stdout.on('data', d => { log += d; });
anak.stderr.on('data', d => { log += d; });
const base = `http://localhost:${port}`;
const tidur = ms => new Promise(r => setTimeout(r, ms));
async function loginMentah(u, p) {
  const r = await fetch(base + '/api/login', { method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: u, password: p }) });
  return { ok: r.ok, cookie: (r.headers.get('set-cookie') || '').split(';')[0],
    body: await r.json().catch(() => ({})) };
}
async function login(u, p) {
  let h = await loginMentah(u, p);
  if (h.ok && h.body.user?.must_change_password) {
    await fetch(base + '/api/change-password', { method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: h.cookie },
      body: JSON.stringify({ lama: p, baru: p + 'X1' }) });
    h = await loginMentah(u, p + 'X1');
  }
  h.id = h.body.user?.id; return h;
}
async function ukur(cookie, url) {
  const t0 = Date.now();
  const r = await fetch(base + url, { headers: { Cookie: cookie } });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch { /* */ }
  return { ok: r.ok, status: r.status, json,
    ms: Date.now() - t0, kb: Math.round(teks.length / 102.4) / 10 };
}
try {
  for (let i = 0; i < 120; i++) {
    try { const r = await fetch(base + '/'); if (r.ok) break; } catch { /* */ }
    await tidur(500);
  }
  const admin = await login('admin', 'admin123');
  const pk = await login('fayhsa', 'fayhsa123');
  cek('login admin + PK', admin.ok && pk.ok, log.slice(-300));
  const db = new Database(path.join(dir, 'data', 'monalisa.db'));
  const gemukJson = JSON.stringify({ riwayat: 'x'.repeat(1200) });
  db.exec('BEGIN');
  const insK = db.prepare(`INSERT INTO klien
    (no_registrasi,nama,kategori,jenis_program,status,pk_id,legacy_json)
    VALUES (?,?,?,?,?,?,?)`);
  const insL = db.prepare(`INSERT INTO litmas
    (klien_id,no_permintaan,pemohon,tgl_permintaan,tgl_diterima,deadline,pk_id,status,jenis_litmas,rekomendasi,legacy_json)
    VALUES (?,?,?,?,?,?,?,?,?,?,?)`);
  const insA = db.prepare(`INSERT INTO alur_kasus
    (klien_id,litmas_id,jenis_usulan,tahap,status,pk_id,created_at,updated_at)
    VALUES (?,?, 'Litmas','PELAKSANAAN','BERJALAN',?,datetime('now'),datetime('now'))`);
  const insT = db.prepare(`INSERT INTO tugas_pk
    (pk_id,klien_id,litmas_id,alur_id,jenis_tugas,deskripsi,status,created_at)
    VALUES (?,?,?,?,'Laksanakan Litmas PB',?,'DIPROSES',datetime('now'))`);
  let tugasPertama = null;
  for (let i = 1; i <= 2000; i++) {
    const kid = Number(insK.run(
      String(i).padStart(4, '0') + '/DW/XII/2026',
      'Klien Generik ' + i, i % 5 ? 'Dewasa' : 'Anak', 'PB',
      'Registrasi', pk.id, gemukJson).lastInsertRowid);
    const lit = Number(insL.run(kid, i + '/Lit.PB/01/XII/2026',
      'Lapas Generik', '2026-12-01', '2026-12-02', '2026-12-16',
      pk.id, 'Diproses', 'PB', 'Rekomendasi generik ' + i,
      gemukJson).lastInsertRowid);
    const alur = Number(insA.run(kid, lit, pk.id).lastInsertRowid);
    const tgs = Number(insT.run(pk.id, kid, lit, alur,
      'Deskripsi generik ' + i).lastInsertRowid);
    if (!tugasPertama) tugasPertama = tgs;
  }
  db.exec('COMMIT'); db.close();

  const daftar = [
    ['Klien', '/api/klien?ringkas=1&page=1&limit=50', '/api/klien'],
    ['Litmas', '/api/litmas?ringkas=1&page=1&limit=20&tahun=semua', '/api/litmas?tahun=semua'],
    ['Tugas', '/api/tugas?ringkas=1&page=1&limit=20', '/api/tugas'],
    ['Alur', '/api/alur?ringkas=1&page=1&limit=20&terdaftar=1', '/api/alur?terdaftar=1'],
  ];
  for (const [nama, urlRingkas, urlLama] of daftar) {
    const r = await ukur(admin.cookie, urlRingkas);
    const rows = r.json?.rows || [];
    console.log(`  ukur ${nama} ringkas: ${r.ms} ms, ${r.kb} KB, `
      + `${rows.length} baris, total ${r.json?.total}`);
    cek(nama + ' ringkas berpaginasi total 2000+',
      r.ok && rows.length <= 50 && r.json.total >= 2000
      && r.json.totalPages >= 40, JSON.stringify(r.json).slice(0, 200));
    cek(nama + ' ringkas tanpa legacy_json',
      !JSON.stringify(rows).includes('legacy_json'));
    const lama = await ukur(admin.cookie, urlLama);
    console.log(`  ukur ${nama} lama   : ${lama.ms} ms, ${lama.kb} KB`);
    cek(nama + ' ringkas jauh lebih ringan dari lama',
      r.kb < lama.kb / 5, `${r.kb} vs ${lama.kb} KB`);
  }
  const tgsSaya = await ukur(pk.cookie,
    '/api/tugas?lingkup=tugas-saya&ringkas=1&page=2&limit=20');
  cek('Tugas Saya halaman 2 + hitung status server',
    tgsSaya.ok && tgsSaya.json.rows.length === 20
    && tgsSaya.json.total >= 2000
    && tgsSaya.json.hitung_status.DIPROSES >= 2000,
    JSON.stringify(tgsSaya.json).slice(0, 200));
  console.log(`  ukur Tugas Saya ringkas: ${tgsSaya.ms} ms, ${tgsSaya.kb} KB`);
  const detail = await ukur(pk.cookie, '/api/tugas/' + tugasPertama);
  cek('detail tugas saat dibuka memuat pelaksanaan+checkpoint',
    detail.ok && 'pelaksanaan' in detail.json
    && Array.isArray(detail.json.checkpoint_tahap),
    JSON.stringify(detail.json).slice(0, 200));
} finally {
  anak.kill('SIGTERM');
}
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
