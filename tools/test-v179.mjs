// Uji v1.79 — menu Sidang TPP + Antrean Sidang TPP digabung jadi
// SATU menu sidebar "Sidang TPP" bertab "Antrean | Jadwal & Hasil"
// (Fayhsa 16 Des 2026). Tab Antrean = isi menu Antrean lama
// (Litmas Layak anev belum didaftarkan ke jadwal), tab Jadwal &
// Hasil = isi menu Sidang TPP lama (jadwal, peserta, hasil
// keputusan). Hash lama #/antrian-tpp tetap jalan ke tab Antrean,
// detail #/sidang/<id> tetap jalan. Visibilitas tab = visibilitas
// menu lamanya; gerbang server tidak berubah. Tanpa Playwright:
// perilaku show()/navItems()/renderSidang() asli di VM stub DOM +
// server sandbox.
// Jalankan dari root salinan uji: node tools/test-v179.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import vm from 'node:vm';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const app = readFileSync('public/app.js', 'utf8');
const srv = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat

console.log('== Sintaks + versi + definisi ==');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' }); cek('node --check public/app.js', true); }
catch (e) { cek('node --check public/app.js', false, e.message); }
try { execFileSync('node', ['--check', 'server.js'], { stdio: 'pipe' }); cek('node --check server.js', true); }
catch (e) { cek('node --check server.js', false, e.message); }
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.85';"));
cek('definisi v1.79 di AGENTS.md sesudah v1.78, sebelum Sebelum push',
  agents.indexOf('## Definisi v1.79') > agents.indexOf('## Definisi v1.78')
  && agents.indexOf('## Definisi v1.79') < agents.indexOf('## Sebelum push'));

