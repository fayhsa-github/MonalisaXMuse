// Uji v3.02 — (1) Foto Asesmen Manual seperti foto Profil
// Klien 360 (Fayhsa 22 Des 2026 23:26 WIB: klik kotak foto
// untuk ganti/upload foto): kotak bersih tanpa tombol
// terpisah, klik membuka pratinjau Unggah/Ganti/Hapus/
// Download sesuai hak, crop geser-zoom 3:4 + banding Foto
// asli vs Background gradasi + stamp logo Monalisa memakai
// editor/helper foto klien yang sama, form tidak hilang.
// (2) Form asesmen manual (+ terdaftar) desktop lebih lebar
// (23:28 WIB), HP responsif tanpa overflow. (3) Lupa
// password di bawah field Password (23:30 WIB), Tab
// Username/NIP -> Password -> Masuk tanpa tersangkut.
// Data samaran, sandbox database kosong, tanpa Playwright.
// Jalankan: node tools/test-v302.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';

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
const html = readFileSync('public/index.html', 'utf8');
const server = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const seg = (dari, sampai) => {
  const a = app.indexOf(dari);
  const b = sampai ? app.indexOf(sampai, a + 1) : -1;
  return a < 0 ? '' : app.slice(a, b < 0 ? undefined : b);
};

