// Uji v3.64 — Monalisa Mobile tahap 2 bagian server (Fayhsa
// 24 Des 2026 21:12 WIB "Oke lengkapi sekarang aplikasinya ya",
// tambahan 21:21 daftar klien, 21:22 persuratan/wajib lapor/H-7,
// 21:23 Anev/chat/Sidang TPP, 21:24 finalisasi Litmas, 21:25
// catat wajib lapor dari HP — semua paket v3.64 yang sama):
// detail tugas, bukti, klien, Mona — caseload antar-PK tertutup.
// Sandbox, tanpa Playwright. Jalankan: node tools/test-v364.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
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
const srv = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js', 'lib/mobile-v364.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.64 satu sumber',
  app.includes("const APP_VERSION = 'v3.64';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.64 sesudah v3.63 + aturan hidup',
  arsip.indexOf('## Definisi v3.64') > arsip.indexOf('## Definisi v3.63')
  && agents.includes('Monalisa Mobile tahap 2 server (v3.64'));
cek('endpoint tambahan 21:21-21:25 di belakang token PK',
  srv.includes("app.get('/api/mobile/v1/klien', requireMobilePkV363")
  && srv.includes("app.post('/api/mobile/v1/tugas/:id/ambil-nomor-sprint'")
  && srv.includes("app.get('/api/mobile/v1/surat-perintah', requireMobilePkV363")
  && srv.includes("app.get('/api/mobile/v1/wajib-lapor', requireMobilePkV363")
  && srv.includes("app.get('/api/mobile/v1/pengakhiran-h7', requireMobilePkV363")
  && srv.includes("app.get('/api/mobile/v1/anev/pemeriksa', requireMobilePkV363")
  && srv.includes("app.post('/api/mobile/v1/tugas/:id/anev/kirim-draft'")
  && srv.includes("app.get('/api/mobile/v1/tugas/:id/anev/chat', requireMobilePkV363")
  && srv.includes("app.get('/api/mobile/v1/sidang-tpp', requireMobilePkV363")
  && srv.includes("app.post('/api/mobile/v1/tugas/:id/srikandi', requireMobilePkV363")
  && srv.includes("app.post('/api/mobile/v1/klien/:id/wajib-lapor', requireMobilePkV363"));
cek('empat endpoint tahap 2 di belakang token PK',
  srv.includes("app.get('/api/mobile/v1/tugas/:id', requireMobilePkV363")
  && srv.includes("app.post('/api/mobile/v1/tugas/:id/bukti', requireMobilePkV363")
  && srv.includes("app.get('/api/mobile/v1/klien/:id', requireMobilePkV363")
  && srv.includes("app.post('/api/mobile/v1/mona', requireMobilePkV363")
  && srv.includes('mobile_upload_bukti')
  && srv.includes('prosesChatbotMonaV319'));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v364-'));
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
async function jalankanServer(dir) {
  const port = 39464 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v364-sandbox' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_AI_EXE; delete env.MONALISA_AI_MODEL; delete env.MONALISA_AI_URL;
  const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 240000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null) throw new Error('server uji mati:\n' + keluaran.slice(-2000));
    try { const r = await fetch(base + '/login'); if (r.ok) break; } catch (e) {}
    await tidur(500);
  }
  await tidur(300);
  return { base, port, async berhenti() {
    anak.kill('SIGTERM');
    const b = Date.now() + 10000;
    while (anak.exitCode === null && Date.now() < b) await tidur(200);
    if (anak.exitCode === null) anak.kill('SIGKILL');
  } };
}
const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')
  + '-' + String(d.getDate()).padStart(2, '0');
const geserHari = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
async function panggil(base, jalur, { metode = 'GET', token, body, host } = {}) {
  const r = await fetch(base + jalur, { method: metode,
    headers: { 'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...(host ? { Host: host } : {}) },
    body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json().catch(() => ({})) };
}
const JPG = Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 0, 16, 74, 70, 73, 70, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xFF, 0xDB, 0, 67, 0, 8, 6, 6, 7, 6, 5, 8, 7, 7, 7, 9, 9, 8, 10, 12, 20, 13, 12, 11, 11, 12, 25, 18, 19, 15, 20, 29, 26, 31, 30, 29, 26, 28, 28, 32, 44, 39, 41, 39, 37, 38, 41, 40, 59, 52, 53, 52, 52, 52, 53, 55, 61, 62, 62, 62, 62, 62, 62, 62, 62, 62, 0xFF, 0xC0, 0, 11, 8, 0, 1, 0, 1, 1, 1, 0x11, 0, 0xFF, 0xC4, 0, 31, 0, 0, 1, 5, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0xFF, 0xDA, 0, 8, 1, 1, 0, 0, 63, 0, 0xFB, 0xD2, 0x8A, 0x28, 3, 0xFF, 0xD9]);
async function unggahBukti(base, tugasId, token, field) {
  const form = new FormData();
  form.append('foto', new Blob([JPG], { type: 'image/jpeg' }), 'bukti-lapangan.jpg');
  for (const [k, v] of Object.entries(field || {})) form.append(k, String(v));
  const r = await fetch(`${base}/api/mobile/v1/tugas/${tugasId}/bukti`, {
    method: 'POST', headers: token ? { Authorization: 'Bearer ' + token } : {},
    body: form });
  return { status: r.status, body: await r.json().catch(() => ({})) };
}

