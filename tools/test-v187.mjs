// Uji v1.87 — Audit Log admin (Fayhsa 17 Des 2026): tracing
// perubahan semua user khusus ADMIN_TU (mutasi sukses terpusat +
// login/logout, nilai sensitif tidak masuk log, filter +
// pagination + ekspor CSV), plus kartu statistik Kategori
// Klien/Penjamin/Jenis Layanan menu Registrasi dihapus dengan
// filter dropdown tetap jalan. Tanpa Playwright: statis +
// server sandbox + migrasi DB lama.
// Jalankan dari root salinan uji: node tools/test-v187.mjs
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
const skema = readFileSync('db/schema.sql', 'utf8');
const tidur = (ms) => new Promise(r => setTimeout(r, ms));

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.08';"));
cek('definisi v1.87 di AGENTS.md sesudah v1.86, sebelum Sebelum push',
  agents.indexOf('## Definisi v1.87') > agents.indexOf('## Definisi v1.86')
  && agents.indexOf('## Definisi v1.87') < agents.indexOf('## Sebelum push')
  && agents.includes('Audit Log Admin + Hapus Kartu Statistik Registrasi'));

console.log('== Statis: menu + gerbang + pencatatan ==');
cek('menu Audit Log grup Administrasi hanya ADMIN_TU',
  app.includes("['audit-log', 'Audit Log', 'doc', 'Administrasi', ['ADMIN_TU']]"));
cek('hash #/audit-log dikenal + gerbang luar hak ke Beranda',
  app.includes("'admin-fonnte','arsip','audit-log'")
  && app.includes("'users', 'hak-akses', 'fungsi', 'admin-fonnte', 'arsip', 'audit-log'"));
cek('rute renderAuditLog + skeleton seragam',
  app.includes("if (view === 'audit-log') { setPage('Audit Log'")
  && app.includes('v.innerHTML = skeleton(3); await renderAuditLog(v);'));
cek('halaman: kartu + filter + tabel + pagination + ekspor preview + cetak tabel',
  app.includes('async function renderAuditLog(v)')
  && app.includes('User Aktif') && app.includes('Total Catatan')
  && app.includes('Semua user') && app.includes('Semua modul') && app.includes('Semua aksi')
  && app.includes('<th>Waktu</th><th>User</th><th>Aksi</th><th>Modul</th><th>Entitas</th><th>Detail</th>')
  && app.includes("tombolPreviewHTML(urlEkspor, 'Ekspor CSV'")
  && app.includes("cetakDariElemen('auditTabel', 'Audit Log')")
  && app.includes('function auditDetail(id)'));
cek('server: tabel + migrasi idempoten + schema.sql',
  srv.includes('function migrateV187()') && srv.includes('CREATE TABLE IF NOT EXISTS audit_log')
  && skema.includes('CREATE TABLE IF NOT EXISTS audit_log')
  && skema.includes('idx_audit_log_waktu'));
cek('server: middleware mutasi saja, login/logout eksplisit, GET tidak dicatat',
  srv.includes("!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)")
  && srv.includes("req.path === '/api/login' || req.path === '/api/logout'")
  && srv.includes("aksi: 'Login Gagal'") && srv.includes("aksi: 'Login'")
  && srv.includes("aksi: 'Logout'"));
cek('server: endpoint khusus ADMIN_TU + filter/pagination/ekspor',
  srv.includes("app.get('/api/audit-log', requireAuth, requireRoles('ADMIN_TU')")
  && srv.includes("app.get('/api/audit-log/ekspor', requireAuth, requireRoles('ADMIN_TU')")
  && srv.includes('function saringAuditV187(req)')
  && srv.includes('Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50))'));
cek('server: field sensitif disaring dari detail',
  srv.includes('AUDIT_FIELD_SENSITIF_V187')
  && /password\|passwd\|token\|secret/.test(srv)
  && srv.includes('Password diganti (nilai tidak dicatat)')
  && srv.includes('Pengaturan/token diperbarui (nilai tidak dicatat)'));
cek('kartu statistik Registrasi hilang, filter dropdown tetap',
  !app.includes('function regStatistikHTML') && !app.includes('id="regStatistik"')
  && !app.includes('regFilterStatistik')
  && app.includes('id="regFilterKategori"') && app.includes('id="regFilterPenjamin"')
  && app.includes('id="regFilterLayanan"')
  && app.includes('REGF.kategori=this.value; renderRegistrasiTable()')
  && app.includes('Cari klien / no registrasi / penjamin / layanan…'));

