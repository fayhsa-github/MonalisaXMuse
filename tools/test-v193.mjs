// Uji v1.93 — Arsip otomatis klien Berakhir (Fayhsa 17 Des 2026:
// "Klien yang berakhir bimbingan diarsipkan aja ya") + arsip
// Berakhir keluar hitungan aktif Beranda ("info dashboard tidak
// terlihat banyak — arsip berakhir keluar hitungan aktif
// dashboard"). Arsip murni turunan keaktifan Berakhir (termasuk
// Bebas Murni), beda dari arsip salah input v1.34; riwayat tetap.
// Tanpa Playwright: statis + server sandbox.
// Jalankan dari root salinan uji: node tools/test-v193.mjs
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
  && app.includes("const APP_VERSION = 'v2.85';"));
cek('definisi v1.93 di AGENTS.md sesudah v1.92, sebelum Sebelum push',
  agents.indexOf('## Definisi v1.93') > agents.indexOf('## Definisi v1.92')
  && agents.indexOf('## Definisi v1.93') < agents.indexOf('## Sebelum push')
  && agents.includes('arsip berakhir keluar hitungan aktif')
  && agents.includes('Sengaja tetap historis'));

console.log('== Statis: arsip turunan + daftar + badge ==');
cek('server: label Berakhir — Arsip satu sumber + predikat turunan, tanpa kolom arsip baru',
  srv.includes("berakhir: 'Berakhir — Arsip'")
  && srv.includes('function klienBerakhirSQL(k)')
  && srv.includes('arsip_berakhir: arsipBerakhirDariKeaktifan(keaktifan)')
  && !srv.includes('ADD COLUMN arsip_berakhir')
  && srv.includes('Beda dari arsip')
  && srv.includes("req.query.keaktifan === 'arsip'"));
cek('UI: badge Berakhir — Arsip + filter arsip/semua + default berjalan',
  app.includes('>Berakhir — Arsip</span>')
  && app.includes('Klien berjalan (tanpa arsip)')
  && app.includes('>Arsip Berakhir</option>')
  && app.includes('>Semua termasuk arsip</option>')
  && app.includes('function bukaKlienArsip()')
  && app.includes('terarsip otomatis'));
cek('UI: tidak ada tombol arsip manual baru untuk Berakhir (otomatis saja)',
  !app.includes('arsipkanBerakhir') && !app.includes('Arsipkan Klien Berakhir')
  && app.includes('label arsip hilang otomatis'));
console.log('== Statis: Beranda tanpa arsip di hitungan aktif ==');
cek('kartu utama Klien berjalan + arsip sekunder terpisah + total termasuk arsip',
  app.includes('Klien berjalan')
  && app.includes('Arsip Berakhir: ${klienArsipDash}')
  && app.includes('Total termasuk arsip: ${d.totalKlien}')
  && app.includes('Keaktifan Klien Berjalan')
  && app.includes('Klien Berjalan per Program')
  && app.includes('Rincian Litmas Klien Berjalan'));
cek('server dashboard: klienBerjalan/klienArsipBerakhir + H-7 hanya aktif + rincian tanpa arsip',
  srv.includes('const klienBerjalan = ringkas.berjalan;')
  && srv.includes('const klienArsipBerakhir = ringkas.arsip_berakhir;')
  && srv.includes('const pengakhiranH7 = barisAktif.filter')
  && srv.includes('litmasRincianScope(s, idArsipBerakhir)')
  && srv.includes('tanpaArsipBerakhirSQL'));
cek('laporan historis berlabel Berakhir — Arsip (angka tidak disaring)',
  app.includes('<tr><td>Berakhir — Arsip</td>')
  && srv.includes('klienArsipBerakhir: ringkas.arsip_berakhir'));

