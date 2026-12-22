// Uji v1.85 — Nomor sprint tanpa tahun + nomor reg Litmas
// ber-tahun (Fayhsa 17 Des 2026: "Nomor WP.10.PAS.8/PK.07.01/XXX
// (sprint ga pake tahun)" + "WP.10.PAS.8/PK.07.01/XXX/2026 dibuat
// nomor reg Litmas, di-update PK setelah selesai Srikandi di
// akhir"). Tanpa Playwright: unit lib + statis permukaan +
// server sandbox (gerbang final Srikandi, format, 403 PK lain,
// tampil konsisten, Selesai tidak terkunci).
// Jalankan dari root salinan uji: node tools/test-v185.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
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
const fonnte = readFileSync('lib/fonnte.js', 'utf8');
const requireCjs = createRequire(import.meta.url);
const cfg = requireCjs('../lib/config-instansi.js');

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js', 'lib/config-instansi.js', 'lib/sprint-apps-script.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.86';"));
cek('definisi v1.85 di AGENTS.md sesudah v1.84, sebelum Sebelum push, dua arahan Fayhsa tercatat',
  agents.indexOf('## Definisi v1.85') > agents.indexOf('## Definisi v1.84')
  && agents.indexOf('## Definisi v1.85') < agents.indexOf('## Sebelum push')
  && agents.includes('sprint ga pake tahun')
  && agents.includes('di-update PK setelah selesai Srikandi'));

console.log('== Unit: nomor sprint tanpa tahun ==');
cek('generator sprint persis WP.10.PAS.8/PK.07.01/….. tanpa segmen tahun',
  cfg.nomorSprint(cfg.BAWAAN) === 'WP.10.PAS.8/PK.07.01/…..'
  && !/PK\.07\.01\/[^/]+\/(19|20)\d{2}/.test(cfg.nomorSprint(cfg.BAWAAN))
  && cfg.NOMOR_URUT_SPRINT_KOSONG === '…..');
cek('kode surat instansi lain tetap tanpa tahun',
  cfg.nomorSprint({ kode_surat: 'WP.99.PAS.9' }) === 'WP.99.PAS.9/PK.07.01/…..');
cek('tampilan sprint lama ber-tahun diluruskan, urutan dipertahankan',
  cfg.nomorSprintTampil('WP.10.PAS.8/PK.07.01/185/2026') === 'WP.10.PAS.8/PK.07.01/185'
  && cfg.nomorSprintTampil('WP.10.PAS.8/PK.07.01/…../2027') === 'WP.10.PAS.8/PK.07.01/…..'
  && cfg.nomorSprintTampil('WP.10.PAS.8/PK.07.01/…..') === 'WP.10.PAS.8/PK.07.01/…..');
cek('SE PAS-1736.PK.07.01/2026 dan urutan tunggal 2026 tidak tersentuh',
  cfg.nomorSprintTampil('SE PAS-1736.PK.07.01/2026') === 'SE PAS-1736.PK.07.01/2026'
  && cfg.nomorSprintTampil('WP.10.PAS.8/PK.07.01/2026') === 'WP.10.PAS.8/PK.07.01/2026'
  && cfg.teksNomorSprintTampil('Sprint WP.10.PAS.8/PK.07.01/7/2026 dibuat')
    === 'Sprint WP.10.PAS.8/PK.07.01/7 dibuat');

console.log('== Unit: nomor reg Litmas ber-tahun ==');
cek('format contoh 2026 persis diterima',
  cfg.nomorRegLitmasSah('WP.10.PAS.8/PK.07.01/123/2026', 'WP.10.PAS.8')
    === 'WP.10.PAS.8/PK.07.01/123/2026'
  && cfg.nomorRegLitmasDariUrutan('123', '2026', 'WP.10.PAS.8')
    === 'WP.10.PAS.8/PK.07.01/123/2026'
  && cfg.nomorRegLitmasDariUrutan('45', '2027', 'WP.10.PAS.8')
    === 'WP.10.PAS.8/PK.07.01/45/2027');
