// Uji v3.03 — pembaca surat usulan/SK clue klik-pakai
// (Fayhsa 22 Des 2026 23:44 WIB: "ini kita coba bangun ya").
// PDF berteks dibaca langsung lokal, font terkunci/scan/foto
// lewat OCR lokal opsional (belum terpasang = jujur
// belum-aktif), hasil jadi clue di samping field Assign
// Layanan, klik Pakai yang mengisi tanpa menimpa isian
// petugas tanpa klik. Data samaran, sandbox database kosong,
// tanpa Playwright. Jalankan: node tools/test-v303.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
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
const css = readFileSync('public/style.css', 'utf8');
const html = readFileSync('public/index.html', 'utf8');
const server = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const lib = readFileSync('lib/baca-surat-usulan-v303.js', 'utf8');
const paket = JSON.parse(readFileSync('package.json', 'utf8'));

console.log('== Sintaks + versi + definisi ==');
cek('node --check app/server/lib',
  nodeCheck('public/app.js') && nodeCheck('server.js')
  && nodeCheck('lib/baca-surat-usulan-v303.js'));
cek('APP_VERSION v3.05 satu sumber',
  app.includes("const APP_VERSION = 'v3.24';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.03 sesudah v3.02 + aturan hidup',
  arsip.indexOf('## Definisi v3.03') > arsip.indexOf('## Definisi v3.02')
  && agents.includes('Pembaca surat usulan/SK clue klik-pakai (v3.03'));
cek('paket OCR optionalDependencies (app tetap jalan tanpanya)',
  paket.optionalDependencies
  && paket.optionalDependencies['tesseract.js']
  && paket.optionalDependencies['pdfjs-dist']
  && paket.optionalDependencies['@napi-rs/canvas']
  && !paket.dependencies['tesseract.js']);

console.log('== Endpoint + gerbang + audit (statik) ==');
cek('endpoint baca gerbang sama Assign Layanan',
  server.includes("app.post('/api/registrasi/baca-dokumen-usulan', requireAuth, requireRegistrasi('registrasi', 'buat'), upload.single('file')"));
cek('bacaan tidak masuk audit generik',
  server.includes("req.path === '/api/registrasi/baca-dokumen-usulan'"));
cek('berkas sementara dihapus, hasil tidak disimpan',
  server.includes('const buffer = fs.readFileSync(req.file.path);')
  && server.includes('bacaDokumenUsulanV303(buffer, req.file.originalname)'));
cek('OCR lokal: model di folder model/ocr, tanpa unduhan saat jalan',
  lib.includes("path.join(__dirname, '..', 'model', 'ocr')")
  && lib.includes("cacheMethod: 'none'")
  && lib.includes('ind.traineddata.gz')
  && !lib.includes('https://'));
cek('proses berantre satu per satu',
  lib.includes('let antreanV303') && lib.includes('return antreV303(async () => {'));

console.log('== UI clue klik-pakai (statik) ==');
cek('memilih dokumen langsung membaca lokal',
  app.includes('onchange="regWizDokumenUsulanDipilih(this)"')
  && app.includes("fetch('/api/registrasi/baca-dokumen-usulan'"));
cek('panel ringkas + clue info tampil',
  app.includes('function bacaSuratPanelHTMLV303()')
  && app.includes('id="wBacaSuratPanel"')
  && app.includes('clue field tersedia di samping field-nya'));
cek('chip di samping field, klik Pakai yang mengisi',
  app.includes('function pasangClueSuratV303()')
  && app.includes("chip.className = 'clue-surat-v303'")
  && app.includes('Dari surat: <b>')
  && app.includes("onclick=\"pakaiClueSuratV303('${c.field}')\"")
  && app.includes('function pakaiClueSuratV303(field)'));
cek('clue tidak mengisi sendiri / tidak menimpa tanpa klik',
  !app.includes('pakaiClueSuratV303(c.field)')
  && app.includes('Isian yang sudah ada tidak ditimpa tanpa klik'));
cek('clue kurang yakin ditandai periksa lagi + terpakai',
  app.includes("(periksa lagi)") && app.includes('Terpakai ✓'));
cek('assign baru membersihkan clue',
  app.includes('REGW.bacaSurat = null; // assign baru'));
cek('CSS chip/panel + HP + print bersih',
  css.includes('.clue-surat-v303{')
  && css.includes('.baca-surat-panel-v303{')
  && css.includes('.clue-surat-v303,.baca-surat-panel-v303{display:none}'));
cek('login tidak disentuh (Username/NIP + PASTI + lupa di bawah password)',
  html.includes('Username / NIP') && html.includes('PASTI')
  && html.indexOf('id="lgPass"') < html.indexOf('class="lupa"'));

console.log('== Unit parser (samaran) ==');
const baca = require(path.join(akar, 'lib/baca-surat-usulan-v303.js'));
cek('tanggal Indonesia diparse, yang tidak yakin null',
  baca.parseTanggalV303('12 November 2022') === '2022-11-12'
  && baca.parseTanggalV303('06-12-2026') === '2026-12-06'
  && baca.parseTanggalV303('32 Januari 2026') === null
  && baca.parseTanggalV303('tidak ada tanggal') === null);
cek('kualitas teks font terkunci rendah, teks bersih tinggi',
  baca.kualitasTeksV303('Nomor surat permintaan penelitian kemasyarakatan untuk pengusulan pembebasan bersyarat narapidana yang bersangkutan pada balai pemasyarakatan kelas satu jakarta barat') > 0.82
  && baca.kualitasTeksV303('*&%$#@!~^|\\<>+=_'.repeat(30)) < 0.82);

const teksSkSamaran = [
  'KEPUTUSAN MENTERI IMIGRASI DAN PEMASYARAKATAN',
  'NOMOR : PAS-9999.PK.05.09 TAHUN 2026',
  'TENTANG PEMBEBASAN BERSYARAT NARAPIDANA',
  'DAFTAR LAMPIRAN KEPUTUSAN MENTERI',
  'NOMOR:PAS-9999.PK.05.09 TAHUN 2026',
  'TANGGAL:12 November 2026',
  'a.', 'Nama / Umur Narapidana',
  'b.', 'Kewarganegaraan',
  'c.', 'Agama',
  'd.', 'Perkara / Pasal',
  'e.', 'Nomor / Tanggal Putusan',
  'f.', 'Ditahan sejak',
  'g.', 'Lama Pidana / Hukuman',
  'h.', 'Tgl. Bebas Awal',
  'i.', 'Jumlah remisi',
  'j.', 'Tgl. Bebas akhir',
  'k.', 'Tgl. Bebas akhir + Subsider',
  'l.', 'Denda',
  'm.', 'Uang Pengganti',
  'a.', 'SAMARAN UJI TIGA / 35 Tahun',
  'b.', 'WNI',
  'c.', 'Islam',
  'd.', 'NARKOTIKA / PSL. 114 UU 35/2009',
  'e.', '123/PID.SUS/2022/PN CONTOH/12 Desember 2022',
  'f.', '10-01-2022',
  'g.', '5 Tahun, 6 Bulan, 0 Hari',
  'h.', '10-07-2027',
  'i.', '6 Bulan,0 Hari',
  'j.', '10-01-2027',
  'k.', '10-04-2027',
  'l.', 'Rp 5.000.000 - Subs. 3 Bulan',
  'm.', 'Rp 10.000.000 - Pid. Penj. 6 Bulan',
  'a.', 'Nomor daftar',
  'b.', 'Nomor register',
  'a.', '-',
  'b.', 'BI. 12/34',
  'Tanggal Pelaksanaan Pembebasan Bersyarat 15-11-2026',
  'Masa percobaan berakhir pada 10-04-2027',
  'Kepala Lapas Kelas IIA Contoh',
  'Kepala Bapas Jakarta Barat',
].join('\n');
const hasilSk = baca.parseTeksSuratUsulanV303(teksSkSamaran, 'teks');
const clueSk = Object.fromEntries(hasilSk.clue.map(c => [c.field, c]));
cek('SK samaran: jenis + nomor/tanggal SK terpetakan',
  hasilSk.jenis_dokumen === 'SK reintegrasi'
  && clueSk.dasar_hukum_nomor.nilai === 'PAS-9999.PK.05.09 Tahun 2026'
  && clueSk.dasar_hukum_nomor.target === 'wDhNomor'
  && clueSk.dasar_hukum_tanggal.nilai === '2026-11-12');
cek('SK samaran: perkara/pasal/putusan/register terpetakan',
  clueSk.pasal.nilai.includes('Pasal 114')
  && clueSk.no_putusan.nilai === '123/PID.SUS/2022/PN CONTOH'
  && clueSk.tgl_putusan.nilai === '2022-12-12'
  && clueSk.no_register_lapas_rutan.nilai === 'BI. 12/34');
cek('SK samaran: pidana/denda/uang pengganti + subsider terpisah',
  clueSk.lama_pidana.nilai === '5 tahun 6 bulan'
  && clueSk.denda.nilai === 'Rp5.000.000'
  && clueSk.subsider_pidana.nilai === '3 bulan'
  && clueSk.uang_pengganti.nilai === 'Rp10.000.000'
  && clueSk.subsider_uang_pengganti.nilai === '6 bulan');
cek('SK samaran: tanggal ditahan/ekspirasi/pelaksanaan + info',
  clueSk.tgl_mulai_ditahan.nilai === '2022-01-10'
  && clueSk.tgl_ekspirasi.nilai === '2027-01-10'
  && clueSk.tgl_mulai_layanan.nilai === '2026-11-15'
  && clueSk.nama_klien.info === true
  && clueSk.program.nilai.includes('PB'));

const teksSuratSamaran = [
  'LEMBAGA PEMASYARAKATAN KELAS IIA CONTOH',
  'Nomor : W10.PAS.PAS.5.PK.05.09-123',
  'Jakarta, 6 Desember 2026',
  'Hal : Permintaan Penelitian Kemasyarakatan untuk Pengusulan Pembebasan Bersyarat',
  'No. Register : BI. 12/34',
  'Nama : Samaran Uji Tiga',
  'Tempat Tgl. Lahir/Umur : Jakarta, 1 Januari 1990 / 36 Tahun',
  'Kebangsaan / Agama : WNI / Islam',
  'Alamat : Jalan Contoh No. 1',
  'Ditahan Sejak Tanggal : 10 Januari 2022',
  'Perkara / Pasal : Narkotika / Pasal 114 UU 35/2009',
  'Putusan : PN Contoh',
  'Nomor: 123/PID.SUS/2022/PN CONTOH, Tanggal 12 Desember 2022',
  'Pidana 5 Tahun 6 Bulan',
  'Subsider Denda Rp5.000.000 / 3 Bulan',
  'Ekspirasi 10 Juli 2027',
  'Ekspirasi Setelah Remisi 10 Januari 2027',
  '2/3 masa pidana 10 September 2025',
].join('\n');
const hasilSurat = baca.parseTeksSuratUsulanV303(teksSuratSamaran, 'ocr');
const clueSurat = Object.fromEntries(hasilSurat.clue.map(c => [c.field, c]));
cek('surat permintaan samaran (OCR): nomor/tanggal/kop terpetakan',
  hasilSurat.jenis_dokumen === 'Surat permintaan Litmas'
  && clueSurat.no_surat_permintaan.nilai === 'W10.PAS.PAS.5.PK.05.09-123'
  && clueSurat.tgl_surat_permintaan.nilai === '2026-12-06'
  && clueSurat.asal.nilai.includes('Contoh')
  && clueSurat.pemohon.nilai.includes('Contoh'));
cek('surat permintaan samaran: ekspirasi setelah remisi menang + 2/3',
  clueSurat.tgl_ekspirasi.nilai === '2027-01-10'
  && clueSurat.tgl_duapertiga.nilai === '2025-09-10'
  && clueSurat.tgl_mulai_ditahan.nilai === '2022-01-10');
cek('surat permintaan samaran: clue OCR ditandai sedang',
  hasilSurat.clue.every(c => c.yakin === 'sedang' || c.catatan));
cek('teks kosong tidak mengarang clue',
  baca.parseTeksSuratUsulanV303('', 'teks').clue.length === 0
  && baca.parseTeksSuratUsulanV303('halaman kosong tanpa label', 'ocr').clue.length === 0);

// ---------- server sandbox (database kosong terpisah) ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v303-'));
  for (const f of ['server.js', 'hari-libur-skb-2026-2027.json', 'package.json'])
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
let portBerikut = 35550 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v303-rahasia-sandbox-saja' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_MODEL_BACKGROUND; delete env.MONALISA_OCR_DIR;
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
function pdfSamaran(barisTeks) {
  const PDFDocument = require('pdfkit');
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 40 });
    const potongan = [];
    doc.on('data', c => potongan.push(c));
    doc.on('end', () => resolve(Buffer.concat(potongan)));
    doc.on('error', reject);
    doc.fontSize(11);
    for (const l of barisTeks) doc.text(l);
    doc.end();
  });
}
async function kirimBerkas(base, cookie, buffer, nama, mime) {
  const fd = new FormData();
  fd.append('file', new Blob([buffer], { type: mime }), nama);
  const r = await fetch(base + '/api/registrasi/baca-dokumen-usulan',
    { method: 'POST', headers: cookie ? { Cookie: cookie } : {}, body: fd });
  return { status: r.status, json: await r.json().catch(() => ({})) };
}

