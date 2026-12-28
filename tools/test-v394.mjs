// Uji v3.94 — satu Assign Layanan bisa lebih dari satu
// pasal (Fayhsa 28 Des 2026 23:05 WIB), termasuk contoh
// wajib narkotika + pencucian uang (TPPU) beda UU dalam
// satu usulan Litmas. Statis + lib murni + sandbox server,
// tanpa Playwright. Jalankan: node tools/test-v394.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const pasal = require('../lib/pasal-majemuk-v394.js');
const { parseTeksSuratUsulanV303 } =
  require('../lib/baca-surat-usulan-v303.js');

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 400)}`); }
}
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const schema = readFileSync('db/schema.sql', 'utf8');

console.log('== Sintaks + versi + regresi v3.93 (versi saja) ==');
for (const f of ['public/app.js', 'server.js',
  'lib/pasal-majemuk-v394.js', 'lib/baca-surat-usulan-v303.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v3.94 satu sumber (regresi v393 versi saja)',
  app.includes("const APP_VERSION = 'v3.94';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('anti-dobel v3.93 dipertahankan',
  !/id="wLayananNoSuratPermintaan"|id="wDhNomor"|id="wJenisPenyerahan"/.test(app)
  && app.includes('v.lama_pidana = v.vonis'));
cek('gerbang lampiran v3.86/v3.93 utuh',
  app.includes('Assign Layanan tidak bisa disimpan sampai lampiran lengkap')
  && server.includes('lampiran pendukung saja tidak memenuhi lampiran wajib'));

console.log('== UI daftar pasal Assign + Ubah Assign ==');
cek('tambah + hapus pasal, label utama/jo.',
  app.includes('tambahPasalAssignUI') && app.includes('hapusPasalAssignUI')
  && app.includes('+ Tambah pasal') && app.includes('Pasal utama')
  && app.includes('Pasal jo. ke-'));
cek('hint aturan pasal utama dinyatakan',
  app.includes('Pasal pertama adalah pasal utama')
  && app.includes('Narkotika jo. Pencucian Uang (TPPU)'));
cek('tiap pasal autocomplete referensi sendiri',
  app.includes('data-daftar-pasal="${prefix}"')
  && app.includes("pasangAutocompletePasal('${idPasal}','${idInfo}',null,'${idRef}')"));
cek('Assign wizard + modal Ubah memakai daftar yang sama',
  (app.match(/daftarPasalFieldHTML\(prefix, v, sumber\)/g) || []).length >= 3
  && app.includes("pakaiCluePasalAssignUI('wLayanan', 'wizard', c)")
  && app.includes("pakaiCluePasalAssignUI('uAssign', 'ubah', c)"));
cek('tampil gabungan Profil/Monitoring/Sidang TPP',
  app.includes('k.pasal_gabungan') && app.includes('x.pasal_gabungan')
  && app.includes('it.pasal_gabungan') && app.includes('l.pasal_gabungan'));
cek('server simpan JSON episode + migrasi idempoten + schema fresh',
  server.includes('function migrateV394()')
  && server.includes('daftar_pasal_json')
  && (schema.match(/daftar_pasal_json/g) || []).length >= 3);

console.log('== Lib pasal majemuk ==');
const narkTppu = pasal.pisahPasalJoV394(
  'Narkotika dan Pencucian Uang — Pasal 114 ayat (1) UU 35/2009 jo. Pasal 3 UU 8/2010');
cek('narkotika + TPPU beda UU terpecah dua pasal',
  narkTppu.length === 2
  && narkTppu[0].teks === 'Pasal 114 ayat (1) UU 35/2009'
  && narkTppu[1].teks === 'Pasal 3 UU 8/2010'
  && narkTppu[0].uu !== narkTppu[1].uu,
  JSON.stringify(narkTppu));
cek('gabungan jo. tanpa dobel',
  pasal.gabunganPasalV394([...narkTppu, narkTppu[0]])
    === 'Pasal 114 ayat (1) UU 35/2009 jo. Pasal 3 UU 8/2010');
cek('data lama satu pasal terbaca utuh',
  pasal.daftarPasalDariBarisV394(null, 'Pasal 362 KUHP', null)
    .map(x => x.teks).join() === 'Pasal 362 KUHP'
  && pasal.daftarPasalDariBarisV394(null, '114', 7)[0]
    .ref_tindak_pidana_id === 7);
cek('rantai jo. lama terpecah tampilnya',
  pasal.daftarPasalDariBarisV394(null,
    'Pasal 114 jo. Pasal 112 UU 35/2009', null).length === 2);
cek('clue gabung tidak menimpa/menggeser isian petugas',
  pasal.gabungDaftarPasalV394([{ teks: 'Pasal 363 KUHP' }], narkTppu)
    .map(x => x.teks).join('|')
    === 'Pasal 363 KUHP|Pasal 114 ayat (1) UU 35/2009|Pasal 3 UU 8/2010');
cek('pasal utama = pertama',
  pasal.pasalUtamaV394(narkTppu).teks.startsWith('Pasal 114'));

console.log('== Clue surat dua pasal beda UU ==');
const teksSurat = ['DAFTAR LAMPIRAN', 'a.', 'Nama / Umur', 'b.',
  'Perkara / Pasal', 'a.', 'Klien Samaran / 30 tahun', 'b.',
  'Narkotika dan Pencucian Uang — Pasal 114 ayat (1) UU 35/2009 jo. Pasal 3 UU 8/2010',
].join('\n');
const cluePasal = (parseTeksSuratUsulanV303(teksSurat, 'teks').clue || [])
  .find(c => c.field === 'pasal');
cek('clue membawa daftar dua pasal beda UU',
  cluePasal && cluePasal.daftar_pasal.length === 2
  && cluePasal.tampil.includes('jo.')
  && cluePasal.tampil.includes('UU 35/2009')
  && cluePasal.tampil.includes('UU 8/2010'),
  JSON.stringify(cluePasal));

// ---------- sandbox server ----------
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v394-'));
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
  const port = 35394 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v394-rahasia-sandbox', TZ: 'Asia/Jakarta' };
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
async function unggah(base, cookie, klienId, jenis) {
  const fd = new FormData();
  fd.append('file', new Blob(['%PDF-1.4 dummy uji v394'],
    { type: 'application/pdf' }), 'surat-permintaan.pdf');
  fd.append('jenis_layanan', jenis);
  fd.append('peran_lampiran', 'UTAMA');
  const r = await fetch(`${base}/api/klien/${klienId}/dokumen-usulan`,
    { method: 'POST', headers: { Cookie: cookie }, body: fd });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}

console.log('== Sandbox: Litmas narkotika + TPPU + pasal ketiga ==');
const dir = buatSandbox();
const sv = await jalankan(dir);
try {
  const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
  const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
  cek('login sandbox Registrasi + PK', reg.ok && pk.ok);
  const hariIni = new Date().toLocaleDateString('en-CA',
    { timeZone: 'Asia/Jakarta' });
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.exec('PRAGMA busy_timeout=10000');
  cek('kolom daftar_pasal_json ada (migrasi + fresh)',
    ['kedudukan_hukum', 'litmas', 'pendampingan'].every(t =>
      db.prepare(`PRAGMA table_info(${t})`).all()
        .some(c => c.name === 'daftar_pasal_json')));

  // Referensi existing: narkotika 114 + TPPU pasal 3.
  const refNark = db.prepare(`SELECT * FROM ref_tindak_pidana
    WHERE pasal='114' AND undang_undang LIKE '%35%2009%'
    ORDER BY id LIMIT 1`).get();
  const refTppu = db.prepare(`SELECT * FROM ref_tindak_pidana
    WHERE pasal='3' AND undang_undang LIKE '%8%2010%'
    ORDER BY id LIMIT 1`).get();
  cek('referensi narkotika + TPPU ada, beda UU/kategori sendiri',
    !!refNark && !!refTppu
    && refNark.undang_undang !== refTppu.undang_undang,
    JSON.stringify({ refNark, refTppu }).slice(0, 300));

  let urut = 0;
  const buatKlien = (pasalLama) => {
    urut++;
    return Number(db.prepare(`INSERT INTO klien
      (no_registrasi,nama,tempat_lahir,tgl_lahir,jenis_kelamin,
       kategori,agama,jenis_program,pasal,asal,lama_pidana,
       tgl_mulai,tgl_akhir,pk_id,status,alamat)
      VALUES (?,?, 'Kota Samaran','1990-01-01','L','Dewasa','Islam','PB',
       ?,'Lapas Samaran','-',?, '2027-12-22',?,'Aktif',
       'Jl. Samaran No. 5')`)
      .run(`0394${urut}/DW/XII/2026`, `Klien Samaran 394-${urut}`,
        pasalLama || '114', hariIni, pk.id).lastInsertRowid);
  };

  // 1) Assign Litmas PB 3 pasal: narkotika (utama) + TPPU
  //    + pasal ketiga; simpan server terstruktur.
  const k1 = buatKlien();
  const u1 = await unggah(sv.base, reg.cookie, k1, 'Litmas PB');
  const daftar3 = [
    { teks: `Pasal ${refNark.pasal} ${refNark.undang_undang}`,
      ref_tindak_pidana_id: refNark.id },
    { teks: `Pasal ${refTppu.pasal} ${refTppu.undang_undang}`,
      ref_tindak_pidana_id: refTppu.id },
    { teks: 'Pasal 112 UU 35/2009' },
  ];
  const a1 = await api(sv.base, reg.cookie, 'POST',
    `/api/klien/${k1}/layanan`,
    { jenis_layanan: 'Litmas PB', tgl_mulai: hariIni,
      pemohon: 'Lapas Samaran', daftar_pasal: daftar3,
      dokumen_usulan_lampiran: [{ id: u1.json.id, peran: 'UTAMA' }] });
  const ked1 = a1.json && db.prepare(
    'SELECT * FROM kedudukan_hukum WHERE id=?')
    .get(a1.json.kedudukan_id);
  const daftarTersimpan = ked1 && ked1.daftar_pasal_json
    ? JSON.parse(ked1.daftar_pasal_json) : [];
  cek('assign 3 pasal tersimpan terstruktur di episode',
    a1.ok && daftarTersimpan.length === 3
    && daftarTersimpan[0].ref_tindak_pidana_id === refNark.id
    && daftarTersimpan[1].ref_tindak_pidana_id === refTppu.id,
    `${a1.status} ${a1.teks.slice(0, 260)}`);
  cek('tiap pasal UU + tindak pidana + kategori sendiri',
    daftarTersimpan[0].uu !== daftarTersimpan[1].uu
    && /narkotika/i.test(daftarTersimpan[0].tindak_pidana || '')
    && /pencucian uang/i.test(daftarTersimpan[1].tindak_pidana || '')
    && !!daftarTersimpan[0].kategori
    && !!daftarTersimpan[1].kategori,
    JSON.stringify(daftarTersimpan).slice(0, 400));
  const klien1 = db.prepare('SELECT * FROM klien WHERE id=?').get(k1);
  cek('pasal utama teks kompatibilitas + kategori turunan utama',
    klien1.pasal === daftar3[0].teks
    && Number(klien1.ref_tindak_pidana_id) === Number(refNark.id));
  const lit1 = a1.json && db.prepare('SELECT * FROM litmas WHERE id=?')
    .get(a1.json.litmas_id);
  cek('Litmas cermin daftar + pasal utama',
    lit1 && JSON.parse(lit1.daftar_pasal_json).length === 3
    && lit1.pasal === daftar3[0].teks);

  // 2) Profil: gabungan jo., dua kategori tidak tertelan.
  const profil1 = await api(sv.base, reg.cookie, 'GET',
    `/api/klien/${k1}`);
  const pj = profil1.json || {};
  cek('Profil gabungan jo. narkotika + TPPU + ketiga',
    profil1.ok && pj.pasal_gabungan
    && pj.pasal_gabungan.includes('jo.')
    && pj.pasal_gabungan.includes('114')
    && pj.pasal_gabungan.includes('Pasal 3')
    && (pj.daftar_pasal || []).length === 3,
    JSON.stringify(pj.pasal_gabungan));
  cek('kategori tiap pasal tampil (tidak tertelan), utama dinyatakan',
    (pj.daftar_pasal || []).length === 3
    && pj.daftar_pasal[0].kategori && pj.daftar_pasal[1].kategori
    && pj.pasal_utama === daftar3[0].teks,
    JSON.stringify(pj.daftar_pasal));

  // 3) Monitoring + Sidang TPP gabungan sama. Monitoring
  //    hanya episode bertugas: tautkan tugas PK episode ini.
  const alur1 = db.prepare(`SELECT id FROM alur_kasus
    WHERE kedudukan_id IN (?, ?||'.0') ORDER BY id DESC LIMIT 1`)
    .get(String(a1.json.kedudukan_id), String(a1.json.kedudukan_id));
  db.prepare(`INSERT INTO tugas_pk
    (pk_id,klien_id,kedudukan_id,litmas_id,jenis_tugas,status,alur_id)
    VALUES (?,?,?,?, 'Litmas PB','BARU',?)`)
    .run(pk.id, k1, a1.json.kedudukan_id, lit1.id,
      alur1 ? alur1.id : null);
  const mon = await api(sv.base, reg.cookie, 'GET',
    '/api/monitoring-litmas?limit=100');
  const barisMon = ((mon.json || {}).rows || [])
    .find(x => Number(x.klien_id) === Number(k1)
      && Number(x.litmas_id) === Number(lit1.id));
  cek('Monitoring tampil gabungan jo.',
    !!barisMon && barisMon.pasal_gabungan === pj.pasal_gabungan,
    `${mon.status} ${JSON.stringify(((mon.json||{}).rows||[]).filter(x=>Number(x.klien_id)===Number(k1)).map(x=>({litmas_id:x.litmas_id,pasal:x.pasal_gabungan,status:x.status})))} lit=${lit1.id}`);
  const sidangId = Number(db.prepare(`INSERT INTO sidang_tpp
    (no_sidang,tanggal,status) VALUES ('SIDANG-UJI-394',?,'Terjadwal')`)
    .run(hariIni).lastInsertRowid);
  db.prepare(`INSERT INTO sidang_klien
    (sidang_id,litmas_id,klien_id,keputusan,jenis_usulan)
    VALUES (?,?,?,'Diajukan','PB')`).run(sidangId, lit1.id, k1);
  const sidang = await api(sv.base, reg.cookie, 'GET',
    `/api/sidang/${sidangId}`);
  const peserta = ((sidang.json || {}).items || [])
    .find(x => Number(x.klien_id) === Number(k1));
  cek('Sidang TPP peserta tampil gabungan jo. + kategori',
    !!peserta && peserta.pasal_gabungan === pj.pasal_gabungan
    && (peserta.daftar_pasal || []).length === 3
    && peserta.daftar_pasal[1].kategori,
    `${sidang.status} ${sidang.teks.slice(0, 260)}`);

  // 4) Hapus satu pasal lewat Ubah Assign (3 -> 2) pada
  //    episode Pendampingan yang belum berjalan.
  const kHapus = buatKlien();
  const uHapus = await unggah(sv.base, reg.cookie, kHapus,
    'Pendampingan Kepolisian');
  const aHapus = await api(sv.base, reg.cookie, 'POST',
    `/api/klien/${kHapus}/layanan`,
    { jenis_layanan: 'Pendampingan Kepolisian', tgl_mulai: hariIni,
      asal_permintaan: 'Polres Samaran', daftar_pasal: daftar3,
      dokumen_usulan_lampiran: [{ id: uHapus.json.id, peran: 'UTAMA' }] });
  const a2 = await api(sv.base, reg.cookie, 'PUT',
    `/api/klien/${kHapus}/layanan/${aHapus.json.kedudukan_id}`,
    { jenis_layanan: 'Pendampingan Kepolisian', tgl_mulai: hariIni,
      asal_permintaan: 'Polres Samaran',
      alasan: 'uji hapus satu pasal',
      daftar_pasal: daftar3.slice(0, 2) });
  const ked2 = db.prepare('SELECT * FROM kedudukan_hukum WHERE id=?')
    .get(aHapus.json.kedudukan_id);
  cek('hapus satu: tersisa narkotika jo. TPPU',
    a2.ok && JSON.parse(ked2.daftar_pasal_json).length === 2
    && a2.json.pasal_gabungan
      === `${daftar3[0].teks} jo. ${daftar3[1].teks}`,
    `${a2.status} ${a2.teks.slice(0, 260)}`);

  // 5) Teks rantai jo. tanpa daftar (klien lama/clue):
  //    server memecah jadi daftar.
  const k2 = buatKlien();
  const u2 = await unggah(sv.base, reg.cookie, k2, 'Litmas PB');
  const a3 = await api(sv.base, reg.cookie, 'POST',
    `/api/klien/${k2}/layanan`,
    { jenis_layanan: 'Litmas PB', tgl_mulai: hariIni,
      pemohon: 'Lapas Samaran',
      pasal: 'Pasal 114 ayat (1) UU 35/2009 jo. Pasal 3 UU 8/2010',
      dokumen_usulan_lampiran: [{ id: u2.json.id, peran: 'UTAMA' }] });
  cek('teks jo. beda UU dipecah server jadi 2 pasal',
    a3.ok && (a3.json.daftar_pasal || []).length === 2
    && a3.json.daftar_pasal[1].uu === 'UU 8/2010',
    `${a3.status} ${a3.teks.slice(0, 260)}`);

  // 6) Data lama satu pasal: profil terbaca utuh.
  const k3 = buatKlien('Pasal 362 KUHP');
  const profil3 = await api(sv.base, reg.cookie, 'GET',
    `/api/klien/${k3}`);
  cek('data lama satu pasal terbaca utuh di Profil',
    profil3.ok && profil3.json.pasal_gabungan === 'Pasal 362 KUHP'
    && (profil3.json.daftar_pasal || []).length === 1,
    JSON.stringify(profil3.json && profil3.json.pasal_gabungan));

  // 7) Dobel pasal yang sama tidak tampil dua kali.
  const k4 = buatKlien();
  const u4 = await unggah(sv.base, reg.cookie, k4, 'Litmas PB');
  const a4 = await api(sv.base, reg.cookie, 'POST',
    `/api/klien/${k4}/layanan`,
    { jenis_layanan: 'Litmas PB', tgl_mulai: hariIni,
      pemohon: 'Lapas Samaran',
      daftar_pasal: [daftar3[0], daftar3[0], daftar3[1]],
      dokumen_usulan_lampiran: [{ id: u4.json.id, peran: 'UTAMA' }] });
  cek('pasal dobel didedupe server',
    a4.ok && (a4.json.daftar_pasal || []).length === 2,
    `${a4.status} ${a4.teks.slice(0, 200)}`);
  db.close();
} finally {
  await sv.berhenti();
}

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
