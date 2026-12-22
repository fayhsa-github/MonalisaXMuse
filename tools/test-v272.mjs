// Uji v2.72 — Unduhan dokumen asesmen PDF sungguhan + Cetak
// langsung (keluhan Fayhsa 22 Des 2026: unduhan kok HTML;
// preview HTML tidak apa-apa masih bisa diubah; PDF jangan
// makan penyimpanan). PDF dibuat sesaat di memori, tidak
// disimpan di server; fallback jujur bila PDFKit belum
// terpasang. Data samaran di sandbox database kosong.
// Jalankan: node tools/test-v272.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { inflateSync } from 'node:zlib';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 500)}`); }
}
function nodeCheck(p) { try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); return true; } catch { return false; } }
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const srv = readFileSync('server.js', 'utf8');
const app = readFileSync('public/app.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const libPdf = readFileSync('lib/pdf-asesmen-v272.js', 'utf8');
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));

console.log('== Sintaks + versi + definisi ==');
cek('node --check server.js + app.js + lib PDF',
  nodeCheck('server.js') && nodeCheck('public/app.js') && nodeCheck('lib/pdf-asesmen-v272.js'));
cek('APP_VERSION v2.80', app.includes("const APP_VERSION = 'v2.85';"));
cek('definisi v2.72 di arsip sesudah v2.71 + aturan hidup PDF sesaat',
  arsip.indexOf('## Definisi v2.72') > arsip.indexOf('## Definisi v2.71')
  && agents.includes('Dokumen asesmen PDF sesaat + cetak langsung (v2.72'));
cek('dependensi pdfkit tercatat package.json (npm install sekali sesudah pull)',
  !!(pkg.dependencies && pkg.dependencies.pdfkit));
cek('satu model dokumen untuk pratinjau HTML + PDF',
  srv.includes('function asesmenModelDokumenV272')
  && srv.includes('asesmenModelDokumenV272(r, k, instrumen)')
  && srv.includes("require('./lib/pdf-asesmen-v272')"));
cek('PDF dibuat di memori, tidak ditulis ke disk server',
  !/writeFile|createWriteStream/.test(libPdf)
  && srv.includes('tidak disimpan di server') === false
  && app.includes('tidak disimpan di server'));
cek('tombol Unduh PDF + Cetak di modal pratinjau, nama unduhan .pdf',
  app.includes('⬇ Unduh PDF') && app.includes('🖨 Cetak')
  && app.includes('cetakPreviewFileV272') && app.includes('unduhPdfPreviewFileV272')
  && app.includes("'.pdf'") && !/asesmen-' \+ ins \+ '-' \+ (lama|d\.asesmen)\.id \+ '\.html'/.test(app));
cek('endpoint unduh = application/pdf .pdf; fallback 503 arahkan Cetak',
  srv.includes("res.type('application/pdf')")
  && srv.includes('asesmen-${instrumen}-${r.id}.pdf')
  && srv.includes('PDF_TIDAK_TERSEDIA') && srv.includes('Simpan sebagai PDF'));
cek('login tidak disentuh blok v2.72',
  !srv.slice(srv.indexOf('// v2.72 — satu model dokumen'),
    srv.indexOf("app.all('/api/*'")).includes('loginView'));

// ---------- server sandbox (database kosong terpisah) ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v272-'));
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
let portBerikut = 32720 + Math.floor(Math.random() * 200);
async function jalankanServer(dir, envTambah = {}) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v271-rahasia-sandbox' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_PDFKIT_NONAKTIF; Object.assign(env, envTambah);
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
  return { ok: r.ok, status: r.status, json, teks };
}

