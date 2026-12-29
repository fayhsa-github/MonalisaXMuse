// Uji v3.95 — registrasi anak data belum lengkap
// (Fayhsa 29 Des 2026 00:53 WIB): anak dari kepolisian
// bisa diregistrasi data minimal, kekurangan jadi daftar
// kelengkapan Bagian Registrasi dari pemohon, PK tetap
// bekerja, gerbang belakang anev Layak + daftar Sidang
// TPP, dewasa tidak berubah. Statis + lib murni +
// sandbox server sungguhan, tanpa Playwright.
// Jalankan: node tools/test-v395.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const lib = require('../lib/data-anak-belum-lengkap-v395.js');

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 400)}`); }
}
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const LABEL = 'Data Belum Lengkap — dilengkapi Bagian Registrasi dari pemohon (kepolisian)';

console.log('== Sintaks + versi + regresi gerbang lama ==');
for (const f of ['public/app.js', 'server.js',
  'lib/data-anak-belum-lengkap-v395.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v3.95 satu sumber',
  app.includes("const APP_VERSION = 'v3.95';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('gerbang lampiran v3.86 utuh (surat usulan tetap wajib)',
  app.includes('Assign Layanan tidak bisa disimpan sampai lampiran lengkap')
  && server.includes('lampiran pendukung saja tidak memenuhi lampiran wajib'));
cek('tanpa kolom status manual baru di schema',
  !readFileSync('db/schema.sql', 'utf8').includes('data_belum_lengkap'));

console.log('== UI penanda + wizard tidak memblokir anak ==');
cek('label persis di UI + panel Registrasi + Monitoring',
  app.includes(LABEL)
  && app.includes('Data Anak Belum Lengkap (${rows.length})')
  && app.includes('loadAnakBelumLengkapV395')
  && app.includes('penanggung_jawab_kelengkapan'));
cek('jenis kelamin belum diketahui, anak kosong jujur',
  app.includes('Belum diketahui')
  && app.includes("=== 'Anak' ? null : 'L'"));
cek('penjamin tidak memblokir anak di wizard',
  app.includes("if (REGW.klien && REGW.klien.kategori === 'Anak') return false;")
  && app.includes('Data penjamin belum lengkap dari pemohon (kepolisian)'));

console.log('== Lib definisi field wajib-lengkap ==');
cek('10 field wajib-lengkap terdokumentasi di lib',
  lib.FIELD_WAJIB_LENGKAP_ANAK_V395.length === 10
  && lib.LABEL_BELUM_LENGKAP_V395 === LABEL
  && lib.PENANGGUNG_JAWAB_V395 === 'Bagian Registrasi');
const anakMinimal = { kategori: 'Anak', nama: 'Anak Uji',
  pasal: 'Pasal 362 KUHP' };
const stMin = lib.statusDataAnakV395(anakMinimal, null);
cek('anak minimal: kurang 8 field (tgl, jk, alamat, wilayah, 4 penjamin)',
  stMin.belum_lengkap && stMin.kurang.length === 8
  && stMin.kurang_label.includes('Tanggal lahir anak')
  && stMin.kurang_label.includes('No HP penjamin'),
  JSON.stringify(stMin.kurang_label));
const anakLengkap = { ...anakMinimal, tgl_lahir: '2012-05-01',
  jenis_kelamin: 'L', alamat: 'Jl Uji', kelurahan_id: 1 };
const pjLengkap = { nama: 'Ibu Uji', hubungan: 'Ibu kandung',
  no_telp: '081234567895', alamat: 'Jl Uji' };
cek('anak lengkap: penanda hilang turunan',
  lib.statusDataAnakV395(anakLengkap, pjLengkap).lengkap
  && lib.statusDataAnakV395(anakLengkap, pjLengkap).kurang.length === 0);
cek('wilayah cukup kecamatan, pasal cukup perkara utama',
  lib.statusDataAnakV395({ kategori: 'Anak', nama: 'A',
    tgl_lahir: '2012-05-01', jenis_kelamin: 'P', alamat: 'Jl',
    kecamatan_id: 2, perkara_utama: 'Pencurian' }, pjLengkap).lengkap);
cek('tanggal lahir tidak sah + jk bukan L/P tetap kurang',
  lib.kekuranganDataAnakV395({ ...anakLengkap,
    tgl_lahir: '2012-02-30', jenis_kelamin: 'X' }, pjLengkap)
    .map(x => x.field).join() === 'tgl_lahir,jenis_kelamin');
cek('dewasa data sama: tidak berlaku, tidak kurang',
  lib.statusDataAnakV395({ ...anakMinimal, kategori: 'Dewasa' }, null)
    .belum_lengkap === false);
cek('pesan gerbang menyebut kurang + Ubah Data + PK tetap jalan',
  lib.pesanGerbangDataAnakV395('Anev Layak', stMin)
    .includes('Tanggal lahir anak')
  && lib.pesanGerbangDataAnakV395('Anev Layak', stMin)
    .includes('Ubah Data')
  && lib.pesanGerbangDataAnakV395('Anev Layak', stMin)
    .includes('PK tetap bisa melanjutkan'));

// ---------- sandbox server ----------
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v395-'));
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
  symlinkSync(path.join(akar, 'node_modules'),
    path.join(dir, 'node_modules'));
  return dir;
}
async function jalankan(dir) {
  const port = 35395 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v395-sandbox', TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_MODE_SIMULASI;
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
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}
async function unggahUsulan(base, cookie, klienId, jenis) {
  const fd = new FormData();
  fd.append('file', new Blob(['%PDF-1.4 surat usulan uji v395'],
    { type: 'application/pdf' }), 'surat-usulan-395.pdf');
  fd.append('jenis_layanan', jenis);
  fd.append('peran_lampiran', 'UTAMA');
  const r = await fetch(`${base}/api/klien/${klienId}/dokumen-usulan`,
    { method: 'POST', headers: { Cookie: cookie }, body: fd });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}
const JPG = Buffer.from([0xFF,0xD8,0xFF,0xE0,0,16,74,70,73,70,0,1,1,0,0,1,0,1,0,0,0xFF,0xDB,0,67,0,8,6,6,7,6,5,8,7,7,7,9,9,8,10,12,20,13,12,11,11,12,25,18,19,15,20,29,26,31,30,29,26,28,28,32,44,39,41,39,37,38,41,40,59,52,53,52,52,52,53,55,61,62,62,62,62,62,62,62,62,62,0xFF,0xC0,0,11,8,0,1,0,1,1,1,0x11,0,0xFF,0xC4,0,31,0,0,1,5,1,1,1,1,1,1,0,0,0,0,0,0,0,0,1,2,3,4,5,6,7,8,9,10,11,0xFF,0xDA,0,8,1,1,0,0,63,0,0xFB,0xD2,0x8A,0x28,3,0xFF,0xD9]);
async function unggahBuktiDraft(base, cookie, litmasId, pemeriksaId, tag) {
  const fd1 = new FormData();
  fd1.append('foto_bukti', new Blob([JPG], { type: 'image/jpeg' }),
    `foto-${tag}.jpg`);
  fd1.append('surat_srikandi',
    new Blob(['%PDF-1.4 surat tugas ' + tag], { type: 'application/pdf' }),
    `surat-${tag}.pdf`);
  const bk = await fetch(`${base}/api/litmas/${litmasId}/bukti-pelaksanaan`,
    { method: 'POST', headers: { Cookie: cookie }, body: fd1 });
  const fd2 = new FormData();
  fd2.append('file', new Blob(['%PDF-1.4 draft ' + tag],
    { type: 'application/pdf' }), `draft-${tag}.pdf`);
  fd2.append('pemeriksa_id', String(pemeriksaId));
  const dr = await fetch(`${base}/api/litmas/${litmasId}/laporan-draft`,
    { method: 'POST', headers: { Cookie: cookie }, body: fd2 });
  return { bukti: bk.status, draft: dr.status,
    draftTeks: await dr.text() };
}

console.log('== Sandbox: anak minimal kepolisian sampai TPP ==');
const dir = buatSandbox();
const sv = await jalankan(dir);
try {
  const regAnak = await login(sv.base, 'kasubsi_reg_anak', 'reg123');
  const regDewasa = await login(sv.base, 'kasubsi_reg', 'reg123');
  const admin = await login(sv.base, 'admin', 'admin123');
  const kepala = await login(sv.base, 'kepala', 'kepala123');
  const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
  cek('login register Anak/Dewasa + admin + kepala + PK',
    regAnak.ok && regDewasa.ok && admin.ok && kepala.ok && pk.ok);
  await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'pemeriksa395', password: 'uji12345',
      nama: 'Pemeriksa Anev 395', peran: 'PK', seksi: 'BKA',
      nip: '199001012020012395', jabatan_fungsional: 'PK_MUDA' });
  const pemeriksa = await login(sv.base, 'pemeriksa395', 'uji12345');
  cek('login pemeriksa anev', pemeriksa.ok);
  const hariIni = new Date().toLocaleDateString('en-CA',
    { timeZone: 'Asia/Jakarta' });

  // --- simpan minimal anak: nama + kategori saja ---
  const k = await api(sv.base, regAnak.cookie, 'POST', '/api/klien',
    { nama: 'Anak Uji 395', kategori: 'Anak' });
  cek('simpan minimal anak (nama + kategori) lolos', k.ok,
    k.teks.slice(0, 200));
  const anakId = k.json.id;
  cek('status turunan belum lengkap + daftar kurang',
    k.json.data_belum_lengkap.belum_lengkap
    && k.json.data_belum_lengkap.kurang_label
      .includes('Tanggal lahir anak')
    && k.json.data_belum_lengkap.kurang_label
      .includes('Pasal/dugaan perkara')
    && k.json.data_belum_lengkap.label === LABEL,
    JSON.stringify(k.json.data_belum_lengkap).slice(0, 300));
  const rg = await api(sv.base, regAnak.cookie, 'POST', '/api/registrasi',
    { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Polsek Uji 395' });
  await api(sv.base, regAnak.cookie, 'PUT',
    `/api/registrasi/${rg.json.id}`, { klien_id: anakId });
  const up = await unggahUsulan(sv.base, regAnak.cookie, anakId,
    'Litmas Diversi');
  cek('unggah surat usulan kepolisian', up.ok, up.teks.slice(0, 200));

  const assignDasar = { registrasi_id: rg.json.id,
    jenis_layanan: 'Litmas Diversi', jenis_penyerahan: 'LITMAS',
    pemohon: 'Polsek Uji 395', tgl_permintaan: hariIni,
    tgl_diterima: hariIni, tgl_mulai: hariIni,
    no_permintaan: '395/Lit.Diversi/2026' };
  let r = await api(sv.base, regAnak.cookie, 'POST',
    `/api/klien/${anakId}/layanan`,
    { ...assignDasar, pasal: 'Pasal 362 KUHP' });
  cek('assign anak tanpa surat usulan tetap ditolak (v3.86 utuh)',
    !r.ok && /lampiran/i.test(r.teks), r.teks.slice(0, 200));
  r = await api(sv.base, regAnak.cookie, 'POST',
    `/api/klien/${anakId}/layanan`,
    { ...assignDasar, dokumen_usulan_id: up.json.id });
  cek('assign anak tanpa pasal/dugaan ditolak (data minimal)',
    !r.ok && /Pasal\/dugaan/.test(r.teks), r.teks.slice(0, 200));
  const assign = await api(sv.base, regAnak.cookie, 'POST',
    `/api/klien/${anakId}/layanan`,
    { ...assignDasar, pasal: 'Pasal 362 KUHP',
      dokumen_usulan_id: up.json.id });
  cek('assign anak minimal + lampiran + pemohon + pasal lolos',
    assign.ok && !!assign.json.litmas_id, assign.teks.slice(0, 250));
  const litmasAnak = assign.json.litmas_id;
  cek('sesudah assign pasal tidak lagi kurang, sisanya tetap',
    assign.json.data_belum_lengkap.belum_lengkap
    && !assign.json.data_belum_lengkap.kurang_label
      .includes('Pasal/dugaan perkara')
    && assign.json.data_belum_lengkap.kurang.length === 8,
    JSON.stringify(assign.json.data_belum_lengkap.kurang_label));
  const tugas = await api(sv.base, regAnak.cookie, 'POST', '/api/tugas',
    { pk_id: pk.id, klien_id: anakId, registrasi_id: rg.json.id,
      litmas_id: litmasAnak, jenis_tugas: 'Litmas Diversi' });
  cek('penunjukan PK lolos walau data belum lengkap', tugas.ok,
    tugas.teks.slice(0, 200));

  // --- daftar kelengkapan + scope kategori ---
  const daftarAnak = await api(sv.base, regAnak.cookie, 'GET',
    '/api/registrasi/anak-belum-lengkap');
  const barisAnak = (daftarAnak.json.rows || [])
    .find(x => Number(x.klien_id) === Number(anakId));
  cek('daftar kelengkapan: anak tampil, pemohon + penanggung jawab register',
    daftarAnak.ok && !!barisAnak
    && barisAnak.pemohon === 'Polsek Uji 395'
    && barisAnak.penanggung_jawab === 'Bagian Registrasi'
    && barisAnak.kurang_label.includes('No HP penjamin'),
    daftarAnak.teks.slice(0, 300));
  const daftarKepala = await api(sv.base, kepala.cookie, 'GET',
    '/api/registrasi/anak-belum-lengkap');
  const daftarAdmin = await api(sv.base, admin.cookie, 'GET',
    '/api/registrasi/anak-belum-lengkap');
  cek('Kepala + Admin TU melihat daftar kelengkapan',
    daftarKepala.ok && daftarAdmin.ok
    && (daftarKepala.json.rows || [])
      .some(x => Number(x.klien_id) === Number(anakId)));
  const daftarDewasa = await api(sv.base, regDewasa.cookie, 'GET',
    '/api/registrasi/anak-belum-lengkap');
  cek('seksi Dewasa tidak melihat daftar anak (403 server)',
    daftarDewasa.status === 403, daftarDewasa.teks.slice(0, 200));
  const daftarPk = await api(sv.base, pk.cookie, 'GET',
    '/api/registrasi/anak-belum-lengkap');
  cek('PK biasa tidak memegang daftar kelengkapan register',
    daftarPk.status === 403, daftarPk.teks.slice(0, 200));

  // --- Monitoring badge + penanggung jawab register ---
  const mon = await api(sv.base, admin.cookie, 'GET',
    '/api/monitoring-litmas');
  const monRow = ((mon.json.rows || mon.json.daftar || []))
    .find(x => Number(x.klien_id) === Number(anakId));
  cek('Monitoring: badge belum lengkap + penanggung jawab Bagian Registrasi',
    !!monRow && monRow.data_belum_lengkap.belum_lengkap
    && /Bagian Registrasi/.test(
      (monRow.penanggung_jawab_kelengkapan || {}).peran || '')
    && monRow.penanggung_jawab_kelengkapan.pemohon === 'Polsek Uji 395'
    && mon.json.ringkasan.data_anak_belum_lengkap >= 1,
    JSON.stringify(monRow && {
      db: monRow.data_belum_lengkap,
      pj: monRow.penanggung_jawab_kelengkapan,
      ring: mon.json.ringkasan }).slice(0, 350));
  const monDewasa = await api(sv.base, regDewasa.cookie, 'GET',
    '/api/monitoring-litmas');
  cek('Monitoring seksi Dewasa tidak memuat anak ini',
    !((monDewasa.json.rows || monDewasa.json.daftar || []))
      .some(x => Number(x.klien_id) === Number(anakId)));

  // --- PK bekerja walau belum lengkap ---
  const besok = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  await api(sv.base, pk.cookie, 'PUT', `/api/tugas/${tugas.json.id}`,
    { status: 'DIPROSES', rencana_tanggal_pelaksanaan: besok });
  const bd = await unggahBuktiDraft(sv.base, pk.cookie, litmasAnak,
    pemeriksa.id, '395a');
  cek('PK unggah bukti + draft walau belum lengkap',
    bd.bukti < 300 && bd.draft < 300,
    JSON.stringify(bd).slice(0, 250));
  r = await api(sv.base, pemeriksa.cookie, 'POST',
    `/api/litmas/${litmasAnak}/anev/klaim`, {});
  cek('pemeriksa klaim draft', r.ok, r.teks.slice(0, 200));
  r = await api(sv.base, pemeriksa.cookie, 'POST',
    `/api/litmas/${litmasAnak}/anev`,
    { hasil: 'PERLU_PERBAIKAN', catatan: 'Perbaiki narasi uji 395.' });
  cek('anev Perlu Perbaikan tetap boleh saat belum lengkap', r.ok,
    r.teks.slice(0, 200));
  const bd2 = await unggahBuktiDraft(sv.base, pk.cookie, litmasAnak,
    pemeriksa.id, '395b');
  cek('revisi draft sesudah Perlu Perbaikan', bd2.draft < 300,
    bd2.draftTeks.slice(0, 200));
  await api(sv.base, pemeriksa.cookie, 'POST',
    `/api/litmas/${litmasAnak}/anev/klaim`, {});
  r = await api(sv.base, pemeriksa.cookie, 'POST',
    `/api/litmas/${litmasAnak}/anev`,
    { hasil: 'LAYAK_SIDANG', catatan: 'Layak uji 395.' });
  cek('anev Layak ditolak menyebut kekurangan + Ubah Data',
    r.status === 400 && /Tanggal lahir anak/.test(r.teks)
    && /No HP penjamin/.test(r.teks) && /Ubah Data/.test(r.teks)
    && r.json.data_belum_lengkap.belum_lengkap,
    r.teks.slice(0, 350));

  // --- lengkapi lewat Ubah Data v3.90 ---
  const cari = await api(sv.base, regAnak.cookie, 'GET',
    '/api/registrasi/cari-klien-ubah?q=' +
    encodeURIComponent('Anak Uji 395'));
  cek('pintu Ubah Data menampilkan penanda + kurang',
    cari.ok && (cari.json.rows || []).some(x =>
      Number(x.id) === Number(anakId)
      && x.data_belum_lengkap.belum_lengkap),
    cari.teks.slice(0, 250));
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const kel = db.prepare('SELECT id FROM kelurahan ORDER BY id LIMIT 1').get();
  db.close();
  r = await api(sv.base, regAnak.cookie, 'PUT', `/api/klien/${anakId}`,
    { tgl_lahir: '2012-05-01', jenis_kelamin: 'L',
      alamat: 'Jl Uji 395 No 1', kelurahan_id: kel.id });
  cek('Ubah Data identitas anak terisi, sisa penjamin saja',
    r.ok && r.json.data_belum_lengkap.kurang.length === 4,
    r.teks.slice(0, 250));
  r = await api(sv.base, regAnak.cookie, 'POST',
    `/api/klien/${anakId}/penjamin`,
    { nama: 'Ibu Uji 395', hubungan: 'Ibu kandung',
      no_telp: '081234567895', alamat: 'Jl Uji 395 No 1' });
  cek('penjamin baru lengkap lewat Ubah Data, status hilang otomatis',
    r.ok && r.json.data_belum_lengkap.lengkap
    && !r.json.data_belum_lengkap.belum_lengkap,
    r.teks.slice(0, 250));
  const daftarSesudah = await api(sv.base, regAnak.cookie, 'GET',
    '/api/registrasi/anak-belum-lengkap');
  cek('anak lengkap keluar dari daftar kelengkapan',
    !(daftarSesudah.json.rows || [])
      .some(x => Number(x.klien_id) === Number(anakId)));

  r = await api(sv.base, pemeriksa.cookie, 'POST',
    `/api/litmas/${litmasAnak}/anev`,
    { hasil: 'LAYAK_SIDANG', catatan: 'Layak uji 395 sesudah lengkap.' });
  cek('sesudah lengkap anev Layak lolos', r.ok, r.teks.slice(0, 200));

  // --- gerbang daftar TPP: data dikosongkan lagi ---
  const jadwal = await api(sv.base, admin.cookie, 'POST', '/api/sidang',
    { jenis_sidang: 'LITMAS', tanggal: '2027-02-01', waktu: '09:00',
      tempat: 'Ruang Sidang Uji 395' });
  cek('jadwal Sidang TPP pendaftaran terbuka',
    jadwal.ok && !!jadwal.json.pendaftaran_terbuka,
    jadwal.teks.slice(0, 200));
  await api(sv.base, regAnak.cookie, 'PUT', `/api/klien/${anakId}`,
    { alamat: '' });
  r = await api(sv.base, pk.cookie, 'POST',
    `/api/sidang/${jadwal.json.id}/klien`,
    { litmas_id: litmasAnak, deskripsi_usulan: 'Usulan diversi uji 395' });
  cek('daftar TPP ditolak saat data anak belum lengkap lagi',
    r.status === 400 && /Alamat anak/.test(r.teks)
    && /Ubah Data/.test(r.teks), r.teks.slice(0, 350));
  await api(sv.base, regAnak.cookie, 'PUT', `/api/klien/${anakId}`,
    { alamat: 'Jl Uji 395 No 1' });
  r = await api(sv.base, pk.cookie, 'POST',
    `/api/sidang/${jadwal.json.id}/klien`,
    { litmas_id: litmasAnak, deskripsi_usulan: 'Usulan diversi uji 395' });
  cek('sesudah lengkap lagi daftar TPP lolos', r.ok,
    r.teks.slice(0, 250));

  // --- penjamin parsial anak vs dewasa ---
  const k2 = await api(sv.base, regAnak.cookie, 'POST', '/api/klien',
    { nama: 'Anak Parsial 395', kategori: 'Anak' });
  r = await api(sv.base, regAnak.cookie, 'POST',
    `/api/klien/${k2.json.id}/penjamin`, { nama: 'Bapak Parsial 395' });
  cek('penjamin anak nama saja bisa disimpan (hubungan menyusul)',
    r.ok && r.json.data_belum_lengkap.kurang_label
      .includes('Hubungan penjamin dengan anak'),
    r.teks.slice(0, 250));

  // --- dewasa: mandatori v4.45 lengkap, tanpa penanda anak ---
  const dw = await api(sv.base, regDewasa.cookie, 'POST', '/api/klien',
    { nama: 'Dewasa Uji 395', kategori: 'Dewasa', jenis_program: 'PB',
      nik: '1234567890123456', tempat_lahir: 'Jakarta',
      tgl_lahir: '1990-01-01', jenis_kelamin: 'L',
      kewarganegaraan: 'Indonesia', agama: 'Islam',
      pekerjaan: 'Buruh', pendidikan_terakhir: 'SMA',
      minat_bakat: 'Otomotif', kelurahan_id: kel.id,
      alamat: 'Jl Uji 395 No 2' });
  cek('dewasa mandatori lengkap tanpa penanda belum lengkap',
    dw.ok && !dw.json.data_belum_lengkap.belum_lengkap,
    dw.teks.slice(0, 200));
  r = await api(sv.base, regDewasa.cookie, 'POST',
    `/api/klien/${dw.json.id}/penjamin`, { nama: 'Penjamin Dewasa 395' });
  cek('dewasa penjamin tanpa hubungan tetap ditolak (tidak berubah)',
    !r.ok, r.teks.slice(0, 200));
  const rgDw = await api(sv.base, regDewasa.cookie, 'POST',
    '/api/registrasi',
    { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Uji 395' });
  await api(sv.base, regDewasa.cookie, 'PUT',
    `/api/registrasi/${rgDw.json.id}`, { klien_id: dw.json.id });
  const upDw = await unggahUsulan(sv.base, regDewasa.cookie, dw.json.id,
    'Litmas PB');
  const assignDw = await api(sv.base, regDewasa.cookie, 'POST',
    `/api/klien/${dw.json.id}/layanan`,
    { registrasi_id: rgDw.json.id, jenis_layanan: 'Litmas PB',
      program: 'PB', jenis_penyerahan: 'LITMAS',
      pemohon: 'Lapas Uji 395', tgl_permintaan: hariIni,
      tgl_diterima: hariIni, tgl_mulai: hariIni,
      no_permintaan: '395/Lit.PB/2026', dokumen_usulan_id: upDw.json.id });
  cek('dewasa assign tanpa pasal tetap lolos (tidak berubah)',
    assignDw.ok, assignDw.teks.slice(0, 250));
  const tugasDw = await api(sv.base, regDewasa.cookie, 'POST', '/api/tugas',
    { pk_id: pk.id, klien_id: dw.json.id, registrasi_id: rgDw.json.id,
      litmas_id: assignDw.json.litmas_id, jenis_tugas: 'Litmas PB' });
  await api(sv.base, pk.cookie, 'PUT', `/api/tugas/${tugasDw.json.id}`,
    { status: 'DIPROSES', rencana_tanggal_pelaksanaan: besok });
  const bdDw = await unggahBuktiDraft(sv.base, pk.cookie,
    assignDw.json.litmas_id, pemeriksa.id, '395dw');
  await api(sv.base, pemeriksa.cookie, 'POST',
    `/api/litmas/${assignDw.json.litmas_id}/anev/klaim`, {});
  r = await api(sv.base, pemeriksa.cookie, 'POST',
    `/api/litmas/${assignDw.json.litmas_id}/anev`,
    { hasil: 'LAYAK_SIDANG', catatan: 'Layak dewasa uji 395.' });
  cek('dewasa data tidak lengkap anev Layak tetap lolos',
    bdDw.draft < 300 && r.ok, r.teks.slice(0, 250));
  r = await api(sv.base, pk.cookie, 'POST',
    `/api/sidang/${jadwal.json.id}/klien`,
    { litmas_id: assignDw.json.litmas_id,
      deskripsi_usulan: 'Usulan PB uji 395' });
  cek('dewasa daftar TPP tetap lolos', r.ok, r.teks.slice(0, 250));
  const daftarAkhir = await api(sv.base, admin.cookie, 'GET',
    '/api/registrasi/anak-belum-lengkap');
  cek('dewasa tidak masuk daftar anak belum lengkap',
    !(daftarAkhir.json.rows || [])
      .some(x => Number(x.klien_id) === Number(dw.json.id)));
} finally {
  await sv.berhenti();
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
