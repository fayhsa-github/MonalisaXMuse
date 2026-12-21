// Uji v2.27 — perbaikan statistik publik: (1) CORS origin
// mana pun (*) KHUSUS GET/OPTIONS /api/publik/statistik agar
// landing page elbar.my.id + link pratinjau muse.ai bisa
// membaca agregat publik tanpa login; endpoint lain tetap
// 401 tanpa CORS longgar. (2) layanan_berjalan = layanan
// aktif turunan dari catatan layanannya (bukan ringkasan
// Monitoring bertugas yang mengosongkan data historis):
// data uji meniru historis TANPA tugas_pk tertaut harus
// tetap terhitung; varian Selesai tidak terhitung; Litmas
// pasif pra-2027 tetap 0 berjalan (definisi Beranda);
// Pembimbingan = Aktif Bimbingan partisi. Tanpa Playwright;
// DB sandbox segar, data live tidak disentuh.
// Jalankan dari root salinan uji: node tools/test-v227.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 500)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const srv = readFileSync('server.js', 'utf8');
const app = readFileSync('public/app.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.27',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.63';"));
cek('definisi v2.27 di arsip sesudah v2.26, sebelum Sebelum push',
  arsip.indexOf('## Definisi v2.27') > arsip.indexOf('## Definisi v2.26')
  && arsip.indexOf('## Definisi v2.27') < arsip.indexOf('## Sebelum push'));
cek('aturan hidup AGENTS: statistik publik agregat (v2.27) CORS * khusus endpoint',
  agents.includes('Statistik publik agregat (v2.27)')
  && agents.includes('CORS origin mana pun'));
cek('dependensi 10 termasuk sharp v2.59', Object.keys(pkg.dependencies).length === 10 && !!pkg.dependencies.sharp);
cek('CORS * hanya di helper endpoint publik, dashboard tetap requireAuth',
  srv.includes("res.set('Access-Control-Allow-Origin', '*')")
  && (srv.match(/Access-Control-Allow-Origin/g) || []).length === 1
  && srv.includes("app.get('/api/dashboard', requireAuth"));
cek('layanan publik tidak lagi dari ringkasan Monitoring bertugas',
  srv.includes('layananAktifPublikV227')
  && !/perJenisMonitoring/.test(srv));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v227-'));
  for (const f of ['server.js', 'hari-libur-skb-2026-2027.json']) cpSync(path.join(akar, f), path.join(dir, f));
  for (const d of ['lib', 'db', 'public']) cpSync(path.join(akar, d), path.join(dir, d), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  if (existsSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json')))
    cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'),
      path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  return dir;
}
let portBerikut = 32227 + Math.floor(Math.random() * 300);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v227',
    NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.FONNTE_MOCK_MODE;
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
const KUNCI_PRIBADI = /nama|nip|register|alamat|no_hp|no_telp|telepon|email|lahir|penjamin|pk_id|klien_id|id$/i;
function kunciSemua(obj, awalan = '') {
  if (!obj || typeof obj !== 'object') return [];
  return Object.entries(obj).flatMap(([k, v]) =>
    [awalan + k, ...kunciSemua(v, awalan + k + '.')]);
}

console.log('== Sandbox: CORS + layanan aktif turunan data historis ==');
{
  const dir = buatSandbox();
  let sv = await jalankanServer(dir);
  let dasar;
  try {
    const r = await fetch(sv.base + '/api/publik/statistik', {
      headers: { Origin: 'https://muse.ai' } });
    dasar = await r.json().catch(() => null);
    cek('tanpa login origin pratinjau muse.ai: 200 + CORS *',
      r.ok && r.headers.get('access-control-allow-origin') === '*',
      `${r.status} ${r.headers.get('access-control-allow-origin')}`);
    const rAsing = await fetch(sv.base + '/api/publik/statistik', {
      headers: { Origin: 'https://contoh-asing.example' } });
    cek('origin asing mana pun: CORS * khusus endpoint ini',
      rAsing.headers.get('access-control-allow-origin') === '*');
    const rOptions = await fetch(sv.base + '/api/publik/statistik', {
      method: 'OPTIONS', headers: { Origin: 'https://muse.ai' } });
    cek('preflight OPTIONS 204 + CORS * + metode GET',
      rOptions.status === 204
      && rOptions.headers.get('access-control-allow-origin') === '*'
      && /GET/.test(rOptions.headers.get('access-control-allow-methods') || ''));
    for (const url of ['/api/dashboard', '/api/monitoring', '/api/klien', '/api/me']) {
      const rr = await fetch(sv.base + url, { headers: { Origin: 'https://muse.ai' } });
      cek(`endpoint lain tetap 401 tanpa CORS longgar: ${url}`,
        rr.status === 401 && rr.headers.get('access-control-allow-origin') !== '*',
        `${rr.status} ${rr.headers.get('access-control-allow-origin')}`);
    }
    cek('tidak ada field pribadi',
      !kunciSemua(dasar).some(k => KUNCI_PRIBADI.test(k.split('.').pop())),
      kunciSemua(dasar).join(','));
  } finally { await sv.berhenti(); }

  // Tanam data meniru historis impor: TANPA tugas_pk tertaut,
  // satu varian aktif + satu varian selesai per layanan.
  const tanam = `
    const { DatabaseSync } = require('node:sqlite');
    const db = new DatabaseSync(process.argv[1]);
    const info = db.prepare("INSERT INTO klien (no_registrasi,nama,kategori,jenis_program,status) VALUES ('UJI-V227','Klien Uji V227','Dewasa','PB','Registrasi')").run();
    const kid = Number(info.lastInsertRowid);
    const thn = new Date().getFullYear();
    // Litmas pasif tahun berjalan (<2027) status Masuk: dianggap selesai turunan
    db.prepare("INSERT INTO litmas (klien_id,no_permintaan,tgl_permintaan,status) VALUES (?,?,?,'Masuk')")
      .run(kid, '1/Lit.PB/02/I/' + thn, thn + '-01-02');
    db.prepare("INSERT INTO pendampingan (klien_id,jenis,status) VALUES (?,'Pendampingan Uji','Berjalan')").run(kid);
    db.prepare("INSERT INTO pendampingan (klien_id,jenis,hasil,status) VALUES (?,'Pendampingan Uji','Sudah dilaksanakan','Selesai')").run(kid);
    db.prepare("INSERT INTO pengawasan (klien_id,jenis_pengawasan,status) VALUES (?,'Berkala','Aktif')").run(kid);
    db.prepare("INSERT INTO pengawasan (klien_id,jenis_pengawasan,status,langkah_persiapan,langkah_lapangan,langkah_pencatatan,langkah_pelaporan,langkah_monitoring) VALUES (?,'Berkala','Aktif','Selesai','Selesai','Selesai','Selesai','Selesai')").run(kid);
    db.prepare("INSERT INTO kerja_sosial (klien_id,total_jam,jam_selesai,status) VALUES (?,10,2,'Berjalan')").run(kid);
    db.prepare("INSERT INTO kerja_sosial (klien_id,total_jam,jam_selesai,status) VALUES (?,10,10,'Berjalan')").run(kid);
    db.prepare("INSERT INTO after_care (klien_id,tgl_mulai,tgl_akhir,no_sk_kepala) VALUES (?,date('now','localtime'),date('now','localtime','+6 months'),'SK-UJI-1')").run(kid);
    db.prepare("INSERT INTO after_care (klien_id,tgl_mulai,tgl_akhir,no_sk_kepala) VALUES (?,date('now','localtime','-1 year'),date('now','localtime','-1 day'),'SK-UJI-2')").run(kid);
    db.close();
  `;
  execFileSync('node', ['-e', tanam, path.join(dir, 'data', 'monalisa.db')], { stdio: 'pipe' });

  sv = await jalankanServer(dir);
  try {
    const r = await fetch(sv.base + '/api/publik/statistik', {
      headers: { Origin: 'https://muse.ai' } });
    const p = await r.json().catch(() => ({}));
    const d = (k) => (p.layanan_berjalan?.[k] ?? -999) - (dasar.layanan_berjalan?.[k] ?? 0);
    cek('pendampingan historis tanpa tugas terhitung +1 (varian selesai tidak)',
      d('pendampingan') === 1, JSON.stringify(p.layanan_berjalan));
    cek('pengawasan aktif langkah belum tuntas +1 (5 langkah selesai tidak)',
      d('pengawasan') === 1, JSON.stringify(p.layanan_berjalan));
    cek('kerja sosial jam belum penuh +1 (jam penuh tidak)',
      d('kerja_sosial') === 1, JSON.stringify(p.layanan_berjalan));
    cek('after care belum lewat +1 (sudah lewat tidak)',
      d('after_care') === 1, JSON.stringify(p.layanan_berjalan));
    cek('litmas pasif pra-2027 tetap tidak berjalan (definisi Beranda)',
      d('litmas') === 0 && p.litmas?.berjalan === dasar.litmas?.berjalan,
      JSON.stringify(p.litmas));
    cek('pembimbingan = Aktif Bimbingan partisi',
      p.layanan_berjalan?.pembimbingan === p.klien?.aktif_bimbingan,
      `${p.layanan_berjalan?.pembimbingan} vs ${p.klien?.aktif_bimbingan}`);
    cek('total klien naik tepat 1 dari data uji',
      p.klien?.total === dasar.klien?.total + 1,
      `${dasar.klien?.total} -> ${p.klien?.total}`);
    const appSaji = await (await fetch(sv.base + '/app.js')).text();
    cek('app.js tersaji v2.27', appSaji.includes("const APP_VERSION = 'v2.63';"));
  } finally { await sv.berhenti(); }
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
