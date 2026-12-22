// Uji v1.43 — Performa Beranda + Litmas (temuan audit F13):
// 1) Kesetaraan hasil: dashboard DB terintegrasi persis acuan
//    (9.691/1.856/4.154 termasuk Bebas Murni 1.011/1.391/2.290),
//    laporan+peta rekonsiliasi ke dashboard, filter status Litmas
//    Masuk/Selesai jumlah+isi halaman pertama sama dengan query
//    acuan join IN dua ejaan (CAST) di DB salinan, filter tahun,
//    Buku Register + Daftar Klien tanpa pagination distribusi
//    keaktifannya sama dengan partisi dashboard.
// 2) Caseload PK tetap ditegakkan server (dashboard/laporan hanya
//    caseload, Buku Register 403, klien luar caseload 403).
// 3) Cache partisi tidak menyajikan angka basi sesudah mutasi.
// 4) Ambang waktu LONGGAR anti-flaky (bukan assert ketat): hanya
//    menangkap regresi orde-besar seperti filter status lama
//    (Masuk 10,44 dtk, Selesai >300 dtk, Buku tanpa pagination
//    8,21 dtk terukur bersih sebelum v1.43).
// Jalankan dari root salinan uji:  node tools/test-v143.mjs
// Server uji di sandbox sementara dengan salinan DB terintegrasi
// (../monalisa-hp-test-v2/monalisa-terintegrasi.db) — DB utama
// tidak disentuh, token pengingat dihapus di sandbox supaya tidak
// ada WhatsApp sungguhan terkirim. Keluar 0 bila semua lulus.
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, rmSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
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

console.log('== Sintaks + versi + statis v1.43 ==');
cek('node --check server.js', nodeCheck('server.js'));
cek('node --check public/app.js', nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v1.47',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.85';"));
cek('migrasi indeks v1.43 idempoten berpenjaga kolom',
  srv.includes('function migrateV143()')
  && srv.includes('idx_litmas_status_id_klien')
  && srv.includes('idx_litmas_tahun_noreg')
  && srv.includes('kolom.every(c => ada.includes(c))'));
cek('partisi satu query + cache per scope + invalidasi mutasi',
  srv.includes('function barisPartisiKlien(scope)')
  && srv.includes('TTL_CACHE_PARTISI_MS')
  && srv.includes('cachePartisiKlien.clear()'));
{
  const blokLitmas = srv.slice(srv.indexOf("app.get('/api/litmas',"), srv.indexOf("app.get('/api/litmas/tahun'"));
  cek('endpoint Litmas join k.id=l.klien_id, tanpa IN-CAST',
    (blokLitmas.match(/JOIN klien k ON k\.id=l\.klien_id/g) || []).length === 3
    && !blokLitmas.includes("l.klien_id IN (CAST(k.id AS TEXT)"));
}
cek('butuhPerhatianAlur menyaring kandidat, bukan muat semua alur (v1.89: fakta alur bertugas)',
  srv.includes('function barisAlurBertugasV189()')
  && !srv.includes('SELECT a.*, k.nama AS klien_nama, k.no_registrasi AS no_registrasi, k.no_register_lama AS no_register_lama, l.no_permintaan'));
cek('tanpa hardcode wilayah baru di blok v1.43',
  !srv.slice(srv.indexOf('// ---------- v1.43 — Performa'), srv.indexOf('// ---------- Helper hak akses')).includes('Jakarta Barat')
  && !srv.slice(srv.indexOf('// ---------- v1.43 — Partisi'), srv.indexOf('// v1.38 — fase registrasi')).includes('Jakarta Barat'));

// ---------- Sandbox DB terintegrasi ----------
const dbSumber = path.join(akar, '..', 'monalisa-hp-test-v2', 'monalisa-terintegrasi.db');
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v143-'));
  cpSync(path.join(akar, 'server.js'), path.join(dir, 'server.js'));
  cpSync(path.join(akar, 'hari-libur-skb-2026-2027.json'), path.join(dir, 'hari-libur-skb-2026-2027.json'));
  cpSync(path.join(akar, 'lib'), path.join(dir, 'lib'), { recursive: true });
  cpSync(path.join(akar, 'db'), path.join(dir, 'db'), { recursive: true });
  cpSync(path.join(akar, 'public'), path.join(dir, 'public'), { recursive: true });
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  cpSync(dbSumber, path.join(dir, 'data', 'monalisa.db'));
  return dir;
}
let portBerikut = 32143 + Math.floor(Math.random() * 400);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v143', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
    base,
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
  const t0 = performance.now();
  const r = await fetch(base + url, {
    method, headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const teks = await r.text();
  const detik = (performance.now() - t0) / 1000;
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks, detik };
}

