// v4.94 — Daftar Klien: komentar kode tidak bocor ke tampilan.
// Fayhsa 31 Des 2026 12:34 WIB: teks "// v4.90 satu baris,
// label layanan" tampil berulang di atas tabel Daftar Klien
// karena komentar tertulis di dalam template HTML baris klien
// (di luar <td>), sehingga peramban mengangkatnya ke atas tabel
// sekali per baris.
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (n, ok, info='') => { ok ? lulus++ : gagal++;
  console.log((ok?'✓ ':'✗ ')+n+(ok?'':' '+String(info).slice(0,300))); };
const app = readFileSync('public/app.js','utf8');
try { execFileSync('node',['--check','public/app.js'],{stdio:'pipe'});
  cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek('APP_VERSION v4.96', app.includes("APP_VERSION = 'v4.98'"));
const tabel = app.slice(app.indexOf('function renderKlienTable'),
  app.indexOf('async function submitImportCSV'));
cek('baris klien tanpa teks komentar bocor',
  !tabel.includes('// v4.90 satu baris, label layanan<td>'));
cek('sel Layanan langsung diikuti sel PK',
  tabel.includes("join('')}</td><td>${esc(k.pk_nama || '-')}</td>"));
cek('komentar v4.90/v4.94 di luar template HTML',
  tabel.includes('// v4.90 satu klien satu baris, label layanan; v4.94'));
cek('label layanan tetap badge satu baris klien',
  tabel.includes('k.layanan_daftar') && tabel.includes('badge info'));
// Sapuan: tidak ada komentar "//" sesudah tag penutup di dalam
// template HTML mana pun (pola bocor yang sama) di web/server/lib.
const berkas = ['public/app.js','server.js',
  ...readdirSync('lib').filter(f=>f.endsWith('.js')).map(f=>'lib/'+f)];
const bocor = [];
for (const f of berkas) {
  readFileSync(f,'utf8').split('\n').forEach((baris,i) => {
    if (/>\s*\/\//.test(baris) && !baris.includes('https://'))
      bocor.push(f+':'+(i+1));
  });
}
cek('tidak ada komentar bocor sesudah tag di app/server/lib',
  bocor.length===0, bocor.join(', '));
console.log(`\n${lulus}/${lulus+gagal} lulus`);
process.exit(gagal?1:0);
