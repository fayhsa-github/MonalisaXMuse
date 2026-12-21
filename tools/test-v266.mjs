// Uji v2.66 — tooltip Peta Sebaran menempel di pinggir frame
// peta + garis penghubung ke pin (Fayhsa: "Sekalain aja
// tooltipnya di pinggir frame mapnya"). Sisi frame berlawanan
// pin, berlaku tooltip pin, hover poligon, dan rotasi saat
// peta diam. Bentuk kotak halus + balloon bouncing tetap.
// Login/loading tidak disentuh.
// Jalankan: node tools/test-v266.mjs
import { readFileSync } from 'node:fs';
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${String(info).slice(0, 300)}`); }
}
const app = readFileSync('public/app.js', 'utf8');
const css = readFileSync('public/style.css', 'utf8');
const agents = readFileSync('AGENTS.md', 'utf8');
const arsip = readFileSync('AGENTS-arsip-riwayat.md', 'utf8');
const blok = css.slice(css.indexOf('v2.66 — Tooltip Peta Sebaran di pinggir frame'));
const ttFn = app.slice(app.indexOf('function petaTooltipHTML'),
  app.indexOf('function petaPin'));

cek('APP_VERSION v2.66', app.includes("const APP_VERSION = 'v2.66';"));
cek('definisi v2.66 di arsip sesudah v2.65 + aturan hidup pinggir frame',
  arsip.indexOf('## Definisi v2.66') > arsip.indexOf('## Definisi v2.65')
  && agents.includes('Tooltip di\n  pinggir frame + garis penghubung (v2.66'));
cek('blok CSS v2.66 ada di akhir sesudah v2.65',
  blok.length > 0 && css.indexOf('v2.66 — Tooltip Peta Sebaran di pinggir frame')
    > css.indexOf('v2.65 — Tooltip Peta Sebaran'));

// 1. Pinggir frame sisi berlawanan pin, bukan samping/atas pin
cek('overlay sendiri di kontainer peta (kotak + garis SVG), bukan tooltip Leaflet',
  app.includes("wadah.querySelector(':scope > .peta-tt-frame-v266')")
  && app.includes("document.createElementNS('http://www.w3.org/2000/svg', 'svg')")
  && !app.includes('bindTooltip') && !app.includes('openTooltip')
  && !app.includes('closeTooltip') && !app.includes('PETA_TT_OPSI')
  && !app.includes("direction: 'auto'") && !app.includes("direction: 'top'"));
cek('sisi frame berlawanan pin: paruh kiri -> kanan, paruh kanan -> kiri',
  app.includes('const diKanan = kepala.x < w / 2; // sisi frame berlawanan pin')
  && app.includes('const kiri = diKanan ? Math.max(tepi, w - tepi - lebar) : tepi;'));
cek('vertikal kira-kira sejajar pin, dijaga di dalam frame',
  app.includes('const atas = Math.min(Math.max(tepi, kepala.y - tinggi / 2), Math.max(tepi, h - tepi - tinggi));')
  && app.includes("const PETA_TT_FRAME_V266 = { jarakTepi: 10, kepalaPin: 18 };"));
cek('posisi dari koordinat layar pin terhadap ukuran kontainer',
  app.includes('const ukuran = PETA.map.getSize(), w = ukuran.x, h = ukuran.y;')
  && app.includes('const titik = PETA.map.latLngToContainerPoint(a.latlng);'));

// 2. Garis penghubung pin -> kotak di pinggir frame
cek('garis SVG tipis agak transparan + titik di kepala pin, tidak menangkap klik',
  blok.includes('.peta-tt-garis-v266{position:absolute;inset:0;')
  && blok.includes('pointer-events:none')
  && blok.includes('.peta-tt-garis-utama-v266{stroke:rgba(255,215,94,.85);stroke-width:1.6;')
  && blok.includes('.peta-tt-garis-titik-v266{fill:#FFD75E;stroke:#0B1F3A;stroke-width:1.5}')
  && app.includes("'<circle class=\"peta-tt-garis-titik-v266\" r=\"3.5\"></circle>'"));
cek('garis dari kepala pin ke tepi dalam kotak, hilang bersama kotak',
  app.includes('const ujungX = diKanan ? kiri : kiri + lebar, ujungY = atas + tinggi / 2;')
  && app.includes("el.kotak.classList.add('tampil'); el.garis.classList.add('tampil');")
  && app.includes("el.garis.classList.remove('tampil');"));
cek('geser/zoom/resize: posisi dihitung ulang rAF, kotak tetap di frame',
  app.includes("PETA.map.on('move zoom resize', petaTooltipJadwalPosisiV266);")
  && app.includes('st.raf = requestAnimationFrame(() => { st.raf = 0; petaTooltipPosisiV266(); });'));
cek('pin/kursor keluar frame: kotak + garis disembunyikan, tidak menggantung',
  app.includes('if (kepala.x < -24 || kepala.x > w + 24 || kepala.y < -24 || kepala.y > h + 24) {')
  && app.includes("el.kotak.classList.remove('tampil'); el.garis.classList.remove('tampil');"));

// 3. Ketiga permukaan konsisten
cek('pin hover/ketuk/fokus memakai tooltip frame yang sama',
  app.includes("m.on('mouseover', () => petaTooltipTampilV266(kunciTt, htmlTt, m.getLatLng(), 'pin'));")
  && app.includes("m.on('mouseout', () => petaTooltipSembunyiV266(kunciTt));")
  && app.includes("el.addEventListener('focus', () => petaTooltipTampilV266(kunciTt, htmlTt, m.getLatLng(), 'pin'));")
  && app.includes("el.addEventListener('blur', () => petaTooltipSembunyiV266(kunciTt));"));
cek('hover poligon kecamatan + kelurahan: kotak di frame, garis ikut titik kursor',
  (app.match(/petaPasangTooltipPoligonV266\(l, petaTooltipHTML\(k[cl], '(kecamatan|kelurahan)'\)\);/g) || []).length === 2
  && app.includes("layer.on('mouseover', e => petaTooltipTampilV266(kunci, html, e.latlng, 'poligon'));")
  && app.includes('st.aktif.latlng = e.latlng; // garis mengikuti titik kursor, kotak tetap di pinggir frame')
  && app.includes("layer.on('mouseout', () => petaTooltipSembunyiV266(kunci));"));
cek('rotasi saat peta diam memakai tooltip frame pin yang sama',
  app.includes("petaTooltipTampilV266(m._petaTtKunciV266, m._petaTtHTMLV266, m.getLatLng(), 'pin');")
  && app.includes('petaTooltipSembunyiV266(m._petaTtKunciV266);'));
cek('layer digambar ulang / peta dibuang: tooltip frame dibersihkan',
  (app.match(/petaRotasiHenti\(\); petaTooltipSembunyiV266\(\); PETA\.pinMarkers = \[\];/g) || []).length === 2
  && app.includes("if (!kunci) { el.kotak.remove(); el.garis.remove(); }"));

// 4. Isi ringkas + kotak halus + balloon bouncing tetap
cek('isi ringkas v2.65 tetap: nama + tingkat + Aktif + satu baris rincian/program',
  ttFn.includes('esc(wil.nama)') && ttFn.includes('peta-tt-tingkat')
  && ttFn.includes('<b>${wil.aktif}</b><span>Aktif Bimbingan</span>')
  && ttFn.includes('Total <b>${wil.total}</b>')
  && !ttFn.includes('peta-tt-eyebrow') && !ttFn.includes('peta-tt-grid')
  && !ttFn.includes('Klik untuk rincian'));
cek('bentuk tetap kotak halus radius 12px, bukan balon bulat/oval; HP dibatasi',
  blok.includes('.peta-tt-frame-v266{position:absolute;z-index:660;pointer-events:none;')
  && blok.includes('border-radius:12px')
  && !/\.peta-tt-frame-v266\{[^}]*border-radius:(50%|999px)/.test(blok)
  && blok.includes('.peta-tt-frame-v266 .peta-tt{width:146px;max-width:min(146px,44vw)}'));
cek('balloon bouncing: masuk memantul dari sisi frame + mengambang pelan +-3px',
  blok.includes('@keyframes peta-tt-frame-masuk-kanan-v266{0%{opacity:0;margin-left:14px}55%{opacity:1;margin-left:-4px}')
  && blok.includes('@keyframes peta-tt-frame-masuk-kiri-v266{0%{opacity:0;margin-left:-14px}55%{opacity:1;margin-left:4px}')
  && blok.includes('@keyframes peta-tt-frame-balon-v266{from{margin-top:-3px}to{margin-top:3px}}')
  && blok.includes('peta-tt-frame-balon-v266 2.6s ease-in-out .5s infinite alternate'));
cek('reduced-motion tanpa bouncing, cetak tanpa tooltip frame',
  blok.includes('@media(prefers-reduced-motion:reduce){')
  && blok.includes('.peta-tt-frame-v266.masuk.sisi-kanan,.peta-tt-frame-v266.masuk.sisi-kiri,.peta-tt-frame-v266 .peta-tt{animation:none}')
  && blok.includes('.peta-tt-frame-v266,.peta-tt-garis-v266{display:none!important}'));

// Batasan keras
cek('login tidak disentuh blok v2.66 (tanpa .auth-v8/#loginView)',
  !blok.includes('.auth-v8') && !blok.includes('#loginView'));
cek('paten v2.63 field login diam tetap',
  css.includes('.auth-v8.masuk-diklik-v263 .field input')
  && app.includes("classList.add('masuk-diklik-v263')"));
cek('loading hanya sesudah login eksplisit tetap',
  app.includes('start(true); // v2.08 overlay hanya sesudah login eksplisit'));
console.log(`\nHasil v2.66: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
