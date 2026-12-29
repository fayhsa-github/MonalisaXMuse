// v4.48 — Paket 1 audit UI/UX: kontras AA + tipografi satu tangga
// (Fayhsa 29 Des 2026 21:23 WIB memilih paket 1).
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
let lulus = 0, gagal = 0;
const cek = (nama, ok, info = '') => { ok ? lulus++ : gagal++;
  console.log((ok ? '✓ ' : '✗ ') + nama + (ok ? '' : ' ' + info)); };
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
try { execFileSync('node', ['--check', 'public/app.js'], { stdio: 'pipe' });
  cek('node --check app.js', true); }
catch { cek('node --check app.js', false); }
cek('APP_VERSION v4.50', app.includes("APP_VERSION = 'v4.64'"));

// --- Token v4.48 (blok terakhir menang atas blok tema lama) ---
const blok = css.slice(css.indexOf('/* v4.48 — Paket 1 audit'));
cek('blok v4.48 ada di akhir CSS', blok.length > 500);
const tokenDari = (teks, nama) => {
  const m = teks.match(new RegExp(nama.replace(/[-]/g, '\\-') + '\\s*:\\s*([^;}]+)'));
  return m ? m[1].trim() : null;
};
const terang = blok.match(/:root\{([^}]*)\}/)[1];
const gelap = blok.match(/html\[data-tema="gelap"\]\{([^}]*)\}/)[1];
for (const n of [12, 13, 15, 17, 20, 26, 34])
  cek(`token --fs-${n} = ${n}px`, tokenDari(terang, `--fs-${n}`) === `${n}px`);
cek('alias fs-h2/h3/stat ikut tangga',
  tokenDari(terang, '--fs-h2') === 'var(--fs-26)'
  && tokenDari(terang, '--fs-h3') === 'var(--fs-15)'
  && tokenDari(terang, '--fs-stat') === 'var(--fs-34)');
cek('dropdown ikut tangga (15/13)',
  tokenDari(terang, '--dd-font') === 'var(--fs-15)'
  && tokenDari(terang, '--dd-item-font') === 'var(--fs-13)');

