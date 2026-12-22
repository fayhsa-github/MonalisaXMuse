// Uji v2.92 — bingkai foto Profil 360 model ID card (cincin
// tebal + lengkung gradasi navy-emas, tanpa embel-embel),
// posisi mobile sama desktop (foto kanan, bukan di bawah
// tombol cetak), tombol Ganti/Hapus Foto hanya sesudah foto
// diklik (Fayhsa 22 Des 2026 20:02 WIB). Aksi/data lama utuh,
// info tidak dobel (v2.90), gelap + cetak, login utuh.
// Data samaran, sandbox database kosong terpisah.
// Jalankan: node tools/test-v292.mjs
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
const css292 = css.slice(css.indexOf('v2.92 — bingkai foto ID card'));
const bukaFoto = app.slice(app.indexOf('function bukaFotoKlien360()'),
  app.indexOf('function unggahFotoKlien'));
const preview = app.slice(app.indexOf('async function bukaPreviewFile'),
  app.indexOf('// Satu pintu klik preview'));
const hitung = (s, sub) => s.split(sub).length - 1;

console.log('== Sintaks + versi + definisi ==');
cek('node --check app/server', nodeCheck('public/app.js') && nodeCheck('server.js'));
cek('APP_VERSION v2.92', app.includes("const APP_VERSION = 'v2.92';"));
cek('definisi v2.92 sesudah v2.91 + aturan hidup',
  arsip.indexOf('## Definisi v2.92') > arsip.indexOf('## Definisi v2.91')
  && agents.includes('Bingkai foto ID card + mobile sama desktop'));

console.log('== Bingkai ID card: cincin + lengkung navy-emas ==');
cek('identitas kiri, foto kanan sekali, bingkai membungkus foto, klik membuka foto',
  profil.indexOf('p360-identitas') > -1
  && profil.indexOf('p360-identitas') < profil.indexOf('p360-foto-wrap')
  && hitung(profil, 'p360-foto-bingkai') === 1
  && profil.indexOf('p360-foto-bingkai') < profil.indexOf("avatarKlienHTML(k, 'lg')")
  && profil.includes('onclick="bukaFotoKlien360()"')
  && !profil.includes('p360-foto-oval'));
cek('foto bulat besar 168px dalam cincin tebal gradasi navy-emas',
  css292.includes('.p360-kepala .avatar.lg{width:168px;height:168px;border-radius:50%')
  && css292.includes('.p360-foto-bingkai{position:relative')
  && css292.includes('padding:13px;border-radius:50%')
  && css292.includes('linear-gradient(150deg,var(--navy) 0%,var(--navy-4) 56%,var(--gold) 116%)'));
cek('lengkung gradasi menyapu dari atas ala ID card + bayangan halus',
  css292.includes('.p360-foto-bingkai::before{content:"";position:absolute;z-index:-1;')
  && css292.includes('inset:-30% -16% auto -38%;height:82%;border-radius:50%')
  && css292.includes('linear-gradient(138deg,var(--navy) 6%,var(--navy-4) 58%,var(--gold) 124%)')
  && css292.includes('box-shadow:12px 16px 30px rgba(11,31,58,.34)'));
cek('tanpa embel-embel: kepala hanya bingkai + foto, tanpa tombol foto permanen',
  !profil.includes('p360-foto-aksi')
  && !profil.includes('>Ganti Foto<') && !profil.includes('>Hapus Foto<')
  && !profil.includes('>Unggah Foto<')
  && !profil.includes('unggahFotoKlien') && !profil.includes('hapusFotoKlien'));

console.log('== Tombol foto hanya sesudah klik, sesuai hak ==');
cek('klik foto ada foto = pratinjau existing diperluas opsi fotoKlien + hak server',
  bukaFoto.includes("bukaPreviewFile('/api/klien/' + k.id + '/foto'")
  && bukaFoto.includes('fotoKlien: { id: k.id, boleh: !!k.boleh_upload_foto }'));
cek('belum ada foto = inisial berbingkai sama + keterangan jujur + Unggah bila berhak',
  bukaFoto.includes('p360-foto-bingkai p360-foto-bingkai-modal')
  && bukaFoto.includes('Belum ada foto klien.')
  && bukaFoto.includes('k.boleh_upload_foto')
  && bukaFoto.includes('Unggah Foto')
  && bukaFoto.includes('unggahFotoKlien(${k.id}, this)'));
cek('pratinjau berisi Ganti + Hapus hanya bila berhak, crop existing tetap',
  preview.includes('opsi.fotoKlien && opsi.fotoKlien.boleh')
  && preview.includes('Ganti Foto<input type="file"')
  && preview.includes('unggahFotoKlien(${opsi.fotoKlien.id}, this)')
  && preview.includes('hapusFotoKlien(${opsi.fotoKlien.id})')
  && app.includes('return bukaEditorCropFoto(input, { jenis: \'klien\', kid });'));
