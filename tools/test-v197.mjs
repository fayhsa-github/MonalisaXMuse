// Uji v1.97 — Pengakhiran satu pintu juga oleh PK penanggung
// jawab caseload sendiri (Fayhsa 18 Des 2026 06:54 WIB:
// "Pengakhiran bisa juga dilakukan pk ya"). Tanpa Playwright:
// statis + render fungsi UI hasil ekstrak + server sandbox.
// Jalankan dari root salinan uji: node tools/test-v197.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const app = readFileSync('public/app.js', 'utf8');
const srv = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.88';"));
cek('definisi v1.97 di AGENTS.md sesudah v1.96, sebelum Sebelum push',
  agents.indexOf('## Definisi v1.97') > agents.indexOf('## Definisi v1.96')
  && agents.indexOf('## Definisi v1.97') < agents.indexOf('## Sebelum push')
  && agents.includes('PK penanggung jawab boleh mengakhiri caseload sendiri')
  && agents.includes('Kepala tidak dilonggarkan'));

console.log('== Statis: gerbang server + UI satu definisi ==');
cek('server: satu gerbang bolehPengakhiranV197, definisi penanggung Alih PK v1.91',
  srv.includes('function bolehPengakhiranV197(user, k)')
  && srv.includes('const pk = pkPembimbinganV191(k);')
  && srv.includes("app.post('/api/klien/:id/pengakhiran', requireAuth, (req, res) => {")
  && srv.includes('if (!bolehPengakhiranV197(req.user, k))')
  && !srv.includes("requireRoles('KEPALA', 'KASI', 'ADMIN_TU', 'KASUBSI_REGISTRASI'), (req, res) => { // v1.47 pengakhiran"));
cek('server: peran existing utuh di gerbang (Kepala hak lama, Kasi/Kasubsi se-seksi)',
  srv.includes("if (['KEPALA', 'ADMIN_TU'].includes(user.peran)) return true;")
  && srv.includes("if (user.peran === 'KASI' || user.peran === 'KASUBSI_REGISTRASI')")
  && srv.includes("k.kategori === (user.seksi === 'BKA' ? 'Anak' : 'Dewasa')"));
cek('server: gerbang Sedang Dibimbing 409 + alasan/catatan v1.95 tetap',
  srv.includes("if (tolakBelumTerdaftar(res, k.id, 'pengakhiran pembimbingan')) return;")
  && srv.includes("['Selesai', 'Cabut', 'Meninggal', 'Pindah'].includes(b.alasan)")
  && srv.includes('catatan_pengakhiran=?'));
cek('server: detail klien membawa bendera boleh_pengakhiran gerbang yang sama',
  srv.includes('boleh_pengakhiran: user ? bolehPengakhiranV197(user, k) : false,'));
cek('UI: tombol satu pintu bergerbang bisaPengakhiranUI(k) + bendera server',
  (app.match(/>Akhiri Pembimbingan<\/button>/g) || []).length === 1
  && app.includes('function bisaPengakhiranUI(k)')
  && app.includes('if (k && k.boleh_pengakhiran !== undefined) return !!k.boleh_pengakhiran;')
  && app.includes('bisaPengakhiranUI(k) ? `<button class="primary sm noprint" onclick="openPengakhiranModal'));
cek('matriks: teks cakupan menyebut PK penanggung jawab, nilai matriks tidak disentuh',
  srv.includes('PK penanggung jawab klien caseload sendiri (aturan khusus server, bukan matriks)'));

