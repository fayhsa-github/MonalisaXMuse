// Uji v1.34 — pilihan Litmas Pasca-Ajudikasi di wizard (Matriks
// Layanan KUHP 2023) + Ubah Assign Layanan khusus Bagian Registrasi
// + Arsip data salah input khusus Admin TU (klien/penjamin/Litmas/
// assign layanan, bisa dipulihkan).
// Jalankan dari root salinan uji:  node tools/test-v134.mjs
// Server uji jalan di sandbox sementara dengan salinan DB terintegrasi
// (../monalisa-hp-test-v2/monalisa-terintegrasi.db) — DB utama tidak
// disentuh. Di salinan sandbox saja: sandi akun PK contoh direset,
// satu akun Operator Registrasi uji ditanam, dan token pengingat
// (bila ada) dihapus supaya TIDAK ada WhatsApp sungguhan terkirim —
// pengingat penunjukan tercatat DILEWATI. Keluar 0 bila semua lulus.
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
const rekon = readFileSync('tools/rekonsiliasi-status.mjs', 'utf8');

console.log('== Sintaks ==');
cek('node --check server.js', nodeCheck('server.js'));
cek('node --check public/app.js', nodeCheck('public/app.js'));
cek('node --check tools/rekonsiliasi-status.mjs', nodeCheck('tools/rekonsiliasi-status.mjs'));

// ---------- Statis: daftar layanan matriks ----------
console.log('== Statis: pilihan Litmas Pasca-Ajudikasi (matriks) ==');
function blokLayanan(src) {
  const i = src.indexOf('const LAYANAN_PER_TAHAP');
  return src.slice(i, src.indexOf('};', i));
}
for (const [nama, src] of [['server.js', srv], ['public/app.js', app]]) {
  const blok = blokLayanan(src);
  const pasca = blok.slice(blok.indexOf('PASCA_AJUDIKASI'));
  const pra = blok.slice(blok.indexOf('PRA_AJUDIKASI'), blok.indexOf('\n  AJUDIKASI:'));
  cek(`${nama}: Litmas PB/CB/CMB/Asimilasi/CMK/Mutasi/Pembinaan Awal/Grasi/Perubahan Pidana/Pembinaan LPKA ada di Pasca-Ajudikasi`,
    ['Litmas PB', 'Litmas CB', 'Litmas CMB', 'Litmas Asimilasi', 'Litmas CMK', 'Litmas Mutasi', 'Litmas Pembinaan Awal', 'Litmas Grasi', 'Litmas Perubahan Pidana', 'Litmas Pembinaan LPKA']
      .every(j => pasca.includes(`'${j}'`)));
  cek(`${nama}: Litmas Perawatan LPAS ada di Pra-Ajudikasi`,
    pra.includes("'Litmas Perawatan LPAS'"));
  cek(`${nama}: pilihan lama Pasca tetap ada (Pembimbingan/Pengawasan/Integrasi/Pidana/After Care)`,
    ['Pembimbingan', 'Pengawasan', 'Program Integrasi PB', 'Pidana Pengawasan', 'Pidana Kerja Sosial', 'After Care']
      .every(j => pasca.includes(`'${j}'`)));
}
cek('server: Litmas spesifik dipaksa kode jenis = program',
  srv.includes('LITMAS_SPESIFIK_V134') && srv.includes('LITMAS_SPESIFIK_V134.has(jenisLayanan) ? program'));
cek('server: kedudukan Litmas bukan episode pembimbingan',
  srv.includes("COALESCE(${kh}.jenis,'') NOT LIKE 'Litmas%'")
  && srv.includes("String(kh.jenis || '').startsWith('Litmas')"));
cek('rekonsiliasi: kedudukan Litmas bukan episode pembimbingan',
  rekon.includes("NOT LIKE 'Litmas%'"));
console.log('== Statis: arsip data salah input ==');
cek('server: endpoint arsip khusus ADMIN_TU (list/arsip/pulihkan)',
  srv.includes("app.get('/api/arsip', requireAuth, requireRoles('ADMIN_TU')")
  && srv.includes("app.post('/api/arsip/:jenis/:id', requireAuth, requireRoles('ADMIN_TU')")
  && srv.includes("app.post('/api/arsip/:jenis/:id/pulihkan', requireAuth, requireRoles('ADMIN_TU')"));
cek('server: klien terarsip disaring klienScope + episode arsip dikecualikan',
  srv.includes('k.arsip_pada IS NULL') && srv.includes('${kh}.arsip_pada IS NULL'));
cek('server: gerbang arsip bukti + jadwal-sidang alur (non-Admin 404, Admin tetap bisa bukti)',
  srv.includes('function alurTerarsip(a)')
  && srv.slice(srv.indexOf("app.post('/api/alur/:id/bukti'"), srv.indexOf("app.get('/api/alur/:id/bukti'")).includes('alurTerarsip(a)')
  && srv.slice(srv.indexOf("app.post('/api/alur/:id/jadwal-sidang'"), srv.indexOf("app.get('/api/monitoring'")).includes('alurTerarsip(a)'));
cek('app: menu + tombol arsip hanya Admin TU, modal konfirmasi beralasan',
  app.includes("['arsip', 'Arsip Data'") && app.includes("function bisaArsip()")
  && app.includes('openArsipModal') && app.includes('renderArsip'));

// ---------- Statis: gerbang + UI Ubah Assign ----------
console.log('== Statis: gerbang Ubah Assign Layanan ==');
const iPut = srv.indexOf("app.put('/api/klien/:id/layanan/:kedudukanId'");
cek('PUT /api/klien/:id/layanan/:kedudukanId ada + gerbang registrasi ubah + Operator Registrasi',
  iPut >= 0 && srv.slice(iPut, iPut + 260).includes("requireMatrixOrFungsi('registrasi', 'ubah', ['OPERATOR_REGISTRASI'], 'KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'ADMIN_TU')"));
const blokUbahSrv = srv.slice(iPut, srv.indexOf('// ============ v1.30', iPut));
cek('ubah sesudah berjalan ditolak 409 + arahan assign baru',
  blokUbahSrv.includes('res.status(409)') && blokUbahSrv.includes('assign layanan baru'));
cek('perubahan tercatat aktivitas + alur_event LAYANAN_UBAH',
  blokUbahSrv.includes("'Assign layanan diubah'") && blokUbahSrv.includes("'LAYANAN_UBAH'"));
cek('UI: bisaUbahAssignLayanan hanya Registrasi (tanpa PK)',
  app.includes('function bisaUbahAssignLayanan()')
  && app.slice(app.indexOf('function bisaUbahAssignLayanan()'), app.indexOf('function bisaUbahAssignLayanan()') + 260)
    .includes("['KEPALA', 'KASI', 'KASUBSI_REGISTRASI', 'ADMIN_TU']"));
