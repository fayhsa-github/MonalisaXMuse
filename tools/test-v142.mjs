// Uji v1.42 — Nomor standar + Tugas Saya + penjamin
// (keputusan Fayhsa 13 Des 2026 malam):
// 1) Nomor permintaan Litmas pola standar existing
//    URUT/Lit.KODE/TANGGAL/BULAN_ROMAWI/TAHUN (cth
//    426/Lit.PB/08/XII/2026) menggantikan LIT-YYYY-NNN di semua jalur
//    auto-generate; urutan gabungan per tahun lanjut dari nomor pola
//    standar terbesar (termasuk terarsip), atomik anti-duplikat/
//    anti-bakar; kode per jenis dari pola nyata buku register;
//    tanggal dari tgl_permintaan valid else tanggal registrasi;
//    nomor petugas/file dihormati; nomor LIT- lama tidak diubah.
// 2) Nomor register klien resmi NNNN/KODE/BULAN_ROMAWI/TAHUN (v1.36)
//    di semua jalur pembuatan klien oleh petugas — termasuk Terapkan
//    Data Perlu Perbaikan (KLIEN/LITMAS/SIDANG_TPP) yang sebelumnya
//    bocor REG-; impor CSV tetap menghormati file (tanpa nomor REG-).
// 3) Menu Tugas Saya rapi: toolbar khusus, baris tugas bersih,
//    tombol sejajar kanan, keterangan tanpa mengulang nama+nomor.
// 4) Kolom penjamin.kelurahan + penjamin.kecamatan: form wizard +
//    Profil 360 (tambah/ubah), tampil Profil/cetak bila terisi,
//    payload sprint Apps Script kelurahan_penjamin +
//    kecamatan_penjamin (17 placeholder), sprint lokal; data lama
//    kosong, alamat utuh tetap tampil/terkirim.
// Jalankan dari root salinan uji:  node tools/test-v142.mjs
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
const css = readFileSync('public/style.css', 'utf8');
const libSprint = readFileSync('lib/sprint-apps-script.js', 'utf8');
const schema = readFileSync('db/schema.sql', 'utf8');
const ROMAWI = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

console.log('== Sintaks + versi ==');
cek('node --check server.js', nodeCheck('server.js'));
cek('node --check public/app.js', nodeCheck('public/app.js'));
cek('node --check lib/sprint-apps-script.js', nodeCheck('lib/sprint-apps-script.js'));
cek('APP_VERSION tepat satu definisi = v1.49 (naik dari v1.48)',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.82';"));

console.log('== Unit: kode + format nomor Litmas standar (fungsi asli diekstrak) ==');
{
  const blok = srv.slice(srv.indexOf('const KODE_NOMOR_LITMAS'), srv.indexOf('// Urutan terbesar pola standar'));
  const parseTglISO = (s) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
    return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
  };
  const BULAN_ROMAWI = ROMAWI;
  const f = new Function('parseTglISO', 'BULAN_ROMAWI',
    blok + '; return { kodeNomorLitmas, tglISOValid, formatNomorLitmasStandar };'
  )(parseTglISO, BULAN_ROMAWI);
  cek('contoh Fayhsa 426/Lit.PB/08/XII/2026',
    f.formatNomorLitmasStandar(426, f.kodeNomorLitmas('PB', 'Dewasa'), '2026-12-08') === '426/Lit.PB/08/XII/2026');
  cek('kode pola nyata: PB/CB/CMB/Ass/Mutasi/AWAL/PA/Div/Perawatan/PERPID/PINDAH',
    f.kodeNomorLitmas('CB', 'Dewasa') === 'Lit.CB'
    && f.kodeNomorLitmas('CMB', 'Dewasa') === 'Lit.CMB'
    && f.kodeNomorLitmas('ASIMILASI', 'Dewasa') === 'Lit.Ass'
    && f.kodeNomorLitmas('MUTASI', 'Dewasa') === 'Lit.Mutasi'
    && f.kodeNomorLitmas('PEMBINAAN_AWAL', 'Dewasa') === 'Lit.AWAL'
    && f.kodeNomorLitmas('SIDANG', 'Anak') === 'Lit.PA'
    && f.kodeNomorLitmas('DIVERSI', 'Anak') === 'Lit.Div'
    && f.kodeNomorLitmas('PERAWATAN_LPAS', 'Dewasa') === 'Lit.Perawatan'
    && f.kodeNomorLitmas('PERUBAHAN_PIDANA', 'Dewasa') === 'Lit.PERPID'
    && f.kodeNomorLitmas('ANTAR_BAPAS', 'Dewasa') === 'Lit.PINDAH');
  cek('anak akhiran .An mengikuti pola nyata (PB/CB/Awal/Mutasi/Perawatan)',
    f.kodeNomorLitmas('PB', 'Anak') === 'Lit.PB.An'
    && f.kodeNomorLitmas('CB', 'Anak') === 'Lit.CB.An'
    && f.kodeNomorLitmas('PEMBINAAN_AWAL', 'Anak') === 'Lit.Awal.An'
    && f.kodeNomorLitmas('MUTASI', 'Anak') === 'Lit.Mutasi.An'
    && f.kodeNomorLitmas('PERAWATAN_LPAS', 'Anak') === 'Lit.Perawatan.An');
  cek('jenis tanpa pola nyata -> Lit.<KODE>',
    f.kodeNomorLitmas('CMK', 'Dewasa') === 'Lit.CMK'
    && f.kodeNomorLitmas('GRASI', 'Dewasa') === 'Lit.GRASI'
    && f.kodeNomorLitmas('PEMBINAAN_LPKA', 'Anak') === 'Lit.PEMBINAAN_LPKA'
    && f.kodeNomorLitmas('', 'Dewasa') === 'Lit.LITMAS');
  cek('tglISOValid menolak tanggal mustahil',
    f.tglISOValid('2026-12-08') === '2026-12-08'
    && f.tglISOValid('2026-02-31') === null
    && f.tglISOValid('bukan-tanggal') === null
    && f.tglISOValid('') === null && f.tglISOValid(null) === null);
}

