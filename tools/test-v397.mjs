// Uji v3.97 — satu tombol selesai Wizard Registrasi +
// tenggat hanya Litmas + jenis/deskripsi tugas otomatis
// (Fayhsa 29 Des 2026 06:51-06:55 WIB). Register cukup
// pilih PK; catatan khusus PK sendiri di Tugas Saya.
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
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 400)}`); }
}
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const mobile = readFileSync('../monalisa-mobile/App.js', 'utf8');

console.log('== Sintaks + versi ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v3.97 satu sumber',
  app.includes("const APP_VERSION = 'v3.97';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);

console.log('== Satu tombol selesai ==');
cek('tombol selesai navy badan langkah hilang',
  !app.includes('Assign Layanan + Penunjukan PK &amp; Selesaikan</button>'));
cek('kaki belum assign sekali jalan',
  app.includes('onclick="regWizAssignLayanan(true)">✓ Assign Layanan + Penunjukan PK &amp; Selesaikan Registrasi</button>'));
cek('kaki sudah assign penunjukan+selesai',
  app.includes('onclick="regWizFinish()">✓ Penunjukan PK &amp; Selesaikan Registrasi</button>'));
cek('Assign saja ghost + Kembali tetap',
  app.includes('Assign saja — tambah layanan lain')
  && app.includes('← Kembali</button>'));
cek('Ubah Data Klien satu tombol simpan kaki',
  !app.includes('onclick="regWizSimpanUbahKlien(false)">Simpan Data Klien</button>'));

console.log('== Penunjukan PK: register cukup pilih PK ==');
cek('input Jenis/Deskripsi tugas wizard hilang',
  !app.includes('id="wTugasJenis"') && !app.includes('id="wTugasDeskripsi"'));
cek('tugas otomatis tampil baca-saja + arahan Tugas Saya',
  app.includes('Tugas otomatis di Tugas Saya PK:')
  && app.includes('Catatan khusus bila perlu ditulis PK sendiri di Tugas Saya'));
cek('kirim wizard hanya pk_id (atomik + finish)',
  app.includes('penunjukan: { pk_id: Number(pkId) }')
  && !app.includes('jenis_tugas: jenisTugas'));
cek('tenggat hanya Litmas Anak 3/Dewasa 7 dari diterima',
  app.includes("const hariLitmas = k.kategori === 'Anak' ? 3 : 7;")
  && app.includes('tambahHariKerja(REGW.tglDiterima || todayISO(0), hariLitmas)')
  && app.includes('<label>Tenggat Litmas</label>'));
cek('non-Litmas ringkasan jadwal, tanpa +7/manual',
  app.includes('regWizJadwalLayananHTML')
  && app.includes('Tanpa tenggat tugas; jadwal mengikuti layanan')
  && !app.includes('+7 hari kerja')
  && !app.includes('Tenggat tugas diisi manual'));
for (const teks of ['Masa bimbingan s.d. ekspirasi',
  'Periode pengawasan', 'Jadwal pemeriksaan/sidang pendampingan',
  'Masa putusan latihan kerja', 'Masa program kerja sosial',
  'Masa program After Care']) {
  cek('ringkasan jadwal: ' + teks, app.includes(teks));
}
cek('server jenis/deskripsi otomatis + deadline non-Litmas null',
  server.includes('jenisDeskripsiTugasOtomatisV397')
  && server.includes('deadlineTugasResmiV397')
  && server.includes("j.jenis === 'LITMAS' ? (j.tanggal || null) : null"));
cek('catatan PK kolom + pintu web/mobile pemilik saja',
  server.includes("addCol('tugas_pk', 'catatan_pk'")
  && server.includes("'/api/mobile/v1/tugas/:id/catatan-pk'")
  && app.includes('openCatatanPkModal')
  && mobile.includes('Simpan Catatan Khusus'));
cek('Tugas Saya/Tugas PK kolom Jadwal / Tenggat Litmas',
  (app.match(/Jadwal \/ Tenggat Litmas/g) || []).length >= 2
  && app.includes('Tenggat hanya untuk Litmas'));
cek('mobile jadwal layanan bukan Tanpa deadline',
  mobile.includes('jadwal_layanan.ringkas')
  && !mobile.includes("tanggalTampil(t.deadline, 'Tanpa deadline')")
  && mobile.includes('Tenggat Litmas lewat'));
cek('pengingat deadline membaca Litmas, bukan tugas generik',
  /FROM litmas[\s\S]{0,300}deadline/.test(server));

const SK = require('../lib/status-kalender.js');
const libur = JSON.parse(readFileSync('hari-libur-skb-2026-2027.json', 'utf8'));
const kal = SK.buatKalenderKerja(Array.isArray(libur) ? libur
  : (libur.hari_libur || libur.libur || []));
cek('Litmas dewasa 29 Des 2026 +7 hari kerja = 7 Jan 2027',
  kal.tambahHariKerja('2026-12-29', 7) === '2027-01-07');
cek('Litmas anak +3 hari kerja lebih awal dari dewasa',
  kal.tambahHariKerja('2026-12-29', 3) < '2027-01-07');

// ---------- sandbox ----------
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v397-'));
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
  symlinkSync(path.join(akar, 'node_modules'),
    path.join(dir, 'node_modules'));
  return dir;
}
async function jalankan(dir) {
  const port = 35397 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v397-rahasia-sandbox-saja' };
  delete env.FONNTE_TOKEN; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_MODE_SIMULASI;
  const anak = spawn('node', ['server.js'],
    { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluar = '';
  anak.stdout.on('data', d => { keluar += d; });
  anak.stderr.on('data', d => { keluar += d; });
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

console.log('== Sandbox: penunjukan tiap layanan ==');
const dir = buatSandbox();
const sv = await jalankan(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  const regD = await login(sv.base, 'kasubsi_reg', 'reg123');
  const regA = await login(sv.base, 'kasubsi_reg_anak', 'reg123');
  const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
  cek('login admin/register/PK', admin.ok && regD.ok && regA.ok && pk.ok);
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.exec('PRAGMA busy_timeout=10000');
  let urutKlien = 0;
  const buatKlien = (nama, kategori) => Number(db.prepare(
    `INSERT INTO klien (nama,kategori,jenis_kelamin,tgl_lahir,alamat,
      no_registrasi,jenis_program) VALUES (?,?,?,?,?,?,?)`).run(nama, kategori, 'L',
      kategori === 'Anak' ? '2012-05-01' : '1990-05-01',
      'Jl Uji 397', 'UJI397-' + (++urutKlien), 'PB').lastInsertRowid);
  const ked = (klienId, jenis, program, mulai, akhir, extra = {}) =>
    Number(db.prepare(`INSERT INTO kedudukan_hukum
      (klien_id,tahap,jenis,program,tgl_mulai,tgl_akhir,status,
       lama_latihan_bulan) VALUES (?,?,?,?,?,?,?,?)`)
      .run(klienId, 'PASCA_AJUDIKASI', jenis, program, mulai, akhir,
        'Aktif', extra.lama || null).lastInsertRowid);
  const kasus = [];
  // Litmas dewasa + anak
  for (const [kat, reg, dl] of [['Dewasa', regD, '2027-01-07'],
      ['Anak', regA, '2027-01-04']]) {
    const kid = buatKlien('Litmas ' + kat + ' 397', kat);
    const kedId = ked(kid, 'Litmas PB', 'LITMAS', '2026-12-29', null);
    const litId = Number(db.prepare(`INSERT INTO litmas
      (klien_id,jenis_litmas,deadline,status,tgl_registrasi)
      VALUES (?,?,?,?,?)`).run(kid, 'PB', dl, 'Masuk',
      '2026-12-29').lastInsertRowid);
    kasus.push({ nama: 'Litmas ' + kat, reg, kid, kedId, litId,
      deadline: dl, jadwal: /Tenggat Litmas/ });
  }
  const layanan = [
    ['Pembimbingan PB', 'PEMBIMBINGAN', 'Dewasa', regD,
      '2026-12-29', '2027-12-29', /ekspirasi.*wajib lapor berkala/i],
    ['Pidana Pengawasan', 'PENGAWASAN', 'Dewasa', regD,
      '2026-12-29', '2027-06-29', /Periode pengawasan.*laporan pengawasan/i],
    ['Pendampingan Diversi', 'PENDAMPINGAN', 'Anak', regA,
      '2026-12-29', null, /jadwal pemeriksaan\/sidang/i],
    ['Pembimbingan Latihan Kerja Anak', 'LATIHAN_KERJA', 'Anak', regA,
      '2026-12-29', '2027-04-29', /Masa putusan latihan kerja.*4 bulan sejak registrasi/i],
    ['Pidana Kerja Sosial', 'KERJA_SOSIAL', 'Dewasa', regD,
      '2026-12-29', '2027-03-29', /Masa program kerja sosial.*40 jam/i],
    ['After Care', 'AFTER_CARE', 'Dewasa', regD,
      '2026-12-29', '2027-06-29', /Masa program After Care/i],
  ];
  for (const [jenis, program, kat, reg, mulai, akhir, jadwal] of layanan) {
    const kid = buatKlien(jenis + ' 397', kat);
    const kedId = ked(kid, jenis, program, mulai, akhir,
      { lama: program === 'LATIHAN_KERJA' ? 4 : null });
    if (program === 'PENGAWASAN') db.prepare(`INSERT INTO pengawasan
      (klien_id,kedudukan_id,jenis_pengawasan,tgl_mulai,tgl_selesai,status)
      VALUES (?,?,?,?,?,?)`).run(kid, kedId, 'Berkala', mulai, akhir, 'Aktif');
    if (program === 'PENDAMPINGAN') db.prepare(`INSERT INTO pendampingan
      (klien_id,kedudukan_id,jenis,tgl_pendampingan,status)
      VALUES (?,?,?,?,?)`).run(kid, kedId, 'Diversi', '2027-01-15', 'Berjalan');
    if (program === 'KERJA_SOSIAL') db.prepare(`INSERT INTO kerja_sosial
      (klien_id,kedudukan_id,total_jam,jam_selesai,tgl_mulai,tgl_selesai,status)
      VALUES (?,?,?,?,?,?,?)`).run(kid, kedId, 40, 8, mulai, akhir, 'Berjalan');
    if (program === 'AFTER_CARE') db.prepare(`INSERT INTO after_care
      (klien_id,kedudukan_id,tgl_mulai,tgl_akhir,no_sk_kepala,status)
      VALUES (?,?,?,?,?,?)`).run(kid, kedId, mulai, akhir, 'SK-397', 'Aktif');
    kasus.push({ nama: jenis, reg, kid, kedId, deadline: null, jadwal });
  }
  db.close();
  const hasilTugas = [];
  for (const k of kasus) {
    // Register hanya kirim PK + tautan; deadline buatan sengaja
    // dikirim untuk membuktikan server mengabaikannya.
    const r = await api(sv.base, k.reg.cookie, 'POST', '/api/tugas', {
      pk_id: pk.id, klien_id: k.kid, kedudukan_id: k.kedId,
      litmas_id: k.litId || null, deadline: '2027-08-01' });
    cek(k.nama + ': penunjukan tanpa jenis/deskripsi lolos',
      r.ok && !!r.json.jenis_tugas && !!r.json.deskripsi,
      r.teks.slice(0, 250));
    cek(k.nama + ': deadline ' + (k.deadline || 'null (jadwal layanan)'),
      (r.json.deadline || null) === k.deadline,
      JSON.stringify(r.json).slice(0, 250));
    hasilTugas.push({ ...k, tugasId: r.json.id });
  }
  const daftar = await api(sv.base, pk.cookie, 'GET', '/api/tugas?limit=100');
  const rows = daftar.json.rows || daftar.json.data || [];
  for (const k of hasilTugas) {
    const row = rows.find(x => Number(x.id) === Number(k.tugasId));
    cek(k.nama + ': Tugas Saya jadwal + deadline resmi',
      !!row && (row.deadline || null) === k.deadline
      && k.jadwal.test((row.jadwal_layanan || {}).ringkas || ''),
      JSON.stringify(row && { d: row.deadline, j: row.jadwal_layanan }));
  }
  // Data lama deadline generik tidak tampil resmi.
  const db2 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const pb = hasilTugas.find(k => k.nama === 'Pembimbingan PB');
  db2.prepare('UPDATE tugas_pk SET deadline=? WHERE id=?')
    .run('2027-08-01', pb.tugasId);
  db2.close();
  const daftar2 = await api(sv.base, pk.cookie, 'GET', '/api/tugas?limit=100');
  const rowPb = (daftar2.json.rows || [])
    .find(x => Number(x.id) === Number(pb.tugasId));
  cek('deadline lama Pembimbingan tidak tampil sebagai tenggat resmi',
    !!rowPb && rowPb.deadline === null
    && /ekspirasi/.test(rowPb.jadwal_layanan.ringkas));
  // Catatan khusus PK pemilik; PK lain/register tidak bisa.
  let r = await api(sv.base, pk.cookie, 'PUT', '/api/tugas/' + pb.tugasId,
    { catatan_pk: 'Kunjungi penjamin pekan ini.' });
  cek('PK pemilik menulis catatan khusus Tugas Saya',
    r.ok && r.json.catatan_pk === 'Kunjungi penjamin pekan ini.',
    r.teks.slice(0, 200));
  r = await api(sv.base, regD.cookie, 'PUT', '/api/tugas/' + pb.tugasId,
    { catatan_pk: 'Dari register' });
  cek('register tidak menulis catatan khusus PK', !r.ok,
    r.teks.slice(0, 200));
  const detail = await api(sv.base, pk.cookie, 'GET',
    '/api/tugas/' + pb.tugasId);
  cek('detail tugas: deskripsi otomatis utuh + catatan PK + jadwal',
    detail.ok && /Pembimbingan PB/.test(detail.json.deskripsi || '')
    && detail.json.catatan_pk === 'Kunjungi penjamin pekan ini.'
    && detail.json.deadline === null
    && /ekspirasi/.test(detail.json.jadwal_layanan.ringkas),
    detail.teks.slice(0, 300));
  // Mona tidak memakai tenggat buatan.
  r = await api(sv.base, pk.cookie, 'POST', '/api/chatbot-mona',
    { pesan: 'tugas saya apa saja' });
  cek('Mona menjawab tugas dengan jadwal layanan',
    r.ok && /Pembimbingan|ekspirasi|Tenggat Litmas/i.test(r.teks)
    && !r.teks.includes('2027-08-01'), r.teks.slice(0, 300));
} finally { await sv.berhenti(); }

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
