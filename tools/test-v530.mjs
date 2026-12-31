// v5.30 — Paket C tutup bypass (Fayhsa 31 Des 2026
// 17:42 WIB): hasil Pendampingan saja tidak menutup,
// bukti Litmas terkunci sesudah Layak/TPP, revisi anev
// wajib, langkah Pengawasan wajib bukti, jam Kerja
// Sosial monoton bertanggal+catatan, tanggal After Care
// terkunci, evaluasi Latihan Kerja di akhir masa,
// pengakhiran lewat masa tidak terkunci, batal nomor
// beralasan + tidak sesudah final Srikandi.
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n
    + (ok ? '' : ' ' + String(i).slice(0, 300))); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v5.30', app.includes("APP_VERSION = 'v5.31'"));
cek('kunci bukti satu helper web+mobile+koordinat',
  server.includes('function buktiLitmasTerkunciV530')
  && (server.match(/buktiLitmasTerkunciV530\(/g) || []).length >= 4);
cek('revisi anev wajib + mobile lit.id',
  server.includes('Revisi draft belum diunggah')
  && server.includes('perluPerbaikanTppTerakhirV512(lit.id)'));
cek('UI pengawasan simpan dokumen dulu, KS tanggal+catatan',
  app.includes('dokumen output tersimpan dulu')
  && app.includes('ksTgl') && app.includes('ksCatatan'));
cek('BEGIN IMMEDIATE + busy_timeout',
  server.includes("db.exec('BEGIN IMMEDIATE')")
  && server.includes('PRAGMA busy_timeout = 5000'));

const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v530-'));
for (const f of ['server.js', 'hari-libur-skb-2026-2027.json'])
  cpSync(path.join(akar, f), path.join(dir, f));
for (const dd of ['lib', 'db', 'public'])
  cpSync(path.join(akar, dd), path.join(dir, dd), { recursive: true });
mkdirSync(path.join(dir, 'tools'), { recursive: true });
if (existsSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json')))
  cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'),
    path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
mkdirSync(path.join(dir, 'data'), { recursive: true });
mkdirSync(path.join(dir, 'uploads'), { recursive: true });
symlinkSync(path.join(akar, 'node_modules'),
  path.join(dir, 'node_modules'));
const port = 35530 + Math.floor(Math.random() * 200);
const env = { ...process.env, PORT: String(port),
  SESSION_SECRET: 'uji-v530-rahasia-sandbox-saja' };
delete env.FONNTE_TOKEN; delete env.MONALISA_CONFIG_INSTANSI;
delete env.MONALISA_MODE_SIMULASI;
const anak = spawn('node', ['server.js'],
  { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
let keluar = '';
anak.stdout.on('data', x => { keluar += x; });
anak.stderr.on('data', x => { keluar += x; });
const base = `http://localhost:${port}`;
async function login(username, password) {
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
async function api(cookie, method, url, body) {
  const r = await fetch(base + url, { method,
    headers: { Cookie: cookie,
      ...(body === undefined ? {}
        : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) {}
  return { ok: r.ok, status: r.status, json, teks };
}
try {
  const batas = Date.now() + 240000;
  for (;;) {
    if (anak.exitCode !== null)
      throw new Error('server uji mati:\n' + keluar.slice(-2000));
    try { const r = await fetch(base + '/'); if (r.ok) break; }
    catch (e) { /* belum siap */ }
    if (Date.now() > batas) throw new Error('server uji timeout');
    await tidur(500);
  }
  await tidur(300);
  const admin = await login('admin', 'admin123');
  const pk = await login('fayhsa', 'fayhsa123');
  cek('login Admin/PK sandbox', admin.ok && pk.ok,
    JSON.stringify(admin.body).slice(0, 160));
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.exec('PRAGMA busy_timeout=10000');
  let urut = 0;
  const buatKlien = (nama, kategori = 'Dewasa') => Number(
    db.prepare(`INSERT INTO klien
      (nama,kategori,jenis_kelamin,tgl_lahir,alamat,no_registrasi,
       jenis_program,status,pk_id) VALUES (?,?,?,?,?,?,?,?,?)`)
      .run(nama, kategori, 'L',
        kategori === 'Anak' ? '2012-05-01' : '1990-05-01',
        'Jl Uji 530', 'UJI530-' + (++urut), 'PB', 'Aktif', pk.id)
      .lastInsertRowid);
  const kid = buatKlien('Klien Uji 530');
  const pdpId = Number(db.prepare(`INSERT INTO pendampingan
    (klien_id,jenis,pk_id,status) VALUES (?,'KEPOLISIAN',?,'Berjalan')`)
    .run(kid, pk.id).lastInsertRowid);
  const pngId = Number(db.prepare(`INSERT INTO pengawasan
    (klien_id,jenis_pengawasan,program,tgl_mulai,tgl_akhir,status)
    VALUES (?,'Berkala','PB','2026-12-01','2027-03-01','Aktif')`)
    .run(kid).lastInsertRowid);
  const ksId = Number(db.prepare(`INSERT INTO kerja_sosial
    (klien_id,total_jam,jam_selesai,tgl_mulai,status)
    VALUES (?,10,0,'2026-12-01','Berjalan')`).run(kid).lastInsertRowid);
  const acId = Number(db.prepare(`INSERT INTO after_care
    (klien_id,tgl_mulai,tgl_akhir,no_sk_kepala,pk_id,status)
    VALUES (?,'2026-12-01','2027-03-01','SK-UJI-530',?,'Aktif')`)
    .run(kid, pk.id).lastInsertRowid);
  const anakId = buatKlien('Anak Uji 530', 'Anak');
  const kedLat = Number(db.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,tgl_akhir,status,pk_id)
    VALUES (?,'PASCA_AJUDIKASI','Latihan Kerja','LATIHAN_KERJA',
      '2026-12-01','2027-06-01','Aktif',?)`)
    .run(anakId, pk.id).lastInsertRowid);
  const lewatId = buatKlien('Lewat Masa Uji 530');
  db.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,tgl_akhir,status,pk_id)
    VALUES (?,'PASCA_AJUDIKASI','Pembimbingan PB','PB',
      '2026-01-01','2026-12-01','Aktif',?)`).run(lewatId, pk.id);
  const litId = Number(db.prepare(`INSERT INTO litmas
    (klien_id,jenis_litmas,status,tgl_registrasi,pemohon,pk_id)
    VALUES (?,'PB','Selesai','2026-12-20','Lapas Uji',?)`)
    .run(kid, pk.id).lastInsertRowid);
  const bukuId = Number(db.prepare(`INSERT INTO buku_surat_keluar
    (tahun,urut,nomor,jenis_nama,klasifikasi,tanggal_surat,perihal,
     sumber,litmas_id,status,tingkat_keamanan)
    VALUES (2026,99,'WP.10.PAS.8/T/PK.07.01/99/2026','Litmas',
      'PK.07.01','2026-12-31','Laporan Litmas Uji','OPERATOR',?,
      'TERCATAT','T')`).run(litId).lastInsertRowid);
  db.close();

  const hasilSaja = await api(pk.cookie, 'PUT',
    '/api/pendampingan/' + pdpId,
    { hasil: 'Selesai diperiksa', tgl_pendampingan: '2026-12-31' });
  cek('hasil Pendampingan saja ditolak, arah generate laporan',
    hasilSaja.status === 400
    && /generate Laporan Pendampingan/.test(hasilSaja.teks),
    hasilSaja.teks.slice(0, 200));

  const langkahKosong = await api(admin.cookie, 'PUT',
    '/api/pengawasan/' + pngId + '/langkah', { langkah: 'persiapan' });
  cek('langkah Pengawasan tanpa bukti ditolak',
    langkahKosong.status === 400
    && /Rencana Pengawasan/.test(langkahKosong.teks),
    langkahKosong.teks.slice(0, 200));
  const langkahBukti = await api(admin.cookie, 'PUT',
    '/api/pengawasan/' + pngId + '/langkah',
    { langkah: 'persiapan', rencana_pengawasan: 'Rencana kunjungan uji',
      tanggal_pelaksanaan: '2026-12-30' });
  cek('langkah Pengawasan berbukti diterima',
    langkahBukti.ok, langkahBukti.teks.slice(0, 200));

  const jamAbsolut = await api(pk.cookie, 'PUT',
    '/api/kerja-sosial/' + ksId + '/progres', { jam_selesai: 10 });
  cek('jam Kerja Sosial absolut tanpa sesi ditolak',
    jamAbsolut.status === 400, jamAbsolut.teks.slice(0, 200));
  const jamSesi = await api(pk.cookie, 'PUT',
    '/api/kerja-sosial/' + ksId + '/progres',
    { jam_selesai: 10, tanggal_pelaksanaan: '2026-12-30',
      catatan: 'Sesi kerja sosial di mitra uji' });
  cek('jam Kerja Sosial sesi bertanggal+catatan diterima',
    jamSesi.ok && jamSesi.json.status === 'Selesai',
    jamSesi.teks.slice(0, 200));
  const jamTurun = await api(pk.cookie, 'PUT',
    '/api/kerja-sosial/' + ksId + '/progres',
    { jam_selesai: 5, tanggal_pelaksanaan: '2026-12-30',
      catatan: 'turun' });
  cek('jam Kerja Sosial tidak bisa diturunkan',
    jamTurun.status === 400, jamTurun.teks.slice(0, 200));

  const acMajukan = await api(pk.cookie, 'PUT',
    '/api/after-care/' + acId, { tgl_akhir: '2026-12-30' });
  cek('tanggal akhir After Care terkunci dari assign',
    acMajukan.status === 400
    && /terkunci/.test(acMajukan.teks), acMajukan.teks.slice(0, 200));

  const evalDini = await api(pk.cookie, 'POST',
    '/api/catatan-bimbingan',
    { klien_id: anakId, tanggal: '2026-12-31',
      catatan: 'Evaluasi akhir uji',
      jenis_catatan: 'LATIHAN_KERJA_EVALUASI_AKHIR' });
  cek('evaluasi akhir Latihan Kerja sebelum masa berakhir ditolak',
    evalDini.status === 400
    && /belum berakhir/.test(evalDini.teks), evalDini.teks.slice(0, 200));

  const batalTanpaAlasan = await api(admin.cookie, 'POST',
    '/api/surat-keluar/' + bukuId + '/batal', {});
  cek('batal nomor Surat Keluar wajib alasan',
    batalTanpaAlasan.status === 400, batalTanpaAlasan.teks.slice(0, 200));

  const akhiriLewat = await api(pk.cookie, 'POST',
    '/api/klien/' + lewatId + '/pengakhiran',
    { alasan: 'Selesai', tgl_pengakhiran: '2026-12-31' });
  cek('pembimbingan lewat masa tetap bisa diakhiri PK-nya',
    akhiriLewat.ok, akhiriLewat.teks.slice(0, 200));
} catch (e) {
  console.log('GALAT', e.message);
  console.log(keluar.slice(-2500));
  gagal++;
} finally {
  anak.kill('SIGTERM');
  await tidur(500);
  if (anak.exitCode === null) anak.kill('SIGKILL');
}
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