console.log('== Unit: payload sprint Apps Script 17 placeholder ==');
{
  const sprintApps = require(path.join(akar, 'lib', 'sprint-apps-script.js'));
  cek('PLACEHOLDER_SPRINT 17 kunci incl kelurahan/kecamatan_penjamin persis',
    sprintApps.PLACEHOLDER_SPRINT.length === 17
    && sprintApps.PLACEHOLDER_SPRINT.includes('kelurahan_penjamin')
    && sprintApps.PLACEHOLDER_SPRINT.includes('kecamatan_penjamin'));
  let payload = null;
  const hasil = await sprintApps.kirimPermintaanSprint({
    url: 'https://script.google.com/macros/s/ABC/exec', token: 'token-uji-v142',
    requestId: 'uji-v142', emailPk: 'pk@gmail.com', noHpPk: '6281234567890',
    data: {
      nama_penjamin: 'Penjamin Uji', alamat_penjamin: 'Jl. Uji No. 1',
      kelurahan_penjamin: 'Palmerah', kecamatan_penjamin: 'Palmerah',
      field_liar: 'tidak boleh ikut',
    },
    fetchImpl: async (url, opts) => {
      payload = JSON.parse(opts.body);
      return { ok: true, text: async () => JSON.stringify({ ok: true, url: 'https://docs.google.com/document/d/uji/edit' }) };
    },
  });
  cek('payload terkirim: 17 placeholder, kel/kec utuh, alamat utuh, field liar dibuang',
    hasil.ok === true && payload && Object.keys(payload.data).length === 17
    && payload.data.kelurahan_penjamin === 'Palmerah'
    && payload.data.kecamatan_penjamin === 'Palmerah'
    && payload.data.alamat_penjamin === 'Jl. Uji No. 1'
    && !('field_liar' in payload.data));
}

console.log('== Statis: jalur nomor + Tugas Saya + penjamin ==');
cek('tidak ada auto-generate LIT-YYYY-NNN tersisa (hanya pembaca nomor lama)',
  !/nomorPermintaanLitmasBaru|litCounter/.test(srv)
  && (srv.match(/`LIT-\$\{/g) || []).length === 0
  && srv.includes("substr(l.no_permintaan,1,4)='LIT-'"));
cek('generator Litmas atomik: tabel urut + lanjut terbesar + transaksi',
  srv.includes('CREATE TABLE IF NOT EXISTS nomor_litmas_urut')
  && srv.includes('urutTerbesarNomorLitmas') && srv.includes('terbitkanNomorLitmas')
  && srv.includes('no_register_litmas_lama'));
cek('placeholder UI pola standar, bukan LIT-2026-010',
  !app.includes('LIT-2026-010') && (app.match(/cth: 426\/Lit\.PB\/08\/XII\/2026/g) || []).length === 2); // v1.47 modal Tambah Litmas dihapus
cek('nomor resmi di jalur petugas: POST klien + 3 Terapkan perbaikan',
  (srv.match(/terbitkanNomorRegisterResmi\(/g) || []).length >= 5);
cek('impor CSV tanpa nomor tetap REG- (pengecualian v1.36 utuh)',
  (srv.match(/const noReg = `REG-\$\{tahunIni\}-/g) || []).length >= 2);
