// Uji v1.47 — Kunci Peran/Alur (audit menyeluruh 13 Des 2026,
// keputusan Fayhsa): keputusan Sidang TPP bergerbang pejabat/Operator
// TPP, registrasi/Litmas hanya Bagian Registrasi, Perbarui Litmas =
// catat pelaksanaan berbukti, Kepala hanya melihat user, transisi
// registrasi berurutan, assign pembimbingan wajib dasar hukum/SK,
// error tanpa stack trace, must_change_password ditegakkan.
// Probe peran/IDOR nyata lewat HTTP sandbox; dashboard salinan DB
// terintegrasi dibandingkan acuan (total tetap, bagian menjumlah).
// Jalankan dari root salinan uji: node tools/test-v147.mjs
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, rmSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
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

console.log('== Sintaks + versi + UI statis ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v1.57 (kunci disesuaikan v1.57)',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.84';"));
cek('tombol "+ Tambah Litmas" hilang dari menu Litmas + Profil 360',
  !app.includes('+ Tambah Litmas') && !app.includes('openLitmasAddModal'));
cek('UI Perbarui = pelaksanaan berbukti + Revisi Data Registrasi',
  app.includes('Catat Pelaksanaan') && app.includes('bukti-pelaksanaan')
  && app.includes('openLitmasRevisiModal') && app.includes('registrasi_id: REGW.regId'));
cek('server: lantai inti + migrasi matriks + error global',
  srv.includes('ATURAN_INTI_MATRIKS_V147') && srv.includes('migrateV147')
  && srv.includes('requireRegistrasi') && srv.includes('bolehPutuskanSidang')
  && srv.includes('Error tak tertangani'));

function buatSandbox(dbSumber = null) {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v147-'));
  cpSync(path.join(akar, 'server.js'), path.join(dir, 'server.js'));
  cpSync(path.join(akar, 'hari-libur-skb-2026-2027.json'), path.join(dir, 'hari-libur-skb-2026-2027.json'));
  cpSync(path.join(akar, 'lib'), path.join(dir, 'lib'), { recursive: true });
  cpSync(path.join(akar, 'db'), path.join(dir, 'db'), { recursive: true });
  cpSync(path.join(akar, 'public'), path.join(dir, 'public'), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'), path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  if (dbSumber) cpSync(dbSumber, path.join(dir, 'data', 'monalisa.db'));
  return dir;
}
let portBerikut = 32147 + Math.floor(Math.random() * 400);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v147', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.FONNTE_MOCK_MODE; delete env.FONNTE_SAPU_SEKARANG;
  delete env.MONALISA_CONFIG_INSTANSI;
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
  return {
    base, keluaran: () => keluaran,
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
    hasil.body.user.must_change_password = false;
  }
  hasil.id = hasil.body.user && hasil.body.user.id;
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

console.log('== Sandbox peran/alur ==');
{
  const dir = buatSandbox();
  const sv = await jalankanServer(dir);
  try {
    // must_change ditegakkan sebelum ganti password.
    const mentah = await loginMentah(sv.base, 'admin', 'admin123');
    cek('login seed must_change_password=true', mentah.ok && mentah.body.user.must_change_password === true);
    const terkunci = await api(sv.base, mentah.cookie, 'GET', '/api/dashboard');
    cek('must_change: API lain ditolak 403 sebelum ganti password',
      terkunci.status === 403 && terkunci.json && terkunci.json.must_change_password === true,
      `=${terkunci.status} ${terkunci.teks.slice(0, 120)}`);
    cek('must_change: /api/me tetap boleh',
      (await api(sv.base, mentah.cookie, 'GET', '/api/me')).ok);

    const admin = await login(sv.base, 'admin', 'admin123');
    const kepala = await login(sv.base, 'kepala', 'kepala123');
    const kasi = await login(sv.base, 'kasi_bkd', 'kasi123');
    const kasubsiReg = await login(sv.base, 'kasubsi_reg', 'reg123');
    const pk1 = await login(sv.base, 'fayhsa', 'fayhsa123');
    cek('login semua peran seed sesudah ganti password',
      [admin, kepala, kasi, kasubsiReg, pk1].every(x => x.ok && x.id));

    // Fixture user tambahan + fungsi.
    buatUser.n = 100;
    async function buatUser(username, nama, peran, seksi = 'BKD') {
      const r = await api(sv.base, admin.cookie, 'POST', '/api/users',
        { username, password: 'uji12345', nama, peran, seksi, nip: '199001012020011' + String(++buatUser.n).padStart(3,'0'), jabatan_fungsional: peran === 'PK' ? 'PK_PERTAMA' : null });
      if (!r.ok) throw new Error('buat user ' + username + ' gagal: ' + r.teks);
      return login(sv.base, username, 'uji12345');
    }
    const pk2 = await buatUser('pk_dua147', 'PK Dua Uji', 'PK');
    const kasubsiBimkemas = await buatUser('kasubsi_bimkemas147', 'Kasubsi Bimkemas Uji', 'KASUBSI_BIMKEMAS');
    const kasubsiBimker = await buatUser('kasubsi_bimker147', 'Kasubsi Bimker Uji', 'KASUBSI_BIMKER');
    const opReg = await buatUser('op_reg147', 'Operator Registrasi Uji', 'PK');
    const opTpp = await buatUser('op_tpp147', 'Operator TPP Uji', 'PK');
    const daftarFungsi = (await api(sv.base, admin.cookie, 'GET', '/api/fungsi')).json;
    const fungsiId = (kode) => {
      const rows = Array.isArray(daftarFungsi) ? daftarFungsi : (daftarFungsi.fungsi || []);
      return (rows.find(f => f.kode === kode) || {}).id;
    };
    cek('fungsi OPERATOR_REGISTRASI + OPERATOR_TPP ada', !!(fungsiId('OPERATOR_REGISTRASI') && fungsiId('OPERATOR_TPP')));
    await api(sv.base, admin.cookie, 'POST', `/api/users/${opReg.id}/fungsi`, { fungsi_id: fungsiId('OPERATOR_REGISTRASI') });
    await api(sv.base, admin.cookie, 'POST', `/api/users/${opTpp.id}/fungsi`, { fungsi_id: fungsiId('OPERATOR_TPP') });

    console.log('== Kepala hanya melihat user/Admin TU ==');
    cek('Kepala melihat daftar user', (await api(sv.base, kepala.cookie, 'GET', '/api/users')).ok);
    cek('Kepala reset password Admin ditolak 403',
      (await api(sv.base, kepala.cookie, 'POST', `/api/users/${admin.id}/reset-password`, {})).status === 403);
    cek('Kepala buat ADMIN_TU baru ditolak 403',
      (await api(sv.base, kepala.cookie, 'POST', '/api/users',
        { username: 'admin_bajakan147', password: 'uji12345', nama: 'Bajakan', peran: 'ADMIN_TU', seksi: 'UMUM', nip: '199001012020019999' })).status === 403);
    cek('Kepala demosi Admin TU ditolak 403',
      (await api(sv.base, kepala.cookie, 'PUT', `/api/users/${admin.id}`, { peran: 'PK' })).status === 403);
    cek('Kepala ubah matriks hak akses ditolak 403',
      (await api(sv.base, kepala.cookie, 'PUT', '/api/hak-akses',
        { perubahan: [{ modul: 'users', peran: 'KEPALA', boleh_lihat: 1, boleh_buat: 1, boleh_ubah: 1, boleh_hapus: 1 }] })).status === 403);
    cek('Admin TU membuka aturan inti lewat matriks ditolak 400',
      (await api(sv.base, admin.cookie, 'PUT', '/api/hak-akses',
        { perubahan: [{ modul: 'litmas', peran: 'PK', boleh_lihat: 1, boleh_buat: 1, boleh_ubah: 1, boleh_hapus: 0 }] })).status === 400);
    const matriks = (await api(sv.base, admin.cookie, 'GET', '/api/hak-akses')).json.matriks || [];
    const sel = (modul, peran) => matriks.find(m => m.modul === modul && m.peran === peran) || {};
    cek('matriks bawaan: litmas/buat + registrasi hanya Registrasi/Admin, users Kepala lihat saja',
      sel('litmas', 'PK').boleh_buat === 0 && sel('litmas', 'KEPALA').boleh_buat === 0
      && sel('litmas', 'KASUBSI_REGISTRASI').boleh_buat === 1
      && sel('registrasi', 'KASI').boleh_buat === 0 && sel('registrasi', 'KASUBSI_BIMKER').boleh_ubah === 0
      && sel('users', 'KEPALA').boleh_lihat === 1 && sel('users', 'KEPALA').boleh_ubah === 0
      && sel('sidang', 'PK').boleh_ubah === 0);

    console.log('== Registrasi hanya Bagian Registrasi ==');
    for (const [nama, sesi] of [['PK', pk1], ['Kepala', kepala], ['Kasi', kasi], ['Kasubsi Bimkemas', kasubsiBimkemas], ['Kasubsi Bimker', kasubsiBimker]]) {
      cek(`${nama} buat registrasi ditolak 403`,
        (await api(sv.base, sesi.cookie, 'POST', '/api/registrasi', { jenis_masuk: 'PERMINTAAN_LITMAS' })).status === 403);
      cek(`${nama} buat klien ditolak 403`,
        (await api(sv.base, sesi.cookie, 'POST', '/api/klien', { nama: 'Klien Bajakan 147', kategori: 'Dewasa' })).status === 403);
    }
    const reg = await api(sv.base, kasubsiReg.cookie, 'POST', '/api/registrasi',
      { jenis_masuk: 'SK_PB', pemohon: 'Lapas Uji', dasar_hukum_jenis: 'SK_REINTEGRASI', dasar_hukum_nomor: 'SK-147/UJI/2027', dasar_hukum_tanggal: '2027-01-04', dasar_hukum_penerbit: 'Lapas' });
    cek('Kasubsi Registrasi buat registrasi berdasar hukum boleh', reg.ok, reg.teks.slice(0, 160));
    const regId = reg.json && reg.json.id;
    cek('lompat transisi DITERIMA->SELESAI ditolak 400',
      (await api(sv.base, kasubsiReg.cookie, 'PUT', `/api/registrasi/${regId}/tahap`, { tahap: 'SELESAI' })).status === 400);
    cek('tahap berurutan DITERIMA->VERIFIKASI_DOKUMEN boleh',
      (await api(sv.base, kasubsiReg.cookie, 'PUT', `/api/registrasi/${regId}/tahap`, { tahap: 'VERIFIKASI_DOKUMEN' })).ok);
    cek('TERDAFTAR tanpa klien terikat ditolak 400',
      (await api(sv.base, kasubsiReg.cookie, 'PUT', `/api/registrasi/${regId}/tahap`, { tahap: 'TERDAFTAR' })).status === 400);

    const klien1 = await api(sv.base, opReg.cookie, 'POST', '/api/klien',
      { nama: 'Klien Uji 147 Satu', kategori: 'Dewasa', jenis_program: 'PB', pk_id: pk1.id });
    cek('Operator Registrasi (berperan PK) buat klien boleh', klien1.ok, klien1.teks.slice(0, 160));
    const klien1Id = klien1.json.id;
    const klien2 = await api(sv.base, kasubsiReg.cookie, 'POST', '/api/klien',
      { nama: 'Klien Uji 147 Dua', kategori: 'Dewasa', jenis_program: 'PB', pk_id: pk2.id });
    const klien2Id = klien2.json.id;
    await api(sv.base, kasubsiReg.cookie, 'PUT', `/api/registrasi/${regId}`, { klien_id: klien1Id });
    cek('TERDAFTAR sesudah klien terikat boleh',
      (await api(sv.base, kasubsiReg.cookie, 'PUT', `/api/registrasi/${regId}/tahap`, { tahap: 'TERDAFTAR' })).ok);
    cek('LAYANAN tanpa penjamin/alasan lewati ditolak 400',
      (await api(sv.base, kasubsiReg.cookie, 'PUT', `/api/registrasi/${regId}/tahap`, { tahap: 'LAYANAN' })).status === 400);
    const penjamin = await api(sv.base, kasubsiReg.cookie, 'POST', `/api/klien/${klien1Id}/penjamin`,
      { nama: 'Penjamin Uji 147', hubungan: 'Keluarga', status: 'Aktif' });
    cek('Kasubsi Registrasi daftar penjamin boleh', penjamin.ok, penjamin.teks.slice(0, 160));
    cek('Kepala daftar penjamin ditolak 403',
      (await api(sv.base, kepala.cookie, 'POST', `/api/klien/${klien1Id}/penjamin`, { nama: 'Penjamin Bajakan', hubungan: 'X' })).status === 403);
    // v1.48: tahap otomatis — sesudah penjamin tahapnya PENJAMIN,
    // LAYANAN hanya sesudah assign layanan (lompat manual ditolak).
    cek('sesudah penjamin tahap otomatis PENJAMIN, lompat LAYANAN ditolak',
      (await api(sv.base, kasubsiReg.cookie, 'PUT', `/api/registrasi/${regId}/tahap`, { tahap: 'LAYANAN' })).status === 400
      && ((await api(sv.base, kasubsiReg.cookie, 'GET', `/api/registrasi/${regId}`)).json || {}).tahap === 'PENJAMIN');

    console.log('== Assign pembimbingan wajib dasar hukum/SK ==');
    cek('assign Pembimbingan tanpa registrasi_id ditolak 400',
      (await api(sv.base, kasubsiReg.cookie, 'POST', `/api/klien/${klien1Id}/layanan`,
        { jenis_layanan: 'Pembimbingan', program: 'PB', pk_id: pk1.id })).status === 400);
    const regTanpaDh = await api(sv.base, kasubsiReg.cookie, 'POST', '/api/registrasi', { jenis_masuk: 'SK_PB', pemohon: 'Lapas Uji' });
    cek('assign Pembimbingan registrasi tanpa dasar hukum ditolak 400',
      (await api(sv.base, kasubsiReg.cookie, 'POST', `/api/klien/${klien1Id}/layanan`,
        { jenis_layanan: 'Pembimbingan', program: 'PB', pk_id: pk1.id, registrasi_id: regTanpaDh.json.id })).status === 400);
    const assignBimbingan = await api(sv.base, kasubsiReg.cookie, 'POST', `/api/klien/${klien1Id}/layanan`,
      { jenis_layanan: 'Pembimbingan', program: 'PB', pk_id: pk1.id, registrasi_id: regId, tgl_ekspirasi: '2028-12-31' }); // v1.55 mandatory ekspirasi
    cek('assign Pembimbingan tertaut SK boleh (wizard registrasi_id)', assignBimbingan.ok, assignBimbingan.teks.slice(0, 200));
    cek('Kepala assign layanan ditolak 403',
      (await api(sv.base, kepala.cookie, 'POST', `/api/klien/${klien1Id}/layanan`,
        { jenis_layanan: 'Litmas PB', registrasi_id: regId })).status === 403);

    console.log('== Litmas hanya Registrasi; Perbarui = pelaksanaan ==');
    cek('PK buat Litmas ditolak 403',
      (await api(sv.base, pk1.cookie, 'POST', '/api/litmas',
        { klien_id: klien1Id, jenis_litmas: 'PB', pemohon: 'Lapas Uji' })).status === 403);
    cek('Kepala buat Litmas ditolak 403',
      (await api(sv.base, kepala.cookie, 'POST', '/api/litmas',
        { klien_id: klien1Id, jenis_litmas: 'PB', pemohon: 'Lapas Uji' })).status === 403);
    const litmas1 = await api(sv.base, kasubsiReg.cookie, 'POST', '/api/litmas',
      { klien_id: klien1Id, jenis_litmas: 'PB', pemohon: 'Lapas Uji', pk_id: pk1.id, no_permintaan: '147/Lit.PB/01/I/2027', tgl_permintaan: '2027-01-04', tgl_diterima: '2027-01-04' });
    cek('Kasubsi Registrasi buat Litmas boleh', litmas1.ok, litmas1.teks.slice(0, 160));
    const litmas1Id = litmas1.json.id;
    const litmas2 = await api(sv.base, opReg.cookie, 'POST', '/api/litmas',
      { klien_id: klien2Id, jenis_litmas: 'PB', pemohon: 'Lapas Uji', pk_id: pk2.id, no_permintaan: '148/Lit.PB/01/I/2027', tgl_permintaan: '2027-01-04', tgl_diterima: '2027-01-04' });
    cek('Operator Registrasi buat Litmas klien PK lain boleh', litmas2.ok, litmas2.teks.slice(0, 160));
    const litmas2Id = litmas2.json.id;
    // v1.50 — pk_id kiriman POST Litmas diabaikan; PK penulis lahir
    // dari Penunjukan PK resmi sesudah Litmas dibuat.
    cek('Penunjukan PK Litmas 1 (v1.50)', (await api(sv.base, kasubsiReg.cookie, 'POST', '/api/tugas',
      { pk_id: pk1.id, klien_id: klien1Id, kedudukan_id: litmas1.json.kedudukan_id, litmas_id: litmas1Id, jenis_tugas: 'Laksanakan Litmas PB' })).ok);
    cek('Penunjukan PK Litmas 2 (v1.50)', (await api(sv.base, opReg.cookie, 'POST', '/api/tugas',
      { pk_id: pk2.id, klien_id: klien2Id, kedudukan_id: litmas2.json.kedudukan_id, litmas_id: litmas2Id, jenis_tugas: 'Laksanakan Litmas PB' })).ok);

    cek('PK lain Perbarui Litmas bukan miliknya ditolak 403',
      (await api(sv.base, pk2.cookie, 'PUT', `/api/litmas/${litmas1Id}`, { status: 'Diproses' })).status === 403);
    cek('Kepala Perbarui Litmas ditolak 403 (hanya melihat)',
      (await api(sv.base, kepala.cookie, 'PUT', `/api/litmas/${litmas1Id}`, { status: 'Diproses' })).status === 403);
    cek('PK penulis ganti pk_id diam-diam ditolak 403',
      (await api(sv.base, pk1.cookie, 'PUT', `/api/litmas/${litmas1Id}`, { pk_id: pk2.id })).status === 403);
    cek('PK penulis ubah nomor Litmas lewat Perbarui ditolak 403',
      (await api(sv.base, pk1.cookie, 'PUT', `/api/litmas/${litmas1Id}`, { no_permintaan: '999/Lit.PB/01/I/2027' })).status === 403);
    cek('PK penulis catat pelaksanaan Diproses boleh',
      (await api(sv.base, pk1.cookie, 'PUT', `/api/litmas/${litmas1Id}`,
        { status: 'Diproses', rekomendasi: 'Rekomendasi uji 147', catatan_pelaksanaan: 'Wawancara selesai' })).ok);
    const selesaiTanpaBukti = await api(sv.base, pk1.cookie, 'PUT', `/api/litmas/${litmas1Id}`, { status: 'Selesai' });
    cek('Selesai tanpa bukti pelaksanaan ditolak 400',
      selesaiTanpaBukti.status === 400 && /bukti pelaksanaan/i.test(selesaiTanpaBukti.teks),
      `=${selesaiTanpaBukti.status} ${selesaiTanpaBukti.teks.slice(0, 160)}`);
    const fd = new FormData();
    fd.append('surat_tugas', new Blob(['%PDF-uji'], { type: 'application/pdf' }), 'surat-tugas-ttd.pdf');
    fd.append('foto_bukti', new Blob(['foto'], { type: 'image/jpeg' }), 'foto-bukti.jpg');
    const upBukti = await fetch(`${sv.base}/api/litmas/${litmas1Id}/bukti-pelaksanaan`,
      { method: 'POST', headers: { Cookie: pk1.cookie }, body: fd });
    cek('PK penulis unggah surat tugas ttd + foto bukti boleh', upBukti.ok, `=${upBukti.status}`);
    const fd2 = new FormData();
    fd2.append('foto_bukti', new Blob(['foto'], { type: 'image/jpeg' }), 'foto.jpg');
    const upBuktiLain = await fetch(`${sv.base}/api/litmas/${litmas1Id}/bukti-pelaksanaan`,
      { method: 'POST', headers: { Cookie: pk2.cookie }, body: fd2 });
    cek('PK lain unggah bukti Litmas bukan miliknya ditolak 403', upBuktiLain.status === 403, `=${upBuktiLain.status}`);
    cek('Selesai sesudah bukti tercatat boleh',
      (await api(sv.base, pk1.cookie, 'PUT', `/api/litmas/${litmas1Id}`, { status: 'Selesai' })).ok);
    cek('PK revisi data Litmas ditolak 403',
      (await api(sv.base, pk1.cookie, 'PUT', `/api/litmas/${litmas1Id}/revisi`, { pemohon: 'Pemohon Baru' })).status === 403);
    cek('Registrasi revisi data Litmas boleh',
      (await api(sv.base, kasubsiReg.cookie, 'PUT', `/api/litmas/${litmas1Id}/revisi`, { pemohon: 'Lapas Uji Revisi' })).ok);

    console.log('== Keputusan Sidang TPP bergerbang + scope baca ==');
    // Litmas2 diselesaikan penulisnya dengan bukti.
    await api(sv.base, pk2.cookie, 'PUT', `/api/litmas/${litmas2Id}`, { status: 'Diproses' });
    const fd3 = new FormData();
    fd3.append('foto_bukti', new Blob(['foto'], { type: 'image/jpeg' }), 'foto2.jpg');
    await fetch(`${sv.base}/api/litmas/${litmas2Id}/bukti-pelaksanaan`,
      { method: 'POST', headers: { Cookie: pk2.cookie }, body: fd3 });
    await api(sv.base, pk2.cookie, 'PUT', `/api/litmas/${litmas2Id}`, { status: 'Selesai' });

    // v1.52 superseded: Buat Sidang manual hanya gabungan/izin/
    // pencabutan berlabel; Sidang Litmas dari Antrean ber-anev.
    const sidang = await api(sv.base, opTpp.cookie, 'POST', '/api/sidang',
      { tanggal: '2027-01-11', tempat: 'Ruang Sidang Uji', ketua: 'Ketua Uji', jenis_sidang: 'GABUNGAN' });
    cek('Operator TPP buat Sidang Gabungan manual boleh (v1.52)', sidang.ok, sidang.teks.slice(0, 160));
    const sidangId = sidang.json.id;
    cek('PK biasa buat sidang ditolak 403',
      (await api(sv.base, pk1.cookie, 'POST', '/api/sidang', { tanggal: '2027-01-11' })).status === 403);
    const peserta1 = await api(sv.base, pk1.cookie, 'POST', `/api/sidang/${sidangId}/klien`, { litmas_id: litmas1Id });
    // Litmas 2027 belum lolos anev -> gerbang anev v1.31 tetap menolak;
    // pakai jalur impor historis tidak; jadi peserta dibuat sesudah
    // anev lulus di bawah bila perlu. Di sini cukup buktikan gerbangnya.
    cek('ajukan peserta belum lolos anev ditolak (aturan v1.31 utuh)',
      peserta1.status === 400 && /anev/i.test(peserta1.teks), `=${peserta1.status} ${peserta1.teks.slice(0, 160)}`);

    // Fixture peserta sidang langsung di DB sandbox (keputusan historis
    // setara impor) untuk menguji gerbang keputusan + scope.
    const { DatabaseSync: Database } = require('node:sqlite');
    const dbx = new Database(path.join(dir, 'data', 'monalisa.db'));
    const sk1 = Number(dbx.prepare('INSERT INTO sidang_klien (sidang_id,litmas_id,klien_id,keputusan) VALUES (?,?,?,?)')
      .run(String(sidangId), String(litmas1Id), String(klien1Id), 'Diajukan').lastInsertRowid);
    const sk2 = Number(dbx.prepare('INSERT INTO sidang_klien (sidang_id,litmas_id,klien_id,keputusan) VALUES (?,?,?,?)')
      .run(String(sidangId), String(litmas2Id), String(klien2Id), 'Diajukan').lastInsertRowid);
    dbx.close();

    cek('PK ubah keputusan sidang klien PK lain ditolak 403',
      (await api(sv.base, pk1.cookie, 'PUT', `/api/sidang-klien/${sk2}`, { keputusan: 'Disetujui' })).status === 403);
    cek('PK penulis ubah keputusan sidang kliennya sendiri ditolak 403',
      (await api(sv.base, pk1.cookie, 'PUT', `/api/sidang-klien/${sk1}`, { keputusan: 'Disetujui' })).status === 403);
    cek('Admin TU mencatat keputusan sidang ditolak 403',
      (await api(sv.base, admin.cookie, 'PUT', `/api/sidang-klien/${sk1}`, { keputusan: 'Disetujui' })).status === 403);
    cek('Kasubsi Registrasi mencatat keputusan ditolak 403',
      (await api(sv.base, kasubsiReg.cookie, 'PUT', `/api/sidang-klien/${sk1}`, { keputusan: 'Disetujui' })).status === 403);
    cek('Kasubsi Bimker mencatat keputusan ditolak 403',
      (await api(sv.base, kasubsiBimker.cookie, 'PUT', `/api/sidang-klien/${sk1}`, { keputusan: 'Disetujui' })).status === 403);
    cek('Operator TPP mencatat keputusan kasus PK lain boleh',
      (await api(sv.base, opTpp.cookie, 'PUT', `/api/sidang-klien/${sk1}`,
        { keputusan: 'Disetujui', catatan_keputusan: 'Sesuai sidang uji' })).ok);
    cek('Kepala mencatat keputusan boleh',
      (await api(sv.base, kepala.cookie, 'PUT', `/api/sidang-klien/${sk2}`,
        { keputusan: 'Ditunda', catatan_keputusan: 'Menunggu berkas' })).ok);
    cek('PK mengubah status sidang ditolak 403',
      (await api(sv.base, pk1.cookie, 'PUT', `/api/sidang/${sidangId}`, { status: 'Selesai' })).status === 403);
    // v1.52 superseded: status sidang turunan keputusan peserta,
    // tidak diubah manual siapa pun (Admin TU/Operator TPP 400).
    cek('Admin TU ubah status sidang manual ditolak 400 (v1.52 turunan)',
      (await api(sv.base, admin.cookie, 'PUT', `/api/sidang/${sidangId}`, { status: 'Selesai' })).status === 400);
    cek('Operator TPP ubah status sidang manual ditolak 400 (v1.52 turunan keputusan)',
      (await api(sv.base, opTpp.cookie, 'PUT', `/api/sidang/${sidangId}`, { status: 'Selesai' })).status === 400);

    const detailPk1 = await api(sv.base, pk1.cookie, 'GET', `/api/sidang/${sidangId}`);
    cek('PK membaca sidang caseload-nya, peserta lain tersaring',
      detailPk1.ok && detailPk1.json.items.length === 1
      && Number(detailPk1.json.items[0].klien_id) === Number(klien1Id),
      detailPk1.teks.slice(0, 200));
    const sidangLain = await api(sv.base, opTpp.cookie, 'POST', '/api/sidang', { tanggal: '2027-01-12', jenis_sidang: 'IZIN' });
    // Superseded v1.76 (bug jadwal 16 Des 2026): jadwal tampil untuk
    // semua PK di Antrean + tombol Detail, jadi detail jadwal kosong/
    // tanpa peserta caseload terbuka dengan peserta tersaring kosong
    // (bukan 404 'Sidang tidak ditemukan'); finalisasi tersaring null.
    const detailTanpaPeserta = await api(sv.base, pk1.cookie, 'GET', `/api/sidang/${sidangLain.json.id}`);
    cek('PK membaca jadwal sidang tanpa peserta caseload-nya: terbuka, peserta kosong',
      detailTanpaPeserta.ok && detailTanpaPeserta.json.items.length === 0
      && detailTanpaPeserta.json.jumlah_peserta === 0,
      detailTanpaPeserta.teks.slice(0, 200));
    const finTanpaPeserta = await api(sv.base, pk1.cookie, 'GET', `/api/sidang/${sidangLain.json.id}/finalisasi`);
    cek('PK finalisasi sidang bukan caseload-nya: tersaring null, bukan 404',
      finTanpaPeserta.ok && finTanpaPeserta.json.finalisasi === null,
      finTanpaPeserta.teks.slice(0, 200));
    const daftarPk1 = await api(sv.base, pk1.cookie, 'GET', '/api/sidang');
    const rowsPk1 = Array.isArray(daftarPk1.json) ? daftarPk1.json : (daftarPk1.json.rows || []);
    cek('daftar sidang PK hanya caseload-nya',
      rowsPk1.some(r => Number(r.id) === Number(sidangId))
      && !rowsPk1.some(r => Number(r.id) === Number(sidangLain.json.id)));

    console.log('== Celah minor: Litmas langsung Selesai / reaktivasi kedudukan / dokumen umum ==');
    // (1) POST /api/litmas langsung Selesai tanpa bukti ditolak,
    // sama seperti Perbarui/revisi; Masuk/Diproses tetap boleh.
    const litmasLangsungSelesai = await api(sv.base, kasubsiReg.cookie, 'POST', '/api/litmas',
      { klien_id: klien1Id, jenis_litmas: 'PB', pemohon: 'Lapas Uji', pk_id: pk1.id, status: 'Selesai', no_permintaan: '150/Lit.PB/01/I/2027', tgl_permintaan: '2027-01-04', tgl_diterima: '2027-01-04' });
    cek('Registrasi buat Litmas langsung Selesai tanpa bukti ditolak 400',
      litmasLangsungSelesai.status === 400 && /bukti pelaksanaan/i.test(litmasLangsungSelesai.teks),
      `=${litmasLangsungSelesai.status} ${litmasLangsungSelesai.teks.slice(0, 160)}`);
    cek('Admin TU buat Litmas langsung Selesai tanpa bukti ditolak 400',
      (await api(sv.base, admin.cookie, 'POST', '/api/litmas',
        { klien_id: klien1Id, jenis_litmas: 'PB', pemohon: 'Lapas Uji', pk_id: pk1.id, status: 'Selesai' })).status === 400);
    const litmasMasuk = await api(sv.base, kasubsiReg.cookie, 'POST', '/api/litmas',
      { klien_id: klien1Id, jenis_litmas: 'PB', pemohon: 'Lapas Uji', pk_id: pk1.id, status: 'Masuk', no_permintaan: '151/Lit.PB/01/I/2027', tgl_permintaan: '2027-01-04', tgl_diterima: '2027-01-04' });
    cek('Registrasi buat Litmas status Masuk tetap boleh', litmasMasuk.ok, litmasMasuk.teks.slice(0, 160));
    // v1.50 — PK penulis Litmas Masuk lewat Penunjukan PK resmi.
    cek('Penunjukan PK Litmas Masuk (v1.50)', (await api(sv.base, kasubsiReg.cookie, 'POST', '/api/tugas',
      { pk_id: pk1.id, klien_id: klien1Id, kedudukan_id: litmasMasuk.json.kedudukan_id, litmas_id: litmasMasuk.json.id, jenis_tugas: 'Laksanakan Litmas PB' })).ok);
    cek('Registrasi buat Litmas status Diproses tetap boleh',
      (await api(sv.base, kasubsiReg.cookie, 'POST', '/api/litmas',
        { klien_id: klien2Id, jenis_litmas: 'PB', pemohon: 'Lapas Uji', pk_id: pk2.id, status: 'Diproses', no_permintaan: '152/Lit.PB/01/I/2027', tgl_permintaan: '2027-01-04', tgl_diterima: '2027-01-04' })).ok);

    // (2) Reaktivasi kedudukan PB Selesai->Aktif wajib tautan SK sah.
    const kedPbSelesai = await api(sv.base, kasubsiReg.cookie, 'POST', `/api/klien/${klien2Id}/kedudukan`,
      { program: 'PB', jenis: 'Pembimbingan', status: 'Selesai', tgl_mulai: '2026-01-05', tgl_akhir: '2026-12-31', alasan_riwayat: 'Fixture riwayat uji v1.47' });
    cek('fixture kedudukan PB Selesai tanpa tautan SK dibuat Registrasi', kedPbSelesai.ok, kedPbSelesai.teks.slice(0, 160));
    const kedPbId = kedPbSelesai.json.id;
    cek('reaktivasi PB Selesai->Aktif tanpa registrasi_id ditolak 400',
      (await api(sv.base, kasubsiReg.cookie, 'PUT', `/api/klien/${klien2Id}/kedudukan/${kedPbId}`, { status: 'Aktif' })).status === 400);
    cek('reaktivasi PB dengan registrasi tanpa dasar hukum ditolak 400',
      (await api(sv.base, kasubsiReg.cookie, 'PUT', `/api/klien/${klien2Id}/kedudukan/${kedPbId}`,
        { status: 'Aktif', registrasi_id: regTanpaDh.json.id })).status === 400);
    cek('reaktivasi PB dengan SK milik klien lain ditolak 400',
      (await api(sv.base, kasubsiReg.cookie, 'PUT', `/api/klien/${klien2Id}/kedudukan/${kedPbId}`,
        { status: 'Aktif', registrasi_id: regId })).status === 400);
    const regSk2 = await api(sv.base, kasubsiReg.cookie, 'POST', '/api/registrasi',
      { jenis_masuk: 'SK_PB', pemohon: 'Lapas Uji', dasar_hukum_jenis: 'SK_REINTEGRASI', dasar_hukum_nomor: 'SK-148/UJI/2027', dasar_hukum_tanggal: '2027-01-04', dasar_hukum_penerbit: 'Lapas' });
    // v1.52: ubah status kedudukan wajib alasan koreksi tercatat.
    cek('reaktivasi PB dengan tautan SK sah + alasan boleh (v1.52)',
      (await api(sv.base, kasubsiReg.cookie, 'PUT', `/api/klien/${klien2Id}/kedudukan/${kedPbId}`,
        { status: 'Aktif', registrasi_id: regSk2.json.id, alasan: 'Reaktivasi ber-SK uji' })).ok);
    cek('tutup lagi kedudukan PB beralasan boleh (v1.52)',
      (await api(sv.base, kasubsiReg.cookie, 'PUT', `/api/klien/${klien2Id}/kedudukan/${kedPbId}`,
        { status: 'Selesai', tgl_akhir: '2027-06-30', alasan: 'Penutupan uji' })).ok);
    cek('reaktivasi PB tautan SK tercatat + alasan boleh tanpa kirim ulang registrasi_id (v1.52)',
      (await api(sv.base, kasubsiReg.cookie, 'PUT', `/api/klien/${klien2Id}/kedudukan/${kedPbId}`, { status: 'Aktif', alasan: 'Reaktivasi uji' })).ok);
    cek('ubah tgl_akhir kedudukan PB yang sudah Aktif tetap boleh',
      (await api(sv.base, kasubsiReg.cookie, 'PUT', `/api/klien/${klien2Id}/kedudukan/${kedPbId}`, { tgl_akhir: '2027-12-31' })).ok);
    // v1.49: kedudukan Litmas PB lahir dari Assign Layanan, bukan teks bebas.
    const kedLitmasPb = await api(sv.base, kasubsiReg.cookie, 'POST', `/api/klien/${klien2Id}/layanan`,
      { jenis_layanan: 'Litmas PB', jenis_litmas: 'PB', tgl_mulai: '2027-01-04', pemohon: 'Lapas Uji 147' }); // v1.55 mandatory pemohon
    if (kedLitmasPb.ok) {
      await api(sv.base, kasubsiReg.cookie, 'PUT',
        `/api/klien/${klien2Id}/kedudukan/${kedLitmasPb.json.kedudukan_id}`, { status: 'Selesai', tgl_akhir: '2027-01-20' });
      kedLitmasPb.json.id = kedLitmasPb.json.kedudukan_id;
    }
    cek('reaktivasi kedudukan Litmas PB (bukan pembimbingan) tanpa SK tetap boleh',
      kedLitmasPb.ok && (await api(sv.base, kasubsiReg.cookie, 'PUT',
        `/api/klien/${klien2Id}/kedudukan/${kedLitmasPb.json.id}`, { status: 'Aktif' })).ok);

    // (3) Dokumen umum bergerbang peran; jenis bukti Litmas tidak
    // bisa dipalsukan lewat endpoint dokumen umum.
    async function unggahDokumen(sesi, klienId, jenis, litmasId) {
      const fdDok = new FormData();
      fdDok.append('jenis', jenis);
      if (litmasId) fdDok.append('litmas_id', String(litmasId));
      fdDok.append('file', new Blob(['%PDF-uji'], { type: 'application/pdf' }), 'dokumen-uji.pdf');
      const r = await fetch(`${sv.base}/api/klien/${klienId}/dokumen`,
        { method: 'POST', headers: { Cookie: sesi.cookie }, body: fdDok });
      return { ok: r.ok, status: r.status, teks: await r.text() };
    }
    for (const [nama, sesi] of [['Kepala', kepala], ['Kasi', kasi], ['Kasubsi Bimkemas', kasubsiBimkemas], ['Kasubsi Bimker', kasubsiBimker]]) {
      cek(`${nama} unggah dokumen umum ditolak 403`,
        (await unggahDokumen(sesi, klien1Id, 'Dokumen Lain')).status === 403);
    }
    cek('Kasubsi Registrasi unggah dokumen umum boleh',
      (await unggahDokumen(kasubsiReg, klien1Id, 'Surat Permintaan Litmas')).ok);
    cek('Admin TU unggah dokumen umum boleh',
      (await unggahDokumen(admin, klien1Id, 'Dokumen Lain')).ok);
    cek('Operator Registrasi unggah dokumen klien bukan caseload-nya boleh',
      (await unggahDokumen(opReg, klien2Id, 'Dokumen Lain')).ok);
    cek('PK pemilik caseload unggah living document Profil 360 boleh',
      (await unggahDokumen(pk1, klien1Id, 'Dokumen Lain')).ok);
    cek('PK bukan pemilik caseload unggah dokumen ditolak 403',
      (await unggahDokumen(pk2, klien1Id, 'Dokumen Lain')).status === 403);
    cek('PK penulis unggah jenis Foto Bukti Pelaksanaan lewat dokumen umum ditolak 403',
      (await unggahDokumen(pk1, klien1Id, 'Foto Bukti Pelaksanaan', litmasMasuk.json.id)).status === 403);
    cek('Registrasi unggah jenis Surat Tugas Bertandatangan lewat dokumen umum ditolak 403',
      (await unggahDokumen(kasubsiReg, klien1Id, 'Surat Tugas Bertandatangan', litmasMasuk.json.id)).status === 403);
    cek('Kepala unggah jenis bukti pelaksanaan lewat dokumen umum ditolak 403',
      (await unggahDokumen(kepala, klien1Id, 'Sprint Bertandatangan', litmasMasuk.json.id)).status === 403);
    cek('bukti palsu lewat dokumen umum tidak membuka Selesai (tetap 400 tanpa bukti resmi)',
      (await api(sv.base, pk1.cookie, 'PUT', `/api/litmas/${litmasMasuk.json.id}`, { status: 'Selesai' })).status === 400);

    console.log('== Error tanpa stack trace/detail internal ==');
    const jsonRusak = await fetch(sv.base + '/api/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{rusak',
    });
    const teksRusak = await jsonRusak.text();
    cek('JSON rusak dijawab umum tanpa stack/path',
      jsonRusak.status === 400 && !/SyntaxError|at .*\(|node_modules|\/home\//.test(teksRusak),
      teksRusak.slice(0, 160));
    const fdSalah = new FormData();
    fdSalah.append('foto_bukti', new Blob(['x'], { type: 'text/plain' }), 'bukti.txt');
    const upSalah = await fetch(`${sv.base}/api/litmas/${litmas1Id}/bukti-pelaksanaan`,
      { method: 'POST', headers: { Cookie: pk1.cookie }, body: fdSalah });
    const teksSalah = await upSalah.text();
    cek('upload jenis salah dijawab umum tanpa detail internal',
      upSalah.status === 400 && !/MulterError|node_modules|\/home\/|at .*\(/.test(teksSalah),
      teksSalah.slice(0, 160));

    // Matriks lama melanggar diperbaiki migrasi saat start; perubahan
    // sah Admin TU di luar aturan inti tidak ditimpa.
    await api(sv.base, admin.cookie, 'PUT', '/api/hak-akses',
      { perubahan: [{ modul: 'laporan', peran: 'PK', boleh_lihat: 0, boleh_buat: 0, boleh_ubah: 0, boleh_hapus: 0 }] });
    await sv.berhenti();
    const db2 = new Database(path.join(dir, 'data', 'monalisa.db'));
    db2.prepare("UPDATE hak_akses SET boleh_buat=1, boleh_ubah=1 WHERE modul='litmas' AND peran='PK'").run();
    db2.prepare("UPDATE hak_akses SET boleh_buat=1, boleh_ubah=1, boleh_hapus=1 WHERE modul='users' AND peran='KEPALA'").run();
    db2.prepare("UPDATE hak_akses SET boleh_buat=1 WHERE modul='registrasi' AND peran='KEPALA'").run();
    db2.close();
    const sv2 = await jalankanServer(dir);
    try {
      const admin2 = await login(sv2.base, 'admin', 'admin123');
      const matriks2 = (await api(sv2.base, admin2.cookie, 'GET', '/api/hak-akses')).json.matriks || [];
      const sel2 = (modul, peran) => matriks2.find(m => m.modul === modul && m.peran === peran) || {};
      cek('migrasi v1.47 memperbaiki matriks lama yang melanggar aturan inti',
        sel2('litmas', 'PK').boleh_buat === 0 && sel2('users', 'KEPALA').boleh_ubah === 0
        && sel2('registrasi', 'KEPALA').boleh_buat === 0);
      cek('perubahan sah Admin TU di luar aturan inti tidak ditimpa migrasi',
        sel2('laporan', 'PK').boleh_lihat === 0);
      const kepala2 = await login(sv2.base, 'kepala', 'kepala123');
      cek('sesudah migrasi Kepala tetap tidak bisa reset password',
        (await api(sv2.base, kepala2.cookie, 'POST', `/api/users/${admin2.id}/reset-password`, {})).status === 403);
    } finally { await sv2.berhenti(); }
  } finally {
    try { await sv.berhenti(); } catch (e) { /* sudah berhenti */ }
    rmSync(dir, { recursive: true, force: true });
  }
}

console.log('== Dashboard salinan DB terintegrasi ==');
{
  const dbSumber = path.join(akar, '..', 'monalisa-hp-test-v2', 'monalisa-terintegrasi.db');
  if (!existsSync(dbSumber)) {
    console.log('  SKIP DB terintegrasi tidak ada di workspace ini');
  } else {
    const dir = buatSandbox(dbSumber);
    const sv = await jalankanServer(dir);
    try {
      const admin = await login(sv.base, 'admin', 'admin123');
      const dash = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json || {};
      console.log(`  dashboard: total=${dash.totalKlien} aktif=${dash.klienAktif} berakhir=${dash.klienBerakhir} belum=${dash.klienBelumAktif} litmasSaja=${dash.klienLitmasSaja}`);
      cek('dashboard total tetap 9.691 dan bagian menjumlah total (drift ekspirasi harian wajar)',
        dash.totalKlien === 9691
        && dash.klienAktif + dash.klienBerakhir + dash.klienBelumAktif + dash.klienLitmasSaja === dash.totalKlien,
        JSON.stringify({ t: dash.totalKlien, a: dash.klienAktif, b: dash.klienBerakhir, c: dash.klienBelumAktif, d: dash.klienLitmasSaja }));
    } finally { await sv.berhenti(); rmSync(dir, { recursive: true, force: true }); }
  }
}

console.log(`\nHasil v1.47: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
