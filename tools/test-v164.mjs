// Uji v1.64 — Profil Saya: Foto + Data Kontak (permintaan Fayhsa
// 15 Des 2026: upload foto profil user login + ubah nomor HP/email
// atau data lain yang bisa berubah sewaktu-waktu). Scope akun
// sendiri server, data kepegawaian baca-saja, Admin TU tetap kelola
// user seperti semula, dashboard tidak berubah.
// Jalankan dari root salinan uji: node tools/test-v164.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { DatabaseSync: Database } = require('node:sqlite');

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
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat
const schema = readFileSync('db/schema.sql', 'utf8');

console.log('== Sintaks + versi + definisi ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.82';"));
cek('definisi v1.64 ada di AGENTS.md sebelum bagian Sebelum push',
  agents.includes('## Definisi v1.64 — Profil Saya: Foto + Data Kontak')
  && agents.indexOf('## Definisi v1.64') < agents.indexOf('## Sebelum push')
  && agents.includes('/api/profil'));
cek('skema users memuat email/alamat/foto_path/foto_mime/foto_diubah_pada',
  ['email TEXT', 'alamat TEXT', 'foto_path TEXT', 'foto_mime TEXT', 'foto_diubah_pada TEXT']
    .every(k => schema.includes(k)));
cek('migrasi idempoten migrateV164 berpenjaga kolom',
  srv.includes('function migrateV164()') && srv.includes('migrateV164();')
  && srv.includes("db.prepare('PRAGMA table_info(users)')"));
cek('endpoint profil hanya akun sendiri, tanpa endpoint foto user lain',
  srv.includes("app.get('/api/profil', requireAuth")
  && srv.includes("app.put('/api/profil', requireAuth")
  && srv.includes("app.post('/api/profil/foto', requireAuth")
  && srv.includes("app.get('/api/profil/foto', requireAuth")
  && srv.includes("app.delete('/api/profil/foto', requireAuth")
  && !srv.includes('/api/users/:id/foto')
  && !srv.includes("app.get('/api/profil/:id'"));
cek('field kontak vs terlindungi ditegakkan server',
  srv.includes("const PROFIL_FIELD_KONTAK_V164 = ['no_telp', 'email', 'email_google', 'alamat'];")
  && srv.includes('PROFIL_FIELD_TERLINDUNGI_V164')
  && srv.includes('tidak bisa diubah sendiri — hubungi Admin TU'));
cek('foto profil pola v1.59: maks 5MB tepat diterima + tanda awal berkas',
  srv.includes('uploadFotoProfil') && srv.includes('limits: { fileSize: 5 * 1024 * 1024 + 1 }')
  && srv.includes('req.file.size > 5 * 1024 * 1024')
  && srv.includes('fotoKlienGambarSahV159(req.file)'));
cek('UI Profil Saya: foto + kontak + kepegawaian baca-saja + password existing',
  app.includes('function renderProfilModal()')
  && app.includes("api('/api/profil')")
  && app.includes('id="mProfilNoTelp"') && app.includes('id="mProfilEmail"')
  && app.includes('id="mProfilEmailGoogle"') && app.includes('id="mProfilAlamat"')
  && app.includes('Data kepegawaian di atas diubah oleh Admin TU')
  && app.includes('id="profilPwForm"')
  && app.includes('Unggah Foto') && app.includes('Hapus Foto'));
cek('form/menu tugas ad-hoc hilang dari UI, label riwayat untuk data lama',
  !app.includes('openBuatTugasModal') && !app.includes('submitBuatTugas')
  && !app.includes('+ Tugas Ad-hoc') && !app.includes('buatTugasForm')
  && app.includes('Ad-hoc (non-layanan, riwayat)')
  && app.includes("t.sifat_tugas !== 'AD_HOC' && bisaBagianRegistrasi()"));
cek('server menolak tugas tanpa layanan + matriks tugas-pk Kepala lihat saja',
  srv.includes('Tugas ad-hoc non-layanan tidak lagi dibuat')
  && srv.includes("'tugas-pk': { buat: ['KASUBSI_REGISTRASI', 'ADMIN_TU'], ubah: ['KASUBSI_REGISTRASI', 'ADMIN_TU'], hapus: [] }")
  && srv.includes("'tugas-pk':    { 'KEPALA': [1, 0, 0, 0]")
  && !srv.includes("INSERT INTO tugas_pk (pk_id,klien_id,jenis_tugas,deskripsi,deadline,dibuat_oleh,sifat_tugas)"));
cek('badge topbar + sidebar memakai foto profil / inisial',
  app.includes('function pasangAvatarSaya()')
  && app.includes("document.getElementById('sideAvatar')")
  && app.includes("document.getElementById('topAvatar')")
  && app.includes('ME.foto_url')
  && css.includes('.avatar img{width:100%;height:100%;object-fit:cover'));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v164-'));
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
let portBerikut = 32664 + Math.floor(Math.random() * 300);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v164', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
    base, dir, log: () => keluaran,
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
  const pwDipakai = hasil.ok && hasil.body.user && hasil.body.user.must_change_password
    ? (await loginMentah(base, username, password)).ok ? password : password + 'X1' : password;
  if (hasil.ok && hasil.body.user && hasil.body.user.must_change_password) {
    await fetch(base + '/api/change-password', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: hasil.cookie },
      body: JSON.stringify({ lama: pwDipakai, baru: password + 'X1' }),
    });
    hasil = await loginMentah(base, username, password + 'X1');
  }
  hasil.id = hasil.body.user && hasil.body.user.id;
  return hasil;
}
async function api(base, cookie, method, url, body) {
  // v1.68 — Assign Layanan baru wajib dokumen usulan: helper test
  // lama mengunggah berkas usulan contoh dulu (perilaku baru memang
  // ditolak tanpa lampiran; bukti penolakan ada di test-v168).
  if (method === 'POST' && body && !body.dokumen_usulan_id) {
    const mLay = url.match(/^\/api\/klien\/(\d+)\/layanan$/);
    const kidUsulan = mLay ? mLay[1] : (url === '/api/registrasi/wizard-atomik' && body.layanan && body.klien_id ? body.klien_id : null);
    if (kidUsulan) {
      const fd = new FormData();
      fd.append('file', new Blob(['%PDF-1.4 usulan uji'], { type: 'application/pdf' }), 'usulan-uji.pdf');
      const up = await fetch(base + '/api/klien/' + kidUsulan + '/dokumen-usulan', { method: 'POST', headers: { Cookie: cookie }, body: fd });
      const upJson = await up.json().catch(() => ({}));
      if (up.ok && upJson.id) { if (mLay) body = { ...body, dokumen_usulan_id: upJson.id }; else body = { ...body, layanan: { ...body.layanan, dokumen_usulan_id: upJson.id } }; }
    }
  }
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
const JPEG_MIN = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46,
  0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0xff, 0xd9]);
