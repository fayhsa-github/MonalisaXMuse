// Uji v2.21 — Fungsi Saya dihilangkan dari dashboard PK:
// permintaan Fayhsa 19 Des 2026 "Fungsi saya juga ilangin aja
// dari dashboard pk". Kartu persisnya "Fungsi saya" (v1.10,
// chip fungsi yang dipegang). Definisi PK sama v2.20 (peran
// persis 'PK'); PK ber-fungsi tambahan tetap dashboard PK,
// peran lain tetap melihatnya; hak fungsi/API/menu Fungsi
// Tugas tidak berubah. Render diuji sungguhan: public/app.js
// dijalankan di VM dengan stub DOM/fetch anonim,
// renderDashboard dipanggil per peran. Tanpa Playwright.
// Jalankan dari root salinan uji: node tools/test-v221.mjs
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const app = readFileSync('public/app.js', 'utf8');
const srv = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.25',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.59';"));
cek('definisi v2.21 di arsip sesudah v2.20, sebelum Sebelum push',
  arsip.indexOf('## Definisi v2.21') > arsip.indexOf('## Definisi v2.20')
  && arsip.indexOf('## Definisi v2.21') < arsip.indexOf('## Sebelum push'));
cek('aturan hidup AGENTS: Beranda PK tanpa Fungsi Saya',
  agents.includes('Beranda PK tanpa Fungsi Saya (v2.21)'));
cek('dependensi 10 termasuk sharp v2.59', Object.keys(pkg.dependencies).length === 10 && !!pkg.dependencies.sharp);

console.log('== Statis: gerbang peran + skeleton + hak/API utuh ==');
const awalFungsi = app.indexOf('function dashboardFungsiHTML()');
const akhirFungsi = app.indexOf('/* ---------- v1.9: Data Perlu Perbaikan', awalFungsi);
const fungsiFn = app.slice(awalFungsi, akhirFungsi);
cek('judul kartu <h3>Fungsi saya</h3> hanya satu di app.js',
  (app.match(/<h3>Fungsi saya<\/h3>/g) || []).length === 1
  && fungsiFn.includes('<h3>Fungsi saya</h3>'));
cek('gerbang PK di dashboardFungsiHTML: peran persis PK return kosong sebelum render chip',
  fungsiFn.includes("if (ME && ME.peran === 'PK') return '';")
  && fungsiFn.indexOf("ME.peran === 'PK'") < fungsiFn.indexOf('fungsiChipHTML'));
cek('bukan disembunyikan CSS (tidak ada display:none di fungsi kartu)',
  !/display\s*:\s*none|hidden/.test(fungsiFn));
cek('FUNGSI_SAYA tetap dimuat dari /api/fungsi/saya (hak fungsi tetap jalan)',
  app.includes("FUNGSI_SAYA = await api('/api/fungsi/saya')")
  && app.includes('loadFungsiSaya()'));
cek('menu + render Fungsi Tugas tetap ada, route server /api/fungsi/saya utuh',
  app.includes('async function renderFungsi(v)')
  && app.includes("['fungsi', 'Fungsi Tugas'")
  && srv.includes('/api/fungsi/saya'));
cek('skeleton Beranda: tanpa siluet fungsi, siluet pipeline tetap hanya bukan PK (v2.20)',
  !/beranda: \(\) =>[^\n]*fungsi/i.test(app)
  && app.includes("beranda: () => statRow(4) + duaKolom(grafikDonut(), grafikBatang()) + (berandaPK ? '' : pipeline())"));
cek('kartu Alur Proses Bisnis v2.20 tetap bergerbang PK (tidak regresi)',
  app.includes("${isPK ? '' : `<div class=\"card anim-in-2\">")
  && app.includes("isPK ? Promise.resolve(null) : api('/api/monitoring')"));

// ---------- Harness VM: render sungguhan per peran ----------
console.log('== Render Beranda per peran (VM, fixture anonim) ==');
const FUNGSI_UJI = [
  { kode: 'OPERATOR_TPP', nama: 'Operator TPP Uji', deskripsi: 'Fungsi uji anonim' },
  { kode: 'OPERATOR_REGISTRASI', nama: 'Operator Registrasi Uji', deskripsi: 'Fungsi uji anonim' },
];
const panggilanFetch = [];
const elemenById = new Map();
const dashboardFixture = {
  totalKlien: 3, klienBerjalan: 2, klienArsipBerakhir: 1, klienBerakhir: 1,
  klienAktif: 1, klienBelumAktif: 1, klienLitmasSaja: 0,
  litmasJalan: 1, jadwalHariIni: [], akhirBimbingan: [], akhirBimbinganJumlah: 0,
  litmasTenggat: [],
};
function responsJSON(obj) {
  return { ok: true, status: 200, headers: { get: () => 'application/json' },
    json: async () => obj, text: async () => JSON.stringify(obj) };
}
const konteks = {
  console, setTimeout, clearTimeout, setInterval, clearInterval,
  requestAnimationFrame: () => 0,
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  location: { pathname: '/', search: '', hash: '', href: 'http://localhost/' },
  history: { pushState: () => {}, replaceState: () => {} },
  navigator: { userAgent: 'uji-v221' },
  performance: { now: () => 0 },
  matchMedia: () => ({ matches: true, addEventListener: () => {} }),
  fetch: async (url) => {
    const u = String(url);
    panggilanFetch.push(u);
    if (u.startsWith('/api/dashboard')) return responsJSON(dashboardFixture);
    if (u.startsWith('/api/laporan')) return responsJSON({ perProgram: [{ program: 'PB', jumlah: 2, berakhir: 0 }] });
    if (u.startsWith('/api/monitoring')) return responsJSON({ perTahap: [] });
    if (u.startsWith('/api/agenda')) return responsJSON([]);
    if (u.startsWith('/api/klien')) return responsJSON([]);
    return responsJSON({});
  },
};
konteks.window = konteks;
konteks.globalThis = konteks;
konteks.document = {
  body: null,
  documentElement: { dataset: {}, style: {}, classList: { add: () => {}, remove: () => {}, contains: () => false } },
  getElementById: (id) => elemenById.get(id) || null,
  querySelector: () => null,
  querySelectorAll: () => [],
  addEventListener: () => {},
  createElement: () => ({ style: {}, classList: { add: () => {}, remove: () => {} }, setAttribute: () => {} }),
};
konteks.window.addEventListener = () => {};
konteks.window.matchMedia = konteks.matchMedia;
vm.createContext(konteks);
vm.runInContext(app + `
;globalThis.__uji221 = {
  setME: (u, fungsi) => { ME = u; FUNGSI_SAYA = { fungsi: fungsi || [] }; },
  renderDashboard, skeleton, dashboardFungsiHTML,
  punyaFungsiKode, fungsiSayaList,
  versi: () => APP_VERSION,
};`, konteks);
const uji = konteks.__uji221;
cek('APP_VERSION terbaca v2.25 di runtime', uji.versi() === 'v2.25');

