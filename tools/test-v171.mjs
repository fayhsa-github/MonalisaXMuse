// Uji v1.71 — Tombol Unggah Bukti Pelaksanaan Jelas (keluhan Fayhsa
// 16 Des 2026 14:31 WIB "Kok gak ada field upload bukti pelaksanaan
// pk?"): alur sah 2027 benar sesudah Mulai, tetapi tugas belum Mulai
// tidak menyebut bukti dan tugas Litmas <=2026 tidak punya pintu
// unggah bukti di Tugas Saya sama sekali. v1.71: tombol berlabel
// "📎 Unggah Bukti Pelaksanaan" di tiap tugas Litmas belum selesai
// (2027 sesudah Mulai; sebelum Mulai "▶ Mulai + Unggah Bukti
// Pelaksanaan"; <=2026 modal bukti-saja tanpa draft/Anev).
// Penyesuaian v1.71 (Fayhsa 16 Des 2026 15:16 WIB): jabatan semua
// PK jenjang lengkap Pembimbing Kemasyarakatan Ahli Pertama/Muda/
// Madya/Utama — Fayhsa Penata Tingkat I (III/d) Ahli Muda, NIP
// kosong tidak dikarang; konsisten profil, daftar user, sprint
// surat perintah (placeholder JabatanPK jabatan_pk + lokal/SPD),
// pool/beban anev, Monitoring; migrasi DB lama idempoten.
// Jalankan dari root salinan uji: node tools/test-v171.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';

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

