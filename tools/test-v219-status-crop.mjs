// Uji v2.19 — status turunan berlaku SEMUA klien/episode:
// hasil Sidang TPP Ditolak = pembimbingan episode terkait
// tidak Berjalan dan tidak Aktif Bimbingan (badge "Tidak
// Aktif"); Litmas disetujui tapi belum didaftarkan pembimbingan
// ber-SK/penetapan = Belum Aktif Bimbingan (badge "Belum
// Aktif"); terdaftar sah belum berakhir tetap Aktif Bimbingan;
// episode baru sah sesudah penolakan bisa aktif lagi; Berakhir/
// Bebas Murni tetap. Fixture anonim lintas program PB/CB/CMB +
// Anak/Dewasa. Tanpa Playwright: statis + unit label + server
// sandbox (fixture langsung ke DB sandbox, bukan data live).
// Jalankan dari root salinan uji: node tools/test-v219-status-crop.mjs
// (test-v219.mjs = bagian agenda finalisasi paket yang sama)
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 400)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const srv = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const hitung = (s, sub) => s.split(sub).length - 1;

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.25',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.84';"));
cek('definisi v2.19 di arsip sesudah v2.18, sebelum Sebelum push, "berlaku ke semua"',
  agents.indexOf('Bagian status turunan + crop foto klien') > agents.indexOf('## Definisi v2.19')
  && agents.indexOf('## Definisi v2.19') < agents.indexOf('## Sebelum push')
  && agents.includes('berlaku ke semua')
  && agents.includes('Ditolak Sidang TPP = tidak aktif (v2.19, berlaku semua)'));
cek('dependensi 10 termasuk sharp v2.59', Object.keys(pkg.dependencies).length === 10 && !!pkg.dependencies.sharp);

console.log('== Satu sumber server, app.js hanya menampilkan ==');
cek('predikat sah satu sumber: episodeDitolakV219SQL + episodePembimbinganSahSQL',
  srv.includes('function episodeDitolakV219SQL(kh)')
  && srv.includes('function episodePembimbinganSahSQL(kh)')
  && srv.includes('function labelKedudukanPembimbinganV219(x, isAktifBaru, berakhirTurunan)'));
cek('klienAktif/terverifikasi/pernah/partisi/tambahKeaktifan memakai episode sah',
  hitung(srv, 'episodePembimbinganSahSQL(') >= 8,
  hitung(srv, 'episodePembimbinganSahSQL('));
cek('label server: ditolak=Tidak Aktif, belum terdaftar=Belum Aktif, sah=Aktif',
  srv.includes("return episodeDitolakV219(x) ? 'Tidak Aktif' : 'Belum Aktif';")
  && srv.includes("if (isAktifBaru) return 'Aktif';"));
cek('app.js badge kedudukan: label server didahulukan, pembimbingan tidak pernah Berjalan',
  app.includes('if (x && x.status_label_turunan) return x.status_label_turunan;')
  && app.includes("if (x.ditolak_turunan) return 'Tidak Aktif';")
  && app.includes("return (k && k.keaktifan === 'aktif') ? 'Aktif' : 'Belum Aktif';"));
cek('Monitoring: status layanan Tidak/Belum Aktif + ringkasan tidak menghitung berjalan',
  srv.includes("if (r.ditolak_turunan) status = 'Tidak Aktif';")
  && srv.includes("else if (((keakMonitoring219.get(idKan(r.klien_id)) || {}).keaktifan) !== 'aktif') status = 'Belum Aktif';")
  && srv.includes('tidak_aktif: 0') && app.includes('belum/tidak aktif'));
cek('residivis ganda: episode ditolak bukan aktif lagi',
  srv.includes('function residivisGandaSQL()')
  && srv.includes('!x.ditolak_turunan'));

