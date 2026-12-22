// Uji v1.83 — Badge Tugas PK = progres Litmas di semua permukaan
// (screenshot Fayhsa 17 Des 2026: kartu Tugas PK "Laksanakan
// Litmas PB, Tenggat 22 Des 2026" ber-badge Tugas Selesai padahal
// Litmas belum final Srikandi). Akar: kartu Tugas PK Detail
// Registrasi membaca status tugas tersimpan mentah, mengabaikan
// progres_litmas_label server v1.80; permukaan sama: Tugas Saya,
// Detail Tugas, Tugas PK pejabat, kedudukan Detail Registrasi +
// wizard. Kini satu sumber server tampilanTugasV183 (episode
// Litmas langsung/kedudukan/registrasi, Alur Selesai hanya
// sesudah PDF laporan final Srikandi ter-upload v1.77) + satu
// pintu badge UI tugasBadgeHTML. Tanpa Playwright: statis +
// unit badge asli + server sandbox.
// Jalankan dari root salinan uji: node tools/test-v183.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const app = readFileSync('public/app.js', 'utf8');
const srv = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8') + '\n' + readFileSync('AGENTS-arsip-riwayat.md', 'utf8'); // v2.09 AGENTS ringkas + arsip riwayat
const seg = (a, b) => app.slice(app.indexOf(a), app.indexOf(b));

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.85';"));
cek('definisi v1.83 di AGENTS.md sesudah v1.82, sebelum Sebelum push',
  agents.indexOf('## Definisi v1.83') > agents.indexOf('## Definisi v1.82')
  && agents.indexOf('## Definisi v1.83') < agents.indexOf('## Sebelum push')
  && agents.includes('Badge Tugas PK = Progres Litmas'));

console.log('== Statis: satu pintu badge, tidak ada status mentah ==');
cek('tidak ada permukaan membaca tugasStatusBadge(t.status) mentah',
  !app.includes('tugasStatusBadge(t.status)'));
cek('tugasBadgeHTML satu definisi, dipakai 5 permukaan tugas',
  (app.match(/function tugasBadgeHTML\(t\)/g) || []).length === 1
  && (app.match(/\$\{tugasBadgeHTML\(t\)\}/g) || []).length === 5,
  String((app.match(/\$\{tugasBadgeHTML\(t\)\}/g) || []).length));
const segRegDetail = seg('async function renderRegistrasiDetail(v, id)', '/* ---------- Wizard Registrasi');
cek('kartu Tugas PK Detail Registrasi (screenshot) ber-badge progres',
  segRegDetail.includes('<h3>Tugas PK</h3>') && segRegDetail.includes('${tugasBadgeHTML(t)}')
  && !segRegDetail.includes('tugasStatusBadge'));
cek('kedudukan Detail Registrasi berlabel labelStatusKedudukan (bukan Aktif mentah)',
  segRegDetail.includes('labelStatusKedudukan(k, x)')
  && !segRegDetail.includes("esc(x.status_turunan || x.status || 'Aktif')"));
const segTugasSaya = seg('function renderTugasSayaTable()', 'function openDetailTugasModal(id)');
const segDetailTugas = seg('function openDetailTugasModal(id)', 'async function tugasSetStatus');
const segTugasPK = seg('function renderTugasPKTable()', 'function openAlihTugasModal(id)');
const segProfilTugas = seg('function tugasSectionHTML(k)', 'function openPenjaminModal(kid)');
cek('Tugas Saya + Detail Tugas + Tugas PK pejabat + Profil 360 badge yang sama',
  segTugasSaya.includes('${tugasBadgeHTML(t)}') && segDetailTugas.includes('${tugasBadgeHTML(t)}')
  && segTugasPK.includes('${tugasBadgeHTML(t)}') && segProfilTugas.includes('${tugasBadgeHTML(t)}'));
cek('baris tahap tidak mengulang label progres; Selesai <tgl> hanya Alur Selesai',
  segTugasSaya.includes('!t.progres_litmas_label && tahapTugasRingkas(t)')
  && segTugasSaya.includes("t.progres_litmas_label === 'Alur Selesai'")
  && segDetailTugas.includes("t.progres_litmas_label === 'Alur Selesai'"));
const segBeranda = seg('function dashboardRegTugasHTML(d)', '/* ---------- Antrean Registrasi');
cek('Beranda/dashboard pejabat bersih: hanya tugas BARU + urgensi, tanpa badge status',
  segBeranda.includes('urgencyBadge(t.deadline)') && !segBeranda.includes('tugasBadgeHTML')
  && !segBeranda.includes('tugasStatusBadge'));
cek('daftar layanan wizard (normal + Ubah Data) label kedudukan yang sama',
  (app.match(/labelStatusKedudukan\(k, x\)/g) || []).length >= 6,
  String((app.match(/labelStatusKedudukan\(k, x\)/g) || []).length));
