// Uji v2.78 — Menu Asesmen Manual tanpa klien terdaftar:
// isian manual, PK otomatis, umur otomatis, tabel tersendiri,
// PK pemilik saja, pejabat lihat, dokumen terpisah berkop.
// Data samaran, sandbox kosong.
// Jalankan: node tools/test-v278.mjs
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
const css = readFileSync('public/style.css', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

console.log('== Sintaks + versi + definisi ==');
cek('node --check server/app', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION v2.80', app.includes("const APP_VERSION = 'v2.86';"));
cek('definisi v2.78 di arsip sesudah v2.77 + aturan hidup menu manual',
  arsip.indexOf('## Definisi v2.78') > arsip.indexOf('## Definisi v2.77')
  && agents.includes('Menu Asesmen Manual (v2.78'));
cek('menu + router + matriks asesmen-manual',
  app.includes("['asesmen-manual', 'Asesmen Manual'")
  && app.includes("view === 'asesmen-manual'")
  && app.includes('async function renderAsesmenManual(v)')
  && srv.includes("{ kode: 'asesmen-manual', label: 'Asesmen Manual'")
  && srv.includes("'asesmen-manual': { buat: ['PK'], ubah: ['PK'], hapus: ['PK'] }"));
cek('form manual: identitas manual + PK otomatis + umur otomatis + foto geser/zoom',
  app.includes('async function openAsesmenManualModal(asesmenId)')
  && app.includes("fieldMan('nama', 'Nama lengkap *'")
  && app.includes('Petugas asesmen (otomatis)')
  && app.includes('Jabatan PK (otomatis)')
  && app.includes('function asesmenManualUmurUI()')
  && app.includes('id="asManUmur"')
  && app.includes('function asesmenManualFotoPilih(input)')
  && app.includes('function asesmenManualFotoPasangGeser()')
  && app.includes('id="asManFotoZoom"')
  && css.includes('.as-man-foto-kotak{'));
cek('tab instrumen satu sumber form terdaftar + manual',
  app.includes('function asesmenTabsHTMLV278(def, demo, fieldDemo, k)')
  && (app.match(/asesmenTabsHTMLV278\(def, demo, fieldDemo, k/g) || []).length >= 1
  && app.includes('asesmenTabsHTMLV278(def, demo, fieldDemo, kManual)'));
cek('tabel tersendiri tanpa klien/layanan + audit tanpa identitas',
  srv.includes('CREATE TABLE IF NOT EXISTS asesmen_manual')
  && srv.includes('function migrateV278()')
  && srv.includes("detail = 'Asesmen manual (identitas dan jawaban tidak dicatat)'")
  && srv.includes("return 'Asesmen manual'"));
cek('login tidak disentuh menu manual', !app.slice(app.indexOf('async function renderAsesmenManual')).includes('formLogin'));

// ---------- server sandbox (database kosong terpisah) ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v275-'));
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
let portBerikut = 32750 + Math.floor(Math.random() * 200);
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


console.log('== Sandbox v2.78 ==');
const PNG_TTD = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMgAAAA8CAYAAAAjW/WRAAAACXBIWXMAAAPoAAAD6AG1e1JrAAABpElEQVR4nO3XsVFEQRDEUIKYYDvijYMEwKEokPEMJaAe7b/7uNsDB25gXzr4IEYcbmDfOhCIQARyAnEEHoL3Ewe+IA7H43ECcQQegucL4gg8BPe7DvzEEpWoTiCOwEPwfEEcgYfg/MRyBB6C91cO/AdxbB6cE4gj8BA8XxBH4CE4P7EcgYfg+Q/iCDwE9/8O/EkPjIBlHQgkMAKWdSCQwAhY1oFAAiNgWQcCCYyAZR0IJDAClnUgkMAIWNaBQAIjYFkHAgmMgGUdCCQwAhY1oFAAiNgWQcCCYyAZR0IJDAClnUgkMAIWNaBQAIjYFkHAgmMgGUdCCQwApZ1IJDACFjWgUACI2BZBwIJjIBlHQgkMAKWdSCQwAhY1oFAAiNgWQcCCYyAZR0IJDAClnUgkMAIWNaBQAIjYFkHAgmMgGUdCCQwAhY1oFAAiNgWQcCCYyAZR0IJDAClnUgkMAIWNaBQAIjYFkHAgmMgGUdCCQwApZ1IJDACFjWgUACI2BZBwIJjIBlHQgkMAKWdSCQwAhY1oFAAiNgWQcCCYyAZR0IJDAClnUgkMAIWNaBQAIjYFkHn0JsbWrxrxv6AAAAAElFTkSuQmCC';
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  for (const [username, nama, peran, nip] of [
      ['pk_manual278', 'PK Manual 278', 'PK', '199001012020012781'],
      ['pk_lain278', 'PK Lain 278', 'PK', '199001012020012782'],
      ['kepala278', 'Kepala Uji 278', 'KEPALA', '199001012020012783']]) {
    await api(sv.base, admin.cookie, 'POST', '/api/users',
      { username, password: 'uji12345', nama, peran, seksi: 'BKD', nip,
        jabatan_fungsional: 'PK_MUDA' });
  }
  const pk = await login(sv.base, 'pk_manual278', 'uji12345');
  const pkLain = await login(sv.base, 'pk_lain278', 'uji12345');
  const kepala = await login(sv.base, 'kepala278', 'uji12345');
  cek('login Admin + PK + PK lain + Kepala', admin.ok && pk.ok && pkLain.ok && kepala.ok);

  const awal = await api(sv.base, pk.cookie, 'GET', '/api/asesmen-manual');
  cek('daftar awal kosong + petugas otomatis nama/jenjang',
    awal.ok && awal.json.daftar.length === 0 && awal.json.boleh_isi === true
    && awal.json.petugas.nama === 'PK Manual 278'
    && String(awal.json.petugas.jabatan || '').includes('Muda'), awal.status);

  const tanpaNama = await api(sv.base, pk.cookie, 'POST', '/api/asesmen-manual',
    { identitas: {}, jawaban: {} });
  cek('nama manual wajib', tanpaNama.status === 400, tanpaNama.status);

  const simpan = await api(sv.base, pk.cookie, 'POST', '/api/asesmen-manual', {
    identitas: { nama: 'Subjek Manual Uji', no_registrasi: 'MANUAL-001',
      tempat_lahir: 'Jakarta', tgl_lahir: '1990-01-01', jenis_kelamin: 'L',
      pendidikan_terakhir: 'SLTA/SMA', pekerjaan: 'Wiraswasta',
      tindak_pidana: 'Pasal Uji', lokasi_pidana: 'Rutan Uji', layanan: 'Litmas CB' },
    tgl_pelaksanaan: '2026-12-22', tujuan: 'Penelitian Kemasyarakatan CB',
    lokasi: 'Bapas Uji',
    jawaban: { rriA: [0,0,0,0,0,0,0,0,0,0] },
    foto_data_url: PNG_TTD, ttd_klien_data_url: PNG_TTD,
  });
  const a = simpan.json && simpan.json.asesmen;
  cek('simpan manual sekali jalan: identitas + umur otomatis 36 + foto + ttd + hasil server',
    simpan.ok && a.identitas.nama === 'Subjek Manual Uji' && a.identitas.umur === 36
    && a.ada_foto === true && a.ada_ttd_klien === true
    && a.hasil.rri.bagianA.kategori === 'RENDAH'
    && a.petugas_nama === 'PK Manual 278', simpan.status);
  const id = a.id;

  const daftarPk = await api(sv.base, pk.cookie, 'GET', '/api/asesmen-manual?q=Subjek');
  const daftarLain = await api(sv.base, pkLain.cookie, 'GET', '/api/asesmen-manual');
  const daftarKepala = await api(sv.base, kepala.cookie, 'GET', '/api/asesmen-manual');
  cek('PK hanya miliknya, pejabat melihat semua',
    daftarPk.json.daftar.length === 1 && daftarLain.json.daftar.length === 0
    && daftarKepala.json.daftar.length === 1
    && daftarKepala.json.boleh_isi === false);
  const detailLain = await api(sv.base, pkLain.cookie, 'GET', `/api/asesmen-manual/${id}`);
  const ubahLain = await api(sv.base, pkLain.cookie, 'PUT', `/api/asesmen-manual/${id}`,
    { identitas: { nama: 'Diubah Orang Lain' }, jawaban: {} });
  const buatKepala = await api(sv.base, kepala.cookie, 'POST', '/api/asesmen-manual',
    { identitas: { nama: 'Subjek Kepala' }, jawaban: {} });
  cek('PK lain + pejabat tidak bisa ubah/buat manual',
    detailLain.status === 403 && ubahLain.status === 403 && buatKepala.status === 403,
    [detailLain.status, ubahLain.status, buatKepala.status].join(','));

  const dokRri = await api(sv.base, pk.cookie, 'GET', `/api/asesmen-manual/${id}/dokumen?instrumen=rri`);
  cek('dokumen RRI manual: halaman identitas + foto + layanan manual + jabatan PK',
    dokRri.ok && dokRri.teks.includes('class="halaman-identitas"')
    && dokRri.teks.includes('Subjek Manual Uji')
    && dokRri.teks.includes('Litmas CB')
    && dokRri.teks.includes('Jabatan Petugas Asesmen')
    && dokRri.teks.includes(PNG_TTD.slice(0, 60)), dokRri.status);
  const dokIspn = await api(sv.base, kepala.cookie, 'GET', `/api/asesmen-manual/${id}/dokumen?instrumen=ispn`);
  cek('dokumen ISPN manual pejabat lihat: tanpa blok identitas/foto, demografi manual tetap',
    dokIspn.ok && !dokIspn.teks.includes('class="halaman-identitas"')
    && !dokIspn.teks.includes('class="foto-kotak')
    && dokIspn.teks.includes('Data Demografi Narapidana')
    && dokIspn.teks.includes('Subjek Manual Uji'), dokIspn.status);
  const pdf = await fetch(`${sv.base}/api/asesmen-manual/${id}/dokumen?instrumen=persetujuan&unduh=1`,
    { headers: { Cookie: pk.cookie } });
  const buf = Buffer.from(await pdf.arrayBuffer());
  cek('PDF persetujuan manual %PDF + nama berkas manual',
    pdf.ok && buf.slice(0,4).toString() === '%PDF'
    && String(pdf.headers.get('content-disposition') || '').includes('asesmen-manual-persetujuan-'),
    pdf.status);

  const dbUji = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const hitungManual = dbUji.prepare('SELECT COUNT(*) AS n FROM asesmen_manual').get().n;
  const hitungKlien = dbUji.prepare('SELECT COUNT(*) AS n FROM asesmen_klien').get().n;
  const audit = dbUji.prepare("SELECT detail, entitas_label FROM audit_log WHERE modul='Asesmen Manual'").all();
  dbUji.close();
  cek('tersimpan di tabel manual saja, asesmen klien tidak bertambah',
    hitungManual === 1 && hitungKlien === 0, [hitungManual, hitungKlien].join(','));
  cek('audit manual tanpa nama/identitas',
    audit.length >= 1 && audit.every(r => !String(r.detail || '').includes('Subjek Manual Uji')
      && !String(r.entitas_label || '').includes('Subjek Manual Uji')),
    JSON.stringify(audit).slice(0, 300));

  const hapusLain = await api(sv.base, pkLain.cookie, 'DELETE', `/api/asesmen-manual/${id}`);
  const hapus = await api(sv.base, pk.cookie, 'DELETE', `/api/asesmen-manual/${id}`);
  const sesudah = await api(sv.base, pk.cookie, 'GET', '/api/asesmen-manual');
  cek('hapus hanya pemilik, daftar kosong sesudahnya',
    hapusLain.status === 403 && hapus.ok && sesudah.json.daftar.length === 0,
    [hapusLain.status, hapus.status].join(','));
} finally { await sv.berhenti(); }
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
