// Uji v1.73 — Tampilan Clean fokus registrasi + progres Litmas
// (keluhan Fayhsa 16 Des 2026 20:20 WIB). Status Litmas murni
// turunan aktivitas: dropdown Status Litmas di Catat Pelaksanaan
// dihapus, server menolak ubah status manual mode pelaksanaan,
// Litmas <=2026 Selesai otomatis sesudah foto+surat Srikandi
// lengkap. Modal Langkah Tugas/Catat Pelaksanaan/detail Litmas
// bertab satu seksi; teks panjang fokus Litmas dipangkas.
// Jalankan dari root salinan uji: node tools/test-v173.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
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
const css = readFileSync('public/style.css', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat

console.log('== Sintaks + versi + definisi + statis clean Litmas ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.85';"));
cek('definisi v1.73 di AGENTS.md sebelum Sebelum push',
  agents.indexOf('## Definisi v1.73') >= 0
  && agents.indexOf('## Definisi v1.73') < agents.indexOf('## Sebelum push')
  && agents.includes('Tampilan Clean'));
cek('dropdown Status Litmas manual hilang dari UI + submit tanpa status',
  !app.includes('mLitPelStatus') && !app.includes('Status Litmas</label><select')
  && app.includes('<dt>Progres</dt><dd>${esc(l.progres_litmas_label || l.status_tampilan || l.status)}')); // v1.96 label progres pipeline
cek('server menolak status manual mode pelaksanaan + auto Selesai bukti lengkap',
  srv.includes('status Litmas murni turunan aktivitas')
  && srv.includes('statusOtomatis173')
  && srv.includes("pelBukti173.foto && pelBukti173.surat_srikandi"));
cek('modal bertab satu seksi: Langkah, Catat Pelaksanaan, detail Litmas',
  app.includes('function modalTab(btn, id)')
  && app.includes("'tabLangkahBukti'") && app.includes("'tabLangkahHasil'") // v1.92/v1.96 tab hasil langkah tugas
  && app.includes("'tabLitRingkas'") && css.includes('.modal-tabs button.active'));
cek('wizard Assign bernomor seksi + kaki sticky',
  app.includes('1. Penyerahan Berkas') && app.includes('5. Penunjukan PK')
  && css.includes('.wizard-foot{position:sticky'));
cek('penjamin bertab: form Identitas/Alamat + wizard Ada/Baru + tab bersarang aman',
  app.includes("p + 'TabIdentitas'") && app.includes("'tabPjAda'")
  && app.includes("p.closest('.modal-tabs-wrap') === wrap"));
cek('layanan lain tidak disentuh rename-nya (Ubah Status bimker tetap)',
  app.includes("openProgramKerjaEditModal(${p.id})\">Ubah Status</button>"));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v173-'));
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
let portBerikut = 33173 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v173', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
    { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Uji 173' });
  await api(base, reg.cookie, 'PUT', `/api/registrasi/${rg.json.id}`, { klien_id: k.json.id });
  const fd = new FormData();
  fd.append('file', new Blob(['%PDF-1.4 usulan uji'], { type: 'application/pdf' }), 'usulan-173.pdf');
  const up = await fetch(`${base}/api/klien/${k.json.id}/dokumen-usulan`,
    { method: 'POST', headers: { Cookie: reg.cookie }, body: fd });
  const upJson = await up.json().catch(() => ({}));
  const assign = await api(base, reg.cookie, 'POST', `/api/klien/${k.json.id}/layanan`,
    { registrasi_id: rg.json.id, jenis_layanan: 'Litmas PB', program: 'PB',
      jenis_penyerahan: 'LITMAS', pemohon: 'Lapas Uji 173',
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

const sv = await jalankanServer(buatSandbox());
try {
  console.log('== Cek cepat render: halaman utama + modal root ==');
  const home = await (await fetch(sv.base + '/')).text();
  cek('halaman utama ter-render, modal root ada', home.includes('id="modalRoot"') && home.includes('MONALISA'));
  const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
  const fay = await login(sv.base, 'fayhsa', 'fayhsa123');
  cek('login registrasi + penulis', reg.ok && fay.ok);

  console.log('== Litmas 2026 aktif: status manual ditolak, bukti lengkap lanjut draft (v1.74) ==');
  const A = await buatTugasLitmas(sv.base, reg, fay, 'Klien Uji 173', '1731/Lit.PB/04/VI/2026', '2026-06-04');
  let r = await api(sv.base, fay.cookie, 'PUT', `/api/litmas/${A.litmasId}`,
    { status: 'Selesai', rekomendasi: 'Layak' });
  cek('PUT status Selesai manual ditolak 400 berarahan aktivitas',
    r.status === 400 && /otomatis mengikuti aktivitas/.test(r.teks), r.teks.slice(0, 200));
  r = await api(sv.base, fay.cookie, 'PUT', `/api/litmas/${A.litmasId}`,
    { kelengkapan: 'Lengkap', rekomendasi: 'Layak PB', penggalian_penjamin: 'Sanggup',
      catatan_pelaksanaan: 'Wawancara selesai' });
  cek('Catat Pelaksanaan tanpa status tersimpan', r.ok && r.json.status !== 'Selesai', r.teks.slice(0, 200));
  const besok173 = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  await api(sv.base, fay.cookie, 'PUT', `/api/tugas/${A.tugasId}`,
    { status: 'DIPROSES', rencana_tanggal_pelaksanaan: besok173 });
  let b = await unggahBukti(sv.base, fay.cookie, A.litmasId,
    [['foto_bukti', JPG, 'image/jpeg', 'foto-173.jpg']]);
  cek('unggah foto saja sesudah Mulai: tersimpan, belum Selesai',
    b.ok && b.json.litmas_status !== 'Selesai' && b.json.pelaksanaan?.foto,
    JSON.stringify(b.json).slice(0, 200));
  b = await unggahBukti(sv.base, fay.cookie, A.litmasId,
    [['surat_srikandi', Buffer.from('%PDF-1.4 surat tugas uji'), 'application/pdf', 'surat-173.pdf']]);
  cek('foto+surat lengkap: BUKTI_LENGKAP lanjut draft, belum Selesai (v1.74)',
    b.ok && b.json.litmas_status !== 'Selesai'
    && b.json.pelaksanaan?.tahap === 'BUKTI_LENGKAP', JSON.stringify(b.json).slice(0, 200));
  const litA = (await api(sv.base, fay.cookie, 'GET', `/api/litmas/${A.litmasId}`)).json;
  cek('detail Litmas belum Selesai + rekomendasi utuh',
    litA.status !== 'Selesai' && litA.rekomendasi === 'Layak PB');
  const tugasA = (await api(sv.base, fay.cookie, 'GET', '/api/tugas')).json;
  const barisA = (tugasA.rows || tugasA).find(t => Number(t.id) === Number(A.tugasId));
  cek('tugas Litmas tetap DIPROSES menunggu draft (v1.74)', barisA && barisA.status === 'DIPROSES',
    JSON.stringify(barisA || {}).slice(0, 200));

  console.log('== Litmas 2027: status manual tetap ditolak ==');
  const B = await buatTugasLitmas(sv.base, reg, fay, 'Klien Uji 173 B', '1732/Lit.PB/04/VI/2027', '2027-06-04');
  r = await api(sv.base, fay.cookie, 'PUT', `/api/litmas/${B.litmasId}`,
    { status: 'Diproses', rekomendasi: 'x' });
  cek('PUT status Diproses manual Litmas 2027 ditolak 400', r.status === 400, r.teks.slice(0, 200));
} finally { await sv.berhenti(); }

console.log(`\nHasil v1.73: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
