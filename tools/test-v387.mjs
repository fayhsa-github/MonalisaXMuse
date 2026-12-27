// Uji v3.87 — landing panel kecamatan + toggle tema +
// dedupe (Fayhsa 27 Des 2026 17.43-17.44 WIB; rincian
// kelurahan dibatalkan 18.06 WIB demi keamanan angka
// kecil): panel peta hanya agregat klien per kecamatan
// tanpa rincian kelurahan, toggle tema di luar menu,
// info tidak dobel antar-bagian. Unit agregat + DOM +
// sandbox API dummy, tanpa Playwright.
// Jalankan: node tools/test-v387.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { DatabaseSync } from 'node:sqlite';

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
const requireCjs = createRequire(import.meta.url);
const landingV350 = requireCjs(path.resolve('lib/landing-v350.js'));

console.log('== Sintaks + versi + definisi ==');
for (const p of ['server.js', 'public/app.js', 'lib/landing-v350.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' });
    cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.87 satu sumber',
  app.includes("const APP_VERSION = 'v3.87';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.87 di arsip + aturan hidup AGENTS',
  arsip.includes('## Definisi v3.87')
  && agents.includes('Landing panel kecamatan + toggle tema + dedupe')
  && agents.includes('kelurahan dibatalkan Fayhsa'));

console.log('== Unit agregat kecamatan ==');
const DAFTAR = [
  { id: 1, nama: 'Palmerah' },
  { id: 2, nama: 'Tambora' },
];
const BARIS = [
  { aktif: 1, kecamatan_id: 1, kelurahan_id: 11 },
  { aktif: 1, kecamatan_id: 1, kelurahan_id: 11 },
  { aktif: 1, kecamatan_id: 1, kelurahan_id: null },
  { aktif: 0, kecamatan_id: 1, kelurahan_id: 12 },
  { aktif: 1, kecamatan_id: 2, kelurahan_id: 22 },
  { aktif: 1, kecamatan_id: null, kelurahan_id: null },
  { aktif: 1, kecamatan_id: 999, kelurahan_id: 999 },
];
const mati = landingV350.agregatPetaPublikV350(DAFTAR, BARIS, false);
cek('saklar mati: tanpa angka kecamatan, tanpa rincian kelurahan',
  mati.tampil_angka === false
  && mati.kecamatan.every(k => k.aktif_bimbingan === null
    && !('kelurahan' in k))
  && !JSON.stringify(mati).includes('kelurahan'),
  JSON.stringify(mati));
const nyala = landingV350.agregatPetaPublikV350(DAFTAR, BARIS, true);
const palmerah = nyala.kecamatan.find(k => k.nama === 'Palmerah');
const tambora = nyala.kecamatan.find(k => k.nama === 'Tambora');
cek('saklar nyala: total kecamatan dari partisi aktif saja',
  palmerah.aktif_bimbingan === 3 && tambora.aktif_bimbingan === 1,
  JSON.stringify(nyala.kecamatan));
cek('API agregat tidak mengirim rincian kelurahan sama sekali',
  nyala.kecamatan.every(k => !('kelurahan' in k)
    && Object.keys(k).sort().join(',') === 'aktif_bimbingan,nama')
  && !JSON.stringify(nyala).includes('kelurahan'),
  JSON.stringify(nyala));
cek('tanpa field identitas klien di agregat',
  !/nama_klien|no_registrasi|alamat|nik|no_hp/i
    .test(JSON.stringify(nyala)));

console.log('== Markup: panel, toggle, dedupe, SEO ==');
const panel = landing.slice(landing.indexOf('id="infoPeta"'),
  landing.indexOf('</header>'));
cek('panel peta tanpa daftar layanan/kontak/rincian kelurahan',
  !/Litmas|pendampingan|pembimbingan|bimbingan kerja|after care|pengawasan/i
    .test(panel.replace('klien Aktif Bimbingan', ''))
  && !panel.includes('5483734') && !panel.includes('0851')
  && !landing.includes('infoPetaKontak')
  && !landing.includes('rincianKelurahan')
  && !landing.includes('rincian-kelurahan'),
  panel.slice(0, 300));
const idxToggle = landing.indexOf('class="toggle-tema"');
const idxMenu = landing.indexOf('class="menu-daftar"');
const idxLogin = landing.indexOf('class="menu-login"');
cek('toggle tema di luar daftar menu, Login Petugas butir ujung',
  idxToggle > 0 && idxToggle < idxMenu && idxLogin > idxMenu
  && !landing.includes('menu-tema')
  && landing.includes('aria-pressed="false"')
  && landing.includes('aria-label="Mode gelap"')
  && (landing.match(/href="https:\/\/monalisa\.elbar\.my\.id\/"/g) || [])
    .length === 1);
