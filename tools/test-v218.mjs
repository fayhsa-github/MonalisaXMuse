// Uji v2.18 — Canvas spesimen tanda tangan Profil Saya:
// halaman/modal ikut scroll saat jari menggambar di HP
// (laporan Fayhsa 19 Des 2026). Akar: touch-action:none
// sejak v2.08 hanya di style.css, campuran CSS lama/cache
// membuat browser mengambil alih geseran jadi scroll;
// tanpa touch preventDefault, tanpa overscroll-behavior,
// scroll modal tidak dikunci. Perbaikan berlapis inline +
// CSS + JS. Tanpa Playwright.
// Jalankan dari root salinan uji: node tools/test-v218.mjs
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const server = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const hitung = (s, re) => (s.match(re) || []).length;

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.18',
  hitung(app, /const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) === 1
  && app.includes("const APP_VERSION = 'v2.84';"));
cek('definisi v2.18 di arsip sesudah v2.17, sebelum Sebelum push',
  agents.indexOf('## Definisi v2.18') > agents.indexOf('## Definisi v2.17')
  && agents.indexOf('## Definisi v2.18') < agents.indexOf('## Sebelum push'));
cek('aturan hidup AGENTS: canvas TTD tidak boleh ikut scroll',
  agents.includes('TIDAK BOLEH membuat\n  halaman/modal ikut scroll'));
cek('dependensi 10 termasuk sharp v2.59', Object.keys(pkg.dependencies).length === 10 && !!pkg.dependencies.sharp);
cek('kurung CSS seimbang', hitung(css, /{/g) === hitung(css, /}/g));

console.log('== touch-action:none berlapis (inline + CSS + JS) ==');
cek('markup: pembungkus + canvas style inline touch-action/overscroll none',
  app.includes('<div class="spesimen-wrap" style="touch-action:none;overscroll-behavior:none"><canvas id="spesimenCanvas"')
  && app.includes('style="touch-action:none;overscroll-behavior:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none"'));
cek('CSS: .spesimen-wrap + .spesimen-canvas touch-action/overscroll none',
  css.includes('.spesimen-wrap{max-width:520px;touch-action:none;overscroll-behavior:none}')
  && /\.spesimen-canvas\{[^}]*touch-action:none;overscroll-behavior:none/.test(css));
cek('JS: canvas + pembungkus ditegaskan touchAction/overscroll none saat dipasang',
  app.includes("cv.style.touchAction = 'none';")
  && app.includes("cv.style.overscrollBehavior = 'none';")
  && app.includes("pembungkus.style.touchAction = 'none';")
  && app.includes("pembungkus.style.overscrollBehavior = 'none';"));

console.log('== preventDefault passive:false + pointer capture ==');
cek('touchstart/touchmove/gesturestart preventDefault passive:false di canvas',
  app.includes("cv.addEventListener('touchstart', cegahScrollSentuh, { passive: false });")
  && app.includes("cv.addEventListener('touchmove', cegahScrollSentuh, { passive: false });")
  && app.includes("cv.addEventListener('gesturestart', cegahScrollSentuh, { passive: false });")
  && app.includes('const cegahScrollSentuh = (e) => { if (e.cancelable) e.preventDefault(); };'));
