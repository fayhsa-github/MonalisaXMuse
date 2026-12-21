// Uji v2.68 — sorotan garis cahaya wilayah + tempo tooltip
// santai Peta Sebaran (Fayhsa: "Area map yang di soror pake
// efek garis cahaya gitu dong mengelilingi area, terus waktu
// tooltip muncul jangan terlalu cepat" + "Waktu
// prpindahannya juga jangan buruburu"). Garis cahaya emas
// mengelilingi batas luar wilayah aktif, tempo muncul/tampil/
// pindah diperlambat, ketiga permukaan konsisten.
// Login/loading tidak disentuh.
// Jalankan: node tools/test-v268.mjs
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
const blok = css.slice(css.indexOf('v2.68 — Sorotan garis cahaya wilayah'));

cek('APP_VERSION v2.68', app.includes("const APP_VERSION = 'v2.68';"));
cek('definisi v2.68 di arsip sesudah v2.67 + aturan hidup sorotan/tempo',
  arsip.indexOf('## Definisi v2.68') > arsip.indexOf('## Definisi v2.67')
  && agents.includes('Sorotan garis cahaya\n  wilayah + tempo santai (v2.68'));
cek('blok CSS v2.68 ada di akhir sesudah v2.67',
  blok.length > 0 && css.indexOf('v2.68 — Sorotan garis cahaya wilayah')
    > css.indexOf('v2.67 — Garis penghubung tooltip peta berbelok'));

// 1. Garis cahaya mengelilingi area yang disorot
cek('overlay garis cahaya batas luar: tidak interaktif, dash mengalir, glow',
  app.includes("className: 'peta-sorot-cahaya-v268', color: '#FFE38A', weight: 2.6,")
  && app.includes("opacity: 1, fill: false, dashArray: '14 10', lineCap: 'round',")
  && app.includes('interactive: false,')
  && blok.includes('.peta-sorot-cahaya-v268{opacity:0;transition:opacity .5s ease;pointer-events:none;filter:drop-shadow(0 0 5px rgba(255,215,94,.95)) drop-shadow(0 0 13px rgba(255,190,40,.55));animation:peta-sorot-alir-v268 1.8s linear infinite}')
  && blok.includes('@keyframes peta-sorot-alir-v268{from{stroke-dashoffset:0}to{stroke-dashoffset:-24}}'));
cek('poligon wilayah aktif bertepi emas berpendar, transisi halus masuk/keluar',
  blok.includes('.leaflet-overlay-pane path.leaflet-interactive{transition:stroke .45s ease,stroke-width .45s ease,fill-opacity .45s ease,filter .45s ease}')
  && blok.includes(".peta-wilayah-sorot-v268{stroke:#FFD75E;stroke-width:2.4px;fill-opacity:.94;filter:drop-shadow(0 0 4px rgba(255,215,94,.65))}")
  && app.includes("el.classList.toggle('peta-wilayah-sorot-v268', !!pasang);"));
cek('registry wilayah: kecamatan batas luar GeoJSON kecamatan, kelurahan fiturnya sendiri',
  app.includes('PETA.wilayahV268 = {}; // v2.68 registry sorotan garis cahaya tingkat ini saja')
  && app.includes(".find(x => x.properties.id === kc.id)")
  && app.includes("petaDaftarWilayahV268(petaWilKunciV268('kecamatan', kc.id), l, fiturKec);")
  && app.includes("petaDaftarWilayahV268(petaWilKunciV268('kelurahan', kl.id), l, f);"));
cek('sorotan lama memudar bersih saat pindah/hilang, paksa tanpa sisa',
  app.includes('petaSorotSembunyiV268(true); // sorotan lama memudar bersih')
  && app.includes('st.memudar.push(overlay);')
  && app.includes('st.memudar.forEach(petaSorotBuangOverlayV268);')
  && app.includes('petaSorotSembunyiV268(false);'));
cek('hover poligon lama yang menyentak (setStyle seketika) dibuang',
  !app.includes("l.setStyle({ weight: 3, color: '#FFD75E', fillOpacity: 0.95 })")
  && !app.includes('gj.resetStyle(l)'));

// Simulasi sorotan (fungsi aslinya dari app.js, stub PETA/L)
const fnSrc = app.slice(app.indexOf('const PETA_TEMPO_V268'),
  app.indexOf('const PETA_TT_FRAME_V266'));
