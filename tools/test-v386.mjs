// Uji v3.86 — Assign Layanan lampiran pertama tahap 1
// (Fayhsa 27 Des 2026 17.37 WIB "Tidak bisa simpan sampai
// lengkap"). Perilaku server di sandbox dummy: tiap kelompok
// tanpa lampiran wajib ditolak menyebut lampirannya, dengan
// lampiran kelompoknya lolos, lampiran kelompok lain tidak
// menggantikan, penolakan nol episode/Litmas/tugas/antrean
// setengah jadi, jalur lama sah tetap jalan. Tanpa
// Playwright. Jalankan: node tools/test-v386.mjs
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
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const requireCjs = createRequire(import.meta.url);
const matriks = requireCjs(path.resolve('lib/assign-layanan-lampiran.js'));

console.log('== Sintaks + versi + matriks ==');
for (const p of ['server.js', 'public/app.js',
  'lib/assign-layanan-lampiran.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' });
    cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.86 satu sumber',
  app.includes("const APP_VERSION = 'v3.86';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('prinsip kewajiban Registrasi tuntas di spec + AGENTS + pesan',
  readFileSync('docs/paket/v3.86-assign-layanan-lampiran-pertama.md', 'utf8')
    .includes('Kewajiban kasubsie')
  && agents.includes('tidak dilempar setengah jadi ke')
  && matriks.pesanLampiranKurang('Litmas PB')
    .includes('wajib dituntaskan Kasubsi Registrasi/operator register'));
cek('definisi v3.86 di arsip + aturan hidup AGENTS',
  arsip.includes('## Definisi v3.86')
  && agents.includes('Tidak bisa simpan')
  && agents.includes('lib/assign-layanan-lampiran.js'));
const KELOMPOK = [
  ['Litmas Diversi', 'litmas_anak', 'Surat permintaan Litmas dari APH/pengadilan'],
  ['Litmas PB', 'litmas_pasca', 'Surat usulan/permintaan Litmas dari Lapas/Rutan/LPKA'],
  ['Pembimbingan PB', 'pembimbingan', 'SK reintegrasi/penetapan yang menjadi dasar pembimbingan'],
  ['Pendampingan Kepolisian', 'pendampingan', 'Surat permintaan pendampingan'],
  ['Pidana Kerja Sosial', 'kerja_sosial', 'Putusan/penetapan hakim pidana kerja sosial'],
  ['Pidana Pengawasan', 'pengawasan', 'Putusan/penetapan hakim pidana pengawasan'],
  ['After Care', 'after_care', 'SK Kepala Bapas (After Care)'],
];
for (const [jenis, kelompok, label] of KELOMPOK) {
  const w = matriks.lampiranWajibLayanan(jenis);
  cek(`matriks ${jenis} -> ${kelompok}`,
    w && w.kelompok === kelompok && w.lampiran === label
    && app.includes(`'${label}'`),
    JSON.stringify(w));
}
cek('alias lama + tidak dikenal jujur null',
  matriks.kelompokLampiranLayanan('Program Integrasi CB') === 'pembimbingan'
  && matriks.kelompokLampiranLayanan('Pengawasan') === 'pengawasan'
  && matriks.lampiranWajibLayanan('Layanan Karangan') === null
  && /tidak bisa disimpan sampai lampiran lengkap/.test(
    matriks.pesanLampiranKurang('Litmas PB')));

console.log('== UI lampiran pertama + field tersaring (statik) ==');
const segStep3 = app.slice(app.indexOf('function regWizStep3HTML()'),
  app.indexOf('// ---------- v3.03'));
cek('kotak lampiran sebelum perkara/program + label kelompok',
  segStep3.indexOf('regWizLampiranPertamaHTML(jenis)') >= 0
  && segStep3.indexOf('regWizLampiranPertamaHTML(jenis)')
    < segStep3.indexOf('3. Perkara')
  && app.includes('Lampiran pertama — wajib lengkap')
  && app.includes('tidak ada antrean setengah jadi'));
cek('tahapan pidana hanya Litmas Pasca/Pembimbingan, 2/3 manual',
  segStep3.includes("['litmas_pasca', 'pembimbingan'].includes(kelompokLampiranAssign(jenis))")
  && segStep3.includes('2/3 Masa Pidana (manual dari surat Lapas)'));