cek('UI: tombol Ubah Assign Layanan di Profil + Registrasi + wizard, semua tergerbang peran',
  (app.match(/Ubah Assign Layanan/g) || []).length >= 4
  && (app.match(/bisaUbahAssignLayanan\(\) && x\.status === 'Aktif'/g) || []).length >= 3);
cek('UI: modal ubah tanpa detail internal / hardcode kota',
  !app.slice(app.indexOf('async function openUbahAssignModal'), app.indexOf('function openKedudukanModal'))
    .match(/Jakarta Barat|SQLite|server\.js|app\.js/));

// ---------- Sandbox DB terintegrasi ----------
const dbSumber = path.join(akar, '..', 'monalisa-hp-test-v2', 'monalisa-terintegrasi.db');
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v134-'));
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
let portBerikut = 32134 + Math.floor(Math.random() * 400);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v134', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
// Deadline hari kerja (cermin v1.16: lewati Sabtu/Minggu + libur SKB).
const dataLibur = JSON.parse(readFileSync('hari-libur-skb-2026-2027.json', 'utf8'));
const HARI_LIBUR = new Set(Object.values(dataLibur).filter(Array.isArray).flat().map(x => x.tanggal || x));
function tambahHariKerja(iso, n) {
  const d = new Date(iso + 'T00:00:00');
  let sisa = n;
  while (sisa > 0) {
    d.setDate(d.getDate() + 1);
    const s = d.toISOString().slice(0, 10);
    if (d.getDay() !== 0 && d.getDay() !== 6 && !HARI_LIBUR.has(s)) sisa--;
  }
  return d.toISOString().slice(0, 10);
}
const hariIni = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });

