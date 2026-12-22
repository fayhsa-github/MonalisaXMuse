// Uji v2.71 — Label layanan asesmen mengikuti tahap episode
// (koreksi Fayhsa 22 Des 2026: klien masih Litmas CB tampil
// pilihan "CB Aktif", harusnya "Litmas CB"). Label "<program>
// Aktif" hanya episode Aktif Bimbingan turunan; riwayat/detail/
// dokumen A4 konsisten; label riwayat turunan tahap sekarang.
// Data samaran di sandbox database kosong.
// Jalankan: node tools/test-v271.mjs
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
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION v2.80', app.includes("const APP_VERSION = 'v2.84';"));
cek('definisi v2.71 di arsip sesudah v2.70 + aturan hidup label layanan asesmen',
  arsip.indexOf('## Definisi v2.71') > arsip.indexOf('## Definisi v2.70')
  && agents.includes('Label layanan asesmen mengikuti tahap episode (v2.71'));
cek('satu helper label turunan; label lama program+status tersimpan hilang',
  srv.includes('function asesmenLabelLayananV271')
  && !srv.includes("[x.program || x.jenis || 'Layanan', x.status || ''")
  && srv.includes('kedudukanAktifBaru(kh, k.status')
  && srv.includes('terdaftarPembimbingan(k)'));
cek('riwayat/detail/dokumen memakai label yang sama',
  srv.includes('layanan_label: layananLabel')
  && srv.includes('<tr><td>Layanan</td>')
  && app.includes('a.layanan_label'));
cek('login tidak disentuh blok v2.71',
  !srv.slice(srv.indexOf('// v2.71 — label layanan asesmen'),
    srv.indexOf('function asesmenBolehTulisV269')).includes('loginView'));

// ---------- server sandbox (database kosong terpisah) ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v271-'));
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
let portBerikut = 32710 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v271-rahasia-sandbox' };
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

