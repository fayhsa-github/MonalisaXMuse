// Uji v2.77 — Dokumen asesmen: halaman identitas khusus
// RRI/Kriminogenik (foto tengah di bawah RAHASIA berjarak, isi
// mulai halaman kedua); ISPN + Lembar Persetujuan tanpa blok
// identitas pembuka dan tanpa foto. Data samaran, sandbox kosong.
// Jalankan: node tools/test-v276.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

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
const pdfLib = readFileSync('lib/pdf-asesmen-v272.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

console.log('== Sintaks + versi + definisi ==');
cek('node --check server/app/pdf', nodeCheck('server.js') && nodeCheck('public/app.js') && nodeCheck('lib/pdf-asesmen-v272.js'));
cek('APP_VERSION v2.80', app.includes("const APP_VERSION = 'v2.86';"));
cek('definisi v2.77 di arsip sesudah v2.75 + aturan hidup', arsip.indexOf('## Definisi v2.77') > arsip.indexOf('## Definisi v2.75') && agents.includes('(v2.77'));
cek('model: halamanIdentitas hanya rri/kriminogenik, identitas+penting null selain itu',
  srv.includes("const halamanIdentitas = instrumen === 'rri' || instrumen === 'kriminogenik';")
  && srv.includes('identitas: halamanIdentitas ? { foto, rows: [')
  && srv.includes('] } : null,') && srv.includes('penting: halamanIdentitas ?'));
cek('HTML: halaman identitas page-break + foto tengah berjarak',
  srv.includes('.halaman-identitas{page-break-after:always;break-after:page}')
  && srv.includes('.foto-tengah{margin:30px auto 26px}')
  && srv.includes('class="foto-kotak foto-tengah"'));
cek('PDF: foto terpusat berjarak + addPage sebelum isi, tanpa identitas bila null',
  pdfLib.includes('const fotoX = KIRI + (LEBAR - fotoW) / 2')
  && pdfLib.includes('const idY = y + 22')
  && pdfLib.includes('doc.addPage(); y = MARGIN;')
  && pdfLib.includes('if (idn) {'));
cek('login tidak disentuh blok dokumen', !srv.slice(srv.indexOf('function asesmenModelDokumenV272')).includes('formLogin'));
cek('tabel profil: kolom tanggal/layanan/RRI/kriminogenik/ISPN/petugas/TTD/dokumen',
  app.includes('class="table-wrap asesmen-tabel-wrap"')
  && app.includes('<th>Tanggal</th><th>Layanan</th><th>RRI</th><th>Kriminogenik</th>')
  && app.includes('<th>ISPN</th><th>Petugas</th><th>TTD Klien</th><th>Dokumen</th>')
  && app.includes('function asesmenSelHasilV277')
  && app.includes('tombolDokumenAsesmenTerpisahV274(a.id)'));
cek('CSS tabel asesmen HP gulir mendatar', css.includes('.asesmen-tabel{min-width:860px}') && css.includes('@media (max-width:640px){.asesmen-tabel{min-width:760px}}'));

// ---------- server sandbox (database kosong terpisah) ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v275-'));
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
let portBerikut = 32750 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v274-rahasia-sandbox' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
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


console.log('== Sandbox v2.77 ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'pk_dok276', password: 'uji12345', nama: 'PK Dokumen 276', peran: 'PK', seksi: 'BKD', nip: '199001012020012761', jabatan_fungsional: 'PK_MUDA' });
  const pk = await login(sv.base, 'pk_dok276', 'uji12345');
  cek('login Admin + PK', admin.ok && pk.ok);
  const dbUji = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const klienId = Number(dbUji.prepare(`INSERT INTO klien
    (no_registrasi,nama,tgl_lahir,jenis_kelamin,kategori,jenis_program,pasal,asal,pk_id,status)
    VALUES ('0001/DW/XII/2026','Klien Uji Dokumen','1990-01-01','L','Dewasa','CB','Pasal Uji','Lapas Uji',?,'Aktif')`).run(pk.id).lastInsertRowid);
  const kedId = Number(dbUji.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,pk_id,status)
    VALUES (?,'PASCA_AJUDIKASI','Litmas CB','CB','2026-12-01',?,'Aktif')`).run(klienId, pk.id).lastInsertRowid);
  dbUji.close();
  const simpan = await api(sv.base, pk.cookie, 'POST', `/api/klien/${klienId}/asesmen`, {
    kedudukan_id: kedId, tgl_pelaksanaan: '2026-12-22', tujuan: 'Penelitian Kemasyarakatan CB',
    jawaban: { rriA: [0,0,0,0,0,0,0,0,0,0] } });
  cek('asesmen tersimpan', simpan.ok, simpan.status);
  const daftar = await api(sv.base, pk.cookie, 'GET', `/api/klien/${klienId}/asesmen`);
  const a0 = daftar.json && daftar.json.daftar && daftar.json.daftar[0];
  cek('API riwayat membawa hasil RRI/Kriminogenik/ISPN untuk tabel',
    daftar.ok && a0 && a0.hasil.rri.bagianA.kategori === 'RENDAH'
    && a0.hasil.krim.total === 0 && a0.hasil.ispn.rekomendasi === 'MINIMUM'
    && a0.layanan_label.includes('Litmas CB'), daftar.status);
  const id = simpan.json.asesmen.id;
  const dok = {};
  for (const ins of ['rri','kriminogenik','ispn','persetujuan'])
    dok[ins] = await api(sv.base, pk.cookie, 'GET', `/api/asesmen/${id}/dokumen?instrumen=${ins}`);
  for (const ins of ['rri','kriminogenik']) {
    const t = dok[ins].teks;
    cek(ins + ': halaman identitas (foto tengah + identitas + PENTING) sebelum isi instrumen',
      dok[ins].ok && t.includes('halaman-identitas') && t.includes('foto-kotak foto-tengah')
      && t.includes('Nama Lengkap Narapidana/Klien Pemasyarakatan')
      && t.includes('Layanan') && t.includes('Litmas CB')
      && t.includes('<b>PENTING:</b>')
      && t.indexOf('halaman-identitas') < t.indexOf('<h2>')
      && t.indexOf('R A H A S I A') < t.indexOf('foto-kotak foto-tengah'), dok[ins].status);
  }
  const ispn = dok.ispn.teks;
  cek('ispn: tanpa blok identitas pembuka/foto/PENTING, demografi + penormaan tetap',
    dok.ispn.ok && !ispn.includes('class="halaman-identitas"') && !ispn.includes('class="foto-kotak')
    && !ispn.includes('Nama Lengkap Narapidana/Klien Pemasyarakatan')
    && !ispn.includes('<b>PENTING:</b>') && !ispn.includes('Tujuan Asesmen')
    && ispn.includes('PENORMAAN INSTRUMEN SCREENING')
    && ispn.includes('Data Demografi Narapidana') && ispn.includes('36,86'), dok.ispn.status);
  const setuju = dok.persetujuan.teks;
  cek('persetujuan: tanpa blok identitas pembuka/foto/PENTING, consent + identitas consent tetap',
    dok.persetujuan.ok && !setuju.includes('class="halaman-identitas"') && !setuju.includes('class="foto-kotak')
    && !setuju.includes('Nama Lengkap Narapidana/Klien Pemasyarakatan')
    && !setuju.includes('<b>PENTING:</b>') && !setuju.includes('Tujuan Asesmen')
    && setuju.includes('LEMBAR PERSETUJUAN (INFORMED CONSENT)')
    && setuju.includes('Klien Uji Dokumen'), dok.persetujuan.status);
  for (const ins of ['rri','ispn','persetujuan']) {
    const r = await fetch(`${sv.base}/api/asesmen/${id}/dokumen?instrumen=${ins}&unduh=1`,
      { headers: { Cookie: pk.cookie } });
    const buf = Buffer.from(await r.arrayBuffer());
    cek('PDF ' + ins + ' sungguhan %PDF', r.ok && buf.slice(0,4).toString() === '%PDF' && buf.length > 2000, r.status);
  }
} finally { await sv.berhenti(); }
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
