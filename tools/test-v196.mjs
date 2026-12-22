// Uji v1.96 — statistik "bulan ini" memakai tanggal bisnis asli
// (tanggal register CSV / tanggal diterima Litmas / tanggal kirim
// Srikandi), bukan tanggal impor created_at/updated_at. Temuan
// Fayhsa 17 Des 2026: "Klien baru bulan ini 229 ... padahal ada
// tanggal register yang di file csv dan itu bukan bulan ini".
// Tanpa Playwright: statis + server sandbox, angka diukur sebagai
// delta terhadap baseline data contoh sandbox.
// Jalankan dari root salinan uji: node tools/test-v196.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 400)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const app = readFileSync('public/app.js', 'utf8');
const srv = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.84';"));
cek('definisi v1.96 di AGENTS.md sesudah v1.95, sebelum Sebelum push',
  agents.indexOf('## Definisi v1.96') > agents.indexOf('## Definisi v1.95')
  && agents.indexOf('## Definisi v1.96') < agents.indexOf('## Sebelum push')
  && agents.includes('tanggal bisnis'));

console.log('== Statis: tidak ada hitungan bulan/periode dari tanggal impor ==');
cek('laporan: klien baru tidak lagi dari created_at',
  !srv.includes("strftime('%Y-%m', k.created_at)")
  && srv.includes('bulanRegisterKlienV196(r)')
  && srv.includes('klienBaruTanpaTanggalRegister'));
cek('laporan: Litmas masuk/selesai dari tanggal diterima/kirim Srikandi',
  srv.includes('bulanMasukLitmasV196(r)') && srv.includes('bulanSelesaiLitmasV196(r)')
  && !srv.includes("l.status='Selesai' AND strftime('%Y-%m', l.tgl_permintaan)"));
cek('monitoring + daftar alur: selesai bulan ini bukan updated_at',
  !srv.includes("String(r.updated_at || '').slice(0, 7) === bulanIni")
  && !srv.includes("strftime('%Y-%m', a.updated_at)=strftime")
  && srv.includes('bulanSelesaiAlurV196(r) === bulanIni'));
cek('buku registrasi + penutupan: periode/tahun register asli',
  !srv.includes('date(k.created_at) >= ?') && !srv.includes("strftime('%Y', created_at)")
  && srv.includes('dalamPeriodeRegisterV196(r, dari196, sampai196)')
  && srv.includes('hitungPenutupanBukuV196(tahun)'));
cek('nomor impor REG- tidak dibaca sebagai tanggal register',
  srv.includes('Nomor hasil impor REG-YYYY-... sengaja'));
cek('UI definisi bulan jujur + tanpa tanggal terbaca terlihat',
  app.includes('memakai tanggal aslinya')
  && app.includes('bukan tanggal data dimasukkan')
  && app.includes('tanpa tanggal terbaca'));

console.log('== Statis: Ringkasan Profil 360 clean ==');
cek('kepala profil: chip Program+Periode hanya Sedang Dibimbing',
  app.includes("k.keaktifan === 'aktif' ? ` <span class=\"chip\">${programLabel(k.jenis_program)}</span><span class=\"chip\">Periode"));
cek('ringkasan: blok Program & Pembimbingan hanya aktif, field kosong hilang',
  app.includes("const program = k.keaktifan === 'aktif' ? [")
  && app.includes('const baris = (label, nilai) => ada(nilai)'));
cek('ringkasan: tidak ada blok dobel Data Migrasi / teks panjang lama',
  !app.includes('Data Migrasi (Arsip Excel)')
  && !app.includes('Minimal 1 penjamin aktif')
  && !app.includes('pernyataan penjamin (riwayat)'));
cek('badge Berakhir — Arsip + risiko Belum dinilai tetap',
  app.includes('Berakhir — Arsip') && app.includes('Risiko Belum dinilai'));
