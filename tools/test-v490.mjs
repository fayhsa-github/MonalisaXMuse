// v4.90 — Daftar Klien rapi tidak membingungkan (Fayhsa
// 31 Des 2026 11:47 WIB): satu klien satu baris, kolom
// Layanan, label Litmas Reintegrasi/Pendampingan sebelum
// aktif, Pembimbingan PB/CB/Diversi sesudah aktif, tanpa
// tanggal berakhir tidak klien berjalan, interaksi aktif
// tidak muncul/tertutup untuk Belum Aktif/Berakhir.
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
const mobile = readFileSync('../monalisa-mobile/App.js', 'utf8');
for (const f of ['public/app.js', 'server.js',
  'lib/daftar-klien-v490.js', 'lib/paginasi-ringkas-v465.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.90', app.includes("APP_VERSION = 'v5.02'"));
const { labelLayananDaftarV490 } = require('../lib/daftar-klien-v490.js');
const hariIni = '2026-12-31';
cek('belum aktif: Pendampingan + Litmas Reintegrasi PB satu baris label',
  JSON.stringify(labelLayananDaftarV490({ keaktifan: 'belum_aktif',
    litmas: [{ jenis_litmas: 'PB', status: 'Diproses' }],
    pendampingan: [{ status: 'Berjalan' }],
    jenisProgram: 'PB', hariIni }))
    === JSON.stringify(['Pendampingan', 'Litmas Reintegrasi PB']));
cek('sidang = Litmas Sidang Pengadilan, bukan SIDANG',
  labelLayananDaftarV490({ keaktifan: 'litmas_saja',
    litmas: [{ jenis_litmas: 'SIDANG', status: 'Diproses' }],
    jenisProgram: 'SIDANG', hariIni })[0]
    === 'Litmas Sidang Pengadilan');
cek('aktif: Pembimbingan PB + Pendampingan',
  JSON.stringify(labelLayananDaftarV490({ keaktifan: 'aktif',
    kedudukan: [{ jenis: 'Pembimbingan', program: 'PB',
      status: 'Aktif', tgl_akhir: '2027-12-31' }],
    pendampingan: [{ status: 'Berjalan' }],
    jenisProgram: 'PB', hariIni }))
    === JSON.stringify(['Pembimbingan PB', 'Pendampingan']));
cek('aktif Diversi + CB label lengkap',
  labelLayananDaftarV490({ keaktifan: 'aktif',
    kedudukan: [{ jenis: 'Pembimbingan', program: 'DIVERSI',
      status: 'Aktif', tgl_akhir: '2027-06-30' }],
    jenisProgram: 'DIVERSI', hariIni })[0] === 'Pembimbingan Diversi'
  && labelLayananDaftarV490({ keaktifan: 'aktif',
    kedudukan: [{ jenis: 'Pembimbingan', program: 'CB',
      status: 'Aktif', tgl_akhir: '2027-06-30' }],
    jenisProgram: 'CB', hariIni })[0] === 'Pembimbingan CB');
cek('berakhir tanpa tanggal berakhir: label riwayat di arsip saja',
  labelLayananDaftarV490({ keaktifan: 'berakhir',
    kedudukan: [{ jenis: 'Pembimbingan', program: 'PB',
      status: 'Aktif', tgl_akhir: null }],
    jenisProgram: 'PB', hariIni })[0] === 'Pembimbingan PB');
  // gerbang tidak-berjalan dibuktikan sandbox di bawah
cek('web kolom Layanan, bukan Program; v4.92 filter layanan menu lain dihapus',
  app.includes('<th>Layanan</th>')
  && app.includes("daftar: '1'")
  && !app.includes("klienFilterChange('layanan'")
  && !app.includes('Semua program'));
cek('web tab jadwal interaksi hanya Aktif Bimbingan',
  app.includes("k.keaktifan === 'aktif' ? `<button class=\"primary sm\" onclick=\"openJadwalModal")
  && app.includes("k.keaktifan === 'aktif' && j.status === 'Terjadwal'")
  && app.includes('hanya riwayat; interaksi pembimbingan tidak bisa dilakukan'));
cek('mobile label Layanan + penanda bundle',
  mobile.includes('label="Layanan"')
  && mobile.includes('layanan_daftar')
  && mobile.includes('daftar klien layanan rapi'));

// --- sandbox generik ---
const tidur = ms => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v490-'));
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
const port = 35490 + Math.floor(Math.random() * 200);
const env = { ...process.env, PORT: String(port),
  SESSION_SECRET: 'uji-v490-sandbox-saja' };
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
    h.id = h.body.user?.id; return h;
  };
  const admin = await login('admin', 'admin123');
  cek('login Admin sandbox', admin.ok, JSON.stringify(admin.body).slice(0, 200));
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.exec('PRAGMA busy_timeout=10000');
  const buatKlien = (nama, kategori, program, noreg, lama) =>
    Number(db.prepare(`INSERT INTO klien
      (nama,kategori,jenis_kelamin,tgl_lahir,alamat,no_registrasi,
       no_register_lama,jenis_program,status)
      VALUES (?,?, 'L','1990-05-01','Jl Uji 490',?,?,?,'Aktif')`)
      .run(nama, kategori, noreg, lama || null, program).lastInsertRowid);
  const a = buatKlien('Contoh490 BelumAktif', 'Dewasa', 'PB', 'UJI490-A');
  db.prepare(`INSERT INTO litmas (klien_id,jenis_litmas,status,tgl_registrasi,pemohon)
    VALUES (?,'PB','Diproses','2026-12-20','Lapas Contoh')`).run(a);
  db.prepare(`INSERT INTO pendampingan (klien_id,jenis,status)
    VALUES (?,'Kepolisian','Berjalan')`).run(a);
  const b = buatKlien('Contoh490 Sidang', 'Anak', 'SIDANG', 'UJI490-B');
  db.prepare(`INSERT INTO litmas (klien_id,jenis_litmas,status,tgl_registrasi,pemohon)
    VALUES (?,'SIDANG','Diproses','2026-12-20','Pengadilan Contoh')`).run(b);
  const c = buatKlien('Contoh490 AktifPB', 'Dewasa', 'PB', 'UJI490-C', 'PB.001/2026');
  db.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,tgl_akhir,status)
    VALUES (?,'PASCA_AJUDIKASI','Pembimbingan','PB','2026-06-01','2027-12-31','Aktif')`).run(c);
  const d = buatKlien('Contoh490 TanpaAkhir', 'Dewasa', 'PB', 'UJI490-D', 'PB.002/2026');
  db.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,tgl_akhir,status)
    VALUES (?,'PASCA_AJUDIKASI','Pembimbingan','PB','2026-06-01',NULL,'Aktif')`).run(d);
  db.close();
  const ambil = async (qs) => {
    const r = await fetch(base + '/api/klien?' + qs,
      { headers: { Cookie: admin.cookie } });
    return { ok: r.ok, body: await r.json().catch(() => ({})) };
  };
  const semua = await ambil('ringkas=1&limit=50&q=Contoh490');
  const rows = semua.body.rows || [];
  const cari = id => rows.find(r => r.id === id);
  cek('satu klien satu baris walau dua layanan',
    rows.filter(r => r.id === a).length === 1
    && JSON.stringify(cari(a)?.layanan_daftar)
      === JSON.stringify(['Pendampingan', 'Litmas Reintegrasi PB'])
    && cari(a)?.keaktifan === 'belum_aktif',
    JSON.stringify(cari(a)));
  cek('sidang tampil Litmas Sidang Pengadilan',
    cari(b)?.layanan_daftar?.[0] === 'Litmas Sidang Pengadilan'
    && cari(b)?.keaktifan === 'litmas_saja', JSON.stringify(cari(b)));
  cek('aktif tampil Pembimbingan PB',
    cari(c)?.layanan_daftar?.[0] === 'Pembimbingan PB'
    && cari(c)?.keaktifan === 'aktif', JSON.stringify(cari(c)));
  const berjalan = await ambil('ringkas=1&limit=50');
  cek('tanpa tanggal berakhir tidak di klien berjalan',
    !(berjalan.body.rows || []).some(r => r.id === d),
    JSON.stringify((berjalan.body.rows || []).map(r => r.id)));
  const arsip = await ambil('ringkas=1&limit=50&keaktifan=arsip&q=Contoh490');
  cek('tanpa tanggal berakhir masuk Arsip Berakhir',
    (arsip.body.rows || []).some(r => r.id === d
      && r.keaktifan === 'berakhir'), JSON.stringify(arsip.body.rows));
  const fPemb = await ambil('ringkas=1&limit=50&layanan=pembimbingan&q=Contoh490');
  cek('filter Pembimbingan hanya Aktif Bimbingan bertanggal berakhir',
    (fPemb.body.rows || []).some(r => r.id === c)
    && !(fPemb.body.rows || []).some(r => r.id === d || r.id === a),
    JSON.stringify(fPemb.body.rows));
  const fLit = await ambil('ringkas=1&limit=50&layanan=litmas_reintegrasi&q=Contoh490');
  cek('filter Litmas Reintegrasi menemukan belum aktif',
    (fLit.body.rows || []).some(r => r.id === a),
    JSON.stringify(fLit.body.rows));
  const detail = await fetch(base + '/api/klien/' + a,
    { headers: { Cookie: admin.cookie } });
  const dj = await detail.json().catch(() => ({}));
  cek('Profil label layanan sama Daftar Klien',
    JSON.stringify(dj.layanan_daftar)
      === JSON.stringify(['Pendampingan', 'Litmas Reintegrasi PB']),
    JSON.stringify(dj.layanan_daftar));
  const jadwal = await fetch(base + '/api/jadwal', { method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: admin.cookie },
    body: JSON.stringify({ klien_id: a, jenis: 'Wajib Lapor',
      tanggal: '2027-01-10' }) });
  cek('jadwal wajib lapor Belum Aktif ditolak server',
    !jadwal.ok, 'status ' + jadwal.status);
  const catatan = await fetch(base + '/api/catatan-bimbingan',
    { method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: admin.cookie },
      body: JSON.stringify({ klien_id: d, tanggal: '2026-12-31',
        catatan: 'Uji v490' }) });
  cek('catatan bimbingan tanpa tanggal berakhir/Berakhir ditolak',
    !catatan.ok, 'status ' + catatan.status);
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
