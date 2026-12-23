// Uji v3.25 — submenu Admin lima panel persis desktop + HP
// (Fayhsa 24 Des 2026 00:44 WIB): Komunikasi, Dokumen, AI,
// Tampilan Login, Catatan & Riwayat; klik satu submenu hanya
// panel itu tampil (tanpa refresh/gulir panjang), ringkasan
// status singkat di atas tiap panel dari data existing,
// rangkaian terkait tetap satu submenu, fungsi/hak akses
// tidak berubah (kelola Admin TU saja). Sandbox, tanpa
// Playwright. Jalankan: node tools/test-v325.mjs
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
cek('APP_VERSION v3.25 satu sumber',
  app.includes("const APP_VERSION = 'v3.43';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.25 sesudah v3.24 + aturan hidup submenu Admin',
  arsip.indexOf('## Definisi v3.25') > arsip.indexOf('## Definisi v3.24')
  && agents.includes('Submenu Admin lima panel (v3.25'));

console.log('== Lima submenu persis + daftar submenu v3.31 ==');
const defAwal = app.indexOf('const ADMIN_SUBMENU_DEF');
const defAkhir = app.indexOf('function afChipRingkas', defAwal);
const def = app.slice(defAwal, defAkhir);
cek('lima submenu urut Komunikasi/Dokumen/AI/Tampilan Login/Catatan & Riwayat berikon',
  ['komunikasi', 'dokumen', 'ai', 'tampilan-login', 'catatan-riwayat']
    .every((id, i, a) => def.includes(`'${id}'`) && (i === 0 || def.indexOf(`'${id}'`) > def.indexOf(`'${a[i - 1]}'`)))
  && ['Komunikasi', 'Dokumen', 'AI', 'Tampilan Login', 'Catatan & Riwayat']
    .every(x => def.includes(`'${x}'`))
  && ['chat', 'doc', 'spark', 'camera', 'history'].every(x => def.includes(`'${x}'`))
  && app.includes("spark: '<svg"));
cek('submenu beneran v3.31 bukan tab (daftar vertikal + ringkasan)',
  app.includes('class="admin-submenu-daftar" aria-label="Submenu Admin API"')
  && app.includes('data-admin-submenu="${id}"')
  && !app.includes('admin-submenu-ringkas')
  && !app.includes('tab-adaptif admin-submenu')
  && css.includes('.admin-submenu-daftar{position:sticky')
  && css.includes('.admin-panel[hidden]{display:none!important}'));
cek('klik submenu panel-saja: tanpa show()/refresh, panel lain hidden tetap di DOM',
  app.includes('function gantiSubmenuAdmin(id, btn)')
  && app.includes("onclick=\"gantiSubmenuAdmin('${id}', this)\"")
  && !/function gantiSubmenuAdmin[\s\S]{0,900}show\(/.test(app)
  && app.includes("pnl.hidden = !tampil")
  && app.includes('data-admin-panel="${id}"${ADMIN_SUBMENU === id ? \'\' : \' hidden\'}'));
cek('submenu terpilih bertahan + Kepala tanpa AI/Tampilan Login',
  app.includes("monalisa-admin-submenu")
  && app.includes("kelola || !['ai', 'tampilan-login'].includes(id)")
  && app.includes("if (!submenuTampil.some(([id]) => id === ADMIN_SUBMENU)) ADMIN_SUBMENU = 'komunikasi';"));

console.log('== Ringkasan status tiap panel dari data existing ==');
cek('strip ringkasan di atas tiap panel',
  ['afRingkasKomunikasi', 'afRingkasDokumen', 'afRingkasAi', 'afRingkasLogin', 'afRingkasCatatan']
    .every(id => app.includes(`'${id}'`))
  && app.includes('class="admin-ringkas"')
  && css.includes('.admin-ringkas-chip'));
cek('Komunikasi: WhatsApp/token dari data awal, email dari pemuat email',
  app.includes("afChipRingkas('WhatsApp', d.fonnte_aktif ? 'pengingat aktif' : 'belum aktif'")
  && app.includes("afChipRingkas('Token', t.terpasang ? 'terpasang' : 'belum diisi'")
  && app.includes("afChipRingkas('Email', em.aktif ? 'aktif' : 'belum aktif'"));
cek('Dokumen/AI/Login/Catatan: ringkasan dari pemuat/data masing-masing',
  app.includes("afChipRingkas('Konsep Surat Perintah', sp.terkonfigurasi ? 'otomatis aktif' : 'belum diatur'")
  && app.includes("afChipRingkas('Penyedia terpilih', penyediaLabel, true)")
  && app.includes("daftar.filter(x => x.aktif).length + ' slide aktif dari ' + daftar.length")
  && app.includes("afChipRingkas('Perubahan token'"));

console.log('== Rangkaian terkait tetap satu submenu + layout berkelompok ==');
const rakitAwal = app.indexOf('const daftarSubmenu');
const rakit = app.slice(rakitAwal, app.indexOf('afMuatStatus(false);', rakitAwal));
cek('Komunikasi: status + token + uji + log WhatsApp satu rangkaian, email kelompok sendiri',
  rakit.includes("kelompokAdmin('WhatsApp — status pengingat, token, pesan uji & log pengiriman'")
  && rakit.includes('kartuWaStatus + kartuTokenWa + kartuUjiWa + kartuLogWa')
  && rakit.includes("kelompokAdmin('Email otomatis'"));
cek('Dokumen: konsep Surat Perintah + riwayatnya; AI section terpisah v3.33',
  rakit.includes("kelompokAdmin('Konsep Surat Perintah & riwayatnya', kartuSprint)")
  && rakit.includes("kelompokAdmin('Penyedia AI, Sempurnakan Kalimat PK, Chatbot Mona & aktivitas AI', kartuAi)")
  && app.includes('Riwayat Konsep Surat Perintah')
  && app.includes('Catatan pemakaian terakhir (tanpa isi teks)'));
cek('Tampilan Login: slide + keterangan carousel berita; Catatan: riwayat token',
  rakit.includes("kelompokAdmin('Urutan carousel, slide Instagram & daftar slide'")
  && app.includes('kutipan PASTI, lalu slide Instagram aktif')
  && rakit.includes("kelompokAdmin('Riwayat perubahan pengaturan'")
  && rakit.includes('kartuRiwayatToken'));
cek('semua kartu/aksi lama tetap ada, tidak ada fungsi hilang',
  ['Status Pengingat WhatsApp', 'Token Perangkat WhatsApp', 'Kirim Pesan Uji WhatsApp',
   'Log Pengiriman WhatsApp', 'Email Otomatis', 'Konsep Surat Perintah Google Docs',
   'Penyedia AI', 'Sempurnakan Kalimat PK', 'Chatbot Mona', 'Aktivitas AI', 'Urutan &amp; Status Carousel Login', 'Tambah Slide Instagram', 'Daftar Slide, Preview &amp; Caption',
   'Riwayat Perubahan Token', 'afSimpanToken()', 'afKirimUji()', 'afSimpanSprint()',
   'afSimpanEmail()', 'afSimpanAi()', 'afTambahSlideLogin()']
    .every(x => app.includes(x))
  && css.includes('.admin-kelompok-label'));

console.log('== Handler ganti submenu melawan DOM samaran ==');
{
  const fnAwal = app.indexOf('function gantiSubmenuAdmin');
  const fn = app.slice(fnAwal, app.indexOf('\n}\n', fnAwal) + 3);
  const buatEl = (attr, nilai) => ({
    attrs: { [attr]: nilai }, hidden: false, offsetWidth: 100,
    classList: { _s: new Set(), toggle(c, on) { on ? this._s.add(c) : this._s.delete(c); },
      add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, contains(c) { return this._s.has(c); } },
    getAttribute(k) { return this.attrs[k]; },
    setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; },
  });
  const ids = ['komunikasi', 'dokumen', 'ai', 'tampilan-login', 'catatan-riwayat'];
  const tombol = ids.map(id => buatEl('data-admin-submenu', id));
  const panel = ids.map(id => { const e = buatEl('data-admin-panel', id); e.hidden = id !== 'komunikasi'; return e; });
  const document = { querySelectorAll: (sel) => sel.includes('submenu') ? tombol : panel };
  let ADMIN_SUBMENU = 'komunikasi';
  const localStorage = { setItem() {} };
  eval(fn + '\ngantiSubmenuAdmin("ai", tombol[2]);');
  cek('klik AI: hanya panel AI tampil, submenu AI aktif + aria-current',
    panel.filter(p => !p.hidden).length === 1
    && panel[2].hidden === false
    && tombol[2].classList.contains('active')
    && tombol[2].attrs['aria-current'] === 'page'
    && tombol[0].attrs['aria-current'] === undefined
    && ADMIN_SUBMENU === 'ai');
  eval(fn + '\ngantiSubmenuAdmin("catatan-riwayat", tombol[4]);');
  cek('klik Catatan: panel berpindah, yang lain tersembunyi (isian tetap di DOM)',
    panel[4].hidden === false && panel[2].hidden === true
    && panel.length === 5 && ADMIN_SUBMENU === 'catatan-riwayat');
}

// ---------- sandbox Monalisa (pola test-v313) ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v325-'));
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
  const port = 36850 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v325-rahasia-sandbox' };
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

console.log('== Sandbox v3.25: hak akses Admin tidak berubah ==');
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
  cek('Admin TU: data Komunikasi + boleh kelola', x.r.ok && x.body.boleh_kelola === true);
  x = await ambil('/api/admin-fonnte', kepala);
  cek('Kepala: lihat status/log saja, tidak boleh kelola', x.r.ok && x.body.boleh_kelola === false);
  x = await ambil('/api/admin-fonnte', pk);
  cek('PK ditolak membuka Admin (403)', x.r.status === 403, x.r.status);
  x = await ambil('/api/admin-ai', admin);
  cek('Admin TU: data AI penyedia terpilih untuk ringkasan', x.r.ok && !!x.body.ai && !!x.body.ai.penyedia);
  x = await ambil('/api/admin-ai', kepala);
  cek('Kepala ditolak pengaturan AI (Admin TU saja)', x.r.status === 403, x.r.status);
  x = await ambil('/api/admin-slide-login', admin);
  cek('Admin TU: daftar slide untuk ringkasan jumlah aktif', x.r.ok && Array.isArray(x.body.slide));
  x = await ambil('/api/admin-slide-login', pk);
  cek('PK ditolak slide login Admin (403)', x.r.status === 403, x.r.status);
  const rApp = await fetch(sv.base + '/app.js', { headers: H(admin) });
  const teksApp = await rApp.text();
  cek('app.js terlayani v3.25 + submenu Admin lima panel',
    teksApp.includes("const APP_VERSION = 'v3.43';")
    && teksApp.includes('ADMIN_SUBMENU_DEF')
    && teksApp.includes('gantiSubmenuAdmin')
    && teksApp.includes('afRingkasKomunikasi'));
} finally {
  await sv.berhenti();
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