// ---------- server sandbox ----------
console.log('== Server sandbox ==');
const akar = process.cwd();
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v193-'));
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
  const port = 33193 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v193', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
        nip: '199001012020013' + String(++nUser).padStart(3, '0'),
        jabatan_fungsional: peran === 'PK' ? 'PK_MUDA' : null });
    return login(sv.base, username, 'uji12345');
  };
  const pk = await buatUser('pk193', 'PK Uji 193', 'PK');
  const pkLain = await buatUser('pk_lain193', 'PK Lain 193', 'PK');
  const registrasi = await buatUser('reg193', 'Registrasi 193', 'KASUBSI_REGISTRASI');
  cek('login peran uji', admin.ok && kepala.ok && pk.ok && pkLain.ok && registrasi.ok);

  // Baseline sebelum seed uji (seed contoh bawaan ikut terhitung,
  // jadi semua assert angka memakai selisih).
  const dash0 = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json;
  const lap0 = (await api(sv.base, admin.cookie, 'GET', '/api/laporan')).json;
  const list0 = async (qs) => (await api(sv.base, admin.cookie, 'GET', '/api/klien?limit=1' + qs)).json.total;
  const totalDef0 = await list0('');
  const totalArsip0 = await list0('&keaktifan=arsip');
  const totalSemua0 = await list0('&keaktifan=semua');
  const rincianDash0 = dash0.litmasRincian.terdaftar.baris + dash0.litmasRincian.litmas_only.baris;
  const rincianLap0 = lap0.litmasRincian.terdaftar.baris + lap0.litmasRincian.litmas_only.baris;

  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const kini = new Date();
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const hariIni = iso(kini);
  const mulai = iso(new Date(kini.getFullYear(), kini.getMonth() - 2, 10));
  const akhirJauh = iso(new Date(kini.getFullYear() + 1, kini.getMonth(), 10));
  const akhirDekat = iso(new Date(kini.getFullYear(), kini.getMonth(), kini.getDate() + 3));
  const insKlien = db.prepare(
    `INSERT INTO klien (nama,kategori,no_registrasi,no_register_lama,jenis_program,pk_id,status,tgl_mulai,tgl_akhir)
     VALUES (?,'Dewasa',?,?,?,?,?,?,?)`);
  const insKed = db.prepare(
    `INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,pk_id,status,tgl_mulai,tgl_akhir)
     VALUES (?,'PASCA_AJUDIKASI','Pembimbingan','PB',?,?,?,?)`);
  // A + H: Sedang Dibimbing (H berakhir dekat, untuk H-7).
  const kA = insKlien.run('Aktif Uji193 A', 'REG-2026-1931', 'PB.1931/2026', 'PB', pk.id, 'Pembimbingan', mulai, akhirJauh).lastInsertRowid;
  insKed.run(kA, pk.id, 'Aktif', mulai, akhirJauh);
  const kH = insKlien.run('Aktif Dekat Uji193 H', 'REG-2026-1938', 'PB.1938/2026', 'PB', pk.id, 'Pembimbingan', mulai, akhirDekat).lastInsertRowid;
  insKed.run(kH, pk.id, 'Aktif', mulai, akhirDekat);
  // B: Berakhir pembimbingan + riwayat lengkap + jadwal hari ini +
  // pengawasan Aktif sisa (tidak boleh masuk hitungan aktif).
  const kB = insKlien.run('Berakhir Uji193 B', 'REG-2024-1932', 'PB.1932/2024', 'PB', pk.id, 'Selesai', '2024-01-05', '2025-06-30').lastInsertRowid;
  insKed.run(kB, pk.id, 'Selesai', '2024-01-05', '2025-06-30');
  db.prepare(`INSERT INTO penjamin (klien_id,nama,hubungan,status) VALUES (?,'Penjamin Uji193 B','Istri','Aktif')`).run(kB);
  db.prepare(`INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,status,jenis_litmas,pk_id)
    VALUES (?,'1932/Lit.PB/01/I/2024','Lapas Contoh 193','2024-01-02','Selesai','PB',?)`).run(kB, pk.id);
  db.prepare(`INSERT INTO jadwal (klien_id,jenis,tanggal,keterangan,status) VALUES (?,'Konseling',?,'Jadwal sisa arsip 193','Terjadwal')`).run(kB, hariIni);
  db.prepare(`INSERT INTO jadwal (klien_id,jenis,tanggal,keterangan,status) VALUES (?,'Konseling',?,'Jadwal aktif 193','Terjadwal')`).run(kA, hariIni);
  db.prepare(`INSERT INTO pengawasan (klien_id,jenis_pengawasan,program,status,pk_id) VALUES (?,'Berkala','PB','Aktif',?)`).run(kB, pk.id);
  db.prepare(`INSERT INTO pengawasan (klien_id,jenis_pengawasan,program,status,pk_id) VALUES (?,'Berkala','PB','Aktif',?)`).run(kA, pk.id);
  db.prepare(`INSERT INTO izin (klien_id,jenis,tujuan,status) VALUES (?,'LUAR_KOTA','Contoh 193','DIAJUKAN')`).run(kB);
  db.prepare(`INSERT INTO izin (klien_id,jenis,tujuan,status) VALUES (?,'LUAR_KOTA','Contoh 193','DIAJUKAN')`).run(kA);
  // C: Bebas Murni (Litmas PB selesai, ekspirasi lewat, belum pernah dibimbing).
  const kC = insKlien.run('Bebas Uji193 C', 'REG-2025-1933', null, 'PB', pk.id, 'Litmas', null, null).lastInsertRowid;
  db.prepare(`INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,status,jenis_litmas,pk_id,legacy_json)
    VALUES (?,'1933/Lit.PB/01/I/2025','Lapas Contoh 193','2025-01-02','Selesai','PB',?,?)`)
    .run(kC, pk.id, JSON.stringify({ tgl_ekspirasi: '2025-06-01' }));
  // D: Belum Aktif Bimbingan (Litmas PB berjalan). E: Litmas Saja.
  const kD = insKlien.run('Belum Uji193 D', 'REG-2027-1934', null, 'PB', pk.id, 'Litmas', null, null).lastInsertRowid;
  db.prepare(`INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,deadline,status,jenis_litmas,pk_id)
    VALUES (?,'1934/Lit.PB/01/I/2027','Lapas Contoh 193',?,?, 'Diproses','PB',?)`)
    .run(kD, hariIni, iso(new Date(kini.getFullYear(), kini.getMonth(), kini.getDate() + 2)), pk.id);
  const kE = insKlien.run('LitmasSaja Uji193 E', 'REG-2027-1935', null, 'PEMBINAAN_AWAL', pk.id, 'Litmas', null, null).lastInsertRowid;
  db.prepare(`INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,status,jenis_litmas,pk_id)
    VALUES (?,'1935/Lit.PA/01/I/2027','Lapas Contoh 193',?,'Diproses','PEMBINAAN_AWAL',?)`).run(kE, hariIni, pk.id);
  // F: Berakhir caseload PK lain (scope). G: Berakhir tgl_akhir
  // dekat tapi status Selesai (pengingat H-7/agenda harus keluar).
  const kF = insKlien.run('Berakhir Uji193 F', 'REG-2024-1936', 'PB.1936/2024', 'PB', pkLain.id, 'Selesai', '2024-01-05', '2025-06-30').lastInsertRowid;
  insKed.run(kF, pkLain.id, 'Selesai', '2024-01-05', '2025-06-30');
  const kG = insKlien.run('Berakhir Dekat Uji193 G', 'REG-2026-1937', 'PB.1937/2026', 'PB', pk.id, 'Selesai', mulai, akhirDekat).lastInsertRowid;
  insKed.run(kG, pk.id, 'Selesai', mulai, akhirDekat);
  db.close();
  const semuaId = [kA, kH, kB, kC, kD, kE, kF, kG].map(Number);
  const arsipId = [kB, kC, kF, kG].map(Number);
  const jalanId = [kA, kH, kD, kE].map(Number);

  console.log('== Daftar Klien: default berjalan, arsip lewat filter/pencarian ==');
  const daftar = async (cookie, qs) => rowsDari((await api(sv.base, cookie, 'GET', '/api/klien?limit=100' + qs)).json);
  const def = await daftar(admin.cookie, '&q=Uji193');
  cek('pencarian menemukan semua termasuk arsip berlabel',
    semuaId.every(id => def.some(k => Number(k.id) === id))
    && def.filter(k => arsipId.includes(Number(k.id))).every(k => k.keaktifan === 'berakhir' && k.arsip_berakhir === 1 && k.keaktifan_label === 'Berakhir — Arsip')
    && def.filter(k => jalanId.includes(Number(k.id))).every(k => k.arsip_berakhir === 0),
    JSON.stringify(def.map(k => [k.id, k.keaktifan, k.arsip_berakhir])));
  const defTanpaQ = await daftar(admin.cookie, '');
  cek('daftar default tanpa arsip Berakhir/Bebas Murni, klien berjalan tampil',
    jalanId.every(id => defTanpaQ.some(k => Number(k.id) === id))
    && arsipId.every(id => !defTanpaQ.some(k => Number(k.id) === id)));
  const arsipList = await daftar(admin.cookie, '&keaktifan=arsip');
  const berakhirList = await daftar(admin.cookie, '&keaktifan=berakhir');
  cek('filter Arsip Berakhir memuat B/C/F/G, alias berakhir sama',
    arsipId.every(id => arsipList.some(k => Number(k.id) === id))
    && jalanId.every(id => !arsipList.some(k => Number(k.id) === id))
    && arsipId.every(id => berakhirList.some(k => Number(k.id) === id)));
  const bebasList = await daftar(admin.cookie, '&keaktifan=arsip&bebas_murni=1');
  cek('Bebas Murni ikut arsip, sub-filter tetap memisahkannya',
    bebasList.some(k => Number(k.id) === Number(kC) && k.bebas_murni === 1 && k.arsip_berakhir === 1)
    && !bebasList.some(k => Number(k.id) === Number(kB)));
  const totalDef1 = await list0(''); const totalArsip1 = await list0('&keaktifan=arsip');
  const totalSemua1 = await list0('&keaktifan=semua');
  cek('total daftar: default +4 berjalan, arsip +4, semua +8',
    totalDef1 - totalDef0 === 4 && totalArsip1 - totalArsip0 === 4 && totalSemua1 - totalSemua0 === 8,
    `${totalDef1 - totalDef0}/${totalArsip1 - totalArsip0}/${totalSemua1 - totalSemua0}`);

  console.log('== Role: PK hanya arsip caseload, Kepala baca semua ==');
  const arsipPk = await daftar(pk.cookie, '&keaktifan=arsip');
  cek('PK melihat arsip caseload sendiri, bukan caseload PK lain',
    arsipPk.some(k => Number(k.id) === Number(kB)) && !arsipPk.some(k => Number(k.id) === Number(kF)));
  const arsipKepala = await daftar(kepala.cookie, '&keaktifan=arsip');
  cek('Kepala melihat arsip semua (baca-saja, tanpa tombol manual baru)',
    arsipId.every(id => arsipKepala.some(k => Number(k.id) === id)));
  cek('detail arsip PK lain ditolak, Kepala boleh',
    (await api(sv.base, pkLain.cookie, 'GET', `/api/klien/${kB}`)).status === 403
    && (await api(sv.base, kepala.cookie, 'GET', `/api/klien/${kB}`)).ok);

  console.log('== Profil 360 + riwayat + cek nama lama tetap utuh ==');
  const detB = (await api(sv.base, pk.cookie, 'GET', `/api/klien/${kB}`)).json;
  cek('Profil 360 klien arsip: label + kedudukan/Litmas/penjamin terbaca',
    detB.keaktifan === 'berakhir' && detB.keaktifan_label === 'Berakhir — Arsip' && detB.arsip_berakhir === 1
    && (detB.kedudukan || []).length >= 1 && (detB.litmas || []).length >= 1
    && JSON.stringify(detB).includes('Penjamin Uji193 B'),
    JSON.stringify({ k: detB.keaktifan, l: detB.keaktifan_label, a: detB.arsip_berakhir }));
  const detA = (await api(sv.base, pk.cookie, 'GET', `/api/klien/${kA}`)).json;
  cek('klien Sedang Dibimbing tidak berlabel arsip',
    detA.keaktifan === 'aktif' && detA.arsip_berakhir === 0 && detA.keaktifan_label === 'Aktif Bimbingan');
  const cekNama = (await api(sv.base, registrasi.cookie, 'GET',
    '/api/klien/cek-nama-lama?q=' + encodeURIComponent('Berakhir Uji193 B'))).json;
  const kandidatB = (cekNama.kandidat || []).find(k => Number(k.id) === Number(kB));
  cek('cek nama klien lama menemukan klien arsip + detail perkara/status/PK',
    !!kandidatB && kandidatB.arsip_berakhir === 1 && kandidatB.keaktifan_label === 'Berakhir — Arsip'
    && kandidatB.pk_nama === 'PK Uji 193' && (kandidatB.kasus_sebelumnya || []).length >= 1,
    JSON.stringify(kandidatB && { a: kandidatB.arsip_berakhir, pk: kandidatB.pk_nama }));
  const saran = (await api(sv.base, admin.cookie, 'GET',
    '/api/klien/saran-nama?q=' + encodeURIComponent('Berakhir Uji193'))).json;
  cek('saran nama menemukan klien arsip berlabel',
    (saran.saran || []).some(s => Number(s.id) === Number(kB) && s.arsip_berakhir === 1),
    JSON.stringify(saran.saran));

  console.log('== Picker: gerbang Sedang Dibimbing tetap, episode baru tidak tertutup ==');
  const pickerUmum = await daftar(admin.cookie, '&q=' + encodeURIComponent('Berakhir Uji193 B'));
  const pickerTerdaftar = rowsDari((await api(sv.base, admin.cookie, 'GET',
    '/api/klien?limit=10&konteks=terdaftar_pembimbingan&q=' + encodeURIComponent('Uji193'))).json);
  cek('picker umum menemukan arsip (episode baru), picker terdaftar hanya Sedang Dibimbing',
    pickerUmum.some(k => Number(k.id) === Number(kB) && k.arsip_berakhir === 1)
    && pickerTerdaftar.some(k => Number(k.id) === Number(kA))
    && arsipId.every(id => !pickerTerdaftar.some(k => Number(k.id) === id))
    && !pickerTerdaftar.some(k => Number(k.id) === Number(kD)));

  console.log('== Beranda: arsip keluar hitungan aktif, arsip terpisah benar ==');
  const dash = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json;
  cek('dashboard: total +8, berjalan +4, arsip +4, aktif +2, bebas murni +1',
    dash.totalKlien - dash0.totalKlien === 8
    && dash.klienBerjalan - dash0.klienBerjalan === 4
    && dash.klienArsipBerakhir - dash0.klienArsipBerakhir === 4
    && dash.klienAktif - dash0.klienAktif === 2
    && dash.klienBebasMurni - dash0.klienBebasMurni === 1
    && dash.klienBerjalan + dash.klienArsipBerakhir === dash.totalKlien
    && dash.klienArsipBerakhir === dash.klienBerakhir,
    JSON.stringify({ t: dash.totalKlien - dash0.totalKlien, j: dash.klienBerjalan - dash0.klienBerjalan, a: dash.klienArsipBerakhir - dash0.klienArsipBerakhir }));
  cek('konsistensi Beranda vs daftar Klien (berjalan=daftar default, arsip=filter arsip)',
    dash.klienBerjalan - dash0.klienBerjalan === totalDef1 - totalDef0
    && dash.klienArsipBerakhir - dash0.klienArsipBerakhir === totalArsip1 - totalArsip0);
  cek('Dewasa vs Anak Beranda: berjalan/arsip per kategori konsisten',
    dash.perKategori.Dewasa.berjalan - dash0.perKategori.Dewasa.berjalan === 4
    && dash.perKategori.Dewasa.arsip_berakhir - dash0.perKategori.Dewasa.arsip_berakhir === 4
    && dash.perKategori.Dewasa.berjalan + dash.perKategori.Dewasa.arsip_berakhir === dash.perKategori.Dewasa.total);
  const rincianDash1 = dash.litmasRincian.terdaftar.baris + dash.litmasRincian.litmas_only.baris;
  cek('Rincian Litmas Beranda hanya klien berjalan (Litmas B/C arsip keluar, D/E masuk)',
    rincianDash1 - rincianDash0 === 2, `${rincianDash1 - rincianDash0}`);
  cek('jadwal hari ini Beranda: klien aktif tampil, arsip keluar',
    dash.jadwalHariIni.some(j => Number(j.klien_id) === Number(kA))
    && !dash.jadwalHariIni.some(j => Number(j.klien_id) === Number(kB)));
  cek('pengingat H-7 hanya Sedang Dibimbing (H masuk, G arsip tidak)',
    dash.pengakhiranH7 - dash0.pengakhiranH7 === 1,
    `${dash.pengakhiranH7 - dash0.pengakhiranH7}`);
  cek('izin/pengawasan aktif Beranda hanya klien berjalan (+1, bukan +2)',
    dash.izinAktif - dash0.izinAktif === 1 && dash.pengawasanAktif - dash0.pengawasanAktif === 1,
    `${dash.izinAktif - dash0.izinAktif}/${dash.pengawasanAktif - dash0.pengawasanAktif}`);
  cek('tenggat Litmas berjalan tetap tampil di Beranda (episode berjalan D)',
    dash.litmasTenggat.some(l => Number(l.klien_id) === Number(kD)));
  const agenda = rowsDari((await api(sv.base, admin.cookie, 'GET', '/api/agenda')).json);
  cek('Agenda: jadwal/akhir arsip keluar, akhir klien aktif + tenggat Litmas tetap',
    !agenda.some(a => a.klien_nama === 'Berakhir Uji193 B')
    && !agenda.some(a => a.klien_nama === 'Berakhir Dekat Uji193 G')
    && agenda.some(a => a.klien_nama === 'Aktif Dekat Uji193 H')
    && agenda.some(a => a.jenis === 'Tenggat Litmas' && a.klien_nama === 'Belum Uji193 D'),
    JSON.stringify(agenda.filter(a => String(a.klien_nama || '').includes('Uji193')).map(a => [a.jenis, a.klien_nama])));

  console.log('== Laporan historis tidak berubah karena label arsip ==');
  const lap = (await api(sv.base, admin.cookie, 'GET', '/api/laporan')).json;
  const rincianLap1 = lap.litmasRincian.terdaftar.baris + lap.litmasRincian.litmas_only.baris;
  cek('laporan: total/berakhir/arsip/berjalan rekonsiliasi, rincian Litmas historis +4',
    lap.totalKlien - lap0.totalKlien === 8
    && lap.klienBerakhir - lap0.klienBerakhir === 4
    && lap.klienArsipBerakhir === lap.klienBerakhir
    && lap.klienBerjalan + lap.klienArsipBerakhir === lap.totalKlien
    && lap.klienArsipBerakhir === dash.klienArsipBerakhir
    && rincianLap1 - rincianLap0 === 4,
    JSON.stringify({ t: lap.totalKlien - lap0.totalKlien, b: lap.klienBerakhir - lap0.klienBerakhir, r: rincianLap1 - rincianLap0 }));

  console.log('== Episode baru menghidupkan lagi tanpa tombol pulihkan ==');
  const db2 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  // Simulasi hasil assign episode pembimbingan baru yang sah oleh
  // Registrasi (kedudukan Aktif baru + cermin status klien):
  // transisi arsipnya sendiri murni turunan, tanpa sentuh label.
  insKed2(db2, kB, pk.id, mulai, akhirJauh);
  db2.prepare(`UPDATE klien SET status='Pembimbingan', tgl_mulai=?, tgl_akhir=? WHERE id=?`)
    .run(mulai, akhirJauh, kB);
  db2.close();
  function insKed2(dbx, kid, pkId, tglMulai, tglAkhir) {
    dbx.prepare(`INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,pk_id,status,tgl_mulai,tgl_akhir)
      VALUES (?,'PASCA_AJUDIKASI','Pembimbingan','PB',?,'Aktif',?,?)`).run(kid, pkId, tglMulai, tglAkhir);
  }
  const detB2 = (await api(sv.base, pk.cookie, 'GET', `/api/klien/${kB}`)).json;
  const def2 = await daftar(admin.cookie, '');
  const arsip2 = await daftar(admin.cookie, '&keaktifan=arsip');
  const dash2 = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json;
  cek('klien arsip hidup lagi: Sedang Dibimbing, label arsip hilang, kembali daftar berjalan',
    detB2.keaktifan === 'aktif' && detB2.arsip_berakhir === 0
    && def2.some(k => Number(k.id) === Number(kB) && k.arsip_berakhir === 0)
    && !arsip2.some(k => Number(k.id) === Number(kB))
    && (detB2.kedudukan || []).length >= 2,
    JSON.stringify({ k: detB2.keaktifan, a: detB2.arsip_berakhir }));
  cek('dashboard mengikuti transisi: berjalan +1, arsip -1, total tetap',
    dash2.klienBerjalan - dash.klienBerjalan === 1
    && dash2.klienArsipBerakhir - dash.klienArsipBerakhir === -1
    && dash2.totalKlien === dash.totalKlien);
} finally {
  await sv.berhenti();
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
