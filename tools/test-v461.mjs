// v4.61 — isian daftar Sidang TPP wajib lengkap semua
// (Fayhsa 29 Des 2026 23:03-23:04 WIB): 26 field lengkap baru
// bisa daftar; yang otomatis terisi dihitung lengkap dan tidak
// diisi lagi, PK hanya isi yang belum otomatis.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const lib = require('../lib/sidang-tpp-v438.js');
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama + (ok ? '' : ' ' + info)); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const mobile = readFileSync('../monalisa-mobile/App.js', 'utf8');
const mobileApi = readFileSync('../monalisa-mobile/src/api.js', 'utf8');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); } catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.64', app.includes("APP_VERSION = 'v4.71'"));
cek('26 field isian TPP', lib.FIELD_ISIAN_TPP_V438.length === 26);
// Otomatis terisi = lengkap tanpa diisi PK; yang belum otomatis
// saja yang kurang dan disebut labelnya.
const otomatis = {};
for (const [k] of lib.FIELD_ISIAN_TPP_V438) otomatis[k] = 'Otomatis ' + k;
delete otomatis.pekerjaan_penjamin;
delete otomatis.rekomendasi;
delete otomatis.deskripsi_usulan;
const gabungKurang = lib.gabungIsianTppV438(otomatis, {});
cek('otomatis dihitung lengkap, kurang hanya belum otomatis + PK',
  lib.fieldKurangTppV438(gabungKurang).map(k => k.kunci).join(',')
    === 'pekerjaan_penjamin,rekomendasi,deskripsi_usulan');
const gabungLengkap = lib.gabungIsianTppV438(otomatis, {
  pekerjaan_penjamin: 'Petani', rekomendasi: 'Layak PB',
  deskripsi_usulan: 'Usulan lengkap' });
cek('26 lengkap sesudah PK isi yang belum otomatis',
  lib.fieldKurangTppV438(gabungLengkap).length === 0
  && gabungLengkap.nama_klien === 'Otomatis nama_klien');
cek('server satu hitungan + tolak menyebut field kurang',
  server.includes('function isianDaftarSidangV461')
  && server.includes('function tolakIsianDaftarKurangV461')
  && server.includes('isian_kurang: kurang')
  && server.includes("'. Peserta belum bisa didaftarkan sebelum ' + jumlah"));
cek('semua pintu daftar server digerbang',
  ['kurangMobile', 'kurangDaftar', 'kurangAlur', 'kurangBaru']
    .every(n => server.includes('tolakIsianDaftarKurangV461(res, ' + n + ',')));
cek('insert peserta sendiri menolak kurang, tanpa fallback kosong',
  server.includes("const { isian, kurang, jenis_daftar } = isianDaftarSidangV461(s, l, form);")
  && !server.includes("info = db.prepare('INSERT INTO sidang_klien (sidang_id,litmas_id,klien_id) VALUES (?,?,?)')\n        .run(sid(s.id), sid(lit.id), sid(lit.klien_id));"));
cek('jadwal baru divalidasi sebelum jadwal dibuat',
  server.indexOf('const kurangBaru') < server.indexOf('const no = b.no_sidang', server.indexOf('const kurangBaru')));
cek('UI web tandai wajib + merah + sebut label',
  app.includes('isian wajib lengkap sebelum bisa didaftarkan')
  && app.includes('belum otomatis — wajib diisi PK')
  && app.includes('function tandaiKurangIsianTppV461')
  && app.includes("el.classList.toggle('invalid', kosong)")
  && app.includes("tandaiKurangIsianTppV461('ajk'")
  && app.includes("tandaiKurangIsianTppV461('ds'"));
cek('UI web rekomendasi + deskripsi wajib',
  (app.match(/Rekomendasi PK <span class="req">\*<\/span>/g) || []).length >= 3
  && (app.match(/Deskripsi usulan <span class="req">\*<\/span>/g) || []).length >= 3);
cek('mobile terima otomatis + hanya isi belum otomatis',
  server.includes('field_isian: jenisDaftarMobile ? jenisDaftarMobile.field')
  && server.includes('isian_otomatis: isianOtomatis')
  && mobileApi.includes("'?tugas_id=' + encodeURIComponent(tugasId)")
  && mobile.includes('Yang otomatis terisi tidak usah diisi lagi')
  && mobile.includes('fieldBelumOtomatis')
  && mobile.includes('isian: isianManual'));
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
