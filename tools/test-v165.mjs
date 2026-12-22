// Uji v1.65 — Tugas Saya Khusus PK + Crop Foto Profil (permintaan
// Fayhsa 15 Des 2026 18:55 WIB: menu Tugas Saya disembunyikan untuk
// pejabat, khusus PK, pejabat lewat Tugas PK; tambahan paket sama:
// foto profil bisa digeser/zoom di lingkaran sebelum simpan).
// Jalankan dari root salinan uji: node tools/test-v165.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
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

console.log('== Sintaks + versi + definisi ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.88';"));
cek('definisi v1.65 ada di AGENTS.md sebelum bagian Sebelum push, mencakup crop',
  agents.includes('## Definisi v1.65 — Tugas Saya Khusus PK + Crop Foto Profil')
  && agents.indexOf('## Definisi v1.65') < agents.indexOf('## Sebelum push')
  && agents.includes('Editor crop foto profil'));

console.log('== Server: aturan inti Tugas Saya khusus PK ==');
cek('matriks bawaan tugas-saya: hanya PK lihat+ubah',
  srv.includes("'tugas-saya':  { 'KEPALA': [0, 0, 0, 0], 'KASI': [0, 0, 0, 0], 'KASUBSI_REGISTRASI': [0, 0, 0, 0], 'KASUBSI_BIMKEMAS': [0, 0, 0, 0], 'KASUBSI_BIMKER': [0, 0, 0, 0], 'PK': [1, 0, 1, 0], 'ADMIN_TU': [0, 0, 0, 0] }"));
cek('aturan inti tugas-saya lihat/buat/ubah hanya PK, hapus kosong',
  srv.includes("'tugas-saya': { lihat: ['PK'], buat: ['PK'], ubah: ['PK'], hapus: [] }"));
cek('fungsi PEJABAT tidak memberi tugas-saya (pengecualian loop default)',
  srv.includes("if (m.kode === 'users' || m.kode === 'hak-akses' || m.kode === 'tugas-saya') continue;"));
cek('migrasi fungsi mencabut tugas-saya selain TUGAS_PK',
  srv.includes("if (h.modul === 'tugas-saya') {")
  && srv.includes("if (kode !== 'TUGAS_PK') { lihat = 0; submit = 0; edit = 0; }"));
cek('lantai bolehAkses + fungsiHak + hak efektif khusus PK',
  srv.includes("if (modul === 'tugas-saya' && (!user || user.peran !== 'PK' || aksi === 'hapus')) return false;")
  && srv.includes("if (!u || u.peran !== 'PK') delete out['tugas-saya'];")
  && srv.includes("const pk = req.user.peran === 'PK';"));
cek('PUT fungsi menolak tugas-saya fungsi lain + tugas-pk bukan Operator Registrasi',
  srv.includes("if (h.modul === 'tugas-saya' && f.kode !== 'TUGAS_PK' && (v.lihat || v.submit || v.edit))")
  && srv.includes("if (h.modul === 'tugas-pk' && f.kode !== 'OPERATOR_REGISTRASI' && (v.submit || v.edit))"));
cek('status tugas non-PK ditolak berarahan Tugas PK',
  srv.includes('Status tugas hanya diubah oleh PK pemiliknya lewat menu Tugas Saya. Pejabat melihat tugas lewat menu Tugas PK.'));

console.log('== UI: lantai Tugas Saya + editor crop foto ==');
cek('nav Tugas Saya lantai bisaTugasSaya, menu Tugas PK tanpa PK',
  app.includes("['tugas-saya', 'Tugas Saya', 'check', 'Menu Utama', ['PK']]")
  && app.includes("['tugas-pk', 'Tugas PK', 'check', 'Pembimbingan', ['KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'ADMIN_TU']]")
  && app.includes('function bisaTugasSaya()')
  && app.includes("if (k === 'tugas-saya') {"));
cek('alamat langsung tugas-saya non-PK diarahkan sopan ke Beranda',
  app.includes("if (ME && view === 'tugas-saya' && !bisaTugasSaya())")
  && app.includes("toast('Menu Tugas Saya khusus PK. Tugas PK bisa dilihat lewat menu Tugas PK.', 'err');")
  && app.includes("return show('dashboard');"));
cek('renderTugasSaya berpenjaga + tombol Lihat Tugas Saya hanya PK',
  app.includes('if (!bisaTugasSaya()) {')
  && app.includes('const isPK = bisaTugasSaya();')
  && (app.match(/>Lihat Tugas Saya →<\/button>/g) || []).length === 1);
cek('editor crop: lingkaran + seret pointer (sentuh/mouse) + panah',
  app.includes('id="cropLingkaran"')
  && app.includes("el.addEventListener('pointerdown'")
  && app.includes("el.addEventListener('pointermove'")
  && app.includes('setPointerCapture')
  && app.includes("e.key === 'ArrowLeft'")
  && css.includes('.crop-lingkaran{position:relative;width:min(280px,78vw);aspect-ratio:1/1;border-radius:50%;overflow:hidden')
  && css.includes('touch-action:none'));
cek('editor crop: slider zoom + tengah + jepit geser',
  app.includes('id="cropZoom" type="range" min="100" max="300"')
  && app.includes('function aturZoomCropFoto(nilai)')
  && app.includes('function tengahCropFoto()')
  && app.includes('CROP_FOTO.x = Math.min(maksX, Math.max(-maksX, CROP_FOTO.x));'));
cek('simpan crop persegi 512 canvas JPEG ke endpoint foto existing',
  app.includes('kanvas.width = 512; kanvas.height = 512;')
  && app.includes("kanvas.toBlob(selesai, 'image/jpeg', 0.92)")
  && app.includes("fd.append('file', blob, 'foto-profil.jpg');")
  && app.includes("fetch('/api/profil/foto', { method: 'POST', body: fd })"));
cek('validasi crop: tipe JPG/PNG/WebP, asal 15 MB, hasil 5 MB, orientasi HP',
  app.includes("['image/jpeg', 'image/png', 'image/webp'].includes(f.type)")
  && app.includes('const FOTO_PROFIL_MAKS_ASAL = 15 * 1024 * 1024;')
  && app.includes('const FOTO_PROFIL_MAKS_HASIL = 5 * 1024 * 1024;')
  && app.includes("createImageBitmap(f, { imageOrientation: 'from-image' })"));
{
  const batal = app.slice(app.indexOf('function batalCropFoto()'), app.indexOf('async function simpanCropFoto()'));
  cek('batal crop tanpa unggah, kembali Profil Saya, foto lama utuh',
    batal.includes('bersihkanCropFoto();') && batal.includes('renderProfilModal();')
    && !batal.includes('fetch('));
}
cek('tutup modal (X/backdrop/Escape) membersihkan editor crop',
  app.includes("if (typeof bersihkanCropFoto === 'function') bersihkanCropFoto();"));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v165-'));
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
let portBerikut = 32665 + Math.floor(Math.random() * 300);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v165', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
const daftarTugas = (j) => Array.isArray(j) ? j : (j.rows || []);

console.log('== Sandbox: Tugas Saya khusus PK, pejabat lewat Tugas PK ==');
{
  const dir = buatSandbox();
  let sv = await jalankanServer(dir);
  try {
    const admin = await login(sv.base, 'admin', 'admin123');
    const kepala = await login(sv.base, 'kepala', 'kepala123');
    const kasi = await login(sv.base, 'kasi_bkd', 'kasi123');
    const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
    const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
    const pk2 = await login(sv.base, 'pk_anak', 'pk123');
    cek('login peran seed', [admin, kepala, kasi, reg, pk, pk2].every(x => x.ok && x.id));

    // Kasubsi Bimkemas/Bimker tidak ada di seed — buat lewat Admin TU.
    const buatBimkemas = await api(sv.base, admin.cookie, 'POST', '/api/users',
      { username: 'kasubsi_bimkemas165', password: 'bimkemas123', nama: 'Kasubsi Bimkemas Uji', peran: 'KASUBSI_BIMKEMAS', seksi: 'BKD', nip: '199001012015011165' });
    const buatBimker = await api(sv.base, admin.cookie, 'POST', '/api/users',
      { username: 'kasubsi_bimker165', password: 'bimker123', nama: 'Kasubsi Bimker Uji', peran: 'KASUBSI_BIMKER', seksi: 'BKD', nip: '199001012015011166' });
    const bimkemas = await login(sv.base, 'kasubsi_bimkemas165', 'bimkemas123');
    const bimker = await login(sv.base, 'kasubsi_bimker165', 'bimker123');
    cek('login Kasubsi Bimkemas/Bimker buatan Admin TU',
      buatBimkemas.ok && buatBimker.ok && bimkemas.ok && bimker.ok,
      `${buatBimkemas.status}/${buatBimker.status}`);

    const pejabat = [['Kepala', kepala], ['Kasi', kasi], ['Kasubsi Registrasi', reg],
      ['Kasubsi Bimkemas', bimkemas], ['Kasubsi Bimker', bimker], ['Admin TU', admin]];
    for (const [nama, u] of pejabat) {
      const h = (await api(sv.base, u.cookie, 'GET', '/api/hak-akses/saya')).json;
      const ts = h.modul['tugas-saya'], tp = h.modul['tugas-pk'];
      cek(`${nama}: Tugas Saya mati, Tugas PK lihat`,
        ts.lihat === false && ts.buat === false && ts.ubah === false && ts.hapus === false
        && tp.lihat === true,
        JSON.stringify({ ts, tp }));
      const fs = (await api(sv.base, u.cookie, 'GET', '/api/fungsi/saya')).json;
      const hakTs = fs.hak && fs.hak['tugas-saya'];
      cek(`${nama}: hak fungsi tidak membawa tugas-saya`,
        !hakTs || (!hakTs.lihat && !hakTs.submit && !hakTs.edit && !hakTs.hapus),
        JSON.stringify(hakTs));
    }
    const hakPk = (await api(sv.base, pk.cookie, 'GET', '/api/hak-akses/saya')).json;
    cek('PK: Tugas Saya lihat+ubah, hapus mati, Tugas PK mati',
      hakPk.modul['tugas-saya'].lihat === true && hakPk.modul['tugas-saya'].ubah === true
      && hakPk.modul['tugas-saya'].hapus === false
      && hakPk.modul['tugas-pk'].lihat === false,
      JSON.stringify(hakPk.modul['tugas-saya']));

    // Fixture penunjukan layanan (pola v1.64).
    const k1 = await api(sv.base, reg.cookie, 'POST', '/api/klien',
      { nama: 'Klien Uji 165', kategori: 'Dewasa', jenis_program: 'PB',
        penjamin_nama: 'Penjamin Uji 165', penjamin_hubungan: 'Istri', penjamin_hp: '081200000165' });
    const kid = k1.json.id;
    const r1 = await api(sv.base, reg.cookie, 'POST', '/api/registrasi',
      { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Uji 165' });
    await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${r1.json.id}`, { klien_id: kid });
    const assign = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kid}/layanan`,
      { registrasi_id: r1.json.id, jenis_layanan: 'Litmas PB', jenis_litmas: 'PB', pemohon: 'Lapas Uji 165' });
    const tunjuk = await api(sv.base, reg.cookie, 'POST', '/api/tugas',
      { pk_id: pk.id, klien_id: kid, registrasi_id: r1.json.id,
        kedudukan_id: assign.json.kedudukan_id, litmas_id: assign.json.litmas_id,
        jenis_tugas: 'Laksanakan Litmas PB' });
    cek('penunjukan PK Registrasi tetap jalan', tunjuk.ok && !!tunjuk.json.id,
      tunjuk.teks.slice(0, 200));
    const tugasId = tunjuk.json.id;

    for (const [nama, u] of pejabat) {
      const daftar = daftarTugas((await api(sv.base, u.cookie, 'GET', '/api/tugas')).json);
      cek(`${nama} melihat tugas lewat Tugas PK`, daftar.some(t => Number(t.id) === Number(tugasId)));
    }
    const daftarPk = daftarTugas((await api(sv.base, pk.cookie, 'GET', '/api/tugas')).json);
    const daftarPk2 = daftarTugas((await api(sv.base, pk2.cookie, 'GET', '/api/tugas')).json);
    cek('PK melihat tugasnya di Tugas Saya, PK lain tidak',
      daftarPk.some(t => Number(t.id) === Number(tugasId))
      && !daftarPk2.some(t => Number(t.id) === Number(tugasId)));

    // Tulis non-PK: Kepala penunjukan/alih/status 403; pejabat lain status 403.
    const kepalaBuat = await api(sv.base, kepala.cookie, 'POST', '/api/tugas',
      { pk_id: pk.id, klien_id: kid, litmas_id: assign.json.litmas_id, jenis_tugas: 'Laksanakan Litmas PB' });
    const kepalaAlih = await api(sv.base, kepala.cookie, 'PUT', `/api/tugas/${tugasId}`,
      { pk_id: pk2.id, alasan_alih: 'coba kepala' });
    cek('Kepala tulis tugas (penunjukan + alih) tetap 403',
      kepalaBuat.status === 403 && kepalaAlih.status === 403,
      `${kepalaBuat.status}/${kepalaAlih.status}`);
    for (const [nama, u] of pejabat) {
      const r = await api(sv.base, u.cookie, 'PUT', `/api/tugas/${tugasId}`, { status: 'DIPROSES' });
      cek(`${nama} ubah status tugas (jalur Tugas Saya) ditolak 403 sopan`,
        r.status === 403 && /Tugas Saya/.test(r.json.error || '') && /Tugas PK/.test(r.json.error || ''),
        `${r.status} ${JSON.stringify(r.json)}`);
    }
    const pk2Status = await api(sv.base, pk2.cookie, 'PUT', `/api/tugas/${tugasId}`, { status: 'DIPROSES' });
    cek('PK bukan pemilik tidak bisa ubah status', pk2Status.status === 403);

    // Alih resmi Registrasi tetap jalan; pemilik baru yang mengubah status.
    const alih = await api(sv.base, reg.cookie, 'PUT', `/api/tugas/${tugasId}`,
      { pk_id: pk2.id, alasan_alih: 'Pembagian beban uji v165' });
    cek('alih tugas Registrasi tetap jalan', alih.ok, alih.teks.slice(0, 200));
    const pkLamaStatus = await api(sv.base, pk.cookie, 'PUT', `/api/tugas/${tugasId}`, { status: 'DIPROSES' });
    const pkBaruStatus = await api(sv.base, pk2.cookie, 'PUT', `/api/tugas/${tugasId}`, { status: 'DIPROSES' });
    cek('sesudah alih: PK lama ditolak, PK pemilik baru bisa Mulai',
      pkLamaStatus.status === 403 && pkBaruStatus.ok,
      `${pkLamaStatus.status}/${pkBaruStatus.status} ${pkBaruStatus.teks.slice(0, 160)}`);

    // Matriks tidak bisa membuka Tugas Saya non-PK / hapus PK.
    for (const [nama, perubahan] of [
      ['Kepala lihat', { modul: 'tugas-saya', peran: 'KEPALA', boleh_lihat: 1, boleh_buat: 0, boleh_ubah: 0, boleh_hapus: 0 }],
      ['Kasi ubah', { modul: 'tugas-saya', peran: 'KASI', boleh_lihat: 1, boleh_buat: 0, boleh_ubah: 1, boleh_hapus: 0 }],
      ['Admin TU lihat', { modul: 'tugas-saya', peran: 'ADMIN_TU', boleh_lihat: 1, boleh_buat: 1, boleh_ubah: 1, boleh_hapus: 0 }],
      ['PK hapus', { modul: 'tugas-saya', peran: 'PK', boleh_lihat: 1, boleh_buat: 0, boleh_ubah: 1, boleh_hapus: 1 }],
    ]) {
      const r = await api(sv.base, admin.cookie, 'PUT', '/api/hak-akses', { perubahan: [perubahan] });
      cek(`matriks membuka Tugas Saya ${nama} ditolak 400`, r.status === 400, `${r.status}`);
    }

    // Fungsi tidak bisa membuka Tugas Saya selain TUGAS_PK.
    const daftarFungsi = (await api(sv.base, admin.cookie, 'GET', '/api/fungsi')).json;
    const fungsiId = (kode) => (daftarFungsi.fungsi || []).find(f => f.kode === kode).id;
    for (const kode of ['PEJABAT', 'OPERATOR_REGISTRASI', 'OPERATOR_TPP', 'OPERATOR_BIMKEMAS', 'OPERATOR_BIMKER']) {
      const r = await api(sv.base, admin.cookie, 'PUT', `/api/fungsi/${fungsiId(kode)}/hak`,
        { hak: [{ modul: 'tugas-saya', lihat: 1, submit: 0, edit: 0 }] });
      cek(`fungsi ${kode} diberi tugas-saya ditolak 400`, r.status === 400, `${r.status}`);
    }
    const tugasPkFungsi = await api(sv.base, admin.cookie, 'PUT', `/api/fungsi/${fungsiId('TUGAS_PK')}/hak`,
      { hak: [{ modul: 'tugas-saya', lihat: 1, submit: 1, edit: 1 }] });
    cek('fungsi TUGAS_PK tugas-saya tetap boleh', tugasPkFungsi.ok);
    const pejabatTugasPk = await api(sv.base, admin.cookie, 'PUT', `/api/fungsi/${fungsiId('PEJABAT')}/hak`,
      { hak: [{ modul: 'tugas-pk', lihat: 1, submit: 1, edit: 1 }] });
    cek('fungsi PEJABAT buat/ubah tugas-pk ditolak 400', pejabatTugasPk.status === 400);

    // Reset fungsi PEJABAT ke bawaan: tetap tanpa tugas-saya.
    const resetPejabat = await api(sv.base, admin.cookie, 'POST', `/api/fungsi/${fungsiId('PEJABAT')}/reset`);
    const hakKepalaReset = (await api(sv.base, kepala.cookie, 'GET', '/api/hak-akses/saya')).json;
    cek('reset bawaan PEJABAT tidak memberi Tugas Saya',
      resetPejabat.ok && hakKepalaReset.modul['tugas-saya'].lihat === false
      && hakKepalaReset.modul['tugas-pk'].lihat === true);
    cek('log start bersih', !/Cannot access|before initialization/i.test(sv.log()));

    await sv.berhenti();

    // Migrasi baris lama melanggar (seperti DB sebelum v1.65: PEJABAT
    // memberi lihat tugas-saya + matriks dibuka manual).
    const db = new Database(path.join(dir, 'data', 'monalisa.db'));
    db.prepare("UPDATE hak_akses SET boleh_lihat=1, boleh_buat=1, boleh_ubah=1, boleh_hapus=1 WHERE modul='tugas-saya'").run();
    for (const kode of ['PEJABAT', 'OPERATOR_REGISTRASI']) {
      const f = db.prepare('SELECT id FROM fungsi_tugas WHERE kode=?').get(kode);
      db.prepare(`INSERT INTO fungsi_hak (fungsi_id,modul,boleh_lihat,boleh_submit,boleh_edit,boleh_hapus)
        VALUES (?, 'tugas-saya', 1, 1, 1, 1)
        ON CONFLICT(fungsi_id,modul) DO UPDATE SET boleh_lihat=1, boleh_submit=1, boleh_edit=1, boleh_hapus=1`)
        .run(String(f.id));
    }
    const fPk = db.prepare("SELECT id FROM fungsi_tugas WHERE kode='TUGAS_PK'").get();
    db.prepare("UPDATE fungsi_hak SET boleh_hapus=1 WHERE fungsi_id=? AND modul='tugas-saya'").run(String(fPk.id));
    db.close();
    sv = await jalankanServer(dir);
    const kepalaLagi = await login(sv.base, 'kepala', 'kepala123');
    const pkLagi = await login(sv.base, 'fayhsa', 'fayhsa123');
    const hakKepalaLagi = (await api(sv.base, kepalaLagi.cookie, 'GET', '/api/hak-akses/saya')).json;
    const hakPkLagi = (await api(sv.base, pkLagi.cookie, 'GET', '/api/hak-akses/saya')).json;
    const daftarKepalaLagi = daftarTugas((await api(sv.base, kepalaLagi.cookie, 'GET', '/api/tugas')).json);
    cek('migrasi lama: Kepala Tugas Saya mati, Tugas PK tetap lihat tugas',
      hakKepalaLagi.modul['tugas-saya'].lihat === false
      && hakKepalaLagi.modul['tugas-saya'].ubah === false
      && hakKepalaLagi.modul['tugas-pk'].lihat === true
      && daftarKepalaLagi.some(t => Number(t.id) === Number(tugasId)));
    cek('migrasi lama: PK Tugas Saya tetap lihat+ubah, hapus mati',
      hakPkLagi.modul['tugas-saya'].lihat === true
      && hakPkLagi.modul['tugas-saya'].ubah === true
      && hakPkLagi.modul['tugas-saya'].hapus === false);
    const db2 = new Database(path.join(dir, 'data', 'monalisa.db'), { readOnly: true });
    const barisNonPk = db2.prepare("SELECT * FROM hak_akses WHERE modul='tugas-saya' AND peran<>'PK'").all();
    const barisPk = db2.prepare("SELECT * FROM hak_akses WHERE modul='tugas-saya' AND peran='PK'").get();
    const fungsiPejabat = db2.prepare("SELECT fh.* FROM fungsi_hak fh JOIN fungsi_tugas f ON f.id=fh.fungsi_id WHERE f.kode='PEJABAT' AND fh.modul='tugas-saya'").get();
    const fungsiTugasPk = db2.prepare("SELECT fh.* FROM fungsi_hak fh JOIN fungsi_tugas f ON f.id=fh.fungsi_id WHERE f.kode='TUGAS_PK' AND fh.modul='tugas-saya'").get();
    db2.close();
    cek('baris DB lama diperbaiki: non-PK 0 semua, PK hapus 0, fungsi PEJABAT dicabut',
      barisNonPk.every(r => !r.boleh_lihat && !r.boleh_buat && !r.boleh_ubah && !r.boleh_hapus)
      && barisPk.boleh_lihat === 1 && barisPk.boleh_hapus === 0
      && (!fungsiPejabat || (!fungsiPejabat.boleh_lihat && !fungsiPejabat.boleh_submit
        && !fungsiPejabat.boleh_edit && !fungsiPejabat.boleh_hapus))
      && fungsiTugasPk.boleh_lihat === 1 && fungsiTugasPk.boleh_hapus === 0,
      JSON.stringify({ barisPk, fungsiPejabat, fungsiTugasPk }));
    cek('log start sesudah migrasi bersih', !/Cannot access|before initialization/i.test(sv.log()));
  } finally {
    await sv.berhenti();
  }
}

console.log(`\nHasil test-v165: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
