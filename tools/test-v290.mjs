// Uji v2.90 — tanpa info dobel di Profil Klien 360
// (Fayhsa 22 Des 2026: "Jangan ada info yang double ya").
// Tiap info tampil sekali per tampilan; tidak ada field hilang.
// Data samaran, sandbox database kosong terpisah.
// Jalankan: node tools/test-v290.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 400)}`); }
}
function nodeCheck(p) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); return true; }
  catch { return false; }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const index = readFileSync('public/index.html', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const profil = app.slice(app.indexOf('function renderProfile()'),
  app.indexOf('// v1.38 — data penjamin tahap Litmas'));
const ringkasan = app.slice(app.indexOf("if (CUR_TAB === 'ringkasan')"),
  app.indexOf("if (CUR_TAB === 'litmas')"));
const kedudukan = app.slice(app.indexOf('function kedudukanSectionHTML(k)'),
  app.indexOf('/* ---------- v1.34'));
const penjaminSec = app.slice(app.indexOf('function penjaminSebagianProfilHTML'),
  app.indexOf('function tugasSectionHTML(k)'));
const tahapSec = app.slice(app.indexOf('async function loadTahapSection'),
  app.indexOf('function openOrientasiModal'));
const hitung = (s, sub) => s.split(sub).length - 1;

console.log('== Sintaks + versi + definisi ==');
cek('node --check app/server', nodeCheck('public/app.js') && nodeCheck('server.js'));
cek('APP_VERSION v2.90', app.includes("const APP_VERSION = 'v2.90';"));
cek('definisi v2.90 sesudah v2.89 + aturan hidup',
  arsip.indexOf('## Definisi v2.90') > arsip.indexOf('## Definisi v2.89')
  && agents.includes('Tanpa info dobel di Profil Klien 360 (v2.90'));

console.log('== Kepala sekali, dobel dibuang ==');
cek('eyebrow dobel judul halaman dibuang, nama+foto tetap',
  !profil.includes('p360-eyebrow') && profil.includes('p360-nama')
  && profil.includes("avatarKlienHTML(k, 'lg')") && profil.includes('esc(k.nama)'));
cek('grid keterangan kunci sekali: register/kategori/PK/layanan',
  hitung(profil, "'No Registrasi'") === 1 && hitung(profil, "'Kategori',") === 1
  && hitung(profil, "'PK Penanggung Jawab'") === 1
  && hitung(profil, "'Layanan Berjalan'") === 1
  && profil.includes("'Belum ada PK tercatat'"));
cek('badge status/risiko/periode/residivis sekali di kepala',
  hitung(profil, 'keaktifanBadge(k)') === 1
  && hitung(profil, 'risikoBadge(k.asesmen_risiko)') === 1
  && hitung(profil, 'Periode ${fmtTgl(k.tgl_mulai)}') === 1
  && hitung(profil, 'residivisBadge(k)') === 1);
cek('notice arsip tanpa ulang label badge + stepper tanpa langkah dobel',
  !profil.includes('<b>Berakhir — Arsip.</b>')
  && profil.includes('label arsip hilang otomatis')
  && !app.slice(app.indexOf('function stepperHTML'), app.indexOf('function litmasStatusBadge')).includes('pipe-desc'));
cek('aksi kepala utuh sekali: kembali/foto/alih/cetak/arsip',
  hitung(profil, 'openAlihPkKlienModal()') === 1
  && hitung(profil, 'cetakLaporanKlien()') === 1
  && profil.includes('unggahFotoKlien(${k.id}, this)')
  && profil.includes("show('klien', undefined, {kembali:true})"));

console.log('== Ringkasan tanpa dobel, field utuh ==');
cek('kartu PK + penjamin ringkas dobel dibuang dari grid',
  !ringkasan.includes("seksiRingkas('hijau', 'user', 'PK Penanggung Jawab'")
  && !ringkasan.includes("seksiRingkas('emas', 'shield', 'Penjamin'")
  && !ringkasan.includes('penjaminRingkas'));
cek('program/periode/PK/risiko tidak diulang kartu Program',
  !ringkasan.includes("baris('Program',") && !ringkasan.includes("baris('Periode pembimbingan'")
  && !ringkasan.includes("baris('PK',") && !ringkasan.includes("baris('Risiko',")
  && ringkasan.includes("baris('Masa pengawasan'"));
cek('tahapan pidana/tahap bimbingan tidak diulang, catatan tetap',
  !ringkasan.includes("baris('Tahapan pidana'") && !ringkasan.includes("baris('Tahap bimbingan'")
  && ringkasan.includes("baris('Catatan', esc(k.catatan"));
cek('residivis tidak diulang kartu Identitas, identitas lain utuh',
  !ringkasan.includes("baris('Residivis'") && ringkasan.includes("baris('NIK'")
  && ringkasan.includes("baris('Alamat'") && ringkasan.includes('Perbarui Nomor HP')
  && ringkasan.includes('Ubah Data Perkara') && ringkasan.includes('No SK / Penetapan'));
cek('section Ringkasan tetap lengkap',
  ['kedudukanSectionHTML(k)', 'riwayatAlihPkHTML(k)', 'penjaminSectionHTML(k)',
   'tugasSectionHTML(k)', 'pelimpahanSectionHTML(k)', 'pengakhiranSectionHTML(k)',
   'orientasiSection', 'tahapSection', 'alurTimelineSection']
    .every(x => ringkasan.includes(x)));

console.log('== Section + tab lain ==');
cek('kedudukan: satu badge status, SK tidak berulang, tanpa notice ganda',
  !kedudukan.includes("'<span class=\"badge\">Aktif Bimbingan</span>'")
  && kedudukan.includes("x.is_aktif_baru ? 'Aktif Bimbingan'")
  && !kedudukan.includes('Dasar hukum: SK')
  && !kedudukan.includes('Pernah berakhir lalu aktif lagi')
  && kedudukan.includes('Tahapan pidana:'));
cek('penjamin satu pintu: tabel + pernyataan + data sebagian',
  penjaminSec.includes('Pernyataan penjamin sudah diterima')
  && penjaminSec.includes('penjaminSebagianProfilHTML')
  && penjaminSec.includes("baris('No KTP'") && penjaminSec.includes('Belum ada nomor')
  && penjaminSec.includes('+ Tambah Penjamin'));
cek('tahap: tanpa periode/risiko dobel, batas+klasifikasi utuh',
  !tahapSec.includes('Risiko (daftar Sidang TPP terakhir)')
  && !tahapSec.includes('— periode ${fmtTgl(d.tgl_mulai)}')
  && tahapSec.includes('Batas 1/4 / 3/4') && tahapSec.includes('Klasifikasi re-assessment'));
cek('jadwal: tombol Tambah Jadwal sekali',
  hitung(app.slice(app.indexOf("if (CUR_TAB === 'jadwal')"),
    app.indexOf("if (CUR_TAB === 'dokumen')")), 'openJadwalModal(${k.id})') === 1);
cek('tampilan v2.89 tetap + login tidak disentuh',
  css.includes('.p360-kepala .avatar.lg{width:116px')
  && profil.includes('p360-tabs') && profil.includes('p360-keterangan')
  && !index.includes('p360-') && !profil.includes('formLogin'));

// ---------- server sandbox (database kosong terpisah) ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v290-'));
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
let portBerikut = 33150 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v290-rahasia-sandbox-saja' };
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

console.log('== Sandbox v2.90 ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const appJs = await (await fetch(sv.base + '/app.js')).text();
  cek('app.js terlayani v2.90 tanpa eyebrow/penjaminRingkas',
    appJs.includes("const APP_VERSION = 'v2.90';")
    && !appJs.includes('p360-eyebrow') && !appJs.includes('penjaminRingkas'));
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Admin sandbox', admin.ok, admin.status);
  await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'pk_profil290', password: 'uji12345', nama: 'PK Profil 290',
      peran: 'PK', seksi: 'BKD', nip: '199001012020012901',
      jabatan_fungsional: 'PK_MUDA' });
  const pk = await login(sv.base, 'pk_profil290', 'uji12345');
  cek('login PK sandbox', pk.ok, pk.status);
  const dbUji = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const klienId = Number(dbUji.prepare(`INSERT INTO klien
    (no_registrasi,nama,tgl_lahir,jenis_kelamin,kategori,jenis_program,pasal,asal,pk_id,status,alamat,no_hp,catatan)
    VALUES ('0001/DW/XII/2026','Klien Uji Profil','1990-01-01','L','Dewasa','CB','Pasal Uji','Lapas Uji',?,'Aktif','Alamat Uji','6281200000290','Catatan Uji')`)
    .run(pk.id).lastInsertRowid);
  dbUji.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,pk_id,status)
    VALUES (?,'PASCA_AJUDIKASI','Litmas CB','CB','2026-12-01',?,'Aktif')`)
    .run(klienId, pk.id);
  dbUji.close();
  const prof = await api(sv.base, pk.cookie, 'GET', `/api/klien/${klienId}`);
  cek('API profil utuh, tidak ada field hilang',
    prof.ok && prof.json.nama === 'Klien Uji Profil'
    && prof.json.no_registrasi === '0001/DW/XII/2026'
    && prof.json.kategori === 'Dewasa' && prof.json.catatan === 'Catatan Uji'
    && Array.isArray(prof.json.kedudukan) && prof.json.kedudukan.length === 1
    && prof.json.alamat === 'Alamat Uji' && prof.json.no_hp === '6281200000290',
    prof.status);
} finally {
  await sv.berhenti();
}

console.log(`\nHasil v2.90: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