console.log('== Sandbox v2.71 ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'pk_label271', password: 'uji12345', nama: 'PK Label 271',
      peran: 'PK', seksi: 'BKD', nip: '199001012020012711',
      jabatan_fungsional: 'PK_MUDA' });
  const pk = await login(sv.base, 'pk_label271', 'uji12345');
  cek('login Admin + PK', admin.ok && pk.ok);

  const dbUji = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  let urutKlien = 0;
  const buatKlien = (nama, program, noregLama) => Number(dbUji.prepare(`INSERT INTO klien
    (no_registrasi,nama,tgl_lahir,jenis_kelamin,kategori,jenis_program,pasal,asal,pk_id,status,no_register_lama)
    VALUES (?,?, '1990-01-01','L','Dewasa',?,'Pasal Uji','Lapas Uji',?,'Aktif',?)`)
    .run(String(++urutKlien).padStart(4, '0') + '/DW/XII/2026', nama, program, pk.id, noregLama)
    .lastInsertRowid);
  const buatKed = (klienId, jenis, program, status = 'Aktif', tglAkhir = null) =>
    Number(dbUji.prepare(`INSERT INTO kedudukan_hukum
      (klien_id,tahap,jenis,program,tgl_mulai,tgl_akhir,pk_id,status)
      VALUES (?,'PASCA_AJUDIKASI',?,?,'2026-12-01',?,?,'${status}')`)
      .run(klienId, jenis, program, tglAkhir, pk.id).lastInsertRowid);

  // 1) Masih Litmas CB (episode Litmas, status tersimpan Aktif).
  const kLitCb = buatKlien('Klien Uji Litmas CB', 'CB', null);
  const kedLitCb = buatKed(kLitCb, 'Litmas CB', 'CB');
  // 2) Masih Litmas PB.
  const kLitPb = buatKlien('Klien Uji Litmas PB', 'PB', null);
  buatKed(kLitPb, 'Litmas PB', 'PB');
  // 3) Aktif Bimbingan CB (terdaftar noreg berkode CB + episode berjalan).
  const kAktifCb = buatKlien('Klien Uji Aktif CB', 'CB', 'CB.123.2026');
  buatKed(kAktifCb, 'Pembimbingan', 'CB', 'Aktif', '2027-12-01');
  // 4) Kedudukan program impor belum terdaftar (tanpa SK/noreg).
  const kImporCmb = buatKlien('Klien Uji Impor CMB', 'CMB', null);
  buatKed(kImporCmb, 'Pembimbingan', 'CMB');
  // Sapuan semua tahap/program (Fayhsa: diperiksa lagi semua kliennya).
  const kLitCmb = buatKlien('Klien Uji Litmas CMB', 'CMB', null);
  buatKed(kLitCmb, 'Litmas CMB', 'CMB');
  const kLitDiv = buatKlien('Klien Uji Litmas Diversi', 'DIVERSI', null);
  buatKed(kLitDiv, 'Litmas Diversi', 'DIVERSI');
  const kAktifPb = buatKlien('Klien Uji Aktif PB', 'PB', 'PB.124.2026');
  buatKed(kAktifPb, 'Pembimbingan', 'PB', 'Aktif', '2027-12-01');
  const kAktifCmb = buatKlien('Klien Uji Aktif CMB', 'CMB', 'CMB.125.2026');
  buatKed(kAktifCmb, 'Pembimbingan', 'CMB', 'Aktif', '2027-12-01');
  const kBerakhir = buatKlien('Klien Uji Berakhir CB', 'CB', 'CB.126.2025');
  buatKed(kBerakhir, 'Pembimbingan', 'CB', 'Selesai', '2026-01-01');
  const kDitolak = buatKlien('Klien Uji Ditolak CB', 'CB', null);
  buatKed(kDitolak, 'Pembimbingan', 'CB');
  const sidangId = Number(dbUji.prepare(
    "INSERT INTO sidang_tpp (tanggal) VALUES ('2026-12-20')").run().lastInsertRowid);
  dbUji.prepare(`INSERT INTO sidang_klien (sidang_id,klien_id,keputusan,jenis_usulan)
    VALUES (?,?,'Ditolak','CB')`).run(sidangId, kDitolak);
  const layananLain = {};
  for (const jenis of ['Pendampingan', 'Kerja Sosial', 'After Care', 'Pengawasan']) {
    const kk = buatKlien('Klien Uji ' + jenis, 'PB', null); // jenis_program klien wajib isi; label dari episode
    buatKed(kk, jenis, null);
    layananLain[jenis] = kk;
  }
  dbUji.close();

  const label = async (kid) => {
    const r = await api(sv.base, pk.cookie, 'GET', `/api/klien/${kid}/asesmen`);
    return r.json && r.json.layanan && r.json.layanan[0] && r.json.layanan[0].label;
  };
  cek('klien Litmas CB belum aktif: pilihan "Litmas CB", bukan CB Aktif',
    (await label(kLitCb) || '').startsWith('Litmas CB')
    && !(await label(kLitCb)).includes('Aktif'), await label(kLitCb));
  cek('klien Litmas PB belum aktif: pilihan "Litmas PB"',
    (await label(kLitPb) || '').startsWith('Litmas PB'), await label(kLitPb));
  cek('klien Aktif Bimbingan CB: label program "CB Aktif"',
    (await label(kAktifCb) || '').startsWith('CB Aktif'), await label(kAktifCb));
  cek('kedudukan CMB impor belum terdaftar: "Litmas CMB", bukan CMB Aktif',
    (await label(kImporCmb) || '').startsWith('Litmas CMB')
    && !(await label(kImporCmb)).includes('Aktif'), await label(kImporCmb));

  cek('sapuan Litmas CMB/Diversi belum aktif: label Litmas, tanpa Aktif',
    (await label(kLitCmb) || '').startsWith('Litmas CMB')
    && (await label(kLitDiv) || '').startsWith('Litmas Diversi')
    && !(await label(kLitCmb)).includes('Aktif')
    && !(await label(kLitDiv)).includes('Aktif'));
  cek('sapuan Aktif Bimbingan PB/CMB: label program Aktif, tanpa Litmas',
    (await label(kAktifPb) || '').startsWith('PB Aktif')
    && (await label(kAktifCmb) || '').startsWith('CMB Aktif')
    && !(await label(kAktifPb)).includes('Litmas'));
  cek('episode Berakhir/Selesai: label CB Selesai, bukan Aktif/Litmas',
    (await label(kBerakhir) || '').startsWith('CB • Selesai'), await label(kBerakhir));
  cek('episode Ditolak Sidang TPP: Litmas CB Tidak Aktif, bukan CB Aktif',
    (await label(kDitolak) || '').startsWith('Litmas CB • Tidak Aktif')
    && !(await label(kDitolak)).startsWith('CB Aktif'), await label(kDitolak));
  for (const [jenis, kk] of Object.entries(layananLain)) {
    cek('layanan ' + jenis + ' berjalan: label jenisnya sendiri',
      (await label(kk) || '').startsWith(jenis), await label(kk));
  }
  cek('tombol Asesmen di Tugas PK saat pelaksanaan (baris + panel Bukti, konteks terbawa)',
    app.includes('function tombolAsesmenTugasV271')
    && app.includes("t.status !== 'DIPROSES'")
    && app.includes('${tombolAsesmenTugasV271(t)}${persuratanTugasHTML(t)}')
    && app.includes("tombolAsesmenTugasV271(t, 'ghost')")
    && app.includes('kedudukan_id: ${t.kedudukan_id'));

  const simpan = await api(sv.base, pk.cookie, 'POST', `/api/klien/${kLitCb}/asesmen`, {
    kedudukan_id: kedLitCb, tgl_pelaksanaan: '2026-12-22',
    tujuan: 'Perencanaan program re-integrasi CB', jawaban: {},
  });
  cek('simpan asesmen Litmas CB: respons berlabel Litmas CB',
    simpan.ok && (simpan.json.asesmen.layanan_label || '').startsWith('Litmas CB'),
    JSON.stringify(simpan.json).slice(0, 300));
  const asesmenId = simpan.json.asesmen.id;
  const daftar = await api(sv.base, pk.cookie, 'GET', `/api/klien/${kLitCb}/asesmen`);
  cek('riwayat asesmen berlabel Litmas CB (episode sama)',
    daftar.json.daftar.length === 1
    && daftar.json.daftar[0].kedudukan_id === kedLitCb
    && (daftar.json.daftar[0].layanan_label || '').startsWith('Litmas CB'));
  const dok = await api(sv.base, pk.cookie, 'GET',
    `/api/asesmen/${asesmenId}/dokumen?instrumen=rri`);
  cek('dokumen A4: baris Layanan Litmas CB, tanpa CB Aktif',
    dok.ok && dok.teks.includes('Litmas CB') && !dok.teks.includes('CB Aktif'));

  // Episode kemudian aktif program: label riwayat ikut tahap terbaru.
  const db2 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db2.prepare("UPDATE kedudukan_hukum SET jenis='Pembimbingan', tgl_akhir='2027-12-01' WHERE id=?").run(kedLitCb);
  db2.prepare("UPDATE klien SET no_register_lama='CB.999.2026' WHERE id=?").run(kLitCb);
  db2.close();
  const daftar2 = await api(sv.base, pk.cookie, 'GET', `/api/klien/${kLitCb}/asesmen`);
  cek('episode kemudian Aktif Bimbingan: label pilihan + riwayat jadi CB Aktif, id episode tetap',
    (daftar2.json.layanan[0].label || '').startsWith('CB Aktif')
    && (daftar2.json.daftar[0].layanan_label || '').startsWith('CB Aktif')
    && daftar2.json.daftar[0].kedudukan_id === kedLitCb,
    JSON.stringify(daftar2.json.layanan).slice(0, 300));
} finally {
  await sv.berhenti();
}
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
