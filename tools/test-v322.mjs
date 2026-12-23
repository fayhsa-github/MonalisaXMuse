// Uji v3.22 — slide login manual Instagram Bapas (Fayhsa
// 23 Des 2026 23:50 WIB IG Bapas Jakarta Barat; 23:52 WIB
// manual dulu, API resmi nanti). Kartu Admin TU section
// Tampilan Login: tempel tautan postingan + judul + tanggal,
// urut/aktif/nonaktif/hapus, hanya Admin TU. Slide aktif
// ikut carousel sesudah kutipan PASTI, sebelum berita RSS.
// Sandbox samaran, tanpa internet asli, tanpa Playwright.
// Jalankan: node tools/test-v322.mjs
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
const idx = readFileSync('public/index.html', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js', 'lib/slide-login-v322.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.22 satu sumber',
  app.includes("const APP_VERSION = 'v3.37';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.22 sesudah v3.21 + aturan hidup slide manual',
  arsip.indexOf('## Definisi v3.22') > arsip.indexOf('## Definisi v3.21')
  && agents.includes('Slide login manual Instagram Bapas (v3.22')
  && agents.includes('section\n  baru **Tampilan Login**'));

console.log('== Validasi tautan/judul/tanggal (unit) ==');
const requireCjs = createRequire(import.meta.url);
const slide = requireCjs(path.join(akar, 'lib', 'slide-login-v322.js'));
cek('tautan postingan/reel Instagram sah + dinormalkan tanpa pelacak',
  slide.tautanInstagramSahV322('https://www.instagram.com/p/ABC123xyz_/?igsh=pelacak')
    === 'https://www.instagram.com/p/ABC123xyz_/'
  && slide.tautanInstagramSahV322('https://instagram.com/reel/XYZ-789abc/')
    === 'https://www.instagram.com/reel/XYZ-789abc/'
  && slide.tautanInstagramSahV322('https://www.instagram.com/bapasjakbar/reels/XYZ-789abc/')
    === 'https://www.instagram.com/reel/XYZ-789abc/');
cek('domain lain/http/javascript/data/profil ditolak',
  slide.tautanInstagramSahV322('https://contoh.id/p/ABC123xyz') === null
  && slide.tautanInstagramSahV322('http://www.instagram.com/p/ABC123xyz') === null
  && slide.tautanInstagramSahV322('javascript:alert(1)') === null
  && slide.tautanInstagramSahV322('data:text/html,halo') === null
  && slide.tautanInstagramSahV322('https://www.instagram.com/bapasjakbar/') === null
  && slide.tautanInstagramSahV322('https://instagram.com.evil.id/p/ABC123xyz') === null);
{
  const hariIni = '2026-12-24';
  const ok = slide.validasiSlideLoginV322(
    { judul: '  Panen   klien  ', tautan: 'https://www.instagram.com/p/ABC123xyz/' }, hariIni);
  cek('judul dirapikan + tanggal kosong = tanggal input',
    ok.ok && ok.slide.judul === 'Panen klien' && ok.slide.tanggal === hariIni,
    JSON.stringify(ok));
  cek('judul kosong/kepanjangan ditolak',
    !slide.validasiSlideLoginV322(
      { judul: ' ', tautan: 'https://www.instagram.com/p/ABC123xyz/' }, hariIni).ok
    && !slide.validasiSlideLoginV322(
      { judul: 'x'.repeat(161), tautan: 'https://www.instagram.com/p/ABC123xyz/' }, hariIni).ok
    && slide.validasiSlideLoginV322(
      { judul: 'x'.repeat(160), tautan: 'https://www.instagram.com/p/ABC123xyz/' }, hariIni).ok);
  cek('tanggal masa depan/tidak sah ditolak, tanggal sah diterima',
    !slide.validasiSlideLoginV322(
      { judul: 'Judul', tautan: 'https://www.instagram.com/p/ABC123xyz/', tanggal: '2026-12-25' }, hariIni).ok
    && !slide.validasiSlideLoginV322(
      { judul: 'Judul', tautan: 'https://www.instagram.com/p/ABC123xyz/', tanggal: '2026-02-31' }, hariIni).ok
    && slide.validasiSlideLoginV322(
      { judul: 'Judul', tautan: 'https://www.instagram.com/p/ABC123xyz/', tanggal: '2026-12-20' }, hariIni).ok);
  const publik = slide.slidePublikV322(
    { judul: '<b>Panen</b> klien', tautan: 'https://www.instagram.com/p/ABC123xyz/?igsh=x', tanggal: '2026-12-20' });
  cek('bentuk publik hanya judul/label/tanggal/tautan',
    publik && Object.keys(publik).sort().join(',') === 'judul,media,tanggal,tautan'
    && publik.media === 'Instagram Bapas Jakarta Barat'
    && publik.tautan === 'https://www.instagram.com/p/ABC123xyz/',
    JSON.stringify(publik));
}

console.log('== UI kartu Admin + carousel (statis) ==');
cek('kartu Slide Login di section Tampilan Login, hanya kelola Admin TU',
  app.includes("seksiAdmin('Tampilan Login'")
  && app.includes('Tambah Slide Instagram') && app.includes('Daftar Slide, Preview')
  && app.includes('id="afSlideTautan"') && app.includes('id="afSlideJudul"')
  && app.includes('maxlength="160"') && app.includes('id="afSlideTanggal"')
  && app.includes('afMuatSlideLogin(); }')
  && app.includes("api('/api/admin-slide-login')"));
cek('aksi naik/turun/aktif/nonaktif/hapus + judul di-escape',
  app.includes("afGeserSlideLogin(${s.id},'naik')")
  && app.includes("afGeserSlideLogin(${s.id},'turun')")
  && app.includes('afToggleSlideLogin(${s.id},${s.aktif ? 0 : 1})')
  && app.includes('afHapusSlideLogin(${s.id})')
  && app.includes('<b>${esc(s.judul)}</b>')
  && app.includes('rel="noopener noreferrer">Lihat postingan</a>'));
cek('carousel: slide manual sesudah kutipan sebelum berita, label Instagram',
  app.includes('...(d && Array.isArray(d.slide_manual) ? d.slide_manual : [])')
  && app.indexOf('d.slide_manual') < app.indexOf('d.berita) ? d.berita')
  && app.includes("'data-slide-instagram' : 'data-slide-berita'")
  && app.includes("'Instagram Bapas Jakarta Barat ' + i")
  && app.includes("slide.querySelector('.carousel-judul-v320').textContent = String(b.judul)")
  && idx.includes('data-slide-kutipan'));
cek('CSS daftar slide HP membungkus + server gerbang Admin TU + tabel',
  css.includes('.slide-login-baris{flex-wrap:wrap}')
  && css.includes('.slide-login-aksi{width:100%')
  && srv.includes("req.user.peran !== 'ADMIN_TU'")
  && srv.includes('CREATE TABLE IF NOT EXISTS slide_login_manual')
  && srv.includes("app.get('/api/admin-slide-login', requireAuth")
  && srv.includes('slide_manual: slideManual'));

// ---------- sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v322-'));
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
  const port = 36950 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v322-rahasia', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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

console.log('== Sandbox v3.22: Admin TU kelola, peran lain ditolak ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  const kepala = await login(sv.base, 'kepala', 'kepala123');
  const pk = await login(sv.base, 'pk_contoh', 'pk123');
  cek('login Admin + Kepala + PK sandbox', admin.ok && kepala.ok && pk.ok);
  const H = (u) => ({ Cookie: u.cookie, 'Content-Type': 'application/json' });
  const panggil = async (u, metode, jalur, body) => {
    const r = await fetch(sv.base + jalur, {
      method: metode,
      headers: u ? H(u) : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body) });
    return { r, body: await r.json().catch(() => ({})) };
  };
  const publik = async () => {
    const r = await fetch(sv.base + '/api/publik/berita-login');
    return { r, body: await r.json().catch(() => ({})) };
  };

  let x = await publik();
  cek('publik awal: slide_manual kosong + berita kosong aman tanpa login',
    x.r.ok && Array.isArray(x.body.slide_manual) && x.body.slide_manual.length === 0
    && Array.isArray(x.body.berita), JSON.stringify(x.body).slice(0, 200));

  x = await panggil(null, 'GET', '/api/admin-slide-login');
  cek('tanpa login kelola ditolak 401', x.r.status === 401, x.r.status);
  for (const [nama, u] of [['Kepala', kepala], ['PK', pk]]) {
    const g = await panggil(u, 'GET', '/api/admin-slide-login');
    const p = await panggil(u, 'POST', '/api/admin-slide-login',
      { judul: 'Coba', tautan: 'https://www.instagram.com/p/ABC123xyz/' });
    cek(nama + ' ditolak kelola slide (403 lihat + tambah)',
      g.r.status === 403 && p.r.status === 403,
      g.r.status + '/' + p.r.status);
  }

  x = await panggil(admin, 'POST', '/api/admin-slide-login',
    { judul: 'Domain lain', tautan: 'https://contoh.id/p/ABC123xyz/' });
  cek('tautan domain lain ditolak 400', x.r.status === 400, JSON.stringify(x.body));
  x = await panggil(admin, 'POST', '/api/admin-slide-login',
    { judul: 'Skema jahat', tautan: 'javascript:alert(1)' });
  cek('tautan javascript ditolak 400', x.r.status === 400, JSON.stringify(x.body));
  x = await panggil(admin, 'POST', '/api/admin-slide-login',
    { judul: 'x'.repeat(161), tautan: 'https://www.instagram.com/p/ABC123xyz/' });
  cek('judul kepanjangan ditolak 400', x.r.status === 400, JSON.stringify(x.body));

  const penanda = 'penandaunik322';
  x = await panggil(admin, 'POST', '/api/admin-slide-login', {
    judul: '<b>Panen</b> klien ' + penanda,
    tautan: 'https://www.instagram.com/p/ABC123xyz/?igsh=pelacak',
    tanggal: '2026-12-20',
  });
  cek('Admin tambah slide pertama aktif, tautan ternormalisasi',
    x.r.ok && x.body.slide.length === 1 && x.body.slide[0].aktif === 1
    && x.body.slide[0].tautan === 'https://www.instagram.com/p/ABC123xyz/'
    && x.body.slide[0].tanggal === '2026-12-20',
    JSON.stringify(x.body).slice(0, 350));
  const id1 = x.body.id;
  x = await panggil(admin, 'POST', '/api/admin-slide-login', {
    judul: 'Reel pembimbingan kemandirian',
    tautan: 'https://instagram.com/reel/XYZ-789abc/',
  });
  const id2 = x.body.id;
  cek('Admin tambah slide kedua, tanggal kosong = hari ini',
    x.r.ok && x.body.slide.length === 2
    && /^\d{4}-\d{2}-\d{2}$/.test(x.body.slide[1].tanggal),
    JSON.stringify(x.body).slice(0, 350));

  x = await publik();
  cek('publik memuat slide manual aktif urut Admin, hanya field publik + gambar lokal v3.24, tanpa data Monalisa',
    x.body.slide_manual.length === 2
    && x.body.slide_manual[0].judul.includes(penanda)
    && x.body.slide_manual[1].judul.includes('Reel pembimbingan')
    && x.body.slide_manual.every(s => Object.keys(s).sort().join(',')
      === 'gambar,judul,media,tanggal,tautan'
      && (s.gambar === null || /^\/api\/publik\/slide-login\/\d+\/gambar$/.test(s.gambar))
      && s.media === 'Instagram Bapas Jakarta Barat')
    && !JSON.stringify(x.body).match(/klien_id|no_registrasi|password|"nik"|dibuat_oleh/i),
    JSON.stringify(x.body).slice(0, 400));

  x = await panggil(admin, 'POST', '/api/admin-slide-login/' + id2 + '/geser',
    { arah: 'naik' });
  cek('geser naik mengubah urutan daftar Admin',
    x.r.ok && x.body.slide[0].id === id2 && x.body.slide[1].id === id1,
    JSON.stringify(x.body.slide));
  x = await publik();
  cek('urutan publik mengikuti urutan Admin sesudah geser',
    x.body.slide_manual[0].judul.includes('Reel pembimbingan')
    && x.body.slide_manual[1].judul.includes(penanda),
    JSON.stringify(x.body.slide_manual));

  x = await panggil(pk, 'PUT', '/api/admin-slide-login/' + id1, { aktif: false });
  cek('PK ditolak nonaktifkan (403)', x.r.status === 403, x.r.status);
  x = await panggil(admin, 'PUT', '/api/admin-slide-login/' + id1, { aktif: false });
  cek('Admin nonaktifkan slide', x.r.ok && x.body.aktif === 0, JSON.stringify(x.body).slice(0, 200));
  x = await publik();
  cek('slide nonaktif tidak tampil publik',
    x.body.slide_manual.length === 1
    && !JSON.stringify(x.body).includes(penanda),
    JSON.stringify(x.body.slide_manual));
  x = await panggil(admin, 'PUT', '/api/admin-slide-login/' + id1, { aktif: true });
  cek('Admin aktifkan lagi slide', x.r.ok && x.body.aktif === 1);

  x = await panggil(kepala, 'DELETE', '/api/admin-slide-login/' + id2);
  cek('Kepala ditolak hapus (403)', x.r.status === 403, x.r.status);
  x = await panggil(admin, 'DELETE', '/api/admin-slide-login/' + id2);
  cek('Admin hapus slide', x.r.ok && x.body.slide.length === 1, JSON.stringify(x.body).slice(0, 200));
  x = await publik();
  cek('slide terhapus tidak tampil publik, tersisa satu aktif',
    x.body.slide_manual.length === 1
    && x.body.slide_manual[0].judul.includes(penanda),
    JSON.stringify(x.body.slide_manual));

  const html = await (await fetch(sv.base + '/')).text();
  cek('halaman login terlayani v3.22 + carousel + kutipan + form utuh',
    html.includes('data-carousel-login')
    && html.includes('Transformasi digital layanan pemasyarakatan')
    && html.includes('id="formLogin"') && html.includes('v3.24'));

  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'), { readOnly: true });
  const aktivitas = db.prepare(
    "SELECT aksi, detail FROM aktivitas WHERE aksi LIKE 'Slide login Instagram%'").all();
  const auditBocor = db.prepare(
    "SELECT COUNT(*) c FROM audit_log WHERE detail LIKE ? OR entitas_label LIKE ?")
    .get('%' + penanda + '%', '%' + penanda + '%').c;
  const auditSlide = db.prepare(
    "SELECT COUNT(*) c FROM audit_log WHERE modul LIKE '%Slide%' OR detail LIKE '%Slide login Instagram%'").get().c;
  cek('audit/aktivitas mencatat kelola slide tanpa judul/tautan',
    aktivitas.length >= 5
    && aktivitas.every(a => !String(a.detail).includes(penanda)
      && !String(a.detail).includes('instagram.com'))
    && auditBocor === 0 && auditSlide >= 1,
    JSON.stringify({ aktivitas: aktivitas.length, auditBocor, auditSlide }));
  db.close();
} finally { await sv.berhenti(); }

console.log(`\nHasil v3.22: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
