// Uji v2.20 — Alur Proses Bisnis dihilangkan dari dashboard PK:
// permintaan Fayhsa 19 Des 2026 23:42 WIB "Alur proses bisnis di
// user pk dihilangkan aja dari dashboard". Kartu persisnya
// "Alur Proses Bisnis — Pipeline Monitoring" (v1.61). Definisi PK
// = dashboard existing (peran persis 'PK'); pejabat/Admin TU
// peran tersendiri tetap melihatnya; menu Monitoring utuh.
// Render diuji sungguhan: public/app.js dijalankan di VM dengan
// stub DOM/fetch anonim, renderDashboard dipanggil per peran.
// Tanpa Playwright. Jalankan dari root salinan uji:
//   node tools/test-v220.mjs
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
  && app.includes("const APP_VERSION = 'v2.85';"));
cek('definisi v2.20 di arsip sesudah v2.19, sebelum Sebelum push',
  arsip.indexOf('## Definisi v2.20') > arsip.indexOf('## Definisi v2.19')
  && arsip.indexOf('## Definisi v2.20') < arsip.indexOf('## Sebelum push'));
cek('aturan hidup AGENTS: Beranda PK tanpa Alur Proses Bisnis',
  agents.includes('Beranda PK tanpa Alur Proses Bisnis (v2.20)'));
cek('dependensi 10 termasuk sharp v2.59', Object.keys(pkg.dependencies).length === 10 && !!pkg.dependencies.sharp);

console.log('== Statis: gerbang peran + skeleton + Monitoring utuh ==');
const awalDash = app.indexOf('async function renderDashboard(v)');
const akhirDash = app.indexOf('/* ---------- v1.20.2: Peta', awalDash);
const dash = app.slice(awalDash, akhirDash);
cek('label persis kartu hanya satu di app.js (Beranda)',
  (app.match(/Alur Proses Bisnis — Pipeline Monitoring/g) || []).length === 1
  && dash.includes('Alur Proses Bisnis — Pipeline Monitoring'));
cek('kartu dirender hanya bila bukan PK (isPK ? \'\' : kartu)',
  dash.includes("${isPK ? '' : `<div class=\"card anim-in-2\">")
  && dash.includes("const isPK = !!(ME && ME.peran === 'PK');"));
cek('Beranda PK tidak memuat /api/monitoring untuk kartu itu',
  dash.includes("isPK ? Promise.resolve(null) : api('/api/monitoring')"));
cek('skeleton Beranda: siluet pipeline hanya bukan PK',
  app.includes("beranda: () => statRow(4) + duaKolom(grafikDonut(), grafikBatang()) + (berandaPK ? '' : pipeline())")
  && app.includes("const berandaPK = !!(typeof ME !== 'undefined' && ME && ME.peran === 'PK');"));
cek('kartu pipeline tanpa klik/listener sendiri (tidak ada onclick di segmennya)',
  !/Alur Proses Bisnis[\s\S]{0,900}onclick=/.test(dash));
cek('menu Monitoring tetap: Pipeline Alur Litmas + route /api/monitoring server utuh',
  app.includes('<h3>Pipeline Alur Litmas</h3>') && /api\/monitoring/.test(srv));

// ---------- Harness VM: render sungguhan per peran ----------
console.log('== Render Beranda per peran (VM, fixture anonim) ==');
const LABEL = 'Alur Proses Bisnis — Pipeline Monitoring';
const CHIP = 'Usulan Masuk → Alur Selesai';
const TAHAP = ['Usulan Masuk', 'Registrasi', 'Pelaksanaan PK', 'Litmas Selesai Draft',
  'Anev', 'Antrean Sidang TPP', 'Sidang TPP', 'Litmas Final Pengiriman Srikandi', 'Alur Selesai'];
