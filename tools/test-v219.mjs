// Uji v2.19 — Menunggu finalisasi hanya peserta bertugas:
// Agenda menampilkan sidang data lalu tanpa tugas ("Tanpa klien
// terkait", Lewat) yang tidak bisa diselesaikan di mana pun
// (screenshot Fayhsa 19 Des 2026). Satu definisi per peserta
// untuk Agenda + Beranda: diputuskan + finalisasi belum SELESAI
// + Litmas punya tugas_pk tertaut. Historis pasif tanpa tugas
// dianggap selesai turunan. Tanpa Playwright.
// Jalankan dari root salinan uji: node tools/test-v219.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const akar = process.cwd();
const srv = readFileSync('server.js', 'utf8');
const app = readFileSync('public/app.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const tidur = (ms) => new Promise(r => setTimeout(r, ms));

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.25',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.82';"));
cek('definisi v2.19 di arsip sesudah v2.18, sebelum Sebelum push',
  agents.indexOf('## Definisi v2.19') > agents.indexOf('## Definisi v2.18')
  && agents.indexOf('## Definisi v2.19') < agents.indexOf('## Sebelum push'));
cek('aturan hidup AGENTS: menunggu finalisasi hanya peserta bertugas',
  agents.includes('Menunggu finalisasi (Agenda + Beranda, satu definisi per'));
cek('dependensi 10 termasuk sharp v2.59', Object.keys(pkg.dependencies).length === 10 && !!pkg.dependencies.sharp);

console.log('== Statis: satu definisi + scope + pintu klik ==');
cek('predikat peserta mensyaratkan tugas tertaut (litmasPunyaTugasSQL)',
  srv.includes('function menungguFinalisasiPesertaSQL(alias)')
  && srv.includes("AND ${litmasPunyaTugasSQL(`${alias}.litmas_id`)}")
  && srv.includes("${alias}.keputusan IN ('Disetujui','Ditolak','Perlu Perbaikan')"));
cek('definisi lama level sidang tanpa syarat tugas sudah tidak ada',
  !srv.includes('MENUNGGU_FINALISASI_SQL'));
cek('Agenda + Beranda memakai predikat + scope yang sama',
  (srv.match(/menungguFinalisasiPesertaSQL\('sk'\)/g) || []).length === 2
  && (srv.match(/scopeMenungguFinalisasiV219\(req\.user/g) || []).length === 2);
cek('scope PK = pemilik tugas, bukan caseload klien.pk_id',
  srv.includes('function scopeMenungguFinalisasiV219(user, pkFilter)')
  && srv.includes("CAST(t219.pk_id AS TEXT)=?"));
cek('item Agenda per peserta: klien_nama terisi, judul menyebut Tugas Saya',
  srv.includes('klien_nama: r.klien_nama')
  && srv.includes('selesaikan di Tugas Saya (kirim via Srikandi'));
cek('klik PK ke Tugas Saya, non-PK ke detail Sidang TPP',
  srv.includes("ref_type: pkPemilik ? 'finalisasi-tugas' : 'sidang'")
  && app.includes("else if (refType === 'finalisasi-tugas') show('tugas-saya');"));
cek('Beranda: label per laporan, tombol PK Tugas Saya, pejabat Sidang',
  (app.match(/Laporan menunggu pengiriman Srikandi/g) || []).length === 2
  && !app.includes('Sidang menunggu pengiriman Srikandi')
  && app.includes(`onclick="show('tugas-saya')">Buka Tugas Saya →</button>`));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v219-'));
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
  return dir;
}
let portBerikut = 32919 + Math.floor(Math.random() * 300);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v219', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.FONNTE_MOCK_MODE; delete env.MONALISA_CONFIG_INSTANSI; delete env.MONALISA_MODE_SIMULASI;
  const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 120000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null) throw new Error('server uji mati saat start:\n' + keluaran.slice(-2000));
    try { const r = await fetch(base + '/'); if (r.ok) { await r.text(); break; } } catch (e) { /* belum siap */ }
    await tidur(400);
  }
  return {
    base,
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
  return { ok: r.ok, cookie, body: await r.json().catch(() => ({})) };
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
async function api(base, cookie, url) {
  const r = await fetch(base + url, { headers: { Cookie: cookie } });
  return { ok: r.ok, status: r.status, json: await r.json().catch(() => null) };
}
const itemFin = (agenda) => (agenda || []).filter(x => x.jenis === 'Menunggu Upload Laporan Bertandatangan');

console.log('== Sandbox: historis pasif vs peserta bertugas ==');
{
  const dir = buatSandbox();
  const dbPath = path.join(dir, 'data', 'monalisa.db');
  // Putaran 1: seed + baseline hitungan sebelum fixture.
  let sv = await jalankanServer(dir);
  let dasarAdmin, dasarPk;
  try {
    const admin = await login(sv.base, 'admin', 'admin123');
    const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
    cek('login Admin + PK', admin.ok && pk.ok && pk.peran === 'PK');
    dasarAdmin = (await api(sv.base, admin.cookie, '/api/dashboard')).json.sidangMenungguFinalisasi;
    dasarPk = (await api(sv.base, pk.cookie, '/api/dashboard')).json.sidangMenungguFinalisasi;
    cek('baseline hitungan Beranda terbaca', Number.isInteger(dasarAdmin) && Number.isInteger(dasarPk),
      `${dasarAdmin}/${dasarPk}`);
  } finally { await sv.berhenti(); }

  // Fixture langsung di DB sandbox (server mati).
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync(dbPath);
  const fayhsa = db.prepare("SELECT id, password_hash FROM users WHERE username='fayhsa'").get();
  const pkLainId = db.prepare(`INSERT INTO users (username,password_hash,nama,peran,seksi,jabatan_fungsional,aktif,must_change_password)
    VALUES ('pkuji219',?,'PK Uji 219','PK','BKD','PK_MUDA',1,0)`).run(fayhsa.password_hash).lastInsertRowid;
  const tgl = (geser) => db.prepare("SELECT date('now','localtime',?) d").get(geser).d;
  const buatKasus = (nama, pkKlien, denganTugas, tanggalSidang, noSidang) => {
    const k = db.prepare(`INSERT INTO klien (nama, kategori, pk_id, no_registrasi, status, jenis_program)
      VALUES (?, 'Dewasa', ?, ?, 'Registrasi', 'PB')`).run(nama, String(pkKlien), 'REG-UJI219-' + noSidang).lastInsertRowid;
    const l = db.prepare(`INSERT INTO litmas (klien_id, no_permintaan, jenis_litmas, status, deadline, pk_id)
      VALUES (?, ?, 'PB', 'Selesai', ?, ?)`).run(String(k), `219/${noSidang}/Lit.PB/01/I/2027`, tgl('+7 days'), String(fayhsa.id)).lastInsertRowid;
    if (denganTugas) {
      db.prepare(`INSERT INTO tugas_pk (pk_id, klien_id, litmas_id, jenis_tugas, status, deadline)
        VALUES (?, ?, ?, 'Litmas', 'DIPROSES', ?)`).run(fayhsa.id, k, l, tgl('+7 days'));
    }
    const sg = db.prepare(`INSERT INTO sidang_tpp (no_sidang, tanggal, status) VALUES (?, ?, 'Selesai')`)
      .run(noSidang, tanggalSidang).lastInsertRowid;
    const sk = db.prepare(`INSERT INTO sidang_klien (sidang_id, litmas_id, klien_id, keputusan)
      VALUES (?, ?, ?, 'Disetujui')`).run(String(sg), String(l), String(k)).lastInsertRowid;
    return { k, l, sg, sk };
  };
  // H: historis pasif tanpa tugas (kasus screenshot), sidang 10 hari lalu.
  const H = buatKasus('Klien Historis Uji219', fayhsa.id, false, tgl('-10 days'), 'UJI219-H');
  // B: peserta bertugas milik Fayhsa, caseload klien di PK lain,
  // sidang 40 hari lalu (di luar batas 30 hari Agenda lama).
  const B = buatKasus('Klien Bertugas Uji219', pkLainId, true, tgl('-40 days'), 'UJI219-B');
  db.close();

  sv = await jalankanServer(dir);
  try {
    const admin = await login(sv.base, 'admin', 'admin123');
    const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
    const pkLain = await login(sv.base, 'pkuji219', 'fayhsa123X1');
    cek('login PK lain', pkLain.ok && pkLain.peran === 'PK');

    const agendaAdmin = itemFin((await api(sv.base, admin.cookie, '/api/agenda')).json);
    const agendaPk = itemFin((await api(sv.base, pk.cookie, '/api/agenda')).json);
    const agendaPkLain = itemFin((await api(sv.base, pkLain.cookie, '/api/agenda')).json);
    const dashAdmin = (await api(sv.base, admin.cookie, '/api/dashboard')).json.sidangMenungguFinalisasi;
    const dashPk = (await api(sv.base, pk.cookie, '/api/dashboard')).json.sidangMenungguFinalisasi;
    const dashPkLain = (await api(sv.base, pkLain.cookie, '/api/dashboard')).json.sidangMenungguFinalisasi;

    // (a) historis pasif tanpa tugas: tidak ada item, hitungan tidak naik karenanya
    cek('(a) historis pasif tanpa tugas tidak masuk Agenda Admin/PK',
      !agendaAdmin.some(x => x.klien_nama === 'Klien Historis Uji219')
      && !agendaPk.some(x => x.klien_nama === 'Klien Historis Uji219'),
      JSON.stringify(agendaAdmin.map(x => x.klien_nama)));
    cek('(a) hitungan Beranda naik tepat 1 (hanya peserta bertugas)',
      dashAdmin === dasarAdmin + 1 && dashPk === dasarPk + 1,
      `admin ${dasarAdmin}->${dashAdmin}, pk ${dasarPk}->${dashPk}`);

    // (b) peserta bertugas: item per klien + klik sesuai peran
    const itemBAdmin = agendaAdmin.find(x => x.klien_nama === 'Klien Bertugas Uji219');
    const itemBPk = agendaPk.find(x => x.klien_nama === 'Klien Bertugas Uji219');
    cek('(b) peserta bertugas muncul per klien di Agenda Admin + PK pemilik tugas',
      !!itemBAdmin && !!itemBPk, JSON.stringify({ agendaAdmin, agendaPk }));
    cek('(b) judul menyebut sidang + penyelesaian di Tugas Saya, bukan Tanpa klien',
      !!itemBPk && itemBPk.judul.includes('UJI219-B') && itemBPk.judul.includes('Tugas Saya')
      && itemBPk.klien_nama === 'Klien Bertugas Uji219');
    cek('(b) klik PK pemilik tugas -> Tugas Saya; Admin -> detail Sidang TPP',
      !!itemBPk && itemBPk.ref_type === 'finalisasi-tugas'
      && !!itemBAdmin && itemBAdmin.ref_type === 'sidang' && Number(itemBAdmin.ref_id) === Number(B.sg),
      JSON.stringify({ itemBPk, itemBAdmin }));
    cek('(b) sidang bertugas 40 hari lalu tetap tampil (tidak hilang batas 30 hari)',
      !!itemBPk && itemBPk.urgensi === 'Lewat');

    // (d) scope PK lain: tidak melihat item/hitungan tugas PK pemilik,
    // walau kliennya caseload dia.
    cek('(d) PK lain tidak melihat item finalisasi tugas PK pemilik',
      !agendaPkLain.some(x => x.klien_nama === 'Klien Bertugas Uji219'),
      JSON.stringify(agendaPkLain));
    cek('(d) hitungan Beranda PK lain tidak memuat peserta bertugas itu',
      dashPkLain === dasarPk || dashPkLain < dashPk, `${dashPkLain} vs pk ${dashPk}`);

    // (c) finalisasi peserta SELESAI -> item hilang, hitungan kembali
    const db2 = new DatabaseSync(dbPath);
    const fin = db2.prepare(`INSERT INTO finalisasi_laporan (sidang_id, litmas_id, status)
      VALUES (?, ?, 'SELESAI')`).run(B.sg, B.l).lastInsertRowid;
    db2.prepare(`INSERT INTO finalisasi_peserta (finalisasi_id, sidang_klien_id, litmas_id, klien_id, status)
      VALUES (?, ?, ?, ?, 'SELESAI')`).run(fin, B.sk, String(B.l), String(B.k));
    db2.close();
    const agendaSesudah = itemFin((await api(sv.base, pk.cookie, '/api/agenda')).json);
    const dashSesudah = (await api(sv.base, admin.cookie, '/api/dashboard')).json.sidangMenungguFinalisasi;
    cek('(c) sesudah finalisasi SELESAI item Agenda hilang',
      !agendaSesudah.some(x => x.klien_nama === 'Klien Bertugas Uji219'),
      JSON.stringify(agendaSesudah));
    cek('(c) sesudah finalisasi SELESAI hitungan Beranda kembali baseline',
      dashSesudah === dasarAdmin, `${dasarAdmin} -> ${dashSesudah}`);
    void H;
  } finally { await sv.berhenti(); }
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
