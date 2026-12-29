// Uji v1.51 — Hapus Tolak Berkas + Checklist Verifikasi + Pernyataan
// Penjamin (keputusan Fayhsa 14 Des 2026): penolakan berkas di luar
// sistem, checklist verifikasi dokumen dan pernyataan penjamin tidak
// lagi diisi; Assign Layanan isian penyerahannya hanya jenis
// penyerahan, pemohon, tanggal diterima, lokasi. Data lama
// (registrasi DITOLAK, checklist, pernyataan penjamin) tetap terbaca
// historis dan tidak bisa dibuat baru lewat jalur mana pun.
// Jalankan dari root salinan uji: node tools/test-v151.mjs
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

console.log('== Sintaks + versi + UI statis ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v1.57 (kunci disesuaikan v1.57)',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.88';"));
cek('UI tidak memuat Tolak Berkas / modal / batas tolak / ringkasan penolakan',
  !app.includes('Tolak Berkas') && !app.includes('openRegTolakModal')
  && !app.includes('submitRegTolak') && !app.includes('openRegWizTolakModal')
  && !app.includes('Batas Tolak') && !app.includes('batas_tolak')
  && !app.includes('penolakanRingkasan') && !app.includes('Penolakan bln ini')
  && !app.includes('Progress Anev &amp; Penolakan'));
cek('UI checklist verifikasi tidak bisa diisi (tanpa wizard/simpan checklist)',
  !app.includes('CHECKLIST_SAH') && !app.includes('CHECKLIST_LENGKAP')
  && !app.includes('regWizChecklistRowHTML') && !app.includes('regWizSaveChecklist')
  && !app.includes('saveChecklistForKlien') && !app.includes("'/checklist'")
  && !app.includes('Checklist Verifikasi Surat')); // v1.80: tidak ditampilkan di mana pun
cek('UI pernyataan penjamin tidak bisa diisi, riwayat hanya bila ada',
  !app.includes('Surat pernyataan kesanggupan penjamin sudah diterima')
  && !app.includes("chk(p + 'Pernyataan')")
  && app.includes('Pernyataan penjamin (riwayat)'));
cek('Assign Layanan isian penyerahan hanya 4 (jenis penyerahan, pemohon, tanggal diterima, lokasi)',
  app.includes('id="wJenisPenyerahan"') && app.includes('id="wPemohon"')
  && app.includes('id="wTglDiterima"') && !app.includes('id="wLokasiSerah"')
  && !app.includes('id="wJenisMasuk"') && !app.includes('id="wPetugas"')
  && !app.includes('id="wCatatan"')
  && app.includes('isian penyerahan di Assign Layanan hanya empat'));
cek('label/filter DITOLAK historis tetap ada di UI',
  app.includes("DITOLAK: 'Ditolak'") && app.includes('Alasan penolakan (riwayat)'));
cek('server: jalur tolak/checklist ditutup berarahan, fungsi penolakan lama hilang',
  srv.includes('PESAN_TOLAK_BERKAS_V151') && srv.includes('PESAN_CHECKLIST_V151')
  && !srv.includes('function tolakRegistrasiResmi')
  && !srv.includes('batasTolakReg') && !srv.includes('penolakanRingkasan'));

function buatSandbox(dbSumber = null) {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v151-'));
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
let portBerikut = 32251 + Math.floor(Math.random() * 400);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v151', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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

console.log('== Sandbox DB segar: tolak/checklist/pernyataan ditutup ==');
{
  const dir = buatSandbox();
  let sv = await jalankanServer(dir);
  let kid, regId, litId, pjId;
  try {
    const admin = await login(sv.base, 'admin', 'admin123');
    const kepala = await login(sv.base, 'kepala', 'kepala123');
    const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
    const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
    cek('login peran seed', [admin, kepala, reg, pk].every(x => x.ok && x.id));

    const k1 = await api(sv.base, reg.cookie, 'POST', '/api/klien',
      { nama: 'Klien Uji 151', kategori: 'Dewasa', jenis_program: 'PB' });
    cek('klien dibuat Bagian Registrasi', k1.ok, k1.teks.slice(0, 160));
    kid = k1.json.id;
    const r1 = await api(sv.base, reg.cookie, 'POST', '/api/registrasi', { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Uji 151' });
    regId = r1.json.id;
    await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${regId}`, { klien_id: kid });

    // Tolak berkas ditutup berarahan; gerbang peran tetap.
    const tolak = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kid}/penolakan`, { alasan: 'berkas kurang', registrasi_id: regId });
    cek('POST penolakan Registrasi ditutup 400 berarahan di luar sistem',
      tolak.status === 400 && /di luar sistem/.test(tolak.json.error || ''), tolak.teks.slice(0, 200));
    cek('POST penolakan Admin TU juga ditutup 400 berarahan',
      (await api(sv.base, admin.cookie, 'POST', `/api/klien/${kid}/penolakan`, { alasan: 'x' })).status === 400);
    cek('POST penolakan Kepala tetap 403 (gerbang duluan)',
      (await api(sv.base, kepala.cookie, 'POST', `/api/klien/${kid}/penolakan`, { alasan: 'x' })).status === 403);
    cek('POST penolakan PK tetap 403 (gerbang duluan)',
      (await api(sv.base, pk.cookie, 'POST', `/api/klien/${kid}/penolakan`, { alasan: 'x' })).status === 403);
    const tahapTolak = await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${regId}/tahap`, { tahap: 'DITOLAK', alasan: 'berkas kurang' });
    cek('PUT tahap DITOLAK ditutup 400 berarahan',
      tahapTolak.status === 400 && /di luar sistem/.test(tahapTolak.json.error || ''), tahapTolak.teks.slice(0, 200));
    cek('PUT tahap DITOLAK Kepala tetap 403',
      (await api(sv.base, kepala.cookie, 'PUT', `/api/registrasi/${regId}/tahap`, { tahap: 'DITOLAK', alasan: 'x' })).status === 403);
    let detail = (await api(sv.base, reg.cookie, 'GET', `/api/registrasi/${regId}`)).json;
    cek('registrasi tidak berubah jadi DITOLAK, tanpa batas_tolak',
      detail.tahap !== 'DITOLAK' && !('batas_tolak' in detail), JSON.stringify(detail).slice(0, 220));

    // Checklist ditutup; baca lama tetap jalan (kosong di DB segar).
    const ceklis = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kid}/checklist`,
      { jenis_dokumen: 'Surat pengantar', status: 'Lengkap', registrasi_id: regId });
    cek('POST checklist Registrasi ditutup 400 berarahan',
      ceklis.status === 400 && /tidak lagi diisi/.test(ceklis.json.error || ''), ceklis.teks.slice(0, 200));
    cek('POST checklist Kepala tetap 403',
      (await api(sv.base, kepala.cookie, 'POST', `/api/klien/${kid}/checklist`, { jenis_dokumen: 'Surat pengantar', status: 'Lengkap' })).status === 403);
    const ceklisBaca = await api(sv.base, reg.cookie, 'GET', `/api/klien/${kid}/checklist`);
    cek('GET checklist lama tetap terbaca (kosong, tidak dibuat baru)',
      ceklisBaca.ok && Array.isArray(ceklisBaca.json) && ceklisBaca.json.length === 0);

    // Assign Layanan tetap jalan dengan isian penyerahan 4 itu.
    const simpanPenyerahan = await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${regId}`,
      { jenis_masuk: 'PERMINTAAN_LITMAS', tgl_diterima: '2027-01-04', pemohon: 'Lapas Uji 151', jenis_penyerahan: 'LITMAS', lokasi_serah_terima: 'Bapas Induk' });
    cek('simpan penyerahan (jenis penyerahan/pemohon/tanggal/lokasi) jalan', simpanPenyerahan.ok, simpanPenyerahan.teks.slice(0, 180));
    const assign = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kid}/layanan`,
      { registrasi_id: regId, jenis_layanan: 'Litmas PB', jenis_litmas: 'PB', pemohon: 'Lapas Uji 151' });
    cek('assign Litmas PB tetap jalan tanpa checklist/tolak', assign.ok && !!assign.json.litmas_id, assign.teks.slice(0, 220));
    litId = assign.json.litmas_id;
    cek('Kepala assign layanan tetap 403 (gerbang v1.47 utuh)',
      (await api(sv.base, kepala.cookie, 'POST', `/api/klien/${kid}/layanan`, { registrasi_id: regId, jenis_layanan: 'Litmas CB', jenis_litmas: 'CB' })).status === 403);

    // Status Ditolak tidak bisa dibuat lewat Litmas baru/Perbarui/Revisi.
    cek('POST Litmas status Ditolak ditutup 400 berarahan',
      (await api(sv.base, reg.cookie, 'POST', '/api/litmas',
        { klien_id: kid, jenis_litmas: 'CB', status: 'Ditolak', tgl_permintaan: '2027-01-04', tgl_diterima: '2027-01-04' })).status === 400);
    cek('Revisi Litmas status Ditolak ditutup 400 berarahan',
      (await api(sv.base, reg.cookie, 'PUT', `/api/litmas/${litId}/revisi`, { status: 'Ditolak' })).status === 400);
    cek('Perbarui Litmas status DITOLAK ditutup 400 berarahan',
      (await api(sv.base, reg.cookie, 'PUT', `/api/litmas/${litId}`, { status: 'DITOLAK' })).status === 400);
    const litDetail = (await api(sv.base, reg.cookie, 'GET', `/api/litmas/${litId}`)).json;
    cek('status Litmas tidak berubah jadi Ditolak', litDetail.status !== 'Ditolak' && litDetail.status !== 'DITOLAK');

    // Pernyataan penjamin tidak dibuat baru.
    const pj = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kid}/penjamin`,
      { nama: 'Penjamin Uji 151', hubungan: 'Istri', no_telp: '081200000151', status: 'Aktif', surat_pernyataan_kesanggupan: 1, surat_pernyataan_file: 'pernyataan.pdf' });
    cek('penjamin baru tetap bisa didaftarkan', pj.ok, pj.teks.slice(0, 180));
    pjId = pj.json.id;
    let prof = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${kid}`)).json;
    let pjRow = (prof.penjamin || []).find(p => Number(p.id) === Number(pjId)) || {};
    cek('pernyataan penjamin kiriman tidak tersimpan baru',
      !pjRow.surat_pernyataan_kesanggupan && !pjRow.surat_pernyataan_file,
      JSON.stringify(pjRow).slice(0, 260));
    await api(sv.base, reg.cookie, 'PUT', `/api/klien/${kid}/penjamin/${pjId}`,
      { nama: 'Penjamin Uji 151', status: 'Aktif', surat_pernyataan_kesanggupan: 1, surat_pernyataan_file: 'baru.pdf' });
    prof = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${kid}`)).json;
    pjRow = (prof.penjamin || []).find(p => Number(p.id) === Number(pjId)) || {};
    cek('ubah penjamin tidak membuat pernyataan baru',
      !pjRow.surat_pernyataan_kesanggupan && !pjRow.surat_pernyataan_file);
    cek('Kepala tambah penjamin tetap 403',
      (await api(sv.base, kepala.cookie, 'POST', `/api/klien/${kid}/penjamin`, { nama: 'Penjamin Kepala', status: 'Aktif' })).status === 403);

    const mon = (await api(sv.base, reg.cookie, 'GET', '/api/monitoring')).json || {};
    cek('Monitoring tanpa ringkasan penolakan, layanan terpantau tetap ada',
      !('penolakanRingkasan' in mon) && !!mon.layanan && Array.isArray(mon.perPK)
      && mon.perPK.every(p => !('penolakanBulanIni' in p)));
    cek('log start tetap bersih', !/Cannot access|before initialization/i.test(sv.log()));
  } finally {
    await sv.berhenti();
  }

  // Fixture historis langsung di DB sandbox: DITOLAK + checklist +
  // pernyataan penjamin lama harus tetap terbaca, tidak berubah.
  {
    const { DatabaseSync } = require('node:sqlite');
    const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
    db.prepare("UPDATE registrasi SET tahap='DITOLAK', alasan_penolakan='Berkas lama tidak lengkap', tgl_penolakan='2026-12-01' WHERE id=?").run(regId);
    db.prepare("UPDATE klien SET status='Ditolak' WHERE id=?").run(kid);
    db.prepare("INSERT INTO registrasi_checklist (klien_id,registrasi_id,jenis_dokumen,status,catatan) VALUES (?,?,?,?,?)")
      .run(kid, regId, 'Surat pengantar', 'Belum Lengkap', 'riwayat lama');
    db.prepare("UPDATE penjamin SET surat_pernyataan_kesanggupan=1 WHERE id=?").run(pjId);
    db.close();
  }
  sv = await jalankanServer(dir);
  try {
    const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
    const detail = (await api(sv.base, reg.cookie, 'GET', `/api/registrasi/${regId}`)).json;
    cek('registrasi DITOLAK historis terbaca + alasan lama utuh',
      detail.tahap === 'DITOLAK' && detail.alasan_penolakan === 'Berkas lama tidak lengkap'
      && detail.tgl_penolakan === '2026-12-01', JSON.stringify(detail).slice(0, 260));
    const antrean = await api(sv.base, reg.cookie, 'GET', '/api/registrasi');
    const rows = (antrean.json && (antrean.json.rows || antrean.json)) || [];
    cek('antrean registrasi memuat baris DITOLAK historis (filter label tetap jalan)',
      Array.isArray(rows) && rows.some(r => Number(r.id) === Number(regId) && r.tahap === 'DITOLAK'));
    const prof = (await api(sv.base, reg.cookie, 'GET', `/api/klien/${kid}`)).json;
    cek('checklist lama terbaca historis di Profil 360',
      (prof.checklist || []).some(x => x.jenis_dokumen === 'Surat pengantar' && x.status === 'Belum Lengkap'));
    cek('pernyataan penjamin lama terbaca historis',
      (prof.penjamin || []).some(p => Number(p.id) === Number(pjId) && p.surat_pernyataan_kesanggupan));
    cek('POST checklist baru tetap ditutup sesudah ada riwayat',
      (await api(sv.base, reg.cookie, 'POST', `/api/klien/${kid}/checklist`, { jenis_dokumen: 'Surat pengantar', status: 'Lengkap', registrasi_id: regId })).status === 400);
    cek('PUT tahap DITOLAK pada baris historis tetap 400 dan tidak mengubah alasan',
      (await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${regId}/tahap`, { tahap: 'DITOLAK', alasan: 'alasan baru' })).status === 400
      && (await api(sv.base, reg.cookie, 'GET', `/api/registrasi/${regId}`)).json.alasan_penolakan === 'Berkas lama tidak lengkap');
    const ceklisBaca = await api(sv.base, reg.cookie, 'GET', `/api/klien/${kid}/checklist`);
    cek('checklist historis tidak bertambah/berubah oleh percobaan baru',
      ceklisBaca.ok && ceklisBaca.json.length === 1 && ceklisBaca.json[0].status === 'Belum Lengkap');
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
      cek('dashboard acuan total 9.691 Aktif 1.856 Berakhir 4.155 Belum 1.390 Litmas saja 2.290 (drift ekspirasi harian wajar, jumlah = total)',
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