cek('Akhiri Pembimbingan satu pintu, tidak ada Akhiri Kedudukan',
  (app.match(/Akhiri Pembimbingan/g) || []).length >= 1
  && !app.includes('Akhiri Kedudukan'));
cek('Orientasi & Kartu hanya Sedang Dibimbing',
  app.includes('Orientasi &amp; Kartu Pembimbingan')
  && app.includes('klienSedangDibimbingUI(k)'));
cek('cetak laporan: Program+Periode hanya aktif, baris kosong tidak dicetak',
  app.includes('v1.96 cetak clean: baris kosong tidak dicetak')
  && app.includes("k.keaktifan === 'aktif' ? `<h3>Program &amp; Pembimbingan</h3>"));
cek('tidak ada nama file mentah di frontend',
  !app.includes('nama_asli') && !app.includes('nama_file'));
cek('definisi clean Profil + alur di AGENTS.md',
  agents.includes('Ringkasan Profil 360 clean (v1.96')
  && agents.includes('Ringkasan alur Litmas clean (v1.96'));

console.log('== Statis: alur Litmas satu sumber 9 tahap ==');
cek('stepper detail Litmas = pipeline 9 tahap, bukan 6 tahap lama',
  !app.includes('LITMAS_STEPS') && !app.includes('Permintaan Masuk')
  && app.includes('ALUR_TAHAP_LIST.map((t, i)')
  && app.includes('progres_litmas_label'));
cek('label progres server satu sumber di detail/daftar/tab Litmas',
  (srv.match(/progres_litmas_label: labelProgresLitmasTampilV196/g) || []).length === 3
  && srv.includes('function labelProgresLitmasTampilV196'));
cek('detail alur tanpa badge kode mentah dobel / status finalisasi mentah',
  !app.includes("alurTahapBadge(a.tahap_monitoring || a.tahap)}<span")
  && !app.includes('esc(a.finalisasi.status')
  && app.includes('finalisasiBadge(a.finalisasi.status)'));
cek('daftar alur kolom Tenggat Litmas, bukan Diperbarui',
  app.includes('<th>Tenggat Litmas</th>') && !app.includes('<th>Diperbarui</th>'));
cek('tab + daftar Litmas label progres manusiawi',
  (app.match(/l\.progres_litmas_label \?/g) || []).length >= 2
  && app.includes('<th>Progres</th>'));

