// v4.78 — UI/UX web wajib lapor kiosk satu layar
// (Fayhsa 30 Des 2026 21:11 WIB): satu page tanpa scroll
// responsive, tombol wajib lapor + kamera preview barcode
// dan foto semenarik mungkin, idle motion graphic logo.
// Logika scan/photo box/rekap v4.74 tidak berubah.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama
    + (ok ? '' : ' ' + String(info).slice(0, 500))); };
const app = readFileSync('public/app.js', 'utf8');
const html = readFileSync('public/wajiblapor.html', 'utf8');
try { execFileSync('node', ['--check', 'public/app.js'],
  { stdio: 'pipe' }); cek('node --check public/app.js', true); }
catch { cek('node --check public/app.js', false); }
cek('APP_VERSION v4.78', app.includes("APP_VERSION = 'v5.01'"));

// Satu layar tanpa scroll.
cek('body 100dvh overflow hidden',
  /body\{[^}]*height:100dvh;overflow:hidden/.test(html));
cek('main 100dvh overflow hidden',
  /main\{[^}]*height:100dvh[^}]*overflow:hidden/.test(html));
cek('layar flex min-height 0 overflow hidden',
  /\.layar\{[^}]*min-height:0[^}]*overflow:hidden/.test(html));
cek('tidak ada min-height 100vh lama yang memaksa scroll',
  !html.includes('min-height:100vh'));
cek('kamera flex mengisi sisa layar, video absolute cover',
  /\.bingkai-pindai\{[^}]*flex:1;min-height:0/.test(html)
  && /\.bingkai-pindai video\{position:absolute;inset:0;width:100%;height:100%;object-fit:cover\}/.test(html));
cek('rekap scroll hanya di dalam tabelnya',
  /#isiRekap\{[^}]*overflow:auto/.test(html));

// Responsive HP + layar pendek tetap satu page.
cek('breakpoint HP 900 + 560',
  html.includes('@media (max-width:900px)')
  && html.includes('@media (max-width:560px)'));
cek('breakpoint layar pendek 640 + 500',
  html.includes('@media (max-height:640px)')
  && html.includes('@media (max-height:500px)'));
cek('ukuran huruf clamp mengikuti viewport',
  (html.match(/clamp\(/g) || []).length >= 25);
cek('viewport-fit cover', html.includes('viewport-fit=cover'));

// Idle motion graphic + logo.
cek('idle dua kolom langkah + aturan',
  html.includes('diam-grid') && html.includes('kartu-langkah')
  && html.includes('Aturan wajib lapor'));
cek('motion graphic blob cincin partikel kilau',
  html.includes('class="blob a"') && html.includes('class="cincin a"')
  && html.includes('partikel') && html.includes('@keyframes kilau'));
cek('logo Monalisa + Kemenimipas di kepala',
  html.includes('src="/logo.svg"')
  && html.includes('src="/logo-kemenimipas.png"'));
cek('gerak dikurangi dihormati',
  html.includes('prefers-reduced-motion'));

// Tombol + kamera preview menarik.
cek('tombol Mulai Wajib Lapor besar berikon + kilau',
  html.includes('id="tombolMulai"') && html.includes('tombol-besar')
  && html.includes('Mulai Wajib Lapor'));
cek('bingkai kamera sudut emas + garis pindai + status',
  (html.match(/class="sudut /g) || []).length === 8
  && html.includes('garis-pindai') && html.includes('statusPindai')
  && html.includes('Kamera mencari barcode'));
cek('indikator progres Pindai Cocokkan Foto Selesai',
  html.includes('data-progres="1"') && html.includes('data-progres="2"')
  && html.includes('data-progres="3"')
  && html.includes("['Pindai', 'Cocokkan', 'Foto', 'Selesai']"));
cek('photo box cermin preview + capture cermin',
  html.includes('#videoFoto{transform:scaleX(-1)}')
  && html.includes('ctxFoto.scale(-1, 1)'));
cek('hitung mundur angka + bilah 10 detik + kilat foto',
  html.includes('id="angkaHitung"') && html.includes('id="bilahHitung"')
  && html.includes("bilah.style.transition = 'width 10s linear'")
  && html.includes('id="kilatFoto"'));
cek('kartu jadwal biodata menonjol',
  html.includes('.biodata div.jadwal')
  && html.includes("i === 6 ? ' class=\"jadwal\"'"));

// Logika v4.74 utuh: id, endpoint, timer, barcode sekali pakai.
for (const id of ['layarDiam', 'layarPindai', 'layarBiodata',
  'layarFoto', 'layarTerimaKasih', 'layarRekap', 'videoPindai',
  'videoFoto', 'hasilFoto', 'tombolAmbil', 'tombolUlangi',
  'tombolSelesai', 'kodeManual', 'tanggalRekap', 'isiRekap'])
  cek('id utuh #' + id, html.includes('id="' + id + '"'));
cek('endpoint scan/foto/rekap utuh',
  html.includes("fetch('/api/wajiblapor/scan'")
  && html.includes("fetch('/api/wajiblapor/foto'")
  && html.includes("'/api/wajiblapor/rekapitulasi?tanggal='"));
cek('timer photo box 10 detik + ulangi + terima kasih',
  html.includes('let sisa = 10')
  && html.includes('Foto Sudah Oke — Selesai')
  && html.includes('Terima kasih!'));
cek('jsQR cadangan + BarcodeDetector tetap',
  html.includes('/wajiblapor/jsqr.js')
  && html.includes('BarcodeDetector'));
console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