cek('format salah ditolak: tanpa tahun, XXX literal, titik-titik, tahun pendek, kode lain',
  cfg.nomorRegLitmasSah('WP.10.PAS.8/PK.07.01/123', 'WP.10.PAS.8') === null
  && cfg.nomorRegLitmasSah('WP.10.PAS.8/PK.07.01/XXX/2026', 'WP.10.PAS.8') === null
  && cfg.nomorRegLitmasSah('WP.10.PAS.8/PK.07.01/…../2026', 'WP.10.PAS.8') === null
  && cfg.nomorRegLitmasSah('WP.10.PAS.8/PK.07.01/123/26', 'WP.10.PAS.8') === null
  && cfg.nomorRegLitmasSah('WP.99.PAS.9/PK.07.01/123/2026', 'WP.10.PAS.8') === null
  && cfg.nomorRegLitmasDariUrutan('12a', '2026', 'WP.10.PAS.8') === null
  && cfg.nomorRegLitmasDariUrutan('', '2026', 'WP.10.PAS.8') === null);

console.log('== Statis: permukaan + satu pintu ==');
cek('payload placeholder nomor_urut satu sumber kosong tanpa tahun',
  srv.includes('nomor_urut: configInstansi.NOMOR_URUT_SPRINT_KOSONG')
  && readFileSync('lib/sprint-apps-script.js', 'utf8')
    .includes('data.nomor_urut = NOMOR_URUT_SPRINT_KOSONG'));
cek('sprintView + cetak lokal + draft pakai ulang memakai nomor tampil tanpa tahun',
  srv.includes('nomor: sp ? configInstansi.nomorSprintTampil(sp.nomor) : null')
  && (srv.match(/escHtmlSprint\(nomorSprintTampil\)/g) || []).length === 3
  && srv.includes('nomor=? WHERE id=?')
  && srv.includes('configInstansi.nomorSprintTampil(ada.nomor)'));
cek('endpoint satu pintu nomor reg bergerbang final Srikandi + PK pemilik',
  srv.includes("app.put('/api/tugas/:id/nomor-reg-litmas'")
  && srv.includes('if (!laporanFinalTeruploadV177(litmas.id))')
  && srv.includes('Nomor reg Litmas hanya di-update PK pemilik tugas ini')
  && srv.includes('UPDATE litmas SET no_registrasi_litmas=? WHERE id=?')
  && (srv.match(/UPDATE litmas SET no_registrasi_litmas/g) || []).length === 1);
cek('aksi berikutnya sesudah final = Update Nomor Registrasi Litmas, Selesai tidak terkunci',
  srv.includes("kode: 'UPDATE_NOMOR_REG_LITMAS', label: 'Update Nomor Registrasi Litmas'")
  && srv.includes("kode: 'NOMOR_REG_LITMAS', label: 'Update nomor registrasi Litmas (sesudah final Srikandi)'"));
cek('tombol + modal Tugas Saya hanya tahap SELESAI, PK isi urutan saja',
  app.includes("pel.tahap === 'SELESAI' ? `<button")
  && app.includes('Update Nomor Registrasi Litmas')
  && app.includes('function openNomorRegLitmasModal(id)')
  && app.includes("'/nomor-reg-litmas', { method: 'PUT'")
  && app.includes('mNoRegLitmasUrutan'));
cek('tampil konsisten: daftar/detail Litmas, Profil 360, Tugas Saya, Alur/Monitoring',
  (app.match(/No\. Reg Litmas:/g) || []).length >= 4
  && app.includes('<dt>No. Reg Litmas</dt>')
  && app.includes('t.litmas_no_tampil || t.litmas_no_permintaan')
  && srv.includes("COALESCE(NULLIF(l.no_registrasi_litmas,''), l.no_permintaan) AS litmas_no")
  && srv.includes('litmas_no: l ? nomorLitmasTampil(l) : null'));
cek('WhatsApp tidak memuat nomor sprint/reg; tombol Google Docs sprint tidak disentuh',
  !fonnte.includes('PK.07.01')
  && app.includes('href="${esc(sprint.url)}" target="_blank"'));
cek('migrasi v1.85 idempoten + schema kolom baru',
  srv.includes('function migrateV185()')
  && srv.includes("ALTER TABLE litmas ADD COLUMN no_registrasi_litmas TEXT")
  && readFileSync('db/schema.sql', 'utf8').includes('no_registrasi_litmas TEXT'));

// ---------- server sandbox ----------
console.log('== Server sandbox: gerbang + update + tampil ==');
const akar = process.cwd();
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v185-'));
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
  const port = 33185 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v185', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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

