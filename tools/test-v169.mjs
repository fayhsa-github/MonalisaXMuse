// Uji v1.69 — Hubungan Penjamin Bersih + NIK penjamin 16 digit
// (Fayhsa 15 Des 2026 22:01 + 22:04 WIB): 49 baris dobel -> 33 label
// kanonis, migrasi idempoten, dropdown ringkas, NIK 16 digit.
// Jalankan dari root salinan uji: node tools/test-v169.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
function nodeCheck(p) { try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); return true; } catch { return false; } }
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const srv = readFileSync('server.js', 'utf8');
const app = readFileSync('public/app.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat
const css = readFileSync('public/style.css', 'utf8');
const seedHub = JSON.parse(readFileSync('db/ref-hubungan.json', 'utf8'));

const KANONIS = ['Suami', 'Istri', 'Ayah', 'Ibu', 'Orang Tua', 'Ayah Tiri', 'Ibu Tiri', 'Ayah Angkat', 'Ibu Angkat', 'Anak Kandung', 'Anak Tiri', 'Kakak', 'Adik', 'Saudara Kandung', 'Saudara Tiri', 'Kakek', 'Nenek', 'Cucu', 'Paman', 'Bibi', 'Keponakan', 'Sepupu', 'Mertua', 'Menantu', 'Ipar', 'Wali', 'Tetangga', 'Teman', 'Keluarga Lainnya', 'Pihak Yayasan', 'Pengacara', 'Pembimbing Kemasyarakatan', 'Lainnya'];
const VARIAN_LAMA = ['Ayah Kandung', 'Ibu Kandung', 'Kakak Kandung', 'Adik Kandung', 'Ibu Kandung Klien', 'Ayah Kandung Klien', 'Istri Klien', 'Suami Klien', 'Kakak Ipar', 'Adik Ipar', 'Saudara Ipar', 'Tante', 'Ibu Mertua', 'Ibu Anak', 'Ayah Anak', 'Nenek Anak', 'Anak Menantu', 'Nenek Kandung', 'Anak Kandung Klien', 'Kakak Sepupu', 'Adik Sepupu', 'Saudara Sepupu', 'Saudara', 'Anak'];

console.log('== Sintaks + versi + definisi + seed ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.08';"));
cek('definisi v1.69 di AGENTS.md sebelum Sebelum push',
  agents.indexOf('## Definisi v1.69') >= 0
  && agents.indexOf('## Definisi v1.69') < agents.indexOf('## Sebelum push')
  && agents.includes('Hubungan Penjamin Bersih') && agents.includes('NIK penjamin 16 digit'));
cek('seed hubungan tepat 33 label kanonis berurutan, tanpa duplikat/varian',
  seedHub.length === 33
  && JSON.stringify(seedHub.map(x => x.nama)) === JSON.stringify(KANONIS)
  && seedHub.every((x, i) => x.urutan === i + 1)
  && !seedHub.some(x => VARIAN_LAMA.includes(x.nama)));
cek('server: satu peta varian untuk migrasi+impor+simpan, urutan dropdown',
  srv.includes('HUBUNGAN_KANONIS_V169') && srv.includes('PETA_VARIAN_HUBUNGAN_V169')
  && srv.includes('hubungan: PETA_VARIAN_HUBUNGAN_V169')
  && srv.includes('function migrateV169') && srv.includes('function kanonisHubunganPenjamin')
  && srv.includes("order: 'urutan, id'"));
cek('UI: hubungan satu dl-hubungan + contoh label kanonis, NIK penjamin digit saja',
  app.includes('list="dl-hubungan"') && app.includes("pastikanDatalist('dl-hubungan'")
  && app.includes('Nama (cth: Ibu)') && !app.includes('Nama (cth: Ibu Kandung)')
  && app.includes('inputmode="numeric" maxlength="16" pattern="[0-9]{16}"')
  && app.includes("this.value=this.value.replace(/[^0-9]/g,'').slice(0,16)"));
cek('kartu Litmas Profil 360: judul melipat + aksi baris penuh HP',
  app.includes('list-row litmas-row') && app.includes('litmas-judul') && app.includes('btn-row litmas-aksi')
  && css.includes('.litmas-isi{flex:1 1 260px') && css.includes('.litmas-row{flex-direction:column'));
cek('server: NIK penjamin 16 digit, nilai lama sama persis tidak mengunci',
  srv.includes('function galatNikPenjamin') && srv.includes('No KTP penjamin harus 16 digit angka.'));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v169-'));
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
  return dir;
}
let portBerikut = 32969 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v169', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.FONNTE_MOCK_MODE; delete env.FONNTE_SAPU_SEKARANG;
  delete env.MONALISA_CONFIG_INSTANSI;
  const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 240000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null) throw new Error('server uji mati saat start:\n' + keluaran.slice(-2000));
    try { const r = await fetch(base + '/'); if (r.ok) break; } catch (e) { /* belum siap */ }
    await tidur(500);
  }
  await tidur(300);
  return { base, keluaran: () => keluaran, async berhenti() {
    anak.kill('SIGTERM');
    const batasMati = Date.now() + 10000;
    while (anak.exitCode === null && Date.now() < batasMati) await tidur(200);
    if (anak.exitCode === null) anak.kill('SIGKILL');
  } };
}
async function loginMentah(base, username, password) {
  const r = await fetch(base + '/api/login', { method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }) });
  return { ok: r.ok, status: r.status,
    cookie: (r.headers.get('set-cookie') || '').split(';')[0],
    body: await r.json().catch(() => ({})) };
}
async function login(base, username, password) {
  let hasil = await loginMentah(base, username, password);
  if (!hasil.ok) hasil = await loginMentah(base, username, password + 'X1');
  if (hasil.ok && hasil.body.user && hasil.body.user.must_change_password) {
    const lama = (await loginMentah(base, username, password)).ok ? password : password + 'X1';
    await fetch(base + '/api/change-password', { method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: hasil.cookie },
      body: JSON.stringify({ lama, baru: password + 'X1' }) });
    hasil = await loginMentah(base, username, password + 'X1');
  }
  hasil.id = hasil.body.user && hasil.body.user.id;
  return hasil;
}
async function api(base, cookie, method, url, body) {
  const r = await fetch(base + url, { method,
    headers: { Cookie: cookie, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}
const namaHub = (d) => ((d && d.rows) || []).map(x => x.nama);

console.log('== Sandbox segar: daftar bersih + simpan kanonis + NIK ==');
const dir = buatSandbox();
let sv = await jalankanServer(dir);
try {
  const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
  const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Registrasi + PK + Admin TU', reg.ok && pk.ok && admin.ok);
  for (const [nama, siapa] of [['Registrasi', reg], ['PK', pk]]) {
    const hub = await api(sv.base, siapa.cookie, 'GET', '/api/ref-form/hubungan');
    cek(`${nama}: hubungan tepat 33 kanonis berurutan tanpa duplikat`,
      hub.ok && JSON.stringify(namaHub(hub.json)) === JSON.stringify(KANONIS)
      && new Set(namaHub(hub.json)).size === 33,
      JSON.stringify(namaHub(hub.json)).slice(0, 240));
  }
  const hubMenu = await api(sv.base, admin.cookie, 'GET', '/api/ref/hubungan');
  cek('menu Referensi Admin TU: 33 label yang sama',
    hubMenu.ok && JSON.stringify(namaHub(hubMenu.json)) === JSON.stringify(KANONIS));
  const tambahVarian = await api(sv.base, admin.cookie, 'POST', '/api/ref/hubungan',
    { nama: 'Anak Kandung Klien' });
  cek('Admin TU menambah varian tergabung ditolak berarahan kanonis',
    tambahVarian.status === 400 && /sudah tercakup sebagai "Anak Kandung"/.test(tambahVarian.json.error || ''),
    JSON.stringify(tambahVarian.json).slice(0, 180));

  const klien = await api(sv.base, reg.cookie, 'POST', '/api/klien',
    { nama: 'Klien Uji 169', kategori: 'Dewasa' });
  cek('klien uji dibuat', klien.ok && !!klien.json.id, JSON.stringify(klien.json).slice(0, 160));
  const kid = klien.json.id;
  // NIK tidak valid ditolak, kosong boleh, 16 digit boleh
  for (const [label, nik] of [['15 digit', '123456789012345'], ['17 digit', '12345678901234567'], ['ada huruf', '123456789012345a']]) {
    const r = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kid}/penjamin`,
      { nama: 'Penjamin NIK Salah 169', hubungan: 'Istri', no_ktp: nik });
    cek(`tambah penjamin NIK ${label} ditolak 400`, r.status === 400 && /16 digit/.test(r.json.error || ''),
      JSON.stringify(r.json).slice(0, 140));
  }
  const pjVarian = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kid}/penjamin`,
    { nama: 'Penjamin Varian 169', hubungan: 'Anak Kandung Klien', no_ktp: '3173010101900001' });
  cek('tambah penjamin varian + NIK 16 digit diterima', pjVarian.ok, JSON.stringify(pjVarian.json).slice(0, 140));
  let daftar = await api(sv.base, reg.cookie, 'GET', `/api/klien/${kid}/penjamin`);
  let baris = (daftar.json || []).find(x => x.id === pjVarian.json.id) || {};
  cek('hubungan varian tersimpan kanonis Anak Kandung',
    baris.hubungan === 'Anak Kandung' && baris.no_ktp === '3173010101900001', JSON.stringify(baris).slice(0, 200));
  const pjLuar = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kid}/penjamin`,
    { nama: 'Penjamin Luar Daftar 169', hubungan: 'Keluarga Angkat Jauh' });
  daftar = await api(sv.base, reg.cookie, 'GET', `/api/klien/${kid}/penjamin`);
  baris = (daftar.json || []).find(x => x.id === pjLuar.json.id) || {};
  cek('nilai hubungan luar daftar + NIK kosong tetap terbaca apa adanya',
    pjLuar.ok && baris.hubungan === 'Keluarga Angkat Jauh' && !baris.no_ktp, JSON.stringify(baris).slice(0, 200));
  const ubahNikSalah = await api(sv.base, reg.cookie, 'PUT',
    `/api/klien/${kid}/penjamin/${pjLuar.json.id}`, { no_ktp: '12345' });
  cek('ubah penjamin NIK bukan 16 digit ditolak', ubahNikSalah.status === 400);
  const ubahHubungan = await api(sv.base, reg.cookie, 'PUT',
    `/api/klien/${kid}/penjamin/${pjLuar.json.id}`, { hubungan: 'Tante' });
  daftar = await api(sv.base, reg.cookie, 'GET', `/api/klien/${kid}/penjamin`);
  baris = (daftar.json || []).find(x => x.id === pjLuar.json.id) || {};
  cek('ubah hubungan Tante tersimpan kanonis Bibi', ubahHubungan.ok && baris.hubungan === 'Bibi');

  console.log('== Migrasi DB lama buatan: 49 baris + teks varian -> bersih, idempoten ==');
  await sv.berhenti();
  const { DatabaseSync: Database } = await import('node:sqlite');
  const dbPath = path.join(dir, 'data', 'monalisa.db');
  let dbUji = new Database(dbPath);
  // Kembalikan keadaan lama: varian referensi + teks varian + NIK lama invalid.
  const insRef = dbUji.prepare('INSERT OR IGNORE INTO ref_hubungan (nama, urutan) VALUES (?, 999)');
  for (const v of VARIAN_LAMA) insRef.run(v);
  insRef.run('Label Buatan Admin 169');
  dbUji.prepare("UPDATE penjamin SET hubungan='Ibu Kandung Klien', no_ktp='NIK-LAMA-123' WHERE id=?").run(pjVarian.json.id);
  dbUji.prepare("UPDATE penjamin SET hubungan='Kakak Sepupu' WHERE id=?").run(pjLuar.json.id);
  dbUji.prepare("UPDATE klien SET penjamin_hubungan='Istri Klien' WHERE id=?").run(kid);
  const litAda = dbUji.prepare('SELECT id FROM litmas LIMIT 1').get();
  if (litAda) dbUji.prepare("UPDATE litmas SET penjamin_hubungan='Tante' WHERE id=?").run(litAda.id);
  const jmlPjSebelum = dbUji.prepare('SELECT COUNT(*) c FROM penjamin').get().c;
  const jmlRefSebelum = dbUji.prepare('SELECT COUNT(*) c FROM ref_hubungan').get().c;
  dbUji.close();
  cek('fixture lama: referensi >33 sebelum migrasi ulang', jmlRefSebelum === 33 + VARIAN_LAMA.length + 1,
    `ref=${jmlRefSebelum}`);
  sv = await jalankanServer(dir);
  const reg2 = await login(sv.base, 'kasubsi_reg', 'reg123');
  const hub2 = await api(sv.base, reg2.cookie, 'GET', '/api/ref-form/hubungan');
  const nama2 = namaHub(hub2.json);
  cek('sesudah migrasi: 33 kanonis + label buatan Admin utuh, varian hilang',
    nama2.length === 34 && JSON.stringify(nama2.slice(0, 33)) === JSON.stringify(KANONIS)
    && nama2[33] === 'Label Buatan Admin 169'
    && !nama2.some(n => VARIAN_LAMA.includes(n)), JSON.stringify(nama2).slice(0, 260));
  daftar = await api(sv.base, reg2.cookie, 'GET', `/api/klien/${kid}/penjamin`);
  const pjA = (daftar.json || []).find(x => x.id === pjVarian.json.id) || {};
  const pjB = (daftar.json || []).find(x => x.id === pjLuar.json.id) || {};
  cek('teks penjamin dipindah kanonis, baris tidak dihapus, NIK lama utuh terbaca',
    pjA.hubungan === 'Ibu' && pjA.no_ktp === 'NIK-LAMA-123' && pjB.hubungan === 'Sepupu'
    && (daftar.json || []).length >= 2, JSON.stringify(daftar.json).slice(0, 260));
  const detKlien = await api(sv.base, reg2.cookie, 'GET', '/api/klien/' + kid);
  cek('salinan hubungan klien dipindah kanonis (Istri)',
    (detKlien.json.penjamin_arsip && detKlien.json.penjamin_arsip.hubungan === 'Istri')
    || detKlien.json.penjamin_hubungan === 'Istri',
    JSON.stringify(detKlien.json.penjamin_arsip || detKlien.json.penjamin_hubungan));
  // NIK lama invalid tidak mengunci ubah field lain (nilai sama persis dikirim form).
  const ubahLain = await api(sv.base, reg2.cookie, 'PUT',
    `/api/klien/${kid}/penjamin/${pjVarian.json.id}`,
    { nama: 'Penjamin Varian 169 Diubah', hubungan: 'Ibu', no_ktp: 'NIK-LAMA-123' });
  cek('ubah field lain dengan NIK lama invalid yang sama diterima', ubahLain.ok,
    JSON.stringify(ubahLain.json).slice(0, 160));
  const ubahNikBaruSalah = await api(sv.base, reg2.cookie, 'PUT',
    `/api/klien/${kid}/penjamin/${pjVarian.json.id}`, { no_ktp: '999' });
  cek('ganti NIK lama ke nilai invalid baru tetap ditolak', ubahNikBaruSalah.status === 400);
  await sv.berhenti();
  dbUji = new Database(dbPath, { readOnly: true });
  const jmlPjSesudah = dbUji.prepare('SELECT COUNT(*) c FROM penjamin').get().c;
  const litHub = litAda ? dbUji.prepare('SELECT penjamin_hubungan h FROM litmas WHERE id=?').get(litAda.id).h : null;
  dbUji.close();
  cek('jumlah baris penjamin utuh + salinan Litmas kanonis Bibi',
    jmlPjSesudah === jmlPjSebelum && (!litAda || litHub === 'Bibi'),
    `pj ${jmlPjSebelum}->${jmlPjSesudah} lit=${litHub}`);
  // Idempoten: start ketiga tidak mengubah daftar lagi.
  sv = await jalankanServer(dir);
  const reg3 = await login(sv.base, 'kasubsi_reg', 'reg123');
  const hub3 = await api(sv.base, reg3.cookie, 'GET', '/api/ref-form/hubungan');
  cek('restart idempoten: daftar tetap 34 (33 kanonis + buatan Admin)',
    JSON.stringify(namaHub(hub3.json)) === JSON.stringify(nama2));
  await sv.berhenti();
} finally {
  await sv.berhenti().catch(() => {});
}

console.log(`\nHasil v1.69: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
