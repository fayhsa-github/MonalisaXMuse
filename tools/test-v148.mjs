// Uji v1.48 — Rapikan Wizard Registrasi (keputusan Fayhsa 14 Des 2026):
// wizard 4 langkah (penerimaan/verifikasi di Assign Layanan), klien
// sudah ada + penjamin existing bisa dipilih, tahap registrasi
// otomatis/turunan, tanpa dropdown ubah tahap manual, dropdown
// bisa-diketik tidak ketimpa kartu berikutnya.
// Jalankan dari root salinan uji: node tools/test-v148.mjs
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
const css = readFileSync('public/style.css', 'utf8');

console.log('== Sintaks + versi + UI statis ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v1.49 (naik dari v1.48)',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v1.49';"));
cek('wizard tepat 4 langkah Data Klien -> Penjamin -> Assign Layanan -> Penunjukan PK',
  app.includes("const REG_WIZ_STEPS = ['Data Klien', 'Penjamin', 'Assign Layanan', 'Penunjukan PK & Tugas']"));
cek('tidak ada langkah penerimaan tersendiri di wizard',
  !app.includes("'Penerimaan & Verifikasi'") && !app.includes('regWizNext0'));
cek('isian penerimaan tampil di langkah Assign Layanan',
  app.includes('regWizPenerimaanHTML()') && app.includes('regWizSimpanPenerimaan')
  && app.includes('Checklist Verifikasi Surat') && app.includes('wJenisPenyerahan'));
cek('tidak ada dropdown ubah tahap manual di Detail Registrasi',
  !app.includes('Ubah tahap') && !app.includes('regTahapSel') && !app.includes('regUbahTahap')
  && app.includes('Tahap saat ini'));
cek('pilihan Klien baru vs Klien sudah ada + picker existing',
  app.includes('Klien baru') && app.includes('Klien sudah ada')
  && app.includes("klienPickerHTML('wKlienAda'") && app.includes("pickedKlien('wKlienAda')"));
cek('penjamin existing bisa dipilih + form penjamin baru',
  app.includes('Pakai penjamin ini') && app.includes('regWizPakaiPenjamin')
  && app.includes('Penjamin baru'));
cek('CSS dropdown bisa-diketik di atas kartu berikutnya (z-index konteks tumpuk)',
  css.includes('.card:has(.ss-wrap.terbuka)') && css.includes('.ss-wrap.terbuka{z-index:90}')
  && css.includes('.wizard-body:has(.ss-wrap.terbuka)')
  && css.includes('.card:has(.klien-saran:not(.hidden))'));
cek('form identitas CSV: minat bakat klien + agama/pendidikan penjamin',
  app.includes('wMinatBakat')
  && app.includes('Agama penjamin') && app.includes('Pendidikan penjamin')
  && srv.includes('minat_bakat') && srv.includes('pendidikan_terakhir'));
cek('alamat cukup kelurahan, wilayah otomatis (tanpa pilih provinsi/kota/kecamatan manual di wizard)',
  app.includes('wilayahDariKelurahan') && app.includes('perbaruiWilayahOtomatis')
  && !app.includes('id="wProv"') && !app.includes('id="wKec"')
  && !app.includes('id="rProv"') && !app.includes('id="rKec"')
  && !app.includes('Kecamatan penjamin</label><input'));
cek('blok penyerahan/SLA manual tidak tampil di bagian Penjamin/Alamat & Penjamin',
  !app.includes('id="rJenisPenyerahan"') && !app.includes('id="rTglTerima"')
  && !app.includes('Penjamin dicatat di tahap Litmas'));
cek('daftar penjamin existing rincian lengkap (nama/hubungan/alamat/kel-kec/HP/status)',
  app.includes('Hubungan: ${esc(p.hubungan') && app.includes('Alamat: ${esc(p.alamat')
  && app.includes('No HP: ${esc(p.no_telp'));
cek('server tahap turunan + sinkron otomatis',
  srv.includes('tahapTurunanRegistrasi') && srv.includes('sinkronTahapRegistrasi')
  && srv.includes('VERIFIKASI_DOKUMEN'));

function buatSandbox(dbSumber = null) {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v148-'));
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
let portBerikut = 32148 + Math.floor(Math.random() * 400);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v148', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
    base,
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

console.log('== Sandbox alur wizard 4 langkah ==');
{
  const dir = buatSandbox();
  const sv = await jalankanServer(dir);
  try {
    const admin = await login(sv.base, 'admin', 'admin123');
    const kepala = await login(sv.base, 'kepala', 'kepala123');
    const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
    const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
    cek('login peran seed', [admin, kepala, reg, pk].every(x => x.ok && x.id));
    const tahapDari = async (id) => ((await api(sv.base, reg.cookie, 'GET', `/api/registrasi/${id}`)).json || {}).tahap;

    console.log('== Gerbang peran registrasi (v1.47 tetap) ==');
    cek('PK buat registrasi ditolak 403',
      (await api(sv.base, pk.cookie, 'POST', '/api/registrasi', { jenis_masuk: 'PERMINTAAN_LITMAS' })).status === 403);
    cek('Kepala buat registrasi ditolak 403',
      (await api(sv.base, kepala.cookie, 'POST', '/api/registrasi', { jenis_masuk: 'PERMINTAAN_LITMAS' })).status === 403);

    console.log('== Alur klien baru: tahap otomatis naik ==');
    const r1 = await api(sv.base, reg.cookie, 'POST', '/api/registrasi', { jenis_masuk: 'PERMINTAAN_LITMAS' });
    const reg1 = r1.json.id;
    cek('registrasi baru tahap DITERIMA', r1.ok && (await tahapDari(reg1)) === 'DITERIMA');
    cek('lompat manual DITERIMA->SELESAI ditolak 400',
      (await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${reg1}/tahap`, { tahap: 'SELESAI' })).status === 400);
    const k1 = await api(sv.base, reg.cookie, 'POST', '/api/klien',
      { nama: 'Klien Uji 148 Satu', kategori: 'Dewasa', jenis_program: 'PB', jenis_penyerahan: 'LITMAS', lokasi_serah_terima: 'Bapas Induk' });
    cek('klien baru dibuat', k1.ok, k1.teks.slice(0, 160));
    cek('PK ikat klien ke registrasi ditolak 403',
      (await api(sv.base, pk.cookie, 'PUT', `/api/registrasi/${reg1}`, { klien_id: k1.json.id })).status === 403);
    cek('Kepala ikat klien ke registrasi ditolak 403',
      (await api(sv.base, kepala.cookie, 'PUT', `/api/registrasi/${reg1}`, { klien_id: k1.json.id })).status === 403);
    await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${reg1}`, { klien_id: k1.json.id });
    cek('klien terikat -> tahap otomatis TERDAFTAR', (await tahapDari(reg1)) === 'TERDAFTAR');
    cek('lompat manual TERDAFTAR->LAYANAN ditolak 400',
      (await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${reg1}/tahap`, { tahap: 'LAYANAN' })).status === 400);
    const pj1 = await api(sv.base, reg.cookie, 'POST', `/api/klien/${k1.json.id}/penjamin`,
      { nama: 'Penjamin Uji 148', hubungan: 'Keluarga', status: 'Aktif' });
    cek('penjamin didaftarkan', pj1.ok, pj1.teks.slice(0, 160));
    cek('penjamin -> tahap otomatis PENJAMIN', (await tahapDari(reg1)) === 'PENJAMIN');
    // Penerimaan diisi pas di Assign Layanan.
    const terima = await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${reg1}`,
      { jenis_masuk: 'PERMINTAAN_LITMAS', tgl_diterima: '2026-12-14', pemohon: 'Lapas Uji 148', petugas_penerima: 'Petugas Uji', catatan: 'Berkas diterima lengkap', jenis_penyerahan: 'LITMAS', lokasi_serah_terima: 'Pos Bapas' });
    cek('isian penerimaan tersimpan di langkah Assign', terima.ok, terima.teks.slice(0, 160));
    const ceklis = await api(sv.base, reg.cookie, 'POST', `/api/klien/${k1.json.id}/checklist`,
      { jenis_dokumen: 'Surat pengantar', status: 'Lengkap', catatan: '' });
    cek('checklist verifikasi tersimpan saat registrasi berjalan', ceklis.ok, ceklis.teks.slice(0, 160));
    const assign1 = await api(sv.base, reg.cookie, 'POST', `/api/klien/${k1.json.id}/layanan`,
      { registrasi_id: reg1, tahap: 'PASCA_AJUDIKASI', jenis_layanan: 'Litmas PB', program: 'PB', pemohon: 'Lapas Uji 148' });
    cek('assign Litmas PB boleh', assign1.ok && !!assign1.json.litmas_id, assign1.teks.slice(0, 200));
    cek('assign layanan -> tahap otomatis LAYANAN', (await tahapDari(reg1)) === 'LAYANAN');
    const tugas1 = await api(sv.base, reg.cookie, 'POST', '/api/tugas',
      { pk_id: pk.id, klien_id: k1.json.id, registrasi_id: reg1, kedudukan_id: assign1.json.kedudukan_id, litmas_id: assign1.json.litmas_id, jenis_tugas: 'Laksanakan Litmas PB', deadline: '2026-12-21' });
    cek('tunjuk PK boleh', tugas1.ok, tugas1.teks.slice(0, 200));
    cek('PK ditugaskan -> tahap otomatis PK_DITUGASKAN', (await tahapDari(reg1)) === 'PK_DITUGASKAN');
    cek('penutup wizard SELESAI sesudah PK ditugaskan boleh',
      (await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${reg1}/tahap`, { tahap: 'SELESAI' })).ok
      && (await tahapDari(reg1)) === 'SELESAI');
    const detail1 = (await api(sv.base, reg.cookie, 'GET', `/api/registrasi/${reg1}`)).json;
    cek('detail registrasi menampilkan data penerimaan tersimpan',
      detail1.tgl_diterima === '2026-12-14' && detail1.pemohon === 'Lapas Uji 148'
      && detail1.petugas_penerima === 'Petugas Uji' && detail1.catatan === 'Berkas diterima lengkap',
      JSON.stringify(detail1).slice(0, 240));

    console.log('== Assign pembimbingan wajib dasar hukum (v1.47 tetap) ==');
    const r2 = await api(sv.base, reg.cookie, 'POST', '/api/registrasi', { jenis_masuk: 'SK_PB', pemohon: 'Lapas Uji' });
    await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${r2.json.id}`, { klien_id: k1.json.id });
    cek('assign Pembimbingan registrasi tanpa dasar hukum ditolak 400',
      (await api(sv.base, reg.cookie, 'POST', `/api/klien/${k1.json.id}/layanan`,
        { jenis_layanan: 'Pembimbingan', program: 'PB', pk_id: pk.id, registrasi_id: r2.json.id })).status === 400);
    cek('assign Pembimbingan tanpa registrasi_id ditolak 400',
      (await api(sv.base, reg.cookie, 'POST', `/api/klien/${k1.json.id}/layanan`,
        { jenis_layanan: 'Pembimbingan', program: 'PB', pk_id: pk.id })).status === 400);

    console.log('== Klien sudah ada + penjamin existing ==');
    const kLama = await api(sv.base, reg.cookie, 'POST', '/api/klien',
      { nama: 'Klien Lama Uji 148', kategori: 'Dewasa', jenis_program: 'CB' });
    const pjA = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kLama.json.id}/penjamin`,
      { nama: 'Penjamin A 148', hubungan: 'Istri', status: 'Aktif' });
    const pjB = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kLama.json.id}/penjamin`,
      { nama: 'Penjamin B 148', hubungan: 'Anak', status: 'Aktif' });
    cek('ganti klien registrasi SELESAI ditolak 409',
      (await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${reg1}`, { klien_id: kLama.json.id })).status === 409);
    cek('ikat idempoten klien yang sama pada registrasi SELESAI tetap boleh',
      (await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${reg1}`, { klien_id: k1.json.id })).ok);
    const totalSebelum = ((await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json || {}).totalKlien;
    const r3 = await api(sv.base, reg.cookie, 'POST', '/api/registrasi', { jenis_masuk: 'PERMINTAAN_LITMAS' });
    const ikat = await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${r3.json.id}`, { klien_id: kLama.json.id });
    cek('ikat klien existing boleh (Bagian Registrasi)', ikat.ok, ikat.teks.slice(0, 160));
    cek('klien existing terikat -> tahap otomatis maju (TERDAFTAR/PENJAMIN)',
      ['TERDAFTAR', 'PENJAMIN'].includes(await tahapDari(r3.json.id)));
    // Klien existing tanpa penjamin: tepat TERDAFTAR.
    const kTanpaPj = await api(sv.base, reg.cookie, 'POST', '/api/klien',
      { nama: 'Klien Existing Tanpa Penjamin 148', kategori: 'Dewasa', jenis_program: 'PB' });
    const r3b = await api(sv.base, reg.cookie, 'POST', '/api/registrasi', { jenis_masuk: 'PERMINTAAN_LITMAS' });
    await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${r3b.json.id}`, { klien_id: kTanpaPj.json.id });
    cek('klien existing tanpa penjamin -> tahap otomatis TERDAFTAR',
      (await tahapDari(r3b.json.id)) === 'TERDAFTAR');
    // Pilih penjamin existing A (riwayat, Tidak Aktif) untuk perkara ini.
    const pakaiA = await api(sv.base, reg.cookie, 'PUT', `/api/klien/${kLama.json.id}/penjamin/${pjA.json.id}`, { status: 'Aktif' });
    cek('pilih penjamin existing boleh', pakaiA.ok, pakaiA.teks.slice(0, 160));
    let daftarPj = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${kLama.json.id}/penjamin`)).json;
    cek('penjamin A aktif lagi, B jadi Tidak Aktif, riwayat utuh (2 baris)',
      Array.isArray(daftarPj) && daftarPj.length === 2
      && daftarPj.find(p => p.id === pjA.json.id).status === 'Aktif'
      && daftarPj.find(p => p.id === pjB.json.id).status === 'Tidak Aktif',
      JSON.stringify(daftarPj).slice(0, 240));
    cek('penjamin existing terpilih -> tahap PENJAMIN', (await tahapDari(r3.json.id)) === 'PENJAMIN');
    const pjC = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kLama.json.id}/penjamin`,
      { nama: 'Penjamin C 148', hubungan: 'Saudara', status: 'Aktif' });
    daftarPj = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${kLama.json.id}/penjamin`)).json;
    cek('penjamin baru menonaktifkan lama, riwayat utuh (3 baris)',
      pjC.ok && daftarPj.length === 3
      && daftarPj.find(p => p.id === pjC.json.id).status === 'Aktif'
      && daftarPj.find(p => p.id === pjA.json.id).status === 'Tidak Aktif'
      && daftarPj.find(p => p.id === pjB.json.id).status === 'Tidak Aktif',
      JSON.stringify(daftarPj).slice(0, 240));
    const assignLama = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kLama.json.id}/layanan`,
      { registrasi_id: r3.json.id, tahap: 'PASCA_AJUDIKASI', jenis_layanan: 'Litmas CB', program: 'CB', pemohon: 'Lapas Uji 148' });
    cek('assign layanan baru di klien existing yang sama boleh',
      assignLama.ok && !!assignLama.json.kedudukan_id, assignLama.teks.slice(0, 200));
    cek('assign di klien existing -> tahap LAYANAN', (await tahapDari(r3.json.id)) === 'LAYANAN');
    const totalSesudah = ((await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json || {}).totalKlien;
    cek('jumlah klien tidak bertambah karena ikat/assign klien existing',
      totalSesudah === totalSebelum + 1, `sebelum=${totalSebelum} sesudah=${totalSesudah} (+1 klien tanpa penjamin fixture)`);
    cek('ganti klien registrasi berlayanan/tugas tertaut ditolak 409',
      (await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${r3.json.id}`, { klien_id: k1.json.id })).status === 409);
    cek('PK pilih penjamin existing ditolak 403',
      (await api(sv.base, pk.cookie, 'PUT', `/api/klien/${kLama.json.id}/penjamin/${pjA.json.id}`, { status: 'Aktif' })).status === 403);
    cek('Kepala tambah penjamin ditolak 403',
      (await api(sv.base, kepala.cookie, 'POST', `/api/klien/${kLama.json.id}/penjamin`, { nama: 'Penjamin Bajakan', hubungan: 'X' })).status === 403);

    console.log('== Identitas CSV + wilayah kelurahan otomatis + SLA otomatis ==');
    const refKel = (await api(sv.base, reg.cookie, 'GET', '/api/ref/kelurahan')).json || [];
    const refKec = (await api(sv.base, reg.cookie, 'GET', '/api/ref/kecamatan')).json || [];
    const refKota = (await api(sv.base, reg.cookie, 'GET', '/api/ref/kota')).json || [];
    const refProv = (await api(sv.base, reg.cookie, 'GET', '/api/ref/provinsi')).json || [];
    const kelUji = refKel.find(x => x.kecamatan_id);
    const kecUji = refKec.find(x => String(x.id) === String(kelUji.kecamatan_id));
    const kotaUji = refKota.find(x => String(x.id) === String(kecUji.kota_id));
    const provUji = refProv.find(x => String(x.id) === String(kotaUji.provinsi_id));
    const kWil = await api(sv.base, reg.cookie, 'POST', '/api/klien',
      { nama: 'Klien Wilayah Uji 148', kategori: 'Dewasa', jenis_program: 'PB', agama: 'Islam', pendidikan_terakhir: 'Lulus SMA', pekerjaan: 'Buruh', minat_bakat: 'Otomotif', alamat: 'Jl. Uji No. 1 RT 01/02', kelurahan_id: kelUji.id, no_hp: '08120000148' });
    cek('klien minat bakat + kelurahan saja dibuat', kWil.ok, kWil.teks.slice(0, 200));
    const detailWil = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${kWil.json.id}`)).json;
    cek('kecamatan/kota/provinsi klien otomatis dari kelurahan',
      String(detailWil.kecamatan_id) === String(kecUji.id)
      && String(detailWil.kota_id) === String(kotaUji.id)
      && String(detailWil.provinsi_id) === String(provUji.id),
      JSON.stringify({ kel: detailWil.kelurahan_id, kec: detailWil.kecamatan_id, kota: detailWil.kota_id, prov: detailWil.provinsi_id }));
    cek('minat bakat + tanggal terima/daftar otomatis tersimpan',
      detailWil.minat_bakat === 'Otomotif' && !!detailWil.tgl_terima && !!detailWil.tgl_daftar,
      JSON.stringify({ minat: detailWil.minat_bakat, terima: detailWil.tgl_terima, daftar: detailWil.tgl_daftar }));
    const pjWil = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kWil.json.id}/penjamin`,
      { nama: 'Penjamin Wilayah 148', hubungan: 'Ibu', agama: 'Islam', pendidikan_terakhir: 'Lulus SMP', pekerjaan: 'Pedagang', alamat: 'Jl. Uji No. 2', kelurahan: kelUji.nama, no_telp: '08130000148', status: 'Aktif' });
    const daftarPjWil = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${kWil.json.id}/penjamin`)).json;
    const pjWilRow = (daftarPjWil || []).find(x => x.id === pjWil.json.id) || {};
    cek('penjamin agama/pendidikan tersimpan + kecamatan otomatis dari kelurahan',
      pjWil.ok && pjWilRow.agama === 'Islam' && pjWilRow.pendidikan_terakhir === 'Lulus SMP'
      && pjWilRow.kelurahan === kelUji.nama && pjWilRow.kecamatan === kecUji.nama
      && pjWilRow.alamat === 'Jl. Uji No. 2' && pjWilRow.no_telp === '08130000148',
      JSON.stringify(pjWilRow).slice(0, 260));
    const rWil = await api(sv.base, reg.cookie, 'POST', '/api/registrasi',
      { jenis_masuk: 'SK_PB', pemohon: 'Lapas Uji', dasar_hukum_jenis: 'SK_REINTEGRASI', dasar_hukum_nomor: 'SK-148/WIL/2026', dasar_hukum_tanggal: '2026-12-14', dasar_hukum_penerbit: 'Lapas' });
    await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${rWil.json.id}`, { klien_id: kWil.json.id });
    const assignWil = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kWil.json.id}/layanan`,
      { registrasi_id: rWil.json.id, tahap: 'PASCA_AJUDIKASI', jenis_layanan: 'Pembimbingan', program: 'PB', pk_id: pk.id });
    const detailWil2 = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${kWil.json.id}`)).json;
    cek('tanggal pengenalan otomatis dari jadwal assign pembimbingan',
      assignWil.ok && !!detailWil2.tgl_pengenalan, JSON.stringify({ assign: assignWil.status, pengenalan: detailWil2.tgl_pengenalan }));

    console.log('== Satu pintu registrasi ==');
    cek('tidak ada form registrasi lama 5 langkah di menu Klien',
      !app.includes('wizardBox') && !app.includes('WIZARD_STEPS')
      && !app.includes('5 langkah, tersimpan setelah Review')
      && !app.includes('function renderWizard(') && !app.includes('function submitReg('));
    cek('tombol + Registrasi Klien mengarah Wizard Registrasi',
      (app.match(/show\('registrasi-wizard', \{fresh:true\}\)\">\+ Registrasi Klien/g) || []).length >= 2);
    cek('impor CSV tetap ada, pembuatan klien UI hanya wizard',
      app.includes('submitImportCSV')
      && (app.match(/api\('\/api\/klien', \{ method: 'POST'/g) || []).length === 1);

    console.log('== Tambah User modal + dropdown referensi ==');
    cek('Tambah User modal, bukan form halaman',
      app.includes('openTambahUserModal') && app.includes('+ Tambah User')
      && !app.includes('<h3>Tambah user</h3>'));
    cek('dropdown pangkat/jabatan/bagian dari referensi',
      ['dl-pangkat','dl-jabatan-pegawai','dl-bagian','Penata (III/c)','Pembimbing Kemasyarakatan Muda','Bimbingan Klien Dewasa'].every(x => app.includes(x)));
    const userBaru = await api(sv.base, admin.cookie, 'POST', '/api/users',
      { username: 'pk_uji148', nip: '199001012015011148', nama: 'PK Uji 148', password: 'uji148pass', peran: 'PK', seksi: 'BKD', jabatan_fungsional: 'PK_MUDA', pangkat_golongan: 'Penata (III/c)', jabatan: 'Pembimbing Kemasyarakatan Muda', bagian: 'Bimbingan Klien Dewasa' });
    const daftarUser = (await api(sv.base, admin.cookie, 'GET', '/api/users')).json;
    const userTersimpan = (daftarUser || []).find(u => u.username === 'pk_uji148') || {};
    cek('Admin TU buat user nilai referensi tersimpan',
      userBaru.ok && userTersimpan.pangkat_golongan === 'Penata (III/c)'
      && userTersimpan.jabatan === 'Pembimbing Kemasyarakatan Muda'
      && userTersimpan.bagian === 'Bimbingan Klien Dewasa', JSON.stringify(userTersimpan).slice(0, 220));
    cek('Kepala buat user ditolak 403',
      (await api(sv.base, kepala.cookie, 'POST', '/api/users',
        { username: 'bajakan148', nip: '199001012015011149', nama: 'Bajakan', password: 'bajakan123', peran: 'PK', seksi: 'BKD' })).status === 403);

    console.log('== Tahapan pidana Assign Layanan (nama CSV) ==');
    cek('form tahapan pidana lengkap', ['Tanggal mulai ditahan','Tanggal 1/3 masa pidana','Tanggal 1/2 masa pidana','Tanggal 2/3 masa pidana (manual dari surat Lapas)','Tanggal ekspirasi','Tahapan pidana:'].every(x => app.includes(x)));
    const rT = await api(sv.base, reg.cookie, 'POST', '/api/registrasi', { jenis_masuk: 'PERMINTAAN_LITMAS' });
    await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${rT.json.id}`, { klien_id: kWil.json.id });
    const asT = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kWil.json.id}/layanan`,
      { registrasi_id: rT.json.id, jenis_layanan: 'Litmas PB', tgl_mulai: '2027-01-05', tgl_mulai_ditahan: '2024-02-01', tgl_sepertiga: '2025-06-01', tgl_setengah: '2026-02-01', tgl_duapertiga: '2026-10-01', tgl_ekspirasi: '2028-02-01' });
    const profT = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${kWil.json.id}`)).json;
    const kedT = (profT.kedudukan || []).find(x => x.id === asT.json.kedudukan_id) || {};
    cek('tahapan pidana tersimpan di kedudukan',
      kedT.tgl_mulai_ditahan === '2024-02-01' && kedT.tgl_sepertiga === '2025-06-01'
      && kedT.tgl_setengah === '2026-02-01' && kedT.tgl_duapertiga === '2026-10-01'
      && kedT.tgl_ekspirasi === '2028-02-01', JSON.stringify(kedT).slice(0, 260));
    cek('ekspirasi menjadi tgl_akhir, mulai layanan utuh',
      kedT.tgl_akhir === '2028-02-01' && kedT.tgl_mulai === '2027-01-05',
      JSON.stringify({ mulai: kedT.tgl_mulai, akhir: kedT.tgl_akhir }));
    const litT = (await api(sv.base, reg.cookie, 'GET', `/api/litmas/${asT.json.litmas_id}`)).json;
    cek('2/3 juga di kolom lama Litmas', litT.tgl_duapertiga === '2026-10-01', JSON.stringify(litT.tgl_duapertiga));

    console.log('== Celah verifikasi putaran 2 ==');
    cek('modal Ubah Assign memuat semua tahapan pidana',
      ['uAssignTglDitahan','uAssignTglSepertiga','uAssignTglSetengah','uAssignTglDuapertiga','uAssignTglEkspirasi'].every(x => app.includes(x)));
    const rV = await api(sv.base, reg.cookie, 'POST', '/api/registrasi', { jenis_masuk: 'PERMINTAAN_LITMAS' });
    await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${rV.json.id}`, { klien_id: kWil.json.id });
    cek('tahapan format tanggal tidak valid ditolak 400',
      (await api(sv.base, reg.cookie, 'POST', `/api/klien/${kWil.json.id}/layanan`,
        { registrasi_id: rV.json.id, jenis_layanan: 'Litmas PB', tgl_duapertiga: '01-10-2026' })).status === 400);
    cek('tahapan urutan terbalik ditolak 400',
      (await api(sv.base, reg.cookie, 'POST', `/api/klien/${kWil.json.id}/layanan`,
        { registrasi_id: rV.json.id, jenis_layanan: 'Litmas PB', tgl_mulai_ditahan: '2025-01-01', tgl_ekspirasi: '2024-01-01' })).status === 400);
    const ubahT = await api(sv.base, reg.cookie, 'PUT', `/api/klien/${kWil.json.id}/layanan/${asT.json.kedudukan_id}`,
      { jenis_layanan: 'Litmas PB', tgl_mulai_ditahan: '2024-02-01', tgl_sepertiga: '2025-06-01', tgl_setengah: '2026-02-01', tgl_duapertiga: '2026-11-01', tgl_ekspirasi: '2028-03-01' });
    const profU = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${kWil.json.id}`)).json;
    const kedU = (profU.kedudukan || []).find(x => x.id === asT.json.kedudukan_id) || {};
    cek('Ubah Assign memperbaiki tahapan pidana',
      ubahT.ok && kedU.tgl_duapertiga === '2026-11-01' && kedU.tgl_ekspirasi === '2028-03-01' && kedU.tgl_akhir === '2028-03-01',
      JSON.stringify({ status: ubahT.status, ked: kedU }).slice(0, 220));
    cek('Ubah Assign urutan terbalik ditolak 400',
      (await api(sv.base, reg.cookie, 'PUT', `/api/klien/${kWil.json.id}/layanan/${asT.json.kedudukan_id}`,
        { jenis_layanan: 'Litmas PB', tgl_ekspirasi: '2020-01-01' })).status === 400);
    const rP = await api(sv.base, reg.cookie, 'POST', '/api/registrasi', { jenis_masuk: 'PERMINTAAN_LITMAS' });
    const kP = await api(sv.base, reg.cookie, 'POST', '/api/klien', { nama: 'Klien Penjamin Rebind 148', kategori: 'Dewasa', jenis_program: 'PB' });
    await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${rP.json.id}`, { klien_id: kP.json.id });
    await api(sv.base, reg.cookie, 'POST', `/api/klien/${kP.json.id}/penjamin`, { nama: 'Penjamin Rebind 148', hubungan: 'Keluarga' });
    cek('ganti klien sesudah penjamin terdaftar ditolak 409',
      (await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${rP.json.id}`, { klien_id: kWil.json.id })).status === 409);
    const pjKel = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kP.json.id}/penjamin`,
      { nama: 'Penjamin Kelurahan 148', hubungan: 'Keluarga', kelurahan: 'Kelurahan ' + kelUji.nama });
    const daftarPjKel = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${kP.json.id}/penjamin`)).json;
    const pjKelRow = (daftarPjKel || []).find(x => x.id === pjKel.json.id) || {};
    cek('kelurahan penjamin berawalan Kelurahan ternormalisasi kecamatannya',
      pjKel.ok && pjKelRow.kecamatan === kecUji.nama, JSON.stringify(pjKelRow).slice(0, 200));

    console.log('== Registrasi lama VERIFIKASI_DOKUMEN + penolakan ==');
    const r4 = await api(sv.base, reg.cookie, 'POST', '/api/registrasi',
      { jenis_masuk: 'PERMINTAAN_LITMAS', tgl_diterima: '2026-12-10', pemohon: 'PN Uji Lama', petugas_penerima: 'Petugas Lama', catatan: 'Catatan lama utuh' });
    await sv.berhenti();
    const { DatabaseSync: Database } = require('node:sqlite');
    const dbx = new Database(path.join(dir, 'data', 'monalisa.db'));
    dbx.prepare("UPDATE registrasi SET tahap='VERIFIKASI_DOKUMEN' WHERE id=?").run(r4.json.id);
    dbx.close();
    const sv2 = await jalankanServer(dir);
    try {
      const reg2 = await login(sv2.base, 'kasubsi_reg', 'reg123');
      const pk2 = await login(sv2.base, 'fayhsa', 'fayhsa123');
      const detailLama = (await api(sv2.base, reg2.cookie, 'GET', `/api/registrasi/${r4.json.id}`)).json;
      cek('registrasi lama VERIFIKASI_DOKUMEN tampil DITERIMA, data penerimaan utuh',
        detailLama.tahap === 'DITERIMA' && detailLama.tahap_tersimpan === 'VERIFIKASI_DOKUMEN'
        && detailLama.pemohon === 'PN Uji Lama' && detailLama.catatan === 'Catatan lama utuh'
        && detailLama.tgl_diterima === '2026-12-10',
        JSON.stringify(detailLama).slice(0, 260));
      const kLanjut = await api(sv2.base, reg2.cookie, 'POST', '/api/klien',
        { nama: 'Klien Lanjut Lama 148', kategori: 'Dewasa', jenis_program: 'PB' });
      await api(sv2.base, reg2.cookie, 'PUT', `/api/registrasi/${r4.json.id}`, { klien_id: kLanjut.json.id });
      const tahapLanjut = ((await api(sv2.base, reg2.cookie, 'GET', `/api/registrasi/${r4.json.id}`)).json || {}).tahap;
      cek('registrasi lama bisa dilanjutkan wizard (ikat klien -> TERDAFTAR)', tahapLanjut === 'TERDAFTAR', `=${tahapLanjut}`);
      const r5 = await api(sv2.base, reg2.cookie, 'POST', '/api/registrasi', { jenis_masuk: 'PERMINTAAN_LITMAS' });
      cek('tolak tanpa alasan ditolak 400',
        (await api(sv2.base, reg2.cookie, 'PUT', `/api/registrasi/${r5.json.id}/tahap`, { tahap: 'DITOLAK' })).status === 400);
      cek('PK tolak registrasi ditolak 403',
        (await api(sv2.base, pk2.cookie, 'PUT', `/api/registrasi/${r5.json.id}/tahap`, { tahap: 'DITOLAK', alasan: 'Bajakan' })).status === 403);
      const tolak = await api(sv2.base, reg2.cookie, 'PUT', `/api/registrasi/${r5.json.id}/tahap`,
        { tahap: 'DITOLAK', alasan: 'Dokumen tidak lengkap' });
      const detailTolak = (await api(sv2.base, reg2.cookie, 'GET', `/api/registrasi/${r5.json.id}`)).json;
      cek('penolakan beralasan jalan + alasan tersimpan',
        tolak.ok && detailTolak.tahap === 'DITOLAK' && detailTolak.alasan_penolakan === 'Dokumen tidak lengkap',
        JSON.stringify(detailTolak).slice(0, 200));
      const r6 = await api(sv2.base, reg2.cookie, 'POST', '/api/registrasi', { jenis_masuk: 'PERMINTAAN_LITMAS' });
      await api(sv2.base, reg2.cookie, 'PUT', `/api/registrasi/${r6.json.id}`, { klien_id: kLanjut.json.id });
      await api(sv2.base, reg2.cookie, 'PUT', `/api/registrasi/${r6.json.id}/tahap`, { tahap: 'DITOLAK', alasan: 'Berkas tidak sah' });
      const kLain = await api(sv2.base, reg2.cookie, 'POST', '/api/klien',
        { nama: 'Klien Lain Uji 148', kategori: 'Dewasa', jenis_program: 'PB' });
      cek('ganti klien registrasi DITOLAK ditolak 409',
        (await api(sv2.base, reg2.cookie, 'PUT', `/api/registrasi/${r6.json.id}`, { klien_id: kLain.json.id })).status === 409);
      cek('ikat pertama kali sesudah DITOLAK (klien_id kosong) tetap jalan',
        (await api(sv2.base, reg2.cookie, 'PUT', `/api/registrasi/${r5.json.id}`, { klien_id: kLain.json.id })).ok);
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
      cek('dashboard acuan total 9.691 Aktif 1.856, bagian menjumlah total (drift ekspirasi harian wajar)',
        dash.totalKlien === 9691 && dash.klienAktif === 1856
        && dash.klienAktif + dash.klienBerakhir + dash.klienBelumAktif + dash.klienLitmasSaja === dash.totalKlien,
        JSON.stringify({ t: dash.totalKlien, a: dash.klienAktif, b: dash.klienBerakhir, c: dash.klienBelumAktif, d: dash.klienLitmasSaja }));
    } finally { await sv.berhenti(); rmSync(dir, { recursive: true, force: true }); }
  }
}

console.log(`\nHasil v1.48: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
