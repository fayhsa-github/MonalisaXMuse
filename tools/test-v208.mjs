// Uji v2.08 — spesimen tanda tangan Profil Saya (canvas
// transparan, tertempel di semua dokumen berposisi TTD PK,
// absensi Sidang TPP tanpa canvas per sidang) + loading awal
// benar-benar hilang (overlay hanya sesudah login eksplisit,
// boot sesi aktif langsung aplikasi, penjaga inline mandiri,
// aset berversi). Permintaan Fayhsa 19 Des 2026.
// Tanpa Playwright: statis + vm penjaga inline + server sandbox.
// Jalankan dari root salinan uji: node tools/test-v208.mjs
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, readdirSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { DatabaseSync } from 'node:sqlite';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const srv = readFileSync('server.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const html = readFileSync('public/index.html', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat
const schema = readFileSync('db/schema.sql', 'utf8');
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.09',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.09';"));
cek('definisi v2.08 di AGENTS.md sesudah v2.07, sebelum Sebelum push',
  agents.indexOf('## Definisi v2.08') > agents.indexOf('## Definisi v2.07')
  && agents.indexOf('## Definisi v2.08') < agents.indexOf('## Sebelum push')
  && agents.includes('spesimenTtdPngBufferV208')
  && agents.includes('boot sesi masih'));
cek('tanpa dependensi baru (package.json tetap 9 dependensi existing)',
  Object.keys(pkg.dependencies).length === 9);
cek('kurung CSS seimbang', (css.match(/{/g) || []).length === (css.match(/}/g) || []).length);

console.log('== Statis: spesimen Profil Saya ==');
cek('UI: seksi spesimen + canvas + Bersihkan/Simpan/Hapus + pratinjau',
  app.includes('<h3>Spesimen Tanda Tangan</h3>')
  && app.includes('id="spesimenCanvas"')
  && app.includes('onclick="bersihkanCanvasSpesimen()"')
  && app.includes('onclick="simpanSpesimenTtd()"')
  && app.includes('onclick="hapusSpesimenTtd()"')
  && app.includes('class="spesimen-preview"')
  && app.includes('Hanya Anda yang bisa membuat, mengganti, dan menghapus spesimen Anda'));
cek('canvas transparan pointer jari+mouse, hasil dipangkas, kirim PNG',
  app.includes('function pasangCanvasSpesimenV208()')
  && app.includes("cv.addEventListener('pointerdown'")
  && app.includes("cv.addEventListener('pointermove'")
  && app.includes('function pngSpesimenTerpangkasV208(cv)')
  && app.includes("api('/api/profil/spesimen-ttd'")
  && !app.includes('spesimenCanvas") && ctx.fillStyle'));
cek('server: migrasi + schema + endpoint pemilik saja + validasi PNG',
  srv.includes('function migrateV208()') && srv.includes('migrateV208();')
  && schema.includes('spesimen_ttd_path TEXT')
  && srv.includes("app.put('/api/profil/spesimen-ttd', requireAuth")
  && srv.includes("app.get('/api/profil/spesimen-ttd', requireAuth")
  && srv.includes("app.delete('/api/profil/spesimen-ttd', requireAuth")
  && srv.includes('function pngSpesimenSahV208(v)')
  && srv.includes('Spesimen tanda tangan hanya bisa diubah untuk akun Anda sendiri')
  && srv.includes("folderSpesimenTtdV208(req.user.id)"));
cek('audit tanpa isi gambar + field terlindungi di PUT profil',
  srv.includes("klas.segmen.includes('spesimen-ttd')")
  && srv.includes('isi gambar tidak dicatat')
  && srv.includes("spesimen_ttd_path: 'Spesimen tanda tangan'"));
cek('fondasi surat penerimaan: helper PNG backend satu pintu',
  srv.includes('function spesimenTtdPngBufferV208(userId)')
  && srv.includes('function imgSpesimenTtdV208(userId, gaya, label)'));

console.log('== Statis: tertempel di dokumen + sidang tanpa canvas ==');
cek('dokumen server: orientasi/kartu tercatat + rekap + laporan BA + surat tugas',
  (srv.match(/imgSpesimenTtdV208\(/g) || []).length >= 5
  && srv.includes('r.tercatat && pk.id ? imgSpesimenTtdV208(pk.id')
  && srv.includes('spesimenTtdDataUrlV208(id)')
  && srv.includes('imgSpesimenTtdV208(r.user_id')
  && srv.includes('imgSpesimenTtdV208(pk.id, \'max-width:190px'));
cek('kartu baris mendatang kosong + saksi orang lain tidak ditempeli',
  srv.includes('baris mendatang sengaja kosong')
  && srv.includes('!o.saksi_pk || o.saksi_pk === pk.nama'));
cek('cetakV16: spesimen akun login bila PK, selain itu ruang kosong',
  app.includes("const sayaPk = ME && ME.peran === 'PK';")
  && app.includes('ME.spesimen_ttd_url')
  && app.includes('${ttdPkHTML}'));
cek('absensi sidang: canvas per sidang hilang, teks wajib TTD hilang',
  !app.includes('sdTtdPk') && !app.includes('initCanvasTtdPk')
  && !app.includes('wajib tanda tangan') && !srv.includes('wajib tanda tangan')
  && app.includes('spesimen tanda tangan dari Profil Saya tertempel di Berita Acara')
  && srv.includes('tanda tangan canvas per sidang TIDAK wajib lagi'));
cek('tanda tangan lama tetap tersimpan (tidak dihapus isian baru)',
  srv.includes('tanda tangan canvas lama tidak dihapus oleh isian'));

console.log('== Statis: loading awal benar-benar hilang ==');
cek('overlay hanya dariLogin eksplisit; boot sesi aktif tanpa overlay',
  app.includes('async function start(dariLogin) {')
  && app.includes('if (dariLogin) tampilkanLoadingSetelahLoginV206();')
  && (app.match(/start\(true\)/g) || []).length === 2
  && app.includes('else start(); // v2.08 sesi aktif: langsung aplikasi, TANPA overlay loading awal')
  && (app.match(/tampilkanLoadingSetelahLoginV206\(\);/g) || []).length === 1);
cek('penjaga inline mandiri: cap sengaja + batas 6 detik (v2.09)',
  html.includes('penjaga overlay mandiri')
  && html.includes('var sengajaSah=sengaja>0&&(Date.now()-sengaja<6000)&&shellTampil&&!loginTampil;')
  && html.indexOf('penjaga overlay mandiri') < html.indexOf('vendor/dayjs.min.js'));
cek('CSS failsafe overlay 6 detik + overlay mulai gone',
  css.includes('#loadingOverlay:not(.gone){animation:lepasOverlayV207 .01s linear 6s forwards}')
  && html.includes('<div id="loadingOverlay" class="gone" hidden style="display:none"'));
cek('URL aset berversi cap ubah berkas dari server',
  srv.includes('const capAset = (nama) =>')
  && srv.includes('const asetBerversi = [') && srv.includes("'gedung-login.jpg'"));

// Penjaga inline dijalankan di vm dengan DOM tiruan.
console.log('== Perilaku vm: penjaga overlay inline ==');
{
  const m = html.match(/<script>\(function\(\)\{\n\/\* v2\.09 penjaga overlay[\s\S]*?\}\)\(\);<\/script>/);
  cek('skrip penjaga inline ditemukan utuh di index', !!m);
  const buatEl = (kelas) => {
    const s = new Set(kelas);
    return { classList: {
      contains: (c) => s.has(c),
      add: (...cs) => cs.forEach(c => s.add(c)),
      remove: (...cs) => cs.forEach(c => s.delete(c)),
    }, _set: s, hidden: false, style: { display: '' }, dataset: {} };
  };
  const jalankan = (kelasLogin, kelasShell, kelasOv, putaran) => {
    const els = { loginView: buatEl(kelasLogin), appShell: buatEl(kelasShell),
      changePwView: buatEl(['hidden']), loadingOverlay: buatEl(kelasOv) };
    let intervalFn = null;
    const ctx = vm.createContext({
      document: { getElementById: (id) => els[id] || null },
      window: { addEventListener: () => {} },
      setInterval: (fn) => { intervalFn = fn; return 1; },
      setTimeout: () => 2, Date, console,
    });
    vm.runInContext(m[0].replace(/^<script>|<\/script>$/g, ''), ctx);
    for (let i = 0; i < putaran; i++) intervalFn();
    return els;
  };
  // Overlay tampil + form login tampil + aplikasi belum: langsung hilang.
  let els = jalankan(['auth-v8', 'anim-masuk-siap'], ['hidden'], [], 1);
  cek('vm overlay di atas form login: disembunyikan + gerbang form dilepas',
    els.loadingOverlay._set.has('gone')
    && !els.loginView._set.has('anim-masuk-siap')
    && els.loginView._set.has('anim-masuk-jalan'));
  // v2.09 overlay sesudah login tanpa cap sengaja = tidak sah,
  // penjaga melepasnya (app.js v2.09 selalu memasang cap).
  els = jalankan(['hidden'], [], [], 2);
  cek('vm overlay tanpa cap sengaja: dilepas penjaga (v2.09)',
    els.loadingOverlay._set.has('gone'));
}

// ---------- server sandbox ----------
console.log('== Server sandbox ==');
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v208-'));
  for (const f of ['server.js', 'hari-libur-skb-2026-2027.json']) cpSync(path.join(akar, f), path.join(dir, f));
  for (const d of ['lib', 'db', 'public']) cpSync(path.join(akar, d), path.join(dir, d), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'), path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  return dir;
}
async function jalankanServer(dir) {
  const port = 33208 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v208', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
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
      cookie: (r.headers.getSetCookie ? r.headers.getSetCookie() : [r.headers.get('set-cookie') || ''])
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
  h.nama = h.body.user && h.body.user.nama;
  return h;
}
async function api(base, cookie, method, url, body) {
  const r = await fetch(base + url, { method,
    headers: { Cookie: cookie, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks, headers: r.headers };
}
// PNG transparan 200x80 bergoresan (fixture uji, bukan tanda tangan asli).
const SPESIMEN_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMgAAABQCAYAAABcbTqwAAABaklEQVR4nO3PwYkQARQFQe8GYR7mn5fCPwwsuHpRfNNURdD95QsAAAAAAAAAAAAAAAAAAAB84uu37z/+d8Pf4GNL5eNGCjM+tlQ+npG3z/jYUvn4MPLmIR9bKh+/HHnjjI8tlY9TmfGxpfJxPpt525CPLZWPU5nxsaXy8agM+dhS+TiVGR9bKh+nMuNjS+XjVGZ8bKl8PCpDPrZUPk5lxseWysfjd0NvmvKxpfJxKjM+tlQ+zp9m3jLkY0vl41GZ8bGl8nEqMz62VD4+qAz52FL5OJUZH1sqH4/KkI8tlY9TmfGxpfJxKjM+tlQ+HpUhH1sqH6cy42NL5eNRGfKxpfJxKjM+tlQ+TmXGx5bKx6My5GNL5eNUZnxsqXw8KjM+tlQ+TmXEx5bKx6mM+NhS+XhURnxsqXycyoiPLZUPAAAAAAAAAAAAAAAAAAAA/o2f2blrBERe+i0AAAAASUVORK5CYII=';

const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const halaman = await (await fetch(sv.base + '/')).text();
  cek('halaman tersaji: overlay gone + aset berversi + penjaga inline',
    halaman.includes('<div id="loadingOverlay" class="gone" hidden style="display:none"')
    && /style\.css\?v=\d+/.test(halaman) && /app\.js\?v=\d+/.test(halaman)
    && halaman.includes('penjaga overlay mandiri')
    && halaman.includes('id="lgUser"'));
  const admin = await login(sv.base, 'admin', 'admin123');
  let nUser = 0;
  const buatUser = async (username, nama, peran) => {
    await api(sv.base, admin.cookie, 'POST', '/api/users',
      { username, password: 'uji12345', nama, peran, seksi: 'BKD',
        nip: '199001012020012' + String(++nUser).padStart(3, '0'),
        jabatan_fungsional: peran === 'PK' ? 'PK_MUDA' : null });
    return login(sv.base, username, 'uji12345');
  };
  const pk = await buatUser('pk208', 'PK Uji 208', 'PK');
  const pkLain = await buatUser('pklain208', 'PK Lain 208', 'PK');
  const operator = await buatUser('operator208', 'Operator Uji 208', 'PK');
  cek('login admin + PK + PK lain + operator', admin.ok && pk.ok && pkLain.ok && operator.ok);
  const fungsiRows = ((await api(sv.base, admin.cookie, 'GET', '/api/fungsi')).json || {}).fungsi || [];
  const opId = (fungsiRows.find(f => f.kode === 'OPERATOR_TPP') || {}).id;
  await api(sv.base, admin.cookie, 'POST', `/api/users/${operator.id}/fungsi`, { fungsi_id: opId });

  console.log('== Spesimen: simpan/pratinjau/ganti/hapus + keamanan ==');
  let r = await api(sv.base, pk.cookie, 'GET', '/api/profil/spesimen-ttd');
  cek('belum punya spesimen: pratinjau 404', r.status === 404);
  r = await api(sv.base, pk.cookie, 'PUT', '/api/profil/spesimen-ttd',
    { tanda_tangan: 'data:image/png;base64,bukanpng' });
  cek('PNG tidak sah ditolak 400', r.status === 400, r.teks.slice(0, 200));
  r = await api(sv.base, pk.cookie, 'PUT', '/api/profil/spesimen-ttd',
    { id: pkLain.id, tanda_tangan: SPESIMEN_PNG });
  cek('menyimpan atas nama user lain ditolak 403', r.status === 403, r.teks.slice(0, 200));
  r = await api(sv.base, pk.cookie, 'PUT', '/api/profil/spesimen-ttd',
    { tanda_tangan: SPESIMEN_PNG });
  cek('simpan spesimen berhasil, user membawa url pratinjau', r.ok
    && r.json.user.ada_spesimen_ttd === true
    && String(r.json.spesimen_ttd_url || '').startsWith('/api/profil/spesimen-ttd?v='),
    r.teks.slice(0, 250));
  const ambilPng = async (cookie) => {
    const rr = await fetch(sv.base + '/api/profil/spesimen-ttd', { headers: { Cookie: cookie } });
    return { status: rr.status, tipe: rr.headers.get('content-type'),
      buf: Buffer.from(await rr.arrayBuffer()) };
  };
  const pngSaya = await ambilPng(pk.cookie);
  cek('pratinjau pemilik: PNG transparan utuh kembali',
    pngSaya.status === 200 && pngSaya.tipe.includes('image/png')
    && pngSaya.buf[0] === 0x89 && pngSaya.buf.length > 100);
  const pngOrangLain = await ambilPng(pkLain.cookie);
  cek('PK lain tidak bisa mengambil spesimen PK (endpoint hanya akun sendiri)',
    pngOrangLain.status === 404);
  const profilLain = await api(sv.base, pkLain.cookie, 'GET', '/api/profil');
  cek('profil PK lain tidak membawa spesimen PK', !profilLain.json.user.spesimen_ttd_url
    && profilLain.json.user.ada_spesimen_ttd === false);
  // Berkas terklasifikasi per pengguna.
  const folderPk = path.join(dir, 'uploads', 'pengguna', String(pk.id), 'spesimen-ttd');
  cek('berkas spesimen di uploads/pengguna/<id>/spesimen-ttd/',
    existsSync(folderPk) && readdirSync(folderPk).some(f => f.endsWith('.png')));
  // Audit tanpa isi gambar.
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const audit = db.prepare(`SELECT detail FROM audit_log WHERE jalur LIKE '%spesimen-ttd%'`).all();
  cek('audit log spesimen tercatat tanpa isi gambar/base64',
    audit.length >= 1 && audit.every(a => !String(a.detail || '').includes('base64')
      && !String(a.detail || '').includes('iVBOR')));
  const kolom = db.prepare('PRAGMA table_info(users)').all().map(c => c.name);
  cek('kolom spesimen ada di users (migrasi jalan di DB segar)',
    kolom.includes('spesimen_ttd_path') && kolom.includes('spesimen_ttd_diubah_pada'));

  console.log('== Dokumen: orientasi/kartu + surat tugas tertempel ==');
  const kini = new Date();
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const tglMulai = iso(new Date(kini.getFullYear(), kini.getMonth() - 2, 10));
  const tglAkhir = iso(new Date(kini.getFullYear() + 1, kini.getMonth(), 10));
  const tglCatat = iso(new Date(kini.getFullYear(), kini.getMonth() - 1, 10));
  const klienId = db.prepare(`INSERT INTO klien (nama,kategori,no_registrasi,no_register_lama,jenis_program,pk_id,status,tgl_mulai,tgl_akhir)
    VALUES ('Klien Uji 208','Dewasa','REG-2026-208','PB.208/2026','PB',?,'Pembimbingan',?,?)`)
    .run(pk.id, tglMulai, tglAkhir).lastInsertRowid;
  db.prepare(`INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,pk_id,status,tgl_mulai,tgl_akhir)
    VALUES (?,'PASCA_AJUDIKASI','Pembimbingan','PB',?,'Aktif',?,?)`).run(klienId, pk.id, tglMulai, tglAkhir);
  db.prepare(`INSERT INTO penjamin (klien_id,nama,hubungan,status) VALUES (?,'Penjamin 208','Istri','Aktif')`).run(klienId);
  db.prepare(`INSERT INTO orientasi (klien_id,tgl_orientasi,hak_dijelaskan,kewajiban_dijelaskan,larangan_dijelaskan,sanksi_dijelaskan,saksi_penjamin,saksi_pk,no_kartu_pembimbingan)
    VALUES (?,?,1,1,1,1,'Penjamin 208','PK Uji 208','KB-208-001')`).run(klienId, tglMulai);
  db.prepare(`INSERT INTO jadwal (klien_id,jenis,tanggal,keterangan,status,tanggal_wajib_lapor_turunan)
    VALUES (?,'Wajib Lapor',?,'Hadir tepat waktu 208','Hadir',?)`).run(klienId, tglCatat, tglCatat);
  const alurId = db.prepare(`INSERT INTO alur_kasus (klien_id,pk_id,jenis_usulan,tahap,status) VALUES (?,?,'Pembimbingan','PELAKSANAAN','BERJALAN')`)
    .run(klienId, pk.id).lastInsertRowid;
  const stId = db.prepare(`INSERT INTO surat_tugas (alur_id,klien_id,pk_id,nomor,jenis_layanan,tgl_terbit,status)
    VALUES (?,?,?,'ST-208-001','Pembimbingan',?,'DRAFT')`).run(alurId, klienId, pk.id, iso(kini)).lastInsertRowid;
  db.close();
  const b64Spesimen = SPESIMEN_PNG.split(',')[1];
  let dok = await api(sv.base, pk.cookie, 'GET', `/api/klien/${klienId}/dokumen-pembimbingan?jenis=orientasi`);
  cek('dokumen orientasi: spesimen PK tertempel di posisi PK',
    dok.ok && dok.teks.includes(b64Spesimen) && dok.teks.includes('PK Uji 208'),
    dok.teks.slice(0, 200));
  dok = await api(sv.base, pk.cookie, 'GET', `/api/klien/${klienId}/dokumen-pembimbingan?jenis=kartu`);
  const imgKartu = (dok.teks.match(/data:image\/png;base64,/g) || []).length;
  cek('kartu: spesimen di posisi PK + baris tercatat saja (mendatang kosong)',
    dok.ok && imgKartu === 2 && dok.teks.includes('baris mendatang sengaja kosong'),
    'img=' + imgKartu);
  dok = await api(sv.base, pk.cookie, 'GET', `/api/surat-tugas/${stId}/cetak`);
  cek('surat tugas cetak: spesimen PK tertempel', dok.ok && dok.teks.includes(b64Spesimen));

  console.log('== Sidang TPP: Hadir tanpa canvas, spesimen di rekap/BA ==');
  const kemarin = iso(new Date(Date.now() - 86400000));
  const jadwal = await api(sv.base, operator.cookie, 'POST', '/api/sidang',
    { jenis_sidang: 'LITMAS', tanggal: kemarin, waktu: '09:00', tempat: 'Ruang Sidang Uji 208' });
  const sidangId = jadwal.json.id;
  const db2 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const litId = db2.prepare(`INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,status,jenis_litmas,pk_id)
    VALUES (?,'208/Lit.PB/10/I/2027','Lapas Contoh 208',?,'Selesai','PB',?)`).run(klienId, kemarin, pk.id).lastInsertRowid;
  db2.prepare(`INSERT INTO sidang_klien (sidang_id,litmas_id,klien_id,keputusan,jenis_usulan,asal_permohonan)
    VALUES (?,?,?,'Diajukan','PB','Lapas Contoh 208')`).run(sidangId, litId, klienId);
  const klien2 = db2.prepare(`INSERT INTO klien (nama,kategori,no_registrasi,jenis_program,pk_id)
    VALUES ('Klien Lain 208','Dewasa','REG-208-2','PB',?)`).run(pkLain.id).lastInsertRowid;
  const lit2 = db2.prepare(`INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,status,jenis_litmas,pk_id)
    VALUES (?,'209/Lit.PB/10/I/2027','Lapas Contoh 208',?,'Selesai','PB',?)`).run(klien2, kemarin, pkLain.id).lastInsertRowid;
  db2.prepare(`INSERT INTO sidang_klien (sidang_id,litmas_id,klien_id,keputusan,jenis_usulan,asal_permohonan)
    VALUES (?,?,?,'Diajukan','PB','Lapas Contoh 208')`).run(sidangId, lit2, klien2);
  db2.close();
  await api(sv.base, operator.cookie, 'PUT', `/api/sidang/${sidangId}`,
    { berita_acara: 'Sidang dibuka, keputusan diambil 208.' });
  r = await api(sv.base, pk.cookie, 'PUT', `/api/sidang/${sidangId}/tanggapan-pk`,
    { kehadiran: 'Hadir', tanggapan: 'Setuju berita acara 208.' });
  cek('PK Hadir cukup tanggapan, tanpa canvas diterima', r.ok
    && r.json.kehadiran_saya === 'Hadir', r.teks.slice(0, 200));
  r = await api(sv.base, pkLain.cookie, 'PUT', `/api/sidang/${sidangId}/tanggapan-pk`,
    { kehadiran: 'Hadir', tanggapan: 'Setuju juga 208.' });
  cek('PK lain Hadir tanpa spesimen tetap diterima', r.ok);
  const detOp = await api(sv.base, operator.cookie, 'GET', `/api/sidang/${sidangId}`);
  const barisPk = (detOp.json.rekap_absensi_pk || []).find(x => x.pk_nama === 'PK Uji 208');
  const barisLain = (detOp.json.rekap_absensi_pk || []).find(x => x.pk_nama === 'PK Lain 208');
  cek('rekap: PK ber-spesimen tertempel, PK tanpa spesimen kosong',
    !!barisPk && String(barisPk.tanda_tangan || '').includes(b64Spesimen)
    && !!barisLain && !barisLain.tanda_tangan,
    JSON.stringify(detOp.json.rekap_absensi_pk).slice(0, 300));
  dok = await api(sv.base, operator.cookie, 'GET', `/api/sidang/${sidangId}/rekap-absensi-pk`);
  cek('cetak rekap absensi: spesimen tertempel + teks spesimen Profil',
    dok.ok && dok.teks.includes(b64Spesimen)
    && dok.teks.includes('spesimen di Profil Saya'));
  dok = await api(sv.base, operator.cookie, 'GET', `/api/sidang/${sidangId}/laporan`);
  cek('laporan/Berita Acara sidang: spesimen PK Hadir tertempel',
    dok.ok && dok.teks.includes(b64Spesimen) && dok.teks.includes('Absensi'));
  // Tanda tangan lama tetap tampil, tidak tertimpa spesimen.
  const TTD_LAMA = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=';
  r = await api(sv.base, pk.cookie, 'PUT', `/api/sidang/${sidangId}/tanggapan-pk`,
    { kehadiran: 'Hadir', tanggapan: 'Revisi tanggapan 208.', tanda_tangan: TTD_LAMA });
  cek('kiriman tanda tangan lama sah tetap diterima', r.ok
    && r.json.tanda_tangan_saya === TTD_LAMA);
  r = await api(sv.base, pk.cookie, 'PUT', `/api/sidang/${sidangId}/tanggapan-pk`,
    { kehadiran: 'Hadir', tanggapan: 'Revisi kedua 208.' });
  cek('isian baru tanpa canvas tidak menghapus tanda tangan lama',
    r.ok && r.json.tanda_tangan_saya === TTD_LAMA, r.teks.slice(0, 200));

  console.log('== Hapus spesimen: dokumen kembali kosong ==');
  r = await api(sv.base, pk.cookie, 'DELETE', '/api/profil/spesimen-ttd');
  cek('hapus spesimen berhasil', r.ok && r.json.user.ada_spesimen_ttd === false);
  const pngSesudahHapus = await ambilPng(pk.cookie);
  cek('pratinjau sesudah hapus 404', pngSesudahHapus.status === 404);
  dok = await api(sv.base, pk.cookie, 'GET', `/api/klien/${klienId}/dokumen-pembimbingan?jenis=orientasi`);
  cek('orientasi sesudah hapus: ruang TTD kosong, nama tetap, tanpa karangan',
    dok.ok && !dok.teks.includes(b64Spesimen) && dok.teks.includes('PK Uji 208'));
} finally { await sv.berhenti(); }

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
