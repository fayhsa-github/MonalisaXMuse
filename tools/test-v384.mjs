// Uji v3.84 — SEO landing ELBAR (Fayhsa 27 Des 2026
// 08:41 WIB): canonical/robots/OG/Twitter/favicon/JSON-LD/
// noscript di landing, /robots.txt + /sitemap.xml host
// publik vs host petugas. Sandbox, tanpa Playwright.
// Jalankan: node tools/test-v384.mjs
import { readFileSync, mkdtempSync, cpSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { request } from 'node:http';
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const landing = readFileSync('public/landing.html', 'utf8');
const server = readFileSync('server.js', 'utf8');
const app = readFileSync('public/app.js', 'utf8');
console.log('== Sintaks + versi + meta ==');
for (const p of ['server.js', 'public/app.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' });
    cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.84 satu sumber',
  app.includes("const APP_VERSION = 'v3.84';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('canonical + robots index + favicon',
  landing.includes('<link rel="canonical" href="https://elbar.my.id/">')
  && landing.includes('<meta name="robots" content="index, follow">')
  && landing.includes('<link rel="icon" href="favicon.svg"'));
cek('Open Graph + Twitter lengkap berlogo ELBAR',
  ['og:type', 'og:title', 'og:description', 'og:url', 'og:image',
   'og:locale', 'twitter:card', 'twitter:title', 'twitter:image']
    .every(k => landing.includes(k))
  && landing.includes('https://elbar.my.id/logo-elbar.webp'));
const ld = landing.match(/application\/ld\+json">\s*(\{[\s\S]*?\})\s*<\/script>/);
let ldOk = false;
try { const j = JSON.parse(ld[1]);
  ldOk = j['@type'] === 'GovernmentOrganization'
    && j.url === 'https://elbar.my.id/'
    && j.address.postalCode === '11480'
    && j.areaServed.length === 8 && j.sameAs.length === 3;
} catch {}
cek('JSON-LD GovernmentOrganization sah', ldOk);
cek('noscript ringkasan + kontak resmi',
  landing.includes('<noscript>') && landing.includes('0851-8334-3040')
  && landing.includes('Jalan Palmerah Barat V No.12'));
cek('tanpa nama aplikasi internal di meta SEO',
  !/og:[^>]*[Mm]onalisa/.test(landing));
cek('allowlist host publik memuat robots + sitemap',
  server.includes("'/robots.txt', '/sitemap.xml'"));

console.log('== Server sandbox ==');
const tmp = mkdtempSync(path.join(tmpdir(), 'monalisa-v384-'));
for (const d of ['public', 'lib', 'db']) cpSync(d, path.join(tmp, d), { recursive: true });
for (const f of ['server.js', 'package.json', 'hari-libur-skb-2026-2027.json'])
  cpSync(f, path.join(tmp, f));
symlinkSync(path.resolve('node_modules'), path.join(tmp, 'node_modules'));
const port = 3984;
const anak = spawn('node', ['server.js'], { cwd: tmp,
  env: { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v384-rahasia-panjang-sekali' },
  stdio: ['ignore', 'pipe', 'pipe'] });
let logServer = '';
anak.stdout.on('data', d => { logServer += d; });
anak.stderr.on('data', d => { logServer += d; });
function ambil(jalur, host) {
  return new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path: jalur,
      headers: { host } }, res => {
      let teks = '';
      res.on('data', c => { teks += c; });
      res.on('end', () => resolve({ status: res.statusCode, teks,
        tipe: res.headers['content-type'] || '' }));
    });
    req.on('error', reject); req.end();
  });
}
try {
  for (let i = 0; i < 60; i++) {
    try { await ambil('/robots.txt', 'elbar.my.id'); break; }
    catch { await tidur(250); }
  }
  const rb = await ambil('/robots.txt', 'elbar.my.id');
  cek('robots host publik Allow + Sitemap, API dilarang',
    rb.status === 200 && rb.teks.includes('Allow: /')
    && rb.teks.includes('Disallow: /api/')
    && rb.teks.includes('Sitemap: https://elbar.my.id/sitemap.xml'), rb.teks);
  const sm = await ambil('/sitemap.xml', 'elbar.my.id');
  cek('sitemap host publik satu URL resmi',
    sm.status === 200 && sm.tipe.includes('xml')
    && sm.teks.includes('<loc>https://elbar.my.id/</loc>'), sm.teks);
  const rbPetugas = await ambil('/robots.txt', 'monalisa.elbar.my.id');
  cek('robots host petugas Disallow semua',
    rbPetugas.teks.includes('Disallow: /\n')
    && !rbPetugas.teks.includes('Allow'), rbPetugas.teks);
  const smPetugas = await ambil('/sitemap.xml', 'monalisa.elbar.my.id');
  cek('sitemap host petugas 404', smPetugas.status === 404);
  const root = await ambil('/', 'elbar.my.id');
  cek('root publik landing ber-canonical + JSON-LD',
    root.status === 200 && root.teks.includes('rel="canonical"')
    && root.teks.includes('GovernmentOrganization'));
  const loginPublik = await ambil('/login', 'elbar.my.id');
  cek('login host publik tetap redirect petugas (v3.56 utuh)',
    loginPublik.status === 302);
} finally { anak.kill('SIGTERM'); }
console.log(`\n${lulus} lulus, ${gagal} gagal`);
if (gagal) { console.log(logServer.slice(-800)); process.exit(1); }