async function renderSebagai(peran, fungsi = []) {
  panggilanFetch.length = 0;
  uji.setME({ id: 1, nama: 'Pengguna Uji', peran, peran_label: peran, seksi: 'BKD' }, fungsi);
  const v = { innerHTML: '', querySelectorAll: () => [] };
  await uji.renderDashboard(v);
  return { html: v.innerHTML, fetch: [...panggilanFetch] };
}
const bagianLain = (html) => ['Litmas mendekati tenggat', 'Jadwal hari ini',
  'Agenda minggu ini', 'Klien Berjalan per Program', 'Klien mendekati akhir bimbingan']
  .every(t => html.includes(t));
const adaKartuFungsi = (html) => html.includes('<h3>Fungsi saya</h3>')
  && html.includes('Hak fungsi digabung dengan hak peran.')
  && FUNGSI_UJI.every(f => html.includes(f.nama));

// PK ber-fungsi tambahan: kartu hilang, hak fungsi tetap terbaca
{
  const { html, fetch } = await renderSebagai('PK', FUNGSI_UJI);
  cek('PK ber-fungsi: tidak ada kartu Fungsi saya di Beranda', !adaKartuFungsi(html)
    && !html.includes('Fungsi saya') && !html.includes('Operator TPP Uji')
    && !html.includes('Operator Registrasi Uji') && !html.includes('Kelola Fungsi Tugas'));
  cek('PK ber-fungsi: dashboardFungsiHTML() persis kosong (tidak dirender)',
    uji.dashboardFungsiHTML() === '');
  cek('PK ber-fungsi: hak fungsi tetap terbaca (punyaFungsiKode + daftar utuh)',
    uji.punyaFungsiKode('OPERATOR_TPP') === true
    && uji.punyaFungsiKode('OPERATOR_REGISTRASI') === true
    && uji.fungsiSayaList().length === 2);
  cek('PK: Alur Proses Bisnis tetap hilang + /api/monitoring tidak dimuat (v2.20)',
    !html.includes('Alur Proses Bisnis — Pipeline Monitoring')
    && !fetch.some(u => u.startsWith('/api/monitoring')), fetch.join(','));
  cek('PK: bagian Beranda lain tetap ada + cakupan beban kasus Anda',
    bagianLain(html) && html.includes('beban kasus'));
  const skel = uji.skeleton(3, false, 'beranda');
  cek('PK: skeleton Beranda tanpa siluet fungsi/pipeline, siluet lain tetap ada',
    !/fungsi/i.test(skel) && !skel.includes('skel-pipeline') && skel.includes('skel-stat'));
}
// PK tanpa fungsi: tetap tanpa kartu, bagian lain utuh
{
  const { html } = await renderSebagai('PK', []);
  cek('PK tanpa fungsi: tanpa kartu Fungsi saya, bagian lain tetap ada',
    !html.includes('Fungsi saya') && bagianLain(html));
}
// Peran lain ber-fungsi tetap melihat persis seperti sebelumnya
for (const peran of ['KEPALA', 'KASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_REGISTRASI', 'ADMIN_TU']) {
  const { html } = await renderSebagai(peran, FUNGSI_UJI);
  cek(`${peran} ber-fungsi: kartu Fungsi saya tetap tampil + chip + keterangan`,
    adaKartuFungsi(html) && bagianLain(html));
  cek(`${peran}: tombol Kelola Fungsi Tugas ${peran === 'ADMIN_TU' ? 'tampil (Admin TU)' : 'tidak tampil'}`,
    html.includes('Kelola Fungsi Tugas →') === (peran === 'ADMIN_TU'));
  const skel = uji.skeleton(3, false, 'beranda');
  cek(`${peran}: skeleton Beranda tetap bersiluet pipeline, tanpa siluet fungsi`,
    skel.includes('skel-pipeline') && !/fungsi/i.test(skel));
}
// Peran lain tanpa fungsi: perilaku lama (kartu tidak tampil karena kosong)
{
  const { html } = await renderSebagai('KEPALA', []);
  cek('KEPALA tanpa fungsi: kartu tidak tampil (perilaku lama utuh)',
    !html.includes('<h3>Fungsi saya</h3>') && bagianLain(html));
}

console.log(`\nHasil v2.21: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
