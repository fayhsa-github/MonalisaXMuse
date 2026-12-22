// Uji v1.49 — Layanan Satu Pintu (beres-beres tumpang tindih tahap 1):
// semua layanan lahir dari Assign Layanan wizard, satu klien bisa
// beberapa layanan berjalan sekaligus, catatan menu kerja terbentuk
// tertaut kedudukan tanpa dobel, jalur lahir ganda ditutup/diarahkan,
// pilihan kembar dropdown disederhanakan, status layanan Monitoring
// turunan aktivitas, gerbang v1.47 utuh, start DB segar bersih
// (bug urutan inisialisasi migrasi v1.11).
// Jalankan dari root salinan uji: node tools/test-v149.mjs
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

console.log('== Sintaks + versi + UI statis ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v1.57 (kunci disesuaikan v1.57)',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.84';"));
const pascaSrv = (srv.match(/PASCA_AJUDIKASI: \[([^\]]+)\]/) || [])[1] || '';
const pascaApp = (app.match(/PASCA_AJUDIKASI: \[([^\]]+)\]/) || [])[1] || '';
cek('dropdown Pasca satu pilihan per layanan nyata (Pembimbingan PB vs Litmas PB)',
  pascaSrv.includes("'Pembimbingan PB'") && pascaSrv.includes("'Litmas PB'")
  && pascaApp.includes("'Pembimbingan PB'")
  && !pascaSrv.includes('Program Integrasi') && !pascaApp.includes('Program Integrasi')
  && !/'Pengawasan',/.test(pascaSrv) && !/'Pembimbingan',/.test(pascaSrv));
cek('Pendampingan Diversi tersedia di Assign Layanan',
  srv.includes("'Pendampingan Diversi Pengadilan'") && app.includes("'Pendampingan Diversi Pengadilan'"));
cek('tidak ada tombol tambah manual menu kerja / Tambah Kedudukan (Pengawasan form tersendiri v1.55)',
  !app.includes('+ Tambah Pendampingan') && app.includes('+ Buat Pengawasan')
  && !app.includes('+ Ajukan After Care') && !app.includes('+ Tambah Kedudukan')
  && app.includes('Catat Riwayat Kedudukan'));
cek('Monitoring memuat Layanan Terpantau status turunan',
  app.includes('Layanan Terpantau') && srv.includes('layananTerpantauMonitoring')
  && srv.includes('status_layanan'));
cek('kedalamanTransaksi terinisialisasi sebelum migrasi v1.11 jalan',
  srv.indexOf('let kedalamanTransaksi = 0;') > -1
  && srv.indexOf('let kedalamanTransaksi = 0;') < srv.indexOf('migrateV111();')
  && (srv.match(/let kedalamanTransaksi/g) || []).length === 1);
cek('menu Litmas hanya daftar (tanpa penugasan)',
  app.includes("setPage('Litmas', 'Daftar Litmas')"));