// ---------- server sandbox ----------
console.log('== Server sandbox: pencatatan + gerbang + filter ==');
const akar = process.cwd();
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v187-'));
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
  const port = 33187 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v187', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* csv/html */ }
  return { ok: r.ok, status: r.status, json, teks,
    disposition: r.headers.get('content-disposition') || '' };
}
const dir = buatSandbox();
let sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  const kasubsiReg = await login(sv.base, 'kasubsi_reg', 'reg123');
  const kepala = await login(sv.base, 'kepala', 'kepala123');
  const fay = await login(sv.base, 'fayhsa', 'fayhsa123');
  cek('login peran uji', admin.ok && kasubsiReg.ok && kepala.ok && fay.ok);

  // Mutasi user 1 (Kasubsi Registrasi): buat klien ber-NIK + HP.
  const klien = await api(sv.base, kasubsiReg.cookie, 'POST', '/api/klien',
    { nama: 'Klien Audit 187', kategori: 'Dewasa',
      nik: '3173010101900187', no_hp: '08130000187' });
  cek('mutasi kasubsi buat klien berhasil', klien.ok && klien.json && klien.json.id,
    JSON.stringify(klien.json).slice(0, 200));
  // Mutasi user 2 (Admin TU): buat user ber-password + NIP.
  const userBaru = await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'pk_audit187', password: 'rahasia187', nama: 'PK Audit 187',
      peran: 'PK', seksi: 'BKD', nip: '199001012020011187', jabatan_fungsional: 'PK_PERTAMA' });
  cek('mutasi admin buat user berhasil', userBaru.ok, JSON.stringify(userBaru.json).slice(0, 200));
  // Token Fonnte + profil kontak (nilai sensitif).
  const token = await api(sv.base, admin.cookie, 'PUT', '/api/admin-fonnte/token',
    { token: 'TOKEN-RAHASIA-187-XYZ' });
  cek('simpan token fonnte berhasil', token.ok, JSON.stringify(token.json).slice(0, 200));
  const profil = await api(sv.base, admin.cookie, 'PUT', '/api/profil',
    { no_telp: '08129999187' });
  cek('ubah profil kontak berhasil', profil.ok, JSON.stringify(profil.json).slice(0, 200));
  // Login gagal (password salah) + logout kasubsi.
  const gagalLogin = await fetch(sv.base + '/api/login', { method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'salah-total-187' }) });
  cek('login gagal ditolak 401', gagalLogin.status === 401);
  const keluar = await api(sv.base, kasubsiReg.cookie, 'POST', '/api/logout', {});
  cek('logout kasubsi berhasil', keluar.ok);
  await tidur(300); // pencatatan saat respons selesai

  const semua = await api(sv.base, admin.cookie, 'GET', '/api/audit-log?limit=100');
  cek('admin bisa baca audit log', semua.ok && semua.json && Array.isArray(semua.json.rows),
    JSON.stringify(semua.json).slice(0, 200));
  const rows = (semua.json && semua.json.rows) || [];
  const cari = (fn) => rows.find(fn);
  cek('login tercatat (admin + kasubsi)',
    !!cari(r => r.aksi === 'Login' && Number(r.user_id) === Number(admin.id))
    && !!cari(r => r.aksi === 'Login' && Number(r.user_id) === Number(kasubsiReg.id)));
  cek('login gagal tercatat tanpa password',
    !!cari(r => r.aksi === 'Login Gagal')
    && !JSON.stringify(rows).includes('salah-total-187'));
  cek('logout tercatat', !!cari(r => r.aksi === 'Logout'
    && Number(r.user_id) === Number(kasubsiReg.id)));
  const barisKlien = cari(r => r.modul === 'Klien' && r.aksi === 'Buat');
  cek('mutasi kasubsi tercatat: user + modul + aksi + entitas benar',
    !!barisKlien && Number(barisKlien.user_id) === Number(kasubsiReg.id)
    && barisKlien.user_peran === 'KASUBSI_REGISTRASI'
    && String(barisKlien.entitas_label || '').includes('Klien Audit 187'),
    JSON.stringify(barisKlien));
  const barisUser = cari(r => r.modul === 'User' && r.aksi === 'Buat');
  cek('mutasi admin tercatat: user + modul + entitas benar',
    !!barisUser && Number(barisUser.user_id) === Number(admin.id)
    && String(barisUser.entitas_label || '').includes('PK Audit 187'),
    JSON.stringify(barisUser));
  cek('token tercatat kejadiannya saja',
    !!cari(r => r.aksi === 'Ubah Token' && String(r.detail || '').includes('nilai tidak dicatat')));
  const gabungan = JSON.stringify(rows);
  cek('nilai sensitif tidak muncul di log (NIK/HP/password/NIP/token)',
    !gabungan.includes('3173010101900187') && !gabungan.includes('08130000187')
    && !gabungan.includes('rahasia187') && !gabungan.includes('199001012020011187')
    && !gabungan.includes('TOKEN-RAHASIA-187-XYZ') && !gabungan.includes('08129999187')
    && !gabungan.includes('628129999187'));
  cek('ringkasan kartu terisi',
    semua.json.ringkasan.hari_ini >= rows.length - 0
    && semua.json.ringkasan.total_semua >= rows.length
    && semua.json.ringkasan.user_aktif_7hari >= 2,
    JSON.stringify(semua.json.ringkasan));
  cek('opsi filter user/modul/aksi dari log',
    semua.json.opsi.users.some(u => Number(u.id) === Number(kasubsiReg.id))
    && semua.json.opsi.modul.includes('Klien')
    && semua.json.opsi.aksi.includes('Login'));

  // Gerbang peran lain.
  for (const [nama, u] of [['Kepala', kepala], ['PK', fay]]) {
    const g = await api(sv.base, u.cookie, 'GET', '/api/audit-log');
    cek(`${nama} ditolak audit log (403)`, g.status === 403, `status=${g.status}`);
    const e = await api(sv.base, u.cookie, 'GET', '/api/audit-log/ekspor');
    cek(`${nama} ditolak ekspor audit (403)`, e.status === 403, `status=${e.status}`);
  }

  // Filter + pagination.
  const fUser = await api(sv.base, admin.cookie, 'GET',
    `/api/audit-log?user_id=${kasubsiReg.id}&limit=100`);
  cek('filter user benar', fUser.ok && fUser.json.rows.length > 0
    && fUser.json.rows.every(r => Number(r.user_id) === Number(kasubsiReg.id)));
  const fModul = await api(sv.base, admin.cookie, 'GET', '/api/audit-log?modul=Klien&aksi=Buat');
  cek('filter modul + aksi benar', fModul.ok && fModul.json.total >= 1
    && fModul.json.rows.every(r => r.modul === 'Klien' && r.aksi === 'Buat'));
  const fCari = await api(sv.base, admin.cookie, 'GET',
    '/api/audit-log?q=' + encodeURIComponent('Klien Audit 187'));
  cek('pencarian teks menemukan entitas', fCari.ok && fCari.json.total >= 1
    && fCari.json.rows.every(r => JSON.stringify(r).includes('Klien Audit 187')));
  const hariIni = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
  const fTgl = await api(sv.base, admin.cookie, 'GET',
    `/api/audit-log?dari=${hariIni}&sampai=${hariIni}&limit=100`);
  cek('filter rentang tanggal hari ini', fTgl.ok && fTgl.json.total >= rows.length,
    `total=${fTgl.json && fTgl.json.total}`);
  const fLama = await api(sv.base, admin.cookie, 'GET',
    '/api/audit-log?dari=2020-01-01&sampai=2020-01-02');
  cek('filter tanggal lama kosong', fLama.ok && fLama.json.total === 0);
  const fGalat = await api(sv.base, admin.cookie, 'GET',
    '/api/audit-log?dari=2026-12-31&sampai=2026-01-01');
  cek('rentang tanggal terbalik ditolak 400', fGalat.status === 400);
  const hal1 = await api(sv.base, admin.cookie, 'GET', '/api/audit-log?limit=2&page=1');
  const hal2 = await api(sv.base, admin.cookie, 'GET', '/api/audit-log?limit=2&page=2');
  cek('pagination benar + tidak tumpang tindih',
    hal1.json.rows.length === 2 && hal2.json.rows.length === 2
    && hal1.json.totalPages >= 2
    && !hal1.json.rows.some(a => hal2.json.rows.some(b => b.id === a.id)));
  const batas = await api(sv.base, admin.cookie, 'GET', '/api/audit-log?limit=9999');
  cek('limit dibatasi maks 100', batas.ok && batas.json.limit === 100);

  // Ekspor CSV admin.
  const ekspor = await api(sv.base, admin.cookie, 'GET', '/api/audit-log/ekspor?modul=Klien');
  cek('ekspor CSV admin: header + isi + nama file rapi',
    ekspor.ok && ekspor.teks.includes('"Waktu","User","Peran","Aksi","Modul","Entitas","Detail"')
    && ekspor.teks.includes('Klien Audit 187')
    && /Audit Log - \d{4}-\d{2}-\d{2}\.csv/.test(ekspor.disposition),
    ekspor.disposition);
  cek('ekspor CSV tanpa nilai sensitif',
    !ekspor.teks.includes('3173010101900187') && !ekspor.teks.includes('08130000187'));

  // Penjamin ber-KTP/KK/HP: nilai sensitif tidak masuk log.
  const kasubsiLagi = await login(sv.base, 'kasubsi_reg', 'reg123');
  const penjamin = await api(sv.base, kasubsiLagi.cookie, 'POST',
    `/api/klien/${klien.json.id}/penjamin`,
    { nama: 'Penjamin Audit 187', hubungan: 'Istri', no_telp: '08131111187',
      no_ktp: '3173010101901187', no_kk: '3173010101902187' });
  await tidur(300);
  const fPenjamin = await api(sv.base, admin.cookie, 'GET',
    '/api/audit-log?modul=Penjamin&limit=100');
  cek('penjamin tercatat modul Penjamin tanpa KTP/KK/HP',
    penjamin.ok && fPenjamin.json.rows.length >= 1
    && !JSON.stringify(fPenjamin.json.rows).includes('3173010101901187')
    && !JSON.stringify(fPenjamin.json.rows).includes('3173010101902187')
    && !JSON.stringify(fPenjamin.json.rows).includes('08131111187'),
    JSON.stringify(fPenjamin.json && fPenjamin.json.rows).slice(0, 250));

  // GET + mutasi gagal tidak tercatat.
  const totalSebelum = (await api(sv.base, admin.cookie, 'GET', '/api/audit-log?limit=1')).json.total;
  await api(sv.base, admin.cookie, 'GET', '/api/klien');
  await api(sv.base, admin.cookie, 'GET', '/api/dashboard');
  const mutasiGagal = await api(sv.base, admin.cookie, 'POST', '/api/klien', { nama: '' });
  await tidur(300);
  const totalSesudah = (await api(sv.base, admin.cookie, 'GET', '/api/audit-log?limit=1')).json.total;
  cek('GET + mutasi gagal tidak tercatat',
    mutasiGagal.status >= 400 && totalSesudah === totalSebelum,
    `sebelum=${totalSebelum} sesudah=${totalSesudah} statusGagal=${mutasiGagal.status}`);

  // Arsip + pulih tercatat dengan aksi khusus.
  const arsip = await api(sv.base, admin.cookie, 'POST',
    `/api/arsip/klien/${klien.json.id}`, { alasan: 'uji audit 187' });
  const pulih = await api(sv.base, admin.cookie, 'POST',
    `/api/arsip/klien/${klien.json.id}/pulihkan`, {});
  await tidur(300);
  const fArsip = await api(sv.base, admin.cookie, 'GET',
    '/api/audit-log?modul=' + encodeURIComponent('Arsip Data') + '&limit=100');
  cek('arsip + pulih tercatat aksi Arsipkan/Pulihkan',
    arsip.ok && pulih.ok
    && fArsip.json.rows.some(r => r.aksi === 'Arsipkan')
    && fArsip.json.rows.some(r => r.aksi === 'Pulihkan'),
    JSON.stringify(fArsip.json && fArsip.json.rows).slice(0, 250));
} finally { await sv.berhenti(); }

