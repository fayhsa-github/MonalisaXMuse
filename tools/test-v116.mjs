// Uji v1.16 — deadline Litmas memperhitungkan libur nasional + cuti
// bersama SKB 2026–2027 (keputusan Fayhsa 12 Des 2026: cuti bersama =
// hari non-kerja). Jalankan dari root salinan uji:
//   node tools/test-v116.mjs
// Server uji memakai sandbox sementara (DB segar + salinan DB
// terintegrasi); DB utama tidak disentuh. Keluar 0 bila semua lulus.
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, rmSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const dayjs = require('dayjs');
const akar = process.cwd();
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${info}`); }
}
function nodeCheck(p) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); return true; }
  catch { return false; }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));

// ---------- Tabel SKB ----------
console.log('== Tabel SKB 2026–2027 ==');
const dataLibur = JSON.parse(readFileSync('hari-libur-skb-2026-2027.json', 'utf8'));
const daftarLibur = ['2026', '2027'].flatMap(t => dataLibur[t].map(x => x.tanggal)).sort();
cek('51 tanggal (2026: 25, 2027: 26)',
  daftarLibur.length === 51 && dataLibur['2026'].length === 25 && dataLibur['2027'].length === 26,
  `${daftarLibur.length}/${dataLibur['2026'].length}/${dataLibur['2027'].length}`);
cek('tidak ada tanggal ganda', new Set(daftarLibur).size === daftarLibur.length);
cek('cuti bersama Natal + libur Natal + Tahun Baru ada di tabel',
  ['2026-12-24', '2026-12-25', '2027-01-01'].every(t => daftarLibur.includes(t)));
cek('rangkaian Idul Fitri 2027 ada di tabel',
  ['2027-03-09', '2027-03-10', '2027-03-11', '2027-03-12', '2027-03-15']
    .every(t => daftarLibur.includes(t)));

// ---------- Ekstrak fungsi server + cermin browser ----------
console.log('== Fungsi server dan cermin browser ==');
cek('node --check server.js', nodeCheck('server.js'));
cek('node --check public/app.js', nodeCheck('public/app.js'));
const srv = readFileSync('server.js', 'utf8');
const app = readFileSync('public/app.js', 'utf8');
const index = readFileSync('public/index.html', 'utf8');
cek('server membaca satu JSON SKB + menyajikan daftar yang sama',
  srv.includes("hari-libur-skb-2026-2027.json") && srv.includes("app.get('/hari-libur-skb.js'"));
cek('browser memuat daftar libur sebelum app.js',
  index.indexOf('src="hari-libur-skb.js"') >= 0
  && index.indexOf('src="hari-libur-skb.js"') < index.indexOf('src="app.js"'));
cek('teks terlihat tidak lagi menyebut libur belum dihitung',
  !app.includes('libur nasional belum dihitung'));
cek('sapu deadline memakai sisaHariKerja yang sama',
  srv.includes('const sisa = sisaHariKerja(litmas.deadline, hariIni);'));

const potongServer = srv.slice(
  srv.indexOf('function tambahHariKerja(tglISO, n)'),
  srv.indexOf('const TAHAP_SET ='));
const konteksServer = {
  dayjs,
  HARI_LIBUR_SKB_SET: new Set(daftarLibur),
  adalahHariKerja: (d) => d.day() !== 0 && d.day() !== 6 && !new Set(daftarLibur).has(d.format('YYYY-MM-DD')),
  hariIniLocal: () => '2026-12-12',
};
vm.createContext(konteksServer);
vm.runInContext(potongServer, konteksServer);
const tambahServer = konteksServer.tambahHariKerja;
const sisaServer = konteksServer.sisaHariKerja;

const potongBrowser = app.slice(
  app.indexOf('const HARI_LIBUR_SKB_SET'),
  app.indexOf('function jenisLitmasByKode'));
function buatBrowser(pakaiDayjs) {
  const konteks = { window: { HARI_LIBUR_SKB: daftarLibur, dayjs: pakaiDayjs ? dayjs : undefined } };
  vm.createContext(konteks);
  vm.runInContext(potongBrowser, konteks);
  return konteks.tambahHariKerja;
}
const tambahBrowser = buatBrowser(true);
const tambahBrowserFallback = buatBrowser(false);

// Kasus dihitung manual dari tabel SKB (tanggal awal tidak dihitung).
const kasus = [
  // Wajib: Natal + Tahun Baru.
  ['2026-12-21', 7, '2027-01-04', 'dewasa diterima Sen 21 Des 2026'],
  ['2026-12-22', 3, '2026-12-29', 'anak diterima Sel 22 Des 2026'],
  ['2026-12-18', 7, '2026-12-31', 'dewasa diterima Jum 18 Des 2026'],
  ['2026-12-18', 3, '2026-12-23', 'anak diterima Jum 18 Des 2026 (kontrol)'],
  ['2026-12-21', 3, '2026-12-28', 'anak diterima Sen 21 Des 2026'],
  // Sekitar Tahun Baru + Isra Mikraj 5 Jan 2027.
  ['2026-12-30', 3, '2027-01-06', 'sekitar Tahun Baru'],
  ['2026-12-31', 3, '2027-01-07', 'mulai 31 Des 2026'],
  // Nyepi + Idul Fitri 2027: 8,9,10,11,12,15 Mar non-kerja.
  ['2027-03-05', 7, '2027-03-24', 'dewasa sebelum Idul Fitri 2027'],
  ['2027-03-05', 3, '2027-03-18', 'anak sebelum Idul Fitri 2027'],
  ['2027-03-08', 3, '2027-03-18', 'diterima pada hari libur Nyepi'],
  // Hari biasa tanpa libur: hasil sama seperti sebelum v1.16.
  ['2026-07-06', 7, '2026-07-15', 'dewasa hari biasa'],
  ['2026-07-06', 3, '2026-07-09', 'anak hari biasa'],
  // Di luar tabel: hanya Sabtu/Minggu.
  ['2028-01-03', 7, '2028-01-12', 'sesudah tabel (2028)'],
  ['2025-12-24', 3, '2025-12-29', 'sebelum tabel (2025)'],
  ['2026-12-24', 0, '2026-12-24', 'n=0 tidak digeser'],
];
for (const [awal, n, harap, nama] of kasus) {
  cek(`${nama}: ${awal} +${n} = ${harap}`,
    tambahServer(awal, n) === harap
    && tambahBrowser(awal, n) === harap
    && tambahBrowserFallback(awal, n) === harap,
    `server=${tambahServer(awal, n)} browser=${tambahBrowser(awal, n)} fallback=${tambahBrowserFallback(awal, n)}`);
}

// Sapuan menyeluruh: server = browser dayjs = fallback lokal.
let beda = 0, totalKasus = 0;
for (let d = dayjs('2025-12-01'); !d.isAfter(dayjs('2028-02-01')); d = d.add(1, 'day')) {
  const awal = d.format('YYYY-MM-DD');
  for (const n of [0, 1, 2, 3, 7, 14]) {
    totalKasus++;
    const s = tambahServer(awal, n);
    if (s !== tambahBrowser(awal, n) || s !== tambahBrowserFallback(awal, n)) beda++;
  }
}
cek(`server=browser=fallback (${totalKasus} kasus 2025-12-01..2028-02-01)`, beda === 0, `beda=${beda}`);

// Sisa hari kerja (dipakai badge + sapu H-3/H-1/lewat).
const kasusSisa = [
  ['2027-01-04', '2026-12-21', 7],
  ['2026-12-29', '2026-12-22', 3],
  ['2026-12-29', '2026-12-24', 2],
  ['2027-01-04', '2026-12-29', 3], // titik H-3 sapu
  ['2027-01-04', '2026-12-31', 1], // titik H-1 sapu
  ['2026-12-31', '2027-01-04', -1], // titik lewat sapu
  ['2026-12-23', '2026-12-28', -1],
  ['2026-12-29', '2026-12-29', 0],
];
for (const [deadline, dari, harap] of kasusSisa) {
  cek(`sisa ${dari} -> ${deadline} = ${harap}`, sisaServer(deadline, dari) === harap,
    `=${sisaServer(deadline, dari)}`);
}

// ---------- Sandbox server ----------
function buatSandbox(dbSumber) {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v116-'));
  cpSync(path.join(akar, 'server.js'), path.join(dir, 'server.js'));
  cpSync(path.join(akar, 'hari-libur-skb-2026-2027.json'), path.join(dir, 'hari-libur-skb-2026-2027.json'));
  cpSync(path.join(akar, 'lib'), path.join(dir, 'lib'), { recursive: true });
  cpSync(path.join(akar, 'db'), path.join(dir, 'db'), { recursive: true });
  cpSync(path.join(akar, 'public'), path.join(dir, 'public'), { recursive: true });
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  if (dbSumber) cpSync(dbSumber, path.join(dir, 'data', 'monalisa.db'));
  return dir;
}
let portBerikut = 32116 + Math.floor(Math.random() * 400);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v116', NODE_ENV: 'test' };
  delete env.FONNTE_TOKEN;
  delete env.FONNTE_MOCK_MODE;
  delete env.FONNTE_SAPU_SEKARANG;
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
    base, anak,
    async berhenti() {
      anak.kill('SIGTERM');
      const batasMati = Date.now() + 10000;
      while (anak.exitCode === null && Date.now() < batasMati) await tidur(200);
      if (anak.exitCode === null) anak.kill('SIGKILL');
    },
  };
}
async function login(base, username, password) {
  const r = await fetch(base + '/api/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  return {
    ok: r.ok, status: r.status,
    cookie: (r.headers.get('set-cookie') || '').split(';')[0],
    body: await r.json().catch(() => ({})),
  };
}
async function api(base, cookie, method, url, body) {
  const r = await fetch(base + url, {
    method,
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const teks = await r.text();
  let json = null;
  try { json = JSON.parse(teks); } catch (e) { /* bukan JSON */ }
  return { ok: r.ok, status: r.status, json, teks };
}

const sandbox = buatSandbox(null);
const sandboxIntegrasi = buatSandbox(path.join(akar, '..', 'monalisa-hp-test-v2', 'monalisa-terintegrasi.db'));
try {
  console.log('== API: deadline baru + deadline lama tidak berubah ==');
  let sv = await jalankanServer(sandbox);
  const daftarBrowser = await (await fetch(sv.base + '/hari-libur-skb.js')).text();
  const konteksDaftar = { window: {} };
  vm.createContext(konteksDaftar);
  vm.runInContext(daftarBrowser, konteksDaftar);
  cek('daftar libur yang disajikan = JSON SKB persis',
    JSON.stringify(konteksDaftar.window.HARI_LIBUR_SKB) === JSON.stringify(daftarLibur));

  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login admin sandbox', admin.ok, `=${admin.status}`);
  const dewasa = await api(sv.base, admin.cookie, 'POST', '/api/klien', {
    no_registrasi: 'REG-UJI-116-DEWASA', nama: 'Klien Uji Dewasa',
    jenis_kelamin: 'L', kategori: 'Dewasa', jenis_program: 'PB',
  });
  const anak = await api(sv.base, admin.cookie, 'POST', '/api/klien', {
    no_registrasi: 'REG-UJI-116-ANAK', nama: 'Klien Uji Anak',
    jenis_kelamin: 'L', kategori: 'Anak', jenis_program: 'DIVERSI',
  });
  cek('buat klien dewasa + anak fixture', dewasa.ok && anak.ok,
    `${JSON.stringify(dewasa.json)} ${JSON.stringify(anak.json)}`);

  const kasusApi = [
    [dewasa.json.id, 'PB', '2026-12-21', '2027-01-04'],
    [anak.json.id, 'DIVERSI', '2026-12-22', '2026-12-29'],
    [dewasa.json.id, 'PB', '2026-12-18', '2026-12-31'],
    [anak.json.id, 'DIVERSI', '2026-12-18', '2026-12-23'],
    [dewasa.json.id, 'PB', '2027-03-05', '2027-03-24'],
    [anak.json.id, 'DIVERSI', '2027-03-05', '2027-03-18'],
    [dewasa.json.id, 'PB', '2026-07-06', '2026-07-15'],
    [anak.json.id, 'DIVERSI', '2026-07-06', '2026-07-09'],
  ];
  let nomor = 1;
  for (const [klienId, jenis, diterima, harap] of kasusApi) {
    const r = await api(sv.base, admin.cookie, 'POST', '/api/litmas', {
      klien_id: klienId,
      no_permintaan: `UJI-116-${nomor++}`,
      pemohon: 'Penguji',
      jenis_litmas: jenis,
      tgl_permintaan: diterima,
      tgl_diterima: diterima,
    });
    cek(`API ${jenis} diterima ${diterima} -> ${harap}`,
      r.ok && r.json.deadline === harap, JSON.stringify(r.json));
  }

  // Deadline lama/eksplisit tidak dihitung ulang oleh start maupun
  // pembaruan yang tidak menyentuh jenis/tanggal diterima.
  const lama = await api(sv.base, admin.cookie, 'POST', '/api/litmas', {
    klien_id: dewasa.json.id,
    no_permintaan: 'UJI-116-LAMA',
    pemohon: 'Penguji',
    jenis_litmas: 'PB',
    tgl_permintaan: '2026-12-21',
    tgl_diterima: '2026-12-21',
    deadline: '2026-12-30',
    deadline_alasan: 'deadline tersimpan sebelum v1.16',
  });
  cek('deadline eksplisit lama tersimpan apa adanya',
    lama.ok && lama.json.deadline === '2026-12-30', JSON.stringify(lama.json));
  const ubahStatus = await api(sv.base, admin.cookie, 'PUT', `/api/litmas/${lama.json.id}`, {
    status: 'Diproses',
  });
  const detailSesudahUbah = await api(sv.base, admin.cookie, 'GET', `/api/litmas/${lama.json.id}`);
  cek('ubah status saja tidak menghitung ulang deadline lama',
    ubahStatus.ok && detailSesudahUbah.json.deadline === '2026-12-30',
    JSON.stringify(detailSesudahUbah.json && detailSesudahUbah.json.deadline));
  await sv.berhenti();

  sv = await jalankanServer(sandbox);
  const adminLagi = await login(sv.base, 'admin', 'admin123');
  const detailSesudahRestart = await api(sv.base, adminLagi.cookie, 'GET', `/api/litmas/${lama.json.id}`);
  cek('restart server tidak menghitung ulang deadline lama',
    adminLagi.ok && detailSesudahRestart.json.deadline === '2026-12-30',
    JSON.stringify(detailSesudahRestart.json && detailSesudahRestart.json.deadline));
  await sv.berhenti();

  console.log('== Dashboard DB terintegrasi ==');
  sv = await jalankanServer(sandboxIntegrasi);
  const adminIntegrasi = await login(sv.base, 'admin', 'admin123');
  const dash = await api(sv.base, adminIntegrasi.cookie, 'GET', '/api/dashboard');
  const d = dash.json || {};
  console.log(`  (dashboard total=${d.totalKlien} aktif=${d.klienAktif} berakhir=${d.klienBerakhir} bebas=${d.klienBebasMurni} belum=${d.klienBelumAktif} litmas_saja=${d.klienLitmasSaja})`);
  cek('dashboard terintegrasi 200 + partisi rekonsiliasi',
    dash.ok && d.klienAktif + d.klienBerakhir + d.klienBelumAktif + d.klienLitmasSaja === d.totalKlien);
  const hariIni = new Date();
  const isoHariIni = `${hariIni.getFullYear()}-${String(hariIni.getMonth() + 1).padStart(2, '0')}-${String(hariIni.getDate()).padStart(2, '0')}`;
  if (isoHariIni === '2026-12-12') {
    cek('angka acuan 12 Des 2026 tidak berubah 9691/2057/3952/1010/1392/2290',
      d.totalKlien === 9691 && d.klienAktif === 2057 && d.klienBerakhir === 3952
      && d.klienBebasMurni === 1010 && d.klienBelumAktif === 1392 && d.klienLitmasSaja === 2290,
      `${d.totalKlien}/${d.klienAktif}/${d.klienBerakhir}/${d.klienBebasMurni}/${d.klienBelumAktif}/${d.klienLitmasSaja}`);
  } else {
    console.log(`  (hari jalan ${isoHariIni} != acuan 2026-12-12; angka absolut tidak dikunci)`);
  }
  await sv.berhenti();
} finally {
  rmSync(sandbox, { recursive: true, force: true });
  rmSync(sandboxIntegrasi, { recursive: true, force: true });
}

console.log(`\nHasil v1.16: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