const dir = buatSandbox();
let sv = await jalankanServer(dir);
await sv.berhenti();
const id = {};
{
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const pkA = db.prepare("SELECT * FROM users WHERE username='pk_contoh'").get();
  db.prepare("UPDATE users SET must_change_password=0 WHERE id=?").run(pkA.id);
  const infoB = db.prepare(`INSERT INTO users
    (username,password_hash,nama,peran,seksi,aktif,must_change_password,jabatan_fungsional)
    VALUES ('pk_lain364',?,'PK Lain Samaran364','PK','UMUM',1,0,'PK_PERTAMA')`)
    .run(pkA.password_hash);
  id.pkA = pkA.id; id.pkB = Number(infoB.lastInsertRowid);
  const buatKlien = (pkId, nama) => Number(db.prepare(`INSERT INTO klien
    (no_registrasi, nama, nik, alamat, kategori, jenis_program, pk_id, status, tgl_mulai, tgl_akhir)
    VALUES (?, ?, '3200000000000364', 'Alamat Rahasia 364', 'Dewasa', 'PB', ?, 'Pembimbingan', ?, ?)`)
    .run('REG364-' + nama, nama, String(pkId), geserHari(-60), geserHari(300)).lastInsertRowid);
  id.klienA = buatKlien(id.pkA, 'KlienA364');
  id.klienB = buatKlien(id.pkB, 'BambangB364');
  id.litmasA = Number(db.prepare(`INSERT INTO litmas
    (klien_id, no_permintaan, deadline, pk_id, status, jenis_litmas)
    VALUES (?, 'LIT364-A', ?, ?, 'Diproses', 'PB')`)
    .run(id.klienA, geserHari(2), id.pkA).lastInsertRowid);
  id.tugasA = Number(db.prepare(`INSERT INTO tugas_pk
    (pk_id,klien_id,litmas_id,jenis_tugas,deadline,status)
    VALUES (?,?,?,'Litmas PB',?,'BARU')`)
    .run(id.pkA, id.klienA, id.litmasA, geserHari(2)).lastInsertRowid);
  id.tugasB = Number(db.prepare(`INSERT INTO tugas_pk
    (pk_id,klien_id,jenis_tugas,deadline,status)
    VALUES (?,?,'Pembimbingan PB',?,'DIPROSES')`)
    .run(id.pkB, id.klienB, geserHari(5)).lastInsertRowid);
  db.prepare(`INSERT INTO penjamin (klien_id,nama,hubungan,alamat,no_telp,status)
    VALUES (?,'PenjaminA364','Istri','Alamat Penjamin Rahasia 364','08120000364','Aktif')`)
    .run(id.klienA);
  // --- Seed tambahan daftar klien/persuratan/anev/TPP/finalisasi/
  // wajib lapor (21:21-21:25 WIB) ---
  db.prepare("UPDATE users SET jabatan_fungsional='PK_MUDA' WHERE id=?")
    .run(id.pkA);
  const buatUser = (username, nama, jenjang) => Number(db.prepare(
    `INSERT INTO users (username,password_hash,nama,peran,seksi,aktif,
      must_change_password,jabatan_fungsional)
     VALUES (?,?,?,'PK','UMUM',1,0,?)`)
    .run(username, pkA.password_hash, nama, jenjang).lastInsertRowid);
  id.pkPemeriksa = buatUser('pk_anev364', 'PemeriksaAnev364', 'PK_MUDA');
  id.pkPemeriksa2 = buatUser('pk_anev2364', 'PemeriksaDua364', 'PK_MADYA');
  id.pkKetiga = buatUser('pk_ketiga364', 'PK Ketiga364', 'PK_MUDA');
  const buatKlienAktif = (pkId, nama, tglMulai, tglAkhir) => {
    const kid = Number(db.prepare(`INSERT INTO klien
      (no_registrasi,no_register_lama,nama,kategori,jenis_program,pk_id,
       status,tgl_mulai,tgl_akhir,tgl_daftar)
      VALUES (?,?,?,'Dewasa','PB',?,'Pembimbingan',?,?,?)`)
      .run('REG364-' + nama, 'PB.' + nama, nama, String(pkId),
        tglMulai, tglAkhir, tglMulai).lastInsertRowid);
    db.prepare(`INSERT INTO kedudukan_hukum
      (klien_id,tahap,jenis,program,tgl_mulai,tgl_akhir,pk_id,status)
      VALUES (?,'PASCA_AJUDIKASI','Pembimbingan PB','PB',?,?,?,'Aktif')`)
      .run(kid, tglMulai, tglAkhir, pkId);
    return kid;
  };
  id.klienWajlap = buatKlienAktif(id.pkA, 'WajlapA364',
    geserHari(-30), geserHari(300));
  id.klienH7 = buatKlienAktif(id.pkA, 'H7A364',
    geserHari(-300), geserHari(5));
  id.klienAktifB = buatKlienAktif(id.pkB, 'AktifB364',
    geserHari(-30), geserHari(5));
  id.klienBerakhir = Number(db.prepare(`INSERT INTO klien
    (no_registrasi,nama,kategori,jenis_program,pk_id,status,tgl_mulai,tgl_akhir)
    VALUES ('REG364-BerakhirA364','BerakhirA364','Dewasa','PB',?,
      'Pembimbingan',?,?)`)
    .run(String(id.pkA), geserHari(-400), geserHari(-30)).lastInsertRowid);
  db.prepare(`INSERT INTO litmas (klien_id,no_permintaan,pk_id,status,
      jenis_litmas,legacy_json)
    VALUES (?,'LIT364-BERAKHIR',?,'Selesai','PB',?)`)
    .run(id.klienBerakhir, id.pkA,
      JSON.stringify({ tgl_ekspirasi: geserHari(-10) }));
  // Sprint draft nomor kosong + surat tugas Srikandi (gerbang draft)
  db.prepare(`INSERT INTO surat_perintah (litmas_id,tugas_id,klien_id,pk_id,nomor)
    VALUES (?,?,?,?, 'WP.10.PAS.8/PK.07.01/…..')`)
    .run(id.litmasA, id.tugasA, id.klienA, id.pkA);
  db.prepare(`INSERT INTO dokumen (klien_id,litmas_id,jenis,nama_asli,
      nama_file,ukuran,mime,uploaded_by)
    VALUES (?,?,'Surat Tugas Srikandi','surat-tugas.pdf',
      'klien/uji/surat-tugas.pdf',100,'application/pdf',?)`)
    .run(id.klienA, id.litmasA, id.pkA);
  db.prepare(`INSERT INTO alur_kasus (klien_id,litmas_id,jenis_usulan,
      tahap,status,pk_id) VALUES (?,?,'PB','PELAKSANAAN','BERJALAN',?)`)
    .run(id.klienA, id.litmasA, id.pkA);
  const tahunIni = new Date().getFullYear();
  const buatSurat = (pkId, urut, perihal) => db.prepare(
    `INSERT INTO buku_surat_perintah (tahun,urut,nomor,tanggal_surat,
      perihal,pic_id,status) VALUES (?,?,?,date('now','localtime'),?,?,'TERCATAT')`)
    .run(tahunIni, urut, 'WP.10.PAS.8/PK.07.01/' + urut, perihal, pkId);
  buatSurat(id.pkA, 901, 'Surat Milik A364');
  buatSurat(id.pkB, 902, 'Surat Milik B364');
  id.jadwalTpp = Number(db.prepare(`INSERT INTO sidang_tpp
    (no_sidang,tanggal,waktu,jenis_sidang,status)
    VALUES ('TPP364',?,'09:00','LITMAS','Terjadwal')`)
    .run(geserHari(7)).lastInsertRowid);
  id.jadwalTutup = Number(db.prepare(`INSERT INTO sidang_tpp
    (no_sidang,tanggal,waktu,jenis_sidang,status,pendaftaran_ditutup_pada)
    VALUES ('TPP364TUTUP',?,'09:00','LITMAS','Terjadwal',
      datetime('now','localtime'))`).run(geserHari(8)).lastInsertRowid);
  db.close();
}

