// Uji v2.23 — jadwal wajib lapor turunan digeser ke hari kerja
// berikutnya: permintaan Fayhsa 20 Des 2026 "Jadwal wajib lapor
// kalo jatuhnya hari libur sabtu minggu dan libur nasional atau
// cuti bersama di geser ke hari berikutnya ya". Tanggal turunan
// bulanan berjangkar tgl_mulai yang jatuh Sabtu/Minggu/libur
// nasional/cuti bersama digeser MAJU berantai ke hari kerja
// berikutnya (helper hari kerja existing + tabel SKB satu sumber),
// beda arah dari pengingat H-7 (dimajukan ke hari kerja
// sebelumnya, tidak berubah) dan deadline Litmas (tidak berubah).
// Identitas kejadian = bulan tanggal asli berjangkar walau geseran
// menyeberang bulan; tercatat/manual tidak diubah; hari kerja
// berikutnya sesudah tgl_akhir = kejadian tidak dijadwalkan.
// Tanpa Playwright; fixture anonim, DB sandbox segar. Jalankan
// dari root salinan uji: node tools/test-v223.mjs
import { readFileSync, existsSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, rmSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { DatabaseSync } = require('node:sqlite');
const dayjs = require('dayjs');
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const srv = readFileSync('server.js', 'utf8');
const app = readFileSync('public/app.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const skb = JSON.parse(readFileSync('hari-libur-skb-2026-2027.json', 'utf8'));
const LIBUR = new Set([...(skb['2026'] || []), ...(skb['2027'] || [])].map(x => x.tanggal));
const hariKerja = (iso) => {
  const d = new Date(iso + 'T00:00:00');
  return d.getDay() !== 0 && d.getDay() !== 6 && !LIBUR.has(iso);
};

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.25',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.88';"));
cek('definisi v2.23 di arsip sesudah v2.22, sebelum Sebelum push',
  arsip.indexOf('## Definisi v2.23') > arsip.indexOf('## Definisi v2.22')
  && arsip.indexOf('## Definisi v2.23') < arsip.indexOf('## Sebelum push'));
cek('aturan hidup AGENTS: geser ke hari kerja berikutnya + batas tgl_akhir',
  agents.includes('geser hari kerja berikutnya (v2.23)')
  && agents.includes('wajib lapor sesudah masa berakhir'));
cek('dependensi 10 termasuk sharp v2.59', Object.keys(pkg.dependencies).length === 10 && !!pkg.dependencies.sharp);

console.log('== Statis: satu sumber turunan + satu tabel libur ==');
cek('satu helper geser + satu definisi kejadian turunan',
  (srv.match(/function geserWajlapKeHariKerjaBerikutnya\(/g) || []).length === 1
  && (srv.match(/function kejadianTurunanWajlap\(/g) || []).length === 1
  && srv.includes('while (!adalahHariKerja(cur)) cur = cur.add(1, \'day\');'));
cek('tabel libur dibaca satu kali di server, browser dari server (tanpa daftar kedua)',
  (srv.match(/readFileSync\(path\.join\(__dirname, 'hari-libur-skb-2026-2027\.json'\)/g) || []).length === 1
  && app.includes('window.HARI_LIBUR_SKB')
  && !app.includes('2026-08-17') && !srv.includes("'2026-08-17'"));
cek('semua permukaan membaca turunan yang sama (rentang/klien/berikutnya/kartu)',
  srv.includes('kejadianTurunanWajlap(k, dari, sampai)')
  && srv.includes('kejadianTurunanWajlap(kk, dari, sampai)')
  && srv.includes('kejadianTurunanWajlap(kWajlap, dariKartu, sampaiKartu)')
  && srv.includes('wajlapTurunanDalamRentang(s, hariIniDash, hariIniDash, barisAktif)')
  && srv.includes('wajlapTurunanDalamRentang(s, dari, sampai, barisAktif)'));
cek('H-7 tetap dimajukan (mundur) + deadline Litmas tetap tambahHariKerja',
  srv.includes('while (!adalahHariKerja(cur)) cur = cur.subtract(1, \'day\');')
  && app.includes('cur = cur.subtract(1, \'day\')'));
cek('teks UI menyebut geseran (Profil/Pembimbingan/modal)',
  (app.match(/digeser ke hari kerja berikutnya/g) || []).length >= 3);

console.log('== Unit: kejadian turunan (helper diekstrak dari server) ==');
{
  const awal = srv.indexOf('function geserWajlapKeHariKerjaBerikutnya');
  const blok = srv.slice(awal, srv.indexOf('// Dedupe', awal));
  const blokBulan = srv.slice(srv.indexOf('function tambahBulanKalender'),
    srv.indexOf('// Tahap bimbingan klien'));
  const blokH7 = srv.slice(srv.indexOf('function tanggalPengingatH7'),
    srv.indexOf('const TAHAP_SET'));
  const blokTambah = srv.slice(srv.indexOf('function tambahHariKerja'),
    srv.indexOf('// Sisa hari kerja'));
  const parseTglISO = (s) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
    return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
  };
  const fmtTgl = (d) => !d || isNaN(d.getTime()) ? null
    : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const fmtTglID = (iso) => new Date(String(iso).slice(0, 10) + 'T00:00:00')
    .toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const adalahHariKerja = (d) => d.day() !== 0 && d.day() !== 6 && !LIBUR.has(d.format('YYYY-MM-DD'));
  const f = new Function('dayjs', 'adalahHariKerja', 'parseTglISO', 'fmtTgl', 'fmtTglID',
    blokBulan + blok + blokH7 + blokTambah
    + '; return { kejadianTurunanWajlap, tanggalTurunanWajlap, geserWajlapKeHariKerjaBerikutnya, tanggalPengingatH7, tambahHariKerja };')(
    dayjs, adalahHariKerja, parseTglISO, fmtTgl, fmtTglID);
  const kej = (mulai, akhir, dari, sampai) =>
    f.kejadianTurunanWajlap({ tgl_mulai: mulai, tgl_akhir: akhir }, dari, sampai);

  cek('Sabtu biasa -> Senin (8 Agu 2026 -> 10 Agu)',
    f.geserWajlapKeHariKerjaBerikutnya('2026-08-08') === '2026-08-10');
  cek('Minggu + Senin libur nasional berantai -> Selasa (16 Agu -> 18 Agu)',
    f.geserWajlapKeHariKerjaBerikutnya('2026-08-16') === '2026-08-18');
  cek('libur nasional hari kerja -> berikutnya (Senin 17 Agu -> 18 Agu)',
    f.geserWajlapKeHariKerjaBerikutnya('2026-08-17') === '2026-08-18');
  cek('cuti bersama + libur + akhir pekan berantai (24 Des -> 28 Des)',
    f.geserWajlapKeHariKerjaBerikutnya('2026-12-24') === '2026-12-28');
  cek('hari kerja biasa tidak geser (Rabu 19 Agu 2026 tetap)',
    f.geserWajlapKeHariKerjaBerikutnya('2026-08-19') === '2026-08-19');
  cek('tahun di luar tabel SKB hanya lewati akhir pekan (Sabtu 1 Jan 2028 -> Senin 3 Jan)',
    f.geserWajlapKeHariKerjaBerikutnya('2028-01-01') === '2028-01-03');
  cek('tanggal tidak sah -> null',
    f.geserWajlapKeHariKerjaBerikutnya('2026-02-30') === null
    && f.geserWajlapKeHariKerjaBerikutnya('') === null);

  const agu = kej('2026-08-15', '2027-08-15', '2026-08-01', '2026-09-30');
  cek('jangkar 15: Agu digeser 15->18 (berantai), Sep 15 Selasa tidak geser, jangkar tidak dirantai',
    JSON.stringify(agu.map(t => [t.tanggal, t.tanggal_asli, t.bulan, t.digeser]))
    === JSON.stringify([['2026-08-18', '2026-08-15', '2026-08', true],
      ['2026-09-15', '2026-09-15', '2026-09', false]]), JSON.stringify(agu));
  const lintas = kej('2026-05-31', '2026-12-31', '2026-05-01', '2026-06-30');
  cek('lintas bulan: 31 Mei Minggu -> 1 Jun libur -> 2 Jun, identitas bulan Mei; 30 Jun kejadian Juni tersendiri',
    JSON.stringify(lintas.map(t => [t.tanggal, t.bulan]))
    === JSON.stringify([['2026-06-02', '2026-05'], ['2026-06-30', '2026-06']]),
    JSON.stringify(lintas));
  cek('rentang menilai tanggal sesudah geser (masuk rentang Juni, keluar rentang Mei)',
    kej('2026-05-31', '2026-12-31', '2026-06-01', '2026-06-30').length === 2
    && kej('2026-05-31', '2026-12-31', '2026-05-01', '2026-05-31').length === 0);
  cek('batas tgl_akhir: geseran melewati akhir masa tidak dijadwalkan',
    kej('2026-08-15', '2026-08-16', '2026-08-01', '2026-08-31').length === 0
    && kej('2026-07-15', '2026-08-17', '2026-07-01', '2026-08-31').map(t => t.tanggal).join() === '2026-07-15');
  cek('geseran tepat tgl_akhir tetap dijadwalkan (18 Agu = akhir)',
    kej('2026-07-15', '2026-08-18', '2026-08-01', '2026-08-31').map(t => t.tanggal).join() === '2026-08-18');
  cek('tanpa tgl_mulai tidak ada turunan',
    f.kejadianTurunanWajlap({ tgl_mulai: null }, '2026-01-01', '2026-12-31').length === 0
    && f.tanggalTurunanWajlap(null, '2026-01-01', '2026-12-31').length === 0);
  cek('H-7 tidak berubah arah: berakhir 3 Jan 2027 -> pengingat dimajukan 23 Des 2026',
    f.tanggalPengingatH7('2027-01-03') === '2026-12-23');
  cek('deadline Litmas tidak berubah: Jumat 14 Agu 2026 +1 hari kerja -> Selasa 18 Agu',
    f.tambahHariKerja('2026-08-14', 1) === '2026-08-18');
}

// ---------- Sandbox ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v223-'));
  for (const f of ['server.js', 'hari-libur-skb-2026-2027.json']) cpSync(path.join(akar, f), path.join(dir, f));
  for (const d of ['lib', 'db', 'public']) cpSync(path.join(akar, d), path.join(dir, d), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  if (existsSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json')))
    cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'),
      path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  return dir;
}
let portBerikut = 32223 + Math.floor(Math.random() * 300);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v223', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 240000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null) throw new Error('server uji mati:\n' + keluaran.slice(-2000));
    try { const r = await fetch(base + '/'); if (r.ok) break; } catch (e) { /* belum siap */ }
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
    const setCookie = typeof r.headers.getSetCookie === 'function'
      ? r.headers.getSetCookie() : [r.headers.get('set-cookie') || ''];
    return { ok: r.ok, status: r.status,
      cookie: setCookie.map(c => String(c).split(';')[0]).join('; '),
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

console.log('== Sandbox: permukaan Agenda/Pembimbingan/Profil/Beranda/kartu ==');
{
  const dir = buatSandbox();
  const sv = await jalankanServer(dir);
  try {
    const admin = await login(sv.base, 'admin', 'admin123');
    await api(sv.base, admin.cookie, 'POST', '/api/users',
      { username: 'pk_uji223', password: 'uji12345', nama: 'PK Uji 223', peran: 'PK', seksi: 'BKD',
        nip: '199001012020012223', jabatan_fungsional: 'PK_MUDA' });
    const pk = await login(sv.base, 'pk_uji223', 'uji12345');
    cek('login Admin TU + PK uji', admin.ok && pk.ok, `admin=${admin.status} pk=${pk.status}`);

    const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
    let urut = 0;
    const buatAktif = (nama, mulai, akhir) => {
      urut++;
      const kid = db.prepare(
        `INSERT INTO klien (nama,kategori,no_registrasi,no_register_lama,jenis_program,pk_id,status,tgl_mulai,tgl_akhir)
         VALUES (?,'Dewasa',?,?,'PB',?,'Pembimbingan',?,?)`)
        .run(nama, `REG-2026-223${urut}`, `PB.223${urut}/2026`, pk.id, mulai, akhir).lastInsertRowid;
      db.prepare(
        `INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,pk_id,status,tgl_mulai,tgl_akhir)
         VALUES (?,'PASCA_AJUDIKASI','Pembimbingan','PB',?,'Aktif',?,?)`).run(kid, pk.id, mulai, akhir);
      return kid;
    };
    const kA = buatAktif('Klien Uji 223 Jangkar15', '2026-08-15', '2028-08-15');
    const kB = buatAktif('Klien Uji 223 Jangkar31', '2026-05-31', '2028-05-31');
    const kC = buatAktif('Klien Uji 223 Jangkar24', '2026-06-24', '2028-06-24');
    const kD = buatAktif('Klien Uji 223 Tercatat15', '2026-08-15', '2028-08-15');
    const kE = buatAktif('Klien Uji 223 Jangkar19', '2026-08-19', '2028-08-19');
    // Tercatat kehadiran pada hari Sabtu sebelum aturan ini: apa adanya.
    db.prepare(
      `INSERT INTO jadwal (klien_id,jenis,tanggal,keterangan,status,tanggal_wajib_lapor_turunan)
       VALUES (?,'Wajib Lapor','2026-08-15','Hadir Sabtu tercatat 223','Hadir','2026-08-15')`).run(kD);
    db.prepare(`INSERT INTO penjamin (klien_id,nama,hubungan,status) VALUES (?,'Penjamin 223','Istri','Aktif')`).run(kC);
    db.prepare(
      `INSERT INTO orientasi (klien_id,tgl_orientasi,hak_dijelaskan,kewajiban_dijelaskan,larangan_dijelaskan,sanksi_dijelaskan,pernyataan_kesanggupan,saksi_penjamin,saksi_pk,no_kartu_pembimbingan)
       VALUES (?,'2026-06-24',1,1,1,1,1,'Penjamin 223','PK Uji 223','KB-223-001')`).run(kC);
    // Hasil tercatat pada tanggal geseran lintas tahun (24 Des cuti -> 28 Des).
    db.prepare(
      `INSERT INTO jadwal (klien_id,jenis,tanggal,keterangan,status,tanggal_wajib_lapor_turunan)
       VALUES (?,'Wajib Lapor','2026-12-28','Hadir geseran uji 223','Hadir','2026-12-24')`).run(kC);
    db.close();

    const agendaAgu = (await api(sv.base, admin.cookie, 'GET',
      '/api/agenda?dari=2026-08-01&sampai=2026-08-31')).json || [];
    const wajAgu = agendaAgu.filter(x => x.jenis === 'Wajib Lapor Bulanan');
    const itemA = wajAgu.find(x => x.klien_nama === 'Klien Uji 223 Jangkar15');
    const itemE = wajAgu.find(x => x.klien_nama === 'Klien Uji 223 Jangkar19');
    cek('Agenda: jangkar 15 Agu tampil Selasa 18 Agu + catatan tanggal asli digeser',
      !!itemA && itemA.tanggal === '2026-08-18' && itemA.digeser === 1
      && itemA.tanggal_asli === '2026-08-15' && itemA.judul.includes('15 Agustus 2026'),
      JSON.stringify(itemA));
    cek('Agenda: hari kerja biasa 19 Agu tidak geser',
      !!itemE && itemE.tanggal === '2026-08-19' && !itemE.digeser, JSON.stringify(itemE));
    cek('Agenda: klien sudah tercatat Hadir 15 Agu tidak diingatkan lagi bulan itu',
      !wajAgu.some(x => x.klien_nama === 'Klien Uji 223 Tercatat15'),
      JSON.stringify(wajAgu.map(x => x.klien_nama)));

    const semuaAgu = (await api(sv.base, admin.cookie, 'GET',
      '/api/jadwal-semua?dari=2026-08-01&sampai=2026-08-31&jenis=Wajib%20Lapor')).json || [];
    const turA = semuaAgu.find(x => Number(x.klien_id) === Number(kA) && x.turunan);
    const manD = semuaAgu.find(x => Number(x.klien_id) === Number(kD));
    cek('Pembimbingan: turunan 18 Agu (asli 15 Agu) + keterangan geseran',
      !!turA && turA.tanggal === '2026-08-18' && turA.tanggal_asli === '2026-08-15'
      && turA.keterangan.includes('digeser ke hari kerja berikutnya'), JSON.stringify(turA));
    cek('Pembimbingan: tercatat Hadir Sabtu 15 Agu tidak diubah/digeser, tanpa turunan dobel',
      !!manD && manD.tanggal === '2026-08-15' && manD.status === 'Hadir' && !manD.turunan
      && !semuaAgu.some(x => Number(x.klien_id) === Number(kD) && x.turunan),
      JSON.stringify(manD));

    const profilC = (await api(sv.base, admin.cookie, 'GET', '/api/klien/' + kC)).json || {};
    const jadC = profilC.jadwal || [];
    cek('Profil 360: turunan hanya hari kerja, tercatat 28 Des apa adanya',
      jadC.filter(j => j.turunan).every(j => hariKerja(j.tanggal))
      && jadC.some(j => j.tanggal === '2026-12-28' && j.status === 'Hadir' && !j.turunan)
      && !jadC.some(j => j.turunan && j.tanggal === '2026-12-24'),
      JSON.stringify(jadC.map(j => [j.tanggal, j.status, j.turunan])));
    const dash = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json || {};
    cek('Beranda: Jadwal hari ini turunan hanya hari kerja (sumber sama)',
      Array.isArray(dash.jadwalHariIni)
      && dash.jadwalHariIni.filter(j => j.turunan).every(j => hariKerja(j.tanggal)),
      JSON.stringify((dash.jadwalHariIni || []).map(j => [j.tanggal, j.turunan])));

    const berikutC = (await api(sv.base, admin.cookie, 'GET',
      `/api/klien/${kC}/wajib-lapor-berikutnya`)).json || {};
    cek('wajib lapor berikutnya: hari kerja, tercatat Des menutup kejadian Des (bukan diulang)',
      !!berikutC.tanggal && hariKerja(berikutC.tanggal)
      && !(berikutC.tanggal_asli || '').startsWith('2026-12'),
      JSON.stringify(berikutC));

    const kartuC = await api(sv.base, pk.cookie, 'GET',
      `/api/klien/${kC}/dokumen-pembimbingan?jenis=kartu`);
    cek('Kartu cetak: aturan geser tertulis + baris tercatat 28 Des + tautan asli 24 Des',
      kartuC.ok && kartuC.teks.includes('digeser ke hari kerja berikutnya')
      && kartuC.teks.includes('28 Desember 2026') && kartuC.teks.includes('Hadir geseran uji 223')
      && kartuC.teks.includes('jadwal turunan 24 Desember 2026'),
      kartuC.teks.slice(0, 300));
    const oriC = await api(sv.base, pk.cookie, 'GET',
      `/api/klien/${kC}/dokumen-pembimbingan?jenis=orientasi`);
    cek('Orientasi cetak: aturan geser tertulis pada Jadwal Wajib Lapor',
      oriC.ok && oriC.teks.includes('Jadwal Wajib Lapor')
      && oriC.teks.includes('digeser ke hari kerja berikutnya'), oriC.teks.slice(0, 200));

    console.log('== Catat hasil lintas bulan + dobel manual ==');
    const dobelGeser = await api(sv.base, admin.cookie, 'POST', '/api/jadwal',
      { klien_id: kB, jenis: 'Wajib Lapor', tanggal: '2026-06-02', status: 'Terjadwal' });
    cek('manual Terjadwal pada tanggal geseran 2 Jun ditolak (sudah terjadwal otomatis)',
      dobelGeser.status === 400 && dobelGeser.json.error.includes('2026-06-02'),
      dobelGeser.teks.slice(0, 200));
    const catat = await api(sv.base, admin.cookie, 'POST', '/api/jadwal',
      { klien_id: kB, jenis: 'Wajib Lapor', tanggal: '2026-06-02', tanggal_turunan: '2026-06-02', status: 'Hadir' });
    cek('catat Hadir tanggal geseran: tautan tersimpan tanggal asli 31 Mei, tanggal hasil 2 Jun',
      catat.ok && catat.json.tanggal === '2026-06-02'
      && catat.json.tanggal_asli === '2026-05-31' && catat.json.digeser === 1,
      catat.teks.slice(0, 200));
    const agendaJun = (await api(sv.base, admin.cookie, 'GET',
      '/api/agenda?dari=2026-06-01&sampai=2026-06-30')).json || [];
    const wajJunB = agendaJun.filter(x => x.jenis === 'Wajib Lapor Bulanan'
      && x.klien_nama === 'Klien Uji 223 Jangkar31');
    // v2.24 menggantikan ekspektasi lama: sesudah Hadir 2 Jun
    // tercatat, berikutnya berantai dari tanggal itu (2 Jul),
    // bukan kejadian jangkar lama 30 Jun.
    const agendaJul = (await api(sv.base, admin.cookie, 'GET',
      '/api/agenda?dari=2026-07-01&sampai=2026-07-31')).json || [];
    const wajJulB = agendaJul.filter(x => x.jenis === 'Wajib Lapor Bulanan'
      && x.klien_nama === 'Klien Uji 223 Jangkar31');
    cek('Agenda sesudah tercatat (v2.24): Juni kosong, berikutnya 2 Jul dari Hadir terakhir',
      wajJunB.length === 0 && wajJulB.length === 1 && wajJulB[0].tanggal === '2026-07-02',
      JSON.stringify({ wajJunB, wajJulB }));
    const catatLagi = await api(sv.base, admin.cookie, 'POST', '/api/jadwal',
      { klien_id: kB, jenis: 'Wajib Lapor', tanggal: '2026-06-02', status: 'Hadir' });
    cek('catat lagi tanggal geseran yang sama tanpa tautan ditolak dobel (bulan asli)',
      catatLagi.status === 400, catatLagi.teks.slice(0, 200));
    const dobelJun = await api(sv.base, admin.cookie, 'POST', '/api/jadwal',
      { klien_id: kB, jenis: 'Wajib Lapor', tanggal: '2026-06-30', status: 'Terjadwal' });
    cek('manual Terjadwal 30 Jun ditolak dobel (sudah Hadir bulan itu, v2.24)',
      dobelJun.status === 400 && dobelJun.json.error.includes('sudah ada'),
      dobelJun.teks.slice(0, 200));
    const catatJun = await api(sv.base, admin.cookie, 'POST', '/api/jadwal',
      { klien_id: kB, jenis: 'Wajib Lapor', tanggal: '2026-06-20', status: 'Hadir' });
    cek('hasil kedua bulan aktual yang sama ditolak dobel (v2.24)',
      catatJun.status === 400, catatJun.teks.slice(0, 200));

    const db2 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'), { readOnly: true });
    const barisB = db2.prepare(
      `SELECT tanggal, status, tanggal_wajib_lapor_turunan FROM jadwal
       WHERE klien_id=? AND jenis='Wajib Lapor' ORDER BY tanggal`).all(kB);
    const barisD = db2.prepare(
      `SELECT tanggal, status, tanggal_wajib_lapor_turunan FROM jadwal
       WHERE klien_id=? AND jenis='Wajib Lapor'`).all(kD);
    db2.close();
    cek('DB: hasil lintas bulan tersimpan apa adanya + tautan asli; tercatat lama utuh',
      JSON.stringify(barisB) === JSON.stringify([
        { tanggal: '2026-06-02', status: 'Hadir', tanggal_wajib_lapor_turunan: '2026-05-31' }])
      && JSON.stringify(barisD) === JSON.stringify([
        { tanggal: '2026-08-15', status: 'Hadir', tanggal_wajib_lapor_turunan: '2026-08-15' }]),
      JSON.stringify({ barisB, barisD }));
  } finally {
    await sv.berhenti();
    rmSync(dir, { recursive: true, force: true });
  }
}

console.log(`\nHasil v2.23: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