const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'pk185', password: 'uji12345', nama: 'PK Contoh 185',
      peran: 'PK', seksi: 'BKD', nip: '199001012020012185', jabatan_fungsional: 'PK_MUDA' });
  await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'pk185lain', password: 'uji12345', nama: 'PK Lain 185',
      peran: 'PK', seksi: 'BKA', nip: '199001012020012186', jabatan_fungsional: 'PK_MUDA' });
  const pk = await login(sv.base, 'pk185', 'uji12345');
  const pkLain = await login(sv.base, 'pk185lain', 'uji12345');
  cek('login admin + PK contoh + PK lain', admin.ok && pk.ok && pkLain.ok);

  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const kolom = db.prepare('PRAGMA table_info(litmas)').all().map(c => c.name);
  cek('kolom no_registrasi_litmas ada sesudah migrasi start', kolom.includes('no_registrasi_litmas'));
  const kA = db.prepare(`INSERT INTO klien (nama,kategori,no_registrasi,jenis_program,pk_id)
    VALUES ('Klien Contoh 185','Dewasa','REG-2026-185','PB',?)`).run(pk.id).lastInsertRowid;
  const lA = db.prepare(`INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,status,jenis_litmas,pk_id)
    VALUES (?,'1851/Lit.PB/10/XII/2026','Lapas Contoh 185','2026-12-10','Diproses','PB',?)`)
    .run(kA, pk.id).lastInsertRowid;
  const tugasId = db.prepare(`INSERT INTO tugas_pk (pk_id,klien_id,litmas_id,jenis_tugas,status,deadline)
    VALUES (?,?,?,'Laksanakan Litmas PB','DIPROSES','2026-12-20')`).run(pk.id, kA, lA).lastInsertRowid;
  const alurId = db.prepare(`INSERT INTO alur_kasus (klien_id,litmas_id,jenis_usulan,tahap,status,pk_id)
    VALUES (?,?,'Litmas PB','PELAKSANAAN','BERJALAN',?)`).run(kA, lA, pk.id).lastInsertRowid;
  // Sprint lama telanjur ber-tahun (bentuk nomor reg).
  db.prepare(`INSERT INTO surat_perintah (litmas_id,tugas_id,alur_id,klien_id,pk_id,nomor,status)
    VALUES (?,?,?,?,?,'WP.10.PAS.8/PK.07.01/185/2026','DRAFT')`).run(lA, tugasId, alurId, kA, pk.id);
  db.close();

  const detailAwal = await api(sv.base, pk.cookie, 'GET', '/api/litmas/' + lA);
  cek('detail Litmas: nomor sprint tampil tanpa tahun, nomor reg belum terisi',
    detailAwal.ok && detailAwal.json.sprint
    && detailAwal.json.sprint.nomor === 'WP.10.PAS.8/PK.07.01/185'
    && !detailAwal.json.no_registrasi_litmas,
    JSON.stringify(detailAwal.json && detailAwal.json.sprint));
  const sprintHtml = await api(sv.base, pk.cookie, 'GET', '/api/litmas/' + lA + '/sprint');
  cek('cetak sprint lokal + SPD tanpa tahun di semua halaman',
    sprintHtml.ok && sprintHtml.teks.includes('NOMOR: WP.10.PAS.8/PK.07.01/185')
    && !sprintHtml.teks.includes('PK.07.01/185/2026')
    && (sprintHtml.teks.match(/WP\.10\.PAS\.8\/PK\.07\.01\/185/g) || []).length >= 4);
  const dbCek1 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'), { readOnly: true });
  cek('data sprint lama tersimpan tidak diubah massal oleh tampilan',
    dbCek1.prepare('SELECT nomor FROM surat_perintah WHERE litmas_id=?').get(lA).nomor
      === 'WP.10.PAS.8/PK.07.01/185/2026');
  dbCek1.close();

  const sebelumFinal = await api(sv.base, pk.cookie, 'PUT',
    '/api/tugas/' + tugasId + '/nomor-reg-litmas', { urutan: '185' });
  cek('sebelum final Srikandi update ditolak 409 berarahan',
    sebelumFinal.status === 409 && /setelah laporan final Srikandi/.test(sebelumFinal.json.error || ''),
    JSON.stringify(sebelumFinal.json));
  const tugasAwal = await api(sv.base, pk.cookie, 'GET', '/api/tugas');
  const barisAwal = (tugasAwal.json.rows || tugasAwal.json).find(t => Number(t.id) === Number(tugasId));
  cek('sebelum final action update nomor reg tidak tampil (tahap belum SELESAI)',
    !!barisAwal && barisAwal.pelaksanaan.tahap !== 'SELESAI'
    && barisAwal.pelaksanaan.aksi_berikutnya.kode !== 'UPDATE_NOMOR_REG_LITMAS',
    JSON.stringify(barisAwal && barisAwal.pelaksanaan && barisAwal.pelaksanaan.aksi_berikutnya));

  // Final Srikandi ter-upload (dokumen finalisasi bertanggal 2026).
  const db2 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const dokFinal = db2.prepare(`INSERT INTO dokumen (klien_id,litmas_id,jenis,nama_asli,nama_file,mime,uploaded_by,created_at)
    VALUES (?,?,'Laporan Hasil Sidang TPP (Srikandi)','final-185.pdf','final-185.pdf','application/pdf',?,'2026-12-17 10:00:00')`)
    .run(kA, lA, pk.id).lastInsertRowid;
  const sidangId = db2.prepare(`INSERT INTO sidang_tpp (no_sidang,tanggal,status)
    VALUES ('TPP-185','2026-12-16','Selesai')`).run().lastInsertRowid;
  const skId = db2.prepare(`INSERT INTO sidang_klien (sidang_id,litmas_id,klien_id,keputusan,jenis_usulan)
    VALUES (?,?,?,'Disetujui','PB')`).run(sidangId, lA, kA).lastInsertRowid;
  const finId = db2.prepare(`INSERT INTO finalisasi_laporan (sidang_id,litmas_id,status,tgl_kirim_srikandi,nomor_surat_keluar,dokumen_id)
    VALUES (?,?,'SELESAI','2026-12-17','B-185/2026',?)`).run(sidangId, lA, dokFinal).lastInsertRowid;
  db2.prepare(`INSERT INTO finalisasi_peserta (finalisasi_id,sidang_klien_id,litmas_id,klien_id,status,tgl_kirim_srikandi)
    VALUES (?,?,?,?,'SELESAI','2026-12-17')`).run(finId, skId, lA, kA);
  db2.close();

  const tugasFinal = await api(sv.base, pk.cookie, 'GET', '/api/tugas');
  const barisFinal = (tugasFinal.json.rows || tugasFinal.json).find(t => Number(t.id) === Number(tugasId));
  cek('sesudah final: Selesai tidak terkunci + action berikutnya Update Nomor Registrasi Litmas',
    !!barisFinal && barisFinal.pelaksanaan.tahap === 'SELESAI'
    && barisFinal.pelaksanaan.aksi_berikutnya.kode === 'UPDATE_NOMOR_REG_LITMAS'
    && barisFinal.progres_litmas_label === 'Alur Selesai'
    && String(barisFinal.pelaksanaan.tahun_reg_litmas) === '2026',
    JSON.stringify(barisFinal && { tahap: barisFinal.pelaksanaan.tahap,
      aksi: barisFinal.pelaksanaan.aksi_berikutnya, label: barisFinal.progres_litmas_label }));

  const formatSalah = await api(sv.base, pk.cookie, 'PUT',
    '/api/tugas/' + tugasId + '/nomor-reg-litmas', { nomor: 'WP.10.PAS.8/PK.07.01/185' });
  const urutanSalah = await api(sv.base, pk.cookie, 'PUT',
    '/api/tugas/' + tugasId + '/nomor-reg-litmas', { urutan: 'XXX' });
  cek('format salah ditolak 400 bercontoh (tanpa tahun / XXX literal)',
    formatSalah.status === 400 && /WP\.10\.PAS\.8\/PK\.07\.01\/123\/2026/.test(formatSalah.json.error || '')
    && urutanSalah.status === 400,
    JSON.stringify([formatSalah.json, urutanSalah.json]));
  const pkLainCoba = await api(sv.base, pkLain.cookie, 'PUT',
    '/api/tugas/' + tugasId + '/nomor-reg-litmas', { urutan: '185' });
  cek('PK lain 403', pkLainCoba.status === 403, JSON.stringify(pkLainCoba.json));

  const simpan = await api(sv.base, pk.cookie, 'PUT',
    '/api/tugas/' + tugasId + '/nomor-reg-litmas', { urutan: '185' });
  cek('PK pemilik update urutan -> nomor reg persis WP.10.PAS.8/PK.07.01/185/2026 (tahun turunan final)',
    simpan.ok && simpan.json.no_registrasi_litmas === 'WP.10.PAS.8/PK.07.01/185/2026',
    JSON.stringify(simpan.json));
  const dbCek2 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'), { readOnly: true });
  const barisLitmas = dbCek2.prepare('SELECT no_permintaan, no_registrasi_litmas FROM litmas WHERE id=?').get(lA);
  cek('nomor permintaan lama tetap terbaca, tidak ditimpa nomor reg',
    barisLitmas.no_permintaan === '1851/Lit.PB/10/XII/2026'
    && barisLitmas.no_registrasi_litmas === 'WP.10.PAS.8/PK.07.01/185/2026');
  dbCek2.close();

  const tugasSesudah = await api(sv.base, pk.cookie, 'GET', '/api/tugas');
  const barisSesudah = (tugasSesudah.json.rows || tugasSesudah.json).find(t => Number(t.id) === Number(tugasId));
  cek('Tugas Saya sesudah update: nomor tampil = nomor reg, aksi kembali Selesai',
    !!barisSesudah && barisSesudah.litmas_no_tampil === 'WP.10.PAS.8/PK.07.01/185/2026'
    && barisSesudah.litmas_no_registrasi === 'WP.10.PAS.8/PK.07.01/185/2026'
    && barisSesudah.pelaksanaan.aksi_berikutnya.kode === 'SELESAI'
    && barisSesudah.pelaksanaan.checklist.some(c => c.kode === 'NOMOR_REG_LITMAS' && c.selesai === 1));
  const daftarLitmas = await api(sv.base, pk.cookie, 'GET',
    '/api/litmas?q=' + encodeURIComponent('PK.07.01/185/2026'));
  const barisDaftar = (daftarLitmas.json.rows || daftarLitmas.json)
    .find(l => Number(l.id) === Number(lA));
  cek('daftar Litmas + pencarian nomor reg final ketemu',
    !!barisDaftar && barisDaftar.no_registrasi_litmas === 'WP.10.PAS.8/PK.07.01/185/2026');
  const profil = await api(sv.base, pk.cookie, 'GET', '/api/klien/' + kA);
  const litProfil = profil.json && (profil.json.litmas || []).find(l => Number(l.id) === Number(lA));
  cek('Profil 360 membawa nomor reg final',
    !!litProfil && litProfil.no_registrasi_litmas === 'WP.10.PAS.8/PK.07.01/185/2026',
    JSON.stringify(litProfil && litProfil.no_registrasi_litmas));
  const alur = await api(sv.base, admin.cookie, 'GET', '/api/alur?terdaftar=1&limit=50');
  const barisAlur = (alur.json.rows || alur.json).find(a => Number(a.id) === Number(alurId));
  cek('Daftar Alur/Monitoring litmas_no = nomor reg final',
    !!barisAlur && barisAlur.litmas_no === 'WP.10.PAS.8/PK.07.01/185/2026',
    JSON.stringify(barisAlur && barisAlur.litmas_no));
  const detailSesudah = await api(sv.base, pk.cookie, 'GET', '/api/litmas/' + lA);
  cek('detail Litmas: sprint tetap tanpa tahun berdampingan nomor reg ber-tahun',
    detailSesudah.ok && detailSesudah.json.sprint.nomor === 'WP.10.PAS.8/PK.07.01/185'
    && detailSesudah.json.no_registrasi_litmas === 'WP.10.PAS.8/PK.07.01/185/2026');
  const koreksi = await api(sv.base, pk.cookie, 'PUT',
    '/api/tugas/' + tugasId + '/nomor-reg-litmas',
    { nomor: 'WP.10.PAS.8/PK.07.01/186/2026' });
  cek('koreksi nomor utuh lewat pintu yang sama diterima',
    koreksi.ok && koreksi.json.no_registrasi_litmas === 'WP.10.PAS.8/PK.07.01/186/2026',
    JSON.stringify(koreksi.json));
} finally {
  await sv.berhenti();
}

console.log(`\n== Ringkasan v1.85: ${lulus} lulus, ${gagal} gagal ==`);
process.exit(gagal ? 1 : 0);
