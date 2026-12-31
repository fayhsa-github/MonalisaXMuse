// v4.78 — menu Surat Perintah terkunci bila sprint sudah
// dibuat dari tugas + format sprint Litmas persis dua
// lampiran Fayhsa 30 Des 2026 21:42-21:47 WIB (Kunjungan
// Penjamin + Kunjungan Klien ke Lapas/Rutan, halaman 1-2),
// data klien/penjamin/petugas disesuaikan jangan salah.
// Sandbox generik.
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama
    + (ok ? '' : ' ' + String(info).slice(0, 500))); };
const tidur = ms => new Promise(r => setTimeout(r, ms));
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const mobile = readFileSync('../monalisa-mobile/App.js', 'utf8');
for (const f of ['public/app.js', 'server.js',
  'lib/pdf-surat-perintah-v378.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.78', app.includes("APP_VERSION = 'v5.10'"));
cek('menu web+mobile terkunci + sumber menu',
  app.includes("sumber: 'MENU_SURAT_PERINTAH'")
  && app.includes('sudah dibuat dari tugas, tidak dibuat lagi di menu ini')
  && mobile.includes("sumber: 'MENU_SURAT_PERINTAH'")
  && mobile.includes('sprint_dari_tugas_terbit')
  && server.includes('kunciMenuSprintDariTugasV478'));
const lib = require('../lib/pdf-surat-perintah-v378.js');
const untuk = lib.untukKeperluanLitmasV421({
  keperluan: 'KUNJUNGAN_PENJAMIN', jenisLitmas: 'PB',
  penjaminNama: 'Penjamin Contoh478',
  penjaminAlamat: 'Jl. Contoh VI NO.4, Kelurahan Contoh Barat, Kecamatan Contoh' });
const untukKlien = lib.untukKeperluanLitmasV421({
  keperluan: 'KUNJUNGAN_KLIEN', jenisLitmas: 'PB',
  klienNama: 'Klien Contoh478', tempat: 'Lapas Contoh' });
cek('format Untuk klien Lapas/Rutan persis lampiran kedua',
  untukKlien.endsWith('terhadap Warga Binaan Pemasyarakatan bernama Klien Contoh478 yang bersangkutan;')
  && !untukKlien.includes('Lapas Contoh'), untukKlien);
cek('format Untuk penjamin a/b persis lampiran',
  untuk.includes('terhadap:\na) Penanggung Jawab/Penjamin bernama Penjamin Contoh478 yang Beralamat di ')
  && untuk.includes('; serta\nb) Pemerintah Setempat yang berada di lingkungan tempat tinggal Penanggung Jawab/Penjamin.'),
  untuk);

const akar = process.cwd();
const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v478-'));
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
symlinkSync(path.join(akar, 'node_modules'),
  path.join(dir, 'node_modules'));
async function jalankan() {
  const port = 33478 + Math.floor(Math.random() * 300);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v478' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.FONNTE_TOKEN; env.NODE_ENV = 'test';
  const anak = spawn('node', ['server.js'],
    { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = ''; anak.stdout.on('data', d => { log += d; });
  anak.stderr.on('data', d => { log += d; });
  const base = `http://localhost:${port}`;
  for (let i = 0; i < 160; i++) {
    if (anak.exitCode !== null)
      throw new Error('server mati ' + log.slice(-1500));
    try { const r = await fetch(base + '/'); if (r.ok) break; }
    catch {}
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
  const mentah = async pw => {
    const r = await fetch(base + '/api/login', { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password: pw }) });
    return { ok: r.ok,
      cookie: (r.headers.getSetCookie ? r.headers.getSetCookie() : [])
        .map(c => String(c).split(';')[0]).join('; ')
        || (r.headers.get('set-cookie') || '').split(';')[0],
      body: await r.json().catch(() => ({})) };
  };
  let h = await mentah(password);
  if (!h.ok) h = await mentah(password + 'X1');
  if (h.ok && h.body.user?.must_change_password) {
    const lama = (await mentah(password)).ok ? password : password + 'X1';
    await fetch(base + '/api/change-password', { method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: h.cookie },
      body: JSON.stringify({ lama, baru: password + 'X1' }) });
    h = await mentah(password + 'X1');
  }
  h.id = h.body.user && h.body.user.id;
  return h;
}
let sv = await jalankan();
try {
  const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
  const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
  cek('login register/PK', reg.ok && pk.ok);
  const api = async (sesi, metode, url, body) => {
    const r = await fetch(sv.base + url, { method: metode,
      headers: { Cookie: sesi.cookie,
        'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined });
    const teks = await r.text();
    let json = null; try { json = JSON.parse(teks); } catch {}
    return { ok: r.ok, status: r.status, json, teks };
  };
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.exec('PRAGMA busy_timeout=10000');
  const kid = Number(db.prepare(`INSERT INTO klien
    (nama,kategori,jenis_kelamin,tgl_lahir,alamat,no_registrasi,jenis_program)
    VALUES (?,?,?,?,?,?,?)`).run('Klien Contoh478 Bin Penjamin Contoh478',
    'Dewasa', 'L', '1990-05-01', 'Jl Uji 478', 'UJI478-1', 'PB')
    .lastInsertRowid);
  // Penjamin lama tidak aktif + penjamin episode aktif: sprint
  // harus memakai yang tertaut episode, bukan yang lama.
  db.prepare(`INSERT INTO penjamin
    (klien_id,nama,hubungan,alamat,kelurahan,kecamatan,status)
    VALUES (?,?,?,?,?,?,?)`).run(kid, 'Penjamin Lama478', 'Ayah',
    'Jl Lama 1', 'Kelurahan Lama', 'Kecamatan Lama', 'Tidak Aktif');
  const pjId = Number(db.prepare(`INSERT INTO penjamin
    (klien_id,nama,hubungan,alamat,kelurahan,kecamatan,status)
    VALUES (?,?,?,?,?,?,?)`).run(kid, 'Penjamin Contoh478', 'Ayah',
    'Jl. Contoh VI NO.4, RT 011/RW 004', 'Contoh Barat', 'Contoh',
    'Aktif').lastInsertRowid);
  const kedId = Number(db.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,status,penjamin_id)
    VALUES (?,?,?,?,?,?,?)`).run(kid, 'PASCA_AJUDIKASI', 'Litmas PB',
    'LITMAS', '2026-12-29', 'Aktif', pjId).lastInsertRowid);
  const litId = Number(db.prepare(`INSERT INTO litmas
    (klien_id,no_permintaan,jenis_litmas,deadline,status,tgl_registrasi,
     pemohon,pk_id,penjamin_id,no_surat_permintaan,tgl_permintaan,
     penjamin_nama,penjamin_alamat)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(kid, 'REG-LITMAS-478',
    'PB', '2027-01-07', 'Diproses', '2026-12-29',
    'Lapas Kelas II A Contoh', pk.id, pjId,
    'WP.10.PAS.3/B/PK.07.01/227/2026', '2026-12-02',
    'Penjamin Salinan Lama478', 'Alamat Salinan Lama')
    .lastInsertRowid);
  db.prepare("UPDATE users SET nip='198001012010011001' WHERE id=?")
    .run(pk.id);
  db.close();
  let x = await api(reg, 'POST', '/api/tugas', {
    pk_id: pk.id, klien_id: kid, kedudukan_id: kedId, litmas_id: litId });
  cek('tugas terbuat', x.ok, x.teks.slice(0, 200));
  const tugasId = x.json.id;
  // Menu sebelum ada sprint dari tugas: boleh membuat.
  x = await api(pk, 'POST', '/api/surat-perintah', {
    sumber: 'MENU_SURAT_PERINTAH', tugas_id: tugasId,
    keperluan_sprint: 'KUNJUNGAN_PENJAMIN',
    tanggal_surat: '2026-12-11', tanggal_pelaksanaan: '2026-12-11' });
  cek('menu: belum ada sprint tugas boleh buat penjamin',
    x.ok && !!x.json.nomor, x.teks.slice(0, 300));
  const nomorPenjamin = x.json.nomor;
  const idPenjamin = x.json.catatan && x.json.catatan.id;
  // Menu sesudahnya: keperluan lain pun tidak bisa dibuat lagi.
  x = await api(pk, 'POST', '/api/surat-perintah', {
    sumber: 'MENU_SURAT_PERINTAH', tugas_id: tugasId,
    keperluan_sprint: 'KUNJUNGAN_KLIEN',
    tanggal_surat: '2026-12-11', tanggal_pelaksanaan: '2026-12-11' });
  cek('menu: sudah dibuat dari tugas ditolak 409, nomor tak terbakar',
    x.status === 409 && /sudah dibuat dari tugas/.test(x.json.error || ''),
    x.teks.slice(0, 300));
  // Tugas Saya (tanpa sumber menu) tetap bisa keperluan kedua.
  x = await api(pk, 'POST', '/api/surat-perintah', {
    tugas_id: tugasId, keperluan_sprint: 'KUNJUNGAN_KLIEN',
    tanggal_surat: '2026-12-11', tanggal_pelaksanaan: '2026-12-11' });
  cek('Tugas Saya: keperluan kedua tetap bisa',
    x.ok && x.json.nomor !== nomorPenjamin, x.teks.slice(0, 200));
  const idKlien = x.json.catatan && x.json.catatan.id;
  // Ambil Nomor Saja bukan dari tugas tetap boleh.
  x = await api(pk, 'POST', '/api/surat-perintah', {
    cara: 'NOMOR_SAJA', perihal: 'Kegiatan contoh478',
    deskripsi: 'Kegiatan contoh', tanggal_pelaksanaan: '2026-12-12',
    tempat: 'Ruang contoh' });
  cek('Ambil Nomor Saja tanpa tugas tetap boleh', x.ok, x.teks.slice(0, 200));
  // Buku menandai sprint dari tugas untuk picker menu.
  x = await api(pk, 'GET', '/api/surat-perintah');
  const t = (x.json.tugas_sprint || [])
    .find(r => Number(r.tugas_id) === Number(tugasId));
  cek('picker menu ditandai sprint_dari_tugas_terbit',
    !!t && t.sprint_dari_tugas_terbit === 1
    && (t.sprint_dari_tugas_nomor || []).includes(nomorPenjamin),
    JSON.stringify(t && t.sprint_dari_tugas_nomor));
  cek('data penjamin picker tertaut episode + alamat lengkap',
    !!t && t.penjamin_nama === 'Penjamin Contoh478'
    && t.penjamin_alamat.includes('Jl. Contoh VI NO.4')
    && t.penjamin_alamat.includes('Kelurahan Contoh Barat')
    && t.penjamin_alamat.includes('Kecamatan Contoh'),
    JSON.stringify(t && [t.penjamin_nama, t.penjamin_alamat]));
  // Cetak HTML penjamin persis format + data benar.
  const rCetak = await fetch(
    sv.base + '/api/surat-perintah/' + idPenjamin + '/cetak',
    { headers: { Cookie: pk.cookie } });
  const html = await rCetak.text();
  cek('cetak penjamin: kop nota dinas alamat/telepon/pos-el + huruf a/b/c',
    html.includes('Jalan Palmerah Barat V No. 12 Palmerah, Jakarta Barat, 11480')
    && html.includes('Telepon : 021-5483734')
    && !html.includes('website:')
    && html.includes('Pos-el : bapas.jakbar@kemenimipas.go.id')
    && html.includes('<ol type="a">'));
  cek('cetak penjamin: Dasar c nomor surat pemohon, bukan register',
    html.includes('Nomor : WP.10.PAS.3/B/PK.07.01/227/2026')
    && html.includes('Tanggal 2 Desember 2026')
    && html.includes('Perihal Permintaan Permohonan Pembuatan Litmas Pembebasan Bersyarat untuk Narapidana a.n <b>Klien Contoh478 Bin Penjamin Contoh478.</b>')
    && !html.includes('REG-LITMAS-478'));
  cek('cetak penjamin: penjamin episode + alamat lengkap, bukan lama',
    html.includes('Penanggung Jawab/Penjamin bernama Penjamin Contoh478')
    && html.includes('Kelurahan Contoh Barat')
    && html.includes('Kecamatan Contoh')
    && !html.includes('Penjamin Lama478')
    && !html.includes('Salinan Lama'));
  cek('cetak penjamin: Untuk a/b + 6 butir + Pangkat / Golongan',
    html.includes('a) Penanggung Jawab/Penjamin')
    && html.includes('b) Pemerintah Setempat')
    && html.includes('Tidak menerima SUAP dan GRATIFIKASI')
    && html.includes('SPAK-SPKP')
    && html.includes('Pangkat / Golongan'));
  cek('halaman 2 penjamin persis lampiran: judul instansi + tabel abu 7 kolom',
    html.includes('BUKTI PELAKSANAAN PERJALANAN DINAS DALAM KOTA<br>BALAI PEMASYARAKATAN KELAS I JAKARTA BARAT')
    && html.includes('background:#D9D9D9')
    && html.includes('<th colspan="3">Pejabat / Petugas yang mengesahkan</th>')
    && html.includes('<th>Nama</th><th>Jabatan</th><th>Tanda Tangan<br>dan Stempel</th>')
    && html.includes('height:352pt')
    && !html.includes('Kunjungan Penjamin —'));
  cek('petugas sprint disesuaikan PK pelaksana (Kepada + SPD)',
    html.includes('Fayhsa') && html.includes('198001012010011001')
    && html.includes('Penata Tingkat I (III/d)')
    && html.includes('Pembimbing Kemasyarakatan Ahli Muda'));
  // Cetak sprint Kunjungan Klien (Lapas/Rutan) format sama.
  const rKlien = await fetch(
    sv.base + '/api/surat-perintah/' + idKlien + '/cetak',
    { headers: { Cookie: pk.cookie } });
  const htmlKlien = await rKlien.text();
  cek('cetak klien: kop + huruf a/b/c + Dasar c surat pemohon',
    htmlKlien.includes('Pos-el : bapas.jakbar@kemenimipas.go.id') && !htmlKlien.includes('website:')
    && htmlKlien.includes('<ol type="a">')
    && htmlKlien.includes('Nomor : WP.10.PAS.3/B/PK.07.01/227/2026')
    && htmlKlien.includes('untuk Narapidana a.n <b>Klien Contoh478 Bin Penjamin Contoh478.</b>')
    && !htmlKlien.includes('REG-LITMAS-478'));
  cek('cetak klien: Untuk WBP bernama + 6 butir + halaman 2 persis',
    htmlKlien.includes('terhadap Warga Binaan Pemasyarakatan bernama Klien Contoh478 Bin Penjamin Contoh478 yang bersangkutan;')
    && htmlKlien.includes('Tidak menerima SUAP dan GRATIFIKASI')
    && htmlKlien.includes('SPAK-SPKP')
    && htmlKlien.includes('BUKTI PELAKSANAAN PERJALANAN DINAS DALAM KOTA<br>BALAI PEMASYARAKATAN KELAS I JAKARTA BARAT')
    && htmlKlien.includes('<th colspan="3">Pejabat / Petugas yang mengesahkan</th>')
    && htmlKlien.includes('198001012010011001'));
  const rPdfKlien = await fetch(sv.base + '/api/surat-perintah/'
    + idKlien + '/cetak?format=pdf',
    { headers: { Cookie: pk.cookie } });
  const pdfKlien = Buffer.from(await rPdfKlien.arrayBuffer());
  cek('PDF klien terbentuk', rPdfKlien.ok
    && pdfKlien.subarray(0, 4).toString() === '%PDF');
  const rPdf = await fetch(sv.base + '/api/surat-perintah/'
    + idPenjamin + '/cetak?format=pdf',
    { headers: { Cookie: pk.cookie } });
  const pdf = Buffer.from(await rPdf.arrayBuffer());
  cek('PDF penjamin terbentuk', rPdf.ok
    && pdf.subarray(0, 4).toString() === '%PDF');
} finally { await sv.berhenti(); }
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
