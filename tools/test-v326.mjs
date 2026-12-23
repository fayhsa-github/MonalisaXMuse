// Uji v3.27 — preview slide Instagram sesuai link: ambil
// otomatis jalan utama (segera, embed publik cadangan,
// alasan jujur + ambil ulang Admin), unggah manual hanya
// cadangan terakhir yang mengalahkan unduhan. Sandbox
// samaran, tanpa Playwright, tanpa sentuh data PC.
// Jalankan: node tools/test-v326.mjs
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
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js', 'lib/preview-slide-login-v324.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.27 satu sumber',
  app.includes("const APP_VERSION = 'v3.27';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.27 sesudah v3.25 + aturan hidup preview sesuai link',
  arsip.indexOf('## Definisi v3.27') > arsip.indexOf('## Definisi v3.25')
  && agents.includes('Preview slide Instagram sesuai link + cadangan manual')
  && agents.includes('Pengambilan otomatis dari link adalah jalan utama'));

console.log('== Unit: embed cadangan + alasan + manual mengalahkan unduhan ==');
const requireCjs = createRequire(import.meta.url);
const prev = requireCjs(path.join(akar, 'lib', 'preview-slide-login-v324.js'));
const sharp = requireCjs('sharp');
async function jpegWarna(r, g, b, w = 1200, h = 900) {
  return sharp({ create: { width: w, height: h, channels: 3, background: { r, g, b } } })
    .jpeg({ quality: 90 }).toBuffer();
}
cek('kode postingan + URL embed publik dari tautan p/reel',
  prev.kodePostinganV326('https://www.instagram.com/p/DhSDnXnBB9R/') === 'DhSDnXnBB9R'
  && prev.urlEmbedV326('https://www.instagram.com/reel/ABC123_-x/')
    === 'https://www.instagram.com/p/ABC123_-x/embed/'
  && prev.urlEmbedV326('https://contoh.id/p/ABC/') === null);
cek('gambar embed: og:image dulu, img CDN sah saja',
  prev.gambarDariEmbedV326('<img src="https://scontent.cdninstagram.com/a.jpg">')
    === 'https://scontent.cdninstagram.com/a.jpg'
  && prev.gambarDariEmbedV326('<img src="https://contoh.id/a.jpg">') === null);
cek('alasan gagal singkat jujur tanpa detail teknis',
  prev.alasanGagalV326(new Error('HTTP 403')) === 'Instagram menolak dibaca tanpa login'
  && prev.alasanGagalV326(new Error('fetch failed')) .includes('tidak bisa menghubungi Instagram'));

