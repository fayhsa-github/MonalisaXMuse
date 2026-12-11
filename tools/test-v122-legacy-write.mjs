// Uji tulis v1.22 di SALINAN DB LEGACY (snapshot 2 Des 2026) — perbaikan F1.
// Beda dari test-v122-e2e.mjs (DB fresh, kolom INTEGER): di sini kolom *_id
// bertipe TEXT, jadi node:sqlite mengikat angka JS sebagai 'X.0' bila tidak
// di-String-kan. Skrip ini MEMBUKTIKAN perbaikan F1 di kedua sisi:
//  (tulis) baris baru via API tersimpan sebagai teks kanonik ('109695', bukan '109695.0');
//  (baca) baris 'X.0' yang disisipkan langsung via SQL tetap tampil/dihitung/ditutup API.
// Jalankan: node tools/test-v122-legacy-write.mjs [--keep]
//  - menyiapkan sendiri salinan kerja di APP_DIR (default ~/workspace/f1-scratch/run-legacy):
//    salin kode repo (tanpa data/uploads/node_modules; node_modules di-symlink),
//    salin BARU snapshot 2 Des 2026 -> data/monalisa.db (sha256 dicek sebelum & sesudah salin),
//    start server di PORT (default 3106), tunggu siap, jalankan cek, matikan server.
//  - --keep: jangan hapus APP_DIR sesudah selesai (untuk inspeksi manual).
//  - DB asli snapshot TIDAK PERNAH diubah; salinan verifier di run-*/ TIDAK dipakai.
// Keluar 0 bila semua cek lulus, 1 bila ada yang gagal.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

