// Uji v1.76 — Teks Anev selaras alur penuh v1.74 (keluhan Fayhsa
// 16 Des 2026 21:20 WIB: menu Anev masih "Litmas ≤2026 dianggap
// lulus") + Riwayat Anev (history tindakan pemeriksa: klaim/terima,
// putusan Layak/Perlu Perbaikan + catatan revisi, revisi draft)
// + Tugas Saya tabel ringkas (21:22 WIB, screenshot daftar penuh).
// Tanpa Playwright: test otomatis + cek cepat server sandbox.
// Jalankan dari root salinan uji: node tools/test-v176.mjs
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
const css = readFileSync('public/style.css', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat

console.log('== Sintaks + versi + definisi ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.08';"));
cek('definisi v1.76 di AGENTS.md, v1.75 tetap terbaca',
  agents.indexOf('## Definisi v1.75') >= 0
  && agents.indexOf('## Definisi v1.76') > agents.indexOf('## Definisi v1.75')
  && agents.indexOf('## Definisi v1.76') < agents.indexOf('## Sebelum push')
  && agents.includes('Riwayat Anev') && agents.includes('Tugas Saya Tabel'));

console.log('== Teks lama bingkai 2027 hilang dari permukaan pengguna ==');
for (const frasa of ['≤2026', '2026 ke bawah dianggap', '2027 ke atas', 'sebelum 2027',
  'Litmas lama dianggap selesai', 'Litmas tahun lalu']) {
  cek(`app.js tanpa "${frasa}"`, !app.includes(frasa));
}
cek('menu Anev: teks baru episode aktif + historis pasif',
  app.includes('Episode tugas aktif semua tahun wajib anev; historis pasif dianggap lulus.'));
cek('detail Litmas + badge historis',
  app.includes('Litmas historis pasif dianggap lulus anev.')
  && app.includes("dianggapLulus ? ' (historis)' : ''")
  && app.includes('>Litmas historis<'));
cek('Monitoring/Beranda/Sidang/Catat Pelaksanaan selaras',
  app.includes('Episode tugas aktif semua tahun')
  && app.includes('historis pasif dianggap selesai')
  && app.includes('historis pasif dianggap lulus; episode aktif wajib Layak nyata')
  && !app.includes('Bukti lengkap lanjut draft + Anev dari Tugas Saya')); // v1.80 hint arahan dihapus
cek('filter Litmas jujur (awal 2027, episode aktif tetap berjalan)',
  app.includes('Filter awal <b>tahun 2027</b>; episode tugas aktif semua tahun tetap berjalan'));
cek('logika v1.74 tidak diubah (predikat episode aktif tetap)',
  srv.includes('function litmasEpisodeAktifV174') && srv.includes('episodeAktifLitmasSQL'));
cek('detail sidang: jadwal terbuka, peserta tersaring (bukan 404 scope)',
  srv.includes('function pesertaSidangMilikPk(it, userId)')
  && srv.includes('function finalisasiUntukUser(user, sidangId, itemsMilikUser)')
  && srv.includes('jumlah_peserta: jumlahPeserta')
  && app.includes('Peserta caseload Anda belum terdaftar')
  && app.includes('s.jumlah_peserta ?? (s.items || []).length')
  && srv.includes('pk_id_efektif: pkEfektif')
  && srv.includes('boleh_daftar:')
  && app.includes('a.boleh_daftar === 1')
  && app.includes('Pendaftaran jadwal yang ada sudah tutup'));

console.log('== Riwayat Anev: satu sumber server, tanpa tabel baru ==');
cek('helper riwayat + endpoint scope',
  srv.includes('function riwayatAnevLitmas(litmasId)')
  && srv.includes('function riwayatAnevUntukUser(user')
  && srv.includes("app.get('/api/anev/riwayat'")
  && srv.includes('riwayat_anev: riwayatAnevLitmas(l.id)'));
cek('tanpa tabel riwayat baru', !/CREATE TABLE[^;]*riwayat_anev/i.test(srv));
cek('tab Riwayat Anev + timeline detail Litmas',
  app.includes("tabs.push(['riwayat', 'Riwayat Anev'])")
  && app.includes('function loadRiwayatAnevList(el)')
  && app.includes('riwayatAnevTimelineHTML(l.riwayat_anev)')
  && app.includes("api('/api/anev/riwayat')"));

console.log('== Tugas Saya tabel ringkas ==');
const fnTabel = app.slice(app.indexOf('function renderTugasSayaTable()'),
  app.indexOf('// v1.76 — Detail tugas'));
cek('tabel 5 kolom penting saja',
  fnTabel.includes('class="tugas-tabel"')
  && ['>Klien<', '>Litmas / Tugas<', '>Tenggat<', '>Status / Tahap<', '>Aksi<']
    .every(h => fnTabel.includes(h)));
cek('checklist/deskripsi TIDAK di daftar, ada di modal Detail + Langkah',
  !fnTabel.includes('checklistTugasHTML') && !fnTabel.includes('deskripsiTugasBersih')
  && app.slice(app.indexOf('function openDetailTugasModal'),
      app.indexOf('async function tugasSetStatus')).includes('checklistTugasHTML(t)')
  && app.slice(app.indexOf('async function openLangkahTugasModal'),
      app.indexOf('async function submitBuktiLangkah')).includes('checklistTugasHTML(t)'));
cek('label tombol jelas v1.71 tetap di tabel',
  app.includes('▶ Mulai + Unggah Bukti Pelaksanaan')
  && app.includes('📎 Unggah Draft Litmas') && app.includes('📎 Unggah Bukti Pelaksanaan'));
cek('CSS HP: kolom Litmas/Tenggat digabung, tabel tidak melebar',
  css.includes('table.tugas-tabel{table-layout:fixed;width:100%}')
  && css.includes('.tugas-tabel .col-litmas,.tugas-tabel .col-tenggat{display:none}')
  && css.includes('.tugas-hp-only{display:block'));
// Render nyata fungsi tabel hasil ekstrak (stub seperlunya)
{
  const ambil = (mulai, akhir) => app.slice(app.indexOf(mulai), app.indexOf(akhir, app.indexOf(mulai)));
  const kode = `
    const esc = (x) => String(x ?? '');
    const fmtTgl = (x) => x || '-';
    const daysUntil = () => -2;
    const noRegTampil = (t) => t.no_registrasi || '';
    const tugasStatusBadge = (s) => '<span class="badge">' + s + '</span>';
    // v1.83 — badge satu pintu: progres Litmas bila ada, selain itu status.
    const tugasBadgeHTML = (t) => t.progres_litmas_label
      ? '<span class="badge info">' + t.progres_litmas_label + '</span>'
      : tugasStatusBadge(t.status_turunan || t.status);
    const sprintButtonsHTML = () => '<button>Surat Perintah (Sprint) DRAFT</button>';
    const emptyState = () => '<p>kosong</p>';
    let TGS = { status: '' };
    let TGS_ROWS = [{ id: 9, klien_id: 3, klien_nama: 'Klien Tabel', no_registrasi: '0001/DW/I/2026',
      jenis_tugas: 'Litmas PB', litmas_id: 7, litmas_no_permintaan: '1/Lit.PB/01/I/2026',
      deadline: '2026-12-20', status: 'DIPROSES', deskripsi: 'Deskripsi panjang rahasia daftar',
      pelaksanaan: { alur_baru: 1, label: 'Bukti lengkap — unggah draft', foto: {}, surat_srikandi: {}, laporan_draft: null,
        checklist: [{ label: 'Checklist rinci rahasia', selesai: true }] } }];
    let elemen = { innerHTML: '' };
    const $ = () => elemen;
    ${ambil('function tahapTugasRingkas(t)', '// v1.76 — Detail tugas')}
    renderTugasSayaTable();
    elemen.innerHTML;`;
  const html = eval(kode);
  cek('render tabel: klien/litmas/tenggat lewat/status-tahap/aksi tampil',
    html.includes('Klien Tabel') && html.includes('1/Lit.PB/01/I/2026')
    && html.includes('Lewat 2 hari') && html.includes('DIPROSES')
    && html.includes('Bukti lengkap — unggah draft')
    && html.includes('📎 Unggah Draft Litmas') && html.includes('>Detail</button>'), html.slice(0, 300));
  cek('render tabel: checklist + deskripsi tidak bocor ke daftar',
    !html.includes('Checklist rinci rahasia') && !html.includes('Deskripsi panjang rahasia daftar'));
}

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v176-'));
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
let portBerikut = 33176 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v176', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
const JPG = Buffer.from([0xFF,0xD8,0xFF,0xE0,0,16,74,70,73,70,0,1,1,0,0,1,0,1,0,0,0xFF,0xDB,0,67,0,8,6,6,7,6,5,8,7,7,7,9,9,8,10,12,20,13,12,11,11,12,25,18,19,15,20,29,26,31,30,29,26,28,28,32,44,39,41,39,37,38,41,40,59,52,53,52,52,52,53,55,61,62,62,62,62,62,62,62,62,62,0xFF,0xC0,0,11,8,0,1,0,1,1,1,0x11,0,0xFF,0xC4,0,31,0,0,1,5,1,1,1,1,1,1,0,0,0,0,0,0,0,0,1,2,3,4,5,6,7,8,9,10,11,0xFF,0xDA,0,8,1,1,0,0,63,0,0xFB,0xD2,0x8A,0x28,3,0xFF,0xD9]);
async function buatTugasLitmas(base, reg, penulis, namaKlien, noPermintaan, tgl) {
  const k = await api(base, reg.cookie, 'POST', '/api/klien',
    { nama: namaKlien, kategori: 'Dewasa', jenis_program: 'PB' });
  const rg = await api(base, reg.cookie, 'POST', '/api/registrasi',
    { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Uji 176' });
  await api(base, reg.cookie, 'PUT', `/api/registrasi/${rg.json.id}`, { klien_id: k.json.id });
  const fd = new FormData();
  fd.append('file', new Blob(['%PDF-1.4 usulan uji'], { type: 'application/pdf' }), 'usulan-176.pdf');
  const up = await fetch(`${base}/api/klien/${k.json.id}/dokumen-usulan`,
    { method: 'POST', headers: { Cookie: reg.cookie }, body: fd });
  const upJson = await up.json().catch(() => ({}));
  const assign = await api(base, reg.cookie, 'POST', `/api/klien/${k.json.id}/layanan`,
    { registrasi_id: rg.json.id, jenis_layanan: 'Litmas PB', program: 'PB',
      jenis_penyerahan: 'LITMAS', pemohon: 'Lapas Uji 176',
      tgl_permintaan: tgl, tgl_diterima: tgl, tgl_mulai: tgl,
      no_permintaan: noPermintaan, dokumen_usulan_id: upJson.id });
  if (!assign.ok) throw new Error('assign gagal: ' + assign.teks.slice(0, 300));
  const tugas = await api(base, reg.cookie, 'POST', '/api/tugas',
    { pk_id: penulis.id, klien_id: k.json.id, registrasi_id: rg.json.id,
      litmas_id: assign.json.litmas_id, jenis_tugas: 'Litmas PB' });
  if (!tugas.ok) throw new Error('tugas gagal: ' + tugas.teks.slice(0, 300));
  return { klienId: k.json.id, litmasId: assign.json.litmas_id, tugasId: tugas.json.id };
}
async function unggah(base, cookie, url, berkas, fieldTambah = {}) {
  const fd = new FormData();
  for (const [field, data, type, nama] of berkas)
    fd.append(field, new Blob([data], { type }), nama);
  for (const [k, v] of Object.entries(fieldTambah)) fd.append(k, String(v));
  const r = await fetch(base + url, { method: 'POST', headers: { Cookie: cookie }, body: fd });
  return { ok: r.ok, status: r.status, json: await r.json().catch(() => ({})) };
}

const dirSandbox = buatSandbox();
const sv = await jalankanServer(dirSandbox);
try {
  const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
  const fay = await login(sv.base, 'fayhsa', 'fayhsa123');
  const admin = await login(sv.base, 'admin', 'admin123');
  const kepala = await login(sv.base, 'kepala', 'kepala123');
  cek('login registrasi + penulis + admin + kepala', reg.ok && fay.ok && admin.ok && kepala.ok);
  await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'pemeriksa176', password: 'uji12345', nama: 'Pemeriksa Anev 176',
      peran: 'PK', seksi: 'BKD', nip: '199001012020012176', jabatan_fungsional: 'PK_MUDA' });
  await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'pklain176', password: 'uji12345', nama: 'PK Lain 176',
      peran: 'PK', seksi: 'BKD', nip: '199001012020012177', jabatan_fungsional: 'PK_MUDA' });
  const pemeriksa = await login(sv.base, 'pemeriksa176', 'uji12345');
  const pkLain = await login(sv.base, 'pklain176', 'uji12345');
  cek('login pemeriksa + PK lain', pemeriksa.ok && pkLain.ok);

  console.log('== Alur 2026 aktif: terima -> Perlu Perbaikan -> revisi -> Layak ==');
  const A = await buatTugasLitmas(sv.base, reg, fay, 'Klien Uji 176', '1761/Lit.PB/04/VI/2026', '2026-06-04');
  const besok = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  let r = await api(sv.base, fay.cookie, 'PUT', `/api/tugas/${A.tugasId}`,
    { status: 'DIPROSES', rencana_tanggal_pelaksanaan: besok });
  cek('Mulai tugas 2026 aktif', r.ok, r.teks.slice(0, 200));
  let bk = await unggah(sv.base, fay.cookie, `/api/litmas/${A.litmasId}/bukti-pelaksanaan`,
    [['foto_bukti', JPG, 'image/jpeg', 'foto-176.jpg'],
     ['surat_srikandi', Buffer.from('%PDF-1.4 surat tugas uji 176'), 'application/pdf', 'surat-176.pdf']]);
  cek('bukti lengkap', bk.ok, JSON.stringify(bk.json).slice(0, 200));
  let dr = await unggah(sv.base, fay.cookie, `/api/litmas/${A.litmasId}/laporan-draft`,
    [['file', Buffer.from('%PDF-1.4 draft v1 176'), 'application/pdf', 'draft-176-v1.pdf']],
    { pemeriksa_id: pemeriksa.id });
  cek('draft v1 + pilih pemeriksa', dr.ok && dr.json.versi === 1, JSON.stringify(dr.json).slice(0, 200));
  r = await api(sv.base, pemeriksa.cookie, 'POST', `/api/litmas/${A.litmasId}/anev/klaim`, {});
  cek('pemeriksa menerima tugas', r.ok, r.teks.slice(0, 200));
  r = await api(sv.base, pemeriksa.cookie, 'POST', `/api/litmas/${A.litmasId}/anev`,
    { hasil: 'PERLU_PERBAIKAN', catatan: 'Perbaiki bagian penjamin dan rekomendasi.' });
  cek('putusan Perlu Perbaikan ber-catatan', r.ok, r.teks.slice(0, 200));
  dr = await unggah(sv.base, fay.cookie, `/api/litmas/${A.litmasId}/laporan-draft`,
    [['file', Buffer.from('%PDF-1.4 draft v2 176'), 'application/pdf', 'draft-176-v2.pdf']]);
  cek('revisi draft v2 ke pemeriksa sama', dr.ok && dr.json.versi === 2, JSON.stringify(dr.json).slice(0, 200));
  r = await api(sv.base, pemeriksa.cookie, 'POST', `/api/litmas/${A.litmasId}/anev`,
    { hasil: 'LAYAK_SIDANG', catatan: 'Sudah layak.' });
  cek('putusan Layak Sidang', r.ok, r.teks.slice(0, 200));

  console.log('== Riwayat Anev: isi, urutan, scope ==');
  const rwPemeriksa = (await api(sv.base, pemeriksa.cookie, 'GET', '/api/anev/riwayat')).json.riwayat || [];
  const jenis = rwPemeriksa.map(e => e.jenis);
  cek('riwayat pemeriksa: Layak, Revisi, Perlu Perbaikan, Terima (terbaru dulu)',
    JSON.stringify(jenis) === JSON.stringify(['LAYAK_SIDANG', 'REVISI_DRAFT', 'PERLU_PERBAIKAN', 'TERIMA']),
    JSON.stringify(rwPemeriksa).slice(0, 400));
  cek('riwayat memuat waktu + nama pemeriksa + catatan + versi',
    rwPemeriksa.every(e => e.waktu && e.pemeriksa_nama === 'Pemeriksa Anev 176')
    && rwPemeriksa.find(e => e.jenis === 'PERLU_PERBAIKAN').catatan.includes('penjamin')
    && rwPemeriksa.find(e => e.jenis === 'REVISI_DRAFT').versi === 2
    && rwPemeriksa[0].no_permintaan === '1761/Lit.PB/04/VI/2026'
    && rwPemeriksa[0].klien_nama === 'Klien Uji 176');
  const rwKepala = (await api(sv.base, kepala.cookie, 'GET', '/api/anev/riwayat')).json.riwayat || [];
  const rwAdmin = (await api(sv.base, admin.cookie, 'GET', '/api/anev/riwayat')).json.riwayat || [];
  cek('Kepala + Admin TU melihat riwayat yang sama',
    rwKepala.length === 4 && rwAdmin.length === 4,
    `kepala=${rwKepala.length} admin=${rwAdmin.length}`);
  const rwLain = (await api(sv.base, pkLain.cookie, 'GET', '/api/anev/riwayat')).json.riwayat || [];
  cek('PK lain (pool, bukan pemeriksa Litmas ini): riwayat kosong',
    rwLain.length === 0, JSON.stringify(rwLain).slice(0, 200));
  const rwPenulis = (await api(sv.base, fay.cookie, 'GET', '/api/anev/riwayat')).json.riwayat || [];
  cek('penulis bukan pemeriksa: menu riwayat kosong (detail Litmas pintunya)',
    rwPenulis.length === 0, JSON.stringify(rwPenulis).slice(0, 200));
  const det = (await api(sv.base, fay.cookie, 'GET', `/api/litmas/${A.litmasId}`)).json;
  cek('detail Litmas penulis: riwayat_anev sama 4 tindakan',
    Array.isArray(det.riwayat_anev) && det.riwayat_anev.length === 4
    && det.riwayat_anev[0].jenis === 'LAYAK_SIDANG',
    JSON.stringify(det.riwayat_anev || []).slice(0, 300));
  const detAnev = (await api(sv.base, pemeriksa.cookie, 'GET', `/api/litmas/${A.litmasId}/anev`)).json;
  cek('/api/litmas/:id/anev riwayat_anev sama + riwayat putusan lama tetap',
    Array.isArray(detAnev.riwayat_anev) && detAnev.riwayat_anev.length === 4
    && Array.isArray(detAnev.riwayat) && detAnev.riwayat.length === 2);

  console.log('== Pendaftaran PK ke jadwal Operator TPP (tambahan Fayhsa) ==');
  // Akar pendaftaran putus: antrean hanya mengikuti pk_id baris alur
  // (kasus Layak hilang dari antrean PK penulis bila pk_id alur
  // kosong/basi + pk_id klien kosong), dan POST peserta hanya
  // mengakui pk_id Litmas/klien (403 walau tugasnya PK itu sendiri).
  const jadwalDaftar = await api(sv.base, admin.cookie, 'POST', '/api/sidang',
    { jenis_sidang: 'LITMAS', tanggal: '2027-01-13', waktu: '09:00',
      tempat: 'Ruang Sidang Uji 176' });
  cek('Operator/Admin buat jadwal pendaftaran terbuka',
    jadwalDaftar.ok && !!jadwalDaftar.json.pendaftaran_terbuka,
    jadwalDaftar.teks.slice(0, 200));
  const jadwalDaftarId = jadwalDaftar.json.id;
  let antreanFay = (await api(sv.base, fay.cookie, 'GET', '/api/antrian-tpp')).json || [];
  const barisA = antreanFay.find(r => Number(r.litmas_id) === Number(A.litmasId));
  cek('antrean PK penulis: kasus Layak tampil + boleh_daftar + pk efektif',
    !!barisA && barisA.boleh_daftar === 1
    && Number(barisA.pk_id_efektif) === Number(fay.id),
    JSON.stringify(barisA || {}).slice(0, 250));
  const antreanLain = (await api(sv.base, pkLain.cookie, 'GET', '/api/antrian-tpp')).json || [];
  cek('antrean PK lain tidak memuat kasus Fay',
    !antreanLain.some(r => Number(r.litmas_id) === Number(A.litmasId)));
  let daftarR = await api(sv.base, pkLain.cookie, 'POST',
    `/api/sidang/${jadwalDaftarId}/klien`, { litmas_id: A.litmasId });
  cek('PK lain mendaftarkan Litmas Fay tetap 403', daftarR.status === 403,
    daftarR.teks.slice(0, 180));
  daftarR = await api(sv.base, fay.cookie, 'POST',
    `/api/sidang/${jadwalDaftarId}/klien`,
    { litmas_id: A.litmasId, jenis_usulan: 'PB', kelengkapan: 'Lengkap' });
  cek('PK penulis mendaftarkan Litmas Layak caseload sendiri ke jadwal Operator',
    daftarR.ok && Number(daftarR.json.sidang_id) === Number(jadwalDaftarId),
    daftarR.teks.slice(0, 220));
  const detDaftar = await api(sv.base, fay.cookie, 'GET', `/api/sidang/${jadwalDaftarId}`);
  cek('detail jadwal memuat peserta yang baru didaftarkan PK',
    detDaftar.ok && detDaftar.json.items.some(it =>
      Number(it.litmas_id) === Number(A.litmasId)));
  async function buatLayak176(nama, noPermintaan) {
    const X = await buatTugasLitmas(sv.base, reg, fay, nama, noPermintaan, '2026-06-04');
    await api(sv.base, fay.cookie, 'PUT', `/api/tugas/${X.tugasId}`,
      { status: 'DIPROSES', rencana_tanggal_pelaksanaan: besok });
    await unggah(sv.base, fay.cookie, `/api/litmas/${X.litmasId}/bukti-pelaksanaan`,
      [['foto_bukti', JPG, 'image/jpeg', 'foto-daftar-176.jpg'],
       ['surat_srikandi', Buffer.from('%PDF-1.4 surat daftar 176'), 'application/pdf', 'surat-daftar-176.pdf']]);
    await unggah(sv.base, fay.cookie, `/api/litmas/${X.litmasId}/laporan-draft`,
      [['file', Buffer.from('%PDF-1.4 draft daftar 176'), 'application/pdf', 'draft-daftar-176.pdf']],
      { pemeriksa_id: pemeriksa.id });
    await api(sv.base, pemeriksa.cookie, 'POST', `/api/litmas/${X.litmasId}/anev/klaim`, {});
    const layakX = await api(sv.base, pemeriksa.cookie, 'POST',
      `/api/litmas/${X.litmasId}/anev`, { hasil: 'LAYAK_SIDANG', catatan: 'Layak.' });
    if (!layakX.ok) throw new Error('layak gagal: ' + layakX.teks.slice(0, 200));
    return X;
  }
  const B176 = await buatLayak176('Klien Daftar Alur Kosong 176', '1765/Lit.PB/04/VI/2026');
  const dbDaftar = new DatabaseSync(path.join(dirSandbox, 'data', 'monalisa.db'));
  dbDaftar.prepare('UPDATE alur_kasus SET pk_id=NULL WHERE litmas_id=?').run(B176.litmasId);
  dbDaftar.prepare('UPDATE klien SET pk_id=NULL WHERE id=?').run(B176.klienId);
  dbDaftar.close();
  antreanFay = (await api(sv.base, fay.cookie, 'GET', '/api/antrian-tpp')).json || [];
  const barisB = antreanFay.find(r => Number(r.litmas_id) === Number(B176.litmasId));
  cek('pk_id alur + klien kosong: kasus tetap di antrean penulis, boleh daftar',
    !!barisB && barisB.boleh_daftar === 1
    && Number(barisB.pk_id_efektif) === Number(fay.id)
    && barisB.pk_nama === 'Fayhsa', JSON.stringify(barisB || {}).slice(0, 250));
  daftarR = await api(sv.base, fay.cookie, 'POST',
    `/api/sidang/${jadwalDaftarId}/klien`, { litmas_id: B176.litmasId });
  cek('daftar kasus pk_id alur kosong diterima', daftarR.ok,
    daftarR.teks.slice(0, 200));
  const C176 = await buatLayak176('Klien Daftar Tugas 176', '1766/Lit.PB/04/VI/2026');
  const dbDaftar2 = new DatabaseSync(path.join(dirSandbox, 'data', 'monalisa.db'));
  dbDaftar2.prepare('UPDATE litmas SET pk_id=NULL WHERE id=?').run(C176.litmasId);
  dbDaftar2.prepare('UPDATE klien SET pk_id=NULL WHERE id=?').run(C176.klienId);
  dbDaftar2.close();
  antreanFay = (await api(sv.base, fay.cookie, 'GET', '/api/antrian-tpp')).json || [];
  const barisC = antreanFay.find(r => Number(r.litmas_id) === Number(C176.litmasId));
  cek('pk_id Litmas + klien kosong, tugas PK sendiri: antrean + boleh daftar',
    !!barisC && barisC.boleh_daftar === 1
    && Number(barisC.pk_id_efektif) === Number(fay.id),
    JSON.stringify(barisC || {}).slice(0, 250));
  daftarR = await api(sv.base, fay.cookie, 'POST',
    `/api/sidang/${jadwalDaftarId}/klien`, { litmas_id: C176.litmasId });
  cek('daftar kasus caseload via tugas diterima (bukan 403)', daftarR.ok,
    daftarR.teks.slice(0, 200));

  console.log('== Bug detail Sidang TPP 16 Des 2026 (jadwal tampil, detail 404) ==');
  // Akar: /api/sidang/jadwal menampilkan semua jadwal + tombol Detail
  // ke semua PK, tetapi GET /api/sidang/:id 404 untuk PK yang belum
  // punya peserta caseload pada jadwal itu (jadwal kosong / peserta
  // PK lain). Perbaikan: detail jadwal terbuka, peserta/finalisasi/
  // berita acara tersaring caseload PK yang membuka.
  await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'ahmadcontoh176', password: 'uji12345',
      nama: 'Ahmad Saipulloh (contoh uji)', peran: 'PK', seksi: 'BKD',
      nip: '199001012020019999', jabatan_fungsional: 'PK_MUDA' });
  const ahmad = await login(sv.base, 'ahmadcontoh176', 'uji12345');
  cek('login PK contoh konteks Ahmad', ahmad.ok);
  const jadwalBaru = await api(sv.base, admin.cookie, 'POST', '/api/sidang',
    { jenis_sidang: 'LITMAS', tanggal: '2026-12-16', waktu: '09:00',
      tempat: 'Ruang Sidang Uji 176' });
  cek('Operator/Admin buat jadwal Rabu 16 Des 2026', jadwalBaru.ok,
    jadwalBaru.teks.slice(0, 200));
  const sidangId176 = jadwalBaru.json.id;
  const daftarJadwalAhmad = (await api(sv.base, ahmad.cookie, 'GET',
    '/api/sidang/jadwal')).json || [];
  cek('jadwal tampil di daftar Antrean untuk PK',
    daftarJadwalAhmad.some(j => Number(j.id) === Number(sidangId176)
      && j.tanggal === '2026-12-16'));
  let detSidang = await api(sv.base, ahmad.cookie, 'GET',
    `/api/sidang/${sidangId176}`);
  cek('detail jadwal KOSONG terbuka untuk PK (bukan Sidang tidak ditemukan)',
    detSidang.ok && detSidang.json.tanggal === '2026-12-16'
    && detSidang.json.items.length === 0
    && detSidang.json.jumlah_peserta === 0, detSidang.teks.slice(0, 250));
  // Peserta caseload Ahmad (data contoh langsung di DB sandbox).
  const dbSidang = new DatabaseSync(path.join(dirSandbox, 'data', 'monalisa.db'));
  const kAhmad = dbSidang.prepare(`INSERT INTO klien
    (nama,kategori,no_registrasi,jenis_program,pk_id)
    VALUES ('Klien Contoh Sidang 176','Dewasa','REG-CONTOH-176','PB',?)`)
    .run(ahmad.id).lastInsertRowid;
  const lAhmad = dbSidang.prepare(`INSERT INTO litmas
    (klien_id,no_permintaan,pemohon,tgl_permintaan,status,jenis_litmas,pk_id)
    VALUES (?,'999/Lit.PB/16/XII/2026','Lapas Contoh','2026-12-16',
      'Selesai','PB',?)`).run(kAhmad, ahmad.id).lastInsertRowid;
  const skAhmad = dbSidang.prepare(`INSERT INTO sidang_klien
    (sidang_id,litmas_id,klien_id,keputusan) VALUES (?,?,?,'Disetujui')`)
    .run(sidangId176, lAhmad, kAhmad).lastInsertRowid;
  dbSidang.prepare('UPDATE sidang_tpp SET berita_acara=? WHERE id=?')
    .run('Berita acara rahasia peserta 176', sidangId176);
  const fin176 = dbSidang.prepare(`INSERT INTO finalisasi_laporan
    (sidang_id,litmas_id,status,nomor_surat_keluar)
    VALUES (?,?, 'DIKIRIM_SRIKANDI','B-176/CONTOH')`)
    .run(sidangId176, lAhmad).lastInsertRowid;
  dbSidang.prepare(`INSERT INTO finalisasi_peserta
    (finalisasi_id,sidang_klien_id,litmas_id,klien_id,status)
    VALUES (?,?,?,?,'DIKIRIM_SRIKANDI')`)
    .run(fin176, skAhmad, lAhmad, kAhmad);
  // Peserta kedua: pk_id Litmas/klien kosong, caseload Fay lewat tugas.
  const kTugas = dbSidang.prepare(`INSERT INTO klien
    (nama,kategori,no_registrasi,jenis_program)
    VALUES ('Klien Tugas Sidang 176','Dewasa','REG-TUGAS-176','PB')`)
    .run().lastInsertRowid;
  const lTugas = dbSidang.prepare(`INSERT INTO litmas
    (klien_id,no_permintaan,pemohon,tgl_permintaan,status,jenis_litmas)
    VALUES (?,'998/Lit.PB/16/XII/2026','Lapas Contoh','2026-12-16',
      'Selesai','PB')`).run(kTugas).lastInsertRowid;
  dbSidang.prepare(`INSERT INTO sidang_klien
    (sidang_id,litmas_id,klien_id,keputusan) VALUES (?,?,?,'Diajukan')`)
    .run(sidangId176, lTugas, kTugas);
  dbSidang.prepare(`INSERT INTO tugas_pk
    (pk_id,klien_id,litmas_id,jenis_tugas,status)
    VALUES (?,?,?,'Litmas PB','SELESAI')`).run(fay.id, kTugas, lTugas);
  dbSidang.close();
  detSidang = await api(sv.base, ahmad.cookie, 'GET', `/api/sidang/${sidangId176}`);
  cek('Ahmad membuka detail: hanya peserta caseload-nya, total 2',
    detSidang.ok && detSidang.json.items.length === 1
    && detSidang.json.items[0].klien_nama === 'Klien Contoh Sidang 176'
    && detSidang.json.jumlah_peserta === 2
    && detSidang.json.finalisasi
    && detSidang.json.finalisasi.peserta.length === 1
    && detSidang.json.berita_acara.includes('rahasia'),
    detSidang.teks.slice(0, 300));
  const detFay = await api(sv.base, fay.cookie, 'GET', `/api/sidang/${sidangId176}`);
  cek('PK lain membuka detail jadwal yang sama: terbuka, peserta Ahmad tersaring, peserta via tugas tampil',
    detFay.ok && detFay.json.jumlah_peserta === 2
    && detFay.json.items.length === 1
    && detFay.json.items[0].klien_nama === 'Klien Tugas Sidang 176'
    && !detFay.teks.includes('Klien Contoh Sidang 176')
    && detFay.json.finalisasi.peserta.length === 1
    && detFay.json.finalisasi.peserta[0].klien_nama === 'Klien Tugas Sidang 176',
    detFay.teks.slice(0, 300));
  const detLain = await api(sv.base, pkLain.cookie, 'GET', `/api/sidang/${sidangId176}`);
  cek('PK tanpa peserta caseload: detail terbuka, tanpa bocor peserta/finalisasi/berita acara',
    detLain.ok && detLain.json.items.length === 0
    && detLain.json.jumlah_peserta === 2
    && detLain.json.finalisasi === null
    && detLain.json.berita_acara_tersembunyi === 1
    && !detLain.teks.includes('Klien Contoh Sidang 176')
    && !detLain.teks.includes('rahasia peserta'),
    detLain.teks.slice(0, 300));
  const finLain = await api(sv.base, pkLain.cookie, 'GET',
    `/api/sidang/${sidangId176}/finalisasi`);
  cek('GET finalisasi PK tanpa peserta: 200 tersaring null (bukan 404)',
    finLain.ok && finLain.json.finalisasi === null, finLain.teks.slice(0, 200));
  const lapAhmad = await api(sv.base, ahmad.cookie, 'GET',
    `/api/sidang/${sidangId176}/laporan`);
  cek('laporan Ahmad: peserta sendiri saja',
    lapAhmad.ok && lapAhmad.teks.includes('Klien Contoh Sidang 176')
    && !lapAhmad.teks.includes('Klien Tugas Sidang 176'));
  const lapLain = await api(sv.base, pkLain.cookie, 'GET',
    `/api/sidang/${sidangId176}/laporan`);
  cek('laporan PK tanpa peserta caseload tetap ditolak 403',
    lapLain.status === 403, lapLain.teks.slice(0, 160));
  const daftarMenuLain = (await api(sv.base, pkLain.cookie, 'GET',
    '/api/sidang?page=1&limit=50')).json.rows || [];
  cek('daftar menu Sidang PK tetap hanya caseload-nya',
    !daftarMenuLain.some(r => Number(r.id) === Number(sidangId176)));
  const detTidakAda = await api(sv.base, ahmad.cookie, 'GET', '/api/sidang/999999');
  cek('sidang yang benar-benar tidak ada tetap 404',
    detTidakAda.status === 404
    && detTidakAda.json.error === 'Sidang tidak ditemukan');

  console.log('== Cek cepat permukaan tersaji ==');
  const appJs = await (await fetch(sv.base + '/app.js')).text();
  cek('app.js tersaji v1.77 tanpa teks ≤2026, ada tab Riwayat + tabel tugas',
    appJs.includes("const APP_VERSION = 'v1.83';") && !appJs.includes('≤2026')
    && appJs.includes('Riwayat Anev') && appJs.includes('tugas-tabel'));
} finally { await sv.berhenti(); }

