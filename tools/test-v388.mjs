// Uji v3.88 — Pembimbingan Latihan Kerja Anak (pelatihan
// kerja pengganti denda UU SPPA 71(1)c/71(3)/78; lama
// dihitung sejak diregistrasikan di Bapas, keputusan
// Fayhsa). Sandbox DB sementara, data karangan, tanpa
// Playwright. Jalankan: node tools/test-v388.mjs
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
const server = readFileSync('server.js', 'utf8');
const requireCjs = createRequire(import.meta.url);
const matriks = requireCjs(path.resolve('lib/assign-layanan-lampiran.js'));
const statusKal = requireCjs(path.resolve('lib/status-kalender.js'));
const JENIS = 'Pembimbingan Latihan Kerja Anak';
const LABEL = 'Aktif Bimbingan — Latihan Kerja';

console.log('== Sintaks + versi + modul satu sumber ==');
for (const p of ['server.js', 'public/app.js',
  'lib/assign-layanan-lampiran.js', 'lib/status-kalender.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' });
    cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.88 satu sumber',
  app.includes("const APP_VERSION = 'v3.88';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
const wajib = matriks.lampiranWajibLayanan(JENIS);
cek('matriks kelompok latihan_kerja_anak + label putusan',
  wajib && wajib.kelompok === 'latihan_kerja_anak'
  && wajib.lampiran === 'Putusan pengadilan pidana pelatihan kerja anak'
  && matriks.kelompokLampiranLayanan('Pembimbingan LATIHAN_KERJA',
    'LATIHAN_KERJA') === 'latihan_kerja_anak'
  && matriks.kelompokLampiranLayanan('Pembimbingan PB') === 'pembimbingan'
  && app.includes("'Putusan pengadilan pidana pelatihan kerja anak'"),
  JSON.stringify(wajib));
cek('status-kalender: program pasca+pembimbingan + label latihan',
  statusKal.PROGRAM_PASCA.includes('LATIHAN_KERJA')
  && statusKal.PROGRAM_PEMBIMBINGAN.includes('LATIHAN_KERJA')
  && statusKal.labelKeaktifanProgram('aktif', 'LATIHAN_KERJA') === LABEL
  && statusKal.labelKeaktifanProgram('aktif', 'PB') === 'Aktif Bimbingan'
  && statusKal.labelKeaktifanProgram('berakhir', 'LATIHAN_KERJA')
    === 'Berakhir — Arsip'
  && statusKal.episodePembimbingan(
    { jenis: 'Pembimbingan', program: 'LATIHAN_KERJA' }) === true);
cek('UI wizard: pilihan layanan + field latihan + selesai turunan',
  app.includes("'Pembimbingan Latihan Kerja Anak': 'LATIHAN_KERJA'")
  && app.includes('Tanggal registrasi / mulai latihan kerja')
  && app.includes('Lama latihan kerja (bulan, 3–12)')
  && app.includes('Tanggal selesai turunan')
  && app.includes('latihanKerjaSectionHTML')
  && app.includes('Catat Sesi / Absensi'));
cek('dokumen paket + glosarium menyebut latihan kerja anak',
  readFileSync('docs/paket/v3.88-pembimbingan-latihan-kerja-anak.md', 'utf8')
    .includes('sejak diregistrasikan di Bapas')
  && readFileSync('GLOSSARY.md', 'utf8').includes('Latihan Kerja Anak')
  && readFileSync('AGENTS.md', 'utf8').includes('LATIHAN_KERJA')
  && readFileSync('AGENTS-arsip-riwayat.md', 'utf8')
    .includes('## Definisi v3.88'));

// ---------- sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v388-'));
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
let portBerikut = 35388 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v388-dummy', NODE_ENV: 'test',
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
async function unggah(base, cookie, klienId, jenis) {
  const fd = new FormData();
  fd.append('file', new Blob(['%PDF-1.4 dummy uji v388'],
    { type: 'application/pdf' }), 'putusan-dummy.pdf');
  if (jenis) fd.append('jenis_layanan', jenis);
  const r = await fetch(`${base}/api/klien/${klienId}/dokumen-usulan`,
    { method: 'POST', headers: { Cookie: cookie }, body: fd });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}
function tambahBulan(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1 + n, 1));
  const akhir = new Date(Date.UTC(t.getUTCFullYear(),
    t.getUTCMonth() + 1, 0)).getUTCDate();
  t.setUTCDate(Math.min(d, akhir));
  return t.toISOString().slice(0, 10);
}
function geserHari(iso, n) {
  const t = new Date(iso + 'T00:00:00Z');
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
}

