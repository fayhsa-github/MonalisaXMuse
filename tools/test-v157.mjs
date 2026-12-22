// Uji v1.57 — Field Perkara Dipakai (koreksi Fayhsa 14 Des 2026
// 22:28 WIB atas v1.56): nomor register Lapas/Rutan, denda/subsider
// + uang pengganti/subsidernya, dan rincian perkara tambahan 1–2
// kembali ke form Data Klien/perkara wizard + modal Ubah Data
// Perkara, simpan server (POST/PUT klien + wizard atomik), tampil
// Profil Klien 360. Field luar-Bapas lain tetap hilang.
// Jalankan dari root salinan uji: node tools/test-v157.mjs
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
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
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat

const FIELD_DIPAKAI = ['no_register_lapas_rutan', 'denda', 'subsider_pidana',
  'uang_pengganti', 'subsider_uang_pengganti', 'status_perkara_tambahan',
  'perkara_tambahan_1', 'no_putusan_tambahan_1', 'tgl_putusan_tambahan_1',
  'vonis_tambahan_1', 'denda_tambahan_1', 'subsider_tambahan_1',
  'uang_pengganti_tambahan_1', 'subsider_uang_pengganti_tambahan_1',
  'perkara_tambahan_2', 'no_putusan_tambahan_2', 'tgl_putusan_tambahan_2',
  'vonis_tambahan_2', 'denda_tambahan_2', 'subsider_tambahan_2',
  'uang_pengganti_tambahan_2', 'subsider_uang_pengganti_tambahan_2'];
const FIELD_TETAP_HILANG = ['no_laporan_polisi', 'instansi_penahan',
  'remisi_bulan', 'remisi_hari', 'no_eksekusi', 'tgl_eksekusi',
  'identitas_aparat', 'tuntutan', 'barang_bukti'];