console.log('== Sandbox: detail tugas + bukti + klien + Mona ==');
sv = await jalankanServer(dir);
try {
  let x = await panggil(sv.base, '/api/mobile/v1/login', { metode: 'POST',
    body: { username: 'pk_contoh', password: 'pk123',
      perangkat_nama: 'HP Uji364', platform: 'android' } });
  cek('login PK terbit token', x.status === 200 && !!x.body.akses_token,
    JSON.stringify(x.body).slice(0, 200));
  const akses = x.body.akses_token;
  x = await panggil(sv.base, '/api/mobile/v1/login', { metode: 'POST',
    body: { username: 'pk_lain364', password: 'pk123' } });
  const aksesB = x.body.akses_token;

  // Tanpa token semua endpoint baru 401
  for (const [metode, jalur] of [['GET', `/api/mobile/v1/tugas/${id.tugasA}`],
      ['GET', `/api/mobile/v1/klien/${id.klienA}`],
      ['POST', '/api/mobile/v1/mona']]) {
    const y = await panggil(sv.base, jalur, { metode,
      body: metode === 'POST' ? { pertanyaan: 'halo' } : undefined });
    cek(`tanpa token 401 ${jalur}`, y.status === 401, y.status);
  }
  const tanpaTokenBukti = await unggahBukti(sv.base, id.tugasA, null, {});
  cek('tanpa token 401 unggah bukti', tanpaTokenBukti.status === 401);

  // Detail tugas sendiri + antar-PK tertutup
  x = await panggil(sv.base, `/api/mobile/v1/tugas/${id.tugasA}`, { token: akses });
  cek('detail tugas sendiri: langkah + bukti + berikutnya',
    x.status === 200 && x.body.tugas.id === id.tugasA
    && Array.isArray(x.body.tugas.langkah) && x.body.tugas.langkah.length >= 5
    && x.body.tugas.langkah.every(l => l.kunci && l.label
      && typeof l.selesai === 'boolean' && l.status_label)
    && Array.isArray(x.body.tugas.bukti) && x.body.tugas.bukti.length === 0
    && x.body.tugas.berikutnya && x.body.tugas.berikutnya.label,
    JSON.stringify(x.body).slice(0, 300));
  x = await panggil(sv.base, `/api/mobile/v1/tugas/${id.tugasB}`, { token: akses });
  cek('detail tugas PK lain 404', x.status === 404, x.status);
  x = await panggil(sv.base, `/api/mobile/v1/tugas/${id.tugasA}`, { token: aksesB });
  cek('detail tugas antar-PK sebaliknya 404', x.status === 404, x.status);

  // Unggah bukti berkoordinat + idempotensi
  const fieldBukti = { jenis_bukti: 'Foto Wawancara Klien',
    catatan_pelaksanaan: 'Wawancara di rumah klien 364',
    latitude: '-6.200000', longitude: '106.800000', akurasi: '8.5',
    diambil_pada: new Date().toISOString(), client_upload_id: 'uji-364-001' };
  x = await unggahBukti(sv.base, id.tugasA, akses, fieldBukti);
  cek('unggah bukti + koordinat tersimpan + detail terbaru',
    x.status === 200 && x.body.ok === true && x.body.bukti
    && x.body.bukti.jenis_label === 'Foto Wawancara Klien'
    && Math.abs(x.body.bukti.latitude - (-6.2)) < 1e-9
    && Math.abs(x.body.bukti.longitude - 106.8) < 1e-9
    && x.body.bukti.catatan === 'Wawancara di rumah klien 364'
    && !!x.body.bukti.diambil_pada && !!x.body.bukti.dibuat_pada
    && x.body.tugas.bukti.length === 1
    && x.body.tugas.status === 'DIPROSES',
    JSON.stringify(x.body).slice(0, 400));
  const buktiId = x.body.bukti && x.body.bukti.id;
  x = await unggahBukti(sv.base, id.tugasA, akses, fieldBukti);
  cek('kirim ulang client_upload_id sama = bukti existing, tidak dobel',
    x.status === 200 && x.body.sudah_ada === true
    && x.body.bukti.id === buktiId && x.body.tugas.bukti.length === 1,
    JSON.stringify(x.body).slice(0, 300));
  x = await unggahBukti(sv.base, id.tugasB, akses,
    { client_upload_id: 'uji-364-antar-pk' });
  cek('unggah bukti tugas PK lain tertolak 404', x.status === 404, x.status);
  x = await unggahBukti(sv.base, id.tugasA, akses,
    { jenis_bukti: 'Foto Selfie', client_upload_id: 'uji-364-jenis' });
  cek('jenis_bukti tidak dikenal ditolak 400', x.status === 400, x.status);
  x = await unggahBukti(sv.base, id.tugasA, akses,
    { latitude: '-91', longitude: '106.8', client_upload_id: 'uji-364-koord' });
  cek('koordinat di luar rentang ditolak 400', x.status === 400, x.status);
  x = await unggahBukti(sv.base, id.tugasA, akses,
    { jenis_bukti: 'penjamin', client_upload_id: 'uji-364-002' });
  cek('bukti tanpa koordinat diterima jujur tidak tercatat',
    x.status === 200 && x.body.bukti.jenis_label === 'Foto Penjamin'
    && x.body.bukti.latitude === null && x.body.bukti.longitude === null
    && x.body.tugas.bukti.length === 2,
    JSON.stringify(x.body).slice(0, 300));

  // Profil klien ringkas + penjamin + antar-PK tertutup
  x = await panggil(sv.base, `/api/mobile/v1/klien/${id.klienA}`, { token: akses });
  cek('profil klien ringkas + penjamin aktif, tanpa alamat/NIK',
    x.status === 200 && x.body.klien.nama === 'KlienA364'
    && !!x.body.klien.no_registrasi && x.body.klien.kategori === 'Dewasa'
    && !!x.body.klien.status_label && x.body.klien.program === 'PB'
    && 'wajib_lapor_berikut' in x.body.klien && !!x.body.klien.tgl_akhir
    && x.body.penjamin && x.body.penjamin.nama === 'PenjaminA364'
    && x.body.penjamin.hubungan === 'Istri'
    && x.body.penjamin.no_hp === '08120000364'
    && !JSON.stringify(x.body).includes('Alamat Rahasia')
    && !JSON.stringify(x.body).includes('3200000000000364'),
    JSON.stringify(x.body).slice(0, 400));
  x = await panggil(sv.base, `/api/mobile/v1/klien/${id.klienB}`, { token: akses });
  cek('profil klien PK lain 404', x.status === 404, x.status);

  // Mona caseload: tenggat memuat klien sendiri, bukan PK lain
  x = await panggil(sv.base, '/api/mobile/v1/mona', { metode: 'POST', token: akses,
    body: { pertanyaan: 'litmas yang mendekati tenggat', riwayat: [] } });
  cek('Mona tenggat caseload + tabel ternormalkan',
    x.status === 200 && typeof x.body.jawaban === 'string'
    && x.body.jawaban.includes('KlienA364')
    && !x.body.jawaban.includes('BambangB364')
    && x.body.tabel && Array.isArray(x.body.tabel.kolom)
    && Array.isArray(x.body.tabel.baris)
    && x.body.tabel.baris.every(r => Array.isArray(r)
      && r.every(c => typeof c === 'string'))
    && x.body.sensitif === false,
    JSON.stringify(x.body).slice(0, 400));
  x = await panggil(sv.base, '/api/mobile/v1/mona', { metode: 'POST', token: akses,
    body: { pertanyaan: 'cek klien BambangB364 dong',
      riwayat: [{ peran: 'pengguna', teks: 'halo mona' },
        { peran: 'mona', teks: 'Halo, siap membantu.' }] } });
  cek('Mona klien PK lain tidak ditemukan (caseload tertutup)',
    x.status === 200 && !/statusnya|Aktif Bimbingan/.test(x.body.jawaban || '')
    && /tidak (saya|aku) temukan|tidak ditemukan/.test(x.body.jawaban || ''),
    JSON.stringify(x.body).slice(0, 300));
  x = await panggil(sv.base, '/api/mobile/v1/mona', { metode: 'POST', token: akses,
    body: { pertanyaan: 'siapa penjamin klien KlienA364' } });
  cek('Mona penjamin caseload sensitif + tabel',
    x.status === 200 && x.body.sensitif === true
    && (x.body.jawaban || '').includes('PenjaminA364')
    && x.body.tabel && JSON.stringify(x.body.tabel).includes('08120000364'),
    JSON.stringify(x.body).slice(0, 400));
  x = await panggil(sv.base, '/api/mobile/v1/mona', { metode: 'POST', token: akses,
    body: { pertanyaan: 'x'.repeat(1001) } });
  cek('Mona pertanyaan terlalu panjang 400', x.status === 400, x.status);

  // --- Daftar Klien + persuratan + wajib lapor/H-7 (21:21-21:22) ---
  const PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n');
  const unggahForm = async (jalur, token, field, fileField, fileNama, fileType, fileBuf) => {
    const form = new FormData();
    for (const [k, v] of Object.entries(field || {})) form.append(k, String(v));
    if (fileField) form.append(fileField,
      new Blob([fileBuf || PDF], { type: fileType || 'application/pdf' }), fileNama || 'berkas.pdf');
    const r = await fetch(sv.base + jalur, { method: 'POST',
      headers: token ? { Authorization: 'Bearer ' + token } : {}, body: form });
    return { status: r.status, body: await r.json().catch(() => ({})) };
  };
  x = await panggil(sv.base, '/api/mobile/v1/klien', { token: akses });
  const namaDaftarA = (x.body.klien || []).map(k => k.nama);
  cek('daftar klien caseload sendiri, berakhir tidak tampil',
    x.status === 200 && namaDaftarA.includes('KlienA364')
    && namaDaftarA.includes('WajlapA364') && namaDaftarA.includes('H7A364')
    && !namaDaftarA.includes('BambangB364')
    && !namaDaftarA.includes('AktifB364')
    && !namaDaftarA.includes('BerakhirA364')
    && x.body.klien.every(k => 'status_label' in k && 'program' in k
      && 'wajib_lapor_berikut' in k && 'tgl_akhir' in k)
    && !JSON.stringify(x.body).includes('Alamat Rahasia')
    && !JSON.stringify(x.body).includes('3200000000000364')
    && !JSON.stringify(x.body).includes('08120000364'),
    JSON.stringify(namaDaftarA));
  x = await panggil(sv.base, '/api/mobile/v1/klien', { token: aksesB });
  const namaDaftarB = (x.body.klien || []).map(k => k.nama);
  cek('daftar klien antar-PK sebaliknya tertutup',
    namaDaftarB.includes('BambangB364') && namaDaftarB.includes('AktifB364')
    && !namaDaftarB.includes('KlienA364'), JSON.stringify(namaDaftarB));
  x = await panggil(sv.base,
    '/api/mobile/v1/klien?cari=' + encodeURIComponent('wajlapa364'),
    { token: akses });
  cek('cari nama tidak peka huruf menyaring',
    x.body.klien.length === 1 && x.body.klien[0].nama === 'WajlapA364',
    JSON.stringify(x.body).slice(0, 200));
  x = await panggil(sv.base,
    '/api/mobile/v1/klien?cari=' + encodeURIComponent('REG364-H7A364'),
    { token: akses });
  cek('cari nomor registrasi menyaring',
    x.body.klien.length === 1 && x.body.klien[0].nama === 'H7A364',
    JSON.stringify(x.body).slice(0, 200));
  x = await panggil(sv.base, '/api/mobile/v1/klien');
  cek('tanpa token 401 daftar klien', x.status === 401, x.status);

  x = await panggil(sv.base, `/api/mobile/v1/tugas/${id.tugasA}`, { token: akses });
  cek('detail tugas sprint nomor kosong + anev + finalisasi awal',
    x.body.tugas.sprint && x.body.tugas.sprint.nomor === null
    && x.body.tugas.sprint.tautan_draft === null
    && x.body.tugas.anev && x.body.tugas.anev.boleh_pilih_pemeriksa === true
    && x.body.tugas.anev.boleh_kirim_draft === true
    && x.body.tugas.anev.chat_readonly === true
    && x.body.tugas.finalisasi
    && x.body.tugas.finalisasi.boleh_upload_srikandi === false
    && x.body.tugas.finalisasi.boleh_update_nomor === false,
    JSON.stringify(x.body.tugas.sprint) + ' '
      + JSON.stringify(x.body.tugas.anev) + ' '
      + JSON.stringify(x.body.tugas.finalisasi));
  x = await panggil(sv.base,
    `/api/mobile/v1/tugas/${id.tugasA}/ambil-nomor-sprint`,
    { metode: 'POST', token: aksesB, body: {} });
  cek('ambil nomor sprint tugas PK lain 404', x.status === 404, x.status);
  x = await panggil(sv.base,
    `/api/mobile/v1/tugas/${id.tugasA}/ambil-nomor-sprint`,
    { metode: 'POST', token: akses, body: {} });
  const nomorSprint = x.body.nomor;
  cek('ambil nomor sprint berhasil + draft jujur null',
    x.status === 200 && /^WP\.10\.PAS\.8\/PK\.07\.01\/\d+$/.test(nomorSprint || '')
    && x.body.sudah_ada === false && x.body.tautan_draft === null
    && !!x.body.pesan_draft, JSON.stringify(x.body).slice(0, 300));
  x = await panggil(sv.base,
    `/api/mobile/v1/tugas/${id.tugasA}/ambil-nomor-sprint`,
    { metode: 'POST', token: akses, body: {} });
  cek('klik ulang sprint nomor sama tidak membakar nomor',
    x.body.nomor === nomorSprint && x.body.sudah_ada === true,
    JSON.stringify(x.body).slice(0, 200));
  x = await panggil(sv.base, `/api/mobile/v1/tugas/${id.tugasA}`, { token: akses });
  cek('detail tugas sprint nomor terisi sesudah ambil',
    x.body.tugas.sprint.nomor === nomorSprint,
    JSON.stringify(x.body.tugas.sprint));
  x = await panggil(sv.base, '/api/mobile/v1/surat-perintah', { token: akses });
  cek('buku surat perintah hanya milik sendiri',
    x.status === 200 && x.body.bisa_ambil === true
    && x.body.surat.some(s => s.perihal === 'Surat Milik A364')
    && x.body.surat.some(s => s.nomor === nomorSprint)
    && !x.body.surat.some(s => s.perihal === 'Surat Milik B364')
    && x.body.surat.every(s => s.status_label && 'tautan_draft' in s),
    JSON.stringify(x.body.surat).slice(0, 300));
  x = await panggil(sv.base, '/api/mobile/v1/surat-perintah/ambil',
    { metode: 'POST', token: akses, body: { perihal: '  ' } });
  cek('ambil surat perintah perihal kosong 400', x.status === 400, x.status);
  x = await panggil(sv.base, '/api/mobile/v1/surat-perintah/ambil',
    { metode: 'POST', token: akses, body: { perihal: 'Surat Umum A364' } });
  cek('ambil surat perintah umum sendiri berhasil',
    x.status === 200 && !!x.body.nomor && x.body.surat.perihal === 'Surat Umum A364',
    JSON.stringify(x.body).slice(0, 200));
  x = await panggil(sv.base, '/api/mobile/v1/wajib-lapor?rentang=minggu-ini',
    { token: akses });
  cek('wajib lapor minggu ini caseload + sudah_dicatat',
    x.status === 200 && x.body.wajib_lapor.some(w => w.klien_id === id.klienWajlap
      && w.sudah_dicatat === false && w.program === 'PB')
    && !x.body.wajib_lapor.some(w => w.klien_id === id.klienAktifB),
    JSON.stringify(x.body.wajib_lapor).slice(0, 300));
  x = await panggil(sv.base, '/api/mobile/v1/wajib-lapor?rentang=bulan-ini',
    { token: akses });
  cek('wajib lapor rentang tidak sah 400', x.status === 400, x.status);
  x = await panggil(sv.base, '/api/mobile/v1/pengakhiran-h7', { token: akses });
  cek('pengakhiran H-7 caseload sendiri',
    x.status === 200 && x.body.pengakhiran.some(p => p.klien_id === id.klienH7
      && p.program === 'PB' && !!p.tgl_pengingat_h7)
    && !x.body.pengakhiran.some(p => p.klien_id === id.klienAktifB),
    JSON.stringify(x.body.pengakhiran).slice(0, 300));
  x = await panggil(sv.base, '/api/mobile/v1/pengakhiran-h7');
  cek('tanpa token 401 H-7', x.status === 401, x.status);

  // --- Anev + chat (21:23) ---
  x = await panggil(sv.base,
    `/api/mobile/v1/anev/pemeriksa?tugas_id=${id.tugasA}`, { token: akses });
  const poolId = (x.body.pemeriksa || []).map(p => p.id);
  cek('pool pemeriksa valid, sendiri + jenjang bawah tidak ada',
    x.status === 200 && poolId.includes(id.pkPemeriksa)
    && poolId.includes(id.pkPemeriksa2)
    && !poolId.includes(id.pkA) && !poolId.includes(id.pkB)
    && x.body.pemeriksa.every(p => p.nama && p.jenjang_label),
    JSON.stringify(x.body.pemeriksa).slice(0, 300));
  x = await unggahForm(`/api/mobile/v1/tugas/${id.tugasA}/anev/kirim-draft`,
    akses, { pemeriksa_id: id.pkA }, 'draft', 'draft.pdf');
  cek('kirim draft pemeriksa diri sendiri ditolak', x.status === 400, x.status);
  x = await unggahForm(`/api/mobile/v1/tugas/${id.tugasA}/anev/kirim-draft`,
    akses, { pemeriksa_id: id.pkB }, 'draft', 'draft.pdf');
  cek('kirim draft pemeriksa jenjang bawah ditolak', x.status === 400, x.status);
  x = await unggahForm(`/api/mobile/v1/tugas/${id.tugasA}/anev/kirim-draft`,
    akses, { pemeriksa_id: id.pkPemeriksa });
  cek('kirim draft tanpa file ditolak 400', x.status === 400, x.status);
  x = await unggahForm(`/api/mobile/v1/tugas/${id.tugasA}/anev/kirim-draft`,
    akses, { pemeriksa_id: id.pkPemeriksa }, 'draft', 'draft.pdf');
  cek('kirim draft berhasil status menunggu pemeriksa',
    x.status === 200 && x.body.anev.pemeriksa_nama === 'PemeriksaAnev364'
    && /Menunggu pemeriksa/.test(x.body.anev.status_label)
    && x.body.anev.boleh_chat === true
    && x.body.tugas.anev.pemeriksa_nama === 'PemeriksaAnev364',
    JSON.stringify(x.body).slice(0, 400));
  // Login pemeriksa + PK ketiga untuk chat
  const loginPk = async (u) => (await panggil(sv.base,
    '/api/mobile/v1/login', { metode: 'POST',
      body: { username: u, password: 'pk123' } })).body.akses_token;
  const aksesPemeriksa = await loginPk('pk_anev364');
  const aksesKetiga = await loginPk('pk_ketiga364');
  x = await panggil(sv.base, `/api/mobile/v1/tugas/${id.tugasA}/anev/chat`,
    { metode: 'POST', token: akses,
      body: { teks: 'Mohon diperiksa ya, rahasiachat364' } });
  cek('chat penulis terkirim', x.status === 200
    && x.body.pesan.milik_saya === true
    && x.body.pesan.teks.includes('rahasiachat364'),
    JSON.stringify(x.body).slice(0, 200));
  x = await panggil(sv.base, `/api/mobile/v1/tugas/${id.tugasA}/anev/chat`,
    { metode: 'POST', token: aksesPemeriksa,
      body: { teks: 'Siap, saya periksa.' } });
  cek('chat pemeriksa terkirim', x.status === 200
    && x.body.pesan.pengirim_nama === 'PemeriksaAnev364',
    JSON.stringify(x.body).slice(0, 200));
  x = await panggil(sv.base, `/api/mobile/v1/tugas/${id.tugasA}/anev/chat`,
    { token: akses });
  cek('chat terbaca dua arah + pesan sistem',
    x.status === 200 && x.body.readonly === false
    && x.body.pesan.some(p => p.pengirim_nama === 'Sistem')
    && x.body.pesan.some(p => p.teks.includes('rahasiachat364'))
    && x.body.pesan.some(p => p.teks === 'Siap, saya periksa.'),
    JSON.stringify(x.body.pesan).slice(0, 400));
  x = await panggil(sv.base, `/api/mobile/v1/tugas/${id.tugasA}/anev/chat`,
    { token: aksesKetiga });
  cek('chat PK ketiga 404', x.status === 404, x.status);
  x = await panggil(sv.base, `/api/mobile/v1/tugas/${id.tugasA}/anev/chat`,
    { metode: 'POST', token: aksesKetiga, body: { teks: 'ikut' } });
  cek('kirim chat PK ketiga 404', x.status === 404, x.status);

  // Putusan Perlu Perbaikan disiapkan di DB (putusan manusia web),
  // revisi ke pemeriksa beda ditolak, ke pemeriksa sama berhasil.
  {
    const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
    db.prepare(`INSERT INTO anev_litmas (litmas_id,pemeriksa_id,hasil,catatan,versi_diperiksa)
      VALUES (?,?, 'PERLU_PERBAIKAN','Perbaiki bab kesimpulan',1)`)
      .run(id.litmasA, id.pkPemeriksa);
    db.close();
  }
  x = await unggahForm(`/api/mobile/v1/tugas/${id.tugasA}/anev/kirim-draft`,
    akses, { pemeriksa_id: id.pkPemeriksa2 }, 'draft', 'revisi.pdf');
  cek('revisi ke pemeriksa beda ditolak', x.status === 400, x.status);
  x = await unggahForm(`/api/mobile/v1/tugas/${id.tugasA}/anev/kirim-draft`,
    akses, { pemeriksa_id: id.pkPemeriksa }, 'draft', 'revisi.pdf');
  cek('revisi ke pemeriksa sama berhasil',
    x.status === 200 && x.body.anev.pemeriksa_nama === 'PemeriksaAnev364',
    JSON.stringify(x.body).slice(0, 300));

  // --- Sidang TPP (21:23): belum Layak ditolak, Layak bisa daftar ---
  x = await panggil(sv.base, '/api/mobile/v1/sidang-tpp', { token: akses });
  cek('jadwal sidang TPP + pendaftaran terbuka',
    x.status === 200 && x.body.jadwal.some(j => j.id === id.jadwalTpp
      && j.pendaftaran_terbuka === true && j.status_label && j.judul)
    && x.body.jadwal.some(j => j.id === id.jadwalTutup
      && j.pendaftaran_terbuka === false)
    && Array.isArray(x.body.pendaftaran_saya),
    JSON.stringify(x.body.jadwal).slice(0, 300));
  x = await panggil(sv.base,
    `/api/mobile/v1/sidang-tpp/${id.jadwalTpp}/daftar`,
    { metode: 'POST', token: akses,
      body: { tugas_id: id.tugasA, deskripsi: 'Usulan PB', risiko: 'Sedang' } });
  cek('daftar TPP belum Layak ditolak', x.status === 400, x.status);
  x = await panggil(sv.base,
    `/api/mobile/v1/sidang-tpp/${id.jadwalTpp}/daftar`,
    { metode: 'POST', token: aksesB,
      body: { tugas_id: id.tugasA, risiko: 'Sedang' } });
  cek('daftar TPP tugas PK lain 404', x.status === 404, x.status);
  {
    const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
    db.prepare(`INSERT INTO anev_litmas (litmas_id,pemeriksa_id,hasil,versi_diperiksa)
      VALUES (?,?, 'LAYAK_SIDANG',2)`).run(id.litmasA, id.pkPemeriksa);
    db.prepare("UPDATE litmas SET pemohon='Rutan Uji364', rekomendasi='Layak PB', kelengkapan='Lengkap' WHERE id=?")
      .run(id.litmasA);
    db.close();
  }
  x = await panggil(sv.base, `/api/mobile/v1/tugas/${id.tugasA}/anev/chat`,
    { metode: 'POST', token: akses, body: { teks: 'sudah layak' } });
  cek('chat read-only sesudah Layak 409', x.status === 409, x.status);
  x = await panggil(sv.base,
    `/api/mobile/v1/sidang-tpp/${id.jadwalTpp}/daftar`,
    { metode: 'POST', token: akses,
      body: { tugas_id: id.tugasA, deskripsi: 'Usulan PB',
        rekomendasi: 'Layak PB', kelengkapan: 'Lengkap',
        risiko: 'Ngawur', jenis_usulan: 'PALSU', asal_permohonan: 'PALSU' } });
  cek('daftar TPP risiko tidak sah ditolak', x.status === 400, x.status);
  x = await panggil(sv.base,
    `/api/mobile/v1/sidang-tpp/${id.jadwalTutup}/daftar`,
    { metode: 'POST', token: akses,
      body: { tugas_id: id.tugasA, risiko: 'Sedang' } });
  cek('daftar TPP jadwal tertutup ditolak', x.status === 400, x.status);
  x = await panggil(sv.base,
    `/api/mobile/v1/sidang-tpp/${id.jadwalTpp}/daftar`,
    { metode: 'POST', token: akses,
      body: { tugas_id: id.tugasA, deskripsi: 'Usulan PB',
        rekomendasi: 'Layak PB', kelengkapan: 'Lengkap',
        risiko: 'Sedang', jenis_usulan: 'PALSU', asal_permohonan: 'PALSU' } });
  cek('daftar TPP Layak caseload + jenis/asal otomatis',
    x.status === 200 && x.body.pendaftaran.klien_nama === 'KlienA364'
    && x.body.pendaftaran.jenis_usulan === 'PB'
    && x.body.pendaftaran.asal_permohonan === 'Rutan Uji364'
    && x.body.pendaftaran.keputusan_label === 'Belum diputuskan',
    JSON.stringify(x.body).slice(0, 400));
  x = await panggil(sv.base,
    `/api/mobile/v1/sidang-tpp/${id.jadwalTpp}/daftar`,
    { metode: 'POST', token: akses,
      body: { tugas_id: id.tugasA, risiko: 'Sedang' } });
  cek('daftar TPP dobel ditolak', x.status === 400, x.status);

  // --- Finalisasi (21:24): sebelum diputuskan ditolak ---
  x = await unggahForm(`/api/mobile/v1/tugas/${id.tugasA}/srikandi`,
    aksesB, {}, 'laporan_final', 'final.pdf');
  cek('upload final antar-PK 404', x.status === 404, x.status);
  x = await unggahForm(`/api/mobile/v1/tugas/${id.tugasA}/srikandi`,
    akses, {}, 'laporan_final', 'final.pdf');
  cek('upload final sebelum diputuskan 409', x.status === 409, x.status);
  x = await panggil(sv.base,
    `/api/mobile/v1/tugas/${id.tugasA}/nomor-registrasi-litmas`,
    { metode: 'POST', token: akses,
      body: { nomor: 'WP.10.PAS.8/PK.07.01/777/' + new Date().getFullYear() } });
  cek('update nomor sebelum final 409', x.status === 409, x.status);
  {
    const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
    db.prepare("UPDATE sidang_klien SET keputusan='Disetujui', tanggal_keputusan=date('now','localtime') WHERE litmas_id=?")
      .run(id.litmasA);
    db.close();
  }
  x = await panggil(sv.base, '/api/mobile/v1/sidang-tpp', { token: akses });
  cek('keputusan Operator tampil di pendaftaran saya',
    x.body.pendaftaran_saya.some(p => p.klien_nama === 'KlienA364'
      && p.keputusan_label === 'Disetujui'),
    JSON.stringify(x.body.pendaftaran_saya).slice(0, 300));
  x = await panggil(sv.base, '/api/mobile/v1/sidang-tpp', { token: aksesB });
  cek('pendaftaran PK lain tidak tampil',
    !x.body.pendaftaran_saya.some(p => p.klien_nama === 'KlienA364'),
    JSON.stringify(x.body.pendaftaran_saya).slice(0, 200));
  x = await panggil(sv.base, `/api/mobile/v1/tugas/${id.tugasA}`, { token: akses });
  cek('finalisasi boleh upload sesudah diputuskan',
    x.body.tugas.finalisasi.boleh_upload_srikandi === true,
    JSON.stringify(x.body.tugas.finalisasi));
  x = await unggahForm(`/api/mobile/v1/tugas/${id.tugasA}/srikandi`,
    akses, {}, 'laporan_final', 'final.pdf');
  cek('upload final caseload -> tugas Selesai turunan',
    x.status === 200 && x.body.tugas.status === 'SELESAI'
    && x.body.tugas.finalisasi.boleh_update_nomor === true
    && x.body.tugas.finalisasi.boleh_upload_srikandi === false,
    JSON.stringify(x.body.tugas && x.body.tugas.status) + ' '
      + JSON.stringify(x.body.tugas && x.body.tugas.finalisasi));
  x = await panggil(sv.base,
    `/api/mobile/v1/tugas/${id.tugasA}/nomor-registrasi-litmas`,
    { metode: 'POST', token: akses, body: { nomor: 'ngawur' } });
  cek('update nomor format salah 400', x.status === 400, x.status);
  const nomorReg = 'WP.10.PAS.8/PK.07.01/777/' + new Date().getFullYear();
  x = await panggil(sv.base,
    `/api/mobile/v1/tugas/${id.tugasA}/nomor-registrasi-litmas`,
    { metode: 'POST', token: aksesB, body: { nomor: nomorReg } });
  cek('update nomor antar-PK 404', x.status === 404, x.status);
  x = await panggil(sv.base,
    `/api/mobile/v1/tugas/${id.tugasA}/nomor-registrasi-litmas`,
    { metode: 'POST', token: akses, body: { nomor: nomorReg } });
  cek('update nomor sesudah final berhasil',
    x.status === 200 && x.body.nomor_registrasi_litmas === nomorReg
    && x.body.tugas.finalisasi.nomor_registrasi_litmas === nomorReg,
    JSON.stringify(x.body).slice(0, 300));

  // --- Catat wajib lapor dari HP (21:25) ---
  const hariIniIso = geserHari(0);
  x = await unggahForm(`/api/mobile/v1/klien/${id.klienWajlap}/wajib-lapor`,
    aksesB, { tanggal: hariIniIso, catatan: 'bukan caseload' });
  cek('catat wajib lapor antar-PK 404', x.status === 404, x.status);
  x = await unggahForm(`/api/mobile/v1/klien/${id.klienA}/wajib-lapor`,
    akses, { tanggal: hariIniIso, catatan: 'belum aktif' });
  cek('catat wajib lapor bukan Aktif Bimbingan ditolak',
    x.status === 409, x.status);
  x = await unggahForm(`/api/mobile/v1/klien/${id.klienWajlap}/wajib-lapor`,
    akses, { tanggal: hariIniIso, catatan: 'Hadir, sehat rahasiawajlap364' },
    'foto', 'wajlap.jpg', 'image/jpeg', JPG);
  const berikutWajlap = x.body.wajib_lapor_berikut;
  cek('catat wajib lapor caseload + jadwal berikut turunan',
    x.status === 200 && !!berikutWajlap && berikutWajlap > hariIniIso
    && x.body.catatan.tanggal === hariIniIso
    && x.body.catatan.catatan.includes('rahasiawajlap364')
    && !!x.body.foto_dokumen_id,
    JSON.stringify(x.body).slice(0, 400));
  x = await unggahForm(`/api/mobile/v1/klien/${id.klienWajlap}/wajib-lapor`,
    akses, { tanggal: hariIniIso, catatan: 'Hadir, koreksi catatan' });
  cek('catat wajib lapor dobel tanggal memperbarui, bukan dobel',
    x.status === 200 && x.body.sudah_dicatat_sebelumnya === true
    && x.body.catatan.catatan === 'Hadir, koreksi catatan'
    && x.body.wajib_lapor_berikut === berikutWajlap,
    JSON.stringify(x.body).slice(0, 300));
  x = await panggil(sv.base, '/api/mobile/v1/wajib-lapor?rentang=minggu-ini',
    { token: akses });
  cek('wajib lapor tercatat tidak lagi jatuh tempo minggu ini',
    !x.body.wajib_lapor.some(w => w.klien_id === id.klienWajlap),
    JSON.stringify(x.body.wajib_lapor).slice(0, 300));
  for (const [metode, jalur] of [
      ['GET', '/api/mobile/v1/surat-perintah'],
      ['GET', '/api/mobile/v1/wajib-lapor'],
      ['GET', '/api/mobile/v1/sidang-tpp'],
      ['GET', `/api/mobile/v1/anev/pemeriksa?tugas_id=${id.tugasA}`],
      ['GET', `/api/mobile/v1/tugas/${id.tugasA}/anev/chat`]]) {
    const y = await panggil(sv.base, jalur, { metode });
    cek(`tanpa token 401 ${jalur.split('?')[0]}`, y.status === 401, y.status);
  }

  // Host publik tetap 404 untuk API mobile (http mentah: fetch
  // mengabaikan header Host kiriman)
  const { request } = await import('node:http');
  const statusHostPublik = await new Promise((resolve) => {
    const r = request({ host: '127.0.0.1', port: sv.port,
      path: `/api/mobile/v1/tugas/${id.tugasA}`,
      headers: { Host: 'elbar.my.id', Authorization: 'Bearer ' + akses } },
      (resp) => { resp.resume(); resp.on('end', () => resolve(resp.statusCode)); });
    r.on('error', () => resolve(0)); r.end();
  });
  cek('Host publik API mobile 404', statusHostPublik === 404, statusHostPublik);
} finally { await sv.berhenti(); }

