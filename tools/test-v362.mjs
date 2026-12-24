// Uji v3.62 — landing ELBAR terang, light and clear
// (Fayhsa 24 Des 2026 18:08 WIB: "Webnya bikin yang
// terang gitu light and clear"). Bawaan terang untuk
// semua pengunjung, saklar Tema tetap ada.
// Sandbox, tanpa Playwright.
// Jalankan: node tools/test-v362.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { request } from 'node:http';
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
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const landing = readFileSync('public/landing.html', 'utf8');
console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.62 satu sumber',
  app.includes("const APP_VERSION = 'v3.62';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.62 sesudah v3.61 + aturan hidup',
  arsip.indexOf('## Definisi v3.62') > arsip.indexOf('## Definisi v3.61')
  && agents.includes('Landing terang, light and clear (v3.62'));

console.log('== Bawaan terang untuk semua pengunjung ==');
cek('markup data-tema terang + theme-color putih',
  landing.includes('<html lang="id" data-tema="terang">')
  && landing.includes('<meta name="theme-color" content="#ffffff">'));
cek('script awal hanya kunci tema baru, anti-kedip gelap',
  landing.includes("localStorage.getItem('elbar-landing-tema-v362')==='gelap'")
  && landing.indexOf('elbar-landing-tema-v362')
    < landing.indexOf('<style>'));
cek('tidak mengikuti tema gelap perangkat lagi',
  !landing.includes("prefers-color-scheme: dark")
  && !landing.includes("getItem('elbar-landing-tema')")
  && !landing.includes("setItem('elbar-landing-tema',"));
cek('saklar Tema tetap ada, pilihan gelap sendiri tersimpan kunci baru',
  landing.includes('id="tombolTema"')
  && landing.includes("localStorage.setItem('elbar-landing-tema-v362',")
  && landing.includes("document.documentElement.dataset.tema = 'terang';")
  && landing.includes('warnaiPetaPublik();'));