cek('server satu sumber tampilanTugasV183 + resolusi episode',
  srv.includes('function litmasUntukTugasV183(t)') && srv.includes('function tampilanTugasV183(t)')
  && srv.includes("laporanFinalTeruploadV177(lit.id)")
  && (srv.match(/const tampilanTugas = tampilanTugasV183\(t\);/g) || []).length === 3,
  String((srv.match(/const tampilanTugas = tampilanTugasV183\(t\);/g) || []).length));
cek('server membawa progres/status turunan di klienDetail + daftar + detail tugas',
  (srv.match(/progres_litmas_label:/g) || []).length >= 3
  && srv.includes('status_tersimpan: t.status') && srv.includes('litmas_episode_id:'));

cek('server pemetaan REG + enrichment semua respons API satu pintu',
  srv.includes('function petakanRegLamaV183(reg, sumber = {})')
  && srv.includes('function sumberPetakanRegV183(k, reg)')
  && srv.includes('v.no_registrasi_tampil = tampil')
  && app.includes('function petakanRegLamaUI(reg, k)')
  && app.includes('if (k.no_registrasi_tampil) return String(k.no_registrasi_tampil);'));
cek('permukaan mentah toast/klien mirip/filter cari lewat noRegTampil',
  !app.includes("esc(k.no_register_lama || k.no_registrasi")
  && !app.includes("' — Nomor Registrasi ' + d.no_registrasi")
  && app.includes('r.penjamin_nama, r.penjamin_hubungan, regLayananJenis(r)'));

cek('menu Registrasi: kartu statistik dihapus v1.87, filter kategori/penjamin/layanan tetap',
  !app.includes('function regStatistikHTML(rows)') && !app.includes('id="regStatistik"')
  && !app.includes('regFilterStatistik')
  && app.includes('id="regFilterKategori"') && app.includes('id="regFilterPenjamin"')
  && app.includes('id="regFilterLayanan"')
  && app.includes('Cari klien / no registrasi / penjamin / layanan…')
  && srv.includes('penjamin_status:') && srv.includes('layanan_jenis: r.layanan_jenis'));
const unitStat = new Function('REGF',
  seg('function regPenjaminStatus(r)', 'async function renderRegistrasi(v)')
  + '; return { regStatistik };')({ kategori: '', penjamin: '', layanan: '' });
{
  const st = unitStat.regStatistik([
    { klien_kategori: 'Dewasa', penjamin_nama: 'Pj A', layanan_jenis: 'Litmas PB' },
    { klien_kategori: 'Anak', layanan_jenis: 'Litmas PB' },
    { klien_kategori: null, penjamin_dilewati: 1 },
    { klien_kategori: 'Dewasa', penjamin_status: 'BELUM', layanan_jenis: 'Pendampingan' },
  ]);
  cek('unit statistik: kategori/penjamin/layanan terhitung dari baris yang sama',
    st.total === 4 && st.kategori.Dewasa === 2 && st.kategori.Anak === 1 && st.kategori.TANPA === 1
    && st.penjamin.ADA === 1 && st.penjamin.BELUM === 2 && st.penjamin.DILEWATI === 1
    && st.layanan[0][0] === 'Litmas PB' && st.layanan[0][1] === 2
    && st.layanan.some(([j, n]) => j === 'Belum assign' && n === 1),
    JSON.stringify(st));
}

console.log('== Unit: tugasBadgeHTML asli ==');
const unit = new Function('esc',
  seg('function tugasStatusBadge(s)', '/* v1.4 (butir 4)')
  + '; return { tugasBadgeHTML, tugasStatusBadge };')(
  (v) => String(v == null ? '' : v));
cek('progres Pelaksanaan PK tampil, bukan Tugas Selesai',
  unit.tugasBadgeHTML({ status: 'SELESAI', progres_litmas_label: 'Pelaksanaan PK' })
    === '<span class="badge info">Pelaksanaan PK</span>');
cek('progres Anev/Sidang TPP/Final Srikandi tampil apa adanya',
  unit.tugasBadgeHTML({ status: 'SELESAI', progres_litmas_label: 'Anev' }).includes('>Anev<')
  && unit.tugasBadgeHTML({ status: 'SELESAI', progres_litmas_label: 'Sidang TPP' }).includes('>Sidang TPP<')
  && unit.tugasBadgeHTML({ status: 'SELESAI', progres_litmas_label: 'Litmas Final Pengiriman Srikandi' })
    .includes('>Litmas Final Pengiriman Srikandi<'));
cek('Alur Selesai badge hijau sesudah final ter-upload',
  unit.tugasBadgeHTML({ status: 'SELESAI', progres_litmas_label: 'Alur Selesai' })
    === '<span class="badge ">Alur Selesai</span>');
