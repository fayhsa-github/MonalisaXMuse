// Uji v1.32 — Ruang Admin Fonnte (menu grup Administrasi).
// Jalankan dari root salinan uji:  node tools/test-v132.mjs
// Semua panggilan Fonnte di-mock (NODE_ENV=test + FONNTE_MOCK_MODE);
// TIDAK ada panggilan keluar sungguhan dan TIDAK ada token asli
// (token di sini token uji karangan). Server uji jalan di sandbox
// sementara (salinan kode + DB segar, dan salinan DB terintegrasi
// untuk uji migrasi + angka dashboard) — DB utama tidak disentuh.
// Keluar 0 bila semua cek lulus, 1 bila ada yang gagal.
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, rmSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const fonnte = require('../lib/fonnte.js');
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${info}`); }
}
function nodeCheck(p) { try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); return true; } catch { return false; } }
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const TOKEN_ENV = 'token-env-uji-1234';
const TOKEN_ADMIN = 'token-admin-uji-9876';

console.log('== Sintaks ==');
cek('node --check server.js', nodeCheck('server.js'));
cek('node --check public/app.js', nodeCheck('public/app.js'));
cek('node --check lib/fonnte.js', nodeCheck('lib/fonnte.js'));

// ---------- Unit: samarkan token ----------
console.log('== Unit: samarkanToken ==');
cek('tersamar = •••• + 4 terakhir', fonnte.samarkanToken(TOKEN_ADMIN) === '••••9876');
cek('token pendek tidak ditampilkan ujungnya', fonnte.samarkanToken('abc123') === '••••');
cek('kosong -> null', fonnte.samarkanToken('') === null && fonnte.samarkanToken(null) === null);

// ---------- Unit: status perangkat (daftar-putih, tanpa bocor) ----------
console.log('== Unit: statusPerangkat ==');
let panggilanKeluar = 0;
const fetchStub = async () => { panggilanKeluar++; return { ok: true, json: async () => ({ status: true }) }; };
const stTanpaToken = await fonnte.statusPerangkat({ token: '', fetchImpl: fetchStub });
cek('tanpa token: belumAktif + 0 panggilan keluar', stTanpaToken.belumAktif === true && panggilanKeluar === 0);
const stSukses = await fonnte.statusPerangkat({
  token: TOKEN_ADMIN,
  fetchImpl: async (url, opts) => {
    cek('status: POST api.fonnte.com/device + Authorization token',
      url === 'https://api.fonnte.com/device' && opts.method === 'POST' && opts.headers.Authorization === TOKEN_ADMIN);
    return { ok: true, json: async () => ({
      device: '6281234567890', device_status: 'connect', expired: '18 November 2029',
      messages: 16785, name: 'Perangkat Bapas', package: 'Reguler', quota: '78',
      status: true, token: TOKEN_ADMIN, // field liar: TIDAK boleh diteruskan
    }) };
  },
});
cek('status sukses: terhubung + kuota + paket terbaca',
  stSukses.ok && stSukses.terhubung && stSukses.kuota === 78 && stSukses.paket === 'Reguler'
  && stSukses.perangkat === '6281234567890' && stSukses.totalPesan === 16785, JSON.stringify(stSukses));
cek('status sukses: token TIDAK ikut hasil', !JSON.stringify(stSukses).includes(TOKEN_ADMIN));
const stTokenSalah = await fonnte.statusPerangkat({
  token: TOKEN_ADMIN,
  fetchImpl: async () => ({ ok: true, json: async () => ({ reason: 'token invalid', status: false }) }),
});
cek('token salah: pesan ramah, alasan mentah tidak diteruskan',
  !stTokenSalah.ok && stTokenSalah.pesan.includes('Token tidak dikenali') && !stTokenSalah.pesan.includes('token invalid'));
const kirimEcho = await fonnte.kirimFonnte({
  target: '081234567890', message: 'uji', token: TOKEN_ADMIN,
  fetchImpl: async () => ({ ok: false, status: 400, json: async () => ({ status: false, reason: 'gagal ' + TOKEN_ADMIN }) }),
});
cek('respons kirim yang menggemakan token dibersihkan sebelum disimpan',
  !!kirimEcho.respons && !kirimEcho.respons.includes(TOKEN_ADMIN), kirimEcho.respons);
// Regresi temuan minor 1: token melintasi batas potong 500 char —
// redaksi harus SEBELUM slice, sisa parsial token tidak boleh tersimpan.
const kirimBatas = await fonnte.kirimFonnte({
  target: '081234567890', message: 'uji', token: TOKEN_ADMIN,
  fetchImpl: async () => ({ ok: false, status: 400, json: async () => ({ status: false, reason: 'x'.repeat(465) + TOKEN_ADMIN + 'y'.repeat(50) }) }),
});
cek('token di batas 500 char: tidak ada sisa parsial token di respons',
  !!kirimBatas.respons && kirimBatas.respons.length <= 500
  && !kirimBatas.respons.includes(TOKEN_ADMIN) && !kirimBatas.respons.includes(TOKEN_ADMIN.slice(0, 9)),
  kirimBatas.respons && kirimBatas.respons.slice(-40));
const kirimIdEcho = await fonnte.kirimFonnte({
  target: '081234567890', message: 'uji', token: TOKEN_ADMIN,
  fetchImpl: async () => ({ ok: true, json: async () => ({ status: true, id: 'id-' + TOKEN_ADMIN }) }),
});
cek('fonnteId yang menggemakan token diredaksi',
  kirimIdEcho.ok && !!kirimIdEcho.fonnteId && !kirimIdEcho.fonnteId.includes(TOKEN_ADMIN)
  && kirimIdEcho.fonnteId.includes('••••'), kirimIdEcho.fonnteId);
// Regresi temuan minor 2: field daftar-putih status berisi token.
const stFieldToken = await fonnte.statusPerangkat({
  token: TOKEN_ADMIN,
  fetchImpl: async () => ({ ok: true, json: async () => ({
    device: '6281234567890' + TOKEN_ADMIN, device_status: 'connect',
    expired: '18 November 2029', messages: 10, name: 'Perangkat ' + TOKEN_ADMIN + ' Bapas',
    package: 'Reguler', quota: '5', status: true,
  }) }),
});
cek('field status berisi token diredaksi tanpa merusak field normal',
  stFieldToken.ok && !JSON.stringify(stFieldToken).includes(TOKEN_ADMIN)
  && stFieldToken.namaPerangkat === 'Perangkat •••• Bapas'
  && stFieldToken.perangkat === '6281234567890••••'
  && stFieldToken.paket === 'Reguler' && stFieldToken.kedaluwarsa === '18 November 2029',
  JSON.stringify(stFieldToken));

// ---------- Statis: menu, endpoint, UI ----------
console.log('== Statis: menu & endpoint v1.32 ==');
const srv = readFileSync('server.js', 'utf8');
const app = readFileSync('public/app.js', 'utf8');
const lib = readFileSync('lib/fonnte.js', 'utf8');
cek('menu Admin Fonnte grup Administrasi (KEPALA+ADMIN_TU)',
  app.includes("['admin-fonnte', 'Admin Fonnte', 'shield', 'Administrasi', ['KEPALA', 'ADMIN_TU']]"));
cek('route show admin-fonnte', app.includes("view === 'admin-fonnte'") && app.includes('renderAdminFonnte'));
for (const ep of ["app.get('/api/admin-fonnte'", "app.put('/api/admin-fonnte/token'",
  "app.delete('/api/admin-fonnte/token'", "app.get('/api/admin-fonnte/status'",
  "app.post('/api/admin-fonnte/uji'", "app.get('/api/admin-fonnte/log'",
  "app.post('/api/admin-fonnte/log/:id/kirim-ulang'"]) {
  cek(`endpoint ${ep}`, srv.includes(ep));
}
cek('endpoint get-devices TIDAK dipakai (responsnya memuat token)', !srv.includes('get-devices') && !lib.includes("fetch('https://api.fonnte.com/get-devices'") && !lib.includes('api.fonnte.com/get-devices\','));
cek('UI: token tersamar + pesan uji + log + riwayat',
  app.includes('Token Perangkat') && app.includes('Kirim Pesan Uji')
  && app.includes('Log Pengiriman') && app.includes('Riwayat Perubahan Token'));
cek('UI tanpa detail internal (.env/SQLite tidak tampil)', !/\.env|SQLite/.test(app.slice(app.indexOf('Admin Fonnte v1.32'), app.indexOf('Manajemen User ----------'))));

// ---------- Sandbox server ----------
const akar = process.cwd();
function buatSandbox(dbSumber) {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v132-'));
  cpSync(path.join(akar, 'server.js'), path.join(dir, 'server.js'));
  cpSync(path.join(akar, 'lib'), path.join(dir, 'lib'), { recursive: true });
  cpSync(path.join(akar, 'db'), path.join(dir, 'db'), { recursive: true });
  cpSync(path.join(akar, 'public'), path.join(dir, 'public'), { recursive: true });
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  if (dbSumber) cpSync(dbSumber, path.join(dir, 'data', 'monalisa.db'));
  return dir;
}
let portBerikut = 32132 + Math.floor(Math.random() * 400);
async function jalankanServer(dir, envTambahan) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v132', NODE_ENV: 'test', ...envTambahan };
  if (!('FONNTE_TOKEN' in envTambahan)) delete env.FONNTE_TOKEN;
  if (!('FONNTE_MOCK_MODE' in envTambahan)) delete env.FONNTE_MOCK_MODE;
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
    base, anak, keluaran: () => keluaran,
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
function bacaDb(dir) {
  const { DatabaseSync } = require('node:sqlite');
  return new DatabaseSync(path.join(dir, 'data', 'monalisa.db'), { readOnly: true });
}

const sandbox = buatSandbox(null);
try {
  // ---------- Fase A: token .env + mock sukses — gerbang peran ----------
  console.log('== Fase A: token .env, gerbang peran, simpan token admin ==');
  let sv = await jalankanServer(sandbox, { FONNTE_TOKEN: TOKEN_ENV, FONNTE_MOCK_MODE: 'sukses' });
  const admin = await login(sv.base, 'admin', 'admin123');
  const kepala = await login(sv.base, 'kepala', 'kepala123');
  cek('login admin + kepala sandbox', admin.ok && kepala.ok);

  const ringkasEnv = await api(sv.base, admin.cookie, 'GET', '/api/admin-fonnte');
  cek('admin: sumber token env + tersamar ••••1234',
    ringkasEnv.ok && ringkasEnv.json.token.sumber === 'env' && ringkasEnv.json.token.tersamar === '••••1234'
    && ringkasEnv.json.boleh_kelola === true, JSON.stringify(ringkasEnv.json));
  cek('admin: token utuh TIDAK ada di respons', !ringkasEnv.teks.includes(TOKEN_ENV));

  const ringkasKepala = await api(sv.base, kepala.cookie, 'GET', '/api/admin-fonnte');
  cek('kepala: boleh lihat, tidak boleh kelola',
    ringkasKepala.ok && ringkasKepala.json.boleh_kelola === false && !ringkasKepala.teks.includes(TOKEN_ENV));
  for (const [nama, method, url, body] of [
    ['PUT token', 'PUT', '/api/admin-fonnte/token', { token: TOKEN_ADMIN }],
    ['DELETE token', 'DELETE', '/api/admin-fonnte/token', undefined],
    ['POST uji', 'POST', '/api/admin-fonnte/uji', { nomor: '081234567890' }],
    ['POST kirim-ulang', 'POST', '/api/admin-fonnte/log/1/kirim-ulang', {}],
  ]) {
    const r = await api(sv.base, kepala.cookie, method, url, body);
    cek(`kepala ${nama} ditolak 403 (read-only)`, r.status === 403, `=${r.status}`);
  }
  const statusKepala = await api(sv.base, kepala.cookie, 'GET', '/api/admin-fonnte/status');
  cek('kepala: status perangkat boleh dilihat (mock terhubung + kuota)',
    statusKepala.ok && statusKepala.json.keadaan === 'terhubung' && statusKepala.json.kuota === 78
    && !statusKepala.teks.includes(TOKEN_ENV), JSON.stringify(statusKepala.json));
  const logKepala = await api(sv.base, kepala.cookie, 'GET', '/api/admin-fonnte/log');
  cek('kepala: log boleh dilihat, tanpa tombol kirim ulang',
    logKepala.ok && Array.isArray(logKepala.json.rows));

  for (const [username, password, peran] of [
    ['fayhsa', 'fayhsa123', 'PK'], ['kasubsi_reg', 'reg123', 'KASUBSI_REGISTRASI'], ['kasi_bkd', 'kasi123', 'KASI'],
  ]) {
    const sesi = await login(sv.base, username, password);
    const hasil = [];
    hasil.push((await api(sv.base, sesi.cookie, 'GET', '/api/admin-fonnte')).status);
    hasil.push((await api(sv.base, sesi.cookie, 'GET', '/api/admin-fonnte/status')).status);
    hasil.push((await api(sv.base, sesi.cookie, 'GET', '/api/admin-fonnte/log')).status);
    hasil.push((await api(sv.base, sesi.cookie, 'PUT', '/api/admin-fonnte/token', { token: TOKEN_ADMIN })).status);
    hasil.push((await api(sv.base, sesi.cookie, 'DELETE', '/api/admin-fonnte/token')).status);
    hasil.push((await api(sv.base, sesi.cookie, 'POST', '/api/admin-fonnte/uji', { nomor: '081234567890' })).status);
    hasil.push((await api(sv.base, sesi.cookie, 'POST', '/api/admin-fonnte/log/1/kirim-ulang', {})).status);
    cek(`${peran}: semua API Admin Fonnte 403`, hasil.every(s => s === 403), hasil.join(','));
  }

  const tokenJelek = await api(sv.base, admin.cookie, 'PUT', '/api/admin-fonnte/token', { token: 'ada spasi di sini' });
  cek('token berspasi ditolak 400', tokenJelek.status === 400, `=${tokenJelek.status}`);
  const tokenPendek = await api(sv.base, admin.cookie, 'PUT', '/api/admin-fonnte/token', { token: 'abc' });
  cek('token terlalu pendek ditolak 400', tokenPendek.status === 400, `=${tokenPendek.status}`);
  // Regresi temuan minor 3: token non-string ditolak, tidak dipaksa teks.
  const tokenNumber = await api(sv.base, admin.cookie, 'PUT', '/api/admin-fonnte/token', { token: 12345678 });
  cek('token number ditolak 400 ramah', tokenNumber.status === 400 && !!tokenNumber.json.error, `=${tokenNumber.status}`);
  const tokenObject = await api(sv.base, admin.cookie, 'PUT', '/api/admin-fonnte/token', { token: { nilai: TOKEN_ADMIN } });
  cek('token object ditolak 400 ramah + tidak bocor di error',
    tokenObject.status === 400 && !tokenObject.teks.includes(TOKEN_ADMIN), `=${tokenObject.status}`);
  const ringkasTetapEnv = await api(sv.base, admin.cookie, 'GET', '/api/admin-fonnte');
  cek('token non-string tidak mengubah token tersimpan (tetap env)',
    ringkasTetapEnv.json.token.sumber === 'env', JSON.stringify(ringkasTetapEnv.json.token));

  const simpan = await api(sv.base, admin.cookie, 'PUT', '/api/admin-fonnte/token', { token: TOKEN_ADMIN });
  cek('admin simpan token: sumber admin + tersamar ••••9876',
    simpan.ok && simpan.json.token.sumber === 'admin' && simpan.json.token.tersamar === '••••9876'
    && !simpan.teks.includes(TOKEN_ADMIN), JSON.stringify(simpan.json));
  const ringkasAdmin = await api(sv.base, admin.cookie, 'GET', '/api/admin-fonnte');
  cek('audit simpan tampil (siapa/kapan) tanpa nilai token',
    ringkasAdmin.json.audit.length >= 1 && ringkasAdmin.json.audit[0].aksi === 'Token Fonnte disimpan'
    && !!ringkasAdmin.json.audit[0].user_nama && !ringkasAdmin.teks.includes(TOKEN_ADMIN),
    JSON.stringify(ringkasAdmin.json.audit));

  const ujiJelek = await api(sv.base, admin.cookie, 'POST', '/api/admin-fonnte/uji', { nomor: '021-5483734' });
  cek('pesan uji nomor kantor ditolak 400', ujiJelek.status === 400, `=${ujiJelek.status}`);
  const uji = await api(sv.base, admin.cookie, 'POST', '/api/admin-fonnte/uji', { nomor: '0812-3456-7890' });
  cek('pesan uji TERKIRIM (mock) + target ternormalisasi',
    uji.ok && uji.json.status === 'TERKIRIM' && uji.json.target === '6281234567890', JSON.stringify(uji.json));
  const logUji = await api(sv.base, admin.cookie, 'GET', '/api/admin-fonnte/log?jenis=UJI&status=TERKIRIM');
  cek('log filter jenis=UJI&status=TERKIRIM memuat pesan uji, tanpa respons mentah',
    logUji.ok && logUji.json.rows.some(r => r.id === uji.json.id)
    && logUji.json.rows.every(r => !('respons' in r) && !('fonnte_id' in r)), JSON.stringify(logUji.json.rows));
  cek('log tidak memuat token', !logUji.teks.includes(TOKEN_ADMIN) && !logUji.teks.includes(TOKEN_ENV));
  await sv.berhenti();
  cek('log server fase A tanpa token', !sv.keluaran().includes(TOKEN_ADMIN) && !sv.keluaran().includes(TOKEN_ENV));

  // ---------- Fase B: TANPA .env + mock gagal — token admin menang ----------
  console.log('== Fase B: tanpa .env, token admin tetap jalan (prioritas admin > .env) ==');
  sv = await jalankanServer(sandbox, { FONNTE_MOCK_MODE: 'gagal' });
  const adminB = await login(sv.base, 'admin', 'admin123');
  const ringkasB = await api(sv.base, adminB.cookie, 'GET', '/api/admin-fonnte');
  cek('tanpa .env: sumber tetap admin + aktif (token admin mengalahkan/kekal)',
    ringkasB.json.token.sumber === 'admin' && ringkasB.json.fonnte_aktif === 1, JSON.stringify(ringkasB.json.token));
  const ujiGagal = await api(sv.base, adminB.cookie, 'POST', '/api/admin-fonnte/uji', { nomor: '081234567890', pesan: 'Uji gagal v132' });
  cek('pesan uji GAGAL tercatat (mock gagal)', ujiGagal.ok && ujiGagal.json.status === 'GAGAL', JSON.stringify(ujiGagal.json));
  const ulangGagal = await api(sv.base, adminB.cookie, 'POST', `/api/admin-fonnte/log/${ujiGagal.json.id}/kirim-ulang`, {});
  cek('kirim ulang admin saat masih gagal -> tetap GAGAL', ulangGagal.ok && ulangGagal.json.status === 'GAGAL');
  const kepalaB = await login(sv.base, 'kepala', 'kepala123');
  const ulangKepala = await api(sv.base, kepalaB.cookie, 'POST', `/api/admin-fonnte/log/${ujiGagal.json.id}/kirim-ulang`, {});
  cek('kepala kirim ulang ditolak 403', ulangKepala.status === 403, `=${ulangKepala.status}`);
  const kasubsiB = await login(sv.base, 'kasubsi_reg', 'reg123');
  const ulangUjiLama = await api(sv.base, kasubsiB.cookie, 'POST', `/api/pengingat/${ujiGagal.json.id}/kirim-ulang`, {});
  cek('endpoint lama: pesan uji bukan urusan Registrasi (400)', ulangUjiLama.status === 400, `=${ulangUjiLama.status}`);
  const ulangAdminLama = await api(sv.base, adminB.cookie, 'POST', `/api/pengingat/${ujiGagal.json.id}/kirim-ulang`, {});
  cek('endpoint lama tetap Registrasi saja (admin 403, tidak dilonggarkan)', ulangAdminLama.status === 403, `=${ulangAdminLama.status}`);
  const statusGagal = await api(sv.base, adminB.cookie, 'GET', '/api/admin-fonnte/status?segar=1');
  cek('status mock gagal: keadaan tidak_terbaca + pesan ramah',
    statusGagal.ok && statusGagal.json.keadaan === 'tidak_terbaca' && !!statusGagal.json.pesan,
    JSON.stringify(statusGagal.json));
  await sv.berhenti();

  // ---------- Fase C: mock sukses — kirim ulang, hapus token, DILEWATI ----------
  console.log('== Fase C: kirim ulang sukses, hapus token, tanpa token DILEWATI ==');
  sv = await jalankanServer(sandbox, { FONNTE_MOCK_MODE: 'sukses' });
  const adminC = await login(sv.base, 'admin', 'admin123');
  const ulangSukses = await api(sv.base, adminC.cookie, 'POST', `/api/admin-fonnte/log/${ujiGagal.json.id}/kirim-ulang`, {});
  cek('kirim ulang pesan uji GAGAL -> TERKIRIM', ulangSukses.ok && ulangSukses.json.status === 'TERKIRIM', JSON.stringify(ulangSukses.json));
  const ulangLagi = await api(sv.base, adminC.cookie, 'POST', `/api/admin-fonnte/log/${ujiGagal.json.id}/kirim-ulang`, {});
  cek('kirim ulang yang sudah TERKIRIM ditolak 400', ulangLagi.status === 400, `=${ulangLagi.status}`);

  // Baris penunjukan GAGAL (fixture minimal) -> admin bisa kirim ulang dari ruang ini.
  const pk = await api(sv.base, adminC.cookie, 'POST', '/api/users', {
    username: 'pkuji132', nip: '199001012015011132', nama: 'PK Uji 132', password: 'pkuji123',
    peran: 'PK', seksi: 'BKD', no_telp: '0813-4567-8901',
  });
  const klien = await api(sv.base, adminC.cookie, 'POST', '/api/klien', {
    no_registrasi: 'REG-UJI-132-1', nama: 'Klien Uji 132', jenis_kelamin: 'L', kategori: 'Dewasa', jenis_program: 'PB',
  });
  const litmas = await api(sv.base, adminC.cookie, 'POST', '/api/litmas', {
    klien_id: klien.json.id, no_permintaan: '132/Lit.PB/08/XII/2026', pemohon: 'Lapas Uji', jenis_litmas: 'PB', pk_id: pk.json.id,
  });
  cek('fixture PK/klien/litmas terbentuk', pk.ok && klien.ok && litmas.ok);
  const { DatabaseSync } = require('node:sqlite');
  const dbTulis = new DatabaseSync(path.join(sandbox, 'data', 'monalisa.db'));
  const infoLog = dbTulis.prepare(`INSERT INTO pengingat_log (jenis,litmas_id,pk_id,target,status,alasan,tanggal)
    VALUES ('PENUNJUKAN',?,?,?,'GAGAL','Pengiriman gagal — coba kirim ulang',date('now','localtime'))`)
    .run(litmas.json.id, pk.json.id, '6281345678901');
  dbTulis.close();
  const ulangPenunjukan = await api(sv.base, adminC.cookie, 'POST', `/api/admin-fonnte/log/${infoLog.lastInsertRowid}/kirim-ulang`, {});
  cek('admin kirim ulang penunjukan GAGAL -> TERKIRIM', ulangPenunjukan.ok && ulangPenunjukan.json.status === 'TERKIRIM', JSON.stringify(ulangPenunjukan.json));

  const logSemua = await api(sv.base, adminC.cookie, 'GET', '/api/admin-fonnte/log?limit=2&page=1');
  cek('log pagination: limit 2 + total + halaman',
    logSemua.ok && logSemua.json.rows.length === 2 && logSemua.json.total >= 3 && logSemua.json.totalPages >= 2,
    JSON.stringify({ total: logSemua.json.total, totalPages: logSemua.json.totalPages }));
  cek('log terbaru dulu (id menurun)', logSemua.json.rows[0].id > logSemua.json.rows[1].id);
  const logGagalSaja = await api(sv.base, adminC.cookie, 'GET', '/api/admin-fonnte/log?status=GAGAL');
  cek('log filter status=GAGAL hanya yang gagal',
    logGagalSaja.ok && logGagalSaja.json.rows.every(r => r.status === 'GAGAL'));

  const hapus = await api(sv.base, adminC.cookie, 'DELETE', '/api/admin-fonnte/token');
  cek('hapus token admin tanpa .env -> belum aktif',
    hapus.ok && hapus.json.terhapus === true && hapus.json.fonnte_aktif === 0
    && hapus.json.token.sumber === 'tidak_ada', JSON.stringify(hapus.json));
  const statusKosong = await api(sv.base, adminC.cookie, 'GET', '/api/admin-fonnte/status');
  cek('tanpa token: status belum_aktif (bukan error mentah)',
    statusKosong.ok && statusKosong.json.keadaan === 'belum_aktif' && !!statusKosong.json.pesan,
    JSON.stringify(statusKosong.json));
  const ujiLewat = await api(sv.base, adminC.cookie, 'POST', '/api/admin-fonnte/uji', { nomor: '081234567890' });
  cek('tanpa token: pesan uji DILEWATI tercatat', ujiLewat.ok && ujiLewat.json.status === 'DILEWATI', JSON.stringify(ujiLewat.json));
  const ringkasC = await api(sv.base, adminC.cookie, 'GET', '/api/admin-fonnte');
  const aksiAudit = (ringkasC.json.audit || []).map(a => a.aksi);
  cek('audit simpan + hapus tercatat tanpa nilai token',
    aksiAudit.includes('Token Fonnte disimpan') && aksiAudit.includes('Token Fonnte dihapus')
    && !ringkasC.teks.includes(TOKEN_ADMIN), aksiAudit.join(','));
  const dbAudit = bacaDb(sandbox);
  const auditRows = dbAudit.prepare("SELECT aksi, detail FROM aktivitas WHERE klien_id IS NULL AND aksi LIKE 'Token Fonnte%'").all();
  dbAudit.close();
  cek('baris audit di DB tanpa nilai token',
    auditRows.length >= 2 && auditRows.every(r => !String(r.detail || '').includes(TOKEN_ADMIN)));
  await sv.berhenti();
  cek('log server fase C tanpa token', !sv.keluaran().includes(TOKEN_ADMIN));

  // ---------- Fase D: .env fallback setelah token admin dihapus ----------
  console.log('== Fase D: fallback .env ==');
  sv = await jalankanServer(sandbox, { FONNTE_TOKEN: TOKEN_ENV, FONNTE_MOCK_MODE: 'sukses' });
  const adminD = await login(sv.base, 'admin', 'admin123');
  const ringkasD = await api(sv.base, adminD.cookie, 'GET', '/api/admin-fonnte');
  cek('token admin terhapus -> .env jadi cadangan (sumber env, aktif)',
    ringkasD.json.token.sumber === 'env' && ringkasD.json.fonnte_aktif === 1, JSON.stringify(ringkasD.json.token));
  const ujiD = await api(sv.base, adminD.cookie, 'POST', '/api/admin-fonnte/uji', { nomor: '081234567890' });
  cek('pesan uji via token .env TERKIRIM (mock)', ujiD.ok && ujiD.json.status === 'TERKIRIM');
  await sv.berhenti();
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}

// ---------- Migrasi DB lama + dashboard delta nol ----------
console.log('== Migrasi DB terintegrasi (salinan) + dashboard ==');
if (existsSync('data/monalisa.db')) {
  const { DatabaseSync } = require('node:sqlite');
  const hitung = (db) => ({
    klien: db.prepare('SELECT COUNT(*) c FROM klien').get().c,
    litmas: db.prepare('SELECT COUNT(*) c FROM litmas').get().c,
    users: db.prepare('SELECT COUNT(*) c FROM users').get().c,
    md5Klien: createHash('md5').update(db.prepare('SELECT id FROM klien ORDER BY id').all().map(r => r.id).join(',')).digest('hex'),
  });
  const dbSebelum = new DatabaseSync('data/monalisa.db', { readOnly: true });
  const sebelum = hitung(dbSebelum);
  dbSebelum.close();
  const sandboxLama = buatSandbox('data/monalisa.db');
  try {
    // Simulasikan DB yang sudah v1.30: pengingat_log bentuk lama (tanpa
    // 'UJI', tanpa kolom pesan) berisi 1 baris — rebuild v1.32 harus
    // menyalinnya utuh.
    const dbSimulasi = new DatabaseSync(path.join(sandboxLama, 'data', 'monalisa.db'));
    dbSimulasi.exec(`CREATE TABLE IF NOT EXISTS pengingat_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      jenis TEXT NOT NULL CHECK (jenis IN ('PENUNJUKAN','DEADLINE_H3','DEADLINE_H1','DEADLINE_LEWAT','ALIH_TUGAS')),
      litmas_id INTEGER, tugas_id INTEGER, pk_id INTEGER, target TEXT,
      status TEXT NOT NULL CHECK (status IN ('TERKIRIM','GAGAL','DILEWATI')),
      alasan TEXT, fonnte_id TEXT, respons TEXT, tanggal TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')))`);
    const sudahAda = dbSimulasi.prepare('SELECT COUNT(*) c FROM pengingat_log').get().c;
    if (sudahAda === 0) {
      dbSimulasi.prepare("INSERT INTO pengingat_log (jenis,target,status,tanggal) VALUES ('PENUNJUKAN','6281234567890','GAGAL','2026-12-12')").run();
    }
    const logSebelum = dbSimulasi.prepare('SELECT COUNT(*) c FROM pengingat_log').get().c;
    dbSimulasi.close();

    const sv = await jalankanServer(sandboxLama, {});
    const admin = await login(sv.base, 'admin', 'admin123');
    cek('login admin DB terintegrasi (salinan)', admin.ok, `=${admin.status}`);
    const dash = await api(sv.base, admin.cookie, 'GET', '/api/dashboard');
    cek('GET /api/dashboard 200', dash.ok, `=${dash.status}`);
    const d = dash.json || {};
    console.log(`  dashboard: total=${d.totalKlien} aktif=${d.klienAktif} berakhir=${d.klienBerakhir} (bebas murni=${d.klienBebasMurni}) belum=${d.klienBelumAktif} litmas saja=${d.klienLitmasSaja}`);
    cek('dashboard total = jumlah klien DB', Number(d.totalKlien) === sebelum.klien, `=${d.totalKlien} vs ${sebelum.klien}`);
    cek('aktif + berakhir + belum aktif + litmas saja = total (delta nol)',
      Number(d.klienAktif) + Number(d.klienBerakhir) + Number(d.klienBelumAktif) + Number(d.klienLitmasSaja) === Number(d.totalKlien));
    const hariIni = new Date().toISOString().slice(0, 10);
    if (hariIni === '2026-12-12') {
      cek('angka acuan 12 Des 2026 (9.691 / 2.057 / 3.952 / 1.010 / 1.392 / litmas saja 2.290)',
        d.totalKlien === 9691 && d.klienAktif === 2057 && d.klienBerakhir === 3952
        && d.klienBebasMurni === 1010 && d.klienBelumAktif === 1392 && d.klienLitmasSaja === 2290, JSON.stringify({
          total: d.totalKlien, aktif: d.klienAktif, berakhir: d.klienBerakhir,
          bebas: d.klienBebasMurni, belum: d.klienBelumAktif, litmasSaja: d.klienLitmasSaja }));
    } else {
      console.log(`  SKIP angka absolut acuan (tanggal uji ${hariIni}, bukan 2026-12-12) — delta di atas yang dikunci`);
    }
    const ringkas = await api(sv.base, admin.cookie, 'GET', '/api/admin-fonnte');
    cek('DB lama tanpa token: belum aktif, sumber tidak_ada',
      ringkas.ok && ringkas.json.fonnte_aktif === 0 && ringkas.json.token.sumber === 'tidak_ada');
    await sv.berhenti();

    const dbSesudah = new DatabaseSync(path.join(sandboxLama, 'data', 'monalisa.db'), { readOnly: true });
    const sesudah = hitung(dbSesudah);
    cek('migrasi tanpa kehilangan baris (klien/litmas/users sama)',
      sesudah.klien === sebelum.klien && sesudah.litmas === sebelum.litmas && sesudah.users === sebelum.users,
      JSON.stringify({ sebelum, sesudah }));
    cek('md5 id klien sama sebelum/sesudah migrasi', sesudah.md5Klien === sebelum.md5Klien);
    const tabel = dbSesudah.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('pengaturan','pengingat_log')").all().map(r => r.name);
    cek('tabel pengaturan + pengingat_log ada', tabel.length === 2, tabel.join(','));
    const defLog = dbSesudah.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='pengingat_log'").get();
    cek("pengingat_log menerima jenis 'UJI'", !!defLog && defLog.sql.includes("'UJI'"));
    const kolomLog = dbSesudah.prepare('PRAGMA table_info(pengingat_log)').all().map(c => c.name);
    cek('kolom pengingat_log.pesan ada', kolomLog.includes('pesan'));
    const logSesudah = dbSesudah.prepare('SELECT COUNT(*) c FROM pengingat_log').get().c;
    cek('baris pengingat lama tersalin utuh saat rebuild', logSesudah === logSebelum, `=${logSesudah} vs ${logSebelum}`);
    dbSesudah.close();
  } finally {
    rmSync(sandboxLama, { recursive: true, force: true });
  }
} else {
  console.log('  SKIP data/monalisa.db tidak ditemukan — uji migrasi DB lama dilewati');
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
