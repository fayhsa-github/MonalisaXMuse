// Uji v1.92 — Hasil/Penggalian Litmas satu pintu Langkah Tugas
// (tidak mandatory, Fayhsa 17 Des 2026 09:13 WIB) + dokumen cetak
// Orientasi & Kartu Pembimbingan hanya klien Sedang Dibimbing,
// kartu otomatis dari wajib lapor (09:15 WIB). Tanpa Playwright:
// statis + server sandbox.
// Jalankan dari root salinan uji: node tools/test-v192.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const app = readFileSync('public/app.js', 'utf8');
const srv = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.35';"));
cek('definisi v1.92 di AGENTS.md sesudah v1.91, sebelum Sebelum push',
  agents.indexOf('## Definisi v1.92') > agents.indexOf('## Definisi v1.91')
  && agents.indexOf('## Definisi v1.92') < agents.indexOf('## Sebelum push')
  && agents.includes('tidak mandatory') && agents.includes('Kartu\n   Pembimbingan otomatis dari wajib lapor'));

console.log('== Statis: Hasil/Penggalian satu pintu Langkah Tugas ==');
cek('tab Hasil/Penggalian (opsional) di Langkah Tugas + form field existing',
  app.includes("'3. Hasil/Penggalian (opsional)'")
  && app.includes('function hasilPenggalianFormHTML(t)')
  && app.includes('mHasilKelengkapan') && app.includes('mHasilRekomendasi')
  && app.includes('mHasilPasal54') && app.includes('mHasilPenggalianPenjamin')
  && app.includes('mHasilPenggalianMasyarakat') && app.includes('mHasilPenggalianPemerintah')
  && app.includes('mHasilPenggalianLain')
  && app.includes('Boleh kosong atau diisi sebagian — tidak menghalangi langkah berikutnya'));
cek('simpan lewat endpoint per-tugas, tanpa required di form hasil',
  app.includes("api('/api/tugas/' + tugasId + '/hasil-penggalian'")
  && !/mHasil\w+[^>]*required/.test(app));
cek('pintu Catat Pelaksanaan Litmas tidak hidup lagi di UI',
  !app.includes('openLitmasPelaksanaan') && !app.includes('>Catat Pelaksanaan (Litmas)<')
  && app.includes('Hasil Penggalian Data')); // baca-saja detail Litmas tetap
cek('server: endpoint hasil-penggalian PK pemilik/Admin TU, parsial, tanpa status',
  srv.includes("app.put('/api/tugas/:id/hasil-penggalian', requireAuth")
  && srv.includes('FIELD_HASIL_PENGGALIAN_V192')
  && srv.includes('Hasil/Penggalian Litmas hanya diisi PK pemilik tugas ini')
  && srv.includes('kosong = dikosongkan, tidak mandatory'));
cek('server: isian hanya dikirim ke PK pemilik/Admin TU di daftar tugas',
  srv.includes('hasil_penggalian: (litRow166 && (req.user.peran === \'ADMIN_TU\''));

console.log('== Statis: dokumen Orientasi & Kartu hanya Sedang Dibimbing ==');
cek('tombol cetak orientasi + kartu bergerbang klienSedangDibimbingUI',
  app.includes('onclick="cetakDokumenOrientasi(${kid})"')
  && app.includes('onclick="cetakKartuPembimbingan(${kid})"')
  && app.includes('klienSedangDibimbingUI(CUR_KLIEN) ? `<span class="btn-row"><button class="ghost sm noprint" onclick="cetakDokumenOrientasi'));
cek('cetak lewat preview modal v1.84 dari endpoint server',
  app.includes("bukaPreviewFile('/api/klien/' + kid + '/dokumen-pembimbingan?jenis=orientasi'")
  && app.includes("bukaPreviewFile('/api/klien/' + kid + '/dokumen-pembimbingan?jenis=kartu'")
  && app.includes('dokumen-pembimbingan'));
