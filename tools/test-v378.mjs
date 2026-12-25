// Uji v3.78 — Surat Perintah PDF langsung satu mesin
// generik (Fayhsa 25 Des 2026 17:49-17:50 WIB, termasuk
// anak). Sandbox,
// tanpa Playwright. Jalankan: node tools/test-v377.mjs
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
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'lib/pdf-surat-perintah-v378.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' });
    cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.78 satu sumber',
  app.includes("const APP_VERSION = 'v3.78';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.78 sesudah v3.77 + aturan hidup',
  arsip.indexOf('## Definisi v3.78') > arsip.indexOf('## Definisi v3.77')
  && agents.includes('Surat Perintah PDF langsung satu mesin generik (v3.78'));


console.log('== Definisi jenis generik + anak ==');
const lib = createRequire(import.meta.url)(
  path.join(akar, 'lib/pdf-surat-perintah-v378.js'));
const daftar = lib.daftarJenisSprintV378();
cek('10 jenis: Litmas/Pendampingan/Pengawasan/Limpah/Lainnya + 5 anak',
  daftar.length === 10
  && ['LITMAS','PENDAMPINGAN','PENGAWASAN','LIMPAH_LITMAS','LAINNYA',
    'LITMAS_ANAK','PENDAMPINGAN_ANAK','DIVERSI',
    'SIDANG_PENGADILAN_ANAK','LIMPAH_ANAK']
    .every(k => daftar.some(j => j.kode_jenis === k)));
cek('klasifikasi per jenis + dasar anak SPPA',
  lib.definisiJenisSprintV378('PENGAWASAN').kode === 'PK.07.04'
  && lib.definisiJenisSprintV378('DIVERSI').kode === 'PK.07.02'
  && lib.definisiJenisSprintV378('DIVERSI').dasar
    .some(d => d.includes('Undang-Undang Nomor 11 Tahun 2012'))
  && daftar.filter(j => j.anak).length === 5);
cek('isi Pendampingan disesuaikan: hak klien + koordinasi APH/keluarga',
  lib.definisiJenisSprintV378('PENDAMPINGAN').perihal.includes('Pendampingan Klien')
  && lib.definisiJenisSprintV378('PENDAMPINGAN').untuk.includes('keluarga/penjamin')
  && lib.definisiJenisSprintV378('PENDAMPINGAN').lapor.includes('rekomendasi tindak lanjut'));
cek('isi Pengawasan disesuaikan: syarat reintegrasi + deteksi pelanggaran',
  lib.definisiJenisSprintV378('PENGAWASAN').perihal.includes('Pengawasan Klien')
  && lib.definisiJenisSprintV378('PENGAWASAN').untuk.includes('verifikasi kepatuhan wajib lapor')
  && lib.definisiJenisSprintV378('PENGAWASAN').lapor.includes('usulan pencabutan program'));
const libTeks = readFileSync('lib/pdf-surat-perintah-v378.js', 'utf8');
cek('indentasi penomoran hanging indent kolom nomor tetap',
  libTeks.includes('NOMOR_W') && libTeks.includes('isiW - NOMOR_W'));
const server = readFileSync('server.js', 'utf8');
cek('endpoint cetak web+mobile + placeholder + tanpa Google di jalur baru',
  server.includes("app.get('/api/surat-perintah/:id/cetak'")
  && server.includes("app.get('/api/mobile/v1/surat-perintah/:id/cetak'")
  && server.includes('${ttd_pengirim}')
  && app.includes('spJenisSprint') && app.includes('cetakSuratPerintah'));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v378-'));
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
  const port = 39378 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v377-rahasia-sandbox-saja' };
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


