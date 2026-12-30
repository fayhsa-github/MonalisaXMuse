// Uji v4.00 — dua surat tugas Litmas bukan limpahan
// (Fayhsa 29 Des 2026 08:25-08:27 WIB): Kunjungan Klien +
// Kunjungan Penjamin nomor/tanggal sendiri; limpahan satu
// Kunjungan Penjamin; ambigu PK mengoreksi; bukti terpisah.
// Statis + unit lib + sandbox server, tanpa Playwright.
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const mobile = readFileSync('../monalisa-mobile/App.js', 'utf8');

console.log('== Versi + sintaks ==');
for (const f of ['public/app.js', 'server.js',
  'lib/surat-tugas-litmas-v400.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); } catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.50', app.includes("const APP_VERSION = 'v4.85';"));
cek('web pilihan keperluan Buku + rencana',
  app.includes('spKeperluan') && app.includes('rsKeperluan')
  && app.includes('keperluan_sprint:'));
cek('mobile pilihan keperluan rencana + daftar',
  mobile.includes('rencanaKeperluan') && mobile.includes('keperluanSprint')
  && mobile.includes('keperluan_sprint:'));
cek('kolom keperluan_sprint migrasi idempoten',
  server.includes("'keperluan_sprint'"));

console.log('== Unit deteksi limpahan + keperluan ==');
const lib = require('../lib/surat-tugas-litmas-v400.js');
let d = lib.deteksiLimpahLitmasV400({
  litmas: { pemohon: 'Lapas Kelas I Cipinang' }, kedudukan: {}, teks: '' });
cek('pemohon Lapas = bukan limpahan, tidak ambigu',
  !d.limpah && !d.ambigu);
cek('bukan limpahan dua keperluan klien+penjamin',
  lib.keperluanSuratTugasLitmasV400({ deteksi: d,
    pemohon: 'Lapas Kelas I Cipinang' })
    .map(k => k.kode).join() === 'KUNJUNGAN_KLIEN,KUNJUNGAN_PENJAMIN');
d = lib.deteksiLimpahLitmasV400({
  litmas: { pemohon: 'Bapas Kelas I Jakarta Selatan',
    no_surat_pelimpahan: 'WP.10.PAS.8/PK.07.01/001' },
  kedudukan: {}, teks: '' });
cek('surat pelimpahan + Bapas lain = limpahan', d.limpah);
cek('limpahan satu keperluan penjamin',
  lib.keperluanSuratTugasLitmasV400({ deteksi: d })
    .map(k => k.kode).join() === 'KUNJUNGAN_PENJAMIN');
cek('limpahan kunjungan klien ditolak',
  !!lib.validasiKeperluanV400(d, 'KUNJUNGAN_KLIEN').error);
d = lib.deteksiLimpahLitmasV400({
  litmas: { pemohon: null }, kedudukan: {}, teks: '' });
cek('pemohon kosong tanpa penanda = ambigu', !d.limpah && d.ambigu);
cek('ambigu dua keperluan boleh dikoreksi PK',
  !lib.validasiKeperluanV400(d, 'KUNJUNGAN_KLIEN').error
  && !lib.validasiKeperluanV400(d, 'KUNJUNGAN_PENJAMIN').error);

// ---------- sandbox ----------
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v400-'));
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
  const port = 35400 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v400-rahasia-sandbox-saja' };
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

console.log('== Sandbox: dua nomor / satu nomor / bukti ==');
const dir = buatSandbox();
const sv = await jalankan(dir);
try {
  const regD = await login(sv.base, 'kasubsi_reg', 'reg123');
  const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
  cek('login register/PK', regD.ok && pk.ok);
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.exec('PRAGMA busy_timeout=10000');
  let urut = 0;
  const buatKasus = (nama, litmasExtra) => {
    const kid = Number(db.prepare(`INSERT INTO klien
      (nama,kategori,jenis_kelamin,tgl_lahir,alamat,no_registrasi,
       jenis_program) VALUES (?,?,?,?,?,?,?)`).run(nama, 'Dewasa', 'L',
      '1990-05-01', 'Jl Uji 400', 'UJI400-' + (++urut), 'PB')
      .lastInsertRowid);
    const kedId = Number(db.prepare(`INSERT INTO kedudukan_hukum
      (klien_id,tahap,jenis,program,tgl_mulai,status)
      VALUES (?,?,?,?,?,?)`).run(kid, 'PASCA_AJUDIKASI', 'Litmas PB',
      'LITMAS', '2026-12-29', 'Aktif').lastInsertRowid);
    const litId = Number(db.prepare(`INSERT INTO litmas
      (klien_id,jenis_litmas,deadline,status,tgl_registrasi,pemohon,
       no_surat_pelimpahan,pk_id) VALUES (?,?,?,?,?,?,?,?)`).run(kid,
      litmasExtra.jenis || 'PB', '2027-01-07', 'Diproses', '2026-12-29',
      litmasExtra.pemohon || null,
      litmasExtra.noPelimpahan || null, pk.id).lastInsertRowid);
    return { kid, kedId, litId };
  };
  const bukan = buatKasus('Bukan Limpahan 400',
    { pemohon: 'Lapas Kelas I Cipinang' });
  const limpah = buatKasus('Limpahan 400',
    { pemohon: 'Bapas Kelas I Jakarta Selatan',
      noPelimpahan: 'WP.10.PAS.8/PK.07.01/777' });
  const ambigu = buatKasus('Ambigu 400', { pemohon: null });
  db.close();
  const tugasId = {};
  for (const [nama, k] of [['bukan', bukan], ['limpah', limpah],
      ['ambigu', ambigu]]) {
    const r = await api(sv.base, regD.cookie, 'POST', '/api/tugas', {
      pk_id: pk.id, klien_id: k.kid, kedudukan_id: k.kedId,
      litmas_id: k.litId });
    cek('tugas ' + nama + ' terbuat', r.ok, r.teks.slice(0, 200));
    tugasId[nama] = r.json.id;
  }
  const buku = await api(sv.base, pk.cookie, 'GET', '/api/surat-perintah');
  const ts = (buku.json.tugas_sprint || []);
  const tBukan = ts.find(t => Number(t.tugas_id) === Number(tugasId.bukan));
  const tLimpah = ts.find(t => Number(t.tugas_id) === Number(tugasId.limpah));
  const tAmbigu = ts.find(t => Number(t.tugas_id) === Number(tugasId.ambigu));
  cek('tugas bukan limpahan: dua keperluan',
    !!tBukan && tBukan.limpah === 0
    && (tBukan.keperluan_sprint || []).length === 2,
    JSON.stringify(tBukan));
  cek('tugas limpahan: satu keperluan penjamin',
    !!tLimpah && tLimpah.limpah === 1
    && (tLimpah.keperluan_sprint || []).length === 1
    && tLimpah.keperluan_sprint[0].kode === 'KUNJUNGAN_PENJAMIN',
    JSON.stringify(tLimpah));
  cek('tugas ambigu: ditandai ambigu, dua pilihan',
    !!tAmbigu && tAmbigu.limpah_ambigu === 1
    && (tAmbigu.keperluan_sprint || []).length === 2,
    JSON.stringify(tAmbigu));

  const terbit = (t, keperluan, tgl, tempat) => api(sv.base, pk.cookie,
    'POST', '/api/surat-perintah', {
      tugas_id: t.tugas_id, litmas_id: t.litmas_id,
      jenis_sprint: t.jenis_sprint, keperluan_sprint: keperluan,
      perihal: t.perihal + ' — ' + keperluan,
      menimbang: t.menimbang, dasar: t.dasar, untuk: t.untuk,
      tanggal_surat: '2026-12-29', tanggal_pelaksanaan: tgl, tempat });
  const sKlien = await terbit(tBukan, 'KUNJUNGAN_KLIEN',
    '2026-12-30', 'Lapas Kelas I Cipinang');
  const sPenjamin = await terbit(tBukan, 'KUNJUNGAN_PENJAMIN',
    '2026-12-31', 'Rumah penjamin');
  cek('bukan limpahan: dua nomor berbeda',
    sKlien.ok && sPenjamin.ok && sKlien.json.nomor !== sPenjamin.json.nomor,
    sKlien.teks.slice(0, 200) + ' | ' + sPenjamin.teks.slice(0, 200));
  cek('tanggal pelaksanaan sendiri-sendiri tercatat',
    sKlien.json.catatan.tanggal_pelaksanaan === '2026-12-30'
    && sPenjamin.json.catatan.tanggal_pelaksanaan === '2026-12-31'
    && sKlien.json.catatan.keperluan_label === 'Kunjungan Klien'
    && sPenjamin.json.catatan.keperluan_label === 'Kunjungan Penjamin');
  const sUlang = await terbit(tBukan, 'KUNJUNGAN_KLIEN',
    '2026-12-30', 'Lapas Kelas I Cipinang');
  cek('klik ulang keperluan sama: nomor sama, tidak terbakar',
    sUlang.ok && sUlang.json.sudah_ada === true
    && sUlang.json.nomor === sKlien.json.nomor, sUlang.teks.slice(0, 200));

  const sLimpahKlien = await terbit(tLimpah, 'KUNJUNGAN_KLIEN',
    '2026-12-30', 'Bapas asal');
  cek('limpahan kunjungan klien ditolak 400',
    sLimpahKlien.status === 400
    && /limpahan/.test(sLimpahKlien.teks), sLimpahKlien.teks.slice(0, 200));
  const sLimpah = await terbit(tLimpah, 'KUNJUNGAN_PENJAMIN',
    '2026-12-31', 'Rumah penjamin');
  const sLimpahUlang = await terbit(tLimpah, 'KUNJUNGAN_PENJAMIN',
    '2026-12-31', 'Rumah penjamin');
  cek('limpahan: satu nomor penjamin, ulang nomor sama',
    sLimpah.ok && sLimpahUlang.json.nomor === sLimpah.json.nomor
    && sLimpahUlang.json.sudah_ada === true);

  const sAmbigu = await terbit(tAmbigu, 'KUNJUNGAN_KLIEN',
    '2026-12-30', 'Rutan asal usulan');
  cek('ambigu: PK koreksi keperluan klien boleh terbit',
    sAmbigu.ok, sAmbigu.teks.slice(0, 200));

  // Bukti terpisah di Tugas Saya.
  const db2 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db2.exec('PRAGMA busy_timeout=10000');
  db2.prepare(`INSERT INTO dokumen (klien_id,litmas_id,jenis,nama_asli,
    nama_file,uploaded_by) VALUES (?,?,?,?,?,?)`).run(bukan.kid,
    bukan.litId, 'Foto Wawancara Klien', 'wawancara.jpg',
    'uji400/wawancara.jpg', pk.id);
  db2.prepare(`INSERT INTO dokumen (klien_id,litmas_id,jenis,nama_asli,
    nama_file,uploaded_by) VALUES (?,?,?,?,?,?)`).run(limpah.kid,
    limpah.litId, 'Foto Penjamin', 'penjamin.jpg',
    'uji400/penjamin.jpg', pk.id);
  db2.close();
  const daftar = await api(sv.base, pk.cookie, 'GET', '/api/tugas?limit=100');
  const rows = daftar.json.rows || [];
  const rowBukan = rows.find(x => Number(x.id) === Number(tugasId.bukan));
  const kepBukan = (rowBukan.pelaksanaan || {}).keperluan_surat_tugas || [];
  cek('bukti terpisah: klien ada, penjamin belum, dua nomor tampil',
    kepBukan.length === 2
    && kepBukan[0].bukti_ada === 1 && kepBukan[1].bukti_ada === 0
    && kepBukan[0].nomor === sKlien.json.nomor
    && kepBukan[1].nomor === sPenjamin.json.nomor,
    JSON.stringify(kepBukan));
  const rowLimpah = rows.find(x => Number(x.id) === Number(tugasId.limpah));
  const pelLimpah = rowLimpah.pelaksanaan || {};
  const cekFoto = (pelLimpah.checklist || []).find(c => c.kode === 'FOTO');
  const cekPenjamin = (pelLimpah.checklist || [])
    .find(c => c.kode === 'FOTO_PENJAMIN');
  cek('limpahan: checklist foto klien tidak wajib, penjamin wajib+ada',
    pelLimpah.limpah === 1 && cekFoto.selesai === 1
    && /tidak wajib/.test(cekFoto.label)
    && cekPenjamin.selesai === 1 && /wajib/.test(cekPenjamin.label),
    JSON.stringify(pelLimpah.checklist));
} finally { await sv.berhenti(); }

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
