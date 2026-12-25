// Uji v3.75 — Catatan Hasil Bimbingan otomatis PDF
// (Fayhsa 25 Des 2026 13:36 contoh, 13:38 kop + Kepala
// sesuaikan Monalisa). Sandbox, tanpa Playwright.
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
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js',
  'lib/pdf-catatan-bimbingan-v375.js',
  'lib/logo-ttd-elektronik-kepala-v375.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' });
    cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.75 satu sumber',
  app.includes("const APP_VERSION = 'v3.75';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.75 sesudah v3.74 + aturan hidup',
  arsip.indexOf('## Definisi v3.75') > arsip.indexOf('## Definisi v3.74')
  && agents.includes('Catatan Hasil Bimbingan PDF (v3.75'));
cek('tombol tab Jadwal + fungsi cetak',
  app.includes('Cetak Catatan Hasil Bimbingan')
  && app.includes("'/api/catatan-bimbingan/' + catatanId + '/cetak'"));
cek('logo ttd elektronik Kepala + placeholder Srikandi + form wajib lapor web/mobile',
  srv.includes('logoTtdElektronikKepalaBufferV375')
  && srv.includes('\\${ttd_pengirim}')
  && readFileSync('lib/pdf-catatan-bimbingan-v375.js', 'utf8')
    .includes("'${ttd_pengirim}'")
  && app.includes('openWajibLaporModal')
  && app.includes('Materi Bimbingan')
  && app.includes('Foto dokumentasi')
  && app.includes('/logo-ttd-elektronik-kepala.png')
  && srv.includes("app.post('/api/klien/:id/wajib-lapor'")
  && srv.includes('materi_bimbingan')
  && srv.includes('foto_dokumen_id')
  && readFileSync('../monalisa-mobile/App.js', 'utf8')
    .includes('Materi Bimbingan')
  && readFileSync('../monalisa-mobile/src/api.js', 'utf8')
    .includes('alamat_kegiatan'));
cek('endpoint + kop config + Kepala config, bukan contoh lama',
  srv.includes("app.get('/api/catatan-bimbingan/:id/cetak', requireAuth")
  && srv.includes('INSTANSI.nama_kepala')
  && srv.includes('INSTANSI.email')
  && !srv.includes('Sri Susilarti')
  && !srv.includes('bapasbarat.dki@gmail.com'));
console.log('== PDF lib langsung ==');
const requireCjs = createRequire(import.meta.url);
const libModul = requireCjs(path.join(akar,
  'lib', 'pdf-catatan-bimbingan-v375.js'));
const pdfSamaran = await libModul.buatPdfCatatanBimbinganV375({
  judul: 'Catatan Hasil Bimbingan — Klien Samaran',
  kop: { logo: null, baris: [
    { teks: 'BALAI PEMASYARAKATAN KELAS I JAKARTA BARAT',
      bold: true, ukuran: 12.5 }] },
  statusKlien: 'Pembebasan Bersyarat',
  baris: [['1. Nama', 'Klien Samaran'], ['6. Bimbingan ke', '2']],
  materi: 'Kemandirian', saran: 'Saran samaran.', foto: null,
  kotaTanggal: 'Jakarta, 25 Desember 2026',
  namaKepala: 'Raden Mas Kristyo Nugroho', namaPk: 'PK Samaran',
  ttdKepala: requireCjs(path.join(akar,
    'lib', 'logo-ttd-elektronik-kepala-v375.js'))
    .logoTtdElektronikKepalaBufferV375(), ttdPk: null });
cek('PDF samaran terbentuk + metadata judul',
  pdfSamaran.subarray(0, 4).toString() === '%PDF'
  && pdfSamaran.length > 2000
  && pdfSamaran.toString('latin1').replace(/\0/g, '')
    .includes('Catatan Hasil Bimbingan'), pdfSamaran.length);
const panjangSamaran = (n) => ('Klien menunjukkan perkembangan '
  + 'kemandirian dan berkomitmen mematuhi kewajiban wajib lapor. ')
  .repeat(40).slice(0, n);