console.log('== Sintaks + versi + definisi + UI statis ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.88';"));
cek('definisi v1.71 di AGENTS.md sebelum Sebelum push, akar tercatat',
  agents.indexOf('## Definisi v1.71') >= 0
  && agents.indexOf('## Definisi v1.71') < agents.indexOf('## Sebelum push')
  && agents.includes('Tombol Unggah Bukti Pelaksanaan Jelas')
  && agents.includes('14:31 WIB'));
cek('UI: tombol bukti eksplisit + pintu draft tugas SELESAI (v1.74) + label Mulai menyebut bukti',
  app.includes('📎 Unggah Bukti Pelaksanaan')
  && app.includes('▶ Mulai + Unggah Bukti Pelaksanaan')
  && app.includes("t.status !== 'SELESAI' || (alurBaru && pel && !pel.laporan_draft)")
  && app.includes('📎 Unggah Draft Litmas')
  && app.includes('Unggah Bukti Pelaksanaan — Langkah Tugas')
  && !app.includes('>Langkah Tugas</button>'));
cek('UI: modal langkah bukti+draft/Anev alur penuh (v1.74), field foto+surat tetap',
  app.includes('alurBaruModal')
  && app.includes('Unggah foto + surat Srikandi di sini.')
  && app.includes('id="mLangkahFoto"') && app.includes('id="mLangkahSurat"')
  && app.includes('if (alurBaruModal && !pel.pemeriksa)'));
cek('UI: arahan unggah di Profil/detail dihapus (v1.80 bersih), tombol Tugas Saya tetap',
  app.includes('📎 Unggah Bukti Pelaksanaan')
  && !app.includes('tombol 📎 Unggah Bukti Pelaksanaan')
  && !app.includes('Ke Tugas Saya → Langkah Tugas'));
cek('satu pintu tetap: hanya satu fetch bukti-pelaksanaan, gerbang server utuh',
  (app.match(/bukti-pelaksanaan/g) || []).length === 1
  && srv.includes('SATU PINTU bukti pelaksanaan')
  && srv.includes('pintu kedua bukti DITUTUP'));
cek('label kanonis Ahli lengkap server+FE+REF, helper+migrasi v1.71 ada',
  srv.includes("PK_MUDA: 'Pembimbing Kemasyarakatan Ahli Muda'")
  && srv.includes("PK_MADYA: 'Pembimbing Kemasyarakatan Ahli Madya'")
  && app.includes("PK_PERTAMA: 'Pembimbing Kemasyarakatan Ahli Pertama'")
  && app.includes("'Pembimbing Kemasyarakatan Ahli Utama'")
  && srv.includes('function jenjangEfektifPK') && srv.includes('function migrateV171')
  && agents.includes('Penyesuaian v1.71 — Jabatan PK Jenjang Lengkap')
  && agents.includes('Penata Tingkat I (III/d)'));
cek('placeholder JabatanPK + sprint lokal diturunkan helper efektif',
  srv.includes('jabatan_pk: pk && pk.peran === \'PK\' ? labelJabatanPK(pk)')
  && srv.includes('const jabatanPk = pk && pk.peran === \'PK\' ? labelJabatanPK(pk)')
  && !srv.includes("jabatan_pk: pk && pk.jabatan"));
cek('satu tombol sprint: label terlarang hilang, Surat Perintah (Sprint) DRAFT/TERBIT satu pintu',
  !app.includes('Sprint Lokal (Cadangan)') && !app.includes('Tambah Sprint')
  && !app.includes('Lokal (Cadangan)') && !app.includes('Buka Draft Sprint')
  && !srv.includes('Sprint Lokal (Cadangan)')
  && app.includes("const label = 'Surat Perintah (Sprint) ' + status;")
  && (app.match(/function sprintButtonsHTML/g) || []).length === 1
  && app.includes('sprintButtonsHTML(p.litmas_id, p.sprint)')
  && app.includes('sprintButtonsHTML(a.litmas_id, a.sprint, true)')
  && app.includes('Upload Scan TTD'));
cek('tombol Selesai hanya non-Litmas DIPROSES; Litmas tanpa selesai manual (hint arahan dihapus v1.80)',
  app.includes("!t.litmas_id && t.status === 'DIPROSES'")
  && !app.includes('Alur penuh semua tahun untuk episode tugas aktif'));
cek('mode simulasi: env saklar + banner + flag API + teks menyesuaikan',
  srv.includes("process.env.MONALISA_MODE_SIMULASI === '1'")
  && srv.includes('Mode Simulasi — alur penuh Anev + Sidang TPP untuk semua tahun')
  && srv.includes('mode_simulasi: MODE_SIMULASI ? 1 : 0')
  && app.includes('function modeSimulasi()')
  && app.includes('modeSimulasiBanner')
  && readFileSync('public/index.html', 'utf8').includes('Mode Simulasi — alur penuh Anev + Sidang TPP untuk semua tahun'));
cek('teks terlihat lama PK Muda/Madya/Pertama/Utama hilang dari UI+pesan',
  !/PK (Muda|Madya|Pertama|Utama)/.test(app)
  && !srv.includes("'PK Pertama'") && !srv.includes('PK Muda/PK Madya yang'));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v171-'));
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
let portBerikut = 33171 + Math.floor(Math.random() * 200);
async function jalankanServer(dir, envTambahan = {}) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v171', NODE_ENV: 'test', TZ: 'Asia/Jakarta', ...envTambahan };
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
async function unggahBukti(base, cookie, litmasId, namaFoto) {
  const fd = new FormData();
  fd.append('foto_bukti', new Blob([JPG], { type: 'image/jpeg' }), namaFoto);
  fd.append('surat_srikandi', new Blob(['%PDF-1.4 surat tugas uji'], { type: 'application/pdf' }), 'surat-srikandi-171.pdf');
  const r = await fetch(`${base}/api/litmas/${litmasId}/bukti-pelaksanaan`,
    { method: 'POST', headers: { Cookie: cookie }, body: fd });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* abaikan */ }
  return { ok: r.ok, status: r.status, json, teks };
}
async function buatTugasLitmas(base, reg, penulis, namaKlien, noPermintaan, tgl) {
  const k = await api(base, reg.cookie, 'POST', '/api/klien',
    { nama: namaKlien, kategori: 'Dewasa', jenis_program: 'PB' });
  const rg = await api(base, reg.cookie, 'POST', '/api/registrasi',
    { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Uji 171' });
  await api(base, reg.cookie, 'PUT', `/api/registrasi/${rg.json.id}`, { klien_id: k.json.id });
  const fd = new FormData();
  fd.append('file', new Blob(['%PDF-1.4 usulan uji'], { type: 'application/pdf' }), 'usulan-171.pdf');
  const up = await fetch(`${base}/api/klien/${k.json.id}/dokumen-usulan`,
    { method: 'POST', headers: { Cookie: reg.cookie }, body: fd });
  const upJson = await up.json().catch(() => ({}));
  const assign = await api(base, reg.cookie, 'POST', `/api/klien/${k.json.id}/layanan`,
    { registrasi_id: rg.json.id, jenis_layanan: 'Litmas PB', program: 'PB',
      jenis_penyerahan: 'LITMAS', pemohon: 'Lapas Uji 171',
      tgl_permintaan: tgl, tgl_diterima: tgl, tgl_mulai: tgl,
      no_permintaan: noPermintaan, dokumen_usulan_id: upJson.id });
  if (!assign.ok) throw new Error('assign gagal: ' + assign.teks.slice(0, 300));
  const tugas = await api(base, reg.cookie, 'POST', '/api/tugas',
    { pk_id: penulis.id, klien_id: k.json.id, registrasi_id: rg.json.id,
      litmas_id: assign.json.litmas_id, jenis_tugas: 'Litmas PB' });
  if (!tugas.ok) throw new Error('tugas gagal: ' + tugas.teks.slice(0, 300));
  return { klienId: k.json.id, litmasId: assign.json.litmas_id, tugasId: tugas.json.id };
}

const dirUji171 = buatSandbox();
let sv = await jalankanServer(dirUji171);
try {
  const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
  const penulis = await login(sv.base, 'fayhsa', 'fayhsa123');
  const A = await buatTugasLitmas(sv.base, reg, penulis, 'Klien Uji 171 2027',
    'WP.10.PAS.8/PK.07.01/171/777/2027', '2027-01-04');
  const B = await buatTugasLitmas(sv.base, reg, penulis, 'Klien Uji 171 2026',
    'WP.10.PAS.8/PK.07.01/171/888/2026', '2026-06-04');
  cek('fixture Litmas 2027 + 2026 + tugas penulis', !!A.litmasId && !!B.litmasId);

  console.log('== Gerbang server tetap (tidak dilonggarkan v1.71) ==');
  const sebelumMulai = await unggahBukti(sv.base, penulis.cookie, A.litmasId, 'foto-171-2027.jpg');
  cek('Litmas 2027 belum Mulai: unggah bukti ditolak berarahan Tugas Saya',
    !sebelumMulai.ok && /sesudah tugas dimulai/.test(sebelumMulai.json?.error || ''),
    sebelumMulai.teks.slice(0, 160));
  const nonPenulis = await unggahBukti(sv.base, reg.cookie, B.litmasId, 'foto-171-registrasi.jpg');
  cek('non-penulis (Registrasi) unggah bukti Litmas 2026 ditolak 403',
    nonPenulis.status === 403, nonPenulis.teks.slice(0, 160));

  console.log('== Pintu bukti Litmas 2026 (baru di UI v1.71) ==');
  // v1.74 alur penuh normal: Litmas 2026 aktif Mulai + rencana dulu.
  const besokB = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  await api(sv.base, penulis.cookie, 'PUT', `/api/tugas/${B.tugasId}`,
    { status: 'DIPROSES', rencana_tanggal_pelaksanaan: besokB });
  const bUp = await unggahBukti(sv.base, penulis.cookie, B.litmasId, 'foto-171-2026.jpg');
  cek('penulis unggah foto+surat Litmas 2026 aktif tersimpan sesudah Mulai (v1.74)',
    bUp.ok && bUp.json?.pelaksanaan?.foto?.nama_asli === 'foto-171-2026.jpg'
    && !!bUp.json?.pelaksanaan?.surat_srikandi, bUp.teks.slice(0, 200));
  const rowsB = (await api(sv.base, penulis.cookie, 'GET', '/api/tugas')).json;
  const tugasB = (rowsB.rows || rowsB).find(t => t.id === B.tugasId);
  const meDefault = (await api(sv.base, penulis.cookie, 'GET', '/api/me')).json;
  const litBDefault = (await api(sv.base, penulis.cookie, 'GET', `/api/litmas/${B.litmasId}`)).json;
  cek('default OFF: mode_simulasi=0, Litmas 2026 aktif alur penuh tanpa simulasi (v1.74)',
    meDefault.mode_simulasi === 0 && meDefault.user.mode_simulasi === 0
    && litBDefault.anev_dianggap_lulus === 0 && litBDefault.dianggap_selesai === 0);
  cek('Tugas Saya API: tugas 2026 aktif alur_baru=1, bukti tampil di pelaksanaan',
    tugasB?.pelaksanaan?.alur_baru === 1
    && tugasB?.pelaksanaan?.foto?.nama_asli === 'foto-171-2026.jpg');

  console.log('== Alur sah 2027: Mulai + rencana -> unggah tersimpan ==');
  const besok = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const mulai = await api(sv.base, penulis.cookie, 'PUT', `/api/tugas/${A.tugasId}`,
    { status: 'DIPROSES', rencana_tanggal_pelaksanaan: besok });
  cek('Mulai + rencana tanggal masa depan diterima', mulai.ok, mulai.teks.slice(0, 160));
  const aUp = await unggahBukti(sv.base, penulis.cookie, A.litmasId, 'foto-171-2027.jpg');
  cek('sesudah Mulai unggah foto+surat tersimpan + checklist tercentang',
    aUp.ok && aUp.json?.pelaksanaan?.foto?.nama_asli === 'foto-171-2027.jpg'
    && (aUp.json?.pelaksanaan?.checklist || []).filter(c => c.selesai).length >= 3,
    aUp.teks.slice(0, 200));
  console.log('== Jabatan PK jenjang lengkap: seed + profil + daftar user ==');
  const admin = await login(sv.base, 'admin', 'admin123');
  const profilFayhsa = (await api(sv.base, penulis.cookie, 'GET', '/api/profil')).json.user;
  cek('seed Fayhsa profil: III/d + Ahli Muda + NIP kosong (tidak dikarang)',
    profilFayhsa.pangkat_golongan === 'Penata Tingkat I (III/d)'
    && profilFayhsa.jabatan === 'Pembimbing Kemasyarakatan Ahli Muda'
    && profilFayhsa.jabatan_fungsional === 'PK_MUDA'
    && profilFayhsa.jabatan_fungsional_label === 'Pembimbing Kemasyarakatan Ahli Muda'
    && !profilFayhsa.nip, JSON.stringify(profilFayhsa).slice(0, 260));
  const ambilUsers = async () => (await api(sv.base, admin.cookie, 'GET', '/api/users')).json;
  let daftarUser = await ambilUsers();
  const userDari = (username) => daftarUser.find(u => u.username === username) || {};
  cek('daftar user: Fayhsa Ahli Muda, pk_anak Ahli Pertama tanpa pangkat/NIP karangan',
    userDari('fayhsa').jabatan === 'Pembimbing Kemasyarakatan Ahli Muda'
    && userDari('pk_anak').jabatan === 'Pembimbing Kemasyarakatan Ahli Pertama'
    && userDari('pk_anak').jabatan_fungsional === 'PK_PERTAMA'
    && !userDari('pk_anak').pangkat_golongan && !userDari('pk_anak').nip,
    JSON.stringify([userDari('fayhsa'), userDari('pk_anak')]).slice(0, 260));

  console.log('== Create/update PK tiap jenjang + derivasi pangkat/teks lama ==');
  let nipUrut = 171000;
  const buatUser171 = async (username, isi) => {
    const r = await api(sv.base, admin.cookie, 'POST', '/api/users', {
      username, password: 'uji171pass', nama: 'Uji 171 ' + username,
      nip: '19900101201501' + String(nipUrut++), peran: 'PK', seksi: 'BKD', ...isi });
    if (!r.ok) throw new Error('buat user ' + username + ' gagal: ' + r.teks.slice(0, 200));
    return r.json.id;
  };
  const LABEL171 = { PK_PERTAMA: 'Pembimbing Kemasyarakatan Ahli Pertama', PK_MUDA: 'Pembimbing Kemasyarakatan Ahli Muda', PK_MADYA: 'Pembimbing Kemasyarakatan Ahli Madya', PK_UTAMA: 'Pembimbing Kemasyarakatan Ahli Utama' };
  for (const kode of Object.keys(LABEL171)) {
    await buatUser171('pk171_' + kode.toLowerCase(),
      { jabatan_fungsional: kode, jabatan: 'Pembimbing Kemasyarakatan' });
  }
  // Derivasi pangkat semua batas golongan + teks lama + generik.
  const derivasi = [
    ['pk171_gol_iiia', { pangkat_golongan: 'Penata Muda (III/a)', jabatan: 'Pembimbing Kemasyarakatan' }, 'PK_PERTAMA'],
    ['pk171_gol_iiib', { pangkat_golongan: 'Penata Muda Tingkat I (III/b)' }, 'PK_PERTAMA'],
    ['pk171_gol_iiic', { pangkat_golongan: 'Penata (III/c)' }, 'PK_MUDA'],
    ['pk171_gol_iiid', { pangkat_golongan: 'Penata Tingkat I (III/d)', jabatan: 'Pembimbing Kemasyarakatan', email_google: 'pk171.iiid@gmail.com' }, 'PK_MUDA'],
    ['pk171_gol_iva', { pangkat_golongan: 'Pembina (IV/a)' }, 'PK_MADYA'],
    ['pk171_gol_ivc', { pangkat_golongan: 'Pembina Utama Muda (IV/c)', email_google: 'pk171.ivc@gmail.com' }, 'PK_MADYA'],
    ['pk171_gol_ivd', { pangkat_golongan: 'Pembina Utama Madya (IV/d)' }, 'PK_UTAMA'],
    ['pk171_gol_ive', { pangkat_golongan: 'Pembina Utama (IV/e)' }, 'PK_UTAMA'],
    ['pk171_teks_madya', { jabatan: 'Pembimbing Kemasyarakatan Madya', pangkat_golongan: 'Penata Muda (III/a)' }, 'PK_MADYA'],
    ['pk171_teks_pk_utama', { jabatan: 'PK Utama' }, 'PK_UTAMA'],
    ['pk171_generik', { jabatan: 'Pembimbing Kemasyarakatan', email_google: 'pk171.generik@gmail.com' }, 'PK_PERTAMA'],
  ];
  for (const [username, isi] of derivasi) await buatUser171(username, isi);
  daftarUser = await ambilUsers();
  cek('create PK tiap jenjang tersimpan label lengkap walau jabatan generik',
    Object.entries(LABEL171).every(([kode, label]) => {
      const u = userDari('pk171_' + kode.toLowerCase());
      return u.jabatan_fungsional === kode && u.jabatan === label;
    }));
  cek('derivasi pangkat III/a–IV/e + teks lama (teks > pangkat) + generik bawaan',
    derivasi.every(([username, , kode]) => {
      const u = userDari(username);
      return u.jabatan_fungsional === kode && u.jabatan === LABEL171[kode];
    }), JSON.stringify(derivasi.map(([u]) => [u, userDari(u).jabatan_fungsional, userDari(u).jabatan])).slice(0, 300));
  // Update: jenjang terpilih, derivasi pangkat, teks lama, parsial.
  const idGenerik = userDari('pk171_generik').id;
  await api(sv.base, admin.cookie, 'PUT', '/api/users/' + idGenerik,
    { jabatan_fungsional: 'PK_MADYA', jabatan: 'Pembimbing Kemasyarakatan' });
  daftarUser = await ambilUsers();
  cek('update jenjang terpilih -> Ahli Madya label lengkap',
    userDari('pk171_generik').jabatan === LABEL171.PK_MADYA);
  await api(sv.base, admin.cookie, 'PUT', '/api/users/' + idGenerik,
    { jabatan_fungsional: '', jabatan: 'Pembimbing Kemasyarakatan', pangkat_golongan: 'Penata (III/c)' });
  daftarUser = await ambilUsers();
  cek('update derivasi pangkat III/c -> Ahli Muda',
    userDari('pk171_generik').jabatan_fungsional === 'PK_MUDA'
    && userDari('pk171_generik').jabatan === LABEL171.PK_MUDA);
  await api(sv.base, admin.cookie, 'PUT', '/api/users/' + idGenerik,
    { jabatan_fungsional: '', jabatan: 'PK Madya', pangkat_golongan: null });
  await api(sv.base, admin.cookie, 'PUT', '/api/users/' + idGenerik, { aktif: 1 });
  daftarUser = await ambilUsers();
  cek('update teks lama PK Madya -> Ahli Madya; ubah parsial aktif tidak menggeser',
    userDari('pk171_generik').jabatan_fungsional === 'PK_MADYA'
    && userDari('pk171_generik').jabatan === LABEL171.PK_MADYA);
  const idNonPk = await buatUser171('staf171', { peran: 'ADMIN_TU', seksi: 'UMUM',
    jabatan_fungsional: 'PK_MUDA', jabatan: 'Staf Tata Usaha' });
  daftarUser = await ambilUsers();
  cek('non-PK: jabatan_fungsional null, jabatan teks apa adanya',
    !userDari('staf171').jabatan_fungsional
    && userDari('staf171').jabatan === 'Staf Tata Usaha', JSON.stringify(userDari('staf171')).slice(0, 200));

  console.log('== Calon/pool anev + Monitoring label lengkap ==');
  const calon = (await api(sv.base, penulis.cookie, 'GET', `/api/litmas/${A.litmasId}/anev/calon`)).json.calon || [];
  cek('calon anev Fayhsa: label Ahli Muda + Ahli Madya, tanpa label lama, penulis dikecualikan',
    calon.some(c => c.jabatan_label === LABEL171.PK_MUDA)
    && calon.some(c => c.jabatan_label === LABEL171.PK_MADYA)
    && calon.every(c => ['PK_MUDA', 'PK_MADYA'].includes(c.jabatan_fungsional))
    && !calon.some(c => c.id === penulis.id), JSON.stringify(calon).slice(0, 300));
  const monitoring = (await api(sv.base, admin.cookie, 'GET', '/api/monitoring')).json;
  const perPkFayhsa = (monitoring.perPK || []).find(x => x.nama === 'Fayhsa') || {};
  cek('Monitoring perPK Fayhsa Ahli Muda + beban pemeriksa label lengkap',
    perPkFayhsa.jabatan_label === LABEL171.PK_MUDA
    && (monitoring.anevRingkasan.bebanPemeriksa || []).some(x => x.jabatan_label === LABEL171.PK_MADYA),
    JSON.stringify(perPkFayhsa).slice(0, 200));

  console.log('== Sprint lokal/SPD + surat tugas cetak jenjang lengkap ==');
  const sprintLokal = await api(sv.base, penulis.cookie, 'GET', `/api/litmas/${A.litmasId}/sprint`);
  cek('sprint lokal Fayhsa: Jabatan Ahli Muda di Kepada + SPD, pangkat III/d',
    sprintLokal.ok
    && (sprintLokal.teks.match(/Pembimbing Kemasyarakatan Ahli Muda/g) || []).length >= 3
    && sprintLokal.teks.includes('Penata Tingkat I (III/d)')
    && !sprintLokal.teks.includes('<td>Pembimbing Kemasyarakatan</td>'),
    sprintLokal.teks.slice(0, 200));
  // Surat tugas hanya terbit untuk layanan non-Litmas (Litmas
  // memakai sprint), jadi baris surat tugas Fayhsa dibuat sebagai
  // fixture DB langsung di alur Litmas A (pola test-v158).
  let stId171 = null;
  {
    const { DatabaseSync: DatabaseSt } = await import('node:sqlite');
    const dbSt = new DatabaseSt(path.join(dirUji171, 'data', 'monalisa.db'));
    const alurA = dbSt.prepare('SELECT id, klien_id FROM alur_kasus WHERE litmas_id=? ORDER BY id DESC LIMIT 1').get(A.litmasId);
    const infoSt = dbSt.prepare(`INSERT INTO surat_tugas
      (nomor, alur_id, klien_id, pk_id, jenis_layanan, tgl_terbit, status)
      VALUES ('ST-UJI-171', ?, ?, ?, 'Pembimbingan PB', '2027-01-05', 'DRAFT')`)
      .run(alurA.id, alurA.klien_id, penulis.id);
    stId171 = infoSt.lastInsertRowid;
    dbSt.close();
  }
  const cetakSt = await api(sv.base, penulis.cookie, 'GET', `/api/surat-tugas/${stId171}/cetak`);
  cek('surat tugas cetak Fayhsa jabatan Ahli Muda lengkap',
    cetakSt.teks.includes('Pembimbing Kemasyarakatan Ahli Muda — Seksi'),
    cetakSt.teks.slice(0, 200));

  {
    // Dinamis: tugas non-Litmas DIPROSES bisa Selesai lewat jalur
    // tombolnya; tugas Litmas tetap tanpa jalur manual itu (statis
    // di atas + gerbang server v1.66).
    const { DatabaseSync: DatabaseTugas } = await import('node:sqlite');
    const dbTugas = new DatabaseTugas(path.join(dirUji171, 'data', 'monalisa.db'));
    const infoTugas = dbTugas.prepare(`INSERT INTO tugas_pk
      (pk_id, klien_id, jenis_tugas, deadline, status)
      VALUES (?, ?, 'Pembimbingan PB', '2027-01-20', 'DIPROSES')`)
      .run(penulis.id, A.klienId);
    const tugasNonLitmasId = infoTugas.lastInsertRowid;
    dbTugas.close();
    const selesaiNonLitmas = await api(sv.base, penulis.cookie, 'PUT',
      '/api/tugas/' + tugasNonLitmasId, { status: 'SELESAI' });
    const rowsSesudah = (await api(sv.base, penulis.cookie, 'GET', '/api/tugas')).json;
    const barisNonLitmas = (rowsSesudah.rows || rowsSesudah)
      .find(t => t.id === Number(tugasNonLitmasId)) || {};
    cek('dinamis: tugas non-Litmas DIPROSES -> Selesai lewat jalur tombol',
      selesaiNonLitmas.ok && barisNonLitmas.status === 'SELESAI'
      && !barisNonLitmas.litmas_id, selesaiNonLitmas.teks.slice(0, 200));
  }

  console.log('== Placeholder JabatanPK (dataPlaceholderSprint -> jabatan_pk) eksplisit ==');
  const payloadSprint171 = [];
  const mock171 = createServer((req, res) => {
    let isi = '';
    req.on('data', c => { isi += c; });
    req.on('end', () => {
      let body = {};
      try { body = JSON.parse(isi || '{}'); } catch (e) { /* abaikan */ }
      payloadSprint171.push(body);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true,
        url: 'https://docs.google.com/document/d/mock171-' + (body.request_id || 'x') + '/edit',
        docx_base64: Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.from('docx-171')]).toString('base64'),
        docx_nama: 'Sprint Uji 171.docx', wa: 'dilewati' }));
    });
  });
  await new Promise(r => mock171.listen(0, '127.0.0.1', r));
  try {
    const mockUrl171 = `http://127.0.0.1:${mock171.address().port}/exec`;
    const atur = await api(sv.base, admin.cookie, 'PUT', '/api/admin-sprint/pengaturan',
      { url: mockUrl171, token: 'token-uji-v171-placeholder' });
    cek('mock Apps Script lokal terkonfigurasi untuk uji placeholder', atur.ok, atur.teks.slice(0, 160));
    await api(sv.base, admin.cookie, 'PUT', '/api/users/' + penulis.id,
      { email_google: 'fayhsa.uji171@gmail.com' });
    daftarUser = await ambilUsers();
    const pkMadyaDerivasi = userDari('pk171_gol_ivc');
    const pkPertamaGenerik = userDari('pk171_gol_iiia');
    await api(sv.base, admin.cookie, 'PUT', '/api/users/' + pkPertamaGenerik.id,
      { email_google: 'pk171.iiia@gmail.com' });
    await buatTugasLitmas(sv.base, reg, penulis, 'Klien Placeholder Fayhsa 171',
      'WP.10.PAS.8/PK.07.01/171/901/2027', '2027-01-05');
    await buatTugasLitmas(sv.base, reg, { id: pkMadyaDerivasi.id }, 'Klien Placeholder Madya 171',
      'WP.10.PAS.8/PK.07.01/171/902/2027', '2027-01-05');
    await buatTugasLitmas(sv.base, reg, { id: pkPertamaGenerik.id }, 'Klien Placeholder Pertama 171',
      'WP.10.PAS.8/PK.07.01/171/903/2027', '2027-01-05');
    const tungguPayload = async (namaPk) => {
      const batas = Date.now() + 30000;
      while (Date.now() < batas) {
        const hit = payloadSprint171.find(x => x.data && x.data.nama_pk === namaPk);
        if (hit) return hit;
        await tidur(300);
      }
      return null;
    };
    const plFayhsa = await tungguPayload('Fayhsa');
    cek('JabatanPK Fayhsa = Pembimbing Kemasyarakatan Ahli Muda (+ pangkat III/d)',
      !!plFayhsa && plFayhsa.data.jabatan_pk === LABEL171.PK_MUDA
      && plFayhsa.data.pangkat_pk === 'Penata Tingkat I (III/d)',
      JSON.stringify(plFayhsa && plFayhsa.data).slice(0, 300));
    const plMadya = await tungguPayload('Uji 171 pk171_gol_ivc');
    cek('JabatanPK derivasi pangkat IV/c = Pembimbing Kemasyarakatan Ahli Madya',
      !!plMadya && plMadya.data.jabatan_pk === LABEL171.PK_MADYA,
      JSON.stringify(plMadya && plMadya.data).slice(0, 300));
    const plPertama = await tungguPayload('Uji 171 pk171_gol_iiia');
    cek('JabatanPK derivasi pangkat III/a = Pembimbing Kemasyarakatan Ahli Pertama',
      !!plPertama && plPertama.data.jabatan_pk === LABEL171.PK_PERTAMA,
      JSON.stringify(plPertama && plPertama.data).slice(0, 300));
  } finally {
    mock171.close();
  }

  console.log('== Migrasi DB lama generik/pangkat -> kanonis (restart sandbox sama) ==');
  await sv.berhenti();
  const { DatabaseSync: Database171 } = await import('node:sqlite');
  const dbPath171 = path.join(dirUji171, 'data', 'monalisa.db');
  let db171 = new Database171(dbPath171);
  // Keadaan lama: Fayhsa generik tanpa pangkat/jenjang, PK teks
  // lama, PK generik berpangkat, PK generik kosong, non-PK utuh.
  db171.prepare("UPDATE users SET jabatan_fungsional=NULL, pangkat_golongan=NULL, jabatan='Pembimbing Kemasyarakatan', nip=NULL WHERE username='fayhsa'").run();
  db171.prepare("UPDATE users SET jabatan_fungsional=NULL, jabatan='PK Madya', pangkat_golongan='Penata Muda (III/a)' WHERE username='pk_anak'").run();
  db171.prepare("UPDATE users SET jabatan_fungsional=NULL, jabatan='Pembimbing Kemasyarakatan', pangkat_golongan='Pembina (IV/b)' WHERE username='pk171_gol_iiid'").run();
  db171.prepare("UPDATE users SET jabatan_fungsional=NULL, jabatan='Pembimbing Kemasyarakatan', pangkat_golongan=NULL WHERE username='pk171_generik'").run();
  db171.prepare("UPDATE users SET jabatan_fungsional=NULL, jabatan='Kepala Bapas', pangkat_golongan='Pembina Utama (IV/e)' WHERE username='kepala'").run();
  db171.close();
  sv = await jalankanServer(dirUji171);
  const admin2 = await login(sv.base, 'admin', 'admin123');
  daftarUser = (await api(sv.base, admin2.cookie, 'GET', '/api/users')).json;
  cek('migrasi: Fayhsa generik -> III/d Ahli Muda, NIP tetap kosong',
    userDari('fayhsa').pangkat_golongan === 'Penata Tingkat I (III/d)'
    && userDari('fayhsa').jabatan_fungsional === 'PK_MUDA'
    && userDari('fayhsa').jabatan === LABEL171.PK_MUDA
    && !userDari('fayhsa').nip, JSON.stringify(userDari('fayhsa')).slice(0, 260));
  cek('migrasi: teks lama PK Madya menang atas pangkat III/a',
    userDari('pk_anak').jabatan_fungsional === 'PK_MADYA'
    && userDari('pk_anak').jabatan === LABEL171.PK_MADYA);
  cek('migrasi: generik berpangkat IV/b -> Ahli Madya; generik kosong -> Ahli Pertama',
    userDari('pk171_gol_iiid').jabatan === LABEL171.PK_MADYA
    && userDari('pk171_generik').jabatan === LABEL171.PK_PERTAMA);
  cek('migrasi: non-PK tidak diubah',
    !userDari('kepala').jabatan_fungsional
    && userDari('kepala').jabatan === 'Kepala Bapas'
    && userDari('kepala').pangkat_golongan === 'Pembina Utama (IV/e)');
  const penulis2 = await login(sv.base, 'fayhsa', 'fayhsa123');
  const profil2 = (await api(sv.base, penulis2.cookie, 'GET', '/api/profil')).json.user;
  cek('sesudah migrasi profil Fayhsa III/d Ahli Muda NIP kosong',
    profil2.pangkat_golongan === 'Penata Tingkat I (III/d)'
    && profil2.jabatan === LABEL171.PK_MUDA && !profil2.nip);
  await sv.berhenti();
  sv = await jalankanServer(dirUji171);
  const admin3 = await login(sv.base, 'admin', 'admin123');
  daftarUser = (await api(sv.base, admin3.cookie, 'GET', '/api/users')).json;
  cek('restart idempoten: Fayhsa tetap III/d Ahli Muda, pk_anak tetap Ahli Madya',
    userDari('fayhsa').jabatan === LABEL171.PK_MUDA
    && userDari('fayhsa').pangkat_golongan === 'Penata Tingkat I (III/d)'
    && userDari('pk_anak').jabatan === LABEL171.PK_MADYA);
  // Naik jenjang dihormati: Fayhsa diubah Ahli Madya IV/a lalu
  // restart — migrasi khusus generik tidak mengembalikannya.
  await api(sv.base, admin3.cookie, 'PUT', '/api/users/' + userDari('fayhsa').id,
    { jabatan_fungsional: 'PK_MADYA', pangkat_golongan: 'Pembina (IV/a)',
      jabatan: 'Pembimbing Kemasyarakatan' });
  await sv.berhenti();
  sv = await jalankanServer(dirUji171);
  const admin4 = await login(sv.base, 'admin', 'admin123');
  daftarUser = (await api(sv.base, admin4.cookie, 'GET', '/api/users')).json;
  cek('Fayhsa naik Ahli Madya IV/a tetap Madya sesudah restart (tidak dikembalikan III/d)',
    userDari('fayhsa').jabatan_fungsional === 'PK_MADYA'
    && userDari('fayhsa').jabatan === LABEL171.PK_MADYA
    && userDari('fayhsa').pangkat_golongan === 'Pembina (IV/a)'
    && !userDari('fayhsa').nip, JSON.stringify(userDari('fayhsa')).slice(0, 260));
} finally {
  await sv.berhenti().catch(() => {});
}

