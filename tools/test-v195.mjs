// Uji v1.95 — Pengakhiran satu pintu "Akhiri Pembimbingan" +
// risiko satu sumber isian daftar Sidang TPP (Fayhsa 17 Des 2026
// 18:50-18:51 WIB, audit tumpang tindih A3+B5). Tanpa Playwright:
// statis + server sandbox.
// Jalankan dari root salinan uji: node tools/test-v195.mjs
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

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.82';"));
cek('definisi v1.95 di AGENTS.md sesudah v1.94, sebelum Sebelum push',
  agents.indexOf('## Definisi v1.95') > agents.indexOf('## Definisi v1.94')
  && agents.indexOf('## Definisi v1.95') < agents.indexOf('## Sebelum push')
  && agents.includes('Pengakhiran satu pintu')
  && agents.includes('Risiko satu sumber'));

console.log('== Statis: pengakhiran satu pintu ==');
cek('label/modal pintu kedudukan lama hilang dari UI',
  !app.includes('Akhiri Kedudukan') && !app.includes('openTutupKedudukanModal')
  && !app.includes('submitTutupKedudukan'));
cek('satu tombol + modal Akhiri Pembimbingan bergerbang peran existing',
  (app.match(/>Akhiri Pembimbingan<\/button>/g) || []).length === 1
  && app.includes("openModal('Akhiri Pembimbingan'")
  && app.includes('function bisaPengakhiranUI(k)') // v1.97 PK penanggung jawab ikut
  && app.includes("['KEPALA', 'KASI', 'ADMIN_TU', 'KASUBSI_REGISTRASI'].includes(ME.peran)")
  && app.includes('bisaPengakhiranUI(k) ? `<button class="primary sm noprint" onclick="openPengakhiranModal'));
cek('alasan gabungan kedua pintu + catatan rinci di modal',
  app.includes("'Cabut — pembimbingan dicabut'")
  && app.includes("'Pindah — dipindah ke Bapas lain'")
  && app.includes("'Meninggal dunia'")
  && app.includes('Catatan / alasan rinci'));
cek('server: pengakhiran hanya Sedang Dibimbing + catatan tersimpan + migrasi',
  srv.includes("if (tolakBelumTerdaftar(res, k.id, 'pengakhiran pembimbingan')) return;")
  && srv.includes('catatan_pengakhiran=?')
  && srv.includes('function migrateV195()') && srv.includes('migrateV195();')
  && srv.includes("b.alasan === 'Cabut' ? 'Dicabut' : b.alasan === 'Pindah' ? 'Dipindah' : 'Selesai'"));
cek('server: endpoint kedudukan menolak menutup pembimbingan berjalan (409 arahan)',
  srv.includes("episodePembimbingan(ked) || klienSedangDibimbing(k.id)")
  && srv.includes('penutupan kedudukan terpisah sudah tidak dipakai'));

console.log('== Statis: risiko satu sumber Sidang TPP ==');
cek('wizard tanpa bawaan Rendah + badge Belum dinilai',
  app.includes('asesmen_risiko: null')
  && !app.includes("asesmen_risiko: 'Rendah'")
  && app.includes('Risiko Belum dinilai')
  && app.includes("k.asesmen_risiko || 'Belum dinilai'"));
cek('server klien baru non-historis tidak membawa asesmen kiriman',
  srv.includes('if (!opsi.historis) b.asesmen_risiko = null;'));
