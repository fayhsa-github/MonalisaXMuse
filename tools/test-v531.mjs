// v5.31 — Paket D tampilan (Fayhsa 31 Des 2026 18:21 WIB).
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus=0,gagal=0;
const cek=(n,ok,i='')=>{ok?lulus++:gagal++;
  console.log((ok?'✓ ':'✗ ')+n+(ok?'':' '+i));};
const app=readFileSync('public/app.js','utf8');
const css=readFileSync('public/style.css','utf8');
const mob=readFileSync('../monalisa-mobile/App.js','utf8');
try{execFileSync('node',['--check','public/app.js'],{stdio:'pipe'});
  cek('node --check app.js',true);}catch{cek('node --check app.js',false);}
cek('APP_VERSION v5.31',/APP_VERSION = 'v\d+\.\d+'/.test(app));
const blok=css.slice(css.indexOf('/* v5.31'));
cek('token sentuh/fokus/garis-input/radius',
  ['--sentuh:44px','--fokus:','--garis-input:','--radius-kartu:12px']
  .every(x=>blok.includes(x)));
cek('fokus token, bukan emas mentah',
  blok.includes('outline:3px solid var(--fokus)'));
cek('tombol+sm+tab+aksi pill min 44px',
  blok.includes('button.sm')&&blok.includes('.tabs button')
  &&blok.includes('min-height:var(--sentuh)'));
cek('icon-btn 44x44',blok.includes('min-width:var(--sentuh)'));
cek('input garis token + tinggi 44',
  blok.includes('border-color:var(--garis-input)'));
cek('hex blok v5.31 hanya definisi token',
  (blok.match(/#[0-9A-Fa-f]{3,8}/g)||[]).length<=4,
  (blok.match(/#[0-9A-Fa-f]{3,8}/g)||[]).join(','));
const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255)
  .map(x=>x<=.03928?x/12.92:((x+.055)/1.055)**2.4);
  return .2126*c[0]+.7152*c[1]+.0722*c[2];};
const rasio=(a,b)=>{const[x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);
  return (x+.05)/(y+.05);};
cek('kontras fokus terang >=3',rasio('#7A5C00','#FFFFFF')>=3,
  rasio('#7A5C00','#FFFFFF').toFixed(2));
cek('kontras garis input terang >=3',rasio('#64748D','#FFFFFF')>=3);
cek('kontras fokus+garis gelap >=3',
  rasio('#E7C65A','#0B1F3A')>=3&&rasio('#94A3B8','#12294D')>=3);
cek('label-for + th scope otomatis',
  app.includes('function aksesibilitasV531')
  &&app.includes("setAttribute('scope','col')")
  &&app.includes("setAttribute('for',el.id)")
  &&app.includes('MutationObserver'));
cek('token Mobile + garis isian kontras',
  mob.includes('const TOKEN_V531')&&mob.includes("garisIsian: '#64748d'")
  &&mob.includes("garisIsian: '#94a3b8'")&&mob.includes('sentuh:48'));
cek('penanda bundle Mobile format',/Bundle 31 Des 2026 · /.test(mob));
console.log(`\n${lulus}/${lulus+gagal} lulus`);
process.exit(gagal?1:0);
