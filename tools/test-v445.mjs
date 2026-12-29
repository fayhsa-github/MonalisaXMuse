// v4.45 — mandatori registrasi Dewasa (Fayhsa
// 29 Des 2026 20:35 WIB). Data karangan.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama + (ok ? '' : ' ' + info)); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' });
  execFileSync('node', ['--check', 'server.js'], { stdio: 'pipe' });
  cek('node --check app.js + server.js', true); }
catch { cek('node --check app.js + server.js', false); }
cek('APP_VERSION v4.50', app.includes("APP_VERSION = 'v4.62'"));

const lib = createRequire(import.meta.url)('../lib/mandatori-dewasa-v445.js');
const klienLengkap = { nama: 'Klien Karangan', nik: '1234567890123456',
  tempat_lahir: 'Jakarta', tgl_lahir: '1990-01-01', jenis_kelamin: 'L',
  kewarganegaraan: 'Indonesia', agama: 'Islam', pekerjaan: 'Buruh',
  pendidikan_terakhir: 'SMA', minat_bakat: 'Otomotif', kategori: 'Dewasa',
  kelurahan_id: 1, alamat: 'Jl. Karangan No. 1' };
cek('klien dewasa lengkap lolos', lib.kurangKlienDewasaV445(klienLengkap).length === 0);
const kurang = lib.kurangKlienDewasaV445({ nama: 'X', kategori: 'Dewasa' });
cek('klien dewasa kosong disebut semua fieldnya',
  kurang.length === 11
  && kurang.some(k => k.field === 'nik')
  && kurang.some(k => k.field === 'minat_bakat')
  && kurang.some(k => k.field === 'kelurahan_id'));
cek('NIK bukan 16 digit ditolak',
  lib.kurangKlienDewasaV445({ ...klienLengkap, nik: '123' })
    .some(k => k.pesan.includes('16 digit')));

const pjLengkap = { nama: 'Penjamin Karangan', hubungan: 'Istri',
  agama: 'Islam', tempat_lahir: 'Jakarta', tgl_lahir: '1992-02-02',
  pendidikan_terakhir: 'SMA', pekerjaan: 'Ibu Rumah Tangga',
  alamat: 'Jl. Karangan No. 1', kelurahan: 'Palmerah',
  no_telp: '081234567890', no_ktp: '1234567890123457' };
cek('penjamin dewasa lengkap lolos', lib.kurangPenjaminDewasaV445(pjLengkap).length === 0);
cek('penjamin nama saja kurang 10 field',
  lib.kurangPenjaminDewasaV445({ nama: 'X' }).length === 10);
cek('No KTP bukan 16 digit ditolak',
  lib.kurangPenjaminDewasaV445({ ...pjLengkap, no_ktp: '999' })
    .some(k => k.pesan.includes('16 digit')));
cek('No HP format salah ditolak, 628 benar lolos',
  lib.kurangPenjaminDewasaV445({ ...pjLengkap, no_telp: '12345' })
    .some(k => k.field === 'no_telp')
  && lib.kurangPenjaminDewasaV445({ ...pjLengkap, no_telp: '+62 812-3456-7890' }).length === 0);

// Gerbang server: buat baru + Ubah Data + penjamin,
// Anak/historis/status-saja tidak dikunci.
cek('server gerbang klien baru dewasa non-historis',
  server.includes("if (!opsi.historis && b.kategori === 'Dewasa')")
  && server.includes('kurangKlienDewasaV445(b)'));
cek('server gerbang Ubah Data gabungan dewasa',
  server.includes('kurangKlienDewasaV445(gabung)'));
cek('server gerbang penjamin baru + ubah identitas dewasa',
  server.includes('kurangPenjaminDewasaV445(b)')
  && server.includes('kurangPenjaminDewasaV445(gabungPj)'));
cek('anak tetap aturan lama, tidak memakai mandatori dewasa',
  !server.includes("kategori === 'Anak') {\n    const kurangDewasa"));

// Tampilan: tanda wajib + validasi sebelum kirim.
cek('form klien tanda wajib mandatori',
  app.includes('NIK <span class="req">*</span>')
  && app.includes('Minat dan bakat <span class="req">*</span>')
  && app.includes('Kelurahan <span class="req">*</span>'));
cek('form penjamin tanda wajib mandatori',
  app.includes('No KTP <span class="req">*</span>')
  && app.includes('No HP penjamin <span class="req">*</span>')
  && app.includes('Agama penjamin <span class="req">*</span>'));
cek('validasi UI menyebut field kurang',
  app.includes('Mandatori Dewasa belum lengkap: ')
  && app.includes('Mandatori penjamin Dewasa belum lengkap: '));
cek('jenis kelamin dewasa tidak dikarang L',
  app.includes('jenis_kelamin: v(\'wJk\') || null'));

console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
