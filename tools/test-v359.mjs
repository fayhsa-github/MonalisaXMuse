// Uji v3.59 — kontras tombol kuning/emas landing
// (Fayhsa 24 Des 2026 16:28 WIB: "tombol kuning
// tulisannya ga keliatan"). Akar masalah: aturan
// tautan tema gelap berwarna emas menimpa tulisan
// tombol emas (emas di atas emas). Sandbox,
// tanpa Playwright.
// Jalankan: node tools/test-v359.mjs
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
cek('APP_VERSION v3.59 satu sumber',
  app.includes("const APP_VERSION = 'v3.59';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.59 sesudah v3.58 + aturan hidup',
  arsip.indexOf('## Definisi v3.59') > arsip.indexOf('## Definisi v3.58')
  && agents.includes('Kontras tombol kuning/emas landing (v3.59'));

// Kontras WCAG dari hex palet logo asli.
function luminansi(hex) {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(x => x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function kontras(a, b) {
  const la = luminansi(a), lb = luminansi(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
const NAVY_DEEP = '#001a36', EMAS = '#e8b860', EMAS_CERAH = '#f6cf7d';
console.log('== Akar masalah + kontras aman ==');
cek('akar masalah tercatat: tautan gelap emas menimpa tombol emas',
  landing.includes('html[data-tema="gelap"] a{color:var(--emas-cerah)}')
  && kontras(EMAS, EMAS_CERAH) < 1.5);
cek('tulisan navy di atas emas kontras aman (>= 7:1)',
  kontras(NAVY_DEEP, EMAS) >= 7 && kontras(NAVY_DEEP, EMAS_CERAH) >= 7,
  kontras(NAVY_DEEP, EMAS).toFixed(2));
cek('blok v3.59 sesudah aturan tautan gelap (menang urutan)',
  landing.indexOf('v3.59 kontras tombol kuning/emas')
    > landing.indexOf('html[data-tema="gelap"] a{color:var(--emas-cerah)}'));
console.log('== Sapuan tombol emas: tulisan navy terang+gelap ==');
cek('tombol-emas (Lihat Layanan + Buka di Peta) navy di gelap',
  landing.includes('a.tombol-emas,html[data-tema="gelap"] a.tombol-emas,')
  && landing.includes("el('a', 'tombol tombol-emas', 'Buka di Peta')")
  && landing.includes('<a class="tombol tombol-emas" href="#layanan">Lihat Layanan</a>'));
cek('menu Login Petugas + lewati ke isi navy di gelap',
  landing.includes('html[data-tema="gelap"] .menu-daftar a.menu-login,')
  && landing.includes('a.lewati,html[data-tema="gelap"] a.lewati{')
  && landing.includes('color:var(--elbar-navy-deep)}'));
cek('lencana pantau Segera Hadir navy, label kategori navy',
  landing.includes('.pantau .lencana{color:var(--elbar-navy-deep)}')
  && landing.includes('.tag{color:var(--elbar-navy-deep)}'));
cek('hover tombol emas cerah tetap navy',
  landing.includes('a.tombol-emas:hover,html[data-tema="gelap"] a.tombol-emas:hover,')
  && landing.includes('background:linear-gradient(135deg,#ffe1a1,var(--elbar-emas-cerah));'));
cek('fokus tombol emas cincin navy terlihat di atas emas',
  landing.includes('a.tombol-emas:focus-visible,')
  && landing.includes('outline:3px solid var(--elbar-navy-deep);')
  && landing.includes('box-shadow:0 0 0 6px var(--elbar-emas-cerah)'));
console.log('== Tombol navy/garis: tulisan putih kedua tema ==');
cek('Hubungi Kami garis + merek + menu gelap putih/terang',
  landing.includes('a.tombol-garis,html[data-tema="gelap"] a.tombol-garis{color:#fff}')
  && landing.includes('html[data-tema="gelap"] a.menu-merek{color:#fff}')
  && landing.includes('html[data-tema="gelap"] .menu-daftar a{color:#eaf0fa}'));
cek('media sosial + carousel + saringan aktif putih',
  landing.includes('.sosmed a,html[data-tema="gelap"] .sosmed a{color:#fff}')
  && landing.includes('.slide a,html[data-tema="gelap"] .slide a{color:#fff}')
  && landing.includes('.saringan button.aktif{color:#fff}'));
cek('footer + kontak gelap warna rancangan, titik carousel emas logo',
  landing.includes('html[data-tema="gelap"] .footer-tautan a{color:#c8d8ec}')
  && landing.includes('html[data-tema="gelap"] .kontak-baris a{color:var(--muted)}')
  && landing.includes('.titik-carousel button.aktif{background:var(--elbar-emas)}')
  && landing.includes('.ke-atas:hover{background:var(--elbar-emas);'));
cek('tidak ada tombol emas berteks terang di blok v3.59',
  !/a\.tombol-emas[^{]*\{[^}]*color:(#fff|var\(--elbar-emas)/.test(landing)
  && !/menu-login[^{]*\{[^}]*color:#fff/.test(landing));
console.log('== Tampilan HP diperkuat (laporan Fayhsa 16:29) ==');
cek('hero HP logo gradasi besar tengah + chip emas menyala',
  landing.includes('v3.59 tampilan HP diperkuat')
  && landing.includes('.logo-elbar-gradasi-hero{width:128px;height:128px;')
  && landing.includes('.hero-chip span{background:rgba(232,184,96,.20);')
  && landing.includes('.hero h1{text-align:center;'));
cek('bento HP satu kolom beraksen gradasi statis, pertama navy',
  landing.includes('box-shadow:inset 6px 0 0 var(--elbar-emas),var(--bayang);')
  && landing.includes('.kartu-layanan:nth-child(even){')
  && landing.includes('.kartu-layanan:first-child{')
  && landing.includes('.kartu-layanan:first-child p{color:#d7e6f9}'));
cek('marquee + wordmark + statistik HP menonjol',
  landing.includes('.marquee-grup span{font-size:.95rem;padding:13px 18px}')
  && landing.includes('.footer-wordmark{font-size:clamp(4.4rem,22vw,7rem);')
  && landing.includes('.kartu-stat .angka{font-size:2.9rem}'));
cek('pejabat pertama navy di HP + menu login HP navy rata tengah',
  landing.includes('.kartu-pejabat:first-child{\n    background:linear-gradient(150deg,var(--elbar-navy-deep),')
  && landing.includes('.menu-daftar a.menu-login{text-align:center;'));
cek('sisanya utuh: pola v3.58, Login Petugas, bersih, tanpa CDN',
  landing.includes('class="marquee-elbar"')
  && landing.includes('footer-wordmark')
  && landing.includes('html,body{overflow-x:clip;max-width:100%}')
  && (landing.match(/href="https:\/\/monalisa\.elbar\.my\.id\/"/g) || []).length === 1
  && landing.includes(`<a class="menu-login" href="${URL_LOGIN}">Login Petugas</a>`)
  && !/monalisa/i.test(landing.replaceAll(URL_LOGIN, ''))
  && !/siap\s*kerja/i.test(landing)
  && landing.includes('Pantau Litmas untuk Keluarga')
  && !/(react|tailwind)(\.min)?\.js|cdn\.tailwindcss/i.test(landing)
  && !/<script[^>]+src=/i.test(landing));

// ---------- sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v359-'));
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
  const port = 38959 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v359-rahasia-sandbox' };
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
  cek('sandbox root elbar landing tombol emas navy gelap',
    root.status === 200
    && root.isi.includes('html[data-tema="gelap"] a.tombol-emas')
    && root.isi.includes('Login Petugas'));
  const loginPublik = await ambil(port, '/login', 'elbar.my.id');
  cek('sandbox /login Host publik tetap diarahkan (v3.56)',
    loginPublik.status === 302 && loginPublik.lokasi === URL_LOGIN,
    loginPublik.status + ' ' + loginPublik.lokasi);
  const api = await ambil(port, '/api/publik/landing', 'elbar.my.id');
  cek('sandbox API publik landing tetap jalan',
    api.status === 200 && api.isi.includes('pejabat'));
} finally {
  anak.kill();
}
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
