// v5.21 — pemberitahuan Tugas Saya hilang sesudah dibaca
// atau tindak lanjutnya selesai (Fayhsa 31 Des 2026
// 16:09 WIB "pemberitahuan di tugas saya itu gak ilang
// sampe kapan ?"): panel hanya belum dibaca, duplikat
// persis digabung, tandai dibaca per baris/semua langsung
// hilang, pemberitahuan nomor surat keluar hilang sendiri
// begitu PDF final Srikandi terunggah.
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
cek('APP_VERSION v5.21', app.includes("APP_VERSION = 'v5.31'"));
cek('panel: hint hilang + tandai per baris + semua',
  app.includes('Hilang sesudah dibaca atau tindak lanjutnya selesai.')
  && app.includes('Tandai Semua Dibaca')
  && app.includes('persuratanBacaNotifikasi(${n.id})'));
cek('server satu sumber tampil panel + badge',
  server.includes('notifikasiTampilRowsV521')
  && server.includes('laporanFinalTeruploadV177(p.litmas_id)'));

const tidur = ms => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v521-'));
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
const port = 35521 + Math.floor(Math.random() * 200);
const env = { ...process.env, PORT: String(port),
  SESSION_SECRET: 'uji-v521-sandbox-saja' };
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
  const ambil = async (jalur, opsi = {}) => {
    const r = await fetch(base + jalur, { ...opsi,
      headers: { 'Content-Type': 'application/json',
        Cookie: admin.cookie } });
    return { status: r.status, ok: r.ok,
      body: await r.json().catch(() => ({})) };
  };
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.exec('PRAGMA busy_timeout=10000');
  const adminId = db.prepare("SELECT id FROM users WHERE username='admin'").get().id;
  const klienId = Number(db.prepare(`INSERT INTO klien
    (nama,kategori,jenis_kelamin,tgl_lahir,alamat,no_registrasi,jenis_program,status)
    VALUES ('Contoh521 Klien','Dewasa','L','1990-05-01','Jl Uji 521','UJI521-A','PB','Aktif')`)
    .run().lastInsertRowid);
  const litmasId = Number(db.prepare(`INSERT INTO litmas
    (klien_id,jenis_litmas,status,tgl_permintaan,tgl_registrasi,pemohon,no_permintaan,pk_id)
    VALUES (?,'PB','Diproses','2026-12-20','2026-12-20','Lapas Contoh','LIT521-A',?)`)
    .run(klienId, adminId).lastInsertRowid);
  const sidangId = Number(db.prepare(
    "INSERT INTO sidang_tpp (tanggal,status) VALUES ('2026-12-31','Terjadwal')")
    .run().lastInsertRowid);
  const pesertaId = Number(db.prepare(`INSERT INTO sidang_klien
    (sidang_id,litmas_id,klien_id,keputusan) VALUES (?,?,?,'Disetujui')`)
    .run(sidangId, litmasId, klienId).lastInsertRowid);
  const permintaanId = Number(db.prepare(`INSERT INTO permintaan_nomor_surat
    (litmas_id,pk_id,status,nomor) VALUES (?,?,'SELESAI','WP.10.PAS.8/T/PK.07.01/5/2026')`)
    .run(litmasId, adminId).lastInsertRowid);
  const ins = db.prepare(`INSERT INTO notifikasi_sistem
    (user_id,jenis,judul,isi,ref_tabel,ref_id,dibaca_pada)
    VALUES (?,?,?,?,?,?,?)`);
  // Tiga duplikat persis belum dibaca (kasus screenshot Fayhsa),
  // satu sudah dibaca, satu pemberitahuan lain belum dibaca.
  for (let i = 0; i < 3; i++)
    ins.run(adminId, 'NOMOR_SURAT_KELUAR', 'Nomor Surat Keluar terbit',
      'Nomor WP.10.PAS.8/T/PK.07.01/5/2026 sudah menempel di Tugas Saya.',
      'permintaan_nomor_surat', permintaanId, null);
  ins.run(adminId, 'NOMOR_SURAT_KELUAR', 'Sudah dibaca lama',
    'Tidak boleh tampil lagi.', 'permintaan_nomor_surat', permintaanId,
    '2026-12-31 15:00:00');
  ins.run(adminId, 'LAIN', 'Pemberitahuan lain', 'Isi lain.', null, null, null);
  db.close();

  let notif = await ambil('/api/notifikasi');
  cek('panel hanya belum dibaca, duplikat digabung ×3',
    notif.body.rows.length === 2
    && notif.body.rows.some(r => r.jumlah === 3)
    && !notif.body.rows.some(r => r.judul === 'Sudah dibaca lama'),
    JSON.stringify(notif.body));
  let badge = await ambil('/api/notifikasi/badge');
  cek('badge sama jumlah baris panel', badge.body.belum_dibaca === 2,
    JSON.stringify(badge.body));

  const idDup = notif.body.rows.find(r => r.jumlah === 3).id;
  await ambil('/api/notifikasi/baca', { method: 'POST',
    body: JSON.stringify({ id: idDup }) });
  notif = await ambil('/api/notifikasi');
  cek('tandai dibaca satu baris: grup duplikat hilang, lain tetap',
    notif.body.rows.length === 1
    && notif.body.rows[0].judul === 'Pemberitahuan lain',
    JSON.stringify(notif.body));

  await ambil('/api/notifikasi/baca', { method: 'POST',
    body: JSON.stringify({}) });
  notif = await ambil('/api/notifikasi');
  badge = await ambil('/api/notifikasi/badge');
  cek('tandai semua dibaca: panel + badge kosong',
    notif.body.rows.length === 0 && badge.body.belum_dibaca === 0,
    JSON.stringify(notif.body) + JSON.stringify(badge.body));

  // Pemberitahuan nomor baru, lalu PDF final Srikandi
  // terunggah: hilang sendiri walau belum dibaca.
  const db2 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db2.exec('PRAGMA busy_timeout=10000');
  db2.prepare(`INSERT INTO notifikasi_sistem
    (user_id,jenis,judul,isi,ref_tabel,ref_id) VALUES (?,?,?,?,?,?)`)
    .run(adminId, 'NOMOR_SURAT_KELUAR', 'Nomor Surat Keluar terbit',
      'Nomor baru untuk Litmas ini.', 'permintaan_nomor_surat', permintaanId);
  db2.close();
  notif = await ambil('/api/notifikasi');
  cek('pemberitahuan nomor tampil sebelum final terunggah',
    notif.body.rows.length === 1, JSON.stringify(notif.body));
  const db3 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db3.exec('PRAGMA busy_timeout=10000');
  const finalId = Number(db3.prepare(`INSERT INTO finalisasi_laporan
    (sidang_id,litmas_id,status) VALUES (?,?,'SELESAI')`)
    .run(sidangId, litmasId).lastInsertRowid);
  db3.prepare(`INSERT INTO finalisasi_peserta
    (finalisasi_id,sidang_klien_id,litmas_id,klien_id,status,dokumen_id)
    VALUES (?,?,?,?,'SELESAI',999)`)
    .run(finalId, pesertaId, litmasId, klienId);
  db3.close();
  notif = await ambil('/api/notifikasi');
  badge = await ambil('/api/notifikasi/badge');
  cek('final Srikandi terunggah: pemberitahuan hilang sendiri',
    notif.body.rows.length === 0 && badge.body.belum_dibaca === 0,
    JSON.stringify(notif.body) + JSON.stringify(badge.body));
} catch (e) { console.log('GALAT', e.message);
  console.log(log.slice(-2500)); gagal++; }
finally {
  anak.kill('SIGTERM');
  const b = Date.now() + 10000;
  while (anak.exitCode === null && Date.now() < b) await tidur(200);
  if (anak.exitCode === null) anak.kill('SIGKILL');
}
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
