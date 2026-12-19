// Uji v1.59 — Foto Klien + Riwayat Nomor HP (keputusan Fayhsa
// 15 Des 2026): PK ditugaskan episode Litmas/Pendampingan/
// Pembimbingan unggah foto, PK lain + Kepala 403; update nomor HP
// pembimbingan aktif menyimpan riwayat lama+baru.
// Jalankan dari root salinan uji: node tools/test-v159.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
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

console.log('== Sintaks + versi + definisi ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.08';"));
cek('definisi v1.59 ada di AGENTS.md', agents.includes('## Definisi v1.59'));
cek('server: migrasi + gerbang foto/HP v1.59',
  ['function migrateV159', 'function pkDitugaskanKlienV159',
   'function bolehKelolaFotoKlienV159', 'function pkPenanggungJawabPembimbinganV159',
   'function bolehUpdateNoHpKlienV159', 'riwayat_no_hp_klien',
   "app.post('/api/klien/:id/foto'", "app.put('/api/klien/:id/no-hp'"]
    .every(t => srv.includes(t)));
cek('server: dedupe registrasi episode + gerbang Litmas berjalan',
  srv.includes('function dedupeRegistrasiEpisodeV159')
  && srv.includes('function litmasBerjalanKlienV159')
  && srv.includes('selesaikan Litmas berjalan itu dulu'));
cek('UI: riwayat browser Back/Forward + scroll pulih (v1.53 utuh)',
  app.includes('history.pushState') && app.includes("addEventListener('popstate'")
  && app.includes("history.scrollRestoration = 'manual'")
  && app.includes('dariHistory') && app.includes('navCatatHistory')
  && app.includes('pulihkanScrollDaftar(scrollPulih, mySeq)'));
cek('server+UI: session idle 30 menit + cache no-store + cek popstate',
  srv.includes('SESSION_IDLE_MS') && srv.includes('30 * 60 * 1000')
  && srv.includes("res.set('Cache-Control', 'no-store')")
  && srv.includes('req.session.regenerate') && srv.includes('sesi_habis')
  && app.includes('SESI_IDLE_MS') && app.includes("await api('/api/me')")
  && app.includes('sesiBerakhirKeLogin'));
// v1.62: particle portrait gaya v1.55 kembali khusus skeleton
// dashboard; shine loop + tanpa lingkaran putih tetap, dan
// particle tidak menyentuh logo login (loading/login v1.60 utuh).
cek('UI: logo brand shine loop tanpa lingkaran putih; particle hanya skeleton v1.62',
  app.includes('logo-shine') && app.includes('mulaiPanGedungLoginV190') /* v1.90 login v8 */
  && !app.includes('loading-ring')
  && app.includes('const PARTIKEL_MAKS = 220, PARTIKEL_DURASI = 1400;')
  && app.includes("document.querySelectorAll('.loading-logo-mark')"));
cek('UI: avatar foto + riwayat HP + tombol berwenang',
  app.includes('function avatarKlienHTML') && app.includes('riwayatNoHpHTML')
  && app.includes('Perbarui Nomor HP') && app.includes('boleh_upload_foto')
  && app.includes('boleh_update_no_hp') && app.includes('Nomor aktif'));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v159-'));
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
  return dir;
}
let portBerikut = 32659 + Math.floor(Math.random() * 300);
async function jalankanServer(dir, envTambahan = {}) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v159', NODE_ENV: 'test', TZ: 'Asia/Jakarta', ...envTambahan };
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
    base, dir, log: () => keluaran,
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
  // v1.68 — Assign Layanan baru wajib dokumen usulan: helper test
  // lama mengunggah berkas usulan contoh dulu (perilaku baru memang
  // ditolak tanpa lampiran; bukti penolakan ada di test-v168).
  if (method === 'POST' && body && !body.dokumen_usulan_id) {
    const mLay = url.match(/^\/api\/klien\/(\d+)\/layanan$/);
    const kidUsulan = mLay ? mLay[1] : (url === '/api/registrasi/wizard-atomik' && body.layanan && body.klien_id ? body.klien_id : null);
    if (kidUsulan) {
      const fd = new FormData();
      fd.append('file', new Blob(['%PDF-1.4 usulan uji'], { type: 'application/pdf' }), 'usulan-uji.pdf');
      const up = await fetch(base + '/api/klien/' + kidUsulan + '/dokumen-usulan', { method: 'POST', headers: { Cookie: cookie }, body: fd });
      const upJson = await up.json().catch(() => ({}));
      if (up.ok && upJson.id) { if (mLay) body = { ...body, dokumen_usulan_id: upJson.id }; else body = { ...body, layanan: { ...body.layanan, dokumen_usulan_id: upJson.id } }; }
    }
  }
  const r = await fetch(base + url, {
    method, headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks, headers: r.headers };
}
const PNG_1PX = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=',
  'base64');
async function unggahFoto(base, cookie, kid, isi = PNG_1PX, tipe = 'image/png', nama = 'foto.png') {
  const fd = new FormData();
  fd.append('file', new Blob([isi], { type: tipe }), nama);
  const r = await fetch(`${base}/api/klien/${kid}/foto`, {
    method: 'POST', headers: { Cookie: cookie }, body: fd,
  });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}
