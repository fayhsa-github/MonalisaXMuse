// v4.91 — kartu Beranda PK sederhana (Fayhsa 31 Des 2026
// 11:52 WIB): tiga kartu saja Litmas berjalan, Pendampingan
// berjalan, Klien Aktif Bimbingan; info disesuaikan (tenggat
// Litmas, jadwal hari ini + berakhir 30 hari di kartu aktif).
// Kartu ramai lama (klien berjalan + arsip/residivis) hanya
// peran non-PK.
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + String(i).slice(0, 400))); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.91', app.includes("APP_VERSION = 'v5.15'"));
const pkBlok = app.slice(app.indexOf('${isPK ? `<div class="grid-3"'),
  app.indexOf("` : `<div class=\"grid\">")); // v4.98 kartu di panel Ringkasan
cek('kartu PK tiga: Litmas + Pendampingan + Aktif Bimbingan',
  pkBlok.includes('Litmas berjalan')
  && pkBlok.includes('Pendampingan berjalan')
  && pkBlok.includes('Klien Aktif Bimbingan')
  && pkBlok.includes('grid-3'), pkBlok.slice(0, 300));
cek('kartu PK tanpa arsip/residivis/klien berjalan ramai',
  !pkBlok.includes('Arsip Berakhir')
  && !pkBlok.includes('Residivis')
  && !pkBlok.includes('Klien berjalan beban kasus')
  && !pkBlok.includes('Litmas Saja'));
cek('info kartu PK disesuaikan',
  pkBlok.includes('mendekati tenggat')
  && pkBlok.includes('Kepolisian • Kejaksaan • Pengadilan')
  && pkBlok.includes('Jadwal hari ini:')
  && pkBlok.includes('Berakhir 30 hari:'));
cek('klik kartu PK ke menu terkait',
  pkBlok.includes('bukaLitmasBerjalan()')
  && pkBlok.includes("show('pendampingan')")
  && pkBlok.includes("bukaKlienKeaktifan('aktif')"));
cek('server dashboard kirim pendampinganBerjalan scope menu',
  server.includes('pendampinganBerjalan')
  && server.includes('pendampinganScopeWhere(req.user)')
  && server.includes('litmasJalan, pendampinganBerjalan,'));

// --- sandbox generik ---
const tidur = ms => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v491-'));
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
symlinkSync(path.join(akar, 'node_modules'),
  path.join(dir, 'node_modules'));
const port = 35491 + Math.floor(Math.random() * 200);
const env = { ...process.env, PORT: String(port),
  SESSION_SECRET: 'uji-v491-sandbox-saja' };
delete env.FONNTE_TOKEN; delete env.MONALISA_CONFIG_INSTANSI;
delete env.MONALISA_MODE_SIMULASI;
let anak = null, log = '';
const jalankan = async () => {
  anak = spawn('node', ['server.js'],
    { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  anak.stdout.on('data', d => { log += d; });
  anak.stderr.on('data', d => { log += d; });
  for (let i = 0; i < 160; i++) {
    if (anak.exitCode !== null) throw new Error('server mati ' + log.slice(-1200));
    try { const r = await fetch(`http://localhost:${port}/`);
      if (r.ok) return; } catch {}
    await tidur(500);
  }
  throw new Error('server tidak naik ' + log.slice(-1200));
};
const berhenti = async () => {
  if (!anak || anak.exitCode !== null) return;
  anak.kill('SIGTERM');
  const b = Date.now() + 10000;
  while (anak.exitCode === null && Date.now() < b) await tidur(200);
  if (anak.exitCode === null) anak.kill('SIGKILL');
};
try {
  await jalankan(); await tidur(300); await berhenti();
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.exec('PRAGMA busy_timeout=10000');
  const pk = db.prepare(
    "SELECT * FROM users WHERE username='pk_contoh'").get();
  cek('seed PK contoh ada', !!pk);
  db.prepare('UPDATE users SET must_change_password=0 WHERE id=?')
    .run(pk.id);
  const buatKlien = (nama, pkId) => Number(db.prepare(`INSERT INTO klien
      (nama,kategori,jenis_kelamin,tgl_lahir,alamat,no_registrasi,
       jenis_program,status,pk_id)
      VALUES (?,'Anak','L','2010-05-01','Jl Uji 491',?,'PENDAMPINGAN','Aktif',?)`)
    .run(nama, 'UJI491-' + nama.slice(-1), pkId).lastInsertRowid);
  const a = buatKlien('Contoh491 A', String(pk.id));
  const b = buatKlien('Contoh491 B', null);
  // Pendampingan berjalan milik PK (pk_id pendampingan),
  // selesai ber-hasil tidak dihitung, milik orang lain tidak.
  db.prepare(`INSERT INTO pendampingan (klien_id,jenis,status,pk_id)
    VALUES (?,'Kepolisian','Berjalan',?)`).run(a, pk.id);
  db.prepare(`INSERT INTO pendampingan (klien_id,jenis,status,pk_id,hasil)
    VALUES (?,'Kejaksaan','Berjalan',?,'Sudah dilaksanakan')`).run(a, pk.id);
  db.prepare(`INSERT INTO pendampingan (klien_id,jenis,status,pk_id)
    VALUES (?,'Pengadilan','Selesai',?)`).run(a, pk.id);
  db.prepare(`INSERT INTO pendampingan (klien_id,jenis,status)
    VALUES (?,'Kepolisian','Berjalan')`).run(b);
  db.close();
  await jalankan(); await tidur(300);
  const login = async (username, password) => {
    const mentah = async pw => {
      const r = await fetch(`http://localhost:${port}/api/login`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password: pw }) });
      return { ok: r.ok,
        cookie: (r.headers.getSetCookie ? r.headers.getSetCookie() : [])
          .map(c => String(c).split(';')[0]).join('; '),
        body: await r.json().catch(() => ({})) };
    };
    let h = await mentah(password);
    if (!h.ok) h = await mentah(password + 'X1');
    if (h.ok && h.body.user?.must_change_password) {
      await fetch(`http://localhost:${port}/api/change-password`,
        { method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: h.cookie },
          body: JSON.stringify({ lama: password, baru: password + 'X1' }) });
      h = await mentah(password + 'X1');
    }
    return h;
  };
  const pkLogin = await login('pk_contoh', 'pk123');
  cek('login PK sandbox', pkLogin.ok,
    JSON.stringify(pkLogin.body).slice(0, 200));
  const dashPk = await (await fetch(
    `http://localhost:${port}/api/dashboard`,
    { headers: { Cookie: pkLogin.cookie } })).json();
  cek('dashboard PK pendampinganBerjalan hanya miliknya belum selesai',
    dashPk.pendampinganBerjalan === 1,
    JSON.stringify(dashPk.pendampinganBerjalan));
  cek('dashboard PK tetap kirim litmas + aktif untuk kartu',
    typeof dashPk.litmasJalan === 'number'
    && typeof dashPk.klienAktif === 'number'
    && Array.isArray(dashPk.jadwalHariIni));
  const admin = await login('admin', 'admin123');
  const dashAdmin = await (await fetch(
    `http://localhost:${port}/api/dashboard`,
    { headers: { Cookie: admin.cookie } })).json();
  cek('dashboard Admin pendampinganBerjalan semua belum selesai',
    dashAdmin.pendampinganBerjalan === 2,
    JSON.stringify(dashAdmin.pendampinganBerjalan));
} catch (e) { console.log('GALAT', e.message);
  console.log(log.slice(-2500)); gagal++;
} finally { await berhenti(); }
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
