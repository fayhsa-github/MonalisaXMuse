// v4.62 — isian daftar Sidang TPP per jenis + proses selain
// Litmas (Fayhsa 29 Des 2026 23:06-23:07 WIB): Litmas, izin
// keluar negeri, pencabutan, diversi, pengadilan anak,
// lainnya — field wajib per jenis, otomatis dihitung lengkap,
// alur bukti-draft-anev-Layak-daftar-keputusan sama.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const lib = require('../lib/sidang-tpp-jenis-v462.js');
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama + (ok ? '' : ' ' + info)); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const mobile = readFileSync('../monalisa-mobile/App.js', 'utf8');
for (const f of ['public/app.js', 'server.js',
  'lib/sidang-tpp-jenis-v462.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); } catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.64', app.includes("APP_VERSION = 'v5.01'"));
cek('enam jenis daftar', lib.KODE_JENIS_V462.join(',')
  === 'LITMAS,IZIN_KELUAR_NEGERI,PENCABUTAN,DIVERSI,PENGADILAN_ANAK,LAINNYA');
cek('Litmas tetap 26 field', lib.infoJenisDaftarTppV462('LITMAS')
  .field.length === 26);
const izin = lib.infoJenisDaftarTppV462('IZIN_KELUAR_NEGERI');
cek('izin keluar negeri field khusus, tanpa 1/2-2/3-ditahan',
  izin.field.some(f => f.kunci === 'tujuan_negara')
  && izin.field.some(f => f.kunci === 'tanggal_berangkat')
  && !izin.field.some(f => f.kunci === 'tanggal_duapertiga')
  && !izin.field.some(f => f.kunci === 'tanggal_ditahan'));
const cabut = lib.infoJenisDaftarTppV462('PENCABUTAN');
cek('pencabutan field alasan/pelanggaran',
  cabut.field.some(f => f.kunci === 'alasan_pencabutan')
  && cabut.field.some(f => f.kunci === 'pelanggaran_pembimbingan'));
const diversi = lib.infoJenisDaftarTppV462('DIVERSI');
cek('diversi tanpa lama pidana/ekspirasi/RRI, ada kesepakatan',
  diversi.field.some(f => f.kunci === 'kesepakatan_diversi')
  && !diversi.field.some(f => f.kunci === 'lama_pidana_denda_subsider')
  && !diversi.field.some(f => f.kunci === 'tanggal_ekspirasi')
  && !diversi.field.some(f => f.kunci === 'nilai_rri'));
const pa = lib.infoJenisDaftarTppV462('PENGADILAN_ANAK');
cek('pengadilan anak field pengadilan',
  pa.field.some(f => f.kunci === 'nama_pengadilan')
  && pa.field.some(f => f.kunci === 'nomor_perkara_pengadilan'));
cek('lainnya inti saja', lib.infoJenisDaftarTppV462('LAINNYA')
  .field.length === 16);
cek('tentukan jenis dari jadwal/usulan/kategori',
  lib.tentukanJenisDaftarTppV462({ jenisSidang: 'IZIN' })
    === 'IZIN_KELUAR_NEGERI'
  && lib.tentukanJenisDaftarTppV462({ jenisSidang: 'PENCABUTAN' })
    === 'PENCABUTAN'
  && lib.tentukanJenisDaftarTppV462({ jenisLitmas: 'DIVERSI' })
    === 'DIVERSI'
  && lib.tentukanJenisDaftarTppV462({ jenisLitmas: 'PERADILAN_ANAK' })
    === 'PENGADILAN_ANAK'
  && lib.tentukanJenisDaftarTppV462(
    { jenisLitmas: 'SIDANG', kategori: 'Anak' }) === 'PENGADILAN_ANAK'
  && lib.tentukanJenisDaftarTppV462({ jenisLitmas: 'PB' }) === 'LITMAS'
  && lib.tentukanJenisDaftarTppV462({ jenisLitmas: 'LAINNYA' })
    === 'LAINNYA'
  && lib.tentukanJenisDaftarTppV462({ eksplisit: 'DIVERSI',
    jenisSidang: 'IZIN' }) === 'DIVERSI');
// Otomatis lengkap untuk jenisnya: diversi tanpa field Litmas
// dewasa tetap bisa lengkap.
const otomatisDiversi = {};
for (const f of diversi.field) otomatisDiversi[f.kunci] = 'Otomatis';
delete otomatisDiversi.rekomendasi;
delete otomatisDiversi.deskripsi_usulan;
delete otomatisDiversi.kesepakatan_diversi;
const gabung = lib.gabungIsianJenisTppV462(otomatisDiversi, {
  rekomendasi: 'Diversi layak', deskripsi_usulan: 'Usulan diversi',
  kesepakatan_diversi: 'Sepakat ganti rugi' });
cek('diversi lengkap tanpa field Litmas dewasa',
  lib.fieldKurangJenisTppV462('DIVERSI', gabung).length === 0);
cek('kurang per jenis menyebut field jenis itu',
  lib.fieldKurangJenisTppV462('PENCABUTAN', gabung)
    .some(f => f.kunci === 'alasan_pencabutan'));
const csv = lib.laporanBulananCsvV462([{ jenis_daftar: diversi,
  isian: gabung, keputusan: 'Disetujui' }]);
cek('laporan bulanan CSV kolom Jenis Daftar + field khusus',
  csv.includes('Jenis Daftar') && csv.includes('Kesepakatan Diversi')
  && csv.includes('Negara Tujuan') && csv.includes('Diversi'));
cek('server jenis proses seed + label tanpa Litmas',
  server.includes("['IZIN_KELUAR_NEGERI', 'Izin Keluar Negeri'")
  && server.includes("['PENCABUTAN', 'Pencabutan'")
  && server.includes("['LAINNYA', 'Lainnya — Sidang TPP'")
  && server.includes("IZIN_KELUAR_NEGERI: 'Izin Keluar Negeri'"));
cek('server daftar per jenis semua pintu + snapshot jenis',
  server.includes('fieldKurangJenisTppV462')
  && server.includes('jenis_daftar_tpp: jenis_daftar.kode')
  && server.includes('daftarMobile.jenis_daftar')
  && server.includes('daftarDaftar.jenis_daftar')
  && server.includes('daftarAlur.jenis_daftar')
  && server.includes('daftarBaru.jenis_daftar'));
cek('server otomatis izin + laporan per jenis',
  server.includes("jenis='LUAR_NEGERI'")
  && server.includes('laporanBulananCsvV462(data)')
  && server.includes('<th>Jenis Daftar</th>'));
cek('UI web pilihan jenis + field per jenis',
  app.includes('JENIS_DAFTAR_TPP_V462')
  && app.includes('Jenis daftar Sidang TPP')
  && app.includes('gantiJenisDaftarTppV462')
  && app.includes('bacaJenisDaftarTppV462'));
cek('mobile label jenis + kirim jenis daftar',
  mobile.includes('jenisDaftar')
  && mobile.includes('jenis_daftar_tpp: jenisDaftar'));
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
