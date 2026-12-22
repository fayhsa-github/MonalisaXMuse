// Uji v2.95 — lengkung oval gradasi di atas foto Profil
// Klien 360 dihapus (Fayhsa 22 Des 2026 21:15 WIB: "Tuh
// diatas fotonya masih ada ovalnya sih" + screenshot HP).
// Koreksi v2.94: oval yang dimaksud adalah lengkung
// ::before bingkai ID card v2.92, bukan blok oval v2.91.
// Yang tinggal hanya bingkai cincin + foto. Layout HP foto
// kanan, klik foto Ganti/Hapus, background v2.93, login
// ringan v2.94 tetap. Data samaran, sandbox DB kosong.
// Jalankan: node tools/test-v295.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';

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
const css = readFileSync('public/style.css', 'utf8');
const index = readFileSync('public/index.html', 'utf8');
const server = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

console.log('== Sintaks + versi + definisi ==');
cek('node --check app/server', nodeCheck('public/app.js') && nodeCheck('server.js'));
cek('APP_VERSION v2.95', app.includes("const APP_VERSION = 'v2.95';"));
cek('definisi v2.95 sesudah v2.94 + aturan hidup koreksi',
  arsip.indexOf('## Definisi v2.95') > arsip.indexOf('## Definisi v2.94')
  && agents.includes('Lengkung oval di atas foto dihapus (v2.95'));

console.log('== Lengkung oval hilang seluruhnya ==');
cek('tidak ada ::before bingkai foto di css/app/index',
  !css.includes('p360-foto-bingkai::before')
  && !app.includes('p360-foto-bingkai::before')
  && !index.includes('p360-foto-bingkai::before'));
cek('tidak ada sisa kelas oval v2.91',
  !css.includes('foto-oval') && !app.includes('foto-oval')
  && !index.includes('foto-oval'));
cek('gradasi lengkung 138deg bingkai tidak ada lagi',
  !css.includes('linear-gradient(138deg,var(--navy) 6%')
  && !css.includes('linear-gradient(138deg,#0A1B33 6%'));
cek('padding pembungkus foto ramping (ruang lengkung hilang)',
  css.includes('.p360-foto-wrap{order:2;margin-left:auto;flex:none;padding:2px 2px 4px 6px}')
  && css.includes('padding:4px 2px 4px 8px}')
  && !css.includes('padding:14px 8px 8px 18px')
  && !css.includes('padding:16px 2px 4px 12px'));

console.log('== Bingkai cincin + foto tetap, semua permukaan ==');
cek('cincin tebal gradasi navy-emas tetap (terang + gelap)',
  css.includes('.p360-foto-bingkai{position:relative')
  && css.includes('background:linear-gradient(150deg,var(--navy) 0%,var(--navy-4) 56%,var(--gold) 116%)')
  && css.includes('html[data-tema="gelap"] .p360-foto-bingkai{')
  && css.includes('border-radius:50%'));
cek('foto bulat besar desktop + bertahap tablet/HP',
  css.includes('.p360-kepala .avatar.lg{width:168px;height:168px')
  && css.includes('.p360-kepala .avatar.lg{width:144px;height:144px')
  && css.includes('.p360-kepala .avatar.lg{width:120px;height:120px')
  && css.includes('.p360-kepala .avatar.lg{width:104px;height:104px')
  && css.includes('.p360-kepala .avatar.lg{width:88px;height:88px'));
cek('modal inisial/pratinjau bingkai sama tanpa lengkung',
  css.includes('.p360-foto-bingkai-modal .avatar.lg{width:148px;height:148px')
  && app.includes('p360-foto-bingkai p360-foto-bingkai-modal'));
cek('cetak terang berbingkai emas tanpa bayangan',
  css.includes('.p360-foto-bingkai{background:#F6F9FC;border:2px solid var(--gold);'));
cek('klik foto + tombol Ganti/Hapus di pratinjau tetap',
  app.includes('bukaFotoKlien360()') && app.includes('p360-foto-klik')
  && !app.includes('p360-foto-aksi'));

console.log('== Layout + fitur lain tidak berubah ==');
cek('layout kepala tetap (identitas kiri foto kanan)',
  css.includes('.p360-kepala{flex-wrap:nowrap;align-items:flex-start;gap:28px}')
  && css.includes('.p360-keterangan{grid-template-columns:repeat(2,minmax(0,1fr))}')
  && css.includes('.p360-foto-wrap{order:2;margin-left:auto'));
cek('HP foto kanan sejajar identitas (bukan di bawah cetak)',
  css.includes('grid-template-areas:"kembali foto" "nama foto" "status foto"')
  && css.includes('.p360-foto-wrap{grid-area:foto;order:0;margin-left:0;'));
cek('background gradasi v2.93 tetap',
  app.includes('tampilBandingBackgroundV293')
  && server.includes("app.post('/api/klien/:id/foto/pratinjau-background'")
  && css.includes('.bg-banding{display:grid'));
cek('info sekali v2.90 tetap (PK sekali di kepala)',
  (app.match(/PK Penanggung Jawab/g) || []).length >= 1);
cek('login ringan v2.94 tidak disentuh',
  index.includes('PASTI') && index.includes('id="formLogin"')
  && index.includes('Username / NIP')
  && index.includes('<link rel="preload" as="image" href="logo-mark-putih.svg">')
  && app.includes('gambarSekarangV294')
  && server.includes('user_2fa'));

// ---------- server sandbox (database kosong terpisah) ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v295-'));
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
let portBerikut = 33950 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v295-rahasia-sandbox-saja' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_MODEL_BACKGROUND;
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
  return h;
}

console.log('== Sandbox v2.95 ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const html = await (await fetch(sv.base + '/')).text();
  cek('index terlayani + versi kaki v2.95', html.includes('v2.95'));
  const appJs = await (await fetch(sv.base + '/app.js')).text();
  const cssSrv = await (await fetch(sv.base + '/style.css')).text();
  cek('app.js/style.css terlayani v2.95 tanpa lengkung oval',
    appJs.includes("const APP_VERSION = 'v2.95';")
    && !cssSrv.includes('p360-foto-bingkai::before')
    && !cssSrv.includes('foto-oval')
    && cssSrv.includes('.p360-foto-bingkai{position:relative'));
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Admin jalan', admin.ok, admin.status);
  const me = await fetch(sv.base + '/api/me', { headers: { Cookie: admin.cookie } });
  cek('sesi /api/me jalan', me.ok, me.status);
} finally {
  await sv.berhenti();
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
