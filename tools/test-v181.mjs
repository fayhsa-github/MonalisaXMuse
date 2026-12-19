// Uji v1.81 — Kartu loading menu di atas konten seperti
// dashboard (keluhan Fayhsa 16 Des 2026 malam: kartu loading
// particle MONALISA klik menu v1.80 di tengah layar, maunya
// di atas konten seperti loading dashboard). Posisi diukur
// dari topbar + main persis tempat kartu skeleton dashboard,
// selebar konten, tanpa latar sepenuh layar; perilaku v1.80
// utuh (particle, durasi minimum 2000ms (v2.03, sebelumnya 300ms), maks 8 detik,
// pointer-events none, token klik beruntun, reduced-motion).
// Tanpa Playwright: statis + unit fungsi asli stub DOM/geometri.
// Jalankan dari root salinan uji: node tools/test-v181.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat
const srv = readFileSync('server.js', 'utf8');
const schema = readFileSync('db/schema.sql', 'utf8');
const tidur = (ms) => new Promise(r => setTimeout(r, ms));

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.08';"));
cek('definisi v1.81 di AGENTS.md sesudah v1.80, sebelum Sebelum push',
  agents.indexOf('## Definisi v1.81') > agents.indexOf('## Definisi v1.80')
  && agents.indexOf('## Definisi v1.81') < agents.indexOf('## Sebelum push')
  && agents.includes('Kartu Loading Menu di Atas Konten'));

console.log('== Statis: posisi di atas konten, bukan tengah layar ==');
const segCss = css.slice(css.indexOf('/* v1.80 — overlay animasi loading'),
  css.indexOf('/* Hover lift kartu angka dashboard'));
cek('overlay tidak lagi sepenuh layar / tengah / berlatar dim',
  !/#menuLoading\{[^}]*inset:0/.test(segCss) && !segCss.includes('place-items:center')
  && !segCss.includes('background:rgba(246,249,252')
  && !segCss.includes('420px'));
cek('cadangan CSS desktop: bawah topbar, sesudah sidebar 228, menutup kolom konten sampai bawah layar (v2.04)',
  segCss.includes('#menuLoading{position:fixed;top:70px;left:228px;bottom:0;')
  && segCss.includes('width:calc(100vw - 228px)'));
cek('cadangan CSS HP <=900px: bawah topbar, selebar layar penuh (v2.04)',
  segCss.includes('@media(max-width:900px)')
  && segCss.includes('#menuLoading{top:66px;left:0;width:100vw;padding:16px}'));
cek('kartu selebar konten seperti skeleton dashboard, latar buram sehalaman konten (v2.04)',
  segCss.includes('.menu-loading-kartu{width:100%;box-shadow:var(--shadow-lg)}')
  && segCss.includes('background:var(--bg);'));
cek('acuan geometri skeleton dashboard utuh (sidebar 228, main maks 1180 padding 30/28, HP 16)',
  css.includes('.app-shell{display:grid;grid-template-columns:228px 1fr;')
  && css.includes('.app-main main{padding:30px 28px 24px;max-width:1180px;')
  && css.includes('.app-main main{padding:16px}'));
cek('overlay tidak menghalangi klik, di bawah modal, cetak disembunyikan',
  segCss.includes('pointer-events:none;') && segCss.includes('z-index:95;')
  && css.includes('#menuLoading{display:none!important}'));
cek('posisikanLoadingMenu mengukur topbar + main (padding ikut)',
  app.includes('function posisikanLoadingMenu(ov)')
  && app.includes("document.querySelector('.app-main')")
  && app.includes("document.querySelector('.topbar')")
  && app.includes('ov.style.top = Math.round(rTop.bottom)')
  && app.includes('ov.style.left = Math.round(rKolom.left)')
  && app.includes('ov.style.width = Math.round(rKolom.width)'));
cek('posisi dipasang sebelum tampil + diukur ulang satu frame (sesudah scroll atas)',
  app.includes('posisikanLoadingMenu(ov); // v1.81')
  && app.includes('if (seq === menuLoadingSeq) posisikanLoadingMenu(ov);'));

