// Uji v1.72 — Daftar Anev Bisa Dipilih (keluhan Fayhsa 16 Des 2026:
// "anevnya belum ada yang bisa dipilih" saat Litmas 2026 Mode
// Simulasi unggah draft). Akar reproduksi: seed hanya Fayhsa (Ahli
// Muda) + pk_anak (Ahli Pertama) -> calon penulis Fayhsa [].
// v1.72: akun pemeriksa contoh khusus simulasi (anev_muda,
// anev_madya, anev_madya2; nonaktif di luar simulasi), pool dari
// jenjang efektif, pesan dropdown kosong yang jelas. Aturan anev
// tidak dilonggarkan (Muda/Madya, >= penulis, bukan diri sendiri).
// Jalankan dari root salinan uji: node tools/test-v172.mjs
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

console.log('== Sintaks + versi + definisi + statis ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.86';"));
cek('definisi v1.72 di AGENTS.md sebelum Sebelum push, akar tercatat',
  agents.indexOf('## Definisi v1.72') >= 0
  && agents.indexOf('## Definisi v1.72') < agents.indexOf('## Sebelum push')
  && agents.includes('Daftar Anev Bisa Dipilih')
  && agents.includes('calon: []'));
cek('akun contoh simulasi + migrateV172 + nonaktif luar simulasi',
  srv.includes('AKUN_ANEV_CONTOH_V172')
  && srv.includes("username: 'anev_muda'") && srv.includes("username: 'anev_madya2'")
  && srv.includes('function migrateV172()')
  && srv.includes("UPDATE users SET aktif=0 WHERE id=?"));
cek('pool jenjang efektif di adalah/calon/beban',
  srv.includes('JABATAN_ANEV.includes(jenjangEfektifPK(userRow))')
  && srv.includes('.filter(u => adalahPemeriksaAnev(u))')
  && !srv.includes("jabatan_fungsional IN ('PK_MUDA','PK_MADYA') ORDER BY nama"));
cek('UI pesan calon kosong dua pintu + endpoint info penulis/pool',
  app.includes('function pesanCalonAnevKosong(d)')
  && (app.match(/pesanCalonAnevKosong\(d\)/g) || []).length >= 2
  && srv.includes('penulis_jabatan_label') && srv.includes('jumlah_pool_anev'));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v172-'));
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
let portBerikut = 33172 + Math.floor(Math.random() * 200);
async function jalankanServer(dir, envTambahan = {}) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v172', NODE_ENV: 'test', TZ: 'Asia/Jakarta', ...envTambahan };
  delete env.FONNTE_TOKEN; delete env.FONNTE_MOCK_MODE; delete env.FONNTE_SAPU_SEKARANG;
  delete env.MONALISA_CONFIG_INSTANSI;
  if (!('MONALISA_MODE_SIMULASI' in envTambahan)) delete env.MONALISA_MODE_SIMULASI;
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
    { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Uji 172' });
  await api(base, reg.cookie, 'PUT', `/api/registrasi/${rg.json.id}`, { klien_id: k.json.id });
  const fd = new FormData();
  fd.append('file', new Blob(['%PDF-1.4 usulan uji'], { type: 'application/pdf' }), 'usulan-172.pdf');
  const up = await fetch(`${base}/api/klien/${k.json.id}/dokumen-usulan`,
    { method: 'POST', headers: { Cookie: reg.cookie }, body: fd });
  const upJson = await up.json().catch(() => ({}));
  const assign = await api(base, reg.cookie, 'POST', `/api/klien/${k.json.id}/layanan`,
    { registrasi_id: rg.json.id, jenis_layanan: 'Litmas PB', program: 'PB',
      jenis_penyerahan: 'LITMAS', pemohon: 'Lapas Uji 172',
      tgl_permintaan: tgl, tgl_diterima: tgl, tgl_mulai: tgl,
      no_permintaan: noPermintaan, dokumen_usulan_id: upJson.id });
  if (!assign.ok) throw new Error('assign gagal: ' + assign.teks.slice(0, 300));
  const tugas = await api(base, reg.cookie, 'POST', '/api/tugas',
    { pk_id: penulis.id, klien_id: k.json.id, registrasi_id: rg.json.id,
      litmas_id: assign.json.litmas_id, jenis_tugas: 'Litmas PB' });
  if (!tugas.ok) throw new Error('tugas gagal: ' + tugas.teks.slice(0, 300));
  return { klienId: k.json.id, litmasId: assign.json.litmas_id, tugasId: tugas.json.id };
}
const namaCalon = (d) => (d.calon || []).map(c => c.nama);

const dir = buatSandbox();
let sv = await jalankanServer(dir, { MONALISA_MODE_SIMULASI: '1' });
try {
  console.log('== Mode Simulasi: calon anev Litmas 2026 terisi ==');
  const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
  const fay = await login(sv.base, 'fayhsa', 'fayhsa123');
  const anak = await login(sv.base, 'pk_anak', 'pk123');
  const madya = await login(sv.base, 'anev_madya', 'anev123');
  cek('login pemeriksa contoh anev_madya (wajib ganti password) + jenjang Madya',
    madya.ok && madya.body.user.jabatan_fungsional === 'PK_MADYA'
    && madya.body.user.mode_simulasi === 1, JSON.stringify(madya.body).slice(0, 200));
  const A = await buatTugasLitmas(sv.base, reg, fay, 'Klien Uji 172 Fayhsa', '1721/Lit.PB/04/VI/2026', '2026-06-04');
  const calonA = (await api(sv.base, fay.cookie, 'GET', `/api/litmas/${A.litmasId}/anev/calon`)).json;
  cek('penulis Fayhsa Ahli Muda: calon = contoh Muda+Madya+Madya2, tanpa diri/Pertama',
    calonA.dianggap_lulus === 0
    && namaCalon(calonA).some(n => n.includes('Ahli Muda (CONTOH)'))
    && namaCalon(calonA).some(n => n === 'Pemeriksa Anev Ahli Madya (CONTOH)')
    && namaCalon(calonA).some(n => n.includes('Ahli Madya 2 (CONTOH)'))
    && !namaCalon(calonA).includes('Fayhsa')
    && !namaCalon(calonA).some(n => n.includes('PK Anak'))
    && calonA.penulis_jabatan_label === 'Pembimbing Kemasyarakatan Ahli Muda'
    && calonA.jumlah_pool_anev >= 4, JSON.stringify(calonA).slice(0, 300));
  const B = await buatTugasLitmas(sv.base, reg, anak, 'Klien Uji 172 Anak', '1722/Lit.PB/04/VI/2026', '2026-06-04');
  const calonB = (await api(sv.base, anak.cookie, 'GET', `/api/litmas/${B.litmasId}/anev/calon`)).json;
  cek('penulis Ahli Pertama: calon memuat Fayhsa + contoh Muda/Madya',
    namaCalon(calonB).includes('Fayhsa') && namaCalon(calonB).length >= 4,
    JSON.stringify(namaCalon(calonB)));
  const C = await buatTugasLitmas(sv.base, reg, madya, 'Klien Uji 172 Madya', '1723/Lit.PB/04/VI/2026', '2026-06-04');
  const calonC = (await api(sv.base, madya.cookie, 'GET', `/api/litmas/${C.litmasId}/anev/calon`)).json;
  cek('penulis Ahli Madya contoh: calon hanya sesama Madya (Madya2)',
    namaCalon(calonC).length === 1 && namaCalon(calonC)[0].includes('Ahli Madya 2'),
    JSON.stringify(namaCalon(calonC)));

  console.log('== Pool jenjang efektif dari pangkat (jabatan_fungsional kosong) ==');
  const dbUji = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const hash = dbUji.prepare("SELECT password_hash FROM users WHERE username='anev_madya'").get().password_hash;
  dbUji.prepare(`INSERT INTO users (username,password_hash,nama,peran,seksi,jabatan_fungsional,pangkat_golongan,jabatan,aktif,must_change_password)
    VALUES ('pk_pangkat',?,'PK Pangkat Saja Uji','PK','BKD',NULL,'Pembina (IV/a)','Pembimbing Kemasyarakatan',1,0)`).run(hash);
  dbUji.close();
  const calonA2 = (await api(sv.base, fay.cookie, 'GET', `/api/litmas/${A.litmasId}/anev/calon`)).json;
  cek('PK pangkat IV/a tanpa jabatan_fungsional masuk calon berlabel Ahli Madya',
    (calonA2.calon || []).some(c => c.nama === 'PK Pangkat Saja Uji'
      && c.jabatan_label === 'Pembimbing Kemasyarakatan Ahli Madya'),
    JSON.stringify(namaCalon(calonA2)));

  console.log('== Draft Litmas 2026 + pilih anev contoh -> klaim -> Layak ==');
  const besok = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const mulai = await api(sv.base, fay.cookie, 'PUT', `/api/tugas/${A.tugasId}`,
    { status: 'DIPROSES', rencana_tanggal_pelaksanaan: besok });
  cek('Mulai + rencana diterima (simulasi Litmas 2026)', mulai.ok, mulai.teks.slice(0, 160));
  const fdBukti = new FormData();
  fdBukti.append('foto_bukti', new Blob([JPG], { type: 'image/jpeg' }), 'foto-172.jpg');
  fdBukti.append('surat_srikandi', new Blob(['%PDF-1.4 surat tugas uji'], { type: 'application/pdf' }), 'surat-172.pdf');
  const bukti = await fetch(`${sv.base}/api/litmas/${A.litmasId}/bukti-pelaksanaan`,
    { method: 'POST', headers: { Cookie: fay.cookie }, body: fdBukti });
  cek('unggah bukti foto+surat tersimpan', bukti.ok, (await bukti.clone().text()).slice(0, 160));
  const pemeriksaMadya = (calonA.calon || []).find(c => c.nama === 'Pemeriksa Anev Ahli Madya (CONTOH)');
  const fdDraft = new FormData();
  fdDraft.append('file', new Blob(['%PDF-1.4 laporan draft uji'], { type: 'application/pdf' }), 'draft-172.pdf');
  fdDraft.append('pemeriksa_id', String(pemeriksaMadya.id));
  const draftR = await fetch(`${sv.base}/api/litmas/${A.litmasId}/laporan-draft`,
    { method: 'POST', headers: { Cookie: fay.cookie }, body: fdDraft });
  const draft = await draftR.json().catch(() => ({}));
  cek('unggah draft memilih anev_madya tersimpan + penugasan',
    draftR.ok && draft.pemeriksa && draft.pemeriksa.nama === 'Pemeriksa Anev Ahli Madya (CONTOH)',
    JSON.stringify(draft).slice(0, 240));
  const klaim = await api(sv.base, madya.cookie, 'POST', `/api/litmas/${A.litmasId}/anev/klaim`, {});
  cek('pemeriksa contoh klaim tugas anev', klaim.ok, klaim.teks.slice(0, 160));
  const putus = await api(sv.base, madya.cookie, 'POST', `/api/litmas/${A.litmasId}/anev`,
    { hasil: 'LAYAK_SIDANG', catatan: 'Layak uji v172' });
  cek('pemeriksa contoh putusan Layak Sidang', putus.ok, putus.teks.slice(0, 200));
} finally { await sv.berhenti(); }

console.log('== Start tanpa simulasi: contoh nonaktif, pool produksi bersih ==');
sv = await jalankanServer(dir);
try {
  const loginContoh = await loginMentah(sv.base, 'anev_muda', 'anev123X1');
  const loginContoh2 = await loginMentah(sv.base, 'anev_muda', 'anev123');
  cek('akun contoh tidak bisa login di luar Mode Simulasi',
    !loginContoh.ok && !loginContoh2.ok, `${loginContoh.status}/${loginContoh2.status}`);
  const fay = await login(sv.base, 'fayhsa', 'fayhsa123');
  const litmas = (await api(sv.base, fay.cookie, 'GET', '/api/litmas?tahun=2026')).json;
  const baris = (litmas.rows || litmas || []).find(l => String(l.no_permintaan || '').startsWith('1721/'));
  const calon = baris ? (await api(sv.base, fay.cookie, 'GET', `/api/litmas/${baris.id}/anev/calon`)).json : {};
  // v1.74: episode aktif 2026 alur penuh di produksi; akun contoh
  // simulasi tetap tidak masuk pool produksi.
  cek('produksi: Litmas 2026 aktif alur penuh (v1.74) + calon tanpa akun contoh',
    calon.dianggap_lulus === 0 && !namaCalon(calon).some(n => n.includes('(CONTOH)')),
    JSON.stringify(calon).slice(0, 240));
} finally { await sv.berhenti(); }

console.log('== Start simulasi lagi di DB sama: contoh aktif, password tetap ==');
sv = await jalankanServer(dir, { MONALISA_MODE_SIMULASI: '1' });
try {
  const madyaLagi = await loginMentah(sv.base, 'anev_madya', 'anev123X1');
  cek('anev_madya aktif lagi, password hasil ganti tidak direset',
    madyaLagi.ok && madyaLagi.body.user.mode_simulasi === 1,
    JSON.stringify(madyaLagi.body).slice(0, 160));
} finally { await sv.berhenti(); }

console.log(`\nHasil test-v172: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
