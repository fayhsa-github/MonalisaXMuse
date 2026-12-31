// v5.29 — Nomor sprint per keperluan (Fayhsa 31 Des 2026
// 17:15-17:19 WIB): nomor diambil otomatis saat Generate
// PDF dari Tugas Saya, tetap berurut, satu nomor tersimpan
// per keperluan (Dewasa Penjamin + Klien Lapas/Rutan; Anak
// Kepolisian + Orang Tua + Korban), PDF yang sama tidak
// mengambil nomor urut lagi, PK tidak manual di menu.
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n
    + (ok ? '' : ' ' + String(i).slice(0, 300))); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const mobile = readFileSync('../monalisa-mobile/App.js', 'utf8');
for (const f of ['public/app.js', 'server.js',
  'lib/surat-tugas-litmas-v400.js',
  'lib/status-keperluan-sprint-v419.js',
  'lib/pdf-surat-perintah-v378.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v5.29', app.includes("APP_VERSION = 'v5.31'"));

const lib = require('../lib/surat-tugas-litmas-v400.js');
const kodeAnak = lib.keperluanSuratTugasLitmasV400(
  { deteksi: {}, kategori: 'Anak', pemohon: 'Polres Uji' })
  .map(k => k.kode).join();
cek('Anak tiga keperluan Kepolisian/Orang Tua/Korban',
  kodeAnak === 'KUNJUNGAN_KEPOLISIAN,KUNJUNGAN_ORANG_TUA,KUNJUNGAN_KORBAN',
  kodeAnak);
cek('Dewasa dua keperluan Klien/Penjamin',
  lib.keperluanSuratTugasLitmasV400(
    { deteksi: {}, kategori: 'Dewasa' }).map(k => k.kode).join()
    === 'KUNJUNGAN_KLIEN,KUNJUNGAN_PENJAMIN');
cek('limpahan Anak satu Orang Tua',
  lib.keperluanSuratTugasLitmasV400(
    { deteksi: { limpah: true }, kategori: 'Anak' })
    .map(k => k.kode).join() === 'KUNJUNGAN_ORANG_TUA');
cek('validasi silang kategori ditolak',
  !!lib.validasiKeperluanV400({}, 'KUNJUNGAN_KORBAN',
    { kategori: 'Dewasa' }).error
  && !!lib.validasiKeperluanV400({}, 'KUNJUNGAN_PENJAMIN',
    { kategori: 'Anak' }).error);
const statusLib = require('../lib/status-keperluan-sprint-v419.js');
const petaAlias = statusLib.petakanStatusKeperluanV419(
  lib.DAFTAR_KEPERLUAN_ANAK.map(kode => ({ kode })),
  [{ id: 1, nomor: '5', keperluan_sprint: 'KUNJUNGAN_KLIEN' },
   { id: 2, nomor: '6', keperluan_sprint: 'KUNJUNGAN_PENJAMIN' }]);
cek('nomor lama Anak alias Kepolisian/Orang Tua',
  petaAlias.perKode.KUNJUNGAN_KEPOLISIAN.nomor === '5'
  && petaAlias.perKode.KUNJUNGAN_ORANG_TUA.nomor === '6');
const pdfLib = require('../lib/pdf-surat-perintah-v378.js');
cek('isi PDF tiga keperluan Anak',
  /Kepolisian|Polres/.test(pdfLib.untukKeperluanLitmasV421(
    { keperluan: 'KUNJUNGAN_KEPOLISIAN', tempat: 'Polres Uji' }))
  && /Orang Tua/.test(pdfLib.untukKeperluanLitmasV421(
    { keperluan: 'KUNJUNGAN_ORANG_TUA' }))
  && /Korban/.test(pdfLib.untukKeperluanLitmasV421(
    { keperluan: 'KUNJUNGAN_KORBAN' })));

cek('web menu tanpa pilih tugas manual, hanya Nomor Saja',
  !app.includes('id="spTugas"')
  && app.includes('tidak diambil manual di menu ini')
  && app.includes('>Ambil Nomor Saja</button>'));
cek('web Generate PDF langsung membuka PDF bernomor',
  app.includes('>Generate PDF</button>')
  && app.includes('cetakSuratPerintah(r.catatan.id, r.nomor)'));
cek('mobile Generate PDF langsung preview, tanpa Ambil Nomor Sprint',
  mobile.includes("'Generate PDF'")
  && !mobile.includes("'Ambil Nomor Sprint'")
  && mobile.includes('Nomor sprint per keperluan'));
cek('server menu manual tugas ditolak satu sumber',
  server.includes('dibuat otomatis dari Tugas')
  && server.includes('MENU_SURAT_PERINTAH'));

// ---------- sandbox ----------
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v529-'));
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
const port = 35529 + Math.floor(Math.random() * 200);
const env = { ...process.env, PORT: String(port),
  SESSION_SECRET: 'uji-v529-rahasia-sandbox' };
delete env.FONNTE_TOKEN; delete env.MONALISA_CONFIG_INSTANSI;
delete env.MONALISA_MODE_SIMULASI;
const anakProc = spawn('node', ['server.js'],
  { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
let keluar = '';
anakProc.stdout.on('data', x => { keluar += x; });
anakProc.stderr.on('data', x => { keluar += x; });
const base = `http://localhost:${port}`;
async function login(username, password) {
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
async function api(cookie, method, url, body) {
  const r = await fetch(base + url, { method,
    headers: { Cookie: cookie,
      ...(body === undefined ? {}
        : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) {}
  return { ok: r.ok, status: r.status, json, teks };
}
try {
  const batas = Date.now() + 240000;
  for (;;) {
    if (anakProc.exitCode !== null)
      throw new Error('server uji mati:\n' + keluar.slice(-2000));
    try { const r = await fetch(base + '/'); if (r.ok) break; }
    catch (e) { /* belum siap */ }
    if (Date.now() > batas) throw new Error('server uji timeout');
    await tidur(500);
  }
  await tidur(300);
  const reg = await login('kasubsi_reg', 'reg123');
  const pk = await login('fayhsa', 'fayhsa123');
  cek('login register/PK', reg.ok && pk.ok);
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.exec('PRAGMA busy_timeout=10000');
  let urut = 0;
  const buatKasus = (nama, kategori, pemohon) => {
    const kid = Number(db.prepare(`INSERT INTO klien
      (nama,kategori,jenis_kelamin,tgl_lahir,alamat,no_registrasi,
       jenis_program) VALUES (?,?,?,?,?,?,?)`).run(nama, kategori, 'L',
      kategori === 'Anak' ? '2012-05-01' : '1990-05-01',
      'Jl Uji 529', 'UJI529-' + (++urut), 'PB').lastInsertRowid);
    const kedId = Number(db.prepare(`INSERT INTO kedudukan_hukum
      (klien_id,tahap,jenis,program,tgl_mulai,status)
      VALUES (?,?,?,?,?,?)`).run(kid, 'PASCA_AJUDIKASI', 'Litmas PB',
      'LITMAS', '2026-12-29', 'Aktif').lastInsertRowid);
    const litId = Number(db.prepare(`INSERT INTO litmas
      (klien_id,jenis_litmas,deadline,status,tgl_registrasi,pemohon,pk_id)
      VALUES (?,?,?,?,?,?,?)`).run(kid, 'PB', '2027-01-07', 'Diproses',
      '2026-12-29', pemohon, pk.id).lastInsertRowid);
    return { kid, kedId, litId };
  };
  const kasusAnak = buatKasus('Anak Uji 529', 'Anak', 'Polres Uji');
  const kasusDewasa = buatKasus('Dewasa Uji 529', 'Dewasa',
    'Lapas Kelas I Cipinang');
  db.close();
  const buatTugas = async (k) => {
    const r = await api(reg.cookie, 'POST', '/api/tugas', {
      pk_id: pk.id, klien_id: k.kid, kedudukan_id: k.kedId,
      litmas_id: k.litId });
    return r.json && r.json.id;
  };
  const tugasAnak = await buatTugas(kasusAnak);
  const tugasDewasa = await buatTugas(kasusDewasa);
  cek('tugas Anak/Dewasa terbuat', !!tugasAnak && !!tugasDewasa);
  const buku = await api(pk.cookie, 'GET', '/api/surat-perintah');
  const tAnak = (buku.json.tugas_sprint || [])
    .find(t => Number(t.tugas_id) === Number(tugasAnak));
  cek('tugas Anak tiga keperluan dari server',
    !!tAnak && (tAnak.keperluan_sprint || [])
      .map(k => k.kode).join()
      === 'KUNJUNGAN_KEPOLISIAN,KUNJUNGAN_ORANG_TUA,KUNJUNGAN_KORBAN',
    JSON.stringify(tAnak && tAnak.keperluan_sprint));
  const generate = (tugasId, litmasId, keperluan) =>
    api(pk.cookie, 'POST', '/api/surat-perintah', {
      tugas_id: tugasId, litmas_id: litmasId,
      keperluan_sprint: keperluan,
      tanggal_surat: '2026-12-31',
      tanggal_pelaksanaan: '2026-12-31' });
  const urutNomor = (nomor) =>
    Number(String(nomor || '').split('/').slice(-1)[0]);
  const gPol = await generate(tugasAnak, kasusAnak.litId,
    'KUNJUNGAN_KEPOLISIAN');
  const gOrtu = await generate(tugasAnak, kasusAnak.litId,
    'KUNJUNGAN_ORANG_TUA');
  const gKorban = await generate(tugasAnak, kasusAnak.litId,
    'KUNJUNGAN_KORBAN');
  cek('Anak tiga nomor tersimpan berurutan',
    gPol.ok && gOrtu.ok && gKorban.ok
    && urutNomor(gOrtu.json.nomor) === urutNomor(gPol.json.nomor) + 1
    && urutNomor(gKorban.json.nomor) === urutNomor(gOrtu.json.nomor) + 1,
    [gPol, gOrtu, gKorban].map(x => x.teks.slice(0, 160)).join(' | '));
  const gUlang = await generate(tugasAnak, kasusAnak.litId,
    'KUNJUNGAN_KEPOLISIAN');
  cek('Generate PDF sama: nomor sama, tidak ambil urut lagi',
    gUlang.ok && gUlang.json.sudah_ada === true
    && gUlang.json.nomor === gPol.json.nomor, gUlang.teks.slice(0, 200));
  const gPenjamin = await generate(tugasDewasa, kasusDewasa.litId,
    'KUNJUNGAN_PENJAMIN');
  const gLapas = await generate(tugasDewasa, kasusDewasa.litId,
    'KUNJUNGAN_KLIEN');
  cek('Dewasa Penjamin + Lapas nomor sendiri berurutan sesudah Anak',
    gPenjamin.ok && gLapas.ok
    && urutNomor(gPenjamin.json.nomor)
      === urutNomor(gKorban.json.nomor) + 1
    && urutNomor(gLapas.json.nomor)
      === urutNomor(gPenjamin.json.nomor) + 1,
    gPenjamin.teks.slice(0, 160) + ' | ' + gLapas.teks.slice(0, 160));
  const menuManual = await api(pk.cookie, 'POST',
    '/api/surat-perintah', { sumber: 'MENU_SURAT_PERINTAH',
      tugas_id: tugasAnak, litmas_id: kasusAnak.litId,
      keperluan_sprint: 'KUNJUNGAN_KORBAN',
      tanggal_surat: '2026-12-31',
      tanggal_pelaksanaan: '2026-12-31' });
  cek('menu manual tugas ditolak 409 Generate PDF Tugas Saya',
    menuManual.status === 409
    && /Generate PDF/.test(menuManual.teks),
    menuManual.teks.slice(0, 200));
  const silang = await generate(tugasDewasa, kasusDewasa.litId,
    'KUNJUNGAN_KORBAN');
  cek('keperluan Korban untuk Dewasa ditolak',
    silang.status === 400, silang.teks.slice(0, 200));
} finally {
  anakProc.kill('SIGTERM');
  await tidur(500);
  if (anakProc.exitCode === null) anakProc.kill('SIGKILL');
}
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
