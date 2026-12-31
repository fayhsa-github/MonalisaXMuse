// v4.57 — peran PEGAWAI bukan pejabat bukan PK (Fayhsa 29 Des 2026 22:42-22:44 WIB)
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus=0,gagal=0; const cek=(n,ok)=>{ok?lulus++:gagal++;console.log((ok?'✓ ':'✗ ')+n)};
const app=readFileSync('public/app.js','utf8'), server=readFileSync('server.js','utf8'), schema=readFileSync('db/schema.sql','utf8');
for(const f of ['public/app.js','server.js']){try{execFileSync('node',['--check',f],{stdio:'pipe'});cek('node --check '+f,true)}catch{cek('node --check '+f,false)}}
cek('APP_VERSION v4.57',app.includes("APP_VERSION = 'v5.04'"));
cek('PERAN_ALL ada PEGAWAI',server.includes("'PK', 'PEGAWAI', 'ADMIN_TU'"));
cek('deskripsi pegawai bukan pejabat bukan PK',server.includes('PEGAWAI: \'Fungsional Umum — bukan pejabat dan bukan PK'));
cek('matriks bawaan minimal dashboard/surat-perintah/kritik',server.includes("'dashboard':")&&server.includes("'PEGAWAI': [1, 0, 0, 0]")&&server.includes("'surat-keluar':")&&server.includes("'PEGAWAI': [0, 0, 0, 0]"));
cek('kritik-saran lantai termasuk PEGAWAI',server.includes("'PK', 'PEGAWAI']"));
cek('migrasi v4.57 rebuild users+hak_akses',server.includes('function migrateV457()')&&server.includes("for (const tabel of ['users', 'hak_akses'])"));
cek('schema segar CHECK PEGAWAI',schema.includes("'PK','PEGAWAI','ADMIN_TU'"));
cek('scope pegawai fail-closed tanpa fungsi',server.includes("user.peran === 'PEGAWAI'")&&server.includes('__TANPA_FUNGSI__'));
cek('persuratan saja tidak membuka peserta sidang',server.includes('persuratan saja tidak membuka peserta sidang'));
cek('peran tambahan operator persuratan/tpp + kasubsi registrasi',server.includes("PERAN_TAMBAHAN_BOLEH = ['KASUBSI_REGISTRASI', 'KASUBSI_BIMKEMAS', 'KASUBSI_BIMKER', 'OPERATOR_TPP', 'OPERATOR_PERSURATAN']"));
cek('UI kartu peran Fungsional Umum + petunjuk fungsi/tambahan',app.includes("PEGAWAI: { label: 'Fungsional Umum'")&&app.includes('Atur Fungsi Tugas (Operator Registrasi/TPP/Persuratan/Bimkemas/Bimker)'));
cek('UI fungsi turunan peran tambahan',app.includes('peran tambahan setara fungsi operatornya'));
cek('UI tab antrean sidang operator TPP tambahan',app.includes("peranTambahanSaya().some(t => ['OPERATOR_TPP'"));
cek('label peran Fungsional Umum server+UI',server.includes("PEGAWAI: 'Fungsional Umum'")&&app.includes("PEGAWAI: 'Fungsional Umum'"));
console.log(`\n${lulus}/${lulus+gagal} lulus`); process.exit(gagal?1:0);
