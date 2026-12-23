// Uji v3.01 — (1) Kepala Bapas bisa mereset verifikasi 2
// langkah akun Admin TU yang terkunci (Fayhsa 22 Des 2026
// malam: "kepala aja deh"), hanya Admin TU, tanpa ikut
// mengelola user lain, reset diri sendiri ditolak; Admin TU
// tetap mereset user lain. (2) Registrasi klien lama +
// penjamin lama tidak
// disimpan sebelum Assign Layanan + Penunjukan PK selesai
// (Fayhsa 22 Des 2026 malam: belum di-assign layanan dan belum
// ditunjuk PK "mending gak usah disimpan" — kecuali klien baru
// dan penjamin baru). Wizard menunda semua penulisan jalur
// lama+lama (pilih klien/penjamin/lewati hanya lokal), lalu
// menulis sekali jalan atomik wizard-atomik; server menolak
// kiriman lama+lama parsial. Klien baru/penjamin baru tetap
// tersimpan per tab/antrean bisa dilanjutkan. Data samaran,
// sandbox database kosong terpisah, tanpa Playwright.
// Jalankan: node tools/test-v301.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 400)}`); }
}
function nodeCheck(p) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); return true; }
  catch { return false; }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const seg = (dari, sampai) => {
  const a = app.indexOf(dari);
  const b = sampai ? app.indexOf(sampai, a + 1) : -1;
  return a < 0 ? '' : app.slice(a, b < 0 ? undefined : b);
};

