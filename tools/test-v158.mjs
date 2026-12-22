// Uji v1.58 — Monitoring Satu Episode (bug screenshot Fayhsa
// 14 Des 2026 23:01 WIB: satu tugas Litmas PB Ajeng, beban +
// Daftar Alur terhitung 2).
// Jalankan dari root salinan uji: node tools/test-v158.mjs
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

console.log('== Sintaks + versi + definisi ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.86';"));
cek('definisi v1.58 ada di AGENTS.md', agents.includes('## Definisi v1.58'));
cek('server: wakil episode satu pintu hitungan',
  ['function alurWakilEpisodeSQL', 'function episodeSamaAlurSQL',
   'function pkEpisodeAlurSQL', 'function migrateV158'].every(t => srv.includes(t)));
cek('wakil dipakai pipeline/beban/daftar/antrean/perhatian (v1.89: terpusat helper fakta alur)',
  (srv.match(/alurWakilEpisodeSQL\('a'\)/g) || []).length >= 3
  && (srv.match(/barisAlurBertugasV189\(\)/g) || []).length >= 6);
cek('server: gerbang terdaftar pembimbingan + picker konteks',
  srv.includes('function gerbangTerdaftarPembimbingan')
  && srv.includes("konteks === 'terdaftar_pembimbingan'")
  && (srv.match(/tolakBelumTerdaftar\(res/g) || []).length >= 15);
cek('UI: picker konteks terdaftar + pesan registrasi dulu',
  app.includes("klienPickerHTML('pngKlien'")
  && (app.match(/'terdaftar_pembimbingan'\)/g) || []).length >= 10
  && app.includes('registrasi pembimbingan dulu')
  && app.includes('Hanya klien Aktif Bimbingan'));

function buatSandbox(dbSumber = null) {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v158-'));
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
let portBerikut = 32658 + Math.floor(Math.random() * 300);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v158', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
  return { ok: r.ok, status: r.status, json, teks };
}
const hariIni = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
function bacaDb(dir, fn) {
  const db = new Database(path.join(dir, 'data', 'monalisa.db'), { readOnly: true });
  try { return fn(db); } finally { db.close(); }
}
const totalPipeline = (m) => (m.perTahap || []).reduce((a, t) => a + (t.jumlah || 0), 0);

const tahapJumlah = (m, t) => ((m.perTahap || []).find(x => x.tahap === t) || {}).jumlah || 0;
const bebanPk = (m, id) => (m.perPK || []).find(x => Number(x.pk_id) === Number(id)) || {};
const layananKlien = (m, kid) => ((m.layanan || {}).daftar || []).filter(d => Number(d.klien_id) === Number(kid));

console.log('== Sandbox segar: kasus Ajeng satu episode ==');
{
  const dir = buatSandbox();
  const sv = await jalankanServer(dir);
  try {
    const admin = await login(sv.base, 'admin', 'admin123');
    const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
    const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
    const pk2 = await login(sv.base, 'pk_anak', 'pk123');
    cek('login peran seed', [admin, reg, pk, pk2].every(x => x.ok && x.id));

    // Wizard registrasi Ajeng: registrasi -> klien -> penjamin ->
    // assign Litmas PB -> Penunjukan PK (selesaikan-wizard).
    const rAjeng = await api(sv.base, reg.cookie, 'POST', '/api/registrasi',
      { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Uji', tgl_diterima: hariIni });
    const kAjeng = await api(sv.base, reg.cookie, 'POST', '/api/klien', {
      nama: 'Ajeng Uji', kategori: 'Dewasa', jenis_program: 'PB', jenis_kelamin: 'P',
      tgl_lahir: '1995-03-04', registrasi_id: rAjeng.json.id,
    });
    cek('klien Ajeng dibuat', kAjeng.ok && kAjeng.json.id, kAjeng.teks.slice(0, 180));
    const kid = kAjeng.json.id;
    await api(sv.base, reg.cookie, 'POST', `/api/klien/${kid}/penjamin`,
      { nama: 'Penjamin Ajeng', hubungan: 'Ibu' });
    const asAjeng = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kid}/layanan`, {
      registrasi_id: rAjeng.json.id, jenis_layanan: 'Litmas PB', jenis_litmas: 'PB',
      pemohon: 'Lapas Uji', no_permintaan: '1/Lit.PB/14/XII/2026', tgl_diterima: hariIni,
    });
    cek('assign Litmas PB Ajeng', asAjeng.ok && asAjeng.json.litmas_id, asAjeng.teks.slice(0, 200));
    const tunjuk = await api(sv.base, reg.cookie, 'POST',
      `/api/registrasi/${rAjeng.json.id}/selesaikan-wizard`, {
        penunjukan: {
          pk_id: pk.id, klien_id: kid, registrasi_id: rAjeng.json.id,
          kedudukan_id: asAjeng.json.kedudukan_id, litmas_id: asAjeng.json.litmas_id,
          jenis_tugas: 'Laksanakan Litmas PB',
        },
      });
    cek('Penunjukan PK Ajeng', tunjuk.ok && tunjuk.json.tugas_id, tunjuk.teks.slice(0, 200));
    // PK mulai melaksanakan: tahap Pelaksanaan PK.
    const mulai = await api(sv.base, pk.cookie, 'PUT', `/api/tugas/${tunjuk.json.tugas_id}`,
      { status: 'DIPROSES' });
    cek('tugas Ajeng mulai diproses', mulai.ok, mulai.teks.slice(0, 160));

    const cekSatuEpisode = async (label) => {
      const mon = (await api(sv.base, admin.cookie, 'GET', '/api/monitoring')).json;
      const alur = (await api(sv.base, admin.cookie, 'GET',
        `/api/alur?terdaftar=1&klien_id=${kid}&page=1&limit=10`)).json;
      const tugasSaya = (await api(sv.base, pk.cookie, 'GET', '/api/tugas')).json;
      const tugasRows = (tugasSaya.rows || tugasSaya || [])
        .filter(t => Number(t.klien_id) === Number(kid));
      cek(`${label}: beban Alur Aktif PK = 1`, bebanPk(mon, pk.id).aktif === 1,
        JSON.stringify(mon).slice(0,300));
      cek(`${label}: pipeline episode Ajeng = 1 di Pelaksanaan PK`,
        tahapJumlah(mon, 'PELAKSANAAN') >= 1 && tahapJumlah(mon, 'LAYANAN') === 0,
        JSON.stringify(mon.perTahap));
      cek(`${label}: Daftar Alur Ajeng = 1 baris tahap terjauh`,
        alur.total === 1 && alur.rows[0].tahap === 'PELAKSANAAN'
        && Number(alur.rows[0].litmas_id) === Number(asAjeng.json.litmas_id),
        JSON.stringify(alur).slice(0, 300));
      cek(`${label}: Layanan Terpantau Ajeng = 1 Berjalan`,
        layananKlien(mon, kid).length === 1
        && layananKlien(mon, kid)[0].status_layanan === 'Berjalan',
        JSON.stringify(layananKlien(mon, kid)).slice(0, 240));
      cek(`${label}: Tugas Saya Ajeng = 1`, tugasRows.length === 1,
        JSON.stringify(tugasRows).slice(0, 200));
      return { mon, alur };
    };
    await cekSatuEpisode('wizard normal');

    // Baris pasangan lama persis screenshot: alur registrasi jenis
    // Litmas, kedudukan episode yang sama, tanpa Litmas sendiri,
    // tahap turunan Assign Layanan, ber-surat tugas ST-2026-0001.
    {
      const db = new Database(path.join(dir, 'data', 'monalisa.db'));
      const info = db.prepare(`INSERT INTO alur_kasus
        (klien_id, registrasi_id, kedudukan_id, litmas_id, jenis_usulan, tahap, status, pk_id)
        VALUES (?,?,?,?, 'Litmas', 'PELAKSANAAN', 'BERJALAN', ?)`).run(
        kid, rAjeng.json.id, asAjeng.json.kedudukan_id, null, pk.id);
      db.prepare(`INSERT INTO surat_tugas
        (nomor, alur_id, klien_id, pk_id, jenis_layanan, tgl_terbit, status)
        VALUES ('ST-2026-0001', ?, ?, ?, 'Laksanakan Litmas PB', ?, 'DRAFT')`).run(
        info.lastInsertRowid, kid, pk.id, hariIni);
      db.close();
    }
    const sesudah = await cekSatuEpisode('dengan baris pasangan lama');
    cek('wakil menampilkan surat tugas episode + Litmas (sprint)',
      sesudah.alur.rows[0].surat_tugas
      && sesudah.alur.rows[0].surat_tugas.nomor === 'ST-2026-0001'
      && sesudah.alur.rows[0].litmas_no === '1/Lit.PB/14/XII/2026',
      JSON.stringify(sesudah.alur.rows[0]).slice(0, 320));
    const monPk = (await api(sv.base, pk.cookie, 'GET', '/api/monitoring')).json;
    cek('PK pemilik: pipeline + beban tetap 1',
      totalPipeline(monPk) === 1 && bebanPk(monPk, pk.id).aktif === 1,
      JSON.stringify({ p: totalPipeline(monPk), b: bebanPk(monPk, pk.id) }));

    // Butuh perhatian: tenggat Litmas lewat -> tepat 1 untuk Ajeng.
    {
      const db = new Database(path.join(dir, 'data', 'monalisa.db'));
      db.prepare("UPDATE litmas SET deadline=date('now','localtime','-2 days') WHERE id=?")
        .run(asAjeng.json.litmas_id);
      db.close();
    }
    const monPerhatian = (await api(sv.base, admin.cookie, 'GET', '/api/monitoring')).json;
    cek('butuh perhatian Ajeng tepat 1',
      (monPerhatian.butuhPerhatian || []).filter(x => Number(x.klien_id) === Number(kid)).length === 1,
      JSON.stringify(monPerhatian).slice(0, 260));

    // Penunjukan hanya membawa registrasi (layanan terakhir wizard
    // tidak terbawa): Litmas episode dilengkapi, sprint lahir,
    // Surat Tugas tidak terbit dobel, tetap satu episode.
    const r2 = await api(sv.base, reg.cookie, 'POST', '/api/registrasi',
      { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Rutan Uji', tgl_diterima: hariIni });
    const k2 = await api(sv.base, reg.cookie, 'POST', '/api/klien', {
      nama: 'Klien Registrasi Saja', kategori: 'Dewasa', jenis_program: 'CB',
      jenis_kelamin: 'L', tgl_lahir: '1991-01-01', registrasi_id: r2.json.id,
    });
    const as2 = await api(sv.base, reg.cookie, 'POST', `/api/klien/${k2.json.id}/layanan`, {
      registrasi_id: r2.json.id, jenis_layanan: 'Litmas CB', jenis_litmas: 'CB',
      pemohon: 'Rutan Uji', tgl_diterima: hariIni,
    });
    const tunjuk2 = await api(sv.base, reg.cookie, 'POST',
      `/api/registrasi/${r2.json.id}/selesaikan-wizard`, {
        penunjukan: { pk_id: pk.id, jenis_tugas: 'Laksanakan Litmas CB' },
      });
    cek('penunjukan registrasi-saja diterima', tunjuk2.ok && tunjuk2.json.tugas_id,
      tunjuk2.teks.slice(0, 200));
    const tugas2 = bacaDb(dir, db => db.prepare('SELECT * FROM tugas_pk WHERE id=?')
      .get(tunjuk2.json.tugas_id));
    const sprint2 = bacaDb(dir, db => db.prepare(
      'SELECT COUNT(*) c FROM surat_perintah WHERE litmas_id=?').get(as2.json.litmas_id).c);
    const st2 = bacaDb(dir, db => db.prepare(
      'SELECT COUNT(*) c FROM surat_tugas WHERE klien_id=?').get(k2.json.id).c);
    cek('tugas registrasi-saja tertaut Litmas episode + sprint, tanpa ST dobel',
      Number(tugas2.litmas_id) === Number(as2.json.litmas_id) && sprint2 >= 1 && st2 === 0,
      JSON.stringify({ lit: tugas2.litmas_id, sprint2, st2 }));
    const alur2 = (await api(sv.base, admin.cookie, 'GET',
      `/api/alur?terdaftar=1&klien_id=${k2.json.id}&page=1&limit=10`)).json;
    cek('episode registrasi-saja Daftar Alur = 1', alur2.total === 1,
      JSON.stringify(alur2).slice(0, 240));

    // Multi-layanan anak: Pendampingan Diversi + Litmas Diversi
    // di bawah registrasi yang sama tetap dua episode.
    const rAnak = await api(sv.base, reg.cookie, 'POST', '/api/registrasi',
      { jenis_masuk: 'PERMINTAAN_PENDAMPINGAN', pemohon: 'PN Uji', tgl_diterima: hariIni });
    const kAnak = await api(sv.base, reg.cookie, 'POST', '/api/klien', {
      nama: 'Anak Multi Layanan', kategori: 'Anak', jenis_program: 'DIVERSI',
      tgl_lahir: '2012-05-01', registrasi_id: rAnak.json.id,
    });
    const asPend = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kAnak.json.id}/layanan`, {
      registrasi_id: rAnak.json.id, jenis_layanan: 'Pendampingan Diversi Pengadilan',
      tgl_mulai: hariIni, asal_permintaan: 'PN Uji',
    });
    const asLitAnak = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kAnak.json.id}/layanan`, {
      registrasi_id: rAnak.json.id, jenis_layanan: 'Litmas Diversi', jenis_litmas: 'DIVERSI',
      pemohon: 'PN Uji', tgl_diterima: hariIni,
    });
    cek('assign dua layanan anak', asPend.ok && asLitAnak.ok && asLitAnak.json.litmas_id,
      (asPend.teks + asLitAnak.teks).slice(0, 240));
    const tunjukPend = await api(sv.base, reg.cookie, 'POST', '/api/tugas', {
      pk_id: pk2.id, klien_id: kAnak.json.id, registrasi_id: rAnak.json.id,
      kedudukan_id: asPend.json.kedudukan_id, jenis_tugas: 'Lakukan Pendampingan Diversi',
    });
    const tunjukLitAnak = await api(sv.base, reg.cookie, 'POST', '/api/tugas', {
      pk_id: pk2.id, klien_id: kAnak.json.id, registrasi_id: rAnak.json.id,
      kedudukan_id: asLitAnak.json.kedudukan_id, litmas_id: asLitAnak.json.litmas_id,
      jenis_tugas: 'Laksanakan Litmas Diversi',
    });
    cek('penunjukan dua layanan anak', tunjukPend.ok && tunjukLitAnak.ok,
      (tunjukPend.teks + tunjukLitAnak.teks).slice(0, 240));
    const tugasPend = bacaDb(dir, db => db.prepare('SELECT * FROM tugas_pk WHERE id=?')
      .get(tunjukPend.json.id));
    cek('tugas Pendampingan tidak ketempelan Litmas sebelahnya',
      !tugasPend.litmas_id, JSON.stringify({ lit: tugasPend.litmas_id }));
    const monMulti = (await api(sv.base, admin.cookie, 'GET', '/api/monitoring')).json;
    const alurAnak = (await api(sv.base, admin.cookie, 'GET',
      `/api/alur?terdaftar=1&klien_id=${kAnak.json.id}&page=1&limit=10`)).json;
    cek('multi-layanan: Daftar Alur anak = 2', alurAnak.total === 2,
      JSON.stringify(alurAnak.rows && alurAnak.rows.map(r => r.jenis_usulan)).slice(0, 240));
    cek('multi-layanan: Layanan Terpantau anak = 2',
      layananKlien(monMulti, kAnak.json.id).length === 2,
      JSON.stringify(layananKlien(monMulti, kAnak.json.id)).slice(0, 300));
    cek('multi-layanan: beban PK anak = 2', bebanPk(monMulti, pk2.id).aktif === 2,
      JSON.stringify(bebanPk(monMulti, pk2.id)));

    // Historis/assign tanpa tugas: tidak masuk Monitoring.
    const r3 = await api(sv.base, reg.cookie, 'POST', '/api/registrasi',
      { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Uji', tgl_diterima: hariIni });
    const k3 = await api(sv.base, reg.cookie, 'POST', '/api/klien', {
      nama: 'Saring Litmas Uji', kategori: 'Dewasa', jenis_program: 'PB',
      jenis_kelamin: 'L', tgl_lahir: '1990-01-01', registrasi_id: r3.json.id,
    });
    await api(sv.base, reg.cookie, 'POST', `/api/klien/${k3.json.id}/layanan`, {
      registrasi_id: r3.json.id, jenis_layanan: 'Litmas PB', jenis_litmas: 'PB',
      pemohon: 'Lapas Uji', tgl_diterima: hariIni,
    });
    const monHist = (await api(sv.base, admin.cookie, 'GET', '/api/monitoring')).json;
    const alur3 = (await api(sv.base, admin.cookie, 'GET',
      `/api/alur?terdaftar=1&klien_id=${k3.json.id}&page=1&limit=10`)).json;
    cek('tanpa tugas: Daftar Alur + Layanan Terpantau = 0',
      alur3.total === 0 && layananKlien(monHist, k3.json.id).length === 0,
      JSON.stringify({ alur: alur3.total, layanan: layananKlien(monHist, k3.json.id).length }));

    // Pengawasan untuk klien Litmas saja kini ditolak gerbang
    // v1.58 (diuji lengkap di bagian gerbang di bawah); pengawasan
    // klien Sedang Dibimbing tetap terpantau satu.

    // Antrean Sidang TPP: Ajeng lolos anev -> tepat 1 antrean +
    // menunggu sidang beban PK = 1 (baris pasangan tidak dobel).
    {
      const db = new Database(path.join(dir, 'data', 'monalisa.db'));
      db.prepare("UPDATE litmas SET status='Selesai', deadline=NULL WHERE id=?")
        .run(asAjeng.json.litmas_id);
      db.prepare(`INSERT INTO anev_litmas (litmas_id, pemeriksa_id, hasil, tgl_periksa)
        VALUES (?, ?, 'LAYAK_SIDANG', ?)`).run(asAjeng.json.litmas_id, pk2.id, hariIni);
      db.close();
    }
    const antre = (await api(sv.base, admin.cookie, 'GET', '/api/antrian-tpp')).json;
    const antreAjeng = (Array.isArray(antre) ? antre : antre.rows || [])
      .filter(r => Number(r.klien_id) === Number(kid));
    const monAntre = (await api(sv.base, admin.cookie, 'GET', '/api/monitoring')).json;
    cek('Antrean Sidang TPP Ajeng tepat 1', antreAjeng.length === 1,
      JSON.stringify(antreAjeng).slice(0, 260));
    // v1.61: tahap Surat Tugas terpetakan ke Pelaksanaan PK di
    // pipeline + Daftar Alur (9 tahap seragam).
    cek('pipeline sinkron Daftar Alur: Antrean TPP=1, Pelaksanaan PK=3, menunggu sidang PK=1',
      tahapJumlah(monAntre, 'ANTRIAN_TPP') === 1 && tahapJumlah(monAntre, 'PELAKSANAAN') === 3
      && tahapJumlah(monAntre, 'SURAT_TUGAS') === 0 && tahapJumlah(monAntre, 'LAYANAN') === 0
      && bebanPk(monAntre, pk.id).menungguSidang === 1,
      JSON.stringify({ tahap: monAntre.perTahap, beban: bebanPk(monAntre, pk.id) }));
    const alurSemua = (await api(sv.base, admin.cookie, 'GET', '/api/alur?terdaftar=1&page=1&limit=20')).json;
    cek('Daftar Alur semua = 4 wakil (3 Pelaksanaan PK + 1 Antrean TPP)',
      alurSemua.total === 4
      && alurSemua.rows.filter(r => r.tahap_monitoring === 'PELAKSANAAN').length === 3
      && alurSemua.rows.filter(r => r.tahap_monitoring === 'ANTRIAN_TPP').length === 1,
      JSON.stringify((alurSemua.rows || []).map(r => r.tahap_monitoring)));
    // ---- Gerbang terdaftar pembimbingan aktif (aturan Fayhsa) ----
    const buatPembimbingan = async (nama, tglMulai, tglAkhir, sk) => {
      const k = await api(sv.base, reg.cookie, 'POST', '/api/klien', {
        nama, kategori: 'Dewasa', jenis_program: 'PB', jenis_kelamin: 'L',
        tgl_lahir: '1992-02-02',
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
          penunjukan: {
            pk_id: pk.id, klien_id: k.json.id, registrasi_id: r.json.id,
            kedudukan_id: as.json.kedudukan_id, jenis_tugas: 'Pembimbingan PB',
          },
        });
      return { r, k, as, tj, kid: k.json.id };
    };
    const aktifUji = await buatPembimbingan('Saring Aktif Uji', hariIni, '2028-12-31', 'SK-PB-158-AKTIF');
    const berakhirUji = await buatPembimbingan('Saring Berakhir Uji', '2020-01-01', '2020-12-31', 'SK-PB-158-AKHIR');
    cek('fixture Pembimbingan PB aktif + berakhir terbuat',
      aktifUji.as.ok && aktifUji.tj.ok && berakhirUji.as.ok && berakhirUji.tj.ok,
      (aktifUji.as.teks + aktifUji.tj.teks + berakhirUji.as.teks + berakhirUji.tj.teks).slice(0, 300));
    const detAktif = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${aktifUji.kid}`)).json;
    const detBerakhir = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${berakhirUji.kid}`)).json;
    const detLitmas = (await api(sv.base, admin.cookie, 'GET', `/api/klien/${k3.json.id}`)).json;
    cek('keaktifan fixture: aktif / berakhir / bukan aktif (Litmas saja)',
      detAktif.keaktifan === 'aktif' && detBerakhir.keaktifan === 'berakhir'
      && detLitmas.keaktifan !== 'aktif',
      JSON.stringify({ a: detAktif.keaktifan, b: detBerakhir.keaktifan, l: detLitmas.keaktifan }));

    const tolak409 = (r) => r.status === 409 && /registrasi pembimbingan dulu/i.test((r.json && r.json.error) || '');
    const aksiGerbang = [
      ['pengawasan', reg, 'POST', '/api/pengawasan',
        { program: 'PB', jenis_pengawasan: 'Berkala', pk_id: pk.id, tgl_mulai: hariIni, tgl_akhir: '2028-12-31' }],
      ['usulan pencabutan', admin, 'POST', '/api/usulan-pencabutan',
        { alasan: 'Tidak wajib lapor', tgl_usulan: hariIni }],
      ['pelanggaran', admin, 'POST', '/api/pelanggaran',
        { jenis: 'Tidak wajib lapor', tanggal: hariIni }],
      ['pemanggilan', admin, 'POST', '/api/pemanggilan', { cara_kirim: 'Surat' }],
      ['asesmen Bimker', admin, 'POST', '/api/asesmen-kerja',
        { tanggal: hariIni, tingkat_kemandirian: 'Cukup Mandiri' }],
      ['program Bimker', admin, 'POST', '/api/program-kerja',
        { nama_program: 'Pelatihan Uji 158' }],
      ['penempatan Bimker', admin, 'POST', '/api/penempatan',
        { posisi: 'Staf Uji', jenis: 'Kerja', tgl_mulai: hariIni }],
      ['izin luar kota', admin, 'POST', '/api/izin',
        { jenis: 'LUAR_KOTA', tujuan: 'Bandung', tgl_berangkat: hariIni, tgl_pulang: hariIni }],
      ['izin luar negeri', admin, 'POST', '/api/izin',
        { jenis: 'LUAR_NEGERI', tujuan: 'Kuala Lumpur', tgl_berangkat: hariIni, tgl_pulang: hariIni }],
      ['jadwal Wajib Lapor', admin, 'POST', '/api/jadwal',
        { jenis: 'Wajib Lapor', tanggal: hariIni }],
      ['jadwal Kunjungan Rumah', admin, 'POST', '/api/jadwal',
        { jenis: 'Home Visit', tanggal: hariIni }],
      ['evaluasi', admin, 'POST', '/api/evaluasi',
        { periode: hariIni.slice(0, 7), nilai: 'Baik' }],
      ['catatan bimbingan', admin, 'POST', '/api/catatan-bimbingan',
        { tanggal: hariIni, catatan: 'Catatan uji gerbang' }],
    ];
    for (const [nama, siapa, method, url, body] of aksiGerbang) {
      const r = await api(sv.base, siapa.cookie, method, url, { ...body, klien_id: k3.json.id });
      cek(`Litmas saja ditolak 409 berarahan: ${nama}`, tolak409(r),
        `${r.status} ${r.teks.slice(0, 180)}`);
    }
    const aksiProfil = [
      ['orientasi', `/api/klien/${k3.json.id}/orientasi`, { tgl_orientasi: hariIni }],
      ['rencana program', `/api/klien/${k3.json.id}/rencana-program`, { isi_program: 'Program uji' }],
      ['kontrak bimbingan', `/api/klien/${k3.json.id}/kontrak-bimbingan`, { isi: 'Kontrak uji' }],
      ['transisi tahap', `/api/klien/${k3.json.id}/transisi-tahap`, { tahap_ke: 'LANJUTAN' }],
      ['program pengakhiran', `/api/klien/${k3.json.id}/program-pengakhiran`, { matriks: ['Wajib lapor'] }],
      ['klasifikasi tanpa Litmas', `/api/klien/${k3.json.id}/klasifikasi`, { tahap: 'AWAL', tingkat: 'Rendah' }],
    ];
    for (const [nama, url, body] of aksiProfil) {
      const r = await api(sv.base, admin.cookie, 'POST', url, body);
      cek(`Litmas saja ditolak 409 berarahan: ${nama}`, tolak409(r),
        `${r.status} ${r.teks.slice(0, 180)}`);
    }
    // Jadwal Pendampingan/Sidang tidak ikut gerbang.
    const jadPend = await api(sv.base, admin.cookie, 'POST', '/api/jadwal',
      { klien_id: k3.json.id, jenis: 'Pendampingan', tanggal: hariIni });
    const jadSidang = await api(sv.base, admin.cookie, 'POST', '/api/jadwal',
      { klien_id: k3.json.id, jenis: 'Sidang', tanggal: hariIni });
    cek('jadwal Pendampingan + Sidang klien Litmas saja tetap boleh',
      jadPend.ok && jadSidang.ok, (jadPend.teks + jadSidang.teks).slice(0, 200));

    // Klien Sedang Dibimbing lolos aksi yang sama.
    for (const [nama, siapa, method, url, body] of aksiGerbang) {
      const r = await api(sv.base, siapa.cookie, method, url, { ...body, klien_id: aktifUji.kid });
      cek(`Sedang Dibimbing lolos: ${nama}`, r.ok, `${r.status} ${r.teks.slice(0, 180)}`);
      if (nama === 'pengawasan') aktifUji.pengawasanId = r.json.id;
    }
    const monPng = (await api(sv.base, admin.cookie, 'GET', '/api/monitoring')).json;
    cek('Pengawasan klien aktif terpantau tepat 1',
      layananKlien(monPng, aktifUji.kid)
        .filter(d => Number(d.pengawasan_id) === Number(aktifUji.pengawasanId)).length === 1,
      JSON.stringify(layananKlien(monPng, aktifUji.kid)).slice(0, 300));

    // Picker konteks pengawasan dst: server hanya Sedang Dibimbing.
    const picker = (await api(sv.base, admin.cookie, 'GET',
      '/api/klien?q=Saring&limit=10&konteks=terdaftar_pembimbingan')).json;
    const pickerRows = picker.rows || picker || [];
    cek('picker terdaftar: memuat Sedang Dibimbing, tanpa Litmas saja + Berakhir',
      pickerRows.some(r => Number(r.id) === Number(aktifUji.kid))
      && !pickerRows.some(r => Number(r.id) === Number(k3.json.id))
      && !pickerRows.some(r => Number(r.id) === Number(berakhirUji.kid)),
      JSON.stringify(pickerRows.map(r => r.nama)));
    const saran = (await api(sv.base, admin.cookie, 'GET',
      '/api/klien/saran-nama?q=Saring&konteks=terdaftar_pembimbingan')).json;
    cek('saran picker terdaftar: memuat aktif, tanpa Litmas saja + Berakhir',
      (saran.saran || []).some(r => Number(r.id) === Number(aktifUji.kid))
      && !(saran.saran || []).some(r => Number(r.id) === Number(k3.json.id))
      && !(saran.saran || []).some(r => Number(r.id) === Number(berakhirUji.kid)),
      JSON.stringify(saran));
    const pickerBiasa = (await api(sv.base, admin.cookie, 'GET',
      '/api/klien?q=Ajeng&limit=10')).json;
    const biasaRows = pickerBiasa.rows || pickerBiasa || [];
    const pickerAjengKonteks = (await api(sv.base, admin.cookie, 'GET',
      '/api/klien?q=Ajeng&limit=10&konteks=terdaftar_pembimbingan')).json;
    cek('pencarian tanpa konteks tidak berubah; konteks menyaring Litmas saja Ajeng',
      biasaRows.some(r => Number(r.id) === Number(kid))
      && !(pickerAjengKonteks.rows || []).some(r => Number(r.id) === Number(kid)),
      JSON.stringify({ biasa: biasaRows.map(r => r.nama), konteks: (pickerAjengKonteks.rows || []).map(r => r.nama) }));
    // Scope caseload PK tetap: PK pemilik memuat klien aktifnya,
    // PK anak tidak memuat klien Dewasa aktif itu di picker konteks.
    const pickerPk = (await api(sv.base, pk.cookie, 'GET',
      '/api/klien?q=Saring&limit=10&konteks=terdaftar_pembimbingan')).json;
    const pickerPkAnak = (await api(sv.base, pk2.cookie, 'GET',
      '/api/klien?q=Saring&limit=10&konteks=terdaftar_pembimbingan')).json;
    cek('picker terdaftar scope PK: pemilik memuat, PK lain tidak',
      (pickerPk.rows || []).some(r => Number(r.id) === Number(aktifUji.kid))
      && !(pickerPkAnak.rows || []).some(r => Number(r.id) === Number(aktifUji.kid)),
      JSON.stringify({ pk: (pickerPk.rows || []).map(r => r.nama), anak: (pickerPkAnak.rows || []).map(r => r.nama) }));

    cek('log start bersih', !/Cannot access|before initialization/i.test(sv.log()));
  } finally { await sv.berhenti(); }
}

console.log(`\nHasil test-v158: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
