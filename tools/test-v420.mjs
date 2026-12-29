// v4.20 — toast terkunci modal Perencanaan hanya keperluan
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
cek('APP_VERSION v4.50', app.includes("APP_VERSION = 'v4.60'"));
const css = readFileSync('public/style.css', 'utf8');
cek('kartu HP satu permukaan + Aksi kaki kartu menyatu',
  app.includes('card-tugas-saya-v420')
  && css.includes('.card-tugas-saya-v420')
  && css.includes('grid-template-areas')
  && css.includes('"tenggat status"')
  && css.includes('"aksi aksi"')
  && css.includes('.tugas-tabel .col-aksi{grid-area:aksi'));
cek('klaim Ambil Nomor memakai pemetaan status v4.19',
  server.includes('petakanStatusKeperluanV419(daftar, rows)')
  && server.includes('daftar_keperluan_sprint')
  && !server.includes('rows.length === 1 && !rows[0].keperluan_sprint'));

const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v420-'));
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
  const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
  const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
  cek('login register/PK', reg.ok && pk.ok);
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.exec('PRAGMA busy_timeout=10000');
  let urut = 0;
  const buatKasus = (nama, pemohon, noPelimpahan) => {
    const kid = Number(db.prepare(`INSERT INTO klien
      (nama,kategori,jenis_kelamin,tgl_lahir,alamat,no_registrasi,
       jenis_program) VALUES (?,?,?,?,?,?,?)`).run(nama, 'Dewasa', 'L',
      '1990-05-01', 'Jl Uji 420', 'UJI420-' + (++urut), 'PB')
      .lastInsertRowid);
    const kedId = Number(db.prepare(`INSERT INTO kedudukan_hukum
      (klien_id,tahap,jenis,program,tgl_mulai,status)
      VALUES (?,?,?,?,?,?)`).run(kid, 'PASCA_AJUDIKASI', 'Litmas PB',
      'LITMAS', '2026-12-29', 'Aktif').lastInsertRowid);
    const litId = Number(db.prepare(`INSERT INTO litmas
      (klien_id,jenis_litmas,deadline,status,tgl_registrasi,pemohon,
       no_surat_pelimpahan,pk_id) VALUES (?,?,?,?,?,?,?,?)`).run(kid,
      'PB', '2027-01-07', 'Diproses', '2026-12-29', pemohon,
      noPelimpahan || null, pk.id).lastInsertRowid);
    return { kid, kedId, litId };
  };
  const bukan = buatKasus('Bukan Limpahan 420',
    'Lapas Kelas II A Salemba', null);
  const limpah = buatKasus('Limpahan 420',
    'Bapas Kelas I Jakarta Selatan', 'WP.10.PAS.8/PK.07.01/778');
  db.close();
  const tugasId = {};
  for (const [nama, k] of [['bukan', bukan], ['limpah', limpah]]) {
    const r = await api(sv.base, reg.cookie, 'POST', '/api/tugas', {
      pk_id: pk.id, klien_id: k.kid, kedudukan_id: k.kedId,
      litmas_id: k.litId });
    cek('tugas ' + nama + ' terbuat', r.ok, r.teks);
    tugasId[nama] = r.json.id;
  }
  // Baris lama persis screenshot: satu nomor tertaut
  // tugas+Litmas, tanpa keperluan_sprint, isi perencanaan
  // sudah ada (tempat Lapas, tanggal pelaksanaan terisi).
  const dbL = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  dbL.exec('PRAGMA busy_timeout=10000');
  const jenis = dbL.prepare(`SELECT id,nama FROM jenis_surat
    WHERE buku='PERINTAH' AND kode='PK.07.01'`).get();
  const sisipLama = (k, tugas, nomor, urutNomor, tempat) =>
    dbL.prepare(`INSERT INTO buku_surat_perintah
      (tahun,urut,nomor,jenis_id,jenis_nama,klasifikasi,
       tanggal_surat,perihal,pic_id,pic_nama,status,litmas_id,
       tugas_id,jenis_sprint,tanggal_pelaksanaan,tempat,cara,
       keperluan_sprint)
      VALUES (2026,?,?,?,?, 'PK.07.01','2026-12-29',?,?,?,'TERCATAT',
       ?,?,'LITMAS','2026-12-29',?,'SPRINT',NULL)`)
      .run(urutNomor, nomor, jenis ? jenis.id : null,
        jenis ? jenis.nama : null,
        'Surat Perintah Pelaksanaan Penelitian Kemasyarakatan',
        pk.id, 'PK Uji', k.litId, tugas, tempat);
  sisipLama(bukan, tugasId.bukan, 'WP.10.PAS.8/PK.07.01/2', 2,
    'Lapas Kelas II A Salemba');
  sisipLama(limpah, tugasId.limpah, 'WP.10.PAS.8/PK.07.01/3', 3,
    'Rumah penjamin');
  dbL.close();

  const daftar = await api(sv.base, pk.cookie, 'GET', '/api/tugas?limit=100');
  const row = (daftar.json.rows || [])
    .find(x => Number(x.id) === Number(tugasId.bukan));
  const kep = (row.sprint_rencana || {}).keperluan_sprint || [];
  cek('modal: Klien bernomor, Penjamin belum dibuat',
    kep.length === 2
    && kep[0].terbit && kep[0].terbit.nomor === 'WP.10.PAS.8/PK.07.01/2'
    && !kep[1].terbit, JSON.stringify(kep));

  const ambil = (tugas, litmas, keperluan, tgl) => api(sv.base,
    pk.cookie, 'POST', '/api/surat-perintah', {
      tugas_id: tugas, litmas_id: litmas, keperluan_sprint: keperluan,
      tanggal_surat: '2026-12-29', tanggal_pelaksanaan: tgl });
  // Inti screenshot: Penjamin terpilih belum bernomor ->
  // Ambil Nomor jalan, nomor baru, TANPA toast 409 terkunci.
  const penjamin = await ambil(tugasId.bukan, bukan.litId,
    'KUNJUNGAN_PENJAMIN', '2026-12-29');
  cek('Penjamin belum bernomor: Ambil Nomor jalan nomor baru',
    penjamin.ok && penjamin.json.nomor
    && penjamin.json.nomor !== 'WP.10.PAS.8/PK.07.01/2'
    && !/hanya bisa dilihat/.test(penjamin.teks), penjamin.teks);
  const penjaminUlang = await ambil(tugasId.bukan, bukan.litId,
    'KUNJUNGAN_PENJAMIN', '2026-12-29');
  cek('ulang Penjamin nomor sama idempoten',
    penjaminUlang.ok
    && penjaminUlang.json.nomor === penjamin.json.nomor,
    penjaminUlang.teks);
  // Keperluan terpilih yang bernomor + isi diubah: toast
  // terkunci memang untuk keperluan ini saja.
  const klienUbah = await ambil(tugasId.bukan, bukan.litId,
    'KUNJUNGAN_KLIEN', '2026-12-30');
  cek('Klien bernomor diubah: 409 terkunci keperluan ini',
    klienUbah.status === 409
    && /WP\.10\.PAS\.8\/PK\.07\.01\/2 sudah terbit/.test(klienUbah.teks),
    klienUbah.teks);
  // Limpahan: baris lama satu-satunya keperluan Penjamin,
  // ambil ulang tidak menerbitkan nomor kedua.
  const limpahUlang = await ambil(tugasId.limpah, limpah.litId,
    'KUNJUNGAN_PENJAMIN', '2026-12-29');
  // Isi otomatis beda dari baris lama: terkunci menyebut
  // nomor yang sama (klaim Penjamin benar, bukan nomor baru).
  cek('limpahan baris lama tetap Penjamin, nomor sama',
    (limpahUlang.ok
      && limpahUlang.json.nomor === 'WP.10.PAS.8/PK.07.01/3')
    || (limpahUlang.status === 409
      && /WP\.10\.PAS\.8\/PK\.07\.01\/3 sudah terbit/
        .test(limpahUlang.teks)),
    limpahUlang.teks);
} finally {
  await sv.berhenti();
}
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
