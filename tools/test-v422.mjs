// v4.22 — toast terkunci modal Perencanaan hanya keperluan
// terpilih yang bernomor. Screenshot Fayhsa 29 Des 2026
// 11:00 WIB: Kunjungan Klien bernomor, Kunjungan Penjamin
// belum dibuat terpilih, tetapi toast "sudah terbit —
// perencanaan hanya bisa dilihat" muncul.
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama
    + (ok ? '' : ' ' + String(info).slice(0, 300))); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.50', app.includes("APP_VERSION = 'v5.05'"));
cek('resolver episode satu sumber', server.includes('episodeAlurV422')
  && server.includes('surat_perintah_keperluan') && server.includes('tahap_bukti'));
cek('detail surat dua keperluan + tahap bukti', app.includes('surat_perintah_keperluan')
  && app.includes('a.tahap_bukti'));
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v422-'));
  for (const f of ['server.js', 'hari-libur-skb-2026-2027.json'])
    cpSync(path.join(akar, f), path.join(dir, f));
  for (const dd of ['lib', 'db', 'public'])
    cpSync(path.join(akar, dd), path.join(dir, dd), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  if (existsSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json')))
    cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'),
      path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'),
    path.join(dir, 'node_modules'));
  return dir;
}
async function jalankan(dir) {
  const port = 35600 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v420' };
  delete env.FONNTE_TOKEN; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_MODE_SIMULASI;
  const anak = spawn('node', ['server.js'],
    { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluar = '';
  anak.stdout.on('data', x => { keluar += x; });
  anak.stderr.on('data', x => { keluar += x; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 240000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null)
      throw new Error('server uji mati:\n' + keluar.slice(-2000));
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
    headers: { Cookie: cookie,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) {}
  return { ok: r.ok, status: r.status, json, teks };
}


console.log('== Sandbox kasus screenshot ==');
const dir = buatSandbox();
const sv = await jalankan(dir);
try {
  const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
  cek('login PK', pk.ok, pk.status);
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.exec('PRAGMA busy_timeout=10000');
  const kid = Number(db.prepare(`INSERT INTO klien
    (nama,kategori,jenis_kelamin,tgl_lahir,alamat,no_registrasi,jenis_program)
    VALUES (?,?,?,?,?,?,?)`).run('Klien Uji 422','Dewasa','L','1990-05-01',
    'Jl Uji 422','0001/DW/XII/2026','PB').lastInsertRowid);
  const regId = Number(db.prepare(`INSERT INTO registrasi
    (klien_id,jenis_masuk,tahap,tgl_diterima,pemohon,created_at)
    VALUES (?,?,?,?,?,?)`).run(kid,'PERMINTAAN_LITMAS','SELESAI',
    '2026-12-29','Lapas Contoh','2026-12-29 08:00:00').lastInsertRowid);
  // Baris alur registrasi saja persis screenshot: tanpa
  // litmas/kedudukan/pk, tahap Usulan Masuk, satu event.
  const alurId = Number(db.prepare(`INSERT INTO alur_kasus
    (klien_id,registrasi_id,jenis_usulan,tahap,status,created_at,updated_at)
    VALUES (?,?,?,?,?,?,?)`).run(kid,regId,'Litmas','USULAN_MASUK','BERJALAN',
    '2026-12-29 08:00:00','2026-12-29 08:00:00').lastInsertRowid);
  db.prepare(`INSERT INTO alur_event (alur_id,jenis,judul,created_at)
    VALUES (?,?,?,?)`).run(alurId,'USULAN','Usulan masuk — PERMINTAAN_LITMAS',
    '2026-12-29 08:00:00');
  const kedId = Number(db.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,status,pk_id,created_at)
    VALUES (?,?,?,?,?,?,?,?)`).run(kid,'PASCA_AJUDIKASI','Litmas PB','PB',
    '2026-12-29','Aktif',pk.id,'2026-12-29 09:00:00').lastInsertRowid);
  const litId = Number(db.prepare(`INSERT INTO litmas
    (klien_id,jenis_litmas,deadline,status,tgl_registrasi,pemohon,pk_id,
     no_permintaan,created_at) VALUES (?,?,?,?,?,?,?,?,?)`).run(kid,'PB',
    '2027-01-07','Selesai','2026-12-29','Lapas Contoh',pk.id,
    '426/Lit.PB/08/XII/2026','2026-12-29 09:00:00').lastInsertRowid);
  db.prepare(`INSERT INTO tugas_pk (pk_id,klien_id,kedudukan_id,litmas_id,
    jenis_tugas,status,tgl_dibuat,created_at) VALUES (?,?,?,?,?,?,?,?)`)
    .run(pk.id,kid,kedId,litId,'Laksanakan Litmas PB','DIPROSES',
      '2026-12-29 09:05:00','2026-12-29 09:05:00');
  for (const [jenis,tgl] of [['Foto Wawancara Klien','2026-12-29 10:00:00'],
      ['Foto Penjamin','2026-12-29 10:10:00'],
      ['Laporan Litmas Draft','2026-12-29 10:20:00']])
    db.prepare(`INSERT INTO dokumen (klien_id,litmas_id,jenis,nama_asli,
      nama_file,created_at) VALUES (?,?,?,?,?,?)`)
      .run(kid,litId,jenis,'uji.pdf','uji.pdf',tgl);
  try { db.prepare(`INSERT INTO anev_penugasan
    (litmas_id,pemeriksa_id,status,tgl_ditugaskan) VALUES (?,?,?,?)`)
    .run(litId,pk.id,'DITUGASKAN','2026-12-29 10:30:00'); } catch(e) {}
  for (const [urut,kep] of [[1,'KUNJUNGAN_KLIEN'],[2,'KUNJUNGAN_PENJAMIN']])
    db.prepare(`INSERT INTO buku_surat_perintah
      (tahun,urut,nomor,klasifikasi,tanggal_surat,perihal,pic_id,status,
       litmas_id,keperluan_sprint,tanggal_pelaksanaan)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(2026,urut,
      'WP.10.PAS.8/PK.07.01/'+urut,'PK.07.01','2026-12-29','Uji 422',
      pk.id,'TERCATAT',litId,kep,'2026-12-29');
  db.close();
  const r = await api(sv.base, pk.cookie, 'GET', '/api/alur/' + alurId);
  cek('detail 200', r.ok, r.teks);
  const a = r.json || {};
  cek('tahap bukan Usulan Masuk (Anev)', a.tahap_monitoring === 'ANEV', a.tahap_monitoring);
  cek('PK terisi', !!a.pk_nama, a.pk_nama);
  cek('litmas tertaut', Number(a.litmas_id) === litId, a.litmas_id);
  cek('checkpoint 8 Litmas', (a.checkpoint_tahap||[]).length === 8,
    JSON.stringify(a.checkpoint_tahap));
  cek('checkpoint assign+bukti+draft sudah',
    ['assign_penunjukan','bukti','draft'].every(k =>
      (a.checkpoint_tahap||[]).find(c=>c.kode===k)?.sudah),
    JSON.stringify(a.checkpoint_tahap));
  cek('surat perintah dua keperluan bernomor',
    (a.surat_perintah_keperluan||[]).length === 2
    && a.surat_perintah_keperluan.every(k=>k.nomor),
    JSON.stringify(a.surat_perintah_keperluan));
  cek('bukti dua tahap tampil', (a.tahap_bukti||[]).length === 2,
    JSON.stringify(a.tahap_bukti));
  cek('pelaksanaan terisi', !!a.pelaksanaan);
  cek('timeline lebih dari usulan', (a.events||[]).length >= 4,
    JSON.stringify(a.events));
  const daftar = await api(sv.base, pk.cookie, 'GET',
    '/api/alur?klien_id=' + kid);
  const baris = (Array.isArray(daftar.json) ? daftar.json : [])
    .find(x => Number(x.id) === alurId) || {};
  cek('daftar Monitoring sinkron tahap+PK',
    baris.tahap_monitoring === 'ANEV' && !!baris.pk_nama,
    JSON.stringify(baris));
} finally { await sv.berhenti(); }
console.log(`\n${lulus}/${lulus+gagal} lulus`);
process.exit(gagal ? 1 : 0);
