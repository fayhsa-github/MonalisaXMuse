// Uji v4.14 — dua surat tugas + dua upload Srikandi
// (Fayhsa 29 Des 2026 10:11 WIB screenshot): Litmas bukan
// limpahan satu keperluan terbit tidak menyembunyikan
// keperluan kedua; upload surat Srikandi per keperluan.
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const mobile = readFileSync('../monalisa-mobile/App.js', 'utf8');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); } catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.50', app.includes("const APP_VERSION = 'v5.05';"));
const fan = app.slice(app.indexOf('function aksiTugasHTML(t)'),
  app.indexOf('function renderTugasSayaTable()'));
cek('kipas dua keperluan Buat/Lihat per label',
  fan.includes("'Buat Surat Perintah ' + k.label")
  && fan.includes("'Lihat Surat Perintah ' + k.label")
  && fan.includes('daftarKepV414.map'));
cek('modal perencanaan status dua keperluan + bawaan belum',
  app.includes('belum dibuat')
  && app.includes('find(k => !(k.terbit && k.terbit.nomor))'));
cek('modal bukti dua field surat per keperluan',
  app.includes('mLangkahSuratKlien') && app.includes('mLangkahSuratPenjamin')
  && app.includes("fd.append('surat_srikandi_klien'")
  && app.includes("fd.append('surat_srikandi_penjamin'"));
cek('server jenis surat per keperluan + checklist dua baris',
  server.includes('Surat Tugas Srikandi Kunjungan Klien')
  && server.includes('Surat Tugas Srikandi Kunjungan Penjamin')
  && server.includes('barisSuratV414'));
const blokChecklist414 = server.slice(
  server.indexOf('checklist: ['),
  server.indexOf('// Gerbang kelengkapan alur baru'));
cek('checklist Nomor surat keluar sebelum laporan final',
  blokChecklist414.indexOf("kode: 'NOMOR_SURAT_KELUAR'") >= 0
  && blokChecklist414.indexOf("kode: 'NOMOR_SURAT_KELUAR'")
    < blokChecklist414.indexOf("kode: 'KIRIM_SRIKANDI'")
  && blokChecklist414.includes("label: 'Nomor surat keluar'")
  && blokChecklist414.includes('Menunggu operator umum')
  && !app.includes('Nomor registrasi Litmas')
  && !mobile.includes('Nomor registrasi Litmas'));
cek('nomor surat keluar operator umum, bukan manual PK',
  server.includes('suratKeluarLitmasV414')
  && server.includes('pastikanAntreanNomorSuratKeluarV414')
  && server.includes('Nomor surat keluar menunggu operator umum dulu')
  && !app.includes("items.push({ label: 'Menunggu Nomor Surat Keluar'") // v5.05 tombol menunggu hilang dari kipas
  && !app.includes('openNomorRegLitmasModal')
  && !app.includes('persuratanMintaNomor')
  && mobile.includes('Nomor surat keluar menunggu operator umum')
  && !mobile.includes('boleh_update_nomor'));
cek('mobile chip belum dibuat + awal belum bernomor',
  mobile.includes('belum dibuat')
  && mobile.includes('find(k => !(k.terbit && k.terbit.nomor))'));
// ---------- sandbox ----------
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v400-'));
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


