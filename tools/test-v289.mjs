// Uji v2.89 — Profil Klien 360 user friendly & professional
// (Fayhsa 22 Des 2026): kepala foto/nama/keterangan menonjol,
// tab berikon + hitungan, garis bagian/tabel/tombol konsisten,
// responsif HP/tablet/desktop, gelap/terang. Hanya presentasi.
// Data samaran, sandbox database kosong terpisah.
// Jalankan: node tools/test-v289.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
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
const css = readFileSync('public/style.css', 'utf8');
const index = readFileSync('public/index.html', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const profil = app.slice(app.indexOf('function renderProfile()'),
  app.indexOf('// v1.38 — data penjamin tahap Litmas'));
const blokCss = css.slice(css.indexOf('/* ---------- v2.89'));

console.log('== Sintaks + versi + definisi ==');
cek('node --check app/server', nodeCheck('public/app.js') && nodeCheck('server.js'));
cek('APP_VERSION v2.89', app.includes("const APP_VERSION = 'v2.89';"));
cek('definisi v2.89 sesudah v2.88 + aturan hidup',
  arsip.indexOf('## Definisi v2.89') > arsip.indexOf('## Definisi v2.88')
  && agents.includes('Profil Klien 360 user friendly & professional (v2.89'));

console.log('== Kepala profil menonjol, data sama ==');
cek('kartu kepala + foto besar + nama + eyebrow',
  profil.includes('p360-kartu-kepala') && profil.includes('p360-foto-wrap')
  && profil.includes("avatarKlienHTML(k, 'lg')") && profil.includes('p360-eyebrow')
  && profil.includes('p360-nama') && profil.includes('esc(k.nama)'));
cek('keterangan kunci register/kategori/PK/layanan berjalan',
  profil.includes("'No Registrasi', esc(noRegTampil(k))")
  && profil.includes("'Kategori', esc(k.kategori")
  && profil.includes("'PK Penanggung Jawab', esc(pkNama)")
  && profil.includes('pkJabatan') && profil.includes("'Layanan Berjalan', esc(layananBerjalan)")
  && profil.includes('labelStatusKedudukan(k, x)'));
cek('status/risiko/periode/peringatan lama tetap tampil',
  profil.includes('keaktifanBadge(k)') && profil.includes('risikoBadge(k.asesmen_risiko)')
  && profil.includes('Periode ${fmtTgl(k.tgl_mulai)}')
  && profil.includes('Tidak wajib lapor 3x berturut-turut')
  && profil.includes('residivisBadge(k)') && profil.includes('stepperHTML(k)'));
cek('aksi lama utuh: kembali/foto/alih/cetak/arsip/pulih',
  profil.includes("show('klien', undefined, {kembali:true})")
  && profil.includes('unggahFotoKlien(${k.id}, this)')
  && profil.includes('hapusFotoKlien(${k.id})')
  && profil.includes('openAlihPkKlienModal()')
  && profil.includes('cetakLaporanKlien()')
  && profil.includes("openArsipModal('klien'") && profil.includes("pulihkanArsip('klien'"));

console.log('== Tab + isi semua permukaan ==');
cek('tujuh tab berikon + hitungan + aria',
  ['ringkasan', 'litmas', 'pendampingan', 'jadwal', 'asesmen', 'dokumen', 'timeline']
    .every(t => profil.includes(`['${t}',`))
  && profil.includes('p360-tabs') && profil.includes('role="tablist"')
  && profil.includes('aria-selected=') && profil.includes('p360-tab-ikon')
  && profil.includes('p360-tab-hitung') && profil.includes('hitungTab'));
cek('isi tab dibungkus p360-isi (semua tab ikut gaya sama)',
  profil.includes('id="tabBody" class="p360-isi"')
  && app.includes('ringkasan-grid') && app.includes('asesmen-tabel-wrap')
  && app.includes('kedudukanSectionHTML(k)') && app.includes('penjaminSectionHTML(k)'));

console.log('== CSS Profil 360 ==');
cek('foto 116px berbingkai emas + nama 31px + keterangan 4 kolom',
  blokCss.includes('.p360-kepala .avatar.lg{width:116px;height:116px')
  && blokCss.includes('border:3px solid var(--gold)')
  && blokCss.includes('.p360-nama{') && blokCss.includes('font-size:var(--fs-34)')
  && blokCss.includes('.p360-keterangan{display:grid;grid-template-columns:repeat(4,'));
cek('tab aktif navy aksen emas + tombol mudah diketuk',
  blokCss.includes('.p360-tabs button.active{color:#fff;background:var(--navy)')
  && blokCss.includes('box-shadow:inset 0 -3px 0 var(--gold)')
  && blokCss.includes('.p360-aksi-utama button{min-height:44px')
  && blokCss.includes('.p360-tabs button{') && blokCss.includes('min-height:44px'));
cek('garis bagian/kartu Ringkasan/tabel konsisten',
  blokCss.includes('.p360-isi .divider{')
  && blokCss.includes('.p360-isi .ringkas-seksi .kv dt')
  && blokCss.includes('border-bottom:1px dashed var(--line-2)')
  && blokCss.includes('.p360-isi th{') && blokCss.includes('.p360-isi td{')
  && blokCss.includes('.p360-isi tbody tr:nth-child(even)')
  && blokCss.includes('.p360-isi .table-wrap{'));
cek('responsif tablet/HP + gelap + cetak terang',
  blokCss.includes('@media(max-width:1100px)')
  && blokCss.includes('@media(max-width:860px)')
  && blokCss.includes('@media(max-width:640px)')
  && blokCss.includes('@media(max-width:420px)')
  && blokCss.includes('html[data-tema="gelap"] .p360-tabs button.active')
  && blokCss.includes('@media print{') && blokCss.includes('.p360-kartu-kepala{background:#fff!important'));
cek('gaya dilingkupi p360, login tidak disentuh',
  blokCss.length > 4000 && !index.includes('p360-')
  && !profil.includes('formLogin') && !profil.includes('auth-v8'));

// ---------- server sandbox (database kosong terpisah) ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v289-'));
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
let portBerikut = 32950 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v289-rahasia-sandbox-saja' };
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

console.log('== Sandbox v2.89 ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const root = await fetch(sv.base + '/');
  cek('halaman awal terlayani', root.ok, root.status);
  const appJs = await (await fetch(sv.base + '/app.js')).text();
  const styleCss = await (await fetch(sv.base + '/style.css')).text();
  cek('app.js terlayani v2.89 + struktur p360',
    appJs.includes("const APP_VERSION = 'v2.89';")
    && appJs.includes('p360-kartu-kepala') && appJs.includes('p360-keterangan'));
  cek('style.css terlayani blok p360 responsif',
    styleCss.includes('.p360-kepala .avatar.lg{width:116px')
    && styleCss.includes('@media(max-width:640px)'));
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Admin sandbox', admin.ok, admin.status);
  await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'pk_profil289', password: 'uji12345', nama: 'PK Profil 289',
      peran: 'PK', seksi: 'BKD', nip: '199001012020012891',
      jabatan_fungsional: 'PK_MUDA' });
  const pk = await login(sv.base, 'pk_profil289', 'uji12345');
  cek('login PK sandbox', pk.ok, pk.status);
  const dbUji = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const klienId = Number(dbUji.prepare(`INSERT INTO klien
    (no_registrasi,nama,tgl_lahir,jenis_kelamin,kategori,jenis_program,pasal,asal,pk_id,status,alamat,no_hp)
    VALUES ('0001/DW/XII/2026','Klien Uji Profil','1990-01-01','L','Dewasa','CB','Pasal Uji','Lapas Uji',?,'Aktif','Alamat Uji','6281200000289')`)
    .run(pk.id).lastInsertRowid);
  dbUji.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,pk_id,status)
    VALUES (?,'PASCA_AJUDIKASI','Litmas CB','CB','2026-12-01',?,'Aktif')`)
    .run(klienId, pk.id);
  dbUji.close();
  const prof = await api(sv.base, pk.cookie, 'GET', `/api/klien/${klienId}`);
  cek('API profil utuh: nama/register/kategori/PK/kedudukan/alamat/HP',
    prof.ok && prof.json.nama === 'Klien Uji Profil'
    && prof.json.no_registrasi === '0001/DW/XII/2026'
    && prof.json.kategori === 'Dewasa'
    && (prof.json.pk_nama === 'PK Profil 289'
      || (prof.json.pk_penanggung_jawab
        && prof.json.pk_penanggung_jawab.nama === 'PK Profil 289'))
    && Array.isArray(prof.json.kedudukan) && prof.json.kedudukan.length === 1
    && prof.json.alamat === 'Alamat Uji' && prof.json.no_hp === '6281200000289',
    prof.status);
  const asesmen = await api(sv.base, pk.cookie, 'GET', `/api/klien/${klienId}/asesmen`);
  cek('tab Asesmen tetap terlayani', asesmen.ok && Array.isArray(asesmen.json.daftar),
    asesmen.status);
} finally {
  await sv.berhenti();
}

console.log(`\nHasil v2.89: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
