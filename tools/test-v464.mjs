// v4.64 — Alur Kasus persis alur menu Litmas + satu modul
// sumber alur episode (Fayhsa 29 Des 2026 23:27–23:31 WIB):
// menu Litmas tahap Anev PK penunjuk, Alur Kasus tertinggal
// Registrasi/PK kosong/nama penjamin; checkpoint Detail Tugas
// Registrasi 7 Des, Assign/Bukti/Draft/Anev 29 Des harus sama
// di Alur Kasus. Data lama dibaca apa adanya, checkpoint
// tidak dikarang.
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { DatabaseSync: Database } = require('node:sqlite');
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama + (ok ? '' : ' ' + info)); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
for (const f of ['public/app.js', 'server.js',
  'lib/alur-episode-v464.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); } catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.64', app.includes("APP_VERSION = 'v4.84'"));

// --- Modul satu sumber ---
const modul = require('../lib/alur-episode-v464.js');
cek('modul tahap 9 + label Anev',
  modul.TAHAP_MONITORING.length === 9
  && modul.tahapMonitoringDariLabel('Anev') === 'ANEV'
  && modul.tahapMonitoringDari('PERLU_PERBAIKAN') === 'ANEV'
  && modul.tahapMonitoringDari('PENJAMIN') === 'REGISTRASI');
cek('SQL tahap dibangkitkan dari peta yang sama',
  modul.tahapMonitoringSQL('T', 'S').includes("WHEN T IN ('PENJAMIN') THEN 'REGISTRASI'")
  && modul.tahapMonitoringSQL('T', 'S').includes("WHEN S='SELESAI'"));
cek('label progres keputusan modul',
  modul.labelProgresLitmas({ punyaTugas: true, labelEpisode: 'Anev' }) === 'Anev'
  && modul.labelProgresLitmas({ dianggapSelesai: true }) === 'Alur Selesai'
  && modul.labelProgresLitmas({ punyaTugas: false }) === null
  && modul.labelDariPelaksanaan('SELESAI', 'Alur Selesai', false)
    === 'Litmas Final Pengiriman Srikandi');
cek('tenggat/hari kerja/risiko modul',
  modul.tenggatDariJadwal({ jenis: 'LITMAS', tanggal: '2027-01-05' }) === '2027-01-05'
  && modul.tenggatDariJadwal({ jenis: 'PEMBIMBINGAN', tanggal: '2027-01-05' }) === null
  && modul.hariKerjaLitmas('PB', 'Dewasa', null) === 7
  && modul.hariKerjaLitmas('ANTAR_BAPAS', 'Anak', 7) === 3
  && modul.normalRisiko('risiko SEDANG') === 'Sedang');
cek('checkpoint satu pintu lewat modul',
  modul.checkpoint === require('../lib/checkpoint-tahap-v402.js'));
cek('server tidak menghitung ulang peta tahap/risiko',
  server.includes("require('./lib/alur-episode-v464')")
  && !server.includes("PERLU_PERBAIKAN: 'ANEV'")
  && !server.includes("match(/tinggi|sedang|rendah/i)"));
cek('tautan otoritatif koreksi ikatan salah',
  server.includes('klien_id=COALESCE(?,klien_id)'));
cek('checkpoint registrasi asal episode',
  server.includes('registrasiLit') && server.includes('tglRegistrasi464'));

// --- Integrasi sandbox: reproduksi screenshot, data generik ---
const akar = process.cwd();
const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v464-'));
for (const f of ['server.js', 'hari-libur-skb-2026-2027.json'])
  cpSync(path.join(akar, f), path.join(dir, f));
for (const d of ['lib', 'db', 'public'])
  cpSync(path.join(akar, d), path.join(dir, d), { recursive: true });
mkdirSync(path.join(dir, 'tools'), { recursive: true });
cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'),
  path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
mkdirSync(path.join(dir, 'data'), { recursive: true });
mkdirSync(path.join(dir, 'uploads'), { recursive: true });
symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
const port = 33464 + Math.floor(Math.random() * 300);
const env = { ...process.env, PORT: String(port),
  SESSION_SECRET: 'uji-v464-rahasia-sandbox' };
delete env.FONNTE_TOKEN; delete env.MONALISA_CONFIG_INSTANSI;
const anak = spawn('node', ['server.js'],
  { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
let log = ''; anak.stdout.on('data', d => { log += d; });
anak.stderr.on('data', d => { log += d; });
const base = `http://localhost:${port}`;
const tidur = ms => new Promise(r => setTimeout(r, ms));
async function loginMentah(u, p) {
  const r = await fetch(base + '/api/login', { method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: u, password: p }) });
  return { ok: r.ok, cookie: (r.headers.get('set-cookie') || '').split(';')[0],
    body: await r.json().catch(() => ({})) };
}
async function login(u, p) {
  let h = await loginMentah(u, p);
  if (h.ok && h.body.user?.must_change_password) {
    await fetch(base + '/api/change-password', { method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: h.cookie },
      body: JSON.stringify({ lama: p, baru: p + 'X1' }) });
    h = await loginMentah(u, p + 'X1');
  }
  h.id = h.body.user?.id; h.nama = h.body.user?.nama; return h;
}
async function api(cookie, method, url, body) {
  const r = await fetch(base + url, { method,
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const teks = await r.text(); let json = null;
  try { json = JSON.parse(teks); } catch { /* html */ }
  return { ok: r.ok, status: r.status, json, teks };
}
try {
  for (let i = 0; i < 120; i++) {
    try { const r = await fetch(base + '/'); if (r.ok) break; } catch { /* belum */ }
    await tidur(500);
  }
  const reg = await login('kasubsi_reg', 'reg123');
  const pk = await login('fayhsa', 'fayhsa123');
  cek('login registrasi + PK', reg.ok && pk.ok);
  const db = new Database(path.join(dir, 'data', 'monalisa.db'));
  const ins = (sql, ...a) => Number(db.prepare(sql).run(...a).lastInsertRowid);
  // Klien benar + baris klien bernama penjamin
  // (salah ikat screenshot), penjamin sebenarnya.
  const kid = ins(`INSERT INTO klien (no_registrasi,nama,kategori,jenis_program,status)
    VALUES ('0001/DW/XII/2026','Klien Uji464','Dewasa','PB','Registrasi')`);
  const kidPenjamin = ins(`INSERT INTO klien (no_registrasi,nama,kategori,jenis_program,status)
    VALUES ('0009/DW/XII/2026','Penjamin Uji464','Dewasa','PB','Registrasi')`);
  const pj = ins(`INSERT INTO penjamin (klien_id,nama,hubungan,status)
    VALUES (?,'Penjamin Uji464','Istri','Aktif')`, kid);
  // Registrasi asal 7 Des + registrasi duplikat 29 Des.
  const ked = ins(`INSERT INTO kedudukan_hukum
    (klien_id,tahap,jenis,program,pk_id,penjamin_id,status,created_at)
    VALUES (?,'PASCA_AJUDIKASI','Litmas PB','PB',?,?,'Aktif','2026-12-29 09:00:00')`,
    kid, pk.id, pj);
  const regAsal = ins(`INSERT INTO registrasi
    (klien_id,jenis_masuk,tahap,tgl_diterima,pemohon,kedudukan_id,created_at)
    VALUES (?,'PERMINTAAN_LITMAS','SELESAI','2026-12-07','Lapas Uji',?,'2026-12-07 09:00:00')`,
    kid, ked);
  const regDuplikat = ins(`INSERT INTO registrasi
    (klien_id,jenis_masuk,tahap,tgl_diterima,pemohon,created_at)
    VALUES (?,'PERMINTAAN_LITMAS','TERDAFTAR','2026-12-29','Lapas Uji','2026-12-29 09:00:00')`,
    kid);
  const lit = ins(`INSERT INTO litmas
    (klien_id,no_permintaan,pemohon,tgl_permintaan,deadline,pk_id,penjamin_id,status,jenis_litmas,created_at)
    VALUES (?,'1/Lit.PB/07/XII/2026','Lapas Uji','2026-12-07','2026-12-16',?,?,'Selesai','PB','2026-12-29 09:00:00')`,
    kid, pk.id, pj);
  const alurLit = ins(`INSERT INTO alur_kasus
    (klien_id,registrasi_id,kedudukan_id,litmas_id,jenis_usulan,tahap,status,pk_id,created_at,updated_at)
    VALUES (?,?,?,?,'Litmas','ANEV','BERJALAN',?,'2026-12-29 09:00:00','2026-12-29 09:00:00')`,
    kid, regAsal, ked, lit, pk.id);
  const tugas = ins(`INSERT INTO tugas_pk
    (pk_id,klien_id,registrasi_id,kedudukan_id,litmas_id,alur_id,jenis_tugas,status,tgl_dibuat,created_at)
    VALUES (?,?,?,?,?,?,'Laksanakan Litmas PB','DIPROSES','2026-12-29 09:00:00','2026-12-29 09:00:00')`,
    pk.id, kid, regAsal, ked, lit, alurLit);
  // Baris Alur Kasus screenshot: nama penjamin, PK kosong,
  // tahap Registrasi, registrasi duplikat 29 Des.
  const alurReg = ins(`INSERT INTO alur_kasus
    (klien_id,registrasi_id,jenis_usulan,tahap,status,created_at,updated_at)
    VALUES (?,?,'Litmas','REGISTRASI','BERJALAN','2026-12-29 09:00:00','2026-12-29 09:00:00')`,
    kidPenjamin, regDuplikat);
  db.prepare(`INSERT INTO alur_event (alur_id,jenis,judul,created_at)
    VALUES (?,'REGISTRASI','Registrasi','2026-12-29 09:00:00')`).run(alurReg);
  // Bukti + draft + anev 29 Des (fakta Detail Tugas).
  db.prepare(`INSERT INTO dokumen (klien_id,litmas_id,jenis,nama_asli,nama_file,created_at)
    VALUES (?,?,'Foto Kunjungan Klien','foto.jpg','foto.jpg','2026-12-29 10:00:00')`).run(kid, lit);
  db.prepare(`INSERT INTO dokumen (klien_id,litmas_id,jenis,nama_asli,nama_file,created_at)
    VALUES (?,?,'Laporan Litmas Draft','draft.docx','draft.docx','2026-12-29 11:00:00')`).run(kid, lit);
  const pemeriksa = db.prepare(
    "SELECT id FROM users WHERE peran='PK' AND id<>? ORDER BY id LIMIT 1").get(pk.id);
  db.prepare(`INSERT INTO anev_penugasan
    (litmas_id,pemeriksa_id,status,tgl_ditugaskan,diterima_pada)
    VALUES (?,?,'DITUGASKAN','2026-12-29','2026-12-29 12:00:00')`)
    .run(lit, pemeriksa.id);
  // Data lama: Litmas historis pasif 2024 tanpa tugas/bukti.
  const kidLama = ins(`INSERT INTO klien (no_registrasi,nama,kategori,jenis_program,status)
    VALUES ('0002/DW/I/2024','Klien Lama Uji464','Dewasa','PB','Selesai')`);
  const litLama = ins(`INSERT INTO litmas
    (klien_id,no_permintaan,pemohon,tgl_permintaan,deadline,status,jenis_litmas,created_at)
    VALUES (?,'2/Lit.PB/02/I/2024','Lapas Lama','2024-01-02','2024-01-12','Selesai','PB','2024-01-02 09:00:00')`,
    kidLama);
  const alurLama = ins(`INSERT INTO alur_kasus
    (klien_id,litmas_id,jenis_usulan,tahap,status,created_at,updated_at)
    VALUES (?,?,'Litmas','ANEV','BERJALAN','2024-01-02 09:00:00','2024-01-02 09:00:00')`,
    kidLama, litLama);
  db.close();

  const menuLitmas = await api(reg.cookie, 'GET', '/api/litmas?tahun=2026');
  const barisLit = (menuLitmas.json?.rows || menuLitmas.json || [])
    .find?.(x => Number(x.id) === lit);
  cek('menu Litmas tahap Anev PK penunjuk',
    barisLit && barisLit.progres_litmas_label === 'Anev'
    && Number(barisLit.pk_id) === Number(pk.id),
    JSON.stringify(barisLit || {}).slice(0, 300));

  const detail = await api(reg.cookie, 'GET', '/api/alur/' + alurReg);
  const d = detail.json || {};
  cek('Alur Kasus nama klien benar bukan penjamin',
    d.klien_nama === 'Klien Uji464', JSON.stringify(d).slice(0, 300));
  cek('Alur Kasus PK sama menu Litmas',
    Number(d.pk_id) === Number(pk.id) && d.pk_nama === pk.nama,
    JSON.stringify({ pk_id: d.pk_id, pk_nama: d.pk_nama }));
  cek('Alur Kasus tahap persis menu Litmas (Anev)',
    d.progres_litmas_label === 'Anev'
    && d.tahap_monitoring === 'ANEV'
    && d.tahap_monitoring_label === 'Anev',
    JSON.stringify({ l: d.progres_litmas_label, t: d.tahap_monitoring }));
  const cp = Object.fromEntries((d.checkpoint_tahap || [])
    .map(c => [c.kode, c.tanggal]));
  cek('checkpoint Alur = Detail Tugas (Reg 7 Des, lain 29 Des)',
    cp.registrasi === '2026-12-07'
    && cp.assign_penunjukan === '2026-12-29'
    && cp.bukti === '2026-12-29' && cp.draft === '2026-12-29'
    && cp.anev === '2026-12-29' && !cp.layak && !cp.tpp,
    JSON.stringify(cp));
  const tugasList = await api(pk.cookie, 'GET', '/api/tugas');
  const barisTugas = (tugasList.json?.rows || tugasList.json || [])
    .find?.(x => Number(x.id) === tugas);
  const cpTugas = Object.fromEntries(
    (barisTugas?.checkpoint_tahap || []).map(c => [c.kode, c.tanggal]));
  cek('checkpoint Detail Tugas sama persis Alur Kasus',
    JSON.stringify(cpTugas) === JSON.stringify(cp),
    JSON.stringify({ cpTugas, cp }));
  cek('timeline tanpa dobel/kode mentah',
    Array.isArray(d.events)
    && new Set(d.events.map(e => String(e.created_at).slice(0, 10)
      + '|' + String(e.judul).toLowerCase())).size === d.events.length,
    JSON.stringify(d.events || []).slice(0, 300));

  const daftar = await api(reg.cookie, 'GET', '/api/alur?terdaftar=1');
  const barisAlur = (daftar.json?.rows || daftar.json || [])
    .filter(x => Number(x.litmas_id) === lit);
  cek('daftar Alur Kasus episode sama Anev nama benar',
    barisAlur.length >= 1
    && barisAlur.every(x => x.tahap_monitoring_label === 'Anev'
      && x.klien_nama === 'Klien Uji464'),
    JSON.stringify(barisAlur).slice(0, 300));

  const lama = await api(reg.cookie, 'GET', '/api/alur/' + alurLama);
  const cpLama = Object.fromEntries(
    (lama.json?.checkpoint_tahap || []).map(c => [c.kode, c.tanggal]));
  cek('data lama apa adanya, checkpoint tidak dikarang',
    lama.json?.progres_litmas_label === 'Alur Selesai'
    && !cpLama.bukti && !cpLama.draft && !cpLama.anev
    && !cpLama.srikandi,
    JSON.stringify({ l: lama.json?.progres_litmas_label, cpLama }));
} catch (e) {
  cek('integrasi sandbox', false, e.message + '\n' + log.slice(-800));
} finally {
  anak.kill('SIGTERM'); await tidur(500);
  if (anak.exitCode === null) anak.kill('SIGKILL');
}
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