console.log('== Sandbox v3.03 ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const appJs = await (await fetch(sv.base + '/app.js')).text();
  cek('app.js terlayani v3.05 + clue klik-pakai',
    appJs.includes("const APP_VERSION = 'v3.24';")
    && appJs.includes('pakaiClueSuratV303'));
  const admin = await login(sv.base, 'admin', 'admin123');
  const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
  cek('login Admin TU + PK sandbox', admin.ok && pk.ok);

  const pdfSk = await pdfSamaran(teksSkSamaran.split('\n'));
  const rSk = await kirimBerkas(sv.base, admin.cookie, pdfSk, 'sk-samaran.pdf', 'application/pdf');
  const clueSandbox = Object.fromEntries(((rSk.json && rSk.json.clue) || []).map(c => [c.field, c]));
  cek('PDF berteks samaran terbaca jalur teks + clue terpetakan',
    rSk.status === 200 && rSk.json.jalur === 'teks' && rSk.json.terbaca === true
    && clueSandbox.dasar_hukum_nomor
    && clueSandbox.dasar_hukum_nomor.target === 'wDhNomor'
    && clueSandbox.pasal && clueSandbox.tgl_ekspirasi,
    `${rSk.status} ${JSON.stringify(rSk.json).slice(0, 300)}`);

  const rPk = await kirimBerkas(sv.base, pk.cookie, pdfSk, 'sk-samaran.pdf', 'application/pdf');
  cek('PK ditolak membaca dokumen usulan (403)', rPk.status === 403, String(rPk.status));
  const rAnon = await kirimBerkas(sv.base, null, pdfSk, 'sk-samaran.pdf', 'application/pdf');
  cek('tanpa login ditolak (401)', rAnon.status === 401, String(rAnon.status));

  // PDF font terkunci samaran: teks simbol rusak -> jalur OCR;
  // paket/model OCR sandbox tidak terpasang -> jujur belum-aktif
  // (atau OCR/gagal bila PC uji sudah memasangnya), tanpa clue
  // karangan.
  const pdfRusak = await pdfSamaran(Array.from({ length: 30 },
    () => '*&%$#@!~^|<>+=_ *&%$#@!~^|<>+=_ *&%$#@!'));
  const rRusak = await kirimBerkas(sv.base, admin.cookie, pdfRusak, 'surat-scan.pdf', 'application/pdf');
  cek('PDF font terkunci dijawab jujur tanpa clue karangan',
    rRusak.status === 200 && rRusak.json.terbaca === false
    && ['belum-aktif', 'gagal', 'ocr'].includes(rRusak.json.jalur)
    && Array.isArray(rRusak.json.clue) && rRusak.json.clue.length === 0
    && /manual/.test(rRusak.json.pesan || ''),
    `${rRusak.status} ${JSON.stringify(rRusak.json).slice(0, 300)}`);

  const pngSamaran = Buffer.from(
    '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
    'hex');
  const rFoto = await kirimBerkas(sv.base, admin.cookie, pngSamaran, 'surat-foto.png', 'image/png');
  cek('foto/scan dijawab jujur (OCR belum-aktif/gagal, bukan pura-pura)',
    rFoto.status === 200 && rFoto.json.terbaca === false
    && ['belum-aktif', 'gagal', 'ocr'].includes(rFoto.json.jalur)
    && /manual/.test(rFoto.json.pesan || ''),
    `${rFoto.status} ${JSON.stringify(rFoto.json).slice(0, 300)}`);

  const audit = await fetch(sv.base + '/api/audit-log?limit=100',
    { headers: { Cookie: admin.cookie } });
  const auditTeks = await audit.text();
  cek('audit log tanpa nilai bacaan surat',
    audit.ok && !auditTeks.includes('PAS-9999')
    && !auditTeks.includes('SAMARAN UJI TIGA')
    && !auditTeks.includes('baca-dokumen-usulan'));
} finally {
  await sv.berhenti();
}

console.log(`\nHasil v3.03: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
