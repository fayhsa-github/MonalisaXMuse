// v4.28 — Alur Proses Klien penanda aktif/belum saja.
// Kata Fayhsa 29 Des 2026 11:56-11:57 WIB: urutan lama
// Registrasi-Litmas-Rekomendasi-Sidang TPP-Program Aktif-
// Bimbingan-Pembimbingan tidak nyambung karena Litmas dan
// Sidang TPP bisa lebih dari satu; tiap Litmas hanya di
// Alur Litmas, Alur Proses Klien cukup Registrasi ->
// Program Aktif -> Bimbingan -> Pembimbingan.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const lib = require('../lib/alur-proses-klien-v428.js');
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama
    + (ok ? '' : ' ' + String(info).slice(0, 300))); };
const app = readFileSync('public/app.js', 'utf8');
const server = readFileSync('server.js', 'utf8');
for (const f of ['public/app.js', 'server.js',
  'lib/alur-proses-klien-v428.js']) {
  try { execFileSync('node', ['--check', f], { stdio: 'pipe' });
    cek('node --check ' + f, true); }
  catch { cek('node --check ' + f, false); }
}
cek('APP_VERSION v4.50', app.includes("APP_VERSION = 'v5.16'"));
const label = a => a.tahap.map(t => t.label).join('>');
cek('urutan cukup Registrasi>Program Aktif>Bimbingan>Berakhir Bimbingan',
  label(lib.alurProsesKlienV428({ keaktifan: 'belum_aktif' }))
    === 'Registrasi>Program Aktif>Bimbingan>Berakhir Bimbingan');
cek('tanpa Litmas/Rekomendasi/Sidang TPP di alur proses',
  !/Litmas|Rekomendasi|Sidang/.test(
    JSON.stringify(lib.alurProsesKlienV428({ keaktifan: 'aktif' }))));
const belum = lib.alurProsesKlienV428({ keaktifan: 'belum_aktif' });
cek('belum aktif: registrasi selesai, sisanya menunggu + label',
  belum.status_aktif === 'belum_aktif'
  && belum.tahap[0].keadaan === 'selesai'
  && belum.tahap.slice(1).every(t => t.keadaan === 'menunggu')
  && belum.tahap[3].keterangan === 'Belum Aktif Bimbingan');
const aktif = lib.alurProsesKlienV428({ keaktifan: 'aktif' });
cek('aktif: program selesai, bimbingan berjalan, berakhir menunggu',
  aktif.status_aktif === 'aktif'
  && aktif.tahap[1].keadaan === 'selesai'
  && aktif.tahap[2].keadaan === 'berjalan'
  && aktif.tahap[2].keterangan === 'Aktif Bimbingan'
  && aktif.tahap[3].keadaan === 'menunggu');
const berakhir = lib.alurProsesKlienV428({ keaktifan: 'berakhir' });
cek('berakhir: semua selesai + label arsip',
  berakhir.tahap.every(t => t.keadaan === 'selesai')
  && berakhir.tahap[3].keterangan === 'Berakhir — Arsip');
cek('multi Litmas tidak mengubah alur proses (episode di Alur Litmas)',
  JSON.stringify(lib.alurProsesKlienV428({
    keaktifan: 'belum_aktif',
    litmas: [{ id: 1 }, { id: 2 }, { id: 3 }] }))
  === JSON.stringify(belum));
cek('server satu sumber keaktifan turunan',
  server.includes('alur_proses: alurProsesKlienV428')
  && server.includes('keaktifan: klienKeaktifan(k.id)'));
const stepper = app.slice(app.indexOf('function stepperHTML'),
  app.indexOf('function litmasStatusBadge'));
cek('stepper membaca alur_proses tanpa tahap Litmas/TPP',
  stepper.includes('alur_proses')
  && !stepper.includes("'Litmas'") && !stepper.includes("'Sidang TPP'"));
console.log(`\n${lulus}/${lulus + gagal} lulus`);
process.exit(gagal ? 1 : 0);
