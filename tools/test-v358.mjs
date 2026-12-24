// Uji v3.58 — pola interaktif 21st.dev landing ELBAR,
// responsive wajib (Fayhsa 24 Des 2026 15:55-15:56 WIB).
// Sandbox, tanpa Playwright.
// Jalankan: node tools/test-v358.mjs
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
cek('APP_VERSION v3.58 satu sumber',
  app.includes("const APP_VERSION = 'v3.58';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.58 sesudah v3.57 + aturan hidup',
  arsip.indexOf('## Definisi v3.58') > arsip.indexOf('## Definisi v3.57')
  && agents.includes('Pola interaktif 21st.dev landing ELBAR, responsive'));
console.log('== Enam pola 21st.dev vanilla ==');
cek('1 hero gradasi kursor + partikel, sinar logo + peta tetap',
  landing.includes('class="hero-cahaya"')
  && landing.includes('id="partikelHero"')
  && landing.includes("heroEl.style.setProperty('--mx'")
  && landing.includes('melayang-partikel')
  && landing.includes('repeating-conic-gradient(from -90deg at 78% 38%')
  && landing.includes("fetch('geojson/jakarta-barat-kecamatan-landing.geojson')")
  && landing.includes('.peta-bebas{background:none;border:none'));
cek('2 kartu spotlight layanan + berita mengikuti kursor',
  landing.includes("'kartu-layanan kartu-spotlight'")
  && landing.includes("'kartu-berita kartu-spotlight'")
  && landing.includes('.kartu-layanan.kartu-spotlight{background:')
  && landing.includes('.kartu-berita.kartu-spotlight{background:')
  && landing.includes("ev.target.closest('.kartu-spotlight')")
  && landing.includes("kartu.style.setProperty('--sx'"));
cek('3 bento enam layanan petak tidak seragam',
  landing.includes('.grid-layanan{grid-template-columns:repeat(6,minmax(0,1fr))}')
  && landing.includes('.kartu-layanan:nth-child(1){grid-column:span 4}')
  && landing.includes('.kartu-layanan:nth-child(2){grid-column:span 2}')
  && landing.includes('.kartu-layanan:nth-child(6){grid-column:span 6}'));
cek('4 angka menghitung naik saat terlihat',
  landing.includes('pengamatAngka')
  && landing.includes('threshold: 0.4')
  && landing.includes('1 - Math.pow(1 - p, 3)')
  && landing.includes("angkaBerjalan(angka, kunj[pasang[0]])")
  && landing.includes('angkaBerjalan(angka, pasang[0])'));
cek('5 marquee PASTI BISA + delapan kecamatan',
  landing.includes('class="marquee-elbar"')
  && landing.includes('jalan-marquee')
  && landing.includes('<span>PASTI BISA</span>')
  && ['Palmerah', 'Kebon Jeruk', 'Tambora', 'Kembangan',
    'Grogol Petamburan', 'Cengkareng', 'Taman Sari', 'Kalideres']
    .every(k => landing.includes(`<span>${k}</span>`))
  && landing.includes('marquee-grup" aria-hidden="true"'));
cek('6 footer wordmark ELBAR besar gradasi',
  landing.includes('<div class="footer-wordmark" aria-hidden="true">ELBAR</div>')
  && landing.includes('.footer-wordmark{font-size:clamp(4.2rem,15vw,10.5rem)')
  && landing.includes('-webkit-background-clip:text'));
console.log('== Responsive wajib + reduced-motion ==');
cek('overflow guard + tipografi cair + sasaran ketuk',
  landing.includes('html,body{overflow-x:clip;max-width:100%}')
  && landing.includes('img,svg{max-width:100%}')
  && landing.includes('.hero h1{font-size:clamp(1.75rem,9vw,2.4rem)}')
  && landing.includes('min-height:44px'));
cek('bento/menu runtuh tablet + HP',
  landing.includes('@media(max-width:900px){\n  .grid-layanan{grid-template-columns:repeat(2,minmax(0,1fr))}')
  && landing.includes('@media(max-width:560px){\n  .grid-layanan{grid-template-columns:minmax(0,1fr)}')
  && landing.includes('.tombol-menu{display:block}')
  && landing.includes('@media(max-width:640px){')
  && landing.includes('@media(max-width:380px){')
  && landing.includes('@media(min-width:641px) and (max-width:1024px){'));
cek('sentuh: partikel/spotlight mati, hanya penunjuk halus',
  landing.includes('@media(hover:none),(pointer:coarse){')
  && landing.includes('.partikel-hero{display:none}')
  && landing.includes("'(hover: hover) and (pointer: fine)'")
  && landing.includes('if (!kurangiGerak && penunjukHalus)'));
cek('reduced-motion: marquee/partikel/angka berhenti',
  landing.includes('@media(prefers-reduced-motion:reduce)')
  && landing.includes('.marquee-jalur{animation:none;width:auto;flex-wrap:wrap}')
  && landing.includes('.marquee-grup[aria-hidden="true"]{display:none}')
  && landing.includes('if (kurangiGerak || tujuan <= 0)'));
cek('sisanya utuh: Login Petugas, bersih, tanpa React/Tailwind/CDN',
  (landing.match(/href="https:\/\/monalisa\.elbar\.my\.id\/"/g) || []).length === 1
  && landing.includes(`<a class="menu-login" href="${URL_LOGIN}">Login Petugas</a>`)
  && !/monalisa/i.test(landing.replaceAll(URL_LOGIN, ''))
  && !/siap\s*kerja/i.test(landing)
  && landing.includes('Pantau Litmas untuk Keluarga')
  && landing.includes('Segera Hadir')
  && !/(react|tailwind)(\.min)?\.js|cdn\.tailwindcss/i.test(landing)
  && !/<script[^>]+src=/i.test(landing)
  && !/https?:\/\/(cdn|unpkg|fonts\.googleapis)/i.test(landing));

// ---------- sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v358-'));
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
  const port = 38958 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v358-rahasia-sandbox' };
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
  cek('sandbox root elbar = landing pola interaktif',
    root.status === 200 && root.isi.includes('marquee-elbar')
    && root.isi.includes('footer-wordmark')
    && root.isi.includes('kartu-spotlight')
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
