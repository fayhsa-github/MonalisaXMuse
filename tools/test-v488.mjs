// v4.88 — urutan nomor surat per kode klasifikasi lengkap
// (Fayhsa 31 Des 2026 10:34 WIB): PK.07.01 urutnya sendiri,
// SA.02.03 sendiri, berlaku semua klasifikasi, kedua buku
// (Surat Keluar + Surat Perintah). Kunci kode, bukan jenis_id:
// baris jenis duplikat/kode diubah/klasifikasi lama kosong
// tidak memecah urutan; nomor terbit ikut terbaca.
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
const require = createRequire(import.meta.url);
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n + (ok ? '' : ' ' + String(i).slice(0, 400))); };
const tidur = ms => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
cek('APP_VERSION v4.88', app.includes("APP_VERSION = 'v4.96'"));
cek('server urut berkunci kode klasifikasi, bukan jenis_id',
  server.includes("require('./lib/urut-nomor-klasifikasi-v488')")
  && server.includes('urutTerbesarKlasifikasiV488(rows, jenis.kode')
  && !server.includes('WHERE jenis_id=? AND tahun=?'));
cek('form kedua buku menjelaskan urut per kode + contoh Fayhsa',
  (app.match(/PK\.07\.01 sendiri dan SA\.02\.03 sendiri/g) || []).length === 2
  && app.includes('id="skUrutHint"') && app.includes('id="spUrutHint"')
  && app.includes('persuratanHintUrutV488'));

const lib = require('../lib/urut-nomor-klasifikasi-v488.js');
cek('kode 3 tingkat + 2 tingkat sah, bentuk lain ditolak',
  lib.kodeKlasifikasiSahV488('PK.07.01')
  && lib.kodeKlasifikasiSahV488('sa.02.03')
  && lib.kodeKlasifikasiSahV488('KS.03')
  && !lib.kodeKlasifikasiSahV488('PK.07.01.02')
  && !lib.kodeKlasifikasiSahV488('PK07'));
cek('baca kode+urut dari nomor terbit kedua buku',
  JSON.stringify(lib.kodeUrutDariNomorV488(
    'WP.10.PAS.8/T/PK.07.01/1212/2026'))
    === JSON.stringify({ kode: 'PK.07.01', urut: 1212 })
  && JSON.stringify(lib.kodeUrutDariNomorV488(
    'WP.10.PAS.8/SA.02.03/7'))
    === JSON.stringify({ kode: 'SA.02.03', urut: 7 }));
const barisUji = [
  { tahun: 2026, urut: 3, klasifikasi: 'PK.07.01',
    nomor: 'WP.10.PAS.8/T/PK.07.01/3/2026' },
  { tahun: 2026, urut: 1, klasifikasi: 'SA.02.03',
    nomor: 'WP.10.PAS.8/B/SA.02.03/1/2026' },
  { tahun: 2025, urut: 9, klasifikasi: 'PK.07.01',
    nomor: 'WP.10.PAS.8/T/PK.07.01/9/2025' },
  { tahun: 2026, urut: 10, klasifikasi: '',
    nomor: 'WP.10.PAS.8/R/PK.07.01/10/2026' },
];
cek('urut terbesar per kode + tahun, baris lama kosong terbaca',
  lib.urutTerbesarKlasifikasiV488(barisUji, 'PK.07.01', 2026, true) === 10
  && lib.urutTerbesarKlasifikasiV488(barisUji, 'SA.02.03', 2026, true) === 1
  && lib.urutTerbesarKlasifikasiV488(barisUji, 'PK.07.01', 2025, true) === 9
  && lib.urutTerbesarKlasifikasiV488(barisUji, 'PK.07.01', 2026, false) === 10
  && lib.urutTerbesarKlasifikasiV488(barisUji, 'KU.01.02', 2026, true) === 0);

const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v488-'));
for (const f of ['server.js', 'hari-libur-skb-2026-2027.json'])
  if (existsSync(f)) cpSync(f, path.join(dir, f));
for (const d of ['lib', 'db', 'public'])
  cpSync(d, path.join(dir, d), { recursive: true });
mkdirSync(path.join(dir, 'tools'), { recursive: true });
if (existsSync('tools/seed-ref-tindak-pidana.json'))
  cpSync('tools/seed-ref-tindak-pidana.json',
    path.join(dir, 'tools/seed-ref-tindak-pidana.json'));
mkdirSync(path.join(dir, 'data'), { recursive: true });
mkdirSync(path.join(dir, 'uploads'), { recursive: true });
symlinkSync(path.join(akar, 'node_modules'),
  path.join(dir, 'node_modules'));