console.log('== Sandbox: ambil nomor generik + cetak PDF ==');
const dir = buatSandbox();
let sv = await jalankanServer(dir);
await sv.berhenti();
{
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.prepare("UPDATE users SET must_change_password=0 WHERE username IN ('pk_contoh','kasubsi_reg')").run();
  const pk = db.prepare("SELECT id FROM users WHERE username='pk_contoh'").get();
  const kAnak = Number(db.prepare(`INSERT INTO klien
    (no_registrasi, nama, kategori, jenis_program, pk_id, status, is_contoh)
    VALUES ('AN.1/I/2026-1','Anak Contoh Diversi','Anak','DIVERSI',?,'Aktif',1)`)
    .run(pk.id).lastInsertRowid);
  const kDewasa = Number(db.prepare(`INSERT INTO klien
    (no_registrasi, nama, kategori, jenis_program, pk_id, status, is_contoh)
    VALUES ('PB.D/2/I/2026-2','Klien Contoh Pembimbingan','Dewasa','PB',?,'Aktif',1)`)
    .run(pk.id).lastInsertRowid);
  globalThis.__tugasDiversi = Number(db.prepare(`INSERT INTO tugas_pk
    (pk_id, klien_id, jenis_tugas, deskripsi, status)
    VALUES (?, ?, 'Pendampingan Diversi', 'Musyawarah diversi anak contoh', 'BARU')`)
    .run(pk.id, kAnak).lastInsertRowid);
  globalThis.__tugasBimbing = Number(db.prepare(`INSERT INTO tugas_pk
    (pk_id, klien_id, jenis_tugas, deskripsi, status)
    VALUES (?, ?, 'Pembimbingan', 'Pembimbingan klien contoh', 'BARU')`)
    .run(pk.id, kDewasa).lastInsertRowid);
  const kAwas = Number(db.prepare(`INSERT INTO klien
    (no_registrasi, nama, kategori, jenis_program, pk_id, status, is_contoh)
    VALUES ('PB.D/3/I/2026-3','Klien Contoh Pengawasan','Dewasa','PENGAWASAN',?,'Aktif',1)`)
    .run(pk.id).lastInsertRowid);
  globalThis.__tugasAwas = Number(db.prepare(`INSERT INTO tugas_pk
    (pk_id, klien_id, jenis_tugas, deskripsi, status)
    VALUES (?, ?, 'Pengawasan', 'Pengawasan berkala contoh', 'BARU')`)
    .run(pk.id, kAwas).lastInsertRowid);
  const kLimpahAnak = Number(db.prepare(`INSERT INTO klien
    (no_registrasi, nama, kategori, jenis_program, pk_id, status, is_contoh)
    VALUES ('AN.2/I/2026-4','Anak Contoh Limpah','Anak','LITMAS',?,'Aktif',1)`)
    .run(pk.id).lastInsertRowid);
  globalThis.__tugasLimpahAnak = Number(db.prepare(`INSERT INTO tugas_pk
    (pk_id, klien_id, jenis_tugas, deskripsi, status)
    VALUES (?, ?, 'Limpah Litmas Anak', 'Pelimpahan litmas anak contoh', 'BARU')`)
    .run(pk.id, kLimpahAnak).lastInsertRowid);
  db.close();
}
sv = await jalankanServer(dir);
try {
  let x = await panggil(sv.base, '/api/login', { metode: 'POST',
    body: { username: 'pk_contoh', password: 'pk123' } });
  const cookie = x.cookie;
  cek('login web PK', !!cookie, x.status);
  x = await panggil(sv.base, '/api/surat-perintah', { cookie });
  cek('buku mengirim daftar jenis sprint generik + anak',
    x.status === 200 && (x.body.jenis_sprint || []).length === 10
    && x.body.jenis_sprint.some(j => j.kode_jenis === 'DIVERSI'),
    JSON.stringify(x.body).slice(0, 300));
  x = await panggil(sv.base, '/api/surat-perintah', { metode: 'POST',
    cookie, body: { tugas_id: globalThis.__tugasDiversi, jenis_sprint: 'DIVERSI',
      perihal: 'Surat Perintah Pelaksanaan Diversi — Anak Contoh',
      tanggal_surat: '2026-12-25',
      tanggal_pelaksanaan: '2026-12-28',
      tempat: 'Pengadilan Negeri Jakarta Barat',
      untuk: 'Melaksanakan fasilitasi diversi anak contoh.' } });
  const idDiversi = x.body.catatan && x.body.catatan.id;
  cek('ambil nomor diversi klasifikasi PK.07.02 tanpa tahun',
    x.status === 200 && /\/PK\.07\.02\/\d+$/.test(x.body.nomor || '')
    && x.body.catatan.jenis_sprint === 'DIVERSI',
    JSON.stringify(x.body).slice(0, 300));
  let r = await fetch(sv.base + '/api/surat-perintah/' + idDiversi
    + '/cetak', { headers: { Cookie: cookie } });
  const html = await r.text();
  cek('pratinjau HTML kop/judul/placeholder/Kepala sekarang/tanpa footer',
    r.status === 200 && html.includes('SURAT PERINTAH')
    && html.includes('${ttd_pengirim}')
    && html.includes('Raden Mas Kristyo Nugroho')
    && html.includes('Undang-Undang Nomor 11 Tahun 2012')
    && html.includes('Pengadilan Negeri Jakarta Barat')
    && !html.includes('Dicetak dari MONALISA'));
  r = await fetch(sv.base + '/api/surat-perintah/' + idDiversi
    + '/cetak?format=pdf', { headers: { Cookie: cookie } });
  const pdf = Buffer.from(await r.arrayBuffer());
  cek('unduh PDF sungguhan no-store nama berkas surat-perintah',
    r.status === 200 && pdf.subarray(0, 4).toString() === '%PDF'
    && (r.headers.get('content-disposition') || '')
      .includes('surat-perintah-')
    && (r.headers.get('cache-control') || '').includes('no-store'));
  x = await panggil(sv.base, '/api/surat-perintah', { metode: 'POST',
    cookie, body: { tugas_id: globalThis.__tugasAwas, jenis_sprint: 'PENGAWASAN',
      tanggal_pelaksanaan: '2026-12-29', tempat: 'Rumah penjamin contoh' } });
  cek('jenis pengawasan perihal bawaan + klasifikasi PK.07.04',
    x.status === 200 && /\/PK\.07\.04\/\d+$/.test(x.body.nomor || '')
    && (x.body.catatan.perihal || '').includes('Pengawasan'),
    JSON.stringify(x.body).slice(0, 300));
  x = await panggil(sv.base, '/api/surat-perintah', { cookie });
  cek('picker tugas: diversi anak masuk terisi, pembimbingan dikecualikan',
    (x.body.tugas_sprint || []).some(t =>
      t.tugas_id === globalThis.__tugasDiversi
      && t.jenis_sprint === 'DIVERSI'
      && t.untuk.includes('Anak Contoh Diversi'))
    && !(x.body.tugas_sprint || []).some(t =>
      t.tugas_id === globalThis.__tugasBimbing),
    JSON.stringify(x.body.tugas_sprint).slice(0, 400));
  const bukuSebelum = (x.body.rows || []).length;
  x = await panggil(sv.base, '/api/surat-perintah', { metode: 'POST',
    cookie, body: { jenis_sprint: 'LITMAS', perihal: 'Tanpa tugas' } });
  cek('tanpa penugasan ditolak jujur', x.status === 400
    && /Belum ada penugasan/.test(x.body.error || ''),
    JSON.stringify(x.body).slice(0, 200));
  x = await panggil(sv.base, '/api/surat-perintah', { cookie });
  cek('nomor tidak terbakar sesudah penolakan',
    (x.body.rows || []).length === bukuSebelum,
    (x.body.rows || []).length + ' vs ' + bukuSebelum);
  const tugasDiversi = (x.body.tugas_sprint || [])
    .find(t => t.tugas_id === globalThis.__tugasDiversi);
  x = await panggil(sv.base, '/api/surat-perintah', { metode: 'POST',
    cookie, body: { tugas_id: tugasDiversi.tugas_id,
      jenis_sprint: tugasDiversi.jenis_sprint,
      perihal: tugasDiversi.perihal, dasar: tugasDiversi.dasar,
      untuk: tugasDiversi.untuk,
      tanggal_pelaksanaan: '2026-12-28',
      tempat: 'Pengadilan Negeri Jakarta Barat' } });
  cek('ambil sprint dari tugas terpilih tersimpan tugas_id',
    x.status === 200 && x.body.catatan.jenis_sprint === 'DIVERSI',
    JSON.stringify(x.body).slice(0, 300));
  x = await panggil(sv.base, '/api/surat-perintah', { metode: 'POST',
    cookie, body: { tugas_id: globalThis.__tugasBimbing,
      jenis_sprint: 'LAINNYA', perihal: 'Uji pembimbingan' } });
  cek('tugas pembimbingan ditolak server', x.status === 400, x.status);
  x = await panggil(sv.base, '/api/surat-perintah', { metode: 'POST',
    cookie, body: { jenis_sprint: 'TIDAK_ADA', perihal: 'Uji' } });
  cek('jenis tidak dikenal ditolak', x.status === 400, x.status);
  r = await fetch(sv.base + '/api/surat-perintah/' + idDiversi + '/cetak');
  cek('tanpa login ditolak', r.status === 401, r.status);
  // Mobile: login token, ambil limpah anak, cetak PDF.
  x = await panggil(sv.base, '/api/mobile/v1/login', { metode: 'POST',
    body: { username: 'pk_contoh', password: 'pk123',
      perangkat_nama: 'HP Uji378', platform: 'android' } });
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
  x = await panggilToken('/api/mobile/v1/surat-perintah/ambil',
    { metode: 'POST', body: { jenis_sprint: 'LITMAS',
      perihal: 'Tanpa tugas mobile' } });
  cek('mobile tanpa penugasan ditolak', x.status === 400
    && /Belum ada penugasan/.test(x.body.error || ''), x.status);
  x = await panggilToken('/api/mobile/v1/surat-perintah/ambil',
    { metode: 'POST', body: { tugas_id: globalThis.__tugasLimpahAnak, jenis_sprint: 'LIMPAH_ANAK',
      tanggal_pelaksanaan: '2026-12-30',
      tempat: 'Rumah orang tua/wali anak contoh' } });
  const idLimpah = x.body.surat && x.body.surat.id;
  cek('mobile ambil limpah anak PK.07.01 + label + bisa cetak',
    x.status === 200 && /\/PK\.07\.01\/\d+$/.test(x.body.nomor || '')
    && x.body.surat.jenis_sprint_label.includes('Limpah Anak')
    && x.body.surat.bisa_cetak === true,
    JSON.stringify(x.body).slice(0, 300));
  r = await fetch(sv.base + '/api/mobile/v1/surat-perintah/'
    + idLimpah + '/cetak?format=pdf',
    { headers: { Authorization: 'Bearer ' + token } });
  const pdfMob = Buffer.from(await r.arrayBuffer());
  x = await panggil(sv.base, '/api/surat-perintah', { cookie });
  cek('tanggal pelaksanaan tersimpan tampil di Buku web',
    (x.body.rows || []).some(r =>
      r.tanggal_pelaksanaan === '2026-12-28'));
  x = await panggilToken('/api/mobile/v1/surat-perintah');
  cek('tanggal pelaksanaan tampil di Buku mobile',
    (x.body.surat || []).some(r =>
      r.tanggal_pelaksanaan === '2026-12-30'));
  x = await panggil(sv.base, '/api/tugas', { cookie });
  cek('Tugas Saya web menandai sprint_rencana, pembimbingan tidak',
    (Array.isArray(x.body) ? x.body : []).some(t =>
      t.id === globalThis.__tugasDiversi && t.sprint_rencana)
    && (Array.isArray(x.body) ? x.body : []).some(t =>
      t.id === globalThis.__tugasBimbing && !t.sprint_rencana));
  x = await panggilToken('/api/mobile/v1/tugas');
  cek('Tugas Saya mobile menandai sprint_rencana',
    (x.body.tugas || []).some(t =>
      t.id === globalThis.__tugasDiversi && t.sprint_rencana));
  cek('mobile cetak PDF token sungguhan',
    r.status === 200 && pdfMob.subarray(0, 4).toString() === '%PDF');
  // Ambil nomor saja selain PK: tercatat Buku tanpa PDF.
  x = await panggil(sv.base, '/api/login', { metode: 'POST',
    body: { username: 'kasubsi_reg', password: 'reg123' } });
  const cookieNonPk = x.cookie;
  cek('login web selain PK', !!cookieNonPk, x.status);
  x = await panggil(sv.base, '/api/surat-perintah', { cookie: cookieNonPk });
  cek('buku selain PK bisa_nomor_saja', x.body.bisa_nomor_saja === true);
  x = await panggil(sv.base, '/api/surat-perintah', { metode: 'POST',
    cookie: cookieNonPk, body: { cara: 'NOMOR_SAJA',
      perihal: 'Surat Perintah Rapat Koordinasi Contoh' } });
  cek('nomor saja tanpa deskripsi ditolak', x.status === 400
    && /Deskripsi/.test(x.body.error || ''), JSON.stringify(x.body));
  x = await panggil(sv.base, '/api/surat-perintah', { metode: 'POST',
    cookie: cookieNonPk, body: { cara: 'NOMOR_SAJA',
      perihal: 'Surat Perintah Rapat Koordinasi Contoh',
      deskripsi: 'Menghadiri rapat koordinasi contoh',
      tanggal_pelaksanaan: '2026-12-29',
      tempat: 'Ruang rapat contoh',
      unit_peminta: 'Sub Bagian Tata Usaha' } });
  const idNomorSaja = x.body.catatan && x.body.catatan.id;
  cek('nomor saja tercatat lengkap tanpa tugas, bisa_cetak false',
    x.status === 200 && !!x.body.nomor
    && x.body.catatan.cara === 'NOMOR_SAJA'
    && x.body.catatan.deskripsi.includes('rapat koordinasi')
    && x.body.catatan.tanggal_pelaksanaan === '2026-12-29'
    && x.body.catatan.tempat === 'Ruang rapat contoh'
    && x.body.catatan.bisa_cetak === false,
    JSON.stringify(x.body).slice(0, 400));
  r = await fetch(sv.base + '/api/surat-perintah/' + idNomorSaja
    + '/cetak?format=pdf', { headers: { Cookie: cookieNonPk } });
  cek('nomor saja cetak PDF ditolak jujur', r.status === 400, r.status);
  x = await panggil(sv.base, '/api/surat-perintah',
    { cookie: cookieNonPk });
  cek('nomor saja tampil di Buku pemiliknya',
    (x.body.rows || []).some(r => r.id === idNomorSaja
      && r.cara === 'NOMOR_SAJA'));
} finally {
  await sv.berhenti();
}
console.log(`\nHasil v3.78: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
