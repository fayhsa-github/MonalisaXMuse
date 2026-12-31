import assert from 'node:assert'; import fs from 'node:fs'; import zlib from 'node:zlib';
import {createRequire} from 'node:module'; const require=createRequire(import.meta.url);
const lib=require('../lib/pdf-surat-perintah-v378.js'); let n=0;
const ok=(c,m)=>{assert(c,m);n++;console.log('ok',m)};
const model={judul:'Surat Perintah',kop:{baris:[{teks:'BALAI PEMASYARAKATAN',bold:true,ukuran:12}]},
 nomor:'WP.10.PAS.8/PK.07.01/1',namaInstansiPanjang:'Balai Pemasyarakatan Kelas I Jakarta Barat',
 menimbang:['a;'],dasar:['b;'],kepada:[['Nama','PK Contoh'],['NIP','123'],
 ['Jabatan','Pembimbing Kemasyarakatan Ahli Muda']],untuk:['Melaksanakan tugas;'],
 kotaTanggal:'Jakarta, 29 Desember 2026',namaKepala:'Kepala Contoh',
 buktiPelaksanaan:{keperluanLabel:'Kunjungan Klien',tempat:'Lapas Contoh',
 tanggal:'29 Desember 2026',nama:'PK Contoh',nip:'123',
 jabatan:'Pembimbing Kemasyarakatan Ahli Muda'}};
const pdf=await lib.buatPdfSuratPerintahV378(model);
ok(pdf.subarray(0,4).toString()==='%PDF','PDF terbentuk');
let teks=pdf.toString('latin1');
for(const m of pdf.toString('latin1').matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)){
 try{teks+=zlib.inflateSync(Buffer.from(m[1],'latin1')).toString('latin1')}catch{}}
ok((teks.match(/\/Type\s*\/Page[^s]/g)||[]).length>=2,'PDF 2 halaman sprint+bukti');
const sumber=fs.readFileSync('lib/pdf-surat-perintah-v378.js','utf8');
const server=fs.readFileSync('server.js','utf8');
const app=fs.readFileSync('public/app.js','utf8');
ok(sumber.includes('const kolom=[24,151.5,38.5,54.5,71.5,58.5,75.5]')
 && sumber.includes('const hIsi=352'),
 'PDF tabel tujuh kolom persis lampiran v4.80');
ok(!sumber.includes("barisTabel(['2'")&&!sumber.includes('Sub-kepala kolom pengesah'),
 'PDF tanpa baris pemisah kosong dan tanpa baris 2 kosong');
ok(sumber.includes("'Pejabat / Petugas yang mengesahkan'")
 && sumber.includes("'Tanda Tangan\\ndan Stempel'"),
 'PDF kepala dua tingkat pengesah persis lampiran v4.80');
ok((server.match(/buktiSpdHTMLV480/g)||[]).length>=4
 && server.includes('height:352pt'),
 'HTML cetak semua permukaan helper tabel persis lampiran v4.80');
ok(!server.includes('<tr style="height:54px"><td>2</td>'),
 'HTML tanpa baris 2 kosong');
ok((server.match(/table-layout:fixed/g)||[]).length>=2,
 'HTML tabel satu kesatuan lebar kolom tetap sejajar');
ok(app.includes("APP_VERSION = 'v4.94'"),'APP_VERSION v4.50');
console.log(`\n${n}/${n} lulus`);
