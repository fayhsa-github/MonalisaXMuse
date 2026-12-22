// Uji v2.74 — Dokumen asesmen terpisah per instrumen (Fayhsa
// 22 Des 2026: "Dokumen asesmennya dibuat terpisah aja").
// Dokumen gabungan "Dokumen A4" (instrumen=semua) hilang dari
// riwayat Profil 360, form asesmen, dan sesudah simpan; yang
// ada empat dokumen sendiri: RRI, Kebutuhan Kriminogenik,
// ISPN, Lembar Persetujuan — masing-masing pratinjau HTML A4 +
// Cetak + Unduh PDF (pola v2.72). Endpoint menolak jujur
// instrumen=semua/tanpa instrumen. Data samaran, sandbox kosong.
// Jalankan: node tools/test-v274.mjs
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
const pdfLib = readFileSync('lib/pdf-asesmen-v272.js', 'utf8');

console.log('== Sintaks + versi + definisi ==');
cek('node --check server.js + app.js',
  nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION v2.80', app.includes("const APP_VERSION = 'v2.86';"));
cek('definisi v2.74 di arsip sesudah v2.73 + aturan hidup dokumen terpisah',
  arsip.indexOf('## Definisi v2.74') > arsip.indexOf('## Definisi v2.73')
  && agents.includes('Dokumen asesmen terpisah per instrumen (v2.74'));
cek('tidak ada tombol dokumen gabungan di permukaan asesmen',
  !app.includes('semua|🖨 Dokumen A4')
  && !app.includes("'semua', '📄 Dokumen A4'")
  && !app.includes("instrumen=semua"));
cek('satu helper empat dokumen terpisah dipakai riwayat + form + sesudah simpan',
  app.includes('function tombolDokumenAsesmenTerpisahV274')
  && (app.match(/tombolDokumenAsesmenTerpisahV274\(/g) || []).length === 4
  && app.includes("['rri', 'RRI'], ['kriminogenik', 'Kriminogenik']")
  && app.includes("['ispn', 'ISPN'], ['persetujuan', 'Lembar Persetujuan']"));
cek('server: model dokumen tanpa cabang gabungan + endpoint menolak instrumen=semua',
  !srv.includes("instrumen === 'semua'")
  && srv.includes('Dokumen asesmen dibuat terpisah per instrumen')
  && srv.includes("['rri', 'kriminogenik', 'ispn', 'persetujuan'].includes(instrumen)"));
cek('logo Kemenimipas kop diperbesar: pratinjau 104px, PDF 84pt',
  srv.includes('.kop-logo{width:104px;height:104px')
  && pdfLib.includes('const logoLebar = kop.logo ? 84 : 0;'));
cek('login tidak disentuh blok v2.74',
  !srv.slice(srv.indexOf('// v2.74 dokumen asesmen terpisah'),
    srv.indexOf("app.all('/api/*'")).includes('loginView'));

// ---------- server sandbox (database kosong terpisah) ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v274-'));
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
let portBerikut = 32740 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v274-rahasia-sandbox' };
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

console.log('== Sandbox v2.74 ==');
const PNG_TTD = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMgAAAA8CAYAAAAjW/WRAAAACXBIWXMAAAPoAAAD6AG1e1JrAAABpElEQVR4nO3XsVFEQRDEUIKYYDvijYMEwKEokPEMJaAe7b/7uNsDB25gXzr4IEYcbmDfOhCIQARyAnEEHoL3Ewe+IA7H43ECcQQegucL4gg8BPe7DvzEEpWoTiCOwEPwfEEcgYfg/MRyBB6C91cO/AdxbB6cE4gj8BA8XxBH4CE4P7EcgYfg+Q/iCDwE9/8O/EkPjIBlHQgkMAKWdSCQwAhY1oFAAiNgWQcCCYyAZR0IJDAClnUgkMAIWNaBQAIjYFkHAgmMgGUdCCQwAhY1oFAAiNgWQcCCYyAZR0IJDAClnUgkMAIWNaBQAIjYFkHAgmMgGUdCCQwApZ1IJDACFjWgUACI2BZBwIJjIBlHQgkMAKWdSCQwAhY1oFAAiNgWQcCCYyAZR0IJDAClnUgkMAIWNaBQAIjYFkHAgmMgGUdCCQwAhY1oFAAiNgWQcCCYyAZR0IJDAClnUgkMAIWNaBQAIjYFkHAgmMgGUdCCQwApZ1IJDACFjWgUACI2BZBwIJjIBlHQgkMAKWdSCQwAhY1oFAAiNgWQcCCYyAZR0IJDAClnUgkMAIWNaBQAIjYFkHn0JsbWrxrxv6AAAAAElFTkSuQmCC';
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  for (const [username, nama, nip] of [['pk_dok274', 'PK Dok 274', '199001012020012741'],
      ['pk_lain274', 'PK Lain 274', '199001012020012742']]) {
    await api(sv.base, admin.cookie, 'POST', '/api/users',
      { username, password: 'uji12345', nama, peran: 'PK', seksi: 'BKD', nip,
        jabatan_fungsional: 'PK_MUDA' });
  }
  const pk = await login(sv.base, 'pk_dok274', 'uji12345');
  const pkLain = await login(sv.base, 'pk_lain274', 'uji12345');
  cek('login Admin + PK', admin.ok && pk.ok && pkLain.ok);

  const dbUji = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const klienId = Number(dbUji.prepare(`INSERT INTO klien
    (no_registrasi,nama,tgl_lahir,jenis_kelamin,kategori,jenis_program,pasal,asal,pk_id,status)
    VALUES ('0001/DW/XII/2026','Klien Uji Dokumen','1990-01-01','L','Dewasa','CB','Pasal Uji','Lapas Uji',?,'Aktif')`)
    .run(pk.id).lastInsertRowid);
  const kedId = Number(dbUji.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,pk_id,status)
    VALUES (?,'PASCA_AJUDIKASI','Litmas CB','CB','2026-12-01',?,'Aktif')`)
    .run(klienId, pk.id).lastInsertRowid);
  dbUji.close();

  const simpan = await api(sv.base, pk.cookie, 'POST',
    `/api/klien/${klienId}/asesmen`, {
      kedudukan_id: kedId, tgl_pelaksanaan: '2026-12-22',
      tujuan: 'Perencanaan program re-integrasi CB',
      jawaban: { rriA: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
      ttd_klien_data_url: PNG_TTD,
    });
  cek('asesmen tersimpan untuk diuji dokumennya', simpan.ok, simpan.status);
  const id = simpan.json.asesmen.id;

  // 1) Empat dokumen terpisah: pratinjau HTML A4 masing-masing
  //    lengkap berdiri sendiri, hanya instrumen itu saja.
  const judul = {
    rri: 'INSTRUMEN PENILAIAN RISIKO RESIDIVISME INDONESIA (RRI)',
    kriminogenik: 'INSTRUMEN ASESMEN KEBUTUHAN KRIMINOGENIK',
    ispn: 'PENORMAAN INSTRUMEN SCREENING PENEMPATAN NARAPIDANA (ISPN)',
    persetujuan: 'LEMBAR PERSETUJUAN (INFORMED CONSENT)',
  };
  for (const ins of Object.keys(judul)) {
    const dok = await api(sv.base, pk.cookie, 'GET',
      `/api/asesmen/${id}/dokumen?instrumen=${ins}`);
    const lain = Object.entries(judul)
      .filter(([k]) => k !== ins).map(([, v]) => v);
    cek(`pratinjau ${ins}: kop lengkap sendiri (logo + bertingkat) + RAHASIA + identitas/Litmas CB + hanya instrumen itu`,
      dok.ok && dok.teks.includes('class="kop-logo"')
      && dok.teks.includes('KEMENTERIAN IMIGRASI DAN PEMASYARAKATAN REPUBLIK INDONESIA')
      && dok.teks.includes('DIREKTORAT JENDERAL PEMASYARAKATAN')
      && dok.teks.includes('KANTOR WILAYAH DAERAH KHUSUS JAKARTA')
      && dok.teks.includes('BALAI PEMASYARAKATAN KELAS I JAKARTA BARAT')
      && dok.teks.includes('Jalan Palmerah Barat V No. 12')
      && dok.teks.includes('R A H A S I A')
      && dok.teks.includes('Klien Uji Dokumen')
      && dok.teks.includes('Litmas CB')
      && dok.teks.includes(judul[ins])
      && lain.every(v => !dok.teks.includes(v)),
      dok.status);
  }
  const dokPersetujuan = await api(sv.base, pk.cookie, 'GET',
    `/api/asesmen/${id}/dokumen?instrumen=persetujuan`);
  cek('lembar persetujuan memuat tanda tangan klien di posisinya',
    dokPersetujuan.ok && dokPersetujuan.teks.includes(PNG_TTD.slice(0, 60)));
  const dokIspn = await api(sv.base, pk.cookie, 'GET',
    `/api/asesmen/${id}/dokumen?instrumen=ispn`);
  cek('dokumen ISPN memuat nilai final contoh kosong 36,86',
    dokIspn.ok && dokIspn.teks.includes('36,86'));

  // 2) Empat PDF terpisah sungguhan, nama berkas per instrumen.
  for (const ins of Object.keys(judul)) {
    const r = await fetch(sv.base
      + `/api/asesmen/${id}/dokumen?instrumen=${ins}&format=pdf`,
      { headers: { Cookie: pk.cookie } });
    const buf = Buffer.from(await r.arrayBuffer());
    cek(`PDF ${ins}: %PDF + application/pdf + nama asesmen-${ins}-${id}.pdf`,
      r.ok && buf.subarray(0, 4).toString() === '%PDF'
      && String(r.headers.get('content-type') || '').includes('application/pdf')
      && String(r.headers.get('content-disposition') || '')
        .includes(`asesmen-${ins}-${id}.pdf`)
      && buf.length > 1000,
      r.status + ' ' + buf.length);
  }

  // 3) Pintu gabungan ditutup di server.
  const semuaPreview = await api(sv.base, pk.cookie, 'GET',
    `/api/asesmen/${id}/dokumen?instrumen=semua`);
  const semuaPdf = await api(sv.base, pk.cookie, 'GET',
    `/api/asesmen/${id}/dokumen?instrumen=semua&format=pdf`);
  const tanpaInstrumen = await api(sv.base, pk.cookie, 'GET',
    `/api/asesmen/${id}/dokumen`);
  const instrumenNgawur = await api(sv.base, pk.cookie, 'GET',
    `/api/asesmen/${id}/dokumen?instrumen=gabungan`);
  cek('instrumen=semua / tanpa instrumen / tidak dikenal ditolak 400 jujur',
    semuaPreview.status === 400 && semuaPdf.status === 400
    && tanpaInstrumen.status === 400 && instrumenNgawur.status === 400
    && String(semuaPreview.json && semuaPreview.json.error || '')
      .includes('terpisah per instrumen'),
    [semuaPreview.status, semuaPdf.status, tanpaInstrumen.status,
      instrumenNgawur.status].join(','));

  // 4) Hak akses tidak berubah: PK bukan caseload tetap 403,
  //    termasuk meminta dokumen gabungan.
  const lainRri = await api(sv.base, pkLain.cookie, 'GET',
    `/api/asesmen/${id}/dokumen?instrumen=rri`);
  const lainSemua = await api(sv.base, pkLain.cookie, 'GET',
    `/api/asesmen/${id}/dokumen?instrumen=semua`);
  cek('PK bukan caseload ditolak 403 dokumen terpisah maupun gabungan',
    lainRri.status === 403 && lainSemua.status === 403,
    [lainRri.status, lainSemua.status].join(','));
} finally {
  await sv.berhenti();
}
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
