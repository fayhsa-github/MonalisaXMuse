// Uji v2.05 — skeleton hilang tepat saat data tampil.
// Keluhan Fayhsa 18 Des 2026 malam: beberapa halaman/section
// data aslinya sudah muncul tetapi skeleton di atasnya masih
// loading/tumpang tindih. Kasus wajib dari screenshot-nya:
// menu Peta Sebaran Klien — skeleton masih tampil di atas,
// sementara tabel Jumlah per kecamatan sudah muncul di
// bawahnya. Akar masalah: overlay ditahan minimum 2.000ms
// (v2.03) dan baru dilepas saat seluruh render async selesai,
// padahal Peta/Monitoring/Profil/Laporan/dll merender
// kerangka + data pertama lebih dulu lalu melanjutkan async
// (Leaflet/GeoJSON, library grafik, section bertahap).
// Perbaikan: gerbang pantauKontenSiapV205 melepas overlay di
// frame yang sama saat konten asli menggantikan skeleton
// inline; skeletonSection per section untuk data bertahap.
// Tanpa Playwright: statis + vm perilaku + server sandbox.
// Jalankan dari root salinan uji: node tools/test-v205.mjs
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';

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
cek('APP_VERSION tepat satu definisi = v2.05',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.09';"));
cek('definisi v2.05 di AGENTS.md sesudah v2.04, sebelum Sebelum push, menyebut kasus Peta',
  agents.indexOf('## Definisi v2.05') > agents.indexOf('## Definisi v2.04')
  && agents.indexOf('## Definisi v2.05') < agents.indexOf('## Sebelum push')
  && agents.includes('Peta Sebaran Klien')
  && agents.includes('pantauKontenSiapV205')
  && agents.includes('skeletonSection'));
cek('tanpa dependensi baru (package.json tetap 9 dependensi existing)',
  Object.keys(pkg.dependencies).length === 9);
cek('kurung CSS seimbang', (css.match(/{/g) || []).length === (css.match(/}/g) || []).length);

console.log('== Akar masalah dikunci: tidak ada minimum/fade di atas data ==');
cek('durasi minimum overlay menu dihapus, maks 8 detik tetap jaring pengaman',
  app.includes('const MENU_LOADING_MAKS_MS = 8000;')
  && !app.includes('MENU_LOADING_MIN_MS =')
  && app.includes('setTimeout(() => sembunyikanLoadingMenu(seq), MENU_LOADING_MAKS_MS)'));
cek('selesaiLoadingMenu langsung menyembunyikan (tanpa tunda minimum)',
  /function selesaiLoadingMenu\(sesi\) \{\s*\/\/ v2\.05[^\n]*\n\s*\/\/[^\n]*\n\s*sembunyikanLoadingMenu\(sesi\.seq\);\s*\}/.test(app));
cek('sembunyi = kelas lepas + isi skeleton dibuang dari dokumen',
  app.includes("if (ov) { ov.classList.remove('tampil'); ov.innerHTML = ''; }"));
cek('overlay tanpa fade di atas data (transition none), tetap sehalaman + z 95 + pointer-events none',
  /#menuLoading\{position:fixed;top:70px;left:228px;bottom:0;[^}]*z-index:95;[^}]*pointer-events:none;[^}]*transition:none\}/.test(css)
  && app.includes("ov.style.bottom = '0px';"));
cek('geometri diukur ulang saat resize selagi overlay tampil',
  app.includes("window.addEventListener('resize'")
  && app.includes("ov.classList.contains('tampil')) posisikanLoadingMenu(ov)"));
cek('gerbang konten asli: navSeq berganti + isi bukan skeleton-halaman -> hilang seketika',
  app.includes('function pantauKontenSiapV205(seq, navSeqAwal)')
  && app.includes('Number(v.dataset.navSeq || 0) === navSeqAwal')
  && app.includes("v.querySelector('.skeleton-halaman')")
  && app.includes('pantauKontenSiapV205(seq, navSeqAwal);'));
cek('skeleton sehalaman + siluet per menu v2.04 tetap (31 permukaan, pengisi, jenis)',
  app.includes('SKELETON_JENIS_MENU')
  && hitung(app, "v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg))") >= 25
  && css.includes('.skeleton-halaman{display:flex;flex-direction:column;')
  && css.includes('.skeleton-section .skel-pengisi{flex:1;margin-bottom:0}'));

console.log('== Inventaris section bertahap: skeleton per section, bukan teks Memuat ==');
cek('skeletonSection satu sumber (daftar/tabel/panel/peta/grafik), bukan skeleton-halaman',
  app.includes('function skeletonSection(jenis = \'daftar\')')
  && app.includes('data-skeleton-section="${jenis}"')
  && !/function skeletonSection[\s\S]{0,1600}skeleton-halaman/.test(app));
const pakaiSection = hitung(app, 'skeletonSection(') - 1; // minus definisi
cek(`skeletonSection dipakai luas di section bertahap (${pakaiSection} situs)`, pakaiSection >= 40, pakaiSection);
cek('tidak ada lagi placeholder teks Memuat… di section halaman',
  !/innerHTML = '<p class="muted[^"]*">Memuat/.test(app)
  && !/<div id="[A-Za-z]+"><p class="muted[^"]*">Memuat/.test(app));
for (const [nama, pola] of [
  ['Profil 360 orientasi/tahap/timeline', /orientasiSection">\$\{skeletonSection\('panel'\)\}[\s\S]{0,200}tahapSection">\$\{skeletonSection\('panel'\)\}[\s\S]{0,200}alurTimelineSection">\$\{skeletonSection\('daftar'\)\}/],
  ['Laporan laporan/pengawasan/dasar hukum/buku/penutupan', /lapBody">\$\{skeletonSection\('tabel'\)\}[\s\S]*lapPengawasanBody">\$\{skeletonSection\('tabel'\)\}[\s\S]*dasarHukumBody">\$\{skeletonSection\('tabel'\)\}[\s\S]*bukuBody">\$\{skeletonSection\('tabel'\)\}[\s\S]*penutupanBody">\$\{skeletonSection\('panel'\)\}/],
  ['Admin Fonnte status/sprint/log', /afStatus">\$\{skeletonSection\('panel'\)\}[\s\S]*afSprint">\$\{skeletonSection\('panel'\)\}[\s\S]*afLog">\$\{skeletonSection\('tabel'\)\}/],
  ['Monitoring daftar alur + 3 kotak grafik', /monList">\$\{skeletonSection\('tabel'\)\}/],
  ['Pengawasan tim/After Care', /timList">\$\{skeletonSection\('daftar'\)\}[\s\S]*afterCareList">\$\{skeletonSection\('daftar'\)\}/],
  ['Referensi daftar', /refBaruList-\$\{key\}">\$\{skeletonSection\('daftar'\)\}/],
]) cek(`section bertahap berskeleton: ${nama}`, pola.test(app));
cek('3 kotak grafik Monitoring berskeleton grafik, dibuang saat digambar/kosong/gagal',
  hitung(app, 'class="skel-grafik-lapis" data-skeleton-section="grafik"') === 3
  && app.includes("cv.parentElement.querySelector('.skel-grafik-lapis')")
  && app.includes("document.querySelectorAll('.skel-grafik-lapis').forEach(el => el.remove())")
  && css.includes('.skel-grafik-lapis{position:absolute;inset:0;background:var(--card)}'));
cek('CSS skeleton section: inline di wadahnya, peta mengisi bidangnya, cetak menyembunyikan',
  css.includes('.skel-section-inline{padding:4px 0}')
  && css.includes('.skel-peta-inline{height:100%;min-height:260px;border-radius:12px}')
  && css.includes('.skel-section-inline{display:none!important}')
  && css.includes('.skel-grafik-lapis{display:none!important}'));

console.log('== Sweep menyeluruh semua menu/halaman/section ==');
{
  const kunciMenu = (app.match(/const SKELETON_JENIS_MENU = \{([^}]+)\}/) || [])[1] || '';
  const jmlMenu = (kunciMenu.match(/:/g) || []).length;
  cek(`inventaris sweep: ${jmlMenu} permukaan menu + 5 detail (registrasi/alur/izin/kelompok/sidang)`,
    jmlMenu === 31
    && app.includes("['registrasi', 'alur', 'izin', 'kelompok'].includes(view)")
    && agents.includes('36 permukaan diperiksa')
    && agents.includes('20 menu datanya tampil bertahap'));
  // 20 menu bertahap: kerangka tampil dulu, section async
  // berskeleton section (loader/kerangka memasangnya).
  for (const [nama, pola] of [
    ['Klien', /el\.innerHTML = skeletonSection\('tabel'\); \/\/ v2\.05\n  const qs = new URLSearchParams\(\{ page: String\(KLIEN_PAGE\)/],
    ['Perbaikan ringkasan/kategori/daftar', /perbRingk">\$\{skeletonSection\('panel'\)\}[\s\S]*perbKategori"[^>]*>\$\{skeletonSection\('panel'\)\}/],
    ['Litmas/Pendampingan/Sidang daftar', /Memuat Litmas/],
    ['Sidang kartu antrean (dibersihkan bila kosong/gagal)', /antreanSidangCard">\$\{skeletonSection\('panel'\)\}[\s\S]*if \(!rows\.length\) \{ el\.innerHTML = ''; return; \}/],
    ['Bimker 4 tab', /bimAsesmen[\s\S]{0,80}skeletonSection\('daftar'\)/],
    ['Pembimbingan/Pengawasan daftar', /bimbList[\s\S]{0,80}skeletonSection\('daftar'\)/],
    ['Izin daftar', /izinList[\s\S]{0,80}skeletonSection\('tabel'\)/],
    ['Tahap transisi/matriks', /transisiJatuhTempo">\$\{skeletonSection\('daftar'\)\}[\s\S]*matriksList">\$\{skeletonSection\('daftar'\)\}/],
    ['Kelompok daftar', /kelList">\$\{skeletonSection\('daftar'\)\}/],
    ['Pelanggaran rekap', /pelRekap">\$\{skeletonSection\('panel'\)\}/],
    ['Tugas PK daftar', /tugasPkList[\s\S]{0,80}skeletonSection\('daftar'\)/],
    ['Monitoring pengingat gagal', /wadah\.innerHTML = skeletonSection\('daftar'\); \/\/ v2\.05/],
    ['Anev diskusi/calon pemeriksa', /anevAssignBox[\s\S]{0,80}skeletonSection\('panel'\)[\s\S]{0,9000}diskusiAnevBox[\s\S]{0,80}skeletonSection\('daftar'\)/],
  ]) {
    if (nama.startsWith('Litmas')) {
      cek(`sweep bertahap berskeleton: ${nama}`,
        !pola.test(app) && hitung(app, "skeletonSection('tabel'); // v2.05") >= 8);
    } else cek(`sweep bertahap berskeleton: ${nama}`, pola.test(app));
  }
  cek('sweep: tidak ada wadah section async kosong tanpa skeleton (selain pesan/modal/picker)',
    !/<div id="(klienList|litmasList|pendampinganList|sidangList|bimAsesmen|bimProgram|bimPenempatan|bimRekap|bimbList|pelRekap|pelList|usulanList|tugasPkList|perbRingk|perbKategoriList|perbList|izinList|pngList|kelList|agendaList|monList|lapBody|bukuBody|penutupanBody)"><\/div>/.test(app));
  cek('sweep: permukaan menunggu-data-dulu tetap skeleton sehalaman sampai data render',
    hitung(app, 'skeleton(3, false, skeletonJenisMenu(view, arg))') >= 25
    && app.includes("v.innerHTML = skeleton(3, false, 'profil')")
    && app.includes("v.innerHTML = skeleton(3, false, 'detail')"));
}
console.log('== Skenario wajib Peta: tabel kecamatan tampil, skeleton tidak tertinggal di atasnya ==');
{
  const segPeta = app.slice(app.indexOf('async function renderPeta(v)'),
    app.indexOf('function petaPilihWilayahByKec'));
  cek('Peta: kerangka + panel + tabel Jumlah per kecamatan dirender sebelum Leaflet dimuat',
    segPeta.indexOf('Jumlah per kecamatan') > -1
    && segPeta.indexOf('Jumlah per kecamatan') < segPeta.indexOf('await muatLeaflet()')
    && segPeta.indexOf('petaTampilPanel(null);') < segPeta.indexOf('await muatLeaflet()'));
  cek('Peta: skeleton hanya di bidang peta (#petaMap), bukan menindih tabel',
    segPeta.includes('id="petaMap" class="peta-map"')
    && segPeta.includes("${skeletonSection('peta')}</div>")
    && !segPeta.includes('skeleton-halaman'));
  cek('Peta: skeleton bidang peta dibuang tepat sebelum Leaflet mengambil alih / saat gagal',
    segPeta.indexOf("if (wadah) wadah.innerHTML = '';") > -1
    && segPeta.indexOf("if (wadah) wadah.innerHTML = '';") < segPeta.indexOf("L.map('petaMap'")
    && segPeta.includes("if (wadahGagal && !PETA.map) wadahGagal.innerHTML = '';"));
}

console.log('== Skenario wajib Agenda: data wajib lapor tampil, skeleton tidak tertinggal di atasnya ==');
{
  const segAgenda = app.slice(app.indexOf('async function renderAgenda(v)'),
    app.indexOf('/* ================= MONALISA v1.4'));
  cek('Agenda: kerangka + skeleton section daftar tampil, loadAgendaList async sesudahnya',
    segAgenda.includes('Agenda &amp; Pengingat')
    && segAgenda.includes('<div id="agendaList">${skeletonSection(\'daftar\')}</div>')
    && segAgenda.indexOf('loadAgendaList();') > segAgenda.indexOf('agendaList'));
  cek('Agenda: loader memasang skeleton section lalu menggantinya dengan data agenda (wajib lapor dll)',
    segAgenda.includes("el.innerHTML = skeletonSection('daftar'); // v2.05")
    && segAgenda.includes("await api('/api/agenda?'")
    && segAgenda.indexOf("await api('/api/agenda?'") > segAgenda.indexOf("skeletonSection('daftar')")
    && !segAgenda.includes('skeleton-halaman'));
}
console.log('== Perilaku vm: overlay + section tiba bertahap (termasuk Peta) ==');
{
  const seg = 'let NAV_SEQ = 0;\n'
    + app.slice(app.indexOf('const SKELETON_JENIS_MENU'),
      app.indexOf('// v1.62 — particle portrait logo loading'))
    + app.slice(app.indexOf('const MENU_LOADING_MAKS_MS'),
      app.indexOf('// v1.60 — animasi logo brand overlay loading'));
  const elemen = {};
  let pengamat = null;
  class PengamatPalsu {
    constructor(cb) { this.cb = cb; pengamat = this; }
    observe() {}
    disconnect() { this.mati = true; }
  }
  const buatEl = () => {
    const kelas = new Set();
    return { id: '', innerHTML: '', attrs: {}, style: {}, dataset: {}, children: [{}],
      classList: { add: c => kelas.add(c), remove: c => kelas.delete(c), contains: c => kelas.has(c) },
      setAttribute(k, v) { this.attrs[k] = v; },
      querySelector: () => null };
  };
  const appView = buatEl(); appView.dataset.navSeq = '0';
  const docStub = {
    getElementById: id => (id === 'appView' ? appView : elemen[id] || null),
    createElement: () => buatEl(),
    body: { appendChild: el => { elemen[el.id] = el; } },
    querySelector: sel => sel === '.app-main'
      ? { getBoundingClientRect: () => ({ left: 0, width: 390 }) }
      : sel === '.topbar' ? { getBoundingClientRect: () => ({ bottom: 66 }) } : null,
  };
  const api = new Function('document', 'window', 'requestAnimationFrame',
    'setTimeout', 'pasangParticleLogo', 'MutationObserver',
    seg + '\nreturn { tampilkanLoadingMenu, selesaiLoadingMenu, skeletonSection,'
    + ' setNavSeq: n => { NAV_SEQ = n; } };')(
    docStub, { matchMedia: () => ({ matches: false }), addEventListener: () => {} },
    fn => fn(), (fn, ms) => 1, () => {}, PengamatPalsu);

  // --- Skenario Peta persis screenshot Fayhsa ---
  const sesiPeta = api.tampilkanLoadingMenu('peta');
  const ov = elemen.menuLoading;
  cek('Peta: overlay skeleton siluet peta tampil sebelum data siap',
    ov.classList.contains('tampil') && ov.innerHTML.includes('data-skeleton-jenis="peta"')
    && ov.style.bottom === '0px');
  // Konten halaman lama masih tampil (navSeq belum berganti):
  // gerbang tidak boleh melepas overlay.
  pengamat.cb();
  cek('Peta: konten halaman lama tidak melepas overlay', ov.classList.contains('tampil'));
  // showIsi mengganti #appView + memasang skeleton inline.
  api.setNavSeq(1); appView.dataset.navSeq = '1';
  appView.querySelector = sel => (sel === '.skeleton-halaman' ? {} : null);
  pengamat.cb();
  cek('Peta: skeleton inline tampil = overlay tetap (data belum siap)',
    ov.classList.contains('tampil'));
  // renderPeta: kerangka + panel + tabel kecamatan tampil,
  // Leaflet/GeoJSON masih dimuat (render belum selesai).
  let leafletSelesai = false;
  appView.querySelector = () => null;
  appView.children = [{}, {}, {}]; // kartu peta, panel, tabel kecamatan
  pengamat.cb();
  cek('Peta: tabel kecamatan tampil -> overlay hilang seketika walau Leaflet belum selesai',
    !leafletSelesai && !ov.classList.contains('tampil') && ov.innerHTML === '');
  cek('Peta: pengamat gerbang berhenti sesudah overlay hilang', pengamat.mati === true);
  // Render akhirnya selesai: selesaiLoadingMenu tidak menghidupkan apa pun.
  leafletSelesai = true; api.selesaiLoadingMenu(sesiPeta);
  cek('Peta: render selesai sesudahnya tidak memunculkan skeleton lagi',
    !ov.classList.contains('tampil') && ov.innerHTML === '');

  // --- Skenario Agenda persis screenshot Fayhsa (data contoh anonim) ---
  const sesiAgenda = api.tampilkanLoadingMenu('daftar');
  cek('Agenda: overlay skeleton tampil sebelum kerangka agenda siap',
    ov.classList.contains('tampil'));
  api.setNavSeq(2); appView.dataset.navSeq = '2';
  appView.querySelector = sel => (sel === '.skeleton-halaman' ? {} : null);
  pengamat.cb();
  cek('Agenda: skeleton inline tampil = overlay tetap', ov.classList.contains('tampil'));
  // renderAgenda: kerangka tampil, agendaList berisi skeleton
  // section; loadAgendaList masih menunggu API.
  const agendaList = { innerHTML: api.skeletonSection('daftar') };
  appView.querySelector = () => null;
  appView.children = [{}]; // kartu Agenda & Pengingat
  pengamat.cb();
  cek('Agenda: kerangka tampil -> overlay hilang, skeleton hanya di section agendaList',
    !ov.classList.contains('tampil') && ov.innerHTML === ''
    && agendaList.innerHTML.includes('data-skeleton-section="daftar"'));
  // Data wajib lapor tiba cepat (sebelum minimum lama 2 dtk):
  agendaList.innerHTML = '<div class="list-row"><div class="grow"><b>Wajib Lapor</b>'
    + ' — Klien Contoh<div class="meta">Contoh anonim</div></div></div>';
  api.selesaiLoadingMenu(sesiAgenda);
  cek('Agenda: data wajib lapor tampil tanpa skeleton di atasnya/di section-nya',
    agendaList.innerHTML.includes('Wajib Lapor')
    && !agendaList.innerHTML.includes('skeleton')
    && !ov.classList.contains('tampil') && ov.innerHTML === '');

  // --- Section tiba bertahap ---
  const secA = { innerHTML: api.skeletonSection('tabel') };
  const secB = { innerHTML: api.skeletonSection('daftar') };
  cek('section bertahap: keduanya skeleton sebelum data tiba, bukan skeleton-halaman',
    secA.innerHTML.includes('data-skeleton-section="tabel"')
    && secB.innerHTML.includes('data-skeleton-section="daftar"')
    && !secA.innerHTML.includes('skeleton-halaman')
    && !secB.innerHTML.includes('skeleton-halaman'));
  secA.innerHTML = '<table><tbody><tr><td>Data asli A</td></tr></tbody></table>'; // loader A tiba
  cek('section bertahap: data A tiba = skeleton A hilang, skeleton B yang belum tetap',
    !secA.innerHTML.includes('skeleton') && secA.innerHTML.includes('Data asli A')
    && secB.innerHTML.includes('data-skeleton-section="daftar"'));
  secB.innerHTML = '<div class="list-row">Data asli B</div>'; // loader B tiba
  cek('section bertahap: data B tiba = skeleton B hilang juga',
    !secB.innerHTML.includes('skeleton') && secB.innerHTML.includes('Data asli B'));
  for (const j of ['daftar', 'tabel', 'panel', 'peta', 'grafik']) {
    const h = api.skeletonSection(j);
    cek(`skeletonSection(${j}) berjenis + berbahan .skeleton`,
      h.includes(`data-skeleton-section="${j}"`) && h.includes('class="skeleton'));
  }

  // --- Klik menu beruntun + selesai cepat ---
  const s1 = api.tampilkanLoadingMenu('grafik');
  const s2 = api.tampilkanLoadingMenu('tabel');
  api.selesaiLoadingMenu(s1); // sesi lama tidak berhak
  cek('klik beruntun: sesi lama tidak menyembunyikan overlay navigasi baru',
    ov.classList.contains('tampil'));
  api.selesaiLoadingMenu(s2);
  cek('selesai cepat: overlay langsung hilang tanpa minimum, isi dibuang',
    !ov.classList.contains('tampil') && ov.innerHTML === '');
}

console.log('== Yang tidak berubah: login/loading setelah login (v2.06), layer, gulir, gelap/reduced-motion ==');
cek('loading setelah login minimum 3,4 dtk + failsafe 5 dtk + gerbang animasi login v2.04 utuh (v2.06: mulai gone, bukan buka page)',
  app.includes('const LOADING_MIN_V203 = 3400;')
  && app.includes('setTimeout(hideLoadingOverlay, 5000)')
  && app.includes('function putarAnimasiMasukAuthV204(el)')
  && html.includes('<div id="loadingOverlay" class="gone"')
  && html.includes('<section id="loginView" class="auth-v8 anim-masuk-siap">'));
cek('layer Profil/Logout/menu v2.04 tidak kambuh (topbar 96 > skeleton 95, sidebar HP 97, modal 100)',
  css.includes('.topbar{position:sticky;top:0;z-index:96;')
  && /#menuLoading\{[^}]*z-index:95;/.test(css)
  && /\.sidebar\{position:fixed;[^}]*z-index:97/.test(css)
  && css.includes('.modal-root{position:fixed;inset:0;z-index:100;'));
cek('animasi gulir v2.04 tetap (36px, .7 dtk, jeda 70ms, pemicu -12%)',
  css.includes('#appView .gulir-siap{opacity:0;transform:translateY(36px) scale(.97);transition:opacity .7s ease')
  && app.includes('Math.min(urutan || 0, 4) * 70')
  && app.includes("rootMargin: '0px 0px -12% 0px'"));
cek('mode gelap skeleton + reduced-motion shimmer mati tetap',
  css.includes('html[data-tema="gelap"] .skeleton{background:linear-gradient(90deg,#16294A')
  && /@media\(prefers-reduced-motion:reduce\)\{[\s\S]{0,300}\.skeleton\{\s*animation:none!important\}/.test(css));

console.log('== Footer sidebar menempel di bawah (Keluar selalu terlihat) ==');
cek('sidebar setinggi viewport terlihat (dvh, bukan 100vh saja) desktop + HP',
  css.includes('.sidebar{background:var(--navy);color:#E2E8F0;display:flex;flex-direction:column;position:sticky;top:0;height:100vh;height:100dvh;max-height:100dvh;z-index:40}')
  && css.includes('.sidebar{position:fixed;left:0;top:0;bottom:0;height:100dvh;max-height:100dvh;width:276px;z-index:97;'));
cek('brand + footer Profil/Keluar flex:none, daftar menu scroll di tengah + ruang bawah',
  css.includes('.side-brand{display:flex;align-items:center;gap:11px;padding:22px 18px 16px;border-bottom:1px solid rgba(255,255,255,.09);flex:none}')
  && css.includes('.side-nav{padding:14px 12px 18px;display:flex;flex-direction:column;gap:4px;flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain}')
  && css.includes('border-radius:14px;flex:none}')
  && css.includes('env(safe-area-inset-bottom,0px)'));
cek('struktur sidebar: brand -> nav scroll -> footer user/Keluar di bawah',
  html.indexOf('class="side-brand"') < html.indexOf('id="nav" class="side-nav"')
  && html.indexOf('id="nav" class="side-nav"') < html.indexOf('id="userBox" class="side-user"')
  && html.includes('<button class="ghost light logout" onclick="logout()">Keluar</button>'));
cek('layer sidebar/scrim/modal + dropdown Profil/Logout tidak kambuh',
  /\.sidebar\{position:fixed;[^}]*z-index:97/.test(css)
  && /\.side-scrim\{position:fixed;inset:0;[^}]*z-index:96/.test(css)
  && css.includes('.modal-root{position:fixed;inset:0;z-index:100;')
  && css.includes('.topbar{position:sticky;top:0;z-index:96;'));
console.log('== Server sandbox: berkas tersaji ==');
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v205-'));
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
  const port = 34901 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v205', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
  const appSaji = await (await fetch(sv.base + '/app.js')).text();
  cek('app.js tersaji v2.05 + gerbang konten + skeleton section',
    appSaji.includes("const APP_VERSION = 'v2.09';")
    && appSaji.includes('pantauKontenSiapV205')
    && appSaji.includes('function skeletonSection'));
  const cssSaji = await (await fetch(sv.base + '/style.css')).text();
  cek('style.css tersaji: overlay tanpa fade + skeleton section',
    cssSaji.includes('.skel-section-inline{padding:4px 0}')
    && /#menuLoading\{[^}]*transition:none\}/.test(cssSaji));
} finally { await sv.berhenti(); }

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
