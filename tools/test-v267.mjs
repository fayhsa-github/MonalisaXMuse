// Uji v2.67 — garis penghubung tooltip Peta Sebaran berbelok
// halus (Fayhsa: "Garis penghubungnya dibuat belokan satu atau
// dua kali menuju tooltip dong biar terkesan gak kaku dan gak
// memotong area lain, dibuat halus animasi penghubungnya").
// Kurva S dua belokan pin -> kotak pinggir frame, draw-in +
// aliran putus-putus pin -> tooltip, ketiga permukaan konsisten.
// Login/loading tidak disentuh.
// Jalankan: node tools/test-v267.mjs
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
const blok = css.slice(css.indexOf('v2.67 — Garis penghubung tooltip peta berbelok'));

cek('APP_VERSION v2.80', app.includes("const APP_VERSION = 'v2.86';"));
cek('definisi v2.67 di arsip sesudah v2.66 + aturan hidup garis berbelok',
  arsip.indexOf('## Definisi v2.67') > arsip.indexOf('## Definisi v2.66')
  && agents.includes('Garis penghubung berbelok\n  halus (v2.67'));
cek('blok CSS v2.67 ada di akhir sesudah v2.66',
  blok.length > 0 && css.indexOf('v2.67 — Garis penghubung tooltip peta berbelok')
    > css.indexOf('v2.66 — Tooltip Peta Sebaran di pinggir frame'));

// 1. Garis berbelok kurva, bukan lurus
cek('garis SVG path kurva, bukan <line> lurus lagi',
  app.includes("'<path class=\"peta-tt-garis-bayang-v267\" fill=\"none\"></path>'")
  && app.includes("'<path class=\"peta-tt-garis-utama-v267\" fill=\"none\"></path>'")
  && !app.includes('peta-tt-garis-utama-v266')
  && !app.includes("querySelectorAll('line')")
  && !app.includes("g.setAttribute('x1'"));
cek('kurva S dua belokan: Bezier kubik tangens mendatar di pin + kotak',
  app.includes('function petaGarisKurvaV267(kepala, ujung, diKanan) {')
  && app.includes('return `M ${r(kepala.x)} ${r(kepala.y)} C ${r(c1x)} ${r(kepala.y)}, ${r(c2x)} ${r(ujung.y)}, ${r(ujung.x)} ${r(ujung.y)}`;')
  && app.includes('let lengkung = Math.min(180, Math.max(24, jarak * 0.45));')
  && app.includes('if (lengkung > jarak * 0.65) lengkung = jarak * 0.65;'));
cek('posisi memasang d kurva yang sama ke bayang + utama, titik di kepala pin',
  app.includes('const dKurva = petaGarisKurvaV267(kepala, { x: ujungX, y: ujungY }, diKanan);')
  && app.includes("el.garis.querySelectorAll('path').forEach(g => g.setAttribute('d', dKurva));")
  && app.includes("'<circle class=\"peta-tt-garis-titik-v266\" r=\"3.5\"></circle>'"));
cek('pinggir frame v2.66 tetap: sisi berlawanan pin, keluar frame sembunyi',
  app.includes('const diKanan = kepala.x < w / 2; // sisi frame berlawanan pin')
  && app.includes('if (kepala.x < -24 || kepala.x > w + 24 || kepala.y < -24 || kepala.y > h + 24) {')
  && app.includes("PETA.map.on('move zoom resize', petaTooltipJadwalPosisiV266);"));

// Geometri kurva (simulasi fungsi aslinya dari app.js)
const fnSrc = app.slice(app.indexOf('function petaGarisKurvaV267'),
  app.indexOf('const PETA_TT_FRAME_V266'));
const kurva = new Function(`${fnSrc}; return petaGarisKurvaV267;`)();
const parse = d => d.match(/-?[\d.]+/g).map(Number); // M x y C c1x c1y c2x c2y x y
{
  const [mx, my, c1x, c1y, c2x, c2y, ux, uy] = parse(kurva({ x: 100, y: 300 }, { x: 640, y: 120 }, true));
  cek('geometri kanan: mulai kepala pin, berakhir sisi kotak, dua belokan di antara',
    mx === 100 && my === 300 && ux === 640 && uy === 120
    && c1y === 300 && c2y === 120 && c1x > mx && c2x < ux && c1x < c2x,
    JSON.stringify([mx, my, c1x, c1y, c2x, c2y, ux, uy]));
}
{
  const [mx, my, c1x, c1y, c2x, c2y, ux, uy] = parse(kurva({ x: 700, y: 80 }, { x: 166, y: 260 }, false));
  cek('geometri kiri: cermin kanan, tangens mendatar kedua ujung',
    mx === 700 && my === 80 && ux === 166 && uy === 260
    && c1y === 80 && c2y === 260 && c1x < mx && c2x > ux && c1x > c2x,
    JSON.stringify([mx, my, c1x, c1y, c2x, c2y, ux, uy]));
}
{
  // HP sempit: pin dekat tengah, jarak pin-kotak kecil — lengkung
  // dijaga tidak melewati ujung seberang (tidak melingkar).
  const [mx, , c1x, , c2x, , ux] = parse(kurva({ x: 170, y: 200 }, { x: 192, y: 210 }, true));
  cek('geometri HP jarak kecil: titik kontrol tetap di antara pin dan kotak',
    c1x > mx && c1x < ux && c2x > mx && c2x < ux,
    JSON.stringify([mx, c1x, c2x, ux]));
}
{
  const d = kurva({ x: 100, y: 200 }, { x: 640, y: 200 }, true);
  cek('geometri sejajar: kurva mendatar rapi, bukan diagonal',
    parse(d).filter((_, i) => i % 2 === 1).every(y => y === 200), d);
}

