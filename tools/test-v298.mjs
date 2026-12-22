// Uji v2.98 — Cetak Laporan Klien Profil 360 rapi A4
// (Fayhsa 22 Des 2026 21:55 WIB: "Kita rapihin ini yuk" +
// PDF cetakan lama: kepala/kaki peramban + URL ikut, kop
// tanpa logo, tabel sempit, judul yatim, catatan dobel,
// "Pasal No." menggantung). Pratinjau HTML A4 + Unduh PDF
// sungguhan sesaat pola v2.72, satu model dokumen server,
// hak akses sama membuka Profil 360. Data samaran, sandbox
// database kosong terpisah.
// Jalankan: node tools/test-v298.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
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
const server = readFileSync('server.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const lib = readFileSync('lib/pdf-laporan-klien-v298.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

console.log('== Sintaks + versi + definisi ==');
cek('node --check app/server/lib',
  nodeCheck('public/app.js') && nodeCheck('server.js')
  && nodeCheck('lib/pdf-laporan-klien-v298.js'));
cek('APP_VERSION v2.98', app.includes("const APP_VERSION = 'v2.98';"));
cek('definisi v2.98 sesudah v2.97 + aturan hidup',
  arsip.indexOf('## Definisi v2.98') > arsip.indexOf('## Definisi v2.97')
  && agents.includes('Cetak Laporan Klien rapi A4 + PDF sungguhan (v2.98'));

console.log('== Satu model dokumen: pratinjau HTML + PDF sesaat ==');
cek('endpoint laporan-klien satu pintu model server',
  server.includes("app.get('/api/klien/:id/laporan-klien'")
  && server.includes('function laporanKlienModelV298(k, user)')
  && server.includes('laporanKlienHTMLV298(model)')
  && server.includes('pdfLaporanKlienV298.buatPdfLaporanKlienV298(model)'));
cek('hak akses sama membuka Profil 360 (getKlienFor)',
  /laporan-klien'[\s\S]{0,200}getKlienFor\(req\.user, req\.params\.id\)/.test(server));
cek('tombol Cetak membuka pratinjau + Unduh PDF, bukan dialog peramban lama',
  app.includes("const url = '/api/klien/' + k.id + '/laporan-klien';")
  && app.includes("{ unduhUrl: url + '?format=pdf', cetak: true }")
  && !app.includes('print-kop'));
cek('kop logo Kemenimipas asli + garis kop navy-emas',
  server.includes('asesmenLogoBufferV272()')
  && server.includes('Logo Kementerian Imigrasi dan Pemasyarakatan')
  && lib.includes("doc.strokeColor(EMAS)"));
cek('kepala foto/nama/badge/grid keterangan, info tidak dobel',
  server.includes("['No Registrasi', noRegTampilServer(d)")
  && server.includes("['PK Penanggung Jawab'")
  && server.includes("['Layanan Berjalan', layananBerjalan]")
  && !server.includes("['Nama', bersih(d.nama)]"));
cek('label satu lebar konsisten 168 HTML + PDF',
  server.includes('table.kv td.label{width:168px')
  && lib.includes('const LEBAR_LABEL = 168;'));
cek('judul bagian tidak yatim (ruang isi pertama dipastikan)',
  lib.includes('pastikanRuang(24 + (ruangBerikut || 30))')
  && server.includes('h3{') && server.includes('break-after:avoid'));
cek('catatan kaki satu saja + kaki halaman buatan aplikasi',
  (server.match(/rekap administratif dari MONALISA/g) || []).length === 1
  && lib.includes('Halaman ${i + 1} dari ${rentang.count}')
  && lib.includes('bufferPages: true'));
cek('"Pasal No." menggantung dibersihkan',
  server.includes("/^(no\\.?|nomor|-)$/i.test(p)"));
cek('keterangan turunan diringkas sekali jadi catatan awal',
  server.includes('catatanAwal: catatanJadwal')
  && server.includes('Jadwal turunan wajib lapor bulanan '));
cek('catatan kaki generik cetakDokumenHTML tidak dobel lagi',
  app.includes('const sudahAdaCatatan = /rekap administratif|Dicetak dari MONALISA/'));
cek('sisa model.rapatV284 hanya di dokumen asesmen sah',
  (server.match(/model\.rapatV284/g) || []).length === 2);
cek('login tidak disentuh (Username/NIP tetap)',
  app.includes('Username / NIP')
  || readFileSync('public/index.html', 'utf8').includes('Username / NIP'));
cek('CSS print label konsisten + judul tidak yatim',
  css.includes('v2.98 — Cetak Laporan Klien rapi')
  && css.includes('td:first-child{width:168px'));

// ---------- PDF lib langsung (model samaran) ----------
console.log('== PDF lib langsung (model samaran, banyak baris) ==');
const requireCjs = createRequire(import.meta.url);
const libModul = requireCjs(path.join(akar, 'lib', 'pdf-laporan-klien-v298.js'));
const logo = existsSync('public/logo-kemenimipas.png')
  ? readFileSync('public/logo-kemenimipas.png') : null;
const modelSamaran = {
  judul: 'Laporan Klien — Klien Samaran Uji',
  kop: { logo, baris: [
    { teks: 'KEMENTERIAN IMIGRASI DAN PEMASYARAKATAN REPUBLIK INDONESIA', bold: true, ukuran: 10.5 },
    { teks: 'BALAI PEMASYARAKATAN KELAS I JAKARTA BARAT', bold: true, ukuran: 12.5 },
  ] },
  kepala: { foto: null, inisial: 'KS', nama: 'Klien Samaran Uji',
    badge: ['Aktif Bimbingan', 'Risiko Rendah'],
    keterangan: [['No Registrasi', '0001/DW/XII/2026'], ['Kategori', 'Dewasa'],
      ['PK Penanggung Jawab', 'PK Samaran\nPembimbing Kemasyarakatan Ahli Muda'],
      ['Layanan Berjalan', 'PB — Pembebasan Bersyarat']] },
  bagian: [
    { judul: 'Identitas', jenis: 'kv', rows: [['Agama', 'Islam'], ['Alamat', 'Alamat Samaran']] },
    { judul: 'Litmas — Penelitian Kemasyarakatan (30)', jenis: 'tabel',
      header: ['No. Permintaan', 'Jenis', 'Pemohon', 'Permintaan', 'Tenggat', 'Status', 'Rekomendasi'],
      lebar: [1.55, 1.7, 1.65, 1.05, 1.05, 1.05, 1.25],
      rows: Array.from({ length: 30 }, (_, i) => [
        `${i + 1}/Lit.PB/01/XII/2026`, 'Pembebasan Bersyarat (PB)',
        'Lapas Samaran', '1 Desember 2026', '10 Desember 2026', 'Selesai', '—']) },
    { judul: 'Jadwal (1)', jenis: 'tabel',
      header: ['Jenis', 'Tanggal', 'Status', 'Keterangan'],
      lebar: [1.35, 1.25, 1.05, 3.4],
      catatanAwal: 'Jadwal turunan wajib lapor bulanan berjangkar tanggal register 1 Desember 2026.',
      rows: [['Wajib Lapor', '1 Januari 2027', 'Terjadwal', 'Turunan']] },
  ],
  catatanKaki: 'Dokumen ini rekap administratif dari MONALISA.',
  kaki: { kiri: 'Dicetak dari MONALISA • 22 Desember 2026' },
};
const pdfSamaran = await libModul.buatPdfLaporanKlienV298(modelSamaran);
const halamanSamaran = (pdfSamaran.toString('latin1')
  .match(/\/Type\s*\/Page[^s]/g) || []).length;
cek('PDF sungguhan %PDF + ukuran wajar + banyak halaman tanpa halaman kosong kaki',
  pdfSamaran.subarray(0, 4).toString() === '%PDF'
  && pdfSamaran.length > 8000
  && halamanSamaran >= 2 && halamanSamaran <= 3,
  `${pdfSamaran.length} ${halamanSamaran} halaman`);

// ---------- server sandbox (database kosong terpisah) ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v298-'));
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
let portBerikut = 34550 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v298-rahasia-sandbox' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_MODEL_BACKGROUND; delete env.MONALISA_PDFKIT_NONAKTIF;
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
  return { ok: r.ok, status: r.status, json, teks,
    tipe: r.headers.get('content-type') || '',
    disposisi: r.headers.get('content-disposition') || '' };
}

console.log('== Sandbox v2.98 ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const appJs = await (await fetch(sv.base + '/app.js')).text();
  cek('app.js terlayani v2.98 + pratinjau laporan klien',
    appJs.includes("const APP_VERSION = 'v2.98';")
    && appJs.includes('/laporan-klien'));
  const tanpaLogin = await fetch(sv.base + '/api/klien/1/laporan-klien');
  cek('laporan klien tanpa login ditolak 401', tanpaLogin.status === 401, tanpaLogin.status);
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Admin sandbox', admin.ok, admin.status);
  await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'pk_laporan298', password: 'uji12345', nama: 'PK Laporan 298',
      peran: 'PK', seksi: 'BKD', nip: '199001012020012981',
      jabatan_fungsional: 'PK_MUDA' });
  await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'pk_lain298', password: 'uji12345', nama: 'PK Lain 298',
      peran: 'PK', seksi: 'BKD', nip: '199001012020012982',
      jabatan_fungsional: 'PK_MUDA' });
  const pk = await login(sv.base, 'pk_laporan298', 'uji12345');
  const pkLain = await login(sv.base, 'pk_lain298', 'uji12345');
  cek('login PK pemilik + PK lain sandbox', pk.ok && pkLain.ok,
    `${pk.status}/${pkLain.status}`);
  const dbUji = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const klienId = Number(dbUji.prepare(`INSERT INTO klien
    (no_registrasi,nama,nik,tempat_lahir,tgl_lahir,jenis_kelamin,kategori,
     agama,pekerjaan,pendidikan_terakhir,jenis_program,pasal,uu,asal,
     lama_pidana,instansi_penahan,tgl_mulai,tgl_akhir,pk_id,status,
     asesmen_risiko,alamat,no_hp)
    VALUES ('0001/DW/XII/2026','Klien Samaran Laporan','3200000000000298',
     'Kota Samaran','1990-01-01','L','Dewasa','Islam','Wiraswasta','Lulus SMA',
     'PB','No.','UU Samaran','Lapas Samaran','5 Tahun 6 Bulan','Lapas Samaran',
     '2026-09-23','2027-04-24',?,'Aktif','Rendah','Jl. Samaran No. 5','6281200000298')`)
    .run(pk.id).lastInsertRowid);
  dbUji.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,tgl_akhir,pk_id,status)
    VALUES (?,'PASCA_AJUDIKASI','PB','PB','2026-09-23','2027-04-24',?,'Aktif')`)
    .run(klienId, pk.id);
  dbUji.prepare(`INSERT INTO penjamin
    (klien_id,nama,hubungan,tempat_lahir,tgl_lahir,alamat,kelurahan,kecamatan,
     no_telp,surat_pernyataan_kesanggupan,status)
    VALUES (?,'Penjamin Samaran','Sepupu','Kota Samaran','1974-05-10',
     'Jl. Samaran No. 5','Kelurahan Samaran','Kecamatan Samaran',NULL,1,'Aktif')`)
    .run(klienId);
  dbUji.prepare(`INSERT INTO litmas
    (klien_id,no_permintaan,jenis_litmas,pemohon,tgl_permintaan,deadline,pk_id,status)
    VALUES (?,'71/Lit.PB/06/II/2026','PB','Rutan Samaran','2026-02-01','2026-02-10',?,'Selesai')`)
    .run(klienId, pk.id);
  const ketTurunan = 'Jadwal turunan — berjangkar tanggal register 23 September 2026';
  const insJadwal = dbUji.prepare(`INSERT INTO jadwal
    (klien_id,jenis,tanggal,keterangan,status) VALUES (?,'Wajib Lapor',?,?,'Terjadwal')`);
  insJadwal.run(klienId, '2026-11-23', ketTurunan);
  insJadwal.run(klienId, '2026-12-23', ketTurunan);
  insJadwal.run(klienId, '2027-01-25',
    ketTurunan + '; tanggal asli 23 Januari 2027 jatuh hari libur, digeser ke hari kerja berikutnya');
  dbUji.close();

  const pratinjau = await api(sv.base, pk.cookie, 'GET',
    `/api/klien/${klienId}/laporan-klien`);
  cek('pratinjau HTML A4 kop logo + kepala + bagian rapi',
    pratinjau.ok && pratinjau.tipe.includes('text/html')
    && pratinjau.teks.includes('Logo Kementerian Imigrasi dan Pemasyarakatan')
    && pratinjau.teks.includes('LAPORAN KLIEN')
    && pratinjau.teks.includes('Klien Samaran Laporan')
    && pratinjau.teks.includes('PK Penanggung Jawab')
    && pratinjau.teks.includes('Litmas — Penelitian Kemasyarakatan (1)')
    && pratinjau.teks.includes('@page{size:A4'),
    pratinjau.status);
  cek('tanpa URL/kepala peramban + catatan kaki sekali',
    !/https?:\/\//.test(pratinjau.teks.replace(/data:image\/png;base64,[A-Za-z0-9+/=]+/g, ''))
    && (pratinjau.teks.match(/rekap administratif/g) || []).length === 1
    && !pratinjau.teks.includes('1 of '));
  cek('"Pasal No." tidak menggantung, UU tetap tampil',
    !pratinjau.teks.includes('Pasal No.') && pratinjau.teks.includes('UU Samaran'));
  cek('keterangan turunan diringkas sekali, geseran tetap per baris',
    (pratinjau.teks.match(/berjangkar tanggal register/g) || []).length === 1
    && pratinjau.teks.includes('Tanggal asli 23 Januari 2027 jatuh hari libur')
    && pratinjau.teks.includes('Belum ada nomor'));
  const pdfRes = await fetch(sv.base + `/api/klien/${klienId}/laporan-klien?format=pdf`,
    { headers: { Cookie: pk.cookie } });
  const pdfBuf = Buffer.from(await pdfRes.arrayBuffer());
  cek('unduh PDF sungguhan sesaat + nama berkas rapi',
    pdfRes.ok && (pdfRes.headers.get('content-type') || '').includes('application/pdf')
    && pdfBuf.subarray(0, 4).toString() === '%PDF' && pdfBuf.length > 5000
    && (pdfRes.headers.get('content-disposition') || '').includes('laporan-klien-'),
    `${pdfRes.status} ${pdfBuf.length}`);
  const pkLainRes = await api(sv.base, pkLain.cookie, 'GET',
    `/api/klien/${klienId}/laporan-klien`);
  cek('PK bukan caseload ditolak 403 (hak sama Profil 360)',
    pkLainRes.status === 403, pkLainRes.status);
  const adminRes = await api(sv.base, admin.cookie, 'GET',
    `/api/klien/${klienId}/laporan-klien`);
  cek('Admin TU boleh membuka laporan klien', adminRes.ok, adminRes.status);
  const tidakAda = await api(sv.base, admin.cookie, 'GET',
    '/api/klien/999999/laporan-klien');
  cek('klien tidak ada 404 jujur', tidakAda.status === 404, tidakAda.status);
} finally {
  await sv.berhenti();
}

console.log(`\nHasil v2.98: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
