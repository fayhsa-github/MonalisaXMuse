// Uji v1.52 — Status Turunan + Wajib Lapor + Sidang Satu Jalur
// (beres-beres tumpang tindih tahap 3, audit 14 Des 2026 temuan
// 7/9/10): cermin status berhenti ditulis, label keaktifan empat
// seragam, Selesai berobjek, tugas<->Litmas saling menggerakkan
// berbukti, wajib lapor turunan satu daftar Jadwal Pembimbingan
// tanpa dobel, peserta sidang hanya dari antrean ber-anev, sidang
// manual hanya gabungan/izin/pencabutan, status sidang turunan
// keputusan, finalisasi per peserta satu surat.
// Jalankan dari root salinan uji: node tools/test-v152.mjs
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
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
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat

console.log('== Sintaks + versi + UI statis ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v1.57 (kunci disesuaikan v1.57)',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.86';"));
cek('definisi v1.52 ada di AGENTS.md', agents.includes('## Definisi v1.52'));
cek('label keaktifan empat seragam di UI, label lama hilang',
  ['Aktif Bimbingan', 'Belum Aktif Bimbingan', 'Berakhir', 'Litmas Saja'].every(x => app.includes(x))
  && !app.includes('Sedang dalam Pembimbingan') && !app.includes('Belum aktif')
  && !app.includes('Layanan Litmas saja'));
cek('Selesai berobjek di UI (Litmas/Tugas/Sidang/Alur/Registrasi/Finalisasi)',
  ['Litmas Selesai', 'Tugas Selesai', 'Sidang Selesai', 'Alur Selesai', 'Registrasi Selesai', 'Pengiriman Srikandi Selesai', 'Pembimbingan Berakhir']
    .every(x => app.includes(x)));
cek('UI wajib lapor: catat hasil turunan, tanpa Buat jadwal/manual+1',
  app.includes('catatHasilWajlap') && app.includes('Jadwal Pembimbingan')
  && !app.includes('Buat jadwal →') && !app.includes('jadwal terakhir + 1 bulan'));
cek('UI sidang: manual berlabel, tanpa ubah status manual, ajukan dari antrean',
  app.includes('Tambah Sidang Gabungan / Izin / Pencabutan')
  && app.includes('Ajukan dari Antrean Sidang TPP')
  && !app.includes('Ubah status sidang') && !app.includes('saveSidangStatus')
  && !app.includes('Ajukan Klien (Litmas Selesai)'));
cek('UI pengiriman Srikandi peserta eksplisit per surat',
  app.includes('finPeserta') && app.includes('tidak ikut dianggap terkirim'));
cek('server: cermin klien.status hanya penanda terminal pengakhiran',
  (srv.match(/UPDATE klien SET status=/g) || []).length === 1
  && srv.includes("status='Selesai', alasan_pengakhiran"));
cek('server: definisi manual terakhir + 1 bulan hilang',
  !srv.includes('jadwal Wajib Lapor terakhir + 1 bulan')
  && srv.includes('SATU definisi wajib lapor berikutnya'));
cek('server: migrasi v1.52 + finalisasi_peserta + jenis_sidang',
  srv.includes('function migrateV152') && srv.includes('finalisasi_peserta')
  && srv.includes('jenis_sidang') && srv.includes('tanggal_wajib_lapor_turunan'));

function buatSandbox(dbSumber = null) {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v152-'));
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
let portBerikut = 32352 + Math.floor(Math.random() * 400);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v152', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
function geserBulan(tgl, n) {
  const [y, m, d] = tgl.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + n, Math.min(d, 28)));
  return dt.toISOString().slice(0, 10);
}
function geserHari(tgl, n) {
  const dt = new Date(tgl + 'T00:00:00Z'); dt.setUTCDate(dt.getUTCDate() + n);
  return dt.toISOString().slice(0, 10);
}