const HOME = os.homedir();
const REPO_DIR = process.env.REPO_DIR || path.join(HOME, 'workspace/monalisa-v122-test');
const SNAPSHOT = process.env.SNAPSHOT || path.join(HOME, 'workspace/export-monalisa-lengkap/monalisa-snapshot.db');
const SNAPSHOT_SHA = 'ad30be614e5b19b918384c6795d216ac2f6b638a83224fee7d5d3d759ae33684';
const APP_DIR = process.env.APP_DIR || path.join(HOME, 'workspace/f1-scratch/run-legacy');
const PORT = process.env.PORT || '3106';
const BASE = `http://localhost:${PORT}`;
const KEEP = process.argv.includes('--keep');

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${info}`); }
}
function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

class Klien {
  constructor() { this.cookie = ''; }
  async login(username, password) {
    const r = await fetch(BASE + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
    const t = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error('login gagal ' + username + ': ' + (t.error || r.status));
    this.cookie = (r.headers.get('set-cookie') || '').split(';')[0];
    this.user = t.user;
    return t.user;
  }
  async req(method, p, body, raw) {
    const h = { Cookie: this.cookie };
    let b;
    if (raw) { b = raw; }
    else if (body !== undefined) { h['Content-Type'] = 'application/json'; b = JSON.stringify(body); }
    const r = await fetch(BASE + p, { method, headers: h, body: b });
    const t = await r.json().catch(() => ({}));
    return { status: r.status, ok: r.ok, body: t };
  }
  get(p) { return this.req('GET', p); }
  post(p, b) { return this.req('POST', p, b); }
  put(p, b) { return this.req('PUT', p, b); }
}
const admin = new Klien();
const kepala = new Klien();
const reg = new Klien();
const fayhsa = new Klien();
const pkAnak = new Klien();
const PDF = `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]>>endobj
trailer<</Root 1 0 R>>
%%EOF`;

let server = null;
let db = null;

async function siapkanSalinan() {
  console.log('== 0. Salinan kerja baru dari snapshot ==');
  if (!fs.existsSync(SNAPSHOT)) throw new Error('snapshot tidak ditemukan: ' + SNAPSHOT);
  const s0 = sha256(SNAPSHOT);
  cek('sha256 snapshot sumber sesuai catatan (ad30be…33684)', s0 === SNAPSHOT_SHA, s0);
  if (s0 !== SNAPSHOT_SHA) throw new Error('snapshot sumber berubah — berhenti');
  fs.rmSync(APP_DIR, { recursive: true, force: true });
  fs.mkdirSync(path.join(APP_DIR, 'data'), { recursive: true });
  fs.mkdirSync(path.join(APP_DIR, 'uploads'), { recursive: true });
  fs.cpSync(REPO_DIR, APP_DIR, { recursive: true, filter: (src) => {
    const rel = path.relative(REPO_DIR, src);
    if (rel.startsWith('node_modules') || rel.startsWith('data') || rel.startsWith('uploads') || rel.startsWith('.git')) return false;
    return true;
  } });
  fs.symlinkSync(path.join(REPO_DIR, 'node_modules'), path.join(APP_DIR, 'node_modules'), 'dir');
  fs.copyFileSync(SNAPSHOT, path.join(APP_DIR, 'data/monalisa.db'));
  const s1 = sha256(path.join(APP_DIR, 'data/monalisa.db'));
  cek('salinan DB sha256 == sumber (salinan baru, bukan DB asli)', s1 === s0, s1);
  console.log('  APP_DIR:', APP_DIR);
}

async function startServer() {
  server = spawn('node', ['server.js'], {
    cwd: APP_DIR,
    env: { ...process.env, PORT, SESSION_SECRET: 'uji-legacy-v122-rahasia' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  server.stdout.on('data', d => { const s = String(d); if (s.includes('MONALISA berjalan') || s.includes('Error') || s.includes('error')) process.stdout.write('[server] ' + s); });
  server.stderr.on('data', d => process.stdout.write('[server:err] ' + String(d)));
  const t0 = Date.now();
  while (Date.now() - t0 < 300000) {
    try {
      const r = await fetch(BASE + '/api/me');
      if (r.status) { console.log(`  server siap setelah ${((Date.now() - t0) / 1000).toFixed(1)} dtk (GET /api/me -> ${r.status})`); return; }
    } catch { /* belum jalan */ }
    await sleep(2000);
  }
  throw new Error('server tidak siap dalam 300 dtk');
}

async function timedGet(k, p) {
  const t0 = Date.now();
  const r = await k.get(p);
  return { r, ms: Date.now() - t0 };
}

async function main() {
  await siapkanSalinan();
  await startServer();
  db = new DatabaseSync(path.join(APP_DIR, 'data/monalisa.db'));
  db.exec('PRAGMA busy_timeout = 5000');
  const sql1 = (q, ...a) => db.prepare(q).get(...a);
  const sqlAll = (q, ...a) => db.prepare(q).all(...a);

  await admin.login('admin', 'admin123');
  await kepala.login('kepala', 'kepala123');
  await reg.login('kasubsi_reg', 'reg123');
  await fayhsa.login('fayhsa', 'fayhsa123');
  await pkAnak.login('pk_anak', 'pk123');
  console.log('== 0b. Baseline snapshot + kolom legacy TEXT ==');
  const d0 = await timedGet(admin, '/api/dashboard');
  cek('GET /api/dashboard 200', d0.r.ok, JSON.stringify(d0.r.body).slice(0, 200));
  console.log(`  waktu /api/dashboard: ${d0.ms} ms`);
  const p0 = await timedGet(admin, '/api/peta-sebaran');
  cek('GET /api/peta-sebaran 200', p0.r.ok, JSON.stringify(p0.r.body).slice(0, 200));
  console.log(`  waktu /api/peta-sebaran: ${p0.ms} ms`);
  const baseA = d0.r.body.klienAktif, baseB = d0.r.body.klienBerakhir, baseT = d0.r.body.totalKlien;
  const baseJalan = d0.r.body.litmasJalan;
  // Angka terverifikasi snapshot + seed (3 klien contoh): 9694 / 2591 / 7103 / 0 / 9.
  cek('baseline snapshot+seed: total 9694, aktif 2591, berakhir 7103, terverifikasi 0, litmasJalan 9',
    baseT === 9694 && baseA === 2591 && baseB === 7103 && d0.r.body.klienAktifTerverifikasi === 0 && baseJalan === 9,
    JSON.stringify({ t: baseT, a: baseA, b: baseB, v: d0.r.body.klienAktifTerverifikasi, j: baseJalan }));
  cek('kolom legacy TEXT: kedudukan_hukum.klien_id semua text',
    sql1(`SELECT COUNT(*) c FROM kedudukan_hukum WHERE typeof(klien_id)<>'text'`).c === 0);
  cek('kolom legacy TEXT: litmas.klien_id semua text',
    sql1(`SELECT COUNT(*) c FROM litmas WHERE typeof(klien_id)<>'text'`).c === 0);
  cek('kolom legacy TEXT: sidang_klien.sidang_id semua text',
    sql1(`SELECT COUNT(*) c FROM sidang_klien WHERE typeof(sidang_id)<>'text'`).c === 0);
  cek('belum ada baris %.0 di data lama (live aman)',
    sql1(`SELECT COUNT(*) c FROM kedudukan_hukum WHERE klien_id LIKE '%.0'`).c === 0
    && sql1(`SELECT COUNT(*) c FROM litmas WHERE klien_id LIKE '%.0'`).c === 0);

  console.log('== 1. Klien PB baru via API (sisi tulis F1) ==');
  const ck = await admin.post('/api/klien', { nama: 'UJI F1 LEGACY SATU', kategori: 'Dewasa', jenis_program: 'PB', tgl_lahir: '1990-01-01' });
  cek('POST /api/klien PB 200', ck.ok, JSON.stringify(ck.body));
  const K = ck.body.id;
  const kedK = sqlAll(`SELECT id, klien_id, typeof(klien_id) AS t, program, tahap, status FROM kedudukan_hukum WHERE klien_id IN (CAST(? AS TEXT), CAST(? AS TEXT)||'.0')`, String(K), String(K));
  cek('SQL: kedudukan PB tersimpan klien_id teks kanonik (bukan X.0)',
    kedK.length >= 1 && kedK.every(r => r.t === 'text' && r.klien_id === String(K)),
    JSON.stringify(kedK));
  const d1 = await admin.get('/api/dashboard');
  cek('dashboard: aktif baseline+1, berakhir tetap baseline, total baseline+1 (klien baru langsung aktif, bukan pindahan dari berakhir)',
    d1.ok && d1.body.klienAktif === baseA + 1 && d1.body.klienBerakhir === baseB && d1.body.totalKlien === baseT + 1,
    JSON.stringify({ a: d1.body.klienAktif, b: d1.body.klienBerakhir, t: d1.body.totalKlien }));
  const kl = await admin.get('/api/klien/' + K);
  const kedPB = (kl.body.kedudukan || []).find(x => x.program === 'PB');
  cek('Profil 360: keaktifan aktif + kedudukan PB tahap PASCA tampil (bukan [])',
    kl.ok && kl.body.keaktifan === 'aktif' && !!kedPB && kedPB.tahap_turunan === 'PASCA_AJUDIKASI' && kedPB.is_aktif_baru === 1,
    JSON.stringify({ k: kl.body.keaktifan, ked: kedPB }));
  const kf = await admin.get('/api/klien?keaktifan=aktif');
  cek('daftar klien ?keaktifan=aktif memuat K', kf.ok && (kf.body.rows || kf.body).some(x => x.id === K));

  console.log('== 2. Litmas 2027 via API ==');
  const cl = await admin.post('/api/litmas', { klien_id: K, jenis_litmas: 'SIDANG', no_permintaan: 'LIT-F1-001', pemohon: 'PN Jakarta Barat', tgl_permintaan: '2027-01-05', pk_id: fayhsa.user.id });
  cek('POST /api/litmas 200', cl.ok, JSON.stringify(cl.body));
  const L = cl.body.id;
  const litK = sql1(`SELECT klien_id, typeof(klien_id) AS t FROM litmas WHERE id=?`, L);
  cek('SQL: litmas tersimpan klien_id teks kanonik (bukan X.0)',
    litK && litK.t === 'text' && litK.klien_id === String(K), JSON.stringify(litK));
  const ll27 = await admin.get('/api/litmas?tahun=2027');
  cek('daftar Litmas tahun=2027 memuat L', ll27.ok && (ll27.body.rows || ll27.body).some(x => x.id === L),
    `rows=${(ll27.body.rows || ll27.body).length}`);
  const llSemua = await admin.get('/api/litmas?tahun=semua');
  cek('daftar Litmas tahun=semua memuat L', llSemua.ok && (llSemua.body.rows || llSemua.body).some(x => x.id === L),
    `rows=${(llSemua.body.rows || llSemua.body).length}`);
  const d2 = await admin.get('/api/dashboard');
  cek('dashboard: litmasJalan baseline+1 (Litmas 2027 berjalan)', d2.ok && d2.body.litmasJalan === baseJalan + 1,
    JSON.stringify({ j: d2.body.litmasJalan, b: baseJalan }));
  // Litmas kedua untuk K (tetap Masuk — penghitung litmasJalan).
  const cl2 = await admin.post('/api/litmas', { klien_id: K, jenis_litmas: 'SIDANG', no_permintaan: 'LIT-F1-002', pemohon: 'PN Jakarta Barat', tgl_permintaan: '2027-01-05' });
  cek('POST /api/litmas kedua (L2) 200', cl2.ok, JSON.stringify(cl2.body));
  const L2 = cl2.body.id;
  const d2b = await admin.get('/api/dashboard');
  cek('dashboard: litmasJalan baseline+2 (L + L2)', d2b.ok && d2b.body.litmasJalan === baseJalan + 2,
    JSON.stringify({ j: d2b.body.litmasJalan, b: baseJalan }));
  // Litmas ketiga untuk K (dipakai sidang S3 di §4 — peserta sidang butuh
  // Litmas Selesai + lolos anev; L sudah peserta S1, L2 sengaja dibiarkan
  // Masuk agar S3 nanti punya Litmas yang memenuhi syarat sendiri).
  const cl3 = await admin.post('/api/litmas', { klien_id: K, jenis_litmas: 'SIDANG', no_permintaan: 'LIT-F1-003', pemohon: 'PN Jakarta Barat', tgl_permintaan: '2027-01-05' });
  cek('POST /api/litmas ketiga (L3) 200', cl3.ok, JSON.stringify(cl3.body));
  const L3 = cl3.body.id;
  const d2c = await admin.get('/api/dashboard');
  cek('dashboard: litmasJalan baseline+3 (L + L2 + L3)', d2c.ok && d2c.body.litmasJalan === baseJalan + 3,
    JSON.stringify({ j: d2c.body.litmasJalan, b: baseJalan }));
  const lf = await fayhsa.get('/api/litmas');
  cek('penunjukan: Litmas muncul di daftar Litmas PK yang ditunjuk', lf.ok && (lf.body.rows || lf.body).some(x => x.id === L));
  const la = await pkAnak.get('/api/litmas');
  cek('penunjukan: PK lain TIDAK melihat Litmas itu', la.ok && !(la.body.rows || la.body).some(x => x.id === L));

  console.log('== 3. Litmas Selesai ditulis + Anev LAYAK_SIDANG ==');
  const pl = await admin.put('/api/litmas/' + L, { status: 'Selesai' });
  cek('PUT litmas status Selesai 200', pl.ok, JSON.stringify(pl.body));
  // Anev ditunjuk oleh Kepala (KEPALA ∈ ANEV_ROLES + berhak atas klien).
  // Bukan admin (Admin TU tidak menunjuk per kasus, v1.12) dan bukan
  // fayhsa (PK penulis Litmas tapi klien K belum caseload-nya —
  // klienUntukAnev menolak PK tanpa caseload).
  const assign = await kepala.post(`/api/litmas/${L}/anev/assign`, { pemeriksa_id: kepala.user.id });
  cek('anev assign ke kepala 200 (oleh Kepala)', assign.ok, JSON.stringify(assign.body));
  const anev = await kepala.post(`/api/litmas/${L}/anev`, { hasil: 'LAYAK_SIDANG', catatan: 'Layak sidang' });
  cek('anev LAYAK_SIDANG 200', anev.ok, JSON.stringify(anev.body));
  // L3 juga diselesaikan + diloloskan anev (untuk peserta sidang S3 di §4).
  const pl3 = await admin.put('/api/litmas/' + L3, { status: 'Selesai' });
  cek('PUT litmas L3 status Selesai 200', pl3.ok, JSON.stringify(pl3.body));
  const assign3 = await kepala.post(`/api/litmas/${L3}/anev/assign`, { pemeriksa_id: kepala.user.id });
  cek('anev assign L3 ke kepala 200', assign3.ok, JSON.stringify(assign3.body));
  const anev3 = await kepala.post(`/api/litmas/${L3}/anev`, { hasil: 'LAYAK_SIDANG', catatan: 'Layak sidang' });
  cek('anev L3 LAYAK_SIDANG 200', anev3.ok, JSON.stringify(anev3.body));

  console.log('== 4. Sidang TPP + gerbang F3 ==');
  const cs = await admin.post('/api/sidang', { tanggal: '2027-01-07', tempat: 'Ruang TPP', ketua: 'Kepala Bapas' });
  cek('POST /api/sidang 200', cs.ok, JSON.stringify(cs.body));
  const S = cs.body.id;
  const csk = await admin.post(`/api/sidang/${S}/klien`, { litmas_id: L });
  cek('POST sidang/klien 200', csk.ok, JSON.stringify(csk.body));
  const SK = csk.body.id;
  const skRow = sql1(`SELECT sidang_id, typeof(sidang_id) AS ts, litmas_id, typeof(litmas_id) AS tl, klien_id, typeof(klien_id) AS tk FROM sidang_klien WHERE id=?`, SK);
  cek('SQL: sidang_klien tersimpan id-id teks kanonik (bukan X.0)',
    skRow && skRow.ts === 'text' && skRow.sidang_id === String(S) && skRow.tl === 'text' && skRow.litmas_id === String(L) && skRow.tk === 'text' && skRow.klien_id === String(K),
    JSON.stringify(skRow));
  // F3 negatif: sidang tanpa keputusan -> Selesai ditolak 400.
  const cs2 = await admin.post('/api/sidang', { tanggal: '2027-01-08', tempat: 'Ruang TPP', ketua: 'Kepala Bapas' });
  const S2 = cs2.body.id;
  const f3a = await admin.put('/api/sidang/' + S2, { status: 'Selesai' });
  cek('F3: PUT sidang Selesai TANPA sidang_klien keputusan -> 400', f3a.status === 400, JSON.stringify(f3a.body));
  const s2get = await admin.get('/api/sidang/' + S2);
  cek('F3: sidang S2 tetap belum Selesai setelah 400', s2get.ok && s2get.body.status !== 'Selesai', JSON.stringify(s2get.body && s2get.body.status));
  // F3 negatif 2: keputusan 'Diajukan' bukan keputusan sidang.
  const cs3 = await admin.post('/api/sidang', { tanggal: '2027-01-09', tempat: 'Ruang TPP', ketua: 'Kepala Bapas' });
  const S3 = cs3.body.id;
  const csk3 = await admin.post(`/api/sidang/${S3}/klien`, { litmas_id: L3 });
  cek('POST sidang S3/klien (L3) 200', csk3.ok, JSON.stringify(csk3.body));
  const kep3 = await admin.put('/api/sidang-klien/' + csk3.body.id, { keputusan: 'Diajukan', tindak_lanjut: 'Diajukan dulu' });
  cek('PUT sidang-klien Diajukan 200', kep3.ok, JSON.stringify(kep3.body));
  const f3b = await admin.put('/api/sidang/' + S3, { status: 'Selesai' });
  cek("F3: PUT sidang Selesai dengan keputusan hanya 'Diajukan' -> 400", f3b.status === 400, JSON.stringify(f3b.body));
  // F3 positif: keputusan Disetujui ada -> Selesai 200.
  const kep = await admin.put('/api/sidang-klien/' + SK, { keputusan: 'Disetujui', tindak_lanjut: 'Program Aktif' });
  cek('PUT sidang-klien Disetujui 200', kep.ok, JSON.stringify(kep.body));
  const sidSelesai = await admin.put('/api/sidang/' + S, { status: 'Selesai' });
  cek('F3: PUT sidang Selesai DENGAN keputusan Disetujui -> 200', sidSelesai.ok, JSON.stringify(sidSelesai.body));

  console.log('== 5. Kirim Srikandi + upload + finalisasi SELESAI ==');
  const kirim = await kepala.put(`/api/sidang/${S}/finalisasi`, { status: 'DIKIRIM_SRIKANDI', tgl_kirim_srikandi: '2027-01-07' });
  cek('PUT finalisasi DIKIRIM setelah sidang Selesai -> 200', kirim.ok, JSON.stringify(kirim.body));
  const fd = new FormData();
  fd.append('file', new Blob([PDF], { type: 'application/pdf' }), 'laporan-tpp.pdf');
  const up = await kepala.req('POST', `/api/sidang/${S}/finalisasi/upload`, undefined, fd);
  cek('upload PDF 200 + boleh_registrasi false (belum SELESAI)', up.ok && up.body.boleh_registrasi === false, JSON.stringify(up.body).slice(0, 300));
  const finSelesai = await kepala.put(`/api/sidang/${S}/finalisasi`, { status: 'SELESAI', nomor_surat_keluar: 'B-100/PAS.5-UM.01.01/2027', perihal: 'Laporan Hasil Sidang TPP' });
  cek('PUT finalisasi SELESAI 200', finSelesai.ok, JSON.stringify(finSelesai.body));
  const finGet = await kepala.get(`/api/sidang/${S}/finalisasi`);
  const F = finGet.body.finalisasi && finGet.body.finalisasi.id;
  cek('finalisasi SELESAI + boleh_registrasi true + ada id', finGet.ok && finGet.body.finalisasi.status === 'SELESAI' && finGet.body.finalisasi.boleh_registrasi === true && !!F,
    JSON.stringify(finGet.body.finalisasi));

  console.log('== 6. Registrasi B1 + layanan Pembimbingan ==');
  const rB1 = await admin.post('/api/registrasi', { jenis_masuk: 'SK_PB', finalisasi_id: F, pemohon: 'Lapas Kelas I Cipinang', dasar_hukum_jenis: 'SK_PB', dasar_hukum_nomor: 'PAS-1234.PK.05.09 Tahun 2026', dasar_hukum_tanggal: '2026-12-10', dasar_hukum_penerbit: 'Ditjenpas' });
  cek('POST registrasi B1 200', rB1.ok, JSON.stringify(rB1.body));
  const R = rB1.body.id;
  const regRow = sql1(`SELECT finalisasi_id, typeof(finalisasi_id) AS tf FROM registrasi WHERE id=?`, R);
  cek('SQL: registrasi.finalisasi_id tersimpan integer == F (tabel INTEGER)',
    regRow && regRow.tf === 'integer' && regRow.finalisasi_id === F, JSON.stringify(regRow));
  const bind = await admin.put('/api/registrasi/' + R, { klien_id: K });
  cek('PUT registrasi ikat klien 200', bind.ok, JSON.stringify(bind.body));
  const th1 = await admin.put(`/api/registrasi/${R}/tahap`, { tahap: 'TERDAFTAR' });
  cek('tahap registrasi TERDAFTAR 200', th1.ok, JSON.stringify(th1.body));
  const th2 = await admin.put(`/api/registrasi/${R}/tahap`, { tahap: 'SELESAI' });
  cek('tahap registrasi SELESAI 200', th2.ok, JSON.stringify(th2.body));
  const lay = await admin.post(`/api/klien/${K}/layanan`, { jenis_layanan: 'Pembimbingan', program: 'PB', registrasi_id: R, tgl_mulai: '2027-01-07' });
  cek('POST layanan Pembimbingan dari registrasi B1 200', lay.ok, JSON.stringify(lay.body));
  const d6 = await admin.get('/api/dashboard');
  cek('dashboard: terverifikasi 1 setelah layanan dari registrasi', d6.ok && d6.body.klienAktifTerverifikasi === 1,
    JSON.stringify({ v: d6.body.klienAktifTerverifikasi }));
  const kl2 = await admin.get('/api/klien/' + K);
  const kedPB2 = (kl2.body.kedudukan || []).find(x => x.program === 'PB' && x.dasar_hukum_nomor === 'PAS-1234.PK.05.09 Tahun 2026');
  cek('Profil 360: kedudukan PB tampil dengan dasar hukum registrasi tertaut',
    !!kedPB2, JSON.stringify(kedPB2));

  console.log('== 7. Pengakhiran klien PB (tutupKedudukanAktif) ==');
  const akh = await admin.post(`/api/klien/${K}/pengakhiran`, { alasan: 'Selesai', tgl_pengakhiran: '2027-01-08' });
  cek('POST pengakhiran K 200', akh.ok, JSON.stringify(akh.body));
  const kedAkhir = sqlAll(`SELECT status FROM kedudukan_hukum WHERE klien_id IN (CAST(? AS TEXT), CAST(? AS TEXT)||'.0')`, String(K), String(K));
  cek('SQL: SEMUA kedudukan K berstatus Selesai setelah pengakhiran',
    kedAkhir.length >= 1 && kedAkhir.every(r => r.status === 'Selesai'), JSON.stringify(kedAkhir));
  const kl3 = await admin.get('/api/klien/' + K);
  cek('Profil 360: keaktifan berakhir setelah pengakhiran', kl3.ok && kl3.body.keaktifan === 'berakhir', kl3.body.keaktifan);
  const d7 = await admin.get('/api/dashboard');
  cek('dashboard: aktif kembali baseline, berakhir baseline+1',
    d7.ok && d7.body.klienAktif === baseA && d7.body.klienBerakhir === baseB + 1,
    JSON.stringify({ a: d7.body.klienAktif, b: d7.body.klienBerakhir }));

  console.log("== 8. Toleransi 'X.0': sisip langsung via SQL setelah server jalan ==");
  const ck2 = await admin.post('/api/klien', { nama: 'UJI F1 LEGACY DUA', kategori: 'Dewasa', jenis_program: 'SIDANG', tgl_lahir: '2000-05-05' });
  cek('POST /api/klien K2 (SIDANG) 200', ck2.ok, JSON.stringify(ck2.body));
  const K2 = ck2.body.id;
  const dPre = await admin.get('/api/dashboard');
  // Sisip kedudukan 'X.0' (bentuk persis bug F1) langsung via SQL.
  db.prepare(`INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,tgl_mulai,pk_id,status,created_by) VALUES (?,?,?,?,?,?,?,?)`)
    .run(K2 + '.0', 'PASCA_AJUDIKASI', 'Pembimbingan', 'CB', '2027-01-06', null, 'Aktif', '1');
  const kedX0 = sql1(`SELECT klien_id, typeof(klien_id) AS t, program, status FROM kedudukan_hukum WHERE klien_id=?`, K2 + '.0');
  cek("SQL: baris 'X.0' tersisip (klien_id='K2.0', CB, Aktif)", !!kedX0 && kedX0.t === 'text', JSON.stringify(kedX0));
  const d8 = await admin.get('/api/dashboard');
  cek("dashboard: aktif +1 lewat kedudukan 'X.0' (predikat toleran)",
    d8.ok && d8.body.klienAktif === dPre.body.klienAktif + 1,
    JSON.stringify({ a: d8.body.klienAktif, pre: dPre.body.klienAktif }));
  const klX0 = await admin.get('/api/klien/' + K2);
  const kedCB = (klX0.body.kedudukan || []).find(x => x.program === 'CB');
  cek("Profil 360 K2: keaktifan aktif + kedudukan CB 'X.0' tampil",
    klX0.ok && klX0.body.keaktifan === 'aktif' && !!kedCB && kedCB.tahap_turunan === 'PASCA_AJUDIKASI',
    JSON.stringify({ k: klX0.body.keaktifan, ked: kedCB }));
  const kfX0 = await admin.get('/api/klien?keaktifan=aktif');
  cek("daftar klien ?keaktifan=aktif memuat K2 (via 'X.0')", kfX0.ok && (kfX0.body.rows || kfX0.body).some(x => x.id === K2));
  // Sisip litmas 'X.0' langsung via SQL (kolom jenis_litmas hanya bila ada di DB migrasi).
  // Catatan: tabel litmas TIDAK punya kolom created_by (skema dasar) — jangan disertakan.
  const litCols = sqlAll(`PRAGMA table_info(litmas)`).map(c => c.name);
  const hasJenis = litCols.includes('jenis_litmas');
  const dJPre = await admin.get('/api/dashboard'); // dibaca SEBELUM sisip — delta diukur dari sini
  const litX0 = db.prepare(hasJenis
    ? `INSERT INTO litmas (klien_id,jenis_litmas,no_permintaan,pemohon,tgl_permintaan,status) VALUES (?,?,?,?,?,?)`
    : `INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,status) VALUES (?,?,?,?,?)`)
    .run(...(hasJenis ? [K2 + '.0', 'SIDANG', 'LIT-F1-X0', 'PN Jakarta Barat', '2027-01-06', 'Masuk'] : [K2 + '.0', 'LIT-F1-X0', 'PN Jakarta Barat', '2027-01-06', 'Masuk']));
  const LX0 = Number(litX0.lastInsertRowid);
  cek("SQL: litmas 'X.0' tersisip", !!LX0, 'id=' + LX0);
  const llX0 = await admin.get('/api/litmas?tahun=semua');
  cek("daftar Litmas tahun=semua memuat litmas 'X.0' (join toleran)",
    llX0.ok && (llX0.body.rows || llX0.body).some(x => x.id === LX0),
    `rows=${(llX0.body.rows || llX0.body).length}`);
  const dlX0 = await admin.get('/api/litmas/' + LX0);
  cek("GET /api/litmas/:id litmas 'X.0' 200 + klien_nama terisi", dlX0.ok && !!dlX0.body.klien_nama, JSON.stringify(dlX0.body).slice(0, 200));
  const dJPost = await admin.get('/api/dashboard');
  cek("dashboard: litmasJalan +1 lewat litmas 'X.0'",
    dJPost.ok && dJPost.body.litmasJalan === dJPre.body.litmasJalan + 1,
    JSON.stringify({ j: dJPost.body.litmasJalan, pre: dJPre.body.litmasJalan }));
  // Pengakhiran K2 harus menutup kedudukan 'X.0' (tutupKedudukanAktif toleran).
  const akh2 = await admin.post(`/api/klien/${K2}/pengakhiran`, { alasan: 'Selesai', tgl_pengakhiran: '2027-01-08' });
  cek('POST pengakhiran K2 200', akh2.ok, JSON.stringify(akh2.body));
  const kedX0Akhir = sql1(`SELECT status FROM kedudukan_hukum WHERE klien_id=?`, K2 + '.0');
  cek("SQL: kedudukan 'X.0' berstatus Selesai setelah pengakhiran",
    !!kedX0Akhir && kedX0Akhir.status === 'Selesai', JSON.stringify(kedX0Akhir));
  const d9 = await admin.get('/api/dashboard');
  cek("dashboard: aktif kembali ke sebelum 'X.0' setelah pengakhiran K2",
    d9.ok && d9.body.klienAktif === dPre.body.klienAktif,
    JSON.stringify({ a: d9.body.klienAktif, pre: dPre.body.klienAktif }));
  const jalanAkhir8 = d9.body.litmasJalan; // L2 + litmas X.0 (L sudah Selesai)
  const klX0b = await admin.get('/api/klien/' + K2);
  cek("Profil 360 K2: keaktifan berakhir setelah pengakhiran 'X.0'", klX0b.ok && klX0b.body.keaktifan === 'berakhir', klX0b.body.keaktifan);

  console.log('== 9. Angka akhir tidak berubah dari baseline (kecuali +1 berakhir K, +1 berakhir K2) ==');
  const dAkhir = await admin.get('/api/dashboard');
  cek('dashboard akhir: total 9696, aktif baseline, berakhir baseline+2, litmasJalan tidak berubah dari akhir §8 (L2 + litmas X.0)',
    dAkhir.ok && dAkhir.body.totalKlien === baseT + 2 && dAkhir.body.klienAktif === baseA && dAkhir.body.klienBerakhir === baseB + 2 && dAkhir.body.litmasJalan === jalanAkhir8,
    JSON.stringify({ t: dAkhir.body.totalKlien, a: dAkhir.body.klienAktif, b: dAkhir.body.klienBerakhir, j: dAkhir.body.litmasJalan, j8: jalanAkhir8 }));
  const pAkhir = await timedGet(admin, '/api/peta-sebaran');
  cek('peta akhir: aktif == dashboard aktif', pAkhir.r.ok && pAkhir.r.body.aktif === dAkhir.body.klienAktif,
    JSON.stringify({ pa: pAkhir.r.body.aktif, da: dAkhir.body.klienAktif }));
  console.log(`  waktu /api/peta-sebaran akhir: ${pAkhir.ms} ms`);

  console.log(`\nHASIL LEGACY-WRITE: ${lulus} lulus, ${gagal} gagal`);
  return gagal;
}

async function tutup(kode) {
  try { if (db) db.close(); } catch { /* abaikan */ }
  if (server) {
    server.kill('SIGTERM');
    await sleep(1500);
    if (!server.killed) { try { server.kill('SIGKILL'); } catch { /* abaikan */ } }
  }
  if (!KEEP) { try { fs.rmSync(APP_DIR, { recursive: true, force: true }); console.log('APP_DIR dihapus (pakai --keep untuk menyimpan).'); } catch (e) { console.log('gagal hapus APP_DIR:', e.message); } }
  else console.log('APP_DIR dipertahankan (--keep):', APP_DIR);
  process.exit(kode);
}

main().then(async (gagal) => { await tutup(gagal ? 1 : 0); })
  .catch(async (e) => { console.error('ERROR SKRIP:', e); await tutup(1); });
