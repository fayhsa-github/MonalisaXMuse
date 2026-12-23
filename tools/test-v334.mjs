// v3.34 — titik carousel login rapi di bawah slide
// (Fayhsa 24 Des 2026 01:48 WIB). Sandbox tanpa Playwright.
import fs from 'node:fs';
const app = fs.readFileSync('public/app.js', 'utf8');
const css = fs.readFileSync('public/style.css', 'utf8');
const idx = fs.readFileSync('public/index.html', 'utf8');
const agents = fs.readFileSync('AGENTS.md', 'utf8');
const arsip = fs.readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
let lulus = 0, gagal = 0;
const cek = (nama, ok) => {
  if (ok) { lulus++; console.log('  ok  ' + nama); }
  else { gagal++; console.log('  GAGAL ' + nama); }
};
const blok = css.slice(css.indexOf('/* ---------- v3.34'));
const hitung = (s, re) => (s.match(re) || []).length;

console.log('== Versi + definisi ==');
cek('APP_VERSION v3.38', app.includes("const APP_VERSION = 'v3.41';"));
cek('AGENTS + arsip memuat v3.34',
  agents.includes('v3.34') && arsip.includes('## Definisi v3.34'));

console.log('== Dot di bawah slide, tidak menimpa ==');
cek('carousel flex column, dot aliran normal statis',
  blok.includes('.auth-v8 .carousel-login-v320{display:flex;flex-direction:column}')
  && blok.includes('.auth-v8 .carousel-titik-v320{position:static;z-index:auto;display:flex')
  && blok.includes('clear:both'));
cek('dot bukan absolut, tidak ada top/bottom penimpa',
  !/carousel-titik-v320\{[^}]*position:absolute/.test(blok)
  && !/carousel-dot-v334\{[^}]*position:absolute/.test(blok));
cek('markup login + ganti password: isi lalu titik di bawahnya',
  hitung(idx, /data-carousel-login/g) === 2
  && hitung(idx, /data-carousel-titik/g) === 2
  && idx.indexOf('carousel-isi-v320') < idx.indexOf('data-carousel-titik'));
cek('hidden tetap dihormati', blok.includes(
  '.auth-v8 .carousel-titik-v320[hidden]{display:none}'));

console.log('== Bentuk dot seragam ==');
cek('reset gaya tombol umum (appearance/padding/min/font)',
  blok.includes('appearance:none') && blok.includes('padding:0')
  && blok.includes('min-height:8px') && blok.includes('font-size:0')
  && blok.includes('border:0'));
cek('tidak aktif titik pastel 8px, aktif pill emas 24px',
  blok.includes('width:8px;min-width:8px;height:8px')
  && blok.includes('background:rgba(215,230,249,.55)')
  && blok.includes('button.carousel-dot-v334.aktif{width:24px;min-width:24px;background:var(--gold,#c9a227)}'));
cek('jarak rata + fokus terlihat',
  blok.includes('gap:8px') && blok.includes(':focus-visible')
  && blok.includes('outline-offset:3px'));

console.log('== Klik + aksesibilitas ==');
cek('dot berkelas carousel-dot-v334 + aria-current awal',
  app.includes("titik.className = 'carousel-dot-v334'")
  && app.includes("titik.setAttribute('aria-current', 'true')"));
cek('aria-label per slide + klik pindah slide tetap',
  app.includes("'Kutipan PASTI'") && app.includes("'Instagram Bapas Jakarta Barat ' + i")
  && app.includes("'Berita pemasyarakatan ' + i")
  && app.includes("titik.addEventListener('click', () => { tampilSlideV320(i);"));
cek('aria-current mengikuti slide aktif',
  app.includes("else t.removeAttribute('aria-current')"));

console.log('== Tinggi carousel tidak menimpa ==');
cek('tinggi = maks offset/scroll slide aktif',
  app.includes('Math.max(aktifSlide.offsetHeight || 0,')
  && app.includes('aktifSlide.scrollHeight || 0'));
cek('ukur ulang sesudah font termuat',
  app.includes('document.fonts.ready.then(() => sesuaikanTinggiCarouselV332())'));
cek('transisi tinggi v3.32 tetap',
  css.includes('.auth-v8 .carousel-isi-v320{transition:height .65s ease}'));

console.log('== Desktop + reduced-motion ==');
cek('fokus desktop, HP tidak diubah (tanpa max-width)',
  blok.includes('@media(min-width:861px)')
  && !blok.includes('@media(max-width:860px)'));
cek('reduced-motion dot tanpa transisi',
  blok.includes('@media(prefers-reduced-motion:reduce)')
  && blok.includes('button.carousel-dot-v334{transition:none}'));
cek('kurung CSS seimbang',
  hitung(css, /\{/g) === hitung(css, /\}/g));

console.log(`\nv3.34: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
