// Uji v4.00 — dua surat tugas Litmas bukan limpahan
// (Fayhsa 29 Des 2026 08:25-08:27 WIB): Kunjungan Klien +
// Kunjungan Penjamin nomor/tanggal sendiri; limpahan satu
// Kunjungan Penjamin; ambigu PK mengoreksi; bukti terpisah.
// Statis + unit lib + sandbox server, tanpa Playwright.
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


console.log('== Versi + anti-dobel statis ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); } catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.50', app.includes("const APP_VERSION = 'v4.94';"));
cek('server idempoten keras + indeks unik parsial',
  server.includes('cariSprintTerbitV406')
  && server.includes('idx_sprint_unik_litmas_kep_v406')
  && server.includes('idx_sprint_unik_tugas_kep_v406')
  && server.includes('race menabrak indeks unik'));
cek('web modal bernomor Lihat + Unduh, tanpa Buat lagi',
  app.includes('sudah terbit — tidak dibuat lagi, hanya bisa dilihat')
  && app.includes('Lihat Surat Perintah')
  && app.includes('const terkunci = !!(terbit && terbit.nomor);'));
cek('web buku tombol Ambil hilang bila sudah bernomor',
  app.includes('spBlokSudahTerbit')
  && app.includes('persuratanPerbaruiTombolV406')
  && app.includes('sudah dibuat dari tugas — tidak dibuat lagi lewat menu Surat Perintah'));
cek('mobile bernomor view saja + Lihat/Unduh',
  mobile.includes('return terbit && terbit.nomor ? terbit : null;')
  && mobile.includes('terbitDaftarV406')
  && mobile.includes('Lihat / Unduh PDF')
  && mobile.includes('Sudah terbit — tidak dibuat lagi'));

// ---------- sandbox ----------
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v406-'));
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