console.log('== Mode Simulasi ON: Litmas 2026 alur penuh Anev + Sidang TPP ==');
{
  const dirSim = buatSandbox();
  const svSim = await jalankanServer(dirSim, { MONALISA_MODE_SIMULASI: '1' });
  try {
    const adminSim = await login(svSim.base, 'admin', 'admin123');
    const regSim = await login(svSim.base, 'kasubsi_reg', 'reg123');
    const penulisSim = await login(svSim.base, 'fayhsa', 'fayhsa123');
    const meSim = (await api(svSim.base, penulisSim.cookie, 'GET', '/api/me')).json;
    cek('simulasi ON: /api/me mode_simulasi=1 + label banner',
      meSim.mode_simulasi === 1 && meSim.user.mode_simulasi === 1
      && meSim.mode_simulasi_label === 'Mode Simulasi — alur penuh Anev + Sidang TPP untuk semua tahun',
      JSON.stringify(meSim).slice(0, 220));
    const buatPemeriksa = await api(svSim.base, adminSim.cookie, 'POST', '/api/users',
      { username: 'pemeriksa171sim', password: 'uji171pass', nama: 'Pemeriksa Sim 171',
        nip: '199001012015019171', peran: 'PK', seksi: 'BKD', jabatan_fungsional: 'PK_MADYA' });
    const pemeriksaSim = await login(svSim.base, 'pemeriksa171sim', 'uji171pass');
    const S = await buatTugasLitmas(svSim.base, regSim, penulisSim, 'Klien Sim 171 2026',
      'WP.10.PAS.8/PK.07.01/171/999/2026', '2026-06-04');
    const litSim = (await api(svSim.base, penulisSim.cookie, 'GET', `/api/litmas/${S.litmasId}`)).json;
    cek('simulasi: Litmas 2026 anev_dianggap_lulus=0, dianggap_selesai=0, alur_baru=1',
      litSim.anev_dianggap_lulus === 0 && litSim.dianggap_selesai === 0
      && litSim.pelaksanaan?.alur_baru === 1, JSON.stringify(litSim.pelaksanaan || {}).slice(0, 220));
    let rSim = await api(svSim.base, penulisSim.cookie, 'PUT', `/api/tugas/${S.tugasId}`,
      { status: 'DIPROSES' });
    cek('simulasi: Mulai Litmas 2026 tanpa rencana ditolak', rSim.status === 400, rSim.teks.slice(0, 200));
    const besokSim = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    rSim = await api(svSim.base, penulisSim.cookie, 'PUT', `/api/tugas/${S.tugasId}`,
      { status: 'DIPROSES', rencana_tanggal_pelaksanaan: besokSim });
    cek('simulasi: Mulai + rencana Litmas 2026 diterima', rSim.ok, rSim.teks.slice(0, 200));
    const buktiSim = await unggahBukti(svSim.base, penulisSim.cookie, S.litmasId, 'foto-sim-2026.jpg');
    cek('simulasi: bukti foto+surat Srikandi Litmas 2026 tersimpan', buktiSim.ok, buktiSim.teks.slice(0, 200));
    const unggahDraftSim = async (isi, nama) => {
      const fd = new FormData();
      if (isi.pemeriksa_id) fd.append('pemeriksa_id', String(isi.pemeriksa_id));
      fd.append('file', new Blob(['%PDF-1.4 draft litmas simulasi ' + nama], { type: 'application/pdf' }), nama);
      const rr = await fetch(`${svSim.base}/api/litmas/${S.litmasId}/laporan-draft`,
        { method: 'POST', headers: { Cookie: penulisSim.cookie }, body: fd });
      const teks = await rr.text(); let json = null;
      try { json = JSON.parse(teks); } catch (e) { /* abaikan */ }
      return { ok: rr.ok, status: rr.status, json, teks };
    };
    rSim = await unggahDraftSim({}, 'draft-sim-v1.pdf');
    cek('simulasi: draft Litmas 2026 tanpa pemeriksa ditolak', rSim.status === 400, rSim.teks.slice(0, 200));
    rSim = await unggahDraftSim({ pemeriksa_id: pemeriksaSim.id }, 'draft-sim-v1.pdf');
    cek('simulasi: draft + pilih anev Litmas 2026 diterima tahap ANEV',
      rSim.ok && rSim.json?.pelaksanaan?.tahap === 'ANEV', rSim.teks.slice(0, 240));
    const antreanSim = (await api(svSim.base, pemeriksaSim.cookie, 'GET', '/api/anev/antrean')).json;
    cek('simulasi: antrean Anev memuat Litmas 2026',
      JSON.stringify(antreanSim).includes('171/999/2026'),
      JSON.stringify(antreanSim).slice(0, 240));
    const tglJadwalSim = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    const jadwalSim = await api(svSim.base, adminSim.cookie, 'POST', '/api/sidang',
      { jenis_sidang: 'LITMAS', tanggal: tglJadwalSim, waktu: '09:00',
        tempat: 'Ruang Sidang TPP', keterangan: 'Jadwal simulasi 171' });
    cek('simulasi: jadwal Sidang TPP dibuat Admin TU cadangan operator',
      jadwalSim.ok && jadwalSim.json.id, jadwalSim.teks.slice(0, 200));
    rSim = await api(svSim.base, penulisSim.cookie, 'POST',
      `/api/sidang/${jadwalSim.json.id}/klien`, { litmas_id: S.litmasId, jenis_usulan: 'PB' });
    cek('simulasi: daftar TPP Litmas 2026 sebelum Layak ditolak', !rSim.ok, rSim.teks.slice(0, 220));
    await api(svSim.base, pemeriksaSim.cookie, 'POST', `/api/litmas/${S.litmasId}/anev/klaim`, {});
    rSim = await api(svSim.base, pemeriksaSim.cookie, 'POST', `/api/litmas/${S.litmasId}/anev`,
      { hasil: 'PERLU_PERBAIKAN', catatan: 'Perbaiki rekomendasi simulasi.' });
    cek('simulasi: anev Perlu Perbaikan Litmas 2026 diterima', rSim.ok, rSim.teks.slice(0, 200));
    rSim = await unggahDraftSim({}, 'draft-sim-v2.pdf');
    cek('simulasi: revisi draft v2 ke anev sama diterima',
      rSim.ok && rSim.json?.versi === 2, rSim.teks.slice(0, 220));
    rSim = await api(svSim.base, pemeriksaSim.cookie, 'POST', `/api/litmas/${S.litmasId}/anev`,
      { hasil: 'LAYAK_SIDANG', catatan: 'Layak sidang simulasi.' });
    const litLayakSim = (await api(svSim.base, penulisSim.cookie, 'GET', `/api/litmas/${S.litmasId}`)).json;
    cek('simulasi: Layak Litmas 2026 -> tahap ANTRIAN_TPP',
      rSim.ok && litLayakSim.pelaksanaan?.tahap === 'ANTRIAN_TPP',
      rSim.teks.slice(0, 200) + JSON.stringify(litLayakSim.pelaksanaan || {}).slice(0, 160));
    const antrianTppSim = (await api(svSim.base, penulisSim.cookie, 'GET', '/api/antrian-tpp')).json;
    cek('simulasi: antrean TPP memuat Litmas 2026 sesudah Layak',
      JSON.stringify(antrianTppSim).includes('171/999/2026'),
      JSON.stringify(antrianTppSim).slice(0, 240));
    rSim = await api(svSim.base, penulisSim.cookie, 'POST',
      `/api/sidang/${jadwalSim.json.id}/klien`,
      { litmas_id: S.litmasId, jenis_usulan: 'PB', asal_permohonan: 'Lapas Uji 171',
        rekomendasi: 'Layak PB simulasi', deskripsi_usulan: 'Usulan PB simulasi',
        kelengkapan: 'Lengkap' });
    cek('simulasi: daftar Sidang TPP Litmas 2026 sesudah Layak diterima',
      rSim.ok, rSim.teks.slice(0, 240));
  } finally {
    await svSim.berhenti().catch(() => {});
  }
}
console.log(`\nHasil test-v171: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