const dirUnit = mkdtempSync(path.join(tmpdir(), 'monalisa-v326-unit-'));
{
  const jpegBesar = await jpegWarna(36, 69, 124);
  const diminta = [];
  // Halaman utama menolak (403), embed publik memberi og:image.
  const fetchSamaran = async (url) => {
    diminta.push(String(url));
    if (String(url).includes('/embed/')) {
      return new Response(
        '<meta property="og:image" content="https://scontent.cdninstagram.com/foto.jpg">',
        { status: 200, headers: { 'content-type': 'text/html' } });
    }
    if (String(url).includes('instagram.com/p/')) {
      return new Response('login dulu', { status: 403 });
    }
    if (String(url).includes('cdninstagram.com')) {
      return new Response(jpegBesar, { status: 200, headers: { 'content-type': 'image/jpeg' } });
    }
    return new Response('tidak ada', { status: 404 });
  };
  const hasil = await prev.unduhPreviewSlideV326(dirUnit,
    { id: 3, tautan: 'https://www.instagram.com/p/DhSDnXnBB9R/' },
    { fetchImpl: fetchSamaran });
  const st = prev.statusPreviewV326(dirUnit, 3);
  const meta = st.berkas ? await sharp(readFileSync(st.berkas)).metadata() : null;
  cek('halaman utama ditolak -> embed publik -> preview sesuai link tersimpan',
    hasil.ok && diminta.some(u => u.includes('/embed/'))
    && st.ada && st.sumber === 'unduhan' && meta && meta.width <= 720,
    JSON.stringify({ hasil, diminta }));

  const gagalTotal = await prev.unduhPreviewSlideV326(dirUnit,
    { id: 4, tautan: 'https://www.instagram.com/p/XYZ789abc/' },
    { fetchImpl: async () => new Response('login dulu', { status: 403 }) });
  cek('gagal total = alasan jujur, tidak ada berkas karangan',
    !gagalTotal.ok && gagalTotal.alasan === 'Instagram menolak dibaca tanpa login'
    && !prev.statusPreviewV326(dirUnit, 4).ada);

  // Berkas lama (pemulihan di PC) tidak ditimpa unduhan.
  const dirLama = mkdtempSync(path.join(tmpdir(), 'monalisa-v326-lama-'));
  mkdirSync(path.join(dirLama, 'data', 'cache-slide-login'), { recursive: true });
  const jpegLama = await jpegWarna(201, 162, 39, 720, 900);
  writeFileSync(path.join(dirLama, 'data', 'cache-slide-login', 'slide-1.jpg'), jpegLama);
  const hasilLama = await prev.unduhPreviewSlideV326(dirLama,
    { id: 1, tautan: 'https://www.instagram.com/p/DhSDnXnBB9R/' },
    { fetchImpl: fetchSamaran });
  cek('berkas lama utuh, unduhan tersimpan terpisah dan menang tampil',
    hasilLama.ok
    && readFileSync(path.join(dirLama, 'data', 'cache-slide-login', 'slide-1.jpg')).equals(jpegLama)
    && prev.statusPreviewV326(dirLama, 1).sumber === 'unduhan');

  // Manual cadangan terakhir mengalahkan unduhan; hapus manual
  // kembali ke unduhan; hapus semua membersihkan tiga varian.
  const jpegManual = await jpegWarna(180, 40, 40, 1000, 800);
  cek('simpan manual dikecilkan maks 720px',
    await prev.simpanPreviewManualV326(dirUnit, 3, jpegManual)
    && (await sharp(readFileSync(prev.statusPreviewV326(dirUnit, 3).berkas)).metadata()).width <= 720);
  cek('manual mengalahkan unduhan',
    prev.statusPreviewV326(dirUnit, 3).sumber === 'manual');
  prev.hapusPreviewManualV326(dirUnit, 3);
  cek('hapus manual kembali ke unduhan',
    prev.statusPreviewV326(dirUnit, 3).sumber === 'unduhan');
  await prev.simpanPreviewManualV326(dirUnit, 3, jpegManual);
  prev.hapusSemuaPreviewV326(dirUnit, 3);
  cek('hapus semua varian bersih', !prev.statusPreviewV326(dirUnit, 3).ada);
}

console.log('== UI Admin + server (statis) ==');
cek('kartu Admin: status preview + ambil ulang + unggah/ganti/hapus manual',
  app.includes('Preview gambar: <b>ada</b>')
  && app.includes('Preview gambar: <b>belum ada</b>')
  && app.includes('Ambil ulang preview')
  && app.includes('Unggah gambar manual')
  && app.includes('Ganti gambar manual')
  && app.includes('Hapus gambar manual')
  && app.includes('diambil otomatis dari link postingannya')
  && app.includes('cadangan terakhir'));
cek('server: segera saat start/Admin, jeda 30 dtk, endpoint Admin TU',
  srv.includes('jadwalkanPreviewSlideV324(daftarSlideLoginV322())')
  && srv.includes('30 * 1000')
  && !srv.slice(srv.indexOf('function jadwalkanPreviewSlideV324'), srv.indexOf('function slideManualPublikV322')).includes('60 * 60')
  && srv.includes("app.post('/api/admin-slide-login/:id/ambil-preview'")
  && srv.includes("app.post('/api/admin-slide-login/:id/gambar-manual'")
  && srv.includes("app.delete('/api/admin-slide-login/:id/gambar-manual'")
  && srv.includes('preview_alasan')
  && srv.includes('hapusSemuaPreviewV326(__dirname, req.params.id)'));

// ---------- sandbox server ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v326-'));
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
  const port = 37350 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v326' };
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