// 2. Animasi penghubung halus
cek('draw-in: garis digambar mengalir pin -> tooltip sekali per tooltip baru',
  app.includes('function petaGarisGambarV267(el) {')
  && app.includes("g.style.strokeDasharray = String(panjang);")
  && app.includes("g.style.transition = 'stroke-dashoffset .55s cubic-bezier(.35,.7,.3,1)';")
  && app.includes('if (!sama) petaGarisGambarV267(el); // v2.67 draw-in + aliran garis'));
cek('aliran putus-putus pelan searah pin -> tooltip selama tampil',
  blok.includes('.peta-tt-garis-v266.alir .peta-tt-garis-utama-v267{animation:peta-tt-garis-alir-v267 .9s linear infinite}')
  && blok.includes('@keyframes peta-tt-garis-alir-v267{from{stroke-dashoffset:9}to{stroke-dashoffset:0}}')
  && blok.includes('.peta-tt-garis-utama-v267{fill:none;stroke:rgba(255,215,94,.85);stroke-width:1.6;stroke-linecap:round;stroke-dasharray:5 4}')
  && app.includes("el.garis.classList.add('alir'); // aliran putus-putus pin -> tooltip"));
cek('tooltip baru/sembunyi membatalkan draw-in lama, aliran ikut hilang',
  app.includes('const token = ++st.garisToken;')
  && app.includes('if (token !== st.garisToken) return; // tooltip baru mengambil alih')
  && app.includes("el.garis.classList.remove('tampil', 'alir');"));
cek('reduced-motion: tanpa draw-in/aliran, garis berbelok statis; cetak tanpa garis',
  app.includes('if (petaGerakDikurangi()) { bersihkan(); return; }')
  && blok.includes('@media(prefers-reduced-motion:reduce){')
  && blok.includes('.peta-tt-garis-v266.alir .peta-tt-garis-utama-v267{animation:none}')
  && blok.includes('.peta-tt-garis-v266{display:none!important}'));

// 3. Ketiga permukaan konsisten + bouncing tetap
cek('pin hover/ketuk/fokus + rotasi diam memakai tooltip bergaris kurva yang sama',
  app.includes("m.on('mouseover', () => petaTooltipTampilV266(kunciTt, htmlTt, m.getLatLng(), 'pin'));")
  && app.includes("el.addEventListener('focus', () => petaTooltipTampilV266(kunciTt, htmlTt, m.getLatLng(), 'pin'));")
  && app.includes("petaTooltipTampilV266(m._petaTtKunciV266, m._petaTtHTMLV266, m.getLatLng(), 'pin');"));
cek('hover poligon: garis kurva dari titik kursor, tanpa draw-in ulang saat bergerak',
  (app.match(/petaPasangTooltipPoligonV266\(l, petaTooltipHTML\(k[cl], '(kecamatan|kelurahan)'\)\);/g) || []).length === 2
  && app.includes('st.aktif.latlng = e.latlng; // garis mengikuti titik kursor, kotak tetap di pinggir frame'));
cek('kotak halus + balloon bouncing v2.66 tetap, teks cara membaca menyebut berbelok',
  css.includes('@keyframes peta-tt-frame-balon-v266{from{margin-top:-3px}to{margin-top:3px}}')
  && css.includes('border-radius:12px')
  && app.includes('bergaris penghubung berbelok halus ke pinnya.'));

// Batasan keras
cek('login tidak disentuh blok v2.67 (tanpa .auth-v8/#loginView)',
  !blok.includes('.auth-v8') && !blok.includes('#loginView'));
cek('paten v2.63 field login diam tetap',
  css.includes('.auth-v8.masuk-diklik-v263 .field input')
  && app.includes("classList.add('masuk-diklik-v263')"));
cek('loading hanya sesudah login eksplisit tetap',
  app.includes('start(true); // v2.08 overlay hanya sesudah login eksplisit'));
console.log(`\nHasil v2.67: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