console.log('== Sandbox kasus screenshot ==');
const dir = buatSandbox();
const sv = await jalankan(dir);
try {
  const regD = await login(sv.base, 'kasubsi_reg', 'reg123');
  const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
  cek('login register/PK', regD.ok && pk.ok);
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.exec('PRAGMA busy_timeout=10000');
  let urut = 0;
  const buatKasus = (nama, extra) => {
    const kid = Number(db.prepare(`INSERT INTO klien
      (nama,kategori,jenis_kelamin,tgl_lahir,alamat,no_registrasi,
       jenis_program) VALUES (?,?,?,?,?,?,?)`).run(nama, 'Dewasa', 'L',
      '1990-05-01', 'Jl Uji 414', 'UJI414-' + (++urut), 'PB')
      .lastInsertRowid);
    const kedId = Number(db.prepare(`INSERT INTO kedudukan_hukum
      (klien_id,tahap,jenis,program,tgl_mulai,status)
      VALUES (?,?,?,?,?,?)`).run(kid, 'PASCA_AJUDIKASI', 'Litmas PB',
      'LITMAS', '2026-12-29', 'Aktif').lastInsertRowid);
    const litId = Number(db.prepare(`INSERT INTO litmas
      (klien_id,jenis_litmas,deadline,status,tgl_registrasi,pemohon,
       no_surat_pelimpahan,pk_id) VALUES (?,?,?,?,?,?,?,?)`).run(kid,
      'PB', '2027-01-07', 'Diproses', '2026-12-29',
      extra.pemohon || null, extra.noPelimpahan || null, pk.id)
      .lastInsertRowid);
    return { kid, kedId, litId };
  };
  const bukan = buatKasus('Bukan Limpahan 414',
    { pemohon: 'Lapas Kelas I Cipinang' });
  const limpah = buatKasus('Limpahan 414',
    { pemohon: 'Bapas Kelas I Jakarta Selatan',
      noPelimpahan: 'WP.10.PAS.8/PK.07.01/778' });
  db.close();
  const tugasId = {};
  for (const [nama, k] of [['bukan', bukan], ['limpah', limpah]]) {
    const r = await api(sv.base, regD.cookie, 'POST', '/api/tugas', {
      pk_id: pk.id, klien_id: k.kid, kedudukan_id: k.kedId,
      litmas_id: k.litId });
    cek('tugas ' + nama + ' terbuat', r.ok, r.teks.slice(0, 200));
    tugasId[nama] = r.json.id;
  }
  const dbU = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  dbU.exec('PRAGMA busy_timeout=10000');
  dbU.prepare("UPDATE tugas_pk SET status='DIPROSES', rencana_tanggal_pelaksanaan='2026-12-29'")
    .run();
  dbU.close();
  const terbit = (tugas, litmas, keperluan, tgl) => api(sv.base,
    pk.cookie, 'POST', '/api/surat-perintah', {
      tugas_id: tugas, litmas_id: litmas, keperluan_sprint: keperluan,
      tanggal_surat: '2026-12-29', tanggal_pelaksanaan: tgl });
  // Screenshot: baru satu surat tugas terbit.
  const s1 = await terbit(tugasId.bukan, bukan.litId,
    'KUNJUNGAN_KLIEN', '2026-12-29');
  cek('surat pertama Kunjungan Klien terbit', s1.ok, s1.teks.slice(0, 200));
  let daftar = await api(sv.base, pk.cookie, 'GET', '/api/tugas?limit=100');
  let row = (daftar.json.rows || [])
    .find(x => Number(x.id) === Number(tugasId.bukan));
  let kep = (row.sprint_rencana || {}).keperluan_sprint || [];
  cek('keperluan kedua tetap tampil belum dibuat',
    kep.length === 2 && kep[0].terbit && kep[0].terbit.nomor === s1.json.nomor
    && !kep[1].terbit, JSON.stringify(kep));
  const s2 = await terbit(tugasId.bukan, bukan.litId,
    'KUNJUNGAN_PENJAMIN', '2026-12-30');
  cek('surat kedua Kunjungan Penjamin terbit nomor beda',
    s2.ok && s2.json.nomor !== s1.json.nomor, s2.teks.slice(0, 200));
  const s2ulang = await terbit(tugasId.bukan, bukan.litId,
    'KUNJUNGAN_PENJAMIN', '2026-12-30');
  cek('ulang keperluan kedua nomor sama',
    s2ulang.ok && s2ulang.json.nomor === s2.json.nomor);

  const pdf = (isi) => new Blob(
    ['%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\n' + isi + '\n%%EOF'],
    { type: 'application/pdf' });
  const unggah = async (litId, fields) => {
    const fd = new FormData();
    for (const [k, v] of Object.entries(fields)) fd.append(k, v.blob, v.nama);
    const r = await fetch(sv.base + '/api/litmas/' + litId + '/bukti-pelaksanaan',
      { method: 'POST', headers: { Cookie: pk.cookie }, body: fd });
    return { ok: r.ok, status: r.status,
      json: await r.json().catch(() => ({})) };
  };
  const u1 = await unggah(bukan.litId, {
    surat_srikandi_klien: { blob: pdf('klien'), nama: 'srikandi-klien.pdf' } });
  cek('upload surat Srikandi klien saja diterima', u1.ok,
    JSON.stringify(u1.json).slice(0, 200));
  let pel = u1.json.pelaksanaan || {};
  let barisSurat = (pel.checklist || [])
    .filter(c => c.kode.startsWith('SURAT_SRIKANDI'));
  cek('checklist dua baris: klien selesai, penjamin belum',
    barisSurat.length === 2 && barisSurat[0].selesai === 1
    && barisSurat[1].selesai === 0
    && /Kunjungan Klien/.test(barisSurat[0].label)
    && /Kunjungan Penjamin/.test(barisSurat[1].label),
    JSON.stringify(barisSurat));
  cek('surat belum lengkap sebelum penjamin',
    pel.surat_srikandi_lengkap === 0);
  const u2 = await unggah(bukan.litId, {
    surat_srikandi_penjamin: { blob: pdf('penjamin'), nama: 'srikandi-penjamin.pdf' } });
  pel = u2.json.pelaksanaan || {};
  barisSurat = (pel.checklist || [])
    .filter(c => c.kode.startsWith('SURAT_SRIKANDI'));
  cek('upload penjamin: dua baris selesai + lengkap',
    u2.ok && barisSurat.length === 2
    && barisSurat.every(c => c.selesai === 1)
    && pel.surat_srikandi_lengkap === 1
    && pel.surat_srikandi_per_keperluan.KUNJUNGAN_KLIEN
    && pel.surat_srikandi_per_keperluan.KUNJUNGAN_PENJAMIN,
    JSON.stringify(barisSurat));
  const u2ulang = await unggah(bukan.litId, {
    surat_srikandi_penjamin: { blob: pdf('penjamin'), nama: 'srikandi-penjamin.pdf' } });
  const dbC = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const jumlahPenjamin = dbC.prepare(`SELECT COUNT(*) AS n FROM dokumen
    WHERE litmas_id=? AND jenis='Surat Tugas Srikandi Kunjungan Penjamin'`)
    .get(bukan.litId).n;
  dbC.close();
  cek('upload sama persis idempoten tidak dobel dokumen',
    u2ulang.ok && jumlahPenjamin === 1, 'jumlah=' + jumlahPenjamin);

  const uLimpahKlien = await unggah(limpah.litId, {
    surat_srikandi_klien: { blob: pdf('salah'), nama: 'salah.pdf' } });
  cek('limpahan upload klien ditolak', uLimpahKlien.status === 400,
    JSON.stringify(uLimpahKlien.json).slice(0, 200));
  const uLimpah = await unggah(limpah.litId, {
    surat_srikandi_penjamin: { blob: pdf('limpah'), nama: 'srikandi-limpah.pdf' } });
  pel = uLimpah.json.pelaksanaan || {};
  barisSurat = (pel.checklist || [])
    .filter(c => c.kode.startsWith('SURAT_SRIKANDI'));
  cek('limpahan satu baris penjamin selesai + lengkap',
    uLimpah.ok && barisSurat.length === 1
    && /Kunjungan Penjamin/.test(barisSurat[0].label)
    && barisSurat[0].selesai === 1
    && pel.surat_srikandi_lengkap === 1, JSON.stringify(barisSurat));
  // Urutan v4.14: sidang diputuskan -> nomor dulu -> final.
  const dbS = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  dbS.exec('PRAGMA busy_timeout=10000');
  const sidangId = Number(dbS.prepare(`INSERT INTO sidang_tpp
    (no_sidang,tanggal) VALUES (?,?)`).run('SIDANG-414', '2026-12-29')
    .lastInsertRowid);
  dbS.prepare(`INSERT INTO sidang_klien
    (sidang_id,litmas_id,klien_id,keputusan) VALUES (?,?,?,?)`)
    .run(sidangId, bukan.litId, bukan.kid, 'Disetujui');
  dbS.close();
  const kirimTanpaNomor = await api(sv.base, pk.cookie, 'PUT',
    '/api/sidang/' + sidangId + '/finalisasi',
    { status: 'DIKIRIM_SRIKANDI' });
  cek('kirim final menunggu operator umum ditolak 409',
    kirimTanpaNomor.status === 409
    && /Nomor surat keluar menunggu operator umum/.test(kirimTanpaNomor.teks),
    kirimTanpaNomor.teks.slice(0, 200));
  const isiManual = await api(sv.base, pk.cookie, 'PUT',
    '/api/tugas/' + tugasId.bukan + '/nomor-reg-litmas',
    { urutan: '414' });
  cek('PK tidak bisa isi Nomor surat keluar manual',
    isiManual.status === 409
    && /operator umum/.test(isiManual.teks),
    isiManual.teks.slice(0, 200));
  daftar = await api(sv.base, pk.cookie, 'GET', '/api/tugas?limit=100');
  row = (daftar.json.rows || [])
    .find(x => Number(x.id) === Number(tugasId.bukan));
  let checklist414 = (row.pelaksanaan || {}).checklist || [];
  let kodeChecklist = checklist414.map(c => c.kode);
  const barisNomorAwal = checklist414
    .find(c => c.kode === 'NOMOR_SURAT_KELUAR');
  cek('Detail checklist Nomor surat keluar menunggu operator umum',
    kodeChecklist.indexOf('NOMOR_SURAT_KELUAR') >= 0
    && kodeChecklist.indexOf('NOMOR_SURAT_KELUAR')
      < kodeChecklist.indexOf('KIRIM_SRIKANDI')
    && barisNomorAwal.label === 'Nomor surat keluar'
    && barisNomorAwal.selesai === 0
    && /Menunggu operator umum/.test(barisNomorAwal.meta),
    JSON.stringify(barisNomorAwal));
  // Operator umum (Admin TU di sandbox) mencatat dari
  // antrean otomatis Buku Surat Keluar existing.
  const admin = await login(sv.base, 'admin', 'admin123');
  const bukuAwal = await api(sv.base, admin.cookie, 'GET',
    '/api/surat-keluar');
  const antrean414 = (bukuAwal.json.antrean || [])
    .find(x => Number(x.litmas_id) === Number(bukan.litId));
  cek('antrean operator umum otomatis sesudah keputusan',
    admin.ok && !!antrean414, JSON.stringify(bukuAwal.json).slice(0, 300));
  const catatNomor = await api(sv.base, admin.cookie, 'POST',
    '/api/permintaan-nomor/' + antrean414.id + '/keluarkan',
    { tanggal_surat: '2026-12-29' });
  cek('operator umum mencatat Nomor surat keluar',
    catatNomor.ok && !!catatNomor.json.nomor,
    catatNomor.teks.slice(0, 200));
  daftar = await api(sv.base, pk.cookie, 'GET', '/api/tugas?limit=100');
  row = (daftar.json.rows || [])
    .find(x => Number(x.id) === Number(tugasId.bukan));
  checklist414 = (row.pelaksanaan || {}).checklist || [];
  const barisNomor = checklist414
    .find(c => c.kode === 'NOMOR_SURAT_KELUAR');
  cek('checklist nomor + tanggal tercatat otomatis dari buku',
    barisNomor.selesai === 1
    && barisNomor.meta === catatNomor.json.nomor
    && /^\d{4}-\d{2}-\d{2}$/.test(barisNomor.tanggal || ''),
    JSON.stringify(barisNomor));
  const kirimSesudahNomor = await api(sv.base, pk.cookie, 'PUT',
    '/api/sidang/' + sidangId + '/finalisasi',
    { status: 'DIKIRIM_SRIKANDI' });
  cek('kirim final sesudah Nomor surat keluar lolos',
    kirimSesudahNomor.ok, kirimSesudahNomor.teks.slice(0, 200));
} finally { await sv.berhenti(); }
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
