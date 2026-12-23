// Uji v3.20 — carousel berita positif pemasyarakatan di
// halaman login (Fayhsa 23 Des 2026 23:27 WIB: kutipan diganti
// tautan berita positif dari Google/Detik/Kompas/KompasTV/
// DetikNews bergantian seperti slide; 23:29 WIB kutipan PASTI
// tetap slide pertama). Server mengambil RSS berkala +
// menyaring ketat + cache; endpoint publik hanya judul/media/
// tanggal/tautan; kosong/gagal = kutipan saja. Sumber berita
// tiruan lokal 127.0.0.1, tanpa internet asli, tanpa Playwright.
// Jalankan: node tools/test-v320.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';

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
const libBerita = readFileSync('lib/berita-login-v320.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js', 'lib/berita-login-v320.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.20 satu sumber',
  app.includes("const APP_VERSION = 'v3.27';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.20 sesudah v3.19 + aturan hidup carousel login',
  arsip.indexOf('## Definisi v3.20') > arsip.indexOf('## Definisi v3.19')
  && agents.includes('Carousel berita positif login (v3.20')
  && agents.includes('kutipan PASTI tetap slide pertama'));

console.log('== UI carousel (statis) ==');
const kutipanPersis = '&ldquo;Transformasi digital layanan pemasyarakatan untuk mewujudkan pelayanan publik yang PASTI (Profesional, Akuntabel, Sinergi, Transparan, dan Inovatif).&rdquo;';
cek('slide pertama kutipan PASTI persis di login + ganti password',
  (idx.split(kutipanPersis).length - 1) === 2
  && (idx.split('data-slide-kutipan').length - 1) === 2
  && (idx.split('data-carousel-login').length - 1) === 2
  && idx.indexOf('data-slide-kutipan') < idx.indexOf('id="formLogin"'));
cek('form login existing utuh (tidak berubah perilaku)',
  idx.includes('id="formLogin"') && idx.includes('id="lgUser"')
  && idx.includes('id="lgPass"') && idx.includes('id="loginBtn"')
  && idx.includes('Masuk Aplikasi') && idx.includes('Username / NIP'));
cek('carousel berganti 6 detik + jeda hover/sentuh/mengetik + titik',
  app.includes('JEDA_SLIDE_V320 = 6000')
  && app.includes("addEventListener('mouseenter'")
  && app.includes("addEventListener('touchstart'")
  && app.includes('ketikTerakhirV320')
  && app.includes("fetch('/api/publik/berita-login'")
  && idx.includes('data-carousel-titik'));
cek('judul di-escape (textContent) + tautan tab baru noopener + hanya http/https',
  app.includes("slide.querySelector('.carousel-judul-v320').textContent = String(b.judul)")
  && app.includes('rel="noopener noreferrer"')
  && app.includes('target="_blank"')
  && app.includes("u.protocol === 'http:' || u.protocol === 'https:'")
  && app.includes('esc(String(b.media'));
cek('tinggi stabil grid-stack + judul maks 3 baris + transisi ringan',
  css.includes('.auth-v8 .carousel-isi-v320{display:grid')
  && css.includes('grid-area:1/1')
  && css.includes('-webkit-line-clamp:3')
  && css.includes('transition:opacity .65s ease,transform .65s ease'));
cek('HP menyesuaikan + reduced-motion diam + cetak sembunyi',
  css.includes('.auth-v8 .carousel-judul-v320{font-size:17px}')
  && css.includes('@media(prefers-reduced-motion:reduce)')
  && app.includes('prefers-reduced-motion: reduce')
  && css.includes('.auth-v8 .carousel-login-v320{display:none!important}'));
cek('gagal/kosong diam-diam kutipan saja (tanpa loading/menahan form)',
  app.includes('if (!berita.length) return;')
  && app.includes('.catch(() => {')
  && app.includes('carousel gagal tidak menahan boot/login'));

console.log('== Saringan + parsing (unit) ==');
const requireCjs = createRequire(import.meta.url);
const berita = requireCjs(path.join(akar, 'lib', 'berita-login-v320.js'));
const kini = Date.now();
const item = (judul, ringkasan = '', hariLalu = 1, media = 'DetikNews') => ({
  judul, ringkasan, media,
  tautan: 'https://contoh.id/berita-' + Math.random().toString(36).slice(2),
  tanggal: new Date(kini - hariLalu * 86400000).toISOString(),
  _waktu: kini - hariLalu * 86400000,
});
cek('positif pemasyarakatan lolos',
  berita.beritaLolosSaringanV320(item('Bapas Klaten gelar pembimbingan kepribadian klien'))
  && berita.beritaLolosSaringanV320(item('Panen terong Griya Abhipraya, klien pemasyarakatan produktif'))
  && berita.beritaLolosSaringanV320(item('Warga binaan ikuti pelatihan keterampilan pembinaan kemandirian')));
cek('kasus/negatif ditolak apa pun kata positifnya',
  !berita.beritaLolosSaringanV320(item('Klien Bapas kabur saat pembimbingan'))
  && !berita.beritaLolosSaringanV320(item('Petugas pemasyarakatan sita sabu dari klien'))
  && !berita.beritaLolosSaringanV320(item('Oknum Bapas pungli, klien diperas'))
  && !berita.beritaLolosSaringanV320(item('Warga binaan tewas, pembinaan dievaluasi'))
  && !berita.beritaLolosSaringanV320(item('Tersangka korupsi lapas jalani pembimbingan'))
  && !berita.beritaLolosSaringanV320(item('Razia sidak lapas temukan barang terlarang')));
cek('positif bukan pemasyarakatan ditolak; warga binaan tanpa pembinaan ditolak',
  !berita.beritaLolosSaringanV320(item('Siswa berprestasi raih penghargaan pelatihan'))
  && !berita.beritaLolosSaringanV320(item('Warga binaan antre layanan kunjungan')));
cek('rehabilitasi narkoba positif jelas lolos, narkoba kasus ditolak',
  berita.beritaLolosSaringanV320(item(
    'Klien pemasyarakatan jalani rehabilitasi narkoba dengan pendampingan pemulihan'))
  && !berita.beritaLolosSaringanV320(item(
    'Klien pemasyarakatan kedapatan narkoba saat pelatihan')));
{
  const daftar = [
    item('Bapas A pembimbingan klien', '', 3),
    item('Bapas A pembimbingan klien', '', 3, 'Kompas'), // duplikat judul
    item('Bapas B pelatihan klien pemasyarakatan', '', 1),
    item('Bapas C panen klien pemasyarakatan', '', 40), // kedaluwarsa
    item('Bapas D pendampingan klien', '', 2),
  ];
  const hasil = berita.saringBeritaV320(daftar, kini);
  cek('dedupe + buang >30 hari + urut terbaru',
    hasil.length === 3
    && hasil[0].judul.startsWith('Bapas B')
    && hasil[1].judul.startsWith('Bapas D')
    && hasil[2].judul.startsWith('Bapas A')
    && hasil[2].media === 'DetikNews',
    JSON.stringify(hasil));
  const banyak = Array.from({ length: 12 }, (_, i) =>
    item('Bapas ' + i + ' pembimbingan klien pemasyarakatan', '', i));
  cek('maks tampil 8 berita',
    berita.saringBeritaV320(banyak, kini).length === 8);
  cek('hasil saring hanya judul/media/tanggal/tautan',
    hasil.every(b => Object.keys(b).sort().join(',')
      === 'judul,media,tanggal,tautan'));
}
{
  const xml = `<?xml version="1.0"?><rss><channel>
    <item><title>Bapas Magelang dampingi klien CB babak baru - Kompas.com</title>
    <link>https://regional.kompas.com/read/contoh</link>
    <pubDate>${new Date(kini - 86400000).toUTCString()}</pubDate>
    <description>Pendampingan klien pemasyarakatan.</description>
    <source url="https://regional.kompas.com">Kompas.com</source></item>
    <item><title>Bapas X pembimbingan klien</title>
    <link>javascript:alert(1)</link>
    <pubDate>${new Date(kini - 86400000).toUTCString()}</pubDate></item>
    </channel></rss>`;
  const terurai = berita.uraiRssV320(xml, null);
  cek('parsing RSS: media dari source, ekor judul dibuang, tautan javascript dibuang',
    terurai.length === 1
    && terurai[0].media === 'Kompas.com'
    && terurai[0].judul === 'Bapas Magelang dampingi klien CB babak baru',
    JSON.stringify(terurai));
}
cek('sumber RSS resmi + Google News, tanpa scraping/paywall',
  libBerita.includes('https://news.detik.com/rss')
  && libBerita.includes('https://www.kompas.com/getrss/nasional')
  && libBerita.includes('https://news.google.com/rss/search')
  && libBerita.includes('INTERVAL_AMBIL_MS_V320 = 6 * 60 * 60 * 1000')
  && srv.includes("app.get('/api/publik/berita-login'")
  && srv.includes("res.set('Cache-Control', 'public, max-age=300')"));

console.log('== Sandbox: endpoint publik + cache dari RSS tiruan ==');
const tglRss = (hariLalu) => new Date(kini - hariLalu * 86400000).toUTCString();
const rssTiruan = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel>
<title>Tiruan</title>
<item><title>Bapas Klaten perkuat kepribadian klien, dorong langkah baru</title>
<link>https://contoh.id/bapas-klaten-320</link><pubDate>${tglRss(1)}</pubDate>
<description>Pembimbingan kepribadian klien pemasyarakatan.</description>
<source url="https://contoh.id">Metropagi News</source></item>
<item><title>Klien Bapas kabur saat wajib lapor</title>
<link>https://contoh.id/kabur-320</link><pubDate>${tglRss(1)}</pubDate>
<description>Pembimbingan klien pemasyarakatan.</description></item>
<item><title>Panen hasil pembimbingan kemandirian klien Griya Abhipraya</title>
<link>https://contoh.id/panen-320</link><pubDate>${tglRss(2)}</pubDate>
<description>Klien pemasyarakatan panen sayur.</description>
<source url="https://contoh.id">DetikNews</source></item>
<item><title>Bapas Klaten perkuat kepribadian klien, dorong langkah baru</title>
<link>https://contoh-lain.id/duplikat-320</link><pubDate>${tglRss(1)}</pubDate>
<description>Pembimbingan klien pemasyarakatan.</description></item>
<item><title>Klien pemasyarakatan jalani rehabilitasi narkoba dengan pendampingan pemulihan</title>
<link>https://contoh.id/rehab-320</link><pubDate>${tglRss(3)}</pubDate>
<description>Pendampingan pemulihan klien.</description>
<source url="https://contoh.id">Kompas</source></item>
<item><title>Bapas lama pembimbingan klien pemasyarakatan</title>
<link>https://contoh.id/lama-320</link><pubDate>${tglRss(45)}</pubDate>
<description>Pembimbingan klien.</description></item>
</channel></rss>`;
let hitRss = 0;
const stubRss = createServer((req, res) => {
  hitRss++;
  res.writeHead(200, { 'Content-Type': 'application/rss+xml' });
  res.end(rssTiruan);
});
await new Promise(r => stubRss.listen(0, '127.0.0.1', r));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v320-'));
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
async function jalankanServer(dir, envTambahan) {
  const port = 36850 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'dummy-uji-v320', NODE_ENV: 'test',
    TZ: 'Asia/Jakarta', ...envTambahan };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  if (!envTambahan || !envTambahan.MONALISA_BERITA_URL_UJI)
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

const dir = buatSandbox();
// Fase A: cache kosong, penjadwal uji mati -> daftar kosong aman.
let sv = await jalankanServer(dir, {});
try {
  const r = await fetch(sv.base + '/api/publik/berita-login');
  const body = await r.json().catch(() => ({}));
  cek('tanpa login + cache kosong = 200 daftar kosong aman',
    r.ok && Array.isArray(body.berita) && body.berita.length === 0,
    JSON.stringify(body).slice(0, 200));
  cek('Cache-Control publik singkat khusus endpoint berita',
    (r.headers.get('cache-control') || '').includes('public, max-age=300'),
    r.headers.get('cache-control'));
  const html = await (await fetch(sv.base + '/')).text();
  cek('halaman login terlayani: carousel + kutipan + form utuh',
    html.includes('data-carousel-login')
    && html.includes('Transformasi digital layanan pemasyarakatan')
    && html.includes('id="formLogin"') && html.includes('v3.24'));
} finally { await sv.berhenti(); }

// Fase B: sumber RSS tiruan -> cache terisi tersaring.
sv = await jalankanServer(dir, {
  MONALISA_BERITA_URL_UJI: 'http://127.0.0.1:' + stubRss.address().port + '/rss',
});
try {
  let body = { berita: [] };
  const batas = Date.now() + 60000;
  while (Date.now() < batas) {
    const r = await fetch(sv.base + '/api/publik/berita-login');
    body = await r.json().catch(() => ({ berita: [] }));
    if (body.berita && body.berita.length >= 3) break;
    await tidur(700);
  }
  const judulSemua = (body.berita || []).map(b => b.judul).join(' | ');
  cek('cache terisi dari RSS tiruan (penjadwal latar jalan)',
    hitRss >= 1 && body.berita.length === 3,
    'hit=' + hitRss + ' ' + judulSemua);
  cek('negatif/kedaluwarsa/duplikat tidak tampil, urut terbaru',
    !judulSemua.includes('kabur') && !judulSemua.includes('Bapas lama')
    && (judulSemua.match(/Bapas Klaten/g) || []).length === 1
    && body.berita[0].judul.includes('Bapas Klaten')
    && body.berita[1].judul.includes('Panen')
    && body.berita[2].judul.includes('rehabilitasi'),
    judulSemua);
  cek('endpoint hanya judul/media/tanggal/tautan, tanpa data Monalisa',
    body.berita.every(b => Object.keys(b).sort().join(',')
      === 'judul,media,tanggal,tautan')
    && body.berita[0].media === 'Metropagi News'
    && body.berita[1].media === 'DetikNews'
    && body.berita[2].media === 'Kompas'
    && !JSON.stringify(body).match(/klien_id|no_registrasi|password|nik/i),
    JSON.stringify(body).slice(0, 300));
} finally { await sv.berhenti(); stubRss.close(); }

console.log(`\nHasil v3.20: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
