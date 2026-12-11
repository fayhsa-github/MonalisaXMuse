// Uji v1.26 — logo Kemenimipas asli di halaman login + Data Perlu
// Perbaikan mengikuti akun login (rancangan-v126.md).
// Jalankan: PORT=3126 node server.js  (di salinan uji, DB terintegrasi)
//   lalu:  BASE=http://localhost:3126 DB_PATH=data/monalisa.db node tools/test-v126.mjs
// Env: BASE (default http://localhost:3126), UJI_PASS (password akun PK
//   uji di DB salinan; default 'uji12345'), ADMIN_PASS (password admin
//   seed; default 'admin123'), FAYHSA_PASS (password fayhsa ADMIN_TU di
//   salinan; default 'fayhsa123'), DB_PATH (path DB salinan uji — dipakai
//   cek SQL langsung; bila kosong, cek SQL dilewati).
// Keluar 0 bila semua cek lulus, 1 bila ada yang gagal.
// CATATAN: akun PK uji (ahmad/tiurma/dwi ria/amalia/arif/pk_anak) hanya
//   di SALINAN uji — password-nya di-set 'uji12345' di salinan itu saja.
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const BASE = process.env.BASE || 'http://localhost:3126';
const UJI_PASS = process.env.UJI_PASS || 'uji12345';
const ADMIN_PASS = process.env.ADMIN_PASS || 'admin123';
const FAYHSA_PASS = process.env.FAYHSA_PASS || 'fayhsa123';
const DB_PATH = process.env.DB_PATH || '';
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${info}`); }
}
function md5(str) { return createHash('md5').update(str).digest('hex'); }

class Klien {
  constructor() { this.cookie = ''; }
  async login(username, password) {
    const r = await fetch(BASE + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Connection': 'close' }, body: JSON.stringify({ username, password }) });
    const t = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error('login gagal ' + username + ': ' + (t.error || r.status));
    this.cookie = (r.headers.get('set-cookie') || '').split(';')[0];
    this.user = t.user;
    return t.user;
  }
  async req(method, path, body) {
    const h = { Cookie: this.cookie, 'Connection': 'close' };
    let b;
    if (body !== undefined) { h['Content-Type'] = 'application/json'; b = JSON.stringify(body); }
    const r = await fetch(BASE + path, { method, headers: h, body: b });
    const t = await r.json().catch(() => ({}));
    return { status: r.status, ok: r.ok, body: t };
  }
  get(p) { return this.req('GET', p); }
  put(p, b) { return this.req('PUT', p, b); }
}

// ---------- 0. SQL langsung (bila DB_PATH diisi) ----------
let db = null;
let md5KlienAwal = '', md5PerbAwal = '';
if (DB_PATH) {
  db = new DatabaseSync(DB_PATH, { readOnly: true });
  md5KlienAwal = md5(db.prepare('SELECT id FROM klien ORDER BY id').all().map(r => r.id).join(','));
  md5PerbAwal = md5(db.prepare('SELECT id FROM perbaikan_data ORDER BY id').all().map(r => r.id).join(','));
  console.log('== SQL awal: klien', db.prepare('SELECT COUNT(*) c FROM klien').get().c,
    '| perbaikan', db.prepare('SELECT COUNT(*) c FROM perbaikan_data').get().c);
}

// ---------- A. Logo di halaman login (GET / tanpa login) ----------
console.log('== A. Logo Kemenimipas');
{
  const r = await fetch(BASE + '/', { headers: { 'Connection': 'close' } });
  const t = await r.text();
  cek('GET / status 200', r.status === 200, 'ukur=' + r.status);
  const authBlocks = [...t.matchAll(/<div class="auth-ministry">[\s\S]*?<\/div>/g)].map(m => m[0]);
  cek('blok auth-ministry ada 2', authBlocks.length === 2, 'ukur=' + authBlocks.length);
  cek('auth-ministry tanpa logo-mark-light.svg', authBlocks.every(b => !b.includes('logo-mark-light.svg')));
  cek('auth-ministry memakai alt logo kementerian (2)', (t.match(/alt="Logo Kementerian Imigrasi dan Pemasyarakatan"/g) || []).length === 2);
  cek('logo-mark-light.svg tersisa 1 (brand-logo sidebar)', (t.match(/logo-mark-light\.svg/g) || []).length === 1);
  const uris = [...t.matchAll(/data:image\/png;base64,([A-Za-z0-9+/=]+)/g)].map(m => m[1]);
  cek('data URI PNG di index.html = 3 (1 loading + 2 baru)', uris.length === 3, 'ukur=' + uris.length);
  const bufs = uris.map(u => Buffer.from(u, 'base64'));
  cek('semua data URI = PNG valid', bufs.every(b => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]))));
  const baru = bufs.slice(1);
  cek('2 URI baru identik byte-nya', baru[0].equals(baru[1]));
  const w = baru[0].readUInt32BE(16), h = baru[0].readUInt32BE(20);
  cek('logo baru 256x256', w === 256 && h === 256, `ukur=${w}x${h}`);
  cek('logo baru punya tRNS (transparan)', baru[0].includes(Buffer.from('tRNS')));
  const teksPolos = t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  cek('footer tetap pendek', teksPolos.includes('MONALISA • Bapas Kelas I Jakarta Barat'));
  const internal = ['SQLite', 'node:sqlite', 'server.js', 'Express', '/home/', 'node_modules', 'ReferenceError', 'TypeError'];
  cek('tidak ada kata internal di halaman login', !internal.some(x => t.includes(x)), internal.filter(x => t.includes(x)).join(','));
}

// ---------- Login semua peran ----------
console.log('== Login');
const admin = new Klien(); await admin.login('admin', ADMIN_PASS);
const fayhsa = new Klien(); await fayhsa.login('fayhsa', FAYHSA_PASS);
const ahmad = new Klien(); await ahmad.login('ahmad.saipulloh', UJI_PASS);
const tiurma = new Klien(); await tiurma.login('tiurma.herliwaty', UJI_PASS);
const dwi = new Klien(); await dwi.login('dwi.ria.ciptasari', UJI_PASS);
const amalia = new Klien(); await amalia.login('amalia.lathifah', UJI_PASS);
const arif = new Klien(); await arif.login('arif.wicaksono.nugroho', UJI_PASS);
console.log('  login ok: admin/fayhsa/ahmad/tiurma/dwi/amalia/arif');

// ---------- B1. Daftar perbaikan per peran ----------
console.log('== B1. GET /api/perbaikan (daftar + total)');
async function totalPerb(k, q = '') {
  const r = await k.get('/api/perbaikan?limit=1' + q);
  return { status: r.status, total: r.body.total };
}
cek('Ahmad total 16', (await totalPerb(ahmad)).total === 16, JSON.stringify(await totalPerb(ahmad)));
cek('Tiurma total 61', (await totalPerb(tiurma)).total === 61);
cek('Dwi Ria total 25', (await totalPerb(dwi)).total === 25);
cek('Arif (0 baris) total 0', (await totalPerb(arif)).total === 0);
cek('admin total 519', (await totalPerb(admin)).total === 519);
cek('fayhsa ADMIN_TU total 519', (await totalPerb(fayhsa)).total === 519);
{
  // filter jenis di dalam scope Ahmad
  const r = await ahmad.get('/api/perbaikan?limit=100&jenis=KLIEN');
  cek('Ahmad ?jenis=KLIEN total<=16 & semua MENUNGGU', r.body.total <= 16 && r.body.rows.every(x => x.status === 'MENUNGGU'), 'total=' + r.body.total);
  const rq = await ahmad.get('/api/perbaikan?limit=5&q=Saepul');
  cek('Ahmad ?q=Saepul jalan (status 200)', rq.status === 200, 'status=' + rq.status);
  // semua baris Ahmad benar miliknya (cek via SQL bila ada DB)
  if (db) {
    const rows = (await ahmad.get('/api/perbaikan?limit=100')).body.rows;
    const ids = rows.map(x => x.id);
    const diLuar = db.prepare(`SELECT COUNT(*) c FROM perbaikan_data p WHERE p.id IN (${ids.map(() => '?').join(',')}) AND NOT (
      LOWER(TRIM(json_extract(p.data_json,'$.pk'))) = LOWER(TRIM('Ahmad Saipulloh'))
      OR EXISTS (SELECT 1 FROM klien k WHERE k.pk_id = '25' AND TRIM(p.nama)<>'' AND LOWER(TRIM(k.nama)) = LOWER(TRIM(p.nama)))
      OR (TRIM(COALESCE(p.no_register,''))<>'' AND EXISTS (SELECT 1 FROM klien k WHERE k.pk_id = '25' AND (LOWER(TRIM(k.no_register_lama)) = LOWER(TRIM(p.no_register)) OR LOWER(TRIM(k.no_registrasi)) = LOWER(TRIM(p.no_register)))))
    )`).get(...ids).c;
    cek('0 baris Ahmad di luar scope-nya (cek SQL)', diLuar === 0, 'diLuar=' + diLuar);
  }
}

// ---------- B2. Ringkasan ----------
console.log('== B2. GET /api/perbaikan/ringkasan');
{
  const ra = (await ahmad.get('/api/perbaikan/ringkasan')).body;
  cek('ringkasan Ahmad total 16', ra.total === 16, 'ukur=' + ra.total);
  cek('ringkasan Ahmad menunggu 16', ra.menunggu === 16, 'ukur=' + ra.menunggu);
  cek('ringkasan Ahmad diperbaiki 0', ra.diperbaiki === 0, 'ukur=' + ra.diperbaiki);
  cek('ringkasan Ahmad ditolak 0', ra.ditolak === 0, 'ukur=' + ra.ditolak);
  const rm = (await admin.get('/api/perbaikan/ringkasan')).body;
  cek('ringkasan admin total 519', rm.total === 519, 'ukur=' + rm.total);
  cek('ringkasan admin menunggu 519', rm.menunggu === 519, 'ukur=' + rm.menunggu);
  cek('ringkasan admin per_jenis KLIEN 39', rm.per_jenis?.KLIEN?.menunggu === 39, JSON.stringify(rm.per_jenis?.KLIEN));
  cek('ringkasan admin per_jenis LITMAS 443', rm.per_jenis?.LITMAS?.menunggu === 443);
  cek('ringkasan admin per_jenis SIDANG_TPP 37', rm.per_jenis?.SIDANG_TPP?.menunggu === 37);
  if (db) {
    const pkK = db.prepare('SELECT COUNT(*) c FROM klien WHERE pk_id IS NULL').get().c;
    const pkL = db.prepare('SELECT COUNT(*) c FROM litmas WHERE pk_id IS NULL').get().c;
    cek('pk_kosong ringkasan tetap global (klien)', rm.pk_kosong?.klien === pkK, `ukur=${rm.pk_kosong?.klien} harap=${pkK}`);
    cek('pk_kosong ringkasan tetap global (litmas)', rm.pk_kosong?.litmas === pkL, `ukur=${rm.pk_kosong?.litmas} harap=${pkL}`);
    cek('pk_kosong Ahmad = global juga', ra.pk_kosong?.klien === pkK && ra.pk_kosong?.litmas === pkL);
  }
}

// ---------- B3. Detail 403 / 200 / 404 ----------
console.log('== B3. GET /api/perbaikan/:id');
if (db) {
  const dalamAhmad = db.prepare(`SELECT p.id FROM perbaikan_data p WHERE
    LOWER(TRIM(json_extract(p.data_json,'$.pk'))) = LOWER(TRIM('Ahmad Saipulloh')) LIMIT 1`).get().id;
  const luarAhmad = db.prepare(`SELECT p.id FROM perbaikan_data p WHERE
    LOWER(TRIM(json_extract(p.data_json,'$.pk'))) = LOWER(TRIM('Hotmaria Silalahi')) LIMIT 1`).get().id;
  const r1 = await ahmad.get('/api/perbaikan/' + dalamAhmad);
  cek('Ahmad detail baris miliknya 200', r1.status === 200, 'status=' + r1.status + ' id=' + dalamAhmad);
  const r2 = await ahmad.get('/api/perbaikan/' + luarAhmad);
  cek('Ahmad detail baris Hotmaria 403', r2.status === 403, 'status=' + r2.status + ' id=' + luarAhmad);
  const r3 = await tiurma.get('/api/perbaikan/' + luarAhmad);
  cek('Tiurma detail baris Hotmaria 403', r3.status === 403, 'status=' + r3.status);
  const r4 = await admin.get('/api/perbaikan/' + luarAhmad);
  cek('admin detail baris Hotmaria 200', r4.status === 200, 'status=' + r4.status);
  const r5 = await ahmad.get('/api/perbaikan/999999');
  cek('Ahmad detail id tidak ada 404', r5.status === 404, 'status=' + r5.status);
  const r6 = await ahmad.get('/api/perbaikan/' + dalamAhmad);
  cek('pesan 403 umum (tanpa kata internal)', (r2.body.error || '').length > 0 && !/server\.js|SQLite|node|stack/i.test(r2.body.error || ''));
} else {
  console.log('  (DB_PATH kosong — cek detail 403 dilewati)');
}

// ---------- B4. Dashboard ----------
console.log('== B4. GET /api/dashboard');
{
  const da = (await ahmad.get('/api/dashboard')).body;
  cek('dashboard Ahmad perbaikanMenunggu 16', da.perbaikanMenunggu === 16, 'ukur=' + da.perbaikanMenunggu);
  cek('dashboard Ahmad perbaikanTotal 16', da.perbaikanTotal === 16, 'ukur=' + da.perbaikanTotal);
  cek('dashboard Ahmad litmasJalan 2', da.litmasJalan === 2, 'ukur=' + da.litmasJalan);
  const dm = (await admin.get('/api/dashboard')).body;
  cek('dashboard admin perbaikanMenunggu 519', dm.perbaikanMenunggu === 519, 'ukur=' + dm.perbaikanMenunggu);
  cek('dashboard admin perbaikanTotal 519', dm.perbaikanTotal === 519, 'ukur=' + dm.perbaikanTotal);
  cek('dashboard admin litmasJalan 9', dm.litmasJalan === 9, 'ukur=' + dm.litmasJalan);
  cek('dashboard admin Aktif 2121', dm.klienAktif === 2121, 'ukur=' + dm.klienAktif);
  cek('dashboard admin Berakhir 4617', dm.klienBerakhir === 4617, 'ukur=' + dm.klienBerakhir);
  cek('dashboard admin Belum Aktif 2953', dm.klienBelumAktif === 2953, 'ukur=' + dm.klienBelumAktif);
  cek('dashboard admin total 9691', dm.totalKlien === 9691, 'ukur=' + dm.totalKlien);
}

// ---------- B6. Union semua PK = 459 (SQL) ----------
if (db) {
  console.log('== B6. Union PK (SQL)');
  const union = db.prepare(`SELECT COUNT(*) c FROM perbaikan_data p WHERE EXISTS
    (SELECT 1 FROM users u WHERE u.peran='PK' AND u.aktif=1 AND (
      LOWER(TRIM(json_extract(p.data_json,'$.pk'))) = LOWER(TRIM(u.nama))
      OR EXISTS (SELECT 1 FROM klien k WHERE k.pk_id = CAST(u.id AS TEXT) AND TRIM(p.nama)<>'' AND LOWER(TRIM(k.nama)) = LOWER(TRIM(p.nama)))
      OR (TRIM(COALESCE(p.no_register,''))<>'' AND EXISTS (SELECT 1 FROM klien k WHERE k.pk_id = CAST(u.id AS TEXT) AND (LOWER(TRIM(k.no_register_lama)) = LOWER(TRIM(p.no_register)) OR LOWER(TRIM(k.no_registrasi)) = LOWER(TRIM(p.no_register)))))
    ))`).get().c;
  cek('union semua PK aktif = 459', union === 459, 'ukur=' + union);
  const nol = db.prepare(`SELECT COUNT(*) c FROM users u WHERE u.peran='PK' AND u.aktif=1 AND NOT EXISTS
    (SELECT 1 FROM perbaikan_data p WHERE
      LOWER(TRIM(json_extract(p.data_json,'$.pk'))) = LOWER(TRIM(u.nama))
      OR EXISTS (SELECT 1 FROM klien k WHERE k.pk_id = CAST(u.id AS TEXT) AND TRIM(p.nama)<>'' AND LOWER(TRIM(k.nama)) = LOWER(TRIM(p.nama)))
      OR (TRIM(COALESCE(p.no_register,''))<>'' AND EXISTS (SELECT 1 FROM klien k WHERE k.pk_id = CAST(u.id AS TEXT) AND (LOWER(TRIM(k.no_register_lama)) = LOWER(TRIM(p.no_register)) OR LOWER(TRIM(k.no_registrasi)) = LOWER(TRIM(p.no_register)))))
    )`).get().c;
  cek('PK aktif 0 baris = 3', nol === 3, 'ukur=' + nol);
}

// ---------- Regresi ----------
console.log('== Regresi');
{
  const t1 = await tiurma.get('/api/klien/105577');
  cek('R1 F4 Tiurma->Hendra 200', t1.status === 200, 'status=' + t1.status);
  const t2 = await amalia.get('/api/klien/105577');
  cek('R1 F4 Amalia->Hendra 403', t2.status === 403, 'status=' + t2.status);
  const t3 = await admin.put('/api/klien/105577/status', { status: 'Pembimbingan' });
  cek('R2 PUT status 410 (admin)', t3.status === 410, 'status=' + t3.status);
  const t4 = await ahmad.put('/api/klien/105577/status', { status: 'Pembimbingan' });
  cek('R2 PUT status 410 (PK)', t4.status === 410, 'status=' + t4.status);
  // matriks perbaikan PK tetap hanya-lihat: PUT/tolak/selesaikan -> 403
  if (db) {
    const idMilik = db.prepare(`SELECT p.id FROM perbaikan_data p WHERE LOWER(TRIM(json_extract(p.data_json,'$.pk'))) = LOWER(TRIM('Ahmad Saipulloh')) LIMIT 1`).get().id;
    const t5 = await ahmad.put('/api/perbaikan/' + idMilik, { data: {} });
    cek('R6 PUT perbaikan oleh PK 403 (matriks)', t5.status === 403, 'status=' + t5.status);
    const t6 = await ahmad.req('POST', '/api/perbaikan/' + idMilik + '/tolak', { alasan: 'uji' });
    cek('R6 tolak perbaikan oleh PK 403 (matriks)', t6.status === 403, 'status=' + t6.status);
  }
  // node --check
  try {
    execFileSync('node', ['--check', 'server.js'], { cwd: new URL('..', import.meta.url).pathname });
    execFileSync('node', ['--check', 'public/app.js'], { cwd: new URL('..', import.meta.url).pathname });
    cek('R7 node --check lulus', true);
  } catch (e) { cek('R7 node --check lulus', false, e.message); }
}

// ---------- 0 baris hilang ----------
if (db) {
  console.log('== 0 baris hilang');
  const md5KlienAkhir = md5(db.prepare('SELECT id FROM klien ORDER BY id').all().map(r => r.id).join(','));
  const md5PerbAkhir = md5(db.prepare('SELECT id FROM perbaikan_data ORDER BY id').all().map(r => r.id).join(','));
  cek('R5 md5 id klien tidak berubah', md5KlienAkhir === md5KlienAwal);
  cek('R5 md5 id perbaikan tidak berubah', md5PerbAkhir === md5PerbAwal);
  cek('R5 perbaikan tetap 519', db.prepare('SELECT COUNT(*) c FROM perbaikan_data').get().c === 519);
  db.close();
}

console.log(`\nHASIL: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
