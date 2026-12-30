// v4.23 — Bukti Detail Tugas rapi + thumbnail foto.
// Screenshot Fayhsa 29 Des 2026 11:19 WIB.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus=0,gagal=0;
const cek=(n,ok,i='')=>{ok?lulus++:gagal++;console.log((ok?'✓ ':'✗ ')+n+(ok?'':' '+i));};
const app=readFileSync('public/app.js','utf8');
const server=readFileSync('server.js','utf8');
const css=readFileSync('public/style.css','utf8');
for(const f of ['public/app.js','server.js']){
  try{execFileSync('node',['--check',f],{stdio:'pipe'});cek('node --check '+f,true);}
  catch{cek('node --check '+f,false);}
}
cek('APP_VERSION v4.50',app.includes("APP_VERSION = 'v4.74'"));
cek('thumbnail klik pratinjau',app.includes('bukti-thumb-v423')
  && app.includes('data-preview-url="${esc(c.unduh_url)}"')
  && app.includes('<img src="${esc(c.thumb_url)}"'));
cek('chip ringkas satu baris tanpa dobel bukti',app.includes('bukti-chip-baris-v423')
  && !app.includes('✓ bukti') && !app.includes('Tahap bukti</span>'));
cek('server thumb_url tiga foto',(server.match(/thumb_url:/g)||[]).length===3);
cek('thumbnail gerbang dokumen sama + sharp',server.includes("req.query.thumb")
  && server.indexOf("bolehDiskusiAnev(req.user, lDok, false)")
     < server.indexOf("req.query.thumb")
  && server.includes("resize({ width: 160, height: 160, fit: 'cover' })"));
cek('css thumbnail + kanan sejajar + HP',css.includes('.bukti-thumb-v423{flex:0 0 auto;width:52px')
  && css.includes('.bukti-kanan-v423{flex:0 0 auto;flex-wrap:nowrap')
  && css.includes('padding-left:64px'));
cek('unduh + peta tetap',app.includes("'⬇ Unduh'")&&app.includes('📍 Peta'));
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal?1:0);
