// Uji v3.60 — Pejabat landing model Unit Kerja,
// semua foto muncul (Fayhsa 24 Des 2026 16:47 WIB).
// Sandbox, tanpa Playwright.
// Jalankan: node tools/test-v360.mjs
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
for (const p of ['public/app.js', 'server.js', 'lib/landing-v360.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.61 satu sumber',
  app.includes("const APP_VERSION = 'v3.61';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.60 sesudah v3.59 + aturan hidup',
  arsip.indexOf('## Definisi v3.60') > arsip.indexOf('## Definisi v3.59')
  && agents.includes('Pejabat landing model Unit Kerja, semua foto'));
cek('server: seed foto pejabat Unit Kerja + penanda + folder seed-v360',
  srv.includes('function seedFotoPejabatLandingV360()')
  && srv.includes('landing_foto_v360_')
  && srv.includes("path.join(folderFotoLandingV348(), 'seed-v360')")
  && srv.includes('seedFotoPejabatLandingV360();'));

console.log('== Unit jenjang + pemetaan 13 foto ==');
const requireCjs = createRequire(import.meta.url);
const lib360 = requireCjs(path.join(akar, 'lib', 'landing-v360.js'));
const lib349 = requireCjs(path.join(akar, 'lib', 'landing-v349.js'));
const namaSeed = new Set(lib349.SEED_PEJABAT_V349.map(p => p.nama));
cek('13 foto cocok nama seed v3.49, berkas jpg unik berurutan',
  lib360.FOTO_PEJABAT_SEED_V360.length === 13
  && lib360.FOTO_PEJABAT_SEED_V360.every(f =>
    namaSeed.has(f.nama) && f.berkas.endsWith('.jpg'))
  && new Set(lib360.FOTO_PEJABAT_SEED_V360.map(f => f.berkas)).size === 13
  && lib360.FOTO_PEJABAT_SEED_V360.every((f, i) =>
    f.berkas.startsWith(String(i + 1).padStart(2, '0') + '-')));
cek('tiga Kepala Urusan ikut berfoto seed',
  ['Fabry Farisi Punandio, S.H., M.M.',
   'Aep Suargana, A.MTG., S.H., M.H.',
   'Yekti Galih Selowati, S.Pi., M.H.'].every(n =>
    lib360.FOTO_PEJABAT_SEED_V360.some(f => f.nama === n)));
const hitungJenjang = { 1: 0, 2: 0, 3: 0 };
for (const p of lib349.SEED_PEJABAT_V349)
  hitungJenjang[lib360.jenjangPejabatV360(p.jabatan)]++;
cek('jenjang seed: 1 Kepala Bapas, 3 Kasi/Kasubbag, 9 Kasubsi/Kaur',
  hitungJenjang[1] === 1 && hitungJenjang[2] === 3
  && hitungJenjang[3] === 9, JSON.stringify(hitungJenjang));
cek('jenjang dari jabatan CMS, di luar pola tetap tampil jenjang 3',
  lib360.jenjangPejabatV360('Kepala Bapas Kelas I Jakarta Barat') === 1
  && lib360.jenjangPejabatV360('Kepala Seksi Bimbingan Klien Anak') === 2
  && lib360.jenjangPejabatV360('Kepala Sub Bagian Tata Usaha') === 2
  && lib360.jenjangPejabatV360('Kepala Subseksi Registrasi Klien Anak') === 3
  && lib360.jenjangPejabatV360('Kepala Urusan Umum') === 3
  && lib360.jenjangPejabatV360('Jabatan Lain') === 3
  && lib360.jenjangPejabatV360('') === 3);

console.log('== Tampilan berjenjang di landing ==');
cek('label jenjang + baris jenjang 1/2/3 + garis penghubung',
  landing.includes("'Kepala Seksi & Kepala Sub Bagian'")
  && landing.includes("'Kepala Subseksi & Kepala Urusan'")
  && landing.includes("el('div', 'jenjang-pejabat jenjang-' + jenjang)")
  && landing.includes("el('div', 'baris-jenjang baris-jenjang-' + jenjang)")
  && landing.includes('.jenjang-pejabat + .jenjang-pejabat::before')
  && landing.includes('.label-jenjang::before,.label-jenjang::after'));
cek('Kepala Bapas menonjol navy gradasi + lencana emas tulisan navy',
  landing.includes('.jenjang-1 .kartu-pejabat{display:flex')
  && landing.includes('linear-gradient(150deg,var(--elbar-navy-deep),')
  && landing.includes("el('span', 'lencana-jenjang',")
  && landing.includes('color:var(--elbar-navy-deep)}'));
cek('kartu pejabat spotlight + foto potret berbingkai emas',
  landing.includes("el('article', 'kartu-pejabat kartu-spotlight')")
  && landing.includes('.jenjang-pejabat .kartu-pejabat.kartu-spotlight')
  && landing.includes('aspect-ratio:3/4')
  && landing.includes('outline:2px solid var(--elbar-emas)'));
cek('responsive jenjang: tablet 2 kolom, HP runtuh, HP kecil 1 kolom',
  landing.includes('@media(max-width:900px){\n  .baris-jenjang-2{grid-template-columns:repeat(2,minmax(0,1fr))}')
  && landing.includes('.baris-jenjang-2{grid-template-columns:minmax(0,1fr)}')
  && landing.includes('.baris-jenjang-3{grid-template-columns:repeat(2,minmax(0,1fr))}')
  && landing.includes('@media(max-width:380px){\n  .baris-jenjang-3{grid-template-columns:minmax(0,1fr)}')
  && landing.includes('.jenjang-1 .kartu-pejabat{flex-direction:column'));
cek('tanpa NIP/pangkat di landing + sisanya utuh',
  !/\bnip\b/i.test(landing) && !/pangkat/i.test(landing)
  && landing.includes('.peta-bebas{background:none;border:none')
  && landing.includes('footer-wordmark')
  && landing.includes('marquee-elbar')
  && (landing.match(/href="https:\/\/monalisa\.elbar\.my\.id\/"/g) || []).length === 1
  && !/monalisa/i.test(landing.replaceAll('https://monalisa.elbar.my.id/', ''))
  && !/siap\s*kerja/i.test(landing)
  && landing.includes('@media(prefers-reduced-motion:reduce)')
  && srv.includes("res.redirect(302, 'https://monalisa.elbar.my.id/')"));

// ---------- sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v360-'));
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
  const port = 39060 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v360-rahasia-sandbox-saja' };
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
  cek('13 pejabat seed, belum berfoto sebelum berkas dipasang',
    pub.pejabat.length === 13
    && pub.pejabat.every(p => p.foto === null),
    JSON.stringify(pub.pejabat).slice(0, 300));
  cek('API publik pejabat hanya nama+jabatan+foto, tanpa NIP/pangkat',
    pub.pejabat.every(p => !('nip' in p) && !('pangkat' in p)
      && p.nama && p.jabatan));
} finally { await sv.berhenti(); }

console.log('== Sandbox: pasang berkas seed-v360 + keadaan Admin/seed lama ==');
const idDariNama = {};
{
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  for (const r of db.prepare(
    'SELECT id, nama FROM landing_pejabat').all())
    idDariNama[r.nama] = r.id;
  const folderFoto = path.join(dir, 'data', 'landing-foto');
  mkdirSync(path.join(folderFoto, 'seed-v360'), { recursive: true });
  mkdirSync(path.join(folderFoto, 'seed-v350'), { recursive: true });
  for (const f of lib360.FOTO_PEJABAT_SEED_V360) {
    writeFileSync(path.join(folderFoto, 'seed-v360', f.berkas),
      Buffer.concat([JPEG_KECIL, Buffer.from('V360-' + f.berkas)]));
  }
  const tandai = db.prepare(`INSERT INTO pengaturan
    (kunci, nilai, diubah_pada)
    VALUES (?, '1', datetime('now','localtime'))
    ON CONFLICT(kunci) DO NOTHING`);
  // Wahyu: foto unggahan Admin TU (tanpa penanda v3.50).
  const idWahyu = idDariNama['Wahyu Priyat Setiawan, S.H.'];
  writeFileSync(path.join(folderFoto, 'pejabat-' + idWahyu + '.jpg'),
    Buffer.concat([JPEG_KECIL, Buffer.from('ADMIN')]));
  db.prepare('UPDATE landing_pejabat SET foto_ext = ? WHERE id = ?')
    .run('jpg', idWahyu);
  // Chandra: masih foto seed lama v3.50 persis berkas sumbernya.
  const idChandra = idDariNama['Chandra Caniago, S.AP., M.Si'];
  const isiLama = Buffer.concat([JPEG_KECIL, Buffer.from('SEED-LAMA')]);
  writeFileSync(path.join(folderFoto, 'seed-v350',
    '03-chandra-caniago.jpg'), isiLama);
  writeFileSync(path.join(folderFoto, 'pejabat-' + idChandra + '.jpg'),
    isiLama);
  db.prepare('UPDATE landing_pejabat SET foto_ext = ? WHERE id = ?')
    .run('jpg', idChandra);
  tandai.run('landing_foto_v350_03-chandra-caniago');
  // Unang: foto seed lama dihapus Admin TU (penanda ada, foto kosong).
  tandai.run('landing_foto_v350_04-unang-sunardi');
  db.close();
}
console.log('== Sandbox fase 2: semua foto terhubung ==');
sv = await jalankanServer(dir);
try {
  const pub = await (await fetch(sv.base + '/api/publik/landing')).json();
  const dariNama = Object.fromEntries(pub.pejabat.map(p => [p.nama, p]));
  cek('12 dari 13 berfoto (yang dihapus Admin tetap kosong)',
    pub.pejabat.filter(p => p.foto).length === 12
    && dariNama['Unang Sunardi, S.H.'].foto === null,
    JSON.stringify(pub.pejabat).slice(0, 300));
  cek('tiga Kepala Urusan kini berfoto di API publik',
    ['Fabry Farisi Punandio, S.H., M.M.',
     'Aep Suargana, A.MTG., S.H., M.H.',
     'Yekti Galih Selowati, S.Pi., M.H.'].every(n =>
      dariNama[n].foto
      && dariNama[n].foto
        === '/api/publik/landing/pejabat/' + dariNama[n].id + '/foto'));
  let r = await fetch(sv.base
    + dariNama['Fabry Farisi Punandio, S.H., M.M.'].foto);
  cek('foto Kepala Urusan publik terlayani JPEG',
    r.ok && (r.headers.get('content-type') || '').includes('jpeg'));
  r = await fetch(sv.base
    + dariNama['Wahyu Priyat Setiawan, S.H.'].foto);
  const isiAdmin = Buffer.from(await r.arrayBuffer());
  cek('foto Admin TU tidak ditimpa seed v3.60',
    isiAdmin.includes(Buffer.from('ADMIN'))
    && !isiAdmin.includes(Buffer.from('V360')));
  r = await fetch(sv.base + dariNama['Chandra Caniago, S.AP., M.Si'].foto);
  const isiChandra = Buffer.from(await r.arrayBuffer());
  cek('foto seed lama v3.50 diganti foto Unit Kerja v3.60',
    isiChandra.includes(Buffer.from('V360-02-chandra-caniago.jpg'))
    && !isiChandra.includes(Buffer.from('SEED-LAMA')));
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Admin TU sandbox', admin.ok);
  r = await fetch(sv.base + '/api/admin-landing/pejabat/'
    + dariNama['Raden Mas Kristyo Nugroho, A.Md.I.P., S.H., M.H.'].id
    + '/foto',
    { method: 'DELETE', headers: { Cookie: admin.cookie } });
  cek('Admin TU menghapus foto Kepala Bapas', r.ok);
} finally { await sv.berhenti(); }

console.log('== Sandbox fase 3: seed tidak menghidupkan hapusan Admin ==');
sv = await jalankanServer(dir);
try {
  const pub = await (await fetch(sv.base + '/api/publik/landing')).json();
  const dariNama = Object.fromEntries(pub.pejabat.map(p => [p.nama, p]));
  cek('restart: foto dihapus Admin tidak kembali, 11 lain tetap',
    dariNama['Raden Mas Kristyo Nugroho, A.Md.I.P., S.H., M.H.'].foto
      === null
    && pub.pejabat.filter(p => p.foto).length === 11,
    JSON.stringify(pub.pejabat).slice(0, 300));
  const html = await (await fetch(sv.base + '/landing')).text();
  cek('halaman landing berjenjang + bersih Monalisa/Siap Kerja',
    html.includes('jenjang-pejabat')
    && html.includes('Kepala Seksi & Kepala Sub Bagian')
    && !/monalisa/i.test(html.replaceAll('https://monalisa.elbar.my.id/', ''))
    && !/siap\s*kerja/i.test(html));
} finally { await sv.berhenti(); }
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
