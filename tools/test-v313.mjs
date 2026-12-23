// Uji v3.13 — halaman Admin per section (Fayhsa 23 Des 2026
// 19:10 WIB: kartu Admin TU memanjang, beri section jelas
// tiap settingan). Komunikasi/Dokumen/AI/Catatan & Riwayat,
// kartu grid desktop + bertumpuk HP, grup berlabel di dalam
// kartu. Hanya penataan tampilan: fungsi/hak akses/endpoint
// tidak berubah. Sandbox database kosong, tanpa Playwright.
// Jalankan: node tools/test-v313.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 400)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

console.log('== Sintaks + versi + definisi ==');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' }); cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek('APP_VERSION v3.13 satu sumber',
  app.includes("const APP_VERSION = 'v3.37';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.13 sesudah v3.12 + aturan hidup section Admin',
  arsip.indexOf('## Definisi v3.13') > arsip.indexOf('## Definisi v3.12')
  && agents.includes('Submenu Admin lima panel (v3.25'));

console.log('== Section Admin tampil + kartu lama utuh (statis) ==');
cek('lima submenu Admin berjudul + penjelasan satu baris (v3.25)',
  ['Komunikasi', 'Dokumen', 'AI', 'Tampilan Login', 'Catatan & Riwayat']
    .every(x => app.includes(`'${x}'`))
  && app.includes('admin-seksi-head') && app.includes('data-admin-panel'));
cek('submenu AI/Tampilan Login hanya Admin TU (kelola), Kepala tidak melihatnya',
  app.includes("kelola || !['ai', 'tampilan-login'].includes(id)")
  && app.includes("kartuEmail = kelola ?"));
cek('semua kartu settingan lama tetap ada',
  ['Status Pengingat WhatsApp', 'Token Perangkat WhatsApp', 'Kirim Pesan Uji WhatsApp',
   'Konsep Surat Perintah Google Docs', 'Riwayat Konsep Surat Perintah',
   'Email Otomatis', 'Penyedia AI', 'Sempurnakan Kalimat PK', 'Chatbot Mona', 'Aktivitas AI',
   'Log Pengiriman WhatsApp', 'Riwayat Perubahan Token']
    .every(s => app.includes(s)));
cek('semua isian/tombol lama tetap ada (id + aksi)',
  ['afToken', 'afSimpanToken()', 'afHapusToken()', 'afUjiNomor', 'afUjiPesan', 'afKirimUji()',
   'afSprintUrl', 'afSprintToken', 'afSimpanSprint()', 'afHapusSprint()',
   'afEmailKey', 'afEmailPengirim', 'afEmailNama', 'afEmailAktif', 'afSimpanEmail()',
   'afHapusEmailKey()', 'afEmailUji', 'afKirimEmailUji()',
   'afAiPenyedia', 'afAiGoogleKey', 'afAiGoogleModel', 'afAiKonfirmasiGoogle',
   'afAiAktif', 'afAiBatas', 'afSimpanAi()', 'afHapusGoogleKey()',
   'afFilterStatus', 'afFilterJenis', 'afSprintFilterStatus']
    .every(s => app.includes(s)));
cek('peringatan + konfirmasi Google v3.12 utuh, key/token tersamar',
  app.includes('Peringatan sebelum memakai Google API')
  && app.includes('tidak untuk data klien asli')
  && app.includes('type="password" autocomplete="off" placeholder="Tempel token perangkat di sini"'));
cek('grup berlabel di dalam kartu (Status/Isian/Saklar/Catatan)',
  (app.match(/admin-grup-label/g) || []).length >= 12
  && app.includes('>Penyedia</div>') && app.includes('Saklar, batas &amp; simpan')
  && app.includes('Catatan pemakaian terakhir (tanpa isi teks)'));
cek('urutan wadah lama terjaga (status -> sprint -> log)',
  /afStatus">\$\{skeletonSection\('panel'\)\}[\s\S]*afSprint" class="admin-sel-lebar">\$\{skeletonSection\('panel'\)\}[\s\S]*afLog">\$\{skeletonSection\('tabel'\)\}/.test(app));
cek('CSS section: grid desktop, HP bertumpuk, gelap, cetak',
  css.includes('.admin-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))')
  && css.includes('@media(max-width:900px)')
  && css.includes('html[data-tema="gelap"] .admin-seksi-head')
  && css.includes('.admin-grid{display:block}'));

// ---------- sandbox Monalisa ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v313-'));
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
async function jalankanServer(dir) {
  const port = 36650 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v313-rahasia-sandbox-saja' };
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
  return h;
}

console.log('== Sandbox v3.13: endpoint Admin + hak akses tidak berubah ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  const pk = await login(sv.base, 'pk_contoh', 'pk123');
  const kepala = await login(sv.base, 'kepala', 'kepala123');
  cek('login Admin TU + PK + Kepala sandbox', admin.ok && pk.ok && kepala.ok);
  const H = (u) => ({ Cookie: u.cookie, 'Content-Type': 'application/json' });
  const ambil = async (url, u) => {
    const r = await fetch(sv.base + url, { headers: H(u) });
    return { r, body: await r.json().catch(() => ({})) };
  };

  let x = await ambil('/api/admin-fonnte', admin);
  cek('Admin TU: data WhatsApp + boleh kelola', x.r.ok && x.body.boleh_kelola === true);
  x = await ambil('/api/admin-fonnte', kepala);
  cek('Kepala: lihat saja, tidak boleh kelola', x.r.ok && x.body.boleh_kelola === false);
  x = await ambil('/api/admin-fonnte', pk);
  cek('PK ditolak membuka Admin (403)', x.r.status === 403, x.r.status);

  x = await ambil('/api/admin-sprint', admin);
  cek('Admin TU: data Konsep Surat Perintah', x.r.ok && !!x.body.sprint);
  x = await ambil('/api/admin-email', admin);
  cek('Admin TU: data Email Otomatis', x.r.ok && !!x.body.email);
  x = await ambil('/api/admin-email', kepala);
  cek('Kepala ditolak Email Otomatis (Admin TU saja)', x.r.status === 403, x.r.status);
  x = await ambil('/api/admin-ai', admin);
  cek('Admin TU: data AI, bawaan lokal', x.r.ok && x.body.ai.penyedia === 'lokal');
  x = await ambil('/api/admin-ai', kepala);
  cek('Kepala ditolak pengaturan AI (Admin TU saja)', x.r.status === 403, x.r.status);
  x = await ambil('/api/admin-ai', pk);
  cek('PK ditolak pengaturan AI (403)', x.r.status === 403, x.r.status);

  const rApp = await fetch(sv.base + '/app.js', { headers: H(admin) });
  const teksApp = await rApp.text();
  cek('app.js terlayani v3.13 + section Admin',
    teksApp.includes("const APP_VERSION = 'v3.37';")
    && teksApp.includes('gantiSubmenuAdmin') && teksApp.includes('admin-panel'));
} finally {
  await sv.berhenti();
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
