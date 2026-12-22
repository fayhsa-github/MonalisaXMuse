// Uji v1.61 — Monitoring Pipeline Seragam (permintaan Fayhsa
// 15 Des 2026 01:59 WIB: pipeline per tahap, Grafik Monitoring, dan
// Daftar Alur Kasus memakai 9 tahap yang sama persis; grafik dari
// data monitoring yang sama tanpa memuat ulang).
// Jalankan dari root salinan uji: node tools/test-v161.mjs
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

const LABEL9 = ['Usulan Masuk', 'Registrasi', 'Pelaksanaan PK', 'Litmas Selesai Draft',
  'Anev', 'Antrean Sidang TPP', 'Sidang TPP', 'Litmas Final Pengiriman Srikandi', 'Alur Selesai'];
const KODE9 = ['USULAN_MASUK', 'REGISTRASI', 'PELAKSANAAN', 'LITMAS_SELESAI', 'ANEV',
  'ANTRIAN_TPP', 'SIDANG_TPP', 'FINALISASI', 'SELESAI'];

console.log('== Sintaks + versi + definisi ==');
cek('node --check server.js + app.js', nodeCheck('server.js') && nodeCheck('public/app.js'));
cek('APP_VERSION tepat satu definisi = v2.03',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.88';"));
cek('definisi v1.61 ada di AGENTS.md', agents.includes('## Definisi v1.61 — Monitoring Pipeline Seragam'));

console.log('== Statis: 9 tahap persis server + UI, grafik satu sumber ==');
{
  // Urutan label 9 tahap di definisi server.
  const blok = srv.slice(srv.indexOf('const TAHAP_MONITORING_V161'),
    srv.indexOf('const PETA_TAHAP_MONITORING_V161'));
  const labelServer = [...blok.matchAll(/label: '([^']+)'/g)].map(m => m[1]);
  cek('server: pipeline 9 label persis urutan Fayhsa',
    JSON.stringify(labelServer) === JSON.stringify(LABEL9), JSON.stringify(labelServer));
  const kodeServer = [...blok.matchAll(/tahap: '([A-Z_]+)'/g)].map(m => m[1]);
  cek('server: pipeline 9 kode persis urutan', JSON.stringify(kodeServer) === JSON.stringify(KODE9),
    JSON.stringify(kodeServer));
  cek('server: pemetaan tahap lama satu pintu',
    ["PENJAMIN: 'REGISTRASI'", "LAYANAN: 'PELAKSANAAN'", "SURAT_TUGAS: 'PELAKSANAAN'",
     "PERLU_PERBAIKAN: 'ANEV'", 'function tahapMonitoringDari', 'function tahapLamaUntukMonitoring']
      .every(t => srv.includes(t)));
  // UI: daftar tahap + label + pemetaan cermin.
  cek('UI: ALUR_TAHAP_LIST = 9 kode persis urutan',
    app.includes(`const ALUR_TAHAP_LIST = [${KODE9.map(k => `'${k}'`).join(', ')}];`));
  cek('UI: label 9 tahap persis (Draft + Final Srikandi)',
    LABEL9.every(l => app.includes(`'${l}'`))
    && !app.includes("LITMAS_SELESAI: 'Litmas Selesai'") && !app.includes("FINALISASI: 'Pengiriman Srikandi'"));
  cek('UI: filter Daftar Alur dari daftar 9 tahap',
    app.includes('${ALUR_TAHAP_LIST.map(t => `<option value="${t}">${ALUR_TAHAP_LABEL_FE[t]}</option>`).join(\'\')}'));
  // Grafik memakai array pipeline yang sama, tanpa fetch/hitung ulang.
  const grafik = app.slice(app.indexOf('function renderMonitoringCharts'),
    app.indexOf('let MON ='));
  cek('grafik: menerima pipeline yang sama dari renderMonitoring',
    app.includes('const pipeline = m.perTahap || [];')
    && app.includes('renderMonitoringCharts(m, pipeline)')
    && app.includes('function renderMonitoringCharts(m, pipeline)')
    && grafik.includes('const perTahap = pipeline || [];'));
  cek('grafik: tanpa memuat ulang data (tidak ada api/fetch di fungsi grafik)',
    !grafik.includes('api(') && !grafik.includes('fetch(') && !grafik.includes('m.perTahap'));
  cek('grafik: batang + donat label/data dari pipeline yang sama',
    grafik.includes('labels: perTahap.map(p => p.label)')
    && grafik.includes('data: perTahap.map(p => p.jumlah)')
    && grafik.includes('const isi = perTahap.filter(p => (p.jumlah || 0) > 0);'));
  cek('UI pipeline: baris dari array pipeline yang sama',
    app.includes('${pipeline.map(p => `<div style="display:flex;'));
  // Beranda satu sumber: pipeline dari perTahap /api/monitoring yang
  // sama (scope peran server), 9 tahap persis, tanpa hitungan tahap
  // terpisah dari daftar klien, dan tidak disembunyikan saat data
  // besar (bigData hanya mengatur donut keaktifan).
  const beranda = app.slice(app.indexOf('async function renderDashboard'),
    app.indexOf('/* ---------- v1.20.2:'));
  cek('Beranda: pipeline dari perTahap /api/monitoring yang sama',
    beranda.includes("api('/api/monitoring').catch(() => null)") // v1.89 — paralel, sumber sama
    && beranda.includes('monBeranda.perTahap')
    && beranda.includes('${pipelineBeranda.map(p =>'));
  cek('Beranda: tanpa hitungan tahap terpisah (STAGES/pipelineStage/pipeCounts lama hilang)',
    !beranda.includes('STAGES') && !beranda.includes('pipelineStage')
    && !beranda.includes('pipeCounts') && !beranda.includes('Pipeline Pembimbingan')
    && !beranda.includes('Rekomendasi') && !beranda.includes('Program Aktif')
    && !beranda.includes('Pembimbingan Berakhir'));
  cek('Beranda: judul pipeline Monitoring 9 tahap, tampil juga saat data besar',
    beranda.includes('Alur Proses Bisnis — Pipeline Monitoring')
    && beranda.includes('Usulan Masuk → Alur Selesai')
    && beranda.includes('Sembilan tahap yang sama dengan Monitoring')
    && !/bigData \? '' : `[^`]*Alur Proses Bisnis/.test(beranda)
    && beranda.includes('ALUR_TAHAP_LIST.map(t => ({ tahap: t, label: ALUR_TAHAP_LABEL_FE[t], jumlah: null }))'));
  cek('label Daftar Alur/detail/Profil dari tahap_monitoring proyeksi',
    (app.match(/alurTahapBadge\(a\.tahap_monitoring \|\| a\.tahap\)/g) || []).length === 3);
  cek('server: normalisasi SELESAI tersimpan di proyeksi + filter SQL daftar',
    srv.includes("status === 'SELESAI' ? 'SELESAI' : tahapMonitoringDari(tahap)")
    && srv.includes('function tahapMonitoringSQL')
    && srv.includes("where += ` AND ${tahapMonitoringSQL('a')} = ?`;"));
}

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v161-'));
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
let portBerikut = 32661 + Math.floor(Math.random() * 300);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'dummy-uji-v161', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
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
function ubahDb(dir, fn) {
  const db = new Database(path.join(dir, 'data', 'monalisa.db'));
  try { return fn(db); } finally { db.close(); }
}

