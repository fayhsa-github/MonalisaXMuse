// v4.69 — Templat kalimat + format standar SKHK laporan
// pendampingan kepolisian/kejaksaan/pengadilan tahapan
// sidang (Fayhsa 30 Des 2026 11:53-12:00 WIB) + tombol
// Generate nomor register per jenis tidak dobel (11:56
// WIB): bisa diedit PK, web + mobile satu sumber server.
// Sandbox generik.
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
const mobileApp = readFileSync(
  path.join(akar, '..', 'monalisa-mobile', 'App.js'), 'utf8');
for (const f of ['public/app.js', 'server.js',
  'lib/templat-laporan-pendampingan-v469.js',
  'lib/nomor-register-layanan-v469.js',
  'lib/pdf-laporan-pendampingan-v468.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.71', app.includes("APP_VERSION = 'v4.73'"));

// --- Unit modul templat satu sumber ---
const lib = require(path.join(akar,
  'lib/templat-laporan-pendampingan-v469.js'));
const daftar = lib.daftarTemplatLaporanPendampinganV469();
const perTahap = (tahap) => daftar.filter(t => t.tahap === tahap);
cek('templat kepolisian 4 + kejaksaan 3 + pengadilan 6 + diversi 2',
  perTahap('Pemeriksaan Awal di Kepolisian').length === 4
  && perTahap('Pemeriksaan di Kejaksaan').length === 3
  && perTahap('Sidang Pengadilan').length === 6
  && perTahap('Diversi').length === 2
  && daftar.length === 16,
  JSON.stringify(daftar.map(t => t.kode)));
cek('tahapan sidang pengadilan lengkap',
  ['pembacaan dakwaan', 'pemeriksaan saksi dan anak',
    'pembacaan tuntutan', 'pembelaan dan rekomendasi PK',
    'pembacaan putusan', 'Sidang ditunda']
    .every(x => perTahap('Sidang Pengadilan')
      .some(t => t.label.toLowerCase().includes(x.toLowerCase())
        || t.hasil_pemeriksaan.toLowerCase()
          .includes(x.toLowerCase()))),
  JSON.stringify(perTahap('Sidang Pengadilan').map(t => t.label)));
cek('semua templat punya hasil + tindak lanjut + kode unik',
  daftar.every(t => t.kode && t.label && t.kelompok
    && t.hasil_pemeriksaan.length > 80
    && t.tindak_lanjut.length > 80)
  && new Set(daftar.map(t => t.kode)).size === daftar.length);
cek('render token dari form, kosong jadi penanda edit',
  lib.renderTemplatLaporanPendampinganV469(
    '{{nama}} di {{instansi}} {{tempat_pemeriksaan}} '
    + '{{tanggal_pemeriksaan}} {{pihak_hadir}}',
    { nama: 'Anak Contoh469', instansi: 'Instansi Contoh469',
      tempat_pemeriksaan: 'Ruang Contoh469',
      tanggal_pemeriksaan: '30 Des 2026',
      pihak_hadir: 'Orang tua contoh469' })
    === 'Anak Contoh469 di Instansi Contoh469 Ruang Contoh469 '
      + '30 Des 2026 Orang tua contoh469'
  && lib.renderTemplatLaporanPendampinganV469('{{nama}} {{instansi}}', {})
    === '[nama anak/klien] [instansi]');
cek('tindak lanjut kepolisian: PK menyusun Litmas diversi/pengadilan',
  perTahap('Pemeriksaan Awal di Kepolisian')
    .filter(t => t.kode !== 'kepolisian-anak-bawah-12-tahun')
    .every(t => t.tindak_lanjut.includes(
      'menyusun laporan penelitian kemasyarakatan untuk diversi '
      + 'atau pengadilan')));
cek('templat tidak memutuskan hukum sendiri',
  daftar.every(t => !/memutuskan|menjatuhkan pidana|menyatakan bersalah/i
    .test(t.hasil_pemeriksaan + ' ' + t.tindak_lanjut)));

cek('format standar SKHK per tahap (judul + bagian + penutup)',
  lib.formatStandarUntukTahapV469('Pemeriksaan Awal di Kepolisian')
    .judul.join(' ').includes('PEMERIKSAAN AWAL DI KEPOLISIAN')
  && lib.formatStandarUntukTahapV469('Pemeriksaan di Kejaksaan')
    .label_hasil.includes('Pelimpahan di Kejaksaan')
  && lib.formatStandarUntukTahapV469('Sidang Pengadilan')
    .label_peserta === 'B. Peserta Sidang'
  && lib.formatStandarUntukTahapV469('Sidang Pengadilan')
    .label_hasil === 'C. Hasil Sidang'
  && lib.formatStandarUntukTahapV469('Diversi')
    .label_hasil === 'C. Hasil Kesepakatan'
  && lib.daftarFormatStandarV469().length === 5);
const libNomor = require(path.join(akar,
  'lib/nomor-register-layanan-v469.js'));
cek('kode nomor register unik per jenis + format pola register',
  libNomor.kodeNomorRegisterLayananV469('Pendampingan Kepolisian')
    !== libNomor.kodeNomorRegisterLayananV469('Pendampingan Kejaksaan')
  && libNomor.kodeNomorRegisterLayananV469('Litmas PB', 'Anak')
    === 'Lit.PB.An'
  && libNomor.kodeNomorRegisterLayananV469(
      'Pendampingan Kepolisian', 'Anak') === 'PEND.POL.A'
  && libNomor.kodeNomorRegisterLayananV469(
      'Pendampingan Diversi Kejaksaan', 'Dewasa')
    === 'PEND.DIV.KJ.D'
  && libNomor.formatNomorRegisterLayananV469(7, 'PEND.POL.A', '2026-12-30')
    === '7/PEND.POL.A/30/XII/2026'
  && libNomor.urutNomorRegisterLayananV469(
    '7/PEND.POL.A/30/XII/2026', 'PEND.POL.A', 2026) === 7
  && libNomor.urutNomorRegisterLayananV469(
    '9/Pendampingan.Pol/30/XII/2026', 'PEND.POL.A', 2026) === 9
  && libNomor.urutNomorRegisterLayananV469(
    '7/PEND.KJ.A/30/XII/2026', 'PEND.POL.A', 2026) === null);

// --- Sweep web/mobile/server ---
cek('web pemilih templat mengikuti tahap, tidak menimpa tulisan',
  app.includes('id="mLapPdpTemplat"')
  && app.includes('Pakai Templat')
  && app.includes('segarkanTemplatLaporanPendampinganV469')
  && app.includes('pakaiTemplatLaporanPendampinganV469')
  && app.includes("tambah('mLapPdpHasil', templat.hasil_pemeriksaan)")
  && app.includes("tambah('mLapPdpTindak', templat.tindak_lanjut)")
  && app.includes('tulisan yang sudah ada tidak ditimpa'));
cek('mobile pemilih templat paritas web',
  mobileApp.includes('Templat kalimat')
  && mobileApp.includes('Pakai Templat')
  && mobileApp.includes('pilihTahapTemplat')
  && mobileApp.includes('daftarTemplat')
  && mobileApp.includes('tulisan yang sudah ada tidak ditimpa'));
cek('web form label format standar + templat keputusan TPP',
  app.includes('formatStandarLapPdpV469')
  && app.includes('mLapPdpLabelHasil')
  && app.includes('TEMPLAT_KEPUTUSAN_TPP_V469')
  && app.includes('Pakai Templat Keputusan'));
cek('mobile label format standar paritas web',
  mobileApp.includes('format_standar')
  && mobileApp.includes('formatStandar.label_hasil'));
cek('Generate nomor register di samping field wizard + ubah assign',
  app.includes('generateNomorRegisterWizardV469')
  && app.includes('generateNomorRegisterUbahV469')
  && app.includes('Nomor Register ${esc(jenis)}')
  && app.includes('Nomor register per jenis layanan, tidak dobel')
  && server.includes('/api/registrasi/nomor-register-layanan/generate')
  && server.includes('nomor_register_layanan_v469')
  && server.includes('selesaikanNomorRegisterLayananV469'));
cek('server satu sumber templat web + mobile',
  server.includes("require('./lib/templat-laporan-pendampingan-v469')")
  && (server.match(/templat_kalimat:/g) || []).length === 2
  && server.includes('daftarTemplatLaporanPendampinganV469()'));

// --- Integrasi sandbox data generik ---
const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v469-'));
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
  const port = 33469 + Math.floor(Math.random() * 300);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'test-v469-rahasia-sandbox-saja' };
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
      cookie: (r.headers.getSetCookie
        ? r.headers.getSetCookie() : [])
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
  const klien = db.prepare(`INSERT INTO klien
    (no_registrasi, nama, kategori, jenis_kelamin, tgl_lahir,
     tempat_lahir, alamat, pk_id, status, jenis_program)
    VALUES ('9602/AN/XII/2026', 'Anak Contoh469', 'Anak', 'L',
     '2012-01-01', 'Jakarta', 'Alamat Contoh469', ?, 'Pendampingan',
     'PENDAMPINGAN')`)
    .run(String(pkA.id)).lastInsertRowid;
  const ked = db.prepare(`INSERT INTO kedudukan_hukum
    (klien_id, tahap, jenis, program, pk_id, status)
    VALUES (?, 'AJUDIKASI', 'Pendampingan Anak', 'PENDAMPINGAN',
     ?, 'Aktif')`).run(String(klien), String(pkA.id)).lastInsertRowid;
  db.prepare(`INSERT INTO pendampingan
    (klien_id, kedudukan_id, no_register, jenis, asal_permintaan,
     pasal, tindak_pidana, pk_id, status)
    VALUES (?, ?, '9602/AN/XII/2026', 'PENDAMPINGAN_ANAK',
     'Pengadilan Contoh469', 'Pasal Contoh469', 'Perkara Contoh469',
     ?, 'Berjalan')`).run(klien, ked, pkA.id);
  const tugas = db.prepare(`INSERT INTO tugas_pk
    (pk_id, klien_id, kedudukan_id, jenis_tugas, status)
    VALUES (?, ?, ?, 'Pendampingan Anak', 'DIPROSES')`)
    .run(pkA.id, klien, ked).lastInsertRowid;
  db.close();
  sv = await jalankan();
  const pk = await login(sv.base, 'pk_contoh', 'pk123');
  cek('login PK sandbox', pk.ok);
  const panggil = async (metode, url, body) => {
    const r = await fetch(sv.base + url, { method: metode,
      headers: { Cookie: pk.cookie,
        'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined });
    return { r, body: await r.json().catch(() => ({})) };
  };
  let x = await panggil('GET',
    '/api/tugas/' + tugas + '/laporan-pendampingan');
  const templatApi = x.body.templat_kalimat || [];
  cek('API web mengirim 16 templat + format standar satu sumber',
    x.r.ok && templatApi.length === 16
    && (x.body.format_standar || []).length === 5
    && templatApi.some(t => t.kode === 'kepolisian-pemeriksaan-tertib')
    && templatApi.some(t => t.kode === 'kejaksaan-diversi')
    && templatApi.some(t => t.kode === 'pengadilan-putusan'),
    JSON.stringify(templatApi.map(t => t.kode)));
  // PK memakai templat sidang putusan lalu mengeditnya;
  // draft menyimpan teks hasil edit apa adanya.
  const putusan = templatApi.find(t => t.kode === 'pengadilan-putusan');
  const nilai = { nama: 'Anak Contoh469',
    instansi: 'Pengadilan Contoh469',
    tempat_pemeriksaan: 'Ruang Sidang Contoh469',
    tanggal_pemeriksaan: '30 Des 2026',
    pihak_hadir: 'Orang tua contoh469' };
  const hasilEdit = lib.renderTemplatLaporanPendampinganV469(
    putusan.hasil_pemeriksaan, nilai)
    .replace('[amar putusan]', 'amar contoh generik 469')
    .replace('[menerima/masih berpikir-pikir/akan mengajukan upaya hukum]',
      'menerima');
  const tindakEdit = lib.renderTemplatLaporanPendampinganV469(
    putusan.tindak_lanjut, nilai) + ' Catatan edit PK contoh469.';
  x = await panggil('POST',
    '/api/tugas/' + tugas + '/laporan-pendampingan',
    { aksi: 'draft', tahap: 'Sidang Pengadilan',
      tanggal_pemeriksaan: '2026-12-30',
      tempat_pemeriksaan: nilai.tempat_pemeriksaan,
      instansi: nilai.instansi, pihak_hadir: nilai.pihak_hadir,
      hasil_pemeriksaan: hasilEdit, tindak_lanjut: tindakEdit });
  cek('draft templat hasil edit PK tersimpan apa adanya',
    x.r.ok && x.body.laporan.status === 'DRAFT'
    && x.body.laporan.hasil_pemeriksaan === hasilEdit
    && x.body.laporan.tindak_lanjut === tindakEdit
    && !x.body.laporan.hasil_pemeriksaan.includes('{{'),
    JSON.stringify(x.body).slice(0, 600));
  x = await panggil('GET',
    '/api/tugas/' + tugas + '/laporan-pendampingan');
  cek('draft terbaca lagi untuk dilanjutkan/diedit',
    x.r.ok && x.body.laporan.hasil_pemeriksaan === hasilEdit
    && x.body.templat_kalimat.length === 16,
    JSON.stringify(x.body).slice(0, 400));
  // Generate nomor register per jenis (Bagian Registrasi/
  // Admin TU): dua jenis urut sendiri, tidak dobel; assign
  // memakai nomor Generate, kosong terbit otomatis, manual
  // dobel ditolak.
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Admin TU sandbox', admin.ok);
  const panggilAdmin = async (metode, url, body) => {
    const r = await fetch(sv.base + url, { method: metode,
      headers: { Cookie: admin.cookie,
        'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined });
    return { r, body: await r.json().catch(() => ({})) };
  };
  const gen = (jenis) => panggilAdmin('POST',
    '/api/registrasi/nomor-register-layanan/generate',
    { jenis_layanan: jenis, kategori: 'Anak',
      tgl_registrasi: '2026-12-30' });
  const gPdp1 = await gen('Pendampingan Pengadilan');
  const gPdp2 = await gen('Pendampingan Pengadilan');
  const gLit = await gen('Litmas Diversi');
  cek('Generate per jenis tidak dobel, urut jenis sama naik',
    gPdp1.r.ok && gPdp2.r.ok && gLit.r.ok
    && gPdp1.body.nomor !== gPdp2.body.nomor
    && gPdp2.body.urut === gPdp1.body.urut + 1
    && gLit.body.nomor.includes('/Lit.Div/')
    && gPdp1.body.nomor.includes('/PEND.PN.A/'),
    JSON.stringify([gPdp1.body, gPdp2.body, gLit.body]));
  x = await panggilAdmin('POST', '/api/klien/' + klien + '/layanan',
    { jenis_layanan: 'Pendampingan Pengadilan',
      tgl_mulai: '2026-12-30',
      no_register_layanan: gPdp1.body.nomor,
      asal_permintaan: 'Pengadilan Contoh469',
      pasal: 'Pasal Contoh469' });
  cek('assign Pendampingan memakai nomor Generate',
    x.r.ok && x.body.no_register_layanan === gPdp1.body.nomor,
    JSON.stringify(x.body).slice(0, 500));
  x = await panggilAdmin('POST', '/api/klien/' + klien + '/layanan',
    { jenis_layanan: 'Litmas Diversi', tgl_mulai: '2026-12-30',
      pemohon: 'Pengadilan Contoh469', pasal: 'Pasal Contoh469' });
  cek('assign Litmas tanpa klik Generate terbit otomatis per jenis',
    x.r.ok && /\/Lit\.Div\//.test(x.body.no_register_layanan || '')
    && x.body.no_permintaan === x.body.no_register_layanan
    && x.body.no_register_layanan !== gLit.body.nomor,
    JSON.stringify(x.body).slice(0, 500));
  const nomorLitmasAuto = x.body.no_register_layanan;
  x = await panggilAdmin('POST', '/api/klien/' + klien + '/layanan',
    { jenis_layanan: 'Pendampingan Kejaksaan',
      tgl_mulai: '2026-12-30',
      no_register_layanan: nomorLitmasAuto,
      asal_permintaan: 'Kejaksaan Contoh469',
      pasal: 'Pasal Contoh469' });
  cek('nomor register manual dobel ditolak',
    x.r.status === 409 && /dobel|sudah ada|diterbitkan untuk/.test(x.body.error || ''),
    JSON.stringify(x.body).slice(0, 400));
} finally {
  await sv.berhenti();
}
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