cek('toggle selalu terlihat: tidak disembunyikan di HP',
  !/\.toggle-tema\{display:none\}/.test(landing)
  && landing.includes('.toggle-tema{margin-left:auto')
  && landing.includes('min-height:44px'));
cek('nav muat HP+desktop: aturan terakhir menang cascade',
  landing.indexOf('nav.menu-publik .tombol-menu{display:none}')
    > landing.indexOf('.menu-daftar a,.tombol-menu,.toggle-tema')
  && landing.includes('nav.menu-publik .bungkus{max-width:1280px}')
  && landing.includes('@media(max-width:1100px)')
  && landing.includes('nav.menu-publik .tombol-menu{display:inline-flex')
  && landing.includes('@media(max-width:1150px)')
  && landing.includes('nav.menu-publik .menu-daftar a{font-size:.78rem')
  && landing.includes('nav.menu-publik .menu-merek>span:last-child{display:none}')
  && landing.indexOf('html[data-tema="terang"] nav.menu-publik .menu-daftar{')
    > landing.indexOf('nav.menu-publik .menu-daftar{display:none'));
cek('tour terbaca + jeda hover panel peta',
  landing.includes('}, 5600);')
  && landing.includes("getElementById('infoPeta')")
  && landing.includes('panelPeta.addEventListener'));
