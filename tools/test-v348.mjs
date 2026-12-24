// Uji v3.48 — CMS landing page publik + API publik + menu
// publik (Fayhsa 24 Des 2026 09:32 WIB CMS Admin berita/
// pejabat/Hubungi Kami + html dan API; 09:33 WIB landing
// jangan terlalu panjang, buatkan menu). Nama samaran,
// sandbox, tanpa Playwright. Jalankan: node tools/test-v348.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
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
const landingHtml = readFileSync('public/landing.html', 'utf8');
console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js', 'lib/landing-v348.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.48 satu sumber',
  app.includes("const APP_VERSION = 'v3.48';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.48 sesudah v3.47 + aturan hidup',
  arsip.indexOf('## Definisi v3.48') > arsip.indexOf('## Definisi v3.47')
  && agents.includes('CMS landing page publik + API publik + menu publik'));
cek('submenu Landing Page keenam Admin API ikon globe + panel + kartu CMS',
  app.includes("['landing-page', 'Landing Page', 'globe'")
  && app.indexOf("'landing-page'") > app.indexOf("'tampilan-login'")
  && app.indexOf("'landing-page'") < app.indexOf("'catatan-riwayat'")
  && app.includes("panelAdmin('landing-page', 'afRingkasLanding'")
  && app.includes('async function afMuatLanding()')
  && app.includes('Tambah Berita &amp; Kegiatan')
  && app.includes('Hubungi Kami, Sambutan &amp; Statistik'));
cek('server: gerbang Admin TU + Kepala ringkasan + API publik + rute /landing',
  srv.includes('function gerbangLandingAdminTuV348')
  && srv.includes("req.user.peran === 'KEPALA'")
  && srv.includes("app.get('/api/publik/landing'")
  && srv.includes("app.get('/landing'")
  && srv.includes('landing_kunjungan'));

console.log('== Menu publik + halaman landing (statis) ==');
const menuHarap = [
  ['Beranda', 'beranda'], ['Profil', 'profil'], ['Layanan', 'layanan'],
  ['Berita &amp; Kegiatan', 'berita'], ['Pejabat', 'pejabat'],
  ['Statistik', 'statistik'], ['Hubungi Kami', 'hubungi'],
];
cek('menu publik memuat semua butir + Login Monalisa',
  menuHarap.every(([label, id]) =>
    landingHtml.includes(`href="#${id}" data-menu="${id}">${label}</a>`))
  && landingHtml.includes('<a href="/" class="login">Login Monalisa</a>'));
cek('tiap butir menu menunjuk bagian yang ada',
  menuHarap.every(([, id]) => landingHtml.includes(`id="${id}"`)));
cek('menu tempel + tombol menu HP + bagian aktif ditandai',
  landingHtml.includes('nav.menu-publik{position:sticky')
  && landingHtml.includes('id="tombolMenu"')
  && landingHtml.includes('aria-expanded')
  && landingHtml.includes('tandaiMenuAktif')
  && landingHtml.includes('.menu-daftar a.aktif'));
cek('SVG peta 8 kecamatan + alur Litmas + kartu layanan + carousel',
  landingHtml.includes('id="petaKecamatan"')
  && ['Palmerah', 'Kebon Jeruk', 'Tambora', 'Kembangan',
    'Grogol Petamburan', 'Cengkareng', 'Taman Sari', 'Kalideres']
    .every(k => landingHtml.includes(k))
  && landingHtml.includes('id="alurLitmas"')
  && landingHtml.includes('kartu-layanan')
  && landingHtml.includes('carouselBerita'));
cek('pantau Litmas segera hadir jujur, tanpa isian kode palsu',
  landingHtml.includes('Segera Hadir')
  && landingHtml.includes('id="pantauKeterangan"')
  && !/kode akses[^<]*<input/i.test(landingHtml)
  && !landingHtml.includes('DEMO-2026'));
cek('render isi CMS textContent + reduced-motion + font lokal',
  landingHtml.includes('textContent')
  && !landingHtml.includes('innerHTML = b.')
  && landingHtml.includes('prefers-reduced-motion')
  && landingHtml.includes('fonts/PlusJakartaSans-latin-wght.woff2')
  && !landingHtml.includes('fonts.googleapis.com'));

console.log('== Unit validasi CMS ==');
const requireCjs = createRequire(import.meta.url);
const lib = requireCjs(path.join(akar, 'lib', 'landing-v348.js'));
const hariIni = '2026-12-24';
let v = lib.validasiBeritaLandingV348({
  judul: 'Panen Bimker Samaran348', isi: 'Kegiatan samaran.',
  kategori: 'Kegiatan Bimker', tanggal: '2026-12-20',
  tautan: 'https://www.instagram.com/p/ABC123/' }, hariIni);
