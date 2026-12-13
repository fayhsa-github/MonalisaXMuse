// Uji v1.36 — Nomor register klien standar registrasi resmi
// (keputusan Fayhsa 13 Des 2026): NNNN/KODE/BULAN_ROMAWI/TAHUN,
// urutan SATU gabungan semua kategori per tahun registrasi, reset
// tiap tahun; DW dewasa, AN anak, AB anak di bawah 12 tahun.
// Generator hanya untuk registrasi baru tanpa nomor (wizard + tambah
// klien, POST /api/klien); impor CSV menghormati nomor dari file dan
// baris tanpa nomor tetap REG-; klien lama tidak diubah. Nomor resmi
// BUKAN penanda pembimbingan (aturan noreg v1.25/v1.28 membaca
// no_register_lama) — klien Litmas-saja bernomor resmi tetap Belum
// aktif/Layanan Litmas saja, angka dashboard tidak berubah.
// Jalankan dari root salinan uji:  node tools/test-v136.mjs
// Server uji di sandbox sementara dengan salinan DB terintegrasi
// (../monalisa-hp-test-v2/monalisa-terintegrasi.db) — DB utama tidak
// disentuh, token pengingat dihapus di sandbox supaya tidak ada
// WhatsApp sungguhan terkirim. Keluar 0 bila semua lulus.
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
const fonnteSrc = readFileSync('lib/fonnte.js', 'utf8');

console.log('== Sintaks ==');
cek('node --check server.js', nodeCheck('server.js'));
cek('node --check public/app.js', nodeCheck('public/app.js'));
cek('node --check lib/fonnte.js', nodeCheck('lib/fonnte.js'));

// ---------- Unit: format + kode kategori (fungsi asli diekstrak) ----------
console.log('== Unit: contoh pedoman persis + aturan kode AB/AN/DW ==');
{
  const blokUsia = srv.slice(srv.indexOf('function hitungUsia'), srv.indexOf('function kodeBuku'));
  const blok = srv.slice(srv.indexOf('const BULAN_ROMAWI'), srv.indexOf('// Urutan resmi terbesar'));
  const parseTglISO = (s) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
    return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
  };
  const hariIniLocal = () => '2026-12-13';
  const f = new Function('parseTglISO', 'hariIniLocal',
    blokUsia + blok + '; return { formatNomorRegisterResmi, kodeRegisterResmi, nomorRegisterResmi };'
  )(parseTglISO, hariIniLocal);
  cek('contoh pedoman 0001/AN/II/2025', f.formatNomorRegisterResmi(1, 'AN', '2025-02-10') === '0001/AN/II/2025');
  cek('contoh pedoman 0002/AB/I/2026', f.formatNomorRegisterResmi(2, 'AB', '2026-01-10') === '0002/AB/I/2026');
  cek('contoh pedoman 0003/DW/IX/2027', f.formatNomorRegisterResmi(3, 'DW', '2027-09-10') === '0003/DW/IX/2027');
  cek('bulan romawi Desember = XII, urutan 4 digit', f.formatNomorRegisterResmi(42, 'DW', '2026-12-13') === '0042/DW/XII/2026');
  cek('Dewasa -> DW (apa pun tgl lahir/program)',
    f.kodeRegisterResmi('Dewasa', '1990-01-01', 'PB', '2026-12-13') === 'DW'
    && f.kodeRegisterResmi('Dewasa', null, 'ANAK_DI_BAWAH_12', '2026-12-13') === 'DW');
  cek('Anak usia 8 thn dari tgl lahir -> AB',
    f.kodeRegisterResmi('Anak', '2018-06-01', 'DIVERSI', '2026-12-13') === 'AB');
  cek('Anak tepat 12 thn saat registrasi -> AN (bukan di bawah 12)',
    f.kodeRegisterResmi('Anak', '2014-12-13', 'DIVERSI', '2026-12-13') === 'AN'
    && f.kodeRegisterResmi('Anak', '2014-12-14', 'DIVERSI', '2026-12-13') === 'AB');
  cek('Anak usia 14 thn -> AN walau program ANAK_DI_BAWAH_12 (tgl lahir konkret menang)',
    f.kodeRegisterResmi('Anak', '2012-06-01', 'ANAK_DI_BAWAH_12', '2026-12-13') === 'AN');
  cek('Anak tgl lahir kosong + program ANAK_DI_BAWAH_12 -> AB',
    f.kodeRegisterResmi('Anak', null, 'ANAK_DI_BAWAH_12', '2026-12-13') === 'AB');
  cek('Anak tgl lahir kosong tanpa penanda -> AN (tidak menebak AB)',
    f.kodeRegisterResmi('Anak', null, 'DIVERSI', '2026-12-13') === 'AN'
    && f.kodeRegisterResmi('Anak', '', null, '2026-12-13') === 'AN');
  cek('pola resmi dikenali; REG-/PB.D bukan pola resmi',
    !!f.nomorRegisterResmi('0001/DW/XII/2026') && !f.nomorRegisterResmi('REG-2026-123456')
    && !f.nomorRegisterResmi('PB.D/16/XI/2026-501'));
}