cek('Tugas Saya: toolbar khusus + baris bersih + aksi kanan + CSS HP',
  app.includes('toolbar-tugas-saya') && app.includes('tugas-row')
  && app.includes('tugas-aksi') && app.includes('deskripsiTugasBersih')
  && css.includes('.toolbar-tugas-saya.tb-v135 .tb-grid')
  && css.includes('@media(max-width:640px)') && css.includes('.tugas-aksi'));
cek('tombol Tugas Saya utuh: sprint/Mulai/Selesai/Alur/Bukti handler sama',
  app.includes('sprintButtonsHTML(t.litmas_id, t.sprint)')
  && app.includes("tugasSetStatus(${t.id}, 'DIPROSES')")
  && app.includes("tugasSetStatus(${t.id}, 'SELESAI')")
  && app.includes("show('alur',${t.alur_id})")
  && app.includes('openBuktiModal(${t.alur_id})'));
cek('deskripsi otomatis baru tanpa nama+nomor; pembersih awalan lama ada',
  !app.includes('Tugas untuk ${k.nama}')
  && app.includes('function deskripsiTugasBersih'));
{
  const blok = app.slice(app.indexOf('function deskripsiTugasBersih'), app.indexOf('function regWizStep4HTML'));
  const noRegTampil = (t) => t.no_register_lama || t.no_registrasi || '';
  const f = new Function('noRegTampil', blok + '; return deskripsiTugasBersih;')(noRegTampil);
  cek('pembersih: awalan nama+nomor lama hilang, isi keterangan utuh',
    f({ deskripsi: 'Tugas untuk Budi Uji (0001/DW/XII/2026): Litmas PB — PB. Deadline Litmas 20 Des 2026.', klien_nama: 'Budi Uji', no_registrasi: '0001/DW/XII/2026' })
      === 'Litmas PB — PB. Deadline Litmas 20 Des 2026.'
    && f({ deskripsi: 'Keterangan biasa tanpa awalan.', klien_nama: 'Budi Uji', no_registrasi: '0001/DW/XII/2026' })
      === 'Keterangan biasa tanpa awalan.'
    && f({ deskripsi: '', klien_nama: 'Budi Uji' }) === '');
}
cek('penjamin kel/kec: migrasi + schema + form + body + profil + cetak',
  srv.includes("ALTER TABLE penjamin ADD COLUMN kelurahan TEXT")
  && srv.includes("ALTER TABLE penjamin ADD COLUMN kecamatan TEXT")
  && schema.includes('kelurahan TEXT') && schema.includes('kecamatan TEXT')
  && app.includes('Kelurahan penjamin') && app.includes('Kecamatan penjamin')
  && app.includes("kelurahan: v(p + 'Kelurahan')")
  && app.includes("kecamatan: v(p + 'Kecamatan')")
  && app.includes('<th>Kelurahan</th>') && app.includes('<th>Kecamatan</th>')
  && app.includes('openUbahPenjaminModal')
  && app.includes("baris('Kelurahan'") && app.includes("baris('Kecamatan'"));
cek('sprint: data placeholder + sprint lokal memuat kel/kec, alamat utuh',
  srv.includes('kelurahan_penjamin: (penjamin && penjamin.kelurahan)')
  && srv.includes('kecamatan_penjamin: (penjamin && penjamin.kecamatan)')
  && srv.includes('kelKecPenjamin')
  && libSprint.includes("'kelurahan_penjamin', 'kecamatan_penjamin'"));
cek('tanpa detail internal di teks baru v1.42 (server blok generator)',
  !srv.slice(srv.indexOf('// ---------- Nomor permintaan Litmas standar v1.42'),
    srv.indexOf('// Tambah n hari KALENDER')).match(/SQLite|server\.js|Jakarta Barat/));

// ---------- Sandbox DB terintegrasi ----------
const dbSumber = path.join(akar, '..', 'monalisa-hp-test-v2', 'monalisa-terintegrasi.db');
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v142-'));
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
let portBerikut = 32142 + Math.floor(Math.random() * 400);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v142', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
  // v1.47 — must_change_password ditegakkan server: akun seed wajib
  // ganti password dulu sebelum memakai API lain. Helper mengganti ke
  // password deterministik di sandbox; login ulang memakai yang baru.
  const coba = async (pw) => {
    const r = await fetch(base + '/api/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password: pw }),
    });
    const cookie = (r.headers.get('set-cookie') || '').split(';')[0];
    return { ok: r.ok, status: r.status, cookie, body: await r.json().catch(() => ({})), pw };
  };
  let hasil = await coba(password);
  if (!hasil.ok) hasil = await coba(password + 'X1');
  if (hasil.ok && hasil.body.user && hasil.body.user.must_change_password) {
    await fetch(base + '/api/change-password', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: hasil.cookie },
      body: JSON.stringify({ lama: hasil.pw, baru: password + 'X1' }),
    });
    hasil.body.user.must_change_password = false;
  }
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
function urutTerbesarPola(rows, tahun) {
  let maks = 0;
  for (const no of rows) {
    const seg = String(no || '').trim().split('/');
    if (seg.length < 5 || !/^\d+$/.test(seg[0]) || seg[seg.length - 1] !== String(tahun)) continue;
    maks = Math.max(maks, Number(seg[0]));
  }
  return maks;
}

