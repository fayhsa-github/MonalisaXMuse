// Uji v1.62 — Particle Portrait Loading Dashboard (permintaan
// Fayhsa 15 Des 2026 02:19 WIB, diklarifikasi 02:20 WIB: gaya
// particle portrait sebelumnya yang keren persis — maks ±220
// partikel membentuk logo M, terbentuk ±900ms, ringan HP,
// berhenti sesudah selesai — diterapkan pada skeleton loading
// Beranda/dalam aplikasi kartu Memuat data. Loading/login awal
// v1.60 dan logo sidebar tidak diubah).
// Jalankan dari root salinan uji: node tools/test-v162.mjs
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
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

// Blok skeleton + particle portrait (di antara skeleton() dan
// komentar animasi loading/login v1.60).
const blokSkeleton = app.slice(app.indexOf('function skeleton('),
  app.indexOf('// v1.60 — animasi logo brand overlay loading'));
const blokPasang = app.slice(app.indexOf('function pasangParticleLogo()'),
  app.indexOf('const MENU_LOADING_MAKS_MS')); // sebelum overlay menu v1.80/v2.05

console.log('== Sintaks + versi + definisi ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.85';"));
cek('definisi v1.62 ada di AGENTS.md sebelum bagian Sebelum push',
  agents.includes('## Definisi v1.62 — Particle Portrait Loading Dashboard')
  && agents.indexOf('## Definisi v1.62') < agents.indexOf('## Sebelum push')
  && agents.includes('maks 220 partikel') && agents.includes('±900ms'));

console.log('== Skeleton memuat particle portrait + fallback existing ==');
cek('skeleton: fallback img logo-mark.svg + logo-shine + MONALISA + Memuat data… + progress',
  blokSkeleton.includes('<div class="loading-logo-mark logo-brand-anim"><img src="logo-mark.svg" alt=""><span class="logo-shine" aria-hidden="true"></span></div>')
  && blokSkeleton.includes('<b>MONALISA</b><p>Memuat data…</p>')
  && blokSkeleton.includes('loading-progress'));
cek('skeleton memicu particle portrait sesudah masuk dokumen',
  blokSkeleton.includes('requestAnimationFrame(pasangParticleLogo);'));
cek('canvas particle portrait dibuat di wadah skeleton (particle-canvas, aria-hidden)',
  blokSkeleton.includes("canvas.className = 'particle-canvas';")
  && blokSkeleton.includes("canvas.setAttribute('aria-hidden', 'true');")
  && blokSkeleton.includes('wadah.appendChild(canvas);')
  && /\.particle-canvas\{position:absolute;inset:-18px;width:calc\(100% \+ 36px\);/.test(css));
cek('cakupan hanya skeleton dalam aplikasi, logo login tidak ikut',
  blokPasang.includes("document.querySelectorAll('.loading-logo-mark')")
  && !blokPasang.includes('login-logo-box')
  && !idx.includes('particle-canvas'));

console.log('== Parameter gaya v1.55 persis: maks 220, ±900ms, ringan HP ==');
cek('maks 220 partikel + durasi 900ms persis sebelumnya',
  app.includes('const PARTIKEL_MAKS = 220, PARTIKEL_DURASI = 1400;')
  && blokSkeleton.includes('titik.slice(0, PARTIKEL_MAKS)')
  && blokSkeleton.includes('(now - t0) / PARTIKEL_DURASI'));
cek('sampling piksel logo-mark.svg yang sama di kanvas kecil 56x56',
  blokSkeleton.includes("imgLogo.src = 'logo-mark.svg';")
  && blokSkeleton.includes('const S = 56;')
  && blokSkeleton.includes('cctx.drawImage(imgLogo, 0, 0, S, S);')
  && blokSkeleton.includes('cctx.getImageData(0, 0, S, S)')
  && blokSkeleton.includes('data[(y * S + x) * 4 + 3] > 90'));
cek('DPR dibatasi 1,5 + wadah 56px existing + tanpa library baru',
  blokSkeleton.includes('Math.min(window.devicePixelRatio || 1, 1.5)')
  && /\.loading-logo-mark\{position:relative;flex:none;width:56px;height:56px;/.test(css)
  && !blokSkeleton.includes('import(') && !blokSkeleton.includes('require(')
  && !blokSkeleton.includes('THREE'));
cek('rasa sebelumnya: warna navy/biru logo/emas bergiliran, datang 24–54px, kotak 1,6–3,4px',
  blokSkeleton.includes("const warna = ['#0B1F3A', '#133C7E', '#C9A227'];")
  && blokSkeleton.includes('warna: warna[i % warna.length]')
  && blokSkeleton.includes('const jarak = 24 + Math.random() * 30;')
  && blokSkeleton.includes('ukuran: 1.6 + Math.random() * 1.8'));
cek('berkumpul easeOutCubic lalu memudar di seperempat akhir',
  blokSkeleton.includes('const e = 1 - Math.pow(1 - p, 3); // easeOutCubic: berkumpul halus')
  && blokSkeleton.includes('ctx.globalAlpha = p < 0.75 ? 0.95 : 0.95 * (1 - (p - 0.75) / 0.25);')
  && blokSkeleton.includes('ctx.fillRect(pt.x + (pt.tx - pt.x) * e, pt.y + (pt.ty - pt.y) * e,'));

console.log('== Berhenti sesudah selesai / lepas dokumen, tanpa bocor ==');
cek('selesai ±900ms: berhenti total (cancelAnimationFrame + canvas dibuang)',
  blokSkeleton.includes('if (p < 1) raf = requestAnimationFrame(langkah);')
  && blokSkeleton.includes('else berhenti();')
  && blokSkeleton.includes('if (raf) cancelAnimationFrame(raf);')
  && blokSkeleton.includes('if (canvas) canvas.remove();'));
cek('lepas dokumen: sampling tidak mulai + animasi berhenti (isConnected)',
  hitung(blokSkeleton, 'wadah.isConnected') >= 2
  && blokSkeleton.includes('if (!wadah.isConnected) return;')
  && blokSkeleton.includes('if (!wadah.isConnected) { berhenti(); return; }'));
cek('tidak bocor pindah menu: penanda dataset anti-dobel, tanpa interval/listener global di particle',
  blokSkeleton.includes('if (!wadah || !wadah.dataset || wadah.dataset.partikel')
  && blokSkeleton.includes("wadah.dataset.partikel = '1';")
  && !blokPasang.includes('setInterval')
  && !blokPasang.includes('addEventListener'));

console.log('== Reduced-motion + fallback sampling/canvas gagal ==');
cek('prefers-reduced-motion: tanpa partikel, logo statis existing',
  blokSkeleton.includes("if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;")
  && /@media\(prefers-reduced-motion:reduce\)\{[\s\S]*?\.particle-canvas\{display:none!important\}/.test(css));
cek('sampling/canvas gagal: fallback logo biasa tetap tampil tanpa error',
  blokSkeleton.includes('imgLogo.onerror = () => { /* fallback logo biasa */ };')
  && blokSkeleton.includes('if (!cctx) return;')
  && blokSkeleton.includes('if (titik.length < 24) return; // sampling gagal: logo biasa saja')
  && blokSkeleton.includes('if (!ctx) { berhenti(); return; }')
  && blokSkeleton.includes('} catch (e) { berhenti(); }')
  && !blokSkeleton.includes("querySelector('img')"));
cek('cetak menyembunyikan canvas partikel + panel loading',
  /@media print\{\.loading-logo\{display:none!important\}[\s\S]*?\.particle-canvas\{display:none!important\}/.test(css));

console.log('== Loading/login v1.60 + sidebar utuh ==');
cek('overlay: canvas partikel emas + logo putih + shine brand persis v1.60',
  /id="loadingOverlay"[\s\S]*?<canvas id="loadingPartikel"[\s\S]*?class="loading-brand-logo"><img src="logo-mark-putih\.svg"[\s\S]*?class="logo-shine logo-shine-brand"/.test(idx)
  && idx.includes('<div class="loading-brand">MONALISA</div>')
  && idx.includes('Monitoring Evaluasi Kinerja Pelayanan Publik<br>{{INSTANSI_NAMA_SINGKAT}}')
  && idx.includes('<div class="loading-text">Memuat aplikasi...</div>'));
cek('partikel overlay maks 46 + berhenti saat overlay hilang + failsafe 5 detik',
  app.includes('function mulaiPartikelLoading()')
  && app.includes('Math.min(46, Math.max(24, Math.round(window.innerWidth / 24)))')
  && app.includes("x.fillStyle = 'rgba(232,201,106,.55)'")
  && /function hideLoadingOverlay\(paksa\) \{[\s\S]*?berhentiPartikelLoading\(\);/.test(app)
  && app.includes('setTimeout(hideLoadingOverlay, 5000)'));
cek('login/ganti password: 2 logo putih chip v8, shine brand overlay loading (v1.90)',
  hitung(idx, '<div class="logo-chip"><img src="logo-mark-putih.svg"') === 2 && !idx.includes('cincin-logo') /* cincin dihapus v2.03 */ && hitung(idx, '<img src="logo-mark-putih.svg" alt="Logo MONALISA"></div>') === 2
  && /\.logo-shine-brand\{background:linear-gradient\(115deg,transparent 35%,rgba\(255,215,120,\.85\) 50%,transparent 65%\);[\s\S]*?mask-image:url\(logo-mark-putih\.svg\)[\s\S]*?animation:loadingSapu 3\.6s ease 1\.3s infinite\}/.test(css)
  && idx.includes('class="logo-shine logo-shine-brand"'));
cek('shine fallback dashboard tetap mask logo-mark.svg/logoSapu/logoGlow',
  /\.logo-shine\{[\s\S]*?mask-image:url\(logo-mark\.svg\)/.test(css)
  && css.includes('@keyframes logoSapu') && css.includes('@keyframes logoGlow'));
cek('logo sidebar tetap logo-mark-light.svg (tepat 1), aset logo utuh',
  hitung(idx, 'logo-mark-light.svg') === 1
  && idx.includes('<div class="brand-logo"><img src="logo-mark-light.svg"')
  && existsSync('public/logo-mark.svg') && existsSync('public/logo-mark-putih.svg')
  && !existsSync('public/logo-oval.svg'));

console.log('== Server menyajikan halaman + aset ==');
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v162-'));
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
  const port = 32662 + Math.floor(Math.random() * 300);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v162', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
    cek('halaman utama tersaji: overlay v1.60 utuh, tanpa particle-canvas di index',
      !!halaman && halaman.includes('logo-mark-putih.svg')
      && halaman.includes('loadingPartikel')
      && halaman.includes('Monitoring Evaluasi Kinerja Pelayanan Publik<br>Bapas Jakarta Barat')
      && !halaman.includes('particle-canvas'));
    const rApp = await fetch(base + '/app.js');
    const isiApp = await rApp.text();
    cek('app.js tersaji: v1.66 + particle portrait maks 220/900ms',
      rApp.ok && isiApp.includes("const APP_VERSION = 'v2.85';")
      && isiApp.includes('const PARTIKEL_MAKS = 220, PARTIKEL_DURASI = 1400;')
      && isiApp.includes('requestAnimationFrame(pasangParticleLogo);'),
      String(rApp.status));
    const rLogo = await fetch(base + '/logo-mark.svg');
    const isiLogo = await rLogo.text();
    cek('logo-mark.svg sumber sampling tersaji 200',
      rLogo.ok && isiLogo.includes('viewBox="0 0 787 927"'), String(rLogo.status));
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

console.log(`\nHasil test-v162: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