cek('berita Bimker sah', v.ok && v.berita.kategori === 'Kegiatan Bimker');
cek('kategori di luar daftar ditolak',
  !lib.validasiBeritaLandingV348({ judul: 'X', kategori: 'Lainnya' }, hariIni).ok);
cek('judul kosong/kepanjangan ditolak',
  !lib.validasiBeritaLandingV348({ judul: ' ', kategori: 'Berita' }, hariIni).ok
  && !lib.validasiBeritaLandingV348(
    { judul: 'x'.repeat(181), kategori: 'Berita' }, hariIni).ok);
cek('tautan javascript:/data:/relatif ditolak, https diterima',
  !lib.validasiBeritaLandingV348({ judul: 'X', kategori: 'Berita',
    tautan: 'javascript:alert(1)' }, hariIni).ok
  && !lib.validasiBeritaLandingV348({ judul: 'X', kategori: 'Berita',
    tautan: 'data:text/html,halo' }, hariIni).ok
  && !lib.validasiBeritaLandingV348({ judul: 'X', kategori: 'Berita',
    tautan: '/halaman' }, hariIni).ok
  && lib.validasiBeritaLandingV348({ judul: 'X', kategori: 'Berita',
    tautan: 'https://contoh.id/berita' }, hariIni).ok);
cek('tanggal masa depan/tidak sah ditolak, kosong = hari ini',
  !lib.validasiBeritaLandingV348({ judul: 'X', kategori: 'Berita',
    tanggal: '2027-01-01' }, hariIni).ok
  && !lib.validasiBeritaLandingV348({ judul: 'X', kategori: 'Berita',
    tanggal: '2026-02-31' }, hariIni).ok
  && lib.validasiBeritaLandingV348({ judul: 'X', kategori: 'Berita' },
    hariIni).berita.tanggal === hariIni);
cek('pejabat sah + nama/jabatan wajib',
  lib.validasiPejabatLandingV348(
    { nama: 'Pejabat Samaran348', jabatan: 'Kepala Samaran' }).ok
  && !lib.validasiPejabatLandingV348({ nama: '', jabatan: 'X' }).ok
  && !lib.validasiPejabatLandingV348({ nama: 'X', jabatan: '' }).ok);
v = lib.validasiPengaturanLandingV348({
  kontak: { alamat: 'Jl. Samaran 1', telepon: '021-000', whatsapp: '0812000',
    email: 'samaran@contoh.id', jam_layanan: 'Senin–Jumat',
    tautan_peta: 'https://maps.contoh.id/x',
    instagram: 'https://www.instagram.com/samaran/' },
  sambutan: { judul: 'Halo', isi: 'Selamat datang.' },
  statistik_tampil: false });
cek('pengaturan kontak+sambutan sah, statistik mati',
  v.ok && v.statistik_tampil === 0 && v.kontak.instagram.includes('instagram'));
cek('tautan media sosial jahat + pos-el salah ditolak',
  !lib.validasiPengaturanLandingV348(
    { kontak: { instagram: 'javascript:alert(1)' } }).ok
  && !lib.validasiPengaturanLandingV348(
    { kontak: { email: 'bukan-email' } }).ok);
const bawaan = lib.kontakBawaanV348({
  alamat_kop: 'Jalan Palmerah Barat V, No. 12', telepon: '021-5483734',
  email: 'bapas.jakbar@kemenimipas.go.id' });
cek('bawaan Hubungi Kami dari config instansi, sosmed kosong tidak dikarang',
  bawaan.alamat.includes('Palmerah') && bawaan.telepon === '021-5483734'
  && bawaan.instagram === '' && bawaan.whatsapp === '');
cek('bentuk publik berita/pejabat hanya field tampilan',
  lib.beritaPublikV348({ id: 7, judul: 'Judul', isi: 'Isi',
    kategori: 'Berita', tanggal: '2026-12-20', tautan: 'javascript:x',
    foto_ada: 1 }).tautan === null
  && lib.beritaPublikV348({ id: 7, judul: 'Judul', kategori: 'Berita',
    foto_ada: 1 }).foto === '/api/publik/landing/berita/7/foto'
  && lib.pejabatPublikV348({ id: 3, nama: 'Nama', jabatan: 'Jabatan',
    foto_ada: 0 }).foto === null);

// ---------- sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v348-'));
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
  const port = 38550 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v348-rahasia-sandbox' };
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
    try { const r = await fetch(base + '/'); if (r.ok) break; } catch (e) {}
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

