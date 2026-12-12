// Uji v1.30 — Pengingat Fonnte + Generate Sprint Litmas
// (rancangan-fonnte-sprint.md §10.1, 9 butir).
// Jalankan dari root salinan uji:  node tools/test-v130.mjs
// Semua pengiriman WhatsApp di-mock (NODE_ENV=test + FONNTE_MOCK_MODE);
// TIDAK ada panggilan keluar sungguhan dan TIDAK ada token asli.
// Server uji jalan di sandbox sementara (salinan kode + DB segar, dan
// salinan DB terintegrasi untuk uji migrasi) — DB utama tidak disentuh.
// Keluar 0 bila semua cek lulus, 1 bila ada yang gagal.
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, rmSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const fonnte = require('../lib/fonnte.js');
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${info}`); }
}
function nodeCheck(p) { try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); return true; } catch { return false; } }
const tidur = (ms) => new Promise(r => setTimeout(r, ms));

console.log('== Sintaks ==');
cek('node --check server.js', nodeCheck('server.js'));
cek('node --check public/app.js', nodeCheck('public/app.js'));
cek('node --check lib/fonnte.js', nodeCheck('lib/fonnte.js'));

// ---------- Butir 2: template fixture kasus contoh Fayhsa ----------
console.log('== Butir 2: template penunjukan (fixture contoh, per baris Lampiran A) ==');
const fixture = {
  namaPk: 'Ahmad Saipulloh',
  noRegister: '426/Lit.PB/08/XII/2026',
  namaWbp: 'Muhammad Hilal Rinaldi Bin Komang Deddy',
  jenisLabel: 'Pembebasan Bersyarat (PB)',
  jenisKelamin: 'L',
  agama: 'Islam',
  penjamin: { nama: 'Komang Deddy', alamat: 'Jakarta Barat', no_telp: null, pekerjaan: 'Wiraswasta', hubungan: 'Ayah' },
  asalSurat: 'Lapas Kelas II A Salemba',
  perkara: 'Narkotika',
  pidana: '8 Tahun',
  tglDuapertiga: null,
  sprintUrl: null,
};
const pesanFixture = fonnte.renderPesanPenunjukan(fixture);
const harapFixture = [
  '*_LITMAS REMINDER_*',
  '',
  '*_Ini adalah pesan otomatis, mohon untuk tidak membalas._*',
  '',
  'Yth. Ahmad Saipulloh,',
  'Kami ingin memberitahukan bahwa  ada permintaan Penelitian Kemasyarakatan baru untuk anda. Berikut adalah rincian lengkapnya:',
  '',
  '🔢 Nomor Register : 426/Lit.PB/08/XII/2026',
  '👤 Nama WBP : Muhammad Hilal Rinaldi Bin Komang Deddy',
  '📄 Jenis Permintaan Litmas : Pembebasan Bersyarat',
  '🚻 Jenis Kelamin : Laki-laki',
  '🛐 Agama : Islam',
  '👨‍👧 Nama Penjamin : Komang Deddy',
  '🏠 Alamat Penjamin : Jakarta Barat',
  '💼 Pekerjaan Penjamin : Wiraswasta',
  '👨‍👧 Hubungan Penjamin : Ayah',
  '📜 Asal Surat : Lapas Kelas II A Salemba',
  '⚖️ Perkara : Narkotika',
  '🔒 Pidana : 8 Tahun',
  '',
  'Sprint (Surat Perintah) dapat dilihat di Monalisa — menu Tugas Saya.',
  '',
  'Surat permintaan resmi dapat dilihat melalui link berikut:',
  'https://srikandi.arsip.go.id/',
  '',
  'Terima kasih atas perhatian anda. Kami mengucapkan selamat menjalankan tugas :)',
  '',
  '*_Supported by Monalisa_*',
].join('\n');
cek('pesan fixture PERSIS per baris (telp penjamin + tgl 2/3 hilang)', pesanFixture === harapFixture,
  pesanFixture === harapFixture ? '' : '\n--- dapat ---\n' + pesanFixture + '\n--- harap ---\n' + harapFixture);
cek('label jenis bersih dari sufiks (PB)', fonnte.labelJenisBersih('Pembebasan Bersyarat (PB)') === 'Pembebasan Bersyarat');
const pesanUrl = fonnte.renderPesanPenunjukan({ ...fixture, sprintUrl: 'https://docs.google.com/document/d/contoh' });
cek('sprint_url terisi -> tautan manual tampil', pesanUrl.includes('Anda dapat melihat draft surat perintah melalui link berikut:\nhttps://docs.google.com/document/d/contoh'));
const pesanLocal = fonnte.renderPesanPenunjukan({ ...fixture, sprintUrl: 'http://localhost:3000/api/litmas/1/sprint' });
cek('tautan localhost TIDAK pernah dikirim', !pesanLocal.includes('localhost') && pesanLocal.includes('menu Tugas Saya'));
const pesanAlih = fonnte.renderPesanPenunjukan({ ...fixture, alihTugas: true });
cek('alih tugas: catatan pengalihan tampil', pesanAlih.includes('Catatan: ini adalah pengalihan tugas dari PK sebelumnya.'));

// ---------- Butir 3: baris kosong dihilangkan ----------
console.log('== Butir 3: penjamin tanpa telp/pekerjaan + tanpa tgl 2/3 ==');
const pesanKosong = fonnte.renderPesanPenunjukan({
  ...fixture,
  penjamin: { nama: 'Komang Deddy', alamat: 'Jakarta Barat', no_telp: '', pekerjaan: null, hubungan: 'Ayah' },
});
cek('baris telp penjamin hilang', !pesanKosong.includes('Nomor Telp. Penjamin'));
cek('baris pekerjaan penjamin hilang', !pesanKosong.includes('Pekerjaan Penjamin'));
cek('baris tanggal 2/3 hilang', !pesanKosong.includes('Tanggal 2/3'));
cek('tidak ada baris label kosong', !/:\s*$/m.test(pesanKosong.split('\n').filter(l => l.includes(' : ')).join('\n')));
const pesanTanpaPenjamin = fonnte.renderPesanPenunjukan({ ...fixture, penjamin: null });
cek('tanpa penjamin Aktif: semua baris penjamin hilang', !pesanTanpaPenjamin.includes('Penjamin :'));
const pesanDuaPertiga = fonnte.renderPesanPenunjukan({ ...fixture, tglDuapertiga: '2026-12-08' });
cek('tgl 2/3 manual tampil format Indonesia', pesanDuaPertiga.includes('📅 Tanggal 2/3 masa Pidana WBP : 8 Desember 2026'));

// ---------- Teks deadline (dikunci) ----------
console.log('== Teks pengingat deadline (persis) ==');
const pesanDeadline = fonnte.renderPesanDeadline({
  namaPk: 'Ahmad Saipulloh', noRegister: '426/Lit.PB/08/XII/2026',
  namaWbp: 'Muhammad Hilal Rinaldi Bin Komang Deddy', jenisLabel: 'Pembebasan Bersyarat (PB)',
  deadline: '2026-12-17', sisaHariKerja: 3,
});
const harapDeadline = [
  '*_LITMAS REMINDER_*',
  '',
  '*_Ini adalah pesan otomatis, mohon untuk tidak membalas._*',
  '',
  'Yth. Ahmad Saipulloh,',
  'Kami ingin mengingatkan bahwa Litmas berikut mendekati batas waktu penyelesaian:',
  '',
  '🔢 Nomor Register : 426/Lit.PB/08/XII/2026',
  '👤 Nama WBP : Muhammad Hilal Rinaldi Bin Komang Deddy',
  '📄 Jenis Permintaan Litmas : Pembebasan Bersyarat',
  '📅 Deadline : 17 Desember 2026',
  '⏳ Sisa waktu : 3 hari kerja lagi',
  '',
  'Mohon segera diselesaikan dan dilaporkan. Terima kasih atas perhatian anda. Kami mengucapkan selamat menjalankan tugas :)',
  '',
  '*_Supported by Monalisa_*',
].join('\n');
cek('pesan deadline H-3 PERSIS', pesanDeadline === harapDeadline,
  pesanDeadline === harapDeadline ? '' : '\n' + pesanDeadline);
const pesanLewat = fonnte.renderPesanDeadline({
  namaPk: 'Ahmad Saipulloh', noRegister: '426/Lit.PB/08/XII/2026',
  namaWbp: 'Muhammad Hilal Rinaldi Bin Komang Deddy', jenisLabel: 'Pembebasan Bersyarat (PB)',
  deadline: '2026-12-17', sisaHariKerja: -1,
});
cek('pesan lewat deadline: kalimat + sisa benar',
  pesanLewat.includes('telah melewati batas waktu penyelesaian:') && pesanLewat.includes('⏳ Sisa waktu : sudah lewat 1 hari kerja'));

// ---------- Butir 4: normalisasi nomor ----------
console.log('== Butir 4: normalisasi nomor HP ==');
cek('0812-3456-7890 -> 6281234567890', fonnte.normalisasiNoTelp('0812-3456-7890') === '6281234567890');
cek('+62 812 3456 7890 -> 6281234567890', fonnte.normalisasiNoTelp('+62 812 3456 7890') === '6281234567890');
cek('6281234567890 tetap', fonnte.normalisasiNoTelp('6281234567890') === '6281234567890');
cek('021-5483734 (kantor) ditolak', fonnte.normalisasiNoTelp('021-5483734') === null);
cek('kosong ditolak', fonnte.normalisasiNoTelp('') === null && fonnte.normalisasiNoTelp(null) === null);
cek('terlalu pendek ditolak', fonnte.normalisasiNoTelp('08123') === null);

// ---------- Butir 8 (unit): tanpa token tidak ada panggilan keluar ----------
console.log('== Butir 8 (unit): tanpa token = tanpa panggilan keluar ==');
let panggilanKeluar = 0;
const fetchStub = async () => { panggilanKeluar++; return { ok: true, json: async () => ({ status: true, id: 'x' }) }; };
const hasilTanpaToken = await fonnte.kirimFonnte({ target: '081234567890', message: 'uji', token: '', fetchImpl: fetchStub });
cek('tanpa token: dilewati + 0 panggilan keluar', hasilTanpaToken.dilewati === true && panggilanKeluar === 0);
const hasilNomorJelek = await fonnte.kirimFonnte({ target: '021-5483734', message: 'uji', token: 'token-uji', fetchImpl: fetchStub });
cek('nomor tidak valid: dilewati + 0 panggilan keluar', hasilNomorJelek.dilewati === true && panggilanKeluar === 0);

// ---------- Statis: endpoint, UI, .env.example ----------
console.log('== Statis: endpoint & UI v1.30 ==');
const srv = readFileSync('server.js', 'utf8');
const app = readFileSync('public/app.js', 'utf8');
const envContoh = readFileSync('.env.example', 'utf8');
for (const ep of ["app.get('/api/litmas/:id/sprint'", "app.post('/api/litmas/:id/sprint/:sprintId/ttd'", "app.post('/api/pengingat/:id/kirim-ulang'", "app.get('/api/pengingat'"]) {
  cek(`endpoint ${ep}`, srv.includes(ep));
}
cek('.env.example FONNTE_TOKEN kosong', /^FONNTE_TOKEN=\s*$/m.test(envContoh));
cek('tidak ada token tertanam di kode', !/FONNTE_TOKEN\s*=\s*['"][^'"]+['"]/.test(srv) && !srv.includes('api.fonnte.com/send?'));
cek('UI tombol Lihat Sprint + Generate Sprint', app.includes('Lihat Sprint') && app.includes('Generate Sprint'));
cek('UI lencana pengingat + kirim ulang', app.includes('pengingatBadge') && app.includes('Kirim ulang'));
cek('UI field No. HP (WhatsApp)', app.includes('No. HP (WhatsApp)'));
cek('UI field tanggal 2/3 + pekerjaan penjamin', app.includes('Tanggal 2/3 masa pidana') && app.includes('Pekerjaan penjamin'));

// ---------- Sandbox server ----------
const akar = process.cwd();
function buatSandbox(dbSumber) {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v130-'));
  cpSync(path.join(akar, 'server.js'), path.join(dir, 'server.js'));
  cpSync(path.join(akar, 'lib'), path.join(dir, 'lib'), { recursive: true });
  cpSync(path.join(akar, 'db'), path.join(dir, 'db'), { recursive: true });
  cpSync(path.join(akar, 'public'), path.join(dir, 'public'), { recursive: true });
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  if (dbSumber) cpSync(dbSumber, path.join(dir, 'data', 'monalisa.db'));
  return dir;
}
let portBerikut = 32130 + Math.floor(Math.random() * 400);
async function jalankanServer(dir, envTambahan) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v130', NODE_ENV: 'test', ...envTambahan };
  if (!('FONNTE_TOKEN' in envTambahan)) delete env.FONNTE_TOKEN;
  if (!('FONNTE_MOCK_MODE' in envTambahan)) delete env.FONNTE_MOCK_MODE;
  if (!('FONNTE_SAPU_SEKARANG' in envTambahan)) delete env.FONNTE_SAPU_SEKARANG;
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
  return {
    base, anak, keluaran: () => keluaran,
    async berhenti() {
      anak.kill('SIGTERM');
      const batasMati = Date.now() + 10000;
      while (anak.exitCode === null && Date.now() < batasMati) await tidur(200);
      if (anak.exitCode === null) anak.kill('SIGKILL');
    },
  };
}
async function login(base, username, password) {
  const r = await fetch(base + '/api/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const cookie = (r.headers.get('set-cookie') || '').split(';')[0];
  return { ok: r.ok, status: r.status, cookie, body: await r.json().catch(() => ({})) };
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
function bacaDb(dir) {
  const { DatabaseSync } = require('node:sqlite');
  return new DatabaseSync(path.join(dir, 'data', 'monalisa.db'), { readOnly: true });
}
async function tungguLog(dir, sql, params = []) {
  const batas = Date.now() + 8000;
  while (Date.now() < batas) {
    const db = bacaDb(dir);
    const row = db.prepare(sql).get(...params);
    db.close();
    if (row) return row;
    await tidur(300);
  }
  return null;
}
function tambahHariKerjaUji(n) {
  const d = new Date(); let sisa = n;
  while (sisa > 0) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0 && d.getDay() !== 6) sisa--; }
  return d.toISOString().slice(0, 10);
}

// ---------- Butir 5/6/7: pemicu, dedupe, sprint (DB segar, mock sukses) ----------
console.log('== Butir 5/6/7: pemicu POST /api/tugas, dedupe, sprint (mock sukses) ==');
const sandbox = buatSandbox(null);
try {
  let sv = await jalankanServer(sandbox, { FONNTE_TOKEN: 'token-uji', FONNTE_MOCK_MODE: 'sukses' });
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login admin sandbox', admin.ok, `=${admin.status}`);
  const buatPk = async (username, nip, nama, noTelp) => api(sv.base, admin.cookie, 'POST', '/api/users', {
    username, nip, nama, password: 'pkuji123', peran: 'PK', seksi: 'BKD',
    pangkat_golongan: 'Penata (III/c)', jabatan: 'Pembimbing Kemasyarakatan Muda', no_telp: noTelp,
  });
  const pk1 = await buatPk('pkuji1', '199001012015011001', 'Ahmad Saipulloh', '0812-3456-7890');
  const pk2 = await buatPk('pkuji2', '199001012015011002', 'PK Uji Dua', '+62 813 4567 8901');
  cek('buat PK dengan no_telp ternormalisasi', pk1.ok && pk2.ok);
  const pkJelek = await buatPk('pkuji3', '199001012015011003', 'PK Uji Tiga', '021-5483734');
  cek('no_telp kantor ditolak di form user (400)', pkJelek.status === 400, `=${pkJelek.status}`);
  const daftarUser = await api(sv.base, admin.cookie, 'GET', '/api/users');
  const pk1Row = (daftarUser.json || []).find(u => u.id === pk1.json.id);
  cek('no_telp tersimpan bentuk 62xxx', pk1Row && pk1Row.no_telp === '6281234567890', JSON.stringify(pk1Row && pk1Row.no_telp));

  const klien = await api(sv.base, admin.cookie, 'POST', '/api/klien', {
    no_registrasi: 'REG-UJI-130-1', nama: 'Muhammad Hilal Rinaldi Bin Komang Deddy',
    jenis_kelamin: 'L', kategori: 'Dewasa', agama: 'Islam', lama_pidana: '8 Tahun',
    jenis_program: 'PB', tindak_pidana_id: 6,
  });
  cek('buat klien fixture', klien.ok, JSON.stringify(klien.json));
  const penjamin = await api(sv.base, admin.cookie, 'POST', `/api/klien/${klien.json.id}/penjamin`, {
    nama: 'Komang Deddy', hubungan: 'Ayah', alamat: 'Jakarta Barat', pekerjaan: 'Wiraswasta',
  });
  cek('buat penjamin Aktif + pekerjaan', penjamin.ok, JSON.stringify(penjamin.json));
  const litmas = await api(sv.base, admin.cookie, 'POST', '/api/litmas', {
    klien_id: klien.json.id, no_permintaan: '426/Lit.PB/08/XII/2026',
    pemohon: 'Lapas Kelas II A Salemba', jenis_litmas: 'PB', pk_id: pk1.json.id,
  });
  cek('buat Litmas fixture', litmas.ok, JSON.stringify(litmas.json));
  const tugas = await api(sv.base, admin.cookie, 'POST', '/api/tugas', {
    pk_id: pk1.json.id, klien_id: klien.json.id, litmas_id: litmas.json.id,
    jenis_tugas: 'Laksanakan Litmas PB',
  });
  cek('POST /api/tugas terbentuk', tugas.ok && !!tugas.json.id, JSON.stringify(tugas.json));
  const logTerkirim = await tungguLog(sandbox,
    "SELECT * FROM pengingat_log WHERE tugas_id=? AND jenis='PENUNJUKAN'", [tugas.json.id]);
  cek('pengingat_log PENUNJUKAN TERKIRIM (mock)', !!logTerkirim && logTerkirim.status === 'TERKIRIM',
    JSON.stringify(logTerkirim));
  const db1 = bacaDb(sandbox);
  const sprint1 = db1.prepare('SELECT * FROM surat_perintah WHERE litmas_id=? ORDER BY id DESC LIMIT 1').get(litmas.json.id);
  cek('surat_perintah DRAFT terbentuk bersamaan', !!sprint1 && sprint1.status === 'DRAFT'
    && sprint1.nomor === 'WP.10.PAS.8/PK.07.01/…..', JSON.stringify(sprint1));
  // Dedupe: baris PENUNJUKAN kedua untuk tugas yang sama ditolak UNIQUE.
  let dedupeDitolak = false;
  try {
    const { DatabaseSync } = require('node:sqlite');
    const dbTulis = new DatabaseSync(path.join(sandbox, 'data', 'monalisa.db'));
    dbTulis.prepare("INSERT INTO pengingat_log (jenis,litmas_id,tugas_id,pk_id,status) VALUES ('PENUNJUKAN',?,?,?,'TERKIRIM')")
      .run(litmas.json.id, tugas.json.id, pk1.json.id);
    dbTulis.close();
  } catch (e) { dedupeDitolak = /UNIQUE/i.test(e.message); }
  cek('dedupe penunjukan: UNIQUE(tugas_id, jenis) menolak duplikat', dedupeDitolak);
  db1.close();

  // Sprint HTML sebagai PK pemilik; PK lain 403.
  const sesiPk1 = await login(sv.base, 'pkuji1', 'pkuji123');
  const sprintHtml = await api(sv.base, sesiPk1.cookie, 'GET', `/api/litmas/${litmas.json.id}/sprint`);
  cek('GET sprint PK pemilik 200 HTML', sprintHtml.ok && sprintHtml.teks.includes('SURAT PERINTAH'));
  cek('sprint: kop + nomor titik-titik', sprintHtml.teks.includes('BALAI PEMASYARAKATAN KELAS I JAKARTA BARAT')
    && sprintHtml.teks.includes('NOMOR: WP.10.PAS.8/PK.07.01/…..'));
  cek('sprint: Menimbang + Dasar + 6 butir Untuk',
    sprintHtml.teks.includes('Menimbang') && sprintHtml.teks.includes('Undang-Undang Nomor 22 Tahun 2022')
    && sprintHtml.teks.includes('Tidak menerima SUAP dan GRATIFIKASI')
    && sprintHtml.teks.includes('Segera melaporkan hasil Penelitian Kemasyarakatan'));
  cek('sprint: nama/NIP/pangkat/jabatan PK benar',
    sprintHtml.teks.includes('Ahmad Saipulloh') && sprintHtml.teks.includes('199001012015011001')
    && sprintHtml.teks.includes('Penata (III/c)') && sprintHtml.teks.includes('Pembimbing Kemasyarakatan Muda'));
  cek('sprint halaman 2: penjamin Aktif + pemerintah setempat',
    sprintHtml.teks.includes('Penanggung Jawab/Penjamin bernama Komang Deddy')
    && sprintHtml.teks.includes('Pemerintah Setempat'));
  cek('sprint: Bukti SPD 2 rangkap',
    (sprintHtml.teks.match(/BUKTI PELAKSANAAN PERJALANAN DINAS DALAM KOTA/g) || []).length === 2);
  cek('sprint: ruang ttd Kepala kosong + nama Kepala',
    sprintHtml.teks.includes('Raden Mas Kristyo Nugroho') && sprintHtml.teks.includes('ruang-ttd'));
  const sesiPk2 = await login(sv.base, 'pkuji2', 'pkuji123');
  const sprintPkLain = await api(sv.base, sesiPk2.cookie, 'GET', `/api/litmas/${litmas.json.id}/sprint`);
  cek('GET sprint PK bukan pemilik 403', sprintPkLain.status === 403, `=${sprintPkLain.status}`);

  // Alih tugas ke PK2 -> pengingat ALIH_TUGAS + sprint mengikuti PK baru.
  const alih = await api(sv.base, admin.cookie, 'PUT', `/api/tugas/${tugas.json.id}`, {
    pk_id: pk2.json.id, alasan_alih: 'uji alih v1.30',
  });
  cek('alih tugas berhasil', alih.ok, JSON.stringify(alih.json));
  const logAlih = await tungguLog(sandbox,
    "SELECT * FROM pengingat_log WHERE tugas_id=? AND jenis='ALIH_TUGAS' ORDER BY id DESC LIMIT 1", [tugas.json.id]);
  cek('pengingat ALIH_TUGAS TERKIRIM ke PK baru', !!logAlih && logAlih.status === 'TERKIRIM'
    && Number(logAlih.pk_id) === Number(pk2.json.id), JSON.stringify(logAlih));
  // Regresi verifikasi major: caseload berpindah penuh saat alih tugas.
  const dbAlih = bacaDb(sandbox);
  const litmasAlihRow = dbAlih.prepare('SELECT pk_id FROM litmas WHERE id=?').get(litmas.json.id);
  const klienAlihRow = dbAlih.prepare('SELECT pk_id FROM klien WHERE id=?').get(klien.json.id);
  dbAlih.close();
  cek('regresi major: litmas.pk_id + klien.pk_id ikut PK baru setelah alih',
    Number(litmasAlihRow.pk_id) === Number(pk2.json.id) && Number(klienAlihRow.pk_id) === Number(pk2.json.id),
    JSON.stringify({ litmasAlihRow, klienAlihRow }));
  const sprintPkLama = await api(sv.base, sesiPk1.cookie, 'GET', `/api/litmas/${litmas.json.id}/sprint`);
  cek('regresi major: PK lama GET sprint 403 setelah alih', sprintPkLama.status === 403, `=${sprintPkLama.status}`);
  const sprintPkBaru = await api(sv.base, sesiPk2.cookie, 'GET', `/api/litmas/${litmas.json.id}/sprint`);
  cek('regresi major: PK baru GET sprint 200 setelah alih', sprintPkBaru.ok && sprintPkBaru.teks.includes('SURAT PERINTAH'));
  // Regresi minor 1: Admin TU boleh melihat sprint (selaras ttd/pengingat).
  const sprintAdminTu = await api(sv.base, admin.cookie, 'GET', `/api/litmas/${litmas.json.id}/sprint`);
  cek('regresi minor1: ADMIN_TU GET sprint 200', sprintAdminTu.ok && sprintAdminTu.teks.includes('SURAT PERINTAH'),
    `=${sprintAdminTu.status}`);
  // Regresi minor 2: tanggal kalender mustahil ditolak.
  const litmasTglMustahil = await api(sv.base, admin.cookie, 'POST', '/api/litmas', {
    klien_id: klien.json.id, no_permintaan: '429/Lit.PB/08/XII/2026',
    pemohon: 'Lapas Kelas II A Salemba', jenis_litmas: 'PB', pk_id: pk2.json.id,
    tgl_duapertiga: '2026-02-30',
  });
  cek('regresi minor2: tgl_duapertiga 2026-02-30 ditolak 400', litmasTglMustahil.status === 400,
    `=${litmasTglMustahil.status}`);
  // Regresi minor 3: generate susulan hanya pengelola registrasi.
  const litmasTanpaSprint = await api(sv.base, admin.cookie, 'POST', '/api/litmas', {
    klien_id: klien.json.id, no_permintaan: '430/Lit.PB/08/XII/2026',
    pemohon: 'Lapas Kelas II A Salemba', jenis_litmas: 'PB', pk_id: pk2.json.id,
  });
  const kasubsiBkd = await api(sv.base, admin.cookie, 'POST', '/api/users', {
    username: 'kasubsibkd', nip: '199001012015011009', nama: 'Kasubsi BKD Uji',
    password: 'kasubsi123', peran: 'KASUBSI_BIMKEMAS', seksi: 'BKD',
  });
  const sesiKasubsiBkd = await login(sv.base, 'kasubsibkd', 'kasubsi123');
  const sprintPkPemilikBelumAda = await api(sv.base, sesiPk2.cookie, 'GET', `/api/litmas/${litmasTanpaSprint.json.id}/sprint`);
  cek('regresi minor3: PK pemilik sprint belum ada -> 404 ramah', sprintPkPemilikBelumAda.status === 404,
    `=${sprintPkPemilikBelumAda.status}`);
  const sprintKasubsiBelumAda = await api(sv.base, sesiKasubsiBkd.cookie, 'GET', `/api/litmas/${litmasTanpaSprint.json.id}/sprint`);
  cek('regresi minor3: Kasubsi seksi terkait tidak generate susulan (404)', sprintKasubsiBelumAda.status === 404,
    `=${sprintKasubsiBelumAda.status}`);
  const dbBelumAda = bacaDb(sandbox);
  const jumlahSprintBelum = dbBelumAda.prepare('SELECT COUNT(*) c FROM surat_perintah WHERE litmas_id=?').get(litmasTanpaSprint.json.id).c;
  dbBelumAda.close();
  cek('regresi minor3: tidak ada sprint tercipta oleh PK/Kasubsi', jumlahSprintBelum === 0, `=${jumlahSprintBelum}`);
  const sprintGenerateAdmin = await api(sv.base, admin.cookie, 'GET', `/api/litmas/${litmasTanpaSprint.json.id}/sprint`);
  cek('regresi minor3: Admin TU generate susulan 200', sprintGenerateAdmin.ok
    && sprintGenerateAdmin.teks.includes('SURAT PERINTAH'), `=${sprintGenerateAdmin.status}`);
  const sprintKasubsiSudahAda = await api(sv.base, sesiKasubsiBkd.cookie, 'GET', `/api/litmas/${litmasTanpaSprint.json.id}/sprint`);
  cek('regresi minor3: Kasubsi seksi terkait membuka sprint yang sudah ada 200', sprintKasubsiSudahAda.ok);

  // Upload scan ttd (admin) -> TERBIT.
  const fd = new FormData();
  fd.append('file', new Blob(['%PDF-1.4 uji'], { type: 'application/pdf' }), 'sprint-ttd.pdf');
  const rTtd = await fetch(`${sv.base}/api/litmas/${litmas.json.id}/sprint/${sprint1.id}/ttd`, {
    method: 'POST', headers: { Cookie: admin.cookie }, body: fd,
  });
  const dTtd = await rTtd.json().catch(() => ({}));
  cek('upload scan ttd -> TERBIT', rTtd.ok && dTtd.status === 'TERBIT', JSON.stringify(dTtd));
  await sv.berhenti();

  // ---------- Butir 5: mock gagal -> GAGAL, tugas tetap terbentuk ----------
  console.log('== Butir 5: mock gagal + kirim ulang ==');
  sv = await jalankanServer(sandbox, { FONNTE_TOKEN: 'token-uji', FONNTE_MOCK_MODE: 'gagal' });
  const admin2 = await login(sv.base, 'admin', 'admin123');
  const litmas2 = await api(sv.base, admin2.cookie, 'POST', '/api/litmas', {
    klien_id: klien.json.id, no_permintaan: '427/Lit.PB/08/XII/2026',
    pemohon: 'Lapas Kelas II A Salemba', jenis_litmas: 'PB', pk_id: pk1.json.id,
  });
  const tugas2 = await api(sv.base, admin2.cookie, 'POST', '/api/tugas', {
    pk_id: pk1.json.id, klien_id: klien.json.id, litmas_id: litmas2.json.id, jenis_tugas: 'Laksanakan Litmas PB',
  });
  cek('tugas tetap terbentuk saat Fonnte gagal', tugas2.ok && !!tugas2.json.id);
  const logGagal = await tungguLog(sandbox,
    "SELECT * FROM pengingat_log WHERE tugas_id=? AND jenis='PENUNJUKAN'", [tugas2.json.id]);
  cek('pengingat_log GAGAL tercatat', !!logGagal && logGagal.status === 'GAGAL', JSON.stringify(logGagal));
  const daftarGagal = await api(sv.base, admin2.cookie, 'GET', '/api/pengingat?status=GAGAL');
  cek('GET /api/pengingat (Admin TU) memuat yang gagal',
    daftarGagal.ok && (daftarGagal.json.rows || []).some(r => r.id === logGagal.id));
  // Regresi major: alih tugas2 ke PK2; kirim-ulang log lama harus
  // menyasar PK baru, bukan penerima lama.
  const alih2 = await api(sv.base, admin2.cookie, 'PUT', `/api/tugas/${tugas2.json.id}`, {
    pk_id: pk2.json.id, alasan_alih: 'uji alih kirim ulang',
  });
  cek('regresi major: alih tugas2 ke PK baru berhasil', alih2.ok, JSON.stringify(alih2.json));
  const kirimUlangAdmin = await api(sv.base, admin2.cookie, 'POST', `/api/pengingat/${logGagal.id}/kirim-ulang`, {});
  cek('kirim ulang oleh Admin TU ditolak (Registrasi saja)', kirimUlangAdmin.status === 403, `=${kirimUlangAdmin.status}`);
  await sv.berhenti();

  sv = await jalankanServer(sandbox, { FONNTE_TOKEN: 'token-uji', FONNTE_MOCK_MODE: 'sukses' });
  const kasubsi = await login(sv.base, 'kasubsi_reg', 'reg123');
  cek('login Kasubsi Registrasi sandbox', kasubsi.ok, `=${kasubsi.status}`);
  const kirimUlang = await api(sv.base, kasubsi.cookie, 'POST', `/api/pengingat/${logGagal.id}/kirim-ulang`, {});
  cek('kirim ulang Registrasi -> TERKIRIM', kirimUlang.ok && kirimUlang.json.status === 'TERKIRIM',
    JSON.stringify(kirimUlang.json));
  const dbKirimUlang = bacaDb(sandbox);
  const logKirimUlang = dbKirimUlang.prepare('SELECT pk_id, target FROM pengingat_log WHERE id=?').get(logGagal.id);
  dbKirimUlang.close();
  cek('regresi major: kirim-ulang menyasar PK baru (pk_id + target nomor PK2)',
    Number(logKirimUlang.pk_id) === Number(pk2.json.id) && logKirimUlang.target === '6281345678901',
    JSON.stringify(logKirimUlang));
  await sv.berhenti();

  // ---------- Butir 5/8: tanpa token -> DILEWATI, server normal ----------
  console.log('== Butir 5/8: tanpa token ==');
  sv = await jalankanServer(sandbox, {});
  cek('log start mencatat pengingat nonaktif (sekali)',
    (sv.keluaran().match(/Pengingat WhatsApp belum aktif/g) || []).length === 1, sv.keluaran().slice(-500));
  const admin3 = await login(sv.base, 'admin', 'admin123');
  cek('server start normal tanpa token', admin3.ok);
  const litmas3 = await api(sv.base, admin3.cookie, 'POST', '/api/litmas', {
    klien_id: klien.json.id, no_permintaan: '428/Lit.PB/08/XII/2026',
    pemohon: 'Lapas Kelas II A Salemba', jenis_litmas: 'PB', pk_id: pk1.json.id,
    deadline: tambahHariKerjaUji(3),
  });
  const tugas3 = await api(sv.base, admin3.cookie, 'POST', '/api/tugas', {
    pk_id: pk1.json.id, klien_id: klien.json.id, litmas_id: litmas3.json.id, jenis_tugas: 'Laksanakan Litmas PB',
  });
  cek('tugas tetap terbentuk tanpa token', tugas3.ok && !!tugas3.json.id);
  const logLewat = await tungguLog(sandbox,
    "SELECT * FROM pengingat_log WHERE tugas_id=? AND jenis='PENUNJUKAN'", [tugas3.json.id]);
  cek('pengingat_log DILEWATI tanpa token', !!logLewat && logLewat.status === 'DILEWATI', JSON.stringify(logLewat));
  await sv.berhenti();

  // ---------- Sapu deadline H-3 + dedupe per tanggal ----------
  console.log('== Sapu deadline H-3 + dedupe ==');
  // Regresi major: alihkan tugas3 (deadline H+3, PK1) ke PK2 sebelum sapu;
  // pengingat deadline harus menyasar PK baru.
  sv = await jalankanServer(sandbox, { FONNTE_TOKEN: 'token-uji', FONNTE_MOCK_MODE: 'sukses' });
  const adminAlihSapu = await login(sv.base, 'admin', 'admin123');
  const alih3 = await api(sv.base, adminAlihSapu.cookie, 'PUT', `/api/tugas/${tugas3.json.id}`, {
    pk_id: pk2.json.id, alasan_alih: 'uji alih sebelum sapu deadline',
  });
  cek('regresi major: alih tugas3 sebelum sapu berhasil', alih3.ok, JSON.stringify(alih3.json));
  await sv.berhenti();
  sv = await jalankanServer(sandbox, { FONNTE_TOKEN: 'token-uji', FONNTE_MOCK_MODE: 'sukses', FONNTE_SAPU_SEKARANG: '1' });
  const logH3 = await tungguLog(sandbox,
    "SELECT * FROM pengingat_log WHERE litmas_id=? AND jenis='DEADLINE_H3'", [litmas3.json.id]);
  cek('sapu deadline: DEADLINE_H3 TERKIRIM (mock)', !!logH3 && logH3.status === 'TERKIRIM', JSON.stringify(logH3));
  cek('regresi major: sapu deadline menyasar PK baru setelah alih',
    !!logH3 && Number(logH3.pk_id) === Number(pk2.json.id) && logH3.target === '6281345678901',
    JSON.stringify(logH3));
  await sv.berhenti();
  sv = await jalankanServer(sandbox, { FONNTE_TOKEN: 'token-uji', FONNTE_MOCK_MODE: 'sukses', FONNTE_SAPU_SEKARANG: '1' });
  await tidur(2500);
  const dbH3 = bacaDb(sandbox);
  const jumlahH3 = dbH3.prepare("SELECT COUNT(*) c FROM pengingat_log WHERE litmas_id=? AND jenis='DEADLINE_H3'").get(litmas3.json.id).c;
  dbH3.close();
  cek('sapu ulang hari yang sama: tetap 1 baris (dedupe)', jumlahH3 === 1, `=${jumlahH3}`);
  await sv.berhenti();
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}

// ---------- Butir 1/9: migrasi DB lama + angka dashboard tidak berubah ----------
console.log('== Butir 1/9: migrasi DB terintegrasi (salinan) + dashboard ==');
if (existsSync('data/monalisa.db')) {
  const hitung = (db) => ({
    klien: db.prepare('SELECT COUNT(*) c FROM klien').get().c,
    litmas: db.prepare('SELECT COUNT(*) c FROM litmas').get().c,
    users: db.prepare('SELECT COUNT(*) c FROM users').get().c,
    md5Klien: createHash('md5').update(db.prepare('SELECT id FROM klien ORDER BY id').all().map(r => r.id).join(',')).digest('hex'),
  });
  const { DatabaseSync } = require('node:sqlite');
  const dbSebelum = new DatabaseSync('data/monalisa.db', { readOnly: true });
  const sebelum = hitung(dbSebelum);
  dbSebelum.close();
  const sandboxLama = buatSandbox('data/monalisa.db');
  try {
    const sv = await jalankanServer(sandboxLama, {});
    const admin = await login(sv.base, 'admin', 'admin123');
    cek('login admin DB terintegrasi (salinan)', admin.ok, `=${admin.status}`);
    const dash = await api(sv.base, admin.cookie, 'GET', '/api/dashboard');
    cek('GET /api/dashboard 200', dash.ok, `=${dash.status}`);
    const d = dash.json || {};
    console.log(`  dashboard: total=${d.totalKlien} aktif=${d.klienAktif} berakhir=${d.klienBerakhir} (bebas murni=${d.klienBebasMurni}) belum=${d.klienBelumAktif}`);
    cek('dashboard total = jumlah klien DB', Number(d.totalKlien) === sebelum.klien, `=${d.totalKlien} vs ${sebelum.klien}`);
    cek('aktif + berakhir + belum aktif + litmas saja = total',
      Number(d.klienAktif) + Number(d.klienBerakhir) + Number(d.klienBelumAktif) + Number(d.klienLitmasSaja) === Number(d.totalKlien));
    const hariIni = new Date().toISOString().slice(0, 10);
    if (hariIni === '2026-12-12') {
      // v1.28 + revisi koreksi Fayhsa: pembimbingan hanya Diversi/PB/CB/CMB;
      // riwayat hanya Asimilasi/Pengawasan/Mutasi -> Bebas Murni/Belum aktif.
      cek('angka acuan 12 Des 2026 (9.691 / 2.057 / 3.952 / 1.010 / 1.392 / litmas saja 2.290)',
        d.totalKlien === 9691 && d.klienAktif === 2057 && d.klienBerakhir === 3952
        && d.klienBebasMurni === 1010 && d.klienBelumAktif === 1392 && d.klienLitmasSaja === 2290, JSON.stringify({
          total: d.totalKlien, aktif: d.klienAktif, berakhir: d.klienBerakhir,
          bebas: d.klienBebasMurni, belum: d.klienBelumAktif }));
    } else {
      console.log(`  SKIP angka absolut acuan (tanggal uji ${hariIni}, bukan 2026-12-12) — delta di bawah yang dikunci`);
    }
    await sv.berhenti();
    const dbSesudah = new DatabaseSync(path.join(sandboxLama, 'data', 'monalisa.db'), { readOnly: true });
    const sesudah = hitung(dbSesudah);
    cek('migrasi tanpa kehilangan baris (klien/litmas/users sama)',
      sesudah.klien === sebelum.klien && sesudah.litmas === sebelum.litmas && sesudah.users === sebelum.users,
      JSON.stringify({ sebelum, sesudah }));
    cek('md5 id klien sama sebelum/sesudah migrasi', sesudah.md5Klien === sebelum.md5Klien);
    const kolom = (t) => dbSesudah.prepare(`PRAGMA table_info(${t})`).all().map(c => c.name);
    cek('kolom users.no_telp ada', kolom('users').includes('no_telp'));
    cek('kolom penjamin.pekerjaan ada', kolom('penjamin').includes('pekerjaan'));
    cek('kolom litmas.tgl_duapertiga + sprint_url ada',
      kolom('litmas').includes('tgl_duapertiga') && kolom('litmas').includes('sprint_url'));
    const tabel = dbSesudah.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('surat_perintah','pengingat_log')").all().map(r => r.name);
    cek('tabel surat_perintah + pengingat_log ada', tabel.length === 2, tabel.join(','));
    dbSesudah.close();
  } finally {
    rmSync(sandboxLama, { recursive: true, force: true });
  }
} else {
  console.log('  SKIP data/monalisa.db tidak ditemukan — uji migrasi DB lama dilewati');
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