cek('server: gerbang Sedang Dibimbing + PK penanggung jawab + kartu otomatis wajib lapor',
  srv.includes("app.get('/api/klien/:id/dokumen-pembimbingan', requireAuth")
  && srv.includes('if (!klienSedangDibimbing(k.id))')
  && srv.includes('pkPenanggungJawabPembimbinganV159(req.user, k)')
  && srv.includes('Kartu\n  // Pembimbingan OTOMATIS dari wajib lapor')
  && srv.includes('barisKartuMap') && srv.includes('kejadianTurunanWajlap(k, dariKartu, sampaiKartu)'));

// ---------- server sandbox ----------
console.log('== Server sandbox ==');
const akar = process.cwd();
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v192-'));
  for (const f of ['server.js', 'hari-libur-skb-2026-2027.json']) cpSync(path.join(akar, f), path.join(dir, f));
  for (const d of ['lib', 'db', 'public']) cpSync(path.join(akar, d), path.join(dir, d), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'), path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  return dir;
}
async function jalankanServer(dir) {
  const port = 33192 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v192', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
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
  h.nama = h.body.user && h.body.user.nama;
  return h;
}
async function api(base, cookie, method, url, body) {
  const r = await fetch(base + url, { method,
    headers: { Cookie: cookie, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks, headers: r.headers };
}
const rowsDari = (j) => (j && (j.rows || j.data || (Array.isArray(j) ? j : []))) || [];

const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  const kepala = await login(sv.base, 'kepala', 'kepala123');
  let nUser = 0;
  const buatUser = async (username, nama, peran) => {
    await api(sv.base, admin.cookie, 'POST', '/api/users',
      { username, password: 'uji12345', nama, peran, seksi: 'BKD',
        nip: '199001012020012' + String(++nUser).padStart(3, '0'),
        jabatan_fungsional: peran === 'PK' ? 'PK_MUDA' : null });
    return login(sv.base, username, 'uji12345');
  };
  const pk = await buatUser('pk_penulis192', 'PK Penulis 192', 'PK');
  const pkLain = await buatUser('pk_lain192', 'PK Lain 192', 'PK');
  cek('login peran uji', admin.ok && kepala.ok && pk.ok && pkLain.ok);

  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  // A: tugas Litmas 2027 PK penulis, penggalian lama sebagian.
  const kA = db.prepare(
    `INSERT INTO klien (nama,kategori,no_registrasi,jenis_program,pk_id,status)
     VALUES ('Klien Litmas 192A','Dewasa','REG-2027-1921','PB',?,'Litmas')`).run(pk.id).lastInsertRowid;
  const litA = db.prepare(
    `INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,deadline,status,jenis_litmas,pk_id,penggalian_penjamin)
     VALUES (?,'1921/Lit.PB/10/I/2027','Lapas Contoh 192','2027-01-10','2027-01-20','Diproses','PB',?,'Penjamin lama 192')`)
    .run(kA, pk.id).lastInsertRowid;
  const tugasA = db.prepare(
    `INSERT INTO tugas_pk (pk_id,klien_id,litmas_id,jenis_tugas,deadline,status,sifat_tugas,rencana_tanggal_pelaksanaan)
     VALUES (?,?,?,'Laksanakan Litmas PB','2027-01-20','DIPROSES','LAYANAN','2027-01-12')`)
    .run(pk.id, kA, litA).lastInsertRowid;
  // B: klien Sedang Dibimbing PK penulis + penjamin + orientasi +
  // catatan wajib lapor tercatat (bulan berjalan relatif hari ini).
  const kini = new Date();
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const tglMulaiB = iso(new Date(kini.getFullYear(), kini.getMonth() - 2, 10));
  const tglAkhirB = iso(new Date(kini.getFullYear() + 1, kini.getMonth(), 10));
  const tglCatatB = iso(new Date(kini.getFullYear(), kini.getMonth() - 1, 10));
  const kB = db.prepare(
    `INSERT INTO klien (nama,kategori,no_registrasi,no_register_lama,jenis_program,pk_id,status,tgl_mulai,tgl_akhir)
     VALUES ('Klien Aktif 192B','Dewasa','REG-2026-1922','PB.1922/2026','PB',?,'Pembimbingan',?,?)`)
    .run(pk.id, tglMulaiB, tglAkhirB).lastInsertRowid;
  db.prepare(
    `INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,pk_id,status,tgl_mulai,tgl_akhir)
     VALUES (?,'PASCA_AJUDIKASI','Pembimbingan','PB',?,'Aktif',?,?)`).run(kB, pk.id, tglMulaiB, tglAkhirB);
  db.prepare(
    `INSERT INTO penjamin (klien_id,nama,hubungan,status) VALUES (?,'Penjamin 192B','Istri','Aktif')`).run(kB);
  db.prepare(
    `INSERT INTO orientasi (klien_id,tgl_orientasi,hak_dijelaskan,kewajiban_dijelaskan,larangan_dijelaskan,sanksi_dijelaskan,pernyataan_kesanggupan,saksi_penjamin,saksi_pk,no_kartu_pembimbingan)
     VALUES (?,?,1,1,1,1,1,'Penjamin 192B','PK Penulis 192','KB-192-001')`).run(kB, tglMulaiB);
  db.prepare(
    `INSERT INTO jadwal (klien_id,jenis,tanggal,keterangan,status,tanggal_wajib_lapor_turunan)
     VALUES (?,'Wajib Lapor',?,'Hadir tepat waktu 192','Hadir',?)`).run(kB, tglCatatB, tglCatatB);
  // C: Litmas saja (belum aktif bimbingan). D: Berakhir + orientasi lama.
  const kC = db.prepare(
    `INSERT INTO klien (nama,kategori,no_registrasi,jenis_program,pk_id,status)
     VALUES ('Klien Litmas Saja 192C','Dewasa','REG-2026-1923','PB',?,'Litmas')`).run(pk.id).lastInsertRowid;
  db.prepare(
    `INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,pk_id,status)
     VALUES (?,'PASCA_AJUDIKASI','Litmas PB','PB',?,'Aktif')`).run(kC, pk.id);
  const kD = db.prepare(
    `INSERT INTO klien (nama,kategori,no_registrasi,no_register_lama,jenis_program,pk_id,status,tgl_mulai,tgl_akhir)
     VALUES ('Klien Berakhir 192D','Dewasa','REG-2024-1924','PB.1924/2024','PB',?,'Selesai','2024-01-05','2025-06-30')`)
    .run(pk.id).lastInsertRowid;
  db.prepare(
    `INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,pk_id,status,tgl_mulai,tgl_akhir)
     VALUES (?,'PASCA_AJUDIKASI','Pembimbingan','PB',?,'Selesai','2024-01-05','2025-06-30')`).run(kD, pk.id);
  db.prepare(
    `INSERT INTO orientasi (klien_id,tgl_orientasi,no_kartu_pembimbingan) VALUES (?,'2024-01-10','KB-192-004')`).run(kD);
  // E: Sedang Dibimbing caseload PK lain, PK penulis hanya tertaut
  // Litmas lama (bisa buka profil, tidak boleh cetak dokumen).
  const kE = db.prepare(
    `INSERT INTO klien (nama,kategori,no_registrasi,no_register_lama,jenis_program,pk_id,status,tgl_mulai,tgl_akhir)
     VALUES ('Klien Aktif 192E','Dewasa','REG-2026-1925','PB.1925/2026','PB',?,'Pembimbingan',?,?)`)
    .run(pkLain.id, tglMulaiB, tglAkhirB).lastInsertRowid;
  db.prepare(
    `INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,pk_id,status,tgl_mulai,tgl_akhir)
     VALUES (?,'PASCA_AJUDIKASI','Pembimbingan','PB',?,'Aktif',?,?)`).run(kE, pkLain.id, tglMulaiB, tglAkhirB);
  db.prepare(
    `INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,status,jenis_litmas,pk_id)
     VALUES (?,'1925/Lit.PB/05/I/2026','Lapas Contoh 192','2026-01-05','Selesai','PB',?)`).run(kE, pk.id);
  db.close();

  console.log('== Hasil/Penggalian: tampil, parsial, kosong, scope ==');
  const tugasPk = rowsDari((await api(sv.base, pk.cookie, 'GET', '/api/tugas')).json);
  const barisA = tugasPk.find(t => Number(t.id) === Number(tugasA));
  cek('Langkah Tugas membawa isian lama Hasil/Penggalian',
    !!barisA && barisA.hasil_penggalian
    && barisA.hasil_penggalian.penggalian_penjamin === 'Penjamin lama 192'
    && barisA.hasil_penggalian.rekomendasi === null, JSON.stringify(barisA && barisA.hasil_penggalian));
  const tugasAdmin = rowsDari((await api(sv.base, admin.cookie, 'GET', '/api/tugas')).json);
  const tugasKepala = rowsDari((await api(sv.base, kepala.cookie, 'GET', '/api/tugas')).json);
  cek('isian tidak dikirim ke pejabat bukan pemilik',
    tugasAdmin.some(t => Number(t.id) === Number(tugasA) && t.hasil_penggalian)
    && tugasKepala.every(t => Number(t.id) !== Number(tugasA) || t.hasil_penggalian === null));

  const simpan = (cookie, body) => api(sv.base, cookie, 'PUT', `/api/tugas/${tugasA}/hasil-penggalian`, body);
  cek('simpan kosong {} diterima (tidak mandatory)', (await simpan(pk.cookie, {})).ok);
  const parsial = await simpan(pk.cookie, { rekomendasi: 'Layak PB 192', penggalian_masyarakat: 'Lingkungan menerima 192' });
  cek('simpan parsial diterima, field lain utuh',
    parsial.ok && parsial.json.hasil_penggalian.rekomendasi === 'Layak PB 192'
    && parsial.json.hasil_penggalian.penggalian_penjamin === 'Penjamin lama 192'
    && parsial.json.hasil_penggalian.kelengkapan === null, JSON.stringify(parsial.json));
  cek('kelengkapan salah ditolak 400', (await simpan(pk.cookie, { kelengkapan: 'Setengah' })).status === 400);
  cek('PK lain ditolak 403', (await simpan(pkLain.cookie, { rekomendasi: 'jahat' })).status === 403);
  cek('Kepala ditolak 403', (await simpan(kepala.cookie, { rekomendasi: 'jahat' })).status === 403);
  cek('Admin TU boleh koreksi lewat pintu sama',
    (await simpan(admin.cookie, { kelengkapan: 'Lengkap' })).ok);
  const kosongkan = await simpan(pk.cookie, { kelengkapan: '', rekomendasi: '', penggalian_penjamin: '',
    penggalian_masyarakat: '', penggalian_pemerintah: '', penggalian_lain: '', pasal54: '' });
  cek('semua dikosongkan diterima', kosongkan.ok
    && Object.values(kosongkan.json.hasil_penggalian).every(v => v === null),
    JSON.stringify(kosongkan.json));

  console.log('== Kosong tidak menghalangi alur: bukti tetap jalan ==');
  const fd = new FormData();
  fd.append('foto_bukti', new Blob([Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3])], { type: 'image/jpeg' }), 'foto-192.jpg');
  fd.append('surat_srikandi', new Blob(['%PDF-1.4 surat tugas uji 192'], { type: 'application/pdf' }), 'surat-192.pdf');
  const rBukti = await fetch(`${sv.base}/api/litmas/${litA}/bukti-pelaksanaan`,
    { method: 'POST', headers: { Cookie: pk.cookie }, body: fd });
  const jBukti = await rBukti.json().catch(() => ({}));
  cek('unggah bukti sesudah Hasil/Penggalian kosong tetap berhasil',
    rBukti.ok && jBukti.pelaksanaan && jBukti.pelaksanaan.foto && jBukti.pelaksanaan.surat_srikandi,
    `status=${rBukti.status} ${JSON.stringify(jBukti).slice(0, 200)}`);
  const detLitA = (await api(sv.base, pk.cookie, 'GET', `/api/litmas/${litA}`)).json;
  cek('detail Litmas baca-saja: penggalian kosong tampil apa adanya, status tidak berubah pintu hasil',
    detLitA.penggalian_penjamin === null && detLitA.status === 'Diproses',
    JSON.stringify({ s: detLitA.status, p: detLitA.penggalian_penjamin }));

  console.log('== Dokumen Orientasi & Kartu: hanya Sedang Dibimbing ==');
  const dok = (cookie, kid, jenis, extra = '') =>
    api(sv.base, cookie, 'GET', `/api/klien/${kid}/dokumen-pembimbingan?jenis=${jenis}${extra}`);
  const oriB = await dok(pk.cookie, kB, 'orientasi');
  cek('dokumen orientasi klien aktif: kop + data + materi + jadwal',
    oriB.ok && oriB.teks.includes('DOKUMEN ORIENTASI PEMBIMBINGAN')
    && oriB.teks.includes('Klien Aktif 192B') && oriB.teks.includes('KB-192-001')
    && oriB.teks.includes('Hak Klien') && oriB.teks.includes('Kewajiban Klien')
    && oriB.teks.includes('Larangan') && oriB.teks.includes('Sanksi')
    && oriB.teks.includes('PK Penulis 192') && oriB.teks.includes('Penjamin 192B'),
    oriB.teks.slice(0, 200));
  const kartuB = await dok(pk.cookie, kB, 'kartu');
  const tglTurunanDepan = iso(new Date(kini.getFullYear(), kini.getMonth() + 1, 10));
  const fmtID = (isoTgl) => new Date(isoTgl + 'T00:00:00')
    .toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  cek('kartu klien aktif: nomor kartu + baris wajib lapor tercatat (Hadir + catatan)',
    kartuB.ok && kartuB.teks.includes('KARTU PEMBIMBINGAN')
    && kartuB.teks.includes('KB-192-001')
    && kartuB.teks.includes('Wajib Lapor (otomatis dari jadwal pembimbingan)')
    && kartuB.teks.includes(fmtID(tglCatatB)) && kartuB.teks.includes('Hadir')
    && kartuB.teks.includes('Hadir tepat waktu 192'),
    kartuB.teks.slice(0, 300));
  cek('kartu berisi baris wajib lapor turunan mendatang (kolom kosong untuk dicetak)',
    kartuB.teks.includes(fmtID(tglTurunanDepan))
    && kartuB.teks.includes('Tanda Tangan PK')
    && (kartuB.teks.match(/<tr><td>\d+<\/td>/g) || []).length >= 6,
    `baris=${(kartuB.teks.match(/<tr><td>\d+<\/td>/g) || []).length}`);
  const unduhB = await dok(pk.cookie, kB, 'kartu', '&unduh=1');
  cek('unduhan kartu bernama rapi (preview v1.84)',
    unduhB.ok && String(unduhB.headers.get('content-disposition') || '').includes('Kartu Pembimbingan - '),
    unduhB.headers.get('content-disposition'));
  cek('Kepala/Admin TU boleh dokumen klien aktif',
    (await dok(kepala.cookie, kB, 'kartu')).ok && (await dok(admin.cookie, kB, 'orientasi')).ok);
  cek('Litmas saja ditolak 409 (orientasi + kartu)',
    (await dok(pk.cookie, kC, 'orientasi')).status === 409
    && (await dok(pk.cookie, kC, 'kartu')).status === 409);
  cek('Berakhir ditolak 409 walau orientasi lama ada',
    (await dok(pk.cookie, kD, 'kartu')).status === 409
    && (await dok(admin.cookie, kD, 'orientasi')).status === 409);
  cek('PK bukan caseload ditolak 403 (tertaut Litmas lama saja)',
    (await dok(pk.cookie, kE, 'kartu')).status === 403);
  cek('PK penanggung jawab klien E boleh', (await dok(pkLain.cookie, kE, 'kartu')).ok);
  cek('jenis dokumen salah ditolak 400', (await dok(pk.cookie, kB, 'lainnya')).status === 400);
} finally {
  await sv.berhenti();
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