console.log('== Sandbox: CMS Admin TU + API publik + kunjungan ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  const kepala = await login(sv.base, 'kepala', 'kepala123');
  const pk = await login(sv.base, 'pk_contoh', 'pk123');
  cek('login Admin TU + Kepala + PK sandbox', admin.ok && kepala.ok && pk.ok);
  const H = (u) => ({ Cookie: u.cookie, 'Content-Type': 'application/json' });
  const panggil = async (u, metode, jalur, body) => {
    const r = await fetch(sv.base + jalur, { method: metode,
      headers: u ? H(u) : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body) });
    return { r, body: await r.json().catch(() => ({})) };
  };

  let x = await panggil(pk, 'GET', '/api/admin-landing');
  cek('PK ditolak membaca CMS landing (403)', x.r.status === 403);
  x = await panggil(pk, 'POST', '/api/admin-landing/berita',
    { judul: 'Judul PK Samaran348', kategori: 'Berita' });
  cek('PK ditolak menambah berita (403)', x.r.status === 403);
  x = await panggil(kepala, 'GET', '/api/admin-landing');
  cek('Kepala hanya ringkasan status, tanpa daftar isi CMS',
    x.r.ok && x.body.boleh_kelola === false && !!x.body.ringkas
    && x.body.berita === undefined && x.body.kontak === undefined);
  x = await panggil(kepala, 'POST', '/api/admin-landing/pejabat',
    { nama: 'Pejabat Kepala Samaran348', jabatan: 'Kepala' });
  cek('Kepala ditolak mengelola pejabat (403)', x.r.status === 403);
  x = await panggil(null, 'POST', '/api/admin-landing/berita',
    { judul: 'Tanpa Login Samaran348', kategori: 'Berita' });
  cek('tanpa login ditolak mengelola CMS', x.r.status === 401 || x.r.status === 403);

  x = await panggil(admin, 'POST', '/api/admin-landing/berita', {
    judul: 'Panen Bimker Samaran348', isi: 'Kegiatan bimbingan kerja samaran.',
    kategori: 'Kegiatan Bimker', tautan: 'javascript:alert(1)' });
  cek('Admin tautan jahat ditolak server (400)', x.r.status === 400);
  x = await panggil(admin, 'POST', '/api/admin-landing/berita', {
    judul: 'Panen Bimker Samaran348', isi: 'Kegiatan bimbingan kerja samaran.',
    kategori: 'Kegiatan Bimker' });
  cek('Admin menambah berita Bimker', x.r.ok && x.body.id > 0,
    JSON.stringify(x.body).slice(0, 300));
  const beritaId = x.body.id;
  x = await panggil(admin, 'POST', '/api/admin-landing/pejabat',
    { nama: 'Pejabat Samaran348', jabatan: 'Kepala Bapas Samaran' });
  cek('Admin menambah pejabat', x.r.ok && x.body.id > 0);
  const pejabatId = x.body.id;
  x = await panggil(admin, 'PUT', '/api/admin-landing/pengaturan', {
    kontak: { alamat: 'Jl. Samaran348 No. 1, Jakarta Barat',
      telepon: '021-000348', whatsapp: '0812000348',
      email: 'samaran348@contoh.id', jam_layanan: 'Senin–Jumat, 08.00–15.30 WIB',
      tautan_peta: 'https://maps.contoh.id/samaran348',
      instagram: 'https://www.instagram.com/samaran348/' },
    sambutan: { judul: 'Selamat datang Samaran348', isi: 'Sambutan samaran.' },
    statistik_tampil: false });
  cek('Admin menyimpan Hubungi Kami + sambutan', x.r.ok
    && x.body.kontak.whatsapp === '0812000348');

  // Unggah foto PNG 1x1 sah + berkas bukan gambar ditolak
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAGUlEQVR4nGMQM4j5TwlmGDVg1IBRA4aLAQDKE6EQwwE0zwAAAABJRU5ErkJggg==',
    'base64');
  const unggah = async (jenis, id, isi, tipe, nama) => {
    const fd = new FormData();
    fd.append('file', new Blob([isi], { type: tipe }), nama);
    const r = await fetch(sv.base + '/api/admin-landing/' + jenis + '/' + id + '/foto',
      { method: 'POST', headers: { Cookie: admin.cookie }, body: fd });
    return { r, body: await r.json().catch(() => ({})) };
  };
  x = await unggah('berita', beritaId, Buffer.from('bukan gambar'), 'image/png', 'x.png');
  cek('unggahan bukan gambar ditolak', x.r.status === 400);
  x = await unggah('berita', beritaId, png, 'image/png', 'foto.png');
  cek('Admin unggah foto berita', x.r.ok, JSON.stringify(x.body).slice(0, 200));
  x = await unggah('pejabat', pejabatId, png, 'image/png', 'foto.png');
  cek('Admin unggah foto pejabat', x.r.ok);

  // API publik tanpa login
  const publik = async () => {
    const r = await fetch(sv.base + '/api/publik/landing');
    return { r, body: await r.json().catch(() => ({})) };
  };
  let pub = await publik();
  const teksPub = JSON.stringify(pub.body);
  cek('API publik: berita + pejabat + kontak aktif tampil tanpa login',
    pub.r.ok
    && pub.body.berita.some(b => b.judul === 'Panen Bimker Samaran348' && b.foto)
    && pub.body.pejabat.some(p => p.nama === 'Pejabat Samaran348' && p.foto)
    && pub.body.kontak.whatsapp === '0812000348'
    && pub.body.sambutan.judul === 'Selamat datang Samaran348');
  cek('API publik tanpa data klien + statistik bawaan mati + pantau jujur',
    !teksPub.includes('no_registrasi') && !teksPub.includes('"nik"') && !teksPub.includes('klien_id')
    && pub.body.statistik === null
    && pub.body.pantau_litmas.tersedia === false
    && pub.body.pantau_litmas.keterangan.includes('segera hadir'));
  let rFoto = await fetch(sv.base + '/api/publik/landing/berita/' + beritaId + '/foto');
  cek('foto berita aktif tampil publik', rFoto.ok
    && String(rFoto.headers.get('content-type')).includes('image'));

  // Nonaktifkan -> hilang dari publik (isi + foto)
  x = await panggil(admin, 'PUT', '/api/admin-landing/berita/' + beritaId,
    { aktif: false });
  cek('Admin menonaktifkan berita', x.r.ok && x.body.aktif === 0);
  pub = await publik();
  rFoto = await fetch(sv.base + '/api/publik/landing/berita/' + beritaId + '/foto');
  cek('berita nonaktif + fotonya hilang dari publik',
    !pub.body.berita.some(b => b.id === beritaId) && rFoto.status === 404);
  x = await panggil(admin, 'PUT', '/api/admin-landing/berita/' + beritaId,
    { aktif: true });
  cek('Admin mengaktifkan lagi berita', x.r.ok && x.body.aktif === 1);

  // Kunjungan: /landing terhitung, aplikasi internal tidak
  pub = await publik();
  const sebelum = pub.body.kunjungan.hari_ini;
  const rLanding = await fetch(sv.base + '/landing');
  const htmlLanding = await rLanding.text();
  await fetch(sv.base + '/landing');
  await fetch(sv.base + '/');
  pub = await publik();
  cek('halaman /landing tersaji ber-menu + kunjungan bertambah 2 saja',
    rLanding.ok && htmlLanding.includes('data-menu="hubungi"')
    && pub.body.kunjungan.hari_ini === sebelum + 2
    && pub.body.kunjungan.total >= pub.body.kunjungan.hari_ini,
    JSON.stringify(pub.body.kunjungan) + ' sebelum=' + sebelum);

  // Saklar statistik menyala -> agregat angka saja
  x = await panggil(admin, 'PUT', '/api/admin-landing/pengaturan', {
    kontak: { alamat: 'Jl. Samaran348 No. 1', email: 'samaran348@contoh.id' },
    sambutan: { judul: 'Selamat datang Samaran348', isi: 'Sambutan samaran.' },
    statistik_tampil: true });
  pub = await publik();
  cek('saklar statistik menyala: agregat angka tampil',
    x.r.ok && pub.body.statistik
    && Number.isFinite(pub.body.statistik.aktif_bimbingan)
    && Number.isFinite(pub.body.statistik.litmas_selesai_tahun_ini));
} finally {
  await sv.berhenti();
}
{
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const audit = db.prepare(
    "SELECT detail, entitas_label FROM audit_log WHERE jalur LIKE '/api/admin-landing%'").all();
  const teksAudit = JSON.stringify(audit);
  cek('audit CMS landing id saja, tanpa judul/nama/isi',
    audit.length > 0
    && !teksAudit.includes('Panen Bimker Samaran348')
    && !teksAudit.includes('Pejabat Samaran348')
    && !teksAudit.includes('0812000348'));
  const kunj = db.prepare('SELECT * FROM landing_kunjungan').all();
  cek('kunjungan tersimpan agregat per hari tanpa IP/identitas',
    kunj.length >= 1 && kunj.every(k =>
      Object.keys(k).sort().join(',') === 'jumlah,tanggal'));
  db.close();
}
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
