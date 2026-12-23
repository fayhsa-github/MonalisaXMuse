// Uji v1.82 — Ubah Data dari list Registrasi (Fayhsa 17 Des 2026):
// tombol khusus Bagian Registrasi di tabel list Registrasi membuka
// Wizard Registrasi mode ubah terisi klien/penjamin/layanan; tab
// bebas diklik; Data Klien disimpan lewat PUT /api/klien/:id
// (whitelist identitas, nomor registrasi tidak berubah, tanpa
// klien duplikat), Penjamin lewat PUT penjamin existing, Assign
// Layanan lewat penyerahan berkas (PUT registrasi) + Ubah Assign
// existing — tanpa form assign baru supaya tidak ada episode
// duplikat. Kepala/Kasi/Kasubsi lain/PK biasa: tombol tidak tampil
// dan server 403. Tanpa Playwright: statis + server sandbox.
// Jalankan dari root salinan uji: node tools/test-v182.mjs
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
const app = readFileSync('public/app.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat
const srv = readFileSync('server.js', 'utf8');
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const seg = (a, b) => app.slice(app.indexOf(a), app.indexOf(b));

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v3.37';"));
cek('definisi v1.82 di AGENTS.md sesudah v1.81, sebelum Sebelum push',
  agents.indexOf('## Definisi v1.82') > agents.indexOf('## Definisi v1.81')
  && agents.indexOf('## Definisi v1.82') < agents.indexOf('## Sebelum push')
  && agents.includes('Ubah Data dari List Registrasi'));

console.log('== Statis: tombol di list Registrasi, bukan Daftar Klien ==');
const segRegList = seg('function renderRegistrasiTable()', 'function regStepForTahap');
cek('tombol Ubah Data di tabel list Registrasi, khusus Bagian Registrasi + klien terikat',
  segRegList.includes("bisaBagianRegistrasi() && r.klien_id")
  && segRegList.includes('regUbahData(${r.id})')
  && segRegList.includes('>Ubah Data</button>'));
const segKlienList = seg('function renderKlienTable(', 'async function submitImportCSV');
cek('tidak ada tombol Ubah Data di tabel Daftar Klien umum',
  !segKlienList.includes('Ubah Data') && !segKlienList.includes('regUbahData'));
cek('regUbahData membuka wizard mode ubah; Lanjutkan tetap mode normal',
  app.includes("show('registrasi-wizard', { id, step: 0, ubah: true })")
  && app.includes('ubah: false });')
  && app.includes('if (a.ubah !== undefined) REGW.modeUbah = !!a.ubah;'));

console.log('== Statis: wizard mode ubah tiga tab ==');
const segStep1 = seg('function regWizKlienFormHTML(k)', 'function regWizKlienPayload()');
cek('form Data Klien satu sumber, terisi nilai tersimpan di mode ubah',
  segStep1.includes('value="${esc(v.nama || \'\')}"')
  && segStep1.includes("agamaOptions(v.agama || '')")
  && segStep1.includes('opt(REFS.kelurahan, v.kelurahan_id')
  && segStep1.includes('REGW.modeUbah')
  && segStep1.includes('regWizSimpanUbahKlien(false)'));
cek('simpan Data Klien: payload wizard tanpa PK/risiko/penyerahan, PUT klien yang sama',
  app.includes('delete b.pk_id; delete b.asesmen_risiko; delete b.catatan;')
  && app.includes("api('/api/klien/' + REGW.klienId, { method: 'PUT'"));
const segStep2 = seg('function regWizStep2HTML()', 'async function regWizAddPenjamin()');
cek('tab Penjamin mode ubah: tombol Ubah per penjamin (modal existing)',
  segStep2.includes('REGW.modeUbah')
  && segStep2.includes('openUbahPenjaminModal(${REGW.klienId}, ${p.id})'));
cek('submit ubah penjamin refresh kembali ke wizard',
  app.includes("CUR_VIEW === 'registrasi-wizard' && REGW && Number(REGW.klienId) === Number(kid)"));
const segStep3Ubah = seg('function regWizStep3UbahHTML()', 'function regWizStep3HTML()');
cek('tab Assign mode ubah: penyerahan + layanan + Ubah Assign existing',
  segStep3Ubah.includes('regWizPenerimaanHTML()')
  && segStep3Ubah.includes('regWizSimpanUbahPenyerahan()')
  && segStep3Ubah.includes('openUbahAssignModal(${k.id}, ${x.id})'));
cek('tab Assign mode ubah TANPA form assign baru/dokumen usulan/penunjukan (anti episode duplikat)',
  !segStep3Ubah.includes('regWizAssignLayanan')
  && !segStep3Ubah.includes('wDokumenUsulan')
  && !segStep3Ubah.includes('regWizPenunjukanHTML')
  && app.includes('if (REGW.modeUbah) return regWizStep3UbahHTML();'));
cek('footer mode ubah simpan per tab, bukan Penunjukan PK & Selesaikan',
  app.includes('Simpan Data Klien &amp; Lanjut: Penjamin')
  && app.includes('✓ Simpan Penyerahan Berkas'));
cek('server PUT identitas: gerbang Registrasi + whitelist + noreg tidak ditulis',
  srv.includes("app.put('/api/klien/:id', requireAuth, requireRegistrasi('klien', 'ubah')")
  && srv.includes('FIELD_IDENTITAS_KLIEN_V182')
  && !segSrvIdentitas().includes('no_registrasi=?'));
function segSrvIdentitas() {
  return srv.slice(srv.indexOf("app.put('/api/klien/:id',"),
    srv.indexOf('// v1.57 — Ubah Data Perkara'));
}

// ---------- server sandbox ----------
console.log('== Server sandbox: ubah tiga tab + gerbang peran ==');
const akar = process.cwd();
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v182-'));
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
  const port = 33182 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v182', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  const kasubsiReg = await login(sv.base, 'kasubsi_reg', 'reg123');
  const kepala = await login(sv.base, 'kepala', 'kepala123');
  const kasi = await login(sv.base, 'kasi_bkd', 'kasi123');
  const fay = await login(sv.base, 'fayhsa', 'fayhsa123');
  await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'kasubsi_bim182', password: 'uji12345', nama: 'Kasubsi Bimkemas 182',
      peran: 'KASUBSI_BIMKEMAS', seksi: 'BKD', nip: '199001012020012182' });
  const kasubsiBim = await login(sv.base, 'kasubsi_bim182', 'uji12345');
  await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'operator182', password: 'uji12345', nama: 'Operator Registrasi 182',
      peran: 'PK', seksi: 'BKD', nip: '199001012020012183', jabatan_fungsional: 'PK_PERTAMA' });
  const operator = await login(sv.base, 'operator182', 'uji12345');
  const fungsiRows = ((await api(sv.base, admin.cookie, 'GET', '/api/fungsi')).json || {}).fungsi || [];
  const opId = (fungsiRows.find(f => f.kode === 'OPERATOR_REGISTRASI') || {}).id;
  await api(sv.base, admin.cookie, 'POST', `/api/users/${operator.id}/fungsi`, { fungsi_id: opId });
  cek('login semua peran uji', admin.ok && kasubsiReg.ok && kepala.ok && kasi.ok && fay.ok && kasubsiBim.ok && operator.ok);

  // Fixture: registrasi terikat klien + penjamin aktif +
  // kedudukan Litmas PB Aktif belum berjalan (tanpa tugas/surat).
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const kId = db.prepare(`INSERT INTO klien (nama,nik,kategori,no_registrasi,no_register_lama,jenis_program,status,no_hp,alamat,kode_buku,no_urut_buku,jenis_penyerahan,lokasi_serah_terima)
    VALUES ('Klien Contoh 182','3173010101900182','Dewasa','0182/DW/XII/2026',NULL,'PB','Litmas','08120000182','Jl. Lama 182','DEWASA',8182,'LITMAS','Bapas Induk')`)
    .run().lastInsertRowid;
  const kLain = db.prepare(`INSERT INTO klien (nama,nik,kategori,no_registrasi,jenis_program,status,kode_buku,no_urut_buku)
    VALUES ('Klien Lain 182','3173010101900282','Dewasa','0282/DW/XII/2026','PB','Litmas','DEWASA',8282)`)
    .run().lastInsertRowid;
  const regId = db.prepare(`INSERT INTO registrasi (jenis_masuk,tgl_diterima,pemohon,petugas_penerima,tahap,klien_id)
    VALUES ('PERMINTAAN_LITMAS','2026-12-15','Lapas Contoh 182','Kasubsi Registrasi','LAYANAN',?)`)
    .run(kId).lastInsertRowid;
  const pjId = db.prepare(`INSERT INTO penjamin (klien_id,nama,hubungan,no_telp,status,tgl_daftar)
    VALUES (?,'Penjamin Contoh 182','Istri','08130000182','Aktif','2026-12-15')`).run(kId).lastInsertRowid;
  const kedId = db.prepare(`INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,tgl_mulai,status)
    VALUES (?,'PASCA_AJUDIKASI','Litmas PB','PB','2026-12-15','Aktif')`).run(kId).lastInsertRowid;
  db.prepare('UPDATE registrasi SET kedudukan_id=? WHERE id=?').run(kedId, regId);
  const hitung = (sql, ...a) => db.prepare(sql).get(...a).c;
  const jmlKlienAwal = hitung('SELECT COUNT(*) c FROM klien');
  const jmlKedAwal = hitung('SELECT COUNT(*) c FROM kedudukan_hukum WHERE klien_id=?', kId);
  db.close();

  // --- Data Klien: Kasubsi Registrasi mengubah, noreg tetap ---
  const ubah = await api(sv.base, kasubsiReg.cookie, 'PUT', `/api/klien/${kId}`, {
    nama: 'Klien Contoh 182 Diperbarui', alamat: 'Jl. Baru 182', no_hp: '08129999182',
    agama: 'Islam', pekerjaan: 'Wiraswasta',
    // kiriman di luar whitelist harus diabaikan:
    no_registrasi: '9999/DW/I/2099', no_register_lama: 'PB-9999',
    status: 'Selesai', jenis_program: 'CB', pk_id: fay.id,
  });
  cek('Kasubsi Registrasi ubah Data Klien berhasil', ubah.ok, JSON.stringify(ubah.json));
  const det = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${kId}`)).json;
  cek('identitas berubah, nomor registrasi/status/program/PK tidak berubah',
    det.nama === 'Klien Contoh 182 Diperbarui' && det.alamat === 'Jl. Baru 182'
    && det.no_registrasi === '0182/DW/XII/2026' && !det.no_register_lama
    && det.status === 'Litmas' && det.jenis_program === 'PB' && !det.pk_id,
    JSON.stringify({ n: det.nama, r: det.no_registrasi, s: det.status, p: det.jenis_program, pk: det.pk_id }));
  // Nomor HP dikanoniskan server ke 62xxxxxxxxxx saat simpan (aturan format
  // nomor sesudah v1.82): nomor baru aktif bentuk kanonis, nomor lama masuk
  // riwayat tidak aktif apa adanya dari data awal.
  cek('nomor HP lama masuk riwayat, nomor baru aktif',
    (det.riwayat_no_hp || []).some(x => x.no_hp === '08120000182' && !x.aktif)
    && (det.riwayat_no_hp || []).some(x => x.no_hp === '628129999182' && x.aktif)
    && det.no_hp === '628129999182', JSON.stringify(det.riwayat_no_hp));

  // --- Gerbang peran: Kepala/Kasi/Kasubsi lain/PK biasa 403 ---
  for (const [nama, u] of [['Kepala', kepala], ['Kasi', kasi], ['Kasubsi Bimkemas', kasubsiBim], ['PK biasa', fay]]) {
    const r = await api(sv.base, u.cookie, 'PUT', `/api/klien/${kId}`, { nama: 'Tidak Boleh 182' });
    cek(`${nama} ditolak ubah Data Klien (403)`, r.status === 403, `status=${r.status}`);
    const rp = await api(sv.base, u.cookie, 'PUT', `/api/klien/${kId}/penjamin/${pjId}`, { nama: 'Tidak Boleh 182', hubungan: 'Istri' });
    cek(`${nama} ditolak ubah Penjamin (403)`, rp.status === 403, `status=${rp.status}`);
    const rr = await api(sv.base, u.cookie, 'PUT', `/api/registrasi/${regId}`, { pemohon: 'Tidak Boleh 182' });
    cek(`${nama} ditolak ubah penyerahan registrasi (403)`, rr.status === 403, `status=${rr.status}`);
  }
  const det2 = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${kId}`)).json;
  cek('nama tidak berubah oleh peran yang ditolak', det2.nama === 'Klien Contoh 182 Diperbarui');

  // --- Operator Registrasi + Admin TU boleh ---
  const ubahOp = await api(sv.base, operator.cookie, 'PUT', `/api/klien/${kId}`, { minat_bakat: 'Otomotif' });
  cek('Operator Registrasi (fungsi) boleh ubah Data Klien', ubahOp.ok, JSON.stringify(ubahOp.json));
  const ubahAdmin = await api(sv.base, admin.cookie, 'PUT', `/api/klien/${kId}`, { minat_bakat: 'Menjahit' });
  cek('Admin TU boleh ubah Data Klien', ubahAdmin.ok, JSON.stringify(ubahAdmin.json));

  // --- Validasi: nama kosong, NIK bentrok ---
  const kosong = await api(sv.base, kasubsiReg.cookie, 'PUT', `/api/klien/${kId}`, { nama: '  ' });
  cek('nama kosong ditolak 400', kosong.status === 400, `status=${kosong.status}`);
  const bentrok = await api(sv.base, kasubsiReg.cookie, 'PUT', `/api/klien/${kId}`, { nik: '3173010101900282' });
  cek('NIK milik klien lain ditolak 409', bentrok.status === 409, `status=${bentrok.status} ${JSON.stringify(bentrok.json)}`);

  // --- Penjamin: ubah baris yang sama ---
  const ubahPj = await api(sv.base, kasubsiReg.cookie, 'PUT', `/api/klien/${kId}/penjamin/${pjId}`,
    { nama: 'Penjamin Contoh 182 Diperbarui', hubungan: 'Istri', no_telp: '08139999182' });
  cek('ubah Penjamin berhasil (jalur existing)', ubahPj.ok, JSON.stringify(ubahPj.json));

  // --- Penyerahan berkas: PUT registrasi existing ---
  const ubahReg = await api(sv.base, kasubsiReg.cookie, 'PUT', `/api/registrasi/${regId}`,
    { jenis_masuk: 'PERMINTAAN_LITMAS', tgl_diterima: '2026-12-16', pemohon: 'Lapas Contoh 182 Diperbarui',
      jenis_penyerahan: 'LITMAS', lokasi_serah_terima: 'Bapas Induk' });
  cek('ubah penyerahan berkas berhasil (jalur existing)', ubahReg.ok, JSON.stringify(ubahReg.json));
  const regDet = (await api(sv.base, admin.cookie, 'GET', `/api/registrasi/${regId}`)).json;
  cek('detail registrasi terisi klien/penjamin/layanan untuk wizard ubah',
    regDet.pemohon === 'Lapas Contoh 182 Diperbarui'
    && regDet.klien && Number(regDet.klien.id) === Number(kId)
    && (regDet.klien.penjamin || []).some(p => p.nama === 'Penjamin Contoh 182 Diperbarui')
    && (regDet.klien.kedudukan || []).some(x => Number(x.id) === Number(kedId)),
    JSON.stringify({ pemohon: regDet.pemohon }).slice(0, 200));

  // --- Assign Layanan: Ubah Assign existing, episode yang sama ---
  const ubahAssign = await api(sv.base, kasubsiReg.cookie, 'PUT', `/api/klien/${kId}/layanan/${kedId}`,
    { jenis_layanan: 'Litmas PB', tgl_mulai: '2026-12-17', pemohon: 'Lapas Contoh 182 Diperbarui',
      alasan: 'Uji v1.82 ubah tanggal mulai' });
  cek('Ubah Assign Layanan berhasil (jalur existing)', ubahAssign.ok, JSON.stringify(ubahAssign.json).slice(0, 250));
  const tolakAssign = await api(sv.base, kepala.cookie, 'PUT', `/api/klien/${kId}/layanan/${kedId}`,
    { jenis_layanan: 'Litmas PB', tgl_mulai: '2026-12-18', pemohon: 'Lapas Contoh 182' });
  cek('Kepala ditolak Ubah Assign (403)', tolakAssign.status === 403, `status=${tolakAssign.status}`);

  // --- Sesudah registrasi SELESAI: assign terkunci (aturan existing),
  // identitas tetap bisa dibetulkan lewat Ubah Data ---
  const dbSelesai = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  dbSelesai.prepare("UPDATE registrasi SET tahap='SELESAI' WHERE id=?").run(regId);
  dbSelesai.close();
  const assignTerkunci = await api(sv.base, kasubsiReg.cookie, 'PUT', `/api/klien/${kId}/layanan/${kedId}`,
    { jenis_layanan: 'Litmas CB', tgl_mulai: '2026-12-18', pemohon: 'Lapas Contoh 182 Diperbarui' });
  cek('assign sesudah registrasi SELESAI tetap terkunci 409 (riwayat tidak diutak-atik)',
    assignTerkunci.status === 409, `status=${assignTerkunci.status}`);
  const identitasSesudahSelesai = await api(sv.base, kasubsiReg.cookie, 'PUT', `/api/klien/${kId}`,
    { pekerjaan: 'Petani' });
  cek('Data Klien tetap bisa dibetulkan sesudah registrasi SELESAI', identitasSesudahSelesai.ok,
    JSON.stringify(identitasSesudahSelesai.json));

  // --- Tanpa duplikat: klien/kedudukan/penjamin tetap ---
  const db2 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const hitung2 = (sql, ...a) => db2.prepare(sql).get(...a).c;
  cek('tidak ada klien duplikat', hitung2('SELECT COUNT(*) c FROM klien') === jmlKlienAwal);
  cek('tidak ada episode/kedudukan duplikat',
    hitung2('SELECT COUNT(*) c FROM kedudukan_hukum WHERE klien_id=?', kId) === jmlKedAwal);
  cek('penjamin tetap satu baris yang sama',
    hitung2('SELECT COUNT(*) c FROM penjamin WHERE klien_id=?', kId) === 1);
  const ked = db2.prepare('SELECT * FROM kedudukan_hukum WHERE id=?').get(kedId);
  cek('kedudukan yang sama diperbarui di tempat (tgl mulai baru)',
    String(ked.tgl_mulai).slice(0, 10) === '2026-12-17', JSON.stringify(ked).slice(0, 200));
  const akt = db2.prepare("SELECT COUNT(*) c FROM aktivitas WHERE klien_id=? AND aksi='Data klien diperbarui'").get(kId).c;
  cek('perubahan Data Klien tercatat di aktivitas', akt >= 3, `akt=${akt}`);
  db2.close();
} finally {
  await sv.berhenti();
}
console.log(`\nHasil v1.82: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