console.log('== Sandbox: status, manual menang, ambil ulang, hapus bersih ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Admin sandbox', admin.ok);
  const H = { Cookie: admin.cookie, 'Content-Type': 'application/json' };
  const dbUji = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  dbUji.exec(`CREATE TABLE IF NOT EXISTS slide_login_manual (
    id INTEGER PRIMARY KEY AUTOINCREMENT, judul TEXT NOT NULL,
    tautan TEXT NOT NULL, tanggal TEXT NOT NULL,
    aktif INTEGER NOT NULL DEFAULT 1, urutan INTEGER NOT NULL DEFAULT 0,
    dibuat_oleh INTEGER, dibuat_pada TEXT DEFAULT (datetime('now','localtime')),
    diubah_pada TEXT)`);
  const info = dbUji.prepare(
    `INSERT INTO slide_login_manual (judul, tautan, tanggal, aktif, urutan)
     VALUES (?, ?, '2026-12-24', 1, 1)`)
    .run('Tolak Gratifikasi penanda326', 'https://www.instagram.com/p/DhSDnXnBB9R/');
  const id = Number(info.lastInsertRowid);
  dbUji.close();
  const folderCache = path.join(dir, 'data', 'cache-slide-login');
  mkdirSync(folderCache, { recursive: true });
  const jpegUnduhan = await jpegWarna(22, 48, 92, 720, 900);
  writeFileSync(path.join(folderCache, 'slide-' + id + '-unduhan.jpg'), jpegUnduhan);

  let r = await fetch(sv.base + '/api/admin-slide-login', { headers: H });
  let body = await r.json();
  const barisAwal = (body.slide || []).find(x => x.id === id) || {};
  cek('status preview ada dari unduhan di daftar Admin',
    r.ok && barisAwal.gambar_ada === 1 && barisAwal.preview_sumber === 'unduhan',
    JSON.stringify(barisAwal));

  // Unggah manual (cadangan) -> menang tampil di publik.
  const jpegManual = await jpegWarna(180, 40, 40, 1000, 800);
  const fd = new FormData();
  fd.append('file', new Blob([jpegManual], { type: 'image/jpeg' }), 'poster.jpg');
  r = await fetch(sv.base + '/api/admin-slide-login/' + id + '/gambar-manual',
    { method: 'POST', headers: { Cookie: admin.cookie }, body: fd });
  body = await r.json().catch(() => ({}));
  const barisManual = (body.slide || []).find(x => x.id === id) || {};
  cek('unggah manual tersimpan, sumber manual',
    r.ok && barisManual.preview_sumber === 'manual' && barisManual.preview_ada_manual === 1,
    JSON.stringify(body).slice(0, 300));
  r = await fetch(sv.base + '/api/publik/slide-login/' + id + '/gambar');
  const isiPublik = Buffer.from(await r.arrayBuffer());
  const berkasManual = readFileSync(path.join(folderCache, 'slide-' + id + '-manual.jpg'));
  cek('publik melayani manual mengalahkan unduhan',
    r.ok && isiPublik.equals(berkasManual) && !isiPublik.equals(jpegUnduhan));

  // Berkas bukan gambar ditolak jujur.
  const fdBuruk = new FormData();
  fdBuruk.append('file', new Blob(['bukan gambar'], { type: 'image/jpeg' }), 'x.jpg');
  r = await fetch(sv.base + '/api/admin-slide-login/' + id + '/gambar-manual',
    { method: 'POST', headers: { Cookie: admin.cookie }, body: fdBuruk });
  cek('unggahan bukan gambar ditolak', r.status === 400, r.status);

  // Hapus manual -> kembali unduhan.
  r = await fetch(sv.base + '/api/admin-slide-login/' + id + '/gambar-manual',
    { method: 'DELETE', headers: H });
  body = await r.json().catch(() => ({}));
  cek('hapus manual kembali ke unduhan',
    r.ok && ((body.slide || []).find(x => x.id === id) || {}).preview_sumber === 'unduhan');

  // Ambil ulang: bentuk jawaban + alasan tercatat bila gagal
  // (jaringan sandbox tidak diandalkan; berhasil pun sah).
  r = await fetch(sv.base + '/api/admin-slide-login/' + id + '/ambil-preview',
    { method: 'POST', headers: H, body: JSON.stringify({}),
      signal: AbortSignal.timeout(60000) });
  body = await r.json().catch(() => ({}));
  const barisUlang = (body.slide || []).find(x => x.id === id) || {};
  cek('ambil ulang menjawab berhasil/alasan jujur + tercatat',
    r.ok && typeof body.berhasil === 'boolean'
    && (body.berhasil ? barisUlang.preview_alasan == null
      : typeof body.alasan === 'string' && barisUlang.preview_alasan === body.alasan)
    && !!barisUlang.preview_dicoba_pada,
    JSON.stringify(body).slice(0, 300));

  // Tanpa login semua pintu preview Admin ditolak.
  r = await fetch(sv.base + '/api/admin-slide-login/' + id + '/ambil-preview',
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  cek('tanpa login ambil ulang ditolak', r.status === 401, r.status);

  r = await fetch(sv.base + '/api/admin-slide-login/' + id,
    { method: 'DELETE', headers: H });
  cek('hapus slide membersihkan semua varian berkas',
    r.ok && !existsSync(path.join(folderCache, 'slide-' + id + '.jpg'))
    && !existsSync(path.join(folderCache, 'slide-' + id + '-unduhan.jpg'))
    && !existsSync(path.join(folderCache, 'slide-' + id + '-manual.jpg')));
} finally {
  await sv.berhenti();
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