console.log('== Sandbox segar: contoh Ajeng Pelaksanaan PK=1, lain 0 ==');
{
  const dir = buatSandbox();
  const sv = await jalankanServer(dir);
  try {
    const admin = await login(sv.base, 'admin', 'admin123');
    const reg = await login(sv.base, 'kasubsi_reg', 'reg123');
    const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
    const pk2 = await login(sv.base, 'pk_anak', 'pk123');
    cek('login peran seed', [admin, reg, pk, pk2].every(x => x.ok && x.id));

    const mon0 = (await api(sv.base, admin.cookie, 'GET', '/api/monitoring')).json;
    cek('awal: pipeline 9 tahap persis, semua 0 (historis/seed tanpa tugas tidak masuk)',
      JSON.stringify((mon0.perTahap || []).map(p => p.label)) === JSON.stringify(LABEL9)
      && JSON.stringify((mon0.perTahap || []).map(p => p.tahap)) === JSON.stringify(KODE9)
      && (mon0.perTahap || []).every(p => p.jumlah === 0),
      JSON.stringify(mon0.perTahap));

    // Ajeng-like: wizard registrasi + assign Litmas PB + tunjuk PK + mulai.
    const rAjeng = await api(sv.base, reg.cookie, 'POST', '/api/registrasi',
      { jenis_masuk: 'PERMINTAAN_LITMAS', pemohon: 'Lapas Uji', tgl_diterima: hariIni });
    const kAjeng = await api(sv.base, reg.cookie, 'POST', '/api/klien', {
      nama: 'Ajeng Uji', kategori: 'Dewasa', jenis_program: 'PB', jenis_kelamin: 'P',
      tgl_lahir: '1995-03-04', registrasi_id: rAjeng.json.id,
    });
    const kid = kAjeng.json.id;
    await api(sv.base, reg.cookie, 'POST', `/api/klien/${kid}/penjamin`,
      { nama: 'Penjamin Ajeng', hubungan: 'Ibu' });
    const asAjeng = await api(sv.base, reg.cookie, 'POST', `/api/klien/${kid}/layanan`, {
      registrasi_id: rAjeng.json.id, jenis_layanan: 'Litmas PB', jenis_litmas: 'PB',
      pemohon: 'Lapas Uji', no_permintaan: '1/Lit.PB/14/XII/2027', tgl_diterima: hariIni,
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
    await api(sv.base, pk.cookie, 'PUT', `/api/tugas/${tunjuk.json.tugas_id}`, { status: 'DIPROSES' });

    const jumlah = (m) => Object.fromEntries((m.perTahap || []).map(p => [p.tahap, p.jumlah]));
    const cekTahapSatu = async (label, kode) => {
      const mon = (await api(sv.base, admin.cookie, 'GET', '/api/monitoring')).json;
      const j = jumlah(mon);
      const okPipeline = JSON.stringify((mon.perTahap || []).map(p => p.label)) === JSON.stringify(LABEL9)
        && KODE9.every(k => j[k] === (k === kode ? 1 : 0));
      cek(`${label}: pipeline hanya ${LABEL9[KODE9.indexOf(kode)]}=1, 8 tahap lain 0`,
        okPipeline, JSON.stringify(mon.perTahap));
      const daftar = (await api(sv.base, admin.cookie, 'GET',
        '/api/alur?terdaftar=1&page=1&limit=20')).json;
      cek(`${label}: Daftar Alur 1 baris label sama`,
        daftar.total === 1 && daftar.rows[0].tahap_monitoring === kode
        && daftar.rows[0].tahap_monitoring_label === LABEL9[KODE9.indexOf(kode)],
        JSON.stringify(daftar).slice(0, 300));
      // Filter tiap tahap daftar = jumlah pipeline tahap itu.
      let filterOk = true; const rincian = {};
      for (const k of KODE9) {
        const f = (await api(sv.base, admin.cookie, 'GET',
          `/api/alur?terdaftar=1&tahap=${k}&page=1&limit=20`)).json;
        rincian[k] = f.total;
        if (f.total !== j[k]) filterOk = false;
        if ((f.rows || []).some(r => r.tahap_monitoring !== k)) filterOk = false;
      }
      cek(`${label}: filter 9 tahap daftar konsisten pipeline`, filterOk, JSON.stringify(rincian));
      return mon;
    };
    const monAjeng = await cekTahapSatu('Ajeng Pelaksanaan PK', 'PELAKSANAAN');
    cek('beban per PK Ajeng tetap 1 (tidak regresi v1.58)',
      ((monAjeng.perPK || []).find(p => Number(p.pk_id) === Number(pk.id)) || {}).aktif === 1);
    cek('Layanan Terpantau Ajeng tetap 1',
      ((monAjeng.layanan || {}).daftar || []).filter(d => Number(d.klien_id) === Number(kid)).length === 1);
    // Scope PK: pipeline caseload sendiri sama.
    const monPk = (await api(sv.base, pk.cookie, 'GET', '/api/monitoring')).json;
    cek('scope PK: pipeline Pelaksanaan PK=1 tahap lain 0',
      KODE9.every(k => jumlah(monPk)[k] === (k === 'PELAKSANAAN' ? 1 : 0)),
      JSON.stringify(monPk.perTahap));

    console.log('== Ajeng maju tahap: label Draft/Anev/Antrean/Sidang/Final/Selesai ==');
    const litmasId = asAjeng.json.litmas_id;
    ubahDb(dir, db => db.prepare("UPDATE litmas SET status='Selesai', deadline=NULL WHERE id=?").run(litmasId));
    await cekTahapSatu('Litmas Selesai Draft', 'LITMAS_SELESAI');
    ubahDb(dir, db => db.prepare(
      'INSERT INTO anev_penugasan (litmas_id,pemeriksa_id,ditugaskan_oleh) VALUES (?,?,?)')
      .run(litmasId, pk2.id, pk.id));
    await cekTahapSatu('Anev', 'ANEV');
    ubahDb(dir, db => db.prepare(
      "INSERT INTO anev_litmas (litmas_id,pemeriksa_id,hasil,tgl_periksa) VALUES (?,?,'LAYAK_SIDANG',?)")
      .run(litmasId, pk2.id, hariIni));
    const monAntre = await cekTahapSatu('Antrean Sidang TPP', 'ANTRIAN_TPP');
    cek('Antrean TPP beban menunggu sidang PK=1 (tidak regresi)',
      ((monAntre.perPK || []).find(p => Number(p.pk_id) === Number(pk.id)) || {}).menungguSidang === 1);
    let sidangId;
    ubahDb(dir, db => {
      sidangId = db.prepare(
        "INSERT INTO sidang_tpp (no_sidang,tanggal,status,jenis_sidang) VALUES ('TPP-UJI-161',?,'Terjadwal','LITMAS')")
        .run(hariIni).lastInsertRowid;
      db.prepare('INSERT INTO sidang_klien (sidang_id,litmas_id,klien_id) VALUES (?,?,?)')
        .run(sidangId, litmasId, kid);
    });
    await cekTahapSatu('Sidang TPP', 'SIDANG_TPP');
    ubahDb(dir, db => db.prepare(
      "UPDATE sidang_klien SET keputusan='Disetujui' WHERE sidang_id=?").run(sidangId));
    await cekTahapSatu('Litmas Final Pengiriman Srikandi', 'FINALISASI');
    ubahDb(dir, db => {
      db.prepare(
        "INSERT INTO finalisasi_laporan (sidang_id,litmas_id,status,tgl_kirim_srikandi) VALUES (?,?,'DIKIRIM_SRIKANDI',?)")
        .run(sidangId, litmasId, hariIni);
      db.prepare("UPDATE alur_kasus SET updated_at=datetime('now','localtime') WHERE klien_id=?").run(kid);
    });
    const monSelesai = await cekTahapSatu('Alur Selesai bulan ini', 'SELESAI');
    cek('selesaiBulanIni = pipeline Alur Selesai = 1',
      monSelesai.selesaiBulanIni === 1 && jumlah(monSelesai).SELESAI === 1);

    console.log('== Pemetaan tahap lama + historis tanpa tugas ==');
    // Baris alur bertugas tahap lama (satu klien per baris supaya
    // bukan episode sama): Penjamin->Registrasi, Assign Layanan +
    // Surat Tugas->Pelaksanaan PK, Perlu Perbaikan->Anev.
    const buatBarisLama = async (nama, tahapLama) => {
      const k = await api(sv.base, reg.cookie, 'POST', '/api/klien', {
        nama, kategori: 'Dewasa', jenis_program: 'PB', jenis_kelamin: 'L', tgl_lahir: '1990-01-01',
      });
      ubahDb(dir, db => {
        const alurId = db.prepare(
          "INSERT INTO alur_kasus (klien_id,jenis_usulan,tahap,status,pk_id) VALUES (?,'Litmas',?,'BERJALAN',?)")
          .run(k.json.id, tahapLama, pk.id).lastInsertRowid;
        db.prepare(
          "INSERT INTO tugas_pk (pk_id,klien_id,jenis_tugas,status,alur_id) VALUES (?,?,?,'BARU',?)")
          .run(pk.id, k.json.id, 'Tugas ' + nama, alurId);
      });
      return k.json.id;
    };
    await buatBarisLama('Uji Penjamin', 'PENJAMIN');
    await buatBarisLama('Uji Assign', 'LAYANAN');
    await buatBarisLama('Uji Surat Tugas', 'SURAT_TUGAS');
    await buatBarisLama('Uji Perlu Perbaikan', 'PERLU_PERBAIKAN');
    // Historis tanpa tugas: tidak masuk pipeline/daftar.
    const kHist = await api(sv.base, reg.cookie, 'POST', '/api/klien', {
      nama: 'Uji Historis', kategori: 'Dewasa', jenis_program: 'PB', jenis_kelamin: 'L', tgl_lahir: '1990-01-01',
    });
    ubahDb(dir, db => db.prepare(
      "INSERT INTO alur_kasus (klien_id,jenis_usulan,tahap,status,pk_id) VALUES (?,'Litmas','PELAKSANAAN','BERJALAN',?)")
      .run(kHist.json.id, pk.id));

    const monPeta = (await api(sv.base, admin.cookie, 'GET', '/api/monitoring')).json;
    const jPeta = jumlah(monPeta);
    cek('pemetaan: Penjamin->Registrasi=1, Assign+Surat Tugas->Pelaksanaan PK=2, Perlu Perbaikan->Anev=1, Alur Selesai=1',
      jPeta.REGISTRASI === 1 && jPeta.PELAKSANAAN === 2 && jPeta.ANEV === 1 && jPeta.SELESAI === 1
      && jPeta.USULAN_MASUK === 0 && jPeta.LITMAS_SELESAI === 0 && jPeta.ANTRIAN_TPP === 0
      && jPeta.SIDANG_TPP === 0 && jPeta.FINALISASI === 0,
      JSON.stringify(monPeta.perTahap));
    cek('tidak ada tahap di luar 9 di pipeline',
      (monPeta.perTahap || []).length === 9
      && (monPeta.perTahap || []).every(p => KODE9.includes(p.tahap) && LABEL9.includes(p.label)));
    const daftarPeta = (await api(sv.base, admin.cookie, 'GET',
      '/api/alur?terdaftar=1&page=1&limit=50')).json;
    const perMon = {};
    for (const r of daftarPeta.rows || []) perMon[r.tahap_monitoring] = (perMon[r.tahap_monitoring] || 0) + 1;
    cek('daftar: total = total pipeline, jumlah per tahap sama, historis tanpa tugas tidak tampil',
      daftarPeta.total === (monPeta.perTahap || []).reduce((a, p) => a + p.jumlah, 0)
      && KODE9.every(k => (perMon[k] || 0) === jPeta[k])
      && !(daftarPeta.rows || []).some(r => Number(r.klien_id) === Number(kHist.json.id)),
      JSON.stringify({ total: daftarPeta.total, perMon, jPeta }));
    cek('daftar: label baris hanya 9 label Monitoring',
      (daftarPeta.rows || []).every(r => LABEL9.includes(r.tahap_monitoring_label)),
      JSON.stringify((daftarPeta.rows || []).map(r => r.tahap_monitoring_label)));
    // Filter kode lama dinormalkan ke tahap Monitoring-nya.
    const fSurat = (await api(sv.base, admin.cookie, 'GET',
      '/api/alur?terdaftar=1&tahap=SURAT_TUGAS&page=1&limit=50')).json;
    cek('filter kode lama SURAT_TUGAS = filter Pelaksanaan PK (2)',
      fSurat.total === 2 && (fSurat.rows || []).every(r => r.tahap_monitoring === 'PELAKSANAAN'),
      JSON.stringify(fSurat).slice(0, 240));
    const dash = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json;
    cek('dashboard keaktifan tetap terbaca (tidak berubah bentuk)',
      dash && typeof (dash.totalKlien ?? dash.total ?? dash.ringkasan?.total) !== 'undefined'
      || !!(dash && dash.perKategori),
      JSON.stringify(Object.keys(dash || {})).slice(0, 240));

    console.log('== SELESAI tersimpan tahap PELAKSANAAN: pipeline = daftar = filter ==');
    // Celah verifikasi: baris bertugas status tersimpan SELESAI,
    // tahap tersimpan PELAKSANAAN, updated bulan ini. Pipeline
    // menghitungnya Alur Selesai; label + filter Daftar Alur harus
    // Alur Selesai juga, bukan Pelaksanaan PK.
    const kSelesaiTersimpan = await api(sv.base, reg.cookie, 'POST', '/api/klien', {
      nama: 'Uji Selesai Tersimpan', kategori: 'Dewasa', jenis_program: 'PB',
      jenis_kelamin: 'L', tgl_lahir: '1990-01-01',
    });
    ubahDb(dir, db => {
      const alurId = db.prepare(
        `INSERT INTO alur_kasus (klien_id,jenis_usulan,tahap,status,pk_id,updated_at)
         VALUES (?,'Litmas','PELAKSANAAN','SELESAI',?,datetime('now','localtime'))`)
        .run(kSelesaiTersimpan.json.id, pk.id).lastInsertRowid;
      db.prepare(
        "INSERT INTO tugas_pk (pk_id,klien_id,jenis_tugas,status,alur_id) VALUES (?,?,?,'SELESAI',?)")
        .run(pk.id, kSelesaiTersimpan.json.id, 'Tugas Uji Selesai Tersimpan', alurId);
    });
    const monST = (await api(sv.base, admin.cookie, 'GET', '/api/monitoring')).json;
    const jST = jumlah(monST);
    cek('SELESAI tersimpan: pipeline Alur Selesai=2, Pelaksanaan PK tetap 2, Registrasi=1, Anev=1',
      jST.SELESAI === 2 && jST.PELAKSANAAN === 2 && jST.REGISTRASI === 1 && jST.ANEV === 1
      && KODE9.every(k => ['REGISTRASI', 'PELAKSANAAN', 'ANEV', 'SELESAI'].includes(k) || jST[k] === 0),
      JSON.stringify(monST.perTahap));
    const daftarST = (await api(sv.base, admin.cookie, 'GET',
      '/api/alur?terdaftar=1&page=1&limit=50')).json;
    const barisST = (daftarST.rows || []).find(r => Number(r.klien_id) === Number(kSelesaiTersimpan.json.id));
    cek('SELESAI tersimpan: label daftar Alur Selesai (tahap tersimpan tetap PELAKSANAAN)',
      !!barisST && barisST.tahap_monitoring === 'SELESAI'
      && barisST.tahap_monitoring_label === 'Alur Selesai'
      && barisST.status === 'SELESAI' && barisST.tahap_tersimpan === 'PELAKSANAAN',
      JSON.stringify(barisST).slice(0, 300));
    const perMonST = {};
    for (const r of daftarST.rows || []) perMonST[r.tahap_monitoring] = (perMonST[r.tahap_monitoring] || 0) + 1;
    cek('SELESAI tersimpan: jumlah daftar per tahap = pipeline (total 6)',
      daftarST.total === 6
      && daftarST.total === (monST.perTahap || []).reduce((a, p) => a + p.jumlah, 0)
      && KODE9.every(k => (perMonST[k] || 0) === jST[k]),
      JSON.stringify({ total: daftarST.total, perMonST, jST }));
    let filterSTOk = true; const rincianST = {};
    for (const k of KODE9) {
      const f = (await api(sv.base, admin.cookie, 'GET',
        `/api/alur?terdaftar=1&tahap=${k}&page=1&limit=50`)).json;
      rincianST[k] = f.total;
      if (f.total !== jST[k]) filterSTOk = false;
      if ((f.rows || []).some(r => r.tahap_monitoring !== k)) filterSTOk = false;
    }
    cek('SELESAI tersimpan: filter 9 tahap daftar = pipeline (SELESAI=2, PELAKSANAAN=2)',
      filterSTOk && rincianST.SELESAI === 2 && rincianST.PELAKSANAAN === 2,
      JSON.stringify(rincianST));
    // Scope peran sama untuk Beranda: perTahap PK = daftar scope PK.
    const monPkST = (await api(sv.base, pk.cookie, 'GET', '/api/monitoring')).json;
    const daftarPkST = (await api(sv.base, pk.cookie, 'GET',
      '/api/alur?terdaftar=1&page=1&limit=50')).json;
    const perMonPk = {};
    for (const r of daftarPkST.rows || []) perMonPk[r.tahap_monitoring] = (perMonPk[r.tahap_monitoring] || 0) + 1;
    cek('scope PK: perTahap Monitoring (sumber Beranda) = daftar scope PK',
      KODE9.every(k => (perMonPk[k] || 0) === jumlah(monPkST)[k])
      && daftarPkST.total === (monPkST.perTahap || []).reduce((a, p) => a + p.jumlah, 0),
      JSON.stringify({ perMonPk, pk: monPkST.perTahap }));

    console.log('== Data besar: pipeline Beranda tetap 9 tahap dari Monitoring ==');
    ubahDb(dir, db => {
      const ins = db.prepare(
        "INSERT INTO klien (no_registrasi,nama,kategori,jenis_program) VALUES (?,?, 'Dewasa','PB')");
      for (let i = 1; i <= 501; i++) ins.run('UJI-BESAR-' + i, 'Klien Besar Uji ' + i);
    });
    const dashBesar = (await api(sv.base, admin.cookie, 'GET', '/api/dashboard')).json;
    const monBesar = (await api(sv.base, admin.cookie, 'GET', '/api/monitoring')).json;
    cek('data besar (>500 klien): perTahap tetap 9 tahap persis, angka pipeline tidak berubah',
      dashBesar.totalKlien > 500
      && JSON.stringify((monBesar.perTahap || []).map(p => p.label)) === JSON.stringify(LABEL9)
      && JSON.stringify((monBesar.perTahap || []).map(p => p.tahap)) === JSON.stringify(KODE9)
      && KODE9.every(k => jumlah(monBesar)[k] === jST[k]),
      JSON.stringify({ totalKlien: dashBesar.totalKlien, perTahap: monBesar.perTahap }));
  } finally {
    await sv.berhenti();
  }
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
