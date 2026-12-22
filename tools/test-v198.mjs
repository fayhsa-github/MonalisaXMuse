// Uji v1.98 — Data Perlu Perbaikan klien Berakhir terarsip
// otomatis (Fayhsa 18 Des 2026 07:19 WIB: "Yang perlu perbaikan
// kalo dah berakhir di arsipkan aja sayang"). Arsip murni turunan
// Berakhir v1.93 (termasuk Bebas Murni): keluar antrean aktif +
// hitungan/badge/kartu, tetap ditemukan filter Arsip Berakhir /
// Semua termasuk arsip + pencarian, baca-saja selama Berakhir,
// hidup lagi alami, scope PK tetap. Tanpa Playwright.
// Jalankan dari root salinan uji: node tools/test-v198.mjs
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
const srv = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.84';"));
cek('definisi v1.98 di AGENTS.md sesudah v1.97, sebelum Sebelum push',
  agents.indexOf('## Definisi v1.98') > agents.indexOf('## Definisi v1.97')
  && agents.indexOf('## Definisi v1.98') < agents.indexOf('## Sebelum push')
  && agents.includes('Yang perlu perbaikan')
  && agents.includes('baca-saja selama Berakhir'));

console.log('== Statis: turunan + filter + badge + gerbang ==');
cek('server: arsip turunan partisi v1.93, tanpa kolom arsip baru',
  srv.includes('function arsipBerakhirPerbaikanV198(row, peta)')
  && srv.includes('function idKlienBerakhirV198()')
  && srv.includes("barisPartisiKlien({ where: 'k.arsip_pada IS NULL', params: [] })")
  && !srv.includes('ADD COLUMN arsip_berakhir')
  && srv.includes('Nama saja TIDAK cukup'));
cek('server: mode arsip daftar/ringkasan/kategori + pencarian menemukan semua',
  srv.includes('function modeArsipPerbaikanV198(req)')
  && (srv.match(/modeArsipPerbaikanV198\(req\)/g) || []).length >= 4
  && srv.includes('perbaikanArsipBerakhir')
  && srv.includes('pkKosongPerbaikanV198(mode)'));
cek('server: aksi baris arsip ditolak 409 berarahan (edit/terapkan/tolak)',
  (srv.match(/PESAN_ARSIP_PERBAIKAN_V198/g) || []).length >= 4
  && srv.includes('kembali ke antrean aktif otomatis'));
cek('UI: filter antrean aktif/Arsip Berakhir/Semua + badge + detail baca-saja',
  app.includes('>Antrean aktif (tanpa arsip)</option>')
  && app.includes('>Arsip Berakhir</option>')
  && app.includes('>Semua termasuk arsip</option>')
  && app.includes("r.arsip_berakhir ? '<span class=\"badge slate\">Berakhir — Arsip</span>'")
  && app.includes('arsip — baca saja')
  && app.includes('menunggu di Arsip Berakhir'));
cek('UI: filter arsip tidak disembunyikan dari akun PK (Fayhsa 18 Des 07:23)',
  app.includes('PERB.arsip=this.value')
  && !app.includes("ME.peran !== 'PK' ? `<select onchange=\"PERB.arsip"));
cek('UI: tidak ada tombol arsip/pulihkan manual baru untuk perbaikan',
  !app.includes('arsipkanPerbaikan') && !app.includes('pulihkanPerbaikan'));

// ---------- server sandbox ----------
console.log('== Server sandbox ==');
const akar = process.cwd();
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v198-'));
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
  const port = 33198 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v198', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
      cookie: (r.headers.getSetCookie ? r.headers.getSetCookie() : [r.headers.get('set-cookie') || ''])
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
const rowsDari = (j) => (j && (j.rows || j.data || (Array.isArray(j) ? j : []))) || [];