console.log('== Migrasi v1.31 di salinan DB lama (syntax error kurung berlebih) ==');
{
  // Akar: query pembatalan warisan lama punya kurung tutup berlebih
  // satu di akhir NOT EXISTS tugas_pk -> "near \")\": syntax error"
  // tiap start. DB lama disimulasikan: anev_penugasan TANPA
  // diterima_pada + penugasan warisan campuran.
  const dirLama = buatSandbox();
  let svLama = await jalankanServer(dirLama);
  cek('start segar: log tanpa Migrasi v1.31 dilewati/syntax error',
    !svLama.log().includes('Migrasi v1.31 dilewati') && !svLama.log().includes('syntax error'),
    svLama.log().split('\n').filter(l => l.includes('v1.31')).join(' | '));
  const regL = await login(svLama.base, 'kasubsi_reg', 'reg123');
  const fayL = await login(svLama.base, 'fayhsa', 'fayhsa123');
  const adminL = await login(svLama.base, 'admin', 'admin123');
  await api(svLama.base, adminL.cookie, 'POST', '/api/users',
    { username: 'pkpertama176', password: 'uji12345', nama: 'PK Pertama 176',
      peran: 'PK', seksi: 'BKD', nip: '199001012020012178', jabatan_fungsional: 'PK_PERTAMA' });
  const pertamaL = await login(svLama.base, 'pkpertama176', 'uji12345');
  // Episode aktif 2026 (ada tugas tertaut) -> penugasan pool dipertahankan
  const E = await buatTugasLitmas(svLama.base, regL, fayL, 'Klien Episode 176', '1762/Lit.PB/04/VI/2026', '2026-06-04');
  await svLama.berhenti();
  const dbLama = new DatabaseSync(path.join(dirLama, 'data', 'monalisa.db'));
  dbLama.exec(`CREATE TABLE anev_penugasan_lama (id INTEGER PRIMARY KEY AUTOINCREMENT,
      litmas_id INTEGER NOT NULL, pemeriksa_id INTEGER NOT NULL, ditugaskan_oleh INTEGER,
      tgl_ditugaskan TEXT NOT NULL DEFAULT (datetime('now','localtime')),
      status TEXT NOT NULL DEFAULT 'DITUGASKAN');
    INSERT INTO anev_penugasan_lama (id,litmas_id,pemeriksa_id,ditugaskan_oleh,tgl_ditugaskan,status)
      SELECT id,litmas_id,pemeriksa_id,ditugaskan_oleh,tgl_ditugaskan,status FROM anev_penugasan;
    DROP TABLE anev_penugasan; ALTER TABLE anev_penugasan_lama RENAME TO anev_penugasan;`);
  const kL = dbLama.prepare("INSERT INTO klien (nama,kategori,no_registrasi,jenis_program) VALUES ('Klien Lama 176','Dewasa','REG-LAMA-176','PB')").run();
  const litHistoris = dbLama.prepare("INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,tgl_diterima,status,jenis_litmas) VALUES (?,'1763/Lit.PB/04/VI/2025','Lapas','2025-06-04','2025-06-04','Selesai','PB')").run(kL.lastInsertRowid);
  const lit2027 = dbLama.prepare("INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,tgl_diterima,status,jenis_litmas) VALUES (?,'1764/Lit.PB/04/VI/2027','Lapas','2027-06-04','2027-06-04','Selesai','PB')").run(kL.lastInsertRowid);
  const kepalaId = dbLama.prepare("SELECT id FROM users WHERE username='kepala'").get().id;
  const insPen = dbLama.prepare("INSERT INTO anev_penugasan (litmas_id,pemeriksa_id,status) VALUES (?,?, 'DITUGASKAN')");
  const penKepala = insPen.run(litHistoris.lastInsertRowid, kepalaId).lastInsertRowid;
  const penPertama = insPen.run(lit2027.lastInsertRowid, pertamaL.id).lastInsertRowid;
  const penEpisode = insPen.run(E.litmasId, fayL.id).lastInsertRowid;
  const pen2027 = insPen.run(lit2027.lastInsertRowid, fayL.id).lastInsertRowid;
  dbLama.close();
  svLama = await jalankanServer(dirLama);
  const logLama = svLama.log();
  cek('restart DB lama: migrasi v1.31 jalan, tanpa syntax error/dilewati',
    logLama.includes('Migrasi v1.31: anev_penugasan.diterima_pada ditambahkan')
    && !logLama.includes('Migrasi v1.31 dilewati') && !logLama.includes('syntax error'),
    logLama.split('\n').filter(l => l.includes('v1.31')).join(' | '));
  await svLama.berhenti();
  const dbCek = new DatabaseSync(path.join(dirLama, 'data', 'monalisa.db'));
  const statusPen = (id) => dbCek.prepare('SELECT status FROM anev_penugasan WHERE id=?').get(id).status;
  cek('warisan bukan-pool (Kepala historis + PK Pertama 2027) dibatalkan',
    statusPen(penKepala) === 'DIBATALKAN' && statusPen(penPertama) === 'DIBATALKAN');
  cek('pool episode aktif 2026 + pool 2027 dipertahankan',
    statusPen(penEpisode) === 'DITUGASKAN' && statusPen(pen2027) === 'DITUGASKAN');
  cek('kolom diterima_pada ada sesudah migrasi DB lama',
    dbCek.prepare('PRAGMA table_info(anev_penugasan)').all().some(c => c.name === 'diterima_pada'));
  const pesanSistem = dbCek.prepare("SELECT COUNT(*) c FROM diskusi_anev WHERE sistem=1 AND pesan LIKE 'Pemeriksa anev diganti%'").get().c;
  dbCek.close();
  svLama = await jalankanServer(dirLama);
  cek('restart kedua idempoten: tanpa dilewati, tanpa pembatalan ulang',
    !svLama.log().includes('Migrasi v1.31 dilewati')
    && !svLama.log().includes('penugasan anev lama dibatalkan'),
    svLama.log().split('\n').filter(l => l.includes('v1.31')).join(' | '));
  await svLama.berhenti();
  const dbCek2 = new DatabaseSync(path.join(dirLama, 'data', 'monalisa.db'));
  cek('pesan sistem pembatalan tidak dobel sesudah restart kedua',
    dbCek2.prepare("SELECT COUNT(*) c FROM diskusi_anev WHERE sistem=1 AND pesan LIKE 'Pemeriksa anev diganti%'").get().c === pesanSistem
    && pesanSistem === 2, `pesan=${pesanSistem}`);
  dbCek2.close();
}

console.log(`\nHasil v1.76: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
