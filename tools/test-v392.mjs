// Uji v3.90 — pintu Ubah Data semua klien (Fayhsa 28 Des
// 2026): klien lama tanpa baris registrasi ketemu dicari di
// menu Registrasi dan diubah lewat wizard mode ubah tanpa
// membuat antrean/episode/tugas baru; hak akses Bagian
// Registrasi + scope seksi Kasubsi + gerbang lampiran
// v3.86 utuh. Gabungan: scope kategori semua jalur tulis +
// baca registrasi/tugas, riwayat pekerjaan terakhir +
// nomor HP penjamin (Fayhsa 28 Des 2026 20:51-20:53 WIB).
// Sandbox DB sementara, data karangan, tanpa
// Playwright. Jalankan: node tools/test-v392.mjs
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

console.log('== Sintaks + versi + pintu UI ==');
for (const p of ['server.js', 'public/app.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' });
    cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.92 satu sumber',
  app.includes("const APP_VERSION = 'v3.92';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('panel Ubah Data Klien + cari server + buka per klien',
  app.includes('Ubah Data Klien')
  && app.includes('/api/registrasi/cari-klien-ubah')
  && app.includes('regUbahDataKlien')
  && app.includes('Klien lama'));
cek('wizard mode ubah tanpa registrasi: tanpa penyerahan berkas',
  app.includes("REGW.modeUbah ? (REGW.regId ? 'Ubah Data Registrasi' : 'Ubah Data Klien')")
  && app.includes('const tanpaRegistrasi = REGW.modeUbah && !REGW.regId;')
  && app.includes("api('/api/registrasi/klien-ubah/' + kidSaya)")
  && app.includes('Gagal memuat data klien'));
cek('endpoint server digerbang Bagian Registrasi',
  server.includes("app.get('/api/registrasi/cari-klien-ubah', requireAuth,")
  && server.includes("requireRegistrasi('registrasi', 'ubah')"));
cek('dokumen paket + glosarium + AGENTS menyebut pintu v3.90',
  readFileSync('docs/paket/v3.90-ubah-data-semua-klien.md', 'utf8')
    .includes('tanpa membuat baris registrasi')
  && readFileSync('GLOSSARY.md', 'utf8').includes('Ubah Data Klien')
  && readFileSync('AGENTS.md', 'utf8').includes('v3.90')
  && readFileSync('AGENTS-arsip-riwayat.md', 'utf8')
    .includes('## Definisi v3.90'));

// ---------- sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v390-'));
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
let portBerikut = 35390 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v390-rahasia-sandbox-saja',
    TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_MODE_SIMULASI;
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
    headers: { Cookie: cookie,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}

