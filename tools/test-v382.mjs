// Uji v3.82 — landing ELBAR lengkap + peta berjalan
// (Fayhsa 25 Des 2026 20:46-20:48 WIB): foto pejabat,
// foto kegiatan, infografis, statistik, feed kabar,
// mitra, kontak tampil; peta bergilir info wilayah.
// Simulasi DOM render penuh + sandbox, tanpa Playwright.
// Jalankan: node tools/test-v382.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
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
console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' });
    cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.82 satu sumber',
  app.includes("const APP_VERSION = 'v3.83';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.82 sesudah v3.81 + aturan hidup',
  arsip.indexOf('## Definisi v3.82') > arsip.indexOf('## Definisi v3.81')
  && agents.includes('Landing ELBAR lengkap + peta berjalan (v3.82'));
cek('angkaBerjalan terdefinisi (sebab kosong v3.81)',
  landing.includes('function angkaBerjalan(elemen, nilai)'));
cek('render per bagian terisolasi + placeholder + reveal fallback',
  (landing.match(/amanBagian\(function/g) || []).length >= 6
  && landing.includes('Memuat Unit Kerja')
  && landing.includes('Memuat pelatihan')
  && landing.includes('}, 3000);'));
cek('feed kabar + infografis + info peta ada di markup',
  landing.includes('id="feedPemasyarakatan"')
  && landing.includes('Kabar Pemasyarakatan')
  && landing.includes('id="infografisKeberhasilan"')
  && landing.includes('id="infoPeta"'));
cek('bersih Monalisa/Siap Kerja, Login Petugas satu, marquee hilang',
  !/monalisa/i.test(landing.replaceAll('https://monalisa.elbar.my.id/', ''))
  && !/siap\s*kerja/i.test(landing)
  && (landing.match(/href="https:\/\/monalisa\.elbar\.my\.id\/"/g) || []).length === 1
  && !landing.includes('class="marquee-elbar"'));
cek('terang bawaan + gelap + NET/coretan/Lottie tetap',
  landing.includes('<html lang="id" data-tema="terang">')
  && landing.includes('id="netHero"')
  && landing.includes('id="lottieLayanan"'));

// ---------- Simulasi DOM render penuh ----------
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
  set className(v) { this._kelas = new Set(String(v).split(/\s+/).filter(Boolean)); }
  get textContent() {
    return this._text + this.children.map(c => c.textContent).join(''); }
  set textContent(v) { this._text = String(v ?? ''); this.children = []; }
  set innerHTML(v) { this._html = String(v); this.children = []; }
  get innerHTML() { return this._html; }
  appendChild(c) { c.parentElement = this; this.children.push(c); return c; }
  replaceChildren(...cs) { this.children = []; cs.forEach(c => this.appendChild(c)); }
  replaceWith(c) { const p = this.parentElement; if (!p) return;
    const i = p.children.indexOf(this); c.parentElement = p;
    if (i >= 0) p.children[i] = c; }
  remove() { const p = this.parentElement;
    if (p) p.children = p.children.filter(c => c !== this); }
  setAttribute(k, v) { this.attributes[k] = String(v); }
  getAttribute(k) { return this.attributes[k]; }
  addEventListener(ev, fn) { (this.listeners[ev] ||= []).push(fn); }
  querySelectorAll() { return []; }
  closest() { return null; }
  getBoundingClientRect() { return { width: 800, height: 400, left: 0, top: 0 }; }
  getContext() { return { clearRect() {}, beginPath() {}, moveTo() {},
    lineTo() {}, stroke() {}, arc() {}, fill() {}, setTransform() {} }; }
}
function turunan(el, fn, hasil = []) {
  for (const c of el.children) { if (fn(c)) hasil.push(c); turunan(c, fn, hasil); }
  return hasil;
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
    berita: Array.from({ length: 17 }, (_, i) => ({
      id: i + 1, judul: 'Kegiatan ' + (i + 1), isi: 'Isi kegiatan.',
      kategori: 'Kegiatan Bimker', tanggal: '2026-12-18',
      tautan: null, foto: '/api/publik/landing/berita/' + (i + 1) + '/foto' })),
    pejabat: Array.from({ length: 13 }, (_, i) => ({
      id: i + 1, nama: 'Pejabat ' + (i + 1),
      jabatan: i === 0 ? 'Kepala Bapas Kelas I Jakarta Barat'
        : i < 4 ? 'Kepala Seksi Bimbingan Klien Dewasa'
        : 'Kepala Subseksi Registrasi Klien Dewasa',
      foto: '/api/publik/landing/pejabat/' + (i + 1) + '/foto' })),
    slide_instagram: [{ judul: 'Slide IG', media: 'Instagram',
      tanggal: '2026-12-20', gambar: '/gambar.jpg',
      tautan: 'https://instagram.com/p/x' }],
    berita_pemasyarakatan: Array.from({ length: 8 }, (_, i) => ({
      judul: 'Kabar pemasyarakatan ' + (i + 1), media: 'Media ' + (i + 1),
      tanggal: '2026-12-24', tautan: 'https://example.id/berita/' + i })),
    objek: { pengumuman: { aktif: 1, judul: 'Pengumuman', isi: 'Isi.' },
      keberhasilan: { tampil: 1, bekerja: 583, wirausaha: 100,
        keterangan: 'Angka agregat.' },
      sektor: Array.from({ length: 42 }, (_, i) => ({
        nama: i === 0 ? 'Buruh Harian Lepas' : 'Sektor ' + i,
        jumlah: 209 - i })),
      mitra: [] },
    statistik: saklar ? { aktif_bimbingan: 1817,
      litmas_selesai_tahun_ini: 710, tahun: 2026 } : null,
    peta: { tampil_angka: !!saklar,
      kecamatan: KEC.map((nama, i) => ({ nama,
        aktif_bimbingan: saklar ? 100 + i : null })) },
    kunjungan: { hari_ini: 47, bulan_ini: 123, total: 123 },
    pantau_litmas: { tersedia: false, keterangan: 'Segera hadir.' } };
}
async function jalankanLanding(saklar) {
  const registry = new Map();
  const reveal = [new El('section'), new El('section')];
  reveal.forEach(e => e.className = 'bagian reveal');
  const corat = [new El('span'), new El('span')];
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
      if (sel.includes('.corat')) return corat;
      if (sel.includes('.reveal')) return reveal;
      return []; } };
  const rafAntre = [], intervalCb = [], timeoutCb = [];
  class IOStub {
    constructor(cb) { this.cb = cb; }
    observe(el) { this.cb([{ isIntersecting: true, target: el }], this); }
    disconnect() {} unobserve() {}
  }
  const sandbox = {
    console, Date, Math, JSON, Number, String, Array, Object,
    Promise, isNaN, parseInt, parseFloat,
    document: documentStub,
    localStorage: { getItem: () => null, setItem() {} },
    IntersectionObserver: IOStub,
    requestAnimationFrame: cb => { rafAntre.push(cb); return rafAntre.length; },
    cancelAnimationFrame() {},
    setInterval: cb => { intervalCb.push(cb); return intervalCb.length; },
    clearInterval() {},
    setTimeout: cb => { timeoutCb.push(cb); return timeoutCb.length; },
    fetch: url => Promise.resolve({ json: async () =>
      String(url).includes('geojson')
        ? { features: KEC.map((nama, i) => ({ properties: { nama },
            geometry: { type: 'Polygon', coordinates: [[
              [106.7 + i * 0.01, -6.2], [106.71 + i * 0.01, -6.2],
              [106.71 + i * 0.01, -6.21], [106.7 + i * 0.01, -6.2]]] } })) }
        : fixture(saklar) }) };
  sandbox.window = sandbox;
  sandbox.matchMedia = () => ({ matches: false });
  sandbox.addEventListener = () => {};
  sandbox.devicePixelRatio = 1; sandbox.scrollY = 0;
  sandbox.scrollTo = () => {};
  const script = [...landing.matchAll(/<script>([\s\S]*?)<\/script>/g)][1][1];
  vm.runInNewContext(script, sandbox);
  for (let i = 0; i < 6; i++) await tidur(5);
  for (const t of [0, 400, 800, 1300]) {
    const antre = rafAntre.splice(0); antre.forEach(cb => cb(t)); }
  return { registry, reveal, intervalCb, timeoutCb };
}
console.log('== Simulasi DOM: saklar statistik mati ==');
{
  const { registry, reveal, intervalCb, timeoutCb } =
    await jalankanLanding(false);
  const gridBerita = registry.get('gridBerita');
  cek('grid kegiatan 17 kartu berfoto tampil',
    gridBerita.children.length === 17
    && turunan(gridBerita, e => e.tagName === 'IMG').length === 17,
    gridBerita.children.length);
  const gridPejabat = registry.get('gridPejabat');
  cek('Unit Kerja 13 pejabat berfoto 3 jenjang tampil',
    turunan(gridPejabat, e => e.classList.contains('kartu-pejabat')).length === 13
    && turunan(gridPejabat, e => e.tagName === 'IMG').length === 13
    && gridPejabat.children.length === 3,
    turunan(gridPejabat, e => e.classList.contains('kartu-pejabat')).length);
  cek('feed Kabar Pemasyarakatan 8 tampil',
    registry.get('feedPemasyarakatan').children.length === 8);
  cek('carousel kabar berfoto tampil',
    turunan(registry.get('carouselBerita'),
      e => e.classList.contains('slide')).length >= 5);
  const info = registry.get('infografisKeberhasilan');
  cek('infografis donut 583/100 total 683 tampil',
    info.textContent.includes('683')
    && info.textContent.includes('583')
    && info.textContent.includes('100')
    && info.textContent.includes('klien mandiri'),
    info.textContent.slice(0, 200));
  cek('statistik keberhasilan + sektor 10 + pengunjung tampil',
    registry.get('statistikKeberhasilan').textContent.includes('583')
    && turunan(registry.get('statistikSektor'),
      e => e.classList.contains('baris-sektor')).length === 10
    && registry.get('gridKunjungan').children.length === 3);
  cek('mitra kosong jujur + kontak lengkap tampil',
    registry.get('gridMitra').textContent.includes('sedang diperbarui')
    && registry.get('kartuKontak').children.length >= 5
    && registry.get('kartuKontak').textContent.includes('5483734'));
  /* v3.87 panel peta tidak lagi memuat kontak; kontak
     hanya di Hubungi Kami. */
  cek('info peta kecamatan pertama tanpa angka agregat (saklar mati)',
    registry.get('infoPetaJudul').textContent.includes('Palmerah')
    && !registry.get('infoPetaIsi').textContent.includes('Aktif Bimbingan di wilayah')
    && !registry.get('infoPetaIsi').textContent.includes('5483734')
    && !registry.get('infoPetaIsi').textContent.includes('kelurahan'),
    registry.get('infoPetaIsi').textContent);
  const sebelum = registry.get('infoPetaJudul').textContent;
  intervalCb.forEach(cb => { try { cb(); } catch { /* carousel */ } });
  cek('peta berjalan bergilir ke kecamatan berikutnya',
    registry.get('infoPetaJudul').textContent !== sebelum
    && registry.get('infoPetaJudul').textContent.includes('Kebon Jeruk'),
    registry.get('infoPetaJudul').textContent);
  timeoutCb.forEach(cb => { try { cb(); } catch { /* abaikan */ } });
  cek('reveal fallback menampilkan semua bagian',
    reveal.every(e => e.classList.contains('tampil')));
}
console.log('== Simulasi DOM: saklar statistik menyala ==');
{
  const { registry } = await jalankanLanding(true);
  cek('angka agregat peta tampil hanya saat saklar menyala',
    registry.get('infoPetaIsi').textContent
      .includes('100 klien Aktif Bimbingan'),
    registry.get('infoPetaIsi').textContent);
  cek('statistik agregat tampil saat saklar menyala',
    registry.get('statistikAgregat').textContent.includes('1.817')
    || registry.get('statistikAgregat').textContent.includes('1817'),
    registry.get('statistikAgregat').textContent);
}

