// Uji v2.28 — Laporan Harian publik (format laporan WA +
// infografis gambar Fayhsa) di GET /api/publik/statistik,
// field laporan_harian: HANYA angka agregat, tanpa nama
// klien/PK/NIP/register; struktur lengkap; klien aktif =
// Aktif Bimbingan partisi; Litmas kohort tahun berjalan
// per jenis; harian hanya catatan bertanggal bisnis hari
// ini (kemarin tidak terhitung); infografis pegawai/
// pembimbingan/pengawasan/pendampingan/data klien per
// kedudukan/anggaran config (bawaan 0). CORS * khusus
// endpoint ini, endpoint lain 401. Tanpa Playwright;
// DB sandbox segar, data live tidak disentuh.
// Jalankan dari root salinan uji: node tools/test-v228.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 600)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const srv = readFileSync('server.js', 'utf8');
const app = readFileSync('public/app.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js', 'lib/config-instansi.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION tepat satu definisi = v2.28',
  (app.match(/const APP_VERSION = 'v\d+\.\d+(?:\.\d+)?';/g) || []).length === 1
  && app.includes("const APP_VERSION = 'v2.88';"));
cek('definisi v2.28 di arsip sesudah v2.27, sebelum Sebelum push',
  arsip.indexOf('## Definisi v2.28') > arsip.indexOf('## Definisi v2.27')
  && arsip.indexOf('## Definisi v2.28') < arsip.indexOf('## Sebelum push'));
cek('aturan hidup AGENTS: Laporan Harian publik (v2.28) + infografis',
  agents.includes('Laporan Harian publik (v2.28)')
  && agents.includes('infografis'));
cek('dependensi 10 termasuk sharp v2.59',
  Object.keys(pkg.dependencies).length === 10 && !!pkg.dependencies.sharp);