const hariIni = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
function ubahDb(dir, fn) {
  const db = new Database(path.join(dir, 'data', 'monalisa.db'));
  try { return fn(db); } finally { db.close(); }
}

console.log('== Sandbox segar: fixture Litmas/Pendampingan/Pembimbingan ==');
const dir = buatSandbox();
let sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  const kepala = await login(sv.base, 'kepala', 'kepala123');
  const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
  const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
  const pk2 = await login(sv.base, 'pk_anak', 'pk123');
  cek('login peran seed', [admin, kepala, reg, pk, pk2].every(x => x.ok && x.id));

  // A: Litmas PB, PK fayhsa (klien Litmas saja untuk gerbang HP).
  const rA = await api(sv.base, reg.cookie, 'POST', '/api/registrasi',
    { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Uji', tgl_diterima: hariIni });
  const kA = await api(sv.base, reg.cookie, 'POST', '/api/klien', {
    nama: 'Foto Litmas Uji', kategori: 'Dewasa', jenis_program: 'PB', jenis_kelamin: 'P',
    tgl_lahir: '1995-03-04', no_hp: '081111111111', registrasi_id: rA.json.id,
  });
  await api(sv.base, reg.cookie, 'POST', `/api/klien/${kA.json.id}/penjamin`,
    { nama: 'Penjamin A', hubungan: 'Ibu' });
  const asA = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kA.json.id}/layanan`, {
    registrasi_id: rA.json.id, jenis_layanan: 'Litmas PB', jenis_litmas: 'PB',
    pemohon: 'Lapas Uji', tgl_diterima: hariIni,
  });
  const tjA = await api(sv.base, reg.cookie, 'POST',
    `/api/registrasi/${rA.json.id}/selesaikan-wizard`, {
      penunjukan: { pk_id: pk.id, klien_id: kA.json.id, registrasi_id: rA.json.id,
        kedudukan_id: asA.json.kedudukan_id, litmas_id: asA.json.litmas_id,
        jenis_tugas: 'Laksanakan Litmas PB' },
    });

  // B: Pendampingan anak, PK pk_anak.
  const rB = await api(sv.base, reg.cookie, 'POST', '/api/registrasi',
    { jenis_masuk: 'PERMINTAAN_PENDAMPINGAN', pemohon: 'PN Uji', tgl_diterima: hariIni });
  const kB = await api(sv.base, reg.cookie, 'POST', '/api/klien', {
    nama: 'Foto Pendampingan Uji', kategori: 'Anak', jenis_program: 'DIVERSI',
    tgl_lahir: '2012-05-01', registrasi_id: rB.json.id,
  });
  const asB = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kB.json.id}/layanan`, {
    registrasi_id: rB.json.id, jenis_layanan: 'Pendampingan Diversi Pengadilan',
    tgl_mulai: hariIni, asal_permintaan: 'PN Uji',
  });
  const tjB = await api(sv.base, reg.cookie, 'POST', '/api/tugas', {
    pk_id: pk2.id, klien_id: kB.json.id, registrasi_id: rB.json.id,
    kedudukan_id: asB.json.kedudukan_id, jenis_tugas: 'Lakukan Pendampingan Diversi',
  });

  // C/D: Pembimbingan PB aktif + berakhir, PK fayhsa, nomor awal ada.
  const buatPembimbingan = async (nama, tglMulai, tglAkhir, sk, noHp) => {
    const k = await api(sv.base, reg.cookie, 'POST', '/api/klien', {
      nama, kategori: 'Dewasa', jenis_program: 'PB', jenis_kelamin: 'L',
      tgl_lahir: '1992-02-02', no_hp: noHp,
    });
    const r = await api(sv.base, reg.cookie, 'POST', '/api/registrasi', {
      jenis_masuk: 'SK_PB', pemohon: 'Lapas Uji',
      dasar_hukum_jenis: 'SK_REINTEGRASI', dasar_hukum_nomor: sk,
      dasar_hukum_tanggal: hariIni, dasar_hukum_penerbit: 'Lapas',
    });
    await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${r.json.id}`, { klien_id: k.json.id });
    await api(sv.base, reg.cookie, 'POST', `/api/klien/${k.json.id}/penjamin`,
      { nama: 'Penjamin ' + nama, hubungan: 'Istri' });
    const as = await api(sv.base, reg.cookie, 'POST', `/api/klien/${k.json.id}/layanan`, {
      registrasi_id: r.json.id, jenis_layanan: 'Pembimbingan PB', pk_id: pk.id,
      tgl_mulai: tglMulai, tgl_akhir: tglAkhir,
    });
    const tj = await api(sv.base, reg.cookie, 'POST',
      `/api/registrasi/${r.json.id}/selesaikan-wizard`, {
        penunjukan: { pk_id: pk.id, klien_id: k.json.id, registrasi_id: r.json.id,
          kedudukan_id: as.json.kedudukan_id, jenis_tugas: 'Pembimbingan PB' },
      });
    return { k, as, tj, kid: k.json.id };
  };
  const C = await buatPembimbingan('Foto Bimbing Aktif Uji', hariIni, '2028-12-31', 'SK-PB-159-AKTIF', '081222222222');
  const D = await buatPembimbingan('Foto Bimbing Berakhir Uji', '2020-01-01', '2020-12-31', 'SK-PB-159-AKHIR', '081333333333');
  cek('fixture tiga episode + berakhir terbuat',
    tjA.ok && tjB.ok && C.tj.ok && D.tj.ok,
    (tjA.teks + tjB.teks + C.tj.teks + D.tj.teks).slice(0, 300));
  const detC0 = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${C.kid}`)).json;
  const detD0 = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${D.kid}`)).json;
  cek('keaktifan fixture aktif vs berakhir',
    detC0.keaktifan === 'aktif' && detD0.keaktifan === 'berakhir',
    JSON.stringify({ c: detC0.keaktifan, d: detD0.keaktifan }));
  cek('nomor awal terbaca riwayat Data awal berlabel Nomor aktif',
    (detC0.riwayat_no_hp || []).some(r => r.no_hp === '081222222222'
      && r.sumber === 'Data awal' && r.label === 'Nomor aktif' && r.aktif === 1),
    JSON.stringify(detC0.riwayat_no_hp));

  // Buktikan gerbang episode, bukan sekadar caseload klien.pk_id:
  // kosongkan pk_id klien; pk_id episode tetap PK yang ditugaskan.
  ubahDb(dir, db => {
    for (const kid of [kA.json.id, kB.json.id, C.kid]) {
      db.prepare('UPDATE klien SET pk_id=NULL WHERE id=?').run(kid);
    }
  });

  console.log('== Foto: PK ditugaskan sukses, PK lain + Kepala 403 ==');
  const fA = await unggahFoto(sv.base, pk.cookie, kA.json.id);
  cek('PK episode Litmas unggah foto sukses', fA.ok && fA.json.foto_url, fA.teks.slice(0, 200));
  const fA2 = await unggahFoto(sv.base, pk2.cookie, kA.json.id);
  cek('PK lain unggah foto Litmas 403', fA2.status === 403, fA2.teks.slice(0, 160));
  const fKepala = await unggahFoto(sv.base, kepala.cookie, kA.json.id);
  cek('Kepala unggah foto 403 (baca saja)', fKepala.status === 403, fKepala.teks.slice(0, 160));
  const fB = await unggahFoto(sv.base, pk2.cookie, kB.json.id);
  cek('PK episode Pendampingan unggah foto sukses', fB.ok && fB.json.foto_url, fB.teks.slice(0, 200));
  const fB2 = await unggahFoto(sv.base, pk.cookie, kB.json.id);
  cek('PK lain unggah foto Pendampingan 403', fB2.status === 403, fB2.teks.slice(0, 160));
  const fC = await unggahFoto(sv.base, pk.cookie, C.kid);
  cek('PK episode Pembimbingan unggah foto sukses', fC.ok && fC.json.foto_url, fC.teks.slice(0, 200));
  const fC2 = await unggahFoto(sv.base, pk2.cookie, C.kid);
  cek('PK lain unggah foto Pembimbingan 403', fC2.status === 403, fC2.teks.slice(0, 160));
  const fReg = await unggahFoto(sv.base, reg.cookie, C.kid);
  cek('Bagian Registrasi ganti foto sukses', fReg.ok && fReg.json.foto_url !== fC.json.foto_url,
    fReg.teks.slice(0, 200));
  const bukanGambar = await unggahFoto(sv.base, pk.cookie, C.kid,
    Buffer.from('ini bukan gambar'), 'image/png', 'palsu.png');
  cek('berkas bukan gambar (label PNG) ditolak 400', bukanGambar.status === 400,
    bukanGambar.teks.slice(0, 160));
  const pdfFoto = await unggahFoto(sv.base, pk.cookie, C.kid,
    Buffer.from('%PDF-1.4 uji'), 'application/pdf', 'foto.pdf');
  cek('PDF sebagai foto ditolak 400', pdfFoto.status === 400, pdfFoto.teks.slice(0, 160));

  // Pulihkan caseload C supaya Profil 360 PK pemilik terbuka normal.
  ubahDb(dir, db => db.prepare('UPDATE klien SET pk_id=? WHERE id=?').run(pk.id, C.kid));
  const profilC = (await api(sv.base, pk.cookie, 'GET', `/api/klien/${C.kid}`)).json;
  cek('foto tampil API Profil 360 + bendera boleh untuk PK pemilik',
    profilC.foto_url === fReg.json.foto_url && profilC.foto
    && profilC.boleh_upload_foto === true && profilC.boleh_update_no_hp === true,
    JSON.stringify({ foto: profilC.foto_url, up: profilC.boleh_upload_foto, hp: profilC.boleh_update_no_hp }));
  const profilKepala = (await api(sv.base, kepala.cookie, 'GET', `/api/klien/${C.kid}`)).json;
  cek('Kepala melihat foto, tanpa hak unggah/HP',
    profilKepala.foto_url === fReg.json.foto_url
    && profilKepala.boleh_upload_foto === false && profilKepala.boleh_update_no_hp === false,
    JSON.stringify({ foto: profilKepala.foto_url, up: profilKepala.boleh_upload_foto }));
  const daftarC = (await api(sv.base, admin.cookie, 'GET',
    '/api/klien?q=Foto%20Bimbing%20Aktif&limit=5')).json;
  const barisC = (daftarC.rows || []).find(r => Number(r.id) === Number(C.kid)) || {};
  cek('foto + nomor aktif tampil API daftar klien',
    barisC.foto_url === fReg.json.foto_url && barisC.no_hp === '081222222222',
    JSON.stringify({ foto: barisC.foto_url, hp: barisC.no_hp }));
  const ambilFoto = await fetch(sv.base + fReg.json.foto_url,
    { headers: { Cookie: pk.cookie } });
  const isiFoto = Buffer.from(await ambilFoto.arrayBuffer());
  cek('berkas foto tersaji untuk PK pemilik (PNG)',
    ambilFoto.ok && (ambilFoto.headers.get('content-type') || '').includes('image/png')
    && isiFoto.equals(PNG_1PX),
    `${ambilFoto.status} ${ambilFoto.headers.get('content-type')}`);
  const ambilFotoLain = await fetch(sv.base + fReg.json.foto_url,
    { headers: { Cookie: pk2.cookie } });
  cek('berkas foto ditolak untuk PK lain 403', ambilFotoLain.status === 403,
    String(ambilFotoLain.status));
  const dokFoto = ubahDb(dir, db => db.prepare(
    "SELECT COUNT(*) c FROM dokumen WHERE klien_id=? AND jenis='Foto Klien (3 posisi)'").get(C.kid).c);
  cek('ganti foto: foto lama tetap tercatat di Dokumen (2 baris)', dokFoto === 2, String(dokFoto));
  const hapusKepala = await api(sv.base, kepala.cookie, 'DELETE', `/api/klien/${kB.json.id}/foto`);
  cek('Kepala hapus foto 403', hapusKepala.status === 403, hapusKepala.teks.slice(0, 160));
  const hapusB = await api(sv.base, pk2.cookie, 'DELETE', `/api/klien/${kB.json.id}/foto`);
  const profilB = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${kB.json.id}`)).json;
  cek('PK ditugaskan hapus foto sukses, Profil 360 tanpa foto',
    hapusB.ok && !profilB.foto_url && !profilB.foto,
    JSON.stringify({ hapus: hapusB.status, foto: profilB.foto_url }));

  console.log('== Nomor HP: riwayat lama+baru, gerbang konteks ==');
  const hpLain = await api(sv.base, pk2.cookie, 'PUT', `/api/klien/${C.kid}/no-hp`,
    { no_hp: '081999999999' });
  cek('PK lain update HP pembimbingan 403', hpLain.status === 403, hpLain.teks.slice(0, 180));
  const hpKepala = await api(sv.base, kepala.cookie, 'PUT', `/api/klien/${C.kid}/no-hp`,
    { no_hp: '081999999999' });
  cek('Kepala update HP 403', hpKepala.status === 403, hpKepala.teks.slice(0, 180));
  const hpLitmas = await api(sv.base, pk.cookie, 'PUT', `/api/klien/${kA.json.id}/no-hp`,
    { no_hp: '081999999999' });
  cek('update HP klien Litmas saja ditolak 409', hpLitmas.status === 409,
    hpLitmas.teks.slice(0, 200));
  const hpBerakhir = await api(sv.base, pk.cookie, 'PUT', `/api/klien/${D.kid}/no-hp`,
    { no_hp: '081999999999' });
  cek('update HP klien Berakhir ditolak 409', hpBerakhir.status === 409,
    hpBerakhir.teks.slice(0, 200));
  const hpBerakhirReg = await api(sv.base, reg.cookie, 'PUT', `/api/klien/${D.kid}/no-hp`,
    { no_hp: '081999999999' });
  cek('Registrasi update HP Berakhir lewat jalur ini ditolak 409',
    hpBerakhirReg.status === 409, hpBerakhirReg.teks.slice(0, 200));
  const hpBaru = await api(sv.base, pk.cookie, 'PUT', `/api/klien/${C.kid}/no-hp`,
    { no_hp: '0819-9999-9999' });
  cek('PK penanggung jawab update HP sukses, nomor aktif terbaru',
    hpBaru.ok && hpBaru.json.no_hp === '081999999999', hpBaru.teks.slice(0, 240));
  const riw = hpBaru.json.riwayat_no_hp || [];
  cek('riwayat menyimpan lama + baru berlabel',
    riw.some(r => r.no_hp === '081222222222' && r.label === 'Nomor lama' && r.sumber === 'Data awal')
    && riw.some(r => r.no_hp === '081999999999' && r.label === 'Nomor aktif'
      && r.sumber === 'Pembimbingan' && r.aktif === 1),
    JSON.stringify(riw));
  const profilHp = (await api(sv.base, pk.cookie, 'GET', `/api/klien/${C.kid}`)).json;
  cek('nomor aktif terbaru + riwayat tampil Profil 360',
    profilHp.no_hp === '081999999999' && (profilHp.riwayat_no_hp || []).length === 2,
    JSON.stringify({ hp: profilHp.no_hp, riw: profilHp.riwayat_no_hp }));
  const hpSama = await api(sv.base, pk.cookie, 'PUT', `/api/klien/${C.kid}/no-hp`,
    { no_hp: '081999999999' });
  cek('update nomor yang sama tidak membuat riwayat dobel',
    hpSama.ok && (hpSama.json.riwayat_no_hp || []).length === 2,
    hpSama.teks.slice(0, 200));
  const hpReg = await api(sv.base, reg.cookie, 'PUT', `/api/klien/${C.kid}/no-hp`,
    { no_hp: '081888888888' });
  cek('Bagian Registrasi update HP klien Sedang Dibimbing sukses',
    hpReg.ok && hpReg.json.no_hp === '081888888888'
    && (hpReg.json.riwayat_no_hp || []).length === 3,
    hpReg.teks.slice(0, 240));
  const hpInvalid = await api(sv.base, pk.cookie, 'PUT', `/api/klien/${C.kid}/no-hp`,
    { no_hp: '123' });
  cek('nomor HP tidak sah ditolak 400', hpInvalid.status === 400, hpInvalid.teks.slice(0, 160));
  const daftarHp = (await api(sv.base, admin.cookie, 'GET',
    '/api/klien?q=Foto%20Bimbing%20Aktif&limit=5')).json;
  const barisHp = (daftarHp.rows || []).find(r => Number(r.id) === Number(C.kid)) || {};
  cek('nomor aktif terbaru tampil daftar klien', barisHp.no_hp === '081888888888',
    JSON.stringify(barisHp.no_hp));
  console.log('== Registrasi satu episode: reproduksi Ajeng 3 baris ==');
  // Screenshot Fayhsa: satu episode Litmas PB tampil 3 baris
  // registrasi (Penjamin + 2 Registrasi Selesai). Fixture A adalah
  // episode Litmas PB selesai; tambahkan dua baris pasangannya.
  const regAjengIds = ubahDb(dir, db => {
    const dup = db.prepare(`INSERT INTO registrasi
      (klien_id, jenis_masuk, tahap, kedudukan_id, tgl_diterima, pemohon)
      VALUES (?, 'PERMINTAAN_LITMAS', 'SELESAI', ?, ?, 'Lapas Uji')`)
      .run(kA.json.id, asA.json.kedudukan_id, hariIni);
    const stuck = db.prepare(`INSERT INTO registrasi
      (klien_id, jenis_masuk, tahap, kedudukan_id, tgl_diterima, pemohon)
      VALUES (?, 'PERMINTAAN_LITMAS', 'PENJAMIN', NULL, ?, 'Lapas Uji')`)
      .run(kA.json.id, hariIni);
    return [rA.json.id, Number(dup.lastInsertRowid), Number(stuck.lastInsertRowid)];
  });
  const daftarRegA = (await api(sv.base, admin.cookie, 'GET',
    '/api/registrasi?q=Foto%20Litmas%20Uji')).json;
  const barisRegA = (Array.isArray(daftarRegA) ? daftarRegA : daftarRegA.rows || []).filter(r => Number(r.klien_id) === Number(kA.json.id));
  cek('Ajeng: 3 baris registrasi satu episode menjadi 1 baris Selesai',
    barisRegA.length === 1 && barisRegA[0].tahap === 'SELESAI'
    && barisRegA[0].jumlah_baris_episode === 3
    && regAjengIds.every(id => (barisRegA[0].episode_registrasi_ids || []).map(Number).includes(Number(id))),
    JSON.stringify(barisRegA).slice(0, 320));
  const daftarRegSemua = (await api(sv.base, admin.cookie, 'GET', '/api/registrasi')).json;
  const aktifDaftar = (Array.isArray(daftarRegSemua) ? daftarRegSemua : daftarRegSemua.rows || [])
    .filter(r => !['SELESAI', 'DITOLAK'].includes(r.tahap)).length;
  const dashReg = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json;
  const aktifKartu = (dashReg.antreanRegistrasi || [])
    .reduce((a, x) => a + (x.jumlah || 0), 0);
  cek('kartu antrean Beranda sinkron daftar Registrasi (tanpa Penjamin Ajeng)',
    aktifKartu === aktifDaftar
    && !(dashReg.antreanRegistrasi || []).some(x => x.tahap === 'PENJAMIN'),
    JSON.stringify({ kartu: dashReg.antreanRegistrasi, aktifDaftar }));
  // Sisa Penjamin beda jenis + tanggal lebih lama (klien lama,
  // penjamin lama dipilih, assign + tunjuk sudah terjadi sesudah
  // baris ini dibuat): tahap turunan naik Selesai, tetap 1 baris,
  // tidak masuk antrean.
  ubahDb(dir, db => db.prepare(`INSERT INTO registrasi
    (klien_id, jenis_masuk, tahap, kedudukan_id, tgl_diterima, pemohon, created_at)
    VALUES (?, 'SK_PB', 'PENJAMIN', NULL, date('now','localtime','-1 day'),
      'Lapas Uji', datetime('now','localtime','-1 day'))`).run(kA.json.id));
  const daftarRegA3 = (await api(sv.base, admin.cookie, 'GET',
    '/api/registrasi?q=Foto%20Litmas%20Uji')).json;
  const barisRegA3 = (Array.isArray(daftarRegA3) ? daftarRegA3 : daftarRegA3.rows || [])
    .filter(r => Number(r.klien_id) === Number(kA.json.id));
  const dashReg3 = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json;
  cek('sisa Penjamin beda jenis/tanggal: 1 baris Selesai, antrean kosong untuk episode',
    barisRegA3.length === 1 && barisRegA3[0].tahap === 'SELESAI'
    && !(dashReg3.antreanRegistrasi || []).some(x => x.tahap === 'PENJAMIN'),
    JSON.stringify({ baris: barisRegA3.map(r => [r.id, r.tahap]), antrean: dashReg3.antreanRegistrasi }));
  const daftarKlienA = (await api(sv.base, admin.cookie, 'GET',
    '/api/klien?q=Foto%20Litmas%20Uji&limit=5')).json;
  cek('sisa registrasi Penjamin tidak menyembunyikan Ajeng dari Daftar Klien',
    (daftarKlienA.rows || []).some(r => Number(r.id) === Number(kA.json.id)),
    JSON.stringify((daftarKlienA.rows || []).map(r => r.nama)));
  // Multi-episode sah berkedudukan berbeda tetap dua baris.
  ubahDb(dir, db => {
    const ked = db.prepare(`INSERT INTO kedudukan_hukum
      (klien_id, tahap, jenis, program, tgl_mulai, status)
      VALUES (?, 'PRA_AJUDIKASI', 'Litmas Diversi', 'DIVERSI', ?, 'Aktif')`)
      .run(kB.json.id, hariIni);
    db.prepare(`INSERT INTO registrasi
      (klien_id, jenis_masuk, tahap, kedudukan_id, tgl_diterima, pemohon)
      VALUES (?, 'PERMINTAAN_LITMAS', 'SELESAI', ?, ?, 'PN Uji')`)
      .run(kB.json.id, ked.lastInsertRowid, hariIni);
  });
  const daftarRegB = (await api(sv.base, admin.cookie, 'GET',
    '/api/registrasi?q=Foto%20Pendampingan%20Uji')).json;
  cek('episode berkedudukan berbeda tetap 2 baris registrasi',
    (Array.isArray(daftarRegB) ? daftarRegB : daftarRegB.rows || []).filter(r => Number(r.klien_id) === Number(kB.json.id)).length === 2,
    JSON.stringify((Array.isArray(daftarRegB) ? daftarRegB : daftarRegB.rows || []).map(r => [r.id, r.tahap, r.kedudukan_id])));
  // Baris Ditolak pelimpahan lama tanpa nama: sembunyi dari daftar
  // biasa, tampil sebagai riwayat bila dicari / filter Ditolak.
  const regDitolakId = ubahDb(dir, db => Number(db.prepare(`INSERT INTO registrasi
    (klien_id, jenis_masuk, tahap, tgl_diterima, pemohon)
    VALUES (NULL, 'PELIMPAHAN', 'DITOLAK', ?, 'Bapas Pelimpah Lama')`)
    .run(hariIni).lastInsertRowid));
  const regBiasa = (await api(sv.base, admin.cookie, 'GET', '/api/registrasi')).json;
  const regBiasaRows = Array.isArray(regBiasa) ? regBiasa : regBiasa.rows || [];
  cek('Ditolak lama tanpa nama tidak tampil di daftar biasa',
    !regBiasaRows.some(r => Number(r.id) === regDitolakId));
  const regCari = (await api(sv.base, admin.cookie, 'GET',
    '/api/registrasi?q=Bapas%20Pelimpah%20Lama')).json;
  const regCariRows = Array.isArray(regCari) ? regCari : regCari.rows || [];
  const regFilterDitolak = (await api(sv.base, admin.cookie, 'GET',
    '/api/registrasi?tahap=DITOLAK')).json;
  const regFilterRows = Array.isArray(regFilterDitolak) ? regFilterDitolak : regFilterDitolak.rows || [];
  cek('Ditolak lama tampil sebagai riwayat bila dicari / filter Ditolak',
    regCariRows.some(r => Number(r.id) === regDitolakId)
    && regFilterRows.some(r => Number(r.id) === regDitolakId));
  const hitungTahap = {};
  regBiasaRows.forEach(r => { hitungTahap[r.tahap] = (hitungTahap[r.tahap] || 0) + 1; });
  cek('kartu tahap + ringkasan dari daftar dedupe (Penjamin Ajeng tidak terhitung)',
    !hitungTahap.PENJAMIN && (hitungTahap.SELESAI || 0) >= 1,
    JSON.stringify(hitungTahap));
  // Penulisan ke depan tidak dobel per episode.
  const jumlahRegA0 = ubahDb(dir, db => db.prepare(
    'SELECT COUNT(*) c FROM registrasi WHERE klien_id=?').get(kA.json.id).c);
  const regUlang = await api(sv.base, reg.cookie, 'POST', '/api/registrasi', {
    klien_id: kA.json.id, jenis_masuk: 'PERMINTAAN_LITMAS', tgl_diterima: hariIni,
    pemohon: 'Lapas Uji',
  });
  const jumlahRegA1 = ubahDb(dir, db => db.prepare(
    'SELECT COUNT(*) c FROM registrasi WHERE klien_id=?').get(kA.json.id).c);
  cek('buat registrasi episode sama memakai baris lama, tanpa baris baru',
    regUlang.ok && regUlang.json.episode_sama && jumlahRegA1 === jumlahRegA0,
    JSON.stringify({ reg: regUlang.json, jumlahRegA0, jumlahRegA1 }));
  const tugasA0 = ubahDb(dir, db => db.prepare(
    'SELECT COUNT(*) c FROM tugas_pk WHERE klien_id=?').get(kA.json.id).c);
  const regDup = await api(sv.base, reg.cookie, 'POST', '/api/registrasi',
    { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Uji', tgl_diterima: hariIni });
  await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${regDup.json.id}`,
    { klien_id: kA.json.id });
  const assignDup = await api(sv.base, reg.cookie, 'POST',
    `/api/klien/${kA.json.id}/layanan`, {
      registrasi_id: regDup.json.id, jenis_layanan: 'Litmas PB', jenis_litmas: 'PB',
      pemohon: 'Lapas Uji', tgl_diterima: hariIni,
    });
  const selesaiDup = await api(sv.base, reg.cookie, 'POST',
    `/api/registrasi/${regDup.json.id}/selesaikan-wizard`, {
      penunjukan: { pk_id: pk.id, klien_id: kA.json.id, registrasi_id: regDup.json.id,
        kedudukan_id: asA.json.kedudukan_id, litmas_id: asA.json.litmas_id,
        jenis_tugas: 'Laksanakan Litmas PB' },
    });
  const tugasA1 = ubahDb(dir, db => db.prepare(
    'SELECT COUNT(*) c FROM tugas_pk WHERE klien_id=?').get(kA.json.id).c);
  const daftarRegA2 = (await api(sv.base, admin.cookie, 'GET',
    '/api/registrasi?q=Foto%20Litmas%20Uji')).json;
  cek('assign + selesaikan duplikat episode: wakil sama, tugas tidak dobel, daftar tetap 1',
    assignDup.ok && Number(assignDup.json.registrasi_wakil_id) === Number(rA.json.id)
    && selesaiDup.ok && selesaiDup.json.idempoten && tugasA1 === tugasA0
    && (Array.isArray(daftarRegA2) ? daftarRegA2 : daftarRegA2.rows || []).filter(r => Number(r.klien_id) === Number(kA.json.id)).length === 1,
    JSON.stringify({ assign: assignDup.json, selesai: selesaiDup.json, tugasA0, tugasA1 }).slice(0, 320));

  console.log('== Gerbang satu Litmas berjalan per klien ==');
  const profilA = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${kA.json.id}`)).json;
  const litmasA = (profilA.litmas || [])[0] || {};
  cek('fixture Litmas A berjalan bertugas', litmasA.status === 'Masuk' && !!litmasA.no_permintaan,
    JSON.stringify(litmasA).slice(0, 200));
  const assignLitmasBaru = await api(sv.base, reg.cookie, 'POST',
    `/api/klien/${kA.json.id}/layanan`, {
      jenis_layanan: 'Litmas CB', jenis_litmas: 'CB',
      pemohon: 'Lapas Uji', tgl_diterima: hariIni,
    });
  cek('assign Litmas baru saat Litmas berjalan ditolak 409 bernomor Litmas berjalan',
    assignLitmasBaru.status === 409
    && (assignLitmasBaru.json.error || '').includes(litmasA.no_permintaan)
    && /selesaikan Litmas berjalan/i.test(assignLitmasBaru.json.error || ''),
    assignLitmasBaru.teks.slice(0, 260));
  const tambahLitmasBaru = await api(sv.base, reg.cookie, 'POST', '/api/litmas', {
    klien_id: kA.json.id, jenis_litmas: 'CB', pemohon: 'Lapas Uji', tgl_diterima: hariIni,
  });
  cek('tambah Litmas langsung saat berjalan ditolak 409 bernomor',
    tambahLitmasBaru.status === 409
    && (tambahLitmasBaru.json.error || '').includes(litmasA.no_permintaan),
    tambahLitmasBaru.teks.slice(0, 260));
  // Layanan lain tidak terhalang: Pembimbingan PB berdasar hukum.
  const rSkA = await api(sv.base, reg.cookie, 'POST', '/api/registrasi', {
    jenis_masuk: 'SK_PB', pemohon: 'Lapas Uji',
    dasar_hukum_jenis: 'SK_REINTEGRASI', dasar_hukum_nomor: 'SK-PB-159-A',
    dasar_hukum_tanggal: hariIni, dasar_hukum_penerbit: 'Lapas',
  });
  await api(sv.base, reg.cookie, 'PUT', `/api/registrasi/${rSkA.json.id}`,
    { klien_id: kA.json.id });
  const assignBimbingA = await api(sv.base, reg.cookie, 'POST',
    `/api/klien/${kA.json.id}/layanan`, {
      registrasi_id: rSkA.json.id, jenis_layanan: 'Pembimbingan PB',
      tgl_mulai: hariIni, tgl_akhir: '2028-12-31',
    });
  cek('Pembimbingan tetap lolos saat Litmas berjalan', assignBimbingA.ok,
    assignBimbingA.teks.slice(0, 220));
  const assignPendB = await api(sv.base, reg.cookie, 'POST',
    `/api/klien/${kB.json.id}/layanan`, {
      jenis_layanan: 'Pendampingan Diversi Pengadilan',
      tgl_mulai: hariIni, asal_permintaan: 'PN Uji',
    });
  cek('Pendampingan tetap lolos (tanpa Litmas berjalan menghalangi)',
    assignPendB.ok, assignPendB.teks.slice(0, 220));
  ubahDb(dir, db => db.prepare("UPDATE litmas SET status='Selesai' WHERE id=?")
    .run(asA.json.litmas_id));
  const assignSesudahSelesai = await api(sv.base, reg.cookie, 'POST',
    `/api/klien/${kA.json.id}/layanan`, {
      jenis_layanan: 'Litmas CB', jenis_litmas: 'CB',
      pemohon: 'Lapas Uji', tgl_diterima: hariIni,
    });
  cek('sesudah Litmas selesai, assign Litmas baru lolos',
    assignSesudahSelesai.ok && assignSesudahSelesai.json.litmas_id,
    assignSesudahSelesai.teks.slice(0, 220));
  cek('log start bersih', !/Cannot access|before initialization/i.test(sv.log()));
} finally { await sv.berhenti(); }

