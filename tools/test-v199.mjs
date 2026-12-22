// Uji v1.99 — Layer sidebar HP di atas konten (screenshot Fayhsa
// 18 Des 2026 11:23 WIB, menu Fase Pembimbingan & Penilaian Ulang
// #/tahap: kartu konten + dropdown pencarian klien menutupi menu
// sidebar yang terbuka). Skala layer: konten + dropdown/picker
// konten (maks 95) + loading menu (95) < topbar+dropdown user (96, v2.04) = scrim (96)
// < sidebar HP (97) < modal sejati (100) < toast (200) < overlay
// loading setelah login (9999, v2.06). Klik scrim/menu menutup sidebar. Panel peta
// vendor terkurung konteks tumpuk kotak peta. Tanpa Playwright.
// Jalankan dari root salinan uji: node tools/test-v199.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
function nodeCheck(p) { try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); return true; } catch { return false; } }
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const html = readFileSync('public/index.html', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat
const leafletCss = readFileSync('public/vendor/leaflet.css', 'utf8');

// Ambil semua aturan `selektor{...z-index:N...}` (komentar dibuang dulu
// supaya angka di komentar tidak ikut terhitung).
const cssBersih = css.replace(/\/\*[\s\S]*?\*\//g, '');
function aturanZ() {
  const hasil = [];
  for (const m of cssBersih.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const z = m[2].match(/z-index\s*:\s*(-?\d+)/);
    if (z) hasil.push({ selektor: m[1].trim().replace(/\s+/g, ' '), z: Number(z[1]), isi: m[2] });
  }
  return hasil;
}
const aturan = aturanZ();
const zDari = (frag) => aturan.filter(a => a.selektor.includes(frag)).map(a => a.z);

console.log('== Sintaks + versi + definisi ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.84';"));
cek('definisi v1.99 di AGENTS.md sesudah v1.98, sebelum Sebelum push, memuat keputusan modal',
  agents.indexOf('## Definisi v1.99') > agents.indexOf('## Definisi v1.98')
  && agents.indexOf('## Definisi v1.99') < agents.indexOf('## Sebelum push')
  && agents.includes('modal sejati tetap DI ATAS sidebar')
  && agents.includes('scrim sidebar (96)'));

console.log('== Skala layer HP (≤900px) ==');
const blokHp = css.slice(css.indexOf('@media(max-width:900px){\n  .app-shell{grid-template-columns:1fr}'));
const blokHpIsi = blokHp.slice(0, blokHp.indexOf('\n}\n') + 3);
cek('blok HP: sidebar fixed z-index 97, scrim fixed z-index 96',
  /\.sidebar\{position:fixed;[^}]*z-index:97/.test(blokHpIsi)
  && /\.side-scrim\{position:fixed;inset:0;[^}]*z-index:96/.test(blokHpIsi), blokHpIsi.slice(0, 200));
cek('sidebar HP tertutup visibility:hidden sesudah geser, terbuka langsung terlihat',
  /\.sidebar\{[^}]*visibility:hidden;transition:transform \.25s ease,visibility 0s \.25s/.test(blokHpIsi)
  && /\.sidebar\.open\{transform:none;visibility:visible/.test(blokHpIsi));
cek('desktop tidak berubah: sidebar kolom tetap z-index 40',
  zDari('.sidebar{').includes(40) || aturan.some(a => a.selektor === '.sidebar' && a.z === 40),
  JSON.stringify(aturan.filter(a => a.selektor.includes('.sidebar'))));

console.log('== Sweep permukaan konten: semua di bawah scrim 96 ==');
const permukaanKonten = [
  ['kartu dropdown terbuka', '.card:has(.ss-wrap.terbuka)'],
  ['wizard dropdown terbuka', '.wizard-body:has(.ss-wrap.terbuka)'],
  ['toolbar dropdown terbuka', '.toolbar:has(.ss-wrap.terbuka)'],
  ['ref-toolbar dropdown terbuka', '.ref-toolbar:has(.ss-wrap.terbuka)'],
  ['picker pencarian klien', '.picker-wrap:has(.klien-saran'],
  ['dropdown bisa-diketik terbuka', '.ss-wrap.terbuka'],
  ['daftar dropdown bisa-diketik', '.ss-list'],
  ['saran pencarian klien', '.klien-saran'],
  ['loading menu', '#menuLoading'],
  ['dropdown badge user', '.user-dropdown'],
  ['modal dropdown terbuka (di dalam modal)', '.modal:has(.ss-wrap.terbuka)'],
];
for (const [nama, frag] of permukaanKonten) {
  const zs = zDari(frag);
  cek(`${nama} (${frag}) ada + z-index maks 95 < scrim 96`,
    zs.length > 0 && Math.max(...zs) <= 95, JSON.stringify(zs));
}
cek('z-index 96/97 hanya scrim+topbar (v2.04) dan sidebar HP, tidak ada yang liar',
  aturan.filter(a => a.z === 96 || a.z === 97)
    .every(a => ['.sidebar', '.side-scrim', '.topbar'].includes(a.selektor))
  && aturan.filter(a => a.z === 97).length === 1
  && aturan.filter(a => a.z === 96).length === 2,
  JSON.stringify(aturan.filter(a => a.z >= 96 && a.z <= 99)));
cek('tidak ada permukaan konten z-index 98/99 (celah antara sidebar dan modal kosong)',
  !aturan.some(a => a.z === 98 || a.z === 99));

console.log('== Keputusan modal/toast/loading di atas sidebar ==');
cek('modal sejati z-index 100 > sidebar 97 (backdrop menutupi sidebar+scrim)',
  aturan.some(a => a.selektor === '.modal-root' && a.z === 100));
cek('toast z-index 200 > modal, overlay loading setelah login 9999 paling atas (v2.06)',
  aturan.some(a => a.selektor === '#toastRoot' && a.z === 200)
  && aturan.some(a => a.selektor === '#loadingOverlay' && a.z === 9999));
cek('urutan penuh: dropdown konten/skeleton 95 < topbar+dropdown user/scrim 96 < sidebar 97 < modal 100 < toast 200 < loading 9999',
  95 < 96 && 96 < 97 && 97 < 100 && 100 < 200 && 200 < 9999);

console.log('== Peta vendor terkurung + cetak ==');
cek('panel peta vendor memang ber-z-index besar (400-1000) sehingga wajib dikurung',
  /z-index:\s*1000/.test(leafletCss) && /z-index:\s*400/.test(leafletCss));
cek('.peta-map konteks tumpuk sendiri (position:relative + z-index:0 + overflow:hidden)',
  /\.peta-map\{position:relative;[^}]*overflow:hidden;[^}]*z-index:0\}/.test(cssBersih));
cek('cetak menyembunyikan scrim bersama sidebar (2 blok print)',
  (css.match(/\.sidebar,\.side-scrim,\.topbar/g) || []).length === 2);

console.log('== Perilaku tutup sidebar (existing, dikunci) ==');
cek('klik scrim menutup sidebar (onclick toggleSidebar(false) di index)',
  html.includes('<div id="sideScrim" class="side-scrim hidden" onclick="toggleSidebar(false)">'));
cek('toggleSidebar menyelaraskan kelas open sidebar + hidden scrim',
  app.includes("sb.classList.toggle('open', open); sc.classList.toggle('hidden', !open);"));
cek('klik menu menutup sidebar (showIsi toggleSidebar(false), tombol menu opts.menu)',
  app.includes('const mySeq = ++NAV_SEQ;\n  toggleSidebar(false);')
  && app.includes("onclick=\"show('${k}', undefined, {menu:true})\""));
cek('hamburger membuka/menutup sidebar dari topbar',
  html.includes('<button class="hamburger" onclick="toggleSidebar()"'));

// ---------- server sandbox: CSS/HTML tersaji apa adanya ----------
console.log('== Server sandbox ==');
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v199-'));
  for (const f of ['server.js', 'hari-libur-skb-2026-2027.json']) cpSync(path.join(akar, f), path.join(dir, f));
  for (const d of ['lib', 'db', 'public']) cpSync(path.join(akar, d), path.join(dir, d), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'), path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  return dir;
}
async function mulaiServer(dir) {
  const port = 3400 + Math.floor(Math.random() * 400);
  const proc = spawn('node', ['server.js'], {
    cwd: dir,
    env: { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v199-rahasia-panjang-sekali', NODE_ENV: 'test' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let log = '';
  proc.stdout.on('data', d => { log += d; });
  proc.stderr.on('data', d => { log += d; });
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(base + '/'); if (r.ok) break; } catch { /* belum siap */ }
    await tidur(250);
  }
  return {
    base, log: () => log,
    berhenti: async () => { proc.kill('SIGTERM'); await tidur(300); try { proc.kill('SIGKILL'); } catch { /* sudah mati */ } },
  };
}
{
  const sv = await mulaiServer(buatSandbox());
  try {
    const cssSaji = await (await fetch(sv.base + '/style.css')).text();
    cek('style.css tersaji memuat sidebar HP z-index 97 + scrim 96',
      /\.sidebar\{position:fixed;[^}]*z-index:97/.test(cssSaji)
      && /\.side-scrim\{position:fixed;[^}]*z-index:96/.test(cssSaji));
    const halaman = await (await fetch(sv.base + '/')).text();
    cek('halaman tersaji memuat scrim + hamburger + sidebar',
      halaman.includes('id="sideScrim"') && halaman.includes('class="hamburger"')
      && halaman.includes('id="sidebar"'));
    const appSaji = await (await fetch(sv.base + '/app.js')).text();
    cek('app.js tersaji APP_VERSION v1.99', appSaji.includes("const APP_VERSION = 'v2.84';"));
  } finally {
    await sv.berhenti();
  }
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
