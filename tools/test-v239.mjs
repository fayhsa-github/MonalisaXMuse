// Uji v2.39 — Klasifikasi Surat Perintah lengkap (keluhan Fayhsa
// jenis/klasifikasi Surat Perintah kok cuma satu): seluruh 230
// klasifikasi ter-seed ke buku PERINTAH, bisa dicari
// keuangan/kepegawaian/umum, nomor klasifikasi lain format benar
// TANPA tahun urut tanpa lompat, bawaan + draft sprint Litmas
// tetap PK.07.01, privasi pemilik tetap, seed idempoten restart.
// Jalankan: node tools/test-v239.mjs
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
const refKlas = JSON.parse(readFileSync('db/ref-klasifikasi-surat.json', 'utf8'));

console.log('== Sintaks + versi + aturan ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION = v2.41 tepat satu',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.61';"));
cek('definisi v2.39 di arsip sesudah v2.38, sebelum Sebelum push',
  arsip.indexOf('## Definisi v2.39') > arsip.indexOf('## Definisi v2.38')
  && arsip.indexOf('## Definisi v2.39') < arsip.indexOf('## Sebelum push'));
cek('aturan hidup AGENTS: klasifikasi perintah lengkap v2.39',
  agents.includes('TIDAK cuma') && agents.includes('(v2.39, keluhan Fayhsa)')
  && agents.includes('WP.10.PAS.8/<kode klasifikasi>/XXX'));
cek('referensi klasifikasi 387 kode', refKlas.length === 387, String(refKlas.length));
cek('server seed klasifikasi ke buku PERINTAH tanpa tahun',
  srv.includes("seedJenis('PERINTAH', nama, k.kode, 0, k.bidang || null, k.grup || null)")
  && srv.includes("UPDATE jenis_surat SET ber_tahun=0 WHERE buku='PERINTAH'"));
cek('UI kotak cari klasifikasi surat perintah',
  app.includes('id="spJenisCari"')
  && app.includes("persuratanSaringJenis(this.value, 'spJenis')")
  && app.includes('Klasifikasi — cari kode, nama, atau bidang'));

// ---------- sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v239-'));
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
let portBerikut = 32339 + Math.floor(Math.random() * 300);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v239-rahasia-sandbox' };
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

console.log('== Sandbox v2.39 ==');
const dir = buatSandbox();
let sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Admin', admin.ok);
  const tahun = new Date().getFullYear();

  async function buatUser(username, nama, nip) {
    const r = await api(sv.base, admin.cookie, 'POST', '/api/users',
      { username, password: 'uji12345', nama, peran: 'PK',
        jabatan_fungsional: 'PK_MUDA', nip });
    return r.json && r.json.id;
  }
  const pkId = await buatUser('pk_surat239', 'PK Surat Uji 239', '199001012020012390');
  const pkLainId = await buatUser('pk_lain239', 'PK Lain Uji 239', '199001012020012391');
  cek('user uji dibuat', !!(pkId && pkLainId));
  const pk = await login(sv.base, 'pk_surat239', 'uji12345');
  const pkLain = await login(sv.base, 'pk_lain239', 'uji12345');

  // Klasifikasi perintah lengkap, bawaan pertama, semua tanpa tahun.
  const buku = await api(sv.base, pk.cookie, 'GET', '/api/surat-perintah');
  cek('klasifikasi perintah >=200 termuat di buku surat perintah',
    buku.ok && buku.json.jenis.length >= 200, String(buku.json.jenis.length));
  cek('bawaan pertama tetap PK.07.01 Penelitian Kemasyarakatan tanpa tahun',
    buku.json.jenis[0].nama === 'Penelitian Kemasyarakatan'
    && buku.json.jenis[0].kode === 'PK.07.01'
    && buku.json.jenis[0].ber_tahun === 0,
    JSON.stringify(buku.json.jenis[0]));
  cek('semua klasifikasi perintah tanpa tahun',
    buku.json.jenis.every(j => j.ber_tahun === 0));
  cek('kode klasifikasi perintah tidak dobel',
    new Set(buku.json.jenis.map(j => j.kode)).size === buku.json.jenis.length);

  // Bisa dicari: keuangan / kepegawaian / umum (buku perintah).
  const cariKeu = await api(sv.base, pk.cookie, 'GET', '/api/jenis-surat?q=keuangan');
  cek('cari "keuangan" menemukan KU di buku perintah',
    cariKeu.json.perintah.length > 0
    && cariKeu.json.perintah.every(j => /keuangan/i.test((j.bidang || '') + j.nama))
    && cariKeu.json.perintah.some(j => j.kode.startsWith('KU.')),
    JSON.stringify(cariKeu.json.perintah.slice(0, 2)));
  const cariPeg = await api(sv.base, pk.cookie, 'GET', '/api/jenis-surat?q=kepegawaian');
  cek('cari "kepegawaian" menemukan SA di buku perintah',
    cariPeg.json.perintah.length > 0
    && cariPeg.json.perintah.some(j => j.kode.startsWith('SA.')));
  const cariUmum = await api(sv.base, pk.cookie, 'GET', '/api/jenis-surat?q=UM.01');
  cek('cari kode UM.01 menemukan umum di buku perintah',
    cariUmum.json.perintah.length > 0
    && cariUmum.json.perintah.every(j => j.kode.startsWith('UM.01')));

  // Ambil nomor klasifikasi lain: format benar tanpa tahun, urut
  // per klasifikasi tidak lompat walau beda user + sesudah batal.
  const ku = cariKeu.json.perintah.find(j => j.kode === 'KU.01.02');
  cek('klasifikasi KU.01.02 ada di buku perintah', !!ku);
  const spKu1 = await api(sv.base, pk.cookie, 'POST', '/api/surat-perintah',
    { jenis_id: ku.id, perihal: 'Surat perintah keuangan uji' });
  cek('nomor klasifikasi lain: WP.10.PAS.8/KU.01.02/1 tanpa tahun',
    spKu1.ok && spKu1.json.nomor === 'WP.10.PAS.8/KU.01.02/1'
    && !spKu1.json.nomor.endsWith('/' + tahun),
    JSON.stringify(spKu1.json));
  const spKu2 = await api(sv.base, pkLain.cookie, 'POST', '/api/surat-perintah',
    { jenis_id: ku.id, perihal: 'Surat perintah keuangan user lain' });
  cek('urutan klasifikasi sama lanjut 2 lintas user',
    spKu2.json.nomor === 'WP.10.PAS.8/KU.01.02/2', spKu2.json.nomor);
  const batalKu = await api(sv.base, pk.cookie, 'POST',
    '/api/surat-perintah/' + spKu1.json.catatan.id + '/batal', { alasan: 'Batal uji 239' });
  cek('nomor klasifikasi lain batal tetap tercatat',
    batalKu.ok && batalKu.json.catatan.status === 'BATAL');
  const spKu3 = await api(sv.base, pk.cookie, 'POST', '/api/surat-perintah',
    { jenis_id: ku.id, perihal: 'Surat perintah keuangan sesudah batal' });
  cek('sesudah batal urutan lanjut 3, tidak lompat/tidak pakai ulang',
    spKu3.json.nomor === 'WP.10.PAS.8/KU.01.02/3', spKu3.json.nomor);

  // Bawaan tanpa pilihan tetap PK.07.01 urutan sendiri.
  const spBawaan = await api(sv.base, pk.cookie, 'POST', '/api/surat-perintah',
    { perihal: 'Surat perintah bawaan uji' });
  cek('tanpa pilihan klasifikasi: bawaan PK.07.01/1',
    spBawaan.json.nomor === 'WP.10.PAS.8/PK.07.01/1', spBawaan.json.nomor);

  // Privasi pemilik tetap: tiap user hanya nomornya sendiri.
  const bukuPk = await api(sv.base, pk.cookie, 'GET', '/api/surat-perintah');
  const bukuLain = await api(sv.base, pkLain.cookie, 'GET', '/api/surat-perintah');
  cek('buku surat perintah hanya nomor sendiri',
    bukuPk.json.rows.length === 3
    && bukuPk.json.rows.every(r => String(r.pic_id) === String(pkId))
    && bukuLain.json.rows.length === 1
    && String(bukuLain.json.rows[0].pic_id) === String(pkLainId),
    JSON.stringify([bukuPk.json.rows.length, bukuLain.json.rows.length]));
  cek('batalkan nomor user lain 403',
    (await api(sv.base, pkLain.cookie, 'POST',
      '/api/surat-perintah/' + spKu3.json.catatan.id + '/batal', {})).status === 403);

  // Draft sprint Litmas tetap PK.07.01: nomor klasifikasi lain
  // tertaut Litmas tidak mengisi draft, nomor PK.07.01 mengisi.
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const klienId = Number(db.prepare(`INSERT INTO klien (no_registrasi, nama, kategori, jenis_program)
    VALUES ('0001/DW/I/${tahun}', 'Klien Uji 239', 'Dewasa', 'PB')`).run().lastInsertRowid);
  const litmasId = Number(db.prepare(`INSERT INTO litmas
    (klien_id, no_permintaan, pk_id, status) VALUES (?, '1/Lit.PB/1/I/${tahun}', ?, 'Diproses')`)
    .run(klienId, pkId).lastInsertRowid);
  const tugasId = Number(db.prepare(`INSERT INTO tugas_pk
    (pk_id, klien_id, litmas_id, jenis_tugas, status) VALUES (?,?,?,'Litmas PB','DIPROSES')`)
    .run(pkId, klienId, litmasId).lastInsertRowid);
  db.prepare(`INSERT INTO surat_perintah (litmas_id, tugas_id, klien_id, pk_id, nomor)
    VALUES (?,?,?,?, 'WP.10.PAS.8/PK.07.01/…..')`).run(litmasId, tugasId, klienId, pkId);
  db.close();
  const spKuLitmas = await api(sv.base, pk.cookie, 'POST', '/api/surat-perintah',
    { jenis_id: ku.id, perihal: 'SP keuangan tertaut Litmas uji', litmas_id: litmasId });
  cek('nomor klasifikasi lain tertaut Litmas tercatat urut 4',
    spKuLitmas.json.nomor === 'WP.10.PAS.8/KU.01.02/4', spKuLitmas.json.nomor);
  const db2 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'), { readOnly: true });
  const draftSesudahKu = db2.prepare('SELECT nomor FROM surat_perintah WHERE litmas_id=?')
    .get(litmasId).nomor;
  db2.close();
  cek('draft sprint Litmas tidak diisi nomor klasifikasi lain',
    draftSesudahKu === 'WP.10.PAS.8/PK.07.01/…..', draftSesudahKu);
  const spPkLitmas = await api(sv.base, pk.cookie, 'POST', '/api/surat-perintah',
    { perihal: 'SP Litmas uji', litmas_id: litmasId });
  const db3 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'), { readOnly: true });
  const draftSesudahPk = db3.prepare('SELECT nomor FROM surat_perintah WHERE litmas_id=?')
    .get(litmasId).nomor;
  db3.close();
  cek('draft sprint Litmas diisi nomor PK.07.01',
    spPkLitmas.json.nomor === 'WP.10.PAS.8/PK.07.01/2'
    && draftSesudahPk === 'WP.10.PAS.8/PK.07.01/2',
    draftSesudahPk);

  // Kelola Jenis kedua buku: jenis PERINTAH baru selalu tanpa tahun.
  const jenisBaru = await api(sv.base, admin.cookie, 'POST', '/api/jenis-surat',
    { buku: 'PERINTAH', nama: 'Pemanggilan Klien Khusus Uji', kode: 'UM.99.01', ber_tahun: 1 });
  cek('Admin tambah jenis perintah: tersimpan tanpa tahun walau form ber-tahun',
    jenisBaru.ok && jenisBaru.json.jenis.ber_tahun === 0,
    JSON.stringify(jenisBaru.json));
  const spBaru = await api(sv.base, pk.cookie, 'POST', '/api/surat-perintah',
    { jenis_id: jenisBaru.json.jenis.id, perihal: 'Pemanggilan khusus uji' });
  cek('nomor jenis perintah baru tanpa tahun',
    spBaru.json.nomor === 'WP.10.PAS.8/UM.99.01/1', spBaru.json.nomor);
  const semuaJenis = await api(sv.base, admin.cookie, 'GET', '/api/jenis-surat');
  cek('Kelola Jenis mencakup kedua buku (>=200 tiap buku)',
    semuaJenis.json.keluar.length >= 200 && semuaJenis.json.perintah.length >= 200,
    JSON.stringify([semuaJenis.json.keluar.length, semuaJenis.json.perintah.length]));
  const jumlahPerintah = semuaJenis.json.perintah.length;

  // Restart server yang sama: seed idempoten, tidak menduplikat,
  // urutan klasifikasi lanjut.
  await sv.berhenti();
  sv = await jalankanServer(dir);
  const pk2 = await login(sv.base, 'pk_surat239', 'uji12345');
  const buku2 = await api(sv.base, pk2.cookie, 'GET', '/api/surat-perintah');
  cek('restart: klasifikasi perintah tidak dobel (seed idempoten)',
    buku2.json.jenis.length === jumlahPerintah,
    JSON.stringify([buku2.json.jenis.length, jumlahPerintah]));
  const ku2 = buku2.json.jenis.find(j => j.kode === 'KU.01.02');
  const spKu5 = await api(sv.base, pk2.cookie, 'POST', '/api/surat-perintah',
    { jenis_id: ku2.id, perihal: 'SP keuangan sesudah restart' });
  cek('restart: urutan klasifikasi lanjut 5',
    spKu5.json.nomor === 'WP.10.PAS.8/KU.01.02/5', spKu5.json.nomor);
} finally {
  await sv.berhenti();
}
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
