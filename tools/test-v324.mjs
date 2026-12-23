// Uji v3.24 — preview gambar slide login Instagram bergradasi
// transparan (Fayhsa 24 Des 2026 00:36 WIB). Server mengunduh
// og:image publik sekali, mengecilkan, menyimpan lokal; login
// hanya memuat gambar lokal, klik tetap membuka Instagram,
// gagal ambil = cadangan lokal. Sandbox samaran, tanpa
// internet asli, tanpa Playwright.
// Jalankan: node tools/test-v324.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync, writeFileSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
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
for (const p of ['public/app.js', 'server.js', 'lib/preview-slide-login-v324.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.24 satu sumber',
  app.includes("const APP_VERSION = 'v3.46';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.24 sesudah v3.23 + aturan hidup preview',
  arsip.indexOf('## Definisi v3.24') > arsip.indexOf('## Definisi v3.23')
  && agents.includes('Preview gambar slide Instagram login (v3.24'));

console.log('== Unit preview (og:image + host + unduh samaran) ==');
const requireCjs = createRequire(import.meta.url);
const prev = requireCjs(path.join(akar, 'lib', 'preview-slide-login-v324.js'));
cek('og:image terbaca + &amp; diuraikan, host CDN sah saja',
  prev.ogImageDariHtmlV324('<meta property="og:image" content="https://scontent.cdninstagram.com/v/t51/foto.jpg?x=1&amp;y=2">')
    === 'https://scontent.cdninstagram.com/v/t51/foto.jpg?x=1&y=2'
  && prev.ogImageDariHtmlV324('<meta content="https://instagram.fcgk.fbcdn.net/foto.jpg" property="og:image">')
    === 'https://instagram.fcgk.fbcdn.net/foto.jpg'
  && prev.ogImageDariHtmlV324('<meta property="og:image" content="https://contoh.id/foto.jpg">') === null
  && prev.ogImageDariHtmlV324('<html>tanpa meta</html>') === null);
cek('host halaman/gambar ketat (anti SSRF)',
  prev.hostHalamanSahV324('www.instagram.com') && !prev.hostHalamanSahV324('instagram.com.evil.id')
  && prev.hostGambarSahV324('scontent.cdninstagram.com')
  && prev.hostGambarSahV324('x.fbcdn.net')
  && !prev.hostGambarSahV324('cdninstagram.com.evil.id')
  && !prev.hostGambarSahV324('contoh.id'));

const dirUnit = mkdtempSync(path.join(tmpdir(), 'monalisa-v324-unit-'));
{
  const sharp = requireCjs('sharp');
  const jpegBesar = await sharp({
    create: { width: 1200, height: 900, channels: 3, background: { r: 36, g: 69, b: 124 } },
  }).jpeg({ quality: 90 }).toBuffer();
  const fetchSamaran = async (url) => {
    if (String(url).includes('instagram.com/p/')) {
      return new Response(
        '<meta property="og:image" content="https://scontent.cdninstagram.com/foto.jpg">',
        { status: 200, headers: { 'content-type': 'text/html' } });
    }
    if (String(url).includes('cdninstagram.com')) {
      return new Response(jpegBesar,
        { status: 200, headers: { 'content-type': 'image/jpeg' } });
    }
    return new Response('tidak ada', { status: 404 });
  };
  const ok = await prev.unduhPreviewSlideV324(dirUnit,
    { id: 7, tautan: 'https://www.instagram.com/p/ABC123xyz/' },
    { fetchImpl: fetchSamaran });
  const berkas = prev.statusPreviewV326(dirUnit, 7).berkas; // v3.28 berkas unduhan terpisah
  const meta = ok && existsSync(berkas)
    ? await sharp(readFileSync(berkas)).metadata() : null;
  cek('unduh og:image -> JPEG lokal kecil maks 720px',
    ok && meta && meta.format === 'jpeg' && meta.width <= 720
    && readFileSync(berkas).length < jpegBesar.length,
    JSON.stringify(meta));
  const gagalAmbil = await prev.unduhPreviewSlideV324(dirUnit,
    { id: 8, tautan: 'https://www.instagram.com/p/XYZ789abc/' },
    { fetchImpl: async () => new Response('login dulu', { status: 200 }) });
  cek('tanpa og:image = false jujur, tidak ada berkas karangan',
    gagalAmbil === false && !prev.statusPreviewV326(dirUnit, 8).ada);
  prev.hapusSemuaPreviewV326(dirUnit, 7);
  cek('hapus preview membersihkan berkas', !prev.statusPreviewV326(dirUnit, 7).ada);
}

console.log('== UI carousel + Admin (statis) ==');
cek('slide IG jadi kartu preview gradasi, gambar lokal/cadangan, klik IG',
  app.includes('carousel-slide-ig-v324')
  && app.includes('carousel-preview-v324')
  && app.includes('carousel-gradasi-v324')
  && app.includes("loading=\"lazy\" decoding=\"async\"")
  && app.includes("img.src = 'gedung-login.jpg'")
  && app.includes('a.href = tautan')
  && !/cdninstagram|fbcdn/.test(app));
cek('CSS gradasi transparan navy + kartu membulat + HP',
  css.includes('.auth-v8 .carousel-gradasi-v324')
  && css.includes('linear-gradient(90deg,rgba(15,35,71,.94)')
  && css.includes('rgba(22,48,92,.12)')
  && css.includes('.auth-v8 .carousel-preview-v324{min-height:132px')
  && css.includes('.slide-login-thumb-v324'));
cek('server: unduh saat tambah + latar slide lama + endpoint gambar',
  srv.includes('cobaPreviewSlideV326({ id, tautan: hasil.slide.tautan }, true)')
  && srv.includes('jadwalkanPreviewSlideV324(aktif)')
  && srv.includes("app.get('/api/publik/slide-login/:id/gambar'")
  && srv.includes("app.get('/api/admin-slide-login/:id/gambar'")
  && srv.includes('hapusSemuaPreviewV326(__dirname, req.params.id)')
  && srv.includes("publik.gambar = s.gambar_ada"));

// ---------- sandbox server ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v324-'));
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
  const port = 37150 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v324' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_BERITA_URL_UJI;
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
  return h;
}

console.log('== Sandbox: gambar publik aktif saja, Admin semua, hapus bersih ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Admin sandbox', admin.ok);
  const H = { Cookie: admin.cookie, 'Content-Type': 'application/json' };
  // Slide lama disisipkan langsung + berkas preview lokal,
  // meniru hasil unduhan server di PC (tanpa internet asli).
  const dbUji = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  dbUji.exec(`CREATE TABLE IF NOT EXISTS slide_login_manual (
    id INTEGER PRIMARY KEY AUTOINCREMENT, judul TEXT NOT NULL,
    tautan TEXT NOT NULL, tanggal TEXT NOT NULL,
    aktif INTEGER NOT NULL DEFAULT 1, urutan INTEGER NOT NULL DEFAULT 0,
    dibuat_oleh INTEGER, dibuat_pada TEXT DEFAULT (datetime('now','localtime')),
    diubah_pada TEXT)`);
  const info = dbUji.prepare(
    `INSERT INTO slide_login_manual (judul, tautan, tanggal, aktif, urutan)
     VALUES (?, ?, '2026-12-20', 1, 1)`)
    .run('Panen klien penanda324', 'https://www.instagram.com/p/ABC123xyz/');
  const id = Number(info.lastInsertRowid);
  dbUji.close();
  const sharp = requireCjs('sharp');
  const jpeg = await sharp({
    create: { width: 720, height: 480, channels: 3, background: { r: 22, g: 48, b: 92 } },
  }).jpeg({ quality: 72 }).toBuffer();
  mkdirSync(path.join(dir, 'data', 'cache-slide-login'), { recursive: true });
  writeFileSync(path.join(dir, 'data', 'cache-slide-login', 'slide-' + id + '.jpg'), jpeg);

  let r = await fetch(sv.base + '/api/publik/berita-login');
  let body = await r.json();
  cek('publik slide_manual membawa jalur gambar lokal saja',
    body.slide_manual.length === 1
    && body.slide_manual[0].gambar === '/api/publik/slide-login/' + id + '/gambar'
    && !JSON.stringify(body).match(/cdninstagram|fbcdn/),
    JSON.stringify(body.slide_manual));
  r = await fetch(sv.base + '/api/publik/slide-login/' + id + '/gambar');
  const isiGambar = Buffer.from(await r.arrayBuffer());
  cek('gambar publik slide aktif terlayani JPEG lokal',
    r.ok && String(r.headers.get('content-type')).includes('image/jpeg')
    && isiGambar.equals(jpeg), r.status);

  r = await fetch(sv.base + '/api/admin-slide-login/' + id, {
    method: 'PUT', headers: H, body: JSON.stringify({ aktif: false }) });
  cek('Admin nonaktifkan slide', r.ok);
  r = await fetch(sv.base + '/api/publik/slide-login/' + id + '/gambar');
  cek('gambar publik slide nonaktif 404', r.status === 404, r.status);
  r = await fetch(sv.base + '/api/admin-slide-login/' + id + '/gambar',
    { headers: H });
  cek('Admin tetap bisa lihat preview slide nonaktif', r.ok, r.status);
  r = await fetch(sv.base + '/api/admin-slide-login/' + id + '/gambar');
  cek('tanpa login preview Admin ditolak', r.status === 401, r.status);

  r = await fetch(sv.base + '/api/admin-slide-login/' + id,
    { method: 'DELETE', headers: H });
  cek('hapus slide + berkas preview ikut bersih',
    r.ok && !existsSync(path.join(dir, 'data', 'cache-slide-login', 'slide-' + id + '.jpg')));
} finally {
  await sv.berhenti();
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