// Kontras WCAG warna terang v3.62.
function luminansi(hex) {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(x => x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function kontras(a, b) {
  const la = luminansi(a), lb = luminansi(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
console.log('== Latar terang + teks gelap kontras aman ==');
cek('variabel terang: latar #f5f8fc, permukaan putih, teks navy',
  landing.includes('html[data-tema="terang"]{')
  && landing.includes('--bg:#f5f8fc;--surface:#ffffff')
  && landing.includes('--ink:#12263f;--muted:#46586e'));
cek('kontras teks utama/muted/sorot/merah aman (>= 4,5:1)',
  kontras('#12263f', '#f5f8fc') >= 10
  && kontras('#46586e', '#ffffff') >= 4.5
  && kontras('#8a5f0d', '#eef5fc') >= 4.5
  && kontras('#8f1620', '#ffffff') >= 4.5
  && kontras('#1d3d5f', '#ffffff') >= 4.5,
  [kontras('#12263f', '#f5f8fc'), kontras('#46586e', '#ffffff')]
    .map(x => x.toFixed(2)).join('/'));
cek('tombol emas tetap navy di atas emas (v3.59 utuh)',
  kontras('#001a36', '#e8b860') >= 7
  && landing.includes('a.tombol-emas,html[data-tema="gelap"] a.tombol-emas,')
  && landing.includes('html[data-tema="terang"] .menu-daftar a.menu-login,'));

console.log('== Permukaan besar diterangkan ==');
const blok = landing.slice(landing.indexOf('v3.62 landing terang'));
cek('blok v3.62 sesudah blok jenjang v3.60, sebelum reduced-motion',
  landing.indexOf('v3.62 landing terang')
    > landing.indexOf('v3.60 Pejabat model Unit Kerja')
  && blok.indexOf('@media(prefers-reduced-motion:reduce)')
    > blok.indexOf('footer terang'));
cek('pita atas + menu putih bertulisan navy',
  blok.includes('html[data-tema="terang"] .pita-atas{background:#ffffff')
  && blok.includes('html[data-tema="terang"] nav.menu-publik{background:')
  && blok.includes('linear-gradient(120deg,#ffffff,#f2f7fc)')
  && blok.includes('html[data-tema="terang"] .menu-daftar a{color:#1d3d5f}'));
cek('hero terang sinar logo + chip putih + tombol garis navy',
  blok.includes('linear-gradient(140deg,#ffffff 0%,#eef5fc 55%,#e0ecf8 100%)')
  && blok.includes('html[data-tema="terang"] .hero h1{color:var(--elbar-navy-deep)}')
  && blok.includes('html[data-tema="terang"] .hero-chip span{background:#ffffff')
  && blok.includes('html[data-tema="terang"] a.tombol-garis{'));
cek('marquee emas muda + pengumuman/pantau putih',
  blok.includes('linear-gradient(90deg,#fff7e6,#fdf0d3 55%,#fdecec)')
  && blok.includes('html[data-tema="terang"] .pengumuman-elbar{color:var(--ink)')
  && blok.includes('html[data-tema="terang"] .pantau{color:var(--ink)'));
cek('carousel terang foto memudar + statistik putih angka navy',
  blok.includes('html[data-tema="terang"] .carousel{background:#eef4fa')
  && blok.includes('rgba(255,255,255,.95)')
  && blok.includes('html[data-tema="terang"] .kartu-stat .angka{'));
cek('Kepala Bapas putih berbingkai emas + footer terang',
  blok.includes('html[data-tema="terang"] .jenjang-1 .kartu-pejabat{')
  && blok.includes('linear-gradient(150deg,#ffffff,#eef5fc 68%,#fdf3e0)')
  && blok.includes('html[data-tema="terang"] footer{color:var(--muted)')
  && blok.includes('linear-gradient(180deg,#ffffff,#eef4fa)'));
cek('HP kartu layanan pertama terang + responsive utuh',
  blok.includes('@media(max-width:640px)')
  && blok.includes('html[data-tema="terang"] .kartu-layanan:first-child{')
  && landing.includes('@media(max-width:900px)')
  && landing.includes('overflow-x:clip'));

console.log('== Peta gradasi per tema ==');
cek('palet pastel terang + navy-emas gelap + warnai ulang saklar',
  landing.includes('PALET_PETA_TERANG_V362')
  && landing.includes("['#bcd6f2', '#7fb0dd']")
  && landing.includes('PALET_PETA_GELAP_V362')
  && landing.includes("['#00264d', '#1c5d9e']")
  && landing.includes('function warnaiPetaPublik()')
  && landing.includes('stopPetaPublik.push({ stop: stop, i: i, j: j })'));
cek('label kecamatan navy berhalo putih di terang, pin navy',
  blok.includes('html[data-tema="terang"] .peta-svg text{fill:var(--elbar-navy-deep)')
  && blok.includes('paint-order:stroke')
  && blok.includes('html[data-tema="terang"] .peta-svg .pin{fill:var(--elbar-navy)')
  && kontras('#12263f', '#bcd6f2') >= 4.5);

console.log('== Sisanya utuh ==');
cek('bersih Monalisa/Siap Kerja/NIP + Login Petugas satu + login diarahkan',
  !/monalisa/i.test(landing.replaceAll('https://monalisa.elbar.my.id/', ''))
  && !/siap\s*kerja/i.test(landing)
  && !/\bnip\b/i.test(landing) && !/pangkat/i.test(landing)
  && (landing.match(/href="https:\/\/monalisa\.elbar\.my\.id\/"/g) || []).length === 1
  && srv.includes("res.redirect(302, 'https://monalisa.elbar.my.id/')"));
cek('struktur v3.61 + pola interaktif + tanpa CDN/React/Tailwind',
  landing.includes('id="pengumuman"') && landing.includes('id="mitra"')
  && landing.includes('jenjang-pejabat')
  && landing.includes('marquee-elbar')
  && landing.includes('footer-wordmark')
  && !/<script[^>]+src="https?:/i.test(landing)
  && !/<link[^>]+href="https?:/i.test(landing));

// ---------- sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v362-'));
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
  const port = 39262 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v362-rahasia-sandbox-saja' };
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
  return { base, port, async berhenti() {
    anak.kill('SIGTERM');
    const b = Date.now() + 10000;
    while (anak.exitCode === null && Date.now() < b) await tidur(200);
    if (anak.exitCode === null) anak.kill('SIGKILL');
  } };
}
function ambilHost(port, jalur, host) {
  return new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path: jalur,
      headers: { Host: host } }, (res) => {
      let isi = '';
      res.on('data', d => { isi += d; });
      res.on('end', () => resolve({ status: res.statusCode,
        badan: isi, location: res.headers.location || '' }));
    });
    req.on('error', reject);
    req.end();
  });
}

const dir = buatSandbox();
console.log('== Sandbox: root publik terang, login diarahkan, API jalan ==');
const sv = await jalankanServer(dir);
try {
  const root = await ambilHost(sv.port, '/', 'elbar.my.id');
  cek('root elbar.my.id landing bawaan terang light and clear',
    root.status === 200
    && root.badan.includes('<html lang="id" data-tema="terang">')
    && root.badan.includes('v3.62 landing terang')
    && root.badan.includes('elbar-landing-tema-v362')
    && !root.badan.includes('prefers-color-scheme: dark'));
  const loginPublik = await ambilHost(sv.port, '/login', 'elbar.my.id');
  cek('/login Host publik tetap 302 ke alamat petugas',
    loginPublik.status === 302
    && loginPublik.location === 'https://monalisa.elbar.my.id/');
  const loginApp = await ambilHost(sv.port, '/login', 'monalisa.elbar.my.id');
  cek('/login Host aplikasi tetap halaman login',
    loginApp.status === 200 && /Username \/ NIP/.test(loginApp.badan));
  const pub = await (await fetch(sv.base + '/api/publik/landing')).json();
  cek('API publik tetap jalan (objek + pejabat + berita)',
    pub.objek && pub.objek.keberhasilan.bekerja === 583
    && Array.isArray(pub.pejabat) && pub.pejabat.length === 13
    && Array.isArray(pub.berita) && pub.berita.length >= 11);
} finally {
  await sv.berhenti();
}

console.log(`\nHasil v3.62: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