console.log('== Statis: satu menu, dua tab, alias lama ==');
const segNav = app.slice(app.indexOf('function navItems()'), app.indexOf('function bangunNav()'));
cek('sidebar: tepat satu menu Sidang TPP, menu Antrean terpisah hilang',
  (segNav.match(/\['sidang', 'Sidang TPP'/g) || []).length === 1
  && !segNav.includes("['antrian-tpp'")
  && !app.includes("['antrian-tpp', 'Antrean Sidang TPP'"));
cek('menu gabungan tampil bila tab Antrean atau Jadwal tampil',
  segNav.includes("if (k === 'sidang') return bisaLihatTabAntreanSidang() || bisaLihatTabJadwalSidang();")
  && app.includes("const PERAN_TAB_ANTREAN_SIDANG_V179 = ['KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'PK', 'ADMIN_TU'];")
  && app.includes("function bisaLihatTabJadwalSidang() { return hakLihat('sidang') !== false; }"));
const segRenderSidang = app.slice(app.indexOf('async function renderSidang(v, tabDiminta)'),
  app.indexOf('async function openAjukanKlienModal'));
cek('tab urutan Antrean | Jadwal & Hasil, tab tak berhak tidak dirender',
  segRenderSidang.indexOf("gantiTabSidang('antrean')\">Antrean</button>") >= 0
  && segRenderSidang.indexOf("gantiTabSidang('antrean')\">Antrean</button>")
    < segRenderSidang.indexOf("gantiTabSidang('jadwal')\">Jadwal &amp; Hasil</button>")
  && segRenderSidang.includes('${bolehAntrean ?')
  && segRenderSidang.includes('${bolehJadwal ?')
  && segRenderSidang.includes('role="tablist" aria-label="Sidang TPP"'));
cek('isi tab Antrean = menu lama (jadwal ringkas + kasus Layak + Daftarkan)',
  app.includes('Kasus Layak Sidang (${rows.length})')
  && app.includes("onclick=\"openDaftarSidangModal(${a.litmas_id})\">Daftarkan</button>")
  && app.includes("api('/api/antrian-tpp')")
  && app.includes("api('/api/sidang/jadwal')"));
cek('isi tab Jadwal & Hasil = menu lama (cari/filter + daftar jadwal)',
  segRenderSidang.includes('id="sdQ"')
  && segRenderSidang.includes('id="sidangList"')
  && segRenderSidang.includes('loadSidangList();'));
cek('hash lama #/antrian-tpp tetap dikenal + dinormalisasi ke tab Antrean',
  app.includes("'sidang','antrian-tpp','alur'")
  && app.includes("if (view === 'antrian-tpp') { view = 'sidang'; arg = 'antrean'; }")
  && app.includes("if (view === 'sidang' && (arg === undefined || arg === null || arg === '')) arg = 'antrean';")
  && !app.includes("show('antrian-tpp')"));
cek('tautan dalam aplikasi ke tab sesuai konteks',
  (app.match(/show\('sidang', 'antrean'\)/g) || []).length >= 3 // v1.80 tombol Monitoring dihapus
  && (app.match(/show\('sidang', 'jadwal'\)/g) || []).length >= 3
  && app.includes("show('sidang', 'jadwal', {kembali:true})")
  && app.includes('← Kembali ke Jadwal &amp; Hasil'));
const badanGantiTab = app.slice(app.indexOf('async function gantiTabSidang'),
  app.indexOf('/* ---------- Fungsi Tugas'));
cek('klik tab tidak memaksa scroll, hash/history diperbarui di tempat',
  !badanGantiTab.includes('scrollKeAtasInstant')
  && badanGantiTab.includes('history.replaceState')
  && badanGantiTab.includes("navHash('sidang', tab)"));
cek('klik menu tetap scroll paling atas (v1.78 utuh)',
  app.includes("onclick=\"show('${k}', undefined, {menu:true})\"")
  && app.includes('const klikMenu = !!(opts && opts.menu);')
  && app.includes('if (scrollPulih === null) scrollKeAtasInstant();'));
cek('menu/detail/daftar Sidang TPP TANPA Srikandi/finalisasi (v1.78 utuh)',
  !segRenderSidang.includes('Srikandi') && !segRenderSidang.includes('finalisasi')
  && !app.includes('Status Pengiriman Srikandi'));
cek('Tugas Saya tetap action + status Srikandi PK pemilik',
  app.includes('✉ Kirim Srikandi') && app.includes('openKirimSrikandiModal')
  && app.includes('pengiriman_srikandi'));
cek('gerbang server antrean tidak berubah (matriks sidang/lihat + OPERATOR_TPP)',
  srv.includes("app.get('/api/antrian-tpp', requireAuth, requireMatrixOrFungsi('sidang', 'lihat', ['OPERATOR_TPP'], 'KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'PK', 'ADMIN_TU')")
  && srv.includes('function gerbangKeputusanSidang(user, peserta, sidangRow)'));
cek('teks modul sidang Hak Akses menyebut kedua tab',
  srv.includes("deskripsi: 'Sidang TPP — tab Antrean (Layak anev belum terdaftar) & Jadwal & Hasil (jadwal, peserta, keputusan)'"));

// ---------- perilaku asli di VM ----------
console.log('== Perilaku: show()/navItems()/tab asli, stub DOM ==');
const elemen = {};
function buatElemen() {
  return {
    dataset: {}, style: {}, innerHTML: '', textContent: '', scrollTop: 0,
    classList: { toggle() {}, add() {}, remove() {}, contains: () => false },
    querySelector: (s) => elemen[s] || (elemen[s] = buatElemen()),
    querySelectorAll: () => [],
    addEventListener() {}, setAttribute() {}, getAttribute: () => null,
    cloneNode() { return buatElemen(); },
    replaceWith(baru) { elemen['#appView'] = baru; },
  };
}
elemen['#appView'] = buatElemen();
const handlerWindow = {};
const historyStub = {
  state: null, scrollRestoration: 'auto', urlTerakhir: '',
  pushState(st, _j, url) { this.state = st; this.urlTerakhir = url; },
  replaceState(st, _j, url) { this.state = st; this.urlTerakhir = url; },
};
const windowStub = {
  scrollY: 0, history: historyStub,
  addEventListener(ev, fn) { (handlerWindow[ev] = handlerWindow[ev] || []).push(fn); },
  scrollTo(arg) { windowStub.scrollY = typeof arg === 'object' ? arg.top : arguments[1]; },
  matchMedia: () => ({ matches: true }),
};
const JADWAL_UJI = { id: 5, no_sidang: 'TPP-UJI-5', tanggal: '2027-01-10', waktu: '09:00',
  tempat: 'Ruang Uji', ketua: 'Kepala Uji', peserta: 'PK Uji', status: 'Terjadwal',
  jumlah_peserta: 1, jenis_sidang_label: 'Sidang Litmas (Antrean)',
  pendaftaran_terbuka: 1, pendaftaran_label: 'Pendaftaran terbuka' };
const sandbox = {
  window: windowStub,
  document: {
    body: buatElemen(), documentElement: buatElemen(), head: buatElemen(),
    querySelector: (s) => elemen[s] || (elemen[s] = buatElemen()),
    querySelectorAll: () => [],
    getElementById: (id) => elemen['#' + id] || (elemen['#' + id] = buatElemen()),
    addEventListener() {}, createElement: () => buatElemen(),
  },
  history: historyStub,
  location: { href: 'http://uji/', hash: '' },
  navigator: {},
  URLSearchParams, URL, FormData, Blob, FileReader: class {},
  fetch: async (url) => {
    const u = String(url);
    const jawab = (data) => ({ ok: true, status: 200, json: async () => data });
    if (u.startsWith('/api/me')) return jawab({});
    if (u.startsWith('/api/fungsi/saya')) return jawab({ fungsi: [] });
    if (u.startsWith('/api/antrian-tpp')) return jawab([{ id: 11, litmas_id: 21, klien_id: 31,
      klien_nama: 'Klien Antrean Uji', no_registrasi: 'REG-UJI-1', kategori: 'Dewasa',
      litmas_jenis: 'PB', litmas_no: '1/Lit.PB/01/I/2027', pk_nama: 'PK Uji', pk_id: 7,
      boleh_daftar: 1, tgl_lolos_anev: '2027-01-02' }]);
    if (u.startsWith('/api/sidang/jadwal')) return jawab([JADWAL_UJI]);
    if (u.startsWith('/api/sidang/5')) return jawab({ ...JADWAL_UJI, berita_acara: '',
      items: [{ id: 9, klien_id: 31, klien_nama: 'Klien Antrean Uji',
        litmas_no: '1/Lit.PB/01/I/2027', jenis_usulan: 'PB', asal_permohonan: 'Lapas Uji',
        keputusan: 'Diajukan', boleh_putuskan: 0,
        keterangan_keputusan: 'Menunggu keputusan — di-submit Operator Sidang TPP/Admin TU' }] });
    if (u.startsWith('/api/sidang')) return jawab({ rows: [JADWAL_UJI], total: 1, page: 1, totalPages: 1, limit: 20 });
    throw new Error('uji tanpa server: ' + u);
  },
  MutationObserver: class { observe() {} },
  requestAnimationFrame: (fn) => { fn(); return 1; },
  setTimeout, clearTimeout,
  setInterval: () => 0, clearInterval: () => {},
  console,
};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(app + `
;globalThis.__uji = { show, gantiTabSidang, navItems, bisaLihatTabAntreanSidang,
  bisaLihatTabJadwalSidang, APP_VERSION,
  get ME() { return ME; }, set ME(v) { ME = v; },
  get HAK() { return HAK; }, set HAK(v) { HAK = v; },
  get SIDANG_TAB() { return SIDANG_TAB; },
  get CUR_VIEW() { return CUR_VIEW; } };`, sandbox);
const U = sandbox.__uji;
await tidur(50); // boot IIFE /api/me stub selesai dulu, jangan menimpa ME uji
const isiTab = () => (elemen['#sidangTabIsi'] || {}).innerHTML || '';
const isiApp = () => (elemen['#appView'] || {}).innerHTML || '';
cek('VM: APP_VERSION terbaca v1.81', U.APP_VERSION === 'v1.81');

U.ME = { id: 7, nama: 'PK Uji', peran: 'PK' };
U.HAK = null;
const kunciNav = U.navItems().map(([k]) => k);
cek('sidebar PK: Sidang TPP ada sekali, Antrean Sidang TPP tidak ada',
  kunciNav.filter(k => k === 'sidang').length === 1
  && !kunciNav.includes('antrian-tpp'), kunciNav.join(','));

// Klik menu dari posisi tergulir -> tab Antrean + paling atas.
windowStub.scrollY = 900;
await U.show('sidang', undefined, { menu: true });
await tidur(30);
cek('klik menu Sidang TPP -> tab Antrean aktif + scroll paling atas',
  U.SIDANG_TAB === 'antrean' && windowStub.scrollY === 0
  && isiApp().includes('aria-selected="true" class="active" onclick="gantiTabSidang(\'antrean\')">Antrean</button>')
  && isiApp().indexOf('>Antrean</button>') < isiApp().indexOf('>Jadwal &amp; Hasil</button>'),
  isiApp().slice(0, 300));
cek('tab Antrean memuat kasus Layak + tombol Daftarkan + jadwal ringkas',
  isiTab().includes('Klien Antrean Uji')
  && isiTab().includes('Kasus Layak Sidang (1)')
  && isiTab().includes('openDaftarSidangModal(21)')
  && isiTab().includes('TPP-UJI-5'), isiTab().slice(0, 300));
cek('hash klik menu = #/sidang/antrean',
  historyStub.urlTerakhir === '#/sidang/antrean'
  && historyStub.state.view === 'sidang' && historyStub.state.arg === 'antrean',
  historyStub.urlTerakhir);

// Klik tab Jadwal & Hasil: tanpa scroll, hash diperbarui.
windowStub.scrollY = 640;
await U.gantiTabSidang('jadwal');
await tidur(30);
cek('klik tab Jadwal & Hasil: scroll tidak dipaksa, daftar jadwal tampil',
  U.SIDANG_TAB === 'jadwal' && windowStub.scrollY === 640
  && (elemen['#sidangList'] || {}).innerHTML.includes('TPP-UJI-5')
  && historyStub.urlTerakhir === '#/sidang/jadwal',
  `${windowStub.scrollY} ${historyStub.urlTerakhir}`);
cek('kartu pengingat antrean di tab Jadwal membuka tab Antrean',
  (elemen['#antreanSidangCard'] || {}).innerHTML.includes("gantiTabSidang('antrean')")
  && (elemen['#antreanSidangCard'] || {}).innerHTML.includes('1 kasus dalam Antrean Sidang TPP'));

// Alias lama show('antrian-tpp') -> tab Antrean menu gabungan.
windowStub.scrollY = 500;
await U.show('antrian-tpp');
await tidur(30);
cek("alias lama show('antrian-tpp') -> tab Antrean, CUR_VIEW sidang, atas",
  U.CUR_VIEW === 'sidang' && U.SIDANG_TAB === 'antrean'
  && windowStub.scrollY === 0 && isiTab().includes('Klien Antrean Uji'),
  `${U.CUR_VIEW} ${U.SIDANG_TAB} ${windowStub.scrollY} ${isiTab().slice(0, 200)}`);

// Detail jadwal tetap jalan + kembali ke tab Jadwal posisi pulih.
await U.show('sidang', 'jadwal', { menu: true });
await tidur(30);
windowStub.scrollY = 800;
await U.show('sidang', 5);
await tidur(30);
cek('detail #/sidang/5: peserta + Hasil Sidang + keterangan, tanpa Srikandi/tombol submit',
  isiApp().includes('Peserta terdaftar (1)')
  && isiApp().includes('Hasil Sidang')
  && isiApp().includes('Belum diputus')
  && isiApp().includes('Menunggu keputusan — di-submit Operator Sidang TPP/Admin TU')
  && !isiApp().includes('Submit Keputusan</button>')
  && !isiApp().includes('Srikandi')
  && isiApp().includes('← Kembali ke Jadwal &amp; Hasil'),
  isiApp().slice(0, 300));
windowStub.scrollY = 300;
await U.show('sidang', 'jadwal', { kembali: true });
await tidur(30);
cek('tombol Kembali detail -> tab Jadwal & Hasil, posisi daftar pulih 800',
  U.SIDANG_TAB === 'jadwal' && windowStub.scrollY === 800,
  `${U.SIDANG_TAB} ${windowStub.scrollY}`);

// Back browser ke entri lama antrian-tpp -> tab Antrean + scroll entri.
const popstate = (handlerWindow.popstate || [])[0];
await popstate({ state: { monalisa: true, view: 'antrian-tpp', arg: null, key: 'antrian-tpp|', scrollY: 450 } });
await tidur(30);
cek('Back ke entri lama antrian-tpp -> tab Antrean, scroll pulih 450',
  U.CUR_VIEW === 'sidang' && U.SIDANG_TAB === 'antrean' && windowStub.scrollY === 450,
  `${U.CUR_VIEW} ${U.SIDANG_TAB} ${windowStub.scrollY}`);

// Visibilitas tab = menu lama: matriks sidang lihat mati untuk PK.
U.ME = { id: 7, nama: 'PK Uji', peran: 'PK' };
U.HAK = { sidang: { lihat: false } };
cek('matriks sidang lihat mati: tab Antrean tetap, tab Jadwal hilang, menu tetap ada',
  U.bisaLihatTabAntreanSidang() === true
  && U.bisaLihatTabJadwalSidang() === false
  && U.navItems().some(([k]) => k === 'sidang'));
await U.show('sidang', 'jadwal');
await tidur(30);
cek('minta tab Jadwal saat tak berhak -> jatuh tab Antrean, tab Jadwal tidak dirender',
  U.SIDANG_TAB === 'antrean'
  && isiApp().includes('>Antrean</button>')
  && !isiApp().includes('>Jadwal &amp; Hasil</button>'));
// Peran di luar daftar antrean lama tetapi matriks sidang lihat hidup.
U.ME = { id: 8, nama: 'Lain Uji', peran: 'PERAN_LAIN' };
U.HAK = { sidang: { lihat: true } };
cek('peran luar daftar antrean lama: tab Antrean hilang, tab Jadwal tetap, menu tetap ada',
  U.bisaLihatTabAntreanSidang() === false
  && U.bisaLihatTabJadwalSidang() === true
  && U.navItems().some(([k]) => k === 'sidang'));
await U.show('sidang', 'antrean');
await tidur(30);
cek('minta tab Antrean saat tak berhak -> jatuh tab Jadwal, tab Antrean tidak dirender',
  U.SIDANG_TAB === 'jadwal'
  && !isiApp().includes('>Antrean</button>')
  && isiApp().includes('>Jadwal &amp; Hasil</button>'));
U.HAK = null;

// ---------- server sandbox ----------
console.log('== Server sandbox: jadwal/hasil/keputusan + gerbang antrean ==');
const akar179 = process.cwd();
function buatSandbox179() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v179-'));
  cpSync(path.join(akar179, 'server.js'), path.join(dir, 'server.js'));
  cpSync(path.join(akar179, 'hari-libur-skb-2026-2027.json'), path.join(dir, 'hari-libur-skb-2026-2027.json'));
  cpSync(path.join(akar179, 'lib'), path.join(dir, 'lib'), { recursive: true });
  cpSync(path.join(akar179, 'db'), path.join(dir, 'db'), { recursive: true });
  cpSync(path.join(akar179, 'public'), path.join(dir, 'public'), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  cpSync(path.join(akar179, 'tools', 'seed-ref-tindak-pidana.json'), path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar179, 'node_modules'), path.join(dir, 'node_modules'));
  return dir;
}
async function jalankanServer179(dir) {
  const port = 33179 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v179', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
async function login179(base, username, password) {
  const mentah = async (pw) => {
    const r = await fetch(base + '/api/login', { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password: pw }) });
    return { ok: r.ok, status: r.status,
      cookie: (r.headers.getSetCookie ? r.headers.getSetCookie() : [r.headers.get('set-cookie') || ''])
        .map(c => String(c).split(';')[0]).join('; '),
      body: await r.json().catch(() => ({})) };
  };
  let h = await mentah(password);
  if (!h.ok) h = await mentah(password + 'X1');
  if (h.ok && h.body.user && h.body.user.must_change_password) {
    const lama = (await mentah(password)).ok ? password : password + 'X1';
    await fetch(base + '/api/change-password', { method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: h.cookie },
      body: JSON.stringify({ lama, baru: password + 'X1' }) });
    h = await mentah(password + 'X1');
  }
  h.id = h.body.user && h.body.user.id;
  return h;
}
async function api179(base, cookie, method, url, body) {
  const r = await fetch(base + url, { method,
    headers: { Cookie: cookie, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}
const dir179 = buatSandbox179();
const sv179 = await jalankanServer179(dir179);
try {
  const admin = await login179(sv179.base, 'admin', 'admin123');
  const fay = await login179(sv179.base, 'fayhsa', 'fayhsa123');
  const kepala = await login179(sv179.base, 'kepala', 'kepala123');
  await api179(sv179.base, admin.cookie, 'POST', '/api/users',
    { username: 'operator179', password: 'uji12345', nama: 'Operator TPP 179',
      peran: 'PK', seksi: 'BKD', nip: '199001012020012179', jabatan_fungsional: 'PK_MUDA' });
  const operator = await login179(sv179.base, 'operator179', 'uji12345');
  await api179(sv179.base, admin.cookie, 'POST', '/api/users',
    { username: 'pklain179', password: 'uji12345', nama: 'PK Lain 179',
      peran: 'PK', seksi: 'BKD', nip: '199001012020012180', jabatan_fungsional: 'PK_MUDA' });
  const pkLain = await login179(sv179.base, 'pklain179', 'uji12345');
  cek('login admin + penulis + kepala + operator + PK lain',
    admin.ok && fay.ok && kepala.ok && operator.ok && pkLain.ok);
  const fungsiRows = ((await api179(sv179.base, admin.cookie, 'GET', '/api/fungsi')).json || {}).fungsi || [];
  const opId = (fungsiRows.find(f => f.kode === 'OPERATOR_TPP') || {}).id;
  await api179(sv179.base, admin.cookie, 'POST', `/api/users/${operator.id}/fungsi`, { fungsi_id: opId });

  const kemarin = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const jadwal = await api179(sv179.base, operator.cookie, 'POST', '/api/sidang',
    { jenis_sidang: 'LITMAS', tanggal: kemarin, waktu: '09:00', tempat: 'Ruang Sidang Uji 179' });
  cek('operator buat jadwal sidang (tab Jadwal & Hasil)', jadwal.ok, jadwal.teks.slice(0, 200));
  const sidangId = jadwal.json.id;
  const db179 = new DatabaseSync(path.join(dir179, 'data', 'monalisa.db'));
  const klienId = db179.prepare(`INSERT INTO klien (nama,kategori,no_registrasi,jenis_program,pk_id)
    VALUES ('Klien Contoh 179','Dewasa','REG-CONTOH-179','PB',?)`).run(fay.id).lastInsertRowid;
  const litmasId = db179.prepare(`INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,status,jenis_litmas,pk_id)
    VALUES (?,'179/Lit.PB/16/XII/2026','Lapas Contoh 179',?,'Selesai','PB',?)`)
    .run(klienId, kemarin, fay.id).lastInsertRowid;
  const skId = db179.prepare(`INSERT INTO sidang_klien (sidang_id,litmas_id,klien_id,keputusan,jenis_usulan,asal_permohonan)
    VALUES (?,?,?,'Diajukan','PB','Lapas Contoh 179')`).run(sidangId, litmasId, klienId).lastInsertRowid;
  db179.close();

  const daftar = await api179(sv179.base, fay.cookie, 'GET', '/api/sidang');
  const rowsDaftar = (daftar.json && (daftar.json.rows || daftar.json)) || [];
  cek('daftar jadwal tab Jadwal & Hasil memuat jadwal operator',
    daftar.ok && rowsDaftar.some(s => Number(s.id) === Number(sidangId)),
    daftar.teks.slice(0, 200));
  const jadwalRingkas = await api179(sv179.base, fay.cookie, 'GET', '/api/sidang/jadwal');
  cek('jadwal ringkas tab Antrean memuat jadwal yang sama',
    jadwalRingkas.ok && (jadwalRingkas.json || []).some(s => Number(s.id) === Number(sidangId)));
  const antreanFay = await api179(sv179.base, fay.cookie, 'GET', '/api/antrian-tpp');
  cek('endpoint antrean tab Antrean jalan untuk PK penulis (array)',
    antreanFay.ok && Array.isArray(antreanFay.json), antreanFay.teks.slice(0, 200));

  const detOp = await api179(sv179.base, operator.cookie, 'GET', `/api/sidang/${sidangId}`);
  cek('detail hasil: operator boleh_putuskan=1 (Submit Keputusan tampil)',
    (detOp.json.items[0] || {}).boleh_putuskan === 1,
    JSON.stringify(detOp.json.items[0] || {}).slice(0, 250));
  const detFay = await api179(sv179.base, fay.cookie, 'GET', `/api/sidang/${sidangId}`);
  cek('detail hasil: penulis tidak ada tombol + keterangan Operator',
    (detFay.json.items[0] || {}).boleh_putuskan === 0
    && String((detFay.json.items[0] || {}).keterangan_keputusan || '').includes('Operator Sidang TPP/Admin TU'));
  let put = await api179(sv179.base, fay.cookie, 'PUT', `/api/sidang-klien/${skId}`,
    { keputusan: 'Disetujui', tanggal_keputusan: kemarin });
  cek('penulis submit keputusan ditolak 403', put.status === 403, put.teks.slice(0, 200));
  put = await api179(sv179.base, kepala.cookie, 'PUT', `/api/sidang-klien/${skId}`,
    { keputusan: 'Disetujui', tanggal_keputusan: kemarin });
  cek('Kepala baca-saja submit ditolak 403', put.status === 403, put.teks.slice(0, 200));
  put = await api179(sv179.base, operator.cookie, 'PUT', `/api/sidang-klien/${skId}`,
    { keputusan: 'Disetujui', tanggal_keputusan: kemarin,
      catatan_keputusan: 'Disetujui sidang uji 179', tindak_lanjut: 'Program Aktif' });
  cek('operator Submit Keputusan berhasil (hasil tampil di tab Jadwal & Hasil)',
    put.ok, put.teks.slice(0, 200));
  const detSesudah = await api179(sv179.base, fay.cookie, 'GET', `/api/sidang/${sidangId}`);
  const itSesudah = detSesudah.json.items[0] || {};
  cek('hasil per peserta tampil: Disetujui + catatan + dicatat operator',
    itSesudah.keputusan === 'Disetujui'
    && itSesudah.catatan_keputusan === 'Disetujui sidang uji 179'
    && itSesudah.keputusan_dicatat_nama === 'Operator TPP 179',
    JSON.stringify(itSesudah).slice(0, 300));

  // Matriks sidang lihat dimatikan Admin TU untuk PK: gerbang server
  // antrean tetap menolak PK biasa persis seperti sebelum gabung
  // menu; pemegang fungsi OPERATOR_TPP tetap lolos lewat fungsi.
  const matriksOff = await api179(sv179.base, admin.cookie, 'PUT', '/api/hak-akses',
    { perubahan: [
      { modul: 'sidang', peran: 'PK', boleh_lihat: 0, boleh_buat: 0, boleh_ubah: 0, boleh_hapus: 0 },
      { modul: 'sidang', peran: 'ADMIN_TU', boleh_lihat: 0, boleh_buat: 0, boleh_ubah: 0, boleh_hapus: 0 }] });
  cek('Admin TU mematikan lihat sidang PK + Admin TU di matriks', matriksOff.ok, matriksOff.teks.slice(0, 200));
  // PK tetap lihat efektif lewat fungsi otomatis TUGAS_PK (sidang
  // lihat) — persis menu Sidang TPP lama yang juga memakai hak
  // efektif yang sama; Admin TU tanpa fungsi itu lihatnya mati.
  const hakPkLain = await api179(sv179.base, pkLain.cookie, 'GET', '/api/hak-akses/saya');
  cek('hak saya PK: sidang lihat tetap hidup lewat fungsi otomatis TUGAS_PK (seperti menu lama)',
    !!(hakPkLain.json.modul && hakPkLain.json.modul.sidang)
    && hakPkLain.json.modul.sidang.lihat === true,
    JSON.stringify(hakPkLain.json.modul && hakPkLain.json.modul.sidang));
  const hakAdmin = await api179(sv179.base, admin.cookie, 'GET', '/api/hak-akses/saya');
  cek('hak saya Admin TU: sidang lihat mati (tab Jadwal & Hasil hilang, tab Antrean tetap)',
    !!(hakAdmin.json.modul && hakAdmin.json.modul.sidang)
    && hakAdmin.json.modul.sidang.lihat === false,
    JSON.stringify(hakAdmin.json.modul && hakAdmin.json.modul.sidang));
  const hakOp = await api179(sv179.base, operator.cookie, 'GET', '/api/hak-akses/saya');
  cek('hak saya operator: sidang lihat tetap hidup lewat fungsi OPERATOR_TPP',
    !!(hakOp.json.modul && hakOp.json.modul.sidang)
    && hakOp.json.modul.sidang.lihat === true);
  const antreanTertutup = await api179(sv179.base, pkLain.cookie, 'GET', '/api/antrian-tpp');
  cek('matriks mati: /api/antrian-tpp PK biasa 403 seperti sebelum gabung menu',
    antreanTertutup.status === 403, antreanTertutup.teks.slice(0, 200));
  const antreanOperator = await api179(sv179.base, operator.cookie, 'GET', '/api/antrian-tpp');
  cek('matriks mati: operator TPP tetap lolos antrean lewat fungsi',
    antreanOperator.ok && Array.isArray(antreanOperator.json),
    antreanOperator.teks.slice(0, 200));
} finally {
  await sv179.berhenti();
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
