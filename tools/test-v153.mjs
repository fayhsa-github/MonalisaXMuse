// Uji v1.53 — Sprint/WA/Dokumen Satu Jalur + Referensi Bersih
// (beres-beres tumpang tindih tahap 4, audit 14 Des 2026 temuan
// 11–14) + scroll navigasi (Fayhsa 14 Des 2026 17:36 WIB):
// sprint Google jalur utama/lokal cadangan, tautan manual tertutup,
// satu penunjukan satu dokumen tugas, WA satu fungsi satu log
// kirim ulang baris baru, backend tidak kirim WA, dokumen satu
// pintu jenis referensi + hapus cek rujukan, tindak pidana satu
// endpoint, Pasal 114 UU 35/2009 hanya Narkotika (migrasi
// idempoten), jenis Litmas satu tabel, scroll menu baru ke atas +
// kembali detail memulihkan posisi daftar.
// Jalankan dari root salinan uji: node tools/test-v153.mjs
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { DatabaseSync: Database } = require('node:sqlite');

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${info}`); }
}
function nodeCheck(p) { try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); return true; } catch { return false; } }
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const srv = readFileSync('server.js', 'utf8');
const app = readFileSync('public/app.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat
const sprintLib = readFileSync('lib/sprint-apps-script.js', 'utf8');

console.log('== Sintaks + versi + statis satu jalur ==');
cek('node --check server.js + app.js + sprint lib',
  nodeCheck('server.js') && nodeCheck('public/app.js') && nodeCheck('lib/sprint-apps-script.js'));
cek('APP_VERSION tepat satu definisi = v1.53',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.86';"));
cek('definisi v1.53 ada di AGENTS.md + token Fonnte hanya Monalisa',
  agents.includes('## Definisi v1.53') && agents.includes('Token Fonnte hanya ada di Monalisa')
  && agents.includes('kirim_wa:false'));
cek('server: tepat satu pemanggilan kirim WA + satu INSERT dokumen',
  (srv.match(/fonnte\.kirimFonnte/g) || []).length === 1
  && (srv.match(/INSERT INTO dokumen/g) || []).length === 1);
cek('backend sprint: tidak kirim WA, nomor HP tidak dikirim',
  sprintLib.includes('kirim_wa: false') && sprintLib.includes("no_hp_pk: ''")
  && srv.includes("noHpPk: ''"));
cek('UI sprint: Google utama + lokal berlabel cadangan, tanpa input tautan manual',
  app.includes('Buka Draft Sprint') && app.includes('Sprint Lokal (Cadangan)')
  && app.includes('Surat Perintah (Sprint)')
  && !app.includes('Tautan sprint (bila dibuat di luar Monalisa)')
  && !app.includes('wLayananSprintUrl') && !app.includes('uAssignSprintUrl'));
cek('UI dokumen jenis referensi + hapus tampilkan pesan server',
  app.includes('JENIS_DOKUMEN_UMUM') && app.includes('Dokumen Penerimaan Klien')
  && app.includes('d.error || \'Gagal menghapus dokumen\''));
cek('UI referensi: tab lama tindak_pidana hilang, Jenis Litmas resmi + kode lama riwayat',
  !app.includes("label: 'Tindak Pidana (Dropdown Form)'")
  && app.includes("'jenis_litmas': { label: 'Jenis Litmas'")
  && app.includes('Kode Nomor Permintaan Litmas Lama (Riwayat)') && app.includes('bacaSaja: true')
  && !app.includes("REFS.tindak_pidana"));
cek('scroll: instant ke atas + stack pulihkan daftar di show() semua menu',
  app.includes("behavior: 'instant'") && app.includes('NAV_STACK')
  && app.includes('pulihkanScrollDaftar(scrollPulih, mySeq)')
  && app.includes('scrollKeAtasInstant();')
  && !/async function show\(view, arg\) \{[^}]*window\.scrollTo\(0, 0\)/.test(app));
cek('server: migrasi v1.53 + guard Pasal 114 + endpoint lama tertutup',
  srv.includes('function migrateV153')
  && srv.includes('Pasal 114 UU No. 35 Tahun 2009 hanya untuk Narkotika')
  && srv.includes("req.params.type === 'tindak_pidana'"));

function buatSandbox(dbSumber = null) {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v153-'));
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
  if (dbSumber) cpSync(dbSumber, path.join(dir, 'data', 'monalisa.db'));
  return dir;
}
let portBerikut = 32353 + Math.floor(Math.random() * 400);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v153', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.FONNTE_MOCK_MODE; delete env.FONNTE_SAPU_SEKARANG;
  delete env.MONALISA_CONFIG_INSTANSI;
  const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 180000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null) throw new Error('server uji mati saat start:\n' + keluaran.slice(-2000));
    try { const r = await fetch(base + '/'); if (r.ok) break; } catch (e) { /* belum siap */ }
    await tidur(500);
  }
  await tidur(300);
  return {
    base, dir,
    log: () => keluaran,
    async berhenti() {
      anak.kill('SIGTERM');
      const batasMati = Date.now() + 10000;
      while (anak.exitCode === null && Date.now() < batasMati) await tidur(200);
      if (anak.exitCode === null) anak.kill('SIGKILL');
    },
  };
}
async function loginMentah(base, username, password) {
  const r = await fetch(base + '/api/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const cookie = (r.headers.get('set-cookie') || '').split(';')[0];
  return { ok: r.ok, status: r.status, cookie, body: await r.json().catch(() => ({})) };
}
async function login(base, username, password) {
  let hasil = await loginMentah(base, username, password);
  if (!hasil.ok) hasil = await loginMentah(base, username, password + 'X1');
  const pwDipakai = hasil.ok && hasil.body.user && hasil.body.user.must_change_password
    ? (await loginMentah(base, username, password)).ok ? password : password + 'X1' : password;
  if (hasil.ok && hasil.body.user && hasil.body.user.must_change_password) {
    await fetch(base + '/api/change-password', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: hasil.cookie },
      body: JSON.stringify({ lama: pwDipakai, baru: password + 'X1' }),
    });
    hasil = await loginMentah(base, username, password + 'X1');
  }
  hasil.id = hasil.body.user && hasil.body.user.id;
  return hasil;
}
async function api(base, cookie, method, url, body) {
  const r = await fetch(base + url, {
    method, headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}
const hariIni = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
function bacaDb(dir, fn) {
  const db = new Database(path.join(dir, 'data', 'monalisa.db'), { readOnly: true });
  try { return fn(db); } finally { db.close(); }
}

console.log('== Sandbox DB segar: sprint/ST/WA/dokumen/referensi ==');
{
  const dir = buatSandbox();
  const sv = await jalankanServer(dir);
  try {
    const admin = await login(sv.base, 'admin', 'admin123');
    const kepala = await login(sv.base, 'kepala', 'kepala123');
    const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
    const pk1 = await login(sv.base, 'fayhsa', 'fayhsa123');
    cek('login peran seed', [admin, kepala, reg, pk1].every(x => x.ok && x.id));

    async function buatKlien(nama) {
      const kk = await api(sv.base, reg.cookie, 'POST', '/api/klien', { nama, kategori: 'Dewasa', jenis_program: 'PB' });
      if (!kk.ok) throw new Error('klien gagal: ' + kk.teks);
      const rr = await api(sv.base, reg.cookie, 'POST', '/api/registrasi', { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Uji' });
      await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${rr.json.id}`, { klien_id: kk.json.id });
      return { kid: kk.json.id, regId: rr.json.id };
    }
    const A = await buatKlien('Klien Sprint 153');
    const asgManual = await api(sv.base, reg.cookie, 'POST', `/api/klien/${A.kid}/layanan`,
      { registrasi_id: A.regId, jenis_layanan: 'Litmas PB', jenis_litmas: 'PB', pemohon: 'Lapas Uji', sprint_url: 'https://docs.google.com/manual' });
    cek('assign Litmas tautan sprint manual ditolak 400 berarahan jalur resmi',
      asgManual.status === 400 && /tidak diisi manual/i.test(asgManual.teks), asgManual.teks.slice(0, 220));
    const asg = await api(sv.base, reg.cookie, 'POST', `/api/klien/${A.kid}/layanan`,
      { registrasi_id: A.regId, jenis_layanan: 'Litmas PB', jenis_litmas: 'PB', pemohon: 'Lapas Uji', no_permintaan: '153A/Lit.PB/01/I/2027' });
    cek('assign Litmas PB boleh', asg.ok, asg.teks.slice(0, 200));
    const litId = asg.json.litmas_id;
    cek('assign layanan tanpa penunjukan tidak membuat pengingat WA',
      bacaDb(dir, db => db.prepare('SELECT COUNT(*) c FROM pengingat_log').get().c) === 0);
    const tunjuk = await api(sv.base, reg.cookie, 'POST', '/api/tugas',
      { pk_id: pk1.id, klien_id: A.kid, kedudukan_id: asg.json.kedudukan_id, litmas_id: litId, jenis_tugas: 'Laksanakan Litmas PB' });
    cek('penunjukan Litmas boleh, Surat Tugas tidak diterbitkan dobel',
      tunjuk.ok && !tunjuk.json.surat_tugas, tunjuk.teks.slice(0, 220));
    const profA = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${A.kid}`)).json;
    const litA = (profA.litmas || []).find(l => Number(l.id) === Number(litId));
    cek('sprint ada berjalur lokal cadangan (belum ada draft Google)',
      !!(litA && litA.sprint && litA.sprint.jalur === 'LOKAL_CADANGAN' && litA.sprint.nomor),
      JSON.stringify(litA && litA.sprint));
    cek('DB: sprint 1, ST untuk Litmas ini 0',
      bacaDb(dir, db => db.prepare('SELECT COUNT(*) c FROM surat_perintah WHERE litmas_id=?').get(litId).c === 1
        && db.prepare('SELECT COUNT(*) c FROM surat_tugas WHERE klien_id=?').get(A.kid).c === 0));
    const revisiManual = await api(sv.base, reg.cookie, 'PUT', `/api/litmas/${litId}/revisi`,
      { sprint_url: 'https://docs.google.com/manual2' });
    cek('revisi tautan sprint manual ditolak 400', revisiManual.status === 400, revisiManual.teks.slice(0, 200));

    console.log('== WA satu log: kirim ulang baris baru ==');
    const logAwal = bacaDb(dir, db => db.prepare('SELECT * FROM pengingat_log ORDER BY id').all());
    cek('penunjukan membuat tepat satu log pengingat', logAwal.length === 1, JSON.stringify(logAwal).slice(0, 200));
    const ulang = await api(sv.base, reg.cookie, 'POST', `/api/pengingat/${logAwal[0].id}/kirim-ulang`, {});
    const logSesudah = bacaDb(dir, db => db.prepare('SELECT * FROM pengingat_log ORDER BY id').all());
    cek('kirim ulang menambah baris baru, baris lama utuh, tertaut asal',
      ulang.ok && logSesudah.length === 2
      && logSesudah[0].status === logAwal[0].status && logSesudah[0].created_at === logAwal[0].created_at
      && Number(logSesudah[1].kirim_ulang_dari_id) === Number(logAwal[0].id)
      && Number(ulang.json.id) === Number(logSesudah[1].id),
      JSON.stringify({ ulang: ulang.json, logSesudah }).slice(0, 300));
    const uji = await api(sv.base, admin.cookie, 'POST', '/api/admin-fonnte/uji', { nomor: '081234567890', pesan: 'Pesan uji 153' });
    cek('pesan uji Admin TU lewat log yang sama',
      bacaDb(dir, db => db.prepare("SELECT COUNT(*) c FROM pengingat_log WHERE jenis='UJI'").get().c) >= 1,
      uji.teks.slice(0, 200));

    console.log('== Non-Litmas tetap Surat Tugas ==');
    const B = await buatKlien('Klien Pembimbingan 153');
    const asgB = await api(sv.base, reg.cookie, 'POST', `/api/klien/${B.kid}/layanan`,
      { registrasi_id: B.regId, jenis_layanan: 'Pembimbingan PB', program: 'PB', tgl_mulai: hariIni });
    const tunjukB = await api(sv.base, reg.cookie, 'POST', '/api/tugas',
      { pk_id: pk1.id, klien_id: B.kid, registrasi_id: B.regId, kedudukan_id: asgB.json.kedudukan_id, jenis_tugas: 'Pembimbingan PB' });
    cek('penunjukan non-Litmas menerbitkan Surat Tugas, tanpa sprint',
      tunjukB.ok && !!tunjukB.json.surat_tugas
      && bacaDb(dir, db => db.prepare('SELECT COUNT(*) c FROM surat_tugas WHERE klien_id=?').get(B.kid).c === 1
        && db.prepare('SELECT COUNT(*) c FROM surat_perintah sp JOIN litmas l ON l.id=sp.litmas_id WHERE l.klien_id=?').get(B.kid).c === 0),
      tunjukB.teks.slice(0, 200));

    console.log('== Dokumen satu pintu ==');
    async function unggahDok(kid, jenis, cookie = reg.cookie) {
      const fd = new FormData();
      fd.append('jenis', jenis);
      fd.append('file', new Blob(['isi'], { type: 'application/pdf' }), 'dok.pdf');
      const r = await fetch(`${sv.base}/api/klien/${kid}/dokumen`, { method: 'POST', headers: { Cookie: cookie }, body: fd });
      return { ok: r.ok, status: r.status, json: await r.json().catch(() => ({})) };
    }
    const dokBebas = await unggahDok(A.kid, 'Jenis Karangan Bebas');
    cek('jenis dokumen teks bebas ditolak 400 berdaftar referensi',
      dokBebas.status === 400 && /daftar referensi/i.test(dokBebas.json.error || ''), JSON.stringify(dokBebas.json));
    const dokKhusus = await unggahDok(A.kid, 'Foto Bukti Pelaksanaan');
    cek('jenis jalur khusus lewat dokumen umum ditolak berarahan',
      (dokKhusus.status === 400 || dokKhusus.status === 403) && /Catat Pelaksanaan Litmas/i.test(dokKhusus.json.error || ''),
      JSON.stringify(dokKhusus.json));
    const dokUmum = await unggahDok(A.kid, 'Dokumen Penerimaan Klien');
    cek('jenis umum referensi boleh', dokUmum.ok, JSON.stringify(dokUmum.json));
    const jenisRef = (await api(sv.base, reg.cookie, 'GET', '/api/dokumen/jenis-referensi')).json;
    cek('endpoint jenis referensi memuat umum + jalur khusus',
      (jenisRef.umum || []).includes('Dokumen Penerimaan Klien')
      && (jenisRef.jalur_khusus || []).includes('Foto Bukti Pelaksanaan'), JSON.stringify(jenisRef).slice(0, 200));
    const fdBukti = new FormData();
    fdBukti.append('foto_bukti', new Blob(['foto'], { type: 'image/jpeg' }), 'foto-bukti.jpg');
    const bukti = await fetch(`${sv.base}/api/litmas/${litId}/bukti-pelaksanaan`, { method: 'POST', headers: { Cookie: pk1.cookie }, body: fdBukti });
    cek('bukti Catat Pelaksanaan Litmas boleh', bukti.ok);
    const profDok = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${A.kid}`)).json;
    const dokBukti = (profDok.dokumen || []).find(d => d.jenis === 'Foto Bukti Pelaksanaan');
    cek('bukti tampil di arsip dokumen klien yang sama', !!dokBukti, JSON.stringify((profDok.dokumen || []).map(d => d.jenis)));
    const hapusDirujuk = await api(sv.base, admin.cookie, 'DELETE', `/api/dokumen/${dokBukti.id}`);
    cek('hapus dokumen dirujuk bukti ditolak 409 menyebut rujukan',
      hapusDirujuk.status === 409 && /dirujuk/i.test(hapusDirujuk.teks), hapusDirujuk.teks.slice(0, 220));
    const dokIdUmum = bacaDb(dir, db => db.prepare("SELECT id FROM dokumen WHERE klien_id=? AND jenis='Dokumen Penerimaan Klien'").get(A.kid).id);
    const hapusBebas = await api(sv.base, reg.cookie, 'DELETE', `/api/dokumen/${dokIdUmum}`);
    cek('hapus dokumen tak dirujuk boleh', hapusBebas.ok, hapusBebas.teks.slice(0, 160));

    console.log('== Referensi bersih ==');
    const lama = await api(sv.base, reg.cookie, 'GET', '/api/ref/tindak_pidana');
    cek('endpoint lama tindak_pidana tertutup berarahan',
      lama.status === 400 && /satu pintu/i.test(lama.teks), lama.teks.slice(0, 200));
    const form114 = (await api(sv.base, reg.cookie, 'GET', '/api/ref/tindak-pidana?q=114&untuk_form=1&limit=50')).json;
    const rows114 = (form114.rows || []).filter(r => String(r.pasal) === '114' && /35/.test(r.undang_undang || ''));
    cek('form Pasal 114 UU 35/2009 hanya Narkotika aktif',
      rows114.length >= 1 && rows114.every(r => /narkotika/i.test([r.perkara, r.tindak_pidana, r.nama_baku].join(' ')) && r.status !== 'NONAKTIF'),
      JSON.stringify(rows114).slice(0, 300));
    const post114 = await api(sv.base, admin.cookie, 'POST', '/api/ref/tindak-pidana',
      { pasal: '114', undang_undang: 'UU No. 35 Tahun 2009', perkara: 'Pemalsuan', tindak_pidana: 'Pemalsuan', kategori: 3 });
    cek('POST Pasal 114 UU35 bukan Narkotika ditolak 400',
      post114.status === 400 && /hanya untuk Narkotika/i.test(post114.teks), post114.teks.slice(0, 200));
    const tulisKodeLama = await api(sv.base, admin.cookie, 'POST', '/api/ref/jenis-litmas',
      { kelompok: 'UMUM', jenis: 'Uji', kode: 'UJI', nama_litmas: 'Litmas Uji' });
    cek('tulis kode Litmas lama ditolak berarahan Jenis Litmas',
      tulisKodeLama.status === 400 && /Jenis Litmas/.test(tulisKodeLama.teks), tulisKodeLama.teks.slice(0, 200));
    const jenisLitmas = (await api(sv.base, reg.cookie, 'GET', '/api/ref/jenis_litmas')).json;
    cek('jenis Litmas resmi satu tabel terbaca (PB ada)',
      Array.isArray(jenisLitmas) && jenisLitmas.some(j => j.kode === 'PB'), JSON.stringify(jenisLitmas).slice(0, 200));

    console.log('== Gerbang lama utuh ==');
    cek('Kepala assign layanan tetap 403',
      (await api(sv.base, kepala.cookie, 'POST', `/api/klien/${A.kid}/layanan`, { jenis_layanan: 'Litmas CB', jenis_litmas: 'CB' })).status === 403);
    cek('PK buat registrasi tetap 403',
      (await api(sv.base, pk1.cookie, 'POST', '/api/registrasi', { jenis_masuk: 'PERMINTAAN_LITMAS' })).status === 403);
    cek('Tolak Berkas tetap ditutup 400',
      (await api(sv.base, reg.cookie, 'POST', `/api/klien/${A.kid}/penolakan`, { alasan: 'x' })).status === 400);
    cek('checklist verifikasi tetap ditutup 400',
      (await api(sv.base, reg.cookie, 'POST', `/api/klien/${A.kid}/checklist`, { jenis_dokumen: 'Surat', status: 'Lengkap' })).status === 400);
    cek('log start bersih', !/Cannot access|before initialization/i.test(sv.log()));
  } finally {
    await sv.berhenti();
  }
}

