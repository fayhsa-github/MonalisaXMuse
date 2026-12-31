// v4.85 — efek animasi Mobile (Fayhsa 31 Des 2026 02:32 WIB,
// lanjutan 9 library animasi v4.84 web): easing pegas satu
// rasa, saklar pegas, angka bergulir per digit, salin jadi
// centang, chevron section berputar. Native Animated bawaan
// React Native, tanpa dependensi baru, warna kontras
// terang/gelap, reduced-motion dihormati.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus=0,gagal=0;
const cek=(n,ok,i='')=>{ok?lulus++:gagal++;console.log((ok?'✓ ':'✗ ')+n+(ok?'':' '+i));};
const app=readFileSync('public/app.js','utf8');
const mob=readFileSync('../monalisa-mobile/App.js','utf8');
const pkg=readFileSync('../monalisa-mobile/package.json','utf8');
cek('APP_VERSION v4.85',app.includes("APP_VERSION = 'v5.01'"));
cek('token easing standar + pegas persis web v4.84',
  mob.includes('Easing.bezier(0.22, 1, 0.36, 1)')
  && mob.includes('Easing.bezier(0.34, 1.56, 0.64, 1)'));
cek('Muncul layar/kartu easing standar',
  mob.includes('easing: EASE_STANDAR_V485'));
cek('angka bergulir per digit odometer + aria + bukan angka apa adanya',
  mob.includes('function AngkaBergulir') && mob.includes('function DigitBergulir')
  && mob.includes('accessibilityLabel={teks}')
  && mob.includes("/^\\d+$/"));
cek('KartuAngka Beranda memakai AngkaBergulir',
  mob.includes('<AngkaBergulir angka={teksAman(angka)}'));
cek('saklar pegas thumb meluncur + centang + peran switch',
  mob.includes('function SaklarPegas')
  && mob.includes('accessibilityRole="switch"')
  && mob.includes('accessibilityState={{ checked: !!nilai }}')
  && mob.includes('<SaklarPegas nilai={biometrikAktif}'));
cek('Switch bawaan tidak dipakai lagi untuk biometrik',
  !mob.includes('<Switch'));
cek('salin jadi centang clipboard bawaan + kembali sesaat',
  mob.includes('function TombolSalin')
  && mob.includes('Clipboard.setString')
  && mob.includes("tersalin ? 'Tersalin' : 'Salin'")
  && mob.includes('setTimeout(() => setTersalin(false), 1800)'));
cek('tombol salin nomor sprint Detail Tugas + daftar Surat Perintah',
  mob.includes('label="Salin nomor sprint"')
  && mob.includes('label="Salin nomor surat perintah"'));
cek('chevron section Langkah/Checkpoint berputar pegas + rincian Muncul',
  (mob.match(/<ChevronPegas/g)||[]).length===2
  && mob.includes('<Muncul><View style={g.seksiRincian}>'));
cek('kontras saklar/salin terang-gelap dari palet tema',
  mob.includes('backgroundColor: nilai ? w.emas : w.garisIsian')
  && mob.includes('color={w.emas}')
  && mob.includes('borderColor: tersalin ? w.hijauTeks : w.garisIsian')
  && mob.includes('color: tersalin ? w.hijauTeks : w.aksen'));
cek('reduced-motion mematikan animasi baru',
  (mob.match(/kurangiGerak/g)||[]).length>=10
  && mob.includes('if (kurangiGerak) { nilai.setValue(digit); return; }')
  && mob.includes('if (kurangiGerak) { geser.setValue(nilai ? 1 : 0); return; }'));
cek('tanpa dependensi animasi/clipboard baru',
  !/expo-clipboard|react-native-reanimated|motion|number-flow/i.test(pkg));
cek('penanda bundle efek animasi mobile',
  mob.includes('Bundle 31 Des 2026 · efek animasi mobile'));
try{
  execFileSync('node',['-e',
    "const b=require('./node_modules/@babel/core');"
    +"const fs=require('fs');"
    +"b.transformSync(fs.readFileSync('App.js','utf8'),"
    +"{configFile:'./babel.config.js',filename:'App.js'});"],
    {cwd:'../monalisa-mobile',stdio:'pipe'});
  cek('Babel parse App.js Mobile',true);
}catch(e){cek('Babel parse App.js Mobile',false,String(e).slice(0,200));}
console.log(`\n${lulus}/${lulus+gagal} lulus`);
process.exit(gagal?1:0);
