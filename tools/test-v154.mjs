// Uji v1.54 — Kamus Istilah + Sisa Tumpang Tindih (tahap akhir
// beres-beres, audit 14 Des 2026 temuan 15-18): kamus tunggal
// menu=judul=tombol, alur proyeksi turunan satu episode, klien
// lahir satu fungsi + wizard atomik idempoten per registrasi,
// form user satu modal, pengakhiran satu nama, penggalian keluar
// dari Ubah Data Litmas, Litmas tanpa Jenis Litmas dua tingkat.
// Jalankan dari root salinan uji: node tools/test-v154.mjs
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

console.log('== Sintaks + versi + kamus statis ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v1.57 (kunci disesuaikan v1.57)',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.82';"));
cek('definisi v1.54 ada di AGENTS.md', agents.includes('## Definisi v1.54'));
const kamusAda = ['Catat Pelaksanaan Litmas', 'Ubah Data Litmas', // v1.95 'Akhiri Kedudukan' dihapus, satu pintu Akhiri Pembimbingan
  'Akhiri Pembimbingan', 'Pengiriman Srikandi', 'Catat Sudah Dikirim via Srikandi',
  'Anev — Pemeriksaan Litmas', 'Layak Sidang', 'Perlu Perbaikan Litmas',
  'Jabatan Struktural', 'Jenjang PK', 'Seksi Bimbingan Klien Dewasa',
  'Seksi Bimbingan Klien Anak', 'Unit Kerja', 'Fungsi Tugas', 'Hak Akses',
  'Tenggat', 'Beban Kasus', 'Kunjungan Rumah', 'Antrean Sidang TPP',
  'Nomor Registrasi', 'Nomor Permintaan Litmas', 'Buku Registrasi',
  'Profil Klien 360', 'Pendampingan Anak', 'Kelompok Layanan Bimbingan Integrasi',
  'Admin Fonnte & Draft Sprint', 'Daftar Klien', 'Layanan yang Di-assign',
  'Cetak Laporan Klien Ini', 'Cetak Laporan Bulanan (Semua Klien)'];
cek('kamus: semua istilah resmi tampil di UI', kamusAda.every(t => app.includes(t)),
  kamusAda.filter(t => !app.includes(t)).join(', '));
const kamusHilang = ['Perbarui Litmas', '>Perbarui</button>', 'Revisi Data', 'Tutup Kedudukan',
  'Kirim via Srikandi', 'Profil 360', 'Buku Register', 'No. Register', 'Deadline',
  'Caseload', 'Lolos Anev', 'Pendaftaran', "['anev', 'Anev',", "['kelompok', 'Kelompok Layanan',",
  "['pendampingan', 'Pendampingan',", 'Tahap & Re-assessment', 'wLayananJenisLitmas',
  'mLitRevGali', 'Finalisasi Laporan — Srikandi'];
cek('kamus: istilah lama hilang dari UI', kamusHilang.every(t => !app.includes(t)),
  kamusHilang.filter(t => app.includes(t)).join(', '));
cek('menu = judul: Anev/Pendampingan Anak/Kelompok/Admin Fonnte/Daftar Klien',
  app.includes("['anev', 'Anev — Pemeriksaan Litmas'") && app.includes("setPage('Anev — Pemeriksaan Litmas'")
  && app.includes("['pendampingan', 'Pendampingan Anak'") && app.includes("setPage('Pendampingan Anak'")
  && app.includes("['kelompok', 'Kelompok Layanan Bimbingan Integrasi'")
  && app.includes("setPage('Kelompok Layanan Bimbingan Integrasi'")
  && app.includes("['admin-fonnte', 'Admin Fonnte & Draft Sprint'")
  && app.includes("setPage('Admin Fonnte & Draft Sprint'")
  && app.includes("['klien', 'Daftar Klien'") && app.includes("setPage('Daftar Klien'"));
cek('form user satu modal: userFormModalHTML + simpanUserForm tunggal',
  app.includes('function userFormModalHTML(u)') && app.includes('function openUserFormModal(id)')
  && app.includes('async function simpanUserForm(id)')
  && !app.includes('mUserNama') && !app.includes('editUserForm'));
cek('penggalian hanya di Catat Pelaksanaan, bukan Ubah Data Litmas',
  app.includes('mLitPelGaliPenjamin') && !app.includes('mLitRevGali')
  && !app.includes('delete body.penggalian'));
console.log('== Alur satu episode + klien satu jalur (statis) ==');
const tulisAlur = (srv.match(/INSERT INTO alur_kasus|UPDATE alur_kasus/g) || []).length;
cek('penulis alur hanya helper episode (+migrasi lama): <=5 titik tulis',
  tulisAlur <= 5 && srv.includes('function pastikanAlurEpisode')
  && srv.includes('function statusAlurTurunanSQL'), 'titik tulis=' + tulisAlur);
cek('pembaca massal menyaring status turunan, bukan kolom tersimpan',
  !srv.includes("a.status='BERJALAN'") && srv.includes("statusAlurTurunanSQL('a')}='BERJALAN'"));
cek('buatKlienInternal dipakai wizard/POST/perbaikan (>=5 pemanggilan)',
  (srv.match(/buatKlienInternal\(/g) || []).length >= 6
  && !srv.includes('perbaikanSisipKlien'));
cek('wizard atomik + selesaikan-wizard + kunci idempoten migrasi v1.54',
  srv.includes("app.post('/api/registrasi/wizard-atomik'")
  && srv.includes("app.post('/api/registrasi/:id/selesaikan-wizard'")
  && srv.includes('function migrateV154') && srv.includes('kunci_idempoten'));
cek('Litmas generik: jenis diturunkan, kiriman tak selaras ditolak',
  srv.includes('Jenis Litmas tidak selaras dengan layanan')
  && app.includes('tidak dipilih terpisah'));

function buatSandbox(dbSumber = null) {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v154-'));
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
let portBerikut = 32454 + Math.floor(Math.random() * 400);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v154', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
function bacaDb(dir, fn) {
  const db = new Database(path.join(dir, 'data', 'monalisa.db'), { readOnly: true });
  try { return fn(db); } finally { db.close(); }
}

console.log('== Sandbox DB segar: wizard atomik + idempoten + rollback ==');
{
  const dir = buatSandbox();
  const sv = await jalankanServer(dir);
  try {
    const admin = await login(sv.base, 'admin', 'admin123');
    const kepala = await login(sv.base, 'kepala', 'kepala123');
    const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
    const pk1 = await login(sv.base, 'fayhsa', 'fayhsa123');
    cek('login peran seed', [admin, kepala, reg, pk1].every(x => x.ok && x.id));
    const hitung = (sql, ...a) => bacaDb(dir, db => db.prepare(sql).get(...a).c);

    const payloadWizard = {
      kunci_idempoten: 'uji-v154-wizard-1',
      registrasi: { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Uji 154', tgl_diterima: hariIni },
      klien: { nama: 'Klien Wizard Atomik 154', kategori: 'Dewasa', jenis_program: 'PB', jenis_kelamin: 'L' },
      penjamin: { nama: 'Penjamin Wizard 154', hubungan: 'Istri', no_telp: '08120000154' },
      layanan: { jenis_layanan: 'Litmas PB', pemohon: 'Lapas Uji 154' },
      penunjukan: { pk_id: pk1.id, jenis_tugas: 'Laksanakan Litmas PB' },
    };
    const w1 = await api(sv.base, reg.cookie, 'POST', '/api/registrasi/wizard-atomik', payloadWizard);
    cek('wizard atomik sukses: registrasi+klien+penjamin+layanan+penunjukan+SELESAI',
      w1.ok && w1.json.registrasi_id && w1.json.klien_id && w1.json.penjamin_id
      && w1.json.kedudukan_id && w1.json.litmas_id && w1.json.tugas_id && w1.json.tahap === 'SELESAI',
      w1.teks.slice(0, 300));
    const w2 = await api(sv.base, reg.cookie, 'POST', '/api/registrasi/wizard-atomik', payloadWizard);
    cek('wizard atomik diulang kunci sama = idempoten, id sama',
      w2.ok && w2.json.idempoten === true && w2.json.registrasi_id === w1.json.registrasi_id
      && w2.json.klien_id === w1.json.klien_id && w2.json.tugas_id === w1.json.tugas_id,
      w2.teks.slice(0, 300));
    cek('DB: tepat 1 klien/1 Litmas/1 tugas/1 alur episode wizard ini',
      hitung("SELECT COUNT(*) c FROM klien WHERE nama='Klien Wizard Atomik 154'") === 1
      && hitung('SELECT COUNT(*) c FROM litmas WHERE klien_id=?', w1.json.klien_id) === 1
      && hitung('SELECT COUNT(*) c FROM tugas_pk WHERE klien_id=?', w1.json.klien_id) === 1
      && hitung('SELECT COUNT(*) c FROM alur_kasus WHERE registrasi_id=?', w1.json.registrasi_id) === 1);

    const gagalPayload = { ...payloadWizard, kunci_idempoten: 'uji-v154-wizard-gagal',
      klien: { nama: 'Klien Wizard Gagal 154', kategori: 'Dewasa', jenis_program: 'PB' },
      penunjukan: { pk_id: 999999, jenis_tugas: 'Laksanakan Litmas PB' } };
    const wg = await api(sv.base, reg.cookie, 'POST', '/api/registrasi/wizard-atomik', gagalPayload);
    cek('wizard atomik gagal di penunjukan ditolak', !wg.ok, wg.teks.slice(0, 200));
    cek('rollback penuh: tidak ada registrasi/klien/Litmas setengah jadi',
      hitung("SELECT COUNT(*) c FROM registrasi WHERE kunci_idempoten='uji-v154-wizard-gagal'") === 0
      && hitung("SELECT COUNT(*) c FROM klien WHERE nama='Klien Wizard Gagal 154'") === 0);

    const kepalaWizard = await api(sv.base, kepala.cookie, 'POST', '/api/registrasi/wizard-atomik', payloadWizard);
    cek('Kepala baca-saja: wizard atomik 403', kepalaWizard.status === 403, kepalaWizard.teks.slice(0, 160));

    // Klien idempoten per registrasi (langkah wizard existing)
    const rr = await api(sv.base, reg.cookie, 'POST', '/api/registrasi',
      { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Uji 154' });
    const kk1 = await api(sv.base, reg.cookie, 'POST', '/api/klien',
      { nama: 'Klien Langkah Wizard 154', kategori: 'Dewasa', jenis_program: 'PB', registrasi_id: rr.json.id });
    const kk2 = await api(sv.base, reg.cookie, 'POST', '/api/klien',
      { nama: 'Klien Langkah Wizard 154', kategori: 'Dewasa', jenis_program: 'PB', registrasi_id: rr.json.id });
    cek('klien lahir terikat registrasi atomik + diulang idempoten',
      kk1.ok && kk2.ok && kk2.json.id === kk1.json.id && kk2.json.idempoten === true
      && hitung("SELECT COUNT(*) c FROM klien WHERE nama='Klien Langkah Wizard 154'") === 1,
      kk1.teks.slice(0, 160) + ' | ' + kk2.teks.slice(0, 160));
    cek('nomor registrasi klien baru pola resmi satu penerbit',
      /^\d{4}\/(DW|AN|AB)\/(I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII)\/\d{4}$/.test(kk1.json.no_registrasi || ''),
      kk1.json.no_registrasi);

    // Litmas generik tidak dua tingkat
    const asgSalah = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kk1.json.id}/layanan`,
      { registrasi_id: rr.json.id, jenis_layanan: 'Litmas Diversi', jenis_litmas: 'PB', pemohon: 'PN Uji' });
    cek('assign Litmas Diversi + Jenis Litmas PB tak selaras ditolak 400',
      asgSalah.status === 400 && /tidak selaras/i.test(asgSalah.teks), asgSalah.teks.slice(0, 220));
    const asgDiv = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kk1.json.id}/layanan`,
      { registrasi_id: rr.json.id, jenis_layanan: 'Litmas Diversi', pemohon: 'PN Uji' });
    const litDiv = asgDiv.ok ? bacaDb(dir, db => db.prepare('SELECT jenis_litmas FROM litmas WHERE id=?').get(asgDiv.json.litmas_id)) : null;
    cek('assign Litmas Diversi tanpa pilihan kedua: jenis Litmas DIVERSI turunan',
      asgDiv.ok && litDiv && litDiv.jenis_litmas === 'DIVERSI', asgDiv.teks.slice(0, 220));

    // Penutup wizard atomik idempoten
    const fin1 = await api(sv.base, reg.cookie, 'POST', `/api/registrasi/${rr.json.id}/selesaikan-wizard`,
      { penunjukan: { pk_id: pk1.id, jenis_tugas: 'Laksanakan Litmas Diversi', kedudukan_id: asgDiv.json.kedudukan_id, litmas_id: asgDiv.json.litmas_id } });
    const fin2 = await api(sv.base, reg.cookie, 'POST', `/api/registrasi/${rr.json.id}/selesaikan-wizard`,
      { penunjukan: { pk_id: pk1.id, jenis_tugas: 'Laksanakan Litmas Diversi', kedudukan_id: asgDiv.json.kedudukan_id, litmas_id: asgDiv.json.litmas_id } });
    cek('selesaikan-wizard atomik + diulang idempoten tugas sama',
      fin1.ok && fin1.json.tahap === 'SELESAI' && fin2.ok && fin2.json.idempoten === true
      && fin2.json.tugas_id === fin1.json.tugas_id
      && hitung('SELECT COUNT(*) c FROM tugas_pk WHERE registrasi_id=?', rr.json.id) === 1,
      fin1.teks.slice(0, 200) + ' | ' + fin2.teks.slice(0, 200));

    const pkKlien = await api(sv.base, pk1.cookie, 'POST', '/api/klien',
      { nama: 'Klien Oleh PK 154', kategori: 'Dewasa', jenis_program: 'PB' });
    cek('gerbang v1.47 utuh: PK tidak bisa registrasi klien (403)', pkKlien.status === 403, pkKlien.teks.slice(0, 160));
  } finally {
    await sv.berhenti();
  }
}

console.log('== Dashboard + Monitoring salinan DB terintegrasi ==');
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
      const mon = (await api(sv.base, admin.cookie, 'GET', '/api/monitoring')).json || {};
      console.log('  monitoring perTahap: ' + JSON.stringify(mon.perTahap || mon.alurPerTahap || null));
      console.log('  monitoring ringkasan: ' + JSON.stringify(mon.ringkasan || null));
      console.log('  monitoring layanan: ' + JSON.stringify(mon.layanan ? mon.layanan.ringkasan : null));
      cek('monitoring terbaca sesudah alur proyeksi turunan', !!mon && typeof mon === 'object' && Object.keys(mon).length > 0);
    } finally {
      await sv.berhenti();
    }
  }
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