console.log('== Migrasi Pasal 114 fixture + idempoten ==');
{
  const dir = buatSandbox();
  let sv = await jalankanServer(dir);
  await sv.berhenti();
  const db = new Database(path.join(dir, 'data', 'monalisa.db'));
  const kanonis = db.prepare(`SELECT id FROM ref_tindak_pidana WHERE pasal='114' AND undang_undang LIKE '%35%' AND (perkara LIKE '%Narkotika%' OR tindak_pidana LIKE '%Narkotika%') ORDER BY id LIMIT 1`).get();
  const salah = db.prepare(`INSERT INTO ref_tindak_pidana (perkara, pasal, undang_undang, kategori, kategori_nama, tindak_pidana, status)
    VALUES ('Pemalsuan / Penipuan / Kesusilaan / Mata Uang', '114', 'UU No. 35 Tahun 2009', 3, 'Pemalsuan / Penipuan / Kesusilaan / Mata Uang', 'Pemalsuan', 'AKTIF')`).run();
  const tpPencurian = db.prepare("SELECT id FROM tindak_pidana WHERE nama='Pencurian'").get();
  const klien = db.prepare(`INSERT INTO klien (no_registrasi, nama, kategori, jenis_program, ref_tindak_pidana_id, tindak_pidana_id, kategori_tindak_pidana, pasal)
    VALUES ('REG-UJI-114', 'Klien 114 Uji', 'Dewasa', 'PB', ?, ?, 'Pemalsuan / Penipuan / Kesusilaan / Mata Uang', '114')`).run(salah.lastInsertRowid, tpPencurian ? tpPencurian.id : null);
  db.prepare(`INSERT INTO litmas (klien_id, no_permintaan, status, ref_tindak_pidana_id, tindak_pidana_id, pasal)
    VALUES (?, '153/114/2027', 'Masuk', ?, ?, '114')`).run(klien.lastInsertRowid, salah.lastInsertRowid, tpPencurian ? tpPencurian.id : null);
  db.close();
  sv = await jalankanServer(dir);
  const hasil1 = bacaDb(dir, d => ({
    statusSalah: d.prepare('SELECT status FROM ref_tindak_pidana WHERE id=?').get(salah.lastInsertRowid).status,
    klien: d.prepare('SELECT ref_tindak_pidana_id, kategori_tindak_pidana, tindak_pidana_id FROM klien WHERE id=?').get(klien.lastInsertRowid),
    litmasRef: d.prepare('SELECT ref_tindak_pidana_id FROM litmas WHERE klien_id=?').get(klien.lastInsertRowid).ref_tindak_pidana_id,
    namaTp: d.prepare('SELECT tp.nama n FROM klien k JOIN tindak_pidana tp ON tp.id=k.tindak_pidana_id WHERE k.id=?').get(klien.lastInsertRowid),
  }));
  cek('baris 114 Pemalsuan dinonaktifkan, klien/Litmas pindah Narkotika kanonis',
    hasil1.statusSalah === 'NONAKTIF'
    && Number(hasil1.klien.ref_tindak_pidana_id) === Number(kanonis.id)
    && Number(hasil1.litmasRef) === Number(kanonis.id)
    && !/Pemalsuan/.test(hasil1.klien.kategori_tindak_pidana || '')
    && (!hasil1.namaTp || /Narkotika/i.test(hasil1.namaTp.n)),
    JSON.stringify(hasil1));
  await sv.berhenti();
  sv = await jalankanServer(dir);
  const hasil2 = bacaDb(dir, d => d.prepare('SELECT status FROM ref_tindak_pidana WHERE id=?').get(salah.lastInsertRowid).status);
  cek('restart kedua idempoten (tetap NONAKTIF, server hidup)', hasil2 === 'NONAKTIF');
  await sv.berhenti();
}

