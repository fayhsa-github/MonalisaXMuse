// Uji v4.03 — modal bukti ringkas berlabel pendek grid
// sejajar + Perencanaan & Surat Perintah view saja sesudah
// diisi dan nomor terbit (Fayhsa 29 Des 2026 08:32 WIB).
// Statis + sandbox server, tanpa Playwright.
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const mobile = readFileSync('../monalisa-mobile/App.js', 'utf8');

console.log('== Versi + sintaks ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); } catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.50', app.includes("const APP_VERSION = 'v4.92';"));
console.log('== Perencanaan otomatis (statis) ==');
cek('web modal hanya keperluan + tanggal, tanpa field manual',
  app.includes('ringkasanOtomatisRencanaHTML')
  && app.includes('id="rsKeperluan"')
  && app.includes('id="rsTglPelaksanaan"')
  && !app.includes('id="rsJenis"') && !app.includes('id="rsTempat"')
  && !app.includes('id="rsPerihal"') && !app.includes('id="rsMenimbang"')
  && !app.includes('id="rsDasar"') && !app.includes('id="rsUntuk"'));
cek('web buku sprint tanpa field manual tugas',
  app.includes('spRingkasanOtomatis')
  && !app.includes('id="spMenimbang"') && !app.includes('id="spDasar"')
  && !app.includes('id="spUntuk"') && !app.includes('id="spJenisSprint"'));
cek('ringkasan baca-saja layanan/klien/pemohon/perihal/tempat',
  app.includes("['Pemohon', r.pemohon]")
  && app.includes("['Jenis Litmas', r.jenis_litmas]")
  && app.includes('Isi Surat Perintah otomatis mengikuti registrasi'));
cek('view-only bernomor tetap (v4.01)',
  app.includes('sudah terbit — hanya bisa dilihat')
  && app.includes('⬇ Unduh PDF'));
cek('mobile detail+datar hanya keperluan + tanggal',
  mobile.includes('isi\n                      Surat Perintah otomatis mengikuti registrasi')
  || mobile.includes('Surat Perintah otomatis mengikuti'));
cek('mobile tanpa isian tempat/untuk/menimbang perencanaan',
  !mobile.includes('rencanaTempat') && !mobile.includes('rencanaUntuk')
  && !mobile.includes('Menimbang (satu butir per baris)'));
cek('checkpoint per layanan di lib (Litmas berhenti Srikandi)',
  server.includes('checkpoint per layanan')
  && readFileSync('lib/checkpoint-tahap-v402.js', 'utf8')
    .includes('CHECKPOINT_PER_LAYANAN_V403'));
cek('server isi otomatis satu sumber',
  server.includes('isiOtomatisRencanaV403')
  && server.includes('pemohon: (lit && lit.pemohon)'));

