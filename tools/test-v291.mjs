// Uji v2.91 — foto klien kanan Profil 360, lebih besar, oval
// gradasi navy-emas, bayangan menggelap kanan bawah
// (Fayhsa 22 Des 2026 19:36 WIB). Aksi/data lama utuh, info
// tidak dobel (v2.90), responsif + gelap + cetak, login utuh.
// Data samaran, sandbox database kosong terpisah.
// Jalankan: node tools/test-v291.mjs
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
const css291 = css.slice(css.indexOf('v2.91 — foto klien kanan'));
const hitung = (s, sub) => s.split(sub).length - 1;

console.log('== Sintaks + versi + definisi ==');
cek('node --check app/server', nodeCheck('public/app.js') && nodeCheck('server.js'));
cek('APP_VERSION v2.91', app.includes("const APP_VERSION = 'v2.91';"));
cek('definisi v2.91 sesudah v2.90 + aturan hidup',
  arsip.indexOf('## Definisi v2.91') > arsip.indexOf('## Definisi v2.90')
  && agents.includes('Foto klien kanan beroval gradasi di Profil 360 (v2.91'));

console.log('== Foto kanan + oval gradasi + bayangan ==');
cek('identitas kiri dulu, foto sesudahnya (kanan), oval membungkus foto',
  profil.indexOf('p360-identitas') > -1
  && profil.indexOf('p360-identitas') < profil.indexOf('p360-foto-wrap')
  && profil.indexOf('p360-foto-oval') < profil.indexOf("avatarKlienHTML(k, 'lg')")
  && hitung(profil, 'p360-foto-oval') === 1
  && hitung(profil, "avatarKlienHTML(k, 'lg')") === 2);
cek('foto lebih besar dari 116px: 152x184 oval desktop',
  css291.includes('.p360-kepala .avatar.lg{width:152px;height:184px;border-radius:50%'));
cek('gradasi oval navy-emas + penggelap kanan bawah',
  css291.includes('.p360-foto-oval{') && css291.includes('border-radius:50%')
  && css291.includes('linear-gradient(148deg,var(--navy)')
  && css291.includes('var(--gold) 118%')
  && css291.includes('radial-gradient(120% 90% at 84% 92%'));
cek('bayangan jatuh kanan bawah oval + foto',
  css291.includes('box-shadow:16px 20px 34px rgba(11,31,58,.38)')
  && css291.includes('inset -16px -20px 30px')
  && css291.includes('box-shadow:10px 14px 24px'));
cek('foto kanan: order + margin-left auto, identitas mengisi kiri',
  css291.includes('.p360-foto-wrap{order:2;margin-left:auto')
  && css291.includes('.p360-identitas{flex:1 1 auto;min-width:0}')
  && css291.includes('.p360-keterangan{grid-template-columns:repeat(2,minmax(0,1fr))}'));

console.log('== Aksi/data lama utuh, info tidak dobel ==');
cek('aksi foto utuh: pratinjau klik, ganti/unggah, hapus, fallback inisial',
  profil.includes('data-preview-url="/api/klien/${k.id}/foto"')
  && profil.includes('unggahFotoKlien(${k.id}, this)')
  && profil.includes('hapusFotoKlien(${k.id})')
  && profil.includes("'Ganti Foto' : 'Unggah Foto'"));
cek('aksi utama utuh sekali di bawah keterangan: alih/cetak/arsip/kembali',
  hitung(profil, 'openAlihPkKlienModal()') === 1
  && hitung(profil, 'cetakLaporanKlien()') === 1
  && hitung(profil, "openArsipModal('klien'") === 1
  && profil.indexOf('p360-keterangan') < profil.indexOf('p360-aksi-utama')
  && profil.indexOf('p360-aksi-utama') < profil.indexOf('p360-foto-wrap')
  && profil.includes("show('klien', undefined, {kembali:true})"));
cek('info sekali: grid kunci + badge status/risiko/periode/residivis',
  hitung(profil, "'No Registrasi'") === 1 && hitung(profil, "'Kategori',") === 1
  && hitung(profil, "'PK Penanggung Jawab'") === 1
  && hitung(profil, "'Layanan Berjalan'") === 1
  && hitung(profil, 'keaktifanBadge(k)') === 1
  && hitung(profil, 'risikoBadge(k.asesmen_risiko)') === 1
  && hitung(profil, 'residivisBadge(k)') === 1
  && !profil.includes('p360-eyebrow'));