cek('field tersembunyi tidak dikirim + unggah menyebut jenis',
  app.includes("perkaraLayananBody('wLayanan', f.perkara || {}, kelompokLampiranAssign(jenis))")
  && app.includes("fd.append('jenis_layanan', jenis)")
  && app.includes('regWizResetLampiranV386()'));
cek('clue v3.03 utuh: klik Pakai, tidak menimpa, tidak disimpan',
  app.includes('clue tidak mengisi sendiri, klik Pakai')
  && server.includes('hasil bacaan tidak disimpan di')
  && server.includes("app.post('/api/registrasi/baca-dokumen-usulan'"));

// ---------- sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v386-'));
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
let portBerikut = 35386 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'dummy-uji-v386', NODE_ENV: 'test',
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
  fd.append('file', new Blob(['%PDF-1.4 dummy uji v386'],
    { type: 'application/pdf' }), 'lampiran-dummy.pdf');
  if (jenis) fd.append('jenis_layanan', jenis);
  const r = await fetch(`${base}/api/klien/${klienId}/dokumen-usulan`,
    { method: 'POST', headers: { Cookie: cookie }, body: fd });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}

console.log('== Sandbox perilaku gerbang lampiran ==');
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
  cek('kolom kelompok_lampiran ada sesudah start',
    baca(d => d.prepare('PRAGMA table_info(dokumen)').all()
      .some(c => c.name === 'kelompok_lampiran')));

  const dbUji = new DatabaseSync(dbPath);
  dbUji.exec('PRAGMA busy_timeout=10000');
  let urut = 0;
  const buatKlien = (kategori = 'Dewasa') => {
    urut++;
    return Number(dbUji.prepare(`INSERT INTO klien
      (no_registrasi,nama,tempat_lahir,tgl_lahir,jenis_kelamin,
       kategori,agama,jenis_program,pasal,asal,lama_pidana,
       tgl_mulai,tgl_akhir,pk_id,status,alamat)
      VALUES (?,?, 'Kota Samaran','1990-01-01','L',?,'Islam','PB',
       '114','Lapas Samaran','-',?, '2027-12-22',?,'Aktif',
       'Jl. Samaran No. 5')`)
      .run(`0386${urut}/DW/XII/2026`, `Klien Samaran 386-${urut}`,
        kategori, hariIni, pk.id).lastInsertRowid);
  };
  const buatRegistrasiSK = (klienId) => Number(dbUji.prepare(
    `INSERT INTO registrasi (klien_id,jenis_masuk,pemohon,
       tgl_diterima,tahap,dasar_hukum_jenis,dasar_hukum_nomor,
       dasar_hukum_tanggal,dasar_hukum_penerbit)
     VALUES (?,'SK_PB','Lapas Samaran',?,'DITERIMA','SK_PB',
       'SK-DUMMY-386',?,'Kementerian Imigrasi dan Pemasyarakatan')`)
    .run(klienId, hariIni, hariIni).lastInsertRowid);
  const KASUS = [
    ['Litmas Diversi', 'Anak', { pemohon: 'Polres Samaran' }],
    ['Litmas PB', 'Dewasa', { pemohon: 'Lapas Samaran' }],
    ['Pembimbingan PB', 'Dewasa',
      { tgl_ekspirasi: '2027-12-22' }, true],
    ['Pendampingan Kepolisian', 'Dewasa',
      { asal_permintaan: 'Polres Samaran' }],
    ['Pidana Kerja Sosial', 'Dewasa',
      { total_jam_kerja_sosial: 120 }],
    ['After Care', 'Dewasa',
      { no_sk_kepala: 'SK-386/2026',
        tgl_akhir_after_care: '2027-05-27' }],
  ];
  for (const [jenis, kategori, ekstra, perluSK] of KASUS) {
    const kid = buatKlien(kategori);
    const regId = perluSK ? buatRegistrasiSK(kid) : null;
    const payload = { jenis_layanan: jenis, tgl_mulai: hariIni,
      ...(regId ? { registrasi_id: regId } : {}), ...ekstra };
    const sebelum = {
      ked: hitung('SELECT COUNT(*) c FROM kedudukan_hukum WHERE klien_id=?', kid),
      lit: hitung('SELECT COUNT(*) c FROM litmas WHERE klien_id=?', kid),
      tgs: hitung('SELECT COUNT(*) c FROM tugas_pk WHERE klien_id=?', kid),
    };
    const tolak = await api(sv.base, reg.cookie, 'POST',
      `/api/klien/${kid}/layanan`, payload);
    const label = matriks.lampiranWajibLayanan(jenis).lampiran;
    cek(`${jenis} tanpa lampiran ditolak server menyebut lampirannya`,
      tolak.status === 400 && tolak.teks.includes(label)
      && tolak.teks.includes('tidak bisa disimpan sampai lampiran lengkap'),
      `${tolak.status} ${tolak.teks.slice(0, 220)}`);
    cek(`${jenis} penolakan nol episode/Litmas/tugas baru`,
      hitung('SELECT COUNT(*) c FROM kedudukan_hukum WHERE klien_id=?', kid) === sebelum.ked
      && hitung('SELECT COUNT(*) c FROM litmas WHERE klien_id=?', kid) === sebelum.lit
      && hitung('SELECT COUNT(*) c FROM tugas_pk WHERE klien_id=?', kid) === sebelum.tgs);
    const up = await unggah(sv.base, reg.cookie, kid, jenis);
    cek(`${jenis} unggahan mencatat kelompok server`,
      up.ok && up.json.kelompok_lampiran
        === matriks.kelompokLampiranLayanan(jenis),
      `${up.status} ${up.teks.slice(0, 200)}`);
    const lolos = await api(sv.base, reg.cookie, 'POST',
      `/api/klien/${kid}/layanan`,
      { ...payload, dokumen_usulan_id: up.json.id });
    cek(`${jenis} lampiran lengkap lolos assign`,
      lolos.ok && lolos.json.kedudukan_id,
      `${lolos.status} ${lolos.teks.slice(0, 220)}`);
  }

  // Lampiran kelompok lain tidak menggantikan yang wajib.
  const kidSalah = buatKlien();
  const upSalah = await unggah(sv.base, reg.cookie, kidSalah,
    'Litmas Diversi');
  const salah = await api(sv.base, reg.cookie, 'POST',
    `/api/klien/${kidSalah}/layanan`,
    { jenis_layanan: 'Litmas PB', pemohon: 'Lapas Samaran',
      tgl_mulai: hariIni, dokumen_usulan_id: upSalah.json.id });
  cek('lampiran Litmas Anak tidak menggantikan surat usulan Litmas Pasca',
    salah.status === 400
    && salah.teks.includes('Surat usulan/permintaan Litmas dari Lapas/Rutan/LPKA')
    && hitung('SELECT COUNT(*) c FROM litmas WHERE klien_id=?', kidSalah) === 0,
    `${salah.status} ${salah.teks.slice(0, 220)}`);
  const upTanpaJenis = await unggah(sv.base, reg.cookie, kidSalah, null);
  cek('unggahan baru tanpa jenis layanan ditolak berarahan',
    upTanpaJenis.status === 400
    && /Pilih jenis layanan dulu/.test(upTanpaJenis.teks));

  // Wizard-atomik lama+lama tanpa lampiran: rollback penuh.
  const db2 = new DatabaseSync(dbPath);
  db2.exec('PRAGMA busy_timeout=10000');
  const kidAtomik = buatKlien();
  const pjAtomik = Number(db2.prepare(`INSERT INTO penjamin
    (klien_id,nama,hubungan,no_telp,status,dibuat_oleh,tgl_daftar)
    VALUES (?,'Penjamin Samaran 386','Istri','08120000386',
      'Aktif',?,?)`).run(kidAtomik, reg.id, hariIni).lastInsertRowid);
  const dokGenerik = Number(db2.prepare(`INSERT INTO dokumen
    (klien_id,jenis,nama_asli,nama_file,ukuran)
    VALUES (?,'Dokumen Usulan','generik-386.pdf','generik-386.pdf',123)`)
    .run(kidAtomik).lastInsertRowid);
  db2.close();
  const atomikTolak = await api(sv.base, reg.cookie, 'POST',
    '/api/registrasi/wizard-atomik', {
      kunci_idempoten: 'uji-v386-atomik-tolak',
      registrasi: { jenis_masuk: 'PERMINTAAN_LITMAS',
        pemohon: 'Lapas Samaran', tgl_diterima: hariIni },
      klien_id: kidAtomik, penjamin_id: pjAtomik,
      layanan: { jenis_layanan: 'Litmas PB',
        pemohon: 'Lapas Samaran', tgl_mulai: hariIni },
      penunjukan: { pk_id: pk.id, jenis_tugas: 'Laksanakan Litmas PB' },
    });
  cek('wizard-atomik tanpa lampiran rollback: nol antrean/tugas/episode',
    atomikTolak.status === 400
    && hitung('SELECT COUNT(*) c FROM registrasi WHERE klien_id=?', kidAtomik) === 0
    && hitung('SELECT COUNT(*) c FROM tugas_pk WHERE klien_id=?', kidAtomik) === 0
    && hitung('SELECT COUNT(*) c FROM kedudukan_hukum WHERE klien_id=?', kidAtomik) === 0,
    `${atomikTolak.status} ${atomikTolak.teks.slice(0, 220)}`);
  // Generik pra-v3.86 belum tertaut: transisi diterima.
  const generik = await api(sv.base, reg.cookie, 'POST',
    `/api/klien/${kidAtomik}/layanan`,
    { jenis_layanan: 'Pendampingan Kejaksaan',
      asal_permintaan: 'Kejaksaan Samaran', tgl_mulai: hariIni,
      dokumen_usulan_id: dokGenerik });
  cek('dokumen generik lama belum tertaut diterima (transisi)',
    generik.ok && generik.json.kedudukan_id,
    `${generik.status} ${generik.teks.slice(0, 220)}`);

  // Historis tertaut tidak diblokir: baris lama utuh terbaca.
  const db3 = new DatabaseSync(dbPath);
  db3.exec('PRAGMA busy_timeout=10000');
  const kidHist = buatKlien();
  const kedHist = Number(db3.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,tgl_akhir,status,
     legacy_json,no_register_lama)
    VALUES (?,'PASCA_AJUDIKASI','Pembimbingan','PB','2024-01-01',
      '2025-01-01','Selesai','{"historis":true}','LAMA-386')`)
    .run(kidHist).lastInsertRowid);
  db3.prepare(`INSERT INTO dokumen
    (klien_id,jenis,nama_asli,nama_file,ukuran,kedudukan_id)
    VALUES (?,'Dokumen Usulan','hist-386.pdf','hist-386.pdf',123,?)`)
    .run(kidHist, kedHist);
  db3.close();
  const profilHist = await api(sv.base, reg.cookie, 'GET',
    `/api/klien/${kidHist}`);
  cek('historis pasif tetap terbaca, tidak ditolak/diblokir',
    profilHist.ok
    && hitung('SELECT COUNT(*) c FROM kedudukan_hukum WHERE id=?', kedHist) === 1);

  // Ubah Assign berpindah kelompok: tanpa lampiran baru
  // ditolak, dengan lampiran kelompok baru lolos (review
  // tahap 2). Episode dari assign Litmas PB di atas belum
  // berjalan (PK belum ditunjuk).
  const kidUbah = buatKlien();
  const upUbahAwal = await unggah(sv.base, reg.cookie, kidUbah, 'Pendampingan Kepolisian');
  const assignUbah = await api(sv.base, reg.cookie, 'POST',
    `/api/klien/${kidUbah}/layanan`,
    { jenis_layanan: 'Pendampingan Kepolisian',
      asal_permintaan: 'Polres Samaran',
      tgl_mulai: hariIni, dokumen_usulan_id: upUbahAwal.json.id });
  const ubahTolak = await api(sv.base, reg.cookie, 'PUT',
    `/api/klien/${kidUbah}/layanan/${assignUbah.json.kedudukan_id}`,
    { jenis_layanan: 'Pidana Kerja Sosial',
      total_jam_kerja_sosial: 120, tgl_mulai: hariIni });
  cek('ubah assign pindah kelompok tanpa lampiran baru ditolak',
    ubahTolak.status === 400
    && ubahTolak.teks.includes('Putusan/penetapan hakim pidana kerja sosial'),
    `${ubahTolak.status} ${ubahTolak.teks.slice(0, 220)}`);
  const upUbahBaru = await unggah(sv.base, reg.cookie, kidUbah,
    'Pidana Kerja Sosial');
  const ubahLolos = await api(sv.base, reg.cookie, 'PUT',
    `/api/klien/${kidUbah}/layanan/${assignUbah.json.kedudukan_id}`,
    { jenis_layanan: 'Pidana Kerja Sosial',
      total_jam_kerja_sosial: 120, tgl_mulai: hariIni,
      dokumen_usulan_id: upUbahBaru.json.id });
  cek('ubah assign pindah kelompok dengan lampiran baru lolos',
    ubahLolos.ok, `${ubahLolos.status} ${ubahLolos.teks.slice(0, 220)}`);
  // Episode aktif tanpa dokumen sama sekali pindah kelompok
  // tetap ditolak (bukan lolos diam-diam).
  const db5 = new DatabaseSync(dbPath);
  db5.exec('PRAGMA busy_timeout=10000');
  const kidTanpaDok = buatKlien();
  const kedTanpaDok = Number(db5.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,tgl_akhir,status)
    VALUES (?,'PASCA_AJUDIKASI','Litmas','PB',?,'2027-12-22','Aktif')`)
    .run(kidTanpaDok, hariIni).lastInsertRowid);
  db5.close();
  const ubahTanpaDok = await api(sv.base, reg.cookie, 'PUT',
    `/api/klien/${kidTanpaDok}/layanan/${kedTanpaDok}`,
    { jenis_layanan: 'After Care', no_sk_kepala: 'SK-386/2026',
      tgl_akhir_after_care: '2027-05-27', tgl_mulai: hariIni });
  cek('ubah assign tanpa dokumen apa pun pindah kelompok ditolak',
    ubahTanpaDok.status === 400
    && ubahTanpaDok.teks.includes('SK Kepala Bapas (After Care)'),
    `${ubahTanpaDok.status} ${ubahTanpaDok.teks.slice(0, 220)}`);
  // Label assign lama tak terpetakan (Diversi generik)
  // fail-closed: pindah kelompok tanpa dokumen ditolak.
  const db6 = new DatabaseSync(dbPath);
  db6.exec('PRAGMA busy_timeout=10000');
  const kidDiversi = buatKlien('Anak');
  const kedDiversi = Number(db6.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,tgl_akhir,status)
    VALUES (?,'PRA_AJUDIKASI','Diversi','DIVERSI',?,'2027-12-22','Aktif')`)
    .run(kidDiversi, hariIni).lastInsertRowid);
  db6.close();
  const ubahDiversi = await api(sv.base, reg.cookie, 'PUT',
    `/api/klien/${kidDiversi}/layanan/${kedDiversi}`,
    { jenis_layanan: 'After Care', no_sk_kepala: 'SK-386/2026',
      tgl_akhir_after_care: '2027-05-27', tgl_mulai: hariIni });
  cek('ubah assign label lama tak terpetakan fail-closed ditolak',
    ubahDiversi.status === 400
    && ubahDiversi.teks.includes('SK Kepala Bapas (After Care)'),
    `${ubahDiversi.status} ${ubahDiversi.teks.slice(0, 220)}`);
  cek('dokumen generik lama tercap kelompok pemakainya (sekali pakai)',
    baca(d => d.prepare('SELECT kelompok_lampiran FROM dokumen WHERE id=?')
      .get(dokGenerik).kelompok_lampiran) === 'pendampingan');

  dbUji.close();
  // Klien baru per tab tetap tersimpan (aturan lama utuh).
  const klienBaru = await api(sv.base, reg.cookie, 'POST', '/api/klien',
    { nama: 'Klien Baru Samaran 386', kategori: 'Dewasa',
      jenis_kelamin: 'L', nik: '3171000000000386',
      jenis_penyerahan: 'LITMAS', lokasi_serah_terima: 'Bapas Induk' });
  cek('klien baru tetap tersimpan per tab',
    klienBaru.ok && klienBaru.json.id,
    `${klienBaru.status} ${klienBaru.teks.slice(0, 200)}`);

  // Upgrade DB lama: kolom dibuang, restart, migrasi kembali
  // dan baris lama utuh.
  const totalDok = hitung('SELECT COUNT(*) c FROM dokumen');
  await sv.berhenti();
  const db4 = new DatabaseSync(dbPath);
  db4.exec('ALTER TABLE dokumen DROP COLUMN kelompok_lampiran');
  db4.close();
  sv = await jalankanServer(dir);
  const reg2 = await login(sv.base, 'kasubsi_reg', 'reg123');
  cek('upgrade DB lama: kolom kembali, dokumen lama utuh, login jalan',
    reg2.ok
    && baca(d => d.prepare('PRAGMA table_info(dokumen)').all()
      .some(c => c.name === 'kelompok_lampiran'))
    && hitung('SELECT COUNT(*) c FROM dokumen') === totalDok);
} finally {
  await sv.berhenti();
}

console.log(`\nHasil v3.86: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