console.log('== Sandbox Host publik ==');
const tmp = mkdtempSync(path.join(tmpdir(), 'monalisa-v382-'));
for (const item of ['server.js', 'package.json', 'public', 'lib', 'db',
  'hari-libur-skb-2026-2027.json', 'AGENTS.md']) {
  const sumber = path.join(akar, item);
  if (existsSync(sumber)) cpSync(sumber, path.join(tmp, item),
    { recursive: true });
}
mkdirSync(path.join(tmp, 'data'), { recursive: true });
mkdirSync(path.join(tmp, 'uploads'), { recursive: true });
if (existsSync(path.join(akar, 'node_modules')))
  symlinkSync(path.join(akar, 'node_modules'),
    path.join(tmp, 'node_modules'), 'dir');
const port = 18782;
const anak = spawn('node', ['server.js'], { cwd: tmp,
  env: { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v382-rahasia-sandbox' },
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
      res.on('end', () => resolve({ status: res.statusCode,
        headers: res.headers, isi }));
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
  cek('server sandbox siap, root publik landing', siap, logServer.slice(-300));
  const root = await ambil('/', 'elbar.my.id');
  cek('landing lengkap: feed + infografis + info peta + pejabat/kegiatan',
    root.isi.includes('id="feedPemasyarakatan"')
    && root.isi.includes('id="infografisKeberhasilan"')
    && root.isi.includes('id="infoPeta"')
    && root.isi.includes('id="gridPejabat"')
    && root.isi.includes('id="gridBerita"')
    && root.isi.includes('function angkaBerjalan'));
  const api = await ambil('/api/publik/landing', 'elbar.my.id');
  let data = null;
  try { data = JSON.parse(api.isi); } catch { /* gagal di bawah */ }
  cek('API publik berita + pejabat + keberhasilan + kontak',
    api.status === 200 && !!data
    && (data.berita || []).length >= 6
    && (data.pejabat || []).length === 13
    && !!data.objek?.keberhasilan && !!data.kontak
    && !('klien' in data),
    api.status + ' berita=' + (data?.berita || []).length
    + ' pejabat=' + (data?.pejabat || []).length);
  const login = await ambil('/login', 'elbar.my.id');
  cek('/login publik tetap diarahkan Login Petugas',
    login.status === 302
    && login.headers.location === 'https://monalisa.elbar.my.id/',
    login.status + ' ' + login.headers.location);
} finally {
  anak.kill('SIGTERM');
}
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