cek('panel alur + tujuh tab tetap',
  profil.includes('p360-alur') && profil.includes('stepperHTML(k)')
  && profil.includes('p360-tabs') && profil.includes("['timeline', 'Timeline', 'clock']"));

console.log('== Responsif + gelap + cetak + login ==');
cek('responsif bertahap 1100/860/640/420, HP foto kanan menumpuk',
  css291.includes('@media(max-width:1100px)')
  && css291.includes('width:132px;height:160px')
  && css291.includes('@media(max-width:860px)')
  && css291.includes('width:112px;height:136px')
  && css291.includes('@media(max-width:640px)')
  && css291.includes('justify-content:flex-end')
  && css291.includes('width:104px;height:126px')
  && css291.includes('@media(max-width:420px)')
  && css291.includes('width:92px;height:112px'));
cek('mode gelap oval + bayangan disesuaikan',
  css291.includes('html[data-tema="gelap"] .p360-foto-oval')
  && css291.includes('box-shadow:16px 20px 36px rgba(0,0,0,.58)'));
cek('cetak terang: oval berbingkai emas tanpa bayangan',
  css291.includes('@media print{')
  && css291.includes('.p360-foto-oval{background:#F6F9FC')
  && css291.includes('box-shadow:none'));
cek('gaya terlingkup p360, login tidak disentuh',
  !index.includes('p360-') && !profil.includes('formLogin')
  && css291.split('\n').filter(b => b.trim() && !b.trim().startsWith('/*')
    && !b.trim().startsWith('*') && b.includes('{') && !b.includes('@media')
    && !b.trim().startsWith('}'))
    .every(b => b.includes('.p360-') || b.includes('html[data-tema="gelap"] .p360-')));

// ---------- server sandbox (database kosong terpisah) ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v291-'));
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
let portBerikut = 33350 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v291-rahasia-sandbox-saja' };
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

console.log('== Sandbox v2.91 ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const appJs = await (await fetch(sv.base + '/app.js')).text();
  const styleCss = await (await fetch(sv.base + '/style.css')).text();
  cek('app.js + style.css terlayani v2.91 foto oval kanan',
    appJs.includes("const APP_VERSION = 'v2.91';")
    && appJs.includes('p360-foto-oval')
    && styleCss.includes('.p360-foto-oval{')
    && styleCss.includes('width:152px;height:184px'));
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Admin sandbox', admin.ok, admin.status);
  await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'pk_profil291', password: 'uji12345', nama: 'PK Profil 291',
      peran: 'PK', seksi: 'BKD', nip: '199001012020012911',
      jabatan_fungsional: 'PK_MUDA' });
  const pk = await login(sv.base, 'pk_profil291', 'uji12345');
  cek('login PK sandbox', pk.ok, pk.status);
  const dbUji = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const klienId = Number(dbUji.prepare(`INSERT INTO klien
    (no_registrasi,nama,tgl_lahir,jenis_kelamin,kategori,jenis_program,pasal,asal,pk_id,status,alamat,no_hp,catatan)
    VALUES ('0001/DW/XII/2026','Klien Uji Profil','1990-01-01','L','Dewasa','CB','Pasal Uji','Lapas Uji',?,'Aktif','Alamat Uji','6281200000291','Catatan Uji')`)
    .run(pk.id).lastInsertRowid);
  dbUji.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,pk_id,status)
    VALUES (?,'PASCA_AJUDIKASI','Litmas CB','CB','2026-12-01',?,'Aktif')`)
    .run(klienId, pk.id);
  dbUji.close();
  const prof = await api(sv.base, pk.cookie, 'GET', `/api/klien/${klienId}`);
  cek('API profil utuh, tidak ada field hilang',
    prof.ok && prof.json.nama === 'Klien Uji Profil'
    && prof.json.no_registrasi === '0001/DW/XII/2026'
    && prof.json.kategori === 'Dewasa' && prof.json.catatan === 'Catatan Uji'
    && Array.isArray(prof.json.kedudukan) && prof.json.kedudukan.length === 1
    && prof.json.alamat === 'Alamat Uji' && prof.json.no_hp === '6281200000291',
    prof.status);
} finally {
  await sv.berhenti();
}

console.log(`\nHasil v2.91: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
