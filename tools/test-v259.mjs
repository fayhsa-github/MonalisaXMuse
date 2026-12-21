// Uji v2.59 — kompresi gambar server-side: lampiran gambar/foto
// besar tersimpan lebih kecil di server dan tetap tampil; PDF utuh.
// Jalankan: node tools/test-v259.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync, readdirSync, statSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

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
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const requireCjs = createRequire(import.meta.url);
const sharp = requireCjs('sharp');

// Gambar besar berisik (sulit dikompres) 3000x2000 JPEG.
async function gambarBesar() {
  const w = 2600, h = 1700;
  const raw = Buffer.alloc(w * h * 3);
  let x = 123456789;
  for (let i = 0; i < raw.length; i++) {
    x = (x * 1103515245 + 12345) & 0x7fffffff;
    raw[i] = (x >> 8) & 0xff;
  }
  return sharp(raw, { raw: { width: w, height: h, channels: 3 } })
    .jpeg({ quality: 88 }).toBuffer();
}

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v259-'));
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
let portBerikut = 33259 + Math.floor(Math.random() * 300);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v259-rahasia-panjang-1234567890' };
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
function berkasDi(dir) {
  const hasil = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) hasil.push(...berkasDi(p));
    else hasil.push({ path: p, size: statSync(p).size });
  }
  return hasil;
}

console.log('== Sintaks + versi + definisi v2.59 ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION = v2.59 tepat satu',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.59';"));
cek('definisi v2.59 di arsip sesudah v2.58',
  arsip.indexOf('## Definisi v2.59') > arsip.indexOf('## Definisi v2.58'));
cek('aturan hidup kompresi gambar v2.59',
  agents.includes('Kompresi gambar server-side (v2.59')
  && agents.includes('tidak diubah; lampiran lama'));
cek('sharp tercatat sebagai dependensi', !!pkg.dependencies.sharp);
cek('server: helper kompres + semua jalur unggahan gambar',
  srv.includes('async function kompresBerkasGambarV259')
  && (srv.match(/await kompresBerkasGambarV259\(/g) || []).length >= 8
  && srv.includes('kompresBufferPngV259(bufMentah')
  && srv.includes('application/pdf') // PDF tidak masuk daftar mime gambar
  && !srv.includes("MIME_GAMBAR_V259 = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/pdf']"));

console.log('== Sandbox v2.59 ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'pk_kompres259', password: 'uji12345', nama: 'PK Kompres 259',
      peran: 'PK', seksi: 'BKD', nip: '199001012020012259',
      jabatan_fungsional: 'PK_MUDA' });
  const pk = await login(sv.base, 'pk_kompres259', 'uji12345');
  cek('login Admin + PK', admin.ok && pk.ok);

  const besar = await gambarBesar();
  cek('gambar uji besar (>1 MB, 3000px)', besar.length > 1024 * 1024,
    String(besar.length));

  // Lampiran Kritik & Saran user: gambar besar dikompres di server.
  const fd = new FormData();
  fd.append('kategori', 'Tampilan');
  fd.append('menu_terkait', 'Beranda');
  fd.append('isi', 'Screenshot besar untuk uji kompresi server.');
  fd.append('anonim', '0');
  fd.append('lampiran', new Blob([besar], { type: 'image/jpeg' }), 'besar.jpg');
  const rKirim = await fetch(sv.base + '/api/kritik-saran',
    { method: 'POST', headers: { Cookie: pk.cookie }, body: fd });
  const jKirim = await rKirim.json().catch(() => ({}));
  cek('masukan berlampiran besar terkirim', rKirim.ok && !!jKirim.masukan,
    JSON.stringify(jKirim).slice(0, 300));
  const lamp = jKirim.masukan && jKirim.masukan.lampiran && jKirim.masukan.lampiran[0];
  cek('lampiran tersimpan lebih kecil dari aslinya',
    !!lamp && lamp.ukuran > 0 && lamp.ukuran < besar.length,
    `asli=${besar.length} tersimpan=${lamp && lamp.ukuran}`);
  const rLamp = await fetch(`${sv.base}/api/kritik-saran/lampiran/${lamp.id}`,
    { headers: { Cookie: pk.cookie } });
  const bufLamp = Buffer.from(await rLamp.arrayBuffer());
  const metaLamp = await sharp(bufLamp).metadata();
  cek('lampiran tetap tampil, sisi terpanjang <= 1600',
    rLamp.status === 200 && metaLamp.format === 'jpeg'
    && Math.max(metaLamp.width, metaLamp.height) <= 1600,
    JSON.stringify(metaLamp));

  // Foto profil: gambar besar dikompres maks 1024.
  const fdFoto = new FormData();
  fdFoto.append('file', new Blob([besar], { type: 'image/jpeg' }), 'foto.jpg');
  const rFoto = await fetch(sv.base + '/api/profil/foto',
    { method: 'POST', headers: { Cookie: pk.cookie }, body: fdFoto });
  cek('foto profil besar terunggah', rFoto.ok, String(rFoto.status));
  const rFotoAmbil = await fetch(sv.base + '/api/profil/foto',
    { headers: { Cookie: pk.cookie } });
  const bufFoto = Buffer.from(await rFotoAmbil.arrayBuffer());
  const metaFoto = await sharp(bufFoto).metadata();
  cek('foto profil tersimpan lebih kecil, sisi <= 1024, tetap tampil',
    rFotoAmbil.status === 200 && bufFoto.length < besar.length
    && Math.max(metaFoto.width, metaFoto.height) <= 1024,
    `asli=${besar.length} tersimpan=${bufFoto.length} ${metaFoto.width}x${metaFoto.height}`);

  // PDF lampiran tanggapan tidak diubah.
  const id = jKirim.masukan.id;
  await api(sv.base, admin.cookie, 'POST', `/api/kritik-saran/admin/${id}/buka`, {});
  const pdf = Buffer.concat([Buffer.from('%PDF-1.4\n'),
    Buffer.alloc(200000, 0x20), Buffer.from('\n%%EOF')]);
  const fdTang = new FormData();
  fdTang.append('tanggapan', 'Sudah ditindaklanjuti, PDF terlampir utuh.');
  fdTang.append('lampiran', new Blob([pdf], { type: 'application/pdf' }), 'bukti.pdf');
  fdTang.append('lampiran', new Blob([besar], { type: 'image/jpeg' }), 'bukti-besar.jpg');
  const rTang = await fetch(`${sv.base}/api/kritik-saran/admin/${id}`,
    { method: 'PUT', headers: { Cookie: admin.cookie }, body: fdTang });
  const jTang = await rTang.json().catch(() => ({}));
  const lampTang = (jTang.masukan && jTang.masukan.lampiran_tanggapan) || [];
  const lampPdf = lampTang.find(l => l.mime === 'application/pdf');
  const lampGambar = lampTang.find(l => l.mime === 'image/jpeg');
  cek('tanggapan: PDF utuh, gambar dikompres',
    rTang.ok && !!lampPdf && lampPdf.ukuran === pdf.length
    && !!lampGambar && lampGambar.ukuran < besar.length,
    JSON.stringify(lampTang));

  const semua = berkasDi(path.join(dir, 'uploads'))
    .filter(b => !b.path.includes('_sementara'));
  cek('tidak ada berkas gambar asli besar tertinggal di uploads',
    semua.every(b => b.size < besar.length),
    JSON.stringify(semua.map(b => b.size)));
  const html = await (await fetch(sv.base + '/')).text();
  cek('sandbox login tersaji kaki v2.59', html.includes('>v2.59<'));
} finally { await sv.berhenti(); }

console.log(`\nHasil v2.59: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