console.log('== Sandbox perilaku latihan kerja anak ==');
const dir = buatSandbox();
let sv = await jalankanServer(dir);
try {
  const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
  const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
  cek('login Registrasi + PK sandbox', reg.ok && pk.ok && reg.id && pk.id);
  const hariIni = new Date().toLocaleDateString('en-CA',
    { timeZone: 'Asia/Jakarta' });
  const dbPath = path.join(dir, 'data', 'monalisa.db');
  const baca = (fn) => { const d = new DatabaseSync(dbPath,
    { readOnly: true }); try { return fn(d); } finally { d.close(); } };
  const hitung = (sql, ...a) => baca(d => d.prepare(sql).get(...a).c);
  cek('kolom episode latihan + catatan sesi ada sesudah start',
    baca(d => d.prepare('PRAGMA table_info(kedudukan_hukum)').all()
      .some(c => c.name === 'lama_latihan_bulan'))
    && baca(d => d.prepare('PRAGMA table_info(catatan_bimbingan)').all()
      .some(c => c.name === 'jenis_catatan')));

  const dbUji = new DatabaseSync(dbPath);
  dbUji.exec('PRAGMA busy_timeout=10000');
  // PK lain (salinan hash seed) untuk uji scope caseload.
  const hashPk = dbUji.prepare(
    'SELECT password_hash FROM users WHERE id=?').get(pk.id).password_hash;
  dbUji.prepare(`INSERT INTO users (username,password_hash,nama,peran,
      seksi,jabatan_fungsional) VALUES ('pk_lain388',?,
      'PK Lain Samaran 388','PK','BKA','PK_MUDA')`).run(hashPk);
  let urut = 0;
  const buatKlien = (kategori = 'Anak') => {
    urut++;
    return Number(dbUji.prepare(`INSERT INTO klien
      (no_registrasi,nama,tempat_lahir,tgl_lahir,jenis_kelamin,
       kategori,agama,jenis_program,pasal,status,alamat)
      VALUES (?,?, 'Kota Samaran','2010-01-01','L',?,'Islam','-',
       '363','Aktif','Jl. Samaran No. 8')`)
      .run(`0388${urut}/AN/XII/2026`, `Anak Samaran 388-${urut}`,
        kategori).lastInsertRowid);
  };
  const buatRegistrasiPutusan = (klienId) => Number(dbUji.prepare(
    `INSERT INTO registrasi (klien_id,jenis_masuk,pemohon,
       tgl_diterima,tahap) VALUES (?,'PENYERAHAN_PUTUSAN',
       'PN Samaran',?,'DITERIMA')`)
    .run(klienId, hariIni).lastInsertRowid);
  const payloadLatihan = (regId, ekstra = {}) => ({
    registrasi_id: regId, tahap: 'PASCA_AJUDIKASI',
    jenis_layanan: JENIS, program: 'LATIHAN_KERJA',
    tgl_mulai: hariIni, no_putusan: '123/Pid.Sus-Anak/2026/PN Samaran',
    tgl_putusan: geserHari(hariIni, -30),
    pengadilan_putusan: 'PN Jakarta Barat', pasal: '363',
    lama_latihan_bulan: 4, bidang_keterampilan: 'Pertukangan kayu',
    ...ekstra });

  // 1) Tanpa lampiran: ditolak, nol episode/tugas.
  const kid1 = buatKlien();
  const reg1 = buatRegistrasiPutusan(kid1);
  const tolak = await api(sv.base, reg.cookie, 'POST',
    `/api/klien/${kid1}/layanan`, payloadLatihan(reg1));
  cek('assign tanpa lampiran putusan ditolak menyebut lampirannya',
    tolak.status === 400
    && tolak.teks.includes('Putusan pengadilan pidana pelatihan kerja anak')
    && tolak.teks.includes('tidak bisa disimpan sampai lampiran lengkap'),
    `${tolak.status} ${tolak.teks.slice(0, 220)}`);
  cek('penolakan nol episode/tugas',
    hitung('SELECT COUNT(*) c FROM kedudukan_hukum WHERE klien_id=?', kid1) === 0
    && hitung('SELECT COUNT(*) c FROM tugas_pk WHERE klien_id=?', kid1) === 0);

  // 2) Klien Dewasa ditolak 400.
  const kidDewasa = buatKlien('Dewasa');
  const regDewasa = buatRegistrasiPutusan(kidDewasa);
  const upDewasa = await unggah(sv.base, reg.cookie, kidDewasa, JENIS);
  const tolakDewasa = await api(sv.base, reg.cookie, 'POST',
    `/api/klien/${kidDewasa}/layanan`,
    payloadLatihan(regDewasa, { dokumen_usulan_id: upDewasa.json.id }));
  cek('klien Dewasa ditolak server 400',
    tolakDewasa.status === 400 && /hanya untuk klien Anak/.test(tolakDewasa.teks)
    && hitung('SELECT COUNT(*) c FROM kedudukan_hukum WHERE klien_id=?',
      kidDewasa) === 0,
    `${tolakDewasa.status} ${tolakDewasa.teks.slice(0, 220)}`);

  // 3) Lama <3 / >12 / bukan bilangan ditolak.
  const up1 = await unggah(sv.base, reg.cookie, kid1, JENIS);
  cek('unggahan putusan mencatat kelompok latihan_kerja_anak',
    up1.ok && up1.json.kelompok_lampiran === 'latihan_kerja_anak',
    `${up1.status} ${up1.teks.slice(0, 200)}`);
  for (const lama of [2, 13, 4.5]) {
    const r = await api(sv.base, reg.cookie, 'POST',
      `/api/klien/${kid1}/layanan`,
      payloadLatihan(reg1, { lama_latihan_bulan: lama,
        dokumen_usulan_id: up1.json.id }));
    cek(`lama ${lama} bulan ditolak 400`, r.status === 400
      && /3–12 bulan/.test(r.teks), `${r.status} ${r.teks.slice(0, 180)}`);
  }
  const kurangBidang = await api(sv.base, reg.cookie, 'POST',
    `/api/klien/${kid1}/layanan`,
    payloadLatihan(reg1, { bidang_keterampilan: '',
      dokumen_usulan_id: up1.json.id }));
  cek('bidang keterampilan kosong ditolak 400',
    kurangBidang.status === 400
    && /bidang keterampilan/.test(kurangBidang.teks));

  // 4) Assign benar lama 4: episode + selesai persis +4 bulan.
  const lolos = await api(sv.base, reg.cookie, 'POST',
    `/api/klien/${kid1}/layanan`,
    payloadLatihan(reg1, { dokumen_usulan_id: up1.json.id }));
  const selesaiHarus = tambahBulan(hariIni, 4);
  cek('assign benar lahir episode + tanggal selesai registrasi+4 bulan',
    lolos.ok && lolos.json.kedudukan_id
    && lolos.json.tgl_selesai_latihan === selesaiHarus,
    `${lolos.status} ${lolos.teks.slice(0, 260)} harus ${selesaiHarus}`);
  const ked1 = baca(d => d.prepare(
    'SELECT * FROM kedudukan_hukum WHERE id=?')
    .get(lolos.json.kedudukan_id));
  cek('episode: program/jenis/lama/tempat bawaan/bidang/pengadilan',
    ked1.program === 'LATIHAN_KERJA' && ked1.jenis === 'Pembimbingan'
    && ked1.lama_latihan_bulan === 4
    && ked1.tempat_latihan_kerja === 'Bapas Kelas I Jakarta Barat'
    && ked1.bidang_keterampilan === 'Pertukangan kayu'
    && ked1.pengadilan_putusan === 'PN Jakarta Barat'
    && ked1.tgl_mulai === hariIni && ked1.tgl_akhir === selesaiHarus,
    JSON.stringify(ked1).slice(0, 300));
  const regRow1 = baca(d => d.prepare(
    'SELECT * FROM registrasi WHERE id=?').get(reg1));
  cek('dasar hukum registrasi = Putusan Hakim dari field assign',
    regRow1.dasar_hukum_jenis === 'PUTUSAN_HAKIM'
    && regRow1.dasar_hukum_nomor === '123/Pid.Sus-Anak/2026/PN Samaran'
    && regRow1.dasar_hukum_penerbit === 'PN Jakarta Barat'
    && Number(regRow1.kedudukan_id) === Number(lolos.json.kedudukan_id));

  // 5) Penunjukan PK: tugas lahir, registrasi selesai.
  const selesai = await api(sv.base, reg.cookie, 'POST',
    `/api/registrasi/${reg1}/selesaikan-wizard`, {
      penunjukan: { pk_id: pk.id, klien_id: kid1,
        registrasi_id: reg1, kedudukan_id: lolos.json.kedudukan_id,
        jenis_tugas: 'Mulai ' + JENIS } });
  cek('penunjukan PK lahir tugas + registrasi SELESAI',
    selesai.ok
    && hitung(`SELECT COUNT(*) c FROM tugas_pk
      WHERE klien_id=? AND pk_id=?`, kid1, pk.id) >= 1
    && baca(d => d.prepare('SELECT tahap FROM registrasi WHERE id=?')
      .get(reg1).tahap) === 'SELESAI',
    `${selesai.status} ${selesai.teks.slice(0, 220)}`);

  // 6) Status + label Profil/Daftar/Beranda.
  const profil1 = await api(sv.base, pk.cookie, 'GET', `/api/klien/${kid1}`);
  cek('Profil: Aktif Bimbingan + label Latihan Kerja',
    profil1.ok && profil1.json.keaktifan === 'aktif'
    && profil1.json.keaktifan_label === LABEL
    && profil1.json.bebas_murni !== 1,
    `${profil1.json && profil1.json.keaktifan} ${profil1.json && profil1.json.keaktifan_label}`);
  const daftar = await api(sv.base, pk.cookie, 'GET',
    '/api/klien?keaktifan=aktif&limit=100');
  const barisDaftar = daftar.json
    && (daftar.json.rows || daftar.json).find?.(r => Number(r.id) === kid1);
  cek('Daftar Klien caseload PK memuat + label latihan',
    !!barisDaftar && barisDaftar.keaktifan_label === LABEL,
    `${daftar.status} ${JSON.stringify(barisDaftar || {}).slice(0, 220)}`);
  const dash = await api(sv.base, pk.cookie, 'GET', '/api/dashboard');
  cek('Beranda menghitung klien latihan sebagai Aktif Bimbingan',
    dash.ok && Number(dash.json.klienAktif) >= 1,
    `${dash.status} aktif=${dash.json && dash.json.klienAktif}`);

  // 7) Surat Perintah picker PK pemilik memuat tugas latihan.
  const sp = await api(sv.base, pk.cookie, 'GET', '/api/surat-perintah');
  const tugasSp = sp.json && (sp.json.tugas_sprint || [])
    .find(t => Number(t.klien_id) === kid1);
  cek('picker Surat Perintah PK memuat tugas latihan kerja',
    !!tugasSp && tugasSp.layanan_label === JENIS,
    `${sp.status} ${JSON.stringify(tugasSp || {}).slice(0, 220)}`);

  // 8) Catat sesi Hadir + Tidak Hadir + evaluasi; PK lain ditolak.
  const sesi1 = await api(sv.base, pk.cookie, 'POST',
    '/api/catatan-bimbingan', { klien_id: kid1, tanggal: hariIni,
      catatan: 'Sesi pertama: pengenalan alat pertukangan.',
      jenis_catatan: 'LATIHAN_KERJA_SESI', kehadiran: 'Hadir' });
  const sesi2 = await api(sv.base, pk.cookie, 'POST',
    '/api/catatan-bimbingan', { klien_id: kid1, tanggal: hariIni,
      catatan: 'Tidak hadir: sakit, keterangan orang tua.',
      jenis_catatan: 'LATIHAN_KERJA_SESI', kehadiran: 'Tidak Hadir' });
  const sesiTanpaHadir = await api(sv.base, pk.cookie, 'POST',
    '/api/catatan-bimbingan', { klien_id: kid1, tanggal: hariIni,
      catatan: 'Tanpa kehadiran.', jenis_catatan: 'LATIHAN_KERJA_SESI' });
  cek('sesi Hadir + Tidak Hadir tercatat, tanpa kehadiran ditolak',
    sesi1.ok && sesi2.ok && sesiTanpaHadir.status === 400
    && hitung(`SELECT COUNT(*) c FROM catatan_bimbingan
      WHERE klien_id=? AND jenis_catatan='LATIHAN_KERJA_SESI'`, kid1) === 2,
    `${sesi1.status} ${sesi2.status} ${sesiTanpaHadir.status}`);
  const pkLain = await login(sv.base, 'pk_lain388', 'fayhsa123');
  const sesiPkLain = await api(sv.base, pkLain.cookie, 'POST',
    '/api/catatan-bimbingan', { klien_id: kid1, tanggal: hariIni,
      catatan: 'PK lain mencoba mencatat.',
      jenis_catatan: 'LATIHAN_KERJA_SESI', kehadiran: 'Hadir' });
  cek('PK lain di luar caseload ditolak mencatat sesi',
    pkLain.ok && sesiPkLain.status === 403,
    `${pkLain.status} ${sesiPkLain.status} ${sesiPkLain.teks.slice(0, 160)}`);
  const profilSesi = await api(sv.base, pk.cookie, 'GET', `/api/klien/${kid1}`);
  cek('Profil membawa sesi latihan berlabel kehadiran',
    (profilSesi.json.catatan_bimbingan || []).filter(c =>
      c.jenis_catatan === 'LATIHAN_KERJA_SESI').length === 2);

  // 9) H-7: klien kedua selesai dalam 5 hari.
  const kid2 = buatKlien();
  const reg2 = buatRegistrasiPutusan(kid2);
  const mulai2 = geserHari(tambahBulan(hariIni, -3), 5);
  const up2 = await unggah(sv.base, reg.cookie, kid2, JENIS);
  const assign2 = await api(sv.base, reg.cookie, 'POST',
    `/api/klien/${kid2}/layanan`,
    payloadLatihan(reg2, { tgl_mulai: mulai2, lama_latihan_bulan: 3,
      tempat_latihan_kerja: 'BLK Samaran',
      dokumen_usulan_id: up2.json.id }));
  await api(sv.base, reg.cookie, 'POST',
    `/api/registrasi/${reg2}/selesaikan-wizard`, {
      penunjukan: { pk_id: pk.id, klien_id: kid2,
        registrasi_id: reg2, kedudukan_id: assign2.json.kedudukan_id,
        jenis_tugas: 'Mulai ' + JENIS } });
  const dash2 = await api(sv.base, pk.cookie, 'GET', '/api/dashboard');
  const agenda = await api(sv.base, pk.cookie, 'GET', '/api/agenda');
  cek('H-7 pengakhiran muncul (Beranda hitungan + Agenda baris)',
    assign2.ok && Number(dash2.json.pengakhiranH7) >= 1
    && agenda.teks.includes('Anak Samaran 388-'),
    `h7=${dash2.json && dash2.json.pengakhiranH7} agenda=${agenda.status}`);

  // 10) Ubah Assign pindah ke latihan tanpa lampiran ditolak.
  const kid3 = buatKlien();
  const up3 = await unggah(sv.base, reg.cookie, kid3,
    'Pendampingan Kepolisian');
  const assign3 = await api(sv.base, reg.cookie, 'POST',
    `/api/klien/${kid3}/layanan`,
    { jenis_layanan: 'Pendampingan Kepolisian',
      asal_permintaan: 'Polres Samaran', tgl_mulai: hariIni,
      dokumen_usulan_id: up3.json.id });
  const reg3 = buatRegistrasiPutusan(kid3);
  const ubahTolak = await api(sv.base, reg.cookie, 'PUT',
    `/api/klien/${kid3}/layanan/${assign3.json.kedudukan_id}`,
    payloadLatihan(reg3));
  cek('ubah assign ke latihan tanpa lampiran putusan ditolak',
    ubahTolak.status === 400
    && ubahTolak.teks.includes('Putusan pengadilan pidana pelatihan kerja anak'),
    `${ubahTolak.status} ${ubahTolak.teks.slice(0, 220)}`);
  const up3b = await unggah(sv.base, reg.cookie, kid3, JENIS);
  const ubahLolos = await api(sv.base, reg.cookie, 'PUT',
    `/api/klien/${kid3}/layanan/${assign3.json.kedudukan_id}`,
    payloadLatihan(reg3, { dokumen_usulan_id: up3b.json.id }));
  cek('ubah assign ke latihan dengan lampiran putusan lolos',
    ubahLolos.ok
    && baca(d => d.prepare(`SELECT program FROM kedudukan_hukum
      WHERE id=?`).get(assign3.json.kedudukan_id).program)
      === 'LATIHAN_KERJA',
    `${ubahLolos.status} ${ubahLolos.teks.slice(0, 220)}`);

  // 11) Evaluasi akhir + pengakhiran satu pintu -> Berakhir.
  const evaluasi = await api(sv.base, pk.cookie, 'POST',
    '/api/catatan-bimbingan', { klien_id: kid2, tanggal: hariIni,
      catatan: 'Evaluasi akhir: keterampilan dasar tercapai.',
      jenis_catatan: 'LATIHAN_KERJA_EVALUASI_AKHIR' });
  const akhir = await api(sv.base, pk.cookie, 'POST',
    `/api/klien/${kid2}/pengakhiran`,
    { alasan: 'Selesai', catatan: 'Latihan kerja selesai.' });
  const profilAkhir = await api(sv.base, pk.cookie, 'GET',
    `/api/klien/${kid2}`);
  cek('evaluasi akhir tercatat + pengakhiran -> Berakhir — Arsip',
    evaluasi.ok && akhir.ok
    && profilAkhir.json.keaktifan === 'berakhir'
    && profilAkhir.json.keaktifan_label === 'Berakhir — Arsip',
    `${evaluasi.status} ${akhir.status} ${profilAkhir.json && profilAkhir.json.keaktifan}`);

  // 12) Selesai lewat + pengakhiran terlambat tetap bisa.
  const kid4 = buatKlien();
  const reg4 = buatRegistrasiPutusan(kid4);
  const mulai4 = tambahBulan(hariIni, -5);
  const up4 = await unggah(sv.base, reg.cookie, kid4, JENIS);
  const assign4 = await api(sv.base, reg.cookie, 'POST',
    `/api/klien/${kid4}/layanan`,
    payloadLatihan(reg4, { tgl_mulai: mulai4, lama_latihan_bulan: 3,
      dokumen_usulan_id: up4.json.id }));
  await api(sv.base, reg.cookie, 'POST',
    `/api/registrasi/${reg4}/selesaikan-wizard`, {
      penunjukan: { pk_id: pk.id, klien_id: kid4,
        registrasi_id: reg4, kedudukan_id: assign4.json.kedudukan_id,
        jenis_tugas: 'Mulai ' + JENIS } });
  const akhirTelat = await api(sv.base, pk.cookie, 'POST',
    `/api/klien/${kid4}/pengakhiran`,
    { alasan: 'Selesai', catatan: 'Pengakhiran terlambat dicatat.' });
  const profil4 = await api(sv.base, pk.cookie, 'GET', `/api/klien/${kid4}`);
  cek('sesudah tanggal selesai pengakhiran terlambat -> Berakhir',
    assign4.ok && akhirTelat.ok
    && profil4.json.keaktifan === 'berakhir',
    `${assign4.status} ${akhirTelat.status} ${akhirTelat.teks.slice(0, 180)}`);

  dbUji.close();
  // 13) Upgrade DB lama: kolom v3.88 dibuang, restart, kembali.
  const totalKed = hitung('SELECT COUNT(*) c FROM kedudukan_hukum');
  await sv.berhenti();
  const dbLama = new DatabaseSync(dbPath);
  dbLama.exec(`ALTER TABLE kedudukan_hukum DROP COLUMN lama_latihan_bulan;
    ALTER TABLE kedudukan_hukum DROP COLUMN tempat_latihan_kerja;
    ALTER TABLE kedudukan_hukum DROP COLUMN bidang_keterampilan;
    ALTER TABLE kedudukan_hukum DROP COLUMN pengadilan_putusan;
    ALTER TABLE catatan_bimbingan DROP COLUMN jenis_catatan;
    ALTER TABLE catatan_bimbingan DROP COLUMN kehadiran;
    ALTER TABLE catatan_bimbingan DROP COLUMN kedudukan_id;`);
  dbLama.close();
  sv = await jalankanServer(dir);
  const regBaru = await login(sv.base, 'kasubsi_reg', 'reg123');
  cek('upgrade DB lama: kolom v3.88 kembali, episode lama utuh',
    regBaru.ok
    && baca(d => d.prepare('PRAGMA table_info(kedudukan_hukum)').all()
      .some(c => c.name === 'lama_latihan_bulan'))
    && baca(d => d.prepare('PRAGMA table_info(catatan_bimbingan)').all()
      .some(c => c.name === 'jenis_catatan'))
    && hitung('SELECT COUNT(*) c FROM kedudukan_hukum') === totalKed);
} finally {
  await sv.berhenti();
}

console.log(`\nHasil v3.88: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