// Render nyata fungsi UI hasil ekstrak (stub seperlunya, pola v175)
console.log('== Render UI: tombol tampil/hilang sesuai peran ==');
{
  const ambil = (mulai, akhir) => app.slice(app.indexOf(mulai), app.indexOf(akhir, app.indexOf(mulai)));
  const buat = (me) => new Function(`
    let ME = ${JSON.stringify(me)};
    const esc = (x) => String(x ?? '');
    const fmtTgl = (x) => x || '-';
    const tanggalPengingatH7 = (x) => x;
    function klienSedangDibimbingUI(k) { return !!k && k.keaktifan === 'aktif'; }
    ${ambil('function bisaPengakhiranUI(k)', '// v1.56')}
    ${ambil('function pengakhiranSectionHTML(k)', 'function openPengakhiranModal')}
    return { bisaPengakhiranUI, pengakhiranSectionHTML };`)();
  const dasar = { id: 197, keaktifan: 'aktif', tgl_akhir: '2027-06-01' };
  const pkSendiri = buat({ id: 4, peran: 'PK' });
  cek('UI PK penanggung jawab (bendera server true): tombol tampil',
    pkSendiri.pengakhiranSectionHTML({ ...dasar, boleh_pengakhiran: true, pk_pembimbingan: { id: 4 } })
      .includes('>Akhiri Pembimbingan</button>'));
  cek('UI PK penanggung jawab (cadangan pk_pembimbingan, tanpa bendera): tombol tampil',
    pkSendiri.pengakhiranSectionHTML({ ...dasar, pk_pembimbingan: { id: 4 } })
      .includes('>Akhiri Pembimbingan</button>'));
  const pkLain = buat({ id: 5, peran: 'PK' });
  const htmlLain = pkLain.pengakhiranSectionHTML({ ...dasar, boleh_pengakhiran: false, pk_pembimbingan: { id: 4 } });
  cek('UI PK lain (bendera server false): seksi tampil, tombol hilang',
    htmlLain.includes('<h3>Pengakhiran</h3>') && !htmlLain.includes('Akhiri Pembimbingan'));
  cek('UI PK lain (cadangan pk_pembimbingan orang lain): tombol hilang',
    !pkLain.pengakhiranSectionHTML({ ...dasar, pk_pembimbingan: { id: 4 } }).includes('Akhiri Pembimbingan'));
  const kasubsi = buat({ id: 3, peran: 'KASUBSI_REGISTRASI' });
  cek('UI peran existing Kasubsi Registrasi: tombol tetap tampil',
    kasubsi.pengakhiranSectionHTML({ ...dasar, boleh_pengakhiran: true }).includes('>Akhiri Pembimbingan</button>'));
  cek('UI klien belum aktif bimbingan: seksi + tombol hilang untuk PK penanggung jawab',
    pkSendiri.pengakhiranSectionHTML({ ...dasar, keaktifan: 'litmas_saja', boleh_pengakhiran: true }) === '');
}

