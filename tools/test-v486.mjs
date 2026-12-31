// v4.86 — audit menu PK pejabat + operator (Fayhsa 31 Des 2026
// 02:38 WIB): menu khusus pekerjaan PK (Tugas Saya, Klien
// Bimbingan, Anev, Asesmen Manual) tidak muncul untuk pejabat
// (Kepala/Kasi/semua Kasubsi) dan operator (Fungsional Umum,
// fungsi, peran tambahan); Kasubsi/operator Registrasi juga
// tanpa menu domain Bimkemas/Bimker. PK utama tetap penuh.
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + String(i).slice(0, 400))); };
const tidur = ms => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
cek('APP_VERSION v4.86', app.includes("APP_VERSION = 'v5.06'"));
cek('lantai menu PK web pejabat+operator, PK utama tetap',
  app.includes("const MENU_PK_V486 = ['tugas-saya', 'klien-bimbingan', 'asesmen-manual', 'anev']")
  && app.includes('menuTersembunyiAuditV486(k)')
  && app.includes("ME.peran === 'PK'"));
cek('Kasubsi Registrasi tanpa domain Bimkemas/Bimker web',
  app.includes('MENU_DOMAIN_BIMKEMAS_BIMKER_V486')
  && app.includes('hanyaRegistrasiV486()'));
cek('alamat langsung menu tersembunyi diarahkan Beranda',
  app.includes('menuTersembunyiAuditV486(view)'));
cek('tombol Buka Anev pejabat dialihkan Monitoring Litmas',
  app.includes("menuPkTersembunyiV486('anev')")
  && app.includes('Monitoring Litmas →'));
cek('server aturan inti anev/asesmen hanya PK+Admin',
  server.includes("anev: { lihat: ['PK', 'ADMIN_TU'] }")
  && server.includes("'asesmen-manual': { lihat: ['PK', 'ADMIN_TU']"));
cek('server fungsi Pejabat tanpa menu PK',
  server.includes("'tugas-saya', 'anev', 'asesmen-manual'"));

