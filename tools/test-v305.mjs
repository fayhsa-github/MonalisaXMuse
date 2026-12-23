// Uji v3.05 — pakai klien lama di wizard registrasi
// langsung terpilih (Fayhsa 23 Des 2026 00:24 WIB: klik nama
// klien lama lanjut ke Penjamin belum terpilih, harus cari
// lagi). Satu pintu regWizPilihKlienLama untuk picker Klien
// sudah ada + NIK duplikat + tombol "Pakai klien lama ini":
// state wizard terisi, penjamin aktif lama terbawa ke tab
// Penjamin, tanpa penjamin aktif jujur kosong, hanya membaca
// (tunda-simpan v3.01 utuh, nol antrean, penjamin lama tidak
// berubah), isian wizard lain tidak hilang, ganti klien lama
// lain memperbarui penjamin. Modal Ganti Klien: picker
// terisi + alasan dipertahankan. Data samaran, sandbox
// database kosong terpisah, tanpa Playwright: fungsi wizard
// asli diekstrak dari public/app.js dan dijalankan melawan
// API sandbox. Jalankan: node tools/test-v305.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { DatabaseSync } from 'node:sqlite';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 400)}`); }
}
function nodeCheck(p) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); return true; }
  catch { return false; }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const seg = (dari, sampai) => {
  const a = app.indexOf(dari);
  const b = sampai ? app.indexOf(sampai, a + 1) : -1;
  if (a < 0 || (sampai && b < 0)) throw new Error('segmen tidak ketemu: ' + dari);
  return app.slice(a, b < 0 ? undefined : b);
};