// ---------- server sandbox ----------
console.log('== Server sandbox ==');
const akar = process.cwd();
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v197-'));
  for (const f of ['server.js', 'hari-libur-skb-2026-2027.json']) cpSync(path.join(akar, f), path.join(dir, f));
  for (const d of ['lib', 'db', 'public']) cpSync(path.join(akar, d), path.join(dir, d), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'), path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  return dir;
}
async function jalankanServer(dir) {
  const port = 33197 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v197', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 240000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null) throw new Error('server uji mati:\n' + keluaran.slice(-2000));
    try { const r = await fetch(base + '/'); if (r.ok) break; } catch (e) { /* belum siap */ }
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
  const mentah = async (pw) => {
    const r = await fetch(base + '/api/login', { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password: pw }) });
    return { ok: r.ok, status: r.status,
      cookie: (r.headers.getSetCookie ? r.headers.getSetCookie() : [])
        .map(c => String(c).split(';')[0]).join('; '),
      body: await r.json().catch(() => ({})) };
  };
  let h = await mentah(password);
  if (!h.ok) h = await mentah(password + 'X1');
  if (h.ok && h.body.user && h.body.user.must_change_password) {
    const lama = (await mentah(password)).ok ? password : password + 'X1';
    await fetch(base + '/api/change-password', { method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: h.cookie },
      body: JSON.stringify({ lama, baru: password + 'X1' }) });
    h = await mentah(password + 'X1');
  }
  h.id = h.body.user && h.body.user.id;
  h.nama = h.body.user && h.body.user.nama;
  return h;
}
async function api(base, cookie, method, url, body) {
  const r = await fetch(base + url, { method,
    headers: { Cookie: cookie, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}

const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  const kepala = await login(sv.base, 'kepala', 'kepala123');
  const kasi = await login(sv.base, 'kasi_bkd', 'kasi123');
  const kasubsi = await login(sv.base, 'kasubsi_reg', 'reg123');
  const fay = await login(sv.base, 'fayhsa', 'fayhsa123');
  const pkLain = await login(sv.base, 'pk_anak', 'pk123');
  cek('login Admin/Kepala/Kasi/Kasubsi/PK penanggung/PK lain sandbox',
    admin.ok && kepala.ok && kasi.ok && kasubsi.ok && fay.ok && pkLain.ok);

  const kini = new Date();
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const hariIni = iso(kini);
  const mulai = iso(new Date(kini.getFullYear(), kini.getMonth() - 2, 10));
  const akhir = iso(new Date(kini.getFullYear() + 1, kini.getMonth(), 10));
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const buatAktif = (nama, noLama, pkKlien, pkKed) => {
    const id = db.prepare(
      `INSERT INTO klien (nama,kategori,no_registrasi,no_register_lama,jenis_program,pk_id,status,tgl_mulai,tgl_akhir)
       VALUES (?,'Dewasa',?,?,'PB',?,'Pembimbingan',?,?)`)
      .run(nama, 'REG-197-' + noLama, noLama, pkKlien, mulai, akhir).lastInsertRowid;
    const ked = db.prepare(
      `INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,pk_id,status,tgl_mulai,tgl_akhir)
       VALUES (?,'PASCA_AJUDIKASI','Pembimbingan','PB',?,'Aktif',?,?)`)
      .run(id, pkKed, mulai, akhir).lastInsertRowid;
    return { id, ked };
  };
  // A: caseload + episode PK Fayhsa. B: klien.pk_id kosong, episode
  // PK Fayhsa. C: episode tanpa PK, caseload Fayhsa. D/E/F/G: untuk
  // peran existing Kepala/Kasi/Kasubsi/Admin. H: belum aktif bimbingan
  // caseload Fayhsa. I: aktif caseload Fayhsa tapi PK lain ditunjuk
  // di Litmas (akses baca, bukan hak mengakhiri).
  const kA = buatAktif('Aktif PK Uji197', 'PB.1971/2026', fay.id, fay.id);
  const kB = buatAktif('Aktif Episode Uji197', 'PB.1972/2026', null, fay.id);
  const kC = buatAktif('Aktif Caseload Uji197', 'PB.1973/2026', fay.id, null);
  const kD = buatAktif('Aktif Kepala Uji197', 'PB.1974/2026', fay.id, fay.id);
  const kE = buatAktif('Aktif Kasi Uji197', 'PB.1975/2026', fay.id, fay.id);
  const kF = buatAktif('Aktif Kasubsi Uji197', 'PB.1976/2026', fay.id, fay.id);
  const kG = buatAktif('Aktif Admin Uji197', 'PB.1977/2026', fay.id, fay.id);
  const kH = db.prepare(
    `INSERT INTO klien (nama,kategori,no_registrasi,jenis_program,pk_id,status)
     VALUES ('Belum Uji197','Dewasa','REG-197-8','PB',?,'Litmas')`).run(fay.id).lastInsertRowid;
  const kI = buatAktif('Aktif Litmas Lain Uji197', 'PB.1979/2026', fay.id, fay.id);
  db.prepare(
    `INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,status,jenis_litmas,pk_id)
     VALUES (?,'1979/Lit.PB/10/XII/2026','Lapas Contoh 197','2026-12-10','Diproses','PB',?)`)
    .run(kI.id, pkLain.id);
  db.close();

  console.log('== Bendera UI dari detail (gerbang server yang sama) ==');
  const detA_fay = (await api(sv.base, fay.cookie, 'GET', `/api/klien/${kA.id}`)).json;
  const detA_admin = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${kA.id}`)).json;
  const detA_kepala = (await api(sv.base, kepala.cookie, 'GET', `/api/klien/${kA.id}`)).json;
  const detI_pkLain = await api(sv.base, pkLain.cookie, 'GET', `/api/klien/${kI.id}`);
  cek('detail PK penanggung: Sedang Dibimbing + boleh_pengakhiran true',
    detA_fay.keaktifan === 'aktif' && detA_fay.boleh_pengakhiran === true,
    JSON.stringify({ k: detA_fay.keaktifan, b: detA_fay.boleh_pengakhiran }));
  cek('detail Admin/Kepala (hak existing): boleh_pengakhiran true',
    detA_admin.boleh_pengakhiran === true && detA_kepala.boleh_pengakhiran === true);
  cek('detail PK Litmas saja: bisa baca Profil, boleh_pengakhiran false',
    detI_pkLain.ok && detI_pkLain.json.boleh_pengakhiran === false,
    JSON.stringify({ s: detI_pkLain.status, b: detI_pkLain.json && detI_pkLain.json.boleh_pengakhiran }));
  const detB_fay = await api(sv.base, fay.cookie, 'GET', `/api/klien/${kB.id}`);
  cek('PK penanggung episode (klien.pk_id kosong) bisa buka Profil + bendera true',
    detB_fay.ok && detB_fay.json.boleh_pengakhiran === true
    && detB_fay.json.pk_pembimbingan && Number(detB_fay.json.pk_pembimbingan.id) === Number(fay.id),
    JSON.stringify({ s: detB_fay.status, b: detB_fay.json && detB_fay.json.boleh_pengakhiran }));

  console.log('== Penolakan: PK lain 403, belum aktif bimbingan 409 ==');
  const akhirPkLain = await api(sv.base, pkLain.cookie, 'POST', `/api/klien/${kA.id}/pengakhiran`,
    { alasan: 'Selesai', tgl_pengakhiran: hariIni });
  cek('PK lain bukan penanggung jawab ditolak 403',
    akhirPkLain.status === 403, akhirPkLain.teks.slice(0, 250));
  const akhirPkLitmas = await api(sv.base, pkLain.cookie, 'POST', `/api/klien/${kI.id}/pengakhiran`,
    { alasan: 'Selesai', tgl_pengakhiran: hariIni });
  cek('PK yang hanya ditunjuk di Litmas ditolak 403 (bukan penanggung pembimbingan)',
    akhirPkLitmas.status === 403, akhirPkLitmas.teks.slice(0, 250));
  const detA_masih = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${kA.id}`)).json;
  cek('klien A tetap Sedang Dibimbing sesudah penolakan PK lain',
    detA_masih.keaktifan === 'aktif' && !detA_masih.tgl_pengakhiran);
  const akhirBelum = await api(sv.base, fay.cookie, 'POST', `/api/klien/${kH}/pengakhiran`,
    { alasan: 'Selesai', tgl_pengakhiran: hariIni });
  cek('PK penanggung klien belum aktif bimbingan ditolak 409 (gerbang v1.95)',
    akhirBelum.status === 409, akhirBelum.teks.slice(0, 250));

  console.log('== PK penanggung jawab mengakhiri caseload sendiri ==');
  const akhirA = await api(sv.base, fay.cookie, 'POST', `/api/klien/${kA.id}/pengakhiran`,
    { alasan: 'Selesai', tgl_pengakhiran: hariIni, catatan: 'Masa pembimbingan berakhir uji 197' });
  const detA = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${kA.id}`)).json;
  const kedA = (detA.kedudukan || []).find(x => Number(x.id) === Number(kA.ked)) || {};
  cek('PK akhiri A: Berakhir-Arsip turunan + alasan/catatan + kedudukan Selesai',
    akhirA.ok && detA.keaktifan === 'berakhir' && detA.arsip_berakhir === 1
    && detA.alasan_pengakhiran === 'Selesai'
    && detA.catatan_pengakhiran === 'Masa pembimbingan berakhir uji 197'
    && kedA.status === 'Selesai' && String(kedA.tgl_akhir).slice(0, 10) === hariIni,
    JSON.stringify({ s: akhirA.status, k: detA.keaktifan, a: detA.arsip_berakhir, ked: kedA.status }));
  const akhirLagi = await api(sv.base, fay.cookie, 'POST', `/api/klien/${kA.id}/pengakhiran`,
    { alasan: 'Selesai', tgl_pengakhiran: hariIni });
  cek('mengakhiri lagi klien Berakhir ditolak 409', akhirLagi.status === 409,
    akhirLagi.teks.slice(0, 250));

  const akhirB = await api(sv.base, fay.cookie, 'POST', `/api/klien/${kB.id}/pengakhiran`,
    { alasan: 'Pindah', tgl_pengakhiran: hariIni, catatan: 'Dipindah uji 197 episode' });
  const detB = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${kB.id}`)).json;
  const kedB = (detB.kedudukan || []).find(x => Number(x.id) === Number(kB.ked)) || {};
  cek('PK akhiri B (klien.pk_id kosong, episode ber-PK): Berakhir + kedudukan Dipindah',
    akhirB.ok && detB.keaktifan === 'berakhir' && kedB.status === 'Dipindah',
    JSON.stringify({ s: akhirB.status, k: detB.keaktifan, ked: kedB.status }));

  const akhirC = await api(sv.base, fay.cookie, 'POST', `/api/klien/${kC.id}/pengakhiran`,
    { alasan: 'Cabut', tgl_pengakhiran: hariIni, catatan: 'Dicabut uji 197 caseload' });
  const detC = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${kC.id}`)).json;
  const kedC = (detC.kedudukan || []).find(x => Number(x.id) === Number(kC.ked)) || {};
  cek('PK akhiri C (episode tanpa PK, caseload dia): Berakhir + kedudukan Dicabut',
    akhirC.ok && detC.keaktifan === 'berakhir' && kedC.status === 'Dicabut',
    JSON.stringify({ s: akhirC.status, k: detC.keaktifan, ked: kedC.status }));

  console.log('== Peran existing tetap bisa (Kepala hak lama, tanpa hak baru) ==');
  for (const [nama, user, k] of [['Kepala', kepala, kD], ['Kasi', kasi, kE],
    ['Kasubsi Registrasi', kasubsi, kF], ['Admin TU', admin, kG]]) {
    const r = await api(sv.base, user.cookie, 'POST', `/api/klien/${k.id}/pengakhiran`,
      { alasan: 'Selesai', tgl_pengakhiran: hariIni, catatan: `Diakhiri ${nama} uji 197` });
    const det = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${k.id}`)).json;
    cek(`${nama} tetap bisa mengakhiri (existing) + klien Berakhir`,
      r.ok && det.keaktifan === 'berakhir',
      JSON.stringify({ s: r.status, k: det.keaktifan }));
  }

  console.log('== Riwayat + audit mencatat PK yang mengakhiri ==');
  const db2 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db2.exec('PRAGMA busy_timeout = 10000'); // tulis audit/sesi server bisa selesai sesudah respons
  const akt = db2.prepare(
    "SELECT user_id, aksi, detail FROM aktivitas WHERE klien_id=? AND aksi='Pengakhiran klien' ORDER BY id DESC LIMIT 1")
    .get(String(kA.id));
  const audit = db2.prepare(
    "SELECT user_id, user_peran, aksi, modul, status_http FROM audit_log WHERE jalur=? AND metode='POST' AND status_http=200 ORDER BY id DESC LIMIT 1")
    .get(`/api/klien/${kA.id}/pengakhiran`);
  db2.close();
  cek('aktivitas pengakhiran A tercatat atas nama PK penanggung jawab',
    !!akt && Number(akt.user_id) === Number(fay.id) && String(akt.detail).includes('Selesai'),
    JSON.stringify(akt || {}));
  cek('audit log pengakhiran A mencatat user PK + peran PK',
    !!audit && Number(audit.user_id) === Number(fay.id) && audit.user_peran === 'PK',
    JSON.stringify(audit || {}));
} finally {
  await sv.berhenti();
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
