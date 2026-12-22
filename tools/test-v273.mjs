// Uji v2.73 — Tanda tangan klien asesmen bisa diambil SEBELUM
// asesmen disimpan (Fayhsa 22 Des 2026: "Jadi alurnya asesmen
// di simpan dulu ya baru ttd klien?" -> "Iya gitu aja" untuk
// tanda tangan dulu baru simpan sekalian). Tanda tangan ditahan
// di form, ikut terkirim sekali simpan, server memvalidasi PNG
// sebelum menulis dan menyimpan asesmen + tanda tangan dalam
// satu transaksi. Alur lama (tanda tangan ulang/ganti/hapus
// sesudah simpan) tetap jalan. Data samaran, sandbox kosong.
// Jalankan: node tools/test-v273.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 500)}`); }
}
function nodeCheck(p) { try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); return true; } catch { return false; } }
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const srv = readFileSync('server.js', 'utf8');
const app = readFileSync('public/app.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

console.log('== Sintaks + versi + definisi ==');
cek('node --check server.js + app.js',
  nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION v2.80', app.includes("const APP_VERSION = 'v2.82';"));
cek('definisi v2.73 di arsip sesudah v2.72 + aturan hidup ttd sebelum simpan',
  arsip.indexOf('## Definisi v2.73') > arsip.indexOf('## Definisi v2.72')
  && agents.includes('Tanda tangan klien asesmen sebelum simpan (v2.73'));
cek('tombol TTD tidak lagi dikunci "Simpan asesmen dulu"',
  !app.includes('disabled title="Simpan asesmen dulu"')
  && !app.includes('Simpan asesmen dulu sebelum tanda tangan klien')
  && app.includes('Pilih layanan klien yang terdaftar dulu, baru klien tanda tangan'));
cek('tanda tangan ditahan di form + indikator + ikut sekali simpan',
  app.includes('ttdPending') && app.includes('ttd_klien_data_url: ASESMEN_FORM.ttdPending')
  && app.includes('sudah diambil ✓ — tersimpan bersamaan saat Simpan Asesmen ditekan')
  && app.includes('hapusTtdKlienAsesmenV273'));
cek('jawaban diubah sesudah ttd: catatan jujur, tidak dikosongkan diam-diam',
  app.includes('ttdJawabanBerubah')
  && app.includes('jawaban diubah sesudah klien tanda tangan')
  && app.includes('minta klien tanda tangan ulang'));
cek('modal ttd tetap tanpa skor; canvas kosong ditolak',
  app.includes('Lembar Persetujuan Asesmen') && app.includes('_adaCoretan')
  && app.includes('Klien belum tanda tangan'));
cek('server: validasi PNG sebelum menulis + satu transaksi asesmen+ttd',
  srv.includes('function asesmenValidasiTtdKlienV273')
  && srv.includes('ttd_klien_data_url')
  && srv.includes('asesmen belum disimpan')
  && srv.includes('jalankanTransaksi(() => {'));
cek('login tidak disentuh blok v2.73',
  !srv.slice(srv.indexOf('// v2.73 — tanda tangan klien'),
    srv.indexOf("app.all('/api/*'")).includes('loginView'));

// ---------- server sandbox (database kosong terpisah) ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v273-'));
  for (const f of ['server.js', 'hari-libur-skb-2026-2027.json'])
    cpSync(path.join(akar, f), path.join(dir, f));
  for (const d of ['lib', 'db', 'public'])
    cpSync(path.join(akar, d), path.join(dir, d), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  if (existsSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json')))
    cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'),
      path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  return dir;
}
let portBerikut = 32730 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v273-rahasia-sandbox' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  const anak = spawn('node', ['server.js'],
    { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 240000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null)
      throw new Error('server uji mati:\n' + keluaran.slice(-2000));
    try { const r = await fetch(base + '/'); if (r.ok) break; }
    catch (e) { /* belum siap */ }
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

console.log('== Sandbox v2.73 ==');
const PNG_TTD = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMgAAAA8CAYAAAAjW/WRAAAACXBIWXMAAAPoAAAD6AG1e1JrAAABpElEQVR4nO3XsVFEQRDEUIKYYDvijYMEwKEokPEMJaAe7b/7uNsDB25gXzr4IEYcbmDfOhCIQARyAnEEHoL3Ewe+IA7H43ECcQQegucL4gg8BPe7DvzEEpWoTiCOwEPwfEEcgYfg/MRyBB6C91cO/AdxbB6cE4gj8BA8XxBH4CE4P7EcgYfg+Q/iCDwE9/8O/EkPjIBlHQgkMAKWdSCQwAhY1oFAAiNgWQcCCYyAZR0IJDAClnUgkMAIWNaBQAIjYFkHAgmMgGUdCCQwAhY1oFAAiNgWQcCCYyAZR0IJDAClnUgkMAIWNaBQAIjYFkHAgmMgGUdCCQwApZ1IJDACFjWgUACI2BZBwIJjIBlHQgkMAKWdSCQwAhY1oFAAiNgWQcCCYyAZR0IJDAClnUgkMAIWNaBQAIjYFkHAgmMgGUdCCQwApZ1IJDACFjWgUACI2BZBwIJjIBlHQgkMAKWdSCQwAhY1oFAAiNgWQcCCYyAZR0IJDAClnUgkMAIWNaBQAIjYFkHn0JsbWrxrxv6AAAAAElFTkSuQmCC';
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  for (const [username, nama, nip] of [['pk_ttd273', 'PK TTD 273', '199001012020012731'],
      ['pk_lain273', 'PK Lain 273', '199001012020012732']]) {
    await api(sv.base, admin.cookie, 'POST', '/api/users',
      { username, password: 'uji12345', nama, peran: 'PK', seksi: 'BKD', nip,
        jabatan_fungsional: 'PK_MUDA' });
  }
  const pk = await login(sv.base, 'pk_ttd273', 'uji12345');
  const pkLain = await login(sv.base, 'pk_lain273', 'uji12345');
  cek('login Admin + PK', admin.ok && pk.ok && pkLain.ok);

  const dbUji = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const klienId = Number(dbUji.prepare(`INSERT INTO klien
    (no_registrasi,nama,tgl_lahir,jenis_kelamin,kategori,jenis_program,pasal,asal,pk_id,status)
    VALUES ('0001/DW/XII/2026','Klien Uji TTD','1990-01-01','L','Dewasa','CB','Pasal Uji','Lapas Uji',?,'Aktif')`)
    .run(pk.id).lastInsertRowid);
  const kedId = Number(dbUji.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,pk_id,status)
    VALUES (?,'PASCA_AJUDIKASI','Litmas CB','CB','2026-12-01',?,'Aktif')`)
    .run(klienId, pk.id).lastInsertRowid);
  const hitungAsesmen = () => dbUji.prepare(
    'SELECT COUNT(*) AS n FROM asesmen_klien WHERE klien_id=?').get(klienId).n;

  // 1) Tanda tangan tidak valid sebelum simpan: tidak ada yang tersimpan.
  const gagalSimpan = await api(sv.base, pk.cookie, 'POST',
    `/api/klien/${klienId}/asesmen`, {
      kedudukan_id: kedId, tgl_pelaksanaan: '2026-12-22', jawaban: {},
      ttd_klien_data_url: 'data:image/png;base64,bukanpngsungguhan',
    });
  cek('ttd tidak valid sebelum simpan ditolak 400, asesmen tidak ikut tersimpan',
    gagalSimpan.status === 400 && hitungAsesmen() === 0,
    gagalSimpan.status + ' n=' + hitungAsesmen());

  // 2) Tanda tangan dulu, simpan sekalian: satu kali simpan keduanya masuk.
  const simpan = await api(sv.base, pk.cookie, 'POST',
    `/api/klien/${klienId}/asesmen`, {
      kedudukan_id: kedId, tgl_pelaksanaan: '2026-12-22',
      tujuan: 'Perencanaan program re-integrasi CB', jawaban: {},
      ttd_klien_data_url: PNG_TTD,
    });
  cek('simpan sekali jalan: asesmen + tanda tangan klien tersimpan bersamaan',
    simpan.ok && simpan.json.asesmen.ada_ttd_klien === true
    && !!simpan.json.asesmen.ttd_klien_pada && hitungAsesmen() === 1,
    JSON.stringify(simpan.json).slice(0, 300));
  const asesmenId = simpan.json.asesmen.id;
  const barisDb = dbUji.prepare(
    'SELECT ttd_klien_png, ttd_klien_pada FROM asesmen_klien WHERE id=?').get(asesmenId);
  cek('gambar tanda tangan + waktu tercatat di database asesmen itu',
    barisDb.ttd_klien_png === PNG_TTD && !!barisDb.ttd_klien_pada);

  // 3) Dokumen memuat tanda tangan yang diambil sebelum simpan.
  const dok = await api(sv.base, pk.cookie, 'GET',
    `/api/asesmen/${asesmenId}/dokumen?instrumen=persetujuan`);
  cek('lembar persetujuan memuat tanda tangan klien hasil sekali simpan',
    dok.ok && dok.teks.includes(PNG_TTD.slice(0, 60)));

  // 4) Alur lama: tanda tangan ulang sesudah simpan tetap jalan.
  const ulang = await api(sv.base, pk.cookie, 'POST',
    `/api/asesmen/${asesmenId}/ttd-klien`, { data_url: PNG_TTD });
  cek('tanda tangan ulang sesudah simpan (endpoint lama) tetap jalan',
    ulang.ok && ulang.json.asesmen.ada_ttd_klien === true);

  // 5) Ubah jawaban sesudah ttd lewat PUT tanpa ttd: ttd tidak hilang.
  const ubah = await api(sv.base, pk.cookie, 'PUT', `/api/asesmen/${asesmenId}`, {
    tgl_pelaksanaan: '2026-12-22', tujuan: 'Diubah sesudah tanda tangan',
    jawaban: { rriA: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  });
  cek('ubah jawaban sesudah ttd: tanda tangan tetap tersimpan, tidak dikosongkan',
    ubah.ok && ubah.json.asesmen.ada_ttd_klien === true);

  // 6) Hapus ttd (alur lama) lalu simpan ulang dengan ttd lewat PUT.
  const hapus = await api(sv.base, pk.cookie, 'DELETE',
    `/api/asesmen/${asesmenId}/ttd-klien`);
  cek('hapus tanda tangan sesudah simpan tetap jalan',
    hapus.ok && hapus.json.asesmen.ada_ttd_klien === false);
  const putTtd = await api(sv.base, pk.cookie, 'PUT', `/api/asesmen/${asesmenId}`, {
    tgl_pelaksanaan: '2026-12-22', jawaban: {}, ttd_klien_data_url: PNG_TTD,
  });
  cek('PUT ikut membawa tanda tangan baru tersimpan bersamaan',
    putTtd.ok && putTtd.json.asesmen.ada_ttd_klien === true);

  // 7) PK bukan caseload ditolak di semua jalan.
  const lainSimpan = await api(sv.base, pkLain.cookie, 'POST',
    `/api/klien/${klienId}/asesmen`,
    { kedudukan_id: kedId, jawaban: {}, ttd_klien_data_url: PNG_TTD });
  const lainTtd = await api(sv.base, pkLain.cookie, 'POST',
    `/api/asesmen/${asesmenId}/ttd-klien`, { data_url: PNG_TTD });
  const lainHapus = await api(sv.base, pkLain.cookie, 'DELETE',
    `/api/asesmen/${asesmenId}/ttd-klien`);
  cek('PK bukan caseload ditolak simpan+ttd, ttd ulang, dan hapus ttd',
    lainSimpan.status === 403 && lainTtd.status === 403 && lainHapus.status === 403
    && hitungAsesmen() === 1,
    [lainSimpan.status, lainTtd.status, lainHapus.status].join(','));

  // 8) Tanpa tanda tangan sama sekali tetap bisa simpan (tidak wajib).
  const tanpaTtd = await api(sv.base, pk.cookie, 'POST',
    `/api/klien/${klienId}/asesmen`,
    { kedudukan_id: kedId, tgl_pelaksanaan: '2026-12-22', jawaban: {} });
  cek('simpan tanpa tanda tangan tetap bisa (ttd tidak wajib)',
    tanpaTtd.ok && tanpaTtd.json.asesmen.ada_ttd_klien === false);

  // 9) Audit/aktivitas tidak memuat isi gambar tanda tangan.
  let aktivitas = '';
  try {
    aktivitas = dbUji.prepare(
      "SELECT group_concat(COALESCE(judul,'') || ' ' || COALESCE(detail,''), ' | ') AS s FROM aktivitas_klien WHERE klien_id=?")
      .get(klienId).s || '';
  } catch (e) { aktivitas = ''; }
  cek('aktivitas mencatat ttd tanpa isi gambar (tidak ada base64)',
    !aktivitas.includes('base64') && !aktivitas.includes(PNG_TTD.slice(30, 80)),
    aktivitas.slice(0, 200));
  dbUji.close();
} finally {
  await sv.berhenti();
}
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
