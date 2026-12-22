// Uji v1.89 — Percepatan Loading Beranda + Menu.
// Akar: butuhPerhatianAlur ±12 dtk + perPK Monitoring ±67 dtk di DB
// terintegrasi karena predikat tahap/status/wakil dievaluasi ulang
// untuk seluruh alur historis tiap query. Paket: fakta alur
// bertugas sekali hitung + cache, CTE bertugas daftar alur/antrean,
// gzip, Chart lazy, Beranda paralel, referensi latar, overlay
// minimum 650 -> 300ms (animasi + skeleton tetap).
// Kesetaraan angka dibuktikan terhadap query LAMA (SQL builder
// existing dijalankan apa adanya di DB fixture yang sama).
// Jalankan dari root salinan uji: node tools/test-v189.mjs
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, rmSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import http from 'node:http';
import zlib from 'node:zlib';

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
const html = readFileSync('public/index.html', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat
const schema = readFileSync('db/schema.sql', 'utf8');

console.log('== Sintaks + versi + definisi ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.85';"));
cek('definisi v1.89 ada di AGENTS.md sebelum bagian Sebelum push',
  agents.includes('## Definisi v1.89 — Percepatan Loading Beranda + Menu')
  && agents.indexOf('## Definisi v1.89') < agents.indexOf('## Sebelum push'));

console.log('== Statis: fakta alur + CTE + cache ==');
cek('helper fakta alur bertugas + CTE MATERIALIZED + wakil/arsip sama',
  srv.includes('function barisAlurBertugasV189()')
  && srv.includes('WITH bertugas189 AS MATERIALIZED')
  && srv.includes("alurWakilEpisodeSQL('a')} AND ${arsipAlurSQL('a')}"));
cek('scope + PK-episode cermin JS ada',
  srv.includes('function alurDalamScopeV189(user, r)')
  && srv.includes('function pkEpisodeCocokV189(r, pkId, hanyaBerjalan)'));
cek('butuhPerhatian + dashboard + Monitoring memakai helper',
  (srv.match(/barisAlurBertugasV189\(\)/g) || []).length >= 6);
cek('cache dibuang setiap mutasi + TTL 15 detik',
  srv.includes('cacheAlurBertugasV189 = null')
  && srv.includes('const TTL_CACHE_PARTISI_MS = 15000;')
  && srv.includes('PRAGMA data_version'));
cek('daftar alur terdaftar + antrean TPP CTE bertugas',
  srv.includes("const dariAlur189 = terdaftar189 ? 'bertugas189 a' : 'alur_kasus a';")
  && (srv.match(/WITH bertugas189 AS MATERIALIZED/g) || []).length >= 3);
cek('migrasi indeks v1.89 idempoten berpenjaga + cermin schema',
  srv.includes('function migrateV189()')
  && srv.includes('idx_sidang_klien_sidang_cast')
  && srv.includes('idx_dokumen_litmas_jenis')
  && schema.includes('idx_sidang_klien_sidang_cast')
  && schema.includes('idx_dokumen_litmas_jenis'));

console.log('== Statis: gzip + muat awal + overlay ==');
cek('gzip sesudah session, hanya teks >=1KB, attachment dilewati',
  srv.indexOf('const zlibV189') > srv.indexOf('app.use(session({')
  && srv.includes("!String(res.getHeader('Content-Disposition') || '').includes('attachment')")
  && srv.includes('total >= 1024'));
cek('Chart tidak dimuat di halaman awal, lazy di Monitoring',
  !html.includes('<script src="vendor/chart.umd.min.js"></script>')
  && app.includes('function muatChart189()')
  && app.includes("sc.src = 'vendor/chart.umd.min.js'"));
cek('Beranda empat sumber paralel + gagal per sumber',
  app.includes('const [hasilDash, lap, monBerandaAwal, agendaAwal] = await Promise.all([')
  && app.includes("api('/api/monitoring').catch(() => null)"));
cek('referensi latar + hak/fungsi paralel',
  app.includes('loadRefs().catch(() => {});')
  && app.includes('await Promise.all([loadHakAksesSaya(), loadFungsiSaya()])'));
cek('overlay tetap ada, tanpa minimum di atas data (v2.05), maks 8 detik, reduced-motion utuh',
  app.includes('const MENU_LOADING_MAKS_MS = 8000;') && !app.includes('MENU_LOADING_MIN_MS =')
  && app.includes('function tampilkanLoadingMenu(jenis)') // berjenis section sejak v2.04
  && app.includes('sembunyikanLoadingMenu(sesi.seq);'));
cek('mode gelap v1.88 tidak disentuh (toggle + token gelap utuh)',
  app.includes("const TEMA_KUNCI_V188 = 'monalisa-tema';")
  && html.includes('data-tema-toggle'));

function buatSandbox(dbSumber) {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v189-'));
  cpSync(path.join(akar, 'server.js'), path.join(dir, 'server.js'));
  cpSync(path.join(akar, 'hari-libur-skb-2026-2027.json'), path.join(dir, 'hari-libur-skb-2026-2027.json'));
  cpSync(path.join(akar, 'lib'), path.join(dir, 'lib'), { recursive: true });
  cpSync(path.join(akar, 'db'), path.join(dir, 'db'), { recursive: true });
  cpSync(path.join(akar, 'public'), path.join(dir, 'public'), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'),
    path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  if (dbSumber) cpSync(dbSumber, path.join(dir, 'data', 'monalisa.db'));
  return dir;
}
let portBerikut = 32889 + Math.floor(Math.random() * 300);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v189', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.FONNTE_MOCK_MODE; delete env.MONALISA_CONFIG_INSTANSI; delete env.MONALISA_MODE_SIMULASI;
  const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 180000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null) throw new Error('server uji mati saat start:\n' + keluaran.slice(-2000));
    try { const r = await fetch(base + '/'); if (r.ok) { await r.text(); break; } } catch (e) { /* belum siap */ }
    await tidur(400);
  }
  return {
    base, port, dir,
    async berhenti() {
      anak.kill('SIGTERM');
      const batasMati = Date.now() + 10000;
      while (anak.exitCode === null && Date.now() < batasMati) await tidur(200);
      if (anak.exitCode === null) anak.kill('SIGKILL');
      await tidur(300);
    },
  };
}
async function loginMentah(base, username, password) {
  const r = await fetch(base + '/api/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const cookie = (r.headers.get('set-cookie') || '').split(';')[0];
  return { ok: r.ok, status: r.status, cookie, body: await r.json().catch(() => ({})) };
}
async function login(base, username, password) {
  let hasil = await loginMentah(base, username, password);
  if (!hasil.ok) hasil = await loginMentah(base, username, password + 'X1');
  if (hasil.ok && hasil.body.user && hasil.body.user.must_change_password) {
    await fetch(base + '/api/change-password', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: hasil.cookie },
      body: JSON.stringify({ lama: password, baru: password + 'X1' }),
    });
    hasil = await loginMentah(base, username, password + 'X1');
  }
  hasil.id = hasil.body.user && hasil.body.user.id;
  hasil.peran = hasil.body.user && hasil.body.user.peran;
  return hasil;
}
async function api(base, cookie, method, url, body) {
  const t0 = performance.now();
  const r = await fetch(base + url, {
    method, headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks, ms: performance.now() - t0 };
}
function mentah(port, url, headers = {}) {
  return new Promise((res, rej) => {
    const r = http.request({ host: 'localhost', port, path: url, headers }, (x) => {
      const c = []; x.on('data', d => c.push(d));
      x.on('end', () => res({ status: x.statusCode, headers: x.headers, body: Buffer.concat(c) }));
    });
    r.on('error', rej); r.end();
  });
}

console.log('== Sandbox segar: gzip + fixture bertugas ==');
{
  const dir = buatSandbox(null);
  let sv = await jalankanServer(dir);
  let admin, pk;
  try {
    admin = await login(sv.base, 'admin', 'admin123');
    pk = await login(sv.base, 'fayhsa', 'fayhsa123');
    cek('login Admin + PK', admin.ok && pk.ok && pk.peran === 'PK');

    // gzip: app.js + dashboard, isi sama persis sesudah dibuka
    const gzApp = await mentah(sv.port, '/app.js', { 'Accept-Encoding': 'gzip' });
    const idApp = await mentah(sv.port, '/app.js', {});
    cek('gzip app.js: encoding + vary + lebih kecil + isi identik',
      gzApp.headers['content-encoding'] === 'gzip'
      && /accept-encoding/i.test(gzApp.headers.vary || '')
      && gzApp.body.length < idApp.body.length * 0.5
      && zlib.gunzipSync(gzApp.body).equals(idApp.body),
      `${gzApp.body.length} vs ${idApp.body.length}`);
    cek('tanpa Accept-Encoding tidak dikompresi + no-cache utuh',
      !idApp.headers['content-encoding']
      && (idApp.headers['cache-control'] || '').includes('no-cache'));
    const gzDash = await mentah(sv.port, '/api/dashboard',
      { Cookie: admin.cookie, 'Accept-Encoding': 'gzip' });
    const idDash = await mentah(sv.port, '/api/dashboard', { Cookie: admin.cookie });
    cek('gzip JSON dashboard: isi identik + no-store utuh',
      gzDash.headers['content-encoding'] === 'gzip'
      && zlib.gunzipSync(gzDash.body).equals(idDash.body)
      && (gzDash.headers['cache-control'] || '').includes('no-store'));
    const kecil = await mentah(sv.port, '/api/me',
      { Cookie: admin.cookie, 'Accept-Encoding': 'gzip' });
    cek('respons kecil <1KB tidak dikompresi', !kecil.headers['content-encoding']);
  } finally { await sv.berhenti(); }

  // Fixture bertugas langsung di DB sandbox (server mati)
  const { DatabaseSync } = require('node:sqlite');
  const dbPath = path.join(dir, 'data', 'monalisa.db');
  const db = new DatabaseSync(dbPath);
  const pkId = db.prepare("SELECT id FROM users WHERE username='fayhsa'").get().id;
  const buatKlien = db.prepare(`INSERT INTO klien (nama, kategori, pk_id, no_registrasi, status, jenis_program)
    VALUES (?, 'Dewasa', ?, ?, 'Registrasi', 'PB')`);
  const buatLitmas = db.prepare(`INSERT INTO litmas (klien_id, no_permintaan, jenis_litmas, status, deadline, pk_id)
    VALUES (?, ?, 'PB', ?, ?, ?)`);
  const buatAlur = db.prepare(`INSERT INTO alur_kasus (klien_id, litmas_id, pk_id, jenis_usulan, tahap, status, updated_at)
    VALUES (?, ?, ?, 'LITMAS', ?, ?, ?)`);
  const buatTugas = db.prepare(`INSERT INTO tugas_pk (pk_id, klien_id, litmas_id, alur_id, jenis_tugas, status, deadline)
    VALUES (?, ?, ?, ?, 'Litmas', ?, ?)`);
  const kasus = {};
  function tambahKasus(kunci, { statusLitmas, deadline, tahap, statusAlur = 'BERJALAN', tugas = null, updated }) {
    const k = buatKlien.run('Klien Uji ' + kunci, String(pkId), 'REG-UJI-' + kunci).lastInsertRowid;
    const l = buatLitmas.run(String(k), `9${kunci.length}/Lit.PB/01/I/2027`, statusLitmas, deadline, String(pkId)).lastInsertRowid;
    const a = buatAlur.run(k, l, pkId, tahap, statusAlur, updated || '2026-12-01 08:00:00').lastInsertRowid;
    let t = null;
    if (tugas) t = buatTugas.run(pkId, k, l, a, tugas, deadline).lastInsertRowid;
    kasus[kunci] = { k, l, a, t };
    return kasus[kunci];
  }
  // A: Litmas Selesai 2027 belum anev, alur lama -> ANEV_BELUM_DITUGASKAN
  tambahKasus('A', { statusLitmas: 'Selesai', deadline: '2026-12-10', tahap: 'LITMAS_SELESAI', tugas: 'BARU' });
  // B: Litmas Masuk lewat tenggat -> LITMAS_LEWAT_DEADLINE, tahap PELAKSANAAN
  tambahKasus('B', { statusLitmas: 'Masuk', deadline: '2026-12-10', tahap: 'PELAKSANAAN', tugas: 'DIPROSES' });
  // C: Layak Sidang -> ANTRIAN_TPP
  const c = tambahKasus('C', { statusLitmas: 'Selesai', deadline: '2027-01-10', tahap: 'ANTRIAN_TPP', tugas: 'DIPROSES' });
  db.prepare(`INSERT INTO anev_litmas (litmas_id, pemeriksa_id, hasil, tgl_periksa)
    VALUES (?, ?, 'LAYAK_SIDANG', '2026-12-15')`).run(String(c.l), String(pkId));
  // D: historis tanpa tugas -> tidak masuk pipeline/butuh perhatian
  tambahKasus('D', { statusLitmas: 'Selesai', deadline: '2026-12-10', tahap: 'LITMAS_SELESAI', tugas: null });
  // E: selesai final bulan ini (laporan final ter-upload)
  const e = tambahKasus('E', { statusLitmas: 'Selesai', deadline: '2026-12-10', tahap: 'FINALISASI', tugas: 'SELESAI',
    updated: new Date().toISOString().slice(0, 19).replace('T', ' ') });
  const sidangE = db.prepare(`INSERT INTO sidang_tpp (no_sidang, tanggal, status) VALUES ('UJI-E', '2026-12-16', 'Selesai')`).run().lastInsertRowid;
  const dokE = db.prepare(`INSERT INTO dokumen (klien_id, litmas_id, jenis, nama_asli, nama_file)
    VALUES (?, ?, 'Laporan Final', 'final.pdf', 'final.pdf')`).run(e.k, e.l).lastInsertRowid;
  const fin = db.prepare(`INSERT INTO finalisasi_laporan (sidang_id, litmas_id, status, dokumen_id)
    VALUES (?, ?, 'SELESAI', ?)`).run(sidangE, e.l, dokE).lastInsertRowid;
  const skE = db.prepare(`INSERT INTO sidang_klien (sidang_id, litmas_id, klien_id, keputusan)
    VALUES (?, ?, ?, 'Disetujui')`).run(String(sidangE), String(e.l), String(e.k)).lastInsertRowid;
  db.prepare(`INSERT INTO finalisasi_peserta (finalisasi_id, sidang_klien_id, litmas_id, klien_id, status)
    VALUES (?, ?, ?, ?, 'SELESAI')`).run(fin, skE, String(e.l), String(e.k));
  // F: sidang diputuskan menunggu finalisasi (dashboard)
  const f = tambahKasus('F', { statusLitmas: 'Selesai', deadline: '2027-01-10', tahap: 'FINALISASI', tugas: 'DIPROSES' });
  const sidang = db.prepare(`INSERT INTO sidang_tpp (no_sidang, tanggal, status) VALUES ('UJI-1', '2026-12-16', 'Selesai')`).run().lastInsertRowid;
  db.prepare(`INSERT INTO sidang_klien (sidang_id, litmas_id, klien_id, keputusan)
    VALUES (?, ?, ?, 'Disetujui')`).run(String(sidang), String(f.l), String(f.k));
  db.close();

  sv = await jalankanServer(dir);
  let hasilEndpoint = {};
  try {
    admin = await login(sv.base, 'admin', 'admin123');
    pk = await login(sv.base, 'fayhsa', 'fayhsa123');
    const dash = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json;
    const mon = (await api(sv.base, admin.cookie, 'GET', '/api/monitoring')).json;
    const agenda = (await api(sv.base, admin.cookie, 'GET', '/api/agenda')).json;
    const daftar = (await api(sv.base, admin.cookie, 'GET', '/api/alur?terdaftar=1&page=1&limit=20')).json;
    const antrean = (await api(sv.base, admin.cookie, 'GET', '/api/antrian-tpp')).json;
    hasilEndpoint = { dash, mon, agenda, daftar, antrean };

    const perTahap = Object.fromEntries(mon.perTahap.map(p => [p.tahap, p.jumlah]));
    cek('pipeline: antrean TPP=1, pelaksanaan>=1, historis tanpa tugas tidak masuk',
      perTahap.ANTRIAN_TPP === 1 && perTahap.PELAKSANAAN >= 1,
      JSON.stringify(perTahap));
    cek('dashboard menunggu jadwal = pipeline antrean (satu sumber)',
      dash.alurMenungguJadwal === perTahap.ANTRIAN_TPP, `${dash.alurMenungguJadwal}`);
    const jenisPerhatian = mon.butuhPerhatian.map(x => x.jenis).sort();
    cek('butuh perhatian: anev belum ditugaskan + lewat tenggat, historis D absen',
      jenisPerhatian.includes('ANEV_BELUM_DITUGASKAN')
      && jenisPerhatian.includes('LITMAS_LEWAT_DEADLINE')
      && !mon.butuhPerhatian.some(x => x.klien_id === kasus.D.k),
      JSON.stringify(jenisPerhatian));
    cek('dashboard alurPerluPerhatian = Monitoring butuhPerhatian = Agenda alur',
      dash.alurPerluPerhatian === mon.butuhPerhatian.length
      && agenda.filter(x => x.ref_type === 'alur').length === mon.butuhPerhatian.length,
      `${dash.alurPerluPerhatian}/${mon.butuhPerhatian.length}`);
    const barisPk = mon.perPK.find(p => Number(p.pk_id) === Number(pkId));
    cek('perPK: menungguSidang=1, selesaiBulan>=1, aktif>=3',
      barisPk && barisPk.menungguSidang === 1 && barisPk.selesaiBulan >= 1 && barisPk.aktif >= 3,
      JSON.stringify(barisPk));
    cek('selesaiBulanIni Monitoring >=1 (kasus E)',
      mon.selesaiBulanIni >= 1, `${mon.selesaiBulanIni}`);
    cek('daftar alur terdaftar memuat A/B/C, bukan D historis',
      daftar.rows.some(r => r.id === kasus.A.a)
      && daftar.rows.some(r => r.id === kasus.C.a)
      && !daftar.rows.some(r => r.id === kasus.D.a),
      JSON.stringify(daftar.rows.map(r => r.id)));
    cek('antrean TPP memuat kasus C saja dari fixture',
      antrean.some(r => r.id === kasus.C.a) && !antrean.some(r => r.id === kasus.A.a));
    cek('dashboard menunggu finalisasi >=1 (kasus F)',
      dash.sidangMenungguFinalisasi >= 1, `${dash.sidangMenungguFinalisasi}`);
    // Scope PK: dashboard PK hanya caseload-nya, angka antrean sama
    const dashPk = (await api(sv.base, pk.cookie, 'GET', '/api/dashboard')).json;
    cek('scope PK: menunggu jadwal PK = 1 (kasusnya sendiri)',
      dashPk.alurMenungguJadwal === 1, `${dashPk.alurMenungguJadwal}`);
  } finally { await sv.berhenti(); }

  // Kesetaraan query LAMA di DB fixture yang sama
  {
    const ambil = (nama) => {
      const i = srv.indexOf(`function ${nama}(`);
      let d = 0; const j = srv.indexOf('{', i);
      for (let k = j; k < srv.length; k++) {
        if (srv[k] === '{') d++;
        else if (srv[k] === '}') { d--; if (!d) return srv.slice(i, k + 1); }
      }
      throw new Error(nama);
    };
    const MODE_SIMULASI = false;
    const kode = ['tahunNoregSQL', 'laporanFinalTeruploadSQL', 'litmasPunyaTugasSQL',
      'episodeAktifLitmasSQL', 'tahapAlurTurunanSQL', 'statusAlurTurunanSQL',
      'alurBertugasTerdaftarSQL', 'peringkatTahapAlurSQL', 'kelengkapanAlurSQL',
      'episodeSamaAlurSQL', 'alurWakilEpisodeSQL', 'arsipAlurSQL', 'pkEpisodeAlurSQL']
      .map(ambil).join('\n');
    eval(kode + ';globalThis.__f189={tahapAlurTurunanSQL,statusAlurTurunanSQL,alurBertugasTerdaftarSQL,alurWakilEpisodeSQL,arsipAlurSQL,pkEpisodeAlurSQL};');
    const F = globalThis.__f189;
    const sid = (v) => v === null || v === undefined || v === '' ? null : String(v);
    const db2 = new DatabaseSync(dbPath, { readOnly: true });
    const lamaPerTahap = db2.prepare(`SELECT ${F.tahapAlurTurunanSQL('a')} AS tahap_turunan, COUNT(*) c
      FROM alur_kasus a WHERE ${F.statusAlurTurunanSQL('a')}='BERJALAN'
      AND ${F.alurBertugasTerdaftarSQL('a')} AND ${F.alurWakilEpisodeSQL('a')}
      AND ${F.arsipAlurSQL('a')} GROUP BY tahap_turunan`).all();
    const baruPerTahap = {};
    for (const p of hasilEndpoint.mon.perTahap) if (p.jumlah) baruPerTahap[p.tahap] = p.jumlah;
    // pipeline menggabungkan tahap lama ke 9 tahap; bandingkan total berjalan
    const totalLama = lamaPerTahap.reduce((a, r) => a + r.c, 0);
    const totalBaru = hasilEndpoint.mon.perTahap
      .filter(p => p.tahap !== 'SELESAI').reduce((a, p) => a + p.jumlah, 0);
    cek('setara query lama: total alur berjalan pipeline', totalLama === totalBaru,
      `${totalLama} vs ${totalBaru}`);
    const lamaAktifPk = db2.prepare(`SELECT COUNT(*) c FROM alur_kasus a
      WHERE ${F.statusAlurTurunanSQL('a')}='BERJALAN' AND ${F.alurBertugasTerdaftarSQL('a')}
      AND ${F.alurWakilEpisodeSQL('a')} AND ${F.arsipAlurSQL('a')}
      AND ${F.pkEpisodeAlurSQL('a', true)}`).get(sid(pkId), sid(pkId), pkId).c;
    const barisPk = hasilEndpoint.mon.perPK.find(p => Number(p.pk_id) === Number(pkId));
    cek('setara query lama: aktif per PK', lamaAktifPk === barisPk.aktif,
      `${lamaAktifPk} vs ${barisPk.aktif}`);
    const lamaMenunggu = db2.prepare(`SELECT COUNT(*) c FROM alur_kasus a
      WHERE ${F.pkEpisodeAlurSQL('a', false)} AND ${F.statusAlurTurunanSQL('a')}='BERJALAN'
      AND ${F.tahapAlurTurunanSQL('a')}='ANTRIAN_TPP' AND ${F.alurBertugasTerdaftarSQL('a')}
      AND ${F.alurWakilEpisodeSQL('a')} AND ${F.arsipAlurSQL('a')}`)
      .get(sid(pkId), sid(pkId), pkId).c;
    cek('setara query lama: menunggu sidang per PK', lamaMenunggu === barisPk.menungguSidang,
      `${lamaMenunggu} vs ${barisPk.menungguSidang}`);
    db2.close();
  }
  rmSync(dir, { recursive: true, force: true });
}

console.log('== DB terintegrasi: angka konsisten + waktu longgar ==');
const dbSumber = path.join(akar, '..', 'monalisa-hp-test-v2', 'monalisa-terintegrasi.db');
if (!existsSync(dbSumber)) {
  console.log('  SKIP DB terintegrasi tidak ditemukan');
} else {
  const dir = buatSandbox(dbSumber);
  const { DatabaseSync } = require('node:sqlite');
  {
    const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
    const ada = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='pengaturan'").get();
    if (ada) db.prepare("DELETE FROM pengaturan WHERE kunci IN ('fonnte_token','apps_script_url','apps_script_token')").run();
    db.close();
  }
  const sv = await jalankanServer(dir);
  try {
    const admin = await login(sv.base, 'admin', 'admin123');
    cek('login Admin DB terintegrasi', admin.ok);
    const dashR = await api(sv.base, admin.cookie, 'GET', '/api/dashboard');
    const monR = await api(sv.base, admin.cookie, 'GET', '/api/monitoring');
    const agendaR = await api(sv.base, admin.cookie, 'GET', '/api/agenda');
    const dash = dashR.json, mon = monR.json;
    console.log(`  .. dashboard ${dashR.ms.toFixed(0)}ms monitoring ${monR.ms.toFixed(0)}ms agenda ${agendaR.ms.toFixed(0)}ms total=${dash.totalKlien}`);
    cek('partisi dashboard menjumlah ke total',
      dash.klienAktif + dash.klienBerakhir + dash.klienBelumAktif + dash.klienLitmasSaja === dash.totalKlien);
    cek('butuh perhatian konsisten dashboard/Monitoring/Agenda',
      dash.alurPerluPerhatian === mon.butuhPerhatian.length
      && agendaR.json.filter(x => x.ref_type === 'alur').length === mon.butuhPerhatian.length);
    cek('pipeline Monitoring 9 tahap', mon.perTahap.length === 9);
    // Ambang longgar anti-flaky: baseline dashboard 13,5 dtk,
    // Monitoring 80,9 dtk, Agenda 13,3 dtk di mesin yang sama.
    cek('dashboard < 3 dtk (baseline 13,5 dtk)', dashR.ms < 3000, `${dashR.ms.toFixed(0)}ms`);
    cek('Monitoring < 3 dtk (baseline 80,9 dtk)', monR.ms < 3000, `${monR.ms.toFixed(0)}ms`);
    cek('Agenda < 3 dtk (baseline 13,3 dtk)', agendaR.ms < 3000, `${agendaR.ms.toFixed(0)}ms`);
  } finally {
    await sv.berhenti();
    rmSync(dir, { recursive: true, force: true });
  }
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