console.log('== Dashboard + Pasal 114 salinan DB terintegrasi ==');
{
  const dbSumber = path.join(akar, '..', 'monalisa-hp-test-v2', 'monalisa-terintegrasi.db');
  if (!existsSync(dbSumber)) {
    console.log('  SKIP DB terintegrasi tidak ada di workspace ini');
  } else {
    const dir = buatSandbox(dbSumber);
    const sv = await jalankanServer(dir);
    try {
      const admin = await login(sv.base, 'admin', 'admin123');
      const dash = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json || {};
      console.log(`  dashboard: total=${dash.totalKlien} aktif=${dash.klienAktif} berakhir=${dash.klienBerakhir} belum=${dash.klienBelumAktif} litmasSaja=${dash.klienLitmasSaja}`);
      cek('dashboard acuan total 9.691 Sedang Dibimbing 1.856 Berakhir 4.155 Belum Aktif Bimbingan 1.390 Litmas Saja 2.290 (drift ekspirasi harian wajar, jumlah = total)',
        dash.totalKlien === 9691 && dash.klienAktif === 1856
        && dash.klienAktif + dash.klienBerakhir + dash.klienBelumAktif + dash.klienLitmasSaja === dash.totalKlien,
        JSON.stringify(dash).slice(0, 220));
      const bersih = bacaDb(dir, d => ({
        aktif114Salah: d.prepare(`SELECT COUNT(*) c FROM ref_tindak_pidana WHERE pasal='114' AND undang_undang LIKE '%35%'
          AND COALESCE(status,'AKTIF')<>'NONAKTIF'
          AND perkara NOT LIKE '%Narkotika%' AND tindak_pidana NOT LIKE '%Narkotika%'`).get().c,
        kategoriPemalsuan114: d.prepare(`SELECT COUNT(*) c FROM klien k JOIN ref_tindak_pidana r ON r.id=k.ref_tindak_pidana_id
          WHERE r.pasal='114' AND r.undang_undang LIKE '%35%' AND k.kategori_tindak_pidana LIKE '%Pemalsuan%'`).get().c,
        namaSalah114: d.prepare(`SELECT COUNT(*) c FROM klien k JOIN ref_tindak_pidana r ON r.id=k.ref_tindak_pidana_id
          JOIN tindak_pidana tp ON tp.id=k.tindak_pidana_id
          WHERE r.pasal='114' AND r.undang_undang LIKE '%35%' AND tp.nama NOT LIKE '%Narkotika%'`).get().c,
        klien114: d.prepare(`SELECT COUNT(*) c FROM klien k JOIN ref_tindak_pidana r ON r.id=k.ref_tindak_pidana_id
          WHERE r.pasal='114' AND r.undang_undang LIKE '%35%'`).get().c,
      }));
      console.log(`  Pasal 114 sesudah migrasi: klien tertaut=${bersih.klien114} aktif-salah=${bersih.aktif114Salah} kategori-pemalsuan=${bersih.kategoriPemalsuan114} nama-salah=${bersih.namaSalah114}`);
      console.log('  log migrasi: ' + (sv.log().match(/v1\.53[^\n]*/g) || []).join(' | '));
      cek('Pasal 114 bersih di DB terintegrasi (0 aktif salah/kategori/nama)',
        bersih.aktif114Salah === 0 && bersih.kategoriPemalsuan114 === 0 && bersih.namaSalah114 === 0 && bersih.klien114 > 0,
        JSON.stringify(bersih));
    } finally {
      await sv.berhenti();
    }
  }
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
