// Uji v2.37 — Operator Persuratan: format nomor klasifikasi
// PK.07, urutan dua buku tanpa lompat (termasuk ambil bersamaan
// + nomor batal), buku surat keluar operator saja, permintaan
// PK -> operator -> notifikasi sistem -> nomor menempel, buku
// surat perintah hanya terlihat pemilik, peran tambahan operator.
// Jalankan: node tools/test-v237.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 600)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const srv = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');


console.log('== Sintaks + versi + aturan ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION = v2.80 tepat satu',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.82';"));
cek('definisi v2.37 di arsip sesudah v2.36',
  arsip.indexOf('## Definisi v2.37') > arsip.indexOf('## Definisi v2.36'));
cek('aturan hidup Operator Persuratan v2.37',
  agents.includes('Operator Persuratan (v2.37)') && agents.includes('URUTAN TIDAK BOLEH LOMPAT'));
cek('format nomor persis Fayhsa + fondasi jenis surat di server',
  srv.includes('/PK.07.01/XXX/2026') && srv.includes('jenis_surat')
  && srv.includes('OPERATOR_PERSURATAN'));
cek('UI dua buku + tombol Minta Nomor Surat',
  app.includes('Buku Register Surat Keluar') && app.includes('Buku Register Surat Perintah')
  && app.includes('Permohonan Nomor Surat Keluar') && app.includes('Operator Persuratan'));

// Menu UI (navItems) = modul matriks ber-menu, label sama.
const navBlok = app.slice(app.indexOf('function navItems()'), app.indexOf('function bangunNav()'));
const menuUI = [...navBlok.matchAll(/\['([a-z-]+)', '([^']+)', '[a-z]+', '/g)].map(m => [m[1], m[2]]);
const modulBlok = srv.slice(srv.indexOf('const MODUL_HAK_AKSES'), srv.indexOf('const HAK_AKSES_DEFAULT'));
const modulMenu = [...modulBlok.matchAll(/\{ kode: '([a-z-]+)', label: '([^']+)'[^}]*menu: (?:'([a-z-]+)'|null)/g)]
  .map(m => ({ kode: m[1], label: m[2], menu: m[3] || null }));
cek('semua menu UI ada baris matriksnya',
  menuUI.every(([k]) => modulMenu.some(m => m.menu === k)),
  JSON.stringify(menuUI.filter(([k]) => !modulMenu.some(m => m.menu === k))));
cek('semua modul ber-menu tampil di UI',
  modulMenu.filter(m => m.menu).every(m => menuUI.some(([k]) => k === m.menu)),
  JSON.stringify(modulMenu.filter(m => m.menu && !menuUI.some(([k]) => k === m.menu))));
cek('label modul matriks = label menu',
  menuUI.every(([k, l]) => { const m = modulMenu.find(x => x.menu === k); return m && m.label === l; }),
  JSON.stringify(menuUI.filter(([k, l]) => { const m = modulMenu.find(x => x.menu === k); return !m || m.label !== l; })));
// Label peran UI = label generik server.
for (const label of ['Kepala Bapas', 'Kasi Bimbingan Klien Anak/Dewasa',
  'Kasubsi Registrasi Anak/Dewasa', 'Kasubsi Bimbingan Kemasyarakatan Anak/Dewasa',
  'Kasubsi Bimbingan Kerja Anak/Dewasa', 'Pembimbing Kemasyarakatan', 'Admin TU']) {
  cek('label peran sinkron: ' + label,
    app.includes("label: '" + label + "'") || app.includes(": '" + label + "'"));
}

// ---------- sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v237-'));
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
let portBerikut = 32337 + Math.floor(Math.random() * 300);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v237-rahasia-sandbox' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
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


console.log('== Sandbox v2.37 ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Admin', admin.ok);
  const tahun = new Date().getFullYear();

  // User uji: PK pemilik Litmas, PK lain, pegawai operator.
  async function buatUser(username, nama, peran, nip) {
    const r = await api(sv.base, admin.cookie, 'POST', '/api/users',
      { username, password: 'uji12345', nama, peran,
        jabatan_fungsional: peran === 'PK' ? 'PK_MUDA' : undefined, nip });
    return r.json && r.json.id;
  }
  const pkId = await buatUser('pk_surat237', 'PK Surat Uji', 'PK', '199001012020012370');
  const pkLainId = await buatUser('pk_lain237', 'PK Lain Uji', 'PK', '199001012020012371');
  const opId = await buatUser('op_surat237', 'Operator Surat Uji', 'PK', '199001012020012372');
  cek('user uji dibuat', !!(pkId && pkLainId && opId));
  const pk = await login(sv.base, 'pk_surat237', 'uji12345');
  const pkLain = await login(sv.base, 'pk_lain237', 'uji12345');
  const op = await login(sv.base, 'op_surat237', 'uji12345');

  // Buku surat keluar tertutup selain operator/Admin.
  cek('PK biasa: buku surat keluar 403',
    (await api(sv.base, pk.cookie, 'GET', '/api/surat-keluar')).status === 403);
  const kepala = await login(sv.base, 'kepala', 'kepala123');
  cek('Kepala: buku surat keluar 403 (operator saja dulu)',
    (await api(sv.base, kepala.cookie, 'GET', '/api/surat-keluar')).status === 403);
  const hakPk = await api(sv.base, pk.cookie, 'GET', '/api/hak-akses/saya');
  cek('hak efektif PK: surat-keluar tertutup, surat-perintah terbuka',
    hakPk.json.modul['surat-keluar'].lihat === false
    && hakPk.json.modul['surat-perintah'].lihat === true
    && hakPk.json.modul['surat-perintah'].buat === true,
    JSON.stringify(hakPk.json.modul['surat-keluar']));

  // Peran tambahan Operator Persuratan membuka buku surat keluar.
  const setOp = await api(sv.base, admin.cookie, 'PUT',
    '/api/users/' + opId + '/peran-tambahan',
    { peran_tambahan: [{ peran: 'OPERATOR_PERSURATAN', seksi: 'UMUM' }] });
  cek('peran tambahan Operator Persuratan diterima + berlabel',
    setOp.ok && setOp.json.peran_tambahan[0].label === 'Operator Persuratan',
    JSON.stringify(setOp.json));
  const bukuOp = await api(sv.base, op.cookie, 'GET', '/api/surat-keluar');
  cek('operator: buku surat keluar terbuka + klasifikasi awal PK.07.01',
    bukuOp.ok && bukuOp.json.jenis.length >= 200
    && bukuOp.json.jenis[0].nama === 'Penelitian Kemasyarakatan'
    && bukuOp.json.jenis[0].kode === 'PK.07.01'
    && bukuOp.json.jenis[0].ber_tahun === 1,
    JSON.stringify(bukuOp.json.jenis));
  const hakOp = await api(sv.base, op.cookie, 'GET', '/api/hak-akses/saya');
  cek('hak efektif operator: surat-keluar lihat/buat/ubah',
    hakOp.json.modul['surat-keluar'].lihat === true
    && hakOp.json.modul['surat-keluar'].buat === true
    && hakOp.json.modul['surat-keluar'].ubah === true
    && hakOp.json.modul.users.lihat === false,
    JSON.stringify(hakOp.json.modul['surat-keluar']));

  // Catat langsung: format + urutan tanpa lompat + batal.
  const catat1 = await api(sv.base, op.cookie, 'POST', '/api/surat-keluar',
    { perihal: 'Surat pembimbingan uji', tujuan: 'Instansi Uji' });
  cek('catat langsung: nomor format WP.10.PAS.8/T/PK.07.01/1/tahun',
    catat1.ok && catat1.json.nomor === 'WP.10.PAS.8/T/PK.07.01/1/' + tahun,
    JSON.stringify(catat1.json));
  const catat2 = await api(sv.base, op.cookie, 'POST', '/api/surat-keluar',
    { klasifikasi: 'PK.07.01', perihal: 'Laporan Litmas uji' });
  cek('urutan lanjut 2 (satu antrean per buku)',
    catat2.json.nomor === 'WP.10.PAS.8/T/PK.07.01/2/' + tahun, catat2.json.nomor);
  const batal = await api(sv.base, op.cookie, 'POST',
    '/api/surat-keluar/' + catat2.json.catatan.id + '/batal', { alasan: 'Salah catat uji' });
  cek('nomor batal tetap tercatat BATAL',
    batal.ok && batal.json.catatan.status === 'BATAL');
  const catat3 = await api(sv.base, op.cookie, 'POST', '/api/surat-keluar',
    { perihal: 'Surat sesudah batal uji' });
  cek('sesudah batal urutan lanjut 3, tidak lompat/tidak pakai ulang',
    catat3.json.nomor === 'WP.10.PAS.8/T/PK.07.01/3/' + tahun, catat3.json.nomor);
  cek('jenis tidak dikenal ditolak',
    (await api(sv.base, op.cookie, 'POST', '/api/surat-keluar',
      { jenis_id: 99999, perihal: 'Uji' })).status === 400);

  // Ambil bersamaan: 10 catat paralel -> urut 4..13 utuh tanpa dobel.
  const paralel = await Promise.all(Array.from({ length: 10 }, (_, i) =>
    api(sv.base, op.cookie, 'POST', '/api/surat-keluar',
      { perihal: 'Surat paralel uji ' + (i + 1) })));
  const urutParalel = paralel.map(r => r.json.catatan && r.json.catatan.urut).sort((a, b) => a - b);
  cek('ambil bersamaan surat keluar: urut 4-13 utuh tanpa dobel/lompat',
    JSON.stringify(urutParalel) === JSON.stringify([4,5,6,7,8,9,10,11,12,13]),
    JSON.stringify(urutParalel));

  // Data Litmas + tugas + sidang diputuskan (langsung di DB sandbox).
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const klienId = Number(db.prepare(`INSERT INTO klien (no_registrasi, nama, kategori, jenis_program)
    VALUES ('0001/DW/I/${tahun}', 'Klien Uji Persuratan', 'Dewasa', 'PB')`).run().lastInsertRowid);
  const litmasId = Number(db.prepare(`INSERT INTO litmas
    (klien_id, no_permintaan, pk_id, status) VALUES (?, '1/Lit.PB/1/I/${tahun}', ?, 'Diproses')`)
    .run(klienId, pkId).lastInsertRowid);
  const tugasId = Number(db.prepare(`INSERT INTO tugas_pk
    (pk_id, klien_id, litmas_id, jenis_tugas, status) VALUES (?,?,?,'Litmas PB','DIPROSES')`)
    .run(pkId, klienId, litmasId).lastInsertRowid);
  const sidangId = Number(db.prepare(`INSERT INTO sidang_tpp (no_sidang, tanggal, status)
    VALUES ('TPP-UJI-237', date('now','localtime'), 'Selesai')`).run().lastInsertRowid);
  db.prepare(`INSERT INTO sidang_klien (sidang_id, litmas_id, klien_id, keputusan)
    VALUES (?,?,?,'Disetujui')`).run(sidangId, litmasId, klienId);
  // Litmas kedua belum diputuskan sidang.
  const litmas2Id = Number(db.prepare(`INSERT INTO litmas
    (klien_id, no_permintaan, pk_id, status) VALUES (?, '2/Lit.PB/1/I/${tahun}', ?, 'Diproses')`)
    .run(klienId, pkId).lastInsertRowid);
  db.prepare(`INSERT INTO tugas_pk (pk_id, klien_id, litmas_id, jenis_tugas, status)
    VALUES (?,?,?,'Litmas PB','DIPROSES')`).run(pkId, klienId, litmas2Id);
  db.close();

  cek('minta nomor sebelum sidang diputuskan ditolak',
    (await api(sv.base, pk.cookie, 'POST', '/api/permintaan-nomor',
      { litmas_id: litmas2Id })).status === 400);
  cek('PK lain minta nomor Litmas bukan tugasnya 403',
    (await api(sv.base, pkLain.cookie, 'POST', '/api/permintaan-nomor',
      { litmas_id: litmasId })).status === 403);
  const minta = await api(sv.base, pk.cookie, 'POST', '/api/permintaan-nomor',
    { litmas_id: litmasId, tugas_id: tugasId });
  cek('PK minta nomor sesudah sidang: MENUNGGU',
    minta.ok && minta.json.permintaan.status === 'MENUNGGU', JSON.stringify(minta.json));
  const mintaLagi = await api(sv.base, pk.cookie, 'POST', '/api/permintaan-nomor',
    { litmas_id: litmasId, tugas_id: tugasId });
  cek('permintaan aktif tidak dobel',
    mintaLagi.ok && mintaLagi.json.sudah_ada === true
    && mintaLagi.json.permintaan.id === minta.json.permintaan.id);
  const badgeOp = await api(sv.base, op.cookie, 'GET', '/api/surat-keluar/badge');
  cek('lencana antrean operator = 1', badgeOp.json.menunggu === 1, JSON.stringify(badgeOp.json));
  const antrean = await api(sv.base, op.cookie, 'GET', '/api/surat-keluar');
  cek('antrean operator memuat permintaan PK',
    antrean.json.antrean.length === 1
    && antrean.json.antrean[0].pk_nama === 'PK Surat Uji',
    JSON.stringify(antrean.json.antrean));
  cek('PK biasa tidak bisa mengeluarkan nomor',
    (await api(sv.base, pkLain.cookie, 'POST',
      '/api/permintaan-nomor/' + minta.json.permintaan.id + '/keluarkan', {})).status === 403);
  const keluar = await api(sv.base, op.cookie, 'POST',
    '/api/permintaan-nomor/' + minta.json.permintaan.id + '/keluarkan', {});
  cek('operator keluarkan nomor: urut lanjut 14 format PK.07.01',
    keluar.ok && keluar.json.nomor === 'WP.10.PAS.8/T/PK.07.01/14/' + tahun,
    JSON.stringify(keluar.json));
  const keluarLagi = await api(sv.base, op.cookie, 'POST',
    '/api/permintaan-nomor/' + minta.json.permintaan.id + '/keluarkan', {});
  cek('keluarkan ulang tidak membakar nomor baru',
    keluarLagi.json.sudah_ada === true && keluarLagi.json.nomor === keluar.json.nomor);
  const notif = await api(sv.base, pk.cookie, 'GET', '/api/notifikasi');
  cek('notifikasi di sistem ke PK berisi nomor',
    notif.json.belum_dibaca === 1
    && notif.json.rows[0].isi.includes('WP.10.PAS.8/T/PK.07.01/14/' + tahun),
    JSON.stringify(notif.json));
  const notifLain = await api(sv.base, pkLain.cookie, 'GET', '/api/notifikasi');
  cek('notifikasi PK lain kosong', notifLain.json.belum_dibaca === 0);
  const tugasPk = await api(sv.base, pk.cookie, 'GET', '/api/tugas');
  const barisTugas = (tugasPk.json.rows || tugasPk.json || [])
    .find(t => t.litmas_id === litmasId);
  cek('nomor menempel di tugas Litmas PK (pengiriman_srikandi)',
    !!barisTugas && barisTugas.pelaksanaan
    && barisTugas.pelaksanaan.pengiriman_srikandi
    && barisTugas.pelaksanaan.pengiriman_srikandi.nomor_surat_keluar === 'WP.10.PAS.8/T/PK.07.01/14/' + tahun
    && barisTugas.pelaksanaan.pengiriman_srikandi.permintaan_nomor.status === 'SELESAI',
    JSON.stringify(barisTugas && barisTugas.pelaksanaan && barisTugas.pelaksanaan.pengiriman_srikandi));

  // Buku Surat Perintah: ambil sendiri, hanya terlihat pemilik.
  const sp1 = await api(sv.base, pk.cookie, 'POST', '/api/surat-perintah',
    { perihal: 'Surat Perintah Litmas uji', litmas_id: litmasId });
  cek('ambil nomor surat perintah: WP.10.PAS.8/PK.07.01/1',
    sp1.ok && sp1.json.nomor === 'WP.10.PAS.8/PK.07.01/1', JSON.stringify(sp1.json));
  const spParalel = await Promise.all([
    api(sv.base, pk.cookie, 'POST', '/api/surat-perintah', { perihal: 'SP paralel A' }),
    api(sv.base, pkLain.cookie, 'POST', '/api/surat-perintah', { perihal: 'SP paralel B' }),
    api(sv.base, op.cookie, 'POST', '/api/surat-perintah', { perihal: 'SP paralel C' }),
    api(sv.base, kepala.cookie, 'POST', '/api/surat-perintah', { perihal: 'SP paralel D' }),
  ]);
  const urutSp = spParalel.map(r => r.json.catatan.urut).sort((a, b) => a - b);
  cek('ambil bersamaan surat perintah beda user: urut 2-5 utuh',
    JSON.stringify(urutSp) === JSON.stringify([2,3,4,5]), JSON.stringify(urutSp));
  const bukuPk = await api(sv.base, pk.cookie, 'GET', '/api/surat-perintah');
  const bukuLain = await api(sv.base, pkLain.cookie, 'GET', '/api/surat-perintah');
  cek('buku surat perintah hanya nomor sendiri',
    bukuPk.json.rows.length === 2
    && bukuPk.json.rows.every(r => String(r.pic_id) === String(pkId))
    && bukuLain.json.rows.length === 1
    && String(bukuLain.json.rows[0].pic_id) === String(pkLainId),
    JSON.stringify([bukuPk.json.rows.length, bukuLain.json.rows.length]));
  cek('batalkan nomor user lain 403',
    (await api(sv.base, pkLain.cookie, 'POST',
      '/api/surat-perintah/' + sp1.json.catatan.id + '/batal', {})).status === 403);
  const spBatal = await api(sv.base, pk.cookie, 'POST',
    '/api/surat-perintah/' + sp1.json.catatan.id + '/batal', { alasan: 'Batal uji' });
  cek('nomor surat perintah batal tetap tercatat',
    spBatal.ok && spBatal.json.catatan.status === 'BATAL');
  const spBerikut = await api(sv.base, pk.cookie, 'POST', '/api/surat-perintah',
    { perihal: 'SP sesudah batal' });
  cek('urutan surat perintah lanjut 6 sesudah batal',
    spBerikut.json.nomor === 'WP.10.PAS.8/PK.07.01/6', spBerikut.json.nomor);

  // Admin membuka buku surat keluar ke Kepala lewat matriks.
  await api(sv.base, admin.cookie, 'PUT', '/api/hak-akses',
    { perubahan: [{ modul: 'surat-keluar', peran: 'KEPALA',
      boleh_lihat: 1, boleh_buat: 0, boleh_ubah: 0, boleh_hapus: 0 }] });
  cek('Admin membuka lihat buku surat keluar ke Kepala lewat matriks',
    (await api(sv.base, kepala.cookie, 'GET', '/api/surat-keluar')).ok);
  cek('Kepala tetap tidak bisa catat (buat tertutup)',
    (await api(sv.base, kepala.cookie, 'POST', '/api/surat-keluar',
      { perihal: 'Uji kepala' })).status === 403);

  // Fondasi jenis surat: operator menambah jenis baru tanpa ubah
  // kode; urutan per jenis+buku sendiri, tidak lompat.
  cek('PK biasa tambah jenis surat 403',
    (await api(sv.base, pk.cookie, 'POST', '/api/jenis-surat',
      { buku: 'KELUAR', nama: 'Pengawasan', kode: 'PK.07.04', ber_tahun: 1 })).status === 403);
  // PK.07.04 Pengawasan sudah ter-seed dari klasifikasi PDF.
  const cariPengawasan = await api(sv.base, op.cookie, 'GET', '/api/jenis-surat?q=PK.07.04');
  const jenisPengawasan = { json: { jenis: cariPengawasan.json.keluar
    .find(j => j.kode === 'PK.07.04') } };
  cek('klasifikasi Pengawasan PK.07.04 ter-seed dari PDF',
    !!jenisPengawasan.json.jenis, JSON.stringify(cariPengawasan.json).slice(0, 200));
  const catatPengawasan = await api(sv.base, op.cookie, 'POST', '/api/surat-keluar',
    { jenis_id: jenisPengawasan.json.jenis.id, perihal: 'Surat pengawasan uji' });
  cek('jenis baru urutan sendiri mulai 1: WP.10.PAS.8/T/PK.07.04/1/tahun',
    catatPengawasan.json.nomor === 'WP.10.PAS.8/T/PK.07.04/1/' + tahun
    && /Pengawasan/.test(catatPengawasan.json.catatan.jenis_nama),
    JSON.stringify(catatPengawasan.json));
  // v2.39: PK.07.03 buku PERINTAH sudah ter-seed dari klasifikasi PDF.
  const cariPanggil = await api(sv.base, op.cookie, 'GET', '/api/jenis-surat?q=PK.07.03');
  const jenisPanggil = { ok: true, json: { jenis: cariPanggil.json.perintah
    .find(j => j.kode === 'PK.07.03') } };
  const spPanggil = await api(sv.base, pk.cookie, 'POST', '/api/surat-perintah',
    { jenis_id: jenisPanggil.json.jenis.id, perihal: 'Pemanggilan klien uji' });
  cek('jenis PK.07.03 perintah ter-seed; urutan sendiri tanpa tahun',
    jenisPanggil.ok && !!jenisPanggil.json.jenis
    && jenisPanggil.json.jenis.ber_tahun === 0
    && spPanggil.json.nomor === 'WP.10.PAS.8/PK.07.03/1',
    JSON.stringify(spPanggil.json));
  cek('kode klasifikasi salah bentuk ditolak',
    (await api(sv.base, op.cookie, 'POST', '/api/jenis-surat',
      { buku: 'KELUAR', nama: 'Aneh', kode: 'XYZ', ber_tahun: 1 })).status === 400);
  await api(sv.base, op.cookie, 'PUT',
    '/api/jenis-surat/' + jenisPengawasan.json.jenis.id, { aktif: 0 });
  cek('jenis nonaktif tidak bisa dipakai catat',
    (await api(sv.base, op.cookie, 'POST', '/api/surat-keluar',
      { jenis_id: jenisPengawasan.json.jenis.id, perihal: 'Uji nonaktif' })).status === 400);

  // Audit persuratan tanpa perihal/tujuan.
  // --- Klasifikasi PDF: semua bidang, bisa dicari ---
  const semuaJenis = await api(sv.base, op.cookie, 'GET', '/api/jenis-surat');
  cek('klasifikasi: seluruh daftar PDF termuat (>=200 surat keluar)',
    semuaJenis.ok && semuaJenis.json.keluar.length >= 200,
    String(semuaJenis.json.keluar.length));
  const cariKeu = await api(sv.base, op.cookie, 'GET', '/api/jenis-surat?q=keuangan');
  cek('klasifikasi: cari "keuangan" menemukan KU',
    cariKeu.json.keluar.length > 0 && cariKeu.json.keluar.every(j => /keuangan/i.test((j.bidang || '') + j.nama)));
  const cariPeg = await api(sv.base, op.cookie, 'GET', '/api/jenis-surat?q=kepegawaian');
  cek('klasifikasi: cari "kepegawaian" menemukan SA',
    cariPeg.json.keluar.length > 0 && cariPeg.json.keluar.some(j => j.kode.startsWith('SA.')));
  const cariUmum = await api(sv.base, op.cookie, 'GET', '/api/jenis-surat?q=UM.01');
  cek('klasifikasi: cari kode UM.01 menemukan umum',
    cariUmum.json.keluar.length > 0 && cariUmum.json.keluar.every(j => j.kode.startsWith('UM.01')));
  const ku = cariKeu.json.keluar.find(j => j.kode === 'KU.01.02');
  const catatKu = await api(sv.base, op.cookie, 'POST', '/api/surat-keluar',
    { jenis_id: ku.id, perihal: 'UJI KEUANGAN', tujuan: 'UJI', tanggal_surat: tahun + '-01-15' });
  cek('klasifikasi: nomor surat keluar memakai kode terpilih KU.01.02',
    catatKu.ok && catatKu.json.nomor === 'WP.10.PAS.8/B/KU.01.02/1/' + tahun,
    catatKu.json.nomor);

  const audit = await api(sv.base, admin.cookie, 'GET', '/api/audit-log?modul=Persuratan');
  const teksAudit = JSON.stringify(audit.json);
  cek('audit Persuratan ada, tanpa perihal',
    teksAudit.includes('Persuratan') && !teksAudit.includes('Surat pembimbingan uji')
    && !teksAudit.includes('Instansi Uji'),
    teksAudit.slice(0, 400));
} finally {
  await sv.berhenti();
}
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