cek('tugas non-Litmas tetap badge status tugas',
  unit.tugasBadgeHTML({ status: 'SELESAI' }) === '<span class="badge">Tugas Selesai</span>'
  && unit.tugasBadgeHTML({ status: 'DIPROSES' }) === '<span class="badge info">Tugas Diproses</span>'
  && unit.tugasBadgeHTML({ status: 'BARU' }) === '<span class="badge warn">Tugas Baru</span>');
const unitKed = new Function(
  seg('function labelStatusKedudukan(k, x)', 'function kedudukanSectionHTML(k)')
  + '; return { labelStatusKedudukan };')();
cek('kedudukan Litmas PB klien aktif: progres server, bukan Aktif (tambahan Fayhsa)',
  unitKed.labelStatusKedudukan({ keaktifan: 'aktif' },
    { jenis: 'Litmas PB', status: 'Aktif', status_label_turunan: 'Anev' }) === 'Anev'
  && unitKed.labelStatusKedudukan({ keaktifan: 'aktif' },
    { jenis: 'Litmas PB', status: 'Aktif', status_label_turunan: 'Litmas Final Pengiriman Srikandi' })
    === 'Litmas Final Pengiriman Srikandi');
cek('kedudukan Litmas PB label server kosong: cadangan Pelaksanaan PK, tetap bukan Aktif',
  unitKed.labelStatusKedudukan({ keaktifan: 'aktif' },
    { jenis: 'Litmas PB', status: 'Aktif', status_label_turunan: null }) === 'Pelaksanaan PK'
  && unitKed.labelStatusKedudukan({ keaktifan: 'belum_aktif' },
    { jenis: 'Litmas PB', status: 'Aktif' }) === 'Pelaksanaan PK');
cek('kedudukan pembimbingan klien aktif tetap Aktif; Litmas Selesai tetap Selesai',
  unitKed.labelStatusKedudukan({ keaktifan: 'aktif' },
    { jenis: 'Pembimbingan', status: 'Aktif' }) === 'Aktif'
  && unitKed.labelStatusKedudukan({ keaktifan: 'belum_aktif' },
    { jenis: 'Litmas PB', status: 'Selesai', status_label_turunan: 'Anev' }) === 'Selesai');
cek('status turunan mengalahkan status tersimpan mentah',
  unit.tugasBadgeHTML({ status: 'SELESAI', status_turunan: 'DIPROSES' })
    === '<span class="badge info">Tugas Diproses</span>');

const unitReg = new Function(
  seg('const POLA_NOMOR_REGISTER_RESMI_UI', '// v1.22 — lencana CONTOH')
  + '; return { noRegTampil, petakanRegLamaUI };')();
cek('REG Dewasa terpetakan standar: urut digit utuh + DW + bulan daftar',
  unitReg.noRegTampil({ no_registrasi: 'REG-2026-053490', kategori: 'Dewasa', tgl_daftar: '2026-12-10' })
    === '53490/DW/XII/2026');
cek('REG Anak <12 terbukti = AB; Anak >=12 = AN; program bawah-12 = AB',
  unitReg.noRegTampil({ no_registrasi: 'REG-2026-000123', kategori: 'Anak', tgl_lahir: '2018-03-01', tgl_daftar: '2026-01-15' })
    === '0123/AB/I/2026'
  && unitReg.noRegTampil({ no_registrasi: 'REG-2026-000124', kategori: 'Anak', tgl_lahir: '2010-03-01', tgl_daftar: '2026-02-15' })
    === '0124/AN/II/2026'
  && unitReg.noRegTampil({ no_registrasi: 'REG-2027-7', kategori: 'Anak', jenis_program: 'ANAK_DI_BAWAH_12', tgl_daftar: '2027-09-01' })
    === '0007/AB/IX/2027');
cek('nomor standar resmi menang; nomor lama asli tetap; tampil server menang',
  unitReg.noRegTampil({ no_registrasi: 'REG-2026-053490', no_register_lama: '0007/DW/XII/2026' }) === '0007/DW/XII/2026'
  && unitReg.noRegTampil({ no_registrasi: 'REG-2026-9', no_register_lama: 'PB.123/2025' }) === 'PB.123/2025'
  && unitReg.noRegTampil({ no_registrasi: 'REG-2026-053490', no_registrasi_tampil: '53490/DW/XII/2026' }) === '53490/DW/XII/2026');
cek('REG tanpa kategori/tanggal tetap format standar (DW/I), bukan REG mentah',
  unitReg.noRegTampil({ no_registrasi: 'REG-2026-053490' }) === '53490/DW/I/2026');

// ---------- server sandbox ----------
console.log('== Server sandbox: pola screenshot + episode + final ==');
const akar = process.cwd();
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v183-'));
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
  const port = 33183 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v183', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
const rowsDari = (j) => (j && (j.rows || j.data || (Array.isArray(j) ? j : []))) || [];

