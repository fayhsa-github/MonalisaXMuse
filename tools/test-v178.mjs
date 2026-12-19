// Uji v1.78 — tiap menu diklik konten scroll paling atas
// (Fayhsa 16 Des 2026). Akar masalah: tumpukan scroll v1.53
// memulihkan posisi lama untuk semua show() ke layar yang pernah
// dilewati, jadi klik menu yang kedua mendarat di posisi lama.
// Kini: klik menu + navigasi maju baru = paling atas; tombol
// "← Kembali" = posisi daftar pulih (v1.53); Back/Forward browser
// = posisi entri history pulih (v1.59). Tanpa Playwright: perilaku
// show() asli dijalankan di VM dengan stub DOM/history/fetch.
// Jalankan dari root salinan uji: node tools/test-v178.mjs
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
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat

console.log('== Sintaks + versi + definisi ==');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' }); cek('node --check public/app.js', true); }
catch (e) { cek('node --check public/app.js', false, e.message); }
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.08';"));
cek('definisi v1.78 di AGENTS.md sesudah v1.77, sebelum Sebelum push',
  agents.indexOf('## Definisi v1.78') > agents.indexOf('## Definisi v1.77')
  && agents.indexOf('## Definisi v1.78') < agents.indexOf('## Sebelum push'));

console.log('== Statis: pintu navigasi ==');
cek('sidebar menandai klik menu (satu pintu bangunNav, semua menu)',
  app.includes(`onclick="show('\${k}', undefined, {menu:true})"`)
  && !app.includes(`onclick="show('\${k}')"`)
  && app.includes("const klikMenu = !!(opts && opts.menu);"));
cek('11 tombol Kembali menandai opts.kembali (profil/sidang/registrasi/alur/izin/kelompok)',
  (app.match(/\{kembali:true\}/g) || []).length === 11
  && app.includes("const tombolKembali = !!(opts && opts.kembali);"));
cek('pemulihan scroll hanya kembali/history, bukan klik menu',
  app.includes('if (tombolKembali || dariHistory) scrollPulih = NAV_STACK[idxKembali].scrollY || 0;')
  && app.includes('if (klikMenu) {\n    NAV_STACK = [];'));
cek('scroll ke atas instant + window + kontainer utama, ditegaskan sesudah ganti konten',
  app.includes("window.scrollTo({ top: 0, left: 0, behavior: 'instant' })")
  && app.includes("document.querySelector('.app-main')")
  && app.includes('if (scrollPulih === null) scrollKeAtasInstant();'));
cek('Back/Forward tetap lewat popstate + scrollY entri history (v1.59)',
  app.includes("window.addEventListener('popstate'")
  && app.includes('show(st.view, st.arg === null ? undefined : st.arg, { dariHistory: true, scrollY: st.scrollY || 0 })')
  && app.includes("history.scrollRestoration = 'manual'"));
const badanFungsi = (nama) => {
  const i = app.indexOf('function ' + nama);
  return i < 0 ? '' : app.slice(i, i + 900);
};
cek('modal + tab dalam halaman tidak memaksa scroll halaman',
  !badanFungsi('openModal(').includes('scrollKeAtasInstant')
  && !badanFungsi('setProfileTab(').includes('scrollKeAtasInstant')
  && !badanFungsi('showRefTab(').includes('scrollKeAtasInstant'));

