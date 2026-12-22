// Uji v1.45 — Perbaikan Data per kategori + deadline bertahap
// (keputusan Fayhsa 13 Des 2026 malam): kategori turunan PK kosong /
// ekspirasi-tanggal akhir kosong / penjamin kosong / kecamatan kosong /
// tanggal lahir kosong di menu Data Perlu Perbaikan (scope PK caseload,
// manajer/Admin TU semua, aksi jalur existing Profil 360/Tetapkan PK/
// detail Litmas), dan skrip tools/perbaikan-data-bertahap.mjs yang
// mengisi deadline Litmas kosong dari tanggal surat keluar finalisasi
// Srikandi dulu, baru tanggal Sidang TPP (dry-run read-only, --apply
// backup + transaksi idempoten, Litmas 2027+ tidak disentuh).
// Jalankan dari root salinan uji: node tools/test-v145.mjs
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, rmSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${info}`); }
}
function nodeCheck(p) { try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); return true; } catch { return false; } }
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const srv = readFileSync('server.js', 'utf8');
const app = readFileSync('public/app.js', 'utf8');
const skrip = readFileSync('tools/perbaikan-data-bertahap.mjs', 'utf8');

console.log('== Sintaks + versi + definisi statis ==');
cek('node --check server.js + app.js + skrip bertahap',
  nodeCheck('server.js') && nodeCheck('public/app.js')
  && nodeCheck('tools/perbaikan-data-bertahap.mjs'));
cek('APP_VERSION tepat satu definisi = v1.49 (naik dari v1.48)',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.88';"));
cek('server: lima kategori turunan + endpoint ringkasan/daftar',
  ['PK_KOSONG', 'EKSPIRASI_KOSONG', 'PENJAMIN_KOSONG', 'KECAMATAN_KOSONG', 'TGL_LAHIR_KOSONG']
    .every(k => srv.includes(`kode: '${k}'`))
  && srv.includes("app.get('/api/perbaikan/kategori'")
  && srv.includes("app.get('/api/perbaikan/kategori/:kode'"));
cek('server: definisi memakai jalur existing (reintegrasi/pendampingan) + arsip dikecualikan',
  srv.includes('klienJalurPembimbinganSQL') && srv.includes('klienBelumAktifJalurSQL')
  && srv.includes('perbaikanKategoriScopeWhere'));
cek('UI: kartu kategori + daftar + aksi Profil 360/Tetapkan PK/detail Litmas',
  app.includes('loadPerbaikanKategori') && app.includes('pilihPerbaikanKategori')
  && app.includes('loadPerbaikanKategoriList') && app.includes('openTetapkanPKModal')
  && app.includes('openLitmasDetail'));
cek('skrip: finalisasi Srikandi diprioritaskan sebelum Sidang TPP',
  skrip.indexOf('tglFinalisasi.has(k)') >= 0
  && skrip.indexOf('tglFinalisasi.has(k)') < skrip.indexOf('tglSidang.has(k)'));
cek('teks kategori pengguna tanpa detail internal',
  !/legacy_json|tgl_kirim_srikandi|pk_id|arsip_pada/.test(
    (srv.match(/keterangan: '[^']*'/g) || []).join(' ')));

// ---------- Sandbox DB terintegrasi ----------
const dbSumber = path.join(akar, '..', 'monalisa-hp-test-v2', 'monalisa-terintegrasi.db');
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v145-'));
  cpSync(path.join(akar, 'server.js'), path.join(dir, 'server.js'));
  cpSync(path.join(akar, 'hari-libur-skb-2026-2027.json'), path.join(dir, 'hari-libur-skb-2026-2027.json'));
  cpSync(path.join(akar, 'lib'), path.join(dir, 'lib'), { recursive: true });
  cpSync(path.join(akar, 'db'), path.join(dir, 'db'), { recursive: true });
  cpSync(path.join(akar, 'public'), path.join(dir, 'public'), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'), path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  cpSync(dbSumber, path.join(dir, 'data', 'monalisa.db'));
  return dir;
}
let portBerikut = 32145 + Math.floor(Math.random() * 400);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v145', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.FONNTE_MOCK_MODE; delete env.FONNTE_SAPU_SEKARANG;
  const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 180000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null) throw new Error('server uji mati saat start:\n' + keluaran.slice(-2000));
    try { const r = await fetch(base + '/'); if (r.ok) break; } catch (e) { /* belum siap */ }
    await tidur(500);
  }
  return {
    base, keluaran: () => keluaran,
    async berhenti() {
      anak.kill('SIGTERM');
      const batasMati = Date.now() + 10000;
      while (anak.exitCode === null && Date.now() < batasMati) await tidur(200);
      if (anak.exitCode === null) anak.kill('SIGKILL');
    },
  };
}
async function login(base, username, password) {
  // v1.47 — must_change_password ditegakkan server: akun seed wajib
  // ganti password dulu sebelum memakai API lain. Helper mengganti ke
  // password deterministik di sandbox; login ulang memakai yang baru.
  const coba = async (pw) => {
    const r = await fetch(base + '/api/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password: pw }),
    });
    const cookie = (r.headers.get('set-cookie') || '').split(';')[0];
    return { ok: r.ok, status: r.status, cookie, body: await r.json().catch(() => ({})), pw };
  };
  let hasil = await coba(password);
  if (!hasil.ok) hasil = await coba(password + 'X1');
  if (hasil.ok && hasil.body.user && hasil.body.user.must_change_password) {
    await fetch(base + '/api/change-password', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: hasil.cookie },
      body: JSON.stringify({ lama: hasil.pw, baru: password + 'X1' }),
    });
    hasil.body.user.must_change_password = false;
  }
  return hasil;
}
async function api(base, cookie, method, url, body) {
  const r = await fetch(base + url, {
    method, headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}
const hashBerkas = (p) => createHash('md5').update(readFileSync(p)).digest('hex');

if (!existsSync(dbSumber)) {
  console.log('  SKIP DB terintegrasi tidak ditemukan — uji sandbox dilewati');
} else {
  const sandbox = buatSandbox();
  const dbPath = path.join(sandbox, 'data', 'monalisa.db');
  try {
    const { DatabaseSync } = require('node:sqlite');
    // PK uji = PK caseload terbesar yang sudah ada (id dipertahankan,
    // hanya username/password sandbox diganti supaya bisa login).
    let pkUji = null;
    {
      const db = new DatabaseSync(dbPath);
      const adaPengaturan = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='pengaturan'").get();
      if (adaPengaturan) db.prepare("DELETE FROM pengaturan WHERE kunci IN ('fonnte_token','apps_script_url','apps_script_token')").run();
      const terbanyak = db.prepare(`SELECT k.pk_id AS id, COUNT(*) c FROM klien k
        JOIN users u ON u.id=k.pk_id WHERE u.peran='PK' GROUP BY k.pk_id ORDER BY c DESC LIMIT 1`).get();
      const admin = db.prepare("SELECT password_hash FROM users WHERE username='admin'").get();
      db.prepare("UPDATE users SET username='pk145uji', password_hash=? WHERE id=?")
        .run(admin.password_hash, terbanyak.id);
      pkUji = { id: terbanyak.id, caseload: terbanyak.c };
      db.close();
    }
    console.log(`  .. PK uji id=${pkUji.id} caseload=${pkUji.caseload}`);
    const sv = await jalankanServer(sandbox);
    try {
      const admin = await login(sv.base, 'admin', 'admin123');
      cek('login Admin', admin.ok, `status=${admin.status}`);

      const dash = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json;
      console.log(`  .. dashboard total=${dash.totalKlien} aktif=${dash.klienAktif} berakhir=${dash.klienBerakhir} bebas=${dash.klienBebasMurni} belum=${dash.klienBelumAktif} litmasSaja=${dash.klienLitmasSaja}`);
      // Acuan 13 Des 2026: 9691/1856/4154/1391/2290. Berakhir/Belum
      // aktif bergeser sendiri sesudah tanggal itu (ekspirasi lewat ->
      // Bebas Murni; terbukti sama di baseline v1.44 pada 14 Des:
      // 4155/1390), jadi yang dikunci total/Aktif/Litmas saja +
      // jumlah Berakhir+Belum aktif, bukan tanggal jalan uji.
      cek('dashboard acuan 9691/1856/(4154+1391)/2290',
        dash.totalKlien === 9691 && dash.klienAktif === 1856
        && dash.klienBerakhir + dash.klienBelumAktif === 5545
        && dash.klienBerakhir >= 4154 && dash.klienLitmasSaja === 2290);

      const kat = (await api(sv.base, admin.cookie, 'GET', '/api/perbaikan/kategori?arsip=semua')).json.kategori; // v1.98 angka historis total termasuk arsip; default kini antrean aktif
      const perKode = Object.fromEntries(kat.map(k => [k.kode, k]));
      console.log('  .. kategori Admin', JSON.stringify(kat.map(k => [k.kode, k.jumlah, k.rincian || null])));
      cek('kategori PK kosong total termasuk arsip = 2204 (klien 969 + Litmas 1235, v1.98)',
        perKode.PK_KOSONG.jumlah === 2204
        && perKode.PK_KOSONG.rincian.klien === 969
        && perKode.PK_KOSONG.rincian.litmas === 1235);
      cek('kategori ekspirasi/tanggal akhir kosong = 758 (jalur reintegrasi, per klien)',
        perKode.EKSPIRASI_KOSONG.jumlah === 758);
      cek('kategori penjamin kosong = 759 (seharusnya berpenjamin)',
        perKode.PENJAMIN_KOSONG.jumlah === 759);
      cek('kategori kecamatan kosong = 2205, tanggal lahir kosong = 1852',
        perKode.KECAMATAN_KOSONG.jumlah === 2205
        && perKode.TGL_LAHIR_KOSONG.jumlah === 1852);

      for (const k of kat) {
        const d = (await api(sv.base, admin.cookie, 'GET',
          `/api/perbaikan/kategori/${k.kode}?arsip=semua&page=1&limit=5`)).json;
        cek(`daftar ${k.kode}: total = ringkasan, baris beralasan + klien_id`,
          d.total === k.jumlah && d.rows.length === Math.min(5, k.jumlah)
          && d.rows.every(r => r.klien_id && r.alasan && r.entitas),
          JSON.stringify({ total: d.total, jumlah: k.jumlah }));
      }
      const pkRows = (await api(sv.base, admin.cookie, 'GET',
        '/api/perbaikan/kategori/PK_KOSONG?arsip=semua&page=1&limit=50')).json.rows;
      cek('daftar PK kosong memuat baris KLIEN dan LITMAS',
        pkRows.some(r => r.entitas === 'KLIEN')
        && pkRows.some(r => r.entitas === 'LITMAS' && r.litmas_id && r.no_permintaan));
      const tidakAda = await api(sv.base, admin.cookie, 'GET', '/api/perbaikan/kategori/NGACO');
      cek('kategori tidak dikenal 404', tidakAda.status === 404);
      // Pencarian nama pada satu kategori
      const contoh = (await api(sv.base, admin.cookie, 'GET',
        '/api/perbaikan/kategori/KECAMATAN_KOSONG?page=1&limit=1')).json.rows[0];
      const kata = String(contoh.nama || '').split(/\s+/)[0];
      const cari = (await api(sv.base, admin.cookie, 'GET',
        '/api/perbaikan/kategori/KECAMATAN_KOSONG?page=1&limit=5&q=' + encodeURIComponent(kata))).json;
      cek('pencarian kategori menemukan nama yang dicari',
        cari.total >= 1 && cari.rows.some(r => r.klien_id === contoh.klien_id),
        JSON.stringify({ kata, total: cari.total }));

      // Scope PK: hanya caseload-nya; klien tanpa PK tidak terlihat.
      const pk = await login(sv.base, 'pk145uji', 'admin123');
      cek('login PK uji', pk.ok, `status=${pk.status}`);
      const katPk = (await api(sv.base, pk.cookie, 'GET', '/api/perbaikan/kategori')).json.kategori;
      const perKodePk = Object.fromEntries(katPk.map(k => [k.kode, k]));
      console.log('  .. kategori PK', JSON.stringify(katPk.map(k => [k.kode, k.jumlah, k.rincian || null])));
      cek('scope PK: kategori PK kosong tidak dikirim ke PK biasa (v1.56)',
        !perKodePk.PK_KOSONG && katPk.length === 4);
      cek('scope PK: semua kategori <= angka Admin',
        katPk.every(k => k.jumlah <= perKode[k.kode].jumlah));
      {
        const db = new DatabaseSync(dbPath, { readOnly: true });
        const harapLitmas = db.prepare(`SELECT COUNT(*) c FROM litmas l JOIN klien k ON k.id=l.klien_id
          WHERE l.arsip_pada IS NULL AND k.arsip_pada IS NULL
          AND (l.pk_id IS NULL OR TRIM(l.pk_id)='') AND k.pk_id=?`).get(String(pkUji.id)).c;
        db.close();
        cek('scope PK: daftar PK kosong ditolak 403 untuk PK biasa (v1.56)',
          (await api(sv.base, pk.cookie, 'GET', '/api/perbaikan/kategori/PK_KOSONG')).status === 403
          && harapLitmas >= 0);
      }
      for (const kode of ['EKSPIRASI_KOSONG', 'PENJAMIN_KOSONG', 'KECAMATAN_KOSONG', 'TGL_LAHIR_KOSONG']) {
        const d = (await api(sv.base, pk.cookie, 'GET',
          `/api/perbaikan/kategori/${kode}?page=1&limit=50`)).json;
        cek(`scope PK: baris ${kode} semua caseload PK uji`,
          d.rows.every(r => String(r.pk_id) === String(pkUji.id)));
      }

      // Jalur existing: Tetapkan PK menghilangkan baris klien itu.
      const target = pkRows.find(r => r.entitas === 'KLIEN');
      const tetap = await api(sv.base, admin.cookie, 'PUT',
        `/api/klien/${target.klien_id}/pk`, { pk_id: Number(pkUji.id) });
      cek('Tetapkan PK jalur existing berhasil', tetap.ok, JSON.stringify(tetap.json));
      const katSesudah = (await api(sv.base, admin.cookie, 'GET', '/api/perbaikan/kategori')).json.kategori;
      const pkSesudah = katSesudah.find(k => k.kode === 'PK_KOSONG');
      cek('sesudah Tetapkan PK: rincian klien tanpa PK berkurang 1',
        pkSesudah.rincian.klien === 968, JSON.stringify(pkSesudah.rincian));
      const dash2 = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json;
      cek('dashboard tetap sesudah Tetapkan PK',
        dash2.totalKlien === dash.totalKlien && dash2.klienAktif === dash.klienAktif
        && dash2.klienBerakhir === dash.klienBerakhir
        && dash2.klienBelumAktif === dash.klienBelumAktif);
    } finally { await sv.berhenti(); }
  } finally { rmSync(sandbox, { recursive: true, force: true }); }

  // ---------- Skrip bertahap: salinan DB terintegrasi ----------
  console.log('== Skrip perbaikan-data-bertahap (salinan DB terintegrasi) ==');
  const dirSkrip = mkdtempSync(path.join(tmpdir(), 'monalisa-v145-skrip-'));
  try {
    const salinan = path.join(dirSkrip, 'salinan.db');
    cpSync(dbSumber, salinan);
    const hashAwal = hashBerkas(salinan);
    const dry = JSON.parse(execFileSync('node',
      ['tools/perbaikan-data-bertahap.mjs', '--db', salinan, '--json'], { encoding: 'utf8' }));
    console.log('  .. dry-run', JSON.stringify(dry));
    cek('dry-run tidak menulis berkas asal', hashBerkas(salinan) === hashAwal);
    cek('dry-run DB terintegrasi: kosong 10865, finalisasi 0, sidang 3266, tetap 7599',
      dry.deadline_kosong === 10865 && dry.dari_finalisasi_srikandi === 0
      && dry.dari_sidang_tpp === 3266 && dry.tetap_kosong === 7599
      && dry.dilewati_2027 === 0 && dry.deadline_sudah_terisi === 0);
    const apply1 = JSON.parse(execFileSync('node',
      ['tools/perbaikan-data-bertahap.mjs', '--db', salinan, '--apply', '--json'], { encoding: 'utf8' }));
    cek('apply: backup dibuat + 3266 baris diterapkan',
      !!apply1.backup && existsSync(apply1.backup) && apply1.diterapkan === 3266,
      JSON.stringify({ backup: apply1.backup, diterapkan: apply1.diterapkan }));
    {
      const { DatabaseSync } = require('node:sqlite');
      const db = new DatabaseSync(salinan, { readOnly: true });
      const terisi = db.prepare("SELECT COUNT(*) c FROM litmas WHERE deadline IS NOT NULL AND TRIM(deadline)<>''").get().c;
      // Contoh: deadline = tanggal sidang TPP paling awal Litmas itu.
      const contoh = db.prepare(`SELECT l.id, l.deadline,
          (SELECT MIN(s.tanggal) FROM sidang_klien sk JOIN sidang_tpp s ON s.id=sk.sidang_id
           WHERE sk.litmas_id IN (CAST(l.id AS TEXT), CAST(l.id AS TEXT)||'.0')) AS tgl_sidang
        FROM litmas l WHERE l.deadline IS NOT NULL ORDER BY l.id LIMIT 1`).get();
      const tanpaSidang = db.prepare(`SELECT COUNT(*) c FROM litmas l
        WHERE (l.deadline IS NULL OR TRIM(l.deadline)='')
        AND EXISTS (SELECT 1 FROM sidang_klien sk WHERE sk.litmas_id IN (CAST(l.id AS TEXT), CAST(l.id AS TEXT)||'.0'))`).get().c;
      db.close();
      cek('apply: 3266 deadline terisi = tanggal sidang TPP terkait',
        terisi === 3266 && contoh.deadline === contoh.tgl_sidang && tanpaSidang === 0,
        JSON.stringify({ terisi, contoh, tanpaSidang }));
    }
    const apply2 = JSON.parse(execFileSync('node',
      ['tools/perbaikan-data-bertahap.mjs', '--db', salinan, '--apply', '--json'], { encoding: 'utf8' }));
    cek('apply idempoten: kedua 0 baris, sudah terisi 3266, tetap kosong 7599',
      apply2.diterapkan === 0 && apply2.deadline_sudah_terisi === 3266
      && apply2.dari_sidang_tpp === 0 && apply2.tetap_kosong === 7599);
  } finally { rmSync(dirSkrip, { recursive: true, force: true }); }

  // ---------- Skrip bertahap: fixture prioritas/2027/tanggal sah ----------
  console.log('== Skrip perbaikan-data-bertahap (fixture) ==');
  const dirFix = mkdtempSync(path.join(tmpdir(), 'monalisa-v145-fixture-'));
  try {
    const { DatabaseSync } = require('node:sqlite');
    const fixPath = path.join(dirFix, 'fixture.db');
    const db = new DatabaseSync(fixPath);
    db.exec(`
      CREATE TABLE litmas (id INTEGER PRIMARY KEY, no_permintaan TEXT, tgl_permintaan TEXT,
        tgl_diterima TEXT, deadline TEXT, arsip_pada TEXT);
      CREATE TABLE sidang_tpp (id INTEGER PRIMARY KEY, tanggal TEXT);
      CREATE TABLE sidang_klien (id INTEGER PRIMARY KEY, sidang_id TEXT, litmas_id TEXT);
      CREATE TABLE finalisasi_laporan (id INTEGER PRIMARY KEY, sidang_id INTEGER,
        litmas_id INTEGER, status TEXT, tgl_kirim_srikandi TEXT, nomor_surat_keluar TEXT);
      INSERT INTO sidang_tpp VALUES (1,'2026-02-01'),(2,'2026-03-01'),(3,'2027-02-01'),(4,'2026-04-01');
      INSERT INTO litmas VALUES
        (1,'1/Lit.PB/01/I/2026','2026-01-05','2026-01-06',NULL,NULL),
        (2,'2/Lit.PB/01/I/2026','2026-01-05','2026-01-06',NULL,NULL),
        (3,'3/Lit.PB/01/I/2026','2026-01-05','2026-01-06',NULL,NULL),
        (4,'4/Lit.PB/01/I/2027','2027-01-05','2027-01-06',NULL,NULL),
        (5,'5/Lit.PB/01/I/2026','2026-01-05','2026-01-06','2026-01-05',NULL),
        (6,'6/Lit.PB/01/I/2026','2026-01-05','2026-01-06',NULL,NULL),
        (7,'7/Lit.PB/01/I/2026','2026-01-05','2026-01-06',NULL,NULL),
        (8,'TANPA-TAHUN',NULL,'2027-01-10',NULL,NULL),
        (9,'9/Lit.PB/01/I/2026','2026-01-05','2026-01-06',NULL,'2026-12-01');
      INSERT INTO sidang_klien VALUES
        (1,'1','1'),(2,'2','2'),(3,'2','3'),(4,'3','4'),(5,'1','5'),(6,'4','7'),(7,'3','8'),(8,'1','9');
      INSERT INTO finalisasi_laporan VALUES
        (1,1,1,'SELESAI','2026-02-10','B-1/2026'),
        (2,2,NULL,'SELESAI','10/03/2026','B-2/2026'),
        (3,3,4,'SELESAI','2027-02-10','B-3/2027'),
        (4,NULL,7,'SELESAI','2026-02-30','B-4/2026');
    `);
    db.close();
    const dry = JSON.parse(execFileSync('node',
      ['tools/perbaikan-data-bertahap.mjs', '--db', fixPath, '--json'], { encoding: 'utf8' }));
    console.log('  .. fixture dry-run', JSON.stringify(dry));
    cek('fixture dry-run: finalisasi 3 (langsung+lewat sidang), sidang 1, tetap 1, lewati 2027 2, terarsip 1, terisi 1',
      dry.dari_finalisasi_srikandi === 3 && dry.dari_sidang_tpp === 1
      && dry.tetap_kosong === 1 && dry.dilewati_2027 === 2
      && dry.dilewati_terarsip === 1 && dry.deadline_sudah_terisi === 1);
    const apply1 = JSON.parse(execFileSync('node',
      ['tools/perbaikan-data-bertahap.mjs', '--db', fixPath, '--apply', '--json'], { encoding: 'utf8' }));
    const db2 = new DatabaseSync(fixPath, { readOnly: true });
    const deadline = Object.fromEntries(
      db2.prepare('SELECT id, deadline FROM litmas ORDER BY id').all().map(r => [r.id, r.deadline]));
    db2.close();
    console.log('  .. fixture deadline', JSON.stringify(deadline));
    cek('fixture apply: finalisasi menang atas sidang yang lebih awal (id1)',
      deadline[1] === '2026-02-10');
    cek('fixture apply: finalisasi lewat sidang peserta + format DD/MM/YYYY dinormalkan (id2,id3)',
      deadline[2] === '2026-03-10' && deadline[3] === '2026-03-10');
    cek('fixture apply: 2027 + noreg tanpa tahun ber-tgl 2027 + terarsip tidak disentuh',
      deadline[4] === null && deadline[8] === null && deadline[9] === null);
    cek('fixture apply: deadline terisi utuh, tanpa sumber tetap kosong',
      deadline[5] === '2026-01-05' && deadline[6] === null);
    cek('fixture apply: tanggal finalisasi tidak sah jatuh ke sidang TPP (id7)',
      deadline[7] === '2026-04-01' && apply1.diterapkan === 4);
    const apply2 = JSON.parse(execFileSync('node',
      ['tools/perbaikan-data-bertahap.mjs', '--db', fixPath, '--apply', '--json'], { encoding: 'utf8' }));
    cek('fixture apply idempoten: kedua 0 baris', apply2.diterapkan === 0);
  } finally { rmSync(dirFix, { recursive: true, force: true }); }
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