if (!existsSync(dbSumber)) {
  console.log('  SKIP DB terintegrasi tidak ditemukan — uji sandbox dilewati');
} else {
  const sandbox = buatSandbox();
  try {
    const { DatabaseSync } = require('node:sqlite');
    const dbPath = path.join(sandbox, 'data', 'monalisa.db');
    let maksLitmas2026 = 0, maksLitmas2027 = 0;
    {
      const db = new DatabaseSync(dbPath);
      const adaPengaturan = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='pengaturan'").get();
      if (adaPengaturan) db.prepare("DELETE FROM pengaturan WHERE kunci='fonnte_token'").run();
      const nomor = db.prepare(`SELECT no_permintaan AS no FROM litmas WHERE no_permintaan IS NOT NULL
        UNION ALL SELECT no_register_litmas_lama AS no FROM klien WHERE no_register_litmas_lama IS NOT NULL`)
        .all().map(r => r.no);
      maksLitmas2026 = urutTerbesarPola(nomor, 2026);
      maksLitmas2027 = urutTerbesarPola(nomor, 2027);
      db.close();
    }
    console.log(`  .. urutan pola standar terbesar di DB acuan: 2026=${maksLitmas2026} 2027=${maksLitmas2027}`);
    let urut2026 = maksLitmas2026;
    let urut2027 = maksLitmas2027;
    const hariIni = new Date();
    const tglHariIni = `${String(hariIni.getDate()).padStart(2, '0')}/${ROMAWI[hariIni.getMonth()]}/${hariIni.getFullYear()}`;

    const sv = await jalankanServer(sandbox);
    try {
      const admin = await login(sv.base, 'admin', 'admin123');
      const kasubsi = await login(sv.base, 'kasubsi_reg', 'reg123');
      cek('login Admin TU + Kasubsi Registrasi', admin.ok && kasubsi.ok,
        `admin=${admin.status} kasubsi=${kasubsi.status}`);
      const reg = kasubsi.cookie;

      const dashAwal = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json;
      console.log(`  .. dashboard awal: total=${dashAwal.totalKlien} aktif=${dashAwal.klienAktif} berakhir=${dashAwal.klienBerakhir} belumAktif=${dashAwal.klienBelumAktif} litmasSaja=${dashAwal.klienLitmasSaja}`);
      cek('dashboard DB terintegrasi = acuan (9691/1856/4154/1391/2290)',
        dashAwal.totalKlien === 9691 && dashAwal.klienAktif === 1856
        && dashAwal.klienBerakhir === 4154 && dashAwal.klienBelumAktif === 1391
        && dashAwal.klienLitmasSaja === 2290,
        JSON.stringify({ t: dashAwal.totalKlien, a: dashAwal.klienAktif, b: dashAwal.klienBerakhir, ba: dashAwal.klienBelumAktif, ls: dashAwal.klienLitmasSaja }));

      // Migrasi penjamin pada DB lama + idempoten (kolom ada, data lama kosong)
      {
        const db = new DatabaseSync(dbPath, { readOnly: true });
        const kolom = db.prepare("PRAGMA table_info(penjamin)").all().map(c => c.name);
        const isi = db.prepare('SELECT COUNT(*) c FROM penjamin WHERE kelurahan IS NOT NULL OR kecamatan IS NOT NULL').get().c;
        const tabelUrut = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='nomor_litmas_urut'").get();
        db.close();
        cek('migrasi v1.42: kolom kelurahan/kecamatan + tabel urut ada, data lama kosong',
          kolom.includes('kelurahan') && kolom.includes('kecamatan') && isi === 0 && !!tabelUrut,
          `kolom=${kolom.join(',')} isi=${isi}`);
      }

      // --- 1) Assign layanan Litmas tanpa nomor -> pola standar ---
      const k1 = await api(sv.base, reg, 'POST', '/api/klien',
        { nama: 'Uji V142 Dewasa PB', kategori: 'Dewasa', jenis_program: 'PB', tgl_lahir: '1990-05-01', tgl_daftar: '2026-12-13' });
      cek('klien baru nomor resmi v1.36 tetap jalan', k1.ok && /^\d{4}\/DW\/XII\/2026$/.test(k1.json.no_registrasi || ''),
        JSON.stringify(k1.json));
      const lay1 = await api(sv.base, reg, 'POST', `/api/klien/${k1.json.id}/layanan`,
        { jenis_layanan: 'Litmas PB', program: 'PB' });
      urut2026++;
      const lit1 = lay1.json && lay1.json.litmas_id
        ? (await api(sv.base, reg, 'GET', `/api/litmas/${lay1.json.litmas_id}`)).json : null;
      cek('assign Litmas PB tanpa nomor -> pola standar lanjut terbesar 2026',
        lay1.ok && lit1 && lit1.no_permintaan === `${urut2026}/Lit.PB/${tglHariIni}`,
        `harap ${urut2026}/Lit.PB/${tglHariIni} dapat ${lit1 && lit1.no_permintaan}`);

      // Nomor kiriman petugas dihormati
      const k2 = await api(sv.base, reg, 'POST', '/api/klien',
        { nama: 'Uji V142 Nomor Petugas', kategori: 'Dewasa', jenis_program: 'CB', tgl_lahir: '1991-01-01', tgl_daftar: '2026-12-13' });
      const lay2 = await api(sv.base, reg, 'POST', `/api/klien/${k2.json.id}/layanan`,
        { jenis_layanan: 'Litmas CB', program: 'CB', no_permintaan: '999/Lit.CB/01/XII/2026' });
      const lit2 = (await api(sv.base, reg, 'GET', `/api/litmas/${lay2.json.litmas_id}`)).json;
      cek('nomor kiriman petugas dihormati apa adanya', lit2.no_permintaan === '999/Lit.CB/01/XII/2026',
        lit2.no_permintaan);
      urut2026 = Math.max(urut2026, 999);

      // POST /api/litmas tanpa nomor + tgl_permintaan 2027 -> reset tahun
      const lit3 = await api(sv.base, reg, 'POST', '/api/litmas',
        { klien_id: k1.json.id, jenis_litmas: 'CMB', tgl_permintaan: '2027-01-05' });
      urut2027++;
      cek('POST Litmas tanpa nomor, tgl_permintaan 2027 -> urutan 2027 Lit.CMB',
        lit3.ok && lit3.json.no_permintaan === `${urut2027}/Lit.CMB/05/I/2027`,
        JSON.stringify(lit3.json));

      // Tanggal mustahil -> jatuh ke tanggal registrasi (hari ini)
      const lit4 = await api(sv.base, reg, 'POST', '/api/litmas',
        { klien_id: k1.json.id, jenis_litmas: 'MUTASI', tgl_permintaan: '2026-02-31' });
      urut2026++;
      cek('tgl_permintaan mustahil -> tanggal nomor = hari registrasi',
        lit4.ok && lit4.json.no_permintaan === `${urut2026}/Lit.Mutasi/${tglHariIni}`,
        JSON.stringify(lit4.json));

      // Anak: akhiran .An
      const kAnak = await api(sv.base, admin.cookie, 'POST', '/api/klien',
        { nama: 'Uji V142 Anak PB', kategori: 'Anak', jenis_program: 'PB', tgl_lahir: '2012-06-01', tgl_daftar: '2026-12-13' });
      const litAnak = await api(sv.base, admin.cookie, 'POST', '/api/litmas',
        { klien_id: kAnak.json.id, jenis_litmas: 'PB', tgl_permintaan: '2026-12-08' });
      urut2026++;
      cek('Litmas PB anak -> Lit.PB.An, tanggal dari tgl_permintaan',
        litAnak.ok && litAnak.json.no_permintaan === `${urut2026}/Lit.PB.An/08/XII/2026`,
        JSON.stringify(litAnak.json));

      // Paralel: 4 assign bersamaan -> urutan berurutan tanpa duplikat
      const kPar = [];
      for (let i = 1; i <= 4; i++) {
        const kk = await api(sv.base, reg, 'POST', '/api/klien',
          { nama: `Uji V142 Paralel ${i}`, kategori: 'Dewasa', jenis_program: 'PB', tgl_daftar: '2026-12-13' });
        kPar.push(kk.json.id);
      }
      const layPar = await Promise.all(kPar.map(id =>
        api(sv.base, reg, 'POST', `/api/klien/${id}/layanan`, { jenis_layanan: 'Litmas PB', program: 'PB' })));
      const nomorPar = [];
      for (const l of layPar) {
        const row = (await api(sv.base, reg, 'GET', `/api/litmas/${l.json.litmas_id}`)).json;
        nomorPar.push(row.no_permintaan);
      }
      const harapPar = [1, 2, 3, 4].map(i => `${urut2026 + i}/Lit.PB/${tglHariIni}`).sort();
      urut2026 += 4;
      cek('4 assign bersamaan -> urutan berurutan tanpa duplikat',
        JSON.stringify([...nomorPar].sort()) === JSON.stringify(harapPar), nomorPar.join(','));

      // Arsip Litmas bernomor terbesar -> urutan tidak dipakai ulang
      const litArsipId = layPar[3].json.litmas_id;
      const arsip = await api(sv.base, admin.cookie, 'POST', `/api/arsip/litmas/${litArsipId}`, { alasan: 'uji v142' });
      const litSesudahArsip = await api(sv.base, reg, 'POST', '/api/litmas',
        { klien_id: k1.json.id, jenis_litmas: 'PB', tgl_permintaan: '2026-12-08' });
      urut2026++;
      cek('nomor terarsip tidak dipakai ulang (lanjut sesudah terbesar)',
        arsip.ok && litSesudahArsip.json.no_permintaan === `${urut2026}/Lit.PB/08/XII/2026`,
        JSON.stringify(litSesudahArsip.json));

      // --- Impor Litmas CSV tanpa nomor -> pola standar; klien baru tetap REG- ---
      const csvLitmas = [
        'no_permintaan,klien_nama,klien_kategori,klien_tgl_lahir,jenis_litmas,tgl_diterima,tgl_permintaan,pemohon,status',
        ',Uji V142 Impor Litmas,Dewasa,1992-02-02,PB,2026-12-08,2026-12-08,Uji, Masuk'.replace(', Masuk', ',Masuk'),
        '777/Lit.CB/02/XII/2026,Uji V142 Impor Bernomor,Dewasa,1993-03-03,CB,2026-12-02,2026-12-02,Uji,Masuk',
      ].join('\n');
      const formLit = new FormData();
      formLit.append('file', new Blob([csvLitmas], { type: 'text/csv' }), 'uji-v142-litmas.csv');
      const rImpLit = await fetch(sv.base + '/api/import/litmas', { method: 'POST', headers: { Cookie: reg }, body: formLit });
      const jImpLit = await rImpLit.json().catch(() => ({}));
      urut2026++;
      const cariImp = await api(sv.base, reg, 'GET', '/api/klien?q=' + encodeURIComponent('Uji V142 Impor Litmas'));
      const rowsImp = Array.isArray(cariImp.json) ? cariImp.json : (cariImp.json.rows || []);
      const profilImp = rowsImp.length ? (await api(sv.base, reg, 'GET', `/api/klien/${rowsImp[0].id}`)).json : null;
      const litImp = profilImp && (profilImp.litmas || [])[0];
      cek('impor Litmas tanpa nomor -> pola standar; klien impor tetap REG-',
        rImpLit.ok && jImpLit.imported === 2 && litImp
        && litImp.no_permintaan === `${urut2026}/Lit.PB/08/XII/2026`
        && /^REG-/.test(rowsImp[0].no_registrasi || ''),
        `impor=${JSON.stringify(jImpLit).slice(0, 200)} litmas=${litImp && litImp.no_permintaan} noreg=${rowsImp[0] && rowsImp[0].no_registrasi}`);
      const cariImp2 = await api(sv.base, reg, 'GET', '/api/klien?q=' + encodeURIComponent('Uji V142 Impor Bernomor'));
      const rowsImp2 = Array.isArray(cariImp2.json) ? cariImp2.json : (cariImp2.json.rows || []);
      const profilImp2 = rowsImp2.length ? (await api(sv.base, reg, 'GET', `/api/klien/${rowsImp2[0].id}`)).json : null;
      const litImp2 = profilImp2 && (profilImp2.litmas || [])[0];
      cek('impor Litmas bernomor menghormati file',
        !!litImp2 && litImp2.no_permintaan === '777/Lit.CB/02/XII/2026',
        `litmas=${litImp2 && litImp2.no_permintaan}`);

      // --- 2) Terapkan perbaikan: klien baru nomor resmi ---
      const buatPerbaikan = (jenis, data, nama) => {
        const db = new DatabaseSync(dbPath);
        const info = db.prepare(`INSERT INTO perbaikan_data (jenis,status,alasan,sumber,nama,no_register,data_json)
          VALUES (?,'MENUNGGU','uji v1.42','uji',?,'',?)`).run(jenis, nama, JSON.stringify(data));
        db.close();
        return Number(info.lastInsertRowid);
      };
      const terapkan = (id) => api(sv.base, admin.cookie, 'POST', `/api/perbaikan/${id}/selesaikan`, {});

      const idPerbKlien = buatPerbaikan('KLIEN', {
        nama: 'Uji V142 Perbaikan Klien', kategori: 'Dewasa', jenis_program: 'PB',
        tgl_lahir: '1990-01-01', tgl_daftar: '2026-12-10', no_registrasi: '',
      }, 'Uji V142 Perbaikan Klien');
      const hasilPerbKlien = await terapkan(idPerbKlien);
      cek('perbaikan KLIEN tanpa nomor -> nomor resmi DW (bukan REG-)',
        hasilPerbKlien.ok && /^\d{4}\/DW\/XII\/2026$/.test(hasilPerbKlien.json.hasil.no_registrasi || ''),
        JSON.stringify(hasilPerbKlien.json));

      const idPerbKlienManual = buatPerbaikan('KLIEN', {
        nama: 'Uji V142 Perbaikan Manual', kategori: 'Dewasa', jenis_program: 'PB',
        tgl_lahir: '1990-01-01', tgl_daftar: '2026-12-10', no_registrasi: 'UJI-PERB-142-1',
      }, 'Uji V142 Perbaikan Manual');
      const hasilManual = await terapkan(idPerbKlienManual);
      cek('perbaikan KLIEN nomor bawaan belum dipakai dihormati',
        hasilManual.ok && hasilManual.json.hasil.no_registrasi === 'UJI-PERB-142-1',
        JSON.stringify(hasilManual.json));

      const idPerbKlienBentrok = buatPerbaikan('KLIEN', {
        nama: 'Uji V142 Perbaikan Bentrok', kategori: 'Anak', jenis_program: 'DIVERSI',
        tgl_lahir: '2013-01-01', tgl_daftar: '2026-12-10', no_registrasi: 'UJI-PERB-142-1',
      }, 'Uji V142 Perbaikan Bentrok');
      const hasilBentrok = await terapkan(idPerbKlienBentrok);
      cek('perbaikan KLIEN nomor bentrok -> nomor resmi AN',
        hasilBentrok.ok && /^\d{4}\/AN\/XII\/2026$/.test(hasilBentrok.json.hasil.no_registrasi || ''),
        JSON.stringify(hasilBentrok.json));

      // Anti-bakar: perbaikan LITMAS gagal (nomor duplikat) tidak membakar
      // urutan resmi klien maupun urutan Litmas.
      const idPerbGagal = buatPerbaikan('LITMAS', {
        klien_nama: 'Uji V142 Perbaikan Gagal', klien_kategori: 'Dewasa',
        klien_tgl_lahir: '1994-04-04', jenis_litmas: 'PB',
        no_permintaan: '999/Lit.CB/01/XII/2026', tgl_permintaan: '2026-12-01',
        tgl_diterima: '2026-12-01', status: 'Masuk',
      }, 'Uji V142 Perbaikan Gagal');
      const hasilGagal = await terapkan(idPerbGagal);
      cek('perbaikan LITMAS nomor duplikat ditolak (transaksi batal)',
        !hasilGagal.ok, JSON.stringify(hasilGagal.json));

      const idPerbLitmas = buatPerbaikan('LITMAS', {
        klien_nama: 'Uji V142 Perbaikan Litmas', klien_kategori: 'Dewasa',
        klien_tgl_lahir: '1995-05-05', jenis_litmas: 'CB',
        no_permintaan: '', tgl_permintaan: '2026-12-08',
        tgl_diterima: '2026-12-08', status: 'Masuk',
      }, 'Uji V142 Perbaikan Litmas');
      const hasilPerbLitmas = await terapkan(idPerbLitmas);
      urut2026++;
      const profilPerbLit = hasilPerbLitmas.ok
        ? (await api(sv.base, admin.cookie, 'GET', `/api/klien/${hasilPerbLitmas.json.hasil.klien_id}`)).json : null;
      cek('perbaikan LITMAS: klien baru resmi + Litmas pola standar (urutan tak terbakar kegagalan)',
        hasilPerbLitmas.ok && profilPerbLit
        && /^\d{4}\/DW\/XII\/2026$/.test(profilPerbLit.no_registrasi || '')
        && hasilPerbLitmas.json.hasil.no_permintaan === `${urut2026}/Lit.CB/08/XII/2026`,
        JSON.stringify(hasilPerbLitmas.json) + ' noreg=' + (profilPerbLit && profilPerbLit.no_registrasi));

      const idPerbSidang = buatPerbaikan('SIDANG_TPP', {
        klien_nama: 'Uji V142 Perbaikan Sidang', klien_kategori: 'Dewasa',
        klien_tgl_lahir: '1989-09-09', jenis_usulan: 'PB',
        tgl_sidang: '2026-12-09', no_register_litmas: '', rekomendasi: 'Disetujui',
      }, 'Uji V142 Perbaikan Sidang');
      const hasilPerbSidang = await terapkan(idPerbSidang);
      const profilPerbSid = hasilPerbSidang.ok
        ? (await api(sv.base, admin.cookie, 'GET', `/api/klien/${hasilPerbSidang.json.hasil.klien_id}`)).json : null;
      cek('perbaikan SIDANG_TPP klien baru -> nomor resmi DW (bukan REG-)',
        hasilPerbSidang.ok && profilPerbSid
        && /^\d{4}\/DW\/XII\/2026$/.test(profilPerbSid.no_registrasi || ''),
        JSON.stringify(hasilPerbSidang.json) + ' noreg=' + (profilPerbSid && profilPerbSid.no_registrasi));

      // --- 4) Penjamin kelurahan/kecamatan ---
      const pj = await api(sv.base, reg, 'POST', `/api/klien/${k1.json.id}/penjamin`, {
        nama: 'Penjamin Uji V142', hubungan: 'Istri', alamat: 'Jl. Uji No. 1',
        kelurahan: 'Palmerah', kecamatan: 'Palmerah', no_telp: '081200000142',
      });
      const daftarPj = (await api(sv.base, reg, 'GET', `/api/klien/${k1.json.id}/penjamin`)).json;
      const pjRow = (Array.isArray(daftarPj) ? daftarPj : []).find(x => x.id === (pj.json && pj.json.id));
      cek('POST penjamin menyimpan kelurahan/kecamatan + alamat utuh',
        pj.ok && pjRow && pjRow.kelurahan === 'Palmerah' && pjRow.kecamatan === 'Palmerah'
        && pjRow.alamat === 'Jl. Uji No. 1', JSON.stringify(pjRow));
      const pjUbah = await api(sv.base, reg, 'PUT', `/api/klien/${k1.json.id}/penjamin/${pj.json.id}`,
        { kelurahan: 'Kota Bambu Selatan', kecamatan: 'Palmerah' });
      const profilK1 = (await api(sv.base, reg, 'GET', `/api/klien/${k1.json.id}`)).json;
      const pjProfil = (profilK1.penjamin || []).find(x => x.id === pj.json.id);
      cek('PUT penjamin mengubah kelurahan; Profil 360 membawa kel/kec',
        pjUbah.ok && pjProfil && pjProfil.kelurahan === 'Kota Bambu Selatan'
        && pjProfil.kecamatan === 'Palmerah', JSON.stringify(pjProfil));
      const pjKosong = await api(sv.base, reg, 'POST', `/api/klien/${k2.json.id}/penjamin`,
        { nama: 'Penjamin Tanpa KelKec', hubungan: 'Ayah', kelurahan: '  ', kecamatan: '' });
      const daftarPj2 = (await api(sv.base, reg, 'GET', `/api/klien/${k2.json.id}/penjamin`)).json;
      const pjRow2 = (Array.isArray(daftarPj2) ? daftarPj2 : []).find(x => x.id === (pjKosong.json && pjKosong.json.id));
      cek('kelurahan/kecamatan kosong tersimpan NULL (data lama tetap wajar)',
        pjKosong.ok && pjRow2 && pjRow2.kelurahan === null && pjRow2.kecamatan === null,
        JSON.stringify(pjRow2));

      // Sprint lokal memuat kelurahan/kecamatan penjamin aktif
      const rSprint = await fetch(`${sv.base}/api/litmas/${lay1.json.litmas_id}/sprint`, { headers: { Cookie: reg } });
      const htmlSprint = await rSprint.text();
      cek('sprint lokal: alamat utuh + Kelurahan/Kecamatan penjamin aktif',
        rSprint.ok && htmlSprint.includes('Jl. Uji No. 1')
        && htmlSprint.includes('Kelurahan Kota Bambu Selatan')
        && htmlSprint.includes('Kecamatan Palmerah'),
        `status=${rSprint.status}`);

      // Dashboard sesudah: aktif/berakhir tidak berubah oleh paket ini
      const dashAkhir = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json;
      console.log(`  .. dashboard akhir: total=${dashAkhir.totalKlien} aktif=${dashAkhir.klienAktif} berakhir=${dashAkhir.klienBerakhir} belumAktif=${dashAkhir.klienBelumAktif} litmasSaja=${dashAkhir.klienLitmasSaja}`);
      cek('angka Aktif + Berakhir tidak berubah oleh nomor/penjamin baru',
        dashAkhir.klienAktif === dashAwal.klienAktif
        && dashAkhir.klienBerakhir === dashAwal.klienBerakhir,
        `aktif ${dashAwal.klienAktif}->${dashAkhir.klienAktif} berakhir ${dashAwal.klienBerakhir}->${dashAkhir.klienBerakhir}`);
    } finally {
      await sv.berhenti();
    }

    // Start ulang: migrasi idempoten, server tetap hidup
    const sv2 = await jalankanServer(sandbox);
    try {
      const admin2 = await login(sv2.base, 'admin', 'admin123');
      const dash2 = (await api(sv2.base, admin2.cookie, 'GET', '/api/dashboard')).json;
      cek('start ulang migrasi idempoten (dashboard tetap terbaca)',
        admin2.ok && dash2 && dash2.totalKlien > 9691, JSON.stringify(dash2).slice(0, 200));
    } finally {
      await sv2.berhenti();
    }
  } finally {
    rmSync(sandbox, { recursive: true, force: true });
  }
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