const pdfPanjang = await libModul.buatPdfCatatanBimbinganV375({
  judul: 'Catatan Hasil Bimbingan — Samaran Panjang',
  kop: { logo: null, baris: Array.from({ length: 6 }, (_, i) => ({
    teks: 'BARIS KOP SAMARAN ' + i, bold: i === 3,
    ukuran: i === 3 ? 12.5 : 10 })) },
  statusKlien: 'Pembebasan Bersyarat',
  baris: Array.from({ length: 10 }, (_, i) => [
    (i + 1) + '. Label samaran panjang',
    'Nilai samaran cukup panjang membungkus baris tabel']),
  materi: panjangSamaran(2000), saran: panjangSamaran(2000),
  foto: Buffer.from('bukan-gambar'),
  kotaTanggal: 'Jakarta, 25 Desember 2026',
  namaKepala: 'Raden Mas Kristyo Nugroho', namaPk: 'PK Samaran',
  ttdKepala: requireCjs(path.join(akar,
    'lib', 'logo-ttd-elektronik-kepala-v375.js'))
    .logoTtdElektronikKepalaBufferV375(), ttdPk: null });
cek('PDF materi+saran 2000 karakter tetap satu halaman A4',
  /\/Count 1\b/.test(pdfPanjang.toString('latin1')),
  pdfPanjang.length);
cek('AI lokal Saran web+mobile, tidak dialihkan Google',
  app.includes("aiTombolHTML('mWajSaran', 'Saran wajib lapor', true)")
  && app.includes('Sempurnakan dengan AI')
  && app.includes('hanya_lokal: !!hanyaLokal')
  && srv.includes("b.hanya_lokal === true ? 'lokal'")
  && srv.includes("app.post('/api/mobile/v1/ai/sempurnakan', requireMobilePkV363")
  && srv.includes("'Saran wajib lapor mobile'")
  && readFileSync('../monalisa-mobile/App.js', 'utf8')
    .includes('Sempurnakan dengan AI Lokal')
  && readFileSync('../monalisa-mobile/App.js', 'utf8')
    .includes('Pakai hasil ini')
  && readFileSync('../monalisa-mobile/src/api.js', 'utf8')
    .includes('/api/mobile/v1/ai/sempurnakan'));
cek('pratinjau satu halaman font saran bertingkat',
  srv.includes('@page{size:A4 portrait;margin:9mm 11mm}')
  && srv.includes('fontSaran')
  && srv.includes('font-size:${fontSaran}pt'));
cek('label footer tidak dicetak pratinjau+PDF',
  !readFileSync('lib/pdf-catatan-bimbingan-v375.js', 'utf8')
    .includes('model.kaki')
  && !readFileSync('lib/pdf-catatan-bimbingan-v375.js', 'utf8')
    .includes('Halaman ${')
  && !srv.includes('<div class="kaki">${escHtml(model.kaki.kiri)}</div>')
  && agents.includes('Label footer\n  tidak dicetak'));
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v375-'));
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
  const port = 39375 + Math.floor(Math.random() * 200);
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


