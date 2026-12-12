// Uji v1.33 — Laporan & Statistik khusus PK (caseload saja) + grafik
// batang stacked Aktif vs Berakhir per Kecamatan & per Program.
// Jalankan dari root salinan uji:  node tools/test-v133.mjs
// Server uji jalan di sandbox sementara dengan salinan DB terintegrasi
// (../monalisa-hp-test-v2/monalisa-terintegrasi.db) — DB utama tidak
// disentuh. Di salinan sandbox saja: sandi akun PK contoh direset ke
// sandi uji dan 3 kelompok layanan uji ditanam untuk membuktikan
// scoping kelompokJumlah. Keluar 0 bila semua cek lulus, 1 bila gagal.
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
const css = readFileSync('public/style.css', 'utf8');

console.log('== Sintaks ==');
cek('node --check server.js', nodeCheck('server.js'));
cek('node --check public/app.js', nodeCheck('public/app.js'));

// ---------- Statis: gerbang server ----------
console.log('== Statis: gerbang API v1.33 ==');
cek('helper tolakPKLaporan ada + pesan ramah',
  srv.includes('function tolakPKLaporan') && srv.includes('khusus pejabat, Registrasi, dan Admin TU'));
for (const ep of ["app.get('/api/dasar-hukum'", "app.get('/api/buku-register'", "app.get('/api/buku-register/penutupan'"]) {
  const i = srv.indexOf(ep);
  cek(`${ep} menolak PK (403)`, i >= 0 && srv.slice(i, i + 220).includes('tolakPKLaporan(req, res)'));
}
cek('POST penutupan tetap Kepala/Admin + gerbang PK eksplisit (MINOR-4)',
  srv.includes("app.post('/api/buku-register/penutupan', requireAuth, requireMatrix('laporan', 'buat', 'KEPALA', 'ADMIN_TU')")
  && srv.slice(srv.indexOf("app.post('/api/buku-register/penutupan'")).slice(0, 320).includes('tolakPKLaporan(req, res)'));
const lapSrv = srv.slice(srv.indexOf("app.get('/api/laporan'"), srv.indexOf("app.get('/api/peta-sebaran'"));
cek('/api/laporan memakai klienScope + cakupan caseload/seksi/global',
  lapSrv.includes('klienScope(req.user)') && lapSrv.includes("'caseload'") && lapSrv.includes("'seksi'") && lapSrv.includes("'global'"));
cek('perPK/perSeksi hanya dikirim non-PK',
  lapSrv.includes('if (!isPK) { laporan.perSeksi = perSeksi; laporan.perPK = perPK16; }')
  && lapSrv.includes('const perPK = isPK ? null') && lapSrv.includes('const perSeksi = isPK ? null'));
cek('kelompokJumlah tersaring scope untuk PK/Kasi/Kasubsi, global Kepala/Admin (MINOR-3)',
  lapSrv.includes('kelompok_info_klien')
  && lapSrv.includes("['KEPALA', 'ADMIN_TU'].includes(req.user.peran)"));
cek('perKecamatan baris sintetis Tanpa kecamatan (MINOR-1)',
  lapSrv.includes("nama: 'Tanpa kecamatan'") && lapSrv.includes('id: null'));

// ---------- Statis: UI ----------
console.log('== Statis: UI v1.33 ==');
const renderLap = app.slice(app.indexOf('async function renderLaporan'), app.indexOf('async function loadLaporan'));
cek('renderLaporan: PK tidak memuat Dasar Hukum/Buku/Penutupan',
  renderLap.includes("ME.peran === 'PK'") && renderLap.includes('if (!isPK) { loadBukuRegister(); loadPenutupanRekap(); loadDasarHukum(); }')
  && renderLap.includes("isPK ? '' : `"));