console.log('== Sandbox: audit + simpanan bukti ==');
{
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const audit = db.prepare("SELECT detail FROM audit_log WHERE modul='Mobile'")
    .all().map(r => r.detail || '').join(' | ');
  cek('audit bukti + Mona tercatat tanpa nilai sensitif',
    /Bukti foto/.test(audit) && /Chatbot Mona/.test(audit)
    && !audit.includes('-6.2') && !audit.includes('106.8')
    && !audit.includes('Wawancara di rumah klien')
    && !audit.includes('mendekati tenggat')
    && !audit.includes('wajlapa364')
    && !audit.includes('rahasiachat364')
    && !audit.includes('rahasiawajlap364')
    && !audit.includes('Surat Umum A364'), audit.slice(0, 300));
  const dok = db.prepare(`SELECT jenis, koordinat_lat, koordinat_lng,
      koordinat_sumber, nama_file FROM dokumen
    WHERE jenis='Foto Wawancara Klien'`).all();
  cek('dokumen bukti satu pintu + koordinat GPS + folder terklasifikasi',
    dok.length === 1 && Math.abs(dok[0].koordinat_lat - (-6.2)) < 1e-9
    && dok[0].koordinat_sumber === 'GPS'
    && String(dok[0].nama_file).includes('klien/'),
    JSON.stringify(dok));
  const antre = db.prepare('SELECT COUNT(*) c FROM mobile_upload_bukti').get().c;
  cek('antre idempoten tercatat sekali per client_upload_id', antre === 2, antre);
  db.close();
}

console.log(`\nHasil v3.64: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
