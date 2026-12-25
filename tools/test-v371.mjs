// Uji v3.71 — serapan tertunda: header tabel Mona dua
// kolom web rata kanan (Fayhsa 25 Des 2026 04:30 WIB),
// pengantar/penutup Mona mobile (07:02 WIB), daftar
// klien mobile Aktif Bimbingan saja (09:12-09:17 WIB).
// Sandbox, tanpa Playwright. Jalankan: node tools/test-v371.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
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
cek('APP_VERSION v3.71 satu sumber',
  app.includes("const APP_VERSION = 'v3.71';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.71 sesudah v3.70 + aturan hidup',
  arsip.indexOf('## Definisi v3.71') > arsip.indexOf('## Definisi v3.70')
  && agents.includes('Serapan tertunda Mona + daftar klien mobile'));
cek('header tabel Mona dua kolom web: kolom 1 kiri, kolom 2 kanan',
  app.includes("tabel.kolom.length === 2 ? ' mona-tabel-dua'")
  && css.includes('table.mona-tabel.mona-tabel-dua thead th:nth-child(1),table.mona-tabel.mona-tabel-dua tbody td:nth-child(1){text-align:left;width:58%}')
  && css.includes('table.mona-tabel.mona-tabel-dua thead th:nth-child(2),table.mona-tabel.mona-tabel-dua tbody td:nth-child(2){text-align:right;width:42%}'));
cek('pengantar/penutup Mona mobile diteruskan pola web',
  srv.includes('pengantar: hasil.tabel && hasil.pengantar')
  && srv.includes('penutup: hasil.tabel && hasil.penutup'));
cek('submenu Admin API gelap: aktif ink, hover/ikon emas cerah',
  css.includes('html[data-tema="gelap"] .admin-submenu-item{color:var(--ink-2)}')
  && css.includes('html[data-tema="gelap"] .admin-submenu-item:hover{background:var(--pastel-2);color:var(--gold-cerah)}')
  && css.includes('html[data-tema="gelap"] .admin-submenu-item.active{background:linear-gradient(180deg,var(--pastel-2),var(--pastel));color:var(--ink);border-color:#33507c}')
  && css.includes('html[data-tema="gelap"] .admin-submenu-item.active .admin-submenu-ikon{color:var(--gold-cerah)}'));
cek('tab sejenis gelap tetap terbaca (adaptif/p360/modal)',
  css.includes('html[data-tema="gelap"] .tab-adaptif button.active,')
  && css.includes('html[data-tema="gelap"] .p360-tabs button.active{background:var(--pastel-2);color:var(--ink)}')
  && css.includes('.modal-tabs button.active{background:linear-gradient(135deg,var(--navy-soft),var(--navy-deep));color:#fff}'));
cek('daftar klien mobile Aktif Bimbingan saja di kode',
  srv.includes('total_aktif: total')
  && /saringanAktif = `k\.arsip_pada IS NULL[\s\S]{0,200}klienAktifSQL\('k'\)/.test(srv));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v371-'));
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
  const port = 39371 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v371-sandbox' };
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
  return { status: r.status, body: await r.json().catch(() => ({})) };
}
const dir = buatSandbox();
let sv = await jalankanServer(dir);
await sv.berhenti();
{
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const pkA = db.prepare("SELECT * FROM users WHERE username='pk_contoh'").get();
  db.prepare('UPDATE users SET must_change_password=0 WHERE id=?').run(pkA.id);
  const geser = (hari) => new Date(Date.now() + hari * 86400000)
    .toISOString().slice(0, 10);
  const buatKlien = (nama, mulai) => Number(db.prepare(`INSERT INTO klien
    (no_registrasi, nama, nik, alamat, kategori, jenis_program, pk_id, status, tgl_mulai, tgl_akhir)
    VALUES (?, ?, '3200000000000371', 'Alamat Rahasia 371', 'Dewasa', 'PB', ?, 'Pembimbingan', ?, ?)`)
    .run('REG371-' + nama, nama, String(pkA.id), mulai, geser(300))
    .lastInsertRowid);
  // 5 aktif bimbingan sungguhan (noreg lama PB + kedudukan
  // PB Aktif), tgl_mulai sebulan lalu bervariasi supaya
  // wajib lapor berikutnya jatuh minggu ini.
  for (let i = 1; i <= 5; i++) {
    const id = buatKlien('Klien371-' + i, geser(-34 + i));
    db.prepare('UPDATE klien SET no_register_lama=? WHERE id=?')
      .run('PB.371.' + i, id);
    db.prepare(`INSERT INTO kedudukan_hukum
      (klien_id, tahap, program, tgl_mulai, tgl_akhir, pk_id, status)
      VALUES (?, 'PASCA_AJUDIKASI', 'PB', ?, ?, ?, 'Aktif')`)
      .run(id, geser(-34 + i), geser(300), pkA.id);
  }
  // 3 belum aktif caseload sama: tidak tampil/terhitung.
  for (let i = 1; i <= 3; i++) buatKlien('KlienBelum371-' + i, geser(-30));
  db.close();
}
console.log('== Sandbox: klien aktif saja + Mona mobile ==');
sv = await jalankanServer(dir);
try {
  let x = await panggil(sv.base, '/api/mobile/v1/login',
    { metode: 'POST', body: { username: 'pk_contoh', password: 'pk123',
      perangkat_nama: 'HP Uji371', platform: 'android' } });
  cek('login PK terbit token', x.status === 200 && !!x.body.akses_token,
    x.status);
  const token = x.body.akses_token;

  x = await panggil(sv.base, '/api/mobile/v1/klien', { token });
  cek('daftar hanya Aktif Bimbingan, total = total_aktif',
    x.status === 200 && x.body.total === x.body.total_aktif
    && x.body.klien.length === x.body.total
    && x.body.klien.filter(k => k.nama.startsWith('Klien371-')).length === 5
    && x.body.klien.every(k => !k.nama.startsWith('KlienBelum371')
      && k.status_label === 'Aktif Bimbingan')
    && !JSON.stringify(x.body).includes('Alamat Rahasia')
    && !JSON.stringify(x.body).includes('3200000000000371'),
    JSON.stringify({ total: x.body.total,
      n: x.body.klien && x.body.klien.length }));
  x = await panggil(sv.base, '/api/mobile/v1/klien?cari=KlienBelum371',
    { token });
  cek('pencarian hanya di dalam klien Aktif Bimbingan',
    x.body.total === 0 && x.body.klien.length === 0);

  x = await panggil(sv.base, '/api/mobile/v1/mona', { metode: 'POST',
    token, body: { pertanyaan: 'siapa yang wajib lapor minggu ini?' } });
  cek('Mona mobile: pengantar + tabel + penutup diteruskan',
    x.status === 200 && 'pengantar' in x.body && 'penutup' in x.body
    && (!x.body.tabel || (!!x.body.pengantar && !!x.body.penutup))
    && !!x.body.jawaban,
    JSON.stringify(x.body).slice(0, 400));
  cek('tabel Mona mobile terisi persis, tanpa daftar dobel di pengantar',
    !x.body.tabel || (x.body.tabel.baris.length > 0
      && !/^- /m.test(x.body.pengantar || '')),
    JSON.stringify(x.body.tabel).slice(0, 300));
} finally {
  await sv.berhenti();
}
console.log(`\nHasil v3.71: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