cek('CORS * hanya helper endpoint publik, dashboard tetap requireAuth',
  (srv.match(/Access-Control-Allow-Origin/g) || []).length === 1
  && srv.includes("app.get('/api/dashboard', requireAuth"));

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v228-'));
  for (const f of ['server.js', 'hari-libur-skb-2026-2027.json'])
    cpSync(path.join(akar, f), path.join(dir, f));
  for (const d of ['lib', 'db', 'public'])
    cpSync(path.join(akar, d), path.join(dir, d), { recursive: true });
  mkdirSync(path.join(dir, 'tools'), { recursive: true });
  if (existsSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json')))
    cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'),
      path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
  mkdirSync(path.join(dir, 'data'), { recursive: true });
  mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
  return dir;
}
let portBerikut = 32228 + Math.floor(Math.random() * 300);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'dummy-uji-v228', NODE_ENV: 'test', TZ: 'Asia/Jakarta' };
  delete env.FONNTE_TOKEN; delete env.FONNTE_MOCK_MODE;
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  const anak = spawn('node', ['server.js'],
    { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluaran = '';
  anak.stdout.on('data', d => { keluaran += d; });
  anak.stderr.on('data', d => { keluaran += d; });
  const base = `http://localhost:${port}`;
  const batas = Date.now() + 240000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null)
      throw new Error('server uji mati:\n' + keluaran.slice(-2000));
    try { const r = await fetch(base + '/'); if (r.ok) break; }
    catch (e) { /* belum siap */ }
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
const KUNCI_PRIBADI = /nama|nip|register|alamat|no_hp|no_telp|telepon|email|lahir|penjamin|pk_id|klien_id|id$/i;
function kunciSemua(obj, awalan = '') {
  if (!obj || typeof obj !== 'object') return [];
  return Object.entries(obj).flatMap(([k, v]) =>
    [awalan + k, ...kunciSemua(v, awalan + k + '.')]);
}
function nilaiString(obj) {
  if (typeof obj === 'string') return [obj];
  if (!obj || typeof obj !== 'object') return [];
  return Object.values(obj).flatMap(nilaiString);
}
const ambil = (obj, jalur) => jalur.split('.')
  .reduce((o, k) => (o == null ? o : o[k]), obj);

console.log('== Sandbox: struktur + CORS + tanpa data pribadi ==');
{
  const dir = buatSandbox();
  let sv = await jalankanServer(dir);
  let dasar;
  try {
    const r = await fetch(sv.base + '/api/publik/statistik',
      { headers: { Origin: 'https://muse.ai' } });
    dasar = await r.json().catch(() => null);
    cek('tanpa login: 200 + CORS *',
      r.ok && r.headers.get('access-control-allow-origin') === '*',
      `${r.status}`);
    for (const url of ['/api/dashboard', '/api/monitoring', '/api/klien', '/api/me']) {
      const rr = await fetch(sv.base + url,
        { headers: { Origin: 'https://muse.ai' } });
      cek(`endpoint lain tetap 401 tanpa CORS longgar: ${url}`,
        rr.status === 401
        && rr.headers.get('access-control-allow-origin') !== '*');
    }
    const lh = dasar?.laporan_harian;
    cek('laporan_harian ada: tanggal + jam_data',
      /^\d{4}-\d{2}-\d{2}$/.test(lh?.tanggal || '')
      && /^\d{2}:\d{2}:\d{2}$/.test(lh?.jam_data || ''),
      JSON.stringify({ t: lh?.tanggal, j: lh?.jam_data }));
    cek('klien_aktif Dewasa/Anak lengkap',
      ['dewasa', 'anak'].every(s =>
        ['terorisme', 'narkotika', 'korupsi', 'umum'].every(k =>
          Number.isFinite(lh?.klien_aktif?.[s]?.tindak_pidana?.[k]))
        && Number.isFinite(lh?.klien_aktif?.[s]?.laki_laki)
        && Number.isFinite(lh?.klien_aktif?.[s]?.perempuan)
        && Number.isFinite(lh?.klien_aktif?.[s]?.total))
      && lh.klien_aktif.total
        === lh.klien_aktif.dewasa.total + lh.klien_aktif.anak.total
      && lh.klien_aktif.total === dasar.klien.aktif_bimbingan,
      JSON.stringify(lh?.klien_aktif));
    cek('litmas tahun berjalan: 14 jenis Dewasa + 13 jenis Anak (termasuk Assessment)',
      Object.keys(lh?.litmas_tahun_berjalan?.dewasa?.per_jenis || {}).length === 14
      && Object.keys(lh?.litmas_tahun_berjalan?.anak?.per_jenis || {}).length === 13
      && 'assessment' in lh.litmas_tahun_berjalan.dewasa.per_jenis
      && 'assessment' in lh.litmas_tahun_berjalan.anak.per_jenis);
    cek('harian lengkap',
      ['wajib_lapor', 'pendampingan_anak', 'pengakhiran', 'penerimaan',
        'pengawasan', 'pelanggaran', 'izin_keluar_negeri', 'sidang_tpp']
        .every(k => lh?.harian?.[k] && typeof lh.harian[k] === 'object'));
    const ig = lh?.infografis;
    cek('infografis lengkap: pegawai/pembimbingan/pengawasan/pendampingan/data klien/anggaran',
      Number.isFinite(ig?.pegawai?.total)
      && ig.pegawai.total === ig.pegawai.pejabat_struktural
        + ig.pegawai.jft + ig.pegawai.jfu
      && ['anak', 'dewasa'].every(s =>
        ['penerimaan', 'bimbingan', 'bimbingan_online', 'pelimpahan',
          'pengakhiran', 'bimbingan_lanjut']
          .every(k => Number.isFinite(ig?.pembimbingan?.[s]?.[k])))
      && Number.isFinite(ig?.pengawasan?.anak)
      && Number.isFinite(ig?.pendampingan?.dewasa?.kepolisian)
      && Object.keys(ig?.data_klien_anak || {}).length === 8
      && Object.keys(ig?.data_klien_dewasa || {}).length === 7
      && ig?.anggaran?.alokasi === 0 && ig?.anggaran?.penyerapan === 0,
      JSON.stringify(ig));
    cek('tidak ada kunci pribadi di seluruh respons',
      !kunciSemua(dasar).some(k => KUNCI_PRIBADI.test(k.split('.').pop())),
      kunciSemua(dasar).join(','));
    cek('nilai string hanya tanggal/jam',
      nilaiString(dasar).every(s =>
        /^\d{4}-\d{2}-\d{2}/.test(s) || /^\d{2}:\d{2}:\d{2}$/.test(s)),
      nilaiString(dasar).join(' | '));
  } finally { await sv.berhenti(); }

  // Tanam data uji: 1 Dewasa aktif Narkotika L + 1 Anak aktif
  // Diversi P, Litmas tahun ini, aktivitas hari ini + kemarin.
  const tanam = `
    const { DatabaseSync } = require('node:sqlite');
    const db = new DatabaseSync(process.argv[1]);
    const hari = db.prepare("SELECT date('now','localtime') d").get().d;
    const kemarin = db.prepare("SELECT date('now','localtime','-1 day') d").get().d;
    const thn = Number(hari.slice(0, 4));
    const buat = (nama, kategori, jk, perkara, program) => {
      const kid = Number(db.prepare(
        "INSERT INTO klien (no_registrasi,no_register_lama,nama,kategori,jenis_kelamin,jenis_program,status,perkara_utama,tgl_daftar) VALUES (?,?,?,?,?,?,'Pembimbingan',?,?)")
        .run('UJI-V228-' + nama, program + '.228' + nama + '/' + thn,
          'Klien Uji V228 ' + nama, kategori, jk, program, perkara, hari)
        .lastInsertRowid);
      const kedId = Number(db.prepare(
        "INSERT INTO kedudukan_hukum (klien_id,tahap,jenis,program,status,tgl_mulai,tgl_akhir) VALUES (?,'PASCA_AJUDIKASI','Pembimbingan',?,'Aktif',?,date('now','localtime','+2 years'))")
        .run(kid, program, hari).lastInsertRowid);
      if (program === 'DIVERSI') {
        // Episode Diversi sah hanya tertaut registrasi B1 SELESAI
        // berdasar hukum (aturan existing v1.28).
        db.prepare(
          "INSERT INTO registrasi (klien_id,kedudukan_id,tahap,dasar_hukum_nomor) VALUES (?,?,'SELESAI','PENETAPAN-UJI-228')")
          .run(kid, kedId);
      }
      return kid;
    };
    const dId = buat('Dewasa', 'Dewasa', 'L', 'Narkotika', 'PB');
    const aId = buat('Anak', 'Anak', 'P', 'Pencurian', 'DIVERSI');
    const lit = (kid, jenis, status) => db.prepare(
      "INSERT INTO litmas (klien_id,no_permintaan,tgl_permintaan,jenis_litmas,status) VALUES (?,?,?,?,?)")
      .run(kid, '228/Lit/' + jenis + '/' + thn, hari, jenis, status);
    lit(dId, 'PB', 'Selesai'); lit(dId, 'CB.D', 'Masuk');
    lit(dId, 'ASESMEN', 'Masuk');
    lit(aId, 'DIVERSI', 'Selesai'); lit(aId, 'Lit.PA', 'Masuk');
    // Harian hari ini
    db.prepare("INSERT INTO jadwal (klien_id,jenis,tanggal,status) VALUES (?,'Wajib Lapor',?,'Hadir')").run(dId, hari);
    db.prepare("INSERT INTO jadwal (klien_id,jenis,tanggal,status) VALUES (?,'Wajib Lapor',?,'Hadir')").run(dId, kemarin);
    db.prepare("INSERT INTO jadwal (klien_id,jenis,tanggal,status,keterangan) VALUES (?,'Konseling',?,'Hadir','Bimbingan online')").run(aId, hari);
    db.prepare("INSERT INTO catatan_bimbingan (klien_id,tanggal,catatan) VALUES (?,?,?)").run(dId, hari, 'uji');
    db.prepare("INSERT INTO pendampingan (klien_id,jenis,tgl_pendampingan,hasil,status) VALUES (?,'Div.Pol',?,'Berhasil diversi','Selesai')").run(aId, hari);
    db.prepare("INSERT INTO pendampingan (klien_id,jenis,tgl_pendampingan,status) VALUES (?,'Pendampingan.Kjk',?,'Berjalan')").run(dId, hari);
    db.prepare("INSERT INTO pengawasan (klien_id,jenis_pengawasan,status,langkah_lapangan,langkah_lapangan_tgl) VALUES (?,'Berkala','Aktif','Selesai',?)").run(dId, hari);
    db.prepare("INSERT INTO pelanggaran (klien_id,tanggal,jenis) VALUES (?,?,?)").run(dId, hari, 'Pelanggaran syarat umum');
    db.prepare("INSERT INTO pelanggaran (klien_id,tanggal,jenis) VALUES (?,?,?)").run(aId, hari, 'Pelanggaran syarat khusus');
    db.prepare("INSERT INTO izin (klien_id,jenis,tujuan,tgl_permohonan) VALUES (?,'LUAR_NEGERI','Uji',?)").run(dId, hari);
    const sid = Number(db.prepare("INSERT INTO sidang_tpp (tanggal) VALUES (?)").run(hari).lastInsertRowid);
    db.prepare("INSERT INTO sidang_klien (sidang_id,klien_id) VALUES (?,?)").run(sid, dId);
    db.prepare("INSERT INTO sidang_klien (sidang_id,klien_id) VALUES (?,?)").run(sid, aId);
    db.prepare("INSERT INTO pelimpahan (klien_id,tgl_surat_penghadapan) VALUES (?,?)").run(aId, hari);
    db.prepare("INSERT INTO after_care (klien_id,tgl_mulai,tgl_akhir,no_sk_kepala) VALUES (?,?,date('now','localtime','+6 months'),'SK-UJI-228')").run(dId, hari);
    db.prepare("UPDATE klien SET tgl_pengakhiran=? WHERE id=?").run(hari, dId);
    db.close();
  `;
  execFileSync('node', ['-e', tanam, path.join(dir, 'data', 'monalisa.db')],
    { stdio: 'pipe' });

  sv = await jalankanServer(dir);
  try {
    const r = await fetch(sv.base + '/api/publik/statistik',
      { headers: { Origin: 'https://muse.ai' } });
    const p = await r.json().catch(() => ({}));
    const lh = p.laporan_harian || {};
    const d0 = dasar.laporan_harian;
    const selisih = (jalur) => (ambil(lh, jalur) ?? -999)
      - (ambil(d0, jalur) ?? 0);
    cek('klien aktif +2 (Dewasa Narkotika L, Anak Umum P)',
      selisih('klien_aktif.total') === 2
      && selisih('klien_aktif.dewasa.tindak_pidana.narkotika') === 1
      && selisih('klien_aktif.dewasa.laki_laki') === 1
      && selisih('klien_aktif.anak.tindak_pidana.umum') === 1
      && selisih('klien_aktif.anak.perempuan') === 1,
      JSON.stringify(lh.klien_aktif));
    cek('litmas Dewasa: PB selesai, CB.D masuk, Assessment masuk',
      selisih('litmas_tahun_berjalan.dewasa.per_jenis.pb.permintaan') === 1
      && selisih('litmas_tahun_berjalan.dewasa.per_jenis.pb.penyelesaian') === 1
      && selisih('litmas_tahun_berjalan.dewasa.per_jenis.cb.permintaan') === 1
      && selisih('litmas_tahun_berjalan.dewasa.per_jenis.assessment.permintaan') === 1
      && selisih('litmas_tahun_berjalan.dewasa.total_permintaan') === 3
      && selisih('litmas_tahun_berjalan.dewasa.tertunda') === 2,
      JSON.stringify(lh.litmas_tahun_berjalan?.dewasa));
    cek('litmas Anak: Diversi selesai, Lit.PA = PN masuk',
      selisih('litmas_tahun_berjalan.anak.per_jenis.diversi.penyelesaian') === 1
      && selisih('litmas_tahun_berjalan.anak.per_jenis.pn.permintaan') === 1
      && selisih('litmas_tahun_berjalan.anak.tertunda') === 1,
      JSON.stringify(lh.litmas_tahun_berjalan?.anak));
    cek('harian hari ini saja (kemarin tidak terhitung)',
      selisih('harian.wajib_lapor.dewasa') === 1
      && selisih('harian.pengakhiran.dewasa') === 1
      && selisih('harian.penerimaan.dewasa') === 1
      && selisih('harian.penerimaan.anak') === 1
      && selisih('harian.pengawasan.dewasa') === 1
      && selisih('harian.pelanggaran.syarat_umum.dewasa') === 1
      && selisih('harian.pelanggaran.syarat_khusus.anak') === 1
      && selisih('harian.izin_keluar_negeri.dewasa') === 1
      && selisih('harian.sidang_tpp.dewasa') === 1
      && selisih('harian.sidang_tpp.anak') === 1,
      JSON.stringify(lh.harian));
    cek('pendampingan Anak: Kepolisian + berhasil diversi',
      selisih('harian.pendampingan_anak.per_tahap.kepolisian') === 1
      && selisih('harian.pendampingan_anak.berhasil_diversi.kepolisian') === 1
      && selisih('harian.pendampingan_anak.berhasil_diversi.total') === 1,
      JSON.stringify(lh.harian?.pendampingan_anak));
    cek('infografis pembimbingan/pendampingan/data klien kedudukan',
      selisih('infografis.pembimbingan.dewasa.bimbingan') === 1
      && selisih('infografis.pembimbingan.dewasa.bimbingan_lanjut') === 1
      && selisih('infografis.pembimbingan.anak.bimbingan_online') === 1
      && selisih('infografis.pembimbingan.anak.pelimpahan') === 1
      && selisih('infografis.pendampingan.dewasa.kejaksaan') === 1
      && selisih('infografis.pendampingan.anak.kepolisian') === 1
      && selisih('infografis.data_klien_dewasa.pb') === 1
      && selisih('infografis.data_klien_anak.diversi') === 1,
      JSON.stringify(lh.infografis));
    cek('nama klien uji tidak bocor ke respons publik',
      !JSON.stringify(p).includes('Klien Uji V228')
      && !JSON.stringify(p).includes('UJI-V228'));
    const appSaji = await (await fetch(sv.base + '/app.js')).text();
    cek('app.js tersaji v2.28',
      appSaji.includes("const APP_VERSION = 'v2.88';"));
  } finally { await sv.berhenti(); }
}

console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