// Migrasi DB lama: tabel audit_log belum ada (pra-v1.87), data
// user lama utuh, tabel dibuat saat start, start ulang idempoten.
console.log('== Migrasi DB lama + audit gagal tidak menggagalkan ==');
{
  const dbLama = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const jmlUser = dbLama.prepare('SELECT COUNT(*) c FROM users').get().c;
  dbLama.exec('DROP TABLE IF EXISTS audit_log');
  dbLama.close();
  sv = await jalankanServer(dir);
  try {
    const admin2 = await login(sv.base, 'admin', 'admin123');
    await tidur(300);
    const log = await api(sv.base, admin2.cookie, 'GET', '/api/audit-log?limit=100');
    cek('upgrade DB lama: audit_log dibuat, data user utuh, login tercatat',
      admin2.ok && log.ok && log.json.rows.some(r => r.aksi === 'Login')
      && jmlUser >= 5, `user=${jmlUser} total=${log.json && log.json.total}`);
  } finally { await sv.berhenti(); }
  sv = await jalankanServer(dir);
  try {
    const admin3 = await login(sv.base, 'admin', 'admin123');
    const log3 = await api(sv.base, admin3.cookie, 'GET', '/api/audit-log?limit=1');
    cek('start ulang idempoten (migrasi tidak dobel/rusak)',
      admin3.ok && log3.ok && log3.json.total >= 1);
    // Audit gagal (tabel hilang di tengah jalan) tidak boleh
    // menggagalkan mutasi utama.
    const dbRusak = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
    dbRusak.exec('DROP TABLE IF EXISTS audit_log');
    dbRusak.close();
    const kasubsi2 = await login(sv.base, 'kasubsi_reg', 'reg123');
    const mutasi = await api(sv.base, kasubsi2.cookie, 'POST', '/api/klien',
      { nama: 'Klien Tanpa Audit 187', kategori: 'Dewasa' });
    cek('audit gagal tidak menggagalkan mutasi utama',
      kasubsi2.ok && mutasi.ok && mutasi.json && mutasi.json.id,
      `status=${mutasi.status}`);
  } finally { await sv.berhenti(); }
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