console.log('== Migrasi DB lama: nomor impor jadi riwayat awal ==');
{
  // Sisipkan klien bernomor HP seolah data lama/impor, restart server
  // (migrasi jalan lagi, idempoten), riwayat awal harus terbentuk.
  const kidLama = ubahDb(dir, db => {
    const info = db.prepare(`INSERT INTO klien
      (no_registrasi, nama, kategori, jenis_program, no_hp, status)
      VALUES ('REG-UJI-159-LAMA', 'Klien Lama Uji', 'Dewasa', 'PB', '081777777777', 'Registrasi')`).run();
    return info.lastInsertRowid;
  });
  sv = await jalankanServer(dir);
  try {
    const admin = await login(sv.base, 'admin', 'admin123');
    const det = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${kidLama}`)).json;
    cek('restart migrasi: nomor lama jadi riwayat Data awal aktif',
      (det.riwayat_no_hp || []).some(r => r.no_hp === '081777777777'
        && r.sumber === 'Data awal' && r.label === 'Nomor aktif'),
      JSON.stringify(det.riwayat_no_hp));
    const jumlah = ubahDb(dir, db => db.prepare(
      'SELECT COUNT(*) c FROM riwayat_no_hp_klien WHERE klien_id=?').get(kidLama).c);
    cek('backfill riwayat tepat satu baris (idempoten)', jumlah === 1, String(jumlah));
  } finally { await sv.berhenti(); }
}

console.log('== Session idle/logout/cache ==');
{
  const dirSesi = buatSandbox();
  const svSesi = await jalankanServer(dirSesi, { MONALISA_SESSION_IDLE_MS: '1800' });
  try {
    const rLogin = await fetch(svSesi.base + '/api/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'admin123' }),
    });
    const setCookie = rLogin.headers.get('set-cookie') || '';
    const cookieSesi = setCookie.split(';')[0];
    cek('cookie session httpOnly + sameSite + cache login no-store',
      /httponly/i.test(setCookie) && /samesite=lax/i.test(setCookie)
      && (rLogin.headers.get('cache-control') || '').includes('no-store'),
      setCookie.slice(0, 160));
    const me1 = await api(svSesi.base, cookieSesi, 'GET', '/api/me');
    cek('session aktif: /api/me ok + Cache-Control no-store',
      me1.ok && (me1.headers.get('cache-control') || '').includes('no-store'));
    const index = await fetch(svSesi.base + '/');
    cek('halaman utama Cache-Control no-store',
      (index.headers.get('cache-control') || '').includes('no-store'));
    await tidur(1000);
    const me2 = await api(svSesi.base, cookieSesi, 'GET', '/api/me');
    await tidur(1000);
    const me3 = await api(svSesi.base, cookieSesi, 'GET', '/api/me');
    cek('aktivitas memperpanjang session melewati batas idle awal',
      me2.ok && me3.ok, JSON.stringify([me2.status, me3.status]));
    await tidur(2200);
    const me4 = await api(svSesi.base, cookieSesi, 'GET', '/api/me');
    cek('idle melewati batas: session habis 401 sesi_habis',
      me4.status === 401 && me4.json && me4.json.sesi_habis === true,
      me4.teks.slice(0, 160));
    const sesi2 = await login(svSesi.base, 'admin', 'admin123');
    await api(svSesi.base, sesi2.cookie, 'POST', '/api/logout');
    const me5 = await api(svSesi.base, sesi2.cookie, 'GET', '/api/me');
    cek('sesudah logout session tidak bisa dipakai lagi (Back aman)',
      me5.status === 401, me5.teks.slice(0, 120));
  } finally { await svSesi.berhenti(); }
}

console.log(`\nHasil test-v159: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