console.log('== Crop foto klien: satu komponen dengan foto profil ==');
cek('satu editor bukaEditorCropFoto ber-target profil+klien, tanpa editor kedua',
  hitung(app, 'function bukaEditorCropFoto(input, target)') === 1
  && hitung(app, 'id="cropLingkaran"') === 1
  && app.includes("return bukaEditorCropFoto(input, { jenis: 'profil' });")
  && app.includes("return bukaEditorCropFoto(input, { jenis: 'klien', kid });"));
cek('semua pintu unggah foto klien lewat editor crop (satu-satunya pintu avatar Profil 360)',
  hitung(app, 'onchange="unggahFotoKlien(') === 1
  && (() => { const fn = app.slice(app.indexOf('function unggahFotoKlien(kid, input)'),
      app.indexOf('async function hapusFotoKlien(kid)'));
    return fn.includes('bukaEditorCropFoto') && !fn.includes('fetch('); })());
cek('simpan crop klien ke endpoint existing, nama generik, profil tetap endpoint profil',
  app.includes("fd.append('file', blob, 'foto-klien.jpg');")
  && app.includes("fetch('/api/klien/' + target.kid + '/foto', { method: 'POST', body: fd })")
  && app.includes("fd.append('file', blob, 'foto-profil.jpg');")
  && app.includes("fetch('/api/profil/foto', { method: 'POST', body: fd })"));
cek('batal crop klien: tanpa unggah, kembali Profil 360, foto lama utuh',
  (() => { const batal = app.slice(app.indexOf('function batalCropFoto()'), app.indexOf('async function simpanCropFoto()'));
    return batal.includes("target.jenis === 'klien'") && batal.includes('closeModal()')
      && batal.includes('renderProfilModal()') && !batal.includes('fetch('); })());
cek('sentuh HP: touch-action none inline+JS, preventDefault passive:false, gesturestart, kunci scroll modal',
  app.includes('id="cropLingkaran" style="touch-action:none;overscroll-behavior:none"')
  && app.includes("el.style.touchAction = 'none';")
  && app.includes("el.addEventListener('touchstart', cegahScrollCrop, { passive: false });")
  && app.includes("el.addEventListener('touchmove', cegahScrollCrop, { passive: false });")
  && app.includes("el.addEventListener('gesturestart', cegahScrollCrop, { passive: false });")
  && app.includes("modalCrop.style.overflowY = 'hidden';")
  && app.includes('modalCrop.scrollTop = CROP_FOTO.scrollModalAwal;'));
cek('hak foto klien server tidak berubah (PK ditugaskan/Registrasi/Admin TU, Kepala melihat)',
  srv.includes('function bolehKelolaFotoKlienV159(user, k)')
  && srv.includes("Foto klien hanya diunggah PK yang ditugaskan pada Litmas, Pendampingan, atau Pembimbingan klien ini, atau Bagian Registrasi/Admin TU — Kepala hanya melihat"));

