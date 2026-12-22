// Uji v1.91 — Alih PK klien pembimbingan aktif (Fayhsa 17 Des 2026:
// klien Sedang Dibimbing yang PK-nya pindah kantor/alasan lain
// harus digantikan PK lain, settingnya harus jelas). Pintu jelas
// tombol Alihkan ke PK Lain di Profil Klien 360 ->
// POST /api/klien/:id/alih-pk (Bagian Registrasi/Admin TU saja,
// alasan bebas wajib, PK pengganti aktif dan tidak sama), memakai
// penunjukanPkResmi yang sama dengan alih tugas Tugas PK existing:
// caseload + episode aktif + tugas berjalan (termasuk Litmas
// berjalan terkait) + alur + catatan layanan aktif pindah
// sekaligus, episode tanpa tugas berjalan mendapat tugas
// penunjukan baru, riwayat + audit tercatat, WhatsApp hanya jalur
// Litmas existing. Tanpa Playwright: statis + server sandbox.
// Jalankan dari root salinan uji: node tools/test-v191.mjs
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
  && app.includes("const APP_VERSION = 'v2.88';"));
cek('definisi v1.91 di AGENTS.md sesudah v1.90, sebelum Sebelum push',
  agents.indexOf('## Definisi v1.91') > agents.indexOf('## Definisi v1.90')
  && agents.indexOf('## Definisi v1.91') < agents.indexOf('## Sebelum push')
  && agents.includes('Alih PK Klien Pembimbingan Aktif'));

console.log('== Statis: pintu Profil 360 + gerbang server ==');
cek('tombol Alihkan ke PK Lain di kepala Profil 360 ber-flag server',
  app.includes("k.boleh_alih_pk ? `<button class=\"gold\" onclick=\"openAlihPkKlienModal()\">")
  && app.includes("'Alihkan ke PK Lain'") && app.includes("'Tunjuk PK Pembimbingan'"));
cek('modal: PK saat ini + pilihan tanpa PK sekarang + alasan bebas wajib',
  app.includes('function openAlihPkKlienModal()')
  && app.includes('PK saat ini: <b>${esc(pkLama.nama')
  && app.includes("PKLIST.filter(p => String(p.id) !== String(pkLama.id || ''))")
  && app.includes('cth: PK pindah kantor / cuti / penyesuaian beban kerja')
  && app.includes("api('/api/klien/' + k.id + '/alih-pk'"));
cek('riwayat alih tampil di Ringkasan Profil 360',
  app.includes('function riwayatAlihPkHTML(k)') && app.includes('${riwayatAlihPkHTML(k)}')
  && app.includes('Riwayat Alih PK'));
cek('modal alih tugas Tugas PK tidak lagi memilih PK sekarang',
  app.includes("PKLIST.filter(p => String(p.id) !== String(t.pk_id))")
  && app.includes('Klien Aktif Bimbingan dialihkan ke PK lain dari Profil Klien 360'));
cek('server: endpoint alih-pk khusus Bagian Registrasi + gerbang aktif + validasi',
  srv.includes("app.post('/api/klien/:id/alih-pk', requireAuth, requireRegistrasi()")
  && srv.includes('klienSedangDibimbing(k.id)')
  && srv.includes('Alasan pengalihan wajib diisi')
  && srv.includes('PK pengganti tidak boleh sama dengan PK sekarang')
  && srv.includes('function episodePembimbinganAktifV191(k)')
  && srv.includes('function pkPembimbinganV191(k)'));
cek('server: flag boleh_alih_pk + riwayat di klienDetail, audit Alih PK',
  srv.includes('boleh_alih_pk:') && srv.includes('riwayat_alih_pk:')
  && srv.includes("'alih-pk': 'Alih PK'")
  && srv.includes("segmen.includes('alih-pk')) modul = 'Tugas PK'"));
cek('server: alih tugas existing menolak PK sama',
  srv.includes('PK baru tidak boleh sama dengan PK sekarang — pilih PK lain untuk mengalihkan tugas ini.'));

// ---------- server sandbox ----------
console.log('== Server sandbox: alih aktif + validasi + kewenangan ==');
const akar = process.cwd();
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v191-'));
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
  const port = 33191 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v191', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
  return { ok: r.ok, status: r.status, json, teks };
}
const rowsDari = (j) => (j && (j.rows || j.data || (Array.isArray(j) ? j : []))) || [];

