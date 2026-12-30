// v4.58 — nama peran Pegawai menjadi Fungsional Umum (Fayhsa 29 Des 2026 22:45 WIB)
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus=0,gagal=0; const cek=(n,ok)=>{ok?lulus++:gagal++;console.log((ok?'✓ ':'✗ ')+n)};
const app=readFileSync('public/app.js','utf8'), server=readFileSync('server.js','utf8'), schema=readFileSync('db/schema.sql','utf8');
const agents=readFileSync('AGENTS.md','utf8'), glos=readFileSync('GLOSSARY.md','utf8');
for(const f of ['public/app.js','server.js']){try{execFileSync('node',['--check',f],{stdio:'pipe'});cek('node --check '+f,true)}catch{cek('node --check '+f,false)}}
cek('APP_VERSION v4.58',app.includes("APP_VERSION = 'v4.80'"));
cek('label UI kartu peran Fungsional Umum',app.includes("PEGAWAI: { label: 'Fungsional Umum'"));
cek('label matriks Hak Akses Fungsional Umum',app.includes("PEGAWAI: 'Fungsional Umum'"));
cek('label server Fungsional Umum',server.includes("PEGAWAI: 'Fungsional Umum'"));
cek('deskripsi peran Fungsional Umum',server.includes("PEGAWAI: 'Fungsional Umum — bukan pejabat dan bukan PK"));
cek('tidak ada label Pegawai tersisa UI/server',!app.includes("label: 'Pegawai'")&&!app.includes("PEGAWAI: 'Pegawai'")&&!server.includes("PEGAWAI: 'Pegawai'"));
cek('kode internal PEGAWAI tetap (migrasi aman, tanpa ubah DB)',server.includes("'PK', 'PEGAWAI', 'ADMIN_TU'")&&schema.includes("'PK','PEGAWAI','ADMIN_TU'"));
cek('matriks PEGAWAI tetap minimal',server.includes("'PEGAWAI': [1, 0, 0, 0]")&&server.includes("'PEGAWAI': [0, 0, 0, 0]"));
cek('scope fail-closed tetap',server.includes("user.peran === 'PEGAWAI'")&&server.includes('__TANPA_FUNGSI__'));
cek('dokumen AGENTS+GLOSSARY Fungsional Umum',agents.includes('Peran Fungsional Umum')&&glos.includes('**Fungsional Umum**'));
console.log(`\n${lulus}/${lulus+gagal} lulus`); process.exit(gagal?1:0);
