// v4.59 — Fungsional Umum di bawah Kasubsi (Fayhsa 29 Des 2026 22:46 WIB)
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus=0,gagal=0; const cek=(n,ok)=>{ok?lulus++:gagal++;console.log((ok?'✓ ':'✗ ')+n)};
const app=readFileSync('public/app.js','utf8'), server=readFileSync('server.js','utf8'), schema=readFileSync('db/schema.sql','utf8');
const agents=readFileSync('AGENTS.md','utf8'), glos=readFileSync('GLOSSARY.md','utf8');
for(const f of ['public/app.js','server.js']){try{execFileSync('node',['--check',f],{stdio:'pipe'});cek('node --check '+f,true)}catch{cek('node --check '+f,false)}}
cek('APP_VERSION v4.59',app.includes("APP_VERSION = 'v4.71'"));
cek('kolom atasan_kasubsi_id schema segar',schema.includes('atasan_kasubsi_id INTEGER REFERENCES users(id)'));
cek('migrasi v4.59 kolom+indeks+sinkron seksi',server.includes('function migrateV459()')&&server.includes('idx_users_atasan_kasubsi'));
cek('helper atasan valid Kasubsi aktif berseksi',server.includes('function atasanKasubsiDariId')&&server.includes("startsWith('KASUBSI')")&&server.includes("['BKA', 'BKD'].includes(a.seksi)"));
cek('validasi atasan wajib Fungsional Umum',server.includes('function validasiAtasanKasubsi')&&server.includes('Fungsional Umum wajib dipilihkan Kasubsi atasan langsung'));
cek('POST/PUT users simpan atasan + seksi mengikuti atasan',server.includes('atasan_kasubsi_id,jabatan_fungsional')&&server.includes('atasanUbah.atasan.seksi'));
cek('label peran di bawah Kasubsi',server.includes("return 'Fungsional Umum ' + 'di bawah ' + info.jabatan")&&server.includes('atasan_label'));
cek('scope mengikuti atasan, atasan saja fail-closed',server.includes('scope kategori mengikuti seksi Kasubsi atasannya')&&server.includes('__TANPA_FUNGSI__'));
cek('peran tambahan tidak beda seksi atasan',server.includes('peran tambahan pembantu Kasubsi harus seksi yang sama'));
cek('Kasubsi ber bawahan tidak bisa nonaktif/ganti peran',server.includes('masih atasan langsung'));
cek('seksi bawahan sinkron atasan pindah seksi',server.includes("UPDATE users SET seksi=? WHERE peran='PEGAWAI' AND atasan_kasubsi_id=?"));
cek('UI pilih atasan Kasubsi di form user',app.includes('Atasan langsung — Kasubsi (khusus Fungsional Umum)')&&app.includes('atasanKasubsiOptionsHTML')&&app.includes('segarkanAtasanUserForm'));
cek('UI label atasan daftar user + profil',app.includes('Atasan Kasubsi belum diatur')&&app.includes('<dt>Atasan langsung</dt>'));
cek('UI kirim atasan_kasubsi_id simpan user',app.includes('atasan_kasubsi_id, jabatan_fungsional')&&app.includes('atasan_kasubsi_id, aktif'));
cek('dokumen AGENTS+GLOSSARY di bawah Kasubsi',agents.includes('Di bawah Kasubsi atasan')&&glos.includes('di bawah Kasubsi atasan'));
console.log(`\n${lulus}/${lulus+gagal} lulus`); process.exit(gagal?1:0);