console.log('== Sintaks + versi + definisi ==');
cek('node --check app/server', nodeCheck('public/app.js') && nodeCheck('server.js'));
cek('APP_VERSION v3.05 satu sumber (kunci ulang v3.05)',
  app.includes("const APP_VERSION = 'v3.23';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.01 sesudah v3.00 + aturan hidup',
  arsip.indexOf('## Definisi v3.01') > arsip.indexOf('## Definisi v3.00')
  && agents.includes('Klien lama + penjamin lama yang belum di-assign layanan'));

console.log('== Jalur tunda-simpan wizard (statik) ==');
cek('keadaan tunda-simpan satu definisi',
  app.includes('function regWizTundaSimpan()')
  && app.includes('!REGW.regId && !REGW.modeUbah && REGW.klienLama && REGW.klienId'));
const segNext1 = seg('async function regWizNext1()', 'async function regWizUseDupKlien()');
const segAda = segNext1.slice(segNext1.indexOf("=== 'ada'"), segNext1.indexOf('const b = regWizKlienPayload()'));
cek('pilih klien lama tanpa menulis baris registrasi',
  segAda.includes('regWizPilihKlienLama(kid)') // v3.05 satu pintu pilih klien lama
  && !segAda.includes('regWizPastikanRegistrasi')
  && !segAda.includes("method: 'PUT'"));
cek('klien baru: klien lahir dulu, antrean menyusul (NIK duplikat tanpa baris kosong)',
  segNext1.indexOf("api('/api/klien', { method: 'POST'")
    < segNext1.indexOf('await regWizPastikanRegistrasi();\n    await regWizLoadPenjamin();'));
const segDup = seg('async function regWizUseDupKlien()', 'function regWizPerluPenjamin()');
cek('beralih dari NIK duplikat ke klien lama tanpa menulis',
  segDup.includes('regWizPilihKlienLama(dup.id)') // v3.05 satu pintu pilih klien lama
  && !segDup.includes('regWizPastikanRegistrasi'));
const segPakai = seg('async function regWizPakaiPenjamin(pid)', 'function openRegWizSkipPenjaminModal()');
cek('pilih penjamin lama hanya lokal saat tunda (server tidak disentuh)',
  segPakai.includes('if (regWizTundaSimpan())')
  && segPakai.indexOf('REGW.penjaminDipilihId = pid') < segPakai.indexOf("method: 'PUT'"));
const segAddPj = seg('async function regWizAddPenjamin()', 'async function regWizPakaiPenjamin(pid)');
cek('penjamin baru tersimpan dulu, antrean menyusul',
  segAddPj.indexOf("/penjamin', { method: 'POST'")
    < segAddPj.indexOf('if (tunda) await regWizPastikanRegistrasi();'));
const segSkip = seg('async function regWizSkipPenjamin()', 'async function regWizNext2()');
cek('lewati penjamin hanya lokal saat tunda',
  segSkip.includes('if (!regWizTundaSimpan())'));
cek('Assign saja disembunyikan di jalur tunda + pemberitahuan belum tersimpan',
  app.includes("regWizTundaSimpan() ? '' : `<button class=\"ghost\"")
  && app.includes('(belum tersimpan)')
  && app.includes('meninggalkan wizard sekarang tidak meninggalkan antrean'));
const segAssign = seg('async function regWizAssignLayanan(selesaikan)', 'function regWizPkOptions()');
cek('penyelesaian tunda sekali jalan wizard-atomik + dokumen usulan wajib tetap',
  segAssign.includes("api('/api/registrasi/wizard-atomik'")
  && segAssign.includes('regWizValidasiPenerimaan()')
  && segAssign.includes('Dokumen usulan wajib dilampirkan saat Assign Layanan'));
cek('gerbang server lama+lama parsial + penyerahan ikut atomik',
  server.includes('if (b.klien_id && !b.penjamin && !(b.layanan && b.penunjukan))')
  && server.includes('Klien lama dengan penjamin lama baru disimpan saat Assign Layanan + Penunjukan PK selesai')
  && server.includes('regSerah.jenis_penyerahan'));

console.log('== Reset 2FA Kepala khusus Admin TU (statik) ==');
cek('endpoint reset-2fa: Kepala khusus Admin TU, diri sendiri ditolak',
  server.includes("app.post('/api/users/:id/reset-2fa', requireAuth, (req, res) => {")
  && server.includes("req.user.peran === 'KEPALA' && target.peran !== 'ADMIN_TU'")
  && server.includes('Number(target.id) === Number(req.user.id)')
  && server.includes('Kepala Bapas hanya bisa mereset verifikasi 2 langkah akun Admin TU'));
cek('kelola user lain tetap Admin TU saja (Kepala tidak ikut)',
  server.includes("app.post('/api/users', requireAuth, requireAdminTuSaja('buat')")
  && server.includes("app.put('/api/users/:id', requireAuth, requireAdminTuSaja('ubah')")
  && server.includes("app.post('/api/users/:id/reset-password', requireAuth, requireAdminTuSaja('ubah')")
  && server.includes("app.put('/api/users/:id/peran-tambahan', requireAuth, requireAdminTuSaja('ubah')"));
cek('tombol Reset 2FA Kepala hanya akun Admin TU aktif, bukan diri sendiri',
  app.includes("const kepalaReset2fa = !!(ME && ME.peran === 'KEPALA')")
  && app.includes("u.peran === 'ADMIN_TU' && u.dua_fa_aktif && u.id !== saya")
  && app.includes('u.dua_fa_aktif && u.id !== saya'));
cek('audit reset 2FA eksplisit sinkron tanpa rahasia/kode, tidak dobel',
  server.includes("aksi: 'Reset 2FA', modul: 'User'")
  && server.includes('reset 2FA diaudit eksplisit di handler (tidak dobel)'));

// ---------- server sandbox (database kosong terpisah) ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v301-'));
  for (const f of ['server.js', 'hari-libur-skb-2026-2027.json'])
    cpSync(path.join(akar, f), path.join(dir, f));
  for (const d of ['lib', 'db', 'public'])
    cpSync(path.join(akar, d), path.join(dir, d), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  if (existsSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json')))
    cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'),
      path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  return dir;
}
let portBerikut = 35150 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v301-rahasia-sandbox-saja-0123456789' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_MODEL_BACKGROUND; delete env.MONALISA_PDFKIT_NONAKTIF;
  const anak = spawn('node', ['server.js'],
    { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 240000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null)
      throw new Error('server uji mati:\n' + keluaran.slice(-2000));
    try { const r = await fetch(base + '/'); if (r.ok) break; }
    catch (e) { /* belum siap */ }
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

console.log('== Sandbox v3.01 ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const appJs = await (await fetch(sv.base + '/app.js')).text();
  cek('app.js terlayani v3.05 (kunci ulang)', appJs.includes("const APP_VERSION = 'v3.23';"));
  const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
  const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
  cek('login Kasubsi Registrasi + PK sandbox', reg.ok && pk.ok && reg.id && pk.id);

  const hariIni = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
  const dbPath = path.join(dir, 'data', 'monalisa.db');
  const baca = (fn) => { const d = new DatabaseSync(dbPath, { readOnly: true }); try { d.exec('PRAGMA busy_timeout=10000'); return fn(d); } finally { d.close(); } };
  const hitung = (sql, ...a) => baca(d => d.prepare(sql).get(...a).c);

  // Klien lama samaran + penjamin lama aktif/riwayat + dokumen usulan
  const dbUji = new DatabaseSync(dbPath);
  const buatKlienLama = (nama, noreg) => Number(dbUji.prepare(`INSERT INTO klien
    (no_registrasi,nama,tempat_lahir,tgl_lahir,jenis_kelamin,kategori,
     agama,jenis_program,pasal,asal,lama_pidana,tgl_mulai,tgl_akhir,
     pk_id,status,alamat)
    VALUES (?,?, 'Kota Samaran','1990-01-01','L','Dewasa','Islam','PB',
     '114','Lapas Samaran','-','2026-12-22','2027-12-22',?,'Aktif','Jl. Samaran No. 5')`)
    .run(noreg, nama, pk.id).lastInsertRowid);
  const lamaId = buatKlienLama('Klien Lama Samaran 301', '0301/DW/XII/2026');
  const lama2Id = buatKlienLama('Klien Lama Kedua 301', '0302/DW/XII/2026');
  const buatPenjamin = (klienId, nama, status) => Number(dbUji.prepare(
    `INSERT INTO penjamin (klien_id,nama,hubungan,no_telp,status,dibuat_oleh,tgl_daftar)
     VALUES (?,?, 'Istri','08120000301',?,?,?)`)
    .run(klienId, nama, status, reg.id, hariIni).lastInsertRowid);
  const pjAktifId = buatPenjamin(lamaId, 'Penjamin Aktif Samaran 301', 'Aktif');
  const pjRiwayatId = buatPenjamin(lamaId, 'Penjamin Riwayat Samaran 301', 'Tidak Aktif');
  const pjLama2Id = buatPenjamin(lama2Id, 'Penjamin Lama Kedua 301', 'Aktif');
  const dokId = Number(dbUji.prepare(`INSERT INTO dokumen
    (klien_id,jenis,nama_asli,nama_file,ukuran)
    VALUES (?,'Dokumen Usulan','usulan-301.pdf','usulan-301.pdf',1234)`)
    .run(lamaId).lastInsertRowid);
  dbUji.close();
  const regAwal = hitung('SELECT COUNT(*) c FROM registrasi');

  // (a) Wizard lama+lama ditinggal sebelum assign: kiriman
  // parsial ditolak server, nol baris baru, data lama utuh.
  const parsial = await api(sv.base, reg.cookie, 'POST', '/api/registrasi/wizard-atomik',
    { kunci_idempoten: 'uji-v301-parsial', klien_id: lamaId, penjamin_id: pjRiwayatId,
      registrasi: { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Samaran', tgl_diterima: hariIni } });
  cek('(a) lama+lama parsial ditolak server berarahan',
    parsial.status === 400 && /Assign Layanan \+ Penunjukan PK/.test(parsial.teks),
    `${parsial.status} ${parsial.teks.slice(0, 200)}`);
  cek('(a) nol baris registrasi/antrean baru, penjamin lama tidak tersentuh',
    hitung('SELECT COUNT(*) c FROM registrasi') === regAwal
    && baca(d => d.prepare('SELECT status FROM penjamin WHERE id=?').get(pjAktifId).status) === 'Aktif'
    && baca(d => d.prepare('SELECT status FROM penjamin WHERE id=?').get(pjRiwayatId).status) === 'Tidak Aktif');
  const antreanA = await api(sv.base, reg.cookie, 'GET',
    '/api/registrasi?q=' + encodeURIComponent('Klien Lama Samaran 301'));
  const rowsA = Array.isArray(antreanA.json) ? antreanA.json : ((antreanA.json && antreanA.json.rows) || []);
  cek('(a) antrean Registrasi tidak memuat hantu klien lama', rowsA.length === 0,
    JSON.stringify(rowsA.map(r => r.id)));

  // (b) Diselesaikan assign + penunjukan: tertulis sekali jalan.
  const payloadLengkap = {
    kunci_idempoten: 'uji-v301-lengkap',
    registrasi: { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Samaran',
      tgl_diterima: hariIni, jenis_penyerahan: 'LITMAS', lokasi_serah_terima: 'Bapas Induk' },
    klien_id: lamaId,
    penjamin_id: pjRiwayatId,
    layanan: { jenis_layanan: 'Litmas PB', pemohon: 'Lapas Samaran',
      tgl_mulai: hariIni, dokumen_usulan_id: dokId },
    penunjukan: { pk_id: pk.id, jenis_tugas: 'Laksanakan Litmas PB' },
  };
  const lengkap = await api(sv.base, reg.cookie, 'POST', '/api/registrasi/wizard-atomik', payloadLengkap);
  cek('(b) assign + penunjukan selesai: registrasi SELESAI + layanan + tugas',
    lengkap.ok && lengkap.json.tahap === 'SELESAI' && lengkap.json.kedudukan_id
    && lengkap.json.litmas_id && lengkap.json.tugas_id,
    `${lengkap.status} ${lengkap.teks.slice(0, 300)}`);
  cek('(b) tepat satu baris registrasi klien lama, penjamin terpilih aktif',
    hitung('SELECT COUNT(*) c FROM registrasi WHERE klien_id=?', lamaId) === 1
    && baca(d => d.prepare('SELECT status FROM penjamin WHERE id=?').get(pjRiwayatId).status) === 'Aktif'
    && baca(d => d.prepare('SELECT status FROM penjamin WHERE id=?').get(pjAktifId).status) === 'Tidak Aktif'
    && hitung('SELECT COUNT(*) c FROM tugas_pk WHERE klien_id=? AND pk_id=?', lamaId, pk.id) === 1);
  cek('(b) penyerahan berkas ikut tertulis atomik',
    baca(d => d.prepare('SELECT jenis_penyerahan FROM klien WHERE id=?').get(lamaId).jenis_penyerahan) === 'LITMAS');
  const ulang = await api(sv.base, reg.cookie, 'POST', '/api/registrasi/wizard-atomik', payloadLengkap);
  cek('(b) kiriman ulang kunci sama idempoten, tetap satu baris',
    ulang.ok && ulang.json.idempoten === true
    && ulang.json.registrasi_id === lengkap.json.registrasi_id
    && hitung('SELECT COUNT(*) c FROM registrasi WHERE klien_id=?', lamaId) === 1);

  // Dokumen usulan wajib: lengkap tanpa dokumen = rollback penuh.
  const tanpaDok = await api(sv.base, reg.cookie, 'POST', '/api/registrasi/wizard-atomik', {
    kunci_idempoten: 'uji-v301-tanpa-dokumen',
    registrasi: { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Samaran', tgl_diterima: hariIni },
    klien_id: lama2Id, penjamin_id: pjLama2Id,
    layanan: { jenis_layanan: 'Litmas PB', pemohon: 'Lapas Samaran', tgl_mulai: hariIni },
    penunjukan: { pk_id: pk.id, jenis_tugas: 'Laksanakan Litmas PB' },
  });
  cek('dokumen usulan wajib ditegakkan server + rollback nol baris',
    tanpaDok.status === 400 && /Dokumen usulan wajib/.test(tanpaDok.teks)
    && hitung('SELECT COUNT(*) c FROM registrasi WHERE klien_id=?', lama2Id) === 0,
    `${tanpaDok.status} ${tanpaDok.teks.slice(0, 200)}`);

  // (c) Klien baru ditinggal di tengah: tersimpan + antrean ada.
  const klienBaru = await api(sv.base, reg.cookie, 'POST', '/api/klien',
    { nama: 'Klien Baru Samaran 301', kategori: 'Dewasa', jenis_kelamin: 'L',
      nik: '3171000000000301', jenis_penyerahan: 'LITMAS', lokasi_serah_terima: 'Bapas Induk' });
  cek('(c) klien baru tersimpan', klienBaru.ok && klienBaru.json.id,
    `${klienBaru.status} ${klienBaru.teks.slice(0, 200)}`);
  const antreanBaru = await api(sv.base, reg.cookie, 'POST', '/api/registrasi',
    { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Samaran',
      tgl_diterima: hariIni, klien_id: klienBaru.json.id, kunci_idempoten: 'uji-v301-baru' });
  const daftarBaru = await api(sv.base, reg.cookie, 'GET',
    '/api/registrasi?q=' + encodeURIComponent('Klien Baru Samaran 301'));
  const rowsBaru = Array.isArray(daftarBaru.json) ? daftarBaru.json : ((daftarBaru.json && daftarBaru.json.rows) || []);
  cek('(c) antrean klien baru ada dan bisa dilanjutkan',
    antreanBaru.ok && rowsBaru.some(r => Number(r.id) === Number(antreanBaru.json.id)
      && r.tahap !== 'SELESAI'),
    JSON.stringify(rowsBaru.map(r => [r.id, r.tahap])));

  // (d) Penjamin baru untuk klien lama ditinggal: tetap tersimpan.
  const pjBaru = await api(sv.base, reg.cookie, 'POST', `/api/klien/${lama2Id}/penjamin`,
    { nama: 'Penjamin Baru Samaran 301', hubungan: 'Ibu', no_telp: '08120000302' });
  cek('(d) penjamin baru klien lama tersimpan', pjBaru.ok && pjBaru.json.id,
    `${pjBaru.status} ${pjBaru.teks.slice(0, 200)}`);
  const antreanLama2 = await api(sv.base, reg.cookie, 'POST', '/api/registrasi',
    { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Samaran',
      tgl_diterima: hariIni, klien_id: lama2Id, kunci_idempoten: 'uji-v301-lama2' });
  cek('(d) antrean menyusul penjamin baru, penjamin baru aktif',
    antreanLama2.ok
    && baca(d => d.prepare('SELECT status FROM penjamin WHERE id=?').get(pjBaru.json.id).status) === 'Aktif'
    && hitung('SELECT COUNT(*) c FROM registrasi WHERE klien_id=?', lama2Id) === 1);

  // (e) Hak akses server: PK tidak bisa registrasi.
  const pkReg = await api(sv.base, pk.cookie, 'POST', '/api/registrasi',
    { jenis_masuk: 'PERMINTAAN_LITMAS', klien_id: lamaId });
  const pkAtomik = await api(sv.base, pk.cookie, 'POST', '/api/registrasi/wizard-atomik', payloadLengkap);
  const pkPj = await api(sv.base, pk.cookie, 'POST', `/api/klien/${lamaId}/penjamin`,
    { nama: 'Penjamin PK 301', hubungan: 'Istri' });
  cek('(e) PK ditolak server: registrasi + wizard-atomik + penjamin 403',
    pkReg.status === 403 && pkAtomik.status === 403 && pkPj.status === 403,
    `${pkReg.status}/${pkAtomik.status}/${pkPj.status}`);

  // Beranda/antrean: hanya baris nyata (1 selesai + 2 antrean).
  const dash = await api(sv.base, reg.cookie, 'GET', '/api/dashboard');
  const antreanDash = (dash.json && dash.json.antreanRegistrasi) || [];
  const totalAntreanDash = antreanDash.reduce((s, x) => s + (x.jumlah || 0), 0);
  // Antrean Beranda hanya yang berjalan: 1 klien baru +
  // 1 penjamin baru; registrasi lama+lama yang SELESAI dan
  // percobaan parsial yang ditolak tidak terhitung.
  cek('hitungan Beranda tanpa antrean hantu (hanya antrean berjalan nyata)',
    dash.ok && totalAntreanDash === 2
    && antreanDash.every(x => x.tahap !== 'SELESAI' && x.tahap !== 'DITERIMA'),
    `dash=${totalAntreanDash} ${JSON.stringify(antreanDash)}`);
  // (f) Kepala mereset 2FA Admin TU yang terkunci (v3.01).
  const admin = await login(sv.base, 'admin', 'admin123');
  const kepala = await login(sv.base, 'kepala', 'kepala123');
  cek('(f) login Admin TU + Kepala sandbox', admin.ok && kepala.ok && admin.id && kepala.id);
  const db2fa = new DatabaseSync(dbPath);
  const aktifkan2fa = (uid) => db2fa.prepare(
    `INSERT OR REPLACE INTO user_2fa (user_id, rahasia, aktif, kode_cadangan_hash)
     VALUES (?, 'RAHASIA-SAMARAN-301', 1, '[]')`).run(uid);
  aktifkan2fa(admin.id); aktifkan2fa(pk.id); aktifkan2fa(kepala.id);
  db2fa.close();
  const ada2fa = (uid) => hitung(
    'SELECT COUNT(*) c FROM user_2fa WHERE user_id=? AND aktif=1', uid) === 1;
  const kepalaResetPk = await api(sv.base, kepala.cookie, 'POST',
    `/api/users/${pk.id}/reset-2fa`);
  cek('(f) Kepala tidak bisa reset 2FA user bukan Admin TU (403, baris utuh)',
    kepalaResetPk.status === 403 && ada2fa(pk.id),
    `${kepalaResetPk.status} ${kepalaResetPk.teks.slice(0, 160)}`);
  const kepalaResetDiri = await api(sv.base, kepala.cookie, 'POST',
    `/api/users/${kepala.id}/reset-2fa`);
  cek('(f) Kepala tidak bisa reset 2FA dirinya sendiri (403, baris utuh)',
    kepalaResetDiri.status === 403 && ada2fa(kepala.id));
  const pkResetAdmin = await api(sv.base, pk.cookie, 'POST',
    `/api/users/${admin.id}/reset-2fa`);
  cek('(f) PK tidak bisa reset 2FA siapa pun (403, baris utuh)',
    pkResetAdmin.status === 403 && ada2fa(admin.id));
  const kepalaKelola = [
    await api(sv.base, kepala.cookie, 'POST', '/api/users',
      { username: 'uji301', nama: 'Uji 301', peran: 'PK', password: 'uji301x' }),
    await api(sv.base, kepala.cookie, 'PUT', `/api/users/${pk.id}`, { nama: 'Diubah Kepala' }),
    await api(sv.base, kepala.cookie, 'POST', `/api/users/${admin.id}/reset-password`,
      { password: 'baru301x' }),
    await api(sv.base, kepala.cookie, 'PUT', `/api/users/${pk.id}/peran-tambahan`,
      { peran_tambahan: [] }),
  ];
  cek('(f) Kepala tetap tidak bisa kelola user/hak akses lain (semua 403)',
    kepalaKelola.every(r => r.status === 403),
    kepalaKelola.map(r => r.status).join('/'));
  const kepalaResetAdmin = await api(sv.base, kepala.cookie, 'POST',
    `/api/users/${admin.id}/reset-2fa`);
  cek('(f) Kepala reset 2FA Admin TU berhasil, baris 2FA hilang',
    kepalaResetAdmin.ok && kepalaResetAdmin.json.sebelumnya_aktif === true
    && !ada2fa(admin.id),
    `${kepalaResetAdmin.status} ${kepalaResetAdmin.teks.slice(0, 160)}`);
  const adminMasukLagi = await login(sv.base, 'admin', 'admin123');
  cek('(f) Admin TU sesudah direset Kepala login password saja (tanpa 2FA)',
    adminMasukLagi.ok && !(adminMasukLagi.body && adminMasukLagi.body.perlu_2fa));
  const adminResetPk = await api(sv.base, adminMasukLagi.cookie, 'POST',
    `/api/users/${pk.id}/reset-2fa`);
  cek('(f) Admin TU tetap bisa reset 2FA user lain',
    adminResetPk.ok && !ada2fa(pk.id));
  const db2fa2 = new DatabaseSync(dbPath);
  db2fa2.prepare(`INSERT OR REPLACE INTO user_2fa
    (user_id, rahasia, aktif, kode_cadangan_hash)
    VALUES (?, 'RAHASIA-SAMARAN-301', 1, '[]')`).run(admin.id);
  db2fa2.close();
  const adminResetDiri = await api(sv.base, adminMasukLagi.cookie, 'POST',
    `/api/users/${admin.id}/reset-2fa`);
  cek('(f) Admin TU tidak bisa reset 2FA dirinya sendiri (403, baris utuh)',
    adminResetDiri.status === 403 && ada2fa(admin.id));
  const audit2fa = baca(d => d.prepare(
    `SELECT user_peran, detail FROM audit_log
     WHERE detail LIKE '%Verifikasi 2 langkah user direset%'`).all());
  cek('(f) audit reset 2FA tercatat pelaku Kepala + Admin, tanpa rahasia',
    audit2fa.some(r => r.user_peran === 'KEPALA')
    && audit2fa.some(r => r.user_peran === 'ADMIN_TU')
    && audit2fa.every(r => !String(r.detail).includes('RAHASIA-SAMARAN')),
    JSON.stringify(audit2fa));
} finally {
  await sv.berhenti();
}

console.log(`\nHasil v3.01: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
