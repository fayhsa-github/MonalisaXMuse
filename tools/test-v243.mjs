// Uji v2.43 — penulisan persuratan sesuai kaidah surat dinas
// (Fayhsa: "Tulisnya sesuaikan surat dinas ya"; PK.07.01 adalah
// klasifikasi Penelitian Kemasyarakatan, bukan jenis surat —
// jenis surat adalah Surat Perintah / Surat Keluar).
// Jalankan: node tools/test-v243.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';

let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 400)}`); }
}
const tidur = (ms) => new Promise(r => setTimeout(r, ms));
const akar = process.cwd();
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');

cek('versi v2.44', app.includes("APP_VERSION = 'v2.44'"));
cek('aturan hidup surat dinas di AGENTS', /v2\.43/.test(agents) && /surat dinas/.test(agents));
cek('definisi v2.43 di arsip', /Definisi v2\.43/.test(arsip));

// Blok permukaan persuratan app.js (render kedua buku + tugas +
// pemberitahuan), tanpa komentar kode.
const blok = app.slice(app.indexOf('async function renderSuratKeluar'),
  app.indexOf('/* ---------- Kritik & Saran'));
const blokTampil = blok.split('\n').filter(b => !b.trim().startsWith('//')).join('\n');

// Istilah lama tidak baku tidak tampil lagi di permukaan persuratan
for (const lama of ['Buku Surat Keluar', 'Buku Surat Perintah', '>PIC<',
  'Minta Nomor Surat', 'Keluarkan Nomor', 'Ambil Nomor Sprint',
  'draft sprint', 'Draft Sprint', 'cth:', 'tidak boleh lompat',
  'Tanggal Dicatat', 'Tanggal Dibuat', '<th>Jenis</th>', 'Nama jenis',
  'Tambah Jenis Surat', 'Ber-tahun', 'notifikasi di sistem',
  'menempel di Tugas', 'Catat Surat Keluar', 'Antrean Permintaan']) {
  cek(`istilah lama hilang: ${lama}`, !blokTampil.includes(lama));
}
cek('sprint tidak tampil di blok persuratan',
  !/Sprint:|Nomor Sprint|draft/i.test(blokTampil));

// Istilah resmi surat dinas tampil
for (const resmi of ['Buku Register Surat Keluar', 'Buku Register Surat Perintah',
  'Penanggung Jawab', 'Permohonan Nomor Surat Keluar', 'Terbitkan Nomor',
  'Pencatatan Surat Keluar', 'Pengambilan Nomor Surat Perintah',
  'Tanggal Pencatatan', 'Tujuan Surat', 'Contoh:',
  'pemberitahuan melalui sistem', 'berurutan tanpa terlewat']) {
  cek(`istilah resmi tampil: ${resmi}`, blokTampil.includes(resmi) || app.includes(resmi));
}

// Jenis Surat = Surat Perintah/Surat Keluar; Klasifikasi = kode arsip
cek('label Jenis Surat untuk pilihan Surat Keluar/Perintah',
  blokTampil.includes('<label>Jenis Surat</label>')
  && blokTampil.includes('<option value="KELUAR">Surat Keluar</option>')
  && blokTampil.includes('<option value="PERINTAH">Surat Perintah</option>'));
cek('kartu klasifikasi, bukan jenis',
  blokTampil.includes('<h2>Klasifikasi Surat</h2>')
  && blokTampil.includes('<label>Nama Klasifikasi</label>')
  && blokTampil.includes('<label>Kode Klasifikasi</label>')
  && blokTampil.includes('>Tambah Klasifikasi</button>'));
cek('kolom tabel Jenis Surat terpisah dari Klasifikasi',
  blokTampil.includes('<th>Jenis Surat</th><th>Klasifikasi</th><th>Kode Klasifikasi</th>'));
cek('PK.07.01 disebut klasifikasi Penelitian Kemasyarakatan',
  blokTampil.includes('Klasifikasi <b>PK.07.01</b> (Penelitian Kemasyarakatan)'));
cek('penjelasan jenis vs klasifikasi di kartu',
  blokTampil.includes('Jenis surat terdiri atas Surat Keluar dan Surat Perintah'));

// Server: label matriks, pesan, pemberitahuan resmi
for (const resmi of ["label: 'Buku Register Surat Keluar'",
  "label: 'Buku Register Surat Perintah'",
  'Klasifikasi surat tidak dikenal atau tidak aktif',
  'Nomor Surat Keluar Penelitian Kemasyarakatan Anda telah diterbitkan',
  'tidak berhak membuka Buku Register Surat Perintah']) {
  cek(`server resmi: ${resmi.slice(0, 50)}`, server.includes(resmi));
}
for (const lama of ["label: 'Buku Surat Keluar'", "label: 'Buku Surat Perintah'",
  'Jenis surat tidak dikenal', 'Nomor surat perintah user lain',
  'Admin Fonnte & Draft Sprint']) {
  cek(`server istilah lama hilang: ${lama}`, !server.includes(lama));
}
// Format nomor tidak berubah
cek('format nomor perintah tanpa tahun tetap',
  blokTampil.includes('/PK.07.01/nomor urut tanpa tahun'));

// Sandbox boot: login tersaji v2.44
const dir = mkdtempSync(path.join(tmpdir(), 'monalisa-v243-'));
for (const f of ['server.js', 'hari-libur-skb-2026-2027.json']) cpSync(path.join(akar, f), path.join(dir, f));
for (const d of ['lib', 'db', 'public']) cpSync(path.join(akar, d), path.join(dir, d), { recursive: true });
mkdirSync(path.join(dir, 'data'), { recursive: true });
mkdirSync(path.join(dir, 'uploads'), { recursive: true });
mkdirSync(path.join(dir, 'tools'), { recursive: true });
if (existsSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json')))
  cpSync(path.join(akar, 'tools', 'seed-ref-tindak-pidana.json'), path.join(dir, 'tools', 'seed-ref-tindak-pidana.json'));
symlinkSync(path.join(akar, 'node_modules'), path.join(dir, 'node_modules'));
const port = 32443 + Math.floor(Math.random() * 300);
const env = { ...process.env, PORT: String(port), SESSION_SECRET: 'uji-v243-rahasia-sandbox' };
delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
const anak = spawn('node', ['server.js'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
let keluaran = '';
anak.stdout.on('data', d => { keluaran += d; });
anak.stderr.on('data', d => { keluaran += d; });
try {
  const base = `http://localhost:${port}`;
  let html = '';
  const batas = Date.now() + 120000;
  while (Date.now() < batas) {
    if (anak.exitCode !== null) throw new Error('server uji mati:\n' + keluaran.slice(-1500));
    try { const r = await fetch(base + '/'); if (r.ok) { html = await r.text(); break; } } catch (e) { /* belum siap */ }
    await tidur(500);
  }
  cek('sandbox login tersaji', html.length > 0);
  const m = html.match(/src="(app\.js[^"]*)"/);
  if (m) {
    const js = await (await fetch(base + '/' + m[1].replace(/^\//, ''))).text();
    cek('aset tersaji v2.44', js.includes("APP_VERSION = 'v2.44'"));
    cek('aset tersaji istilah resmi', js.includes('Buku Register Surat Perintah'));
  } else cek('aset app.js ditemukan', false);
} finally { anak.kill('SIGKILL'); }

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
