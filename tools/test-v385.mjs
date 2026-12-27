// Uji v3.85 — modul status + kalender kerja satu sumber
// (Matt Pocock nomor 2 tahap 1; Fayhsa 27 Des 2026
// "Kerjain aja"). Perilaku, bukan hanya string; sandbox,
// tanpa Playwright. Jalankan: node tools/test-v385.mjs
import { readFileSync, mkdtempSync, cpSync, symlinkSync }
  from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { request } from 'node:http';
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 400)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const requireCjs = createRequire(import.meta.url);
const modul = requireCjs(path.resolve('lib/status-kalender.js'));
const mona = requireCjs(path.resolve('lib/chatbot-mona-v319.js'));
const kalenderJson = JSON.parse(
  readFileSync('hari-libur-skb-2026-2027.json', 'utf8'));
const daftarLibur = [...kalenderJson['2026'], ...kalenderJson['2027']];
const kal = modul.buatKalenderKerja(daftarLibur);
const kalMona = modul.buatKalenderKerja(daftarLibur,
  { tahunTercatatWajib: true });
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const libMona = readFileSync('lib/chatbot-mona-v319.js', 'utf8');

console.log('== Sintaks + versi + satu sumber ==');
for (const p of ['server.js', 'public/app.js',
  'lib/status-kalender.js', 'lib/chatbot-mona-v319.js']) {
  try { execFileSync('node', ['--check', p], { stdio: 'pipe' });
    cek('node --check ' + p, true); }
  catch { cek('node --check ' + p, false); }
}
cek('APP_VERSION v3.85 satu sumber',
  app.includes("const APP_VERSION = 'v3.85';")
  && (app.match(/const APP_VERSION =/g) || []).length === 1);
cek('server/browser/Mona memakai modul yang sama',
  server.includes("require('./lib/status-kalender')")
  && server.includes("path.join(__dirname, 'lib', 'status-kalender.js')")
  && app.includes('window.StatusKalender.buatKalenderKerja')
  && libMona.includes("require('./status-kalender')"));
