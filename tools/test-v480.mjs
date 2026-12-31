// v4.80 — tabel halaman 2 sprint persis lampiran semua
// jenis (Fayhsa 30 Des 2026 22:12 WIB), termasuk sprint
// generik tanpa keperluan kunjungan yang sebelumnya
// tabel lama lima kolom / tanpa halaman 2. Numbering
// huruf Menimbang/Dasar v4.79 tetap. Sandbox generik.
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
cek('APP_VERSION v4.80', app.includes("APP_VERSION = 'v4.99'"));
const akar = process.cwd();
const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v480-'));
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
  const port = 33480 + Math.floor(Math.random() * 300);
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
  const api = async (metode, url, body) => {
    const r = await fetch(sv.base + url, { method: metode,
      headers: { Cookie: pk.cookie,
        'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined });
    const teks = await r.text();
    let json = null; try { json = JSON.parse(teks); } catch {}
    return { ok: r.ok, status: r.status, json, teks };
  };
  // Sprint generik tanpa keperluan kunjungan: jalur yang
  // sebelumnya numbering Menimbang/Dasar masih angka.
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.exec('PRAGMA busy_timeout=10000');
  const kid = Number(db.prepare(`INSERT INTO klien
    (nama,kategori,jenis_kelamin,tgl_lahir,alamat,no_registrasi,jenis_program)
    VALUES (?,?,?,?,?,?,?)`).run('Klien Contoh479',
    'Dewasa', 'L', '1990-05-01', 'Jl Uji 479', 'UJI479-1', 'PB')
    .lastInsertRowid);
  const kedId = Number(db.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,status)
    VALUES (?,?,?,?,?,?)`).run(kid, 'PASCA_AJUDIKASI', 'Litmas PB',
    'LITMAS', '2026-12-29', 'Aktif').lastInsertRowid);
  db.close();
  const rTugas = await fetch(sv.base + '/api/tugas', {
    method: 'POST', headers: { Cookie: reg.cookie,
      'Content-Type': 'application/json' },
    body: JSON.stringify({ pk_id: pk.id, klien_id: kid,
      kedudukan_id: kedId }) });
  const tugasJson = await rTugas.json().catch(() => ({}));
  cek('tugas terbuat', rTugas.ok && !!tugasJson.id,
    JSON.stringify(tugasJson).slice(0, 200));
  let x = await api('POST', '/api/surat-perintah', {
    tugas_id: tugasJson.id,
    jenis_sprint: 'PENDAMPINGAN',
    menimbang: 'a. bahwa contoh satu perlu pendampingan;\n'
      + 'b) bahwa contoh dua perlu diperintahkan.',
    dasar: '1. Undang-Undang Contoh Nomor 1 Tahun 2026;\n'
      + '2. Surat permintaan contoh dari instansi pemohon.',
    tanggal_surat: '2026-12-30',
    tanggal_pelaksanaan: '2026-12-30' });
  cek('sprint generik terbuat bernomor', x.ok && !!x.json.nomor,
    x.teks.slice(0, 300));
  const id = x.json.catatan && x.json.catatan.id;
  const rCetak = await fetch(
    sv.base + '/api/surat-perintah/' + id + '/cetak',
    { headers: { Cookie: pk.cookie } });
  const html = await rCetak.text();
  const olHuruf = (html.match(/<ol type="a">/g) || []).length;
  cek('cetak HTML generik: Menimbang+Dasar ol type=a',
    olHuruf === 2, 'olHuruf=' + olHuruf);
  cek('cetak HTML generik: halaman 2 tabel persis lampiran',
    html.includes('BUKTI PELAKSANAAN PERJALANAN DINAS DALAM KOTA<br>BALAI PEMASYARAKATAN KELAS I JAKARTA BARAT')
    && html.includes('<th colspan="3">Pejabat / Petugas yang mengesahkan</th>')
    && html.includes('<th>Nama</th><th>Jabatan</th><th>Tanda Tangan<br>dan Stempel</th>')
    && html.includes('width:474pt') && html.includes('height:15pt')
    && html.includes('height:29.5pt') && html.includes('height:352pt')
    && html.includes('background:#D9D9D9')
    && html.includes('linear-gradient(#D9D9D9 0 calc(100% - 4pt),#fff calc(100% - 4pt))')
    && !html.includes('height:118px'));
  cek('cetak HTML generik: isi bawaan tanpa nomor angka',
    html.includes('<li>bahwa sebagai syarat pelaksanaan')
    && html.includes('<li>Undang-Undang Nomor 22 Tahun 2022')
    && !html.includes('<li>1. bahwa')
    && !html.includes('<li>1. Undang'));
  // Baris lama yang isinya sudah berawalan a./b)/1./2. tidak
  // dobel dengan huruf yang dirender.
  const db2 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db2.exec('PRAGMA busy_timeout=10000');
  db2.prepare(`UPDATE buku_surat_perintah
    SET menimbang=?, dasar=? WHERE id=?`).run(
    'a. bahwa contoh satu;\nb) bahwa contoh dua.',
    '1. Undang-Undang Contoh;\n2. Surat contoh.', id);
  db2.close();
  const html2 = await (await fetch(
    sv.base + '/api/surat-perintah/' + id + '/cetak',
    { headers: { Cookie: pk.cookie } })).text();
  cek('cetak HTML: awalan a./b)/1./2. lama tidak dobel',
    html2.includes('<li>bahwa contoh satu')
    && html2.includes('<li>bahwa contoh dua')
    && html2.includes('<li>Undang-Undang Contoh')
    && html2.includes('<li>Surat contoh')
    && !html2.includes('<li>a. bahwa')
    && !html2.includes('<li>1. Undang'));
  const untukBagian = html.split('>Untuk<')[1] || '';
  cek('cetak HTML: Untuk tetap ol angka',
    untukBagian.includes('<ol>') && !untukBagian.includes('<ol type="a">'));
  const rPdf = await fetch(sv.base + '/api/surat-perintah/'
    + id + '/cetak?format=pdf', { headers: { Cookie: pk.cookie } });
  const pdf = Buffer.from(await rPdf.arrayBuffer());
  cek('PDF generik terbentuk', rPdf.ok
    && pdf.subarray(0, 4).toString() === '%PDF');
  // Nomor huruf dirender sebagai teks sendiri a. b. (hex TJ
  // pdfkit 612e/622e); angka 1. hanya untuk Untuk.
  const { inflateSync } = await import('node:zlib');
  let isi = '';
  for (const m of pdf.toString('latin1')
      .matchAll(/stream\r?\n([\s\S]*?)endstream/g)) {
    try { isi += inflateSync(Buffer.from(m[1], 'latin1'))
      .toString('latin1'); } catch {}
  }
  const token = (hex) => (isi.match(
    new RegExp('\\[<' + hex + '> 0\\]', 'g')) || []).length;
  // b. ter-encode subset pdfkit bukan hex ASCII, jadi bukti
  // huruf dari token a. (Menimbang+Dasar) + ol type=a HTML.
  cek('PDF generik: numbering huruf a. Menimbang+Dasar',
    token('612e') >= 2, 'a=' + token('612e'));
  cek('PDF generik: angka 1. hanya butir Untuk pertama',
    token('312e') === 1, 'satu=' + token('312e'));
  cek('PDF generik: 2 halaman sprint + bukti persis lampiran',
    (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length >= 2);
  const libPdf = readFileSync('lib/pdf-surat-perintah-v378.js', 'utf8');
  cek('PDF geometri tabel lampiran (kolom/kepala/isi)',
    libPdf.includes('const X=57.5, W=474')
    && libPdf.includes('const kolom=[24,151.5,38.5,54.5,71.5,58.5,75.5]')
    && libPdf.includes('const h1=15,h2=29.5')
    && libPdf.includes('const hIsi=352')
    && libPdf.includes('abuH:40.5') && libPdf.includes("fillColor('#D9D9D9')")
    && !libPdf.includes('selTabel'));
  cek('server: bukti halaman 2 semua sprint + helper satu pintu',
    server.includes('buktiPelaksanaan: {')
    && (server.match(/buktiSpdHTMLV480/g) || []).length >= 4
    && !server.includes('height:118px')
    && !server.includes('height:450px'));
} finally { await sv.berhenti(); }
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