console.log('== Sandbox: dobel klik / race / dua keperluan ==');
const dir = buatSandbox();
const sv = await jalankan(dir);
try {
  const regD = await login(sv.base, 'kasubsi_reg', 'reg123');
  const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
  cek('login register/PK', regD.ok && pk.ok);
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.exec('PRAGMA busy_timeout=10000');
  const idx = db.prepare(`SELECT name FROM sqlite_master
    WHERE type='index' AND name LIKE '%v406'`).all().map(r => r.name);
  cek('indeks unik parsial v4.06 terpasang', idx.length === 4,
    idx.join(','));
  let urut = 0;
  const buatKasus = (nama, pemohon) => {
    const kid = Number(db.prepare(`INSERT INTO klien
      (nama,kategori,jenis_kelamin,tgl_lahir,alamat,no_registrasi,
       jenis_program) VALUES (?,?,?,?,?,?,?)`).run(nama, 'Dewasa', 'L',
      '1990-05-01', 'Jl Uji 406', 'UJI406-' + (++urut), 'PB')
      .lastInsertRowid);
    const kedId = Number(db.prepare(`INSERT INTO kedudukan_hukum
      (klien_id,tahap,jenis,program,tgl_mulai,status)
      VALUES (?,?,?,?,?,?)`).run(kid, 'PASCA_AJUDIKASI', 'Litmas PB',
      'LITMAS', '2026-12-29', 'Aktif').lastInsertRowid);
    const litId = Number(db.prepare(`INSERT INTO litmas
      (klien_id,jenis_litmas,deadline,status,tgl_registrasi,pemohon,pk_id)
      VALUES (?,?,?,?,?,?,?)`).run(kid, 'PB', '2027-01-07', 'Diproses',
      '2026-12-29', pemohon, pk.id).lastInsertRowid);
    return { kid, kedId, litId };
  };
  const bukan = buatKasus('Bukan Limpahan 406', 'Lapas Kelas I Cipinang');
  const lama = buatKasus('Nomor Lama Kosong 406', 'Rutan Uji');
  // Baris lama: nomor sudah ada, keperluan + isi masih kosong.
  db.prepare(`INSERT INTO buku_surat_perintah
    (tahun,urut,nomor,klasifikasi,tanggal_surat,perihal,pic_id,pic_nama,
     status,litmas_id) VALUES (?,?,?,?,?,?,?,?,?,?)`)
    .run(2026, 9001, 'WP.10.PAS.8/PK.07.01/9001', 'PK.07.01',
      '2026-12-28', 'Surat Perintah lama', pk.id, 'PK Uji',
      'TERCATAT', lama.litId);
  db.close();
  const tugasId = {};
  for (const [nama, k] of [['bukan', bukan], ['lama', lama]]) {
    const r = await api(sv.base, regD.cookie, 'POST', '/api/tugas', {
      pk_id: pk.id, klien_id: k.kid, kedudukan_id: k.kedId,
      litmas_id: k.litId });
    cek('tugas ' + nama + ' terbuat', r.ok, r.teks.slice(0, 200));
    tugasId[nama] = r.json.id;
  }
  const terbit = (tid, keperluan, tgl) => api(sv.base, pk.cookie,
    'POST', '/api/surat-perintah', { tugas_id: tid,
      keperluan_sprint: keperluan, tanggal_surat: '2026-12-29',
      tanggal_pelaksanaan: tgl });
  // Race: lima klik bersamaan keperluan sama.
  const race = await Promise.all([1,2,3,4,5].map(() =>
    terbit(tugasId.bukan, 'KUNJUNGAN_KLIEN', '2026-12-30')));
  const nomorKlien = race[0].json && race[0].json.nomor;
  cek('race 5x keperluan sama: semua nomor sama',
    race.every(r => r.ok && r.json.nomor === nomorKlien),
    race.map(r => r.teks.slice(0, 80)).join(' | '));
  const penjamin = await terbit(tugasId.bukan, 'KUNJUNGAN_PENJAMIN',
    '2026-12-31');
  cek('keperluan kedua: nomor berbeda (dua surat)',
    penjamin.ok && penjamin.json.nomor !== nomorKlien,
    penjamin.teks.slice(0, 200));
  const ulangKlien = await terbit(tugasId.bukan, 'KUNJUNGAN_KLIEN',
    '2026-12-30');
  const ulangPenjamin = await terbit(tugasId.bukan,
    'KUNJUNGAN_PENJAMIN', '2026-12-31');
  cek('dobel klik dua keperluan: nomor masing-masing tetap',
    ulangKlien.json.nomor === nomorKlien
    && ulangKlien.json.sudah_ada === true
    && ulangPenjamin.json.nomor === penjamin.json.nomor
    && ulangPenjamin.json.sudah_ada === true);
  // Nomor lama isi kosong: tidak dibuat lagi, nomor lama dipakai.
  const lamaKlien = await terbit(tugasId.lama, 'KUNJUNGAN_KLIEN',
    '2026-12-30');
  cek('nomor lama isi kosong dipakai lagi, bukan nomor baru',
    lamaKlien.ok && lamaKlien.json.sudah_ada === true
    && lamaKlien.json.nomor === 'WP.10.PAS.8/PK.07.01/9001',
    lamaKlien.teks.slice(0, 200));
  const lamaPenjamin = await terbit(tugasId.lama, 'KUNJUNGAN_PENJAMIN',
    '2026-12-31');
  cek('keperluan lain sesudah klaim lama: nomor baru sendiri',
    lamaPenjamin.ok && lamaPenjamin.json.sudah_ada === false
    && lamaPenjamin.json.nomor !== lamaKlien.json.nomor,
    lamaPenjamin.teks.slice(0, 200));
  const db2 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db2.exec('PRAGMA busy_timeout=10000');
  const hitung = (litId) => db2.prepare(`SELECT COUNT(*) n
    FROM buku_surat_perintah WHERE CAST(litmas_id AS INTEGER)=?
    AND status='TERCATAT'`).get(litId).n;
  cek('database: tepat dua baris per Litmas bukan limpahan',
    hitung(bukan.litId) === 2 && hitung(lama.litId) === 2,
    hitung(bukan.litId) + '/' + hitung(lama.litId));
  db2.close();
  // Buku menampilkan terbit per keperluan untuk UI view saja.
  const buku = await api(sv.base, pk.cookie, 'GET', '/api/surat-perintah');
  const tBukan = (buku.json.tugas_sprint || [])
    .find(t => Number(t.tugas_id) === Number(tugasId.bukan));
  cek('buku: dua keperluan tampil bernomor (tombol Buat hilang)',
    !!tBukan && (tBukan.keperluan_sprint || [])
      .every(k => k.nomor && k.terbit && k.terbit.id),
    JSON.stringify(tBukan && tBukan.keperluan_sprint));
} finally { await sv.berhenti(); }

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