cek('tidak ada salinan logika hari kerja kedua tertinggal',
  !app.includes('HARI_LIBUR_SKB_SET')
  && !app.includes('adalahHariKerjaISO')
  && !server.includes('HARI_LIBUR_SKB_SET')
  && !libMona.includes('const akhirPekan')
  && (server.match(/partisiKeaktifan\(\{/g) || []).length >= 4);

console.log('== Kalender: perilaku ==');
cek('tanggal tidak sah jujur null, tidak meluber',
  modul.normalisasiTanggalISO('2026-02-30') === null
  && modul.normalisasiTanggalISO('') === null
  && modul.normalisasiTanggalISO('28-12-2026') === null
  && kal.tambahHariKerja('2026-02-30', 1) === null
  && kal.tanggalPengingatH7('bukan-tanggal') === null
  && kal.sisaHariKerja('2026-12-28', '') === null
  && modul.normalisasiTanggalISO('2026-12-28XYZ') === null
  && modul.normalisasiTanggalISO('2026-12-28 99:99') === null
  && modul.normalisasiTanggalISO('2026-12-28T08:30:00') === '2026-12-28'
  && modul.geserHariKalender('2026-12-28', 1e15) === null
  && modul.geserHariKalender('9999-12-31', 1) === null
  && kal.tambahHariKerja('9999-12-31', 1) === null
  && kal.tambahHariKerja('2026-12-23', 100000000) === null
  && modul.buatKalenderKerja(['2026-12-25'],
      { tahunTercatatWajib: true })
      .tambahHariKerja('2026-12-31', 1) === null);
cek('hari kerja: Rabu kerja, cuti/Natal/akhir pekan bukan',
  kal.adalahHariKerja('2026-12-23') === true
  && kal.adalahHariKerja('2026-12-24') === false
  && kal.adalahHariKerja('2026-12-25') === false
  && kal.adalahHariKerja('2026-12-26') === false
  && kal.adalahHariKerja('2026-12-27') === false
  && kal.adalahHariKerja('2026-12-28') === true);
cek('tambah hari kerja melewati rantai libur akhir Des',
  kal.tambahHariKerja('2026-12-23', 1) === '2026-12-28'
  && kal.tambahHariKerja('2026-12-23', 3) === '2026-12-30'
  && kal.tambahHariKerja('2026-12-23', 7) === '2027-01-07');
cek('tambah n tepi persis lama: 0/negatif awal, pecahan lantai',
  kal.tambahHariKerja('2026-12-25', 0) === '2026-12-25'
  && kal.tambahHariKerja('2026-12-23', -2) === '2026-12-23'
  && kal.tambahHariKerja('2026-12-23', 1.9) === '2026-12-28'
  && kal.tambahHariKerja('2026-12-23', 'x') === null);
cek('sisa hari kerja maju/mundur/nol',
  kal.sisaHariKerja('2026-12-28', '2026-12-23') === 1
  && kal.sisaHariKerja('2026-12-23', '2026-12-28') === -1
  && kal.sisaHariKerja('2026-12-25', '2026-12-25') === 0
  && kal.sisaHariKerja('2026-12-30', '2026-12-23') === 3);
cek('wajib lapor digeser maju berantai, H-7 dimajukan',
  kal.geserKeHariKerjaBerikutnya('2026-12-26') === '2026-12-28'
  && kal.geserKeHariKerjaBerikutnya('2026-12-24') === '2026-12-28'
  && kal.tanggalPengingatH7('2026-12-31') === '2026-12-23'
  && kal.tanggalPengingatH7('2027-01-03') === '2026-12-23');
cek('tahun luar tabel: server akhir pekan saja, Mona jujur null',
  kal.adalahHariKerja('2028-01-03') === true
  && kalMona.adalahHariKerja('2028-01-03') === false
  && kalMona.hariKerjaBerikutnya('2027-12-31') === null
  && kal.hariKerjaBerikutnya('2026-12-24') === '2026-12-28');
cek('daftar libur dedupe + tahun tercatat dari JSON',
  kal.daftarLibur.length === new Set(daftarLibur.map(x => x.tanggal)).size
  && JSON.stringify(kal.tahunTercatat) === '[2026,2027]');

console.log('== Status: partisi + label + program ==');
const partisi = modul.partisiKeaktifan;
cek('partisi aktif mengalahkan segalanya',
  partisi({ aktif: 1, pernahDibimbing: 1, bebasMurni: 1,
    jalurPembimbingan: 1 }) === 'aktif');
cek('pernah/bebas murni = Berakhir, jalur = Belum Aktif',
  partisi({ pernahDibimbing: 1, jalurPembimbingan: 1 }) === 'berakhir'
  && partisi({ bebasMurni: 1, jalurPembimbingan: 1 }) === 'berakhir'
  && partisi({ jalurPembimbingan: 1 }) === 'belum_aktif'
  && partisi({}) === 'litmas_saja'
  && partisi() === 'litmas_saja');
cek('partisi 16 kombinasi fakta persis rumus lama', (() => {
  for (let i = 0; i < 16; i++) {
    const a = !!(i & 1), p = !!(i & 2), b = !!(i & 4), j = !!(i & 8);
    const lama = a ? 'aktif' : (p || b) ? 'berakhir'
      : j ? 'belum_aktif' : 'litmas_saja';
    if (partisi({ aktif: a, pernahDibimbing: p, bebasMurni: b,
      jalurPembimbingan: j }) !== lama) return false;
  }
  return true;
})());
cek('label persis Glosarium + arsip turunan',
  modul.labelKeaktifan('aktif') === 'Aktif Bimbingan'
  && modul.labelKeaktifan('belum_aktif') === 'Belum Aktif Bimbingan'
  && modul.labelKeaktifan('berakhir') === 'Berakhir — Arsip'
  && modul.labelKeaktifan('litmas_saja') === 'Litmas Saja'
  && modul.labelKeaktifan('aneh') === 'Berakhir — Arsip'
  && modul.labelKeaktifan('constructor') === 'Berakhir — Arsip'
  && modul.labelKeaktifan('__proto__') === 'Berakhir — Arsip'
  && modul.arsipBerakhirDariKeaktifan('berakhir') === 1
  && modul.arsipBerakhirDariKeaktifan('aktif') === 0);
cek('episode pembimbingan murni: Litmas/arsip/Diversi/Asimilasi',
  modul.episodePembimbingan({ program: 'PB', jenis: 'Pembimbingan' }) === true
  && modul.episodePembimbingan({ program: 'PB', jenis: 'Litmas PB' }) === false
  && modul.episodePembimbingan({ program: 'CB', arsip_pada: 'x' }) === false
  && modul.episodePembimbingan({ program: 'DIVERSI' }) === false
  && modul.episodePembimbingan({ program: 'DIVERSI' },
      { diversiBerB1: true }) === true
  && modul.episodePembimbingan({ program: 'ASIMILASI' }) === false);
cek('tahap program + kode noreg pembimbingan',
  modul.tahapDariProgram('PB') === 'PASCA_AJUDIKASI'
  && modul.tahapDariProgram('SIDANG') === 'AJUDIKASI'
  && modul.tahapDariProgram('DIVERSI') === null
  && modul.kodeNoregLama('pb.123/2026') === 'PB'
  && modul.terdaftarDariNoregLama('PINDAH.9') === true
  && modul.terdaftarDariNoregLama('DIVERSI.9') === false
  && modul.sqlInList(['PB', "A'B"]) === "'PB','A''B'");
cek('Mona masuk lagi memakai kalender modul, jujur luar tabel',
  mona.jawabanHariLiburMonaV346('masuk lagi kapan',
    '2026-12-24', daftarLibur).jawaban.includes('Senin, 28 Desember 2026')
  && mona.jawabanHariLiburMonaV346('masuk lagi kapan',
    '2027-12-31', daftarLibur).jawaban.includes('belum bisa aku pastikan')
  && mona.jawabanHariLiburMonaV346('daftar libur tahun 2028',
    '2026-12-24', daftarLibur).jawaban.includes('belum tercatat')
  && mona.jawabanHariLiburMonaV346('tanggal 1 januari 2028 libur tidak',
    '2026-12-24', daftarLibur).jawaban.includes('akhir pekan'));

console.log('== Server sandbox ==');
const tmp = mkdtempSync(path.join(tmpdir(), 'monalisa-v385-'));
for (const d of ['public', 'lib', 'db']) {
  cpSync(d, path.join(tmp, d), { recursive: true });
}
for (const f of ['server.js', 'package.json',
  'hari-libur-skb-2026-2027.json']) cpSync(f, path.join(tmp, f));
symlinkSync(path.resolve('node_modules'), path.join(tmp, 'node_modules'));
const port = 3985;
const anak = spawn('node', ['server.js'], { cwd: tmp,
  env: { ...process.env, PORT: String(port),
    SESSION_SECRET: 'uji-v385-rahasia-sandbox' },
  stdio: ['ignore', 'pipe', 'pipe'] });
let logServer = '';
anak.stdout.on('data', d => { logServer += d; });
anak.stderr.on('data', d => { logServer += d; });
function ambil(jalur, host = 'localhost') {
  return new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path: jalur,
      headers: { host } }, res => {
      let teks = '';
      res.on('data', c => { teks += c; });
      res.on('end', () => resolve({ status: res.statusCode, teks }));
    });
    req.on('error', reject); req.end();
  });
}
try {
  for (let i = 0; i < 60; i++) {
    try { await ambil('/hari-libur-skb.js'); break; }
    catch { await tidur(250); }
  }
  const skrip = await ambil('/hari-libur-skb.js');
  cek('browser menerima daftar libur + modul yang sama',
    skrip.status === 200
    && skrip.teks.includes('window.HARI_LIBUR_SKB')
    && skrip.teks.includes('2026-12-25')
    && skrip.teks.includes('root.StatusKalender = api')
    && skrip.teks.includes('partisiKeaktifan'));
  const root = await ambil('/');
  cek('index cap hari-libur bukan 0 + versi v3.85 tercetak',
    root.status === 200
    && /hari-libur-skb\.js\?v=[0-9a-f]{12}/.test(root.teks)
    && !root.teks.includes('hari-libur-skb.js?v=0"')
    && root.teks.includes('v3.85'), root.teks.slice(0, 300));
  const robots = await ambil('/robots.txt', 'elbar.my.id');
  cek('regresi SEO v3.84 utuh di sandbox',
    robots.status === 200 && robots.teks.includes('Allow: /'));
} finally { anak.kill('SIGTERM'); }
console.log(`\n${lulus} lulus, ${gagal} gagal`);
if (gagal) { console.log(logServer.slice(-800)); process.exit(1); }
