// Uji v3.55 — foto kegiatan Bimker landing bergradasi
// di kotaknya (Fayhsa 24 Des 2026 11:34 WIB).
// Sandbox, tanpa Playwright.
// Jalankan: node tools/test-v355.mjs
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
const landing = readFileSync('public/landing.html', 'utf8');
console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js', 'lib/landing-v355.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.55 satu sumber',
  app.includes("const APP_VERSION = 'v3.55';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.55 sesudah v3.54 + aturan hidup',
  arsip.indexOf('## Definisi v3.55') > arsip.indexOf('## Definisi v3.54')
  && agents.includes('Foto kegiatan Bimker landing bergradasi di kotaknya'));
cek('server: seed foto berita per judul persis + penanda',
  srv.includes('function seedFotoBeritaLandingV355()')
  && srv.includes('landing_foto_v355_')
  && srv.includes("path.join(folderFotoLandingV348(), 'seed-v355')")
  && srv.includes('seedFotoBeritaLandingV355();'));

console.log('== Unit pemetaan foto enam Bimker ==');
const requireCjs = createRequire(import.meta.url);
const lib355 = requireCjs(path.join(akar, 'lib', 'landing-v355.js'));
const lib349 = requireCjs(path.join(akar, 'lib', 'landing-v349.js'));
cek('enam foto cocok judul seed v3.49, berkas jpg berurutan, sejenis jujur',
  lib355.FOTO_BERITA_SEED_V355.length === 6
  && lib355.FOTO_BERITA_SEED_V355.every((f, i) =>
    f.judul === lib349.SEED_BERITA_V349[i].judul
    && f.berkas.startsWith(String(i + 1).padStart(2, '0') + '-')
    && f.berkas.endsWith('.jpg')
    && f.jenisFoto === 'sejenis'));

console.log('== Kartu bergradasi di kotaknya ==');
cek('tepi kartu gradasi navy-emas + lapisan gradasi foto',
  landing.includes('linear-gradient(150deg,var(--emas-cerah),var(--emas) 30%,var(--navy-soft) 70%,var(--navy)) border-box')
  && landing.includes('.kartu-berita .gradasi-foto{position:absolute;inset:0')
  && landing.includes('linear-gradient(180deg,rgba(15,35,71,0) 42%,rgba(15,35,71,.52) 100%)')
  && landing.includes("el('div', 'bingkai-foto')")
  && landing.includes("el('div', 'gradasi-foto')"));
cek('kartu tanpa foto bergradasi + carousel gradasi konsisten',
  landing.includes('.kartu-berita .foto-kosong-gradasi{height:170px')
  && landing.includes("el('div', 'foto-kosong-gradasi')")
  && landing.includes('border:1.5px solid rgba(231,198,90,.55)')
  && landing.includes('linear-gradient(120deg,rgba(201,162,39,.28),rgba(15,35,71,0) 50%)'));
cek('sisanya utuh: peta tanpa kotak, logo gradasi, menu login, bersih',
  landing.includes('.peta-bebas{background:none;border:none')
  && landing.includes('.logo-elbar-gradasi::before')
  && (landing.match(/href="https:\/\/monalisa\.elbar\.my\.id\/"/g) || []).length === 1
  && !/monalisa/i.test(landing.replaceAll('https://monalisa.elbar.my.id/', ''))
  && !/siap\s*kerja/i.test(landing)
  && landing.includes('@media(prefers-reduced-motion:reduce)'));

// ---------- sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v355-'));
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
  const port = 38955 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v355-rahasia-sandbox' };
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
    try { const r = await fetch(base + '/login'); if (r.ok) break; } catch (e) {}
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
const JPEG_KECIL = Buffer.from(
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////'
  + '2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAAQABADAREAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwH/2Q==',
  'base64');

const dir = buatSandbox();
console.log('== Sandbox fase 1: belum ada berkas foto ==');
let sv = await jalankanServer(dir);
try {
  const pub = await (await fetch(sv.base + '/api/publik/landing')).json();
  cek('enam Bimker seed, belum berfoto sebelum berkas dipasang',
    pub.berita.length === 6
    && pub.berita.every(b => b.kategori === 'Kegiatan Bimker' && b.foto === null),
    JSON.stringify(pub.berita).slice(0, 300));
} finally { await sv.berhenti(); }

console.log('== Sandbox: pasang berkas seed + foto Admin ==');
let idBerita = [];
{
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  idBerita = db.prepare(
    'SELECT id FROM landing_berita ORDER BY urutan ASC, id ASC').all()
    .map(r => r.id);
  const folderFoto = path.join(dir, 'data', 'landing-foto');
  mkdirSync(path.join(folderFoto, 'seed-v355'), { recursive: true });
  // Berita ketiga sudah berfoto unggahan Admin TU (samaran).
  writeFileSync(path.join(folderFoto, 'berita-' + idBerita[2] + '.jpg'),
    Buffer.concat([JPEG_KECIL, Buffer.from('ADMIN')]));
  db.prepare('UPDATE landing_berita SET foto_ext = ? WHERE id = ?')
    .run('jpg', idBerita[2]);
  db.close();
  for (const f of lib355.FOTO_BERITA_SEED_V355) {
    writeFileSync(path.join(folderFoto, 'seed-v355', f.berkas), JPEG_KECIL);
  }
}
console.log('== Sandbox fase 2: foto terhubung ==');
sv = await jalankanServer(dir);
try {
  const pub = await (await fetch(sv.base + '/api/publik/landing')).json();
  cek('enam Bimker berfoto di API publik (kartu + carousel)',
    pub.berita.length === 6 && pub.berita.every(b => b.foto
      && b.foto === '/api/publik/landing/berita/' + b.id + '/foto'),
    JSON.stringify(pub.berita).slice(0, 300));
  let r = await fetch(sv.base + pub.berita[0].foto);
  cek('foto Bimker publik terlayani JPEG',
    r.ok && (r.headers.get('content-type') || '').includes('jpeg'));
  r = await fetch(sv.base + pub.berita[2].foto);
  const isiAdmin = Buffer.from(await r.arrayBuffer());
  cek('foto Admin TU tidak ditimpa seed', isiAdmin.includes(Buffer.from('ADMIN')));
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Admin TU sandbox', admin.ok);
  r = await fetch(sv.base + '/api/admin-landing/berita/'
    + pub.berita[0].id + '/foto',
    { method: 'DELETE', headers: { Cookie: admin.cookie } });
  cek('Admin TU menghapus foto berita', r.ok);
} finally { await sv.berhenti(); }

console.log('== Sandbox fase 3: seed tidak menghidupkan hapusan Admin ==');
sv = await jalankanServer(dir);
try {
  const pub = await (await fetch(sv.base + '/api/publik/landing')).json();
  cek('restart: foto dihapus Admin tidak kembali, lima lain tetap',
    pub.berita[0].foto === null
    && pub.berita.slice(1).every(b => b.foto),
    JSON.stringify(pub.berita).slice(0, 300));
  const html = await (await fetch(sv.base + '/landing')).text();
  cek('halaman landing kartu gradasi + bersih Monalisa/Siap Kerja',
    html.includes('gradasi-foto') && html.includes('foto-kosong-gradasi')
    && !/monalisa/i.test(html.replaceAll('https://monalisa.elbar.my.id/', ''))
    && !/siap\s*kerja/i.test(html));
} finally { await sv.berhenti(); }
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