// ---------- server sandbox ----------
console.log('== Server sandbox ==');
const akar = process.cwd();
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v196-'));
  for (const f of ['server.js', 'hari-libur-skb-2026-2027.json']) cpSync(path.join(akar, f), path.join(dir, f));
  for (const d of ['lib', 'db', 'public']) cpSync(path.join(akar, d), path.join(dir, d), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'), path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  return dir;
}
async function jalankanServer(dir) {
  const port = 33196 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v196', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
    return { ok: r.ok, status: r.status,
      cookie: (r.headers.getSetCookie ? r.headers.getSetCookie() : [])
        .map(c => String(c).split(';')[0]).join('; '),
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
  h.nama = h.body.user && h.body.user.nama;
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

const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  const fay = await login(sv.base, 'fayhsa', 'fayhsa123');
  cek('login admin + PK sandbox', admin.ok && fay.ok);

  const kini = new Date();
  const bulanIni = kini.getFullYear() + '-' + String(kini.getMonth() + 1).padStart(2, '0');
  const tglBulanIni = bulanIni + '-05';
  const lap = async (cookie, bulan) =>
    (await api(sv.base, cookie, 'GET', '/api/laporan?bulan=' + bulan)).json;
  const mon = async (cookie) =>
    (await api(sv.base, cookie, 'GET', '/api/monitoring')).json;

  // Baseline sebelum seed (data contoh sandbox ikut terhitung).
  const baseAdmin = await lap(admin.cookie, bulanIni);
  const baseFay = await lap(fay.cookie, bulanIni);
  const base2021 = await lap(admin.cookie, '2021-03');
  const base2023 = await lap(admin.cookie, '2023-12');
  const baseMon = await mon(admin.cookie);
  const baseBuku2021 = (await api(sv.base, admin.cookie, 'GET',
    '/api/buku-register/penutupan?tahun=2021')).json;

  // Seed: SEMUA baris created_at = sekarang (seolah baru diimpor
  // bulan ini), tanggal bisnisnya yang membedakan.
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const buatKlien = (nama, kolom, nilai) => db.prepare(
    `INSERT INTO klien (nama,kategori,no_registrasi,jenis_program,pk_id,status,kode_buku${kolom})
     VALUES (?,'Dewasa',?,'PB',?,'Pembimbingan','DEWASA'${nilai.map(() => ',?').join('')})`)
    .run(nama, 'REG-196-' + nama.replace(/\W+/g, ''), fay.id, ...nilai).lastInsertRowid;
  const kA = buatKlien('Lama196 A', ',tgl_daftar', ['2021-03-15']);          // register 2021
  const kB = buatKlien('Baru196 B', ',tgl_daftar', [tglBulanIni]);          // register bulan ini
  const kC = buatKlien('Nomor196 C', ',no_register_lama', ['PB.D/777/XII/2023']); // nomor Des 2023
  const kD = buatKlien('Tanpa196 D', '', []);                               // tanpa tanggal register
  const kE = buatKlien('Terima196 E', ',tgl_terima', ['2024-06-10']);       // tgl_terima 2024
  // Klien bulan ini di luar caseload Fayhsa (pk kosong): Admin +1, PK tidak.
  const kF = db.prepare(
    `INSERT INTO klien (nama,kategori,no_registrasi,jenis_program,status,tgl_daftar)
     VALUES ('Luar196 F','Dewasa','REG-196-F','PB','Pembimbingan',?)`).run(tglBulanIni).lastInsertRowid;

  const buatLitmas = (klienId, no, diterima, permintaan, status) => db.prepare(
    `INSERT INTO litmas (klien_id,no_permintaan,tgl_diterima,tgl_permintaan,status,jenis_litmas,pk_id)
     VALUES (?,?,?,?,?,'PB',?)`).run(klienId, no, diterima, permintaan, status, fay.id).lastInsertRowid;
  const l1 = buatLitmas(kA, '101/Lit.PB/02/V/2023', '2023-05-10', '2023-05-02', 'Selesai'); // selesai tanpa tgl kirim
  const l2 = buatLitmas(kB, '102/Lit.PB/05/XII/2026', tglBulanIni, tglBulanIni, 'Masuk');   // masuk bulan ini
  const l3 = buatLitmas(kA, '103/Lit.PB/10/I/2022', '2022-01-10', tglBulanIni, 'Masuk');    // diterima 2022, permintaan bulan ini
  const l4 = buatLitmas(kB, '104/Lit.PB/01/II/2024', '2024-02-01', '2024-01-28', 'Selesai'); // kirim Srikandi bulan ini
  const l5 = buatLitmas(kB, '105/Lit.PB/05/XII/2026', tglBulanIni, tglBulanIni, 'Selesai');  // masuk bln ini, kirim Sep 2025
  const l6 = buatLitmas(kA, '77/Lit.PB/08/XII/2020', null, null, 'Masuk');                    // masuk dari nomor Des 2020
  const l7 = buatLitmas(kA, 'TANPA-NOMOR-196', null, null, 'Masuk');                          // tanpa tanggal masuk

  const buatFinalisasi = (klienId, litmasId, tglKirim) => {
    const sidangId = db.prepare(
      "INSERT INTO sidang_tpp (no_sidang,tanggal,status,jenis_sidang) VALUES (?,?,'Selesai','LITMAS')")
      .run('TPP-196-' + litmasId, tglKirim).lastInsertRowid;
    const skId = db.prepare('INSERT INTO sidang_klien (sidang_id,litmas_id,klien_id,keputusan) VALUES (?,?,?,?)')
      .run(sidangId, litmasId, klienId, 'Disetujui').lastInsertRowid;
    const dokId = db.prepare(
      "INSERT INTO dokumen (klien_id,litmas_id,jenis,nama_asli,nama_file) VALUES (?,?,'Laporan Final Srikandi','final.pdf','final-196.pdf')")
      .run(klienId, litmasId).lastInsertRowid;
    const finId = db.prepare(
      "INSERT INTO finalisasi_laporan (sidang_id,litmas_id,status,tgl_kirim_srikandi,dokumen_id) VALUES (?,?,'SELESAI',?,?)")
      .run(sidangId, litmasId, tglKirim, dokId).lastInsertRowid;
    db.prepare(
      "INSERT INTO finalisasi_peserta (finalisasi_id,sidang_klien_id,litmas_id,klien_id,status,tgl_kirim_srikandi) VALUES (?,?,?,?,'SELESAI',?)")
      .run(finId, skId, litmasId, klienId, tglKirim);
  };
  buatFinalisasi(kB, l4, tglBulanIni);
  buatFinalisasi(kB, l5, '2025-09-09');

  // Alur Monitoring: M2 selesai bisnis bulan ini tapi updated_at lama;
  // M1 updated_at sekarang tapi kirim Srikandi Sep 2025.
  const buatAlurSelesai = (klienId, litmasId, updatedAt) => {
    const alurId = db.prepare(
      "INSERT INTO alur_kasus (klien_id,litmas_id,jenis_usulan,tahap,status,pk_id,updated_at) VALUES (?,?,'PB','SELESAI','SELESAI',?,?)")
      .run(klienId, litmasId, fay.id, updatedAt).lastInsertRowid;
    db.prepare("INSERT INTO tugas_pk (pk_id,klien_id,litmas_id,alur_id,jenis_tugas,status) VALUES (?,?,?,?,'Litmas PB','SELESAI')")
      .run(fay.id, klienId, litmasId, alurId);
    return alurId;
  };
  const alurM1 = buatAlurSelesai(kB, l5, kini.toISOString().slice(0, 10) + ' 10:00:00');
  const alurM2 = buatAlurSelesai(kB, l4, '2020-01-01 10:00:00');
  db.close();

  console.log('== Laporan bulan ini: tanggal bisnis, bukan impor ==');
  const lapAdmin = await lap(admin.cookie, bulanIni);
  cek('klien baru bulan ini hanya register bulan ini (B+F), bukan semua impor',
    lapAdmin.klienBaruBulanIni - baseAdmin.klienBaruBulanIni === 2
    && lapAdmin.registrasiBulanIni === lapAdmin.klienBaruBulanIni,
    JSON.stringify({ d: lapAdmin.klienBaruBulanIni - baseAdmin.klienBaruBulanIni }));
  cek('klien tanpa tanggal register tidak dihitung, dilaporkan terpisah',
    lapAdmin.klienBaruTanpaTanggalRegister - baseAdmin.klienBaruTanpaTanggalRegister === 1,
    JSON.stringify({ d: lapAdmin.klienBaruTanpaTanggalRegister - baseAdmin.klienBaruTanpaTanggalRegister }));
  cek('Litmas masuk bulan ini dari tgl_diterima (L2+L5; L3 diterima 2022 tidak ikut)',
    lapAdmin.litmas_masuk_bulan - baseAdmin.litmas_masuk_bulan === 2,
    JSON.stringify({ d: lapAdmin.litmas_masuk_bulan - baseAdmin.litmas_masuk_bulan }));
  cek('Litmas selesai bulan ini dari tgl kirim Srikandi (L4; L5 kirim 2025 tidak ikut)',
    lapAdmin.litmas_selesai_bulan - baseAdmin.litmas_selesai_bulan === 1,
    JSON.stringify({ d: lapAdmin.litmas_selesai_bulan - baseAdmin.litmas_selesai_bulan }));
  cek('Litmas tanpa tanggal masuk/selesai jujur terpisah (L7 masuk, L1 selesai)',
    lapAdmin.litmasMasukTanpaTanggal - baseAdmin.litmasMasukTanpaTanggal === 1
    && lapAdmin.litmasSelesaiTanpaTanggal - baseAdmin.litmasSelesaiTanpaTanggal === 1,
    JSON.stringify({ m: lapAdmin.litmasMasukTanpaTanggal - baseAdmin.litmasMasukTanpaTanggal,
      s: lapAdmin.litmasSelesaiTanpaTanggal - baseAdmin.litmasSelesaiTanpaTanggal }));

  console.log('== Bulan historis + scope PK ==');
  const lap2021 = await lap(admin.cookie, '2021-03');
  const lap2023 = await lap(admin.cookie, '2023-12');
  cek('klien register 2021-03 terhitung di bulan registernya',
    lap2021.klienBaruBulanIni - base2021.klienBaruBulanIni === 1);
  cek('klien nomor lama XII/2023 terhitung Des 2023',
    lap2023.klienBaruBulanIni - base2023.klienBaruBulanIni === 1);
  const lapFay = await lap(fay.cookie, bulanIni);
  cek('PK hanya caseload sendiri (B saja, F di luar caseload tidak ikut)',
    lapFay.klienBaruBulanIni - baseFay.klienBaruBulanIni === 1
    && lapFay.cakupan === 'caseload',
    JSON.stringify({ d: lapFay.klienBaruBulanIni - baseFay.klienBaruBulanIni, c: lapFay.cakupan }));

  console.log('== Monitoring + Daftar Alur selesai bulan ini ==');
  const monAdmin = await mon(admin.cookie);
  cek('Alur Selesai bulan ini = kirim Srikandi bulan ini (M2), bukan updated_at (M1)',
    monAdmin.selesaiBulanIni - baseMon.selesaiBulanIni === 1
    && ((monAdmin.perTahap || []).find(p => p.tahap === 'SELESAI') || {}).jumlah === monAdmin.selesaiBulanIni,
    JSON.stringify({ d: monAdmin.selesaiBulanIni - baseMon.selesaiBulanIni }));
  const daftarAlur = (await api(sv.base, admin.cookie, 'GET',
    '/api/alur?terdaftar=1&limit=200')).json;
  const barisAlur = daftarAlur.rows || daftarAlur;
  cek('Daftar Alur terdaftar: M2 tampil, M1 (selesai Sep 2025) tidak',
    barisAlur.some(r => Number(r.id) === Number(alurM2))
    && !barisAlur.some(r => Number(r.id) === Number(alurM1)));

  console.log('== Buku Registrasi periode + penutupan tahun register ==');
  const buku2021 = (await api(sv.base, admin.cookie, 'GET',
    '/api/buku-register?dari=2021-01-01&sampai=2021-12-31&limit=200')).json;
  const barisBuku = buku2021.rows || buku2021;
  cek('periode Buku 2021 hanya klien register 2021 (A), bukan impor bulan ini',
    barisBuku.some(r => Number(r.id) === Number(kA))
    && !barisBuku.some(r => [kB, kC, kD].some(id => Number(r.id) === Number(id))),
    JSON.stringify(barisBuku.map(r => r.id)));
  const penutupan2021 = (await api(sv.base, admin.cookie, 'GET',
    '/api/buku-register/penutupan?tahun=2021')).json;
  const dewasa2021 = (penutupan2021.rekap || []).find(r => r.kode_buku === 'DEWASA') || {};
  const dewasaBase = (baseBuku2021.rekap || []).find(r => r.kode_buku === 'DEWASA') || {};
  cek('penutupan 2021 menghitung tahun register asli (+1 klien A)',
    dewasa2021.jumlah - dewasaBase.jumlah === 1,
    JSON.stringify({ d: dewasa2021.jumlah - dewasaBase.jumlah }));

  console.log('== Data input aplikasi bulan ini tetap terhitung ==');
  const kasubsi = await login(sv.base, 'kasubsi_reg', 'reg123');
  const baru = await api(sv.base, kasubsi.cookie, 'POST', '/api/klien',
    { nama: 'Input196 Baru', kategori: 'Dewasa', jenis_program: 'PB' });
  const lapSesudahInput = await lap(admin.cookie, bulanIni);
  cek('klien input aplikasi hari ini terhitung klien baru bulan ini (+1)',
    baru.ok && lapSesudahInput.klienBaruBulanIni - lapAdmin.klienBaruBulanIni === 1,
    JSON.stringify({ s: baru.status, d: lapSesudahInput.klienBaruBulanIni - lapAdmin.klienBaruBulanIni }));
  console.log('== Progres alur Litmas sandbox ==');
  const detL4 = (await api(sv.base, admin.cookie, 'GET', '/api/litmas/' + l4)).json;
  cek('Litmas final Srikandi ter-upload: progres Alur Selesai',
    detL4.progres_litmas_label === 'Alur Selesai', JSON.stringify(detL4.progres_litmas_label));
  const detL1 = (await api(sv.base, admin.cookie, 'GET', '/api/litmas/' + l1)).json;
  cek('Litmas historis pasif: progres Alur Selesai (dianggap selesai)',
    detL1.progres_litmas_label === 'Alur Selesai' && detL1.dianggap_selesai === 1,
    JSON.stringify({ p: detL1.progres_litmas_label, d: detL1.dianggap_selesai }));
  // Episode bertugas status berkas Selesai tapi belum upload final:
  // progres tidak boleh Selesai/Alur Selesai.
  const db2 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const l8 = db2.prepare(
    "INSERT INTO litmas (klien_id,no_permintaan,tgl_diterima,tgl_permintaan,status,jenis_litmas,pk_id) VALUES (?, '108/Lit.PB/03/III/2024','2024-03-01','2024-02-28','Selesai','PB',?)")
    .run(kB, fay.id).lastInsertRowid;
  db2.prepare("INSERT INTO tugas_pk (pk_id,klien_id,litmas_id,jenis_tugas,status) VALUES (?,?,?,'Litmas PB','SELESAI')")
    .run(fay.id, kB, l8);
  db2.close();
  const detL8 = (await api(sv.base, admin.cookie, 'GET', '/api/litmas/' + l8)).json;
  cek('bertugas belum final Srikandi: progres bukan Selesai',
    detL8.progres_litmas_label && detL8.progres_litmas_label !== 'Alur Selesai'
    && detL8.status_tampilan !== 'Selesai',
    JSON.stringify({ p: detL8.progres_litmas_label, st: detL8.status_tampilan }));
  const profilB = (await api(sv.base, admin.cookie, 'GET', '/api/klien/' + kB)).json;
  const litProfil = profilB.litmas || [];
  cek('tab Litmas Profil 360 membawa progres_litmas_label satu sumber',
    litProfil.length > 0 && litProfil.every(l => 'progres_litmas_label' in l)
    && litProfil.some(l => Number(l.id) === Number(l8) && l.progres_litmas_label !== 'Alur Selesai'));
  const daftarLit = (await api(sv.base, admin.cookie, 'GET', '/api/litmas?tahun=semua&limit=200')).json;
  const rowsLit = daftarLit.rows || daftarLit;
  cek('daftar Litmas membawa progres yang sama',
    rowsLit.some(l => Number(l.id) === Number(l4) && l.progres_litmas_label === 'Alur Selesai')
    && rowsLit.some(l => Number(l.id) === Number(l8) && l.progres_litmas_label && l.progres_litmas_label !== 'Alur Selesai'));
} finally {
  await sv.berhenti();
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
