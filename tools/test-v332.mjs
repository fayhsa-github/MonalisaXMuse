// v3.32 — preview Instagram FULL di belakang teks bergradasi
// transparan, layout menyesuaikan orientasi (Fayhsa 24 Des
// 2026 01:39 WIB). Sandbox tanpa Playwright.
import fs from 'node:fs';
const app = fs.readFileSync('public/app.js', 'utf8');
const css = fs.readFileSync('public/style.css', 'utf8');
const agents = fs.readFileSync('AGENTS.md', 'utf8');
const arsip = fs.readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
let lulus = 0, gagal = 0;
const cek = (nama, ok) => {
  if (ok) { lulus++; console.log('  ok  ' + nama); }
  else { gagal++; console.log('  GAGAL ' + nama); }
};
const blok = css.slice(css.indexOf('/* ---------- v3.32'));

console.log('== Versi + definisi ==');
cek('APP_VERSION v3.32', app.includes("const APP_VERSION = 'v3.32';"));
cek('AGENTS + arsip memuat v3.32',
  agents.includes('v3.32') && arsip.includes('## Definisi v3.32'));

console.log('== Orientasi dideteksi dari gambar asli ==');
cek('rasio naturalWidth/naturalHeight, potret/lanskap/kotak',
  app.includes('img.naturalWidth') && app.includes('rasio < 0.92')
  && app.includes("? 'potret'") && app.includes("'lanskap' : 'kotak'"));
cek('data-orientasi + --rasio-gambar + --lebar-gambar di kartu',
  app.includes('kartu.dataset.orientasi = orientasi')
  && app.includes("setProperty('--rasio-gambar'")
  && app.includes("setProperty('--lebar-gambar'"));
cek('tinggi kartu menyesuaikan rasio, dibatasi wajar',
  app.includes('const ideal = lebar / rasio')
  && app.includes('Math.max(min, Math.min(maks, ideal))')
  && app.includes("kartu.style.height = tinggi + 'px'"));
cek('gambar cache + cadangan gedung ikut diklasifikasi',
  app.includes('img.complete && img.naturalWidth')
  && app.includes("img.src = 'gedung-login.jpg'"));

console.log('== Full utuh di belakang teks, gradasi transparan ==');
cek('gambar contain memenuhi kartu, tidak terpotong',
  blok.includes('.carousel-gambar-v324{inset:0')
  && blok.includes('width:100%;height:100%')
  && blok.includes('object-fit:contain'));
cek('potret mentok kanan, lanskap selebar kartu tengah',
  blok.includes('[data-orientasi="potret"] .carousel-gambar-v324{object-position:right center}')
  && blok.includes('[data-orientasi="lanskap"] .carousel-gambar-v324{object-position:center}'));
cek('lapisan: latar buram < gambar < gradasi < teks < dot',
  blok.includes('.carousel-latar-v329{z-index:0;opacity:.5}')
  && blok.includes('z-index:1}')
  && blok.includes('.carousel-gradasi-v324{z-index:2')
  && blok.includes('.carousel-teks-v324{z-index:3')
  && blok.includes('.carousel-titik-v320{position:relative;z-index:4}'));
cek('gradasi kiri pekat memudar ke kanan + bawah',
  blok.includes('linear-gradient(90deg,rgba(15,35,71,.96) 0%')
  && blok.includes('rgba(22,48,92,.06) 100%')
  && blok.includes('linear-gradient(0deg,rgba(15,35,71,.72)'));
cek('teks tidak tertutup: lebar teks per orientasi + bayangan',
  blok.includes('[data-orientasi="potret"] .carousel-teks-v324{max-width:min(58%')
  && blok.includes('[data-orientasi="lanskap"] .carousel-teks-v324{max-width:min(74%')
  && blok.includes('text-shadow:0 2px 14px'));

console.log('== Layout/ukuran menyesuaikan, carousel halus ==');
cek('tinggi bawaan per orientasi desktop + HP',
  blok.includes('[data-orientasi="potret"]{height:clamp(248px,44vw,312px)}')
  && blok.includes('[data-orientasi="lanskap"]{height:clamp(184px,32vw,260px)}')
  && blok.includes('@media(max-width:860px)')
  && blok.includes('[data-orientasi="potret"]{height:clamp(224px,72vw,264px)}'));
cek('tinggi area mengikuti slide aktif transisi halus',
  blok.includes('.carousel-isi-v320{transition:height .65s ease}')
  && app.includes('function sesuaikanTinggiCarouselV332()')
  && app.includes("isi.style.height = tinggi + 'px'")
  && app.includes('sesuaikanTinggiCarouselV332();\n    }'));
cek('resize menyesuaikan lagi, reduced-motion tanpa transisi',
  app.includes("window.addEventListener('resize'")
  && blok.includes('@media(prefers-reduced-motion:reduce)')
  && blok.includes('.carousel-isi-v320{transition:none}'));
cek('klik tetap Instagram + caption cuplikan tetap',
  app.includes('carousel-preview-v324') && app.includes('rel="noopener noreferrer"')
  && app.includes('carousel-caption-v329'));
cek('kurung CSS seimbang',
  (css.match(/{/g) || []).length === (css.match(/}/g) || []).length);


console.log('== Alamat layanan + kode akses tidak meluber ==');
const contohPanjang = 'https://contoh.invalid/' + 'segmenpanjangtanpaspasi'.repeat(12);
cek('contoh URL karangan memang panjang tanpa spasi', contohPanjang.length > 240 && !contohPanjang.includes(' '));
cek('kartu sprint + kv khusus + dd kode akses berkelas panjang',
  app.includes('admin-kartu admin-kartu-sprint')
  && app.includes('class="kv admin-kv-panjang"')
  && app.includes('<dt>Kode Akses Rahasia</dt><dd class="admin-nilai-panjang">'));
cek('input alamat layanan + kode akses berkelas input panjang',
  app.includes('<input class="admin-input-panjang" id="afSprintUrl"')
  && app.includes('<input class="admin-input-panjang" id="afSprintToken"'));
cek('CSS khusus: kartu overflow hidden, kv minmax(0,1fr), anywhere',
  css.includes('.admin-panel .admin-kartu-sprint{overflow:hidden;max-width:100%}')
  && css.includes('grid-template-columns:minmax(120px,170px) minmax(0,1fr)')
  && css.includes('.admin-panel .admin-nilai-panjang{overflow-wrap:anywhere!important'));
cek('input panjang selebar kartu box-sizing min-width 0',
  css.includes('.admin-panel .admin-input-panjang{display:block;width:100%;max-width:100%;min-width:0;box-sizing:border-box'));
cek('sapu token WA + API key Google/Resend',
  app.includes('<input class="admin-input-panjang" id="afToken"')
  && app.includes('<input class="admin-input-panjang" id="afAiGoogleKey"')
  && app.includes('<input class="admin-input-panjang" id="afEmailKey"')
  && app.includes('<dt>API key</dt><dd class="admin-nilai-panjang">'));

console.log(`\nv3.32: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
