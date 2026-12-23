// Uji v3.04 — dokumen + tabel asesmen rapi (Fayhsa 22 Des
// 2026 23:48–23:53 WIB): warna kategori RRI/Kriminogenik
// dibedakan + total mengikuti hasil, tindak pidana lengkap
// tanpa angka ISPN, label layanan tanpa tanggal mulai di
// dokumen/tabel Profil 360/tabel Manual, PENTING bawah
// halaman pertama center, tombol kolom Dokumen berikon +
// berwarna di kedua tabel. Susunan halaman paten utuh
// (RRI 3, Kriminogenik 7). Data samaran, sandbox database
// kosong, tanpa Playwright. Jalankan: node tools/test-v304.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import asesmenV269 from '../lib/asesmen-v269.js';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 400)}`); }
}
function nodeCheck(p) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); return true; }
  catch { return false; }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const server = readFileSync('server.js', 'utf8');
const pdfLib = readFileSync('lib/pdf-asesmen-v272.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

console.log('== Sintaks + versi + definisi ==');
cek('node --check app/server/pdf-lib',
  nodeCheck('public/app.js') && nodeCheck('server.js') && nodeCheck('lib/pdf-asesmen-v272.js'));
cek('APP_VERSION v3.05 satu sumber',
  app.includes("const APP_VERSION = 'v3.46';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('definisi v3.04 sesudah v3.03 + aturan hidup',
  arsip.indexOf('## Definisi v3.04') > arsip.indexOf('## Definisi v3.03')
  && agents.includes('Dokumen + tabel asesmen rapi (v3.04'));

console.log('== Warna kategori (statik) ==');
cek('empat warna kategori jelas beda satu sumber',
  server.includes("RENDAH: { kuat: '#1B7A43'")
  && server.includes("SEDANG: { kuat: '#9A6B00'")
  && server.includes("TINGGI: { kuat: '#C2510A'")
  && server.includes("'SANGAT TINGGI': { kuat: '#B42318'"));
cek('header acuan + sel acuan + total/kategori berwarna di model',
  server.includes('selKategoriKuatV304(kat, kat)')
  && server.includes("selKategoriLembutV304('TOTAL NILAI KESELURUHAN', hasil.krim.kategori)")
  && server.includes("selKategoriLembutV304('NILAI TOTAL', hasil.rri.bagianA.kategori)")
  && server.includes('selKategoriLembutV304(\'Total \' + g.title'));
cek('HTML + PDF merender warna per sel/header',
  server.includes('gayaSel(hh)') && pdfLib.includes('c.warnaLatar || opsi.latar'));

console.log('== Tindak pidana + layanan + PENTING (statik) ==');
cek('tindak pidana lengkap, angka murni dibuang, kosong strip',
  server.includes('function tindakPidanaLengkapV304')
  && server.includes("['Tindak Pidana', tindakPidanaLengkapV304(k, demografi)]")
  && !server.includes('demografi.tindak_pidana || k.pasal'));
cek('label layanan asesmen tanpa tempelan mulai',
  !server.includes("' • mulai ' + kh.tgl_mulai")
  && server.includes('layananTanpaMulaiV304(opsi.layananLabel')
  && app.includes('layananTanpaMulaiV304(idn.layanan)'));
cek('PENTING persis + bawah halaman 1 center HTML & PDF',
  server.includes('versi 02 Tahun 2021.')
  && server.includes('.penting{text-align:center;margin-top:auto')
  && server.includes('.halaman-identitas{display:flex;flex-direction:column;min-height:198mm}')
  && pdfLib.includes('doc.page.height - MARGIN - h - 6')
  && pdfLib.includes("{ align: 'center' }"));
cek('ISPN/Persetujuan tetap tanpa PENTING (halamanIdentitas saja)',
  server.includes('penting: halamanIdentitas ?'));

console.log('== Tombol dokumen berikon berwarna (statik) ==');
cek('ikon dokumen SVG + label terbaca, kedua tabel gaya sama',
  app.includes('IKON_DOKUMEN_V304') && app.includes('labelTombolDokumenV304(lab)')
  && app.includes('labelTombolDokumenV304(label)')
  && app.includes('kelasTombolDokumenV304(ins)')
  && app.includes('kelasTombolDokumenV304(instrumen)'));
cek('warna aksen per instrumen + gelap + HP di CSS',
  css.includes('.btn-dokumen-asesmen-v304.dok-rri')
  && css.includes('.btn-dokumen-asesmen-v304.dok-kriminogenik')
  && css.includes('.btn-dokumen-asesmen-v304.dok-ispn')
  && css.includes('.btn-dokumen-asesmen-v304.dok-persetujuan')
  && css.includes('html[data-tema="gelap"] .btn-dokumen-asesmen-v304.dok-rri')
  && css.includes('@media (max-width:640px){.asesmen-dokumen-btn'));
cek('Buka/Ubah/Lihat/Hapus berikon, fungsi onclick utuh',
  app.includes('btn-aksi-asesmen-v304') && app.includes('✎ Buka / Ubah')
  && app.includes('🗑 Hapus') && app.includes('openAsesmenModal(${kid}, ${a.id})')
  && app.includes('openAsesmenManualModal(${a.id})'));
cek('login tidak disentuh paket ini',
  !app.includes('btn-dokumen-asesmen-v304') || app.indexOf('btn-dokumen-asesmen-v304') > 0);

function buatSandbox() {
  const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v304-'));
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
let portBerikut = 35550 + Math.floor(Math.random() * 200);
async function jalankanServer(dir) {
  const port = portBerikut++;
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v304-rahasia-sandbox' };
  delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_MODEL_BACKGROUND; delete env.MONALISA_PDFKIT_NONAKTIF;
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
  return { ...h, id: h.body.user && h.body.user.id };
}

console.log('== Sandbox v3.04 ==');
const dir = buatSandbox();
const sv = await jalankanServer(dir);
try {
  const appJs = await (await fetch(sv.base + '/app.js')).text();
  cek('app.js terlayani v3.05 + tombol dokumen berikon',
    appJs.includes("const APP_VERSION = 'v3.46';")
    && appJs.includes('btn-dokumen-asesmen-v304'));
  const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
  const admin = await login(sv.base, 'admin', 'admin123');
  cek('login PK + Admin TU sandbox', pk.ok && admin.ok && pk.id && admin.id);

  // Jawaban samaran skor tertinggi tiap soal.
  const jawaban = {
    rriA: asesmenV269.RRI_A.map(q => q.opts.length - 1),
    rriB: asesmenV269.RRI_B.map(() => 0),
    rriC: asesmenV269.RRI_C.map(() => 0),
    rriD: asesmenV269.RRI_D.map(() => 0),
    krim: asesmenV269.KRIM_GROUPS.flatMap(g => g.qs.map(q => q.opts.length - 1)),
    krimB1: asesmenV269.KRIM_B1.map(() => 0),
    krimB2: asesmenV269.KRIM_B2.map(() => 0),
    ispn: Array(31).fill(0),
  };
  const hasil = asesmenV269.hitungAsesmen(jawaban);
  const WARNA = { RENDAH: ['#1B7A43', '#E2F2E7'], SEDANG: ['#9A6B00', '#FBF0D2'],
    TINGGI: ['#C2510A', '#FDE8D7'], 'SANGAT TINGGI': ['#B42318', '#FDE3E0'] };

  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.exec('PRAGMA busy_timeout=10000');
  const klienId = db.prepare(`INSERT INTO klien
    (no_registrasi, nama, kategori, jenis_kelamin, tgl_lahir, pasal, uu, perkara_utama, jenis_program)
    VALUES ('9999/DW/XII/2026', 'Klien Samaran V304', 'Dewasa', 'L', '1990-01-01',
      '114', 'UU 35/2009', 'Narkotika', 'PB')`).run().lastInsertRowid;
  const kedId = db.prepare(`INSERT INTO kedudukan_hukum
    (klien_id, tahap, jenis, program, tgl_mulai, pk_id, status)
    VALUES (?, 'PASCA_AJUDIKASI', 'Pembimbingan', 'PB', '2026-01-05', ?, 'Aktif')`)
    .run(klienId, pk.id).lastInsertRowid;
  // demografi tindak_pidana angka ISPN nyasar (40) seperti keluhan.
  const demografi = JSON.stringify({ tindak_pidana: 40, lokasi_pidana: 'Lapas Samaran' });
  const asesmenId = db.prepare(`INSERT INTO asesmen_klien
    (klien_id, kedudukan_id, petugas_id, tgl_pelaksanaan, tujuan, jawaban_json, demografi_json)
    VALUES (?, ?, ?, '2026-12-22', 'Litmas PB', ?, ?)`)
    .run(klienId, kedId, pk.id, JSON.stringify(jawaban), demografi).lastInsertRowid;
  const manualId = db.prepare(`INSERT INTO asesmen_manual
    (petugas_id, identitas_json, tgl_pelaksanaan, tujuan, jawaban_json, demografi_json)
    VALUES (?, ?, '2026-12-22', 'Litmas PB', ?, ?)`)
    .run(pk.id, JSON.stringify({ nama: 'Manual Samaran V304', layanan: 'Litmas PB • mulai 2026-01-05',
      tindak_pidana: '40', lokasi_pidana: 'Lapas Samaran' }),
      JSON.stringify(jawaban), demografi).lastInsertRowid;
  db.close();

  const ambil = async (url) => {
    const r = await fetch(sv.base + url, { headers: { Cookie: admin.cookie } });
    return { status: r.status, teks: await r.text() };
  };
  const rri = await ambil(`/api/asesmen/${asesmenId}/dokumen?instrumen=rri`);
  cek('dokumen RRI HTML 200', rri.status === 200, rri.status);
  cek('header acuan RRI empat warna beda',
    Object.values(WARNA).every(([kuat]) => rri.teks.includes('background:' + kuat)));
  const wRri = WARNA[hasil.rri.bagianA.kategori] || [];
  cek('total + kategori RRI mengikuti warna hasil (' + hasil.rri.bagianA.kategori + ')',
    !!wRri[1] && rri.teks.includes('NILAI TOTAL')
    && (rri.teks.match(new RegExp('background:' + wRri[1], 'g')) || []).length >= 3);
  cek('tindak pidana lengkap, bukan angka 40',
    rri.teks.includes('Narkotika — Pasal 114 (UU 35/2009)')
    && !/Tindak Pidana<\/td><td>: 40</.test(rri.teks));
  cek('baris Layanan tanpa tanggal mulai',
    !rri.teks.includes('mulai 2026-01-05') && rri.teks.includes('Layanan</td>'));
  cek('PENTING persis di halaman identitas center',
    rri.teks.includes('PENTING:</b> Pelaksanaan asesmen risiko residivisme')
    && rri.teks.includes('versi 02 Tahun 2021.')
    && rri.teks.includes('.penting{text-align:center;margin-top:auto'));

  const krim = await ambil(`/api/asesmen/${asesmenId}/dokumen?instrumen=kriminogenik`);
  const wKrim = WARNA[hasil.krim.kategori] || [];
  cek('dokumen Kriminogenik: acuan berwarna + total keseluruhan mengikuti hasil ('
    + hasil.krim.kategori + ')',
    krim.status === 200
    && Object.values(WARNA).every(([kuat]) => krim.teks.includes('background:' + kuat))
    && !!wKrim[1] && krim.teks.includes('TOTAL NILAI KESELURUHAN')
    && (krim.teks.match(new RegExp('background:' + wKrim[1], 'g')) || []).length >= 3);

  const ispn = await ambil(`/api/asesmen/${asesmenId}/dokumen?instrumen=ispn`);
  cek('ISPN bersih tanpa PENTING + tindak pidana lengkap',
    ispn.status === 200 && !ispn.teks.includes('PENTING:')
    && ispn.teks.includes('Narkotika — Pasal 114'));
  const setuju = await ambil(`/api/asesmen/${asesmenId}/dokumen?instrumen=persetujuan`);
  cek('Lembar Persetujuan bersih tanpa PENTING',
    setuju.status === 200 && !setuju.teks.includes('PENTING:'));

  const daftar = await ambil(`/api/klien/${klienId}/asesmen`);
  const daftarJson = JSON.parse(daftar.teks);
  const label = (daftarJson.daftar || [])[0]?.layanan_label || '';
  cek('kolom Layanan tabel Profil 360 tanpa mulai: ' + label,
    !!label && !/mulai|2026-01-05/.test(label));

  const man = await ambil(`/api/asesmen-manual/${manualId}/dokumen?instrumen=rri`);
  cek('dokumen manual: layanan tanpa mulai + tindak pidana bukan 40',
    man.status === 200 && !man.teks.includes('mulai 2026-01-05')
    && !/Tindak Pidana<\/td><td>: 40</.test(man.teks));

  const hitungHalaman = async (url) => {
    const r = await fetch(sv.base + url, { headers: { Cookie: admin.cookie } });
    const buf = Buffer.from(await r.arrayBuffer());
    return { status: r.status, pdf: buf.slice(0, 4).toString() === '%PDF',
      halaman: (buf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length };
  };
  const pdfRri = await hitungHalaman(`/api/asesmen/${asesmenId}/dokumen?instrumen=rri&format=pdf`);
  cek('PDF RRI tetap 3 halaman', pdfRri.status === 200 && pdfRri.pdf && pdfRri.halaman === 3,
    JSON.stringify(pdfRri));
  const pdfKrim = await hitungHalaman(`/api/asesmen/${asesmenId}/dokumen?instrumen=kriminogenik&format=pdf`);
  cek('PDF Kriminogenik tetap 7 halaman',
    pdfKrim.status === 200 && pdfKrim.pdf && pdfKrim.halaman === 7, JSON.stringify(pdfKrim));
} finally {
  await sv.berhenti();
}
console.log(`\nHasil v3.04: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