console.log('== Unit labelStatusKedudukan asli (app.js) ==');
{
  const awal = app.indexOf('function labelStatusKedudukan(k, x)');
  const akhir = app.indexOf('function kedudukanSectionHTML(k)');
  const unit = new Function(app.slice(awal, akhir) + '; return { labelStatusKedudukan };')();
  cek('ditolak (label server) = Tidak Aktif, bukan Berjalan',
    unit.labelStatusKedudukan({ keaktifan: 'belum_aktif' },
      { jenis: 'Pembimbingan', program: 'PB', status: 'Aktif', status_label_turunan: 'Tidak Aktif', ditolak_turunan: 1 }) === 'Tidak Aktif');
  cek('belum terdaftar (label server) = Belum Aktif, bukan Berjalan',
    unit.labelStatusKedudukan({ keaktifan: 'belum_aktif' },
      { jenis: 'Pembimbingan CB', program: 'CB', status: 'Aktif', status_label_turunan: 'Belum Aktif' }) === 'Belum Aktif');
  cek('cadangan tanpa label server: pembimbingan belum aktif tetap Belum Aktif',
    unit.labelStatusKedudukan({ keaktifan: 'belum_aktif' },
      { jenis: 'Pembimbingan', program: 'CMB', status: 'Aktif' }) === 'Belum Aktif'
    && unit.labelStatusKedudukan({ keaktifan: 'berakhir' },
      { jenis: 'Pembimbingan', program: 'PB', status: 'Aktif', ditolak_turunan: 1 }) === 'Tidak Aktif');
  cek('episode sah aktif = Aktif; Litmas = progres; historis Selesai tetap',
    unit.labelStatusKedudukan({ keaktifan: 'aktif' },
      { jenis: 'Pembimbingan', program: 'PB', status: 'Aktif', is_aktif_baru: 1, status_label_turunan: 'Aktif' }) === 'Aktif'
    && unit.labelStatusKedudukan({ keaktifan: 'belum_aktif' },
      { jenis: 'Litmas PB', status: 'Aktif', status_label_turunan: 'Sidang TPP' }) === 'Sidang TPP'
    && unit.labelStatusKedudukan({ keaktifan: 'berakhir' },
      { jenis: 'Pembimbingan', program: 'PB', status: 'Selesai' }) === 'Selesai');
}

