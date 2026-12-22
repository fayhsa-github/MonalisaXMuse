// Uji v1.94 — Audit tumpang tindih: label satu pintu (Fayhsa
// 17 Des 2026 18:42 WIB). Perbaikan aman saja: satu nama tombol
// wizard, satu modal Catat Pelanggaran, satu daftar field perkara,
// label status/istilah seragam. Tanpa perubahan server/skema/API.
// Tanpa Playwright: statis + server sandbox.
// Jalankan dari root salinan uji: node tools/test-v194.mjs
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
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const app = readFileSync('public/app.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.82';"));
cek('definisi v1.94 di AGENTS.md sesudah v1.93, sebelum Sebelum push',
  agents.indexOf('## Definisi v1.94') > agents.indexOf('## Definisi v1.93')
  && agents.indexOf('## Definisi v1.94') < agents.indexOf('## Sebelum push')
  && agents.includes('Satu pintu wizard, satu nama')
  && agents.includes('daftar keputusan audit'));

console.log('== Statis: satu pintu wizard satu nama ==');
const pintuWizard = app.match(/show\(\\?'registrasi-wizard\\?', \{fresh:true\}\)[^>]*>([^<]+)<\/button>/g) || [];
cek('semua tombol wizard kosong berlabel + Registrasi Baru (9 pintu)',
  pintuWizard.length === 9
  && pintuWizard.every(t => t.endsWith('>+ Registrasi Baru</button>'))
  && pintuWizard.every(t => t.includes('title="Wizard Registrasi: data klien, penjamin, assign layanan, penunjukan PK"')),
  pintuWizard.join(' | '));
cek('label lama pintu wizard hilang (Registrasi Klien/Penunjukan PK/Assign Layanan)',
  !app.includes('>+ Registrasi Klien</button>')
  && !app.includes('>Penunjukan PK</button>')
  && !app.includes('>Assign Layanan (Wizard Registrasi)</button>')
  && !app.includes('>Assign Layanan</button>'));

console.log('== Statis: satu modal pelanggaran + satu daftar perkara ==');
cek('modal pelanggaran tunggal berparameter asal, kembarannya hilang',
  app.includes('function openPelanggaranModal(kid, asal)')
  && app.includes('async function submitPelanggaran(kid, asal)')
  && !app.includes('openPelanggaranAddModal')
  && !app.includes('submitPelanggaranAdd')
  && app.includes("openPelanggaranModal(null, 'menu')")
  && app.includes('openPelanggaranModal(${k.id})')
  && (app.match(/api\('\/api\/pelanggaran', \{ method: 'POST'/g) || []).length === 1);
cek('daftar field perkara modal diturunkan dari daftar Assign Layanan',
  app.includes('const FIELD_PERKARA_MODAL_V157 = FIELD_PERKARA_LAYANAN_V168')
  && app.includes('const FIELD_PERKARA_TAMBAHAN_MODAL_V157 = FIELD_PERKARA_TAMBAHAN_LAYANAN_V168')
  && !app.includes("['lama_pidana', 'Lama pidana', 'text'"));

console.log('== Statis: label status/istilah seragam ==');
cek('filter status Tugas Saya + Tugas PK berlabel manusiawi, nilai tetap',
  (app.match(/\[\['BARU', 'Tugas Baru'\], \['DIPROSES', 'Tugas Diproses'\], \['SELESAI', 'Tugas Selesai'\]\]/g) || []).length === 2
  && !app.includes("['BARU', 'DIPROSES', 'SELESAI'].map(s => `<option")
  && app.includes("status === 'SELESAI' ? 'Tugas Selesai.'"));
cek('tampilan klien aktif menjadi Sedang Dibimbing (Peta + beban PK)',
  (app.match(/klien Aktif Bimbingan/g) || []).length >= 5
  && !app.includes('} klien aktif`')
  && !app.includes("' klien aktif)'"));
cek('status Srikandi Profil 360 memakai badge, bukan kode mentah',
  app.includes('finalisasiBadge(l.finalisasi_status)')
  && !app.includes("' • Pengiriman Srikandi: ' + esc(l.finalisasi_status)"));
cek('cetak pengawasan beda isi beda label + Monitoring Penempatan',
  app.includes('🖨 Cetak Rekap Pengawasan</button>')
  && app.includes('🖨 Cetak Laporan Pengawasan Klien Ini</button>')
  && app.includes('🖨 Cetak Laporan Pengawasan ILN</button>')
  && app.includes('>Monitoring Penempatan</button>')
  && !app.includes('openMonitoringModal(${p.id})">Monitoring</button>'));

// ---------- server sandbox ----------
console.log('== Server sandbox ==');
const akar = process.cwd();
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v194-'));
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
  const port = 33194 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v194', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login admin sandbox', admin.ok);

  const appJs = await (await fetch(sv.base + '/app.js')).text();
  cek('app.js tersaji v1.95 + label wizard seragam',
    appJs.includes("const APP_VERSION = 'v2.82';")
    && appJs.includes('>+ Registrasi Baru</button>')
    && !appJs.includes('>Assign Layanan (Wizard Registrasi)</button>'));

  // Klien Sedang Dibimbing fixture, lalu catat pelanggaran lewat
  // endpoint yang sama dipakai modal tunggal (kedua permukaan).
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const kini = new Date();
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const mulai = iso(new Date(kini.getFullYear(), kini.getMonth() - 2, 10));
  const akhir = iso(new Date(kini.getFullYear() + 1, kini.getMonth(), 10));
  const kId = db.prepare(
    `INSERT INTO klien (nama,kategori,no_registrasi,no_register_lama,jenis_program,pk_id,status,tgl_mulai,tgl_akhir)
     VALUES ('Aktif Uji194','Dewasa','REG-2026-1941','PB.1941/2026','PB',?,'Pembimbingan',?,?)`)
    .run(admin.id, mulai, akhir).lastInsertRowid;
  db.prepare(
    `INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,pk_id,status,tgl_mulai,tgl_akhir)
     VALUES (?,'PASCA_AJUDIKASI','Pembimbingan','PB',?,'Aktif',?,?)`)
    .run(kId, admin.id, mulai, akhir);
  db.close();

  const buat = await api(sv.base, admin.cookie, 'POST', '/api/pelanggaran',
    { klien_id: Number(kId), jenis: 'Tidak wajib lapor', tanggal: iso(kini),
      keterangan: 'Uji modal tunggal v194', tindak_lanjut: 'Pemanggilan & pembinaan oleh PK' });
  cek('catat pelanggaran endpoint modal tunggal berhasil', buat.ok, JSON.stringify(buat.json));
  const daftar = await api(sv.base, admin.cookie, 'GET', '/api/pelanggaran');
  const rows = (daftar.json && (daftar.json.rows || daftar.json.data || daftar.json)) || [];
  cek('pelanggaran tampil di daftar menu',
    Array.isArray(rows) && rows.some(r => String(r.keterangan || '').includes('Uji modal tunggal v194')));
  const profil = await api(sv.base, admin.cookie, 'GET', '/api/klien/' + kId);
  cek('pelanggaran sama tampil di Profil 360 (satu data, dua permukaan baca)',
    profil.ok && (profil.json.pelanggaran || []).some(r => String(r.keterangan || '').includes('Uji modal tunggal v194')));

  const dash = await api(sv.base, admin.cookie, 'GET', '/api/dashboard');
  cek('dashboard tetap jalan (angka tidak berubah oleh label)',
    dash.ok && typeof dash.json.totalKlien === 'number');
} finally {
  await sv.berhenti();
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
