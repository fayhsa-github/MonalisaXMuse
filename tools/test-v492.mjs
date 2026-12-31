// v4.92 — rumah tiap daftar (Fayhsa 31 Des 2026 11:55 WIB):
// Daftar Klien aktif bimbingan + berakhir, Litmas daftar
// semua Litmas, Pendampingan daftar klien pendampingan,
// Pengawasan daftar klien yang dilakukan pengawasan.
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
const require = createRequire(import.meta.url);
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + String(i).slice(0, 400))); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
for (const f of ['public/app.js', 'server.js',
  'lib/daftar-menu-v492.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.92', app.includes("APP_VERSION = 'v5.15'"));
const { keaktifanDaftarKlienV492, kelompokPerKlienV492 } =
  require('../lib/daftar-menu-v492.js');
cek('unit Daftar Klien hanya aktif/berakhir',
  keaktifanDaftarKlienV492('') === 'aktif'
  && keaktifanDaftarKlienV492('belum_aktif') === 'aktif'
  && keaktifanDaftarKlienV492('litmas_saja') === 'aktif'
  && keaktifanDaftarKlienV492('semua') === 'aktif'
  && keaktifanDaftarKlienV492('arsip') === 'berakhir');
const grupUnit = kelompokPerKlienV492([
  { klien_id: 1, id: 3, jalan: 1 }, { klien_id: 1, id: 2, jalan: 0 },
  { klien_id: 2, id: 1, jalan: 1 }], r => !!r.jalan);
cek('unit satu klien satu grup, wakil episode pertama/terbaru',
  grupUnit.length === 2 && grupUnit[0].wakil.id === 3
  && grupUnit[0].jumlah === 2 && grupUnit[0].jumlah_berjalan === 1);
cek('web Daftar Klien Aktif/Berakhir saja',
  app.includes('Daftar klien <b>Aktif Bimbingan</b> dan <b>Berakhir</b> saja')
  && app.includes("daftar: '1'")
  && !app.includes('<option value="belum_aktif"')
  && !app.includes("klienFilterChange('layanan'"));
cek('web Litmas bawaan semua Litmas',
  app.includes("tahun: 'semua'")
  && app.includes('Daftar <b>semua Litmas</b> semua tahun dan semua status'));
cek('web Pendampingan daftar klien per_klien',
  app.includes('Daftar <b>klien pendampingan</b>')
  && app.includes("per_klien: '1' }); // v4.92 daftar klien pendampingan")
  && app.includes('jumlah_pendampingan'));
cek('web Pengawasan daftar klien per_klien + cari',
  app.includes('Daftar <b>klien yang dilakukan pengawasan</b>')
  && app.includes("per_klien: '1' }); // v4.92 daftar klien pengawasan")
  && app.includes('jumlah_pengawasan'));
cek('server konteks daftar + per_klien dua menu',
  server.includes('daftarMenu492')
  && server.includes("req.query.per_klien === '1'")
  && server.includes('kelompokPerKlienV492'));

// --- sandbox generik ---
const tidur = ms => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v492-'));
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
const port = 35492 + Math.floor(Math.random() * 200);
const env = { ...process.env, PORT: String(port),
  SESSION_SECRET: 'uji-v492-sandbox' };
delete env.FONNTE_TOKEN; delete env.MONALISA_CONFIG_INSTANSI;
delete env.MONALISA_MODE_SIMULASI;
const anak = spawn('node', ['server.js'],
  { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
let log = ''; anak.stdout.on('data', d => { log += d; });
anak.stderr.on('data', d => { log += d; });
const base = `http://localhost:${port}`;
try {
  for (let i = 0; i < 160; i++) {
    if (anak.exitCode !== null) throw new Error('server mati ' + log.slice(-1200));
    try { const r = await fetch(base + '/'); if (r.ok) break; } catch {}
    await tidur(500);
  }
  await tidur(300);
  const login = async (username, password) => {
    const mentah = async pw => {
      const r = await fetch(base + '/api/login', { method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password: pw }) });
      return { ok: r.ok,
        cookie: (r.headers.getSetCookie ? r.headers.getSetCookie() : [])
          .map(c => String(c).split(';')[0]).join('; '),
        body: await r.json().catch(() => ({})) };
    };
    let h = await mentah(password);
    if (!h.ok) h = await mentah(password + 'X1');
    if (h.ok && h.body.user?.must_change_password) {
      const lama = (await mentah(password)).ok ? password : password + 'X1';
      await fetch(base + '/api/change-password', { method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: h.cookie },
        body: JSON.stringify({ lama, baru: password + 'X1' }) });
      h = await mentah(password + 'X1');
    }
    return h;
  };
  const admin = await login('admin', 'admin123');
  cek('login Admin sandbox', admin.ok, JSON.stringify(admin.body).slice(0, 200));
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.exec('PRAGMA busy_timeout=10000');
  const buatKlien = (nama, kategori, program, noreg, lama) =>
    Number(db.prepare(`INSERT INTO klien
      (nama,kategori,jenis_kelamin,tgl_lahir,alamat,no_registrasi,
       no_register_lama,jenis_program,status)
      VALUES (?,?, 'L','1990-05-01','Jl Uji 492',?,?,?,'Aktif')`)
      .run(nama, kategori, noreg, lama || null, program).lastInsertRowid);
  const belum = buatKlien('Contoh492 Belum', 'Dewasa', 'PB', 'UJI492-A');
  const aktif = buatKlien('Contoh492 Aktif', 'Dewasa', 'PB', 'UJI492-B', 'PB.492/2026');
  const berakhir = buatKlien('Contoh492 Berakhir', 'Dewasa', 'PB', 'UJI492-C', 'PB.493/2026');
  const sidang = buatKlien('Contoh492 Sidang', 'Anak', 'SIDANG', 'UJI492-D');
  db.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,tgl_akhir,status)
    VALUES (?,'PASCA_AJUDIKASI','Pembimbingan','PB','2026-06-01','2027-12-31','Aktif')`).run(aktif);
  db.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,tgl_akhir,status)
    VALUES (?,'PASCA_AJUDIKASI','Pembimbingan','PB','2025-06-01','2026-01-01','Aktif')`).run(berakhir);
  const lit = db.prepare(`INSERT INTO litmas
    (klien_id,jenis_litmas,status,tgl_permintaan,tgl_registrasi,pemohon,no_permintaan)
    VALUES (?,?,?,?,?,?,?)`);
  lit.run(belum, 'PB', 'Diproses', '2026-12-20', '2026-12-20', 'Lapas Contoh', 'LIT492-A');
  lit.run(aktif, 'PB', 'Selesai', '2025-05-01', '2025-05-01', 'Lapas Contoh', 'LIT492-B');
  lit.run(sidang, 'SIDANG', 'Masuk', '2027-01-02', '2027-01-02', 'Pengadilan Contoh', 'LIT492-D');
  const pend = db.prepare(`INSERT INTO pendampingan
    (klien_id,jenis,status,tgl_registrasi,tgl_pendampingan,hasil,no_register)
    VALUES (?,?,?,?,?,?,?)`);
  pend.run(belum, 'Kepolisian', 'Berjalan', '2026-12-01', null, null, 'PEND492-A1');
  pend.run(belum, 'Kejaksaan', 'Selesai', '2026-11-01', '2026-11-02', 'Sudah', 'PEND492-A2');
  pend.run(aktif, 'Pengadilan', 'Selesai', '2026-10-01', '2026-10-02', 'Sudah', 'PEND492-B1');
  const png = db.prepare(`INSERT INTO pengawasan
    (klien_id,jenis_pengawasan,judul,tgl_mulai,tgl_akhir,status,program)
    VALUES (?,?,?,?,?,?,?)`);
  png.run(aktif, 'Berkala', 'Pengawasan Contoh492 Aktif', '2026-12-01', '2027-03-01', 'Aktif', 'PB');
  png.run(aktif, 'Insidentil', 'Pengawasan Contoh492 Lama', '2026-06-01', '2026-07-01', 'Selesai', 'PB');
  png.run(sidang, 'Terpadu', 'Pengawasan Contoh492 Sidang', '2026-12-01', '2027-03-01', 'Aktif', 'DIVERSI');
  db.close();
  const ambil = async (jalur) => {
    const r = await fetch(base + jalur,
      { headers: { Cookie: admin.cookie } });
    return { ok: r.ok, body: await r.json().catch(() => ({})) };
  };
  const ids = d => (d.body.rows || []).map(r => r.id);
  const daftarAktif = await ambil('/api/klien?daftar=1&ringkas=1&limit=50&q=Contoh492');
  cek('Daftar Klien bawaan hanya Aktif Bimbingan',
    JSON.stringify(ids(daftarAktif)) === JSON.stringify([aktif]),
    JSON.stringify(daftarAktif.body.rows));
  const daftarBerakhir = await ambil('/api/klien?daftar=1&keaktifan=arsip&ringkas=1&limit=50&q=Contoh492');
  cek('Daftar Klien filter Berakhir hanya Berakhir',
    JSON.stringify(ids(daftarBerakhir)) === JSON.stringify([berakhir]),
    JSON.stringify(daftarBerakhir.body.rows));
  const daftarLama = await ambil('/api/klien?daftar=1&keaktifan=belum_aktif&ringkas=1&limit=50&q=Contoh492');
  cek('nilai lama belum_aktif tidak membuka himpunan lain di Daftar Klien',
    JSON.stringify(ids(daftarLama)) === JSON.stringify([aktif]),
    JSON.stringify(daftarLama.body.rows));
  const picker = await ambil('/api/klien?ringkas=1&limit=50&q=Contoh492');
  cek('tanpa konteks daftar picker/pencarian lama tetap menemukan semua',
    [belum, aktif, berakhir, sidang].every(id => ids(picker).includes(id)),
    JSON.stringify(ids(picker)));
  const saran = await ambil('/api/klien/saran-nama?daftar=1&keaktifan=aktif&q=Contoh492');
  cek('saran nama Daftar Klien hanya Aktif Bimbingan',
    (saran.body.saran || []).length > 0
    && (saran.body.saran || []).every(r => r.keaktifan === 'aktif'),
    JSON.stringify(saran.body.saran));
  const semuaLitmas = await ambil('/api/litmas?ringkas=1&limit=50&q=Contoh492');
  cek('Litmas tanpa filter tahun/status memuat semua Litmas contoh',
    (semuaLitmas.body.rows || []).length === 3,
    JSON.stringify(semuaLitmas.body.rows));
  const pendKlien = await ambil('/api/pendampingan?per_klien=1&page=1&limit=50&q=Contoh492');
  const barisBelum = (pendKlien.body.rows || []).find(r => Number(r.klien_id) === belum);
  cek('Pendampingan satu baris per klien + jumlah episode',
    pendKlien.body.total === 2
    && (pendKlien.body.rows || []).filter(r => Number(r.klien_id) === belum).length === 1
    && barisBelum?.jumlah_pendampingan === 2
    && barisBelum?.jumlah_berjalan === 1
    && barisBelum?.status_ringkas === 'Berjalan',
    JSON.stringify(pendKlien.body));
  const pendEpisode = await ambil('/api/pendampingan?page=1&limit=50&q=Contoh492');
  cek('tanpa per_klien daftar episode Pendampingan lama tetap',
    pendEpisode.body.total === 3, JSON.stringify(pendEpisode.body.total));
  const pngKlien = await ambil('/api/pengawasan?per_klien=1&page=1&limit=50&q=Contoh492');
  const barisAktif = (pngKlien.body.rows || []).find(r => Number(r.klien_id) === aktif);
  cek('Pengawasan satu baris per klien + jumlah pengawasan',
    pngKlien.body.total === 2
    && (pngKlien.body.rows || []).filter(r => Number(r.klien_id) === aktif).length === 1
    && barisAktif?.jumlah_pengawasan === 2
    && barisAktif?.jumlah_berjalan === 1
    && barisAktif?.status_ringkas === 'Aktif',
    JSON.stringify(pngKlien.body));
  const pngEpisode = await ambil('/api/pengawasan?page=1&limit=50&q=Contoh492');
  cek('tanpa per_klien daftar episode Pengawasan lama tetap + pencarian jalan',
    pngEpisode.body.total === 3, JSON.stringify(pngEpisode.body.total));
} catch (e) { console.log('GALAT', e.message);
  console.log(log.slice(-2500)); gagal++;
} finally {
  anak.kill('SIGTERM');
  const b = Date.now() + 10000;
  while (anak.exitCode === null && Date.now() < b) await tidur(200);
  if (anak.exitCode === null) anak.kill('SIGKILL');
}
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
