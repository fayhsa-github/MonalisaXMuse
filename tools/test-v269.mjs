// Uji v2.69 — Asesmen PK (RRI, Kebutuhan Kriminogenik, ISPN)
// terpasang di Monalisa (Fayhsa 22 Des 2026: "Ok di pasang di
// monalisa ya"): klien dari registrasi, asesmen untuk layanan
// terdaftar, skor server persis blanko + master ISPN, risiko
// klien turunan satu sumber, foto dua arah, spesimen PK, modal
// tanda tangan klien tanpa skor, dokumen A4 berkop.
// Jalankan: node tools/test-v269.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createRequire } from 'node:module';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 500)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const srv = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const requireCjs = createRequire(import.meta.url);
const asesmen = requireCjs(path.join(akar, 'lib', 'asesmen-v269.js'));
const PNG_1PX = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==',
  'base64');

console.log('== Sintaks + versi + definisi ==');
for (const f of ['public/app.js', 'server.js', 'lib/asesmen-v269.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); cek(`node --check ${f}`, true); }
  catch (e) { cek(`node --check ${f}`, false, e.message); }
}
cek('APP_VERSION v2.80', app.includes("const APP_VERSION = 'v2.88';"));
cek('definisi v2.69 di arsip sesudah v2.68 + aturan hidup asesmen',
  arsip.indexOf('## Definisi v2.69') > arsip.indexOf('## Definisi v2.68')
  && agents.includes('Asesmen PK (v2.69'));
cek('blok CSS v2.69 di akhir sesudah v2.68',
  css.indexOf('v2.69 — Asesmen PK') > css.indexOf('v2.68 — Sorotan garis cahaya wilayah'));
cek('login tidak disentuh blok asesmen',
  !srv.slice(srv.indexOf('// ---------- v2.69 — Asesmen PK')).includes('loginView')
  && !app.slice(app.indexOf('// ---------- v2.69 — Asesmen PK')).includes('auth-v8'));

console.log('== Hitungan persis blanko + master ==');
cek('jumlah soal: RRI 10/4/3/3, Kriminogenik 30 entri, ISPN 31 indikator, TP 66 bernilai',
  asesmen.RRI_A.length === 10 && asesmen.RRI_B.length === 4
  && asesmen.RRI_C.length === 3 && asesmen.RRI_D.length === 3
  && asesmen.KRIM_GROUPS.reduce((s, g) => s + g.qs.length, 0) === 30
  && asesmen.ISPN_DIMS.reduce((s, d) => s + d.items.length, 0) === 31
  && asesmen.ISPN_TINDAK_PIDANA.length === 66);
const kosong = asesmen.hitungAsesmen({});
cek('ISPN kosong = contoh blanko 36,86 MINIMUM, badge belum dinilai',
  kosong.ispn.nilaiFinal.toFixed(2) === '36.86'
  && kosong.ispn.rekomendasi === 'MINIMUM' && kosong.risikoBadge === null,
  JSON.stringify(kosong.ispn.nilaiFinal));
const rriNol = asesmen.hitungAsesmen({ rriA: Array(10).fill(0) });
cek('RRI semua terendah = 0 RENDAH -> badge Rendah',
  rriNol.rri.bagianA.total === 0 && rriNol.rri.bagianA.kategori === 'RENDAH'
  && rriNol.risikoBadge === 'Rendah');
const rriMaks = asesmen.hitungAsesmen({ rriA: [1, 1, 1, 1, 2, 1, 1, 1, 3, 1] });
cek('RRI maksimum = 17 SANGAT TINGGI -> badge Tinggi, rincian tidak hilang',
  rriMaks.rri.bagianA.total === 17 && rriMaks.rri.bagianA.kategori === 'SANGAT TINGGI'
  && rriMaks.risikoBadge === 'Tinggi' && rriMaks.risikoDetail.includes('Sangat tinggi'));
const krimMaks = asesmen.hitungAsesmen({
  krim: asesmen.KRIM_GROUPS.flatMap(g => g.qs.map(q =>
    q.opts.indexOf(q.opts.reduce((a, b) => (b[1] > a[1] ? b : a))))),
});
cek('Kriminogenik maksimum per faktor + total kategori SANGAT TINGGI',
  krimMaks.krim.lengkap && krimMaks.krim.kategori === 'SANGAT TINGGI'
  && krimMaks.krim.perFaktor.every(f => f.kategori === 'SANGAT TINGGI' || f.kategori === 'TINGGI'),
  JSON.stringify(krimMaks.krim));
const ispnPenuh = asesmen.hitungAsesmen({
  ispn: Array(31).fill(1), lamaPidanaBulan: 120, sisaPidanaBulan: 60,
  ispnTp: ['Pidsus Terorisme', 'Narkotika & Psikotropika (Penjual/Pengedar)', null, 'Nama Karangan'],
});
cek('ISPN penuh: rumus master, TP karangan diabaikan, rekomendasi naik',
  ispnPenuh.ispn.lengkap && ispnPenuh.ispn.nilaiFinal.toFixed(2) === '63.27'
  && ispnPenuh.ispn.rekomendasi === 'MAKSIMUM'
  && ispnPenuh.risikoBadge === 'Tinggi'
  && ispnPenuh.ispn.tindakPidana[3] === null,
  JSON.stringify(ispnPenuh.ispn.nilaiFinal));
cek('jawaban indeks di luar rentang tidak dikarang jadi skor',
  asesmen.hitungAsesmen({ rriA: [99, -1, 'x'] }).rri.bagianA.terjawab === 0);

console.log('== Pintu masuk + modal TTD + dokumen (statis) ==');
cek('tab Asesmen Profil 360 + tab Asesmen Langkah Tugas',
  app.includes("['asesmen', 'Asesmen']") && app.includes('loadAsesmenSection')
  && app.includes('tabLangkahAsesmen') && app.includes('openAsesmenModal'));
cek('modal tanda tangan klien layar penuh tanpa skor/hasil',
  app.includes('ttd-klien-overlay') && app.includes('Lembar Persetujuan Asesmen')
  && !app.slice(app.indexOf('function openTtdKlienAsesmen'),
    app.indexOf('function hapusTtdKlienCanvas')).match(/skor|kategori|nilaiFinal|RRI|ISPN/i));
cek('foto klien satu sumber: form memakai foto profil + crop existing dua arah',
  app.includes('asesmen-foto') && app.includes('unggahFotoKlien(${kid}, this)')
  && srv.includes('fotoKlienViewV159(k)'));
cek('spesimen PK tertempel dokumen + logo Kemenimipas fallback rapi',
  srv.includes('imgSpesimenTtdV208(r.petugas_id')
  && srv.includes("public', 'logo-kemenimipas.png'")
  && existsSync(path.join(akar, 'public', 'logo-kemenimipas.png')));
cek('dokumen A4 RAHASIA warna tabel konsisten centang jawaban',
  srv.includes('@page{size:A4 portrait;margin:16mm}')
  && srv.includes('R A H A S I A') && srv.includes('√')
  && srv.includes('table.asesmen th{background:#1B7A43'));
cek('server: migrasi tabel + endpoint + gerbang PK caseload + layanan wajib',
  srv.includes('CREATE TABLE IF NOT EXISTS asesmen_klien')
  && srv.includes("app.post('/api/klien/:id/asesmen'")
  && srv.includes('asesmenBolehTulisV269')
  && srv.includes('Pilih layanan klien yang terdaftar dulu'));

// ---------- server sandbox (database kosong terpisah) ----------
function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v269-'));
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
let portBerikut = 32690 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v269-rahasia-sesi-panjang' };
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

console.log('== Sandbox v2.69 ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const admin = await login(sv.base, 'admin', 'admin123');
  for (const [u, n, nip] of [['pk_ases269', 'PK Asesmen 269', '199001012020012691'],
                             ['pk_lain269', 'PK Lain 269', '199001012020012692']])
    await api(sv.base, admin.cookie, 'POST', '/api/users',
      { username: u, password: 'uji12345', nama: n, peran: 'PK', seksi: 'BKD',
        nip, jabatan_fungsional: 'PK_MUDA' });
  const pk = await login(sv.base, 'pk_ases269', 'uji12345');
  const pkLain = await login(sv.base, 'pk_lain269', 'uji12345');
  cek('login Admin + 2 PK', admin.ok && pk.ok && pkLain.ok);

  // Klien + layanan terdaftar langsung di DB sandbox kosong.
  const dbUji = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const klienInfo = dbUji.prepare(`INSERT INTO klien
    (no_registrasi,nama,tgl_lahir,jenis_kelamin,kategori,jenis_program,pasal,asal,pk_id,status,asesmen_risiko)
    VALUES ('0001/DW/XII/2026','Klien Uji Asesmen','1990-01-01','L','Dewasa','PB','Pasal 114','Lapas Uji',?,'Aktif',NULL)`)
    .run(pk.id);
  const klienId = Number(klienInfo.lastInsertRowid);
  const kedInfo = dbUji.prepare(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,tgl_mulai,pk_id,status)
    VALUES (?,'PASCA_AJUDIKASI','PB','PB','2026-12-01',?,'Aktif')`).run(klienId, pk.id);
  const kedId = Number(kedInfo.lastInsertRowid);
  dbUji.close();

  const def = await api(sv.base, pk.cookie, 'GET', '/api/asesmen/definisi');
  cek('definisi dari server satu sumber',
    def.ok && def.json.rriA.length === 10 && def.json.ispnTindakPidana.length === 66);
  const awal = await api(sv.base, pk.cookie, 'GET', `/api/klien/${klienId}/asesmen`);
  cek('klien dari registrasi: identitas otomatis + layanan terdaftar + boleh isi PK caseload',
    awal.ok && awal.json.klien.nama === 'Klien Uji Asesmen'
    && awal.json.layanan.length === 1 && awal.json.boleh_isi === true,
    JSON.stringify(awal.json).slice(0, 300));
  cek('PK bukan caseload ditolak server (baca + tulis)',
    (await api(sv.base, pkLain.cookie, 'GET', `/api/klien/${klienId}/asesmen`)).status === 403
    && (await api(sv.base, pkLain.cookie, 'POST', `/api/klien/${klienId}/asesmen`,
      { kedudukan_id: kedId, jawaban: {} })).status === 403);
  cek('tanpa layanan terdaftar ditolak',
    (await api(sv.base, pk.cookie, 'POST', `/api/klien/${klienId}/asesmen`,
      { jawaban: {} })).status === 400);
  cek('pejabat/Admin membaca tetapi tidak mengisi asesmen',
    (await api(sv.base, admin.cookie, 'GET', `/api/klien/${klienId}/asesmen`)).json.boleh_isi === false
    && (await api(sv.base, admin.cookie, 'POST', `/api/klien/${klienId}/asesmen`,
      { kedudukan_id: kedId, jawaban: {} })).status === 403);

  const simpan = await api(sv.base, pk.cookie, 'POST', `/api/klien/${klienId}/asesmen`, {
    kedudukan_id: kedId, tgl_pelaksanaan: '2026-12-22',
    tujuan: 'Perencanaan program re-integrasi PB', lokasi: 'Bapas Kelas I Jakarta Barat',
    jawaban: {
      rriA: [1, 1, 1, 1, 2, 1, 1, 1, 3, 1], rriB: [1, 0, 0, 0],
      krim: Array(30).fill(0), ispn: Array(31).fill(0),
      lamaPidanaBulan: 0, sisaPidanaBulan: 0, ispnTp: [null, null, null, null],
    },
    demografi: { tindak_pidana: 'Pasal 114', lokasi_pidana: 'Lapas Uji' },
  });
  cek('simpan: skor server RRI 17 SANGAT TINGGI + ISPN 36,86 MINIMUM',
    simpan.ok && simpan.json.asesmen.hasil.rri.bagianA.total === 17
    && simpan.json.asesmen.hasil.ispn.nilaiFinal.toFixed(2) === '36.86'
    && simpan.json.asesmen.risiko_badge === 'Tinggi',
    JSON.stringify(simpan.json).slice(0, 400));
  const asesmenId = simpan.json.asesmen.id;

  const profil = await api(sv.base, pk.cookie, 'GET', `/api/klien/${klienId}`);
  cek('risiko klien Profil 360 turunan asesmen + rincian Sangat Tinggi',
    profil.ok && profil.json.asesmen_risiko === 'Tinggi'
    && profil.json.risiko_detail_asesmen
    && profil.json.risiko_detail_asesmen.risiko_detail.includes('Sangat tinggi'),
    JSON.stringify(profil.json && profil.json.risiko_detail_asesmen));

  const ttd = await api(sv.base, pk.cookie, 'POST', `/api/asesmen/${asesmenId}/ttd-klien`,
    { data_url: 'data:image/png;base64,' + PNG_1PX.toString('base64') });
  cek('tanda tangan klien tersimpan menempel asesmen',
    ttd.ok && ttd.json.asesmen.ada_ttd_klien === true);
  cek('tanda tangan bukan PNG ditolak',
    (await api(sv.base, pk.cookie, 'POST', `/api/asesmen/${asesmenId}/ttd-klien`,
      { data_url: 'data:image/png;base64,aGVsbG8=' })).status === 400);

  const dok = await api(sv.base, pk.cookie, 'GET',
    `/api/asesmen/${asesmenId}/dokumen?instrumen=semua`);
  cek('dokumen A4 berkop Kemenimipas RAHASIA centang total kategori TTD klien',
    dok.ok && dok.teks.includes('@page{size:A4 portrait;margin:16mm}')
    && dok.teks.includes('KEMENTERIAN IMIGRASI DAN PEMASYARAKATAN')
    && dok.teks.includes('logo-kemenimipas') === false
    && dok.teks.includes('R A H A S I A') && dok.teks.includes('√')
    && dok.teks.includes('SANGAT TINGGI') && dok.teks.includes('36,86')
    && dok.teks.includes('data:image/png;base64,'),
    dok.teks.slice(0, 300));
  cek('dokumen ditolak PK bukan caseload',
    (await api(sv.base, pkLain.cookie, 'GET',
      `/api/asesmen/${asesmenId}/dokumen?instrumen=rri`)).status === 403);

  // Foto dua arah: unggah lewat endpoint foto existing (pintu
  // yang sama dipakai form asesmen) lalu tampil di asesmen.
  const fd = new FormData();
  fd.append('file', new Blob([PNG_1PX], { type: 'image/png' }), 'foto.png');
  const fotoRes = await fetch(sv.base + `/api/klien/${klienId}/foto`,
    { method: 'POST', headers: { Cookie: pk.cookie }, body: fd });
  const sesudahFoto = await api(sv.base, pk.cookie, 'GET', `/api/klien/${klienId}/asesmen`);
  cek('foto dari form = foto Profil 360 satu sumber',
    fotoRes.ok && !!sesudahFoto.json.klien.foto_url);

  const kedua = await api(sv.base, pk.cookie, 'POST', `/api/klien/${klienId}/asesmen`,
    { kedudukan_id: kedId, jawaban: { rriA: Array(10).fill(0) } });
  const daftar = await api(sv.base, pk.cookie, 'GET', `/api/klien/${klienId}/asesmen`);
  cek('asesmen baru tidak menimpa riwayat layanan yang sama',
    kedua.ok && daftar.json.daftar.length === 2
    && daftar.json.daftar[1].id === asesmenId);
} finally {
  await sv.berhenti();
}
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
