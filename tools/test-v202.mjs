// Uji v2.02 — animasi masuk login + pan gedung dipercepat.
// Preview animasi login disetujui Fayhsa dengan dua koreksi:
// (1) transisi login tidak usah — overlay "Selamat datang"
// sesudah Masuk TIDAK dipasang, alur login persis existing;
// (2) gerakan gedung dipercepat (26-60 -> 14-32 dtk satu arah).
// Yang dipasang: urutan masuk bertahap, partikel cahaya, fokus
// emas, tombol terangkat, goyang kartu saat login gagal.
// prefers-reduced-motion mematikan semuanya. Tanpa Playwright:
// statis + vm (pan + goyang) + server sandbox login asli.
// Jalankan dari root salinan uji: node tools/test-v202.mjs
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import vm from 'node:vm';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const html = readFileSync('public/index.html', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const hitung = (t, s) => t.split(s).length - 1;

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.11';"));
cek('definisi v2.02 di AGENTS.md sesudah v2.01, sebelum Sebelum push',
  agents.indexOf('## Definisi v2.02') > agents.indexOf('## Definisi v2.01')
  && agents.indexOf('## Definisi v2.02') < agents.indexOf('## Sebelum push')
  && agents.includes('14-32 dtk')
  && agents.includes('prefers-reduced-motion'));
cek('tanpa dependensi baru (package.json tetap 9 dependensi existing)',
  Object.keys(pkg.dependencies).length === 9
  && !JSON.stringify(pkg).match(/gsap|aos|scrollreveal|framer|motion/i));
cek('kurung CSS seimbang', (css.match(/{/g) || []).length === (css.match(/}/g) || []).length);

console.log('== Tanpa transisi selamat datang (koreksi Fayhsa) ==');
cek('tidak ada overlay selamat datang / masuk-overlay di HTML+CSS+JS',
  !html.includes('masuk-overlay') && !css.includes('masuk-overlay')
  && !app.includes('masuk-overlay')
  && !html.includes('Selamat datang di MONALISA')
  && !css.includes('overlayMasuk') && !css.includes('masuk-segi'));
cek('tidak ada elemen khusus preview lain (badge/kontrol/progres/toast contoh)',
  !html.includes('PREVIEW ANIMASI') && !html.includes('kontrol-bar')
  && !css.includes('.kontrol-bar') && !html.includes('class="progres"')
  && !html.includes('Ulang animasi') && !html.includes('btnPelan'));
cek('login() persis existing: POST /api/login, must_change_password, start(), error loginMsg',
  app.includes("api('/api/login', { method: 'POST', timeoutMs: 15000, body: JSON.stringify({ nip: $('#lgUser').value.trim(), username: $('#lgUser').value.trim(), password: $('#lgPass').value }) })")
  && app.includes("if (ME.must_change_password) { tandaiMasukEksplisitV211(false); $('#loginView').classList.add('hidden'); $('#changePwView').classList.remove('hidden'); putarAnimasiMasukAuthV204($('#changePwView')); }") // v2.06 tanpa loading sebelum masuk aplikasi; v2.11 bendera reset
  && app.includes('else start();')
  && app.includes("tandaiMasukEksplisitV211(false); $('#loginMsg').innerHTML = '<div class=\"alert\">' + esc(e.message) + '</div>'; goyangKartuLoginV202();"));

console.log('== Urutan masuk + partikel + interaksi (CSS .auth-v8) ==');
cek('bar atas turun, eyebrow naik, kutipan kabur->jelas + garis emas tumbuh',
  css.includes('.auth-v8.anim-masuk-jalan .kementerian{animation:turunHalusV202 1.1s .1s ease-out backwards}')
  && css.includes('.auth-v8.anim-masuk-jalan .bar-atas .tema-toggle{animation:turunHalusV202 1.1s .45s ease-out backwards}')
  && css.includes('.auth-v8.anim-masuk-jalan .eyebrow{animation:naikHalusV202 1s .5s ease-out backwards}')
  && css.includes('@keyframes kabutJelasV202{from{opacity:0;filter:blur(7px)')
  && css.includes('.auth-v8.anim-masuk-jalan .auth-quote p{animation:kabutJelasV202 1.6s .9s ease-out backwards}')
  && css.includes('.auth-v8.anim-masuk-jalan .auth-quote::before{animation:garisKutipanV202 1.4s .75s ease-out backwards}'));
cek('kartu kaca masuk, logo pop tanpa cincin (v2.03), pemisah emas tumbuh',
  css.includes('.auth-v8.anim-masuk-jalan .kartu{animation:kartuMasukV202 1.5s .55s cubic-bezier(.22,.9,.3,1) backwards}')
  && css.includes('.auth-v8.anim-masuk-jalan .logo-chip{animation:logoPopV202 1.15s 1.1s')
  && !css.includes('cincin-logo') && !css.includes('gambarSegiV202')
  && css.includes('.auth-v8.anim-masuk-jalan .pemisah{animation:garisEmasV202 1.2s 1.7s ease-out backwards}'));
cek('isian/tombol naik bergiliran diperlambat (delay 1,95-2,71 v2.03), kilau tombol loop, catatan+kaki menyusul',
  css.includes('.auth-v8.anim-masuk-jalan .kartu form>*{animation:naikHalusV202 .9s ease-out backwards}')
  && css.includes('.auth-v8.anim-masuk-jalan .kartu form>*:nth-child(1){animation-delay:1.95s}')
  && css.includes('.auth-v8.anim-masuk-jalan .kartu form>*:nth-child(5){animation-delay:2.47s}')
  && css.includes('.auth-v8.anim-masuk-jalan .kartu form>*:nth-child(7){animation-delay:2.71s}')
  && css.includes('.auth-v8.anim-masuk-jalan .primary::after{animation:kilauTombolV203 3.4s 3.1s ease-in-out infinite}')
  && css.includes('.auth-v8.anim-masuk-jalan .catatan{animation:naikHalusV202 .9s 2.7s ease-out backwards}')
  && css.includes('.auth-v8.anim-masuk-jalan .kaki{animation:naikHalusV202 .9s 2.85s ease-out backwards}'));
cek('partikel 12 titik di kedua shell, HP 7, melayang halus',
  hitung(html, 'class="partikel"') === 2
  && hitung(html, '--t:') === 24
  && css.includes('.auth-v8.anim-masuk-jalan .partikel i{animation:melayangV202 var(--t) ease-in-out var(--dl) infinite}')
  && css.includes('.auth-v8 .partikel i:nth-child(n+8){display:none}'));
cek('tanpa cincin logo segi enam di kedua shell (v2.03), logo M asli tetap',
  !html.includes('cincin-logo')
  && !html.includes('points="50,3 91,26.5 91,73.5 50,97 9,73.5 9,26.5"')
  && hitung(html, '<img src="logo-mark-putih.svg" alt="Logo MONALISA">') === 2); // v2.10 overlay dinamis memakai logo yang sama
cek('fokus emas (bingkai + ikon), tombol terangkat + panah (kilau loop v2.03, bukan hover), mata/toggle disentuh',
  css.includes('.auth-v8 .field:focus-within>svg{color:var(--gold);opacity:1}')
  && css.includes('.auth-v8 .field:focus-within input{border-color:var(--gold);box-shadow:0 0 0 3px rgba(201,162,39,.28)}')
  && css.includes('.auth-v8 .primary:hover{transform:translateY(-1px)')
  && css.includes('.auth-v8 .primary:hover svg{transform:translateX(3px)}')
  && !css.includes('.auth-v8 .primary:hover::after')
  && css.includes('.auth-v8 .eye-btn:active{transform:translateY(-50%) scale(.9)}')
  && css.includes('.auth-v8 .tema-toggle:hover{transform:rotate(18deg)}'));
cek('reduced-motion: semua animasi+transisi auth mati, partikel disembunyikan',
  css.includes('@media(prefers-reduced-motion:reduce){\n  .auth-v8 *,.auth-v8 *::before,.auth-v8 *::after{animation:none!important;transition:none!important}\n  .auth-v8 .partikel{display:none}\n  html.sesi-mungkin-aktif .auth-v8 .bar-atas,html.sesi-mungkin-aktif .auth-v8 .kiri,html.sesi-mungkin-aktif .auth-v8 .kartu{opacity:0;pointer-events:none}\n}'));
cek('layout v8 utuh: gedung, kutipan PASTI, bar kementerian, form, versi kaki',
  hitung(html, '<img class="gedung" alt="" src="gedung-login.jpg" onerror=') === 2
  && hitung(html, 'Transformasi digital layanan pemasyarakatan untuk mewujudkan pelayanan publik yang PASTI (Profesional, Akuntabel, Sinergi, Transparan, dan Inovatif).') === 2
  && hitung(html, 'Kementerian Imigrasi dan Pemasyarakatan RI') === 2
  && html.includes('<input id="lgUser"') && html.includes('<input id="lgPass" type="password"')
  && html.includes("toast('Untuk reset password, hubungi Admin TU.')")
  && hitung(html, 'class="versi" data-app-version') === 2);

console.log('== Pan gedung dipercepat (vm, DOM palsu) ==');
function jalankanPan({ vw, vh, reduced = false }) {
  const awal = app.indexOf('function mulaiPanGedungLoginV190()');
  const akhir = app.indexOf('\ntry { mulaiPanGedungLoginV190();', awal);
  if (!(awal > -1 && akhir > awal)) throw new Error('fungsi pan tidak ketemu');
  const img = { style: {} };
  const seksi = { classList: { contains: () => false } };
  let rafCb = null, sekarang = 0;
  const sandbox = {
    document: { querySelectorAll: (sel) => sel.includes('.gedung') ? [img] : [seksi] },
    window: { innerWidth: vw, innerHeight: vh, matchMedia: () => ({ matches: reduced }), addEventListener: () => {} },
    matchMedia: () => ({ matches: reduced }),
    performance: { now: () => sekarang },
    requestAnimationFrame: (cb) => { rafCb = cb; },
    setTimeout, clearTimeout,
  };
  vm.createContext(sandbox);
  vm.runInContext(app.slice(awal, akhir) + '\nmulaiPanGedungLoginV190();', sandbox);
  const bingkai = (t) => { sekarang = t; const cb = rafCb; rafCb = null; if (cb) cb(t); };
  const xy = () => {
    const m = /translate3d\((-?[\d.]+)px,(-?[\d.]+)px,0\) scale\(([\d.]+)\)/.exec(img.style.transform || '');
    return m ? { x: +m[1], y: +m[2], s: +m[3] } : null;
  };
  return { img, bingkai, xy, adaRaf: () => !!rafCb };
}
function ukurPan(vw, vh) {
  const aspek = vw / vh;
  const zoom = aspek >= 1.25 ? 1.80 : (aspek <= 0.75 ? 1.22 : 1.22 + (aspek - 0.75) / 0.5 * 0.58);
  const skala = Math.max(vw / 1374, vh / 656) * zoom;
  const W = Math.ceil(1374 * skala);
  const xMulai = Math.max(-(W - vw), Math.min(0, -0.338 * W));
  const xSelesai = Math.max(-(W - vw), Math.min(0, vw / 2 - 0.645 * W));
  const jarak = Math.abs(xSelesai - xMulai);
  return { W, xMulai, xSelesai,
    lama: Math.max(26000, Math.min(60000, jarak / (vw * 0.016) * 1000)),
    baru: Math.max(14000, Math.min(32000, jarak / (vw * 0.032) * 1000)) };
}
cek('rumus durasi baru di app.js (0,032 dijepit 14-32 dtk), rumus lama hilang',
  app.includes('durasi = Math.max(14000, Math.min(32000, jarak / (vw * 0.032) * 1000));')
  && !app.includes('vw * 0.016'));
for (const [nama, vw, vh] of [['layar lebar 1600x900', 1600, 900], ['HP 390x844', 390, 844]]) {
  const u = ukurPan(vw, vh);
  const pan = jalankanPan({ vw, vh });
  const p0 = pan.xy();
  pan.bingkai(u.baru);
  const p1 = pan.xy();
  pan.bingkai(u.baru + 2600); // tahan kanan habis -> mundur mulai
  pan.bingkai(u.baru + 2600 + u.baru);
  const pBalik = pan.xy();
  cek(`pan ${nama}: MIGRASI tepi kiri -> ujung kanan tulisan dalam ${(u.baru / 1000).toFixed(1)} dtk (lama ${(u.lama / 1000).toFixed(1)} dtk), tahan+kembali utuh`,
    p0 && Math.abs(p0.x - u.xMulai) < 0.5
    && p1 && Math.abs(p1.x - u.xSelesai) < 0.5
    && pBalik && Math.abs(pBalik.x - u.xMulai) < 0.5
    && u.baru < u.lama,
    JSON.stringify({ p0, p1, pBalik, u }));
}
{
  const pan = jalankanPan({ vw: 1600, vh: 900, reduced: true });
  const u = ukurPan(1600, 900);
  const p = pan.xy();
  cek('pan reduced-motion: diam di tengah sapuan, tanpa rAF',
    p && p.x < u.xMulai && p.x > u.xSelesai && !pan.adaRaf(), JSON.stringify(p));
}

console.log('== Goyang kartu login gagal (vm) ==');
{
  const awal = app.indexOf('function goyangKartuLoginV202()');
  const akhir = app.indexOf('\nconst EYE_SVG', awal);
  cek('fungsi goyang ada sebelum EYE_SVG', awal > -1 && akhir > awal);
  const kode = app.slice(awal, akhir);
  function jalankanGoyang(reduced) {
    const kelas = new Set();
    let pendengar = null;
    const kartu = {
      offsetWidth: 384,
      classList: {
        add: (k) => kelas.add(k), remove: (k) => kelas.delete(k),
        contains: (k) => kelas.has(k),
      },
      addEventListener: (ev, fn) => { pendengar = fn; },
      removeEventListener: () => { pendengar = null; },
    };
    const sandbox = {
      window: { matchMedia: () => ({ matches: reduced }) },
      matchMedia: () => ({ matches: reduced }),
      document: { querySelector: (sel) => sel === '#loginView .kartu' ? kartu : null },
    };
    vm.createContext(sandbox);
    vm.runInContext(kode + '\ngoyangKartuLoginV202();', sandbox);
    return { kelas, selesai: () => pendengar && pendengar({ animationName: 'goyangV202' }) };
  }
  const g = jalankanGoyang(false);
  const saatGoyang = g.kelas.has('goyang');
  g.selesai();
  cek('gagal login: kartu goyang, sesudahnya tanpa-anim-masuk (animasi masuk tidak terulang)',
    saatGoyang && !g.kelas.has('goyang') && g.kelas.has('tanpa-anim-masuk')
    && css.includes('.auth-v8 .kartu.goyang,.auth-v8.anim-masuk-jalan .kartu.goyang{animation:goyangV202 .45s ease}')
    && css.includes('.auth-v8 .kartu.tanpa-anim-masuk,.auth-v8.anim-masuk-jalan .kartu.tanpa-anim-masuk{animation:none}'));
  const gr = jalankanGoyang(true);
  cek('reduced-motion: kartu tidak goyang', !gr.kelas.has('goyang'));
}

console.log('== Server sandbox: login asli + berkas tersaji ==');
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v202-'));
  for (const f of ['server.js', 'hari-libur-skb-2026-2027.json']) cpSync(path.join(akar, f), path.join(dir, f));
  for (const d of ['lib', 'db', 'public']) cpSync(path.join(akar, d), path.join(dir, d), { recursive: true });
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
  const port = 34401 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v202', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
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
const sv = await jalankanServer(buatSandbox());
try {
  const halaman = await (await fetch(sv.base + '/')).text();
  cek('halaman tersaji: partikel, tanpa cincin logo (v2.03), tanpa overlay selamat datang',
    hitung(halaman, 'class="partikel"') === 2
    && !halaman.includes('cincin-logo')
    && !halaman.includes('Selamat datang di MONALISA')
    && !halaman.includes('masuk-overlay'));
  const appSaji = await (await fetch(sv.base + '/app.js')).text();
  cek('app.js tersaji v2.03 + goyang + durasi pan baru',
    appSaji.includes("const APP_VERSION = 'v2.11';")
    && appSaji.includes('goyangKartuLoginV202')
    && appSaji.includes('Math.max(14000, Math.min(32000, jarak / (vw * 0.032) * 1000))'));
  const cssSaji = await (await fetch(sv.base + '/style.css')).text();
  cek('style.css tersaji animasi masuk v2.02 + reduced-motion',
    cssSaji.includes('@keyframes kartuMasukV202')
    && cssSaji.includes('.auth-v8 .partikel{display:none}'));
  const salah = await fetch(sv.base + '/api/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nip: 'admin', username: 'admin', password: 'salah-total' }),
  });
  cek('login password salah tetap ditolak', !salah.ok, 'status=' + salah.status);
  const benar = await fetch(sv.base + '/api/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nip: 'admin', username: 'admin', password: 'admin123' }),
  });
  const isi = await benar.json().catch(() => ({}));
  cek('login asli (seed admin) berhasil, user kembali',
    benar.ok && isi.user && isi.user.username === 'admin',
    'status=' + benar.status + ' ' + JSON.stringify(isi).slice(0, 200));
} finally {
  await sv.berhenti();
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