function buatSandbox(dbSumber = null) {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v149-'));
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
let portBerikut = 32149 + Math.floor(Math.random() * 400);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v149', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
    base,
    log: () => keluaran,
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
    hasil.body.user.must_change_password = 0;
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

console.log('== Sandbox DB segar: start bersih + layanan satu pintu ==');
{
  const dir = buatSandbox();
  const sv = await jalankanServer(dir);
  try {
    const logStart = sv.log();
    cek('start DB segar tanpa pesan dilewati/error migrasi',
      !/dilewati|Cannot access|before initialization/i.test(logStart),
      logStart.split('\n').filter(x => /dilewati|error/i.test(x)).join(' | ').slice(0, 300));
    const admin = await login(sv.base, 'admin', 'admin123');
    const kepala = await login(sv.base, 'kepala', 'kepala123');
    const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
    const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
    cek('login peran seed', [admin, kepala, reg, pk].every(x => x.ok && x.id));

    // Anak: Pendampingan Diversi + Litmas Diversi sekaligus.
    const kAnak = await api(sv.base, reg.cookie, 'POST', '/api/klien',
      { nama: 'Anak Uji 149', kategori: 'Anak', jenis_program: 'DIVERSI', tgl_lahir: '2012-05-01' });
    cek('klien anak dibuat', kAnak.ok, kAnak.teks.slice(0, 160));
    const kid = kAnak.json.id;
    const r1 = await api(sv.base, reg.cookie, 'POST', '/api/registrasi', { jenis_masuk: 'PERMINTAAN_PENDAMPINGAN' });
    await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${r1.json.id}`, { klien_id: kid });
    const asPend = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kid}/layanan`,
      { registrasi_id: r1.json.id, jenis_layanan: 'Pendampingan Diversi Pengadilan', pk_id: pk.id, tgl_mulai: '2027-01-05', pemohon: 'PN Uji' });
    cek('assign Pendampingan Diversi membuat catatan pendampingan tertaut',
      asPend.ok && !!asPend.json.pendampingan_id && !!asPend.json.kedudukan_id, asPend.teks.slice(0, 220));
    const asLit = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kid}/layanan`,
      { registrasi_id: r1.json.id, jenis_layanan: 'Litmas Diversi', jenis_litmas: 'DIVERSI', pk_id: pk.id, pemohon: 'PN Uji' });
    cek('assign Litmas Diversi sesudahnya membuat Litmas + deadline',
      asLit.ok && !!asLit.json.litmas_id && !!asLit.json.deadline, asLit.teks.slice(0, 220));
    const prof = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${kid}`)).json;
    const kedPend = (prof.kedudukan || []).find(x => Number(x.id) === Number(asPend.json.kedudukan_id)) || {};
    const kedLit = (prof.kedudukan || []).find(x => Number(x.id) === Number(asLit.json.kedudukan_id)) || {};
    cek('dua layanan berjalan sekaligus (tidak saling menutup)',
      kedPend.status === 'Aktif' && kedLit.status === 'Aktif' && kedPend.id !== kedLit.id,
      JSON.stringify({ pend: kedPend.status, lit: kedLit.status }));
    cek('catatan pendampingan tampil di Profil 360 tertaut kedudukan',
      (prof.pendampingan || []).some(x => Number(x.id) === Number(asPend.json.pendampingan_id)
        && Number(x.kedudukan_id) === Number(asPend.json.kedudukan_id)));
    const mon1 = (await api(sv.base, admin.cookie, 'GET', '/api/monitoring')).json;
    const layAnak = ((mon1.layanan || {}).daftar || []).filter(d => Number(d.klien_id) === Number(kid));
    cek('Monitoring belum memantau layanan sebelum penunjukan PK (v1.56 sinkron tugas)',
      layAnak.length === 0, JSON.stringify(layAnak).slice(0, 300));

    // Assign ulang tidak dobel.
    const asPend2 = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kid}/layanan`,
      { registrasi_id: r1.json.id, jenis_layanan: 'Pendampingan Diversi Pengadilan', pk_id: pk.id, tgl_mulai: '2027-01-05', asal_permintaan: 'PN Uji' }); // v1.55
    const asLit2 = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kid}/layanan`,
      { registrasi_id: r1.json.id, jenis_layanan: 'Litmas Diversi', jenis_litmas: 'DIVERSI', pk_id: pk.id, pemohon: 'PN Uji' }); // v1.55
    cek('assign ulang tidak menggandakan kedudukan/catatan/Litmas',
      asPend2.json.kedudukan_id === asPend.json.kedudukan_id
      && asPend2.json.pendampingan_id === asPend.json.pendampingan_id
      && asLit2.json.litmas_id === asLit.json.litmas_id,
      JSON.stringify({ a: asPend2.json, b: asLit2.json }).slice(0, 260));

    // v1.50 — PK kini ditunjuk satu pintu sesudah assign (pk_id
    // kiriman assign diabaikan); penunjukan resmi untuk episode
    // pendampingan supaya PK pendamping tercatat.
    const tunjukPend = await api(sv.base, reg.cookie, 'POST', '/api/tugas',
      { pk_id: pk.id, klien_id: kid, registrasi_id: r1.json.id, kedudukan_id: asPend.json.kedudukan_id, jenis_tugas: 'Lakukan Pendampingan Diversi' });
    cek('Penunjukan PK episode pendampingan (v1.50)', tunjukPend.ok, tunjukPend.teks.slice(0, 180));
    const tunjukLit = await api(sv.base, reg.cookie, 'POST', '/api/tugas',
      { pk_id: pk.id, klien_id: kid, registrasi_id: r1.json.id, kedudukan_id: asLit.json.kedudukan_id, litmas_id: asLit.json.litmas_id, jenis_tugas: 'Laksanakan Litmas Diversi' });
    cek('Penunjukan PK episode Litmas (v1.56)', tunjukLit.ok, tunjukLit.teks.slice(0, 180));
    const mon1b = (await api(sv.base, admin.cookie, 'GET', '/api/monitoring')).json;
    const layAnak2 = ((mon1b.layanan || {}).daftar || []).filter(d => Number(d.klien_id) === Number(kid));
    cek('Monitoring memantau kedua layanan anak sesudah penunjukan (v1.56)',
      layAnak2.some(d => d.jenis_layanan === 'Pendampingan Diversi Pengadilan' && d.status_layanan === 'Berjalan')
      && layAnak2.some(d => d.jenis_layanan === 'Litmas Diversi' && d.status_layanan === 'Menunggu pelaksanaan'),
      JSON.stringify(layAnak2).slice(0, 300));

    // Status pendampingan turunan hasil.
    cek('status pendampingan manual tak konsisten ditolak 400',
      (await api(sv.base, pk.cookie, 'PUT', `/api/pendampingan/${asPend.json.pendampingan_id}`,
        { hasil: '', status: 'Selesai' })).status === 400);
    cek('Kepala catat pelaksanaan pendampingan ditolak 403',
      (await api(sv.base, kepala.cookie, 'PUT', `/api/pendampingan/${asPend.json.pendampingan_id}`,
        { hasil: 'Diversi berhasil' })).status === 403);
    const hasilPend = await api(sv.base, pk.cookie, 'PUT', `/api/pendampingan/${asPend.json.pendampingan_id}`,
      { hasil: 'Kesepakatan diversi tercapai', tgl_pendampingan: '2027-01-06' });
    cek('hasil pendampingan terisi -> status turunan Selesai',
      hasilPend.ok && hasilPend.json.status === 'Selesai', hasilPend.teks.slice(0, 160));
    const mon2 = (await api(sv.base, admin.cookie, 'GET', '/api/monitoring')).json;
    cek('Monitoring pendampingan ikut Selesai turunan',
      ((mon2.layanan || {}).daftar || []).some(d => Number(d.pendampingan_id) === Number(asPend.json.pendampingan_id) && d.status_layanan === 'Selesai'));

    console.log('== Jalur lahir ganda ditutup/diarahkan ==');
    const manual = [
      ['pendampingan', reg, 'POST', '/api/pendampingan', { klien_id: kid, jenis: 'Div.PN' }],
      ['kerja sosial', admin, 'POST', '/api/kerja-sosial', { klien_id: kid, total_jam: 16 }],
      ['after care', admin, 'POST', `/api/klien/${kid}/after-care`, { tgl_mulai: '2027-01-01', tgl_akhir: '2027-03-01', no_sk_kepala: 'SK-1' }],
    ];
    for (const [nama, sesi, method, url, body] of manual) {
      const r = await api(sv.base, sesi.cookie, method, url, body);
      cek(`tambah manual ${nama} diarahkan ke Assign Layanan (400)`,
        r.status === 400 && /Assign Layanan/.test(r.json.error || ''), r.teks.slice(0, 180));
    }
    // v1.55 — Pengawasan form tersendiri: POST tanpa field wajib
    // ditolak mandatory seragam, bukan diarahkan Assign Layanan.
    const pngManual = await api(sv.base, admin.cookie, 'POST', '/api/pengawasan',
      { klien_id: kid, jenis_pengawasan: 'Berkala' });
    cek('pengawasan form tersendiri tanpa program/PK/periode ditolak 400 seragam',
      pngManual.status === 400 && /Isian wajib belum lengkap/.test(pngManual.json.error || ''),
      pngManual.teks.slice(0, 180));
    cek('Tambah Kedudukan Litmas PB teks bebas ditolak 400',
      (await api(sv.base, reg.cookie, 'POST', `/api/klien/${kid}/kedudukan`,
        { program: 'PB', jenis: 'Litmas PB', status: 'Selesai', tgl_mulai: '2026-01-01', tgl_akhir: '2026-02-01', alasan_riwayat: 'uji' })).status === 400);
    cek('Tambah Kedudukan Aktif (layanan berjalan) ditolak 400',
      (await api(sv.base, reg.cookie, 'POST', `/api/klien/${kid}/kedudukan`,
        { program: 'PB', jenis: 'Pembimbingan', status: 'Aktif', tgl_mulai: '2026-01-01', tgl_akhir: '2027-01-01', alasan_riwayat: 'uji' })).status === 400);
    cek('riwayat kedudukan tanpa alasan ditolak 400',
      (await api(sv.base, reg.cookie, 'POST', `/api/klien/${kid}/kedudukan`,
        { program: 'ASIMILASI', jenis: 'Pembimbingan', status: 'Selesai', tgl_mulai: '2025-01-01', tgl_akhir: '2025-06-01' })).status === 400);
    const riwayat = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kid}/kedudukan`,
      { program: 'ASIMILASI', jenis: 'Pembimbingan', status: 'Selesai', tgl_mulai: '2025-01-01', tgl_akhir: '2025-06-01', alasan_riwayat: 'Riwayat lama dari berkas' });
    cek('catat riwayat kedudukan selesai beralasan boleh', riwayat.ok && riwayat.json.riwayat === true, riwayat.teks.slice(0, 160));

    // POST /api/litmas langsung -> episode assign yang sama.
    const kDewasa = await api(sv.base, reg.cookie, 'POST', '/api/klien',
      { nama: 'Dewasa Uji 149', kategori: 'Dewasa', jenis_program: 'PB' });
    const did = kDewasa.json.id;
    const litLangsung = await api(sv.base, reg.cookie, 'POST', '/api/litmas',
      { klien_id: did, jenis_litmas: 'PB', pemohon: 'Lapas Uji', pk_id: pk.id, status: 'Masuk', tgl_permintaan: '2027-01-04', tgl_diterima: '2027-01-04' });
    cek('POST Litmas langsung membuat kedudukan Litmas PB + deadline',
      litLangsung.ok && !!litLangsung.json.kedudukan_id && !!litLangsung.json.deadline
      && litLangsung.json.jenis_layanan === 'Litmas PB', litLangsung.teks.slice(0, 220));
    const profD = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${did}`)).json;
    cek('kedudukan Litmas PB tampil di Profil 360',
      (profD.kedudukan || []).some(x => Number(x.id) === Number(litLangsung.json.kedudukan_id) && x.jenis === 'Litmas PB' && x.status === 'Aktif'));

    console.log('== Assign menu kerja lain + status turunan ==');
    // v1.55 — Pengawasan form tersendiri, bukan Assign Layanan.
    const asPengTolak = await api(sv.base, reg.cookie, 'POST', `/api/klien/${did}/layanan`,
      { jenis_layanan: 'Pidana Pengawasan', jenis_pengawasan: 'Berkala', pk_id: pk.id, tgl_mulai: '2027-01-05', tgl_akhir: '2028-01-05' });
    cek('assign Pidana Pengawasan ditolak berarahan ke menu Pengawasan',
      asPengTolak.status === 400 && /menu Pengawasan/.test(asPengTolak.json.error || ''), asPengTolak.teks.slice(0, 200));
    // v1.58 — pengawasan hanya klien Sedang Dibimbing: daftarkan
    // pembimbingan PB berdasar hukum dulu (fixture tersupersede
    // gerbang terdaftar; sebelumnya pengawasan klien Litmas saja).
    const rSk149 = await api(sv.base, reg.cookie, 'POST', '/api/registrasi',
      { jenis_masuk: 'SK_PB', pemohon: 'Lapas Uji', dasar_hukum_jenis: 'SK_REINTEGRASI', dasar_hukum_nomor: 'SK-PB-149-AWAL/2027', dasar_hukum_tanggal: '2027-01-04', dasar_hukum_penerbit: 'Lapas' });
    await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${rSk149.json.id}`, { klien_id: did });
    const asBimb149 = await api(sv.base, reg.cookie, 'POST', `/api/klien/${did}/layanan`,
      { registrasi_id: rSk149.json.id, jenis_layanan: 'Pembimbingan PB', pk_id: pk.id, tgl_mulai: '2027-01-05', tgl_akhir: '2028-01-05' });
    await api(sv.base, reg.cookie, 'POST', `/api/registrasi/${rSk149.json.id}/selesaikan-wizard`, {
      penunjukan: { pk_id: pk.id, klien_id: did, registrasi_id: rSk149.json.id, kedudukan_id: asBimb149.json.kedudukan_id, jenis_tugas: 'Pembimbingan PB' },
    });
    const asPeng = await api(sv.base, reg.cookie, 'POST', '/api/pengawasan',
      { klien_id: did, program: 'PB', jenis_pengawasan: 'Berkala', pk_id: pk.id, tgl_mulai: '2027-01-05', tgl_akhir: '2028-01-05' });
    asPeng.json = { ...asPeng.json, pengawasan_id: asPeng.json.id };
    cek('form Pengawasan tersendiri membuat catatan pengawasan',
      asPeng.ok && !!asPeng.json.pengawasan_id, asPeng.teks.slice(0, 200));
    cek('status pengawasan manual Selesai sebelum langkah ditolak 400',
      (await api(sv.base, admin.cookie, 'PUT', `/api/pengawasan/${asPeng.json.pengawasan_id}`, { status: 'Selesai' })).status === 400);
    let langkahTerakhir = null;
    for (const langkah of ['persiapan', 'lapangan', 'pencatatan', 'pelaporan', 'monitoring']) {
      langkahTerakhir = await api(sv.base, admin.cookie, 'PUT', `/api/pengawasan/${asPeng.json.pengawasan_id}/langkah`, { langkah });
    }
    cek('5 langkah pengawasan selesai -> status turunan Selesai',
      langkahTerakhir.ok && langkahTerakhir.json.status === 'Selesai', langkahTerakhir.teks.slice(0, 160));

    const asKsKurang = await api(sv.base, reg.cookie, 'POST', `/api/klien/${did}/layanan`,
      { jenis_layanan: 'Pidana Kerja Sosial', pk_id: pk.id });
    cek('assign Kerja Sosial tanpa total jam ditolak 400', asKsKurang.status === 400, asKsKurang.teks.slice(0, 160));
    const asKs = await api(sv.base, reg.cookie, 'POST', `/api/klien/${did}/layanan`,
      { jenis_layanan: 'Pidana Kerja Sosial', total_jam_kerja_sosial: 16, pk_id: pk.id, tgl_mulai: '2027-01-05' });
    cek('assign Kerja Sosial membuat baris kerja sosial tertaut',
      asKs.ok && !!asKs.json.kerja_sosial_id, asKs.teks.slice(0, 200));
    cek('Kepala catat progres kerja sosial ditolak 403',
      (await api(sv.base, kepala.cookie, 'PUT', `/api/kerja-sosial/${asKs.json.kerja_sosial_id}/progres`, { jam_selesai: 16 })).status === 403);
    const progKs = await api(sv.base, admin.cookie, 'PUT', `/api/kerja-sosial/${asKs.json.kerja_sosial_id}/progres`, { jam_selesai: 16 });
    cek('jam kerja sosial penuh -> status turunan Selesai',
      progKs.ok && progKs.json.status === 'Selesai', progKs.teks.slice(0, 160));

    cek('assign After Care tanpa SK Kepala ditolak 400',
      (await api(sv.base, reg.cookie, 'POST', `/api/klien/${did}/layanan`,
        { jenis_layanan: 'After Care', tgl_mulai: '2026-01-01', tgl_akhir_after_care: '2026-03-01' })).status === 400);
    const asAc = await api(sv.base, reg.cookie, 'POST', `/api/klien/${did}/layanan`,
      { jenis_layanan: 'After Care', pk_id: pk.id, tgl_mulai: '2026-01-01', tgl_akhir_after_care: '2026-03-01', no_sk_kepala: 'SK-AC-149/2026' });
    cek('assign After Care membuat catatan After Care tertaut',
      asAc.ok && !!asAc.json.after_care_id, asAc.teks.slice(0, 200));
    const daftarAc = (await api(sv.base, admin.cookie, 'GET', '/api/after-care')).json || [];
    cek('After Care tanggal akhir lewat -> status turunan Selesai',
      daftarAc.some(a => Number(a.id) === Number(asAc.json.after_care_id) && a.status === 'Selesai'
        && Number(a.kedudukan_id) === Number(asAc.json.kedudukan_id)));
    cek('status After Care manual Aktif ditolak 400',
      (await api(sv.base, admin.cookie, 'PUT', `/api/after-care/${asAc.json.after_care_id}`, { status: 'Aktif' })).status === 400);

    console.log('== Pembimbingan vs Litmas + alias lama + gerbang v1.47 ==');
    cek('PK assign layanan ditolak 403',
      (await api(sv.base, pk.cookie, 'POST', `/api/klien/${did}/layanan`, { jenis_layanan: 'Litmas CB' })).status === 403);
    cek('Kepala assign layanan ditolak 403',
      (await api(sv.base, kepala.cookie, 'POST', `/api/klien/${did}/layanan`, { jenis_layanan: 'Litmas CB' })).status === 403);
    cek('assign Pembimbingan PB tanpa dasar hukum ditolak 400',
      (await api(sv.base, reg.cookie, 'POST', `/api/klien/${did}/layanan`,
        { jenis_layanan: 'Pembimbingan PB', pk_id: pk.id })).status === 400);
    const rSk = await api(sv.base, reg.cookie, 'POST', '/api/registrasi',
      { jenis_masuk: 'SK_PB', pemohon: 'Lapas Uji', dasar_hukum_jenis: 'SK_REINTEGRASI', dasar_hukum_nomor: 'SK-PB-149/2027', dasar_hukum_tanggal: '2027-01-04', dasar_hukum_penerbit: 'Lapas' });
    await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${rSk.json.id}`, { klien_id: did });
    const asBimb = await api(sv.base, reg.cookie, 'POST', `/api/klien/${did}/layanan`,
      { registrasi_id: rSk.json.id, jenis_layanan: 'Pembimbingan PB', pk_id: pk.id, tgl_mulai: '2027-01-05', tgl_akhir: '2028-01-05' });
    cek('assign Pembimbingan PB berdasar hukum boleh, episode terpisah dari Litmas PB',
      asBimb.ok && asBimb.json.kedudukan_id !== litLangsung.json.kedudukan_id, asBimb.teks.slice(0, 200));
    const profD2 = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${did}`)).json;
    cek('Litmas PB tetap Aktif sesudah Pembimbingan PB di-assign',
      (profD2.kedudukan || []).some(x => Number(x.id) === Number(litLangsung.json.kedudukan_id) && x.status === 'Aktif')
      && (profD2.kedudukan || []).some(x => Number(x.id) === Number(asBimb.json.kedudukan_id) && x.status === 'Aktif'));
    const asAlias = await api(sv.base, reg.cookie, 'POST', `/api/klien/${did}/layanan`,
      { jenis_layanan: 'Pengawasan', pk_id: pk.id, tgl_mulai: '2027-01-05', tgl_akhir: '2028-01-05' });
    cek('alias lama Pengawasan di assign juga ditolak berarahan (v1.55)',
      asAlias.status === 400 && /menu Pengawasan/.test(asAlias.json.error || ''), asAlias.teks.slice(0, 200));

    console.log('== Ubah assign mengikuti catatan kerja ==');
    const kUbah = await api(sv.base, reg.cookie, 'POST', '/api/klien',
      { nama: 'Anak Ubah 149', kategori: 'Anak', jenis_program: 'PENDAMPINGAN', tgl_lahir: '2013-01-01' });
    const asUbah = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kUbah.json.id}/layanan`,
      { jenis_layanan: 'Pendampingan Kepolisian', pk_id: pk.id, tgl_mulai: '2027-01-05', asal_permintaan: 'Polres Uji' }); // v1.55
    cek('assign awal Pendampingan Kepolisian', asUbah.ok && !!asUbah.json.pendampingan_id, asUbah.teks.slice(0, 180));
    const ubah = await api(sv.base, reg.cookie, 'PUT', `/api/klien/${kUbah.json.id}/layanan/${asUbah.json.kedudukan_id}`,
      { jenis_layanan: 'Litmas Diversi', jenis_litmas: 'DIVERSI', pemohon: 'Polres Uji', alasan: 'Ternyata permintaan Litmas Diversi' }); // v1.55
    cek('ubah assign ke Litmas Diversi membuat Litmas', ubah.ok && !!ubah.json.litmas_id, ubah.teks.slice(0, 200));
    cek('catatan pendampingan lama yang belum berjalan dibersihkan',
      (await api(sv.base, reg.cookie, 'GET', `/api/pendampingan/${asUbah.json.pendampingan_id}`)).status === 404);
    const mon3 = (await api(sv.base, reg.cookie, 'GET', '/api/monitoring')).json;
    cek('Monitoring ringkasan layanan konsisten',
      mon3.layanan.ringkasan.total === mon3.layanan.ringkasan.berjalan
        + mon3.layanan.ringkasan.menunggu + mon3.layanan.ringkasan.selesai
      && mon3.layanan.ringkasan.total === 2, // v1.56 scope Kasubsi Registrasi BKD; v1.58 fixture pengawasan kini klien aktif: pembimbingan + pengawasan dewasa bertugas; episode anak BKA di luar scope
      JSON.stringify(mon3.layanan.ringkasan).slice(0, 220));
    cek('log start tetap bersih sesudah alur layanan',
      !/Cannot access|before initialization/i.test(sv.log()));
  } finally {
    await sv.berhenti();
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
      cek('start DB terintegrasi tanpa error migrasi v1.11',
        !/Migrasi v1\.11: backfill alur dilewati|Cannot access/i.test(sv.log()),
        sv.log().split('\n').filter(x => /dilewati|Cannot/i.test(x)).join(' | ').slice(0, 300));
      const admin = await login(sv.base, 'admin', 'admin123');
      const dash = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json || {};
      console.log(`  dashboard: total=${dash.totalKlien} aktif=${dash.klienAktif} berakhir=${dash.klienBerakhir} belum=${dash.klienBelumAktif} litmasSaja=${dash.klienLitmasSaja}`);
      cek('dashboard acuan total 9.691 Aktif 1.856, bagian menjumlah total (drift ekspirasi harian wajar)',
        dash.totalKlien === 9691 && dash.klienAktif === 1856
        && dash.klienAktif + dash.klienBerakhir + dash.klienBelumAktif + dash.klienLitmasSaja === dash.totalKlien,
        JSON.stringify(dash).slice(0, 220));
    } finally {
      await sv.berhenti();
    }
  }
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
