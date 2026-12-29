// v4.40 — fokus Data Anak Belum Lengkap registrasi
// 2027 ke depan. Kata Fayhsa 29 Des 2026 19:38 WIB.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const lib = require('../lib/data-anak-fokus-2027-v440.js');
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama + (ok ? '' : ' ' + info)); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
for (const f of ['public/app.js', 'server.js',
  'lib/data-anak-fokus-2027-v440.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); } catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.42', app.includes("APP_VERSION = 'v4.42'"));
const anakKurang = { id: 1, kategori: 'Anak', nama: 'Anak Contoh' };
const s2026 = lib.statusDataAnakV440(anakKurang, null,
  { tahun_registrasi: 2026 });
cek('2026 kurang faktual tetapi tanpa penanda/gerbang',
  s2026.belum_lengkap_faktual && !s2026.belum_lengkap
  && !s2026.tampil_penanda && !s2026.gerbang_berlaku
  && s2026.kurang_label.length > 0 && !s2026.label);
const s2027 = lib.statusDataAnakV440(anakKurang, null,
  { tanggal_registrasi: '2027-01-05' });
cek('2027 penanda tampil + gerbang berlaku',
  s2027.fokus_2027 && s2027.belum_lengkap
  && s2027.tampil_penanda && s2027.gerbang_berlaku && !!s2027.label);
const s2028 = lib.statusDataAnakV440(anakKurang, null,
  { tahun_registrasi: '2028' });
cek('2028 ke depan ikut fokus', s2028.fokus_2027 && s2028.gerbang_berlaku);
const sCari = lib.statusDataAnakV440(anakKurang, null,
  { tahun_registrasi: 2025, konteks: 'pencarian-registrasi' });
cek('sebelum 2027 dicari di Registrasi tetap muncul, tanpa gerbang',
  sCari.belum_lengkap && sCari.tampil_penanda
  && !sCari.gerbang_berlaku && sCari.kurang_label.length > 0);
const sUbah = lib.statusDataAnakV440(anakKurang, null,
  { tahun_registrasi: 2026, konteks: 'ubah-data-registrasi' });
cek('sebelum 2027 dibuka Ubah Data tetap muncul',
  sUbah.belum_lengkap && !sUbah.gerbang_berlaku);
const anakLengkap = { id: 2, kategori: 'Anak', nama: 'Anak Contoh',
  tgl_lahir: '2012-01-01', jenis_kelamin: 'L', alamat: 'Jl. Contoh',
  kelurahan_id: 1, pasal: 'Pasal contoh' };
const pj = { nama: 'Penjamin Contoh', hubungan: 'Ibu',
  no_telp: '6281200000000', alamat: 'Jl. Contoh' };
const sLengkap = lib.statusDataAnakV440(anakLengkap, pj,
  { tahun_registrasi: 2027 });
cek('2027 lengkap tanpa penanda/gerbang',
  sLengkap.lengkap && !sLengkap.belum_lengkap
  && !sLengkap.gerbang_berlaku);
const sDewasa = lib.statusDataAnakV440(
  { id: 3, kategori: 'Dewasa', nama: 'Dewasa Contoh' }, null,
  { tahun_registrasi: 2027 });
cek('Dewasa tidak pernah kena', !sDewasa.berlaku
  && !sDewasa.belum_lengkap && !sDewasa.gerbang_berlaku);
cek('tahun dari tanggal/nomor', lib.tahunDariNilaiV440('2027-02-01') === 2027
  && lib.tahunDariNilaiV440(2026) === 2026
  && lib.tahunDariNilaiV440('') === null
  && lib.fokusRegistrasi2027V440('2026-12-31') === false);
cek('server gerbang per episode Litmas 2027+',
  server.includes("require('./lib/data-anak-fokus-2027-v440')")
  && server.includes('gerbangDataAnakBelumLengkapV395(lit.klien_id, lit)')
  && (server.match(/gerbangDataAnakBelumLengkapV395\(l\.klien_id, l\)/g) || []).length === 2
  && server.includes('return status.gerbang_berlaku ? status : null'));
cek('server panel fokus + pencarian selain 2027 muncul',
  server.includes('tahun_fokus: dataAnakV440.TAHUN_FOKUS_DATA_ANAK_V440')
  && server.includes("{ konteks: 'pencarian-registrasi' }")
  && server.includes("{ konteks: 'ubah-data-registrasi' }"));
cek('server daftar registrasi + Monitoring per tahun episode',
  server.includes('tahunRegistrasiV439(r)')
  && server.includes('statusAnakEpisodeV440(r, lit)')
  && server.includes('lit.tahun_noreg'));
cek('UI panel + notice fokus 2027',
  app.includes('Fokus registrasi <b>2027 ke depan</b>')
  && app.includes('tetap bisa dicari dan diubah lewat Ubah Data Klien')
  && app.includes('Registrasi sebelum 2027 tidak difokuskan'));
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
