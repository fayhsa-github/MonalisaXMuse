// v4.67 — asesmen mandatori semua per instrumen (Fayhsa
// 29 Des 2026): simpan/finalisasi RRI/Kriminogenik/ISPN
// sendiri-sendiri jangan sekaligus, belum lengkap ditolak
// menyebut isian yang kurang (UI + server), finalisasi
// menyimpan isian terbaru dulu atomik, isi dokumen/PDF
// sesuai form, ttd PK kanan bawah. Paritas Asesmen Manual.
// Data generik contoh di sandbox, data live tidak diubah.
import { readFileSync, mkdtempSync, cpSync, mkdirSync,
  symlinkSync, existsSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const lib467 = require('../lib/asesmen-mandatori-v467.js');
const lib269 = require('../lib/asesmen-v269.js');
const pdf467 = require('../lib/pdf-asesmen-v272.js');
const pdfParse = require('pdf-parse');
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama
    + (ok ? '' : ' ' + String(info).slice(0, 500))); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
for (const f of ['public/app.js', 'server.js',
  'lib/asesmen-mandatori-v467.js', 'lib/pdf-asesmen-v272.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.67', app.includes("APP_VERSION = 'v4.94'"));

// --- Data generik lengkap ---
const jawabanLengkap = {
  rriA: [1, 1, 1, 0, 1, 0, 1, 0, 2, 1],
  rriB: [1, 0, 1, 0], rriC: [0, 1, 0], rriD: [1, 0, 0],
  krim: Array.from({ length: 30 }, (_, i) => i % 2),
  krimB1: [1, 0, 1, 0, 1, 0, 1, 0, 1],
  krimB2: [0, 1, 0, 1, 0, 1, 0, 1, 0],
  ispn: Array.from({ length: 31 }, (_, i) => i % 2),
  ispnTp: ['Pencurian', null, null, null],
  lamaPidanaBulan: 24, sisaPidanaBulan: 6,
};
const demografiLengkap = {
  tindak_pidana: 'Pasal Contoh 467', lokasi_pidana: 'Lapas Contoh 467',
  domisili_keluarga: 'Domisili Contoh467',
  status_pernikahan: 'Menikah Contoh467',
  kelompok_etnis: 'Kelompok Contoh467', jumlah_residivisme: '1',
  kunjungan_keluarga: '2', kunjungan_non_keluarga: '1',
  pelanggaran_tata_tertib: 'Tidak ada Contoh467',
  program_kepribadian: 'Program Contoh467',
  pelatihan_kemandirian: 'Pelatihan Contoh467',
  keahlian: 'Keahlian Contoh467', penyakit: 'Tidak ada Contoh467',
  catatan_dimensi: ['Catatan Keamanan467', 'Catatan Keselamatan467',
    'Catatan Stabilitas467', 'Catatan Kemasyarakatan467'],
};
const hasilContoh = lib269.hitungAsesmen(jawabanLengkap);

// --- Unit lib mandatori ---
cek('kosong: RRI 20, Kriminogenik 48, ISPN 51 isian kurang',
  lib467.isianKurangInstrumenV467('RRI', {}, {}).length === 20
  && lib467.isianKurangInstrumenV467('KRIMINOGENIK', {}, {}).length === 48
  && lib467.isianKurangInstrumenV467('ISPN', {}, {}).length === 51,
  JSON.stringify([
    lib467.isianKurangInstrumenV467('RRI', {}, {}).length,
    lib467.isianKurangInstrumenV467('KRIMINOGENIK', {}, {}).length,
    lib467.isianKurangInstrumenV467('ISPN', {}, {}).length]));
cek('lengkap: tiga instrumen nol kurang',
  ['RRI', 'KRIMINOGENIK', 'ISPN'].every(ins =>
    lib467.isianKurangInstrumenV467(ins, jawabanLengkap,
      demografiLengkap).length === 0));
const kurangSatu = lib467.isianKurangInstrumenV467('ISPN',
  { ...jawabanLengkap, ispnTp: ['Bukan Dari Daftar467'] },
  { ...demografiLengkap, penyakit: '  ' });
cek('label manusiawi, bukan nama field mentah',
  kurangSatu.length === 2
  && kurangSatu.some(k => k.label.includes('Tindak pidana 1 ISPN'))
  && kurangSatu.some(k => k.label.startsWith('Penyakit'))
  && !lib467.pesanKurangV467('ISPN', kurangSatu, 'disimpan')
    .includes('ispnTp0'));
cek('identitas manual kosong 13 kurang, lengkap nol',
  lib467.isianKurangIdentitasManualV467({}, {}).length === 13
  && lib467.isianKurangIdentitasManualV467(
    { nama: 'A', no_registrasi: '1', tempat_lahir: 'Jakarta',
      tgl_lahir: '1990-01-01', jenis_kelamin: 'L',
      pendidikan_terakhir: 'SMA', pekerjaan: 'Buruh',
      tindak_pidana: 'Pasal', lokasi_pidana: 'Lapas',
      layanan: 'Litmas PB' },
    { tgl_pelaksanaan: '2026-12-30', tujuan: 'Litmas',
      lokasi: 'Bapas' }).length === 0);
cek('UI wajib *: soal/demografi/identitas + sorot kosong + per instrumen',
  app.includes('data-asesmen-kunci')
  && app.includes('asesmenKurangFormV467')
  && app.includes('asesmenTandaiKurangV467')
  && app.includes("submitAsesmen('${ins}')")
  && app.includes("finalisasiAsesmenV427('${ins}')")
  && !app.includes('>Simpan Asesmen Manual</button>')
  && css.includes('asesmen-q-kurang-v467'));
cek('server gerbang mandatori + final simpan-dulu + manual status',
  server.includes('asesmenMandatoriV467.isianKurangInstrumenV467')
  && server.includes('tersimpan_sebelum_final')
  && server.includes('asesmen_manual_instrumen_status')
  && server.includes("'/api/asesmen-manual/:id/finalisasi'"));
cek('ttd PK kanan bawah HTML + PDF',
  server.includes('ttd-pk-kanan-v467')
  && server.includes('.ttd-pk-kanan-v467{margin-left:auto}')
  && readFileSync('lib/pdf-asesmen-v272.js', 'utf8')
    .includes('ttd PK (nama + spesimen) di kanan bawah'));

// PDF unit: nama PK di separuh kanan halaman.
{
  const buf = await pdf467.buatPdfAsesmenV272({ kop: {},
    tanpaRahasia: true, bagian: [{ t: 'ttd',
      kiriLabel: 'Petugas Asesmen', petugasNama: 'PK Contoh Kanan467',
      petugasNip: null, spesimen: null, tanpaKlien: true,
      klienNama: '', ttdKlien: null }] });
  let itemPk = null;
  await pdfParse(new Uint8Array(buf), { version: 'v2.0.550',
    pagerender: async (p) => {
      const tc = await p.getTextContent();
      itemPk = tc.items.find(i => i.str.includes('PK Contoh Kanan467'));
      return '';
    } });
  cek('PDF nama PK di kanan bawah (x separuh kanan A4)',
    !!itemPk && itemPk.transform[4] > 297,
    JSON.stringify(itemPk && itemPk.transform));
}

// --- Sandbox integrasi ---
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v467-'));
for (const f of ['server.js', 'hari-libur-skb-2026-2027.json'])
  cpSync(path.join(akar, f), path.join(dir, f));
for (const dd of ['lib', 'db', 'public'])
  cpSync(path.join(akar, dd), path.join(dir, dd), { recursive: true });
mkdirSync(path.join(dir, 'tools'), { recursive: true });
if (existsSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json')))
  cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'),
    path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
mkdirSync(path.join(dir, 'data'), { recursive: true });
mkdirSync(path.join(dir, 'uploads'), { recursive: true });
symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
async function jalankan() {
  const port = 33467 + Math.floor(Math.random() * 300);
  const env = { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v467-rahasia-sandbox' };
  delete env.FONNTE_TOKEN; delete env.MONALISA_CONFIG_INSTANSI;
  delete env.MONALISA_MODE_SIMULASI;
  const anak = spawn('node', ['server.js'],
    { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let keluar = '';
  anak.stdout.on('data', x => { keluar += x; });
  anak.stderr.on('data', x => { keluar += x; });
  const base = `http://localhost:${port}`;
  for (let i = 0; i < 160; i++) {
    if (anak.exitCode !== null)
      throw new Error('server uji mati:\n' + keluar.slice(-2000));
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
    return { ok: r.ok,
      cookie: (r.headers.getSetCookie ? r.headers.getSetCookie() : [])
        .map(c => String(c).split(';')[0]).join('; ')
        || (r.headers.get('set-cookie') || '').split(';')[0],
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
    headers: { Cookie: cookie,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const teks = await r.text();
  let json = null; try { json = JSON.parse(teks); } catch (e) {}
  return { ok: r.ok, status: r.status, json, teks,
    buf: Buffer.from(teks, 'latin1') };
}
async function apiPdf(base, cookie, url) {
  const r = await fetch(base + url, { headers: { Cookie: cookie } });
  return { ok: r.ok, status: r.status,
    buf: Buffer.from(await r.arrayBuffer()) };
}

const sv = await jalankan();
try {
  const pk = await login(sv.base, 'fayhsa', 'fayhsa123');
  cek('login PK sandbox', pk.ok);
  const db = new DatabaseSync(path.join(dir, 'data', 'monalisa.db'));
  db.exec('PRAGMA busy_timeout=10000');
  const tanamKlien = (nama, noreg) => {
    const kid = Number(db.prepare(`INSERT INTO klien
      (nama,kategori,jenis_kelamin,tgl_lahir,tempat_lahir,alamat,
       no_registrasi,jenis_program,pk_id,pasal,asal,
       pendidikan_terakhir,pekerjaan)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(nama, 'Dewasa', 'L',
      '1990-05-01', 'Jakarta', 'Jl Contoh 467', noreg, 'PB', pk.id,
      'Pasal Contoh 467', 'Lapas Contoh 467', 'SMA Contoh467',
      'Pekerjaan Contoh467').lastInsertRowid);
    const kedId = Number(db.prepare(`INSERT INTO kedudukan_hukum
      (klien_id,tahap,jenis,program,tgl_mulai,status,pk_id)
      VALUES (?,?,?,?,?,?,?)`).run(kid, 'PASCA_AJUDIKASI', 'Litmas PB',
      'PB', '2026-12-29', 'Aktif', pk.id).lastInsertRowid);
    return { kid, kedId };
  };
  const { kid, kedId } = tanamKlien('Klien Contoh467', 'UJI467-1');
  const lama = tanamKlien('Klien Lama467', 'UJI467-2');
  const idLama = Number(db.prepare(`INSERT INTO asesmen_klien
    (klien_id,kedudukan_id,petugas_id,tgl_pelaksanaan,jawaban_json,
     demografi_json,hasil_json) VALUES (?,?,?,?,?,?,?)`)
    .run(lama.kid, lama.kedId, pk.id, '2026-12-01',
      JSON.stringify({ rriA: [1, null, null, null, null, null, null,
        null, null, null] }), '{}', '{}').lastInsertRowid);
  db.close();

  let x = await api(sv.base, pk.cookie, 'POST',
    `/api/klien/${kid}/asesmen`,
    { kedudukan_id: kedId, jawaban: jawabanLengkap,
      demografi: demografiLengkap });
  cek('simpan tanpa instrumen ditolak jangan sekaligus',
    x.status === 400 && x.json.error.includes('jangan sekaligus'), x.teks);
  x = await api(sv.base, pk.cookie, 'POST', `/api/klien/${kid}/asesmen`,
    { kedudukan_id: kedId, instrumen: 'RRI', jawaban: {}, demografi: {} });
  cek('simpan RRI kosong ditolak server menyebut 20 isian kurang',
    x.status === 400 && x.json.isian_kurang.length === 20
    && x.json.error.includes('RRI Bagian A nomor 1')
    && x.json.error.includes('RRI Bagian D nomor 3'), x.teks);
  x = await api(sv.base, pk.cookie, 'GET', `/api/klien/${kid}/asesmen`);
  cek('simpan ditolak tidak meninggalkan baris asesmen',
    x.ok && x.json.daftar.length === 0, x.teks);

  x = await api(sv.base, pk.cookie, 'POST', `/api/klien/${kid}/asesmen`,
    { kedudukan_id: kedId, instrumen: 'RRI',
      jawaban: jawabanLengkap, demografi: demografiLengkap });
  const id = x.json && x.json.asesmen && x.json.asesmen.id;
  cek('simpan RRI lengkap jalan, instrumen lain tidak ikut tersimpan',
    x.ok && id && !x.json.asesmen.jawaban.krim
    && !x.json.asesmen.jawaban.ispn
    && x.json.asesmen.hasil.rri.bagianA.total
      === hasilContoh.rri.bagianA.total
    && x.json.asesmen.risiko_detail.includes('RRI'), x.teks);

  const krimKurang = { ...jawabanLengkap,
    krimB2: [...jawabanLengkap.krimB2.slice(0, 8), null] };
  x = await api(sv.base, pk.cookie, 'PUT', `/api/asesmen/${id}`,
    { instrumen: 'KRIMINOGENIK', jawaban: krimKurang, demografi: {} });
  cek('simpan Kriminogenik kurang 1 ditolak menyebut B.2 nomor 9',
    x.status === 400 && x.json.isian_kurang.length === 1
    && x.json.error.includes('Bagian B.2 nomor 9'), x.teks);

  x = await api(sv.base, pk.cookie, 'POST',
    `/api/asesmen/${id}/finalisasi`,
    { instrumen: 'KRIMINOGENIK', jawaban: jawabanLengkap, demografi: {} });
  cek('finalisasi Kriminogenik tanpa simpan: isian terbaru tersimpan+terkunci saja',
    x.ok && x.json.tersimpan_sebelum_final
    && x.json.asesmen.instrumen_status.kriminogenik.final
    && !x.json.asesmen.instrumen_status.rri.final
    && !x.json.asesmen.final
    && JSON.stringify(x.json.asesmen.jawaban.krim)
      === JSON.stringify(jawabanLengkap.krim)
    && x.json.asesmen.hasil.krim.total === hasilContoh.krim.total, x.teks);
  x = await api(sv.base, pk.cookie, 'PUT', `/api/asesmen/${id}`,
    { instrumen: 'KRIMINOGENIK', jawaban: jawabanLengkap, demografi: {} });
  cek('ubah Kriminogenik final ditolak 409', x.status === 409, x.teks);

  const ispnKurangDemo = { ...demografiLengkap, penyakit: '',
    catatan_dimensi: ['Catatan Keamanan467', '',
      'Catatan Stabilitas467', 'Catatan Kemasyarakatan467'] };
  x = await api(sv.base, pk.cookie, 'POST',
    `/api/asesmen/${id}/finalisasi`,
    { instrumen: 'ISPN',
      jawaban: { ...jawabanLengkap,
        ispn: [...jawabanLengkap.ispn.slice(0, 30), null] },
      demografi: ispnKurangDemo });
  cek('finalisasi ISPN kurang ditolak menyebut yang kurang, tidak terkunci',
    x.status === 400 && x.json.isian_kurang.length === 3
    && x.json.error.includes('Penyakit')
    && x.json.error.includes('Catatan PK — Keselamatan'), x.teks);
  x = await api(sv.base, pk.cookie, 'GET', `/api/asesmen/${id}`);
  cek('sesudah finalisasi ditolak ISPN belum final + data lama utuh',
    x.ok && !x.json.asesmen.instrumen_status.ispn.final
    && !x.json.asesmen.jawaban.ispn, x.teks);

  const demoOtomatis = { ...demografiLengkap };
  delete demoOtomatis.tindak_pidana; delete demoOtomatis.lokasi_pidana;
  x = await api(sv.base, pk.cookie, 'PUT', `/api/asesmen/${id}`,
    { instrumen: 'ISPN', jawaban: jawabanLengkap,
      demografi: demoOtomatis });
  cek('simpan ISPN lengkap, tindak/lokasi otomatis dari registrasi',
    x.ok && x.json.asesmen.demografi.tindak_pidana === 'Pasal Contoh 467'
    && x.json.asesmen.demografi.lokasi_pidana === 'Lapas Contoh 467'
    && x.json.asesmen.hasil.ispn.rekomendasi
      === hasilContoh.ispn.rekomendasi, x.teks);
  x = await api(sv.base, pk.cookie, 'POST',
    `/api/asesmen/${id}/finalisasi`, { instrumen: 'ISPN' });
  cek('finalisasi ISPN data tersimpan lengkap jalan',
    x.ok && x.json.asesmen.instrumen_status.ispn.final
    && !x.json.asesmen.final, x.teks);
  const rriBaru = { ...jawabanLengkap,
    rriA: [0, ...jawabanLengkap.rriA.slice(1)] };
  x = await api(sv.base, pk.cookie, 'POST',
    `/api/asesmen/${id}/finalisasi`,
    { instrumen: 'RRI', jawaban: rriBaru, demografi: {} });
  cek('finalisasi RRI isian terbaru tersimpan, semua instrumen final',
    x.ok && x.json.asesmen.jawaban.rriA[0] === 0
    && x.json.asesmen.final
    && x.json.asesmen.hasil.rri.bagianA.total
      === hasilContoh.rri.bagianA.total - 3, x.teks);

  // Data lama belum lengkap: bisa dibuka, simpan/final wajib lengkap.
  x = await api(sv.base, pk.cookie, 'GET',
    `/api/klien/${lama.kid}/asesmen`);
  cek('data lama belum lengkap tetap bisa dibuka, tidak dihapus',
    x.ok && x.json.daftar.length === 1
    && x.json.daftar[0].id === idLama, x.teks);
  x = await api(sv.base, pk.cookie, 'POST',
    `/api/asesmen/${idLama}/finalisasi`, { instrumen: 'RRI' });
  cek('finalisasi data lama belum lengkap ditolak menyebut kurang',
    x.status === 400 && x.json.isian_kurang.length === 19, x.teks);
  x = await api(sv.base, pk.cookie, 'PUT', `/api/asesmen/${idLama}`,
    { instrumen: 'RRI', jawaban: jawabanLengkap, demografi: {} });
  cek('data lama dilengkapi lalu simpan RRI jalan',
    x.ok && x.json.asesmen.hasil.rri.bagianA.lengkap, x.teks);

  // --- Dokumen HTML sesuai form + ttd kanan ---
  const dokRri = await api(sv.base, pk.cookie, 'GET',
    `/api/asesmen/${id}/dokumen?instrumen=rri`);
  const cekRri = (dokRri.teks.match(/√/g) || []).length;
  cek('dokumen RRI centang sesuai jawaban (20) + total/kategori + ttd PK kanan',
    dokRri.ok && cekRri === 20
    && dokRri.teks.includes('TINGKAT RISIKO RESIDIVIS')
    && dokRri.teks.includes('ttd-pk-kanan-v467')
    && dokRri.teks.lastIndexOf('ttd-pk-kanan-v467')
      < dokRri.teks.lastIndexOf(pk.nama)
    && !dokRri.teks.includes('Narapidana/Klien Pemasyarakatan,'),
    'centang=' + cekRri);
  const dokKrim = await api(sv.base, pk.cookie, 'GET',
    `/api/asesmen/${id}/dokumen?instrumen=kriminogenik`);
  const cekKrim = (dokKrim.teks.match(/√/g) || []).length;
  cek('dokumen Kriminogenik centang sesuai jawaban (48) + total/kategori',
    dokKrim.ok && cekKrim === 48
    && dokKrim.teks.includes('TOTAL NILAI KESELURUHAN')
    && dokKrim.teks.includes(String(hasilContoh.krim.total))
    && dokKrim.teks.includes(hasilContoh.krim.kategori),
    'centang=' + cekKrim);
  const dokIspn = await api(sv.base, pk.cookie, 'GET',
    `/api/asesmen/${id}/dokumen?instrumen=ispn`);
  const cekIspn = (dokIspn.teks.match(/√/g) || []).length;
  cek('dokumen ISPN sesuai form: centang 31, demografi, lama/sisa, TP, catatan, rekomendasi',
    dokIspn.ok && cekIspn === 31
    && dokIspn.teks.includes('Domisili Contoh467')
    && dokIspn.teks.includes('Catatan Keselamatan467')
    && dokIspn.teks.includes('Pencurian')
    && dokIspn.teks.includes(hasilContoh.ispn.rekomendasi)
    && dokIspn.teks.includes('ttd-pk-kanan-v467'),
    'centang=' + cekIspn);
  const dokConsent = await api(sv.base, pk.cookie, 'GET',
    `/api/asesmen/${id}/dokumen?instrumen=persetujuan`);
  cek('Lembar Persetujuan: klien kiri, PK kanan',
    dokConsent.ok
    && dokConsent.teks.indexOf('ttd-klien-kiri-v467')
      < dokConsent.teks.lastIndexOf('ttd-pk-kanan-v467'), '');

  // --- PDF sesuai form + jumlah halaman paten ---
  for (const [ins, hal, kata] of [
    ['rri', 3, 'RISIKO RESIDIVISME'],
    ['kriminogenik', 7, 'KEBUTUHAN KRIMINOGENIK'],
    ['ispn', 4, 'Domisili Contoh467']]) {
    const pdf = await apiPdf(sv.base, pk.cookie,
      `/api/asesmen/${id}/dokumen?instrumen=${ins}&format=pdf`);
    let teksPdf = '', halaman = 0;
    if (pdf.ok && pdf.buf.subarray(0, 5).toString() === '%PDF-') {
      const hasil = await pdfParse(new Uint8Array(pdf.buf),
        { version: 'v2.0.550' });
      teksPdf = hasil.text.replace(/\s+/g, ' ');
      halaman = hasil.numpages;
    }
    cek(`PDF ${ins} sungguhan ${hal} halaman, isi sesuai form, nama PK tercetak`,
      pdf.ok && halaman === hal && teksPdf.includes(kata)
      && teksPdf.includes(pk.nama),
      `status=${pdf.status} halaman=${halaman}`);
  }

  // --- Asesmen Manual paritas ---
  const identitasLengkap = {
    nama: 'Manual Contoh467', no_registrasi: 'MAN467-1',
    tempat_lahir: 'Jakarta', tgl_lahir: '1991-02-03',
    jenis_kelamin: 'P', pendidikan_terakhir: 'SMA Contoh467',
    pekerjaan: 'Pekerjaan Contoh467',
    tindak_pidana: 'Pasal Contoh 467', lokasi_pidana: 'Lapas Contoh 467',
    layanan: 'Litmas PB',
  };
  const kepalaManual = { tgl_pelaksanaan: '2026-12-30',
    tujuan: 'Penelitian Kemasyarakatan PB', lokasi: 'Bapas Contoh467' };
  x = await api(sv.base, pk.cookie, 'POST', '/api/asesmen-manual',
    { identitas: identitasLengkap, ...kepalaManual,
      jawaban: jawabanLengkap, demografi: demografiLengkap });
  cek('manual simpan tanpa instrumen ditolak jangan sekaligus',
    x.status === 400 && x.json.error.includes('jangan sekaligus'), x.teks);
  x = await api(sv.base, pk.cookie, 'POST', '/api/asesmen-manual',
    { instrumen: 'RRI', identitas: { nama: 'Manual Contoh467' },
      jawaban: {}, demografi: {} });
  cek('manual RRI kosong ditolak menyebut identitas + soal kurang',
    x.status === 400 && x.json.isian_kurang.length === 32
    && x.json.error.includes('Nomor register')
    && x.json.error.includes('RRI Bagian A nomor 1'), x.teks);
  x = await api(sv.base, pk.cookie, 'POST', '/api/asesmen-manual',
    { instrumen: 'RRI', identitas: identitasLengkap, ...kepalaManual,
      jawaban: jawabanLengkap, demografi: demografiLengkap });
  const idMan = x.json && x.json.asesmen && x.json.asesmen.id;
  cek('manual simpan RRI lengkap, instrumen lain kosong',
    x.ok && idMan && !x.json.asesmen.jawaban.ispn
    && x.json.asesmen.instrumen_status
    && !x.json.asesmen.final, x.teks);
  x = await api(sv.base, pk.cookie, 'POST',
    `/api/asesmen-manual/${idMan}/finalisasi`,
    { instrumen: 'ISPN', identitas: identitasLengkap, ...kepalaManual,
      jawaban: jawabanLengkap,
      demografi: { ...demografiLengkap,
        catatan_dimensi: ['', '', '', ''] } });
  cek('manual finalisasi ISPN catatan kosong ditolak, tidak terkunci',
    x.status === 400 && x.json.isian_kurang.length === 4
    && x.json.error.includes('Catatan PK — Keamanan'), x.teks);
  x = await api(sv.base, pk.cookie, 'POST',
    `/api/asesmen-manual/${idMan}/finalisasi`,
    { instrumen: 'ISPN', identitas: identitasLengkap, ...kepalaManual,
      jawaban: jawabanLengkap, demografi: demografiLengkap });
  cek('manual finalisasi ISPN tanpa simpan: tersimpan+terkunci saja',
    x.ok && x.json.tersimpan_sebelum_final
    && x.json.asesmen.instrumen_status.ispn.final
    && !x.json.asesmen.instrumen_status.rri.final, x.teks);
  x = await api(sv.base, pk.cookie, 'PUT',
    `/api/asesmen-manual/${idMan}`,
    { instrumen: 'ISPN', identitas: identitasLengkap, ...kepalaManual,
      jawaban: jawabanLengkap, demografi: demografiLengkap });
  cek('manual ubah ISPN final ditolak 409', x.status === 409, x.teks);
  x = await api(sv.base, pk.cookie, 'DELETE',
    `/api/asesmen-manual/${idMan}`);
  cek('manual ada instrumen final tidak bisa dihapus 409',
    x.status === 409, x.teks);
  for (const ins of ['KRIMINOGENIK', 'RRI']) {
    x = await api(sv.base, pk.cookie, 'POST',
      `/api/asesmen-manual/${idMan}/finalisasi`,
      { instrumen: ins, identitas: identitasLengkap, ...kepalaManual,
        jawaban: jawabanLengkap, demografi: demografiLengkap });
    cek('manual finalisasi ' + ins + ' lengkap jalan', x.ok, x.teks);
  }
  cek('manual semua instrumen final', x.json.asesmen.final === true, x.teks);
  const dokMan = await api(sv.base, pk.cookie, 'GET',
    `/api/asesmen-manual/${idMan}/dokumen?instrumen=ispn`);
  cek('dokumen manual ISPN sesuai form + ttd PK kanan',
    dokMan.ok && dokMan.teks.includes('Domisili Contoh467')
    && dokMan.teks.includes('ttd-pk-kanan-v467'), '');
} finally {
  await sv.berhenti();
}
console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