console.log('== Sintaks + versi + definisi ==');
cek('node --check app/server', nodeCheck('public/app.js') && nodeCheck('server.js'));
cek('APP_VERSION v3.05 satu sumber',
  app.includes("const APP_VERSION = 'v3.34';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.05 sesudah v3.04 + aturan hidup',
  arsip.indexOf('## Definisi v3.05') > arsip.indexOf('## Definisi v3.04')
  && agents.includes('Memilih klien lama satu pintu (v3.05'));

console.log('== Satu pintu pilih klien lama (statik) ==');
const segHelper = seg('async function regWizPilihKlienLama(id)', 'async function regWizNext1()');
cek('helper mengeset state + memuat penjamin/kedudukan, hanya membaca',
  segHelper.includes('REGW.klienId = k.id') && segHelper.includes("REGW.modeKlien = 'ada'")
  && segHelper.includes('REGW.klienLama = true')
  && segHelper.includes('await regWizLoadPenjamin()')
  && segHelper.includes('await regWizLoadKedudukan()')
  && !/method:\s*'(POST|PUT|DELETE)'/.test(segHelper)
  && !segHelper.includes('regWizPastikanRegistrasi'));
cek('tiga jalur memakai helper yang sama (picker + NIK duplikat + Pakai)',
  app.includes('regWizPilihKlienLama(kid)')
  && app.includes('regWizPilihKlienLama(dup.id)')
  && app.includes('regWizPilihKlienLama(id)'));
const segPakai = seg('async function pakaiKlienLamaWizard(id, nama)', 'let _rapikanTimer');
cek('Pakai tidak lagi mengisi picker sesudah refresh async (akar bug)',
  !segPakai.includes('wKlienAdaSel') && !segPakai.includes('wKlienAdaQ')
  && segPakai.includes('regWizSimpanDraft()')
  && segPakai.includes('REGW.step = 1'));
cek('modal Ganti Klien: picker helper existing + alasan dipertahankan',
  segPakai.includes("pilihKlienSaran('gkKlien', id, nama)")
  && segPakai.includes("document.getElementById('gkAlasan')")
  && segPakai.includes('klik Ganti Klien untuk memakai'));
cek('muatan basi tidak menimpa pilihan baru (penjamin + kedudukan)',
  app.includes('hasil muatan klien sebelumnya tidak menimpa pilihan baru')
  && (app.match(/Number\(REGW\.klienId\) === Number\(kid\)/g) || []).length >= 3);
cek('toast jujur tanpa penjamin aktif, tidak menyuruh cari lagi',
  segPakai.includes('Belum ada penjamin aktif — isi penjamin baru di tab Penjamin')
  && !/toast\([^)]*cari lagi/.test(segPakai));

// ---------- server sandbox (database kosong terpisah) ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v305-'));
  for (const f of ['server.js', 'hari-libur-skb-2026-2027.json'])
    cpSync(path.join(akar, f), path.join(dir, f));
  for (const d of ['lib', 'db', 'public'])
    cpSync(path.join(akar, d), path.join(dir, d), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  if (existsSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json')))
    cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'),
      path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  return dir;
}
let portBerikut = 35650 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v305-rahasia-sandbox' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_MODEL_BACKGROUND; delete env.MONALISA_PDFKIT_NONAKTIF;
  const anak = spawn('node', ['server.js'],
    { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 240000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null)
      throw new Error('server uji mati:\n' + keluaran.slice(-2000));
    try { const r = await fetch(base + '/'); if (r.ok) break; }
    catch (e) { /* belum siap */ }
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
async function login(base, username, password) {
  const mentah = async (pw) => {
    const r = await fetch(base + '/api/login', { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password: pw }) });
    return { ok: r.ok, status: r.status,
      cookie: (r.headers.getSetCookie ? r.headers.getSetCookie() : [])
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
  return { ...h, id: h.body.user && h.body.user.id };
}

console.log('== Sandbox v3.05 ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const appJs = await (await fetch(sv.base + '/app.js')).text();
  cek('app.js terlayani v3.05 + helper satu pintu',
    appJs.includes("const APP_VERSION = 'v3.34';")
    && appJs.includes('async function regWizPilihKlienLama(id)'));
  const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
  cek('login Kasubsi Registrasi sandbox', reg.ok && !!reg.id);

  const hariIni = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
  const dbPath = path.join(dir, 'data', 'monalisa.db');
  const baca = (fn) => { const d = new DatabaseSync(dbPath, { readOnly: true }); try { d.exec('PRAGMA busy_timeout=10000'); return fn(d); } finally { d.close(); } };
  const hitung = (sql, ...a) => baca(d => d.prepare(sql).get(...a).c);

  // Tiga klien lama samaran: A berpenjamin aktif + riwayat,
  // B berpenjamin aktif lain, C tanpa penjamin sama sekali.
  const dbUji = new DatabaseSync(dbPath);
  const buatKlienLama = (nama, noreg) => Number(dbUji.prepare(`INSERT INTO klien
    (no_registrasi,nama,tempat_lahir,tgl_lahir,jenis_kelamin,kategori,
     agama,jenis_program,pasal,asal,status,alamat,jenis_penyerahan,lokasi_serah_terima)
    VALUES (?,?, 'Kota Samaran','1990-01-01','L','Dewasa','Islam','PB',
     '114','Lapas Samaran','Aktif','Jl. Samaran No. 5','LITMAS','Bapas Induk')`)
    .run(noreg, nama).lastInsertRowid);
  const aId = buatKlienLama('Klien Lama Samaran 305A', '0305/DW/XII/2026');
  const bId = buatKlienLama('Klien Lama Samaran 305B', '0306/DW/XII/2026');
  const cId = buatKlienLama('Klien Lama Samaran 305C', '0307/DW/XII/2026');
  const buatPenjamin = (klienId, nama, status) => Number(dbUji.prepare(
    `INSERT INTO penjamin (klien_id,nama,hubungan,no_telp,status,dibuat_oleh,tgl_daftar)
     VALUES (?,?, 'Istri','08120000305',?,?,?)`)
    .run(klienId, nama, status, reg.id, hariIni).lastInsertRowid);
  const pjA = buatPenjamin(aId, 'Penjamin Aktif Samaran 305A', 'Aktif');
  const pjARiwayat = buatPenjamin(aId, 'Penjamin Riwayat Samaran 305A', 'Tidak Aktif');
  const pjB = buatPenjamin(bId, 'Penjamin Aktif Samaran 305B', 'Aktif');
  dbUji.close();
  const regAwal = hitung('SELECT COUNT(*) c FROM registrasi');

  // Harness: fungsi wizard asli dari public/app.js, api()
  // diarahkan ke sandbox dengan cookie Registrasi; DOM
  // seperlunya (elemen palsu) untuk draft + picker modal.
  const panggilanApi = [];
  const elemen = new Map();
  const buatElemen = (id) => {
    if (!elemen.has(id)) elemen.set(id, {
      id, value: '', checked: false, type: 'text', innerHTML: '',
      dataset: {}, classList: { add() {}, remove() {}, contains: () => false },
      dispatchEvent() { return true; },
    });
    return elemen.get(id);
  };
  let inputWizard = [];
  const toasts = [];
  const ctx = {
    console, setTimeout, clearTimeout,
    ME: { id: reg.id, nama: 'Petugas Samaran 305' },
    todayISO: () => hariIni,
    esc: (s) => String(s ?? ''),
    noRegTampil: (k) => (k && (k.no_registrasi || k.no_reg)) || '',
    programLabel: (p) => p || '-',
    fmtTgl: (t) => t || '-',
    modalTabsHTML: () => '',
    penjaminFormHTML: () => '<form id="formPenjaminBaru305"></form>',
    penjaminKelKec: () => '',
    regWizModeKlienHTML: () => '<div>mode klien</div>',
    regWizKlienFormHTML: () => '<div>form klien baru</div>',
    regWizProgramForJenis: () => '',
    Event: class { constructor(tipe) { this.type = tipe; } },
    _pickerTimers: {}, _pickerSeq: {},
    $: (sel) => (sel.startsWith('#') ? buatElemen(sel.slice(1)) : null),
    document: {
      getElementById: (id) => (elemen.has(id) ? elemen.get(id) : null),
      querySelectorAll: () => inputWizard,
    },
    window: {},
    toast: (pesan, jenis) => toasts.push({ pesan, jenis }),
    refreshRegWizard: () => { ctx._refresh = (ctx._refresh || 0) + 1; },
    openGantiKlienModalIsi: () => {
      // Tiru render ulang badan modal: picker + alasan lahir
      // kosong lagi, seperti openGantiKlienModalIsi asli.
      buatElemen('gkIsi'); buatElemen('gkKlienSel'); buatElemen('gkKlienQ');
      buatElemen('gkKlienSaran'); buatElemen('gkAlasan').value = '';
    },
    api: async (url, opsi = {}) => {
      const method = opsi.method || 'GET';
      panggilanApi.push({ method, url });
      const r = await fetch(sv.base + url, {
        method,
        headers: { Cookie: reg.cookie, ...(opsi.body ? { 'Content-Type': 'application/json' } : {}) },
        body: opsi.body,
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { const e = new Error(j.error || ('HTTP ' + r.status)); e.status = r.status; e.data = j; throw e; }
      return j;
    },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  const kodeWizard = [
    'let REGW = null; let _gkMode = "baru";',
    seg('function freshRegW()', 'function regTahapBadge'),
    seg('function regWizTundaSimpan()', '// v1.48 — baris registrasi dibuat'),
    seg('function regWizSimpanDraft()', 'function regWizGo(i)'),
    seg('function regWizStep1HTML()', 'function regWizKlienPayload()'),
    seg('async function regWizPilihKlienLama(id)', 'async function regWizNext1()'),
    seg('function regWizPerluPenjamin()', 'async function regWizAddPenjamin()'),
    seg('async function regWizLoadKedudukan()', '// v1.59 — Litmas berjalan'),
    seg('function pilihKlienSaran(prefix, id, label)', 'async function searchKlienPicker'),
    seg('async function pakaiKlienLamaWizard(id, nama)', 'let _rapikanTimer'),
  ].join('\n');
  vm.runInContext(kodeWizard, ctx);

  // Petugas mengetik nama di form klien baru + isian lain
  // sudah disiapkan (draft Penjamin + pemohon + form layanan).
  vm.runInContext(`REGW = freshRegW();
    REGW.pemohon = 'Lapas Samaran 305';
    REGW.layananForm.jenis = 'Litmas PB';
    REGW.draftIsian = { 1: { wPjNama: 'Penjamin Disiapkan 305' } };`, ctx);
  inputWizard = [{ id: 'wNama', value: 'Klien Lama Samaran 305A', type: 'text' },
    { id: 'wNik', value: '3171000000000305', type: 'text' }];
  panggilanApi.length = 0; toasts.length = 0;
  await vm.runInContext(`pakaiKlienLamaWizard(${aId}, 'Klien Lama Samaran 305A')`, ctx);

  const st = vm.runInContext(`({ klienId: REGW.klienId, nama: REGW.klien && REGW.klien.nama,
    modeKlien: REGW.modeKlien, klienLama: REGW.klienLama, regId: REGW.regId,
    step: REGW.step, tunda: regWizTundaSimpan(),
    penjamin: (REGW.penjamin || []).map(p => [p.id, p.nama, p.status]),
    pemohon: REGW.pemohon, jenisLayanan: REGW.layananForm.jenis,
    draft0: REGW.draftIsian && REGW.draftIsian[0], draft1: REGW.draftIsian && REGW.draftIsian[1],
    pulihkan: !!REGW._pulihkanDraft })`, ctx);
  cek('1. sekali klik klien terpilih sungguhan di state wizard',
    Number(st.klienId) === aId && st.nama === 'Klien Lama Samaran 305A'
    && st.modeKlien === 'ada' && st.klienLama === true && !st.regId,
    JSON.stringify(st));
  const htmlStep1 = vm.runInContext('regWizStep1HTML()', ctx);
  cek('1. tab Data Klien menampilkan nama terpilih + belum tersimpan',
    htmlStep1.includes('Klien lama dipilih') && htmlStep1.includes('Klien Lama Samaran 305A')
    && htmlStep1.includes('belum tersimpan'));
  cek('2. lanjut tab Penjamin, penjamin aktif lama terbawa',
    st.step === 1 && st.penjamin.some(p => Number(p[0]) === pjA && p[2] === 'Aktif')
    && st.penjamin.some(p => Number(p[0]) === pjARiwayat && p[2] === 'Tidak Aktif'),
    JSON.stringify(st.penjamin));
  const htmlStep2 = vm.runInContext('regWizStep2HTML()', ctx);
  cek('2. tab Penjamin menampilkan penjamin lama terpilih tinggal periksa',
    htmlStep2.includes('Penjamin Aktif Samaran 305A') && htmlStep2.includes('Dipakai')
    && htmlStep2.includes('Penjamin aktif sudah ada')
    && htmlStep2.includes('Klien Lama Samaran 305A')
    && !htmlStep2.includes('Klien belum dipilih'));
  cek('3. klik hanya membaca (semua GET), nol registrasi/antrean tertulis',
    panggilanApi.length > 0 && panggilanApi.every(p => p.method === 'GET')
    && hitung('SELECT COUNT(*) c FROM registrasi') === regAwal,
    JSON.stringify(panggilanApi));
  cek('3. tunda-simpan v3.01: berlabel belum tersimpan, penjamin lama tidak berubah',
    st.tunda === true
    && baca(d => d.prepare('SELECT status FROM penjamin WHERE id=?').get(pjA).status) === 'Aktif'
    && baca(d => d.prepare('SELECT status FROM penjamin WHERE id=?').get(pjARiwayat).status) === 'Tidak Aktif');
  cek('4. isian wizard lain tidak hilang (draft + pemohon + form layanan)',
    st.draft0 && st.draft0.wNama === 'Klien Lama Samaran 305A' && st.draft0.wNik === '3171000000000305'
    && st.draft1 && st.draft1.wPjNama === 'Penjamin Disiapkan 305'
    && st.pemohon === 'Lapas Samaran 305' && st.jenisLayanan === 'Litmas PB'
    && st.pulihkan === true,
    JSON.stringify(st));
  buatElemen('wPjNama').value = '';
  vm.runInContext('regWizPulihkanDraft()', ctx);
  cek('4. draft isian Penjamin yang disiapkan pulih di tab Penjamin',
    buatElemen('wPjNama').value === 'Penjamin Disiapkan 305');

  // Ganti pilihan ke klien lama lain: penjamin ikut berganti,
  // pilihan penjamin/lewati klien sebelumnya tidak menempel.
  vm.runInContext(`REGW.penjaminDipilihId = ${pjARiwayat};
    REGW.penjaminSkipped = true; REGW.penjaminSkippedAlasan = 'alasan lama 305';`, ctx);
  panggilanApi.length = 0;
  await vm.runInContext(`pakaiKlienLamaWizard(${bId}, 'Klien Lama Samaran 305B')`, ctx);
  const stB = vm.runInContext(`({ klienId: REGW.klienId, dipilih: REGW.penjaminDipilihId,
    skipped: REGW.penjaminSkipped, alasan: REGW.penjaminSkippedAlasan,
    penjamin: (REGW.penjamin || []).map(p => [p.id, p.nama, p.status]) })`, ctx);
  const htmlB = vm.runInContext('regWizStep2HTML()', ctx);
  cek('4. ganti klien lama lain: penjamin terbawa berganti, tidak menempel yang lama',
    Number(stB.klienId) === bId && stB.dipilih === null && stB.skipped === false
    && stB.penjamin.length === 1 && Number(stB.penjamin[0][0]) === pjB
    && htmlB.includes('Penjamin Aktif Samaran 305B')
    && !htmlB.includes('Penjamin Aktif Samaran 305A'),
    JSON.stringify(stB));

  // Klien lama tanpa penjamin aktif: jujur kosong, siap isi baru.
  toasts.length = 0;
  await vm.runInContext(`pakaiKlienLamaWizard(${cId}, 'Klien Lama Samaran 305C')`, ctx);
  const htmlC = vm.runInContext('regWizStep2HTML()', ctx);
  cek('2. tanpa penjamin aktif: tab Penjamin jujur kosong/siap isi baru',
    htmlC.includes('Belum ada penjamin') && htmlC.includes('formPenjaminBaru305')
    && !htmlC.includes('Penjamin aktif sudah ada')
    && toasts.some(t => t.pesan.includes('Belum ada penjamin aktif')),
    htmlC.slice(0, 300));
  cek('3. sesudah semua klik tetap nol registrasi baru + penjamin server utuh',
    hitung('SELECT COUNT(*) c FROM registrasi') === regAwal
    && baca(d => d.prepare('SELECT status FROM penjamin WHERE id=?').get(pjB).status) === 'Aktif');

  // Modal Ganti Klien: tombol yang sama mengisi picker +
  // alasan dipertahankan, tinggal klik Ganti Klien.
  buatElemen('gkIsi'); buatElemen('gkAlasan').value = 'Salah pilih samaran 305';
  toasts.length = 0;
  await vm.runInContext(`pakaiKlienLamaWizard(${aId}, 'Klien Lama Samaran 305A')`, ctx);
  cek('5. modal Ganti Klien: pilihan terisi tanpa cari lagi + alasan utuh',
    buatElemen('gkKlienSel').value === String(aId)
    && buatElemen('gkKlienQ').value === 'Klien Lama Samaran 305A'
    && buatElemen('gkAlasan').value === 'Salah pilih samaran 305'
    && vm.runInContext('_gkMode', ctx) === 'ada'
    && toasts.some(t => t.pesan.includes('klik Ganti Klien untuk memakai')),
    JSON.stringify({ sel: buatElemen('gkKlienSel').value, q: buatElemen('gkKlienQ').value,
      alasan: buatElemen('gkAlasan').value }));
  elemen.delete('gkIsi');
} finally {
  await sv.berhenti();
}
console.log(`\nHasil v3.05: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
