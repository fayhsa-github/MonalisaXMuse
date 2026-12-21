// Uji v2.27 — endpoint publik agregat GET /api/publik/statistik
// untuk grafik landing page ELBAR: tanpa login, HANYA angka
// total agregat (tanpa field pribadi), angka sama dengan
// definisi Beranda (dashboard admin global), CORS origin mana pun khusus endpoint ini (v2.27), cache singkat, endpoint lain tetap login.
// Tanpa Playwright; DB sandbox segar + restart di DB yang sama
// (jalur start ulang/migrasi), data live tidak disentuh.
// Jalankan dari root salinan uji: node tools/test-v226.mjs
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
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
cek('definisi v2.27 di arsip sesudah v2.25, sebelum Sebelum push',
  arsip.indexOf('## Definisi v2.27') > arsip.indexOf('## Definisi v2.25')
  && arsip.indexOf('## Definisi v2.27') < arsip.indexOf('## Sebelum push'));
cek('aturan hidup AGENTS: statistik publik agregat (v2.27)',
  agents.includes('Statistik publik agregat (v2.27)')
  && agents.includes('/api/publik/statistik'));
cek('dependensi 10 termasuk sharp v2.59', Object.keys(pkg.dependencies).length === 10 && !!pkg.dependencies.sharp);
cek('endpoint publik tanpa requireAuth, dashboard tetap requireAuth',
  srv.includes("app.get('/api/publik/statistik', (req, res)")
  && srv.includes("app.get('/api/dashboard', requireAuth"));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v226-'));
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
let portBerikut = 32226 + Math.floor(Math.random() * 300);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v226',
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
async function loginAdmin(base) {
  const mentah = async (pw) => {
    const r = await fetch(base + '/api/login', { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: pw }) });
    const setCookie = typeof r.headers.getSetCookie === 'function'
      ? r.headers.getSetCookie() : [r.headers.get('set-cookie') || ''];
    return { ok: r.ok, cookie: setCookie.map(c => c.split(';')[0]).join('; '),
      body: await r.json().catch(() => ({})) };
  };
  let h = await mentah('admin123');
  if (!h.ok) h = await mentah('admin123X1');
  if (h.ok && h.body.user && h.body.user.must_change_password) {
    await fetch(base + '/api/change-password', { method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: h.cookie },
      body: JSON.stringify({ lama: 'admin123', baru: 'admin123X1' }) });
    h = await mentah('admin123X1');
  }
  return h;
}
const KUNCI_PRIBADI = /nama|nip|register|alamat|no_hp|no_telp|telepon|email|lahir|penjamin|pk_id|klien_id|id$/i;
function kunciSemua(obj, awalan = '') {
  if (!obj || typeof obj !== 'object') return [];
  return Object.entries(obj).flatMap(([k, v]) =>
    [awalan + k, ...kunciSemua(v, awalan + k + '.')]);
}
function semuaAngka(obj) {
  if (typeof obj === 'number') return Number.isFinite(obj) && obj >= 0;
  if (!obj || typeof obj !== 'object') return false;
  return Object.values(obj).every(semuaAngka);
}