if (!existsSync(dbSumber)) {
  console.log('  SKIP DB terintegrasi tidak ditemukan — uji sandbox dilewati');
} else {
  const sandbox = buatSandbox();
  try {
    const { DatabaseSync } = require('node:sqlite');
    const dbPath = path.join(sandbox, 'data', 'monalisa.db');
    // Fixture caseload PK: user PK uji (hash disalin dari admin
    // sandbox, password admin123) + 3 klien caseload-nya.
    let idCaseload = [], idLuarCaseload = null;
    {
      const db = new DatabaseSync(dbPath);
      const adaPengaturan = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='pengaturan'").get();
      if (adaPengaturan) db.prepare("DELETE FROM pengaturan WHERE kunci IN ('fonnte_token','apps_script_url','apps_script_token')").run();
      db.prepare(`INSERT INTO users (username, password_hash, nama, peran, seksi, aktif, must_change_password)
        SELECT 'pk143', password_hash, 'PK Uji 143', 'PK', 'BKD', 1, 0 FROM users WHERE username='admin'`).run();
      const pkId = db.prepare("SELECT id FROM users WHERE username='pk143'").get().id;
      idCaseload = db.prepare('SELECT id FROM klien ORDER BY id LIMIT 3').all().map(r => r.id);
      idLuarCaseload = db.prepare('SELECT id FROM klien ORDER BY id LIMIT 1 OFFSET 10').get().id;
      const upd = db.prepare('UPDATE klien SET pk_id=? WHERE id=?');
      for (const id of idCaseload) upd.run(String(pkId), id);
      // Litmas klien caseload tetap milik PK lama/kosong; pastikan
      // tidak ada Litmas ber-pk_id PK uji supaya scope Litmas PK
      // murni dari caseload kliennya.
      db.prepare('UPDATE litmas SET pk_id=NULL WHERE pk_id=?').run(String(pkId));
      db.close();
    }

    let sv = await jalankanServer(sandbox);
    try {
      const admin = await login(sv.base, 'admin', 'admin123');
      const pk = await login(sv.base, 'pk143', 'admin123');
      cek('login Admin + PK uji', admin.ok && pk.ok, `admin=${admin.status} pk=${pk.status}`);

      console.log('== Beranda: dashboard + laporan + agenda ==');
      const dashR = await api(sv.base, admin.cookie, 'GET', '/api/dashboard');
      const dash = dashR.json;
      console.log(`  .. dashboard ${dashR.detik.toFixed(3)} dtk total=${dash.totalKlien} aktif=${dash.klienAktif} berakhir=${dash.klienBerakhir} bebas=${dash.klienBebasMurni} belum=${dash.klienBelumAktif} litmasSaja=${dash.klienLitmasSaja}`);
      cek('dashboard DB terintegrasi = acuan (9691/1856/4154/1011/1391/2290)',
        dash.totalKlien === 9691 && dash.klienAktif === 1856 && dash.klienBerakhir === 4154
        && dash.klienBebasMurni === 1011 && dash.klienBelumAktif === 1391 && dash.klienLitmasSaja === 2290,
        JSON.stringify({ t: dash.totalKlien, a: dash.klienAktif, b: dash.klienBerakhir, bm: dash.klienBebasMurni, ba: dash.klienBelumAktif, ls: dash.klienLitmasSaja }));
      cek('partisi dashboard menjumlah ke total + perKategori rekonsiliasi',
        dash.klienAktif + dash.klienBerakhir + dash.klienBelumAktif + dash.klienLitmasSaja === dash.totalKlien
        && dash.perKategori.Dewasa.total + dash.perKategori.Anak.total === dash.totalKlien
        && dash.perKategori.Dewasa.aktif + dash.perKategori.Anak.aktif === dash.klienAktif
        && dash.perKategori.Dewasa.berakhir + dash.perKategori.Anak.berakhir === dash.klienBerakhir);
      cek('dashboard < 5 dtk (ambang longgar)', dashR.detik < 5, `${dashR.detik.toFixed(3)} dtk`);

      const bulanIni = new Date().toISOString().slice(0, 7);
      const lapR = await api(sv.base, admin.cookie, 'GET', `/api/laporan?bulan=${bulanIni}`);
      const lap = lapR.json;
      console.log(`  .. laporan ${lapR.detik.toFixed(3)} dtk`);
      cek('laporan = dashboard (total/aktif/berakhir/bebas/belum/litmas saja)',
        lap.totalKlien === dash.totalKlien && lap.klienAktif === dash.klienAktif
        && lap.klienBerakhir === dash.klienBerakhir && lap.klienBebasMurni === dash.klienBebasMurni
        && lap.klienBelumAktif === dash.klienBelumAktif && lap.klienLitmasSaja === dash.klienLitmasSaja);
      cek('laporan perKecamatan + perProgram menjumlah ke total',
        lap.perKecamatan.reduce((a, k) => a + k.jumlah, 0) === lap.totalKlien
        && lap.perProgram.reduce((a, k) => a + k.jumlah, 0) === lap.totalKlien
        && lap.perKecamatan.reduce((a, k) => a + k.aktif, 0) === lap.klienAktif);
      cek('laporan < 5 dtk (ambang longgar)', lapR.detik < 5, `${lapR.detik.toFixed(3)} dtk`);

      const agendaR = await api(sv.base, admin.cookie, 'GET', '/api/agenda');
      console.log(`  .. agenda ${agendaR.detik.toFixed(3)} dtk, ${Array.isArray(agendaR.json) ? agendaR.json.length : '?'} item`);
      cek('agenda array + butir alur perhatian = kartu dashboard',
        Array.isArray(agendaR.json)
        && agendaR.json.filter(i => i.ref_type === 'alur').length === dash.alurPerluPerhatian,
        `agendaAlur=${Array.isArray(agendaR.json) ? agendaR.json.filter(i => i.ref_type === 'alur').length : '?'} dash=${dash.alurPerluPerhatian}`);
      cek('agenda < 5 dtk (ambang longgar)', agendaR.detik < 5, `${agendaR.detik.toFixed(3)} dtk`);

      const petaR = await api(sv.base, admin.cookie, 'GET', '/api/peta-sebaran');
      const peta = petaR.json;
      console.log(`  .. peta ${petaR.detik.toFixed(3)} dtk`);
      cek('peta = dashboard + kecamatan/tanpaWilayah menjumlah ke total',
        peta.total === dash.totalKlien && peta.aktif === dash.klienAktif
        && peta.berakhir === dash.klienBerakhir && peta.bebas_murni === dash.klienBebasMurni
        && peta.belum_aktif === dash.klienBelumAktif && peta.litmas_saja === dash.klienLitmasSaja
        && peta.kecamatan.reduce((a, k) => a + k.total, 0) + peta.tanpaWilayah.total === peta.total);
      cek('peta < 5 dtk (ambang longgar)', petaR.detik < 5, `${petaR.detik.toFixed(3)} dtk`);

      console.log('== Filter Litmas vs query acuan IN dua ejaan ==');
      // Acuan: join lama l.klien_id IN (CAST(k.id AS TEXT),
      // CAST(k.id AS TEXT)||'.0'). CROSS JOIN + INDEXED BY
      // memaksa perencana menggerakkan dari sisi klien memakai
      // indeks litmas per klien (hasil himpunannya sama; tanpa
      // itu perencana memilih indeks status + pindai klien —
      // bentuk lambat untuk Selesai sebelum v1.43).
      const acuan = {};
      {
        const db = new DatabaseSync(dbPath, { readOnly: true });
        for (const status of ['Masuk', 'Selesai']) {
          const total = db.prepare(`SELECT COUNT(*) c FROM klien k CROSS JOIN litmas l INDEXED BY idx_litmas_klien
            ON l.klien_id IN (CAST(k.id AS TEXT), CAST(k.id AS TEXT)||'.0')
            WHERE k.arsip_pada IS NULL AND l.arsip_pada IS NULL AND l.status=?`).get(status).c;
          const ids = db.prepare(`SELECT l.id FROM klien k CROSS JOIN litmas l INDEXED BY idx_litmas_klien
            ON l.klien_id IN (CAST(k.id AS TEXT), CAST(k.id AS TEXT)||'.0')
            WHERE k.arsip_pada IS NULL AND l.arsip_pada IS NULL AND l.status=?
            ORDER BY l.id DESC LIMIT 20`).all(status).map(r => r.id);
          acuan[status] = { total, ids };
        }
        // v1.44 — filter tahun berjangkar noreg (fallback
        // tgl_diterima/tgl_permintaan), bukan tgl_permintaan saja.
        acuan.tahun2026 = db.prepare(`SELECT l.no_permintaan, l.tgl_diterima, l.tgl_permintaan
          FROM klien k CROSS JOIN litmas l INDEXED BY idx_litmas_klien
          ON l.klien_id IN (CAST(k.id AS TEXT), CAST(k.id AS TEXT)||'.0')
          WHERE k.arsip_pada IS NULL AND l.arsip_pada IS NULL`).all()
          .filter(r => {
            const no = String(r.no_permintaan || '').trim();
            const m = no.match(/^LIT-((?:19|20)\d{2})(?:-|$)/) || no.match(/(?:^|[/-])((?:19|20)\d{2})(?:-\d{1,4})?$/);
            if (m) return Number(m[1]) === 2026;
            for (const f of ['tgl_diterima', 'tgl_permintaan']) {
              const v = String(r[f] || '').slice(0, 4);
              if (/^(19|20)\d{2}$/.test(v)) return Number(v) === 2026;
            }
            return false;
          }).length;
        const indeks = db.prepare("SELECT name FROM sqlite_master WHERE type='index' AND name LIKE 'idx_%143%' OR name IN ('idx_litmas_status_id_klien','idx_litmas_tahun_noreg','idx_kedudukan_klien_episode','idx_registrasi_kedudukan')").all().map(r => r.name);
        acuan.indeks = indeks;
        db.close();
      }
      cek('indeks v1.43 terbuat di DB lama hasil migrasi',
        ['idx_litmas_status_id_klien', 'idx_litmas_tahun_noreg', 'idx_kedudukan_klien_episode', 'idx_registrasi_kedudukan']
          .every(n => acuan.indeks.includes(n)), acuan.indeks.join(','));
      for (const status of ['Masuk', 'Selesai']) {
        const r = await api(sv.base, admin.cookie, 'GET', `/api/litmas?page=1&limit=20&status=${status}`);
        console.log(`  .. litmas status=${status} ${r.detik.toFixed(3)} dtk total=${r.json.total}`);
        cek(`filter status ${status}: jumlah + isi halaman pertama = acuan IN-CAST`,
          r.json.total === acuan[status].total
          && JSON.stringify(r.json.rows.map(x => x.id)) === JSON.stringify(acuan[status].ids),
          `total ${r.json.total} vs ${acuan[status].total}`);
        cek(`filter status ${status} terpaginasi < 5 dtk (ambang longgar)`, r.detik < 5, `${r.detik.toFixed(3)} dtk`);
      }
      const tahunR = await api(sv.base, admin.cookie, 'GET', '/api/litmas?page=1&limit=20&tahun=2026');
      cek('filter tahun 2026 jumlah = acuan', tahunR.json.total === acuan.tahun2026,
        `${tahunR.json.total} vs ${acuan.tahun2026}`);
      cek('filter tahun 2026 < 5 dtk (ambang longgar)', tahunR.detik < 5, `${tahunR.detik.toFixed(3)} dtk`);

      console.log('== Buku Register + Daftar Klien tanpa pagination ==');
      const bukuR = await api(sv.base, admin.cookie, 'GET', '/api/buku-register');
      const buku = bukuR.json;
      const distribusi = (rows) => rows.reduce((a, r) => { a[r.keaktifan] = (a[r.keaktifan] || 0) + 1; return a; }, {});
      const distBuku = distribusi(buku);
      console.log(`  .. buku tanpa pagination ${bukuR.detik.toFixed(3)} dtk, ${buku.length} baris`);
      cek('buku tanpa pagination: baris + distribusi keaktifan + bebas murni = dashboard',
        buku.length === dash.totalKlien
        && distBuku.aktif === dash.klienAktif && distBuku.berakhir === dash.klienBerakhir
        && distBuku.belum_aktif === dash.klienBelumAktif && distBuku.litmas_saja === dash.klienLitmasSaja
        && buku.reduce((a, r) => a + (r.bebas_murni || 0), 0) === dash.klienBebasMurni,
        JSON.stringify(distBuku));
      cek('buku tanpa pagination < 10 dtk (ambang longgar)', bukuR.detik < 10, `${bukuR.detik.toFixed(3)} dtk`);

      const klienR = await api(sv.base, admin.cookie, 'GET', '/api/klien');
      const distKlien = distribusi(klienR.json);
      console.log(`  .. klien tanpa pagination ${klienR.detik.toFixed(3)} dtk, ${klienR.json.length} baris`);
      cek('daftar klien tanpa pagination: distribusi keaktifan = dashboard',
        klienR.json.length === dash.totalKlien
        && distKlien.aktif === dash.klienAktif && distKlien.berakhir === dash.klienBerakhir
        && distKlien.belum_aktif === dash.klienBelumAktif && distKlien.litmas_saja === dash.klienLitmasSaja
        && klienR.json.reduce((a, r) => a + (r.bebas_murni || 0), 0) === dash.klienBebasMurni,
        JSON.stringify(distKlien));
      cek('daftar klien tanpa pagination < 15 dtk (ambang longgar)', klienR.detik < 15, `${klienR.detik.toFixed(3)} dtk`);

      console.log('== Caseload PK ditegakkan server ==');
      const dashPk = (await api(sv.base, pk.cookie, 'GET', '/api/dashboard')).json;
      cek('dashboard PK hanya caseload (3 klien)', dashPk.totalKlien === 3, `total=${dashPk.totalKlien}`);
      const lapPk = (await api(sv.base, pk.cookie, 'GET', `/api/laporan?bulan=${bulanIni}`)).json;
      cek('laporan PK caseload tanpa perPK/perSeksi',
        lapPk.totalKlien === 3 && lapPk.cakupan === 'caseload' && !('perPK' in lapPk) && !('perSeksi' in lapPk));
      cek('buku register PK 403',
        (await api(sv.base, pk.cookie, 'GET', '/api/buku-register?page=1&limit=50')).status === 403);
      cek('detail klien luar caseload PK 403',
        (await api(sv.base, pk.cookie, 'GET', `/api/klien/${idLuarCaseload}`)).status === 403);
      const klienPk = (await api(sv.base, pk.cookie, 'GET', '/api/klien?page=1&limit=50')).json;
      cek('daftar klien PK hanya caseload',
        klienPk.total === 3 && klienPk.rows.every(r => idCaseload.includes(r.id)));
      const litmasPk = (await api(sv.base, pk.cookie, 'GET', '/api/litmas?page=1&limit=50&status=Selesai')).json;
      cek('daftar Litmas PK hanya klien caseload-nya',
        litmasPk.rows.every(r => idCaseload.includes(Number(r.klien_id))),
        `total=${litmasPk.total}`);

      console.log('== Cache tidak basi sesudah mutasi ==');
      const buat = await api(sv.base, admin.cookie, 'POST', '/api/klien', {
        nama: 'Klien Uji Performa 143', kategori: 'Dewasa', jenis_kelamin: 'L',
        jenis_program: 'PB', tgl_mulai: '2026-12-01',
      });
      cek('buat klien uji diterima', buat.ok, `status=${buat.status} ${buat.teks.slice(0, 200)}`);
      const dashSesudah = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json;
      cek('dashboard langsung +1 sesudah mutasi (cache dibuang)',
        dashSesudah.totalKlien === dash.totalKlien + 1,
        `${dash.totalKlien} -> ${dashSesudah.totalKlien}`);
      const lapSesudah = (await api(sv.base, admin.cookie, 'GET', `/api/laporan?bulan=${bulanIni}`)).json;
      cek('laporan langsung +1 sesudah mutasi', lapSesudah.totalKlien === dash.totalKlien + 1);
    } finally {
      await sv.berhenti();
    }

    console.log('== Start ulang: migrasi idempoten, angka tetap ==');
    sv = await jalankanServer(sandbox);
    try {
      const admin2 = await login(sv.base, 'admin', 'admin123');
      const dash2 = (await api(sv.base, admin2.cookie, 'GET', '/api/dashboard')).json;
      cek('dashboard sesudah start ulang = acuan + 1 klien uji',
        dash2.totalKlien === 9692 && dash2.klienAktif === 1856 && dash2.klienBerakhir === 4154
        && dash2.klienBebasMurni === 1011,
        JSON.stringify({ t: dash2.totalKlien, a: dash2.klienAktif, b: dash2.klienBerakhir }));
    } finally {
      await sv.berhenti();
    }
  } finally {
    rmSync(sandbox, { recursive: true, force: true });
  }
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
