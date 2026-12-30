// Uji v4.01 — modal bukti ringkas berlabel pendek grid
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
cek('APP_VERSION v4.50', app.includes("const APP_VERSION = 'v4.74';"));
const css = readFileSync('public/style.css', 'utf8');
console.log('== Modal bukti ringkas ==');
cek('judul modal singkat Unggah Bukti',
  app.includes("openModal('Unggah Bukti',")
  && !app.includes('Unggah Bukti Pelaksanaan — Langkah Tugas'));
cek('label pendek konsisten foto/surat/catatan',
  app.includes("'Foto klien'") && app.includes("'Foto penjamin'")
  && app.includes("'Foto RT/RW'")
  && app.includes('Surat tugas Srikandi')
  && app.includes('<label>Catatan</label>'));
cek('bantuan satu baris + wajib bertanda',
  app.includes('Foto klien wajib; foto penjamin')
  && app.includes('class="req"'));
cek('grid sejajar desktop, HP satu kolom',
  css.includes('.bukti-grid-v401{display:grid;grid-template-columns:1fr 1fr')
  && css.includes('@media (max-width:640px){.bukti-grid-v401{grid-template-columns:1fr'));
cek('koordinat manual terlipat, GPS satu tombol',
  app.includes('Koordinat manual') && app.includes('📍 GPS'));
console.log('== Perencanaan view saja (statis) ==');
cek('web terkunci readonly + hanya Unduh PDF',
  app.includes('sudah terbit — hanya bisa dilihat')
  && app.includes("const kunci = terkunci ? ' readonly' : '';")
  && app.includes('⬇ Unduh PDF'));
cek('mobile helper view saja',
  mobile.includes('terbitRencanaMobile')
  && mobile.includes('sudah terbit — hanya'));
cek('server kunci perencanaan 409',
  server.includes('cekKunciPerencanaanV401')
  && server.includes('statusHttp: 409'));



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

console.log('== Sandbox: kunci perencanaan bernomor ==');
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
     jenis_program) VALUES (?,?,?,?,?,?,?)`).run('Uji 401', 'Dewasa',
    'L', '1990-05-01', 'Jl Uji 401', 'UJI401-1', 'PB').lastInsertRowid);
  const kedId = Number(db.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,status)
    VALUES (?,?,?,?,?,?)`).run(kid, 'PASCA_AJUDIKASI', 'Litmas PB',
    'LITMAS', '2026-12-29', 'Aktif').lastInsertRowid);
  const litId = Number(db.prepare(`INSERT INTO litmas
    (klien_id,jenis_litmas,deadline,status,tgl_registrasi,pemohon,pk_id)
    VALUES (?,?,?,?,?,?,?)`).run(kid, 'PB', '2027-01-07', 'Diproses',
    '2026-12-29', 'Lapas Kelas I Cipinang', pk.id).lastInsertRowid);
  const kid2 = Number(db.prepare(`INSERT INTO klien
    (nama,kategori,jenis_kelamin,tgl_lahir,alamat,no_registrasi,
     jenis_program) VALUES (?,?,?,?,?,?,?)`).run('Uji 401 Anak',
    'Anak', 'L', '2012-05-01', 'Jl Uji 401', 'UJI401-2', 'PENDAMPINGAN')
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
  cek('tugas sprint + dua keperluan', !!t
    && (t.keperluan_sprint || []).length === 2, JSON.stringify(t));
  const terbit = (keperluan, tempat, tgl) => api(sv.base, pk.cookie,
    'POST', '/api/surat-perintah', {
      tugas_id: t.tugas_id, litmas_id: t.litmas_id,
      jenis_sprint: t.jenis_sprint, keperluan_sprint: keperluan,
      perihal: t.perihal + ' — ' + keperluan,
      menimbang: t.menimbang, dasar: t.dasar, untuk: t.untuk,
      tanggal_surat: '2026-12-29', tanggal_pelaksanaan: tgl, tempat });
  const s1 = await terbit('KUNJUNGAN_KLIEN', 'Lapas Kelas I Cipinang',
    '2026-12-30');
  cek('perencanaan pertama terbit bernomor', s1.ok && !!s1.json.nomor,
    s1.teks.slice(0, 200));
  const sSama = await terbit('KUNJUNGAN_KLIEN',
    'Lapas Kelas I Cipinang', '2026-12-30');
  cek('kirim sama persis: nomor sama idempoten',
    sSama.ok && sSama.json.sudah_ada === true
    && sSama.json.nomor === s1.json.nomor, sSama.teks.slice(0, 200));
  const sUbah = await terbit('KUNJUNGAN_KLIEN', 'Rutan Lain',
    '2026-12-30');
  cek('ubah tempat sesudah terbit ditolak 409 view saja',
    sUbah.status === 409 && /hanya bisa dilihat/.test(sUbah.teks),
    sUbah.teks.slice(0, 200));
  const sUbahTgl = await terbit('KUNJUNGAN_KLIEN',
    'Lapas Kelas I Cipinang', '2027-01-05');
  cek('ubah tanggal sesudah terbit ditolak 409',
    sUbahTgl.status === 409, sUbahTgl.teks.slice(0, 200));
  const s2 = await terbit('KUNJUNGAN_PENJAMIN', 'Rumah penjamin',
    '2026-12-31');
  cek('keperluan lain belum bernomor tetap bisa terbit',
    s2.ok && s2.json.nomor !== s1.json.nomor, s2.teks.slice(0, 200));
  const buku2 = await api(sv.base, pk.cookie, 'GET', '/api/surat-perintah');
  const t2 = (buku2.json.tugas_sprint || [])
    .find(x => Number(x.tugas_id) === Number(rt.json.id));
  const kepKlien = (t2.keperluan_sprint || [])
    .find(k => k.kode === 'KUNJUNGAN_KLIEN');
  cek('data terbit tampil untuk view (nomor+isi)',
    !!kepKlien.terbit && kepKlien.terbit.nomor === s1.json.nomor
    && kepKlien.terbit.tempat === 'Lapas Kelas I Cipinang'
    && (t2.sprint_terbit || []).length === 2, JSON.stringify(t2));
  // Non-Litmas: satu nomor per tugas, ubah ditolak.
  const tPend = (buku2.json.tugas_sprint || [])
    .find(x => Number(x.tugas_id) === Number(tugasPendId));
  cek('tugas pendampingan ada di sprint', !!tPend, JSON.stringify(tPend));
  const terbitPend = (tempat) => api(sv.base, pk.cookie,
    'POST', '/api/surat-perintah', {
      tugas_id: tugasPendId, jenis_sprint: tPend.jenis_sprint,
      perihal: tPend.perihal, menimbang: tPend.menimbang,
      dasar: tPend.dasar, untuk: tPend.untuk,
      tanggal_surat: '2026-12-29',
      tanggal_pelaksanaan: '2026-12-30', tempat });
  const p1 = await terbitPend('Pengadilan Negeri');
  const pSama = await terbitPend('Pengadilan Negeri');
  const pUbah = await terbitPend('Kejaksaan');
  cek('non-Litmas: ulang nomor sama, ubah ditolak 409',
    p1.ok && pSama.ok && pSama.json.nomor === p1.json.nomor
    && pSama.json.sudah_ada === true && pUbah.status === 409,
    p1.teks.slice(0, 150) + ' | ' + pUbah.teks.slice(0, 150));
} finally { await sv.berhenti(); }

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