console.log('== Sandbox: pratinjau + PDF catatan tercatat ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Admin sandbox', admin.ok, admin.status);
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const klienId = Number(db.prepare(`INSERT INTO klien
    (no_registrasi, nama, kategori, jenis_program, status,
     jenis_kelamin, agama)
    VALUES ('0001/DW/XII/2026', 'Klien Samaran Bimbingan',
      'Dewasa', 'PB', 'Pembimbingan', 'L', 'Islam')`)
    .run().lastInsertRowid);
  const adminId = db.prepare(
    "SELECT id FROM users WHERE username='admin'").get().id;
  db.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,tgl_akhir,pk_id,status)
    VALUES (?,'PASCA_AJUDIKASI','Pembimbingan PB','PB',
      '2026-01-01','2027-12-31',?,'Aktif')`).run(klienId, adminId);
  db.prepare(`UPDATE klien SET no_register_lama='PB.SAMARAN',
    tgl_mulai='2026-01-01', tgl_akhir='2027-12-31',
    tgl_daftar='2026-01-01' WHERE id=?`).run(klienId);
  const cbId = Number(db.prepare(`INSERT INTO catatan_bimbingan
    (jadwal_id, klien_id, tanggal, catatan, materi_bimbingan,
     jam_pelaksanaan, tempat_bimbingan, alamat_kegiatan, created_by)
    VALUES (NULL, ?, '2026-12-25',
      'Klien hadir wajib lapor, disarankan menjaga kemandirian.',
      'Kemandirian', '11:33', 'Ruang Bimbingan Samaran',
      'Alamat Kegiatan Samaran', ?)`)
    .run(klienId, adminId).lastInsertRowid);
  db.close();
  const rHtml = await fetch(
    `${sv.base}/api/catatan-bimbingan/${cbId}/cetak`,
    { headers: { Cookie: admin.cookie } });
  const html = await rHtml.text();
  cek('pratinjau: judul, status, 10 baris, A/B/C, Kepala sekarang',
    rHtml.ok
    && html.includes('<h2 class="judul">CATATAN HASIL BIMBINGAN</h2>')
    && html.includes('<p class="status-klien">Status Klien : Pembebasan Bersyarat</p>')
    && html.includes('p.status-klien{text-align:center')
    && html.includes('Klien Samaran Bimbingan')
    && html.includes('6. Bimbingan ke')
    && html.includes('A. Materi Bimbingan')
    && html.includes('B. Saran')
    && html.includes('disarankan menjaga kemandirian')
    && html.includes('C. Dokumentasi')
    && html.includes('Belum ada foto dokumentasi tercatat.')
    && html.includes('Raden Mas Kristyo Nugroho')
    && html.includes('Kemandirian')
    && html.includes('11:33 WIB')
    && html.includes('Ruang Bimbingan Samaran')
    && html.includes('Alamat Kegiatan Samaran')
    && html.includes('ttd-logo-kepala')
    && html.includes('.kop-logo{width:76px;height:76px')
    && html.includes('.ttd-logo-kepala{width:165px;max-width:100%;max-height:40px')
    && html.includes('data:image/png;base64,')
    && html.includes('${ttd_pengirim}')
    && html.includes('bapas.jakbar@kemenimipas.go.id')
    && !html.includes('Dicetak dari MONALISA')
    && !html.includes('class="kaki"')
    && !html.includes('Halaman 1 dari 1')
    && !html.includes('Sri Susilarti'), rHtml.status);
  const rPdf = await fetch(
    `${sv.base}/api/catatan-bimbingan/${cbId}/cetak?format=pdf`,
    { headers: { Cookie: admin.cookie } });
  const pdf = Buffer.from(await rPdf.arrayBuffer());
  const disposisi = rPdf.headers.get('content-disposition') || '';
  cek('unduh PDF sungguhan + nama berkas catatan-hasil-bimbingan',
    rPdf.ok && pdf.subarray(0, 4).toString() === '%PDF'
    && pdf.length > 2000
    && disposisi.includes('filename="catatan-hasil-bimbingan-'),
    `${rPdf.status} ${disposisi}`);
  const formWaj = new FormData();
  formWaj.append('tanggal', '2026-12-25');
  formWaj.append('jam_pelaksanaan', '10:15');
  formWaj.append('materi_bimbingan', 'Materi Dari Form Web');
  formWaj.append('saran', 'Saran dari form web samaran.');
  formWaj.append('tempat_bimbingan', 'Tempat Form Web');
  formWaj.append('alamat_kegiatan', 'Alamat Form Web');
  const rWaj = await fetch(
    `${sv.base}/api/klien/${klienId}/wajib-lapor`,
    { method: 'POST', headers: { Cookie: admin.cookie },
      body: formWaj });
  const dWaj = await rWaj.json().catch(() => ({}));
  const rHtml2 = dWaj.catatan_id ? await fetch(
    `${sv.base}/api/catatan-bimbingan/${dWaj.catatan_id}/cetak`,
    { headers: { Cookie: admin.cookie } }) : null;
  const html2 = rHtml2 ? await rHtml2.text() : '';
  cek('form wajib lapor web tersimpan + dokumen membaca field form',
    rWaj.ok && !!dWaj.catatan_id
    && html2.includes('Materi Dari Form Web')
    && html2.includes('Saran dari form web samaran.')
    && html2.includes('10:15 WIB')
    && html2.includes('Tempat Form Web')
    && html2.includes('Alamat Form Web'),
    `${rWaj.status} ${JSON.stringify(dWaj).slice(0, 200)}`);
  const tanpaLogin = await fetch(
    `${sv.base}/api/catatan-bimbingan/${cbId}/cetak`);
  cek('tanpa login ditolak 401', tanpaLogin.status === 401,
    tanpaLogin.status);
  const aiTanpaToken = await fetch(
    `${sv.base}/api/mobile/v1/ai/sempurnakan`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ teks: 'draft samaran' }) });
  cek('AI lokal mobile tanpa token ditolak',
    [401, 403].includes(aiTanpaToken.status), aiTanpaToken.status);
} finally { await sv.berhenti(); }
console.log(`\nHasil v3.75: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