const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  const kasubsiReg = await login(sv.base, 'kasubsi_reg', 'reg123');
  const kepala = await login(sv.base, 'kepala', 'kepala123');
  const kasi = await login(sv.base, 'kasi_bkd', 'kasi123');
  let nUser = 0;
  const buatUser = async (username, nama, peran) => {
    await api(sv.base, admin.cookie, 'POST', '/api/users',
      { username, password: 'uji12345', nama, peran, seksi: 'BKD',
        nip: '199001012020011' + String(++nUser).padStart(3, '0'),
        jabatan_fungsional: peran === 'PK' ? 'PK_MUDA' : null });
    return login(sv.base, username, 'uji12345');
  };
  const pkLama = await buatUser('pk_lama191', 'PK Lama 191', 'PK');
  const pkBaru = await buatUser('pk_baru191', 'PK Baru 191', 'PK');
  const pkLain = await buatUser('pk_lain191', 'PK Lain 191', 'PK');
  const opReg = await buatUser('op_reg191', 'Operator Registrasi 191', 'PK');
  const kasubsiBimkemas = await buatUser('kasubsi_bimkemas191', 'Kasubsi Bimkemas 191', 'KASUBSI_BIMKEMAS');
  const daftarFungsi = (await api(sv.base, admin.cookie, 'GET', '/api/fungsi')).json;
  const fungsiRows = Array.isArray(daftarFungsi) ? daftarFungsi : (daftarFungsi.fungsi || []);
  const opFungsi = fungsiRows.find(f => f.kode === 'OPERATOR_REGISTRASI');
  await api(sv.base, admin.cookie, 'POST', `/api/users/${opReg.id}/fungsi`, { fungsi_id: opFungsi.id });
  cek('login peran uji + operator registrasi',
    admin.ok && kasubsiReg.ok && kepala.ok && kasi.ok && pkLama.ok && pkBaru.ok && opReg.ok && !!opFungsi);

  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const buatKlienAktif = (nama, noLama) => db.prepare(
    `INSERT INTO klien (nama,kategori,no_registrasi,no_register_lama,jenis_program,pk_id,status)
     VALUES (?,'Dewasa',?,?,'PB',?,'Pembimbingan')`)
    .run(nama, 'REG-2026-' + noLama.replace(/[^0-9]/g, ''), noLama, pkLama.id).lastInsertRowid;
  const buatKedAktif = (klienId) => db.prepare(
    `INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,pk_id,status,tgl_mulai,tgl_akhir)
     VALUES (?,'PASCA_AJUDIKASI','Pembimbingan','PB',?,'Aktif','2026-01-05','2027-06-30')`)
    .run(klienId, pkLama.id).lastInsertRowid;

  // A: klien aktif historis TANPA tugas berjalan + Litmas historis
  // selesai (riwayat penulis lama) + alur pembimbingan berjalan.
  const kA = buatKlienAktif('Klien Aktif 191A', 'PB.1911/2025');
  const kedA = buatKedAktif(kA);
  const litHistA = db.prepare(
    `INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,status,jenis_litmas,pk_id)
     VALUES (?,'1911/Lit.PB/05/I/2026','Lapas Contoh 191','2026-01-05','Selesai','PB',?)`)
    .run(kA, pkLama.id).lastInsertRowid;
  const alurA = db.prepare(
    `INSERT INTO alur_kasus (klien_id,kedudukan_id,jenis_usulan,tahap,status,pk_id)
     VALUES (?,?,'PB','LAYANAN','BERJALAN',?)`).run(kA, kedA, pkLama.id).lastInsertRowid;

  // B: klien aktif + tugas pembimbingan berjalan + tugas Litmas
  // berjalan 2027 + pendampingan Berjalan, semua ber-PK lama.
  const kB = buatKlienAktif('Klien Aktif 191B', 'PB.1912/2025');
  const kedB = buatKedAktif(kB);
  const tugasBimbB = db.prepare(
    `INSERT INTO tugas_pk (pk_id,klien_id,kedudukan_id,jenis_tugas,deadline,status,sifat_tugas)
     VALUES (?,?,?,'Pembimbingan','2027-06-30','DIPROSES','LAYANAN')`)
    .run(pkLama.id, kB, kedB).lastInsertRowid;
  const litB = db.prepare(
    `INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,deadline,status,jenis_litmas,pk_id)
     VALUES (?,'1912/Lit.CB/10/I/2027','Lapas Contoh 191','2027-01-10','2027-01-20','Diproses','CB',?)`)
    .run(kB, pkLama.id).lastInsertRowid;
  const tugasLitB = db.prepare(
    `INSERT INTO tugas_pk (pk_id,klien_id,litmas_id,jenis_tugas,deadline,status,sifat_tugas)
     VALUES (?,?,?,'Laksanakan Litmas CB','2027-01-20','DIPROSES','LAYANAN')`)
    .run(pkLama.id, kB, litB).lastInsertRowid;
  const pendB = db.prepare(
    `INSERT INTO pendampingan (klien_id,jenis,pk_id,status) VALUES (?,'PENDAMPINGAN_ANAK',?,'Berjalan')`)
    .run(kB, pkLama.id).lastInsertRowid;

  // C: bukan pembimbingan aktif — Litmas saja + Berakhir.
  const kC = db.prepare(
    `INSERT INTO klien (nama,kategori,no_registrasi,jenis_program,pk_id,status)
     VALUES ('Klien Litmas Saja 191C','Dewasa','REG-2026-1913','PB',?,'Litmas')`)
    .run(pkLama.id).lastInsertRowid;
  db.prepare(
    `INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,pk_id,status)
     VALUES (?,'PASCA_AJUDIKASI','Litmas PB','PB',?,'Aktif')`).run(kC, pkLama.id);
  const kD = buatKlienAktif('Klien Berakhir 191D', 'PB.1914/2025');
  db.prepare(
    `INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,pk_id,status,tgl_mulai,tgl_akhir)
     VALUES (?,'PASCA_AJUDIKASI','Pembimbingan','PB',?,'Selesai','2024-01-05','2025-06-30')`)
    .run(kD, pkLama.id);
  // E: klien aktif dialih Operator Registrasi (fungsi).
  const kE = buatKlienAktif('Klien Aktif 191E', 'PB.1915/2025');
  buatKedAktif(kE);
  db.close();

  const alih = (cookie, klienId, body) => api(sv.base, cookie, 'POST', `/api/klien/${klienId}/alih-pk`, body);

  console.log('== Validasi + kewenangan (klien A) ==');
  cek('alasan kosong ditolak 400',
    (await alih(admin.cookie, kA, { pk_id: pkBaru.id, alasan_alih: '  ' })).status === 400);
  cek('PK pengganti kosong ditolak 400',
    (await alih(admin.cookie, kA, { alasan_alih: 'pindah kantor' })).status === 400);
  cek('PK pengganti sama dengan PK sekarang ditolak 400',
    (await alih(admin.cookie, kA, { pk_id: pkLama.id, alasan_alih: 'pindah kantor' })).status === 400);
  cek('PK pengganti tidak ada ditolak 400',
    (await alih(admin.cookie, kA, { pk_id: 999191, alasan_alih: 'pindah kantor' })).status === 400);
  for (const [nama, u] of [['Kepala', kepala], ['Kasi', kasi],
      ['Kasubsi Bimkemas', kasubsiBimkemas], ['PK pemilik', pkLama], ['PK lain', pkLain]]) {
    const r = await alih(u.cookie, kA, { pk_id: pkBaru.id, alasan_alih: 'pindah kantor' });
    cek(`${nama} ditolak alih PK (403)`, r.status === 403, `status=${r.status} ${JSON.stringify(r.json)}`);
  }
  cek('klien Litmas saja ditolak 409 berarahan',
    (await alih(admin.cookie, kC, { pk_id: pkBaru.id, alasan_alih: 'pindah kantor' })).status === 409);
  cek('klien Berakhir ditolak 409',
    (await alih(admin.cookie, kD, { pk_id: pkBaru.id, alasan_alih: 'pindah kantor' })).status === 409);

  const detAAdmin = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${kA}`)).json;
  const detAKepala = (await api(sv.base, kepala.cookie, 'GET', `/api/klien/${kA}`)).json;
  const detAPkLama = (await api(sv.base, pkLama.cookie, 'GET', `/api/klien/${kA}`)).json;
  cek('tombol hanya untuk berwenang + aktif (flag server)',
    detAAdmin.boleh_alih_pk === true && detAKepala.boleh_alih_pk === false
    && detAPkLama.boleh_alih_pk === false
    && detAAdmin.keaktifan === 'aktif'
    && Number(detAAdmin.pk_pembimbingan.id) === Number(pkLama.id),
    JSON.stringify({ a: detAAdmin.boleh_alih_pk, k: detAKepala.boleh_alih_pk, pk: detAAdmin.pk_pembimbingan }));

  console.log('== Alih sukses A: historis tanpa tugas berjalan ==');
  const rA = await alih(admin.cookie, kA, { pk_id: pkBaru.id, alasan_alih: 'PK pindah kantor' });
  cek('alih A berhasil + tugas penunjukan baru lahir',
    rA.ok && rA.json.tugas_baru.length === 1 && Number(rA.json.pk_baru.id) === Number(pkBaru.id)
    && Number(rA.json.pk_lama.id) === Number(pkLama.id), JSON.stringify(rA.json));
  await tidur(500);
  const db2 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db2.exec('PRAGMA busy_timeout=15000');
  const baris = (sql, ...a) => db2.prepare(sql).get(...a);
  cek('caseload + kedudukan + alur A pindah ke PK baru',
    Number(baris('SELECT pk_id FROM klien WHERE id=?', kA).pk_id) === Number(pkBaru.id)
    && Number(baris('SELECT pk_id FROM kedudukan_hukum WHERE id=?', kedA).pk_id) === Number(pkBaru.id)
    && Number(baris('SELECT pk_id FROM alur_kasus WHERE id=?', alurA).pk_id) === Number(pkBaru.id));
  const tugasBaruA = baris('SELECT * FROM tugas_pk WHERE id=?', rA.json.tugas_baru[0]);
  cek('tugas baru A: PK baru, tertaut kedudukan, tenggat akhir pembimbingan',
    Number(tugasBaruA.pk_id) === Number(pkBaru.id)
    && Number(tugasBaruA.kedudukan_id) === Number(kedA)
    && tugasBaruA.deadline === '2027-06-30' && tugasBaruA.status === 'BARU',
    JSON.stringify(tugasBaruA));
  cek('Litmas historis A tetap penulis lama (riwayat utuh)',
    Number(baris('SELECT pk_id FROM litmas WHERE id=?', litHistA).pk_id) === Number(pkLama.id));
  const riwayatA = db2.prepare(
    `SELECT a.*, u.nama AS user_nama FROM aktivitas a LEFT JOIN users u ON u.id=a.user_id
     WHERE a.klien_id=? AND a.aksi='Alih PK Pembimbingan'`).all(kA);
  cek('riwayat alih A tercatat: lama -> baru + alasan + oleh siapa',
    riwayatA.length === 1 && riwayatA[0].detail.includes('PK Lama 191')
    && riwayatA[0].detail.includes('PK Baru 191')
    && riwayatA[0].detail.includes('PK pindah kantor')
    && riwayatA[0].user_nama === admin.nama, JSON.stringify(riwayatA));
  const tugasCountA = baris('SELECT COUNT(*) c FROM tugas_pk WHERE klien_id=?', kA).c;
  const rAUlang = await alih(admin.cookie, kA, { pk_id: pkBaru.id, alasan_alih: 'PK pindah kantor' });
  cek('alih ulang ke PK yang sama ditolak, tidak ada tugas/riwayat dobel',
    rAUlang.status === 400
    && baris('SELECT COUNT(*) c FROM tugas_pk WHERE klien_id=?', kA).c === tugasCountA
    && db2.prepare("SELECT COUNT(*) c FROM aktivitas WHERE klien_id=? AND aksi='Alih PK Pembimbingan'").get(kA).c === 1);
  db2.close();

  console.log('== Alih sukses B: tugas berjalan + Litmas terkait (Kasubsi Registrasi) ==');
  const rB = await alih(kasubsiReg.cookie, kB, { pk_id: pkBaru.id, alasan_alih: 'Penyesuaian beban kerja' });
  cek('alih B berhasil, kedua tugas berjalan ikut pindah (id sama)',
    rB.ok && rB.json.tugas_dialihkan.map(Number).includes(Number(tugasBimbB))
    && rB.json.tugas_dialihkan.map(Number).includes(Number(tugasLitB))
    && rB.json.tugas_baru.length === 0, JSON.stringify(rB.json));
  await tidur(1000); // WhatsApp/sprint Litmas fire-and-forget
  const db3 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db3.exec('PRAGMA busy_timeout=15000');
  const b3 = (sql, ...a) => db3.prepare(sql).get(...a);
  cek('tugas pembimbingan + tugas Litmas + Litmas + pendampingan B ber-PK baru',
    Number(b3('SELECT pk_id FROM tugas_pk WHERE id=?', tugasBimbB).pk_id) === Number(pkBaru.id)
    && Number(b3('SELECT pk_id FROM tugas_pk WHERE id=?', tugasLitB).pk_id) === Number(pkBaru.id)
    && Number(b3('SELECT pk_id FROM litmas WHERE id=?', litB).pk_id) === Number(pkBaru.id)
    && Number(b3('SELECT pk_id FROM pendampingan WHERE id=?', pendB).pk_id) === Number(pkBaru.id)
    && Number(b3('SELECT pk_id FROM klien WHERE id=?', kB).pk_id) === Number(pkBaru.id)
    && Number(b3('SELECT pk_id FROM kedudukan_hukum WHERE id=?', kedB).pk_id) === Number(pkBaru.id));
  cek('alasan alih tercatat di tugas yang dialihkan',
    b3('SELECT alasan_alih FROM tugas_pk WHERE id=?', tugasBimbB).alasan_alih === 'Penyesuaian beban kerja');
  const pengingatB = db3.prepare(
    'SELECT * FROM pengingat_log WHERE tugas_id=?').all(tugasLitB);
  const pengingatBimbB = db3.prepare(
    'SELECT * FROM pengingat_log WHERE tugas_id=?').all(tugasBimbB);
  cek('WhatsApp tepat satu jalur Litmas (ALIH_TUGAS), pembimbingan murni tanpa WA baru',
    pengingatB.length === 1 && pengingatB[0].jenis === 'ALIH_TUGAS'
    && pengingatBimbB.length === 0,
    JSON.stringify({ lit: pengingatB, bimb: pengingatBimbB }));
  db3.close();

  console.log('== Konsistensi permukaan: caseload + Tugas Saya + Profil + audit ==');
  const klienPkLama = rowsDari((await api(sv.base, pkLama.cookie, 'GET', '/api/klien?limit=100')).json);
  const klienPkBaru = rowsDari((await api(sv.base, pkBaru.cookie, 'GET', '/api/klien?limit=100')).json);
  cek('daftar klien PK lama tidak lagi memuat A+B, PK baru memuat keduanya',
    !klienPkLama.some(k => [Number(kA), Number(kB)].includes(Number(k.id)))
    && [Number(kA), Number(kB)].every(id => klienPkBaru.some(k => Number(k.id) === id)));
  const tugasPkLama = rowsDari((await api(sv.base, pkLama.cookie, 'GET', '/api/tugas')).json);
  const tugasPkBaru = rowsDari((await api(sv.base, pkBaru.cookie, 'GET', '/api/tugas')).json);
  cek('Tugas Saya PK lama bersih dari A+B, PK baru memuat tugas A+B',
    !tugasPkLama.some(t => [Number(kA), Number(kB)].includes(Number(t.klien_id)))
    && tugasPkBaru.some(t => Number(t.id) === Number(tugasBimbB))
    && tugasPkBaru.some(t => Number(t.id) === Number(tugasLitB))
    && tugasPkBaru.some(t => Number(t.klien_id) === Number(kA)));
  const detB = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${kB}`)).json;
  cek('Profil 360 B: PK baru + riwayat alih tampil',
    detB.pk_nama === 'PK Baru 191' && detB.keaktifan === 'aktif'
    && (detB.riwayat_alih_pk || []).some(a => a.detail.includes('Penyesuaian beban kerja')),
    JSON.stringify({ pk: detB.pk_nama, riwayat: detB.riwayat_alih_pk }));
  await tidur(400); // audit dicatat saat respons selesai
  const audit = (await api(sv.base, admin.cookie, 'GET',
    '/api/audit-log?aksi=' + encodeURIComponent('Alih PK') + '&limit=100')).json;
  const barisAudit = rowsDari(audit);
  cek('audit log mencatat Alih PK (modul Tugas PK, PK pengganti + alasan, tanpa nilai sensitif)',
    barisAudit.length >= 2 && barisAudit.every(r => r.modul === 'Tugas PK')
    && barisAudit.some(r => String(r.detail || '').includes('PK Baru 191')
      && String(r.detail || '').includes('pindah kantor'))
    && barisAudit.some(r => Number(r.user_id) === Number(kasubsiReg.id)),
    JSON.stringify(barisAudit).slice(0, 400));

  console.log('== Operator Registrasi + alih tugas existing PK sama ==');
  const rE = await alih(opReg.cookie, kE, { pk_id: pkBaru.id, alasan_alih: 'PK cuti panjang' });
  cek('Operator Registrasi (fungsi) boleh mengalihkan klien aktif',
    rE.ok && Number(rE.json.pk_baru.id) === Number(pkBaru.id), JSON.stringify(rE.json));
  const rSama = await api(sv.base, admin.cookie, 'PUT', `/api/tugas/${tugasBimbB}`,
    { pk_id: pkBaru.id, alasan_alih: 'uji pk sama' });
  cek('alih tugas Tugas PK ke PK yang sama ditolak 400', rSama.status === 400,
    `status=${rSama.status} ${JSON.stringify(rSama.json)}`);
} finally {
  await sv.berhenti();
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
