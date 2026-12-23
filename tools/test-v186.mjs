// Uji v1.86 — Ganti Klien / Batalkan Registrasi salah pilih
// (Fayhsa 17 Des 2026): registrasi belum selesai + belum assign
// layanan bisa dipindah ke klien yang benar (existing/baru,
// penjamin episode ikut pindah, klien salah pilih utuh) atau
// dibatalkan beralasan wajib (status Dibatalkan di list/filter,
// tidak bisa dilanjutkan, data tidak dihapus). Sudah assign/
// selesai ditolak berarahan Ubah Assign/arsip Admin TU. Khusus
// Bagian Registrasi + Admin TU; Kepala/Kasi/Kasubsi lain/PK 403.
// Tanpa Playwright: statis + server sandbox + migrasi DB lama.
// Jalankan dari root salinan uji: node tools/test-v186.mjs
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
const app = readFileSync('public/app.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat
const srv = readFileSync('server.js', 'utf8');
const skema = readFileSync('db/schema.sql', 'utf8');
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const seg = (a, b) => app.slice(app.indexOf(a), app.indexOf(b));

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v3.44';"));
cek('definisi v1.86 di AGENTS.md sesudah v1.85, sebelum Sebelum push',
  agents.indexOf('## Definisi v1.86') > agents.indexOf('## Definisi v1.85')
  && agents.indexOf('## Definisi v1.86') < agents.indexOf('## Sebelum push')
  && agents.includes('Ganti Klien / Batalkan Registrasi'));

console.log('== Statis: tombol + modal + label Dibatalkan ==');
const segRegList = seg('function renderRegistrasiTable()', 'function regStepForTahap');
cek('tombol Ganti Klien + Batalkan di list Registrasi (helper bergerbang)',
  segRegList.includes("regAksiSalahPilihHTML(r, 'list')")
  && app.includes('>Ganti Klien</button>') && app.includes('>Batalkan Registrasi</button>'));
cek('tombol hanya tahap sebelum Layanan + Bagian Registrasi',
  app.includes("['DITERIMA', 'VERIFIKASI_DOKUMEN', 'TERDAFTAR', 'PENJAMIN'].includes(r.tahap)")
  && app.includes('return bisaBagianRegistrasi() && r &&'));
const segDetail = seg('async function renderRegistrasiDetail', '/* ---------- Wizard Registrasi');
cek('tombol yang sama di detail + alasan pembatalan tampil',
  segDetail.includes("regAksiSalahPilihHTML(r, 'detail')")
  && segDetail.includes('alasan_pembatalan') && segDetail.includes('dibatalkan_oleh_nama'));
cek('label/badge/filter Dibatalkan',
  app.includes("DIBATALKAN: 'Dibatalkan'") && app.includes("'DITOLAK', 'DIBATALKAN']")
  && app.includes("counts.DIBATALKAN ? ' • ' + counts.DIBATALKAN + ' dibatalkan'"));
cek('Lanjutkan/Ubah Data tidak tampil untuk Dibatalkan',
  segRegList.includes("!['SELESAI', 'DITOLAK', 'DIBATALKAN'].includes(r.tahap)")
  && segRegList.includes("r.tahap !== 'DIBATALKAN'"));
cek('modal Ganti Klien: picker existing + form klien baru wizard',
  app.includes("klienPickerHTML('gkKlien'") && app.includes('regWizKlienFormHTML(null)')
  && app.includes("'/ganti-klien'"));
cek('modal Batalkan: alasan wajib',
  app.includes('id="batalRegAlasan"') && app.includes("'/batalkan'")
  && app.includes('Alasan pembatalan wajib diisi'));
cek('cek nama lama: penanda detail + pakai lama/tetap baru, tanpa gabung otomatis',
  app.includes('/api/klien/cek-nama-lama') && app.includes('Nama ini pernah ada')
  && app.includes('Pakai klien lama ini') && app.includes('Orang berbeda — tetap buat klien baru')
  && app.includes('Pembimbingan yang lalu') && app.includes('Perkara sebelumnya')
  && app.includes('Jenis bimbingan:') && app.includes('keaktifan_label') && app.includes('pk_nama')
  && srv.includes("app.get('/api/klien/cek-nama-lama', requireAuth, requireRegistrasi()"));
cek('server: endpoint bergerbang Registrasi + batas aman + migrasi',
  srv.includes("app.post('/api/registrasi/:id/ganti-klien', requireAuth, requireRegistrasi('registrasi', 'ubah')")
  && srv.includes("app.post('/api/registrasi/:id/batalkan', requireAuth, requireRegistrasi('registrasi', 'ubah')")
  && srv.includes('function galatBelumSelesaiV186') && srv.includes('function migrateV186()')
  && skema.includes('alasan_pembatalan TEXT'));

// ---------- server sandbox ----------
console.log('== Server sandbox: ganti klien + batalkan + gerbang ==');
const akar = process.cwd();
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v186-'));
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
  const port = 33186 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v186', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
let sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  const kasubsiReg = await login(sv.base, 'kasubsi_reg', 'reg123');
  const kepala = await login(sv.base, 'kepala', 'kepala123');
  const kasi = await login(sv.base, 'kasi_bkd', 'kasi123');
  const fay = await login(sv.base, 'fayhsa', 'fayhsa123');
  await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'kasubsi_bim186', password: 'uji12345', nama: 'Kasubsi Bimkemas 186',
      peran: 'KASUBSI_BIMKEMAS', seksi: 'BKD', nip: '199001012020012186' });
  const kasubsiBim = await login(sv.base, 'kasubsi_bim186', 'uji12345');
  await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'operator186', password: 'uji12345', nama: 'Operator Registrasi 186',
      peran: 'PK', seksi: 'BKD', nip: '199001012020012187', jabatan_fungsional: 'PK_PERTAMA' });
  const operator = await login(sv.base, 'operator186', 'uji12345');
  const fungsiRows = ((await api(sv.base, admin.cookie, 'GET', '/api/fungsi')).json || {}).fungsi || [];
  const opId = (fungsiRows.find(f => f.kode === 'OPERATOR_REGISTRASI') || {}).id;
  await api(sv.base, admin.cookie, 'POST', `/api/users/${operator.id}/fungsi`, { fungsi_id: opId });
  cek('login semua peran uji', admin.ok && kasubsiReg.ok && kepala.ok && kasi.ok && fay.ok && kasubsiBim.ok && operator.ok);

  // Fixture screenshot Fayhsa: registrasi tahap Penjamin terikat
  // klien SALAH pilih + penjamin episode ini sudah terisi.
  const reg1 = (await api(sv.base, kasubsiReg.cookie, 'POST', '/api/registrasi',
    { jenis_masuk: 'PERMINTAAN_LITMAS', tgl_diterima: '2026-12-17', pemohon: 'Lapas Contoh 186', petugas_penerima: 'Kasubsi Registrasi' })).json;
  const kSalah = (await api(sv.base, kasubsiReg.cookie, 'POST', '/api/klien',
    { nama: 'Klien Salah Pilih 186', kategori: 'Dewasa', registrasi_id: reg1.id })).json;
  const pj1 = (await api(sv.base, kasubsiReg.cookie, 'POST', `/api/klien/${kSalah.id}/penjamin`,
    { nama: 'Penjamin Episode 186', hubungan: 'Istri', no_telp: '08130000186' })).json;
  const kBenar = (await api(sv.base, kasubsiReg.cookie, 'POST', '/api/klien',
    { nama: 'Klien Benar 186', kategori: 'Dewasa' })).json;
  const detAwal = (await api(sv.base, admin.cookie, 'GET', `/api/registrasi/${reg1.id}`)).json;
  cek('fixture tahap Penjamin terikat klien salah pilih',
    detAwal.tahap === 'PENJAMIN' && Number(detAwal.klien_id) === Number(kSalah.id),
    JSON.stringify({ tahap: detAwal.tahap, klien: detAwal.klien_id }));

  // Gerbang peran: Kepala/Kasi/Kasubsi lain/PK biasa 403 dua-duanya.
  for (const [nama, u] of [['Kepala', kepala], ['Kasi', kasi], ['Kasubsi Bimkemas', kasubsiBim], ['PK biasa', fay]]) {
    const g = await api(sv.base, u.cookie, 'POST', `/api/registrasi/${reg1.id}/ganti-klien`, { klien_id: kBenar.id });
    cek(`${nama} ditolak Ganti Klien (403)`, g.status === 403, `status=${g.status}`);
    const btl = await api(sv.base, u.cookie, 'POST', `/api/registrasi/${reg1.id}/batalkan`, { alasan: 'uji' });
    cek(`${nama} ditolak Batalkan Registrasi (403)`, btl.status === 403, `status=${btl.status}`);
  }

  // Ganti ke klien existing: penjamin episode ikut, data penyerahan tetap.
  const ganti = await api(sv.base, kasubsiReg.cookie, 'POST', `/api/registrasi/${reg1.id}/ganti-klien`,
    { klien_id: kBenar.id, alasan: 'Salah pilih klien saat registrasi layanan' });
  cek('Ganti Klien existing berhasil', ganti.ok && Number(ganti.json.klien_baru.id) === Number(kBenar.id),
    JSON.stringify(ganti.json).slice(0, 250));
  cek('penjamin episode ikut pindah dilaporkan',
    (ganti.json.penjamin_dipindah || []).includes('Penjamin Episode 186'), JSON.stringify(ganti.json.penjamin_dipindah));
  const det1 = (await api(sv.base, admin.cookie, 'GET', `/api/registrasi/${reg1.id}`)).json;
  cek('registrasi kini klien benar, tahap tetap Penjamin, penyerahan mengikuti',
    Number(det1.klien_id) === Number(kBenar.id) && det1.tahap === 'PENJAMIN'
    && det1.pemohon === 'Lapas Contoh 186'
    && (det1.klien.penjamin || []).some(p => p.nama === 'Penjamin Episode 186' && p.status === 'Aktif'),
    JSON.stringify({ k: det1.klien_id, t: det1.tahap, p: det1.pemohon }));
  const detSalah = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${kSalah.id}`)).json;
  cek('klien salah pilih utuh, lepas dari registrasi, penjamin episode tidak tertinggal',
    detSalah.nama === 'Klien Salah Pilih 186' && !detSalah.arsip_pada
    && !(detSalah.penjamin || []).some(p => p.nama === 'Penjamin Episode 186')
    && !(detSalah.registrasi_terkait || []).some(r => Number(r.id) === Number(reg1.id)),
    JSON.stringify({ pj: (detSalah.penjamin || []).length }));

  // Ganti ke klien baru lewat form Data Klien.
  const reg2 = (await api(sv.base, kasubsiReg.cookie, 'POST', '/api/registrasi',
    { jenis_masuk: 'PERMINTAAN_LITMAS', tgl_diterima: '2026-12-17', pemohon: 'Rutan Contoh 186' })).json;
  await api(sv.base, kasubsiReg.cookie, 'PUT', `/api/registrasi/${reg2.id}`, { klien_id: kSalah.id });
  const gantiBaru = await api(sv.base, operator.cookie, 'POST', `/api/registrasi/${reg2.id}/ganti-klien`,
    { klien: { nama: 'Klien Baru Benar 186', kategori: 'Dewasa', nik: '3173010101900186' }, alasan: 'Salah pilih' });
  cek('Operator Registrasi Ganti Klien ke klien baru berhasil + nomor resmi',
    gantiBaru.ok && gantiBaru.json.klien_baru.nama === 'Klien Baru Benar 186'
    && /^\d{4}\/DW\//.test(gantiBaru.json.klien_baru.no_registrasi || ''),
    JSON.stringify(gantiBaru.json).slice(0, 250));
  const sama = await api(sv.base, kasubsiReg.cookie, 'POST', `/api/registrasi/${reg2.id}/ganti-klien`,
    { klien_id: gantiBaru.json.klien_baru.id });
  cek('ganti ke klien yang sama ditolak 400', sama.status === 400, `status=${sama.status}`);

  // Penjamin lama yang hanya dipilih ulang TIDAK ikut pindah.
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const kLama = db.prepare(`INSERT INTO klien (nama,kategori,no_registrasi,jenis_program,status,kode_buku,no_urut_buku)
    VALUES ('Klien Lama 186','Dewasa','1186/DW/XII/2026','PB','Litmas','DEWASA',1186)`).run().lastInsertRowid;
  const pjLama = db.prepare(`INSERT INTO penjamin (klien_id,nama,hubungan,status,tgl_daftar,created_at)
    VALUES (?,'Penjamin Lama 186','Ibu','Aktif','2020-01-01','2020-01-01 08:00:00')`).run(kLama).lastInsertRowid;
  const reg3 = db.prepare(`INSERT INTO registrasi (jenis_masuk,tgl_diterima,pemohon,tahap,klien_id)
    VALUES ('PERMINTAAN_LITMAS','2026-12-17','Lapas Contoh 186','PENJAMIN',?)`).run(kLama).lastInsertRowid;
  // Sudah assign + sudah selesai: batas aman menolak berarahan.
  const kedId = db.prepare(`INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,tgl_mulai,status)
    VALUES (?,'PASCA_AJUDIKASI','Litmas PB','PB','2026-12-17','Aktif')`).run(kBenar.id).lastInsertRowid;
  const regAssign = db.prepare(`INSERT INTO registrasi (jenis_masuk,tgl_diterima,pemohon,tahap,klien_id,kedudukan_id)
    VALUES ('PERMINTAAN_LITMAS','2026-12-17','Lapas Contoh 186','LAYANAN',?,?)`).run(kBenar.id, kedId).lastInsertRowid;
  const regSelesai = db.prepare(`INSERT INTO registrasi (jenis_masuk,tgl_diterima,pemohon,tahap,klien_id)
    VALUES ('PERMINTAAN_LITMAS','2026-12-17','Lapas Contoh 186','SELESAI',?)`).run(kBenar.id).lastInsertRowid;
  const jmlTugasAwal = db.prepare('SELECT COUNT(*) c FROM tugas_pk').get().c;
  db.close();
  const gantiLama = await api(sv.base, kasubsiReg.cookie, 'POST', `/api/registrasi/${reg3}/ganti-klien`, { klien_id: kBenar.id });
  cek('ganti klien penjamin-lama berhasil, penjamin lama tidak dilaporkan pindah',
    gantiLama.ok && (gantiLama.json.penjamin_dipindah || []).length === 0, JSON.stringify(gantiLama.json).slice(0, 200));
  const dbCek = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const pjLamaRow = dbCek.prepare('SELECT * FROM penjamin WHERE id=?').get(pjLama);
  cek('penjamin lama tetap milik klien lama + tetap Aktif',
    Number(pjLamaRow.klien_id) === Number(kLama) && pjLamaRow.status === 'Aktif');
  const alur1 = dbCek.prepare('SELECT * FROM alur_kasus WHERE registrasi_id=? ORDER BY id DESC LIMIT 1').get(reg1.id);
  cek('alur episode sama terikat ulang ke klien benar (bukan alur baru)',
    alur1 && Number(alur1.klien_id) === Number(kBenar.id), JSON.stringify(alur1).slice(0, 150));
  const evGanti = dbCek.prepare("SELECT COUNT(*) c FROM alur_event WHERE jenis='GANTI_KLIEN'").get().c;
  const aktGanti = dbCek.prepare("SELECT COUNT(*) c FROM aktivitas WHERE aksi='Klien registrasi diganti (salah pilih)'").get().c;
  cek('event alur + aktivitas kedua klien tercatat', evGanti >= 1 && aktGanti >= 2, `ev=${evGanti} akt=${aktGanti}`);
  cek('tidak ada tugas lahir dari Ganti Klien',
    dbCek.prepare('SELECT COUNT(*) c FROM tugas_pk').get().c === jmlTugasAwal);
  dbCek.close();

  for (const [nama, rid] of [['sudah assign layanan', regAssign], ['sudah SELESAI', regSelesai]]) {
    const g = await api(sv.base, kasubsiReg.cookie, 'POST', `/api/registrasi/${rid}/ganti-klien`, { klien_id: kSalah.id });
    cek(`Ganti Klien registrasi ${nama} ditolak 409 berarahan arsip/Ubah Assign`,
      g.status === 409 && /Arsip|Ubah Assign/.test(g.json.error || ''), `status=${g.status} ${g.json && g.json.error}`);
    const btl = await api(sv.base, kasubsiReg.cookie, 'POST', `/api/registrasi/${rid}/batalkan`, { alasan: 'uji' });
    cek(`Batalkan registrasi ${nama} ditolak 409 berarahan`,
      btl.status === 409 && /Arsip|Ubah Assign/.test(btl.json.error || ''), `status=${btl.status} ${btl.json && btl.json.error}`);
  }

  // Batalkan: alasan wajib, status Dibatalkan, tidak bisa dilanjutkan.
  const reg4 = (await api(sv.base, kasubsiReg.cookie, 'POST', '/api/registrasi',
    { jenis_masuk: 'PERMINTAAN_LITMAS', tgl_diterima: '2026-12-17', pemohon: 'Lapas Contoh 186' })).json;
  await api(sv.base, kasubsiReg.cookie, 'PUT', `/api/registrasi/${reg4.id}`, { klien_id: kSalah.id });
  await api(sv.base, kasubsiReg.cookie, 'POST', `/api/klien/${kSalah.id}/penjamin`,
    { nama: 'Penjamin Batal 186', hubungan: 'Ayah', no_telp: '08130000187' });
  const tanpaAlasan = await api(sv.base, kasubsiReg.cookie, 'POST', `/api/registrasi/${reg4.id}/batalkan`, {});
  cek('batalkan tanpa alasan ditolak 400', tanpaAlasan.status === 400, `status=${tanpaAlasan.status}`);
  const batal = await api(sv.base, admin.cookie, 'POST', `/api/registrasi/${reg4.id}/batalkan`,
    { alasan: 'Salah pilih klien, registrasi dibuat ulang' });
  cek('Admin TU Batalkan Registrasi berhasil', batal.ok && batal.json.tahap === 'DIBATALKAN',
    JSON.stringify(batal.json).slice(0, 200));
  const listBatal = (await api(sv.base, admin.cookie, 'GET', '/api/registrasi?tahap=DIBATALKAN')).json;
  const rowsBatal = listBatal.rows || listBatal.data || listBatal;
  cek('Dibatalkan tampil di list + filter tahap',
    Array.isArray(rowsBatal) && rowsBatal.some(r => Number(r.id) === Number(reg4.id) && r.tahap === 'DIBATALKAN'),
    JSON.stringify(rowsBatal).slice(0, 200));
  const detBatal = (await api(sv.base, admin.cookie, 'GET', `/api/registrasi/${reg4.id}`)).json;
  cek('detail Dibatalkan: alasan + pembatal tercatat, klien/penjamin utuh',
    detBatal.tahap === 'DIBATALKAN' && detBatal.alasan_pembatalan.includes('Salah pilih')
    && !!detBatal.dibatalkan_oleh_nama && detBatal.klien
    && (detBatal.klien.penjamin || []).some(p => p.nama === 'Penjamin Batal 186'),
    JSON.stringify({ t: detBatal.tahap, a: detBatal.alasan_pembatalan, oleh: detBatal.dibatalkan_oleh_nama }));
  for (const [nama, method, url, body] of [
    ['PUT registrasi', 'PUT', `/api/registrasi/${reg4.id}`, { pemohon: 'Lain' }],
    ['PUT tahap', 'PUT', `/api/registrasi/${reg4.id}/tahap`, { tahap: 'PENJAMIN' }],
    ['selesaikan wizard', 'POST', `/api/registrasi/${reg4.id}/selesaikan-wizard`, { penunjukan: { pk_id: fay.id, jenis_tugas: 'Litmas' } }],
    ['assign layanan', 'POST', `/api/klien/${kSalah.id}/layanan`, { jenis_layanan: 'Litmas PB', tgl_mulai: '2026-12-17', pemohon: 'Lapas Contoh 186', registrasi_id: reg4.id }],
    ['ganti klien sesudah batal', 'POST', `/api/registrasi/${reg4.id}/ganti-klien`, { klien_id: kBenar.id }],
    ['batalkan lagi', 'POST', `/api/registrasi/${reg4.id}/batalkan`, { alasan: 'lagi' }],
  ]) {
    const r = await api(sv.base, kasubsiReg.cookie, method, url, body);
    cek(`registrasi Dibatalkan tidak bisa dilanjutkan: ${nama} 409`, r.status === 409,
      `status=${r.status} ${r.json && r.json.error}`);
  }
  const dash = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json;
  cek('antrean Beranda tidak menghitung Dibatalkan',
    !(dash.antreanRegistrasi || []).some(x => x.tahap === 'DIBATALKAN'),
    JSON.stringify(dash.antreanRegistrasi));

  // Cek nama klien lama (tambahan Fayhsa): sama/mirip + detail
  // kasus/perkara sebelumnya + tanggal pembimbingan lalu.
  const dbNama = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const kNamaLama = dbNama.prepare(`INSERT INTO klien (nama,kategori,no_registrasi,jenis_program,status,kode_buku,no_urut_buku,tgl_lahir,residivis,perkara_utama,pasal,uu,pk_id)
    VALUES ('Budi Santoso Lama 186','Dewasa','2186/DW/XII/2024','PB','Selesai','DEWASA',2186,'1990-01-01',1,'Pencurian dengan pemberatan','363','KUHP',?)`).run(fay.id).lastInsertRowid;
  dbNama.prepare(`INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,tgl_mulai,tgl_akhir,status,pk_id)
    VALUES (?,'PASCA_AJUDIKASI','Pembimbingan PB','PB','2024-02-01','2025-02-01','Selesai',?)`).run(kNamaLama, fay.id);
  dbNama.prepare(`INSERT INTO litmas (klien_id,jenis_litmas,no_permintaan,tgl_permintaan,status)
    VALUES (?,'PB','101/Lit.PB/05/I/2024','2024-01-05','Selesai')`).run(kNamaLama);
  const kArsipNama = dbNama.prepare(`INSERT INTO klien (nama,kategori,no_registrasi,jenis_program,status,kode_buku,no_urut_buku,arsip_pada)
    VALUES ('Budi Santoso Lama 186','Dewasa','3186/DW/XII/2024','PB','Selesai','DEWASA',3186,datetime('now','localtime'))`).run().lastInsertRowid;
  dbNama.close();
  for (const [nama, u] of [['Kepala', kepala], ['Kasi', kasi], ['Kasubsi Bimkemas', kasubsiBim], ['PK biasa', fay]]) {
    const r = await api(sv.base, u.cookie, 'GET', '/api/klien/cek-nama-lama?q=' + encodeURIComponent('Budi Santoso Lama 186'));
    cek(`${nama} ditolak cek nama lama berdetail (403)`, r.status === 403, `status=${r.status}`);
  }
  const cekSama = (await api(sv.base, kasubsiReg.cookie, 'GET',
    '/api/klien/cek-nama-lama?q=' + encodeURIComponent('Budi Santoso Lama 186'))).json;
  const kand = (cekSama.kandidat || []).find(k => Number(k.id) === Number(kNamaLama));
  cek('nama sama persis terdeteksi + penanda residivis/perkara/kasus/pembimbingan lalu',
    !!kand && kand.sama_persis === true && kand.residivis === 1
    && kand.perkara_sebelumnya.perkara_utama === 'Pencurian dengan pemberatan'
    && kand.perkara_sebelumnya.pasal === '363'
    && (kand.kasus_sebelumnya || []).some(x => x.program === 'PB' && x.tgl_mulai === '2024-02-01')
    && (kand.litmas_sebelumnya || []).some(x => x.no_permintaan === '101/Lit.PB/05/I/2024')
    && kand.pembimbingan_lalu && kand.pembimbingan_lalu.tgl_mulai === '2024-02-01'
    && kand.pembimbingan_lalu.tgl_akhir === '2025-02-01',
    JSON.stringify(kand).slice(0, 300));
  cek('penanda sekalian status klien + PK siapa + jenis bimbingan/program',
    kand.status_klien === 'Selesai' && !!kand.keaktifan_label
    && !!kand.pk_nama && kand.pembimbingan_lalu.pk_nama === kand.pk_nama
    && kand.jenis_bimbingan && kand.jenis_bimbingan.jenis === 'Pembimbingan PB'
    && kand.jenis_bimbingan.program === 'PB'
    && (kand.kasus_sebelumnya || []).some(x => x.pk_nama === kand.pk_nama),
    JSON.stringify({ s: kand.status_klien, l: kand.keaktifan_label, pk: kand.pk_nama, jb: kand.jenis_bimbingan }));
  cek('klien terarsip tidak ikut ditandai',
    !(cekSama.kandidat || []).some(k => Number(k.id) === Number(kArsipNama)));
  const cekMirip = (await api(sv.base, operator.cookie, 'GET',
    '/api/klien/cek-nama-lama?q=' + encodeURIComponent('Budi Santosa Lama 186'))).json;
  cek('Operator Registrasi: nama mirip (typo) tetap terdeteksi',
    (cekMirip.kandidat || []).some(k => Number(k.id) === Number(kNamaLama)),
    JSON.stringify(cekMirip.kandidat).slice(0, 200));
  const cekAdmin = (await api(sv.base, admin.cookie, 'GET',
    '/api/klien/cek-nama-lama?q=' + encodeURIComponent('Budi Santoso Lama 186'))).json;
  cek('Admin TU boleh cek nama lama', (cekAdmin.kandidat || []).length >= 1);
  const cekKosong = (await api(sv.base, kasubsiReg.cookie, 'GET',
    '/api/klien/cek-nama-lama?q=' + encodeURIComponent('Zzzqqq Tidakada'))).json;
  cek('nama belum pernah ada: kandidat kosong (buat baru jalan terus)',
    (cekKosong.kandidat || []).length === 0, JSON.stringify(cekKosong));

  // Migrasi DB lama: kolom pembatalan dihapus -> restart -> kembali,
  // baris lama utuh (pola upgrade DB lama, bukan DB fresh saja).
  await sv.berhenti();
  const dbLama = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const jmlReg = dbLama.prepare('SELECT COUNT(*) c FROM registrasi').get().c;
  for (const kolom of ['dibatalkan_pada', 'dibatalkan_oleh', 'alasan_pembatalan']) {
    dbLama.exec(`ALTER TABLE registrasi DROP COLUMN ${kolom}`);
  }
  dbLama.close();
  sv = await jalankanServer(dir);
  const admin2 = await login(sv.base, 'admin', 'admin123');
  const listSesudah = (await api(sv.base, admin2.cookie, 'GET', '/api/registrasi')).json;
  const rowsSesudah = listSesudah.rows || listSesudah.data || listSesudah;
  const dbBaru = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const cols = dbBaru.prepare('PRAGMA table_info(registrasi)').all().map(c => c.name);
  cek('migrasi v1.86 di DB lama: kolom kembali, baris registrasi utuh',
    ['dibatalkan_pada', 'dibatalkan_oleh', 'alasan_pembatalan'].every(k => cols.includes(k))
    && dbBaru.prepare('SELECT COUNT(*) c FROM registrasi').get().c === jmlReg
    && Array.isArray(rowsSesudah) && rowsSesudah.length > 0,
    `cols=${cols.filter(c => c.includes('batal')).join(',')}`);
  dbBaru.close();
} finally {
  await sv.berhenti();
}
console.log(`\nHasil v1.86: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
