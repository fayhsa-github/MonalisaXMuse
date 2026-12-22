// Uji v1.60 — Animasi Logo Brand Loading/Login (keputusan Fayhsa
// 15 Des 2026: persis contoh preview-animasi-logo-brand; koreksi
// membatalkan oval — logo putih M segi enam transparan, masuk
// scale+blur overshoot, glow emas, sapuan cahaya reveal loop
// mengikuti siluet logo, partikel emas melayang, teks MONALISA +
// kepanjangan naik bertahap, bilah progress). Skeleton dashboard
// kini particle portrait gaya v1.55 (v1.62) di atas logo/shine
// existing; logo sidebar dipertahankan persis.
// Jalankan dari root salinan uji: node tools/test-v160.mjs
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import path from 'node:path';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${info}`); }
}
function nodeCheck(p) { try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); return true; } catch { return false; } }
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const idx = readFileSync('public/index.html', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat
const hitung = (s, t) => s.split(t).length - 1;
function pngTertanam(s) {
  const m = s.match(/data:image\/png;base64,([A-Za-z0-9+/=]+)/);
  return m ? Buffer.from(m[1], 'base64') : null;
}
const sha = (b) => createHash('sha256').update(b).digest('hex');
// SHA-256 PNG logo putih tertanam di contoh yang disetujui Fayhsa.
const SHA_LOGO_CONTOH = 'a752e722ac7a69fa5ef0b7db6d0105b5b30d0adfc1be6c526bbdfc737db5c076';

console.log('== Sintaks + versi + definisi ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.88';"));
cek('definisi v1.60 animasi logo brand ada di AGENTS.md, oval batal',
  agents.includes('## Definisi v1.60 — Animasi Logo Brand Loading/Login')
  && agents.includes('logo TIDAK oval'));

console.log('== Aset logo putih persis contoh, oval dihapus ==');
cek('public/logo-mark-putih.svg ada (SVG teks, tanpa biner baru)',
  existsSync('public/logo-mark-putih.svg'));
const putih = readFileSync('public/logo-mark-putih.svg', 'utf8');
const pngPutih = pngTertanam(putih);
cek('PNG logo putih identik persis aset tertanam contoh Fayhsa',
  !!pngPutih && sha(pngPutih) === SHA_LOGO_CONTOH,
  pngPutih ? sha(pngPutih) : 'PNG tidak ditemukan');
cek('viewBox siluet contoh 301x360, tanpa ellipse oval',
  putih.includes('viewBox="0 0 301 360"') && !putih.includes('<ellipse'));
cek('logo-oval.svg dihapus + tidak dirujuk public/app/css/index',
  !existsSync('public/logo-oval.svg')
  && !idx.includes('logo-oval') && !css.includes('logo-oval')
  && !app.includes('logo-oval') && !idx.includes('loading-oval')
  && !css.includes('logo-shine-oval') && !app.includes('logo-shine-oval'));

console.log('== Overlay loading persis contoh ==');
cek('overlay: canvas partikel + logo putih + shine brand',
  /id="loadingOverlay"[\s\S]*?<canvas id="loadingPartikel"[\s\S]*?class="loading-brand-logo"><img src="logo-mark-putih\.svg"[\s\S]*?class="logo-shine logo-shine-brand"/.test(idx));
cek('overlay: teks MONALISA + kepanjangan + bilah progress + Memuat',
  idx.includes('<div class="loading-brand">MONALISA</div>')
  && idx.includes('Monitoring Evaluasi Kinerja Pelayanan Publik<br>{{INSTANSI_NAMA_SINGKAT}}')
  && idx.includes('<div class="loading-bar" aria-hidden="true"><i></i></div>')
  && idx.includes('<div class="loading-text">Memuat aplikasi...</div>'));
cek('overlay lama hilang: tanpa loading-3d/spinner/no-webgl/Three.js',
  !idx.includes('loading-3d') && !idx.includes('loading-spinner')
  && !idx.includes('no-webgl') && !idx.includes('vendor/three.min.js')
  && !app.includes('THREE'));
cek('latar navy radial contoh + logo 170px masuk/napas + glow emas',
  css.includes('background:radial-gradient(ellipse at 50% 38%,#16345f 0%,#0B1F3A 55%,#071426 100%)')
  && /\.loading-brand-logo\{[^}]*width:min\(170px,52vw\)/.test(css)
  && css.includes('animation:loadingLogoMasuk 2.3s cubic-bezier(.2,.8,.25,1) both')
  && css.includes('loadingLogoNapas 4.2s ease-in-out 2.4s infinite')
  && css.includes('filter:drop-shadow(0 0 18px rgba(201,162,39,.45)) drop-shadow(0 10px 24px rgba(0,0,0,.45))'));
cek('masuk scale+blur overshoot persis contoh',
  css.includes('@keyframes loadingLogoMasuk{0%{opacity:0;transform:scale(.72) translateY(26px);filter:blur(10px)}')
  && css.includes('75%{transform:scale(1.05) translateY(0)}')
  && css.includes('@keyframes loadingLogoNapas{0%,100%{transform:scale(1)}50%{transform:scale(1.035)}}'));
cek('teks naik bertahap + bilah progress persis contoh',
  /\.loading-brand\{letter-spacing:\.38em;text-indent:\.38em;font-size:32px;[^}]*animation:loadingNaik 1\.4s ease \.85s both\}/.test(css)
  && /\.loading-sub\{opacity:\.88;line-height:1\.55;font-size:15px;\s*animation:loadingNaik 1\.4s ease 1\.2s both\}/.test(css)
  && /\.loading-bar\{width:190px;height:3px;[^}]*animation:loadingNaik 1\.4s ease 1\.5s both\}/.test(css)
  && css.includes('background:linear-gradient(90deg,#C9A227,#ffe9a8)')
  && css.includes('animation:loadingBarGeser 1.7s ease-in-out infinite')
  && /\.loading-text\{color:#e8c96a;font-size:14px;animation:loadingNaik 1\.4s ease 1\.65s both\}/.test(css));
cek('partikel emas melayang: maks 46, warna contoh, berhenti saat hilang',
  app.includes('function mulaiPartikelLoading()')
  && app.includes('Math.min(46, Math.max(24, Math.round(window.innerWidth / 24)))')
  && app.includes("x.fillStyle = 'rgba(232,201,106,.55)'")
  && app.includes('function berhentiPartikelLoading()')
  && /function hideLoadingOverlay\(paksa\) \{[\s\S]*?berhentiPartikelLoading\(\);/.test(app));
cek('failsafe overlay 5 detik + hideLoadingOverlay tetap',
  app.includes('setTimeout(hideLoadingOverlay, 5000)')
  && app.includes('function hideLoadingOverlay(paksa)')); // v2.06 paksa = sesi berakhir

console.log('== Login/ganti password logo putih di chip kartu v8 (v1.90) ==');
cek('login + ganti password: 2 logo-mark-putih, tanpa logo-mark.svg di index',
  hitung(idx, '<div class="logo-chip"><img src="logo-mark-putih.svg"') === 2 && !idx.includes('cincin-logo') /* cincin dihapus v2.03 */ && hitung(idx, '<img src="logo-mark-putih.svg" alt="Logo MONALISA"></div>') === 2
  && !idx.includes('src="logo-mark.svg"'));
cek('kartu login kaca v8 + brand MONALISA (v1.90, panel navy lama dibuang)',
  css.includes('.auth-v8 .kartu{') && css.includes('backdrop-filter:blur(18px) saturate(1.35)')
  && /\.auth-v8 \.brand h1\{[^}]*letter-spacing:\.13em/.test(css)
  && !css.includes('.login-head{'));
cek('chip logo login v8 58px gradasi navy, logo M asli di tengah',
  /\.auth-v8 \.logo-chip\{[^}]*width:58px;height:58px[^}]*background:linear-gradient\(160deg,#14365F/.test(css)
  && css.includes('.auth-v8 .logo-chip img{width:34px;height:41px'));
cek('shine brand bermask siluet logo putih, loop ketara, terpisah dashboard',
  /\.logo-shine-brand\{background:linear-gradient\(115deg,transparent 35%,rgba\(255,215,120,\.85\) 50%,transparent 65%\);[\s\S]*?mask-image:url\(logo-mark-putih\.svg\)[\s\S]*?animation:loadingSapu 3\.6s ease 1\.3s infinite\}/.test(css)
  && css.includes('@keyframes loadingSapu')
  && idx.includes('class="logo-shine logo-shine-brand"')); /* v1.90 shine statis overlay loading */
cek('logo instansi khusus mengganti chip login + sidebar (v1.90)',
  app.includes("querySelectorAll('.auth-v8 .logo-chip img, .brand-logo img')"));
cek('prefers-reduced-motion: logo statis, tanpa partikel/shine',
  app.includes("matchMedia('(prefers-reduced-motion: reduce)')")
  && /@media\(prefers-reduced-motion:reduce\)\{[\s\S]*?\.loading-brand-logo,\.loading-brand,\.loading-sub,[\s\S]*?animation:none!important[\s\S]*?\.loading-partikel\{display:none!important\}[\s\S]*?\.logo-shine\{display:none!important\}/.test(css));

console.log('== Particle portrait dashboard v1.62 + sidebar dipertahankan persis ==');
cek('skeleton dashboard: fallback logo-mark.svg + logo-shine + progress + pemicu particle portrait v1.62',
  app.includes('<div class="loading-logo-mark logo-brand-anim"><img src="logo-mark.svg" alt=""><span class="logo-shine" aria-hidden="true"></span></div>')
  && app.includes('loading-progress')
  && app.includes('requestAnimationFrame(pasangParticleLogo);')
  && app.includes('const PARTIKEL_MAKS = 220, PARTIKEL_DURASI = 1400;'));
cek('shine + animasi dashboard tetap mask logo-mark.svg/logoSapu/logoGlow',
  /\.logo-shine\{[\s\S]*?mask-image:url\(logo-mark\.svg\)/.test(css)
  && css.includes('@keyframes logoSapu') && css.includes('@keyframes logoGlow')
  && /logoGlow 3s ease-in-out 1\.55s infinite/.test(css)
  && /logoSapu 2\.6s ease-in-out \.5s infinite/.test(css));
cek('logo sidebar tetap logo-mark-light.svg (tepat 1)',
  hitung(idx, 'logo-mark-light.svg') === 1
  && idx.includes('<div class="brand-logo"><img src="logo-mark-light.svg"'));

console.log('== Server menyajikan halaman + aset logo putih ==');
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v160-'));
  cpSync(path.join(akar, 'server.js'), path.join(dir, 'server.js'));
  cpSync(path.join(akar, 'hari-libur-skb-2026-2027.json'), path.join(dir, 'hari-libur-skb-2026-2027.json'));
  cpSync(path.join(akar, 'lib'), path.join(dir, 'lib'), { recursive: true });
  cpSync(path.join(akar, 'db'), path.join(dir, 'db'), { recursive: true });
  cpSync(path.join(akar, 'public'), path.join(dir, 'public'), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'),
    path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  return dir;
}
{
  const dir = buatSandbox();
  const port = 32660 + Math.floor(Math.random() * 300);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v160', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.FONNTE_MOCK_MODE; delete env.MONALISA_CONFIG_INSTANSI;
  const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  try {
    let halaman = null;
    const batas = Date.now() + 180000;
    while (Date.now() < batas) {
      if (anak.exitCode !== null) throw new Error('server uji mati saat start:\n' + keluaran.slice(-2000));
      try { const r = await fetch(base + '/'); if (r.ok) { halaman = await r.text(); break; } } catch (e) { /* belum siap */ }
      await tidur(500);
    }
    cek('halaman utama tersaji: overlay logo putih + kepanjangan ter-render',
      !!halaman && halaman.includes('logo-mark-putih.svg')
      && halaman.includes('loading-brand-logo') && halaman.includes('loadingPartikel')
      && halaman.includes('Monitoring Evaluasi Kinerja Pelayanan Publik<br>Bapas Jakarta Barat')
      && !halaman.includes('logo-oval'));
    const rPutih = await fetch(base + '/logo-mark-putih.svg');
    const isiPutih = await rPutih.text();
    const pngSaji = pngTertanam(isiPutih);
    cek('logo-mark-putih.svg tersaji 200, PNG identik contoh',
      rPutih.ok && !!pngSaji && sha(pngSaji) === SHA_LOGO_CONTOH,
      `${rPutih.status} ${rPutih.headers.get('content-type')}`);
    const rOval = await fetch(base + '/logo-oval.svg');
    const isiOval = await rOval.text();
    // Catch-all SPA memang menjawab index.html untuk path tak dikenal;
    // yang dibuktikan: aset ovalnya sendiri sudah tidak tersaji.
    cek('logo-oval.svg tidak tersaji lagi (bukan SVG oval)',
      !isiOval.includes('<ellipse') && !isiOval.includes('logo-oval'),
      `${rOval.status} ${rOval.headers.get('content-type')}`);
    const rSidebar = await fetch(base + '/logo-mark-light.svg');
    cek('logo sidebar logo-mark-light.svg tetap tersaji 200', rSidebar.ok, String(rSidebar.status));
    cek('log start bersih', !/Cannot access|before initialization/i.test(keluaran));
  } finally {
    anak.kill('SIGTERM');
    const batasMati = Date.now() + 10000;
    while (anak.exitCode === null && Date.now() < batasMati) await tidur(200);
    if (anak.exitCode === null) anak.kill('SIGKILL');
  }
}

console.log(`\nHasil test-v160: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
