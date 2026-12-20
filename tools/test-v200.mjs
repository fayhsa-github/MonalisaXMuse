// Uji v2.00 — Label tampilan simetris "Aktif Bimbingan" +
// "Belum Aktif Bimbingan" menggantikan "Sedang Dibimbing" +
// "Belum Dibimbing" seragam di semua permukaan terlihat pengguna
// (Beranda, filter/badge Daftar Klien, Profil 360 + cetak, Wilayah/
// Peta, Buku Registrasi, Laporan & Statistik, picker/cek nama lama
// lewat keaktifan_label server, tooltip/penjelasan, pesan error).
// Makna/status turunan/hitungan tidak berubah: klien Litmas
// reintegrasi (PB/CB/CMB/Asimilasi) yang belum terdaftar
// pembimbingan di Bapas; Aktif Bimbingan = terdaftar + berjalan;
// enum internal tetap aktif/belum_aktif. Frasa turunan "klien yang
// sedang dibimbing/dalam pembimbingan" -> "klien Aktif Bimbingan".
// Frasa lama bukan label klien diluruskan: WhatsApp "belum aktif",
// peta "belum tersedia". Tanpa Playwright: statis + server sandbox.
// Jalankan dari root salinan uji: node tools/test-v200.mjs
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
const html = readFileSync('public/index.html', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat
const BARU = 'Belum Aktif Bimbingan';
const BARU_AKTIF = 'Aktif Bimbingan';
const hitungAktif = (s) => (s.match(/(?<!Belum )Aktif Bimbingan/g) || []).length;
const hitung = (s, sub) => s.split(sub).length - 1;

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.30';"));
cek('definisi v2.00 di AGENTS.md sesudah v1.99, sebelum Sebelum push, makna + enum tetap',
  agents.indexOf('## Definisi v2.00') > agents.indexOf('## Definisi v1.99')
  && agents.indexOf('## Definisi v2.00') < agents.indexOf('## Sebelum push')
  && agents.includes('enum API tetap `aktif` dan')
  && agents.includes('`belum_aktif`')
  && agents.includes('**Aktif Bimbingan**')
  && agents.includes('**Belum Aktif Bimbingan**')
  && agents.includes('(PB/CB/CMB/Asimilasi)'));

console.log('== Sweep sisa istilah lama terlihat pengguna ==');
cek('app.js + server.js + index.html nol "belum dibimbing" (semua kapitalisasi)',
  !/belum dibimbing/i.test(app) && !/belum dibimbing/i.test(srv) && !/belum dibimbing/i.test(html));
cek('app.js + server.js + index.html nol "sedang dibimbing"/"sedang dalam pembimbingan" (semua kapitalisasi)',
  !/sedang dibimbing/i.test(app) && !/sedang dibimbing/i.test(srv) && !/sedang dibimbing/i.test(html)
  && !/sedang dalam pembimbingan/i.test(app) && !/sedang dalam pembimbingan/i.test(srv)
  && !/sedang dalam pembimbingan/i.test(html));
cek(`label Aktif tampil luas: app.js ${hitungAktif(app)}x (>=55), server.js ${hitungAktif(srv)}x (>=18)`,
  hitungAktif(app) >= 55 && hitungAktif(srv) >= 18);
cek('enum internal aktif tidak berubah: filter value + kunci server tetap aktif',
  app.includes('<option value="aktif"') && srv.includes("aktif: 'Aktif Bimbingan'")
  && app.includes("k.keaktifan === 'aktif'"));
cek(`label baru tampil luas: app.js ${hitung(app, BARU)}x (>=22), server.js ${hitung(srv, BARU)}x (>=3)`,
  hitung(app, BARU) >= 22 && hitung(srv, BARU) >= 3);
cek('enum internal tidak berubah: filter value + kunci server tetap belum_aktif',
  app.includes('<option value="belum_aktif"') && srv.includes("belum_aktif: 'Belum Aktif Bimbingan'")
  && app.includes("k.keaktifan === 'belum_aktif'"));

console.log('== Permukaan: badge/filter/Beranda/donut ==');
cek('badge keaktifan + badge baris Daftar Klien label baru',
  hitung(app, '<span class="badge slate">Belum Aktif Bimbingan</span>') >= 2);
cek('filter Daftar Klien: opsi + tooltip penjelasan label baru, value tetap',
  app.includes('>Belum Aktif Bimbingan</option>')
  && app.includes('Belum Aktif Bimbingan = Litmas reintegrasi, belum pernah pembimbingan'));
cek('Beranda: sub kartu utama + per kategori Dewasa/Anak label baru',
  app.includes('Belum Aktif Bimbingan: ${d.klienBelumAktif}')
  && app.includes('Belum Aktif Bimbingan: <b>${d.perKategori.Dewasa.belum_aktif || 0}</b>')
  && app.includes('Belum Aktif Bimbingan: <b>${d.perKategori.Anak.belum_aktif || 0}</b>'));
cek('donut Beranda: kunci warna + kunci legenda byKeaktifan sama-sama label baru (warna tidak lepas)',
  app.includes("'Belum Aktif Bimbingan': '#C7D2DE'")
  && app.includes("k.keaktifan === 'belum_aktif' ? 'Belum Aktif Bimbingan'"));

cek('badge keaktifan + badge baris Daftar Klien + badge cek nama lama label Aktif Bimbingan',
  hitung(app, '<span class="badge">Aktif Bimbingan</span>') >= 3);
cek('filter Daftar Klien: opsi + tooltip penjelasan label Aktif, value tetap aktif',
  app.includes('>Aktif Bimbingan</option>')
  && app.includes('Aktif Bimbingan = pembimbingan berjalan'));
cek('Beranda: sub kartu utama + terverifikasi + per kategori Dewasa/Anak label Aktif',
  app.includes('Aktif Bimbingan: ${d.klienAktif}')
  && app.includes('Aktif Bimbingan terverifikasi: ${d.klienAktifTerverifikasi}')
  && app.includes('Aktif Bimbingan: <b>${d.perKategori.Dewasa.aktif}</b>')
  && app.includes('Aktif Bimbingan: <b>${d.perKategori.Anak.aktif}</b>'));
cek('donut + batang stacked Beranda: kunci warna/legenda + aria/title label Aktif (warna tidak lepas)',
  app.includes("'Aktif Bimbingan': '#C9A227'")
  && app.includes("k.keaktifan === 'aktif' ? 'Aktif Bimbingan'")
  && app.includes('title="Aktif Bimbingan ${p.aktif}'));

console.log('== Permukaan: Wilayah/Peta, Buku, Laporan, cetak, picker ==');
cek('Wilayah: kartu statistik + sub total + header kecamatan/kelurahan + penjelasan label baru',
  app.includes('<span>Belum Aktif Bimbingan</span>')
  && app.includes('Aktif Bimbingan + Berakhir — Arsip + Belum Aktif Bimbingan + Litmas Saja')
  && hitung(app, '<th>Belum Aktif Bimbingan</th>') >= 3
  && app.includes('<b>Belum Aktif Bimbingan</b> = Litmas reintegrasi, belum pernah pembimbingan'));
cek('Wilayah/Peta label Aktif: kartu + tooltip + header tabel + penjelasan',
  app.includes('<span>Aktif Bimbingan</span>')
  && hitung(app, 'klien Aktif Bimbingan') >= 15
  && hitung(app, '<th>Aktif Bimbingan</th>') >= 6
  && app.includes('<b>Aktif Bimbingan</b> = pembimbingan berjalan dengan dasar SK/penetapan'));
cek('Buku Registrasi + cetak Laporan Klien (Profil 360): turunan label baru',
  hitung(app, "r.keaktifan === 'belum_aktif' ? 'Belum Aktif Bimbingan'") === 1
  && hitung(app, "k.keaktifan === 'belum_aktif' ? 'Belum Aktif Bimbingan'") >= 2
  && hitung(app, "r.keaktifan === 'aktif' ? 'Aktif Bimbingan'") === 1
  && hitung(app, "k.keaktifan === 'aktif' ? 'Aktif Bimbingan'") >= 2);
cek('Laporan & Statistik: baris + hint + ringkasan keaktifan label baru',
  app.includes('<tr><td>Belum Aktif Bimbingan</td>')
  && app.includes('Belum Aktif Bimbingan = Litmas reintegrasi, belum pernah pembimbingan. Litmas Saja')
  && app.includes('Keaktifan — Aktif Bimbingan / Berakhir — Arsip / Belum Aktif Bimbingan / Litmas Saja'));
cek('Laporan & Statistik label Aktif: baris + hint + header Program/Kecamatan + cetak',
  app.includes('<tr><td>Aktif Bimbingan</td>')
  && app.includes('Aktif Bimbingan = ada SK/penetapan + berjalan')
  && app.includes('Emas = Aktif Bimbingan, navy = Berakhir — Arsip'));
cek('picker terdaftar + Tugas PK/Monitoring + Izin + toast alih label Aktif',
  app.includes('Hanya klien Aktif Bimbingan (terdaftar pembimbingan aktif) yang tampil')
  && app.includes('Tidak ada klien Aktif Bimbingan yang cocok')
  && app.includes('Klien Aktif Bimbingan dialihkan ke PK lain dari Profil Klien 360')
  && app.includes('untuk klien Aktif Bimbingan.')
  && app.includes('Alih PK hanya untuk klien Aktif Bimbingan'));
cek('pesan error server label Aktif (gerbang terdaftar + alih PK + dokumen + HP)',
  hitung(srv, 'hanya untuk klien Aktif Bimbingan') === 3
  && srv.includes('belum/tidak lagi Aktif Bimbingan')
  && srv.includes('Nomor HP klien Aktif Bimbingan hanya diperbarui'));
cek('picker/cek nama lama memakai keaktifan_label server (satu label server)',
  app.includes('esc(k.keaktifan_label || k.status_klien')
  && srv.includes('keaktifan_label: keaktifanLabelV152('));
cek('pesan error server terlihat pengguna memakai istilah baru (2 tempat)',
  hitung(srv, 'masih tahap Litmas/belum aktif bimbingan') === 2);
cek('frasa bukan label klien diluruskan: WhatsApp belum aktif, peta belum tersedia',
  app.includes('Pengingat WhatsApp belum aktif')
  && app.includes('pengingat WhatsApp menjadi belum aktif')
  && app.includes('Peta wilayah belum tersedia untuk'));

// ---------- server sandbox ----------
console.log('== Server sandbox: label API + hitungan tidak berubah ==');
const akar = process.cwd();
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v200-'));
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
  const port = 34200 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v200', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
  cek('login admin sandbox', admin.ok);
  const appSaji = await (await fetch(sv.base + '/app.js')).text();
  cek('app.js tersaji v2.03 + kedua label baru, nol istilah lama',
    appSaji.includes("const APP_VERSION = 'v2.30';")
    && appSaji.includes(BARU) && appSaji.includes(BARU_AKTIF)
    && !/belum dibimbing/i.test(appSaji) && !/sedang dibimbing/i.test(appSaji)
    && !/sedang dalam pembimbingan/i.test(appSaji));

  const dash0 = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json;
  const lap0 = (await api(sv.base, admin.cookie, 'GET', '/api/laporan')).json;

  // Fixture: 1 klien Litmas PB berjalan belum terdaftar pembimbingan
  // (= Belum Aktif Bimbingan) + 1 Litmas Asimilasi berjalan (juga
  // reintegrasi) supaya delta belum_aktif persis +2, + 1 klien
  // terdaftar PB berjalan (= Aktif Bimbingan) delta aktif +1.
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const kini = new Date();
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const hariIni = iso(kini);
  const insKlien = db.prepare(
    `INSERT INTO klien (nama,kategori,no_registrasi,no_register_lama,jenis_program,status)
     VALUES (?,'Dewasa',?,NULL,?,'Litmas')`);
  const kD = insKlien.run('BelumAktif Uji200 D', 'REG-2027-2001', 'PB').lastInsertRowid;
  db.prepare(`INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,status,jenis_litmas)
    VALUES (?,'2001/Lit.PB/01/I/2027','Lapas Contoh 200',?,'Diproses','PB')`).run(kD, hariIni);
  const kE = insKlien.run('BelumAktif Uji200 E', 'REG-2027-2002', 'ASIMILASI').lastInsertRowid;
  db.prepare(`INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,status,jenis_litmas)
    VALUES (?,'2002/Lit.Ass/01/I/2027','Lapas Contoh 200',?,'Diproses','ASIMILASI')`).run(kE, hariIni);
  const mulaiA = iso(new Date(kini.getFullYear(), kini.getMonth() - 2, 10));
  const akhirA = iso(new Date(kini.getFullYear() + 1, kini.getMonth(), 10));
  const kA = db.prepare(
    `INSERT INTO klien (nama,kategori,no_registrasi,no_register_lama,jenis_program,status,tgl_mulai,tgl_akhir)
     VALUES ('Aktif Uji200 A','Dewasa','REG-2027-2003','PB.2003/2027','PB','Pembimbingan',?,?)`)
    .run(mulaiA, akhirA).lastInsertRowid;
  db.prepare(`INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,status,tgl_mulai,tgl_akhir)
    VALUES (?,'PASCA_AJUDIKASI','Pembimbingan','PB','Aktif',?,?)`).run(kA, mulaiA, akhirA);
  db.close();

  const daftar = rowsDari((await api(sv.base, admin.cookie, 'GET', '/api/klien?limit=100&keaktifan=belum_aktif&q=Uji200')).json);
  cek('filter keaktifan=belum_aktif menemukan keduanya, label API baru, enum tetap',
    [kD, kE].map(Number).every(id => daftar.some(k => Number(k.id) === id
      && k.keaktifan === 'belum_aktif' && k.keaktifan_label === BARU)),
    JSON.stringify(daftar.map(k => [k.id, k.keaktifan, k.keaktifan_label])));
  const profil = (await api(sv.base, admin.cookie, 'GET', '/api/klien/' + kD)).json;
  const klienProfil = (profil && (profil.klien || profil)) || {};
  cek('Profil 360 API: keaktifan belum_aktif + label Belum Aktif Bimbingan',
    klienProfil.keaktifan === 'belum_aktif' && klienProfil.keaktifan_label === BARU,
    JSON.stringify([klienProfil.keaktifan, klienProfil.keaktifan_label]));
  const daftarAktif = rowsDari((await api(sv.base, admin.cookie, 'GET', '/api/klien?limit=100&keaktifan=aktif&q=Uji200')).json);
  cek('filter keaktifan=aktif menemukan klien aktif, label API Aktif Bimbingan, enum tetap',
    daftarAktif.some(k => Number(k.id) === Number(kA)
      && k.keaktifan === 'aktif' && k.keaktifan_label === BARU_AKTIF),
    JSON.stringify(daftarAktif.map(k => [k.id, k.keaktifan, k.keaktifan_label])));
  const profilA = (await api(sv.base, admin.cookie, 'GET', '/api/klien/' + kA)).json;
  const klienProfilA = (profilA && (profilA.klien || profilA)) || {};
  cek('Profil 360 API: keaktifan aktif + label Aktif Bimbingan',
    klienProfilA.keaktifan === 'aktif' && klienProfilA.keaktifan_label === BARU_AKTIF,
    JSON.stringify([klienProfilA.keaktifan, klienProfilA.keaktifan_label]));
  const cekNama = (await api(sv.base, admin.cookie, 'GET', '/api/klien/cek-nama-lama?q=' + encodeURIComponent('BelumAktif Uji200 D'))).json;
  const kandidat = (cekNama && cekNama.kandidat) || [];
  cek('cek nama lama (picker wizard): kandidat berlabel Belum Aktif Bimbingan',
    kandidat.some(k => Number(k.id) === Number(kD) && k.keaktifan_label === BARU),
    JSON.stringify(kandidat.map(k => [k.id, k.keaktifan_label])));

  const dash1 = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json;
  const lap1 = (await api(sv.base, admin.cookie, 'GET', '/api/laporan')).json;
  cek('hitungan Beranda/Laporan: klienBelumAktif +2, klienAktif +1, berakhir tidak bergerak',
    dash1.klienBelumAktif === dash0.klienBelumAktif + 2
    && lap1.klienBelumAktif === lap0.klienBelumAktif + 2
    && dash1.klienAktif === dash0.klienAktif + 1
    && lap1.klienAktif === lap0.klienAktif + 1
    && dash1.klienBerakhir === dash0.klienBerakhir,
    JSON.stringify([dash0.klienBelumAktif, dash1.klienBelumAktif, lap0.klienBelumAktif, lap1.klienBelumAktif]));
  const peta = (await api(sv.base, admin.cookie, 'GET', '/api/peta-sebaran')).json;
  cek('peta-sebaran tetap menyajikan hitungan belum_aktif (field internal utuh)',
    !!peta && typeof JSON.stringify(peta) === 'string'
    && JSON.stringify(peta).includes('belum_aktif'));
  const buku = (await api(sv.base, admin.cookie, 'GET', '/api/buku-register?limit=5')).json;
  cek('buku-register tetap menjawab (label baris dari keaktifan, dikunci statis)',
    !!buku && (Array.isArray(rowsDari(buku)) || typeof buku === 'object'));
} finally {
  await sv.berhenti();
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