const kelasStub = () => {
  const s = new Set();
  return { toggle: (c, p) => (p ? s.add(c) : s.delete(c)), add: c => s.add(c),
    remove: c => s.delete(c), contains: c => s.has(c) };
};
const layerStub = () => { const el = { classList: kelasStub() }; return { getElement: () => el, _el: el }; };
const dibuang = [];
const PETAStub = { map: { removeLayer: o => dibuang.push(o) }, wilayahV268: {} };
const LStub = { geoJSON: (fitur, opt) => {
  const jalur = layerStub();
  return { fitur, opt, jalur, addTo() { return this; },
    eachLayer: fn => fn({ getElement: jalur.getElement, bringToFront() {} }) };
} };
const sorot = new Function('PETA', 'L', 'petaGerakDikurangi', 'requestAnimationFrame',
  `${fnSrc}; return { PETA_TEMPO_V268, petaWilKunciV268, petaDaftarWilayahV268, petaSorotTampilV268, petaSorotSembunyiV268 };`)(
  PETAStub, LStub, () => false, fn => fn());
{
  const lA1 = layerStub(), lA2 = layerStub(), lB = layerStub();
  sorot.PETA_TEMPO_V268.memudar = 10; // percepat simulasi memudar
  sorot.petaDaftarWilayahV268('kecamatan:1', lA1, { id: 'fiturA' });
  sorot.petaDaftarWilayahV268('kecamatan:1', lA2, null);
  sorot.petaDaftarWilayahV268('kecamatan:2', lB, { id: 'fiturB' });
  sorot.petaSorotTampilV268('kecamatan:1');
  const st = PETAStub.sorotV268;
  cek('simulasi sorot: anggota sekecamatan menyala, overlay batas luar tampil',
    lA1._el.classList.contains('peta-wilayah-sorot-v268')
    && lA2._el.classList.contains('peta-wilayah-sorot-v268')
    && st.overlay && st.overlay.fitur.id === 'fiturA'
    && st.overlay.jalur._el.classList.contains('tampil')
    && st.overlay.opt.interactive === false);
  const overlayA = st.overlay;
  sorot.petaSorotTampilV268('kecamatan:1'); // sama: tidak dibuat ulang
  cek('simulasi sorot sama: overlay tidak diganti', st.overlay === overlayA);
  sorot.petaSorotTampilV268('kecamatan:2'); // pindah area
  cek('simulasi pindah area: sorotan lama lepas, baru menyala, lama memudar',
    !lA1._el.classList.contains('peta-wilayah-sorot-v268')
    && lB._el.classList.contains('peta-wilayah-sorot-v268')
    && st.overlay.fitur.id === 'fiturB'
    && !overlayA.jalur._el.classList.contains('tampil')
    && st.memudar.includes(overlayA));
  await new Promise(r => setTimeout(r, 60));
  cek('simulasi memudar selesai: overlay lama dibuang dari peta',
    dibuang.includes(overlayA) && !st.memudar.includes(overlayA));
  sorot.petaSorotSembunyiV268(false); // paksa
  cek('simulasi paksa: sorotan + overlay bersih seketika',
    !lB._el.classList.contains('peta-wilayah-sorot-v268')
    && st.kunci === null && st.overlay === null && dibuang.length === 2);
  sorot.petaSorotTampilV268('kelurahan:99'); // tidak terdaftar (fallback)
  cek('simulasi wilayah tak terdaftar: tanpa overlay, tidak error',
    st.overlay === null && st.kunci === 'kelurahan:99');
}

// 2. Tempo santai: muncul, tampil, pindah (angka terkunci)
cek('tempo terkunci: jedaHover 220, jedaDiam 6000, tampil 5200, jedaPindah 900, memudar 450',
  app.includes('const PETA_TEMPO_V268 = { jedaHover: 220, jedaDiam: 6000, tampilRotasi: 5200, jedaPindah: 900, memudar: 450 };')
  && app.includes('const PETA_ROTASI = { jedaDiam: PETA_TEMPO_V268.jedaDiam, tampil: PETA_TEMPO_V268.tampilRotasi, jedaPindah: PETA_TEMPO_V268.jedaPindah };')
  && !app.includes('const PETA_ROTASI = { jedaDiam: 4000, tampil: 3200 };'));
cek('hover menunggu jeda santai, keburu pergi dibatalkan, fokus langsung',
  app.includes('function petaTooltipJadwalTampilV268(kunci, html, latlng, jenis, wilKunci) {')
  && app.includes('}, PETA_TEMPO_V268.jedaHover);')
  && app.includes("m.on('mouseover', () => petaTooltipJadwalTampilV268(kunciTt, htmlTt, m.getLatLng(), 'pin', wilKunciTt));")
  && app.includes("layer.on('mouseover', e => petaTooltipJadwalTampilV268(kunci, html, e.latlng, 'poligon', wilKunci));")
  && app.includes("el.addEventListener('focus', () => petaTooltipTampilV266(kunciTt, htmlTt, m.getLatLng(), 'pin', wilKunciTt));")
  && app.includes('clearTimeout(st.tunda.timer); st.tunda = null; // hover keburu pergi sebelum jeda santai selesai'));
