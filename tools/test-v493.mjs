// v4.93 — Alur Proses Klien ujung Berakhir Bimbingan.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const lib = require('../lib/alur-proses-klien-v428.js');
let lulus = 0, gagal = 0;
const cek = (n, ok, info='') => { ok ? lulus++ : gagal++;
  console.log((ok?'✓ ':'✗ ')+n+(ok?'':' '+String(info).slice(0,300))); };
const app = readFileSync('public/app.js','utf8');
const server = readFileSync('server.js','utf8');
for (const f of ['public/app.js','server.js','lib/alur-proses-klien-v428.js']) {
  try { execFileSync('node',['--check',f],{stdio:'pipe'}); cek('node --check '+f,true); }
  catch { cek('node --check '+f,false); }
}
cek('APP_VERSION v4.93', app.includes("APP_VERSION = 'v4.95'"));
const label = a => a.tahap.map(t=>t.label).join('>');
for (const k of ['belum_aktif','aktif','berakhir','litmas_saja'])
  cek('urutan '+k+' ujung Berakhir Bimbingan',
    label(lib.alurProsesKlienV428({keaktifan:k}))
      === 'Registrasi>Program Aktif>Bimbingan>Berakhir Bimbingan');
const aktif = lib.alurProsesKlienV428({keaktifan:'aktif'});
cek('aktif: Bimbingan berjalan Aktif Bimbingan',
  aktif.tahap[2].keadaan==='berjalan'
  && aktif.tahap[2].keterangan==='Aktif Bimbingan');
cek('aktif: Berakhir Bimbingan masih menunggu',
  aktif.tahap[3].keadaan==='menunggu' && !aktif.tahap[3].keterangan);
const berakhir = lib.alurProsesKlienV428({keaktifan:'berakhir'});
cek('berakhir: semua selesai, ujung Berakhir — Arsip',
  berakhir.tahap.every(t=>t.keadaan==='selesai')
  && berakhir.tahap[3].keterangan==='Berakhir — Arsip');
const belum = lib.alurProsesKlienV428({keaktifan:'belum_aktif'});
cek('belum aktif: ujung menunggu Belum Aktif Bimbingan',
  belum.tahap[3].keadaan==='menunggu'
  && belum.tahap[3].keterangan==='Belum Aktif Bimbingan');
cek('tidak ada tahap Pembimbingan di alur proses',
  !lib.alurProsesKlienV428({keaktifan:'aktif'}).tahap
    .some(t=>t.label==='Pembimbingan'));
const stepper = app.slice(app.indexOf('function stepperHTML'),
  app.indexOf('function litmasStatusBadge'));
cek('fallback stepper ujung Berakhir Bimbingan',
  stepper.includes("label: 'Berakhir Bimbingan'")
  && !stepper.includes("label: 'Pembimbingan'"));
cek('server satu sumber alur_proses',
  server.includes('alur_proses: alurProsesKlienV428'));
console.log(`\n${lulus}/${lulus+gagal} lulus`);
process.exit(gagal?1:0);
