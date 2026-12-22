// Uji v1.88 — Mode Gelap/Terang + Profil Saya Admin TU
// (permintaan Fayhsa 17 Des 2026). Toggle tersimpan per perangkat,
// bawaan ikut sistem, cetak tetap terang; Admin TU bisa Profil
// Saya (kontak + foto dirinya), field kepegawaian tetap terkunci
// di jalur Profil Saya untuk semua peran, user lain tidak bisa
// mengubah profil Admin TU lewat jalur itu.
// Jalankan dari root salinan uji: node tools/test-v188.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${info}`); }
}
function nodeCheck(p) { try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); return true; } catch { return false; } }
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const srv = readFileSync('server.js', 'utf8');
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const html = readFileSync('public/index.html', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat

console.log('== Sintaks + versi + definisi ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.88';"));
cek('definisi v1.88 ada di AGENTS.md sebelum bagian Sebelum push',
  agents.includes('## Definisi v1.88 — Mode Gelap/Terang + Profil Saya Admin TU')
  && agents.indexOf('## Definisi v1.88') < agents.indexOf('## Sebelum push'));

console.log('== Tema: tombol, simpan, bawaan sistem ==');
cek('script tema awal di head SEBELUM stylesheet (tanpa kedip)',
  html.indexOf("localStorage.getItem('monalisa-tema')") > -1
  && html.indexOf("localStorage.getItem('monalisa-tema')") < html.indexOf('<link rel="stylesheet"')
  && html.includes("matchMedia('(prefers-color-scheme: dark)')")
  && html.includes('document.documentElement.dataset.tema=t'));
cek('tombol toggle topbar + login + ganti password, aria jelas',
  (html.match(/data-tema-toggle/g) || []).length === 3
  && html.includes('class="bar-atas"') /* v1.90: toggle login di bar atas layout v8 */
  && html.includes('aria-label="Aktifkan mode gelap"')
  && html.includes('aria-pressed="false"')
  && html.includes('ikon-bulan') && html.includes('ikon-matahari')
  && html.indexOf('data-tema-toggle') < html.indexOf('id="userChipBtn"'));
cek('pilihan tersimpan localStorage, pilihan user menang atas sistem',
  app.includes("const TEMA_KUNCI_V188 = 'monalisa-tema';")
  && app.includes('localStorage.setItem(TEMA_KUNCI_V188, t)')
  && app.includes('if (!temaPilihanTersimpan()) terapkanTema(e.matches')
  && app.includes("matchMedia('(prefers-color-scheme: dark)')")
  && app.includes('function toggleTema()'));
cek('aria-pressed/label tombol + meta theme-color ikut tema',
  app.includes("btn.setAttribute('aria-pressed', String(gelap))")
  && app.includes("gelap ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'")
  && app.includes('meta[name="theme-color"]'));
cek('transisi tema menghormati prefers-reduced-motion',
  app.includes("matchMedia('(prefers-reduced-motion: reduce)')")
  && css.includes('@media (prefers-reduced-motion:reduce)')
  && css.includes('html.tema-beralih *'));

console.log('== Tema gelap: permukaan + kontras ==');
const blokGelap = css.slice(css.indexOf('html[data-tema="gelap"]{'));
cek('token gelap: latar/kartu/teks/muted/border/dropdown',
  ['--bg:#0A1424', '--card:#12233C', '--ink:#EAF0F8', '--muted:#9FB0C6',
   '--hairline:#243A5C', '--dd-bg:#0E1D33', '--dd-list-bg:#16294A',
   '--dd-item-hover:#243A5C', 'color-scheme:dark']
    .every(k => blokGelap.includes(k)));
cek('permukaan gelap: topbar/sidebar/tabel/modal/form/badge/skeleton',
  ['html[data-tema="gelap"] .topbar{', 'html[data-tema="gelap"] .sidebar{',
   'html[data-tema="gelap"] table{', 'html[data-tema="gelap"] .modal{',
   'html[data-tema="gelap"] .modal-head', 'html[data-tema="gelap"] .badge{',
   'html[data-tema="gelap"] .skeleton{', 'html[data-tema="gelap"] .auth-v8 .gedung{',
   'html[data-tema="gelap"] .auth-v8 .malam', 'html[data-tema="gelap"] button.ghost{'] /* v1.90 kartu login v8 */
    .every(k => css.includes(k)));
cek('grafik ikut tema: donut/bar + Chart.js yang sudah tergambar',
  css.includes('html[data-tema="gelap"] .donut-seg-berakhir{stroke:#7FA8D9}')
  && css.includes('html[data-tema="gelap"] .bar-seg-berakhir{')
  && app.includes('function perbaruiWarnaGrafikTema()')
  && app.includes("ch.canvas.id === 'chPK'")
  && app.includes('style="fill:var(--ink)'));
function luminansi(hex) {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function kontras(a, b) {
  const [x, y] = [luminansi(a), luminansi(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
const pasangan = [
  ['teks utama di latar', '#EAF0F8', '#0A1424'],
  ['teks utama di kartu', '#EAF0F8', '#12233C'],
  ['teks muted di latar', '#9FB0C6', '#0A1424'],
  ['teks muted di kartu', '#9FB0C6', '#12233C'],
  ['teks input', '#EAF0F8', '#0E1D33'],
  ['item dropdown', '#EAF0F8', '#16294A'],
  ['badge hijau', '#6EE7B7', '#0C2E22'],
  ['badge kuning', '#FCD34D', '#33240A'],
  ['badge merah', '#FCA5A5', '#3A1717'],
  ['badge biru', '#7DD3FC', '#0C2A3D'],
  ['badge ungu', '#C4B5FD', '#271C45'],
  ['badge emas', '#E7CE6B', '#332B12'],
  ['tautan di kartu', '#8FB8EC', '#12233C'],
];
for (const [nama, fg, bg] of pasangan) {
  cek(`kontras gelap ${nama} >= 4.5 (${kontras(fg, bg).toFixed(2)})`, kontras(fg, bg) >= 4.5);
}
cek('mode terang tidak diubah: token terang utuh di :root',
  css.includes('--bg:#F6F9FC; --card:#FFFFFF;')
  && css.includes('--ink:#0F172A; --ink-2:#273951; --muted:#64748D;'));
cek('cetak selalu terang + toggle tidak tercetak',
  css.includes('@media print{\n  .tema-toggle{display:none!important}')
  && css.includes('html[data-tema="gelap"] body{background:#fff!important;color:#0F172A!important}')
  && css.includes('html[data-tema="gelap"] #printRoot{background:#fff'));

console.log('== Profil Saya Admin TU (statis) ==');
cek('endpoint profil tanpa gerbang peran (Admin TU termasuk)',
  srv.includes("app.get('/api/profil', requireAuth,")
  && srv.includes("app.put('/api/profil', requireAuth,")
  && srv.includes("app.post('/api/profil/foto', requireAuth,")
  && srv.includes("app.delete('/api/profil/foto', requireAuth,")
  && !/app\.(get|put|post|delete)\('\/api\/profil[^']*', requireAuth, require/.test(srv));
cek('catatan + pesan penolakan Admin TU mengarah Manajemen User',
  app.includes("m.peran === 'ADMIN_TU' ? 'Data kepegawaian di atas diubah lewat Manajemen User")
  && srv.includes('tidak bisa diubah lewat Profil Saya — ubah lewat Manajemen User')
  && srv.includes('tidak bisa diubah sendiri — hubungi Admin TU'));
cek('baris sendiri Manajemen User menampilkan foto profil sendiri',
  app.includes('u.id === saya && ME && ME.foto_url'));


console.log('== Logika tema (simulasi DOM ringan) ==');
{
  const { default: vm } = await import('node:vm');
  function buatLingkungan({ tersimpan = null, sistemGelap = false } = {}) {
    const simpan = new Map(tersimpan ? [['monalisa-tema', tersimpan]] : []);
    const tombol = { attrs: {}, title: '',
      setAttribute(k, v) { this.attrs[k] = v; } };
    const meta = { attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } };
    const docEl = { dataset: {}, style: {},
      classList: { add() {}, remove() {} } };
    let pendengarSistem = null;
    const ctx = {
      console, setTimeout,
      localStorage: {
        getItem: (k) => (simpan.has(k) ? simpan.get(k) : null),
        setItem: (k, v) => simpan.set(k, String(v)),
      },
      document: {
        documentElement: docEl,
        querySelectorAll: (sel) => (sel === '[data-tema-toggle]' ? [tombol] : []),
        querySelector: (sel) => (sel.includes('theme-color') ? meta : null),
      },
      window: null,
    };
    ctx.window = ctx;
    ctx.matchMedia = (q) => ({
      matches: q.includes('dark') ? sistemGelap : false,
      addEventListener: (ev, fn) => { pendengarSistem = fn; },
    });
    vm.createContext(ctx);
    return { ctx, simpan, tombol, meta, docEl,
      ubahSistem: (gelap) => pendengarSistem && pendengarSistem({ matches: gelap }) };
  }
  const skripHead = html.match(/<script>(\/\* v1\.88[\s\S]*?)<\/script>/)[1];
  const segmenApp = app.slice(app.indexOf('const TEMA_KUNCI_V188'),
    app.indexOf('// v1.46 — identitas instansi'));

  let L = buatLingkungan({ sistemGelap: true });
  vm.runInContext(skripHead, L.ctx);
  cek('belum memilih + sistem gelap = gelap sejak head', L.docEl.dataset.tema === 'gelap');
  L = buatLingkungan({ sistemGelap: false });
  vm.runInContext(skripHead, L.ctx);
  cek('belum memilih + sistem terang = terang sejak head', L.docEl.dataset.tema === 'terang');
  L = buatLingkungan({ tersimpan: 'terang', sistemGelap: true });
  vm.runInContext(skripHead, L.ctx);
  cek('pilihan tersimpan terang menang atas sistem gelap', L.docEl.dataset.tema === 'terang');
  L = buatLingkungan({ tersimpan: 'aneh', sistemGelap: true });
  vm.runInContext(skripHead, L.ctx);
  cek('nilai tersimpan tidak dikenal = ikut sistem', L.docEl.dataset.tema === 'gelap');

  L = buatLingkungan({ sistemGelap: false });
  vm.runInContext(skripHead, L.ctx);
  vm.runInContext(segmenApp, L.ctx);
  cek('awal terang: aria-pressed false + label aktifkan gelap',
    L.tombol.attrs['aria-pressed'] === 'false'
    && L.tombol.attrs['aria-label'] === 'Aktifkan mode gelap');
  L.ctx.toggleTema();
  cek('toggle ke gelap tersimpan di localStorage + aria ikut',
    L.docEl.dataset.tema === 'gelap' && L.simpan.get('monalisa-tema') === 'gelap'
    && L.tombol.attrs['aria-pressed'] === 'true'
    && L.tombol.attrs['aria-label'] === 'Aktifkan mode terang'
    && L.meta.attrs.content === '#0A1424');
  L.ubahSistem(false);
  cek('sistem berubah tidak menimpa pilihan user', L.docEl.dataset.tema === 'gelap');
  L.ctx.toggleTema();
  cek('toggle balik ke terang tersimpan',
    L.docEl.dataset.tema === 'terang' && L.simpan.get('monalisa-tema') === 'terang');

  L = buatLingkungan({ sistemGelap: false });
  vm.runInContext(skripHead, L.ctx);
  vm.runInContext(segmenApp, L.ctx);
  L.ubahSistem(true);
  cek('belum memilih: sistem berubah ke gelap diikuti live',
    L.docEl.dataset.tema === 'gelap' && !L.simpan.has('monalisa-tema'));
}

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v188-'));
  cpSync(path.join(akar, 'server.js'), path.join(dir, 'server.js'));
  cpSync(path.join(akar, 'hari-libur-skb-2026-2027.json'), path.join(dir, 'hari-libur-skb-2026-2027.json'));
  cpSync(path.join(akar, 'lib'), path.join(dir, 'lib'), { recursive: true });
  cpSync(path.join(akar, 'db'), path.join(dir, 'db'), { recursive: true });
  cpSync(path.join(akar, 'public'), path.join(dir, 'public'), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'),
    path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  return dir;
}
let portBerikut = 32888 + Math.floor(Math.random() * 300);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v188', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.FONNTE_MOCK_MODE; delete env.MONALISA_CONFIG_INSTANSI;
  const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 180000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null) throw new Error('server uji mati saat start:\n' + keluaran.slice(-2000));
    try { const r = await fetch(base + '/'); if (r.ok) break; } catch (e) { /* belum siap */ }
    await tidur(500);
  }
  await tidur(300);
  return {
    base, dir,
    async berhenti() {
      anak.kill('SIGTERM');
      const batasMati = Date.now() + 10000;
      while (anak.exitCode === null && Date.now() < batasMati) await tidur(200);
      if (anak.exitCode === null) anak.kill('SIGKILL');
    },
  };
}
async function loginMentah(base, username, password) {
  const r = await fetch(base + '/api/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const cookie = (r.headers.get('set-cookie') || '').split(';')[0];
  return { ok: r.ok, status: r.status, cookie, body: await r.json().catch(() => ({})) };
}
async function login(base, username, password) {
  let hasil = await loginMentah(base, username, password);
  if (!hasil.ok) hasil = await loginMentah(base, username, password + 'X1');
  if (hasil.ok && hasil.body.user && hasil.body.user.must_change_password) {
    await fetch(base + '/api/change-password', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: hasil.cookie },
      body: JSON.stringify({ lama: password, baru: password + 'X1' }),
    });
    hasil = await loginMentah(base, username, password + 'X1');
  }
  hasil.id = hasil.body.user && hasil.body.user.id;
  hasil.peran = hasil.body.user && hasil.body.user.peran;
  return hasil;
}
async function api(base, cookie, method, url, body) {
  const r = await fetch(base + url, {
    method, headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}
async function unggahFoto(base, cookie, bytes, nama, mime) {
  const fd = new FormData();
  fd.append('file', new Blob([bytes], { type: mime }), nama);
  const r = await fetch(base + '/api/profil/foto', { method: 'POST', headers: { Cookie: cookie }, body: fd });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}
const PNG_1PX = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=',
  'base64');

console.log('== Sandbox: Profil Saya Admin TU ==');
{
  const dir = buatSandbox();
  const sv = await jalankanServer(dir);
  try {
    const admin = await login(sv.base, 'admin', 'admin123');
    const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
    const kepala = await login(sv.base, 'kepala', 'kepala123');
    cek('login Admin TU + PK + Kepala', [admin, pk, kepala].every(x => x.ok && x.id)
      && admin.peran === 'ADMIN_TU');

    const awal = (await api(sv.base, admin.cookie, 'GET', '/api/profil')).json;
    cek('Admin TU GET /api/profil = dirinya sendiri',
      awal.user.id === admin.id && awal.user.peran === 'ADMIN_TU' && awal.user.foto_url === null);

    const ubah = await api(sv.base, admin.cookie, 'PUT', '/api/profil', {
      no_telp: '081234567890', email: 'admin.tu@contoh.com',
      email_google: 'admin.tu@gmail.com', alamat: 'Jl. Contoh No. 1, Jakarta Barat',
    });
    cek('Admin TU ubah HP/email/email Google/alamat dirinya',
      ubah.ok && ubah.json.user.no_telp === '6281234567890'
      && ubah.json.user.email === 'admin.tu@contoh.com'
      && ubah.json.user.email_google === 'admin.tu@gmail.com'
      && ubah.json.user.alamat === 'Jl. Contoh No. 1, Jakarta Barat',
      JSON.stringify(ubah.json));
    const bacaLagi = (await api(sv.base, admin.cookie, 'GET', '/api/profil')).json;
    cek('perubahan kontak Admin TU tersimpan + terbaca lagi',
      bacaLagi.user.email === 'admin.tu@contoh.com' && bacaLagi.user.no_telp === '6281234567890');

    const up = await unggahFoto(sv.base, admin.cookie, PNG_1PX, 'foto-admin.png', 'image/png');
    cek('Admin TU unggah foto profil dirinya',
      up.ok && up.json.foto_url && up.json.foto_url.startsWith('/api/profil/foto?v='),
      JSON.stringify(up.json));
    const sajian = await fetch(sv.base + up.json.foto_url, { headers: { Cookie: admin.cookie } });
    cek('foto Admin TU tersaji untuk dirinya + no-store',
      sajian.ok && (sajian.headers.get('cache-control') || '').includes('no-store'));
    const meAdmin = (await api(sv.base, admin.cookie, 'GET', '/api/me')).json;
    cek('/api/me Admin TU membawa foto_url (badge topbar/sidebar)',
      meAdmin.user.foto_url === up.json.foto_url);
    const hapus = await api(sv.base, admin.cookie, 'DELETE', '/api/profil/foto');
    cek('Admin TU hapus foto profil dirinya',
      hapus.ok && hapus.json.user.foto_url === null);
    const sesudahHapus = await fetch(sv.base + '/api/profil/foto', { headers: { Cookie: admin.cookie } });
    cek('foto Admin TU sesudah hapus -> 404', sesudahHapus.status === 404);

    for (const [field, nilai] of [['nip', '199001012015011001'], ['peran', 'KEPALA'],
      ['nama', 'Nama Baru'], ['jabatan', 'Kepala Bapas'], ['seksi', 'BKD'],
      ['pangkat_golongan', 'Pembina (IV/a)'], ['bagian', 'Tata Usaha'], ['aktif', 0]]) {
      const tolak = await api(sv.base, admin.cookie, 'PUT', '/api/profil', { [field]: nilai });
      cek(`Admin TU field terkunci ${field} ditolak server (arah Manajemen User)`,
        tolak.status === 400 && /Manajemen User/.test(tolak.json.error || ''),
        JSON.stringify(tolak.json));
    }
    const tetap = (await api(sv.base, admin.cookie, 'GET', '/api/profil')).json;
    cek('data kepegawaian Admin TU tidak berubah oleh percobaan di atas',
      tetap.user.peran === 'ADMIN_TU' && tetap.user.nama === awal.user.nama
      && !tetap.user.nip);

    const pkCoba = await api(sv.base, pk.cookie, 'PUT', '/api/profil',
      { id: admin.id, email: 'diubah.pk@contoh.com' });
    cek('PK tidak bisa mengubah profil Admin TU lewat Profil Saya (id orang lain)',
      pkCoba.status === 403, JSON.stringify(pkCoba.json));
    const pkFotoAdmin = await fetch(sv.base + '/api/profil/foto', { headers: { Cookie: pk.cookie } });
    cek('PK tidak bisa membaca foto Admin TU lewat /api/profil/foto (miliknya sendiri kosong)',
      pkFotoAdmin.status === 404);
    const adminSesudah = (await api(sv.base, admin.cookie, 'GET', '/api/profil')).json;
    cek('email Admin TU utuh sesudah percobaan PK',
      adminSesudah.user.email === 'admin.tu@contoh.com');

    const pkUbah = await api(sv.base, pk.cookie, 'PUT', '/api/profil',
      { email: 'pk@contoh.com' });
    cek('PK tetap bisa Profil Saya (tidak regresi)',
      pkUbah.ok && pkUbah.json.user.email === 'pk@contoh.com');
    const kepalaUbah = await api(sv.base, kepala.cookie, 'PUT', '/api/profil',
      { email: 'kepala@contoh.com' });
    cek('Kepala tetap bisa Profil Saya dirinya (aturan existing)',
      kepalaUbah.ok && kepalaUbah.json.user.email === 'kepala@contoh.com');
    const kepalaTerkunci = await api(sv.base, kepala.cookie, 'PUT', '/api/profil',
      { peran: 'ADMIN_TU' });
    cek('Kepala field terkunci tetap ditolak (arah Admin TU)',
      kepalaTerkunci.status === 400 && /hubungi Admin TU/.test(kepalaTerkunci.json.error || ''));

    const halaman = await (await fetch(sv.base + '/')).text();
    cek('halaman tersaji memuat script tema + tombol toggle',
      halaman.includes("localStorage.getItem('monalisa-tema')")
      && halaman.includes('data-tema-toggle'));
  } finally {
    await sv.berhenti();
  }
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
