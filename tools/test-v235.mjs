// Uji v2.35 — Peran Tambahan: pegawai yang membantu tugas
// Kasubsi bisa di-set peran tambahannya selain tugas utama.
// Admin TU mengatur; hak gabungan ditegakkan server; Admin/
// Kepala/Kasi/PK tidak bisa jadi peran tambahan; Kelola
// Kritik & Saran tetap Admin utama.
// Jalankan: node tools/test-v235.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 600)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const srv = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

console.log('== Sintaks + versi + aturan ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION = v2.41 tepat satu',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.41';"));
cek('definisi v2.35 di arsip sesudah v2.34',
  arsip.indexOf('## Definisi v2.35') > arsip.indexOf('## Definisi v2.34'));
cek('aturan hidup peran tambahan + batasan keras',
  agents.includes('Peran Tambahan pembantu Kasubsi (v2.35)')
  && agents.replace(/\s+/g, ' ').includes('TIDAK PERNAH Admin TU'));
cek('server: tabel + pilihan terbatas + gerbang gabungan',
  srv.includes('CREATE TABLE IF NOT EXISTS user_peran_tambahan')
  && srv.includes("PERAN_TAMBAHAN_BOLEH = ['KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'OPERATOR_TPP', 'OPERATOR_PERSURATAN']")
  && srv.includes('function punyaPeran(user, ...roles)'));
cek('server: user contoh struktur pejabat + peran tambahan contoh',
  srv.includes('AKUN_CONTOH_V235') && srv.includes('PERAN_TAMBAHAN_CONTOH_V235')
  && srv.includes('migrateV235Contoh') && srv.includes("seed_contoh_v235"));
cek('UI: modal Atur Peran Tambahan + Tugas tambahan tampil',
  app.includes('openAturPeranTambahanModal')
  && app.includes('Tugas tambahan: ')
  && app.includes("label: 'Kasubsi Registrasi Anak'"));

// ---------- sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v235-'));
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
let portBerikut = 32335 + Math.floor(Math.random() * 300);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v235-rahasia-sandbox' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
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

console.log('== Sandbox v2.35 ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Admin', admin.ok);

  // User CONTOH struktur pejabat + peran tambahan (seed segar).
  const usersAwal = await api(sv.base, admin.cookie, 'GET', '/api/users');
  const perUsername = Object.fromEntries((usersAwal.json || []).map(u => [u.username, u]));
  const contohWajib = {
    kasi_bka: 'Kasi Bimbingan Klien Anak (BKA)',
    kasi_bkd: 'Kasi Bimbingan Klien Dewasa (BKD)',
    kasubsi_reg_anak: 'Kasubsi Registrasi Anak',
    kasubsi_reg: 'Kasubsi Registrasi Dewasa',
    kasubsi_bimkemas_anak: 'Kasubsi Bimbingan Kemasyarakatan Anak',
    kasubsi_bimkemas_dewasa: 'Kasubsi Bimbingan Kemasyarakatan Dewasa',
    kasubsi_bimker_anak: 'Kasubsi Bimbingan Kerja Anak',
    kasubsi_bimker_dewasa: 'Kasubsi Bimbingan Kerja Dewasa',
  };
  for (const [username, label] of Object.entries(contohWajib)) {
    const u = perUsername[username];
    cek('contoh ' + username + ' berlabel ' + label,
      !!u && u.peran_label === label && String(u.nama).includes('(CONTOH)') && !u.nip,
      JSON.stringify(u && { nama: u.nama, peran_label: u.peran_label, nip: u.nip }));
  }
  cek('PK Contoh bertugas tambahan Kasubsi Registrasi Anak',
    (perUsername.pk_contoh?.peran_tambahan || []).map(t => t.label).join(', ')
      === 'Kasubsi Registrasi Anak',
    JSON.stringify(perUsername.pk_contoh?.peran_tambahan));
  cek('Kasubsi Bimkemas Dewasa contoh bertugas tambahan Operator TPP',
    (perUsername.kasubsi_bimkemas_dewasa?.peran_tambahan || []).map(t => t.label).join(', ')
      === 'Operator TPP',
    JSON.stringify(perUsername.kasubsi_bimkemas_dewasa?.peran_tambahan));
  const pkContoh = await login(sv.base, 'pk_contoh', 'pk123');
  const mePkContoh = await api(sv.base, pkContoh.cookie, 'GET', '/api/me');
  cek('login PK Contoh: profil menyebut Tugas tambahan Registrasi Anak',
    pkContoh.ok && (mePkContoh.json.user.peran_tambahan || [])[0]?.label
      === 'Kasubsi Registrasi Anak', JSON.stringify(mePkContoh.json.user?.peran_tambahan));
  const bimkemasDewasa = await login(sv.base, 'kasubsi_bimkemas_dewasa', 'bimkemas123');
  const meBimkemas = await api(sv.base, bimkemasDewasa.cookie, 'GET', '/api/me');
  cek('login Kasubsi contoh: label Dewasa + Tugas tambahan Operator TPP',
    bimkemasDewasa.ok
    && meBimkemas.json.user.peran_label === 'Kasubsi Bimbingan Kemasyarakatan Dewasa'
    && (meBimkemas.json.user.peran_tambahan || [])[0]?.label === 'Operator TPP',
    JSON.stringify(meBimkemas.json.user));
  const buatPk = await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'pk_bantu235', password: 'uji12345', nama: 'PK Bantu Uji',
      peran: 'PK', seksi: 'UMUM', jabatan_fungsional: 'PK_MUDA',
      nip: '199001012020012350' });
  cek('Admin membuat PK uji', buatPk.ok, JSON.stringify(buatPk.json));
  const pkId = buatPk.json.id;
  const pk = await login(sv.base, 'pk_bantu235', 'uji12345');
  cek('login PK', pk.ok);

  // Sebelum diberi peran tambahan: registrasi tertutup.
  const hakAwal = await api(sv.base, pk.cookie, 'GET', '/api/hak-akses/saya');
  cek('PK biasa: menu Registrasi tertutup',
    hakAwal.ok && hakAwal.json.modul.registrasi.lihat === false
    && hakAwal.json.modul.registrasi.buat === false, JSON.stringify(hakAwal.json.modul.registrasi));
  const regAwal = await api(sv.base, pk.cookie, 'POST', '/api/registrasi', {});
  cek('PK biasa: endpoint registrasi 403', regAwal.status === 403, regAwal.status);

  // Non-Admin tidak bisa mengatur peran tambahan.
  const setOlehPk = await api(sv.base, pk.cookie, 'PUT', '/api/users/' + pkId + '/peran-tambahan',
    { peran_tambahan: [{ peran: 'KASUBSI_REGISTRASI', seksi: 'BKA' }] });
  cek('non-Admin set peran tambahan 403', setOlehPk.status === 403, setOlehPk.status);

  // Admin/Kepala/Kasi/PK ditolak sebagai peran tambahan.
  for (const peran of ['ADMIN_TU', 'KEPALA', 'KASI', 'PK']) {
    const r = await api(sv.base, admin.cookie, 'PUT', '/api/users/' + pkId + '/peran-tambahan',
      { peran_tambahan: [{ peran, seksi: 'BKA' }] });
    cek('peran tambahan ' + peran + ' ditolak 400', r.status === 400, r.status + ' ' + JSON.stringify(r.json));
  }
  const tanpaSeksi = await api(sv.base, admin.cookie, 'PUT', '/api/users/' + pkId + '/peran-tambahan',
    { peran_tambahan: [{ peran: 'KASUBSI_REGISTRASI' }] });
  cek('Kasubsi tambahan tanpa seksi ditolak 400', tanpaSeksi.status === 400, tanpaSeksi.status);

  // Admin memberi bantu Registrasi Anak + Operator TPP.
  const set = await api(sv.base, admin.cookie, 'PUT', '/api/users/' + pkId + '/peran-tambahan',
    { peran_tambahan: [{ peran: 'KASUBSI_REGISTRASI', seksi: 'BKA' },
      { peran: 'OPERATOR_TPP', seksi: 'UMUM' }] });
  cek('Admin set peran tambahan PK', set.ok
    && set.json.peran_tambahan.map(t => t.label).join(', ')
      === 'Kasubsi Registrasi Anak, Operator TPP', JSON.stringify(set.json));

  const me = await api(sv.base, pk.cookie, 'GET', '/api/me');
  cek('profil menampilkan tugas tambahan',
    me.ok && (me.json.user.peran_tambahan || []).length === 2
    && me.json.user.peran_tambahan[0].label === 'Kasubsi Registrasi Anak',
    JSON.stringify(me.json.user.peran_tambahan));
  const hak = await api(sv.base, pk.cookie, 'GET', '/api/hak-akses/saya');
  cek('menu Registrasi terbuka (hak gabungan)',
    hak.ok && hak.json.modul.registrasi.lihat === true
    && hak.json.modul.registrasi.buat === true, JSON.stringify(hak.json.modul.registrasi));
  cek('menu Referensi terbuka, users/hak-akses tetap tertutup',
    hak.json.modul.referensi.lihat === true
    && hak.json.modul.users.lihat === false
    && hak.json.modul['hak-akses'].lihat === false, JSON.stringify(hak.json.modul.users));
  const reg = await api(sv.base, pk.cookie, 'POST', '/api/registrasi', {});
  cek('endpoint registrasi lolos gerbang peran (bukan 403)',
    reg.status !== 403, reg.status + ' ' + JSON.stringify(reg.json));
  const kelolaKritik = await api(sv.base, pk.cookie, 'GET', '/api/kritik-saran/admin');
  cek('Kelola Kritik & Saran tetap 403 untuk PK ber-peran tambahan',
    kelolaKritik.status === 403, kelolaKritik.status);
  const usersOlehPk = await api(sv.base, pk.cookie, 'GET', '/api/users');
  cek('Manajemen User tetap tertutup untuk PK', usersOlehPk.status === 403, usersOlehPk.status);

  const users = await api(sv.base, admin.cookie, 'GET', '/api/users');
  const rowPk = (users.json || []).find(u => u.username === 'pk_bantu235');
  cek('daftar user menampilkan peran tambahan',
    !!rowPk && (rowPk.peran_tambahan || []).length === 2, JSON.stringify(rowPk && rowPk.peran_tambahan));

  // Audit tercatat.
  const audit = await api(sv.base, admin.cookie, 'GET', '/api/audit-log?modul=Peran%20Tambahan');
  const auditTeks = JSON.stringify(audit.json || {});
  cek('audit Peran Tambahan tercatat dengan labelnya',
    audit.ok && auditTeks.includes('Kasubsi Registrasi Anak'), auditTeks.slice(0, 400));

  // Cabut: tertutup lagi.
  const cabut = await api(sv.base, admin.cookie, 'PUT', '/api/users/' + pkId + '/peran-tambahan',
    { peran_tambahan: [] });
  cek('Admin mencabut peran tambahan', cabut.ok && cabut.json.peran_tambahan.length === 0,
    JSON.stringify(cabut.json));
  const hakCabut = await api(sv.base, pk.cookie, 'GET', '/api/hak-akses/saya');
  cek('sesudah dicabut menu Registrasi tertutup lagi',
    hakCabut.json.modul.registrasi.lihat === false, JSON.stringify(hakCabut.json.modul.registrasi));
  const regCabut = await api(sv.base, pk.cookie, 'POST', '/api/registrasi', {});
  cek('sesudah dicabut endpoint registrasi 403 lagi', regCabut.status === 403, regCabut.status);
} finally {
  await sv.berhenti();
}

