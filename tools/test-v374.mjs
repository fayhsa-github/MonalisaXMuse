// Uji v3.74 — judul cetak menu Profil Klien jadi
// Profil Klien, di PDF-nya juga (Fayhsa 25 Des 2026
// 10:35 WIB). Sapuan tombol/judul pratinjau/judul
// dokumen HTML+PDF/metadata/nama berkas; isi tetap.
// Sandbox, tanpa Playwright.
// Jalankan: node tools/test-v374.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 400)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const srv = readFileSync('server.js', 'utf8');
const lib = readFileSync('lib/pdf-laporan-klien-v298.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js',
  'lib/pdf-laporan-klien-v298.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' });
    cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.74 satu sumber',
  app.includes("const APP_VERSION = 'v3.74';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.74 sesudah v3.73 + aturan hidup',
  arsip.indexOf('## Definisi v3.74') > arsip.indexOf('## Definisi v3.73')
  && agents.includes('Judul cetak Profil Klien (v3.74'));

console.log('== Sapuan judul Profil Klien ==');
cek('tombol Profil 360: Cetak Profil Klien Ini',
  app.includes('>🖨 Cetak Profil Klien Ini</button>')
  && !app.includes('Cetak Laporan Klien Ini'));
cek('judul pratinjau + nama berkas saran aplikasi profil-klien',
  app.includes("bukaPreviewFile(url, 'Profil Klien — ' + (k.nama || ''),")
  && app.includes("'profil-klien-' + String(noRegTampil(k)")
  && !app.includes("'Laporan Klien — '")
  && !app.includes("'laporan-klien-'"));
cek('judul model server Profil Klien — nama (title HTML)',
  srv.includes("judul: 'Profil Klien — ' + (d.nama || ''),")
  && srv.includes('<title>${escHtml(model.judul)}</title>'));
cek('judul besar pratinjau HTML PROFIL KLIEN, tanpa LAPORAN KLIEN',
  srv.includes('<h2 class="judul">PROFIL KLIEN</h2>')
  && !srv.includes('LAPORAN KLIEN'));
cek('judul besar PDF PROFIL KLIEN + metadata cadangan Profil Klien',
  lib.includes("gambarTeks('PROFIL KLIEN', KIRI, y, LEBAR, true, 15,")
  && lib.includes("info: { Title: model.judul || 'Profil Klien',")
  && !lib.includes('LAPORAN KLIEN')
  && !lib.includes("|| 'Laporan Klien'"));
cek('nama berkas unduhan PDF server profil-klien-<noreg>.pdf',
  srv.includes('filename="profil-klien-${String(noRegTampilServer(k)')
  && !srv.includes('filename="laporan-klien-'));
cek('isi + endpoint internal tidak berubah',
  srv.includes("app.get('/api/klien/:id/laporan-klien', requireAuth")
  && srv.includes("{ judul: 'Identitas', jenis: 'kv', rows: identitas }")
  && srv.includes('rekap administratif dari MONALISA')
  && lib.includes('Halaman ${i + 1} dari ${rentang.count}'));

console.log('== PDF lib langsung (model samaran) ==');
const requireCjs = createRequire(import.meta.url);
const libModul = requireCjs(path.join(akar,
  'lib', 'pdf-laporan-klien-v298.js'));
const pdfSamaran = await libModul.buatPdfLaporanKlienV298({
  judul: 'Profil Klien — Klien Samaran Uji',
  kop: { logo: null, baris: [
    { teks: 'BALAI PEMASYARAKATAN KELAS I JAKARTA BARAT',
      bold: true, ukuran: 12.5 }] },
  kepala: { foto: null, inisial: 'KS', nama: 'Klien Samaran Uji',
    badge: ['Aktif Bimbingan'],
    keterangan: [['No Registrasi', '0001/DW/XII/2026']] },
  bagian: [{ judul: 'Identitas', jenis: 'kv',
    rows: [['Kategori', 'Dewasa']] }],
  catatanKaki: 'Dokumen ini rekap administratif dari MONALISA.',
  kaki: { kiri: 'Dicetak dari MONALISA' },
});
cek('PDF samaran terbentuk + metadata judul Profil Klien',
  pdfSamaran.subarray(0, 4).toString() === '%PDF'
  && pdfSamaran.length > 2000
  && pdfSamaran.toString('latin1').replace(/\0/g, '')
    .includes('Profil Klien'),
  pdfSamaran.length);

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v374-'));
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
async function jalankanServer(dir) {
  const port = 39374 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v374-rahasia-sandbox' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_AI_EXE; delete env.MONALISA_AI_MODEL;
  delete env.MONALISA_AI_URL; delete env.MONALISA_PDFKIT_NONAKTIF;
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
    try { const r = await fetch(base + '/login'); if (r.ok) break; }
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
  return h;
}

console.log('== Sandbox: pratinjau + PDF Profil Klien ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const appJs = await (await fetch(sv.base + '/app.js')).text();
  cek('app.js terlayani v3.74 + tombol Cetak Profil Klien Ini',
    appJs.includes("const APP_VERSION = 'v3.74';")
    && appJs.includes('Cetak Profil Klien Ini')
    && !appJs.includes('Cetak Laporan Klien Ini'));
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Admin sandbox', admin.ok, admin.status);
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const klienId = Number(db.prepare(`INSERT INTO klien
    (no_registrasi, nama, kategori, jenis_program, status, alamat)
    VALUES ('0001/DW/XII/2026', 'Klien Samaran Profil',
      'Dewasa', 'PB', 'Pembimbingan', 'Jl. Samaran No. 1')`).run().lastInsertRowid);
  db.close();

  const rHtml = await fetch(
    `${sv.base}/api/klien/${klienId}/laporan-klien`,
    { headers: { Cookie: admin.cookie } });
  const html = await rHtml.text();
  cek('pratinjau HTML: title + judul PROFIL KLIEN, isi tetap',
    rHtml.ok
    && html.includes('<title>Profil Klien — Klien Samaran Profil</title>')
    && html.includes('<h2 class="judul">PROFIL KLIEN</h2>')
    && !html.includes('LAPORAN KLIEN')
    && !html.includes('Laporan Klien')
    && html.includes('Klien Samaran Profil')
    && html.includes('Identitas'),
    rHtml.status);

  const rPdf = await fetch(
    `${sv.base}/api/klien/${klienId}/laporan-klien?format=pdf`,
    { headers: { Cookie: admin.cookie } });
  const pdf = Buffer.from(await rPdf.arrayBuffer());
  const disposisi = rPdf.headers.get('content-disposition') || '';
  cek('unduh PDF: nama berkas profil-klien-*.pdf, isi PDF sungguhan',
    rPdf.ok
    && (rPdf.headers.get('content-type') || '').includes('application/pdf')
    && pdf.subarray(0, 4).toString() === '%PDF' && pdf.length > 2000
    && disposisi.includes('filename="profil-klien-')
    && !disposisi.includes('laporan-klien-'),
    `${rPdf.status} ${disposisi}`);
  cek('metadata PDF judul Profil Klien — nama',
    pdf.toString('latin1').replace(/\0/g, '')
      .includes('Profil Klien'));

  const tanpaLogin = await fetch(
    `${sv.base}/api/klien/${klienId}/laporan-klien`);
  cek('tanpa login ditolak 401 (hak akses tidak berubah)',
    tanpaLogin.status === 401, tanpaLogin.status);
} finally {
  await sv.berhenti();
}
console.log(`\nHasil v3.74: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
