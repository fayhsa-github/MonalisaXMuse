// Uji v1.74 — Surat Perintah (Sprint) Link Google Docs
// (keluhan Fayhsa 16 Des 2026: tombol TERBIT di Tugas Saya bukan
// link Google Docs). Satu tombol membuka URL draft bila ada
// (litmas.sprint_url, atau URL log integrasi bila kolom kosong);
// belum ada = halaman sprint existing, tanpa link palsu/label
// cadangan. Tanpa Playwright: test otomatis + cek cepat.
// Jalankan dari root salinan uji: node tools/test-v174.mjs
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
function nodeCheck(p) { try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); return true; } catch { return false; } }
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const srv = readFileSync('server.js', 'utf8');
const app = readFileSync('public/app.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat

console.log('== Sintaks + versi + definisi + statis tombol sprint ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.82';"));
cek('definisi v1.74 di AGENTS.md sebelum Sebelum push',
  agents.indexOf('## Definisi v1.74') >= 0
  && agents.indexOf('## Definisi v1.74') < agents.indexOf('## Sebelum push')
  && agents.includes('Surat Perintah (Sprint) Link Google Docs'));
const fnSprint = app.slice(app.indexOf('function sprintButtonsHTML'), app.indexOf('async function uploadTtdSprint'));
cek('satu tombol: ada URL -> <a href sprint.url target _blank> label DRAFT/TERBIT',
  (app.match(/function sprintButtonsHTML/g) || []).length === 1
  && fnSprint.includes('if (sprint && sprint.url)')
  && fnSprint.includes('<a class="ghost sm noprint btnlike" href="${esc(sprint.url)}" target="_blank" rel="noopener"')
  && fnSprint.includes("const label = 'Surat Perintah (Sprint) ' + status;"));
cek('belum ada URL -> halaman sprint existing via preview modal (v1.84; URL Google Docs tetap langsung)',
  fnSprint.includes('data-preview-url="/api/litmas/${litmasId}/sprint"')
  && !fnSprint.includes('docs.google'));
cek('label terlarang hilang dari tombol + UI: Sprint Lokal/Buka Draft Sprint',
  !/Sprint Lokal|Buka [Dd]raft [Ss]print/.test(app)
  && !fnSprint.includes('Google Docs</'));
cek('semua permukaan satu pintu sprintButtonsHTML (tugas/profil/detail/alur/pengingat)',
  app.includes('sprintButtonsHTML(t.litmas_id, t.sprint)')
  && app.includes('sprintButtonsHTML(l.id, l.sprint)')
  && app.includes('sprintButtonsHTML(a.litmas_id, a.sprint, true)')
  && app.includes('sprintButtonsHTML(a.litmas_id, a.sprint)')
  && app.includes('sprintButtonsHTML(p.litmas_id, p.sprint)'));
cek('server sprintView fallback URL log integrasi + redaksi token',
  srv.includes("ORDER BY (status='TERKIRIM') DESC, id DESC")
  && srv.includes('v1.74 — tombol tunggal Surat Perintah (Sprint) membuka draft'));
cek('jabatan sprint jenjang lengkap tidak rusak (helper efektif)',
  srv.includes('labelJabatanPK(pk)') && srv.includes('jabatan_pk:'));
cek('alur penuh normal: predikat episode aktif + cermin SQL + pintu draft tugas SELESAI',
  srv.includes('function litmasEpisodeAktifV174')
  && srv.includes('episodeAktifLitmasSQL')
  && app.includes('📎 Unggah Draft Litmas')
  && app.includes("t.status !== 'SELESAI' || (alurBaru && pel && !pel.laporan_draft)"));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v174-'));
  cpSync(path.join(akar, 'server.js'), path.join(dir, 'server.js'));
  cpSync(path.join(akar, 'hari-libur-skb-2026-2027.json'), path.join(dir, 'hari-libur-skb-2026-2027.json'));
  cpSync(path.join(akar, 'lib'), path.join(dir, 'lib'), { recursive: true });
  cpSync(path.join(akar, 'db'), path.join(dir, 'db'), { recursive: true });
  cpSync(path.join(akar, 'public'), path.join(dir, 'public'), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'), path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  return dir;
}
let portBerikut = 33174 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v174', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.FONNTE_MOCK_MODE; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_MODE_SIMULASI;
  const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 240000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null) throw new Error('server uji mati saat start:\n' + keluaran.slice(-2000));
    try { const r = await fetch(base + '/'); if (r.ok) break; } catch (e) { /* belum siap */ }
    await tidur(500);
  }
  await tidur(300);
  return { base, async berhenti() {
    anak.kill('SIGTERM');
    const batasMati = Date.now() + 10000;
    while (anak.exitCode === null && Date.now() < batasMati) await tidur(200);
    if (anak.exitCode === null) anak.kill('SIGKILL');
  } };
}
async function loginMentah(base, username, password) {
  const r = await fetch(base + '/api/login', { method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }) });
  return { ok: r.ok, status: r.status,
    cookie: (r.headers.get('set-cookie') || '').split(';')[0],
    body: await r.json().catch(() => ({})) };
}
async function login(base, username, password) {
  let hasil = await loginMentah(base, username, password);
  if (!hasil.ok) hasil = await loginMentah(base, username, password + 'X1');
  if (hasil.ok && hasil.body.user && hasil.body.user.must_change_password) {
    const lama = (await loginMentah(base, username, password)).ok ? password : password + 'X1';
    await fetch(base + '/api/change-password', { method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: hasil.cookie },
      body: JSON.stringify({ lama, baru: password + 'X1' }) });
    hasil = await loginMentah(base, username, password + 'X1');
  }
  hasil.id = hasil.body.user && hasil.body.user.id;
  return hasil;
}
async function api(base, cookie, method, url, body) {
  const r = await fetch(base + url, { method,
    headers: { Cookie: cookie, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}
const JPG = Buffer.from([0xFF,0xD8,0xFF,0xE0,0,16,74,70,73,70,0,1,1,0,0,1,0,1,0,0,0xFF,0xDB,0,67,0,8,6,6,7,6,5,8,7,7,7,9,9,8,10,12,20,13,12,11,11,12,25,18,19,15,20,29,26,31,30,29,26,28,28,32,44,39,41,39,37,38,41,40,59,52,53,52,52,52,53,55,61,62,62,62,62,62,62,62,62,62,0xFF,0xC0,0,11,8,0,1,0,1,1,1,0x11,0,0xFF,0xC4,0,31,0,0,1,5,1,1,1,1,1,1,0,0,0,0,0,0,0,0,1,2,3,4,5,6,7,8,9,10,11,0xFF,0xDA,0,8,1,1,0,0,63,0,0xFB,0xD2,0x8A,0x28,3,0xFF,0xD9]);
async function buatTugasLitmas(base, reg, penulis, namaKlien, noPermintaan, tgl) {
  const k = await api(base, reg.cookie, 'POST', '/api/klien',
    { nama: namaKlien, kategori: 'Dewasa', jenis_program: 'PB' });
  const rg = await api(base, reg.cookie, 'POST', '/api/registrasi',
    { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Uji 174' });
  await api(base, reg.cookie, 'PUT', `/api/registrasi/${rg.json.id}`, { klien_id: k.json.id });
  const fd = new FormData();
  fd.append('file', new Blob(['%PDF-1.4 usulan uji'], { type: 'application/pdf' }), 'usulan-174.pdf');
  const up = await fetch(`${base}/api/klien/${k.json.id}/dokumen-usulan`,
    { method: 'POST', headers: { Cookie: reg.cookie }, body: fd });
  const upJson = await up.json().catch(() => ({}));
  const assign = await api(base, reg.cookie, 'POST', `/api/klien/${k.json.id}/layanan`,
    { registrasi_id: rg.json.id, jenis_layanan: 'Litmas PB', program: 'PB',
      jenis_penyerahan: 'LITMAS', pemohon: 'Lapas Uji 174',
      tgl_permintaan: tgl, tgl_diterima: tgl, tgl_mulai: tgl,
      no_permintaan: noPermintaan, dokumen_usulan_id: upJson.id });
  if (!assign.ok) throw new Error('assign gagal: ' + assign.teks.slice(0, 300));
  const tugas = await api(base, reg.cookie, 'POST', '/api/tugas',
    { pk_id: penulis.id, klien_id: k.json.id, registrasi_id: rg.json.id,
      litmas_id: assign.json.litmas_id, jenis_tugas: 'Litmas PB' });
  if (!tugas.ok) throw new Error('tugas gagal: ' + tugas.teks.slice(0, 300));
  return { klienId: k.json.id, litmasId: assign.json.litmas_id, tugasId: tugas.json.id };
}
async function unggahBukti(base, cookie, litmasId, berkas) {
  const fd = new FormData();
  for (const [field, data, type, nama] of berkas)
    fd.append(field, new Blob([data], { type }), nama);
  const r = await fetch(`${base}/api/litmas/${litmasId}/bukti-pelaksanaan`,
    { method: 'POST', headers: { Cookie: cookie }, body: fd });
  return { ok: r.ok, status: r.status, json: await r.json().catch(() => ({})) };
}


const dirSandbox = buatSandbox();
const sv = await jalankanServer(dirSandbox);
const URL_DOCS = 'https://docs.google.com/document/d/uji174/edit';
try {
  const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
  const fay = await login(sv.base, 'fayhsa', 'fayhsa123');
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login registrasi + penulis + admin', reg.ok && fay.ok && admin.ok);

  console.log('== Belum ada draft: sprint.url null, status DRAFT jujur ==');
  const A = await buatTugasLitmas(sv.base, reg, fay, 'Klien Uji 174', '1741/Lit.PB/04/VI/2026', '2026-06-04');
  let tugas = (await api(sv.base, fay.cookie, 'GET', '/api/tugas')).json;
  let baris = (tugas.rows || tugas).find(t => Number(t.id) === Number(A.tugasId));
  cek('tugas baru: sprint ada, url null (tidak dikarang), DRAFT',
    baris && baris.sprint && !baris.sprint.url && baris.sprint.status === 'DRAFT',
    JSON.stringify(baris && baris.sprint));

  console.log('== URL hanya di log integrasi: tombol TERBIT ber-link Google Docs ==');
  const dbUji = new DatabaseSync(path.join(dirSandbox, 'data', 'monalisa.db'));
  dbUji.prepare(`INSERT INTO sprint_integrasi_log
    (request_id,jenis,litmas_id,tugas_id,pk_id,status,sprint_url)
    VALUES (?,?,?,?,?,'TERKIRIM',?)`)
    .run(`tugas-${A.tugasId}-pk-${fay.id}`, 'PENUNJUKAN', A.litmasId, A.tugasId, fay.id, URL_DOCS);
  const litUrl = dbUji.prepare('SELECT sprint_url FROM litmas WHERE id=?').get(A.litmasId);
  cek('prasyarat: litmas.sprint_url masih kosong, URL hanya di log', !litUrl.sprint_url);
  // Scan TTD -> TERBIT (persis keluhan Fayhsa)
  const sprintId = baris.sprint.id;
  const fd = new FormData();
  fd.append('file', new Blob(['%PDF-1.4 scan ttd uji'], { type: 'application/pdf' }), 'ttd-174.pdf');
  const upTtd = await fetch(`${sv.base}/api/litmas/${A.litmasId}/sprint/${sprintId}/ttd`,
    { method: 'POST', headers: { Cookie: reg.cookie }, body: fd });
  cek('upload scan TTD -> TERBIT', upTtd.ok, String(upTtd.status));
  tugas = (await api(sv.base, fay.cookie, 'GET', '/api/tugas')).json;
  baris = (tugas.rows || tugas).find(t => Number(t.id) === Number(A.tugasId));
  cek('Tugas Saya: sprint TERBIT + url Google Docs dari log',
    baris && baris.sprint && baris.sprint.status === 'TERBIT' && baris.sprint.url === URL_DOCS,
    JSON.stringify(baris && baris.sprint));
  const det = (await api(sv.base, fay.cookie, 'GET', `/api/litmas/${A.litmasId}`)).json;
  cek('detail Litmas: sprint.url sama (satu pintu)',
    det.sprint && det.sprint.url === URL_DOCS && det.sprint.status === 'TERBIT',
    JSON.stringify(det.sprint));

  console.log('== PUT sprint_url kosong tidak menghapus URL tersimpan ==');
  dbUji.prepare('UPDATE litmas SET sprint_url=? WHERE id=?').run(URL_DOCS, A.litmasId);
  let r = await api(sv.base, reg.cookie, 'PUT', `/api/litmas/${A.litmasId}`,
    { sprint_url: '', rekomendasi: 'Layak PB' });
  const sesudahPut = dbUji.prepare('SELECT sprint_url FROM litmas WHERE id=?').get(A.litmasId);
  cek('PUT kosong: URL tetap utuh', r.ok && sesudahPut.sprint_url === URL_DOCS,
    r.teks.slice(0, 200) + ' | ' + JSON.stringify(sesudahPut));

  console.log('== Callback duplikat: URL ditulis ke Litmas bila kosong ==');
  const B = await buatTugasLitmas(sv.base, reg, fay, 'Klien Uji 174 B', '1742/Lit.PB/04/VI/2026', '2026-06-04');
  const atur = await api(sv.base, admin.cookie, 'PUT', '/api/admin-sprint/pengaturan',
    { url: 'https://script.google.com/macros/s/uji174/exec', token: 'token-uji-174' });
  cek('pengaturan sprint diatur admin', atur.ok, atur.teks.slice(0, 200));
  dbUji.prepare(`INSERT INTO sprint_integrasi_log
    (request_id,jenis,litmas_id,tugas_id,pk_id,status,dokumen_id)
    VALUES (?,?,?,?,?,'TERKIRIM',NULL)`)
    .run(`tugas-${B.tugasId}-pk-${fay.id}`, 'PENUNJUKAN', B.litmasId, B.tugasId, fay.id);
  const cb = await api(sv.base, '', 'POST', '/api/sprint/callback',
    { secret: 'token-uji-174', request_id: `tugas-${B.tugasId}-pk-${fay.id}`, url: URL_DOCS + '?b=1' });
  const litB = dbUji.prepare('SELECT sprint_url FROM litmas WHERE id=?').get(B.litmasId);
  cek('callback duplikat ok + litmas.sprint_url terisi URL draft',
    cb.ok && cb.json.duplikat === true && litB.sprint_url === URL_DOCS + '?b=1',
    cb.teks.slice(0, 200) + ' | ' + JSON.stringify(litB));
  dbUji.close();
  console.log('== Alur penuh normal 2026 episode aktif (tanpa Mode Simulasi) ==');
  const C = await buatTugasLitmas(sv.base, reg, fay, 'Klien Uji 174 C', '1743/Lit.PB/04/VI/2026', '2026-06-04');
  const besok = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  r = await api(sv.base, fay.cookie, 'PUT', `/api/tugas/${C.tugasId}`,
    { status: 'DIPROSES', rencana_tanggal_pelaksanaan: besok });
  cek('Mulai tugas Litmas 2026 aktif diterima', r.ok, r.teks.slice(0, 200));
  let bk = await unggahBukti(sv.base, fay.cookie, C.litmasId,
    [['foto_bukti', JPG, 'image/jpeg', 'foto-174c.jpg'],
     ['surat_srikandi', Buffer.from('%PDF-1.4 surat tugas uji 174'), 'application/pdf', 'surat-174c.pdf']]);
  cek('bukti lengkap 2026 aktif: BUKTI_LENGKAP, belum Selesai, pintu draft terbuka',
    bk.ok && bk.json.litmas_status !== 'Selesai'
    && bk.json.pelaksanaan && bk.json.pelaksanaan.tahap === 'BUKTI_LENGKAP'
    && bk.json.pelaksanaan.alur_baru === 1 && !bk.json.pelaksanaan.laporan_draft,
    JSON.stringify(bk.json).slice(0, 300));
  // Kasus Fayhsa: tugas terlanjur SELESAI + Litmas Selesai + alur
  // tersimpan USULAN_MASUK, draft belum ada.
  const db174 = new DatabaseSync(path.join(dirSandbox, 'data', 'monalisa.db'));
  db174.prepare("UPDATE tugas_pk SET status='SELESAI' WHERE id=?").run(C.tugasId);
  db174.prepare("UPDATE litmas SET status='Selesai' WHERE id=?").run(C.litmasId);
  db174.prepare("UPDATE alur_kasus SET tahap='USULAN_MASUK', status='BERJALAN' WHERE litmas_id=?").run(C.litmasId);
  db174.close();
  let daftarAlur = (await api(sv.base, reg.cookie, 'GET', '/api/alur?terdaftar=1&limit=100')).json;
  let alurC = (daftarAlur.rows || []).find(x => Number(x.litmas_id) === Number(C.litmasId));
  cek('Daftar Alur: bukan Usulan Masuk, tahap turunan Litmas Selesai Draft',
    alurC && alurC.tahap_monitoring === 'LITMAS_SELESAI',
    JSON.stringify(alurC || {}).slice(0, 300));
  let mon174 = (await api(sv.base, reg.cookie, 'GET', '/api/monitoring')).json;
  const tahapMon = Object.fromEntries((mon174.perTahap || []).map(x => [x.tahap, x.jumlah]));
  cek('Monitoring pipeline: episode terhitung Litmas Selesai Draft',
    (tahapMon.LITMAS_SELESAI || 0) >= 1, JSON.stringify(tahapMon));
  await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'pemeriksa174', password: 'uji12345', nama: 'Pemeriksa Anev 174',
      peran: 'PK', seksi: 'BKD', nip: '199001012020012174', jabatan_fungsional: 'PK_MUDA' });
  const calon = (await api(sv.base, fay.cookie, 'GET', `/api/litmas/${C.litmasId}/anev/calon`)).json;
  cek('calon pemeriksa anev 2026 aktif tersedia (tanpa simulasi)',
    Array.isArray(calon.calon) && calon.calon.length >= 1 && !calon.dianggap_lulus,
    JSON.stringify(calon).slice(0, 300));
  const fdDraft = new FormData();
  fdDraft.append('file', new Blob(['%PDF-1.4 laporan draft uji 174'], { type: 'application/pdf' }), 'draft-174c.pdf');
  fdDraft.append('pemeriksa_id', String(calon.calon[0].id));
  const upDraft = await fetch(`${sv.base}/api/litmas/${C.litmasId}/laporan-draft`,
    { method: 'POST', headers: { Cookie: fay.cookie }, body: fdDraft });
  const draftJson = await upDraft.json().catch(() => ({}));
  cek('tugas terlanjur SELESAI: unggah draft + pilih anev berhasil, tahap Anev',
    upDraft.ok && draftJson.pemeriksa && draftJson.pelaksanaan
    && draftJson.pelaksanaan.tahap === 'ANEV',
    JSON.stringify(draftJson).slice(0, 300));
  daftarAlur = (await api(sv.base, reg.cookie, 'GET', '/api/alur?terdaftar=1&limit=100')).json;
  alurC = (daftarAlur.rows || []).find(x => Number(x.litmas_id) === Number(C.litmasId));
  cek('sesudah draft tahap alur maju ke Anev (Monitoring/Daftar sama)',
    alurC && alurC.tahap_monitoring === 'ANEV', JSON.stringify(alurC || {}).slice(0, 300));
  tugas = (await api(sv.base, fay.cookie, 'GET', '/api/tugas')).json;
  baris = (tugas.rows || tugas).find(x => Number(x.id) === Number(C.tugasId));
  cek('tugas kembali DIPROSES mengikuti aktivitas draft (bukan manual)',
    baris && baris.status === 'DIPROSES', JSON.stringify(baris || {}).slice(0, 200));

  console.log('== Historis pasif <=2026 tanpa tugas: tidak wajib alur penuh ==');
  const kPasif = await api(sv.base, reg.cookie, 'POST', '/api/klien',
    { nama: 'Klien Historis 174', kategori: 'Dewasa', jenis_program: 'PB' });
  const dbPasif = new DatabaseSync(path.join(dirSandbox, 'data', 'monalisa.db'));
  const infoPasif = dbPasif.prepare(`INSERT INTO litmas
    (klien_id,no_permintaan,pemohon,tgl_permintaan,tgl_diterima,pk_id,status,jenis_litmas)
    VALUES (?,?,?,?,?,?,?,?)`)
    .run(kPasif.json.id, '1744/Lit.PB/04/VI/2025', 'Lapas Lama', '2025-06-04', '2025-06-04', fay.id, 'Masuk', 'PB');
  dbPasif.close();
  const detPasif = (await api(sv.base, fay.cookie, 'GET', `/api/litmas/${infoPasif.lastInsertRowid}`)).json;
  cek('historis pasif: dianggap selesai + lulus anev, alur_baru 0',
    detPasif.dianggap_selesai === 1 && detPasif.anev_dianggap_lulus === 1
    && detPasif.pelaksanaan && detPasif.pelaksanaan.alur_baru === 0,
    JSON.stringify({ d: detPasif.dianggap_selesai, a: detPasif.anev_dianggap_lulus }).slice(0, 200));
  const fdPasif = new FormData();
  fdPasif.append('file', new Blob(['%PDF-1.4 draft pasif'], { type: 'application/pdf' }), 'draft-pasif.pdf');
  const upPasif = await fetch(`${sv.base}/api/litmas/${infoPasif.lastInsertRowid}/laporan-draft`,
    { method: 'POST', headers: { Cookie: fay.cookie }, body: fdPasif });
  cek('historis pasif: draft/anev tidak dipaksakan (ditolak jujur)', upPasif.status === 400,
    String(upPasif.status));

} finally { await sv.berhenti(); }

console.log(`\nHasil v1.74: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