const WEBP_MIN = Buffer.concat([
  Buffer.from('RIFF', 'ascii'), Buffer.from([0x10, 0x00, 0x00, 0x00]),
  Buffer.from('WEBPVP8 ', 'ascii'), Buffer.from([0x04, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00])]);

console.log('== Sandbox: Profil Saya akun sendiri ==');
{
  const dir = buatSandbox();
  let sv = await jalankanServer(dir);
  try {
    const admin = await login(sv.base, 'admin', 'admin123');
    const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
    const pk2 = await login(sv.base, 'pk_anak', 'pk123');
    cek('login user seed', [admin, pk, pk2].every(x => x.ok && x.id));

    const profilAwal = (await api(sv.base, pk.cookie, 'GET', '/api/profil')).json;
    cek('GET /api/profil = akun sendiri, belum ada foto (avatar inisial)',
      profilAwal.user.id === pk.id && profilAwal.user.foto_url === null
      && 'email' in profilAwal.user && 'alamat' in profilAwal.user);
    const fotoKosong = await fetch(sv.base + '/api/profil/foto', { headers: { Cookie: pk.cookie } });
    cek('GET foto sebelum unggah -> 404', fotoKosong.status === 404);
    const tanpaLogin = await api(sv.base, '', 'GET', '/api/profil');
    cek('tanpa login -> 401', tanpaLogin.status === 401);

    // Unggah foto valid.
    const up1 = await unggahFoto(sv.base, pk.cookie, PNG_1PX, 'foto-saya.png', 'image/png');
    cek('unggah foto PNG valid sukses + foto_url akun sendiri',
      up1.ok && up1.json.foto_url && up1.json.foto_url.startsWith('/api/profil/foto?v=')
      && up1.json.user.foto_url === up1.json.foto_url, JSON.stringify(up1.json));
    const me1 = (await api(sv.base, pk.cookie, 'GET', '/api/me')).json;
    cek('/api/me membawa foto_url yang sama (badge topbar/sidebar)',
      me1.user.foto_url === up1.json.foto_url);
    const sajian = await fetch(sv.base + up1.json.foto_url, { headers: { Cookie: pk.cookie } });
    const bytesSajian = Buffer.from(await sajian.arrayBuffer());
    cek('berkas foto tersaji utuh + tipe gambar + no-store',
      sajian.ok && bytesSajian.equals(PNG_1PX)
      && (sajian.headers.get('content-type') || '').includes('image/png')
      && (sajian.headers.get('cache-control') || '').includes('no-store'));
    const berkasUploads = () => { try { return readdirSync(path.join(dir, 'uploads', 'pengguna', String(pk.id), 'foto-profil'))
      .filter(f => f.startsWith(`foto-profil-${pk.id}-`)); } catch { return []; } };
    cek('berkas foto tersimpan terklasifikasi pengguna/<id>/foto-profil (v1.77)', berkasUploads().length === 1,
      berkasUploads().join(','));

    // Berkas bukan gambar + terlalu besar ditolak, foto lama utuh.
    const bukanGambar = await unggahFoto(sv.base, pk.cookie,
      Buffer.from('ini bukan gambar'), 'palsu.png', 'image/png');
    cek('berkas bukan gambar (label PNG) ditolak 400', bukanGambar.status === 400,
      JSON.stringify(bukanGambar.json));
    const labelSalah = await unggahFoto(sv.base, pk.cookie, PNG_1PX, 'salah.jpg', 'image/jpeg');
    cek('tanda awal tidak cocok label ditolak 400', labelSalah.status === 400);
    const besar = Buffer.concat([PNG_1PX, Buffer.alloc(5 * 1024 * 1024, 1)]);
    const terlaluBesar = await unggahFoto(sv.base, pk.cookie, besar, 'besar.png', 'image/png');
    cek('foto >5MB ditolak 400', terlaluBesar.status === 400, String(terlaluBesar.status));
    const meTetap = (await api(sv.base, pk.cookie, 'GET', '/api/me')).json;
    cek('foto lama utuh sesudah unggahan ditolak',
      meTetap.user.foto_url === up1.json.foto_url && berkasUploads().length === 1);

    // Tepat 5 MB diterima, 5 MB + 1 byte ditolak.
    const tepat5 = Buffer.concat([PNG_1PX, Buffer.alloc(5 * 1024 * 1024 - PNG_1PX.length, 1)]);
    const upTepat = await unggahFoto(sv.base, pk.cookie, tepat5, 'tepat-5mb.png', 'image/png');
    cek('foto tepat 5MB (5242880 byte) diterima',
      upTepat.ok && !!upTepat.json.foto_url && berkasUploads().length === 1,
      `${upTepat.status} ${JSON.stringify(upTepat.json)}`);
    const lebih1 = Buffer.concat([tepat5, Buffer.from([1])]);
    const upLebih = await unggahFoto(sv.base, pk.cookie, lebih1, 'lebih-1.png', 'image/png');
    const meTepat = (await api(sv.base, pk.cookie, 'GET', '/api/me')).json;
    cek('foto 5MB+1 byte ditolak, foto tepat 5MB tetap tampil',
      upLebih.status === 400 && meTepat.user.foto_url === upTepat.json.foto_url
      && berkasUploads().length === 1, String(upLebih.status));

    // Ganti foto (JPEG lalu WebP), berkas lama terhapus.
    await tidur(5);
    const up2 = await unggahFoto(sv.base, pk.cookie, JPEG_MIN, 'ganti.jpg', 'image/jpeg');
    const sajian2 = await fetch(sv.base + '/api/profil/foto', { headers: { Cookie: pk.cookie } });
    const bytes2 = Buffer.from(await sajian2.arrayBuffer());
    cek('ganti foto JPEG sukses, sajian + versi foto_url berganti, berkas lama hilang',
      up2.ok && up2.json.foto_url !== up1.json.foto_url && bytes2.equals(JPEG_MIN)
      && berkasUploads().length === 1, JSON.stringify(up2.json));
    const up3 = await unggahFoto(sv.base, pk.cookie, WEBP_MIN, 'ganti.webp', 'image/webp');
    cek('ganti foto WebP sukses', up3.ok && !!up3.json.foto_url, JSON.stringify(up3.json));

    // User lain tidak bisa mengakses profil/foto orang lain.
    const profilPk2 = (await api(sv.base, pk2.cookie, 'GET', '/api/profil')).json;
    const fotoPk2 = await fetch(sv.base + '/api/profil/foto', { headers: { Cookie: pk2.cookie } });
    cek('user lain hanya melihat profilnya sendiri, fotonya sendiri kosong',
      profilPk2.user.id === pk2.id && profilPk2.user.foto_url === null && fotoPk2.status === 404);
    const profilOrang = await api(sv.base, pk2.cookie, 'GET', `/api/profil/${pk.id}`);
    const fotoOrang = await api(sv.base, pk2.cookie, 'GET', `/api/users/${pk.id}/foto`);
    const ubahOrang = await api(sv.base, pk2.cookie, 'PUT', '/api/profil',
      { id: pk.id, no_telp: '081200001111' });
    cek('profil/foto orang lain tidak terjangkau (404/404/403)',
      profilOrang.status === 404 && fotoOrang.status === 404 && ubahOrang.status === 403,
      `${profilOrang.status}/${fotoOrang.status}/${ubahOrang.status}`);

    // Ubah data kontak valid.
    const ubahKontak = await api(sv.base, pk.cookie, 'PUT', '/api/profil', {
      no_telp: '+62 812-3456-7890', email: 'Fayhsa@Contoh.com',
      email_google: 'fayhsa.uji@gmail.com', alamat: 'Jl. Uji No. 1, Jakarta Barat',
    });
    cek('ubah HP/email/email Google/alamat sukses + ternormalisasi',
      ubahKontak.ok && ubahKontak.json.user.no_telp === '6281234567890'
      && ubahKontak.json.user.email === 'fayhsa@contoh.com'
      && ubahKontak.json.user.email_google === 'fayhsa.uji@gmail.com'
      && ubahKontak.json.user.alamat === 'Jl. Uji No. 1, Jakarta Barat'
      && ['no_telp', 'email', 'email_google', 'alamat']
        .every(f => ubahKontak.json.berubah.includes(f)),
      JSON.stringify(ubahKontak.json));
    const me2 = (await api(sv.base, pk.cookie, 'GET', '/api/me')).json;
    cek('kontak baru terbaca /api/me (HP langsung untuk pengingat WhatsApp)',
      me2.user.no_telp === '6281234567890' && me2.user.email === 'fayhsa@contoh.com'
      && me2.user.email_google === 'fayhsa.uji@gmail.com');

    // Kontak tidak valid ditolak, nilai lama utuh.
    for (const [nama, body] of [
      ['email tanpa domain', { email: 'bukan-email' }],
      ['email Google tanpa titik domain', { email_google: 'nama@gmail' }],
      ['HP terlalu pendek', { no_telp: '08123' }],
      ['HP berisi huruf', { no_telp: '0812abcd7890' }],
      ['HP telepon kantor', { no_telp: '0215551234' }],
      ['alamat terlalu panjang', { alamat: 'x'.repeat(256) }],
      ['field tidak dikenal', { hobi: 'membaca' }],
    ]) {
      const r = await api(sv.base, pk.cookie, 'PUT', '/api/profil', body);
      cek(`${nama} ditolak 400`, r.status === 400, `${r.status} ${JSON.stringify(r.json)}`);
    }
    const me3 = (await api(sv.base, pk.cookie, 'GET', '/api/me')).json;
    cek('kontak lama utuh sesudah isian tidak valid',
      me3.user.no_telp === '6281234567890' && me3.user.email === 'fayhsa@contoh.com');

    // Data kepegawaian tidak bisa diubah sendiri.
    const sebelum = me3.user;
    for (const [nama, body] of [
      ['peran', { peran: 'ADMIN_TU' }],
      ['NIP', { nip: '999999999999999999' }],
      ['jabatan', { jabatan: 'Kepala Bapas' }],
      ['jabatan fungsional', { jabatan_fungsional: 'PK_MADYA' }],
      ['nama resmi', { nama: 'Nama Palsu' }],
      ['seksi', { seksi: 'BKA' }],
      ['pangkat', { pangkat_golongan: 'IV/e' }],
      ['bagian', { bagian: 'Umum' }],
      ['username', { username: 'admin2' }],
      ['status aktif', { aktif: 0 }],
    ]) {
      const r = await api(sv.base, pk.cookie, 'PUT', '/api/profil', body);
      cek(`ubah ${nama} sendiri ditolak 400 arahan Admin TU`,
        r.status === 400 && /Admin TU/.test(r.json.error || ''),
        `${r.status} ${JSON.stringify(r.json)}`);
    }
    const me4 = (await api(sv.base, pk.cookie, 'GET', '/api/me')).json;
    cek('data kepegawaian tidak berubah',
      me4.user.peran === sebelum.peran && me4.user.nama === sebelum.nama
      && me4.user.seksi === sebelum.seksi && (me4.user.nip || null) === (sebelum.nip || null)
      && (me4.user.jabatan || null) === (sebelum.jabatan || null));
    const samaNilai = await api(sv.base, pk.cookie, 'PUT', '/api/profil',
      { peran: sebelum.peran, nama: sebelum.nama, alamat: 'Jl. Uji No. 2, Jakarta Barat' });
    cek('field terlindungi bernilai sama + ubah kontak tetap jalan',
      samaNilai.ok && samaNilai.json.user.alamat === 'Jl. Uji No. 2, Jakarta Barat');

    // Hapus foto.
    const hapus = await api(sv.base, pk.cookie, 'DELETE', '/api/profil/foto');
    const fotoSesudahHapus = await fetch(sv.base + '/api/profil/foto', { headers: { Cookie: pk.cookie } });
    cek('hapus foto: foto_url kosong, sajian 404, berkas hilang',
      hapus.ok && hapus.json.foto_url === null && hapus.json.user.foto_url === null
      && fotoSesudahHapus.status === 404 && berkasUploads().length === 0);
    const hapusLagi = await api(sv.base, pk.cookie, 'DELETE', '/api/profil/foto');
    cek('hapus foto saat kosong tetap ok (idempoten)', hapusLagi.ok);

    // Audit aktivitas: field berubah tercatat, nilai kontak tidak.
    const dbAudit = new Database(path.join(dir, 'data', 'monalisa.db'), { readOnly: true });
    const audit = dbAudit.prepare(
      "SELECT aksi, detail FROM aktivitas WHERE user_id=? AND aksi LIKE '%rofil%' ORDER BY id")
      .all(String(pk.id));
    dbAudit.close();
    cek('audit perubahan kontak + foto tercatat tanpa nilai kontak',
      audit.some(a => a.aksi === 'Profil saya diubah' && /no_telp/.test(a.detail || ''))
      && audit.some(a => a.aksi === 'Foto profil diunggah')
      && audit.some(a => a.aksi === 'Foto profil dihapus')
      && !audit.some(a => /6281234567890|fayhsa@contoh/.test(a.detail || '')),
      JSON.stringify(audit));

    // Admin TU tetap kelola user seperti semula.
    const daftar = (await api(sv.base, admin.cookie, 'GET', '/api/users')).json;
    const barisPk = daftar.find(u => Number(u.id) === Number(pk.id));
    cek('Admin TU daftar user membawa kontak terkini dari Profil Saya',
      barisPk && barisPk.no_telp === '6281234567890' && barisPk.email === 'fayhsa@contoh.com'
      && barisPk.alamat === 'Jl. Uji No. 2, Jakarta Barat');
    const adminUbah = await api(sv.base, admin.cookie, 'PUT', `/api/users/${pk.id}`,
      { jabatan: 'Pembimbing Kemasyarakatan', pangkat_golongan: 'III/c' });
    const me5 = (await api(sv.base, pk.cookie, 'GET', '/api/me')).json;
    cek('Admin TU ubah jabatan/pangkat user jalan, kontak profil tidak terhapus',
      adminUbah.ok && String(me5.user.jabatan || '').startsWith('Pembimbing Kemasyarakatan') // v1.71 label jenjang lengkap
      && me5.user.pangkat_golongan === 'III/c' && me5.user.email === 'fayhsa@contoh.com');
    const pkUbahUser = await api(sv.base, pk.cookie, 'PUT', `/api/users/${pk2.id}`,
      { nama: 'Diubah PK' });
    cek('PK tetap tidak bisa kelola user lain lewat Manajemen User', pkUbahUser.status === 403);

    // v1.64 tambahan: tugas ad-hoc ditutup, penunjukan layanan jalan.
    const kepala = await login(sv.base, 'kepala', 'kepala123');
    const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
    const kasi = await login(sv.base, 'kasi_bkd', 'kasi123');
    const k1 = await api(sv.base, reg.cookie, 'POST', '/api/klien',
      { nama: 'Klien Uji 164', kategori: 'Dewasa', jenis_program: 'PB',
        penjamin_nama: 'Penjamin Uji 164', penjamin_hubungan: 'Istri', penjamin_hp: '081200000164' });
    const kid164 = k1.json.id;
    const r164 = await api(sv.base, reg.cookie, 'POST', '/api/registrasi',
      { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Uji 164' });
    await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${r164.json.id}`, { klien_id: kid164 });
    const assign164 = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kid164}/layanan`,
      { registrasi_id: r164.json.id, jenis_layanan: 'Litmas PB', jenis_litmas: 'PB', pemohon: 'Lapas Uji 164' });
    cek('assign layanan Litmas PB jalan (fixture penunjukan)',
      assign164.ok && !!assign164.json.litmas_id, assign164.teks.slice(0, 200));
    const tunjuk164 = await api(sv.base, reg.cookie, 'POST', '/api/tugas',
      { pk_id: pk.id, klien_id: kid164, registrasi_id: r164.json.id,
        kedudukan_id: assign164.json.kedudukan_id, litmas_id: assign164.json.litmas_id,
        jenis_tugas: 'Laksanakan Litmas PB' });
    cek('penunjukan PK dari layanan terdaftar tetap jalan',
      tunjuk164.ok && tunjuk164.json.sifat_tugas === 'LAYANAN', tunjuk164.teks.slice(0, 200));
    for (const [nama, u] of [['Kepala', kepala], ['Kasi', kasi], ['PK', pk]]) {
      const r = await api(sv.base, u.cookie, 'POST', '/api/tugas',
        { pk_id: pk.id, klien_id: kid164, jenis_tugas: 'Antar berkas ad-hoc', sifat_tugas: 'AD_HOC' });
      cek(`${nama} buat tugas ad-hoc ditolak`, r.status === 403 || r.status === 400,
        `${r.status} ${r.teks.slice(0, 160)}`);
    }
    for (const [nama, u] of [['Admin TU', admin], ['Registrasi', reg]]) {
      const r = await api(sv.base, u.cookie, 'POST', '/api/tugas',
        { pk_id: pk.id, klien_id: kid164, jenis_tugas: 'Antar berkas ad-hoc', sifat_tugas: 'AD_HOC' });
      cek(`${nama} buat tugas ad-hoc ditolak 400 berarahan wizard`,
        r.status === 400 && /layanan terdaftar/.test(r.json.error || '')
        && /wizard Registrasi/.test(r.json.error || ''), `${r.status} ${r.teks.slice(0, 200)}`);
    }
    const kepalaLayanan = await api(sv.base, kepala.cookie, 'POST', '/api/tugas',
      { pk_id: pk.id, klien_id: kid164, litmas_id: assign164.json.litmas_id, jenis_tugas: 'Laksanakan Litmas PB' });
    const kepalaAlih = await api(sv.base, kepala.cookie, 'PUT', `/api/tugas/${tunjuk164.json.id}`,
      { pk_id: pk2.id, alasan_alih: 'coba kepala' });
    cek('Kepala baca-saja mutlak: penunjukan + alih tugas ditolak 403',
      kepalaLayanan.status === 403 && kepalaAlih.status === 403,
      `${kepalaLayanan.status}/${kepalaAlih.status}`);
    // Celah ad-hoc: registrasi_id saja tanpa assign layanan ditolak.
    const regKosong = await api(sv.base, reg.cookie, 'POST', '/api/registrasi',
      { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Uji 164' });
    const tugasRegKosong = await api(sv.base, reg.cookie, 'POST', '/api/tugas',
      { pk_id: pk.id, klien_id: kid164, registrasi_id: regKosong.json.id, jenis_tugas: 'Antar berkas ad-hoc' });
    cek('registrasi belum terikat klien tidak bisa jadi tautan tugas',
      tugasRegKosong.status === 400 && /belum terikat klien/.test(tugasRegKosong.json.error || ''),
      `${tugasRegKosong.status} ${tugasRegKosong.teks.slice(0, 200)}`);
    const regBelumAssign = await api(sv.base, reg.cookie, 'POST', '/api/registrasi',
      { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Uji 164' });
    await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${regBelumAssign.json.id}`, { klien_id: kid164 });
    const tugasBelumAssign = await api(sv.base, reg.cookie, 'POST', '/api/tugas',
      { pk_id: pk.id, klien_id: kid164, registrasi_id: regBelumAssign.json.id, jenis_tugas: 'Antar berkas ad-hoc' });
    cek('registrasi terikat klien tapi belum assign layanan ditolak ad-hoc',
      tugasBelumAssign.status === 400 && /layanan terdaftar/.test(tugasBelumAssign.json.error || ''),
      `${tugasBelumAssign.status} ${tugasBelumAssign.teks.slice(0, 200)}`);
    const klienLain164 = await api(sv.base, reg.cookie, 'POST', '/api/klien',
      { nama: 'Klien Lain Uji 164', kategori: 'Dewasa', jenis_program: 'PB' });
    const tugasRegOrang = await api(sv.base, reg.cookie, 'POST', '/api/tugas',
      { pk_id: pk.id, klien_id: klienLain164.json.id, registrasi_id: r164.json.id, jenis_tugas: 'Antar berkas ad-hoc' });
    cek('registrasi milik klien lain ditolak untuk klien tugas ini',
      tugasRegOrang.status === 400, `${tugasRegOrang.status} ${tugasRegOrang.teks.slice(0, 200)}`);
    // Wizard selesaikan tetap jalan sesudah assign layanan (payload
    // penunjukan tanpa kedudukan/litmas — dari registrasi ter-assign).
    const regWizard = await api(sv.base, reg.cookie, 'POST', '/api/registrasi',
      { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Uji 164' });
    await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${regWizard.json.id}`,
      { klien_id: klienLain164.json.id });
    const assignWizard = await api(sv.base, reg.cookie, 'POST',
      `/api/klien/${klienLain164.json.id}/layanan`,
      { registrasi_id: regWizard.json.id, jenis_layanan: 'Litmas PB', jenis_litmas: 'PB', pemohon: 'Lapas Uji 164' });
    const selesaiWizard = await api(sv.base, reg.cookie, 'POST',
      `/api/registrasi/${regWizard.json.id}/selesaikan-wizard`,
      { penunjukan: { pk_id: pk.id, jenis_tugas: 'Laksanakan Litmas PB' } });
    cek('wizard selesaikan sesudah assign layanan tetap jalan',
      assignWizard.ok && selesaiWizard.ok && !!selesaiWizard.json.tugas_id,
      `${assignWizard.status}/${selesaiWizard.status} ${selesaiWizard.teks.slice(0, 200)}`);

    const hakKepala = (await api(sv.base, kepala.cookie, 'GET', '/api/hak-akses/saya')).json;
    cek('hak efektif Kepala tugas-pk lihat saja',
      hakKepala.modul['tugas-pk'].lihat === true
      && hakKepala.modul['tugas-pk'].buat === false
      && hakKepala.modul['tugas-pk'].ubah === false,
      JSON.stringify(hakKepala.modul['tugas-pk']));

    const dashboard = await api(sv.base, pk.cookie, 'GET', '/api/dashboard');
    cek('dashboard tetap jalan (tidak berubah oleh Profil Saya)', dashboard.ok && !!dashboard.json);
    cek('log start bersih', !/Cannot access|before initialization/i.test(sv.log()));

    // Migrasi DB lama: kolom v1.64 belum ada -> restart menambahkannya.
    await sv.berhenti();
    const dbLama = new Database(path.join(dir, 'data', 'monalisa.db'));
    // Data ad-hoc lama + matriks lama melanggar (Kepala buat/ubah tugas).
    const adhocLama = dbLama.prepare(
      "INSERT INTO tugas_pk (pk_id,klien_id,jenis_tugas,deskripsi,deadline,status,dibuat_oleh,sifat_tugas) VALUES (?,?,?,?,?,'BARU',?,'AD_HOC')")
      .run(pk.id, kid164, 'Antar berkas lama 164', 'Tugas ad-hoc sebelum v1.64', '2099-01-01', admin.id);
    const adhocLamaId = Number(adhocLama.lastInsertRowid);
    dbLama.prepare("UPDATE hak_akses SET boleh_buat=1, boleh_ubah=1 WHERE modul='tugas-pk' AND peran IN ('KEPALA','KASI')").run();
    for (const kolom of ['email', 'alamat', 'foto_path', 'foto_mime', 'foto_diubah_pada']) {
      dbLama.exec(`ALTER TABLE users DROP COLUMN ${kolom}`);
    }
    dbLama.close();
    sv = await jalankanServer(dir);
    const pkLagi = await login(sv.base, 'fayhsa', 'fayhsa123');
    const profilLagi = (await api(sv.base, pkLagi.cookie, 'GET', '/api/profil')).json;
    const dbCek = new Database(path.join(dir, 'data', 'monalisa.db'), { readOnly: true });
    const kolomUsers = dbCek.prepare('PRAGMA table_info(users)').all().map(c => c.name);
    dbCek.close();
    cek('migrasi DB lama: kolom v1.64 ditambah, profil jalan, data lama utuh',
      pkLagi.ok && profilLagi.user.no_telp === '6281234567890'
      && profilLagi.user.foto_url === null
      && ['email', 'alamat', 'foto_path', 'foto_mime', 'foto_diubah_pada']
        .every(k => kolomUsers.includes(k)));
    const kepalaLagi = await login(sv.base, 'kepala', 'kepala123');
    const regLagi = await login(sv.base, 'kasubsi_reg', 'reg123');
    const daftarTugas = (await api(sv.base, kepalaLagi.cookie, 'GET', '/api/tugas')).json;
    const barisAdhoc = (daftarTugas.rows || daftarTugas)
      .find(t => Number(t.id) === adhocLamaId);
    cek('tugas ad-hoc lama tampil riwayat berlabel, tidak dihapus',
      !!barisAdhoc && barisAdhoc.sifat_tugas === 'AD_HOC'
      && /riwayat/.test(barisAdhoc.sifat_label || ''), JSON.stringify(barisAdhoc).slice(0, 200));
    const alihAdhocReg = await api(sv.base, regLagi.cookie, 'PUT', `/api/tugas/${adhocLamaId}`,
      { pk_id: pk2.id, alasan_alih: 'coba alih riwayat' });
    const alihAdhocKepala = await api(sv.base, kepalaLagi.cookie, 'PUT', `/api/tugas/${adhocLamaId}`,
      { pk_id: pk2.id, alasan_alih: 'coba alih riwayat' });
    cek('tugas ad-hoc lama tidak bisa dialihkan lagi',
      alihAdhocReg.status === 400 && (alihAdhocKepala.status === 400 || alihAdhocKepala.status === 403),
      `${alihAdhocReg.status}/${alihAdhocKepala.status}`);
    const statusAdhoc = await api(sv.base, pkLagi.cookie, 'PUT', `/api/tugas/${adhocLamaId}`,
      { status: 'DIPROSES' });
    cek('PK pemilik tetap bisa menandai status tugas ad-hoc lamanya', statusAdhoc.ok,
      statusAdhoc.teks.slice(0, 160));
    const dbMatriks = new Database(path.join(dir, 'data', 'monalisa.db'), { readOnly: true });
    const matriksKepala = dbMatriks.prepare(
      "SELECT * FROM hak_akses WHERE modul='tugas-pk' AND peran='KEPALA'").get();
    dbMatriks.close();
    cek('matriks lama Kepala tugas-pk diperbaiki lihat saja saat start',
      matriksKepala.boleh_lihat === 1 && matriksKepala.boleh_buat === 0
      && matriksKepala.boleh_ubah === 0, JSON.stringify(matriksKepala));
  } finally {
    await sv.berhenti();
  }
}

console.log(`\nHasil test-v164: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