const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  await api(sv.base, admin.cookie, 'POST', '/api/users',
    { username: 'pk183', password: 'uji12345', nama: 'PK Contoh 183',
      peran: 'PK', seksi: 'BKD', nip: '199001012020012183', jabatan_fungsional: 'PK_MUDA' });
  const pk = await login(sv.base, 'pk183', 'uji12345');
  cek('login admin + PK contoh', admin.ok && pk.ok);

  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const buatKlien = (nama, noReg) => db.prepare(
    `INSERT INTO klien (nama,kategori,no_registrasi,jenis_program,pk_id)
     VALUES (?,'Dewasa',?,'PB',?)`).run(nama, noReg, pk.id).lastInsertRowid;
  const buatLitmas = (klienId, no, jenis = 'PB', status = 'Diproses') => db.prepare(
    `INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,status,jenis_litmas,pk_id)
     VALUES (?,?,'Lapas Contoh 183','2026-12-10',?,?,?)`).run(klienId, no, status, jenis, pk.id).lastInsertRowid;
  const buatKed = (klienId, jenis, program) => db.prepare(
    `INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,pk_id,status)
     VALUES (?,'PASCA_AJUDIKASI',?,?,?,'Aktif')`).run(klienId, jenis, program, pk.id).lastInsertRowid;
  const buatAlur = (klienId, kedId, litId, regId, tahap = 'PELAKSANAAN', status = 'BERJALAN') => db.prepare(
    `INSERT INTO alur_kasus (klien_id,registrasi_id,kedudukan_id,litmas_id,jenis_usulan,tahap,status,pk_id)
     VALUES (?,?,?,?, 'PB',?,?,?)`).run(klienId, regId, kedId, litId, tahap, status, pk.id).lastInsertRowid;
  const buatTugas = (klienId, litId, kedId, regId, jenisTugas) => db.prepare(
    `INSERT INTO tugas_pk (pk_id,klien_id,litmas_id,kedudukan_id,registrasi_id,jenis_tugas,deadline,status,tgl_selesai)
     VALUES (?,?,?,?,?,?,'2026-12-22','SELESAI','2026-12-16')`)
    .run(pk.id, klienId, litId, kedId, regId, jenisTugas).lastInsertRowid;

  // A: pola screenshot persis — Laksanakan Litmas PB, tenggat
  // 22 Des 2026, tugas tersimpan SELESAI, Litmas Diproses, belum
  // ada finalisasi/upload laporan final sama sekali.
  const kA = buatKlien('Klien Contoh 183A', 'REG-2026-183A');
  const lA = buatLitmas(kA, '1831/Lit.PB/10/XII/2026');
  const kedA = buatKed(kA, 'Litmas PB', 'PB');
  const regA = db.prepare(`INSERT INTO registrasi (klien_id,kedudukan_id,jenis_masuk,tahap,tgl_diterima,pemohon)
    VALUES (?,?,'PERMINTAAN_LITMAS','SELESAI','2026-12-10','Lapas Contoh 183')`).run(kA, kedA).lastInsertRowid;
  buatAlur(kA, kedA, lA, regA);
  const tA = buatTugas(kA, lA, kedA, regA, 'Laksanakan Litmas PB');
  // B: tugas hanya membawa kedudukan (litmas_id kosong).
  const kB = buatKlien('Klien Contoh 183B', 'REG-2026-183B');
  const lB = buatLitmas(kB, '1832/Lit.CB/10/XII/2026', 'CB');
  const kedB = buatKed(kB, 'Litmas CB', 'CB');
  buatAlur(kB, kedB, lB, null);
  const tB = buatTugas(kB, null, kedB, null, 'Laksanakan Litmas CB');
  // C: tugas hanya membawa registrasi episode Litmas.
  const kC = buatKlien('Klien Contoh 183C', 'REG-2026-183C');
  const lC = buatLitmas(kC, '1833/Lit.PB/10/XII/2026');
  const kedC = buatKed(kC, 'Litmas PB', 'PB');
  const regC = db.prepare(`INSERT INTO registrasi (klien_id,kedudukan_id,jenis_masuk,tahap,tgl_diterima,pemohon)
    VALUES (?,?,'PERMINTAAN_LITMAS','SELESAI','2026-12-10','Lapas Contoh 183')`).run(kC, kedC).lastInsertRowid;
  buatAlur(kC, kedC, lC, regC);
  const tC = buatTugas(kC, null, null, regC, 'Laksanakan Litmas PB');
  // D: laporan final Srikandi SUDAH ter-upload -> Alur Selesai sah.
  const kD = buatKlien('Klien Contoh 183D', 'REG-2026-183D');
  const lD = buatLitmas(kD, '1834/Lit.PB/10/XII/2026', 'PB', 'Selesai');
  const kedD = buatKed(kD, 'Litmas PB', 'PB');
  buatAlur(kD, kedD, lD, null, 'FINALISASI');
  const tD = buatTugas(kD, lD, kedD, null, 'Laksanakan Litmas PB');
  const sidD = db.prepare(`INSERT INTO sidang_tpp (no_sidang,tanggal,status)
    VALUES ('SID-183D','2026-12-15','Selesai')`).run().lastInsertRowid;
  const skD = db.prepare(`INSERT INTO sidang_klien (sidang_id,klien_id,litmas_id,keputusan)
    VALUES (?,?,?,'Disetujui')`).run(sidD, kD, lD).lastInsertRowid;
  const dokD = db.prepare(`INSERT INTO dokumen (klien_id,litmas_id,jenis,nama_asli,nama_file,uploaded_by)
    VALUES (?,?,'Laporan Sidang TPP Srikandi','final-183.pdf','final-183.pdf',?)`).run(kD, lD, pk.id).lastInsertRowid;
  const finD = db.prepare(`INSERT INTO finalisasi_laporan (sidang_id,litmas_id,status,tgl_kirim_srikandi,nomor_surat_keluar,dokumen_id)
    VALUES (?,?,'SELESAI','2026-12-16','B-183/2026',?)`).run(sidD, lD, dokD).lastInsertRowid;
  db.prepare(`INSERT INTO finalisasi_peserta (finalisasi_id,sidang_klien_id,litmas_id,klien_id,status,tgl_kirim_srikandi)
    VALUES (?,?,?,?, 'SELESAI','2026-12-16')`).run(finD, skD, lD, kD);
  // E: tugas non-Litmas (Pembimbingan) selesai -> tetap Tugas Selesai.
  const kE = buatKlien('Klien Contoh 183E', 'REG-2026-183E');
  const kedE = buatKed(kE, 'Pembimbingan', 'PB');
  const tE = buatTugas(kE, null, kedE, null, 'Pembimbingan PB');
  // F: sudah catat kirim Srikandi, PDF final BELUM ter-upload.
  const kF = buatKlien('Klien Contoh 183F', 'REG-2026-183F');
  const lF = buatLitmas(kF, '1836/Lit.PB/10/XII/2026', 'PB', 'Selesai');
  const kedF = buatKed(kF, 'Litmas PB', 'PB');
  buatAlur(kF, kedF, lF, null, 'FINALISASI');
  const tF = buatTugas(kF, lF, kedF, null, 'Laksanakan Litmas PB');
  const sidF = db.prepare(`INSERT INTO sidang_tpp (no_sidang,tanggal,status)
    VALUES ('SID-183F','2026-12-15','Selesai')`).run().lastInsertRowid;
  const skF = db.prepare(`INSERT INTO sidang_klien (sidang_id,klien_id,litmas_id,keputusan)
    VALUES (?,?,?,'Disetujui')`).run(sidF, kF, lF).lastInsertRowid;
  const finF = db.prepare(`INSERT INTO finalisasi_laporan (sidang_id,litmas_id,status,tgl_kirim_srikandi)
    VALUES (?,?,'DIKIRIM_SRIKANDI','2026-12-16')`).run(sidF, lF).lastInsertRowid;
  db.prepare(`INSERT INTO finalisasi_peserta (finalisasi_id,sidang_klien_id,litmas_id,klien_id,status,tgl_kirim_srikandi)
    VALUES (?,?,?,?, 'DIKIRIM_SRIKANDI','2026-12-16')`).run(finF, skF, lF, kF);
  // G: kedudukan Litmas PB Aktif tanpa baris Litmas/alur sama
  // sekali (data lama) — label server tidak boleh kosong/Aktif.
  const kG = buatKlien('Klien Contoh 183G', 'REG-2026-183G');
  const kedG = buatKed(kG, 'Litmas PB', 'PB');
  // H: kedudukan Litmas PB, Litmas hanya tertaut lewat tugas
  // kedudukan (tanpa alur) — progres dari Litmas itu.
  const kH = buatKlien('Klien Contoh 183H', 'REG-2026-183H');
  const lH = buatLitmas(kH, '1838/Lit.PB/10/XII/2026');
  const kedH = buatKed(kH, 'Litmas PB', 'PB');
  buatTugas(kH, lH, kedH, null, 'Laksanakan Litmas PB');
  // I-L: pemetaan REG tampilan (tambahan Fayhsa).
  const kI = db.prepare(`INSERT INTO klien (nama,kategori,no_registrasi,jenis_program,pk_id,tgl_daftar)
    VALUES ('Klien Contoh 183I','Dewasa','REG-2026-053490','PB',?,'2026-12-10')`).run(pk.id).lastInsertRowid;
  const lI = buatLitmas(kI, '1839/Lit.PB/10/XII/2026');
  const kedI = buatKed(kI, 'Litmas PB', 'PB');
  const regI = db.prepare(`INSERT INTO registrasi (klien_id,kedudukan_id,jenis_masuk,tahap,tgl_diterima,pemohon)
    VALUES (?,?,'PERMINTAAN_LITMAS','SELESAI','2026-12-10','Lapas Contoh 183')`).run(kI, kedI).lastInsertRowid;
  buatAlur(kI, kedI, lI, regI);
  const tI = buatTugas(kI, lI, kedI, regI, 'Laksanakan Litmas PB');
  const kJ = db.prepare(`INSERT INTO klien (nama,kategori,no_registrasi,jenis_program,pk_id,tgl_lahir,tgl_daftar)
    VALUES ('Anak Contoh 183J','Anak','REG-2026-000123','PB',?,'2018-03-01','2026-01-15')`).run(pk.id).lastInsertRowid;
  const kK = db.prepare(`INSERT INTO klien (nama,kategori,no_registrasi,no_register_lama,jenis_program,pk_id,tgl_daftar)
    VALUES ('Klien Contoh 183K','Dewasa','REG-2026-000999','PB.123/2025','PB',?,'2026-12-10')`).run(pk.id).lastInsertRowid;
  const kL = db.prepare(`INSERT INTO klien (nama,kategori,no_registrasi,jenis_program,pk_id,tgl_daftar)
    VALUES ('Klien Contoh 183L','Dewasa','0011/DW/XII/2026','PB',?,'2026-12-10')`).run(pk.id).lastInsertRowid;
  db.prepare(`INSERT INTO penjamin (klien_id,nama,hubungan,status)
    VALUES (?,'Penjamin Contoh 183I','Istri','Aktif')`).run(kI);
  const regJ = db.prepare(`INSERT INTO registrasi (klien_id,jenis_masuk,tahap,tgl_diterima,pemohon)
    VALUES (?,'PERMINTAAN_LITMAS','TERDAFTAR','2026-01-15','Pengadilan Contoh 183')`).run(kJ).lastInsertRowid;
  const regK = db.prepare(`INSERT INTO registrasi (klien_id,jenis_masuk,tahap,tgl_diterima,pemohon,penjamin_dilewati,penjamin_dilewati_alasan)
    VALUES (?,'PERMINTAAN_LITMAS','PENJAMIN','2026-12-10','Lapas Contoh 183',1,'Uji dilewati 183')`).run(kK).lastInsertRowid;
  db.close();

  // Detail Registrasi A (permukaan screenshot) + Profil 360 A.
  const regDetA = (await api(sv.base, admin.cookie, 'GET', `/api/registrasi/${regA}`)).json;
  const tugasRegA = ((regDetA.klien || {}).tugas || []).find(t => Number(t.id) === Number(tA)) || {};
  cek('Detail Registrasi A: tugas berlabel Pelaksanaan PK, bukan Tugas Selesai',
    tugasRegA.jenis_tugas === 'Laksanakan Litmas PB' && tugasRegA.deadline === '2026-12-22'
    && tugasRegA.progres_litmas_label === 'Pelaksanaan PK'
    && tugasRegA.status_tampilan === 'Pelaksanaan PK'
    && tugasRegA.status_turunan === 'DIPROSES',
    JSON.stringify(tugasRegA).slice(0, 300));
  const kedRegA = ((regDetA.klien || {}).kedudukan || []).find(x => Number(x.id) === Number(kedA)) || {};
  cek('Detail Registrasi A: kedudukan Litmas berlabel progres, bukan Aktif',
    kedRegA.status_label_turunan === 'Pelaksanaan PK', JSON.stringify(kedRegA).slice(0, 200));
  const detA = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${kA}`)).json;
  const tugasProfilA = (detA.tugas || []).find(t => Number(t.id) === Number(tA)) || {};
  cek('Profil 360 A: label sama persis dengan Detail Registrasi',
    tugasProfilA.progres_litmas_label === tugasRegA.progres_litmas_label
    && tugasProfilA.status_tampilan === 'Pelaksanaan PK');

  // Daftar tugas: admin (Tugas PK pejabat) + PK pemilik (Tugas Saya).
  const daftarAdmin = rowsDari((await api(sv.base, admin.cookie, 'GET', '/api/tugas')).json);
  const daftarPk = rowsDari((await api(sv.base, pk.cookie, 'GET', '/api/tugas')).json);
  const dariDaftar = (rows, id) => rows.find(t => Number(t.id) === Number(id)) || {};
  const aAdmin = dariDaftar(daftarAdmin, tA), aPk = dariDaftar(daftarPk, tA);
  cek('Tugas PK pejabat A: DIPROSES turunan + progres, tgl selesai disembunyikan',
    aAdmin.status === 'DIPROSES' && aAdmin.status_tersimpan === 'SELESAI'
    && aAdmin.progres_litmas_label === 'Pelaksanaan PK' && !aAdmin.tgl_selesai,
    JSON.stringify(aAdmin).slice(0, 300));
  cek('Tugas Saya PK A: label sama persis',
    aPk.status === 'DIPROSES' && aPk.progres_litmas_label === 'Pelaksanaan PK'
    && aPk.status_tampilan === 'Pelaksanaan PK');
  const detTugasA = (await api(sv.base, pk.cookie, 'GET', `/api/tugas/${tA}`)).json;
  cek('Detail tugas A: progres + status turunan yang sama',
    detTugasA.progres_litmas_label === 'Pelaksanaan PK' && detTugasA.status === 'DIPROSES'
    && detTugasA.status_tersimpan === 'SELESAI' && !detTugasA.tgl_selesai);

  const bAdmin = dariDaftar(daftarAdmin, tB);
  cek('B tugas tanpa litmas_id (kedudukan saja): episode Litmas dikenali',
    bAdmin.progres_litmas_label === 'Pelaksanaan PK' && bAdmin.status === 'DIPROSES'
    && Number(bAdmin.litmas_episode_id) === Number(lB)
    && bAdmin.litmas_no_permintaan === '1832/Lit.CB/10/XII/2026',
    JSON.stringify(bAdmin).slice(0, 300));
  const detB = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${kB}`)).json;
  const tugasProfilB = (detB.tugas || []).find(t => Number(t.id) === Number(tB)) || {};
  cek('Profil B: progres sama walau litmas_id tugas kosong',
    tugasProfilB.progres_litmas_label === 'Pelaksanaan PK'
    && tugasProfilB.status_turunan === 'DIPROSES');
  const cAdmin = dariDaftar(daftarAdmin, tC);
  cek('C tugas registrasi saja: episode Litmas dikenali',
    cAdmin.progres_litmas_label === 'Pelaksanaan PK' && cAdmin.status === 'DIPROSES'
    && Number(cAdmin.litmas_episode_id) === Number(lC),
    JSON.stringify(cAdmin).slice(0, 300));
  const dAdmin = dariDaftar(daftarAdmin, tD);
  cek('D laporan final ter-upload: Alur Selesai + SELESAI + tgl selesai tampil',
    dAdmin.progres_litmas_label === 'Alur Selesai' && dAdmin.status === 'SELESAI'
    && dAdmin.tgl_selesai === '2026-12-16', JSON.stringify(dAdmin).slice(0, 300));
  const eAdmin = dariDaftar(daftarAdmin, tE);
  cek('E tugas non-Litmas: tanpa label progres, tetap SELESAI',
    !eAdmin.progres_litmas_label && eAdmin.status === 'SELESAI'
    && eAdmin.status_tampilan === 'SELESAI');
  const fAdmin = dariDaftar(daftarAdmin, tF);
  cek('F terkirim belum upload final: Litmas Final Pengiriman Srikandi, belum Selesai',
    fAdmin.progres_litmas_label === 'Litmas Final Pengiriman Srikandi'
    && fAdmin.status === 'DIPROSES' && !fAdmin.tgl_selesai,
    JSON.stringify(fAdmin).slice(0, 300));

  const detG = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${kG}`)).json;
  const kedDetG = (detG.kedudukan || []).find(x => Number(x.id) === Number(kedG)) || {};
  cek('G kedudukan Litmas PB tanpa Litmas/alur: label Pelaksanaan PK, bukan Aktif/kosong',
    kedDetG.jenis === 'Litmas PB' && kedDetG.status === 'Aktif'
    && kedDetG.status_label_turunan === 'Pelaksanaan PK',
    JSON.stringify(kedDetG).slice(0, 250));
  const detH = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${kH}`)).json;
  const kedDetH = (detH.kedudukan || []).find(x => Number(x.id) === Number(kedH)) || {};
  cek('H kedudukan Litmas PB via tugas kedudukan: label progres Litmas-nya',
    kedDetH.status_label_turunan === 'Pelaksanaan PK',
    JSON.stringify(kedDetH).slice(0, 250));
  const detF = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${kF}`)).json;
  const kedDetF = (detF.kedudukan || []).find(x => Number(x.id) === Number(kedF)) || {};
  const detD = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${kD}`)).json;
  const kedDetD = (detD.kedudukan || []).find(x => Number(x.id) === Number(kedD)) || {};
  cek('kedudukan F finalisasi / D Alur Selesai, keduanya bukan Aktif',
    kedDetF.status_label_turunan === 'Litmas Final Pengiriman Srikandi'
    && kedDetD.status_label_turunan === 'Alur Selesai',
    JSON.stringify({ f: kedDetF.status_label_turunan, d: kedDetD.status_label_turunan }));

  // Nomor registrasi standar semua permukaan (I: REG Dewasa).
  const detI = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${kI}`)).json;
  cek('Profil I: REG terpetakan 53490/DW/XII/2026, nilai tersimpan utuh di payload',
    detI.no_registrasi_tampil === '53490/DW/XII/2026' && detI.no_registrasi === 'REG-2026-053490',
    JSON.stringify({ t: detI.no_registrasi_tampil, r: detI.no_registrasi }));
  const daftarKlienI = rowsDari((await api(sv.base, admin.cookie, 'GET', '/api/klien?q=53490%2FDW%2FXII%2F2026')).json);
  const barisI = daftarKlienI.find(k => Number(k.id) === Number(kI)) || {};
  cek('Daftar Klien: cari nomor terpetakan menemukan klien REG-nya + tampil sama',
    barisI.no_registrasi_tampil === '53490/DW/XII/2026', JSON.stringify(barisI).slice(0, 250));
  const tugasI = dariDaftar(rowsDari((await api(sv.base, admin.cookie, 'GET', '/api/tugas')).json), tI);
  const regDetI = (await api(sv.base, admin.cookie, 'GET', `/api/registrasi/${regI}`)).json;
  cek('Tugas + Detail Registrasi I: nomor tampil sama persis, bukan REG mentah',
    tugasI.no_registrasi_tampil === '53490/DW/XII/2026'
    && (regDetI.klien || {}).no_registrasi_tampil === '53490/DW/XII/2026'
    && regDetI.no_registrasi_tampil === '53490/DW/XII/2026',
    JSON.stringify({ t: tugasI.no_registrasi_tampil, r: regDetI.no_registrasi_tampil }));
  const detJ = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${kJ}`)).json;
  const detK = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${kK}`)).json;
  const detL = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${kL}`)).json;
  cek('Anak AB terpetakan; nomor lama PB asli tetap; standar resmi tetap',
    detJ.no_registrasi_tampil === '0123/AB/I/2026'
    && detK.no_registrasi_tampil === 'PB.123/2025'
    && detL.no_registrasi_tampil === '0011/DW/XII/2026',
    JSON.stringify({ j: detJ.no_registrasi_tampil, k: detK.no_registrasi_tampil, l: detL.no_registrasi_tampil }));

  // Kartu statistik + filter Registrasi (data server per baris).
  const regSemua = rowsDari((await api(sv.base, admin.cookie, 'GET', '/api/registrasi')).json);
  const regBarisI = regSemua.find(r => Number(r.id) === Number(regI)) || {};
  const regBarisJ = regSemua.find(r => Number(r.id) === Number(regJ)) || {};
  const regBarisK = regSemua.find(r => Number(r.id) === Number(regK)) || {};
  cek('baris Registrasi I: kategori + penjamin aktif + layanan Litmas PB',
    regBarisI.klien_kategori === 'Dewasa' && regBarisI.penjamin_nama === 'Penjamin Contoh 183I'
    && regBarisI.penjamin_status === 'ADA' && regBarisI.layanan_jenis === 'Litmas PB',
    JSON.stringify(regBarisI).slice(0, 300));
  cek('baris Registrasi J/K: Anak belum assign/belum penjamin; dilewati tercatat',
    regBarisJ.klien_kategori === 'Anak' && regBarisJ.layanan_jenis === 'Belum assign'
    && regBarisJ.penjamin_status === 'BELUM' && regBarisK.penjamin_status === 'DILEWATI',
    JSON.stringify({ j: regBarisJ, k: regBarisK }).slice(0, 300));
  const regFilter = async (qs) => rowsDari((await api(sv.base, admin.cookie, 'GET', '/api/registrasi?' + qs)).json)
    .map(r => Number(r.id));
  cek('filter kategori Anak / penjamin ADA / layanan Belum assign / dilewati',
    (await regFilter('kategori=Anak')).includes(Number(regJ))
    && !(await regFilter('kategori=Anak')).includes(Number(regI))
    && (await regFilter('penjamin=ADA')).includes(Number(regI))
    && (await regFilter('layanan=Belum%20assign')).includes(Number(regJ))
    && (await regFilter('penjamin=DILEWATI')).includes(Number(regK)));
  cek('pencarian penjamin + layanan + klien menemukan barisnya',
    (await regFilter('q=Penjamin%20Contoh%20183I')).includes(Number(regI))
    && (await regFilter('q=Litmas%20PB')).includes(Number(regI))
    && (await regFilter('q=Klien%20Contoh%20183I')).includes(Number(regI)));

  // Data tersimpan tidak diubah label turunan.
  const dbCek = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'), { readOnly: true });
  const tersimpan = dbCek.prepare('SELECT id,status FROM tugas_pk WHERE id IN (?,?,?,?,?,?) ORDER BY id')
    .all(tA, tB, tC, tD, tE, tF);
  const regMentah = dbCek.prepare('SELECT no_registrasi FROM klien WHERE id=?').get(kI);
  dbCek.close();
  cek('nomor REG tersimpan di DB tetap mentah (pemetaan tampilan saja)',
    regMentah && regMentah.no_registrasi === 'REG-2026-053490', JSON.stringify(regMentah));
  cek('status tersimpan semua tugas tetap SELESAI di DB (tanpa ubah data manual)',
    tersimpan.length === 6 && tersimpan.every(t => t.status === 'SELESAI'),
    JSON.stringify(tersimpan));
} finally {
  await sv.berhenti();
}

console.log(`\n== Ringkasan v1.83: ${lulus} lulus, ${gagal} gagal ==`);
process.exit(gagal ? 1 : 0);