const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  const kepala = await login(sv.base, 'kepala', 'kepala123');
  let nUser = 0;
  const buatUser = async (username, nama, peran) => {
    await api(sv.base, admin.cookie, 'POST', '/api/users',
      { username, password: 'uji12345', nama, peran, seksi: 'BKD',
        nip: '199001012020014' + String(++nUser).padStart(3, '0'),
        jabatan_fungsional: peran === 'PK' ? 'PK_MUDA' : null });
    return login(sv.base, username, 'uji12345');
  };
  const pk = await buatUser('pk198', 'PK Uji 198', 'PK');
  const pkLain = await buatUser('pk_lain198', 'PK Lain 198', 'PK');
  const registrasi = await buatUser('reg198', 'Registrasi 198', 'KASUBSI_REGISTRASI');
  cek('login peran uji', admin.ok && kepala.ok && pk.ok && pkLain.ok && registrasi.ok);

  // Baseline (seed contoh ikut terhitung -> semua angka selisih).
  const ring0 = (await api(sv.base, admin.cookie, 'GET', '/api/perbaikan/ringkasan')).json;
  const ringArsip0 = (await api(sv.base, admin.cookie, 'GET', '/api/perbaikan/ringkasan?arsip=arsip')).json;
  const dash0 = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json;
  const kat0 = Object.fromEntries(((await api(sv.base, admin.cookie, 'GET', '/api/perbaikan/kategori')).json.kategori || []).map(k => [k.kode, k]));
  const katArsip0 = Object.fromEntries(((await api(sv.base, admin.cookie, 'GET', '/api/perbaikan/kategori?arsip=arsip')).json.kategori || []).map(k => [k.kode, k]));
  const ringPk0 = (await api(sv.base, pk.cookie, 'GET', '/api/perbaikan/ringkasan')).json;

  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const kini = new Date();
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const mulai = iso(new Date(kini.getFullYear(), kini.getMonth() - 2, 10));
  const akhirJauh = iso(new Date(kini.getFullYear() + 1, kini.getMonth(), 10));
  const insKlien = db.prepare(
    `INSERT INTO klien (nama,kategori,no_registrasi,no_register_lama,jenis_program,pk_id,status,tgl_mulai,tgl_akhir,tgl_lahir)
     VALUES (?,'Dewasa',?,?,?,?,?,?,?,?)`);
  const insKed = db.prepare(
    `INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,pk_id,status,tgl_mulai,tgl_akhir)
     VALUES (?,'PASCA_AJUDIKASI','Pembimbingan','PB',?,?,?,?)`);
  // A + G: Sedang Dibimbing. G nama+tgl lahir sama persis dengan B
  // (uji tautan ambigu vs nomor register kuat).
  const kA = insKlien.run('Aktif Uji198 A', 'REG-2026-1981', 'PB.1981/2026', 'PB', pk.id, 'Pembimbingan', mulai, akhirJauh, '1990-01-01').lastInsertRowid;
  insKed.run(kA, pk.id, 'Aktif', mulai, akhirJauh);
  const kG = insKlien.run('Berakhir Uji198 B', 'REG-2026-1987', 'PB.1987/2026', 'PB', pk.id, 'Pembimbingan', mulai, akhirJauh, '1991-02-02').lastInsertRowid;
  insKed.run(kG, pk.id, 'Aktif', mulai, akhirJauh);
  // B: Berakhir pembimbingan. F: Berakhir caseload PK lain.
  const kB = insKlien.run('Berakhir Uji198 B', 'REG-2024-1982', 'PB.1982/2024', 'PB', pk.id, 'Selesai', '2024-01-05', '2025-06-30', '1991-02-02').lastInsertRowid;
  insKed.run(kB, pk.id, 'Selesai', '2024-01-05', '2025-06-30');
  const kF = insKlien.run('Berakhir Uji198 F', 'REG-2024-1986', 'PB.1986/2024', 'PB', pkLain.id, 'Selesai', '2024-01-05', '2025-06-30', '1992-03-03').lastInsertRowid;
  insKed.run(kF, pkLain.id, 'Selesai', '2024-01-05', '2025-06-30');
  // C: Bebas Murni (Litmas PB selesai, ekspirasi lewat).
  const kC = insKlien.run('Bebas Uji198 C', 'REG-2025-1983', null, 'PB', pk.id, 'Litmas', null, null, '1993-04-04').lastInsertRowid;
  db.prepare(`INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,status,jenis_litmas,pk_id,legacy_json)
    VALUES (?,'1983/Lit.PB/01/I/2025','Lapas Contoh 198','2025-01-02','Selesai','PB',?,?)`)
    .run(kC, pk.id, JSON.stringify({ tgl_ekspirasi: '2025-06-01' }));
  // Litmas tanpa PK: A (berjalan) + B (berakhir) untuk pk_kosong.
  db.prepare(`INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,status,jenis_litmas,pk_id)
    VALUES (?,'1981/Lit.PB/01/I/2026','Lapas Contoh 198',?,'Selesai','PB',NULL)`).run(kA, mulai);
  db.prepare(`INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,status,jenis_litmas,pk_id)
    VALUES (?,'1982/Lit.PB/01/I/2024','Lapas Contoh 198','2024-01-02','Selesai','PB',NULL)`).run(kB);

  const insPerb = db.prepare(
    `INSERT INTO perbaikan_data (jenis,status,alasan,data_json,hasil_json,sumber,nama,no_register)
     VALUES (?,?,?,?,?,'uji198',?,?)`);
  const pA = insPerb.run('KLIEN', 'MENUNGGU', 'Uji198 aktif', JSON.stringify({ nama: 'Aktif Uji198 A', tgl_lahir: '1990-01-01', no_register_lama: 'PB.1981/2026', pk: 'PK Uji 198' }), null, 'Aktif Uji198 A', 'PB.1981/2026').lastInsertRowid;
  const pB = insPerb.run('KLIEN', 'MENUNGGU', 'Uji198 berakhir', JSON.stringify({ nama: 'Berakhir Uji198 B', tgl_lahir: '1991-02-02', no_register_lama: 'PB.1982/2024', pk: 'PK Uji 198' }), null, 'Berakhir Uji198 B', 'PB.1982/2024').lastInsertRowid;
  const pC = insPerb.run('LITMAS', 'MENUNGGU', 'Uji198 bebas murni', JSON.stringify({ klien_nama: 'Bebas Uji198 C', no_permintaan: '1983/Lit.PB/01/I/2025', pk: 'PK Uji 198' }), null, 'Bebas Uji198 C', '1983/Lit.PB/01/I/2025').lastInsertRowid;
  const pF = insPerb.run('KLIEN', 'MENUNGGU', 'Uji198 berakhir PK lain', JSON.stringify({ nama: 'Berakhir Uji198 F', tgl_lahir: '1992-03-03', no_register_lama: 'PB.1986/2024', pk: 'PK Lain 198' }), null, 'Berakhir Uji198 F', 'PB.1986/2024').lastInsertRowid;
  const pTanpa = insPerb.run('KLIEN', 'MENUNGGU', 'Uji198 tanpa tautan', JSON.stringify({ nama: 'Tanpa Tautan Uji198', pk: 'PK Uji 198' }), null, 'Tanpa Tautan Uji198', null).lastInsertRowid;
  const pAmb = insPerb.run('KLIEN', 'MENUNGGU', 'Uji198 ambigu nama tgl', JSON.stringify({ nama: 'Berakhir Uji198 B', tgl_lahir: '1991-02-02', pk: 'PK Uji 198' }), null, 'Berakhir Uji198 B', null).lastInsertRowid;
  const pBSelesai = insPerb.run('KLIEN', 'DIPERBAIKI', 'Uji198 berakhir sudah diperbaiki', JSON.stringify({ nama: 'Berakhir Uji198 B', no_register_lama: 'PB.1982/2024', pk: 'PK Uji 198' }), JSON.stringify({ klien_id: Number(kB) }), 'Berakhir Uji198 B', 'PB.1982/2024').lastInsertRowid;
  const pBTolak = insPerb.run('KLIEN', 'DITOLAK', 'Uji198 berakhir ditolak', JSON.stringify({ nama: 'Berakhir Uji198 B', no_register_lama: 'PB.1982/2024', pk: 'PK Uji 198' }), null, 'Berakhir Uji198 B', 'PB.1982/2024').lastInsertRowid;
  db.close();
  const idAktif = [pA, pTanpa, pAmb].map(Number);
  const idArsipMenunggu = [pB, pC, pF].map(Number);
  const idArsipSemua = [pB, pC, pF, pBSelesai, pBTolak].map(Number);

  console.log('== Daftar manual: default aktif, arsip lewat filter/pencarian ==');
  const daftar = async (cookie, qs) => rowsDari((await api(sv.base, cookie, 'GET', '/api/perbaikan?limit=100' + qs)).json);
  const def = await daftar(admin.cookie, '&status=MENUNGGU&q=Uji198');
  // q tanpa mode = semua termasuk arsip (pencarian menemukan)
  cek('pencarian menemukan semua termasuk arsip ber-badge',
    [...idAktif, ...idArsipMenunggu].every(id => def.some(r => Number(r.id) === id))
    && def.filter(r => idArsipMenunggu.includes(Number(r.id))).every(r => r.arsip_berakhir === 1 && r.keaktifan_label === 'Berakhir — Arsip')
    && def.filter(r => idAktif.includes(Number(r.id))).every(r => r.arsip_berakhir === 0),
    JSON.stringify(def.map(r => [r.id, r.arsip_berakhir])));
  const defAktif = await daftar(admin.cookie, '&status=MENUNGGU&arsip=berjalan&q=Uji198');
  cek('antrean aktif eksplisit: hanya A/tanpa-tautan/ambigu, arsip keluar',
    idAktif.every(id => defAktif.some(r => Number(r.id) === id))
    && idArsipMenunggu.every(id => !defAktif.some(r => Number(r.id) === id)));
  const defTanpaQ = await daftar(admin.cookie, '&status=MENUNGGU');
  cek('daftar default tanpa q: arsip Berakhir/Bebas Murni keluar, aktif tampil',
    idAktif.every(id => defTanpaQ.some(r => Number(r.id) === id))
    && idArsipMenunggu.every(id => !defTanpaQ.some(r => Number(r.id) === id)));
  const arsipList = await daftar(admin.cookie, '&arsip=arsip&q=Uji198');
  cek('filter Arsip Berakhir: B/C/F + riwayat DIPERBAIKI/DITOLAK B, aktif tidak ikut',
    idArsipSemua.every(id => arsipList.some(r => Number(r.id) === id && r.arsip_berakhir === 1))
    && idAktif.every(id => !arsipList.some(r => Number(r.id) === id)),
    JSON.stringify(arsipList.map(r => [r.id, r.status, r.arsip_berakhir])));
  const semuaList = await daftar(admin.cookie, '&arsip=semua&q=Uji198');
  cek('Semua termasuk arsip memuat aktif + arsip',
    [...idAktif, ...idArsipSemua].every(id => semuaList.some(r => Number(r.id) === id)));

  console.log('== Ringkasan + badge + Beranda hanya antrean aktif ==');
  const ring = (await api(sv.base, admin.cookie, 'GET', '/api/perbaikan/ringkasan')).json;
  const ringArsip = (await api(sv.base, admin.cookie, 'GET', '/api/perbaikan/ringkasan?arsip=arsip')).json;
  cek('ringkasan default: menunggu +3 aktif, total +3, arsip terpisah menunggu +3/total +5',
    ring.menunggu - ring0.menunggu === 3 && ring.total - ring0.total === 3
    && ring.arsip_berakhir.menunggu - ring0.arsip_berakhir.menunggu === 3
    && ring.arsip_berakhir.total - ring0.arsip_berakhir.total === 5
    && ring.per_jenis.KLIEN.menunggu - ring0.per_jenis.KLIEN.menunggu === 3
    && ring.per_jenis.LITMAS.menunggu - ring0.per_jenis.LITMAS.menunggu === 0,
    JSON.stringify({ m: ring.menunggu - ring0.menunggu, t: ring.total - ring0.total, a: ring.arsip_berakhir }));
  cek('ringkasan mode arsip: menunggu +3, total +5',
    ringArsip.menunggu - ringArsip0.menunggu === 3 && ringArsip.total - ringArsip0.total === 5);
  const dash = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json;
  cek('Beranda: perbaikanMenunggu +3, perbaikanTotal +3, arsip menunggu terpisah +3',
    dash.perbaikanMenunggu - dash0.perbaikanMenunggu === 3
    && dash.perbaikanTotal - dash0.perbaikanTotal === 3
    && dash.perbaikanArsipBerakhir - dash0.perbaikanArsipBerakhir === 3,
    JSON.stringify({ m: dash.perbaikanMenunggu - dash0.perbaikanMenunggu, a: dash.perbaikanArsipBerakhir - dash0.perbaikanArsipBerakhir }));
  cek('pk_kosong: Litmas tanpa PK klien berjalan +1, klien Berakhir keluar (ringkasan + Beranda)',
    ring.pk_kosong.litmas - ring0.pk_kosong.litmas === 1
    && ringArsip.pk_kosong.litmas - ringArsip0.pk_kosong.litmas === 1
    && dash.pkKosong.litmas - dash0.pkKosong.litmas === 1,
    JSON.stringify({ r: ring.pk_kosong, ra: ringArsip.pk_kosong, d: dash.pkKosong }));

  console.log('== Kategori turunan ikut arsip ==');
  const kat = Object.fromEntries(((await api(sv.base, admin.cookie, 'GET', '/api/perbaikan/kategori')).json.kategori || []).map(k => [k.kode, k]));
  const katArsip = Object.fromEntries(((await api(sv.base, admin.cookie, 'GET', '/api/perbaikan/kategori?arsip=arsip')).json.kategori || []).map(k => [k.kode, k]));
  cek('kategori kecamatan kosong: default +2 (A/G berjalan), arsip +3 (B/C/F)',
    kat.KECAMATAN_KOSONG.jumlah - kat0.KECAMATAN_KOSONG.jumlah === 2
    && katArsip.KECAMATAN_KOSONG.jumlah - katArsip0.KECAMATAN_KOSONG.jumlah === 3,
    JSON.stringify({ d: kat.KECAMATAN_KOSONG.jumlah - kat0.KECAMATAN_KOSONG.jumlah, a: katArsip.KECAMATAN_KOSONG.jumlah - katArsip0.KECAMATAN_KOSONG.jumlah }));
  cek('kategori PK kosong rincian Litmas: default +1, arsip +1',
    kat.PK_KOSONG.rincian.litmas - kat0.PK_KOSONG.rincian.litmas === 1
    && katArsip.PK_KOSONG.rincian.litmas - katArsip0.PK_KOSONG.rincian.litmas === 1);
  const katListArsip = rowsDari((await api(sv.base, admin.cookie, 'GET', '/api/perbaikan/kategori/KECAMATAN_KOSONG?arsip=arsip&limit=100&q=Uji198')).json);
  cek('daftar kategori arsip ber-badge Berakhir — Arsip (B/C/F)',
    [kB, kC, kF].every(id => katListArsip.some(r => Number(r.klien_id) === Number(id) && r.arsip_berakhir === 1 && r.keaktifan_label === 'Berakhir — Arsip'))
    && ![kA, kG].some(id => katListArsip.some(r => Number(r.klien_id) === Number(id))));

  console.log('== Role: PK hanya caseload termasuk arsipnya, Kepala baca ==');
  const ringPk = (await api(sv.base, pk.cookie, 'GET', '/api/perbaikan/ringkasan')).json;
  cek('ringkasan PK: menunggu aktif +3, arsip menunggu +2 (B/C, bukan F)',
    ringPk.menunggu - ringPk0.menunggu === 3
    && ringPk.arsip_berakhir.menunggu - ringPk0.arsip_berakhir.menunggu === 2,
    JSON.stringify({ m: ringPk.menunggu - ringPk0.menunggu, a: ringPk.arsip_berakhir }));
  const arsipPk = await daftar(pk.cookie, '&arsip=arsip&q=Uji198');
  cek('PK melihat arsip caseload sendiri, bukan caseload PK lain',
    [pB, pC].every(id => arsipPk.some(r => Number(r.id) === Number(id)))
    && !arsipPk.some(r => Number(r.id) === Number(pF)));
  cek('detail arsip PK lain 403, PK pemilik + Kepala boleh ber-flag arsip',
    (await api(sv.base, pk.cookie, 'GET', `/api/perbaikan/${pF}`)).status === 403
    && (await api(sv.base, pk.cookie, 'GET', `/api/perbaikan/${pB}`)).json.arsip_berakhir === 1
    && (await api(sv.base, kepala.cookie, 'GET', `/api/perbaikan/${pB}`)).json.keaktifan_label === 'Berakhir — Arsip');
  const arsipPkLain = await daftar(pkLain.cookie, '&arsip=arsip&q=Uji198');
  cek('PK lain hanya melihat arsip caseload-nya sendiri (F), bukan arsip PK pemilik (B/C)',
    arsipPkLain.some(r => Number(r.id) === Number(pF))
    && ![pB, pC].some(id => arsipPkLain.some(r => Number(r.id) === Number(id)))
    && (await api(sv.base, pkLain.cookie, 'GET', `/api/perbaikan/${pB}`)).status === 403);
  const katPkArsip = rowsDari((await api(sv.base, pk.cookie, 'GET', '/api/perbaikan/kategori/KECAMATAN_KOSONG?arsip=arsip&limit=100&q=Uji198')).json);
  cek('kategori arsip PK hanya caseload sendiri (B/C, bukan F)',
    [kB, kC].every(id => katPkArsip.some(r => Number(r.klien_id) === Number(id)))
    && !katPkArsip.some(r => Number(r.klien_id) === Number(kF)));

  console.log('== Aksi arsip baca-saja, aksi aktif tetap jalan, data utuh ==');
  const putArsip = await api(sv.base, registrasi.cookie, 'PUT', `/api/perbaikan/${pB}`, { data: { nama: 'Berakhir Uji198 B' } });
  const terapkanArsip = await api(sv.base, registrasi.cookie, 'POST', `/api/perbaikan/${pB}/selesaikan`, {});
  const tolakArsip = await api(sv.base, registrasi.cookie, 'POST', `/api/perbaikan/${pB}/tolak`, { alasan: 'uji' });
  const putKepala = await api(sv.base, kepala.cookie, 'PUT', `/api/perbaikan/${pB}`, { data: { nama: 'Berakhir Uji198 B' } });
  cek('edit/Terapkan/Tolak baris arsip 409 berarahan, termasuk Kepala',
    putArsip.status === 409 && terapkanArsip.status === 409 && tolakArsip.status === 409 && putKepala.status === 409
    && String(putArsip.json.error).includes('kembali ke antrean aktif otomatis'),
    JSON.stringify([putArsip.status, terapkanArsip.status, tolakArsip.status, putKepala.status]));
  const putAktif = await api(sv.base, registrasi.cookie, 'PUT', `/api/perbaikan/${pA}`, { data: { nama: 'Aktif Uji198 A' } });
  cek('edit baris aktif tetap jalan', putAktif.ok, JSON.stringify(putAktif.json));
  {
    const dbCek = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
    const rows = dbCek.prepare('SELECT id, status FROM perbaikan_data WHERE id IN (?,?,?,?,?,?,?,?)')
      .all(pA, pB, pC, pF, pTanpa, pAmb, pBSelesai, pBTolak);
    dbCek.close();
    cek('data tidak terhapus/diubah massal: 8 baris utuh statusnya',
      rows.length === 8
      && rows.filter(r => r.status === 'MENUNGGU').length === 6
      && rows.some(r => Number(r.id) === Number(pBSelesai) && r.status === 'DIPERBAIKI'));
  }

  console.log('== Klien hidup lagi: baris kembali aktif otomatis ==');
  const db2 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db2.prepare(`INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,pk_id,status,tgl_mulai,tgl_akhir)
    VALUES (?,'PASCA_AJUDIKASI','Pembimbingan','PB',?,'Aktif',?,?)`).run(kB, pk.id, mulai, akhirJauh);
  db2.prepare(`UPDATE klien SET status='Pembimbingan', tgl_mulai=?, tgl_akhir=? WHERE id=?`).run(mulai, akhirJauh, kB);
  db2.close();
  const def2 = await daftar(admin.cookie, '&status=MENUNGGU');
  const arsip2 = await daftar(admin.cookie, '&arsip=arsip&q=Uji198');
  const ring2 = (await api(sv.base, admin.cookie, 'GET', '/api/perbaikan/ringkasan')).json;
  cek('B hidup lagi: pB kembali antrean aktif tanpa badge, keluar arsip, C/F tetap arsip',
    def2.some(r => Number(r.id) === Number(pB) && r.arsip_berakhir === 0)
    && !arsip2.some(r => Number(r.id) === Number(pB))
    && [pC, pF].every(id => arsip2.some(r => Number(r.id) === Number(id)))
    && ring2.menunggu - ring.menunggu === 1
    && ring2.arsip_berakhir.menunggu - ring.arsip_berakhir.menunggu === -1,
    JSON.stringify({ m: ring2.menunggu - ring.menunggu, a: ring2.arsip_berakhir.menunggu - ring.arsip_berakhir.menunggu }));
  const putHidup = await api(sv.base, registrasi.cookie, 'PUT', `/api/perbaikan/${pB}`, { data: { nama: 'Berakhir Uji198 B' } });
  cek('sesudah hidup lagi baris bisa dikerjakan lagi', putHidup.ok, JSON.stringify(putHidup.json));
} finally {
  await sv.berhenti();
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
