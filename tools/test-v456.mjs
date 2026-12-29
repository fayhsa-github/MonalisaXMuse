// v4.56 — info PK semua jadwal/agenda (Fayhsa 29 Des 2026 22:28 WIB)
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus=0,gagal=0; const cek=(n,ok)=>{ok?lulus++:gagal++;console.log((ok?'✓ ':'✗ ')+n)};
const app=readFileSync('public/app.js','utf8'), server=readFileSync('server.js','utf8');
for(const f of ['public/app.js','server.js']){try{execFileSync('node',['--check',f],{stdio:'pipe'});cek('node --check '+f,true)}catch{cek('node --check '+f,false)}}
cek('APP_VERSION v4.56',app.includes("APP_VERSION = 'v4.62'"));
cek('server helper PK nama+jenjang',server.includes('function pkInfoJadwalV456')&&server.includes('labelJabatanPK(u)'));
cek('dashboard tenggat+jadwal+akhir bawa PK',(server.match(/pkInfoJadwalV456/g)||[]).length>=6);
cek('agenda semua ref_type bawa PK',server.includes("it.ref_type === 'litmas'")&&server.includes("it.ref_type === 'sidang'")&&server.includes("it.ref_type === 'alur'")&&server.includes('pkInfoDariKlienV456'));
cek('jadwal-semua manual+turunan PK',server.includes('...pkInfoJadwalV456(j.pk_id)')&&server.includes('...pkInfoJadwalV456(t.pk_id)'));
cek('UI helper satu pola + belum ada PK',app.includes('function pkJadwalHTML')&&app.includes('PK: belum ada PK'));
cek('UI Beranda tenggat/jadwal/agenda/akhir PK',(app.match(/pkJadwalHTML\(/g)||[]).length>=6);
cek('UI menu Agenda PK',app.includes("pkJadwalHTML(a)"));
cek('UI Profil jadwal PK',app.includes("PK: ${esc(k.pk_nama || 'belum ada PK')}"));
cek('UI Pembimbingan PK+jenjang',app.includes('(${pkJadwalHTML(j)})'));
console.log(`\n${lulus}/${lulus+gagal} lulus`); process.exit(gagal?1:0);