// DB existing (sebelum tambahan v2.35): hapus penanda + akun
// contoh v2.35 + peran tambahan contoh, sisipkan user asli
// berusername sama dengan salah satu contoh — restart harus
// menambah contoh yang kurang SEKALI dalam keadaan nonaktif,
// tanpa menimpa user asli.
console.log('== DB existing: user contoh ditambah sekali, nonaktif ==');
{
  const dbUji = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  dbUji.prepare("DELETE FROM pengaturan WHERE kunci='seed_contoh_v235'").run();
  dbUji.prepare("DELETE FROM user_peran_tambahan WHERE user_id IN (SELECT id FROM users WHERE username IN ('pk_contoh','kasubsi_bimkemas_dewasa'))").run();
  dbUji.prepare("DELETE FROM users WHERE username IN ('kasi_bka','kasubsi_reg_anak','kasubsi_bimkemas_anak','kasubsi_bimkemas_dewasa','kasubsi_bimker_anak','kasubsi_bimker_dewasa')").run();
  const hashAsli = dbUji.prepare("SELECT password_hash FROM users WHERE username='admin'").get().password_hash;
  dbUji.prepare("INSERT INTO users (username,password_hash,nama,peran,seksi,aktif) VALUES ('kasubsi_bimker_anak',?,'Pegawai Asli Uji','PK','UMUM',1)").run(hashAsli);
  dbUji.close();
}
const sv2 = await jalankanServer(dir);
try {
  const admin2 = await login(sv2.base, 'admin', 'admin123');
  const users2 = await api(sv2.base, admin2.cookie, 'GET', '/api/users');
  const per2 = Object.fromEntries((users2.json || []).map(u => [u.username, u]));
  cek('DB existing: Kasi BKA contoh ditambahkan nonaktif',
    !!per2.kasi_bka && per2.kasi_bka.peran_label === 'Kasi Bimbingan Klien Anak (BKA)'
    && Number(per2.kasi_bka.aktif) === 0, JSON.stringify(per2.kasi_bka));
  cek('DB existing: Kasubsi contoh lain ditambahkan nonaktif',
    ['kasubsi_reg_anak', 'kasubsi_bimkemas_anak', 'kasubsi_bimkemas_dewasa', 'kasubsi_bimker_dewasa']
      .every(u => per2[u] && Number(per2[u].aktif) === 0
        && String(per2[u].nama).includes('(CONTOH)')),
    JSON.stringify(['kasubsi_reg_anak','kasubsi_bimker_dewasa'].map(u => per2[u])));
  cek('DB existing: user asli berusername sama tidak ditimpa',
    per2.kasubsi_bimker_anak?.nama === 'Pegawai Asli Uji'
    && per2.kasubsi_bimker_anak?.peran === 'PK'
    && Number(per2.kasubsi_bimker_anak?.aktif) === 1,
    JSON.stringify(per2.kasubsi_bimker_anak));
  cek('DB existing: peran tambahan contoh terpasang lagi',
    (per2.pk_contoh?.peran_tambahan || [])[0]?.label === 'Kasubsi Registrasi Anak'
    && (per2.kasubsi_bimkemas_dewasa?.peran_tambahan || [])[0]?.label === 'Operator TPP',
    JSON.stringify([per2.pk_contoh?.peran_tambahan, per2.kasubsi_bimkemas_dewasa?.peran_tambahan]));
  const loginNonaktif = await login(sv2.base, 'kasi_bka', 'kasi123');
  cek('akun contoh nonaktif tidak bisa login', !loginNonaktif.ok, loginNonaktif.status);
} finally {
  await sv2.berhenti();
}
// Sekali saja: contoh yang dihapus Admin sesudahnya tidak
// dihidupkan lagi oleh restart (penanda sudah terpasang).
{
  const dbUji = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  dbUji.prepare("DELETE FROM users WHERE username='kasi_bka'").run();
  dbUji.close();
}
const sv3 = await jalankanServer(dir);
try {
  const admin3 = await login(sv3.base, 'admin', 'admin123');
  const users3 = await api(sv3.base, admin3.cookie, 'GET', '/api/users');
  cek('restart berikutnya: contoh terhapus tidak dihidupkan lagi',
    !(users3.json || []).some(u => u.username === 'kasi_bka'));
} finally {
  await sv3.berhenti();
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
