// Uji v3.83 — Monitoring Progres Litmas menu tersendiri
// (Fayhsa 25 Des 2026 21:40-21:41 WIB): pipeline 9 tahap
// satu sumber Beranda, bawaan berjalan semua tahun belum
// selesai (Litmas 2026 tetap masuk sampai selesai),
// filter tahun/jenis/PK/tahap, macet + sisa hari, hak
// akses PK caseload / pejabat seksi / Admin / Kepala,
// web + mobile. Sandbox, tanpa Playwright.
// Jalankan: node tools/test-v383.mjs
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
const server = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const appMobile = readFileSync('../monalisa-mobile/App.js', 'utf8');
const apiMobile = readFileSync('../monalisa-mobile/src/api.js', 'utf8');
console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' });
    cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.83 satu sumber',
  app.includes("const APP_VERSION = 'v3.83';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.83 sesudah v3.82 + aturan hidup',
  arsip.indexOf('## Definisi v3.83') > arsip.indexOf('## Definisi v3.82')
  && agents.includes('Monitoring Progres Litmas menu tersendiri (v3.83'));
cek('web: menu tersendiri + render + filter lengkap',
  app.includes("['monitoring-litmas', 'Monitoring Progres Litmas'")
  && app.includes('async function renderMonitoringLitmas')
  && app.includes("api('/api/monitoring-litmas?'")
  && app.includes('monlitTahun') && app.includes('monlitJenis')
  && app.includes('monlitPk') && app.includes('monlitTahap')
  && app.includes('Hanya yang macet'));
cek('server: satu fungsi web+mobile + modul matriks',
  server.includes('function monitoringProgresLitmasV383')
  && server.includes("app.get('/api/monitoring-litmas'")
  && server.includes("app.get('/api/mobile/v1/monitoring-litmas'")
  && server.includes("kode: 'monitoring-litmas'")
  && server.includes("'monitoring-litmas': { 'KEPALA': [1, 0, 0, 0]"));
cek('auto update berkala tanpa muat ulang web+mobile',
  app.includes('window.__monlitTimer')
  && app.includes('Menyegarkan otomatis tiap 30 detik')
  && server.includes('diperbarui_pada')
  && appMobile.includes('Auto update berkala 30 detik'));
