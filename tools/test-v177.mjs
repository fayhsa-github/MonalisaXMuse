// Uji v1.77 — Klasifikasi folder upload + peserta Sidang TPP
// otomatis dari registrasi (Fayhsa 16 Des 2026:
// "folder upload di klasifikasikan ya").
// Struktur: uploads/klien/<klien_id>/<slug-jenis>/<berkas> untuk
// semua baris dokumen, uploads/pengguna/<user_id>/foto-profil/
// untuk foto profil; unggahan lewat uploads/_sementara lalu
// dipindah sesudah validasi. Berkas lama di akar uploads/ tidak
// dipindah dan path lamanya tetap terbaca. Tanpa Playwright.
// Jalankan dari root salinan uji: node tools/test-v177.mjs
import { readFileSync, writeFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync, readdirSync } from 'node:fs';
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
const gitignore = readFileSync('.gitignore', 'utf8');

console.log('== Sintaks + versi + definisi ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.08';"));
cek('definisi v1.77 di AGENTS.md sesudah v1.76, sebelum Sebelum push',
  agents.indexOf('## Definisi v1.77') > agents.indexOf('## Definisi v1.76')
  && agents.indexOf('## Definisi v1.77') < agents.indexOf('## Sebelum push')
  && agents.includes('Klasifikasi Folder Upload'));

console.log('== Statis: satu resolver + semua pintu terklasifikasi ==');
cek('resolver anti-traversal + folder sementara + pindah klasifikasi ada',
  srv.includes('function pathUploadsAmanV177') && srv.includes('FOLDER_SEMENTARA_V177')
  && srv.includes('function pindahKeKlasifikasiV177') && srv.includes('function folderKlienV177')
  && srv.includes('function folderPenggunaV177'));
cek('semua multer disk masuk _sementara (6 pintu), tidak ada destination akar uploads',
  (srv.match(/destination: \(req, file, cb\) => cb\(null, FOLDER_SEMENTARA_V177\)/g) || []).length === 6
  && !srv.includes("destination: (req, file, cb) => cb(null, path.join(__dirname, 'uploads'))"));
cek('tidak ada baca/hapus uploads mentah tersisa (basename/nama_file langsung)',
  !srv.includes("path.join(__dirname, 'uploads', path.basename")
  && !srv.includes("path.join(__dirname, 'uploads', d.nama_file)")
  && !srv.includes("path.join(__dirname, 'uploads', dLama.nama_file)"));
const JENIS_KE_SLUG = {
  'Surat Permintaan Litmas': 'surat-permintaan-litmas', 'Putusan Pengadilan': 'putusan-pengadilan',
  'KTP': 'ktp', 'Surat Penjamin': 'surat-penjamin', 'Foto Klien (3 posisi)': 'foto-klien',
  'Sidik Jari (Daktiloskopi)': 'sidik-jari', 'Dokumen Penerimaan Klien': 'dokumen-penerimaan-klien',
  'Dokumen Lain': 'dokumen-lain', 'Surat Tugas Bertandatangan': 'surat-tugas-bertandatangan',
  'Foto Bukti Pelaksanaan': 'foto-bukti-pelaksanaan', 'Sprint Bertandatangan': 'sprint-bertandatangan',
  'Surat Tugas Srikandi': 'surat-tugas-srikandi', 'Sprint Litmas': 'sprint-litmas',
  'Laporan Hasil Sidang TPP (Srikandi)': 'laporan-sidang-tpp-srikandi',
  'Bukti Pelaksanaan': 'bukti-pelaksanaan', 'Laporan Litmas Draft': 'laporan-litmas-draft',
  'Dokumen Usulan': 'dokumen-usulan',
};
cek('slug untuk semua 17 jenis referensi tertutup v1.53',
  Object.entries(JENIS_KE_SLUG).every(([j, slug]) => srv.includes(`'${j}': '${slug}'`)));
cek('impor CSV tetap memory (tidak menulis berkas upload)',
  srv.includes('uploadCSV = multer') && srv.includes('multer.memoryStorage()'));
cek('peserta sidang: helper registrasi server + form baca-saja, submit tanpa jenis/asal',
  srv.includes('function dataRegistrasiPesertaSidangV177')
  && srv.includes('function formPesertaSidangV177')
  && (srv.match(/formPesertaSidangV177\(b, l\)/g) || []).length === 4
  && app.includes('id="ajkJenisUsulan" readonly') && app.includes('id="ajkAsal" readonly')
  && app.includes('id="dsJenisUsulan"') && app.includes('readonly>')
  && !app.includes("jenis_usulan: $('#ajkJenisUsulan')")
  && !app.includes("asal_permohonan: $('#dsAsal')")
  && app.includes('(otomatis dari registrasi)'));
cek('kirim Srikandi satu pintu Tugas Saya; menu Sidang TPP tanpa status Srikandi (v1.78)',
  app.includes('openKirimSrikandiModal') && app.includes('✉ Kirim Srikandi')
  && !app.includes('Status Pengiriman Srikandi')
  && !app.includes('finalisasiCardHTML') && !app.includes('finalisasiCell')
  && !app.includes('Mulai Pengiriman Srikandi')
  && !app.includes('finPeserta') && !app.includes('uploadFinalisasiPdf')
  && srv.includes('pengiriman_srikandi') && srv.includes('boleh_kirim'));
cek('status Selesai hanya sesudah upload laporan final + aksi berikutnya Tugas Saya',
  srv.includes('laporanFinalTeruploadV177') && srv.includes('statusLitmasTurunanV177')
  && srv.includes('aksi_berikutnya') && app.includes('Berikutnya:')
  && app.includes('Langkah berikutnya'));
cek('hasil sidang per peserta + Submit Keputusan Operator di menu Sidang',
  app.includes('<th>Hasil Sidang</th>') && app.includes('Belum diputus')
  && app.includes('Submit Keputusan') && app.includes('Ubah Keputusan')
  && app.includes('PK penulis tidak mencatat keputusan kliennya sendiri'));
cek('.gitignore uploads tetap: uploads/* + pengecualian .gitkeep',
  gitignore.includes('uploads/*') && gitignore.includes('!uploads/.gitkeep'));
{ // uploads/* menutup subfolder klasifikasi juga (git sungguhan)
  const dirGit = mkdtempSync(path.join(tmpdir(), 'monalisa-v177-git-'));
  execFileSync('git', ['init', '-q'], { cwd: dirGit });
  writeFileSync(path.join(dirGit, '.gitignore'), gitignore);
  mkdirSync(path.join(dirGit, 'uploads', 'klien', '1', 'ktp'), { recursive: true });
  writeFileSync(path.join(dirGit, 'uploads', 'klien', '1', 'ktp', 'x.pdf'), 'x');
  writeFileSync(path.join(dirGit, 'uploads', '.gitkeep'), '');
  const abaikan = (f) => { try { execFileSync('git', ['check-ignore', '-q', f], { cwd: dirGit }); return true; } catch { return false; } };
  cek('git mengabaikan berkas di subfolder klasifikasi, .gitkeep tidak',
    abaikan('uploads/klien/1/ktp/x.pdf') && !abaikan('uploads/.gitkeep'));
}

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v177-'));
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
let portBerikut = 33177 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v177', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
  return { base, log: () => keluaran, async berhenti() {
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
  const cookie = (r.headers.get('set-cookie') || '').split(';')[0];
  return { ok: r.ok, status: r.status, cookie, body: await r.json().catch(() => ({})) };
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
async function unggah(base, cookie, url, berkas, fieldTambah = {}) {
  const fd = new FormData();
  for (const [field, data, type, nama] of berkas)
    fd.append(field, new Blob([data], { type }), nama);
  for (const [k, v] of Object.entries(fieldTambah)) fd.append(k, String(v));
  const r = await fetch(base + url, { method: 'POST', headers: { Cookie: cookie }, body: fd });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}
const JPG = Buffer.from([0xFF,0xD8,0xFF,0xE0,0,16,74,70,73,70,0,1,1,0,0,1,0,1,0,0,0xFF,0xDB,0,67,0,8,6,6,7,6,5,8,7,7,7,9,9,8,10,12,20,13,12,11,11,12,25,18,19,15,20,29,26,31,30,29,26,28,28,32,44,39,41,39,37,38,41,40,59,52,53,52,52,52,53,55,61,62,62,62,62,62,62,62,62,62,0xFF,0xC0,0,11,8,0,1,0,1,1,1,0x11,0,0xFF,0xC4,0,31,0,0,1,5,1,1,1,1,1,1,0,0,0,0,0,0,0,0,1,2,3,4,5,6,7,8,9,10,11,0xFF,0xDA,0,8,1,1,0,0,63,0,0xFB,0xD2,0x8A,0x28,3,0xFF,0xD9]);
const PDF = (t) => Buffer.from('%PDF-1.4 ' + t);

const dir = buatSandbox();
const dbPath = path.join(dir, 'data', 'monalisa.db');
const bukaDb = () => new DatabaseSync(dbPath);
const dokRow = (id) => { const d = bukaDb(); const r = d.prepare('SELECT * FROM dokumen WHERE id=?').get(id); d.close(); return r; };
const semuaBerkas = () => readdirSync(path.join(dir, 'uploads'), { recursive: true }).map(String);
const sementaraKosong = () => {
  const f = path.join(dir, 'uploads', '_sementara');
  return !existsSync(f) || readdirSync(f).length === 0;
};
function cekKlasifikasi(nama, row, klienId, slug) {
  const pola = new RegExp(`^klien/${klienId}/${slug}/[^/]+$`);
  cek(nama, !!row && pola.test(row.nama_file)
    && existsSync(path.join(dir, 'uploads', ...row.nama_file.split('/'))),
    row ? row.nama_file : 'baris tidak ada');
}

const sv = await jalankanServer(dir);
try {
  const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
  const fay = await login(sv.base, 'fayhsa', 'fayhsa123');
  const admin = await login(sv.base, 'admin', 'admin123');
  const kepala = await login(sv.base, 'kepala', 'kepala123');
  cek('login registrasi + penulis + admin + kepala', reg.ok && fay.ok && admin.ok && kepala.ok);
  await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'pemeriksa177', password: 'uji12345', nama: 'Pemeriksa Anev 177',
      peran: 'PK', seksi: 'BKD', nip: '199001012020012177', jabatan_fungsional: 'PK_MUDA' });
  await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'pklain177', password: 'uji12345', nama: 'PK Lain 177',
      peran: 'PK', seksi: 'BKD', nip: '199001012020012178', jabatan_fungsional: 'PK_MUDA' });
  const pemeriksa = await login(sv.base, 'pemeriksa177', 'uji12345');
  const pkLain = await login(sv.base, 'pklain177', 'uji12345');
  cek('login pemeriksa + PK lain', pemeriksa.ok && pkLain.ok);

  console.log('== Dokumen usulan + assign + tugas ==');
  const k = await api(sv.base, reg.cookie, 'POST', '/api/klien',
    { nama: 'Klien Uji 177', kategori: 'Dewasa', jenis_program: 'PB' });
  const klienId = k.json.id;
  const rg = await api(sv.base, reg.cookie, 'POST', '/api/registrasi',
    { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Uji 177' });
  await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${rg.json.id}`, { klien_id: klienId });
  let up = await unggah(sv.base, reg.cookie, `/api/klien/${klienId}/dokumen-usulan`,
    [['file', PDF('usulan 177'), 'application/pdf', 'usulan-177.pdf']]);
  cek('unggah dokumen usulan sukses', up.ok, up.teks.slice(0, 200));
  cekKlasifikasi('dokumen usulan -> klien/<id>/dokumen-usulan/', dokRow(up.json.id), klienId, 'dokumen-usulan');
  const assign = await api(sv.base, reg.cookie, 'POST', `/api/klien/${klienId}/layanan`,
    { registrasi_id: rg.json.id, jenis_layanan: 'Litmas PB', program: 'PB',
      jenis_penyerahan: 'LITMAS', pemohon: 'Lapas Uji 177',
      tgl_permintaan: '2026-06-04', tgl_diterima: '2026-06-04', tgl_mulai: '2026-06-04',
      no_permintaan: '1771/Lit.PB/04/VI/2026', dokumen_usulan_id: up.json.id });
  cek('assign Litmas PB', assign.ok, assign.teks.slice(0, 200));
  const litmasId = assign.json.litmas_id;
  const tugas = await api(sv.base, reg.cookie, 'POST', '/api/tugas',
    { pk_id: fay.id, klien_id: klienId, registrasi_id: rg.json.id, litmas_id: litmasId,
      jenis_tugas: 'Litmas PB' });
  cek('penunjukan PK penulis', tugas.ok, tugas.teks.slice(0, 200));
  const besok = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  await api(sv.base, fay.cookie, 'PUT', `/api/tugas/${tugas.json.id}`,
    { status: 'DIPROSES', rencana_tanggal_pelaksanaan: besok });

  // v1.77 — cek konsisten Tugas Saya/Litmas/Monitoring/Alur +
  // aksi berikutnya di tiap tahap: belum Selesai sebelum upload
  // laporan final Srikandi, Selesai sesudahnya.
  async function cekTahap177(nama, aksiKode, selesai) {
    const tg = await api(sv.base, fay.cookie, 'GET', '/api/tugas');
    const row = (tg.json.rows || tg.json).find(t => Number(t.litmas_id) === Number(litmasId));
    const lm = await api(sv.base, fay.cookie, 'GET', `/api/litmas/${litmasId}`);
    const al = await api(sv.base, admin.cookie, 'GET', '/api/alur?terdaftar=1');
    const alurRow = (al.json.rows || al.json).find(a => Number(a.litmas_id) === Number(litmasId));
    const mon = await api(sv.base, admin.cookie, 'GET', '/api/monitoring');
    const lay = ((mon.json.layanan && mon.json.layanan.daftar) || [])
      .find(d => Number(d.litmas_id) === Number(litmasId));
    const pel = row && row.pelaksanaan;
    const ok = !!row && !!pel && pel.aksi_berikutnya && pel.aksi_berikutnya.kode === aksiKode
      && (selesai
        ? row.status === 'SELESAI' && row.litmas_status === 'Selesai'
          && lm.json.status_tampilan === 'Selesai'
          && alurRow && alurRow.status === 'SELESAI' && alurRow.tahap_monitoring === 'SELESAI'
          && lay && lay.status_layanan === 'Selesai'
        : row.status !== 'SELESAI' && row.litmas_status !== 'Selesai'
          && lm.json.status_tampilan !== 'Selesai'
          && alurRow && alurRow.status !== 'SELESAI' && alurRow.tahap_monitoring !== 'SELESAI'
          && lay && lay.status_layanan !== 'Selesai');
    cek(nama, ok, JSON.stringify({ tugas: row && row.status, litmas: row && row.litmas_status,
      tampilan: lm.json.status_tampilan, aksi: pel && pel.aksi_berikutnya,
      alur: alurRow && [alurRow.status, alurRow.tahap, alurRow.tahap_monitoring],
      layanan: lay && lay.status_layanan }).slice(0, 350));
  }
  await cekTahap177('tahap mulai: belum Selesai, berikutnya unggah bukti', 'UNGGAH_BUKTI', false);

  console.log('== Bukti pelaksanaan + draft ==');
  let bk = await unggah(sv.base, fay.cookie, `/api/litmas/${litmasId}/bukti-pelaksanaan`,
    [['foto_bukti', JPG, 'image/jpeg', 'foto-177.jpg'],
     ['surat_srikandi', PDF('surat tugas uji 177'), 'application/pdf', 'surat-177.pdf']]);
  cek('bukti lengkap sukses', bk.ok, bk.teks.slice(0, 200));
  const rowsBukti = (bk.json.dokumen_ids || []).map(dokRow);
  cekKlasifikasi('foto bukti -> foto-bukti-pelaksanaan/',
    rowsBukti.find(r => r.jenis === 'Foto Bukti Pelaksanaan'), klienId, 'foto-bukti-pelaksanaan');
  cekKlasifikasi('surat Srikandi -> surat-tugas-srikandi/',
    rowsBukti.find(r => r.jenis === 'Surat Tugas Srikandi'), klienId, 'surat-tugas-srikandi');
  await cekTahap177('bukti lengkap: belum Selesai, berikutnya unggah draft', 'UNGGAH_DRAFT', false);
  let dr = await unggah(sv.base, fay.cookie, `/api/litmas/${litmasId}/laporan-draft`,
    [['file', PDF('draft v1 177'), 'application/pdf', 'draft-177.pdf']],
    { pemeriksa_id: pemeriksa.id });
  cek('draft + pilih pemeriksa', dr.ok, dr.teks.slice(0, 200));
  cekKlasifikasi('draft -> laporan-litmas-draft/', dokRow(dr.json.dokumen_id), klienId, 'laporan-litmas-draft');
  const unduhDraft = await fetch(`${sv.base}/api/dokumen/${dr.json.dokumen_id}/download`,
    { headers: { Cookie: pemeriksa.cookie } });
  cek('pemeriksa unduh draft terklasifikasi utuh',
    unduhDraft.ok && (await unduhDraft.text()).includes('draft v1 177'));
  const unduhLain = await fetch(`${sv.base}/api/dokumen/${dr.json.dokumen_id}/download`,
    { headers: { Cookie: pkLain.cookie } });
  cek('PK lain unduh draft tetap 403 (scope tidak berubah)', unduhLain.status === 403);

  await cekTahap177('draft ter-upload: belum Selesai, berikutnya menunggu Anev', 'MENUNGGU_ANEV', false);

  console.log('== Peserta Sidang TPP: jenis+asal otomatis dari registrasi ==');
  let r177 = await api(sv.base, pemeriksa.cookie, 'POST', `/api/litmas/${litmasId}/anev/klaim`, {});
  cek('pemeriksa menerima draft', r177.ok, r177.teks.slice(0, 200));
  r177 = await api(sv.base, pemeriksa.cookie, 'POST', `/api/litmas/${litmasId}/anev`,
    { hasil: 'LAYAK_SIDANG', catatan: 'Layak uji 177.' });
  cek('putusan Layak Sidang', r177.ok, r177.teks.slice(0, 200));
  await cekTahap177('Layak Anev: tugas belum Selesai, berikutnya daftar Sidang TPP', 'DAFTAR_SIDANG', false);
  const jadwal177 = await api(sv.base, admin.cookie, 'POST', '/api/sidang',
    { jenis_sidang: 'LITMAS', tanggal: '2027-01-20', waktu: '09:00', tempat: 'Ruang Sidang Uji 177' });
  cek('jadwal sidang pendaftaran terbuka', jadwal177.ok && !!jadwal177.json.pendaftaran_terbuka,
    jadwal177.teks.slice(0, 200));
  const sidangId = jadwal177.json.id;
  // PK hanya mengisi field yang belum ada di registrasi.
  const daftar177 = await api(sv.base, fay.cookie, 'POST', `/api/sidang/${sidangId}/klien`,
    { litmas_id: litmasId, deskripsi_usulan: 'Deskripsi usulan dari PK 177', kelengkapan: 'Lengkap' });
  cek('daftar peserta TANPA jenis usulan/asal permohonan berhasil', daftar177.ok,
    daftar177.teks.slice(0, 200));
  cek('jenis+asal respons dari registrasi (PB / Lapas Uji 177)',
    daftar177.json.jenis_usulan === 'PB' && daftar177.json.asal_permohonan === 'Lapas Uji 177',
    JSON.stringify(daftar177.json).slice(0, 200));
  { const d = bukaDb(); const sk = d.prepare('SELECT * FROM sidang_klien WHERE id=?').get(daftar177.json.id); d.close();
    cek('baris peserta: jenis+asal registrasi, deskripsi+kelengkapan dari PK',
      sk.jenis_usulan === 'PB' && sk.asal_permohonan === 'Lapas Uji 177'
      && sk.deskripsi_usulan === 'Deskripsi usulan dari PK 177' && sk.kelengkapan === 'Lengkap',
      JSON.stringify(sk).slice(0, 250)); }
  await cekTahap177('terdaftar sidang: belum Selesai, berikutnya menunggu keputusan', 'MENUNGGU_KEPUTUSAN', false);
  // Kasus kedua: kiriman form mencoba menimpa nilai registrasi.
  const k2 = await api(sv.base, reg.cookie, 'POST', '/api/klien',
    { nama: 'Klien Uji 177 B', kategori: 'Dewasa', jenis_program: 'CB' });
  const rg2 = await api(sv.base, reg.cookie, 'POST', '/api/registrasi',
    { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Rutan Uji 177' });
  await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${rg2.json.id}`, { klien_id: k2.json.id });
  const up2 = await unggah(sv.base, reg.cookie, `/api/klien/${k2.json.id}/dokumen-usulan`,
    [['file', PDF('usulan 177 B'), 'application/pdf', 'usulan-177b.pdf']]);
  const assign2 = await api(sv.base, reg.cookie, 'POST', `/api/klien/${k2.json.id}/layanan`,
    { registrasi_id: rg2.json.id, jenis_layanan: 'Litmas CB', program: 'CB',
      jenis_penyerahan: 'LITMAS', pemohon: 'Rutan Uji 177',
      tgl_permintaan: '2026-06-05', tgl_diterima: '2026-06-05', tgl_mulai: '2026-06-05',
      no_permintaan: '1772/Lit.CB/05/VI/2026', dokumen_usulan_id: up2.json.id });
  const tugas2 = await api(sv.base, reg.cookie, 'POST', '/api/tugas',
    { pk_id: fay.id, klien_id: k2.json.id, registrasi_id: rg2.json.id,
      litmas_id: assign2.json.litmas_id, jenis_tugas: 'Litmas CB' });
  await api(sv.base, fay.cookie, 'PUT', `/api/tugas/${tugas2.json.id}`,
    { status: 'DIPROSES', rencana_tanggal_pelaksanaan: besok });
  await unggah(sv.base, fay.cookie, `/api/litmas/${assign2.json.litmas_id}/bukti-pelaksanaan`,
    [['foto_bukti', JPG, 'image/jpeg', 'foto-177b.jpg'],
     ['surat_srikandi', PDF('surat tugas uji 177 B'), 'application/pdf', 'surat-177b.pdf']]);
  await unggah(sv.base, fay.cookie, `/api/litmas/${assign2.json.litmas_id}/laporan-draft`,
    [['file', PDF('draft 177 B'), 'application/pdf', 'draft-177b.pdf']],
    { pemeriksa_id: pemeriksa.id });
  await api(sv.base, pemeriksa.cookie, 'POST', `/api/litmas/${assign2.json.litmas_id}/anev/klaim`, {});
  await api(sv.base, pemeriksa.cookie, 'POST', `/api/litmas/${assign2.json.litmas_id}/anev`,
    { hasil: 'LAYAK_SIDANG', catatan: 'Layak uji 177 B.' });
  const daftarPalsu = await api(sv.base, fay.cookie, 'POST', `/api/sidang/${sidangId}/klien`,
    { litmas_id: assign2.json.litmas_id, jenis_usulan: 'GRASI',
      asal_permohonan: 'Tempat Palsu 177', deskripsi_usulan: 'Deskripsi B' });
  cek('daftar dengan kiriman penimpa tetap berhasil', daftarPalsu.ok, daftarPalsu.teks.slice(0, 200));
  { const d = bukaDb(); const sk = d.prepare('SELECT * FROM sidang_klien WHERE id=?').get(daftarPalsu.json.id); d.close();
    cek('kiriman penimpa DIABAIKAN server: tetap CB / Rutan Uji 177 dari registrasi',
      sk.jenis_usulan === 'CB' && sk.asal_permohonan === 'Rutan Uji 177'
      && daftarPalsu.json.jenis_usulan === 'CB' && daftarPalsu.json.asal_permohonan === 'Rutan Uji 177',
      JSON.stringify(sk).slice(0, 250)); }

  console.log('== Hasil sidang per peserta + Submit Keputusan Operator ==');
  // Jadwal digeser ke waktu yang sudah tiba supaya keputusan bisa
  // dicatat (gerbang server: keputusan sesudah waktu sidang).
  await api(sv.base, admin.cookie, 'PUT', `/api/sidang/${sidangId}`,
    { tanggal: '2026-12-16', waktu: '08:00' });
  const sebelumPutus = await api(sv.base, admin.cookie, 'GET', `/api/sidang/${sidangId}`);
  cek('sebelum diputus: peserta tampil belum diputus (keputusan Diajukan)',
    sebelumPutus.json.items.length === 2
    && sebelumPutus.json.items.every(it => it.keputusan === 'Diajukan'),
    JSON.stringify(sebelumPutus.json.items).slice(0, 200));
  let kep = await api(sv.base, pkLain.cookie, 'PUT', `/api/sidang-klien/${daftar177.json.id}`,
    { keputusan: 'Disetujui', tanggal_keputusan: '2026-12-16' });
  cek('PK biasa submit keputusan ditolak 403', kep.status === 403, kep.teks.slice(0, 150));
  kep = await api(sv.base, fay.cookie, 'PUT', `/api/sidang-klien/${daftar177.json.id}`,
    { keputusan: 'Disetujui', tanggal_keputusan: '2026-12-16' });
  cek('PK penulis submit keputusan kliennya sendiri ditolak 403', kep.status === 403,
    kep.teks.slice(0, 150));
  kep = await api(sv.base, admin.cookie, 'PUT', `/api/sidang-klien/${daftar177.json.id}`,
    { keputusan: 'Disetujui', tanggal_keputusan: '2026-12-16',
      catatan_keputusan: 'Disetujui sidang uji 177', tindak_lanjut: 'Program Aktif' });
  cek('Operator TPP submit keputusan peserta 1 dari menu Sidang', kep.ok, kep.teks.slice(0, 200));
  kep = await api(sv.base, admin.cookie, 'PUT', `/api/sidang-klien/${daftarPalsu.json.id}`,
    { keputusan: 'Ditolak', tanggal_keputusan: '2026-12-16',
      catatan_keputusan: 'Ditolak sidang uji 177 B' });
  cek('Operator TPP submit keputusan peserta 2', kep.ok, kep.teks.slice(0, 200));
  const detailSidang = await api(sv.base, admin.cookie, 'GET', `/api/sidang/${sidangId}`);
  const hasil1 = detailSidang.json.items.find(it => it.id === daftar177.json.id);
  const hasil2 = detailSidang.json.items.find(it => it.id === daftarPalsu.json.id);
  cek('hasil sidang per peserta tampil: keputusan + catatan + tindak lanjut',
    hasil1.keputusan === 'Disetujui' && hasil1.catatan_keputusan === 'Disetujui sidang uji 177'
    && hasil1.tindak_lanjut === 'Program Aktif'
    && hasil2.keputusan === 'Ditolak' && hasil2.catatan_keputusan === 'Ditolak sidang uji 177 B',
    JSON.stringify(detailSidang.json.items).slice(0, 300));

  await cekTahap177('sidang diputuskan: belum Selesai, berikutnya kirim Srikandi', 'KIRIM_SRIKANDI', false);
  const manualSelesai = await api(sv.base, fay.cookie, 'PUT', `/api/tugas/${tugas.json.id}`,
    { status: 'SELESAI' });
  cek('tugas manual SELESAI sebelum upload laporan final ditolak',
    manualSelesai.status === 400 && manualSelesai.teks.includes('belum di-upload'),
    manualSelesai.teks.slice(0, 200));

  console.log('== Kirim Srikandi action Tugas Saya PK ==');
  const tugasFay = await api(sv.base, fay.cookie, 'GET', '/api/tugas');
  const rowTugas = (tugasFay.json.rows || tugasFay.json).find(t => Number(t.litmas_id) === Number(litmasId));
  const psTugas = rowTugas && rowTugas.pelaksanaan && rowTugas.pelaksanaan.pengiriman_srikandi;
  cek('Tugas Saya PK: action kirim tampil (diputuskan + boleh_kirim + label tahap)',
    !!psTugas && psTugas.diputuskan === 1 && psTugas.boleh_kirim === 1
    && psTugas.keputusan === 'Disetujui' && psTugas.sidang_id === sidangId
    && rowTugas.pelaksanaan.label.includes('kirim Srikandi dari Tugas Saya'),
    JSON.stringify(psTugas || {}).slice(0, 250));
  let kirim = await api(sv.base, pkLain.cookie, 'PUT', `/api/sidang/${sidangId}/finalisasi`,
    { status: 'DIKIRIM_SRIKANDI', peserta_ids: [daftar177.json.id] });
  cek('PK bukan pemilik kirim Srikandi ditolak 403 (gerbang server sama)',
    kirim.status === 403, kirim.teks.slice(0, 150));
  kirim = await api(sv.base, fay.cookie, 'PUT', `/api/sidang/${sidangId}/finalisasi`,
    { status: 'DIKIRIM_SRIKANDI', peserta_ids: [daftar177.json.id] });
  cek('PK penulis catat kirim Srikandi dari Tugas Saya berhasil', kirim.ok,
    kirim.teks.slice(0, 200));
  const statusSidang = await api(sv.base, admin.cookie, 'GET', `/api/sidang/${sidangId}`);
  const finPeserta = (statusSidang.json.finalisasi && statusSidang.json.finalisasi.peserta) || [];
  const fin1 = finPeserta.find(x => x.sidang_klien_id === daftar177.json.id);
  const fin2 = finPeserta.find(x => x.sidang_klien_id === daftarPalsu.json.id);
  cek('data finalisasi per peserta tetap benar untuk Tugas Saya (menu Sidang tidak menampilkannya — dikunci test-v178)',
    !!fin1 && fin1.terkirim_srikandi === 1 && !!fin1.tgl_kirim_srikandi
    && !!fin2 && fin2.terkirim_srikandi === 0,
    JSON.stringify(finPeserta).slice(0, 300));

  await cekTahap177('catat kirim tanpa upload laporan: BELUM Selesai, berikutnya upload laporan final',
    'UPLOAD_LAPORAN_SRIKANDI', false);

  console.log('== Dokumen umum Profil 360 + traversal nama kiriman ==');
  up = await unggah(sv.base, reg.cookie, `/api/klien/${klienId}/dokumen`,
    [['file', PDF('ktp 177'), 'application/pdf', 'ktp-177.pdf']], { jenis: 'KTP' });
  cek('dokumen umum KTP sukses', up.ok, up.teks.slice(0, 200));
  cekKlasifikasi('KTP -> klien/<id>/ktp/', dokRow(up.json.id), klienId, 'ktp');
  up = await unggah(sv.base, reg.cookie, `/api/klien/${klienId}/dokumen`,
    [['file', PDF('jahat 177'), 'application/pdf', '../../../jahat-177.pdf']], { jenis: 'Dokumen Lain' });
  const rowJahat = dokRow(up.json && up.json.id);
  cek('nama kiriman traversal tetap di folder klasifikasi, tidak keluar uploads',
    up.ok && !!rowJahat && rowJahat.nama_file.startsWith(`klien/${klienId}/dokumen-lain/`)
    && !rowJahat.nama_file.includes('..')
    && !existsSync(path.join(dir, 'jahat-177.pdf'))
    && !existsSync(path.join(path.dirname(dir), 'jahat-177.pdf')),
    rowJahat ? rowJahat.nama_file : up.teks.slice(0, 200));
  const tolakKepala = await unggah(sv.base, kepala.cookie, `/api/klien/${klienId}/dokumen`,
    [['file', PDF('kepala 177'), 'application/pdf', 'kepala-177.pdf']], { jenis: 'KTP' });
  cek('Kepala unggah dokumen umum tetap ditolak + berkas tidak tertinggal',
    tolakKepala.status === 403 && sementaraKosong()
    && !semuaBerkas().some(f => f.includes('kepala-177')),
    `status=${tolakKepala.status} berkas=${semuaBerkas().join(',')}`);

  console.log('== Foto klien + foto profil ==');
  up = await unggah(sv.base, fay.cookie, `/api/klien/${klienId}/foto`,
    [['file', JPG, 'image/jpeg', 'foto-klien-177.jpg']]);
  cek('unggah foto klien sukses', up.ok, up.teks.slice(0, 200));
  cekKlasifikasi('foto klien -> klien/<id>/foto-klien/', dokRow(up.json.dokumen_id), klienId, 'foto-klien');
  const fotoKlien = await fetch(`${sv.base}/api/klien/${klienId}/foto`, { headers: { Cookie: reg.cookie } });
  cek('foto klien terklasifikasi tersaji', fotoKlien.ok
    && Buffer.from(await fotoKlien.arrayBuffer()).equals(JPG));
  up = await unggah(sv.base, fay.cookie, '/api/profil/foto',
    [['file', JPG, 'image/jpeg', 'wajah-177.jpg']]);
  cek('unggah foto profil sukses', up.ok, up.teks.slice(0, 200));
  { const d = bukaDb(); const u = d.prepare('SELECT foto_path FROM users WHERE id=?').get(fay.id); d.close();
    cek('foto profil -> pengguna/<id>/foto-profil/ di DB + disk',
      new RegExp(`^pengguna/${fay.id}/foto-profil/foto-profil-${fay.id}-`).test(u.foto_path)
      && existsSync(path.join(dir, 'uploads', ...u.foto_path.split('/'))), u.foto_path); }
  const fotoProfil = await fetch(`${sv.base}/api/profil/foto`, { headers: { Cookie: fay.cookie } });
  cek('foto profil terklasifikasi tersaji', fotoProfil.ok
    && Buffer.from(await fotoProfil.arrayBuffer()).equals(JPG));

  console.log('== Scan TTD sprint + DOCX draft sprint (callback) ==');
  await api(sv.base, reg.cookie, 'GET', `/api/litmas/${litmasId}/sprint`);
  let sprintId;
  { const d = bukaDb();
    sprintId = d.prepare('SELECT id FROM surat_perintah WHERE litmas_id=? ORDER BY id DESC').get(litmasId).id;
    d.close(); }
  up = await unggah(sv.base, reg.cookie, `/api/litmas/${litmasId}/sprint/${sprintId}/ttd`,
    [['file', PDF('scan ttd 177'), 'application/pdf', 'scan-ttd-177.pdf']]);
  cek('unggah scan TTD sprint sukses', up.ok, up.teks.slice(0, 200));
  cekKlasifikasi('scan TTD -> sprint-bertandatangan/', dokRow(up.json.dokumen_id), klienId, 'sprint-bertandatangan');
  await api(sv.base, admin.cookie, 'PUT', '/api/admin-sprint/pengaturan',
    { url: 'https://example.invalid/hook-177', token: 'token-uji-177-abcdef' });
  const cb = await api(sv.base, '', 'POST', '/api/sprint/callback', {
    secret: 'token-uji-177-abcdef', request_id: `litmas-${litmasId}-pk-${fay.id}`,
    url: 'https://docs.google.com/document/d/uji177/edit',
    docx_base64: Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]),
      Buffer.from('docx-sprint-uji-177')]).toString('base64'),
    docx_nama: 'Sprint Uji 177.docx', wa: 'terkirim' });
  cek('callback DOCX sprint diterima', cb.ok && !!cb.json.dokumen_id, cb.teks.slice(0, 200));
  cekKlasifikasi('DOCX sprint -> sprint-litmas/', dokRow(cb.json.dokumen_id), klienId, 'sprint-litmas');

  console.log('== Finalisasi Srikandi (sidang TPP) ==');
  up = await unggah(sv.base, fay.cookie, `/api/sidang/${sidangId}/finalisasi/upload`,
    [['file', PDF('finalisasi 177'), 'application/pdf', 'finalisasi-177.pdf']]);
  cek('unggah finalisasi sukses', up.ok, up.teks.slice(0, 200));
  cekKlasifikasi('finalisasi -> laporan-sidang-tpp-srikandi/',
    dokRow(up.json.dokumen_id), klienId, 'laporan-sidang-tpp-srikandi');
  // v1.85: sesudah final Srikandi Selesai tetap, aksi berikutnya
  // update nomor reg Litmas ber-tahun (tidak mengunci Selesai).
  await cekTahap177('upload laporan final Srikandi: Selesai konsisten Tugas/Litmas/Monitoring/Alur',
    'UPDATE_NOMOR_REG_LITMAS', true);
  // Historis pasif sudah terkirim tetap Selesai (tanpa tugas tertaut).
  { const d = bukaDb();
    const kh = d.prepare(`INSERT INTO klien (nama, kategori, jenis_program, no_registrasi) VALUES ('Klien Historis 177','Dewasa','PB','REG-HIST-177')`).run().lastInsertRowid;
    const lh = d.prepare(`INSERT INTO litmas (klien_id, jenis_litmas, pemohon, status, no_permintaan)
      VALUES (?, 'PB', 'Lapas Historis 177', 'Selesai', '1779/Lit.PB/04/VI/2025')`).run(kh).lastInsertRowid;
    const sh = d.prepare(`INSERT INTO sidang_tpp (no_sidang, tanggal, status) VALUES ('SID-HIST-177','2025-06-10','Selesai')`).run().lastInsertRowid;
    const skh = d.prepare(`INSERT INTO sidang_klien (sidang_id, klien_id, litmas_id, keputusan)
      VALUES (?,?,?,'Disetujui')`).run(sh, kh, lh).lastInsertRowid;
    const fh = d.prepare(`INSERT INTO finalisasi_laporan (sidang_id, litmas_id, status, tgl_kirim_srikandi)
      VALUES (?,?, 'DIKIRIM_SRIKANDI', '2025-06-11')`).run(sh, lh).lastInsertRowid;
    d.prepare(`INSERT INTO finalisasi_peserta (finalisasi_id, sidang_klien_id, litmas_id, status, tgl_kirim_srikandi)
      VALUES (?,?,?,'DIKIRIM_SRIKANDI','2025-06-11')`).run(fh, skh, lh);
    d.close();
    const lmHist = await api(sv.base, admin.cookie, 'GET', `/api/litmas/${lh}`);
    cek('historis pasif sudah terkirim tetap Selesai walau tanpa upload PDF final',
      lmHist.json.status_tampilan === 'Selesai', JSON.stringify(lmHist.json.status_tampilan));
  }

  console.log('== Berkas lama akar uploads/ tetap terbaca ==');
  writeFileSync(path.join(dir, 'uploads', 'dokumen-lama-177.pdf'), PDF('dokumen lama 177'));
  writeFileSync(path.join(dir, 'uploads', 'foto-profil-lama-177.jpg'), JPG);
  writeFileSync(path.join(dir, 'sentinel-177.txt'), 'jangan dihapus');
  let dokLamaId, dokTraversalId;
  { const d = bukaDb();
    dokLamaId = d.prepare(`INSERT INTO dokumen (klien_id, jenis, nama_asli, nama_file, mime, uploaded_by)
      VALUES (?,?,?,?,?,?)`).run(klienId, 'Dokumen Lain', 'dokumen-lama-177.pdf',
      'dokumen-lama-177.pdf', 'application/pdf', reg.id).lastInsertRowid;
    dokTraversalId = d.prepare(`INSERT INTO dokumen (klien_id, jenis, nama_asli, nama_file, mime, uploaded_by)
      VALUES (?,?,?,?,?,?)`).run(klienId, 'Dokumen Lain', 'sentinel.txt',
      '../sentinel-177.txt', 'text/plain', reg.id).lastInsertRowid;
    d.prepare('UPDATE users SET foto_path=? WHERE id=?').run('foto-profil-lama-177.jpg', pkLain.id);
    d.close(); }
  const unduhLama = await fetch(`${sv.base}/api/dokumen/${dokLamaId}/download`,
    { headers: { Cookie: reg.cookie } });
  cek('dokumen lama path polos tetap terunduh utuh', unduhLama.ok
    && (await unduhLama.text()).includes('dokumen lama 177'));
  const fotoLama = await fetch(`${sv.base}/api/profil/foto`, { headers: { Cookie: pkLain.cookie } });
  cek('foto profil lama path polos tetap tersaji', fotoLama.ok
    && Buffer.from(await fotoLama.arrayBuffer()).equals(JPG));

  console.log('== Traversal path tersimpan ditolak ==');
  const unduhTraversal = await fetch(`${sv.base}/api/dokumen/${dokTraversalId}/download`,
    { headers: { Cookie: reg.cookie } });
  cek('unduh nama_file ../ ditolak 404, isi luar uploads tidak bocor',
    unduhTraversal.status === 404 && !(await unduhTraversal.text()).includes('jangan dihapus'));
  const hapusTraversal = await api(sv.base, reg.cookie, 'DELETE', `/api/dokumen/${dokTraversalId}`);
  cek('hapus dokumen traversal tidak menghapus berkas di luar uploads',
    hapusTraversal.ok && existsSync(path.join(dir, 'sentinel-177.txt')));
  { const d = bukaDb();
    d.prepare('UPDATE users SET foto_path=? WHERE id=?').run('../sentinel-177.txt', pkLain.id);
    d.close(); }
  const fotoTraversal = await fetch(`${sv.base}/api/profil/foto`, { headers: { Cookie: pkLain.cookie } });
  cek('foto profil path traversal ditolak 404', fotoTraversal.status === 404);

  console.log('== Hapus terklasifikasi + kebersihan sementara ==');
  const dokHapus = await unggah(sv.base, reg.cookie, `/api/klien/${klienId}/dokumen`,
    [['file', PDF('hapus 177'), 'application/pdf', 'hapus-177.pdf']], { jenis: 'Dokumen Lain' });
  const rowHapus = dokRow(dokHapus.json.id);
  const pathHapus = path.join(dir, 'uploads', ...rowHapus.nama_file.split('/'));
  const hapus = await api(sv.base, reg.cookie, 'DELETE', `/api/dokumen/${dokHapus.json.id}`);
  cek('hapus dokumen terklasifikasi menghapus berkasnya',
    hapus.ok && !existsSync(pathHapus) && !dokRow(dokHapus.json.id));
  cek('_sementara kosong sesudah semua unggahan (sukses + ditolak)', sementaraKosong(),
    semuaBerkas().join(','));
  cek('tidak ada berkas baru tercecer di akar uploads/ selain lama + .gitkeep',
    readdirSync(path.join(dir, 'uploads')).filter(f =>
      !['klien', 'pengguna', '_sementara', 'dokumen-lama-177.pdf', 'foto-profil-lama-177.jpg'].includes(f)).length === 0,
    readdirSync(path.join(dir, 'uploads')).join(','));
} finally {
  await sv.berhenti();
}
console.log(`\nHasil v1.77: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