if (!existsSync(dbSumber)) {
  console.log('  SKIP DB terintegrasi tidak ditemukan — uji sandbox dilewati');
} else {
  const sandbox = buatSandbox();
  try {
    const { DatabaseSync } = require('node:sqlite');
    const bcrypt = require('bcryptjs');
    const dbPath = path.join(sandbox, 'data', 'monalisa.db');
    const db = new DatabaseSync(dbPath);
    const ahmad = db.prepare("SELECT id, username FROM users WHERE nama LIKE '%Ahmad Saipulloh%' AND peran='PK' AND aktif=1").get();
    cek('akun PK contoh ditemukan di DB', !!ahmad);
    db.prepare('UPDATE users SET password_hash=?, must_change_password=0 WHERE id=?')
      .run(bcrypt.hashSync('uji-v134-sandi', 10), ahmad.id);
    // Kolom no_telp lahir dari migrasi saat server start; DB lama
    // mungkin belum punya — isi hanya bila kolomnya ada.
    if (db.prepare('PRAGMA table_info(users)').all().some(c => c.name === 'no_telp')) {
      db.prepare('UPDATE users SET no_telp=? WHERE id=?').run('6281234567890', ahmad.id);
    }
    // Akun Operator Registrasi uji — sandbox saja. Peran Kasubsi
    // Bimbingan Klien (matriks registrasi ubah=0 untuk peran ini)
    // + fungsi OPERATOR_REGISTRASI (edit=1): membuktikan jalur fungsi
    // yang membuka ubah assign, bukan matriks peran. Scope seksi BKD
    // cocok untuk klien Dewasa uji.
    const opInfo = db.prepare("INSERT INTO users (username,nama,peran,seksi,password_hash,aktif,must_change_password) VALUES ('operator.uji.v134','Operator Registrasi Uji','KASUBSI_BIMKEMAS','BKD',?,1,0)")
      .run(bcrypt.hashSync('uji-v134-sandi', 10));
    // v1.31 — pemeriksa anev fixture: PK Madya (penulis Ahmad PK
    // Muda), sandbox saja. Kepala tidak lagi memutuskan anev.
    const pemeriksaInfo = db.prepare("INSERT INTO users (username,nama,peran,seksi,jabatan_fungsional,password_hash,aktif,must_change_password) VALUES ('pemeriksa.uji.v134','Pemeriksa Anev Uji','PK','BKD','PK_MADYA',?,1,0)")
      .run(bcrypt.hashSync('uji-v134-sandi', 10));
    const fungsiOp = db.prepare("SELECT id FROM fungsi_tugas WHERE kode='OPERATOR_REGISTRASI'").get();
    db.prepare('INSERT INTO user_fungsi (user_id,fungsi_id) VALUES (?,?)').run(opInfo.lastInsertRowid, fungsiOp.id);
    // Pastikan tidak ada token pengingat: WhatsApp sungguhan tidak
    // boleh terkirim dari uji ini.
    const adaPengaturan = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='pengaturan'").get();
    if (adaPengaturan) db.prepare("DELETE FROM pengaturan WHERE kunci='fonnte_token'").run();
    const kedLegacy = db.prepare("SELECT id, klien_id FROM kedudukan_hukum WHERE status='Aktif' AND legacy_json IS NOT NULL LIMIT 1").get();
    db.close();

    const sv = await jalankanServer(sandbox);
    try {
      const admin = await login(sv.base, 'admin', 'admin123');
      const kasubsi = await login(sv.base, 'kasubsi_reg', 'reg123');
      const kepala = await login(sv.base, 'kepala', 'kepala123');
      const pk = await login(sv.base, ahmad.username, 'uji-v134-sandi');
      const operator = await login(sv.base, 'operator.uji.v134', 'uji-v134-sandi');
      const pemeriksa = await login(sv.base, 'pemeriksa.uji.v134', 'uji-v134-sandi');
      cek('login Admin/Kasubsi Registrasi/Kepala/PK/Operator Registrasi',
        admin.ok && kasubsi.ok && kepala.ok && pk.ok && operator.ok,
        `admin=${admin.status} kasubsi=${kasubsi.status} kepala=${kepala.status} pk=${pk.status} operator=${operator.status}`);

      // --- Dashboard awal: angka acuan tidak berubah oleh paket ini ---
      console.log('== Dashboard awal ==');
      const dash0 = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json || {};
      console.log(`  dashboard awal: total=${dash0.totalKlien} aktif=${dash0.klienAktif} berakhir=${dash0.klienBerakhir} (bebas murni=${dash0.klienBebasMurni}) belum=${dash0.klienBelumAktif} litmas saja=${dash0.klienLitmasSaja}`);
      cek('total DB terintegrasi 9.691 + kategori menjumlah total',
        dash0.totalKlien === 9691
        && dash0.klienAktif + dash0.klienBerakhir + dash0.klienBelumAktif + dash0.klienLitmasSaja === dash0.totalKlien);
      if (hariIni === '2026-12-12') {
        cek('angka acuan 12 Des 2026 (2.057 / 3.952 / 1.010 / 1.392 / 2.290)',
          dash0.klienAktif === 2057 && dash0.klienBerakhir === 3952 && dash0.klienBebasMurni === 1010
          && dash0.klienBelumAktif === 1392 && dash0.klienLitmasSaja === 2290);
      } else {
        console.log(`  SKIP angka absolut acuan (tanggal uji ${hariIni}, bukan 2026-12-12) — total + penjumlahan dikunci`);
      }

      const buatKlien = async (nama, kategori, program) => {
        const r = await api(sv.base, admin.cookie, 'POST', '/api/klien', {
          nama, kategori, jenis_program: program, tgl_lahir: kategori === 'Anak' ? '2012-05-01' : '1990-05-01',
          jenis_kelamin: 'L', pk_id: ahmad.id,
        });
        if (!r.ok) throw new Error('buat klien uji gagal: ' + r.teks);
        return r.json.id;
      };
      const detail = async (cookie, id) => (await api(sv.base, cookie, 'GET', '/api/klien/' + id)).json || {};
      const dbBaca = () => new DatabaseSync(dbPath, { readOnly: true });

      // --- Kasus Fayhsa persis ---
      console.log('== Kasus Fayhsa: Pembimbingan terlanjur -> Litmas PB -> tunjuk PK ==');
      const K1 = await buatKlien('UJI V134 FAYHSA PB', 'Dewasa', 'PB');
      const assign1 = await api(sv.base, kasubsi.cookie, 'POST', `/api/klien/${K1}/layanan`,
        { jenis_layanan: 'Pembimbingan', program: 'PB', tgl_mulai: hariIni });
      cek('assign Pembimbingan program PB 200', assign1.ok, assign1.teks);
      const ked1 = assign1.json.kedudukan_id;
      let d1 = await detail(admin.cookie, K1);
      cek('sebelum ubah: status tersimpan Pembimbingan, belum ada Litmas',
        d1.status === 'Pembimbingan' && (d1.litmas || []).length === 0,
        `status=${d1.status} litmas=${(d1.litmas || []).length}`);

      const pkUbah = await api(sv.base, pk.cookie, 'PUT', `/api/klien/${K1}/layanan/${ked1}`,
        { jenis_layanan: 'Litmas PB' });
      cek('PK ubah assign -> 403', pkUbah.status === 403, `=${pkUbah.status} ${pkUbah.teks.slice(0, 120)}`);

      const ubah1 = await api(sv.base, kasubsi.cookie, 'PUT', `/api/klien/${K1}/layanan/${ked1}`,
        { jenis_layanan: 'Litmas PB', pemohon: 'Lapas Uji', alasan: 'Terlanjur assign Pembimbingan, seharusnya Litmas PB' });
      cek('Kasubsi Registrasi ubah Pembimbingan PB -> Litmas PB 200 + litmas_id',
        ubah1.ok && !!ubah1.json.litmas_id, ubah1.teks);
      const lit1 = ubah1.json.litmas_id;
      const deadlineHarap = tambahHariKerja(hariIni, 7);
      cek('deadline Litmas PB = +7 hari kerja melewati libur',
        ubah1.json.deadline === deadlineHarap, `=${ubah1.json.deadline} harap ${deadlineHarap} (hari ini ${hariIni})`);
      d1 = await detail(admin.cookie, K1);
      const ked1Detail = (d1.kedudukan || []).find(x => String(x.id) === String(ked1)) || {};
      const lit1Detail = (d1.litmas || []).find(x => String(x.id) === String(lit1)) || {};
      cek('kedudukan bersih: jenis Litmas PB, program PB, tahap Pasca-Ajudikasi',
        ked1Detail.jenis === 'Litmas PB' && ked1Detail.program === 'PB'
        && (ked1Detail.tahap_turunan || ked1Detail.tahap) === 'PASCA_AJUDIKASI',
        JSON.stringify({ jenis: ked1Detail.jenis, program: ked1Detail.program, tahap: ked1Detail.tahap_turunan }));
      cek('baris Litmas PB Masuk + deadline benar + pemohon tercatat',
        lit1Detail.jenis_litmas === 'PB' && lit1Detail.status === 'Masuk'
        && lit1Detail.deadline === deadlineHarap && lit1Detail.pemohon === 'Lapas Uji',
        JSON.stringify(lit1Detail));
      cek('status klien tidak terdaftar pembimbingan karenanya (tersimpan Litmas, turunan belum_aktif)',
        d1.status === 'Litmas' && d1.keaktifan === 'belum_aktif',
        `status=${d1.status} keaktifan=${d1.keaktifan}`);
      {
        const dbx = dbBaca();
        const jadwalRows = dbx.prepare("SELECT id,klien_id,jenis,tanggal,keterangan,status,created_at FROM jadwal WHERE klien_id=?").all(K1);
        const jadwal = jadwalRows.filter(j => j.keterangan === 'Pengenalan bimbingan' && j.status === 'Terjadwal').length;
        const akt = dbx.prepare("SELECT detail FROM aktivitas WHERE klien_id=? AND aksi='Assign layanan diubah' ORDER BY id DESC LIMIT 1").get(K1);
        const ev = dbx.prepare("SELECT judul, catatan FROM alur_event WHERE jenis='LAYANAN_UBAH' ORDER BY id DESC LIMIT 1").get();
        dbx.close();
        cek('jadwal pengenalan bimbingan salah assign dibersihkan', jadwal === 0, `=${jadwal} rows=${JSON.stringify(jadwalRows)}`);
        cek('perubahan tercatat aktivitas + alur_event (dengan alasan)',
          !!akt && akt.detail.includes('Litmas PB') && akt.detail.includes('Terlanjur assign')
          && !!ev && ev.judul.includes('Litmas PB'),
          JSON.stringify({ akt, ev }));
      }

      const tugas1 = await api(sv.base, kasubsi.cookie, 'POST', '/api/tugas', {
        pk_id: ahmad.id, klien_id: K1, kedudukan_id: ked1, litmas_id: lit1,
        jenis_tugas: 'Laksanakan Litmas PB', deadline: deadlineHarap,
      });
      cek('penunjukan PK ber-litmas_id 200', tugas1.ok, tugas1.teks);
      let sprint = null, pengingat = null;
      for (let i = 0; i < 25 && (!sprint || !pengingat); i++) {
        const dbx = dbBaca();
        sprint = dbx.prepare('SELECT * FROM surat_perintah WHERE litmas_id=? ORDER BY id DESC LIMIT 1').get(lit1) || null;
        pengingat = dbx.prepare("SELECT * FROM pengingat_log WHERE tugas_id=? AND jenis='PENUNJUKAN' ORDER BY id DESC LIMIT 1").get(tugas1.json.id) || null;
        dbx.close();
        if (!sprint || !pengingat) await tidur(200);
      }
      cek('sprint DRAFT terbentuk sesudah penunjukan', !!sprint && sprint.status === 'DRAFT', JSON.stringify(sprint));
      cek('pengingat WhatsApp tercatat DILEWATI (tanpa token, tidak ada kiriman sungguhan)',
        !!pengingat && pengingat.status === 'DILEWATI', JSON.stringify(pengingat));

      const ubahTelat = await api(sv.base, kasubsi.cookie, 'PUT', `/api/klien/${K1}/layanan/${ked1}`,
        { jenis_layanan: 'Litmas CB' });
      cek('ubah sesudah penunjukan PK ditolak 409 + arahan assign baru',
        ubahTelat.status === 409 && /assign layanan baru/i.test(ubahTelat.json.error || ''),
        `=${ubahTelat.status} ${ubahTelat.teks.slice(0, 200)}`);
      d1 = await detail(admin.cookie, K1);
      const ked1Sesudah = (d1.kedudukan || []).find(x => String(x.id) === String(ked1)) || {};
      cek('riwayat lama utuh sesudah penolakan (tetap Litmas PB)',
        ked1Sesudah.jenis === 'Litmas PB' && ked1Sesudah.program === 'PB'
        && (d1.litmas || []).some(x => String(x.id) === String(lit1) && x.jenis_litmas === 'PB'));

      // --- Assign Litmas Pasca langsung lewat wizard ---
      console.log('== Assign Litmas Pasca-Ajudikasi langsung ==');
      const K2 = await buatKlien('UJI V134 LITMAS PB LANGSUNG', 'Dewasa', 'PB');
      const assign2 = await api(sv.base, kasubsi.cookie, 'POST', `/api/klien/${K2}/layanan`,
        { jenis_layanan: 'Litmas PB', pemohon: 'Lapas Uji', tgl_mulai: hariIni });
      cek('assign Litmas PB 200 + litmas_id + deadline +7 hari kerja',
        assign2.ok && !!assign2.json.litmas_id && assign2.json.deadline === deadlineHarap, assign2.teks);
      const d2 = await detail(admin.cookie, K2);
      const ked2 = (d2.kedudukan || []).find(x => String(x.id) === String(assign2.json.kedudukan_id)) || {};
      cek('kedudukan Litmas PB Pasca + status Litmas + belum_aktif (bukan Aktif pembimbingan)',
        ked2.jenis === 'Litmas PB' && (ked2.tahap_turunan || ked2.tahap) === 'PASCA_AJUDIKASI'
        && d2.status === 'Litmas' && d2.keaktifan === 'belum_aktif',
        JSON.stringify({ jenis: ked2.jenis, status: d2.status, keaktifan: d2.keaktifan }));

      const K3 = await buatKlien('UJI V134 LITMAS MUTASI', 'Dewasa', 'MUTASI');
      const assign3 = await api(sv.base, kasubsi.cookie, 'POST', `/api/klien/${K3}/layanan`,
        { jenis_layanan: 'Litmas Mutasi', tgl_mulai: hariIni });
      const d3 = await detail(admin.cookie, K3);
      cek('assign Litmas Mutasi 200 + kategori Layanan Litmas saja',
        assign3.ok && !!assign3.json.litmas_id && d3.keaktifan === 'litmas_saja',
        `${assign3.teks} keaktifan=${d3.keaktifan}`);

      const K4 = await buatKlien('UJI V134 ANAK LPKA LPAS', 'Anak', 'PEMBINAAN_LPKA');
      const assign4 = await api(sv.base, admin.cookie, 'POST', `/api/klien/${K4}/layanan`,
        { jenis_layanan: 'Litmas Pembinaan LPKA', tgl_mulai: hariIni });
      cek('assign Litmas Pembinaan LPKA (anak, Pasca) deadline +7 hari kerja',
        assign4.ok && assign4.json.deadline === tambahHariKerja(hariIni, 7), assign4.teks);
      const ubah4 = await api(sv.base, admin.cookie, 'PUT', `/api/klien/${K4}/layanan/${assign4.json.kedudukan_id}`,
        { jenis_layanan: 'Litmas Perawatan LPAS', alasan: 'Koreksi jenis Litmas anak' });
      cek('ubah Litmas Pembinaan LPKA -> Perawatan LPAS + deadline +3 hari kerja',
        ubah4.ok && ubah4.json.deadline === tambahHariKerja(hariIni, 3),
        `=${ubah4.status} ${ubah4.teks.slice(0, 200)} harap ${tambahHariKerja(hariIni, 3)}`);
      const ubahOp = await api(sv.base, operator.cookie, 'PUT', `/api/klien/${K2}/layanan/${assign2.json.kedudukan_id}`,
        { jenis_layanan: 'Litmas CB', alasan: 'Koreksi oleh Operator Registrasi' });
      cek('Operator Registrasi boleh ubah assign (Litmas PB -> Litmas CB)',
        ubahOp.ok && ubahOp.json.jenis_layanan === 'Litmas CB',
        `=${ubahOp.status} ${ubahOp.teks.slice(0, 200)}`);

      // --- Ubah Litmas -> Pembimbingan (kebalikan) ---
      console.log('== Ubah Litmas -> Pembimbingan ==');
      const K5 = await buatKlien('UJI V134 LITMAS KE PEMBIMBINGAN', 'Dewasa', 'CMB');
      const assign5 = await api(sv.base, admin.cookie, 'POST', `/api/klien/${K5}/layanan`,
        { jenis_layanan: 'Litmas CMB', tgl_mulai: hariIni });
      cek('assign Litmas CMB 200', assign5.ok && !!assign5.json.litmas_id, assign5.teks);
      const ubah5 = await api(sv.base, kepala.cookie, 'PUT', `/api/klien/${K5}/layanan/${assign5.json.kedudukan_id}`,
        { jenis_layanan: 'Pembimbingan', program: 'CMB', alasan: 'Sudah ada SK, langsung pembimbingan' });
      cek('Kepala ubah Litmas CMB -> Pembimbingan CMB 200', ubah5.ok, ubah5.teks);
      const d5 = await detail(admin.cookie, K5);
      {
        const dbx = dbBaca();
        const jadwal = dbx.prepare("SELECT COUNT(*) c FROM jadwal WHERE klien_id=? AND keterangan='Pengenalan bimbingan' AND status='Terjadwal'").get(K5).c;
        const akt = dbx.prepare("SELECT detail FROM aktivitas WHERE klien_id=? AND aksi='Assign layanan diubah' ORDER BY id DESC LIMIT 1").get(K5);
        dbx.close();
        cek('baris Litmas salah assign terhapus + jadwal pengenalan ada + audit mencatat penghapusan',
          (d5.litmas || []).length === 0 && jadwal === 1 && !!akt && /dihapus/.test(akt.detail),
          `litmas=${(d5.litmas || []).length} jadwal=${jadwal} akt=${akt && akt.detail}`);
      }
      cek('status tersimpan Pembimbingan sesudah ubah ke pembimbingan',
        d5.status === 'Pembimbingan', `status=${d5.status}`);

      // --- Riwayat lama tidak bisa diubah ---
      console.log('== Riwayat lama ==');
      if (kedLegacy) {
        const ubahLegacy = await api(sv.base, admin.cookie, 'PUT',
          `/api/klien/${kedLegacy.klien_id}/layanan/${kedLegacy.id}`, { jenis_layanan: 'Litmas PB' });
        cek('kedudukan riwayat impor ditolak 409',
          ubahLegacy.status === 409 && /riwayat lama/i.test(ubahLegacy.json.error || ''),
          `=${ubahLegacy.status} ${ubahLegacy.teks.slice(0, 200)}`);
      } else {
        console.log('  SKIP tidak ada kedudukan legacy Aktif di DB');
      }


      // --- Arsip data salah input (khusus Admin TU) ---
      console.log('== Arsip: klien/penjamin/Litmas salah input ==');
      const K6 = await buatKlien('UJI V134 ARSIP KLIEN', 'Dewasa', 'PB');
      const assign6 = await api(sv.base, kasubsi.cookie, 'POST', `/api/klien/${K6}/layanan`,
        { jenis_layanan: 'Litmas PB', pemohon: 'Lapas Uji', tgl_mulai: hariIni });
      const lit6 = assign6.json.litmas_id;
      const pen6 = await api(sv.base, kasubsi.cookie, 'POST', `/api/klien/${K6}/penjamin`,
        { nama: 'Penjamin Salah Uji', hubungan: 'Istri', no_telp: '081200000000' });
      cek('siapkan klien uji arsip (Litmas PB + penjamin aktif)',
        assign6.ok && !!lit6 && pen6.ok, `${assign6.teks} ${pen6.teks}`);
      // Peran non-ADMIN_TU: semua arsip/pulih/list 403.
      for (const [namaPeran, sesi] of [['Kasubsi Registrasi', kasubsi], ['Kepala', kepala], ['PK', pk], ['Operator Registrasi', operator]]) {
        const coba = await api(sv.base, sesi.cookie, 'POST', `/api/arsip/klien/${K6}`, { alasan: 'coba' });
        const cobaList = await api(sv.base, sesi.cookie, 'GET', '/api/arsip');
        cek(`arsip ditolak 403 untuk ${namaPeran} (arsip + daftar arsip)`,
          coba.status === 403 && cobaList.status === 403, `arsip=${coba.status} list=${cobaList.status}`);
      }
      // Penjamin arsip -> hilang dari Profil + sinkron klien dibersihkan; pulih -> kembali.
      const arsipPen = await api(sv.base, admin.cookie, 'POST', `/api/arsip/penjamin/${pen6.json.id}`, { alasan: 'Salah input penjamin' });
      let d6 = await detail(admin.cookie, K6);
      cek('Admin TU arsip penjamin: hilang dari Profil + nama penjamin klien dibersihkan',
        arsipPen.ok && (d6.penjamin || []).length === 0 && !d6.penjamin_nama,
        `${arsipPen.teks} penjamin=${(d6.penjamin || []).length} nama=${d6.penjamin_nama}`);
      const pulihPen = await api(sv.base, admin.cookie, 'POST', `/api/arsip/penjamin/${pen6.json.id}/pulihkan`, {});
      d6 = await detail(admin.cookie, K6);
      cek('pulihkan penjamin: tampil lagi + sinkron kembali',
        pulihPen.ok && (d6.penjamin || []).length === 1 && d6.penjamin_nama === 'Penjamin Salah Uji',
        `${pulihPen.teks} penjamin=${(d6.penjamin || []).length} nama=${d6.penjamin_nama}`);
      // Litmas arsip -> hilang + jalur berubah; pulih -> kembali.
      const arsipLit = await api(sv.base, admin.cookie, 'POST', `/api/arsip/litmas/${lit6}`, { alasan: 'Litmas ganda salah input' });
      d6 = await detail(admin.cookie, K6);
      const litListArsip = await api(sv.base, admin.cookie, 'GET', '/api/litmas?q=' + encodeURIComponent('UJI V134 ARSIP KLIEN'));
      cek('Admin TU arsip Litmas: hilang dari Profil + daftar Litmas, keaktifan litmas_saja',
        arsipLit.ok && (d6.litmas || []).length === 0 && d6.keaktifan === 'litmas_saja'
        && Array.isArray(litListArsip.json) && litListArsip.json.length === 0,
        `${arsipLit.teks} litmas=${(d6.litmas || []).length} keaktifan=${d6.keaktifan} list=${Array.isArray(litListArsip.json) ? litListArsip.json.length : '?'}`);
      const pulihLit = await api(sv.base, admin.cookie, 'POST', `/api/arsip/litmas/${lit6}/pulihkan`, {});
      d6 = await detail(admin.cookie, K6);
      cek('pulihkan Litmas: tampil lagi + belum_aktif lagi',
        pulihLit.ok && (d6.litmas || []).length === 1 && d6.keaktifan === 'belum_aktif',
        `${pulihLit.teks} litmas=${(d6.litmas || []).length} keaktifan=${d6.keaktifan}`);
      // Klien arsip -> keluar total/caseload/pencarian/laporan; pulih -> angka kembali.
      const dashSebelumArsipKlien = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json || {};
      const dashPkSebelum = (await api(sv.base, pk.cookie, 'GET', '/api/dashboard')).json || {};
      const arsipKlien = await api(sv.base, admin.cookie, 'POST', `/api/arsip/klien/${K6}`, { alasan: 'Klien salah buat (ganda)' });
      const dashArsipKlien = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json || {};
      const dashPkArsip = (await api(sv.base, pk.cookie, 'GET', '/api/dashboard')).json || {};
      const cariArsip = await api(sv.base, admin.cookie, 'GET', '/api/klien?q=' + encodeURIComponent('UJI V134 ARSIP KLIEN'));
      const saranArsip = await api(sv.base, admin.cookie, 'GET', '/api/klien/saran-nama?q=' + encodeURIComponent('UJI V134 ARSIP KLIEN'));
      const detailKasubsiArsip = await api(sv.base, kasubsi.cookie, 'GET', '/api/klien/' + K6);
      const detailAdminArsip = await detail(admin.cookie, K6);
      const laporanArsip = (await api(sv.base, admin.cookie, 'GET', '/api/laporan?bulan=' + hariIni.slice(0, 7))).json || {};
      cek('Admin TU arsip klien: total Beranda -1, caseload PK -1, laporan ikut -1',
        arsipKlien.ok
        && dashArsipKlien.totalKlien === dashSebelumArsipKlien.totalKlien - 1
        && dashPkArsip.totalKlien === dashPkSebelum.totalKlien - 1
        && laporanArsip.totalKlien === dashArsipKlien.totalKlien,
        `total ${dashSebelumArsipKlien.totalKlien}->${dashArsipKlien.totalKlien} pk ${dashPkSebelum.totalKlien}->${dashPkArsip.totalKlien} laporan=${laporanArsip.totalKlien}`);
      cek('klien terarsip: pencarian + saran nama kosong, detail non-Admin 404, Admin tetap bisa buka berpenanda',
        Array.isArray(cariArsip.json) && cariArsip.json.length === 0
        && !((saranArsip.json || {}).saran || []).some(x => String(x.id) === String(K6))
        && detailKasubsiArsip.status === 404 && !!detailAdminArsip.arsip_pada,
        `cari=${Array.isArray(cariArsip.json) ? cariArsip.json.length : '?'} saran=${((saranArsip.json || {}).saran || []).length} detailKasubsi=${detailKasubsiArsip.status}`);
      const daftarArsip = (await api(sv.base, admin.cookie, 'GET', '/api/arsip?jenis=klien&q=' + encodeURIComponent('ARSIP KLIEN'))).json || {};
      cek('daftar Arsip Admin TU memuat klien terarsip + alasan + ringkasan',
        (daftarArsip.rows || []).some(x => String(x.id) === String(K6) && /salah buat/i.test(x.arsip_alasan || ''))
        && daftarArsip.ringkasan && daftarArsip.ringkasan.klien >= 1,
        JSON.stringify(daftarArsip).slice(0, 200));
      // Major 1 (verifikasi independen): handler tulis Registrasi ke
      // klien terarsip menjawab 409 jelas, Profil tetap 404 non-Admin.
      const layananArsip = await api(sv.base, kasubsi.cookie, 'POST', `/api/klien/${K6}/layanan`, { jenis_layanan: 'Litmas CB', tgl_mulai: hariIni });
      const tugasArsip = await api(sv.base, kasubsi.cookie, 'POST', '/api/tugas', { pk_id: ahmad.id, klien_id: K6, jenis_tugas: 'Litmas PB' });
      const ubahArsip = await api(sv.base, kasubsi.cookie, 'PUT', `/api/klien/${K6}/layanan/${assign6.json.kedudukan_id}`, { jenis_layanan: 'Litmas CB' });
      cek('klien terarsip: Kasubsi assign/tugas/ubah assign 409 berpesan jelas (Profil tetap 404)',
        layananArsip.status === 409 && /terarsip/i.test(layananArsip.json.error || '')
        && tugasArsip.status === 409 && /terarsip/i.test(tugasArsip.json.error || '')
        && ubahArsip.status === 409 && /terarsip/i.test(ubahArsip.json.error || '')
        && detailKasubsiArsip.status === 404,
        `layanan=${layananArsip.status} tugas=${tugasArsip.status} ubah=${ubahArsip.status} profil=${detailKasubsiArsip.status}`);
      // Major 2: detail alur + surat tugas klien terarsip 404 non-Admin.
      let alurK6 = null;
      {
        const dbx = dbBaca();
        alurK6 = dbx.prepare("SELECT id FROM alur_kasus WHERE klien_id IN (?, ?||'.0') ORDER BY id DESC LIMIT 1").get(String(K6), String(K6));
        dbx.close();
      }
      const alurKasubsi = alurK6 ? await api(sv.base, kasubsi.cookie, 'GET', '/api/alur/' + alurK6.id) : { status: 0 };
      const suratKasubsi = alurK6 ? await api(sv.base, kasubsi.cookie, 'GET', `/api/alur/${alurK6.id}/surat-tugas`) : { status: 0 };
      const alurAdmin = alurK6 ? await api(sv.base, admin.cookie, 'GET', '/api/alur/' + alurK6.id) : { status: 0, ok: false };
      cek('klien terarsip: detail alur + surat tugas 404 non-Admin, Admin TU tetap 200',
        !!alurK6 && alurKasubsi.status === 404 && suratKasubsi.status === 404 && alurAdmin.ok,
        `alur=${alurK6 && alurK6.id} kasubsi=${alurKasubsi.status} surat=${suratKasubsi.status} admin=${alurAdmin.status}`);
      // Minor 1: hitungan tahun Litmas ikut menyaring klien terarsip.
      const tahunTotal = async (cookie) => {
        const r = (await api(sv.base, cookie, 'GET', '/api/litmas/tahun')).json || {};
        return (r.tahun || []).reduce((a, x) => a + x.jumlah, 0) + (r.tanpaTahun || 0);
      };
      const tahunSaatArsip = await tahunTotal(admin.cookie);
      const tahunPkSaatArsip = await tahunTotal(pk.cookie);
      const arsipDuaKali = await api(sv.base, admin.cookie, 'POST', `/api/arsip/klien/${K6}`, {});
      cek('arsip dua kali ditolak 409', arsipDuaKali.status === 409, `=${arsipDuaKali.status}`);
      const pulihKlien = await api(sv.base, admin.cookie, 'POST', `/api/arsip/klien/${K6}/pulihkan`, {});
      const dashPulihKlien = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json || {};
      const detailKasubsiPulih = await api(sv.base, kasubsi.cookie, 'GET', '/api/klien/' + K6);
      cek('pulihkan klien: angka total kembali + detail bisa dibuka lagi',
        pulihKlien.ok && dashPulihKlien.totalKlien === dashSebelumArsipKlien.totalKlien
        && detailKasubsiPulih.ok,
        `${pulihKlien.teks} total=${dashPulihKlien.totalKlien} harap=${dashSebelumArsipKlien.totalKlien}`);
      const tahunSesudahPulih = await tahunTotal(admin.cookie);
      const tahunPkSesudahPulih = await tahunTotal(pk.cookie);
      cek('hitungan tahun Litmas menyaring klien terarsip (Admin + cabang PK), kembali sesudah pulih',
        tahunSesudahPulih === tahunSaatArsip + 1 && tahunPkSesudahPulih === tahunPkSaatArsip + 1,
        `admin ${tahunSaatArsip}->${tahunSesudahPulih} pk ${tahunPkSaatArsip}->${tahunPkSesudahPulih}`);
      // Minor 1b: Litmas terarsip juga keluar hitungan tahun.
      await api(sv.base, admin.cookie, 'POST', `/api/arsip/litmas/${lit6}`, { alasan: 'Uji tahun arsip' });
      const tahunLitmasArsip = await tahunTotal(admin.cookie);
      await api(sv.base, admin.cookie, 'POST', `/api/arsip/litmas/${lit6}/pulihkan`, {});
      const tahunLitmasPulih = await tahunTotal(admin.cookie);
      cek('hitungan tahun Litmas menyaring Litmas terarsip, kembali sesudah pulih',
        tahunLitmasPulih === tahunLitmasArsip + 1 && tahunLitmasPulih === tahunSesudahPulih,
        `arsip=${tahunLitmasArsip} pulih=${tahunLitmasPulih}`);

      // --- Arsip assign Pembimbingan terlanjur (kasus Fayhsa) ---
      console.log('== Arsip: assign Pembimbingan terlanjur dibersihkan ==');
      const K7 = await buatKlien('UJI V134 ARSIP ASSIGN', 'Dewasa', 'PB');
      const assign7 = await api(sv.base, kasubsi.cookie, 'POST', `/api/klien/${K7}/layanan`,
        { jenis_layanan: 'Pembimbingan', program: 'PB', tgl_mulai: hariIni });
      const ked7 = assign7.json.kedudukan_id;
      let d7 = await detail(admin.cookie, K7);
      cek('assign Pembimbingan terlanjur (status Pembimbingan)',
        assign7.ok && d7.status === 'Pembimbingan', `${assign7.teks} status=${d7.status}`);
      const arsipAssign = await api(sv.base, admin.cookie, 'POST', `/api/arsip/layanan/${ked7}`, { alasan: 'Salah assign, harusnya Litmas PB' });
      d7 = await detail(admin.cookie, K7);
      {
        const dbx = dbBaca();
        const akt = dbx.prepare("SELECT detail FROM aktivitas WHERE klien_id=? AND aksi='Data diarsipkan' ORDER BY id DESC LIMIT 1").get(K7);
        const ev = dbx.prepare("SELECT judul FROM alur_event e JOIN alur_kasus a ON a.id=e.alur_id WHERE a.klien_id IN (?, ?||'.0') AND e.jenis='ARSIP' ORDER BY e.id DESC LIMIT 1").get(String(K7), String(K7));
        dbx.close();
        cek('arsip assign: kedudukan hilang dari Profil, status Registrasi, bukan pembimbingan, audit aktivitas+alur tercatat',
          arsipAssign.ok && (d7.kedudukan || []).length === 0 && d7.status === 'Registrasi'
          && d7.keaktifan === 'litmas_saja' && !!akt && /Salah assign/.test(akt.detail) && !!ev,
          `${arsipAssign.teks} ked=${(d7.kedudukan || []).length} status=${d7.status} keaktifan=${d7.keaktifan} akt=${akt && akt.detail} ev=${ev && ev.judul}`);
      }
      const pulihAssign = await api(sv.base, admin.cookie, 'POST', `/api/arsip/layanan/${ked7}/pulihkan`, {});
      d7 = await detail(admin.cookie, K7);
      cek('pulihkan assign: kedudukan Aktif + status Pembimbingan kembali',
        pulihAssign.ok && (d7.kedudukan || []).some(x => String(x.id) === String(ked7) && x.status === 'Aktif')
        && d7.status === 'Pembimbingan',
        `${pulihAssign.teks} status=${d7.status}`);
      await api(sv.base, admin.cookie, 'POST', `/api/arsip/layanan/${ked7}`, { alasan: 'Salah assign, harusnya Litmas PB' });
      const assign7b = await api(sv.base, kasubsi.cookie, 'POST', `/api/klien/${K7}/layanan`,
        { jenis_layanan: 'Litmas PB', pemohon: 'Lapas Uji', tgl_mulai: hariIni });
      const tunjuk7 = await api(sv.base, kasubsi.cookie, 'POST', '/api/tugas',
        { pk_id: ahmad.id, klien_id: K7, litmas_id: assign7b.json.litmas_id, kedudukan_id: assign7b.json.kedudukan_id, jenis_tugas: 'Litmas PB' });
      {
        const dbx = dbBaca();
        const sprint = dbx.prepare('SELECT id, status FROM surat_perintah WHERE litmas_id=? ORDER BY id DESC LIMIT 1').get(assign7b.json.litmas_id);
        const log = dbx.prepare("SELECT status FROM pengingat_log WHERE litmas_id=? AND jenis='PENUNJUKAN' ORDER BY id DESC LIMIT 1").get(assign7b.json.litmas_id);
        dbx.close();
        d7 = await detail(admin.cookie, K7);
        cek('sesudah arsip assign salah: assign Litmas PB bersih + tunjuk PK memicu sprint + pengingat DILEWATI, status Litmas',
          assign7b.ok && tunjuk7.ok && !!sprint && !!log && log.status === 'DILEWATI'
          && d7.status === 'Litmas' && d7.keaktifan === 'belum_aktif',
          `${assign7b.teks} ${tunjuk7.teks} sprint=${sprint && sprint.status} log=${log && log.status} status=${d7.status} keaktifan=${d7.keaktifan}`);
      }

      // --- Gerbang arsip jalur tulis: bukti + jadwal sidang ---
      // Temuan verifikasi putaran 2: POST bukti tidak lewat
      // alurUntukUser, PK pemilik bisa menambah bukti pada alur yang
      // klien/kedudukan/Litmasnya terarsip. Kini non-Admin 404 untuk
      // ketiga varian, Admin TU tetap bisa, alur normal tidak tertolak.
      console.log('== Gerbang arsip: bukti alur + jadwal sidang ==');
      let alurK1 = null;
      {
        const dbx = dbBaca();
        alurK1 = dbx.prepare("SELECT * FROM alur_kasus WHERE klien_id IN (?, ?||'.0') ORDER BY id DESC LIMIT 1").get(String(K1), String(K1));
        dbx.close();
      }
      cek('alur K1 tertaut klien + kedudukan + Litmas, PK pemilik Ahmad, masih BERJALAN',
        !!alurK1 && String(alurK1.kedudukan_id) === String(ked1) && String(alurK1.litmas_id) === String(lit1)
        && Number(alurK1.pk_id) === Number(ahmad.id) && alurK1.status === 'BERJALAN',
        JSON.stringify(alurK1));
      const jumlahBukti = () => {
        const dbx = dbBaca();
        const n = dbx.prepare('SELECT COUNT(*) c FROM bukti_pelaksanaan WHERE alur_id=?').get(alurK1.id).c;
        dbx.close();
        return n;
      };
      const buktiNormal = await api(sv.base, pk.cookie, 'POST', `/api/alur/${alurK1.id}/bukti`,
        { judul: 'Bukti normal uji v134', catatan: 'Alur normal tidak tertolak gerbang arsip' });
      cek('bukti alur normal oleh PK pemilik 200', buktiNormal.ok, buktiNormal.teks);
      for (const [jenisArsip, idArsip, label] of [['klien', K1, 'klien'], ['layanan', ked1, 'kedudukan'], ['litmas', lit1, 'Litmas']]) {
        await api(sv.base, admin.cookie, 'POST', `/api/arsip/${jenisArsip}/${idArsip}`, { alasan: 'Uji gerbang bukti terarsip' });
        const sebelum = jumlahBukti();
        const buktiPk = await api(sv.base, pk.cookie, 'POST', `/api/alur/${alurK1.id}/bukti`,
          { judul: `Bukti ${label} terarsip uji v134` });
        const sesudahPk = jumlahBukti();
        const buktiAdmin = await api(sv.base, admin.cookie, 'POST', `/api/alur/${alurK1.id}/bukti`,
          { judul: `Bukti audit Admin ${label} terarsip uji v134` });
        await api(sv.base, admin.cookie, 'POST', `/api/arsip/${jenisArsip}/${idArsip}/pulihkan`, {});
        cek(`bukti ${label} terarsip: PK pemilik 404 tanpa baris baru, Admin TU tetap 200`,
          buktiPk.status === 404 && sesudahPk === sebelum && buktiAdmin.ok && jumlahBukti() === sebelum + 1,
          `pk=${buktiPk.status} bukti ${sebelum}->${sesudahPk} admin=${buktiAdmin.status}`);
      }
      // Jadwal sidang: Litmas diselesaikan + lolos anev dulu supaya
      // alur masuk antrean TPP; saat Litmas terarsip jadwal ditolak
      // 404 tanpa sidang tercipta, sesudah pulih jadwal normal 200.
      // v1.31 — noreg 2027 supaya masuk gerbang anev (<=2026
      // dianggap lulus); penulis memilih PK Madya, pemeriksa
      // mengklaim/menerima, lalu memutuskan LAYAK.
      const litSelesai = await api(sv.base, pk.cookie, 'PUT', `/api/litmas/${lit1}`, { status: 'Selesai', no_permintaan: '999/Lit.PB/01/I/2027' });
      const anevAssign = await api(sv.base, pk.cookie, 'POST', `/api/litmas/${lit1}/anev/assign`, { pemeriksa_id: Number(pemeriksaInfo.lastInsertRowid) });
      const anevKlaim = await api(sv.base, pemeriksa.cookie, 'POST', `/api/litmas/${lit1}/anev/klaim`, {});
      const anevPutus = await api(sv.base, pemeriksa.cookie, 'POST', `/api/litmas/${lit1}/anev`, { hasil: 'LAYAK_SIDANG', catatan: 'Layak sidang uji v134' });
      await api(sv.base, admin.cookie, 'POST', `/api/arsip/litmas/${lit1}`, { alasan: 'Uji gerbang jadwal sidang terarsip' });
      const jadwalArsip = await api(sv.base, pk.cookie, 'POST', `/api/alur/${alurK1.id}/jadwal-sidang`,
        { tanggal: hariIni, tempat: 'Ruang Sidang Uji' });
      let sidangLit1 = -1;
      {
        const dbx = dbBaca();
        sidangLit1 = dbx.prepare("SELECT COUNT(*) c FROM sidang_klien WHERE litmas_id IN (?, ?||'.0')").get(String(lit1), String(lit1)).c;
        dbx.close();
      }
      await api(sv.base, admin.cookie, 'POST', `/api/arsip/litmas/${lit1}/pulihkan`, {});
      cek('jadwal-sidang Litmas terarsip ditolak 404 PK pemilik, tanpa sidang tercipta',
        litSelesai.ok && anevAssign.ok && anevKlaim.ok && anevPutus.ok && jadwalArsip.status === 404 && sidangLit1 === 0,
        `selesai=${litSelesai.status} assign=${anevAssign.status} klaim=${anevKlaim.status} anev=${anevPutus.status} jadwal=${jadwalArsip.status} sidang=${sidangLit1}`);
      const jadwalNormal = await api(sv.base, pk.cookie, 'POST', `/api/alur/${alurK1.id}/jadwal-sidang`,
        { tanggal: hariIni, tempat: 'Ruang Sidang Uji' });
      cek('jadwal-sidang normal sesudah pulih 200 + sidang_id',
        jadwalNormal.ok && !!jadwalNormal.json.sidang_id, jadwalNormal.teks);

      // --- Dashboard akhir ---
      console.log('== Dashboard akhir ==');
      const dash1 = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json || {};
      console.log(`  dashboard akhir: total=${dash1.totalKlien} aktif=${dash1.klienAktif} berakhir=${dash1.klienBerakhir} (bebas murni=${dash1.klienBebasMurni}) belum=${dash1.klienBelumAktif} litmas saja=${dash1.klienLitmasSaja}`);
      cek('total bertambah tepat 7 klien uji (arsip/pulih bersih) + kategori menjumlah total',
        dash1.totalKlien === dash0.totalKlien + 7
        && dash1.klienAktif + dash1.klienBerakhir + dash1.klienBelumAktif + dash1.klienLitmasSaja === dash1.totalKlien,
        `awal=${dash0.totalKlien} akhir=${dash1.totalKlien}`);
      cek('klien uji Litmas tidak menambah Aktif pembimbingan',
        dash1.klienAktif === dash0.klienAktif,
        `aktif awal=${dash0.klienAktif} akhir=${dash1.klienAktif}`);
    } finally {
      await sv.berhenti();
    }
  } finally {
    rmSync(sandbox, { recursive: true, force: true });
  }
}

console.log(`\n== HASIL v1.34: ${lulus} lulus, ${gagal} gagal ==`);
process.exit(gagal ? 1 : 0);