cek('mobile: pintu Beranda + layar tersendiri + api',
  appMobile.includes('function LayarMonitoringLitmas')
  && appMobile.includes('Monitoring Progres Litmas')
  && appMobile.includes('onBukaMonlit')
  && apiMobile.includes('ambilMonitoringLitmas')
  && apiMobile.includes('/api/mobile/v1/monitoring-litmas?'));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v383-'));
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
  const port = 39383 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v383-rahasia-sandbox' };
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
async function panggil(base, jalur, { metode = 'GET', body, cookie, token } = {}) {
  const r = await fetch(base + jalur, { method: metode,
    headers: { 'Content-Type': 'application/json',
      ...(cookie ? { Cookie: cookie } : {}),
      ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined });
  return { status: r.status,
    cookie: (r.headers.getSetCookie ? r.headers.getSetCookie() : [])
      .map(c => c.split(';')[0]).join('; '),
    body: await r.json().catch(() => ({})) };
}
const tglGeser = (hari) => {
  const d = new Date(); d.setDate(d.getDate() + hari);
  const pad = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + pad(d.getMonth() + 1)
    + '-' + pad(d.getDate());
};

console.log('== Sandbox: Monitoring Progres Litmas ==');
const dir = buatSandbox();
let sv = await jalankanServer(dir);
await sv.berhenti();
{
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.prepare('UPDATE users SET must_change_password=0').run();
  const pk = db.prepare(
    "SELECT id, password_hash FROM users WHERE username='pk_contoh'").get();
  const buatUser = (username, nama, peran, seksi) => Number(db.prepare(
    `INSERT INTO users (username,password_hash,nama,peran,seksi,aktif)
     VALUES (?,?,?,?,?,1)`)
    .run(username, pk.password_hash, nama, peran, seksi).lastInsertRowid);
  const pkLain = buatUser('pk_lain383', 'PK Lain 383', 'PK', 'UMUM');
  buatUser('kepala383', 'Kepala 383', 'KEPALA', 'UMUM');
  buatUser('kasi_anak383', 'Kasi Anak 383', 'KASI', 'BKA');
  buatUser('kasi_dewasa383', 'Kasi Dewasa 383', 'KASI', 'BKD');
  buatUser('admin383', 'Admin 383', 'ADMIN_TU', 'UMUM');
  const buatLitmas = ({ nama, kategori, pkId, jenis, no, deadline,
    status = 'Diproses', tahap = 'PELAKSANAAN', updated }) => {
    const klienId = Number(db.prepare(`INSERT INTO klien
      (no_registrasi, nama, kategori, jenis_program, pk_id, status, is_contoh)
      VALUES (?,?,?,?,?,'Aktif',1)`)
      .run('REG-' + no, nama, kategori, jenis, pkId).lastInsertRowid);
    const litmasId = Number(db.prepare(`INSERT INTO litmas
      (klien_id,no_permintaan,jenis_litmas,deadline,pk_id,status)
      VALUES (?,?,?,?,?,?)`)
      .run(klienId, no, jenis, deadline, pkId, status).lastInsertRowid);
    const alurId = Number(db.prepare(`INSERT INTO alur_kasus
      (klien_id,litmas_id,jenis_usulan,tahap,status,pk_id,updated_at)
      VALUES (?,?,?,'BERJALAN',?,?)`.replace("'BERJALAN',?,?",
        "?, 'BERJALAN', ?, ?"))
      .run(klienId, litmasId, jenis, tahap, pkId,
        updated || tglGeser(0)).lastInsertRowid);
    db.prepare(`INSERT INTO tugas_pk
      (pk_id,klien_id,litmas_id,alur_id,jenis_tugas,deskripsi,status)
      VALUES (?,?,?,?,'Litmas','Contoh','DIPROSES')`)
      .run(pkId, klienId, litmasId, alurId);
    return { klienId, litmasId, alurId };
  };
  // Litmas 2026 belum selesai, lewat tenggat = macet.
  const macetFixture = buatLitmas({ nama: 'Klien Macet 383',
    kategori: 'Dewasa', pkId: pk.id,
    jenis: 'PB', no: '1/Lit.PB/01/XII/2026', deadline: tglGeser(-2) });
  try {
    db.prepare(`INSERT INTO permintaan_nomor_surat
      (litmas_id, pk_id, status) VALUES (?, ?, 'MENUNGGU')`)
      .run(macetFixture.litmasId, pk.id);
  } catch (e) { /* tabel dibuat migrasi server */ }
  // Litmas 2026 berjalan normal tenggat 5 hari lagi.
  buatLitmas({ nama: 'Klien Normal 383', kategori: 'Dewasa', pkId: pk.id,
    jenis: 'CB', no: '2/Lit.CB/01/XII/2026', deadline: tglGeser(5) });
  // Litmas anak PK lain.
  buatLitmas({ nama: 'Anak PK Lain 383', kategori: 'Anak', pkId: pkLain,
    jenis: 'Diversi', no: '3/Lit.An/01/XII/2026', deadline: tglGeser(3) });
  db.close();
}
sv = await jalankanServer(dir);
try {
  const loginWeb = async (username) => {
    const x = await panggil(sv.base, '/api/login', { metode: 'POST',
      body: { username, password: 'pk123' } });
    return x;
  };
  let x = await loginWeb('pk_contoh');
  cek('login web PK', x.status === 200 && !!x.cookie, x.status);
  const cookiePk = x.cookie;
  x = await panggil(sv.base, '/api/monitoring-litmas',
    { cookie: cookiePk });
  const nama = (x.body.rows || []).map(r => r.klien_nama);
  cek('PK hanya caseload sendiri, Litmas 2026 belum selesai masuk',
    x.status === 200 && nama.includes('Klien Macet 383')
    && nama.includes('Klien Normal 383')
    && !nama.includes('Anak PK Lain 383'),
    JSON.stringify(nama));
  cek('cap diperbarui_pada untuk auto update',
    typeof x.body.diperbarui_pada === 'string'
    && x.body.diperbarui_pada.length >= 5,
    x.body.diperbarui_pada);
  cek('pipeline 9 tahap + ringkasan macet/lewat tenggat',
    (x.body.perTahap || []).length === 9
    && x.body.perTahap.map(p => p.label).join('|').includes('Anev')
    && x.body.ringkasan.macet >= 1
    && x.body.ringkasan.lewat_tenggat >= 1,
    JSON.stringify(x.body.ringkasan));
  const macet = (x.body.rows || []).find(r => r.klien_nama === 'Klien Macet 383');
  cek('baris macet: sisa hari negatif + alasan + PK + tahap',
    !!macet && macet.macet === true && macet.sisa_hari < 0
    && /tenggat/i.test(macet.alasan_macet || '')
    && !!macet.pk_nama && macet.tahap === 'PELAKSANAAN',
    JSON.stringify(macet));
  cek('penanggung jawab sekarang + berikutnya jelas',
    !!macet && /PK/.test(macet.penanggung_jawab.peran)
    && /Anev/.test(macet.berikutnya.peran)
    && (x.body.rantai_peran || []).join(' ').includes('Operator Persuratan')
    && (x.body.rantai_peran || []).join(' ').includes('Kasubsi Registrasi'),
    JSON.stringify(macet && [macet.penanggung_jawab, macet.berikutnya]));
  cek('surat keluar: status menunggu operator tampil',
    !!macet && macet.status_surat_keluar === 'MENUNGGU_OPERATOR',
    macet && macet.status_surat_keluar);
  // Angka pipeline sama persis /api/monitoring (Beranda).
  const mon = await panggil(sv.base, '/api/monitoring',
    { cookie: cookiePk });
  cek('angka pipeline satu sumber Beranda/Monitoring',
    JSON.stringify(mon.body.perTahap) === JSON.stringify(x.body.perTahap),
    JSON.stringify(mon.body.perTahap));
  // Filter tahun/jenis/tahap/macet.
  x = await panggil(sv.base,
    '/api/monitoring-litmas?tahun=2026&jenis=PB&tahap=PELAKSANAAN&macet=1',
    { cookie: cookiePk });
  cek('filter tahun+jenis+tahap+macet',
    x.status === 200 && x.body.total === 1
    && x.body.rows[0].klien_nama === 'Klien Macet 383',
    JSON.stringify(x.body.rows));
  x = await panggil(sv.base, '/api/monitoring-litmas?tahun=2025',
    { cookie: cookiePk });
  cek('filter tahun lain kosong jujur + pilihan filter ada',
    x.status === 200 && x.body.total === 0
    && (x.body.pilihan.tahun || []).includes(2026)
    && (x.body.pilihan.jenis || []).includes('PB')
    && (x.body.pilihan.pk || []).length >= 1,
    JSON.stringify(x.body.pilihan));
  // Pejabat seksi, Kepala, Admin.
  for (const [user, boleh, tidak] of [
    ['kasi_dewasa383', 'Klien Macet 383', 'Anak PK Lain 383'],
    ['kasi_anak383', 'Anak PK Lain 383', 'Klien Macet 383'],
    ['kepala383', 'Anak PK Lain 383', null],
    ['admin383', 'Klien Macet 383', null],
  ]) {
    const lg = await loginWeb(user);
    const r = await panggil(sv.base, '/api/monitoring-litmas',
      { cookie: lg.cookie });
    const daftar = (r.body.rows || []).map(v => v.klien_nama);
    cek('scope ' + user,
      r.status === 200 && daftar.includes(boleh)
      && (!tidak || !daftar.includes(tidak)),
      JSON.stringify(daftar));
  }
  // Mobile PK caseload sendiri + tanpa token ditolak.
  x = await panggil(sv.base, '/api/mobile/v1/login', { metode: 'POST',
    body: { username: 'pk_contoh', password: 'pk123',
      perangkat_nama: 'HP Uji383', platform: 'android' } });
  const token = x.body.akses_token;
  cek('login mobile PK token', x.status === 200 && !!token, x.status);
  x = await panggil(sv.base, '/api/mobile/v1/monitoring-litmas?tahun=2026',
    { token });
  cek('mobile: pipeline + daftar caseload sendiri',
    x.status === 200 && (x.body.perTahap || []).length === 9
    && (x.body.rows || []).some(r => r.klien_nama === 'Klien Macet 383')
    && !(x.body.rows || []).some(r => r.klien_nama === 'Anak PK Lain 383'),
    JSON.stringify(x.body.rows));
  x = await panggil(sv.base, '/api/mobile/v1/monitoring-litmas');
  cek('mobile tanpa token ditolak', x.status === 401, x.status);
  x = await panggil(sv.base, '/api/monitoring-litmas');
  cek('web tanpa login ditolak', x.status === 401, x.status);
} finally { await sv.berhenti(); }
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
