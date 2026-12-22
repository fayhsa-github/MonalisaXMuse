// Uji v2.99 — pos-el kop surat bapas.jakbar@kemenimipas.go.id
// (Fayhsa 22 Des 2026 22:26 WIB: "pos elnya aja yang di ganti
// ya" — hanya pos-el, laman bapasjakbar.kemenkumham.go.id
// tetap). Satu sumber config instansi untuk semua kop:
// Laporan Klien v2.98, sprint/surat tugas, kop asesmen
// pratinjau HTML + PDF (teks tertanam lama diganti model.kop
// dari config). Nol sisa bapasbarat.dki@gmail.com di kop.
// Email Resend + email pegawai/PK tidak berubah. Data
// samaran, sandbox database kosong terpisah.
// Jalankan: node tools/test-v299.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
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
const server = readFileSync('server.js', 'utf8');
const config = readFileSync('lib/config-instansi.js', 'utf8');
const pdfAsesmen = readFileSync('lib/pdf-asesmen-v272.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const BARU = 'bapas.jakbar@kemenimipas.go.id';
const LAMA = 'bapasbarat.dki@gmail.com';

console.log('== Sintaks + versi + definisi ==');
cek('node --check app/server/config/pdf-asesmen',
  nodeCheck('public/app.js') && nodeCheck('server.js')
  && nodeCheck('lib/config-instansi.js')
  && nodeCheck('lib/pdf-asesmen-v272.js'));
cek('APP_VERSION v2.99', app.includes("const APP_VERSION = 'v2.99';"));
cek('definisi v2.99 sesudah v2.98 + aturan hidup',
  arsip.indexOf('## Definisi v2.99') > arsip.indexOf('## Definisi v2.98')
  && agents.includes('Pos-el kop surat bapas.jakbar@kemenimipas.go.id (v2.99'));

console.log('== Satu sumber config instansi ==');
cek('bawaan config pos-el baru, laman tetap',
  config.includes(`email: '${BARU}'`)
  && config.includes("website: 'https://bapasjakbar.kemenkumham.go.id'"));
cek('nol sisa gmail lama di permukaan kop (server/lib/app)',
  !server.includes(LAMA) && !config.includes(LAMA)
  && !pdfAsesmen.includes(LAMA) && !app.includes(LAMA));
cek('kop Laporan Klien + sprint membaca INSTANSI.email',
  server.includes("', Pos-el: ' + INSTANSI.email")
  && server.includes("'Pos-el : ' + escHtmlSprint(INSTANSI.email)"));
cek('kop asesmen model.kop laman+posel dari config',
  server.includes('posel: INSTANSI.email || null')
  && server.includes("String(INSTANSI.website).replace(/^https?:\\/\\//, '')"));
cek('pratinjau HTML asesmen kop dinamis dari model.kop',
  server.includes("'Pos-el: ' + escHtml(model.kop.posel)")
  && server.includes("'Laman: ' + escHtml(model.kop.laman)"));
cek('PDF asesmen kop dinamis dari model.kop',
  pdfAsesmen.includes("'Pos-el: ' + kop.posel")
  && pdfAsesmen.includes("'Laman: ' + kop.laman"));
cek('email Resend pengirim tidak berubah',
  server.includes("const EMAIL_PENGIRIM_BAWAAN_V230 = 'monalisa@elbar.my.id';"));
cek('login tidak disentuh (Username/NIP tetap)',
  app.includes('Username / NIP')
  || readFileSync('public/index.html', 'utf8').includes('Username / NIP'));

// ---------- unit config ----------
console.log('== Unit config instansi ==');
const requireCjs = createRequire(import.meta.url);
const cfg = requireCjs(path.join(akar, 'lib', 'config-instansi.js'));
cek('bawaan tanpa file lokal = pos-el baru + laman lama',
  cfg.gabungConfig(null).email === BARU
  && cfg.gabungConfig(null).website === 'https://bapasjakbar.kemenkumham.go.id');
cek('config lokal PC menimpa per-field (nilai lokal menang)',
  cfg.gabungConfig({ email: LAMA }).email === LAMA
  && cfg.gabungConfig({ email: '' }).email === null);
cek('config publik memuat pos-el baru',
  cfg.configPublik(cfg.gabungConfig(null)).email === BARU);

// ---------- PDF asesmen lib langsung (model samaran) ----------
console.log('== PDF asesmen lib (model samaran berkop config) ==');
const pdfModul = requireCjs(path.join(akar, 'lib', 'pdf-asesmen-v272.js'));
const logo = existsSync('public/logo-kemenimipas.png')
  ? readFileSync('public/logo-kemenimipas.png') : null;
const pdfSamaran = await pdfModul.buatPdfAsesmenV272({
  judul: 'Dokumen Asesmen RRI — Klien Samaran Uji',
  kop: { logo, laman: 'bapasjakbar.kemenkumham.go.id', posel: BARU },
  halamanIdentitas: false, rapatV284: false, tanpaRahasia: true,
  identitas: null, penting: null,
  bagian: [{ t: 'h2', teks: 'Bagian Samaran' },
    { t: 'p', teks: 'Isi samaran untuk uji kop v2.99.' }],
});
cek('PDF asesmen sungguhan %PDF berkop laman+posel config',
  pdfSamaran.subarray(0, 4).toString() === '%PDF' && pdfSamaran.length > 3000,
  pdfSamaran.length);

// ---------- server sandbox (database kosong terpisah) ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v299-'));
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
let portBerikut = 34750 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v299-rahasia-sandbox-saja' };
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
  h.id = h.body.user && h.body.user.id;
  return h;
}
async function api(base, cookie, method, url, body) {
  const r = await fetch(base + url, { method,
    headers: { Cookie: cookie, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks,
    tipe: r.headers.get('content-type') || '' };
}

console.log('== Sandbox v2.99 ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const appJs = await (await fetch(sv.base + '/app.js')).text();
  cek('app.js terlayani v2.99', appJs.includes("const APP_VERSION = 'v2.99';"));
  const cfgPublik = await (await fetch(sv.base + '/config-instansi.js')).text();
  cek('config publik pos-el baru + laman tetap, tanpa gmail lama',
    cfgPublik.includes(BARU)
    && cfgPublik.includes('bapasjakbar.kemenkumham.go.id')
    && !cfgPublik.includes(LAMA));
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Admin sandbox', admin.ok, admin.status);
  const dbUji = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const klienId = Number(dbUji.prepare(`INSERT INTO klien
    (no_registrasi,nama,tempat_lahir,tgl_lahir,jenis_kelamin,kategori,
     agama,jenis_program,pasal,asal,lama_pidana,tgl_mulai,tgl_akhir,
     pk_id,status,alamat)
    VALUES ('0001/DW/XII/2026','Klien Samaran Posel','Kota Samaran',
     '1990-01-01','L','Dewasa','Islam','PB','114','Lapas Samaran',
     '5 Tahun','2026-09-23','2027-04-24',?,'Aktif','Jl. Samaran No. 5')`)
    .run(admin.id).lastInsertRowid);
  const kedudukanId = Number(dbUji.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,tgl_akhir,pk_id,status)
    VALUES (?,'PASCA_AJUDIKASI','PB','PB','2026-09-23','2027-04-24',?,'Aktif')`)
    .run(klienId, admin.id).lastInsertRowid);
  const asesmenId = Number(dbUji.prepare(`INSERT INTO asesmen_klien
    (klien_id,kedudukan_id,petugas_id,tgl_pelaksanaan,tujuan)
    VALUES (?,?,?,'2026-12-22','Uji kop pos-el v2.99')`)
    .run(klienId, kedudukanId, admin.id).lastInsertRowid);
  dbUji.close();

  const laporan = await api(sv.base, admin.cookie, 'GET',
    `/api/klien/${klienId}/laporan-klien`);
  cek('kop Laporan Klien pos-el baru, tanpa gmail lama',
    laporan.ok && laporan.teks.includes('Pos-el: ' + BARU)
    && !laporan.teks.includes(LAMA), laporan.status);
  const dokumen = await api(sv.base, admin.cookie, 'GET',
    `/api/asesmen/${asesmenId}/dokumen?instrumen=rri`);
  cek('kop pratinjau asesmen laman tetap + pos-el baru',
    dokumen.ok
    && dokumen.teks.includes('Laman: bapasjakbar.kemenkumham.go.id, Pos-el: ' + BARU)
    && !dokumen.teks.includes(LAMA), dokumen.status);
  const pdfRes = await fetch(sv.base
    + `/api/asesmen/${asesmenId}/dokumen?instrumen=rri&format=pdf`,
    { headers: { Cookie: admin.cookie } });
  const pdfBuf = Buffer.from(await pdfRes.arrayBuffer());
  cek('unduh PDF asesmen sungguhan berkop config',
    pdfRes.ok && pdfBuf.subarray(0, 4).toString() === '%PDF'
    && pdfBuf.length > 3000, `${pdfRes.status} ${pdfBuf.length}`);
} finally {
  await sv.berhenti();
}

console.log(`\nHasil v2.99: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