// ---------- sandbox ----------
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v401-'));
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
  return dir;
}
async function jalankan(dir) {
  const port = 35400 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v400-rahasia-sandbox-saja' };
  delete env.FONNTE_TOKEN; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_MODE_SIMULASI;
  const anak = spawn('node', ['server.js'],
    { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluar = '';
  anak.stdout.on('data', x => { keluar += x; });
  anak.stderr.on('data', x => { keluar += x; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 240000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null)
      throw new Error('server uji mati:\n' + keluar.slice(-2000));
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
    headers: { Cookie: cookie,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) {}
  return { ok: r.ok, status: r.status, json, teks };
}

console.log('== Sandbox: keperluan + tanggal saja ==');
const dir = buatSandbox();
const sv = await jalankan(dir);
try {
  const regD = await login(sv.base, 'kasubsi_reg', 'reg123');
  const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
  cek('login register/PK', regD.ok && pk.ok);
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.exec('PRAGMA busy_timeout=10000');
  const kid = Number(db.prepare(`INSERT INTO klien
    (nama,kategori,jenis_kelamin,tgl_lahir,alamat,no_registrasi,
     jenis_program) VALUES (?,?,?,?,?,?,?)`).run('Uji 403', 'Dewasa',
    'L', '1990-05-01', 'Jl Uji 403', 'UJI403-1', 'PB').lastInsertRowid);
  const penId = Number(db.prepare(`INSERT INTO penjamin
    (klien_id,nama,hubungan,alamat,status) VALUES (?,?,?,?,?)`)
    .run(kid, 'Penjamin Uji', 'Istri', 'Jl Penjamin 403', 'Aktif')
    .lastInsertRowid);
  const kedId = Number(db.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,status,penjamin_id)
    VALUES (?,?,?,?,?,?,?)`).run(kid, 'PASCA_AJUDIKASI', 'Litmas PB',
    'LITMAS', '2026-12-29', 'Aktif', penId).lastInsertRowid);
  const litId = Number(db.prepare(`INSERT INTO litmas
    (klien_id,jenis_litmas,deadline,status,tgl_registrasi,pemohon,pk_id,penjamin_id,no_permintaan)
    VALUES (?,?,?,?,?,?,?,?,?)`).run(kid, 'PB', '2027-01-07', 'Diproses',
    '2026-12-29', 'Lapas Kelas I Cipinang', pk.id, penId, 'UJI/403')
    .lastInsertRowid);
  const kid2 = Number(db.prepare(`INSERT INTO klien
    (nama,kategori,jenis_kelamin,tgl_lahir,alamat,no_registrasi,
     jenis_program) VALUES (?,?,?,?,?,?,?)`).run('Uji 403 Anak',
    'Anak', 'L', '2012-05-01', 'Jl Uji 403', 'UJI403-2', 'PENDAMPINGAN')
    .lastInsertRowid);
  const ked2 = Number(db.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,status)
    VALUES (?,?,?,?,?,?)`).run(kid2, 'AJUDIKASI', 'Pendampingan',
    'PENDAMPINGAN', '2026-12-29', 'Aktif').lastInsertRowid);
  const tugasPendId = Number(db.prepare(`INSERT INTO tugas_pk
    (pk_id,klien_id,kedudukan_id,jenis_tugas,deskripsi,status)
    VALUES (?,?,?,?,?,?)`).run(pk.id, kid2, ked2,
    'Pendampingan Anak', 'Pendampingan sidang anak', 'DIPROSES')
    .lastInsertRowid);
  db.close();
  const rt = await api(sv.base, regD.cookie, 'POST', '/api/tugas', {
    pk_id: pk.id, klien_id: kid, kedudukan_id: kedId, litmas_id: litId });
  cek('tugas Litmas terbuat', rt.ok, rt.teks.slice(0, 200));
  const buku = await api(sv.base, pk.cookie, 'GET', '/api/surat-perintah');
  const t = (buku.json.tugas_sprint || [])
    .find(x => Number(x.tugas_id) === Number(rt.json.id));
  cek('ringkasan otomatis pemohon/jenis/penjamin dari registrasi',
    !!t && t.pemohon === 'Lapas Kelas I Cipinang'
    && !!t.jenis_litmas && t.penjamin_nama === 'Penjamin Uji'
    && (t.keperluan_sprint || []).length === 2, JSON.stringify(t));
  // Hanya keperluan + tanggal; kiriman manual sampah diabaikan.
  const terbit = (keperluan, tgl) => api(sv.base, pk.cookie,
    'POST', '/api/surat-perintah', {
      tugas_id: t.tugas_id, keperluan_sprint: keperluan,
      tanggal_surat: '2026-12-29', tanggal_pelaksanaan: tgl,
      perihal: 'MANUAL SALAH', tempat: 'Tempat Manual Salah',
      menimbang: 'manual', dasar: 'manual', untuk: 'manual',
      jenis_sprint: 'PENGAWASAN' });
  const s1 = await terbit('KUNJUNGAN_KLIEN', '2026-12-30');
  cek('kunjungan klien terbit hanya keperluan+tanggal',
    s1.ok && !!s1.json.nomor, s1.teks.slice(0, 200));
  const c1 = s1.json.catatan || {};
  cek('nilai otomatis kunjungan klien benar, manual diabaikan',
    /Kunjungan Klien/.test(c1.perihal || '')
    && !/MANUAL/.test(c1.perihal || '')
    && c1.tempat === 'Lapas Kelas I Cipinang'
    && c1.jenis_sprint === t.jenis_sprint
    && c1.tanggal_pelaksanaan === '2026-12-30',
    JSON.stringify(c1).slice(0, 400));
  const s2 = await terbit('KUNJUNGAN_PENJAMIN', '2026-12-31');
  const c2 = s2.json.catatan || {};
  cek('kunjungan penjamin nomor lain, tempat rumah penjamin otomatis',
    s2.ok && s2.json.nomor !== s1.json.nomor
    && /Kunjungan Penjamin/.test(c2.perihal || '')
    && /Rumah penjamin \(Penjamin Uji\) — Jl Penjamin 403/.test(c2.tempat || '')
    && c2.tanggal_pelaksanaan === '2026-12-31',
    JSON.stringify(c2).slice(0, 400));
  const buku2 = await api(sv.base, pk.cookie, 'GET', '/api/surat-perintah');
  const t2 = (buku2.json.tugas_sprint || [])
    .find(x => Number(x.tugas_id) === Number(rt.json.id));
  const terbitKlien = ((t2 && t2.keperluan_sprint) || [])
    .find(k => k.kode === 'KUNJUNGAN_KLIEN');
  cek('menimbang/dasar/untuk otomatis tersimpan dari registrasi',
    !!terbitKlien && !!terbitKlien.terbit
    && terbitKlien.terbit.menimbang === t.menimbang
    && /UJI\/403/.test(terbitKlien.terbit.dasar || '')
    && terbitKlien.terbit.untuk === t.untuk,
    JSON.stringify(terbitKlien).slice(0, 400));
  const sUbah = await terbit('KUNJUNGAN_KLIEN', '2027-01-05');
  cek('view-only: ubah tanggal sesudah terbit ditolak 409',
    sUbah.status === 409, sUbah.teks.slice(0, 200));
  const sSama = await terbit('KUNJUNGAN_KLIEN', '2026-12-30');
  cek('kirim sama idempoten nomor sama',
    sSama.ok && sSama.json.nomor === s1.json.nomor,
    sSama.teks.slice(0, 200));
  // Non-Litmas: hanya tanggal, isi otomatis.
  const tPend = (buku.json.tugas_sprint || [])
    .find(x => Number(x.tugas_id) === Number(tugasPendId));
  const p1 = await api(sv.base, pk.cookie, 'POST',
    '/api/surat-perintah', { tugas_id: tugasPendId,
      tanggal_surat: '2026-12-29',
      tanggal_pelaksanaan: '2026-12-30',
      perihal: 'MANUAL SALAH', tempat: 'Manual' });
  const cp = p1.json.catatan || {};
  cek('non-Litmas hanya tanggal, perihal/jenis otomatis',
    !!tPend && p1.ok && cp.perihal === tPend.perihal
    && cp.jenis_sprint === tPend.jenis_sprint
    && cp.tempat !== 'Manual', JSON.stringify(cp).slice(0, 300));
  // v4.03 checkpoint per layanan: Litmas berhenti Terkirim
  // Srikandi walau ada wajib lapor + pengakhiran klien;
  // Pembimbingan memuat keduanya.
  const db2 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db2.exec('PRAGMA busy_timeout=10000');
  db2.prepare(`INSERT INTO jadwal (klien_id,jenis,tanggal,status)
    VALUES (?,?,?,?)`).run(kid, 'Wajib Lapor', '2026-12-29', 'Hadir');
  db2.prepare('UPDATE klien SET tgl_pengakhiran=? WHERE id=?')
    .run('2027-06-15', kid);
  const kedPb = Number(db2.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,status)
    VALUES (?,?,?,?,?,?)`).run(kid, 'PASCA_AJUDIKASI',
    'Pembimbingan PB', 'PB', '2026-12-29', 'Aktif').lastInsertRowid);
  const tugasPbId = Number(db2.prepare(`INSERT INTO tugas_pk
    (pk_id,klien_id,kedudukan_id,jenis_tugas,deskripsi,status)
    VALUES (?,?,?,?,?,?)`).run(pk.id, kid, kedPb,
    'Pembimbingan PB', 'Pembimbingan klien PB', 'DIPROSES')
    .lastInsertRowid);
  db2.close();
  const daftarTugas = await api(sv.base, pk.cookie, 'GET',
    '/api/tugas?limit=200');
  const barisTugas = (daftarTugas.json.rows
    || daftarTugas.json.tugas || daftarTugas.json.data || []);
  const tugasLit = barisTugas.find(x =>
    Number(x.id) === Number(rt.json.id));
  const kodeLit = ((tugasLit && tugasLit.checkpoint_tahap) || [])
    .map(c => c.kode);
  cek('checkpoint Litmas berhenti Terkirim Srikandi',
    kodeLit[kodeLit.length - 1] === 'srikandi'
    && !kodeLit.includes('wajib_lapor')
    && !kodeLit.includes('pengakhiran'),
    JSON.stringify(kodeLit));
  const tugasPb = barisTugas.find(x =>
    Number(x.id) === Number(tugasPbId));
  const kodePb = ((tugasPb && tugasPb.checkpoint_tahap) || [])
    .map(c => c.kode);
  cek('checkpoint Pembimbingan wajib lapor + pengakhiran',
    kodePb.includes('wajib_lapor') && kodePb.includes('pengakhiran')
    && !kodePb.includes('srikandi') && !kodePb.includes('anev'),
    JSON.stringify(kodePb));
} finally { await sv.berhenti(); }

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
