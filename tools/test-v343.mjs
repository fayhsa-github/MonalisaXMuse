// Uji v3.43 — submenu Admin API judul + ikon saja,
// transisi tab adaptif seperti HP (Fayhsa 24 Des 2026
// 03:14 WIB). Tanpa Playwright.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus=0,gagal=0;
const cek=(n,k)=>{k?lulus++:gagal++;console.log((k?'  PASS ':'  FAIL ')+n)};
const app=readFileSync('public/app.js','utf8');
const css=readFileSync('public/style.css','utf8');
const agents=readFileSync('AGENTS.md','utf8');
const arsip=readFileSync('AGENTS-arsip-riwayat.md','utf8');
const blok=css.slice(css.indexOf('v3.43 — submenu Admin API'));
try{execFileSync('node',['--check','public/app.js'],{stdio:'pipe'});cek('node --check app.js',true)}catch{cek('node --check app.js',false)}
cek('APP_VERSION v3.43 satu sumber',app.includes("const APP_VERSION = 'v3.43';")&&(app.match(/const APP_VERSION =/g)||[]).length===1);
cek('definisi v3.43 sesudah v3.42 + aturan hidup',arsip.indexOf('## Definisi v3.43')>arsip.indexOf('## Definisi v3.42')&&agents.includes('Admin API submenu judul + ikon saja (v3.43'));
cek('tab hanya ikon + label, tanpa chip/ringkasan info',
  app.includes('admin-submenu-ikon')&&app.includes('admin-submenu-label')
  &&!app.includes('admin-submenu-ringkas')&&!app.includes('afNavRingkas')&&!app.includes('AF_NAV_RINGKAS'));
cek('ringkasan status tetap di panel isi bawah',
  app.includes('class="admin-ringkas"')&&app.includes('function afTulisRingkas'));
cek('lima submenu + ikon + aria tetap',
  ['Komunikasi','Dokumen','AI','Tampilan Login','Catatan & Riwayat'].every(x=>app.includes("'"+x+"'"))
  &&app.includes('aria-label="Submenu Admin API"')&&app.includes('aria-current'));
cek('semua muat tanpa terpotong: nowrap, item fleksibel min-width 0',
  blok.includes('.admin-submenu-daftar{flex-wrap:nowrap;overflow:hidden')
  &&blok.includes('.admin-submenu-item{flex:1 1 0;min-width:0'));
cek('aktif melebar halus pastel navy-emas',
  blok.includes('.admin-submenu-item.active{flex-grow:1.35')
  &&blok.includes('box-shadow:inset 0 -3px 0 var(--gold')
  &&blok.includes('transition:flex-grow .38s cubic-bezier(.22,1,.36,1)'));
cek('HP tidak aktif ikon saja, aktif label melebar',
  blok.includes('@media(max-width:860px)')
  &&blok.includes('.admin-submenu-item:not(.active) .admin-submenu-label{max-width:0;opacity:0}')
  &&blok.includes('.admin-submenu-item.active .admin-submenu-label{max-width:180px;opacity:1}'));
cek('klik panel-saja tanpa refresh, pilihan diingat',
  app.includes('function gantiSubmenuAdmin')&&app.includes('pnl.hidden = !tampil')
  &&app.includes("localStorage.setItem('monalisa-admin-submenu', id)"));
cek('reduced-motion + cetak submenu sembunyi',
  blok.includes('@media(prefers-reduced-motion:reduce)')&&blok.includes('@media print'));
cek('kurung CSS seimbang',(css.match(/{/g)||[]).length===(css.match(/}/g)||[]).length);
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal?1:0);