cek('hapus foto menutup pratinjau lalu profil dimuat ulang',
  app.includes("toast('Foto klien dihapus.');\n    closeModal();"));

console.log('== Mobile sama desktop: foto kanan, bukan di bawah cetak ==');
cek('mobile grid: kembali/nama/status kiri, foto kanan, keterangan+aksi di bawah',
  css292.includes('@media(max-width:640px)')
  && css292.includes('grid-template-areas:"kembali foto" "nama foto" "status foto"')
  && css292.includes('"keterangan keterangan" "aksi aksi"')
  && css292.includes('.p360-identitas{display:contents}')
  && css292.includes('.p360-foto-wrap{grid-area:foto;order:0;margin-left:0;')
  && css292.includes('.p360-aksi-utama{grid-area:aksi}'));
cek('foto mobile diperkecil bertahap 104px/88px tetap bulat berbingkai',
  css292.includes('width:104px;height:104px')
  && css292.includes('@media(max-width:420px)')
  && css292.includes('width:88px;height:88px')
  && css292.includes('.p360-keterangan{grid-template-columns:repeat(2,minmax(0,1fr))}'));
cek('tablet bertahap 144px/120px, foto kanan margin-left auto desktop',
  css292.includes('@media(max-width:1100px)')
  && css292.includes('width:144px;height:144px')
  && css292.includes('@media(max-width:860px)')
  && css292.includes('width:120px;height:120px')
  && css292.includes('.p360-foto-wrap{order:2;margin-left:auto'));

console.log('== Aksi/data lama utuh, info tidak dobel ==');
cek('aksi utama utuh sekali: alih/cetak/arsip/kembali',
  hitung(profil, 'openAlihPkKlienModal()') === 1
  && hitung(profil, 'cetakLaporanKlien()') === 1
  && hitung(profil, "openArsipModal('klien'") === 1
  && profil.includes("show('klien', undefined, {kembali:true})"));
cek('info sekali: grid kunci + badge status/risiko/residivis',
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

console.log('== Gelap + cetak + login ==');
cek('mode gelap bingkai + lengkung disesuaikan',
  css292.includes('html[data-tema="gelap"] .p360-foto-bingkai{')
  && css292.includes('html[data-tema="gelap"] .p360-foto-bingkai::before{')
  && css292.includes('box-shadow:12px 16px 32px rgba(0,0,0,.55)'));
cek('cetak terang: bingkai emas tanpa bayangan/lengkung, foto kanan',
  css292.includes('@media print{')
  && css292.includes('.p360-foto-bingkai{background:#F6F9FC;border:2px solid var(--gold);')
  && css292.includes('.p360-foto-bingkai::before{display:none}')
  && css292.includes('.p360-kepala{display:flex;flex-direction:row;flex-wrap:nowrap}'));
cek('gaya terlingkup p360, login tidak disentuh',
  !index.includes('p360-') && !profil.includes('formLogin')
  && css292.split('\n').filter(b => b.trim() && !b.trim().startsWith('/*')
    && !b.trim().startsWith('*') && b.includes('{') && !b.includes('@media')
    && !b.trim().startsWith('}'))
    .every(b => b.includes('.p360-') || b.includes('html[data-tema="gelap"] .p360-')));

// ---------- server sandbox (database kosong terpisah) ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v292-'));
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
    SESSION_SECRET: 'uji-v292-rahasia-sandbox-saja' };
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

console.log('== Sandbox v2.92 ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const appJs = await (await fetch(sv.base + '/app.js')).text();
  const styleCss = await (await fetch(sv.base + '/style.css')).text();
  cek('app.js + style.css terlayani v2.92 bingkai ID card',
    appJs.includes("const APP_VERSION = 'v2.92';")
    && appJs.includes('p360-foto-bingkai')
    && styleCss.includes('.p360-foto-bingkai{')
    && styleCss.includes('width:168px;height:168px'));
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login Admin sandbox', admin.ok, admin.status);
  await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'pk_profil292', password: 'uji12345', nama: 'PK Profil 292',
      peran: 'PK', seksi: 'BKD', nip: '199001012020012921',
      jabatan_fungsional: 'PK_MUDA' });
  const pk = await login(sv.base, 'pk_profil292', 'uji12345');
  cek('login PK sandbox', pk.ok, pk.status);
  const dbUji = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const klienId = Number(dbUji.prepare(`INSERT INTO klien
    (no_registrasi,nama,tgl_lahir,jenis_kelamin,kategori,jenis_program,pasal,asal,pk_id,status,alamat,no_hp,catatan)
    VALUES ('0001/DW/XII/2026','Klien Uji Profil','1990-01-01','L','Dewasa','CB','Pasal Uji','Lapas Uji',?,'Aktif','Alamat Uji','6281200000292','Catatan Uji')`)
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
    && prof.json.alamat === 'Alamat Uji' && prof.json.no_hp === '6281200000292',
    prof.status);
} finally {
  await sv.berhenti();
}

console.log(`\nHasil v2.92: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
