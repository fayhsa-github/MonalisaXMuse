// v4.29 — Nomor Register Litmas satu istilah.
// Kata Fayhsa 29 Des 2026 12:01-12:02 WIB: kolom pertama
// menu Litmas harusnya nomor register Litmas, bukan nomor
// permintaan. Kolom Pemohon memuat instansi pemohon, nomor
// permintaan pemohon, tanggal permintaan, dan keterangan
// pemohon lain ringkas. Nomor pemohon tetap data asal.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama
    + (ok ? '' : ' ' + String(info).slice(0, 300))); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
const mobile = readFileSync('../monalisa-mobile/App.js', 'utf8');
for (const f of ['public/app.js', 'server.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.50', app.includes("APP_VERSION = 'v5.15'"));
cek('tidak ada label No/Nomor Permintaan di permukaan web',
  !/No Permintaan|Nomor Permintaan|no permintaan|nomor permintaan Litmas/.test(app));
cek('kolom pertama Litmas + cetak Nomor Register Litmas',
  (app.match(/<th>Nomor Register Litmas<\/th>/g) || []).length >= 4);
cek('pencarian Litmas + Anev nomor register Litmas',
  app.includes('nomor register Litmas…')
  && app.includes('nomor register Litmas / penulis…'));
cek('detail berlabel Nomor Register Litmas',
  app.includes('<dt>Nomor Register Litmas</dt>'));
cek('nomor pemohon tetap data asal di detail',
  app.includes('<dt>Nomor surat pemohon</dt>')
  && app.includes('(data asal)'));
const helper = app.slice(app.indexOf('function pemohonLitmasHTML'),
  app.indexOf('async function loadLitmasList'));
cek('kolom Pemohon: instansi + no permintaan + tgl permintaan',
  helper.includes('l.pemohon')
  && helper.includes('No. permintaan: ')
  && helper.includes('l.no_surat_permintaan')
  && helper.includes('Tgl permintaan: ')
  && helper.includes('l.tgl_permintaan'));
cek('kolom Pemohon: keterangan lain ringkas bila ada',
  helper.includes('Surat masuk: ')
  && helper.includes('Pelimpahan: ')
  && helper.includes('Diterima: '));
cek('daftar + cetak memakai pemohonLitmasHTML',
  (app.match(/pemohonLitmasHTML\(l\)/g) || []).length === 3);
cek('pencarian server: register + nomor pemohon asal ketemu',
  server.includes('l.no_surat_permintaan LIKE ?')
  && server.includes('l.no_surat_masuk LIKE ?')
  && server.includes('l.no_surat_pelimpahan LIKE ?'));
cek('pesan server satu istilah Nomor Register Litmas',
  server.includes('Nomor Register Litmas ${noPermintaan} sudah ada')
  && !server.includes('Nomor Permintaan Litmas'));
cek('mobile berlabel Nomor Register Litmas',
  mobile.includes("'  •  Nomor Register Litmas ' + x.litmas_no"));
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