console.log('== Sandbox v2.72 ==');
const PNG_TTD = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAMgAAAA8CAYAAAAjW/WRAAAACXBIWXMAAAPoAAAD6AG1e1JrAAABpElEQVR4nO3XsVFEQRDEUIKYYDvijYMEwKEokPEMJaAe7b/7uNsDB25gXzr4IEYcbmDfOhCIQARyAnEEHoL3Ewe+IA7H43ECcQQegucL4gg8BPe7DvzEEpWoTiCOwEPwfEEcgYfg/MRyBB6C91cO/AdxbB6cE4gj8BA8XxBH4CE4P7EcgYfg+Q/iCDwE9/8O/EkPjIBlHQgkMAKWdSCQwAhY1oFAAiNgWQcCCYyAZR0IJDAClnUgkMAIWNaBQAIjYFkHAgmMgGUdCCQwApZ1IJDACFjWgUACI2BZBwIJjIBlHQgkMAKWdSCQwAhY1oFAAiNgWQcCCYyAZR0IJDAClnUgkMAIWNaBQAIjYFkHAgmMgGUdCCQwApZ1IJDACFjWgUACI2BZBwIJjIBlHQgkMAKWdSCQwAhY1oFAAiNgWQcCCYyAZR0IJDAClnUgkMAIWNaBQAIjYFkHn0JsbWrxrxv6AAAAAElFTkSuQmCC', 'base64');
function teksPdf(buf) {
  // Gabungkan teks dari stream terkompresi (hex TJ PDFKit).
  let keluar = '';
  const latin = buf.toString('latin1');
  for (const m of latin.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)) {
    try {
      const isiStream = inflateSync(Buffer.from(m[1], 'latin1')).toString('latin1');
      for (const h of isiStream.matchAll(/<([0-9A-Fa-f]{2,})>/g))
        keluar += Buffer.from(h[1], 'hex').toString('latin1');
    } catch (e) { /* stream gambar */ }
  }
  return keluar;
}
function daftarPdf(dir) {
  const hasil = [];
  const jalan = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (e.name === 'node_modules') continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) jalan(p);
      else if (/\.pdf$/i.test(e.name)) hasil.push(p);
    }
  };
  jalan(dir);
  return hasil;
}
const dir = buatSandbox();
let sv = await jalankanServer(dir);
let klienIdUji = null;
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  for (const [username, nama, nip] of [['pk_pdf272', 'PK PDF 272', '199001012020012721'],
      ['pk_lain272', 'PK Lain 272', '199001012020012722']]) {
    await api(sv.base, admin.cookie, 'POST', '/api/users',
      { username, password: 'uji12345', nama, peran: 'PK', seksi: 'BKD', nip,
        jabatan_fungsional: 'PK_MUDA' });
  }
  const pk = await login(sv.base, 'pk_pdf272', 'uji12345');
  const pkLain = await login(sv.base, 'pk_lain272', 'uji12345');
  cek('login Admin + PK', admin.ok && pk.ok && pkLain.ok);

  const dbUji = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const klienId = klienIdUji = Number(dbUji.prepare(`INSERT INTO klien
    (no_registrasi,nama,tgl_lahir,jenis_kelamin,kategori,jenis_program,pasal,asal,pk_id,status)
    VALUES ('0001/DW/XII/2026','Klien Uji PDF','1990-01-01','L','Dewasa','CB','Pasal Uji','Lapas Uji',?,'Aktif')`)
    .run(pk.id).lastInsertRowid);
  const kedId = Number(dbUji.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,pk_id,status)
    VALUES (?,'PASCA_AJUDIKASI','Litmas CB','CB','2026-12-01',?,'Aktif')`)
    .run(klienId, pk.id).lastInsertRowid);
  dbUji.close();

  const simpan = await api(sv.base, pk.cookie, 'POST', `/api/klien/${klienId}/asesmen`, {
    kedudukan_id: kedId, tgl_pelaksanaan: '2026-12-22',
    tujuan: 'Perencanaan program re-integrasi CB', jawaban: {},
  });
  cek('simpan asesmen Litmas CB', simpan.ok, JSON.stringify(simpan.json).slice(0, 200));
  const asesmenId = simpan.json.asesmen.id;
  await api(sv.base, pk.cookie, 'POST', `/api/asesmen/${asesmenId}/ttd-klien`,
    { data_url: 'data:image/png;base64,' + PNG_TTD.toString('base64') });

  const pratinjau = await api(sv.base, pk.cookie, 'GET',
    `/api/asesmen/${asesmenId}/dokumen?instrumen=semua`);
  cek('pratinjau tetap HTML A4 berkop RAHASIA label Litmas CB (masih bisa diubah)',
    pratinjau.ok && pratinjau.teks.includes('@page{size:A4 portrait;margin:16mm}')
    && pratinjau.teks.includes('KEMENTERIAN IMIGRASI DAN PEMASYARAKATAN')
    && pratinjau.teks.includes('R A H A S I A')
    && pratinjau.teks.includes('Litmas CB') && !pratinjau.teks.includes('CB Aktif'));

  const pdfSebelum = daftarPdf(dir);
  const ambilPdf = async (cookie, url) => {
    const r = await fetch(sv.base + url, { headers: { Cookie: cookie } });
    return { status: r.status, tipe: r.headers.get('content-type') || '',
      disposisi: r.headers.get('content-disposition') || '',
      buf: Buffer.from(await r.arrayBuffer()) };
  };
  const pdf = await ambilPdf(pk.cookie,
    `/api/asesmen/${asesmenId}/dokumen?instrumen=semua&format=pdf`);
  const teks = teksPdf(pdf.buf);
  cek('unduhan format=pdf: %PDF + application/pdf + nama .pdf',
    pdf.status === 200 && pdf.buf.slice(0, 5).toString() === '%PDF-'
    && pdf.tipe.includes('application/pdf')
    && pdf.disposisi.includes(`asesmen-semua-${asesmenId}.pdf`),
    pdf.status + ' ' + pdf.tipe + ' ' + pdf.disposisi);
  cek('isi PDF: kop, RAHASIA, label Litmas CB, nama klien, nilai ISPN 36,86',
    teks.includes('KEMENTERIAN IMIGRASI DAN PEMASYARAKATAN')
    && teks.includes('R A H A S I A') && teks.includes('Litmas CB')
    && teks.includes('Klien Uji PDF') && teks.includes('36,86')
    && !teks.includes('CB Aktif'), teks.slice(0, 400));
  const halaman = (pdf.buf.toString('latin1').match(/\/Type \/Page[^s]/g) || []).length;
  cek('PDF A4 banyak halaman wajar (semua instrumen), ukuran tidak membengkak',
    pdf.buf.toString('latin1').includes('595.28') && halaman >= 3
    && pdf.buf.length > 20000 && pdf.buf.length < 3 * 1024 * 1024,
    'halaman=' + halaman + ' byte=' + pdf.buf.length);
  const pdfUnduh = await ambilPdf(pk.cookie,
    `/api/asesmen/${asesmenId}/dokumen?instrumen=rri&unduh=1`);
  cek('parameter unduh lama sekarang PDF juga, bukan HTML',
    pdfUnduh.status === 200 && pdfUnduh.buf.slice(0, 5).toString() === '%PDF-'
    && pdfUnduh.disposisi.includes(`asesmen-rri-${asesmenId}.pdf`));
  cek('PDF tidak disimpan di server (tidak ada berkas .pdf baru di sandbox)',
    JSON.stringify(daftarPdf(dir)) === JSON.stringify(pdfSebelum),
    daftarPdf(dir).join(','));
  cek('PDF ditolak PK bukan caseload',
    (await ambilPdf(pkLain.cookie,
      `/api/asesmen/${asesmenId}/dokumen?instrumen=semua&format=pdf`)).status === 403);
} finally {
  await sv.berhenti();
}

// Fallback: PDFKit dianggap belum terpasang di PC.
sv = await jalankanServer(dir, { MONALISA_PDFKIT_NONAKTIF: '1' });
try {
  const pk = await login(sv.base, 'pk_pdf272', 'uji12345');
  const daftar = await api(sv.base, pk.cookie, 'GET', `/api/klien/${klienIdUji}/asesmen`);
  const id = daftar.json && daftar.json.daftar && daftar.json.daftar[0]
    && daftar.json.daftar[0].id;
  const r = await fetch(sv.base + `/api/asesmen/${id}/dokumen?instrumen=semua&format=pdf`,
    { headers: { Cookie: pk.cookie } });
  const j = await r.json().catch(() => ({}));
  cek('fallback tanpa PDFKit: 503 jujur arahkan tombol Cetak, bukan berkas rusak',
    r.status === 503 && /Cetak/.test(j.error || '') && /Simpan sebagai PDF/.test(j.error || ''),
    r.status + ' ' + JSON.stringify(j));
  const pratinjau = await api(sv.base, pk.cookie, 'GET',
    `/api/asesmen/${id}/dokumen?instrumen=semua`);
  cek('fallback: pratinjau HTML + cetak peramban tetap jalan',
    pratinjau.ok && pratinjau.teks.includes('@page{size:A4 portrait;margin:16mm}'));
} finally {
  await sv.berhenti();
}
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