cek('animasi masuk diperlambat: kotak .85, balon 3.4, draw-in .95, aliran 1.6',
  blok.includes('animation:peta-tt-frame-masuk-kanan-v266 .85s cubic-bezier(.2,1.3,.35,1) both,peta-tt-frame-balon-v266 3.4s ease-in-out .85s infinite alternate')
  && blok.includes('animation:peta-tt-frame-masuk-kiri-v266 .85s cubic-bezier(.2,1.3,.35,1) both,peta-tt-frame-balon-v266 3.4s ease-in-out .85s infinite alternate')
  && app.includes("g.style.transition = 'stroke-dashoffset .95s cubic-bezier(.35,.7,.3,1)'; // v2.68 draw-in diperlambat (dulu .55 dtk)")
  && blok.includes('.peta-tt-garis-v266.alir .peta-tt-garis-utama-v267{animation:peta-tt-garis-alir-v267 1.6s linear infinite}'));
cek('pergi memudar halus .45, tooltip baru membatalkan memudar',
  blok.includes('.peta-tt-frame-v266{transition:opacity .45s ease}')
  && blok.includes('.peta-tt-frame-v266.pergi{opacity:0}')
  && blok.includes('.peta-tt-garis-v266.pergi{opacity:0}')
  && app.includes("el.kotak.classList.add('pergi');")
  && app.includes("el.kotak.classList.remove('pergi'); el.garis.classList.remove('pergi');")
  && app.includes('if (st.aktif) return; // tooltip baru sudah tampil, jangan disembunyikan'));
cek('rotasi bernafas antar-wilayah: tampil -> memudar -> jedaPindah -> berikutnya',
  app.includes('r.timer = setTimeout(petaRotasiJedaPindahV268, PETA_ROTASI.tampil);')
  && app.includes('function petaRotasiJedaPindahV268() {')
  && app.includes('petaRotasiTutupAktif(r); // memudar halus, bukan hilang seketika')
  && app.includes('r.timer = setTimeout(petaRotasiLangkah, PETA_ROTASI.jedaPindah);'));
cek('aktivitas pengguna tetap menghentikan rotasi seketika',
  app.includes("map.on('mousemove movestart zoomstart dragstart click', petaAktivitasPengguna);")
  && app.includes('function petaAktivitasPengguna() {\n  petaRotasiHenti();\n  petaRotasiJadwal();\n}'));

// 3. Ketiga permukaan konsisten + paten lama
cek('pin/poligon/rotasi sama-sama menyorot wilayahnya',
  app.includes('petaSorotTampilV268(wilKunci); // v2.68 garis cahaya mengelilingi wilayah aktif')
  && app.includes("petaTooltipTampilV266(m._petaTtKunciV266, m._petaTtHTMLV266, m.getLatLng(), 'pin', m._petaWilKunciV268);")
  && (app.match(/petaPasangTooltipPoligonV266\(l, petaTooltipHTML\(k[cl], '(kecamatan|kelurahan)'\), petaWilKunciV268\('(kecamatan|kelurahan)', k[cl]\.id\)\);/g) || []).length === 2);
cek('pinggir frame + kurva S + kotak halus v2.66/v2.67 tetap',
  app.includes('const diKanan = kepala.x < w / 2; // sisi frame berlawanan pin')
  && app.includes('function petaGarisKurvaV267(kepala, ujung, diKanan) {')
  && css.includes('@keyframes peta-tt-frame-balon-v266{from{margin-top:-3px}to{margin-top:3px}}')
  && app.includes('wilayah yang disorot dilingkungi <b>garis cahaya emas</b> mengelilingi areanya.'));
cek('reduced-motion: garis cahaya statis tanpa aliran/transisi; cetak tanpa sorotan',
  blok.includes('@media(prefers-reduced-motion:reduce){')
  && blok.includes('.peta-sorot-cahaya-v268{transition:none;animation:none}')
  && blok.includes('.leaflet-overlay-pane path.leaflet-interactive{transition:none}')
  && blok.includes('.peta-sorot-cahaya-v268{display:none!important}'));

// Batasan keras
cek('login tidak disentuh blok v2.68 (tanpa .auth-v8/#loginView)',
  !blok.includes('.auth-v8') && !blok.includes('#loginView'));
cek('paten v2.63 field login diam tetap',
  css.includes('.auth-v8.masuk-diklik-v263 .field input')
  && app.includes("classList.add('masuk-diklik-v263')"));
cek('loading hanya sesudah login eksplisit tetap',
  app.includes('start(true); // v2.08 overlay hanya sesudah login eksplisit'));
console.log(`\nHasil v2.68: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
