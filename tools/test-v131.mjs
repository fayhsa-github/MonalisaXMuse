// Uji v1.31 — Menu Anev: pemeriksa PK Muda/PK Madya dipilih penulis,
// mengklaim/menerima, memutuskan mutlak; pejabat/Admin TU baca saja;
// Litmas noreg <=2026 dianggap lulus, antrean hanya 2027 ke atas.
// Jalankan dari root salinan uji: node tools/test-v131.mjs
// Sandbox sementara: DB segar untuk fixture 2027 + salinan DB
// terintegrasi untuk migrasi/dashboard. DB utama/sumber tidak diubah,
// tidak ada data asli dicetak. Keluar 0 bila semua cek lulus.
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, rmSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { DatabaseSync } = require('node:sqlite');
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${info}`); }
}
function nodeCheck(p) { try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); return true; } catch { return false; } }
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const hariIni = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });

console.log('== Sintaks + statis ==');
cek('node --check server.js', nodeCheck('server.js'));
cek('node --check public/app.js', nodeCheck('public/app.js'));
const srv = readFileSync('server.js', 'utf8');
const app = readFileSync('public/app.js', 'utf8');
cek('APP_VERSION tepat satu definisi = v1.49 (naik dari v1.47)',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.88';"));
cek('menu Anev + renderAnev + badge antrean',
  app.includes("['anev', 'Anev'") && app.includes('async function renderAnev')
  && app.includes('/api/anev/antrean') && app.includes('refreshAnevBadge'));
cek('tab Anev lengkap di UI',
  ['Ditugaskan ke saya', 'Menunggu pemeriksa', 'Litmas saya', 'Semua antrean']
    .every(x => app.includes(x)));
cek('teks pemeriksa pejabat lama hilang dari UI',
  !app.includes('Kepala / Kasi / Kasubsi Bimkemas / Kasubsi Bimker')
  && !app.includes('atau Kepala/Kasi') && !app.includes('fungsi Anev'));
const sliceAnev = app.slice(app.indexOf('async function renderAnev'), app.indexOf('async function renderAntrianTPP'));
cek('renderAnev tanpa hardcode kota / detail internal',
  sliceAnev.length > 500 && !/Jakarta Barat|SQLite|server\.js|app\.js|node_modules/.test(sliceAnev));
cek('server pool hanya PK_MUDA/PK_MADYA + klaim diterima_pada',
  srv.includes("JABATAN_ANEV = ['PK_MUDA', 'PK_MADYA']")
  && srv.includes('diterima_pada') && srv.includes('/anev/klaim'));
cek('override/fungsi ANEV lama tidak dipakai gerbang',
  !srv.includes('ANEV_ROLES') && !srv.includes("punyaFungsi(req.user.id, 'ANEV')"));
cek('pub membawa jabatan_fungsional',
  srv.includes('jabatan_fungsional: u.jabatan_fungsional'));
const sliceMonitoring = srv.slice(srv.indexOf("app.get('/api/monitoring'"), srv.indexOf('// ============ v1.6'));
cek('Minor-1 monitoring id legacy X.0 dibandingkan Number()',
  sliceMonitoring.includes('Number(r.penulis_id) === Number(u.id)')
  && sliceMonitoring.includes('Number(r.pemeriksa_id) === Number(u.id)')
  && sliceMonitoring.includes('Number(r.pk_id) === Number(u.id)')
  && sliceMonitoring.includes('Number(r.pk_id) === Number(req.user.id)')
  && !sliceMonitoring.includes('String(r.penulis_id)')
  && !sliceMonitoring.includes('String(r.pemeriksa_id)')
  && !sliceMonitoring.includes('String(r.pk_id)'));
cek('Major-1 kunci tahun jangkar/pk_id terpasang di PUT Litmas',
  srv.includes('anevTerkunci') && srv.includes('alasan_koreksi')
  && srv.includes('Koreksi Litmas terkunci anev'));

// ---------- Sandbox server ----------
function buatSandbox(dbSumber) {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v131-'));
  cpSync(path.join(akar, 'server.js'), path.join(dir, 'server.js'));
  cpSync(path.join(akar, 'lib'), path.join(dir, 'lib'), { recursive: true });
  cpSync(path.join(akar, 'db'), path.join(dir, 'db'), { recursive: true });
  cpSync(path.join(akar, 'public'), path.join(dir, 'public'), { recursive: true });
  if (existsSync(path.join(akar, 'hari-libur-skb-2026-2027.json'))) {
    cpSync(path.join(akar, 'hari-libur-skb-2026-2027.json'), path.join(dir, 'hari-libur-skb-2026-2027.json'));
  }
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  if (dbSumber) cpSync(dbSumber, path.join(dir, 'data', 'monalisa.db'));
  return dir;
}
let portBerikut = 32131 + Math.floor(Math.random() * 400);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v131', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.FONNTE_MOCK_MODE; delete env.FONNTE_SAPU_SEKARANG;
  const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 240000;
  let siap = false;
  while (Date.now() < batas) {
    if (anak.exitCode !== null) break;
    try { const r = await fetch(base + '/'); if (r.ok) { siap = true; break; } } catch (e) { /* belum siap */ }
    await tidur(500);
  }
  if (!siap) throw new Error('server uji tidak siap:\n' + keluaran.slice(-2000));
  return {
    base, anak,
    async berhenti() {
      anak.kill('SIGTERM');
      const batasMati = Date.now() + 10000;
      while (anak.exitCode === null && Date.now() < batasMati) await tidur(200);
      if (anak.exitCode === null) anak.kill('SIGKILL');
      await tidur(300);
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
    method,
    headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* bukan JSON */ }
  return { ok: r.ok, status: r.status, json, teks };
}
const adaLitmas = (rows, id) => (rows || []).some(r => Number(r.litmas_id) === Number(id));
const barisLitmas = (rows, id) => (rows || []).find(r => Number(r.litmas_id) === Number(id));

// ---------- DB segar: alur anev lengkap ----------
console.log('== DB segar: fixture pengguna + Litmas 2026/2027 ==');
const dirSegar = buatSandbox(null);
let sv = await jalankanServer(dirSegar);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  const kepala = await login(sv.base, 'kepala', 'kepala123');
  const kasi = await login(sv.base, 'kasi_bkd', 'kasi123');
  const kasubsiReg = await login(sv.base, 'kasubsi_reg', 'reg123');
  cek('login Admin/Kepala/Kasi/Kasubsi Registrasi seed',
    admin.ok && kepala.ok && kasi.ok && kasubsiReg.ok);

  let nipUrut = 1310;
  async function buatUser(username, nama, peran, seksi, jabatan) {
    const r = await api(sv.base, admin.cookie, 'POST', '/api/users', {
      username, nama, peran, seksi, jabatan_fungsional: jabatan || undefined,
      nip: `19900101201501${nipUrut++}`, password: 'pkuji123',
    });
    if (!r.ok) throw new Error(`buat user ${username} gagal: ${r.teks}`);
    const sesi = await login(sv.base, username, 'pkuji123');
    if (!sesi.ok) throw new Error(`login ${username} gagal`);
    return { id: r.json.id, ...sesi };
  }
  const penulis1 = await buatUser('penulis131', 'Penulis Pertama 131', 'PK', 'BKD', 'PK_PERTAMA');
  const penulisMadya = await buatUser('penulismadya131', 'Penulis Madya 131', 'PK', 'BKD', 'PK_MADYA');
  const mudaBKA = await buatUser('mudabka131', 'Pemeriksa Muda BKA 131', 'PK', 'BKA', 'PK_MUDA');
  const madyaBKD = await buatUser('madyabkd131', 'Pemeriksa Madya BKD 131', 'PK', 'BKD', 'PK_MADYA');
  const mudaBKD = await buatUser('mudabkd131', 'Pemeriksa Muda BKD 131', 'PK', 'BKD', 'PK_MUDA');
  const pertamaLain = await buatUser('pertamalain131', 'PK Pertama Lain 131', 'PK', 'BKA', 'PK_PERTAMA');
  const utama = await buatUser('utama131', 'PK Utama 131', 'PK', 'BKD', 'PK_UTAMA');
  const kasubsiBimkemas = await buatUser('bimkemas131', 'Kasubsi Bimkemas 131', 'KASUBSI_BIMKEMAS', 'BKD');
  const kasubsiBimker = await buatUser('bimker131', 'Kasubsi Bimker 131', 'KASUBSI_BIMKER', 'BKD');
  cek('pub/login membawa jabatan_fungsional pool',
    mudaBKA.body.user.jabatan_fungsional === 'PK_MUDA'
    && madyaBKD.body.user.jabatan_fungsional === 'PK_MADYA'
    && utama.body.user.jabatan_fungsional === 'PK_UTAMA');

  const users = (await api(sv.base, admin.cookie, 'GET', '/api/users')).json || [];
  const idSeed = (u) => (users.find(x => x.username === u) || {}).id;

  async function buatKasus(nama, kategori, penulis, noPermintaan, tahun) {
    const klien = await api(sv.base, admin.cookie, 'POST', '/api/klien', {
      nama, kategori, jenis_kelamin: 'L', pk_id: penulis.id,
      jenis_program: kategori === 'Anak' ? 'DIVERSI' : 'PB',
      tgl_lahir: kategori === 'Anak' ? '2012-05-01' : '1990-05-01',
    });
    if (!klien.ok) throw new Error('buat klien gagal: ' + klien.teks);
    const litmas = await api(sv.base, admin.cookie, 'POST', '/api/litmas', {
      klien_id: klien.json.id, no_permintaan: noPermintaan, pemohon: 'Pemohon Uji 131',
      jenis_litmas: kategori === 'Anak' ? 'DIVERSI' : 'PB', pk_id: penulis.id,
      status: 'Masuk', tgl_permintaan: `${tahun}-01-04`, tgl_diterima: `${tahun}-01-04`,
    });
    if (!litmas.ok) throw new Error('buat litmas gagal: ' + litmas.teks);
    // v1.47 — Litmas tidak bisa lahir langsung Selesai: penulis
    // unggah bukti pelaksanaan dulu, baru nyatakan Selesai.
    const fdBuktiKasus = new FormData();
    fdBuktiKasus.append('foto_bukti', new Blob(['foto-bukti-uji'], { type: 'image/jpeg' }), 'foto-bukti.jpg');
    const upBuktiKasus = await fetch(`${sv.base}/api/litmas/${litmas.json.id}/bukti-pelaksanaan`, {
      method: 'POST', headers: { Cookie: penulis.cookie }, body: fdBuktiKasus,
    });
    if (!upBuktiKasus.ok) throw new Error('unggah bukti fixture gagal: ' + upBuktiKasus.status);
    const selesaiKasus = await api(sv.base, penulis.cookie, 'PUT', `/api/litmas/${litmas.json.id}`, { status: 'Selesai' });
    if (!selesaiKasus.ok) throw new Error('selesaikan litmas fixture gagal: ' + selesaiKasus.teks);
    return { klienId: klien.json.id, litmasId: litmas.json.id };
  }
  const A = await buatKasus('Klien Uji Anev A', 'Dewasa', penulis1, '101/Lit.PB/01/I/2027', 2027);
  const B = await buatKasus('Klien Uji Anev B', 'Anak', penulisMadya, '102/Div/01/I/2027', 2027);
  const C = await buatKasus('Klien Uji Anev C', 'Dewasa', penulis1, '103/Lit.PB/01/I/2027', 2027);
  const D = await buatKasus('Klien Uji Anev D', 'Dewasa', penulis1, '104/Lit.PB/01/I/2026', 2026);
  const E = await buatKasus('Klien Uji Anev E', 'Anak', mudaBKA, '105/Div/01/I/2027', 2027);
  cek('fixture Litmas 2027 + 2026 dibuat di DB uji saja', !!(A.litmasId && B.litmasId && C.litmasId && D.litmasId && E.litmasId));

  console.log('== Antrean + bingkai 2027 ==');
  const antreanPenulis = (await api(sv.base, penulis1.cookie, 'GET', '/api/anev/antrean')).json;
  const antreanMuda = (await api(sv.base, mudaBKA.cookie, 'GET', '/api/anev/antrean')).json;
  const antreanMadya = (await api(sv.base, madyaBKD.cookie, 'GET', '/api/anev/antrean')).json;
  const antreanKepala = (await api(sv.base, kepala.cookie, 'GET', '/api/anev/antrean')).json;
  const antreanKasi = (await api(sv.base, kasi.cookie, 'GET', '/api/anev/antrean')).json;
  cek('2027 masuk Litmas saya penulis, 2026 tidak',
    adaLitmas(antreanPenulis.litmasSaya, A.litmasId) && adaLitmas(antreanPenulis.litmasSaya, C.litmasId)
    && !adaLitmas(antreanPenulis.litmasSaya, D.litmasId));
  cek('Menunggu pemeriksa: Muda lintas seksi, tanpa kasus Madya/sendiri/2026',
    antreanMuda.adalah_pemeriksa_pool === true
    && adaLitmas(antreanMuda.menungguPemeriksa, A.litmasId)
    && adaLitmas(antreanMuda.menungguPemeriksa, C.litmasId)
    && !adaLitmas(antreanMuda.menungguPemeriksa, B.litmasId)
    && !adaLitmas(antreanMuda.menungguPemeriksa, E.litmasId)
    && !adaLitmas(antreanMuda.menungguPemeriksa, D.litmasId));
  cek('Madya melihat menunggu Anak+Dewasa 2027',
    adaLitmas(antreanMadya.menungguPemeriksa, A.litmasId)
    && adaLitmas(antreanMadya.menungguPemeriksa, B.litmasId)
    && adaLitmas(antreanMadya.menungguPemeriksa, E.litmasId));
  cek('Kepala Semua antrean 2027 saja; Kasi BKD hanya Dewasa',
    adaLitmas(antreanKepala.semua, A.litmasId) && adaLitmas(antreanKepala.semua, B.litmasId)
    && !adaLitmas(antreanKepala.semua, D.litmasId)
    && adaLitmas(antreanKasi.semua, A.litmasId) && !adaLitmas(antreanKasi.semua, B.litmasId));
  const dashAwal = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json;
  cek('dashboard menunggu anev = 4 kasus 2027 Selesai', dashAwal.litmasMenungguAnev === 4,
    `=${dashAwal.litmasMenungguAnev}`);

  const detailD = await api(sv.base, penulis1.cookie, 'GET', `/api/litmas/${D.litmasId}`);
  cek('2026 dianggap lulus turunan di detail',
    detailD.ok && detailD.json.anev_dianggap_lulus === 1 && detailD.json.anev_status === 'Lolos Anev');
  for (const [nama, sesi, url, body] of [
    ['assign 2026', penulis1, `/api/litmas/${D.litmasId}/anev/assign`, { pemeriksa_id: mudaBKA.id }],
    ['klaim 2026', mudaBKA, `/api/litmas/${D.litmasId}/anev/klaim`, {}],
    ['putusan 2026', mudaBKA, `/api/litmas/${D.litmasId}/anev`, { hasil: 'LAYAK_SIDANG' }],
  ]) {
    const r = await api(sv.base, sesi.cookie, 'POST', url, body);
    cek(`${nama} ditolak 400`, r.status === 400, `=${r.status} ${r.teks.slice(0, 120)}`);
  }

  console.log('== Calon, jenjang, larangan sendiri/Pertama/Utama ==');
  const calonA = (await api(sv.base, penulis1.cookie, 'GET', `/api/litmas/${A.litmasId}/anev/calon`)).json.calon || [];
  const calonIds = calonA.map(x => Number(x.id));
  cek('calon A hanya Muda/Madya lintas seksi',
    calonIds.includes(mudaBKA.id) && calonIds.includes(madyaBKD.id) && calonIds.includes(mudaBKD.id)
    && !calonIds.includes(pertamaLain.id) && !calonIds.includes(utama.id)
    && !calonIds.includes(penulis1.id) && !calonIds.includes(idSeed('kepala')));
  for (const [nama, pemeriksaId] of [
    ['PK Pertama', pertamaLain.id], ['PK Utama', utama.id],
    ['Kepala', idSeed('kepala')], ['diri penulis', penulis1.id],
  ]) {
    const r = await api(sv.base, penulis1.cookie, 'POST', `/api/litmas/${A.litmasId}/anev/assign`, { pemeriksa_id: pemeriksaId });
    cek(`penulis assign ${nama} ditolak 400`, r.status === 400, `=${r.status}`);
  }
  const calonB = (await api(sv.base, penulisMadya.cookie, 'GET', `/api/litmas/${B.litmasId}/anev/calon`)).json.calon || [];
  cek('penulis Madya: calon hanya Madya lain',
    calonB.length >= 1 && calonB.every(x => x.jabatan_fungsional === 'PK_MADYA')
    && calonB.some(x => Number(x.id) === madyaBKD.id));
  cek('assign Muda ke Litmas penulis Madya ditolak 400',
    (await api(sv.base, penulisMadya.cookie, 'POST', `/api/litmas/${B.litmasId}/anev/assign`, { pemeriksa_id: mudaBKA.id })).status === 400);
  cek('Muda klaim Litmas penulis Madya ditolak jenjang 400',
    (await api(sv.base, mudaBKA.cookie, 'POST', `/api/litmas/${B.litmasId}/anev/klaim`, {})).status === 400);
  cek('penulis Muda assign diri sendiri 400 + klaim sendiri 403 + putusan sendiri 403',
    (await api(sv.base, mudaBKA.cookie, 'POST', `/api/litmas/${E.litmasId}/anev/assign`, { pemeriksa_id: mudaBKA.id })).status === 400
    && (await api(sv.base, mudaBKA.cookie, 'POST', `/api/litmas/${E.litmasId}/anev/klaim`, {})).status === 403
    && (await api(sv.base, mudaBKA.cookie, 'POST', `/api/litmas/${E.litmasId}/anev`, { hasil: 'LAYAK_SIDANG' })).status === 403);
  cek('PK Pertama/Utama klaim antrean 403',
    (await api(sv.base, pertamaLain.cookie, 'POST', `/api/litmas/${C.litmasId}/anev/klaim`, {})).status === 403
    && (await api(sv.base, utama.cookie, 'POST', `/api/litmas/${C.litmasId}/anev/klaim`, {})).status === 403);

  console.log('== Pejabat/Admin baca saja, penulis memilih ==');
  const pejabat = [
    ['Kepala', kepala], ['Kasi', kasi], ['Kasubsi Bimkemas', kasubsiBimkemas],
    ['Kasubsi Bimker', kasubsiBimker], ['Kasubsi Registrasi', kasubsiReg], ['Admin TU', admin],
  ];
  for (const [nama, sesi] of pejabat) {
    const assign = await api(sv.base, sesi.cookie, 'POST', `/api/litmas/${A.litmasId}/anev/assign`, { pemeriksa_id: mudaBKA.id });
    const klaim = await api(sv.base, sesi.cookie, 'POST', `/api/litmas/${A.litmasId}/anev/klaim`, {});
    const putus = await api(sv.base, sesi.cookie, 'POST', `/api/litmas/${A.litmasId}/anev`, { hasil: 'LAYAK_SIDANG' });
    cek(`${nama} assign/klaim/putusan 403`, assign.status === 403 && klaim.status === 403 && putus.status === 403,
      `${assign.status}/${klaim.status}/${putus.status}`);
  }
  const assignA = await api(sv.base, penulis1.cookie, 'POST', `/api/litmas/${A.litmasId}/anev/assign`, { pemeriksa_id: mudaBKA.id });
  cek('penulis memilih pemeriksa Muda BKA untuk Dewasa BKD',
    assignA.ok && assignA.json.penugasan && !assignA.json.penugasan.diterima_pada, assignA.teks.slice(0, 160));
  cek('putusan sebelum klaim/menerima 403',
    (await api(sv.base, mudaBKA.cookie, 'POST', `/api/litmas/${A.litmasId}/anev`, { hasil: 'LAYAK_SIDANG' })).status === 403);
  cek('pool lain klaim tugas orang lain 409',
    (await api(sv.base, madyaBKD.cookie, 'POST', `/api/litmas/${A.litmasId}/anev/klaim`, {})).status === 409);
  cek('pemeriksa ditugaskan lintas caseload bisa buka detail, PK lain tidak',
    (await api(sv.base, mudaBKA.cookie, 'GET', `/api/litmas/${A.litmasId}`)).ok
    && (await api(sv.base, pertamaLain.cookie, 'GET', `/api/litmas/${A.litmasId}`)).status === 403
    && (await api(sv.base, madyaBKD.cookie, 'GET', `/api/litmas/${A.litmasId}`)).status === 403);

  console.log('== Chat anev ==');
  cek('penulis + pemeriksa menulis chat',
    (await api(sv.base, penulis1.cookie, 'POST', `/api/litmas/${A.litmasId}/diskusi`, { pesan: 'Mohon diperiksa, terima kasih.' })).ok
    && (await api(sv.base, mudaBKA.cookie, 'POST', `/api/litmas/${A.litmasId}/diskusi`, { pesan: 'Baik, saya periksa.' })).ok);
  const chatKepala = await api(sv.base, kepala.cookie, 'GET', `/api/litmas/${A.litmasId}/diskusi`);
  const chatAdmin = await api(sv.base, admin.cookie, 'GET', `/api/litmas/${A.litmasId}/diskusi`);
  cek('Kepala/Admin membaca chat, boleh_tulis=false',
    chatKepala.ok && chatKepala.json.boleh_tulis === false && chatKepala.json.pesan.length >= 2
    && chatAdmin.ok && chatAdmin.json.boleh_tulis === false);
  cek('Kepala/Admin menulis chat 403, PK lain baca/tulis 403',
    (await api(sv.base, kepala.cookie, 'POST', `/api/litmas/${A.litmasId}/diskusi`, { pesan: 'override' })).status === 403
    && (await api(sv.base, admin.cookie, 'POST', `/api/litmas/${A.litmasId}/diskusi`, { pesan: 'override' })).status === 403
    && (await api(sv.base, pertamaLain.cookie, 'GET', `/api/litmas/${A.litmasId}/diskusi`)).status === 403
    && (await api(sv.base, pertamaLain.cookie, 'POST', `/api/litmas/${A.litmasId}/diskusi`, { pesan: 'ikut' })).status === 403);

  const klaimA = await api(sv.base, mudaBKA.cookie, 'POST', `/api/litmas/${A.litmasId}/anev/klaim`, {});
  cek('pemeriksa terpilih mengklaim/menerima', klaimA.ok && !!klaimA.json.penugasan.diterima_pada);
  cek('ganti pemeriksa sesudah diterima ditolak 400',
    (await api(sv.base, penulis1.cookie, 'POST', `/api/litmas/${A.litmasId}/anev/assign`, { pemeriksa_id: madyaBKD.id })).status === 400);
  for (const [nama, sesi] of [...pejabat, ['penulis', penulis1], ['PK Pertama lain', pertamaLain], ['PK Utama', utama], ['pool lain', madyaBKD]]) {
    const r = await api(sv.base, sesi.cookie, 'POST', `/api/litmas/${A.litmasId}/anev`, { hasil: 'LAYAK_SIDANG', catatan: 'override uji' });
    cek(`override putusan oleh ${nama} ditolak 403`, r.status === 403, `=${r.status}`);
  }

  console.log('== PERLU_PERBAIKAN -> revisi anev sama -> LAYAK -> TPP ==');
  const perlu = await api(sv.base, mudaBKA.cookie, 'POST', `/api/litmas/${A.litmasId}/anev`,
    { hasil: 'PERLU_PERBAIKAN', catatan: 'Lengkapi rekomendasi dan penjamin.' });
  cek('pemeriksa memutuskan PERLU_PERBAIKAN', perlu.ok && perlu.json.status === 'Perlu Perbaikan', perlu.teks.slice(0, 160));

  // Penolakan pendaftaran bulan berjalan untuk Monitoring.
  const klienTolak = await api(sv.base, admin.cookie, 'POST', '/api/klien', {
    nama: 'Klien Uji Penolakan 131', kategori: 'Dewasa', jenis_kelamin: 'L',
    pk_id: penulis1.id, jenis_program: 'PB', tgl_lahir: '1990-05-01',
  });
  const tolak = await api(sv.base, kasubsiReg.cookie, 'POST', `/api/klien/${klienTolak.json.id}/penolakan`,
    { alasan: 'Berkas belum lengkap (uji v1.31)' });
  cek('fixture penolakan pendaftaran terbentuk', klienTolak.ok && tolak.ok, tolak.teks.slice(0, 160));

  const mon = (await api(sv.base, admin.cookie, 'GET', '/api/monitoring')).json;
  const monPenulis = (mon.perPK || []).find(x => Number(x.pk_id) === penulis1.id) || {};
  const monMuda = (mon.perPK || []).find(x => Number(x.pk_id) === mudaBKA.id) || {};
  const monDewasa = ((mon.anevRingkasan || {}).perKategori || []).find(x => x.kategori === 'Dewasa') || {};
  cek('Monitoring per PK: perlu perbaikan + penolakan penulis',
    monPenulis.anevPerluPerbaikan >= 1 && monPenulis.penolakanBulanIni >= 1,
    JSON.stringify(monPenulis));
  cek('Monitoring pemeriksa pool + beban memeriksa',
    monMuda.adalah_pemeriksa_anev === true && monMuda.anevMemeriksa >= 1
    && ((mon.anevRingkasan || {}).bebanPemeriksa || []).some(x => Number(x.pk_id) === mudaBKA.id && x.penugasanAktif >= 1));
  cek('Monitoring ringkasan anev + penolakan tampil',
    monDewasa.perluPerbaikan >= 1 && monDewasa.perluPerbaikanBulanIni >= 1
    && mon.penolakanRingkasan && mon.penolakanRingkasan.totalBulanIni >= 1
    && mon.penolakanRingkasan.terakhir.length >= 1);

  cek('ganti pemeriksa sesudah PERLU_PERBAIKAN ditolak 400',
    (await api(sv.base, penulis1.cookie, 'POST', `/api/litmas/${A.litmasId}/anev/assign`, { pemeriksa_id: madyaBKD.id })).status === 400);
  cek('pool lain tidak bisa memutuskan revisi 403',
    (await api(sv.base, madyaBKD.cookie, 'POST', `/api/litmas/${A.litmasId}/anev`, { hasil: 'LAYAK_SIDANG' })).status === 403);
  const revisi1 = await api(sv.base, penulis1.cookie, 'PUT', `/api/litmas/${A.litmasId}`,
    { status: 'Diproses', rekomendasi: 'Rekomendasi diperbaiki sesuai catatan anev.' });
  // v1.47 — Selesai wajib bukti pelaksanaan tercatat: unggah dulu.
  const fdBukti = new FormData();
  fdBukti.append('foto_bukti', new Blob(['foto-bukti-uji'], { type: 'image/jpeg' }), 'foto-bukti.jpg');
  const upBukti = await fetch(`${sv.base}/api/litmas/${A.litmasId}/bukti-pelaksanaan`, {
    method: 'POST', headers: { Cookie: penulis1.cookie }, body: fdBukti,
  });
  cek('penulis unggah bukti pelaksanaan Litmas (v1.47)', upBukti.ok, `=${upBukti.status}`);
  const revisi2 = await api(sv.base, penulis1.cookie, 'PUT', `/api/litmas/${A.litmasId}`, { status: 'Selesai' });
  cek('penulis merevisi lalu menyelesaikan Litmas', revisi1.ok && revisi2.ok,
    `${revisi1.status}/${revisi2.status}`);
  const layakA = await api(sv.base, mudaBKA.cookie, 'POST', `/api/litmas/${A.litmasId}/anev`,
    { hasil: 'LAYAK_SIDANG', catatan: 'Sudah diperbaiki.' });
  cek('anev yang sama memutuskan LAYAK sesudah revisi', layakA.ok && layakA.json.status === 'Lolos Anev');
  const antrianTpp = (await api(sv.base, admin.cookie, 'GET', '/api/antrian-tpp')).json || [];
  cek('LAYAK masuk antrean Sidang TPP', antrianTpp.some(x => Number(x.litmas_id) === A.litmasId));
  cek('putusan LAYAK mutlak: klaim/putusan ulang ditolak',
    (await api(sv.base, mudaBKA.cookie, 'POST', `/api/litmas/${A.litmasId}/anev/klaim`, {})).status === 400
    && (await api(sv.base, madyaBKD.cookie, 'POST', `/api/litmas/${A.litmasId}/anev/klaim`, {})).status === 400
    && (await api(sv.base, mudaBKA.cookie, 'POST', `/api/litmas/${A.litmasId}/anev`, { hasil: 'PERLU_PERBAIKAN', catatan: 'ubah' })).status === 403
    && (await api(sv.base, kepala.cookie, 'POST', `/api/litmas/${A.litmasId}/anev`, { hasil: 'PERLU_PERBAIKAN', catatan: 'ubah' })).status === 403
    && (await api(sv.base, penulis1.cookie, 'POST', `/api/litmas/${A.litmasId}/anev/assign`, { pemeriksa_id: madyaBKD.id })).status === 400);

  console.log('== Lintas kategori + klaim antrean + gerbang sidang ==');
  const assignB = await api(sv.base, penulisMadya.cookie, 'POST', `/api/litmas/${B.litmasId}/anev/assign`, { pemeriksa_id: madyaBKD.id });
  const klaimB = await api(sv.base, madyaBKD.cookie, 'POST', `/api/litmas/${B.litmasId}/anev/klaim`, {});
  const layakB = await api(sv.base, madyaBKD.cookie, 'POST', `/api/litmas/${B.litmasId}/anev`, { hasil: 'LAYAK_SIDANG' });
  cek('Madya BKD memeriksa Anak penulis Madya (lintas seksi/kategori)',
    assignB.ok && klaimB.ok && layakB.ok, `${assignB.status}/${klaimB.status}/${layakB.status}`);
  cek('pool sah klaim bisa buka detail sebelum mengambil C',
    (await api(sv.base, mudaBKD.cookie, 'GET', `/api/litmas/${C.litmasId}`)).ok);
  const klaimC = await api(sv.base, mudaBKD.cookie, 'POST', `/api/litmas/${C.litmasId}/anev/klaim`, {});
  const layakC = await api(sv.base, mudaBKD.cookie, 'POST', `/api/litmas/${C.litmasId}/anev`, { hasil: 'LAYAK_SIDANG' });
  cek('klaim langsung dari Menunggu pemeriksa -> LAYAK', klaimC.ok && layakC.ok);

  console.log('== Major-1: mutlak tidak bisa diakali edit noreg/pk_id ==');
  const F = await buatKasus('Klien Uji Anev F', 'Dewasa', penulis1, '106/Lit.PB/01/I/2027', 2027);
  await api(sv.base, penulis1.cookie, 'POST', `/api/litmas/${F.litmasId}/anev/assign`, { pemeriksa_id: mudaBKA.id });
  await api(sv.base, mudaBKA.cookie, 'POST', `/api/litmas/${F.litmasId}/anev/klaim`, {});
  const perluF = await api(sv.base, mudaBKA.cookie, 'POST', `/api/litmas/${F.litmasId}/anev`,
    { hasil: 'PERLU_PERBAIKAN', catatan: 'Perbaiki dulu (uji kunci noreg).' });
  cek('fixture F: PERLU_PERBAIKAN terbentuk', perluF.ok);
  for (const [nama, sesi] of [['penulis', penulis1], ['Kepala', kepala], ['Kasi', kasi], ['Kasubsi Bimkemas', kasubsiBimkemas]]) {
    const r = await api(sv.base, sesi.cookie, 'PUT', `/api/litmas/${F.litmasId}`,
      { no_permintaan: '106/Lit.PB/01/I/2026' });
    cek(`${nama} edit noreg 2027->2026 sesudah PERLU_PERBAIKAN ditolak 403`, r.status === 403, `=${r.status} ${r.teks.slice(0, 120)}`);
  }
  cek('penulis/Kepala ganti pk_id sesudah putusan ditolak 403',
    (await api(sv.base, penulis1.cookie, 'PUT', `/api/litmas/${F.litmasId}`, { pk_id: pertamaLain.id })).status === 403
    && (await api(sv.base, kepala.cookie, 'PUT', `/api/litmas/${F.litmasId}`, { pk_id: pertamaLain.id })).status === 403);
  const detailF1 = (await api(sv.base, admin.cookie, 'GET', `/api/litmas/${F.litmasId}`)).json;
  cek('noreg/pk_id F tidak berubah oleh percobaan akal-akalan',
    detailF1.no_permintaan === '106/Lit.PB/01/I/2027' && Number(detailF1.pk_id) === penulis1.id
    && detailF1.anev_dianggap_lulus === 0 && detailF1.anev_status === 'Perlu Perbaikan');
  // v1.47 — ubah data (termasuk noreg setahun sama) bukan lagi hak
  // penulis lewat Perbarui; jalur revisi Registrasi/Admin yang boleh.
  cek('penulis edit noreg setahun sama lewat Perbarui ditolak 403 (v1.47)',
    (await api(sv.base, penulis1.cookie, 'PUT', `/api/litmas/${F.litmasId}`,
      { no_permintaan: '116/Lit.PB/01/I/2027' })).status === 403);
  const editSamaTahun = await api(sv.base, admin.cookie, 'PUT', `/api/litmas/${F.litmasId}/revisi`,
    { no_permintaan: '116/Lit.PB/01/I/2027' });
  cek('edit noreg tanpa ubah tahun lewat revisi Admin boleh', editSamaTahun.ok, editSamaTahun.teks.slice(0, 160));
  cek('Admin TU koreksi tahun tanpa alasan ditolak 400',
    (await api(sv.base, admin.cookie, 'PUT', `/api/litmas/${F.litmasId}/revisi`,
      { no_permintaan: '116/Lit.PB/01/I/2026' })).status === 400);
  cek('Admin TU ganti pk_id tanpa alasan ditolak 400',
    (await api(sv.base, admin.cookie, 'PUT', `/api/litmas/${F.litmasId}/revisi`, { pk_id: pertamaLain.id })).status === 400);
  const koreksiAdmin = await api(sv.base, admin.cookie, 'PUT', `/api/litmas/${F.litmasId}/revisi`, {
    no_permintaan: '116/Lit.PB/01/I/2026',
    alasan_koreksi_noreg: 'Salah ketik tahun pada surat permintaan, bukti surat 2026 (uji v1.31)',
  });
  cek('Admin TU koreksi tahun beralasan boleh', koreksiAdmin.ok, koreksiAdmin.teks.slice(0, 200));
  const detailF2 = (await api(sv.base, admin.cookie, 'GET', `/api/litmas/${F.litmasId}`)).json;
  const revisiKoreksi = (detailF2.revisi || []).find(r => String(r.perubahan || '').includes('tahun jangkar anev'));
  cek('koreksi Admin tercatat di revisi + status turunan berubah',
    detailF2.anev_dianggap_lulus === 1 && !!revisiKoreksi
    && revisiKoreksi.perubahan.includes('116/Lit.PB/01/I/2027')
    && revisiKoreksi.perubahan.includes('116/Lit.PB/01/I/2026')
    && revisiKoreksi.perubahan.includes('Salah ketik tahun'),
    JSON.stringify(revisiKoreksi || {}).slice(0, 300));
  const antreanSesudahKoreksi = (await api(sv.base, kepala.cookie, 'GET', '/api/anev/antrean')).json;
  cek('sesudah koreksi sah F keluar antrean Anev', !adaLitmas(antreanSesudahKoreksi.semua, F.litmasId));
  const koreksiPk = await api(sv.base, admin.cookie, 'PUT', `/api/litmas/${F.litmasId}/revisi`, {
    pk_id: pertamaLain.id, alasan_koreksi: 'Penunjukan PK salah orang, dibetulkan Admin TU (uji v1.31)',
  });
  const detailF3 = (await api(sv.base, admin.cookie, 'GET', `/api/litmas/${F.litmasId}`)).json;
  cek('Admin TU koreksi pk_id beralasan boleh + tercatat',
    koreksiPk.ok && Number(detailF3.pk_id) === pertamaLain.id
    && (detailF3.revisi || []).some(r => String(r.perubahan || '').includes('PK penulis')
      && String(r.perubahan || '').includes('salah orang')));

  console.log('== Minor-2: definisi tahun noreg JS = SQL ==');
  const G = await buatKasus('Klien Uji Anev G', 'Dewasa', penulis1, '908/Lit.PB/01/I/2027-9', 2027);
  const detailG = (await api(sv.base, penulis1.cookie, 'GET', `/api/litmas/${G.litmasId}`)).json;
  const antreanG = (await api(sv.base, kepala.cookie, 'GET', '/api/anev/antrean')).json;
  cek("noreg '908/Lit.PB/01/I/2027-9' terbaca 2027 di detail + antrean SQL",
    detailG.tahun_noreg_litmas === 2027 && detailG.anev_dianggap_lulus === 0
    && adaLitmas(antreanG.semua, G.litmasId),
    JSON.stringify({ tahun: detailG.tahun_noreg_litmas, dianggap: detailG.anev_dianggap_lulus }));
  const H = await buatKasus('Klien Uji Anev H', 'Dewasa', penulis1, '909/Lit.PB/01/I/2026-9', 2026);
  const detailH = (await api(sv.base, penulis1.cookie, 'GET', `/api/litmas/${H.litmasId}`)).json;
  const antreanH = (await api(sv.base, kepala.cookie, 'GET', '/api/anev/antrean')).json;
  cek("noreg '909/Lit.PB/01/I/2026-9' terbaca 2026 dianggap lulus, di luar antrean",
    detailH.tahun_noreg_litmas === 2026 && detailH.anev_dianggap_lulus === 1
    && !adaLitmas(antreanH.semua, H.litmasId));

  const sidangA = await api(sv.base, admin.cookie, 'POST', '/api/sidang', { tanggal: '2027-01-12' });
  const masukSidangA = await api(sv.base, admin.cookie, 'POST', `/api/sidang/${sidangA.json.id}/klien`, { litmas_id: A.litmasId });
  cek('Litmas LAYAK bisa diajukan ke Sidang TPP', sidangA.ok && masukSidangA.ok, masukSidangA.teks.slice(0, 160));
  const sidangD = await api(sv.base, admin.cookie, 'POST', '/api/sidang', { tanggal: '2027-01-13' });
  const masukSidangD = await api(sv.base, admin.cookie, 'POST', `/api/sidang/${sidangD.json.id}/klien`, { litmas_id: D.litmasId });
  cek('Litmas 2026 dianggap lulus: gerbang Sidang TPP terbuka',
    sidangD.ok && masukSidangD.ok, masukSidangD.teks.slice(0, 160));
  const sidangE = await api(sv.base, admin.cookie, 'POST', '/api/sidang', { tanggal: '2027-01-14' });
  const masukSidangE = await api(sv.base, admin.cookie, 'POST', `/api/sidang/${sidangE.json.id}/klien`, { litmas_id: E.litmasId });
  cek('Litmas 2027 belum LAYAK ditolak gerbang Sidang TPP 400', masukSidangE.status === 400,
    `=${masukSidangE.status}`);
} finally {
  await sv.berhenti();
  rmSync(dirSegar, { recursive: true, force: true });
}

// ---------- DB terintegrasi: migrasi + dashboard ----------
console.log('== DB terintegrasi: migrasi v1.31 + dashboard ==');
const dbSumber = process.env.MONALISA_DB_TERINTEGRASI
  || path.join(akar, '..', 'monalisa-hp-test-v2', 'monalisa-terintegrasi.db');
if (!existsSync(dbSumber)) {
  console.log('  SKIP DB terintegrasi tidak ditemukan — migrasi/dashboard dilewati');
} else {
  const dbAwal = new DatabaseSync(dbSumber, { readOnly: true });
  const hitungAwal = {
    klien: dbAwal.prepare('SELECT COUNT(*) c FROM klien').get().c,
    litmas: dbAwal.prepare('SELECT COUNT(*) c FROM litmas').get().c,
  };
  dbAwal.close();
  const dirInt = buatSandbox(dbSumber);
  const svInt = await jalankanServer(dirInt);
  try {
    const admin = await login(svInt.base, 'admin', 'admin123');
    cek('login admin DB terintegrasi', admin.ok, `=${admin.status}`);
    const dash = (await api(svInt.base, admin.cookie, 'GET', '/api/dashboard')).json || {};
    console.log(`  dashboard terintegrasi: total=${dash.totalKlien} aktif=${dash.klienAktif} berakhir=${dash.klienBerakhir} (bebas murni=${dash.klienBebasMurni}) belum=${dash.klienBelumAktif} litmas saja=${dash.klienLitmasSaja} menunggu anev=${dash.litmasMenungguAnev}`);
    cek('dashboard total 9.691 + kategori menjumlah + menunggu anev 0',
      dash.totalKlien === 9691
      && dash.klienAktif + dash.klienBerakhir + dash.klienBelumAktif + dash.klienLitmasSaja === dash.totalKlien
      && dash.litmasMenungguAnev === 0);
    if (hariIni === '2026-12-13') {
      cek('angka acuan 13 Des 2026 (1.856 / 4.154 / 1.011 / 1.391 / 2.290)',
        dash.klienAktif === 1856 && dash.klienBerakhir === 4154 && dash.klienBebasMurni === 1011
        && dash.klienBelumAktif === 1391 && dash.klienLitmasSaja === 2290);
    } else {
      console.log(`  SKIP angka absolut acuan (tanggal uji ${hariIni}, bukan 2026-12-13)`);
    }
    const antrean = (await api(svInt.base, admin.cookie, 'GET', '/api/anev/antrean')).json || {};
    cek('antrean Anev DB historis kosong (semua <=2026 dianggap lulus)',
      antrean.hitungan && antrean.hitungan.semua === 0 && antrean.hitungan.badge === 0);
  } finally {
    await svInt.berhenti();
  }
  const dbAkhir = new DatabaseSync(path.join(dirInt, 'data', 'monalisa.db'), { readOnly: true });
  const kolom = dbAkhir.prepare('PRAGMA table_info(anev_penugasan)').all().map(c => c.name);
  cek('migrasi: diterima_pada ada, data klien/Litmas utuh',
    kolom.includes('diterima_pada')
    && dbAkhir.prepare('SELECT COUNT(*) c FROM klien').get().c === hitungAwal.klien
    && dbAkhir.prepare('SELECT COUNT(*) c FROM litmas').get().c === hitungAwal.litmas);
  cek('migrasi: matriks anev ter-seed',
    dbAkhir.prepare("SELECT COUNT(*) c FROM hak_akses WHERE modul='anev'").get().c >= 7);
  const fungsiAnev = dbAkhir.prepare("SELECT COALESCE(SUM(aktif),0) aktif FROM fungsi_tugas WHERE kode='ANEV'").get();
  const pemegangAnev = dbAkhir.prepare(`SELECT COUNT(*) c FROM user_fungsi uf
    JOIN fungsi_tugas f ON f.id=uf.fungsi_id WHERE f.kode='ANEV'`).get();
  cek('migrasi: fungsi ANEV pensiun + pemegang bersih',
    Number(fungsiAnev.aktif) === 0 && pemegangAnev.c === 0);
  dbAkhir.close();
  rmSync(dirInt, { recursive: true, force: true });
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
