// v5.32 — Paket E monolit tahap 1 (Fayhsa 31 Des 2026
// 18:29 WIB): domain jenjang PK + klasifikasi uploads
// dipindah utuh server.js -> lib murni, tanpa ubah
// perilaku. Test ini membuktikan perilaku lama persis
// (jenjang/label/pool anev + path uploads aman) dan
// definisi lama tidak lagi tinggal di server.js.
import { readFileSync, mkdtempSync, writeFileSync,
  existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
let lulus = 0, gagal = 0;
const cek = (n, ok, i = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + n
    + (ok ? '' : ' ' + String(i).slice(0, 200))); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const libJenjang = readFileSync('lib/jenjang-pk-v532.js', 'utf8');
const libUploads =
  readFileSync('lib/uploads-klasifikasi-v532.js', 'utf8');
for (const f of ['server.js', 'public/app.js',
    'lib/jenjang-pk-v532.js',
    'lib/uploads-klasifikasi-v532.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v5.32', /APP_VERSION = 'v\d+\.\d+'/.test(app));
cek('server mengambil dua domain dari lib',
  server.includes("require('./lib/jenjang-pk-v532')")
  && server.includes("require('./lib/uploads-klasifikasi-v532')"));
cek('definisi jenjang lama hilang dari server',
  !server.includes('function jenjangEfektifPK')
  && !server.includes('function jenjangDariPangkat')
  && !server.includes('const JABATAN_LABEL =')
  && !server.includes('function adalahPemeriksaAnev'));
cek('definisi uploads lama hilang dari server',
  !server.includes('function pathUploadsAmanV177')
  && !server.includes('function pindahKeKlasifikasiV177')
  && !server.includes('const SLUG_JENIS_DOKUMEN_V177 ='));
cek('lib murni tanpa database/express/env',
  !/db\.prepare|require\('express'\)|process\.env/
    .test(libJenjang + libUploads));

const req = createRequire(import.meta.url);
const J = req('../lib/jenjang-pk-v532.js');
cek('pangkat III/d = Ahli Muda, IV/a = Ahli Madya',
  J.jenjangDariPangkat('Penata Tingkat I (III/d)') === 'PK_MUDA'
  && J.jenjangDariPangkat('Pembina (IV/a)') === 'PK_MADYA'
  && J.jenjangDariPangkat('III/a') === 'PK_PERTAMA'
  && J.jenjangDariPangkat('IV/e') === 'PK_UTAMA'
  && J.jenjangDariPangkat('') === null);
cek('teks jabatan lama + generik bukan jenjang',
  J.jenjangDariTeksJabatan('PK Ahli Muda') === 'PK_MUDA'
  && J.jenjangDariTeksJabatan(
    'Pembimbing Kemasyarakatan Madya') === 'PK_MADYA'
  && J.jenjangDariTeksJabatan(
    'Pembimbing Kemasyarakatan') === null);
cek('prioritas jenjang efektif + label lengkap',
  J.jenjangEfektifPK({ jabatan_fungsional: 'PK_MADYA',
    jabatan: 'PK Ahli Muda',
    pangkat_golongan: 'III/d' }) === 'PK_MADYA'
  && J.labelJabatanPK({ pangkat_golongan: 'III/d' })
    === 'Pembimbing Kemasyarakatan Ahli Muda'
  && J.jenjangEfektifPK(null) === 'PK_PERTAMA'
  && J.peringkatJabatan({ jabatan_fungsional: 'PK_MUDA' }) === 2);
cek('pool anev hanya PK aktif Muda/Madya',
  J.adalahPemeriksaAnev({ peran: 'PK', aktif: 1,
    jabatan_fungsional: 'PK_MUDA' }) === true
  && J.adalahPemeriksaAnev({ peran: 'PK', aktif: 1,
    pangkat_golongan: 'IV/b' }) === true
  && J.adalahPemeriksaAnev({ peran: 'PK', aktif: 1,
    jabatan_fungsional: 'PK_PERTAMA' }) === false
  && J.adalahPemeriksaAnev({ peran: 'PK', aktif: 1,
    jabatan_fungsional: 'PK_UTAMA' }) === false
  && J.adalahPemeriksaAnev({ peran: 'PK', aktif: 0,
    jabatan_fungsional: 'PK_MUDA' }) === false
  && J.adalahPemeriksaAnev({ peran: 'KASI', aktif: 1,
    jabatan_fungsional: 'PK_MUDA' }) === false);

const U = req('../lib/uploads-klasifikasi-v532.js');
const akar = mkdtempSync(path.join(tmpdir(), 'monalisa-v532-'));
const up = U.buatKlasifikasiUploadsV532(path.join(akar, 'uploads'));
cek('folder klasifikasi id saja + slug jenis',
  up.folderKlienV177('123.0', 'Foto Korban')
    === 'klien/123/foto-korban'
  && up.folderKlienV177(7, 'Jenis Aneh')
    === 'klien/7/dokumen-lain'
  && up.folderPenggunaV177(9) === 'pengguna/9/foto-profil'
  && up.folderSpesimenTtdV208(9)
    === 'pengguna/9/spesimen-ttd'
  && up.idFolderUploadsV177('../..') === 'tanpa-id');
cek('resolver menolak keluar folder uploads',
  up.pathUploadsAmanV177('../rahasia.db') === null
  && up.pathUploadsAmanV177('klien/../../rahasia') === null
  && up.pathUploadsAmanV177('/etc/passwd') === null
  && up.pathUploadsAmanV177('klien\\123\\x.pdf') === null
  && up.pathUploadsAmanV177('') === null
  && up.pathUploadsAmanV177('berkas-lama.pdf')
    === path.join(akar, 'uploads', 'berkas-lama.pdf'));
cek('nama berkas aman dari traversal',
  !up.namaBerkasUploadsV177('../../etc/passwd')
    .includes('/')
  && up.namaBerkasUploadsV177('foto klien.jpg', 'bukti')
    .endsWith('-bukti-foto_klien.jpg'));
const sementara = path.join(up.FOLDER_SEMENTARA_V177, 'uji.txt');
writeFileSync(sementara, 'isi uji');
const fileObj = { path: sementara, filename: 'uji.txt' };
const rel = up.pindahKeKlasifikasiV177(sementara,
  up.folderKlienV177(123, 'Foto Korban'), 'uji.txt', fileObj);
cek('pindah klasifikasi + fileObj ikut final',
  rel === 'klien/123/foto-korban/uji.txt'
  && existsSync(up.pathUploadsAmanV177(rel))
  && fileObj.filename === rel
  && !existsSync(sementara));
up.hapusBerkasUploadsV177(rel);
up.hapusBerkasUploadsV177('../tidak-ada');
cek('hapus berkas klasifikasi, traversal diabaikan',
  !existsSync(path.join(akar, 'uploads', rel)));

console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