cek('renderLaporan: label caseload untuk PK', renderLap.includes('Rekap caseload Anda'));
const loadLap = app.slice(app.indexOf('async function loadLaporan'), app.indexOf('/* ---------- 7. Agenda'));
cek('loadLaporan: grafik program+kecamatan stacked, bukan donut program',
  (loadLap.match(/stackedBarsHTML\(/g) || []).length >= 2 && !loadLap.includes('donutSVG'));
cek('loadLaporan: subjudul jujur (Aktif+Berakhir, di luar Belum aktif/Litmas saja)',
  loadLap.includes('panjang batang = Aktif + Berakhir, belum termasuk Belum aktif dan Layanan Litmas saja'));
cek('loadLaporan PK: tanpa kartu per PK, rekap seksi/kecamatan/PK, peringatan beban, notice Kanwil',
  loadLap.includes('${isPK ? \'\' : `<div class="card" style="margin:16px 0 0"><h3>Klien per PK</h3>')
  && loadLap.includes('Rekap per Program (caseload Anda)')
  && loadLap.includes('Aktivitas caseload Anda')
  && loadLap.includes('(!isPK && (d.perPK || []).some(p => p.beban_lebih))'));
cek('loadLaporan non-PK: rekap lengkap tetap ada',
  loadLap.includes('Rekap per Seksi') && loadLap.includes('Rekap per Kecamatan') && loadLap.includes('Rekap per PK')
  && loadLap.includes('Pelaporan bulanan ke Kanwil'));
cek('tabel rekap program/kecamatan: kolom Aktif/Berakhir/Jumlah',
  loadLap.includes('<th>Program</th><th>Aktif</th><th>Berakhir</th><th>Jumlah</th>')
  && loadLap.includes('<th>Kecamatan</th><th>Aktif</th><th>Berakhir</th><th>Jumlah</th>'));
cek('cetak mengikuti peran (PK tanpa Seksi & tabel Per Kecamatan, heading scope)',
  loadLap.includes("'Laporan Caseload PK'") && loadLap.includes("${isPK ? '' : `<tr><td>Seksi BKD / BKA</td>")
  && loadLap.includes("${isPK ? '' : `<h3>Per Kecamatan</h3>"));
cek('kop cetak generik Balai Pemasyarakatan tanpa hardcode kota (MINOR-2)',
  loadLap.includes('Balai Pemasyarakatan</p><h2>') && !loadLap.includes('Jakarta Barat'));
cek('MAJOR-1: label program tabel Rekap per Program ter-escape (PK + non-PK + cetak)',
  !loadLap.includes('${programLabel(p.program)}')
  && (loadLap.match(/esc\(programLabel\(p\.program\)\)/g) || []).length >= 3);
cek('CSS batang stacked emas/navy + responsif',
  css.includes('.bar-seg-aktif') && css.includes('.bar-seg-berakhir') && css.includes('.bar-row-stack'));

// ---------- Unit: stackedBarsHTML (DOM ringan) ----------
console.log('== Unit: stackedBarsHTML ==');
const escSrc = app.match(/const esc = .*;/)[0];
const helperSrc = app.slice(app.indexOf('function stackedBarsHTML'), app.indexOf('/* ---------- Auth ----------'));
const stackedBarsHTML = new Function(`${escSrc}\n${helperSrc}\nreturn stackedBarsHTML;`)();
const htmlStack = stackedBarsHTML([
  { label: 'PB', aktif: 30, berakhir: 10 },
  { label: 'CB', aktif: 5, berakhir: 5 },
  { label: 'Kosong', aktif: 0, berakhir: 0 },
]);
cek('legenda Aktif emas + Berakhir navy dengan total',
  htmlStack.includes('background:#C9A227') && htmlStack.includes('background:#0B1F3A')
  && htmlStack.includes('Aktif<b>35</b>') && htmlStack.includes('Berakhir<b>15</b>'));
cek('lebar segmen relatif total batang terbesar (30/40=75%, 10/40=25%)',
  htmlStack.includes('bar-seg-aktif" style="width:75%"') && htmlStack.includes('bar-seg-berakhir" style="width:25%"'));
cek('label nilai total + rincian per batang',
  htmlStack.includes('<b>40</b>') && htmlStack.includes('30 aktif • 10 berakhir')
  && htmlStack.includes('aria-label="PB: 30 aktif, 10 berakhir"'));
cek('batang kosong tidak NaN', !htmlStack.includes('NaN') && htmlStack.includes('<b>0</b>'));

// MAJOR-1 — probe XSS: jalankan ekspresi .map baris tabel Rekap per
// Program persis dari app.js (kedua tabel) dengan label bermuatan HTML.
console.log('== Unit: probe XSS label program (MAJOR-1) ==');
const payloadXss = '<img src=x onerror=alert(1)>';
const progLabelSrc = app.match(/const PROGRAM_LABEL = .*;/)[0] + '\n' + app.match(/const programLabel = .*;/)[0];
const mapBaris = [...loadLap.matchAll(/\(d\.perProgram \|\| \[\]\)\.map\(p => `<tr><td>.*?<\/tr>`\)\.join\(''\)/g)].map(m => m[0]);
cek('tiga template baris per Program ditemukan (PK + non-PK + cetak)', mapBaris.length === 3, `=${mapBaris.length}`);
for (const [i, expr] of mapBaris.entries()) {
  const render = new Function('d', `${escSrc}\n${progLabelSrc}\nreturn ${expr};`);
  const html = render({ perProgram: [{ program: payloadXss, aktif: 1, berakhir: 2, jumlah: 3 }] });
  cek(`tabel ${['PK', 'non-PK', 'cetak'][i]}: payload ter-escape, tidak ada <img mentah`,
    html.includes('&lt;img src=x onerror=alert(1)&gt;') && !html.includes('<img'), html);
}
const htmlStackXss = stackedBarsHTML([{ label: payloadXss, aktif: 1, berakhir: 1 }]);
cek('grafik stacked: label payload ter-escape', !htmlStackXss.includes('<img') && htmlStackXss.includes('&lt;img'));

// ---------- Sandbox DB terintegrasi ----------
const dbSumber = path.join(akar, '..', 'monalisa-hp-test-v2', 'monalisa-terintegrasi.db');
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v133-'));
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
let portBerikut = 32133 + Math.floor(Math.random() * 400);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v133', NODE_ENV: 'test' };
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
  const r = await fetch(base + '/api/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const cookie = (r.headers.get('set-cookie') || '').split(';')[0];
  return { ok: r.ok, status: r.status, cookie, body: await r.json().catch(() => ({})) };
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
const jumlah = (rows, f) => (rows || []).reduce((a, r) => a + (f(r) || 0), 0);

if (!existsSync(dbSumber)) {
  console.log('  SKIP DB terintegrasi tidak ditemukan — uji sandbox dilewati');
} else {
  const sandbox = buatSandbox();
  try {
    // Tanam data uji HANYA di salinan sandbox.
    const { DatabaseSync } = require('node:sqlite');
    const bcrypt = require('bcryptjs');
    const db = new DatabaseSync(path.join(sandbox, 'data', 'monalisa.db'));
    const ahmad = db.prepare("SELECT id, username FROM users WHERE nama LIKE '%Ahmad Saipulloh%' AND peran='PK' AND aktif=1").get();
    cek('akun PK contoh ditemukan di DB', !!ahmad);
    const caseloadDb = db.prepare("SELECT COUNT(*) c FROM klien WHERE CAST(pk_id AS TEXT) IN (?, ?||'.0')")
      .get(String(ahmad.id), String(ahmad.id)).c;
    const klienCaseload = db.prepare("SELECT id FROM klien WHERE CAST(pk_id AS TEXT) IN (?, ?||'.0') AND kategori='Dewasa' LIMIT 1")
      .get(String(ahmad.id), String(ahmad.id));
    // Kelompok B terkait klien Anak: di luar seksi BKD Kasubsi Registrasi uji.
    const klienLuar = db.prepare("SELECT id FROM klien WHERE kategori='Anak' AND (pk_id IS NULL OR CAST(pk_id AS TEXT) NOT IN (?, ?||'.0')) LIMIT 1")
      .get(String(ahmad.id), String(ahmad.id));
    const tanpaKecAhmad = db.prepare("SELECT COUNT(*) c FROM klien WHERE CAST(pk_id AS TEXT) IN (?, ?||'.0') AND kecamatan_id IS NULL")
      .get(String(ahmad.id), String(ahmad.id)).c;
    const tanpaKecGlobal = db.prepare('SELECT COUNT(*) c FROM klien WHERE kecamatan_id IS NULL').get().c;
    const kelompokAwal = db.prepare('SELECT COUNT(*) c FROM kelompok_layanan').get().c;
    db.prepare('UPDATE users SET password_hash=?, must_change_password=0 WHERE id=?')
      .run(bcrypt.hashSync('uji-v133-sandi', 10), ahmad.id);
    const insKel = db.prepare("INSERT INTO kelompok_layanan (tingkat, nama) VALUES ('WILAYAH', ?)");
    const kelA = insKel.run('Kelompok Uji Caseload').lastInsertRowid;
    const kelB = insKel.run('Kelompok Uji Luar Caseload').lastInsertRowid;
    insKel.run('Kelompok Uji Tanpa Klien');
    const insInfo = db.prepare("INSERT INTO kelompok_info_klien (kelompok_id, klien_id, tingkat_info) VALUES (?, ?, 'KELURAHAN')");
    insInfo.run(kelA, klienCaseload.id);
    insInfo.run(kelB, klienLuar.id);
    // MAJOR-1: label program bermuatan HTML pada klien caseload (sandbox saja).
    db.prepare('UPDATE klien SET jenis_program=? WHERE id=?').run(payloadXss, klienCaseload.id);
    db.close();
    console.log(`  caseload PK contoh di DB: ${caseloadDb}; kelompok awal: ${kelompokAwal} (+3 uji)`);

    const sv = await jalankanServer(sandbox);
    try {
      const admin = await login(sv.base, 'admin', 'admin123');
      const kepala = await login(sv.base, 'kepala', 'kepala123');
      const kasubsi = await login(sv.base, 'kasubsi_reg', 'reg123');
      const pk = await login(sv.base, ahmad.username, 'uji-v133-sandi');
      cek('login Admin/Kepala/Kasubsi Registrasi/PK contoh', admin.ok && kepala.ok && kasubsi.ok && pk.ok,
        `admin=${admin.status} kepala=${kepala.status} kasubsi=${kasubsi.status} pk=${pk.status}`);

      // --- Laporan PK: caseload saja ---
      console.log('== Laporan PK (caseload) ==');
      const lapPk = await api(sv.base, pk.cookie, 'GET', '/api/laporan');
      const dPk = lapPk.json || {};
      console.log(`  PK: total=${dPk.totalKlien} aktif=${dPk.klienAktif} berakhir=${dPk.klienBerakhir} (bebas murni=${dPk.klienBebasMurni}) belum=${dPk.klienBelumAktif} litmas saja=${dPk.klienLitmasSaja} kelompok=${dPk.kelompokJumlah}`);
      cek('GET /api/laporan PK 200 + cakupan caseload', lapPk.ok && dPk.cakupan === 'caseload');
      cek('total PK = caseload DB (229)', dPk.totalKlien === caseloadDb && caseloadDb === 229,
        `=${dPk.totalKlien} vs DB ${caseloadDb}`);
      cek('kategori PK menjumlah total caseload',
        dPk.klienAktif + dPk.klienBerakhir + dPk.klienBelumAktif + dPk.klienLitmasSaja === dPk.totalKlien);
      cek('respons PK tanpa field perPK/perSeksi',
        !('perPK' in dPk) && !('perSeksi' in dPk) && !lapPk.teks.includes('"perPK"') && !lapPk.teks.includes('"perSeksi"'));
      cek('kelompokJumlah PK hanya kelompok caseload (=1 dari 3 uji)',
        dPk.kelompokJumlah === 1, `=${dPk.kelompokJumlah}`);
      cek('perProgram PK: jumlah=caseload, aktif/berakhir cocok kategori',
        jumlah(dPk.perProgram, p => p.jumlah) === dPk.totalKlien
        && jumlah(dPk.perProgram, p => p.aktif) === dPk.klienAktif
        && jumlah(dPk.perProgram, p => p.berakhir) === dPk.klienBerakhir
        && jumlah(dPk.perProgram, p => p.belum_aktif) === dPk.klienBelumAktif
        && jumlah(dPk.perProgram, p => p.litmas_saja) === dPk.klienLitmasSaja);
      cek('perKecamatan PK rekonsiliasi penuh ke caseload (MINOR-1)',
        (dPk.perKecamatan || []).every(k => k.berakhir === (k.pembimbingan_berakhir || 0) + (k.bebas_murni || 0)
          && k.aktif + k.berakhir + k.belum_aktif + k.litmas_saja === k.jumlah)
        && jumlah(dPk.perKecamatan, k => k.jumlah) === dPk.totalKlien
        && jumlah(dPk.perKecamatan, k => k.aktif) === dPk.klienAktif
        && jumlah(dPk.perKecamatan, k => k.berakhir) === dPk.klienBerakhir);
      const tanpaKecPk = (dPk.perKecamatan || []).find(k => k.nama === 'Tanpa kecamatan');
      cek('baris Tanpa kecamatan PK terakhir, id null, jumlah = caseload tanpa kecamatan DB',
        !!tanpaKecPk && tanpaKecPk.id === null && tanpaKecPk.jumlah === tanpaKecAhmad
        && dPk.perKecamatan[dPk.perKecamatan.length - 1] === tanpaKecPk,
        JSON.stringify(tanpaKecPk) + ' vs DB ' + tanpaKecAhmad);
      cek('payload XSS label program sampai di perProgram PK (data mentah JSON, UI yang meng-escape)',
        (dPk.perProgram || []).some(p => p.program === payloadXss));
      cek('grafik stacked PK: total batang program = aktif+berakhir caseload',
        jumlah(dPk.perProgram, p => p.aktif + p.berakhir) === dPk.klienAktif + dPk.klienBerakhir);

      // --- Gerbang 403 PK vs 200 non-PK ---
      console.log('== Gerbang Buku Register/Penutupan/Dasar Hukum ==');
      for (const url of ['/api/buku-register?limit=1', '/api/buku-register/penutupan', '/api/dasar-hukum']) {
        const rPk = await api(sv.base, pk.cookie, 'GET', url);
        cek(`PK GET ${url} -> 403`, rPk.status === 403 && !!(rPk.json && rPk.json.error), `=${rPk.status}`);
        const rAdmin = await api(sv.base, admin.cookie, 'GET', url);
        const rKepala = await api(sv.base, kepala.cookie, 'GET', url);
        const rKasubsi = await api(sv.base, kasubsi.cookie, 'GET', url);
        cek(`Admin/Kepala/Kasubsi Registrasi GET ${url} -> 200`,
          rAdmin.status === 200 && rKepala.status === 200 && rKasubsi.status === 200,
          `admin=${rAdmin.status} kepala=${rKepala.status} kasubsi=${rKasubsi.status}`);
      }

      const postPk = await api(sv.base, pk.cookie, 'POST', '/api/buku-register/penutupan', { tahun: 2099, tanggal_tutup: '2099-12-31' });
      cek('PK POST /api/buku-register/penutupan -> 403 (MINOR-4)', postPk.status === 403, `=${postPk.status}`);

      // --- Laporan Admin global + Kasubsi seksi ---
      console.log('== Laporan Admin (global) & Kasubsi (seksi) ==');
      const lapAdmin = await api(sv.base, admin.cookie, 'GET', '/api/laporan');
      const dA = lapAdmin.json || {};
      console.log(`  Admin: total=${dA.totalKlien} aktif=${dA.klienAktif} berakhir=${dA.klienBerakhir} (bebas murni=${dA.klienBebasMurni}) belum=${dA.klienBelumAktif} litmas saja=${dA.klienLitmasSaja} kelompok=${dA.kelompokJumlah}`);
      cek('Admin cakupan global + perPK/perSeksi lengkap',
        dA.cakupan === 'global' && Array.isArray(dA.perPK) && dA.perPK.length > 0
        && dA.perSeksi && typeof dA.perSeksi.BKD === 'number' && typeof dA.perSeksi.BKA === 'number');
      cek('kategori Admin menjumlah total',
        dA.klienAktif + dA.klienBerakhir + dA.klienBelumAktif + dA.klienLitmasSaja === dA.totalKlien);
      cek('perProgram Admin: jumlah/aktif/berakhir cocok kategori global',
        jumlah(dA.perProgram, p => p.jumlah) === dA.totalKlien
        && jumlah(dA.perProgram, p => p.aktif) === dA.klienAktif
        && jumlah(dA.perProgram, p => p.berakhir) === dA.klienBerakhir);
      cek('perKecamatan Admin rekonsiliasi penuh ke total global (MINOR-1)',
        (dA.perKecamatan || []).every(k => k.aktif + k.berakhir + k.belum_aktif + k.litmas_saja === k.jumlah)
        && jumlah(dA.perKecamatan, k => k.jumlah) === dA.totalKlien
        && jumlah(dA.perKecamatan, k => k.aktif) === dA.klienAktif
        && jumlah(dA.perKecamatan, k => k.berakhir) === dA.klienBerakhir);
      const tanpaKecAdmin = (dA.perKecamatan || []).find(k => k.nama === 'Tanpa kecamatan');
      cek('baris Tanpa kecamatan Admin = global tanpa kecamatan DB (2.205)',
        !!tanpaKecAdmin && tanpaKecAdmin.jumlah === tanpaKecGlobal && tanpaKecGlobal === 2205,
        JSON.stringify(tanpaKecAdmin) + ' vs DB ' + tanpaKecGlobal);
      cek('payload XSS label program sampai di perProgram Admin',
        (dA.perProgram || []).some(p => p.program === payloadXss));
      cek('kelompokJumlah Admin = hitungan lama (awal+3 uji)',
        dA.kelompokJumlah === kelompokAwal + 3, `=${dA.kelompokJumlah} vs ${kelompokAwal + 3}`);
      const lapKasubsi = await api(sv.base, kasubsi.cookie, 'GET', '/api/laporan');
      const dK = lapKasubsi.json || {};
      cek('Kasubsi cakupan seksi + rekap lengkap, total <= global',
        dK.cakupan === 'seksi' && Array.isArray(dK.perPK) && !!dK.perSeksi && dK.totalKlien <= dA.totalKlien,
        `cakupan=${dK.cakupan} total=${dK.totalKlien}`);
      cek('kelompokJumlah Kasubsi (BKD) hanya kelompok seksi Dewasa, bukan Anak/global (MINOR-3)',
        dK.kelompokJumlah === 1, `=${dK.kelompokJumlah} (Admin global=${dA.kelompokJumlah})`);
      cek('perKecamatan Kasubsi rekonsiliasi ke total seksi',
        jumlah(dK.perKecamatan, k => k.jumlah) === dK.totalKlien
        && jumlah(dK.perKecamatan, k => k.aktif) === dK.klienAktif);

      // --- Dashboard angka acuan tidak berubah ---
      console.log('== Dashboard acuan ==');
      const dash = await api(sv.base, admin.cookie, 'GET', '/api/dashboard');
      const dd = dash.json || {};
      console.log(`  dashboard: total=${dd.totalKlien} aktif=${dd.klienAktif} berakhir=${dd.klienBerakhir} (bebas murni=${dd.klienBebasMurni}) belum=${dd.klienBelumAktif} litmas saja=${dd.klienLitmasSaja}`);
      cek('dashboard kategori menjumlah total + sama dengan laporan Admin',
        dd.klienAktif + dd.klienBerakhir + dd.klienBelumAktif + dd.klienLitmasSaja === dd.totalKlien
        && dd.totalKlien === dA.totalKlien && dd.klienAktif === dA.klienAktif && dd.klienBerakhir === dA.klienBerakhir);
      const hariIni = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
      if (hariIni === '2026-12-12') {
        cek('angka acuan 12 Des 2026 (9.691 / 2.057 / 3.952 / 1.010 / 1.392 / 2.290)',
          dd.totalKlien === 9691 && dd.klienAktif === 2057 && dd.klienBerakhir === 3952
          && dd.klienBebasMurni === 1010 && dd.klienBelumAktif === 1392 && dd.klienLitmasSaja === 2290,
          JSON.stringify({ total: dd.totalKlien, aktif: dd.klienAktif, berakhir: dd.klienBerakhir, bebas: dd.klienBebasMurni, belum: dd.klienBelumAktif, litmasSaja: dd.klienLitmasSaja }));
      } else {
        console.log(`  SKIP angka absolut acuan (tanggal uji ${hariIni}, bukan 2026-12-12) — penjumlahan kategori dikunci`);
      }
    } finally {
      await sv.berhenti();
    }
  } finally {
    rmSync(sandbox, { recursive: true, force: true });
  }
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