// ---------- server sandbox ----------
console.log('== Server sandbox: fixture anonim lintas program/kategori ==');
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v219-'));
  for (const f of ['server.js', 'hari-libur-skb-2026-2027.json']) cpSync(path.join(akar, f), path.join(dir, f));
  for (const d of ['lib', 'db', 'public']) cpSync(path.join(akar, d), path.join(dir, d), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  if (existsSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json')))
    cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'), path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  return dir;
}
async function jalankanServer(dir) {
  const port = 35219 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v219', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
const rowsDari = (j) => (j && (j.rows || j.data || (Array.isArray(j) ? j : []))) || [];

const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login admin sandbox', admin.ok);
  const appSaji = await (await fetch(sv.base + '/app.js')).text();
  cek('app.js tersaji v2.25', appSaji.includes("const APP_VERSION = 'v2.84';"));
  const dash0 = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json;
  const lap0 = (await api(sv.base, admin.cookie, 'GET', '/api/laporan')).json;

  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const kini = new Date();
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const geserBulan = (n, tgl = 10) => iso(new Date(kini.getFullYear(), kini.getMonth() + n, tgl));
  const mulai = geserBulan(-2), akhir = geserBulan(10), tglSidang = geserBulan(-1, 15);
  const insKlien = db.prepare(
    `INSERT INTO klien (nama,kategori,no_registrasi,no_register_lama,jenis_program,status,tgl_mulai,tgl_akhir,pk_id)
     VALUES (?,?,?,?,?,?,?,?,?)`);
  const insKed = db.prepare(
    `INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,status,tgl_mulai,tgl_akhir,pk_id)
     VALUES (?,'PASCA_AJUDIKASI',?,?,?,?,?,?)`);
  const insLit = db.prepare(
    `INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,status,jenis_litmas,legacy_json)
     VALUES (?,?, 'Lapas Contoh 219', ?,?,?,?)`);
  const insSidang = db.prepare(`INSERT INTO sidang_tpp (no_sidang,tanggal,status) VALUES (?,?, 'Selesai')`);
  const insPeserta = db.prepare(
    `INSERT INTO sidang_klien (sidang_id,litmas_id,klien_id,keputusan,jenis_usulan,tanggal_keputusan)
     VALUES (?,?,?,?,?,?)`);
  const insTugas = db.prepare(
    `INSERT INTO tugas_pk (pk_id,klien_id,kedudukan_id,jenis_tugas,status,sifat_tugas)
     VALUES (?,?,?,'Pembimbingan','DIPROSES','LAYANAN')`);
  const pkId = admin.id || 1;
  let urut = 0;
  const buat = (nama, kategori, program, noregLama, statusKlien = 'Pembimbingan') => {
    urut++;
    return Number(insKlien.run(nama, kategori, 'REG-219-' + urut, noregLama, program, statusKlien, mulai, akhir, pkId).lastInsertRowid);
  };
  const sidang = (kid, litId, keputusan, jenis) => {
    const sid = Number(insSidang.run('TPP-219-' + (++urut), tglSidang).lastInsertRowid);
    insPeserta.run(sid, litId, kid, keputusan, jenis, tglSidang);
  };

  // (i) Dewasa PB: Ditolak + kedudukan PB impor Aktif + noreg PB
  const kA = buat('Uji219 Ditolak PB Dewasa', 'Dewasa', 'PB', 'PB.2191/2026');
  const kedA = Number(insKed.run(kA, 'Pembimbingan', 'PB', 'Aktif', mulai, akhir, pkId).lastInsertRowid);
  const litA = Number(insLit.run(kA, '2191/Lit.PB/01/I/2026', geserBulan(-3), 'Selesai', 'PB', null).lastInsertRowid);
  sidang(kA, litA, 'Ditolak', 'PB');
  insTugas.run(pkId, kA, kedA);

  // (i-bis) Anak CMB: Ditolak, kedudukan impor, tanpa noreg (pola screenshot)
  const kG = buat('Uji219 Ditolak CMB Anak', 'Anak', 'CMB', null, 'Litmas');
  const kedG = Number(insKed.run(kG, 'Pembimbingan', 'CMB', 'Aktif', mulai, akhir, pkId).lastInsertRowid);
  const litG = Number(insLit.run(kG, '2197/Lit.CMB/01/I/2026', geserBulan(-3), 'Selesai', 'CMB', null).lastInsertRowid);
  sidang(kG, litG, 'Ditolak', 'CMB');

  // (ii) Anak CB: Disetujui tapi belum registrasi pembimbingan/SK
  const kB = buat('Uji219 Setuju CB Anak', 'Anak', 'CB', null, 'Litmas');
  const kedB = Number(insKed.run(kB, 'Pembimbingan', 'CB', 'Aktif', mulai, akhir, pkId).lastInsertRowid);
  const litB = Number(insLit.run(kB, '2192/Lit.CB/01/I/2026', geserBulan(-3), 'Selesai', 'CB', null).lastInsertRowid);
  sidang(kB, litB, 'Disetujui', 'CB');
  insTugas.run(pkId, kB, kedB);

  // (iii) Dewasa CMB terdaftar sah (noreg lama) + Ditolak IZIN tidak menyentuh
  const kC = buat('Uji219 Aktif CMB Dewasa', 'Dewasa', 'CMB', 'CMB.2193/2026');
  const kedC = Number(insKed.run(kC, 'Pembimbingan', 'CMB', 'Aktif', mulai, akhir, pkId).lastInsertRowid);
  const litC = Number(insLit.run(kC, '2193/Lit.CMB/01/I/2026', geserBulan(-3), 'Selesai', 'CMB', null).lastInsertRowid);
  sidang(kC, litC, 'Ditolak', 'IZIN');
  insTugas.run(pkId, kC, kedC);

  // (iv) Dewasa PB: penolakan lama, lalu episode baru sah ber-SK sesudahnya
  const kD = buat('Uji219 Episode Baru PB', 'Dewasa', 'PB', 'PB.2194/2026');
  const kedDLama = Number(insKed.run(kD, 'Pembimbingan', 'PB', 'Aktif', geserBulan(-6), akhir, pkId).lastInsertRowid);
  const litD = Number(insLit.run(kD, '2194/Lit.PB/01/I/2026', geserBulan(-7), 'Selesai', 'PB', null).lastInsertRowid);
  sidang(kD, litD, 'Ditolak', 'PB');
  const kedDBaru = Number(insKed.run(kD, 'Pembimbingan PB', 'PB', 'Aktif', geserBulan(0, 5), akhir, pkId).lastInsertRowid);
  db.prepare(`INSERT INTO registrasi (klien_id,jenis_masuk,tahap,dasar_hukum_jenis,dasar_hukum_nomor,dasar_hukum_tanggal,dasar_hukum_penerbit,kedudukan_id)
    VALUES (?,'SK_PB','SELESAI','SK_REINTEGRASI','SK-CONTOH-219',?,'Lapas Contoh 219',?)`)
    .run(kD, geserBulan(0, 2), kedDBaru);

  // (v) Berakhir: pernah dibimbing, kedudukan Selesai lewat
  const kE = buat('Uji219 Berakhir PB', 'Dewasa', 'PB', 'PB.2195/2026', 'Selesai');
  insKed.run(kE, 'Pembimbingan', 'PB', 'Selesai', geserBulan(-14), geserBulan(-2), pkId);
  // (v-bis) Bebas Murni: Litmas PB Selesai, ekspirasi lewat, tak pernah dibimbing
  const kF = buat('Uji219 Bebas Murni PB', 'Dewasa', 'PB', null, 'Litmas');
  insLit.run(kF, '2196/Lit.PB/01/I/2025', geserBulan(-14), 'Selesai', 'PB',
    JSON.stringify({ tgl_ekspirasi: geserBulan(-2) }));
  db.close();

  const profil = async (kid) => (await api(sv.base, admin.cookie, 'GET', '/api/klien/' + kid)).json || {};
  const kedDari = (p, kedId) => (p.kedudukan || []).find(x => Number(x.id) === Number(kedId)) || {};

  const pA = await profil(kA), pG = await profil(kG), pB = await profil(kB),
    pC = await profil(kC), pD = await profil(kD), pE = await profil(kE), pF = await profil(kF);

  cek('(i) PB Dewasa ditolak: Belum Aktif Bimbingan, badge Tidak Aktif, bukan aktif-baru',
    pA.keaktifan === 'belum_aktif' && pA.keaktifan_label === 'Belum Aktif Bimbingan'
    && kedDari(pA, kedA).status_label_turunan === 'Tidak Aktif'
    && kedDari(pA, kedA).is_aktif_baru === 0 && kedDari(pA, kedA).ditolak_turunan === 1,
    JSON.stringify([pA.keaktifan, kedDari(pA, kedA).status_label_turunan]));
  cek('(i) CMB Anak ditolak tanpa noreg: Belum Aktif Bimbingan, badge Tidak Aktif',
    pG.keaktifan === 'belum_aktif' && kedDari(pG, kedG).status_label_turunan === 'Tidak Aktif'
    && kedDari(pG, kedG).is_aktif_baru === 0,
    JSON.stringify([pG.keaktifan, kedDari(pG, kedG).status_label_turunan]));
  cek('(ii) CB Anak disetujui belum registrasi: Belum Aktif Bimbingan, badge Belum Aktif',
    pB.keaktifan === 'belum_aktif' && pB.keaktifan_label === 'Belum Aktif Bimbingan'
    && kedDari(pB, kedB).status_label_turunan === 'Belum Aktif'
    && kedDari(pB, kedB).is_aktif_baru === 0,
    JSON.stringify([pB.keaktifan, kedDari(pB, kedB).status_label_turunan]));
  cek('(iii) CMB Dewasa terdaftar sah: Aktif Bimbingan, badge Aktif (Ditolak IZIN tidak menyentuh)',
    pC.keaktifan === 'aktif' && pC.keaktifan_label === 'Aktif Bimbingan'
    && kedDari(pC, kedC).status_label_turunan === 'Aktif'
    && kedDari(pC, kedC).is_aktif_baru === 1,
    JSON.stringify([pC.keaktifan, kedDari(pC, kedC).status_label_turunan]));
  cek('(iv) episode baru ber-SK sesudah penolakan: klien Aktif lagi, episode lama Tidak Aktif',
    pD.keaktifan === 'aktif'
    && kedDari(pD, kedDBaru).is_aktif_baru === 1
    && kedDari(pD, kedDBaru).status_label_turunan === 'Aktif'
    && kedDari(pD, kedDLama).status_label_turunan === 'Tidak Aktif',
    JSON.stringify([pD.keaktifan, kedDari(pD, kedDBaru).status_label_turunan, kedDari(pD, kedDLama).status_label_turunan]));
  cek('(v) Berakhir tetap Berakhir — Arsip; Bebas Murni tetap di dalam Berakhir',
    pE.keaktifan === 'berakhir' && pE.arsip_berakhir === 1
    && pF.keaktifan === 'berakhir' && pF.bebas_murni === 1 && pF.arsip_berakhir === 1,
    JSON.stringify([pE.keaktifan, pF.keaktifan, pF.bebas_murni]));

  const daftarAktif = rowsDari((await api(sv.base, admin.cookie, 'GET',
    '/api/klien?limit=100&keaktifan=aktif&q=Uji219')).json);
  const daftarBelum = rowsDari((await api(sv.base, admin.cookie, 'GET',
    '/api/klien?limit=100&keaktifan=belum_aktif&q=Uji219')).json);
  cek('Daftar Klien filter aktif: hanya terdaftar sah + episode baru; ditolak/disetujui-belum tidak ikut',
    [kC, kD].every(id => daftarAktif.some(k => Number(k.id) === id))
    && [kA, kB, kG].every(id => !daftarAktif.some(k => Number(k.id) === id)),
    JSON.stringify(daftarAktif.map(k => k.id)));
  cek('Daftar Klien filter belum_aktif: ditolak PB/CMB + disetujui CB, label sama',
    [kA, kB, kG].every(id => daftarBelum.some(k => Number(k.id) === id
      && k.keaktifan_label === 'Belum Aktif Bimbingan')),
    JSON.stringify(daftarBelum.map(k => [k.id, k.keaktifan_label])));

  const dash1 = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json;
  const lap1 = (await api(sv.base, admin.cookie, 'GET', '/api/laporan')).json;
  cek('Beranda+Laporan delta: aktif +2, belum aktif +3, berakhir +2 (ditolak tidak dihitung aktif)',
    dash1.klienAktif === dash0.klienAktif + 2 && lap1.klienAktif === lap0.klienAktif + 2
    && dash1.klienBelumAktif === dash0.klienBelumAktif + 3
    && lap1.klienBelumAktif === lap0.klienBelumAktif + 3
    && dash1.klienBerakhir === dash0.klienBerakhir + 2,
    JSON.stringify([dash0.klienAktif, dash1.klienAktif, dash0.klienBelumAktif, dash1.klienBelumAktif, dash0.klienBerakhir, dash1.klienBerakhir]));

  const picker = rowsDari((await api(sv.base, admin.cookie, 'GET',
    '/api/klien?limit=100&konteks=terdaftar_pembimbingan&q=Uji219')).json);
  cek('picker terdaftar_pembimbingan: hanya Aktif Bimbingan (ditolak/belum tidak muncul)',
    [kC, kD].every(id => picker.some(k => Number(k.id) === id))
    && [kA, kB, kG, kE, kF].every(id => !picker.some(k => Number(k.id) === id)),
    JSON.stringify(picker.map(k => k.id)));

  const jadwal = (await api(sv.base, admin.cookie, 'GET',
    `/api/jadwal-semua?jenis=Wajib%20Lapor&dari=${geserBulan(-1, 1)}&sampai=${geserBulan(2, 28)}`)).json || [];
  const wajlap219 = (Array.isArray(jadwal) ? jadwal : []).filter(j => j.turunan
    && [kA, kB, kC, kD, kG].includes(Number(j.klien_id)));
  cek('wajib lapor turunan: hanya klien Aktif sah, tidak lahir dari ditolak/belum terdaftar',
    wajlap219.some(j => Number(j.klien_id) === kC)
    && wajlap219.every(j => [kC, kD].includes(Number(j.klien_id))),
    JSON.stringify(wajlap219.map(j => j.klien_id)));
  cek('Profil 360 jadwal turunan: ditolak kosong, aktif sah ada',
    !(pA.jadwal || []).some(j => j.turunan) && (pC.jadwal || []).some(j => j.turunan));

  const mon = (await api(sv.base, admin.cookie, 'GET', '/api/monitoring')).json || {};
  const layanan = (mon.layanan && mon.layanan.daftar) || [];
  const layDari = (kid) => layanan.find(d => Number(d.klien_id) === Number(kid)) || {};
  cek('Monitoring status layanan: ditolak=Tidak Aktif, belum=Belum Aktif, sah=Berjalan',
    layDari(kA).status_layanan === 'Tidak Aktif'
    && layDari(kB).status_layanan === 'Belum Aktif'
    && layDari(kC).status_layanan === 'Berjalan',
    JSON.stringify([layDari(kA).status_layanan, layDari(kB).status_layanan, layDari(kC).status_layanan]));

  const oriA = await api(sv.base, admin.cookie, 'POST', `/api/klien/${kA}/orientasi`, {});
  const oriB = await api(sv.base, admin.cookie, 'POST', `/api/klien/${kB}/orientasi`, {});
  const oriC = await api(sv.base, admin.cookie, 'POST', `/api/klien/${kC}/orientasi`, {});
  cek('gerbang server Orientasi/Kartu: ditolak + belum terdaftar 409, aktif sah lolos',
    oriA.status === 409 && oriB.status === 409 && oriC.ok,
    JSON.stringify([oriA.status, oriB.status, oriC.status]));
  // Crop foto klien: hasil crop (JPEG persegi) ke endpoint
  // existing; hak server tidak berubah.
  const jpeg219 = new Blob([Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0xff, 0xd9])], { type: 'image/jpeg' });
  const unggahFoto = async (cookie, kid) => {
    const fd = new FormData(); fd.append('file', jpeg219, 'foto-klien.jpg');
    const r = await fetch(`${sv.base}/api/klien/${kid}/foto`, { method: 'POST', headers: { Cookie: cookie }, body: fd });
    return { status: r.status, json: await r.json().catch(() => ({})) };
  };
  const fotoAdmin = await unggahFoto(admin.cookie, kC);
  const pCFoto = await profil(kC);
  cek('hasil crop foto klien tersimpan + tampil Profil 360 (foto_url)',
    fotoAdmin.status === 200 && !!fotoAdmin.json.foto_url && !!pCFoto.foto_url,
    JSON.stringify([fotoAdmin.status, fotoAdmin.json.foto_url, pCFoto.foto_url]));
  const kepala219 = await login(sv.base, 'kepala', 'kepala123');
  const pkLain219 = await login(sv.base, 'pk_anak', 'pk123');
  const fotoKepala = await unggahFoto(kepala219.cookie, kC);
  const fotoPkLain = await unggahFoto(pkLain219.cookie, kC);
  cek('hak foto klien utuh: Kepala + PK bukan caseload/tugas ditolak 403',
    fotoKepala.status === 403 && fotoPkLain.status === 403,
    JSON.stringify([fotoKepala.status, fotoPkLain.status]));
  cek('tombol Alih PK Profil: hanya klien Aktif Bimbingan',
    pA.boleh_alih_pk === false && pB.boleh_alih_pk === false && pC.boleh_alih_pk === true,
    JSON.stringify([pA.boleh_alih_pk, pB.boleh_alih_pk, pC.boleh_alih_pk]));
} finally {
  await sv.berhenti();
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