// --- Kontras WCAG dihitung, bukan diklaim ---
const lum = (hex) => {
  const h = hex.replace('#', '');
  const rgb = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255)
    .map(x => x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
};
const rasio = (a, b) => {
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
const permukaanTerang = ['#FFFFFF', '#F7FAFD', '#F2F5FA', '#E9F1FC', '#D7E6F9',
  '#F7EFD2', '#E6F7EF', '#FEF3C7', '#FEE2E2', '#E0F2FE', '#EDE9FE'];
const permukaanGelap = ['#0B1526', '#13223C', '#16283F', '#1A2C4E', '#223863',
  '#332B12', '#0C2E22', '#33240A', '#3A1717', '#0C2A3D', '#271C45'];
const tokenTeks = ['--muted', '--faint', '--gold-text', '--emerald-text',
  '--amber-text', '--red-text', '--sky-text', '--violet-text'];
for (const t of tokenTeks) {
  const minT = Math.min(...permukaanTerang.map(bg => rasio(tokenDari(terang, t), bg)));
  const minG = Math.min(...permukaanGelap.map(bg => rasio(tokenDari(gelap, t), bg)));
  cek(`${t} terang AA di semua permukaan (min ${minT.toFixed(2)}:1)`, minT >= 4.5);
  cek(`${t} gelap AA di semua permukaan (min ${minG.toFixed(2)}:1)`, minG >= 4.5);
}
cek('emas identitas --gold tetap #c9a227 (latar/garis/aksen)',
  css.includes('--gold:#c9a227'));
cek('teks emas kecil memakai --gold-text',
  css.includes('.gold-text{color:var(--gold-text)}')
  && css.includes('.linklike{border:0;background:none;color:var(--gold-text)')
  && !css.includes('color:var(--gold-deep)'));
const goldPolosDiLuarLogin = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .filter(([, sel, isi]) => /(?<![-\w])color\s*:\s*var\(--gold\)/.test(isi) && !sel.includes('.auth-v8'));
cek('tidak ada teks color:var(--gold) di luar login', goldPolosDiLuarLogin.length === 0,
  goldPolosDiLuarLogin.map(m => m[1].trim().slice(-60)).join(' | '));
cek('placeholder kerja + tab-count tidak dilemahkan opacity',
  blok.includes('#appView ::placeholder,.modal ::placeholder{color:var(--faint);opacity:1}')
  && blok.includes('.tabs button .tab-count{opacity:1}'));

// --- Tipografi: permukaan kerja hanya tangga token ---
// Parser ringan: lacak tumpukan prelude (media/selector), lewati
// komentar dan string. Pengecualian bukan tipografi kerja:
// login, loading/cek sesi, dokumen/cetak, tooltip peta,
// inisial avatar, glif ikon.
const pengecualian = (sel, tumpukan) => {
  const s = sel.replace(/\s+/g, ' ');
  if (tumpukan.some(x => x.includes('@media print'))) return true;
  return s.includes('.auth-v8') || s.includes('.print-')
    || s.includes('.loading-') || s.includes('.cek-sesi')
    || s.includes('.peta-tt') || s.includes('.avatar')
    || s.includes('.mona-avatar-saya') || s.includes('.beban-nama i')
    || ['.icon-btn', '.empty .empty-ico', '.sukses-centang-v396'].includes(s.trim());
};
let tokenized = 0; const bocor = [];
{
  const tumpukan = []; let awal = 0; let state = null;
  const periksaSegmen = (seg, sel) => {
    for (const m of seg.matchAll(/font-size\s*:\s*([^;{}]+)/g)) {
      const v = m[1].trim();
      if (/^var\(--fs-(12|13|15|17|20|26|34)\)$/.test(v)) { tokenized++; continue; }
      if (['var(--dd-font)', 'var(--dd-item-font)', 'var(--fs-h2)',
        'var(--fs-h3)', 'var(--fs-stat)'].includes(v)) continue;
      if (!pengecualian(sel, tumpukan.slice(0, -1)))
        bocor.push(sel.replace(/\s+/g, ' ').trim().slice(-70) + ' => ' + v);
    }
  };
  for (let i = 0; i < css.length; i++) {
    const c = css[i];
    if (state === 'komentar') { if (css.startsWith('*/', i)) { state = null; i++; } continue; }
    if (state) { if (c === '\\') i++; else if (c === state) state = null; continue; }
    if (css.startsWith('/*', i)) { state = 'komentar'; i++; continue; }
    if (c === '"' || c === "'") { state = c; continue; }
    if (c === '{') { tumpukan.push(css.slice(awal, i)); awal = i + 1; }
    else if (c === ';') {
      if (tumpukan.length && !tumpukan[tumpukan.length - 1].trimStart().startsWith('@'))
        periksaSegmen(css.slice(awal, i), tumpukan[tumpukan.length - 1]);
      awal = i + 1;
    } else if (c === '}') {
      if (tumpukan.length) periksaSegmen(css.slice(awal, i), tumpukan[tumpukan.length - 1]);
      tumpukan.pop(); awal = i + 1;
    }
  }
}
cek(`font permukaan kerja bertoken tangga (${tokenized} deklarasi)`, tokenized >= 290);
cek('tidak ada ukuran font kerja di luar tangga', bocor.length === 0, bocor.slice(0, 8).join(' | '));
cek('tidak ada setengah piksel di permukaan kerja',
  !bocor.some(b => /\d+\.5px/.test(b)));
cek('inline JS kerja ikut tangga, pin peta pengecualian grafis',
  app.includes('style="font-size:var(--fs-20)"')
  && !app.includes('style="font-size:22px"'));

// --- Yang dilarang disentuh tetap utuh ---
cek('login tidak berubah (ukuran + token lama dikembalikan)',
  css.includes('.auth-v8 .kementerian span{display:block;font-size:12.5px')
  && css.includes('.auth-v8 .brand .tagline{font-size:11.5px')
  && blok.includes('.auth-v8{--muted:#5D6F8A; --faint:#8598B3; --gold-text:#8A6D10}'));
cek('logo login v4.47 tetap',
  css.includes('html[data-tema="terang"] .auth-v8 .kartu .logo-asli{filter:brightness(0)'));
cek('dokumen/cetak A4 tidak berubah',
  css.includes('.print-doc h3{color:#0B1F3A;font-size:14.5px')
  && css.includes('.print-table{width:100%;border-collapse:collapse;font-size:12.5px')
  && blok.includes('@media print{\n  :root{--muted:#5D6F8A'));

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