console.log('== Statis: titik pakai generator + tampilan ==');
cek('generator hanya di POST /api/klien (impor/perbaikan tetap nomor file/REG-)',
  (srv.match(/terbitkanNomorRegisterResmi\(/g) || []).length === 2
  && srv.includes("noReg = `REG-${tahun}-") && srv.includes('nomor_register_urut'));
cek('penghitung per tahun + lanjut sesudah nomor resmi terbesar di data',
  srv.includes('CREATE TABLE IF NOT EXISTS nomor_register_urut')
  && srv.includes('urutTerbesarNomorResmi') && srv.includes('ON CONFLICT(tahun)'));
cek('nomor resmi disimpan di no_registrasi, no_register_lama tidak ditulis generator',
  !/no_register_lama\s*=\s*terbitkan/.test(srv) && srv.includes('nilai.no_registrasi = terbitkanNomorRegisterResmi'));
cek('aturan noreg v1.25/v1.28 tetap membaca no_register_lama saja',
  srv.includes("KODE_NOREG_PEMBIMBINGAN = ['PB', 'CB', 'CMB', 'ASS', 'PIB', 'PINDAH']")
  && !srv.includes('terdaftarPembimbinganSQL(k) { return `(${k}.no_registrasi'));
cek('WhatsApp + sprint menampilkan nomor resmi klien bila ada',
  fonnteSrc.includes("'No. Register Klien', d.noRegisterKlien")
  && srv.includes('noRegisterKlien:') && srv.includes('(No. Register Klien:'));
cek('toast wizard + tambah klien menampilkan nomor register hasil',
  (app.match(/No\. Register ' \+ d\.no_registrasi/g) || []).length === 2);
cek('tanpa detail internal / hardcode wilayah di teks baru v1.36',
  !srv.slice(srv.indexOf('// ---------- Nomor register resmi v1.36'),
    srv.indexOf('// Tambah n hari KALENDER')).match(/SQLite|server\.js|Jakarta Barat/));

// ---------- Sandbox DB terintegrasi ----------
const dbSumber = path.join(akar, '..', 'monalisa-hp-test-v2', 'monalisa-terintegrasi.db');
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v136-'));
  cpSync(path.join(akar, 'server.js'), path.join(dir, 'server.js'));
  cpSync(path.join(akar, 'hari-libur-skb-2026-2027.json'), path.join(dir, 'hari-libur-skb-2026-2027.json'));
  cpSync(path.join(akar, 'lib'), path.join(dir, 'lib'), { recursive: true });
  cpSync(path.join(akar, 'db'), path.join(dir, 'db'), { recursive: true });
  cpSync(path.join(akar, 'public'), path.join(dir, 'public'), { recursive: true });
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  cpSync(dbSumber, path.join(dir, 'data', 'monalisa.db'));
  return dir;
}
let portBerikut = 32136 + Math.floor(Math.random() * 400);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v136', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.FONNTE_MOCK_MODE; delete env.FONNTE_SAPU_SEKARANG;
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
async function login(base, username, password) {
  const r = await fetch(base + '/api/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const cookie = (r.headers.get('set-cookie') || '').split(';')[0];
  return { ok: r.ok, status: r.status, cookie, body: await r.json().catch(() => ({})) };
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

if (!existsSync(dbSumber)) {
  console.log('  SKIP DB terintegrasi tidak ditemukan — uji sandbox dilewati');
} else {
  const sandbox = buatSandbox();
  try {
    const { DatabaseSync } = require('node:sqlite');
    const dbPath = path.join(sandbox, 'data', 'monalisa.db');
    {
      const db = new DatabaseSync(dbPath);
      const adaPengaturan = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='pengaturan'").get();
      if (adaPengaturan) db.prepare("DELETE FROM pengaturan WHERE kunci='fonnte_token'").run();
      db.close();
    }
    const sv = await jalankanServer(sandbox);
    try {
      const admin = await login(sv.base, 'admin', 'admin123');
      const kasubsi = await login(sv.base, 'kasubsi_reg', 'reg123');
      cek('login Admin TU + Kasubsi Registrasi', admin.ok && kasubsi.ok,
        `admin=${admin.status} kasubsi=${kasubsi.status}`);
      const reg = kasubsi.cookie;

      const dashAwal = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json;
      console.log(`  .. dashboard sebelum: total=${dashAwal.totalKlien} aktif=${dashAwal.klienAktif} berakhir=${dashAwal.klienBerakhir} (bebas murni=${dashAwal.klienBebasMurni}) belumAktif=${dashAwal.klienBelumAktif} litmasSaja=${dashAwal.klienLitmasSaja}`);

      const buat = (body) => api(sv.base, reg, 'POST', '/api/klien', body);
      // Urutan gabungan 2026: DW -> AB -> AN -> AN (tanpa tgl lahir) -> AB (program)
      const k1 = await buat({ nama: 'Uji V136 Dewasa PB', kategori: 'Dewasa', jenis_program: 'PB', tgl_lahir: '1990-05-01', tgl_daftar: '2026-12-13' });
      cek('registrasi dewasa pertama 2026 -> 0001/DW/XII/2026',
        k1.ok && k1.json.no_registrasi === '0001/DW/XII/2026', JSON.stringify(k1.json));
      const k2 = await buat({ nama: 'Uji V136 Anak AB', kategori: 'Anak', jenis_program: 'DIVERSI', tgl_lahir: '2018-06-01', tgl_daftar: '2026-12-13' });
      cek('anak 8 thn -> 0002/AB/XII/2026 (urutan gabungan lanjut, bukan per kategori)',
        k2.ok && k2.json.no_registrasi === '0002/AB/XII/2026', JSON.stringify(k2.json));
      const k3 = await buat({ nama: 'Uji V136 Anak AN', kategori: 'Anak', jenis_program: 'DIVERSI', tgl_lahir: '2012-06-01', tgl_daftar: '2026-12-13' });
      cek('anak 14 thn -> 0003/AN/XII/2026', k3.ok && k3.json.no_registrasi === '0003/AN/XII/2026', JSON.stringify(k3.json));
      const k4 = await buat({ nama: 'Uji V136 Anak Tanpa Lahir', kategori: 'Anak', jenis_program: 'DIVERSI', tgl_daftar: '2026-12-13' });
      cek('anak tgl lahir kosong -> 0004/AN/XII/2026 (tidak menebak AB)',
        k4.ok && k4.json.no_registrasi === '0004/AN/XII/2026', JSON.stringify(k4.json));
      const k5 = await buat({ nama: 'Uji V136 Anak Bawah12', kategori: 'Anak', jenis_program: 'ANAK_DI_BAWAH_12', tgl_daftar: '2026-12-13' });
      cek('anak program ANAK_DI_BAWAH_12 tanpa tgl lahir -> 0005/AB/XII/2026 + buku ANAK_LT12',
        k5.ok && k5.json.no_registrasi === '0005/AB/XII/2026' && k5.json.kode_buku === 'ANAK_LT12', JSON.stringify(k5.json));

      // Reset tahun: 2027 mulai 0001 lagi, bulan romawi mengikuti tgl_daftar
      const k6 = await buat({ nama: 'Uji V136 Dewasa 2027', kategori: 'Dewasa', jenis_program: 'PB', tgl_lahir: '1991-01-01', tgl_daftar: '2027-01-05' });
      cek('registrasi 2027 -> 0001/DW/I/2027 (reset tahun baru)',
        k6.ok && k6.json.no_registrasi === '0001/DW/I/2027', JSON.stringify(k6.json));
      const k7 = await buat({ nama: 'Uji V136 Anak 2027', kategori: 'Anak', jenis_program: 'DIVERSI', tgl_lahir: '2016-01-01', tgl_daftar: '2027-02-01' });
      cek('anak 11 thn Feb 2027 -> 0002/AB/II/2027 (gabungan 2027 lanjut)',
        k7.ok && k7.json.no_registrasi === '0002/AB/II/2027', JSON.stringify(k7.json));

      // Anti-duplikat: 4 registrasi bersamaan -> urutan 0006..0009 semua beda
      const paralel = await Promise.all([1, 2, 3, 4].map(i =>
        buat({ nama: `Uji V136 Paralel ${i}`, kategori: 'Dewasa', jenis_program: 'PB', tgl_daftar: '2026-12-13' })));
      const nomorParalel = paralel.map(r => r.json && r.json.no_registrasi).sort();
      cek('4 registrasi bersamaan -> 0006..0009/DW/XII/2026 tanpa duplikat',
        JSON.stringify(nomorParalel) === JSON.stringify(
          ['0006/DW/XII/2026', '0007/DW/XII/2026', '0008/DW/XII/2026', '0009/DW/XII/2026']),
        nomorParalel.join(','));

      // Arsip nomor terbesar lalu nomor manual: urutan tidak mundur/dipakai ulang
      const id0009 = paralel.find(r => r.json.no_registrasi === '0009/DW/XII/2026').json.id;
      const arsip = await api(sv.base, admin.cookie, 'POST', `/api/arsip/klien/${id0009}`, { alasan: 'uji v136' });
      cek('arsip klien 0009 oleh Admin TU', arsip.ok, JSON.stringify(arsip.json));
      const kManual = await buat({ nama: 'Uji V136 Nomor Manual', kategori: 'Dewasa', jenis_program: 'PB', tgl_daftar: '2026-12-13', no_registrasi: '0010/DW/XII/2026' });
      cek('nomor kiriman petugas dihormati apa adanya (0010/DW/XII/2026)',
        kManual.ok && kManual.json.no_registrasi === '0010/DW/XII/2026', JSON.stringify(kManual.json));
      const kSesudah = await buat({ nama: 'Uji V136 Sesudah Manual', kategori: 'Dewasa', jenis_program: 'PB', tgl_daftar: '2026-12-13' });
      cek('generator lanjut sesudah nomor terbesar (0011, bukan memakai ulang 0009 terarsip)',
        kSesudah.ok && kSesudah.json.no_registrasi === '0011/DW/XII/2026', JSON.stringify(kSesudah.json));

      // Status: klien Litmas PB bernomor resmi BUKAN Aktif (belum ada dasar hukum)
      const lit = await api(sv.base, reg, 'POST', '/api/litmas',
        { klien_id: k1.json.id, jenis_litmas: 'PB', no_permintaan: 'UJI-V136-LITMAS-1', tgl_permintaan: '2026-12-13' });
      cek('Litmas PB dibuat untuk klien bernomor resmi', lit.ok, JSON.stringify(lit.json));
      const profil1 = (await api(sv.base, reg, 'GET', `/api/klien/${k1.json.id}`)).json;
      cek('Profil 360: nomor resmi tampil, keaktifan belum_aktif (bukan Aktif)',
        profil1.no_registrasi === '0001/DW/XII/2026' && !profil1.no_register_lama
        && profil1.keaktifan === 'belum_aktif',
        `no=${profil1.no_registrasi} lama=${profil1.no_register_lama} keaktifan=${profil1.keaktifan}`);

      // Pencarian nomor resmi ketemu (Daftar Klien + saran nama)
      const cari = await api(sv.base, reg, 'GET', '/api/klien?q=' + encodeURIComponent('0001/DW/XII/2026'));
      const rowsCari = Array.isArray(cari.json) ? cari.json : (cari.json.rows || []);
      cek('pencarian "0001/DW/XII/2026" menemukan kliennya',
        rowsCari.some(r => r.id === k1.json.id), `rows=${rowsCari.length}`);
      // Admin TU: klien Anak di luar scope seksi Kasubsi Registrasi.
      const cariSebagian = await api(sv.base, admin.cookie, 'GET', '/api/klien?q=' + encodeURIComponent('0002/AB'));
      const rowsSebagian = Array.isArray(cariSebagian.json) ? cariSebagian.json : (cariSebagian.json.rows || []);
      cek('pencarian sebagian "0002/AB" menemukan klien AB',
        rowsSebagian.some(r => r.id === k2.json.id), `rows=${rowsSebagian.length}`);

      // Angka Aktif/Berakhir sesudah semua registrasi bernomor resmi
      // (sebelum impor): tidak berubah — nomor resmi bukan penanda
      // pembimbingan. Total +12 (5 + 2 + 3 paralel + manual + sesudah;
      // 0009 terarsip tidak dihitung).
      const dashTengah = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json;
      cek('angka Aktif + Berakhir tidak berubah oleh klien bernomor resmi',
        dashTengah.klienAktif === dashAwal.klienAktif
        && dashTengah.klienBerakhir === dashAwal.klienBerakhir
        && dashTengah.totalKlien === dashAwal.totalKlien + 12,
        `aktif ${dashAwal.klienAktif}->${dashTengah.klienAktif} berakhir ${dashAwal.klienBerakhir}->${dashTengah.klienBerakhir} total ${dashAwal.totalKlien}->${dashTengah.totalKlien}`);

      // Impor CSV: nomor dari file dihormati; tanpa nomor tetap REG- (bukan resmi)
      const csv = [
        'nama,nik,kategori,jenis_program,tgl_lahir,no_registrasi,no_register_lama',
        'Uji V136 Impor Bernomor,3201360000000001,Dewasa,PB,1990-01-01,UJI-IMPOR-136-1,PB.D/777/XII/2026',
        'Uji V136 Impor Tanpa Nomor,3201360000000002,Dewasa,PB,1990-01-01,,',
      ].join('\n');
      const form = new FormData();
      form.append('file', new Blob([csv], { type: 'text/csv' }), 'uji-v136.csv');
      const rImpor = await fetch(sv.base + '/api/import/klien', {
        method: 'POST', headers: { Cookie: reg }, body: form,
      });
      const jImpor = await rImpor.json().catch(() => ({}));
      cek('impor CSV 2 baris diterima', rImpor.ok && (jImpor.imported === 2 || jImpor.berhasil === 2 || jImpor.inserted === 2),
        JSON.stringify(jImpor).slice(0, 300));
      const cariImpor = await api(sv.base, reg, 'GET', '/api/klien?q=' + encodeURIComponent('UJI-IMPOR-136-1'));
      const rowsImpor = Array.isArray(cariImpor.json) ? cariImpor.json : (cariImpor.json.rows || []);
      cek('impor menghormati nomor dari file + no_register_lama utuh',
        rowsImpor.length === 1 && rowsImpor[0].no_registrasi === 'UJI-IMPOR-136-1'
        && rowsImpor[0].no_register_lama === 'PB.D/777/XII/2026',
        JSON.stringify(rowsImpor.map(r => [r.no_registrasi, r.no_register_lama])));
      const cariTanpa = await api(sv.base, reg, 'GET', '/api/klien?q=' + encodeURIComponent('Uji V136 Impor Tanpa Nomor'));
      const rowsTanpa = Array.isArray(cariTanpa.json) ? cariTanpa.json : (cariTanpa.json.rows || []);
      cek('impor tanpa nomor tetap REG- (generator resmi tidak membakar urutan untuk data lama)',
        rowsTanpa.length === 1 && /^REG-/.test(rowsTanpa[0].no_registrasi || ''),
        JSON.stringify(rowsTanpa.map(r => r.no_registrasi)));

      // WhatsApp: baris nomor resmi hanya bila ada
      const fonnte = require(path.join(akar, 'lib', 'fonnte.js'));
      const pesanBaru = fonnte.renderPesanPenunjukan({
        namaPk: 'PK Uji', noRegister: 'UJI-V136-LITMAS-1', noRegisterKlien: '0001/DW/XII/2026',
        namaWbp: 'Uji V136 Dewasa PB', jenisLabel: 'PB',
      });
      const pesanLama = fonnte.renderPesanPenunjukan({
        namaPk: 'PK Uji', noRegister: 'UJI-V136-LITMAS-1', namaWbp: 'Klien Lama', jenisLabel: 'PB',
      });
      cek('pengingat WhatsApp memuat No. Register Klien resmi; tanpa nomor resmi format lama utuh',
        pesanBaru.includes('No. Register Klien : 0001/DW/XII/2026')
        && !pesanLama.includes('No. Register Klien'));

      // Dashboard sesudah: aktif/berakhir tidak berubah oleh nomor resmi;
      // total naik persis klien baru tak terarsip (5 + 2 + 3 paralel +
      // manual + sesudah + 2 impor = 14; 0009 terarsip tidak dihitung).
      const dashAkhir = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json;
      console.log(`  .. dashboard sesudah: total=${dashAkhir.totalKlien} aktif=${dashAkhir.klienAktif} berakhir=${dashAkhir.klienBerakhir} (bebas murni=${dashAkhir.klienBebasMurni}) belumAktif=${dashAkhir.klienBelumAktif} litmasSaja=${dashAkhir.klienLitmasSaja}`);
      // Aktif akhir = awal + 1 semata dari baris impor bernomor lama
      // PB.D/... (aturan noreg lama: terdaftar + episode PB Aktif),
      // bukan dari nomor resmi mana pun.
      cek('Aktif akhir hanya +1 dari impor bernomor lama PB.D, bukan dari nomor resmi',
        dashAkhir.klienAktif === dashAwal.klienAktif + 1
        && dashAkhir.klienBerakhir === dashAwal.klienBerakhir,
        `${dashAwal.klienAktif} -> ${dashAkhir.klienAktif}`);
      cek('total naik persis 14 klien baru tak terarsip, rekonsiliasi utuh',
        dashAkhir.totalKlien === dashAwal.totalKlien + 14
        && dashAkhir.klienAktif + dashAkhir.klienBerakhir + dashAkhir.klienBelumAktif + dashAkhir.klienLitmasSaja === dashAkhir.totalKlien,
        `${dashAwal.totalKlien} -> ${dashAkhir.totalKlien}`);
    } finally {
      await sv.berhenti();
    }
  } finally {
    rmSync(sandbox, { recursive: true, force: true });
  }
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