console.log('== Sandbox: endpoint publik vs Beranda ==');
{
  const dir = buatSandbox();
  let sv = await jalankanServer(dir);
  try {
    const rPublik = await fetch(sv.base + '/api/publik/statistik', {
      headers: { Origin: 'https://elbar.my.id' } });
    const publik = await rPublik.json().catch(() => null);
    cek('tanpa login: 200 JSON', rPublik.ok && publik && typeof publik === 'object', rPublik.status);
    cek('CORS origin elbar.my.id diizinkan (*)',
      rPublik.headers.get('access-control-allow-origin') === '*',
      rPublik.headers.get('access-control-allow-origin'));
    cek('cache publik singkat 60 detik',
      /public, max-age=60/.test(rPublik.headers.get('cache-control') || ''),
      rPublik.headers.get('cache-control'));
    const rWww = await fetch(sv.base + '/api/publik/statistik', {
      headers: { Origin: 'https://www.elbar.my.id' } });
    cek('CORS origin www.elbar.my.id diizinkan (*)',
      rWww.headers.get('access-control-allow-origin') === '*');
    const rAsing = await fetch(sv.base + '/api/publik/statistik', {
      headers: { Origin: 'https://contoh-asing.example' } });
    cek('CORS origin asing/pratinjau diizinkan khusus endpoint ini (*)',
      rAsing.headers.get('access-control-allow-origin') === '*',
      rAsing.headers.get('access-control-allow-origin'));
    const rOptions = await fetch(sv.base + '/api/publik/statistik', {
      method: 'OPTIONS', headers: { Origin: 'https://elbar.my.id' } });
    cek('preflight OPTIONS 204 + metode GET',
      rOptions.status === 204
      && /GET/.test(rOptions.headers.get('access-control-allow-methods') || ''));

    cek('bentuk: klien/layanan_berjalan/litmas ada',
      !!(publik && publik.klien && publik.layanan_berjalan && publik.litmas));
    cek('enam layanan lengkap',
      ['litmas', 'pendampingan', 'pembimbingan', 'kerja_sosial', 'after_care', 'pengawasan']
        .every(k => k in (publik?.layanan_berjalan || {})));
    cek('semua nilai klien/layanan/litmas angka >= 0',
      semuaAngka(publik?.klien) && semuaAngka(publik?.layanan_berjalan)
      && semuaAngka(publik?.litmas));
    const kunci = kunciSemua(publik);
    cek('tidak ada field pribadi (nama/nip/register/alamat/id)',
      !kunci.some(k => KUNCI_PRIBADI.test(k.split('.').pop())), kunci.join(','));
    cek('cap waktu diperbarui_pada ada',
      typeof publik?.diperbarui_pada === 'string' && !Number.isNaN(Date.parse(publik.diperbarui_pada)));

    for (const url of ['/api/dashboard', '/api/monitoring', '/api/klien', '/api/me']) {
      const r = await fetch(sv.base + url);
      cek(`endpoint lain tetap butuh login: ${url} -> 401`, r.status === 401, r.status);
    }

    const admin = await loginAdmin(sv.base);
    cek('login admin sandbox berhasil', admin.ok);
    const rDash = await fetch(sv.base + '/api/dashboard', { headers: { Cookie: admin.cookie } });
    const dash = await rDash.json().catch(() => ({}));
    cek('angka klien sama dengan Beranda admin global',
      publik.klien?.total === dash.totalKlien
      && publik.klien?.berjalan === dash.klienBerjalan
      && publik.klien?.aktif_bimbingan === dash.klienAktif
      && publik.klien?.belum_aktif_bimbingan === dash.klienBelumAktif
      && publik.klien?.berakhir === dash.klienBerakhir
      && publik.klien?.bebas_murni === dash.klienBebasMurni
      && publik.klien?.litmas_saja === dash.klienLitmasSaja,
      JSON.stringify({ publik: publik.klien, dash: {
        totalKlien: dash.totalKlien, klienBerjalan: dash.klienBerjalan,
        klienAktif: dash.klienAktif, klienBelumAktif: dash.klienBelumAktif,
        klienBerakhir: dash.klienBerakhir, klienBebasMurni: dash.klienBebasMurni,
        klienLitmasSaja: dash.klienLitmasSaja } }));
    cek('litmas berjalan sama dengan Beranda (litmasJalan)',
      publik.litmas?.berjalan === dash.litmasJalan,
      `${publik.litmas?.berjalan} vs ${dash.litmasJalan}`);
    cek('partisi rekonsiliasi: aktif+belum+litmas_saja+berakhir = total',
      publik.klien?.aktif_bimbingan + publik.klien?.belum_aktif_bimbingan
      + publik.klien?.litmas_saja + publik.klien?.berakhir === publik.klien?.total);
    cek('bebas_murni sub dari berakhir (<= berakhir)',
      publik.klien?.bebas_murni <= publik.klien?.berakhir);
    cek('litmas selesai tahun ini <= total tahun ini',
      publik.litmas?.selesai_tahun_ini <= publik.litmas?.total_tahun_ini);
    const appSaji = await (await fetch(sv.base + '/app.js')).text();
    cek('app.js tersaji v2.27', appSaji.includes("const APP_VERSION = 'v2.63';"));
    var totalSebelumRestart = publik.klien?.total;
  } finally { await sv.berhenti(); }

  // Start ulang di DB yang sama (jalur upgrade/migrasi existing):
  // server harus naik lagi dan angka tidak berubah.
  sv = await jalankanServer(dir);
  try {
    const r = await fetch(sv.base + '/api/publik/statistik');
    const publik2 = await r.json().catch(() => ({}));
    cek('restart di DB sama: endpoint hidup, total klien utuh',
      r.ok && publik2.klien && publik2.klien.total === totalSebelumRestart,
      JSON.stringify(publik2.klien || {}));
  } finally { await sv.berhenti(); }
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
