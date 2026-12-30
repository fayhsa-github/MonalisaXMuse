// v4.63 — klien lama menerima layanan baru (Fayhsa 29 Des
// 2026 23:12 WIB): registrasi episode baru semua layanan,
// riwayat lama tidak dipaksa alur baru dan tidak ditimpa.
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { DatabaseSync: Database } = require('node:sqlite');
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama + (ok ? '' : ' ' + info)); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); } catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.64', app.includes("APP_VERSION = 'v4.71'"));
cek('Pidana Pengawasan pilihan Assign server + UI',
  server.includes("'Pembimbingan Latihan Kerja Anak', 'Pidana Pengawasan', 'Pidana Kerja Sosial'")
  && app.includes("'Pembimbingan Latihan Kerja Anak', 'Pidana Pengawasan', 'Pidana Kerja Sosial'")
  && !server.includes('bukan Assign Layanan wizard Registrasi'));
cek('episode riwayat tidak dipakai ulang',
  server.includes('legacy_json IS NULL AND no_register_lama IS NULL')
  && server.includes("tgl_akhir >= date('now','localtime')"));
cek('status Selesai hidup lagi episode baru',
  server.includes("status='Registrasi'") && server.includes('Klien lama menerima layanan baru'));
cek('masa pengawasan turunan tanggal akhir',
  server.includes('masa_pengawasan_bulan') && server.includes('1–36 bulan'));

// --- Integrasi sandbox DB segar, data generik ---
const akar = process.cwd();
const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v463-'));
for (const f of ['server.js', 'hari-libur-skb-2026-2027.json'])
  cpSync(path.join(akar, f), path.join(dir, f));
for (const d of ['lib', 'db', 'public'])
  cpSync(path.join(akar, d), path.join(dir, d), { recursive: true });
mkdirSync(path.join(dir, 'tools'), { recursive: true });
cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'),
  path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
