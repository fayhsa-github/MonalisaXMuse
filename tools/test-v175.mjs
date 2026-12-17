// Uji v1.75 — Hapus Cetak Surat Pernyataan Kesanggupan Klien
// (permintaan Fayhsa 16 Des 2026: hilangkan di semua menu/
// permukaan) + seksi Pelimpahan/Pengakhiran/Pernyataan
// hanya untuk klien Sedang Dibimbing. Audit: hanya 2 tombol di Profil Klien 360
// (kepala profil + seksi Lampiran IV SE 208), tanpa menu
// cetak/modal/endpoint khusus. Yang bukan cetak tetap:
// pencatatan status pernyataan, orientasi, riwayat penjamin,
// Cetak Laporan Klien. Tanpa Playwright: test otomatis +
// cek cepat server sandbox.
// Jalankan dari root salinan uji: node tools/test-v175.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
function nodeCheck(p) { try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); return true; } catch { return false; } }
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const srv = readFileSync('server.js', 'utf8');
const app = readFileSync('public/app.js', 'utf8');
const idx = readFileSync('public/index.html', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');

console.log('== Sintaks + versi + definisi ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v1.95',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v1.95';"));
cek('definisi v1.75 di AGENTS.md sebelum Sebelum push',
  agents.indexOf('## Definisi v1.75') >= 0
  && agents.indexOf('## Definisi v1.75') < agents.indexOf('## Sebelum push')
  && agents.includes('Hapus Cetak Surat Pernyataan Kesanggupan Klien'));

console.log('== Permukaan cetak pernyataan hilang di semua tempat ==');
for (const [nama, isi] of [['public/app.js', app], ['public/index.html', idx], ['server.js', srv]]) {
  cek(`${nama}: tanpa cetakPernyataan`, !isi.includes('cetakPernyataan'));
  cek(`${nama}: tanpa label Cetak Surat Pernyataan`, !/Cetak Surat Pernyataan/i.test(isi));
  cek(`${nama}: tanpa wadah pernyataanPrint`, !isi.includes('pernyataanPrint'));
}
cek('isi dokumen cetak Lampiran IV hilang dari app.js',
  !app.includes('SURAT PERNYATAAN KESANGGUPAN KLIEN')
  && !app.includes('Menyatakan dengan sesungguhnya sanggup menjalani pembimbingan'));
cek('tidak ada endpoint cetak pernyataan di server',
  !/pernyataan[^\n]{0,40}cetak|cetak[^\n]{0,40}pernyataan/i.test(srv));

console.log('== Yang bukan cetak tetap utuh ==');
cek('seksi status pernyataan Profil 360 tetap (checkbox+tanggal+simpan)',
  app.includes('function pernyataanSectionHTML(k)')
  && app.includes('${pernyataanSectionHTML(k)}')
  && app.includes('id="pernyataanChk"') && app.includes('id="pernyataanTgl"')
  && app.includes('Simpan Status Pernyataan')
  && app.includes('async function savePernyataan(kid)'));
cek('simpan status tetap lewat PUT tahapan bersama',
  app.includes("api('/api/klien/' + kid + '/tahapan', { method: 'PUT'")
  && srv.includes("'pernyataan_kesanggupan_tgl'"));
cek('checkbox orientasi pernyataan tetap',
  app.includes('id="mOrPernyataan"') && app.includes('Pernyataan kesanggupan ditandatangani'));
cek('riwayat pernyataan penjamin tetap (termasuk Cetak Laporan)',
  app.includes('Pernyataan Penjamin (riwayat)') && app.includes('pernyataan penjamin (riwayat)'));
console.log('== Seksi Pelimpahan/Pengakhiran/Pernyataan hanya Sedang Dibimbing ==');
cek('helper kanonis Sedang Dibimbing = keaktifan aktif',
  app.includes("function klienSedangDibimbingUI(k) { return !!k && k.keaktifan === 'aktif'; }"));
cek('ketiga fungsi seksi bergerbang di awal fungsi',
  (app.match(/if \(!klienSedangDibimbingUI\(k\)\) return '';/g) || []).length === 3);
// Render nyata fungsi seksi hasil ekstrak dari app.js (stub seperlunya)
{
  const ambil = (mulai, akhir) => app.slice(app.indexOf(mulai), app.indexOf(akhir, app.indexOf(mulai)));
  const kode = `
    const INST = { nama_singkat: 'Bapas Uji' };
    const PELIMPAHAN_JENIS = [{ kode: 'PEMINDAHAN', label: 'Pemindahan' }];
    const esc = (x) => String(x ?? '');
    const fmtTgl = (x) => x || '-';
    const tanggalPengingatH7 = (x) => x;
    function klienSedangDibimbingUI(k) { return !!k && k.keaktifan === 'aktif'; }
    function bisaPengakhiranUI() { return true; } // v1.95 gerbang peran tombol satu pintu
    ${ambil('function pelimpahanSectionHTML(k)', 'async function openPelimpahanModal')}
    ${ambil('function pengakhiranSectionHTML(k)', 'function openPengakhiranModal')}
    ${ambil('function pernyataanSectionHTML(k)', 'async function savePernyataan')}
    return { pelimpahanSectionHTML, pengakhiranSectionHTML, pernyataanSectionHTML };`;
  const fn = new Function(kode)();
  const dasar = { id: 175, pelimpahan: [], tgl_akhir: '2027-01-01', pernyataan_kesanggupan: 0 };
  for (const keaktifan of ['belum_aktif', 'litmas_saja', 'berakhir', undefined]) {
    const k = { ...dasar, keaktifan };
    cek(`keaktifan=${keaktifan}: ketiga seksi sembunyi`,
      fn.pelimpahanSectionHTML(k) === '' && fn.pengakhiranSectionHTML(k) === ''
      && fn.pernyataanSectionHTML(k) === '');
  }
  const aktif = { ...dasar, keaktifan: 'aktif' };
  cek('Sedang Dibimbing: Pelimpahan tampil', fn.pelimpahanSectionHTML(aktif).includes('Pelimpahan Pembimbingan'));
  cek('Sedang Dibimbing: Pengakhiran tampil', fn.pengakhiranSectionHTML(aktif).includes('<h3>Pengakhiran</h3>'));
  const pern = fn.pernyataanSectionHTML(aktif);
  cek('Sedang Dibimbing: status Pernyataan tampil TANPA tombol cetak',
    pern.includes('Surat Pernyataan Kesanggupan Klien') && pern.includes('Simpan Status Pernyataan')
    && !/Cetak/i.test(pern));
}
cek('Cetak Laporan Klien Ini + helper cetak generik tetap',
  app.includes('onclick="cetakLaporanKlien()"') && app.includes('function cetakLaporanKlien()')
  && app.includes('function cetakDokumenHTML(html, judul)'));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v175-'));
  cpSync(path.join(akar, 'server.js'), path.join(dir, 'server.js'));
  cpSync(path.join(akar, 'hari-libur-skb-2026-2027.json'), path.join(dir, 'hari-libur-skb-2026-2027.json'));
  cpSync(path.join(akar, 'lib'), path.join(dir, 'lib'), { recursive: true });
  cpSync(path.join(akar, 'db'), path.join(dir, 'db'), { recursive: true });
  cpSync(path.join(akar, 'public'), path.join(dir, 'public'), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'), path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  return dir;
}
let portBerikut = 33175 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v175', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.FONNTE_MOCK_MODE; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_MODE_SIMULASI;
  const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 240000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null) throw new Error('server uji mati saat start:\n' + keluaran.slice(-2000));
    try { const r = await fetch(base + '/'); if (r.ok) break; } catch (e) { /* belum siap */ }
    await tidur(500);
  }
  await tidur(300);
  return { base, async berhenti() {
    anak.kill('SIGTERM');
    const batasMati = Date.now() + 10000;
    while (anak.exitCode === null && Date.now() < batasMati) await tidur(200);
    if (anak.exitCode === null) anak.kill('SIGKILL');
  } };
}
async function loginMentah(base, username, password) {
  const r = await fetch(base + '/api/login', { method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }) });
  const setCookie = r.headers.get('set-cookie') || '';
  return { ok: r.ok, status: r.status,
    cookie: setCookie.split(';')[0],
    body: await r.json().catch(() => ({})) };
}
async function login(base, username, password) {
  let hasil = await loginMentah(base, username, password);
  if (!hasil.ok) hasil = await loginMentah(base, username, password + 'X1');
  if (hasil.ok && hasil.body.user && hasil.body.user.must_change_password) {
    const lama = (await loginMentah(base, username, password)).ok ? password : password + 'X1';
    await fetch(base + '/api/change-password', { method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: hasil.cookie },
      body: JSON.stringify({ lama, baru: password + 'X1' }) });
    hasil = await loginMentah(base, username, password + 'X1');
  }
  hasil.id = hasil.body.user && hasil.body.user.id;
  return hasil;
}
async function api(base, cookie, method, url, body) {
  const r = await fetch(base + url, { method,
    headers: { Cookie: cookie, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}

const dirSandbox = buatSandbox();
const sv = await jalankanServer(dirSandbox);
try {
  console.log('== Server sandbox: app.js tersaji + status pernyataan tetap jalan ==');
  const rApp = await fetch(sv.base + '/app.js');
  const isiApp = await rApp.text();
  cek('app.js tersaji v1.75 tanpa permukaan cetak pernyataan',
    rApp.ok && isiApp.includes("const APP_VERSION = 'v1.95';")
    && !isiApp.includes('cetakPernyataan') && !/Cetak Surat Pernyataan/i.test(isiApp)
    && !isiApp.includes('pernyataanPrint'));
  const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
  cek('login registrasi', reg.ok, String(reg.status));
  const k = await api(sv.base, reg.cookie, 'POST', '/api/klien',
    { nama: 'Klien Uji 175', kategori: 'Dewasa', jenis_program: 'PB' });
  cek('buat klien uji', k.ok && k.json && k.json.id, k.teks.slice(0, 200));
  const simpan = await api(sv.base, reg.cookie, 'PUT', `/api/klien/${k.json.id}/tahapan`,
    { pernyataan_kesanggupan: 1, pernyataan_kesanggupan_tgl: '2026-12-16' });
  cek('simpan status pernyataan tetap berhasil', simpan.ok, simpan.teks.slice(0, 200));
  const prof = await api(sv.base, reg.cookie, 'GET', `/api/klien/${k.json.id}`);
  cek('status pernyataan terbaca di profil (data tidak dihapus)',
    prof.ok && Number(prof.json.pernyataan_kesanggupan) === 1
    && prof.json.pernyataan_kesanggupan_tgl === '2026-12-16',
    JSON.stringify(prof.json && { p: prof.json.pernyataan_kesanggupan, t: prof.json.pernyataan_kesanggupan_tgl }));
} finally {
  await sv.berhenti();
}

console.log(`\nHasil v1.75: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
