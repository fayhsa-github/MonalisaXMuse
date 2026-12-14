// Uji v1.46 — Multi-Bapas: config instansi (keputusan Fayhsa 12 Des
// 2026). Tanpa config = Bapas Kelas I Jakarta Barat persis perilaku
// lama (teks/kop/footer/nomor surat/wilayah/peta); instance kedua
// "Bapas Kelas II Contoh" (config beda + database kosong segar)
// membuktikan nama/kop/wilayah/footer/nomor berganti tanpa ubah kode
// dan peta nonaktif rapi tanpa GeoJSON; dashboard DB terintegrasi
// acuan tidak berubah.
// Jalankan dari root salinan uji: node tools/test-v146.mjs
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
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
const idx = readFileSync('public/index.html', 'utf8');
const readme = readFileSync('README.md', 'utf8');
const gitignore = readFileSync('.gitignore', 'utf8');
const configInstansi = require(path.join(akar, 'lib', 'config-instansi.js'));

console.log('== Sintaks + versi + config statis ==');
cek('node --check server.js + app.js + lib/config-instansi.js',
  nodeCheck('server.js') && nodeCheck('public/app.js') && nodeCheck('lib/config-instansi.js'));
cek('APP_VERSION tepat satu definisi = v1.49 (naik dari v1.48)',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v1.49';"));
cek('.gitignore menutup config lokal, contoh boleh di repo',
  /^config-instansi\.json$/m.test(gitignore) && !/^config-instansi\.contoh\.json$/m.test(gitignore)
  && existsSync('config-instansi.contoh.json'));
const contoh = JSON.parse(readFileSync('config-instansi.contoh.json', 'utf8'));
cek('contoh config = Bapas kedua tanpa GeoJSON + seed kosong',
  contoh.nama === 'Bapas Kelas II Contoh' && contoh.kode_surat !== 'WP.10.PAS.8'
  && contoh.geojson_kecamatan === null && contoh.geojson_kelurahan === null
  && contoh.seed_contoh === false && Array.isArray(contoh.kecamatan) && contoh.kecamatan.length >= 2);
const bawaan = configInstansi.gabungConfig(null);
cek('bawaan tanpa config = Jakarta Barat persis',
  bawaan.dari_file === false && bawaan.nama === 'Bapas Kelas I Jakarta Barat'
  && bawaan.alamat === 'Jl. Palmerah Barat V No. 12' && bawaan.telepon === '021-5483734'
  && bawaan.kode_surat === 'WP.10.PAS.8'
  && configInstansi.footerTeks(bawaan) === 'MONALISA • Bapas Kelas I Jakarta Barat'
  && configInstansi.nomorSprint(bawaan) === 'WP.10.PAS.8/PK.07.01/…..'
  && bawaan.kecamatan.map(k => k.nama).join('|')
    === 'Palmerah|Kebon Jeruk|Tambora|Kembangan|Grogol Petamburan|Cengkareng|Taman Sari|Kalideres'
  && bawaan.kecamatan.reduce((n, k) => n + k.kelurahan.length, 0) === 56
  && bawaan.geojson_kecamatan === 'geojson/jakarta-barat-kecamatan.geojson');
const gabungContoh = configInstansi.gabungConfig(contoh);
cek('gabung config contoh mengganti identitas + nomor + footer',
  gabungContoh.dari_file === true && gabungContoh.nama === 'Bapas Kelas II Contoh'
  && configInstansi.nomorSprint(gabungContoh) === 'WP.99.PAS.9/PK.07.01/…..'
  && configInstansi.footerTeks(gabungContoh) === 'MONALISA • Bapas Kelas II Contoh'
  && gabungContoh.geojson_kecamatan === null && gabungContoh.seed_contoh === false
  && gabungContoh.penerbit_dasar_hukum.includes('PN Kota Contoh'));
cek('field config tidak sah jatuh ke bawaan per-field',
  configInstansi.gabungConfig({ nama: 123, kode_surat: 'WP.1.PAS.1' }).nama === bawaan.nama
  && configInstansi.gabungConfig({ nama: 123, kode_surat: 'WP.1.PAS.1' }).kode_surat === 'WP.1.PAS.1');
const polaHardcode = /jakarta barat|jakbar|WP\.10|Palmerah|5483734/i;
cek('app.js + index.html bersih dari hardcode instansi',
  !polaHardcode.test(app) && !polaHardcode.test(idx));
const sisaServer = srv.split('\n').filter(l => polaHardcode.test(l)
  && !l.trim().startsWith('//') && !/^\s*\['/.test(l));
cek('server.js sisa hardcode hanya komentar + seed wilayah bawaan',
  sisaServer.length === 0, sisaServer.join(' | ').slice(0, 300));
cek('UI membaca INST + peta nonaktif berpesan sopan',
  app.includes('window.INSTANSI') && app.includes('Peta wilayah belum aktif')
  && app.includes('INST.geojson_kecamatan') && idx.includes('config-instansi.js')
  && idx.includes('{{INSTANSI_NAMA}}'));
cek('README panduan Bapas baru lengkap',
  readme.includes('Memasang Monalisa di Bapas lain')
  && readme.includes('cp config-instansi.contoh.json config-instansi.json')
  && readme.includes('Admin TU pertama') && readme.includes('git pull')
  && readme.includes('Jangan push'));
cek('teks peta nonaktif tanpa detail internal',
  !/geojson|config-instansi|\.json|path/i.test(
    (app.match(/Peta wilayah belum aktif[^`]*`/) || [''])[0].replace(/INST\.geojson_\w+/g, '')));

// ---------- Sandbox instance ----------
function buatSandbox({ config = null, dbSumber = null } = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v146-'));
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
  if (config) writeFileSync(path.join(dir, 'config-instansi.json'), JSON.stringify(config, null, 2));
  if (dbSumber) cpSync(dbSumber, path.join(dir, 'data', 'monalisa.db'));
  return dir;
}
let portBerikut = 32146 + Math.floor(Math.random() * 400);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v146', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.FONNTE_MOCK_MODE; delete env.FONNTE_SAPU_SEKARANG;
  delete env.MONALISA_CONFIG_INSTANSI;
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
async function buatKlienLitmasSprint(base, cookie, kecId, pemohon) {
  const klien = await api(base, cookie, 'POST', '/api/klien', {
    nama: 'Klien Uji V146', kategori: 'Dewasa', jenis_program: 'PB', kecamatan_id: kecId,
  });
  const klienId = klien.json && (klien.json.id || (klien.json.klien && klien.json.klien.id));
  const litmas = await api(base, cookie, 'POST', '/api/litmas', {
    klien_id: klienId, jenis_litmas: 'PB', pemohon,
  });
  const litmasId = litmas.json && (litmas.json.id || (litmas.json.litmas && litmas.json.litmas.id));
  const sprint = litmasId ? await api(base, cookie, 'GET', `/api/litmas/${litmasId}/sprint`) : { teks: '' };
  return { klien, litmas, sprint };
}

console.log('== Instance bawaan tanpa config (DB segar) ==');
{
  const dir = buatSandbox();
  const sv = await jalankanServer(dir);
  try {
    const html = await (await fetch(sv.base + '/')).text();
    cek('judul/loading/footer/login = Jakarta Barat persis',
      html.includes('<title>MONALISA — Bapas Kelas I Jakarta Barat</title>')
      && html.includes('<div class="loading-sub">Bapas Kelas I Jakarta Barat</div>')
      && html.includes('<footer class="app-foot"><b>MONALISA</b> <span class="foot-sep">•</span> Monitoring Evaluasi Kinerja Pelayanan Publik Bapas Jakarta Barat</footer>')
      && html.includes('<span>Balai Pemasyarakatan Kelas I Jakarta Barat</span>')
      && html.includes('<small>Bapas Jakarta Barat</small>')
      && !html.includes('{{INSTANSI'));
    const cfg = await (await fetch(sv.base + '/config-instansi.js')).text();
    cek('config browser bawaan: nama/kode/8 kecamatan/GeoJSON',
      cfg.includes('"nama":"Bapas Kelas I Jakarta Barat"')
      && cfg.includes('"kode_surat":"WP.10.PAS.8"')
      && cfg.includes('"nama":"Palmerah"') && cfg.includes('"nama":"Kalideres"')
      && cfg.includes('geojson/jakarta-barat-kelurahan.geojson'));
    const geo = await fetch(sv.base + '/geojson/jakarta-barat-kecamatan.geojson');
    cek('GeoJSON bawaan tetap termuat', geo.ok);
    const admin = await login(sv.base, 'admin', 'admin123');
    cek('login Admin bawaan', admin.ok, `status=${admin.status}`);
    const kec = (await api(sv.base, admin.cookie, 'GET', '/api/ref/kecamatan')).json;
    cek('wilayah bawaan 8 kecamatan urut lama',
      Array.isArray(kec) && kec.map(k => k.nama).join('|')
        === 'Palmerah|Kebon Jeruk|Tambora|Kembangan|Grogol Petamburan|Cengkareng|Taman Sari|Kalideres'
      && kec[0].id === 1 && kec[7].id === 8, JSON.stringify(kec).slice(0, 200));
    const { sprint } = await buatKlienLitmasSprint(sv.base, admin.cookie, kec[0].id, 'PN Jakarta Barat');
    cek('kop + nomor sprint bawaan persis',
      sprint.teks.includes('BALAI PEMASYARAKATAN KELAS I JAKARTA BARAT')
      && sprint.teks.includes('Jalan Palmerah Barat V, No. 12, Palmerah, Jakarta Barat Telepon : 021-5483734')
      && sprint.teks.includes('website: https://bapasjakbar.kemenkumham.go.id; Pos-el : bapasbarat.dki@gmail.com')
      && sprint.teks.includes('NOMOR: WP.10.PAS.8/PK.07.01/…..')
      && sprint.teks.includes('KEPALA BALAI PEMASYARAKATAN KELAS I JAKARTA BARAT')
      && sprint.teks.includes('Raden Mas Kristyo Nugroho'),
      sprint.teks.slice(0, 300));
    const tpl = await api(sv.base, admin.cookie, 'GET', '/api/import/template');
    cek('template CSV bawaan tetap wilayah lama',
      tpl.teks.includes('DKI Jakarta,Jakarta Barat,Palmerah,Palmerah'));
  } finally { await sv.berhenti(); rmSync(dir, { recursive: true, force: true }); }
}

console.log('== Instance kedua: Bapas Kelas II Contoh (config + DB kosong) ==');
{
  const dir = buatSandbox({ config: contoh });
  const sv = await jalankanServer(dir);
  try {
    const html = await (await fetch(sv.base + '/')).text();
    cek('judul/footer/login berganti tanpa ubah kode',
      html.includes('<title>MONALISA — Bapas Kelas II Contoh</title>')
      && html.includes('•</span> Bapas Kelas II Contoh</footer>')
      && html.includes('<span>Balai Pemasyarakatan Kelas II Contoh</span>')
      && html.includes('<small>Bapas Contoh</small>')
      && !html.includes('Jakarta Barat'));
    const cfg = await (await fetch(sv.base + '/config-instansi.js')).text();
    cek('config browser contoh: kode beda, kecamatan beda, GeoJSON null',
      cfg.includes('"nama":"Bapas Kelas II Contoh"')
      && cfg.includes('"kode_surat":"WP.99.PAS.9"')
      && cfg.includes('Kecamatan Contoh Satu')
      && cfg.includes('"geojson_kecamatan":null'));
    const admin = await login(sv.base, 'admin', 'admin123');
    cek('login Admin TU pertama Bapas baru', admin.ok, `status=${admin.status}`);
    const dash = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json;
    cek('database mulai kosong (0 klien)', dash && dash.totalKlien === 0, JSON.stringify(dash).slice(0, 200));
    const users = (await api(sv.base, admin.cookie, 'GET', '/api/users')).json;
    const daftarUser = Array.isArray(users) ? users : (users.rows || users.users || []);
    cek('hanya satu akun Admin TU pertama',
      daftarUser.length === 1 && daftarUser[0].username === 'admin'
      && daftarUser[0].peran === 'ADMIN_TU', JSON.stringify(daftarUser).slice(0, 200));
    const kec = (await api(sv.base, admin.cookie, 'GET', '/api/ref/kecamatan')).json;
    const kel = (await api(sv.base, admin.cookie, 'GET', '/api/ref/kelurahan')).json;
    const kota = (await api(sv.base, admin.cookie, 'GET', '/api/ref/kota')).json;
    cek('wilayah form/filter dari config, tanpa wilayah lama',
      kec.map(k => k.nama).join('|') === 'Kecamatan Contoh Satu|Kecamatan Contoh Dua'
      && kel.map(k => k.nama).join('|') === 'Kelurahan Contoh A|Kelurahan Contoh B|Kelurahan Contoh C'
      && kota.some(k => k.nama === 'Kota Contoh')
      && !kec.some(k => k.nama === 'Palmerah'), JSON.stringify({ kec, kel, kota }).slice(0, 300));
    const jenis = (await api(sv.base, admin.cookie, 'GET', '/api/ref/jenis_litmas')).json;
    cek('referensi umum tetap ter-seed', Array.isArray(jenis) && jenis.length >= 20,
      `jenis=${Array.isArray(jenis) ? jenis.length : '?'}`);
    const peta = (await api(sv.base, admin.cookie, 'GET', '/api/peta-sebaran')).json;
    cek('data peta tetap jalan (tabel wilayah contoh) walau peta nonaktif',
      peta && peta.total === 0 && peta.kecamatan.length === 2
      && peta.kecamatan[0].nama === 'Kecamatan Contoh Satu');
    const tpl = await api(sv.base, admin.cookie, 'GET', '/api/import/template');
    cek('template CSV mengikuti wilayah config',
      tpl.teks.includes('Provinsi Contoh,Kota Contoh,Kecamatan Contoh Satu,Kelurahan Contoh A')
      && !tpl.teks.includes('Palmerah') && !tpl.teks.includes('Jakarta Barat'));
    const { sprint } = await buatKlienLitmasSprint(sv.base, admin.cookie, kec[0].id, 'PN Kota Contoh');
    cek('kop + nomor sprint instance kedua berganti',
      sprint.teks.includes('BALAI PEMASYARAKATAN KELAS II CONTOH')
      && sprint.teks.includes('Jalan Contoh Raya No. 1, Kota Contoh')
      && sprint.teks.includes('NOMOR: WP.99.PAS.9/PK.07.01/…..')
      && sprint.teks.includes('KEPALA BALAI PEMASYARAKATAN KELAS II CONTOH')
      && sprint.teks.includes('Kota Contoh,')
      && !sprint.teks.includes('Jakarta Barat')
      && !sprint.teks.includes('WP.10.PAS.8'),
      sprint.teks.slice(0, 300));
  } finally { await sv.berhenti(); rmSync(dir, { recursive: true, force: true }); }
}

console.log('== Dashboard DB terintegrasi acuan ==');
const dbSumber = path.join(akar, '..', 'monalisa-hp-test-v2', 'monalisa-terintegrasi.db');
if (!existsSync(dbSumber)) {
  console.log('  SKIP DB terintegrasi tidak ditemukan — uji dashboard dilewati');
} else {
  const dir = buatSandbox({ dbSumber });
  try {
    const { DatabaseSync } = require('node:sqlite');
    const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
    const adaPengaturan = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='pengaturan'").get();
    if (adaPengaturan) db.prepare("DELETE FROM pengaturan WHERE kunci IN ('fonnte_token','apps_script_url','apps_script_token')").run();
    db.close();
  } catch (e) { console.log('  .. bersihkan token sandbox dilewati:', e.message); }
  const sv = await jalankanServer(dir);
  try {
    const admin = await login(sv.base, 'admin', 'admin123');
    cek('login Admin DB terintegrasi', admin.ok, `status=${admin.status}`);
    const dash = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json;
    console.log(`  .. dashboard total=${dash.totalKlien} aktif=${dash.klienAktif} berakhir=${dash.klienBerakhir} bebas=${dash.klienBebasMurni} belum=${dash.klienBelumAktif} litmasSaja=${dash.klienLitmasSaja}`);
    // Acuan 13 Des 2026: 9691/1856/4154/1391/2290; Berakhir/Belum
    // aktif bergeser sendiri oleh ekspirasi yang lewat (pola v1.45).
    cek('dashboard acuan 9691/1856/(4154+1391)/2290 tidak berubah',
      dash.totalKlien === 9691 && dash.klienAktif === 1856
      && dash.klienBerakhir + dash.klienBelumAktif === 5545
      && dash.klienBerakhir >= 4154 && dash.klienLitmasSaja === 2290);
    const html = await (await fetch(sv.base + '/')).text();
    cek('instance DB lama tanpa config tetap Jakarta Barat',
      html.includes('Bapas Kelas I Jakarta Barat'));
  } finally { await sv.berhenti(); rmSync(dir, { recursive: true, force: true }); }
}

console.log(`\nHasil v1.46: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