cek('pointerdown/move/up/cancel passive:false + preventDefault',
  hitung(app, /cv\.addEventListener\('pointer(?:down|move|up|cancel)'/g) === 4
  && app.includes("cv.addEventListener('pointerup', berhenti, { passive: false });")
  && app.includes("cv.addEventListener('pointercancel', berhenti, { passive: false });"));
cek('setPointerCapture saat mulai + releasePointerCapture saat berhenti',
  app.includes('cv.setPointerCapture(e.pointerId)')
  && app.includes('cv.releasePointerCapture(pointerAktif)'));
cek('satu pointer aktif: jari kedua tidak melompatkan garis',
  app.includes('if (menggambar) return; // jari kedua tidak melompatkan garis')
  && app.includes('if (!menggambar || e.pointerId !== pointerAktif) return;'));
cek('goresan mulus: titik coalesced dipakai bila ada',
  app.includes('e.getCoalescedEvents()'));
cek('koordinat dari rect tiap event, dijepit ke kotak canvas',
  app.includes('const r = cv.getBoundingClientRect();')
  && app.includes('Math.min(cv.width, Math.max(0, x))')
  && app.includes('Math.min(cv.height, Math.max(0, y))'));
cek('contextmenu canvas dicegah (tekan lama tidak mengganggu)',
  app.includes("cv.addEventListener('contextmenu', (e) => e.preventDefault());"));

console.log('== Kunci scroll modal + overscroll tidak merambat ==');
cek('CSS: modal contain, root none, menggambar overflow hidden',
  css.includes('.modal{overscroll-behavior:contain}')
  && css.includes('.modal-root{overscroll-behavior:none}')
  && css.includes('.modal.spesimen-menggambar{overflow:hidden;overscroll-behavior:none}'));
cek('JS: kunci saat pointerdown, lepas + pulihkan scrollTop saat berhenti',
  app.includes("modal.classList.add('spesimen-menggambar');")
  && app.includes("modal.style.overflowY = 'hidden';")
  && app.includes("modal.classList.remove('spesimen-menggambar');")
  && app.includes('modal.scrollTop = scrollModalAwal;')
  && app.indexOf('kunciScroll();') > app.indexOf("cv.addEventListener('pointerdown'"));

console.log('== Sapuan pola sama: crop foto profil ==');
cek('crop: inline touch-action + JS + touch preventDefault passive:false',
  app.includes('<div class="crop-lingkaran" id="cropLingkaran" style="touch-action:none;overscroll-behavior:none"')
  && app.includes("el.style.touchAction = 'none';")
  && app.includes("el.addEventListener('touchstart', cegahScrollCrop, { passive: false });")
  && app.includes("el.addEventListener('touchmove', cegahScrollCrop, { passive: false });"));
cek('tidak ada canvas gambar lain: spesimen satu-satunya canvas interaktif TTD',
  hitung(app, /id="spesimenCanvas"/g) === 1
  && !app.includes('absensiCanvas') && !app.includes('ttdCanvas'));

console.log('== Fitur spesimen utuh (tanpa regresi aturan) ==');
cek('pratinjau + Bersihkan/Simpan/Hapus tetap ada',
  app.includes('class="spesimen-preview"')
  && app.includes('onclick="bersihkanCanvasSpesimen()"')
  && app.includes('onclick="simpanSpesimenTtd()"')
  && app.includes('onclick="hapusSpesimenTtd()"'));
cek('simpan/hapus hanya endpoint pemilik + PNG transparan terpangkas',
  app.includes("api('/api/profil/spesimen-ttd',\n      { method: 'PUT'")
  && app.includes("api('/api/profil/spesimen-ttd', { method: 'DELETE' })")
  && app.includes("return hasil.toDataURL('image/png');")
  && server.includes('/api/profil/spesimen-ttd'));
cek('spesimen tertempel di dokumen seperti sebelumnya',
  app.includes('ME.spesimen_ttd_url'));

console.log('== Simulasi handler canvas (vm, DOM palsu) ==');
const awalFn = app.indexOf('function pasangCanvasSpesimenV208() {');
const akhirFn = app.indexOf('function bersihkanCanvasSpesimen() {');
cek('fungsi canvas ditemukan untuk simulasi', awalFn > 0 && akhirFn > awalFn);
const goresan = [];
const handler = {};
const kelasModal = new Set();
const modal = {
  scrollTop: 120, style: {},
  classList: { add: (c) => kelasModal.add(c), remove: (c) => kelasModal.delete(c) },
};
const cv = {
  width: 640, height: 220, dataset: {}, style: {},
  parentElement: { style: {} },
  closest: (sel) => (sel === '.modal' ? modal : null),
  getContext: () => ({
    clearRect() {}, beginPath() {}, moveTo() {},
    lineTo(x, y) { goresan.push([x, y]); }, stroke() {},
  }),
  getBoundingClientRect: () => ({ left: 10, top: 20, width: 320, height: 110 }),
  addEventListener: (ev, fn, opt) => { handler[ev] = { fn, opt }; },
  setPointerCapture(id) { this.captured = id; },
  releasePointerCapture(id) { this.released = id; },
};
const sandbox = { document: { getElementById: (id) => (id === 'spesimenCanvas' ? cv : null) } };
vm.createContext(sandbox);
vm.runInContext(app.slice(awalFn, akhirFn) + '\npasangCanvasSpesimenV208();', sandbox);
cek('simulasi: style JS terpasang di canvas + pembungkus',
  cv.style.touchAction === 'none' && cv.style.overscrollBehavior === 'none'
  && cv.parentElement.style.touchAction === 'none');
cek('simulasi: touchmove passive:false dan preventDefault terpanggil',
  handler.touchmove.opt.passive === false && handler.touchstart.opt.passive === false
  && (() => { let dicegah = false; handler.touchmove.fn({ cancelable: true, preventDefault: () => { dicegah = true; } }); return dicegah; })());
const ev = (id, x, y, extra = {}) => ({ pointerId: id, clientX: x, clientY: y, preventDefault() {}, ...extra });
handler.pointerdown.fn(ev(1, 10, 20));
cek('simulasi: pointerdown mengunci scroll modal + capture pointer',
  kelasModal.has('spesimen-menggambar') && modal.style.overflowY === 'hidden' && cv.captured === 1);
modal.scrollTop = 999; // seolah halaman tetap mencoba bergeser
handler.pointermove.fn(ev(2, 170, 75)); // jari kedua: harus diabaikan
const sesudahJariKedua = goresan.length;
handler.pointermove.fn(ev(1, 170, 75, { getCoalescedEvents: () => [ev(1, 90, 47.5), ev(1, 170, 75)] }));
cek('simulasi: jari kedua diabaikan, coalesced digores, koordinat rect benar (320,110)',
  sesudahJariKedua === 1 && goresan.length === 3
  && goresan[2][0] === 320 && goresan[2][1] === 110 && cv.dataset.berisi === '1',
  JSON.stringify(goresan));
handler.pointerup.fn(ev(1, 170, 75));
cek('simulasi: pointerup melepas kunci + capture, scrollTop dipulihkan 120',
  !kelasModal.has('spesimen-menggambar') && modal.style.overflowY === ''
  && cv.released === 1 && modal.scrollTop === 120);
handler.pointerdown.fn(ev(3, 10, 20));
handler.pointercancel.fn(ev(3, 10, 20));
cek('simulasi: pointercancel juga melepas kunci scroll',
  !kelasModal.has('spesimen-menggambar') && modal.style.overflowY === '');

console.log(`\nHasil v218: ${lulus} PASS, ${gagal} FAIL`);
process.exit(gagal ? 1 : 0);