mkdirSync(path.join(dir, 'data'), { recursive: true });
mkdirSync(path.join(dir, 'uploads'), { recursive: true });
symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
const port = 33463 + Math.floor(Math.random() * 300);
const env = { ...process.env, PORT: String(port),
  SESSION_SECRET: 'dummy-uji-v463', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
delete env.FONNTE_TOKEN; delete env.MONALISA_CONFIG_INSTANSI;
const anak = spawn('node', ['server.js'],
  { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
let log = ''; anak.stdout.on('data', d => { log += d; });
anak.stderr.on('data', d => { log += d; });
const base = `http://localhost:${port}`;
const tidur = ms => new Promise(r => setTimeout(r, ms));
async function loginMentah(u, p) {
  const r = await fetch(base + '/api/login', { method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: u, password: p }) });
  return { ok: r.ok, cookie: (r.headers.get('set-cookie') || '').split(';')[0],
    body: await r.json().catch(() => ({})) };
}
async function login(u, p) {
  let h = await loginMentah(u, p);
  if (h.ok && h.body.user?.must_change_password) {
    await fetch(base + '/api/change-password', { method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: h.cookie },
      body: JSON.stringify({ lama: p, baru: p + 'X1' }) });
    h = await loginMentah(u, p + 'X1');
  }
  h.id = h.body.user?.id; return h;
}
async function api(cookie, method, url, body) {
  const r = await fetch(base + url, { method,
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const teks = await r.text(); let json = null;
  try { json = JSON.parse(teks); } catch { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}
try {
  for (let i = 0; i < 120; i++) {
    try { const r = await fetch(base + '/'); if (r.ok) break; } catch { /* belum */ }
    await tidur(500);
  }
  const reg = await login('kasubsi_reg', 'reg123');
  const regAnak = await login('kasubsi_reg_anak', 'reg123');
  const pk = await login('fayhsa', 'fayhsa123');
  cek('login registrasi dewasa/anak + PK', reg.ok && regAnak.ok && pk.ok);
  // Klien lama migrasi generik: Dewasa tidak lengkap (tanpa
  // NIK/agama/pekerjaan/dll), Berakhir, Litmas pasif 2024,
  // penjamin lama nama+hubungan saja.
  const db = new Database(path.join(dir, 'data', 'monalisa.db'));
  const kid = Number(db.prepare(`INSERT INTO klien
    (no_registrasi,nama,kategori,no_register_lama,jenis_program,status,tgl_mulai,tgl_akhir)
    VALUES ('0123/DW/I/2024','Klien Lama Uji463','Dewasa','PB/123/2024','PB','Selesai','2024-01-10','2025-01-10')`)
    .run().lastInsertRowid);
  const kedLama = Number(db.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,tgl_akhir,status)
    VALUES (?,'PASCA_AJUDIKASI','Pembimbingan','PB','2024-01-10','2025-01-10','Aktif')`)
    .run(kid).lastInsertRowid);
  db.prepare(`INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,deadline,status,jenis_litmas)
    VALUES (?,'77/Lit.PB/02/I/2024','Lapas Lama','2024-01-02','2024-01-12','Diproses','PB')`).run(kid);
  const pjId = Number(db.prepare(`INSERT INTO penjamin (klien_id,nama,hubungan,status)
    VALUES (?,'Penjamin Lama Uji463','Istri','Aktif')`).run(kid).lastInsertRowid);
  const kidAnak = Number(db.prepare(`INSERT INTO klien
    (no_registrasi,nama,kategori,jenis_program,status)
    VALUES ('0456/AN/I/2025','Anak Lama Uji463','Anak','DIVERSI','Selesai')`)
    .run().lastInsertRowid);
  db.close();
  const hariIni = '2026-12-29';
  const dh = (jenis, penerbit) => ({ dasar_hukum_jenis: jenis,
    dasar_hukum_nomor: 'SK-463/2026', dasar_hukum_tanggal: hariIni,
    dasar_hukum_penerbit: penerbit });
  const daftar = [
    ['Litmas PB', 'PERMINTAAN_LITMAS', {},
      { jenis_layanan: 'Litmas PB', pemohon: 'Lapas Baru' }],
    ['Pendampingan Pengadilan', 'PERMINTAAN_PENDAMPINGAN', {},
      { jenis_layanan: 'Pendampingan Pengadilan', asal_permintaan: 'Pengadilan Negeri' }],
    ['Pembimbingan PB', 'SK_PB', dh('SK_PB', 'Kementerian Imigrasi dan Pemasyarakatan'),
      { jenis_layanan: 'Pembimbingan PB', tgl_akhir: '2027-12-29', tgl_ekspirasi: '2027-12-29' }],
    ['Pidana Kerja Sosial', 'PENYERAHAN_PUTUSAN', dh('PUTUSAN_HAKIM', 'PN Jakarta Barat'),
      { jenis_layanan: 'Pidana Kerja Sosial', total_jam_kerja_sosial: 120 }],
    ['After Care', 'PENYERAHAN_PUTUSAN', dh('PUTUSAN_HAKIM', 'PN Jakarta Barat'),
      { jenis_layanan: 'After Care', no_sk_kepala: 'SK-463/2026', tgl_akhir: '2027-03-29' }],
    ['Pidana Pengawasan', 'PENYERAHAN_PUTUSAN', dh('PUTUSAN_HAKIM', 'PN Jakarta Barat'),
      { jenis_layanan: 'Pidana Pengawasan', jenis_pengawasan: 'Berkala', masa_pengawasan_bulan: 12 }],
  ];
  const hasil = [];
  for (const [nama, jenisMasuk, dasar, layanan] of daftar) {
    const r = await api(reg.cookie, 'POST', '/api/registrasi/wizard-atomik', {
      kunci_idempoten: 'uji-v463-' + nama, klien_id: kid, penjamin_id: pjId,
      registrasi: { jenis_masuk: jenisMasuk, pemohon: 'Pemohon Baru',
        tgl_diterima: hariIni, ...dasar },
      layanan, penunjukan: { pk_id: pk.id } });
    hasil.push(r);
    cek('klien lama terima ' + nama, r.ok && r.json.tahap === 'SELESAI'
      && r.json.kedudukan_id && r.json.tugas_id, r.teks.slice(0, 220));
  }
  const db2 = new Database(path.join(dir, 'data', 'monalisa.db'), { readOnly: true });
  const ked = db2.prepare(`SELECT id,jenis,program,tgl_mulai,tgl_akhir
    FROM kedudukan_hukum WHERE klien_id=? ORDER BY id`).all(kid);
  const lama = ked.find(x => x.id === kedLama);
  cek('riwayat lama utuh tidak ditimpa',
    lama && lama.tgl_mulai === '2024-01-10' && lama.tgl_akhir === '2025-01-10');
  cek('enam episode baru baris sendiri',
    ked.length === 7 && new Set(hasil.map(r => r.json.kedudukan_id)).size === 6
    && !hasil.some(r => r.json.kedudukan_id === kedLama));
  const klien = db2.prepare('SELECT status FROM klien WHERE id=?').get(kid);
  cek('status klien lama hidup lagi', klien.status !== 'Selesai', klien.status);
  const png = db2.prepare(`SELECT program,tgl_akhir FROM pengawasan
    WHERE klien_id=? AND kedudukan_id IS NOT NULL ORDER BY id DESC LIMIT 1`).get(kid);
  cek('catatan pengawasan episode berperiode',
    png && png.program === 'PENGAWASAN' && png.tgl_akhir === '2027-12-29',
    JSON.stringify(png));
  db2.close();
  const pngMenu = await api(reg.cookie, 'POST', '/api/pengawasan', {
    klien_id: kid, program: 'PB', jenis_pengawasan: 'Berkala',
    pk_id: pk.id, tgl_mulai: hariIni, tgl_akhir: '2027-06-29' });
  cek('pengawasan program jalan sesudah episode baru', pngMenu.ok,
    pngMenu.teks.slice(0, 200));
  // Anak lama terima Latihan Kerja Anak episode baru.
  const lat = await api(regAnak.cookie, 'POST', '/api/registrasi/wizard-atomik', {
    kunci_idempoten: 'uji-v463-latihan', klien_id: kidAnak,
    penjamin_dilewati_alasan: 'Penjamin dilengkapi Bagian Registrasi',
    registrasi: { jenis_masuk: 'PENYERAHAN_PUTUSAN', pemohon: 'Pengadilan Negeri',
      tgl_diterima: hariIni, ...dh('PUTUSAN_HAKIM', 'PN Jakarta Barat') },
    layanan: { jenis_layanan: 'Pembimbingan Latihan Kerja Anak',
      no_putusan: 'PUT-463/2026', tgl_putusan: hariIni,
      pengadilan_putusan: 'PN Jakarta Barat', pasal: 'Pasal 363 KUHP',
      lama_latihan_bulan: 4, bidang_keterampilan: 'Pertukangan',
      tempat_latihan_kerja: 'Bapas Kelas I Jakarta Barat' },
    penunjukan: { pk_id: pk.id } });
  cek('anak lama terima Latihan Kerja Anak', lat.ok && lat.json.tahap === 'SELESAI',
    lat.teks.slice(0, 220));
} catch (e) {
  cek('integrasi sandbox', false, e.message + '\n' + log.slice(-800));
} finally {
  anak.kill('SIGTERM'); await tidur(500);
  if (anak.exitCode === null) anak.kill('SIGKILL');
}
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