// ---------- perilaku show() asli di VM ----------
console.log('== Perilaku: show() asli, stub DOM ==');
function buatElemen() {
  const el = {
    dataset: {}, style: {}, innerHTML: '', textContent: '', scrollTop: 0,
    classList: { toggle() {}, add() {}, remove() {}, contains: () => false },
    querySelectorAll: () => [], querySelector: () => null,
    addEventListener() {}, setAttribute() {}, getAttribute: () => null,
    cloneNode() { return buatElemen(); },
    replaceWith(baru) { elemen['#appView'] = baru; },
  };
  return el;
}
const elemen = { '#appView': buatElemen() };
const handlerWindow = {};
const panggilanScroll = [];
const historyStub = {
  state: null, scrollRestoration: 'auto',
  pushState(st) { this.state = st; },
  replaceState(st) { this.state = st; },
};
const windowStub = {
  scrollY: 0, history: historyStub,
  addEventListener(ev, fn) { (handlerWindow[ev] = handlerWindow[ev] || []).push(fn); },
  scrollTo(arg) {
    const top = typeof arg === 'object' ? arg.top : arguments[1];
    panggilanScroll.push(top);
    windowStub.scrollY = top;
  },
  matchMedia: () => ({ matches: true }),
};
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
  // Hanya /api/me (cek session popstate) yang berhasil; render menu
  // gagal muat data dan menampilkan alert — scroll tetap teruji.
  fetch: async (url) => {
    if (String(url).startsWith('/api/me')) return { ok: true, status: 200, json: async () => ({}) };
    throw new Error('uji tanpa server');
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
;globalThis.__uji = { show, APP_VERSION,
  get ME() { return ME; }, set ME(v) { ME = v; },
  get NAV_STACK() { return NAV_STACK; },
  set FUNGSI_SAYA(v) { FUNGSI_SAYA = v; },
  bisaPutuskanSidangUI, keteranganKeputusanPesertaHTML };`, sandbox);
const U = sandbox.__uji;
cek('VM: APP_VERSION terbaca v1.81', U.APP_VERSION === 'v1.81');

// 1) Klik menu berurutan, lalu menu lama diklik lagi -> paling atas.
await U.show('dashboard', undefined, { menu: true });
windowStub.scrollY = 900; // pengguna menggulir Beranda
await U.show('klien', undefined, { menu: true });
cek('klik menu Klien dari Beranda tergulir -> paling atas', windowStub.scrollY === 0, windowStub.scrollY);
windowStub.scrollY = 700;
await U.show('litmas', undefined, { menu: true });
windowStub.scrollY = 500;
await U.show('dashboard', undefined, { menu: true });
cek('klik menu Beranda yang PERNAH dibuka -> paling atas, bukan posisi lama 900',
  windowStub.scrollY === 0, windowStub.scrollY);
cek('klik menu menjadi akar tumpukan baru', U.NAV_STACK.length === 0, JSON.stringify(U.NAV_STACK));

// 2) Menu yang sedang aktif diklik lagi -> paling atas.
windowStub.scrollY = 600;
await U.show('dashboard', undefined, { menu: true });
cek('klik menu aktif lagi -> paling atas', windowStub.scrollY === 0, windowStub.scrollY);

// 3) Navigasi maju baru (drill-down/tombol ke menu lain) ke layar
//    yang pernah dilewati -> paling atas juga.
await U.show('klien', undefined, { menu: true });
windowStub.scrollY = 800;
await U.show('profil', 5);
cek('buka detail Profil dari daftar tergulir -> paling atas', windowStub.scrollY === 0, windowStub.scrollY);
windowStub.scrollY = 300;
await U.show('klien'); // maju baru tanpa tanda kembali/menu
cek('navigasi maju ke daftar yang pernah dilewati -> paling atas, bukan 800',
  windowStub.scrollY === 0, windowStub.scrollY);

// 4) Tombol "← Kembali" detail -> daftar: posisi daftar pulih.
await U.show('klien', undefined, { menu: true });
windowStub.scrollY = 800;
await U.show('profil', 5);
windowStub.scrollY = 300;
await U.show('klien', undefined, { kembali: true });
cek('tombol Kembali ke daftar -> posisi daftar pulih 800 (v1.53)',
  windowStub.scrollY === 800, windowStub.scrollY);

// 5) Dari detail klik MENU daftar yang sama -> paling atas (bukan pulih).
await U.show('profil', 5);
windowStub.scrollY = 300;
await U.show('klien', undefined, { menu: true });
cek('dari detail klik menu Daftar Klien -> paling atas, bukan pulih',
  windowStub.scrollY === 0, windowStub.scrollY);

// 6) Back/Forward browser: posisi entri history pulih, tidak dipaksa atas.
U.ME = { nama: 'Uji', peran: 'PK' };
await U.show('litmas', undefined, { menu: true });
windowStub.scrollY = 450;
const popstate = (handlerWindow.popstate || [])[0];
cek('handler popstate terpasang', typeof popstate === 'function');
await popstate({ state: { monalisa: true, view: 'klien', arg: null, key: 'klien|', scrollY: 800 } });
await tidur(30);
cek('Back browser -> posisi entri history pulih 800, tidak dipaksa atas (v1.59)',
  windowStub.scrollY === 800, windowStub.scrollY);
await popstate({ state: { monalisa: true, view: 'litmas', arg: null, key: 'litmas|', scrollY: 450 } });
await tidur(30);
cek('Forward browser -> posisi entri history pulih 450',
  windowStub.scrollY === 450, windowStub.scrollY);
cek('semua scroll terprogram instant ke posisi tujuan (tanpa animasi smooth)',
  panggilanScroll.length > 0 && panggilanScroll.every(y => typeof y === 'number'),
  JSON.stringify(panggilanScroll));

console.log('== Submit Keputusan per peserta + menu Sidang tanpa Srikandi ==');
// Akar screenshot Fayhsa 16 Des 2026: peserta Belum diputus hanya
// ada Laporan Peserta. Gerbang tombol = Operator TPP/Admin TU,
// bukan PK penulis, sesudah waktu sidang — benar secara keamanan,
// tetapi baris peserta tidak menjelaskan siapa yang submit.
const srv178 = readFileSync('server.js', 'utf8');
cek('satu definisi gerbang keputusan server untuk PUT + detail',
  srv178.includes('function gerbangKeputusanSidang(user, peserta, sidangRow)')
  && srv178.includes('boleh_putuskan: gerbang ? 0 : 1')
  && srv178.includes('keterangan_keputusan: gerbang ? gerbang.keterangan : null')
  && srv178.includes('keputusan_dicatat_nama')
  && app.includes('it.boleh_putuskan !== undefined')
  && app.includes('function keteranganKeputusanPesertaHTML(it, s)')
  && app.includes('keteranganKeputusanPesertaHTML(it, s)'));
cek('detail sidang menyegarkan fungsi tugas (operator baru langsung lihat tombol)',
  /async function renderSidangDetail\(v, id\) \{[\s\S]{0,120}v\.innerHTML = skeleton\(3\);[\s\S]{0,400}await loadFungsiSaya\(\);/.test(app));
const segSidang = app.slice(app.indexOf('async function renderSidang(v, tabDiminta)'),
  app.indexOf('async function openAjukanKlienModal'));
cek('menu/detail/daftar Sidang TPP TANPA Srikandi/finalisasi sama sekali',
  !segSidang.includes('Srikandi') && !segSidang.includes('finalisasi')
  && !app.includes('finalisasiCardHTML') && !app.includes('finalisasiCell')
  && !app.includes('Status Pengiriman Srikandi')
  && !app.includes('<th>Pengiriman Srikandi</th>'),
  segSidang.match(/.{0,40}(Srikandi|finalisasi).{0,40}/)?.[0] || '');
cek('Tugas Saya tetap action + status Srikandi PK pemilik',
  app.includes('✉ Kirim Srikandi') && app.includes('openKirimSrikandiModal')
  && app.includes('pengiriman_srikandi') && app.includes('finalisasiBadge(ps.status)'));
// Render keterangan asli (VM): non-operator + penulis tidak ada
// tombol tapi ada keterangan; operator ada tombol (boleh dari server).
U.ME = { id: 7, nama: 'Penulis Uji', peran: 'PK' };
U.FUNGSI_SAYA = { fungsi: [{ kode: 'OPERATOR_TPP' }] };
const itPenulis = { id: 1, keputusan: 'Diajukan', litmas_pk_id: 7, klien_pk_id: 7,
  boleh_putuskan: 0,
  keterangan_keputusan: 'Menunggu keputusan — di-submit Operator Sidang TPP/Admin TU lain (PK penulis tidak mencatat keputusan kliennya sendiri)' };
cek('render: penulis-operator tidak bisa putuskan + keterangan Operator lain',
  U.bisaPutuskanSidangUI(itPenulis, {}) === false
  && U.keteranganKeputusanPesertaHTML(itPenulis, {}).includes('di-submit Operator Sidang TPP/Admin TU lain'));
U.ME = { id: 9, nama: 'Kepala Uji', peran: 'KEPALA' };
U.FUNGSI_SAYA = { fungsi: [] };
const itKepala = { id: 1, keputusan: 'Diajukan', litmas_pk_id: 7, boleh_putuskan: 0,
  keterangan_keputusan: 'Menunggu keputusan — di-submit Operator Sidang TPP/Admin TU' };
cek('render: non-operator tidak bisa putuskan + keterangan menunggu Operator',
  U.bisaPutuskanSidangUI(itKepala, {}) === false
  && U.keteranganKeputusanPesertaHTML(itKepala, {}).includes('Menunggu keputusan — di-submit Operator Sidang TPP/Admin TU'));
U.ME = { id: 8, nama: 'Operator Uji', peran: 'PK' };
U.FUNGSI_SAYA = { fungsi: [{ kode: 'OPERATOR_TPP' }] };
const itOperator = { id: 1, keputusan: 'Disetujui', litmas_pk_id: 7, boleh_putuskan: 1,
  keterangan_keputusan: null, keputusan_dicatat_nama: 'Operator Uji',
  keputusan_dicatat_pada: '2026-12-16 10:00:00' };
cek('render: operator bisa putuskan (Ubah) + dicatat siapa/kapan tampil',
  U.bisaPutuskanSidangUI(itOperator, {}) === true
  && U.keteranganKeputusanPesertaHTML(itOperator, {}).includes('Dicatat Operator Uji')
  && U.keteranganKeputusanPesertaHTML(itOperator, {}).includes('2026-12-16 10:00'));

// ---------- server sandbox ----------
const akar178 = process.cwd();
function buatSandbox178() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v178-'));
  cpSync(path.join(akar178, 'server.js'), path.join(dir, 'server.js'));
  cpSync(path.join(akar178, 'hari-libur-skb-2026-2027.json'), path.join(dir, 'hari-libur-skb-2026-2027.json'));
  cpSync(path.join(akar178, 'lib'), path.join(dir, 'lib'), { recursive: true });
  cpSync(path.join(akar178, 'db'), path.join(dir, 'db'), { recursive: true });
  cpSync(path.join(akar178, 'public'), path.join(dir, 'public'), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  cpSync(path.join(akar178, 'tools', 'seed-ref-tindak-pidana.json'), path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar178, 'node_modules'), path.join(dir, 'node_modules'));
  return dir;
}
async function jalankanServer178(dir) {
  const port = 33178 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v178', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
async function login178(base, username, password) {
  const mentah = async (pw) => {
    const r = await fetch(base + '/api/login', { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password: pw }) });
    return { ok: r.ok, status: r.status,
      cookie: (r.headers.get('set-cookie') || '').split(';')[0],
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
async function api178(base, cookie, method, url, body) {
  const r = await fetch(base + url, { method,
    headers: { Cookie: cookie, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}
const dir178 = buatSandbox178();
const sv178 = await jalankanServer178(dir178);
try {
  const admin = await login178(sv178.base, 'admin', 'admin123');
  const fay = await login178(sv178.base, 'fayhsa', 'fayhsa123');
  const kepala = await login178(sv178.base, 'kepala', 'kepala123');
  await api178(sv178.base, admin.cookie, 'POST', '/api/users',
    { username: 'operator178', password: 'uji12345', nama: 'Operator TPP 178',
      peran: 'PK', seksi: 'BKD', nip: '199001012020012178', jabatan_fungsional: 'PK_MUDA' });
  await api178(sv178.base, admin.cookie, 'POST', '/api/users',
    { username: 'pklain178', password: 'uji12345', nama: 'PK Lain 178',
      peran: 'PK', seksi: 'BKD', nip: '199001012020012179', jabatan_fungsional: 'PK_MUDA' });
  const operator = await login178(sv178.base, 'operator178', 'uji12345');
  const pkLain = await login178(sv178.base, 'pklain178', 'uji12345');
  cek('login admin + penulis + kepala + operator + PK lain',
    admin.ok && fay.ok && kepala.ok && operator.ok && pkLain.ok);
  const fungsiRows = ((await api178(sv178.base, admin.cookie, 'GET', '/api/fungsi')).json || {}).fungsi || [];
  const opId = (fungsiRows.find(f => f.kode === 'OPERATOR_TPP') || {}).id;
  // Operator sah + penulis JUGA diberi fungsi Operator (kasus
  // penulis-operator harus tetap ditolak untuk kliennya sendiri).
  await api178(sv178.base, admin.cookie, 'POST', `/api/users/${operator.id}/fungsi`, { fungsi_id: opId });
  await api178(sv178.base, admin.cookie, 'POST', `/api/users/${fay.id}/fungsi`, { fungsi_id: opId });
  const fungsiOperator = await api178(sv178.base, operator.cookie, 'GET', '/api/fungsi/saya');
  cek('fungsi OPERATOR_TPP terpegang operator',
    (fungsiOperator.json.fungsi || []).some(f => f.kode === 'OPERATOR_TPP'));
  const kemarin = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const besok178 = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const jadwal = await api178(sv178.base, operator.cookie, 'POST', '/api/sidang',
    { jenis_sidang: 'LITMAS', tanggal: kemarin, waktu: '09:00', tempat: 'Ruang Sidang Uji 178' });
  cek('operator buat jadwal sidang yang waktunya sudah tiba', jadwal.ok, jadwal.teks.slice(0, 200));
  const sidangId = jadwal.json.id;
  const db178 = new DatabaseSync(path.join(dir178, 'data', 'monalisa.db'));
  const klienId = db178.prepare(`INSERT INTO klien (nama,kategori,no_registrasi,jenis_program,pk_id)
    VALUES ('Klien Contoh 178','Dewasa','REG-CONTOH-178','PB',?)`).run(fay.id).lastInsertRowid;
  const litmasId = db178.prepare(`INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,status,jenis_litmas,pk_id)
    VALUES (?,'178/Lit.PB/16/XII/2026','Lapas Contoh 178',?,'Selesai','PB',?)`)
    .run(klienId, kemarin, fay.id).lastInsertRowid;
  const skId = db178.prepare(`INSERT INTO sidang_klien (sidang_id,litmas_id,klien_id,keputusan,jenis_usulan,asal_permohonan)
    VALUES (?,?,?,'Diajukan','PB','Lapas Contoh 178')`).run(sidangId, litmasId, klienId).lastInsertRowid;
  db178.prepare(`INSERT INTO tugas_pk (pk_id,klien_id,litmas_id,jenis_tugas,status)
    VALUES (?,?,?,'Litmas PB','DIPROSES')`).run(fay.id, klienId, litmasId);
  db178.close();
  const detOp = await api178(sv178.base, operator.cookie, 'GET', `/api/sidang/${sidangId}`);
  const itOp = detOp.json.items[0] || {};
  cek('operator MELIHAT tombol: boleh_putuskan=1, Belum diputus, tanpa keterangan penghalang',
    itOp.boleh_putuskan === 1 && itOp.keputusan === 'Diajukan' && !itOp.keterangan_keputusan,
    JSON.stringify(itOp).slice(0, 300));
  const detFay = await api178(sv178.base, fay.cookie, 'GET', `/api/sidang/${sidangId}`);
  const itFay = detFay.json.items[0] || {};
  cek('penulis-operator TIDAK ada tombol + keterangan Operator lain',
    itFay.boleh_putuskan === 0
    && String(itFay.keterangan_keputusan || '').includes('di-submit Operator Sidang TPP/Admin TU lain'),
    JSON.stringify(itFay).slice(0, 300));
  const detKepala = await api178(sv178.base, kepala.cookie, 'GET', `/api/sidang/${sidangId}`);
  const itKepala = detKepala.json.items[0] || {};
  cek('Kepala/non-operator TIDAK ada tombol + keterangan menunggu Operator',
    itKepala.boleh_putuskan === 0
    && itKepala.keterangan_keputusan === 'Menunggu keputusan — di-submit Operator Sidang TPP/Admin TU',
    JSON.stringify(itKepala).slice(0, 300));
  let put = await api178(sv178.base, fay.cookie, 'PUT', `/api/sidang-klien/${skId}`,
    { keputusan: 'Disetujui', tanggal_keputusan: kemarin });
  cek('penulis-operator submit keputusan kliennya sendiri ditolak 403',
    put.status === 403 && put.teks.includes('Penulis Litmas'), put.teks.slice(0, 200));
  put = await api178(sv178.base, kepala.cookie, 'PUT', `/api/sidang-klien/${skId}`,
    { keputusan: 'Disetujui', tanggal_keputusan: kemarin });
  cek('Kepala baca-saja submit ditolak 403', put.status === 403, put.teks.slice(0, 200));
  put = await api178(sv178.base, pkLain.cookie, 'PUT', `/api/sidang-klien/${skId}`,
    { keputusan: 'Disetujui', tanggal_keputusan: kemarin });
  cek('PK lain submit ditolak 403', put.status === 403, put.teks.slice(0, 200));
  put = await api178(sv178.base, operator.cookie, 'PUT', `/api/sidang-klien/${skId}`,
    { keputusan: 'Disetujui', tanggal_keputusan: kemarin,
      catatan_keputusan: 'Disetujui sidang uji 178', tindak_lanjut: 'Program Aktif' });
  cek('operator submit keputusan berhasil', put.ok, put.teks.slice(0, 200));
  const detSesudah = await api178(sv178.base, fay.cookie, 'GET', `/api/sidang/${sidangId}`);
  const itSesudah = detSesudah.json.items[0] || {};
  cek('hasil tampil untuk penulis: Disetujui + catatan + dicatat siapa/kapan + keterangan Operator lain',
    itSesudah.keputusan === 'Disetujui'
    && itSesudah.catatan_keputusan === 'Disetujui sidang uji 178'
    && itSesudah.keputusan_dicatat_nama === 'Operator TPP 178'
    && !!itSesudah.keputusan_dicatat_pada
    && itSesudah.boleh_putuskan === 0
    && String(itSesudah.keterangan_keputusan || '').includes('Operator Sidang TPP/Admin TU lain'),
    JSON.stringify(itSesudah).slice(0, 350));
  const detOp2 = await api178(sv178.base, operator.cookie, 'GET', `/api/sidang/${sidangId}`);
  cek('operator sesudah diputuskan tetap boleh Ubah Keputusan (boleh_putuskan=1)',
    (detOp2.json.items[0] || {}).boleh_putuskan === 1);
  const detAdmin = await api178(sv178.base, admin.cookie, 'GET', `/api/sidang/${sidangId}`);
  cek('Admin TU MELIHAT tombol Ubah Keputusan (boleh_putuskan=1)',
    (detAdmin.json.items[0] || {}).boleh_putuskan === 1,
    JSON.stringify(detAdmin.json.items[0] || {}).slice(0, 250));
  put = await api178(sv178.base, admin.cookie, 'PUT', `/api/sidang-klien/${skId}`,
    { keputusan: 'Disetujui', tanggal_keputusan: kemarin,
      catatan_keputusan: 'Disetujui sidang uji 178 (dicatat Admin TU)', tindak_lanjut: 'Program Aktif' });
  cek('Admin TU submit/ubah keputusan berhasil', put.ok, put.teks.slice(0, 200));
  const detAdmin2 = await api178(sv178.base, kepala.cookie, 'GET', `/api/sidang/${sidangId}`);
  const itAdmin2 = detAdmin2.json.items[0] || {};
  cek('tercatat siapa yang submit: Administrator TU + kapan, keterangan untuk akun lain',
    itAdmin2.keputusan_dicatat_nama === 'Administrator TU'
    && !!itAdmin2.keputusan_dicatat_pada
    && itAdmin2.catatan_keputusan.includes('dicatat Admin TU')
    && String(itAdmin2.keterangan_keputusan || '').includes('Operator Sidang TPP/Admin TU'),
    JSON.stringify(itAdmin2).slice(0, 350));
  // Admin TU sebagai penulis Litmas peserta lain: tetap ditolak.
  const db178c = new DatabaseSync(path.join(dir178, 'data', 'monalisa.db'));
  const klienAdmin = db178c.prepare(`INSERT INTO klien (nama,kategori,no_registrasi,jenis_program,pk_id)
    VALUES ('Klien Admin Penulis 178','Dewasa','REG-ADMIN-178','PB',?)`).run(admin.id).lastInsertRowid;
  const litmasAdmin = db178c.prepare(`INSERT INTO litmas (klien_id,no_permintaan,status,jenis_litmas,pk_id)
    VALUES (?,'180/Lit.PB/16/XII/2026','Selesai','PB',?)`).run(klienAdmin, admin.id).lastInsertRowid;
  const skAdmin = db178c.prepare(`INSERT INTO sidang_klien (sidang_id,litmas_id,klien_id,keputusan,jenis_usulan)
    VALUES (?,?,?,'Diajukan','PB')`).run(sidangId, litmasAdmin, klienAdmin).lastInsertRowid;
  db178c.close();
  const detAdminPenulis = await api178(sv178.base, admin.cookie, 'GET', `/api/sidang/${sidangId}`);
  const itAdminPenulis = (detAdminPenulis.json.items || []).find(x => Number(x.id) === Number(skAdmin)) || {};
  cek('Admin TU penulis: tidak ada tombol untuk kliennya sendiri + keterangan Operator/Admin lain',
    itAdminPenulis.boleh_putuskan === 0
    && String(itAdminPenulis.keterangan_keputusan || '').includes('Operator Sidang TPP/Admin TU lain'),
    JSON.stringify(itAdminPenulis).slice(0, 300));
  put = await api178(sv178.base, admin.cookie, 'PUT', `/api/sidang-klien/${skAdmin}`,
    { keputusan: 'Disetujui', tanggal_keputusan: kemarin });
  cek('Admin TU penulis submit keputusan kliennya sendiri ditolak 403',
    put.status === 403 && put.teks.includes('Penulis Litmas'), put.teks.slice(0, 200));
  // Waktu sidang belum tiba: operator pun menunggu, keterangan jelas.
  const jadwalBesok = await api178(sv178.base, operator.cookie, 'POST', '/api/sidang',
    { jenis_sidang: 'LITMAS', tanggal: besok178, waktu: '09:00', tempat: 'Ruang Sidang Uji 178' });
  const db178b = new DatabaseSync(path.join(dir178, 'data', 'monalisa.db'));
  const klienBesok = db178b.prepare(`INSERT INTO klien (nama,kategori,no_registrasi,jenis_program,pk_id)
    VALUES ('Klien Besok 178','Dewasa','REG-BESOK-178','PB',?)`).run(fay.id).lastInsertRowid;
  const litmasBesok = db178b.prepare(`INSERT INTO litmas (klien_id,no_permintaan,status,jenis_litmas,pk_id)
    VALUES (?,'179/Lit.PB/17/XII/2026','Selesai','PB',?)`).run(klienBesok, fay.id).lastInsertRowid;
  const skBesok = db178b.prepare(`INSERT INTO sidang_klien (sidang_id,litmas_id,klien_id,keputusan,jenis_usulan)
    VALUES (?,?,?,'Diajukan','PB')`).run(jadwalBesok.json.id, litmasBesok, klienBesok).lastInsertRowid;
  db178b.close();
  const detBesok = await api178(sv178.base, operator.cookie, 'GET', `/api/sidang/${jadwalBesok.json.id}`);
  const itBesok = detBesok.json.items[0] || {};
  cek('sidang belum berlangsung: operator belum ada tombol + keterangan menunggu waktu sidang',
    itBesok.boleh_putuskan === 0
    && String(itBesok.keterangan_keputusan || '').includes('Menunggu waktu sidang'),
    JSON.stringify(itBesok).slice(0, 300));
  put = await api178(sv178.base, operator.cookie, 'PUT', `/api/sidang-klien/${skBesok}`,
    { keputusan: 'Disetujui', tanggal_keputusan: besok178 });
  cek('submit sebelum waktu sidang ditolak 400 (gerbang sama)', put.status === 400, put.teks.slice(0, 200));
  // Tugas Saya PK pemilik tetap memuat action/status Srikandi.
  const tugasFay = await api178(sv178.base, fay.cookie, 'GET', '/api/tugas');
  const rowTugas = (tugasFay.json.rows || tugasFay.json || [])
    .find(x => Number(x.litmas_id) === Number(litmasId));
  const ps = rowTugas && rowTugas.pelaksanaan && rowTugas.pelaksanaan.pengiriman_srikandi;
  cek('Tugas Saya PK pemilik: status/action Srikandi tampil sesudah diputuskan',
    !!ps && ps.diputuskan === 1 && ps.keputusan === 'Disetujui'
    && Number(ps.sidang_id) === Number(sidangId),
    JSON.stringify(ps || {}).slice(0, 300));
} finally {
  await sv178.berhenti();
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
