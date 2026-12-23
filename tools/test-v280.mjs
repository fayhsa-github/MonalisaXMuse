// Uji v2.80 — Daftar Klien: registrasi dibatalkan tidak
// menyembunyikan klien; pencarian nama/nomor menemukan klien
// antrean registrasi aktif; daftar default tetap menyembunyikan
// antrean. Data samaran, sandbox kosong.
// Jalankan: node tools/test-v280.mjs
import { readFileSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, existsSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
let lulus=0,gagal=0;
const cek=(n,k,i='')=>{ if(k){lulus++;console.log('  PASS '+n);} else {gagal++;console.log('  FAIL '+n+' '+String(i).slice(0,400));} };
const tidur=ms=>new Promise(r=>setTimeout(r,ms));
const akar=process.cwd();
const srv=readFileSync('server.js','utf8'), app=readFileSync('public/app.js','utf8');
const agents=readFileSync('AGENTS.md','utf8'), arsip=readFileSync('AGENTS-arsip-riwayat.md','utf8');
cek('APP_VERSION v2.80', app.includes("const APP_VERSION = 'v3.08';"));
cek('predikat antrean memeriksa dibatalkan_pada', srv.includes("AND r.dibatalkan_pada IS NULL"));
cek('pencarian melewati penyembunyian antrean', srv.includes('// v2.80 — pencarian nama/nomor tetap menemukan'));
cek('definisi v2.80 di arsip sesudah v2.79 + aturan hidup', arsip.indexOf('## Definisi v2.80')>arsip.indexOf('## Definisi v2.79') && agents.includes('v2.80'));

const dir=mkdtempSync(path.join(tmpdir(),'monalisa-v280-'));
for(const f of ['server.js','hari-libur-skb-2026-2027.json']) cpSync(path.join(akar,f),path.join(dir,f));
for(const d of ['lib','db','public']) cpSync(path.join(akar,d),path.join(dir,d),{recursive:true});
mkdirSync(path.join(dir,'tools'),{recursive:true});
if(existsSync(path.join(akar,'tools','seed-ref-tindak-pidana.json'))) cpSync(path.join(akar,'tools','seed-ref-tindak-pidana.json'),path.join(dir,'tools','seed-ref-tindak-pidana.json'));
mkdirSync(path.join(dir,'data'),{recursive:true}); mkdirSync(path.join(dir,'uploads'),{recursive:true});
symlinkSync(path.join(akar,'node_modules'),path.join(dir,'node_modules'));
const port=33100+Math.floor(Math.random()*200);
const env={...process.env,PORT:String(port),SESSION_SECRET:'uji-v280-rahasia-sandbox'};
delete env.MONALISA_MODE_SIMULASI; delete env.MONALISA_CONFIG_INSTANSI;
const anak=spawn('node',['server.js'],{cwd:dir,env,stdio:['ignore','pipe','pipe']});
let out=''; anak.stdout.on('data',d=>out+=d); anak.stderr.on('data',d=>out+=d);
const base=`http://localhost:${port}`;
try{
  for(let i=0;i<240;i++){ try{const r=await fetch(base+'/'); if(r.ok)break;}catch{} await tidur(500); }
  await tidur(300);
  // seed klien samaran + registrasi DITERIMA aktif
  const db=new DatabaseSync(path.join(dir,'data','monalisa.db'));
  const info=db.prepare("INSERT INTO klien (nama,kategori,jenis_program,status,no_registrasi) VALUES ('Klien Uji Antrean280','Dewasa','CB','Pembimbingan','REG-2026-280280')").run();
  const kid=Number(info.lastInsertRowid);
  const reg=db.prepare("INSERT INTO registrasi (klien_id,jenis_masuk,tahap,tgl_diterima) VALUES (?,'PERMINTAAN_LITMAS','DITERIMA','2026-12-21')").run(kid);
  const rid=Number(reg.lastInsertRowid);
  db.close();
  async function login(u,p){ const r=await fetch(base+'/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:u,password:p})});
    return {ok:r.ok,cookie:(r.headers.getSetCookie?r.headers.getSetCookie():[]).map(c=>String(c).split(';')[0]).join('; '),body:await r.json().catch(()=>({}))}; }
  let admin=await login('admin','admin123');
  if(admin.ok&&admin.body.user&&admin.body.user.must_change_password){
    await fetch(base+'/api/change-password',{method:'POST',headers:{'Content-Type':'application/json',Cookie:admin.cookie},body:JSON.stringify({lama:'admin123',baru:'admin123X1'})});
    admin=await login('admin','admin123X1');
  }
  cek('login admin sandbox', admin.ok);
  const ambil=async(qs)=>{ const r=await fetch(base+'/api/klien'+qs,{headers:{Cookie:admin.cookie}}); const j=await r.json().catch(()=>[]); const arr=Array.isArray(j)?j:(j.data||j.klien||[]); return arr; };
  const ada=arr=>arr.some(k=>String(k.id)===String(kid));
  cek('antrean aktif: tidak tampil di daftar default', !ada(await ambil('?keaktifan=semua')));
  cek('antrean aktif: tampil saat dicari nama', ada(await ambil('?q='+encodeURIComponent('Antrean280'))));
  cek('antrean aktif: tampil saat dicari nomor', ada(await ambil('?q=280280')));
  cek('antrean=1 tetap menampilkan antrean', ada(await ambil('?antrean=1')));
  // batalkan registrasi langsung di DB (tahap tetap DITERIMA)
  const db2=new DatabaseSync(path.join(dir,'data','monalisa.db'));
  db2.prepare("UPDATE registrasi SET dibatalkan_pada=datetime('now','localtime'),alasan_pembatalan='uji' WHERE id=?").run(rid);
  db2.close();
  cek('sesudah dibatalkan: tampil lagi di daftar default', ada(await ambil('?keaktifan=semua')));
  cek('sesudah dibatalkan: tidak lagi di antrean=1', !ada(await ambil('?antrean=1')));
} finally { anak.kill('SIGTERM'); await tidur(500); if(anak.exitCode===null) anak.kill('SIGKILL'); }
console.log(`\nv2.80: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal?1:0);