console.log('== Sandbox perilaku pintu Ubah Data ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const regDewasa = await login(sv.base, 'kasubsi_reg', 'reg123');
  const regAnak = await login(sv.base, 'kasubsi_reg_anak', 'reg123');
  const admin = await login(sv.base, 'admin', 'admin123');
  const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
  const kepala = await login(sv.base, 'kepala', 'kepala123');
  const kasi = await login(sv.base, 'kasi_bkd', 'kasi123');
  const bimkemas = await login(sv.base, 'kasubsi_bimkemas_dewasa', 'bimkemas123');
  const operatorTambahan = await login(sv.base, 'pk_contoh', 'pk123');
  cek('login semua peran sandbox',
    [regDewasa, regAnak, admin, pk, kepala, kasi, bimkemas,
      operatorTambahan].every(h => h.ok && h.id));
  const hariIni = new Date().toLocaleDateString('en-CA',
    { timeZone: 'Asia/Jakarta' });
  const dbPath = path.join(dir, 'data', 'monalisa.db');
  const baca = (fn) => { const d = new DatabaseSync(dbPath,
    { readOnly: true }); d.exec('PRAGMA busy_timeout=10000');
    try { return fn(d); } finally { d.close(); } };
  const hitung = (sql, ...a) => baca(d => d.prepare(sql).get(...a).c);

  const dbUji = new DatabaseSync(dbPath);
  dbUji.exec('PRAGMA busy_timeout=10000');
  let urut = 0;
  const buatKlienLama = (nama, kategori, ekstra = {}) => {
    urut++;
    return Number(dbUji.prepare(`INSERT INTO klien
      (no_registrasi,no_register_lama,nama,tempat_lahir,tgl_lahir,
       jenis_kelamin,kategori,agama,jenis_program,pasal,status,
       alamat,arsip_pada)
      VALUES (?,?,?,?,?,'L',?,'Islam','-','363','Aktif',
       'Jl. Samaran No. 9',?)`)
      .run(`0390${urut}/${kategori === 'Anak' ? 'AN' : 'DW'}/XII/2026`,
        `LAMA-390-${urut}`, nama, 'Kota Samaran',
        kategori === 'Anak' ? '2011-01-01' : '1990-01-01',
        kategori, ekstra.arsip_pada || null).lastInsertRowid);
  };
  // Klien lama impor: TANPA baris registrasi sama sekali.
  const kidLama = buatKlienLama('Lama Samaran 390', 'Dewasa');
  const kidAnak = buatKlienLama('Anak Lama Samaran 390', 'Anak');
  const kidArsip = buatKlienLama('Arsip Samaran 390', 'Dewasa',
    { arsip_pada: hariIni + ' 00:00:00' });
  const pjLama = Number(dbUji.prepare(`INSERT INTO penjamin
    (klien_id,nama,hubungan,no_telp,alamat,status)
    VALUES (?,'Penjamin Samaran 390','Orang tua','6281200000390',
      'Jl. Samaran No. 10','Aktif')`).run(kidLama).lastInsertRowid);
  const kedLama = Number(dbUji.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,tgl_akhir,status)
    VALUES (?,'PASCA_AJUDIKASI','Litmas','PB',?,'2027-12-22','Aktif')`)
    .run(kidLama, hariIni).lastInsertRowid);
  dbUji.close();
  cek('klien lama memang tanpa baris registrasi',
    hitung('SELECT COUNT(*) c FROM registrasi WHERE klien_id=?',
      kidLama) === 0);

  const cari = (h, q) => api(sv.base, h.cookie, 'GET',
    '/api/registrasi/cari-klien-ubah?q=' + encodeURIComponent(q)
    + '&page=1&limit=10');
  const byNama = await cari(regDewasa, 'Lama Samaran 390');
  const barisLama = byNama.json && (byNama.json.rows || [])
    .find(r => Number(r.id) === kidLama);
  cek('klien lama ketemu cari nama + label klien lama + status turunan',
    byNama.ok && !!barisLama && barisLama.ada_registrasi === 0
    && !!barisLama.keaktifan_label
    && barisLama.kategori === 'Dewasa',
    `${byNama.status} ${byNama.teks.slice(0, 260)}`);
  const byNoregLama = await cari(regDewasa, 'LAMA-390-1');
  cek('klien lama ketemu cari nomor register lama',
    byNoregLama.ok && (byNoregLama.json.rows || [])
      .some(r => Number(r.id) === kidLama),
    `${byNoregLama.status} ${byNoregLama.teks.slice(0, 220)}`);
  const byArsip = await cari(regDewasa, 'Arsip Samaran 390');
  cek('klien arsip salah input tidak tampil',
    byArsip.ok && !(byArsip.json.rows || [])
      .some(r => Number(r.id) === kidArsip),
    byArsip.teks.slice(0, 220));
  // Scope seksi: Kasubsi Registrasi Dewasa tidak menemukan
  // klien Anak, Kasubsi Registrasi Anak menemukannya.
  const anakOlehDewasa = await cari(regDewasa, 'Anak Lama Samaran 390');
  const anakOlehAnak = await cari(regAnak, 'Anak Lama Samaran 390');
  cek('scope seksi Kasubsi: Dewasa tidak lihat Anak, Anak lihat',
    anakOlehDewasa.ok && !(anakOlehDewasa.json.rows || [])
      .some(r => Number(r.id) === kidAnak)
    && anakOlehAnak.ok && (anakOlehAnak.json.rows || [])
      .some(r => Number(r.id) === kidAnak),
    `${anakOlehDewasa.teks.slice(0, 160)} | ${anakOlehAnak.teks.slice(0, 160)}`);
  const olehAdmin = await cari(admin, 'Anak Lama Samaran 390');
  cek('Admin TU bisa mencari semua kategori',
    olehAdmin.ok && (olehAdmin.json.rows || [])
      .some(r => Number(r.id) === kidAnak),
    `${olehAdmin.status}`);
  // pk_contoh = PK + peran tambahan Kasubsi Registrasi Anak
  // (BKA): scope-nya Anak saja, tidak bocor ke Dewasa.
  const tambahanDewasa = await cari(operatorTambahan, 'Lama Samaran 390');
  const tambahanAnak = await cari(operatorTambahan, 'Anak Lama Samaran 390');
  cek('scope peran tambahan Kasubsi Anak: Anak ketemu, Dewasa tidak',
    tambahanAnak.ok && (tambahanAnak.json.rows || [])
      .some(r => Number(r.id) === kidAnak)
    && tambahanDewasa.ok && !(tambahanDewasa.json.rows || [])
      .some(r => Number(r.id) === kidLama),
    `${tambahanAnak.teks.slice(0, 140)} | ${tambahanDewasa.teks.slice(0, 140)}`);
  // Operator Registrasi fungsi ber-peran PK (tanpa seksi
  // Kasubsi): antrean penuh, menemukan + membuka detail
  // klien luar caseload lewat endpoint khusus.
  const dbOp = new DatabaseSync(dbPath);
  dbOp.exec('PRAGMA busy_timeout=10000');
  const hashPk = dbOp.prepare(
    'SELECT password_hash FROM users WHERE id=?').get(pk.id).password_hash;
  const opId = Number(dbOp.prepare(`INSERT INTO users
    (username,password_hash,nama,peran,seksi,jabatan_fungsional)
    VALUES ('operator_reg390',?,'Operator Registrasi Samaran 390',
      'PK','UMUM','PK_MUDA')`).run(hashPk).lastInsertRowid);
  dbOp.prepare(`INSERT INTO user_fungsi (user_id,fungsi_id)
    SELECT ?, id FROM fungsi_tugas WHERE kode='OPERATOR_REGISTRASI'`)
    .run(opId);
  dbOp.close();
  const operatorFungsi = await login(sv.base, 'operator_reg390',
    'fayhsa123');
  const cariOperator = await cari(operatorFungsi, 'Lama Samaran 390');
  const detailOperator = await api(sv.base, operatorFungsi.cookie,
    'GET', `/api/registrasi/klien-ubah/${kidLama}`);
  const profilOperator = await api(sv.base, operatorFungsi.cookie,
    'GET', `/api/klien/${kidLama}`);
  cek('Operator Registrasi fungsi (PK): cari + detail luar caseload bisa',
    operatorFungsi.ok && cariOperator.ok
    && (cariOperator.json.rows || [])
      .some(r => Number(r.id) === kidLama)
    && detailOperator.ok && detailOperator.json
    && (detailOperator.json.penjamin || [])
      .some(p => Number(p.id) === pjLama),
    `${cariOperator.status} ${detailOperator.status} `
    + detailOperator.teks.slice(0, 180));
  cek('Profil 360 operator PK tetap scope caseload (tidak dilonggarkan)',
    profilOperator.status === 403, `${profilOperator.status}`);
  // Simpan sebagai operator + muat ulang detail jalur yang
  // sama tidak menabrak scope caseload.
  const simpanOperator = await api(sv.base, operatorFungsi.cookie,
    'PUT', `/api/klien/${kidLama}`,
    { nama: 'Lama Samaran 390', kategori: 'Dewasa',
      jenis_kelamin: 'L', tgl_lahir: '1990-01-01',
      tempat_lahir: 'Kota Samaran', agama: 'Islam',
      alamat: 'Jl. Samaran No. 9' });
  const muatUlangOperator = await api(sv.base, operatorFungsi.cookie,
    'GET', `/api/registrasi/klien-ubah/${kidLama}`);
  cek('simpan + muat ulang sebagai operator ber-PK jalan',
    simpanOperator.ok && muatUlangOperator.ok
    && muatUlangOperator.json.nama === 'Lama Samaran 390'
    && (muatUlangOperator.json.penjamin || []).length >= 1,
    `${simpanOperator.status} ${muatUlangOperator.status}`);
  const detailLuarSeksi = await api(sv.base, regDewasa.cookie,
    'GET', `/api/registrasi/klien-ubah/${kidAnak}`);
  cek('detail luar seksi Kasubsi ditolak server',
    detailLuarSeksi.status === 403, `${detailLuarSeksi.status}`);
  const halaman2 = await api(sv.base, admin.cookie, 'GET',
    '/api/registrasi/cari-klien-ubah?q=Samaran%20390&page=2');
  cek('paginasi tanpa limit konsisten (limit efektif 10)',
    halaman2.ok && halaman2.json.limit === 10
    && halaman2.json.page === 2,
    halaman2.teks.slice(0, 180));
  for (const [label, h] of [['PK', pk], ['Kepala', kepala],
      ['Kasi', kasi], ['Kasubsi Bimkemas', bimkemas]]) {
    const tolak = await cari(h, 'Lama Samaran 390');
    cek(`peran tanpa hak ditolak server: ${label}`,
      tolak.status === 403, `${tolak.status} ${tolak.teks.slice(0, 160)}`);
  }

  // Buka + simpan ubah klien/penjamin jalur wizard mode ubah:
  // tidak membuat baris registrasi/episode/tugas baru.
  const sebelum = {
    reg: hitung('SELECT COUNT(*) c FROM registrasi WHERE klien_id=?', kidLama),
    ked: hitung('SELECT COUNT(*) c FROM kedudukan_hukum WHERE klien_id=?', kidLama),
    tugas: hitung('SELECT COUNT(*) c FROM tugas_pk WHERE klien_id=?', kidLama),
  };
  const detail = await api(sv.base, regDewasa.cookie, 'GET',
    `/api/registrasi/klien-ubah/${kidLama}`);
  cek('detail klien lama termuat untuk wizard mode ubah',
    detail.ok && detail.json
    && (detail.json.penjamin || []).some(p => Number(p.id) === pjLama)
    && (detail.json.kedudukan || []).some(x => Number(x.id) === kedLama),
    `${detail.status} ${detail.teks.slice(0, 220)}`);
  const ubahKlien = await api(sv.base, regDewasa.cookie, 'PUT',
    `/api/klien/${kidLama}`,
    { nama: 'Lama Samaran 390 Diperbarui', kategori: 'Dewasa',
      jenis_kelamin: 'L', tgl_lahir: '1990-01-01',
      tempat_lahir: 'Kota Samaran', agama: 'Islam',
      alamat: 'Jl. Samaran No. 11' });
  const ubahPenjamin = await api(sv.base, regDewasa.cookie, 'PUT',
    `/api/klien/${kidLama}/penjamin/${pjLama}`,
    { nama: 'Penjamin Samaran 390', hubungan: 'Orang tua',
      no_telp: '6281200000391', alamat: 'Jl. Samaran No. 10',
      status: 'Aktif' });
  cek('simpan ubah klien + penjamin jalan',
    ubahKlien.ok && ubahPenjamin.ok,
    `${ubahKlien.status} ${ubahKlien.teks.slice(0, 160)} | `
    + `${ubahPenjamin.status} ${ubahPenjamin.teks.slice(0, 160)}`);
  cek('buka/simpan ubah tidak membuat registrasi/episode/tugas baru',
    hitung('SELECT COUNT(*) c FROM registrasi WHERE klien_id=?', kidLama)
      === sebelum.reg
    && hitung('SELECT COUNT(*) c FROM kedudukan_hukum WHERE klien_id=?', kidLama)
      === sebelum.ked
    && hitung('SELECT COUNT(*) c FROM tugas_pk WHERE klien_id=?', kidLama)
      === sebelum.tugas);
  const sesudah = await cari(regDewasa, 'Diperbarui');
  cek('nama hasil ubahan ketemu dicari lagi',
    sesudah.ok && (sesudah.json.rows || [])
      .some(r => Number(r.id) === kidLama),
    sesudah.teks.slice(0, 200));

  // Ubah Assign existing tetap gerbang lampiran v3.86:
  // pindah kelompok tanpa lampiran baru ditolak.
  const ubahAssign = await api(sv.base, regDewasa.cookie, 'PUT',
    `/api/klien/${kidLama}/layanan/${kedLama}`,
    { jenis_layanan: 'After Care', no_sk_kepala: 'SK-390/2026',
      tgl_akhir_after_care: '2027-05-27', tgl_mulai: hariIni });
  cek('ubah assign pindah kelompok tanpa lampiran tetap ditolak v3.86',
    ubahAssign.status === 400
    && ubahAssign.teks.includes('SK Kepala Bapas (After Care)'),
    `${ubahAssign.status} ${ubahAssign.teks.slice(0, 220)}`);
  cek('penolakan ubah assign tidak membuat registrasi baru',
    hitung('SELECT COUNT(*) c FROM registrasi WHERE klien_id=?', kidLama)
      === sebelum.reg);
  // Mode ubah BER-registrasi: lewati penjamin tetap tercatat
  // ke registrasinya (jalur server existing tidak regresi).
  const dbReg = new DatabaseSync(dbPath);
  dbReg.exec('PRAGMA busy_timeout=10000');
  const regAda = Number(dbReg.prepare(`INSERT INTO registrasi
    (klien_id,jenis_masuk,pemohon,tgl_diterima,tahap)
    VALUES (?,'PERMINTAAN_LITMAS','Lapas Samaran',?,'TERDAFTAR')`)
    .run(kidAnak, hariIni).lastInsertRowid);
  dbReg.close();
  const lewati = await api(sv.base, regAnak.cookie, 'PUT',
    `/api/registrasi/${regAda}/tahap`,
    { tahap: 'PENJAMIN', penjamin_dilewati: 1,
      penjamin_dilewati_alasan: 'Uji lewati penjamin 390' });
  cek('lewati penjamin mode ubah ber-registrasi tetap tercatat',
    lewati.ok && hitung(`SELECT COUNT(*) c FROM registrasi
      WHERE id=? AND penjamin_dilewati=1`, regAda) === 1,
    `${lewati.status} ${lewati.teks.slice(0, 180)}`);

  // ---------- v3.90 gabungan: scope kategori tulis + baca ----------
  cek('UI Pekerjaan Terakhir + Perbarui pekerjaan/HP penjamin',
    app.includes('Pekerjaan Terakhir')
    && app.includes('Perbarui Pekerjaan Terakhir')
    && app.includes('openUpdatePekerjaanModal')
    && app.includes('openUpdateNoHpPenjaminModal')
    && app.includes('Riwayat pekerjaan lama')
    && app.includes('boleh_update_no_hp_penjamin'));
  const dbScope = new DatabaseSync(dbPath);
  dbScope.exec('PRAGMA busy_timeout=10000');
  const regDewasaRow = Number(dbScope.prepare(`INSERT INTO registrasi
    (klien_id,jenis_masuk,pemohon,tgl_diterima,tahap)
    VALUES (?,'PERMINTAAN_LITMAS','Lapas Samaran Dewasa',?,'TERDAFTAR')`)
    .run(kidLama, hariIni).lastInsertRowid);
  const litDewasa = Number(dbScope.prepare(`INSERT INTO litmas
    (klien_id,pemohon,tgl_permintaan,status,jenis_litmas)
    VALUES (?,'Lapas Samaran Dewasa',?,'Masuk','PB')`)
    .run(kidLama, hariIni).lastInsertRowid);
  const pelDewasa = Number(dbScope.prepare(`INSERT INTO pelimpahan
    (klien_id,bapas_asal,jenis,status)
    VALUES (?,'Bapas Samaran','PEMINDAHAN','Diajukan')`)
    .run(kidLama).lastInsertRowid);
  // Klien Dewasa Aktif Bimbingan ber-PK Fayhsa untuk riwayat
  // pekerjaan/HP penjamin + tugas untuk uji baca tugas.
  dbScope.prepare("UPDATE klien SET pk_id=?, pekerjaan=?, no_register_lama='PB.SAMARAN390' WHERE id=?")
    .run(String(pk.id), 'Buruh Samaran', kidLama);
  const kedBimbing = Number(dbScope.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,tgl_akhir,status,pk_id)
    VALUES (?,'PASCA_AJUDIKASI','Pembimbingan PB','PB',?,'2027-12-22','Aktif',?)`)
    .run(kidLama, hariIni, String(pk.id)).lastInsertRowid);
  const tugasDewasa = Number(dbScope.prepare(`INSERT INTO tugas_pk
    (pk_id,klien_id,jenis_tugas,status,deadline)
    VALUES (?,?, 'Pembimbingan','BARU','2027-01-15')`)
    .run(pk.id, kidLama).lastInsertRowid);
  dbScope.close();

  const potret = () => ({
    nama: baca(d => d.prepare('SELECT nama FROM klien WHERE id=?')
      .get(kidLama).nama),
    kategoriAnak: baca(d => d.prepare(
      'SELECT kategori FROM klien WHERE id=?').get(kidAnak).kategori),
    pj: baca(d => d.prepare(
      'SELECT nama,status,no_telp FROM penjamin WHERE id=?').get(pjLama)),
    ked: baca(d => d.prepare(
      'SELECT jenis,program FROM kedudukan_hukum WHERE id=?')
      .get(kedLama)),
    reg: baca(d => d.prepare(`SELECT pemohon,tahap,penjamin_dilewati,
      klien_id,dibatalkan_pada FROM registrasi WHERE id=?`)
      .get(regDewasaRow)),
    regAnakKlien: baca(d => d.prepare(
      'SELECT klien_id FROM registrasi WHERE id=?').get(regAda).klien_id),
    nReg: hitung('SELECT COUNT(*) c FROM registrasi'),
    nKlien: hitung('SELECT COUNT(*) c FROM klien'),
    nPj: hitung('SELECT COUNT(*) c FROM penjamin WHERE klien_id=?', kidLama),
    nLit: hitung('SELECT COUNT(*) c FROM litmas WHERE klien_id=?', kidLama),
    nKed: hitung('SELECT COUNT(*) c FROM kedudukan_hukum WHERE klien_id=?', kidLama),
    nPel: hitung('SELECT COUNT(*) c FROM pelimpahan WHERE klien_id=?', kidLama),
    nDok: hitung('SELECT COUNT(*) c FROM dokumen WHERE klien_id=?', kidLama),
  });
  const sebelumSerang = potret();
  const serangan = [
    ['PUT klien', 'PUT', `/api/klien/${kidLama}`,
      { nama: 'Dibajak Samaran', kategori: 'Dewasa' }],
    ['PUT perkara', 'PUT', `/api/klien/${kidLama}/perkara`,
      { pasal: '999' }],
    ['POST penjamin', 'POST', `/api/klien/${kidLama}/penjamin`,
      { nama: 'Penjamin Bajakan', hubungan: 'Keluarga' }],
    ['PUT penjamin', 'PUT', `/api/klien/${kidLama}/penjamin/${pjLama}`,
      { nama: 'Penjamin Bajakan', hubungan: 'Keluarga',
        no_telp: '6281299999999', status: 'Tidak Aktif' }],
    ['POST assign layanan', 'POST', `/api/klien/${kidLama}/layanan`,
      { jenis_layanan: 'After Care' }],
    ['PUT ubah assign', 'PUT', `/api/klien/${kidLama}/layanan/${kedLama}`,
      { jenis_layanan: 'After Care' }],
    ['PUT penyerahan berkas', 'PUT', `/api/registrasi/${regDewasaRow}`,
      { pemohon: 'Pemohon Bajakan' }],
    ['PUT tahap lewati penjamin', 'PUT',
      `/api/registrasi/${regDewasaRow}/tahap`,
      { tahap: 'PENJAMIN', penjamin_dilewati: 1,
        penjamin_dilewati_alasan: 'Bajakan' }],
    ['POST selesaikan wizard', 'POST',
      `/api/registrasi/${regDewasaRow}/selesaikan-wizard`, {}],
    ['POST batalkan registrasi', 'POST',
      `/api/registrasi/${regDewasaRow}/batalkan`,
      { alasan: 'Bajakan' }],
    ['POST ganti klien dari Dewasa', 'POST',
      `/api/registrasi/${regDewasaRow}/ganti-klien`,
      { klien_id: kidAnak }],
    ['POST ganti klien ke Dewasa', 'POST',
      `/api/registrasi/${regAda}/ganti-klien`, { klien_id: kidLama }],
    ['POST registrasi target Dewasa', 'POST', '/api/registrasi',
      { klien_id: kidLama, jenis_masuk: 'PERMINTAAN_LITMAS',
        pemohon: 'Bajakan', tgl_diterima: hariIni }],
    ['POST klien baru Dewasa', 'POST', '/api/klien',
      { nama: 'Klien Bajakan Dewasa', kategori: 'Dewasa',
        jenis_kelamin: 'L', tgl_lahir: '1990-01-01' }],
    ['POST wizard atomik klien lama Dewasa', 'POST',
      '/api/registrasi/wizard-atomik',
      { klien_id: kidLama,
        penjamin: { nama: 'Penjamin Bajakan', hubungan: 'Keluarga' },
        registrasi: { jenis_masuk: 'PERMINTAAN_LITMAS',
          pemohon: 'Bajakan', tgl_diterima: hariIni } }],
    ['POST wizard atomik klien baru Dewasa', 'POST',
      '/api/registrasi/wizard-atomik',
      { klien: { nama: 'Klien Bajakan Wizard', kategori: 'Dewasa',
          jenis_kelamin: 'L', tgl_lahir: '1990-01-01' },
        registrasi: { jenis_masuk: 'PERMINTAAN_LITMAS',
          pemohon: 'Bajakan', tgl_diterima: hariIni } }],
    ['POST litmas', 'POST', '/api/litmas',
      { klien_id: kidLama, pemohon: 'Bajakan',
        tgl_permintaan: hariIni, jenis_litmas: 'PB' }],
    ['PUT litmas revisi', 'PUT', `/api/litmas/${litDewasa}/revisi`,
      { pemohon: 'Bajakan' }],
    ['POST kedudukan', 'POST', `/api/klien/${kidLama}/kedudukan`,
      { tahap: 'PASCA_AJUDIKASI', jenis: 'Pembimbingan',
        program: 'CB', status: 'Aktif' }],
    ['PUT kedudukan', 'PUT',
      `/api/klien/${kidLama}/kedudukan/${kedLama}`,
      { program: 'CB' }],
    ['POST alih PK', 'POST', `/api/klien/${kidLama}/alih-pk`,
      { pk_baru_id: operatorTambahan.id, alasan: 'Bajakan' }],
    ['POST pelimpahan', 'POST', `/api/klien/${kidLama}/pelimpahan`,
      { bapas_asal: 'Bajakan', jenis: 'PEMINDAHAN' }],
    ['PUT pelimpahan', 'PUT', `/api/pelimpahan/${pelDewasa}`,
      { status: 'Ditolak' }],
    ['PUT pekerjaan', 'PUT', `/api/klien/${kidLama}/pekerjaan`,
      { pekerjaan: 'Pekerjaan Bajakan' }],
    ['PUT HP penjamin', 'PUT',
      `/api/klien/${kidLama}/penjamin/${pjLama}/no-hp`,
      { no_hp: '081299999999' }],
  ];
  for (const [label, method, url, body] of serangan) {
    const r = await api(sv.base, regAnak.cookie, method, url, body);
    cek(`scope tulis: Kasubsi Anak ${label} klien Dewasa 403`,
      r.status === 403, `${r.status} ${r.teks.slice(0, 200)}`);
  }
  // Dokumen usulan multipart lintas seksi juga 403.
  const formDok = new FormData();
  formDok.append('jenis_layanan', 'After Care');
  formDok.append('file', new Blob(['%PDF-1.4 samaran'],
    { type: 'application/pdf' }), 'usulan-samaran.pdf');
  const rDok = await fetch(sv.base
    + `/api/klien/${kidLama}/dokumen-usulan`,
    { method: 'POST', headers: { Cookie: regAnak.cookie },
      body: formDok });
  cek('scope tulis: Kasubsi Anak dokumen usulan Dewasa 403',
    rDok.status === 403, `${rDok.status}`);
  // Kategori tidak bisa dipindah ke seksi lain.
  const pindahKat = await api(sv.base, regAnak.cookie, 'PUT',
    `/api/klien/${kidAnak}`, { nama: 'Anak Lama Samaran 390',
      kategori: 'Dewasa' });
  cek('scope tulis: kategori Anak tidak bisa dipindah Dewasa',
    pindahKat.status === 403, `${pindahKat.status}`);
  // Peran tambahan Kasubsi Anak menyerang Dewasa juga 403.
  const serangTambahan = await api(sv.base, operatorTambahan.cookie,
    'PUT', `/api/klien/${kidLama}`, { nama: 'Dibajak Tambahan',
      kategori: 'Dewasa' });
  cek('scope tulis: peran tambahan Kasubsi Anak ke Dewasa 403',
    serangTambahan.status === 403, `${serangTambahan.status}`);
  const sesudahSerang = potret();
  cek('semua serangan lintas seksi: data utuh, hitungan tetap',
    JSON.stringify(sesudahSerang) === JSON.stringify(sebelumSerang),
    JSON.stringify({ sebelumSerang, sesudahSerang }).slice(0, 400));

  // Jalur sah: seksi sendiri + Admin + Operator tetap jalan.
  const sahAnak = await api(sv.base, regAnak.cookie, 'PUT',
    `/api/klien/${kidAnak}`, { nama: 'Anak Lama Samaran 390',
      kategori: 'Anak', alamat: 'Jl. Samaran Anak No. 1' });
  const sahAdmin = await api(sv.base, admin.cookie, 'PUT',
    `/api/klien/${kidLama}`, { nama: 'Lama Samaran 390 Diperbarui',
      kategori: 'Dewasa', alamat: 'Jl. Samaran No. 11' });
  const sahOperatorPj = await api(sv.base, operatorFungsi.cookie,
    'PUT', `/api/klien/${kidLama}/penjamin/${pjLama}`,
    { nama: 'Penjamin Samaran 390', hubungan: 'Orang tua',
      no_telp: '6281200000391', status: 'Aktif' });
  cek('jalur sah seksi sendiri + Admin TU + Operator jalan',
    sahAnak.ok && sahAdmin.ok && sahOperatorPj.ok,
    `${sahAnak.status} ${sahAdmin.status} ${sahOperatorPj.status}`);

  // Baca lintas kategori: daftar klien, profil, litmas,
  // registrasi, tugas, monitoring.
  const daftarAnak = await api(sv.base, regAnak.cookie, 'GET',
    '/api/klien?q=' + encodeURIComponent('Lama Samaran 390'));
  const profilAnakKeDewasa = await api(sv.base, regAnak.cookie,
    'GET', `/api/klien/${kidLama}`);
  const litmasAnak = await api(sv.base, regAnak.cookie, 'GET',
    '/api/litmas?q=' + encodeURIComponent('Lama Samaran 390'));
  const regListAnak = await api(sv.base, regAnak.cookie, 'GET',
    '/api/registrasi?q=' + encodeURIComponent('Lama Samaran'));
  const tugasAnak = await api(sv.base, regAnak.cookie, 'GET',
    '/api/tugas?klien_id=' + kidLama);
  const tugasDewasaList = await api(sv.base, regDewasa.cookie,
    'GET', '/api/tugas?klien_id=' + kidLama);
  const monAnak = await api(sv.base, regAnak.cookie, 'GET',
    '/api/monitoring-litmas');
  const barisTugas = (j) => Array.isArray(j) ? j : ((j && (j.rows || j.data)) || []);
  cek('baca lintas kategori kosong/ditolak (daftar, profil, litmas, registrasi, tugas)',
    daftarAnak.ok && !(daftarAnak.json.rows || [])
      .some(r => Number(r.id) === kidLama)
    && profilAnakKeDewasa.status === 403
    && litmasAnak.ok && !(litmasAnak.json.rows || [])
      .some(r => Number(r.klien_id) === kidLama)
    && regListAnak.ok && !(regListAnak.json.rows || [])
      .some(r => Number(r.id) === regDewasaRow)
    && tugasAnak.ok && !barisTugas(tugasAnak.json)
      .some(r => Number(r.id) === tugasDewasa)
    && tugasDewasaList.ok && barisTugas(tugasDewasaList.json)
      .some(r => Number(r.id) === tugasDewasa),
    `${daftarAnak.status} ${profilAnakKeDewasa.status} `
    + `${litmasAnak.status} ${regListAnak.status} `
    + `${tugasAnak.status} ${tugasDewasaList.status} `
    + JSON.stringify({
      daftar: (daftarAnak.json.rows || []).map(r => r.id),
      litmas: (litmasAnak.json.rows || []).map(r => r.klien_id),
      reg: (regListAnak.json.rows || []).map(r => r.id),
      tugasAnak: barisTugas(tugasAnak.json).map(r => r.id),
      tugasDewasa: barisTugas(tugasDewasaList.json).map(r => r.id),
      kidLama, regDewasaRow, tugasDewasa }));
  cek('monitoring litmas Kasubsi Anak tidak memuat klien Dewasa',
    monAnak.ok && !monAnak.teks.includes('Lama Samaran 390'),
    `${monAnak.status}`);

  // ---------- riwayat pekerjaan terakhir + HP penjamin ----------
  const kerjaPk = await api(sv.base, pk.cookie, 'PUT',
    `/api/klien/${kidLama}/pekerjaan`,
    { pekerjaan: 'Wiraswasta Samaran' });
  cek('PK penanggung jawab perbarui pekerjaan terakhir jalan',
    kerjaPk.ok && kerjaPk.json.pekerjaan === 'Wiraswasta Samaran'
    && (kerjaPk.json.riwayat_pekerjaan || []).length >= 2
    && kerjaPk.json.riwayat_pekerjaan
      .filter(r => r.aktif).length === 1
    && kerjaPk.json.riwayat_pekerjaan
      .some(r => !r.aktif && r.pekerjaan === 'Buruh Samaran')
    && kerjaPk.json.riwayat_pekerjaan
      .some(r => r.aktif && r.dicatat_oleh_nama && r.created_at),
    `${kerjaPk.status} ${kerjaPk.teks.slice(0, 300)}`);
  const nRiwayatKerja = hitung(
    'SELECT COUNT(*) c FROM riwayat_pekerjaan_klien WHERE klien_id=?',
    kidLama);
  const kerjaSama = await api(sv.base, pk.cookie, 'PUT',
    `/api/klien/${kidLama}/pekerjaan`,
    { pekerjaan: '  wiraswasta   samaran ' });
  cek('pekerjaan sama tidak dobel riwayat',
    kerjaSama.ok && kerjaSama.json.tidak_berubah === true
    && hitung('SELECT COUNT(*) c FROM riwayat_pekerjaan_klien WHERE klien_id=?',
      kidLama) === nRiwayatKerja,
    `${kerjaSama.status} ${kerjaSama.teks.slice(0, 200)}`);
  const kerjaReg = await api(sv.base, regDewasa.cookie, 'PUT',
    `/api/klien/${kidLama}/pekerjaan`,
    { pekerjaan: 'Pedagang Samaran' });
  cek('Bagian Registrasi seksi sendiri perbarui pekerjaan jalan',
    kerjaReg.ok && kerjaReg.json.pekerjaan === 'Pedagang Samaran',
    `${kerjaReg.status}`);
  // PK luar caseload ditolak (operatorTambahan = PK lain).
  const kerjaPkLain = await api(sv.base, operatorTambahan.cookie,
    'PUT', `/api/klien/${kidLama}/pekerjaan`,
    { pekerjaan: 'Pekerjaan PK Lain' });
  cek('PK luar caseload perbarui pekerjaan ditolak',
    kerjaPkLain.status === 403, `${kerjaPkLain.status}`);

  const hpPjPk = await api(sv.base, pk.cookie, 'PUT',
    `/api/klien/${kidLama}/penjamin/${pjLama}/no-hp`,
    { no_hp: '0812-0000-0392' });
  cek('PK penanggung jawab perbarui HP penjamin kanonis 62 + riwayat',
    hpPjPk.ok && hpPjPk.json.no_hp === '6281200000392'
    && (hpPjPk.json.riwayat_no_hp || [])
      .filter(r => r.aktif).length === 1
    && hpPjPk.json.riwayat_no_hp
      .some(r => !r.aktif && r.no_hp === '6281200000391')
    && hpPjPk.json.riwayat_no_hp
      .some(r => r.aktif && r.dicatat_oleh_nama && r.created_at),
    `${hpPjPk.status} ${hpPjPk.teks.slice(0, 300)}`);
  const nRiwayatHpPj = hitung(
    'SELECT COUNT(*) c FROM riwayat_no_hp_penjamin WHERE penjamin_id=?',
    pjLama);
  const hpPjSama = await api(sv.base, pk.cookie, 'PUT',
    `/api/klien/${kidLama}/penjamin/${pjLama}/no-hp`,
    { no_hp: '+62 812-0000-0392' });
  cek('nomor HP penjamin sama beda format tidak dobel riwayat',
    hpPjSama.ok && hpPjSama.json.tidak_berubah === true
    && hitung('SELECT COUNT(*) c FROM riwayat_no_hp_penjamin WHERE penjamin_id=?',
      pjLama) === nRiwayatHpPj,
    `${hpPjSama.status} ${hpPjSama.teks.slice(0, 200)}`);
  const hpPjReg = await api(sv.base, regDewasa.cookie, 'PUT',
    `/api/klien/${kidLama}/penjamin/${pjLama}/no-hp`,
    { no_hp: '081200000393' });
  const hpPjPkLain = await api(sv.base, operatorTambahan.cookie,
    'PUT', `/api/klien/${kidLama}/penjamin/${pjLama}/no-hp`,
    { no_hp: '081200000394' });
  cek('HP penjamin: Registrasi seksi sendiri jalan, PK luar caseload ditolak',
    hpPjReg.ok && hpPjReg.json.no_hp === '6281200000393'
    && hpPjPkLain.status === 403,
    `${hpPjReg.status} ${hpPjPkLain.status}`);
  // Detail profil membawa riwayat + bendera hak.
  const profilPk = await api(sv.base, pk.cookie, 'GET',
    `/api/klien/${kidLama}`);
  const pjProfil = profilPk.json && (profilPk.json.penjamin || [])
    .find(p => Number(p.id) === pjLama);
  cek('profil membawa riwayat pekerjaan + HP penjamin + hak Perbarui',
    profilPk.ok && profilPk.json.boleh_update_pekerjaan === true
    && (profilPk.json.riwayat_pekerjaan || []).length >= 3
    && !!pjProfil && pjProfil.boleh_update_no_hp_penjamin === true
    && (pjProfil.riwayat_no_hp || []).length >= 3,
    `${profilPk.status} ${profilPk.teks.slice(0, 240)}`);
  // Ubah Data existing ikut mencatat riwayat (tanpa bypass).
  const nKerjaSebelumUbah = hitung(
    'SELECT COUNT(*) c FROM riwayat_pekerjaan_klien WHERE klien_id=?',
    kidLama);
  const ubahKerja = await api(sv.base, regDewasa.cookie, 'PUT',
    `/api/klien/${kidLama}`, { nama: 'Lama Samaran 390 Diperbarui',
      kategori: 'Dewasa', pekerjaan: 'Petani Samaran' });
  const nHpPjSebelumUbah = hitung(
    'SELECT COUNT(*) c FROM riwayat_no_hp_penjamin WHERE penjamin_id=?',
    pjLama);
  const ubahHpPj = await api(sv.base, regDewasa.cookie, 'PUT',
    `/api/klien/${kidLama}/penjamin/${pjLama}`,
    { nama: 'Penjamin Samaran 390', hubungan: 'Orang tua',
      no_telp: '6281200000395', status: 'Aktif' });
  cek('Ubah Data pekerjaan + HP penjamin ikut tercatat riwayat',
    ubahKerja.ok && ubahHpPj.ok
    && hitung('SELECT COUNT(*) c FROM riwayat_pekerjaan_klien WHERE klien_id=?',
      kidLama) === nKerjaSebelumUbah + 1
    && hitung('SELECT COUNT(*) c FROM riwayat_no_hp_penjamin WHERE penjamin_id=?',
      pjLama) === nHpPjSebelumUbah + 1,
    `${ubahKerja.status} ${ubahHpPj.status}`);

  // ---------- review dua tahap: jalur kritis tambahan ----------
  const pelLitmas = await api(sv.base, regAnak.cookie, 'PUT',
    `/api/litmas/${litDewasa}`,
    { rekomendasi: 'Rekomendasi bajakan', tgl_ekspirasi: '2028-01-01' });
  const alihTugas = await api(sv.base, regAnak.cookie, 'PUT',
    `/api/tugas/${tugasDewasa}`,
    { pk_id: operatorTambahan.id, alasan_alih: 'Bajakan' });
  const detailTugasAnak = await api(sv.base, regAnak.cookie, 'GET',
    `/api/tugas/${tugasDewasa}`);
  const cekNamaAnak = await api(sv.base, regAnak.cookie, 'GET',
    '/api/klien/cek-nama-lama?q='
    + encodeURIComponent('Lama Samaran 390 Diperbarui'));
  const fotoAnak = await api(sv.base, regAnak.cookie, 'GET',
    `/api/klien/${kidLama}/foto`);
  const fotoHapusAnak = await api(sv.base, regAnak.cookie, 'DELETE',
    `/api/klien/${kidLama}/foto`);
  cek('review: pelaksanaan Litmas/alih tugas/detail tugas/cek-nama-lama/foto lintas kategori ditolak',
    pelLitmas.status === 403 && alihTugas.status === 403
    && detailTugasAnak.status === 403
    && cekNamaAnak.ok && !(cekNamaAnak.json.kandidat || [])
      .some(x => Number(x.id) === kidLama)
    && fotoAnak.status === 403 && fotoHapusAnak.status === 403
    && hitung('SELECT COUNT(*) c FROM tugas_pk WHERE id=? AND pk_id=?',
      tugasDewasa, pk.id) === 1,
    `${pelLitmas.status} ${alihTugas.status} ${detailTugasAnak.status} `
    + `${cekNamaAnak.status} ${fotoAnak.status} ${fotoHapusAnak.status}`);
  // Admin TU ber-peran-tambahan Kasubsi Anak tetap semua kategori.
  const dbTam = new DatabaseSync(dbPath);
  dbTam.exec('PRAGMA busy_timeout=10000');
  dbTam.prepare(`INSERT INTO user_peran_tambahan (user_id,peran,seksi)
    VALUES (?,'KASUBSI_REGISTRASI','BKA')`).run(admin.id);
  dbTam.close();
  const cariAdminTam = await cari(admin, 'Lama Samaran 390');
  cek('Admin TU + peran tambahan Kasubsi Anak tetap semua kategori',
    cariAdminTam.ok && (cariAdminTam.json.rows || [])
      .some(r => Number(r.id) === kidLama),
    `${cariAdminTam.status}`);
  // A->B->A pekerjaan: tepat satu baris aktif di view.
  await api(sv.base, pk.cookie, 'PUT', `/api/klien/${kidLama}/pekerjaan`,
    { pekerjaan: 'Buruh Samaran' });
  const profilABA = await api(sv.base, pk.cookie, 'GET',
    `/api/klien/${kidLama}`);
  cek('riwayat A-B-A tepat satu pekerjaan aktif',
    profilABA.ok
    && (profilABA.json.riwayat_pekerjaan || [])
      .filter(r => r.aktif).length === 1
    && profilABA.json.riwayat_pekerjaan
      .find(r => r.aktif).pekerjaan === 'Buruh Samaran',
    profilABA.teks.slice(0, 200));
  // Kosongkan pekerjaan lewat Ubah Data: lama tetap riwayat.
  const kosongKerja = await api(sv.base, regDewasa.cookie, 'PUT',
    `/api/klien/${kidLama}`, { nama: 'Lama Samaran 390 Diperbarui',
      kategori: 'Dewasa', pekerjaan: '' });
  const profilKosong = await api(sv.base, pk.cookie, 'GET',
    `/api/klien/${kidLama}`);
  cek('kosongkan pekerjaan: pekerjaan lama tetap terbaca riwayat',
    kosongKerja.ok && profilKosong.ok
    && !profilKosong.json.pekerjaan
    && (profilKosong.json.riwayat_pekerjaan || [])
      .some(r => r.pekerjaan === 'Buruh Samaran'),
    `${kosongKerja.status} ${profilKosong.status}`);

  const sprintAnak = await api(sv.base, regAnak.cookie, 'GET',
    `/api/litmas/${litDewasa}/sprint`);
  const dbLog = new DatabaseSync(dbPath);
  dbLog.exec('PRAGMA busy_timeout=10000');
  const logDewasa = Number(dbLog.prepare(`INSERT INTO pengingat_log
    (jenis,litmas_id,pk_id,klien_id,status,tanggal)
    VALUES ('PENUNJUKAN',?,?,?,'GAGAL',?)`)
    .run(litDewasa, pk.id, kidLama, hariIni).lastInsertRowid);
  dbLog.close();
  const pengingatAnak = await api(sv.base, regAnak.cookie, 'GET',
    '/api/pengingat');
  const kirimUlangAnak = await api(sv.base, regAnak.cookie, 'POST',
    `/api/pengingat/${logDewasa}/kirim-ulang`, {});
  const berandaAnak = await api(sv.base, regAnak.cookie, 'GET',
    '/api/dashboard');
  cek('review2: sprint/pengingat/kirim-ulang/Beranda lintas kategori tertutup',
    sprintAnak.status === 403
    && pengingatAnak.ok && !(pengingatAnak.json.rows || [])
      .some(r => Number(r.id) === logDewasa)
    && kirimUlangAnak.status === 403
    && berandaAnak.ok
    && !JSON.stringify((berandaAnak.json.tugasBaru || {}).items || [])
      .includes('Lama Samaran'),
    `${sprintAnak.status} ${pengingatAnak.status} `
    + `${kirimUlangAnak.status} ${berandaAnak.status}`);
  // HP penjamin A->B->A tepat satu aktif.
  await api(sv.base, pk.cookie, 'PUT',
    `/api/klien/${kidLama}/penjamin/${pjLama}/no-hp`,
    { no_hp: '081200000391' });
  const profilHpABA = await api(sv.base, pk.cookie, 'GET',
    `/api/klien/${kidLama}`);
  const pjABA = profilHpABA.json
    && (profilHpABA.json.penjamin || [])
      .find(x => Number(x.id) === pjLama);
  cek('riwayat HP penjamin A-B-A tepat satu nomor aktif',
    !!pjABA && (pjABA.riwayat_no_hp || [])
      .filter(r => r.aktif).length === 1,
    profilHpABA.teks.slice(0, 200));

  // ---------- review akhir: ikatan finalisasi/perbaikan/sidang ----------
  const dbFin = new DatabaseSync(dbPath);
  dbFin.exec('PRAGMA busy_timeout=10000');
  const sidangDewasa = Number(dbFin.prepare(`INSERT INTO sidang_tpp
    (no_sidang,tanggal) VALUES ('SIDANG-390',?)`).run(hariIni)
    .lastInsertRowid);
  const pesertaDewasa = Number(dbFin.prepare(`INSERT INTO sidang_klien
    (sidang_id,litmas_id,klien_id,keputusan,jenis_usulan)
    VALUES (?,?,?,'Disetujui','PB')`)
    .run(sidangDewasa, litDewasa, kidLama).lastInsertRowid);
  const finDewasa = Number(dbFin.prepare(`INSERT INTO finalisasi_laporan
    (sidang_id,litmas_id,status) VALUES (?,?,'SELESAI')`)
    .run(sidangDewasa, litDewasa).lastInsertRowid);
  dbFin.prepare(`INSERT INTO finalisasi_peserta
    (finalisasi_id,sidang_klien_id,klien_id,litmas_id,status)
    VALUES (?,?,?,?,'SELESAI')`)
    .run(finDewasa, pesertaDewasa, kidLama, litDewasa);
  const regFin = Number(dbFin.prepare(`INSERT INTO registrasi
    (klien_id,jenis_masuk,pemohon,tgl_diterima,tahap,finalisasi_id)
    VALUES (NULL,'SK_PB','Lapas Samaran',?,'DITERIMA',?)`)
    .run(hariIni, finDewasa).lastInsertRowid);
  const perbDewasa = Number(dbFin.prepare(`INSERT INTO perbaikan_data
    (jenis,status,alasan,data_json,nama,no_register)
    VALUES ('KLIEN','MENUNGGU','Uji scope 390',?,
      'Lama Samaran 390 Diperbarui','PB.SAMARAN390')`)
    .run(JSON.stringify({ nama: 'Lama Samaran 390 Diperbarui',
      kategori: 'Dewasa', no_register_lama: 'PB.SAMARAN390' }))
    .lastInsertRowid);
  dbFin.close();
  const ikatFinAnak = await api(sv.base, regAnak.cookie, 'PUT',
    `/api/registrasi/${regFin}`, { klien_id: kidAnak });
  const detailSidangAnak = await api(sv.base, regAnak.cookie, 'GET',
    `/api/sidang/${sidangDewasa}`);
  const perbListAnak = await api(sv.base, regAnak.cookie, 'GET',
    '/api/perbaikan');
  const perbDetailAnak = await api(sv.base, regAnak.cookie, 'GET',
    `/api/perbaikan/${perbDewasa}`);
  cek('review akhir: ikatan finalisasi beda klien, sidang, perbaikan lintas kategori tertutup',
    ikatFinAnak.status === 400
    && hitung('SELECT COUNT(*) c FROM registrasi WHERE id=? AND klien_id IS NULL',
      regFin) === 1
    && detailSidangAnak.ok
    && !(detailSidangAnak.json.items || detailSidangAnak.json.peserta || [])
      .some(x => Number(x.klien_id) === kidLama)
    && perbListAnak.ok
    && !perbListAnak.teks.includes('PB.SAMARAN390')
    && perbDetailAnak.status === 403,
    `${ikatFinAnak.status} ${detailSidangAnak.status} `
    + `${perbListAnak.status} ${perbDetailAnak.status} `
    + detailSidangAnak.teks.slice(0, 200));
  // ---------- review penutup: perbaikan/finalisasi/ganti ----------
  const dbTutup = new DatabaseSync(dbPath);
  dbTutup.exec('PRAGMA busy_timeout=10000');
  const litAnakTutup = Number(dbTutup.prepare(`INSERT INTO litmas
    (klien_id,jenis_litmas,tgl_permintaan,tgl_diterima,status)
    VALUES (?,'LITMAS_PB',?,?,'Selesai')`)
    .run(kidAnak, hariIni, hariIni).lastInsertRowid);
  const pesertaAnakTutup = Number(dbTutup.prepare(`INSERT INTO sidang_klien
    (sidang_id,litmas_id,klien_id,keputusan,jenis_usulan)
    VALUES (?,?,?,'Disetujui','PB')`)
    .run(sidangDewasa, litAnakTutup, kidAnak).lastInsertRowid);
  dbTutup.prepare(`INSERT INTO finalisasi_peserta
    (finalisasi_id,sidang_klien_id,klien_id,litmas_id,status)
    VALUES (?,?,?,?,'SELESAI')`)
    .run(finDewasa, pesertaAnakTutup, kidAnak, litAnakTutup);
  const perbAnakEdit = Number(dbTutup.prepare(`INSERT INTO perbaikan_data
    (jenis,status,alasan,data_json,nama,no_register)
    VALUES ('KEDUDUKAN','MENUNGGU','Uji tutup 390',?,
      'Anak Lama Samaran 390','')`)
    .run(JSON.stringify({ nama: 'Anak Lama Samaran 390',
      kategori: 'Anak', klien_id: kidAnak, kedudukan_id: 1 }))
    .lastInsertRowid);
  const perbAnakTerap = Number(dbTutup.prepare(`INSERT INTO perbaikan_data
    (jenis,status,alasan,data_json,nama,no_register)
    VALUES ('KEDUDUKAN','MENUNGGU','Uji tutup 390',?,
      'Anak Lama Samaran 390','')`)
    .run(JSON.stringify({ nama: 'Anak Lama Samaran 390',
      kategori: 'Anak', klien_id: kidLama, kedudukan_id: kedLama }))
    .lastInsertRowid);
  const kidAnak2 = Number(dbTutup.prepare(`INSERT INTO klien
    (no_registrasi,nama,tgl_lahir,jenis_kelamin,kategori,jenis_program,status)
    VALUES ('0399/AN/XII/2026','Anak Kedua Samaran 390','2012-01-01',
      'L','Anak','-','Aktif')`).run().lastInsertRowid);
  const dokDhAnak = Number(dbTutup.prepare(`INSERT INTO dokumen
    (klien_id,jenis,nama_file,nama_asli) VALUES (?,'SK','dh390.pdf','dh390.pdf')`)
    .run(kidAnak).lastInsertRowid);
  const regGanti = Number(dbTutup.prepare(`INSERT INTO registrasi
    (klien_id,jenis_masuk,pemohon,tgl_diterima,tahap,dasar_hukum_dokumen_id)
    VALUES (?,'SK_PB','Lapas Samaran',?,'DITERIMA',?)`)
    .run(kidAnak, hariIni, dokDhAnak).lastInsertRowid);
  dbTutup.close();
  const detailCampuran = await api(sv.base, regAnak.cookie, 'GET',
    `/api/sidang/${sidangDewasa}`);
  const pesertaFinTampil = (detailCampuran.json
    && detailCampuran.json.finalisasi
    && detailCampuran.json.finalisasi.peserta) || [];
  const putFinDewasa = await api(sv.base, regAnak.cookie, 'PUT',
    `/api/sidang/${sidangDewasa}/finalisasi`,
    { status: 'SELESAI', peserta_ids: [pesertaDewasa] });
  const fdUpload = new FormData();
  fdUpload.append('file', new Blob(['%PDF-1.4 samaran'],
    { type: 'application/pdf' }), 'final390.pdf');
  fdUpload.append('peserta_ids', JSON.stringify([pesertaDewasa]));
  const uploadFinDewasa = await fetch(
    `${sv.base}/api/sidang/${sidangDewasa}/finalisasi/upload`,
    { method: 'POST', headers: { Cookie: regAnak.cookie },
      body: fdUpload });
  const editPerbArahDewasa = await api(sv.base, regAnak.cookie, 'PUT',
    `/api/perbaikan/${perbAnakEdit}`, { data: { klien_id: kidLama } });
  const terapPerbDewasa = await api(sv.base, regAnak.cookie, 'POST',
    `/api/perbaikan/${perbAnakTerap}/selesaikan`, {});
  const gantiDokDh = await api(sv.base, regAnak.cookie, 'POST',
    `/api/registrasi/${regGanti}/ganti-klien`, { klien_id: kidAnak2 });
  const buatKlienRegFin = await api(sv.base, admin.cookie, 'POST',
    '/api/klien', { nama: 'Baru Ikat Fin Samaran 390',
      kategori: 'Dewasa', tgl_lahir: '1991-01-01',
      jenis_kelamin: 'L', registrasi_id: regFin });
  cek('review penutup: finalisasi campuran tersaring, perbaikan arah '
    + 'Dewasa, ganti klien dokumen dasar hukum, ikat finalisasi klien baru',
    detailCampuran.ok
    && pesertaFinTampil.length === 1
    && Number(pesertaFinTampil[0].klien_id) === kidAnak
    && putFinDewasa.status === 403
    && uploadFinDewasa.status === 403
    && editPerbArahDewasa.status === 403
    && terapPerbDewasa.status === 403
    && hitung("SELECT COUNT(*) c FROM perbaikan_data WHERE id=? AND status='MENUNGGU'",
      perbAnakTerap) === 1
    && gantiDokDh.ok
    && hitung(`SELECT COUNT(*) c FROM registrasi WHERE id=?
      AND klien_id=? AND dasar_hukum_dokumen_id IS NULL`,
      regGanti, kidAnak2) === 1
    && buatKlienRegFin.status >= 400
    && hitung("SELECT COUNT(*) c FROM klien WHERE nama='Baru Ikat Fin Samaran 390'") === 0,
    `${detailCampuran.status} fin=${pesertaFinTampil.length} `
    + `${putFinDewasa.status} ${uploadFinDewasa.status} `
    + `${editPerbArahDewasa.status} ${terapPerbDewasa.status} `
    + `${gantiDokDh.status} ${buatKlienRegFin.status} `
    + buatKlienRegFin.teks.slice(0, 160));
  // ---------- review penutup 2: hasil perbaikan + BA + respons ----------
  const dbTutup2 = new DatabaseSync(dbPath);
  dbTutup2.exec('PRAGMA busy_timeout=10000');
  dbTutup2.prepare("UPDATE sidang_tpp SET berita_acara='BA campuran samaran 390' WHERE id=?")
    .run(sidangDewasa);
  const perbKategoriKosong = Number(dbTutup2.prepare(`INSERT INTO perbaikan_data
    (jenis,status,alasan,data_json,nama,no_register)
    VALUES ('LITMAS','MENUNGGU','Uji tutup2 390',?,
      'Nama Baru Tutup2 390','')`)
    .run(JSON.stringify({ klien_nama: 'Nama Baru Tutup2 390',
      kategori: 'Anak', klien_kategori: null,
      jenis_litmas: 'PB' })).lastInsertRowid);
  dbTutup2.prepare(`UPDATE finalisasi_peserta
    SET tgl_kirim_srikandi=? WHERE sidang_klien_id=?`)
    .run(hariIni, pesertaAnakTutup);
  dbTutup2.prepare(`UPDATE finalisasi_laporan
    SET dokumen_id=?, nomor_surat_keluar='390/SRIKANDI'
    WHERE id=?`).run(dokDhAnak, finDewasa);
  dbTutup2.close();
  const terapKategoriKosong = await api(sv.base, regAnak.cookie, 'POST',
    `/api/perbaikan/${perbKategoriKosong}/selesaikan`, {});
  const jadwalAnak = await api(sv.base, regAnak.cookie, 'GET',
    '/api/sidang/jadwal');
  const barisJadwal = (jadwalAnak.json || [])
    .find(r => Number(r.id) === sidangDewasa);
  const rekapAnak = await api(sv.base, regAnak.cookie, 'GET',
    `/api/sidang/${sidangDewasa}/rekap-absensi-pk`);
  const bimkemasAnak = await login(sv.base,
    'kasubsi_bimkemas_anak', 'bimkemas123');
  const putFinAnak = await api(sv.base, bimkemasAnak.cookie, 'PUT',
    `/api/sidang/${sidangDewasa}/finalisasi`,
    { status: 'SELESAI', peserta_ids: [pesertaAnakTutup] });
  const pesertaRespons = (putFinAnak.json
    && putFinAnak.json.finalisasi
    && putFinAnak.json.finalisasi.peserta) || [];
  cek('review penutup 2: hasil perbaikan lintas kategori rollback, '
    + 'berita acara campuran tersembunyi, rekap jalan, respons finalisasi tersaring',
    terapKategoriKosong.status === 403
    && hitung("SELECT COUNT(*) c FROM klien WHERE nama='Nama Baru Tutup2 390'") === 0
    && jadwalAnak.ok && barisJadwal && !barisJadwal.berita_acara
    && rekapAnak.status === 200
    && !rekapAnak.teks.includes('BA campuran samaran 390')
    && putFinAnak.ok && pesertaRespons.length === 1
    && Number(pesertaRespons[0].klien_id) === kidAnak,
    `${terapKategoriKosong.status} ${jadwalAnak.status} `
    + `${rekapAnak.status} ${putFinAnak.status} `
    + `resp=${pesertaRespons.length} ` + putFinAnak.teks.slice(0, 160));
  // ---------- review penutup 3: metadata surat + upload sebagian ----------
  const dbTutup3 = new DatabaseSync(dbPath);
  dbTutup3.exec('PRAGMA busy_timeout=10000');
  const sidangDewasaSaja = Number(dbTutup3.prepare(`INSERT INTO sidang_tpp
    (no_sidang,tanggal) VALUES ('SIDANG-390-D',?)`).run(hariIni)
    .lastInsertRowid);
  dbTutup3.prepare(`INSERT INTO sidang_klien
    (sidang_id,litmas_id,klien_id,keputusan,jenis_usulan)
    VALUES (?,?,?,'Disetujui','PB')`)
    .run(sidangDewasaSaja, litDewasa, kidLama);
  dbTutup3.prepare(`INSERT INTO finalisasi_laporan
    (sidang_id,litmas_id,status,perihal,nomor_surat_keluar)
    VALUES (?,?,'SELESAI','Perihal Dewasa Samaran','390/D')`)
    .run(sidangDewasaSaja, litDewasa);
  const perbKlienKatDewasa = Number(dbTutup3.prepare(`INSERT INTO perbaikan_data
    (jenis,status,alasan,data_json,nama,no_register)
    VALUES ('LITMAS','MENUNGGU','Uji tutup3 390',?,
      'Anak Lama Samaran 390','')`)
    .run(JSON.stringify({ klien_nama: 'Anak Lama Samaran 390',
      klien_kategori: 'Dewasa', jenis_litmas: 'PB',
      penjamin_no_telp: '6281200000399' })).lastInsertRowid);
  dbTutup3.close();
  const detailDewasaSaja = await api(sv.base, regAnak.cookie, 'GET',
    `/api/sidang/${sidangDewasaSaja}`);
  const perbListTutup3 = await api(sv.base, regAnak.cookie, 'GET',
    '/api/perbaikan');
  const dokGlobalSebelum = hitung(
    'SELECT dokumen_id c FROM finalisasi_laporan WHERE id=?', finDewasa);
  const fdSebagian = new FormData();
  fdSebagian.append('file', new Blob(['%PDF-1.4 sebagian'],
    { type: 'application/pdf' }), 'sebagian390.pdf');
  fdSebagian.append('peserta_ids', JSON.stringify([pesertaAnakTutup]));
  const uploadSebagian = await fetch(
    `${sv.base}/api/sidang/${sidangDewasa}/finalisasi/upload`,
    { method: 'POST', headers: { Cookie: bimkemasAnak.cookie },
      body: fdSebagian });
  const fdKosong = new FormData();
  fdKosong.append('file', new Blob(['%PDF-1.4 kosong'],
    { type: 'application/pdf' }), 'kosong390.pdf');
  fdKosong.append('peserta_ids', JSON.stringify([]));
  const uploadKosong = await fetch(
    `${sv.base}/api/sidang/${sidangDewasa}/finalisasi/upload`,
    { method: 'POST', headers: { Cookie: bimkemasAnak.cookie },
      body: fdKosong });
  cek('review penutup 3: metadata surat seksi lain null, upload '
    + 'sebagian/kosong tidak menimpa baris bersama, klien_kategori scope baca',
    detailDewasaSaja.ok
    && !(detailDewasaSaja.json && detailDewasaSaja.json.finalisasi)
    && !detailDewasaSaja.teks.includes('Perihal Dewasa Samaran')
    && perbListTutup3.ok
    && !perbListTutup3.teks.includes('6281200000399')
    && uploadSebagian.status === 200
    && hitung('SELECT dokumen_id c FROM finalisasi_laporan WHERE id=?',
      finDewasa) === dokGlobalSebelum
    && uploadKosong.status === 400,
    `${detailDewasaSaja.status} ${perbListTutup3.status} `
    + `${uploadSebagian.status} ${uploadKosong.status} `
    + detailDewasaSaja.teks.slice(0, 160));
  // ---------- review penutup 4: gerbang keputusan upload ----------
  const dbTutup4 = new DatabaseSync(dbPath);
  dbTutup4.exec('PRAGMA busy_timeout=10000');
  const pesertaBelumPutus = Number(dbTutup4.prepare(`INSERT INTO sidang_klien
    (sidang_id,litmas_id,klien_id,keputusan,jenis_usulan)
    VALUES (?,?,?,'Diajukan','PB')`)
    .run(sidangDewasa, litAnakTutup, kidAnak).lastInsertRowid);
  dbTutup4.close();
  const fdBelum = new FormData();
  fdBelum.append('file', new Blob(['%PDF-1.4 belum'],
    { type: 'application/pdf' }), 'belum390.pdf');
  fdBelum.append('peserta_ids', JSON.stringify([pesertaBelumPutus]));
  const uploadBelum = await fetch(
    `${sv.base}/api/sidang/${sidangDewasa}/finalisasi/upload`,
    { method: 'POST', headers: { Cookie: bimkemasAnak.cookie },
      body: fdBelum });
  const fdBawaan = new FormData();
  fdBawaan.append('file', new Blob(['%PDF-1.4 bawaan'],
    { type: 'application/pdf' }), 'bawaan390.pdf');
  const uploadBawaanKosong = await fetch(
    `${sv.base}/api/sidang/${sidangDewasaSaja}/finalisasi/upload`,
    { method: 'POST', headers: { Cookie: bimkemasAnak.cookie },
      body: fdBawaan });
  cek('review penutup 4: upload peserta belum diputuskan + bawaan '
    + 'kosong ditolak, dokumen sebagian terikat peserta terpilih',
    uploadBelum.status === 400
    && [400, 403].includes(uploadBawaanKosong.status)
    && hitung(`SELECT COUNT(*) c FROM dokumen
      WHERE nama_asli='sebagian390.pdf' AND klien_id=?`, kidAnak) === 1,
    `${uploadBelum.status} ${uploadBawaanKosong.status}`);
  // ---------- review penutup 5: gabungan hak PK + tolak perbaikan ----------
  const dbTutup5 = new DatabaseSync(dbPath);
  dbTutup5.exec('PRAGMA busy_timeout=10000');
  dbTutup5.prepare('UPDATE litmas SET pk_id=? WHERE id=?')
    .run(operatorTambahan.id, litDewasa);
  dbTutup5.prepare(`UPDATE finalisasi_peserta
    SET tgl_kirim_srikandi=? WHERE sidang_klien_id=?`)
    .run(hariIni, pesertaDewasa);
  dbTutup5.close();
  const detailPkTam = await api(sv.base, operatorTambahan.cookie, 'GET',
    `/api/sidang/${sidangDewasa}`);
  const putFinPkTam = await api(sv.base, operatorTambahan.cookie, 'PUT',
    `/api/sidang/${sidangDewasa}/finalisasi`,
    { status: 'SELESAI', peserta_ids: [pesertaDewasa] });
  const tolakPerbDewasa = await api(sv.base, regAnak.cookie, 'POST',
    `/api/perbaikan/${perbAnakTerap}/tolak`, { alasan: 'Uji tolak 390' });
  cek('review penutup 5: PK peran tambahan caseload kategori lain '
    + 'tetap jalan, tolak perbaikan arah seksi lain 403',
    detailPkTam.ok
    && (detailPkTam.json.items || [])
      .some(x => Number(x.klien_id) === kidLama)
    && putFinPkTam.ok
    && tolakPerbDewasa.status === 403
    && hitung("SELECT COUNT(*) c FROM perbaikan_data WHERE id=? AND status='MENUNGGU'",
      perbAnakTerap) === 1,
    `${detailPkTam.status} ${putFinPkTam.status} `
    + `${tolakPerbDewasa.status} ` + putFinPkTam.teks.slice(0, 160));
  // ---------- review penutup 6: gabungan permukaan lain ----------
  const getFinPkTam = await api(sv.base, operatorTambahan.cookie, 'GET',
    `/api/sidang/${sidangDewasa}/finalisasi`);
  const daftarTugasPkTam = await api(sv.base, operatorTambahan.cookie,
    'GET', '/api/tugas');
  cek('review penutup 6: GET finalisasi gabungan PK peran tambahan',
    getFinPkTam.ok
    && !!(getFinPkTam.json && getFinPkTam.json.finalisasi)
    && ((getFinPkTam.json.finalisasi.peserta || [])
      .some(x => Number(x.klien_id) === kidLama)),
    `${getFinPkTam.status} ${daftarTugasPkTam.status} `
    + getFinPkTam.teks.slice(0, 160));
  const putFinAnakPkReg = await api(sv.base, operatorTambahan.cookie,
    'PUT', `/api/sidang/${sidangDewasa}/finalisasi`,
    { status: 'SELESAI', peserta_ids: [pesertaAnakTutup] });
  cek('review penutup 7: PK tambahan Registrasi tidak menulis '
    + 'finalisasi peserta kategori seksinya di sidang campuran',
    putFinAnakPkReg.status === 403,
    `${putFinAnakPkReg.status} ` + putFinAnakPkReg.teks.slice(0, 160));
  const dbTutup8 = new DatabaseSync(dbPath);
  dbTutup8.exec('PRAGMA busy_timeout=10000');
  dbTutup8.prepare(`INSERT INTO perbaikan_data
    (jenis,status,alasan,data_json,nama,no_register)
    VALUES ('KEDUDUKAN','MENUNGGU','Uji tutup8 390',?,
      'Salah Label Samaran 390','')`)
    .run(JSON.stringify({ nama: 'Salah Label Samaran 390',
      kategori: 'Anak', klien_id: kidLama }));
  dbTutup8.close();
  const finSebelum = hitung('SELECT COUNT(*) c FROM finalisasi_laporan');
  const putDraftKosong = await api(sv.base, bimkemasAnak.cookie,
    'PUT', `/api/sidang/${sidangDewasaSaja}/finalisasi`,
    { status: 'DRAFT_FINALISASI' });
  const perbSalahLabel = await api(sv.base, regAnak.cookie, 'GET',
    '/api/perbaikan');
  cek('review penutup 8: PUT finalisasi pilihan kosong tidak membuat '
    + 'baris, baris perbaikan salah label tidak terbaca seksi lain',
    [400, 403].includes(putDraftKosong.status)
    && hitung('SELECT COUNT(*) c FROM finalisasi_laporan') === finSebelum
    && perbSalahLabel.ok
    && !perbSalahLabel.teks.includes('Salah Label Samaran 390'),
    `${putDraftKosong.status} ${perbSalahLabel.status}`);
} finally {
  await sv.berhenti();
}
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