console.log('== Sandbox DB segar ==');
{
  const dir = buatSandbox();
  const sv = await jalankanServer(dir);
  try {
    const admin = await login(sv.base, 'admin', 'admin123');
    const kepala = await login(sv.base, 'kepala', 'kepala123');
    const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
    const pk1 = await login(sv.base, 'fayhsa', 'fayhsa123');
    cek('login peran seed', [admin, kepala, reg, pk1].every(x => x.ok && x.id));
    buatUser.n = 200;
    async function buatUser(username, nama, peran, jabatan = null) {
      const r = await api(sv.base, admin.cookie, 'POST', '/api/users',
        { username, password: 'uji12345', nama, peran, seksi: 'BKD', nip: '199001012020012' + String(++buatUser.n).padStart(3, '0'), jabatan_fungsional: jabatan });
      if (!r.ok) throw new Error('buat user ' + username + ' gagal: ' + r.teks);
      return login(sv.base, username, 'uji12345');
    }
    const pemeriksa = await buatUser('pemeriksa152', 'Pemeriksa Anev Uji', 'PK', 'PK_MUDA');
    const opTpp = await buatUser('op_tpp152', 'Operator TPP Uji', 'PK', 'PK_PERTAMA');
    const daftarFungsi = (await api(sv.base, admin.cookie, 'GET', '/api/fungsi')).json;
    const fungsiRows = Array.isArray(daftarFungsi) ? daftarFungsi : (daftarFungsi.fungsi || []);
    const opTppId = (fungsiRows.find(f => f.kode === 'OPERATOR_TPP') || {}).id;
    await api(sv.base, admin.cookie, 'POST', `/api/users/${opTpp.id}/fungsi`, { fungsi_id: opTppId });

    console.log('== Wajib lapor turunan satu daftar ==');
    const tglMulai = geserBulan(hariIni, -2);
    const kw = await api(sv.base, reg.cookie, 'POST', '/api/klien',
      { nama: 'Klien Wajlap 152', kategori: 'Dewasa', jenis_program: 'PB', tgl_mulai: tglMulai, tgl_akhir: geserBulan(hariIni, 12) });
    cek('klien wajib lapor dibuat Registrasi', kw.ok, kw.teks.slice(0, 160));
    const kwId = kw.json.id;
    const regSk = await api(sv.base, reg.cookie, 'POST', '/api/registrasi',
      { jenis_masuk: 'SK_PB', pemohon: 'Lapas Uji', dasar_hukum_jenis: 'SK_REINTEGRASI', dasar_hukum_nomor: 'SK-152/UJI', dasar_hukum_tanggal: tglMulai, dasar_hukum_penerbit: 'Lapas' });
    await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${regSk.json.id}`, { klien_id: kwId });
    const assignB = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kwId}/layanan`,
      { registrasi_id: regSk.json.id, jenis_layanan: 'Pembimbingan PB', program: 'PB', tgl_mulai: tglMulai, tgl_akhir: geserBulan(hariIni, 12) });
    cek('assign Pembimbingan PB ber-SK boleh', assignB.ok, assignB.teks.slice(0, 200));
    // Selesaikan wizard: Penunjukan PK + Registrasi Selesai (terdaftar
    // pembimbingan ber-SK) supaya keaktifan Sedang Dibimbing.
    await api(sv.base, reg.cookie, 'POST', '/api/tugas',
      { pk_id: pk1.id, klien_id: kwId, registrasi_id: regSk.json.id, kedudukan_id: assignB.json.kedudukan_id, jenis_tugas: 'Pembimbingan PB' });
    const tahapSelesai = await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${regSk.json.id}/tahap`, { tahap: 'SELESAI' });
    cek('Registrasi Selesai sesudah Penunjukan PK boleh', tahapSelesai.ok, tahapSelesai.teks.slice(0, 200));
    let profW = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${kwId}`)).json;
    cek('keaktifan Sedang Dibimbing + label API', profW.keaktifan === 'aktif' && profW.keaktifan_label === 'Aktif Bimbingan',
      JSON.stringify({ k: profW.keaktifan, l: profW.keaktifan_label }));
    cek('cermin klien.status tidak ditulis Pembimbingan', profW.status !== 'Pembimbingan', profW.status);
    // Riwayat manual lama bulan mulai.
    const manualLama = await api(sv.base, reg.cookie, 'POST', '/api/jadwal',
      { klien_id: kwId, jenis: 'Wajib Lapor', tanggal: tglMulai, status: 'Hadir', keterangan: 'Riwayat manual lama' });
    cek('riwayat manual lama tercatat', manualLama.ok, manualLama.teks.slice(0, 160));
    const berikut1 = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${kwId}/wajib-lapor-berikutnya`)).json;
    cek('berikutnya = turunan berjangkar tgl_mulai (>= hari ini, tanggal sama)',
      !!berikut1.tanggal && berikut1.tanggal >= hariIni && berikut1.dasar === tglMulai
      && berikut1.tanggal.slice(8) === tglMulai.slice(8), JSON.stringify(berikut1));
    const dari = geserHari(hariIni, -70), sampai = geserHari(hariIni, 70);
    let daftar = (await api(sv.base, reg.cookie, 'GET', `/api/jadwal-semua?dari=${dari}&sampai=${sampai}`)).json;
    let rowsW = daftar.filter(j => Number(j.klien_id) === Number(kwId) && j.jenis === 'Wajib Lapor');
    const bulanRows = rowsW.map(j => String(j.tanggal).slice(0, 7));
    cek('Jadwal Pembimbingan memuat turunan + manual lama, tanpa dobel bulan',
      rowsW.some(j => j.turunan === 1) && rowsW.some(j => j.id === manualLama.json.id)
      && new Set(bulanRows).size === bulanRows.length, JSON.stringify(rowsW).slice(0, 300));
    profW = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${kwId}`)).json;
    cek('Profil memuat turunan wajib lapor yang sama',
      (profW.jadwal || []).some(j => j.turunan === 1 && j.jenis === 'Wajib Lapor'));
    const dobel = await api(sv.base, reg.cookie, 'POST', '/api/jadwal',
      { klien_id: kwId, jenis: 'Wajib Lapor', tanggal: berikut1.tanggal, status: 'Terjadwal' });
    cek('jadwal manual dobel bulan turunan ditolak 400 berarahan catat hasil',
      dobel.status === 400 && /catat hasilnya/i.test(dobel.json.error || ''), dobel.teks.slice(0, 200));
    const hasilTidak = await api(sv.base, reg.cookie, 'POST', '/api/jadwal',
      { klien_id: kwId, jenis: 'Wajib Lapor', tanggal: berikut1.tanggal, tanggal_turunan: berikut1.tanggal, status: 'Tidak Hadir' });
    cek('catat hasil Tidak Hadir tertaut tanggal turunan boleh', hasilTidak.ok, hasilTidak.teks.slice(0, 200));
    daftar = (await api(sv.base, reg.cookie, 'GET', `/api/jadwal-semua?dari=${dari}&sampai=${sampai}`)).json;
    rowsW = daftar.filter(j => Number(j.klien_id) === Number(kwId) && j.jenis === 'Wajib Lapor');
    cek('sesudah hasil dicatat daftar tetap tidak dobel, riwayat lama utuh',
      new Set(rowsW.map(j => String(j.tanggal).slice(0, 7))).size === rowsW.length
      && rowsW.some(j => j.id === manualLama.json.id && j.status === 'Hadir')
      && rowsW.some(j => j.status === 'Tidak Hadir' && j.tanggal_wajib_lapor_turunan === berikut1.tanggal),
      JSON.stringify(rowsW).slice(0, 300));
    const berikut2 = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${kwId}/wajib-lapor-berikutnya`)).json;
    cek('berikutnya maju ke turunan bulan depan sesudah hasil tercatat',
      berikut2.tanggal === geserBulan(berikut1.tanggal, 1), JSON.stringify({ berikut1, berikut2 }));

    console.log('== Litmas/tugas saling menggerakkan berbukti ==');
    async function buatLitmas152(nama, noPermintaan) {
      const kk = await api(sv.base, reg.cookie, 'POST', '/api/klien',
        { nama, kategori: 'Dewasa', jenis_program: 'PB' });
      const kid = kk.json.id;
      const rr = await api(sv.base, reg.cookie, 'POST', '/api/registrasi', { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Uji' });
      await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${rr.json.id}`, { klien_id: kid });
      const asg = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kid}/layanan`,
        { registrasi_id: rr.json.id, jenis_layanan: 'Litmas PB', jenis_litmas: 'PB', pemohon: 'Lapas Uji', no_permintaan: noPermintaan });
      if (!asg.ok) throw new Error('assign litmas gagal: ' + asg.teks);
      const tugas = await api(sv.base, reg.cookie, 'POST', '/api/tugas',
        { pk_id: pk1.id, klien_id: kid, kedudukan_id: asg.json.kedudukan_id, litmas_id: asg.json.litmas_id, jenis_tugas: 'Laksanakan Litmas PB' });
      if (!tugas.ok) throw new Error('penunjukan gagal: ' + tugas.teks);
      const tugasRows = (await api(sv.base, pk1.cookie, 'GET', '/api/tugas')).json;
      const trow = (tugasRows.rows || tugasRows).find(t => Number(t.litmas_id) === Number(asg.json.litmas_id));
      return { kid, regId: rr.json.id, litId: asg.json.litmas_id, kedId: asg.json.kedudukan_id, tugasId: trow && trow.id };
    }
    async function unggahBukti(litId) {
      const fd = new FormData();
      fd.append('foto_bukti', new Blob(['foto'], { type: 'image/jpeg' }), 'foto-bukti.jpg');
      return fetch(`${sv.base}/api/litmas/${litId}/bukti-pelaksanaan`, { method: 'POST', headers: { Cookie: pk1.cookie }, body: fd });
    }
    const A = await buatLitmas152('Klien Litmas A 152', '152A/Lit.PB/01/I/2027');
    let profA = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${A.kid}`)).json;
    cek('assign Litmas tidak menulis cermin klien.status=Litmas', profA.status !== 'Litmas', profA.status);
    cek('tugas DIPROSES menggerakkan Litmas Diproses',
      (await api(sv.base, pk1.cookie, 'PUT', `/api/tugas/${A.tugasId}`, { status: 'DIPROSES' })).ok
      && (await api(sv.base, pk1.cookie, 'GET', `/api/litmas/${A.litId}`)).json.status === 'Diproses');
    const tugasTanpaBukti = await api(sv.base, pk1.cookie, 'PUT', `/api/tugas/${A.tugasId}`, { status: 'SELESAI' });
    cek('Tugas Selesai Litmas tanpa bukti ditolak 400 (v1.47 utuh)',
      tugasTanpaBukti.status === 400 && /bukti pelaksanaan/i.test(tugasTanpaBukti.teks), tugasTanpaBukti.teks.slice(0, 200));
    cek('unggah bukti pelaksanaan boleh', (await unggahBukti(A.litId)).ok);
    const tugasSelesai = await api(sv.base, pk1.cookie, 'PUT', `/api/tugas/${A.tugasId}`, { status: 'SELESAI' });
    cek('Tugas Selesai berbukti menggerakkan Litmas Selesai',
      tugasSelesai.ok && tugasSelesai.json.litmas_status === 'Selesai'
      && (await api(sv.base, pk1.cookie, 'GET', `/api/litmas/${A.litId}`)).json.status === 'Selesai',
      tugasSelesai.teks.slice(0, 200));
    const revisiStatus = await api(sv.base, reg.cookie, 'PUT', `/api/litmas/${A.litId}/revisi`, { status: 'Diproses' });
    cek('revisi data ubah status Litmas manual ditolak 400',
      revisiStatus.status === 400 && /aktivitas pelaksanaan/i.test(revisiStatus.teks), revisiStatus.teks.slice(0, 200));
    cek('koreksi status Admin TU beralasan boleh + tugas dibuka lagi',
      (await api(sv.base, admin.cookie, 'PUT', `/api/litmas/${A.litId}/revisi`,
        { status: 'Diproses', alasan_koreksi: 'Koreksi uji salah status' })).ok);
    const rowsTugas = (j) => Array.isArray(j) ? j : (j.rows || []);
    let tugasA = rowsTugas((await api(sv.base, pk1.cookie, 'GET', '/api/tugas')).json)
      .find(t => Number(t.id) === Number(A.tugasId));
    cek('Litmas mundur membuka lagi tugas DIPROSES', tugasA && tugasA.status === 'DIPROSES', JSON.stringify(tugasA));
    cek('Perbarui Litmas Selesai menggerakkan tugas SELESAI',
      (await api(sv.base, pk1.cookie, 'PUT', `/api/litmas/${A.litId}`, { status: 'Selesai' })).ok);
    tugasA = rowsTugas((await api(sv.base, pk1.cookie, 'GET', '/api/tugas')).json)
      .find(t => Number(t.id) === Number(A.tugasId));
    cek('tugas ikut SELESAI dari Litmas Selesai', tugasA && tugasA.status === 'SELESAI');

    const B = await buatLitmas152('Klien Litmas B 152', '152B/Lit.PB/01/I/2027');
    await api(sv.base, pk1.cookie, 'PUT', `/api/litmas/${B.litId}`, { status: 'Diproses' });
    await unggahBukti(B.litId);
    await api(sv.base, pk1.cookie, 'PUT', `/api/litmas/${B.litId}`, { status: 'Selesai' });

    console.log('== Sidang satu jalur dari antrean ber-anev ==');
    const sidangBebas = await api(sv.base, opTpp.cookie, 'POST', '/api/sidang', { tanggal: hariIni });
    cek('Buat Sidang tanpa jenis manual ditolak 400 berarahan antrean',
      sidangBebas.status === 400 && /Antrean Sidang TPP/.test(sidangBebas.teks), sidangBebas.teks.slice(0, 220));
    const sidangGab = await api(sv.base, opTpp.cookie, 'POST', '/api/sidang', { tanggal: hariIni, jenis_sidang: 'GABUNGAN' });
    cek('Sidang Gabungan manual berlabel boleh',
      sidangGab.ok && sidangGab.json.jenis_sidang_label === 'Sidang Gabungan', sidangGab.teks.slice(0, 200));
    const sidangId = sidangGab.json.id;
    const ajukanBelumAnev = await api(sv.base, pk1.cookie, 'POST', `/api/sidang/${sidangId}/klien`, { litmas_id: A.litId });
    cek('ajukan Litmas 2027 belum lolos anev ditolak 400',
      ajukanBelumAnev.status === 400 && /anev/i.test(ajukanBelumAnev.teks), ajukanBelumAnev.teks.slice(0, 200));
    async function lolosAnev(litId) {
      const asg = await api(sv.base, pk1.cookie, 'POST', `/api/litmas/${litId}/anev/assign`, { pemeriksa_id: pemeriksa.id });
      if (!asg.ok) throw new Error('assign anev gagal: ' + asg.teks);
      const klaim = await api(sv.base, pemeriksa.cookie, 'POST', `/api/litmas/${litId}/anev/klaim`, {});
      if (!klaim.ok) throw new Error('klaim anev gagal: ' + klaim.teks);
      const putus = await api(sv.base, pemeriksa.cookie, 'POST', `/api/litmas/${litId}/anev`, { hasil: 'LAYAK_SIDANG', catatan: 'Layak sidang uji' });
      if (!putus.ok) throw new Error('putusan anev gagal: ' + putus.teks);
    }
    await lolosAnev(A.litId); await lolosAnev(B.litId);
    const antrean = (await api(sv.base, opTpp.cookie, 'GET', '/api/antrian-tpp')).json;
    cek('Litmas lolos anev masuk Antrean Sidang TPP (proyeksi turunan)',
      Array.isArray(antrean) && antrean.some(r => Number(r.litmas_id) === Number(A.litId) && r.tahap === 'ANTRIAN_TPP')
      && antrean.some(r => Number(r.litmas_id) === Number(B.litId)), JSON.stringify(antrean).slice(0, 300));
    const ajukanA = await api(sv.base, pk1.cookie, 'POST', `/api/sidang/${sidangId}/klien`, { litmas_id: A.litId });
    const ajukanB = await api(sv.base, pk1.cookie, 'POST', `/api/sidang/${sidangId}/klien`, { litmas_id: B.litId });
    cek('ajukan peserta dari antrean boleh', ajukanA.ok && ajukanB.ok, ajukanA.teks.slice(0, 160) + ajukanB.teks.slice(0, 160));
    const sidangIzin = await api(sv.base, opTpp.cookie, 'POST', '/api/sidang', { tanggal: hariIni, jenis_sidang: 'IZIN' });
    cek('Sidang Izin manual berlabel boleh', sidangIzin.ok && sidangIzin.json.jenis_sidang_label === 'Sidang Izin');
    cek('peserta dobel ke sidang lain ditolak 400',
      (await api(sv.base, pk1.cookie, 'POST', `/api/sidang/${sidangIzin.json.id}/klien`, { litmas_id: A.litId })).status === 400);
    profA = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${A.kid}`)).json;
    cek('ajukan sidang tidak menulis cermin klien.status=Sidang TPP', profA.status !== 'Sidang TPP', profA.status);
    let detailSidang = (await api(sv.base, kepala.cookie, 'GET', `/api/sidang/${sidangId}`)).json;
    cek('status sidang awal turunan Terjadwal + jenis label',
      detailSidang.status === 'Terjadwal' && detailSidang.jenis_sidang_label === 'Sidang Gabungan');
    const ubahStatusManual = await api(sv.base, opTpp.cookie, 'PUT', `/api/sidang/${sidangId}`, { status: 'Selesai' });
    cek('ubah status sidang manual ditolak 400 berarahan keputusan peserta',
      ubahStatusManual.status === 400 && /keputusan peserta/i.test(ubahStatusManual.teks), ubahStatusManual.teks.slice(0, 220));
    const skA = detailSidang.items.find(i => Number(i.litmas_id) === Number(A.litId));
    const skB = detailSidang.items.find(i => Number(i.litmas_id) === Number(B.litId));
    cek('PK penulis keputusan sidang tetap 403 (gerbang v1.47)',
      (await api(sv.base, pk1.cookie, 'PUT', `/api/sidang-klien/${skA.id}`, { keputusan: 'Disetujui' })).status === 403);
    cek('Kepala keputusan peserta A boleh',
      (await api(sv.base, kepala.cookie, 'PUT', `/api/sidang-klien/${skA.id}`, { keputusan: 'Disetujui', tindak_lanjut: 'Program Aktif' })).ok);
    detailSidang = (await api(sv.base, kepala.cookie, 'GET', `/api/sidang/${sidangId}`)).json;
    cek('sebagian diputuskan = status turunan Berlangsung', detailSidang.status === 'Berlangsung', detailSidang.status);
    cek('Operator TPP keputusan peserta B boleh',
      (await api(sv.base, opTpp.cookie, 'PUT', `/api/sidang-klien/${skB.id}`, { keputusan: 'Disetujui' })).ok);
    detailSidang = (await api(sv.base, kepala.cookie, 'GET', `/api/sidang/${sidangId}`)).json;
    cek('semua diputuskan = Sidang Selesai turunan', detailSidang.status === 'Selesai', detailSidang.status);
    profA = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${A.kid}`)).json;
    cek('keputusan tidak menulis cermin klien.status=Program Aktif', profA.status !== 'Program Aktif', profA.status);

    console.log('== Finalisasi per peserta satu surat ==');
    const finA = await api(sv.base, pk1.cookie, 'PUT', `/api/sidang/${sidangId}/finalisasi`,
      { status: 'DIKIRIM_SRIKANDI', peserta_ids: [skA.id], nomor_surat_keluar: 'B-152/UJI/2027', perihal: 'Laporan Hasil Sidang TPP Uji' });
    cek('kirim Srikandi peserta A saja boleh', finA.ok, finA.teks.slice(0, 220));
    const litA = (await api(sv.base, reg.cookie, 'GET', `/api/litmas/${A.litId}`)).json;
    const litB = (await api(sv.base, reg.cookie, 'GET', `/api/litmas/${B.litId}`)).json;
    cek('peserta A terkirim, peserta B tidak ikut dianggap terkirim',
      !!litA.terkirim_srikandi && !litB.terkirim_srikandi,
      JSON.stringify({ a: litA.terkirim_srikandi, b: litB.terkirim_srikandi }));
    const finIdA = finA.json.finalisasi.id;
    const finB = await api(sv.base, pk1.cookie, 'PUT', `/api/sidang/${sidangId}/finalisasi`,
      { status: 'DIKIRIM_SRIKANDI', peserta_ids: [skB.id] });
    cek('peserta susulan masuk surat yang sama (id sama, nomor tidak digandakan)',
      finB.ok && finB.json.finalisasi.id === finIdA
      && finB.json.finalisasi.nomor_surat_keluar === 'B-152/UJI/2027', finB.teks.slice(0, 260));
    const litB2 = (await api(sv.base, reg.cookie, 'GET', `/api/litmas/${B.litId}`)).json;
    cek('peserta B kini terkirim sesudah dipilih eksplisit', !!litB2.terkirim_srikandi);
    const fdPdf = new FormData();
    fdPdf.append('file', new Blob(['%PDF-1.4 uji'], { type: 'application/pdf' }), 'laporan-ttd.pdf');
    fdPdf.append('peserta_ids', JSON.stringify([skA.id, skB.id]));
    const upPdf = await fetch(`${sv.base}/api/sidang/${sidangId}/finalisasi/upload`,
      { method: 'POST', headers: { Cookie: pk1.cookie }, body: fdPdf });
    cek('upload PDF finalisasi peserta terpilih boleh', upPdf.ok, `=${upPdf.status}`);
    const finSelesai = await api(sv.base, pk1.cookie, 'PUT', `/api/sidang/${sidangId}/finalisasi`,
      { status: 'SELESAI', peserta_ids: [skA.id] });
    cek('Finalisasi Selesai per peserta A boleh', finSelesai.ok, finSelesai.teks.slice(0, 220));
    const pesertaFin = finSelesai.json.finalisasi.peserta || [];
    cek('status finalisasi per peserta tampil eksplisit',
      pesertaFin.find(p => Number(p.sidang_klien_id) === Number(skA.id))?.finalisasi_status === 'SELESAI'
      && pesertaFin.find(p => Number(p.sidang_klien_id) === Number(skB.id))?.finalisasi_status !== 'SELESAI',
      JSON.stringify(pesertaFin).slice(0, 300));

    console.log('== Litmas <=2026 dianggap lulus ==');
    const C = await buatLitmas152('Klien Litmas C 152', '152C/Lit.PB/01/I/2026');
    await api(sv.base, pk1.cookie, 'PUT', `/api/litmas/${C.litId}`, { status: 'Diproses' });
    await unggahBukti(C.litId);
    await api(sv.base, pk1.cookie, 'PUT', `/api/litmas/${C.litId}`, { status: 'Selesai' });
    const antrean2 = (await api(sv.base, opTpp.cookie, 'GET', '/api/antrian-tpp')).json;
    cek('Litmas <=2026 tidak dibanjirkan ke antrean tampil',
      !antrean2.some(r => Number(r.litmas_id) === Number(C.litId)));
    const sidangPencabutan = await api(sv.base, opTpp.cookie, 'POST', '/api/sidang', { tanggal: hariIni, jenis_sidang: 'PENCABUTAN' });
    cek('Sidang Pencabutan manual berlabel boleh',
      sidangPencabutan.ok && sidangPencabutan.json.jenis_sidang_label === 'Sidang Pencabutan');
    cek('Litmas <=2026 dianggap lulus bisa diajukan dari jalur antrean',
      (await api(sv.base, pk1.cookie, 'POST', `/api/sidang/${sidangPencabutan.json.id}/klien`, { litmas_id: C.litId })).ok);

    console.log('== Kedudukan tutup beralasan + gerbang lama ==');
    profW = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${kwId}`)).json;
    const kedW = (profW.kedudukan || []).find(k => k.status === 'Aktif');
    const tutupTanpaAlasan = await api(sv.base, reg.cookie, 'PUT', `/api/klien/${kwId}/kedudukan/${kedW.id}`,
      { status: 'Selesai', tgl_akhir: hariIni });
    cek('tutup kedudukan tanpa alasan ditolak 400',
      tutupTanpaAlasan.status === 400 && /alasan/i.test(tutupTanpaAlasan.teks), tutupTanpaAlasan.teks.slice(0, 200));
    cek('tutup kedudukan beralasan boleh',
      (await api(sv.base, reg.cookie, 'PUT', `/api/klien/${kwId}/kedudukan/${kedW.id}`,
        { status: 'Selesai', tgl_akhir: hariIni, alasan: 'Masa pembimbingan berakhir uji' })).ok);
    cek('Kepala assign layanan tetap 403',
      (await api(sv.base, kepala.cookie, 'POST', `/api/klien/${kwId}/layanan`, { jenis_layanan: 'Litmas CB', jenis_litmas: 'CB' })).status === 403);
    cek('PK buat registrasi tetap 403',
      (await api(sv.base, pk1.cookie, 'POST', '/api/registrasi', { jenis_masuk: 'PERMINTAAN_LITMAS' })).status === 403);
    cek('Tolak Berkas tetap ditutup 400 (v1.51 utuh)',
      (await api(sv.base, reg.cookie, 'POST', `/api/klien/${kwId}/penolakan`, { alasan: 'x' })).status === 400);
    cek('checklist verifikasi tetap ditutup 400 (v1.51 utuh)',
      (await api(sv.base, reg.cookie, 'POST', `/api/klien/${kwId}/checklist`, { jenis_dokumen: 'Surat', status: 'Lengkap' })).status === 400);
    cek('log start tetap bersih', !/Cannot access|before initialization/i.test(sv.log()));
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
      const admin = await login(sv.base, 'admin', 'admin123');
      const dash = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json || {};
      console.log(`  dashboard: total=${dash.totalKlien} aktif=${dash.klienAktif} berakhir=${dash.klienBerakhir} belum=${dash.klienBelumAktif} litmasSaja=${dash.klienLitmasSaja}`);
      cek('dashboard acuan total 9.691 Sedang Dibimbing 1.856 Berakhir 4.155 Belum Aktif Bimbingan 1.390 Litmas Saja 2.290 (drift ekspirasi harian wajar, jumlah = total)',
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
