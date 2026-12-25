// Uji v3.76 — Jadwal & Bimbingan Profil Klien
// Monalisa Mobile (Fayhsa 25 Des 2026 14:10 WIB
// screenshot profil mobile, 17:04 WIB): tabel hasil
// wajib lapor tercatat di bawah Penjamin, tombol
// Catat Wajib Lapor form baru, tombol cetak Catatan
// Hasil Bimbingan per catatan (unduh PDF
// terautentikasi). Sandbox, tanpa Playwright.
// Jalankan: node tools/test-v376.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 400)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const srv = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const appMobile = readFileSync('../monalisa-mobile/App.js', 'utf8');
const apiMobile = readFileSync('../monalisa-mobile/src/api.js', 'utf8');
console.log('== Sintaks + versi + definisi ==');
for (const p of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' });
    cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.76 satu sumber',
  app.includes("const APP_VERSION = 'v3.76';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.76 sesudah v3.75 + aturan hidup',
  arsip.indexOf('## Definisi v3.76') > arsip.indexOf('## Definisi v3.75')
  && agents.includes('Jadwal & Bimbingan Profil Klien mobile (v3.76'));
cek('server: detail klien mobile jadwal_bimbingan + endpoint cetak mobile',
  srv.includes('jadwal_bimbingan: jadwalBimbingan')
  && srv.includes('jadwal_bimbingan_total: jadwalBimbinganTotal')
  && srv.includes('aktif_bimbingan: keaktifan')
  && srv.includes("app.get('/api/mobile/v1/catatan-bimbingan/:id/cetak',")
  && srv.includes('catatanBimbinganModelV375(cb, k, req.user)'));
cek('mobile: bagian Jadwal & Bimbingan di bawah Penjamin + tabel + cetak',
  appMobile.indexOf('>Penjamin</Text>')
    < appMobile.indexOf('>Jadwal & Bimbingan</Text>')
  && appMobile.includes('Hasil wajib lapor tercatat klien ini')
  && appMobile.includes('Catat Wajib Lapor')
  && appMobile.includes('dari_profil: true')
  && appMobile.includes('Kembali ke Profil Klien')
  && appMobile.includes('unduhPdfCatatanBimbingan(c.id, nama)')
  && appMobile.includes('File.preview(new File(berkas.uri)')
  && appMobile.includes('jadwalBimbingan === null'));
cek('mobile api: unduh PDF terautentikasi cache + segarkan 401',
  apiMobile.includes('export async function unduhPdfCatatanBimbingan')
  && apiMobile.includes("'/api/mobile/v1/catatan-bimbingan/'")
  && apiMobile.includes('File.downloadFileAsync')
  && apiMobile.includes('Paths.cache')
  && apiMobile.includes('idempotent: true'));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v376-'));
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
async function jalankanServer(dir) {
  const port = 39376 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v376-rahasia-sandbox' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_AI_EXE; delete env.MONALISA_AI_MODEL;
  delete env.MONALISA_AI_URL; delete env.MONALISA_PDFKIT_NONAKTIF;
  const anak = spawn('node', ['server.js'],
    { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 240000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null)
      throw new Error('server uji mati:\n' + keluaran.slice(-2000));
    try { const r = await fetch(base + '/login'); if (r.ok) break; }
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
async function panggil(base, jalur, { metode = 'GET', token, body } = {}) {
  const r = await fetch(base + jalur, { method: metode,
    headers: { 'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, headers: r.headers,
    body: await r.json().catch(() => ({})) };
}

const dir = buatSandbox();
let sv = await jalankanServer(dir);
await sv.berhenti();
let idKlien, idKlienLain, cbBaru, cbLama, cbPkLain;
{
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const pkA = db.prepare(
    "SELECT * FROM users WHERE username='pk_contoh'").get();
  db.prepare('UPDATE users SET must_change_password=0 WHERE id=?')
    .run(pkA.id);
  const pkB = db.prepare(`INSERT INTO users
    (username, password_hash, nama, peran, aktif)
    VALUES ('pk_lain376', 'x', 'PK Lain 376', 'PK', 1)`)
    .run().lastInsertRowid;
  const geser = (hari) => new Date(Date.now() + hari * 86400000)
    .toISOString().slice(0, 10);
  const buatKlienAktif = (nama, pkId) => {
    const id = Number(db.prepare(`INSERT INTO klien
      (no_registrasi, nama, kategori, jenis_program, pk_id, status,
       jenis_kelamin, agama, no_register_lama, tgl_mulai, tgl_akhir)
      VALUES (?, ?, 'Dewasa', 'PB', ?, 'Pembimbingan', 'L', 'Islam',
        ?, ?, ?)`)
      .run('REG376-' + nama, nama, String(pkId),
        'PB.376.' + nama, geser(-90), geser(300)).lastInsertRowid);
    db.prepare(`INSERT INTO kedudukan_hukum
      (klien_id, tahap, program, tgl_mulai, tgl_akhir, pk_id, status)
      VALUES (?, 'PASCA_AJUDIKASI', 'PB', ?, ?, ?, 'Aktif')`)
      .run(id, geser(-90), geser(300), pkId);
    return id;
  };
  idKlien = buatKlienAktif('KlienJadwal376', pkA.id);
  idKlienLain = buatKlienAktif('KlienPkLain376', pkB);
  const jadwalId = Number(db.prepare(`INSERT INTO jadwal
    (klien_id, jenis, tanggal, keterangan, status, created_by)
    VALUES (?, 'Wajib Lapor', '2026-12-25', 'Hadir wajib lapor',
      'Hadir', ?)`)
    .run(idKlien, pkA.id).lastInsertRowid);
  cbBaru = Number(db.prepare(`INSERT INTO catatan_bimbingan
    (jadwal_id, klien_id, tanggal, catatan, materi_bimbingan,
     jam_pelaksanaan, tempat_bimbingan, alamat_kegiatan, created_by)
    VALUES (?, ?, '2026-12-25',
      'Saran samaran terbaru wajib lapor.',
      'Kemandirian', '11:33', 'Ruang Bimbingan Samaran',
      'Alamat Kegiatan Samaran', ?)`)
    .run(jadwalId, idKlien, pkA.id).lastInsertRowid);
  cbLama = Number(db.prepare(`INSERT INTO catatan_bimbingan
    (jadwal_id, klien_id, tanggal, catatan, materi_bimbingan,
     created_by)
    VALUES (NULL, ?, '2026-11-25',
      'Saran samaran bulan sebelumnya.', 'Kepribadian', ?)`)
    .run(idKlien, pkA.id).lastInsertRowid);
  cbPkLain = Number(db.prepare(`INSERT INTO catatan_bimbingan
    (jadwal_id, klien_id, tanggal, catatan, created_by)
    VALUES (NULL, ?, '2026-12-25',
      'Catatan klien PK lain samaran.', ?)`)
    .run(idKlienLain, pkB).lastInsertRowid);
  db.close();
}

console.log('== Sandbox: Jadwal & Bimbingan mobile caseload ==');
sv = await jalankanServer(dir);
try {
  let x = await panggil(sv.base, '/api/mobile/v1/login',
    { metode: 'POST', body: { username: 'pk_contoh', password: 'pk123',
      perangkat_nama: 'HP Uji376', platform: 'android' } });
  cek('login PK terbit token', x.status === 200 && !!x.body.akses_token,
    x.status);
  const token = x.body.akses_token;

  x = await panggil(sv.base, '/api/mobile/v1/klien/' + idKlien, { token });
  const daftar = x.body.jadwal_bimbingan || [];
  cek('detail: jadwal_bimbingan 2 catatan urut terbaru + total',
    x.status === 200 && daftar.length === 2
    && x.body.jadwal_bimbingan_total === 2
    && daftar[0].id === cbBaru && daftar[1].id === cbLama
    && x.body.klien.aktif_bimbingan === true,
    JSON.stringify(x.body).slice(0, 400));
  cek('detail: baris tabel materi/saran/jam/tempat/status/PK ringkas',
    daftar[0].materi_bimbingan === 'Kemandirian'
    && daftar[0].saran === 'Saran samaran terbaru wajib lapor.'
    && daftar[0].jam_pelaksanaan === '11:33'
    && daftar[0].tempat_bimbingan === 'Ruang Bimbingan Samaran'
    && daftar[0].jadwal_jenis === 'Wajib Lapor'
    && daftar[0].jadwal_status === 'Hadir'
    && !!daftar[0].pk_nama
    && daftar[0].ada_foto_dokumentasi === false,
    JSON.stringify(daftar[0]).slice(0, 300));

  const rPdf = await fetch(
    `${sv.base}/api/mobile/v1/catatan-bimbingan/${cbBaru}/cetak?format=pdf`,
    { headers: { Authorization: 'Bearer ' + token } });
  const pdf = Buffer.from(await rPdf.arrayBuffer());
  const disposisi = rPdf.headers.get('content-disposition') || '';
  cek('cetak mobile: PDF sungguhan no-store nama berkas sama web',
    rPdf.status === 200 && pdf.subarray(0, 4).toString() === '%PDF'
    && pdf.length > 2000
    && (rPdf.headers.get('cache-control') || '').includes('no-store')
    && disposisi.includes('filename="catatan-hasil-bimbingan-')
    && disposisi.includes('-2026-12-25.pdf"'),
    `${rPdf.status} ${disposisi}`);

  x = await panggil(sv.base,
    '/api/mobile/v1/catatan-bimbingan/' + cbPkLain + '/cetak?format=pdf',
    { token });
  cek('cetak catatan klien PK lain 404 (caseload server)',
    x.status === 404, x.status);
  x = await panggil(sv.base,
    '/api/mobile/v1/catatan-bimbingan/' + cbBaru + '/cetak?format=pdf');
  cek('cetak tanpa token ditolak 401', x.status === 401, x.status);
  x = await panggil(sv.base, '/api/mobile/v1/klien/' + idKlienLain,
    { token });
  cek('detail klien PK lain tetap 404', x.status === 404, x.status);
} finally { await sv.berhenti(); }
console.log(`\nHasil v3.76: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