console.log('== Sintaks + versi + definisi ==');
cek('node --check app/server', nodeCheck('public/app.js') && nodeCheck('server.js'));
cek('APP_VERSION v3.05 satu sumber (kunci ulang v3.03)',
  app.includes("const APP_VERSION = 'v3.25';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.02 sesudah v3.01 + aturan hidup',
  arsip.indexOf('## Definisi v3.02') > arsip.indexOf('## Definisi v3.01')
  && agents.includes('Foto Asesmen Manual seperti Profil Klien + form asesmen'));

console.log('== Foto Asesmen Manual klik kotak (statik) ==');
const segForm = seg('async function openAsesmenManualModal', 'function asesmenTabsHTMLV278');
cek('kotak foto manual tombol klik membuka pratinjau',
  segForm.includes('class="as-man-foto-kotak as-man-foto-klik-v302"')
  && segForm.includes('onclick="bukaFotoAsesmenManualV302()"')
  && segForm.includes('title="Klik untuk melihat foto"'));
cek('tombol terpisah lama di bawah kotak foto hilang',
  !app.includes('asesmenManualFotoPilih')
  && !app.includes('asManFotoZoom')
  && !app.includes('asesmenManualHapusBackground')
  && !app.includes('asManBgPanel')
  && !app.includes('asesmenManualFotoPasangGeser')
  && !segForm.includes('Unggah Foto (geser'));
const segBuka = seg('function bukaFotoAsesmenManualV302()', 'function unggahFotoAsesmenManualV302');
cek('pratinjau: Unggah bila kosong, Ganti+Hapus+Download bila ada, hanya berhak',
  segBuka.includes("tombolUnggah('Unggah Foto', 'primary')")
  && segBuka.includes("tombolUnggah('Ganti Foto', 'ghost')")
  && segBuka.includes('hapusFotoAsesmenManualV302()')
  && segBuka.includes('download="Foto Asesmen Manual.jpg"')
  && segBuka.includes('ASESMEN_FORM.fotoManualBolehIsi')
  && segBuka.includes('Belum ada foto asesmen manual.'));
cek('form disimpan utuh + dipulihkan (isian tidak hilang, X kembali ke form)',
  app.includes('function asesmenManualSimpanFormV302()')
  && app.includes('function asesmenManualPulihkanFormV302()')
  && app.includes('ASESMEN_FORM._formTersimpanV302')
  && seg('function closeModal()', '/* ---------- v1.84')
    .includes('asesmenManualPulihkanFormV302()'));
cek('crop editor bersama target manual rasio 3:4 600x800',
  app.includes("bukaEditorCropFoto(input, { jenis: 'manual' })")
  && app.includes("rasio: untukManual ? 3 / 4 : 1")
  && app.includes('crop-manual-v302')
  && app.includes('kanvas.width = untukManual ? 600 : 512')
  && app.includes('kanvas.height = untukManual ? 800 : 512'));
cek('banding background manual: endpoint existing, hasil ber-stamp, asli bersih, Kembali crop',
  app.includes("'/api/asesmen-manual/foto/pratinjau-background'")
  && app.includes('Background Foto Asesmen Manual')
  && app.includes('bg-banding-manual-v302')
  && app.includes('Background gradasi + stamp logo Monalisa')
  && app.includes("onclick=\"tampilEditorCropFoto()\">Kembali</button>")
  && app.includes('Foto asli dipakai. Simpan asesmen manual'));
cek('pilihan/hapus foto masuk form, simpan apa adanya saat Simpan Manual',
  app.includes('ASESMEN_FORM.fotoManualDataUrl = dataUrl')
  && app.includes('const fotoDataUrl = ASESMEN_FORM.fotoManualDataUrl || null;')
  && !app.includes('asesmenManualFotoCrop'));
cek('endpoint pratinjau manual tetap gerbang PK (server tidak dilonggarkan)',
  server.includes("app.post('/api/asesmen-manual/foto/pratinjau-background'")
  && server.includes("req.user.peran !== 'PK'"));

console.log('== Lebar form asesmen (statik) ==');
cek('modal asesmen manual + terdaftar dibuka lebarAsesmen',
  (app.match(/\{ lebarAsesmen: true \}/g) || []).length === 2
  && app.includes("modalElV302.classList.toggle('modal-asesmen-lebar'"));
cek('desktop 1120px, HP layar penuh tanpa overflow horizontal',
  css.includes('.modal.modal-asesmen-lebar{max-width:min(1120px,calc(100vw - 32px))}')
  && css.includes('.modal.modal-asesmen-lebar{max-width:calc(100vw - 16px);width:100%}')
  && css.includes('.modal-asesmen-lebar .modal-body{overflow-x:hidden}'));
cek('kelas lebar dilepas modal lain/pratinjau, pulih bersama form',
  seg('function closeModal()', '/* ---------- v1.84')
    .includes("classList.remove('modal-preview', 'modal-asesmen-lebar')")
  && app.includes("modalEl.classList.remove('modal-asesmen-lebar')")
  && app.includes("modalEl.classList.add('modal-asesmen-lebar')"));

console.log('== Lupa password di bawah Password (statik) ==');
const iUser = html.indexOf('id="lgUser"');
const iPass = html.indexOf('id="lgPass"');
const iLupa = html.indexOf('class="lupa"');
const iMasuk = html.indexOf('id="loginBtn"');
cek('markup: Username -> Password -> Lupa password -> Masuk',
  iUser > 0 && iUser < iPass && iPass < iLupa && iLupa < iMasuk,
  `${iUser}/${iPass}/${iLupa}/${iMasuk}`);
cek('Lupa password tidak di baris label Password lagi',
  !html.includes('<div class="label-row"><label for="lgPass">')
  && html.includes('<div class="lupa-row"><button type="button" class="lupa" tabindex="-1"'));
cek('Tab tidak tersangkut Lupa password, klik tetap toast Admin TU',
  html.includes('tabindex="-1" onclick="toast(\'Untuk reset password, hubungi Admin TU.\');"')
  && css.includes('.auth-v8 .lupa-row{display:flex;justify-content:flex-end'));
cek('paten login utuh: Username/NIP, kutipan PASTI, versi kaki',
  html.includes('Username / NIP') && html.includes('PASTI')
  && html.includes('data-app-version'));

// ---------- server sandbox (database kosong terpisah) ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v302-'));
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
let portBerikut = 35350 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v302-rahasia-sandbox' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_MODEL_BACKGROUND; delete env.MONALISA_PDFKIT_NONAKTIF;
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

console.log('== Sandbox v3.02 ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const appJs = await (await fetch(sv.base + '/app.js')).text();
  const indexHtml = await (await fetch(sv.base + '/')).text();
  const styleCss = await (await fetch(sv.base + '/style.css')).text();
  cek('app.js/index/style terlayani v3.03 (kunci ulang) + lupa di bawah password',
    appJs.includes("const APP_VERSION = 'v3.25';")
    && indexHtml.indexOf('id="lgPass"') < indexHtml.indexOf('class="lupa"')
    && indexHtml.indexOf('class="lupa"') < indexHtml.indexOf('id="loginBtn"')
    && styleCss.includes('.modal.modal-asesmen-lebar{max-width:min(1120px'));
  const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login PK + Admin TU sandbox', pk.ok && admin.ok && pk.id && admin.id);

  // Foto samaran JPEG kecil valid (magic FF D8, >8 byte).
  const fotoSamaran = 'data:image/jpeg;base64,'
    + Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
      Buffer.alloc(64, 7), Buffer.from([0xff, 0xd9])]).toString('base64');
  const buat = await api(sv.base, pk.cookie, 'POST', '/api/asesmen-manual', {
    identitas: { nama: 'Samaran Manual 302', layanan: 'Litmas CB' },
    tgl_pelaksanaan: '2026-12-22', jawaban: {}, demografi: {},
    foto_data_url: fotoSamaran,
  });
  cek('PK simpan asesmen manual berfoto hasil crop/banding',
    buat.ok && buat.json.asesmen && buat.json.asesmen.ada_foto === true,
    `${buat.status} ${buat.teks.slice(0, 200)}`);
  const idManual = buat.json && buat.json.asesmen && buat.json.asesmen.id;
  const detail = await api(sv.base, pk.cookie, 'GET', '/api/asesmen-manual/' + idManual);
  cek('detail manual memuat foto + boleh_isi PK pemilik',
    detail.ok && detail.json.boleh_isi === true
    && detail.json.asesmen.foto_data_url === fotoSamaran);
  const detailAdmin = await api(sv.base, admin.cookie, 'GET', '/api/asesmen-manual/' + idManual);
  cek('Admin TU lihat saja (boleh_isi false, pratinjau tanpa tombol foto)',
    detailAdmin.ok && detailAdmin.json.boleh_isi === false);

  // Pratinjau background manual: Admin ditolak, PK dijawab
  // jujur (model sandbox tidak ada -> belum-aktif / gagal
  // jujur, bukan 403 dan bukan pura-pura berhasil).
  const fdAdmin = new FormData();
  fdAdmin.append('file', new Blob([Buffer.from([0xff, 0xd8, 0xff, 0xd9])],
    { type: 'image/jpeg' }), 'foto-manual.jpg');
  const rAdminBg = await fetch(sv.base + '/api/asesmen-manual/foto/pratinjau-background',
    { method: 'POST', headers: { Cookie: admin.cookie }, body: fdAdmin });
  cek('pratinjau background manual Admin TU 403', rAdminBg.status === 403,
    String(rAdminBg.status));
  const fdPk = new FormData();
  fdPk.append('file', new Blob([Buffer.from([0xff, 0xd8, 0xff, 0xd9])],
    { type: 'image/jpeg' }), 'foto-manual.jpg');
  const rPkBg = await fetch(sv.base + '/api/asesmen-manual/foto/pratinjau-background',
    { method: 'POST', headers: { Cookie: pk.cookie }, body: fdPk });
  const jPkBg = await rPkBg.json().catch(() => ({}));
  cek('pratinjau background manual PK dijawab jujur (bukan 403)',
    rPkBg.status !== 403 && (jPkBg.ok === true || !!jPkBg.kode || !!jPkBg.pesan || !!jPkBg.error),
    `${rPkBg.status} ${JSON.stringify(jPkBg).slice(0, 200)}`);

  const hapusFoto = await api(sv.base, pk.cookie, 'PUT', '/api/asesmen-manual/' + idManual, {
    identitas: { nama: 'Samaran Manual 302', layanan: 'Litmas CB' },
    tgl_pelaksanaan: '2026-12-22', jawaban: {}, demografi: {},
    foto_data_url: null,
  });
  cek('hapus foto dari form tersimpan saat Simpan Manual',
    hapusFoto.ok && hapusFoto.json.asesmen.ada_foto === false,
    `${hapusFoto.status} ${hapusFoto.teks.slice(0, 200)}`);
} finally {
  await sv.berhenti();
}

console.log(`\nHasil v3.02: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
