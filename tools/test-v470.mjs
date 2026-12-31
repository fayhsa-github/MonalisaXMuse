// v4.70 — Referensi perkara KUHP 2023 ayat + huruf +
// pendampingan selesai manual dipulihkan + asesmen
// pendampingan dihilangkan (12:15 WIB) + klien berakhir
// masuk Litmas lagi klien baru nomor register baru dari
// data lama (12:16 WIB).
// deskripsi bisa dipilih/dicari di Assign Layanan
// registrasi (Fayhsa 30 Des 2026 12:10 WIB) + hasil OCR
// upload berbeda jenis layanan tidak memblokir simpan
// (12:11 WIB). Sandbox generik, data live tidak diubah.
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
    + (ok ? '' : ' ' + String(info).slice(0, 700))); };
const tidur = ms => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
for (const f of ['public/app.js', 'server.js',
  'lib/ref-pasal-kuhp2023-v470.js', 'lib/ref-tindak-pidana.js',
  'lib/pasal-majemuk-v394.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.71', app.includes("APP_VERSION = 'v5.01'"));

// --- Unit modul rincian satu sumber ---
const lib = require(path.join(akar,
  'lib/ref-pasal-kuhp2023-v470.js'));
const rincian = lib.RINCIAN_KUHP2023_V470;
cek('rincian ayat/huruf KUHP 2023 banyak + kunci unik + deskripsi',
  rincian.length >= 100
  && new Set(rincian.map(r => r.slice(0, 3).join('|'))).size
    === rincian.length
  && rincian.every(r => r[0] && r[3] && r[3].length > 25)
  && rincian.some(r => r[0] === '477' && r[1] === '1' && r[2] === 'f')
  && rincian.some(r => r[0] === '415' && r[2] === 'b')
  && rincian.some(r => r[0] === '473' && r[1] === '2' && r[2] === 'b'),
  String(rincian.length));
cek('teks pasal ayat huruf lengkap',
  lib.teksPasalRefV470({ pasal: '477', ayat: '1', huruf: 'f',
    undang_undang: 'UU No. 1 Tahun 2023' })
    === 'Pasal 477 ayat (1) huruf f UU No. 1 Tahun 2023'
  && lib.teksPasalRefV470({ pasal: '415', huruf: 'b',
    undang_undang: 'UU No. 1 Tahun 2023' })
    === 'Pasal 415 huruf b UU No. 1 Tahun 2023');
cek('parse ketikan pasal/ayat/huruf',
  JSON.stringify(lib.parsePasalAyatHurufV470(
    '477 ayat 1 huruf f'))
    === JSON.stringify({ pasal: '477', ayat: '1', huruf: 'f' })
  && JSON.stringify(lib.parsePasalAyatHurufV470('Pasal 415 huruf b'))
    === JSON.stringify({ pasal: '415', ayat: null, huruf: 'b' })
  && lib.parsePasalAyatHurufV470('pencurian malam') === null);
const majemuk = require(path.join(akar,
  'lib/pasal-majemuk-v394.js'));
const daftar = majemuk.pisahPasalJoV394(
  'Pasal 477 ayat (1) huruf f jo. Pasal 415 huruf b '
  + 'UU No. 1 Tahun 2023');
cek('daftar pasal jo. mempertahankan ayat/huruf',
  daftar.length === 2
  && daftar[0].teks.includes('ayat (1) huruf f')
  && daftar[0].ayat === '1' && daftar[0].huruf === 'f'
  && daftar[1].huruf === 'b',
  JSON.stringify(daftar));

// --- Sweep UI/server OCR tidak memblokir ---
cek('OCR beda kelompok tidak memblokir simpan (web+server)',
  !app.includes('tidak cocok kelompok layanan ini')
  && !server.includes('tidak cocok kelompok layanan ini')
  && app.includes('tetap bisa disimpan')
  && server.includes('TIDAK memblokir simpan'));
cek('pendampingan pulih + tanpa asesmen + modal Pelaksanaan (web+server)',
  app.includes("label: 'Pelaksanaan Pendampingan'")
  && app.includes("openModal('Pelaksanaan Pendampingan'")
  && app.includes('1. Bukti Pendampingan')
  && app.includes('2. Form Laporan Pendampingan')
  && app.includes('Generate Laporan — Selesai Otomatis')
  && app.includes('tanpa Sidang TPP')
  && app.includes('pendampingan470')
  && server.includes('pulihkanTugasPendampinganV470')
  && server.includes('Pendampingan tidak memakai asesmen')
  && server.includes("/api/tugas/:id/bukti-pendampingan"));
cek('klien berakhir jadi klien baru data lama (web+server)',
  app.includes('Buat Klien Baru dari Data Lama')
  && app.includes('klien_sebelumnya_id')
  && server.includes('klien_sebelumnya_id')
  && server.includes("klienKeaktifan(klienLama470.id) !== 'berakhir'"));
cek('pencarian referensi ayat/huruf/deskripsi web+server',
  app.includes('477 ayat 1 huruf f')
  && app.includes('r.deskripsi || r.nama_baku')
  && server.includes('parsePasalAyatHurufV470')
  && server.includes("'huruf', 'deskripsi'"));

// --- Integrasi sandbox data generik ---
const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v470-'));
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
  const port = 33470 + Math.floor(Math.random() * 300);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'test-v470-rahasia-sandbox' };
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
  const rincianDb = db.prepare(`SELECT COUNT(*) c
    FROM ref_tindak_pidana WHERE dasar_hukum='KUHP_BARU'
      AND status='AKTIF' AND deskripsi IS NOT NULL
      AND TRIM(deskripsi)<>''`).get().c;
  const berHuruf = db.prepare(`SELECT COUNT(*) c
    FROM ref_tindak_pidana WHERE dasar_hukum='KUHP_BARU'
      AND huruf IS NOT NULL AND huruf<>''`).get().c;
  const f477 = db.prepare(`SELECT * FROM ref_tindak_pidana
    WHERE pasal='477' AND ayat='1' AND huruf='f'`).get();
  cek('migrasi rincian ayat/huruf/deskripsi KUHP 2023 di DB',
    rincianDb >= 200 && berHuruf >= 40 && !!f477
    && /merusak|memanjat/.test(f477.deskripsi),
    JSON.stringify({ rincianDb, berHuruf, f477 }));
  const pkA = db.prepare(
    "SELECT * FROM users WHERE username='pk_contoh'").get();
  const klien = db.prepare(`INSERT INTO klien
    (no_registrasi, nama, kategori, jenis_kelamin, tgl_lahir,
     tempat_lahir, alamat, pk_id, status, jenis_program)
    VALUES ('9702/AN/XII/2026', 'Anak Contoh470', 'Anak', 'L',
     '2012-01-01', 'Jakarta', 'Alamat Contoh470', ?, 'Pendampingan',
     'PENDAMPINGAN')`)
    .run(String(pkA.id)).lastInsertRowid;
  // Lampiran utama hasil OCR kelompok lain (pembimbingan)
  // untuk layanan pendampingan: tidak boleh memblokir.
  const dokBeda = db.prepare(`INSERT INTO dokumen
    (klien_id, jenis, nama_asli, nama_file, kelompok_lampiran,
     peran_lampiran)
    VALUES (?, 'Dokumen Usulan', 'surat-contoh470.pdf',
     'surat-contoh470.pdf', 'pembimbingan', 'UTAMA')`)
    .run(klien).lastInsertRowid;
  // v4.70 pendampingan terdaftar diklik Selesai manual lama,
  // surat perintah/laporan belum ada.
  const kedPdp470 = db.prepare(`INSERT INTO kedudukan_hukum
    (klien_id, tahap, jenis, program, status, pk_id)
    VALUES (?, 'PRA_AJUDIKASI', 'Pendampingan Pengadilan',
     'PENDAMPINGAN', 'Aktif', ?)`)
    .run(klien, String(pkA.id)).lastInsertRowid;
  const pdp470 = db.prepare(`INSERT INTO pendampingan
    (klien_id, kedudukan_id, jenis, pk_id, status, hasil)
    VALUES (?, ?, 'Pendampingan.PN', ?, 'Selesai', NULL)`)
    .run(klien, kedPdp470, String(pkA.id)).lastInsertRowid;
  const tugasPdp470 = db.prepare(`INSERT INTO tugas_pk
    (pk_id, klien_id, kedudukan_id, jenis_tugas, status,
     tgl_selesai)
    VALUES (?, ?, ?, 'Pendampingan Pengadilan', 'SELESAI',
     '2026-12-29')`)
    .run(pkA.id, klien, kedPdp470).lastInsertRowid;
  // v4.70 klien Dewasa Berakhir lengkap (data lama).
  const kel470 = db.prepare(
    'SELECT id FROM kelurahan ORDER BY id LIMIT 1').get();
  const klienBerakhir470 = db.prepare(`INSERT INTO klien
    (no_registrasi, no_register_lama, nama, nik, kategori,
     jenis_kelamin, tgl_lahir, tempat_lahir, kewarganegaraan,
     agama, pekerjaan, pendidikan_terakhir, minat_bakat,
     alamat, kelurahan_id, no_hp, jenis_program, status,
     tgl_mulai, tgl_akhir)
    VALUES ('0123/DW/I/2024', 'PB.123/2024',
     'Klien Berakhir Contoh470', '3173000000000470', 'Dewasa',
     'L', '1990-01-01', 'Jakarta', 'Indonesia', 'Islam',
     'Wiraswasta', 'SMA', 'Otomotif', 'Alamat Lama470', ?,
     '6281200000470', 'PB', 'Selesai', '2024-01-10',
     '2025-01-10')`).run(kel470.id).lastInsertRowid;
  db.prepare(`INSERT INTO kedudukan_hukum
    (klien_id, tahap, jenis, program, tgl_mulai, tgl_akhir,
     status)
    VALUES (?, 'PASCA_AJUDIKASI', 'Pembimbingan', 'PB',
     '2024-01-10', '2025-01-10', 'Aktif')`)
    .run(klienBerakhir470);
  db.close();
  sv = await jalankan();
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Admin TU sandbox', admin.ok);
  const panggil = async (metode, url, body) => {
    const r = await fetch(sv.base + url, { method: metode,
      headers: { Cookie: admin.cookie,
        'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined });
    return { r, body: await r.json().catch(() => ({})) };
  };
  let x = await panggil('GET', '/api/ref-form/tindak-pidana?q='
    + encodeURIComponent('477 ayat 1 huruf f')
    + '&limit=20&untuk_form=1');
  cek('cari persis pasal+ayat+huruf',
    x.r.ok && (x.body.rows || []).length === 1
    && x.body.rows[0].huruf === 'f'
    && /merusak|memanjat/.test(x.body.rows[0].deskripsi),
    JSON.stringify(x.body).slice(0, 500));
  const refF = x.body.rows[0];
  x = await panggil('GET', '/api/ref-form/tindak-pidana?q='
    + encodeURIComponent('pencurian malam')
    + '&limit=20&untuk_form=1');
  cek('cari kata deskripsi menemukan ayat/hurufnya',
    x.r.ok && (x.body.rows || []).some(r => r.pasal === '477'
      && r.ayat === '1' && r.huruf === 'e'),
    JSON.stringify((x.body.rows || []).map(
      r => [r.pasal, r.ayat, r.huruf])));
  x = await panggil('GET', '/api/ref-form/tindak-pidana?q='
    + encodeURIComponent('Pasal 415 huruf b')
    + '&limit=20&untuk_form=1');
  cek('cari huruf tanpa ayat',
    x.r.ok && (x.body.rows || []).length === 1
    && /anak/i.test(x.body.rows[0].deskripsi),
    JSON.stringify(x.body).slice(0, 400));
  // Assign Layanan memilih rincian ayat/huruf + lampiran
  // OCR beda kelompok: simpan harus jalan.
  x = await panggil('POST', '/api/klien/' + klien + '/layanan', {
    jenis_layanan: 'Pendampingan Pengadilan',
    tgl_mulai: '2026-12-30',
    asal_permintaan: 'Pengadilan Contoh470',
    daftar_pasal: [{ teks: 'Pasal 477 ayat (1) huruf f '
      + 'UU No. 1 Tahun 2023',
      ref_tindak_pidana_id: refF.id }],
    dokumen_usulan_lampiran: [{ id: Number(dokBeda),
      peran: 'UTAMA' }],
  });
  cek('nomor registrasi pendampingan format standar PEND.PN.A',
    /^\d+\/PEND\.PN\.A\/30\/XII\/2026$/
      .test(x.body.no_register_layanan || ''),
    JSON.stringify(x.body.no_register_layanan));
  cek('assign ayat/huruf + OCR beda jenis tetap tersimpan',
    x.r.ok && (x.body.pasal_gabungan || '')
      .includes('ayat (1) huruf f')
    && (x.body.daftar_pasal || [])[0]?.huruf === 'f'
    && /merusak|memanjat/.test(
      (x.body.daftar_pasal || [])[0]?.deskripsi || ''),
    JSON.stringify(x.body).slice(0, 700));
  const kedId = x.body.kedudukan_id;
  const db2 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const dokSesudah = db2.prepare(
    'SELECT * FROM dokumen WHERE id=?').get(Number(dokBeda));
  db2.close();
  // --- v4.70 pendampingan pulih + bukti + tanpa asesmen ---
  const pk470 = await login(sv.base, 'pk_contoh', 'pk123');
  cek('login PK sandbox v4.70', pk470.ok);
  const panggilPk = async (metode, url, body) => {
    const r = await fetch(sv.base + url, { method: metode,
      headers: { Cookie: pk470.cookie,
        'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined });
    return { r, body: await r.json().catch(() => ({})) };
  };
  x = await panggilPk('GET', '/api/tugas/' + tugasPdp470);
  cek('tugas pendampingan Selesai manual dipulihkan DIPROSES',
    x.r.ok && x.body.status === 'DIPROSES'
    && x.body.selesai_otomatis?.layanan === 'PENDAMPINGAN'
    && !x.body.selesai_otomatis?.selesai,
    JSON.stringify(x.body).slice(0, 400));
  const db470a = new DatabaseSync(
    path.join(dir, 'data', 'monalisa.db'));
  const pdpSesudah = db470a.prepare(
    'SELECT status FROM pendampingan WHERE id=?').get(pdp470);
  const tugasSesudah = db470a.prepare(
    'SELECT status, tgl_selesai FROM tugas_pk WHERE id=?')
    .get(tugasPdp470);
  db470a.close();
  cek('status tersimpan tugas+pendampingan ikut pulih',
    tugasSesudah.status === 'DIPROSES'
    && !tugasSesudah.tgl_selesai
    && pdpSesudah.status === 'Berjalan',
    JSON.stringify({ tugasSesudah, pdpSesudah }));
  x = await panggilPk('GET',
    '/api/tugas/' + tugasPdp470 + '/laporan-pendampingan');
  cek('laporan pendampingan bisa dibuka lagi',
    x.r.ok && x.body.boleh_isi === true,
    JSON.stringify(x.body).slice(0, 300));
  const fd470 = new FormData();
  fd470.append('file', new Blob(['%PDF-1.4 bukti contoh470'],
    { type: 'application/pdf' }), 'bukti-contoh470.pdf');
  fd470.append('catatan', 'Bukti pendampingan contoh470');
  const rBukti470 = await fetch(sv.base + '/api/tugas/'
    + tugasPdp470 + '/bukti-pendampingan',
    { method: 'POST', headers: { Cookie: pk470.cookie },
      body: fd470 });
  const bukti470 = await rBukti470.json().catch(() => ({}));
  cek('bukti pendampingan bisa diunggah sesudah pulih',
    rBukti470.ok && bukti470.dokumen_id
    && bukti470.status_tugas === 'DIPROSES',
    JSON.stringify(bukti470).slice(0, 300));
  // Alur 12:22: bukti -> form -> generate nomor Buku Surat
  // Keluar, tanpa TPP.
  x = await panggilPk('POST',
    '/api/tugas/' + tugasPdp470 + '/laporan-pendampingan', {
      aksi: 'final', tahap: 'Sidang Pengadilan',
      tanggal_pemeriksaan: '2026-12-30',
      tempat_pemeriksaan: 'Pengadilan Contoh470',
      instansi: 'Pengadilan Contoh470',
      hasil_pemeriksaan: 'Hasil pendampingan contoh470.',
      tindak_lanjut: 'Tindak lanjut contoh470.' });
  cek('generate laporan nomor metode Buku Surat Keluar PK.07.02',
    x.r.ok && x.body.laporan.status === 'FINAL'
    && /PK\.07\.02/.test(x.body.laporan.nomor_laporan || '')
    && x.body.status_tugas === 'SELESAI',
    JSON.stringify(x.body).slice(0, 500));
  cek('pendampingan tanpa TPP ditegakkan server',
    server.includes('Pendampingan tidak didaftarkan ke Sidang TPP')
    && server.includes('buktiPendampinganAdaV470'));
  x = await panggilPk('GET', '/api/klien/' + klien + '/asesmen');
  cek('episode pendampingan tidak ditawarkan asesmen',
    x.r.ok && !(x.body.layanan || [])
      .some(l => String(l.id) === String(kedPdp470)),
    JSON.stringify(x.body.layanan || []).slice(0, 400));
  x = await panggilPk('POST', '/api/klien/' + klien + '/asesmen',
    { kedudukan_id: Number(kedPdp470), instrumen: 'RRI',
      jawaban: {} });
  cek('simpan asesmen pendampingan ditolak server',
    x.r.status === 400
    && /tidak memakai asesmen/.test(x.body.error || ''),
    JSON.stringify(x.body).slice(0, 300));
  // --- v4.70 klien berakhir -> klien baru data lama ---
  x = await panggil('GET', '/api/klien/' + klienBerakhir470);
  cek('klien lama terbaca Berakhir',
    x.r.ok && x.body.keaktifan === 'berakhir',
    JSON.stringify({ keaktifan: x.body.keaktifan }));
  x = await panggil('POST', '/api/klien', {
    klien_sebelumnya_id: Number(klienBerakhir470),
    kategori: 'Dewasa' });
  cek('klien baru dari data lama nomor register baru',
    x.r.ok && x.body.id
    && Number(x.body.id) !== Number(klienBerakhir470)
    && x.body.no_registrasi
    && x.body.no_registrasi !== '0123/DW/I/2024'
    && x.body.klien_baru_dari_lama === true,
    JSON.stringify(x.body).slice(0, 400));
  const klienBaru470 = x.body.id;
  const db470b = new DatabaseSync(
    path.join(dir, 'data', 'monalisa.db'));
  const baru470 = db470b.prepare(
    'SELECT * FROM klien WHERE id=?').get(klienBaru470);
  const lama470 = db470b.prepare(
    'SELECT * FROM klien WHERE id=?').get(klienBerakhir470);
  db470b.close();
  cek('data lama terpakai + tautan tercatat + lama utuh',
    baru470.nama === 'Klien Berakhir Contoh470'
    && baru470.nik === '3173000000000470'
    && String(baru470.klien_sebelumnya_id)
      === String(klienBerakhir470)
    && lama470.no_registrasi === '0123/DW/I/2024'
    && lama470.status === 'Selesai',
    JSON.stringify({ baru: baru470.nama,
      noreg: baru470.no_registrasi,
      sebelum: baru470.klien_sebelumnya_id }));
  x = await panggil('POST', '/api/klien', {
    klien_sebelumnya_id: Number(klienBaru470),
    kategori: 'Dewasa' });
  cek('klien belum berakhir tidak dibuatkan klien baru',
    x.r.status === 409
    && /belum berakhir/.test(x.body.error || ''),
    JSON.stringify(x.body).slice(0, 300));
  cek('lampiran beda kelompok tertaut episode, kelompok selaras',
    !!kedId && String(dokSesudah.kedudukan_id) === String(kedId)
    && dokSesudah.kelompok_lampiran !== 'pembimbingan',
    JSON.stringify(dokSesudah));
} finally {
  await sv.berhenti();
}
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