const port = 34488 + Math.floor(Math.random() * 300);
const proc = spawn('node', ['server.js'], { cwd: dir,
  env: { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v488-sandbox' },
  stdio: ['ignore', 'pipe', 'pipe'] });
let log = '';
proc.stdout.on('data', d => log += d);
proc.stderr.on('data', d => log += d);
const base = `http://127.0.0.1:${port}`;
async function api(cookie, method, url, body) {
  const r = await fetch(base + url, { method,
    headers: { ...(cookie ? { Cookie: cookie } : {}),
      ...(body === undefined ? {}
        : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch {}
  return { ok: r.ok, status: r.status, json,
    cookie: (r.headers.getSetCookie ? r.headers.getSetCookie() : [])
      .map(c => String(c).split(';')[0]).join('; ') };
}
try {
  let hidup = false;
  for (let i = 0; i < 80 && !hidup; i++) {
    try { hidup = (await fetch(base + '/')).ok; } catch {}
    if (!hidup) await tidur(400);
  }
  cek('sandbox hidup', hidup, log.slice(-400));
  let login = await api(null, 'POST', '/api/login',
    { username: 'admin', password: 'admin123' });
  if (!login.ok) login = await api(null, 'POST', '/api/login',
    { username: 'admin', password: 'admin123X1' });
  if (login.ok && login.json.user
      && login.json.user.must_change_password) {
    await api(login.cookie, 'POST', '/api/change-password',
      { lama: 'admin123', baru: 'admin123X1' });
    login = await api(null, 'POST', '/api/login',
      { username: 'admin', password: 'admin123X1' });
  }
  cek('login Admin', login.ok, JSON.stringify(login.json));
  const cookie = login.cookie;
  const tahun = new Date().getFullYear();
  const tgl = tahun + '-06-15';

  const buku = await api(cookie, 'GET', '/api/surat-keluar');
  const jPk = buku.json.jenis.find(j => j.kode === 'PK.07.01');
  const jSa = buku.json.jenis.find(j => j.kode === 'SA.02.03');
  const jKs = buku.json.jenis.find(j => j.kode === 'KS.03');
  cek('klasifikasi PK.07.01 + SA.02.03 + KS.03 tersedia, urut awal 1',
    !!(jPk && jSa && jKs) && jPk.urut_berikutnya === 1
    && jSa.urut_berikutnya === 1, JSON.stringify([jPk, jSa, jKs]));

  const keluar = (jenis_id, extra = {}) => api(cookie, 'POST',
    '/api/surat-keluar', { jenis_id, tanggal_surat: tgl,
      perihal: 'Uji urut klasifikasi v488', ...extra });
  const pk1 = await keluar(jPk.id);
  const pk2 = await keluar(jPk.id, { tingkat_keamanan: 'SR' });
  const sa1 = await keluar(jSa.id);
  const sa2 = await keluar(jSa.id);
  const pk3 = await keluar(jPk.id);
  cek('Surat Keluar: PK.07.01 urut 1,2,3 sendiri',
    pk1.json.nomor === `WP.10.PAS.8/T/PK.07.01/1/${tahun}`
    && pk2.json.nomor === `WP.10.PAS.8/SR/PK.07.01/2/${tahun}`
    && pk3.json.nomor === `WP.10.PAS.8/T/PK.07.01/3/${tahun}`,
    JSON.stringify([pk1.json, pk2.json, pk3.json]));
  cek('Surat Keluar: SA.02.03 urut 1,2 sendiri (tidak ikut PK)',
    sa1.json.nomor === `WP.10.PAS.8/B/SA.02.03/1/${tahun}`
    && sa2.json.nomor === `WP.10.PAS.8/B/SA.02.03/2/${tahun}`,
    JSON.stringify([sa1.json, sa2.json]));
  const ks1 = await keluar(jKs.id);
  cek('kode 2 tingkat KS.03 urutnya sendiri mulai 1',
    ks1.json.nomor === `WP.10.PAS.8/B/KS.03/1/${tahun}`,
    JSON.stringify(ks1.json));
  const pkTahunLalu = await keluar(jPk.id,
    { tanggal_surat: (tahun - 1) + '-06-15' });
  cek('tahun berbeda urutan PK.07.01 mulai sendiri',
    pkTahunLalu.json.nomor
      === `WP.10.PAS.8/T/PK.07.01/1/${tahun - 1}`,
    JSON.stringify(pkTahunLalu.json));

  // Data lama: baris klasifikasi kosong bernomor PK.07.01/10
  // (jenis_id menunjuk klasifikasi lain) + SA huruf kecil urut 5.
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  const adminId = db.prepare(
    "SELECT id FROM users WHERE username='admin'").get().id;
  db.prepare(`INSERT INTO buku_surat_keluar
    (tahun, urut, nomor, jenis_id, jenis_nama, klasifikasi,
     tanggal_surat, perihal, pic_id, pic_nama, sumber,
     dicatat_oleh, tingkat_keamanan)
    VALUES (?,?,?,?,?,?,?,?,?,?,'OPERATOR',?,'R')`)
    .run(tahun, 10, `WP.10.PAS.8/R/PK.07.01/10/${tahun}`, jSa.id,
      'Lama', '', tgl, 'Baris lama uji', adminId, 'Admin', adminId);
  db.prepare(`INSERT INTO buku_surat_keluar
    (tahun, urut, nomor, jenis_id, jenis_nama, klasifikasi,
     tanggal_surat, perihal, pic_id, pic_nama, sumber,
     dicatat_oleh, tingkat_keamanan)
    VALUES (?,?,?,?,?,?,?,?,?,?,'OPERATOR',?,'B')`)
    .run(tahun, 5, `WP.10.PAS.8/B/SA.02.03/5/${tahun}`, jPk.id,
      'Lama', 'sa.02.03', tgl, 'Baris lama uji', adminId,
      'Admin', adminId);
  db.close();
  const pkSesudahLama = await keluar(jPk.id);
  const saSesudahLama = await keluar(jSa.id);
  cek('baris lama tidak memecah urutan: PK lanjut 11, SA lanjut 6',
    pkSesudahLama.json.nomor === `WP.10.PAS.8/T/PK.07.01/11/${tahun}`
    && saSesudahLama.json.nomor === `WP.10.PAS.8/B/SA.02.03/6/${tahun}`,
    JSON.stringify([pkSesudahLama.json, saSesudahLama.json]));

  const batal = await api(cookie, 'POST',
    `/api/surat-keluar/${saSesudahLama.json.catatan.id}/batal`,
    { alasan: 'Uji batal v488' });
  const saSesudahBatal = await keluar(jSa.id);
  cek('nomor batal tidak dipakai ulang: SA lanjut 7',
    batal.ok && saSesudahBatal.json.nomor
      === `WP.10.PAS.8/B/SA.02.03/7/${tahun}`,
    JSON.stringify(saSesudahBatal.json));

  const buku2 = await api(cookie, 'GET', '/api/surat-keluar');
  const pkDaftar = buku2.json.jenis.find(j => j.kode === 'PK.07.01');
  const saDaftar = buku2.json.jenis.find(j => j.kode === 'SA.02.03');
  cek('daftar klasifikasi urut berikutnya per kode (PK 12, SA 8)',
    pkDaftar.urut_berikutnya === 12 && saDaftar.urut_berikutnya === 8,
    JSON.stringify([pkDaftar, saDaftar]));

  // Surat Perintah: buku terpisah, tanpa tahun, per kode juga.
  const perintahBuku = await api(cookie, 'GET', '/api/surat-perintah');
  const pPk = perintahBuku.json.jenis.find(j => j.kode === 'PK.07.01');
  const pSa = perintahBuku.json.jenis.find(j => j.kode === 'SA.02.03');
  const perintah = (jenis_id) => api(cookie, 'POST',
    '/api/surat-perintah', { jenis_id, tanggal_surat: tgl,
      perihal: 'Uji urut perintah v488',
      deskripsi: 'Kegiatan uji', tanggal_pelaksanaan: tgl,
      tempat: 'Ruang uji' });
  const spPk1 = await perintah(pPk.id);
  const spSa1 = await perintah(pSa.id);
  const spPk2 = await perintah(pPk.id);
  cek('Surat Perintah: PK.07.01 1,2 dan SA.02.03 1 sendiri',
    spPk1.json.nomor === 'WP.10.PAS.8/PK.07.01/1'
    && spSa1.json.nomor === 'WP.10.PAS.8/SA.02.03/1'
    && spPk2.json.nomor === 'WP.10.PAS.8/PK.07.01/2',
    JSON.stringify([spPk1.json, spSa1.json, spPk2.json]));

  const tambah2 = await api(cookie, 'POST', '/api/jenis-surat',
    { buku: 'KELUAR', nama: 'Klasifikasi Uji Dua Tingkat',
      kode: 'ZZ.01', ber_tahun: 1 });
  const tambahSalah = await api(cookie, 'POST', '/api/jenis-surat',
    { buku: 'KELUAR', nama: 'Klasifikasi Uji Salah',
      kode: 'ZZ.01.02.03', ber_tahun: 1 });
  cek('tambah klasifikasi 2 tingkat sah, 4 tingkat ditolak',
    tambah2.ok && tambahSalah.status === 400,
    JSON.stringify([tambah2.json, tambahSalah.json]));
} finally { proc.kill(); }

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
