// Uji v3.57 — refaktor UI/UX landing publik palet
// logo Elang Barat (Fayhsa 24 Des 2026 15:50 WIB).
// Sandbox, tanpa Playwright.
// Jalankan: node tools/test-v357.mjs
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
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const landing = readFileSync('public/landing.html', 'utf8');
const URL_LOGIN = 'https://monalisa.elbar.my.id/';
console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.57 satu sumber',
  app.includes("const APP_VERSION = 'v3.57';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.57 sesudah v3.56 + aturan hidup',
  arsip.indexOf('## Definisi v3.57') > arsip.indexOf('## Definisi v3.56')
  && agents.includes('Refaktor UI/UX landing publik palet logo Elang'));
console.log('== Palet logo Elang Barat ==');
cek('palet sampel logo: navy cincin, emas BISA, merah perisai',
  landing.includes('--elbar-navy:#00264d')
  && landing.includes('--elbar-emas:#e8b860')
  && landing.includes('--elbar-merah-tua:#701010')
  && landing.includes('--navy:var(--elbar-navy)')
  && landing.includes('--emas-cerah:var(--elbar-emas)'));
cek('peta gradasi palet logo, tanpa kotak, melebar',
  landing.includes("'#002050', '#2e74b8'")
  && landing.includes("'#1c5d9e', '#e8b860'")
  && !landing.includes('peta-kartu')
  && landing.includes('.peta-bebas{background:none;border:none')
  && landing.includes("fetch('geojson/jakarta-barat-kecamatan-landing.geojson')")
  && !landing.includes('Angka pada pin'));
console.log('== Header / konten / footer profesional ==');
cek('pita atas + menu tempel + penanda aktif + Login Petugas di ujung',
  landing.includes('class="pita-atas"')
  && landing.includes('BerAkhlak, Inovatif, Semangat, Andal')
  && landing.includes('nav.menu-publik.menggulir')
  && landing.includes('.menu-daftar a.aktif::after{transform:scaleX(1)}')
  && (landing.match(/href="https:\/\/monalisa\.elbar\.my\.id\/"/g) || []).length === 1
  && landing.includes(`<a class="menu-login" href="${URL_LOGIN}">Login Petugas</a>`));
cek('hero motif sinar logo + chip + logo asli utuh',
  landing.includes('repeating-conic-gradient(from -90deg at 78% 38%')
  && landing.includes('class="hero-chip"')
  && landing.includes('8 kecamatan wilayah kerja')
  && (landing.match(/src="logo-elbar\.webp"/g) || []).length === 3
  && landing.includes('.logo-elbar-gradasi::before'));
cek('konten: kicker, layanan bernomor, pejabat kepala menonjol, pantau jujur',
  (landing.match(/class="kicker"/g) || []).length === 6
  && landing.includes('counter(layanan,decimal-leading-zero)')
  && landing.includes('.kartu-pejabat:first-child{grid-column:span 2')
  && landing.includes('Pantau Litmas untuk Keluarga')
  && landing.includes('Segera Hadir'));
cek('footer tiga kolom + hak cipta + kembali ke atas + lewati ke isi',
  landing.includes('class="footer-grid"')
  && landing.includes('class="footer-tautan"')
  && landing.includes('id="tahunKaki"')
  && landing.includes('id="tombolKeAtas"')
  && landing.includes('class="lewati" href="#profil"')
  && landing.includes(':focus-visible{outline:3px solid var(--elbar-emas)'));
cek('bersih Monalisa/Siap Kerja, reduced-motion, tanpa CDN',
  !/monalisa/i.test(landing.replaceAll(URL_LOGIN, ''))
  && !/siap\s*kerja/i.test(landing)
  && landing.includes('@media(prefers-reduced-motion:reduce)')
  && !/https?:\/\/(cdn|unpkg|fonts\.googleapis)/i.test(landing));

// ---------- sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v357-'));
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
  const port = 38957 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v357-rahasia-sandbox' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_AI_EXE; delete env.MONALISA_AI_MODEL;
  delete env.MONALISA_AI_URL;
  const anak = spawn('node', ['server.js'],
    { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const batas = Date.now() + 240000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null)
      throw new Error('server uji mati:\n' + keluaran.slice(-2000));
    try {
      const r = await ambil(port, '/login', 'localhost');
      if (r.status === 200) break;
    } catch (e) {}
    await tidur(500);
  }
  await tidur(300);
  return { anak, port };
}
function ambil(port, jalur, host) {
  return new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path: jalur,
      headers: { Host: host } }, (res) => {
      let isi = '';
      res.on('data', d => { isi += d; });
      res.on('end', () => resolve({ status: res.statusCode,
        lokasi: res.headers.location || '', isi }));
    });
    req.on('error', reject);
    req.end();
  });
}
const dir = buatSandbox();
const { anak, port } = await jalankanServer(dir);
try {
  const root = await ambil(port, '/', 'elbar.my.id');
  cek('sandbox root elbar = landing refaktor palet logo',
    root.status === 200 && root.isi.includes('--elbar-emas:#e8b860')
    && root.isi.includes('class="footer-grid"')
    && root.isi.includes('Login Petugas'));
  const loginPublik = await ambil(port, '/login', 'elbar.my.id');
  cek('sandbox /login Host publik tetap diarahkan (v3.56)',
    loginPublik.status === 302 && loginPublik.lokasi === URL_LOGIN,
    loginPublik.status + ' ' + loginPublik.lokasi);
  const loginApp = await ambil(port, '/login', 'monalisa.elbar.my.id');
  cek('sandbox /login Host aplikasi tetap halaman login',
    loginApp.status === 200 && !loginApp.isi.includes('footer-grid'));
  const api = await ambil(port, '/api/publik/landing', 'elbar.my.id');
  cek('sandbox API publik landing tetap jalan',
    api.status === 200 && api.isi.includes('pejabat'));
} finally {
  anak.kill();
}
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