const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v486-'));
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
async function jalankan() {
  const port = 33486 + Math.floor(Math.random() * 300);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v486-sandbox' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  const anak = spawn('node', ['server.js'],
    { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = ''; anak.stdout.on('data', d => { log += d; });
  anak.stderr.on('data', d => { log += d; });
  const base = `http://localhost:${port}`;
  for (let i = 0; i < 160; i++) {
    if (anak.exitCode !== null) throw new Error('server mati ' + log.slice(-1200));
    try { const r = await fetch(base + '/'); if (r.ok) break; } catch {}
    await tidur(500);
  }
  await tidur(300);
  return { base, anak, async berhenti() {
    anak.kill('SIGTERM');
    const b = Date.now() + 10000;
    while (anak.exitCode === null && Date.now() < b) await tidur(200);
    if (anak.exitCode === null) anak.kill('SIGKILL');
  } };
}
let sv = await jalankan();
try {
  await sv.berhenti();
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.prepare('UPDATE users SET aktif=1, must_change_password=0').run();
  const pk = db.prepare("SELECT * FROM users WHERE username='pk_contoh'").get();
  // Operator generik: Fungsional Umum + fungsi Operator Registrasi
  // + peran tambahan Kasubsi Registrasi (paling rawan bocor menu PK).
  const opId = Number(db.prepare(`INSERT INTO users
    (username,password_hash,nama,peran,seksi,aktif,must_change_password)
    VALUES ('operator486',?,'Operator486','PEGAWAI','BKD',1,0)`)
    .run(pk.password_hash).lastInsertRowid);
  const fungsiReg = db.prepare(
    "SELECT id FROM fungsi_tugas WHERE kode='OPERATOR_REGISTRASI'").get();
  db.prepare('INSERT OR IGNORE INTO user_fungsi (user_id,fungsi_id) VALUES (?,?)')
    .run(opId, fungsiReg.id);
  db.prepare(`INSERT OR IGNORE INTO user_peran_tambahan
    (user_id,peran,seksi) VALUES (?,'KASUBSI_REGISTRASI','BKD')`).run(opId);
  // Matriks lama yang melanggar: pejabat diberi menu PK + domain.
  db.prepare(`UPDATE hak_akses SET boleh_lihat=1, boleh_buat=1, boleh_ubah=1
    WHERE modul IN ('anev','asesmen-manual')
      AND peran IN ('KEPALA','KASI','KASUBSI_REGISTRASI','KASUBSI_BIMKEMAS','KASUBSI_BIMKER','PEGAWAI')`).run();
  db.prepare(`UPDATE hak_akses SET boleh_lihat=1, boleh_buat=1, boleh_ubah=1
    WHERE modul IN ('pembimbingan','izin','pengawasan','tahap','kelompok','bimker','pelanggaran')
      AND peran='KASUBSI_REGISTRASI'`).run();
  db.close();
  sv = await jalankan();
  const login = async (u, pw) => {
    const r = await fetch(sv.base + '/api/login', { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: u, password: pw }) });
    if (!r.ok) return null;
    return (r.headers.getSetCookie ? r.headers.getSetCookie() : [])
      .map(c => String(c).split(';')[0]).join('; ');
  };
  const hak = async (cookie) => {
    const r = await fetch(sv.base + '/api/hak-akses/saya',
      { headers: { Cookie: cookie || '' } });
    return { r, body: await r.json().catch(() => ({})) };
  };
  const kasus = [
    ['kepala', 'kepala123', 'Kepala'],
    ['kasi_bkd', 'kasi123', 'Kasi'],
    ['kasubsi_reg', 'reg123', 'Kasubsi Registrasi'],
    ['kasubsi_bimkemas_dewasa', 'bimkemas123', 'Kasubsi Bimkemas'],
    ['kasubsi_bimker_dewasa', 'bimker123', 'Kasubsi Bimker'],
    ['operator486', 'pk123', 'Operator Registrasi'],
  ];
  for (const [u, pw, label] of kasus) {
    const c = await login(u, pw);
    const h = await hak(c);
    const m = h.body.modul || {};
    cek(label + ' tanpa menu PK anev/asesmen/tugas-saya',
      !!c && h.r.ok && m.anev && !m.anev.lihat
      && m['asesmen-manual'] && !m['asesmen-manual'].lihat
      && m['tugas-saya'] && !m['tugas-saya'].lihat,
      JSON.stringify({ anev: m.anev, asesmen: m['asesmen-manual'] }));
  }
  // Kasubsi + operator Registrasi tanpa domain Bimkemas/Bimker,
  // tetapi menu registrasi intinya tetap tampil.
  for (const [u, pw, label] of [['kasubsi_reg', 'reg123', 'Kasubsi Registrasi'],
      ['operator486', 'pk123', 'Operator Registrasi']]) {
    const h = await hak(await login(u, pw));
    const m = h.body.modul || {};
    const domain = ['pembimbingan', 'izin', 'pengawasan', 'tahap',
      'kelompok', 'bimker', 'pelanggaran'];
    cek(label + ' tanpa domain Bimkemas/Bimker, Registrasi tetap',
      domain.every(k => m[k] && !m[k].lihat)
      && m.registrasi && m.registrasi.lihat && m.klien && m.klien.lihat
      && m['tugas-pk'] && m['tugas-pk'].lihat,
      JSON.stringify(domain.map(k => [k, m[k] && m[k].lihat])));
  }
  // Kasubsi Bimkemas tetap domainnya sendiri.
  {
    const h = await hak(await login('kasubsi_bimkemas_dewasa', 'bimkemas123'));
    const m = h.body.modul || {};
    cek('Kasubsi Bimkemas tetap Pembimbingan/Pengawasan',
      m.pembimbingan && m.pembimbingan.lihat
      && m.pengawasan && m.pengawasan.lihat);
  }
  // PK utama (walau peran tambahan Kasubsi Registrasi contoh)
  // tetap menu PK + domain pembimbingan.
  {
    const c = await login('pk_contoh', 'pk123');
    const h = await hak(c);
    const m = h.body.modul || {};
    cek('PK utama tetap Anev/Asesmen/Tugas Saya/Pembimbingan',
      !!c && m.anev.lihat && m['asesmen-manual'].lihat
      && m['tugas-saya'].lihat && m.pembimbingan.lihat,
      JSON.stringify({ anev: m.anev, tugas: m['tugas-saya'] }));
    const r = await fetch(sv.base + '/api/anev/antrean',
      { headers: { Cookie: c } });
    cek('endpoint antrean anev PK jalan', r.ok, r.status);
  }
  // Endpoint menu PK pejabat/operator ditolak server.
  for (const [u, pw, label] of [['kasubsi_reg', 'reg123', 'Kasubsi Registrasi'],
      ['operator486', 'pk123', 'Operator'], ['kepala', 'kepala123', 'Kepala']]) {
    const c = await login(u, pw);
    const r1 = await fetch(sv.base + '/api/anev/antrean',
      { headers: { Cookie: c } });
    const r2 = await fetch(sv.base + '/api/asesmen-manual',
      { headers: { Cookie: c } });
    cek('endpoint anev+asesmen ' + label + ' 403',
      r1.status === 403 && r2.status === 403, r1.status + '/' + r2.status);
  }
  // Admin TU tetap lihat sistem.
  {
    const h = await hak(await login('admin', 'admin123'));
    const m = h.body.modul || {};
    cek('Admin TU tetap Anev/Asesmen lihat',
      m.anev && m.anev.lihat && m['asesmen-manual'] && m['asesmen-manual'].lihat);
  }
} finally { await sv.berhenti(); }
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