console.log('== Statis: perilaku v1.80 utuh ==');
cek('show() pembungkus overlay, hanya klik menu/pindah menu, login tidak dobel',
  (app.match(/async function show\(view, arg, opts\) \{/g) || []).length === 1
  && app.includes('const sesi = (ME && LOADING_HIDDEN && (klikMenu || view !== CUR_VIEW))')
  && app.includes('finally { if (sesi) selesaiLoadingMenu(sesi); }'));
cek('tanpa durasi minimum di atas data (v2.05) + maks 8 detik utuh',
  app.includes('const MENU_LOADING_MAKS_MS = 8000;') && !app.includes('MENU_LOADING_MIN_MS ='));
cek('kartu overlay sama seperti skeleton dashboard (particle + progress, satu sumber)',
  app.includes("ov.innerHTML = skeleton(3, true, jenis || 'umum');")
  && app.includes("kartuOverlay ? ' menu-loading-kartu' : ''")
  && (app.match(/<b>MONALISA<\/b><p>Memuat data…<\/p>/g) || []).length === 1
  && (app.match(/class="loading-progress"/g) || []).length === 1
  && app.includes("document.querySelector('#menuLoading.tampil .loading-logo-mark')"));
cek('skeleton semua menu berjenis section tujuan: tidak ada skeleton(2), semua cabang showIsi skeleton berjenis (v2.04)',
  !app.includes('skeleton(2)')
  && (app.match(/v\.innerHTML = skeleton\(3, false, skeletonJenisMenu\(view, arg\)\);/g) || []).length >= 31
  && app.includes("if (view === 'dashboard') { setPage('Beranda', ''); v.innerHTML = skeleton(3, false, skeletonJenisMenu(view, arg));"));
cek('reduced-motion: CSS tanpa transisi/particle + JS tanpa durasi minimum',
  css.includes('#menuLoading{transition:none}')
  && app.includes('sembunyikanLoadingMenu(sesi.seq);'));

console.log('== Unit: geometri + klik beruntun + durasi (stub DOM) ==');
{
  const seg = app.slice(app.indexOf('const SKELETON_JENIS_MENU'),
      app.indexOf('// v1.62 — particle portrait logo loading'))
    + app.slice(app.indexOf('const MENU_LOADING_MAKS_MS'),
      app.indexOf('// v1.60 — animasi logo brand overlay loading'));
  let reduced = false, particle = 0;
  const timers = [], elemen = {};
  // Geometri bisa diganti antar-klik (desktop -> HP).
  let geo = { kolom: { left: 228, width: 1212 }, topBottom: 70,
    pad: { paddingTop: '30px', paddingLeft: '28px', paddingRight: '28px' } };
  const buatEl = () => {
    const kelas = new Set();
    return { id: '', innerHTML: '', attrs: {}, style: {},
      classList: { add: c => kelas.add(c), remove: c => kelas.delete(c), contains: c => kelas.has(c) },
      setAttribute(k, v) { this.attrs[k] = v; } };
  };
  const docStub = {
    getElementById: id => elemen[id] || null,
    createElement: () => buatEl(),
    body: { appendChild: el => { elemen[el.id] = el; } },
    querySelector: sel => sel === '.app-main'
      ? { getBoundingClientRect: () => geo.kolom }
      : sel === '.topbar'
        ? { getBoundingClientRect: () => ({ bottom: geo.topBottom }) } : null,
  };
  const api = new Function('document', 'window', 'requestAnimationFrame',
    'setTimeout', 'pasangParticleLogo', 'getComputedStyle',
    seg + '\nreturn { tampilkanLoadingMenu, sembunyikanLoadingMenu, selesaiLoadingMenu, posisikanLoadingMenu };')(
    docStub, { matchMedia: () => ({ matches: reduced }) },
    fn => fn(), (fn, ms) => { timers.push({ fn, ms }); return timers.length; },
    () => { particle++; }, () => geo.pad);

  // Desktop lebar: main terpusat maks 1180 sesudah sidebar.
  const s1 = api.tampilkanLoadingMenu();
  const ov = elemen.menuLoading;
  cek('unit desktop: overlay menutup kolom konten dari bawah topbar (v2.04)',
    ov.style.top === '70px' && ov.style.left === '228px' && ov.style.width === '1212px',
    JSON.stringify(ov.style));
  cek('unit: tampil + kartu MONALISA + particle dipasang + failsafe 8 detik',
    ov.classList.contains('tampil') && ov.innerHTML.includes('<b>MONALISA</b>')
    && particle >= 1 && timers.some(x => x.ms === 8000));
  cek('unit: overlay = kartu particle di atas + siluet section sehalaman di bawahnya (v2.04)',
    ov.innerHTML.indexOf('menu-loading-kartu') < ov.innerHTML.indexOf('skeleton-section')
    && ov.innerHTML.includes('skeleton-halaman')
    && (ov.innerHTML.match(/class="skeleton/g) || []).length >= 35);

  // HP: sidebar sembunyi, main padding 16 selebar layar.
  geo = { kolom: { left: 0, width: 390 }, topBottom: 66,
    pad: { paddingTop: '16px', paddingLeft: '16px', paddingRight: '16px' } };
  const s2 = api.tampilkanLoadingMenu(); // klik menu beruntun
  cek('unit HP: overlay selebar layar dari bawah topbar (v2.04)',
    ov.style.top === '66px' && ov.style.left === '0px' && ov.style.width === '390px',
    JSON.stringify(ov.style));
  api.sembunyikanLoadingMenu(s1.seq);
  cek('unit: token lama tidak menyembunyikan overlay navigasi baru',
    ov.classList.contains('tampil'));
  api.selesaiLoadingMenu(s2);
  cek('unit: selesai cepat overlay langsung hilang tanpa durasi minimum (v2.05)',
    !ov.classList.contains('tampil') && ov.innerHTML === '');
  reduced = true;
  const s3 = api.tampilkanLoadingMenu();
  api.selesaiLoadingMenu(s3);
  cek('unit: reduced-motion langsung hilang tanpa minimum',
    !ov.classList.contains('tampil'));
}
{
  // Stub minim ala test-v180 (tanpa querySelector/style geometri):
  // pengukuran gagal diam-diam, overlay tetap jalan (cadangan CSS).
  const seg = app.slice(app.indexOf('const SKELETON_JENIS_MENU'),
      app.indexOf('// v1.62 — particle portrait logo loading'))
    + app.slice(app.indexOf('const MENU_LOADING_MAKS_MS'),
      app.indexOf('// v1.60 — animasi logo brand overlay loading'));
  const elemen = {};
  const buatEl = () => {
    const kelas = new Set();
    return { id: '', innerHTML: '', attrs: {},
      classList: { add: c => kelas.add(c), remove: c => kelas.delete(c), contains: c => kelas.has(c) },
      setAttribute(k, v) { this.attrs[k] = v; } };
  };
  const api = new Function('document', 'window', 'requestAnimationFrame',
    'setTimeout', 'pasangParticleLogo',
    seg + '\nreturn { tampilkanLoadingMenu, selesaiLoadingMenu };')(
    { getElementById: id => elemen[id] || null, createElement: () => buatEl(),
      body: { appendChild: el => { elemen[el.id] = el; } } },
    { matchMedia: () => ({ matches: true }) },
    fn => fn(), (fn, ms) => 1, () => {});
  let okTanpaGeo = true;
  try {
    const s = api.tampilkanLoadingMenu();
    okTanpaGeo = elemen.menuLoading.classList.contains('tampil');
    api.selesaiLoadingMenu(s);
    okTanpaGeo = okTanpaGeo && !elemen.menuLoading.classList.contains('tampil');
  } catch (e) { okTanpaGeo = false; }
  cek('unit: tanpa geometri DOM tidak crash, cadangan CSS yang bekerja', okTanpaGeo);
}


console.log('== Statis: Berita Acara khusus Operator + Tanggapan PK ==');
cek('penyesuaian v1.81 di AGENTS.md, APP_VERSION tetap v1.81',
  agents.includes('Penyesuaian v1.81 — Berita Acara Sidang Khusus Operator + Absensi/Tanggapan PK + Rekap Cetak')
  && agents.includes('APP_VERSION tetap v1.81'));
cek('tabel tanggapan di schema + migrasi idempoten, unik per PK per sidang',
  schema.includes('CREATE TABLE IF NOT EXISTS sidang_tpp_tanggapan_pk')
  && srv.includes('function migrateV181()')
  && srv.includes('UNIQUE (sidang_id, user_id)'));
cek('gerbang server: edit BA operator/Admin, tanggapan hanya PK peserta',
  srv.includes('function bolehTanggapanPkSidang(user, sidangId)')
  && srv.includes("user.peran === 'PK' && pkPesertaSidang(user.id, sidangId)")
  && srv.includes("app.put('/api/sidang/:id/tanggapan-pk'")
  && srv.includes('Berita Acara Sidang ditulis/diedit khusus Operator Sidang TPP')
  && srv.includes('boleh_ubah_berita_acara: adalahOperatorTpp(req.user) ? 1 : 0')
  && srv.includes('boleh_tanggapan_pk: bolehTanggapanPkSidang(req.user, s.id) ? 1 : 0'));
cek('absensi/TTD/rekap: kolom kehadiran+alasan+TTD, gerbang Hadir/Tidak Hadir, rekap cetak',
  schema.includes("kehadiran TEXT CHECK (kehadiran IN ('Hadir','Tidak Hadir'))")
  && schema.includes('alasan_tidak_hadir TEXT')
  && schema.includes('tanda_tangan TEXT')
  && srv.includes('function rekapAbsensiPkSidang(user, sidangId)')
  && srv.includes('function tandaTanganPngSah(v)')
  && srv.includes("app.get('/api/sidang/:id/rekap-absensi-pk'")
  && srv.includes('tanda tangan canvas per sidang TIDAK wajib lagi') // v2.08 spesimen profil
  && srv.includes('PK yang Tidak Hadir wajib menulis alasan tidak hadir')
  && srv.includes('REKAP ABSENSI PESERTA SIDANG TPP')
  && app.includes('id="sdKehadiranPk"')
  && !app.includes('sdTtdPk') // v2.08 canvas per sidang dihapus
  && app.includes('spesimen tanda tangan dari Profil Saya tertempel di Berita Acara')
  && app.includes('Rekap Absensi Peserta Sidang TPP — Seluruh PK')
  && app.includes('/rekap-absensi-pk'));
cek('UI mengikuti field server: BA baca-saja bukan textarea untuk PK, kolom tanggapan PK peserta',
  app.includes('function beritaAcaraSidangHTML(s)')
  && app.includes('s.boleh_ubah_berita_acara')
  && app.includes('id="sdTanggapanPk"')
  && app.includes('Absensi &amp; Tanggapan Anda sebagai PK Peserta')
  && app.includes("api('/api/sidang/' + id + '/tanggapan-pk'")
  && !app.includes("${bisaUbahSidangUI() ? '' : 'readonly'}"));

// ---------- server sandbox: gerbang BA + tanggapan ----------
console.log('== Server sandbox: Berita Acara + Tanggapan PK ==');
const akar181 = process.cwd();
function buatSandbox181() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v181-'));
  cpSync(path.join(akar181, 'server.js'), path.join(dir, 'server.js'));
  cpSync(path.join(akar181, 'hari-libur-skb-2026-2027.json'), path.join(dir, 'hari-libur-skb-2026-2027.json'));
  cpSync(path.join(akar181, 'lib'), path.join(dir, 'lib'), { recursive: true });
  cpSync(path.join(akar181, 'db'), path.join(dir, 'db'), { recursive: true });
  cpSync(path.join(akar181, 'public'), path.join(dir, 'public'), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  cpSync(path.join(akar181, 'tools', 'seed-ref-tindak-pidana.json'), path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar181, 'node_modules'), path.join(dir, 'node_modules'));
  return dir;
}
async function jalankanServer181(dir) {
  const port = 33181 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v181', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
async function login181(base, username, password) {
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
async function api181(base, cookie, method, url, body) {
  const r = await fetch(base + url, { method,
    headers: { Cookie: cookie, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}
const dir181 = buatSandbox181();
let sv181 = await jalankanServer181(dir181);
try {
  const admin = await login181(sv181.base, 'admin', 'admin123');
  const fay = await login181(sv181.base, 'fayhsa', 'fayhsa123');
  const kepala = await login181(sv181.base, 'kepala', 'kepala123');
  for (const [u, nama, nip] of [['operator181', 'Operator TPP 181', '199001012020012181'],
      ['pkpeserta181', 'PK Peserta 181', '199001012020012182'],
      ['pkbukan181', 'PK Bukan Peserta 181', '199001012020012183']]) {
    await api181(sv181.base, admin.cookie, 'POST', '/api/users',
      { username: u, password: 'uji12345', nama, peran: 'PK', seksi: 'BKD',
        nip, jabatan_fungsional: 'PK_MUDA' });
  }
  const operator = await login181(sv181.base, 'operator181', 'uji12345');
  const pkPeserta = await login181(sv181.base, 'pkpeserta181', 'uji12345');
  const pkBukan = await login181(sv181.base, 'pkbukan181', 'uji12345');
  cek('login admin + PK penulis + kepala + operator + PK peserta lain + PK bukan peserta',
    admin.ok && fay.ok && kepala.ok && operator.ok && pkPeserta.ok && pkBukan.ok);
  const fungsiRows = ((await api181(sv181.base, admin.cookie, 'GET', '/api/fungsi')).json || {}).fungsi || [];
  const opId = (fungsiRows.find(f => f.kode === 'OPERATOR_TPP') || {}).id;
  await api181(sv181.base, admin.cookie, 'POST', `/api/users/${operator.id}/fungsi`, { fungsi_id: opId });
  const kemarin = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const jadwal = await api181(sv181.base, operator.cookie, 'POST', '/api/sidang',
    { jenis_sidang: 'LITMAS', tanggal: kemarin, waktu: '09:00', tempat: 'Ruang Sidang Uji 181' });
  cek('operator buat jadwal sidang', jadwal.ok, jadwal.teks.slice(0, 200));
  const sidangId = jadwal.json.id;
  const db181 = new DatabaseSync(path.join(dir181, 'data', 'monalisa.db'));
  const buatPeserta = (namaKlien, noReg, noLit, pkId) => {
    const klienId = db181.prepare(`INSERT INTO klien (nama,kategori,no_registrasi,jenis_program,pk_id)
      VALUES (?,'Dewasa',?,'PB',?)`).run(namaKlien, noReg, pkId).lastInsertRowid;
    const litmasId = db181.prepare(`INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,status,jenis_litmas,pk_id)
      VALUES (?,?, 'Lapas Contoh 181',?,'Selesai','PB',?)`).run(klienId, noLit, kemarin, pkId).lastInsertRowid;
    const skId = db181.prepare(`INSERT INTO sidang_klien (sidang_id,litmas_id,klien_id,keputusan,jenis_usulan,asal_permohonan)
      VALUES (?,?,?,'Diajukan','PB','Lapas Contoh 181')`).run(sidangId, litmasId, klienId).lastInsertRowid;
    return { klienId, litmasId, skId };
  };
  const pFay = buatPeserta('Klien Contoh 181', 'REG-CONTOH-181', '181/Lit.PB/16/XII/2026', fay.id);
  buatPeserta('Klien Peserta Lain 181', 'REG-LAIN-181', '182/Lit.PB/16/XII/2026', pkPeserta.id);
  db181.close();

  // Operator menulis berita acara; Admin TU juga (cadangan operator).
  let put = await api181(sv181.base, operator.cookie, 'PUT', `/api/sidang/${sidangId}`,
    { berita_acara: 'Sidang dibuka ketua, daftar hadir lengkap, keputusan diambil.' });
  cek('Operator TPP menulis Berita Acara berhasil', put.ok
    && put.json.berita_acara.includes('daftar hadir lengkap'), put.teks.slice(0, 200));
  put = await api181(sv181.base, admin.cookie, 'PUT', `/api/sidang/${sidangId}`,
    { berita_acara: 'Sidang dibuka ketua, daftar hadir lengkap, keputusan diambil. (dirapikan Admin TU)' });
  cek('Admin TU mengedit Berita Acara berhasil (cadangan operator)', put.ok
    && put.json.berita_acara.includes('dirapikan Admin TU'), put.teks.slice(0, 200));

  // PK peserta / pejabat / Kepala / PK bukan peserta: edit BA ditolak.
  for (const [nama, akun] of [['PK penulis peserta', fay], ['PK peserta lain', pkPeserta],
      ['Kepala', kepala], ['PK bukan peserta', pkBukan]]) {
    put = await api181(sv181.base, akun.cookie, 'PUT', `/api/sidang/${sidangId}`,
      { berita_acara: 'BA diubah ' + nama });
    cek(`${nama} mengedit Berita Acara ditolak 403 khusus Operator`,
      put.status === 403 && put.teks.includes('khusus Operator Sidang TPP')
      && put.teks.includes('hanya bisa memberi tanggapan'), put.teks.slice(0, 220));
  }
  const detFay = await api181(sv181.base, fay.cookie, 'GET', `/api/sidang/${sidangId}`);
  cek('detail PK peserta: BA baca terbaca, boleh_ubah=0, boleh_tanggapan=1',
    detFay.json.berita_acara.includes('dirapikan Admin TU')
    && detFay.json.boleh_ubah_berita_acara === 0
    && detFay.json.boleh_tanggapan_pk === 1
    && detFay.json.tanggapan_saya === '', JSON.stringify(detFay.json).slice(0, 300));
  const detKepala = await api181(sv181.base, kepala.cookie, 'GET', `/api/sidang/${sidangId}`);
  cek('detail Kepala: baca-saja, boleh_ubah=0, boleh_tanggapan=0',
    detKepala.json.boleh_ubah_berita_acara === 0
    && detKepala.json.boleh_tanggapan_pk === 0);
  const detBukan = await api181(sv181.base, pkBukan.cookie, 'GET', `/api/sidang/${sidangId}`);
  cek('detail PK bukan peserta: BA + tanggapan tersembunyi, boleh_tanggapan=0',
    !detBukan.json.berita_acara && detBukan.json.berita_acara_tersembunyi === 1
    && detBukan.json.boleh_tanggapan_pk === 0
    && (detBukan.json.tanggapan_pk || []).length === 0);

  const detOpAwal = await api181(sv181.base, operator.cookie, 'GET', `/api/sidang/${sidangId}`);
  cek('rekap Operator sebelum isian: seluruh PK peserta tampil Belum mengisi',
    (detOpAwal.json.rekap_absensi_pk || []).length === 2
    && detOpAwal.json.rekap_absensi_pk.every(r => r.status_absensi === 'Belum mengisi'),
    JSON.stringify(detOpAwal.json.rekap_absensi_pk).slice(0, 300));
  const TTD_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=';
  // v2.08 — Hadir wajib tanggapan saja (spesimen profil yang
  // tertempel); Tidak Hadir wajib alasan.
  put = await api181(sv181.base, fay.cookie, 'PUT', `/api/sidang/${sidangId}/tanggapan-pk`,
    { kehadiran: 'Hadir', tanggapan: 'Setuju tanpa TTD.' });
  cek('Hadir tanpa tanda tangan canvas diterima (v2.08)',
    put.ok && put.json.kehadiran_saya === 'Hadir', put.teks.slice(0, 200));
  put = await api181(sv181.base, fay.cookie, 'PUT', `/api/sidang/${sidangId}/tanggapan-pk`,
    { kehadiran: 'Hadir', tanda_tangan: TTD_PNG });
  cek('Hadir tanpa tanggapan ditolak 400',
    put.status === 400 && put.teks.includes('wajib mengisi tanggapan'), put.teks.slice(0, 200));
  put = await api181(sv181.base, fay.cookie, 'PUT', `/api/sidang/${sidangId}/tanggapan-pk`,
    { kehadiran: 'Hadir', tanggapan: 'Setuju.', tanda_tangan: 'data:image/png;base64,bukanpng' });
  cek('tanda tangan bukan PNG sah diabaikan, tanggapan tetap tersimpan (v2.08)',
    put.ok && put.json.tanggapan_saya === 'Setuju.', put.teks.slice(0, 200));
  put = await api181(sv181.base, pkPeserta.cookie, 'PUT', `/api/sidang/${sidangId}/tanggapan-pk`,
    { kehadiran: 'Tidak Hadir' });
  cek('Tidak Hadir tanpa alasan ditolak 400',
    put.status === 400 && put.teks.includes('wajib menulis alasan'), put.teks.slice(0, 200));
  // PK peserta Hadir: tanggapan + TTD tersimpan; tampil kembali.
  put = await api181(sv181.base, fay.cookie, 'PUT', `/api/sidang/${sidangId}/tanggapan-pk`,
    { kehadiran: 'Hadir', tanggapan: 'Setuju dengan berita acara, mohon tindak lanjut dicatat.',
      tanda_tangan: TTD_PNG });
  cek('PK Hadir simpan tanggapan + tanda tangan canvas berhasil', put.ok
    && put.json.kehadiran_saya === 'Hadir'
    && put.json.tanggapan_saya.includes('Setuju dengan berita acara')
    && put.json.tanda_tangan_saya === TTD_PNG, put.teks.slice(0, 250));
  // PK peserta lain Tidak Hadir: alasan saja, tanggapan/TTD kiriman tidak disimpan.
  put = await api181(sv181.base, pkPeserta.cookie, 'PUT', `/api/sidang/${sidangId}/tanggapan-pk`,
    { kehadiran: 'Tidak Hadir', alasan_tidak_hadir: 'Dinas luar kota, peserta lain 181.',
      tanggapan: 'Tanggapan ini tidak boleh tersimpan', tanda_tangan: TTD_PNG });
  cek('PK Tidak Hadir simpan alasan, tanpa tanggapan/TTD tersimpan', put.ok
    && put.json.kehadiran_saya === 'Tidak Hadir'
    && put.json.alasan_tidak_hadir_saya.includes('Dinas luar kota')
    && put.json.tanggapan_saya === '' && put.json.tanda_tangan_saya === '',
    put.teks.slice(0, 250));
  put = await api181(sv181.base, fay.cookie, 'PUT', `/api/sidang/${sidangId}/tanggapan-pk`,
    { kehadiran: 'Hadir', tanggapan: 'Setuju, dengan catatan penjamin hadir. (revisi)',
      tanda_tangan: TTD_PNG });
  cek('PK peserta mengubah tanggapannya (upsert satu baris)', put.ok
    && put.json.tanggapan_saya.includes('(revisi)')
    && (put.json.tanggapan_pk || []).length === 1, put.teks.slice(0, 250));
  const detFay2 = await api181(sv181.base, fay.cookie, 'GET', `/api/sidang/${sidangId}`);
  cek('absensi+tanggapan+TTD tampil kembali PK pemilik, baris PK lain tidak bocor',
    detFay2.json.kehadiran_saya === 'Hadir'
    && detFay2.json.tanggapan_saya.includes('penjamin hadir')
    && detFay2.json.tanda_tangan_saya === TTD_PNG
    && (detFay2.json.tanggapan_pk || []).length === 1
    && (detFay2.json.rekap_absensi_pk || []).length === 1
    && !JSON.stringify(detFay2.json.tanggapan_pk).includes('peserta lain'));
  const detOp = await api181(sv181.base, operator.cookie, 'GET', `/api/sidang/${sidangId}`);
  cek('Operator merekap absensi seluruh PK: Hadir+tanggapan+TTD, Tidak Hadir+alasan tanpa TTD',
    detOp.json.boleh_ubah_berita_acara === 1 && detOp.json.boleh_tanggapan_pk === 0
    && (detOp.json.tanggapan_pk || []).length === 2
    && (detOp.json.rekap_absensi_pk || []).length === 2
    && detOp.json.rekap_absensi_pk.some(r => r.status_absensi === 'Hadir'
      && r.tanggapan.includes('penjamin hadir') && r.tanda_tangan === TTD_PNG)
    && detOp.json.rekap_absensi_pk.some(r => r.status_absensi === 'Tidak Hadir'
      && r.alasan_tidak_hadir.includes('peserta lain')
      && !r.tanggapan && !r.tanda_tangan),
    JSON.stringify(detOp.json.rekap_absensi_pk).slice(0, 400));
  const detKepala2 = await api181(sv181.base, kepala.cookie, 'GET', `/api/sidang/${sidangId}`);
  cek('Kepala membaca daftar tanggapan PK (baca-saja)',
    (detKepala2.json.tanggapan_pk || []).length === 2);

  // Yang tidak berhak menulis tanggapan ditolak server.
  for (const [nama, akun] of [['PK bukan peserta', pkBukan],
      ['Operator bukan peserta', operator], ['Admin TU', admin], ['Kepala', kepala]]) {
    put = await api181(sv181.base, akun.cookie, 'PUT', `/api/sidang/${sidangId}/tanggapan-pk`,
      { kehadiran: 'Hadir', tanggapan: 'Tanggapan ' + nama, tanda_tangan: TTD_PNG });
    cek(`${nama} menulis tanggapan PK ditolak 403`, put.status === 403,
      put.teks.slice(0, 220));
  }
  put = await api181(sv181.base, fay.cookie, 'PUT', `/api/sidang/${sidangId}/tanggapan-pk`,
    { kehadiran: 'Hadir', tanggapan: 'x'.repeat(5001), tanda_tangan: TTD_PNG });
  cek('tanggapan >5000 karakter ditolak 400', put.status === 400, put.teks.slice(0, 160));

  // Laporan sidang memuat BA + tanggapan tersaring scope.
  const lapOp = await api181(sv181.base, operator.cookie, 'GET', `/api/sidang/${sidangId}/laporan`);
  cek('Laporan Operator memuat Berita acara + Absensi/Tanggapan kedua PK',
    lapOp.ok && lapOp.teks.includes('Berita acara:')
    && lapOp.teks.includes('Absensi &amp; Tanggapan PK:')
    && lapOp.teks.includes('penjamin hadir')
    && lapOp.teks.includes('peserta lain'));
  const rekapOp = await api181(sv181.base, operator.cookie, 'GET',
    `/api/sidang/${sidangId}/rekap-absensi-pk`);
  cek('Cetak Rekap Absensi Operator: tabel seluruh PK + tanggapan + TTD + alasan',
    rekapOp.ok && rekapOp.teks.includes('REKAP ABSENSI PESERTA SIDANG TPP')
    && rekapOp.teks.includes('PK Peserta') && rekapOp.teks.includes('Tanda Tangan')
    && rekapOp.teks.includes('penjamin hadir')
    && rekapOp.teks.includes('Alasan: Dinas luar kota')
    && rekapOp.teks.includes('src="data:image/png;base64,')
    && rekapOp.teks.includes('Hadir: 1') && rekapOp.teks.includes('Tidak Hadir: 1'),
    rekapOp.teks.slice(0, 300));
  const rekapKepala = await api181(sv181.base, kepala.cookie, 'GET',
    `/api/sidang/${sidangId}/rekap-absensi-pk?unduh=1`);
  cek('Kepala bisa cetak/unduh rekap absensi seluruh PK',
    rekapKepala.ok && rekapKepala.teks.includes('REKAP ABSENSI'));
  const rekapFay = await api181(sv181.base, fay.cookie, 'GET',
    `/api/sidang/${sidangId}/rekap-absensi-pk`);
  cek('Rekap PK peserta hanya barisnya sendiri',
    rekapFay.ok && rekapFay.teks.includes('penjamin hadir')
    && !rekapFay.teks.includes('peserta lain'));
  const rekapBukan = await api181(sv181.base, pkBukan.cookie, 'GET',
    `/api/sidang/${sidangId}/rekap-absensi-pk`);
  cek('PK bukan peserta rekap absensi ditolak 403', rekapBukan.status === 403);
  const lapFay = await api181(sv181.base, fay.cookie, 'GET',
    `/api/sidang/${sidangId}/laporan?sidang_klien_id=${pFay.skId}`);
  cek('Laporan peserta PK hanya tanggapan PK peserta itu',
    lapFay.ok && lapFay.teks.includes('penjamin hadir')
    && !lapFay.teks.includes('peserta lain'));

  // Restart server di DB yang sama: migrasi idempoten + tanggapan utuh.
  await sv181.berhenti();
  sv181 = await jalankanServer181(dir181);
  const fay2 = await login181(sv181.base, 'fayhsa', 'fayhsa123');
  const detRestart = await api181(sv181.base, fay2.cookie, 'GET', `/api/sidang/${sidangId}`);
  cek('sesudah restart DB lama: BA + absensi/tanggapan/TTD PK utuh tampil kembali',
    fay2.ok && detRestart.json.berita_acara.includes('dirapikan Admin TU')
    && detRestart.json.kehadiran_saya === 'Hadir'
    && detRestart.json.tanggapan_saya.includes('penjamin hadir')
    && detRestart.json.tanda_tangan_saya === TTD_PNG);
  // Hapus tanggapan sendiri dengan kosong.
  put = await api181(sv181.base, fay2.cookie, 'PUT', `/api/sidang/${sidangId}/tanggapan-pk`,
    { tanggapan: '' });
  const detHapus = await api181(sv181.base, fay2.cookie, 'GET', `/api/sidang/${sidangId}`);
  cek('isian kosong menghapus absensi/tanggapan sendiri',
    put.ok && detHapus.json.tanggapan_saya === ''
    && (detHapus.json.tanggapan_pk || []).length === 0);
} finally {
  await sv181.berhenti();
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
