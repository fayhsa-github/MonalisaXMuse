// Uji v3.81 — landing ELBAR NET + coretan + Lottie
// (Fayhsa 25 Des 2026 20:37 WIB dari preview):
// hero satu efek NET canvas lokal navy-emas,
// coretan kata penting, Lottie Layanan loop pelan
// player lokal malas, terang + gelap ikut tema.
// Sandbox, tanpa Playwright.
// Jalankan: node tools/test-v381.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync, statSync } from 'node:fs';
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
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' });
    cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.81 satu sumber',
  app.includes("const APP_VERSION = 'v3.81';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.81 sesudah v3.80 + aturan hidup',
  arsip.indexOf('## Definisi v3.81') > arsip.indexOf('## Definisi v3.80')
  && agents.includes('Landing ELBAR NET + coretan + Lottie (v3.81'));

console.log('== Hero satu efek NET ==');
cek('canvas NET menggantikan partikel + cahaya kursor',
  landing.includes('<canvas class="net-hero" id="netHero"')
  && !landing.includes('id="partikelHero"')
  && !landing.includes('class="hero-cahaya"'));
cek('NET navy-emas ikut tema terang-gelap',
  landing.includes("dataset.tema === 'gelap'")
  && landing.includes('rgba(246,207,125,')
  && landing.includes('rgba(13,64,118,'));
cek('NET ringan: titik ikut lebar, DPR maks 1.5, pause luar layar',
  landing.includes('Math.min(42, Math.max(16,')
  && landing.includes('Math.min(window.devicePixelRatio || 1, 1.5)')
  && landing.includes('visibilitychange')
  && landing.includes('cancelAnimationFrame(raf)'));

console.log('== Coretan kata penting ==');
cek('kata kembali + terbuka dicoret, tergambar sekali',
  landing.includes('<span class="corat">kembali</span>')
  && landing.includes('<span class="sorot corat">terbuka</span>')
  && landing.includes("querySelectorAll('.hero h1 .corat')")
  && landing.includes('stroke-dashoffset .9s ease'));
cek('warna coretan terang emas tua, gelap emas cerah',
  landing.includes('.hero h1 .corat path{fill:none;stroke:#a97a24')
  && landing.includes('html[data-tema="gelap"] .hero h1 .corat path{stroke:#f6cf7d}'));

console.log('== Lottie Layanan ==');
cek('wadah Lottie di kepala Layanan, grid tetap',
  landing.includes('class="layanan-kepala"')
  && landing.includes('id="lottieLayanan"')
  && landing.includes('id="gridLayanan"'));
cek('player lokal ada, dimuat malas, loop pelan, pause luar layar',
  existsSync('public/vendor/lottie_light.min.js')
  && statSync('public/vendor/lottie_light.min.js').size > 100000
  && landing.includes("skrip.src = 'vendor/lottie_light.min.js'")
  && landing.includes("rootMargin: '320px'")
  && landing.includes('loop: true')
  && landing.includes('setSpeed(0.55)')
  && landing.includes('animasiLottieV381.pause()'));
cek('animasi cincin emas + centang ikut tema, dibuat ulang saklar',
  landing.includes("nm: 'layanan-elbar'")
  && landing.includes('buatLottieV381();'));
cek('allowlist Host publik hanya menambah player Lottie',
  srv.includes("'/vendor/lottie_light.min.js',"));

console.log('== Sisanya utuh ==');
cek('terang bawaan + saklar tema + reduced-motion',
  landing.includes('<html lang="id" data-tema="terang">')
  && landing.includes('id="tombolTema"')
  && landing.includes('kurangiGerak'));
cek('bersih Monalisa/Siap Kerja, Login Petugas satu',
  !/monalisa/i.test(landing.replaceAll('https://monalisa.elbar.my.id/', ''))
  && !/siap\s*kerja/i.test(landing)
  && (landing.match(/href="https:\/\/monalisa\.elbar\.my\.id\/"/g) || []).length === 1);
cek('marquee di bawah hero/peta dihilangkan',
  !landing.includes('class="marquee-elbar"'));
cek('tanpa CDN library efek',
  !/vantajs|roughnotation|lottiefiles|cdn\./i.test(landing));

console.log('== Sandbox Host publik ==');
const tmp = mkdtempSync(path.join(tmpdir(), 'monalisa-v381-'));
for (const item of ['server.js', 'package.json', 'public', 'lib', 'db',
  'hari-libur-skb-2026-2027.json', 'AGENTS.md']) {
  const sumber = path.join(akar, item);
  if (existsSync(sumber)) cpSync(sumber, path.join(tmp, item),
    { recursive: true });
}
mkdirSync(path.join(tmp, 'data'), { recursive: true });
mkdirSync(path.join(tmp, 'uploads'), { recursive: true });
if (existsSync(path.join(akar, 'node_modules')))
  symlinkSync(path.join(akar, 'node_modules'),
    path.join(tmp, 'node_modules'), 'dir');
const port = 18781;
const anak = spawn('node', ['server.js'], { cwd: tmp,
  env: { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v381-sandbox' },
  stdio: ['ignore', 'pipe', 'pipe'] });
let logServer = '';
anak.stdout.on('data', d => { logServer += d; });
anak.stderr.on('data', d => { logServer += d; });
function ambil(jalur, host) {
  return new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path: jalur,
      headers: { host } }, res => {
      let isi = '';
      res.on('data', c => { isi += c; });
      res.on('end', () => resolve({ status: res.statusCode,
        headers: res.headers, isi }));
    });
    req.on('error', reject); req.end();
  });
}
try {
  let siap = false;
  for (let i = 0; i < 60 && !siap; i++) {
    try { const r = await ambil('/', 'elbar.my.id');
      siap = r.status === 200; } catch { await tidur(500); }
  }
  cek('server sandbox siap, root publik landing', siap, logServer.slice(-300));
  const root = await ambil('/', 'elbar.my.id');
  cek('landing publik berisi NET + coretan + Lottie',
    root.isi.includes('id="netHero"')
    && root.isi.includes('class="corat"')
    && root.isi.includes('id="lottieLayanan"'));
  const player = await ambil('/vendor/lottie_light.min.js', 'elbar.my.id');
  cek('player Lottie lewat Host publik 200',
    player.status === 200 && player.isi.length > 100000, player.status);
  const login = await ambil('/login', 'elbar.my.id');
  cek('/login publik tetap diarahkan Login Petugas',
    login.status === 302
    && login.headers.location === 'https://monalisa.elbar.my.id/',
    login.status + ' ' + login.headers.location);
  const api = await ambil('/api/publik/landing', 'elbar.my.id');
  let data = null;
  try { data = JSON.parse(api.isi); } catch { /* gagal di bawah */ }
  cek('API publik CMS tetap jalan tanpa daftar klien',
    api.status === 200 && !!data && !!data.kontak
    && !('klien' in data) && !('caseload' in data),
    api.status);
} finally {
  anak.kill('SIGTERM');
}
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