const panggilanFetch = [];
const elemenById = new Map();
const dashboardFixture = {
  totalKlien: 3, klienBerjalan: 2, klienArsipBerakhir: 1, klienBerakhir: 1,
  klienAktif: 1, klienBelumAktif: 1, klienLitmasSaja: 0,
  litmasJalan: 1, jadwalHariIni: [], akhirBimbingan: [], akhirBimbinganJumlah: 0,
  litmasTenggat: Array.from({ length: 12 }, (_, i) => ({
    klien_nama: `Klien Uji ${i + 1}`, no_permintaan: `UJI/${i + 1}`, kategori: 'Dewasa',
    jenis_litmas: 'PB', status: 'Pelaksanaan', pemohon: 'Lapas Uji',
    deadline: '2027-01-15', sisa_hari_kerja: 5,
  })),
};
function responsJSON(obj) {
  return { ok: true, status: 200, headers: { get: () => 'application/json' },
    json: async () => obj, text: async () => JSON.stringify(obj) };
}
const konteks = {
  console, setTimeout, clearTimeout, setInterval, clearInterval,
  requestAnimationFrame: () => 0, // jangan jalankan animasi partikel
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  location: { pathname: '/', search: '', hash: '', href: 'http://localhost/' },
  history: { pushState: () => {}, replaceState: () => {} },
  navigator: { userAgent: 'uji-v220' },
  performance: { now: () => 0 },
  matchMedia: () => ({ matches: true, addEventListener: () => {} }),
  fetch: async (url) => {
    const u = String(url);
    panggilanFetch.push(u);
    if (u.startsWith('/api/dashboard')) return responsJSON(dashboardFixture);
    if (u.startsWith('/api/laporan')) return responsJSON({ perProgram: [{ program: 'PB', jumlah: 2, berakhir: 0 }] });
    if (u.startsWith('/api/monitoring')) return responsJSON({ perTahap: TAHAP.map((label, i) => ({ tahap: `T${i}`, label, jumlah: i })) });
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
// Kait uji ditempel sesudah sumber asli (sumber tidak diubah):
// ME/FUNGSI_SAYA let-scope, jadi diakses lewat closure ini.
vm.runInContext(app + `
;globalThis.__uji220 = {
  setME: (u, fungsi) => { ME = u; FUNGSI_SAYA = fungsi ? { fungsi } : FUNGSI_SAYA; },
  renderDashboard, skeleton, dashGantiHalaman,
  pager: () => DASH_PAGER, versi: () => APP_VERSION,
};`, konteks);
const uji = konteks.__uji220;
cek('APP_VERSION terbaca v2.25 di runtime', uji.versi() === 'v2.25');

async function renderSebagai(peran, fungsi = null) {
  panggilanFetch.length = 0;
  uji.setME({ id: 1, nama: 'Pengguna Uji', peran, peran_label: peran, seksi: 'BKD' }, fungsi);
  const v = { innerHTML: '', querySelectorAll: () => [] };
  await uji.renderDashboard(v);
  return { html: v.innerHTML, fetch: [...panggilanFetch] };
}
const bagianLain = (html) => ['Litmas mendekati tenggat', 'Jadwal hari ini',
  'Agenda minggu ini', 'dashTenggatIsi', 'dashJadwalIsi',
  'Klien Berjalan per Program', 'Klien mendekati akhir bimbingan']
  .every(t => html.includes(t));

// PK murni
{
  const { html, fetch } = await renderSebagai('PK');
  cek('PK: tidak ada label Alur Proses Bisnis di Beranda', !html.includes(LABEL));
  cek('PK: tidak ada chip/legend tahap pipeline', !html.includes(CHIP) && !html.includes('pipe-step'));
  cek('PK: Beranda tidak memuat /api/monitoring', !fetch.some(u => u.startsWith('/api/monitoring')), fetch.join(','));
  cek('PK: bagian Beranda lain tetap ada (kartu, tenggat, jadwal, agenda)', bagianLain(html));
  cek('PK: cakupan beban kasus Anda tetap', html.includes('beban kasus'));
  const skel = uji.skeleton(3, false, 'beranda');
  cek('PK: skeleton Beranda tanpa siluet pipeline', !skel.includes('skel-pipeline'));
  cek('PK: skeleton Beranda tetap ada siluet lain', skel.includes('skel-stat'));
}
// PK ber-fungsi tambahan (Operator TPP): tetap dashboard PK
{
  const { html } = await renderSebagai('PK', [{ kode: 'OPERATOR_TPP', label: 'Operator TPP' }]);
  cek('PK + fungsi Operator TPP: tetap tanpa Alur Proses Bisnis', !html.includes(LABEL));
}
// Peran lain tetap melihat persis
for (const peran of ['KEPALA', 'KASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_REGISTRASI', 'ADMIN_TU']) {
  const { html, fetch } = await renderSebagai(peran, []);
  cek(`${peran}: kartu Alur Proses Bisnis tetap tampil + chip + tahap`,
    html.includes(LABEL) && html.includes(CHIP) && html.includes('pipe-step')
    && TAHAP.every(t => html.includes(t)));
  cek(`${peran}: /api/monitoring tetap dimuat + bagian lain ada`,
    fetch.some(u => u.startsWith('/api/monitoring')) && bagianLain(html));
  const skel = uji.skeleton(3, false, 'beranda');
  cek(`${peran}: skeleton Beranda tetap bersiluet pipeline`, skel.includes('skel-pipeline'));
}
// Paginasi tenggat PK tetap jalan tanpa seksi pipeline (listener pager)
{
  await renderSebagai('PK');
  const wadah = { innerHTML: '' };
  elemenById.set('dashTenggatIsi', wadah);
  let error = null;
  try { uji.dashGantiHalaman('tenggat', 2); } catch (e) { error = e; }
  cek('PK: paginasi Litmas tenggat halaman 2 tanpa error',
    !error && wadah.innerHTML.includes('Klien Uji 11') && wadah.innerHTML.includes('Hal 2 / 2'),
    error ? error.message : wadah.innerHTML.slice(0, 200));
  elemenById.delete('dashTenggatIsi');
}

console.log(`\nHasil v2.20: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
