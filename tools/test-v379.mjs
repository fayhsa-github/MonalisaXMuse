// Uji v3.79 — PK juga dibuka ambil nomor saja tanpa tugas
// (Fayhsa 25 Des 2026 18:55 WIB): menu Surat Perintah PK
// memilih tugas ditugaskan (PDF) atau ambil nomor saja
// (perihal/deskripsi/tanggal pelaksanaan/tempat, tercatat
// Buku tanpa PDF). Gerbang tugas hanya sprint ber-PDF.
// Sandbox, tanpa Playwright. Jalankan: node tools/test-v379.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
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
const server = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const appMobile = readFileSync('../monalisa-mobile/App.js', 'utf8');
console.log('== Sintaks + versi + definisi ==');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' });
  cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek('APP_VERSION v3.79 satu sumber',
  app.includes("const APP_VERSION = 'v3.79';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.79 sesudah v3.78 + aturan hidup',
  arsip.indexOf('## Definisi v3.79') > arsip.indexOf('## Definisi v3.78')
  && agents.includes('PK juga dibuka ambil nomor saja'));
cek('web: pilihan cara sprint PDF / nomor saja PK',
  app.includes('id="spCara"') && app.includes('persuratanCaraBerubah')
  && app.includes('Ambil Nomor Saja — tanpa tugas')
  && app.includes("document.getElementById('spCara')?.value === 'NOMOR_SAJA'"));
cek('mobile: pilihan cara + form nomor saja PK',
  appMobile.includes("cara === 'NOMOR_SAJA'")
  && appMobile.includes('bisa_nomor_saja')
  && appMobile.includes('Deskripsi Kegiatan')
  && appMobile.includes('tercatat di Buku Surat'));
cek('server: nomor saja web+mobile, gerbang hanya PDF',
  (server.match(/cara \|\| ''\)\.toUpperCase\(\) === 'NOMOR_SAJA'/g) || [])
    .length >= 2
  && server.includes('gerbangTugasSprintV378(req.user, b)')
  && server.includes('gerbangTugasSprintV378(req.user, b)'));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v379-'));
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
  const port = 39379 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v379-rahasia-sandbox-saja' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_AI_EXE; delete env.MONALISA_AI_MODEL;
  delete env.MONALISA_AI_URL;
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
async function panggil(base, jalur, { metode = 'GET', body, cookie } = {}) {
  const r = await fetch(base + jalur, { method: metode,
    headers: { 'Content-Type': 'application/json',
      ...(cookie ? { Cookie: cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined });
  return { status: r.status,
    cookie: (r.headers.getSetCookie ? r.headers.getSetCookie() : [])
      .map(c => c.split(';')[0]).join('; '),
    body: await r.json().catch(() => ({})) };
}

console.log('== Sandbox: PK nomor saja web+mobile, PDF tetap gerbang ==');
const dir = buatSandbox();
let sv = await jalankanServer(dir);
await sv.berhenti();
let tugasDiversi;
{
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.prepare("UPDATE users SET must_change_password=0 WHERE username IN ('pk_contoh','kasubsi_reg')").run();
  const pk = db.prepare("SELECT id FROM users WHERE username='pk_contoh'").get();
  const kAnak = Number(db.prepare(`INSERT INTO klien
    (no_registrasi, nama, kategori, jenis_program, pk_id, status, is_contoh)
    VALUES ('AN.1/I/2026-1','Anak Contoh Diversi','Anak','DIVERSI',?,'Aktif',1)`)
    .run(pk.id).lastInsertRowid);
  tugasDiversi = Number(db.prepare(`INSERT INTO tugas_pk
    (pk_id, klien_id, jenis_tugas, deskripsi, status)
    VALUES (?, ?, 'Pendampingan Diversi', 'Musyawarah diversi anak contoh', 'BARU')`)
    .run(pk.id, kAnak).lastInsertRowid);
  db.close();
}
sv = await jalankanServer(dir);
try {
  let x = await panggil(sv.base, '/api/login', { metode: 'POST',
    body: { username: 'pk_contoh', password: 'pk123' } });
  const cookie = x.cookie;
  cek('login web PK', !!cookie, x.status);
  x = await panggil(sv.base, '/api/surat-perintah', { cookie });
  cek('buku PK bisa_nomor_saja + picker tugas tetap ada',
    x.status === 200 && x.body.bisa_nomor_saja === true
    && (x.body.tugas_sprint || []).some(t => t.tugas_id === tugasDiversi),
    JSON.stringify(x.body).slice(0, 300));
  const bukuAwal = (x.body.rows || []).length;
  // Tanpa cara nomor saja dan tanpa tugas: tetap gerbang PDF.
  x = await panggil(sv.base, '/api/surat-perintah', { metode: 'POST',
    cookie, body: { jenis_sprint: 'LITMAS', perihal: 'Tanpa tugas' } });
  cek('sprint PDF tanpa penugasan tetap ditolak',
    x.status === 400 && /Belum ada penugasan/.test(x.body.error || ''),
    JSON.stringify(x.body).slice(0, 200));
  // Nomor saja PK tanpa deskripsi ditolak, nomor tidak terbakar.
  x = await panggil(sv.base, '/api/surat-perintah', { metode: 'POST',
    cookie, body: { cara: 'NOMOR_SAJA',
      perihal: 'Surat Perintah Rapat Contoh PK' } });
  cek('PK nomor saja tanpa deskripsi ditolak',
    x.status === 400 && /Deskripsi/.test(x.body.error || ''),
    JSON.stringify(x.body).slice(0, 200));
  x = await panggil(sv.base, '/api/surat-perintah', { cookie });
  cek('nomor tidak terbakar sesudah penolakan',
    (x.body.rows || []).length === bukuAwal,
    (x.body.rows || []).length + ' vs ' + bukuAwal);
  // Nomor saja PK lengkap tanpa tugas: tercatat, tanpa PDF.
  x = await panggil(sv.base, '/api/surat-perintah', { metode: 'POST',
    cookie, body: { cara: 'NOMOR_SAJA',
      perihal: 'Surat Perintah Rapat Contoh PK',
      deskripsi: 'Menghadiri rapat koordinasi contoh',
      tanggal_pelaksanaan: '2026-12-29',
      tempat: 'Ruang rapat contoh',
      unit_peminta: 'Seksi Bimbingan Klien Dewasa' } });
  const idNomorSaja = x.body.catatan && x.body.catatan.id;
  cek('PK nomor saja tercatat lengkap tanpa tugas, bisa_cetak false',
    x.status === 200 && !!x.body.nomor && x.body.cara === 'NOMOR_SAJA'
    && x.body.catatan.cara === 'NOMOR_SAJA'
    && x.body.catatan.deskripsi.includes('rapat koordinasi')
    && x.body.catatan.tanggal_pelaksanaan === '2026-12-29'
    && x.body.catatan.tempat === 'Ruang rapat contoh'
    && !x.body.catatan.tugas_id
    && x.body.catatan.bisa_cetak === false,
    JSON.stringify(x.body).slice(0, 400));
  let r = await fetch(sv.base + '/api/surat-perintah/' + idNomorSaja
    + '/cetak?format=pdf', { headers: { Cookie: cookie } });
  cek('PK nomor saja cetak PDF ditolak jujur', r.status === 400, r.status);
  x = await panggil(sv.base, '/api/surat-perintah', { cookie });
  cek('PK nomor saja tampil di Buku pemiliknya',
    (x.body.rows || []).some(row => row.id === idNomorSaja
      && row.cara === 'NOMOR_SAJA'));
  // Jalur tugas ber-PDF tetap jalan.
  x = await panggil(sv.base, '/api/surat-perintah', { metode: 'POST',
    cookie, body: { tugas_id: tugasDiversi, jenis_sprint: 'DIVERSI',
      tanggal_pelaksanaan: '2026-12-28',
      tempat: 'Pengadilan Negeri Jakarta Barat' } });
  const idPdf = x.body.catatan && x.body.catatan.id;
  cek('PK dari tugas tetap ambil nomor ber-PDF',
    x.status === 200 && x.body.catatan.bisa_cetak !== false,
    JSON.stringify(x.body).slice(0, 300));
  r = await fetch(sv.base + '/api/surat-perintah/' + idPdf
    + '/cetak?format=pdf', { headers: { Cookie: cookie } });
  const pdf = Buffer.from(await r.arrayBuffer());
  cek('PDF sprint tugas sungguhan', r.status === 200
    && pdf.subarray(0, 4).toString() === '%PDF');
  // Mobile PK.
  x = await panggil(sv.base, '/api/mobile/v1/login', { metode: 'POST',
    body: { username: 'pk_contoh', password: 'pk123',
      perangkat_nama: 'HP Uji379', platform: 'android' } });
  const token = x.body.akses_token;
  cek('login mobile PK token', x.status === 200 && !!token, x.status);
  const panggilToken = async (jalur, opsi = {}) => {
    const rr = await fetch(sv.base + jalur, { method: opsi.metode || 'GET',
      headers: { 'Content-Type': 'application/json',
        Authorization: 'Bearer ' + token },
      body: opsi.body ? JSON.stringify(opsi.body) : undefined });
    return { status: rr.status, headers: rr.headers,
      body: await rr.json().catch(() => ({})) };
  };
  x = await panggilToken('/api/mobile/v1/surat-perintah');
  cek('buku mobile PK bisa_nomor_saja',
    x.status === 200 && x.body.bisa_nomor_saja === true,
    JSON.stringify(x.body).slice(0, 200));
  x = await panggilToken('/api/mobile/v1/surat-perintah/ambil',
    { metode: 'POST', body: { jenis_sprint: 'LITMAS',
      perihal: 'Tanpa tugas mobile' } });
  cek('mobile sprint PDF tanpa penugasan tetap ditolak',
    x.status === 400 && /Belum ada penugasan/.test(x.body.error || ''),
    x.status);
  x = await panggilToken('/api/mobile/v1/surat-perintah/ambil',
    { metode: 'POST', body: { cara: 'NOMOR_SAJA',
      perihal: 'Surat Perintah Kunjungan Contoh Mobile' } });
  cek('mobile PK nomor saja tanpa deskripsi ditolak',
    x.status === 400 && /Deskripsi/.test(x.body.error || ''), x.status);
  x = await panggilToken('/api/mobile/v1/surat-perintah/ambil',
    { metode: 'POST', body: { cara: 'NOMOR_SAJA',
      perihal: 'Surat Perintah Kunjungan Contoh Mobile',
      deskripsi: 'Kunjungan koordinasi contoh',
      tanggal_pelaksanaan: '2026-12-30',
      tempat: 'Instansi tujuan contoh',
      unit_peminta: 'Seksi Bimbingan Klien Anak' } });
  const idMobile = x.body.surat && x.body.surat.id;
  cek('mobile PK nomor saja tercatat tanpa PDF',
    x.status === 200 && !!x.body.nomor && x.body.cara === 'NOMOR_SAJA'
    && x.body.surat.cara === 'NOMOR_SAJA'
    && x.body.surat.deskripsi.includes('koordinasi')
    && x.body.surat.tanggal_pelaksanaan === '2026-12-30'
    && x.body.surat.tempat === 'Instansi tujuan contoh'
    && x.body.surat.bisa_cetak === false,
    JSON.stringify(x.body).slice(0, 400));
  r = await fetch(sv.base + '/api/mobile/v1/surat-perintah/'
    + idMobile + '/cetak?format=pdf',
    { headers: { Authorization: 'Bearer ' + token } });
  cek('mobile nomor saja cetak PDF ditolak', r.status === 400, r.status);
  x = await panggilToken('/api/mobile/v1/surat-perintah');
  cek('mobile nomor saja tampil di daftar pemiliknya',
    (x.body.surat || []).some(row => row.id === idMobile
      && row.cara === 'NOMOR_SAJA'));
  // Selain PK tetap nomor saja.
  x = await panggil(sv.base, '/api/login', { metode: 'POST',
    body: { username: 'kasubsi_reg', password: 'reg123' } });
  const cookieNonPk = x.cookie;
  x = await panggil(sv.base, '/api/surat-perintah', { metode: 'POST',
    cookie: cookieNonPk, body: { cara: 'NOMOR_SAJA',
      perihal: 'Surat Perintah Rapat Selain PK',
      deskripsi: 'Rapat contoh selain PK',
      tanggal_pelaksanaan: '2026-12-29', tempat: 'Ruang rapat' } });
  cek('selain PK nomor saja tetap jalan',
    x.status === 200 && x.body.catatan.cara === 'NOMOR_SAJA',
    JSON.stringify(x.body).slice(0, 300));
} finally {
  await sv.berhenti();
}
console.log(`\nHasil v3.79: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
