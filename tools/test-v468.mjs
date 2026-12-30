// v4.68 — Tugas selesai otomatis + laporan pendampingan di
// sistem (Fayhsa 30 Des 2026 11:42-11:46 WIB): tidak ada
// tombol Selesai tugas; pendampingan diisi form di sistem,
// PDF digenerate persis contoh, tanpa upload manual/Srikandi,
// generate = selesai otomatis. Layanan lain mengikuti action
// penutupnya. Sandbox data generik, live tidak diubah.
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
const require = createRequire(import.meta.url);
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama
    + (ok ? '' : ' ' + String(info).slice(0, 600))); };
const tidur = ms => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
for (const f of ['public/app.js', 'server.js',
  'lib/tugas-selesai-otomatis-v468.js',
  'lib/pdf-laporan-pendampingan-v468.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.68', app.includes("APP_VERSION = 'v4.82'"));

// --- Unit modul murni ---
const lib = require(path.join(akar, 'lib/tugas-selesai-otomatis-v468.js'));
cek('layanan dari program/jenis',
  lib.layananDariProgramJenis('PENDAMPINGAN', '', '') === 'PENDAMPINGAN'
  && lib.layananDariProgramJenis('', 'Pendampingan Anak', '') === 'PENDAMPINGAN'
  && lib.layananDariProgramJenis('PENGAWASAN', '', '') === 'PENGAWASAN'
  && lib.layananDariProgramJenis('PB', '', '') === 'PEMBIMBINGAN'
  && lib.layananDariProgramJenis('', 'Litmas PB', '') === 'LITMAS');
cek('pendampingan: generate laporan menutup, belum = langkah isi form',
  lib.nilaiSelesaiOtomatis({ layanan: 'PENDAMPINGAN',
    laporan_pendampingan: true }).selesai
  && /Isi Laporan Pendampingan/.test(
    lib.nilaiSelesaiOtomatis({ layanan: 'PENDAMPINGAN' })
      .langkah_berikutnya));
cek('layanan lain penutupnya masing-masing',
  lib.nilaiSelesaiOtomatis({ layanan: 'PENGAWASAN',
    pengawasan_selesai: true }).selesai
  && lib.nilaiSelesaiOtomatis({ layanan: 'KERJA_SOSIAL',
    jam_kerja_sosial_penuh: true }).selesai
  && lib.nilaiSelesaiOtomatis({ layanan: 'LITMAS',
    laporan_final_srikandi: true }).selesai
  && !lib.nilaiSelesaiOtomatis({ layanan: 'LITMAS' }).selesai);

// --- Sweep UI/server: tidak ada tombol/upload Selesai manual ---
cek('web tanpa tombol Selesai tugas + tanpa upload laporan',
  !/tugasSetStatus\([^)]*'SELESAI'/.test(app)
  && !app.includes('Upload Laporan Pendampingan')
  && app.includes('Isi Laporan Pendampingan')
  && app.includes('Generate Laporan — Selesai Otomatis')
  && app.includes('mLapPdpLabelWaktu')
  && app.includes('mLapPdpLabelHasil')
  && app.includes('mLapPdpLabelTindak'));
cek('server tanpa endpoint upload laporan, ada form+PDF+mobile',
  !server.includes('uploadLaporanPendampinganV468')
  && server.includes("'/api/tugas/:id/laporan-pendampingan'")
  && server.includes("'/api/tugas/:id/laporan-pendampingan/pdf'")
  && server.includes("'/api/mobile/v1/tugas/:id/laporan-pendampingan'")
  && server.includes('simpanLaporanPendampinganV468')
  && server.includes("j.kode === 'PK.07.02'"));
const mobileApp = readFileSync(
  path.join(akar, '..', 'monalisa-mobile', 'App.js'), 'utf8');
cek('mobile form laporan pendampingan paritas',
  mobileApp.includes('LaporanPendampinganMobile')
  && mobileApp.includes('Generate Laporan — Selesai Otomatis')
  && !mobileApp.includes('Upload Laporan Pendampingan'));

// PDF unit generik: struktur contoh + placeholder ttd.
{
  const pdfLib = require(path.join(akar,
    'lib/pdf-laporan-pendampingan-v468.js'));
  const pdfParse = require('pdf-parse');
  const buf = await pdfLib.buatPdfLaporanPendampinganV468({
    kop: { logo: null, baris: [
      { teks: 'KEMENTERIAN IMIGRASI DAN PEMASYARAKATAN REPUBLIK INDONESIA', bold: true, ukuran: 10.5 },
      { teks: 'BALAI PEMASYARAKATAN KELAS I JAKARTA BARAT', bold: true, ukuran: 12.5 }] },
    tahap: 'Pemeriksaan Awal di Kepolisian',
    formatStandar: require(path.join(akar,
      'lib/templat-laporan-pendampingan-v469.js'))
      .formatStandarUntukTahapV469('Pemeriksaan Awal di Kepolisian'),
    nomor: 'WP.10.PAS.8/T/PK.07.02/1/2026', noRegister: '0001/AN/XII/2026',
    identitas: [['Nama', 'Anak Contoh468'],
      ['Tempat / Tanggal Lahir', 'Jakarta, 1 Januari 2012'],
      ['Alamat', 'Alamat Contoh468'],
      ['Tindak Pidana', 'Perkara Contoh468']],
    hariTanggal: 'Rabu, 30 Desember 2026',
    tempatPemeriksaan: 'Ruang Pemeriksaan Contoh468',
    instansi: 'Instansi Contoh468',
    hasilPemeriksaan: 'Hasil pemeriksaan contoh generik 468.',
    pihakHadir: 'Orang tua contoh468',
    kondisiAnak: 'Tenang contoh468',
    tindakLanjut: 'Tindak lanjut contoh generik 468.',
    dasarHukum: 'UU Contoh468',
    kotaTanggal: 'Jakarta, 30 Desember 2026',
    namaKepala: 'Kepala Contoh468', namaPk: 'PK Contoh468',
    jabatanPk: 'Pembimbing Kemasyarakatan Ahli Muda',
    ttdKepala: null, ttdPk: null });
  const teks = (await pdfParse(new Uint8Array(buf),
    { version: 'v2.0.550' })).text;
  cek('PDF persis struktur contoh + ${ttd_pengirim}',
    teks.includes('PENDAMPINGAN TERHADAP ANAK')
    && teks.includes('PADA TAHAP PEMERIKSAAN AWAL DI KEPOLISIAN')
    && teks.includes('WP.10.PAS.8/T/PK.07.02/1/2026')
    && teks.includes('Anak Contoh468')
    && teks.includes('A. Waktu dan Tempat')
    && teks.includes('B. Hasil pemeriksaan')
    && teks.includes('C. Tindak Lanjut')
    && teks.includes('${ttd_pengirim}')
    && teks.includes('Pembimbing Kemasyarakatan Ahli Muda'),
    teks.slice(0, 800));
}

// --- Integrasi sandbox data generik ---
const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v468-'));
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
async function jalankan() {
  const port = 33468 + Math.floor(Math.random() * 300);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v468-rahasia-sandbox-saja' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_AI_EXE; delete env.MONALISA_AI_MODEL;
  delete env.MONALISA_AI_URL; delete env.FONNTE_TOKEN;
  const anak = spawn('node', ['server.js'],
    { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = ''; anak.stdout.on('data', d => { log += d; });
  anak.stderr.on('data', d => { log += d; });
  const base = `http://localhost:${port}`;
  for (let i = 0; i < 160; i++) {
    if (anak.exitCode !== null)
      throw new Error('server mati ' + log.slice(-1500));
    try { const r = await fetch(base + '/'); if (r.ok) break; }
    catch {}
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
  const mentah = async pw => {
    const r = await fetch(base + '/api/login', { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password: pw }) });
    return { ok: r.ok,
      cookie: (r.headers.getSetCookie ? r.headers.getSetCookie() : [])
        .map(c => String(c).split(';')[0]).join('; ')
        || (r.headers.get('set-cookie') || '').split(';')[0],
      body: await r.json().catch(() => ({})) };
  };
  let h = await mentah(password);
  if (!h.ok) h = await mentah(password + 'X1');
  if (h.ok && h.body.user?.must_change_password) {
    const lama = (await mentah(password)).ok ? password : password + 'X1';
    await fetch(base + '/api/change-password', { method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: h.cookie },
      body: JSON.stringify({ lama, baru: password + 'X1' }) });
    h = await mentah(password + 'X1');
  }
  return h;
}
let sv = await jalankan();
try {
  await sv.berhenti();
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const pkA = db.prepare(
    "SELECT * FROM users WHERE username='pk_contoh'").get();
  db.prepare(`INSERT INTO users (username, password_hash, nama, peran,
    seksi, aktif, must_change_password, jabatan_fungsional,
    jenis_kelamin) VALUES ('pk_kedua468', ?, 'PK Kedua Samaran468',
    'PK', 'UMUM', 1, 0, 'PK_MUDA', 'P')`).run(pkA.password_hash);
  const pkB = db.prepare(
    "SELECT id FROM users WHERE username='pk_kedua468'").get();
  const klien = db.prepare(`INSERT INTO klien
    (no_registrasi, nama, kategori, jenis_kelamin, tgl_lahir,
     tempat_lahir, alamat, pk_id, status, jenis_program)
    VALUES ('9601/AN/XII/2026', 'Anak Contoh468', 'Anak', 'L',
     '2012-01-01', 'Jakarta', 'Alamat Contoh468', ?, 'Pendampingan',
     'PENDAMPINGAN')`)
    .run(String(pkA.id)).lastInsertRowid;
  const kedPdp = db.prepare(`INSERT INTO kedudukan_hukum
    (klien_id, tahap, jenis, program, pk_id, status)
    VALUES (?, 'PRA_AJUDIKASI', 'Pendampingan Anak', 'PENDAMPINGAN',
     ?, 'Aktif')`).run(String(klien), String(pkA.id)).lastInsertRowid;
  const pdp = db.prepare(`INSERT INTO pendampingan
    (klien_id, kedudukan_id, no_register, jenis, asal_permintaan,
     pasal, tindak_pidana, pk_id, status)
    VALUES (?, ?, '9601/AN/XII/2026', 'PENDAMPINGAN_ANAK',
     'Instansi Contoh468', 'Pasal Contoh468', 'Perkara Contoh468',
     ?, 'Berjalan')`).run(klien, kedPdp, pkA.id).lastInsertRowid;
  const tugasPdp = db.prepare(`INSERT INTO tugas_pk
    (pk_id, klien_id, kedudukan_id, jenis_tugas, status)
    VALUES (?, ?, ?, 'Pendampingan Anak', 'DIPROSES')`)
    .run(pkA.id, klien, kedPdp).lastInsertRowid;
  // Tugas pengawasan + kerja sosial generik (sweep layanan lain).
  const kedPng = db.prepare(`INSERT INTO kedudukan_hukum
    (klien_id, tahap, jenis, program, pk_id, status)
    VALUES (?, 'PASCA_AJUDIKASI', 'Pengawasan', 'PENGAWASAN', ?, 'Aktif')`)
    .run(String(klien), String(pkA.id)).lastInsertRowid;
  db.prepare(`INSERT INTO pengawasan
    (klien_id, kedudukan_id, jenis_pengawasan, pk_id, status,
     langkah_persiapan, langkah_lapangan, langkah_pencatatan,
     langkah_pelaporan, langkah_monitoring)
    VALUES (?, ?, 'Berkala', ?, 'Aktif',
     'Selesai','Selesai','Selesai','Selesai','Selesai')`)
    .run(klien, kedPng, pkA.id);
  const tugasPng = db.prepare(`INSERT INTO tugas_pk
    (pk_id, klien_id, kedudukan_id, jenis_tugas, status)
    VALUES (?, ?, ?, 'Pengawasan', 'DIPROSES')`)
    .run(pkA.id, klien, kedPng).lastInsertRowid;
  const kedKs = db.prepare(`INSERT INTO kedudukan_hukum
    (klien_id, tahap, jenis, program, pk_id, status)
    VALUES (?, 'PASCA_AJUDIKASI', 'Kerja Sosial', 'KERJA_SOSIAL', ?,
     'Aktif')`).run(String(klien), String(pkA.id)).lastInsertRowid;
  db.prepare(`INSERT INTO kerja_sosial
    (klien_id, kedudukan_id, total_jam, jam_selesai, status)
    VALUES (?, ?, 40, 40, 'Berjalan')`).run(klien, kedKs);
  const tugasKs = db.prepare(`INSERT INTO tugas_pk
    (pk_id, klien_id, kedudukan_id, jenis_tugas, status)
    VALUES (?, ?, ?, 'Kerja Sosial', 'DIPROSES')`)
    .run(pkA.id, klien, kedKs).lastInsertRowid;
  db.close();
  sv = await jalankan();
  const pk = await login(sv.base, 'pk_contoh', 'pk123');
  const pkLain = await login(sv.base, 'pk_kedua468', 'pk123');
  cek('login PK + PK lain sandbox', pk.ok && pkLain.ok);
  const panggil = async (cookie, metode, url, body) => {
    const r = await fetch(sv.base + url, { method: metode,
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined });
    return { r, body: await r.json().catch(() => ({})) };
  };
  // Selesai manual ditolak menyebut langkah berikutnya.
  let x = await panggil(pk.cookie, 'PUT', '/api/tugas/' + tugasPdp,
    { status: 'SELESAI' });
  cek('Selesai manual pendampingan ditolak + arahan isi laporan',
    x.r.status === 400
    && /Isi Laporan Pendampingan/.test(x.body.error || ''),
    JSON.stringify(x.body));
  // Form: identitas otomatis, belum ada laporan.
  x = await panggil(pk.cookie, 'GET',
    '/api/tugas/' + tugasPdp + '/laporan-pendampingan');
  cek('form identitas otomatis dari klien/episode',
    x.r.ok && x.body.identitas.nama === 'Anak Contoh468'
    && /Perkara Contoh468/.test(x.body.identitas.tindak_pidana || '')
    && x.body.laporan === null
    && x.body.selesai_otomatis.selesai === false,
    JSON.stringify(x.body).slice(0, 500));
  // PK lain tidak bisa mengisi.
  const isian = { tahap: 'Pemeriksaan Awal di Kepolisian',
    tanggal_pemeriksaan: '2026-12-30',
    tempat_pemeriksaan: 'Ruang Pemeriksaan Contoh468',
    instansi: 'Instansi Contoh468',
    pihak_hadir: 'Orang tua contoh468',
    hasil_pemeriksaan: 'Hasil pemeriksaan contoh generik 468.',
    kondisi_anak: 'Tenang contoh468',
    tindak_lanjut: 'Tindak lanjut contoh generik 468.',
    dasar_hukum: 'UU Contoh468', hasil_ringkas: 'Selesai contoh468' };
  x = await panggil(pkLain.cookie, 'POST',
    '/api/tugas/' + tugasPdp + '/laporan-pendampingan',
    { aksi: 'final', ...isian });
  cek('PK lain 403 isi laporan', x.r.status === 403,
    JSON.stringify(x.body));
  // Final belum lengkap ditolak menyebut kurangnya.
  x = await panggil(pk.cookie, 'POST',
    '/api/tugas/' + tugasPdp + '/laporan-pendampingan',
    { aksi: 'final', tahap: isian.tahap });
  cek('generate belum lengkap ditolak menyebut isian kurang',
    x.r.status === 400 && /hasil pemeriksaan/.test(x.body.error || ''),
    JSON.stringify(x.body));
  // Draft tidak menutup tugas, tidak membakar nomor.
  x = await panggil(pk.cookie, 'POST',
    '/api/tugas/' + tugasPdp + '/laporan-pendampingan',
    { aksi: 'draft', ...isian });
  cek('draft tersimpan, tugas belum selesai, tanpa nomor',
    x.r.ok && x.body.laporan.status === 'DRAFT'
    && !x.body.laporan.nomor_laporan
    && x.body.status_tugas === 'DIPROSES',
    JSON.stringify(x.body).slice(0, 500));
  // v4.70 alur: generate sebelum bukti ditolak.
  x = await panggil(pk.cookie, 'POST',
    '/api/tugas/' + tugasPdp + '/laporan-pendampingan',
    { aksi: 'final', ...isian });
  cek('generate sebelum bukti ditolak alur bukti dulu',
    x.r.status === 400
    && /Unggah bukti/.test(x.body.error || '')
    && /tanpa Sidang TPP/.test(x.body.error || ''),
    JSON.stringify(x.body));
  const fdBukti468 = new FormData();
  fdBukti468.append('file', new Blob(['%PDF-1.4 bukti468'],
    { type: 'application/pdf' }), 'bukti-contoh468.pdf');
  const rBukti468 = await fetch(sv.base + '/api/tugas/' + tugasPdp
    + '/bukti-pendampingan',
    { method: 'POST', headers: { Cookie: pk.cookie },
      body: fdBukti468 });
  cek('unggah bukti pendampingan sebelum generate',
    rBukti468.ok, String(rBukti468.status));
  // Generate final: nomor PK.07.02 + tugas SELESAI otomatis.
  x = await panggil(pk.cookie, 'POST',
    '/api/tugas/' + tugasPdp + '/laporan-pendampingan',
    { aksi: 'final', ...isian });
  cek('generate final bernomor PK.07.02 + tugas SELESAI otomatis',
    x.r.ok && x.body.laporan.status === 'FINAL'
    && /PK\.07\.02/.test(x.body.laporan.nomor_laporan || '')
    && x.body.status_tugas === 'SELESAI'
    && x.body.selesai_otomatis.selesai === true,
    JSON.stringify(x.body).slice(0, 600));
  const nomor = x.body.laporan.nomor_laporan;
  // Generate ulang idempoten: nomor sama, tidak membakar baru.
  x = await panggil(pk.cookie, 'POST',
    '/api/tugas/' + tugasPdp + '/laporan-pendampingan',
    { aksi: 'final', ...isian });
  cek('generate ulang idempoten nomor sama',
    x.r.ok && x.body.sudah_final === true
    && x.body.laporan.nomor_laporan === nomor,
    JSON.stringify(x.body).slice(0, 400));
  // PDF dari sistem berisi isian + nomor.
  {
    const r = await fetch(sv.base + '/api/tugas/' + tugasPdp
      + '/laporan-pendampingan/pdf', { headers: { Cookie: pk.cookie } });
    const buf = Buffer.from(await r.arrayBuffer());
    const pdfParse = require('pdf-parse');
    const teks = (await pdfParse(new Uint8Array(buf),
      { version: 'v2.0.550' })).text;
    cek('PDF laporan dari sistem lengkap',
      r.ok && buf.slice(0, 4).toString() === '%PDF'
      && teks.includes('PENDAMPINGAN TERHADAP ANAK')
      && teks.includes('Anak Contoh468')
      && teks.includes(nomor)
      && teks.includes('Hasil pemeriksaan contoh generik 468.'),
      teks.slice(0, 500));
  }
  // Menu Pendampingan sepakat: Selesai + laporan bernomor.
  x = await panggil(pk.cookie, 'GET', '/api/pendampingan/' + pdp);
  cek('detail pendampingan Selesai turunan laporan sistem',
    x.r.ok && x.body.status === 'Selesai'
    && x.body.laporan_pendampingan
    && x.body.laporan_pendampingan.nomor_laporan === nomor,
    JSON.stringify(x.body).slice(0, 500));
  x = await panggil(pk.cookie, 'GET',
    '/api/pendampingan?status=Selesai');
  const daftar = x.body.rows || x.body.data || x.body || [];
  cek('filter daftar Selesai memuat pendampingan ini',
    JSON.stringify(daftar).includes('Anak Contoh468'),
    JSON.stringify(x.body).slice(0, 400));
  // Sweep layanan lain: pengawasan 5 langkah + KS jam penuh
  // tampil SELESAI turunan di detail tugas.
  x = await panggil(pk.cookie, 'GET', '/api/tugas/' + tugasPng);
  cek('pengawasan lima langkah = SELESAI turunan',
    x.r.ok && (x.body.status === 'SELESAI'
      || x.body.status_turunan === 'SELESAI')
    && x.body.selesai_otomatis.selesai === true,
    JSON.stringify(x.body).slice(0, 400));
  x = await panggil(pk.cookie, 'GET', '/api/tugas/' + tugasKs);
  cek('kerja sosial jam penuh = SELESAI turunan',
    x.r.ok && x.body.selesai_otomatis.selesai === true,
    JSON.stringify(x.body).slice(0, 400));
  // Tugas non-pendampingan ditolak form laporan.
  x = await panggil(pk.cookie, 'POST',
    '/api/tugas/' + tugasPng + '/laporan-pendampingan',
    { aksi: 'final', ...isian });
  cek('tugas non-pendampingan ditolak form laporan',
    x.r.status === 400, JSON.stringify(x.body));
} finally {
  await sv.berhenti();
}
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
