// Uji v2.36 — Sinkronisasi Manajemen User x Hak Akses x fungsi:
// setiap menu = baris matriks, label identik antar permukaan,
// menu tampil = modul matriks = endpoint yang lolos untuk tiap
// peran utama + tiap peran tambahan, modul terkunci tidak
// terbuka peran tambahan/fungsi.
// Jalankan: node tools/test-v236.mjs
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
cek('APP_VERSION = v2.80 tepat satu',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.86';"));
cek('definisi v2.36 di arsip sesudah v2.35',
  arsip.indexOf('## Definisi v2.36') > arsip.indexOf('## Definisi v2.35'));
cek('aturan hidup sinkronisasi v2.36',
  agents.includes('Sinkronisasi Manajemen User × Hak Akses × fungsi (v2.36)'));

// Menu UI (navItems) = modul matriks ber-menu, label sama.
const navBlok = app.slice(app.indexOf('function navItems()'), app.indexOf('function bangunNav()'));
const menuUI = [...navBlok.matchAll(/\['([a-z-]+)', '([^']+)', '[a-z]+', '/g)].map(m => [m[1], m[2]]);
const modulBlok = srv.slice(srv.indexOf('const MODUL_HAK_AKSES'), srv.indexOf('const HAK_AKSES_DEFAULT'));
const modulMenu = [...modulBlok.matchAll(/\{ kode: '([a-z-]+)', label: '([^']+)'[^}]*menu: (?:'([a-z-]+)'|null)/g)]
  .map(m => ({ kode: m[1], label: m[2], menu: m[3] || null }));
cek('semua menu UI ada baris matriksnya',
  menuUI.every(([k]) => modulMenu.some(m => m.menu === k)),
  JSON.stringify(menuUI.filter(([k]) => !modulMenu.some(m => m.menu === k))));
cek('semua modul ber-menu tampil di UI',
  modulMenu.filter(m => m.menu).every(m => menuUI.some(([k]) => k === m.menu)),
  JSON.stringify(modulMenu.filter(m => m.menu && !menuUI.some(([k]) => k === m.menu))));
cek('label modul matriks = label menu',
  menuUI.every(([k, l]) => { const m = modulMenu.find(x => x.menu === k); return m && m.label === l; }),
  JSON.stringify(menuUI.filter(([k, l]) => { const m = modulMenu.find(x => x.menu === k); return !m || m.label !== l; })));
// Label peran UI = label generik server.
for (const label of ['Kepala Bapas', 'Kasi Bimbingan Klien Anak/Dewasa',
  'Kasubsi Registrasi Anak/Dewasa', 'Kasubsi Bimbingan Kemasyarakatan Anak/Dewasa',
  'Kasubsi Bimbingan Kerja Anak/Dewasa', 'Pembimbing Kemasyarakatan', 'Admin TU']) {
  cek('label peran sinkron: ' + label,
    app.includes("label: '" + label + "'") || app.includes(": '" + label + "'"));
}

// ---------- sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v236-'));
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
let portBerikut = 32336 + Math.floor(Math.random() * 300);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v236-rahasia-sandbox' };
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

console.log('== Sandbox v2.36 ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Admin', admin.ok);

  // Matriks: 7 peran + 7 pilihan peran tambahan + modul baru.
  const matriks = await api(sv.base, admin.cookie, 'GET', '/api/hak-akses');
  const kodeModul = (matriks.json.modul || []).map(m => m.kode);
  cek('matriks memuat modul administrasi v2.36',
    ['peta', 'fungsi', 'admin-fonnte', 'arsip', 'audit-log', 'kritik-saran', 'kelola-kritik']
      .every(k => kodeModul.includes(k)), kodeModul.join(','));
  cek('matriks menampilkan 8 pilihan peran tambahan berlabel Anak/Dewasa',
    (matriks.json.peran_tambahan || []).length === 8
    && matriks.json.peran_tambahan[0].label === 'Kasubsi Registrasi Anak'
    && matriks.json.peran_tambahan[6].label === 'Operator TPP'
    && matriks.json.peran_tambahan[7].label === 'Operator Persuratan', // v2.38
    JSON.stringify(matriks.json.peran_tambahan));
  cek('label peran matriks = label generik',
    (matriks.json.peran || []).map(p => p.label).join('|') ===
    'Kepala Bapas|Kasi Bimbingan Klien Anak/Dewasa|Kasubsi Registrasi Anak/Dewasa|Kasubsi Bimbingan Kemasyarakatan Anak/Dewasa|Kasubsi Bimbingan Kerja Anak/Dewasa|Pembimbing Kemasyarakatan|Admin TU',
    JSON.stringify((matriks.json.peran || []).map(p => p.label)));

  // Tiap peran utama (akun contoh): hak efektif = endpoint.
  const akunPeran = [
    ['kepala', 'kepala123', 'KEPALA'], ['kasi_bka', 'kasi123', 'KASI'],
    ['kasubsi_reg_anak', 'reg123', 'KASUBSI_REGISTRASI'],
    ['kasubsi_bimkemas_anak', 'bimkemas123', 'KASUBSI_BIMKEMAS'],
    ['kasubsi_bimker_anak', 'bimker123', 'KASUBSI_BIMKER'],
    ['pk_contoh', 'pk123', 'PK'],
  ];
  const probe = [
    ['users', '/api/users'], ['hak-akses', '/api/hak-akses'],
    ['fungsi', '/api/fungsi'], ['audit-log', '/api/audit-log'],
    ['arsip', '/api/arsip'], ['admin-fonnte', '/api/admin-fonnte'],
    ['kritik-saran', '/api/kritik-saran/saya'],
    ['kelola-kritik', '/api/kritik-saran/admin'],
    ['peta', '/api/peta-sebaran'], ['referensi', '/api/ref/tindak-pidana'],
  ];
  for (const [username, pw, peran] of akunPeran) {
    const u = await login(sv.base, username, pw);
    cek('login ' + peran, u.ok, u.status);
    const hak = await api(sv.base, u.cookie, 'GET', '/api/hak-akses/saya');
    for (const [modul, url] of probe) {
      const r = await api(sv.base, u.cookie, 'GET', url);
      const lihat = !!(hak.json.modul[modul] && hak.json.modul[modul].lihat);
      cek(peran + ' ' + modul + ': menu=' + lihat + ' endpoint=' + (r.status !== 403),
        lihat === (r.status !== 403), 'status ' + r.status);
    }
  }
  // Admin: kebalikan Kritik & Saran vs Kelola.
  const hakAdmin = await api(sv.base, admin.cookie, 'GET', '/api/hak-akses/saya');
  cek('Admin: Kritik & Saran pengirim tertutup, Kelola terbuka',
    hakAdmin.json.modul['kritik-saran'].lihat === false
    && hakAdmin.json.modul['kelola-kritik'].lihat === true
    && hakAdmin.json.modul.fungsi.lihat === true
    && hakAdmin.json.modul['audit-log'].lihat === true);

  // Matriks tidak bisa membuka modul terkunci.
  for (const [modul, peran] of [['kelola-kritik', 'PK'], ['fungsi', 'KEPALA'],
    ['audit-log', 'KEPALA'], ['kritik-saran', 'ADMIN_TU'], ['admin-fonnte', 'PK']]) {
    const r = await api(sv.base, admin.cookie, 'PUT', '/api/hak-akses',
      { perubahan: [{ modul, peran, boleh_lihat: 1, boleh_buat: 1, boleh_ubah: 1, boleh_hapus: 0 }] });
    cek('matriks menolak membuka ' + modul + ' untuk ' + peran, r.status === 400, r.status);
  }
  // Fungsi tidak bisa membuka modul terkunci.
  const fungsi = await api(sv.base, admin.cookie, 'GET', '/api/fungsi');
  const opTpp = (fungsi.json.fungsi || []).find(f => f.kode === 'OPERATOR_TPP');
  const fungsiKunci = await api(sv.base, admin.cookie, 'PUT', '/api/fungsi/' + opTpp.id + '/hak',
    { hak: [{ modul: 'kelola-kritik', lihat: 1, submit: 0, edit: 1, hapus: 0 }] });
  cek('fungsi menolak modul Kelola Kritik & Saran', fungsiKunci.status === 400, fungsiKunci.status);

  // Seksi pejabat wajib Anak/Dewasa.
  const kasubsiUmum = await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'kasubsi_umum236', password: 'uji12345', nama: 'Kasubsi Umum Uji',
      peran: 'KASUBSI_BIMKER', seksi: 'UMUM', nip: '199001012020012360' });
  cek('Kasubsi ber-seksi UMUM ditolak 400', kasubsiUmum.status === 400, JSON.stringify(kasubsiUmum.json));
  const kasiTanpaSeksi = await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'kasi_umum236', password: 'uji12345', nama: 'Kasi Umum Uji',
      peran: 'KASI', nip: '199001012020012361' });
  cek('Kasi tanpa seksi ditolak 400', kasiTanpaSeksi.status === 400, kasiTanpaSeksi.status);

  // Tiap peran tambahan: hak gabungan tampil, terkunci tetap tutup.
  const buatPk = await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'pk_sinkron236', password: 'uji12345', nama: 'PK Sinkron Uji',
      peran: 'PK', jabatan_fungsional: 'PK_MUDA', nip: '199001012020012362' });
  const pkId = buatPk.json.id;
  const pk = await login(sv.base, 'pk_sinkron236', 'uji12345');
  const pilihan = matriks.json.peran_tambahan;
  for (const p of pilihan) {
    await api(sv.base, admin.cookie, 'PUT', '/api/users/' + pkId + '/peran-tambahan',
      { peran_tambahan: [{ peran: p.peran, seksi: p.seksi }] });
    const hak = await api(sv.base, pk.cookie, 'GET', '/api/hak-akses/saya');
    const m = hak.json.modul;
    cek('tambahan ' + p.label + ': modul terkunci tetap tertutup',
      m.users.lihat === false && m['hak-akses'].lihat === false
      && m.fungsi.lihat === false && m['kelola-kritik'].lihat === false
      && m['audit-log'].lihat === false && m.arsip.lihat === false
      && m['admin-fonnte'].lihat === false, JSON.stringify(m['kelola-kritik']));
    if (p.peran === 'OPERATOR_TPP') {
      cek('tambahan Operator TPP: sidang buat/ubah tampil di hak efektif',
        m.sidang.buat === true && m.sidang.ubah === true, JSON.stringify(m.sidang));
      const jadwal = await api(sv.base, pk.cookie, 'POST', '/api/sidang', {});
      cek('tambahan Operator TPP: endpoint jadwal sidang lolos gerbang',
        jadwal.status !== 403, jadwal.status + ' ' + JSON.stringify(jadwal.json));
    }
    if (p.peran === 'KASUBSI_REGISTRASI') {
      cek('tambahan ' + p.label + ': registrasi buat tampil + endpoint lolos',
        m.registrasi.buat === true
        && (await api(sv.base, pk.cookie, 'POST', '/api/registrasi', {})).status !== 403);
    }
    if (p.peran === 'KASUBSI_BIMKEMAS') {
      cek('tambahan ' + p.label + ': pengawasan+izin buat tampil',
        m.pengawasan.buat === true && m.izin.buat === true);
    }
    if (p.peran === 'KASUBSI_BIMKER') {
      cek('tambahan ' + p.label + ': bimker buat tampil', m.bimker.buat === true);
    }
  }
  // Label identik: profil vs daftar user vs pilihan matriks.
  await api(sv.base, admin.cookie, 'PUT', '/api/users/' + pkId + '/peran-tambahan',
    { peran_tambahan: [{ peran: 'KASUBSI_BIMKEMAS', seksi: 'BKA' }] });
  const me = await api(sv.base, pk.cookie, 'GET', '/api/me');
  const users = await api(sv.base, admin.cookie, 'GET', '/api/users');
  const row = (users.json || []).find(u => u.username === 'pk_sinkron236');
  cek('label tugas tambahan identik profil = daftar user = matriks',
    me.json.user.peran_tambahan[0].label === 'Kasubsi Bimbingan Kemasyarakatan Anak'
    && row.peran_tambahan[0].label === me.json.user.peran_tambahan[0].label
    && pilihan.some(p => p.label === me.json.user.peran_tambahan[0].label));
  cek('PK tanpa seksi di daftar user + profil',
    row.seksi === 'UMUM' && me.json.user.seksi === null
    && me.json.user.peran_label === 'Pembimbing Kemasyarakatan',
    JSON.stringify({ seksi: row.seksi, me: me.json.user.seksi, label: me.json.user.peran_label }));
} finally {
  await sv.berhenti();
}
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
