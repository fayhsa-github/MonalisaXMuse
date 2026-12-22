// Uji v1.56 — Monitoring Sinkron Tugas + Data Perbaikan Berperan
// + Form Penjamin Identitas + Audit Field Luar-Bapas (keputusan
// Fayhsa 14 Des 2026 21:59 WIB + tambahan malam yang sama).
// Jalankan dari root salinan uji: node tools/test-v156.mjs
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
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
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat

console.log('== Sintaks + versi + definisi ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v1.57 (kunci disesuaikan v1.57)',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.85';"));
cek('definisi v1.56 ada di AGENTS.md', agents.includes('## Definisi v1.56'));

console.log('== Statis: gerbang v1.56 ==');
cek('server: gerbang alur bertugas + PK kosong berperan + strip penjamin/klien',
  ['function alurBertugasTerdaftarSQL', 'function bolehLihatPkKosong',
   'function perbaikanKategoriUntukUser', 'function bersihkanPayloadPenjamin',
   'FIELD_KLIEN_DILUAR_BAPAS_V157'].every(t => srv.includes(t)));
cek('UI: bisaLihatPkKosong + Monitoring terdaftar=1',
  app.includes('function bisaLihatPkKosong()') && app.includes("terdaftar: '1'"));
cek('UI form klien tanpa field luar-Bapas (v1.57: register/denda dipakai lagi)',
  !['wRemisiBulan', 'wNoEksekusi', 'wInstansiPenahan', 'wNoLapPol']
    .some(id => app.includes(id))
  && ['wNoRegLapasRutan', 'wDenda', 'wUangPengganti'].every(id => app.includes(id)));
cek('UI form penjamin tanpa permohonan/surat kesiapan',
  !/permohonan_penjamin|surat_kesiapan|surat_permohonan_penjamin/.test(app)
  && app.includes('form penjamin terkait identitas saja'));
cek('insert penjamin tidak menulis kolom surat pernyataan',
  !/INSERT INTO penjamin[^;]*surat_pernyataan/.test(srv));

function buatSandbox(dbSumber = null) {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v156-'));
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
let portBerikut = 32656 + Math.floor(Math.random() * 300);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v156', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
  const r = await fetch(base + url, {
    method, headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}
const hariIni = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
function bacaDb(dir, fn) {
  const db = new Database(path.join(dir, 'data', 'monalisa.db'), { readOnly: true });
  try { return fn(db); } finally { db.close(); }
}
const totalPipeline = (m) => (m.perTahap || []).reduce((a, t) => a + (t.jumlah || 0), 0);

console.log('== Sandbox segar: perbaikan berperan + monitoring sinkron + form ==');
{
  const dir = buatSandbox();
  const sv = await jalankanServer(dir);
  try {
    const admin = await login(sv.base, 'admin', 'admin123');
    const kepala = await login(sv.base, 'kepala', 'kepala123');
    const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
    const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
    const pk2 = await login(sv.base, 'pk_anak', 'pk123');
    cek('login peran seed', [admin, kepala, reg, pk, pk2].every(x => x.ok && x.id));

    // --- Data Perbaikan berperan ---
    const kat = async (sesi) => ((await api(sv.base, sesi.cookie, 'GET', '/api/perbaikan/kategori')).json.kategori || []).map(k => k.kode);
    cek('Admin TU melihat PK_KOSONG', (await kat(admin)).includes('PK_KOSONG'));
    cek('Kasubsi Registrasi melihat PK_KOSONG', (await kat(reg)).includes('PK_KOSONG'));
    cek('Kepala melihat PK_KOSONG (baca-saja)', (await kat(kepala)).includes('PK_KOSONG'));
    const katPk = await kat(pk);
    cek('PK biasa TIDAK menerima PK_KOSONG dari API',
      !katPk.includes('PK_KOSONG') && katPk.length === 4, katPk.join(','));
    cek('daftar PK_KOSONG untuk PK biasa 403',
      (await api(sv.base, pk.cookie, 'GET', '/api/perbaikan/kategori/PK_KOSONG')).status === 403);
    const ringPk = (await api(sv.base, pk.cookie, 'GET', '/api/perbaikan/ringkasan')).json;
    const ringAdmin = (await api(sv.base, admin.cookie, 'GET', '/api/perbaikan/ringkasan')).json;
    cek('ringkasan pk_kosong null untuk PK, objek untuk Admin',
      ringPk.pk_kosong === null && ringAdmin.pk_kosong && typeof ringAdmin.pk_kosong.klien === 'number');
    const dashPk = (await api(sv.base, pk.cookie, 'GET', '/api/dashboard')).json;
    const dashAdmin = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json;
    cek('dashboard pkKosong null untuk PK, objek untuk Admin',
      dashPk.pkKosong === null && dashAdmin.pkKosong && typeof dashAdmin.pkKosong.klien === 'number');
    // PK pemegang fungsi Operator Registrasi = Bagian Registrasi.
    const fns = (await api(sv.base, admin.cookie, 'GET', '/api/fungsi')).json;
    const fReg = (fns.fungsi || fns || []).find(f => f.kode === 'OPERATOR_REGISTRASI');
    cek('fungsi OPERATOR_REGISTRASI ada', !!fReg, JSON.stringify(fns).slice(0, 160));
    if (fReg) {
      await api(sv.base, admin.cookie, 'POST', `/api/users/${pk2.id}/fungsi`, { fungsi_id: fReg.id });
      cek('PK + Operator Registrasi melihat PK_KOSONG', (await kat(pk2)).includes('PK_KOSONG'));
      await api(sv.base, admin.cookie, 'DELETE', `/api/users/${pk2.id}/fungsi/${fReg.id}`);
      cek('fungsi dicabut: PK kembali tanpa PK_KOSONG', !(await kat(pk2)).includes('PK_KOSONG'));
    }

    // --- Klien + assign tanpa penunjukan: belum masuk Monitoring ---
    const klien = await api(sv.base, reg.cookie, 'POST', '/api/klien', {
      nama: 'Klien Uji 156', kategori: 'Dewasa', jenis_program: 'PB', jenis_kelamin: 'L',
      tgl_lahir: '1990-05-17', pasal: '362', perkara_utama: 'Pencurian', uu: 'KUHP',
      vonis: '2 tahun', no_putusan: 'PUT-156', tgl_putusan: hariIni,
      no_register_lapas_rutan: 'REG-LAPAS-156', remisi_bulan: '2', denda: 'Rp1.000.000',
      no_eksekusi: 'EKS-156', no_laporan_polisi: 'LP-156', instansi_penahan: 'Rutan Uji',
    });
    cek('klien dibuat', klien.ok && klien.json.id, klien.teks.slice(0, 180));
    const kid = klien.json.id;
    const prof = (await api(sv.base, reg.cookie, 'GET', '/api/klien/' + kid)).json;
    cek('field luar-Bapas tidak ditulis data baru, rujukan Bapas tetap (v1.57: register+denda dipakai)',
      prof.no_register_lapas_rutan === 'REG-LAPAS-156' && !prof.remisi_bulan && prof.denda === 'Rp1.000.000' && !prof.no_eksekusi
      && !prof.no_laporan_polisi && !prof.instansi_penahan
      && prof.perkara_utama === 'Pencurian' && prof.vonis === '2 tahun' && prof.no_putusan === 'PUT-156',
      JSON.stringify({ r: prof.no_register_lapas_rutan, d: prof.denda, pu: prof.perkara_utama }));
    const r1 = await api(sv.base, reg.cookie, 'POST', '/api/registrasi',
      { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Uji 156', tgl_diterima: hariIni });
    await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${r1.json.id}`, { klien_id: kid });
    const asLit = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kid}/layanan`,
      { registrasi_id: r1.json.id, jenis_layanan: 'Litmas PB', jenis_litmas: 'PB', pemohon: 'Lapas Uji 156' });
    cek('assign Litmas PB', asLit.ok && asLit.json.litmas_id, asLit.teks.slice(0, 200));
    const mon0 = (await api(sv.base, admin.cookie, 'GET', '/api/monitoring')).json;
    cek('sebelum penunjukan: pipeline 0 + layanan 0',
      totalPipeline(mon0) === 0 && mon0.layanan.ringkasan.total === 0,
      JSON.stringify({ p: totalPipeline(mon0), l: mon0.layanan.ringkasan }));
    const alur0 = (await api(sv.base, admin.cookie, 'GET', '/api/alur?terdaftar=1&page=1&limit=5')).json;
    cek('sebelum penunjukan: Daftar Alur terdaftar 0', (alur0.total || 0) === 0, JSON.stringify(alur0).slice(0, 160));

    // Tugas ad-hoc tidak membuat alur tampil.
    const adhoc = await api(sv.base, reg.cookie, 'POST', '/api/tugas',
      { pk_id: pk.id, klien_id: kid, jenis_tugas: 'Tugas umum 156' });
    cek('tugas ad-hoc dibuat', adhoc.ok, adhoc.teks.slice(0, 160));
    const monAdhoc = (await api(sv.base, admin.cookie, 'GET', '/api/monitoring')).json;
    cek('tugas ad-hoc tidak menarik alur ke Monitoring',
      totalPipeline(monAdhoc) === 0 && monAdhoc.layanan.ringkasan.total === 0);

    // --- Penunjukan resmi: episode masuk Monitoring tepat sekali ---
    const tunjuk = await api(sv.base, reg.cookie, 'POST', '/api/tugas', {
      pk_id: pk.id, klien_id: kid, registrasi_id: r1.json.id,
      kedudukan_id: asLit.json.kedudukan_id, litmas_id: asLit.json.litmas_id,
      jenis_tugas: 'Laksanakan Litmas PB',
    });
    cek('penunjukan PK resmi', tunjuk.ok, tunjuk.teks.slice(0, 180));
    const mon1 = (await api(sv.base, admin.cookie, 'GET', '/api/monitoring')).json;
    cek('sesudah penunjukan: pipeline tepat 1 episode bertugas',
      totalPipeline(mon1) === 1, JSON.stringify(mon1.perTahap));
    cek('sesudah penunjukan: Layanan Terpantau tepat 1',
      mon1.layanan.ringkasan.total === 1
      && mon1.layanan.daftar.some(d => Number(d.klien_id) === Number(kid)));
    const bebanPk = (mon1.perPK || []).find(x => Number(x.pk_id) === Number(pk.id));
    cek('beban aktif PK pemilik = 1', !!bebanPk && bebanPk.aktif === 1, JSON.stringify(bebanPk));
    const alur1 = (await api(sv.base, admin.cookie, 'GET', '/api/alur?terdaftar=1&page=1&limit=5')).json;
    cek('Daftar Alur terdaftar = 1', (alur1.total || 0) === 1, JSON.stringify(alur1).slice(0, 160));
    const monPk = (await api(sv.base, pk.cookie, 'GET', '/api/monitoring')).json;
    const monPk2 = (await api(sv.base, pk2.cookie, 'GET', '/api/monitoring')).json;
    cek('PK pemilik melihat episodenya, PK lain tidak',
      totalPipeline(monPk) === 1 && totalPipeline(monPk2) === 0
      && monPk2.layanan.ringkasan.total === 0,
      JSON.stringify({ pk: totalPipeline(monPk), pk2: totalPipeline(monPk2) }));

    // Pengawasan mandiri ber-PK pengawas tetap terpantau.
    // v1.58 — pengawasan hanya klien Sedang Dibimbing: daftarkan
    // pembimbingan PB berdasar hukum dulu (fixture tersupersede).
    const rSk156 = await api(sv.base, reg.cookie, 'POST', '/api/registrasi',
      { jenis_masuk: 'SK_PB', pemohon: 'Lapas Uji', dasar_hukum_jenis: 'SK_REINTEGRASI', dasar_hukum_nomor: 'SK-PB-156/2027', dasar_hukum_tanggal: hariIni, dasar_hukum_penerbit: 'Lapas' });
    await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${rSk156.json.id}`, { klien_id: kid });
    const asBimb156 = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kid}/layanan`,
      { registrasi_id: rSk156.json.id, jenis_layanan: 'Pembimbingan PB', pk_id: pk.id, tgl_mulai: hariIni, tgl_akhir: '2028-12-31' });
    await api(sv.base, reg.cookie, 'POST', `/api/registrasi/${rSk156.json.id}/selesaikan-wizard`, {
      penunjukan: { pk_id: pk.id, klien_id: kid, registrasi_id: rSk156.json.id, kedudukan_id: asBimb156.json.kedudukan_id, jenis_tugas: 'Pembimbingan PB' },
    });
    const png = await api(sv.base, reg.cookie, 'POST', '/api/pengawasan', {
      klien_id: kid, program: 'PB', jenis_pengawasan: 'Berkala',
      pk_id: pk.id, tgl_mulai: hariIni, tgl_akhir: '2028-12-31',
    });
    cek('pengawasan mandiri dibuat', png.ok && png.json.id, png.teks.slice(0, 160));
    const mon2 = (await api(sv.base, admin.cookie, 'GET', '/api/monitoring')).json;
    cek('pengawasan ber-PK pengawas terpantau (total layanan 3: Litmas + Pembimbingan + Pengawasan)',
      mon2.layanan.ringkasan.total === 3
      && mon2.layanan.daftar.some(d => Number(d.pengawasan_id) === Number(png.json.id)),
      JSON.stringify(mon2.layanan.ringkasan));

    // --- Penjamin identitas saja ---
    const pjKurang = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kid}/penjamin`,
      { nama: 'Penjamin 156' });
    cek('penjamin tanpa hubungan ditolak 400 seragam',
      pjKurang.status === 400 && /Hubungan dengan klien wajib diisi/.test(pjKurang.json.error || ''));
    const pj = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kid}/penjamin`, {
      nama: 'Penjamin 156', hubungan: 'Istri',
      surat_pernyataan_kesanggupan: 1, surat_pernyataan_file: 'surat-kesiapan.pdf',
      surat_kesiapan_penjamin: 'SKP-156', permohonan_penjamin: 'MOHON-156',
    });
    cek('penjamin nama+hubungan diterima (field surat diabaikan)', pj.ok, pj.teks.slice(0, 180));
    const pjId = pj.json.id || pj.json.penjamin_id;
    const barisPj = bacaDb(dir, db => db.prepare('SELECT * FROM penjamin WHERE id=?').get(pjId));
    cek('field permohonan/surat kesiapan tidak tersimpan data baru',
      !!barisPj && !barisPj.surat_pernyataan_file && Number(barisPj.surat_pernyataan_kesanggupan || 0) === 0,
      JSON.stringify(barisPj && { f: barisPj.surat_pernyataan_file, k: barisPj.surat_pernyataan_kesanggupan }));
    // Data lama ber-riwayat tetap terbaca.
    {
      const db = new Database(path.join(dir, 'data', 'monalisa.db'));
      db.prepare("UPDATE penjamin SET surat_pernyataan_kesanggupan=1, surat_pernyataan_file='riwayat-lama.pdf' WHERE id=?").run(pjId);
      db.close();
    }
    const pjUbah = await api(sv.base, reg.cookie, 'PUT', `/api/klien/${kid}/penjamin/${pjId}`,
      { no_telp: '08120000156', surat_kesiapan_penjamin: 'SKP-BARU', surat_pernyataan_file: 'baru.pdf' });
    cek('ubah penjamin identitas diterima', pjUbah.ok, pjUbah.teks.slice(0, 160));
    const barisPj2 = bacaDb(dir, db => db.prepare('SELECT * FROM penjamin WHERE id=?').get(pjId));
    cek('riwayat lama tidak ditimpa kiriman baru',
      barisPj2.surat_pernyataan_file === 'riwayat-lama.pdf'
      && Number(barisPj2.surat_pernyataan_kesanggupan) === 1 && barisPj2.no_telp === '08120000156',
      JSON.stringify({ f: barisPj2.surat_pernyataan_file, t: barisPj2.no_telp }));
    const prof2 = (await api(sv.base, reg.cookie, 'GET', '/api/klien/' + kid)).json;
    cek('riwayat penjamin lama terbaca Profil 360',
      (prof2.penjamin || []).some(p => p.surat_pernyataan_file === 'riwayat-lama.pdf'));
    cek('log start bersih', !/Cannot access|before initialization/i.test(sv.log()));
  } finally { await sv.berhenti(); }
}

console.log('== Sandbox salinan DB terintegrasi: dashboard acuan + Monitoring 0 ==');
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
      belum: dash.klienBelumAktif, litmasSaja: dash.klienLitmasSaja }));
    cek('dashboard acuan tidak berubah 9691/1856/4155/1390/2290',
      dash.totalKlien === 9691 && dash.klienAktif === 1856 && dash.klienBerakhir === 4155
      && dash.klienBelumAktif === 1390 && dash.klienLitmasSaja === 2290);
    const mon = (await api(sv.base, admin.cookie, 'GET', '/api/monitoring')).json;
    const bebanAktif = (mon.perPK || []).reduce((a, x) => a + (x.aktif || 0), 0);
    console.log('  .. monitoring', JSON.stringify({
      pipeline: totalPipeline(mon), selesaiBulanIni: mon.selesaiBulanIni,
      butuhPerhatian: (mon.butuhPerhatian || []).length,
      layanan: mon.layanan.ringkasan, bebanAktif }));
    cek('Monitoring DB terintegrasi: pipeline 0 (sebelum 10.865)',
      totalPipeline(mon) === 0 && (mon.perTahap || []).every(t => (t.jumlah || 0) === 0));
    cek('Monitoring: selesai bulan ini 0 + butuh perhatian 0',
      mon.selesaiBulanIni === 0 && (mon.butuhPerhatian || []).length === 0);
    cek('Monitoring: Layanan Terpantau 0 + beban PK aktif 0 (sebelum 9.476)',
      mon.layanan.ringkasan.total === 0 && bebanAktif === 0);
    const alur = (await api(sv.base, admin.cookie, 'GET', '/api/alur?terdaftar=1&page=1&limit=1')).json;
    cek('Daftar Alur terdaftar DB terintegrasi 0 (sebelum 10.865)', (alur.total || 0) === 0);
    const antre = (await api(sv.base, admin.cookie, 'GET', '/api/antrian-tpp')).json;
    const antreN = Array.isArray(antre) ? antre.length : (antre.rows || antre.antrian || []).length;
    cek('Antrean TPP DB terintegrasi kosong', antreN === 0, JSON.stringify(antre).slice(0, 160));
    const katAdmin = (await api(sv.base, admin.cookie, 'GET', '/api/perbaikan/kategori?arsip=semua')).json.kategori || []; // v1.98 total termasuk arsip
    const perKode = Object.fromEntries(katAdmin.map(k => [k.kode, k.jumlah]));
    console.log('  .. kategori Admin', JSON.stringify(perKode));
    cek('kategori Admin total termasuk arsip tetap PK_KOSONG 2.204 (v1.98)',
      perKode.PK_KOSONG === 2204 && perKode.EKSPIRASI_KOSONG === 758
      && perKode.PENJAMIN_KOSONG === 759 && perKode.KECAMATAN_KOSONG === 2205
      && perKode.TGL_LAHIR_KOSONG === 1852);
    const litmasSemua = (await api(sv.base, admin.cookie, 'GET', '/api/litmas?tahun=semua&page=1&limit=1')).json;
    cek('data historis Litmas tetap ada di menu Litmas', (litmasSemua.total || 0) > 10000,
      `total=${litmasSemua.total}`);
  } finally { await sv.berhenti(); }
}

console.log(`\nHasil test-v156: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
