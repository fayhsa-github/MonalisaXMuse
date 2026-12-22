// Uji v1.90 — Login Layout v8 Gedung Full Layar.
// Preview preview-login-layout-v8 dipasang ke aplikasi: gedung pan
// MIGRASI tepi kiri -> ujung kanan tulisan, cahaya ikut toggle
// gelap/terang v1.88, kutipan PASTI tetap, logo M asli, form login
// asli NIP/password, versi tampil v1.90. Elemen khusus preview
// (badge contoh, kontrol sapuan, label shot, progres) tidak ikut.
// Mesin pan dieksekusi apa adanya dari app.js di vm dengan DOM
// palsu; login dibuktikan ke server sandbox DB fresh.
// Jalankan dari root salinan uji: node tools/test-v190.mjs
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';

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
const html = readFileSync('public/index.html', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat
const hitung = (t, s) => t.split(s).length - 1;

console.log('== Sintaks + versi + definisi ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.84';"));
cek('definisi v1.90 ada di AGENTS.md sebelum bagian Sebelum push',
  agents.includes('## Definisi v1.90 — Login Layout v8 Gedung Full Layar')
  && agents.indexOf('## Definisi v1.90') < agents.indexOf('## Sebelum push'));
cek('versi tampil di kaki kartu login + ganti password dari APP_VERSION',
  hitung(html, 'class="versi" data-app-version') === 2
  && app.includes("document.querySelectorAll('[data-app-version]')")
  && app.includes('el.textContent = APP_VERSION')
  && !html.includes('>v1.90<') && !html.includes('>v1.89<'));

console.log('== Shell v8: gedung, bar, kutipan, kartu ==');
cek('login + ganti password shell auth-v8 (ganti password hidden)',
  html.includes('<section id="loginView" class="auth-v8 anim-masuk-siap">')
  && html.includes('<section id="changePwView" class="auth-v8 hidden anim-masuk-siap">'));
cek('panggung gedung + 9 lapisan cahaya/scrim di kedua shell',
  hitung(html, '<img class="gedung" alt="" src="gedung-login.jpg">') === 2
  && ['grade-siang', 'matahari', 'leak', 'malam', 'lampu',
      'scrim-atas', 'scrim-kiri', 'scrim-bawah', 'vignette']
    .every(k => hitung(html, `class="fx ${k}"`) === 2));
cek('bar atas kementerian + nama panjang instansi di kedua shell',
  hitung(html, 'Kementerian Imigrasi dan Pemasyarakatan RI') === 2
  && hitung(html, '{{INSTANSI_NAMA_PANJANG}}') === 2
  && hitung(html, 'alt="Logo Kementerian Imigrasi dan Pemasyarakatan"') === 2);
cek('kutipan PASTI persis tetap di kedua shell + eyebrow',
  hitung(html, 'Transformasi digital layanan pemasyarakatan untuk mewujudkan pelayanan publik yang PASTI (Profesional, Akuntabel, Sinergi, Transparan, dan Inovatif).') === 2
  && hitung(html, 'PELAYANAN PUBLIK PASTI') === 2);
cek('logo M asli di chip kartu (2x, tanpa cincin sejak v2.03) + MONALISA + tagline instansi singkat',
  hitung(html, '<div class="logo-chip"><img src="logo-mark-putih.svg"') === 2 && !html.includes('cincin-logo') /* cincin dihapus v2.03 */
  && hitung(html, '<img src="logo-mark-putih.svg" alt="Logo MONALISA"></div>') === 2
  && hitung(html, 'Monitoring Evaluasi Kinerja Pelayanan Publik {{INSTANSI_NAMA_SINGKAT}}') === 3 /* 2 kartu + footer app */
  && existsSync('public/logo-mark-putih.svg'));
cek('kaki kartu Aplikasi Internal + nama instansi',
  hitung(html, '<span>Aplikasi Internal</span><b>{{INSTANSI_NAMA}}</b>') === 2);
cek('elemen khusus preview TIDAK dipasang',
  !html.includes('CONTOH PREVIEW') && !html.includes('kontrol-bar')
  && !html.includes('shot-label') && !html.includes('Putar lagi')
  && !html.includes('Form contoh') && !html.includes('PANORAMA DEKAT')
  && !app.includes('btnPelan') && !css.includes('kontrol-bar'));
cek('layout auth lama dibuang bersih',
  !html.includes('auth-wrap') && !html.includes('login-card')
  && !css.includes('.auth-right') && !css.includes('.login-head')
  && !css.includes('data:image/jpeg') && !app.includes('pasangLogoBrand'));

console.log('== Form login asli ==');
cek('form NIP/password asli: id, autocomplete, submit login()',
  html.includes('<form onsubmit="event.preventDefault(); login();">')
  && html.includes('<input id="lgUser" value="" autocomplete="username" placeholder="Masukkan NIP">')
  && html.includes('<input id="lgPass" type="password" value="" autocomplete="current-password"')
  && html.includes('id="loginBtn"') && html.includes('Masuk Aplikasi')
  && html.includes('<div id="loginMsg"></div>'));
cek('lupa password -> Admin TU + mata password + catatan NIP/username',
  html.includes("toast('Untuk reset password, hubungi Admin TU.')")
  && html.includes(`onclick="togglePw('lgPass', this)"`)
  && html.includes('Login memakai NIP. Bila NIP belum diisi Admin, masih bisa memakai Username.'));
cek('login() kirim nip+username+password ke /api/login, error ke loginMsg',
  app.includes("api('/api/login', { method: 'POST', body: JSON.stringify({ nip: $('#lgUser').value.trim(), username: $('#lgUser').value.trim(), password: $('#lgPass').value }) })")
  && app.includes("$('#loginMsg').innerHTML = '<div class=\"alert\">' + esc(e.message) + '</div>'"));
cek('panah tombol Masuk pulih sesudah login() selesai',
  app.includes('const PANAH_LOGIN_V190')
  && app.includes("btn.innerHTML = 'Masuk Aplikasi ' + PANAH_LOGIN_V190;"));
cek('form ganti password utuh di shell v8',
  html.includes('<form onsubmit="event.preventDefault(); changePw();">')
  && ['pwLama', 'pwBaru', 'pwBaru2'].every(id => html.includes(`id="${id}"`))
  && html.includes('<div id="pwMsg"></div>'));

console.log('== Toggle tema v1.88 tetap + cahaya v8 ==');
cek('toggle topbar + login + ganti password, onclick toggleTema',
  hitung(html, 'data-tema-toggle') === 3
  && hitung(html, 'onclick="toggleTema()"') === 3
  && app.includes("const TEMA_KUNCI_V188 = 'monalisa-tema';")
  && app.includes('function toggleTema()'));
cek('tema awal sebelum CSS, bawaan sistem, tersimpan per perangkat',
  html.indexOf("localStorage.getItem('monalisa-tema')") > -1
  && html.indexOf("localStorage.getItem('monalisa-tema')") < html.indexOf('<link rel="stylesheet"')
  && app.includes('localStorage.setItem(TEMA_KUNCI_V188, t)'));
cek('cahaya siang saat terang, malam+lampu saat gelap (CSS v8)',
  css.includes('html[data-tema="gelap"] .auth-v8 .gedung{filter:brightness(.6) saturate(.82) contrast(1.05) hue-rotate(-10deg)}')
  && css.includes('html[data-tema="gelap"] .auth-v8 .malam,html[data-tema="gelap"] .auth-v8 .lampu{opacity:1}')
  && css.includes('.auth-v8 .gedung{') && css.includes('transition:filter 1.4s ease')
  && css.includes('html.tema-beralih .auth-v8 .gedung{transition:filter 1.4s ease!important}'));
cek('kartu kaca terang saat tema terang, gelap saat tema gelap',
  css.includes('html[data-tema="terang"] .auth-v8 .kartu{background:linear-gradient(160deg,rgba(255,255,255,.82)')
  && css.includes('.auth-v8 .kartu{') && css.includes('backdrop-filter:blur(18px) saturate(1.35)'));
cek('HP: kartu dulu, kutipan di bawah, bar ringkas',
  css.includes('@media(max-width:860px)') && css.includes('.auth-v8 .kartu{order:1')
  && css.includes('.auth-v8 .kiri{order:2'));
cek('reduced-motion: animasi kartu + transisi cahaya mati, cetak login disembunyikan',
  css.includes('.auth-v8 .kiri,.auth-v8 .kartu{animation:none}')
  && css.includes('@media print{.auth-v8{display:none!important}}'));
cek('kurung CSS seimbang', (css.match(/{/g) || []).length === (css.match(/}/g) || []).length);

console.log('== Foto gedung berkas ==');
{
  const jpg = readFileSync('public/gedung-login.jpg');
  // dimensi dari segmen SOF0/SOF2 JPEG
  let w = 0, h = 0;
  for (let i = 2; i < jpg.length - 9;) {
    if (jpg[i] !== 0xFF) break;
    const marker = jpg[i + 1], len = jpg.readUInt16BE(i + 2);
    if (marker === 0xC0 || marker === 0xC2) { h = jpg.readUInt16BE(i + 5); w = jpg.readUInt16BE(i + 7); break; }
    i += 2 + len;
  }
  cek('gedung-login.jpg JPEG 1374x656, 164122 byte (sama preview + data URI lama)',
    jpg[0] === 0xFF && jpg[1] === 0xD8 && w === 1374 && h === 656 && jpg.length === 164122,
    `ukur=${w}x${h} ${jpg.length}B sha=${crypto.createHash('sha256').update(jpg).digest('hex').slice(0, 12)}`);
}

console.log('== Mesin pan dieksekusi dari app.js (vm, DOM palsu) ==');
function jalankanPan({ vw, vh, reduced = false, terlihat = true }) {
  const awal = app.indexOf('function mulaiPanGedungLoginV190()');
  const akhir = app.indexOf('\ntry { mulaiPanGedungLoginV190();', awal);
  assertPan(awal > -1 && akhir > awal);
  const kode = app.slice(awal, akhir);
  const img = { style: {} };
  const seksi = { classList: { contains: (k) => k === 'hidden' ? !terlihat : false } };
  let rafCb = null, sekarang = 0;
  const sandbox = {
    document: {
      querySelectorAll: (sel) => sel.includes('.gedung') ? [img] : [seksi],
    },
    window: {
      innerWidth: vw, innerHeight: vh,
      matchMedia: () => ({ matches: reduced }),
      addEventListener: () => {},
    },
    matchMedia: () => ({ matches: reduced }),
    performance: { now: () => sekarang },
    requestAnimationFrame: (cb) => { rafCb = cb; },
    setTimeout, clearTimeout,
  };
  vm.createContext(sandbox);
  vm.runInContext(kode + '\nmulaiPanGedungLoginV190();', sandbox);
  const bingkai = (t) => { sekarang = t; const cb = rafCb; rafCb = null; if (cb) cb(t); };
  const xy = () => {
    const m = /translate3d\((-?[\d.]+)px,(-?[\d.]+)px,0\) scale\(([\d.]+)\)/.exec(img.style.transform || '');
    return m ? { x: +m[1], y: +m[2], s: +m[3] } : null;
  };
  return { img, bingkai, xy, adaRaf: () => !!rafCb };
}
function assertPan(kond) { if (!kond) throw new Error('fungsi pan tidak ketemu di app.js'); }
{
  // Layar lebar 1600x900: zoom 1,80, skala = max(1600/1374, 900/656)*1,8
  const vw = 1600, vh = 900;
  const skala = Math.max(vw / 1374, vh / 656) * 1.80;
  const W = Math.ceil(1374 * skala), H = Math.ceil(656 * skala);
  const xMulai = Math.max(-(W - vw), Math.min(0, -0.338 * W));
  const xSelesai = Math.max(-(W - vw), Math.min(0, vw / 2 - 0.645 * W));
  const pan = jalankanPan({ vw, vh });
  cek('pan: ukuran gedung = cover x1,80 layar lebar',
    pan.img.style.width === W + 'px' && pan.img.style.height === H + 'px',
    `${pan.img.style.width}x${pan.img.style.height} mau ${W}x${H}`);
  const p0 = pan.xy();
  cek('pan: awal MIGRASI pas tepi kiri (x = -0,338W)',
    p0 && Math.abs(p0.x - xMulai) < 0.5, JSON.stringify(p0) + ' mau x=' + xMulai.toFixed(2));
  // durasi adaptif v2.02: jarak/(vw*0,032)*1000 dijepit 14-32 dtk (dipercepat dari 26-60)
  const durasi = Math.max(14000, Math.min(32000, Math.abs(xSelesai - xMulai) / (vw * 0.032) * 1000));
  pan.bingkai(durasi / 2);
  const pTengah = pan.xy();
  cek('pan: tengah sapuan di antara kedua ujung + napas zoom >1',
    pTengah && pTengah.x < xMulai && pTengah.x > xSelesai && pTengah.s > 1.01,
    JSON.stringify(pTengah));
  pan.bingkai(durasi);
  const p1 = pan.xy();
  cek('pan: akhir ujung kanan tulisan di tengah layar (x = vw/2 - 0,645W)',
    p1 && Math.abs(p1.x - xSelesai) < 0.5, JSON.stringify(p1) + ' mau x=' + xSelesai.toFixed(2));
  pan.bingkai(durasi + 2600); // tahan kanan habis -> mundur mulai
  pan.bingkai(durasi + 2600 + durasi);
  const pBalik = pan.xy();
  cek('pan: sesudah tahan kembali ke MIGRASI tepi kiri',
    pBalik && Math.abs(pBalik.x - xMulai) < 0.5, JSON.stringify(pBalik));
  cek('pan: foto tidak pernah lepas tepi (x dalam [-limpah,0], y sama)',
    [p0, pTengah, p1, pBalik].every(p => p.x <= 0 && p.x >= -(W - vw) - 0.5
      && p.y <= 0 && p.y >= -(H - vh) - 0.5));
}
{
  // HP portrait 390x844: zoom 1,22
  const vw = 390, vh = 844;
  const skala = Math.max(vw / 1374, vh / 656) * 1.22;
  const W = Math.ceil(1374 * skala);
  const pan = jalankanPan({ vw, vh });
  const p0 = pan.xy();
  cek('pan HP: zoom 1,22 + MIGRASI tepi kiri tetap',
    pan.img.style.width === W + 'px' && p0 && Math.abs(p0.x - (-0.338 * W)) < 0.5,
    `${pan.img.style.width} ${JSON.stringify(p0)} mau x=${(-0.338 * W).toFixed(2)}`);
}
{
  const pan = jalankanPan({ vw: 1600, vh: 900, reduced: true });
  const p = pan.xy();
  cek('pan reduced-motion: diam di tengah sapuan, tanpa rAF',
    p && p.s > 1.01 && !pan.adaRaf(), JSON.stringify(p));
}
{
  const pan = jalankanPan({ vw: 1600, vh: 900, terlihat: false });
  const sebelum = pan.img.style.transform;
  pan.bingkai(30000);
  cek('pan saat auth tersembunyi (di dalam aplikasi): tidak menggambar ulang',
    pan.img.style.transform === sebelum && pan.adaRaf());
}

console.log('== Server sandbox: halaman + foto + login asli ==');
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v190-'));
  cpSync(path.join(akar, 'server.js'), path.join(dir, 'server.js'));
  cpSync(path.join(akar, 'hari-libur-skb-2026-2027.json'), path.join(dir, 'hari-libur-skb-2026-2027.json'));
  cpSync(path.join(akar, 'lib'), path.join(dir, 'lib'), { recursive: true });
  cpSync(path.join(akar, 'db'), path.join(dir, 'db'), { recursive: true });
  cpSync(path.join(akar, 'public'), path.join(dir, 'public'), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  if (existsSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json')))
    cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'),
      path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  return dir;
}
let portBerikut = 32990 + Math.floor(Math.random() * 300);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v190', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.FONNTE_MOCK_MODE; delete env.MONALISA_CONFIG_INSTANSI; delete env.MONALISA_MODE_SIMULASI;
  const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 120000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null) throw new Error('server uji mati saat start:\n' + keluaran.slice(-2000));
    try { const r = await fetch(base + '/'); if (r.ok) { await r.text(); break; } } catch (e) { /* belum siap */ }
    await tidur(400);
  }
  return { anak, base };
}
{
  const dir = buatSandbox();
  const sv = await jalankanServer(dir);
  try {
    const r = await fetch(sv.base + '/');
    const t = await r.text();
    cek('GET / 200 memuat shell v8 + kutipan + form NIP, tanpa badge contoh',
      r.status === 200 && t.includes('class="auth-v8 anim-masuk-siap"')
      && t.includes('pelayanan publik yang PASTI')
      && t.includes('id="lgUser"') && t.includes('Balai Pemasyarakatan Kelas I Jakarta Barat')
      && t.includes('Bapas Kelas I Jakarta Barat')
      && !t.includes('CONTOH PREVIEW') && !t.includes('{{INSTANSI'));
    const rf = await fetch(sv.base + '/gedung-login.jpg');
    const buf = Buffer.from(await rf.arrayBuffer());
    cek('GET /gedung-login.jpg 200 image/jpeg 164122 byte',
      rf.status === 200 && (rf.headers.get('content-type') || '').includes('image/jpeg')
      && buf.length === 164122, `${rf.status} ${rf.headers.get('content-type')} ${buf.length}B`);
    const salah = await fetch(sv.base + '/api/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nip: 'admin', username: 'admin', password: 'salah-total' }),
    });
    cek('login password salah ditolak', !salah.ok, 'status=' + salah.status);
    const benar = await fetch(sv.base + '/api/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nip: 'admin', username: 'admin', password: 'admin123' }),
    });
    const isi = await benar.json().catch(() => ({}));
    cek('login asli (seed admin) berhasil, user kembali',
      benar.ok && isi.user && isi.user.username === 'admin',
      `status=${benar.status} user=${isi.user && isi.user.username}`);
  } finally {
    sv.anak.kill('SIGTERM');
    await tidur(300);
  }
}

console.log(`\nHasil: ${lulus} PASS, ${gagal} FAIL`);
process.exit(gagal ? 1 : 0);