console.log('== Sintaks + versi + definisi ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v1.57',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.82';"));
cek('definisi v1.57 ada di AGENTS.md', agents.includes('## Definisi v1.57'));

console.log('== Statis: server ==');
const blokStrip = srv.slice(srv.indexOf('const FIELD_KLIEN_DILUAR_BAPAS_V157'),
  srv.indexOf('];', srv.indexOf('const FIELD_KLIEN_DILUAR_BAPAS_V157')));
cek('daftar strip v1.57 hanya field luar-Bapas yang tetap hilang',
  FIELD_TETAP_HILANG.every(f => blokStrip.includes(`'${f}'`))
  && !FIELD_DIPAKAI.some(f => blokStrip.includes(`'${f}'`)));
cek('FIELD_PERKARA_KLIEN_V157 memuat semua field dipakai',
  FIELD_DIPAKAI.every(f => srv.includes(`'${f}'`)));
cek('endpoint PUT perkara bergerbang Registrasi',
  srv.includes("app.put('/api/klien/:id/perkara', requireAuth, requireRegistrasi('klien', 'ubah')"));

console.log('== Statis: form wizard + modal + Profil 360 ==');
cek('wizard: field register/denda/subsider/uang pengganti ada',
  ['wNoRegLapasRutan', 'wDenda', 'wSubsiderPidana', 'wUangPengganti',
   'wSubsiderUangPengganti'].every(id => app.includes(`id="${id}"`)));
cek('wizard: rincian perkara tambahan 1+2 ada di blok Perkara lain kondisional',
  ['wNoPutusanTambahan1', 'wTglPutusanTambahan1', 'wVonisTambahan1',
   'wDendaTambahan1', 'wSubsiderTambahan1', 'wUangPenggantiTambahan1',
   'wSubsiderUpTambahan1', 'wNoPutusanTambahan2', 'wTglPutusanTambahan2',
   'wVonisTambahan2', 'wDendaTambahan2', 'wSubsiderTambahan2',
   'wUangPenggantiTambahan2', 'wSubsiderUpTambahan2']
   .every(id => app.includes(`id="${id}"`))
  && app.indexOf('id="wWrapPerkaraLain"') < app.indexOf('id="wNoPutusanTambahan1"')
  && app.indexOf('id="wNoPutusanTambahan2"') < app.indexOf('id="wResidivis"'));
cek('wizard: payload mengirim semua field dipakai',
  FIELD_DIPAKAI.every(f => app.includes(`${f}: v('w`)));
cek('wizard: field luar-Bapas tetap tidak ada di form',
  !['wRemisiBulan', 'wRemisiHari', 'wNoEksekusi', 'wTglEksekusi',
     'wInstansiPenahan', 'wNoLapPol', 'wIdentitasAparat', 'wTuntutan',
     'wBarangBukti'].some(id => app.includes(id)));
cek('modal Ubah Data Perkara + tombol Profil 360 + kondisional tambahan',
  app.includes('function openUbahPerkaraModal(')
  && app.includes('onclick="openUbahPerkaraModal(${k.id})"')
  && app.includes('Ada perkara tambahan (lebih dari satu perkara)')
  && app.includes("'/perkara', { method: 'PUT'"));
const idxHtml = readFileSync('public/index.html', 'utf8');
cek('kepanjangan resmi MONALISA di login + footer + cetak, tanpa varian lama',
  (idxHtml.match(/Monitoring Evaluasi Kinerja Pelayanan Publik \{\{INSTANSI_NAMA_SINGKAT\}\}/g) || []).length === 3
  && app.includes('Dicetak dari MONALISA (Monitoring Evaluasi Kinerja Pelayanan Publik ')
  && agents.includes('MONALISA = Monitoring Evaluasi Kinerja Pelayanan Publik')
  && !idxHtml.includes('Sistem Pembimbingan Klien Pemasyarakatan')
  && !app.includes('Monitoring dan Evaluasi Kinerja Layanan Publik'));
cek('Profil 360 + cetak menampilkan field dipakai',
  app.includes('k.no_register_lapas_rutan') && app.includes('k.denda')
  && app.includes('k.uang_pengganti') && app.includes('k.perkara_tambahan_1')
  && app.includes("baris('No Register Lapas/Rutan'"));

function buatSandbox(dbSumber = null) {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v157-'));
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
let portBerikut = 32757 + Math.floor(Math.random() * 300);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v157', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
  const r = await fetch(base + url, {
    method, headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}
const hariIni = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
const NILAI = {
  no_register_lapas_rutan: 'REG-LAPAS-157', denda: 'Rp5.000.000',
  subsider_pidana: '3 bulan', uang_pengganti: 'Rp10.000.000',
  subsider_uang_pengganti: '6 bulan', status_perkara_tambahan: 'Berjalan',
  perkara_tambahan_1: 'Perkara tambahan satu', no_putusan_tambahan_1: 'PUT-T1-157',
  tgl_putusan_tambahan_1: hariIni, vonis_tambahan_1: '1 tahun',
  denda_tambahan_1: 'Rp1.000.000', subsider_tambahan_1: '1 bulan',
  uang_pengganti_tambahan_1: 'Rp2.000.000', subsider_uang_pengganti_tambahan_1: '2 bulan',
  perkara_tambahan_2: 'Perkara tambahan dua', no_putusan_tambahan_2: 'PUT-T2-157',
  tgl_putusan_tambahan_2: hariIni, vonis_tambahan_2: '2 tahun',
  denda_tambahan_2: 'Rp3.000.000', subsider_tambahan_2: '3 bulan',
  uang_pengganti_tambahan_2: 'Rp4.000.000', subsider_uang_pengganti_tambahan_2: '4 bulan',
};

console.log('== Sandbox segar: POST/wizard/PUT perkara ==');
{
  const dir = buatSandbox();
  const sv = await jalankanServer(dir);
  try {
    const admin = await login(sv.base, 'admin', 'admin123');
    const kepala = await login(sv.base, 'kepala', 'kepala123');
    const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
    const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
    cek('login peran seed', [admin, kepala, reg, pk].every(x => x.ok && x.id));

    // POST /api/klien: semua field dipakai tersimpan, luar-Bapas dibuang.
    const klien = await api(sv.base, reg.cookie, 'POST', '/api/klien', {
      nama: 'Klien Uji Perkara 157', kategori: 'Dewasa', jenis_program: 'PB',
      jenis_kelamin: 'L', tgl_lahir: '1990-05-17', pasal: '362',
      perkara_utama: 'Pencurian', uu: 'KUHP', vonis: '2 tahun 6 bulan',
      no_putusan: 'PUT-157', tgl_putusan: hariIni, perkara_lain: 1,
      ...NILAI,
      no_laporan_polisi: 'LP-157', instansi_penahan: 'Rutan Uji',
      remisi_bulan: '2', remisi_hari: '15', no_eksekusi: 'EKS-157',
      tgl_eksekusi: hariIni, identitas_aparat: 'Aparat Uji',
      tuntutan: 'Tuntutan uji', barang_bukti: 'BB uji',
    });
    cek('POST klien dengan field perkara dipakai', klien.ok && klien.json.id, klien.teks.slice(0, 200));
    const kid = klien.json.id;
    const prof = (await api(sv.base, reg.cookie, 'GET', '/api/klien/' + kid)).json;
    cek('semua field dipakai terbaca di Profil 360 (API)',
      FIELD_DIPAKAI.every(f => prof[f] === NILAI[f]),
      JSON.stringify(FIELD_DIPAKAI.filter(f => prof[f] !== NILAI[f])));
    cek('field luar-Bapas tetap tidak ditulis data baru',
      FIELD_TETAP_HILANG.every(f => !prof[f]),
      JSON.stringify(FIELD_TETAP_HILANG.filter(f => prof[f])));

    // Wizard atomik: jalur yang sama menyimpan field perkara.
    const wiz = await api(sv.base, reg.cookie, 'POST', '/api/registrasi/wizard-atomik', {
      registrasi: { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Uji 157', tgl_diterima: hariIni },
      klien: {
        nama: 'Klien Wizard Perkara 157', kategori: 'Dewasa', jenis_program: 'PB',
        jenis_kelamin: 'P', tgl_lahir: '1992-03-04', perkara_lain: 1, ...NILAI,
        remisi_bulan: '9', no_laporan_polisi: 'LP-WIZ-157',
      },
      penjamin_dilewati_alasan: 'Uji v1.57',
    });
    cek('wizard atomik menyimpan klien', wiz.ok && wiz.json.klien_id, wiz.teks.slice(0, 200));
    const profWiz = (await api(sv.base, reg.cookie, 'GET', '/api/klien/' + wiz.json.klien_id)).json;
    cek('wizard atomik: field dipakai tersimpan, luar-Bapas dibuang',
      FIELD_DIPAKAI.every(f => profWiz[f] === NILAI[f]) && !profWiz.remisi_bulan
      && !profWiz.no_laporan_polisi);

    // PUT perkara: ubah sebagian, kunci tak dikirim utuh, kosong = hapus.
    const put = await api(sv.base, reg.cookie, 'PUT', `/api/klien/${kid}/perkara`,
      { denda: 'Rp7.500.000', perkara_tambahan_2: '', no_laporan_polisi: 'LP-BARU', nama: 'Nama Diubah' });
    cek('PUT perkara Registrasi diterima', put.ok, put.teks.slice(0, 200));
    const prof2 = (await api(sv.base, reg.cookie, 'GET', '/api/klien/' + kid)).json;
    cek('PUT perkara: denda berubah, tambahan 2 kosong, sisanya utuh',
      prof2.denda === 'Rp7.500.000' && !prof2.perkara_tambahan_2
      && prof2.no_register_lapas_rutan === NILAI.no_register_lapas_rutan
      && prof2.denda_tambahan_1 === NILAI.denda_tambahan_1);
    cek('PUT perkara: field di luar daftar diabaikan (nama + luar-Bapas)',
      prof2.nama === 'Klien Uji Perkara 157' && !prof2.no_laporan_polisi);
    cek('PUT perkara kosong ditolak 400',
      (await api(sv.base, reg.cookie, 'PUT', `/api/klien/${kid}/perkara`, {})).status === 400);
    cek('PUT perkara PK biasa 403',
      (await api(sv.base, pk.cookie, 'PUT', `/api/klien/${kid}/perkara`, { denda: 'Rp1' })).status === 403);
    cek('PUT perkara Kepala (baca-saja) 403',
      (await api(sv.base, kepala.cookie, 'PUT', `/api/klien/${kid}/perkara`, { denda: 'Rp1' })).status === 403);
    cek('PUT perkara Admin TU diterima',
      (await api(sv.base, admin.cookie, 'PUT', `/api/klien/${kid}/perkara`, { subsider_pidana: '4 bulan' })).ok);
    cek('PUT perkara klien tidak ada 404',
      (await api(sv.base, reg.cookie, 'PUT', '/api/klien/99999999/perkara', { denda: 'Rp1' })).status === 404);
  } finally { await sv.berhenti(); }
}

console.log('== Sandbox salinan DB terintegrasi: dashboard acuan ==');
const dbAcuan = path.join(akar, '..', 'monalisa-hp-test-v2', 'monalisa-terintegrasi.db');
if (!existsSync(dbAcuan)) {
  cek('DB terintegrasi acuan ada', false, dbAcuan);
} else {
  const dir = buatSandbox(dbAcuan);
  const sv = await jalankanServer(dir);
  try {
    const admin = await login(sv.base, 'admin', 'admin123');
    cek('login Admin DB terintegrasi', admin.ok, `status=${admin.status}`);
    const dash = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json;
    console.log('  .. dashboard', JSON.stringify({
      total: dash.totalKlien, aktif: dash.klienAktif, berakhir: dash.klienBerakhir,
      belumAktif: dash.klienBelumAktif, litmasSaja: dash.klienLitmasSaja }));
    cek('dashboard acuan tidak berubah (9.691/1.856/4.155/1.390/2.290)',
      dash.totalKlien === 9691 && dash.klienAktif === 1856
      && dash.klienBerakhir === 4155 && dash.klienBelumAktif === 1390
      && dash.klienLitmasSaja === 2290,
      JSON.stringify({ t: dash.totalKlien, a: dash.klienAktif, b: dash.klienBerakhir,
        ba: dash.klienBelumAktif, ls: dash.klienLitmasSaja }));
  } finally { await sv.berhenti(); }
}

console.log(`\nHasil test-v157: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