cek('penulis badge hanya simpan risiko peserta sidang (3 pintu existing)',
  (srv.match(/simpanRisikoPesertaSidangV180\(l, form/g) || []).length >= 2
  && srv.includes('simpanRisikoPesertaSidangV180(l, formBaru)')
  && srv.includes("UPDATE klien SET asesmen_risiko=? WHERE CAST(id AS INTEGER)=CAST(? AS INTEGER)"));
cek('klasifikasi fase prefill sidang terakhir, bukan sumber badge',
  app.includes('function opsiRisikoKlasifikasiHTML(kosongLabel)')
  && app.includes('Riwayat Klasifikasi Risiko (re-assessment fase)')
  && app.includes('badge risiko mengikuti isian daftar Sidang TPP terakhir')
  && srv.includes('asesmen_risiko: risikoBadgeKlienV195(k)')
  && !srv.includes("SELECT tingkat FROM klasifikasi_risiko WHERE klien_id=? ORDER BY id DESC LIMIT 1').get(id)"));
cek('form Pengawasan tanpa isian risiko, snapshot badge server',
  !app.includes('mPngRisiko')
  && app.includes('Risiko pengawasan mengikuti isian daftar Sidang TPP terakhir')
  && (srv.match(/risikoBadgeKlienV195\(k\)/g) || []).length >= 3
  && !srv.includes('b.risiko_saat'));

// ---------- server sandbox ----------
console.log('== Server sandbox ==');
const akar = process.cwd();
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v195-'));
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
  const port = 33195 + Math.floor(Math.random() * 200);
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v195', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
  const kasubsi = await login(sv.base, 'kasubsi_reg', 'reg123');
  const pkLain195 = await login(sv.base, 'pk_anak', 'pk123'); // v1.97 PK bukan penanggung jawab
  cek('login admin + PK + Kasubsi Registrasi sandbox', admin.ok && fay.ok && kasubsi.ok);

  const appJs = await (await fetch(sv.base + '/app.js')).text();
  cek('app.js tersaji v1.95 tanpa pintu kedudukan lama',
    appJs.includes("const APP_VERSION = 'v2.82';")
    && !appJs.includes('Akhiri Kedudukan')
    && appJs.includes('>Akhiri Pembimbingan</button>'));

  const kini = new Date();
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const hariIni = iso(kini);
  const mulai = iso(new Date(kini.getFullYear(), kini.getMonth() - 2, 10));
  const akhir = iso(new Date(kini.getFullYear() + 1, kini.getMonth(), 10));
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const buatAktif = (nama, noLama, risiko) => {
    const id = db.prepare(
      `INSERT INTO klien (nama,kategori,no_registrasi,no_register_lama,jenis_program,pk_id,status,asesmen_risiko,tgl_mulai,tgl_akhir)
       VALUES (?,'Dewasa',?,?,'PB',?,'Pembimbingan',?,?,?)`)
      .run(nama, 'REG-195-' + noLama, noLama, fay.id, risiko, mulai, akhir).lastInsertRowid;
    const ked = db.prepare(
      `INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,pk_id,status,tgl_mulai,tgl_akhir)
       VALUES (?,'PASCA_AJUDIKASI','Pembimbingan','PB',?,'Aktif',?,?)`)
      .run(id, fay.id, mulai, akhir).lastInsertRowid;
    return { id, ked };
  };
  const k1 = buatAktif('Aktif Pindah Uji195', 'PB.1951/2026', 'Sedang');
  const k2 = buatAktif('Aktif Cabut Uji195', 'PB.1952/2026', 'Rendah');
  const k5 = buatAktif('Aktif Risiko Uji195', 'PB.1955/2026', null);
  // K3 belum aktif bimbingan (Litmas saja), K4 riwayat sudah tertutup.
  const k3 = db.prepare(
    `INSERT INTO klien (nama,kategori,no_registrasi,jenis_program,pk_id,status)
     VALUES ('Belum Uji195','Dewasa','REG-195-3','PB',?,'Litmas')`).run(fay.id).lastInsertRowid;
  const k4 = db.prepare(
    `INSERT INTO klien (nama,kategori,no_registrasi,no_register_lama,jenis_program,pk_id,status,tgl_mulai,tgl_akhir)
     VALUES ('Riwayat Uji195','Dewasa','REG-195-4','PB.1954/2025','PB',?,'Selesai',?,?)`)
    .run(fay.id, mulai, hariIni).lastInsertRowid;
  const ked4 = db.prepare(
    `INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,pk_id,status,tgl_mulai,tgl_akhir)
     VALUES (?,'PASCA_AJUDIKASI','Pembimbingan','PB',?,'Selesai',?,?)`)
    .run(k4, fay.id, mulai, hariIni).lastInsertRowid;
  // Litmas K5 untuk daftar Sidang TPP (pola v180: Selesai 2026 +
  // alur antrean + anev layak + tugas PK penulis).
  const l5 = db.prepare(
    `INSERT INTO litmas (klien_id,no_permintaan,pemohon,tgl_permintaan,status,jenis_litmas,pk_id)
     VALUES (?,'1955/Lit.PB/10/XII/2026','Lapas Contoh 195','2026-12-10','Selesai','PB',?)`)
    .run(k5.id, fay.id).lastInsertRowid;
  db.prepare(`INSERT INTO alur_kasus (klien_id,litmas_id,jenis_usulan,tahap,status,pk_id)
    VALUES (?,?,'PB','ANTRIAN_TPP','BERJALAN',?)`).run(k5.id, l5, fay.id);
  db.prepare(`INSERT INTO tugas_pk (pk_id,klien_id,litmas_id,jenis_tugas,status)
    VALUES (?,?,?,'Litmas PB','DIPROSES')`).run(fay.id, k5.id, l5);
  db.prepare(`INSERT INTO anev_litmas (litmas_id,pemeriksa_id,hasil,catatan)
    VALUES (?,?,'LAYAK_SIDANG','Layak uji 195')`).run(l5, admin.id);
  db.close();

  console.log('== Risiko: belum dinilai, klasifikasi & pengawasan bukan sumber ==');
  const det5awal = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${k5.id}`)).json;
  cek('klien aktif tanpa isian sidang: risiko kosong (Belum dinilai)',
    det5awal.keaktifan === 'aktif' && !det5awal.asesmen_risiko,
    JSON.stringify({ k: det5awal.keaktifan, r: det5awal.asesmen_risiko }));
  const klas = await api(sv.base, fay.cookie, 'POST', `/api/klien/${k5.id}/klasifikasi`,
    { tahap: 'AWAL', tingkat: 'Tinggi', catatan: 'Re-assessment uji 195' });
  const det5klas = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${k5.id}`)).json;
  const tahap5 = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${k5.id}/tahap`)).json;
  cek('klasifikasi Tinggi tercatat riwayat, badge tetap Belum dinilai',
    klas.ok && !det5klas.asesmen_risiko && !tahap5.asesmen_risiko
    && (tahap5.klasifikasi_terakhir || []).some(c => c.tingkat === 'Tinggi'),
    JSON.stringify({ klas: klas.status, r: det5klas.asesmen_risiko }));
  const png1 = await api(sv.base, fay.cookie, 'POST', '/api/pengawasan',
    { klien_id: Number(k5.id), program: 'PB', jenis_pengawasan: 'Berkala',
      pk_id: Number(fay.id), risiko_saat: 'Tinggi',
      tgl_mulai: hariIni, tgl_akhir: akhir });
  const png1det = png1.ok ? (await api(sv.base, admin.cookie, 'GET', `/api/pengawasan/${png1.json.id}`)).json : {};
  cek('pengawasan snapshot badge kosong, kiriman risiko_saat diabaikan',
    png1.ok && !png1det.risiko_saat, JSON.stringify({ s: png1.status, r: png1det.risiko_saat }));

  const jadwal = await api(sv.base, admin.cookie, 'POST', '/api/sidang',
    { jenis_sidang: 'LITMAS', tanggal: iso(new Date(kini.getFullYear(), kini.getMonth(), kini.getDate() + 30)),
      waktu: '09:00', tempat: 'Ruang Sidang Uji 195' });
  cek('jadwal sidang dibuat', jadwal.ok, jadwal.teks.slice(0, 200));
  const daftar = await api(sv.base, fay.cookie, 'POST', `/api/sidang/${jadwal.json.id}/klien`,
    { litmas_id: Number(l5), deskripsi_usulan: 'Usulan 195', kelengkapan: 'Lengkap', tingkat_risiko: 'Sedang' });
  const det5sidang = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${k5.id}`)).json;
  cek('isian daftar Sidang TPP Sedang menjadi badge Profil 360',
    daftar.ok && det5sidang.asesmen_risiko === 'Sedang',
    JSON.stringify({ s: daftar.status, r: det5sidang.asesmen_risiko }));
  const daftarKlien = await api(sv.base, admin.cookie, 'GET', '/api/klien?q=' + encodeURIComponent('Aktif Risiko Uji195'));
  const row5 = ((daftarKlien.json && (daftarKlien.json.rows || daftarKlien.json)) || [])
    .find(r => Number(r.id) === Number(k5.id));
  cek('badge Daftar Klien sama Sedang (satu sumber)',
    !!row5 && row5.asesmen_risiko === 'Sedang', JSON.stringify(row5 || {}).slice(0, 200));
  const png2 = await api(sv.base, fay.cookie, 'POST', '/api/pengawasan',
    { klien_id: Number(k5.id), program: 'PB', jenis_pengawasan: 'Insidentil',
      pk_id: Number(fay.id), risiko_saat: 'Rendah',
      tgl_mulai: hariIni, tgl_akhir: akhir });
  const png2det = png2.ok ? (await api(sv.base, admin.cookie, 'GET', `/api/pengawasan/${png2.json.id}`)).json : {};
  cek('pengawasan sesudah sidang snapshot Sedang, kiriman Rendah diabaikan',
    png2.ok && png2det.risiko_saat === 'Sedang',
    JSON.stringify({ s: png2.status, r: png2det.risiko_saat }));

  console.log('== Klien baru tanpa bawaan Rendah ==');
  const baru = await api(sv.base, kasubsi.cookie, 'POST', '/api/klien',
    { nama: 'Baru Uji195', kategori: 'Dewasa', asesmen_risiko: 'Rendah' });
  const detBaru = baru.ok ? (await api(sv.base, admin.cookie, 'GET', `/api/klien/${baru.json.id}`)).json : {};
  cek('registrasi klien baru: kiriman Rendah tidak tersimpan (Belum dinilai)',
    baru.ok && !detBaru.asesmen_risiko,
    JSON.stringify({ s: baru.status, r: detBaru.asesmen_risiko }));

  console.log('== Pengakhiran satu pintu ==');
  const tutupLama = await api(sv.base, kasubsi.cookie, 'PUT',
    `/api/klien/${k1.id}/kedudukan/${k1.ked}`,
    { status: 'Selesai', tgl_akhir: hariIni, alasan: 'Masa berakhir uji 195' });
  cek('pintu kedudukan lama menolak 409 berarahan Akhiri Pembimbingan',
    tutupLama.status === 409 && String(tutupLama.json.error || '').includes('Akhiri Pembimbingan'),
    tutupLama.teks.slice(0, 250));
  const det1masih = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${k1.id}`)).json;
  cek('kedudukan K1 tetap Aktif sesudah penolakan pintu lama',
    det1masih.keaktifan === 'aktif'
    && (det1masih.kedudukan || []).some(x => Number(x.id) === Number(k1.ked) && x.status === 'Aktif'));
  // v1.97: PK penanggung jawab kini bisa (diuji test-v197);
  // yang tetap ditolak adalah PK lain bukan penanggung jawab.
  const akhirPk = await api(sv.base, pkLain195.cookie, 'POST', `/api/klien/${k1.id}/pengakhiran`,
    { alasan: 'Selesai', tgl_pengakhiran: hariIni });
  cek('PK lain bukan penanggung jawab tidak bisa mengakhiri (403, v1.97)',
    akhirPk.status === 403, akhirPk.teks.slice(0, 200));
  const akhirBelum = await api(sv.base, admin.cookie, 'POST', `/api/klien/${k3}/pengakhiran`,
    { alasan: 'Selesai', tgl_pengakhiran: hariIni });
  cek('klien belum aktif bimbingan tidak bisa diakhiri (409)',
    akhirBelum.status === 409, akhirBelum.teks.slice(0, 250));

  const akhir1 = await api(sv.base, kasubsi.cookie, 'POST', `/api/klien/${k1.id}/pengakhiran`,
    { alasan: 'Pindah', tgl_pengakhiran: hariIni, catatan: 'Dipindah ke Bapas tujuan uji 195' });
  const det1 = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${k1.id}`)).json;
  const ked1 = (det1.kedudukan || []).find(x => Number(x.id) === Number(k1.ked)) || {};
  cek('Akhiri Pembimbingan Pindah: Berakhir-Arsip + alasan/catatan + kedudukan Dipindah',
    akhir1.ok && det1.keaktifan === 'berakhir' && det1.arsip_berakhir === 1
    && det1.alasan_pengakhiran === 'Pindah'
    && det1.catatan_pengakhiran === 'Dipindah ke Bapas tujuan uji 195'
    && ked1.status === 'Dipindah' && String(ked1.tgl_akhir).slice(0, 10) === hariIni,
    JSON.stringify({ s: akhir1.status, k: det1.keaktifan, a: det1.arsip_berakhir,
      alasan: det1.alasan_pengakhiran, catatan: det1.catatan_pengakhiran, ked: ked1.status }));
  const daftarDefault = await api(sv.base, admin.cookie, 'GET', '/api/klien?limit=100');
  const rowsDefault = (daftarDefault.json && (daftarDefault.json.rows || daftarDefault.json)) || [];
  const daftarArsip = await api(sv.base, admin.cookie, 'GET', '/api/klien?keaktifan=arsip&limit=100');
  const rowsArsip = (daftarArsip.json && (daftarArsip.json.rows || daftarArsip.json)) || [];
  cek('arsip Berakhir keluar daftar kerja, masuk filter arsip',
    !rowsDefault.some(r => Number(r.id) === Number(k1.id))
    && rowsArsip.some(r => Number(r.id) === Number(k1.id) && r.arsip_berakhir === 1));
  const akhir2 = await api(sv.base, admin.cookie, 'POST', `/api/klien/${k2.id}/pengakhiran`,
    { alasan: 'Cabut', tgl_pengakhiran: hariIni, catatan: 'Dicabut uji 195' });
  const det2 = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${k2.id}`)).json;
  const ked2 = (det2.kedudukan || []).find(x => Number(x.id) === Number(k2.ked)) || {};
  cek('alasan Cabut menutup kedudukan Dicabut + klien Berakhir',
    akhir2.ok && det2.keaktifan === 'berakhir' && ked2.status === 'Dicabut',
    JSON.stringify({ s: akhir2.status, ked: ked2.status }));
  const koreksi = await api(sv.base, kasubsi.cookie, 'PUT',
    `/api/klien/${k4}/kedudukan/${ked4}`,
    { status: 'Dicabut', tgl_akhir: hariIni, alasan: 'Koreksi riwayat uji 195' });
  cek('koreksi riwayat kedudukan tertutup tetap bisa (endpoint tidak dimatikan)',
    koreksi.ok, koreksi.teks.slice(0, 250));

  const db2 = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db2.exec('PRAGMA busy_timeout = 10000'); // tulis audit/sesi server bisa selesai sesudah respons
  const akt = db2.prepare(
    "SELECT aksi, detail FROM aktivitas WHERE klien_id=? AND aksi='Pengakhiran klien' ORDER BY id DESC LIMIT 1")
    .get(String(k1.id));
  const kolom = db2.prepare('PRAGMA table_info(klien)').all().map(c => c.name);
  db2.close();
  cek('riwayat aktivitas pengakhiran tercatat + kolom catatan ada (migrasi)',
    !!akt && String(akt.detail).includes('Pindah') && kolom.includes('catatan_pengakhiran'),
    JSON.stringify(akt || {}));
} finally {
  await sv.berhenti();
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