const badan = landing
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/<noscript>[\s\S]*?<\/noscript>/g, '')
  .replace(/\/\*[\s\S]*?\*\//g, '');
const hitung = (teks) => badan.split(teks).length - 1;
cek('dedupe: kontak hanya Hubungi Kami (+ noscript SEO)',
  hitung('0851-8334-3040') === 0
  && hitung('kakiKontak') === 0
  && hitung('hubungi kami lewat Hubungi Kami') === 0,
  'wa=' + hitung('0851-8334-3040'));
cek('dedupe: motto + chip hero + uraian footer tidak dobel',
  hitung('BerAkhlak, Inovatif, Semangat, Andal') === 1
  && !badan.includes('hero-chip')
  && !badan.includes('melaksanakan penelitian kemasyarakatan, pendampingan'));
cek('SEO v3.84 + bersih Monalisa/Siap Kerja tetap',
  landing.includes('<link rel="canonical" href="https://elbar.my.id/">')
  && landing.includes('GovernmentOrganization')
  && landing.includes('<noscript>')
  && !/monalisa/i.test(landing
    .replaceAll('https://monalisa.elbar.my.id/', ''))
  && !/siap\s*kerja/i.test(landing));

// ---------- Simulasi DOM ----------
class El {
  constructor(tag) {
    this.tagName = String(tag).toUpperCase();
    this.children = []; this.parentElement = null;
    this.dataset = {}; this.attributes = {}; this.listeners = {};
    this._text = ''; this._html = ''; this.hidden = false;
    this._kelas = new Set();
    const self = this;
    this.classList = {
      add: (...c) => c.forEach(x => self._kelas.add(x)),
      remove: (...c) => c.forEach(x => self._kelas.delete(x)),
      toggle: (c, f) => { if (f === undefined) f = !self._kelas.has(c);
        f ? self._kelas.add(c) : self._kelas.delete(c); return f; },
      contains: c => self._kelas.has(c) };
    this.style = new Proxy({}, { get: (t, k) =>
      k === 'setProperty' ? (a, b) => { t[a] = b; } : t[k],
      set: (t, k, v) => { t[k] = v; return true; } });
  }
  get className() { return [...this._kelas].join(' '); }
  set className(v) {
    this._kelas = new Set(String(v).split(/\s+/).filter(Boolean)); }
  get textContent() {
    return this._text + this.children.map(c => c.textContent).join(''); }
  set textContent(v) { this._text = String(v ?? ''); this.children = []; }
  set innerHTML(v) { this._html = String(v); this.children = []; }
  get innerHTML() { return this._html; }
  appendChild(c) { c.parentElement = this; this.children.push(c); return c; }
  replaceChildren(...cs) {
    this.children = []; cs.forEach(c => this.appendChild(c)); }
  setAttribute(k, v) { this.attributes[k] = String(v); }
  getAttribute(k) { return this.attributes[k]; }
  addEventListener(ev, fn) { (this.listeners[ev] ||= []).push(fn); }
  querySelectorAll() { return []; }
  closest() { return null; }
  getBoundingClientRect() {
    return { width: 800, height: 400, left: 0, top: 0 }; }
  getContext() { return { clearRect() {}, beginPath() {}, moveTo() {},
    lineTo() {}, stroke() {}, arc() {}, fill() {}, setTransform() {} }; }
}
const KEC = ['Palmerah', 'Kebon Jeruk', 'Tambora', 'Kembangan',
  'Grogol Petamburan', 'Cengkareng', 'Taman Sari', 'Kalideres'];
function fixture(saklar) {
  return {
    instansi: { nama: 'Bapas Kelas I Jakarta Barat' },
    sambutan: { judul: 'Selamat datang', isi: 'Isi sambutan.' },
    kontak: { alamat: 'Jalan Palmerah Barat V No.12',
      telepon: '(021) 5483734', whatsapp: '0851-8334-3040',
      email: 'bapas.jakbar@kemenimipas.go.id',
      jam_layanan: 'Senin-Kamis 08.00-16.00 WIB',
      tautan_peta: 'https://maps.example.id/x',
      instagram: 'https://instagram.com/bapasjakbar' },
    berita: [], pejabat: [], slide_instagram: [],
    berita_pemasyarakatan: [],
    objek: { mitra: [] },
    statistik: saklar ? { aktif_bimbingan: 15,
      litmas_selesai_tahun_ini: 3, tahun: 2026 } : null,
    peta: { tampil_angka: !!saklar,
      kecamatan: KEC.map((nama, i) => ({
        nama,
        aktif_bimbingan: saklar ? 5 + i : null })) },
    kunjungan: { hari_ini: 1, bulan_ini: 2, total: 3 },
    pantau_litmas: { tersedia: false,
      keterangan: 'Nanti keluarga menerima kode akses.' } };
}
async function jalankanLanding(saklar, temaTersimpan = null) {
  const registry = new Map();
  const reveal = [new El('section')];
  reveal[0].className = 'bagian reveal';
  const documentStub = {
    documentElement: new El('html'), head: new El('head'),
    body: new El('body'), hidden: false, addEventListener() {},
    getElementById(id) { if (!registry.has(id)) {
        const e = new El('div'); e.id = id;
        e.parentElement = new El('div'); registry.set(id, e); }
      return registry.get(id); },
    createElement: t => new El(t),
    createElementNS: (ns, t) => new El(t),
    querySelector: () => new El('nav'),
    querySelectorAll(sel) {
      if (sel.includes('.reveal')) return reveal;
      return []; } };
  documentStub.documentElement.dataset.tema = 'terang';
  const rafAntre = [], intervalCb = [], timeoutCb = [];
  const simpanTema = { nilai: temaTersimpan };
  class IOStub {
    constructor(cb) { this.cb = cb; }
    observe(el) { this.cb([{ isIntersecting: true, target: el }], this); }
    disconnect() {} unobserve() {}
  }
  const sandbox = {
    console, Date, Math, JSON, Number, String, Array, Object,
    Promise, isNaN, parseInt, parseFloat,
    document: documentStub,
    localStorage: {
      getItem: () => simpanTema.nilai,
      setItem: (k, v) => { simpanTema.nilai = v; } },
    IntersectionObserver: IOStub,
    requestAnimationFrame: cb => {
      rafAntre.push(cb); return rafAntre.length; },
    cancelAnimationFrame() {},
    setInterval: cb => { intervalCb.push(cb); return intervalCb.length; },
    clearInterval() {},
    setTimeout: cb => { timeoutCb.push(cb); return timeoutCb.length; },
    fetch: url => Promise.resolve({ json: async () =>
      String(url).includes('geojson')
        ? { features: KEC.map((nama, i) => ({ properties: { nama },
            geometry: { type: 'Polygon', coordinates: [[
              [106.7 + i * 0.01, -6.2], [106.71 + i * 0.01, -6.2],
              [106.71 + i * 0.01, -6.21],
              [106.7 + i * 0.01, -6.2]]] } })) }
        : fixture(saklar) }) };
  sandbox.window = sandbox;
  sandbox.matchMedia = () => ({ matches: false });
  sandbox.addEventListener = () => {};
  sandbox.devicePixelRatio = 1; sandbox.scrollY = 0;
  sandbox.scrollTo = () => {};
  const script = [...landing.matchAll(/<script>([\s\S]*?)<\/script>/g)][1][1];
  vm.runInNewContext(script, sandbox);
  for (let i = 0; i < 6; i++) await tidur(5);
  return { registry, intervalCb, documentStub, simpanTema };
}
console.log('== Simulasi DOM: saklar mati + toggle ==');
{
  const { registry, documentStub, simpanTema } =
    await jalankanLanding(false);
  cek('panel tanpa angka saat saklar mati, rincian kosong',
    registry.get('infoPetaJudul').textContent.includes('Palmerah')
    && !/\d+ klien Aktif Bimbingan/.test(
      registry.get('infoPetaIsi').textContent)
    && !registry.get('infoPetaIsi').textContent.includes('kelurahan'),
    registry.get('infoPetaIsi').textContent);
  cek('panel tidak memuat kontak/layanan walau API mengirim kontak',
    !registry.get('infoPetaIsi').textContent.includes('5483734')
    && registry.get('kartuKontak').textContent.includes('5483734'));
  const tombol = registry.get('tombolTema');
  cek('toggle bawaan terang, aria-pressed false',
    documentStub.documentElement.dataset.tema === 'terang'
    && tombol.getAttribute('aria-pressed') === 'false');
  (tombol.listeners.click || []).forEach(fn => fn());
  cek('klik toggle -> gelap, aria-pressed true, tersimpan',
    documentStub.documentElement.dataset.tema === 'gelap'
    && tombol.getAttribute('aria-pressed') === 'true'
    && simpanTema.nilai === 'gelap');
  (tombol.listeners.click || []).forEach(fn => fn());
  cek('klik lagi -> terang kembali',
    documentStub.documentElement.dataset.tema === 'terang'
    && tombol.getAttribute('aria-pressed') === 'false');
}
console.log('== Simulasi DOM: saklar nyala + tour ==');
{
  const { registry, intervalCb } = await jalankanLanding(true, 'gelap');
  cek('pilihan gelap tersimpan terbawa, toggle sinkron',
    registry.get('tombolTema').getAttribute('aria-pressed') === 'true');
  cek('panel total kecamatan tampil, tanpa rincian kelurahan',
    registry.get('infoPetaIsi').textContent
      .includes('5 klien Aktif Bimbingan')
    && !registry.get('infoPetaIsi').textContent.includes('kelurahan'));
  const sebelum = registry.get('infoPetaJudul').textContent;
  intervalCb.forEach(cb => { try { cb(); } catch { /* carousel */ } });
  cek('tour peta bergilir ke kecamatan berikutnya',
    registry.get('infoPetaJudul').textContent !== sebelum
    && registry.get('infoPetaJudul').textContent
      .includes('Kebon Jeruk'),
    registry.get('infoPetaJudul').textContent);
}

// ---------- Sandbox API ----------
console.log('== Sandbox API publik ==');
const tmp = mkdtempSync(path.join(tmpdir(), 'monalisa-v387-'));
for (const item of ['server.js', 'package.json', 'public', 'lib', 'db',
  'hari-libur-skb-2026-2027.json']) {
  const sumber = path.join(akar, item);
  if (existsSync(sumber)) cpSync(sumber, path.join(tmp, item),
    { recursive: true });
}
mkdirSync(path.join(tmp, 'data'), { recursive: true });
mkdirSync(path.join(tmp, 'uploads'), { recursive: true });
if (existsSync(path.join(akar, 'node_modules')))
  symlinkSync(path.join(akar, 'node_modules'),
    path.join(tmp, 'node_modules'), 'dir');
const port = 18787;
const anak = spawn('node', ['server.js'], { cwd: tmp,
  env: { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v387-rahasia-sandbox' },
  stdio: ['ignore', 'pipe', 'pipe'] });
let logServer = '';
anak.stdout.on('data', d => { logServer += d; });
anak.stderr.on('data', d => { logServer += d; });
function ambil(jalur, host) {
  return new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path: jalur,
      headers: { host } }, res => {
      let isi = '';
      res.on('data', c => { isi += c; });
      res.on('end', () => resolve({ status: res.statusCode, isi }));
    });
    req.on('error', reject); req.end();
  });
}
try {
  let siap = false;
  for (let i = 0; i < 60 && !siap; i++) {
    try { const r = await ambil('/', 'elbar.my.id');
      siap = r.status === 200; } catch { await tidur(500); }
  }
  cek('server sandbox siap, root publik landing', siap,
    logServer.slice(-300));

  // Klien dummy Aktif Bimbingan di Palmerah + 1 belum aktif.
  const db = new DatabaseSync(path.join(tmp, 'data', 'monalisa.db'));
  db.exec('PRAGMA busy_timeout=10000');
  const kec = db.prepare(
    "SELECT id FROM kecamatan WHERE nama='Palmerah'").get();
  const kel = db.prepare(
    'SELECT id, nama FROM kelurahan WHERE kecamatan_id=? ORDER BY nama')
    .all(kec.id);
  cek('referensi kelurahan Palmerah ada di sandbox', kel.length >= 3,
    JSON.stringify(kel));
  let urut = 0;
  const buatKlien = (kelurahanId, aktif) => {
    urut++;
    const kid = Number(db.prepare(`INSERT INTO klien
      (no_registrasi, no_register_lama, nama, kategori, jenis_program,
       kecamatan_id, kelurahan_id, status, tgl_mulai, tgl_akhir)
      VALUES (?, ?, ?, 'Dewasa', 'PB', ?, ?, 'Aktif',
       '2026-01-01', '2027-12-31')`)
      .run(`0387${urut}/DW/XII/2026`, aktif ? `PB.387-${urut}` : null,
        `Klien Samaran 387-${urut}`, kec.id, kelurahanId)
      .lastInsertRowid);
    if (aktif) {
      db.prepare(`INSERT INTO kedudukan_hukum
        (klien_id, tahap, jenis, program, tgl_mulai, tgl_akhir, status)
        VALUES (?, 'PASCA_AJUDIKASI', 'Pembimbingan', 'PB',
         '2026-01-01', '2027-12-31', 'Aktif')`).run(kid);
    }
    return kid;
  };
  buatKlien(kel[0].id, true);
  buatKlien(kel[0].id, true);
  buatKlien(kel[1].id, true);
  buatKlien(null, true);
  buatKlien(kel[0].id, false);
  const setSaklar = (nilai) => db.prepare(
    `INSERT INTO pengaturan (kunci, nilai)
     VALUES ('landing_statistik_tampil', ?)
     ON CONFLICT(kunci) DO UPDATE SET nilai=excluded.nilai`)
    .run(nilai);

  setSaklar('0');
  let api = await ambil('/api/publik/landing', 'elbar.my.id');
  let data = JSON.parse(api.isi);
  cek('API saklar mati: tanpa angka, tanpa rincian kelurahan',
    data.peta.tampil_angka === false
    && data.peta.kecamatan.every(k => k.aktif_bimbingan === null
      && !('kelurahan' in k))
    && !JSON.stringify(data.peta).includes('kelurahan')
    && data.statistik === null,
    JSON.stringify(data.peta).slice(0, 300));

  setSaklar('1');
  api = await ambil('/api/publik/landing', 'elbar.my.id');
  data = JSON.parse(api.isi);
  const p = data.peta.kecamatan.find(k => k.nama === 'Palmerah');
  cek('API saklar nyala: total Palmerah 4 klien aktif dummy',
    data.peta.tampil_angka === true && p.aktif_bimbingan === 4,
    JSON.stringify(p));
  cek('API saklar nyala tetap tanpa rincian kelurahan',
    data.peta.kecamatan.every(k => !('kelurahan' in k))
    && !JSON.stringify(data.peta).includes('kelurahan')
    && !api.isi.includes(kel[0].nama + '\\"'),
    JSON.stringify(data.peta).slice(0, 300));
  cek('API tanpa identitas klien dummy',
    !api.isi.includes('Klien Samaran 387')
    && !api.isi.includes('PB.387'));
  db.close();

  const root = await ambil('/', 'elbar.my.id');
  cek('landing sandbox memuat toggle, tanpa rincian kelurahan',
    root.isi.includes('class="toggle-tema"')
    && !root.isi.includes('rincianKelurahan')
    && !root.isi.includes('infoPetaKontak'));
  const robots = await ambil('/robots.txt', 'elbar.my.id');
  cek('robots publik tetap Allow + sitemap (SEO utuh)',
    robots.status === 200 && robots.isi.includes('Allow: /')
    && robots.isi.includes('Sitemap: https://elbar.my.id/sitemap.xml'));
} finally {
  anak.kill('SIGTERM');
}
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
if (gagal) console.log(logServer.slice(-800));
process.exit(gagal ? 1 : 0);
